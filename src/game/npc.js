// The people in the city today. They have errands of their own, and opinions about you.
import { clamp, damp, angDiff, rng, hash } from '../core/math.js';
import { CELL, K } from '../world/grid.js';
import { Figure } from '../render/figures.js';
import { FRAMES, makeWeapon, stats } from '../data/weapons.js';
import { rollLoot, rollWeapon, itemName } from '../data/items.js';
import { CREWS, RANKS, armsOf, attitude } from '../sim/crews.js';
import { S } from './state.js';
import { sfx } from '../core/audio.js';
const BARK = {
  see: ['There!', 'That’s the one!', 'You. Stop.', 'Over here! They’re here!'], lost: ['Where did they go?', 'Gone. Keep your eyes up.', 'I’m not chasing that.'], hear: ['What was that?', 'Did you hear that?', 'Quiet. Listen.'], ice: ['Ceiling!', 'It’s coming down!', 'Move, move!'],
  wary: ['Keep walking, salvager.', 'This street’s ours till the chimes.', 'I’m not looking for trouble. You?'], owes: ['Good to see you still breathing.', 'I haven’t forgotten.', 'Watch the ceiling by the baths.'], friend: ['If anyone asks, I never saw you.', 'You need anything, you say.'], hurt: ['Agh!', 'I’m hit!', 'All right, all right!'], leave: ['Chimes. I’m done here.', 'Time to go up.'], feud: ['Thieves!', 'You’ve a nerve, coming here!'],
};
export class Npc {
  constructor(run, e, at) {
    this.run = run; this.p = e.p; this.id = e.p.id; this.job = e.job; this.boss = e.boss; this.x = at.x; this.z = at.z; this.y = at.y; this.r = 0.32; this.h = 1.7; this.yaw = Math.random() * 6.28; this.pitch = 0; this.crew = e.p.crew;
    this.hp = this.max = 62 + e.p.rank * 24; this.state = 'work'; this.path = null; this.k = 0; this.think = Math.random() * 0.3; this.spot = 0; this.anger = 0; this.bag = []; this.aimT = 0; this.rel = 0; this.cd = 1; this.sp = 0; this.goal = null; this.finds = 0; this.say = null; this.sayT = 0; this.barkCd = 4 + Math.random() * 8; this.flash = 0; this.aimK = 0; this.vy = 0; this.lastSeen = null; this.target = null; this.wait = 0; this.want = 3 + (this.p.look % 3); this.memoT = 0;
    const gear = S.crews.gear[this.crew], r = rng(this.p.look + S.day); this.gear = { shield: gear.shield && this.p.rank < 2 && r() < 0.6, helmet: gear.helmet && r() < 0.75 };
    this.w = e.p.stolen || makeWeapon(armsOf(e.p), { tier: 1 + (e.p.rank > 1), sight: e.p.rank > 1 ? 'peep' : 'eye' }); this.st = stats(this.w); this.loaded = this.st.mag;
    this.fig = new Figure(this.crew, this.p.look, this.p.rank, this.gear); this.fig.arm(this.w.frame, this.w); run.scene.add(this.fig.g);
    this.att = attitude(S.crews, e.p, S.day); if (Math.random() < 0.5) this.bag = rollLoot('street', 1, r);
  }
  get name() { return this.p.name; }
  get hostile() { return this.anger > 0 || this.att === 'hunting' || this.att === 'hostile'; }
  get active() { return !['down', 'dead', 'buried', 'gone'].includes(this.state); }
  eyeY() { return this.y + (this.state === 'down' ? 0.4 : 1.55); }
  bark(k, force) { if (!force && this.barkCd > 0) return; this.barkCd = 7 + Math.random() * 6; const l = BARK[k]; this.say = l[Math.floor(Math.random() * l.length)]; this.sayT = 2.6; sfx('voice', 0.9, this, 0.8 + (this.p.look % 10) / 12); }
  goTo(i, then) { const g = this.run.grid, from = g.at(this.x, this.z), wary = S.crews.gear[this.crew].wary; const p = g.path(from, i, (c) => (g.stress[c] >= 0.75 ? (wary ? 8 : 1.5) : 0)); this.path = p; this.k = 0; this.then = then; this.stuckT = 0; return !!p; }
  hear(x, z, loud, by) {
    if (!this.active || by === this.id) return; const d = Math.hypot(x - this.x, z - this.z); if (d > 4 + loud * 78) return;
    if (this.state === 'fight' || this.state === 'flee') return;
    if (by === 'you' && this.hostile) { this.lastSeen = { x, z }; if (loud > 0.25 || d < 12) { this.investigate(x, z); this.spot = Math.max(this.spot, 0.35); } }
    else if (loud > 0.5 && this.p.trait !== 'nervous' && this.state === 'work') { this.investigate(x, z); }
    else if (loud > 0.2 && d < 18) { this.yaw = Math.atan2(-(x - this.x), -(z - this.z)); this.wait = Math.max(this.wait, 1.2); }
  }
  investigate(x, z) { const i = this.run.grid.at(x, z); if (i < 0 || this.state === 'leave') return; if (this.goTo(i, () => { this.wait = 2.5; this.state = 'work'; this.goal = null; })) { if (this.state !== 'search') this.bark('hear'); this.state = 'search'; } }
  seesActor(o, far) {
    const dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz); if (d > far) return 0; const a = Math.abs(angDiff(this.yaw, Math.atan2(-dx, -dz))); if (a > 1.05 && d > 2.6) return 0;
    const oy = (o.isPlayer ? o.eye - 0.25 : o.eyeY() - 0.2); if (this.run.smoked(this.x, this.eyeY(), this.z, o.x, oy, o.z)) return 0;
    return this.run.grid.sees(this.x, this.eyeY(), this.z, o.x, oy, o.z) ? 1 - d / far * 0.8 : 0;
  }
  brain(dt) {
    const run = this.run, pl = run.player;
    this.think -= dt; if (this.think > 0) return; this.think = 0.18 + Math.random() * 0.06; const T = 0.2;
    const far = run.phase === 'night' ? 11 : 27 * (1 - pl.crouch * 0.42) * (pl.light ? 1.25 : 1), v = pl.dead ? 0 : this.seesActor(pl, far); this.seesYou = v > 0;
    if (v > 0) { this.lastSeen = { x: pl.x, z: pl.z }; this.seenT = 0; } else this.seenT = (this.seenT || 0) + T;
    if (run.truce && !this.anger) return;
    // Feud: other crew first, if they are closer.
    if (S.crews.feud && this.active && !this.target) for (const o of run.npcs) if (o.crew !== this.crew && o.active && this.seesActor(o, 18)) { this.target = o; this.bark('feud', true); this.state = 'fight'; }
    if (this.target && !this.target.isPlayer && (!this.target.active || Math.hypot(this.target.x - this.x, this.target.z - this.z) > 30)) { this.target = null; if (this.state === 'fight') this.state = 'work'; }
    if (this.hostile && v > 0 && this.state !== 'flee' && this.state !== 'leave') { this.spot = Math.min(1, this.spot + T * (0.5 + v * 2.6)); if (this.spot >= 1 && this.state !== 'fight') this.engage(pl); }
    else if (this.spot > 0) this.spot = Math.max(0, this.spot - T * 0.12);
    if (!this.hostile && v > 0.72 && this.barkCd <= 0) { this.yaw = Math.atan2(-(pl.x - this.x), -(pl.z - this.z)); this.bark(this.att === 'friend' ? 'friend' : this.att === 'owes' ? 'owes' : 'wary'); this.wait = Math.max(this.wait, 1); }
    // Running into someone’s face with a drawn weapon counts as a threat.
    if (this.state === 'fight' && this.target?.isPlayer && (pl.dead || (this.seenT > 7))) { this.target = null; this.state = 'work'; this.goal = null; this.bark('lost'); this.spot = 0.4; }
  }
  engage(t) { this.target = t; this.state = 'fight'; this.path = null; this.aimT = 0; this.bark('see', true); for (const o of this.run.npcs) if (o !== this && o.crew === this.crew && o.active && Math.hypot(o.x - this.x, o.z - this.z) < 17 && t.isPlayer) { o.anger = Math.max(o.anger, 1); o.lastSeen = { x: t.x, z: t.z }; if (o.state === 'work' || o.state === 'search') o.investigate(t.x, t.z); } }
  update(dt) {
    this.barkCd -= dt; this.sayT -= dt; this.flash = Math.max(0, this.flash - dt * 4); this.cd -= dt; if (this.sayT <= 0) this.say = null; this.slow = (this.slow || 0) - dt;
    const g = this.run.grid; let sp = 0, aim = 0;
    if (this.state === 'gone') return;
    if (this.state === 'dead' || this.state === 'down' || this.state === 'buried') {
      if (this.state === 'down') { this.downT += dt; if (this.downT > 48 && !this.settled) { this.settled = true; if (this.p.nerve + Math.random() * 4 > 4) { this.state = 'leave'; this.hp = 20; this.path = null; this.settled = false; } } }
      this.fall(dt); this.fig.g.position.set(this.x, this.y, this.z); this.fig.g.rotation.y = this.yaw; this.fig.pose(dt, { down: 1 }); this.fig.mat.uniforms.uHit.value = this.flash; return;
    }
    this.brain(dt);
    const left = this.run.left(), margin = this.boss === 'cautious' ? 130 : this.boss === 'greedy' ? 45 : 85;
    if (this.run.phase === 'flux' && left < margin + this.p.rank * 6 && !['fight', 'flee', 'leave'].includes(this.state)) { this.state = 'leave'; this.path = null; this.bark('leave'); }
    if (this.wait > 0) this.wait -= dt;
    else if (this.state === 'work') this.work(dt);
    else if (this.state === 'leave' || this.state === 'flee') { if (!this.path) { const e = this.run.liftOf(this.crew); if (this.run.phase === 'night' || !e || !this.goTo(e.i, () => this.leaveCity())) { this.wait = 3; this.state = 'work'; this.job = 'huddle'; } } }
    if (this.state === 'fight') aim = this.fight(dt);
    // Walk the path.
    if (this.path && this.wait <= 0) {
      const run = ['fight', 'flee', 'leave', 'search'].includes(this.state), want = (run ? 4.1 : 2.15) * (this.slow > 0 ? 0.45 : 1) * (this.hp < this.max * 0.4 ? 0.8 : 1), c = this.path[this.k];
      const tx = g.cx(c) + (hash(c, this.p.look) - 0.5) * 0.8, tz = g.cz(c) + (hash(this.p.look, c) - 0.5) * 0.8, dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
      if (d < (this.run.storyCells.has(c) ? 1.9 : 0.75)) { this.k++; if (this.k >= this.path.length) { this.path = null; const f = this.then; this.then = null; f && f(); } }
      else { const ox = this.x, oz = this.z; g.move(this, (dx / d) * want * dt, (dz / d) * want * dt); sp = Math.hypot(this.x - ox, this.z - oz) / dt; if (!(aim > 0.5)) this.turn(Math.atan2(-dx, -dz), dt, 9); this.stuckT = sp < want * 0.25 ? this.stuckT + dt : 0; if (this.stuckT > 0.9) { this.path = null; this.stuckT = 0; this.goal = null; this.wait = 0.4; if (g.blocked[c]) this.then = null; } }
    }
    this.fall(dt); this.sp = damp(this.sp, sp, 12, dt); this.aimK = damp(this.aimK, aim, 10, dt);
    this.stepT = (this.stepT || 0) + this.sp * dt; if (this.stepT > 1.7) { this.stepT = 0; sfx('step', 0.8, this); }
    const vis = Math.hypot(this.x - this.run.cam.position.x, this.z - this.run.cam.position.z) < 62; this.fig.g.visible = vis;
    if (vis) { this.fig.g.position.set(this.x, this.y, this.z); this.fig.g.rotation.y = this.yaw; this.fig.pose(dt, { sp: this.sp, aim: this.aimK, pitch: this.pitch, draw: clamp(this.aimT / 0.8), work: this.working > 0, crouch: this.job === 'huddle' && this.sp < 0.2 ? 0.8 : 0 }); this.fig.mat.uniforms.uHit.value = this.flash; }
  }
  turn(a, dt, r) { this.yaw += angDiff(this.yaw, a) * Math.min(1, dt * r); }
  fall(dt) { const g = this.run.grid, gr = g.ground(this.x, this.z, this.y + 0.1); this.vy -= 17 * dt; this.y += this.vy * dt; if (this.y <= gr) { this.y = Math.max(gr, this.y); if (gr - this.y < 0.8) this.y = gr; this.vy = 0; } else if (this.y - gr < 0.4) { this.y = gr; this.vy = 0; } }
  work(dt) {
    if (this.working > 0) { this.working -= dt; if (this.working <= 0) { const o = this.goal; if (o && !o.empty) { const items = this.run.openLoot(o); o.items = []; o.empty = true; this.run.onTaken(o, this); this.bag.push(...items); this.p.record += 0.4; } this.goal = null; this.finds++; } return; }
    if (this.path) return;
    const run = this.run, g = run.grid;
    if (this.job === 'lift') { const e = run.liftOf(this.crew); if (!e) { this.job = 'loot'; return; } const opts = [0, 1, 2, 3].map((d) => g.step(e.i, d)).filter((c) => c >= 0); const t = opts[Math.floor(Math.random() * opts.length)] ?? e.i; if (g.at(this.x, this.z) === t) { this.wait = 4 + Math.random() * 5; this.yaw = Math.atan2(-(g.cx(t) - e.x), -(g.cz(t) - e.z)) + (Math.random() - 0.5); } else this.goTo(t, () => { this.wait = 4; }); if (!this.path) this.wait = 2; return; }
    if (this.job === 'huddle') { this.wait = 2; const b = run.nearestFire(this); if (b && Math.hypot(b.x - this.x, b.z - this.z) > 3.4) this.goTo(g.at(b.x, b.z), () => {}); return; }
    if (this.job === 'hunt') { // they know roughly where you go
      const pl = run.player, a = Math.random() * 6.28, q = 6 + Math.random() * 16, i = g.at(pl.x + Math.cos(a) * q, pl.z + Math.sin(a) * q); if (i >= 0 && g.passable(i) && !g.bld[i] && this.goTo(i, () => { this.wait = 1.5 + Math.random() * 2; })) return; this.wait = 0.6; return; }
    if (this.finds >= this.want) { this.state = 'leave'; return; }
    const open = run.spots.filter((o) => !o.empty && o.layer !== K.HEARTH && !o.tag && !run.npcs.some((n) => n !== this && n.goal === o)); if (!open.length) { this.state = 'leave'; return; }
    const o = open[Math.floor(Math.random() * open.length)]; if (this.goTo(o.i, () => { this.working = 3.5 + Math.random() * 2; this.yaw = Math.atan2(-(o.x - this.x), -(o.z - this.z)); })) this.goal = o; else this.wait = 1;
  }
  fight(dt) {
    const t = this.target, run = this.run, g = run.grid; if (!t) { this.state = 'work'; return 0; } const dx = t.x - this.x, dz = t.z - this.z, d = Math.hypot(dx, dz), ty = t.isPlayer ? t.eye - 0.35 : t.y + 1.15;
    const see = t.isPlayer ? this.seesYou : g.sees(this.x, this.eyeY(), this.z, t.x, ty, t.z);
    if (this.hp < this.max * (this.p.trait === 'nervous' ? 0.6 : 0.28) && this.p.nerve < 5 && !this.fled) { this.fled = true; this.state = 'flee'; this.path = null; this.bark('hurt', true); return 0; }
    if (this.rel > 0) { this.rel -= dt; if (this.rel <= 0) this.loaded = this.st.mag; }
    if (see) this.turn(Math.atan2(-dx, -dz), dt, 8);
    this.pitch = Math.atan2(ty - this.eyeY(), d);
    if (see && this.rel <= 0 && this.loaded > 0 && this.cd <= 0) { this.aimT += dt; const need = 0.95 - this.p.rank * 0.13 + (this.st.draw || 0) * 0.4 + d * 0.012; if (this.aimT > need) { this.aimT = 0; this.shoot(t, d, ty); } } else if (!see) this.aimT = Math.max(0, this.aimT - dt);
    if (d < 1.7 && this.cd <= 0) { this.cd = 1.1; this.fig.recoil = 1.4; run.hurt(t, 14 + this.p.rank * 3, { by: this, type: 'melee', crew: this.crew }); }
    this.moveT = (this.moveT || 0) - dt;
    if (this.moveT <= 0 && !this.path) {
      this.moveT = 1.6 + Math.random() * 1.6; const here = g.at(this.x, this.z), range = this.st.zoom > 1.5 ? 19 : this.w.frame === 'scatter' ? 7 : 13;
      if (!see) { const ls = t.isPlayer ? this.lastSeen : t; if (ls) { const i = g.at(ls.x, ls.z); if (i >= 0 && i !== here) this.goTo(i); } }
      else if (d > range + 5) this.goTo(g.at(t.x, t.z)) && (this.path = this.path.slice(0, 3));
      else { const opts = []; for (let a = 0; a < 4; a++) { const c = g.step(here, a); if (c < 0) continue; const x = g.cx(c), z = g.cz(c), q = Math.hypot(t.x - x, t.z - z); if (q < 3.5 || g.stress[c] > 0.9) continue; const cov = !g.sees(x, this.y + 1.5, z, t.x, ty, t.z); opts.push([c, (cov ? (this.rel > 0 ? 4 : 0.6) : 1) * (Math.abs(q - range) < 6 ? 1.5 : 0.7)]); } if (opts.length) { const c = rng(Math.random() * 1e9).weighted(opts); this.path = [c]; this.k = 0; this.stuckT = 0; this.then = null; } }
    }
    return see || this.seenT < 2 ? 1 : 0.3;
  }
  shoot(t, d, ty) {
    const F = FRAMES[this.w.frame], st = this.st; this.loaded--; if (this.loaded <= 0) this.rel = st.reload * 1.25; this.cd = Math.max(0.45, st.rate || 0.5); this.fig.recoil = 1;
    const o = { x: this.x - Math.sin(this.yaw) * 0.5, y: this.eyeY() - 0.15, z: this.z - Math.cos(this.yaw) * 0.5 }, tv = t.isPlayer ? [t.vx, t.vz] : [0, 0], fl = d / st.speed, lead = 0.55 + this.p.rank * 0.12;
    const ax = t.x + tv[0] * fl * lead - o.x, az = t.z + tv[1] * fl * lead - o.z, ay = ty + 0.5 * F.grav * fl * fl - o.y, L = Math.hypot(ax, ay, az), e = (0.052 - this.p.rank * 0.009) * (1 + (t.sp || 0) * 0.09) * (this.run.phase === 'night' ? 1.6 : 1), R = () => (Math.random() + Math.random() - 1) * e;
    this.run.fire(this, { w: this.w, st, F, payload: 'plain', power: 1, from: o, dir: { x: ax / L + R(), y: ay / L + R() * 0.7, z: az / L + R() } });
  }
  leaveCity() { this.state = 'gone'; this.home = true; this.run.scene.remove(this.fig.g); }
  dispose() { this.run.scene.remove(this.fig.g); this.fig.dispose(); }
}
