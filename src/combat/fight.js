// The fight, frame by frame: reading the bow from the controls, loosing arrows through the two probes, the practice butts,
// the raider crews, being hurt, dying and coming back, and the noise you make as you go.
import * as THREE from 'three/webgpu';
import { Arrows, TYPES, segSeg } from './arrows.js';
import { Draw, BowRig, BOW } from './bow.js';
import { Raiders } from './raiders.js';
import { Hud } from './hud.js';
import { Blade } from './blade.js';
import { sample } from './moves.js';
import { Mesher } from '../scenes/interior.js';
import * as SND from './sound.js';
import { Storm } from './storm.js';
const LABELS = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.label])), V = new THREE.Vector3();
export class Fight {
  constructor({ st, kit, V0, me, b, gait, I, phone, start, painted, L }) {
    const town = V0.town; Object.assign(this, { st, kit, V0, me, b, gait, I, phone, town, start, L });
    this.arrows = new Arrows(st.scene, kit, V0.mat, town, phone ? 32 : 64); this.bow = new Draw(); this.rig = new BowRig(me, kit, V0.mat, st.scene); this.raid = new Raiders(st.scene, kit, V0.mat, town, this.arrows); this.hud = new Hud();
    this.P = { hp: 100, alive: true, since: 99, deadT: 0, noises: [], stepT: 0 }; this.aimW = 0; this.touchDraw = false; this.shot = null; this.kick = 0; this.butts = [];
    this.blade = new Blade(me, this.raid); this.raid.struck = (m, mv, dir) => this.struck(m, mv, dir); this.touchGuard = false; this.poser = (m, t, rest) => sample(m, t, rest).pose; this.touchBlade = 0; this.stop = 0; this.shake = 0; this.press = 0; this.storm = new Storm(); this.coughT = 0;
    // the player as something raiders can shoot
    const self = this; this.target = { isPlayer: true, get alive() { return self.P.alive; }, hitTest(p0, p1) { const b = self.b, [d, s] = segSeg(p0, p1, [b.x, b.ry + 0.25, b.z], [b.x, b.ry + 1.5 - b.crouch * 0.5, b.z]); return d < 0.34 ? { part: 'body', s } : null; }, onHit(a, part, q, dir) { const l = Math.hypot(dir[0], dir[2]) || 1, d = [dir[0] / l, dir[2] / l]; if (self.b.state === 'roll' && self.b.t < 0.3) return; if (self.blade.guard && self.blade.guardT < 0.26 && self.blade.meet(self.b, { kind: 'light', dmg: 1 }, d, 0.06) === 'parry') { SND.play('parry', undefined, { gain: 0.6, rate: 1.25 }); self.hud.flash('turned'); return; } self.hurt(a.dmg, d, a.owner); SND.play('hitFlesh', undefined, { gain: 0.8 }); }, attach: null };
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
    if (best) R.crew('the lane', best.x, best.z, ['brute', 'runner']);
    R.crew('the Market', 115, 13, ['shield', 'brute', 'archer', 'archer', 'spear']); R.crew('Well Square', 68, -100, ['spear', 'runner', 'archer']); R.crew('South Gate', 148, 119, ['brute', 'shield', 'archer', 'runner']);
  }
  // a raider's weapon gets to you: rolled under, turned aside, taken on the guard, or taken
  struck(m, mv, dir) {
    const b = this.b, D = m.crew.dir, B = this.blade; if (!this.P.alive) return 'miss'; if (b.state === 'roll' && b.t < 0.38) { D.saw('roll'); SND.play('cloth', undefined, { gain: 0.5 }); this.hud.flash('dodged'); return 'dodge'; } if (B.take) return 'miss';
    const r = B.meet(b, mv, dir, m.has('slowguard') ? 0.12 : 0), at = SND.HERE; if (r === 'parry') { D.saw('parry'); SND.play('parry', at, { gain: 1 }); this.stop = 0.09; this.shake = Math.max(this.shake, 0.4); this.hud.flash('parry'); this.gait.lean.kick(0.8); this.sparks = 0.15; return r; }
    if (r === 'block') { D.saw('block'); SND.play('block', at, { k: Math.min(1, mv.dmg / 25), gain: 0.95 }); this.stop = 0.035; this.shake = Math.max(this.shake, 0.3); b.vx = dir[0] * (mv.push || 2.2); b.vz = dir[1] * (mv.push || 2.2); return r; }
    if (r === 'broken') { SND.play('break', at, { gain: 1 }); this.hud.flash('guard broken', true); }
    SND.play(mv.on, at, { k: mv.kind === 'heavy' ? 1 : 0.4, gain: 1 }); b.vx = dir[0] * (mv.push || 3) * (mv.kind === 'heavy' ? 1.8 : 1); b.vz = dir[1] * (mv.push || 3) * (mv.kind === 'heavy' ? 1.8 : 1); if (B.act && B.act.phase !== 'act' && (mv.kind === 'heavy' || mv.poise > 15)) { B.act = null; B.n = 0; } this.stop = mv.kind === 'heavy' ? 0.08 : 0.04; this.shake = Math.max(this.shake, mv.kind === 'heavy' ? 1 : 0.55); this.hurt(mv.dmg * (r === 'broken' ? 0.75 : 1) * (1 + 0.08 * m.foe.beatYou), dir, m); return r;
  }
  // your blade gets to a raider
  land(m, mv, dir) {
    const at = SND.place(this.b.x, this.b.z, this.b.yaw, m.b.x, m.b.z), heavy = mv.kind === 'heavy', open = m.stun > 0, front = Math.cos(m.b.face - Math.atan2(dir[0], dir[2])) > 0.25; at.v = 1;
    if (m.shield && !open && front && !(m.act && m.act.phase === 'rec')) { SND.play('hitShield', at, { k: 1, gain: 0.95 }); m.poise -= mv.poise * (heavy ? 1.4 : 0.5); this.stop = 0.04; this.shake = Math.max(this.shake, 0.25); if (m.state !== 'combat') m.alertTo(this.raid.player, true); if (m.poise <= 0) { m.stagger(1.6, dir, 3); SND.play('break', at, { gain: 0.9 }); this.hud.flash('shield knocked aside'); } else { m.b.vx += dir[0] * 1.5; m.b.vz += dir[2] * 1.5; } return; }
    // a fighter who sees it coming catches a light cut on the haft, and answers
    if (!heavy && !open && front && m.state === 'combat' && !m.act && m.weapon && Math.random() < ({ brute: 0.3, spear: 0.45, shield: 0.3, runner: 0.15 }[m.role] || 0) * (m.caught === this.blade.act ? 0 : 1)) { m.caught = this.blade.act; m.poise -= mv.poise * 0.6; m.gesture = { k: 'guard', t: 0.3 }; SND.play('block', at, { k: 0.3, gain: 0.85 }); this.stop = 0.03; this.shake = Math.max(this.shake, 0.2); m.b.vx += dir[0] * 2; m.b.vz += dir[2] * 2; m.cool = Math.min(m.cool, 0.25); if (m.poise <= 0) m.stagger(1.2, dir, 3); return; }
    const near = m.hp < m.max * 0.4, end = open && (near || heavy), dmg = mv.dmg * (open ? 1.5 : 1) * (end ? 1.9 : 1) * (1 - m.P.armor * (heavy ? 0.2 : 0.45)); SND.play('cut', at, { k: end || heavy ? 1 : 0.3, gain: 1 }); if (end) SND.play('hitHead', at, { gain: 0.6 }); this.stop = end ? 0.12 : heavy ? 0.085 : 0.05; this.shake = Math.max(this.shake, end || heavy ? 0.5 : 0.25); const was = m.state; m.harm(dmg, dir, { how: 'blade', poise: mv.poise * (open ? 0 : 1) }); if (m.alive) { m.aware = 1; if (was !== 'combat') m.alertTo(this.raid.player, true); if (!m.act) { m.b.vx += dir[0] * (heavy ? 4 : 2.4); m.b.vz += dir[2] * (heavy ? 4 : 2.4); } }
  }
  // the frame's time, held for an instant when a blow lands
  // (never for long, never twice in quick succession: in a crowd it would read as the game stalling)
  time(dt) { this.sinceStop = (this.sinceStop ?? 1) + dt; if (this.stop > 0 && this.sinceStop > 0.4) { this.holding = Math.min(this.stop, 0.07); this.sinceStop = 0; } this.stop = 0; if (this.holding > 0) { this.holding -= dt; return dt * 0.25; } return dt; }
  // the jolt of it, in the camera
  jolt(cam, dt) { if (this.shake < 0.01) { this.shake = 0; return; } const t = performance.now() * 0.001, k = this.shake * this.shake * 0.028; cam.rotateX(Math.sin(t * 71) * k); cam.rotateY(Math.sin(t * 57 + 2) * k); cam.rotateZ(Math.sin(t * 63 + 4) * k * 1.3); this.shake *= Math.exp(-dt * 7); cam.updateMatrixWorld(); }
  hurt(dmg, dir, src) {
    const P = this.P, b = this.b; if (!P.alive) return;
    P.hp -= dmg; P.since = 0; SND.voice('hurt', undefined, 5, 0.55); this.gait.lean.kick(-1.6); const ang = dir ? Math.atan2(dir[0], dir[1]) - (b.yaw + Math.PI) : null; this.hud.hurt(dmg / 60, ang != null ? -ang : null);
    if (P.hp <= 0) { P.alive = false; P.deadT = 0; const who = src && src.foe; this.raid.won(src); this.hud.dead(true, who && who.name ? `${who.name} put you down. The crew will bring you back to camp.` : 'You fell. The crew will bring you back to camp.'); }
  }
  // before moving: the controls, read as a bow
  pre(dt, wx = 0, wz = 0) {
    const I = this.I, b = this.b, P = this.P, bow = this.bow; if (!P.alive) { P.deadT += dt; if (P.deadT > 3.5) this.respawn(); this.blade.pre(dt, { b, off: true }); return { aim: false }; }
    if (I.hit('payload')) bow.cycle(1); for (const [k, ty] of [['s1', 'plain'], ['s2', 'bodkin'], ['s3', 'bell']]) if (I.hit(k) && bow.quiver[ty] > 0) { bow.type = ty; bow.nockT = Math.max(bow.nockT, 0.25); }
    const busy = b.state === 'climb' || b.state === 'roll' || b.state === 'mantle' || b.state === 'slide'; this.touchBlade = Math.max(0, this.touchBlade - dt);
    const hit = I.hit('melee'), mv = this.blade.pre(dt, { b, wx, wz, hit, held: I.held('melee') || this.touchHeld, guard: (I.held('guard') || this.touchGuard) && !b.air, roll: I.edge.has('dodge'), off: busy || (b.air && !this.blade.act) });
    const drawHeld = (I.fire || this.touchDraw) && !busy && !this.blade.busy, aimHeld = (I.aim || drawHeld) && !busy && !this.blade.busy; if (drawHeld) this.blade.idle = 9;
    this.aimW += ((aimHeld ? 1 : 0) - this.aimW) * Math.min(1, dt * (aimHeld ? 7 : 5)); const moving = Math.hypot(b.vx, b.vz) > 0.6;
    const sh = bow.step(dt, aimHeld, drawHeld && this.aimW > 0.55, moving); if (sh) this.shot = sh;
    // the wind leans on you out in the open, and walking into a storm is slow
    const S = this.storm, open = !this.sheltered, [px, pz] = open ? S.push() : [0, 0]; b.vx += px * dt * 2.5; b.vz += pz * dt * 2.5;
    return { aim: this.aimW > 0.45 && !mv, blade: mv, slow: open ? 1 - 0.32 * Math.max(0, S.k - 0.3) / 0.7 : 1 };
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
    this.blade.body(dt, this.aimW > 0.35 || b.state === 'climb' || b.state === 'mantle', b.state === 'roll'); this.blade.cut(b, (m, mv, d) => this.land(m, mv, d)); rig.aim = this.aimW; rig.draw = bow.state === 'drawing' ? bow.power : Math.max(0, rig.draw - dt * 6); rig.visible = !b.fp; rig.update(dir, bow.nocked);
    if (this.shot) { const s = this.shot, ty = TYPES[s.type], sp = (BOW.speed[0] + (BOW.speed[1] - BOW.speed[0]) * s.power) * ty.speed, dmg = BOW.dmg * s.power ** 1.25 * ty.dmg * (s.tight ? 1.2 : 1), d = dir.clone(); d.x += (Math.random() - 0.5) * 2 * s.spread; d.y += (Math.random() - 0.5) * 2 * s.spread; d.z += (Math.random() - 0.5) * 2 * s.spread; d.normalize();
      this.arrows.fire({ owner: 'player', cam: cam.position.toArray(), dir: d.toArray(), speed: sp, bow: rig.nockW.toArray(), type: s.type, dmg }); SND.release(s.power); this.kick = 0.012 + 0.012 * s.power; P.noises.push({ x: b.x, y: b.y, z: b.z, r: 5, src: 'player' }); this.shot = null; }
    if (this.kick > 0) { b.pitch += this.kick * dt * 20; this.kick = Math.max(0, this.kick - dt * 0.12); if (this.kick < 0.003) this.kick = 0; }
    // the noise your feet make
    const spd = Math.hypot(b.vx, b.vz); P.stepT -= dt * spd; if (P.stepT <= 0 && !b.air && spd > 0.5) { P.stepT = 1.1; const r = b.crouch > 0.5 ? 0 : spd > 5.5 ? 15 : spd > 3.2 ? 6 : 2.5; SND.play(this.sheltered ? 'stepStone' : 'stepSand', undefined, { gain: b.crouch > 0.5 ? 0.12 : 0.16 + spd * 0.05, wet: 0.3 }); if (r) P.noises.push({ x: b.x, y: b.y, z: b.z, r, src: 'player' }); }
    if (b.ev.includes('roll')) SND.play('roll', undefined, { gain: 0.5 }); for (const e of b.ev) if (e === 'land' || e === 'hardland') P.noises.push({ x: b.x, y: b.y, z: b.z, r: e === 'hardland' ? 14 : 7, src: 'player' });
    // the world: raiders, arrows, picking yours back up
    const pl = { x: b.x, y: b.ry, z: b.z, vx: b.vx, vz: b.vz, crouch: b.crouch, state: b.state, alive: P.alive, noises: P.noises, yaw: b.yaw, draw: this.aimW > 0.5 && bow.state === 'drawing' ? bow.power : 0, cut: this.blade.act && this.blade.act.phase === 'wind' ? this.blade.act : null };
    this.raid.listener = { x: cam.position.x, z: cam.position.z, yaw: Math.atan2(-fwd.x, -fwd.z) }; this.raid.update(dt, pl);
    { const n = this.raid.list.filter((m) => m.alive && m.state === 'combat' && Math.hypot(m.b.x - b.x, m.b.z - b.z) < 7).length; this.press += (Math.min(1, n / 2) - this.press) * Math.min(1, dt * 1.5); } // the camera steps back when they crowd you
    this.arrows.update(dt, [...this.raid.list, ...this.butts, this.target], { x: b.x, y: b.ry, z: b.z, yaw: Math.atan2(-fwd.x, -fwd.z) });
    const H = this.hud; for (const e of this.raid.events) { const m = e.raider, n = m && m.foe.name; if (e.kind === 'hit') { H.hit(e.head, e.kill); SND.hitmark(e.head || e.kill); } else if (e.kind === 'block') H.flash('blocked by the shield'); else if (e.kind === 'tell') { H.tell(m, e.heavy, e.arrow); if (e.heavy && !this.raid.seesMe(m) && Math.hypot(m.b.x - b.x, m.b.z - b.z) < 12) H.behind(Math.atan2(m.b.x - b.x, m.b.z - b.z) - (b.yaw + Math.PI)); } else if (e.kind === 'bark') { if (Math.hypot(m.b.x - b.x, m.b.z - b.z) < 32) H.bark(m, e.text); } else if (e.kind === 'learn') H.note(`${n}: ${e.trait.label}`, e.trait.says); else if (e.kind === 'escaped') H.note(`${n} got away`, 'You will meet again, and they will have learned from it'); else if (e.kind === 'fallen') H.note(`${n} is dead`, m.captain ? `${m.crew.name[0].toUpperCase() + m.crew.name.slice(1)} has lost its captain` : ''); else if (e.kind === 'beaten' && e.rose) H.note(`${n} made a name by beating you`, `They will lead at ${m.crew.name}`); else if (e.kind === 'shake') { const d = Math.hypot(e.x - b.x, e.z - b.z); if (d < 14) this.shake = Math.max(this.shake, e.k * (1 - d / 14)); } else if (e.kind === 'stagger' && m.alive) H.open(m); } this.raid.events.length = 0; SND.heart(P.alive ? P.hp : 0, dt);
    if (P.alive) this.arrows.gather(b.x, b.ry, b.z, bow.quiver);
    // the overlay
    this.hud.reticle(this.aimW * (b.fp ? 1 : 1), bow.state === 'drawing' ? bow.power : 0, bow.fullT >= 0 && bow.fullT < BOW.full, sway, cam); this.hud.quiver(bow.quiver, bow.type, LABELS); this.hud.health(P.hp); this.hud.guard(this.blade.stamina, this.blade.guard || this.blade.stamina < 99); this.hud.marks2(this.raid.list, cam, pl); this.hud.people(this.raid.list, cam, pl, dt); this.hud.tick(dt);
    // the body, when you've fallen
    if (!P.alive) { const k = Math.min(1, P.deadT * 1.6), e = 1 - (1 - k) ** 3; this.me.bank.rotation.set(1.4 * e, 0, 0.2 * e); }
  }
  respawn() { const b = this.b, s = this.start; Object.assign(b, { x: s.x, z: s.z, vx: 0, vz: 0, vy: 0, air: 0, state: 'move', yaw: s.yaw, face: s.yaw, pitch: 0.05 }); b.y = b.ry = this.town.ground(s.x, s.z); this.P.hp = 100; this.P.alive = true; this.blade.stamina = 100; this.blade.broken = 0; this.stop = this.shake = 0; this.P.since = 99; this.storm.exposure = 0; this.hud.dead(false); this.raid.calm(); this.me.bank.rotation.set(0, 0, 0); for (const k of ['plain', 'bodkin', 'bell']) this.bow.quiver[k] = Math.max(this.bow.quiver[k], { plain: 12, bodkin: 2, bell: 1 }[k]); }
  // touch: a Draw button you hold; drag it to aim; let go to loose. A little help to land on a raider.
  touchAim(dt, b, cam) { if (!this.touchDraw || !this.phone) return; let best = null; const fwd = cam.getWorldDirection(new THREE.Vector3()); for (const m of this.raid.list) { if (!m.alive) continue; m.p.hips.localToWorld(V.set(0, 1.2, 0)); const d = V.clone().sub(cam.position), L = d.length(); if (L > 60) continue; const a = Math.acos(Math.max(-1, Math.min(1, d.dot(fwd) / L))); if (a < 0.1 && (!best || a < best.a)) best = { a, d: d.normalize() }; }
    if (best) { const ty = Math.atan2(-best.d.x, -best.d.z), tp = Math.asin(best.d.y), k = Math.min(1, dt * 2.5); b.yaw += Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw)) * k; b.pitch += (tp - b.pitch) * k * 0.6; } }
}
