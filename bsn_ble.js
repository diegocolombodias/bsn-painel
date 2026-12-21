// Conexão direta com o BSN pelo navegador (Web Bluetooth), no lugar do servidor tools/bsn_viewer.py.
// Expõe a mesma "API" que o painel usava por HTTP (post("/api/..."), eventos de status e amostras),
// então a interface é a mesma nos dois modos. Mapa GATT: bsn/gatt_map.py.
"use strict";
(function (raiz) {
  const u = (s) => `e40f${s}-1fbf-11e8-b467-0ed5f89f718b`;
  const SERV_CONFIG = u("0300"), SERV_MOVIMENTO = u("0400");
  // fator do giroscópio (só no firmware _gsf; ver embarcado/bsn_gyro_sf.h)
  const SERV_GSF = u("0600"), CHAR_GSF = u("0601"), GSF_MIN = 8000, GSF_MAX = 13000;
  // no mesmo serviço: divisor de envio (firmware _taxa) e pacote único (firmware _pacote)
  const CHAR_TAXA = u("0602"), CHAR_PACOTE = u("0603"), DIV_MAX = 25;

  // ------------------------------------------------------------ decodificadores (little-endian)
  const i32 = (d, o) => d.getInt32(o, true), i16 = (d, o) => d.getInt16(o, true), u16 = (d, o) => d.getUint16(o, true);
  const u32 = (d, o) => d.getUint32(o, true), f32 = (d, o) => d.getFloat32(o, true);
  const ascii = (d) => new TextDecoder().decode(new Uint8Array(d.buffer, d.byteOffset, d.byteLength));
  const hex8 = (x) => "0x" + x.toString(16).padStart(8, "0");
  const hexBytes = (d) => [...new Uint8Array(d.buffer, d.byteOffset, d.byteLength)].map((b) => b.toString(16).padStart(2, "0")).join(" ");

  const FLUXOS = [
    { key: "quat", uuid: u("0401"), dec: (d) => ({ qw: i32(d, 0) / 2 ** 30, qx: i32(d, 4) / 2 ** 30, qy: i32(d, 8) / 2 ** 30, qz: i32(d, 12) / 2 ** 30 }) },
    { key: "raw", uuid: u("0402"), dec: (d) => { const k = ["ax", "ay", "az", "gx", "gy", "gz", "mx", "my", "mz"], o = {}; k.forEach((n, i) => { o[n] = i16(d, 2 * i); }); return o; } },
    { key: "euler", uuid: u("0403"), dec: (d) => ({ roll_deg: i32(d, 0) / 65536, pitch_deg: i32(d, 4) / 65536, yaw_deg: i32(d, 8) / 65536 }) },
    { key: "rotmat", uuid: u("0404"), dec: (d) => { const o = {}; for (let i = 0; i < 9; i++) o[`m${Math.floor(i / 3)}${i % 3}`] = i16(d, 2 * i) / 16384; return o; } },
    { key: "heading", uuid: u("0405"), dec: (d) => ({ heading_deg: i32(d, 0) / 65536 }) },
    { key: "gravity", uuid: u("0406"), dec: (d) => ({ gx_ms2: f32(d, 0), gy_ms2: f32(d, 4), gz_ms2: f32(d, 8) }) },
    { key: "steps", uuid: u("0407"), dec: (d) => ({ n_steps: u16(d, 0), feature1: hex8(u32(d, 2)), feature2: hex8(u32(d, 6)) }), oculto: true },
    // Pacote único: uma notificação de 20 bytes com contador de ciclos do sensor (50 Hz), ângulos
    // (0,01°), acelerômetro (6Q10) e giroscópio (11Q5). Vira as amostras "euler" e "raw" do painel.
    { key: "pacote", uuid: CHAR_PACOTE, dec: (d) => ({ n: u16(d, 0),
      euler: { roll_deg: i16(d, 2) / 100, pitch_deg: i16(d, 4) / 100, yaw_deg: i16(d, 6) / 100, n: u16(d, 0) },
      raw: { ax: i16(d, 8), ay: i16(d, 10), az: i16(d, 12), gx: i16(d, 14), gy: i16(d, 16), gz: i16(d, 18), n: u16(d, 0) } }), oculto: true },
  ];
  const DISPONIVEIS = ["quat", "raw", "euler", "rotmat", "heading", "gravity"];
  const PADRAO = ["raw", "euler", "rotmat", "heading", "gravity"];
  // Modo rastreamento: só ângulos e acelerômetro/giroscópio, a ~52/divisor Hz, para caber várias
  // pulseiras no mesmo adaptador. A página sempre abre nele (decisão do usuário, 21/12/2026); o modo
  // completo vale até recarregar. A taxa escolhida fica guardada no navegador.
  const FLUXOS_DO_MODO = { completo: PADRAO, rastreamento: ["raw", "euler"] };
  const DIV_RASTREIO = 2, CHAVE_MODO = "bsn_modo";
  const divValido = (n) => Number.isInteger(n) && n >= 1 && n <= DIV_MAX;
  const lerModo = () => {
    let m = {};
    try { m = JSON.parse(localStorage.getItem(CHAVE_MODO)) || {}; } catch { /* sem preferência guardada */ }
    return { modo: "rastreamento", div: divValido(m.div) ? m.div : DIV_RASTREIO };
  };
  const salvarModo = (modo, div) => localStorage.setItem(CHAVE_MODO, JSON.stringify({ modo, div }));
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const SEM_DADOS_MS = 8000;      // conectada e sem nenhuma amostra por este tempo: reinicia a conexão
  const SEM_PACOTE_MS = 3000;     // pacote único ligado e mudo: pega a característica de novo, uma vez
  const PAUSA_REBOOT_MS = 2000;   // o firmware reinicia a cada desconexão: espera antes da 1ª tentativa

  const CONFIG = [
    { key: "cfg_fusion", uuid: u("0301"), desc: "Fusão: freq u8 + features u32 (escrita sem efeito)", dec: (d) => ({ frequency_hz: d.getUint8(0), feature: hex8(u32(d, 1)) }) },
    { key: "cfg_name", uuid: u("0302"), desc: "Nome curto", dec: (d) => ({ text: ascii(d) }) },
    { key: "cfg_conn", uuid: u("0303"), desc: "Parâmetros de conexão (min/max intervalo, latência, timeout)",
      dec: (d) => ({ min_interval_ms: u16(d, 0) * 1.25, max_interval_ms: u16(d, 2) * 1.25, slave_latency: u16(d, 4), supervision_timeout_ms: u16(d, 6) * 10 }) },
    { key: "cfg_fw", uuid: u("0304"), desc: "Versão de firmware",
      dec: (d) => { const b = [0, 1, 2].map((i) => d.getUint8(i)); return { version: b.every((x) => x === 255) ? "não definida (ff ff ff)" : b.join(".") }; } },
    { key: "cfg_cal", uuid: u("0305"), desc: "Calibração da detecção de movimento (enabled, threshold, 2x u32)",
      dec: (d) => ({ enabled: d.getUint8(0), threshold: d.getUint8(1), feature1: hex8(u32(d, 2)), feature2: hex8(u32(d, 6)) }) },
    { key: "cfg_adv", uuid: u("0307"), desc: "Parâmetros de anúncio (intervalo, timeout)", dec: (d) => ({ adv_interval_ms: u16(d, 0) * 0.625, adv_timeout_s: d.getUint8(2) }) },
    { key: "cfg_url", uuid: u("0308"), desc: "URL Eddystone", dec: (d) => ({ text: ascii(d) }) },
  ];

  // ------------------------------------------------------------ zip (sem compressão) para baixar os CSVs
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(arquivos) { // [{nome, texto}]
    const enc = new TextEncoder(), partes = [], central = [];
    let pos = 0;
    const agora = new Date();
    const dosT = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
    const dosD = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
    for (const a of arquivos) {
      const nome = enc.encode(a.nome), dados = enc.encode(a.texto), crc = crc32(dados);
      const h = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dosT, 2], [12, dosD, 2], [14, crc, 4], [18, dados.length, 4], [22, dados.length, 4], [26, nome.length, 2], [28, 0, 2]]
        .forEach(([o, v, n]) => (n === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true)));
      const c = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dosT, 2], [14, dosD, 2], [16, crc, 4], [20, dados.length, 4], [24, dados.length, 4],
        [28, nome.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, pos, 4]]
        .forEach(([o, v, n]) => (n === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true)));
      partes.push(h, nome, dados);
      central.push(c, nome);
      pos += 30 + nome.length + dados.length;
    }
    const tamCentral = central.reduce((s, x) => s + x.byteLength, 0);
    const fim = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, arquivos.length, 2], [10, arquivos.length, 2], [12, tamCentral, 4], [16, pos, 4], [20, 0, 2]]
      .forEach(([o, v, n]) => (n === 4 ? fim.setUint32(o, v, true) : fim.setUint16(o, v, true)));
    return new Blob([...partes, ...central, fim], { type: "application/zip" });
  }
  const carimbo = (d = new Date()) => {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  };

  // ------------------------------------------------------------ calibração guardada no navegador
  const CHAVE_CAL = "bsn_calibracao";
  // apelido de cada pulseira, só neste navegador (a pulseira continua anunciando o nome de fábrica)
  const CHAVE_APELIDO = "bsn_apelidos";
  const lerApelidos = () => { try { return JSON.parse(localStorage.getItem(CHAVE_APELIDO)) || {}; } catch { return {}; } };
  const lerCal = () => { try { return JSON.parse(localStorage.getItem(CHAVE_CAL)) || {}; } catch { return {}; } };

  class BleBackend {
    constructor() {
      this.ouvintes = [];
      this.estado = "desconectado"; this.erro = "";
      this.dispositivo = null; this.gatt = null; this.chars = {}; this.streams = [];
      this.bateria = null; this.info = {}; this.taxas = {}; this.gsf = null; this.charGsf = null;
      this.smooth = new BsnFiltros.TimeSmoother();
      this.pipeline = new BsnFiltros.MotionPipeline();
      this.usarCal = true; this.rec = null; this.fila = Promise.resolve();
      this.desconectando = false; this.reconectando = false;
      Object.assign(this, lerModo());    // modo ("completo" | "rastreamento") e div (só no rastreamento)
      this.taxaEnvio = null; this.charTaxa = null; this.perda = null; this.trocaDeModo = 0;
      this.ligados = new Set();          // características com notificação ligada ("pacote" no lugar de raw e euler)
      this.comOuvinte = new WeakSet();   // características que já têm o ouvinte de notificação
      setInterval(() => this.tique(), 1000);
    }
    get suportado() { return !!(navigator.bluetooth && window.isSecureContext); }

    // -------------------------------------------------------- "API" do servidor antigo
    post(caminho, corpo = {}) {
      switch (caminho) {
        case "/api/connect": return this.conectar();
        case "/api/disconnect": return this.desconectar();
        case "/api/streams": return this.definirFluxos(corpo.streams || []);
        case "/api/record": return this.gravar(!!corpo.on);
        case "/api/calibration": return this.salvarCal(corpo.mac, corpo.cal);
        case "/api/filter": return this.configurarFiltro({ ...corpo });
        case "/api/gyro_sf": return this.gravarGsf(corpo.value);
        case "/api/modo": return this.definirModo(corpo.modo, corpo.div, corpo.salvar !== false);
        case "/api/rename": return Promise.resolve(this.renomear(corpo.nome));
        case "/api/device_name": return this.gravarNomePulseira(corpo.nome);
        default: return Promise.resolve();
      }
    }
    calibracoes() { return lerCal(); }
    nomeExibido() {
      if (!this.dispositivo) return null;
      return lerApelidos()[this.dispositivo.id] || this.dispositivo.name || null;
    }
    // Nome gravado NA PULSEIRA (característica 0302): é o que ela anuncia, inclusive na lista do Chrome.
    // O firmware aceita até 10 bytes, guarda na flash e aplica ao reiniciar (ao desconectar).
    validarNomePulseira(nome) {
      nome = String(nome || "").trim();
      if (!/^[\x20-\x7E]{1,10}$/.test(nome)) throw new Error("use de 1 a 10 caracteres, sem acento");
      return nome;
    }
    async gravarNomePulseira(nome) {
      nome = this.validarNomePulseira(nome);
      if (!this.gatt || !this.gatt.connected) throw new Error("pulseira sem conexão");
      const c = await (await this.gatt.getPrimaryService(SERV_CONFIG)).getCharacteristic(u("0302"));
      try { await this.op(() => c.writeValueWithResponse(new TextEncoder().encode(nome))); }
      catch (e) { throw new Error(`a pulseira recusou: ${e.message}`); }
      this.info = await this.lerInfo();
      this.nomePendente = nome;
      this.renomear(nome);                     // mostra já o nome novo; a pulseira o anuncia na próxima conexão
      return nome;
    }
    // apelido vazio volta ao nome de fábrica
    renomear(nome) {
      if (!this.dispositivo) return;
      const todos = lerApelidos(), limpo = String(nome || "").replace(/\s+/g, " ").trim().slice(0, 30);
      if (limpo && limpo !== this.dispositivo.name) todos[this.dispositivo.id] = limpo; else delete todos[this.dispositivo.id];
      localStorage.setItem(CHAVE_APELIDO, JSON.stringify(todos));
      this.emitir([this.status()]);
    }
    assinar(fn) { this.ouvintes.push(fn); fn([this.status()]); }

    emitir(itens) { for (const fn of this.ouvintes) fn(itens); }
    status() {
      return {
        type: "status", state: this.estado, error: this.erro, mac: this.dispositivo ? this.dispositivo.id : null,
        nome: this.nomeExibido(), nomeOriginal: this.dispositivo ? this.dispositivo.name : null,
        nomePendente: this.nomePendente || null, streams: this.streams, available: DISPONIVEIS, battery: this.bateria,
        rates: Object.fromEntries(Object.entries(this.taxas).map(([k, v]) => [k, Math.round(v * 10) / 10])),
        recording: this.rec ? "no navegador (baixa um .zip ao parar)" : null, info: this.info,
        filter: { ...this.pipeline.state(), use_calibration: this.usarCal },
        gyro_sf: this.gsf || null, conexao: this.estado === "conectado" ? this.conectadoEm || null : null,
        modo: this.modo, div: this.div, taxa_envio: this.taxaEnvio, pacote: this.ligados.has("pacote"),
        perda: this.perda ? { recebidos: this.perda.recebidos, perdidos: this.perda.perdidos } : null,
      };
    }
    mudar(estado, erro = "") { this.estado = estado; this.erro = erro; this.emitir([this.status()]); }

    // operações GATT em série (o Chrome recusa operações simultâneas)
    op(fn) { const p = this.fila.then(fn, fn); this.fila = p.catch(() => {}); return p; }

    // -------------------------------------------------------- conexão
    conectar() {
      if (!this.suportado) {
        this.mudar("erro", "este navegador não tem Web Bluetooth: use Chrome ou Edge (página em https ou localhost)");
        return Promise.resolve();
      }
      if (this.gatt && this.gatt.connected) return Promise.resolve();
      // requestDevice precisa ser chamado direto do clique, antes de qualquer await
      const pedido = navigator.bluetooth.requestDevice({
        filters: [{ manufacturerData: [{ companyIdentifier: 0xFFCC }] },   // "CPqD-Box": vale para qualquer nome gravado na pulseira
                  { namePrefix: "BIOX" }, { namePrefix: "Biox" }, { namePrefix: "BSN" }, { services: [SERV_MOVIMENTO] }],
        optionalServices: [SERV_MOVIMENTO, SERV_CONFIG, "battery_service", SERV_GSF],
      });
      this.mudar("procurando");
      return pedido.then((d) => {
        if (this.dispositivo !== d) {
          this.dispositivo = d;
          d.addEventListener("gattserverdisconnected", () => this.aoCair());
        }
        return this.abrir();
      }, (e) => {
        this.mudar(this.gatt && this.gatt.connected ? "conectado" : "desconectado",
          e.name === "NotFoundError" ? "" : `${e.name}: ${e.message}`);
      });
    }

    get aberta() { return !!(this.gatt && this.gatt.connected); }

    // fluxos null: os do modo atual. trocaPedida: contador de trocas de modo quando fluxos foi escolhido;
    // se o modo mudou desde então, valem os fluxos do modo novo.
    async abrir(tentativas = 2, fluxos = null, trocaPedida = this.trocaDeModo) {
      if (this.abrindo) return;
      this.abrindo = true;
      try { await this.abrirTentando(tentativas, fluxos, trocaPedida); } finally { this.abrindo = false; }
    }

    async abrirTentando(tentativas, fluxos, trocaPedida) {
      const d = this.dispositivo;
      for (let i = 1; ; i++) {
        try {
          this.mudar("conectando");
          this.gatt = await d.gatt.connect();
          const mov = await this.gatt.getPrimaryService(SERV_MOVIMENTO);
          this.chars = {};
          for (const f of FLUXOS) {
            try { this.chars[f.key] = await mov.getCharacteristic(f.uuid); } catch { /* fluxo ausente neste firmware */ }
          }
          this.info = await this.lerInfo();
          await this.lerServicoBsn();
          if (!this.gsf) this.tentarGsfDepois();
          this.pipeline.reset(); this.aplicarCal();
          // o firmware guarda o estado das notificações entre conexões: começa com todas desligadas
          for (const f of FLUXOS) {
            const c = this.chars[f.key];
            if (!c || f.key === "pacote") continue;
            await this.op(() => c.startNotifications().then(() => c.stopNotifications())).catch(() => {});
          }
          this.streams = []; this.ligados.clear(); this.pacoteRefeito = false;
          this.conectadoEm = Date.now(); this.ultimaAmostra = 0;
          this.mudar("conectado");
          for (let troca; troca !== this.trocaDeModo;) {            // de novo, se o modo mudar no meio
            troca = this.trocaDeModo;
            await this.ajustarTaxa();
            await this.definirFluxos(fluxos && troca === trocaPedida ? fluxos : FLUXOS_DO_MODO[this.modo]);
          }
          return;
        } catch (e) {
          if (i >= tentativas) {
            let msg = `${e.name}: ${e.message}`;
            if (e.name === "NotFoundError" && /Services/.test(e.message))
              msg += " — no Linux, a BSN precisa do firmware que responde à troca de MTU (ver README)";
            this.gatt = null;
            this.mudar("erro", msg);
            return;
          }
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }

    // fator do giroscópio: leitura 2x u16 LE (gravado, 0 = nenhum; em uso); escrita u16 LE
    async lerGsf() {
      this.charGsf = null;
      try {
        const c = await (await this.gatt.getPrimaryService(SERV_GSF)).getCharacteristic(CHAR_GSF);
        const v = await this.op(() => c.readValue());
        this.charGsf = c;
        return { stored: u16(v, 0) || null, active: u16(v, 2) };
      } catch { return null; }                 /* firmware sem o serviço */
    }

    // Serviço e40f0600: fator do giroscópio, divisor de envio e pacote único (o que o firmware tiver)
    async lerServicoBsn() {
      this.gsf = await this.lerGsf();
      this.taxaEnvio = null; this.charTaxa = null; delete this.chars.pacote;
      if (!this.gsf) return;
      try {
        const s = await this.gatt.getPrimaryService(SERV_GSF);
        this.charTaxa = await s.getCharacteristic(CHAR_TAXA);
        this.taxaEnvio = await this.lerDivisor();
        this.chars.pacote = await s.getCharacteristic(CHAR_PACOTE);
      } catch { /* firmware sem divisor ou sem pacote único */ }
    }
    async lerDivisor() {
      const v = await this.op(() => this.charTaxa.readValue());
      return { stored: v.getUint8(0) || null, active: v.getUint8(1) };
    }
    async gravarDivisor(n) {
      await this.op(() => this.charTaxa.writeValueWithResponse(new Uint8Array([n])));
      return this.lerDivisor();
    }

    // -------------------------------------------------------- modo completo / rastreamento
    async definirModo(modo, div = this.div, salvar = true) {
      div = Number(div);
      if (!(modo in FLUXOS_DO_MODO) || !divValido(div)) throw new Error("modo ou divisor inválido");
      this.modo = modo; this.div = div;
      if (salvar) salvarModo(modo, div);
      // durante uma (re)conexão não mexe na pulseira: abrirTentando percebe a troca e aplica o modo novo
      this.trocaDeModo = (this.trocaDeModo || 0) + 1;
      if (this.estado === "conectado" && this.aberta && !this.abrindo) {
        await this.ajustarTaxa();
        await this.definirFluxos(FLUXOS_DO_MODO[modo]);
      }
      this.emitir([this.status()]);
    }
    // Deixa na pulseira o divisor do modo. Ele fica na flash, então só grava quando muda.
    async ajustarTaxa() {
      const alvo = this.modo === "rastreamento" ? this.div : 1;
      if (!this.taxaEnvio || this.taxaEnvio.active === alvo) return;
      try { this.taxaEnvio = await this.gravarDivisor(alvo); }
      catch (e) { console.error("divisor de envio:", e); }        // segue na taxa que estava
      if (this.perda) this.perda = { recebidos: 0, perdidos: 0, n: null };
    }

    // A pulseira manda "Service Changed" a cada conexão e o Linux relê os serviços logo depois de
    // conectar; nesse intervalo o serviço do fator pode sumir por um instante. Tenta de novo, sem
    // atrasar a conexão.
    tentarGsfDepois(tentativa = 1) {
      const gatt = this.gatt;
      setTimeout(async () => {
        if (this.gsf || !this.gatt || this.gatt !== gatt || !gatt.connected) return;
        await this.lerServicoBsn();
        if (this.gsf) {
          await this.ajustarTaxa();
          if (this.chars.pacote) await this.definirFluxos(this.streams);   // troca raw + euler pelo pacote, se for o caso
          this.emitir([this.status()]);
        } else if (tentativa < 4) this.tentarGsfDepois(tentativa + 1);
      }, 1500 * tentativa);
    }

    async gravarGsf(valor) {
      valor = Math.round(Number(valor));
      if (!(valor >= GSF_MIN && valor <= GSF_MAX)) throw new Error(`fator fora da faixa ${GSF_MIN}..${GSF_MAX}`);
      if (!this.gatt || !this.gatt.connected || !this.charGsf) throw new Error("pulseira sem conexão ou sem o firmware _gsf");
      const c = this.charGsf;
      try {
        await this.op(() => c.writeValueWithResponse(new Uint8Array([valor & 0xff, valor >> 8])));
      } catch (e) { throw new Error(`a pulseira recusou: ${e.message}`); }
      this.gsf = await this.lerGsf();
      this.emitir([this.status()]);
      return this.gsf;
    }

    async lerInfo() {
      const info = {};
      let cfg = null;
      try { cfg = await this.gatt.getPrimaryService(SERV_CONFIG); } catch { /* sem serviço de configuração */ }
      for (const c of CONFIG) {
        try {
          const v = await this.op(async () => (await cfg.getCharacteristic(c.uuid)).readValue());
          info[c.key] = { desc: c.desc, hex: hexBytes(v), value: c.dec(v) };
        } catch (e) { info[c.key] = { desc: c.desc, error: e.message }; }
      }
      try {
        const bat = await this.op(async () => (await (await this.gatt.getPrimaryService("battery_service")).getCharacteristic("battery_level")).readValue());
        this.bateria = bat.getUint8(0);
        info.battery = { desc: "Nível de bateria (%)", hex: hexBytes(bat), value: { battery_pct: this.bateria } };
      } catch (e) { info.battery = { desc: "Nível de bateria (%)", error: e.message }; }
      return info;
    }

    async desconectar() {
      this.desconectando = true;
      try {
        for (const k of this.ligados) {
          const c = this.chars[k];
          if (c) await this.op(() => c.stopNotifications()).catch(() => {});
        }
      } finally {
        this.streams = []; this.taxas = {}; this.ligados.clear(); this.perda = null;
        this.pararGravacao();
        if (this.gatt && this.gatt.connected) this.gatt.disconnect();
        this.gatt = null;
        this.desconectando = false;
        this.mudar("desconectado");
      }
    }

    // Queda de conexão (no Linux, em geral "Connection timeout" do controlador Bluetooth): tenta de
    // novo sem limite, com intervalo crescente, até voltar ou até o usuário clicar em Desconectar,
    // e religa os mesmos fluxos que estavam ativos.
    aoCair() {
      if (this.desconectando || this.abrindo || this.estado === "desconectado" || this.reconectando) return;
      const fluxos = this.streams.length ? this.streams.slice() : null;
      this.streams = []; this.taxas = {}; this.ligados.clear(); this.perda = null;
      this.reconectar(fluxos);
    }

    async reconectar(fluxos) {
      const d = this.dispositivo, troca = this.trocaDeModo;
      const parar = () => this.dispositivo !== d || this.desconectando || this.estado === "desconectado";
      const ok = () => this.estado === "conectado" && this.gatt && this.gatt.connected;
      this.reconectando = true;
      try {
        this.mudar("erro", "conexão perdida — aguardando a pulseira reiniciar…");
        await esperar(PAUSA_REBOOT_MS);
        for (let n = 1; !parar(); n++) {
          if (ok()) return;                                          // voltou por outro caminho
          if (n > 1) {
            // Depois de ~30 s sem a pulseira, o BlueZ apaga o registro dela e o Chrome responde
            // "no longer in range" até ela ser vista de novo: escutar os anúncios a faz reaparecer.
            this.mudar("erro", `conexão perdida — procurando a pulseira (tentativa ${n})…`);
            const viu = await this.esperarAnuncio(d, Math.min(2000 * n, 10000) + 5000);
            if (parar() || ok()) return;
            await esperar(viu ? 300 : 1000);
          }
          this.mudar("erro", `conexão perdida — reconectando (tentativa ${n})…`);
          await this.abrir(1, fluxos, troca);
          if (ok() || this.estado === "desconectado") return;
        }
      } finally { this.reconectando = false; }
    }

    // Espera um anúncio da pulseira (true) ou o fim do prazo (false). Sem watchAdvertisements, só espera.
    async esperarAnuncio(d, ms) {
      if (typeof d.watchAdvertisements !== "function") { await esperar(ms); return false; }
      const ctrl = new AbortController();
      try {
        return await new Promise((res) => {
          const t = setTimeout(() => res(false), ms);
          d.addEventListener("advertisementreceived", () => { clearTimeout(t); res(true); }, { once: true, signal: ctrl.signal });
          d.watchAdvertisements({ signal: ctrl.signal }).catch(() => {});   // se recusar, o prazo vence
        });
      } finally { ctrl.abort(); }
    }

    // liga ou desliga a notificação de uma característica
    async notificar(f, liga) {
      const c = this.chars[f.key];
      if (!liga) { await this.op(() => c.stopNotifications()); return; }
      // a cada reconexão o Chrome entrega objetos novos: o ouvinte vai em cada objeto, uma vez só
      if (!this.comOuvinte.has(c)) {
        this.comOuvinte.add(c);
        c.addEventListener("characteristicvaluechanged", (ev) => this.aoNotificar(f, ev));
      }
      await this.op(() => c.startNotifications());
    }

    // queridos: fluxos do painel. No modo rastreamento, raw e euler vêm no pacote único, se houver.
    async definirFluxos(queridos) {
      queridos = queridos.filter((k) => DISPONIVEIS.includes(k) && this.chars[k]);
      if (!this.aberta) return;
      const fisicos = new Set(queridos);
      if (this.modo === "rastreamento" && this.chars.pacote && (fisicos.has("raw") || fisicos.has("euler"))) {
        fisicos.delete("raw"); fisicos.delete("euler"); fisicos.add("pacote");
      }
      this.streams = queridos;
      // liga antes de desligar: com nenhum fluxo ativo, o firmware desliga o sensor e recomeça do zero
      for (const liga of [true, false]) {
        for (const f of FLUXOS) {
          if (!this.chars[f.key] || fisicos.has(f.key) !== liga || this.ligados.has(f.key) === liga) continue;
          if (liga && f.key === "pacote") this.perda = { recebidos: 0, perdidos: 0, n: null };
          if (liga) this.ligados.add(f.key);
          try { await this.notificar(f, liga); }
          catch (e) {
            if (liga) this.ligados.delete(f.key);
            this.mudar("erro", `fluxo ${f.key}: ${e.message}`); return;
          }
          if (!liga) this.ligados.delete(f.key);
        }
      }
      if (!this.ligados.has("pacote")) this.perda = null;
      for (const k of Object.keys(this.taxas)) if (!queridos.includes(k)) delete this.taxas[k];
      this.emitir([this.status()]);
    }

    aoNotificar(f, ev) {
      if (!this.ligados.has(f.key)) return;
      let v;
      try { v = f.dec(ev.target.value); } catch { return; } // pacote truncado
      this.ultimaAmostra = Date.now();
      const tRaw = (performance.timeOrigin + ev.timeStamp) / 1000;
      if (f.key === "pacote") {
        this.contarPerda(v.n);
        this.amostra("raw", tRaw, v.raw);
        this.amostra("euler", tRaw, v.euler);
      } else if (!(this.ligados.has("pacote") && (f.key === "raw" || f.key === "euler"))) {
        this.amostra(f.key, tRaw, v);                       // senão é sobra da troca para o pacote
      }
    }
    // O contador do pacote anda 1 por ciclo do sensor; entre dois envios seguidos ele anda o divisor.
    contarPerda(n) {
      const p = this.perda, div = this.taxaEnvio ? this.taxaEnvio.active : 1;
      if (!p) return;
      if (p.n != null) p.perdidos += Math.max(0, Math.round(((n - p.n) & 0xffff) / div) - 1);
      p.recebidos++; p.n = n;
    }
    amostra(k, tRaw, v) {
      if (!this.streams.includes(k)) return;
      const t = this.smooth.suavizar(k, tRaw);
      const itens = [{ type: "s", k, t, v }];
      this.registrar(k, tRaw, v);
      let r = null;
      try { r = this.pipeline.process(k, t, v); } catch (e) { console.error("filtro:", e); }
      if (r) { itens.push({ type: "s", k: r[0], t, v: r[1] }); this.registrar(r[0], t, r[1]); }
      this.emitir(itens);
    }

    tique() {
      if (this.estado !== "conectado") return;
      const agora = Date.now() / 1000;
      for (const k of this.streams) this.taxas[k] = this.smooth.taxa(k, agora);
      this.vigiarDados();
      this.tiques = (this.tiques || 0) + 1;
      if (this.tiques % 30 === 0 && this.gatt && this.gatt.connected) {
        this.op(async () => (await (await this.gatt.getPrimaryService("battery_service")).getCharacteristic("battery_level")).readValue())
          .then((b) => { this.bateria = b.getUint8(0); }).catch(() => {});
      }
      this.emitir([this.status()]);
    }

    // Depois de uma reconexão rápida, a pulseira pode aceitar as notificações e não mandar nada
    // (visto na BSN-01 em 18/12, com duas pulseiras). Se passar SEM_DADOS_MS sem nenhuma amostra,
    // derruba a conexão (o firmware reinicia a cada desconexão) e reconecta com os mesmos fluxos.
    vigiarDados() {
      if (!this.streams.length || this.abrindo || this.reconectando || this.desconectando) return;
      if (!this.gatt || !this.gatt.connected) return;
      const mudo = Date.now() - Math.max(this.ultimaAmostra || 0, this.conectadoEm || 0);
      if (this.ligados.has("pacote") && !this.pacoteRefeito && mudo >= SEM_PACOTE_MS) { this.refazerPacote(); return; }
      if (mudo < SEM_DADOS_MS) return;
      this.mudar("erro", "a pulseira parou de mandar dados — reiniciando a conexão…");
      this.gatt.disconnect();                  // dispara gattserverdisconnected → aoCair → reconectar
    }

    // O Linux relê os serviços logo depois de conectar (ver tentarGsfDepois) e pode trocar o objeto do
    // pacote único com a notificação já ligada: pega a característica nova e liga outra vez.
    async refazerPacote() {
      this.pacoteRefeito = true;
      this.ligados.delete("pacote");
      await this.lerServicoBsn();
      await this.definirFluxos(this.streams);
    }

    // -------------------------------------------------------- calibração e filtros
    aplicarCal() {
      const c = this.usarCal && this.dispositivo ? lerCal()[this.dispositivo.id] : null;
      this.pipeline.setMount(c ? c.Q : null, c ? c.gyroBias : [0, 0, 0]);
    }
    async salvarCal(id, cal) {
      if (!id) return;
      const todas = lerCal();
      if (cal) todas[id] = { ...cal, nome: this.dispositivo ? this.dispositivo.name : undefined }; else delete todas[id];
      localStorage.setItem(CHAVE_CAL, JSON.stringify(todas));
      this.aplicarCal();
    }
    async configurarFiltro(d) {
      if ("use_calibration" in d) { this.usarCal = !!d.use_calibration; delete d.use_calibration; this.aplicarCal(); }
      if (d.reset) { delete d.reset; this.pipeline.reset(); this.aplicarCal(); }
      this.pipeline.configure(d);
      this.emitir([this.status()]);
    }

    // -------------------------------------------------------- gravação (CSV no formato do bsn_stream.py)
    async gravar(on) {
      if (on && !this.rec) this.rec = { inicio: carimbo(), arquivos: {} };
      else if (!on) this.pararGravacao();
      this.emitir([this.status()]);
    }
    registrar(k, t, v) {
      const r = this.rec;
      if (!r) return;
      let a = r.arquivos[k];
      if (!a) a = r.arquivos[k] = { campos: Object.keys(v), linhas: ["t," + Object.keys(v).join(",")] };
      a.linhas.push(t.toFixed(4) + "," + a.campos.map((c) => v[c]).join(","));
    }
    pararGravacao() {
      const r = this.rec;
      this.rec = null;
      if (!r || !Object.keys(r.arquivos).length) { this.ultimaGravacao = null; return; }
      const arquivos = Object.entries(r.arquivos).map(([k, a]) => ({ nome: `${r.inicio}_${k}.csv`, fluxo: k, texto: a.linhas.join("\n") + "\n" }));
      const blob = zip(arquivos);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      const nome = (this.nomeExibido() || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "");
      // guardada para multi.html montar o arquivo com todas as pulseiras
      this.ultimaGravacao = { inicio: r.inicio, nome: nome || "BSN", arquivos };
      link.download = `bsn_${nome ? nome + "_" : ""}${r.inicio}.zip`;   // nome da pulseira: várias gravações ao mesmo tempo
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }
  }

  raiz.BsnBle = { BleBackend, zip, crc32, FLUXOS, CONFIG, DISPONIVEIS, PADRAO, lerModo, salvarModo };
})(typeof window !== "undefined" ? window : globalThis);
