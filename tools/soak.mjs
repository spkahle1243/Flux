// A bot plays day after day. Looks for crashes, stuck people and silly numbers.
import { start } from './play.mjs'; const DAYS = +process.argv[2] || 8, g = await start({ w: 320, h: 180 });
await g.ev(() => { document.querySelector('#title .btn').click(); I.free = true; const a = FLUX.app; for (const c of [a.ui]) c.frame = () => {}; a.R.render = () => {}; });
for (let d = 0; d < DAYS; d++) {
  const r = await g.ev((style) => {
    const A = FLUX.app, S = FLUX.S, t0 = performance.now(); A.ui.close(); for (const i of [0, 1]) if (!S.eq[i]) { const k = S.shelf.findIndex((q) => q.t === 'weapon'); if (k >= 0) S.eq[i] = S.shelf.splice(k, 1)[0].w; } S.ammo.shaft.plain = Math.max(S.ammo.shaft.plain, 15); S.ammo.charge.plain = Math.max(S.ammo.charge.plain || 0, style > 1 ? 8 : 2);
    A.descend(); const w = A.world, p = w.player, g = w.grid, out = { day: S.day, flux: w.flux, npc: w.npcs.length }; let path = null, k = 0, goal = null, stuck = 0, lx = 0, lz = 0, acts = 0, n = 0, dead = false, maxS = 0, loot = 0, talks = 0; const seenState = {};
    for (let t = 0; t < 900 && A.world === w; t += 0.1) {
      if (A.ui.open) { const b = [...document.querySelectorAll('#panel [data-hot],#panel .opts .btn:not([disabled])')]; talks++; if (b.length && Math.random() < 0.8) b[Math.floor(Math.random() * Math.min(4, b.length))].click(); if (A.ui.open) A.ui.close(); }
      if (A.ui.lootO) { A.ui.lootAll(); loot++; if (A.ui.lootO) A.ui.lootClose(); }
      const late = w.phase === 'flux' ? w.left() < 200 : w.phase === 'dawn';
      if (!path) { const o = late ? w.L.exits.find((e) => e.ch === '@') : w.spots.filter((s) => !s.empty && !s.hidden)[Math.floor(Math.random() * 9)] || w.L.exits[0]; goal = o; path = g.path(g.at(p.x, p.z), o.i); k = 0; if (!path) { n++; if (n > 60 && late) break; } }
      if (path) { const c = path[k]; if (c === undefined) { path = null; I.mz = 0; const f = w.foc; if (f) { I.edge.add('use'); I.useHeld = true; acts++; } step(0.1); if (p.busy) step(Math.min(6, p.busy.len + 0.2)); I.useHeld = false; continue; } const dx = g.cx(c) - p.x, dz = g.cz(c) - p.z, dd = Math.hypot(dx, dz); if (dd < (w.storyCells.has(c) ? 2 : 0.9)) k++; else { p.yaw = Math.atan2(-dx, -dz); I.mz = 1; } }
      const foe = w.npcs.find((q) => q.active && q.state === 'fight' && q.seesYou); if ((foe || Math.random() < 0.004 * style) && !p.dead) { const q = foe || w.npcs.find((z) => z.active && Math.hypot(z.x - p.x, z.z - p.z) < 16); if (q) { p.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)); p.pitch = Math.atan2(q.eyeY() - 0.4 - p.eye, Math.hypot(q.x - p.x, q.z - p.z)); } if (style > 1 && Math.random() < 0.3) I.edge.add('s2'); I.mz = 0; I.fire = true; step(0.9); I.fire = false; step(0.1); }
      const res = step(0.1); if (!isFinite(p.x + p.y + p.z)) return { ...out, bad: 'player NaN' }; for (const q of w.npcs) { if (!isFinite(q.x + q.y + q.z)) return { ...out, bad: 'npc NaN ' + q.name }; seenState[q.state] = 1; if (q.state !== 'gone' && q.y < -30) return { ...out, bad: 'npc fell ' + q.name }; } if (p.y < -30) return { ...out, bad: 'player fell ' + p.x + ',' + p.z };
      stuck = Math.hypot(p.x - lx, p.z - lz) < 0.02 && path ? stuck + 0.1 : 0; lx = p.x; lz = p.z; if (stuck > 2) { path = null; stuck = 0; I.edge.add('jump'); out.stuck = (out.stuck || 0) + 1; }
    }
    const done = A.world !== w; if (!done) { out.unfinished = { ph: w.phase, t: w.t.toFixed(0), x: p.x.toFixed(0), z: p.z.toFixed(0), path: !!path, foc: w.foc?.text }; w.end('home'); } I.mz = 0; const txt = document.querySelector('#panel h2')?.innerText; return { ...out, end: txt, loot, talks, falls: S.tally.falls, hp: Math.round(S.hp), coin: S.coin, shelf: S.shelf.length, thaw: S.thaw.length, states: Object.keys(seenState).join(), news: S.crews.news.filter((q) => q.day === S.day - 1).map((q) => q.t).slice(0, 3), dead: S.crews.people.filter((q) => !q.alive).length, rest: Math.round(S.restless), ms: Math.round(performance.now() - t0) };
  }, 1 + (d % 3)); console.log(JSON.stringify(r)); if (r.bad) break;
}
await g.b.close();
