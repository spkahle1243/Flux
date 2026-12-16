// People and the things they carry. Read by outline: wide hats, black hoods, one red scarf.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { solidMat } from './shaders.js';
import { hash } from '../core/math.js';

const SKIN = [0xe0b593, 0xc98f68, 0x8f5f40, 0xf0cdb0, 0x6f4630];
const cache = {};
const G = (k, f) => (cache[k] ||= (() => { const g = new Geo(); f(g); return g.build(); })());

export function weaponGeo(frame, parts = {}) {
  const k = 'w' + frame + (parts.sight || '') + (parts.fitting || '') + (parts.grip || '') + (parts.action || '');
  return G(k, (s) => {
    const W = 0x7a4f30, D = 0x2b3138, B = 0xb9c4cc, C = 0x4f9a80, BR = 0xc39a4a, bone = 0xe6dcc6, g = parts.grip === 'bone' ? bone : W;
    const stock = (z) => { if (parts.grip === 'stock') s.box(0, -0.06, z + 0.2, 0.05, 0.13, 0.36, W, { t: 0.9 }); else if (parts.grip === 'folding') { s.box(0, -0.05, z + 0.16, 0.02, 0.02, 0.3, D); s.box(0, -0.1, z + 0.3, 0.03, 0.12, 0.02, D); } s.box(0, -0.13, z, 0.04, 0.14, 0.06, g); };
    const sight = (z, y) => { if (parts.sight === 'spyglass') { s.at(0, y + 0.05, z, 0, Math.PI / 2); s.cyl(0, -0.14, 0, 0.032, 0.026, 0.28, 8, BR); s.off(); } else if (parts.sight === 'peep') s.box(0, y, z, 0.012, 0.06, 0.03, BR); };
    const barrel = (z0, len, r, c) => { s.at(0, 0, z0, 0, -Math.PI / 2); s.cyl(0, 0, 0, r, r * 0.92, len, 8, c); s.off(); if (parts.fitting === 'muffler') { s.at(0, 0, z0 - len, 0, -Math.PI / 2); s.cyl(0, 0, 0, r * 1.8, r * 1.7, 0.2, 8, D); s.off(); } if (parts.fitting === 'blade') s.box(0, -0.05, z0 - len - 0.06, 0.012, 0.045, 0.26, B); if (parts.fitting === 'lantern') s.box(0, -0.075, z0 - len * 0.7, 0.05, 0.06, 0.08, 0xffb75a, { e: 2 }); if (parts.fitting === 'reel') s.cyl(0.05, -0.05, z0 - 0.1, 0.05, 0.05, 0.03, 8, BR); };
    if (frame === 'bow' || frame === 'storm') { // held upright; string towards the shooter
      const n = 7, L = 0.62; for (let i = 0; i < n; i++) { const a = -1 + (i / n) * 2, b = -1 + ((i + 1) / n) * 2, f = (t) => [-0.16 * (1 - t * t) + (Math.abs(t) > 0.8 ? (Math.abs(t) - 0.8) * -0.35 : 0), t * L]; const [z0, y0] = f(a), [z1, y1] = f(b); s.at(0, (y0 + y1) / 2, (z0 + z1) / 2, 0, Math.atan2(z1 - z0, y1 - y0)); s.box(0, -0.1, 0, 0.032, 0.2, 0.04, i === 3 ? g : frame === 'storm' ? C : W); s.off(); }
      s.box(0, -L, 0.0, 0.006, L * 2, 0.006, 0xeee6d2); if (frame === 'storm') { s.box(0.03, 0.02, 0, 0.05, 0.14, 0.14, BR); s.box(0.03, 0.16, 0.02, 0.05, 0.1, 0.1, D); }
    } else if (frame === 'xbow') { s.box(0, -0.03, -0.12, 0.055, 0.07, 0.72, W); for (const a of [-1, 1]) { s.at(a * 0.19, 0.0, -0.4, a * -0.32); s.box(0, 0, 0, 0.36, 0.035, 0.05, B); s.off(); } s.box(0, 0.015, -0.24, 0.66, 0.006, 0.006, 0xeee6d2); if (parts.action === 'repeating') s.box(0, 0.04, -0.12, 0.06, 0.14, 0.24, D); if (parts.action === 'lever') s.box(0, -0.12, 0.06, 0.02, 0.1, 0.12, B); stock(0.16); sight(-0.05, 0.05); }
    else if (frame === 'air' || frame === 'whisper') { s.box(0, -0.05, -0.02, 0.055, 0.08, 0.4, W); barrel(-0.18, frame === 'whisper' ? 0.85 : 0.55, 0.02, D); s.at(0, -0.075, -0.16, 0, -Math.PI / 2); s.cyl(0, 0, 0, 0.042, 0.042, 0.34, 9, C); s.off(); if (parts.action === 'repeating') s.cyl(0, 0.02, -0.05, 0.05, 0.05, 0.05, 8, BR); stock(0.14); sight(-0.06, 0.03); }
    else if (frame === 'line' || frame === 'silent') { s.box(0, -0.05, -0.04, 0.08, 0.1, 0.5, W); barrel(-0.26, 0.3, 0.035, frame === 'silent' ? C : B); s.at(-0.09, -0.03, 0, 0, 0, Math.PI / 2); s.cyl(0, 0, 0, 0.1, 0.1, 0.06, 12, BR); s.cyl(0, -0.01, 0, 0.12, 0.12, 0.015, 12, D); s.off(); if (frame === 'silent') { s.at(0, 0.07, 0.1, 0, -Math.PI / 2); s.cyl(0, 0, 0, 0.04, 0.04, 0.3, 8, C); s.off(); } stock(0.2); sight(-0.1, 0.05); }
    else if (frame === 'pistol') { s.box(0, -0.03, 0.0, 0.045, 0.06, 0.22, W); s.at(0, -0.05, 0.12, 0, 0.5); s.box(0, -0.12, 0, 0.042, 0.16, 0.06, g); s.off(); barrel(-0.06, 0.3, 0.022, D); s.box(0.03, 0.02, 0.05, 0.02, 0.06, 0.05, BR); sight(0, 0.02); }
    else if (frame === 'scatter') { s.box(0, -0.05, 0, 0.07, 0.08, 0.34, W); s.at(-0.022, 0, 0, 0); s.off(); for (const a of [-0.023, 0.023]) { s.at(a, 0, -0.14, 0, -Math.PI / 2); s.cyl(0, 0, 0, 0.023, 0.021, 0.5, 8, D); s.off(); } if (parts.fitting && parts.fitting !== 'none') barrel(-0.14, 0.5, 0.01, D); stock(0.14); sight(0, 0.03); }
    else if (frame === 'steam') { s.at(0, 0, 0.22, 0, -Math.PI / 2); s.cyl(0, 0, 0, 0.13, 0.13, 0.36, 10, C); s.cyl(0, 0.36, 0, 0.13, 0.07, 0.1, 10, BR); s.cyl(0, 0.46, 0, 0.065, 0.085, 0.4, 10, D); s.off(); s.box(0, -0.2, 0.06, 0.05, 0.12, 0.08, g); s.box(0, 0.12, -0.02, 0.04, 0.1, 0.04, BR); s.box(0, 0.1, -0.2, 0.05, 0.03, 0.2, W); }
    else if (frame === 'fork') { s.box(0, -0.2, 0, 0.04, 0.2, 0.04, BR); s.box(0, 0, 0, 0.16, 0.03, 0.03, 0xdfe9ef); for (const a of [-0.07, 0.07]) s.box(a, 0.02, 0, 0.02, 0.3, 0.02, 0xdfe9ef, { e: 0.35 }); }
    else if (frame === 'sling') { s.at(0, 0, 0, 0, -0.5); s.box(0, -0.5, 0, 0.035, 1.1, 0.035, W); s.box(0, 0.6, 0.05, 0.02, 0.02, 0.14, 0xc9b48a); s.box(0, 0.56, 0.13, 0.09, 0.03, 0.08, 0x6b4a3a); s.off(); }
    else if (frame === 'knives') { s.box(0, -0.06, 0, 0.025, 0.12, 0.03, g); s.box(0, 0.06, 0, 0.012, 0.18, 0.04, B, { t: 0.4 }); }
  });
}
export const boltGeo = (kind, col) => G('b' + kind + col, (s) => {
  if (kind === 'shaft') { s.at(0, 0, 0, 0, -Math.PI / 2); s.cyl(0, -0.35, 0, 0.009, 0.009, 0.7, 4, 0xb58a5a); s.cyl(0, 0.35, 0, 0.022, 0.002, 0.07, 4, 0xcfd8de); s.off(); s.box(0, -0.03, 0.29, 0.005, 0.06, 0.12, col); s.box(0, 0, 0.29, 0.06, 0.005, 0.12, col); }
  else if (kind === 'harpoon') { s.at(0, 0, 0, 0, -Math.PI / 2); s.cyl(0, -0.4, 0, 0.016, 0.016, 0.8, 6, 0x8fa3b5); s.cyl(0, 0.4, 0, 0.05, 0.002, 0.14, 4, 0xe4ebf0); s.off(); s.box(0, 0, 0.36, 0.08, 0.02, 0.05, col); }
  else if (kind === 'knife') { s.box(0, -0.02, -0.06, 0.012, 0.04, 0.2, 0xcfd8de); s.box(0, -0.02, 0.09, 0.02, 0.03, 0.1, 0x4c3524); }
  else if (kind === 'stone') s.ball(0, 0, 0, 0.055, 0x7d8790, { d: 0 }); else if (kind === 'steam') s.ball(0, 0, 0, 0.22, 0xffffff, { e: 0.8 }); else s.ball(0, 0, 0, 0.022, 0xe8edf2, { d: 0, e: 0.5 });
});

