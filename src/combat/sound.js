// Every sound is made on the spot from noise and oscillators: no files to load.
// Horizon's team credit much of their bow's feel to its sound, so the bow gets the most care:
// the creak of the draw rising with tension, the twang and whip of the release, the thunk of the arrow landing.
let ctx = null, out = null, noiseBuf = null;
const now = () => ctx.currentTime;
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 4; const g = ctx.createGain(); g.gain.value = 0.8; out.connect(g); g.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = (Math.random() * 2 - 1) * 0.6 + b * 2.5; }
}
const ok = () => ctx && ctx.state === 'running';
function env(g, t, a, peak, d, end = 0.0001) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d); }
function noise(t, dur, f, q, peak, a = 0.004, type = 'bandpass', pan = 0, rate = 1) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); env(g, t, a, peak, dur); const p = ctx.createStereoPanner(); p.pan.value = pan; s.connect(fl); fl.connect(g); g.connect(p); p.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + a + dur + 0.05); return fl;
}
function tone(t, f0, f1, dur, peak, type = 'sine', pan = 0) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = ctx.createGain(); env(g, t, 0.003, peak, dur); const p = ctx.createStereoPanner(); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(out); o.start(t); o.stop(t + dur + 0.05); }
// distance and direction from the listener to a point: quieter far away, panned left or right
export function place(lx, lz, yaw, x, z) { const dx = x - lx, dz = z - lz, d = Math.hypot(dx, dz), r = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d + 1e-3); return { v: 1 / (1 + d * 0.09), pan: Math.max(-0.9, Math.min(0.9, r)) }; }
// the draw: a creak that tightens as the string comes back; call every frame while drawing
let creakT = 0;
export function creak(draw, dt) { if (!ok()) return; creakT -= dt; if (creakT > 0 || draw >= 1) return; creakT = 0.05 + Math.random() * 0.05; noise(now(), 0.05, 380 + draw * 900, 9, 0.05 + draw * 0.06, 0.01); }
export function full() { if (!ok()) return; tone(now(), 1900, 1700, 0.08, 0.025, 'triangle'); }
export function release(power, quiet = 1) { if (!ok()) return; const t = now(); tone(t, 140 + power * 60, 70, 0.22, 0.32 * power * quiet, 'triangle'); tone(t, 420, 300, 0.07, 0.12 * quiet, 'square'); noise(t, 0.16, 1400, 1.2, 0.22 * power * quiet, 0.002, 'bandpass'); noise(t + 0.02, 0.35, 900, 0.7, 0.08 * power * quiet, 0.03, 'bandpass'); }
export function whiz(v = 1, pan = 0) { if (!ok()) return; const f = noise(now(), 0.32, 2000, 2, 0.12 * v, 0.06, 'bandpass', pan); f.frequency.exponentialRampToValueAtTime(600, now() + 0.35); }
export function impact(kind, v = 1, pan = 0) { if (!ok() || v < 0.03) return; const t = now();
  if (kind === 'snow') { noise(t, 0.09, 700, 0.8, 0.22 * v, 0.003, 'lowpass', pan); }
  else if (kind === 'stone') { noise(t, 0.05, 3200, 3, 0.3 * v, 0.001, 'bandpass', pan); tone(t, 900, 500, 0.05, 0.08 * v, 'triangle', pan); }
  else if (kind === 'body') { noise(t, 0.12, 260, 1.4, 0.55 * v, 0.002, 'lowpass', pan); tone(t, 120, 60, 0.12, 0.3 * v, 'sine', pan); }
  else { noise(t, 0.1, 500, 2.5, 0.4 * v, 0.001, 'bandpass', pan); tone(t, 230, 120, 0.12, 0.28 * v, 'triangle', pan); } }
export function bell(v = 1, pan = 0) { if (!ok()) return; const t = now(); for (const [f, a] of [[880, 0.18], [1320, 0.08], [2210, 0.05]]) tone(t, f, f * 0.995, 2.2, a * v, 'sine', pan); }
export function hitmark(head) { if (!ok()) return; const t = now(); tone(t, head ? 1600 : 1100, head ? 1500 : 1000, 0.06, 0.09, 'triangle'); if (head) tone(t + 0.05, 2400, 2300, 0.08, 0.06, 'sine'); }
export function hurt() { if (!ok()) return; const t = now(); noise(t, 0.18, 300, 1, 0.5, 0.002, 'lowpass'); tone(t, 90, 45, 0.25, 0.4, 'sine'); }
// a voice, roughly: a buzz through two vowel formants
export function shout(kind, v = 1, pan = 0) { if (!ok() || v < 0.04) return; const t = now(), o = ctx.createOscillator(); o.type = 'sawtooth'; const f0 = kind === 'alert' ? 190 : kind === 'die' ? 150 : 165; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(kind === 'alert' ? f0 * 1.35 : f0 * 0.7, t + (kind === 'alert' ? 0.25 : 0.4)); const g = ctx.createGain(), dur = kind === 'alert' ? 0.45 : kind === 'die' ? 0.6 : 0.3; env(g, t, 0.03, 0.22 * v, dur); const p = ctx.createStereoPanner(); p.pan.value = pan; const sum = ctx.createGain(); for (const [f, q] of [[kind === 'die' ? 520 : 700, 6], [1150, 8]]) { const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; o.connect(fl); fl.connect(sum); } sum.connect(g); g.connect(p); p.connect(out); o.start(t); o.stop(t + dur + 0.1); }
export function swing(v = 1, pan = 0) { if (!ok()) return; const f = noise(now(), 0.25, 500, 1.5, 0.2 * v, 0.05, 'bandpass', pan); f.frequency.exponentialRampToValueAtTime(1600, now() + 0.22); }
export function pickup() { if (!ok()) return; const t = now(); noise(t, 0.05, 2500, 4, 0.12, 0.002); tone(t + 0.03, 700, 900, 0.06, 0.05, 'triangle'); }
export function step(v = 1, pan = 0) { if (!ok() || v < 0.05) return; noise(now(), 0.06, 900, 0.9, 0.06 * v, 0.004, 'lowpass', pan); }
// The wind: one long loop of filtered noise, louder and brighter as the storm rises, muffled when there are walls round you.
let windSrc = null, windF = null, windG = null, windF2 = null;
export function wind(k, inside, dt = 0.016) {
  if (!ok()) return;
  if (!windSrc) { windSrc = ctx.createBufferSource(); windSrc.buffer = noiseBuf; windSrc.loop = true; windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.7; windF2 = ctx.createBiquadFilter(); windF2.type = 'lowpass'; windG = ctx.createGain(); windG.gain.value = 0; windSrc.connect(windF); windF.connect(windF2); windF2.connect(windG); windG.connect(out); windSrc.start(); }
  const t = now(), gust = 0.75 + 0.25 * Math.sin(t * 0.7) * Math.sin(t * 1.9 + 1), v = (0.025 + 0.42 * Math.pow(k, 1.2)) * gust * (inside ? 0.35 : 1);
  windG.gain.setTargetAtTime(v, t, 0.25); windF.frequency.setTargetAtTime(260 + 900 * k * gust, t, 0.3); windF2.frequency.setTargetAtTime(inside ? 500 : 1400 + 3000 * k, t, 0.3);
}
export function cough() { if (!ok()) return; const t = now(); noise(t, 0.12, 700, 1.2, 0.25, 0.01); noise(t + 0.2, 0.1, 650, 1.2, 0.18, 0.01); }
