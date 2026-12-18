// Walks every enterable building on a 0.3 m grid from each door, floor to floor, and reports rooms, floors and stair tops
// that can't be reached, and anything placed in a stair's way.
import { Town } from '../src/scenes/town.js';
const t = new Town(+(process.argv[2] || 5)), bad = [], kinds = {}; let n = 0, rooms = 0, floors = 0, stairs = 0;
// the same test the player's body makes: nothing in the way between knee and head height, within its radius
const clear = (x, y, z, r = 0.3) => { for (const o of t.near(x, z)) { if (y + 1.7 < o.y0 || y + 0.35 > o.y1) continue; const dx = x - o.x, dz = z - o.z; if (o.circle ? Math.hypot(dx, dz) < o.r + r : Math.abs(dx * o.c - dz * o.s) < o.hw + r && Math.abs(dx * o.s + dz * o.c) < o.hd + r) return false; } return true; };
for (const h of t.houses) { if (!h.enter || h.locked) continue; n++; const P = h.plan, W0 = 4 * h.b, D0 = 4 * h.deep, seen = new Map(), q = [], step = 0.3, key = (x, z, y) => `${Math.round(x / step)},${Math.round(z / step)},${Math.round(y * 2)}`;
  // start just outside each door
  h.bays.forEach((L, s) => L.forEach((k, i) => { if (k !== 'door' && k !== 'arc') return; const N = [[0, 1], [1, 0], [0, -1], [-1, 0]][s], T = [[1, 0], [0, -1], [-1, 0], [0, 1]][s], Ln = s % 2 ? D0 : W0, u = -Ln / 2 + 4 * (i + 0.5), half = (N[0] ? W0 : D0) / 2, lx = N[0] * (half + 1.1) + T[0] * u, lz = N[1] * (half + 1.1) + T[1] * u, y = t.ground(...t.world(h, lx, lz).slice(0, 1), t.world(h, lx, lz)[1]); q.push([lx, lz, t.ground(...t.world(h, lx, lz))]); }));
  for (const s of q) seen.set(key(...s), s);
  while (q.length) { const [lx, lz, y] = q.pop(); for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const nx = lx + dx, nz = lz + dz; if (Math.abs(nx) > W0 / 2 + 1.6 || Math.abs(nz) > D0 / 2 + 1.6) continue; const [wx, wz] = t.world(h, nx, nz), ny = t.ground(wx, wz, y + 0.6); if (ny - y > 0.62 || y - ny > 0.62) continue; if (!clear(wx, ny, wz)) continue; const k = key(nx, nz, ny); if (seen.has(k)) continue; const c = [nx, nz, ny]; seen.set(k, c); q.push(c); } }
  const cells = [...seen.values()], near = (x, z, y, r = 1.2) => cells.some(([cx, cz, cy]) => Math.abs(cx - x) < r && Math.abs(cz - z) < r && Math.abs(cy - y) < 0.5);
  for (const fl of P.floors) { floors++; if (!cells.some(([, , cy]) => Math.abs(cy - fl.y - (fl.f ? 0.02 : 0.04)) < 0.3)) bad.push([h.type, 'floor ' + fl.f + ' not reached']);
    for (const r of fl.rooms) { rooms++; const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; if (!cells.some(([x, z, y]) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && Math.abs(y - fl.y) < 0.4)) bad.push([h.type, `room ${r.type} on floor ${fl.f} not reached`]); void cx; void cz; } }
  for (const s of P.stairs) if (s.axis !== 'n') { stairs++; for (const it of P.items) { if (it.f !== s.f || it.hang) continue; const [w, d] = it.w ? [it.w, it.d] : [0.5, 0.5]; if (it.x + w / 2 > s.x0 && it.x - w / 2 < s.x1 && it.z + d / 2 > s.z0 && it.z - d / 2 < s.z1) bad.push([h.type, `${it.n} on a stair`]); } }
  kinds[h.type] = (kinds[h.type] || 0) + 1; }
const by = {}; for (const [k, why] of bad) { const w = why.replace(/[0-9]/g, '#'); by[k + ': ' + w] = (by[k + ': ' + w] || 0) + 1; }
console.log(`checked ${n} buildings (${Object.keys(kinds).length} types), ${floors} floors, ${rooms} rooms, ${stairs} flights: ${bad.length} problems`); console.log(by);
