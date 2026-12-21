// Pulseira VIRTUAL, só para demonstrar o painel: nenhum Bluetooth, nenhum dado real.
// Herda do BleBackend (filtros, calibração, gravação de CSV, status) e troca a conexão por um gerador
// que monta os MESMOS pacotes binários da pulseira (mesmos decodificadores de bsn_ble.js), então o
// painel se comporta como com uma pulseira de verdade. Simula também o erro de escala do giroscópio
// (razão ~0,936 sem correção), para que o teste de giro e o modo de manutenção possam ser vistos.
"use strict";
(function (raiz) {
  const { BleBackend, FLUXOS, CONFIG, DISPONIVEIS } = raiz.BsnBle;
  const RAD = Math.PI / 180, G = 9.80665;
  const NOME = "BSN-DEMO (virtual)";
  const ESCALA_UNIDADE = 0.9355;               // escala "de fábrica" da pulseira virtual (como a BIOX8)
  const TAXA = { euler: 52, rotmat: 52, heading: 52, gravity: 52, raw: 10.6, quat: 10.6, pacote: 52 };
  const CAL_S = 30;                            // o firmware real espera 30 s com o LED branco

  // ---------------------------------------------------------------- codificadores (inversos de FLUXOS)
  const dv = (n) => new DataView(new ArrayBuffer(n));
  const clamp16 = (x) => Math.max(-32768, Math.min(32767, Math.round(x)));
  const ENC = {
    quat: (s) => { const d = dv(16); s.q.forEach((x, i) => d.setInt32(4 * i, Math.round(x * 2 ** 30), true)); return d; },
    raw: (s) => {
      const d = dv(18), a = s.acc.map((x) => x * 1024), w = s.gyro.map((x) => x * 32);
      [...a, ...w, 0, 0, 0].forEach((x, i) => d.setInt16(2 * i, clamp16(x), true)); return d;
    },
    euler: (s) => { const d = dv(12); [s.roll, s.pitch, s.yaw].forEach((x, i) => d.setInt32(4 * i, Math.round(x * 65536), true)); return d; },
    rotmat: (s) => { const d = dv(18); s.R.flat().forEach((x, i) => d.setInt16(2 * i, clamp16(x * 16384), true)); return d; },
    heading: (s) => { const d = dv(4); d.setInt32(0, Math.round(s.heading * 65536), true); return d; },
    pacote: (s) => {
      const d = dv(20); d.setUint16(0, s.n & 0xffff, true);
      [s.roll * 100, s.pitch * 100, s.yaw * 100, ...s.acc.map((x) => x * 1024), ...s.gyro.map((x) => x * 32)]
        .forEach((x, i) => d.setInt16(2 + 2 * i, clamp16(x), true)); return d;
    },
    gravity: (s) => { const d = dv(12); s.grav.forEach((x, i) => d.setFloat32(4 * i, x, true)); return d; },
  };

  // R = Rz(yaw)·Ry(pitch)·Rx(roll), a mesma convenção que o painel usa para tirar os ângulos da matriz
  function matriz(r, p, y) {
    const [cr, sr, cp, sp, cy, sy] = [Math.cos(r), Math.sin(r), Math.cos(p), Math.sin(p), Math.cos(y), Math.sin(y)];
    return [
      [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
      [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
      [-sp, cp * sr, cp * cr],
    ];
  }
  function quaternio(R) {
    const tr = R[0][0] + R[1][1] + R[2][2];
    let w, x, y, z;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (R[2][1] - R[1][2]) / s; y = (R[0][2] - R[2][0]) / s; z = (R[1][0] - R[0][1]) / s; }
    else if (R[0][0] > R[1][1] && R[0][0] > R[2][2]) { const s = Math.sqrt(1 + R[0][0] - R[1][1] - R[2][2]) * 2; w = (R[2][1] - R[1][2]) / s; x = s / 4; y = (R[0][1] + R[1][0]) / s; z = (R[0][2] + R[2][0]) / s; }
    else if (R[1][1] > R[2][2]) { const s = Math.sqrt(1 + R[1][1] - R[0][0] - R[2][2]) * 2; w = (R[0][2] - R[2][0]) / s; x = (R[0][1] + R[1][0]) / s; y = s / 4; z = (R[1][2] + R[2][1]) / s; }
    else { const s = Math.sqrt(1 + R[2][2] - R[0][0] - R[1][1]) * 2; w = (R[1][0] - R[0][1]) / s; x = (R[0][2] + R[2][0]) / s; y = (R[1][2] + R[2][1]) / s; z = s / 4; }
    return [w, x, y, z];
  }
  const ruido = (s) => s * (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  const wrap = (a) => ((a + 180) % 360 + 360) % 360 - 180;

  class DemoBackend extends BleBackend {
    constructor() {
      super();
      this.cena = "parada"; this.cenaT0 = 0; this.timer = null;
      this.gsfGravado = null; this.gsfEmUso = 10000;      // pulseira virtual "nova": sem fator gravado
      this.bateria = 87; this.divisor = 1;
    }
    get suportado() { return true; }
    status() { return { ...super.status(), demo: true, cena: this.cena }; }

    post(caminho, corpo = {}) {
      if (caminho === "/api/demo") { if (corpo.t0) this.corpoT0 = corpo.t0; this.mudarCena(corpo.cena); return Promise.resolve(); }
      return super.post(caminho, corpo);
    }

    // ------------------------------------------------------------ "conexão"
    async conectar() {
      if (this.estado === "conectado") return;
      // id por aba de multi.html (nome do quadro: aba1, aba2…) ou "PAINEL" na página de uma pulseira:
      // cada pulseira virtual tem o próprio apelido e a própria calibração, que sobrevivem a recarregar
      const id = "DEMO-" + ((window.name || "").replace(/^bsn-/, "") || "PAINEL").toUpperCase();
      this.dispositivo = { id, name: this.nomeGravado || NOME };
      this.nomePendente = null;
      this.mudar("conectando");
      this.conectadoEm = Date.now();
      await new Promise((r) => setTimeout(r, 900));
      this.info = this.infoFalsa();
      this.gsf = { stored: this.gsfGravado, active: this.gsfEmUso };
      this.pipeline.reset(); this.aplicarCal();
      this.chars = Object.fromEntries([...DISPONIVEIS, "pacote"].map((k) => [k, true]));
      this.taxaEnvio = { stored: this.divisor, active: this.divisor };
      this.streams = []; this.ligados.clear(); this.smooth = new raiz.BsnFiltros.TimeSmoother();
      this.t0 = performance.now(); this.tSim = 0; this.yawVerdade = 0; this.yawMedido = 0; this.Rant = null;
      this.mudarCena("parada", true);                     // o firmware calibra parado nos primeiros 30 s
      this.mudar("conectado");
      await this.definirModo(this.modo, this.div, false);      // taxa e fluxos do modo
      this.timer = setInterval(() => this.gerar(), 20);
    }
    async desconectar() {
      clearInterval(this.timer); this.timer = null;
      this.streams = []; this.taxas = {}; this.ligados.clear(); this.perda = null;
      this.pararGravacao();
      if (this.gsfGravado) this.gsfEmUso = this.gsfGravado;  // como no firmware: vale na próxima conexão
      this.mudar("desconectado");
    }
    get aberta() { return this.estado === "conectado"; }
    async notificar() { /* sem Bluetooth: gerar() olha quais fluxos estão ligados */ }
    async gravarDivisor(n) { this.divisor = n; return { stored: n, active: n }; }
    async gravarNomePulseira(nome) {           // a virtual "grava" o nome e o anuncia na próxima conexão
      nome = this.validarNomePulseira(nome);
      if (this.estado !== "conectado") throw new Error("pulseira sem conexão");
      this.nomeGravado = this.nomePendente = nome;
      this.renomear(nome);
      return nome;
    }
    async lerGsf() { return { stored: this.gsfGravado, active: this.gsfEmUso }; }
    async gravarGsf(valor) {
      valor = Math.round(Number(valor));
      if (!(valor >= 8000 && valor <= 13000)) throw new Error("fator fora da faixa 8000..13000");
      if (this.estado !== "conectado") throw new Error("pulseira sem conexão");
      this.gsfGravado = valor;
      this.gsf = await this.lerGsf();
      this.emitir([this.status()]);
      return this.gsf;
    }
    tique() {
      if (this.estado === "conectado" && Math.random() < 0.01) this.bateria = Math.max(5, this.bateria - 1);
      super.tique();
    }
    infoFalsa() {
      const v = {
        cfg_fusion: { frequency_hz: 50, feature: "0x00000000" }, cfg_name: { text: "DEMO" },
        cfg_conn: { min_interval_ms: 7.5, max_interval_ms: 30, slave_latency: 0, supervision_timeout_ms: 3200 },
        cfg_fw: { version: "virtual (demonstração)" },
        cfg_cal: { enabled: 0, threshold: 100, feature1: "0x00000000", feature2: "0x00000000" },
        cfg_adv: { adv_interval_ms: 500, adv_timeout_s: 0 }, cfg_url: { text: "(demonstração)" },
      };
      const info = Object.fromEntries(CONFIG.map((c) => [c.key, { desc: c.desc, hex: "(simulado)", value: v[c.key] }]));
      info.battery = { desc: "Nível de bateria (%)", hex: "(simulado)", value: { battery_pct: this.bateria } };
      return info;
    }

    // ------------------------------------------------------------ movimento simulado
    // cenas: "parada" (na mesa), "livre" (mexendo devagar), "giro" (3 voltas sobre a mesa e para)
    mudarCena(cena, inicial = false) {
      if (!["parada", "livre", "giro", "corpo"].includes(cena)) return;
      this.cena = cena; this.cenaT0 = this.tSim || 0;
      this.base = this.yawVerdade || 0;
      this.cenaInicial = inicial;
      if (!inicial) this.emitir([this.status()]);
    }
    noCorpo(unix) {
      const C = raiz.BsnCorpo;
      if (!C || !this.corpoT0) return null;
      if (!this.segCache || unix - this.segCache.t > 1) {
        let assoc = {};
        try { assoc = JSON.parse(localStorage.getItem(C.CHAVE)).assoc || {}; } catch { /* nada associado */ }
        this.segCache = { t: unix, seg: Object.keys(assoc).find((s) => assoc[s].id === this.dispositivo.id) || null };
      }
      if (!this.segCache.seg) return null;
      const [roll, pitch, yaw] = C.paraEuler(C.simSensor(this.dispositivo.id, this.segCache.seg, unix - this.corpoT0 / 1000));
      return { roll, pitch, yaw };
    }
    verdade(t) {
      const dt = t - this.cenaT0;
      if (this.cenaInicial && this.cena === "parada" && t > CAL_S + 2) this.mudarCena("livre");
      let roll = 0, pitch = 0, yaw = this.yawVerdade;
      if (this.cena === "livre") {
        const a = Math.min(1, dt / 3);                    // entra suave
        roll = a * (18 * Math.sin(2 * Math.PI * dt / 7.3) + 6 * Math.sin(2 * Math.PI * dt / 2.9));
        pitch = a * (14 * Math.sin(2 * Math.PI * dt / 9.1 + 1));
        yaw = this.base + a * 30 * Math.sin(2 * Math.PI * dt / 11);
      } else if (this.cena === "giro") {
        const T = 12, u = Math.min(1, Math.max(0, (dt - 2) / T));  // 2 s parada, 12 s girando, depois parada
        yaw = this.base - 1080 * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
        if (u >= 1 && dt > T + 2 + 20) this.mudarCena("parada");
      }
      return { roll, pitch, yaw };
    }
    gerar() {
      if (this.estado !== "conectado") return;
      const agora = (performance.now() - this.t0) / 1000;
      const passo = 1 / TAXA.euler;
      while (this.tSim + passo <= agora) {
        this.tSim += passo;
        // cena "corpo": a pulseira presa no segmento que a aba Corpo associou a ela (bsn_corpo.js)
        const c = this.cena === "corpo" ? this.noCorpo((performance.timeOrigin + this.t0) / 1000 + this.tSim) : null;
        const v = c || this.verdade(this.tSim);
        if (c) { this.yawVerdade = this.yawMedido = v.yaw; }
        // a pulseira mede o yaw com a escala da unidade × fator em uso (×10000), mais uma deriva lenta
        const escala = ESCALA_UNIDADE * this.gsfEmUso / 10000;
        this.yawMedido += escala * wrap(v.yaw - this.yawVerdade) + 0.004 * passo;
        this.yawVerdade = v.yaw;
        const roll = v.roll + ruido(0.08), pitch = v.pitch + ruido(0.08), yaw = wrap(this.yawMedido + ruido(0.05));
        const R = matriz(roll * RAD, pitch * RAD, yaw * RAD);
        // giroscópio a partir do movimento sem ruído (derivar os ângulos ruidosos daria vários °/s parado)
        const Rl = matriz(v.roll * RAD, v.pitch * RAD, this.yawMedido * RAD);
        let gyro = [0, 0, 0];
        if (this.Rant) {                                    // ω no corpo: Rantᵀ·R ≈ I + [ω]× dt
          const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => this.Rant[0][i] * Rl[0][j] + this.Rant[1][i] * Rl[1][j] + this.Rant[2][i] * Rl[2][j]));
          gyro = [(M[2][1] - M[1][2]) / 2, (M[0][2] - M[2][0]) / 2, (M[1][0] - M[0][1]) / 2].map((x) => x / passo / RAD);
        }
        this.Rant = Rl;
        const grav = [R[2][0] * G, R[2][1] * G, R[2][2] * G];
        const s = {
          roll, pitch, yaw, R, q: quaternio(R), grav,
          heading: ((-yaw % 360) + 360) % 360,
          acc: grav.map((x) => x / G + ruido(0.004)), gyro: gyro.map((x) => x + ruido(0.15)),
        };
        const ts = this.t0 + this.tSim * 1000;
        const n = s.n = Math.round(this.tSim * TAXA.euler);
        for (const f of FLUXOS) {
          if (!ENC[f.key] || !this.ligados.has(f.key)) continue;
          if (n % (TAXA[f.key] < 52 ? 5 : this.divisor) !== 0) continue;   // raw e quat a ~10 Hz, como no firmware
          this.aoNotificar(f, { target: { value: ENC[f.key](s) }, timeStamp: ts });
        }
      }
    }
  }

  raiz.BsnDemo = { DemoBackend, NOME };
})(typeof window !== "undefined" ? window : globalThis);
