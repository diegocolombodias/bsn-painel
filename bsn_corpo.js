// Rastreamento do corpo com várias BSNs (aba "Corpo" de multi.html): esqueleto, calibração
// (mesa, postura N e frente), ângulos articulares, gravação e a simulação usada pelas pulseiras
// virtuais. Sem bibliotecas. Plano: docs/plano_aba_corpo.md.
//
// Referenciais
//   mundo das pulseiras: z para cima; o rumo (yaw) é comum se elas começaram alinhadas na mesa
//   corpo (tela e CSV): x = frente da pessoa, y = esquerda, z = cima
//   segmento: X = frente, Y = ao longo do segmento, para o lado proximal, Z = direita; o mesmo nos
//     dois lados (os sinais dos ângulos levam o lado em conta)
// Na postura N (em pé, braços ao lado do corpo, palmas voltadas para as coxas) todo segmento tem a
// orientação B. A calibração guarda, para cada pulseira, como ela está presa no segmento (M):
//   segmento(t) = Rz(-ψ) · pulseira(t) · M,   M = pulseira(postura)ᵀ · Rz(ψ) · B
// ψ é a direção para onde a pessoa olha, no referencial das pulseiras.
"use strict";
(function (raiz) {
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;
  const lim1 = (x) => Math.max(-1, Math.min(1, x));
  const mm = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const tr = (A) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[j][i]));
  const mv = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const soma = (a, b) => a.map((x, i) => x + b[i]);
  const esc = (a, s) => a.map((x) => x * s);
  const pe = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return a.map((x) => x / n); };
  const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
  const Ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
  const Rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // mesma convenção das pulseiras: R = Rz(yaw)·Ry(pitch)·Rx(roll), sensor -> mundo, graus
  const deEuler = (r, p, y) => mm(Rz(y * RAD), mm(Ry(p * RAD), Rx(r * RAD)));
  const paraEuler = (m) => [Math.atan2(m[2][1], m[2][2]) * DEG, -Math.asin(lim1(m[2][0])) * DEG, Math.atan2(m[1][0], m[0][0]) * DEG];
  const rumo = (m) => Math.atan2(m[1][0], m[0][0]) * DEG;
  function ortonormal(M) {
    const x = unit([M[0][0], M[1][0], M[2][0]]);
    let y = [M[0][1], M[1][1], M[2][1]];
    y = unit(soma(y, esc(x, -pe(x, y))));
    const z = vet(x, y);
    return [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]];
  }
  const media = (ms) => ortonormal(ms.reduce((S, M) => S.map((r, i) => r.map((x, j) => x + M[i][j])), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]));
  const anguloEntre = (A, B) => { const R = mm(tr(A), B); return Math.acos(lim1((R[0][0] + R[1][1] + R[2][2] - 1) / 2)) * DEG; };
  function eixoAngulo(R) {
    const ang = Math.acos(lim1((R[0][0] + R[1][1] + R[2][2] - 1) / 2)) * DEG;
    return { ang, eixo: unit([R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]]) };
  }
  function quat(R) {
    const t = R[0][0] + R[1][1] + R[2][2];
    let w, x, y, z;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (R[2][1] - R[1][2]) / s; y = (R[0][2] - R[2][0]) / s; z = (R[1][0] - R[0][1]) / s; }
    else if (R[0][0] > R[1][1] && R[0][0] > R[2][2]) { const s = Math.sqrt(1 + R[0][0] - R[1][1] - R[2][2]) * 2; w = (R[2][1] - R[1][2]) / s; x = s / 4; y = (R[0][1] + R[1][0]) / s; z = (R[0][2] + R[2][0]) / s; }
    else if (R[1][1] > R[2][2]) { const s = Math.sqrt(1 + R[1][1] - R[0][0] - R[2][2]) * 2; w = (R[0][2] - R[2][0]) / s; x = (R[0][1] + R[1][0]) / s; y = s / 4; z = (R[1][2] + R[2][1]) / s; }
    else { const s = Math.sqrt(1 + R[2][2] - R[0][0] - R[1][1]) * 2; w = (R[1][0] - R[0][1]) / s; x = (R[0][2] + R[2][0]) / s; y = (R[1][2] + R[2][1]) / s; z = s / 4; }
    return w < 0 ? [-w, -x, -y, -z] : [w, x, y, z];
  }
  // R = Rz(a)·Rx(b)·Ry(c): a no eixo Z do segmento pai (direita), b no X (frente), c no Y (longo)
  const zxy = (R) => [Math.atan2(-R[0][1], R[1][1]) * DEG, Math.asin(lim1(R[2][1])) * DEG, Math.atan2(-R[2][0], R[2][2]) * DEG];
  const deZxy = (a, b, c) => mm(Rz(a * RAD), mm(Rx(b * RAD), Ry(c * RAD)));
  // segmento -> corpo na postura N: X (frente) -> x, Y (cima) -> z, Z (direita) -> -y
  const B = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];

  // ------------------------------------------------------------ modelo
  const SEGMENTOS = [
    { id: "pelve", nome: "Pelve", pai: null, grupo: "tronco" },
    { id: "tronco", nome: "Tronco", pai: "pelve", grupo: "tronco" },
    { id: "cabeca", nome: "Cabeça", pai: "tronco", grupo: "tronco" },
    ...[["d", "direito", "direita", 1], ["e", "esquerdo", "esquerda", -1]].flatMap(([s, m, f, lado]) => [
      { id: `braco_${s}`, nome: `Braço ${m}`, pai: "tronco", lado, grupo: "sup" },
      { id: `antebraco_${s}`, nome: `Antebraço ${m}`, pai: `braco_${s}`, lado, grupo: "sup" },
      { id: `mao_${s}`, nome: `Mão ${f}`, pai: `antebraco_${s}`, lado, grupo: "sup" },
      { id: `coxa_${s}`, nome: `Coxa ${f}`, pai: "pelve", lado, grupo: "inf" },
      { id: `perna_${s}`, nome: `Perna ${f}`, pai: `coxa_${s}`, lado, grupo: "inf" },
      { id: `pe_${s}`, nome: `Pé ${m}`, pai: `perna_${s}`, lado, grupo: "inf" },
    ]),
  ];
  const SEG = Object.fromEntries(SEGMENTOS.map((s) => [s.id, s]));
  // Graus de liberdade de cada tipo de articulação (livres): na sequência Z-X-Y do filho em relação ao
  // pai, a faixa permitida de cada componente, ou null se ela não existe. O cotovelo só flexiona (Z) e
  // prona (Y): o desvio lateral (X) que aparece nas medidas é erro (sobretudo do rumo de cada pulseira,
  // que não tem magnetômetro) e é descartado. Ombro, quadril e coluna ficam com os 3 graus.
  function restringir(t, R) {
    if (!t.livres) return R;
    const v = zxy(R).map((x, i) => (t.livres[i] ? Math.max(t.livres[i][0], Math.min(t.livres[i][1], x)) : 0));
    return deZxy(...v);
  }

  // de: ângulos clínicos a partir de zxy(pai ᵀ · filho); para: o inverso (usado na simulação)
  const TIPOS = {
    ombro: { nomes: ["flexão", "abdução", "rotação interna"], chaves: ["flexao", "abducao", "rotacao_interna"],
      de: (a, b, c, l) => [a, -l * b, l * c], para: (v, l) => [v[0], -l * v[1], l * v[2]] },
    cotovelo: { nomes: ["flexão", "pronação"], chaves: ["flexao", "pronacao"], livres: [[-10, 160], null, [-110, 110]],
      de: (a, b, c, l) => [a, l * c], para: (v, l) => [v[0], 0, l * v[1]] },
    punho: { nomes: ["flexão", "desvio radial"], chaves: ["flexao", "desvio_radial"], livres: [[-90, 90], [-45, 45], null],
      de: (a, b, c, l) => [l * b, a], para: (v, l) => [v[1], l * v[0], 0] },
    joelho: { nomes: ["flexão"], chaves: ["flexao"], livres: [[-160, 5], null, null], de: (a) => [-a], para: (v) => [-v[0], 0, 0] },
    tornozelo: { nomes: ["dorsiflexão"], chaves: ["dorsiflexao"], livres: [[-60, 50], null, null], de: (a) => [a], para: (v) => [v[0], 0, 0] },
    coluna: { nomes: ["flexão", "inclinação à direita", "rotação à esquerda"], chaves: ["flexao", "inclinacao_direita", "rotacao_esquerda"],
      de: (a, b, c) => [-a, b, c], para: (v) => [-v[0], v[1], v[2]] },
  };
  const ARTICULACOES = [
    { id: "lombar", nome: "Tronco sobre a pelve", pai: "pelve", filho: "tronco", tipo: "coluna" },
    { id: "pescoco", nome: "Pescoço", pai: "tronco", filho: "cabeca", tipo: "coluna" },
    ...[["d", "direito", "direita", 1], ["e", "esquerdo", "esquerda", -1]].flatMap(([s, m, f, lado]) => [
      { id: `ombro_${s}`, nome: `Ombro ${m}`, pai: "tronco", filho: `braco_${s}`, tipo: "ombro", lado },
      { id: `cotovelo_${s}`, nome: `Cotovelo ${m}`, pai: `braco_${s}`, filho: `antebraco_${s}`, tipo: "cotovelo", lado },
      { id: `punho_${s}`, nome: `Punho ${m}`, pai: `antebraco_${s}`, filho: `mao_${s}`, tipo: "punho", lado },
      { id: `quadril_${s}`, nome: `Quadril ${m}`, pai: "pelve", filho: `coxa_${s}`, tipo: "ombro", lado },
      { id: `joelho_${s}`, nome: `Joelho ${m}`, pai: `coxa_${s}`, filho: `perna_${s}`, tipo: "joelho", lado },
      { id: `tornozelo_${s}`, nome: `Tornozelo ${m}`, pai: `perna_${s}`, filho: `pe_${s}`, tipo: "tornozelo", lado },
    ]),
  ];
  const ART_DO = Object.fromEntries(ARTICULACOES.map((j) => [j.filho, j]));
  // segmentos que dão a frente no passo 3 e o sentido do giro (+: braço ou coxa erguidos à frente; -: tronco inclinado)
  const SINAL_FRENTE = { braco_d: 1, antebraco_d: 1, mao_d: 1, braco_e: 1, antebraco_e: 1, mao_e: 1, coxa_d: 1, coxa_e: 1, tronco: -1, pelve: -1 };

  // proporções médias em fração da altura (tabelas antropométricas usuais, p. ex. Winter)
  function cinematica(O, H) {
    const P = {}, pelve = [0, 0, 0.53 * H];
    const ponta = (seg, ini, v) => { const fim = soma(ini, mv(O[seg], esc(v, H))); P[seg] = [ini, fim]; return fim; };
    const quadril = (l) => soma(pelve, mv(O.pelve, [0, 0, 0.095 * H * l]));
    P.pelve = [quadril(-1), quadril(1)];
    const pescoco = ponta("tronco", pelve, [0, 0.288, 0]);
    ponta("cabeca", pescoco, [0, 0.11, 0]);
    for (const [s, l] of [["d", 1], ["e", -1]]) {
      const ombro = soma(pescoco, mv(O.tronco, [0, -0.03 * H, 0.13 * H * l]));
      P[`ombro_${s}`] = [pescoco, ombro];
      ponta(`mao_${s}`, ponta(`antebraco_${s}`, ponta(`braco_${s}`, ombro, [0, -0.186, 0]), [0, -0.146, 0]), [0, -0.108, 0]);
      ponta(`pe_${s}`, ponta(`perna_${s}`, ponta(`coxa_${s}`, quadril(l), [0, -0.245, 0]), [0, -0.246, 0]), [0.115, -0.039, 0]);
    }
    return P;
  }

  // ------------------------------------------------------------ rastreamento e calibração
  const CHAVE = "bsn_corpo";
  const lerCfg = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };

  class Rastreador {
    constructor() {
      const c = lerCfg();
      this.altura = c.altura >= 1 && c.altura <= 2.4 ? c.altura : 1.70;
      this.assoc = c.assoc && typeof c.assoc === "object" ? c.assoc : {};   // segmento -> {id, cor}
      this.restrito = c.restrito !== false; this.corr = {};
      this.cal = null; this.alin = {}; this.buf = {}; this.ult = {}; this.pulseiras = []; this.rec = null; this.eventos = [];
    }
    salvar() { localStorage.setItem(CHAVE, JSON.stringify({ altura: this.altura, assoc: this.assoc, restrito: this.restrito })); }
    associar(seg, id) {
      const antiga = Object.values(this.assoc).find((a) => a.id === id);
      for (const [s, a] of Object.entries(this.assoc)) if (s === seg || (id && a.id === id)) delete this.assoc[s];
      if (id) {
        let cor = antiga ? antiga.cor : null;
        if (cor == null) { const usadas = new Set(Object.values(this.assoc).map((a) => a.cor)); cor = 0; while (usadas.has(cor)) cor++; }
        this.assoc[seg] = { id, cor };
      }
      this.salvar();
    }
    segmentoDe(id) { return Object.keys(this.assoc).find((s) => this.assoc[s].id === id) || null; }
    nome(id) { const p = this.pulseiras.find((x) => x.id === id); return p ? p.nome : id; }
    conectada(id) { return this.pulseiras.some((p) => p.id === id && p.conectado); }
    // ids das pulseiras associadas, conectadas e com dados recentes
    ativas(agora) { return Object.values(this.assoc).map((a) => a.id).filter((id) => this.conectada(id) && this.ult[id] && agora - this.ult[id].chegada < 1.5); }

    // pulseiras: [{id, nome, conectado, conexao, demo, euler: {t, v} | null}]
    amostrar(pulseiras, agora) {
      this.pulseiras = pulseiras;
      for (const p of pulseiras) {
        const e = p.euler, u = this.ult[p.id];
        if (!p.conectado || !e || (u && u.t === e.t && u.conexao === p.conexao)) continue;
        const R = mm(this.alinhamento(p.id, p.conexao), deEuler(e.v.roll_deg, e.v.pitch_deg, e.v.yaw_deg));
        this.ult[p.id] = { R, t: e.t, chegada: agora, conexao: p.conexao };
        const b = this.buf[p.id] || (this.buf[p.id] = []);
        b.push({ t: agora, R });
        while (b.length && agora - b[0].t > 3) b.shift();
      }
      if (this.rec) this.registrar(agora);
    }
    alinhamento(id, conexao) { const a = this.alin[id]; return a && a.conexao === conexao ? Rz(-a.yaw * RAD) : I3; }

    orientacoes(agora) {
      const O = {}, estado = {};
      // os segmentos vêm em ordem (pai antes do filho): o filho já é restringido em relação ao pai final
      for (const s of SEGMENTOS) {
        const a = this.assoc[s.id], u = a && this.ult[a.id], c = a && this.cal && this.cal.sensores[a.id];
        estado[s.id] = !a ? "livre" : !this.conectada(a.id) || !u || agora - u.chegada > 1.5 ? "sem dados"
          : !c ? "sem calibração" : c.conexao !== u.conexao ? "recalibrar" : this.cal.frente !== "medida" ? "sem frente" : "ok";
        O[s.id] = estado[s.id] === "ok" ? mm(Rz(-this.psiDe(c) * RAD), mm(u.R, c.M)) : s.pai ? O[s.pai] : B;
        const j = ART_DO[s.id];
        if (this.restrito && j && estado[s.id] === "ok" && estado[j.pai] === "ok") {
          if (j.tipo === "cotovelo") O[s.id] = this.corrigirRumo(a.id, O[j.pai], O[s.id], agora);
          O[s.id] = mm(O[j.pai], restringir(TIPOS[j.tipo], mm(tr(O[j.pai]), O[s.id])));
        }
      }
      return { O, estado };
    }
    // Correção do rumo do antebraço pelo cotovelo (dobradiça de 2 graus: flexão em Z e pronação em Y).
    // A inclinação do antebraço (gravidade) não depende do rumo da pulseira, que deriva sem magnetômetro.
    // Com o braço U conhecido, ela basta para achar a flexão e a pronação; a diferença de rumo entre esse
    // antebraço e o medido é o erro de rumo, corrigido aos poucos (constante de 2 s). Só se corrige quando
    // dá para observar: eixo do cotovelo fora da vertical e antebraço fora da vertical.
    corrigirRumo(id, U, F, agora) {
      const k = this.corr[id] || (this.corr[id] = { d: 0, t: agora });
      let Fc = mm(Rz(k.d * RAD), F);
      const dt = Math.min(0.5, Math.max(0, agora - k.t)); k.t = agora;
      if (!dt) return Fc;
      const u = U[2], g = Fc[2], q = 1 - g[1] * g[1] - u[2] * u[2];       // u = Uᵀ·cima, g = Fᵀ·cima
      const obs = Math.sqrt(Math.max(0, 1 - u[2] * u[2])) * Math.sqrt(Math.max(0, 1 - g[1] * g[1]));
      if (q <= 0 || obs < 0.3) return Fc;
      const [a0, , c0] = zxy(mm(tr(U), Fc)), dif = (x, y) => Math.abs(((x - y + 540) % 360) - 180);
      let melhor = null;
      for (const sx of [1, -1]) {
        const w = [sx * Math.sqrt(q), g[1], u[2]];
        const a = (Math.atan2(u[1], u[0]) - Math.atan2(w[1], w[0])) * DEG, c = (Math.atan2(w[0], w[2]) - Math.atan2(g[0], g[2])) * DEG;
        const e = dif(a, a0) + dif(c, c0);
        if (!melhor || e < melhor.e) melhor = { a, c, e };
      }
      const Re = mm(mm(U, deZxy(melhor.a, 0, melhor.c)), tr(Fc)), delta = Math.atan2(Re[1][0], Re[0][0]) * DEG;
      const ganho = (1 - Math.exp(-dt / 2)) * Math.min(1, (obs - 0.3) / 0.4);
      k.d = ((k.d + ganho * delta + 540) % 360) - 180;
      return mm(Rz(k.d * RAD), F);
    }
    angulos(O, estado) {
      return ARTICULACOES.filter((j) => estado[j.filho] === "ok").map((j) => {
        const t = TIPOS[j.tipo];
        return { j, t, vals: t.de(...zxy(mm(tr(O[j.pai]), O[j.filho])), j.lado || 1), parcial: estado[j.pai] !== "ok" };
      });
    }

    // parada: na janela (1,5 s), nenhuma pulseira girou mais que lim (3°) em relação à última amostra.
    // Na frente, com os braços estendidos, o tremor passa de 3°: lá a janela é 1 s e o limite 8°.
    parado(ids, agora, lim = 3, jan = 1.5) {
      for (const id of ids) {
        const b = (this.buf[id] || []).filter((x) => agora - x.t <= jan);
        if (b.length < 5 || b[b.length - 1].t - b[0].t < 0.7 * jan) return { ok: false, porque: `${this.nome(id)}: poucos dados` };
        const R = b[b.length - 1].R;
        const max = Math.max(...b.map((x) => anguloEntre(x.R, R)));
        if (max > lim) return { ok: false, porque: `segure parado (${this.nome(id)} mexeu ${max.toFixed(0)}°)` };
      }
      return { ok: true };
    }
    capturar(ids, agora) {
      return Object.fromEntries(ids.map((id) => [id, media((this.buf[id] || []).filter((x) => agora - x.t <= 1).map((x) => x.R))]));
    }
    alinharMesa(ids) {
      const desv = [];
      for (const id of ids) {
        const u = this.ult[id];
        const Rbruto = mm(tr(this.alinhamento(id, u.conexao)), u.R);
        if (Math.abs(Rbruto[2][2]) < 0.94) throw new Error(`${this.nome(id)} não está deitada (inclinação de ${(Math.acos(lim1(Math.abs(Rbruto[2][2]))) * DEG).toFixed(0)}°)`);
        desv.push([id, rumo(Rbruto), Rbruto]);
      }
      for (const [id, y, Rb] of desv) {
        this.alin[id] = { yaw: y, conexao: this.ult[id].conexao };
        this.ult[id].R = mm(Rz(-y * RAD), Rb); this.buf[id] = [];
      }
      this.evento("mesa: rumos alinhados");
      if (this.cal) { this.cal = null; this.evento("calibração de postura descartada (rumos realinhados)"); }
      return desv;
    }
    calibrar(caps) {
      // a frente é obrigatória (passo 3): sem ela, abdução pode virar flexão, se a pessoa não estiver
      // de frente para a direção das pulseiras na mesa (visto pelo usuário em 21/12/2026)
      this.cal = { psi: 0, frente: "pendente", quando: Date.now(), sensores: {} }; this.corr = {};
      // psi de cada pulseira: null até o passo 3 medir a frente dela (aí vale o psi comum)
      for (const [id, Rcal] of Object.entries(caps)) this.cal.sensores[id] = { Rcal, conexao: this.ult[id].conexao, psi: null };
      this.recalcular();
      this.evento(`postura N calibrada (${Object.keys(caps).length} pulseira(s)); falta medir a frente`);
    }
    // Frente de cada pulseira no referencial dela: a própria, se ela girou no passo 3; se não, a comum
    // (que só vale se o rumo dela estiver alinhado com o das outras: ligadas juntas ou "Alinhar na mesa").
    psiDe(c) { return c.psi != null ? c.psi : this.cal.psi; }
    recalcular() {
      for (const c of Object.values(this.cal.sensores)) c.M = mm(tr(c.Rcal), mm(Rz(this.psiDe(c) * RAD), B));
    }
    // giro desde a postura N, das pulseiras que servem para achar a frente (membros superiores e tronco)
    giroFrente(caps) {
      let max = 0;
      for (const [id, R] of Object.entries(caps)) {
        const s = SEG[this.segmentoDe(id)], c = this.cal && this.cal.sensores[id];
        if (s && c && SINAL_FRENTE[s.id] != null) max = Math.max(max, anguloEntre(c.Rcal, R));
      }
      return max;
    }
    // Braços erguidos à frente (ou a coxa, com a perna estendida à frente) giram em torno do eixo "direita"
    // da pessoa; o tronco inclinado à frente, em torno do eixo oposto. frente = cima × direita.
    // Cada pulseira que girou 30° ou mais tem a frente medida no próprio referencial: o rumo de cada uma
    // (sem magnetômetro, arbitrário desde que foi ligada) deixa de importar, e a mesa fica dispensável
    // para elas. As que não giraram mantêm a frente medida antes ou usam a comum.
    frente(caps) {
      const medidas = [];
      for (const [id, R] of Object.entries(caps)) {
        const s = SEG[this.segmentoDe(id)], c = this.cal && this.cal.sensores[id], sinal = s && SINAL_FRENTE[s.id];
        if (!c || !sinal) continue;
        const { ang, eixo } = eixoAngulo(mm(R, tr(c.Rcal)));
        if (ang < 30) continue;
        const d = esc(eixo, sinal);
        medidas.push({ id, c, ang, psi: Math.atan2(d[0], -d[1]) * DEG, incl: Math.asin(lim1(Math.abs(d[2]))) * DEG });
      }
      if (!medidas.length) return null;
      for (const m of medidas) m.c.psi = m.psi;
      // frente comum: média circular das frentes próprias, pesada pelo giro
      const todas = Object.values(this.cal.sensores).filter((c) => c.psi != null);
      const sx = todas.reduce((a, c) => a + Math.cos(c.psi * RAD), 0), sy = todas.reduce((a, c) => a + Math.sin(c.psi * RAD), 0);
      this.cal.psi = Math.atan2(sy, sx) * DEG;
      const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
      const espalhamento = Math.max(...todas.map((c) => dif(c.psi, this.cal.psi)));
      this.cal.frente = "medida"; this.cal.eixoVertical = Math.max(...medidas.map((m) => m.incl));
      this.recalcular();
      this.evento(`frente medida: ${medidas.map((m) => `${this.nome(m.id)} ${m.psi.toFixed(1)}° (giro ${m.ang.toFixed(0)}°, eixo ${m.incl.toFixed(1)}° fora da horizontal)`).join("; ")}; comum ${this.cal.psi.toFixed(1)}°`);
      return { psi: this.cal.psi, inclinacao: this.cal.eixoVertical, n: medidas.length, espalhamento,
        semPropria: Object.keys(this.cal.sensores).filter((id) => this.cal.sensores[id].psi == null) };
    }

    // ---------------------------------------------------------- gravação, numa base de 50 Hz
    evento(texto) { this.eventos.push(`${new Date().toLocaleTimeString("pt-BR")} ${texto}`); if (this.rec) this.rec.eventos.push(this.eventos[this.eventos.length - 1]); }
    gravar(on) {
      if (on) {
        const segs = SEGMENTOS.filter((s) => this.assoc[s.id]).map((s) => s.id);
        const arts = ARTICULACOES.filter((j) => this.assoc[j.filho]);
        this.rec = { segs, arts, seg: [], ang: [], eventos: [], ultimo: 0, inicio: new Date() };
        return [];
      }
      const r = this.rec; this.rec = null;
      if (!r) return [];
      const cab1 = ["t", ...r.segs.flatMap((s) => [`${s}_ok`, `${s}_qw`, `${s}_qx`, `${s}_qy`, `${s}_qz`])];
      const cab2 = ["t", ...r.arts.flatMap((j) => [...TIPOS[j.tipo].chaves.map((k) => `${j.id}_${k}`), `${j.id}_parcial`])];
      const assoc = Object.entries(this.assoc).map(([s, a]) => `${SEG[s].nome} = ${this.nome(a.id)} (${a.id})`);
      const leia = [
        `Aba Corpo do painel BSN: gravação iniciada em ${r.inicio.toLocaleString("pt-BR")}.`, "",
        `Altura usada no boneco: ${this.altura.toFixed(2)} m. Pulseiras: ${assoc.join("; ") || "nenhuma"}.`,
        "Base de tempo: 50 Hz; cada linha repete a última amostra recebida de cada pulseira (sem interpolação).",
        "t: segundos desde 1/1/1970, relógio deste computador.", "",
        "corpo_segmentos.csv: quatérnio (w, x, y, z) de cada segmento, do segmento para o referencial do corpo.",
        "  Corpo: x = frente da pessoa, y = esquerda, z = cima. Segmento: X = frente, Y = ao longo do segmento",
        "  (para o lado proximal), Z = direita; na postura N todos coincidem. _ok = 0: sem calibração válida ou sem dados.",
        "corpo_angulos.csv: ângulos articulares em graus, 0 na postura N (em pé, braços ao lado, palmas para as coxas).",
        "  Sequência Z-X-Y do segmento distal em relação ao proximal (Z = direita, X = frente, Y = longo).",
        "  Sinais: flexão +; abdução +; rotação interna +; pronação +; desvio radial +; inclinação à direita +;",
        "  rotação à esquerda +; dorsiflexão +. _parcial = 1: o segmento proximal não tem pulseira e foi suposto",
        "  parado na postura N.",
        this.restrito ? "Articulações anatômicas (ligado): cotovelo só com flexão (-10 a 160°) e pronação (±110°); punho com flexão (±90°) e desvio (±45°); joelho e tornozelo com 1 grau. O resto da medida é descartado. O rumo do antebraço é corrigido pelo cotovelo (a inclinação do antebraço e o braço definem a flexão e a pronação; constante de 2 s)." : "Articulações livres: cada segmento segue só a pulseira dele (3 graus em todas as articulações).",
        "Limitação: sem magnetômetro, o rumo de cada pulseira deriva; ângulos que dependem do rumo relativo",
        "  (rotação do ombro, abdução) pioram com o tempo desde a calibração.", "",
        "Eventos:", ...this.eventos.slice(-20).map((e) => "  " + e), "",
      ];
      return [
        { nome: "corpo_segmentos.csv", texto: [cab1.join(","), ...r.seg].join("\n") + "\n" },
        { nome: "corpo_angulos.csv", texto: [cab2.join(","), ...r.ang].join("\n") + "\n" },
        { nome: "corpo_LEIAME.txt", texto: leia.join("\n") },
      ];
    }
    registrar(agora) {
      const r = this.rec;
      if (agora - r.ultimo < 0.0195) return;
      r.ultimo = agora;
      const { O, estado } = this.orientacoes(agora), t = agora.toFixed(3);
      r.seg.push([t, ...r.segs.flatMap((s) => estado[s] === "ok" ? [1, ...quat(O[s]).map((x) => x.toFixed(5))] : [0, "", "", "", ""])].join(","));
      const ang = Object.fromEntries(this.angulos(O, estado).map((a) => [a.j.id, a]));
      r.ang.push([t, ...r.arts.flatMap((j) => { const a = ang[j.id], n = TIPOS[j.tipo].chaves.length;
        return a ? [...a.vals.map((x) => x.toFixed(2)), a.parcial ? 1 : 0] : Array(n + 1).fill(""); })].join(","));
    }
  }

  // ------------------------------------------------------------ simulação (pulseiras virtuais)
  // Fases: 0–10 s postura N; 10–20 s braços erguidos à frente; 20–26 s volta à postura N; depois, exercícios.
  // A pessoa olha para ψ = 35° no referencial das pulseiras, cada pulseira está presa de um jeito e
  // o rumo de cada uma deriva até 0,02 °/s: a calibração tem de recuperar tudo isso.
  const SIM = { psi: 35 };
  const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x));
  function simFase(ts) {
    if (ts < 10) return "postura N: clique em Calibrar postura";
    if (ts < 13) return "erguendo os braços à frente";
    if (ts < 20) return "braços à frente: clique em Medir a frente";
    if (ts < 26) return "voltando à postura N";
    return "exercícios de ombro, cotovelo e antebraço";
  }
  function simAngulos(ts) {
    const fr = 90 * (suave((ts - 10) / 3) - suave((ts - 20) / 3)), v = { ombro_d: [fr, 0, 0], ombro_e: [fr, 0, 0] };
    if (ts >= 26) {
      const u = ts - 26, w = (T) => 2 * Math.PI * u / T, r = (A, T) => A * (1 - Math.cos(w(T))), s = (A, T) => A * Math.sin(w(T));
      Object.assign(v, {
        ombro_d: [r(60, 8), r(20, 11), s(15, 7)], cotovelo_d: [r(55, 5), s(50, 6)], punho_d: [s(20, 4), 0],
        ombro_e: [r(45, 9), r(30, 12), 0], cotovelo_e: [r(40, 4.5), s(-30, 7)], punho_e: [0, s(10, 5)],
        lombar: [s(8, 13), s(4, 17), s(6, 10)], pescoco: [0, 0, s(20, 9)],
      });
    }
    return v;
  }
  function simPose(ts) {
    const ang = simAngulos(ts), O = {};
    for (const s of SEGMENTOS) {
      if (!s.pai) { O[s.id] = B; continue; }
      const j = ARTICULACOES.find((a) => a.filho === s.id), t = TIPOS[j.tipo];
      O[s.id] = mm(O[s.pai], deZxy(...t.para(ang[j.id] || t.nomes.map(() => 0), j.lado || 1)));
    }
    return { O, ang };
  }
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  function simMontagem(id) {
    const h = hash(id);
    return deEuler((h % 4) * 90 + 7, ((h >> 2) % 3 - 1) * 35, ((h >> 4) % 8) * 45 + 5);
  }
  // orientação da pulseira virtual id, presa em seg, ts segundos depois do início da simulação
  function simSensor(id, seg, ts) {
    const deriva = ((hash(id) >> 7) % 5 - 2) * 0.01 * ts;
    return mm(Rz((SIM.psi + deriva) * RAD), mm(simPose(ts).O[seg], tr(simMontagem(id))));
  }

  // ------------------------------------------------------------ interface
  const CORES = ["--series-1", "--series-2", "--series-3", "--series-4", "--series-5", "--series-6", "--series-7", "--series-8"];
  const VISTAS = { persp: [-35, 15], frente: [0, 2], lado: [-90, 2], cima: [0, 89] };
  const ESTADO_TXT = { ok: "ok", "sem dados": "sem dados", "sem calibração": "calibre a postura", recalibrar: "reconectou: calibre a postura de novo", "sem frente": "meça a frente (passo 3)", livre: "" };
  const fmt = (x, d = 1) => (x == null || !isFinite(x) ? "—" : x.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const esperarMs = (ms) => new Promise((r) => setTimeout(r, ms));

  // sec: elemento onde montar; fonte.pulseiras(): lista como em Rastreador.amostrar, com cena(c, t0) nas virtuais
  function montarAba(sec, fonte) {
    const rast = new Rastreador();
    sec.innerHTML = `
<div class="corpo-grade">
  <div class="cartao corpo-vista">
    <div class="topo"><h2>Corpo</h2><span class="spacer"></span>
      <label class="muted">Vista <select class="c-vista"><option value="persp">perspectiva</option><option value="frente">de frente</option>
        <option value="lado">de lado (direito)</option><option value="cima">de cima</option></select></label>
      <label class="muted">Altura <input class="c-altura" type="number" min="1" max="2.4" step="0.01" style="width:72px"> m</label>
      <label class="muted" title="Ligado: o cotovelo só flexiona e prona, o punho só flexiona e desvia, joelho e tornozelo só flexionam, dentro das amplitudes normais. O resto da medida (erro de rumo e de posição da pulseira) é descartado."><input type="checkbox" class="c-restrito"> Articulações anatômicas</label></div>
    <canvas class="c-tela" role="img" aria-label="Esqueleto: clique num segmento para escolher a pulseira dele"></canvas>
    <div class="muted">Arraste para girar a vista. Clique num segmento para escolher a pulseira dele. Linha tracejada: segmento com pulseira, mas ainda sem a calibração completa (postura e frente).</div>
  </div>
  <div class="corpo-lado">
    <div class="cartao">
      <h2>Pulseiras no corpo</h2>
      <div class="muted c-dica">Pulseira no punho, como relógio: <b>Antebraço</b>. Pulseira no alto do braço, perto do ombro: <b>Braço</b>.</div>
      <div class="c-linha"><label>Segmento <select class="c-seg"></select></label> <label>Pulseira <select class="c-pul"></select></label></div>
      <table class="c-assoc"></table>
    </div>
    <div class="cartao">
      <h2>Calibração</h2>
      <ol class="c-passos">
        <li class="c-passo" data-p="mesa"><span class="c-num">1</span><div>
          <div class="c-tit">Mesa <span class="c-opc">(opcional)</span></div>
          <p>Braço, antebraço, mão e coxa podem ser ligados <b>já no corpo</b>: o passo 3 mede a frente de cada um.
            A mesa só serve para pulseiras que não giram no passo 3 (cabeça, perna, pé), ou para o tronco, se ele não for inclinado:
            deitadas na mesa, apontando para o mesmo lado.</p>
          <button class="c-btn c-mesa">Alinhar na mesa</button>
          <div class="muted c-st c-mesa-st"></div></div></li>
        <li class="c-passo" data-p="postura"><span class="c-num">2</span><div>
          <div class="c-tit">Postura</div>
          <p>Prenda as pulseiras. A pessoa fica em pé, parada, com os braços ao lado do corpo e as palmas voltadas para as coxas.</p>
          <button class="c-btn c-postura">Calibrar postura</button>
          <div class="muted c-st c-postura-st"></div></div></li>
        <li class="c-passo" data-p="frente"><span class="c-num">3</span><div>
          <div class="c-tit">Frente <span class="c-opc">(obrigatório)</span></div>
          <p>Clique e a pessoa ergue os braços estendidos <b>pela frente</b> do corpo, não pelos lados, até a horizontal, e segura
            por um segundo. Mede a frente de cada pulseira de braço, antebraço e mão. Para o tronco, meça de novo com a pessoa
            inclinando o tronco à frente; para a coxa, erguendo a perna estendida à frente.</p>
          <svg class="c-fig" viewBox="0 0 190 72" role="img" aria-label="Pessoa de lado: o braço sobe pela frente até a horizontal">
            <circle cx="40" cy="10" r="6"/><path d="M40 16 V44 M40 44 L34 66 M40 44 L46 66"/><path class="c-fig-antes" d="M40 20 L40 42"/>
            <path class="c-fig-braco" d="M40 20 L70 20"/><path class="c-fig-seta" d="M48 40 Q66 36 68 26"/>
            <text x="82" y="24">pela frente,</text><text x="82" y="40">até a horizontal</text></svg>
          <button class="c-btn c-frente">Medir a frente</button>
          <div class="muted c-st c-frente-st"></div></div></li>
      </ol>
      <div class="c-vivo" hidden>
        <div class="c-msg" aria-live="polite"></div>
        <div class="c-barra" hidden><i></i><span class="c-marca"></span></div>
        <button class="c-cancelar" hidden>Cancelar</button>
      </div>
      <div class="c-sim" hidden><button class="c-simular">Simular movimento</button> <span class="muted c-sim-st"></span>
        <div class="muted">Só as pulseiras virtuais: o boneco virtual faz a postura N, ergue os braços e depois se exercita.</div></div>
    </div>
    <div class="cartao"><h2>Ângulos articulares</h2><table class="c-ang"></table><div class="muted c-ang-nota"></div></div>
  </div>
</div>`;
    const q = (c) => sec.querySelector(c);
    const cv = q(".c-tela");
    let [az, el] = VISTAS.persp, sel = "antebraco_d", arrasto = null, ocupado = false, cancelar = false, simT0 = null;
    const agora = () => Date.now() / 1000;
    const cor = (v) => getComputedStyle(document.body).getPropertyValue(v).trim() || "#888";
    // o aviso de andamento (.c-vivo) fica dentro do passo em curso, logo abaixo do botão
    const vivo = q(".c-vivo");
    const msg = (t, tipo = "info") => { q(".c-msg").textContent = t; vivo.dataset.tipo = tipo; vivo.hidden = !t; };
    const barra = (f) => { q(".c-barra").hidden = f == null; if (f != null) q(".c-barra i").style.width = `${Math.round(100 * Math.min(1, Math.max(0, f)))}%`; };

    // ------------------------------------------------ amostragem (50 Hz, mesmo com a aba escondida)
    setInterval(() => rast.amostrar(fonte.pulseiras(), agora()), 20);

    // ------------------------------------------------ escolha das pulseiras
    q(".c-altura").value = rast.altura.toFixed(2);
    q(".c-altura").onchange = (e) => { const h = parseFloat(e.target.value); if (h >= 1 && h <= 2.4) { rast.altura = h; rast.salvar(); } else e.target.value = rast.altura.toFixed(2); };
    q(".c-restrito").checked = rast.restrito;
    q(".c-restrito").onchange = (e) => { rast.restrito = e.target.checked; rast.salvar(); rast.evento(`articulações ${rast.restrito ? "anatômicas (restritas)" : "livres"}`); };
    q(".c-vista").onchange = (e) => { [az, el] = VISTAS[e.target.value]; };
    q(".c-seg").append(...SEGMENTOS.map((s) => new Option(s.nome, s.id)));
    q(".c-seg").onchange = (e) => { sel = e.target.value; chavePul = ""; };
    q(".c-pul").onchange = (e) => { rast.associar(sel, e.target.value || null); chavePul = ""; };
    let chavePul = "";
    function atualizarSelects() {
      const ps = rast.pulseiras, chave = sel + JSON.stringify(rast.assoc) + ps.map((p) => p.id + p.nome + p.conectado).join("|");
      if (chave === chavePul) return;
      chavePul = chave;
      q(".c-seg").value = sel;
      const atual = rast.assoc[sel] && rast.assoc[sel].id, s = q(".c-pul");
      const ops = [new Option("— nenhuma —", "")];
      for (const p of ps) {
        const outro = rast.segmentoDe(p.id);
        ops.push(new Option(`${p.nome}${p.demo ? " (virtual)" : ""}${p.conectado ? "" : " (desconectada)"}${outro && outro !== sel ? ` · hoje em ${SEG[outro].nome}` : ""}`, p.id));
      }
      if (atual && !ps.some((p) => p.id === atual)) ops.push(new Option(`${atual} (aba fechada)`, atual));
      s.replaceChildren(...ops); s.value = atual || "";
    }

    // ------------------------------------------------ calibração
    async function passo(btn, fn) {
      if (ocupado) return;
      ocupado = true; cancelar = false;
      const li = btn.closest(".c-passo"), rotulo = btn.textContent;
      li.querySelector(".c-st").after(vivo);
      q(".c-cancelar").hidden = false; barra(null);
      for (const b of sec.querySelectorAll(".c-passos .c-btn")) b.disabled = true;
      btn.textContent = "Medindo…"; li.classList.add("rodando");
      msg("Começando…"); requestAnimationFrame(() => vivo.scrollIntoView({ block: "nearest", behavior: "smooth" }));
      try { await fn(); } catch (e) { msg(e.message === "cancelado" ? "Cancelado." : `Não concluído: ${e.message}. Clique de novo para repetir.`, "erro"); }
      ocupado = false; q(".c-cancelar").hidden = true; barra(null);
      btn.textContent = rotulo; li.classList.remove("rodando");
      for (const b of sec.querySelectorAll(".c-passos .c-btn")) b.disabled = false;
    }
    async function esperar(cond, texto, prazo) {
      const fim = Date.now() + prazo;
      for (;;) {
        if (cancelar) throw new Error("cancelado");
        const r = cond();
        if (r.ok) return r;
        if (Date.now() > fim) throw new Error(r.porque || "tempo esgotado");
        const resta = Math.ceil((fim - Date.now()) / 1000);
        msg(texto + (r.porque ? ` ${r.porque}.` : "") + ` (${resta} s)`);
        if ("prog" in r) barra(r.prog);
        await esperarMs(150);
      }
    }
    const precisaAtivas = () => {
      const ids = rast.ativas(agora());
      if (!ids.length) throw new Error("associe a um segmento ao menos uma pulseira conectada e com dados");
      return ids;
    };
    q(".c-cancelar").onclick = () => { cancelar = true; };
    q(".c-mesa").onclick = () => passo(q(".c-mesa"), async () => {
      const ids = precisaAtivas();
      await esperar(() => rast.parado(ids, agora()), "Deixe as pulseiras paradas na mesa…", 20000);
      const d = rast.alinharMesa(ids), ref = d[0][1];
      msg(`✓ Rumos alinhados. Diferença que havia: ${d.map(([id, y]) => `${rast.nome(id)} ${fmt(((y - ref + 540) % 360) - 180)}°`).join(" · ")}. Agora calibre a postura (passo 2).`, "ok");
    });
    q(".c-postura").onclick = () => passo(q(".c-postura"), async () => {
      const ids = precisaAtivas();
      await esperar(() => rast.parado(ids, agora()), "Postura N, parado…", 30000);
      rast.calibrar(rast.capturar(ids, agora()));
      msg(`✓ Postura calibrada (${ids.length} pulseira(s)). Agora meça a frente (passo 3).`, "ok");
    });
    q(".c-frente").onclick = () => passo(q(".c-frente"), async () => {
      if (!rast.cal) throw new Error("calibre a postura antes (passo 2)");
      const ids = precisaAtivas().filter((id) => rast.cal.sensores[id]);
      if (!ids.length) throw new Error("nenhuma pulseira conectada foi calibrada na postura: calibre a postura de novo");
      if (!ids.some((id) => ["sup", "tronco"].includes((SEG[rast.segmentoDe(id)] || {}).grupo)))
        throw new Error("a frente sai das pulseiras do braço, do antebraço, da mão ou do tronco; associe uma delas");
      await esperar(() => {
        const t = agora(), g = rast.giroFrente(rast.capturar(ids, t));
        if (g < 45) return { ok: false, porque: `Giro: ${fmt(g, 0)}° (precisa de 45° ou mais)`, prog: g / 90 };
        const p = rast.parado(ids, t, 8, 1);
        if (!p.ok) return { ...p, prog: g / 90 };
        return p;
      }, "Erga os braços estendidos à frente, até a horizontal, e segure.", 45000);
      const r = rast.frente(rast.capturar(ids, agora()));
      if (!r) throw new Error("nenhuma pulseira de braço ou de tronco girou o bastante");
      const sem = r.semPropria.map((id) => SEG[rast.segmentoDe(id)]).filter(Boolean).map((sg) => sg.nome.toLowerCase());
      msg(`✓ Frente medida em ${r.n} pulseira(s). Pode baixar os braços: os ângulos já aparecem.` +
        (r.espalhamento > 10 ? ` Os rumos das pulseiras diferiam em até ${fmt(r.espalhamento, 0)}° (corrigido).` : "") +
        (sem.length ? ` Sem frente própria: ${sem.join(", ")} (usa a comum; vale se ligadas juntas na mesa).` : "") +
        (r.inclinacao > 20 ? ` Atenção: o eixo do movimento saiu ${fmt(r.inclinacao, 0)}° da horizontal; repita com os braços subindo bem à frente.` : ""),
        r.inclinacao > 20 ? "aviso" : "ok");
    });
    q(".c-simular").onclick = () => {
      simT0 = Date.now();
      for (const p of fonte.pulseiras()) if (p.demo && p.cena) p.cena("corpo", simT0);
      q(".c-sim-st").textContent = "simulação iniciada";
    };

    // ------------------------------------------------ tabelas
    function linha(tab, cels) { const tr0 = document.createElement("tr"); for (const c of cels) { const td = document.createElement("td"); if (c instanceof Node) td.append(c); else td.textContent = c; tr0.append(td); } tab.append(tr0); }
    function atualizarTabelas() {
      const t = agora(), { O, estado } = rast.orientacoes(t);
      atualizarSelects();
      const ta = q(".c-assoc"), c0 = rast.cal; ta.replaceChildren();
      for (const s of SEGMENTOS) {
        const a = rast.assoc[s.id];
        if (!a) continue;
        const bola = document.createElement("span"); bola.textContent = "● "; bola.style.color = cor(CORES[a.cor % CORES.length]);
        const nome = document.createElement("span"); nome.append(bola, s.nome);
        const x = document.createElement("button"); x.textContent = "×"; x.title = "Tirar a pulseira deste segmento"; x.onclick = () => { rast.associar(s.id, null); chavePul = ""; };
        const sc = c0 && c0.sensores[a.id];
        const cr = rast.restrito && rast.corr[a.id];
        linha(ta, [nome, rast.nome(a.id), ESTADO_TXT[estado[s.id]] + (estado[s.id] === "ok" && sc && sc.psi == null ? " · frente comum" : "") +
          (estado[s.id] === "ok" && cr && Math.abs(cr.d) >= 2 ? ` · rumo corrigido ${fmt(cr.d, 0)}°` : ""), x]);
      }
      if (!ta.children.length) linha(ta, ["Nenhuma pulseira associada ainda."]);
      // mesa: rumo de cada pulseira deitada, relativo à primeira
      const ids = Object.values(rast.assoc).map((a) => a.id).filter((id) => rast.ult[id] && rast.conectada(id));
      const deit = ids.filter((id) => Math.abs(rast.ult[id].R[2][2]) > 0.94);
      q(".c-mesa-st").textContent = !ids.length ? "" : deit.length < ids.length ? "Nem todas estão deitadas." :
        "Rumo relativo: " + deit.map((id) => `${rast.nome(id)} ${fmt(((rumo(rast.ult[id].R) - rumo(rast.ult[deit[0]].R) + 540) % 360) - 180)}°`).join(" · ");
      const c = rast.cal;
      q(".c-postura-st").textContent = c ? `Calibrada às ${new Date(c.quando).toLocaleTimeString("pt-BR")} (há ${fmt((Date.now() - c.quando) / 60000, 0)} min), ${Object.keys(c.sensores).length} pulseira(s).` : "Ainda não calibrada.";
      const feito = { mesa: Object.keys(rast.alin).length > 0, postura: !!c, frente: !!c && c.frente === "medida" };
      const atual = !c ? "postura" : !feito.frente ? "frente" : "";
      for (const li of sec.querySelectorAll(".c-passo")) {
        const p = li.dataset.p;
        li.classList.toggle("feito", feito[p]); li.classList.toggle("atual", p === atual);
        li.querySelector(".c-num").textContent = feito[p] ? "✓" : { mesa: "1", postura: "2", frente: "3" }[p];
      }
      q(".c-frente-st").textContent = !c ? "Depois da postura." : c.frente === "medida" ? "Medida: " + Object.entries(c.sensores).map(([id, sc]) => `${(SEG[rast.segmentoDe(id)] || { nome: id }).nome} ${sc.psi != null ? fmt(sc.psi, 0) + "°" : "comum"}`).join(" · ") + "." : "Falta medir: os ângulos aparecem depois deste passo.";
      const ang = rast.angulos(O, estado), tg = q(".c-ang"); tg.replaceChildren();
      for (const a of ang) linha(tg, [a.j.nome + (a.parcial ? " *" : ""), a.t.nomes.map((n, i) => `${n} ${fmt(a.vals[i])}°`).join(" · ")]);
      if (!ang.length) linha(tg, [c ? "Aparecem depois de medir a frente (passo 3)." : "Aparecem depois da calibração de postura e da frente."]);
      q(".c-ang-nota").textContent = (ang.some((a) => a.parcial) ? "* Segmento de referência sem pulseira: suposto parado na postura N. " : "") +
        (c ? "Sem magnetômetro, o rumo de cada pulseira deriva: se os segmentos parados se desalinharem, calibre a postura de novo." : "");
      const temDemo = rast.pulseiras.some((p) => p.demo);
      q(".c-sim").hidden = !temDemo;
      q(".c-sim-st").textContent = simT0 ? `fase: ${simFase((Date.now() - simT0) / 1000)}` : "";
    }
    setInterval(() => { if (!sec.hidden) atualizarTabelas(); }, 250);

    // ------------------------------------------------ desenho
    let alvos = [];
    function camera(w, h, H) {
      const a = az * RAD, e = el * RAD, d = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
      const dir = [-Math.sin(a), Math.cos(a), 0], cima = vet(dir, esc(d, -1)), centro = [0, 0, 0.5 * H], D = 3.5 * H, k = Math.min(w, h) / (1.15 * H);
      return (p) => { const v = soma(p, esc(centro, -1)), z = pe(v, d), s = D / (D - z); return { x: w / 2 + k * s * pe(v, dir), y: h / 2 - k * s * pe(v, cima), z, s: k * s }; };
    }
    // cor "#rrggbb" clareada (t > 0) ou escurecida (t < 0)
    function tom(hex, t) {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex);
      if (!m) return hex;
      const n = parseInt(m[1], 16);
      return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))).join(",")})`;
    }
    const rgb = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex), n = m ? parseInt(m[1], 16) : 0x888888; return [n >> 16, (n >> 8) & 255, n & 255]; };
    const misturar = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    // contorno 2D de uma cápsula (usado na sombra do chão); nova = começa outro caminho
    function capsula(g, a, b, ra, rb, nova = true) {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (nova) g.beginPath();
      if (L < Math.abs(ra - rb) + 0.5) { const r = Math.max(ra, rb), c = ra > rb ? a : b; g.moveTo(c.x + r, c.y); g.arc(c.x, c.y, r, 0, 2 * Math.PI); return; }
      const nx = -dy / L, ny = dx / L, th = Math.atan2(ny, nx);
      g.moveTo(a.x + nx * ra, a.y + ny * ra); g.lineTo(b.x + nx * rb, b.y + ny * rb);
      g.arc(b.x, b.y, rb, th, th - Math.PI, true);
      g.lineTo(a.x - nx * ra, a.y - ny * ra);
      g.arc(a.x, a.y, ra, th + Math.PI, th, true);
      g.closePath();
    }

    // ---- modelo do manequim: cápsulas 3D (pontas A e B, raios em fração da altura) por segmento
    // Perfis dos membros: [u, raio] ao longo do segmento (u = 0 na articulação proximal).
    const PERFIL = {
      braco: [[0, 0.037], [0.4, 0.034], [1, 0.026]], antebraco: [[0, 0.029], [0.3, 0.028], [1, 0.018]],
      coxa: [[0, 0.06], [0.35, 0.05], [1, 0.036]], perna: [[0, 0.037], [0.3, 0.038], [1, 0.022]],
    };
    // onde fica a tira de cada pulseira (u ao longo do segmento): braço no alto, antebraço no punho (relógio)
    const TIRA = { braco: 0.28, antebraco: 0.86, mao: 0.4, coxa: 0.4, perna: 0.45, pe: 0.45 };
    function montarModelo(O, P, H, base) {
      const caps = [], ponto = (seg, o, v) => soma(o, mv(O[seg], esc(v, H)));
      const add = (seg, A, B, ra, rb, cor) => caps.push({ seg, A, B, ra: ra * H, rb: rb * H, cor: cor || base });
      const ao = (a, b, u) => soma(a, esc(soma(b, esc(a, -1)), u));
      for (const l of ["d", "e"]) {
        const lado = l === "d" ? 1 : -1;
        for (const t of ["braco", "antebraco", "coxa", "perna"]) {
          const id = `${t}_${l}`, [a, b] = P[id], pf = PERFIL[t];
          for (let i = 1; i < pf.length; i++) add(id, ao(a, b, pf[i - 1][0]), ao(a, b, pf[i][0]), pf[i - 1][1], pf[i][1]);
        }
        // mão: palma e dedos; polegar à frente
        const [m0, m1] = P[`mao_${l}`], mid = ao(m0, m1, 0.55);
        add(`mao_${l}`, m0, mid, 0.019, 0.02); add(`mao_${l}`, mid, ao(m0, m1, 0.95), 0.016, 0.012);
        add(`mao_${l}`, ponto(`mao_${l}`, m0, [0.018, -0.02, 0]), ponto(`mao_${l}`, m0, [0.03, -0.055, 0]), 0.009, 0.008);
        // pé: calcanhar até os dedos
        const [p0, p1] = P[`pe_${l}`];
        add(`pe_${l}`, ponto(`perna_${l}`, p0, [-0.02, 0.015, 0]), ponto(`perna_${l}`, p0, [-0.025, -0.02, 0]), 0.024, 0.024);
        add(`pe_${l}`, ponto(`perna_${l}`, p0, [-0.025, -0.02, 0]), p1, 0.024, 0.02);
        // ombro (deltoide)
        add("tronco", P[`ombro_${l}`][1], P[`ombro_${l}`][1], 0.04, 0.04);
        add("tronco", ponto("tronco", P.tronco[0], [0, 0.235, 0.075 * lado]), P[`ombro_${l}`][1], 0.055, 0.038);
        // metade do tronco: da bacia ao peito e do peito ao ombro (o encontro das metades marca o esterno)
        const q0 = ponto("pelve", P.tronco[0], [0, 0.02, 0.045 * lado]), q1 = ponto("tronco", P.tronco[0], [0, 0.11, 0.04 * lado]);
        const q2 = ponto("tronco", P.tronco[0], [0.004, 0.2, 0.045 * lado]), q3 = ponto("tronco", P.tronco[0], [0, 0.245, 0.06 * lado]);
        add("pelve", q0, q1, 0.062, 0.058); add("tronco", q1, q2, 0.058, 0.066); add("tronco", q2, q3, 0.066, 0.05);
      }
      // bacia (de um quadril ao outro) e a base do pescoço
      add("pelve", P.pelve[0], P.pelve[1], 0.06, 0.06);
      add("tronco", ponto("tronco", P.tronco[0], [-0.005, 0.25, -0.05]), ponto("tronco", P.tronco[0], [-0.005, 0.25, 0.05]), 0.045, 0.045);
      // pescoço e cabeça (com queixo, nariz, orelhas e olhos)
      const C = ponto("cabeca", P.cabeca[0], [0.008, 0.078, 0]);
      add("cabeca", P.cabeca[0], ponto("cabeca", P.cabeca[0], [0.005, 0.05, 0]), 0.026, 0.024);
      add("cabeca", C, C, 0.06, 0.06);
      add("cabeca", ponto("cabeca", C, [0.012, -0.03, 0]), ponto("cabeca", C, [0.024, -0.042, 0]), 0.044, 0.036);
      add("cabeca", ponto("cabeca", C, [0.058, -0.004, 0]), ponto("cabeca", C, [0.066, -0.012, 0]), 0.009, 0.008);
      for (const z of [-1, 1]) {
        add("cabeca", ponto("cabeca", C, [-0.004, -0.004, 0.058 * z]), ponto("cabeca", C, [-0.004, -0.004, 0.058 * z]), 0.012, 0.012);
        caps.push({ seg: "cabeca", A: ponto("cabeca", C, [0.053, 0.01, 0.021 * z]), B: ponto("cabeca", C, [0.053, 0.01, 0.021 * z]), ra: 0.008 * H, rb: 0.008 * H, cor: [40, 44, 52], olho: true });
      }
      return caps;
    }

    // ---- rasterização: z-buffer por pixel, em 2× a resolução da tela (para suavizar as bordas)
    const off = document.createElement("canvas"), og = off.getContext("2d");
    let tRaster = 0, img = null, zb = null, gb = null, sujo = null;
    const LUZ = unit([-0.45, -0.6, 0.66]);
    function rasterizar(caps, pr, w, h, gids, K) {
      const W = Math.round(w * K), Hp = Math.round(h * K);
      if (!img || img.width !== W || img.height !== Hp) {
        off.width = W; off.height = Hp; img = og.createImageData(W, Hp); zb = new Float32Array(W * Hp).fill(-1e9); gb = new Int16Array(W * Hp).fill(-1); sujo = null;
      }
      const d = img.data;
      if (sujo) for (let y = sujo[1]; y < sujo[3]; y++) { const i0 = y * W + sujo[0], i1 = y * W + sujo[2]; zb.fill(-1e9, i0, i1); gb.fill(-1, i0, i1); d.fill(0, i0 * 4, i1 * 4); }
      let bx0 = W, by0 = Hp, bx1 = 0, by1 = 0;
      for (const c of caps) {
        const a = pr(c.A), b = pr(c.B);
        const ax = a.x * K, ay = a.y * K, bx = b.x * K, by = b.y * K, ra = c.ra * a.s * K, rb = c.rb * b.s * K, sa = a.s * K, sb = b.s * K;
        const x0 = Math.max(0, Math.floor(Math.min(ax - ra, bx - rb))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax + ra, bx + rb)));
        const y0 = Math.max(0, Math.floor(Math.min(ay - ra, by - rb))), y1 = Math.min(Hp - 1, Math.ceil(Math.max(ay + ra, by + rb)));
        if (x0 > x1 || y0 > y1) continue;
        bx0 = Math.min(bx0, x0); by0 = Math.min(by0, y0); bx1 = Math.max(bx1, x1 + 1); by1 = Math.max(by1, y1 + 1);
        const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1e-9, [cr, cg, cb] = c.cor, gid = gids[c.seg] + (c.tira ? 100 : 0);
        const rmax = ra > rb ? ra : rb, lx = Math.min(ax, bx) - rmax, hx = Math.max(ax, bx) + rmax;
        for (let y = y0; y <= y1; y++) {
          // trecho da linha y que pode tocar a cápsula: interseção com a faixa em torno do eixo
          let xa = x0, xb = x1;
          if (Math.abs(vy) > 1e-6) {
            // a cápsula cabe na faixa de largura 2·rmax em torno da reta do eixo
            const xc = ax + (vx * (y - ay)) / vy, meia = (rmax * Math.sqrt(L2)) / Math.abs(vy);
            xa = Math.max(x0, Math.floor(Math.max(lx, xc - meia))); xb = Math.min(x1, Math.ceil(Math.min(hx, xc + meia)));
          }
          for (let x = xa; x <= xb; x++) {
            let u = ((x - ax) * vx + (y - ay) * vy) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
            const dx = x - ax - u * vx, dy = y - ay - u * vy, r = ra + (rb - ra) * u, d2 = dx * dx + dy * dy;
            if (d2 >= r * r) continue;
            const hz = Math.sqrt(r * r - d2), z = a.z + (b.z - a.z) * u + hz / (sa + (sb - sa) * u), i = y * W + x;
            if (z <= zb[i]) continue;
            zb[i] = z; gb[i] = gid;
            const nx = dx / r, ny = dy / r, nz = hz / r, nl = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2];
            const dif = nl > 0 ? nl : 0, rz0 = 2 * nl * nz - LUZ[2], r2 = rz0 > 0 ? rz0 * rz0 : 0, r8 = r2 * r2 * r2 * r2, esp = c.olho ? 0.5 * r8 : 0.22 * r8 * r8;
            let k = 0.42 + 0.58 * dif + 0.12 * (1 - nz) * (nx > 0 ? nx : 0);       // luz principal + recorte à direita
            if (c.listras && ((x + y) >> 3) & 1) k *= 0.8;
            const o = i * 4;
            d[o] = Math.min(255, cr * k + 255 * esp); d[o + 1] = Math.min(255, cg * k + 255 * esp); d[o + 2] = Math.min(255, cb * k + 255 * esp); d[o + 3] = 255;
          }
        }
      }
      // contorno: borda com o fundo ou degrau de profundidade entre partes diferentes
      if (bx1 > bx0) {
        for (let y = Math.max(1, by0); y < Math.min(Hp - 1, by1); y++) for (let x = Math.max(1, bx0); x < Math.min(W - 1, bx1); x++) {
          const i = y * W + x, g0 = gb[i];
          if (g0 < 0) continue;
          const z0 = zb[i] + 0.012;
          const g1 = gb[i - 1], g2 = gb[i + 1], g3 = gb[i - W], g4 = gb[i + W];
          if (g1 < 0 || g2 < 0 || g3 < 0 || g4 < 0 || (g1 !== g0 && zb[i - 1] > z0) || (g2 !== g0 && zb[i + 1] > z0) || (g3 !== g0 && zb[i - W] > z0) || (g4 !== g0 && zb[i + W] > z0)) { const o = i * 4; d[o] *= 0.45; d[o + 1] *= 0.45; d[o + 2] *= 0.45; }
        }
      }
      const novo = bx1 > bx0 ? [bx0, by0, bx1, by1] : null, area = sujo && novo ? [Math.min(sujo[0], novo[0]), Math.min(sujo[1], novo[1]), Math.max(sujo[2], novo[2]), Math.max(sujo[3], novo[3])] : sujo || novo;
      if (area) og.putImageData(img, 0, 0, area[0], area[1], area[2] - area[0], area[3] - area[1]);
      sujo = novo;
    }

    let ultQuadro = 0, escala = 2;
    function desenhar(agoraMs) {
      requestAnimationFrame(desenhar);
      if (sec.hidden || agoraMs - ultQuadro < 30) return;
      ultQuadro = agoraMs;
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const H = rast.altura, pr = camera(w, h, H), { O, estado } = rast.orientacoes(agora()), P = cinematica(O, H);
      const texto = cor("--text-primary"), fundo = cor("--surface-1"), pele = rgb(cor("--corpo-pele")), acento = rgb(cor("--accent"));
      const corDe = (id) => { const a = rast.assoc[id]; return a ? cor(CORES[a.cor % CORES.length]) : null; };
      const pendente = (id) => !!rast.assoc[id] && estado[id] !== "ok";

      // chão: disco, grade discreta e a seta da frente
      g.beginPath();
      for (let i = 0; i <= 48; i++) { const t = (i / 48) * 2 * Math.PI, p = pr([0.55 * H * Math.cos(t), 0.55 * H * Math.sin(t), 0]); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
      g.fillStyle = cor("--grid"); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1;
      g.strokeStyle = cor("--grid"); g.lineWidth = 1;
      for (let i = -6; i <= 6; i++) for (const [a, b] of [[[i * 0.1 * H, -0.6 * H, 0], [i * 0.1 * H, 0.6 * H, 0]], [[-0.6 * H, i * 0.1 * H, 0], [0.6 * H, i * 0.1 * H, 0]]]) {
        const p1 = pr(a), p2 = pr(b); g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.stroke();
      }
      const f0 = pr([0.3 * H, 0, 0]), f1 = pr([0.5 * H, 0, 0]), fa = pr([0.44 * H, 0.035 * H, 0]), fb = pr([0.44 * H, -0.035 * H, 0]);
      g.strokeStyle = cor("--text-secondary"); g.fillStyle = cor("--text-secondary"); g.lineWidth = 2.5; g.lineCap = "round";
      g.beginPath(); g.moveTo(f0.x, f0.y); g.lineTo(f1.x, f1.y); g.stroke();
      g.beginPath(); g.moveTo(f1.x, f1.y); g.lineTo(fa.x, fa.y); g.lineTo(fb.x, fb.y); g.closePath(); g.fill();
      g.font = "12px system-ui"; g.fillText("frente", f1.x + 6, f1.y + 4);

      // manequim: cor neutra; segmento selecionado puxado para a cor de destaque; pulseiras como tiras coloridas
      const caps = montarModelo(O, P, H, pele);
      for (const c of caps) if (!c.olho && c.seg === sel) c.cor = misturar(pele, acento, 0.35);
      for (const [id, a] of Object.entries(rast.assoc)) {
        if (!P[id] || !SEG[id]) continue;
        const corP = rgb(corDe(id)), t = id.replace(/_[de]$/, ""), [A, Bp] = P[id];
        const pend = pendente(id), raio = (u) => { const pf = PERFIL[t]; if (!pf) return 0.022; let k = 1; while (k < pf.length - 1 && pf[k][0] < u) k++; const [u0, r0] = pf[k - 1], [u1, r1] = pf[k]; return r0 + ((r1 - r0) * (u - u0)) / (u1 - u0); };
        if (TIRA[t] != null) {
          const u = TIRA[t], ao = (x) => soma(A, esc(soma(Bp, esc(A, -1)), x)), r = raio(u) * 1.14;
          caps.push({ seg: id, tira: true, A: ao(u - 0.06), B: ao(u + 0.06), ra: r * H, rb: r * H, cor: corP, listras: pend });
          // módulo da BSN, por fora (lado do dorso da mão no antebraço)
          const lado = id.endsWith("_d") ? 1 : -1, m = soma(ao(u), mv(O[id], [0, 0, r * 0.75 * H * lado]));
          caps.push({ seg: id, tira: true, A: soma(m, mv(O[id], [0, -0.014 * H, 0])), B: soma(m, mv(O[id], [0, 0.014 * H, 0])), ra: 0.016 * H, rb: 0.016 * H, cor: misturar(corP, [255, 255, 255], 0.25), listras: pend });
        } else {
          // tronco, pelve ou cabeça: um módulo sobre a frente
          const o = id === "tronco" ? [0.07, 0.18, 0] : id === "pelve" ? [0.065, 0.02, 0] : [0.0, 0.14, 0.05];
          const m = soma(P.tronco[0], mv(O[id], esc(o, H)));
          const base0 = id === "cabeca" ? soma(P.cabeca[0], mv(O.cabeca, esc([0.008, 0.078 + 0.035, 0.045], H))) : m;
          caps.push({ seg: id, tira: true, A: soma(base0, mv(O[id], [0, 0, -0.018 * H])), B: soma(base0, mv(O[id], [0, 0, 0.018 * H])), ra: 0.017 * H, rb: 0.017 * H, cor: corP, listras: pend });
        }
      }

      // sombra no chão (tudo num caminho só, para não escurecer onde se sobrepõe)
      const chao = (p) => pr([p[0], p[1], 0]);
      g.beginPath();
      for (const c of caps) { const A = chao(c.A), Bp = chao(c.B); capsula(g, A, Bp, c.ra * A.s, c.rb * Bp.s, false); }
      g.fillStyle = texto; g.globalAlpha = 0.1; g.fill(); g.globalAlpha = 1;

      const gids = Object.fromEntries(SEGMENTOS.map((s, i) => [s.id, i]));
      const t0r = performance.now();
      rasterizar(caps, pr, w, h, gids, Math.min(escala, Math.max(1, dpr)));
      tRaster = 0.9 * tRaster + 0.1 * (performance.now() - t0r);
      // máquina lenta: menos pixels por dentro (bordas um pouco menos suaves); rápida: volta a 2×
      if (tRaster > 12 && escala > 1) { escala = Math.max(1, escala - 0.25); tRaster = 8; }
      else if (tRaster < 5 && escala < 2) { escala = Math.min(2, escala + 0.25); tRaster = 8; }
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.drawImage(off, 0, 0, w, h);

      // etiquetas das pulseiras, com linha até a tira, sem sobreposição
      alvos = Object.entries(P).filter(([id]) => SEG[id]).map(([id, [a, b]]) => ({ id, a: pr(a), b: pr(b) }));
      const etq = alvos.filter((it) => rast.assoc[it.id]).map((it) => {
        const t = it.id.replace(/_[de]$/, ""), u = TIRA[t] != null ? TIRA[t] : 0.6;
        const m = { x: it.a.x + (it.b.x - it.a.x) * u, y: it.a.y + (it.b.y - it.a.y) * u }, dir = m.x >= w / 2;
        return { it, m, dir, y: m.y, txt: `${SEG[it.id].nome}: ${rast.nome(rast.assoc[it.id].id)}` + (pendente(it.id) ? " · calibrar" : "") };
      });
      g.font = "12px system-ui";
      for (const dir of [true, false]) {
        const lado = etq.filter((e) => e.dir === dir).sort((p, q2) => p.y - q2.y);
        for (let i = 1; i < lado.length; i++) lado[i].y = Math.max(lado[i].y, lado[i - 1].y + 26);
        for (const e of lado) {
          const tw = g.measureText(e.txt).width, bw = tw + 30, bh = 22, sc = e.it.a.s;
          const x = dir ? Math.min(w - bw - 6, Math.max(e.m.x + 0.08 * H * sc, w / 2 + 0.2 * H * sc)) : Math.max(6, Math.min(e.m.x - 0.08 * H * sc, w / 2 - 0.2 * H * sc) - bw);
          const ax = dir ? x : x + bw, base = corDe(e.it.id);
          g.strokeStyle = cor("--text-secondary"); g.lineWidth = 1; g.beginPath(); g.moveTo(e.m.x, e.m.y); g.lineTo(ax, e.y); g.stroke();
          g.beginPath(); g.arc(e.m.x, e.m.y, 2.5, 0, 2 * Math.PI); g.fillStyle = cor("--text-secondary"); g.fill();
          g.beginPath(); g.roundRect(x, e.y - bh / 2, bw, bh, 11); g.fillStyle = fundo; g.fill(); g.strokeStyle = base; g.lineWidth = 1.5; g.stroke();
          g.beginPath(); g.arc(x + 12, e.y, 4.5, 0, 2 * Math.PI); g.fillStyle = base; g.fill();
          g.fillStyle = texto; g.textBaseline = "middle"; g.fillText(e.txt, x + 22, e.y + 0.5); g.textBaseline = "alphabetic";
        }
      }
    }
    requestAnimationFrame(desenhar);
    cv.addEventListener("pointerdown", (e) => { arrasto = { x: e.clientX, y: e.clientY, az, el, moveu: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (!arrasto) return;
      const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
      if (Math.hypot(dx, dy) > 4) arrasto.moveu = true;
      az = arrasto.az - dx * 0.4; el = Math.max(-10, Math.min(89, arrasto.el + dy * 0.4));
    });
    cv.addEventListener("pointerup", (e) => {
      const a = arrasto; arrasto = null;
      if (!a || a.moveu) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let melhor = null, dmin = 22;
      for (const it of alvos) {
        const vx = it.b.x - it.a.x, vy = it.b.y - it.a.y, L = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((x - it.a.x) * vx + (y - it.a.y) * vy) / L));
        const d = Math.hypot(x - it.a.x - u * vx, y - it.a.y - u * vy);
        if (d < dmin) { dmin = d; melhor = it.id; }
      }
      if (melhor) { sel = melhor; chavePul = ""; atualizarSelects(); q(".c-pul").focus(); }
    });
    return { tempoDesenho: () => tRaster, rastreador: rast, gravar: (on) => rast.gravar(on), simInicio: () => simT0 };
  }

  raiz.BsnCorpo = { SEGMENTOS, ARTICULACOES, TIPOS, Rastreador, montarAba, cinematica, simPose, simAngulos, simSensor, simMontagem, simFase, SIM,
    deEuler, paraEuler, zxy, deZxy, mm, tr, quat, B, CHAVE };
})(typeof window !== "undefined" ? window : globalThis);
