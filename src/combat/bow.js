// The bow in someone's hands. BowRig poses the arms (a two-bone reach for each), keeps the bow in the left hand or on the
// back, bends the string to the drawing hand and holds the nocked arrow. Draw is the player's bow: aim, draw, hold, loose.
import * as THREE from 'three/webgpu';
import { meshOf, TYPES } from './arrows.js';
import * as SND from './sound.js';
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const UA = 0.325, FA = 0.31, HAND = new THREE.Vector3(0, -0.32, -0.02);
// put the arm group so its elbow and hand reach target (both in the parent's frame), bending toward pole
export function reach(arm, fore, sh, target, pole, w) {
  const d = v1.copy(target).sub(sh), L = Math.min(d.length(), UA + FA - 0.002); d.normalize();
  const a = Math.acos(Math.max(-1, Math.min(1, (UA * UA + L * L - FA * FA) / (2 * UA * L)))), side = v2.copy(pole).sub(sh); side.sub(v3.copy(d).multiplyScalar(side.dot(d))).normalize();
  const upper = v3.copy(d).multiplyScalar(Math.cos(a)).add(side.multiplyScalar(Math.sin(a))).normalize(), elbow = upper.clone().multiplyScalar(UA).add(sh), fdir = v2.copy(sh).add(d.multiplyScalar(L)).sub(elbow).normalize();
  q1.setFromUnitVectors(DOWN, upper); arm.quaternion.slerp(q1, w);
  q2.copy(arm.quaternion).invert(); const local = fdir.applyQuaternion(q2); q1.setFromUnitVectors(DOWN, local); fore.quaternion.slerp(q1, w);
}
export class BowRig {
  constructor(p, parts, mat, scene) {
    this.p = p; this.scene = scene; this.aim = 0; this.draw = 0; this.nock = 0; this.dir = new THREE.Vector3(0, 0, -1);
    this.bow = meshOf(parts, 'hero_bow', mat); scene.add(this.bow);
    this.arrow = meshOf(parts, 'arrow', mat); scene.add(this.arrow);
    const sm = new THREE.MeshBasicNodeMaterial({ color: 0xc9bfa6 }), sg = new THREE.CylinderGeometry(0.0035, 0.0035, 1, 4); sg.translate(0, 0.5, 0);
    this.s1 = new THREE.Mesh(sg, sm); this.s2 = new THREE.Mesh(sg, sm); scene.add(this.s1, this.s2);
    this.lh = new THREE.Vector3(); this.rh = new THREE.Vector3(); this.nockW = new THREE.Vector3();
  }
  set visible(v) { this.bow.visible = this.s1.visible = this.s2.visible = v; if (!v) this.arrow.visible = false; }
  // aim: 0 stowed .. 1 raised; draw: 0 .. 1; dir: world aim direction; nocked: an arrow on the string
  update(dir, nocked) {
    const p = this.p, H = p.hips; this.dir.copy(dir); p.g.updateMatrixWorld(true);
    if (this.aim > 0.01) {
      const right = new THREE.Vector3().crossVectors(dir, UP).normalize(), chest = H.localToWorld(v2.set(0, 1.36, 0)).clone();
      // the bow hand out along the aim; the string hand from the grip back to the cheek
      const lh = chest.clone().addScaledVector(dir, 0.6).addScaledVector(UP, 0.07).addScaledVector(right, -0.02);
      const rh = lh.clone().addScaledVector(dir, -(0.1 + 0.62 * this.draw)).addScaledVector(UP, 0.07 * this.draw).addScaledVector(right, 0.05 * this.draw);
      this.lh.copy(lh); this.rh.copy(rh);
      m1.copy(H.matrixWorld).invert(); const lL = lh.clone().applyMatrix4(m1), rL = rh.clone().applyMatrix4(m1);
      reach(p.aL, p.fL, v3.set(-0.215, 1.345, 0.01).clone(), lL, new THREE.Vector3(-0.8, 0.4, 0.5), this.aim);
      reach(p.aR, p.fR, v3.set(0.215, 1.345, 0.01).clone(), rL, new THREE.Vector3(0.9, 1.6, 0.9), this.aim);
      p.g.updateMatrixWorld(true);
      // the bow stands in the left hand, a little canted, facing along the aim
      p.fL.localToWorld(v1.copy(HAND)); const up = v2.copy(UP).addScaledVector(right, -0.18).normalize(), z = v3.copy(dir).negate(), x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
      m1.makeBasis(x, y, z); this.bow.quaternion.setFromRotationMatrix(m1); this.bow.position.copy(v1).addScaledVector(dir, 0.0);
      // on the back when lowered: blend there as the aim drops
      if (this.aim < 0.999) { const bp = H.localToWorld(new THREE.Vector3(0, 1.18, 0.27)); q1.copy(H.getWorldQuaternion(new THREE.Quaternion())).multiply(q2.setFromEuler(new THREE.Euler(0.1, Math.PI, 0.55))); this.bow.position.lerp(bp, 1 - this.aim); this.bow.quaternion.slerp(q1, 1 - this.aim); }
    } else { const bp = H.localToWorld(new THREE.Vector3(0, 1.18, 0.27)); this.bow.position.copy(bp); this.bow.quaternion.copy(H.getWorldQuaternion(q1)).multiply(q2.setFromEuler(new THREE.Euler(0.1, Math.PI, 0.55))); }
    this.bow.updateMatrixWorld(true);
    // the string: tip to drawing hand to tip, or straight when nothing pulls it
    const t1 = this.bow.localToWorld(new THREE.Vector3(0, 0.735, 0.122)), t2 = this.bow.localToWorld(new THREE.Vector3(0, -0.735, 0.122)), mid = t1.clone().add(t2).multiplyScalar(0.5);
    const nk = this.aim > 0.3 && nocked ? this.rh.clone().lerp(mid, Math.max(0, 1 - this.aim) * 0) : mid; if (this.aim > 0.3 && nocked && this.draw < 0.02) nk.copy(mid);
    this.nockW.copy(nk); this.seg(this.s1, t1, nk); this.seg(this.s2, t2, nk);
    // the arrow on the string, pointing where the bow points
    this.arrow.visible = nocked && this.aim > 0.5 && this.bow.visible; if (this.arrow.visible) { this.arrow.position.copy(nk); const d = this.lh.clone().sub(nk); if (d.lengthSq() < 0.01) d.copy(dir); d.normalize(); this.arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), d); }
  }
  seg(m, a, b) { const d = v1.copy(b).sub(a), L = d.length(); m.position.copy(a); m.scale.set(1, Math.max(1e-3, L), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }
}
// the player's bow
export const BOW = { draw: 0.8, full: 0.32, shake: 3.2, speed: [26, 60], dmg: 74 };
export class Draw {
  constructor() { this.state = 'idle'; this.t = 0; this.held = 0; this.nockT = 0; this.type = 'plain'; this.quiver = { plain: 24, bodkin: 6, bell: 4 }; this.sway = [0, 0]; this.swT = Math.random() * 10; this.fullT = -1; }
  get nocked() { return this.nockT <= 0 && (this.quiver[this.type] || 0) > 0; }
  get power() { const k = Math.min(1, this.t / BOW.draw); return k * k * (3 - 2 * k); }
  // in: aim (held), draw (held); returns a shot when the string is let go
  step(dt, aim, draw, moving) {
    this.swT += dt; this.nockT = Math.max(0, this.nockT - dt); let shot = null;
    if (draw && this.nocked) { if (this.state !== 'drawing') { this.state = 'drawing'; this.t = 0; this.fullT = -1; } this.t += dt; if (this.t >= BOW.draw && this.fullT < 0) { this.fullT = 0; SND.full(); } if (this.fullT >= 0) this.fullT += dt; SND.creak(this.power, dt); }
    else if (this.state === 'drawing') { // let go
      if (this.t > 0.12) { const p = this.power, tight = this.fullT >= 0 && this.fullT < BOW.full; shot = { power: p, tight, type: this.type, spread: this.spread(moving, tight) }; this.quiver[this.type]--; this.nockT = 0.42; if (!this.quiver[this.type]) this.type = Object.keys(this.quiver).find((k) => this.quiver[k] > 0) || this.type; }
      this.state = aim ? 'aim' : 'idle'; this.t = 0; this.fullT = -1; }
    else this.state = aim ? 'aim' : 'idle';
    // the reticle wanders: a little always, more when you move, a lot once your arm tires
    const tire = this.fullT > BOW.shake ? Math.min(1, (this.fullT - BOW.shake) / 2.5) : 0, amp = (this.state === 'drawing' ? 0.0025 + 0.003 * (1 - this.power) : 0.004) + (moving ? 0.006 : 0) + tire * 0.022, w = this.swT;
    this.sway = [amp * (Math.sin(w * 1.3) * 0.7 + Math.sin(w * 3.1) * 0.3), amp * (Math.sin(w * 1.7 + 1) * 0.6 + Math.sin(w * 2.6) * 0.4)];
    return shot;
  }
  spread(moving, tight) { return tight ? 0.0008 : (0.004 + 0.012 * (1 - this.power)) * (moving ? 1.8 : 1); }
  cycle(d) { const ks = Object.keys(TYPES).filter((k) => this.quiver[k] > 0); if (!ks.length) return; const i = ks.indexOf(this.type); this.type = ks[(i + d + ks.length) % ks.length]; this.nockT = Math.max(this.nockT, 0.25); }
}
