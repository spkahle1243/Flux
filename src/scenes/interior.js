// Inside the buildings. Every enterable building gets a plan (rooms, doorways, stairs, what was left in each room)
// and, when you come near, walls, floors and ceilings built from that plan. Everything here is in the building's own frame:
// x along the front, z towards the street (the front wall is at +z), y absolute.
import { hash } from '../core/math.js';
import { TRADES } from './arch.js';
// footprint and height of each piece of furniture: width (x), depth (z), height
export const ITEM = { barrel: [0.72, 0.72, 0.87], oven: [1.9, 1.5, 1.8], table: [2.2, 0.9, 0.9], longtable: [4.2, 1.0, 0.9], stool: [0.45, 0.45, 0.5], bedstead: [1.1, 2.1, 1.0], shelf: [1.6, 0.45, 2.0], shelf2: [1.6, 0.45, 2.0], hearth: [2.5, 0.9, 1.9], chest: [1.0, 0.62, 0.7], cupboard: [1.35, 0.6, 2.2], counter: [3.1, 0.8, 1.1], anvil: [0.75, 0.55, 0.9], pew: [3.0, 0.5, 1.0], altar: [2.5, 1.2, 1.2], rack: [1.9, 0.8, 1.3], sacks: [1.4, 1.4, 0.8], cauldron: [0.9, 0.9, 0.7], loom: [1.8, 0.9, 1.9], crates: [2.2, 2.2, 1.2], cart: [4.2, 1.8, 1.2], saint: [1.0, 1.0, 2.4], heap: [2.4, 2.4, 1.0], bench: [2.0, 0.6, 0.6], firepit: [1.8, 1.8, 0.4] };
const WALL = 0.5, LIN = 0.22, IN = WALL + LIN; // the inner face of a wall is 0.72 m inside its outer face
export const G = 4.2, F = 3.2;
// what an opening in the outside wall looks like from inside, per module
// the desert bays, in every wall material: [centre along the bay, half width, bottom, top] of each opening
const SANDH = { g_sportal: [[0, 0.8, 0, 2.6]], g_sdoor: [[0, 0.98, 0, 3.08]], g_sarch: [[0, 1.42, 0, 3.37]], g_sshop: [[0, 1.45, 0.9, 2.6]], u_swin: [[0, 0.4, 1.0, 2.2]], u_swinb: [[0, 0.4, 1.0, 2.2]], u_stwin: [[-0.9, 0.3, 1.0, 2.25], [0.9, 0.3, 1.0, 2.25]], u_sbox: [[0, 0.7, 0.3, 2.5]] };
export const HOLES = { ...Object.fromEntries(Object.entries(SANDH).flatMap(([k, v]) => ['', '_a', '_m'].map((w) => [k + w, v]))), g_open: [[0, 0.92, 0, 2.3], [0, 0.6, 0, 2.75]], g_window: [[0, 0.98, 1.05, 2.4], [0, 0.62, 1.05, 2.9]], g_window2: [[0, 0.98, 1.05, 2.4], [0, 0.62, 1.05, 2.9]], g_arcade: [[0, 1.42, 0, 2.6], [0, 0.95, 0, 3.25]], g_plankdoor: [[0, 0.88, 0, 2.3]], g_plank: [[0, 0.43, 1.47, 2.43]], g_shop: [[0, 1.42, 0.9, 2.55]], u_plank: [[0, 0.43, 1.12, 2.18]], u_slate: [[0, 0.53, 1.07, 2.53]], u_gallery: [[0, 0.52, 1.25, 2.58]],  door: [[0, 0.92, 0, 2.3], [0, 0.6, 0, 2.75]], win: [[0, 0.98, 1.05, 2.4], [0, 0.62, 1.05, 2.9]], arc: [[0, 1.42, 0, 2.6], [0, 0.95, 0, 3.25]], u_timber: [[0, 0.52, 1.25, 2.58]], u_timberx: [[0, 0.52, 1.25, 2.58]], u_timberk: [[0, 0.52, 1.25, 2.58]], u_plaster: [[0, 0.52, 1.05, 2.58]], u_plaster1: [[0, 0.52, 1.05, 2.58]], u_twin: [[-1.0, 0.38, 1.25, 2.58], [1.0, 0.38, 1.25, 2.58]], u_stone: [[0, 0.55, 0.78, 2.0], [0, 0.34, 0.78, 2.25]], u_oriel: [[0, 1.05, 1.18, 2.5]] };
// the four outside walls: outward normal (x,z), length key, module yaw, tangent (x,z)
export const SIDES = [[0, 1, 'W', 0, 1, 0], [1, 0, 'D', Math.PI / 2, 0, -1], [0, -1, 'W', Math.PI, -1, 0], [-1, 0, 'D', -Math.PI / 2, 0, 1]];
const ROOMS = { shop: ['counter', 'shelf', 'crates', 'sacks', 'chest'], workshop: ['table', 'shelf', 'rack', 'crates', 'chest', 'stool'], smithy: ['hearth', 'anvil', 'cauldron', 'rack', 'table'], weaver: ['loom', 'loom', 'shelf', 'chest', 'stool'], parlour: ['table', 'stool', 'stool', 'cupboard', 'chest', 'shelf'], kitchen: ['hearth', 'table', 'stool', 'stool', 'shelf', 'cauldron', 'sacks'], bedroom: ['bedstead', 'bedstead', 'chest', 'cupboard', 'stool'], store: ['crates', 'sacks', 'rack', 'crates', 'chest', 'shelf'], cottage: ['hearth', 'bedstead', 'table', 'stool', 'shelf', 'chest'], inn: ['counter', 'rack', 'longtable', 'longtable', 'hearth', 'stool', 'stool', 'stool', 'cupboard'], guild: ['longtable', 'hearth', 'shelf', 'chest', 'chest', 'cupboard', 'stool'], warehouse: ['crates', 'crates', 'crates', 'sacks', 'sacks', 'rack', 'rack', 'cart', 'chest'], chapel: ['altar', 'saint'], market: ['counter', 'counter', 'crates', 'sacks', 'cart', 'sacks', 'table'], loft: ['sacks', 'sacks', 'crates', 'chest', 'bedstead'], gallery: ['chest', 'bedstead', 'stool', 'chest'], tower: ['bedstead', 'chest', 'hearth', 'table', 'shelf', 'cupboard'] };
const WALLSIDE = new Set(['oven', 'barrel', 'hearth', 'shelf', 'cupboard', 'bedstead', 'rack', 'altar', 'loom', 'counter', 'chest', 'crates', 'sacks']);
// ---- the plan ------------------------------------------------------------------------------------
// Stairs come first. Each flight runs along a wall with a clear landing in front of its first step and somewhere to arrive
// at the top; where a straight flight won't fit, it turns a corner on a landing. Partitions, posts, galleries and furniture
// then keep out of the stair's way (fl.keep), on both floors.
const ov = (a, b) => a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.z0 < b.z1 - 0.01 && a.z1 > b.z0 + 0.01, inside = (a, R) => a.x0 >= R.x0 - 0.01 && a.x1 <= R.x1 + 0.01 && a.z0 >= R.z0 - 0.01 && a.z1 <= R.z1 + 0.01;
// the eight ways to lay a canonical plan (u along the bottom wall, v up from it) into a room
function frames(R) { const w = R.x1 - R.x0, d = R.z1 - R.z0, out = []; for (let k = 0; k < 4; k++) for (const m of [0, 1]) { const A = k % 2 ? d : w, B = k % 2 ? w : d, f = (u, v) => { if (m) u = A - u; return k === 0 ? [R.x0 + u, R.z0 + v] : k === 1 ? [R.x1 - v, R.z0 + u] : k === 2 ? [R.x1 - u, R.z1 - v] : [R.x0 + v, R.z1 - u]; }; out.push({ A, B, f, k, m }); } return out; }
const rect = (T, u0, u1, v0, v1) => { const [ax, az] = T.f(u0, v0), [bx, bz] = T.f(u1, v1); return { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }; };
const dirOf = (T, du, dv) => { const [ax, az] = T.f(1, 1), [bx, bz] = T.f(1 + du, 1 + dv); return Math.abs(bx - ax) > 0.5 ? ['x', Math.sign(bx - ax)] : ['z', Math.sign(bz - az)]; };
function stairFor(fl, up, opts = {}) {
  const H = up.y - fl.y, n = Math.max(3, Math.ceil(H / 0.205)), rise = H / n, go = opts.go || 0.24, Wd = 1.05, L = n * go, cands = [];
  const n1 = Math.max(0, Math.min(n - 3, Math.floor((H - 2.15) / rise))), L1 = n1 * go, L2 = (n - n1) * go;
  for (const T of frames(fl.R)) {
    if (T.B < 2.6) continue;
    // straight: bottom landing, flight, arrival, all along the bottom wall
    for (let s = 1.15; s + L + 1.05 <= T.A; s += 0.45) cands.push({ T, kind: 'straight', s, keep: [rect(T, s - 1.15, s + L, 0, Wd + 0.1)], near: [rect(T, s - 1.15, s + 0.25, Wd + 0.1, Wd + 1.15)], nearUp: [rect(T, s + L - 0.2, s + L + 1.05, Wd + 0.1, Wd + 1.15)], flights: [[rect(T, s, s + L, 0.03, Wd), dirOf(T, 1, 0), 0, n]], land: [], hole: [rect(T, s - 0.05, s + L, 0, Wd + 0.05)], arrive: rect(T, s + L, s + L + 1.05, 0, Wd + 0.1), edge: rect(T, s + L, s + L, 0, Wd) });
    // quarter turn: a flight along the bottom wall to a landing in the corner, then up the side wall
    if (n1 >= 3 && T.A >= 1.15 + L1 + 1.15 && T.B >= 1.15 + L2 + 1.05) { const a = T.A - 1.12; cands.push({ T, kind: 'turn', keep: [rect(T, a - L1 - 1.15, T.A, 0, Wd + 0.1), rect(T, T.A - Wd - 0.1, T.A, 0, 1.12 + L2)], near: [rect(T, a - L1 - 1.15, a - L1 + 0.25, Wd + 0.1, Wd + 1.15)], nearUp: [rect(T, T.A - Wd - 1.15, T.A - Wd - 0.1, 1.12 + L2 - 0.2, 2.17 + L2)], flights: [[rect(T, a - L1, a, 0.03, Wd), dirOf(T, 1, 0), 0, n1], [rect(T, T.A - Wd, T.A - 0.03, 1.12, 1.12 + L2), dirOf(T, 0, 1), n1, n]], land: [rect(T, a, T.A - 0.03, 0.03, 1.12)], hole: [rect(T, a - 0.05, T.A, 0, 1.17), rect(T, T.A - Wd - 0.05, T.A, 1.1, 1.12 + L2)], arrive: rect(T, T.A - Wd - 0.1, T.A, 1.12 + L2, 2.17 + L2), edge: rect(T, T.A - Wd, T.A, 1.12 + L2, 1.12 + L2) }); }
  }
  const score = (c) => { const r = c.keep[0]; let sc = (r.z0 + r.z1) / 2 - (fl.R.z0 + fl.R.z1) / 2; if (opts.prefer === 'straight' && c.kind !== 'straight') sc += 3; if (opts.prefer === 'turn' && c.kind !== 'turn') sc += 1.5; return sc + (c.s || 0) * 0.02; };
  cands.sort((a, b) => score(a) - score(b));
  for (const c of cands) {
    if (c.keep.some((k) => !inside(k, fl.R)) || !inside(c.arrive, up.R) || c.hole.some((k) => !inside(k, up.R))) continue;
    if (c.keep.some((k) => fl.keep.some((q) => ov(k, q))) || c.near.some((k) => fl.keep.some((q) => !q.door && ov(k, q)))) continue; if ([...c.hole, c.arrive].some((k) => up.keep.some((q) => ov(k, q)))) continue;
    if (opts.zone && !inside(c.arrive, opts.zone)) continue; if (opts.away && [...c.hole, c.arrive].some((k) => ov(k, opts.away))) continue;
    // build it
    const out = { flights: [], land: [], f: fl.f };
    for (const [r, [axis, sg], i0, i1] of c.flights) out.flights.push({ f: fl.f, ...r, axis, up: sg, y0: fl.y + rise * i0, y1: fl.y + rise * i1, base: fl.y, steps: i1 - i0 });
    for (const r of c.land) out.land.push({ f: fl.f, ...r, axis: 'n', up: 0, y0: fl.y + rise * n1, y1: fl.y + rise * n1, base: fl.y });
    const clip = (q, R0) => ({ x0: Math.max(q.x0, R0.x0), x1: Math.min(q.x1, R0.x1), z0: Math.max(q.z0, R0.z0), z1: Math.min(q.z1, R0.z1) }); fl.keep.push(...c.keep, ...c.near.map((q) => clip(q, fl.R))); up.keep.push(...c.hole, c.arrive, ...c.nearUp.map((q) => clip(q, up.R))); up.holes.push(...c.hole.map((q) => ({ ...q, stair: out }))); out.hole = c.hole; out.edge = c.edge; return out;
  }
  return null;
}
export function planInterior(h) {
  const R = (i) => hash(h.x * 3.1 + i * 7.7, h.z * 1.3 - i, 17), W0 = 4 * h.b, D0 = 4 * h.deep, jet = h.jet || 0, fam = h.kind, out = { floors: [], parts: [], items: [], stairs: [], rails: [], posts: [], lights: [], voids: [] };
  const want = { cottage: h.up > 0 ? 2 : 1, long: 1, house: Math.min(3, h.up + 1), tower: h.up + 1, hall: Math.min(2, h.up + 1), warehouse: Math.min(2, h.up + 1), market: 2, chapel: 1 }[fam] ?? 1;
  for (let f = 0; f < want; f++) {
    const o = f === 0 ? 0 : jet * f, y = h.y + (f === 0 ? 0 : G + F * (f - 1)), H = fam === 'chapel' ? G + F * h.up : f === 0 ? G : F, Rr = { x0: -(W0 / 2 + o - IN), x1: W0 / 2 + o - IN, z0: -(D0 / 2 + o - IN), z1: D0 / 2 + o - IN };
    out.floors.push({ f, o, y, H, R: Rr, rooms: [], parts: [], holes: [], voids: [], keep: [], top: false });
  }
  // windows and doors in the outside walls, the light they let in, and the space a doorway needs kept clear
  for (const fl of out.floors) for (let s = 0; s < 4; s++) {
    const [nx, nz, Lk, , tx, tz] = SIDES[s], L = Lk === 'W' ? W0 : D0, n = Math.round(L / 4), sx = (L + 2 * fl.o) / L, half = (nx ? W0 : D0) / 2 + fl.o, list = (fl.wall ||= [[], [], [], []])[s];
    const floors = fam === 'chapel' ? [0, ...Array.from({ length: h.up }, (_, k) => k + 1)] : [fl.f];
    for (const ff of floors) for (let i = 0; i < n; i++) {
      const kind = ff === 0 ? (h.gb ? h.gb(s, i) : h.bays[s][i]) : h.ub ? h.ub(s, i, ff) : s === 0 && ff === 1 && i === h.oriel ? 'u_oriel' : h.U[s === 0 ? 0 : 1], hs = ff === 0 ? (h.gb ? HOLES[kind] : HOLES[(h.gm && h.gm[kind]) || kind]) : HOLES[kind]; const sem = ff === 0 ? h.bays[s][i] : kind; if (!hs) continue; const yb = ff === 0 ? 0 : G + F * (ff - 1) - (fl.f === 0 ? 0 : G + F * (fl.f - 1));
      for (const [c, w, a, b] of hs) { const u = (-L / 2 + 4 * (i + 0.5) + c) * sx; list.push([u - w * sx, u + w * sx, yb + a, Math.min(fl.H - 0.15, yb + b), sem]); const lx = nx * (half - 1.2) + tx * u, lz = nz * (half - 1.2) + tz * u; out.lights.push([lx, fl.y + yb + (a + b) / 2, lz, sem === 'door' || sem === 'arc' ? 1.0 : 0.75]);
        if (fl.f === 0 && (sem === 'door' || sem === 'arc') && c === hs[0][0]) { const R0 = fl.R, e0 = [nx * (half - 0.72 - 1.6) + tx * (u - w - 0.2), nz * (half - 0.72 - 1.6) + tz * (u - w - 0.2)], e1 = [nx * (half - 0.72) + tx * (u + w + 0.2), nz * (half - 0.72) + tz * (u + w + 0.2)]; fl.keep.push({ x0: Math.max(R0.x0, Math.min(e0[0], e1[0])), x1: Math.min(R0.x1, Math.max(e0[0], e1[0])), z0: Math.max(R0.z0, Math.min(e0[1], e1[1])), z1: Math.min(R0.z1, Math.max(e0[1], e1[1])), door: true }); } }
    }
  }
  const g = out.floors[0], Rg = g.R, fn = h.fn, room = (fl, x0, x1, z0, z1, type) => { const r = { x0, x1, z0, z1, type }; fl.rooms.push(r); return r; };
  // a partition along a line, with a doorway placed clear of the stairs and doors; if the wall itself would cut through a stair, there is no wall
  const part = (fl, axis, at, a, b, pref) => { const seg = axis === 'z' ? { x0: a, x1: b, z0: at - 0.1, z1: at + 0.1 } : { x0: at - 0.1, x1: at + 0.1, z0: a, z1: b }; if (fl.keep.some((q) => !q.door && ov(seg, q))) return false;
    for (const t of [pref, ...Array.from({ length: 9 }, (_, i) => a + 0.9 + ((b - a - 1.8) * i) / 8)]) { if (t < a + 0.8 || t > b - 0.8) continue; const dz = axis === 'z' ? { x0: t - 0.7, x1: t + 0.7, z0: at - 1.2, z1: at + 1.2 } : { x0: at - 1.2, x1: at + 1.2, z0: t - 0.7, z1: t + 0.7 }; if (fl.keep.some((q) => ov(dz, q))) continue; fl.parts.push({ axis, at, a, b, door: t }); fl.keep.push(dz); fl.keep.push(seg); return true; }
    return false; };
  const goUp = (f, opts) => { const fl = out.floors[f], upf = out.floors[f + 1]; if (!upf) return null; const s = stairFor(fl, upf, opts); if (!s) { out.floors.length = f + 1; return null; } out.stairs.push(...s.flights, ...s.land); s.rails = true; (out.stairSets ||= []).push(s); return s; };
  // ---- the stairs, then the rooms, by what the building was ----
  if (fam === 'tower') { for (let f = 0; f + 1 < out.floors.length; f++) if (!goUp(f, { prefer: 'turn', go: 0.23 })) break; for (const fl of out.floors) room(fl, fl.R.x0, fl.R.x1, fl.R.z0, fl.R.z1, fl.f === 0 ? 'store' : fn === 'watch' ? 'watch' : fl.f === 1 ? 'kitchen' : fl.f === out.floors.length - 1 ? 'bedroom' : 'tower'); }
  else if (fam === 'house' || fam === 'cottage') {
    for (let f = 0; f + 1 < out.floors.length; f++) if (!goUp(f, { prefer: fam === 'cottage' ? 'straight' : 'turn', go: fam === 'cottage' ? 0.21 : 0.23 })) break;
    const front = TRADES[fn] ? fn : fn === 'home' ? 'parlour' : ROOMS[fn] ? fn : 'parlour';
    if (fam === 'cottage') room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, fn === 'fish' ? 'fish' : 'cottage');
    else if (D0 >= 8) { const zs = Rg.z0 + (Rg.z1 - Rg.z0) * 0.44, ok = part(g, 'z', zs, Rg.x0, Rg.x1, Rg.x0 + 0.9 + R(4) * (Rg.x1 - Rg.x0 - 1.8));
      if (ok) { room(g, Rg.x0, Rg.x1, zs + 0.1, Rg.z1, front); if (W0 >= 12) { const xs = Rg.x0 + (Rg.x1 - Rg.x0) * 0.55; if (part(g, 'x', xs, Rg.z0, zs, Rg.z0 + 1 + R(5) * Math.max(0, zs - Rg.z0 - 2))) { room(g, Rg.x0, xs - 0.1, Rg.z0, zs - 0.1, 'kitchen'); room(g, xs + 0.1, Rg.x1, Rg.z0, zs - 0.1, 'store'); } else room(g, Rg.x0, Rg.x1, Rg.z0, zs - 0.1, 'kitchen'); } else room(g, Rg.x0, Rg.x1, Rg.z0, zs - 0.1, 'kitchen'); }
      else room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, front); }
    else room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, front === 'parlour' ? 'cottage' : front);
    for (const up of out.floors.slice(1)) { const r = up.R, xs = (r.x0 + r.x1) / 2; if (fam === 'house' && W0 >= 8 && part(up, 'x', xs, r.z0, r.z1, r.z1 - 1.6)) { room(up, r.x0, xs - 0.1, r.z0, r.z1, 'bedroom'); room(up, xs + 0.1, r.x1, r.z0, r.z1, R(8 + up.f) < 0.5 ? 'bedroom' : 'store'); } else room(up, r.x0, r.x1, r.z0, r.z1, fam === 'cottage' ? 'loft' : 'bedroom'); }
  } else if (fam === 'long') { // a longhouse: hall and byre under one roof; almshouses: a row of cells, each with its own door
    if (fn === 'alms') { let x = Rg.x0; for (let i = 0; i < h.b; i++) { const x1 = i === h.b - 1 ? Rg.x1 : -W0 / 2 + 4 * (i + 1) - 0.1; if (i < h.b - 1) { const both = h.bays[0][i] === 'door' && h.bays[0][i + 1] === 'door'; g.parts.push({ axis: 'x', at: x1 + 0.1, a: Rg.z0, b: Rg.z1, door: both ? null : (Rg.z0 + Rg.z1) / 2 - 0.4 }); } room(g, x, x1, Rg.z0, Rg.z1, 'alms'); x = x1 + 0.2; } }
    else { const xs = Rg.x0 + (Rg.x1 - Rg.x0) * 0.58; if (part(g, 'x', xs, Rg.z0, Rg.z1, (Rg.z0 + Rg.z1) / 2)) { room(g, Rg.x0, xs - 0.1, Rg.z0, Rg.z1, 'longhouse'); room(g, xs + 0.1, Rg.x1, Rg.z0, Rg.z1, 'byre'); } else room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, 'longhouse'); }
  } else if (fam === 'hall' || fam === 'warehouse' || fam === 'market') {
    const upf = out.floors[1], zl = upf ? upf.R.z0 + (upf.R.z1 - upf.R.z0) * 0.42 : 0;
    if (upf) goUp(0, fam === 'warehouse' ? { prefer: 'straight', zone: { x0: upf.R.x0, x1: upf.R.x1, z0: upf.R.z0, z1: zl } } : { prefer: 'straight', away: { x0: upf.R.x0 + 3, x1: upf.R.x1 - 3, z0: upf.R.z0 + 3, z1: upf.R.z1 - 3 } });
    const big = room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, fam === 'hall' ? fn : fam === 'market' ? 'market' : fn);
    if (fam === 'hall' && W0 >= 16) { const xs = Rg.x1 - 4.2; if (part(g, 'x', xs, Rg.z0, Rg.z1, Rg.z0 + 1.5 + R(3) * (Rg.z1 - Rg.z0 - 3))) { big.x1 = xs - 0.1; room(g, xs + 0.1, Rg.x1, Rg.z0, Rg.z1, 'kitchen'); } }
    for (let x = Rg.x0 + 4; x < big.x1 - 2.5; x += 4) for (let z = Rg.z0 + 4; z < Rg.z1 - 2.5; z += 4) if ((D0 >= 12 || fam === 'warehouse') && !g.keep.some((q) => x > q.x0 - 0.4 && x < q.x1 + 0.4 && z > q.z0 - 0.4 && z < q.z1 + 0.4)) out.posts.push([x, z, 0]);
    if (out.floors[1]) { const r = out.floors[1].R, up = out.floors[1];
      if (fam === 'warehouse') { up.voids.push({ x0: r.x0, x1: r.x1, z0: zl, z1: r.z1 }); room(up, r.x0, r.x1, r.z0, zl, 'loft'); }
      else { const v = { x0: r.x0 + 3, x1: (big.x1 - (Rg.x1 - r.x1)) - 3, z0: r.z0 + 3, z1: r.z1 - 3 }; if (v.x1 - v.x0 > 3 && v.z1 - v.z0 > 2.5 && !up.keep.some((q) => ov(v, q))) up.voids.push(v); room(up, r.x0, r.x1, r.z0, r.z1, fam === 'market' ? 'loft' : 'gallery'); } }
  } else if (fam === 'chapel') { room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, 'chapel'); for (let z = Rg.z1 - 3.2; z > Rg.z0 + 3.6; z -= 1.5) for (const sx of [-1, 1]) out.items.push({ n: 'pew', f: 0, x: sx * 1.75, z, yaw: Math.PI, fixed: true, s: [0.85, 1, 1], w: 2.6, d: 0.5, hh: 1 }); }
  else room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, 'cottage');
  // the top of a battlemented tower: a hatch and a stair up onto the roof
  if (h.roofForm === 'flat' && fam === 'tower' && out.floors.length === h.up + 1) { const last = out.floors[out.floors.length - 1], Rf = { x0: -W0 / 2 + 0.1, x1: W0 / 2 - 0.1, z0: -D0 / 2 + 0.1, z1: D0 / 2 - 0.1 }, roof = { f: out.floors.length, o: 0, y: h.top + 0.3, H: 2, R: last.R, rooms: [], parts: [], holes: [], voids: [], keep: [], roof: true, wall: [[], [], [], []] }; out.floors.push(roof); const s = stairFor(last, roof, { prefer: 'turn', go: 0.23 }); if (s) { out.stairs.push(...s.flights, ...s.land); (out.stairSets ||= []).push(s); h.hatch = s.hole; roof.R = Rf; } else out.floors.pop(); }
  for (const fl of out.floors) fl.top = fl === out.floors[out.floors.length - 1] || !!out.floors[out.floors.length - 1].roof && fl.f === out.floors.length - 2;
  // rails: round every hole and void you could fall through, except the side you arrive from and the walls
  for (const fl of out.floors) for (const v of fl.voids) out.rails.push({ f: fl.f, x0: v.x0, x1: v.x1, z0: v.z0, z1: v.z1, open: true });
  for (const s of out.stairSets || []) { const fl = out.floors[s.f + 1]; for (const q of s.hole) out.rails.push({ f: fl.f, x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, edge: s.edge, mates: s.hole }); }
  const tale = R(9); out.tale = h.broken ? 'snow' : tale < 0.18 ? 'squat' : tale < 0.3 ? 'barricade' : tale < 0.42 ? 'ransacked' : 'none';
  furnish(h, out, R); return out;
}
function free(r, used, x0, x1, z0, z1) { if (x0 < r.x0 || x1 > r.x1 || z0 < r.z0 || z1 > r.z1) return false; for (const u of used) if (x0 < u[1] && x1 > u[0] && z0 < u[3] && z1 > u[2]) return false; return true; }
// somewhere a small thing can sit without being on a stair, a landing, in a doorway or outside its room
function clearAt(fl, r, x, z, rad) { if (x - rad < r.x0 || x + rad > r.x1 || z - rad < r.z0 || z + rad > r.z1) return false; return !fl.keep.some((q) => x + rad > q.x0 && x - rad < q.x1 && z + rad > q.z0 && z - rad < q.z1) && !fl.holes.some((q) => x + rad > q.x0 && x - rad < q.x1 && z + rad > q.z0 && z - rad < q.z1); }
function furnish(h, P, R) {
  let k = 0;
  for (const fl of P.floors) for (const r of fl.rooms) {
    const used = [], list = (ROOMS[r.type] || TRADES[r.type] || []).slice(); // keep doorways, holes, stairs and the way in clear
    for (const q of fl.keep) used.push([q.x0 - 0.15, q.x1 + 0.15, q.z0 - 0.15, q.z1 + 0.15]);
    // walkways: from every way in or out of this room (doors, partition doorways, stair landings) to its middle, a metre wide, kept clear
    { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, ports = [], inR = (x, z) => x > r.x0 - 0.4 && x < r.x1 + 0.4 && z > r.z0 - 0.4 && z < r.z1 + 0.4;
      for (const q of fl.keep) { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; if (inR(x, z) && (q.door || q.x1 - q.x0 < 3 || q.z1 - q.z0 < 3)) ports.push([Math.max(r.x0 + 0.5, Math.min(r.x1 - 0.5, x)), Math.max(r.z0 + 0.5, Math.min(r.z1 - 0.5, z))]); }
      for (const p of fl.parts) { if (p.door == null) continue; const x = p.axis === 'z' ? p.door : p.at, z = p.axis === 'z' ? p.at : p.door; if (inR(x, z)) ports.push([Math.max(r.x0 + 0.5, Math.min(r.x1 - 0.5, x)), Math.max(r.z0 + 0.5, Math.min(r.z1 - 0.5, z))]); }
      used.push([cx - 0.6, cx + 0.6, cz - 0.6, cz + 0.6]); for (const [px, pz] of ports) { used.push([Math.min(px, cx) - 0.5, Math.max(px, cx) + 0.5, pz - 0.5, pz + 0.5]); used.push([cx - 0.5, cx + 0.5, Math.min(pz, cz) - 0.5, Math.max(pz, cz) + 0.5]); } }
    for (const hl of fl.holes) used.push([hl.x0 - 0.4, hl.x1 + 0.4, hl.z0 - 0.4, hl.z1 + 0.4]);
    for (const v of fl.voids) used.push([v.x0 - 0.2, v.x1 + 0.2, v.z0 - 0.2, v.z1 + 0.2]);
    for (const p of fl.parts) { if (p.door == null) continue; const d = p.door, w = 1.1; if (p.axis === 'z') used.push([d - w, d + w, p.at - 1.3, p.at + 1.3]); else used.push([p.at - 1.3, p.at + 1.3, d - w, d + w]); }
    for (let s = 0; s < 4; s++) for (const [u0, u1, a, b, kind] of fl.wall[s]) if (kind === 'door' || kind === 'arc' || (kind === 'win' && a < 1.2)) { const [nx, nz, , , tx, tz] = SIDES[s], cx = nx * (nx ? r.x1 : 0) + tx * (u0 + u1) / 2, cz = nz * (nz ? r.z1 : 0) + tz * (u0 + u1) / 2, ex = nx ? (nx > 0 ? r.x1 : r.x0) : cx, ez = nz ? (nz > 0 ? r.z1 : r.z0) : cz, w = (u1 - u0) / 2 + 0.6; if (kind !== 'win') used.push(nx ? [ex - 2.2, ex + 2.2, ez - w, ez + w] : [ex - w, ex + w, ez - 2.2, ez + 2.2]); else used.push(nx ? [ex - 0.8, ex + 0.8, ez - w, ez + w] : [ex - w, ex + w, ez - 0.8, ez + 0.8]); }
    for (const p of P.posts) if (fl.f === 0) used.push([p[0] - 0.35, p[0] + 0.35, p[1] - 0.35, p[1] + 0.35]);
    for (const it of P.items) if (it.fixed && it.f === fl.f) { const [w, d] = ITEM[it.n]; used.push([it.x - w / 2, it.x + w / 2, it.z - d / 2, it.z + d / 2]); }
    if (r.type === 'chapel') { const [w, d] = ITEM.altar; P.items.push({ n: 'altar', f: 0, x: 0, z: r.z0 + d / 2 + 0.3, yaw: 0 }); P.items.push({ n: 'saint', f: 0, x: -2.2, z: r.z0 + 0.7, yaw: 0, s: 0.75 }); P.items.push({ n: 'saint', f: 0, x: 2.2, z: r.z0 + 0.7, yaw: 0, s: 0.75 }); used.push([-1.3, 1.3, r.z0, r.z0 + 1.6]); continue; }
    const big = (r.x1 - r.x0) * (r.z1 - r.z0) > 60, n = Math.min(list.length + (big ? 3 : 0), Math.ceil(((r.x1 - r.x0) * (r.z1 - r.z0)) / 5)); if (big) list.push('crates', 'chest', 'sacks');
    for (let i = 0; i < n; i++) {
      const name = list[i % list.length], [w, d, hh] = ITEM[name]; let ok = false;
      for (let t = 0; t < 40 && !ok; t++) { const q = R(100 + k++ * 3 + t); let x, z, yaw;
        if (WALLSIDE.has(name)) { const s = Math.floor(q * 4), along = R(200 + k * 5 + t); // back against a wall, facing in
          if (s === 0) { x = r.x0 + w / 2 + (r.x1 - r.x0 - w) * along; z = r.z1 - d / 2 - 0.02; yaw = Math.PI; } else if (s === 2) { x = r.x0 + w / 2 + (r.x1 - r.x0 - w) * along; z = r.z0 + d / 2 + 0.02; yaw = 0; } else if (s === 1) { z = r.z0 + w / 2 + (r.z1 - r.z0 - w) * along; x = r.x1 - d / 2 - 0.02; yaw = -Math.PI / 2; } else { z = r.z0 + w / 2 + (r.z1 - r.z0 - w) * along; x = r.x0 + d / 2 + 0.02; yaw = Math.PI / 2; }
          // a hearth or shelf can't stand in front of a window or door
          const side = s; let blocked = false; for (const [u0, u1, a] of fl.wall[side] || []) { const [, , , , tx, tz] = SIDES[side], u = tx ? x * tx : z * tz; if (u > u0 - w / 2 && u < u1 + w / 2 && (a < hh || name === 'hearth')) blocked = true; } if (blocked && (r.x0 === fl.R.x0 || r.x1 === fl.R.x1 || r.z0 === fl.R.z0 || r.z1 === fl.R.z1)) continue;
        } else { x = r.x0 + 1 + (r.x1 - r.x0 - 2) * q; z = r.z0 + 1 + (r.z1 - r.z0 - 2) * R(300 + k * 7 + t); yaw = R(400 + k + t) < 0.7 ? Math.round(R(401 + k) * 2) * (Math.PI / 2) : R(402 + k) * 6; }
        const rot = Math.abs(Math.sin(yaw)) > 0.7, hw = (rot ? d : w) / 2 + 0.15, hd = (rot ? w : d) / 2 + 0.15;
        if (!free(r, used, x - hw, x + hw, z - hd, z + hd)) continue; used.push([x - hw, x + hw, z - hd, z + hd]); P.items.push({ n: name, f: fl.f, x, z, yaw, w: rot ? d : w, d: rot ? w : d, hh }); ok = true;
        if (name === 'table' || name === 'longtable') for (const sd of [-1, 1]) if (R(500 + k + sd) < 0.7) { const sx = x + (rot ? sd * 0.75 : (R(501 + k) - 0.5) * w * 0.6), sz = z + (rot ? (R(502 + k) - 0.5) * w * 0.6 : sd * 0.75); if (clearAt(fl, r, sx, sz, 0.3)) P.items.push({ n: 'stool', f: fl.f, x: sx, z: sz, yaw: R(503 + k) * 6, tiny: true }); }
      }
    }
    if (big && (r.type === 'inn' || r.type === 'guild' || r.type === 'chapel')) for (let x = r.x0 + 3; x < r.x1 - 2; x += 5) P.items.push({ n: 'wheel', f: fl.f, x, z: (r.z0 + r.z1) / 2, yaw: 0, hang: true });
  }
  // the story
  const g = P.floors[0], r0 = g.rooms[0];
  if (P.tale === 'squat' && r0) { let x = (r0.x0 + r0.x1) / 2 + 0.6, z = (r0.z0 + r0.z1) / 2 - 0.4; for (let t = 0; t < 12 && !(clearAt(g, r0, x, z, 1.1) && clearAt(g, r0, x + 1.4, z + 0.4, 0.8)); t++) { x = r0.x0 + 1.2 + (r0.x1 - r0.x0 - 3.6) * R(700 + t); z = r0.z0 + 1.2 + (r0.z1 - r0.z0 - 2.4) * R(720 + t); } if (clearAt(g, r0, x, z, 1.1) && clearAt(g, r0, x + 1.4, z + 0.4, 0.8)) P.items.push({ n: 'firepit', f: 0, x, z, yaw: 0, tiny: true, s: 0.6 }, { n: 'sacks', f: 0, x: x + 1.4, z: z + 0.4, yaw: 1, tiny: true }); }
  if (P.tale === 'ransacked') for (const it of P.items) if ((it.n === 'chest' || it.n === 'table' || it.n === 'stool') && R(600 + it.x) < 0.6) { it.tip = true; }
}
// ---- building it ----------------------------------------------------------------------------------
const SC = { plaster: 3.2, ashlar: 4.4, rubble: 4, timber: 2.2, paving: 2.6, snow: 5, bronze: 0.6, cloth: 1.2, wool: 1.4 }, LAYER = { plaster: 0, ashlar: 1, rubble: 2, timber: 3, paving: 5, snow: 6, bronze: 8, cloth: 9, wool: 14 };
export class Mesher {
  constructor(lights) { this.P = []; this.N = []; this.U = []; this.L = []; this.A = []; this.I = []; this.lights = lights; }
  ao(x, y, z) { if (!this.lights) return 0.86; let a = 0.3; for (const [lx, ly, lz, w] of this.lights) { const d = Math.hypot(x - lx, (y - ly) * 1.3, z - lz); a += w * Math.exp(-d / 3.0) * 0.8; } return Math.max(0.24, Math.min(1, a)); }
  quad(p, n, mat, uvs) { const b = this.P.length / 3; for (let i = 0; i < 4; i++) { this.P.push(...p[i]); this.N.push(...n); this.U.push(...uvs[i]); this.L.push(LAYER[mat]); this.A.push(this.ao(p[i][0] + n[0] * 0.3, p[i][1] + n[1] * 0.3, p[i][2] + n[2] * 0.3)); } this.I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  box(x0, y0, z0, x1, y1, z1, mat, skip = '') {
    const s = SC[mat] || 3, F = [ // +x -x +y -y +z -z, corners counter-clockwise seen from outside
      ['x', [1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], (p) => [-p[2] / s, p[1] / s]], ['X', [-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], (p) => [p[2] / s, p[1] / s]],
      ['y', [0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], (p) => [p[0] / s, -p[2] / s]], ['Y', [0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], (p) => [p[0] / s, p[2] / s]],
      ['z', [0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], (p) => [p[0] / s, p[1] / s]], ['Z', [0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], (p) => [-p[0] / s, p[1] / s]]];
    for (const [k, n, p, uv] of F) if (!skip.includes(k)) this.quad(p, n, mat, p.map(uv));
  }
  // a wall from u0 to u1 along x (axis 'x', at z) or along z (axis 'z', at x), with holes cut [a0, a1, y0, y1]
  wall(axis, at, t, u0, u1, y0, y1, holes, mat, skip = '') {
    const cuts = [u0, u1]; for (const [a, b] of holes) { if (a > u0 && a < u1) cuts.push(a); if (b > u0 && b < u1) cuts.push(b); } cuts.sort((p, q) => p - q);
    const B = (a, b, c, d) => { if (b - a < 0.01 || d - c < 0.01) return; if (axis === 'x') this.box(a, c, at - t / 2, b, d, at + t / 2, mat, skip); else this.box(at - t / 2, c, a, at + t / 2, d, b, mat, skip); };
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, hs = holes.filter(([p, q]) => m > p && m < q); if (!hs.length) { B(a, b, y0, y1); continue; } let lo = y0; for (const [, , c, d] of hs.sort((p, q) => p[2] - q[2])) { B(a, b, lo, Math.max(lo, c)); lo = Math.max(lo, d); } B(a, b, lo, y1); }
  }
  slab(x0, x1, z0, z1, y0, y1, holes, mat) { // a floor with holes: cut into strips
    const xs = [x0, x1]; for (const h of holes) xs.push(Math.max(x0, Math.min(x1, h.x0)), Math.max(x0, Math.min(x1, h.x1))); xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 0.01) continue; const m = (a + b) / 2, zs = [z0, z1]; for (const h of holes) if (m > h.x0 && m < h.x1) zs.push(Math.max(z0, Math.min(z1, h.z0)), Math.max(z0, Math.min(z1, h.z1))); zs.sort((p, q) => p - q); for (let j = 0; j < zs.length - 1; j++) { const c = zs[j], d = zs[j + 1], mz = (c + d) / 2; if (d - c < 0.01 || holes.some((h) => m > h.x0 && m < h.x1 && mz > h.z0 && mz < h.z1)) continue; this.box(a, y0, c, b, y1, d, mat); } }
  }
}
// the edges of a hole or void that need a rail: not along a wall, not the side the stair arrives at, not where two parts of one hole meet
export function railEdges(rl, fl) {
  const R0 = fl.R, out = [], on = (v, w) => Math.abs(v - w) < 0.12, E = [[rl.x0, rl.z0, rl.x1, rl.z0], [rl.x0, rl.z1, rl.x1, rl.z1], [rl.x0, rl.z0, rl.x0, rl.z1], [rl.x1, rl.z0, rl.x1, rl.z1]];
  for (const [ax, az, bx, bz] of E) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; if ((ax === bx && (on(ax, R0.x0) || on(ax, R0.x1))) || (az === bz && (on(az, R0.z0) || on(az, R0.z1)))) continue;
    const e = rl.edge; if (e && ((ax === bx && e.x0 === e.x1 && on(ax, e.x0) && mz > e.z0 - 0.1 && mz < e.z1 + 0.1) || (az === bz && e.z0 === e.z1 && on(az, e.z0) && mx > e.x0 - 0.1 && mx < e.x1 + 0.1))) continue;
    if ((rl.mates || []).some((m) => !(m.x0 === rl.x0 && m.x1 === rl.x1 && m.z0 === rl.z0 && m.z1 === rl.z1) && mx > m.x0 - 0.1 && mx < m.x1 + 0.1 && mz > m.z0 - 0.1 && mz < m.z1 + 0.1)) continue;
    out.push([ax, az, bx, bz]); }
  return out;
}
// The shape of each kind of street doorway: half width, where the arch springs (or the lintel sits), the arch's radius.
export const DOORS = { g_sdoor: [0.98, 2.1, 0.98], g_sarch: [1.42, 1.95, 1.42], g_sportal: [0.8, 2.6, 0] };
export const doorShape = (h, s, i) => DOORS[(h.gb ? h.gb(s, i) : '').replace(/_(a|m)$/, '')] || [0.98, 2.1, 0.98];
// The stone surround of a doorway on the room side. The wall is half a metre thick at a door: this carries it into the room and
// finishes it with the same round arch you see from the street.
function surround(M, h, s, u, [w, zs, r], y0) {
  const [nx, nz, , , tx, tz] = SIDES[s], half = (nx ? 4 * h.b : 4 * h.deep) / 2, D = 0.5, W = w + 0.22, H = zs + r + 0.22, sc = SC.ashlar, at = (a, y, d) => [nx * (half - d) + tx * (u + a), y0 + y, nz * (half - d) + tz * (u + a)];
  const q = (p, n) => { const e = (i, j) => [p[j][0] - p[i][0], p[j][1] - p[i][1], p[j][2] - p[i][2]], a = e(0, 1), b = e(0, 2), cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) p = [p[0], p[3], p[2], p[1]]; M.quad(p, n, 'ashlar', p.map((c) => [(Math.abs(n[1]) > 0.5 ? c[0] + c[2] : Math.abs(n[0]) > 0.5 ? c[2] : c[0]) / sc, (Math.abs(n[1]) > 0.5 ? c[2] : c[1]) / sc])); };
  const inn = [-nx, 0, -nz], face = (a0, a1, b0, b1, c0 = b0, c1 = b1) => q([at(a0, b0, D), at(a1, c0, D), at(a1, c1, D), at(a0, b1, D)], inn);
  for (const e of [-1, 1]) { face(e * w, e * W, 0, H); q([at(e * W, 0, D), at(e * W, 0, 0.2), at(e * W, H, 0.2), at(e * W, H, D)], [tx * e, 0, tz * e]); }
  const n = r ? 14 : 1; for (let i = 0; i < n; i++) { const a = -w + (2 * w * i) / n, b = -w + (2 * w * (i + 1)) / n, ya = zs + Math.sqrt(Math.max(0, r * r - a * a)), yb = zs + Math.sqrt(Math.max(0, r * r - b * b)); face(a, b, r ? ya : zs, H, r ? yb : zs, H); }
  q([at(-W, H, 0.2), at(W, H, 0.2), at(W, H, D), at(-W, H, D)], [0, 1, 0]);
}
export function buildInterior(h, P) {
  const M = new Mesher(P.lights), timberFloor = h.kind !== 'warehouse' && h.kind !== 'chapel' && h.kind !== 'market' && h.fn !== 'smithy', W0 = 4 * h.b, D0 = 4 * h.deep;
  for (const fl of P.floors) {
    const r = fl.R, y = fl.y, top = y + fl.H, holes = fl.holes.concat(fl.voids);
    // floor
    if (fl.f === 0) { M.box(r.x0, y - 0.2, r.z0, r.x1, y + 0.04, r.z1, timberFloor ? 'timber' : 'paving', 'Y'); for (let s = 0; s < 4; s++) { const [nx, nz] = SIDES[s]; for (const [u0, u1, a, , kind] of fl.wall[s]) if (kind === 'door' || kind === 'arc') { const [, , , , tx, tz] = SIDES[s], ex = nx ? nx * (W0 / 2) : 0, ez = nz ? nz * (D0 / 2) : 0; if (nx) M.box(nx > 0 ? r.x1 : ex - 0.05, y - 0.2, tz * u0 < tz * u1 ? tz * u0 : tz * u1, nx > 0 ? ex + 0.05 : r.x0, y + 0.04, tz * u0 < tz * u1 ? tz * u1 : tz * u0, 'paving', 'Y'); else M.box(Math.min(tx * u0, tx * u1), y - 0.2, nz > 0 ? r.z1 : ez - 0.05, Math.max(tx * u0, tx * u1), y + 0.04, nz > 0 ? ez + 0.05 : r.z0, 'paving', 'Y'); } } }
    else M.slab(r.x0, r.x1, r.z0, r.z1, y - 0.3, y + 0.02, holes, 'timber');
    // the inside of the outside walls
    if (!fl.roof) for (let s = 0; s < 4; s++) { const [nx, nz] = SIDES[s], hs = fl.wall[s].map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]); const mat = h.lining || (h.style === 'stone' || h.kind === 'warehouse' || h.kind === 'chapel' || h.kind === 'tower' ? 'ashlar' : 'plaster'), T = (u) => (s === 0 || s === 3 ? u : -u);
      const flip = hs.map(([a, b, c, d]) => { const p = T(a), q = T(b); return [Math.min(p, q), Math.max(p, q), y + c, y + d]; });
      const T2 = IN - 0.05; if (nz) M.wall('x', nz > 0 ? r.z1 + T2 / 2 : r.z0 - T2 / 2, T2, r.x0 - T2, r.x1 + T2, y, top, flip, mat, nz > 0 ? 'z' : 'Z'); else M.wall('z', nx > 0 ? r.x1 + T2 / 2 : r.x0 - T2 / 2, T2, r.z0, r.z1, y, top, flip, mat, nx > 0 ? 'x' : 'X');
      // timber framing on plaster walls
      if (mat === 'plaster') { const L = nz ? r.x1 - r.x0 : r.z1 - r.z0, n = Math.max(1, Math.round(L / 2.2)); for (let i = 0; i <= n; i++) { const u = (nz ? r.x0 : r.z0) + (L * i) / n; if (flip.some(([a, b]) => u > a - 0.15 && u < b + 0.15)) continue; if (nz) M.box(u - 0.11, y, nz > 0 ? r.z1 - 0.08 : r.z0, u + 0.11, top, nz > 0 ? r.z1 : r.z0 + 0.08, 'timber'); else M.box(nx > 0 ? r.x1 - 0.08 : r.x0, y, u - 0.11, nx > 0 ? r.x1 : r.x0 + 0.08, top, u + 0.11, 'timber'); } }
    }
    if (fl.f === 0) h.bays.forEach((L, s) => L.forEach((k, i) => { if (k === 'door' || k === 'arc') surround(M, h, s, -(s % 2 ? D0 : W0) / 2 + 4 * (i + 0.5), doorShape(h, s, i), y); }));
    // partitions, with a doorway
    for (const p of fl.parts) { const w = 0.62, H = Math.min(fl.H, 2.5); if (p.door == null) { if (p.axis === 'z') M.wall('x', p.at, 0.18, p.a, p.b, y, top, [], 'plaster'); else M.wall('z', p.at, 0.18, p.a, p.b, y, top, [], 'plaster'); continue; } if (p.axis === 'z') { M.wall('x', p.at, 0.18, p.a, p.b, y, top, [[p.door - w, p.door + w, y, y + H]], 'plaster'); for (const e of [-1, 1]) M.box(p.door + e * (w + 0.06) - 0.06, y, p.at - 0.13, p.door + e * (w + 0.06) + 0.06, y + H, p.at + 0.13, 'timber'); M.box(p.door - w - 0.12, y + H, p.at - 0.13, p.door + w + 0.12, y + H + 0.16, p.at + 0.13, 'timber'); } else { M.wall('z', p.at, 0.18, p.a, p.b, y, top, [[p.door - w, p.door + w, y, y + H]], 'plaster'); for (const e of [-1, 1]) M.box(p.at - 0.13, y, p.door + e * (w + 0.06) - 0.06, p.at + 0.13, y + H, p.door + e * (w + 0.06) + 0.06, 'timber'); M.box(p.at - 0.13, y + H, p.door - w - 0.12, p.at + 0.13, y + H + 0.16, p.door + w + 0.12, 'timber'); } }
    // posts carrying the beams
    if (fl.f === 0) for (const [x, z] of P.posts) { M.box(x - 0.17, y, z - 0.17, x + 0.17, top - 0.25, z + 0.17, 'timber'); M.box(x - 0.6, top - 0.5, z - 0.12, x + 0.6, top - 0.25, z + 0.12, 'timber'); M.box(x - 0.3, y, z - 0.3, x + 0.3, y + 0.25, z + 0.3, 'ashlar'); }
    // ceiling and its beams: the next floor, or a ceiling under the roof (broken if the roof is)
    const next = P.floors[fl.f + 1];
    if (fl.roof) continue;
    if (!next) { const hole = h.broken && fl.f === h.up ? [{ x0: -W0 * 0.2, x1: W0 * 0.3, z0: -0.5, z1: D0 / 2 - 1 }] : []; M.slab(r.x0 - LIN, r.x1 + LIN, r.z0 - LIN, r.z1 + LIN, top, top + 0.25, hole, 'timber'); if (hole.length) P.lights.push([0, top - 1, D0 / 4, 1.6]); }
    const beams = r.x1 - r.x0 > r.z1 - r.z0 ? 'z' : 'x';
    for (let i = 1; ; i++) { const u = (beams === 'z' ? r.x0 : r.z0) + i * 1.7; if (u > (beams === 'z' ? r.x1 : r.z1) - 0.4) break; const by = (next ? next.y - 0.3 : top) - 0.24; const inHole = (next ? next.holes.concat(next.voids) : []).some((q) => (beams === 'z' ? u > q.x0 && u < q.x1 : u > q.z0 && u < q.z1)); if (inHole && next?.voids.length) continue; if (beams === 'z') M.box(u - 0.12, by, r.z0, u + 0.12, by + 0.24, r.z1, 'timber'); else M.box(r.x0, by, u - 0.12, r.x1, by + 0.24, u + 0.12, 'timber'); }
  }
  // stairs: each step a solid block down to the floor; landings likewise; a handrail on the open side
  for (const s of P.stairs) { if (s.axis === 'n') { M.box(s.x0, s.base, s.z0, s.x1, s.y0, s.z1, 'timber'); continue; } const n = s.steps || Math.ceil((s.y1 - s.y0) / 0.2), rise = (s.y1 - s.y0) / n;
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, yy = s.y0 + rise * (i + 1); if (s.axis === 'x') { const a = s.up > 0 ? s.x0 + (s.x1 - s.x0) * t0 : s.x1 - (s.x1 - s.x0) * t1, b = s.up > 0 ? s.x0 + (s.x1 - s.x0) * t1 : s.x1 - (s.x1 - s.x0) * t0; M.box(a, s.base, s.z0, b, yy, s.z1, 'timber'); } else { const a = s.up > 0 ? s.z0 + (s.z1 - s.z0) * t0 : s.z1 - (s.z1 - s.z0) * t1, b = s.up > 0 ? s.z0 + (s.z1 - s.z0) * t1 : s.z1 - (s.z1 - s.z0) * t0; M.box(s.x0, s.base, a, s.x1, yy, b, 'timber'); } }
    const fl = P.floors[s.f], R0 = fl.R, wallX = Math.min(Math.abs(s.x0 - R0.x0), Math.abs(s.x1 - R0.x1)) < 0.12, wallZ = Math.min(Math.abs(s.z0 - R0.z0), Math.abs(s.z1 - R0.z1)) < 0.12;
    if (s.axis === 'x' && !(Math.abs(s.z0 - R0.z0) < 0.12 && Math.abs(s.z1 - R0.z1) < 0.12)) { const zr = Math.abs(s.z0 - R0.z0) < 0.12 ? s.z1 : s.z0, lo = s.up > 0 ? s.x0 : s.x1, hi = s.up > 0 ? s.x1 : s.x0; for (let i = 0; i <= 4; i++) { const t = i / 4, x = lo + (hi - lo) * t, yy = s.y0 + (s.y1 - s.y0) * t; M.box(x - 0.04, yy, zr - 0.04, x + 0.04, yy + 0.95, zr + 0.04, 'timber'); } for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; M.box(Math.min(lo + (hi - lo) * t0, lo + (hi - lo) * t1), s.y0 + (s.y1 - s.y0) * t0 + 0.9, zr - 0.04, Math.max(lo + (hi - lo) * t0, lo + (hi - lo) * t1), s.y0 + (s.y1 - s.y0) * t1 + 0.98, zr + 0.04, 'timber'); } }
    if (s.axis === 'z' && !(Math.abs(s.x0 - R0.x0) < 0.12 && Math.abs(s.x1 - R0.x1) < 0.12)) { const xr = Math.abs(s.x0 - R0.x0) < 0.12 ? s.x1 : s.x0, lo = s.up > 0 ? s.z0 : s.z1, hi = s.up > 0 ? s.z1 : s.z0; for (let i = 0; i <= 4; i++) { const t = i / 4, z = lo + (hi - lo) * t, yy = s.y0 + (s.y1 - s.y0) * t; M.box(xr - 0.04, yy, z - 0.04, xr + 0.04, yy + 0.95, z + 0.04, 'timber'); } for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; M.box(xr - 0.04, s.y0 + (s.y1 - s.y0) * t0 + 0.9, Math.min(lo + (hi - lo) * t0, lo + (hi - lo) * t1), xr + 0.04, s.y0 + (s.y1 - s.y0) * t1 + 0.98, Math.max(lo + (hi - lo) * t0, lo + (hi - lo) * t1), 'timber'); } }
    void wallX; void wallZ; }
  // rails
  for (const rl of P.rails) { const fl = P.floors[rl.f], y = fl.y; for (const [ax, az, bx, bz] of railEdges(rl, fl)) { M.box(Math.min(ax, bx) - 0.06, y + 0.95, Math.min(az, bz) - 0.06, Math.max(ax, bx) + 0.06, y + 1.05, Math.max(az, bz) + 0.06, 'timber'); const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.9)); for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; M.box(x - 0.05, y, z - 0.05, x + 0.05, y + 0.95, z + 0.05, 'timber'); } } }
  return M;
}
