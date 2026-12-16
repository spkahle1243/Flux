// The far world: towns stacked on terraces, arcaded walls, viaducts, one spire you can see from everywhere.
// Nothing here can be walked on. It is there so the world has somewhere to go.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { solidMat, glacierMat, iceMat, glowMat } from './shaders.js';
import { hash, noise3, rng, clamp, smooth, lerp } from '../core/math.js';
const mix = (a, b, t) => { const A = new THREE.Color(a); return A.lerp(new THREE.Color(b), t).getHex(); };
export const WARM = { stone: [0xb3a68c, 0x9c917c, 0xc2b598], wall: [0xd8ccb0, 0xc8b898, 0xbfb29a, 0xe0d6c0], beam: 0x4a3324, roof: [0xa5402c, 0x8f3626, 0xb4553a, 0x56636f, 0x465260], snow: 0xeaf1f5, win: 0xffb860, lit: 0.22, ban: 0xb02a20 };
export const BURIED = { stone: [0x74858f, 0x667680, 0x82929b], wall: [0x93a2a8, 0x82939c, 0xa3a59c, 0x9b918c], beam: 0x35424c, roof: [0x7d4a44, 0x4e606c, 0x5c6f7b, 0x86564a, 0x45545f], snow: 0xcfe4ea, win: 0xffac48, lit: 0.34, ban: 0x8f2620 };