// crew: 'toll' | 'pie' | 'you' | 'ansa' | 'town'
export class Figure {
  constructor(kind, look = 1, rank = 0, gear = {}) {
    this.g = new THREE.Group(); this.mat = solidMat({ frost: 0.12, own: true }); this.mat.side = THREE.DoubleSide; this.kind = kind;
    const skin = SKIN[Math.floor(hash(look, 1) * SKIN.length)], you = kind === 'you', toll = kind === 'toll', pie = kind === 'pie', ansa = kind === 'ansa';
    const coat = you ? 0x39536b : toll ? [0xb97a24, 0xc4862c, 0xa56a20][look % 3] : pie ? [0x1b2437, 0x232d42, 0x161d2c][look % 3] : ansa ? 0x6f4a63 : [0x6b5a48, 0x54665e, 0x7a4f45][look % 3], dark = you ? 0x22303e : toll ? 0x4a3620 : 0x12182a, scarf = you ? 0xd8402c : toll ? 0x5b2f1c : pie ? 0xeef2f5 : ansa ? 0xd9b45a : 0x8a8f94;
    const boot = 0x2a211b, leather = 0x6b4a31, fat = 0.92 + hash(look, 2) * 0.22;
    const key = [kind, look % 997, rank, gear.helmet ? 1 : 0].join();
    const body = G('body' + key, (s) => {
      s.cyl(0, 0.5, 0, 0.31 * fat, 0.22 * fat, 0.42, 9, coat); s.cyl(0, 0.92, 0, 0.225 * fat, 0.25 * fat, 0.34, 9, coat); s.cyl(0, 1.26, 0, 0.25 * fat, 0.13, 0.17, 9, coat); s.cyl(0, 0.89, 0, 0.245 * fat, 0.245 * fat, 0.07, 9, leather); s.box(0, 0.89, -0.23 * fat, 0.07, 0.08, 0.03, 0xc39a4a);
      s.box(0, 0.52, -0.25 * fat, 0.03, 0.72, 0.03, dark);
      s.cyl(0, 1.37, 0, 0.17, 0.15, 0.12, 9, scarf); if (you) { s.box(0.1, 1.0, 0.2, 0.13, 0.42, 0.04, scarf); s.box(-0.02, 1.12, 0.21, 0.12, 0.3, 0.04, 0xb8331f); } else if (pie) s.box(0.12, 1.02, -0.21, 0.11, 0.36, 0.04, scarf);
      if (you) { s.box(0, 0.86, 0.26, 0.4, 0.48, 0.2, leather); s.box(0, 1.34, 0.26, 0.5, 0.13, 0.15, 0x8c8f7a); s.box(0, 1.1, 0.37, 0.26, 0.2, 0.06, 0x573a26); } else if (!ansa && rank < 2) { s.box(0, 0.9, 0.25, 0.36, 0.4, 0.17, 0x57483a); s.box(0, 1.3, 0.25, 0.44, 0.1, 0.13, 0x8a8064); }
      if (rank === 1) s.cyl(0.29, 1.12, 0, 0.1, 0.1, 0.09, 7, toll ? 0xf4e2b8 : 0x8fb8d8);
      if (rank >= 2) { for (const a of [-1, 1]) s.box(a * 0.27, 1.27, 0, 0.2, 0.09, 0.24, toll ? 0xe8c25a : 0xdfe6ec); s.quad([-0.26, 1.36, 0.2], [0.26, 1.36, 0.2], [0.36, 0.35, 0.36], [-0.36, 0.35, 0.36], rank === 3 ? (toll ? 0x7a1f1a : 0xdfe6ec) : dark); }
    });
    const head = G('head' + key, (s) => {
      s.ball(0, 0.12, 0, 0.125, skin, { sy: 1.15 }); s.box(0, 0.11, -0.125, 0.035, 0.05, 0.04, skin); for (const a of [-0.045, 0.045]) s.box(a, 0.145, -0.117, 0.022, 0.022, 0.012, 0x15181c);
      if (hash(look, 5) < 0.35 && !you && !ansa) s.box(0, 0.02, -0.09, 0.14, 0.09, 0.08, [0x3a2a20, 0x8a8f94, 0x7a4a2a][look % 3]);
      if (gear.helmet) { s.ball(0, 0.17, 0.005, 0.155, 0x8f9ba6, { sy: 0.95 }); s.box(0, 0.12, -0.14, 0.04, 0.12, 0.03, 0x8f9ba6); }
      else if (you) { s.ball(0, 0.16, 0.02, 0.152, 0x2f4558, { sy: 1.0 }); s.cyl(0, 0.16, 0.0, 0.16, 0.158, 0.06, 10, 0xd9d2c0); s.box(0, 0.2, -0.13, 0.2, 0.05, 0.05, 0xc39a4a); for (const a of [-0.05, 0.05]) s.box(a, 0.2, -0.155, 0.075, 0.055, 0.02, 0x7fd6de, { e: 0.3 }); }
      else if (toll) { s.cyl(0, 0.2, 0, 0.31, 0.3, 0.025, 12, 0x5d4226); s.cyl(0, 0.22, 0, 0.145, 0.125, rank === 3 ? 0.3 : 0.15, 10, 0x6b4c2c); s.cyl(0, 0.225, 0, 0.15, 0.15, 0.04, 10, rank >= 2 ? 0xe8c25a : 0x3a2818); if (rank === 3) s.box(0.12, 0.3, 0, 0.02, 0.28, 0.07, 0xb3402f); }
      else if (pie) { s.ball(0, 0.15, 0.03, 0.17, dark, { sy: 1.15 }); s.box(0, 0.12, -0.11, 0.2, 0.2, 0.03, skin); for (const a of [-0.045, 0.045]) s.box(a, 0.145, -0.13, 0.024, 0.024, 0.012, 0x15181c); s.at(0.1, 0.28, 0.05, 0, 0.5, -0.4); s.box(0, 0, 0, 0.03, rank >= 2 ? 0.4 : 0.24, 0.06, 0xeef2f5); s.off(); if (rank === 3) { s.at(-0.1, 0.28, 0.05, 0, 0.5, 0.4); s.box(0, 0, 0, 0.03, 0.4, 0.06, 0xeef2f5); s.off(); } }
      else if (ansa) { s.ball(0, 0.17, 0.03, 0.15, 0xe2e2e2, { sy: 0.95 }); s.ball(0, 0.22, 0.14, 0.07, 0xe2e2e2, { d: 0 }); } else s.ball(0, 0.18, 0.01, 0.145, [0x7a3f36, 0x3f5a6a, 0x6a6a52][look % 3], { sy: 0.85 });
    });
    const arm = G('arm' + coat, (s) => { s.cyl(0, -0.32, 0, 0.06, 0.085, 0.34, 7, coat); s.cyl(0, -0.56, 0, 0.05, 0.062, 0.25, 7, coat); s.ball(0, -0.6, 0, 0.055, 0x3a2c22, { d: 0 }); });
    const leg = G('leg' + dark, (s) => { s.cyl(0, -0.45, 0, 0.075, 0.1, 0.45, 7, dark); s.cyl(0, -0.8, 0, 0.08, 0.085, 0.36, 7, boot); s.box(0, -0.8, -0.06, 0.14, 0.09, 0.24, boot); });
    const M = (g, p) => { const m = new THREE.Mesh(g, this.mat); p.add(m); return m; };
    this.hips = new THREE.Group(); this.g.add(this.hips); M(body, this.hips);
    this.head = new THREE.Group(); this.head.position.y = 1.44; this.hips.add(this.head); M(head, this.head);
    this.aL = new THREE.Group(); this.aR = new THREE.Group(); this.aL.position.set(-0.28 * fat, 1.33, 0); this.aR.position.set(0.28 * fat, 1.33, 0); M(arm, this.aL); M(arm, this.aR); this.hips.add(this.aL, this.aR);
    this.lL = new THREE.Group(); this.lR = new THREE.Group(); this.lL.position.set(-0.11, 0.82, 0); this.lR.position.set(0.11, 0.82, 0); M(leg, this.lL); M(leg, this.lR); this.g.add(this.lL, this.lR);
    this.hold = new THREE.Group(); this.hips.add(this.hold); this.weapon = null; this.phase = look % 7; this.down = 0; this.recoil = 0;
    if (gear.shield) { this.shield = M(G('shield' + kind, (s) => { s.box(0, -0.55, 0, 0.62, 1.1, 0.05, toll ? 0x8a5a2a : 0x2c3a52); s.box(0, -0.5, -0.03, 0.1, 1.0, 0.05, toll ? 0xe8c25a : 0xeef2f5); s.box(0, -0.06, -0.03, 0.6, 0.1, 0.05, 0x9aa6b0); }), this.hips); this.shield.position.set(-0.12, 1.08, -0.42); }
  }
  arm(frame, parts) { if (this.weapon) this.hold.remove(this.weapon); this.weapon = null; this.frame = frame; if (!frame) return; this.weapon = new THREE.Mesh(weaponGeo(frame, parts), this.mat); this.hold.add(this.weapon); }
  // sp: ground speed, aim 0..1, pitch, draw 0..1
  pose(dt, { sp = 0, aim = 0, pitch = 0, draw = 0, crouch = 0, down = 0, air = false, work = false }) {
    this.phase += dt * (2.2 + sp * 1.95); this.recoil = Math.max(0, this.recoil - dt * 6);
    const s = Math.sin(this.phase * 1.6), am = Math.min(0.85, sp * 0.16), idle = Math.sin(this.phase * 0.9) * 0.012;
    this.down += (down - this.down) * Math.min(1, dt * 7);
    this.lL.rotation.x = air ? -0.5 : s * am - crouch * 0.9; this.lR.rotation.x = air ? 0.35 : -s * am + crouch * 0.35;
    this.hips.position.y = -crouch * 0.34 + Math.abs(Math.cos(this.phase * 1.6)) * am * 0.06 + idle; this.hips.rotation.x = -am * 0.12 - crouch * 0.22; this.lL.position.y = this.lR.position.y = 0.82 - crouch * 0.3;
    this.head.rotation.x = aim * pitch * 0.7 + crouch * 0.2;
    const bow = this.frame === 'bow' || this.frame === 'storm', up = Math.PI / 2 + pitch, rc = this.recoil * 0.25;
    if (work) { this.aR.rotation.set(1.1 + Math.sin(this.phase * 5) * 0.2, 0, 0); this.aL.rotation.set(1.0 - Math.sin(this.phase * 5) * 0.2, 0, 0); }
    else if (bow) { this.aL.rotation.set(aim * (up + rc) - (1 - aim) * s * am * 0.8 + (1 - aim) * 0.15, 0, aim * -0.05); this.aR.rotation.set(aim * (up * 0.98) + (1 - aim) * s * am * 0.8, aim * draw * 0.9, 0); }
    else { this.aR.rotation.set(aim * (up + rc) + (1 - aim) * (0.55 + s * am * 0.3), 0, aim * 0.12); this.aL.rotation.set(aim * (up * 0.96 + rc) + (1 - aim) * (0.55 - s * am * 0.3), 0, aim * -0.5 + (1 - aim) * -0.2); }
    if (this.weapon) { const side = bow ? this.aL : this.aR, r = side.rotation, L = 0.6; this.hold.position.set(side.position.x + (bow ? 0 : aim * -0.1), side.position.y - Math.cos(r.x) * L, side.position.z - Math.sin(r.x) * L); this.hold.rotation.set(r.x - Math.PI / 2 + (bow ? (1 - aim) * 0.7 : (1 - aim) * -0.35), bow ? (1 - aim) * 0.7 : (1 - aim) * 0.5, bow ? (1 - aim) * 0.6 : 0); }
    this.g.children.forEach((c) => c); this.g.rotation.z = this.down * 1.5; this.g.position.y += this.down * 0.16;
  }
  dispose() { this.mat.dispose(); }
}
