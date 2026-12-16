// Prints today's map and checks that every place can be reached.
import { layCity } from '../src/world/city.js';
for (const [day, flux] of [[1, 'normal'], [7, 'long'], [12, 'normal']]) {
  const L = layCity({ seed: 5, day, flux }), g = L.grid;
  console.log(`day ${day} ${flux}: containers ${L.containers.length}, piles ${L.piles.length}, lamps ${L.lamps.length}, props ${L.props.length}, spurs ${L.spurs.length}`);
  for (const p of Object.values(L.places)) { const ok = p.cells.every((i) => L.reach[i]); if (!ok || !p.doors.length) console.log('  cannot reach', p.key, p.name, p.doors.length); }
  for (const e of L.exits) if (!L.reach[e.i]) console.log('  exit not reachable', e.ch);
  if (day === 7) for (let z = 0; z < L.H; z++) { let s = ''; for (let x = 0; x < L.W; x++) { const i = g.i(x, z); s += g.kind[i] === 0 ? '#' : L.reach[i] ? (g.bld[i] || (g.stress[i] >= 0.75 ? 'w' : g.stress[i] >= 0.45 ? '~' : '.')) : 'x'; } console.log(s); }
}