export function houseTo(s, x, y, z, ry, w, h, d, P, sd) {
  const wall = P.wall[Math.floor(hash(sd, 1) * P.wall.length)], roof = P.roof[Math.floor(hash(sd, 2) * P.roof.length)], r = w * (0.62 + hash(sd, 3) * 0.3), a = w / 2, b = d / 2, o = 0.45;
  s.at(x, y, z, ry); s.box(0, -7, 0, w, h + 7, d, wall, { skip: 'tb' });
  s.quad([-a - o, h - 0.35, b + o], [0, h + r, b + o], [0, h + r, -b - o], [-a - o, h - 0.35, -b - o], roof); s.quad([a + o, h - 0.35, b + o], [a + o, h - 0.35, -b - o], [0, h + r, -b - o], [0, h + r, b + o], roof);
  if (hash(sd, 4) < 0.6) s.quad([-a * 0.75, h + r * 0.25 + 0.12, b + o], [0, h + r + 0.12, b + o], [0, h + r + 0.12, -b - o], [-a * 0.75, h + r * 0.25 + 0.12, -b - o], P.snow);
  for (const q of [-1, 1]) s.tri([-a, h - 0.2, q * b], [a, h - 0.2, q * b], [0, h + r * 0.95, q * b], wall);
  const n = Math.max(1, Math.round(h / 2.8)); // timbering and windows on the gable that faces you
  if (hash(sd, 5) < 0.6) { for (let f = 1; f <= n; f++) s.box(0, h * f / n - 0.15, b + 0.03, w + 0.1, 0.24, 0.1, P.beam); for (const q of [-0.48, -0.16, 0.16, 0.48]) s.box(q * w, 0, b + 0.03, 0.2, h, 0.1, P.beam); s.box(0, h, b + 0.03, 0.2, r * 0.85, 0.1, P.beam); }
  for (let f = 0; f < n; f++) for (const q of [-0.3, 0, 0.3]) { const L = hash(sd * 7 + f, q * 10 + 5, 3) < P.lit; s.box(q * w, h * f / n + 0.7, b + 0.05, w * 0.13, 1.15, 0.1, L ? P.win : 0x26343e, { e: L ? 1.5 : 0, skip: 'tb' }); }
  if (hash(sd, 6) < 0.6) s.box(w * 0.24, h + r * 0.3, -d * 0.2, 0.8, r * 0.95, 0.8, P.stone[0]); s.off();
}
export function tower(s, x, y, z, w, h, sh, P, { round = false, col = null, lit = true } = {}) {
  const st = P.stone[2], c = col || P.roof[3]; if (round) s.cyl(x, y - 6, z, w * 0.56, w * 0.5, h + 6, 9, st, { cap: false }); else { s.box(x, y - 6, z, w, h + 6, w, st, { skip: 'b' }); for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(x + a * w * 0.46, y - 6, z + b * w * 0.46, w * 0.2, h + 6, w * 0.2, P.stone[0], { skip: 'b' }); s.cyl(x + a * w * 0.46, y + h, z + b * w * 0.46, w * 0.15, 0.01, w * 0.9, 4, c, { cap: false }); } }
  for (const f of [0.45, 0.72, 0.88]) { s.box(x, y + h * f, z, w * 1.07, w * 0.07, w * 1.07, P.stone[1]); } for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.box(x + dx * w * 0.5, y + h * 0.75, z + dz * w * 0.5, dx ? 0.2 : w * 0.34, h * 0.11, dz ? 0.2 : w * 0.34, lit ? P.win : 0x26343e, { e: lit ? 1.2 : 0 });
  s.cyl(x, y + h, z, w * 0.64, 0.02, sh, 8, c, { cap: false }); s.box(x, y + h + sh - 0.6, z, w * 0.06, w * 0.5, w * 0.06, 0xd9a441);
}
export function arcade(s, ax, az, bx, bz, y0, y1, P, { th = 4, span = 11, rail = true } = {}) { // a viaduct
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / span)), ry = Math.atan2(-(bz - az), bx - ax), sw = L / n; s.at(ax, 0, az, ry);
  for (let i = 0; i <= n; i++) s.box(i * sw, y0, 0, sw * 0.24, y1 - y0, th, P.stone[i % 3], { t: 0.86, skip: 'tb' });
  for (let i = 0; i < n; i++) { const x0 = i * sw + sw * 0.1, x1 = (i + 1) * sw - sw * 0.1, R = (x1 - x0) / 2, m = 8; const top = y1, spr = y1 - R - 1.6; for (let k = 0; k < m; k++) { const a0 = Math.PI * (1 - k / m), a1 = Math.PI * (1 - (k + 1) / m), q = (a) => [(x0 + x1) / 2 + Math.cos(a) * R, spr + Math.sin(a) * R], [p0, h0] = q(a0), [p1, h1] = q(a1); for (const z of [-th / 2, th / 2]) s.quad([p0, h0, z], [p1, h1, z], [p1, top, z], [p0, top, z], P.stone[(i + 1) % 3]); s.quad([p0, h0, -th / 2], [p1, h1, -th / 2], [p1, h1, th / 2], [p0, h0, th / 2], mix(P.stone[1], 0x1a1612, 0.45)); } }
  s.box(L / 2, y1, 0, L + 2, 0.9, th + 1, P.stone[2]); if (rail) for (const z of [-th / 2 - 0.2, th / 2 + 0.2]) s.box(L / 2, y1 + 0.9, z, L + 2, 1, 0.4, P.stone[0]); s.off();
}
// A town on a spur. Terraces climb to a cathedral.
export function townTo(s, { x, z, y, rx, rz, h, levels = 5, seed = 1, P = WARM, face = 0, arc = Math.PI * 2, spire = 46, gap = 8 }) {
  const r = rng(seed), E = (l) => 1 - Math.pow(l / (levels + 0.35), 1.12), Y = (l) => y + h * Math.pow(l / levels, 0.92), pt = (a, f) => [x + Math.cos(a) * rx * f, z + Math.sin(a) * rz * f], wob = (a, l) => 1 + 0.10 * Math.sin(a * 3 + seed + l) + 0.05 * Math.sin(a * 7 + l * 2); const out = { smoke: [] };
  for (let l = 0; l <= levels; l++) {
    const f = E(l), y1 = Y(l), y0 = l ? Y(l - 1) : y - h * 0.5, per = Math.PI * (rx + rz) * f, n = Math.max(10, Math.round(per / 9));
    for (let i = 0; i < n; i++) { const a0 = face - arc / 2 + arc * i / n, a1 = face - arc / 2 + arc * (i + 1) / n, p0 = pt(a0, f * wob(a0, l)), p1 = pt(a1, f * wob(a1, l)), c = P.stone[(i + l) % 3], rock = l === 0; const g0 = pt(a0, f * wob(a0, l) * 1.05), g1 = pt(a1, f * wob(a1, l) * 1.05);
      s.quad([g0[0], y0 - 3, g0[1]], [g1[0], y0 - 3, g1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], rock ? mix(0x5d5a55, 0x444a52, hash(i, l)) : c);
      const c0 = pt(0, 0); s.tri([p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [x, y1 + 0.3, z], mix(P.snow, c, 0.35 + hash(i, l, 4) * 0.3));
      if (!rock && y1 - y0 > 5) { const mx = (p0[0] + p1[0] + g0[0] + g1[0]) / 4, mz = (p0[1] + p1[1] + g0[1] + g1[1]) / 4, ry = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) + Math.PI / 2, w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ah = (y1 - y0) * 0.62; s.at(mx, y0, mz, ry); const sg = 1; for (const k of [-1, 1]) { s.box(0, 0.5, k * 0.55, w * 0.5, ah - w * 0.2, 0.3, mix(c, 0x14181c, 0.62), { skip: 'tb' }); s.cyl(0, 0, 0, 0, 0, 0.001, 3, 0); } for (const k of [-1, 1]) s.box(w * 0.48, 0, k * 0.8, w * 0.2, y1 - y0 + 0.6, 0.9, P.stone[(i + 2) % 3], { t: 0.7, skip: 'b' }); s.off(); if (r() < 0.14) { const bx = (p0[0] + p1[0]) / 2, bz = (p0[1] + p1[1]) / 2, ox = (bx - x) * 0.03, oz = (bz - z) * 0.03; s.quad([p0[0] * 0.6 + p1[0] * 0.4 + ox, y0 + 1, p0[1] * 0.6 + p1[1] * 0.4 + oz], [p0[0] * 0.4 + p1[0] * 0.6 + ox, y0 + 1, p0[1] * 0.4 + p1[1] * 0.6 + oz], [p0[0] * 0.4 + p1[0] * 0.6 + ox, y1 - 0.5, p0[1] * 0.4 + p1[1] * 0.6 + oz], [p0[0] * 0.6 + p1[0] * 0.4 + ox, y1 - 0.5, p0[1] * 0.6 + p1[1] * 0.4 + oz], P.ban); } } }
    if (l === levels) break;
    const f1 = E(l + 1), rows = Math.max(1, Math.round((f - f1) * Math.min(rx, rz) / 11));
    for (let q = 0; q < rows; q++) { const ff = lerp(f, f1, (q + 0.45) / rows) * 0.965, m = Math.round(Math.PI * (rx + rz) * ff * (arc / 6.283) / gap); for (let i = 0; i < m; i++) { if (r() < 0.12) continue; const a = face - arc / 2 + arc * (i + r() * 0.5) / m, p = pt(a, ff * wob(a, l)), w = 5 + r() * 3.4, hh = 4.5 + r() * 5 + (l === levels - 1 ? 2 : 0), sd = seed * 131 + l * 977 + q * 61 + i; houseTo(s, p[0], y1, p[1], Math.atan2(Math.cos(a) * rz, Math.sin(a) * rx) + (r() - 0.5) * 0.5 + (r() < 0.3 ? Math.PI / 2 : 0), w, hh, w * (1 + r() * 0.5), P, sd); if (r() < 0.07) out.smoke.push([p[0], y1 + hh + 5, p[1]]); } }
    if (l > 0 || levels < 4) for (let i = 0; i < 3; i++) { const a = face + (r() - 0.5) * arc * 0.9, p = pt(a, f * wob(a, l) * 0.985); tower(s, p[0], y1, p[1], 5 + r() * 1.5, 11 + r() * 9, 8 + r() * 7, P, { round: r() < 0.6, col: P.roof[r() < 0.5 ? 0 : 3] }); }
  }
  // The cathedral
  const yt = Y(levels), L = Math.min(rx, rz) * 0.36 * (1 + 0.2), ry = face + Math.PI / 2, wn = L * 0.42, hn = L * 0.5; s.at(x, yt, z, -ry + Math.PI / 2); s.box(0, -4, 0, wn, hn + 4, L * 1.3, P.wall[1]); s.quad([-wn * 0.56, hn - 0.5, L * 0.66], [0, hn + wn * 0.8, L * 0.66], [0, hn + wn * 0.8, -L * 0.66], [-wn * 0.56, hn - 0.5, -L * 0.66], P.roof[3]); s.quad([wn * 0.56, hn - 0.5, L * 0.66], [wn * 0.56, hn - 0.5, -L * 0.66], [0, hn + wn * 0.8, -L * 0.66], [0, hn + wn * 0.8, L * 0.66], P.roof[4]); for (const q of [-1, 1]) s.tri([-wn / 2, hn - 0.3, q * L * 0.65], [wn / 2, hn - 0.3, q * L * 0.65], [0, hn + wn * 0.78, q * L * 0.65], P.wall[1]); for (let i = 0; i < 7; i++) for (const q of [-1, 1]) { const zz = (i / 6 - 0.5) * L * 1.2; s.box(q * wn * 0.53, -4, zz, wn * 0.12, hn + 2.5, L * 0.05, P.stone[0]); if (i < 6) s.box(q * wn * 0.505, hn * 0.25, zz + L * 0.1, 0.2, hn * 0.55, L * 0.08, P.win, { e: 1.1 }); } s.off();
  const tx = x + Math.cos(face) * L * 0.72, tz = z + Math.sin(face) * L * 0.72; tower(s, tx, yt, tz, L * 0.3, L * 0.95, spire, P, { col: P.roof[4] }); tower(s, x - Math.cos(face) * L * 0.5 + Math.sin(face) * wn, yt, z - Math.sin(face) * L * 0.5 - Math.cos(face) * wn, L * 0.16, L * 0.7, spire * 0.42, P, { col: P.roof[4] });
  return out;
}
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.updateMatrix(); return m; };

