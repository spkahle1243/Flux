// Walks (and sprints) at every door of every enterable building from a few metres out, the way a player would, and counts
// how often you end up inside, and how often the body grabs the wall and starts climbing instead.
import { Town } from '../src/scenes/town.js'; import { Mover } from '../src/core/mover.js'; import { SIDES } from '../src/scenes/interior.js';
const seed = +(process.argv[2] || 5), t = new Town(seed); let n = 0, inside = 0, climbed = 0, stuck = 0; const fails = {};
for (const h of t.houses) { if (!h.enter || h.locked) continue; const W0 = 4 * h.b, D0 = 4 * h.deep;
  h.bays.forEach((L, s) => L.forEach((k, i) => { if (k !== 'door' && k !== 'arc') return; const [nx, nz, , , tx, tz] = SIDES[s], Ln = s % 2 ? D0 : W0, u = -Ln / 2 + 4 * (i + 0.5), half = (nx ? W0 : D0) / 2;
    for (const [run, off, ang] of [[0, 0, 0], [1, 0, 0], [0, 0.45, 0.35], [1, -0.4, -0.3]]) {
      const [sx, sz] = t.world(h, nx * (half + 3.0) + tx * (u + off * 2), nz * (half + 3.0) + tz * (u + off * 2)), [gx, gz] = t.world(h, nx * (half - 1.5) + tx * u, nz * (half - 1.5) + tz * u), b = { x: sx, z: sz, y: t.ground(sx, sz), face: 0 }, mv = new Mover(t, b);
      if (Math.abs(b.y - h.y) > 1.9 || t.solid(sx, b.y + 1, sz) || t.zonesAt(sx, sz, 0).length) continue; n++; // a start nobody could stand on
      let got = false, cl = false;
      for (let f = 0; f < 240; f++) { const dx = gx - b.x, dz = gz - b.z, l = Math.hypot(dx, dz) || 1; mv.step(1 / 60, { wx: dx / l, wz: dz / l, run: !!run, jump: false, jumpHeld: false, crouch: false, dodge: false }); if (b.state === 'climb') { cl = true; break; } if (t.zonesAt(b.x, b.z, 0).some((z) => z.h === h)) { got = true; break; } }
      if (got) inside++; else if (cl) climbed++; else { stuck++; const key = h.gm?.door || k; fails[key] = (fails[key] || 0) + 1; } } })); }
console.log(`seed ${seed}: ${n} approaches, inside ${inside} (${(100 * inside / n).toFixed(0)}%), climbed instead ${climbed}, stuck ${stuck}`, JSON.stringify(fails));
