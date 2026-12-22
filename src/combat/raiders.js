// Raiders: scavenger crews holding the squares. Each sees in a cone and hears what's loud, and moves through
// unaware → suspicious (looks, comes to see) → alerted (shouts to its crew, fights) → searching (goes where it last saw you).
// In a fight a raider is always carrying out some bit of footwork (PLANS) at the distance the crew's director gives it, until it is
// given a turn to attack; then it picks a move from moves.js that suits the range, how you've been defending, and who it is (foes.js).
import * as THREE from 'three/webgpu';
import { Person } from '../../engine/figure.js';
import { Gait } from '../../engine/gait.js';
import { Mover } from '../core/mover.js';
import { BowRig } from './bow.js';
import { segSeg, TYPES } from './arrows.js';
import { WEAPONS, TIP, Trails } from './weapons.js';
import { MOVES, STANCE, mix, sample, strike, holdSpear, holdShield } from './moves.js';
import { Foes, TEMPER, TRAITS, line } from './foes.js';
import { Director } from './director.js';
import * as SND from './sound.js';
const V = new THREE.Vector3(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const weigh = (w) => { let s = 0; for (const k in w) s += Math.max(0, w[k]); let r = Math.random() * s; for (const k in w) { r -= Math.max(0, w[k]); if (r <= 0) return k; } return Object.keys(w)[0]; };
// ring: how near they like to stand, in the inner ring and the outer; pace: walking round you, closing, running
export const ROLES = {
  archer: { hp: 90,  armor: 0,    row: 4, sight: 42, poise: 28, range: [11, 26], pace: [2.0, 3.8, 5.6], dodge: 0.35 },
  brute:  { hp: 170, armor: 0.5,  row: 5, sight: 34, poise: 95, weapon: 'club', ring: [3.4, 6.5], pace: [1.5, 3.0, 5.2], dodge: 0, plans: { circle: 1, hold: 1.3, close: 1.2, sidestep: 0.15, backstep: 0.15, feint: 0.35 } },
  shield: { hp: 125, armor: 0.25, row: 6, sight: 34, poise: 70, weapon: 'sword', ring: [2.7, 5.5], pace: [1.6, 3.0, 5.0], dodge: 0, plans: { advance: 2, circle: 1, hold: 0.7, backstep: 0.5, feint: 0.3 } },
  spear:  { hp: 120, armor: 0.15, row: 7, sight: 34, poise: 45, weapon: 'spear', ring: [3.7, 6.5], pace: [1.9, 3.6, 5.6], dodge: 0.3, plans: { circle: 1.3, backstep: 0.9, sidestep: 1, feint: 0.9, hold: 0.5, close: 0.4 } },
  runner: { hp: 84,  armor: 0,    row: 3, sight: 36, poise: 24, weapon: 'knife', ring: [4.4, 8], pace: [2.6, 4.8, 6.6], dodge: 0.7, plans: { weave: 1.7, circle: 1.2, dart: 1.5, sidestep: 1, flank: 1.4, roll: 0.5, hold: 0.25 } },
};
// what each can do on its turn: [weight, nearest, furthest it's begun from, what may follow]
const KIT = {
  brute:  { swipe: [1.3, 0, 2.7, 'swipeBack'], slam: [0.9, 0, 3.4], charge: [1.1, 4.2, 10] },
  shield: { bash: [1.1, 0, 2.6, 'cut'], cut: [1.2, 0, 2.7, 'cutBack'] },
  spear:  { thrust: [1.5, 1.9, 3.7, 'thrust'], sweep: [0.7, 0, 2.7], impale: [0.9, 3.2, 6.4] },
  runner: { slash: [1.5, 0, 2.5, 'slashBack'], pounce: [0.9, 2.8, 6] },
  archer: { shove: [1, 0, 1.9] },
};
class Raider {
  constructor(R, foe, x, z, home, crew, captain) {
    const town = R.town, role = foe.role, P = ROLES[role]; Object.assign(this, { R, role, P, foe, home, crew, captain, alive: true }); this.T = TEMPER[foe.temper]; const big = foe.name ? 1.3 + 0.12 * Math.min(3, foe.beatYou) : 1; this.max = this.hp = P.hp * big; this.poiseMax = this.poise = P.poise * (foe.name ? 1.25 : 1) * (this.has('glassjaw') ? 0.5 : 1);
    this.p = new Person(R.parts, R.mat, P.row); this.p.g.scale.multiplyScalar((role === 'brute' ? 1.07 : role === 'runner' ? 0.96 : 1) * (foe.name ? 1.03 : 1)); R.scene.add(this.p.g); this.gait = new Gait(this.p);
    this.b = { x, z, y: town.ground(x, z), r: 0.32, face: Math.random() * 6.28 }; this.mv = new Mover(town, this.b);
    Object.assign(this, { state: 'idle', aware: 0, t: 0, think: Math.random() * 0.2, seen: null, lost: 0, goal: null, cool: rnd(0.6, 1.8), act: null, stuck: 0, detour: 0, detDir: 0, lastPos: [x, z], flinch: 0, look: this.b.face, dead: 0, stun: 0, plan: null, askT: 0, push: 0, ring: 0, fear: 0, rage: 0, fleeing: 0, evade: rnd(0, 1.5), cw: 0, guardW: 0, side: Math.random() < 0.5 ? 1 : -1, stepD: 0, hands: [], shots: 0, lastMove: null, burst: null, barkT: 0 });
    this.stance = role === 'archer' ? STANCE.guard : STANCE[P.weapon]; this.pose = this.stance; const hold = (m, len, flat) => { this.hands.push({ m, len, flat }); return m; };
    if (role === 'archer') { this.rig = new BowRig(this.p, R.parts, R.mat, R.scene); this.aimDir = new THREE.Vector3(0, 0, -1); }
    else { this.weapon = hold(WEAPONS[P.weapon](), 0.4); if (role === 'spear') this.p.hips.add(this.weapon); else { this.p.fR.add(this.weapon); this.weapon.position.set(0, -0.32, -0.02); } if (role === 'shield') this.p.hips.add(this.shield = hold(WEAPONS.shield(), 0.3, true)); }
    if (foe.name) { const q = WEAPONS.pennant(); q.position.set(0.05, 1.05, 0.2); q.rotation.set(0.12, 0, -0.1); this.p.hips.add(q); } if (this.has('hardhead')) this.p.head.add(WEAPONS.helm());
  }
  get pos() { return this.b; } has(t) { return this.foe.traits.includes(t); }
  at() { const L = this.R.listener; return SND.place(L.x, L.z, L.yaw, this.b.x, this.b.z); }
  say(kind, gain = 0.8) { SND.voice(kind, this.at(), this.role === 'brute' ? 1 : this.foe.voice, gain); }
  bark(when, always = false) { if (!always && this.barkT > 0) return; const s = line(this.foe, when); if (!s) return; this.barkT = 6; this.R.events.push({ kind: 'bark', raider: this, text: s }); }
  learn(t) { if (this.R.foes.learn(this.foe, t) && this.foe.name) { this.R.events.push({ kind: 'learn', raider: this, trait: TRAITS[t] }); } }
  // ---- being hit ----
  hitTest(p0, p1) {
    const p = this.p, H = p.hips, head = p.head.localToWorld(V.set(0, 0.19, 0.01)).toArray(), parts = [['head', head, head, 0.14], ['body', H.localToWorld(V.set(0, 0.95, 0)).toArray(), H.localToWorld(V.set(0, 1.38, 0)).toArray(), 0.22], ['legs', H.localToWorld(V.set(0, 0.12, 0)).toArray(), H.localToWorld(V.set(0, 0.86, 0)).toArray(), 0.17]];
    let best = null; for (const [part, a, b, r] of parts) { const [d, s] = segSeg(p0, p1, a, b); if (d < r && (!best || s < best.s)) best = { part, s }; }
    if (this.shield && this.stun <= 0) { const c = this.shield.getWorldPosition(V).toArray(), [d, s] = segSeg(p0, p1, c, c); if (d < 0.4 && this.covers([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]) && (!best || s < best.s + 0.4)) best = { part: 'shield', s }; } return best;
  }
  covers(dir) { const f = this.shield.localToWorld(new THREE.Vector3(0, 0, -1)).sub(this.shield.getWorldPosition(new THREE.Vector3())), l = Math.hypot(...dir) || 1; return -(f.x * dir[0] + f.y * dir[1] + f.z * dir[2]) / l > 0.3; }
  attach(m, part) { const host = part === 'shield' ? this.shield : part === 'head' ? this.p.head : part === 'legs' ? this.p.lL : this.p.hips; host.attach(m); return host; }
  onHit(a, part, q, dir) {
    const ty = TYPES[a.type], at = this.at(), mine = a.owner === 'player';
    if (part === 'shield') { SND.play('hitShield', at, { k: 0, gain: 0.9 }); this.gait.lean.kick(0.8); if (ty.armor < 1) { this.R.events.push({ kind: 'block', raider: this }); this.poise -= a.dmg * 0.12; if (mine) { this.aware = 1; this.alertTo(this.R.player, true); } return; } part = 'body'; a.dmg *= 0.6; } // a bodkin comes through the shield
    let mult = part === 'head' ? 2.6 : part === 'legs' ? 0.7 : 1; if (part === 'head' && this.has('hardhead')) { mult = 0.9; SND.play('block', at, { gain: 0.5, rate: 1.4 }); this.learn('hardhead'); }
    const dmg = a.dmg * mult * (part === 'head' ? 1 : 1 - this.P.armor * (1 - ty.armor)); SND.play(part === 'head' ? 'hitHead' : 'hitFlesh', at, { k: 0.5 }); const calm = this.state !== 'combat';
    this.harm(dmg, dir, { how: part === 'head' ? 'head' : 'arrow', poise: dmg * (part === 'head' ? 1.2 : 0.55), head: part === 'head' }); if (part === 'legs' && this.alive && this.has('badknee')) { this.learn('badknee'); this.stagger(1.5, dir); }
    if (mine && this.alive) { this.aware = 1; this.alertTo(this.R.player, !calm || part !== 'head'); }
  }
  harm(dmg, dir, { how = 'blade', poise = 20, head = false } = {}) {
    if (!this.alive) return; if (this.has('thickhide') && !head) { dmg *= 0.72; this.learn('thickhide'); } if (this.has('glassjaw') && poise > 10) this.learn('glassjaw'); this.hp -= dmg; this.flinch = 1; this.gait.lean.kick(-2.2 * Math.sign(dir[0] * Math.sin(this.b.face) + dir[2] * Math.cos(this.b.face)) || -2); this.gait.bank.kick((Math.random() - 0.5) * 3); this.R.foes.note(this.foe, 'hurt', how);
    this.R.events.push({ kind: 'hit', head, kill: this.hp <= 0, raider: this, how }); if (this.hp <= 0) return this.die(dir); if (!head || Math.random() < 0.5) this.say('hurt', 0.7); if (this.hp < this.max * 0.35 && !this.shaken) { this.shaken = true; this.scare(28); }
    this.poise -= poise * (this.act && this.act.m.kind === 'heavy' ? 0.45 : 1) * (this.t < (this.firm || 0) ? 0.3 : 1); if (this.poise <= 0) this.stagger(1.2, dir); }
  stagger(t, dir, push = 2.4) { if (!this.alive) return; this.firm = this.t + t + 2.5; this.cool = Math.min(this.cool, t + 0.2); // back on his feet he's ready for you: no knocking him down over and over
    this.stun = Math.max(this.stun, t); this.poise = this.poiseMax; this.act = null; this.plan = null; this.burst = null; if (this.rig) this.rig.draw = 0; this.crew.dir.done(this); this.crew.dir.doneBow(this); if (dir) { const l = Math.hypot(dir[0], dir[2]) || 1; this.b.vx = dir[0] / l * push; this.b.vz = dir[2] / l * push; } this.R.events.push({ kind: 'stagger', raider: this }); }
  die(dir) { this.alive = false; this.state = 'dead'; this.dead = 0; this.fall = Math.atan2(dir[0], dir[2]); this.act = null; this.crew.dir.done(this); this.crew.dir.doneBow(this); const at = this.at(); this.say(this.quiet ? 'breath' : 'die', 0.85); SND.play('fall', at, { gain: 0.8, delay: 0.32 }); this.R.foes.note(this.foe, 'died'); if (this.foe.name) this.R.events.push({ kind: 'fallen', raider: this });
    if (!this.quiet) for (const o of this.crew.list) if (o.alive && o.state === 'combat') { if (o.has('hothead')) { o.rage = 9; o.learn('hothead'); o.say('roar'); o.bark('mourn', true); } else o.scare(this.captain ? 42 : 20); } this.drop(dir); }
  scare(n) { if (this.has('ironnerve')) { if (this.fear > 30) this.learn('ironnerve'); this.fear = Math.min(this.fear + n, 35); return; } this.fear += n; const alone = this.crew.list.filter((m) => m.alive).length === 1; if (this.fear > this.T.nerve * (alone ? 0.8 : 1) * (this.captain ? 1.25 : 1) && !this.fleeing && this.rage <= 0 && this.state === 'combat') { this.fleeing = rnd(8, 13); this.act = null; this.plan = null; this.say('flee'); this.bark('flee', true); this.crew.dir.done(this); this.crew.dir.doneBow(this); } }
  command(o) { this.gesture = { k: 'point', t: 1.1 }; this.say('order', 0.95); this.bark(o, true); if (this.has('drillmaster')) this.learn('drillmaster'); this.R.events.push({ kind: 'order', raider: this, order: o }); }
  // what was in the hands falls out of them; a bow slung on the back stays there
  drop(dir) {
    const R = this.R, k = [dir[0], dir[2]], l = Math.hypot(...k) || 1; k[0] /= l; k[1] /= l; const fling = (m, len, up, flat) => { R.scene.attach(m); R.dropped.push({ m, len, flat, v: [k[0] * (0.8 + Math.random()), up, k[1] * (0.8 + Math.random())], w: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3), rest: false, host: this }); };
    for (const h of this.hands) fling(h.m, h.len, 1.2 + Math.random() * 0.5, h.flat);
    if (this.rig) { const g = this.rig; g.arrow.visible = false; g.bow.updateMatrixWorld(true); if (g.aim > 0.3) { g.draw = 0; const t1 = g.bow.localToWorld(new THREE.Vector3(0, 0.735, 0.122)), t2 = g.bow.localToWorld(new THREE.Vector3(0, -0.735, 0.122)), mid = t1.clone().add(t2).multiplyScalar(0.5); g.seg(g.s1, t1, mid); g.seg(g.s2, t2, mid); } for (const s of [g.s1, g.s2]) g.bow.attach(s); if (g.aim > 0.3) fling(g.bow, 0.6, 1.0); else this.p.hips.attach(g.bow); }
  }
  // ---- senses ----
  sees(pl) { const b = this.b, dx = pl.x - b.x, dz = pl.z - b.z, d = Math.hypot(dx, dz); const town = this.R.town, inside = town.zonesAt(pl.x, pl.z, 0).length > 0, range = this.P.sight * (pl.crouch > 0.5 ? 0.55 : 1) * (inside ? 0.55 : 1) * (pl.state === 'climb' ? 1.2 : 1) * (this.state === 'combat' ? 1.4 : 1) * (this.R.vis ?? 1); // the storm shortens every look
    if (d > range) return 0; const ang = Math.abs(wrap(Math.atan2(-dx, -dz) - this.look)); if (ang > (this.state === 'combat' || this.state === 'search' ? 1.9 : 1.05) && d > (this.state === 'combat' ? 6 : pl.crouch > 0.5 ? 1.2 : 2.2)) return 0;
    return this.clearTo(b.x, b.y + 1.6, b.z, pl, 0.3) ? 1 - d / range : 0; }
  clearTo(x, y, z, pl, r = 0.2) { const ty = pl.y + (pl.crouch > 0.5 ? 0.9 : 1.3), dx = pl.x - x, dz = pl.z - z, L = Math.hypot(dx, ty - y, dz); return L < 0.6 || !this.R.town.ray(x, y, z, dx / L, (ty - y) / L, dz / L, L - 0.4, r); }
  alertTo(pl, shout) { this.seen = { x: pl.x, y: pl.y, z: pl.z, t: 0 }; if (this.state !== 'combat') { this.state = 'combat'; this.t = 0; this.cool = Math.max(this.cool, rnd(0.8, 1.6)); this.plan = null; if (this.captain && !this.met) { this.met = true; this.R.foes.note(this.foe, 'met'); this.bark('alert', true); } if (shout) { this.say('alert', 0.9); if (!this.captain) this.bark('alert'); this.R.events.push({ kind: 'alert', raider: this }); for (const o of this.R.list) if (o !== this && o.alive && o.state !== 'combat' && Math.hypot(o.b.x - this.b.x, o.b.z - this.b.z) < 30) { o.aware = 1; o.alertTo(pl, false); } } } }
  hear(n) { if (!this.alive) return; const d = Math.hypot(n.x - this.b.x, n.z - this.b.z); if (n.bell && d < 14 && this.has('bellshy') && this.stun <= 0) { this.learn('bellshy'); this.stagger(1.8, null); this.scare(12); } if (this.state === 'combat') return; if (d > n.r * (this.R.ear ?? 1)) return; this.aware = Math.max(this.aware, n.src === 'player' ? 0.75 : 0.55); this.state = 'suspicious'; this.goal = { x: n.x, z: n.z }; this.t = 0; this.investigate = n.bell ? 'bell' : 'noise'; }
  // ---- a turn to attack ----
  pick(d, pl) { const K = KIT[this.role], w = {}, y = this.crew.dir.you; for (const k in K) { const [w0, a, z] = K[k], m = MOVES[k], heavy = m.kind === 'heavy'; let q = w0 * (this.lastMove === k ? 0.35 : 1); if (d < a - 0.3) q = 0; else if (d > z) q *= z > 3.5 ? 0.6 / (1 + d - z) : 0.45; if (heavy) q *= 1 + 0.35 * (y.block + y.parry); if (m.arc > 1.2) q *= 1 + 0.3 * y.roll; if (this.rage > 0 && heavy) q *= 1.6; w[k] = q; } return weigh(w); }
  begin(name, chain = 0) { const m = MOVES[name], y = this.crew.dir.you, late = Math.random() < 0.2 + 0.08 * y.parry; // now and then the blow hangs a moment longer than you expect
    this.act = { name, m, t: 0, slow: (late ? rnd(1.25, 1.55) : rnd(0.92, 1.1)) * (this.has('slowguard') ? 1.12 : 1) * (this.R.seesMe(this) ? 1 : 1.3), from: this.pose, hit: false, chain, feint: false, phase: 'wind' }; this.lastMove = name; this.R.events.push({ kind: 'tell', raider: this, heavy: m.kind === 'heavy' }); if (m.kind === 'heavy') this.say(name === 'charge' ? 'roar' : 'heavy', 0.95); else if (Math.random() < 0.55) this.say('effort', 0.6); }
  // the blow itself, frame by frame. returns the ground speed and heading it wants
  attack(dt, pl, d, ang) { const A = this.act, m = A.m, b = this.b, prev = A.phase; A.t += dt; const s = sample(m, A.t, this.stance, A.slow, A.from); A.phase = s.phase; this.pose = s.pose; let mvx = 0, mvz = 0, top = 0;
    if (s.phase === 'wind') { if (A.feint && s.k > 0.62) { this.act = null; this.plan = { k: 'backstep', t: 0.3 }; this.cool = rnd(0.2, 0.7); this.crew.dir.done(this, 0.35); return null; } A.dir = Math.atan2(-Math.sin(b.face), -Math.cos(b.face)); if (d > m.reach * 0.8 && s.k > 0.35 && !m.run) { mvx = pl.x - b.x; mvz = pl.z - b.z; top = 1.6; } }
    else if (s.phase === 'act') { if (prev === 'wind') { const at = this.at(); SND.play(m.sw, at, { k: m.kind === 'heavy' ? 1 : 0.2, gain: 1 }); if (m.leap) { b.vy = m.leap; b.air = 1; b.y += 0.03; } if (m.run) SND.play('stepSand', at, { gain: 1 }); }
      const sp = m.run ? m.run : Math.min(m.lunge, Math.max(0.1, d - 1.0)) / (m.act * (m.leap ? 1.25 : 1)); mvx = Math.sin(A.dir); mvz = Math.cos(A.dir); top = sp; if (!m.run || s.k < 0.9) { b.vx = mvx * sp; b.vz = mvz * sp; }
      if (m.run) { const want = Math.atan2(pl.x - b.x, pl.z - b.z); if (d > 2) A.dir += cl(wrap(want - A.dir), -0.9 * dt, 0.9 * dt); A.ran = (A.ran || 0) + dt; if (A.ran > 0.25 && A.px != null && Math.hypot(b.x - A.px, b.z - A.pz) < sp * dt * 0.35 && dt > 0.004) { SND.play('slam', this.at(), { gain: 0.9 }); this.R.events.push({ kind: 'shake', x: b.x, z: b.z, k: 0.6 }); this.stagger(1.8, null); return null; } A.px = b.x; A.pz = b.z; } // ran himself into a wall
      this.R.trails.add(this, this.weapon || this.p.fR, TIP[this.P.weapon] || 0.35);
      if (!A.hit) { const off = Math.abs(wrap(Math.atan2(pl.x - b.x, pl.z - b.z) - A.dir)); if (d < m.reach && off < m.arc && Math.abs(pl.y - b.y) < 1.4 && pl.alive && (m.run || s.k > 0.3)) { A.hit = true; const r = this.R.strike(this, m, [Math.sin(A.dir), Math.cos(A.dir)]); if (r === 'parry') { this.stagger(this.has('slowguard') ? 2.1 : 1.6, [-Math.sin(A.dir), 0, -Math.cos(A.dir)], 3); this.scare(8); if (this.has('slowguard')) this.learn('slowguard'); return null; } if (r === 'block') { this.gait.lean.kick(0.7); A.t += 0; } if (m.run) A.t = m.wind * A.slow + m.act; }
        // big swings don't care whose side you're on
        if (m.kind === 'heavy' && (m.slam || m.run)) for (const o of this.crew.list) if (o !== this && o.alive && o.stun <= 0 && Math.hypot(o.b.x - b.x, o.b.z - b.z) < (m.run ? 1.0 : 1.7) && Math.abs(wrap(Math.atan2(o.b.x - b.x, o.b.z - b.z) - A.dir)) < 0.8) { SND.play('batter', o.at(), { k: 1 }); o.stagger(1.3, [Math.sin(A.dir), 0, Math.cos(A.dir)], 4); } } }
    else { if (prev === 'act') { if (m.slam) { SND.play('slam', this.at(), { gain: 1 }); this.R.events.push({ kind: 'shake', x: b.x, z: b.z, k: 0.8, dust: [b.x + Math.sin(A.dir) * 1.5, b.z + Math.cos(A.dir) * 1.5] }); }
        // carry on into the next blow?
        const nx = KIT[this.role][A.name] ? KIT[this.role][A.name][3] : A.name === 'swipeBack' && this.rage > 0 ? 'slam' : A.name === 'slashBack' ? 'slash' : null, more = (this.has('relentless') ? 0.85 : 0.58) - A.chain * 0.22; if (nx && d < MOVES[nx].reach + 1.1 && Math.random() < more) { if (this.has('relentless') && A.chain > 0) this.learn('relentless'); this.begin(nx, A.chain + 1); return { mvx: 0, mvz: 0, top: 0, turn: 5 }; } }
      if (s.phase === 'done') { this.act = null; this.crew.dir.done(this, this.rage > 0 ? 0.4 : 1); this.cool = rnd(1.1, 3) / (this.T.eager * (this.rage > 0 ? 1.8 : 1)); this.plan = weigh({ back: this.role === 'runner' || this.role === 'spear' ? 3 : 0.8, circle: 1, none: 1 }) === 'back' ? { k: 'backstep', t: 0.34 } : null; this.askT = 0; return null; } }
    return { mvx, mvz, top, face: s.phase === 'wind' && (s.k < 0.8 || m.kind === 'light') ? ang : A.dir != null ? A.dir + Math.PI : null, turn: s.phase === 'wind' ? 5 : 2 }; }
  // ---- footwork between turns ----
  choose(d) { const w = { ...this.P.plans }, T = this.T, D = this.crew.dir; for (const k of ['feint', 'dart', 'sidestep', 'flank', 'weave']) if (w[k]) w[k] *= 0.5 + T.tricks; if (w.close) w.close *= T.eager; if (w.backstep && d > 5) w.backstep = 0; if (w.hold) w.hold *= this.ring ? 1.8 : 1; if (this.ring) { w.feint = 0; w.dart = 0; w.advance = (w.advance || 0) * 0.4; } if (this.plan0 && w[this.plan0]) w[this.plan0] *= 0.3; if (Math.abs(this.push) > 0.5) w.circle = (w.circle || 0) + 2; if (D.order === 'hold') { w.hold = 3; w.close = 0; }
    const k = weigh(w), q = { k, t: rnd(0.8, 2.2), s: Math.abs(this.push) > 0.15 ? Math.sign(this.push) : Math.random() < 0.5 ? -1 : 1, sp: rnd(0.85, 1.25) }; if (k === 'backstep') q.t = 0.32; if (k === 'sidestep') q.t = 0.3; if (k === 'dart') q.t = 1.3; if (k === 'flank') q.t = rnd(2.5, 4.5); if (k === 'hold') { q.t = rnd(0.7, 1.7); if (Math.random() < 0.3 * T.tricks + 0.1 && d < 14) { this.gesture = { k: 'beat', t: q.t }; this.say('taunt', 0.7); this.bark('taunt'); } } if (k === 'roll') q.t = 0.1; this.plan0 = k; this.R.count[k] = (this.R.count[k] || 0) + 1; return q; }
  footwork(dt, d, ux, uz) { // ux,uz: toward you. returns [x, z, speed, run?]
    const [wk, jg, rn] = this.P.pace, near = this.P.ring[this.ring] * this.T.space * (this.crew.dir.order === 'hold' ? 1.5 : 1), tx = uz, tz = -ux; // the tangent
    if (d > near + 7) { const a = this.role === 'runner' ? Math.sin(this.t * 3.1) * 0.75 : this.side * 0.28; return [ux + tx * a, uz + tz * a, rn, true]; }
    if (!this.plan || (this.plan.t -= dt) <= 0) this.plan = this.choose(d); const q = this.plan, s = -q.s, err = cl((d - near) * 0.7, -1, 1.2), sp = q.sp || 1;
    switch (q.k) {
      case 'circle': return [tx * s + ux * err, tz * s + uz * err, Math.max(wk, Math.abs(err) * jg) * sp];
      case 'close': case 'advance': return d > near * 0.75 ? [ux + tx * s * 0.35, uz + tz * s * 0.35, wk * 1.15 * sp] : [tx * s, tz * s, wk * 0.7];
      case 'weave': { const w = Math.sign(Math.sin(this.t * 4.2 * sp)); return [tx * w + ux * err * 0.8, tz * w + uz * err * 0.8, jg * sp]; }
      case 'dart': return q.t > 0.75 ? [ux + tx * s * 0.4, uz + tz * s * 0.4, d > 2.3 ? rn : 0.5] : [-ux + tx * s * 0.8, -uz + tz * s * 0.8, jg];
      case 'flank': { const to = wrap(this.R.behind - this.bear), s = to > 0 ? -1 : 1; if (Math.abs(to) < 0.4) this.plan.t = 0; return [tx * s + ux * cl((d - near * 1.35) * 0.6, -1, 0.7), tz * s + uz * cl((d - near * 1.35) * 0.6, -1, 0.7), jg * 1.1, this.role === 'runner']; }
      case 'backstep': return [-ux, -uz, 4.6, false, true];
      case 'sidestep': return [tx * s, tz * s, 4.8, false, true];
      case 'roll': this.dodge = [tx * s + ux * 0.4, tz * s + uz * 0.4]; this.plan = { k: 'circle', t: 1, s: q.s }; return [tx * s, tz * s, jg];
      case 'feint': { this.plan = { k: 'circle', t: rnd(0.6, 1.4), s: q.s }; if (d < 4.5) { this.begin(this.pick(Math.min(d, 2.5), this.R.player)); this.act.feint = true; } return [0, 0, 0]; }
      default: return Math.abs(err) > 0.7 ? [ux * err, uz * err, wk] : [0, 0, 0]; } }
  // an archer's fight: find a place with a view of you, preferably with something to duck behind, shoot from it, then move
  spot(pl) { const R = this.R, T = R.town, b = this.b, [lo, hi] = this.P.range; let best = null; for (let i = 0; i < 9; i++) { const a = Math.atan2(b.x - pl.x, b.z - pl.z) + rnd(-1.3, 1.3), r = rnd(lo, hi), x = pl.x + Math.sin(a) * r, z = pl.z + Math.cos(a) * r, y = T.ground(x, z); if (T.blockedAt(x, z, y, 0.45) || T.zonesAt(x, z, 0.4).length || Math.abs(y - b.y) > 4) continue; if (!this.clearTo(x, y + 1.5, z, pl)) continue; const low = !this.clearTo(x, y + 0.75, z, pl), walk = Math.hypot(x - b.x, z - b.z); let sc = (low ? 5 : 0) - Math.abs(walk - 7) * 0.35 - Math.abs(r - 17) * 0.1 + Math.random() * 2; for (const o of this.crew.list) if (o !== this && o.alive && Math.hypot(o.b.x - x, o.b.z - z) < 4) sc -= 3; if (!best || sc > best.sc) best = { x, z, low, sc, t: 0 }; } return best; }
  crossed(pl) { const b = this.b, dx = pl.x - b.x, dz = pl.z - b.z, L2 = dx * dx + dz * dz; for (const o of this.R.list) if (o !== this && o.alive) { const k = ((o.b.x - b.x) * dx + (o.b.z - b.z) * dz) / L2; if (k > 0.04 && k < 0.97 && Math.hypot(b.x + dx * k - o.b.x, b.z + dz * k - o.b.z) < 0.75) return true; } return false; } // a friend in the way
  archery(dt, pl, d, ux, uz) { const b = this.b, D = this.crew.dir, rig = this.rig, [wk, jg, rn] = this.P.pace, tx = uz, tz = -ux; b.wantC = false;
    if (this.sh) { const S = this.sh; S.t += dt; rig.aim = Math.min(1, rig.aim + dt * 5); rig.draw = Math.min(1, S.t / S.draw); if (S.t < dt * 1.5) SND.play('creak', this.at(), { k: 1, gain: 0.8 }); if (this.flinch > 0.6) { this.sh = null; D.doneBow(this); this.cool = 0.7; return [0, 0, 0]; }
      if (S.t > S.draw + S.hold) { if (this.crossed(pl) && S.t < S.draw + 2) return [tx * this.side, tz * this.side, wk]; if (this.lost < 0.6) this.shoot(pl, d, S); this.shots--; if (S.again > 0) { this.sh = { draw: 0.55, hold: 0.05, t: 0, again: S.again - 1, dmg: 13, wide: 1.7 }; } else { this.sh = null; D.doneBow(this); this.cool = rnd(1.1, 2.6) / this.T.eager; } } return S.still ? [0, 0, 0] : [tx * this.side * 0.9, tz * this.side * 0.9, 1.1]; }
    rig.draw = Math.max(0, rig.draw - dt * 5); rig.aim += ((this.spotG && this.running ? 0 : 0.7) - rig.aim) * Math.min(1, dt * 4); this.running = false;
    if (d < 5.5) { this.spotG = null; if (d < 1.9 && this.cool < 0.6 && !this.act) { this.begin('shove'); return [0, 0, 0]; } this.running = d < 4; return [-ux + tx * this.side * 0.5, -uz + tz * this.side * 0.5, d < 4 ? rn : jg, this.running]; }
    this.replan = (this.replan || 0) - dt; if ((this.lost > 0.8 || this.shots <= 0 || !this.spotG) && this.replan <= 0) { this.replan = 1.6; const g = this.spot(this.lost > 0.8 && this.seen ? { ...pl, ...this.seen } : pl); if (g) { this.spotG = g; this.shots = 1 + Math.floor(Math.random() * 3); this.R.count.relocate = (this.R.count.relocate || 0) + 1; } else if (this.lost > 0.8) return [ux, uz, jg]; else { this.shots = 2; this.spotG = { x: b.x, z: b.z, t: 9 }; } }
    if (!this.spotG) return this.lost > 0.8 ? [ux, uz, jg] : [tx * this.side, tz * this.side, wk];
    const g = this.spotG, gx = g.x - b.x, gz = g.z - b.z, gd = Math.hypot(gx, gz); g.t += dt; if (gd > 1.1 && g.t < 7) { this.running = gd > 4; return [gx / gd, gz / gd, gd > 4 ? rn * 0.9 : jg, gd > 4]; }
    if (this.cool <= 0 && this.lost < 0.35 && (D.order !== 'hold') && d < this.P.range[1] + 12) { if (this.crossed(pl)) { this.side = -this.side; this.cool = 0.3; } else if (D.askBow(this)) { const seen = this.R.seesMe(this), v = D.order === 'volley' ? 'volley' : weigh({ steady: 1.4, quick: 0.9, long: d > 14 ? 1 : 0.2 }); this.sh = v === 'volley' ? { draw: 1.3, hold: Math.max(0.05, D.orderT - 1.4), t: 0, again: 0, dmg: 20, wide: 1, still: true } : v === 'quick' ? { draw: 0.75, hold: 0.05, t: 0, again: 1, dmg: 14, wide: 1.6 } : v === 'long' ? { draw: 1.9, hold: 0.35, t: 0, again: 0, dmg: 34, wide: 0.45, still: true, long: true } : { draw: 1.15, hold: 0.15, t: 0, again: 0, dmg: 21, wide: 1 }; if (!seen) this.sh.hold += 0.5; if (v === 'long') this.R.events.push({ kind: 'tell', raider: this, heavy: true, arrow: true }); return [0, 0, 0]; } }
    if (g.low && this.cool > 0.4) { b.wantC = true; return [0, 0, 0]; } if (this.t % 3 < 1.4) return [tx * this.side, tz * this.side, wk * 0.8]; if (Math.random() < dt * 0.4) this.side = -this.side; return [0, 0, 0]; }
  // getting out of the way when a drawn bow is on them
  duck(dt, pl, d, ux, uz) { this.evade -= dt;
    // or your blade: back out of reach, or round the side of it, if they're quick and not busy
    if (pl.cut && pl.cut !== this.sawCut && d < 3.2 && !this.act && this.stun <= 0 && this.b.state === 'move') { this.sawCut = pl.cut; if (Math.random() < (this.P.dodge || 0.08) * (this.has('quick') ? 1.7 : 1) * 0.65) { if (this.has('quick')) this.learn('quick'); const s = Math.random() < 0.5 ? 1 : -1, a = this.role === 'runner' ? 0.8 : 0.25; this.next = null; this.crew.dir.done(this, 0.4); this.burst = { x: -ux + uz * s * a, z: -uz - ux * s * a, t: 0.3 }; this.cool = Math.min(this.cool, rnd(0.3, 0.8)); this.R.count.evade = (this.R.count.evade || 0) + 1; return true; } } if (this.evade > 0 || !this.P.dodge || pl.draw < 0.55 || d > 32 || this.stun > 0 || (this.act && this.act.phase !== 'wind') || this.b.state !== 'move') return false; const dx = this.b.x - pl.x, dz = this.b.z - pl.z, on = Math.abs(wrap(Math.atan2(-dx, -dz) - pl.yaw)); if (on > 0.35 / Math.max(3, d) * 3) return false; const quick = this.has('quick'); this.evade = rnd(1.4, 3) * (quick ? 0.55 : 1); if (Math.random() > this.P.dodge * (quick ? 1.8 : 1)) return false; if (quick) this.learn('quick'); const s = Math.random() < 0.5 ? 1 : -1; if (this.act) { this.act = null; this.crew.dir.done(this, 0.5); } this.R.count.evade = (this.R.count.evade || 0) + 1;
    if (this.role === 'runner' || Math.random() < 0.45) { this.dodge = [uz * s, -ux * s]; SND.play('roll', this.at(), { gain: 0.7 }); } else { this.plan = { k: 'sidestep', t: 0.32, s: -s }; this.burst = { x: uz * s, z: -ux * s, t: 0.3 }; } return true; }
  // ---- everything, each frame ----
  update(dt, pl) {
    const b = this.b, R = this.R, town = R.town, D = this.crew.dir; this.t += dt; this.flinch = Math.max(0, this.flinch - dt * 2.5); this.barkT -= dt; if (!this.alive) return this.lie(dt);
    const far = Math.hypot(pl.x - b.x, pl.z - b.z); this.rage = Math.max(0, this.rage - dt); this.poise = Math.min(this.poiseMax, this.poise + dt * this.poiseMax * 0.12); this.stun -= dt; this.fear = Math.max(0, this.fear - dt * 1.2); this.dodge = null;
    // perception, a few times a second
    this.think -= dt; if (this.think <= 0) { this.think = 0.12; const v = pl.alive ? this.sees(pl) : 0;
      if (v > 0) { const gain = (0.35 + v * 2.2) * (far < 8 ? 2.5 : 1) * (this.state === 'combat' ? 3 : 1); this.aware = Math.min(1, this.aware + gain * 0.12); this.seen = { x: pl.x, y: pl.y, z: pl.z, t: 0 }; this.lost = 0;
        if (this.aware >= 1) this.alertTo(pl, true); else if (this.aware > 0.35 && this.state !== 'combat') { this.state = 'suspicious'; this.goal = { x: pl.x, z: pl.z }; this.investigate = 'saw'; } }
      else { this.lost += 0.12; if (this.state !== 'combat') this.aware = Math.max(0, this.aware - 0.12 * 0.08); } }
    let want = null, top = 0, faceTo = null, turn = 8, guard = false, free = false; const tgt = this.lost < 0.3 || !this.seen ? pl : this.seen, dx = tgt.x - b.x, dz = tgt.z - b.z, d = Math.hypot(dx, dz) + 1e-6, ux = dx / d, uz = dz / d, ang = Math.atan2(-dx, -dz);
    if (this.state === 'combat') {
      if (!this.fleeing && (this.lost > 7 || !pl.alive)) { this.state = 'search'; this.t = 0; this.act = null; this.sh = null; D.done(this); D.doneBow(this); this.goal = this.seen ? { x: this.seen.x, z: this.seen.z } : { ...this.home }; }
      
      else if (this.stun > 0) faceTo = null;
      else if (this.fleeing) { this.fleeing -= dt; const hx = b.x - pl.x, hz = b.z - pl.z, l = Math.hypot(hx, hz) + 1e-6, w = Math.sin(this.t * 2.3) * 0.35; want = [hx / l + hz / l * w, hz / l - hx / l * w]; top = this.P.pace[2] * 1.02; free = true; if (this.rig) { this.rig.aim = Math.max(0, this.rig.aim - dt * 3); this.rig.draw = 0; }
        if (this.captain && far > 34 && (this.lost > 0.8 || far > 48)) return R.escape(this); if (this.fleeing <= 0) { if (this.captain && far > 22) return R.escape(this); this.fleeing = 0; this.fear *= 0.35; this.shaken = true; this.poise = this.poiseMax; } } // caught his breath: back to it
      else { this.cool -= dt; this.askT += dt; faceTo = ang; this.duck(dt, pl, d, ux, uz); let mv = null;
        if (this.act) { const r = this.attack(dt, pl, far, ang); if (r) { mv = [r.mvx, r.mvz, r.top]; if (r.face != null) faceTo = r.face; turn = r.turn; if (this.act && this.act.phase === 'act') this.locked = true; } }
        else if (this.role === 'archer') { mv = this.archery(dt, pl, d, ux, uz); free = !!mv[3]; }
        else { // a turn? then close to where the chosen move starts, and strike
          if (this.next && !D.hands.has(this)) this.next = null; if (!this.next && this.cool <= 0 && this.lost < 0.4 && d < (this.role === 'brute' ? 11 : 8.5) && D.ask(this, R.seesMe(this))) { this.next = this.pick(d, pl); this.nextT = 0; }
          if (this.next) { const [, a, z] = KIT[this.role][this.next]; this.nextT += dt; if (d <= z && d >= a - 0.4) { const n = this.next; this.next = null; this.begin(n); mv = [0, 0, 0]; } else if (this.nextT > 3 || this.lost > 1) { this.next = null; D.done(this, 0.3); this.cool = 0.8; } else { const s = this.role === 'runner' ? Math.sin(this.t * 5) * 0.6 : this.side * 0.25, k = d < a ? -1 : 1; mv = [ux * k + uz * s, uz * k - ux * s, this.P.pace[d > z + 2 ? 2 : 1]]; free = false; } }
          else { mv = this.footwork(dt, d, ux, uz); free = !!mv[3]; if (mv[4]) this.quickstep = true; } guard = this.role === 'shield' && !this.act && d < 24; }
        if (this.burst) { mv = [this.burst.x, this.burst.z, 5]; if ((this.burst.t -= dt) <= 0) this.burst = null; else this.quickstep = true; }
        if (mv && mv[2] > 0.05 && Math.hypot(mv[0], mv[1]) > 0.05) { want = [mv[0], mv[1]]; top = mv[2] * (this.rage > 0 ? 1.15 : 1); } if (guard && !free) top = Math.min(top, 3.2); if (free) faceTo = null; }
    }
    if (this.held) { want = null; this.stun = 1; } else if (this.state === 'suspicious' || this.state === 'search') { const g = this.goal || this.home, gx = g.x - b.x, gz = g.z - b.z, gd = Math.hypot(gx, gz); if (gd > 1.5 && this.t < 20) { want = [gx, gz]; top = this.state === 'search' ? 2.6 : 1.9; } else { // look about
        faceTo = this.look + Math.sin(this.t * 0.9) * 0.08; if (this.t > (this.state === 'search' ? 14 : 8) || gd <= 1.5 && this.t > 6) { this.state = 'idle'; this.aware = Math.min(this.aware, 0.25); this.t = 0; this.goal = null; } } }
    if (this.state === 'idle') { // drift about the square, now and then
      if (!this.goal || this.t > 9) { this.t = 0; const a = Math.random() * 6.28, r = 2 + Math.random() * 7; this.goal = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; } const gx = this.goal.x - b.x, gz = this.goal.z - b.z; if (Math.hypot(gx, gz) > 1 && this.t > 3) { want = [gx, gz]; top = 1.35; } }
    if (this.rig && this.state !== 'combat') { this.rig.aim = Math.max(0, this.rig.aim - dt * 2); this.rig.draw = 0; this.sh = null; b.wantC = false; }
    // steer round what's in the way; if stuck, try another way for a moment
    const striking = this.act && this.act.phase === 'act'; if (want && !striking) { let a = Math.atan2(want[0], want[1]); if (this.detour > 0) { this.detour -= dt; a += this.detDir; } else { let ok = false; for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const tx = b.x + Math.sin(a + o) * 1.3, tz = b.z + Math.cos(a + o) * 1.3; if (!town.blockedAt(tx, tz, b.y, 0.3) && Math.abs(town.ground(tx, tz, b.y + 0.6) - b.y) < 0.8) { if (o && this.plan && this.plan.s && Math.abs(o) > 1) this.plan.s = -this.plan.s; a += o; ok = true; break; } } if (!ok) top *= 0.3; }
      let ax = Math.sin(a), az = Math.cos(a); for (const o of R.list) if (o !== this && o.alive) { const ex = b.x - o.b.x, ez = b.z - o.b.z, e = Math.hypot(ex, ez); if (e < 1.5 && e > 1e-3) { ax += ex / e * (1.5 - e) * 1.1; az += ez / e * (1.5 - e) * 1.1; } } const l = Math.hypot(ax, az) || 1; want = [ax / l, az / l]; } else if (want) { const l = Math.hypot(...want); want = [want[0] / l, want[1] / l]; }
    this.stuck += dt; if (this.stuck > 1.2) { const m = Math.hypot(b.x - this.lastPos[0], b.z - this.lastPos[1]); if (want && top > 1 && m < 0.35 && !this.act) { this.detour = 1.2; this.detDir = (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random()); if (this.spotG) this.spotG.t = 9; } this.stuck = 0; this.lastPos = [b.x, b.z]; }
    // quick steps have to snap: straight to speed, no easing in
    if (this.quickstep && want) { b.vx = want[0] * top; b.vz = want[1] * top; if (!this.qs) SND.play('stepSand', this.at(), { gain: 0.8 }); } this.qs = this.quickstep; this.quickstep = false;
    const slow = this.flinch > 0.3 && !this.act ? 0.55 : 1; if (this.stun > 0) { want = [b.vx, b.vz]; const l = Math.hypot(...want); top = Math.max(0, l - dt * 7); if (l > 0.05) want = [want[0] / l, want[1] / l]; else want = null; faceTo = b.face; }
    if (faceTo != null && b.state !== 'roll') b.face += cl(wrap(faceTo - b.face), -turn * dt, turn * dt); const dg = this.dodge; this.mv.step(dt, dg ? { wx: dg[0], wz: dg[1], dodge: true, top: 4 } : { wx: want ? want[0] : 0, wz: want ? want[1] : 0, top: top * slow, run: false, jump: false, jumpHeld: false, crouch: false, dodge: false, faceTo: faceTo != null ? b.face : null, aim: faceTo != null });
    this.look += wrap((this.state === 'combat' ? ang : b.face) - this.look) * Math.min(1, dt * 6); const sp = Math.hypot(b.vx, b.vz); if (far < 24 && !b.air) { this.stepD -= sp * dt; if (this.stepD <= 0 && sp > 0.8) { this.stepD = 0.75 + sp * 0.11; SND.play('stepSand', this.at(), { gain: Math.min(0.7, 0.16 + sp * 0.07) * (this.role === 'brute' ? 1.4 : 1), rate: this.role === 'brute' ? 0.8 : 1, wet: 0.4 }); } }
    this.body(dt, faceTo ?? (this.state === 'combat' ? ang : b.face), guard);
  }
  // the body over the walk: stance, blows, reeling, gestures, then what's in the hands
  body(dt, lookYaw, guard) {
    const b = this.b, p = this.p, g = this.gait; g.update(dt, b, lookYaw, 0, this.rig ? this.rig.aim : 0); p.g.position.set(b.x, b.ry, b.z); p.g.rotation.y = b.face; const roll = b.state === 'roll', fight = this.state === 'combat' && !this.fleeing; this.cw += ((fight && !roll ? 1 : 0) - this.cw) * Math.min(1, dt * 7);
    if (!this.act) { let t = this.stance; if (this.stun > 0) t = STANCE.open; else if (guard) t = STANCE.shieldUp; if (this.gesture) { this.gesture.t -= dt; if (this.gesture.t <= 0 || this.stun > 0) this.gesture = null; else { t = STANCE[this.gesture.k]; if (this.gesture.k === 'beat') t = { ...t, aR: [t.aR[0] + Math.sin(this.t * 13) * 0.35, t.aR[1]] }; } } this.pose = mix(this.pose, t, 1 - Math.exp(-dt * (this.stun > 0 ? 20 : 10))); }
    const w = this.rig ? (this.act || this.stun > 0 || this.gesture ? this.cw * (1 - (this.sh ? 1 : 0)) : 0) : this.cw, carry = this.role === 'spear' ? STANCE.carrySpear : this.role === 'shield' ? STANCE.carryShield : null, s = carry ? mix(carry, this.pose, this.cw) : this.pose; if (this.rig) this.wR = (this.wR || 0) + (w - (this.wR || 0)) * Math.min(1, dt * 14);
    const W = this.rig ? this.wR : w; if (carry && !roll) strike(p, s, this.role === 'spear' ? Math.max(0.9, W) : W, this.role === 'shield' ? Math.max(0.9, W) : W, W); else if (W > 0.01) strike(p, s, W, W, W); if (this.stun > 0) { p.head.rotation.z += Math.sin(this.t * 9) * 0.12; p.bank.rotation.z += Math.sin(this.t * 7) * 0.05; }
    if (this.weapon && this.role !== 'spear') this.weapon.rotation.set(1.35 + (s.w - 1.35) * W, 0, 0); if (this.role === 'spear') holdSpear(p, this.weapon, s, roll ? 0 : this.cw * (this.stun > 0 ? 0 : 1)); if (this.shield) holdShield(p, this.shield, s);
    if (this.rig) { if (W > 0.3) this.rig.aim = Math.min(this.rig.aim, 1 - W); const tgt = this.R.player, dx = tgt.x - b.x, dz = tgt.z - b.z, dd = Math.hypot(dx, dz) + 1e-6; this.aimDir.set(-Math.sin(b.face), 0.04 + (tgt.y - b.y) / dd * 0.6, -Math.cos(b.face)).normalize(); this.rig.update(this.aimDir, true); }
  }
  lie(dt) { const b = this.b, town = this.R.town; if (this.dead >= 1) return; this.dead = Math.min(1, this.dead + dt * 1.8); const e = 1 - (1 - this.dead) ** 3, p = this.p, sx = Math.sin(this.fall), sz = Math.cos(this.fall), g0 = town.ground(b.x, b.z, b.y + 0.4), rise = Math.max(...[0.45, 0.8, 1.15, 1.5, 1.8].map((d) => (town.ground(b.x + sx * d, b.z + sz * d, b.y + 0.9) - g0) / d)); // the highest ground under the body carries it
    // lie along the ground as it slopes, not flat in the air over it
    const a = (Math.PI / 2 - Math.atan(Math.max(-0.8, Math.min(0.8, rise)))) * e; p.bank.quaternion.setFromAxisAngle(V.set(Math.cos(this.fall - b.face), 0, -Math.sin(this.fall - b.face)), a); p.hips.position.multiplyScalar(1 - Math.min(1, dt * 7)); p.spin.position.multiplyScalar(1 - Math.min(1, dt * 7)); // over, the way the blow was going
    p.g.position.y = b.ry + (g0 + 0.18 - b.ry) * e; if (!this.limp) this.limp = [[p.hips, 0, 0, 0], [p.spin, 0, 0, 0], [p.aL, 0, 0, -0.8], [p.aR, 0, 0, 0.55], [p.fL, 0.05, 0, -0.3], [p.fR, 0.05, 0, 0.5], [p.lL, 0.1, 0, -0.12], [p.lR, -0.05, 0, 0.16], [p.kL, -0.35, 0, 0], [p.kR, -0.1, 0, 0]].map(([m, x, y, z]) => [m, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))]);
    for (const [m, q] of this.limp) m.quaternion.slerp(q, Math.min(1, dt * 7)); }
  shoot(pl, d, S) {
    const b = this.b, R = this.R, speed = S.long ? 56 : 46, eye = [b.x, b.y + 1.5 - b.crouch * 0.45, b.z], tgt = [pl.x, pl.y + 1.15 - (pl.crouch || 0) * 0.35, pl.z], tf = d / speed;
    // lead the target a little, and miss a little: more at range and when you're moving
    const lead = 0.65, tx = tgt[0] + pl.vx * tf * lead, tz = tgt[2] + pl.vz * tf * lead, err = (0.022 + d * 0.0009 + Math.hypot(pl.vx, pl.vz) * 0.006) * S.wide;
    let dx = tx - eye[0], dy = tgt[1] - eye[1] + 0.5 * 6 * tf * tf, dz = tz - eye[2]; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; const e1 = (Math.random() - 0.5) * 2 * err, e2 = (Math.random() - 0.5) * 2 * err; dx += e1 * Math.cos(this.b.face); dz -= e1 * Math.sin(this.b.face); dy += e2; const L2 = Math.hypot(dx, dy, dz);
    R.arrows.fire({ owner: this, cam: eye, dir: [dx / L2, dy / L2, dz / L2], speed, bow: this.rig.nockW.toArray(), type: 'plain', dmg: S.dmg }); SND.release(S.long ? 1 : 0.75, 1, this.at()); this.rig.draw = 0;
  }
}
export class Raiders {
  constructor(scene, parts, mat, town, arrows) { Object.assign(this, { scene, parts, mat, town, arrows, list: [], events: [], groups: [], dropped: [], count: {}, player: null, listener: { x: 0, z: 0, yaw: 0 }, behind: 0, foes: new Foes(), trails: new Trails(scene) }); }
  // a crew around a square. The first in the list leads it, and has a name
  crew(name, x, z, roles) { const g = { name, x, z, roles, list: [], gone: 0 }; g.dir = new Director(g); this.groups.push(g); this.spawn(g); return g; }
  spawn(g) { for (const m of g.list) this.remove(m); g.list = []; g.dir = new Director(g); const cap = this.foes.captain(g.name, g.roles[0]), risen = this.foes.kept[g.name + '/2'], who = g.roles.map((r, i) => (i ? this.foes.make(r) : cap)); if (risen && !risen.dead) who.push(risen); let i = 0; for (const f of who) { let px = g.x, pz = g.z; for (let t = 0; t < 30; t++) { const a = i * 2.4 + t * 0.7, r = 2 + t * 0.35 + (f.role === 'archer' ? 3 : 0); px = g.x + Math.cos(a) * r; pz = g.z + Math.sin(a) * r; if (!this.town.blockedAt(px, pz, this.town.ground(px, pz), 0.5) && !this.town.zonesAt(px, pz, 0.5).length) break; } const m = new Raider(this, f, px, pz, { x: g.x, z: g.z }, g, f === cap); g.list.push(m); this.list.push(m); i++; } g.gone = 0; }
  remove(m) { this.scene.remove(m.p.g); this.dropped = this.dropped.filter((q) => q.host !== m); for (const h of m.hands) h.m.removeFromParent(); if (m.rig) for (const q of [m.rig.bow, m.rig.arrow, m.rig.s1, m.rig.s2]) q.removeFromParent(); for (const h of [m.p.head, m.p.hips, m.p.lL, m.shield]) if (h) this.arrows.clearOn(h); const i = this.list.indexOf(m); if (i >= 0) this.list.splice(i, 1); }
  // a captain gets away: the crew loses him for now, and he'll have learned something when you meet again
  escape(m) { this.foes.note(m.foe, 'ran'); this.events.push({ kind: 'escaped', raider: m }); m.crew.list.splice(m.crew.list.indexOf(m), 1); this.remove(m); }
  // can you see him? (for playing fair about blows from behind)
  seesMe(m) { const p = this.player; if (!p) return true; return Math.abs(wrap(Math.atan2(-(m.b.x - this.listener.x), -(m.b.z - this.listener.z)) - p.yaw)) < 0.85; }
  strike(m, mv, dir) { return this.struck ? this.struck(m, mv, dir) : 'hit'; }
  // dropped weapons: fall, turn, land flat on whatever slope is there, and stay
  settle(dt) {
    for (const d of this.dropped) { if (d.rest) continue; const m = d.m; d.v[1] -= 9.8 * dt; m.position.x += d.v[0] * dt; m.position.y += d.v[1] * dt; m.position.z += d.v[2] * dt; const g = this.town.ground(m.position.x, m.position.z, m.position.y + 0.3);
      if (m.position.y > g + 0.05) { m.rotateX(d.w * dt); continue; }
      const long = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion); long.y = 0; if (long.length() < 0.05) long.set(d.v[0], 0, d.v[2]); if (long.length() < 0.05) long.set(1, 0, 0); long.normalize(); // its length along the ground, its flat side up
      const x = m.position.x, z = m.position.z, at = (a, b) => this.town.ground(x + a, z + b, g + 0.6), lim = (v) => Math.max(-0.7, Math.min(0.7, v)), e = 0.5, n = new THREE.Vector3(lim((at(-e, 0) - at(e, 0)) / (2 * e)), 1, lim((at(0, -e) - at(0, e)) / (2 * e))).normalize(); long.addScaledVector(n, -long.dot(n)).normalize();
      if (d.flat) { const zz = n.clone().negate(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(long, zz), long, zz)); } else m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, long, new THREE.Vector3().crossVectors(n, long))); m.position.y = g + 0.1; // paving is laid 7 cm over the ground
      SND.play(d.flat || d.len > 0.5 ? 'dropWood' : 'dropMetal', SND.place(this.listener.x, this.listener.z, this.listener.yaw, x, z), { gain: 0.6 }); d.rest = true; } }
  update(dt, pl) { this.settle(dt); this.trails.update(dt); this.player = pl; this.behind = Math.atan2(Math.sin(pl.yaw), Math.cos(pl.yaw)); // the bearing of your back
    for (const n of this.arrows.noises) { for (const m of this.list) m.hear(n); } this.arrows.noises.length = 0;
    for (const n of (pl.noises || [])) for (const m of this.list) m.hear(n); if (pl.noises) pl.noises.length = 0;
    for (const g of this.groups) if (g.list.some((m) => m.alive && m.state === 'combat')) g.dir.update(dt, pl);
    for (const m of [...this.list]) { const d = Math.hypot(m.b.x - pl.x, m.b.z - pl.z); m.p.g.visible = d < 170; if (d < 170 || m.state === 'combat') m.update(dt, pl); }
    // a crew all down comes back after a while, once you're well away
    for (const g of this.groups) { if (g.list.every((m) => !m.alive)) { g.gone += dt; if (g.gone > 120 && Math.hypot(g.x - pl.x, g.z - pl.z) > 110) this.spawn(g); } }
  }
  // you went down: whoever did it has something to say, and a name if they had none
  won(src) { if (src && src.foe) { const m = src, rose = this.foes.promote(m.foe, m.crew.name); this.foes.note(m.foe, 'beatYou'); m.bark('win', true); this.events.push({ kind: 'beaten', raider: m, rose }); if (rose) { const q = WEAPONS.pennant(); q.position.set(0.05, 1.05, 0.2); q.rotation.set(0.12, 0, -0.1); m.p.hips.add(q); if (!m.crew.list.some((o) => o.alive && o.captain)) m.captain = true; } } }
  calm() { for (const m of this.list) if (m.alive) Object.assign(m, { state: 'idle', aware: 0, act: null, sh: null, next: null, goal: null, seen: null, plan: null, fleeing: 0, fear: 0, stun: 0, rage: 0, hp: m.max }); for (const g of this.groups) g.dir = new Director(g); }
}
