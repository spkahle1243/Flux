// How a body fights. A pose says where the arms, trunk and weapon are; a move is a wind-up pose, a strike pose and how long each
// part takes; a stance is what you hold between moves. You and the raiders use the same ones, so they obey the same rules.
import * as THREE from 'three/webgpu';
import { reach } from './bow.js';
const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), SHL = new THREE.Vector3(-0.215, 1.345, 0.01), HAND = new THREE.Vector3(0, -0.32, -0.02);
// aR, aL: [forward and up, out to its side]; fR, fL: elbow; tw: trunk turned left +; ln: leaning back +, forward -; dip: down; w: the
// weapon in the fist, 0 in line with the forearm, 1.6 square to it, up; sp: a spear's [yaw, pitch]; sh: a shield's [yaw, pitch, lift]
const BASE = { aR: [0.3, 0.2], fR: 0.6, aL: [0.25, -0.2], fL: 0.6, tw: 0, ln: 0, dip: 0, w: 1.6, sp: [0.08, 0.02], sh: [0, 0, 0] }, P = (o) => ({ ...BASE, ...o });
export const STANCE = {
  club: P({ aR: [0.65, 0.4], fR: 1.35, aL: [0.75, -0.25], fL: 0.95, tw: -0.4, ln: -0.12, dip: -0.05, w: 1.35 }),
  sword: P({ aR: [0.45, 0.45], fR: 1.35, aL: [0.95, -0.05], fL: 1.0, tw: -0.25, ln: -0.12, dip: -0.07, w: 1.25 }),
  spear: P({ aR: [-0.3, 0.3], fR: 1.35, aL: [0.9, -0.1], fL: 0.5, tw: -0.65, ln: -0.12, dip: -0.07 }),
  knife: P({ aR: [0.75, 0.3], fR: 1.3, aL: [0.7, -0.35], fL: 1.2, tw: -0.2, ln: -0.32, dip: -0.14, w: 0.5 }),
  edge: P({ aR: [0.6, 0.35], fR: 1.2, aL: [0.5, -0.3], fL: 1.0, tw: -0.25, ln: -0.12, dip: -0.05, w: 1.0 }),
  guard: P({ aR: [1.35, -0.35], fR: 1.35, aL: [1.25, 0.25], fL: 1.25, tw: 0.05, ln: 0.02, dip: -0.08, w: 1.5 }),
  shieldUp: P({ aR: [0.2, 0.5], fR: 1.3, aL: [1.25, 0.05], fL: 1.0, tw: -0.12, ln: -0.18, dip: -0.16, w: 1.3, sh: [0, 0.1, 0.12] }),
  carrySpear: P({ aR: [0.35, 0.25], fR: 0.75, sp: [0, 1.35] }), carryShield: P({ aL: [0.2, -0.3], fL: 0.7, sh: [0.9, 0, -0.1] }),
  open: P({ aR: [0.2, 1.2], fR: 0.3, aL: [0.1, -1.1], fL: 0.3, ln: 0.38, dip: -0.05, w: 0.4, sh: [1.3, 0, -0.1], sp: [-0.9, 0.5] }),
  point: P({ aL: [1.55, -0.1], fL: 0.05, tw: -0.3, ln: 0.02, aR: [0.5, 0.35], fR: 1.2, w: 1.4 }), beat: P({ aR: [1.9, 0.5], fR: 0.9, aL: [1.5, -0.6], fL: 0.7, ln: 0.16, w: 1.2, sp: [0, 1.1] }),
};
const S = (o) => ({ kind: 'light', arc: 1.1, lunge: 1.2, poise: 20, sw: 'swClub', on: 'batter', ...o });
export const MOVES = {
  // club
  swipe: S({ W: P({ aR: [1.5, 1.45], fR: 0.6, aL: [0.5, -0.5], tw: -0.95, ln: 0.05, w: 0.95 }), H: P({ aR: [1.35, -0.7], fR: 0.2, aL: [0.1, -0.7], tw: 0.75, ln: -0.2, dip: -0.08, w: 0.35 }), wind: 0.52, act: 0.15, rec: 0.5, dmg: 19, reach: 2.35, arc: 1.25 }),
  swipeBack: S({ W: P({ aR: [1.35, -0.8], fR: 0.6, tw: 0.8, w: 0.9 }), H: P({ aR: [1.35, 1.2], fR: 0.2, tw: -0.7, ln: -0.18, dip: -0.06, w: 0.3 }), wind: 0.3, act: 0.14, rec: 0.55, dmg: 16, reach: 2.35, arc: 1.25 }),
  slam: S({ kind: 'heavy', W: P({ aR: [2.85, 0.15], fR: 0.8, aL: [2.7, -0.1], fL: 0.95, ln: 0.28, dip: 0.02, w: 1.45 }), H: P({ aR: [1.25, 0.02], fR: 0.15, aL: [1.2, 0.1], fL: 0.25, ln: -0.62, dip: -0.24, w: 0.45 }), wind: 0.95, act: 0.14, rec: 1.0, dmg: 40, reach: 2.5, arc: 0.7, lunge: 1.8, slam: true, poise: 60 }),
  charge: S({ kind: 'heavy', W: P({ aR: [0.4, 0.6], fR: 1.5, aL: [1.2, 0.3], fL: 1.4, ln: -0.45, dip: -0.14, tw: 0.5, w: 1.4 }), H: P({ aR: [0.9, -0.5], fR: 0.4, aL: [1.3, 0.4], fL: 1.2, ln: -0.5, dip: -0.12, tw: 0.9, w: 0.7 }), wind: 0.75, act: 1.15, rec: 0.9, dmg: 30, reach: 1.5, arc: 1.0, lunge: 0, run: 8.4, poise: 80, on: 'batter' }),
  // sword and shield
  cut: S({ W: P({ aR: [2.3, 0.75], fR: 1.3, aL: [0.9, -0.1], fL: 1.0, tw: -0.6, ln: 0.04, w: 1.2, sh: [0.25, 0, 0] }), H: P({ aR: [0.85, -0.5], fR: 0.2, aL: [0.4, -0.5], tw: 0.55, ln: -0.24, dip: -0.08, w: 0.35, sh: [0.7, 0, -0.1] }), wind: 0.42, act: 0.12, rec: 0.45, dmg: 17, reach: 2.05, arc: 0.95, sw: 'swBlade', on: 'cut' }),
  cutBack: S({ W: P({ aR: [1.5, -0.75], fR: 1.0, aL: [0.8, -0.1], fL: 1, tw: 0.6, w: 1.0 }), H: P({ aR: [1.4, 1.1], fR: 0.15, aL: [0.4, -0.4], tw: -0.6, ln: -0.18, dip: -0.05, w: 0.3 }), wind: 0.28, act: 0.12, rec: 0.5, dmg: 14, reach: 2.05, arc: 1.2, sw: 'swBlade', on: 'cut' }),
  bash: S({ W: P({ aR: [0.1, 0.5], fR: 1.4, aL: [0.35, -0.05], fL: 1.9, tw: 0.35, ln: 0.12, dip: -0.08, w: 1.2 }), H: P({ aR: [-0.1, 0.6], fR: 1.2, aL: [1.45, 0.1], fL: 0.15, tw: -0.45, ln: -0.34, dip: -0.1, w: 1.2, sh: [0, 0.1, 0.05] }), wind: 0.36, act: 0.12, rec: 0.6, dmg: 9, reach: 1.75, arc: 0.7, lunge: 1.9, push: 6, poise: 50, sw: 'cloth', on: 'bash' }),
  // spear
  thrust: S({ kind: 'light', W: P({ aR: [-0.85, 0.25], fR: 1.85, aL: [0.75, 0], fL: 0.7, tw: -0.95, ln: 0.05, sp: [0.05, 0.02] }), H: P({ aR: [0.95, 0.05], fR: 0.55, aL: [1.3, 0], fL: 0.15, tw: 0.15, ln: -0.34, dip: -0.12, sp: [0.02, -0.03] }), wind: 0.48, act: 0.11, rec: 0.42, dmg: 20, reach: 3.3, arc: 0.32, lunge: 1.0, sw: 'swSpear', on: 'cut' }),
  sweep: S({ W: P({ aR: [0.7, 0.9], fR: 1.0, aL: [1.0, -0.5], fL: 0.5, tw: -1.1, sp: [-1.2, -0.12] }), H: P({ aR: [0.8, -0.2], fR: 0.6, aL: [0.9, -0.7], fL: 0.3, tw: 0.8, ln: -0.15, dip: -0.1, sp: [1.0, -0.2] }), wind: 0.6, act: 0.2, rec: 0.6, dmg: 15, reach: 2.9, arc: 1.5, lunge: 0.4, push: 4, sw: 'swClub', on: 'batter' }),
  impale: S({ kind: 'heavy', W: P({ aR: [-1.0, 0.3], fR: 1.9, aL: [1.1, 0], fL: 0.4, tw: -1.15, ln: 0.12, dip: -0.2, sp: [0.05, 0.08] }), H: P({ aR: [1.25, 0], fR: 0.25, aL: [1.4, 0.1], fL: 0.1, tw: 0.35, ln: -0.5, dip: -0.16, sp: [0, -0.04] }), wind: 0.85, act: 0.2, rec: 0.95, dmg: 34, reach: 3.0, arc: 0.3, lunge: 4.6, sw: 'swSpear', on: 'cut', poise: 40 }),
  // knife
  slash: S({ W: P({ aR: [1.3, 1.1], fR: 1.1, aL: [0.6, -0.5], fL: 1.3, tw: -0.6, ln: -0.2, dip: -0.12, w: 0.6 }), H: P({ aR: [1.35, -0.6], fR: 0.2, aL: [0.2, -0.6], fL: 1.0, tw: 0.6, ln: -0.4, dip: -0.14, w: 0.2 }), wind: 0.26, act: 0.09, rec: 0.24, dmg: 9, reach: 1.75, arc: 1.0, lunge: 1.5, poise: 8, sw: 'swKnife', on: 'cut' }),
  slashBack: S({ W: P({ aR: [1.3, -0.7], fR: 0.9, tw: 0.6, ln: -0.25, dip: -0.12, w: 0.6 }), H: P({ aR: [1.4, 1.0], fR: 0.15, tw: -0.5, ln: -0.38, dip: -0.12, w: 0.2 }), wind: 0.17, act: 0.09, rec: 0.3, dmg: 9, reach: 1.75, arc: 1.1, lunge: 1.0, poise: 8, sw: 'swKnife', on: 'cut' }),
  pounce: S({ kind: 'heavy', W: P({ aR: [2.5, 0.5], fR: 1.3, aL: [0.8, -0.6], fL: 1.2, tw: -0.5, ln: -0.35, dip: -0.34, w: 0.2 }), H: P({ aR: [0.9, -0.1], fR: 0.1, aL: [1.1, -0.2], fL: 0.4, tw: 0.4, ln: -0.6, dip: -0.2, w: 0.1 }), wind: 0.6, act: 0.34, rec: 0.75, dmg: 26, reach: 1.7, arc: 0.7, lunge: 5.2, leap: 3.6, poise: 30, sw: 'swKnife', on: 'cut' }),
  // an archer with someone in his face
  shove: S({ W: P({ aR: [0.8, 0.3], fR: 1.8, aL: [0.8, -0.3], fL: 1.8, ln: 0.12 }), H: P({ aR: [1.5, 0.1], fR: 0.15, aL: [1.5, -0.1], fL: 0.15, ln: -0.35, dip: -0.05 }), wind: 0.3, act: 0.1, rec: 0.55, dmg: 5, reach: 1.6, arc: 0.8, lunge: 0.8, push: 7, sw: 'cloth', on: 'batter' }),
  // yours
  e1: S({ W: P({ aR: [2.1, 0.95], fR: 1.2, aL: [0.5, -0.5], fL: 0.9, tw: -0.7, w: 0.9 }), H: P({ aR: [0.95, -0.6], fR: 0.2, aL: [0.1, -0.6], tw: 0.6, ln: -0.25, dip: -0.08, w: 0.3 }), wind: 0.13, act: 0.1, rec: 0.3, dmg: 18, reach: 2.25, arc: 1.1, lunge: 1.6, poise: 20, sw: 'swBlade', on: 'cut' }),
  e2: S({ W: P({ aR: [1.4, -0.8], fR: 0.8, tw: 0.75, w: 0.8 }), H: P({ aR: [1.45, 1.15], fR: 0.15, aL: [0.6, -0.4], tw: -0.6, ln: -0.18, dip: -0.05, w: 0.25 }), wind: 0.13, act: 0.1, rec: 0.32, dmg: 18, reach: 2.25, arc: 1.3, lunge: 1.4, poise: 20, sw: 'swBlade', on: 'cut' }),
  e3: S({ kind: 'heavy', W: P({ aR: [2.8, 0.2], fR: 1.1, aL: [2.5, -0.1], fL: 1.3, ln: 0.2, w: 1.0 }), H: P({ aR: [1.1, -0.1], fR: 0.12, aL: [0.8, 0.1], fL: 0.5, ln: -0.5, dip: -0.2, w: 0.45 }), wind: 0.26, act: 0.11, rec: 0.5, dmg: 32, reach: 2.35, arc: 0.8, lunge: 2.4, poise: 48, sw: 'swBlade', on: 'cut' }),
  eh: S({ kind: 'heavy', W: P({ aR: [2.8, 0.2], fR: 1.1, aL: [2.5, -0.1], fL: 1.3, ln: 0.24, w: 1.1 }), H: P({ aR: [1.1, -0.1], fR: 0.12, aL: [0.8, 0.1], fL: 0.5, ln: -0.55, dip: -0.22, w: 0.45 }), wind: 0.42, act: 0.11, rec: 0.55, dmg: 42, reach: 2.4, arc: 0.8, lunge: 2.8, poise: 64, sw: 'swBlade', on: 'cut' }),
};
const mix = (a, b, k) => { const o = {}; for (const n in BASE) o[n] = Array.isArray(BASE[n]) ? a[n].map((x, i) => x + (b[n][i] - x) * k) : a[n] + (b[n] - a[n]) * k; return o; };
export { mix };
const out = (k) => 1 - (1 - k) ** 3, io = (k) => k * k * (3 - 2 * k);
// where a move has got to: the pose at time t, and which part it's in. slow: a drawn-out wind-up
export const total = (m, slow = 1) => m.wind * slow + m.act + m.rec;
export function sample(m, t, rest, slow = 1, from = rest) { const wd = m.wind * slow; if (t < wd) return { pose: mix(from, m.W, out(Math.min(1, t / (wd * 0.82)))), phase: 'wind', k: t / wd }; t -= wd; if (t < m.act) return { pose: mix(m.W, m.H, m.run ? Math.min(1, t / 0.2) : out(t / m.act)), phase: 'act', k: t / m.act }; t -= m.act; const k = t / m.rec; return { pose: mix(m.H, rest, io(Math.max(0, Math.min(1, (k - 0.35) / 0.65)))), phase: k < 1 ? 'rec' : 'done', k }; }
// put a pose on a body, over whatever the walk was doing. rw, lw, tw: how much of the right arm, left arm and trunk
export function strike(p, s, rw, lw, tw) {
  p.aR.quaternion.slerp(q.setFromEuler(e.set(s.aR[0], 0, s.aR[1])), rw); p.fR.quaternion.slerp(q.setFromEuler(e.set(s.fR, 0, 0)), rw); p.aL.quaternion.slerp(q.setFromEuler(e.set(s.aL[0], 0, s.aL[1])), lw); p.fL.quaternion.slerp(q.setFromEuler(e.set(s.fL, 0, 0)), lw);
  p.hips.rotation.y += s.tw * tw; p.hips.rotation.x += s.ln * tw; p.hips.position.y += s.dip * tw; p.head.rotation.y -= s.tw * tw * 0.8; p.head.rotation.x -= s.ln * tw * 0.6; for (const [l, k, sg] of [[p.lL, p.kL, 1], [p.lR, p.kR, -1]]) { const d = Math.max(0, -s.dip) * tw; l.rotation.x += d * 2.1 - s.ln * tw * 0.8 + 0; l.rotation.y -= s.tw * tw * 0.6; k.rotation.x -= d * 3.8; l.rotation.x += sg * 0.16 * tw * (s.dip < -0.03 ? 1 : 0); }
}
// a spear held in both hands: along sp from the right hand, the left hand sliding on the shaft
export function holdSpear(p, spear, s, both) { const H = p.hips; H.updateMatrixWorld(true); const h = H.worldToLocal(p.fR.localToWorld(v.copy(HAND))).clone(), cy = Math.cos(s.sp[1]), d = new THREE.Vector3(-Math.sin(s.sp[0]) * cy, Math.sin(s.sp[1]), -Math.cos(s.sp[0]) * cy); { const level = d.clone().applyQuaternion(q.copy(H.quaternion).invert()); d.lerp(level, both).normalize(); } // it points where it's aimed, however the body leans under it
  spear.position.copy(h); spear.quaternion.setFromUnitVectors(DOWN, d); if (both > 0.02) { let k = 0.6; while (k > 0.12 && h.clone().addScaledVector(d, k).distanceTo(SHL) > 0.6) k -= 0.06; reach(p.aL, p.fL, SHL, h.clone().addScaledVector(d, k), new THREE.Vector3(-0.6, 0.7, 0.2), both); } }
export function holdShield(p, shield, s) { const H = p.hips; H.updateMatrixWorld(true); const h = H.worldToLocal(p.fL.localToWorld(v.set(0, -0.2, 0))); shield.quaternion.setFromEuler(e.set(-s.sh[1] - H.rotation.x, s.sh[0] - H.rotation.y, 0, 'YXZ')); shield.position.copy(h).add(new THREE.Vector3(0, s.sh[2], 0)).add(v.set(0, 0, -0.09).applyQuaternion(shield.quaternion)); }
