// Every sound is made here, in code. In this game sound is a rule, so it has to be heard.
let A = null, out, rev, wind, windF, hum, humG, vol = 0.8;
const rnd = () => Math.random() * 2 - 1;
let nb;
export function startAudio() {
  if (A) { A.resume?.(); return; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = A.createGain(); out.gain.value = vol; const comp = A.createDynamicsCompressor(); out.connect(comp); comp.connect(A.destination);
  nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd();
  const ir = A.createBuffer(2, A.sampleRate * 2.4, A.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = rnd() * Math.pow(1 - i / q.length, 2.6); }
  rev = A.createConvolver(); rev.buffer = ir; const rg = A.createGain(); rg.gain.value = 0.5; rev.connect(rg); rg.connect(out);
  const n = A.createBufferSource(); n.buffer = nb; n.loop = true; windF = A.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 260; windF.Q.value = 0.8; wind = A.createGain(); wind.gain.value = 0.02; n.connect(windF); windF.connect(wind); wind.connect(out); n.start();
  hum = A.createOscillator(); hum.frequency.value = 38; humG = A.createGain(); humG.gain.value = 0; const h2 = A.createOscillator(); h2.frequency.value = 57.3; hum.connect(humG); h2.connect(humG); humG.connect(out); hum.start(); h2.start();
}
export const setVol = (v) => { vol = v; if (out) out.gain.value = v; };
export function ambience(w, pulse) { if (!A) return; wind.gain.setTargetAtTime(0.012 + w * 0.06, A.currentTime, 0.6); windF.frequency.setTargetAtTime(220 + w * 420, A.currentTime, 1); humG.gain.setTargetAtTime(pulse, A.currentTime, 0.15); }
const env = (g, a, d, v, t = A.currentTime) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function noise(dur, f0, f1, v, { type = 'bandpass', q = 1, a = 0.003, wet = 0.2, t = 0 } = {}) {
  const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), T = A.currentTime + t; s.buffer = nb; s.loop = true; s.loopStart = Math.random(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dur); env(g, a, dur, v, T); s.connect(f); f.connect(g); g.connect(out); if (wet) { const w = A.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); } s.start(T, Math.random()); s.stop(T + dur + a + 0.05);
}
function tone(f0, f1, dur, v, { type = 'sine', a = 0.004, wet = 0.3, t = 0 } = {}) {
  const o = A.createOscillator(), g = A.createGain(), T = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), T + dur); env(g, a, dur, v, T); o.connect(g); g.connect(out); if (wet) { const w = A.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); } o.start(T); o.stop(T + dur + a + 0.05);
}
const ear = { x: 0, y: 0, z: 0 };
export const setEar = (x, y, z) => { ear.x = x; ear.y = y; ear.z = z; };
const SFX = {
  step: (v) => noise(0.07, 900 + Math.random() * 500, 300, 0.10 * v, { q: 0.7, wet: 0.08 }), land: (v) => { noise(0.14, 500, 120, 0.3 * v); tone(90, 45, 0.12, 0.3 * v); },
  draw: (v) => noise(0.35, 500, 1300, 0.05 * v, { q: 5, wet: 0 }), bow: (v) => { tone(190, 90, 0.16, 0.4 * v, { type: 'triangle' }); noise(0.1, 2600, 900, 0.16 * v); }, throw: (v) => noise(0.16, 900, 2200, 0.16 * v, { q: 2 }),
  xbow: (v) => { tone(120, 60, 0.12, 0.5 * v, { type: 'square', wet: 0.2 }); noise(0.08, 3000, 700, 0.3 * v); }, air: (v) => { noise(0.12, 4200, 900, 0.45 * v, { q: 0.8 }); tone(420, 120, 0.06, 0.16 * v); }, line: (v) => { noise(0.2, 2200, 500, 0.5 * v); tone(150, 60, 0.18, 0.4 * v, { type: 'square' }); }, reel: (v) => noise(0.12, 1500, 1800, 0.12 * v, { q: 8, wet: 0 }),
  powder: (v) => { noise(0.5, 2600, 70, 1.5 * v, { type: 'lowpass', wet: 1.6 }); tone(130, 28, 0.35, 1.2 * v, { wet: 0.8 }); }, steam: (v) => { noise(1.1, 5200, 400, 0.9 * v, { type: 'lowpass', wet: 0.9 }); tone(70, 30, 0.7, 0.9 * v); }, fork: (v) => { for (const f of [523, 1046.5, 1575]) tone(f, f * 0.996, 2.2, 0.12 * v, { wet: 0.9 }); },
  thunk: (v) => { tone(260, 110, 0.07, 0.35 * v, { type: 'triangle' }); noise(0.05, 1800, 600, 0.2 * v); }, ping: (v) => tone(2400, 1900, 0.12, 0.12 * v), bell: (v) => { for (const [f, g] of [[880, 1], [1320, 0.6], [2210, 0.4], [2960, 0.2]]) tone(f, f * 0.998, 1.8, 0.22 * g * v, { wet: 0.9 }); },
  hurt: (v) => { noise(0.16, 700, 200, 0.5 * v); tone(180, 80, 0.15, 0.4 * v, { type: 'triangle' }); }, hit: (v) => { noise(0.07, 1400, 400, 0.4 * v); tone(140, 70, 0.08, 0.3 * v); }, head: (v) => { tone(900, 500, 0.1, 0.3 * v, { type: 'triangle' }); noise(0.08, 2000, 500, 0.4 * v); }, shield: (v) => { tone(520, 300, 0.12, 0.35 * v, { type: 'square' }); noise(0.06, 3000, 1500, 0.2 * v); },
  creak: (v) => { const f = 180 + Math.random() * 260; tone(f, f * (0.6 + Math.random() * 0.9), 0.5 + Math.random() * 0.5, 0.13 * v, { type: 'sawtooth', a: 0.12, wet: 1.2 }); noise(0.5, 1200, 2600, 0.07 * v, { q: 12, a: 0.1, wet: 0.9 }); }, crack: (v) => { noise(0.2, 5200, 700, 1.0 * v, { wet: 0.9 }); tone(1700, 240, 0.14, 0.35 * v, { type: 'triangle', wet: 1 }); }, fall: (v) => { noise(1.3, 1500, 60, 1.6 * v, { type: 'lowpass', wet: 1.1 }); tone(80, 25, 0.9, 1.1 * v); for (let i = 0; i < 7; i++) noise(0.14, 3000 + Math.random() * 2500, 900, 0.5 * v, { t: 0.1 + Math.random() * 0.8, wet: 0.8 }); }, drip: (v) => tone(1500 + Math.random() * 900, 900, 0.05, 0.08 * v, { wet: 1.4 }),
  chime: (v) => { const S = [523.3, 587.3, 698.5, 784, 932.3]; for (let i = 0; i < 9; i++) { const f = S[Math.floor(Math.random() * 5)] * (Math.random() < 0.4 ? 2 : 1); tone(f, f * 0.999, 2.6, 0.12 * v, { t: i * 0.24 + Math.random() * 0.12, wet: 1.3 }); } },
  loot: (v) => { noise(0.09, 800, 1600, 0.16 * v); tone(520, 780, 0.09, 0.1 * v, { t: 0.05 }); }, click: (v) => tone(700, 520, 0.04, 0.1 * v, { wet: 0 }), craft: (v) => { for (let i = 0; i < 3; i++) { tone(1300, 900, 0.07, 0.2 * v, { type: 'triangle', t: i * 0.13 }); noise(0.04, 4000, 2000, 0.14 * v, { t: i * 0.13 }); } }, coin: (v) => { tone(1800, 2100, 0.1, 0.1 * v); tone(2400, 2600, 0.14, 0.1 * v, { t: 0.07 }); }, good: (v) => { tone(392, 392, 0.5, 0.12 * v); tone(587, 587, 0.7, 0.12 * v, { t: 0.14 }); }, bad: (v) => { tone(220, 200, 0.5, 0.16 * v, { type: 'triangle' }); tone(233, 180, 0.7, 0.12 * v, { type: 'triangle', t: 0.1 }); }, pump: (v) => noise(0.18, 500, 1500, 0.14 * v, { q: 2, wet: 0 }), reload: (v) => { tone(380, 260, 0.05, 0.16 * v, { type: 'square', wet: 0 }); noise(0.05, 2200, 1200, 0.1 * v, { t: 0.06, wet: 0 }); }, fire: (v) => noise(0.5, 600, 1400, 0.25 * v, { a: 0.05 }), breath: (v) => { noise(2.6, 130, 320, 0.7 * v, { type: 'lowpass', a: 1.1, wet: 1 }); tone(36, 30, 2.6, 0.5 * v, { a: 1 }); },
  voice: (v, p = 1) => { for (let i = 0; i < 3; i++) tone((150 + Math.random() * 50) * p, (120 + Math.random() * 70) * p, 0.09, 0.13 * v, { type: 'triangle', t: i * 0.11, wet: 0.35 }); },
};
export function sfx(name, v = 1, at = null, extra) { if (!A || A.state !== 'running' || !SFX[name]) return; if (at) { const d = Math.hypot(at.x - ear.x, (at.y ?? ear.y) - ear.y, at.z - ear.z); v *= 1 / (1 + Math.pow(d / 11, 1.7)); } if (v < 0.015) return; try { SFX[name](v, extra); } catch { /* a sound is never worth a crash */ } }
