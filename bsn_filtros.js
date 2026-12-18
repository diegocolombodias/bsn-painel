// Filtros do BSN no navegador: port fiel de bsn/filters.py (mesmos parâmetros e resultados).
// Verificado contra a referência Python pelos vetores de embarcado/gerar_vetores.py
// (web/teste_filtros.html). Qualquer mudança aqui deve ser feita também no Python e no C.
"use strict";
(function (raiz) {
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const deg = (r) => r * 180 / Math.PI;
  // mesmo resultado do % do Python (resto com o sinal do divisor)
  const wrap180 = (a) => { const x = (a + 180) % 360; return (x < 0 ? x + 360 : x) - 180; };
  const matvec = (m, v) => [0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]);
  const matmul = (a, b) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]));
  const transpose = (m) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => m[j][i]));
  const unit = (v) => { const n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return v.map((x) => x / n); };
  function eulerFromMatrix(m) {
    return [deg(Math.atan2(m[2][1], m[2][2])), -deg(Math.asin(Math.max(-1, Math.min(1, m[2][0])))), deg(Math.atan2(m[1][0], m[0][0]))];
  }

  // inversa de eulerFromMatrix: R = Rz(yaw)·Ry(pitch)·Rx(roll)
  function matrixFromEuler(roll, pitch, yaw) {
    const [r, p, y] = [roll, pitch, yaw].map((a) => a * Math.PI / 180);
    const cr = Math.cos(r), sr = Math.sin(r), cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(y), sy = Math.sin(y);
    return [[cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr], [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr], [-sp, cp * sr, cp * cr]];
  }

  // Espalha amostras que chegam em rajada (mesmo horário) pelo período medido.
  class TimeSmoother {
    constructor() { this.arr = {}; this.last = {}; }
    suavizar(key, tRaw) {
      const arr = this.arr[key] || (this.arr[key] = []);
      arr.push(tRaw); if (arr.length > 400) arr.shift();
      const period = arr.length > 20 ? (arr[arr.length - 1] - arr[0]) / (arr.length - 1) : 0;
      const prev = this.last[key] || 0;
      let t = Math.min(Math.max(tRaw, prev + 0.8 * period), tRaw + 0.3);
      t = Math.max(t, prev + 1e-4);
      this.last[key] = t;
      return t;
    }
    taxa(key, now, janela = 3) {
      const r = (this.arr[key] || []).filter((x) => now - x < janela);
      return r.length > 2 ? (r.length - 1) / (r[r.length - 1] - r[0]) : 0;
    }
  }

  class LowPass {
    constructor(fc) { this.fc = fc; this.y = null; this.t = null; }
    update(t, x) {
      if (this.y === null || this.t === null || this.fc <= 0) { this.y = x.slice(); this.t = t; return x.slice(); }
      const dt = Math.max(1e-4, Math.min(0.5, t - this.t)), rc = 1 / (2 * Math.PI * this.fc), a = dt / (rc + dt);
      this.y = this.y.map((yi, i) => yi + a * (x[i] - yi));
      this.t = t;
      return this.y.slice();
    }
  }

  class AngleKalman {
    constructor(q = 400, r = 0.8) { this.q = q; this.r = r; this.x = null; this.P = [[100, 0], [0, 100]]; this.t = null; }
    predict(t) {
      if (this.x === null || this.t === null) return;
      const dt = Math.max(1e-4, Math.min(0.5, t - this.t));
      this.t = t;
      const [a, w] = this.x;
      this.x = [a + w * dt, w];
      const P = this.P, q = this.q;
      const p00 = P[0][0] + dt * (P[1][0] + P[0][1]) + dt * dt * P[1][1] + q * dt ** 3 / 3;
      const p01 = P[0][1] + dt * P[1][1] + q * dt ** 2 / 2;
      const p11 = P[1][1] + q * dt;
      this.P = [[p00, p01], [p01, p11]];
    }
    updateAngle(t, z) {
      if (this.x === null) { this.x = [z, 0]; this.t = t; return; }
      this.predict(t);
      const y = wrap180(z - this.x[0]), P = this.P, s = P[0][0] + this.r;
      const k0 = P[0][0] / s, k1 = P[1][0] / s;
      this.x = [this.x[0] + k0 * y, this.x[1] + k1 * y];
      this.P = [[(1 - k0) * P[0][0], (1 - k0) * P[0][1]], [P[1][0] - k1 * P[0][0], P[1][1] - k1 * P[0][1]]];
    }
    updateZeroRate(r0 = 0.05) {
      if (this.x === null) return;
      const P = this.P, s = P[1][1] + r0, k0 = P[0][1] / s, k1 = P[1][1] / s, y = -this.x[1];
      this.x = [this.x[0] + k0 * y, this.x[1] + k1 * y];
      this.P = [[P[0][0] - k0 * P[1][0], P[0][1] - k0 * P[1][1]], [(1 - k1) * P[1][0], (1 - k1) * P[1][1]]];
    }
    get angle() { return this.x ? this.x[0] : 0; }
    get rate() { return this.x ? this.x[1] : 0; }
  }

  class StillDetector {
    constructor(windowS = 1.5, gravDev = 3, wmean = 2, wmax = 8) {
      this.window = windowS; this.gravDev = gravDev; this.wmean = wmean; this.wmax = wmax; this.g = []; this.w = [];
    }
    addGravity(t, g) { this.g.push([t, unit(g)]); this.trim(t); }
    addGyro(t, w) { this.w.push([t, w]); this.trim(t); }
    trim(t) { for (const dq of [this.g, this.w]) while (dq.length && t - dq[0][0] > this.window) dq.shift(); }
    isStill() {
      if (this.g.length < 15 || this.w.length < 5) return false;
      const m = unit([0, 1, 2].map((i) => this.g.reduce((a, x) => a + x[1][i], 0) / this.g.length));
      let dev = 0;
      for (const [, u] of this.g) dev = Math.max(dev, deg(Math.acos(Math.min(1, u[0] * m[0] + u[1] * m[1] + u[2] * m[2]))));
      let soma = 0, max = -Infinity;
      for (const [, x] of this.w) { soma += x; if (x > max) max = x; }
      return dev < this.gravDev && soma / this.w.length < this.wmean && max < this.wmax;
    }
  }

  const CONFIG_PADRAO = {
    enabled: true, kalman_q: 1e5, kalman_q_still: 2.0, kalman_r: 0.8, zero_rate: true, drift_comp: true,
    drift_tau_s: 120.0, gyro_bias_online: true, lowpass_hz: 3.0, yaw_scale: 1.0, acc_lsb: 1024.0, gyro_lsb: 32.0,
  };

  class MotionPipeline {
    constructor(cfg = null, qMount = null, biasCounts = null) {
      this.cfg = { ...CONFIG_PADRAO, ...(cfg || {}) };
      this.Q = qMount || I3;
      this._lastRotmatT = -1e9; this._lastGravT = -1e9;
      this.reset(biasCounts);
    }
    reset(biasCounts = null) {
      const c = this.cfg;
      this.kf = { roll: new AngleKalman(c.kalman_q, c.kalman_r), pitch: new AngleKalman(c.kalman_q, c.kalman_r), yaw: new AngleKalman(c.kalman_q, c.kalman_r) };
      this.still = new StillDetector();
      this.lpAcc = new LowPass(c.lowpass_hz); this.lpGyro = new LowPass(c.lowpass_hz); this.lpGrav = new LowPass(c.lowpass_hz);
      this.bias = biasCounts ? biasCounts.slice() : [0, 0, 0];
      this.drift = 0; this._driftDy = 0; this._driftDt = 0; this.offset = 0;
      this.prevYaw = null; this.prevT = null; this.yaw0 = null; this.isStill = false;
    }
    setMount(qMount, biasCounts = null) { this.Q = qMount || I3; if (biasCounts) this.bias = biasCounts.slice(); }
    configure(d) {
      for (const [k, v] of Object.entries(d)) {
        if (!(k in this.cfg)) continue;
        this.cfg[k] = typeof this.cfg[k] === "boolean" ? !!v : Number(v);
      }
      for (const k of Object.values(this.kf)) { k.q = this.isStill ? this.cfg.kalman_q_still : this.cfg.kalman_q; k.r = this.cfg.kalman_r; }
      for (const lp of [this.lpAcc, this.lpGyro, this.lpGrav]) lp.fc = this.cfg.lowpass_hz;
    }
    state() {
      const gl = this.cfg.gyro_lsb;
      return { still: this.isStill, drift_dps: this.drift, yaw_offset_deg: this.offset, gyro_bias_dps: this.bias.map((b) => b / gl), config: { ...this.cfg } };
    }
    process(key, t, v) {
      if (!this.cfg.enabled) return null;
      if (key === "rotmat") {
        const m = [[v.m00, v.m01, v.m02], [v.m10, v.m11, v.m12], [v.m20, v.m21, v.m22]];
        this._lastRotmatT = t;
        return ["euler_f", this.angles(t, ...eulerFromMatrix(matmul(m, transpose(this.Q))))];
      }
      if (key === "euler" && t - this._lastRotmatT > 0.5) {   // modo rastreamento: só os ângulos
        const m = matrixFromEuler(v.roll_deg, v.pitch_deg, v.yaw_deg);
        if (t - this._lastGravT > 0.5) this.still.addGravity(t, m[2]);   // 3ª linha = direção "para cima" no sensor
        return ["euler_f", this.angles(t, ...eulerFromMatrix(matmul(m, transpose(this.Q))))];
      }
      if (key === "gravity") {
        const g = [v.gx_ms2, v.gy_ms2, v.gz_ms2];
        this._lastGravT = t;
        this.still.addGravity(t, g);
        const gf = this.lpGrav.update(t, matvec(this.Q, g));
        return ["gravity_f", { gx_ms2: gf[0], gy_ms2: gf[1], gz_ms2: gf[2] }];
      }
      if (key === "raw") {
        const c = this.cfg, rawW = [v.gx, v.gy, v.gz];
        const w = rawW.map((x, i) => (x - this.bias[i]) / c.gyro_lsb);
        this.still.addGyro(t, Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]));
        if (c.gyro_bias_online && this.still.isStill()) {
          const a = Math.min(1, 0.1 / 5.0);
          this.bias = this.bias.map((b, i) => b + a * (rawW[i] - b));
        }
        const acc = this.lpAcc.update(t, matvec(this.Q, [v.ax / c.acc_lsb, v.ay / c.acc_lsb, v.az / c.acc_lsb]));
        const gyr = this.lpGyro.update(t, matvec(this.Q, w));
        return ["raw_f", { ax_g: acc[0], ay_g: acc[1], az_g: acc[2], gx_dps: gyr[0], gy_dps: gyr[1], gz_dps: gyr[2] }];
      }
      return null;
    }
    angles(t, roll, pitch, yaw) {
      const c = this.cfg;
      this.kf.roll.updateAngle(t, roll); this.kf.pitch.updateAngle(t, pitch); this.kf.yaw.updateAngle(t, yaw);
      const still = this.still.isStill();
      if (still !== this.isStill) {
        for (const k of Object.values(this.kf)) {
          k.q = still ? c.kalman_q_still : c.kalman_q;
          if (!still) { k.P[1][1] += 400; k.P[0][0] += 4; }
        }
      }
      this.isStill = still;
      if (still && c.zero_rate) { this.kf.roll.updateZeroRate(); this.kf.pitch.updateZeroRate(); }
      const y = this.kf.yaw.angle;
      if (this.prevYaw !== null && this.prevT !== null && c.drift_comp) {
        const dt = Math.max(0, Math.min(0.5, t - this.prevT));
        if (still) {
          const dy = y - this.prevYaw;
          this.offset += dy;
          const k = Math.exp(-dt / c.drift_tau_s);
          this._driftDy = this._driftDy * k + dy;
          this._driftDt = this._driftDt * k + dt;
          if (this._driftDt > 5) this.drift = this._driftDy / this._driftDt;
        } else {
          this.offset += this.drift * dt;
        }
      }
      this.prevYaw = y; this.prevT = t;
      const yc = y - (c.drift_comp ? this.offset : 0);
      if (this.yaw0 === null) this.yaw0 = yc;
      return { roll_deg: wrap180(this.kf.roll.angle), pitch_deg: this.kf.pitch.angle, yaw_deg: wrap180(this.yaw0 + c.yaw_scale * (yc - this.yaw0)),
        yaw_rate_dps: this.kf.yaw.rate, drift_dps: this.drift, still: still ? 1 : 0 };
    }
  }

  raiz.BsnFiltros = { TimeSmoother, LowPass, AngleKalman, StillDetector, MotionPipeline, CONFIG_PADRAO, wrap180, eulerFromMatrix };
})(typeof window !== "undefined" ? window : globalThis);
