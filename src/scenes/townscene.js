// Turns the town plan into something to look at: terrain, streets, houses part by part, the bridge, the glacier, the forest, the camp.
import * as THREE from 'three/webgpu';
import { vec4, positionWorld, output } from 'three/tsl';
import { Town, RIVER, ICE_Y, BRIDGE, GLACIER, PLAZAS } from './town.js';
import { STYLES } from './arch.js';
import { buildInterior, Mesher, SIDES as SD } from './interior.js';
import { surfaceMaterial, L, haze } from '../../engine/surfaces.js';
import { skyNode } from '../../engine/sky.js';
import { snowfall as dust } from '../../engine/snowfall.js';
import { fire } from '../../engine/fire.js';
import { Person } from '../../engine/figure.js';
import { Scatter } from '../../engine/scatter.js';
import { hash } from '../core/math.js';
// Plaster washes, faded by sun and sand: cream, ochre, rose, terracotta, bone, dun, lime white
const WASH = [[1.06, 1.0, 0.9], [1.12, 0.96, 0.76], [1.1, 0.9, 0.84], [1.06, 0.82, 0.7], [1.06, 1.03, 0.96], [0.96, 0.9, 0.82], [1.14, 1.12, 1.07]];
const SURF = { paving: 5, rock: 7, ice: 10, snow: 6 };
// a plain mesh in the kit's own vertex format, so the one painted material can draw it
export function painted(P, Nn, UV, layer, ao, idx, tint = [1, 1, 1, 0.5]) {
  const n = P.length / 3, N = new Int8Array(n * 4), A = new Uint8Array(n * 4), T = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { N[i * 4] = Math.round(Nn[i * 3] * 127); N[i * 4 + 1] = Math.round(Nn[i * 3 + 1] * 127); N[i * 4 + 2] = Math.round(Nn[i * 3 + 2] * 127); A[i * 4] = typeof layer === 'number' ? layer : layer[i]; A[i * 4 + 1] = Math.round((ao[i] ?? 1) * 255); A[i * 4 + 3] = 128; T.set(tint, i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(UV), 2)); g.setAttribute('surf', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(T, 4)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
}
function terrainMesh(t, mat) {
  const X = t.X, Z = t.Z, NX = X.length, NZ = Z.length, h = t.hg, P = new Float32Array(NX * NZ * 3), N = new Float32Array(NX * NZ * 3), UV = new Float32Array(NX * NZ * 2), idx = new Uint32Array((NX - 1) * (NZ - 1) * 6);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const v = j * NX + i, a = Math.max(0, i - 1), b = Math.min(NX - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(NZ - 1, j + 1), gx = (h[j * NX + b] - h[j * NX + a]) / (X[b] - X[a]), gz = (h[d * NX + i] - h[c * NX + i]) / (Z[d] - Z[c]), l = Math.hypot(gx, 1, gz); P.set([X[i], h[v], Z[j]], v * 3); N.set([-gx / l, 1 / l, -gz / l], v * 3); UV.set([X[i] / 8, Z[j] / 8], v * 2); }
  let k = 0; for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX + 1, d = a + NX; idx.set([a, d, c, a, c, b], k); k += 6; }
  const m = new THREE.Mesh(painted(P, N, UV, SURF.rock, [], idx), mat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}
function ribbon(t, mat, pts, hw, layer, lift = 0.07, cols = 5, uvS = 3.4, flat = null) { // a strip that lies on the ground
  const P = [], N = [], UV = [], idx = []; let along = 0;
  pts.forEach((p, i) => { if (i) along += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); for (let c = 0; c < cols; c++) { const o = (c / (cols - 1) * 2 - 1) * hw, x = p.x - p.tz * o, z = p.z + p.tx * o; P.push(x, flat ?? t.terrain(x, z) + lift, z); N.push(0, 1, 0); UV.push(o / uvS, along / uvS); } });
  for (let i = 0; i < pts.length - 1; i++) for (let c = 0; c < cols - 1; c++) { const a = i * cols + c, b = a + 1, d = a + cols, e = d + 1; idx.push(a, b, e, a, e, d); }
  const m = new THREE.Mesh(painted(P, N, UV, layer, [], idx), mat); m.receiveShadow = true; return m;
}
function disc(t, mat, x0, z0, r, layer) {
  const P = [x0, t.terrain(x0, z0) + 0.08, z0], N = [0, 1, 0], UV = [x0 / 3.4, z0 / 3.4], idx = [], ring = 28, rings = Math.ceil(r / 2.5);
  for (let k = 1; k <= rings; k++) for (let i = 0; i < ring; i++) { const a = (i / ring) * Math.PI * 2, rr = (r * k) / rings * (1 + 0.06 * Math.sin(a * 5 + x0)), x = x0 + Math.cos(a) * rr, z = z0 + Math.sin(a) * rr; P.push(x, t.terrain(x, z) + 0.08, z); N.push(0, 1, 0); UV.push(x / 3.4, z / 3.4); }
  for (let i = 0; i < ring; i++) idx.push(0, 1 + ((i + 1) % ring), 1 + i);
  for (let k = 1; k < rings; k++) for (let i = 0; i < ring; i++) { const a = 1 + (k - 1) * ring + i, b = 1 + (k - 1) * ring + ((i + 1) % ring), c = b + ring, d = a + ring; idx.push(a, b, c, a, c, d); }
  const m = new THREE.Mesh(painted(P, N, UV, layer, [], idx), mat); m.receiveShadow = true; return m;
}
// ---- sand against a wall: a strip of mesh laid on the terrain, deepest against the wall, feathered to nothing ----
function skirt(M, town, h, sd, amt, seed) {
  const [nx, nz, , , tx, tz] = SD[sd], W0 = 4 * h.b, D0 = 4 * h.deep, L = sd % 2 ? D0 : W0, half = (nx ? W0 : D0) / 2 + 0.02, reach = 0.9 + 1.5 * amt, nu = Math.max(4, Math.round(L / 0.5)), nv = 5, base = M.P.length / 3, keep = [];
  const doors = (h.bays[sd] || []).map((k, i) => (['door', 'arc', 'shop'].includes(k) || (sd === 0 && i === h.portal) ? -L / 2 + 4 * (i + 0.5) : null)).filter((u) => u !== null);
  for (let i = 0; i <= nu; i++) { const u = -L / 2 + (L * i) / nu, edge = Math.min(1, (L / 2 - Math.abs(u)) / 0.8), gap = doors.reduce((g, du) => Math.min(g, Math.max(0, (Math.abs(u - du) - 1.1) / 0.9)), 1), lump = 0.55 + 0.45 * Math.sin(u * 1.3 + seed) * Math.sin(u * 0.47 + seed * 0.3) + 0.25 * Math.sin(u * 3.1 + seed * 2), peak = amt * Math.max(0, lump) * Math.min(edge, gap) * (0.5 + 0.5 * Math.min(1, edge * 2));
    for (let j = 0; j <= nv; j++) { const e = (reach * j) / nv, lx = nx * (half + e) + tx * u, lz = nz * (half + e) + tz * u, [x, z] = town.world(h, lx, lz), g = town.terrain(x, z), hgt = peak * Math.pow(1 - j / nv, 1.7) * town.doorClear(x, z), y = g + hgt - (j === nv ? 0.04 : 0) + 0.015; M.P.push(x, y, z); M.U.push(u / 5, e / 5); M.L.push(6); M.A.push(0.75 + 0.25 * (j / nv)); keep.push(hgt); }
  }
  // normals from the grid itself, so the light lies on it the way it lies on the dunes
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const at = (a, b) => base + Math.max(0, Math.min(nu, a)) * (nv + 1) + Math.max(0, Math.min(nv, b)), p = (q) => [M.P[q * 3], M.P[q * 3 + 1], M.P[q * 3 + 2]], a = p(at(i + 1, j)), b = p(at(i - 1, j)), c = p(at(i, j + 1)), d = p(at(i, j - 1)), du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]; if (n[1] < 0) n = n.map((v) => -v); const l = Math.hypot(...n) || 1; M.N.push(n[0] / l, n[1] / l, n[2] / l); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b2 = a + nv + 1; if (keep[i * (nv + 1) + j] < 0.02 && keep[(i + 1) * (nv + 1) + j] < 0.02) continue; const tri = [[a, b2, a + 1], [a + 1, b2, b2 + 1]]; for (const t of tri) { const [p0, p1, p2] = t.map((q) => [M.P[q * 3], M.P[q * 3 + 1], M.P[q * 3 + 2]]), cy = (p1[0] - p0[0]) * (p2[2] - p0[2]) - (p1[2] - p0[2]) * (p2[0] - p0[0]); M.I.push(...(cy < 0 ? t : [t[0], t[2], t[1]])); } }
}
// ---- one house, wall by wall --------------------------------------------------------------------
const PICK = (a, h) => a[Math.floor(h * a.length) % a.length];
function compose(S, h, k) {
  const W0 = 4 * h.b, D0 = 4 * h.deep, ws = WASH[h.wash ?? Math.floor(h.tint * 7) % 7], dull = 0.84, tint = [ws[0] * dull + 0.16 * 0.95, ws[1] * dull + 0.16 * 0.95, ws[2] * dull + 0.16 * 0.95, h.tint], rich = h.ward === 'hill' || h.ward === 'quay', jet = h.jet || 0, shell = S.shellAt(h.x, h.z), lining = h.lining || 'plaster';
  const r = (i) => hash(h.x * 1.7 + i, h.z * 2.3 - i, k); let roofH = 0, top = h.y;
  const grp = h.ruin ? -1 : S.cluster(h.x, h.y + 6, h.z, h.R + 8), opt = { grp };
  const put = (n, lx, ly, lz, yl, sc = 1) => S.add(n, h.x + lx * h.c + lz * h.s, ly, h.z - lx * h.s + lz * h.c, h.yaw + yl, sc, tint, opt);
  const sides = [[0, 1, W0, 0], [1, 0, D0, Math.PI / 2], [0, -1, W0, Math.PI], [-1, 0, D0, -Math.PI / 2]]; // normal (local x,z), length, yaw
  const row = (side, n, y, o, scY = 1, skip = 0, scZ = 1) => { const [nx, nz, Ls, yl] = sides[side], cnt = Math.round(Ls / 4), nm0 = typeof n === 'function' ? n(0, 1) : n, sx = (Ls + 2 * (o + (/^u_(timber|twin|oriel)/.test(nm0 || '') ? jet : 0))) / Ls, inner = typeof n !== 'string' || /^[gu]_/.test(n), tx = Math.cos(yl), tz = -Math.sin(yl), half = (nx ? W0 : D0) / 2 + o;
    for (let i = 0; i < cnt; i++) { if (skip && r(side * 31 + i * 7 + y) < skip) continue; const a = (-Ls / 2 + 4 * (i + 0.5)) * sx, nm = typeof n === 'function' ? n(i, cnt) : n; if (!nm) continue; put(nm, nx * half + tx * a, y, nz * half + tz * a, yl, [sx, scY, scZ]); if (/^[gu]_/.test(nm)) walls.push([side, y, half + (/^u_(timber|twin|oriel)/.test(nm) ? jet : 0), (Ls / 2) * sx, y === h.y ? 4.2 : 3.2]); } };
  const walls = [];
  // ground floor and its footing
  const gm = h.gm || { door: 'g_open', closed: 'g_plaindoor', closedSide: 'g_plain', win: ['g_window', 'g_window2'], solid: 'g_plain', arc: 'g_arcade', niche: 'g_niche', shop: 'g_shopshut' }, bay = (sd) => (i) => { const kd = h.bays[sd][i], q = r(10 + sd * 7 + i); const one = (v) => (Array.isArray(v) ? v[Math.floor(q * v.length)] : v); return one(kd === 'door' ? gm.door : kd === 'closed' ? (sd === 0 ? gm.closed : gm.closedSide) : kd === 'arc' ? gm.arc : kd === 'niche' ? gm.niche : kd === 'shop' ? gm.shop : kd === 'win' ? (h.enter || rich || gm.always ? gm.win : gm.solid) : gm.solid); };
  for (let sd = 0; sd < 4; sd++) { row(sd, h.gb ? (i) => h.gb(sd, i) : bay(sd), h.y, 0); row(sd, 'footing', h.y, 0); }
  if (!h.gb) for (const [qx, qz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put('quoin', (qx * W0) / 2, h.y, (qz * D0) / 2, 0);
  // the floors above, stepping out if they are timber
  let y = h.y + 4.2, o = 0; const U = h.U;
  for (let f = 1; f <= h.up; f++) { const last = f === h.up && h.ruin, gone = Math.floor(r(90 + f) * 4), stepF = h.step && f === h.up;
    for (let sd = 0; sd < 4; sd++) { if (last && (sd === gone || sd === (gone + 1) % 4)) continue;
      if (stepF && sd === 0) { for (let i = 0; i < h.b; i++) put(h.ub(0, i, f), -W0 / 2 + 4 * (i + 0.5), y, D0 / 2 - 4, 0); continue; } // the top floor stands back from the street, behind a terrace
      const front = (i, cnt) => (sd === 1 ? i === 0 : sd === 3 ? i === cnt - 1 : false);
      row(sd, h.ub ? (i, cnt) => (stepF && front(i, cnt) ? null : h.ub(sd, i, f)) : sd === 0 ? (i) => (f === 1 && i === h.oriel ? 'u_oriel' : U[0]) : U[1], y, o, 1, 0); }
    o += jet; y += 3.2; }
  top = y;
  // the corners: thick piers the full height of the house
  if (h.gb && !h.ruin) { const w = STYLES[h.style]?.w ?? '', sc = (top - h.y + 1.5) / 4.8; for (const [qx, qz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put('scorner' + w, (qx * W0) / 2, h.y, (qz * D0) / 2, 0, [1, h.step && qz > 0 ? sc - 3.2 / 4.8 : sc, 1]); if (h.step) for (const qx of [-1, 1]) put('scorner' + w, (qx * W0) / 2, h.y, D0 / 2 - 4, 0, [0.8, sc, 0.8]); }
  if (h.ruin) { put('snowroof', 0, h.y - 0.3, 0, 0, [W0 / 4, 1.1 + 0.4 * r(8), D0 / 4]); const [hx, hz] = S.town.world(h, 0, D0 / 2 + 1.2); put('heap', 0, S.town.terrain(hx, hz) - 0.1, D0 / 2 + 1.2, r(7) * 6, 1.1); }
  else if (h.roofForm === 'flat') { // a flat roof behind a parapet
    if (h.step) { const y1 = y - 3.2; for (let i = 0; i < h.b; i++) put(h.par, -W0 / 2 + 4 * (i + 0.5), y, D0 / 2 - 4, 0); for (const sd of [1, 2, 3]) row(sd, (i, cnt) => (sd === 1 ? (i === 0 ? null : h.par) : sd === 3 ? (i === cnt - 1 ? null : h.par) : h.par), y, 0);
      row(0, h.par, y1, 0); for (const sd of [1, 3]) row(sd, (i, cnt) => ((sd === 1 ? i === 0 : i === cnt - 1) ? h.par : null), y1, 0); }
    else for (let sd = 0; sd < 4; sd++) row(sd, h.par || 'r_flat', y, 0);
    roofH = 1.4; if (!h.hatch) S.flats.push(h);
    if (h.canopy && !h.hatch) { const q = h.canopy; S.add(q.n, h.x + q.lx * h.c + q.lz * h.s, (q.y ?? y) + 0.32, h.z - q.lx * h.s + q.lz * h.c, h.yaw + (q.n === 'canopy2' ? r(81) : 0), q.s, [1, 1, 1, h.tint]); }
    if (h.chimney) put('chimney', W0 * 0.25, y - 0.2, -D0 * 0.25, 0);
  } else { // the roof
    const g = h.gable, Fs = W0 + 2 * o, Ds = D0 + 2 * o, half = (g ? Fs : Ds) / 2, sz = half / 4, sy = sz * (h.ward === 'quay' ? 0.9 : 1.08), mat = h.slate ? '_s' : '', E = (i, cnt) => (h.broken && r(40 + i) < 0.55 ? 'r_broken' + mat : !h.broken && i === Math.floor(cnt / 2) && r(41) < 0.35 ? 'r_dormer' + mat : 'r_eave' + mat);
    roofH = 4.9 * sy;
    if (!g) { row(0, E, y, o, sy, 0, sz); row(2, E, y, o, sy, 0, sz); for (const sd of [1, 3]) { const [nx, , , yl] = sides[sd]; put(h.crow ? 'r_crow' : 'r_end', nx * (W0 / 2 + o), y, 0, yl, h.crow ? [Ds / 8, (4.9 * sy) / 7.2, 1] : [Ds / 8, sy, 1]); } }
    else { row(1, E, y, o, sy, 0, sz); row(3, E, y, o, sy, 0, sz); for (const sd of [0, 2]) { const [, nz, , yl] = sides[sd]; put(h.crow ? 'r_crow' : 'r_end', 0, y, nz * (D0 / 2 + o), yl, h.crow ? [Fs / 8, (4.9 * sy) / 7.2, 1] : [Fs / 8, sy, 1]); } }
    if (h.broken) put('snowroof', 0, y - 1.2, 0, 0, [W0 / 4.4, 1.2, D0 / 4.4]);
    if (h.chimney) put('chimney', (g ? 0 : W0 * 0.22) * (r(8) < 0.5 ? -1 : 1), y + roofH * 0.9 - 0.7, g ? D0 * 0.2 : 0, 0);
    if (h.banner) put('banner', 0, h.y + 4.2 + 3.2 * Math.max(0, h.up - 1) + 1.4, D0 / 2 + o + 0.05, 0);
  }
  // what the sand did to it
  // sand banked against the walls, laid on the ground itself so it never floats or sinks; clear of every doorway
  const dr = h.drift; if (dr && !h.enter || dr > 1.5) for (let sd = 0; sd < 4; sd++) if (sd === 0 || r(60 + sd) < (dr > 1.5 ? 0.8 : 0.35)) skirt(S.shellAt(h.x, h.z), S.town, h, sd, Math.min(1.6, (dr || 0.8) * (sd === 0 ? 0.55 : 0.75)), k * 7 + sd);
  // the inside of the shell: walls facing in, a floor at each storey, a ceiling under the roof, and under a broken roof the underside of what's left
  if (!h.enter) { const c = h.c, sn = h.s, Wm = (lx, lz) => [h.x + lx * c + lz * sn, h.z - lx * sn + lz * c], b0 = shell.P.length / 3;
    const yTopF = h.y + 4.2 + 3.2 * (h.up - 1); if (h.step) { for (let k2 = walls.length - 1; k2 >= 0; k2--) if (Math.abs(walls[k2][1] - yTopF) < 0.01) walls.splice(k2, 1); const a = W0 / 2 - 0.06, f0 = D0 / 2 - 4 - 0.06; shell.box(-a, yTopF - 0.02, f0 - 0.04, a, yTopF + 3.2, f0, lining, 'zYy'); shell.box(-a, yTopF - 0.02, -D0 / 2 + 0.06, a, yTopF + 3.2, -D0 / 2 + 0.1, lining, 'ZYy'); for (const sx of [-1, 1]) shell.box(sx > 0 ? a - 0.04 : -a, yTopF - 0.02, -D0 / 2 + 0.06, sx > 0 ? a : -a + 0.04, yTopF + 3.2, f0, lining, sx > 0 ? 'xYy' : 'XYy'); }
    for (const [sd, wy, half, len, H] of walls) { const [nx, nz] = sides[sd], tx = Math.cos(sides[sd][3]), tz = -Math.sin(sides[sd][3]), d = half - 0.06; if (nz) shell.box(-len, wy - 0.02, nz * d - (nz > 0 ? 0.04 : 0), len, wy + H, nz * d + (nz > 0 ? 0 : 0.04), lining, nz > 0 ? 'zYy' : 'ZYy'); else shell.box(nx * d - (nx > 0 ? 0.04 : 0), wy - 0.02, -len, nx * d + (nx > 0 ? 0 : 0.04), wy + H, len, lining, nx > 0 ? 'xYy' : 'XYy'); void tx; void tz; }
    const lev = [h.y + 0.05]; for (let f = 1; f <= h.up; f++) lev.push(h.y + 4.2 + 3.2 * (f - 1)); if (!h.ruin) lev.push(y);
    lev.forEach((ly, i) => { const o2 = i === 0 ? 0 : jet * Math.min(i, h.up), a = W0 / 2 + o2 - 0.1, b2 = D0 / 2 + o2 - 0.1, top = i === lev.length - 1 && !h.ruin; if (top && h.step) shell.box(-a, ly - 0.25, -b2, a, ly, D0 / 2 - 4.1, 'timber', 'Y'); else if (top && h.broken) shell.slab(-a, a, -b2, b2, ly - 0.25, ly, [{ x0: -W0 * 0.2, x1: W0 * 0.3, z0: -0.5, z1: D0 / 2 - 1 }], 'timber'); else shell.box(-a, ly - 0.25, -b2, a, ly, b2, i === 0 ? 'paving' : 'timber', 'Y'); });
    if (h.broken && !h.ruin && h.roofForm !== 'flat') { const g = h.gable, Fs = W0 + 2 * o, Ds = D0 + 2 * o, half = (g ? Fs : Ds) / 2, rise = roofH - 0.2, w2 = (g ? Ds : Fs) / 2; // two sloping undersides, facing down
      const q = (p) => { const bb = shell.P.length / 3; for (const v of p) shell.P.push(...v); const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...nn); for (let k2 = 0; k2 < p.length; k2++) { shell.N.push(nn[0] / l, nn[1] / l, nn[2] / l); shell.U.push(p[k2][0] / 2.2, p[k2][2] / 2.2); shell.L.push(3); shell.A.push(0.4); } if (p.length === 4) shell.I.push(bb, bb + 1, bb + 2, bb, bb + 2, bb + 3); else shell.I.push(bb, bb + 1, bb + 2); };
      const i0 = shell.I.length; for (const sg of [-1, 1]) { if (g) q([[sg * half, y, -w2], [0, y + rise, -w2], [0, y + rise, w2], [sg * half, y, w2]].map(([lx, yy, lz]) => [lx, yy, lz])); else q([[-w2, y, sg * half], [-w2, y + rise, 0], [w2, y + rise, 0], [w2, y, sg * half]]); }
      for (const sg of [-1, 1]) { if (g) q([[-half, y, sg * w2], [half, y, sg * w2], [0, y + rise, sg * w2]]); else q([[sg * w2, y, -half], [sg * w2, y, half], [sg * w2, y + rise, 0]]); }
      // seen only from inside through the hole: draw them both ways rather than fuss over which way each faces
      const i1 = shell.I.length; for (let k2 = i0; k2 < i1; k2 += 3) shell.I.push(shell.I[k2], shell.I[k2 + 2], shell.I[k2 + 1]); }
    for (let i = b0; i < shell.P.length / 3; i++) { const lx = shell.P[i * 3], lz = shell.P[i * 3 + 2], ax = shell.N[i * 3], az = shell.N[i * 3 + 2], [wx, wz] = Wm(lx, lz); shell.P[i * 3] = wx; shell.P[i * 3 + 2] = wz; shell.N[i * 3] = ax * c + az * sn; shell.N[i * 3 + 2] = -ax * sn + az * c; shell.A[i] = Math.min(shell.A[i], 0.42); }
  }
  if (h.enter && h.broken && !h.ruin) { /* the interior's own ceiling has the hole and the snow */ }
  // and how it looks from a long way off
  if (h.enter) interior(S, h, k, tint);
  if (grp >= 0) { const Ht = top - h.y + roofH, w = STYLES[h.style]?.w ?? '', PX = w === '_a' ? (h.up >= 3 ? ['fhouse4', 5, 7, 14.7] : ['fhouse1', 8, 7.5, 8.3]) : w === '_m' ? ['fhouse2', 7, 12, 11.5] : h.up >= 2 ? ['fhouse0', 6.5, 8, 11.5] : ['fhouse3', 6, 7, 8.3]; S.add(PX[0], h.x, h.y, h.z, h.yaw, [W0 / PX[1], Ht / PX[3], D0 / PX[2]], tint, { proxyOf: grp, far: 1 }); }
}
// ---- inside: walls, floors, stairs from the plan, and what was left in the rooms ----
const SPLIT = { pew: [0.85, 1, 1] };
function interior(S, h, k, tint) {
  const P = h.plan, M = buildInterior(h, P), n = M.P.length / 3, Pw = new Float32Array(n * 3), Nw = new Float32Array(n * 3), c = h.c, s = h.s;
  for (let i = 0; i < n; i++) { const x = M.P[i * 3], y = M.P[i * 3 + 1], z = M.P[i * 3 + 2], nx = M.N[i * 3], nz = M.N[i * 3 + 2]; Pw[i * 3] = h.x + x * c + z * s; Pw[i * 3 + 1] = y; Pw[i * 3 + 2] = h.z - x * s + z * c; Nw[i * 3] = nx * c + nz * s; Nw[i * 3 + 1] = M.N[i * 3 + 1]; Nw[i * 3 + 2] = -nx * s + nz * c; }
  const wash = [0.62 + tint[0] * 0.3, 0.6 + tint[1] * 0.3, 0.58 + tint[2] * 0.3, 2.0 + h.tint * 0.5], mesh = new THREE.Mesh(painted(Pw, Nw, M.U, M.L, M.A, M.I, wash), S.mat); mesh.castShadow = true; mesh.receiveShadow = true;
  const g = S.cluster(h.x, h.y + 4, h.z, h.R + 1, 46, mesh); S.interiors = (S.interiors || []); S.interiors.push(mesh); S.group.add(mesh);
  const dark = [0.78, 0.74, 0.7, 2.5], add = (nm, lx, ly, lz, yaw, sc = 1, o = {}) => S.add(nm, h.x + lx * c + lz * s, ly, h.z - lx * s + lz * c, h.yaw + yaw, sc, dark, { grp: g, ...o });
  for (const it of P.items) { const fl = P.floors[it.f], sc = it.s ?? SPLIT[it.n] ?? 1, nm = it.n === 'firepit' ? 'firepit' : it.n;
    if (it.hang) add('wheel', it.x, fl.y + fl.H - 1.15, it.z, 0, 1);
    else if (it.tip) add(nm, it.x, fl.y + (nm === 'stool' ? 0.22 : 0.3), it.z, it.yaw, sc, { rz: nm === 'table' ? 0 : 1.45, rx: nm === 'table' ? 0.0 : 0 });
    else add(nm, it.x, fl.y, it.z, it.yaw, sc); }
  if (P.tale === 'barricade') { const d = P.floors[0].wall[0].find((w) => w[4] === 'door'); if (d) { const R0 = P.floors[0].R, x = Math.max(d[0], d[1]) + 1.15 < R0.x1 - 0.6 ? Math.max(d[0], d[1]) + 1.15 : Math.min(d[0], d[1]) - 1.15; add('crates', x, h.y, R0.z1 - 1.0, 0.2, [0.6, 0.8, 0.6]); } } // shoved aside: somebody got in
  if (P.tale === 'snow' || h.broken) { const top = P.floors[P.floors.length - 1]; add('drift0', -4 * h.b * 0.05 + 1, top.y, (4 * h.deep) * 0.12, 0.6, [1.2, 1.1, 1.0]); }
}
// ---- steps up to the doors that stand above the street ----
function stoops(town, mat) {
  const M = new Mesher(null), P = [], N = [], U = [], Ly = [], A = [], I = [];
  for (const zn of town.zoneList) { const h = zn.h, W0 = 4 * h.b, D0 = 4 * h.deep; for (const q of h.stoops) {
    const [nx, nz, , , tx, tz] = SD[q.sd], half = (nx ? W0 : D0) / 2, n = Math.ceil(q.drop / 0.19), rise = q.drop / n, L = town.stoopLen(q.drop), b0 = M.P.length / 3;
    for (let k = 0; k <= n; k++) { const n0 = k === 0 ? 0 : 0.45 + (k - 1) * 0.3, top = h.y - rise * k + 0.02, lo = top - Math.max(0.6, q.drop - rise * k + 0.6), u0 = q.u - q.w - 0.2, u1 = q.u + q.w + 0.2, a0 = half + n0, a1 = half + L; if (a1 - a0 < 0.05) continue;
      if (nz) M.box(Math.min(tx * u0, tx * u1), lo, Math.min(nz * a0, nz * a1), Math.max(tx * u0, tx * u1), top, Math.max(nz * a0, nz * a1), 'ashlar'); else M.box(Math.min(nx * a0, nx * a1), lo, Math.min(tz * u0, tz * u1), Math.max(nx * a0, nx * a1), top, Math.max(tz * u0, tz * u1), 'ashlar'); }
    for (let i = b0; i < M.P.length / 3; i++) { const x = M.P[i * 3], z = M.P[i * 3 + 2], ax = M.N[i * 3], az = M.N[i * 3 + 2]; M.P[i * 3] = h.x + x * h.c + z * h.s; M.P[i * 3 + 2] = h.z - x * h.s + z * h.c; M.N[i * 3] = ax * h.c + az * h.s; M.N[i * 3 + 2] = -ax * h.s + az * h.c; } } }
  if (!M.I.length) return new THREE.Group(); const m = new THREE.Mesh(painted(M.P, M.N, M.U, M.L, M.A, M.I), mat); m.castShadow = true; m.receiveShadow = true; return m;
}
// ---- ladders up the tall buildings, planks between the roofs ----
function highways(town, mat) {
  const M = new Mesher(null), put = (b0, fx) => { for (let i = b0; i < M.P.length / 3; i++) fx(i); };
  for (const q of town.ladders) { const h = q.h, [nx, nz, , , tx, tz] = SD[q.s], half = (nx ? 4 * h.b : 4 * h.deep) / 2 + h.jet * h.up + 0.14, H = h.top + 0.5 - h.y, b0 = M.P.length / 3;
    for (const e of [-0.28, 0.28]) M.box(e - 0.045, 0, -0.05, e + 0.045, H, 0.05, 'timber'); for (let y = 0.3; y < H - 0.1; y += 0.32) M.box(-0.28, y, -0.025, 0.28, y + 0.05, 0.025, 'timber');
    const c = h.c, sn = h.s; put(b0, (i) => { const lx0 = M.P[i * 3], y = M.P[i * 3 + 1], lz0 = M.P[i * 3 + 2], ax = M.N[i * 3], az = M.N[i * 3 + 2]; const lx = nx * (half + lz0) + tx * (q.u + lx0), lz = nz * (half + lz0) + tz * (q.u + lx0); M.P[i * 3] = h.x + lx * c + lz * sn; M.P[i * 3 + 1] = h.y + y; M.P[i * 3 + 2] = h.z - lx * sn + lz * c; const n1x = nx * az + tx * ax, n1z = nz * az + tz * ax; M.N[i * 3] = n1x * c + n1z * sn; M.N[i * 3 + 2] = -n1x * sn + n1z * c; }); }
  for (const p of town.planks) { const L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), yaw = Math.atan2(p.x1 - p.x0, p.z1 - p.z0), c = Math.cos(yaw), sn = Math.sin(yaw), b0 = M.P.length / 3;
    for (const e of [-0.2, 0, 0.2]) M.box(e - 0.095, -0.07, -0.2, e + 0.095, 0, L + 0.2, 'timber'); M.box(-0.3, -0.16, L * 0.5 - 0.06, 0.3, -0.07, L * 0.5 + 0.06, 'timber');
    put(b0, (i) => { const x = M.P[i * 3], y = M.P[i * 3 + 1], z = M.P[i * 3 + 2], ax = M.N[i * 3], az = M.N[i * 3 + 2]; M.P[i * 3] = p.x0 + x * c + z * sn; M.P[i * 3 + 1] = p.y0 + y + 0.04 + ((p.y1 - p.y0) * Math.max(0, Math.min(L, z))) / L; M.P[i * 3 + 2] = p.z0 - x * sn + z * c; M.N[i * 3] = ax * c + az * sn; M.N[i * 3 + 2] = -ax * sn + az * c; }); }
  if (!M.I.length) return new THREE.Group(); const m = new THREE.Mesh(painted(M.P, M.N, M.U, M.L, M.A, M.I), mat); m.castShadow = m.receiveShadow = true; return m;
}
// ---- locked doors and the keys that open them ----
function locks(town, mat) {
  const L = town.locks, root = new THREE.Group(), mesh = (M) => { const m = new THREE.Mesh(painted(M.P, M.N, M.U, M.L, M.A, M.I), mat); m.castShadow = m.receiveShadow = true; return m; };
  for (const d of L.doors) { const M = new Mesher(null), W = 2 * d.w, [, H, R] = d.shape, n = Math.max(5, Math.round(W / 0.2)); // planks cut to the arch
    for (let i = 0; i < n; i++) M.box((W * i) / n + 0.01, 0.02, -0.07, (W * (i + 1)) / n - 0.01, H + Math.sqrt(Math.max(0, R * R - ((W * (i + 0.5)) / n - d.w) ** 2)) - 0.02, 0.05, 'timber');
    for (const y of [0.45, H - 0.55]) M.box(0.04, y, 0.05, W - 0.04, y + 0.12, 0.09, 'bronze'); M.box(W - 0.32, 1.05, 0.05, W - 0.18, 1.3, 0.12, 'bronze');
    const g = new THREE.Group(), c = Math.cos(d.yaw), s = Math.sin(d.yaw); g.position.set(d.x - c * d.w, d.y, d.z + s * d.w); g.rotation.y = d.yaw; g.add(mesh(M)); d.g = g; d.base = d.yaw; d.swing = 0; root.add(g); }
  for (const k of L.keys) { const M = new Mesher(null); M.box(-0.045, -0.006, -0.012, 0.045, 0.006, 0.012, 'bronze'); M.box(-0.045, -0.006, 0.05, 0.045, 0.006, 0.075, 'bronze'); M.box(-0.045, -0.006, 0.012, -0.03, 0.006, 0.05, 'bronze'); M.box(0.03, -0.006, 0.012, 0.045, 0.006, 0.05, 'bronze'); M.box(-0.009, -0.006, -0.2, 0.009, 0.006, -0.012, 'bronze'); M.box(-0.009, -0.006, -0.2, 0.05, 0.006, -0.17, 'bronze'); M.box(-0.009, -0.006, -0.14, 0.04, 0.006, -0.115, 'bronze');
    const g = new THREE.Group(); g.position.set(k.x, k.y + 0.01, k.z); g.rotation.y = k.yaw; g.scale.setScalar(1.6); g.add(mesh(M)); k.g = g; root.add(g); }
  return root;
}
// ---- the whole valley ----------------------------------------------------------------------------
export function buildValley(st, kit, tex, vol, { phone = false } = {}) {
  const t0 = performance.now(), town = new Town(5), mat = surfaceMaterial(tex, vol, { rich: st.tier.rich }), S = new Scatter(kit, mat, { near: 34, keep: 60, groupNear: phone ? 95 : 130 });
  S.town = town; S.shells = new Map(); S.shellAt = (x, z) => { const k = Math.floor(x / 48) + ',' + Math.floor(z / 48); if (!S.shells.has(k)) S.shells.set(k, new Mesher(null)); return S.shells.get(k); }; S.flats = []; town.houses.forEach((h, k) => compose(S, h, k));
  // landmarks
  const c = town.cathedral, P0 = PLAZAS[0]; S.add('temple', c.x + Math.sin(c.yaw) * 18.5 * c.s, P0.y, c.z + Math.cos(c.yaw) * 18.5 * c.s, c.yaw, c.s);
  for (const w of town.walls) S.add('terrace', w.x, w.y - 11.4, w.z, w.yaw, [1.04, 1, 1]);
  for (const tw of town.towers) S.add(tw.n, tw.x, town.ground(tw.x, tw.z) - 0.5, tw.z, hash(tw.x, tw.z) * 6, tw.s);
  for (const q of town.rotundas) S.add(q.n, q.x, q.y - 0.3, q.z, hash(q.x, q.z) * 6, 1);
  const B = BRIDGE; B.spans.forEach((x, i) => { if (i !== B.broken) S.add('span', x, B.deck - 8.6, B.z, 0); }); for (const x of [B.x - 21, B.x - 7, B.x + 7, B.x + 21]) S.add('bridgepier', x, ICE_Y - 1.5, B.z, 0, [1, 1, 1]);
  S.add('span', B.x + 1.5, ICE_Y - 7.6, B.z + 1.5, 0.18, 1, null, { rz: 0.34 }); S.add('heap', B.x - 3, ICE_Y - 0.6, B.z - 2, 1, 3); S.add('heap', B.x + 3.5, ICE_Y - 0.6, B.z + 3, 2.4, 2.4);
  { const [sx, sz] = GLACIER.snout, [hx, hz] = GLACIER.head, L2 = Math.hypot(hx - sx, hz - sz), dx = (sx - hx) / L2, dz = (sz - hz) / L2; S.add('glacier', (sx + hx) / 2, 61, (sz + hz) / 2, Math.atan2(-dz, dx), [L2 / 90, 1.05, 2.75], null, { rz: -0.37, far: 1 }); for (let i = 0; i < 9; i++) { const a = hash(i, 3) * 6.28, d = 10 + hash(i, 4) * 22, px = sx + Math.cos(a) * d, pz = sz + Math.sin(a) * d; if (town.doorClear(px, pz) >= 0 && town.doorSpots.some((q) => Math.hypot(q.x - px, q.z - pz) < 6)) continue; S.add('icecol' + (i % 3), sx + Math.cos(a) * d, town.ground(sx + Math.cos(a) * d, sz + Math.sin(a) * d) - 2, sz + Math.sin(a) * d, a * 3, [2.2, 0.6 + hash(i, 5), 2.2]); } }
  for (const p of town.props) S.add(p.n, p.x, p.y, p.z, p.yaw, p.s);
  for (const tr of town.trees) S.add(tr.n, tr.x, tr.y, tr.z, tr.yaw, tr.s, null, { far: Math.hypot(tr.x - 20, tr.z) > 360 ? 1 : 0 });
  for (const q of town.bushes) S.add(q.n, q.x, q.y, q.z, q.yaw, q.s, null, { far: Math.hypot(q.x - 20, q.z) > 300 ? 1 : 0 });
  const root = new THREE.Group(); root.add(S.build()); root.add(stoops(town, mat)); root.add(locks(town, mat)); root.add(highways(town, mat));
  // the flat roofs of the battlemented towers, and the inside skin of every building you can't go into
  for (const h of S.flats) { const M = S.shellAt(h.x, h.z), b0 = M.P.length / 3, a = 2 * h.b, d = 2 * h.deep; if (h.step) { M.box(-a + 0.05, h.top, -d + 0.05, a - 0.05, h.top + 0.32, d - 4.05, 'paving', 'Y'); M.box(-a + 0.05, h.top - 3.2, d - 4.05, a - 0.05, h.top - 2.88, d - 0.05, 'paving', 'Y'); } else M.box(-a + 0.05, h.top, -d + 0.05, a - 0.05, h.top + 0.32, d - 0.05, 'paving', 'Y'); for (let i = b0; i < M.P.length / 3; i++) { const lx = M.P[i * 3], lz = M.P[i * 3 + 2], ax = M.N[i * 3], az = M.N[i * 3 + 2]; M.P[i * 3] = h.x + lx * h.c + lz * h.s; M.P[i * 3 + 2] = h.z - lx * h.s + lz * h.c; M.N[i * 3] = ax * h.c + az * h.s; M.N[i * 3 + 2] = -ax * h.s + az * h.c; } }
  for (const [k, M] of S.shells) { if (!M.I.length) continue; const [cx, cz] = k.split(',').map((v) => (+v + 0.5) * 48), sm = new THREE.Mesh(painted(M.P, M.N, M.U, M.L, M.A, M.I), mat); sm.castShadow = sm.receiveShadow = true; root.add(sm); S.cluster(cx, town.ground(cx, cz), cz, 40, phone ? 80 : 110, sm); (globalThis.SHELLS ||= []).push(sm); }
  // ground, streets, squares, the river
  root.add(terrainMesh(town, mat)); for (const s of town.streets) root.add(ribbon(town, mat, s.p, s.hw, SURF.paving)); for (const p of PLAZAS) root.add(disc(town, mat, p.x, p.z, p.r * (p.walls ? 0.98 : 0.92), SURF.paving));
  { const pts = []; for (let z = -1700; z <= 1700; z += 6) { const a = RIVER(z - 3), b = RIVER(z + 3), l = Math.hypot(b - a, 6); pts.push({ x: RIVER(z), z, tx: (b - a) / l, tz: 6 / l }); } root.add(ribbon(town, mat, pts, 19, SURF.ice, 0, 3, 7, ICE_Y)); }
  // the people at the fire
  const camp = town.camp, f = fire(camp.x, camp.y + 0.05, camp.z); root.add(f);
  const crew = town.crew.map((q) => { const p = new Person(kit, mat, q.row); p.g.position.set(q.x, town.ground(q.x, q.z), q.z); p.g.rotation.y = q.yaw; if (q.pose === 'sit') { p.hips.position.y = -0.42; p.lL.rotation.x = p.lR.rotation.x = 1.45; p.kL.rotation.x = p.kR.rotation.x = -1.5; p.aL.rotation.x = p.aR.rotation.x = -0.5; p.fL.rotation.x = p.fR.rotation.x = 0.9; p.head.rotation.x = 0.25; } else if (q.pose === 'watch') { p.aR.rotation.x = -0.4; p.fR.rotation.x = 1.2; p.head.rotation.y = 0.5; } root.add(p.g); return p; });
  root.add(dust(phone ? 1600 : 5000));
  st.scene.add(root); st.scene.fogNode = vec4(haze(positionWorld, output.rgb), output.a); st.scene.backgroundNode = vec4(skyNode(), 1);
  // the mood: a hot afternoon going gold, nobody home
  st.light(new THREE.Vector3(0.46, 0.74, 0.50), new THREE.Color(1.0, 0.87, 0.66), 3.8); st.cam.far = 5200; st.cam.updateProjectionMatrix(); st.span = 64;
  Object.assign(st.sun.shadow.camera, { left: -64, right: 64, top: 64, bottom: -64, far: 260 }); st.sun.shadow.camera.updateProjectionMatrix();
  L.sky.value.setRGB(0.46, 0.58, 0.78); L.bounce.value.setRGB(0.62, 0.46, 0.32); L.skyI.value = 0.92; L.fogNear.value.setRGB(0.46, 0.42, 0.40); L.fogFar.value.setRGB(0.84, 0.74, 0.62); L.zenith.value.setRGB(0.16, 0.34, 0.66); L.fogSun.value.setRGB(1.3, 1.0, 0.66); L.fogD.value = 0.00026; L.mistY.value = -2; L.mistD.value = 0.0007;
  L.lit.value = 0.0; L.lampI.value = 0.0; L.glow.value = 1; L.snow.value = 0.45; L.frost.value = 0.0; L.sat.value = 0.92; L.volOn.value = 0; L.cloud.value = 0.56;
  st.G.sat.value = 1.0; st.G.con.value = 1.12; st.G.shadow.value.setRGB(0.92, 0.93, 1.06); st.G.light.value.setRGB(1.05, 1.0, 0.92); st.G.exp.value = 1.08; st.G.vig.value = 0.36;
  return { town, S, root, fire: f, crew, mat, ms: Math.round(performance.now() - t0) };
}
