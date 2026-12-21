// Climbs buildings with the movement code alone, the way a player would: jump at a window column, push up, find the route.
// Reports how many houses can be climbed to the roof from the front, how often the climber gets stuck, and how long it takes.
import { Town } from '../src/scenes/town.js'; import { Mover } from '../src/core/mover.js'; import { SIDES } from '../src/scenes/interior.js'; import { holdsOf } from '../src/core/holds.js';
const t = new Town(+(process.argv[2] || 5)); let tried = 0, roof = 0, grabbed = 0, time = 0; const why = {};
for (const h of t.houses) { if (!h.climb || h.up < 1 || tried >= 40) continue; const H = holdsOf(h)[0]; if (!H.length) continue; const W0 = 4 * h.b, D0 = 4 * h.deep;
  // stand in front of the first window column (a sill or a lintel low down), facing the wall
  const low = H.filter((q) => q.y - h.y < 2.9 && q.y - h.y > 0.9 && q.k !== 'stone').sort((a, q) => a.y - q.y)[0]; if (!low) continue; const u = (low.u0 + low.u1) / 2, [sx, sz] = t.world(h, u, D0 / 2 + 0.45), g = t.ground(sx, sz); if (Math.abs(g - h.y) > 0.5) continue; tried++;
  const b = { x: sx, z: sz, y: g, face: h.yaw }, mv = new Mover(t, b), wn = [Math.sin(h.yaw), Math.cos(h.yaw)]; let n = 0, on = false, done = false, lastY = 0, still = 0;
  for (; n < 60 * 40; n++) { const into = { wx: -wn[0], wz: -wn[1] }, jump = n === 2 || (b.state === 'climb' && still > 50 && n % 30 === 0); // push up; now and then try a jump up, or shift sideways to find a route
    const sideways = still > 90 && (still % 150) < 75 ? (Math.floor(still / 300) % 2 ? 1 : -1) : 0, tx = Math.cos(h.yaw), tz = -Math.sin(h.yaw), inp = b.state === 'climb' ? { wx: into.wx * (sideways ? 0.2 : 1) + tx * sideways, wz: into.wz * (sideways ? 0.2 : 1) + tz * sideways, jump } : { wx: into.wx, wz: into.wz, jump };
    mv.step(1 / 60, inp); if (b.state === 'climb') on = true; if (on && b.state === 'move' && !b.air && b.y > h.top - 3.5) { done = true; break; } if (b.y - lastY < 0.3) still++; else { still = 0; lastY = b.y; } }
  if (on) grabbed++; if (done) { roof++; time += n / 60; } else { const k = !on ? 'never got on' : b.state === 'climb' ? 'stuck at ' + (b.cl.y - h.y).toFixed(1) + ' of ' + (h.top - h.y).toFixed(1) : 'fell off'; why[k] = (why[k] || 0) + 1; } }
console.log(`tried ${tried}, got on ${grabbed}, reached the roof ${roof} (avg ${(time / Math.max(1, roof)).toFixed(1)} s)`, JSON.stringify(why));
