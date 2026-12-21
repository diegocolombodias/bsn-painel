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
  const LIMITE_DISCORDANCIA = 20;   // ° entre as frentes das pulseiras acima do qual o passo 3 corrige a mesa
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
      this.restrito = c.restrito !== false;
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
          O[s.id] = mm(O[j.pai], restringir(TIPOS[j.tipo], mm(tr(O[j.pai]), O[s.id])));
        }
      }
      return { O, estado };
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
      const viradas = desv.filter(([, , Rb]) => Math.sign(Rb[2][2]) !== Math.sign(desv[0][2][2][2]));
      if (viradas.length) throw new Error(`${viradas.map(([id]) => this.nome(id)).join(", ")} com a outra face para cima: deite todas com a mesma face para cima`);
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
      this.cal = { psi: 0, frente: "pendente", quando: Date.now(), sensores: {} };
      // psi: frente própria da pulseira, preenchida só se o passo 3 precisar corrigir a mesa (null = a comum)
      for (const [id, Rcal] of Object.entries(caps)) this.cal.sensores[id] = { Rcal, conexao: this.ult[id].conexao, psi: null };
      this.recalcular();
      this.evento(`postura N calibrada (${Object.keys(caps).length} pulseira(s)); falta medir a frente`);
    }
    psiDe(c) { return c.psi != null ? c.psi : this.cal.psi; }
    recalcular() {
      for (const c of Object.values(this.cal.sensores)) c.M = mm(tr(c.Rcal), mm(Rz(this.psiDe(c) * RAD), B));
    }
    // giro desde a postura N, das pulseiras que servem para achar a frente (membros superiores e tronco)
    giroFrente(caps) {
      let max = 0;
      for (const [id, R] of Object.entries(caps)) {
        const s = SEG[this.segmentoDe(id)], c = this.cal && this.cal.sensores[id];
        if (s && c && SINAL_FRENTE[s.id] != null) max = Math.max(max, Math.acos(lim1(pe(c.Rcal[2], R[2]))) * DEG);
      }
      return max;
    }
    // Braços erguidos à frente (ou a coxa, com a perna estendida à frente) giram em torno do eixo "direita"
    // da pessoa; o tronco inclinado à frente, em torno do eixo oposto. frente = cima × direita.
    // O eixo sai só da gravidade: "cima" visto pela pulseira na postura N (u0, 3ª linha de Rcal) e com os
    // braços erguidos (u1). Girando θ em torno do eixo horizontal a, u1 = Rot(a_s, −θ)·u0, com a_s = Rcalᵀ·a;
    // logo a = −Rcal·(u0 × u1)/sen θ. Não usa o rumo da pulseira durante o movimento, que o filtro embarcado
    // erra em movimentos grandes; o rumo entra só por Rcal, medido parado (e alinhado na mesa).
    // A frente é uma só (média das pulseiras, pesada por sen θ); a discordância entre elas é informada.
    frente(caps) {
      const medidas = [];
      for (const [id, R] of Object.entries(caps)) {
        const s = SEG[this.segmentoDe(id)], c = this.cal && this.cal.sensores[id], sinal = s && SINAL_FRENTE[s.id];
        if (!c || !sinal) continue;
        const u0 = c.Rcal[2], u1 = R[2], ang = Math.acos(lim1(pe(u0, u1))) * DEG;
        if (ang < 30) continue;
        const v = esc(mv(c.Rcal, vet(u0, u1)), -sinal), n = Math.hypot(v[0], v[1], v[2]);
        if (n < 1e-6) continue;
        const d = esc(v, 1 / n);
        // eixo fora da horizontal: pela rotação completa (pela gravidade ele é horizontal por construção)
        const ex = eixoAngulo(mm(R, tr(c.Rcal))).eixo;
        medidas.push({ id, c, peso: n, d, psi: Math.atan2(d[0], -d[1]) * DEG, incl: Math.asin(lim1(Math.abs(ex[2]))) * DEG, ang });
      }
      if (!medidas.length) return null;
      const sx = medidas.reduce((a, m) => a + m.peso * Math.cos(m.psi * RAD), 0), sy = medidas.reduce((a, m) => a + m.peso * Math.sin(m.psi * RAD), 0);
      this.cal.psi = Math.atan2(sy, sx) * DEG;
      const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
      const discordancia = Math.max(...medidas.map((m) => dif(m.psi, this.cal.psi)));
      // Pulseiras que discordam (> 20°) estavam com os rumos desalinhados (mesa com as pontas em sentidos
      // diferentes, ou uma mexida depois): cada pulseira que girou passa a usar a frente que ela mesma mediu.
      // As que não giraram (tronco sem inclinação, pernas) ficam com a comum, que nesse caso é duvidosa.
      const corrigir = discordancia > LIMITE_DISCORDANCIA;
      for (const c of Object.values(this.cal.sensores)) c.psi = null;
      if (corrigir) for (const m of medidas) m.c.psi = m.psi;
      this.cal.corrigida = corrigir;
      this.cal.frente = "medida"; this.cal.eixoVertical = Math.max(...medidas.map((m) => m.incl));
      this.cal.porPulseira = Object.fromEntries(medidas.map((m) => [m.id, m.psi]));
      this.recalcular();
      this.evento(`frente medida: ψ = ${this.cal.psi.toFixed(1)}°; ${medidas.map((m) => `${this.nome(m.id)} ${m.psi.toFixed(1)}° (giro ${m.ang.toFixed(0)}°, eixo ${m.incl.toFixed(1)}° fora da horizontal)`).join("; ")}`);
      if (corrigir) this.evento(`pulseiras discordavam em ${discordancia.toFixed(1)}°: cada uma usa a própria frente`);
      const semPropria = corrigir ? Object.keys(this.cal.sensores).filter((id) => this.cal.sensores[id].psi == null) : [];
      return { psi: this.cal.psi, inclinacao: this.cal.eixoVertical, n: medidas.length, discordancia, corrigida: corrigir, semPropria };
    }
    // alinhada na mesa nesta conexão
    alinhada(id) { const a = this.alin[id], u = this.ult[id]; return !!(a && u && a.conexao === u.conexao); }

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
        this.restrito ? "Articulações anatômicas (ligado): cotovelo só com flexão (-10 a 160°) e pronação (±110°); punho com flexão (±90°) e desvio (±45°); joelho e tornozelo com 1 grau. O resto da medida é descartado." : "Articulações livres: cada segmento segue só a pulseira dele (3 graus em todas as articulações).",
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
          <div class="c-tit">Mesa</div>
          <p>Conecte as pulseiras deitadas na mesa, <b>lado a lado e iguais</b>: a mesma face para cima e a mesma ponta
            (por exemplo, o fecho) virada para o mesmo lado, encostadas numa borda reta. Não mexa durante os 30 s do LED branco.
            Clique: o painel espera completar os 30 s e alinha os rumos. Se alguma reconectar, volte-a para a mesa e repita.</p>
          <svg class="c-fig c-fig-mesa" viewBox="0 0 190 64" role="img" aria-label="Duas pulseiras lado a lado, iguais, com as setas para o mesmo lado">
            <path class="c-fig-borda" d="M8 58 H182"/>
            <rect x="20" y="10" width="34" height="44" rx="8"/><rect x="66" y="10" width="34" height="44" rx="8"/>
            <path class="c-fig-braco" d="M37 46 V20 M31 26 L37 18 L43 26 M83 46 V20 M77 26 L83 18 L89 26"/>
            <text x="112" y="20">iguais,</text><text x="112" y="34">mesma ponta</text><text x="112" y="48">para cá</text></svg>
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
            até 5 s (termina antes se ficar firme). Sem pulseira nos braços, ela inclina o tronco à frente.</p>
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
        msg((r.texto || texto) + (r.porque ? ` ${r.porque}.` : "") + (r.semPrazo ? "" : ` (${resta} s)`));
        if ("prog" in r) barra(r.prog);
        q(".c-marca").style.display = r.marca === false ? "none" : "";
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
      // os 30 s do LED branco (calibração do giroscópio na pulseira): contados desde a conexão
      await esperar(() => {
        const falta = Math.max(...ids.map((id) => 30 - (Date.now() - (rast.ult[id].conexao || 0)) / 1000));
        return falta > 0 ? { ok: false, texto: `Pulseiras na mesa, sem mexer: faltam ${Math.ceil(falta)} s dos 30 s do LED.`, semPrazo: true, prog: 1 - falta / 30, marca: false } : { ok: true };
      }, "", 35000);
      await esperar(() => rast.parado(ids, agora()), "Deixe as pulseiras paradas na mesa…", 20000);
      const d = rast.alinharMesa(ids), ref = d[0][1];
      msg(`✓ Rumos alinhados. Diferença que havia: ${d.map(([id, y]) => `${rast.nome(id)} ${fmt(((y - ref + 540) % 360) - 180)}°`).join(" · ")}. Agora calibre a postura (passo 2).`, "ok");
    });
    q(".c-postura").onclick = () => passo(q(".c-postura"), async () => {
      const ids = precisaAtivas(), sem = ids.filter((id) => !rast.alinhada(id));
      if (sem.length) throw new Error(`alinhe na mesa antes (passo 1): ${sem.map((id) => rast.nome(id)).join(", ")}`);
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
      // Depois de passar de 45°, segura no máximo SEGURAR s: termina antes (a partir de 1,2 s) se os braços
      // ficarem firmes (< 8° em 1 s); senão mede no fim com a média do último segundo.
      const SEGURAR = 5;
      let inicio = null, firme = false;
      await esperar(() => {
        const t = agora(), g = rast.giroFrente(rast.capturar(ids, t));
        if (g < 45) { inicio = null; return { ok: false, porque: `Giro: ${fmt(g, 0)}° (precisa de 45° ou mais)`, prog: g / 90 }; }
        if (inicio == null) inicio = t;
        const seg = t - inicio;
        firme = rast.parado(ids, t, 8, 1).ok;
        if ((seg >= 1.2 && firme) || seg >= SEGURAR) return { ok: true };
        return { ok: false, texto: `Segure assim… ${Math.ceil(SEGURAR - seg)} s`, semPrazo: true, prog: seg / SEGURAR, marca: false };
      }, "Erga os braços estendidos à frente, até a horizontal.", 45000);
      const r = rast.frente(rast.capturar(ids, agora()));
      if (!r) throw new Error("nenhuma pulseira de braço ou de tronco girou o bastante");
      msg(`✓ Frente medida com ${r.n} pulseira(s). Pode baixar os braços: os ângulos já aparecem.` +
        (r.corrigida ? ` As pulseiras discordavam em ${fmt(r.discordancia, 0)}° sobre a frente: a mesa não ficou alinhada (pontas em sentidos diferentes?). Corrigi o rumo de cada uma pela frente que ela mediu.` +
          (r.semPropria.length ? ` Sem correção (não giraram): ${r.semPropria.map((id) => rast.nome(id)).join(", ")}; para elas, refaça a mesa.` : "") :
          r.discordancia > 10 ? ` As pulseiras discordaram em ${fmt(r.discordancia, 0)}° sobre a frente (aceitável).` : "") +
        (firme ? "" : " Os braços tremeram um pouco; se os ângulos parecerem estranhos, repita.") +
        (r.inclinacao > 20 ? ` Atenção: o eixo do movimento saiu ${fmt(r.inclinacao, 0)}° da horizontal; repita com os braços subindo bem à frente.` : ""),
        r.inclinacao > 20 || r.corrigida ? "aviso" : "ok");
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
      const ta = q(".c-assoc"); ta.replaceChildren();
      for (const s of SEGMENTOS) {
        const a = rast.assoc[s.id];
        if (!a) continue;
        const bola = document.createElement("span"); bola.textContent = "● "; bola.style.color = cor(CORES[a.cor % CORES.length]);
        const nome = document.createElement("span"); nome.append(bola, s.nome);
        const x = document.createElement("button"); x.textContent = "×"; x.title = "Tirar a pulseira deste segmento"; x.onclick = () => { rast.associar(s.id, null); chavePul = ""; };
        linha(ta, [nome, rast.nome(a.id), ESTADO_TXT[estado[s.id]], x]);
      }
      if (!ta.children.length) linha(ta, ["Nenhuma pulseira associada ainda."]);
      // mesa: rumo de cada pulseira deitada, relativo à primeira
      const ids = Object.values(rast.assoc).map((a) => a.id).filter((id) => rast.ult[id] && rast.conectada(id));
      const deit = ids.filter((id) => Math.abs(rast.ult[id].R[2][2]) > 0.94);
      const faceErrada = deit.filter((id) => Math.sign(rast.ult[id].R[2][2]) !== Math.sign(rast.ult[deit[0]].R[2][2]));
      q(".c-mesa-st").textContent = !ids.length ? "" : deit.length < ids.length ? (rast.cal ? "" : "Nem todas estão deitadas.") :
        faceErrada.length ? `${faceErrada.map((id) => rast.nome(id)).join(", ")} com a outra face para cima: vire para ficarem iguais.` :
        "Rumo relativo: " + deit.map((id) => `${rast.nome(id)} ${fmt(((rumo(rast.ult[id].R) - rumo(rast.ult[deit[0]].R) + 540) % 360) - 180)}°`).join(" · ");
      const c = rast.cal;
      q(".c-postura-st").textContent = c ? `Calibrada às ${new Date(c.quando).toLocaleTimeString("pt-BR")} (há ${fmt((Date.now() - c.quando) / 60000, 0)} min), ${Object.keys(c.sensores).length} pulseira(s).` : "Ainda não calibrada.";
      const ativas = rast.ativas(t);
      const feito = { mesa: ativas.length > 0 && ativas.every((id) => rast.alinhada(id)), postura: !!c, frente: !!c && c.frente === "medida" };
      const atual = !feito.mesa && !c ? "mesa" : !c ? "postura" : !feito.frente ? "frente" : "";
      for (const li of sec.querySelectorAll(".c-passo")) {
        const p = li.dataset.p;
        li.classList.toggle("feito", feito[p]); li.classList.toggle("atual", p === atual);
        li.querySelector(".c-num").textContent = feito[p] ? "✓" : { mesa: "1", postura: "2", frente: "3" }[p];
      }
      q(".c-frente-st").textContent = !c ? "Depois da postura." : c.frente === "medida" ? `Medida: ${fmt(c.psi, 0)}° em relação à mesa (` + Object.entries(c.porPulseira || {}).map(([id, v]) => `${(SEG[rast.segmentoDe(id)] || { nome: id }).nome} ${fmt(v, 0)}°`).join(" · ") + ")" + (c.corrigida ? "; cada pulseira com a própria frente (mesa corrigida)." : ".") : "Falta medir: os ângulos aparecem depois deste passo.";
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
    // onde fica a pulseira de cada segmento (u ao longo do segmento, 0 na articulação proximal):
    // braço no alto, antebraço no punho (como relógio)
    const TIRA = { braco: 0.28, antebraco: 0.86, mao: 0.45, coxa: 0.4, perna: 0.45, pe: 0.45, tronco: 0.6, pelve: 0.5, cabeca: 0.5 };
    // Boneco de palito: ossos finos, articulações em pontos, cabeça em círculo com um traço para a frente.
    function desenhar() {
      requestAnimationFrame(desenhar);
      if (sec.hidden) return;
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const H = rast.altura, pr = camera(w, h, H), { O, estado } = rast.orientacoes(agora()), P = cinematica(O, H);
      const tinta = cor("--text-primary"), fundo = cor("--surface-1"), destaque = cor("--accent"), sec2 = cor("--text-secondary");
      const corDe = (id) => { const a = rast.assoc[id]; return a ? cor(CORES[a.cor % CORES.length]) : null; };
      const pendente = (id) => !!rast.assoc[id] && estado[id] !== "ok";
      g.lineCap = "round"; g.lineJoin = "round";

      // chão: grade discreta e a seta da frente
      g.strokeStyle = cor("--grid"); g.lineWidth = 1;
      for (let i = -6; i <= 6; i++) for (const [a, b] of [[[i * 0.1 * H, -0.6 * H, 0], [i * 0.1 * H, 0.6 * H, 0]], [[-0.6 * H, i * 0.1 * H, 0], [0.6 * H, i * 0.1 * H, 0]]]) {
        const p1 = pr(a), p2 = pr(b); g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.stroke();
      }
      const f0 = pr([0.3 * H, 0, 0]), f1 = pr([0.5 * H, 0, 0]), fa = pr([0.44 * H, 0.035 * H, 0]), fb = pr([0.44 * H, -0.035 * H, 0]);
      g.strokeStyle = sec2; g.fillStyle = sec2; g.lineWidth = 2;
      g.beginPath(); g.moveTo(f0.x, f0.y); g.lineTo(f1.x, f1.y); g.stroke();
      g.beginPath(); g.moveTo(f1.x, f1.y); g.lineTo(fa.x, fa.y); g.lineTo(fb.x, fb.y); g.closePath(); g.fill();
      g.font = "12px system-ui"; g.fillText("frente", f1.x + 6, f1.y + 4);

      // ossos: [segmento (cor e seleção), ponta A, ponta B]
      const ossos = [];
      for (const [id, [a, b]] of Object.entries(P)) {
        if (id === "cabeca") continue;
        const seg = id.startsWith("ombro_") ? "tronco" : id;
        ossos.push({ seg, A: a, B: b });
      }
      const pesc = P.tronco[1], C = soma(P.cabeca[0], mv(O.cabeca, [0, 0.075 * H, 0]));
      ossos.push({ seg: "cabeca", A: pesc, B: soma(P.cabeca[0], mv(O.cabeca, [0, 0.02 * H, 0])) });   // pescoço

      // sombra no chão
      g.strokeStyle = tinta; g.globalAlpha = 0.08; g.lineWidth = 3; g.beginPath();
      for (const o of ossos) { const a = pr([o.A[0], o.A[1], 0]), b = pr([o.B[0], o.B[1], 0]); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
      g.stroke(); g.globalAlpha = 1;

      // profundidade: o que está mais longe sai mais claro
      const proj = ossos.map((o) => ({ ...o, a: pr(o.A), b: pr(o.B) }));
      const zs = proj.flatMap((o) => [o.a.z, o.b.z]), zmin = Math.min(...zs), zmax = Math.max(...zs);
      const alfa = (z) => 0.45 + 0.55 * (zmax > zmin ? (z - zmin) / (zmax - zmin) : 1);
      const itens = proj.map((o) => ({ z: (o.a.z + o.b.z) / 2, f: () => {
        const c = corDe(o.seg), larg = Math.max(2, 0.011 * H * (o.a.s + o.b.s) / 2) * (c ? 1.5 : 1);
        g.globalAlpha = alfa((o.a.z + o.b.z) / 2);
        if (o.seg === sel) { g.save(); g.globalAlpha = 0.28; g.strokeStyle = destaque; g.lineWidth = larg + 10; g.beginPath(); g.moveTo(o.a.x, o.a.y); g.lineTo(o.b.x, o.b.y); g.stroke(); g.restore(); }
        g.strokeStyle = c || tinta; g.lineWidth = larg; g.setLineDash(c && pendente(o.seg) ? [larg * 1.5, larg * 1.8] : []);
        g.beginPath(); g.moveTo(o.a.x, o.a.y); g.lineTo(o.b.x, o.b.y); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 1;
      } }));
      // articulações: pontos nas pontas dos ossos
      const juntas = new Map();
      for (const o of proj) for (const p of [o.a, o.b]) juntas.set(`${Math.round(p.x)},${Math.round(p.y)}`, p);
      for (const p of juntas.values()) itens.push({ z: p.z + 1e-4, f: () => {
        const r = Math.max(2.5, 0.011 * H * p.s);
        g.globalAlpha = alfa(p.z); g.beginPath(); g.arc(p.x, p.y, r, 0, 2 * Math.PI); g.fillStyle = fundo; g.fill(); g.strokeStyle = tinta; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1;
      } });
      // cabeça: círculo e um traço para onde a pessoa olha
      const c = pr(C), nar = pr(soma(C, mv(O.cabeca, [0.085 * H, 0, 0])));
      itens.push({ z: c.z, f: () => {
        const r = 0.055 * H * c.s, cc = corDe("cabeca");
        if (sel === "cabeca") { g.save(); g.globalAlpha = 0.28; g.strokeStyle = destaque; g.lineWidth = 10; g.beginPath(); g.arc(c.x, c.y, r, 0, 2 * Math.PI); g.stroke(); g.restore(); }
        g.beginPath(); g.arc(c.x, c.y, r, 0, 2 * Math.PI); g.fillStyle = fundo; g.fill();
        g.strokeStyle = cc || tinta; g.lineWidth = Math.max(1.5, 0.008 * H * c.s) * (cc ? 1.5 : 1); g.stroke();
        const dx = nar.x - c.x, dy = nar.y - c.y, L = Math.hypot(dx, dy);
        if (L > r * 0.25) { const ux = dx / L, uy = dy / L; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x + ux * r * 0.55, c.y + uy * r * 0.55); g.lineTo(c.x + ux * Math.max(L, r * 1.25), c.y + uy * Math.max(L, r * 1.25)); g.stroke(); }
      } });
      // pulseiras: um módulo na cor dela, no lugar em que é usada
      for (const [id] of Object.entries(rast.assoc)) {
        if (!P[id] || !SEG[id]) continue;
        const t = id.replace(/_[de]$/, ""), [A, Bp] = id === "cabeca" ? [C, C] : P[id], u = TIRA[t] != null ? TIRA[t] : 0.5;
        const m = pr(soma(A, esc(soma(Bp, esc(A, -1)), u)));
        itens.push({ z: m.z + 2e-4, f: () => {
          const lado = Math.max(5, 0.018 * H * m.s), base = corDe(id);
          g.fillStyle = pendente(id) ? fundo : base; g.strokeStyle = base; g.lineWidth = 2;
          g.beginPath(); g.roundRect(m.x - lado, m.y - lado * 0.75, 2 * lado, 1.5 * lado, 3); g.fill(); g.stroke();
        } });
      }
      itens.sort((x, y) => x.z - y.z);
      for (const it of itens) it.f();

      // etiquetas das pulseiras, com linha até o módulo, sem sobreposição
      alvos = Object.entries(P).filter(([id]) => SEG[id]).map(([id, [a, b]]) => ({ id, a: pr(a), b: pr(b) }));
      const etq = alvos.filter((it) => rast.assoc[it.id]).map((it) => {
        const t = it.id.replace(/_[de]$/, ""), u = TIRA[t] != null ? TIRA[t] : 0.5;
        const m = { x: it.a.x + (it.b.x - it.a.x) * u, y: it.a.y + (it.b.y - it.a.y) * u }, dir = m.x >= w / 2;
        return { it, m, dir, y: m.y, txt: `${SEG[it.id].nome}: ${rast.nome(rast.assoc[it.id].id)}` + (pendente(it.id) ? " · calibrar" : "") };
      });
      g.font = "12px system-ui";
      for (const dir of [true, false]) {
        const lado = etq.filter((e) => e.dir === dir).sort((p, q2) => p.y - q2.y);
        for (let i = 1; i < lado.length; i++) lado[i].y = Math.max(lado[i].y, lado[i - 1].y + 26);
        for (const e of lado) {
          const tw = g.measureText(e.txt).width, bw = tw + 30, bh = 22, sc = e.it.a.s;
          const x = dir ? Math.min(w - bw - 6, Math.max(e.m.x + 0.06 * H * sc, w / 2 + 0.16 * H * sc)) : Math.max(6, Math.min(e.m.x - 0.06 * H * sc, w / 2 - 0.16 * H * sc) - bw);
          const ax = dir ? x : x + bw, base = corDe(e.it.id);
          g.strokeStyle = sec2; g.lineWidth = 1; g.beginPath(); g.moveTo(e.m.x, e.m.y); g.lineTo(ax, e.y); g.stroke();
          g.beginPath(); g.roundRect(x, e.y - bh / 2, bw, bh, 11); g.fillStyle = fundo; g.fill(); g.strokeStyle = base; g.lineWidth = 1.5; g.stroke();
          g.beginPath(); g.arc(x + 12, e.y, 4.5, 0, 2 * Math.PI); g.fillStyle = base; g.fill();
          g.fillStyle = tinta; g.textBaseline = "middle"; g.fillText(e.txt, x + 22, e.y + 0.5); g.textBaseline = "alphabetic";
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
    return { rastreador: rast, gravar: (on) => rast.gravar(on), simInicio: () => simT0 };
  }

  raiz.BsnCorpo = { SEGMENTOS, ARTICULACOES, TIPOS, Rastreador, montarAba, cinematica, simPose, simAngulos, simSensor, simMontagem, simFase, SIM,
    deEuler, paraEuler, zxy, deZxy, mm, tr, quat, B, CHAVE };
})(typeof window !== "undefined" ? window : globalThis);
