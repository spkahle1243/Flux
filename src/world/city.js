// Turns the text map into today's city: heights, walls, shifted tunnels, loot spots.
// Buildings never move. The ice does.
import { CITY, PLACES } from '../data/places.js';
import { Grid, CELL, K, DX, DZ } from './grid.js';
import { rng, hash, noise3, clamp } from '../core/math.js';

export const ROOF = 10.6; // street fronts stop here and the gables begin
export const LEVEL = {
  [K.FIRN]: { y: 10, h: 5.6 }, [K.HIGH]: { y: 0, h: 31 }, [K.UNDER]: { y: -9, h: 8 }, [K.HEARTH]: { y: -14, h: 24 },
};
const CH = { ':': K.FIRN, '.': K.HIGH, '_': K.UNDER, '=': K.HEARTH };
const rowKind = (z) => (z < 7 ? K.FIRN : z < 26 ? K.HIGH : z < 37 ? K.UNDER : K.HEARTH);
const isB = (c) => /[A-Za-z]/.test(c);

export function layCity({ seed = 1, day = 1, flux = 'normal' } = {}) {
  const H = CITY.length, W = CITY[0].length, g = new Grid(W, H);
  const r = rng(seed * 7919 + day * 104729);
  const c = (x, z) => (g.inside(x, z) ? CITY[z][x] : '#');
  const out = { grid: g, W, H, exits: [], places: {}, containers: [], piles: [], lamps: [], props: [], sealed: {}, doors: [], flux, day };

  const openGroups = {};
  for (const d of '123456') openGroups[d] = r.chance(0.6);
  out.openGroups = openGroups;

  let sealId = 0; const sealOf = {};
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = c(x, z), i = g.i(x, z); let k = K.ICE, y = 0, h = 4;
    if (CH[ch] !== undefined) { k = CH[ch]; y = LEVEL[k].y; h = LEVEL[k].h; if (k === K.UNDER && z >= 28 && z <= 35) h = z < 33 ? 40 : 24; }
    else if (ch === '~') g.gulf[i] = 1;
    else if (ch >= '1' && ch <= '6') { if (openGroups[ch]) { k = rowKind(z); y = LEVEL[k].y; h = 4.2; } }
    else if (ch === '!') { y = LEVEL[K.UNDER].y; h = 6; if (flux === 'long') k = K.UNDER; }
    else if (ch === '?') { const left = sealOf[g.i(x - 1, z)]; const id = left || ++sealId; sealOf[i] = id; (out.sealed[id] ||= { cells: [], open: false }).cells.push(i); y = LEVEL[rowKind(z)].y; h = 3.4; (out.sealOf ||= {})[i] = id; }
    else if (ch === '&') { k = rowKind(z); y = LEVEL[k].y + 4.6; h = (k === K.UNDER ? 40 : LEVEL[k].h) - 4.6; }
    else if ('@%*$'.includes(ch)) { k = rowKind(z); y = LEVEL[k].y; h = LEVEL[k].h; out.exits.push({ ch, i, x: g.cx(i), z: g.cz(i), y }); }
    else if (ch === '/') k = K.TUNNEL;
    else if (isB(ch)) { const L = ch.toUpperCase(); k = rowKind(z); y = LEVEL[k].y; h = k === K.FIRN ? 3.3 : 4.4; if (k === K.HIGH) { g.roof[i] = y + ROOF; g.sky[i] = y + LEVEL[k].h; } g.bld[i] = L; (out.places[L] ||= { key: L, ...PLACES[L], cells: [], doors: [] }).cells.push(i); }
    g.kind[i] = k; g.floor[i] = y; g.ceil[i] = y + h;
  }
  // Stairs: straighten each vertical run between the floors at its two ends.
  for (let x = 0; x < W; x++) for (let z = 0; z < H; z++) {
    if (c(x, z) !== '/' || c(x, z - 1) === '/') continue;
    let e = z; while (c(x, e + 1) === '/') e++;
    const a = g.floor[g.i(x, z - 1)], b = g.floor[g.i(x, e + 1)], n = e - z + 1;
    for (let q = z; q <= e; q++) {
      const i = g.i(x, q), h0 = a + (b - a) * ((q - z) / n), h1 = a + (b - a) * ((q - z + 1) / n);
      g.ramp[i] = { axis: 'z', h0, h1 }; g.floor[i] = (h0 + h1) / 2; g.ceil[i] = Math.max(h0, h1) + (z > 20 && z < 26 ? 31 : 5);
      if (z > 20 && z < 26) g.ceil[i] = 31 - (q - z) * 2.5;
    }
  }
  // Building walls and doorways.
  for (const p of Object.values(out.places)) for (const i of p.cells) {
    const x = i % W, z = Math.floor(i / W), door = c(x, z) === c(x, z).toLowerCase();
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], nz = z + DZ[d], n = c(nx, nz);
      if (n.toUpperCase() === p.key || n === '#') continue;
      const ni = g.i(nx, nz), y = g.floor[i];
      const top = g.kind[i] === K.FIRN ? y + 3.5 : g.kind[i] === K.HIGH ? y + ROOF : y + LEVEL[g.kind[i]].h;
      const mx = (x + 0.5 + DX[d] * 0.5) * CELL, mz = (z + 0.5 + DZ[d] * 0.5) * CELL;
      const seg = (a, b, y0, y1) => (DX[d] ? g.addBox(mx - 0.16, y0, mz + a, mx + 0.16, y1, mz + b, 'bld') : g.addBox(mx + a, y0, mz - 0.16, mx + b, y1, mz + 0.16, 'bld'));
      if (door && n !== '?') {
        seg(-2, -0.85, y, top); seg(0.85, 2, y, top); seg(-0.85, 0.85, y + 2.5, top);
        p.doors.push({ i, out: ni, d, x: mx, z: mz, y }); out.doors.push(ni);
      } else { seg(-2, 2, y, top); g.walls.add(i + ',' + d); g.walls.add(ni + ',' + ((d + 2) % 4)); }
    }
  }
  // Today's ice: spurs that fill street cells, never cutting anything off.
  const home = out.exits.find((e) => e.ch === '@').i;
  const before = g.flood(home), keep = [];
  for (let i = 0; i < W * H; i++) if (before[i]) keep.push(i);
  const free = keep.filter((i) => '.:_'.includes(CITY[Math.floor(i / W)][i % W]) && !out.doors.includes(i) && !out.exits.some((e) => Math.abs((e.i % W) - (i % W)) + Math.abs(Math.floor(e.i / W) - Math.floor(i / W)) < 3));
  r.shuffle(free);
  let spurs = 0; out.spurs = [];
  for (const i of free) {
    if (spurs >= 13) break;
    const k = g.kind[i]; g.kind[i] = K.ICE;
    const now = g.flood(home);
    if (keep.every((j) => j === i || now[j] || out.spurs.includes(j))) { spurs++; out.spurs.push(i); } else g.kind[i] = k;
  }
  out.reach = g.flood(home);

  // How sound is each ceiling today?  blue < .45 < white < .75 < weeping
  for (let i = 0; i < W * H; i++) {
    const k = g.kind[i];
    if (k === K.ICE || g.bld[i] || k === K.HEARTH) { g.stress[i] = 0; continue; }
    const n = noise3((i % W) * 0.33 + day * 3.7, Math.floor(i / W) * 0.33, seed % 997) * 0.8 + r() * 0.28;
    let s = n < 0.52 ? n * 0.6 : n < 0.74 ? 0.46 + (n - 0.52) * 1.1 : 0.77 + (n - 0.74) * 0.6;
    const nearExit = out.exits.some((e) => Math.hypot(g.cx(i) - e.x, g.cz(i) - e.z) < 9);
    g.stress[i] = nearExit ? Math.min(s, 0.3) : clamp(s, 0.04, 0.93);
  }

  // Loot spots inside buildings: against walls, always the same ones.
  for (const p of Object.values(out.places)) {
    const spots = [];
    for (const i of p.cells) {
      const x = i % W, z = Math.floor(i / W);
      if (c(x, z) === c(x, z).toLowerCase()) continue;
      for (let d = 0; d < 4; d++) if (c(x + DX[d], z + DZ[d]).toUpperCase() !== p.key) spots.push({ i, d, o: hash(i, d, 5) });
    }
    spots.sort((a, b) => a.o - b.o);
    const used = new Set(); let n = 0;
    for (const s of spots) {
      if (n >= p.n) break; if (used.has(s.i)) continue; used.add(s.i);
      const side = (hash(s.i, s.d, 9) - 0.5) * 1.6;
      const x = g.cx(s.i) + DX[s.d] * 1.46 + (DZ[s.d] ? side : 0), z = g.cz(s.i) + DZ[s.d] * 1.46 + (DX[s.d] ? side : 0);
      const type = ['chest', 'cabinet', 'desk'][Math.floor(hash(s.i, 3, 3) * 3)];
      out.containers.push({ id: p.key + n, place: p.key, type, i: s.i, d: s.d, x, z, y: g.floor[s.i], table: p.loot, layer: g.kind[s.i] });
      const w = type === 'cabinet' ? 0.55 : 0.6, t = 0.36, hh = type === 'cabinet' ? 1.9 : 0.8;
      g.addBox(x - (DX[s.d] ? t : w), g.floor[s.i], z - (DX[s.d] ? w : t), x + (DX[s.d] ? t : w), g.floor[s.i] + hh, z + (DX[s.d] ? w : t), 'prop');
      n++;
    }
  }
  // Loose salvage the moving ice has turned up today.
  const pile = (i, table, tag) => { const a = r() * 6.28, q = 0.4 + r() * 1.1; out.piles.push({ id: 'p' + out.piles.length, i, x: g.cx(i) + Math.cos(a) * q, z: g.cz(i) + Math.sin(a) * q, y: g.floor[i], table, layer: g.kind[i], tag }); };
  const cand = keep.filter((i) => g.kind[i] !== K.ICE && !g.bld[i] && !g.ramp[i] && g.kind[i] !== K.HEARTH && !out.exits.some((e) => e.i === i));
  r.shuffle(cand);
  const want = { [K.FIRN]: 6, [K.HIGH]: 9, [K.UNDER]: 7 };
  for (const i of cand) if (want[g.kind[i]]-- > 0) pile(i, 'street');
  for (let i = 0; i < W * H; i++) {
    const ch = CITY[Math.floor(i / W)][i % W];
    if (ch === '&' && hash(i, day >> 1, 2) < 0.4) pile(i, 'high', 'roof');
    if (ch === '4' && g.kind[i] && r.chance(0.4)) pile(i, 'rich');
  }
  for (const s of Object.values(out.sealed)) s.cells.forEach((i) => out.piles.push({ id: 'p' + out.piles.length, i, x: g.cx(i), z: g.cz(i), y: g.floor[i], table: 'sealed', layer: rowKind(Math.floor(i / W)), tag: 'sealed' }));

  // Fire in front of the temple.
  for (const [x, z] of [[58, 127], [82, 127], [54.5, 137], [85.5, 137], [62, 117.5], [78, 117.5]]) out.lamps.push({ x, y: z > 130 ? 7.5 : -6, z, hue: 'fire', pow: 1.5, r: z > 130 ? 24 : 17, kind: 'fire' });
  out.lamps.push({ x: 70, y: 2, z: 127, hue: 'fire', pow: 1.1, r: 26, kind: 'none', steady: true }, { x: 70, y: 17, z: 124, hue: 'fire', pow: 0.9, r: 30, kind: 'none', steady: true });
  for (const [x, z] of [[58, 127], [82, 127], [62, 117.5], [78, 117.5]]) g.addBox(x - 0.9, -9, z - 0.9, x + 0.9, -7, z + 0.9, 'prop');
  // Street furniture and lamps, against walls and out of the middle of the road.
  for (let i = 0; i < W * H; i++) {
    const k = g.kind[i]; if (k === K.ICE || k === K.TUNNEL || k === K.HEARTH) continue;
    const x = i % W, z = Math.floor(i / W), ch = c(x, z), h0 = hash(i, 77, 1);
    if (g.bld[i]) { if (ch === ch.toLowerCase() || h0 < 0.5) out.lamps.push({ x: g.cx(i), y: g.ceil[i] - 0.9, z: g.cz(i), hue: 'gold', pow: k === K.UNDER ? 1.0 : 1.35, kind: 'hang' }); continue; }
    if (out.doors.includes(i) || ch === '&' || out.exits.some((e) => e.i === i)) continue;
    const ds = [0, 1, 2, 3].filter((d) => { const n = c(x + DX[d], z + DZ[d]); return n === '#' || n === '~' || (isB(n) && g.walls.has(i + ',' + d)); });
    if (!ds.length) continue;
    const d = ds[Math.floor(hash(i, 7, 4) * ds.length)], px = g.cx(i) + DX[d] * 1.45, pz = g.cz(i) + DZ[d] * 1.45;
    if (h0 < 0.2) {
      out.props.push({ t: 'lamp', x: px, z: pz, y: g.floor[i], d, k });
      out.lamps.push({ x: px - DX[d] * 0.3, y: g.floor[i] + (k === K.FIRN ? 2.3 : 3), z: pz - DZ[d] * 0.3, hue: k === K.UNDER ? 'green' : 'gold', pow: 1, kind: 'post' });
      g.addBox(px - 0.12, g.floor[i], pz - 0.12, px + 0.12, g.floor[i] + 3, pz + 0.12, 'prop');
    } else if (h0 < 0.36) {
      const t = k === K.FIRN ? (h0 < 0.28 ? 'crates' : 'tent') : k === K.UNDER ? (h0 < 0.28 ? 'pipe' : 'crates') : h0 < 0.26 ? 'bench' : h0 < 0.31 ? 'crates' : 'cart';
      out.props.push({ t, x: px - DX[d] * 0.15, z: pz - DZ[d] * 0.15, y: g.floor[i], d, k, i });
      const s = t === 'cart' ? 0.75 : 0.55, hh = t === 'bench' ? 0.5 : t === 'tent' ? 1.3 : 1.05;
      g.addBox(px - s, g.floor[i], pz - s, px + s, g.floor[i] + hh, pz + s, 'prop');
    }
  }
  return out;
}
