// A handful of buildings are locked. Each lock's key lies somewhere else in the valley, in a building you can walk into.
// Most doors stay open: a locked door should feel like a find, not a chore.
import { SIDES, ITEM, doorShape } from './interior.js';
import { rng } from '../core/math.js';
const NAME = { hall: (h) => (h.fn === 'inn' ? 'the inn' : 'the guild hall'), warehouse: () => 'the warehouse', tower: () => 'the tower house', chapel: () => 'the chapel', house: (h) => 'the ' + ({ home: 'house', counting: 'counting house', smithy: 'smithy', weaver: 'weaver\u2019s house' }[h.fn] || h.type), long: (h) => 'the ' + h.type, market: () => 'the market hall', cottage: () => 'the cottage' };
const OWNERS = ['Harl', 'Venn', 'Osk', 'Mirel', 'Tobb', 'Saar', 'Ketter', 'Brannoc'];
export function makeLocks(town, seed = 11) {
  const r = rng(seed), open = town.houses.filter((h) => h.enter), near = (x, z) => { let best = null, d0 = 1e9; for (const p of town.pois) { const d = Math.hypot(p.x - x, p.z - z); if (d < d0) { d0 = d; best = p; } } return best && d0 < 90 ? ' by ' + best.name : ''; };
  const pick = (kind, n) => open.filter((h) => h.kind === kind && !h.locked).sort(() => r() - 0.5).slice(0, n);
  const locked = [...pick('hall', 1), ...pick('warehouse', 2), ...pick('tower', 1), ...pick('chapel', 1), ...pick('house', 2)];
  const doors = [], keys = [];
  for (const h of locked) {
    h.locked = true; const own = OWNERS[doors.length ? new Set(doors.map((d) => d.h)).size : 0], base = NAME[h.kind](h), name = (h.kind === 'chapel' || h.fn === 'inn' ? base : own + '\u2019s ' + base.replace(/^the /, '')) + near(h.x, h.z), W0 = 4 * h.b, D0 = 4 * h.deep;
    h.bays.forEach((L, s) => L.forEach((k, i) => { if (k !== 'door' && k !== 'arc') return; const [nx, nz, Lk, yl, tx, tz] = SIDES[s], Ln = Lk === 'W' ? W0 : D0, u = -Ln / 2 + 4 * (i + 0.5), half = (nx ? W0 : D0) / 2, lx = nx * (half - 0.25) + tx * u, lz = nz * (half - 0.25) + tz * u, [x, z] = town.world(h, lx, lz), shape = doorShape(h, s, i), w = shape[0];
      const o = { x, z, yaw: h.yaw + yl, hw: w, hd: 0.3, y0: h.y - 0.3, y1: h.y + (k === 'arc' ? 3.3 : 2.8), lockedDoor: true }; town.block(o); doors.push({ h, name, x, z, y: h.y, yaw: h.yaw + yl, w, H: o.y1 - h.y, o, open: false, arc: k === 'arc', shape }); })); }
  // keys: on a table, a chest or a counter in some other open building, well away from its lock
  const spots = (h) => { const P = h.plan, out = []; for (const it of P.items) { if (!['table', 'longtable', 'chest', 'counter', 'altar', 'crates'].includes(it.n) || it.tip) continue; const fl = P.floors[it.f], hh = it.hh ?? ITEM[it.n][2]; out.push([it.x, fl.y + hh + 0.02, it.z]); } if (!out.length) { const fl = P.floors[0], R = fl.rooms[0]; out.push([(R.x0 + R.x1) / 2, fl.y + 0.04, (R.z0 + R.z1) / 2]); } return out; };
  for (const d0 of doors.filter((d, i, a) => a.findIndex((q) => q.h === d.h) === i)) {
    const far = open.filter((h) => !h.locked && Math.hypot(h.x - d0.h.x, h.z - d0.h.z) > 70 && Math.hypot(h.x - d0.h.x, h.z - d0.h.z) < 260 && !keys.some((k) => k.h === h)); const h = far[Math.floor(r() * far.length)] || open.find((q) => !q.locked);
    const S = spots(h), [lx, y, lz] = S[Math.floor(r() * S.length)], [x, z] = town.world(h, lx, lz); keys.push({ name: d0.name, x, y, z, yaw: r() * 6, h, taken: false, lock: d0.h });
  }
  return { doors, keys, has: new Set() };
}
// what's within reach: a key to take, or a locked door to try
export function reach(L, x, y, z) {
  let best = null, d0 = 1e9;
  for (const k of L.keys) { if (k.taken) continue; const d = Math.hypot(k.x - x, k.z - z); if (d < 1.7 && Math.abs(k.y - y - 0.8) < 1.4 && d < d0) { d0 = d; best = { kind: 'key', k }; } }
  for (const d of L.doors) { if (d.open) continue; const q = Math.hypot(d.x - x, d.z - z); if (q < 2.3 && Math.abs(d.y - y) < 1.5 && q < d0) { d0 = q; best = { kind: 'door', d }; } }
  return best;
}
export function use(L, t) { // → what to tell the player
  if (!t) return null;
  if (t.kind === 'key') { t.k.taken = true; L.has.add(t.k.name); return `Took the key to ${t.k.name}`; }
  const d = t.d; if (!L.has.has(d.name)) return `Locked. It needs the key to ${d.name}.`;
  for (const q of L.doors) if (q.name === d.name) { q.open = true; q.o.y0 = 1e9; q.o.y1 = -1e9; } return `Unlocked ${d.name}`;
}
