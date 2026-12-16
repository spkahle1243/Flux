// The ice listens. Noise adds stress; stress past the limit brings the ceiling down.
import * as THREE from 'three';
import { CELL, K, DX, DZ } from '../world/grid.js';
import { clamp, hash } from '../core/math.js';
import { Geo } from '../render/geo.js';
import { solidMat } from '../render/shaders.js';
import { sfx } from '../core/audio.js';
export const iceState = (s) => (s >= 0.75 ? 'weeping' : s >= 0.45 ? 'white' : 'blue');
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
export class Ice {
  constructor(run) {
    this.run = run; this.L = run.L; this.g = run.L.grid; this.falls = []; this.late = []; this.rubble = []; this.last = {}; this.dirty = true; this.tick = 0;
    const geo = new Geo(); geo.ball(0, 0, 0, 0.5, 0x9fd2de, { d: 0 }); this.max = 420;
    this.mesh = new THREE.InstancedMesh(geo.build(), solidMat({ frost: 0.7 }), this.max); this.mesh.count = 0; this.mesh.frustumCulled = false; run.scene.add(this.mesh); this.chunks = [];
  }
  // loud: 0..1.3, about how far a street can hear it
  noise(x, y, z, loud, by = null) {
    const g = this.g, R = 5 + loud * 20, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), n = Math.ceil(R / CELL), src = g.at(x, z);
    if (loud < 0.04) return;
    const indoors = src >= 0 && g.bld[src] ? 0.45 : 1;
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
      if (!g.inside(cx + a, cz + b)) continue; const i = g.i(cx + a, cz + b);
      if (g.kind[i] === K.ICE || g.bld[i] || g.kind[i] === K.HEARTH) continue;
      const d = Math.hypot(g.cx(i) - x, Math.min(9.5, g.ceil[i] - y) * 0.35, g.cz(i) - z); // tall caverns carry sound as well as low ones if (d > R) continue;
      let add = loud * 1.02 * Math.pow(1 - d / R, 3.6) * indoors; if (g.stress[i] < 0.45) add *= 0.4;
      this.add(i, add, by);
    }
  }
  add(i, v, by) {
    const g = this.g; if (g.brace[i] > 0) v *= 0.08;
    const was = g.stress[i]; g.stress[i] = Math.min(1.2, was + v); if (v > 0.004) this.dirty = true; if (by && v > 0.02) this.last[i] = by;
    if (was < 0.45 && g.stress[i] >= 0.45 || was < 0.75 && g.stress[i] >= 0.75) sfx('creak', 1, { x: g.cx(i), y: g.ceil[i], z: g.cz(i) });
    if (g.stress[i] >= 1) this.start(i);
  }
  start(i, by) {
    const g0 = this.g; if (this.falls.some((f) => f.i === i) || this.g.kind[i] === K.ICE || this.g.bld[i] || this.g.raise[i] > 0.5) return; if (by) this.last[i] = by;
    const tall = g0.ceil[i] - g0.floor[i] > 14; this.falls.push({ i, t: tall ? 0.75 : 1.35, tall }); sfx('crack', 1.1, { x: this.g.cx(i), y: this.g.ceil[i] - 2, z: this.g.cz(i) }); this.run.onWarn?.(i);
  }
  update(dt) {
    const g = this.g; this.tick += dt;
    for (let i = 0; i < g.brace.length; i++) if (g.brace[i] > 0) g.brace[i] -= dt;
    if (Math.random() < dt * 0.5) { const i = Math.floor(Math.random() * g.stress.length), p = this.run.player; if (g.stress[i] > 0.5 && Math.hypot(g.cx(i) - p.x, g.cz(i) - p.z) < 26) sfx(g.stress[i] > 0.75 ? 'drip' : 'creak', 0.6, { x: g.cx(i), y: g.ceil[i], z: g.cz(i) }); }
    for (const f of this.falls) {
      f.t -= dt; const x = g.cx(f.i), z = g.cz(f.i), c = g.ceil[f.i];
      if (f.t > 0) { if (Math.random() < dt * 40) this.run.fx.add(x + (Math.random() - 0.5) * 4, c - 0.2, z + (Math.random() - 0.5) * 4, 0, -2, 0, 1.2, 0.07, [0.8, 0.9, 0.95], 5); }
      else if (!f.done) { f.done = true; if (f.tall) { this.shed(f.i, 13); this.late.push({ i: f.i, t: 1.0 }); } else this.drop(f.i); }
    }
    this.falls = this.falls.filter((f) => !f.done);
    for (const l of this.late) { l.t -= dt; if (l.t <= 0) this.drop(l.i, true); } this.late = this.late.filter((l) => l.t > 0);
    let moving = false;
    for (const c of this.chunks) if (!c.rest) { moving = true; c.vy -= 22 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += dt * c.w; const fl = c.floor + c.s * 0.28; if (c.y < fl) { c.y = fl; if (c.vy < -5) { c.vy *= -0.22; c.vx *= 0.5; c.vz *= 0.5; c.w *= 0.5; } else c.rest = true; } }
    if (moving || this.redraw) { this.redraw = false; this.mesh.count = this.chunks.length; this.chunks.forEach((c, k) => { E.set(c.r, c.r * 0.7 + c.a, c.a); M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E), SC.set(c.s, c.s * 0.8, c.s)); this.mesh.setMatrixAt(k, M); }); this.mesh.instanceMatrix.needsUpdate = true; }
    if (this.dirty && this.tick > 0.08) { this.tick = 0; this.dirty = false; this.run.city.sync(); }
  }
  shed(i, n, shut = false) { const g = this.g, x = g.cx(i), z = g.cz(i), tall = g.ceil[i] - g.floor[i] > 14; g.raise[i] = 1; this.dirty = true; for (let k = 0; k < n; k++) { const s = 0.5 + Math.random() * (shut ? 1.7 : tall ? 1.5 : 1.0); if (this.chunks.length >= this.max) this.chunks.shift(); this.chunks.push({ x: x + (Math.random() - 0.5) * 3.4, y: g.ceil[i] + Math.random() * 2.5, z: z + (Math.random() - 0.5) * 3.4, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, vy: tall ? -17 : -2, w: Math.random() * 5, r: Math.random() * 6, a: Math.random() * 6, s, floor: g.floor[i] + (shut ? Math.random() * 2.4 : 0), i }); } }
  drop(i, shed) {
    const g = this.g, L = this.L, x = g.cx(i), z = g.cz(i), by = this.last[i] || null, w = g.w;
    g.stress[i] = 0.05; g.raise[i] = 1; this.dirty = true; sfx('fall', 1.3, { x, y: g.floor[i] + 1, z }); this.run.shake(x, z, 1);
    let open = 0; for (let d = 0; d < 4; d++) if (g.open(i % w + DX[d], Math.floor(i / w) + DZ[d])) open++;
    const keep = L.doors.includes(i) || L.exits.some((e) => e.i === i) || g.ramp[i];
    const shut = open <= 2 && !keep && g.ceil[i] - g.floor[i] > 2;
    const n = shut ? 26 : 13;
    if (!shed) this.shed(i, n, shut); else if (shut) this.shed(i, 10, true);
    if (shut) { g.blocked[i] = 1; this.rubble.push({ i, x, z, y: g.floor[i], hp: 1 }); }
    for (let k = 0; k < 26; k++) this.run.fx.add(x + (Math.random() - 0.5) * 4, g.floor[i] + Math.random() * 2, z + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 5, Math.random() * 2.5, (Math.random() - 0.5) * 5, 2.2, 0.9, [0.75, 0.86, 0.92], 0.4, 0.3);
    // Everybody under it, and the cracked ice next door.
    this.run.crush(i, x, z, by);
    for (let d = 0; d < 4; d++) { const a = i % w + DX[d], b = Math.floor(i / w) + DZ[d]; if (g.open(a, b)) { const j = g.i(a, b); if (!g.bld[j]) this.add(j, 0.07, by); } }
    // A fall beside a sealed room opens it.
    for (const s of Object.values(L.sealed)) if (!s.open && s.cells.some((j) => Math.abs((j % w) - (i % w)) + Math.abs(Math.floor(j / w) - Math.floor(i / w)) === 1)) this.unseal(s);
  }
  unseal(s) { s.open = true; const g = this.g; for (const j of s.cells) g.kind[j] = Math.floor(j / g.w) < 26 ? K.HIGH : K.UNDER; this.run.onUnseal?.(s); }
  clear(i) { // dug out, or melted
    this.g.blocked[i] = 0; this.rubble = this.rubble.filter((r) => r.i !== i); let k = 0; this.chunks = this.chunks.filter((c) => c.i !== i || k++ < 5); for (const c of this.chunks) if (c.i === i) { c.floor = this.g.floor[i]; c.rest = false; } this.redraw = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
