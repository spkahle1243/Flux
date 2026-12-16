// One trip under the ice, from the shaft down to the shaft up.
import * as THREE from 'three';
import { layCity } from '../world/city.js';
import { CELL, K, DX, DZ } from '../world/grid.js';
import { buildCity, containerGeo } from '../render/citymesh.js';
import { buildGorge, Birds } from '../render/vista.js';
import { U, solidMat, glowMat } from '../render/shaders.js';
import { setClock, setLamps } from '../render/atmos.js';
import { Fx } from '../render/fx.js';
import { Geo } from '../render/geo.js';
import { boltGeo } from '../render/figures.js';
import { Ice, iceState } from './ice.js';
import { Player } from './player.js';
import { Npc } from './npc.js';
import { buildStory, Sleeper } from './story.js';
import { PLACES } from '../data/places.js';
import { FRAMES, PAYLOADS, weaponName, stats } from '../data/weapons.js';
import { rollLoot, itemName, itemWt, itemCoin, weaponItem, special, mat } from '../data/items.js';
import { roster, CREWS, other, opinion, attitude } from '../sim/crews.js';
import { S, save, fluxOf, fluxSecs, addAmmo, stow, bagWt, CARRY, MAXCARRY, curPayload, ammoCount } from './state.js';
import { rng, clamp, hash, smooth } from '../core/math.js';
import { sfx, setEar, ambience } from '../core/audio.js';

