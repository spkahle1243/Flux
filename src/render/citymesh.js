// Builds the frozen city from today's layout: streets, facades, interiors, ice.
import * as THREE from 'three';
import { CELL, K, DX, DZ } from '../world/grid.js';
import { LEVEL, ROOF } from '../world/city.js';
import { hash, noise3, lerp, clamp, smooth } from '../core/math.js';
import { Geo } from './geo.js';
import { U, solidMat, iceMat, glowMat } from './shaders.js';

const PAL = {
  plaster: [0x8c97a3, 0xa58f86, 0x7f95a0, 0xb0a792, 0x8a8798, 0x9a7f7a, 0x728a8c],
  trim: 0xc9c4b6, dark: 0x2b3440, cobble: 0x5d6b78, snow: 0xdfe9ef, wood: 0x7a5638, woodD: 0x4c3524, red: 0xb3402f, gold: 0xffb347, copper: 0x4f9a80, copperD: 0x2e5a4d, stoneU: 0x3b4450, stoneUL: 0x59636d, canvas: 0xb7ad8c,
};
const mixCol = (a, b, t) => { const A = new THREE.Color(a), B = new THREE.Color(b); return A.lerp(B, t).getHex(); };
const wob = (x, y, z) => [(noise3(x * 0.31, y * 0.31, z * 0.31) - 0.5) * 0.8, (noise3(x * 0.31 + 40, y * 0.31, z * 0.31) - 0.5) * 0.7, (noise3(x * 0.31, y * 0.31 + 40, z * 0.31) - 0.5) * 0.8];

