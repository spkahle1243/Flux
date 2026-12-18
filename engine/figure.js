// A person made of eight carved parts on a small skeleton.
// bank leans the whole body from the feet; spin turns it about its middle (for rolls).
import * as THREE from 'three/webgpu';
export class Person {
  constructor(parts, mat, row = 0, lod = 0) {
    const t = [1, 1, 1, (row + 0.5) / 8], mk = (n) => { const g0 = parts[n].lods[lod], g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const c = g0.attributes.position.count, a = new Float32Array(c * 4); for (let i = 0; i < c; i++) a.set(t, i * 4); g.setAttribute('tint', new THREE.BufferAttribute(a, 4)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }, grp = (p, x, y, z, n) => { const q = new THREE.Group(); q.position.set(x, y, z); if (n) q.add(mk(n)); p.add(q); return q; };
    this.g = new THREE.Group(); this.g.scale.set(0.95, 1.03, 0.95); this.bank = grp(this.g, 0, 0, 0); this.spin = grp(this.bank, 0, 0, 0); this.hips = grp(this.spin, 0, 0, 0, 'hero_body'); this.head = grp(this.hips, 0, 1.45, 0, 'hero_head'); this.aL = grp(this.hips, -0.215, 1.345, 0.01, 'hero_arm'); this.aR = grp(this.hips, 0.215, 1.345, 0.01, 'hero_arm'); this.fL = grp(this.aL, 0, -0.325, 0.01, 'hero_fore'); this.fR = grp(this.aR, 0, -0.325, 0.01, 'hero_fore'); this.lL = grp(this.hips, -0.095, 0.895, 0, 'hero_thigh'); this.lR = grp(this.hips, 0.095, 0.895, 0, 'hero_thigh'); this.kL = grp(this.lL, 0, -0.44, 0, 'hero_shin'); this.kR = grp(this.lR, 0, -0.44, 0, 'hero_shin');
    this.head.scale.setScalar(0.92); this.aL.rotation.z = -0.07; this.aR.rotation.z = 0.07; this.fL.rotation.x = this.fR.rotation.x = 0.28;
  }
}
