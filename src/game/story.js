// The one thing worth noticing in each room, and the thing at the bottom.
import * as THREE from 'three';
import { Geo } from '../render/geo.js';
import { solidMat } from '../render/shaders.js';
import { PLACES } from '../data/places.js';
import { special } from '../data/items.js';
import { K } from '../world/grid.js';
import { S } from './state.js';
import { clamp, damp, hash } from '../core/math.js';
import { sfx } from '../core/audio.js';
const W = 0x7a5638, D = 0x4c3524, GD = 0xc39a4a, SN = 0xdfe9ef, CU = 0x4f9a80, ST = 0x59636d, WH = 0xe8dcc0;
const chair = (s, x, z, a) => { const m = s.m; s.at(x, 0, z, a); s.box(0, 0.42, 0, 0.4, 0.05, 0.4, D); s.box(0, 0.45, 0.18, 0.4, 0.5, 0.05, D); for (const p of [-0.16, 0.16]) for (const q of [-0.16, 0.16]) s.box(p, 0, q, 0.05, 0.42, 0.05, D); s.off(); s.m = m; };
const MODELS = {
  heights(s) { for (const a of [-0.55, 0.55]) s.box(a, 0, 0, 0.14, 2.2, 0.14, W); s.box(0, 2.1, 0, 1.3, 0.14, 0.14, W); for (let i = 0; i < 9; i++) s.box(-0.55, 0.75 + i * 0.12 + (i % 2) * 0.02, -0.075, 0.12, 0.012, 0.01, 0xfff3d8); for (let i = 0; i < 6; i++) s.box(0.55, 0.8 + i * 0.15, -0.075, 0.12, 0.012, 0.01, 0xfff3d8); s.box(-0.5, 0, 0.5, 1.2, 0.45, 0.4, D); },
  ledger(s) { s.box(0, 0, 0, 1.5, 0.95, 0.7, W); s.box(0, 0.95, 0, 1.6, 0.06, 0.8, D); s.box(-0.2, 1.01, 0, 0.5, 0.06, 0.36, 0x7a3f36); s.box(-0.2, 1.07, 0, 0.46, 0.01, 0.32, WH); s.cyl(0.5, 1.01, 0.1, 0.09, 0.07, 0.22, 8, 0xffa640, { e: 2 }); },
  table(s) { for (let i = 0; i < 4; i++) { s.box(-1.1 + i * 0.75, 0, -0.5 + (i % 2) * 0.9, 0.6, 0.14, 1.6 * 0.6, [0x7a3f36, 0x3f5a6a, 0x8d8466, 0x5f7a74][i]); s.box(-1.1 + i * 0.75, 0.14, -0.85 + (i % 2) * 0.9, 0.4, 0.1, 0.22, WH); } },
  clocks(s) { s.box(0, 0, 0, 0.6, 2.3, 0.42, 0x5a3222); s.box(0, 1.55, -0.2, 0.44, 0.5, 0.06, WH); s.box(0, 1.7, -0.24, 0.02, 0.2, 0.02, 0x15181c); s.box(0.05, 1.7, -0.24, 0.12, 0.02, 0.02, 0x15181c); s.box(0, 0.4, -0.2, 0.3, 0.9, 0.04, 0x12100e); s.cyl(0, 0.55, -0.24, 0.09, 0.09, 0.03, 10, GD); s.box(0, 2.3, 0, 0.72, 0.14, 0.5, D); s.box(0.9, 0, 0.1, 0.9, 0.8, 0.5, W); for (let i = 0; i < 4; i++) s.box(0.6 + i * 0.2, 0.8, 0.1, 0.14, 0.16 + (i % 2) * 0.08, 0.1, i % 2 ? GD : 0x8a5a33); },
  stage(s) { s.box(0, 0, 0.2, 2.6, 0.45, 1.6, W); s.quad([-1.3, 0.45, 0.95], [-0.4, 0.45, 0.8], [-0.4, 2.9, 0.8], [-1.3, 2.9, 0.95], 0x9a2f28); s.quad([0.4, 0.45, 0.8], [1.3, 0.45, 0.95], [1.3, 2.9, 0.95], [0.4, 2.9, 0.8], 0x9a2f28); s.ball(0, 1.3, 0.7, 0.42, 0x2c3a44, { sy: 0.6 }); s.box(0, 1.28, 0.3, 0.5, 0.05, 0.05, 0xffb347, { e: 1.2 }); for (let i = -2; i <= 2; i++) s.cyl(i * 0.5, 0.45, -0.5, 0.06, 0.08, 0.1, 6, GD, { e: 0.8 }); },
  dinner(s) { s.box(0, 0.72, 0, 1.9, 0.06, 1.0, W); for (const a of [-0.8, 0.8]) for (const b of [-0.38, 0.38]) s.box(a, 0, b, 0.08, 0.72, 0.08, D); s.box(0, 0.78, 0, 1.7, 0.012, 0.84, WH); for (let i = 0; i < 6; i++) { const x = -0.6 + (i % 3) * 0.6, z = i < 3 ? -0.3 : 0.3; s.cyl(x, 0.79, z, 0.1, 0.12, 0.02, 10, 0xf4f6f8); s.cyl(x + 0.17, 0.79, z, 0.025, 0.035, 0.1, 6, 0x9fd2de); } s.cyl(0, 0.79, 0, 0.12, 0.16, 0.14, 8, GD); s.cyl(0.35, 0.79, 0, 0.02, 0.02, 0.22, 5, WH); s.ball(0.35, 1.05, 0, 0.035, 0xffc060, { e: 3, d: 0 }); chair(s, -0.65, -0.95, 0.3); chair(s, 0.1, -0.9, -0.2); chair(s, 0.75, 1.0, 3.4); chair(s, -0.6, 0.75, 3.14); },
  bench(s) { s.box(0, 0.8, 0, 1.9, 0.1, 0.8, W); for (const a of [-0.8, 0.8]) s.box(a, 0, 0, 0.14, 0.8, 0.7, D); s.box(-0.5, 0.9, 0, 0.2, 0.16, 0.2, ST); s.box(0.05, 1.0, 0, 1.1, 0.06, 0.07, 0x2b3138); s.box(0.7, 0.96, 0.03, 0.4, 0.12, 0.06, W); for (let i = 0; i < 4; i++) s.box(-0.8 + i * 0.22, 0.9, 0.3, 0.05, 0.04, 0.2, 0xb9c4cc); },
  altar(s) { s.cyl(0, 0, 0, 1.0, 0.9, 0.2, 10, ST); s.cyl(0, 0.2, 0, 0.5, 0.4, 0.8, 10, ST); s.cyl(0, 1.0, 0, 0.62, 0.66, 0.14, 10, CU); s.ball(0, 1.28, 0, 0.3, 0x39434d, { sy: 0.7 }); s.box(0, 1.27, -0.27, 0.34, 0.025, 0.05, 0xffa040, { e: 1 }); },
  watch(s) { s.box(0, 0, 0, 1.1, 1.0, 0.6, D); s.box(0, 1.0, 0, 1.2, 0.06, 0.7, W); s.box(0, 1.06, 0, 0.44, 0.05, 0.32, 0x2f4a58); s.box(0, 1.11, 0, 0.4, 0.01, 0.28, WH); s.cyl(0.42, 1.06, 0, 0.05, 0.05, 0.26, 6, GD); },
  vats(s) { for (const [x, z, r] of [[-0.6, 0, 0.62], [0.65, 0.2, 0.5]]) { s.cyl(x, 0, z, r, r * 0.94, 0.8, 11, W); s.cyl(x, 0.3, z, r * 1.02, r * 1.02, 0.07, 11, 0x2b3440); s.cyl(x, 0.76, z, r * 0.86, r * 0.86, 0.03, 11, 0x8fc2cc); } },
  pool(s) { s.box(0, 0, 0, 2.8, 0.3, 2.0, 0xb9c0c4); s.box(0, 0.27, 0, 2.4, 0.05, 1.6, 0x9fd8de, { e: 0.12 }); s.cyl(1.2, 0.3, 0.8, 0.12, 0.12, 1.3, 8, CU); s.cyl(-1.2, 0.3, 0.8, 0.12, 0.12, 0.9, 8, CU); },
  pumps(s) { for (const x of [-0.8, 0.8]) { s.cyl(x, 0, 0, 0.5, 0.5, 1.5, 11, CU); s.cyl(x, 1.5, 0, 0.5, 0.12, 0.4, 11, 0x2e5a4d); s.box(x, 0.7, -0.5, 0.36, 0.36, 0.06, WH); s.box(x, 0.88, -0.54, 0.03, 0.14, 0.02, 0xb3402f); } s.box(0, 1.1, 0, 1.2, 0.2, 0.2, CU); },
  pipes(s) { for (let i = 0; i < 4; i++) { s.at(0, 0.35 + i * 0.42, -0.2 + i * 0.12, 0, 0, Math.PI / 2); s.cyl(0, -1.3, 0, 0.16, 0.16, 2.6, 9, i % 2 ? CU : 0x3a7a66); s.off(); s.box(0, 0.48 + i * 0.42, -0.2 + i * 0.12, 2.5, 0.05, 0.22, 0xbfc6cc); } for (const x of [-1.2, 1.2]) s.box(x, 0, 0, 0.14, 2.0, 0.6, 0x2b3440); },
  bed(s) { s.box(0, 0.3, 0, 0.95, 0.18, 1.9, W); s.box(0, 0.48, 0.1, 0.9, 0.14, 1.6, 0x7a3f36); s.box(0, 0.5, -0.75, 0.7, 0.14, 0.34, WH); s.box(0.9, 0, -0.5, 0.5, 0.55, 0.5, D); s.box(0.9, 0.55, -0.5, 0.34, 0.08, 0.26, 0x5a3a2a); for (let i = 0; i < 5; i++) s.cyl(-0.9 + i * 0.12, 1.3 - i * 0.08, 0.6, 0.025, 0.025, 0.4 + i * 0.08, 6, GD); s.box(-0.66, 1.75, 0.6, 0.8, 0.05, 0.05, D); },
  furnace(s) { s.cyl(0, 0, 0, 1.7, 1.6, 0.35, 14, ST, { cap: true }); s.cyl(0, 0.34, 0, 1.15, 1.15, 0.03, 14, 0xff8a2a, { e: 1.3 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; s.box(Math.cos(a) * 1.6, 0.35, Math.sin(a) * 1.6, 0.07, 0.75, 0.07, CU); } for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 6.283; s.at(Math.cos(a) * 1.55, 1.1, Math.sin(a) * 1.55, -a); s.box(0, 0, 0, 0.1, 0.08, 0.84, 0xd9b45a); s.off(); } },
};
const LABEL = { heights: 'Look at the door frame', ledger: 'Read the ledger', table: 'Read the notice', clocks: 'Look at the tall clock', stage: 'Read the programme', dinner: 'Look at the sixth place', bench: 'Look at the half-built rifle', altar: 'Look at the carving', watch: 'Read the watch book', vats: 'Look up the chimney', pool: 'Read the plaque', pumps: 'Look at the gauge', pipes: 'Touch the dust', bed: 'Read the logbook', furnace: 'Lean on the rail' };
export function buildStory(run) {
  const L = run.L, g = run.grid, out = [];
  for (const p of Object.values(L.places)) {
    const inner = p.cells.filter((i) => !p.doors.some((d) => d.i === i)); if (!inner.length) continue;
    const cx = inner.reduce((a, i) => a + g.cx(i), 0) / inner.length, cz = inner.reduce((a, i) => a + g.cz(i), 0) / inner.length;
    const i = inner.slice().sort((a, b) => Math.hypot(g.cx(a) - cx, g.cz(a) - cz) - Math.hypot(g.cx(b) - cx, g.cz(b) - cz) + (L.containers.some((c) => c.i === a) ? 1.5 : 0) - (L.containers.some((c) => c.i === b) ? 1.5 : 0))[0];
    const s = new Geo(); (MODELS[p.story] || MODELS.altar)(s); const m = new THREE.Mesh(s.build(), run.lidMat), x = g.cx(i), z = g.cz(i), y = g.floor[i]; m.position.set(x, y, z); m.rotation.y = p.story === 'pipes' || p.story === 'furnace' ? 0 : Math.floor(hash(i, 2) * 4) * Math.PI / 2;
    run.scene.add(m); run.storyCells.add(i); const r = p.story === 'furnace' ? 1.5 : 0.62; g.addBox(x - r, y, z - r, x + r, y + (p.story === 'table' ? 0.2 : 0.95), z + r, 'prop');
    const t = { key: p.key, x, z, y, name: p.name, label: LABEL[p.story], text: p.note, mesh: m, place: PLACES[p.key] };
    if (p.story === 'heights') t.action = () => (S.quest === 1 && !S.bag.some((b) => b.k === 'frame') ? { text: 'Unscrew Ansa’s door frame', hold: 4, act: () => { run.give(special('frame')); t.gone = true; m.visible = false; run.toast('Nine kilos of somebody’s childhood. Mind the corners.', 'good'); } } : null);
    if (p.story === 'heights' && S.quest >= 2) { t.gone = true; m.visible = false; }
    out.push(t);
  }
  return out;
}
// Something alive. The flux is its breath.
export class Sleeper {
  constructor(run) {
    this.run = run; const g = run.grid; this.x = 66; this.z = 161; this.y = -14; this.near = 0; this.t = 0; this.open = 0; this.lines = 0;
    const s = new Geo(), hide = [0x2b2420, 0x352b24, 0x241f1d];
    for (let a = 0; a < 26; a++) for (let b = 0; b < 12; b++) { const u0 = (a / 26 - 0.5) * 2.2, u1 = ((a + 1) / 26 - 0.5) * 2.2, v0 = (b / 12) * 1.5 - 0.2, v1 = ((b + 1) / 12) * 1.5 - 0.2, P = (u, v) => { const r = 1 + 0.05 * Math.sin(u * 19) * Math.sin(v * 15); return [Math.sin(u) * Math.cos(v) * 26 * r, Math.sin(v) * 20 * r - 4, -Math.cos(u) * Math.cos(v) * 13 * r]; }; s.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), hide[(a * 3 + b * 5) % 3]); }
    for (let i = 0; i < 90; i++) { const u = (hash(i, 1) - 0.5) * 1.9, v = hash(i, 2) * 1.0 + 0.05; if (Math.abs(u) < 0.26 && v < 0.62) continue; const x = Math.sin(u) * Math.cos(v) * 26, y = Math.sin(v) * 20 - 4, z = -Math.cos(u) * Math.cos(v) * 13; s.at(x, y, z, -u, v * 0.6); s.box(0, -0.4, -0.1, 0.9 + hash(i, 3), 0.8, 0.35, 0x453830, { t: 0.5 }); s.off(); }
    this.mat = solidMat({ frost: 0.1 }); this.mat.side = THREE.DoubleSide; this.body = new THREE.Mesh(s.build(), this.mat); this.body.position.set(66, -14, 178.5); run.scene.add(this.body);
    const e = new Geo(); e.ball(0, 0, 0, 3.1, 0xff8a24, { e: 1.5, d: 3 }); const pu = new Geo(); pu.ball(0, 0, -2.2, 1.0, 0x120904, { sy: 2.2, d: 2 }); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; pu.box(Math.cos(a) * 1.9, Math.sin(a) * 1.9 - 0.2, -2.45, 0.08, 0.4, 0.08, 0xffd68a, { e: 1.4 }); }
    this.eye = new THREE.Group(); this.eye.add(new THREE.Mesh(e.build(), this.mat), new THREE.Mesh(pu.build(), this.mat)); this.eye.position.set(66, -8.4, 168.3); run.scene.add(this.eye);
    const lid = (up) => { const q = new Geo(), n = 16, m = 7; for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const t0 = (a / n) * Math.PI, t1 = ((a + 1) / n) * Math.PI, f0 = (b / m) * Math.PI / 2, f1 = ((b + 1) / m) * Math.PI / 2, P = (t, f) => [Math.cos(t) * 3.55, Math.sin(t) * Math.sin(f) * 3.55 * up, -Math.sin(t) * Math.cos(f) * 3.55]; q.quad(P(t0, f0), P(t1, f0), P(t1, f1), P(t0, f1), (a + b) % 2 ? 0x3a2f28 : 0x332923); } const h = new THREE.Mesh(q.build(), this.mat); h.position.copy(this.eye.position); run.scene.add(h); return h; };
    this.up = lid(1); this.lo = lid(-1); g.addBox(60, -16, 163.6, 72, 2, 168, 'prop');
    this.lamp = { x: 66, y: -8, z: 159, hue: 'fire', pow: 1.2, r: 30, steady: true }; run.lamps.push(this.lamp, { x: 56, y: -12, z: 158, hue: 'fire', pow: 0.5, r: 16 }, { x: 78, y: -12, z: 158, hue: 'fire', pow: 0.5, r: 16 });
  }
  update(dt) {
    this.t += dt; const p = this.run.player, d = Math.hypot(p.x - 66, p.z - 164), n = p.y < -11 ? clamp(1 - (d - 5) / 22) : 0; this.near = damp(this.near, n, 1.2, dt); const br = Math.sin(this.t * 0.55);
    this.body.scale.set(1 + br * 0.012, 1 + br * 0.03, 1 + br * 0.035); if (br > 0.2 && !this.ex) { this.ex = true; if (n > 0.02) sfx('breath', n); } if (br < -0.2) this.ex = false;
    this.open = damp(this.open, n > 0.45 ? 0.62 : n > 0.05 ? 0.1 : 0.02, 0.9, dt); this.up.rotation.x = this.open * 0.95; this.lo.rotation.x = -this.open * 0.6; this.eye.rotation.y = clamp(Math.atan2(-(p.x - 66), -(p.z - 168)) , -0.4, 0.4) * 1; this.eye.rotation.x = -0.12; this.lamp.pow = 0.5 + this.open * 2.2 + br * 0.12;
    if (n > 0.3 && Math.random() < dt * 14) this.run.fx.add(66 + (Math.random() - 0.5) * 22, -13, 160 + (Math.random() - 0.5) * 7, 0, 0.7 + Math.random(), 0, 4, 0.06, [1, 0.6, 0.25], 0, 0, 0.9);
    if (n > 0.5 && !this.seen) { this.seen = true; sfx('breath', 1.2); this.run.toast('There is no furnace.', 'big'); this.run.ui.tip('eye', 'The warmth on every weapon bench in the city came from here.'); }
  }
  listen() {
    const T = ['It breathes out. Nine floors up, a tunnel you walked through this morning opens by a hand’s width.', 'The gray dust on the floor is the same dust in the jars. It is not ash. It is skin.', 'You count between breaths. You have counted this before. It is the time between the chimes and the ice.', 'One day somebody will decide whether to wake it, leave it, or finish what the empire started. Not today. Today you are holding a gun and it is looking at you.'];
    this.run.ui.note({ name: 'The Hearth', text: T[Math.min(this.lines, T.length - 1)] }); this.lines++; sfx('breath', 1);
  }
}
