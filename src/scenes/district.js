// Dresses the map. Reads the same grid the rules use and builds streets out of carved parts.
import { layCity } from '../world/city.js';
import { CELL, DX, DZ, K } from '../world/grid.js';
import { CITY } from '../data/places.js';
import { hash, noise3 } from '../core/math.js';
const G = 4.2, F = 3.2, pick = (a, h) => a[Math.floor(h * a.length) % a.length];
// Limewash colours, worked out from the references: earth, ash, faded rose, old moss
const WASH = [[1.04, 0.98, 0.88], [1.10, 0.94, 0.76], [0.86, 0.90, 0.92], [1.06, 0.84, 0.76], [0.86, 0.92, 0.80], [0.78, 0.80, 0.84], [1.12, 1.06, 0.96]];
const tint = (h, q = 1) => { const w = WASH[Math.floor(h * WASH.length) % WASH.length]; return [w[0] * q, w[1] * q, w[2] * q, (h * 7.13) % 1]; };
export function dressHigh(S, city) {
  const g = city.grid, W = city.W, H = city.H, lamps = [], ch = (x, z) => (g.inside(x, z) ? CITY[z][x] : '#'), high = (x, z) => g.inside(x, z) && g.kind[g.i(x, z)] === K.HIGH;
  const edges = {}, ice = new Set();
  for (let z = 11; z < 27; z++) for (let x = 0; x < W; x++) {
    const i = g.i(x, z); if (!high(x, z) || g.bld[i]) continue; const X = g.cx(i), Z = g.cz(i), y = g.floor[i];
    S.add('floor', X, y, Z, (Math.floor(hash(x, z, 3) * 4) * Math.PI) / 2);
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], nz = z + DZ[d], ni = g.inside(nx, nz) ? g.i(nx, nz) : -1, nk = ni < 0 ? K.ICE : g.kind[ni], px = X + DX[d] * 2, pz = Z + DZ[d] * 2, yaw = Math.atan2(-DX[d], -DZ[d]);
      if (ni >= 0 && g.gulf[ni]) { S.add('balustrade', px - DX[d] * 0.1, y, pz - DZ[d] * 0.1, yaw + Math.PI); S.add('seawall', px + DX[d] * 0.35, y - 11.35, pz, yaw + Math.PI); if ((x + z) % 3 === 0) S.add('urn', px, y + 1.3, pz + 2, 0); continue; }
      const b = ni >= 0 ? g.bld[ni] : null, frozen = nk === K.ICE && !city.spurs.includes(ni) && !(ni >= 0 && city.sealOf?.[ni]) && hash(Math.floor((x + nx) / 2 / 2), Math.floor((z + nz) / 2 / 2), 21) < 0.74;
      if (b || frozen) { const key = `${d}|${DX[d] ? px : pz}`; (edges[key] ||= []).push({ x, z, d, px, pz, yaw, y, owner: b || '#', door: !!b && city.places[b].doors.some((q) => q.i === ni && q.out === i), s: DX[d] ? z : x, i }); }
      if (nk === K.ICE && ni >= 0 && !ice.has(ni)) { ice.add(ni); }
      else if (g.ramp[ni]) { /* stairs are laid below */ }
    }
  }
  const front = (run, a, n) => { // one house: n bays wide
    const e0 = run[a], h = hash(e0.px * 3.1, e0.pz * 1.7, e0.d + 1), h2 = hash(e0.pz, e0.px, 8), own = e0.owner !== '#' ? e0.owner.charCodeAt(0) / 7.3 % 1 : h, flip = e0.d === 1 || e0.d === 0 ? 1 : 1, cells = run.slice(a, a + n), stone = own < 0.24, plaster = own >= 0.24 && own < 0.46, t = tint(own * 3.7 % 1), ups = own < 0.2 ? 2 : h2 < 0.35 ? 3 : 2, rightOf = (e) => [Math.cos(e.yaw), -Math.sin(e.yaw)];
    let out = 0, y = e0.y; const put = (name, e, o, yy, lat = 0, s = 1) => { const nx = Math.sin(e.yaw), nz = Math.cos(e.yaw), [rx, rz] = rightOf(e); S.add(name, e.px + nx * o + rx * lat, yy, e.pz + nz * o + rz * lat, e.yaw, s, t); };
    cells.forEach((e, q) => { const r = hash(e.px, e.pz, 31); put(e.door ? 'g_open' : e.owner === '#' && r < 0.16 ? 'g_niche' : r < 0.36 ? 'g_door' : r < 0.7 ? 'g_window' : 'g_window2', e, 0, y); if (r > 0.45 || q === 0) put('drift' + (r > 0.7 ? 1 : 0), e, 0.05, y); });
    y += G; let timber = false, wall = 0; const kinds = ['u_timber', 'u_timberx', 'u_timberk', 'u_twin'];
    for (let f = 0; f < ups; f++) { const style = stone ? 'u_stone' : plaster && f < ups - 1 ? 's' : 't'; cells.forEach((e, q) => { const r = hash(e.px + f * 3, e.pz, 41 + f); put(stone ? 'u_stone' : style === 's' ? (r < 0.5 ? 'u_plaster' : 'u_plaster1') : f === 0 && r < 0.20 && n > 1 ? 'u_oriel' : pick([kinds[Math.floor(own * 40) % 4], kinds[Math.floor(own * 40 + f) % 4], 'u_twin'], r), e, out, y); }); timber = style === 't'; wall = out + (timber ? 0.38 : 0); if (timber) out += 0.38; y += F; }
    const mid = cells[Math.floor((n - 1) / 2)], s = h > 0.5 ? '_s' : '', lone = cells[0];
    if (n === 1) put('r_gable' + s, lone, wall - 0.38, y); else if (n === 2) { if (stone) put('r_crow', mid, wall, y, 2); else if (h2 < 0.55) put('r_gable8', mid, wall - 0.38, y, 2); else cells.forEach((e, q) => put(q ? 'r_dormer' + s : 'r_eave' + s, e, wall, y)); } else cells.forEach((e, q) => put(q % 2 ? 'r_dormer' + s : 'r_eave' + s, e, wall, y));
    if (h2 > 0.2) put('chimney', cells[n - 1], wall - 2.6, y + (n > 2 ? 4 : 4.4), 1.2);
    if (h > 0.62 && n > 1) put('banner', cells[0], wall + 0.05, y - 0.5, 2, 1);
    else if (h < 0.2) put('banner', cells[0], out > 0 ? 0.4 : 0.05, e0.y + G + 5.4, -2 + 0.0);
  };
  for (const run0 of Object.values(edges)) { // order along each wall's own left-to-right, then cut into houses
    const dir = Math.cos(run0[0].yaw) - Math.sin(run0[0].yaw) > 0 ? 1 : -1; const run = run0.sort((a, b) => (a.s - b.s) * dir); let a = 0;
    while (a < run.length) { let e = a + 1; while (e < run.length && Math.abs(run[e].s - run[e - 1].s) === 1 && run[e].owner === run[a].owner) e++; const len = e - a; let p = a; while (p < e) { const left = e - p, h = hash(run[p].px, run[p].pz, 55); let n = left <= 2 ? left : left === 4 ? 2 : h < 0.3 ? 1 : h < 0.75 ? 2 : 3; if (left - n === 1 && left > 2 && n < 3) n = Math.min(left, n + 1); front(run, p, n); p += n; }
      for (const q of [run[a], run[e - 1]]) if (run[a].owner !== '#') { const end = q === run[a] ? -2 : 2, c = Math.cos(q.yaw), s = -Math.sin(q.yaw); S.add('quoin', q.px + c * end, q.y, q.pz + s * end, q.yaw, [1, 1, 1]); } a = e; }
  }
  // the ice the city stands in: solid trunks behind every front and in every street it has claimed
  for (let z = 7; z < 28; z++) for (let x = 0; x < W; x++) { const i = g.i(x, z), r = g.ramp[i]; if (!r) continue; const up = r.h1 > r.h0, dh = Math.abs(r.h1 - r.h0); S.add('stair4', g.cx(i), Math.min(r.h0, r.h1), g.cz(i), up ? Math.PI : 0, [1, dh, 1]); for (const d of [0, 2]) { const ni = g.i(x + DX[d], z); if (g.kind[ni] === K.ICE) ice.add(ni); } }
  const deep = new Set(ice); for (const i of ice) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const x = (i % W) + a, z = Math.floor(i / W) + c; if (z > 5 && z < 30 && x >= 3 && g.inside(x, z) && g.kind[g.i(x, z)] === K.ICE && !g.gulf[g.i(x, z)]) deep.add(g.i(x, z)); }
  for (const i of deep) { const x = i % W, z = Math.floor(i / W), h = hash(x, z, 71), spur = city.spurs.includes(i), front = Object.values(edges).some((r) => r.some((e) => Math.abs(e.x + DX[e.d] - x) < 0.5 && Math.abs(e.z + DZ[e.d] - z) < 0.5)); const b = front ? 1.5 : 0; let ox = 0, oz = 0; if (front) for (let d = 0; d < 4; d++) if (high(x + DX[d], z + DZ[d])) { ox -= DX[d] * b; oz -= DZ[d] * b; } S.add('icecol' + Math.floor(h * 3), g.cx(i) + ox, -0.3, g.cz(i) + oz, h * 40, [front ? 0.86 : 1.02, spur ? 0.62 + h * 0.25 : 0.95 + h * 0.25, front ? 0.86 : 1.02]); if (spur) S.add('shards', g.cx(i) + 2.4 - h * 4.8, 0, g.cz(i) + 2.3, h * 9, 0.8); }
  for (let z = 6; z < 30; z += 2) for (let x = 3; x < W + 8; x += 2) { const i = g.inside(x, z) ? g.i(x, z) : -1; let near = 9; for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) if (high(x + a, z + c)) near = Math.min(near, Math.max(Math.abs(a), Math.abs(c))); if (near < 2 || near > 5 || (i >= 0 && (g.kind[i] !== K.ICE || g.gulf[i]))) continue; const h = hash(x, z, 73); S.add('icecol' + Math.floor(h * 3), x * 4 + 2, -4, z * 4 + 2, h * 50, [2.1 + h * 0.4, 1.25 + h * 0.5, 2.1 + h * 0.4]); }
  // ridges and roofs over the block houses
  for (const p of Object.values(city.places)) { const c0 = p.cells[0]; if (g.kind[c0] !== K.HIGH) continue; const xs = p.cells.map((i) => i % W), zs = p.cells.map((i) => Math.floor(i / W)), x0 = Math.min(...xs) * 4, x1 = Math.max(...xs) * 4 + 4, z0 = Math.min(...zs) * 4, z1 = Math.max(...zs) * 4 + 4; if (x1 - x0 < 8) continue; S.add('snowroof', (x0 + x1) / 2, G + F * 2 + 3.4, (z0 + z1) / 2, 0, [(x1 - x0 - 5) / 4, 1, (z1 - z0 - 5) / 4]); }
  for (const l of city.lamps) if (l.y > -1 && l.y < 8 && l.z > 44 && l.z < 108) lamps.push({ x: l.x, y: l.y, z: l.z, r: l.kind === 'hang' ? 8 : 13, c: [1, 0.60, 0.30], p: l.kind === 'hang' ? 3.2 : 5 });
  for (const q of city.props) { if (q.y < -1 || q.y > 5 || q.z < 44) continue; const yaw = Math.atan2(-DX[q.d], -DZ[q.d]); if (q.t === 'lamp') S.add('lamp', q.x, q.y, q.z, yaw + Math.PI / 2); else if (['cart', 'bench', 'crates'].includes(q.t)) S.add(q.t, q.x, q.y, q.z, yaw + (hash(q.x, q.z) - 0.5) * 0.5); }
  for (const e of Object.values(edges).flat()) if (hash(e.px, e.pz, 91) < 0.10) S.add('heap', e.px + Math.sin(e.yaw) * 0.7, e.y, e.pz + Math.cos(e.yaw) * 0.7, hash(e.px, 3) * 6);
  // The ice over it all
  return lamps;
}
// The drowned half of the city: terraces climbing to the cathedral, and a viaduct out to it.
export function dressGorge(S) {
  const lamps = [], FL = -62, town = (cx, cz, rx, rz, levels, rise, y0, face, seed, top = 'cathedral', span = 5.0) => {
    for (let l = 0; l < levels; l++) {
      const f = 1 - Math.pow(l / (levels + 0.5), 1.1), y = y0 + rise * l, per = Math.PI * (rx + rz) * f, n = Math.max(8, Math.round((per * span) / 6.283 / 11.6));
      for (let i = 0; i < n; i++) { const a = face - span / 2 + (span * (i + 0.5)) / n, wob = 1 + 0.07 * Math.sin(a * 3 + seed + l) + 0.04 * Math.sin(a * 7 + l * 2), x = cx + Math.cos(a) * rx * f * wob, z = cz + Math.sin(a) * rz * f * wob, yaw = Math.atan2(Math.cos(a) * rz, Math.sin(a) * rx); const h = hash(i, l, seed);
        if (l > 0) S.add(h < 0.82 ? 'terrace' : 'rock2', x, y - 11, z, yaw, h < 0.82 ? [1.08, 1, 1] : [0.4, 0.45, 0.6], null, { far: 1 }); else S.add('rock' + (i % 3), x, y - 34, z, yaw, [0.62, 1.05, 1], null, { far: 1 });
        if (h > 0.90) S.add('tower' + (i % 3), x - Math.cos(a) * 2, y, z - Math.sin(a) * 2, yaw, 0.8 + h * 0.3, null, { far: 1 });
        const depth = (rx * (f - (1 - Math.pow(Math.min(levels, l + 1) / (levels + 0.5), 1.1)))), rows = Math.max(1, Math.round(depth / 11)); for (let q = 0; q < rows; q++) for (const o of [-0.25, 0.25]) { const k = hash(i * 2 + o * 4, l * 9 + q, seed + 3); if (k < 0.10) continue; const ff = 1 - (6 + q * 10.5) / (rx * f), aa = a + (o * span) / n, w2 = wob * ff, xx = cx + Math.cos(aa) * rx * f * w2, zz = cz + Math.sin(aa) * rz * f * w2; S.add('house' + Math.floor(k * 5.999), xx, y + (k - 0.5), zz, yaw + (k > 0.72 ? Math.PI / 2 : 0) + (hash(k, l) - 0.5) * 0.45, 0.82 + hash(k, i) * 0.34, tint(hash(i, q, l + seed), 0.95), { far: 1 }); }
        if (h < 0.10) S.add('icicle' + (i % 2), x * 0.9 + cx * 0.1, 96 + h * 60, z, h * 60, 1.6 + h * 8, null, { far: 1 }); }
    }
    const yt = y0 + rise * (levels - 1) + 1; if (top) S.add(top, cx, yt, cz, top === 'cathedral' ? Math.atan2(Math.cos(face), Math.sin(face)) : 0, top === 'cathedral' ? 1.25 : 1.2, null, { far: 1 });
  };
  town(-178, 44, 104, 92, 7, 14.5, FL + 14, 0.12, 7); town(-104, 196, 64, 56, 4, 11, FL + 22, -1.15, 12, 'tower2'); town(-84, -92, 60, 52, 4, 12, FL + 24, 1.0, 19, 'tower1'); town(-330, 170, 110, 90, 5, 13, FL + 14, -0.35, 27, 'cathedral');
  { const ax = -2.5, az = 66, bx = -92, bz = 56, n = Math.round(Math.hypot(bx - ax, bz - az) / 14), yaw = Math.atan2(-(bz - az), bx - ax); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; S.add('viaduct', ax + (bx - ax) * t, -1.2 - 46, az + (bz - az) * t, yaw, 1, null, { far: i > 1 ? 1 : 0 }); } }
  for (let z = -120; z < 260; z += 17) if (z < 40 || z > 96) for (let q = 0; q < 3; q++) S.add('rock' + (Math.floor(hash(z, q) * 3) % 3), 6 + hash(z, q, 4) * 8, FL - 6 + q * 33, z, -Math.PI / 2 + (hash(q, z) - 0.5) * 0.4, [0.75, 1.02, 1.3], null, { far: 1 });
  for (let i = 0; i < 90; i++) { const a = hash(i, 5) * 6.283, r = Math.sqrt(hash(i, 6)) * 290; const x = -175 + Math.cos(a) * r, z = 60 + Math.sin(a) * r; if (x > -14) continue; S.add('icicle' + (i % 3), x, 118 - r * 0.10 + hash(i, 8) * 8, z, hash(i, 9) * 6, 1.4 + hash(i, 7) * 2.6, null, { far: 1 }); }
  S.add('vault', -190, FL - 6, 60, 0, 1, null, { far: 1 }); S.add('bed', -200, FL - 3, 60, 0, 1, null, { far: 1 }); S.add('river', -200, FL - 3, 60, 0, 1, null, { far: 1 });
  return lamps;
}
export { layCity };