// --- The valley, from the Crown ----------------------------------------------------
export const VAL = { dx: 0.50, dz: 0.866, floor: -74 };
export function valleyH(x, z) {
  const X = x - 44, Z = z - 33, u = X * VAL.dx + Z * VAL.dz, w = -X * VAL.dz + Z * VAL.dx + 150 + Math.sin(u * 0.0031) * 120 + Math.sin(u * 0.009) * 34, a = Math.abs(w), half = 130 + Math.max(0, -u) * 0.1;
  const rid = (f, k) => { let v = 0, q = 1, t = 0; for (let i = 0; i < 4; i++) { const n = noise3(x * f * Math.pow(2, i) + k, 3 + i, z * f * Math.pow(2, i)); v += (1 - Math.abs(n * 2 - 1)) * q; t += q; q *= 0.5; } return v / t; };
  const R = rid(0.0016, 5), side = smooth(half, half + 620, a), tall = 330 + 520 * smooth(500, 1700, Math.hypot(X, Z)) + 560 * smooth(1300, 2300, u);
  let h = VAL.floor + side * (0.35 + R * 0.95) * tall + smooth(1500, 2500, u) * (0.45 + R) * 720 + (rid(0.011, 9) - 0.5) * 46 * side; h += (noise3(x * 0.05, 1, z * 0.05) - 0.5) * 7 * Math.min(1, side * 5);
  return h;
}
let cbuildValley;
export function buildValley(scene) { if (!cbuildValley) cbuildValley = makebuildValley(); scene.add(cbuildValley.group); return cbuildValley; }
function makebuildValley() {
  const g = new THREE.Group(), mat = solidMat({ frost: 0 }); mat.side = THREE.DoubleSide; const add = (geo, m = mat) => { const q = mesh(geo, m); g.add(q); return q; };
  // Land: fine near you, coarse far away
  const s = new Geo(), N = 168, C = (i) => { const t = (i / N) * 2 - 1; return Math.sign(t) * (Math.abs(t) * 420 + Math.pow(Math.abs(t), 3.2) * 2700); }, H = []; for (let i = 0; i <= N; i++) { H.push([]); for (let j = 0; j <= N; j++) { const x = 44 + C(i), z = 33 + C(j), near = Math.hypot(x - 44, (z - 33) * 1.25), h = valleyH(x, z); H[i].push([x, near < 150 ? Math.min(h, lerp(-62, h, smooth(60, 150, near))) : h, z]); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = [H[i][j + 1], H[i + 1][j + 1], H[i + 1][j], H[i][j]], ys = p.map((q) => q[1]), lo = Math.min(...ys), hi = Math.max(...ys), ex = Math.hypot(p[1][0] - p[0][0], p[0][2] - p[3][2]), sl = (hi - lo) / ex, y = (lo + hi) / 2, n = hash(i, j), m = noise3(p[0][0] * 0.006, 2, p[0][2] * 0.006); if (Math.hypot(p[0][0] - 44, p[0][2] - 33) < 34) continue; let c;
    const big = noise3(p[0][0] * 0.0032, 6, p[0][2] * 0.0032), fine = noise3(p[0][0] * 0.03, 8, p[0][2] * 0.03), snowLine = 120 + m * 190; 
    const rock = mix(0x6a665f, 0x4c4d52, fine), grass = mix(mix(0x3d5a3c, 0x2c4636, fine), mix(0x77824a, 0x8f8750, big), smooth(0.35, 0.7, m)), white = mix(0xe9eff5, 0xd3dde8, fine); const steep = smooth(0.62, 1.15, sl + (fine - 0.5) * 0.5), sn = smooth(snowLine - 50, snowLine + 60, y + (fine - 0.5) * 80);
    c = mix(mix(grass, rock, steep), mix(white, 0x737c8a, smooth(0.85, 1.5, sl)), sn); if (y < VAL.floor + 16) c = mix(0xdfe8ee, 0xb9c6cf, fine); c = mix(c, 0x50585a, n * 0.12);
    if ((i + j) & 1) { s.tri(p[0], p[1], p[2], c); s.tri(p[0], p[2], p[3], mix(c, 0x3c4648, 0.07)); } else { s.tri(p[0], p[1], p[3], c); s.tri(p[1], p[2], p[3], mix(c, 0x3c4648, 0.07)); } }
  add(s.build());
  const gg = new THREE.PlaneGeometry(5200, 5200, 60, 60); gg.rotateX(-Math.PI / 2); const ice = mesh(gg, glacierMat()); ice.position.set(44, VAL.floor + 5, 33); ice.updateMatrix(); g.add(ice);
  // Towns
  const at = (u, w) => [44 + u * VAL.dx - w * VAL.dz, 33 + u * VAL.dz + w * VAL.dx], q = new Geo(), smoke = []; const T = (u, w, o) => { const [x, z] = at(u, w); const y = o.y ?? Math.max(VAL.floor + 4, valleyH(x, z) + (o.dy || 0)); smoke.push(...townTo(q, { x, z, y, ...o }).smoke); return [x, z, y]; };
  const toward = (u, w) => { const [x, z] = at(u, w); return Math.atan2(33 - z, 44 - x); };
  const A = T(330, -205, { y: VAL.floor + 6, rx: 104, rz: 84, h: 92, levels: 6, seed: 4, face: toward(330, -205), spire: 58 }); const B = T(640, 60, { rx: 82, rz: 70, h: 52, levels: 4, seed: 9, face: toward(640, 60), spire: 40, y: VAL.floor + 10 }); T(150, 150, { rx: 58, rz: 48, h: 34, levels: 3, seed: 14, face: toward(150, 150), spire: 24, y: VAL.floor + 8 }); T(1080, -190, { rx: 110, rz: 80, h: 70, levels: 4, seed: 23, face: toward(1080, -190), spire: 52, y: VAL.floor + 14 }); T(-220, -330, { rx: 64, rz: 56, h: 44, levels: 3, seed: 31, face: toward(-220, -330), spire: 34, dy: 4 });
  arcade(q, A[0], A[1], B[0], B[1], VAL.floor - 4, VAL.floor + 34, WARM, { th: 9, span: 26 }); { const a = at(250, -120), b = at(190, 110); arcade(q, a[0], a[1], b[0], b[1], VAL.floor - 4, VAL.floor + 17, WARM, { th: 7, span: 19 }); const c = at(330, -330), d = at(300, -620); arcade(q, c[0], c[1], d[0], d[1], VAL.floor, VAL.floor + 62, WARM, { th: 8, span: 22 }); }
  for (let i = 0; i < 420; i++) { const u = 60 + hash(i, 1) * 1500, sd = hash(i, 2) < 0.5 ? -1 : 1, w = -150 + sd * (150 + hash(i, 3) * 260), [x, z] = at(u, w), y = valleyH(x, z); if (y > 120 || Math.hypot(x - 44, z - 33) < 120 || Math.max(Math.abs(valleyH(x + 6, z) - y), Math.abs(valleyH(x, z + 6) - y), Math.abs(valleyH(x - 6, z) - y), Math.abs(valleyH(x, z - 6) - y)) > 4.4) continue; houseTo(q, x, y, z, hash(i, 4) * 6, 6 + hash(i, 5) * 4, 5 + hash(i, 6) * 3, 8, WARM, i + 5000); if (i % 13 === 0) tower(q, x + 12, y, z, 5, 16, 16, WARM); if (i % 9 === 0) smoke.push([x, y + 11, z]); }
  add(q.build());
  // Pines: a dark frame near you, then whole hillsides
  const pg = new Geo(); pg.cyl(0, 0, 0, 0.05, 0.04, 0.2, 5, 0x3a2a20, { cap: false }); for (const [y, r, h] of [[0.12, 0.24, 0.4], [0.34, 0.19, 0.36], [0.56, 0.13, 0.44]]) pg.cyl(0, y, 0, r, 0.004, h, 6, 0x2c4336, { cap: false }); const trees = []; for (let i = 0; i < 5200 && trees.length < 2600; i++) { const a = hash(i, 11) * 6.283, d = 55 + Math.pow(hash(i, 12), 1.7) * 1250, x = 44 + Math.cos(a) * d, z = 33 + Math.sin(a) * d * 0.95, y = valleyH(x, z), m = noise3(x * 0.006, 2, z * 0.006); if (d < 150 || y > 190 || y < VAL.floor + 12 || m > 0.56) continue; trees.push([x, y - 1, z, 9 + hash(i, 13) * 12, hash(i, 14)]); } for (const [x, z, h] of [[6, 52, 15], [10, 59, 19], [1, 45, 12], [78, 55, 14], [84, 49, 19], [82, 42, 12], [4, 22, 17], [9, 14, 13], [16, 63, 12], [87, 30, 15], [74, 61, 12], [30, 5, 14], [60, 3, 17], [66, 5, 12]]) trees.push([x, -4, z, h, hash(x, z)]);
  const im = new THREE.InstancedMesh(pg.build(), mat, trees.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color(); trees.forEach((t, i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t[4] * 6); M.compose(new THREE.Vector3(t[0], t[1], t[2]), Q, new THREE.Vector3(t[3] * 0.85, t[3], t[3] * 0.85)); im.setMatrixAt(i, M); im.setColorAt(i, col.setRGB(0.75 + t[4] * 0.5, 0.8 + t[4] * 0.4, 0.8 + t[4] * 0.35)); }); im.frustumCulled = false; g.add(im);
  return { group: g, smoke: smoke.filter((p, i) => i % 2 === 0).slice(0, 26) };
}
// A few hundred birds' worth of movement for almost nothing.
export class Birds { constructor(scene, n, at, col = 0x1d2228) { this.n = n; this.at = at; const p = new Float32Array(n * 9); this.g = new THREE.BufferGeometry(); this.g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); this.m.frustumCulled = false; scene.add(this.m); } update(t) { const p = this.g.attributes.position; for (let i = 0; i < this.n; i++) { const f = Math.floor(i / 9), a = t * (0.05 + f * 0.011) + f * 2.1 + (i % 9) * 0.05, R = this.at[3] * (0.5 + hash(f, 1) * 0.6), x = this.at[0] + Math.cos(a) * R + hash(i, 2) * 20, z = this.at[2] + Math.sin(a) * R + hash(i, 3) * 20, y = this.at[1] + hash(i, 4) * 12 + f * 9 + Math.sin(a * 3) * 4, w = Math.sin(t * 7 + i) * 0.9, dx = -Math.sin(a), dz = Math.cos(a), s = 1.5; p.setXYZ(i * 3, x - dz * s, y + w, z + dx * s); p.setXYZ(i * 3 + 1, x + dx * 0.7, y, z + dz * 0.7); p.setXYZ(i * 3 + 2, x + dz * s, y + w, z - dx * s); } p.needsUpdate = true; } }

