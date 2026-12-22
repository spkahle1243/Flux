// Playing the foley (synth.js): each sound is rendered once in a few variants the first time it's wanted, then played with a little
// change of pitch each time, quieter, duller and more to one side the further off it is, with the street or the room answering.
import { render, echo, SR } from './synth.js';
let ctx = null, out = null, wetS = null, wetR = null, noiseBuf = null, indoors = false; const bank = new Map(), lastV = new Map();
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.attack.value = 0.002; out.release.value = 0.12; const g = ctx.createGain(); g.gain.value = 0.85; out.connect(g); g.connect(ctx.destination);
  const verb = (room) => { const c = ctx.createConvolver(), [a, b] = echo(room), e = ctx.createBuffer(2, a.length, SR); e.copyToChannel(a, 0); e.copyToChannel(b, 1); c.normalize = true; c.buffer = e; const w = ctx.createGain(); w.gain.value = room ? 0.5 : 0.42; c.connect(w); w.connect(out); return c; }; wetS = verb(false); wetR = verb(true);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = (Math.random() * 2 - 1) * 0.6 + b * 2.5; }
  // everything a fight needs, rendered by a worker while nothing is happening; without one, only the commonest, a little at a time
  const list = []; const add = (n, ks, who = [0]) => { for (const w of who) for (const k of ks) for (let v = 0; v < N; v++) list.push([n, v, k, w]); };
  add('loose', [1, 2 / 3]); add('nock', [2 / 3]); add('full', [2 / 3]); add('creak', [0, 1 / 3, 2 / 3, 1]); for (const n of ['hitFlesh', 'hitHead', 'swSpear', 'swKnife', 'parry', 'stepSand', 'stepStone', 'roll', 'cloth', 'pass', 'break', 'unsheathe', 'fall', 'slam', 'dropWood', 'dropMetal']) add(n, [2 / 3]); for (const n of ['hitClay', 'hitSand', 'hitWood']) add(n, [0]); add('hitShield', [0, 1]); add('swBlade', [1 / 3, 1]); add('swClub', [1 / 3, 1]); add('cut', [1 / 3, 1]); add('batter', [1 / 3, 1]); add('block', [1 / 3, 2 / 3, 1]); add('tick', [0, 1]);
  const short = list.length; add('v:hurt', [2 / 3], [5, 0, 1, 2, 3, 4]); for (const k of ['effort', 'heavy', 'die', 'alert', 'order', 'taunt', 'flee', 'roar']) add('v:' + k, [2 / 3], [0, 1, 2, 3, 4]); add('v:effort', [2 / 3], [5]);
  const slowly = () => { let i = 0; const next = () => { if (i >= short) return; sample(...list[i++]); setTimeout(next, 90); }; next(); }; try { const w = new Worker('foley.js', { type: 'module' }); let n = 0; w.onmessage = (e) => { const { id, a } = e.data; if (!bank.has(id)) keep(id, a); if (++n === list.length) w.terminate(); }; w.onerror = () => { w.terminate(); slowly(); }; for (const [name, v, q, voice] of list) w.postMessage({ id: `${name}|${v}|${key(q)}|${voice}`, name, v, q: key(q) / 3, voice }); } catch { slowly(); }
}
const ok = () => ctx && ctx.state === 'running', now = () => ctx.currentTime;
const N = 3, key = (k) => Math.round(k * 3), keep = (id, a) => { const b = ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); bank.set(id, b); return b; };
function sample(name, v, k, voice) { const q = key(k), id = `${name}|${v}|${q}|${voice}`; let b = bank.get(id); if (!b) { b = keep(id, render(name, v + 1, q / 3, voice)); stats.late++; } return b; }
export const stats = { late: 0, played: {}, get ready() { return bank.size; }, get out() { return out; }, get ctx() { return ctx; } };
export const HERE = { v: 1, pan: 0, d: 0 };
// distance and direction from the listener to a point
export function place(lx, lz, yaw, x, z) { const dx = x - lx, dz = z - lz, d = Math.hypot(dx, dz), r = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d + 1e-3); return { v: 1 / (1 + d * 0.085), pan: Math.max(-0.85, Math.min(0.85, r * Math.min(1, d / 2.5))), d }; }
// play a sound by name. at: from place(); k: how hard; gain, rate, delay; voice: whose throat
export function play(name, at = HERE, { k = 0.5, gain = 1, rate = 1, delay = 0, voice = 0, wet = 1 } = {}) {
  if (!ok() || at.v * gain < 0.012) return; let v = Math.floor(Math.random() * N); if (v === lastV.get(name)) v = (v + 1) % N; lastV.set(name, v); // never the same one twice running
  stats.played[name] = (stats.played[name] || 0) + 1; const s = ctx.createBufferSource(); s.buffer = sample(name, v, k, voice); s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); const g = ctx.createGain(); g.gain.value = at.v * gain; let last = g; s.connect(g);
  if (at.d > 6) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 15000 / (1 + (at.d - 6) * 0.13)); g.connect(f); last = f; } const p = ctx.createStereoPanner(); p.pan.value = at.pan; last.connect(p); p.connect(out);
  const w = ctx.createGain(); w.gain.value = wet * (0.16 + Math.min(0.5, at.d * 0.018)); last.connect(w); w.connect(indoors ? wetR : wetS); s.start(now() + delay);
}
export const voice = (kind, at, who = 0, gain = 0.8, rate = 1) => play('v:' + kind, at, { voice: who, gain, rate });
// ---- the bow ----
let creakT = 0;
export function creak(draw, dt) { creakT -= dt; if (creakT > 0 || draw >= 1) return; creakT = 0.09 + Math.random() * 0.06; play('creak', HERE, { k: draw, gain: 0.34 + draw * 0.3, wet: 0.3 }); }
export const strain = () => play('creak', HERE, { k: 1, gain: 0.3, rate: 0.8, wet: 0.3 }); // the arm tiring
export const full = () => play('full', HERE, { gain: 0.6, wet: 0.2 });
export const nock = (at = HERE, gain = 0.45) => play('nock', at, { gain });
export function release(power, quiet = 1, at = null) { const a = at || { v: quiet, pan: 0, d: quiet < 1 ? (1 / quiet - 1) / 0.085 : 0 }; play('loose', a, { k: power, gain: 0.95, rate: at ? 1.08 : 1 }); }
export const whiz = (v = 1, pan = 0) => play('pass', { v, pan, d: 1 }, { gain: 0.9 });
const HIT = { snow: 'hitSand', sand: 'hitSand', stone: 'hitStone', body: 'hitFlesh', head: 'hitHead', shield: 'hitShield', wood: 'hitWood', clay: 'hitClay' };
export const impact = (kind, v = 1, pan = 0, d = 0) => play(HIT[kind] || 'hitWood', { v, pan, d }, { gain: 0.95, k: 0 });
export const bell = (v = 1, pan = 0) => play('bell', { v: Math.max(v, 0.15), pan, d: (1 / v - 1) / 0.085 }, { gain: 0.8 });
export const hitmark = (head) => play('tick', HERE, { k: head ? 1 : 0, gain: 0.5, wet: 0 });
export const hurt = () => { play('batter', HERE, { k: 0.3, gain: 0.7 }); voice('hurt', HERE, 5, 0.6); };
export const pickup = () => play('nock', HERE, { gain: 0.5, rate: 1.15 });
export const cough = () => play('cough', HERE, { gain: 0.7 });
let beatT = 0; export function heart(hp, dt) { if (hp > 34 || hp <= 0) { beatT = 0; return; } beatT -= dt; if (beatT <= 0) { beatT = 0.62 + hp * 0.011; play('heart', HERE, { gain: 0.8 - hp * 0.012, wet: 0 }); } }
// The wind: one long loop of filtered noise, louder and brighter as the storm rises, muffled when there are walls round you.
let windSrc = null, windF = null, windG = null, windF2 = null;
export function wind(k, inside) {
  indoors = inside; if (!ok()) return;
  if (!windSrc) { windSrc = ctx.createBufferSource(); windSrc.buffer = noiseBuf; windSrc.loop = true; windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.7; windF2 = ctx.createBiquadFilter(); windF2.type = 'lowpass'; windG = ctx.createGain(); windG.gain.value = 0; windSrc.connect(windF); windF.connect(windF2); windF2.connect(windG); windG.connect(out); windSrc.start(); }
  const t = now(), gust = 0.75 + 0.25 * Math.sin(t * 0.7) * Math.sin(t * 1.9 + 1), v = (0.025 + 0.42 * Math.pow(k, 1.2)) * gust * (inside ? 0.35 : 1);
  windG.gain.setTargetAtTime(v, t, 0.25); windF.frequency.setTargetAtTime(260 + 900 * k * gust, t, 0.3); windF2.frequency.setTargetAtTime(inside ? 500 : 1400 + 3000 * k, t, 0.3);
}
