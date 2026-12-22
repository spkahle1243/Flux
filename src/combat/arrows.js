// Arrows in flight, arrows stuck in things, arrows to pick back up.
// Aiming follows The Last of Us Part II's two probes: an invisible arrow flies from the camera along the reticle and finds
// what it hits in the world; the arrow you see leaves the bow and is pulled onto that same path, so the shot lands where
// you aimed and still looks like it came off the string. People are tested against the arrow you see.
import * as THREE from 'three/webgpu';
import * as SND from './sound.js';
export const G = 6; // arrows fall a little slower than stones
export const TYPES = {
  plain:  { label: 'Plain', dmg: 1, speed: 1, keep: 0.7, armor: 0.45, noise: 7 },
  bodkin: { label: 'Bodkin', dmg: 1.15, speed: 1.08, keep: 0.8, armor: 1, noise: 7, blurb: 'goes through armour' },
  bell:   { label: 'Bell', dmg: 0.35, speed: 0.92, keep: 0.5, armor: 0.3, noise: 32, bell: true, blurb: 'rings where it lands: draws them to look' },
};
export function meshOf(parts, name, mat, tint = [1, 1, 1, 0.5]) { const g0 = parts[name].lods[0], g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const c = g0.attributes.position.count, a = new Float32Array(c * 4); for (let i = 0; i < c; i++) a.set(tint, i * 4); g.setAttribute('tint', new THREE.BufferAttribute(a, 4)); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; }
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, -1);
// closest distance between segments p0p1 and q0q1, and the parameter along p where it happens
export function segSeg(p0, p1, q0, q1) { const d1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], d2 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]], r = [p0[0] - q0[0], p0[1] - q0[1], p0[2] - q0[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r); let s, t; if (a < 1e-9 && e < 1e-9) { s = t = 0; } else if (a < 1e-9) { s = 0; t = Math.max(0, Math.min(1, f / e)); } else { const c = dot(d1, r); if (e < 1e-9) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else { const b = dot(d1, d2), den = a * e - b * b; s = den !== 0 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); } } } const cx = p0[0] + d1[0] * s - (q0[0] + d2[0] * t), cy = p0[1] + d1[1] * s - (q0[1] + d2[1] * t), cz = p0[2] + d1[2] * s - (q0[2] + d2[2] * t); return [Math.hypot(cx, cy, cz), s]; }
export class Arrows {
  constructor(scene, parts, mat, town, max = 60) {
    this.scene = scene; this.town = town; this.fly = []; this.stuck = []; this.max = max; this.pool = []; this.parts = parts; this.mat = mat; this.noises = [];
    // a pale streak behind each arrow in flight, so you can follow it
    this.trailMat = new THREE.MeshBasicNodeMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.32, depthWrite: false }); this.trailGeo = new THREE.CylinderGeometry(0.006, 0.0015, 1, 5, 1, true); this.trailGeo.rotateX(Math.PI / 2); this.trailGeo.translate(0, 0, 0.5);
  }
  take() { let m = this.pool.pop(); if (!m) { if (this.fly.length + this.stuck.length >= this.max && this.stuck.length) { const o = this.stuck.shift(); m = o.m; if (o.on) o.on.remove(m); } else { m = meshOf(this.parts, 'arrow', this.mat); const tr = new THREE.Mesh(this.trailGeo, this.trailMat); tr.name = 'trail'; m.add(tr); } } if (!m.parent) this.scene.add(m); m.visible = true; return m; }
  // where an arrow fired from the camera along dir would hit the world, and when
  probe(c, d, speed, maxT = 3) { const T = this.town; let p = [...c], v = [d[0] * speed, d[1] * speed, d[2] * speed]; const h = 1 / 60; for (let t = 0; t < maxT; t += h) { const n = [p[0] + v[0] * h, p[1] + v[1] * h, p[2] + v[2] * h], L = Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]), hit = T.ray(p[0], p[1], p[2], (n[0] - p[0]) / L, (n[1] - p[1]) / L, (n[2] - p[2]) / L, L, 0.12); if (hit) { const k = hit.t / L; return { t: t + h * k, p: [p[0] + (n[0] - p[0]) * k, p[1] + (n[1] - p[1]) * k, p[2] + (n[2] - p[2]) * k], v }; } p = n; v[1] -= G * h; } return null; }
  // owner: who fired it ('player' or a raider); cam: where the aim starts; bow: where the arrow you see starts
  fire({ owner, cam, dir, speed, bow, type = 'plain', dmg }) {
    // The aim is a line from the eye; the arrow you see leaves the bow. It starts as far along that line as the bow is (s0), off to one side by
    // 'perp', and closes that gap within a fifth of a second (TLOU2's two probes). What it hits is decided on the eye's line, from the bow on.
    const off = [bow[0] - cam[0], bow[1] - cam[1], bow[2] - cam[2]], s0 = Math.max(0, off[0] * dir[0] + off[1] * dir[1] + off[2] * dir[2]), t0 = s0 / speed, perp = [off[0] - dir[0] * s0, off[1] - dir[1] * s0, off[2] - dir[2] * s0];
    const pr = this.probe(cam, dir, speed), T = pr ? Math.max(t0 + 0.02, pr.t) : 4, m = this.take(), a = { owner, type, dmg, t: t0, t0, T, Tb: Math.max(0.02, Math.min(T - t0, 0.2)), c: [...cam], v0: [dir[0] * speed, dir[1] * speed, dir[2] * speed], perp, end: pr, m, prev: [...bow], hitWorld: !!pr, whizzed: new Set() }; a.q = this.line(a, t0);
    m.position.set(...bow); V.set(...dir); m.quaternion.setFromUnitVectors(FWD, V); m.getObjectByName('trail').visible = true; m.getObjectByName('trail').scale.set(1, 1, 0.01); this.fly.push(a); return a;
  }
  line(a, t) { return [a.c[0] + a.v0[0] * t, a.c[1] + a.v0[1] * t - 0.5 * G * t * t, a.c[2] + a.v0[2] * t]; }
  pos(a, t) { const k = Math.max(0, 1 - (t - a.t0) / a.Tb), e = k * k * (3 - 2 * k), q = this.line(a, t); return [q[0] + a.perp[0] * e, q[1] + a.perp[1] * e, q[2] + a.perp[2] * e]; }
  // targets: things that can be hit, each with hitTest(p0, p1) → { part, d } or null, and onHit(arrow, part, point)
  update(dt, targets, listener) {
    for (let i = this.fly.length - 1; i >= 0; i--) {
      const a = this.fly[i], t1 = Math.min(a.t + dt, a.hitWorld ? a.T : 4), p0 = a.prev, p1 = this.pos(a, t1), q0 = a.q, q1 = this.line(a, t1); let done = null;
      // people first: the arrow you see
      let best = null; for (const tg of targets) { if (tg === a.owner || (tg.isPlayer && a.owner === 'player') || !tg.alive) continue; const h = tg.hitTest(q0, q1); if (h && (!best || h.s < best.h.s)) best = { tg, h }; }
      if (best) { const q = [q0[0] + (q1[0] - q0[0]) * best.h.s, q0[1] + (q1[1] - q0[1]) * best.h.s, q0[2] + (q1[2] - q0[2]) * best.h.s]; done = { kind: 'body', p: q, tg: best.tg, part: best.h.part };
        best.tg.onHit(a, best.h.part, q, [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]); }
      else if (a.hitWorld && t1 >= a.T - 1e-6) done = { kind: 'world', p: a.end.p };
      else if (!a.hitWorld && t1 >= 4) done = { kind: 'lost' };
      // a near miss whistles past your ear
      if (!done && listener && a.owner !== 'player' && !a.whizzed.has('p')) { const [d] = segSeg(p0, p1, [listener.x, listener.y + 1.5, listener.z], [listener.x, listener.y + 1.5, listener.z]); if (d < 3) { a.whizzed.add('p'); const s = SND.place(listener.x, listener.z, listener.yaw, p1[0], p1[2]); SND.whiz(1 - d * 0.22, s.pan); } }
      const m = a.m, d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...d);
      if (L > 1e-5) { V.set(d[0] / L, d[1] / L, d[2] / L); m.quaternion.setFromUnitVectors(FWD, V); } m.position.set(...p1);
      const tr = m.getObjectByName('trail'); tr.scale.set(1, 1, Math.min(6, Math.max(0.01, L * 3)));
      a.prev = p1; a.q = q1; a.t = t1;
      if (done) { this.fly.splice(i, 1); this.land(a, done, listener); }
    }
  }
  land(a, done, listener) {
    const m = a.m, ty = TYPES[a.type]; m.getObjectByName('trail').visible = false; if (done.kind === 'lost') { m.visible = false; this.pool.push(m); return; }
    const p = done.p, s = listener ? SND.place(listener.x, listener.z, listener.yaw, p[0], p[2]) : { v: 1, pan: 0 };
    // sink the head in, a little way along its flight
    V.set(0, 0, -1).applyQuaternion(m.quaternion); const sink = (done.kind === 'body' ? 0.14 : 0.2) - 0.785; m.position.set(p[0] + V.x * sink, p[1] + V.y * sink, p[2] + V.z * sink); // the model's origin is the nock
    const keep = Math.random() < ty.keep && a.owner === 'player', st = { m, type: a.type, keep, on: null, t: 0 };
    if (done.kind === 'body') { const host = done.tg.attach ? done.tg.attach(m, done.part) : null; if (host) st.on = host; }
    else { const g = this.town.terrain(p[0], p[2]); SND.impact(p[1] - g < 0.25 ? 'sand' : 'clay', s.v, s.pan, s.d); }
    if (ty.bell && done.kind !== 'body') { SND.bell(s.v, s.pan); }
    this.noises.push({ x: p[0], y: p[1], z: p[2], r: ty.noise, t: 0, src: a.owner, bell: !!ty.bell });
    this.stuck.push(st);
  }
  // walk over an arrow you shot and it goes back in the quiver
  gather(x, y, z, quiver) { let n = 0; for (let i = this.stuck.length - 1; i >= 0; i--) { const s = this.stuck[i]; if (!s.keep) continue; s.m.getWorldPosition(V); if (Math.hypot(V.x - x, V.z - z) < 1.4 && Math.abs(V.y - y - 0.6) < 1.6) { quiver[s.type] = (quiver[s.type] || 0) + 1; if (s.on) s.on.remove(s.m); else this.scene.remove(s.m); this.pool.push(s.m); this.stuck.splice(i, 1); n++; } } if (n) SND.pickup(); return n; }
  clearOn(host) { for (let i = this.stuck.length - 1; i >= 0; i--) if (this.stuck[i].on === host) { host.remove(this.stuck[i].m); this.pool.push(this.stuck[i].m); this.stuck.splice(i, 1); } }
}
