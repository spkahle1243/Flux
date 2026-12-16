// You. Third person by default, first person on one button, and the same gun either way.
import * as THREE from 'three';
import { clamp, damp, TAU } from '../core/math.js';
import { STEP } from '../world/grid.js';
import { FRAMES, stats, PAYLOADS } from '../data/weapons.js';
import { S, bagWt, CARRY, MAXCARRY, ammoCount, addAmmo, curPayload, payloadsFor } from './state.js';
import { Figure, weaponGeo, boltGeo } from '../render/figures.js';
import { solidMat } from '../render/shaders.js';
import { sfx } from '../core/audio.js';
const V = new THREE.Vector3();
export class Player {
  constructor(world, at) {
    this.w = world; this.grid = world.grid; this.x = at.x; this.y = at.y; this.z = at.z; this.vx = this.vz = this.vy = 0; this.r = 0.34; this.h = 1.7; this.yaw = at.yaw || 0; this.pitch = -0.05; this.isPlayer = true; this.id = 'you';
    this.stam = 1; this.air = false; this.crouch = 0; this.aimK = 0; this.fp = !!S.set.fp; this.cd = 0; this.drawT = 0; this.rel = 0; this.swapT = 0; this.sway = Math.random() * 9; this.kick = 0; this.hurtT = 0; this.walk = 0; this.sp = 0; this.side = 1; this.camD = 3; this.light = false; this.busy = null; this.dead = false;
    this.fig = new Figure('you', 3); world.scene.add(this.fig.g);
    this.vm = new THREE.Group(); this.vmMat = solidMat({ frost: 0 }); this.vmMat.side = THREE.DoubleSide; world.scene.add(this.vm); this.bolt = new THREE.Mesh(boltGeo('shaft', 0xd8402c), this.vmMat); this.bolt2 = new THREE.Mesh(boltGeo('shaft', 0xd8402c), this.fig.mat); this.fig.hold.add(this.bolt2); this.vmW = null;
    this.equip(S.cur, true); this.camera(world.cam, 0);
  }
  get weapon() { return S.eq[S.cur]; }
  equip(i, quick) {
    if (!S.eq[i] && !quick) { this.w.toast?.('Nothing in that hand'); return; }
    S.cur = i; const w = S.eq[i]; this.drawT = 0; this.rel = 0; this.st = w ? stats(w) : null; this.swapT = quick ? 0 : 0.32 * (this.st?.swap || 1);
    if (w) { if (w.loaded === null || w.loaded === undefined) w.loaded = this.st.mag; this.fig.arm(w.frame, w); if (this.vmW) this.vm.remove(this.vmW); this.vmW = new THREE.Mesh(weaponGeo(w.frame, w), this.vmMat); this.vm.add(this.vmW); this.vm.add(this.bolt); } else { this.fig.arm(null); if (this.vmW) this.vm.remove(this.vmW); this.vmW = null; }
    this.w.hud?.();
  }
  get eye() { return this.y + 1.6 - this.crouch * 0.55; }
  load() { return clamp((bagWt() - CARRY) / (MAXCARRY - CARRY)); }
  update(dt, I, armed) {
    const g = this.grid, set = S.set;
    this.cd -= dt; this.swapT -= dt; this.hurtT -= dt; this.sway += dt; this.kick = damp(this.kick, 0, 9, dt);
    const [dx, dy] = I.look(), zoom = 1 + (this.aimK * ((this.st?.zoom || 1.25) - 1)), k = 0.0021 * set.sens / zoom;
    this.yaw = (this.yaw - dx * k) % TAU; this.pitch = clamp(this.pitch - dy * k * (set.inv ? -1 : 1), -1.45, 1.45);
    if (I.hit('view')) { this.fp = !this.fp; S.set.fp = this.fp; this.w.toast?.(this.fp ? 'First person' : 'Third person'); }
    if (this.busy) { // digging, climbing: committed until done or let go
      this.busy.t += dt; if (this.busy.hold && !I.held('use') && !I.useHeld) { this.busy = null; } else if (this.busy.t >= this.busy.len) { const b = this.busy; this.busy = null; b.done(); }
    }
    const [ax, az] = this.busy || this.reel || this.mantle ? [0, 0] : I.axis(), moving = Math.hypot(ax, az) > 0.1, ld = this.load();
    if (I.hit('crouch')) this.wantC = !this.wantC; this.crouch = damp(this.crouch, this.wantC ? 1 : 0, 12, dt);
    const aiming = armed && I.aim && this.weapon && this.swapT <= 0 && !this.busy; this.aimK = damp(this.aimK, aiming ? 1 : 0, 13, dt);
    const run = (I.held('sprint') || I.sprint) && az > 0.2 && this.stam > 0.02 && !aiming && !this.wantC && !(armed && I.fire);
    this.stam = clamp(this.stam + dt * (run && moving ? -0.11 - ld * 0.14 : 0.16));
    const sp = (this.wantC ? 1.75 : aiming ? 1.9 : run ? 5.5 : 3.3) * (1 - ld * 0.45) * (this.slow > 0 ? 0.5 : 1); this.slow = (this.slow || 0) - dt;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), tx = (ax * c - az * s) * sp, tz = (-ax * s - az * c) * sp, acc = this.air ? 3 : 14;
    this.vx = damp(this.vx, tx, acc, dt); this.vz = damp(this.vz, tz, acc, dt);
    if (this.mantle) { const m = this.mantle; m.t += dt / 0.36; const t = Math.min(1, m.t); this.x = m.x0 + (m.x1 - m.x0) * t * t; this.z = m.z0 + (m.z1 - m.z0) * t * t; this.y = m.y0 + (m.y1 - m.y0) * Math.min(1, t * 1.5); this.vy = 0; if (t >= 1) this.mantle = null; }
    else if (this.reel) this.doReel(dt);
    else {
      const px = this.x, pz = this.z; g.move(this, this.vx * dt, this.vz * dt);
      this.sp = Math.hypot(this.x - px, this.z - pz) / Math.max(dt, 1e-4);
      if (I.hit('jump') && !this.air && !this.busy) { if (!this.tryMantle(1.75)) { this.vy = 5.6 * (1 - ld * 0.25); this.air = true; this.wantC = false; } }
      this.vy -= 17 * dt; let ny = this.y + this.vy * dt; const gr = g.ground(this.x, this.z, this.y + 0.02);
      if (ny <= gr) { if (this.air && this.vy < -5) { const v = -this.vy; sfx('land', clamp(v / 10)); this.w.noise?.(this.x, this.y, this.z, clamp(v / 26, 0.05, 0.42), 'you'); if (v > 11) this.w.hurt?.(this, (v - 11) * 8, { type: 'fall' }); } ny = gr; this.vy = 0; this.air = false; } else if (ny - gr > 0.12) this.air = true; else if (!this.air) ny = gr;
      const i = g.at(this.x, this.z); if (i >= 0 && ny + 1.7 > g.ceil[i]) { ny = g.ceil[i] - 1.7; this.vy = Math.min(0, this.vy); } this.y = ny;
      if (this.air && moving && this.vy < 2) this.tryMantle(1.1);
      if (moving && !this.air) { this.walk += this.sp * dt; if (this.walk > (run ? 2.1 : 1.5)) { this.walk = 0; sfx('step', this.wantC ? 0.35 : run ? 1.3 : 0.8); this.w.noise?.(this.x, this.y, this.z, (this.wantC ? 0.004 : run ? 0.075 : 0.022) * (1 + ld), 'you', true); } }
    }
    if (armed) this.handle(dt, I, aiming); else { this.drawT = 0; I.hit('reload'); I.hit('payload'); }
    for (const [a, n] of [['s1', 0], ['s2', 1], ['s3', 2]]) if (I.hit(a) && n !== S.cur) this.equip(n);
    if (I.hit('next')) this.cycle(1); if (I.hit('prev')) this.cycle(-1);
    if (I.hit('lantern')) { this.light = !this.light; sfx('click'); }
    this.visual(dt, armed, moving);
  }
  cycle(d) { for (let q = 1; q <= 3; q++) { const i = (S.cur + d * q + 9) % 3; if (S.eq[i]) { if (i !== S.cur) this.equip(i); return; } } }
  topAt(x, z, lo, hi) { const g = this.grid, i = g.at(x, z); if (i < 0 || !g.passable(i)) return null; let t = g.floorAt(x, z); for (const b of g.cellBoxes[i]) if (x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1) t = Math.max(t, b.y1); return t > lo && t <= hi && g.ceil[i] > t + 1.6 ? t : null; }
  tryMantle(max) { const s = -Math.sin(this.yaw), c = -Math.cos(this.yaw); for (const d of [0.55, 0.85]) { const x = this.x + s * d, z = this.z + c * d, t = this.topAt(x, z, this.y + STEP, this.y + max); if (t !== null) { this.mantle = { t: 0, x0: this.x, z0: this.z, y0: this.y, x1: this.x + s * (d + 0.25), z1: this.z + c * (d + 0.25), y1: t }; this.air = false; this.vy = 0; return true; } } return false; }
  doReel(dt) {
    const R = this.reel, g = this.grid; R.t += dt; const dx = R.x - this.x, dy = R.y - (this.y + 1.2), dz = R.z - this.z, d = Math.hypot(dx, dy, dz), sp = 11 * R.pull; R.snd = (R.snd || 0) - dt; if (R.snd < 0) { sfx('reel'); R.snd = 0.09; }
    const oy = this.y, ox = this.x, oz = this.z; this.y += (dy / d) * sp * dt; const gr = g.ground(this.x, this.z, this.y + 0.3); if (this.y < gr) this.y = gr; const i = g.at(this.x, this.z); if (this.y + 1.7 > g.ceil[i]) this.y = g.ceil[i] - 1.7;
    g.move(this, (dx / d) * sp * dt, (dz / d) * sp * dt); R.stuck = Math.hypot(this.x - ox, this.y - oy, this.z - oz) < sp * dt * 0.25 ? (R.stuck || 0) + dt : 0;
    if (d < 1.1 || R.stuck > 0.14 || R.t > 2.6) { this.reel = null; this.vy = 1.5; this.air = true; const s = dx / Math.max(0.01, Math.hypot(dx, dz)), c = dz / Math.max(0.01, Math.hypot(dx, dz)); for (const q of [0.6, 1.0, 1.4]) { const x = this.x + s * q, z = this.z + c * q, t = this.topAt(x, z, this.y - 0.2, this.y + 2.6); if (t !== null) { this.mantle = { t: 0, x0: this.x, z0: this.z, y0: this.y, x1: x, z1: z, y1: t }; break; } } }
  }
  handle(dt, I, aiming) {
    const w = this.weapon; if (!w) return; const st = this.st, F = FRAMES[w.frame], kind = F.ammo;
    if (I.hit('payload') && kind) { const l = payloadsFor(w), n = l[(l.indexOf(curPayload(w)) + 1) % l.length]; S.pl[kind] = n; sfx('click'); this.w.hud?.(); if (l.length === 1) this.w.toast?.('No other payloads for this'); }
    if (I.hit('melee') && this.cd <= 0) { this.cd = 0.6; this.kick = 1.4; this.w.melee(this, st.melee); this.fig.recoil = 1.5; }
    const stock = kind ? ammoCount(kind, curPayload(w)) : 1;
    if (this.rel > 0) { this.rel -= dt; if (this.rel <= 0) { w.loaded = Math.min(st.mag, kind === null ? w.loaded : st.mag); sfx('reload'); this.w.hud?.(); } }
    const need = w.loaded <= 0 || (w.loaded < st.mag && I.hit('reload'));
    if (need && this.rel <= 0 && stock > 0 && !F.charges) { this.rel = st.reload; sfx(F.pressure ? 'pump' : 'reload', 0.8); this.w.hud?.(); }
    I.hit('reload');
    if (this.swapT > 0 || this.rel > 0 || this.busy || this.reel) { this.drawT = 0; if (I.fire) this.held = true; if (!I.fire) this.held = false; return; }
    const ready = w.loaded > 0 && stock > 0;
    if (st.draw > 0) {
      if (I.fire && ready && this.cd <= 0) { if (this.drawT === 0) sfx('draw'); this.drawT = Math.min(st.draw * 1.0001, this.drawT + dt); this.held = true; if (F.hybrid && this.drawT >= st.draw) this.shoot(1); }
      else if (this.drawT > 0) { const p = this.drawT / st.draw; if (p > 0.25) this.shoot(p); this.drawT = 0; }
      else if (I.fire && !ready && !this.held) { this.held = true; this.dry(F, stock); }
    } else if (I.fire && !this.held && this.cd <= 0) { this.held = !st.rate; if (ready) this.shoot(1); else { this.held = true; this.dry(F, stock); } }
    if (!I.fire) this.held = false;
  }
  dry(F, stock) { sfx('click'); if (stock <= 0) this.w.toast?.(F.charges ? 'It has gone quiet for today' : `Out of ${{ shaft: 'arrows', pellet: 'pellets', harpoon: 'harpoons', charge: 'powder', knife: 'knives' }[F.ammo] || 'ammo'}`); else if (F.charges) this.w.toast?.('It has gone quiet for today'); }
  shoot(power) {
    const w = this.weapon, st = this.st, F = FRAMES[w.frame], pl = curPayload(w); w.loaded--; if (F.ammo && !(F.ammo === 'stone' && pl === 'plain')) S.ammo[F.ammo][pl]--;
    this.cd = st.rate || 0.12; this.kick = 0.5 + st.loud * 2.2; this.fig.recoil = 1; if (F.hybrid && st.draw) this.drawT = 0;
    this.w.fire(this, { w, st, F, payload: pl, power, aim: this.aimK }); if (w.loaded <= 0) this.held = true; this.w.hud?.();
  }
  // Where the sights are pointing, and where the shot leaves from.
  aimRay() { const p = this.cam, o = { x: p.x, y: p.y, z: p.z }, cp = Math.cos(this.cpitch), d = { x: -Math.sin(this.cyaw) * cp, y: Math.sin(this.cpitch), z: -Math.cos(this.cyaw) * cp }; return { o, d }; }
  muzzle() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), q = this.fp ? 0.16 : 0.24; return { x: this.x + c * q - s * 0.45, y: this.eye - 0.17, z: this.z - s * q - c * 0.45 }; }
  camera(cam, dt) {
    const steady = this.aimK * (this.st?.sway || 1) * (1 - this.crouch * 0.45) * (1 + this.load()) * 0.011 * (1 + (this.st?.zoom > 3 ? 0.2 : 0)), zoomK = 1 + (this.st ? this.st.zoom - 1 : 0) * this.aimK;
    this.cyaw = this.yaw + Math.sin(this.sway * 1.1) * steady + Math.sin(this.sway * 0.43) * steady; this.cpitch = clamp(this.pitch + Math.sin(this.sway * 1.7) * steady * 0.8 + this.kick * 0.02, -1.5, 1.5);
    const g = this.grid, ex = this.x, ey = this.eye, ez = this.z, cp = Math.cos(this.cpitch), fx = -Math.sin(this.cyaw) * cp, fy = Math.sin(this.cpitch), fz = -Math.cos(this.cyaw) * cp, rx = Math.cos(this.cyaw), rz = -Math.sin(this.cyaw);
    if (this.fp) { const b = this.air ? 0 : Math.sin(this.walk * 4) * 0.018 * clamp(this.sp / 4); this.cam = cam.position.set(ex + fx * 0.06, ey + 0.04 + b, ez + fz * 0.06); }
    else {
      const want = 3.1 - this.aimK * 0.95, side = 0.55 + this.aimK * 0.35, py = ey + 0.12 + this.aimK * 0.08; let sx = ex, sz = ez; const h = g.ray(ex, py, ez, rx, 0, rz, side + 0.2, 0.12), sd = h ? Math.max(0, h.t - 0.2) : side; sx += rx * sd; sz += rz * sd;
      const b = g.ray(sx, py, sz, -fx, -fy, -fz, want + 0.25, 0.12), d = b ? Math.max(0.35, b.t - 0.25) : want; this.camD = d < this.camD ? d : damp(this.camD, d, 6, dt); this.cam = cam.position.set(sx - fx * this.camD, py - fy * this.camD, sz - fz * this.camD);
    }
    cam.rotation.set(this.cpitch, this.cyaw, 0, 'YXZ'); const fov = (this.fp ? 74 : 66) / Math.pow(zoomK, 0.92); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const show = !this.fp && this.camD > 0.75 && !(this.aimK > 0.8 && this.st?.zoom > 3); this.fig.g.visible = show;
    this.vm.visible = this.fp && !!this.vmW && !this.dead && !(this.aimK > 0.85 && this.st?.zoom > 3); if (this.vm.visible) { const a = this.aimK, sw = this.swapT > 0 ? Math.min(1, this.swapT * 4) : 0, rl = this.rel > 0 ? 0.6 : 0, bw = this.frameIs('bow', 'storm'), bob = Math.sin(this.walk * 4) * 0.008 * clamp(this.sp / 4); V.set((bw ? 0.16 : 0.2) * (1 - a), -0.2 + a * (bw ? 0.16 : 0.125) - sw * 0.35 - rl * 0.12 + bob, -0.46 + this.kick * 0.05).applyEuler(cam.rotation); this.vm.position.copy(cam.position).add(V); this.vm.rotation.copy(cam.rotation); this.vm.rotateX(this.kick * 0.1 - rl * 0.5); if (bw) this.vm.rotateZ(-0.35 * (1 - a) - 0.12); }
  }
  frameIs(...f) { return this.weapon && f.includes(this.weapon.frame); }
  visual(dt, armed, moving) {
    const f = this.fig; f.g.position.set(this.x, this.y, this.z); f.g.rotation.y = this.yaw; const bw = this.frameIs('bow', 'storm'), dr = this.st?.draw ? this.drawT / this.st.draw : 0;
    const up = armed && this.weapon && (this.aimK > 0.2 || this.drawT > 0 || this.cd > 0.02 || this.upT > 0) ? 1 : 0; this.upT = armed && (this.aimK > 0.2 || this.drawT > 0 || this.cd > 0.02) ? 0.5 : (this.upT || 0) - dt; this.raise = damp(this.raise || 0, up, 12, dt);
    f.pose(dt, { sp: moving ? this.sp : 0, aim: this.raise, pitch: this.pitch, draw: dr, crouch: this.crouch, air: this.air && !this.reel, down: this.dead ? 1 : 0, work: !!this.busy });
    f.mat.uniforms.uHit.value = Math.max(0, this.hurtT * 2);
    const k = this.weapon && FRAMES[this.weapon.frame].ammo, show = this.weapon && this.weapon.loaded > 0 && this.rel <= 0 && (k === 'shaft' || k === 'harpoon'); for (const b of [this.bolt, this.bolt2]) { b.visible = !!show && ammoCount(k, curPayload(this.weapon)) > 0 && (!bw || this.drawT > 0); if (show) { const pc = PAYLOADS[curPayload(this.weapon)].col; b.geometry = boltGeo(k, pc || 0xd8402c); b.position.set(0, bw ? 0.02 : 0.03, bw ? -0.08 + dr * 0.3 : -0.2); } }
  }
  dispose() { this.w.scene.remove(this.fig.g, this.vm); }
}
