// The town in the valley. The ground decides where the streets go, the streets decide where the houses go,
// and the ice has decided about some of them already. Pure data: no drawing happens here.
import { hash, noise3, smooth as sm, lerp, rng } from '../core/math.js';
import { planInterior, ITEM, SIDES, G, F, railEdges } from './interior.js';
import { STYLES, TYPES, pickType, shape } from './arch.js';
import { makeLocks } from './locks.js';

export const RIVER = (z) => -6 + 26 * Math.sin(z * 0.0047 + 0.6) + 9 * Math.sin(z * 0.013 + 2);
export const ICE_Y = -3.3;
export const GLACIER = { snout: [-112, -56], head: [-390, -222] };
const ridged = (x, z, f, o) => { let v = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { const n = noise3(x * f + 11.3, 2.1 + i * 3.7, z * f - 4.2); v += (1 - Math.abs(n * 2 - 1)) * a; t += a; a *= 0.5; f *= 2.03; } return v / t; };
export function alongGlacier(x, z) { const [sx, sz] = GLACIER.snout, [hx, hz] = GLACIER.head, dx = hx - sx, dz = hz - sz, t = ((x - sx) * dx + (z - sz) * dz) / (dx * dx + dz * dz), q = Math.max(0, Math.min(1.25, t)); return [t, Math.hypot(x - sx - dx * q, z - sz - dz * q)]; }
// The land before anybody built on it. RELIEF scales every rise and fall except the river's own channel (2/3 of the first valley).
export const RELIEF = 2 / 3;
export function baseH(x, z) { return 1.2 - 5.4 * (1 - sm(12, 25, Math.abs(x - RIVER(z)))) + RELIEF * (land(x, z) - 1.2); }
function land(x, z) {
  const ax = Math.abs(x - RIVER(z));
  let h = 1.2 + Math.min(ax, 300) * 0.03;
  h += 38 * Math.exp(-(((x - 185) / 115) ** 2 + ((z + 58) / 130) ** 2)); // the old town's hill
  h += 9 * Math.exp(-(((x + 125) / 85) ** 2 + ((z - 115) / 75) ** 2)); // a low rise across the river
  const far = sm(380, 1700, Math.hypot(x * 0.8, z * 0.55));
  let m = sm(230, 640, ax) * (70 + 660 * far) * (0.38 + 0.95 * ridged(x, z, 0.0019, 5));
  m += sm(900, 2200, Math.abs(z)) * 260 * ridged(x, z, 0.0013, 4); // the valley closes up and down stream
  const [t, d] = alongGlacier(x, z); // the side valley the glacier fills
  if (t > -0.15) { const bed = 5 + Math.max(0, t) * 125, wob = (noise3(x * 0.012, 3, z * 0.012) - 0.5) * 40, w = sm(62 + wob, 135 + wob, d) + (1 - sm(-0.15, 0.05, t)), flank = bed + (20 + 30 * ridged(x, z, 0.006, 3)) * sm(0.0, 0.4, t) * sm(62 + wob, 140 + wob, d) * (1 - sm(170, 300, d)); h = Math.min(Math.max(h + m, flank * sm(-0.12, 0.1, t) + (h + m) * (1 - sm(-0.12, 0.1, t))), lerp(bed, 1e4, Math.min(1, w))); } else h += m;
  h += (noise3(x * 0.02, 5, z * 0.02) - 0.5) * 5 * sm(30, 70, ax) + (noise3(x * 0.07, 9, z * 0.07) - 0.5) * 1.1 * sm(16, 30, ax);
  return h;
}
// ---- the plan -------------------------------------------------------------------------------------
const ZB = 38, XR = RIVER(ZB), DECK = 4.6;
export const BRIDGE = { z: ZB, x: XR, deck: DECK, w: 6.6, spans: [XR - 14, XR, XR + 14], broken: 1 };
const q = (z0, z1, st, off, wob) => { const o = []; for (let z = z0; z <= z1; z += st) o.push([RIVER(z) + off + wob * Math.sin(z * 0.05), z]); return o; };
// width, points, [ward hint]
export const STREETS = [
  { name: 'Bridge Street', w: 7, pts: [[XR + 21, ZB, DECK], [XR + 36, ZB - 1], [76, 30], [98, 20], [115, 13]] },
  { name: 'the Climb', w: 6, pts: [[118, 8], [132, -4], [147, -15], [144, -34], [152, -52], [166, -63], [178, -66]] },
  { name: 'Ring Lane', w: 5.5, pts: [[122, 22], [146, 34], [172, 41], [204, 31], [228, 7], [238, -24], [232, -50]] },
  { name: 'North Lane', w: 5.5, pts: [[108, 0], [95, -26], [98, -56], [118, -82], [148, -100], [174, -104], [189, -98]] },
  { name: 'the Quay', w: 7, pts: q(-235, 215, 24, 31, 3) },
  { name: 'Tanners Alley', w: 4, pts: [[151, -47], [129, -41], [110, -38], [97, -31]] },
  { name: 'Steep Alley', w: 4, pts: [[172, 40], [179, 14], [169, -9], [148, -15]] },
  { name: 'South Road', w: 6, pts: [[RIVER(162) + 31, 162], [100, 140], [148, 119], [190, 93], [210, 60], [204, 31]] },
  { name: 'Well Lane', w: 4.5, pts: [[98, -56], [82, -80], [68, -100], [48, -112], [RIVER(-114) + 31, -114]] },
  { name: 'Back Lane', w: 4.5, pts: [[238, -24], [262, -42], [270, -80], [250, -112], [214, -119], [189, -100]] },
  { name: 'Ferry Street', w: 7, pts: [[XR - 21, ZB, DECK], [XR - 36, ZB + 2], [-40, 46], [-62, 56], [-75, 62]] },
  { name: 'West Road', w: 6, pts: [[-75, 62], [-108, 72], [-150, 70], [-190, 64], [-232, 60]] },
  { name: 'Ice Lane', w: 5, pts: [[-36, 44], [-44, 20], [-58, -6], [-78, -28], [-98, -45]] },
  { name: 'Mill Lane', w: 5, pts: [[-62, 56], [-58, 90], [-70, 124], [-96, 158]] },
  { name: 'the Strand', w: 5, pts: q(-80, 160, 22, -31, 2) },
  { name: 'Cooper Lane', w: 4.5, pts: [[RIVER(-32) + 31, -32], [62, -40], [80, -30], [96, -30]] },
  { name: 'Salt Steps', w: 4.5, pts: [[RIVER(84) + 31, 84], [74, 78], [98, 62], [116, 44], [124, 22]] },
  { name: 'Frost Lane', w: 4.5, pts: [[-58, -6], [-36, -16], [RIVER(-18) - 31, -18]] },
  { name: 'Chandlers Row', w: 4, pts: [[132, -4], [116, -18], [98, -16]] },
];
export const PLAZAS = [
  { name: 'the Sun Court', x: 190, z: -62, r: 46, edge: 14, walls: true },
  { name: 'the Market', x: 115, z: 13, r: 20, edge: 22 },
  { name: 'the Camp', x: -75, z: 62, r: 15 },
  { name: 'Well Square', x: 68, z: -100, r: 11, edge: 16 },
  { name: 'South Gate', x: 148, z: 119, r: 12 },
];
const CR = (p, i) => p[Math.max(0, Math.min(p.length - 1, i))];
function sample(pts, step = 2) { // a Catmull-Rom curve through the points, cut every two metres
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = CR(pts, i - 1), b = pts[i], c = pts[i + 1], d = CR(pts, i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3); dense.push([f(0), f(1), i + t]); } }
  dense.push([...pts[pts.length - 1].slice(0, 2), pts.length - 1]); const out = [dense[0]]; let acc = 0;
  for (let i = 1; i < dense.length; i++) { acc += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]); if (acc >= step) { out.push(dense[i]); acc = 0; } }
  if (out[out.length - 1] !== dense[dense.length - 1]) out.push(dense[dense.length - 1]); return out;
}
// ---- the town ------------------------------------------------------------------------------------
export class Town {
  constructor(seed = 5) {
    this.r = rng(seed); this.decks = []; this.obs = []; this.cells = new Map(); this.zones = new Map(); this.zoneList = []; this.count = {}; this.houses = []; this.props = []; this.trees = []; this.pois = [];
    for (const p of PLAZAS) { let v = 0, n = 0; for (let a = 0; a < 6.28; a += 0.5) for (const d of [0, p.r * 0.5, p.r]) { v += baseH(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); n++; } p.y = v / n + (p.walls ? 1 : 0); }
    this.smoothGrid(); this.lay(); this.landmarks(); this.place(); this.locks = makeLocks(this); this.carve = true; this.plan(); this.highways(); this.dress(); this.forest(); this.scrub();
  }
  // a softened copy of the land, so streets ride it instead of every bump
  smoothGrid() {
    const X0 = -330, Z0 = -310, S = 4, NX = 175, NZ = 160, a = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) a[j * NX + i] = this.H0(X0 + i * S, Z0 + j * S);
    const K = [0.04, 0.08, 0.12, 0.16, 0.2, 0.16, 0.12, 0.08, 0.04], b = new Float32Array(a.length), c = new Float32Array(a.length);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let v = 0; for (let k = -4; k <= 4; k++) v += a[j * NX + Math.max(0, Math.min(NX - 1, i + k))] * K[k + 4]; b[j * NX + i] = v; }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let v = 0; for (let k = -4; k <= 4; k++) v += b[Math.max(0, Math.min(NZ - 1, j + k)) * NX + i] * K[k + 4]; c[j * NX + i] = v; }
    this.SG = { X0, Z0, S, NX, NZ, h: c };
  }
  H0(x, z) { let h = baseH(x, z); for (const p of PLAZAS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 24) h = lerp(p.y, h, sm(p.r, p.r + (p.edge || 10), d)); } return h; }
  Hs(x, z) { const g = this.SG, fx = (x - g.X0) / g.S, fz = (z - g.Z0) / g.S; if (fx < 0 || fz < 0 || fx >= g.NX - 1 || fz >= g.NZ - 1) return baseH(x, z); const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, h = g.h, n = g.NX, o = j * n + i; return lerp(lerp(h[o], h[o + 1], u), lerp(h[o + n], h[o + n + 1], u), v); }
  lay() {
    this.streets = STREETS.map((s, k) => { const p = sample(s.pts), raw = p.slice(); const out = { ...s, k, hw: s.w / 2, p }; for (let i = 0; i < p.length; i++) { const a = raw[Math.max(0, i - 1)], b = raw[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p[i] = { x: raw[i][0], z: raw[i][1], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, s: i * 2 }; } return out; });
    this.SB = new Map(); for (const s of this.streets) for (const p of s.p) { const key = `${Math.floor(p.x / 8)},${Math.floor(p.z / 8)}`; if (!this.SB.has(key)) this.SB.set(key, []); this.SB.get(key).push([p.x, p.z, s.hw, s.k]); }
    // the bridge's two good spans, and the drop between them
    for (const [i, x] of BRIDGE.spans.entries()) if (i !== BRIDGE.broken) this.decks.push({ x0: x - 7.2, x1: x + 7.2, z0: ZB - 3.1, z1: ZB + 3.1, y: DECK });
  }
  street(x, z) { let best = 1e9, hw = 0, k = -1; const cx = Math.floor(x / 8), cz = Math.floor(z / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = this.SB.get(`${cx + a},${cz + b}`); if (L) for (const p of L) { const d = Math.hypot(x - p[0], z - p[1]); if (d - p[2] < best - hw) { best = d; hw = p[2]; k = p[3]; } } } return { d: best, hw, k }; }
  // The finished ground, as the terrain mesh will be built from it
  H(x, z) {
    let h = this.H0(x, z); const s = this.street(x, z); if (s.d < s.hw + 8) h = lerp(this.Hs(x, z), h, sm(s.hw + 0.4, s.hw + 7, s.d));
    for (const p of PLAZAS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 1) h = lerp(p.y, h, sm(p.r - 2, p.r + 1, d)); }
    for (const sg of [-1, 1]) { const xa = XR + sg * 21, along = (x - xa) * sg, dz = Math.abs(z - ZB); if (along > -1.5 && along < 46 && dz < 12) { const ramp = lerp(DECK, h, sm(1, 44, along)), k = 1 - sm(4.6, 10, dz); h = Math.max(h, lerp(h, ramp, k)); } }
    for (const zn of this.zonesAt(x, z, 0.9)) h = Math.min(h, zn.h.y - 0.3);
    // under every building the ground is dug down to its floor, so the hill never comes in through a wall or a window
    if (this.carve) for (const o of this.near(x, z)) { if (o.house) { const [lx, lz] = this.local(o, x, z); if (Math.abs(lx) < 2 * o.b + 0.35 && Math.abs(lz) < 2 * o.deep + 0.35) h = Math.min(h, o.y - 0.25);
        // a level step in front of every door, so neither the hill nor the paving stands up over the threshold
        if (o.enter) o.bays.forEach((L, sd) => L.forEach((k, i) => { if (k !== 'door' && k !== 'arc') return; const [nx, nz, , , tx, tz] = SIDES[sd], n = lx * nx + lz * nz - 2 * (nx ? o.b : o.deep), u = Math.abs(lx * tx + lz * tz + (sd % 2 ? 2 * o.deep : 2 * o.b) - 4 * (i + 0.5)); if (n > 0 && n < 4 && u < 3) h = Math.min(h, o.y - 0.1 + 0.3 * Math.max(0, n - 2.2, u - 1.9)); })); } else if (o.round && Math.hypot(x - o.x, z - o.z) < o.r + 0.3) h = Math.min(h, o.y0 + 9 - 0.2); }
    return h;
  }
  // ---- the terrain grid: fine in town, coarse towards the peaks ----
  plan() {
    const axis = (lo, hi, step, far) => { const a = []; for (let v = lo; v <= hi + 1e-6; v += step) a.push(v); let s = step, v = hi; while (v < far) { s *= 1.09; v += s; a.push(v); } s = step; v = lo; while (v > -far) { s *= 1.09; v -= s; a.unshift(v); } return a; };
    const X = (this.X = axis(-270, 300, 2.5, 3400)), Z = (this.Z = axis(-260, 250, 2.5, 3400)), NX = X.length, NZ = Z.length, h = (this.hg = new Float32Array(NX * NZ));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X[i], z = Z[j], inside = x > -340 && x < 360 && z > -330 && z < 320; h[j * NX + i] = inside ? this.H(x, z) : baseH(x, z); }
  }
  idx(a, v) { let lo = 0, hi = a.length - 2; if (v <= a[0]) return 0; if (v >= a[hi + 1]) return hi; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; }
  terrain(x, z) { const X = this.X, Z = this.Z, i = this.idx(X, x), j = this.idx(Z, z), NX = X.length, fx = Math.max(0, Math.min(1, (x - X[i]) / (X[i + 1] - X[i]))), fz = Math.max(0, Math.min(1, (z - Z[j]) / (Z[j + 1] - Z[j]))), h = this.hg, a = h[j * NX + i], b = h[j * NX + i + 1], c = h[(j + 1) * NX + i + 1], d = h[(j + 1) * NX + i]; return fz > fx ? a + (c - d) * fx + (d - a) * fz : a + (b - a) * fx + (c - b) * fz; }
  ground(x, z, y = 1e9, tol = 0.65) { const zn = this.zonesAt(x, z, 0)[0]; if (zn) return this.floorIn(zn, x, z, y, tol); let g = this.terrain(x, z); for (const q of this.zonesAt(x, z, 3.2)) g = Math.max(g, this.stoop(q.h, x, z)); if (Math.abs(x - XR) < 26 && Math.abs(z - ZB) < 15 && g < ICE_Y) g = ICE_Y; for (const d of this.decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 && y > d.y - 1.3) g = Math.max(g, d.y); return y < 1e8 ? this.tops(x, z, y, g) : g; }
  tops(x, z, y, g) { for (const o of this.near(x, z)) { if (o.house && o.roof) { const [lx, lz] = this.local(o, x, z), q = this.roofAt(o, lx, lz); if (q !== null && q <= y && q > g) g = q; continue; } if (o.plank) { const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c; if (Math.abs(u) < o.hw + 0.05 && Math.abs(v) < o.hd) { const q = o.tilt[0] + (o.tilt[1] - o.tilt[0]) * (v / o.hd + 1) / 2 + 0.05; if (q <= y && q > g) g = q; } continue; } if (o.circle || o.y1 > y || o.y1 <= g || o.y1 - o.y0 > 30) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.hw && Math.abs(dx * o.s + dz * o.c) < o.hd) g = o.y1; } return g; } // you can stand on what is low enough to climb
  // ---- roofs and walls: what you can climb ----
  roofAt(o, lx, lz) { const R = o.roof; if (!R) return null; if (R.flat) { if (Math.abs(lx) > 2 * o.b + 0.05 || Math.abs(lz) > 2 * o.deep + 0.05) return null; if (o.hatch && o.hatch.some((q) => lx > q.x0 && lx < q.x1 && lz > q.z0 && lz < q.z1)) return null; return (o.step && lz > 2 * o.deep - 4 ? o.top1 : o.top) + 0.32; } const along = R.g ? lx : lz, across = R.g ? lz : lx, ext = (R.g ? 4 * o.deep : 4 * o.b) / 2 + R.ro + 0.1, d = R.half - Math.abs(along); if (Math.abs(across) > ext || d < -0.8 * R.sz) return null; return Math.min(o.top + R.sy * (-0.18 + ((d / R.sz + 0.85) * 5.08) / 4.85), o.top + 4.9 * R.sy) + 0.08; }
  roofUnder(x, z, y) { for (const o of this.near(x, z)) if (o.house && o.roof) { const [lx, lz] = this.local(o, x, z), q = this.roofAt(o, lx, lz); if (q !== null && Math.abs(q - y) < 0.25) return o; } return null; }
  // the nearest climbable wall face within reach: which house, which side, where along it
  wall(x, y, z, maxd = 0.8) { let best = null; for (const o of this.near(x, z)) { if (!o.house || !o.climb || y < o.y - 0.6 || y > o.top + 0.2) continue; const [lx, lz] = this.local(o, x, z), W = 4 * o.b, D = 4 * o.deep;
      for (let s = 0; s < 4; s++) { const [nx, nz, Lk, , tx, tz] = SIDES[s], hy = y + 1.2, f = hy < o.y + 4.2 ? 0 : Math.min(o.up, 1 + Math.floor((hy - o.y - 4.2) / 3.2)), off = o.jet * f, half = (nx ? W : D) / 2 + off, len = (Lk === 'W' ? W : D) / 2 + off, dist = lx * nx + lz * nz - half, u = lx * tx + lz * tz;
        if (dist > -0.1 && dist < maxd && Math.abs(u) < len - 0.2 && (!best || dist < best.dist)) best = { o, s, u, dist, half, len, off }; } } return best; }
  wallPlane(o, s, y) { const [nx, , Lk] = SIDES[s], hy = y + 1.2, f = hy < o.y + 4.2 ? 0 : Math.min(o.up, 1 + Math.floor((hy - o.y - 4.2) / 3.2)), off = o.jet * f, W = 4 * o.b, D = 4 * o.deep; return { half: (nx ? W : D) / 2 + off, len: (Lk === 'W' ? W : D) / 2 + off }; }
  // ladders up the taller buildings, and planks laid between roofs that nearly touch: the rooftop highways
  highways() {
    const r = rng(77); this.ladders = []; this.planks = [];
    for (const h of this.houses) { if (!h.climb || h.up < 1) continue; const tall = h.kind === 'warehouse' || h.kind === 'tower' || h.kind === 'hall'; if (r() > (tall ? 0.55 : 0.12)) continue;
      for (const s of [1, 3, 2]) { const [nx, nz, Lk, , tx, tz] = SIDES[s], W = 4 * h.b, D = 4 * h.deep, L = Lk === 'W' ? W : D, u = (r() - 0.5) * (L - 2.5), half = (nx ? W : D) / 2, lx = nx * (half + 0.9) + tx * u, lz = nz * (half + 0.9) + tz * u, [x, z] = this.world(h, lx, lz); if (this.solid(x, this.H(x, z) + 1, z) || Math.abs(this.H(x, z) - h.y) > 0.8) continue; this.ladders.push({ h, s, u }); (h.ladders ||= []).push({ s, u }); break; } }
    for (const h of this.houses) { if (!h.roof || this.planks.length > 60) continue;
      for (let s = 0; s < 4; s++) { const [nx, nz, Lk, , tx, tz] = SIDES[s], W = 4 * h.b, D = 4 * h.deep, ro = h.roof.ro, half = (nx ? W : D) / 2 + ro, L = (Lk === 'W' ? W : D) + 2 * ro;
        for (const k of [-0.25, 0.25]) { const u = k * L, l0 = [nx * (half - 0.3) + tx * u, nz * (half - 0.3) + tz * u], y0 = this.roofAt(h, l0[0], l0[1]); if (y0 === null || y0 - h.top > 0.9) continue; const [x0, z0] = this.world(h, ...l0), wn = [nx * h.c + nz * h.s, -nx * h.s + nz * h.c];
          for (let d = 1.4; d < 7; d += 0.2) { const x1 = x0 + wn[0] * d, z1 = z0 + wn[1] * d, o2 = this.roofUnderAny(x1, z1, h); if (!o2) continue; const [qx, qz] = this.local(o2, x1, z1), y1 = this.roofAt(o2, qx, qz); if (Math.abs(y1 - y0) > 1.8 || y1 - o2.top > 0.9 || d < 1.8) break; const x2 = x1 + wn[0] * 0.3, z2 = z1 + wn[1] * 0.3;
            if (!this.planks.some((p) => Math.hypot(p.x0 - x0, p.z0 - z0) < 6 || Math.hypot(p.x1 - x0, p.z1 - z0) < 6)) { this.planks.push({ x0, z0, y0, x1: x2, z1: z2, y1 }); const mx = (x0 + x2) / 2, mz = (z0 + z2) / 2, len = Math.hypot(x2 - x0, z2 - z0) / 2, yaw = Math.atan2(wn[0], wn[1]); this.block({ x: mx, z: mz, yaw, hw: 0.28, hd: len, y0: Math.min(y0, y1) - 0.12, y1: (y0 + y1) / 2 + 0.02, plank: true, tilt: [y0, y1] }); } break; } } } }
  }
  roofUnderAny(x, z, not) { for (const o of this.near(x, z)) if (o.house && o.roof && o.x !== not.x) { const [lx, lz] = this.local(o, x, z); if (this.roofAt(o, lx, lz) !== null) return o; } return null; }
  // is something standing here that a person couldn't pass (outside: a house, a wall, a prop)?
  blockedAt(x, z, y, r = 0.45) { for (const o of this.near(x, z)) { if (y + 1.7 < o.y0 || y + 0.35 > o.y1) continue; const dx = x - o.x, dz = z - o.z; if (o.circle ? Math.hypot(dx, dz) < o.r + r : Math.abs(dx * o.c - dz * o.s) < o.hw + r && Math.abs(dx * o.s + dz * o.c) < o.hd + r) return true; } return false; }
  // 0 in front of any open street door, 1 a couple of metres away: nothing gets heaped or stood in between
  doorClear(x, z) { if (!this.doorSpots) { this.doorSpots = []; for (const h of this.houses) if (h.enter) for (const p of this.doorPoints(h)) this.doorSpots.push(p); } let k = 1; for (const p of this.doorSpots) { const d = Math.abs(p.x - x) + Math.abs(p.z - z) > 6 ? 9 : Math.hypot(p.x - x, p.z - z); if (d < 2.6) k = Math.min(k, Math.max(0, (d - 1.7) / 0.9)); } return k; }
  doorPoints(h) { const out = [], W = 4 * h.b, D = 4 * h.deep; (h.bays || []).forEach((L, sd) => L.forEach((k, i) => { if (k !== 'door' && k !== 'arc' && k !== 'closed') return; const [nx, nz, , , tx, tz] = SIDES[sd], Ln = sd % 2 ? D : W, u = -Ln / 2 + 4 * (i + 0.5), half = (nx ? W : D) / 2, [x, z] = this.world(h, nx * (half + 1.3) + tx * u, nz * (half + 1.3) + tz * u); out.push({ x, z }); })); return out; }
  // ---- inside buildings ----
  zonesAt(x, z, m) { const L = this.zones.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (!L) return []; const o = []; for (const q of L) { const dx = x - q.x, dz = z - q.z, u = dx * q.c - dz * q.s, v = dx * q.s + dz * q.c; if (Math.abs(u) < q.hw + m && Math.abs(v) < q.hd + m) o.push(q); } return o; }
  local(h, x, z) { const dx = x - h.x, dz = z - h.z; return [dx * h.c - dz * h.s, dx * h.s + dz * h.c]; }
  world(h, lx, lz) { return [h.x + lx * h.c + lz * h.s, h.z - lx * h.s + lz * h.c]; }
  floorIn(zn, x, z, y, tol = 0.65) { return y < 1e8 ? this.tops(x, z, y, this.floorIn0(zn, x, z, y, tol)) : this.floorIn0(zn, x, z, y, tol); }
  floorIn0(zn, x, z, y, tol = 0.65) {
    const h = zn.h, P = h.plan, [lx, lz] = this.local(h, x, z); let best = h.y + 0.04;
    for (const fl of P.floors) { if (!fl.f) continue; const r = fl.R; if (lx < r.x0 - 0.3 || lx > r.x1 + 0.3 || lz < r.z0 - 0.3 || lz > r.z1 + 0.3) continue; if (fl.holes.concat(fl.voids).some((q) => lx > q.x0 && lx < q.x1 && lz > q.z0 && lz < q.z1)) continue; if (fl.y <= y + tol) best = Math.max(best, fl.y + 0.02); }
    for (const s of P.stairs) { if (lx < s.x0 - 0.03 || lx > s.x1 + 0.03 || lz < s.z0 - 0.03 || lz > s.z1 + 0.03) continue; const t = s.axis === 'x' ? (s.up > 0 ? (lx - s.x0) / (s.x1 - s.x0) : (s.x1 - lx) / (s.x1 - s.x0)) : s.up > 0 ? (lz - s.z0) / (s.z1 - s.z0) : (s.z1 - lz) / (s.z1 - s.z0), ys = s.y0 + Math.max(0, Math.min(1, t)) * (s.y1 - s.y0); if (ys <= y + tol) best = Math.max(best, ys); }
    return best;
  }
  stoopLen(d) { return 0.45 + Math.ceil(d / 0.19) * 0.3; }
  stoop(h, x, z) { if (!h.stoops.length) return -1e9; const [lx, lz] = this.local(h, x, z), W0 = 4 * h.b, D0 = 4 * h.deep; let best = -1e9; for (const q of h.stoops) { const [nx, nz, , , tx, tz] = SIDES[q.sd], half = (nx ? W0 : D0) / 2, n = lx * nx + lz * nz - half, u = lx * tx + lz * tz, L = this.stoopLen(q.drop); if (n < -0.05 || n > L || Math.abs(u - q.u) > q.w + 0.25) continue; const k = Math.max(0, Math.ceil((n - 0.45) / 0.3)), steps = Math.ceil(q.drop / 0.19); best = Math.max(best, h.y - (q.drop * Math.min(steps, k)) / steps); } return best; }
  enter(h) { // walls with doorways, floors, stairs and furniture instead of one solid block
    const P = (h.plan = planInterior(h)), W0 = 4 * h.b, D0 = 4 * h.deep, jet = h.style === 'timber' ? 0.38 : 0, om = jet * h.up, box = (lx, lz, hw, hd, y0, y1) => { const [x, z] = this.world(h, lx, lz); this.block({ x, z, yaw: h.yaw, hw, hd, y0, y1 }); };
    const zn = { x: h.x, z: h.z, c: h.c, s: h.s, hw: W0 / 2 + 0.1, hd: D0 / 2 + 0.1, h }; this.zoneList.push(zn); const R0 = Math.hypot(zn.hw, zn.hd) + 4; for (let a = Math.floor((h.x - R0) / 8); a <= Math.floor((h.x + R0) / 8); a++) for (let b = Math.floor((h.z - R0) / 8); b <= Math.floor((h.z + R0) / 8); b++) { const k = a + ',' + b; if (!this.zones.has(k)) this.zones.set(k, []); this.zones.get(k).push(zn); }
    this.block(Object.assign({}, h, { y0: 1e9, y1: -1e9, ghost: true, ref: h })); // houses placed later still make room for it
    for (const fl of P.floors) if (!fl.roof) for (let s = 0; s < 4; s++) {
      const [nx, nz, Lk] = SIDES[s], half = (nx ? W0 : D0) / 2 + fl.o, len = (Lk === 'W' ? W0 : D0) / 2 + fl.o, c = half - 0.185, T = (u) => (s === 0 || s === 3 ? u : -u), gaps = fl.wall[s].filter((w) => w[4] === 'door' || w[4] === 'arc').map(([a, b]) => [Math.min(T(a), T(b)), Math.max(T(a), T(b))]).sort((p, q) => p[0] - q[0]);
      let u = -len; for (const [a, b] of gaps.concat([[len, len]])) { if (a - u > 0.05) { const m = (u + a) / 2, hl = (a - u) / 2; if (nz) box(m, nz * c, hl, 0.535, fl.y - 0.3, fl.y + fl.H); else box(nx * c, m, 0.535, hl, fl.y - 0.3, fl.y + fl.H); } u = Math.max(u, b); }
    }
    const last = P.floors.filter((q) => !q.roof).pop(), top = last.y + last.H, roofTop = h.top + 0.05; if (!h.hatch && roofTop > top + 0.05) box(0, 0, W0 / 2 + om + 0.3, D0 / 2 + om + 0.3, top + 0.02, roofTop);
    for (const s of P.stairs) { if (s.axis === 'n') { box((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, (s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2, s.base, s.y0 - 0.06); continue; } const n = 4; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, lowY = s.y0 + (s.y1 - s.y0) * t0; if (lowY - s.base < 0.5) continue; if (s.axis === 'x') { const a = s.up > 0 ? s.x0 + (s.x1 - s.x0) * t0 : s.x1 - (s.x1 - s.x0) * t1, b = s.up > 0 ? s.x0 + (s.x1 - s.x0) * t1 : s.x1 - (s.x1 - s.x0) * t0; box((a + b) / 2, (s.z0 + s.z1) / 2, (b - a) / 2, (s.z1 - s.z0) / 2, s.base, lowY - 0.06); } else { const a = s.up > 0 ? s.z0 + (s.z1 - s.z0) * t0 : s.z1 - (s.z1 - s.z0) * t1, b = s.up > 0 ? s.z0 + (s.z1 - s.z0) * t1 : s.z1 - (s.z1 - s.z0) * t0; box((s.x0 + s.x1) / 2, (a + b) / 2, (s.x1 - s.x0) / 2, (b - a) / 2, s.base, lowY - 0.06); } } }
    for (const fl of P.floors) { for (const p of fl.parts) { const g0 = p.door == null ? p.b : p.door - 0.62, g1 = p.door == null ? p.b : p.door + 0.62; for (const [a, b] of [[p.a, g0], [g1, p.b]]) if (b - a > 0.05) { if (p.axis === 'z') box((a + b) / 2, p.at, (b - a) / 2, 0.09, fl.y, fl.y + fl.H); else box(p.at, (a + b) / 2, 0.09, (b - a) / 2, fl.y, fl.y + fl.H); } }
      }
    for (const [x, z] of P.posts) { const [wx, wz] = this.world(h, x, z); this.block({ x: wx, z: wz, r: 0.28, circle: true, y0: h.y, y1: h.y + G }); }
    for (const it of P.items) { if (it.tiny || it.hang || it.n === 'saint') continue; const fl = P.floors[it.f], [w, d, hh] = it.w ? [it.w, it.d, it.hh] : ITEM[it.n]; box(it.x, it.z, w / 2, d / 2, fl.y, fl.y + (it.tip ? 0.6 : hh)); }
    for (const rl of P.rails) { const fl = P.floors[rl.f], y = fl.y; for (const [ax, az, bx, bz] of railEdges(rl, fl)) box((ax + bx) / 2, (az + bz) / 2, Math.max(0.06, Math.abs(bx - ax) / 2), Math.max(0.06, Math.abs(bz - az) / 2), y, y + 1.1); }
  }
  // ---- what you can't walk through ----
  block(o) { o.R = o.r ?? Math.hypot(o.hw, o.hd); if (o.yaw !== undefined) { o.c = Math.cos(o.yaw); o.s = Math.sin(o.yaw); } this.obs.push(o); const c0 = Math.floor((o.x - o.R) / 8), c1 = Math.floor((o.x + o.R) / 8), d0 = Math.floor((o.z - o.R) / 8), d1 = Math.floor((o.z + o.R) / 8); for (let a = c0; a <= c1; a++) for (let b = d0; b <= d1; b++) { const k = a + ',' + b; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(o); } }
  near(x, z) { return this.cells.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []; }
  push(b, r, y0, y1) {
    for (const o of this.near(b.x, b.z)) { if (y1 < o.y0 || y0 > o.y1) continue; const dx = b.x - o.x, dz = b.z - o.z;
      if (o.circle) { const d = Math.hypot(dx, dz), R = o.r + r; if (d < R && d > 1e-6) { b.x = o.x + (dx / d) * R; b.z = o.z + (dz / d) * R; } continue; }
      let u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c; const cu = Math.max(-o.hw, Math.min(o.hw, u)), cv = Math.max(-o.hd, Math.min(o.hd, v)), eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev); if (d >= r) continue;
      if (d > 1e-6) { u = cu + (eu / d) * r; v = cv + (ev / d) * r; } else if (o.hw - Math.abs(u) < o.hd - Math.abs(v)) u = Math.sign(u || 1) * (o.hw + r); else v = Math.sign(v || 1) * (o.hd + r);
      b.x = o.x + u * o.c + v * o.s; b.z = o.z - u * o.s + v * o.c; }
  }
  move(b, dx, dz) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2)), r = b.r || 0.32; for (let k = 0; k < n; k++) { const px = b.x, pz = b.z; b.x += dx / n; b.z += dz / n; this.push(b, r, b.y + 0.35, b.y + 1.7); const g = this.ground(b.x, b.z, b.y + 0.6); if (g - b.y > 0.7) { b.x = px; b.z = pz; } } }
  solid(x, y, z) { if (y < this.ground(x, z, y, 0.3) - 0.05) return true; for (const o of this.near(x, z)) { if (o.house && o.roof && y > o.top - 0.3) { const [lx, lz] = this.local(o, x, z), q = this.roofAt(o, lx, lz); if (q !== null && y < q - 0.05) return true; } if (y < o.y0 || y > o.y1) continue; const dx = x - o.x, dz = z - o.z; if (o.circle ? Math.hypot(dx, dz) < o.r : Math.abs(dx * o.c - dz * o.s) < o.hw && Math.abs(dx * o.s + dz * o.c) < o.hd) return true; } return false; }
  ray(x, y, z, dx, dy, dz, max, step = 0.15) { let t = 0; while (t < max) { t = Math.min(max, t + step); if (this.solid(x + dx * t, y + dy * t, z + dz * t)) return { t }; } return null; }
  // ---- landmarks first, so the houses make room for them ----
  landmarks() {
    const P = PLAZAS[0], c = { name: 'cathedral', x: P.x, z: P.z, yaw: -Math.PI / 2, s: 1.1 }; this.cathedral = c; this.block({ x: P.x + 2, z: P.z, yaw: c.yaw, hw: 18.5, hd: 32, y0: -99, y1: 999 });
    this.pois.push({ name: 'the Sun Court', x: P.x, z: P.z, kind: 'landmark' }, { name: 'the Market', x: 115, z: 13, kind: 'open' }, { name: 'the broken bridge', x: XR, z: ZB, kind: 'choke' }, { name: 'the Quay', x: RIVER(-40) + 40, z: -40, kind: 'loot' }, { name: 'Well Square', x: 68, z: -100, kind: 'quiet' }, { name: 'the Camp', x: -75, z: 62, kind: 'rivals' }, { name: 'the Buried Quarter', x: -92, z: -40, kind: 'buried' }, { name: 'South Gate', x: 148, z: 119, kind: 'vantage' }, { name: 'Back Lane', x: 265, z: -70, kind: 'flank' });
    // the cathedral precinct's wall, open where streets come in
    const ins = []; for (const s of this.streets) for (const p of s.p) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d > P.r - 3 && d < P.r + 6) ins.push(Math.atan2(p.z - P.z, p.x - P.x)); }
    this.walls = []; const n = Math.round((2 * Math.PI * (P.r + 0.5)) / 12);
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, gap = ins.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 9 / P.r); if (gap) continue; const x = P.x + Math.cos(a) * (P.r + 0.5), z = P.z + Math.sin(a) * (P.r + 0.5), yaw = Math.atan2(Math.cos(a), Math.sin(a)); this.walls.push({ x, z, yaw, y: P.y }); this.block({ x, z, yaw, hw: 6.2, hd: 0.7, y0: P.y - 30, y1: P.y + 1.35 }); }
    // the bridge: piers stand in the ice, parapets keep you on the deck until the deck stops
    for (const x of [XR - 21, XR - 7, XR + 7, XR + 21]) this.block({ x, z: ZB, yaw: 0, hw: 1.8, hd: 4.0, y0: -20, y1: DECK - 0.4 });
    for (const [i, x] of BRIDGE.spans.entries()) if (i !== BRIDGE.broken) for (const sg of [-1, 1]) this.block({ x, z: ZB + sg * 3.55, yaw: 0, hw: 7.2, hd: 0.3, y0: DECK - 0.5, y1: DECK + 1.3 });
    // the glacier, as a row of fat circles
    const [sx, sz] = GLACIER.snout, [hx, hz] = GLACIER.head; for (let t = 0; t <= 1.0001; t += 0.05) { const w = 52 * (0.7 + 0.3 * t) * Math.pow(Math.max(0.02, 1 - Math.pow(1 - t, 10)), 0.3); this.block({ x: sx + (hx - sx) * t, z: sz + (hz - sz) * t, r: Math.max(6, w * 0.92), circle: true, y0: -99, y1: 999 }); }
    this.towers = [{ n: 'stower0', x: 160, z: 126, s: 1 }, { n: 'rtower0', x: 246, z: -78, s: 1 }, { n: 'rtower1', x: -222, z: 52, s: 1 }, { n: 'rtower0', x: 58, z: -150, s: 0.85 }]; for (const t of this.towers) this.block({ x: t.x, z: t.z, r: 4.2 * t.s, circle: true, y0: -99, y1: 999 });
  }
  ward(x, z) { const ax = x - RIVER(z), [t, d] = alongGlacier(x, z); if (t > -0.35 && t < 0.5 && d < 70 + 60 * Math.max(0, -t)) return 'dunes'; if (ax < 0) return 'west'; if (ax < 72) return 'quay'; return 'hill'; }
  // ---- houses along the streets ----
  fits(h) {
    const { x, z, c, s, W, D } = h, pts = []; for (let a = -1; a <= 1.0001; a += 0.25) for (let b = -1; b <= 1.0001; b += 0.25) if (Math.abs(a) === 1 || Math.abs(b) === 1 || (a === 0 && b === 0)) pts.push([x + (a * W) / 2 * c + (b * D) / 2 * s, z - (a * W) / 2 * s + (b * D) / 2 * c]);
    let lo = 1e9, hi = -1e9;
    for (const [px, pz] of pts) { const st = this.street(px, pz); if (st.d < st.hw + 0.35) return false; if (Math.abs(px - RIVER(pz)) < 25) return false; for (const p of PLAZAS) if (Math.hypot(px - p.x, pz - p.z) < p.r + (p.walls ? 6 : 1)) return false; const g = this.H(px, pz); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    if (hi - h.y > 3.5 || h.y - lo > 4.2 || hi - lo > 6) return false;
    for (const o of this.near(x, z).concat(...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => this.near(x + a * 8, z + b * 8)))) {
      if (o.house) { if (Math.hypot(o.x - x, o.z - z) > o.R + h.R) continue; if (overlap({ x: o.x, z: o.z, c: o.c, s: o.s, hw: o.W / 2, hd: o.D / 2 }, h)) return false; } else if (o.circle && o.r < 30 && Math.hypot(o.x - x, o.z - z) < o.r + h.R * 0.75) return false; else if (!o.circle && !o.house && Math.hypot(o.x - x, o.z - z) < o.R + h.R && overlap(o, h)) return false;
    }
    return true;
  }
  spec(ward, st, x, z, row = 0) { // what this building is, from the catalogue in arch.js
    const r = this.r, main = !!(st && st.w >= 5.5), market = Math.hypot(x - 115, z - 13) < 42;
    const name = row ? ['cottage', 'cottage', 'rowhouse', 'smithy', 'stable', 'cooper', 'fishhut'].filter((k) => (TYPES[k].w[ward] || 0) > 0)[Math.floor(r() * 3.999)] || 'cottage' : pickType(r, ward, { main, market }, this.count);
    return shape(r, name, ward);
  }
  house(fx, fz, yaw, b, y, ward, row = 0, spec = null) { // fx,fz: middle of the front wall
    const r = this.r; if (!spec) spec = this.spec(ward, null, fx, fz, row); if (row && spec.b > 2) spec = { ...spec, b: 2 }; b = spec.b; const ST = STYLES[spec.style], deep = spec.deep, W = 4 * b, D = 4 * deep, c = Math.cos(yaw), s = Math.sin(yaw), s_ = s, x = fx - s * D / 2, z = fz - c * D / 2;
    const P = { hill: [0.05, 0.08, [0.35, 0.45, 0.2], [0.1, 0.45, 0.35, 0.1]], quay: [0.06, 0.1, [0, 0.5, 0.5], [0.3, 0.5, 0.2, 0]], west: [0.15, 0.13, [0.5, 0.5, 0], [0.4, 0.5, 0.1, 0]], dunes: [0.3, 0.2, [0.5, 0.5, 0], [0.6, 0.4, 0, 0]] }[ward];
    const pick = (w) => { let t = r() * w.reduce((a, v) => a + v, 0); for (let i = 0; i < w.length; i++) if ((t -= w[i]) < 0) return i; return w.length - 1; };
    let up = spec.up; const style = spec.style, jet = ST.jet ?? 0, out = jet * up; void pick;
    const h = { x, z, yaw, c, s, W: W + 2 * out + 0.6, D: D + 2 * out + 0.6, b, deep, y, up, style, ward, ruin: r() < P[0], broken: r() < P[1], gable: false, slate: r() < (ST.slate ?? (ward === 'quay' ? 0.6 : 0.3)), tint: r(), row, sheath: false, drift: ward === 'dunes' ? 1.8 + r() * 1.6 : ward === 'west' ? 1.1 + r() * 1.0 : r() < 0.35 ? 1 : 0, chimney: r() < 0.7, banner: ward === 'hill' && r() < 0.12 };
    h.type = spec.type; h.kind = spec.family; h.fn = spec.fn; const K0 = h.kind, small = K0 === 'cottage' || K0 === 'house' || K0 === 'long';
    if (!small) h.ruin = false; if (K0 === 'chapel' || K0 === 'market') h.chimney = false;
    // the roof: every roof is flat now, behind a parapet, and often a canvas pavilion stands on it
    h.roofForm = 'flat'; h.crow = false; h.gable = false; h.broken = false;
    h.par = ST.par[Math.floor(r() * ST.par.length)] + ST.w;
    if (!h.ruin && r() < ST.canopy * (b * deep >= 4 ? 1.2 : 0.6)) { const big = b >= 2 && deep >= 2, cx = big ? (r() < 0.5 ? -1 : 1) * (2 * b - 2.1) : 0, cz = big ? (r() < 0.5 ? -1 : 1) * (2 * deep - 2.1) : 0; h.canopy = { n: r() < 0.55 ? 'canopy' : 'canopy2', lx: cx, lz: cz, s: big ? 1 : 0.82 }; }
    h.wash = ST.wash[Math.floor(r() * ST.wash.length)]; h.lining = ST.lining;
    if (h.ruin) h.up = Math.min(h.up, r() < 0.5 ? 0 : 1);
    // an inside is only worth having if the hill doesn't come in through the back wall
    let hi = -1e9; for (const [a, bb] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [-1, 0], [1, 0], [0, 0]]) { const lx = (a * W) / 2, lz = (bb * D) / 2; hi = Math.max(hi, this.H(x + lx * c + lz * s, z - lx * s + lz * c)); }
    h.enter = !h.ruin && hi < y + 2.0 && r() < spec.enterP * (row ? 0.5 : 1);
    // what each ground-floor bay is: a door, a window, an open arch, a niche, or wall
    const n = [b, deep, b, deep], rich = ward === 'hill' || ward === 'quay', K = h.kind; h.bays = n.map((m, sd) => Array.from({ length: m }, (_, i) => {
      if (K === 'market') return 'arc';
      if (sd === 0 && ST.ground === 'arcade' && K !== 'chapel') return i % 2 === 0 ? 'arc' : 'win';
      if (sd === 0) { if (K === 'hall') return i === 0 || i === m - 1 ? 'door' : m > 3 && i % 2 ? 'arc' : 'win'; if (K === 'warehouse') return m === 3 ? (i === 1 ? 'door' : 'win') : i === 1 || i === m - 2 ? 'door' : 'win'; if (K === 'chapel') return i === 0 ? 'door' : 'niche'; if (K === 'long') return h.fn === 'alms' ? 'door' : i === 1 ? 'door' : 'win'; if (ST.ground === 'shop' && i === m - 1 && m > 1) return 'shop'; return rich || h.enter ? 'win' : 'solid'; }
      if (K === 'chapel' || K === 'tower') return i % 2 ? 'solid' : 'win'; if (K === 'hall') return r() < 0.6 ? 'win' : 'solid'; return h.enter && r() < 0.35 ? 'win' : 'solid'; }));
    if (!h.bays[0].includes('door') && K !== 'market') h.bays[0][Math.floor(r() * b)] = 'door';
    if (h.enter) { for (const [sd, p] of [[2, 0.6], [1, 0.4], [3, 0.4]]) { if (r() > p) continue; const i = Math.floor(r() * n[sd]), [nx, nz] = SIDES[sd], L = sd % 2 ? D : W, u = -L / 2 + 4 * (i + 0.5), lx = sd % 2 ? nx * (W / 2 + 1.4) : sd === 0 ? u : -u, lz = sd % 2 ? (sd === 1 ? -u : u) : nz * (D / 2 + 1.4), g = this.H(x + lx * c + lz * s_, z - lx * s_ + lz * c); if (g > y - 0.6 && g < y + 0.5) { h.bays[sd][i] = 'door'; break; } } }
    h.stoops = [];
    if (h.enter) { let doors = 0; h.bays.forEach((L, sd) => L.forEach((k, i) => { if (k !== 'door' && k !== 'arc') return; const [nx, nz, , , tx, tz] = SIDES[sd], Ln = sd % 2 ? D : W, u = -Ln / 2 + 4 * (i + 0.5), half = (nx ? W : D) / 2, lx = nx * (half + 1.5) + tx * u, lz = nz * (half + 1.5) + tz * u, g = this.H(x + lx * c + lz * s_, z - lx * s_ + lz * c), drop = y - g; if (g > y + 0.25 || drop > 1.9 || this.blockedAt(x + lx * c + lz * s_, z - lx * s_ + lz * c, g)) { L[i] = sd === 0 && k === 'door' ? 'closed' : 'win'; return; } doors++; if (drop > 0.12) h.stoops.push({ sd, u, w: k === 'arc' ? 1.5 : 1.05, drop }); })); if (!doors) h.enter = false; }
    if (!h.enter) h.bays = h.bays.map((L) => L.map((k) => (k === 'door' ? 'closed' : k === 'arc' ? 'win' : k)));
    // the upper bays are chosen one by one, the same way here and in the floor plan, so every window has a hole behind it
    const w = ST.w, seed = Math.floor(r() * 1e6); h.oriel = -1; h.U = [ST.U[0][0] + w, ST.U[1][0] + w];
    h.ub = (sd, i, f) => { const L = ST.U[sd === 0 ? 0 : 1]; return L[Math.floor(hash(seed, sd * 31 + i * 7, f * 101 + 3) * L.length)] + w; };
    h.gm = { door: 'g_sdoor' + w, closed: 'g_sdoorshut' + w, closedSide: 'g_sdoorshut' + w, win: ['g_swin' + w, 'g_swinr' + w], solid: ['g_swall' + w, 'g_spanel' + w, 'g_swall' + w], arc: 'g_sarch' + w, niche: 'g_spanel' + w, shop: (h.enter ? 'g_sshop' : 'g_sshopshut') + w, always: 1 };
    // a hall, a merchant's house or an inn gets a great door two storeys high on its front, if it has a door there to give it
    h.portal = -1; if (['hall', 'house'].includes(K) && (K === 'hall' || h.fn === 'counting' || h.fn === 'inn') && b >= 3 && up >= 1) { const i = h.bays[0].findIndex((q) => q === 'door' || q === 'closed'); if (i >= 0) h.portal = i; }
    // the ground bays, picked one by one: the same answer here, in the scene and in the floor plan
    h.gb = (sd, i) => { if (sd === 0 && i === h.portal) return 'g_sportal' + w; const kd = h.bays[sd][i], gm = h.gm, v = kd === 'door' ? gm.door : kd === 'closed' ? (sd === 0 ? gm.closed : gm.closedSide) : kd === 'arc' ? gm.arc : kd === 'niche' ? gm.niche : kd === 'shop' ? gm.shop : kd === 'win' ? gm.win : gm.solid; return Array.isArray(v) ? v[Math.floor(hash(seed, sd * 17 + i, 5) * v.length)] : v; };
    { const ub = h.ub; h.ub = (sd, i, f) => (sd === 0 && f === 1 && i === h.portal ? null : ub(sd, i, f)); }
    h.jet = jet; h.top = h.y + 4.2 + 3.2 * h.up; { const ro = h.jet * h.up, half = (h.gable ? W + 2 * ro : D + 2 * ro) / 2, sz = half / 4; h.roof = h.ruin ? null : h.roofForm === 'flat' ? { flat: true, ro } : { g: h.gable, half, sz, sy: sz * (ward === 'quay' ? 0.9 : 1.08), ro }; }
    // a house nobody goes into may step its top floor back from the street, leaving a terrace in front with a pavilion on it
    h.step = !h.enter && !h.ruin && h.up >= 2 && b >= 2 && deep >= 2 && r() < 0.45 ? 1 : 0;
    if (h.step) { h.top1 = h.top - 3.2; if (r() < 0.85) h.canopy = { n: r() < 0.5 ? 'canopy' : 'canopy2', lx: b >= 3 ? (r() - 0.5) * 4 : 0, lz: 2 * deep - 2.1, s: 0.95, y: h.top1 }; }
    h.climb = !h.ruin && !h.sheath;
    h.R = Math.hypot(h.W, h.D) / 2; h.hw = h.W / 2; h.hd = h.D / 2; return h;

  }
  roundFits(x, z, R) { if (Math.abs(x - RIVER(z)) < 30 || PLAZAS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + R + 2)) return false; for (let k = 0; k < 8; k++) { const st = this.street(x + Math.cos(k * 0.785) * R, z + Math.sin(k * 0.785) * R); if (st.d < st.hw + 0.4) return false; } if (this.houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.R + R + 0.5)) return false; return !this.near(x, z).some((o) => (o.circle ? Math.hypot(o.x - x, o.z - z) < o.r + R + 0.5 : Math.hypot(o.x - x, o.z - z) < Math.hypot(o.hw || 0, o.hd || 0) + R + 0.5)) && !(this.doors || []).some((d) => Math.hypot(d.x - x, d.z - z) < R + 2); }
  place() {
    const r = this.r; let tries = 0;
    this.doors = this.doors || []; const put = (h) => { tries++; if (!this.fits(h)) return false; for (const d of this.doors) { const dx = d.x - h.x, dz = d.z - h.z; if (Math.abs(dx * h.c - dz * h.s) < h.W / 2 + 0.6 && Math.abs(dx * h.s + dz * h.c) < h.D / 2 + 0.6) return false; } this.doors.push(...this.doorPoints(h)); h.house = true; h.y0 = h.y - 8; h.y1 = h.y + 4.2 + 3.2 * h.up + (h.ruin ? 0 : 5.5 + 2.5 * (h.deep - 2)); this.houses.push(h); this.count[h.kind] = (this.count[h.kind] || 0) + 1; this.count[h.type] = (this.count[h.type] || 0) + 1; if (h.enter) this.enter(h); else { // the body of the house, as solid boxes (two if its top floor steps back), and a record of the house itself for roofs and climbing
      const box = { yaw: h.yaw, y0: h.y0, solidHouse: true, house: false }; if (h.step) { const D = 2 * h.deep, [bx, bz] = this.world(h, 0, -2), [fx2, fz2] = this.world(h, 0, D - 2); this.block({ ...box, x: bx, z: bz, hw: 2 * h.b + 0.15, hd: D - 2 + 0.15, y1: h.top + 0.05 }); this.block({ ...box, x: fx2, z: fz2, hw: 2 * h.b + 0.15, hd: 2.15, y1: h.top1 + 0.05 }); } else this.block({ ...box, x: h.x, z: h.z, hw: 2 * h.b + 0.15, hd: 2 * h.deep + 0.15, y1: h.top + 0.05 });
      this.block(Object.assign({}, h, { y0: 1e9, y1: -1e9, ghost: true, ref: h })); } if (h.canopy && !h.hatch) { const q = h.canopy, P = q.n === 'canopy' ? [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 1.6, b * 1.6])) : Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047) * 1.8, Math.sin(i * 1.047) * 1.8]); for (const [a, b] of P) { const [px, pz] = this.world(h, q.lx + a * q.s, q.lz + b * q.s); this.block({ x: px, z: pz, r: 0.12, circle: true, y0: (q.y ?? h.top) + 0.2, y1: (q.y ?? h.top) + 2.8 }); } } return true; };
    for (const st of this.streets) for (const side of [-1, 1]) {
      let s = r() * 3; const len = st.p.length * 2;
      while (s < len - 3) {
        const i = Math.min(st.p.length - 1, Math.round(s / 2)), p = st.p[i], ward = this.ward(p.x, p.z), sp = this.spec(ward, st, p.x, p.z), b = sp.b, W = 4 * b;
        const m = st.p[Math.min(st.p.length - 1, Math.round((s + W / 2) / 2))], nx = -m.tz * side, nz = m.tx * side, set = st.hw + 0.55 + r() * 1.2 + (ward === 'hill' ? 0.4 * 2 : 0.4), fx = m.x + nx * set, fz = m.z + nz * set, yaw = Math.atan2(-nx, -nz) + (r() - 0.5) * 0.09, y = this.H(m.x, m.z);
        if (ward !== 'dunes' && r() < 0.08) { const R = r() < 0.5 ? 4.2 : 3.4, cx = m.x + nx * (st.hw + R + 0.9), cz = m.z + nz * (st.hw + R + 0.9); if (this.roundFits(cx, cz, R)) { const gy = Math.min(...[0, 1, 2, 3, 4, 5].map((k) => this.H(cx + Math.cos(k) * R, cz + Math.sin(k) * R))), H = R > 4 ? 13 : 10; (this.rotundas ||= []).push({ n: R > 4 ? 'rtower0' : 'rtower1', x: cx, z: cz, y: gy, R, H }); this.block({ x: cx, z: cz, r: R * 1.08, circle: true, y0: gy - 9, y1: gy + H + 1.2, round: true }); s += 2 * R + 1.5; continue; } }
        let h = this.house(fx, fz, yaw, b, y + 0.05, ward, 0, sp), ok = put(h); this.tried = this.tried || {}; this.tried[sp.type] = (this.tried[sp.type] || 0) + 1; if (!ok && sp.b >= 3) { const sp2 = { ...sp, b: sp.b - 1 }; h = this.house(fx, fz, yaw, sp2.b, y + 0.05, ward, 0, sp2); ok = put(h); } if (!ok) { const b2 = 1 + Math.floor(r() * 2), m2 = st.p[Math.min(st.p.length - 1, Math.round((s + 2 * b2) / 2))], fx2 = m2.x + nx * set, fz2 = m2.z + nz * set; h = this.house(fx2, fz2, yaw, b2, this.H(m2.x, m2.z) + 0.05, ward, 0, { ...shape(r, (TYPES.townhouse.w[ward] ? 'townhouse' : 'cottage'), ward), b: b2 }); ok = put(h); }
        if (ok) { s += 4 * h.b + (r() < 0.6 ? 0.2 : 1.5 + r() * 3.5); if (ward !== 'quay' && r() < 0.55) { const back = h.D + 1.6 + r() * 3, hb = this.house(fx - Math.sin(yaw) * back, fz - Math.cos(yaw) * back, yaw + (r() - 0.5) * 0.25, 1 + (r() < 0.5), y + 0.05, ward, 1); const g = this.H(fx - Math.sin(yaw) * (back + 2), fz - Math.cos(yaw) * (back + 2)); hb.y = g + 0.05; put(hb); } }
        else s += 1.5;
      }
    }
    // fill the blocks: yards, back houses, sheds, the clutter of a town that grew for four hundred years
    const base = this.houses.slice(); for (let n = 0; n < 2600; n++) { const o = base[Math.floor(r() * base.length)], a = r() * 6.283, d = 9 + r() * 14, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, st = this.street(x, z); if (st.d > 34 || st.d < st.hw + 4) continue; const ward = this.ward(x, z), p = this.streets[st.k].p, m = p.reduce((b, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(b.x - x, b.z - z) ? q : b)), yaw = Math.atan2(m.tx, m.tz) + (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.3, hb = this.house(x, z, yaw, 1 + (r() < 0.4), this.H(x, z) + 0.05, ward, 1); hb.y = Math.min(this.H(hb.x, hb.z), this.H(x, z)) + 0.05; put(hb); }
    this.tries = tries;
    // round houses where the street leaves room: a drum of plaster with a pavilion on top, the town's other silhouette
    this.rotundas ||= []; const nearAny = (x, z, R) => this.near(x, z).some((o) => (o.circle ? Math.hypot(o.x - x, o.z - z) < o.r + R : Math.hypot(o.x - x, o.z - z) < Math.hypot(o.hw || 0, o.hd || 0) + R)) || this.houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.R + R);
    for (const st of this.streets) for (let i = 6; i < st.p.length - 6; i += 9) { const p = st.p[i], R = r() < 0.5 ? 4.2 : 3.4, sd = r() < 0.5 ? -1 : 1, d = st.hw + R + 0.9, x = p.x - p.tz * sd * d, z = p.z + p.tx * sd * d; if (this.ward(x, z) === 'dunes' || Math.abs(x - RIVER(z)) < 30 || PLAZAS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + R + 2)) continue; if (this.street(x, z).d < st.hw + R * 0.9 || nearAny(x, z, R + 0.6)) continue;
      const y = Math.min(...[0, 1, 2, 3, 4, 5].map((k) => this.H(x + Math.cos(k) * R, z + Math.sin(k) * R))), H = R > 4 ? 13 : 10; this.rotundas.push({ n: R > 4 ? 'rtower0' : 'rtower1', x, z, y, R, H }); this.block({ x, z, r: R * 1.08, circle: true, y0: y - 9, y1: y + H + 1.2 }); if (this.rotundas.length >= 16) break; }
  }
  // ---- things left lying about, and the people who came back for them ----
  dress() {
    const r = this.r, add = (n, x, z, yaw, s = 1, rad = 0.8, extra = {}) => { if ((this.doors || []).some((d) => Math.hypot(d.x - x, d.z - z) < 1.8 + rad * s)) return; const y = this.ground(x, z); this.props.push({ n, x, y, z, yaw, s, ...extra }); if (rad) this.block({ x, z, r: rad * s, circle: true, y0: y - 1, y1: y + 2 }); };
    for (const st of this.streets) { const main = st.w >= 6; for (let i = 4; i < st.p.length - 4; i++) { const p = st.p[i], h = hash(p.x, p.z, st.k), sd = h < 0.5 ? -1 : 1, ox = -p.tz * sd, oz = p.tx * sd, yaw = Math.atan2(p.tx, p.tz);
      if (main && i % 13 === 0 && h > 0.25) add('lamp', p.x + ox * (st.hw - 0.4), p.z + oz * (st.hw - 0.4), yaw, 1, 0.25);
      else if (h > 0.965) add('cart', p.x + ox * (st.hw * 0.4), p.z + oz * (st.hw * 0.4), yaw + (r() - 0.5) * 0.8, 1, 1.6);
      else if (h < 0.035) add('heap', p.x + ox * (st.hw - 1), p.z + oz * (st.hw - 1), r() * 6, 0.9 + r(), 1.3);
      else if (h > 0.93) add('crates', p.x + ox * (st.hw - 0.6), p.z + oz * (st.hw - 0.6), r() * 6, 1, 0.9); } }
    const M = PLAZAS[1]; add('pedestal', M.x, M.z, 0.4, 1.2, 1.5); this.props.push({ n: 'saint', x: M.x, y: M.y + 3.33, z: M.z, yaw: 0.4 + Math.PI, s: 1.5 }); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3, d = 10 + r() * 6; add(['cart', 'crates', 'bench', 'cart', 'heap'][i], M.x + Math.cos(a) * d, M.z + Math.sin(a) * d, a + 1.6, 1, 1.4); }
    const W = PLAZAS[3]; add('heap', W.x + 3, W.z - 2, 1, 1.6, 1.6); add('bench', W.x - 4, W.z + 3, 0.6, 1, 1);
    // the camp: a fire, two shelters, three people who would rather you weren't here
    const C = PLAZAS[2]; this.camp = { x: C.x + 2, z: C.z + 1, y: this.ground(C.x + 2, C.z + 1) }; add('firepit', this.camp.x, this.camp.z, 0, 1, 1.0); add('tent', C.x - 6, C.z - 4, 0.5, 1, 2.0); add('tent', C.x + 8, C.z - 5, -0.7, 1, 2.0); add('crates', C.x - 4, C.z + 6, 0.3, 1, 1); add('cart', C.x + 9, C.z + 7, 2.2, 1, 1.6);
    this.crew = [{ x: C.x + 4.2, z: C.z + 0.2, yaw: Math.PI / 2 + 0.3, row: 2, pose: 'sit' }, { x: C.x - 0.2, z: C.z + 2.8, yaw: -2.2, row: 3, pose: 'stand' }, { x: C.x + 3.4, z: C.z + 4.6, yaw: 2.9, row: 5, pose: 'watch' }];
  }
  // scrub along the river: the oasis the town was built for
  scrub() {
    this.bushes = [];
    for (let gz = -900; gz < 900; gz += 7) for (let gx = -260; gx < 260; gx += 7) {
      const z = gz + (hash(gx, gz, 11) - 0.5) * 8, x = RIVER(z) + gx + (hash(gx, gz, 12) - 0.5) * 8, ax = Math.abs(x - RIVER(z)); if (ax < 24) continue; const wet = 1 - ax / 260, d = noise3(x * 0.02, 13, z * 0.02) + wet * 0.5 - 0.42; if (d < 0.3 || hash(gx, gz, 14) > wet * 1.25) continue;
      const inTown = x > -280 && x < 310 && z > -280 && z < 260; let y; if (inTown) { const st = this.street(x, z); if (st.d < st.hw + 3) continue; if (this.near(x, z).some((o) => o.house || o.r > 2.5 || o.solidHouse)) continue; if (PLAZAS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 3)) continue; y = this.H(x, z); } else y = baseH(x, z);
      const e = 3, sl = Math.hypot(baseH(x + e, z) - baseH(x - e, z), baseH(x, z + e) - baseH(x, z - e)) / (2 * e); if (sl > 0.35) continue; const k = hash(x, z, 15), sc = 0.7 + hash(z, x, 16) * 0.8, R = (k < 0.6 ? 1.8 : 3.0) * sc;
      this.bushes.push({ n: 'bush' + (k < 0.6 ? 0 : 1), x, y: y - 0.08 - sl * R * 0.7, z, yaw: k * 30, s: sc }); // sunk by the slope, so no edge hangs in the air
    }
  }
  forest() {
    for (let gz = -1500; gz < 1500; gz += 19) for (let gx = -1500; gx < 1500; gx += 19) {
      const x = gx + (hash(gx, gz, 1) - 0.5) * 15, z = gz + (hash(gx, gz, 2) - 0.5) * 15, d = Math.hypot(x - 20, z - 10); if (d > 1450) continue; const ax = Math.abs(x - RIVER(z)), wet = Math.max(0, 1 - ax / 260), dens = noise3(x * 0.006, 4, z * 0.006) + (noise3(x * 0.03, 7, z * 0.03) - 0.5) * 0.4 + wet * 0.35; if (dens < (ax > 300 ? 0.64 : 0.5)) continue;
      if (ax < 30) continue; const [t, gd] = alongGlacier(x, z); if (t > -0.25 && t < 1.3 && gd < 200) continue;
      const inTown = x > -280 && x < 310 && z > -280 && z < 260; let y; if (inTown) { const st = this.street(x, z); if (st.d < st.hw + 10) continue; if (this.near(x, z).some((o) => o.house || o.r > 3)) continue; for (const p of PLAZAS) if (Math.hypot(x - p.x, z - p.z) < p.r + 10) { y = null; break; } y = this.H(x, z); if (Math.abs(x - 115) < 160 && Math.abs(z + 20) < 140) continue; } else y = baseH(x, z);
      if (y == null || y > 330) continue; const e = 3, sl = Math.hypot(baseH(x + e, z) - baseH(x - e, z), baseH(x, z + e) - baseH(x, z - e)) / (2 * e); if (sl > 0.75) continue;
      const k = hash(x, z, 3); this.trees.push({ n: ax < 120 && k < 0.45 ? 'palm' + (Math.floor(k * 4.4) % 2) : 'acacia' + Math.floor(k * 2.999), x, y: y - 0.3, z, yaw: k * 40, s: 0.65 + hash(z, x, 4) * 0.7 }); if (d < 420) this.block({ x, z, r: 0.45, circle: true, y0: y - 2, y1: y + 20 });
    }
  }
}
function overlap(a, b) { // separating axes for two rectangles
  const ax = [[a.c, -a.s], [a.s, a.c]], bx = [[b.c, -b.s], [b.s, b.c]], dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of [...ax, ...bx]) { const ra = a.hw * Math.abs(ux * ax[0][0] + uz * ax[0][1]) + a.hd * Math.abs(ux * ax[1][0] + uz * ax[1][1]), rb = b.hw * Math.abs(ux * bx[0][0] + uz * bx[0][1]) + b.hd * Math.abs(ux * bx[1][0] + uz * bx[1][1]); if (Math.abs(dx * ux + dz * uz) > ra + rb) return false; }
  return true;
}