export function buildCity(L) {
  const g = L.grid, W = L.W, H = L.H, root = new THREE.Group(), CH = 11;
  const solids = {}, ices = {}, ceils = {}, seals = {};
  const key = (cx, cz) => Math.floor(cx / CH) + '_' + Math.floor(cz / CH);
  const S = (cx, cz) => (solids[key(cx, cz)] ||= new Geo()), I = (cx, cz) => (ices[key(cx, cz)] ||= []), C = (cx, cz) => (ceils[key(cx, cz)] ||= []);
  const kindAt = (x, z) => (g.inside(x, z) ? g.kind[g.i(x, z)] : K.ICE);
  const iceQuad = (arr, a, b, c, d) => { for (const q of [a, b, c, a, c, d]) { const w = wob(...q); arr.push(q[0] + w[0], q[1] + w[1], q[2] + w[2]); } };
  const iceWall = (arr, x, z, d, y0, y1) => { // the face of cell (x,z) looking towards direction d
    const n = 2, rows = Math.max(1, Math.round((y1 - y0) / (y1 - y0 > 14 ? 3.6 : 2.2)));
    const mx = (x + 0.5 + DX[d] * 0.5) * CELL, mz = (z + 0.5 + DZ[d] * 0.5) * CELL;
    for (let a = 0; a < n; a++) for (let r = 0; r < rows; r++) {
      const s0 = (a / n - 0.5) * CELL, s1 = ((a + 1) / n - 0.5) * CELL, h0 = lerp(y0, y1, r / rows), h1 = lerp(y0, y1, (r + 1) / rows);
      const P = (s, h) => [mx + (DZ[d] ? s : 0), h, mz + (DX[d] ? s : 0)];
      iceQuad(arr, P(s0, h0), P(s1, h0), P(s1, h1), P(s0, h1));
    }
  };
  const ao = (x, z, i) => { let m = 9; const cx = Math.floor(x / CELL - 1e-6), cz = Math.floor(z / CELL - 1e-6); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (kindAt(cx + a, cz + b) !== K.ICE && (!g.bld[g.i(cx + a, cz + b)] === !g.bld[i])) continue; const nx = clamp(x, (cx + a) * CELL, (cx + a + 1) * CELL), nz = clamp(z, (cz + b) * CELL, (cz + b + 1) * CELL); m = Math.min(m, Math.hypot(x - nx, z - nz)); } return 0.5 + 0.5 * smooth(0, 2.4, m); };

  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = g.i(x, z), k = g.kind[i]; if (k === K.ICE) continue;
    const s = S(x, z), y = g.floor[i], b = g.bld[i], X = x * CELL, Z = z * CELL, under = k === K.UNDER || k === K.HEARTH;
    // Floor
    if (g.ramp[i]) {
      const { h0, h1 } = g.ramp[i], n = 6;
      for (let q = 0; q < n; q++) { const z0 = Z + (q / n) * CELL, z1 = Z + ((q + 1) / n) * CELL, yy = lerp(h0, h1, (q + 0.5) / n), yn = lerp(h0, h1, (q + 1.5) / n), c = q % 2 ? 0x66727d : 0x5b6671; s.quad([X - 0.5, yy, z1], [X + 4.5, yy, z1], [X + 4.5, yy, z0], [X - 0.5, yy, z0], c); s.quad([X - 0.5, Math.min(yy, yn), z1], [X + 4.5, Math.min(yy, yn), z1], [X + 4.5, Math.max(yy, yn), z1], [X - 0.5, Math.max(yy, yn), z1], 0x39434d); }
    } else {
      const n = 3;
      for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) {
        let x0 = X + (a / n) * CELL, x1 = X + ((a + 1) / n) * CELL, z0 = Z + (c / n) * CELL, z1 = Z + ((c + 1) / n) * CELL;
        const h = hash(x * 3 + a, z * 3 + c, 4);
        let col = b ? (k === K.FIRN ? 0x8a6a48 : under ? 0x59626b : b === 'C' || b === 'M' || b === 'J' ? ((a + c + x * 3 + z * 3) % 2 ? 0xb9c0c4 : 0x46525e) : (a % 2 ? 0x6e4d33 : 0x7a573a))
          : k === K.FIRN ? mixCol(0xcfdfe8, 0xb4cbd8, h) : k === K.HEARTH ? mixCol(0x2a2523, 0x3a2f2a, h) : under ? mixCol(0x3d4650, 0x525c66, h) : mixCol(0x566472, 0x74808c, h);
        const A = [ao(x0, z1, i), ao(x1, z1, i), ao(x1, z0, i), ao(x0, z0, i)];
        if (a === 0 && kindAt(x - 1, z) === K.ICE) x0 -= 0.6; if (a === n - 1 && kindAt(x + 1, z) === K.ICE) x1 += 0.6; if (c === 0 && kindAt(x, z - 1) === K.ICE) z0 -= 0.6; if (c === n - 1 && kindAt(x, z + 1) === K.ICE) z1 += 0.6;
        const bump = k === K.FIRN && !b ? 0.12 : 0; const yy = (px, pz) => y + (bump ? (noise3(px * 0.7, 1, pz * 0.7) - 0.6) * bump : 0);
        s.quad([x0, yy(x0, z1), z1, A[0]], [x1, yy(x1, z1), z1, A[1]], [x1, yy(x1, z0), z0, A[2]], [x0, yy(x0, z0), z0, A[3]], col);
      }
    }
    // Ceiling
    const iceTop = b && k === K.FIRN ? y + LEVEL[K.FIRN].h : b && g.sky[i] ? g.sky[i] : g.ceil[i];
    if (!b || k === K.FIRN || g.sky[i]) {
      const n = 2, arr = C(x, z), m = (q, o, lo) => (q === o ? lo : 0);
      for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) {
        const e = (d, v) => (kindAt(x + DX[d], z + DZ[d]) === K.ICE ? v : 0);
        const x0 = X + a * 2 - m(a, 0, e(2, 0.6)), x1 = X + a * 2 + 2 + m(a, 1, e(0, 0.6)), z0 = Z + c * 2 - m(c, 0, e(3, 0.6)), z1 = Z + c * 2 + 2 + m(c, 1, e(1, 0.6));
        const t = iceTop; iceQuad(arr, [x0, t, z0], [x1, t, z0], [x1, t, z1], [x0, t, z1]);
      }
    }
    if (b) { // inside ceiling with beams
      const t = g.ceil[i], cc = k === K.FIRN ? 0x5d4330 : under ? 0x2c343c : 0x59483b; s.quad([X, t, Z], [X + 4, t, Z], [X + 4, t, Z + 4], [X, t, Z + 4], cc);
      s.box(X + 2, t - 0.22, Z + 2, 0.22, 0.22, 4, under ? 0x3f4a52 : 0x3d2c20);
    }
    // Sides
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], nz = z + DZ[d], nk = kindAt(nx, nz), ni = g.inside(nx, nz) ? g.i(nx, nz) : -1;
      if (nk === K.ICE) {
        if (ni >= 0 && g.gulf[ni]) { balustrade(s, x, z, d, y); iceWall(I(x, z), x, z, d, iceTop - 5, iceTop + 0.5); continue; }
        if (k === K.HEARTH && d === 1) continue; // the sleeper fills this wall
        const lo = g.ramp[i] ? Math.min(g.ramp[i].h0, g.ramp[i].h1) - 0.6 : y - 0.5;
        if (b) { wallInside(s, x, z, d, y, g.ceil[i], b, k, null); if (k === K.FIRN) iceWall(I(x, z), x, z, d, g.ceil[i] - 0.3, iceTop + 0.4); else if (g.sky[i]) iceWall(I(x, z), x, z, d, ROOF - 0.5, iceTop + 0.5); continue; }
        const sid = L.sealOf?.[ni]; if (sid) { iceWall((seals[sid] ||= []), x, z, d, lo, y + 3.5); iceWall(I(x, z), x, z, d, y + 3.3, iceTop + 0.5); continue; }
        iceWall(I(x, z), x, z, d, lo, iceTop + 0.5);
        const f = hash(x * 5 + d, z * 5, 21);
        if (!g.ramp[i] && !L.spurs.includes(ni) && k === K.HIGH && f < 0.66) facade(s, x, z, d, y, y + ROOF, hash(nx, nz, 5), 'high', null, 0.34);
        else if (!g.ramp[i] && !L.spurs.includes(ni) && k === K.UNDER && f < 0.6) facade(s, x, z, d, y, Math.min(g.ceil[i], y + 15), hash(nx, nz, 5), 'under', null, 0.34);
        continue;
      }
      const nb = g.bld[ni];
      if (!b && nb) { // outside face of a building
        const p = L.places[nb], door = p.doors.find((q) => q.i === ni && q.out === i);
        if (k === K.FIRN) hutWall(s, x, z, d, y, !!door, hash(nb.charCodeAt(0), 1)); else facade(s, x, z, d, y, under ? Math.min(g.ceil[i], y + (nb === 'R' ? 8 : 15)) : y + ROOF, hash(nb.charCodeAt(0), 3, 1), under ? 'under' : 'high', door ? 'door' : 'wall', 0.2);
      } else if (b && nb !== b) { const p = L.places[b], door = p.doors.find((q) => q.i === i && q.d === d); wallInside(s, x, z, d, y, g.ceil[i], b, k, door); }
      else if (!b && !nb) {
        const ya = g.ramp[i] ? null : y, yb = g.ramp[ni] ? Math.max(g.ramp[ni].h0, g.ramp[ni].h1) : g.floor[ni];
        if (ya !== null && g.ramp[ni] && DX[d]) sideWall(s, x, z, d, Math.min(g.ramp[ni].h0, g.ramp[ni].h1) - 0.5, ya, true);
        else if (ya !== null && !g.ramp[ni] && yb < ya - 0.3) sideWall(s, x, z, d, yb, ya, false);
        const ca = iceTop, cb = g.ceil[ni]; if (cb < ca - 0.6) iceWall(I(x, z), x, z, d, cb - 0.2, ca + 0.4);
      }
    }
  }
  function sideWall(s, x, z, d, y0, y1, rail) {
    const mx = (x + 0.5 + DX[d] * 0.5) * CELL, mz = (z + 0.5 + DZ[d] * 0.5) * CELL, w = 2, P = (a, h) => [mx + (DZ[d] ? a : 0), h, mz + (DX[d] ? a : 0)];
    if (!rail && y0 < -6 && y1 - y0 > 3) { // the temple's plinths: coursed stone, a niche, a lamp burning in it
      const T = y1 - y0; s.at(mx, y0, mz, Math.atan2(DX[d], DZ[d])); for (let q = 0; q < 5; q++) s.box(0, T * q / 5, -0.14 + 0.1 * (1 - q / 5), 4.02, T / 5, 0.3, mixCol(0x8d7352, 0x6a5743, hash(x * 3 + q, z * 7 + d, 4)), { e: 0.16 });
      for (const q of [-1.82, 1.82]) s.box(q, 0, 0.1, 0.5, T, 0.4, 0x9a7f5c, { t: 0.94, e: 0.16 }); s.box(0, T - 0.42, 0.14, 4.1, 0.42, 0.5, 0xa88a62, { e: 0.14 }); s.box(0, T - 0.62, 0.12, 4.04, 0.12, 0.36, 0xd9a441, { e: 0.3 });
      s.box(0, 0.7, 0.08, 1.5, 2.5, 0.1, 0x1a1512); s.box(0, 0.5, 0.2, 1.8, 0.24, 0.4, 0xa88a62); s.box(0, 3.2, 0.16, 1.8, 0.2, 0.3, 0xa88a62); s.box(0, 0.74, 0.16, 0.34, 0.3, 0.2, 0xff8a2a, { e: 2 }); for (let q = 0; q < 4; q++) s.box(0, 1.35 + q * 0.4, 0.14, [0.9, 0.5, 0.7, 0.3][(q + x) % 4], 0.09, 0.05, 0xd9a441, { e: 0.5 }); s.off();
    } else s.quad(P(-w, y0), P(w, y0), P(w, y1), P(-w, y1), 0x46525d);
    if (rail) { s.off(); for (let q = -1.6; q <= 1.6; q += 0.8) s.box(...P(q, y1), 0.1, 0.8, 0.1, 0x2b3440); const L2 = DZ[d] ? [4, 0.1] : [0.1, 4]; s.box(mx, y1 + 0.8, mz, L2[0], 0.12, L2[1], 0x39434d); }
  }
  function balustrade(s, x, z, d, y) {
    const mx = (x + 0.5 + DX[d] * 0.46) * CELL, mz = (z + 0.5 + DZ[d] * 0.46) * CELL; s.at(mx, y, mz, Math.atan2(-DX[d], -DZ[d]));
    s.box(0, 0, 0, 4.02, 0.26, 0.5, 0x7d8790); s.box(0, 0.92, 0, 4.02, 0.2, 0.52, 0x8d979f); s.box(0, 1.12, 0, 4.0, 0.08, 0.46, 0xe6eef2); for (let q = -1.5; q <= 1.6; q += 0.6) s.cyl(q, 0.26, 0, 0.1, 0.07, 0.66, 6, 0x9aa5ad); s.box(-2, 0, 0, 0.6, 1.36, 0.66, 0x7d8790); s.ball(-2, 1.62, 0, 0.27, 0x8d979f); s.box(0, -9, -0.3, 4.02, 9.02, 0.6, 0x59656f); s.off();
  }
  // Flat strip on the face of a wall: half-timbering, braces, trim.
  function strip(s, x0, y0, x1, y1, w, z, c) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2; s.quad([x0 - nx, y0 - ny, z], [x1 - nx, y1 - ny, z], [x1 + nx, y1 + ny, z], [x0 + nx, y0 + ny, z], c); }
  // A street front, 4 m wide. Gabled if it stands against the ice.
  function facade(s, x, z, d, y, top, h, style, mode, depth) {
    const mx = (x + 0.5 + DX[d] * 0.5) * CELL, mz = (z + 0.5 + DZ[d] * 0.5) * CELL, ry = Math.atan2(-DX[d], -DZ[d]);
    s.at(mx, y, mz, ry); const T = top - y, hi = style === 'high', f = depth;
    const ice = (c, yy) => mixCol(c, 0x5fa7b5, smooth(T * 0.5, T * 1.3, yy) * 0.4);
    const timber = hi && Math.floor(h * 13) % 2 === 0, wall = hi ? (timber ? [0xd9cfb8, 0xcdbfa4, 0xc9c6b8][Math.floor(h * 29) % 3] : PAL.plaster[Math.floor(h * 7)]) : PAL.stoneU, door = mode === 'door';
    const hole = door ? 0.85 : 0, dh = 2.5;
    if (door) { s.box(-1.425, 0, f / 2, 1.15, T, f, wall); s.box(1.425, 0, f / 2, 1.15, T, f, wall); s.box(0, dh, f / 2, 1.7, T - dh, f, wall); s.box(0, dh - 0.02, f / 2 + 0.06, 2.2, 0.3, f + 0.16, hi ? PAL.trim : PAL.copper); s.box(-0.98, 0, f / 2 + 0.05, 0.24, dh, f + 0.1, hi ? PAL.trim : PAL.copperD); s.box(0.98, 0, f / 2 + 0.05, 0.24, dh, f + 0.1, hi ? PAL.trim : PAL.copperD); s.box(0, 0.001, f / 2 + 0.2, 1.9, 0.12, f + 0.5, 0x7d8790); }
    else { const n = 3; for (let q = 0; q < n; q++) { const y0 = (T / n) * q; s.box(0, y0, f / 2, 4, T / n, f, ice(wall, y0 + T / n / 2)); } }
    if (hi) {
      s.box(0, 0, f / 2 + 0.05, door ? 0.01 : 4, 0.55, f + 0.1, PAL.dark);
      for (const px of [-1.9, 1.9]) for (let q = 0; q < 3; q++) s.box(px, (T / 3) * q, f / 2 + 0.07, 0.3, T / 3, f + 0.14, ice(PAL.trim, (T / 3) * (q + 0.5)));
      for (const cy of [3.55, 7.1]) if (cy < T - 0.6) { s.box(0, cy, f / 2 + 0.14, 4.06, 0.22, f + 0.28, ice(PAL.trim, cy)); s.box(0, cy + 0.22, f / 2 + 0.1, 4.04, 0.1, f + 0.2, 0xdfe9ef); }
      if (timber) { const bz = f + 0.035, bc = 0x40291b; for (const fl of [1, 2]) { const b0 = fl * 3.55 + 0.32, b1 = b0 + 3.1; for (const px of [-1.72, 0, 1.72]) strip(s, px, b0, px, b1, 0.17, bz, bc); strip(s, -1.9, b0 + 0.06, 1.9, b0 + 0.06, 0.16, bz, bc); strip(s, -1.9, b1 - 0.06, 1.9, b1 - 0.06, 0.16, bz, bc); strip(s, -1.72, b0 + 0.6, -1.3, b0 + 0.1, 0.12, bz, bc); strip(s, 1.72, b0 + 0.6, 1.3, b0 + 0.1, 0.12, bz, bc); strip(s, -1.72, b1 - 0.7, -1.4, b1 - 0.1, 0.12, bz, bc); strip(s, 1.72, b1 - 0.7, 1.4, b1 - 0.1, 0.12, bz, bc); } }
      if (mode === null) { // the gable
        const gk = Math.floor(h * 91) % 4, gh = 2.6 + h * 2.2, gc = timber ? wall : ice(wall, T);
        if (gk === 0) for (let q = 0; q < 5; q++) { const w = 4 * (1 - q / 5.2); s.box(0, T + q * gh / 5, f / 2, w, gh / 5, f, gc); s.box(0, T + (q + 1) * gh / 5, f / 2 + 0.03, w, 0.07, f + 0.1, 0xe6eef2); }
        else if (gk < 3) { s.tri([-2, T, f], [2, T, f], [0, T + gh, f], gc); s.quad([-2.2, T - 0.15, f + 0.3], [0, T + gh + 0.1, f + 0.3], [0, T + gh + 0.1, -0.4], [-2.2, T - 0.15, -0.4], gk === 1 ? PAL.red : 0x52606c); s.quad([0, T + gh + 0.1, f + 0.3], [2.2, T - 0.15, f + 0.3], [2.2, T - 0.15, -0.4], [0, T + gh + 0.1, -0.4], gk === 1 ? PAL.red : 0x52606c); s.quad([-1.7, T + 0.5, f + 0.32], [0, T + gh + 0.16, f + 0.32], [0, T + gh + 0.16, -0.3], [-1.7, T + 0.5, -0.3], 0xe6eef2); if (timber) { strip(s, 0, T, 0, T + gh - 0.3, 0.15, f + 0.03, 0x40291b); strip(s, -1.1, T, -1.1, T + gh * 0.42, 0.13, f + 0.03, 0x40291b); strip(s, 1.1, T, 1.1, T + gh * 0.42, 0.13, f + 0.03, 0x40291b); strip(s, -1.2, T + gh * 0.38, 1.2, T + gh * 0.38, 0.13, f + 0.03, 0x40291b); } s.box(0, T + 0.5, f + 0.03, 0.62, 0.9, 0.06, h > 0.6 ? 0xc9782a : 0x1c3a4c, { e: h > 0.6 ? 1.2 : 0.05 }); }
        else { s.quad([-2.05, T, f + 0.35], [2.05, T, f + 0.35], [2.05, T + 2.6, -0.6], [-2.05, T + 2.6, -0.6], 0x8f3a2c); s.box(0.9, T + 0.8, 0.1, 0.6, 2.6, 0.6, 0x7d8790); s.box(0.9, T + 3.4, 0.1, 0.74, 0.12, 0.74, 0xe6eef2); s.box(-0.7, T + 0.5, 0.1, 1.1, 1.2, 0.8, wall); s.box(-0.7, T + 0.7, f + 0.2, 0.6, 0.75, 0.06, 0xc9782a, { e: 1.1 }); s.tri([-1.4, T + 1.65, f + 0.3], [0, T + 1.65, f + 0.3], [-0.7, T + 2.5, f + 0.3], 0x8f3a2c); }
      }
      if (!door && hash(x * 3, z * 5, d + 70) < 0.13) { const bx = hash(x, z, 71) < 0.5 ? -0.02 : 0; s.box(bx, 9.3, f + 0.5, 1.5, 0.08, 0.08, 0x40291b); s.quad([bx - 0.6, 3.9, f + 0.5], [bx + 0.6, 3.9, f + 0.5], [bx + 0.6, 9.3, f + 0.5], [bx - 0.6, 9.3, f + 0.5], 0x9a1f1a); s.tri([bx - 0.6, 3.9, f + 0.5], [bx, 3.2, f + 0.5], [bx + 0.6, 3.9, f + 0.5], 0x9a1f1a); strip(s, bx, 5.6, bx, 8.2, 0.12, f + 0.52, 0xd9a441); s.ball(bx, 7.1, f + 0.52, 0.28, 0xd9a441, { sy: 1 }); }
      for (let fl = 0; fl < 3; fl++) for (const wx of [-0.95, 0.95]) {
        const wy = fl * 3.55 + 1.0, sh = fl === 0 && mode === null; if (wy + 1.9 > T || (door && fl === 0)) continue;
        const lit = hash(x * 7 + (wx > 0 ? 1 : 0), z * 7 + d, fl + 30) < (fl === 0 ? 0.42 : 0.26), hh = fl === 0 ? 1.7 : 1.75;
        s.box(wx, wy - 0.12, f + 0.06, 1.16, 0.14, 0.24, ice(PAL.trim, wy)); s.box(wx, wy, f + 0.02, 1.02, hh, 0.06, ice(PAL.trim, wy));
        s.box(wx, wy + 0.08, f + 0.05, 0.82, hh - 0.16, 0.04, lit ? 0xc9782a : mixCol(0x1c3a4c, 0x3f7f90, fl / 3), { e: lit ? 1.5 - fl * 0.35 : 0.06 });
        s.box(wx, wy + 0.08, f + 0.08, 0.06, hh - 0.16, 0.04, ice(0x3a3f46, wy)); s.box(wx, wy + hh * 0.52, f + 0.08, 0.82, 0.06, 0.04, ice(0x3a3f46, wy));
        if (hash(x, z * 3 + fl, d + (wx > 0 ? 9 : 2)) < 0.4) for (const o of [-0.66, 0.66]) s.box(wx + o, wy + 0.05, f + 0.05, 0.3, hh - 0.1, 0.06, ice([0x3f6660, 0x7a3f36, 0x37506a][Math.floor(h * 3)], wy));
        for (let q = 0; q < 4; q++) { const hg = hash(x * 11 + q, z * 11 + fl, d * 3 + (wx > 0 ? 1 : 0)); if (hg < 0.55) s.cyl(wx - 0.45 + q * 0.3, wy - 0.12 - 0.3 - hg * 0.6, f + 0.12, 0.004, 0.05, 0.3 + hg * 0.6, 4, 0xa9dbe6, { cap: false, e: 0.12 }); }
      }
    } else {
      s.box(0, 0, f / 2 + 0.08, door ? 0.01 : 4, 0.8, f + 0.16, 0x262e36);
      for (const px of [-1.75, 1.75]) { s.cyl(px, 0, f + 0.12, 0.24, 0.2, T * 0.62, 7, PAL.stoneUL); s.box(px, T * 0.62, f + 0.1, 0.66, 0.3, 0.6, PAL.copper); }
      if (!door) { const n = 7; for (let q = 0; q < n; q++) { const a = (q / (n - 1)) * Math.PI, r = 1.15; s.at(mx, y, mz, ry); const ax = Math.cos(a) * r, ay = 2.0 + Math.sin(a) * r; s.box(ax, ay, f + 0.04, 0.42, 0.42, 0.14, PAL.stoneUL); } s.box(0, 0.8, f + 0.02, 1.9, 1.5, 0.05, 0x10161b, { e: 0.02 }); if (h < 0.35) s.box(0, 1.0, f + 0.05, 0.9, 1.0, 0.04, 0x3f9a78, { e: 0.9 }); }
      s.cyl(0, T * 0.74, f + 0.3, 0.17, 0.17, 0.01, 6, PAL.copper); for (const py of [T * 0.7, T * 0.83]) { s.box(0, py, f + 0.2, 4.02, 0.24, 0.24, PAL.copper); s.box(-0.8 + h * 1.6, py - 0.05, f + 0.2, 0.2, 0.34, 0.34, PAL.copperD); }
    }
    s.off();
  }
  function hutWall(s, x, z, d, y, door, h) {
    const mx = (x + 0.5 + DX[d] * 0.5) * CELL, mz = (z + 0.5 + DZ[d] * 0.5) * CELL; s.at(mx, y, mz, Math.atan2(-DX[d], -DZ[d]));
    for (let q = 0; q < 7; q++) { const c = q % 2 ? 0x8c5f3c : 0x7a5233, yy = q * 0.5; if (door && q < 5) { s.box(-1.42, yy, 0.08, 1.16, 0.47, 0.3, c); s.box(1.42, yy, 0.08, 1.16, 0.47, 0.3, c); } else s.box(0, yy, 0.08, 4.1, 0.47, 0.3, c); }
    if (door) { s.box(-0.95, 0, 0.14, 0.16, 2.5, 0.36, 0x4c3524); s.box(0.95, 0, 0.14, 0.16, 2.5, 0.36, 0x4c3524); s.box(0, 2.42, 0.14, 2.1, 0.18, 0.4, 0x4c3524); }
    else if (hash(x, z, d + 50) < 0.6) { s.box(0, 1.15, 0.2, 1.1, 0.95, 0.12, 0x4c3524); s.box(0, 1.23, 0.24, 0.92, 0.79, 0.08, 0xc9782a, { e: hash(x, z, d) < 0.6 ? 1.3 : 0.08 }); s.box(0, 1.23, 0.29, 0.06, 0.79, 0.04, 0x4c3524); }
    s.off();
  }
  function wallInside(s, x, z, d, y, top, b, k, door) {
    const mx = (x + 0.5 + DX[d] * 0.46) * CELL, mz = (z + 0.5 + DZ[d] * 0.46) * CELL; s.at(mx, y, mz, Math.atan2(-DX[d], -DZ[d]));
    const T = top - y, hc = hash(b.charCodeAt(0), 8), c = k === K.FIRN ? 0x94704c : k === K.UNDER ? 0x4b555f : [0x5f7a74, 0x8a5a4c, 0x6b6f8c, 0x8d8466, 0x566f86][Math.floor(hc * 5)], w2 = k === K.UNDER ? 0x333b43 : 0x4c3524;
    if (door) { for (const q of [-1.425, 1.425]) { s.box(q, 0, 0, 1.15, 1.05, 0.14, w2); s.box(q, 1.05, 0, 1.15, T - 1.05, 0.1, c); } s.box(0, 2.5, 0, 1.7, T - 2.5, 0.1, c); }
    else { s.box(0, 0, 0, 4.1, 1.05, 0.14, w2); s.box(0, 1.05, 0, 4.1, 0.08, 0.2, w2); s.box(0, 1.1, 0, 4.1, T - 1.1, 0.1, c);
      const q = hash(x * 3 + d, z * 3, 66); if (q < 0.4 && k !== K.UNDER) { s.box((q - 0.2) * 4, 1.6, 0.08, 0.8, 1.0, 0.06, 0xc39a4a); s.box((q - 0.2) * 4, 1.68, 0.11, 0.64, 0.84, 0.04, [0x2f4a58, 0x5a3a32, 0x3f5a44][Math.floor(q * 7) % 3]); } }
    s.off();
  }
  // Roofs over the street buildings, and the few that reach for the ice
  for (const p of Object.values(L.places)) if (g.kind[p.cells[0]] === K.HIGH) {
    const xs = p.cells.map((i) => i % W), zs = p.cells.map((i) => Math.floor(i / W)), x0 = Math.min(...xs) * 4 - 0.4, x1 = (Math.max(...xs) + 1) * 4 + 0.4, z0 = Math.min(...zs) * 4 - 0.4, z1 = (Math.max(...zs) + 1) * 4 + 0.4, s = S(xs[0], zs[0]), y = ROOF - 0.1, lx = x1 - x0, lz = z1 - z0, al = lx >= lz, half = (al ? lz : lx) / 2, rh = Math.min(7, half * 1.25), h = hash(p.key.charCodeAt(0), 5), col = h < 0.55 ? 0xa0402f : 0x4d5b68, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const P = (a, b, yy) => (al ? [cx + a, yy, cz + b] : [cx + b, yy, cz + a]), la = (al ? lx : lz) / 2, n = 7;
    for (let q = 0; q < n; q++) for (const sd of [-1, 1]) { const a0 = (q / n - 0.5) * 2 * la, a1 = ((q + 1) / n - 0.5) * 2 * la; for (let r = 0; r < 3; r++) { const f0 = r / 3, f1 = (r + 1) / 3, sn = hash(q + r * 9, p.key.charCodeAt(0), sd + 5) < 0.2 + r * 0.22; s.quad(P(a0, sd * half * (1 - f0), y + rh * f0), P(a1, sd * half * (1 - f0), y + rh * f0), P(a1, sd * half * (1 - f1), y + rh * f1), P(a0, sd * half * (1 - f1), y + rh * f1), sn ? 0xe1eaf0 : mixCol(col, 0x1c2228, hash(q, r, sd + 9) * 0.22)); } }
    for (const e of [-1, 1]) { s.tri(P(e * (la - 0.35), -half + 0.4, y), P(e * (la - 0.35), half - 0.4, y), P(e * (la - 0.35), 0, y + rh - 0.3), 0xcdbfa4); for (let q = -2; q <= 2; q++) { const b = q * half * 0.3, t = P(e * (la - 0.3), b, y), u = P(e * (la - 0.3), b, y + rh * (1 - Math.abs(b) / half) - 0.5); s.box((t[0] + u[0]) / 2, t[1], (t[2] + u[2]) / 2, al ? 0.1 : 0.18, u[1] - t[1], al ? 0.18 : 0.1, 0x40291b); } }
    { const t = P(0, 0, y + rh - 0.05); s.box(t[0], t[1], t[2], al ? lx : 0.5, 0.18, al ? 0.5 : lz, 0xe6eef2); } for (let q = 0; q < 3; q++) { const t = P((q - 1) * la * 0.55, (q % 2 ? 1 : -1) * half * 0.45, y + rh * 0.3); s.box(t[0], t[1], t[2], 0.7, rh * 0.75, 0.7, 0x7d8790); s.box(t[0], t[1] + rh * 0.75, t[2], 0.9, 0.14, 0.9, 0xe6eef2); }
    const spire = (sx, sz, w, th, sh, c2) => { s.box(sx, y - 1, sz, w, th, w, 0x8c97a3); for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(sx + a * w * 0.46, y - 1, sz + b * w * 0.46, w * 0.18, th + 1.2, w * 0.18, 0xa5aeb5); s.cyl(sx + a * w * 0.46, y + th + 0.2, sz + b * w * 0.46, w * 0.12, 0.01, 1.8, 4, c2); } for (const yy of [0.35, 0.68]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.box(sx + dx * w * 0.5, y - 1 + th * yy, sz + dz * w * 0.5, dx ? 0.1 : w * 0.3, th * 0.2, dz ? 0.1 : w * 0.3, 0xffb050, { e: 1.1 }); s.cyl(sx, y - 1 + th, sz, w * 0.62, 0.02, sh, 8, c2); s.cyl(sx, y - 1 + th + sh - 0.4, sz, 0.05, 0.05, 1.2, 4, GDC); };
    const GDC = 0xd9a441; if (p.key === 'J') spire(cx, z0 + 3, 4.6, 8.5, 11, 0x3b4a57); if (p.key === 'C') { spire(x0 + 2.4, cz, 3.4, 8, 6, 0x9a3a2a); } if (p.key === 'K') spire(cx, cz, 4, 6.5, 7, 0x9a3a2a); if (p.key === 'E') { s.cyl(cx, y + 2, cz, 5, 5, 3.4, 14, 0x8c97a3); for (let q = 0; q < 5; q++) { const a = q / 5 * 1.5708, b = (q + 1) / 5 * 1.5708; s.cyl(cx, y + 5.4 + Math.sin(a) * 4.6, cz, Math.cos(a) * 5.2, Math.cos(b) * 5.2, (Math.sin(b) - Math.sin(a)) * 4.6, 14, q % 2 ? 0x4f9a80 : 0x458a72, { cap: false }); } s.cyl(cx, y + 9.8, cz, 0.5, 0.05, 2.4, 6, GDC); }
  }
  // Hut roofs
  for (const p of Object.values(L.places)) if (g.kind[p.cells[0]] === K.FIRN) {
    const xs = p.cells.map((i) => i % W), zs = p.cells.map((i) => Math.floor(i / W)), x0 = Math.min(...xs) * 4 - 0.5, x1 = (Math.max(...xs) + 1) * 4 + 0.5, z0 = Math.min(...zs) * 4 - 0.5, z1 = (Math.max(...zs) + 1) * 4 + 0.5, y = g.floor[p.cells[0]] + 3.4, zm = (z0 + z1) / 2, s = S(xs[0], zs[0]);
    // the L-shaped plans get a flat turf of snow over the whole box, pitched gently
    for (const i of p.cells) { const X = (i % W) * 4, Z = Math.floor(i / W) * 4, r = (zz) => y + 1.5 * (1 - Math.abs(zz - zm) / ((z1 - z0) / 2)); for (const [a, b] of [[Z - 0.35, Z + 2], [Z + 2, Z + 4.35]]) { s.quad([X - 0.35, r(b), b], [X + 4.35, r(b), b], [X + 4.35, r(a), a], [X - 0.35, r(a), a], 0xe6eef2); s.quad([X - 0.35, r(b) - 0.14, b], [X + 4.35, r(b) - 0.14, b], [X + 4.35, r(a) - 0.14, a], [X - 0.35, r(a) - 0.14, a], 0x8f3a2c); } }
  }
  // Furniture of the street
  for (const p of L.props) { const s = S(Math.floor(p.x / 4), Math.floor(p.z / 4)), h = hash(Math.round(p.x * 9), Math.round(p.z * 9)), ry = Math.atan2(-DX[p.d], -DZ[p.d]); s.at(p.x, p.y, p.z, ry); prop(s, p, h); s.off(); }
  for (const l of L.lamps) if (l.kind === 'hang') { const s = S(Math.floor(l.x / 4), Math.floor(l.z / 4)); s.box(l.x, l.y + 0.2, l.z, 0.03, 0.7, 0.03, 0x20262c); s.cyl(l.x, l.y - 0.1, l.z, 0.17, 0.11, 0.3, 6, 0xffa640, { e: 2.6 }); s.cyl(l.x, l.y + 0.2, l.z, 0.24, 0.05, 0.14, 6, 0x2b3440); }

  temple(S(17, 33), 70, -9, 132); for (const [x, z] of [[58, 127], [82, 127], [62, 117.5], [78, 117.5]]) { const s = S(17, 31); s.cyl(x, -9, z, 0.9, 0.6, 0.6, 8, 0x3b4450); s.cyl(x, -8.4, z, 0.35, 0.3, 0.7, 7, 0x2b2420); s.cyl(x, -7.7, z, 0.5, 1.15, 0.6, 9, 0x2b2420); s.cyl(x, -7.2, z, 0.95, 0.8, 0.14, 9, 0xff8a2a, { e: 2.6 }); }
  const solid = solidMat(), wallI = iceMat(), topI = iceMat({ ceil: true }); solid.side = wallI.side = THREE.DoubleSide;
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; root.add(m); return m; };
  for (const k in solids) if (solids[k].size) add(solids[k].build(), solid);
  for (const [src, mat] of [[ices, wallI], [ceils, topI]]) for (const k in src) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(src[k], 3)); q.computeVertexNormals(); q.computeBoundingSphere(); q.boundingSphere.radius += 4; add(q, mat); }

  const sealM = {}; for (const k in seals) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(seals[k], 3)); q.computeVertexNormals(); q.computeBoundingSphere(); sealM[k] = add(q, wallI); }
  // The grid textures the shaders read.
  const gd = new Uint8Array(W * H * 4), fd = new Uint8Array(W * H * 4);
  const gt = new THREE.DataTexture(gd, W, H); gt.magFilter = gt.minFilter = THREE.LinearFilter;
  const ft = new THREE.DataTexture(fd, W, H);
  for (let i = 0; i < W * H; i++) fd[i * 4] = g.bld[i] ? 255 : 0; ft.needsUpdate = true;
  U.uGrid.value = gt; U.uFlag.value = ft; U.uGridS.value.set(W, H, CELL, 0);
  const sync = () => { for (let i = 0; i < W * H; i++) { gd[i * 4] = clamp(g.stress[i]) * 255; gd[i * 4 + 2] = clamp(g.raise[i]) * 255; } gt.needsUpdate = true; };
  sync();

  // Ways out: a shaft of daylight, a cage, a ring of stone.
  const shafts = {};
  const coneG = new THREE.CylinderGeometry(1, 1.5, 1, 20, 1, true);
  for (const e of L.exits) {
    const top = g.ceil[e.i], gl = glowMat(); gl.uniforms.uMode.value = 1; gl.uniforms.uA.value = 0.55;
    const m = new THREE.Mesh(coneG, gl); m.scale.set(1.25, top - e.y + 1, 1.25); m.position.set(e.x, e.y + (top - e.y) / 2, e.z); m.renderOrder = 5; root.add(m);
    const s = new Geo(); const c = e.ch === '%' ? 0x8a6a3a : 0x6b7580;
    for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.283; s.at(e.x + Math.cos(a) * 1.55, e.y, e.z + Math.sin(a) * 1.55, -a); s.box(0, 0, 0, 0.35, 0.22, 0.9, c); } s.off();
    if (e.ch === '%' || e.ch === '$') { for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(e.x + a, e.y, e.z + b, 0.12, 2.5, 0.12, 0x3a2c1e); s.box(e.x, e.y + 2.5, e.z, 2.2, 0.14, 2.2, e.ch === '$' ? PAL.copper : 0x6b4a2a); s.box(e.x, e.y + 0.02, e.z, 2, 0.08, 2, 0x5a4028); }
    if (e.ch === '@') for (let q = 0; q < 12; q++) s.box(e.x + 1.0, e.y + q * 0.5, e.z, 0.08, 0.06, 0.6, 0x9a6b42);
    s.box(e.x, e.y + 2.5, e.z, 0.05, Math.max(0.1, top - e.y - 2), 0.05, 0xc9b48a);
    root.add(new THREE.Mesh(s.build(), solid)); shafts[e.ch + (shafts[e.ch + '0'] ? '1' : '0')] = { mesh: m, e };
  }
  return { root, solid, sync, shafts, hideNear(s) { for (const k in L.sealed) if (L.sealed[k] === s && sealM[k]) sealM[k].visible = false; }, dispose() { root.traverse((o) => { if (o.geometry && o.geometry !== coneG) o.geometry.dispose(); }); gt.dispose(); ft.dispose(); } };
}

