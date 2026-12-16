// The grid: heights, walls and everything that stops a body or a bullet.
import { clamp } from '../core/math.js';
export const CELL = 4;
export const STEP = 0.56;
const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];
export const K = { ICE: 0, FIRN: 1, HIGH: 2, UNDER: 3, HEARTH: 4, TUNNEL: 5, SNOW: 6 };

export class Grid {
  constructor(w, h) {
    this.w = w; this.h = h;
    const n = w * h;
    this.kind = new Uint8Array(n);
    this.floor = new Float32Array(n);
    this.ceil = new Float32Array(n).fill(99);
    this.bld = new Array(n).fill(null);
    this.ramp = new Array(n).fill(null);
    this.stress = new Float32Array(n);
    this.brace = new Float32Array(n);
    this.raise = new Float32Array(n);
    this.roof = new Float32Array(n);       // top of a building, for shots that fly over it
    this.sky = new Float32Array(n);
    this.gulf = new Uint8Array(n);         // the gorge: nothing there but air
    this.blocked = new Uint8Array(n);      // a tunnel shut by a collapse
    this.walls = new Set();                // "i,dir" edges that cannot be walked through
    this.cellBoxes = Array.from({ length: n }, () => []);
    this.boxes = [];
  }
  i(cx, cz) { return cz * this.w + cx; }
  inside(cx, cz) { return cx >= 0 && cz >= 0 && cx < this.w && cz < this.h; }
  at(x, z) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); return this.inside(cx, cz) ? cz * this.w + cx : -1; }
  open(cx, cz) { return this.inside(cx, cz) && this.kind[this.i(cx, cz)] !== K.ICE; }
  passable(i) { return i >= 0 && this.kind[i] !== K.ICE && !this.blocked[i]; }
  cx(i) { return (i % this.w) * CELL + CELL / 2; }
  cz(i) { return Math.floor(i / this.w) * CELL + CELL / 2; }

  floorAt(x, z) {
    const i = this.at(x, z);
    if (i < 0) return 0;
    const r = this.ramp[i];
    if (!r) return this.floor[i];
    const t = r.axis === 'x' ? x / CELL - Math.floor(x / CELL) : z / CELL - Math.floor(z / CELL);
    return r.h0 + (r.h1 - r.h0) * t;
  }
  addBox(x0, y0, z0, x1, y1, z1, tag = null) {
    const b = { x0, y0, z0, x1, y1, z1, tag };
    this.boxes.push(b);
    const a0 = Math.max(0, Math.floor((x0 - 0.5) / CELL)), a1 = Math.min(this.w - 1, Math.floor((x1 + 0.5) / CELL));
    const c0 = Math.max(0, Math.floor((z0 - 0.5) / CELL)), c1 = Math.min(this.h - 1, Math.floor((z1 + 0.5) / CELL));
    for (let c = c0; c <= c1; c++) for (let a = a0; a <= a1; a++) this.cellBoxes[this.i(a, c)].push(b);
    return b;
  }
  removeBox(b) {
    this.boxes = this.boxes.filter((o) => o !== b);
    for (const l of this.cellBoxes) { const k = l.indexOf(b); if (k >= 0) l.splice(k, 1); }
  }
  // Highest thing under these feet that can be stood on.
  ground(x, z, y, r = 0.25) {
    const i = this.at(x, z);
    if (i < 0) return -50;
    let g = this.floorAt(x, z);
    for (const b of this.cellBoxes[i]) {
      if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 <= y + STEP && b.y1 > g) g = b.y1;
    }
    return g;
  }
  // What a point is inside of: null for air, or 'ice' | 'floor' | 'ceil' | 'wall'.
  solid(x, y, z) {
    const i = this.at(x, z);
    if (i < 0) return 'ice';
    if (this.kind[i] === K.ICE) return this.gulf[i] && y > -0.2 ? 'gulf' : 'ice';
    if (this.blocked[i] && y < this.floor[i] + 3.4) return 'rubble';
    if (y < this.floorAt(x, z)) return 'floor';
    if (y > this.ceil[i]) { if (this.roof[i] && y > this.roof[i] && y < this.sky[i]) return null; return 'ceil'; }
    for (const b of this.cellBoxes[i]) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1) return 'wall';
    return null;
  }
  // March a ray. Good to about 10 cm, which is plenty for arrows and eyes.
  ray(x, y, z, dx, dy, dz, max, step = 0.2) {
    let t = 0, last = 0;
    while (t < max) {
      t = Math.min(max, t + step);
      const s = this.solid(x + dx * t, y + dy * t, z + dz * t);
      if (s) {
        let a = last, b = t;
        for (let k = 0; k < 4; k++) { const m = (a + b) / 2; if (this.solid(x + dx * m, y + dy * m, z + dz * m)) b = m; else a = m; }
        return { t: a, hit: s, x: x + dx * a, y: y + dy * a, z: z + dz * a };
      }
      last = t;
    }
    return null;
  }
  sees(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    return !this.ray(ax, ay, az, dx / d, dy / d, dz / d, d - 0.2, 0.28);
  }
  // Move an upright body and slide it along whatever it meets.
  move(b, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    for (let k = 0; k < n; k++) {
      const px = b.x, pz = b.z;
      b.x += dx / n; b.z += dz / n;
      this.unstick(b);
      const i = this.at(b.x, b.z);
      if (i < 0 || !this.canStand(i, b.x, b.z, b.y)) { b.x = px; b.z = pz; }
    }
  }
  canStand(i, x, z, y) {
    if (!this.passable(i)) return false;
    if (this.floorAt(x, z) > y + STEP) return false;
    return this.ceil[i] > y + 1.5;
  }
  unstick(b) {
    const r = b.r || 0.34, h = b.h || 1.7;
    const cx = Math.floor(b.x / CELL), cz = Math.floor(b.z / CELL);
    for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
      const ax = cx + ox, az = cz + oz;
      const x0 = ax * CELL, z0 = az * CELL;
      const nx = clamp(b.x, x0 + 0.001, x0 + CELL - 0.001), nz = clamp(b.z, z0 + 0.001, z0 + CELL - 0.001);
      const ex = b.x - nx, ez = b.z - nz, d = Math.hypot(ex, ez);
      if (d >= r || d === 0) continue;
      if (this.inside(ax, az) && this.canStand(this.i(ax, az), nx, nz, b.y)) continue;
      b.x = nx + (ex / d) * r; b.z = nz + (ez / d) * r;
    }
    const i = this.at(b.x, b.z);
    if (i < 0) return;
    for (const o of this.cellBoxes[i]) {
      if (b.y + STEP >= o.y1 || b.y + h <= o.y0) continue;
      const nx = clamp(b.x, o.x0, o.x1), nz = clamp(b.z, o.z0, o.z1);
      let ex = b.x - nx, ez = b.z - nz; const d = Math.hypot(ex, ez);
      if (d >= r) continue;
      if (d > 1e-5) { b.x = nx + (ex / d) * r; b.z = nz + (ez / d) * r; } else {
        const m = [b.x - o.x0, o.x1 - b.x, b.z - o.z0, o.z1 - b.z], q = m.indexOf(Math.min(...m));
        if (q === 0) b.x = o.x0 - r; else if (q === 1) b.x = o.x1 + r; else if (q === 2) b.z = o.z0 - r; else b.z = o.z1 + r;
      }
    }
  }
  // Can somebody walk from cell a to its neighbour in direction d?
  step(a, d) {
    const cx = a % this.w, cz = Math.floor(a / this.w), nx = cx + DX[d], nz = cz + DZ[d];
    if (!this.inside(nx, nz)) return -1;
    const b = this.i(nx, nz);
    if (!this.passable(b) || this.walls.has(a + ',' + d)) return -1;
    const ex = (cx + 0.5 + DX[d] * 0.5) * CELL, ez = (cz + 0.5 + DZ[d] * 0.5) * CELL, e = 0.02;
    const fa = this.floorAt(ex - DX[d] * e, ez - DZ[d] * e), fb = this.floorAt(ex + DX[d] * e, ez + DZ[d] * e);
    return Math.abs(fa - fb) < STEP ? b : -1;
  }
  path(from, to, cost = null) {
    if (from < 0 || to < 0 || !this.passable(to)) return null;
    if (from === to) return [to];
    const n = this.w * this.h, g = new Float32Array(n).fill(1e9), prev = new Int32Array(n).fill(-1), open = [from], f = new Float32Array(n);
    const tx = to % this.w, tz = Math.floor(to / this.w);
    g[from] = 0;
    const H = (i) => Math.abs((i % this.w) - tx) + Math.abs(Math.floor(i / this.w) - tz);
    f[from] = H(from);
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
      const c = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (c === to) { const out = [c]; let p = c; while (prev[p] >= 0) { p = prev[p]; out.push(p); } return out.reverse(); }
      for (let d = 0; d < 4; d++) {
        const b = this.step(c, d); if (b < 0) continue;
        const ng = g[c] + 1 + (cost ? cost(b) : 0);
        if (ng < g[b]) { if (g[b] === 1e9) open.push(b); g[b] = ng; f[b] = ng + H(b); prev[b] = c; }
      }
    }
    return null;
  }
  // Every cell that can be walked to from here.
  flood(from) {
    const seen = new Uint8Array(this.w * this.h); seen[from] = 1; const q = [from];
    while (q.length) { const c = q.pop(); for (let d = 0; d < 4; d++) { const b = this.step(c, d); if (b >= 0 && !seen[b]) { seen[b] = 1; q.push(b); } } }
    return seen;
  }
}
export { DX, DZ };
