// The climbing body, placed limb by limb: each hand on its hold, each foot on a hold below or braced on the wall, or hanging free.
// A move between holds is read in three beats: the leading hand lifts off and travels in an arc, the body follows, the other hand
// catches up. Two-bone reaches put the arms and legs where the holds are; the hips and head come from the gait.
import * as THREE from 'three/webgpu';
import { SIDES } from '../src/scenes/interior.js';
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), DOWN = new THREE.Vector3(0, -1, 0);
const SH = [new THREE.Vector3(-0.215, 1.345, 0.01), new THREE.Vector3(0.215, 1.345, 0.01)], HIP = [new THREE.Vector3(-0.095, 0.895, 0), new THREE.Vector3(0.095, 0.895, 0)];
// put an upper and a lower bone so the end reaches target (both in the parent's frame), the middle joint bending toward pole
function ik(up, lo, root, target, pole, L1, L2, w = 1) {
  if (!(isFinite(target.x) && isFinite(target.y) && isFinite(target.z))) return;
  const d = v1.copy(target).sub(root), L = Math.min(Math.max(d.length(), Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.002); d.normalize();
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L * L - L2 * L2) / (2 * L1 * L)))), side = v2.copy(pole).sub(root); side.sub(v3.copy(d).multiplyScalar(side.dot(d))).normalize();
  const upper = v3.copy(d).multiplyScalar(Math.cos(a)).add(side.multiplyScalar(Math.sin(a))).normalize(), mid = upper.clone().multiplyScalar(L1).add(root), end = root.clone().add(d.multiplyScalar(L)), ldir = end.sub(mid).normalize();
  q1.setFromUnitVectors(DOWN, upper); up.quaternion.slerp(q1, w); q2.copy(up.quaternion).invert(); q1.setFromUnitVectors(DOWN, ldir.applyQuaternion(q2)); lo.quaternion.slerp(q1, w);
}
const ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.max(0, Math.min(1, x));
// a point on a wall of house o: side s, along u, height y, out from the face
function at(town, o, s, u, y, out, into) { const [nx, nz, , , tx, tz] = SIDES[s], P = town.wallPlane(o, s, y - 1.2), [x, z] = town.world(o, nx * (P.half + out) + tx * u, nz * (P.half + out) + tz * u); return into.set(x, y, z); }
export class ClimbPose {
  constructor(p) { this.p = p; this.w = 0; this.swing = 0; }
  update(dt, b, town) {
    const p = this.p, on = b.state === 'climb' && b.cl; this.w += ((on ? 1 : 0) - this.w) * Math.min(1, dt * 14); if (this.w < 0.01 || !b.cl) return; const c = b.cl, o = c.o, w = this.w;
    p.g.updateMatrixWorld(true); M.copy(p.hips.matrixWorld).invert();
    // the hands: where each one is in this beat of the move
    const hand = [], foot = [], spread = 0.21;
    if (c.mv) { const m = c.mv, k = cl(m.t / m.T), lead = m.lead < 0 ? 0 : 1;
      for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, isLead = i === lead, kk = isLead ? ease(cl(k / 0.55)) : ease(cl((k - 0.42) / 0.58)), fs = m.from.s, ts = m.to.s, pf = at(town, o, fs, m.from.u + sg * spread, m.from.y, 0.08 + (m.from.out || 0), new THREE.Vector3()), pt = at(town, o, ts, m.to.u + sg * spread, m.to.y, 0.08 + (m.to.h && m.to.h.out || 0), new THREE.Vector3()), lift = Math.sin(Math.PI * kk) * (isLead ? 0.22 : 0.12);
        const q = pf.lerp(pt, kk); const wn = c.wn || [0, 1]; q.x += wn[0] * lift; q.z += wn[1] * lift; q.y += Math.sin(Math.PI * kk) * 0.08; hand.push(q); } }
    else { const sh = Math.sin(c.ph * Math.PI) * 0.08 * (c.side || 0); for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, strain = i === 1 ? c.strain : 0; const q = at(town, o, c.s, c.u + sg * (spread + (i ? sh : -sh)) * (c.h && c.h.k === 'stone' ? 0.5 : 1), c.y + strain * 0.42, 0.08 + strain * 0.12 + (c.h && c.h.out || 0), new THREE.Vector3()); hand.push(q); } }
    // the feet: on a hold below, braced on the wall, or (with nothing under them) hanging, swinging a little
    const fy = c.foot ?? (c.hangFree ? null : c.y - 1.5), stepPh = c.mv ? Math.sin(Math.PI * cl(c.mv.t / c.mv.T)) : 0;
    if (fy !== null) for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, lift = (c.mv && (i ? 1 : -1) === c.mv.lead ? 0 : 1) * stepPh * 0.35; foot.push(at(town, o, c.s, c.u + sg * 0.15, fy + 0.02 + lift + (i ? 0.06 : 0), 0.1, new THREE.Vector3())); }
    const arms = [[p.aL, p.fL], [p.aR, p.fR]], legs = [[p.lL, p.kL], [p.lR, p.kR]];
    for (let i = 0; i < 2; i++) { const t = hand[i].applyMatrix4(M), sg = i ? 1 : -1; ik(arms[i][0], arms[i][1], SH[i].clone(), t, new THREE.Vector3(sg * 0.9, 0.9, 0.5), 0.325, 0.31, w); }
    if (foot.length) for (let i = 0; i < 2; i++) { const t = foot[i].applyMatrix4(M), sg = i ? 1 : -1; ik(legs[i][0], legs[i][1], HIP[i].clone(), t, new THREE.Vector3(sg * 0.35, 0.7, -1.2), 0.44, 0.45, w); }
    else { this.swing += dt * 2.2; const sw = Math.sin(this.swing) * 0.12; p.lL.rotation.set(0.15 + sw, 0, -0.05); p.lR.rotation.set(0.05 - sw, 0, 0.05); p.kL.rotation.x = -0.25; p.kR.rotation.x = -0.15; }
  }
}
