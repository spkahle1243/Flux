import { open } from './shot.mjs';
const { b, p } = await open(process.cwd() + '/dist/view.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
const V = { firn: [26, 11.7, 22, -0.7, -0.05, 0.1], street: [24, 1.7, 51, -1.5, 0.12, 0.2], dusk: [60, 1.7, 70, 0.9, 0.12, 0.84], inside: [30, 1.7, 80, -0.3, 0, 0.3], stairs: [68, 1.7, 84, 3.14, -0.25, 0.3], under: [60, -7.3, 128, 1.2, 0.05, 0.3], hearth: [66, -12.3, 158, 3.14, 0.1, 0.5] };
for (const k of process.argv[2] ? process.argv[2].split(',') : Object.keys(V)) { const r = await p.evaluate((a) => window.shot(...a), V[k]); console.log(k, JSON.stringify(r)); await p.screenshot({ path: `shots/${k}.png` }); }
await b.close();
