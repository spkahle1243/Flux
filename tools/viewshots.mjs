import { open } from './shot.mjs';
const { b, p } = await open(process.cwd() + '/dist/view.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
const V = { prom: [20, 1.7, 52, 1.55, 0.05, 0.2], street: [40, 1.7, 50.5, -1.5, 0.22, 0.2], square: [56, 1.7, 88, 0.6, 0.3, 0.3], chapel: [88, 1.7, 88, -0.75, 0.3, 0.35], temple: [70, -7.3, 114, 3.14, 0.28, 0.4], dusk: [104, 1.7, 70, 1.5, 0.2, 0.84] };
for (const k of process.argv[2] ? process.argv[2].split(',') : Object.keys(V)) { const r = await p.evaluate((a) => window.shot(...a), V[k]); console.log(k, JSON.stringify(r)); await p.screenshot({ path: `shots/${k}.png` }); }
await b.close();