export function prop(s, p, h = 0.5) {
  const t = p.t;
  if (t === 'lamp') { const U2 = p.k === K.UNDER, F = p.k === K.FIRN, hh = F ? 2.3 : 3; s.cyl(0, 0, 0, 0.16, 0.1, 0.4, 6, 0x232b33); s.cyl(0, 0.4, 0, 0.05, 0.045, hh - 0.4, 6, 0x2f3942); s.box(0, hh - 0.1, 0.16, 0.06, 0.06, 0.4, 0x2f3942); s.cyl(0, hh - 0.42, 0.32, 0.1, 0.15, 0.34, 6, U2 ? 0x6fffc0 : 0xffa640, { e: 2.8 }); s.cyl(0, hh - 0.08, 0.32, 0.2, 0.03, 0.18, 6, U2 ? PAL.copperD : 0x232b33); s.cyl(0, hh + 0.02, 0.32, 0.16, 0.02, 0.1, 6, 0xdfe9ef); }
  else if (t === 'crates') { s.box(-0.12, 0, 0, 0.75, 0.62, 0.7, 0x8a6240); s.box(-0.12, 0.28, 0, 0.79, 0.08, 0.74, 0x5a3f28); s.box(0.42, 0, 0.18, 0.42, 0.4, 0.42, 0x7a5638); s.box(-0.1, 0.62, 0, 0.52, 0.4, 0.5, 0x99714a); s.box(-0.1, 1.02, 0, 0.54, 0.05, 0.52, 0xdfe9ef); }
  else if (t === 'bench') { s.box(0, 0.36, 0, 1.3, 0.07, 0.42, 0x7a5638); s.box(0, 0.5, -0.2, 1.3, 0.34, 0.06, 0x7a5638); for (const a of [-0.5, 0.5]) s.box(a, 0, 0, 0.08, 0.36, 0.4, 0x2b3440); s.box(0, 0.43, 0.02, 1.26, 0.06, 0.36, 0xe6eef2); }
  else if (t === 'cart') { s.box(0, 0.42, 0, 1.4, 0.4, 0.85, 0x7a3f36); s.box(0, 0.82, 0, 1.3, 0.1, 0.75, 0xe6eef2); for (const a of [-0.48, 0.48]) for (const b of [-0.46, 0.46]) { const n = 10, R = 0.31; for (let q = 0; q < n; q++) { const t0 = (q / n) * 6.2832, t1 = ((q + 1) / n) * 6.2832, P = (t, r, z) => [a + Math.cos(t) * r, R + Math.sin(t) * r, b + z]; for (const z of [-0.04, 0.04]) s.quad(P(t0, R * 0.72, z), P(t1, R * 0.72, z), P(t1, R, z), P(t0, R, z), 0x4c3524); s.quad(P(t0, R, -0.04), P(t1, R, -0.04), P(t1, R, 0.04), P(t0, R, 0.04), 0x2b2018); } s.box(a, 0.04, b, 0.05, R * 1.7, 0.05, 0x6b4a31); s.box(a, R - 0.025, b, R * 1.7, 0.05, 0.05, 0x6b4a31); } }
  else if (t === 'tent') { const c = 0x9aa78c; s.quad([-0.8, 0, 0.7], [0.8, 0, 0.7], [0.8, 1.3, 0], [-0.8, 1.3, 0], c); s.quad([0.8, 0, -0.7], [-0.8, 0, -0.7], [-0.8, 1.3, 0], [0.8, 1.3, 0], c); s.tri([-0.8, 0, -0.7], [-0.8, 0, 0.7], [-0.8, 1.3, 0], 0x7f8c73); s.tri([0.8, 0, 0.7], [0.8, 0, -0.7], [0.8, 1.3, 0], 0x55604c); s.box(0, 1.26, 0, 1.64, 0.08, 0.2, 0xe6eef2); }
  else if (t === 'pipe') { s.cyl(0, 0, 0, 0.34, 0.34, 1.0, 9, PAL.copper); s.cyl(0, 0.3, 0, 0.4, 0.4, 0.12, 9, PAL.copperD); s.cyl(0, 1.0, 0, 0.34, 0.1, 0.25, 9, 0xbfc6cc); s.box(0, 0.5, 0.36, 0.3, 0.3, 0.08, 0x2b3440); s.cyl(0.52, 0, 0.05, 0.12, 0.12, 2.4, 7, PAL.copper); }
}
// Containers: a chest, a cabinet, a desk.
export function containerGeo(type, under) {
  const s = new Geo(), w = under ? 0x3f6a5e : 0x7a4f30, d = under ? 0x2a443d : 0x50341f, br = 0xc39a4a;
  if (type === 'chest') { s.box(0, 0, 0, 1.0, 0.46, 0.56, w); s.box(0, 0.46, 0, 1.04, 0.24, 0.6, d, { t: 0.94, tz: 0.7 }); for (const a of [-0.36, 0.36]) s.box(a, 0, 0, 0.08, 0.72, 0.62, br); s.box(0, 0.36, 0.3, 0.16, 0.18, 0.06, br); }
  else if (type === 'cabinet') { s.box(0, 0, 0, 1.0, 1.85, 0.5, w); s.box(0, 1.85, 0, 1.1, 0.08, 0.58, d); for (const a of [-0.24, 0.24]) { s.box(a, 0.12, 0.26, 0.42, 0.72, 0.04, d); s.box(a, 0.94, 0.26, 0.42, 0.8, 0.04, d); s.box(a * 0.4, 0.9, 0.3, 0.05, 0.12, 0.05, br); } }
  else { s.box(0, 0.68, 0, 1.15, 0.08, 0.62, w); s.box(-0.4, 0, 0, 0.3, 0.68, 0.54, d); s.box(0.4, 0, 0, 0.3, 0.68, 0.54, d); for (const y of [0.14, 0.36]) for (const a of [-0.4, 0.4]) { s.box(a, y, 0.28, 0.24, 0.16, 0.03, w); s.box(a, y + 0.06, 0.31, 0.06, 0.04, 0.03, br); } s.box(0.2, 0.76, 0, 0.3, 0.04, 0.22, 0xe8dcc0); }
  return s.build();
}

