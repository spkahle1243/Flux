// The fight, frame by frame: reading the bow from the controls, loosing arrows through the two probes, the practice butts,
// the raider crews, being hurt, dying and coming back, and the noise you make as you go.
import * as THREE from 'three/webgpu';
import { Arrows, TYPES, segSeg } from './arrows.js';
import { Draw, BowRig, BOW } from './bow.js';
import { Raiders } from './raiders.js';
import { Hud } from './hud.js';
import { Mesher } from '../scenes/interior.js';
import * as SND from './sound.js';
import { Storm } from './storm.js';
const LABELS = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.label])), V = new THREE.Vector3();
export class Fight {
  constructor({ st, kit, V0, me, b, gait, I, phone, start, painted, L }) {
    const town = V0.town; Object.assign(this, { st, kit, V0, me, b, gait, I, phone, town, start, L });
    this.arrows = new Arrows(st.scene, kit, V0.mat, town, phone ? 32 : 64); this.bow = new Draw(); this.rig = new BowRig(me, kit, V0.mat, st.scene); this.raid = new Raiders(st.scene, kit, V0.mat, town, this.arrows); this.hud = new Hud();
    this.P = { hp: 100, alive: true, since: 99, deadT: 0, noises: [], stepT: 0 }; this.aimW = 0; this.touchDraw = false; this.shot = null; this.kick = 0; this.butts = [];
    this.raid.hurtPlayer = (dmg, src, dir) => this.hurt(dmg, dir, src); this.storm = new Storm(); this.coughT = 0;
    // the player as something raiders can shoot
    const self = this; this.target = { isPlayer: true, get alive() { return self.P.alive; }, hitTest(p0, p1) { const b = self.b, [d, s] = segSeg(p0, p1, [b.x, b.ry + 0.25, b.z], [b.x, b.ry + 1.5 - b.crouch * 0.5, b.z]); return d < 0.34 ? { part: 'body', s } : null; }, onHit(a, part, q, dir) { self.hurt(a.dmg, [dir[0], dir[2]], a.owner); }, attach: null };
    this.practice(painted); this.crews();
  }
  // straw butts on stands in the camp's field, to get your eye in
  practice(painted) {
    const b = this.start, town = this.town;
    const y0 = town.ground(b.x, b.z), clear = (x, z) => { const y = town.ground(x, z); if (Math.abs(y - y0) > 2 || town.blockedAt(x, z, y, 0.9) || town.zonesAt(x, z, 1).length) return false; const fx = x - b.x, fz = z - b.z, fl = Math.hypot(fx, fz), rx = -fz / fl, rz = fx / fl; // seen from the eye, and from where the camera rides over either shoulder
      for (const [ox, oz, oy] of [[0, 0, 1.5], [rx * 1.1 - fx / fl * 2.4, rz * 1.1 - fz / fl * 2.4, 2], [-rx * 1.1 - fx / fl * 2.4, -rz * 1.1 - fz / fl * 2.4, 2]]) for (const ty of [0.6, 1.2, 1.7]) { const sx = b.x + ox, sz = b.z + oz, sy = y0 + oy, dx = x - sx, dy = y + ty - sy, dz = z - sz, L = Math.hypot(dx, dy, dz); if (town.ray(sx, sy, sz, dx / L, dy / L, dz / L, L - 0.6, 0.2)) return false; } return true; };
    // spread out across the view, so no butt stands in front of another
    const apart = (x, z) => this.butts.every((o) => { const ox = o.g.position.x - b.x, oz = o.g.position.z - b.z, tx = x - b.x, tz = z - b.z, k = Math.max(0, Math.min(1, (ox * tx + oz * tz) / (tx * tx + tz * tz))); return Math.hypot(ox - tx * k, oz - tz * k) > 2.2 && Math.hypot(ox - tx, oz - tz) > 3; });
    for (const [d, a0] of [[12, -0.22], [21, 0.14], [32, -0.05]]) { let x = 0, z = 0, ok = false; for (const da of [0, 0.1, -0.1, 0.2, -0.2, 0.32, -0.32, 0.45, -0.45, 0.6, -0.6]) for (const dd of [d, d - 3, d + 3, d - 6]) { if (ok) break; const yy = b.yaw + a0 + da; x = b.x - Math.sin(yy) * dd; z = b.z - Math.cos(yy) * dd; ok = clear(x, z) && apart(x, z); } if (!ok) continue;
      const fx0 = x - b.x, fz0 = z - b.z, fl = Math.hypot(fx0, fz0), fx = fx0 / fl, fz = fz0 / fl; const y = town.ground(x, z), g = new THREE.Group(), part = (tint, fill) => { const M = new Mesher(null); fill(M); const m = new THREE.Mesh(painted(M.P, M.N, M.U, M.L, M.A, M.I, tint), this.V0.mat); m.castShadow = m.receiveShadow = true; g.add(m); };
      part([1, 1, 1, 0.5], (M) => { for (const sx of [-0.5, 0.5]) M.box(sx - 0.05, 0, -0.33, sx + 0.05, 1.8, -0.23, 'timber'); M.box(-0.05, 0, 0.25, 0.05, 1.5, 0.35, 'timber'); M.box(-0.62, 0.6, -0.36, 0.62, 0.66, -0.02, 'timber'); M.box(-0.62, 1.64, -0.36, 0.62, 1.7, -0.02, 'timber'); });
      part([1.25, 1.0, 0.55, 0.5], (M) => { M.box(-0.6, 0.55, -0.34, 0.6, 1.75, -0.04, 'plaster'); M.box(-0.27, 0.88, -0.37, 0.27, 1.42, -0.35, 'plaster'); });
      part([0.95, 0.3, 0.2, 0.5], (M) => { M.box(-0.44, 0.71, -0.36, 0.44, 1.59, -0.34, 'plaster'); M.box(-0.09, 1.06, -0.39, 0.09, 1.24, -0.37, 'plaster'); });
      g.position.set(x, y, z); g.rotation.y = Math.atan2(-fx, -fz) + Math.PI; this.st.scene.add(g); g.updateMatrixWorld(true);
      const c = g.localToWorld(new THREE.Vector3(0, 1.15, -0.25)).toArray(), self = this, butt = { alive: true, g, c, hitTest(p0, p1) { const [dd, s] = segSeg(p0, p1, c, c); return dd < 0.62 ? { part: dd < 0.1 ? 'head' : 'body', s } : null; }, onHit(a, part) { SND.impact('wood', 1, 0); self.hud.hit(part === 'head', false); SND.hitmark(part === 'head'); }, attach(mm) { g.attach(mm); return g; } };
      this.butts.push(butt); }
  }
  // crews holding the squares, and one on the way there
  crews() {
    const R = this.raid, s = this.start, town = this.town; let best = null;
    for (const st of town.streets || []) for (const p of st.p) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d > 75 && d < 105 && p.x > s.x && !town.zonesAt(p.x, p.z, 2).length && (!best || Math.abs(d - 90) < Math.abs(best.d - 90))) best = { x: p.x, z: p.z, d }; }
    if (best) R.crew('the lane', best.x, best.z, ['archer', 'brute']);
    R.crew('the Market', 115, 13, ['archer', 'brute', 'archer', 'brute']); R.crew('Well Square', 68, -100, ['archer', 'brute', 'archer']); R.crew('South Gate', 148, 119, ['brute', 'archer', 'archer']);
  }
  hurt(dmg, dir, src) {
    const P = this.P, b = this.b; if (!P.alive) return;
    if (b.state === 'roll' && b.t < 0.35 && src && src.role === 'brute') return; // rolled under it
    P.hp -= dmg; P.since = 0; SND.hurt(); this.gait.lean.kick(-1.6); const ang = dir ? Math.atan2(dir[0], dir[1]) - (b.yaw + Math.PI) : null; this.hud.hurt(dmg / 60, ang != null ? -ang : null);
    if (P.hp <= 0) { P.alive = false; P.deadT = 0; this.hud.dead(true, 'You fell. The crew will bring you back to camp.'); }
  }
  // before moving: the controls, read as a bow
  pre(dt) {
    const I = this.I, b = this.b, P = this.P, bow = this.bow; if (!P.alive) { P.deadT += dt; if (P.deadT > 3.5) this.respawn(); return { aim: false }; }
    if (I.hit('payload')) bow.cycle(1); for (const [k, ty] of [['s1', 'plain'], ['s2', 'bodkin'], ['s3', 'bell']]) if (I.hit(k) && bow.quiver[ty] > 0) { bow.type = ty; bow.nockT = Math.max(bow.nockT, 0.25); }
    const busy = b.state === 'climb' || b.state === 'roll' || b.state === 'mantle' || b.state === 'slide', drawHeld = (I.fire || this.touchDraw) && !busy, aimHeld = (I.aim || drawHeld) && !busy;
    this.aimW += ((aimHeld ? 1 : 0) - this.aimW) * Math.min(1, dt * (aimHeld ? 7 : 5)); const moving = Math.hypot(b.vx, b.vz) > 0.6;
    const sh = bow.step(dt, aimHeld, drawHeld && this.aimW > 0.55, moving); if (sh) this.shot = sh;
    // the wind leans on you out in the open, and walking into a storm is slow
    const S = this.storm, open = !this.sheltered, [px, pz] = open ? S.push() : [0, 0]; b.vx += px * dt * 2.5; b.vz += pz * dt * 2.5;
    return { aim: this.aimW > 0.45, slow: open ? 1 - 0.32 * Math.max(0, S.k - 0.3) / 0.7 : 1 };
  }
  // the storm, every frame: what it does to you, to the air, to the sound, to the raiders' eyes and ears
  weather(dt) {
    const b = this.b, S = this.storm, camp = this.town.camp, inside = this.town.zonesAt(b.x, b.z, 0).length > 0, lee = camp && Math.hypot(b.x - camp.x, b.z - camp.z) < 14; this.sheltered = inside || lee;
    const W = S.update(dt, this.sheltered); if (W.hurt && this.P.alive) this.wear(W.hurt * dt);
    S.apply(this.L, this.st, inside); SND.wind(S.k, inside, dt); this.raid.vis = S.sight; this.raid.ear = S.hearing; this.hud.storm(S); return S.k;
  }
  wear(dmg) { // sand in the lungs: no flinch, a cough now and then, and the edges of the world going brown
    const P = this.P; P.hp -= dmg; P.since = 0; this.coughT -= dmg / 9; if (this.coughT <= 0) { this.coughT = 1.6; SND.cough(); this.hud.hurt(0.25, null); }
    if (P.hp <= 0) { P.alive = false; P.deadT = 0; this.hud.dead(true, 'The storm took you. The crew will bring you back to camp.'); }
  }
  // after the camera is placed: aim the bow along the view, loose anything let go this frame, and everything else
  post(dt, cam) {
    const b = this.b, P = this.P, bow = this.bow, rig = this.rig; P.since += dt; if (P.alive && P.since > 6) P.hp = Math.min(100, P.hp + dt * 6);
    const fwd = cam.getWorldDirection(new THREE.Vector3()), sway = bow.sway, dir = fwd.clone(); { const right = new THREE.Vector3().crossVectors(fwd, cam.up).normalize(), up = new THREE.Vector3().crossVectors(right, fwd); dir.addScaledVector(right, sway[0]).addScaledVector(up, sway[1]).normalize(); }
    rig.aim = this.aimW; rig.draw = bow.state === 'drawing' ? bow.power : Math.max(0, rig.draw - dt * 6); rig.visible = !b.fp; rig.update(dir, bow.nocked);
    if (this.shot) { const s = this.shot, ty = TYPES[s.type], sp = (BOW.speed[0] + (BOW.speed[1] - BOW.speed[0]) * s.power) * ty.speed, dmg = BOW.dmg * s.power ** 1.25 * ty.dmg * (s.tight ? 1.2 : 1), d = dir.clone(); d.x += (Math.random() - 0.5) * 2 * s.spread; d.y += (Math.random() - 0.5) * 2 * s.spread; d.z += (Math.random() - 0.5) * 2 * s.spread; d.normalize();
      this.arrows.fire({ owner: 'player', cam: cam.position.toArray(), dir: d.toArray(), speed: sp, bow: rig.nockW.toArray(), type: s.type, dmg }); SND.release(s.power); this.kick = 0.012 + 0.012 * s.power; P.noises.push({ x: b.x, y: b.y, z: b.z, r: 5, src: 'player' }); this.shot = null; }
    if (this.kick > 0) { b.pitch += this.kick * dt * 20; this.kick = Math.max(0, this.kick - dt * 0.12); if (this.kick < 0.003) this.kick = 0; }
    // the noise your feet make
    const spd = Math.hypot(b.vx, b.vz); P.stepT -= dt * spd; if (P.stepT <= 0 && !b.air && spd > 0.5) { P.stepT = 1.1; const r = b.crouch > 0.5 ? 0 : spd > 5.5 ? 15 : spd > 3.2 ? 6 : 2.5; if (r) P.noises.push({ x: b.x, y: b.y, z: b.z, r, src: 'player' }); }
    for (const e of b.ev) if (e === 'land' || e === 'hardland') P.noises.push({ x: b.x, y: b.y, z: b.z, r: e === 'hardland' ? 14 : 7, src: 'player' });
    // the world: raiders, arrows, picking yours back up
    const pl = { x: b.x, y: b.ry, z: b.z, vx: b.vx, vz: b.vz, crouch: b.crouch, state: b.state, alive: P.alive, noises: P.noises };
    this.raid.listener = { x: cam.position.x, z: cam.position.z, yaw: Math.atan2(-fwd.x, -fwd.z) }; this.raid.update(dt, pl);
    this.arrows.update(dt, [...this.raid.list, ...this.butts, this.target], { x: b.x, y: b.ry, z: b.z, yaw: Math.atan2(-fwd.x, -fwd.z) });
    for (const e of this.raid.events) if (e.kind === 'hit') { this.hud.hit(e.head, e.kill); SND.hitmark(e.head); } this.raid.events.length = 0;
    if (P.alive) this.arrows.gather(b.x, b.ry, b.z, bow.quiver);
    // the overlay
    this.hud.reticle(this.aimW * (b.fp ? 1 : 1), bow.state === 'drawing' ? bow.power : 0, bow.fullT >= 0 && bow.fullT < BOW.full, sway, cam); this.hud.quiver(bow.quiver, bow.type, LABELS); this.hud.health(P.hp); this.hud.marks2(this.raid.list, cam, pl); this.hud.tick(dt);
    // the body, when you've fallen
    if (!P.alive) { const k = Math.min(1, P.deadT * 1.6), e = 1 - (1 - k) ** 3; this.me.bank.rotation.set(1.4 * e, 0, 0.2 * e); }
  }
  respawn() { const b = this.b, s = this.start; Object.assign(b, { x: s.x, z: s.z, vx: 0, vz: 0, vy: 0, air: 0, state: 'move', yaw: s.yaw, face: s.yaw, pitch: 0.05 }); b.y = b.ry = this.town.ground(s.x, s.z); this.P.hp = 100; this.P.alive = true; this.P.since = 99; this.storm.exposure = 0; this.hud.dead(false); this.raid.calm(); this.me.bank.rotation.set(0, 0, 0); for (const k of ['plain', 'bodkin', 'bell']) this.bow.quiver[k] = Math.max(this.bow.quiver[k], { plain: 12, bodkin: 2, bell: 1 }[k]); }
  // touch: a Draw button you hold; drag it to aim; let go to loose. A little help to land on a raider.
  touchAim(dt, b, cam) { if (!this.touchDraw || !this.phone) return; let best = null; const fwd = cam.getWorldDirection(new THREE.Vector3()); for (const m of this.raid.list) { if (!m.alive) continue; m.p.hips.localToWorld(V.set(0, 1.2, 0)); const d = V.clone().sub(cam.position), L = d.length(); if (L > 60) continue; const a = Math.acos(Math.max(-1, Math.min(1, d.dot(fwd) / L))); if (a < 0.1 && (!best || a < best.a)) best = { a, d: d.normalize() }; }
    if (best) { const ty = Math.atan2(-best.d.x, -best.d.z), tp = Math.asin(best.d.y), k = Math.min(1, dt * 2.5); b.yaw += Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw)) * k; b.pitch += (tp - b.pitch) * k * 0.6; } }
}
