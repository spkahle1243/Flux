// Runs the storm clock forward in the walk: checks exposure fills outside, drains under a roof, hurts when full; photographs the storm.
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; const require = createRequire('/home/claude/.npm-global/lib/node_modules/'); const { chromium } = require('playwright');
const T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', json: 'application/json' }, srv = http.createServer((q, s) => { const f = 'dist/look' + (q.url === '/' ? '/index.html' : q.url.split('?')[0]); if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(8116);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: '--enable-unsafe-webgpu --enable-features=Vulkan --use-vulkan=swiftshader --use-angle=swiftshader --no-sandbox --disable-gpu-watchdog'.split(' ') }), p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' && !/404|fonts|ERR_/.test(m.text())) console.log('console', m.text().slice(0, 400)); });
await p.addInitScript(() => { window.HOLD = true; }); await p.goto('http://localhost:8116/'); await p.waitForFunction('window.READY');
const shot = async (n) => { await p.evaluate(async () => { WALK.st.render(); await WALK.st.r.backend.device?.queue.onSubmittedWorkDone(); }); await p.screenshot({ path: `shots/${n}.png` }); };
await p.evaluate(() => { window.RUN = (sec, step = 1 / 20) => { for (let i = 0; i < sec / step; i++) WALK.step(step); }; });
const st = () => p.evaluate(() => { const S = WALK.fight.storm, F = WALK.fight; return `${S.phase} k=${S.k.toFixed(2)} exp=${S.exposure.toFixed(0)} hp=${Math.round(F.P.hp)} alive=${F.P.alive} shelter=${F.sheltered} at ${WALK.b.x.toFixed(0)},${WALK.b.z.toFixed(0)}`; });
// walk a little way from camp so it doesn't count as shelter, face the town
await p.evaluate(() => { const b = WALK.b, t = WALK.fight.town; Object.assign(b, { x: -10, z: 46, vx: 0, vz: 0 }); b.y = b.ry = t.ground(-10, 46); b.yaw = -1.62; RUN(1); });
console.log('start', await st()); await shot('storm_0clear');
await p.evaluate(() => { WALK.fight.storm.call(); RUN(4); }); console.log('called', await st());
await p.evaluate(() => RUN(40)); console.log('rising', await st()); await shot('storm_1rising');
await p.evaluate(() => RUN(40)); console.log('full', await st()); await shot('storm_2full');
await p.evaluate(() => RUN(30)); console.log('exposed 30s more', await st());
await p.evaluate(() => RUN(20)); console.log('exposed 20s more', await st());
// shelter in the nearest enterable building
const r = await p.evaluate(() => { const F = WALK.fight, b = WALK.b, t = F.town; let best = null; for (const h of t.houses) if (h.enter) { const d = Math.hypot(h.x - b.x, h.z - b.z); if (!best || d < best.d) best = { h, d }; } const h = best.h, fl = h.plan.floors[0]; const [x, z] = t.world(h, (fl.R.x0 + fl.R.x1) / 2, (fl.R.z0 + fl.R.z1) / 2); F.P.hp = 100; F.P.alive = true; Object.assign(b, { x, z, vx: 0, vz: 0 }); b.y = b.ry = t.ground(x, z, fl.y + 0.5); RUN(15); return h.type + ' ' + best.d.toFixed(0); });
console.log('indoors 15s (' + r + ')', await st()); await shot('storm_3inside');
await p.evaluate(() => RUN(120)); console.log('later', await st());
await b.close(); srv.close(); process.exit(0);
