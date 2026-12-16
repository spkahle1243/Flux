// Flux. One loop, two places: the Crown above and the city below.
import * as THREE from 'three';
import { Input } from './core/input.js';
import { startAudio, setVol, sfx } from './core/audio.js';
import { UI } from './ui/ui.js';
import { Post } from './render/post.js';
import { Run } from './game/run.js';
import { Crown } from './game/crown.js';
import { S, setS, newGame, load, hasSave, save, thawSlots, shelfMax, stow, hasRoom, addAmmo } from './game/state.js';
import { settle, attitude } from './sim/crews.js';
import { mat, rollPart, itemName, special } from './data/items.js';
import { rng, clamp } from './core/math.js';
const $ = (id) => document.getElementById(id), STEP = 1 / 60;
class App {
  constructor() {
    this.canvas = $('view'); this.R = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' }); this.R.toneMapping = THREE.ACESFilmicToneMapping; this.R.toneMappingExposure = 1.12;
    this.post = new Post(); this.cam = new THREE.PerspectiveCamera(66, 1, 0.1, 5200); this.input = new Input(this.canvas); this.ui = new UI(this); this.mode = 'home'; this.world = null; this.acc = 0; this.last = 0; this.titled = true; this.scale = 1; this.slowT = 0; this.ft = 16;
    addEventListener('resize', () => this.resize()); addEventListener('pointerdown', () => startAudio(), { once: false, passive: true }); addEventListener('keydown', () => startAudio(), { once: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'run' && !this.ui.open && !this.titled) this.ui.pause(); });
    this.touch();
  }
  resize() { const q = S?.set.q || 'auto', cap = q === 'high' ? 2 : q === 'low' ? 0.75 : 1.5, dpr = Math.min(devicePixelRatio || 1, cap) * (q === 'auto' ? this.scale : 1); this.R.setPixelRatio(dpr); this.R.setSize(innerWidth, innerHeight, false); this.post.on = q !== 'low' && !(q === 'auto' && this.plain); if (this.post.on) this.post.size(Math.floor(innerWidth * dpr), Math.floor(innerHeight * dpr)); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); if (this.world?.fx) this.world.fx.mat.uniforms.uH.value = innerHeight * dpr * 0.9; }
  draw(scene, cam) { this.post.render(this.R, scene, cam, this.mode === 'home' ? 1 : 0); }
  fade(text, fn) { const f = $('fade'); f.textContent = text; f.classList.add('on'); this.hold = true; setTimeout(() => { fn(); this.resize(); this.acc = 0; this.last = performance.now(); this.hold = false; this.frame(performance.now(), true); setTimeout(() => f.classList.remove('on'), 120); }, 480); }
  swap(w, mode) { const old = this.world; this.world = w; this.mode = mode; document.body.classList.toggle('athome', mode === 'home'); if (old) old.dispose(); this.ui.weapon(); this.ui.cl = null; }
  start() { this.titled = false; $('title').classList.remove('on'); setVol(S.set.vol); this.fade('The Crown', () => { this.swap(new Crown(this), 'home'); this.go(); if (!S.tut.intro) { S.tut.intro = 1; this.ui.toast('Your house is behind you. The glowing shaft goes down.', 'big'); this.ui.toast('Check your shelves first. A powder pistol is waiting there.'); } }); }
  go() { $('touch').classList.add('on'); if (!this.ui.open) { this.input.on = true; this.input.flush(); this.input.lock(); } }
  title() { this.titled = true; $('touch').classList.remove('on'); this.input.on = false; this.input.unlock(); const t = $('title'); t.classList.add('on'); const o = t.querySelector('.opts'); o.innerHTML = ''; const b = (n, f, c = '') => { const e = document.createElement('button'); e.className = 'btn ' + c; e.textContent = n; e.onclick = () => { startAudio(); sfx('click'); f(); }; o.append(e); return e; };
    if (hasSave()) { b(`Continue, day ${S.day}`, () => this.start(), 'main'); let sure = false; const n = b('New game', () => { if (!sure) { sure = true; n.textContent = 'Erase day ' + S.day + ' and start over?'; return; } newGame(); save(); this.start(); }); } else b('Start', () => { newGame(); save(); this.start(); }, 'main'); b('How to play', () => this.ui.how()); }
  descend() { save(); this.fade('Down', () => { this.swap(new Run(this), 'run'); this.world.player.equip(S.cur, true); this.go(); this.ui.tip('first', 'Search buildings for salvage, then come back to this shaft. The ice is your clock.'); }); }
  rebuildHome() { const p = this.world.player, at = [p.x, p.z, p.yaw]; this.swap(new Crown(this), 'home'); Object.assign(this.world.player, { x: at[0], z: at[1], yaw: at[2] }); this.resize(); }
  // The trip is over. People talk, salvage thaws, a day passes.
  home(rep) {
    const news = settle(S.crews, { day: S.day, seed: S.seed, events: rep.events, fates: rep.fates }); if (rep.places.length) S.coin += rep.places.length * 5;
    S.day++; S.restless = Math.max(0, S.restless - 6); const r = rng(S.seed * 11 + S.day * 37), thawed = []; let n = thawSlots(); while (n-- > 0 && S.thaw.length && (S.shelf.length < shelfMax() || S.thaw[0].t === 'mat')) { const it = S.thaw.shift(); thawed.push({ ...it }); stow(S.shelf, it); }
    if (hasRoom('rack')) addAmmo('shaft', 'plain', 5); if (hasRoom('bunk')) { const it = r.pick([() => mat('powder', 2), () => mat('pitch', 2), () => mat('steel', 3), () => rollPart(r, 2)])(); stow(S.shelf, it); rep.extra = `Someone from the bunkhouse left something on your shelf: ${itemName(it).toLowerCase()}.`; } if (rep.how !== 'dead') S.hp = 100; else S.hp = Math.max(S.hp, 70);
    if (S.eq[S.cur] == null) S.cur = Math.max(0, S.eq.findIndex(Boolean)); save();
    this.fade({ home: 'Up', dead: 'Dark', slept: 'Morning' }[rep.how], () => { this.swap(new Crown(this), 'home'); this.go(); this.ui.report(rep, news, thawed); });
  }
  frame(now, force) {
    if (!force) requestAnimationFrame((t) => this.frame(t)); if (this.hold && !force) return; const w = this.world; if (!w) return;
    let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (dt <= 0) dt = STEP; const I = this.input;
    if (this.titled) { w.time += dt; this.titleCam(w, now / 1000); w.drift?.(dt); w.fx?.update(dt); this.ui.frame(dt); return; }
    if (!this.ui.open) {
      this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 6) { this.acc -= STEP; this.tick(STEP, I, w); if (this.world !== w || this.ui.open || this.hold) { this.acc = 0; break; } } if (n >= 6) this.acc = 0;
    }
    if (this.world !== w || this.hold) return;
    w.render(this.R, dt); this.ui.frame(dt); this.adapt(dt);
  }
  tick(dt, I, w) {
    if (I.hit('pause')) { this.ui.pause(); return; } if (I.hit('bag')) { this.ui.bag(); return; } if (I.hit('map')) { if (this.mode === 'run') this.ui.map(); else this.ui.board(); return; }
    if (this.ui.lootO) { if (I.hit('use')) this.ui.lootAll(); for (const [a, n] of [['s1', 0], ['s2', 1], ['s3', 2]]) I.hit(a) && n; }
    w.update(dt, I);
  }
  // Lose pixels before losing frames.
  adapt(dt) { this.ft = this.ft * 0.95 + dt * 1000 * 0.05; this.slowT += dt; if ((S.set.q || 'auto') !== 'auto' || this.slowT < 2) return; if (this.ft > 30 && this.scale <= 0.62 && !this.plain) { this.plain = true; this.slowT = 0; this.resize(); } else if (this.ft > 24 && this.scale > 0.5) { this.scale = Math.max(0.5, this.scale - 0.12); this.slowT = 0; this.resize(); } else if (this.ft < 15 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.06); this.slowT = -4; this.resize(); } }
  titleCam(w, t) { const c = this.cam; c.position.set(15 + Math.sin(t * 0.06) * 3, 12.5, 2); c.lookAt(47, -1.5, 58); if (Math.abs(c.fov - 52) > 0.1) { c.fov = 52; c.updateProjectionMatrix(); } w.player.fig.g.position.set(41, 0, 47); w.player.fig.g.rotation.y = -2.6; w.player.fig.pose(0.016, {}); w.player.vm.visible = false; const P = w.player; P.cam = c.position; const r = P.camera; P.camera = () => {}; w.render(this.R, 0.016); P.camera = r; for (const q of w.people) { q.f.g.position.y = 0; q.f.pose(0.016, {}); } w.tubes.forEach((q, i) => { q.rotation.z = Math.sin(t * 1.3 + i) * 0.04; }); w.flags.forEach((m, i) => { m.rotation.x = Math.sin(t * 4 + i * 1.7) * 0.5; }); if (Math.random() < 0.5) w.fx.add(40 + Math.random() * 34, 6 + Math.random() * 8, 24 + Math.random() * 40, 1.4, -1, 0.4, 6, 0.06, [1, 1, 1], 0, 0, 0.8); }
  touch() {
    const I = this.input, knob = $('knob'), L = $('zl'), Z = $('zr'); let lid = null, ox = 0, oy = 0, rid = null, rx = 0, ry = 0;
    L.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; if (lid !== null) return; lid = t.identifier; ox = t.clientX; oy = t.clientY; knob.style.display = 'block'; knob.style.left = ox + 'px'; knob.style.top = oy + 'px'; }, { passive: false });
    L.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === lid) { let dx = (t.clientX - ox) / 52, dy = (t.clientY - oy) / 52; const l = Math.hypot(dx, dy); I.sprint = l > 1.35 && dy < -0.5; if (l > 1) { dx /= l; dy /= l; } I.mx = dx; I.mz = -dy; knob.firstChild.style.transform = `translate(${dx * 36}px,${dy * 36}px)`; } }, { passive: false });
    const le = (e) => { for (const t of e.changedTouches) if (t.identifier === lid) { lid = null; I.mx = I.mz = 0; I.sprint = false; knob.style.display = 'none'; knob.firstChild.style.transform = ''; } }; L.addEventListener('touchend', le); L.addEventListener('touchcancel', le);
    const look = (el) => { let id = null; el.addEventListener('touchstart', (e) => { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; rx = t.clientX; ry = t.clientY; }, { passive: false }); el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) { I.dx += (t.clientX - rx) * 2.6; I.dy += (t.clientY - ry) * 2.6; rx = t.clientX; ry = t.clientY; } }, { passive: false }); const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) id = null; }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); }; look(Z); look($('tF'));
    const btn = (id, d, u) => { const b = $(id); b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); d(b); }, { passive: false }); b.addEventListener('touchend', (e) => { e.preventDefault(); u?.(b); }); b.addEventListener('touchcancel', () => u?.(b)); };
    btn('tF', () => { I.fire = true; }, () => { I.fire = false; }); btn('tA', (b) => { I.aim = !I.aim; b.classList.toggle('act', I.aim); }); btn('tU', () => { I.edge.add('use'); I.useHeld = true; }, () => { I.useHeld = false; }); for (const [i, a] of [['tJ', 'jump'], ['tC', 'crouch'], ['tR', 'reload'], ['tW', 'next'], ['tP', 'payload'], ['tV', 'view'], ['tB', 'bag'], ['tM', 'map'], ['tE', 'pause'], ['tL', 'lantern']]) btn(i, () => I.edge.add(a));
  }
}
const boot = () => {
  if (!load()) newGame(); let app; try { app = new App(); } catch (e) { $('fade').textContent = 'This browser could not start 3D graphics. Try Chrome, Edge, Safari or Firefox with hardware acceleration on.'; console.error(e); return; }
  window.FLUX = { app, get S() { return S; }, load: (t) => { if (load(t)) app.start(); } }; app.resize(); app.swap(new Crown(app), 'home'); app.resize(); app.title(); app.last = performance.now(); requestAnimationFrame((t) => app.frame(t)); setTimeout(() => $('fade').classList.remove('on'), 250);
};
setTimeout(boot, 30);
