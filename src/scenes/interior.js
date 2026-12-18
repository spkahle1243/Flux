// Inside the buildings. Every enterable building gets a plan (rooms, doorways, stairs, what was left in each room)
// and, when you come near, walls, floors and ceilings built from that plan. Everything here is in the building's own frame:
// x along the front, z towards the street (the front wall is at +z), y absolute.
import { hash } from '../core/math.js';
// footprint and height of each piece of furniture: width (x), depth (z), height
export const ITEM = { table: [2.2, 0.9, 0.9], longtable: [4.2, 1.0, 0.9], stool: [0.45, 0.45, 0.5], bedstead: [1.1, 2.1, 1.0], shelf: [1.6, 0.45, 2.0], shelf2: [1.6, 0.45, 2.0], hearth: [2.5, 0.9, 1.9], chest: [1.0, 0.62, 0.7], cupboard: [1.35, 0.6, 2.2], counter: [3.1, 0.8, 1.1], anvil: [0.75, 0.55, 0.9], pew: [3.0, 0.5, 1.0], altar: [2.5, 1.2, 1.2], rack: [1.9, 0.8, 1.3], sacks: [1.4, 1.4, 0.8], cauldron: [0.9, 0.9, 0.7], loom: [1.8, 0.9, 1.9], crates: [2.2, 2.2, 1.2], cart: [4.2, 1.8, 1.2], saint: [1.0, 1.0, 2.4], heap: [2.4, 2.4, 1.0], bench: [2.0, 0.6, 0.6], firepit: [1.8, 1.8, 0.4] };
const WALL = 0.5, LIN = 0.22, IN = WALL + LIN; // the inner face of a wall is 0.72 m inside its outer face
export const G = 4.2, F = 3.2;
// what an opening in the outside wall looks like from inside, per module
export const HOLES = { door: [[0, 0.92, 0, 2.3], [0, 0.6, 0, 2.75]], win: [[0, 0.98, 1.05, 2.4], [0, 0.62, 1.05, 2.9]], arc: [[0, 1.42, 0, 2.6], [0, 0.95, 0, 3.25]], u_timber: [[0, 0.52, 1.25, 2.58]], u_timberx: [[0, 0.52, 1.25, 2.58]], u_timberk: [[0, 0.52, 1.25, 2.58]], u_plaster: [[0, 0.52, 1.05, 2.58]], u_plaster1: [[0, 0.52, 1.05, 2.58]], u_twin: [[-1.0, 0.38, 1.25, 2.58], [1.0, 0.38, 1.25, 2.58]], u_stone: [[0, 0.55, 0.78, 2.0], [0, 0.34, 0.78, 2.25]], u_oriel: [[0, 1.05, 1.18, 2.5]] };
// the four outside walls: outward normal (x,z), length key, module yaw, tangent (x,z)
export const SIDES = [[0, 1, 'W', 0, 1, 0], [1, 0, 'D', Math.PI / 2, 0, -1], [0, -1, 'W', Math.PI, -1, 0], [-1, 0, 'D', -Math.PI / 2, 0, 1]];
const ROOMS = { shop: ['counter', 'shelf', 'crates', 'sacks', 'chest'], workshop: ['table', 'shelf', 'rack', 'crates', 'chest', 'stool'], smithy: ['hearth', 'anvil', 'cauldron', 'rack', 'table'], weaver: ['loom', 'loom', 'shelf', 'chest', 'stool'], parlour: ['table', 'stool', 'stool', 'cupboard', 'chest', 'shelf'], kitchen: ['hearth', 'table', 'stool', 'stool', 'shelf', 'cauldron', 'sacks'], bedroom: ['bedstead', 'bedstead', 'chest', 'cupboard', 'stool'], store: ['crates', 'sacks', 'rack', 'crates', 'chest', 'shelf'], cottage: ['hearth', 'bedstead', 'table', 'stool', 'shelf', 'chest'], inn: ['counter', 'rack', 'longtable', 'longtable', 'hearth', 'stool', 'stool', 'stool', 'cupboard'], guild: ['longtable', 'hearth', 'shelf', 'chest', 'chest', 'cupboard', 'stool'], warehouse: ['crates', 'crates', 'crates', 'sacks', 'sacks', 'rack', 'rack', 'cart', 'chest'], chapel: ['altar', 'saint'], market: ['counter', 'counter', 'crates', 'sacks', 'cart', 'sacks', 'table'], loft: ['sacks', 'sacks', 'crates', 'chest', 'bedstead'], gallery: ['chest', 'bedstead', 'stool', 'chest'], tower: ['bedstead', 'chest', 'hearth', 'table', 'shelf', 'cupboard'] };
const WALLSIDE = new Set(['hearth', 'shelf', 'cupboard', 'bedstead', 'rack', 'altar', 'loom', 'counter', 'chest', 'crates', 'sacks']);
// ---- the plan ------------------------------------------------------------------------------------
export function planInterior(h) {
  const R = (i) => hash(h.x * 3.1 + i * 7.7, h.z * 1.3 - i, 17), W0 = 4 * h.b, D0 = 4 * h.deep, jet = h.style === 'timber' ? 0.38 : 0, out = { floors: [], parts: [], items: [], stairs: [], rails: [], posts: [], lights: [], voids: [] };
  const access = { cottage: 1, house: h.b >= 2 ? Math.min(2, h.up + 1) : 1, tower: h.up + 1, hall: Math.min(2, h.up + 1), warehouse: h.b >= 2 ? Math.min(2, h.up + 1) : 1, chapel: 1, market: Math.min(2, h.up + 1) }[h.kind] ?? 1;
  for (let f = 0; f < access; f++) {
    const o = f === 0 ? 0 : jet * f, y = h.y + (f === 0 ? 0 : G + F * (f - 1)), H = h.kind === 'chapel' ? G + F * h.up : f === 0 ? G : F, Rr = { x0: -(W0 / 2 + o - IN), x1: W0 / 2 + o - IN, z0: -(D0 / 2 + o - IN), z1: D0 / 2 + o - IN };
    out.floors.push({ f, o, y, H, R: Rr, rooms: [], parts: [], holes: [], voids: [], top: f === access - 1 });
  }
  // windows and doors in the outside walls, and the light they let in
  for (const fl of out.floors) for (let s = 0; s < 4; s++) {
    const [nx, nz, Lk, , tx, tz] = SIDES[s], L = Lk === 'W' ? W0 : D0, n = Math.round(L / 4), sx = (L + 2 * fl.o) / L, half = (nx ? W0 : D0) / 2 + fl.o, list = (fl.wall ||= [[], [], [], []])[s];
    const floors = h.kind === 'chapel' ? [0, ...Array.from({ length: h.up }, (_, k) => k + 1)] : [fl.f];
    for (const ff of floors) for (let i = 0; i < n; i++) {
      const kind = ff === 0 ? h.bays[s][i] : s === 0 && ff === 1 && i === h.oriel ? 'u_oriel' : h.U[s === 0 ? 0 : 1], hs = HOLES[kind]; if (!hs) continue; const yb = ff === 0 ? 0 : G + F * (ff - 1) - (fl.f === 0 ? 0 : G + F * (fl.f - 1));
      for (const [c, w, a, b] of hs) { const u = (-L / 2 + 4 * (i + 0.5) + c) * sx; list.push([u - w * sx, u + w * sx, yb + a, Math.min(fl.H - 0.15, yb + b), kind]); const lx = nx * (half - 1.2) + tx * u, lz = nz * (half - 1.2) + tz * u; out.lights.push([lx, fl.y + yb + (a + b) / 2, lz, kind === 'door' || kind === 'arc' ? 1.0 : 0.75]); }
    }
  }
  const g = out.floors[0], Rg = g.R, fn = h.fn, room = (fl, x0, x1, z0, z1, type) => { const r = { x0, x1, z0, z1, type, walls: [] }; fl.rooms.push(r); return r; }, part = (fl, axis, at, a, b, door) => { fl.parts.push({ axis, at, a, b, door }); };
  const stair = (fl, x0, x1, z0, z1, axis, up) => { const s = { f: fl.f, x0, x1, z0, z1, axis, up, y0: fl.y, y1: fl.y + fl.H }; out.stairs.push(s); const nf = out.floors[fl.f + 1]; if (nf) nf.holes.push({ x0: x0 - 0.05, x1: x1 + 0.05, z0: z0 - 0.05, z1: z1 + 0.05, stair: s }); return s; };
  const runFor = (H) => Math.ceil(H / 0.2) * 0.27;
  // ---- rooms, by what the building was ----
  if (h.kind === 'chapel') { room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, 'chapel'); for (let z = Rg.z1 - 3.2; z > Rg.z0 + 3.6; z -= 1.5) for (const sx of [-1, 1]) out.items.push({ n: 'pew', f: 0, x: sx * 1.75, z, yaw: Math.PI, fixed: true, s: [0.85, 1, 1], w: 2.6, d: 0.5, hh: 1 }); }
  else if (h.kind === 'cottage') room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, 'cottage');
  else if (h.kind === 'tower') { for (const fl of out.floors) room(fl, fl.R.x0, fl.R.x1, fl.R.z0, fl.R.z1, fl.f === 0 ? 'store' : fl.f === 1 ? 'kitchen' : fl.top ? 'bedroom' : 'tower'); for (const fl of out.floors) if (!fl.top) { const k = fl.f % 4, L = runFor(fl.H), r = fl.R, a = fl.f ? 1.25 : 0.1; if (k === 0) stair(fl, r.x0 + a, r.x0 + a + L, r.z0 + 0.05, r.z0 + 1.2, 'x', 1); else if (k === 1) stair(fl, r.x1 - 1.2, r.x1 - 0.05, r.z0 + 1.25, r.z0 + 1.25 + L, 'z', 1); else if (k === 2) stair(fl, r.x1 - 1.25 - L, r.x1 - 1.25, r.z1 - 1.2, r.z1 - 0.05, 'x', -1); else stair(fl, r.x0 + 0.05, r.x0 + 1.2, r.z1 - 1.25 - L, r.z1 - 1.25, 'z', -1); } }
  else if (h.kind === 'hall' || h.kind === 'warehouse' || h.kind === 'market') {
    const big = room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, h.kind === 'hall' ? fn : h.kind); if (h.kind === 'hall' && W0 >= 16) { const xs = Rg.x1 - 4.2; part(g, 'x', xs, Rg.z0, Rg.z1, Rg.z0 + 1.2 + R(3) * (Rg.z1 - Rg.z0 - 3)); big.x1 = xs - 0.1; room(g, xs + 0.1, Rg.x1, Rg.z0, Rg.z1, 'kitchen'); }
    for (let x = Rg.x0 + 4; x < big.x1 - 2.5; x += 4) for (let z = Rg.z0 + 4; z < Rg.z1 - 2.5; z += 4) if (D0 >= 12 || h.kind === 'warehouse') out.posts.push([x, z, 0]);
    const up = out.floors[1]; if (up) { const r = up.R, L = runFor(g.H);
      if (h.kind === 'warehouse') { const zl = r.z0 + (r.z1 - r.z0) * 0.4; up.voids.push({ x0: r.x0, x1: r.x1, z0: zl, z1: r.z1 }); room(up, r.x0, r.x1, r.z0, zl, 'loft'); stair(g, Rg.x0 + 0.05, Rg.x0 + 1.2, zl, zl + L, 'z', -1); }
      else { const v = { x0: r.x0 + 3, x1: (big.x1 - (Rg.x1 - r.x1)) - 3, z0: r.z0 + 3, z1: r.z1 - 3 }; if (v.x1 - v.x0 > 3 && v.z1 - v.z0 > 2.5) up.voids.push(v); room(up, r.x0, r.x1, r.z0, r.z1, h.kind === 'market' ? 'loft' : 'gallery'); stair(g, Rg.x0 + 0.1, Rg.x0 + 0.1 + L, Rg.z0 + 0.05, Rg.z0 + 1.2, 'x', 1); } }
  } else { // a town house: front room for trade, back room for living, beds upstairs
    const front = fn === 'smithy' ? 'smithy' : fn === 'weaver' ? 'weaver' : fn === 'shop' ? 'shop' : fn === 'workshop' ? 'workshop' : 'parlour';
    if (D0 >= 8) { const zs = Rg.z0 + (Rg.z1 - Rg.z0) * 0.44; part(g, 'z', zs, Rg.x0, Rg.x1, Rg.x0 + 0.9 + R(4) * (Rg.x1 - Rg.x0 - 2.6)); room(g, Rg.x0, Rg.x1, zs + 0.1, Rg.z1, front); if (W0 >= 12) { const xs = Rg.x0 + (Rg.x1 - Rg.x0) * 0.55; part(g, 'x', xs, Rg.z0 + 1.35, zs, Rg.z0 + 1.35 + 0.7 + R(5) * Math.max(0, zs - Rg.z0 - 3.4)); room(g, Rg.x0, xs - 0.1, Rg.z0, zs - 0.1, 'kitchen'); room(g, xs + 0.1, Rg.x1, Rg.z0, zs - 0.1, 'store'); } else room(g, Rg.x0, Rg.x1, Rg.z0, zs - 0.1, 'kitchen'); }
    else room(g, Rg.x0, Rg.x1, Rg.z0, Rg.z1, front === 'parlour' ? 'cottage' : front);
    const up = out.floors[1]; if (up) { const r = up.R, L = runFor(g.H), xr = R(6) < 0.5; if (Rg.x1 - Rg.x0 > L + 0.6) stair(g, xr ? Rg.x1 - 0.1 - L : Rg.x0 + 0.1, xr ? Rg.x1 - 0.1 : Rg.x0 + 0.1 + L, Rg.z0 + 0.05, Rg.z0 + 1.2, 'x', xr ? -1 : 1); else stair(g, Rg.x1 - 1.2, Rg.x1 - 0.05, Rg.z0 + 0.1, Rg.z0 + 0.1 + L, 'z', 1);
      if (W0 >= 8) { const xs = (r.x0 + r.x1) / 2; part(up, 'x', xs, r.z0 + 1.35, r.z1, r.z1 - 1.6 - R(7) * Math.max(0, r.z1 - r.z0 - 4.4)); room(up, r.x0, xs - 0.1, r.z0, r.z1, 'bedroom'); room(up, xs + 0.1, r.x1, r.z0, r.z1, R(8) < 0.5 ? 'bedroom' : 'store'); } else room(up, r.x0, r.x1, r.z0, r.z1, 'bedroom'); }
  }
  // rails along the edges you could fall from
  for (const fl of out.floors) for (const v of fl.voids) out.rails.push({ f: fl.f, x0: v.x0, x1: v.x1, z0: v.z0, z1: v.z1, open: true });
  for (const fl of out.floors) for (const hl of fl.holes) { const s = hl.stair; out.rails.push({ f: fl.f, x0: hl.x0, x1: hl.x1, z0: hl.z0, z1: hl.z1, skip: s.axis === 'x' ? (s.up > 0 ? 'x1' : 'x0') : s.up > 0 ? 'z1' : 'z0' }); }
  // what happened here: one small story per building
  const tale = R(9); out.tale = h.broken ? 'snow' : tale < 0.18 ? 'squat' : tale < 0.3 ? 'barricade' : tale < 0.42 ? 'ransacked' : 'none';
  furnish(h, out, R); return out;
}
function free(r, used, x0, x1, z0, z1) { if (x0 < r.x0 || x1 > r.x1 || z0 < r.z0 || z1 > r.z1) return false; for (const u of used) if (x0 < u[1] && x1 > u[0] && z0 < u[3] && z1 > u[2]) return false; return true; }
function furnish(h, P, R) {
  let k = 0;
  for (const fl of P.floors) for (const r of fl.rooms) {
    const used = [], list = (ROOMS[r.type] || []).slice(); // keep doorways, holes, stairs and the way in clear
    for (const s of P.stairs) if (s.f === fl.f) used.push([s.x0 - 0.3, s.x1 + 0.3, s.z0 - 0.3, s.z1 + 0.3]);
    for (const hl of fl.holes) used.push([hl.x0 - 0.4, hl.x1 + 0.4, hl.z0 - 0.4, hl.z1 + 0.4]);
    for (const v of fl.voids) used.push([v.x0 - 0.2, v.x1 + 0.2, v.z0 - 0.2, v.z1 + 0.2]);
    for (const p of fl.parts) { const d = p.door, w = 1.1; if (p.axis === 'z') used.push([d - w, d + w, p.at - 1.3, p.at + 1.3]); else used.push([p.at - 1.3, p.at + 1.3, d - w, d + w]); }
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
        if (name === 'table' || name === 'longtable') for (const sd of [-1, 1]) if (R(500 + k + sd) < 0.7) { const sx = x + (rot ? sd * 0.75 : (R(501 + k) - 0.5) * w * 0.6), sz = z + (rot ? (R(502 + k) - 0.5) * w * 0.6 : sd * 0.75); P.items.push({ n: 'stool', f: fl.f, x: sx, z: sz, yaw: R(503 + k) * 6, tiny: true }); }
      }
    }
    if (big && (r.type === 'inn' || r.type === 'guild' || r.type === 'chapel')) for (let x = r.x0 + 3; x < r.x1 - 2; x += 5) P.items.push({ n: 'wheel', f: fl.f, x, z: (r.z0 + r.z1) / 2, yaw: 0, hang: true });
  }
  // the story
  const g = P.floors[0], r0 = g.rooms[0];
  if (P.tale === 'squat' && r0) { const x = (r0.x0 + r0.x1) / 2 + 0.6, z = (r0.z0 + r0.z1) / 2 - 0.4; P.items.push({ n: 'firepit', f: 0, x, z, yaw: 0, tiny: true, s: 0.6 }, { n: 'sacks', f: 0, x: x + 1.4, z: z + 0.4, yaw: 1, tiny: true }); }
  if (P.tale === 'ransacked') for (const it of P.items) if ((it.n === 'chest' || it.n === 'table' || it.n === 'stool') && R(600 + it.x) < 0.6) { it.tip = true; }
}
// ---- building it ----------------------------------------------------------------------------------
const SC = { plaster: 3.2, ashlar: 4.4, rubble: 4, timber: 2.2, paving: 2.6, snow: 5, bronze: 0.6 }, LAYER = { plaster: 0, ashlar: 1, rubble: 2, timber: 3, paving: 5, snow: 6, bronze: 8 };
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
export function buildInterior(h, P) {
  const M = new Mesher(P.lights), timberFloor = h.kind !== 'warehouse' && h.kind !== 'chapel' && h.kind !== 'market' && h.fn !== 'smithy', W0 = 4 * h.b, D0 = 4 * h.deep;
  for (const fl of P.floors) {
    const r = fl.R, y = fl.y, top = y + fl.H, holes = fl.holes.concat(fl.voids);
    // floor
    if (fl.f === 0) { M.box(r.x0, y - 0.2, r.z0, r.x1, y + 0.04, r.z1, timberFloor ? 'timber' : 'paving', 'Y'); for (let s = 0; s < 4; s++) { const [nx, nz] = SIDES[s]; for (const [u0, u1, a, , kind] of fl.wall[s]) if (kind === 'door' || kind === 'arc') { const [, , , , tx, tz] = SIDES[s], ex = nx ? nx * (W0 / 2) : 0, ez = nz ? nz * (D0 / 2) : 0; if (nx) M.box(nx > 0 ? r.x1 : ex - 0.05, y - 0.2, tz * u0 < tz * u1 ? tz * u0 : tz * u1, nx > 0 ? ex + 0.05 : r.x0, y + 0.04, tz * u0 < tz * u1 ? tz * u1 : tz * u0, 'paving', 'Y'); else M.box(Math.min(tx * u0, tx * u1), y - 0.2, nz > 0 ? r.z1 : ez - 0.05, Math.max(tx * u0, tx * u1), y + 0.04, nz > 0 ? ez + 0.05 : r.z0, 'paving', 'Y'); } } }
    else M.slab(r.x0, r.x1, r.z0, r.z1, y - 0.3, y + 0.02, holes, 'timber');
    // the inside of the outside walls
    for (let s = 0; s < 4; s++) { const [nx, nz] = SIDES[s], hs = fl.wall[s].map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]); const mat = h.style === 'stone' || h.kind === 'warehouse' || h.kind === 'chapel' || h.kind === 'tower' ? 'ashlar' : 'plaster', T = (u) => (s === 0 || s === 3 ? u : -u);
      const flip = hs.map(([a, b, c, d]) => { const p = T(a), q = T(b); return [Math.min(p, q), Math.max(p, q), y + c, y + d]; });
      const T2 = IN - 0.05; if (nz) M.wall('x', nz > 0 ? r.z1 + T2 / 2 : r.z0 - T2 / 2, T2, r.x0 - T2, r.x1 + T2, y, top, flip, mat, nz > 0 ? 'z' : 'Z'); else M.wall('z', nx > 0 ? r.x1 + T2 / 2 : r.x0 - T2 / 2, T2, r.z0, r.z1, y, top, flip, mat, nx > 0 ? 'x' : 'X');
      // timber framing on plaster walls
      if (mat === 'plaster') { const L = nz ? r.x1 - r.x0 : r.z1 - r.z0, n = Math.max(1, Math.round(L / 2.2)); for (let i = 0; i <= n; i++) { const u = (nz ? r.x0 : r.z0) + (L * i) / n; if (flip.some(([a, b]) => u > a - 0.15 && u < b + 0.15)) continue; if (nz) M.box(u - 0.11, y, nz > 0 ? r.z1 - 0.08 : r.z0, u + 0.11, top, nz > 0 ? r.z1 : r.z0 + 0.08, 'timber'); else M.box(nx > 0 ? r.x1 - 0.08 : r.x0, y, u - 0.11, nx > 0 ? r.x1 : r.x0 + 0.08, top, u + 0.11, 'timber'); } }
    }
    // partitions, with a doorway
    for (const p of fl.parts) { const w = 0.62, H = Math.min(fl.H, 2.5); if (p.axis === 'z') { M.wall('x', p.at, 0.18, p.a, p.b, y, top, [[p.door - w, p.door + w, y, y + H]], 'plaster'); M.box(p.door - w - 0.12, y, p.at - 0.13, p.door + w + 0.12, y + H + 0.2, p.at + 0.13, 'timber', 'Yy'); } else { M.wall('z', p.at, 0.18, p.a, p.b, y, top, [[p.door - w, p.door + w, y, y + H]], 'plaster'); M.box(p.at - 0.13, y, p.door - w - 0.12, p.at + 0.13, y + H + 0.2, p.door + w + 0.12, 'timber', 'Yy'); } }
    // posts carrying the beams
    if (fl.f === 0) for (const [x, z] of P.posts) { M.box(x - 0.17, y, z - 0.17, x + 0.17, top - 0.25, z + 0.17, 'timber'); M.box(x - 0.6, top - 0.5, z - 0.12, x + 0.6, top - 0.25, z + 0.12, 'timber'); M.box(x - 0.3, y, z - 0.3, x + 0.3, y + 0.25, z + 0.3, 'ashlar'); }
    // ceiling and its beams: the next floor, or a ceiling under the roof (broken if the roof is)
    const next = P.floors[fl.f + 1];
    if (!next) { const hole = h.broken && fl.f === h.up ? [{ x0: -W0 * 0.2, x1: W0 * 0.3, z0: -0.5, z1: D0 / 2 - 1 }] : []; M.slab(r.x0 - LIN, r.x1 + LIN, r.z0 - LIN, r.z1 + LIN, top, top + 0.25, hole, 'timber'); if (hole.length) P.lights.push([0, top - 1, D0 / 4, 1.6]); }
    const beams = r.x1 - r.x0 > r.z1 - r.z0 ? 'z' : 'x';
    for (let i = 1; ; i++) { const u = (beams === 'z' ? r.x0 : r.z0) + i * 1.7; if (u > (beams === 'z' ? r.x1 : r.z1) - 0.4) break; const by = (next ? next.y - 0.3 : top) - 0.24; const inHole = (next ? next.holes.concat(next.voids) : []).some((q) => (beams === 'z' ? u > q.x0 && u < q.x1 : u > q.z0 && u < q.z1)); if (inHole && next?.voids.length) continue; if (beams === 'z') M.box(u - 0.12, by, r.z0, u + 0.12, by + 0.24, r.z1, 'timber'); else M.box(r.x0, by, u - 0.12, r.x1, by + 0.24, u + 0.12, 'timber'); }
  }
  // stairs
  for (const s of P.stairs) { const n = Math.ceil((s.y1 - s.y0) / 0.2), rise = (s.y1 - s.y0) / n; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, yy = s.y0 + rise * (i + 1); if (s.axis === 'x') { const a = s.up > 0 ? s.x0 + (s.x1 - s.x0) * t0 : s.x1 - (s.x1 - s.x0) * t1, b = s.up > 0 ? s.x0 + (s.x1 - s.x0) * t1 : s.x1 - (s.x1 - s.x0) * t0; M.box(a, s.y0, s.z0, b, yy, s.z1, 'timber'); } else { const a = s.up > 0 ? s.z0 + (s.z1 - s.z0) * t0 : s.z1 - (s.z1 - s.z0) * t1, b = s.up > 0 ? s.z0 + (s.z1 - s.z0) * t1 : s.z1 - (s.z1 - s.z0) * t0; M.box(s.x0, s.y0, a, s.x1, yy, b, 'timber'); } } }
  // rails
  for (const rl of P.rails) { const fl = P.floors[rl.f], y = fl.y, edges = [['z0', rl.x0, rl.z0, rl.x1, rl.z0], ['z1', rl.x0, rl.z1, rl.x1, rl.z1], ['x0', rl.x0, rl.z0, rl.x0, rl.z1], ['x1', rl.x1, rl.z0, rl.x1, rl.z1]]; for (const [k, ax, az, bx, bz] of edges) { if (rl.skip === k) continue; if (Math.abs(ax - fl.R.x0) < 0.1 && ax === bx || Math.abs(ax - fl.R.x1) < 0.1 && ax === bx || Math.abs(az - fl.R.z0) < 0.1 && az === bz || Math.abs(az - fl.R.z1) < 0.1 && az === bz) continue; M.box(Math.min(ax, bx) - 0.06, y + 0.95, Math.min(az, bz) - 0.06, Math.max(ax, bx) + 0.06, y + 1.05, Math.max(az, bz) + 0.06, 'timber'); const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.9)); for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; M.box(x - 0.05, y, z - 0.05, x + 0.05, y + 0.95, z + 0.05, 'timber'); } } }
  return M;
}