// The front of the Furnace Hall: two pylons, a lit slot between them, and something seated on top with its eyes shut.
function temple(s, cx, y, z) {
  const ST = 0xc09a6c, SD = 0x8d6f50, DK = 0x1d1a1c, GD = 0xd9a441, BN = 0x8f1c18, course = (x, y0, zz, w, h, d, t = 1) => { const n = Math.max(1, Math.round(h / 2.6)); for (let q = 0; q < n; q++) { const k = 1 - (1 - t) * (q / n), k1 = 1 - (1 - t) * ((q + 1) / n); s.box(x, y0 + (h / n) * q, zz, w * k, h / n, d * k, mixCol(ST, SD, hash(q, Math.round(x), 3) * 0.7), { t: k1 / k, e: 0.34 * Math.exp(-Math.max(0, y0 + (h / n) * q - y - 4) / 15) }); } };
  course(cx, y + 5.2, z + 7, 26, 4.2, 12.5); // the base the pylons stand on
  for (const a of [-1, 1]) {
    const px = cx + a * 7.4; course(px, y + 5, z + 5, 8.6, 20, 10, 0.86); s.box(px, y + 25, z + 5, 8.4, 0.8, 9.6, GD); s.box(px, y + 25.8, z + 5, 7.9, 1.6, 9.2, SD); for (let q = 0; q < 7; q++) s.box(px - 3.4 + q * 1.13, y + 27.4, z + 0.8, 0.6, 0.8, 0.6, ST);
    for (const b of [-1, 1]) { const bx = px + b * 1.9, bz = z - 0.42; s.box(bx, y + 22.6, bz, 2.4, 0.16, 0.16, 0x3a2a1c); s.quad([bx - 1.05, y + 8, bz], [bx + 1.05, y + 8, bz], [bx + 1.0, y + 22.6, bz + 0.55], [bx - 1.0, y + 22.6, bz + 0.55], BN, 0.35); s.box(bx, y + 15.4, bz - 0.06 + 0.2, 0.9, 0.16, 0.05, GD); s.ball(bx, y + 17.2, bz + 0.2, 0.55, GD, { sy: 1 }); s.box(bx, y + 17.12, bz - 0.36, 0.9, 0.1, 0.05, DK); }
    for (let q = 0; q < 5; q++) s.box(px, y + 6.4 + q * 3.7, z - 0.16 + q * 0.12, 8.2 - q * 0.25, 0.24, 0.3, GD);
    course(cx + a * 15.5, y + 0, z + 8, 8, 14, 9, 0.8); s.box(cx + a * 15.5, y + 14, z + 8, 7.2, 0.8, 8, SD); s.cyl(cx + a * 15.5, y + 14.8, z + 6, 0.7, 1.5, 0.9, 8, 0x2b2420); s.cyl(cx + a * 15.5, y + 15.6, z + 6, 1.3, 1.1, 0.3, 8, 0xff8a2a, { e: 2.4 });
    // the two that guard the door
    const gx = cx + a * 4.6, gz = z - 2.4; s.box(gx, y, gz, 1.7, 1.5, 1.9, SD); s.box(gx, y + 1.5, gz + 0.2, 1.4, 1.7, 1.2, ST); s.box(gx, y + 3.2, gz + 0.3, 1.7, 1.9, 1.0, ST, { t: 0.8 }); s.box(gx, y + 1.5, gz - 0.6, 1.2, 1.1, 0.7, ST); s.ball(gx, y + 5.7, gz + 0.2, 0.55, ST, { sy: 1.25 }); s.box(gx, y + 5.6, gz - 0.36, 0.6, 0.07, 0.08, DK); s.cyl(gx, y + 6.1, gz + 0.2, 0.62, 0.3, 0.9, 7, GD);
  }
  s.box(cx, y + 5, z + 6, 6.4, 21, 8.6, DK); for (let q = 0; q < 6; q++) s.box(cx - 2.6 + q * 1.04, y + 6, z + 1.62, 0.1, 18, 0.1, 0x7a2018, { e: 0.35 }); for (let q = 0; q < 12; q++) s.box(cx, y + 7 + q * 1.45, z + 1.62, 5.6, 0.08, 0.1, 0x7a2018, { e: 0.3 }); s.box(cx, y + 5.6, z + 1.5, 0.42, 17, 0.12, 0xff7a24, { e: 2.6 }); s.box(cx, y + 21.5, z + 1.4, 3, 0.3, 0.3, GD, { e: 0.3 });
  // The seated one
  const b = 0x7a6248, yy = y + 26; course(cx, yy - 0.6, z + 8, 13, 3.2, 8); s.box(cx, yy + 2.6, z + 10, 7, 9.5, 3.4, SD, { t: 0.8 }); s.box(cx, yy + 2.6, z + 7, 5.2, 2.2, 4.4, b); s.box(cx, yy + 4.6, z + 8.4, 4.8, 5.2, 2.8, b, { t: 0.74 }); for (const a of [-1, 1]) { s.box(cx + a * 2.5, yy + 4.2, z + 7.4, 1.2, 4.2, 1.6, b, { t: 0.9 }); s.box(cx + a * 1.6, yy + 2.8, z + 5.2, 1.5, 1.0, 2.6, b); s.box(cx + a * 1.6, yy, z + 4.2, 1.4, 3.4, 1.3, b); }
  s.ball(cx, yy + 11.2, z + 8, 1.7, b, { sy: 1.3, d: 2 }); s.cyl(cx, yy + 12.2, z + 8, 1.9, 1.2, 2.2, 9, GD); for (let q = 0; q < 9; q++) { const a = q / 9 * 6.283; s.box(cx + Math.cos(a) * 1.5, yy + 14.2, z + 8 + Math.sin(a) * 1.5, 0.3, 1.1, 0.3, GD, { t: 0.2 }); } s.box(cx, yy + 11.2, z + 6.3, 1.9, 0.13, 0.2, 0xff8a2a, { e: 1.6 });
}