export const NIGHT = 130, DAWN = 260;
export class Run {
  constructor(app) {
    this.app = app; this.ui = app.ui; this.scene = new THREE.Scene(); this.cam = app.cam; this.flux = fluxOf(S.day, S.seed); this.T = fluxSecs(this.flux); this.t = 0; this.phase = 'flux'; this.time = 0;
    this.L = layCity({ seed: S.seed, day: S.day, flux: this.flux }); this.grid = this.L.grid; this.city = buildCity(this.L); this.scene.add(this.city.root); this.gorge = buildGorge(this.scene); this.birds = new Birds(this.scene, 45, [-70, 8, 60, 70], 0x16262e);
    this.fx = new Fx(this.scene); this.ice = new Ice(this); this.lamps = this.L.lamps.slice(); this.shots = []; this.stuck = []; this.fires = []; this.smokes = []; this.ropes = []; this.events = []; this.flashes = []; this.cold = 0; this.gain = { coin: 0, places: [] }; this.shakeA = 0; this.ended = false; this.storyCells = new Set();
    this.spots = [];
    const geos = {}; this.lidMat = solidMat({ frost: 0.25 }); this.lidMat.side = THREE.DoubleSide;
    for (const c of this.L.containers) { const took = S.looted[c.id]; c.empty = took !== undefined && S.day - took < 7; const k = c.type + (c.layer === K.UNDER); geos[k] ||= containerGeo(c.type, c.layer === K.UNDER); const m = new THREE.Mesh(geos[k], this.lidMat); m.position.set(c.x, c.y, c.z); m.rotation.y = Math.atan2(-DX[c.d], -DZ[c.d]); m.updateMatrix(); m.matrixAutoUpdate = false; this.scene.add(m); c.mesh = m; c.label = { chest: 'Open the chest', cabinet: 'Search the cabinet', desk: 'Search the desk' }[c.type]; this.spots.push(c); }
    const pg = new Geo(); pg.box(0, 0, 0, 0.55, 0.22, 0.42, 0x7a5638); pg.box(0.12, 0.2, 0.05, 0.28, 0.16, 0.3, 0xc9b48a); pg.ball(-0.18, 0.28, 0.04, 0.12, 0x8fa3b5, { d: 0 }); pg.box(-0.1, 0.1, 0.24, 0.1, 0.3, 0.04, 0xb8693c); const pgeo = pg.build();
    for (const p of this.L.piles) { const m = new THREE.Mesh(pgeo, this.lidMat); m.position.set(p.x, p.y, p.z); m.rotation.y = hash(p.i, 4) * 6; m.visible = p.tag !== 'sealed'; this.scene.add(m); p.mesh = m; p.label = p.tag === 'sealed' ? 'Open the sealed room’s cache' : 'Search the salvage'; p.hidden = p.tag === 'sealed'; this.spots.push(p); }
    this.story = buildStory(this); this.sleeper = this.flux === 'long' ? new Sleeper(this) : null;
    const s = this.L.exits.find((e) => e.ch === '@'); this.player = new Player(this, { x: s.x + 0.2, y: s.y, z: s.z + 2.2, yaw: Math.PI }); for (const w of S.eq) if (w && FRAMES[w.frame].charges) w.loaded = stats(w).mag;
    // Who is down here today?
    const spawn = (crew) => { const e = this.liftOf(crew), seen = this.grid.flood(e.i), c = []; for (let i = 0; i < seen.length; i++) if (seen[i] && !this.grid.ramp[i]) { const d = Math.hypot(this.grid.cx(i) - e.x, this.grid.cz(i) - e.z), q = Math.hypot(this.grid.cx(i) - s.x, this.grid.cz(i) - s.z); if (d < 46 && q > 24) c.push(i); } return c; };
    const r = rng(S.seed + S.day * 17); this.npcs = []; const pool = { toll: spawn('toll'), pie: spawn('pie') };
    for (const e of roster(S.crews, { day: S.day, seed: S.seed, flux: this.flux })) { const i = e.job === 'lift' ? this.liftOf(e.p.crew).i : r.pick(pool[e.p.crew]); this.npcs.push(new Npc(this, e, { x: this.grid.cx(i) + (r() - 0.5), z: this.grid.cz(i) + (r() - 0.5), y: this.grid.floor[i] })); }
    // Dropped gear from a trip that went wrong, if nobody took it.
    for (const l of S.lost) if (!l.taken) { const i = l.i; if (this.grid.passable(i)) { const m = new THREE.Mesh(pgeo, this.lidMat); m.position.set(this.grid.cx(i), this.grid.floor[i], this.grid.cz(i)); this.scene.add(m); this.spots.push({ id: 'lost', i, x: this.grid.cx(i), z: this.grid.cz(i), y: this.grid.floor[i], mesh: m, label: 'Pick up the pack you lost', items: l.items, lost: l, layer: this.grid.kind[i] }); } }
    // Braziers.
    this.braziers = []; const bg = new Geo(); bg.cyl(0, 0, 0, 0.1, 0.2, 0.55, 6, 0x2b3440); bg.cyl(0, 0.55, 0, 0.2, 0.36, 0.26, 8, 0x39434d); bg.cyl(0, 0.78, 0, 0.3, 0.26, 0.06, 8, 0x4c3524); const bgeo = bg.build(), used = new Set();
    for (const key of ['A', 'B', 'C', 'G', 'K', 'L', 'M', 'I', 'N', 'Q', 'R']) { const p = this.L.places[key]; if (!p) continue; const cells = p.cells.filter((i) => !this.storyCells.has(i) && !p.doors.some((d) => d.i === i)); const i = cells[Math.floor(hash(S.seed, key.charCodeAt(0)) * cells.length)]; if (i === undefined) continue; const x = this.grid.cx(i) + 0.9, z = this.grid.cz(i) + 0.9, m = new THREE.Mesh(bgeo, this.lidMat); m.position.set(x, this.grid.floor[i], z); this.scene.add(m); this.grid.addBox(x - 0.3, this.grid.floor[i], z - 0.3, x + 0.3, this.grid.floor[i] + 0.85, z + 0.3, 'prop'); this.braziers.push({ x, z, y: this.grid.floor[i], lit: key === 'Q', i }); }
    const sh = new THREE.CircleGeometry(0.5, 18); sh.rotateX(-Math.PI / 2); this.shadow = new THREE.InstancedMesh(sh, glowMat({ add: false }), 20); this.shadow.material.uniforms.uCol.value.setRGB(0.01, 0.02, 0.04); this.shadow.material.uniforms.uA.value = 0.8; this.shadow.frustumCulled = false; this.shadow.renderOrder = 2; this.scene.add(this.shadow);
    this.mapSeen = new Uint8Array(this.grid.w * this.grid.h); this.mapStress = Float32Array.from(this.grid.stress); setClock(0, 11, 1); this.place = null; this.rushed = false;
    this.ui.toast(`Day ${S.day}. ${{ short: 'A short flux', normal: 'A normal flux', long: 'A long flux. The Undercity is open' }[this.flux]}.`, 'big');
  }
  left() { return this.T - this.t; }
  liftOf(crew) { const l = this.L.exits.filter((e) => e.ch === '%').sort((a, b) => b.y - a.y); return l[crew === 'toll' ? 0 : 1]; }
  toast(t, k) { this.ui.toast(t, k); }
  hud() { this.ui.weapon(); }
  shake(x, z, a) { const d = Math.hypot(x - this.player.x, z - this.player.z); this.shakeA = Math.min(1.4, this.shakeA + a / (1 + d * 0.12)); }
  noise(x, y, z, loud, by, soft) {
    if (by === 'you') { this.loudNow = Math.max(this.loudNow || 0, loud); if (loud > 0.1) S.restless = Math.min(100, S.restless + loud * 1.15); }
    this.ice.noise(x, y, z, loud, by); for (const n of this.npcs) n.hear(x, z, loud * (soft ? 1.1 : 1), by);
  }
  smoked(ax, ay, az, bx, by, bz) { for (const s of this.smokes) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = clamp(((s.x - ax) * dx + (s.z - az) * dz) / l); if (Math.hypot(ax + dx * t - s.x, az + dz * t - s.z) < s.r && Math.abs(ay + (by - ay) * t - s.y - 1) < 3.5) return true; } return false; }
  actors() { return this.npcs.filter((n) => n.state !== 'gone' && n.state !== 'dead' && n.state !== 'buried').concat(this.player.dead ? [] : [this.player]); }

  // --- Shooting -----------------------------------------------------------
  fire(who, o) {
    const { w, st, F, payload, power } = o; let from = o.from, dir = o.dir;
    if (who.isPlayer) {
      from = who.muzzle(); const a = who.aimRay(); let far = 70; const h = this.grid.ray(a.o.x, a.o.y, a.o.z, a.d.x, a.d.y, a.d.z, 70, 0.25); if (h) far = h.t;
      const skip = who.fp ? 0 : who.camD + 0.2; for (const n of this.actors()) { if (n === who) continue; const q = this.rayActor(a.o, a.d, n, far, 0.32); if (q !== null && q > skip) far = Math.min(far, q); } far = Math.max(far, skip + 1.4);
      let dx = a.o.x + a.d.x * far - from.x, dy = a.o.y + a.d.y * far - from.y, dz = a.o.z + a.d.z * far - from.z; const L = Math.hypot(dx, dy, dz), sp = st.speed * (st.draw && !F.hybrid && !F.relic && !F.steam ? 0.45 + 0.55 * power : 1);
      dy += 0.5 * F.grav * (L / sp) ** 2 * 0.82; const M = Math.hypot(dx, dy, dz); dir = { x: dx / M, y: dy / M, z: dz / M };
      const b = this.grid.solid(from.x, from.y, from.z); if (b) from = { x: who.x, y: who.eye - 0.1, z: who.z };
    }
    const loud = st.loud; this.noise(from.x, from.y, from.z, loud, who.isPlayer ? 'you' : who.id);
    sfx({ bow: 'bow', storm: 'bow', xbow: 'xbow', air: 'air', whisper: 'air', silent: 'air', line: 'line', pistol: 'powder', scatter: 'powder', steam: 'steam', fork: 'fork', knives: 'throw', sling: 'throw' }[w.frame], who.isPlayer ? 1 : 1.2, who.isPlayer ? null : from);
    if (st.smoke || F.steam) { this.flashes.push({ x: from.x + dir.x * 0.6, y: from.y, z: from.z + dir.z * 0.6, t: 0.09, hue: F.steam ? 'white' : 'flash', pow: 3.4, r: 16, steady: true }); for (let i = 0; i < (F.steam ? 26 : 9); i++) this.fx.add(from.x + dir.x * 0.5, from.y, from.z + dir.z * 0.5, dir.x * (2 + Math.random() * 5) + (Math.random() - 0.5) * 1.6, dir.y * 4 + Math.random(), dir.z * (2 + Math.random() * 5) + (Math.random() - 0.5) * 1.6, 1.4, F.steam ? 0.8 : 0.42, [0.82, 0.85, 0.88], -0.4, 0.8, 0.4); if (who.isPlayer) this.shake(who.x, who.z, loud * 0.35); }
    const n = st.pellets && !F.steam ? st.pellets : 1, base = (who.isPlayer ? st.spread * (1 - (o.aim || 0) * 0.72) * (1 - who.crouch * 0.25) * (F.draw && !F.hybrid ? 1.7 - power * 0.7 : 1) : st.pellets ? st.spread : 0) * 0.0175;
    const pr = F.pressure ? 0.72 + 0.28 * (w.loaded !== undefined ? clamp((who.isPlayer ? w.loaded : who.loaded) / st.mag) : 1) : 1;
    for (let i = 0; i < n; i++) {
      const R = () => (Math.random() + Math.random() - 1) * base, sp = st.speed * (st.draw && !F.hybrid && !F.relic && !F.steam ? 0.45 + 0.55 * power : 1) * (0.96 + Math.random() * 0.05); const d = { x: dir.x + R(), y: dir.y + R(), z: dir.z + R() }, L = Math.hypot(d.x, d.y, d.z);
      const kind = F.steam ? 'steam' : F.ammo || 'pellet', col = PAYLOADS[payload].col || (who.isPlayer ? 0xd8402c : who.crew === 'toll' ? 0xd6982b : 0xe8edf2), m = new THREE.Mesh(boltGeo(kind, col), this.lidMat); this.scene.add(m);
      const s = { x: from.x, y: from.y, z: from.z, vx: d.x / L * sp, vy: d.y / L * sp, vz: d.z / L * sp, who, w, st, F, payload, kind, col, dmg: st.dmg * (st.draw && !F.hybrid && !F.relic && !F.steam ? 0.3 + 0.7 * power : 1) * pr * (payload === 'cork' || payload === 'brace' || payload === 'bell' || payload === 'smoke' ? 0.25 : payload === 'line' ? 0.5 : payload === 'piercing' ? 0.92 : 1), t: 0, m, spin: kind === 'knife' || kind === 'stone' };
      this.orient(s); this.shots.push(s);
    }
  }
  orient(s) { s.m.position.set(s.x, s.y, s.z); if (s.spin) s.m.rotation.set(s.t * -18, Math.atan2(-s.vx, -s.vz), 0, 'YXZ'); else s.m.rotation.set(Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), Math.atan2(-s.vx, -s.vz), 0, 'YXZ'); }
  rayActor(o, d, n, max, pad = 0) { // closest approach of a ray to an upright body
    const r = 0.3 + pad * 0.5, ax = n.x - o.x, az = n.z - o.z, dl = d.x * d.x + d.z * d.z; if (dl < 1e-6) return null; const t = (ax * d.x + az * d.z) / dl; if (t < 0 || t > max) return null; const px = o.x + d.x * t, pz = o.z + d.z * t, py = o.y + d.y * t; if (Math.hypot(px - n.x, pz - n.z) > r) return null; const top = n.y + (n.state === 'down' ? 0.5 : 1.78 - (n.crouch || 0) * 0.5); return py > n.y - 0.05 && py < top ? t : null;
  }
  moveShots(dt) {
    for (const s of this.shots) {
      s.t += dt; s.vy -= s.F.grav * dt; const sp = Math.hypot(s.vx, s.vy, s.vz), len = sp * dt, d = { x: s.vx / sp, y: s.vy / sp, z: s.vz / sp }; let best = len, hit = null;
      const h = this.grid.ray(s.x, s.y, s.z, d.x, d.y, d.z, len, 0.14); if (h) { best = h.t; hit = h; }
      let who = null; for (const n of this.actors()) { if (n === s.who || (s.through === n)) continue; const t = this.rayActor(s, d, n, best, s.F.steam ? 1.6 : 0.1); if (t !== null && t <= best) { best = t; who = n; } }
      s.x += d.x * best; s.y += d.y * best; s.z += d.z * best;
      if (s.kind === 'pellet' || s.kind === 'charge') this.fx.add(s.x, s.y, s.z, 0, 0, 0, 0.12, 0.05, [1, 0.95, 0.8], 0, 0, 0.8); else if (s.payload === 'pitch') this.fx.add(s.x, s.y, s.z, 0, 0.4, 0, 0.4, 0.16, [1, 0.5, 0.15], 0); else if (s.F.steam) this.fx.add(s.x, s.y, s.z, Math.random() - 0.5, 0.5, Math.random() - 0.5, 0.9, 1.1, [0.9, 0.93, 0.95], -0.3, 0, 0.5);
      if (who) this.strike(s, who, d); else if (hit) this.land(s, hit, d); else { this.orient(s); if (s.t > 4) s.dead = true; }
    }
    for (const s of this.shots) if (s.dead) this.scene.remove(s.m); this.shots = this.shots.filter((s) => !s.dead);
  }
  strike(s, n, d) {
    const head = s.y > n.y + (n.state === 'down' ? 9 : 1.42 - (n.crouch || 0) * 0.5); let dmg = s.dmg * (head ? 1.9 : 1);
    const front = n.gear?.shield && n.active && n.state !== 'flee' && Math.abs(Math.atan2(Math.sin(n.yaw - Math.atan2(s.vx, s.vz)), Math.cos(n.yaw - Math.atan2(s.vx, s.vz)))) < 1.0 && !head;
    if (front && s.payload !== 'piercing' && !s.F.steam) { sfx('shield', 1, n); this.fx.burst(s.x, s.y, s.z, 8, 3, [1, 0.8, 0.5], 0.04, 0.3); n.anger = 99; if (!n.target && s.who.isPlayer) n.engage(this.player); dmg *= 0.12; if (s.who.isPlayer) this.toast('Stopped by the shield. Piercing ammo goes through.'); }
    if (head && n.gear?.helmet && s.payload !== 'piercing') { dmg *= 0.5; sfx('shield', 0.8, n); }
    if (s.who.isPlayer) this.ui.hit(head); this.fx.burst(s.x, s.y, s.z, 7, 2.2, [0.75, 0.12, 0.1], 0.05, 0.4);
    if (s.F.reel && !n.isPlayer && s.who.isPlayer && n.active) { const q = Math.hypot(s.who.x - n.x, s.who.z - n.z), k = clamp((q - 1.8) / q) * 0.9; n.drag = { vx: (s.who.x - n.x) * k / 0.45, vz: (s.who.z - n.z) * k / 0.45, t: 0.45 * 1 }; }
    if (s.payload === 'line' && !n.isPlayer) { n.slow = 5; this.toast(`${n.name.split(' ')[0]} is tangled`); }
    this.hurt(n, dmg, { by: s.who, type: 'shot', head, salt: s.payload === 'salt', fam: s.F.ammo, loud: s.st.loud });
    if (s.payload === 'pitch') this.ignite(n.x, n.y, n.z, s.who); if (s.payload === 'bell') this.ring(s); if (s.payload === 'smoke') this.smoke(s);
    if (Math.random() < s.F.rec * 0.7 && s.who.isPlayer) this.dropBolt(s, n.x + (Math.random() - 0.5) * 0.6, this.grid.ground(n.x, n.z, n.y + 0.3) + 0.05, n.z + (Math.random() - 0.5) * 0.6, true);
    s.dead = true;
  }
  land(s, h, d) {
    s.dead = true; if (h.hit === 'gulf') return; const you = s.who.isPlayer, i = this.grid.at(s.x, s.z), ni = this.grid.at(s.x + d.x * 0.5, s.z + d.z * 0.5), ceil = h.hit === 'ceil', loud = s.F.steam ? 0 : 0.035; this.noise(s.x, s.y, s.z, loud, you ? 'you' : s.who.id, true);
    if (s.F.relic) { if (ceil && i >= 0 && !this.grid.bld[i]) { sfx('fork', 1, s); this.ice.start(i, 'you'); } else this.toast('It only sings to ceilings'); return; }
    if (s.F.steam) { this.melt(s, d, you); return; }
    sfx(h.hit === 'ice' || ceil ? 'ping' : 'thunk', 0.9, s); this.fx.burst(s.x, s.y, s.z, 6, 2, h.hit === 'ice' || ceil ? [0.7, 0.95, 1] : [0.6, 0.55, 0.5], 0.05, 0.4);
    if (s.payload === 'bell') this.ring(s); else if (s.payload === 'pitch') { this.ignite(s.x - d.x * 0.3, s.y, s.z - d.z * 0.3, s.who); if (h.hit === 'rubble' && ni >= 0) this.ice.clear(ni); const b = this.braziers.find((q) => Math.hypot(q.x - s.x, q.z - s.z) < 1.4); if (b) b.lit = true; }
    else if (s.payload === 'smoke') this.smoke(s);
    else if (s.payload === 'brace' && ceil && i >= 0 && !this.grid.bld[i]) { this.grid.brace[i] = 180; if (this.grid.stress[i] > 0.4) this.grid.stress[i] = 0.4; this.ice.dirty = true; this.braceMesh(i); sfx('craft', 1, s); this.toast('Braced. It will hold for three minutes.'); return; }
    else if (s.payload === 'line' && you) { const top = s.y, g = this.grid.ground(s.x - d.x * 0.4, s.z - d.z * 0.4, s.y); if (top - g > 2) { this.rope(s.x - d.x * 0.45, g, s.z - d.z * 0.45, top, d); return; } }
    if (s.F.reel && you) { const q = Math.hypot(s.x - this.player.x, s.y - this.player.eye, s.z - this.player.z); if (q > 2.2 && q < 34 && !this.player.air) { this.player.reel = { x: s.x - d.x * 0.3, y: s.y, z: s.z - d.z * 0.3, t: 0, pull: s.st.pull }; this.player.wantC = false; this.lineTo = { x: s.x, y: s.y, z: s.z }; } }
    if (Math.random() < s.F.rec && you) this.dropBolt(s, s.x, s.y, s.z, false);
  }
  dropBolt(s, x, y, z, flat) { if (this.stuck.length > 60) this.scene.remove(this.stuck.shift().m); const m = new THREE.Mesh(boltGeo(s.kind, s.col), this.lidMat); m.position.set(x, y, z); if (flat) m.rotation.set(0, Math.random() * 6, 0); else m.rotation.copy(s.m.rotation); this.scene.add(m); this.stuck.push({ x, y, z, m, kind: s.F.ammo, payload: ['piercing', 'plain'].includes(s.payload) ? s.payload : 'plain' }); }
  ring(s) { sfx('bell', 1.2, s); this.noise(s.x, s.y, s.z, 0.34, 'bell'); for (const n of this.npcs) if (n.active && n.state === 'work' && Math.hypot(n.x - s.x, n.z - s.z) < 30) n.investigate(s.x, s.z); }
  ignite(x, y, z, who) { y = this.grid.ground(x, z, y + 0.4); this.fires.push({ x, y, z, t: 7, who }); sfx('fire', 1, { x, y, z }); }
  smoke(s) { this.smokes.push({ x: s.x, y: this.grid.ground(s.x, s.z, s.y + 0.5), z: s.z, r: 3.6, t: 11 }); sfx('fire', 0.8, s); }
  melt(s, d, you) {
    const g = this.grid, w = g.w, i = g.at(s.x + d.x * 1.2, s.z + d.z * 1.2); sfx('steam', 0.7, s); this.shake(s.x, s.z, 0.6); for (let k = 0; k < 24; k++) this.fx.add(s.x, s.y, s.z, (Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5, 2, 1.3, [0.9, 0.94, 0.96], -0.2, 0.6, 0.45);
    for (const r of this.ice.rubble.slice()) if (Math.hypot(r.x - s.x, r.z - s.z) < 5) this.ice.clear(r.i);
    for (const q of Object.values(this.L.sealed)) if (!q.open && q.cells.some((c) => Math.hypot(g.cx(c) - s.x, g.cz(c) - s.z) < 4.5)) this.ice.unseal(q);
    for (const n of this.actors()) if (n !== s.who && Math.hypot(n.x - s.x, n.z - s.z) < 2.6) this.hurt(n, s.dmg * 0.6, { by: s.who, type: 'shot' });
    if (g.solid(s.x, s.y + 0.1, s.z) === 'ceil' || s.y > 6) { const j = g.at(s.x, s.z); if (j >= 0 && !g.bld[j]) this.ice.start(j, you ? 'you' : null); }
  }
  braceMesh(i) { const s = new Geo(), y = this.grid.floor[i], h = this.grid.ceil[i] - y; for (const a of [-1, 1]) { s.at(0, 0, 0, 0, 0, a * 0.12); s.box(a * 0.5, h * 0.55, 0, 0.14, h * 0.46, 0.14, 0x7a5638); } s.off(); s.box(0, h - 0.5, 0, 2.6, 0.2, 2.6, 0x8a6240); const m = new THREE.Mesh(s.build(), this.lidMat); m.position.set(this.grid.cx(i), y, this.grid.cz(i)); this.scene.add(m); setTimeout(() => this.scene.remove(m), 180000); }
  rope(x, y0, z, y1, d) { const s = new Geo(); s.cyl(0, 0, 0, 0.025, 0.025, y1 - y0, 5, 0xd9c9a0); for (let q = 0.5; q < y1 - y0; q += 0.7) s.ball(0, q, 0, 0.05, 0xc2ad7c, { d: 0 }); const m = new THREE.Mesh(s.build(), this.lidMat); m.position.set(x, y0, z); this.scene.add(m); this.ropes.push({ x, y0, z, y1, d }); sfx('thunk', 1, { x, y: y1, z }); this.toast('Rope set. You can climb it.'); }
  melee(who, dmg) { sfx('throw', 0.7); const s = -Math.sin(who.yaw), c = -Math.cos(who.yaw); for (const n of this.npcs) { if (!n.active) continue; const dx = n.x - who.x, dz = n.z - who.z, d = Math.hypot(dx, dz); if (d < 1.9 && (dx * s + dz * c) / d > 0.5) { const back = Math.cos(n.yaw - who.yaw) > 0.5 && n.state !== 'fight'; this.ui.hit(back); this.hurt(n, dmg * (back ? 3 : 1), { by: who, type: 'melee', quiet: back }); return; } } for (const r of this.ice.rubble) if (Math.hypot(r.x - who.x, r.z - who.z) < 3) { r.hp -= 0.12; sfx('ping', 1); if (r.hp <= 0) this.ice.clear(r.i); } }

  // --- Harm, and who saw it ------------------------------------------------
  witnesses(v) { return this.npcs.filter((n) => n !== v && n.active && Math.hypot(n.x - v.x, n.z - v.z) < 30 && (this.grid.sees(n.x, n.eyeY(), n.z, v.x, v.y + 1, v.z) || (Math.hypot(n.x - this.player.x, n.z - this.player.z) < 24 && this.grid.sees(n.x, n.eyeY(), n.z, this.player.x, this.player.eye, this.player.z))) && !this.smoked(n.x, n.eyeY(), n.z, v.x, v.y + 1, v.z)).map((n) => n.id); }
  note(type, v, extra = {}) { const seen = this.witnesses(v), old = this.events.find((e) => e.victim === v.id && ['down', 'threat'].includes(e.type) && type !== 'gift'); if (old) { old.seen = [...new Set([...old.seen, ...seen])]; old.type = type; Object.assign(old, extra); return old; } const e = { type, victim: v.id, seen, mark: S.mark, ...extra }; this.events.push(e); for (const id of seen) { const n = this.npcs.find((q) => q.id === id); if (n && n.crew === v.crew && ['kill', 'down', 'rob', 'threat', 'ice'].includes(type)) { n.anger = 99; n.lastSeen = { x: this.player.x, z: this.player.z }; if (n.state === 'work' || n.state === 'search') n.engage(this.player); } } return e; }
  hurt(n, dmg, o = {}) {
    if (n.isPlayer) {
      if (n.dead || this.ended) return; dmg *= o.type === 'shot' ? 0.34 : o.type === 'melee' ? 0.8 : 1; S.hp -= dmg; n.hurtT = 0.35; n.lastHurt = this.time; sfx('hurt', 1); this.shakeA = Math.min(1.2, this.shakeA + 0.3); this.ui.hurt(clamp(dmg / 30), o.by && o.by !== n ? Math.atan2(-(o.by.x - n.x), -(o.by.z - n.z)) - n.yaw : null);
      n.lastBy = o.by && !o.by.isPlayer ? o.by : n.lastBy; n.lastType = o.type; if (S.hp <= 0) this.die(); return;
    }
    if (!n.active && n.state !== 'down') return; n.flash = 1; n.hp -= dmg; sfx(o.head ? 'head' : 'hit', 1, n); const by = o.by?.isPlayer;
    if (by) { if (!n.hostile) n.anger = 99; n.anger = 99; n.lastSeen = { x: this.player.x, z: this.player.z }; n.hitYou = true; }
    if (n.state === 'down') { if (!o.salt && n.hp < -30) this.kill(n, o); return; }
    if (n.hp <= 0) { n.path = null; if (!o.salt && ((o.head && o.type === 'shot') || n.hp < -46)) this.kill(n, o); else this.down(n, o); if (by) { const H = S.crews.habit; if (o.type === 'shot' && o.head) H.head++; else if (o.fam === 'charge') H.powder++; else if (o.type === 'shot') H.arrow++; } return; }
    if (by && n.state !== 'fight' && n.state !== 'flee') { if (!o.quiet) n.bark('hurt', true); n.engage(this.player); } else if (o.by && !o.by.isPlayer && o.by !== n && n.state !== 'fight') { n.target = o.by; n.state = 'fight'; }
  }
  down(n, o) { n.state = 'down'; n.hp = Math.max(n.hp, -5); n.downT = 0; n.settled = false; n.target = null; sfx('land', 0.8, n); if (o.by?.isPlayer || o.type === 'ice' && o.mine) this.note('down', n); n.downBy = o.by?.isPlayer ? 'you' : 'other'; if (o.by?.isPlayer) this.ui.tip('down', 'They are down, not dead. Walk up and decide.'); }
  kill(n, o = {}) { n.state = 'dead'; n.deadT = this.time; if (o.by?.isPlayer || o.mine) { this.note(o.type === 'ice' ? 'ice' : 'kill', n); if (n.p.rank === 3) this.toast(`${n.name}, Master of ${CREWS[n.crew].name.replace('The', 'the')}, is dead.`, 'big'); } if (n.bag.length || n.p.stolen) this.corpse(n); }
  corpse(n) { this.spots.push({ id: 'body' + n.id, i: this.grid.at(n.x, n.z), x: n.x, y: n.y, z: n.z, items: n.bag.concat(n.p.stolen ? [weaponItem(n.p.stolen)] : []), label: `Search ${n.name.split(' ')[0]}’s bag`, layer: 0, body: n, tag: 'body' }); n.bag = []; n.p.stolen = null; }
  crush(i, x, z, by) {
    const mine = by === 'you' || by === 'bell'; S.tally.falls++;
    for (const n of this.npcs) if (n.active || n.state === 'down') { const d = Math.hypot(n.x - x, n.z - z); if (d > 2.5) continue; if (mine) S.crews.habit.ice++; n.hp -= 75; n.flash = 1; n.path = null; if (n.hp < -35 && Math.random() < 0.45) this.kill(n, { type: 'ice', mine }); else { n.state = 'buried'; n.x = x; n.z = z; n.mineFall = mine; n.target = null; this.ui.tip('buried', `${n.name} is under the ice and still knocking. Digging takes time you may not have.`); } }
    const p = this.player, d = Math.hypot(p.x - x, p.z - z); if (d < 2.5 && (p.y < this.grid.ceil[i] - 2) && this.time - (p.iceT ?? -9) > 1.6) { p.iceT = this.time; this.hurt(p, d < 1.5 ? 64 : 38, { type: 'ice' }); if (!this.grid.blocked[i]) p.slow = 2; else if (!p.dead) { // thrown clear
      for (let q = 0; q < 4; q++) { const c = this.grid.step(i, q); if (c >= 0) { p.x = this.grid.cx(c); p.z = this.grid.cz(c); break; } } } }
    for (const n of this.npcs) if (n.active && Math.hypot(n.x - x, n.z - z) < 14) n.bark('ice', true);
  }
  onWarn(i) { const p = this.player, d = Math.hypot(this.grid.cx(i) - p.x, this.grid.cz(i) - p.z); if (d < 3.2) this.toast('Move!', 'bad'); for (const n of this.npcs) if (n.active && Math.hypot(this.grid.cx(i) - n.x, this.grid.cz(i) - n.z) < 3 && Math.random() < 0.35 + n.p.nerve * 0.05) { const here = this.grid.at(n.x, n.z); for (let q = 0; q < 4; q++) { const c = this.grid.step(here, q); if (c >= 0 && c !== i) { n.path = [c]; n.k = 0; n.wait = 0; n.working = 0; n.then = null; if (n.state === 'work') n.goal = null; break; } } } }
  onUnseal(s) { this.toast('The fall has opened a room nobody has seen for three hundred years.', 'big'); sfx('good', 1); for (const p of this.L.piles) if (s.cells.includes(p.i)) { p.hidden = false; p.mesh.visible = true; } const G2 = new Geo(); for (const c of s.cells) { const x = this.grid.cx(c), z = this.grid.cz(c), y = this.grid.floor[c]; G2.box(x, y - 0.02, z, 4, 0.05, 4, 0x6e4d33); G2.box(x, this.grid.ceil[c], z, 4, 0.1, 4, 0x3d2c20); for (let d = 0; d < 4; d++) { const nx = c % this.grid.w + DX[d], nz = Math.floor(c / this.grid.w) + DZ[d]; if (!this.grid.open(nx, nz)) G2.box(x + DX[d] * 1.95, y, z + DZ[d] * 1.95, DX[d] ? 0.12 : 4, 3.4, DZ[d] ? 0.12 : 4, 0x8a5a4c); } this.lamps.push({ x, y: y + 2.4, z, hue: 'gold', pow: 1 }); } const m = new THREE.Mesh(G2.build(), this.lidMat); this.scene.add(m); this.city.hideNear?.(s); }

  // --- Loot ---------------------------------------------------------------
  openLoot(o) { if (o.items) return o.items; const r = rng(S.seed * 7 + S.day * 1013 + hash(o.i, o.id.length, o.id.charCodeAt(0)) * 1e6); o.items = rollLoot(o.table, o.layer, r); return o.items; }
  onTaken(o) { if (o.table && o.place) S.looted[o.id] = S.day; if (o.mesh && !o.place && o.id !== 'lost') o.mesh.visible = false; if (o.id === 'lost') { S.lost = S.lost.filter((l) => l !== o.lost); o.mesh.visible = false; } }
  take(o, k) { const items = this.openLoot(o), it = items[k]; if (!it) return; if (bagWt() + itemWt(it) > MAXCARRY) { this.toast('Too heavy. Drop something or leave it.', 'bad'); sfx('click'); return; } items.splice(k, 1); this.give(it); if (!items.length) { o.empty = true; this.onTaken(o); } if (o.body && !o.noted) { o.noted = true; } }
  give(it) { if (it.t === 'weapon' && it.w.was) { const free = S.eq.findIndex((e) => !e); if (free >= 0) { S.eq[free] = it.w; this.toast(`You have your ${weaponName(it.w).toLowerCase()} back`); } else stow(S.bag, it); delete it.w.was; } else stow(S.bag, it); sfx('loot'); this.ui.got(it); if (bagWt() > CARRY) this.ui.tip('heavy', 'Your bag is heavy. You are slower and louder until you drop something.'); this.hud(); }

  // --- What can be done from here ------------------------------------------
  focus() {
    const p = this.player, s = -Math.sin(p.yaw), c = -Math.cos(p.yaw), out = []; const add = (x, y, z, r, o, bias = 0) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > r || Math.abs(y - p.y) > 2.2) return; const f = d < 0.6 ? 1 : (dx * s + dz * c) / d; if (f < 0.1) return; out.push([d * (1.6 - f) - bias, o]); };
    for (const o of this.spots) if (!o.empty && !o.hidden) add(o.x, o.y, o.z, 2.1, { text: o.label, act: () => this.ui.loot(this, o) });
    for (const n of this.npcs) {
      const f = n.name.split(' ')[0];
      if (n.state === 'down') add(n.x, n.y, n.z, 2, { text: `${n.name} is down`, act: () => this.ui.decide(this, n) }, 0.8);
      else if (n.state === 'buried') add(n.x, n.y, n.z, 3.4, { text: `Dig ${n.name} out`, hold: 5.5, act: () => this.dig(n) }, 1);
      else if (n.active && !n.hostile && n.state !== 'fight') add(n.x, n.y, n.z, 2.4, { text: `Talk to ${f}`, act: () => this.ui.talk(this, n) }, 0.3);
    }
    for (const r of this.ice.rubble) if (!this.npcs.some((n) => n.state === 'buried' && Math.hypot(n.x - r.x, n.z - r.z) < 1)) add(r.x, r.y, r.z, 3.2, { text: 'Dig through', hold: 5, act: () => { this.ice.clear(r.i); sfx('thunk'); } });
    for (const e of this.L.exits) if (this.L.reach[e.i] || e.ch === '$') add(e.x, e.y, e.z, 2.3, this.exitAct(e), 0.5);
    for (const b of this.braziers) if (!b.lit) add(b.x, b.y, b.z, 1.9, { text: 'Light the brazier', hold: 1.8, act: () => { b.lit = true; sfx('fire'); } });
    for (const r of this.ropes) add(r.x, r.y0, r.z, 1.6, { text: 'Climb the rope', act: () => { p.reel = { x: r.x + r.d.x * 0.6, y: r.y1 + 0.4, z: r.z + r.d.z * 0.6, t: 0, pull: 0.4 }; } }, 0.2);
    for (const t of this.story) { if (t.gone) continue; const a = t.action?.(); add(t.x, t.y, t.z, 2.2, a || { text: t.label, act: () => this.ui.note(t) }, a ? 0.4 : -0.3); }
    if (this.sleeper) { const q = this.sleeper; add(q.x, q.y, q.z, 5, { text: 'Listen', act: () => q.listen() }, 1); }
    out.sort((a, b) => a[0] - b[0]); return out[0]?.[1] || null;
  }
  exitAct(e) {
    if (this.phase === 'night') return { text: 'The way up is frozen shut', act: () => this.toast('It will open again at dawn. Find a fire.') };
    const up = (how, hold) => ({ text: how, hold, act: () => this.end('home', e) });
    if (e.ch === '@') return up('Climb your shaft and go home', 2);
    if (e.ch === '*') { const w = bagWt(); return w > 18 ? { text: `The chimney is too tight with ${w.toFixed(0)} kg (18 at most)`, act: () => sfx('click') } : up('Climb the tannery chimney', 5); }
    if (e.ch === '$') { const k = S.bag.findIndex((i) => i.t === 'special' && i.k === 'flux'); return k < 0 ? { text: 'The old lift is dead. It wants something warm', act: () => this.toast('A jar of flux would wake it') } : { text: 'Pour in a jar of flux and ride up', hold: 2.5, act: () => { S.bag.splice(k, 1); this.end('home', e); } }; }
    const crew = e === this.liftOf('toll') ? 'toll' : 'pie', C = CREWS[crew], g = this.npcs.find((n) => n.crew === crew && n.active && Math.hypot(n.x - e.x, n.z - e.z) < 9);
    if (!g) return up(`Take ${C.name.replace('The', 'the')}’s lift while nobody is looking`, 2.5);
    if (g.hostile) return { text: `${g.name} is holding the lift`, act: () => this.toast('They will not let you on') };
    if (g.att === 'friend' || g.att === 'owes' || S.crews.stand[crew] > 5) return up(`Ride up with ${g.name.split(' ')[0]}. No charge`, 2);
    return { text: `Pay ${C.name.replace('The', 'the')} 12 coin and ride up`, act: () => { if (S.coin < 12) { this.ui.talk(this, g); return; } S.coin -= 12; sfx('coin'); this.events.push({ type: 'toll', victim: g.id, seen: [], mark: S.mark }); this.end('home', e); } };
  }
  dig(n) { n.state = 'work'; n.hp = Math.max(18, n.hp); n.anger = 0; n.att = 'owes'; n.say = 'You came back.'; n.sayT = 4; n.state = 'leave'; n.path = null; this.ice.clear(this.grid.at(n.x, n.z)); this.note('dig', n); this.events = this.events.filter((e) => !(e.victim === n.id && ['down', 'ice'].includes(e.type))); if (!this.events.some((e) => e.victim === n.id)) this.events.push({ type: 'dig', victim: n.id, seen: this.witnesses(n), mark: S.mark }); sfx('good', 1); this.toast(`You dug ${n.name} out. That will not be forgotten.`, 'good'); }
  nearestFire(n) { return this.braziers.filter((b) => b.lit).sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z))[0]; }

  // --- Every tick ------------------------------------------------------------
  update(dt, I) {
    this.time += dt; this.t += dt; const p = this.player, g = this.grid;
    if (!p.dead) { const f = this.focus(); this.foc = f; if (f && I.hit('use')) { if (f.hold) p.busy = { t: 0, len: f.hold, hold: true, text: f.text, done: f.act }; else f.act(); } else I.hit('use'); if (p.busy && p.busy.hold && Math.random() < dt * 5 && p.busy.text.includes('Dig')) { sfx('thunk', 0.5); this.noise(p.x, p.y, p.z, 0.08, 'you', true); } p.update(dt, I, true); } else p.visual(dt, false, false);
    if (this.ended) return;
    for (const n of this.npcs) { if (n.drag) { const d = n.drag; d.t -= dt; g.move(n, d.vx * dt, d.vz * dt); if (d.t <= 0) n.drag = null; } n.update(dt); }
    this.moveShots(dt); this.ice.update(dt); this.fx.update(dt);
    for (const b of this.stuck) if (!b.got && Math.hypot(b.x - p.x, b.z - p.z) < 1.25 && b.y - p.y < 2.5 && b.y > p.y - 0.8 && !p.dead) { b.got = true; this.scene.remove(b.m); addAmmo(b.kind, b.payload, 1); sfx('loot', 0.5); this.hud(); } this.stuck = this.stuck.filter((b) => !b.got);
    for (const f of this.fires) { f.t -= dt; if (Math.random() < dt * 34) this.fx.add(f.x + (Math.random() - 0.5), f.y + 0.1, f.z + (Math.random() - 0.5), 0, 1.6, 0, 0.7, 0.42, [1, 0.45 + Math.random() * 0.25, 0.1], -0.5); const i = g.at(f.x, f.z); if (i >= 0 && !g.bld[i]) this.ice.add(i, dt * 0.055, f.who?.isPlayer ? 'you' : null); for (const n of this.actors()) if (Math.hypot(n.x - f.x, n.z - f.z) < 1.3 && Math.abs(n.y - f.y) < 1.5) { n.burn = (n.burn || 0) + dt; if (n.burn > 0.3) { n.burn = 0; this.hurt(n, 7, { by: f.who === n ? null : f.who, type: 'fire' }); } } } this.fires = this.fires.filter((f) => f.t > 0);
    for (const s of this.smokes) { s.t -= dt; if (Math.random() < dt * 26) { const a = Math.random() * 6.28, q = Math.random() * s.r; this.fx.add(s.x + Math.cos(a) * q, s.y + Math.random() * 2.2, s.z + Math.sin(a) * q, 0, 0.25, 0, 2.4, 2.4, [0.62, 0.68, 0.74], 0, 0, 0.5); } } this.smokes = this.smokes.filter((s) => s.t > 0);
    for (const b of this.braziers) if (b.lit && Math.random() < dt * 12) this.fx.add(b.x + (Math.random() - 0.5) * 0.3, b.y + 0.85, b.z + (Math.random() - 0.5) * 0.3, 0, 1.1, 0, 0.6, 0.26, [1, 0.5, 0.14], -0.3);
    if (p.y < -5 && p.z > 104) for (const [x, z] of [[58, 127], [82, 127], [62, 117.5], [78, 117.5]]) if (Math.random() < dt * 22) this.fx.add(x + (Math.random() - 0.5) * 1.2, -7.1, z + (Math.random() - 0.5) * 1.2, 0, 2.2, 0, 0.7, 0.42, [1, 0.3 + Math.random() * 0.22, 0.06], -0.6);
    // Dust and slow snow in the air around you.
    if (Math.random() < dt * 14) { const a = Math.random() * 6.28, q = 2 + Math.random() * 13; this.fx.add(p.x + Math.cos(a) * q, p.y + 1 + Math.random() * 6, p.z + Math.sin(a) * q, (Math.random() - 0.5) * 0.3, -0.35, (Math.random() - 0.5) * 0.3, 6, 0.035, [0.8, 0.95, 1], 0, 0, 0.6); }
    for (const n of this.npcs) if (n.state === 'buried' && Math.random() < dt * 0.8) sfx('thunk', 0.7, n);
    this.mapT = (this.mapT || 0) - dt; if (this.mapT < 0) { this.mapT = 0.35; const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (a * a + b * b < 17 && g.inside(cx + a, cz + b)) { const i = g.i(cx + a, cz + b); if (g.kind[i] && Math.abs(g.floor[i] - p.y) < 6) { this.mapSeen[i] = 1; this.mapStress[i] = g.stress[i]; } } }
    this.clock(dt); this.places(); this.heal(dt); this.sleeper?.update(dt);
    if (p.dead) { this.deadT += dt; if (this.deadT > 3 && !this.ended) this.end('dead'); }
  }
  clock(dt) {
    const l = this.T - this.t;
    if (this.phase === 'flux') {
      if (!this.rang && l < 95) { this.rang = true; sfx('chime', 1.2); this.toast('The chimes. The ice is closing.', 'big'); }
      if (!this.rang2 && l < 35) { this.rang2 = true; sfx('chime', 1.4); this.toast('Last chimes. Get to a way up.', 'bad'); }
      if (l <= 0) { this.phase = 'night'; this.nt = 0; this.truce = true; sfx('fall', 0.8); this.toast('The shafts have frozen. You are shut in until dawn. Find a fire.', 'bad'); for (const n of this.npcs) if (n.active) { n.state = 'work'; n.job = 'huddle'; n.path = null; n.target = null; n.anger = 0; n.spot = 0; n.shut = true; } for (const k in this.city.shafts) this.city.shafts[k].mesh.visible = false; }
    } else if (this.phase === 'night') { this.nt += dt; if (this.nt > NIGHT) { this.phase = 'dawn'; this.T = DAWN; this.t = 0; this.rang = this.rang2 = false; this.truce = false; this.toast('It breathes out. The shafts are open.', 'big'); sfx('chime', 1); for (const k in this.city.shafts) this.city.shafts[k].mesh.visible = true; for (const n of this.npcs) if (n.active) { n.state = 'leave'; n.path = null; } } }
    else if (l <= 0) { this.phase = 'night'; this.nt = 0; this.truce = true; }
    const c = this.phase === 'night' ? 1 : this.phase === 'dawn' ? clamp(0.96 - this.t / 60, 0.1, 1) * (this.left() < 60 ? 1 : 1) : clamp(this.t / this.T); this.clockV = this.phase === 'dawn' && l < 95 ? 0.84 + 0.12 * (1 - l / 95) : c; setClock(this.clockV, this.cam.position.y, dt);
    const deep = smooth(-2, -8, this.player.y); U.uPulse.value = deep * 0.32 * Math.pow(Math.max(0, Math.sin(this.time * 0.75)), 3) * (1 + (this.sleeper ? this.sleeper.near * 1.6 : 0)); ambience(this.phase === 'night' ? 0.9 : 0.25, deep * 0.05 * Math.pow(Math.max(0, Math.sin(this.time * 0.75)), 2) + 0.0001);
  }
  heal(dt) {
    const p = this.player; if (p.dead) return; const i = this.grid.at(p.x, p.z), fire = this.braziers.some((b) => b.lit && Math.hypot(b.x - p.x, b.z - p.z) < 3.6 && Math.abs(b.y - p.y) < 2) || this.sleeper?.near > 0.4, inB = i >= 0 && this.grid.bld[i];
    if (this.phase === 'night') { this.cold = clamp(this.cold + dt * (fire ? -0.16 : inB ? 0.008 : 0.021)); if (this.cold >= 1) { S.hp -= dt * 3.2; p.lastType = 'cold'; if (S.hp <= 0) this.die(); } if (fire && !this.shared) for (const n of this.npcs) if (n.active && Math.hypot(n.x - p.x, n.z - p.z) < 5) { n.fireT = (n.fireT || 0) + dt; if (n.fireT > 14) { this.shared = true; this.events.push({ type: 'gift', victim: n.id, seen: [], mark: S.mark, w: 3.5, rec: 0 }); this.toast(`${n.name} moves over to make room. Nobody says anything. It counts.`, 'good'); } } } else this.cold = clamp(this.cold - dt * 0.1);
    if (this.time - (p.lastHurt || -99) > 6) S.hp = Math.min(fire ? 100 : Math.max(S.hp, 62), S.hp + dt * (fire ? 7 : 3.2));
  }
  places() { const i = this.grid.at(this.player.x, this.player.z), b = i >= 0 ? this.grid.bld[i] : null; if (b === this.place) return; this.place = b; if (b) { const P = PLACES[b], first = !S.places[b]; if (first) { S.places[b] = S.day; this.gain.places.push(b); } this.ui.placeCard(P, first); } }
  render(R, dt) {
    const p = this.player; p.camera(this.cam, dt); this.shakeA = Math.max(0, this.shakeA - dt * 1.6); if (this.shakeA > 0.01 && !S.set.calm) { const a = this.shakeA * this.shakeA * 0.09; this.cam.rotation.x += (Math.random() - 0.5) * a; this.cam.rotation.z += (Math.random() - 0.5) * a; }
    setEar(p.x, p.eye, p.z); U.uTime.value = this.time; this.scene.background = U.uFog.value; { const cx = this.cam.position, gv = cx.y > -5 && cx.y < 24 && cx.z > 36 && cx.z < 110; this.gorge.group.visible = this.birds.m.visible = gv; if (gv) { this.birds.update(this.time); const dk = 1 - smooth(0.8, 1, this.clockV ?? 0); for (const b of this.gorge.beams) { b.m.uniforms.uA.value = b.a * dk; b.m.uniforms.uCol.value.copy(U.uTop.value); } } }
    for (const f of this.flashes) f.t -= dt; this.flashes = this.flashes.filter((f) => f.t > 0); const ex = this.flashes.slice(0, 2); if (p.light && !p.dead) ex.push({ x: p.x - Math.sin(p.yaw) * 1.4, y: p.eye, z: p.z - Math.cos(p.yaw) * 1.4, hue: 'gold', pow: 0.95, r: 15 }); for (const f of this.fires.slice(0, 2)) ex.push({ x: f.x, y: f.y + 0.8, z: f.z, hue: 'fire', pow: 1.6, r: 9 });
    setLamps(this.lamps.concat(this.braziers.filter((b) => b.lit).map((b) => ({ x: b.x, y: b.y + 1.2, z: b.z, hue: 'fire', pow: 1.5, r: 10 }))), this.cam.position, this.time, ex);
    let k = 0; const M = this._m ||= new THREE.Matrix4(); for (const n of this.actors()) { if (k >= 20) break; const y = this.grid.ground(n.x, n.z, n.y + 0.1); M.makeScale(1.15, 1, 1.15); M.setPosition(n.x, y + 0.03, n.z); this.shadow.setMatrixAt(k++, M); } this.shadow.count = k; this.shadow.instanceMatrix.needsUpdate = true;
    if (p.reel && this.lineTo) { if (!this.lineM) { this.lineM = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0xd9c9a0 })); this.lineM.frustumCulled = false; this.scene.add(this.lineM); } const m = p.muzzle(), a = this.lineM.geometry.attributes.position; a.setXYZ(0, m.x, m.y, m.z); a.setXYZ(1, this.lineTo.x, this.lineTo.y, this.lineTo.z); a.needsUpdate = true; this.lineM.visible = true; } else if (this.lineM) this.lineM.visible = false;
    this.app.draw(this.scene, this.cam);
  }
  overhead() { const i = this.grid.at(this.player.x, this.player.z); if (i < 0 || this.grid.bld[i]) return 'roof'; return iceState(this.grid.stress[i]); }

  // --- The end of the trip -----------------------------------------------------
  die() { const p = this.player; if (p.dead) return; p.dead = true; S.hp = 0; this.deadT = 0; sfx('bad', 1.2); this.ui.died(p.lastType, p.lastBy); }
  end(how, via) {
    if (this.ended) return; this.ended = true; const fates = {}, p = this.player;
    for (const n of this.npcs) {
      if (n.state === 'dead') fates[n.id] = 'dead';
      else if (n.state === 'buried') { const you = n.mineFall; fates[n.id] = 'dead'; if (you) { const e = this.events.find((q) => q.victim === n.id && q.type !== 'gift' && q.type !== 'toll'); if (e) e.type = 'ice'; else this.events.push({ type: 'ice', victim: n.id, seen: [], mark: 'filed' }); } }
      else if (n.state === 'down') { const ok = Math.random() < 0.6; fates[n.id] = ok ? 'home' : 'dead'; const e = this.events.find((q) => q.victim === n.id && q.type === 'down'); if (!ok && e) e.type = 'kill'; }
      else fates[n.id] = 'home';
    }
    const rep = { how, via: via?.ch, day: S.day, haul: [], coin: 0, places: this.gain.places.slice(), lost: [], killer: null };
    if (how === 'home') { for (const it of S.bag) { rep.haul.push(itemName(it)); } rep.value = S.bag.reduce((a, i) => a + itemCoin(i), 0); S.tally.best = Math.max(S.tally.best, rep.value); for (const it of S.bag) { if (it.t === 'special' || it.t === 'weapon') S.shelf.push(it); else S.thaw.push(it); } S.bag = []; for (const w of S.eq) if (w) w.trips = (w.trips || 0) + 1; }
    else {
      S.tally.deaths++; const k = p.lastBy && p.lastBy.state !== 'dead' ? p.lastBy : null, lost = []; let keep = S.eq.findIndex((w) => w && w.uid === S.keep); if (keep < 0) keep = S.eq.findIndex((w) => w);
      S.eq = S.eq.map((w, i) => { if (!w || i === keep) return w; w.was = true; lost.push(weaponItem(w)); return null; }); const best = lost.filter((l) => FRAMES[l.w.frame].ammo && l.w.frame !== 'knives').sort((a, b) => stats(b.w).dmg - stats(a.w).dmg)[0];
      const heir = k ? k.p : S.crews.people.filter((q) => q.alive && q.rank < 2).sort(() => Math.random() - 0.5)[0];
      if (best && heir && fates[heir.id] !== 'dead') { lost.splice(lost.indexOf(best), 1); best.w.notches.push(heir.name); heir.stolen = best.w; heir.record += 4; rep.killer = { name: heir.name, w: weaponName(best.w), you: !!k }; }
      rep.lost = lost.map(itemName).concat(S.bag.map(itemName)); const i = this.grid.at(p.x, p.z); if (lost.length + S.bag.length) S.lost = [{ i, items: lost.concat(S.bag), day: S.day }]; S.bag = []; for (const a in S.ammo) for (const q in S.ammo[a]) if (a !== 'stone') S.ammo[a][q] = Math.floor(S.ammo[a][q] * 0.5); S.hp = 55; S.cur = Math.max(0, keep);
    }
    S.tally.trips++; rep.events = this.events; rep.fates = fates; if (this.sleeper?.seen) S.seen.hearth = S.day; this.app.home(rep);
  }
  dispose() { this.city.dispose(); this.ice.dispose(); this.fx.dispose(); for (const n of this.npcs) n.dispose(); this.player.dispose(); this.scene.traverse((o) => { if (o.material && o.material.dispose && !o.material.userData.keep) o.material.dispose(); }); }
}
