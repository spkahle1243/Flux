// Raiders: scavenger crews holding the squares. Each sees in a cone and hears what's loud, and moves through
// unaware → suspicious (looks, comes to see) → alerted (shouts to its crew, fights) → searching (goes where it last saw you)
// and back. Archers keep their distance and shoot with a visible, audible draw; brutes close in and swing a club
// after a wind-up you can see coming and roll away from.
import * as THREE from 'three/webgpu';
import { Person } from '../../engine/figure.js';
import { Gait } from '../../engine/gait.js';
import { Mover } from '../core/mover.js';
import { BowRig } from './bow.js';
import { segSeg, TYPES } from './arrows.js';
import * as SND from './sound.js';
const V = new THREE.Vector3(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const ROLES = {
  archer: { hp: 100, armor: 0, row: 4, sight: 42, speed: 0.75, draw: 1.15, cool: [1.6, 2.8], range: [11, 30] },
  brute:  { hp: 160, armor: 0.5, row: 5, sight: 34, speed: 1, wind: 0.5, reach: 2.3, cool: [1.1, 1.8] },
};
// How a club sits in the fist: the thick end comes out past the thumb, forward and up, never down past the little finger. In the
// forearm's frame -y is the hand and -z is forward; the club's own thick end is at -y.
const GRIP = 1.95;
class Raider {
  constructor(R, role, x, z, home) {
    const town = R.town, P = ROLES[role]; this.R = R; this.role = role; this.P = P; this.hp = P.hp; this.alive = true; this.home = home;
    this.p = new Person(R.parts, R.mat, P.row); if (role === 'brute') this.p.g.scale.multiplyScalar(1.07); R.scene.add(this.p.g); this.gait = new Gait(this.p);
    this.b = { x, z, y: town.ground(x, z), r: 0.32, face: Math.random() * 6.28 }; this.mv = new Mover(town, this.b);
    this.state = 'idle'; this.aware = 0; this.t = 0; this.think = Math.random() * 0.2; this.seen = null; this.lost = 0; this.goal = null; this.cool = 1 + Math.random(); this.act = null; this.stuck = 0; this.detour = 0; this.detDir = 0; this.lastPos = [x, z]; this.flinch = 0; this.look = this.b.face; this.dead = 0;
    if (role === 'archer') { this.rig = new BowRig(this.p, R.parts, R.mat, R.scene); this.aimDir = new THREE.Vector3(0, 0, -1); }
    else { // a club: a length of timber with an iron cap
      const g = new THREE.CylinderGeometry(0.024, 0.055, 0.95, 8); g.translate(0, -0.36, 0); this.club = new THREE.Mesh(g, R.clubMat); this.club.castShadow = true; this.p.fR.add(this.club); this.club.position.set(0, -0.32, -0.02); this.club.rotation.set(GRIP, 0, 0); const cap = new THREE.Mesh(R.capGeo, R.capMat); cap.castShadow = true; this.club.add(cap); }
  }
  get pos() { return this.b; }
  // ---- being shot ----
  hitTest(p0, p1) {
    const p = this.p, H = p.hips, head = p.head.localToWorld(V.set(0, 0.19, 0.01)).toArray(), parts = [['head', head, head, 0.14], ['body', H.localToWorld(V.set(0, 0.95, 0)).toArray(), H.localToWorld(V.set(0, 1.38, 0)).toArray(), 0.22], ['legs', H.localToWorld(V.set(0, 0.12, 0)).toArray(), H.localToWorld(V.set(0, 0.86, 0)).toArray(), 0.17]];
    let best = null; for (const [part, a, b, r] of parts) { const [d, s] = segSeg(p0, p1, a, b); if (d < r && (!best || s < best.s)) best = { part, s }; } return best;
  }
  attach(m, part) { const host = part === 'head' ? this.p.head : part === 'legs' ? this.p.lL : this.p.hips; host.attach(m); return host; }
  onHit(a, part, q, dir) {
    const ty = TYPES[a.type], mult = part === 'head' ? 2.6 : part === 'legs' ? 0.7 : 1, armor = part === 'head' ? 0 : this.P.armor * (1 - ty.armor), dmg = a.dmg * mult * (1 - armor);
    this.hp -= dmg; this.flinch = 1; this.gait.lean.kick(-2.2 * Math.sign(dir[0] * Math.sin(this.b.face) + dir[2] * Math.cos(this.b.face)) || -2); this.gait.bank.kick((Math.random() - 0.5) * 3);
    const L = this.R.listener, s = SND.place(L.x, L.z, L.yaw, q[0], q[2]); SND.impact('body', s.v, s.pan);
    this.R.events.push({ kind: 'hit', head: part === 'head', kill: this.hp <= 0, raider: this, armor: armor > 0.2 });
    if (a.owner === 'player') { this.aware = 1; this.alertTo(this.R.player, true); }
    if (this.hp <= 0) this.die(dir); else if (part !== 'head') SND.shout('hurt', s.v, s.pan);
  }
  die(dir) { this.alive = false; this.state = 'dead'; this.dead = 0; this.fall = Math.atan2(dir[0], dir[2]); const L = this.R.listener, s = SND.place(L.x, L.z, L.yaw, this.b.x, this.b.z); SND.shout('die', s.v, s.pan); this.drop(dir); }
  // what was in the hands falls out of them; a bow slung on the back stays there
  drop(dir) {
    const R = this.R, k = [dir[0], dir[2]], l = Math.hypot(...k) || 1; k[0] /= l; k[1] /= l; const fling = (m, len, up) => { R.scene.attach(m); R.dropped.push({ m, len, v: [k[0] * (0.8 + Math.random()), up, k[1] * (0.8 + Math.random())], w: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3), rest: false, host: this }); };
    if (this.club) fling(this.club, 0.4, 1.4);
    if (this.rig) { const g = this.rig; g.arrow.visible = false; g.bow.updateMatrixWorld(true); if (g.aim > 0.3) { g.draw = 0; const t1 = g.bow.localToWorld(new THREE.Vector3(0, 0.735, 0.122)), t2 = g.bow.localToWorld(new THREE.Vector3(0, -0.735, 0.122)), mid = t1.clone().add(t2).multiplyScalar(0.5); g.seg(g.s1, t1, mid); g.seg(g.s2, t2, mid); } for (const s of [g.s1, g.s2]) g.bow.attach(s); if (g.aim > 0.3) fling(g.bow, 0.6, 1.0); else this.p.hips.attach(g.bow); }
  }
  // ---- senses ----
  sees(pl) { const b = this.b, dx = pl.x - b.x, dz = pl.z - b.z, d = Math.hypot(dx, dz); const town = this.R.town, inside = town.zonesAt(pl.x, pl.z, 0).length > 0, range = this.P.sight * (pl.crouch > 0.5 ? 0.55 : 1) * (inside ? 0.55 : 1) * (pl.state === 'climb' ? 1.2 : 1) * (this.state === 'combat' ? 1.4 : 1) * (this.R.vis ?? 1); // the storm shortens every look
    if (d > range) return 0; const ang = Math.abs(wrap(Math.atan2(-dx, -dz) - this.look)); if (ang > (this.state === 'combat' || this.state === 'search' ? 1.9 : 1.05) && d > 2.5) return 0;
    const ey = b.y + 1.6, ty = pl.y + (pl.crouch > 0.5 ? 0.9 : 1.3), L = Math.hypot(dx, ty - ey, dz), hit = town.ray(b.x, ey, b.z, dx / L, (ty - ey) / L, dz / L, L - 0.4, 0.3); if (hit) return 0;
    return 1 - d / range; }
  alertTo(pl, shout) { this.seen = { x: pl.x, y: pl.y, z: pl.z, t: 0 }; if (this.state !== 'combat') { this.state = 'combat'; this.t = 0; this.cool = Math.max(this.cool, 0.8 + Math.random() * 0.6); if (shout) { const L = this.R.listener, s = SND.place(L.x, L.z, L.yaw, this.b.x, this.b.z); SND.shout('alert', s.v, s.pan); this.R.events.push({ kind: 'alert', raider: this }); for (const o of this.R.list) if (o !== this && o.alive && o.state !== 'combat' && Math.hypot(o.b.x - this.b.x, o.b.z - this.b.z) < 30) { o.aware = 1; o.alertTo(pl, false); } } } }
  hear(n) { if (this.state === 'combat' || !this.alive) return; const d = Math.hypot(n.x - this.b.x, n.z - this.b.z); if (d > n.r * (this.R.ear ?? 1)) return; this.aware = Math.max(this.aware, n.src === 'player' ? 0.75 : 0.55); this.state = 'suspicious'; this.goal = { x: n.x, z: n.z }; this.t = 0; this.investigate = n.bell ? 'bell' : 'noise'; }
  // ---- deciding and moving ----
  update(dt, pl) {
    const b = this.b, R = this.R, town = R.town; this.t += dt; this.flinch = Math.max(0, this.flinch - dt * 2.5);
    if (!this.alive) { if (this.dead >= 1) return; this.dead = Math.min(1, this.dead + dt * 1.8); const e = 1 - (1 - this.dead) ** 3, p = this.p, sx = Math.sin(this.fall), sz = Math.cos(this.fall), g0 = town.ground(b.x, b.z, b.y + 0.4), rise = Math.max(...[0.45, 0.8, 1.15, 1.5, 1.8].map((d) => (town.ground(b.x + sx * d, b.z + sz * d, b.y + 0.9) - g0) / d)); // the highest ground under the body carries it
      // lie along the ground as it slopes, not flat in the air over it
      const a = (Math.PI / 2 - Math.atan(Math.max(-0.8, Math.min(0.8, rise)))) * e; p.bank.quaternion.setFromAxisAngle(V.set(Math.cos(this.fall - b.face), 0, -Math.sin(this.fall - b.face)), a); p.hips.position.multiplyScalar(1 - Math.min(1, dt * 7)); // over, the way the arrow was going
      p.g.position.y = b.ry + (g0 + 0.18 - b.ry) * e;
      if (!this.limp) this.limp = [[p.hips, 0, 0, 0], [p.spin, 0, 0, 0], [p.aL, 0, 0, -0.8], [p.aR, 0, 0, 0.55], [p.fL, 0.05, 0, -0.3], [p.fR, 0.05, 0, 0.5], [p.lL, 0.1, 0, -0.12], [p.lR, -0.05, 0, 0.16], [p.kL, -0.35, 0, 0], [p.kR, -0.1, 0, 0]].map(([m, x, y, z]) => [m, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))]);
      for (const [m, q] of this.limp) m.quaternion.slerp(q, Math.min(1, dt * 7)); return; }
    const far = Math.hypot(pl.x - b.x, pl.z - b.z);
    // perception, a few times a second
    this.think -= dt; if (this.think <= 0) { this.think = 0.12; const v = pl.alive ? this.sees(pl) : 0;
      if (v > 0) { const gain = (0.35 + v * 2.2) * (far < 8 ? 2.5 : 1) * (this.state === 'combat' ? 3 : 1); this.aware = Math.min(1, this.aware + gain * 0.12); this.seen = { x: pl.x, y: pl.y, z: pl.z, t: 0 }; this.lost = 0;
        if (this.aware >= 1) this.alertTo(pl, true); else if (this.aware > 0.35 && this.state !== 'combat') { this.state = 'suspicious'; this.goal = { x: pl.x, z: pl.z }; this.investigate = 'saw'; } }
      else { this.lost += 0.12; if (this.state !== 'combat') this.aware = Math.max(0, this.aware - 0.12 * 0.08); } }
    let want = null, run = false, faceTo = null;
    if (this.state === 'combat') {
      if (this.lost > 6 || !pl.alive) { this.state = 'search'; this.t = 0; this.goal = this.seen ? { x: this.seen.x, z: this.seen.z } : { ...this.home }; }
      else { const tgt = this.lost < 0.3 ? pl : this.seen, dx = tgt.x - b.x, dz = tgt.z - b.z, d = Math.hypot(dx, dz) + 1e-6; faceTo = Math.atan2(-dx, -dz); this.cool -= dt;
        if (this.role === 'archer') { const [lo, hi] = this.P.range; if (this.act) want = null; else if (d > hi || this.lost > 0.5) { want = [dx / d, dz / d]; run = d > hi + 8; } else if (d < lo) want = [-dx / d, -dz / d]; else want = [(-dz / d) * this.strafe(), (dx / d) * this.strafe()].map((q) => q * 0.5);
          if (!this.act && this.cool <= 0 && this.lost < 0.3 && d < hi + 6) this.act = { kind: 'draw', t: 0 };
          if (this.act) { this.act.t += dt; this.rig.aim = Math.min(1, this.rig.aim + dt * 4); this.rig.draw = Math.min(1, this.act.t / this.P.draw); if (this.act.t > this.P.draw + 0.15 && this.flinch < 0.3) { this.shoot(pl, d); this.act = null; this.cool = this.P.cool[0] + Math.random() * (this.P.cool[1] - this.P.cool[0]); } else if (this.flinch > 0.6) { this.act = null; this.cool = 0.6; } }
          else { this.rig.draw = Math.max(0, this.rig.draw - dt * 5); this.rig.aim = Math.max(0.6, this.rig.aim - dt); } }
        else { // brute
          if (this.act) { this.act.t += dt; want = null; if (this.act.kind === 'wind' && this.act.t > this.P.wind) { this.act = { kind: 'swing', t: 0 }; const L = R.listener, s = SND.place(L.x, L.z, L.yaw, b.x, b.z); SND.swing(s.v, s.pan); const ang = Math.abs(wrap(Math.atan2(-(pl.x - b.x), -(pl.z - b.z)) - b.face)); if (far < this.P.reach + 0.3 && ang < 1.2 && Math.abs(pl.y - b.y) < 1.4 && pl.alive) R.hurtPlayer(28, this, [dx / d, dz / d]); } else if (this.act.kind === 'swing' && this.act.t > 0.55) { this.act = null; this.cool = this.P.cool[0] + Math.random() * (this.P.cool[1] - this.P.cool[0]); } }
          else { want = [dx / d, dz / d]; run = d > 4; if (d < this.P.reach - 0.2) want = null; if (d < this.P.reach && this.cool <= 0 && this.flinch < 0.3) { this.act = { kind: 'wind', t: 0 }; const L = R.listener, s = SND.place(L.x, L.z, L.yaw, b.x, b.z); SND.shout('hurt', s.v * 0.6, s.pan); } } } }
    }
    if (this.state === 'suspicious' || this.state === 'search') { const g = this.goal || this.home, dx = g.x - b.x, dz = g.z - b.z, d = Math.hypot(dx, dz); if (d > 1.5 && this.t < 20) { want = [dx / d * 0.55, dz / d * 0.55]; faceTo = Math.atan2(-dx, -dz); } else { // look about
        faceTo = this.look + Math.sin(this.t * 0.9) * 0.08; if (this.t > (this.state === 'search' ? 14 : 8) || d <= 1.5 && this.t > 6) { this.state = 'idle'; this.aware = Math.min(this.aware, 0.25); this.t = 0; this.goal = null; } } }
    if (this.state === 'idle') { // drift about the square, now and then
      if (!this.goal || this.t > 9) { this.t = 0; const a = Math.random() * 6.28, r = 2 + Math.random() * 7; this.goal = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; } const dx = this.goal.x - b.x, dz = this.goal.z - b.z, d = Math.hypot(dx, dz); if (d > 1 && this.t > 3) want = [dx / d * 0.4, dz / d * 0.4]; }
    if (this.role === 'archer' && this.state !== 'combat') { this.rig.aim = Math.max(0, this.rig.aim - dt * 2); this.rig.draw = 0; this.act = null; }
    // steer round what's in the way; if stuck, try another way for a moment
    if (want) { const l = Math.hypot(...want); let a = Math.atan2(want[0], want[1]); if (this.detour > 0) { this.detour -= dt; a += this.detDir; } else for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const tx = b.x + Math.sin(a + o) * 1.3, tz = b.z + Math.cos(a + o) * 1.3; if (!town.blockedAt(tx, tz, b.y, 0.3) && Math.abs(town.ground(tx, tz, b.y + 0.6) - b.y) < 0.8) { a += o; break; } }
      for (const o of R.list) if (o !== this && o.alive) { const ex = b.x - o.b.x, ez = b.z - o.b.z, e = Math.hypot(ex, ez); if (e < 1.4 && e > 1e-3) { want = [Math.sin(a) * l + ex / e * 0.4, Math.cos(a) * l + ez / e * 0.4]; a = Math.atan2(want[0], want[1]); } }
      want = [Math.sin(a) * l, Math.cos(a) * l]; }
    this.stuck += dt; if (this.stuck > 1.2) { const m = Math.hypot(b.x - this.lastPos[0], b.z - this.lastPos[1]); if (want && m < 0.35) { this.detour = 1.2; this.detDir = (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random()); } this.stuck = 0; this.lastPos = [b.x, b.z]; }
    const slow = (this.flinch > 0.3 ? 0.4 : 1) * this.P.speed, aimFace = this.role === 'archer' && this.rig.aim > 0.5 ? faceTo : null;
    this.mv.step(dt, { wx: want ? want[0] * slow : 0, wz: want ? want[1] * slow : 0, run: run && this.flinch < 0.3, jump: false, jumpHeld: false, crouch: false, dodge: false, faceTo: aimFace ?? (want ? null : faceTo), aim: !!aimFace });
    this.look += wrap(b.face - this.look) * Math.min(1, dt * 6);
    // body
    const lookYaw = faceTo ?? b.face;
    this.gait.update(dt, b, lookYaw, 0, this.rig ? this.rig.aim : 0);
    this.p.g.position.set(b.x, b.ry, b.z); this.p.g.rotation.y = b.face;
    if (this.role === 'brute' && this.act) { const wind = this.act.kind === 'wind', k = wind ? Math.min(1, this.act.t / this.P.wind) : 1 - Math.min(1, this.act.t / 0.2), rec = wind ? 0 : Math.max(0, (this.act.t - 0.3) / 0.25); this.p.aR.rotation.set((0.55 + 2.2 * k) * (1 - rec * 0.7), 0, 0.3); this.p.fR.rotation.x = 0.35 + 0.75 * k; this.club.rotation.x = wind ? GRIP : GRIP - 1.15 * (1 - k) * (1 - rec); this.p.hips.rotation.y += 0.4 * k; }
    if (this.rig) { const tgt = this.R.player, dx = tgt.x - b.x, dz = tgt.z - b.z, dd = Math.hypot(dx, dz) + 1e-6; this.aimDir.set(-Math.sin(b.face), 0.04 + (tgt.y - b.y) / dd * 0.6, -Math.cos(b.face)).normalize(); this.rig.update(this.aimDir, true); }
  }
  strafe() { if (!this.sd || this.t > this.sdT) { this.sd = Math.random() < 0.5 ? 1 : -1; this.sdT = this.t + 1.5 + Math.random() * 2; } return this.sd; }
  shoot(pl, d) {
    const b = this.b, R = this.R, speed = 46, eye = [b.x, b.y + 1.5, b.z], tgt = [pl.x, pl.y + 1.15, pl.z], tf = d / speed;
    // lead the target a little, and miss a little: more at range and when you're moving
    const lead = 0.65, tx = tgt[0] + pl.vx * tf * lead, tz = tgt[2] + pl.vz * tf * lead, err = 0.022 + d * 0.0009 + Math.hypot(pl.vx, pl.vz) * 0.006;
    let dx = tx - eye[0], dy = tgt[1] - eye[1] + 0.5 * 9.6 * tf * tf, dz = tz - eye[2]; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; const e1 = (Math.random() - 0.5) * 2 * err, e2 = (Math.random() - 0.5) * 2 * err; dx += e1 * Math.cos(this.b.face); dz -= e1 * Math.sin(this.b.face); dy += e2; const L2 = Math.hypot(dx, dy, dz);
    R.arrows.fire({ owner: this, cam: eye, dir: [dx / L2, dy / L2, dz / L2], speed, bow: this.rig.nockW.toArray(), type: 'plain', dmg: 22 });
    const L0 = R.listener, s = SND.place(L0.x, L0.z, L0.yaw, b.x, b.z); SND.release(0.9, s.v); this.rig.draw = 0;
  }
}
export class Raiders {
  constructor(scene, parts, mat, town, arrows) { this.scene = scene; this.parts = parts; this.mat = mat; this.town = town; this.arrows = arrows; this.list = []; this.events = []; this.groups = []; this.dropped = []; this.clubMat = new THREE.MeshStandardNodeMaterial({ color: 0x7a5a3c, roughness: 0.9 }); this.capMat = new THREE.MeshStandardNodeMaterial({ color: 0x4a4440, roughness: 0.55, metalness: 0.6 }); this.capGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.2, 8); this.capGeo.translate(0, -0.74, 0); this.listener = { x: 0, z: 0, yaw: 0 }; this.player = null; }
  // a crew of n around a square: archers to the back, brutes to the front
  crew(name, x, z, roles) { const g = { name, x, z, roles, list: [], gone: 0 }; this.groups.push(g); this.spawn(g); return g; }
  spawn(g) { for (const m of g.list) this.remove(m); g.list = []; let i = 0; for (const role of g.roles) { let px = g.x, pz = g.z; for (let t = 0; t < 30; t++) { const a = i * 2.4 + t * 0.7, r = 2 + t * 0.35 + (role === 'archer' ? 3 : 0); px = g.x + Math.cos(a) * r; pz = g.z + Math.sin(a) * r; if (!this.town.blockedAt(px, pz, this.town.ground(px, pz), 0.5) && !this.town.zonesAt(px, pz, 0.5).length) break; } const m = new Raider(this, role, px, pz, { x: g.x, z: g.z }); g.list.push(m); this.list.push(m); i++; } g.gone = 0; }
  remove(m) { this.scene.remove(m.p.g); this.dropped = this.dropped.filter((q) => q.host !== m); if (m.club) m.club.removeFromParent(); if (m.rig) for (const q of [m.rig.bow, m.rig.arrow, m.rig.s1, m.rig.s2]) q.removeFromParent(); this.arrows.clearOn(m.p.head); this.arrows.clearOn(m.p.hips); this.arrows.clearOn(m.p.lL); this.list.splice(this.list.indexOf(m), 1); }
  // dropped weapons: fall, turn, land flat on whatever slope is there, and stay
  settle(dt) {
    for (const d of this.dropped) { if (d.rest) continue; const m = d.m; d.v[1] -= 9.8 * dt; m.position.x += d.v[0] * dt; m.position.y += d.v[1] * dt; m.position.z += d.v[2] * dt; const g = this.town.ground(m.position.x, m.position.z, m.position.y + 0.3);
      if (m.position.y > g + 0.05) { m.rotateX(d.w * dt); continue; }
      const long = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion); long.y = 0; if (long.length() < 0.05) long.set(d.v[0], 0, d.v[2]); if (long.length() < 0.05) long.set(1, 0, 0); long.normalize(); // its length along the ground, its flat side up
      const x = m.position.x, z = m.position.z, at = (a, b) => this.town.ground(x + a, z + b, g + 0.6), lim = (v) => Math.max(-0.7, Math.min(0.7, v)), e = 0.5, n = new THREE.Vector3(lim((at(-e, 0) - at(e, 0)) / (2 * e)), 1, lim((at(0, -e) - at(0, e)) / (2 * e))).normalize(); long.addScaledVector(n, -long.dot(n)).normalize();
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, long, new THREE.Vector3().crossVectors(n, long))); m.position.y = g + 0.1; // paving is laid 7 cm over the ground
      d.rest = true; } }
  update(dt, pl) { this.settle(dt);
    this.player = pl;
    for (const n of this.arrows.noises) { for (const m of this.list) m.hear(n); } this.arrows.noises.length = 0;
    for (const n of (pl.noises || [])) for (const m of this.list) m.hear(n); if (pl.noises) pl.noises.length = 0;
    for (const m of this.list) { const d = Math.hypot(m.b.x - pl.x, m.b.z - pl.z); m.p.g.visible = d < 170; if (d < 170 || m.state === 'combat') m.update(dt, pl); }
    // a crew all down comes back after a while, once you're well away
    for (const g of this.groups) { if (g.list.every((m) => !m.alive)) { g.gone += dt; if (g.gone > 120 && Math.hypot(g.x - pl.x, g.z - pl.z) > 110) this.spawn(g); } }
  }
  calm() { for (const m of this.list) if (m.alive) { m.state = 'idle'; m.aware = 0; m.act = null; m.goal = null; m.seen = null; } }
}