// --- The gorge, under the ice ------------------------------------------------------------
let cbuildGorge;
export function buildGorge(scene) { if (!cbuildGorge) cbuildGorge = makebuildGorge(); scene.add(cbuildGorge.group); return cbuildGorge; }
function makebuildGorge() {
  const g = new THREE.Group(), mat = solidMat({ frost: 0.5 }); mat.side = THREE.DoubleSide; mat.uniforms.uFogM = { value: 0.17 }; const im = iceMat(), ic = iceMat({ ceil: true }); for (const m of [im, ic]) { m.side = THREE.DoubleSide; m.uniforms.uFogM = { value: 0.17 }; } ic.uniforms.uBig = { value: 1 }; im.uniforms.uBig = { value: 1 };
  const s = new Geo(), w = (x, z) => (noise3(x * 0.02, 4, z * 0.02) - 0.5); const FL = -58;
  // Floor, with a river frozen in the middle of it
  const N = 40; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const P = (i, j) => { const x = 11 - (i / N) * 470, z = -190 + (j / N) * 500, rv = Math.abs(z - 66 - Math.sin(x * 0.014) * 52 + (x + 170) * 0.1), bank = smooth(16, 70, rv); return [x, FL + bank * 12 + w(x, z) * 16 * bank + smooth(120, 260, Math.abs(z - 60)) * 46 + smooth(-14, 10, x) * 40, z]; }; const p = [P(a, b + 1), P(a + 1, b + 1), P(a + 1, b), P(a, b)], lo = Math.min(...p.map((q) => q[1])); s.quad(...p, lo < FL + 1.5 ? mix(0x9fd6dc, 0x7fb9c4, hash(a, b)) : mix(0xb9cdd6, 0x7c8d98, hash(a, b, 2) * 0.8)); }
  const smoke = townTo(s, { x: -150, z: 34, y: FL + 8, rx: 74, rz: 66, h: 64, levels: 6, seed: 7, P: BURIED, face: 0.05, spire: 44, gap: 7.4 }).smoke; townTo(s, { x: -92, z: 152, y: FL + 22, rx: 56, rz: 44, h: 40, levels: 4, seed: 12, P: BURIED, face: -1.1, spire: 26, gap: 7.4 }); townTo(s, { x: -70, z: -78, y: FL + 22, rx: 50, rz: 44, h: 44, levels: 4, seed: 19, P: BURIED, face: 0.9, spire: 24, gap: 7.4 }); townTo(s, { x: -300, z: 120, y: FL + 14, rx: 80, rz: 60, h: 52, levels: 4, seed: 27, P: BURIED, face: -0.3, spire: 46, gap: 9 });
  arcade(s, -92, 46, -2, 66, FL - 6, -13, BURIED, { th: 7, span: 15 }); arcade(s, -118, 88, -96, 128, FL, FL + 34, BURIED, { th: 6, span: 13 }); arcade(s, -112, -16, -86, -52, FL, FL + 40, BURIED, { th: 6, span: 13 }); arcade(s, -206, 66, -262, 102, FL, FL + 36, BURIED, { th: 7, span: 16 });
  g.add(mesh(s.build(), mat));
  // Our own cliff, the far walls and the roof of the world
  const W = [], C = [], push = (A, a, b, c, d) => { for (const q of [a, b, c, a, c, d]) A.push(...q); }, n = 46, R = 300; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const P = (i, k) => { const a = (i / n) * 6.283, r = R * (0.86 + 0.2 * noise3(Math.cos(a) * 2 + 5, k * 0.5, Math.sin(a) * 2 + 5)) * (1 - k * k * 0.006); return [-160 + Math.cos(a) * r * 1.15, FL - 4 + k * 30, 55 + Math.sin(a) * r]; }; if (Math.cos((i + 0.5) / n * 6.283) > 0.5 && Math.abs(Math.sin((i + 0.5) / n * 6.283)) < 0.5 && false) continue; push(W, P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)); }
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) { const P = (a, b) => { const x = 11.5 - (a / 26) * 520, z = -280 + (b / 26) * 670, e = smooth(0, 60, 11.5 - x); return [x, lerp(30.8, 104, e) + (noise3(x * 0.016, 8, z * 0.016) - 0.5) * 46 * e, z]; }; push(C, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)); }
  for (const [A, m] of [[W, im], [C, ic]]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); q.computeVertexNormals(); g.add(mesh(q, m)); }
  // Shafts of daylight standing in the gulf
  const beams = []; for (const [x, z, r, a] of [[-120, 60, 9, 0.5], [-176, 20, 15, 0.6], [-84, 116, 6, 0.4], [-60, 10, 5, 0.35], [-240, 110, 18, 0.45]]) { const gl = glowMat(); gl.uniforms.uMode.value = 1; gl.uniforms.uA.value = a * 0.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 1.5, 160, 18, 1, true), gl); m.position.set(x, 26, z); m.rotation.z = 0.12; m.rotation.x = 0.08; m.renderOrder = 4; g.add(m); beams.push({ m: gl, a: a * 0.5 }); }
  return { group: g, beams, smoke: smoke.slice(0, 8) };
}
