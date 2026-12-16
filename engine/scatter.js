// Places thousands of parts and draws only those you can see, at the detail they deserve.
import * as THREE from 'three/webgpu';
const V = new THREE.Vector3(), S = new THREE.Sphere(), F = new THREE.Frustum(), PM = new THREE.Matrix4();
export class Scatter {
  constructor(parts, material, { near = 34, keep = 30, shadows = true } = {}) { this.parts = parts; this.mat = material; this.near = near; this.keep = keep; this.shadows = shadows; this.group = new THREE.Group(); this.list = {}; this.sets = []; this.stats = {}; }
  add(name, x, y, z, yaw = 0, s = 1, tint = null, opt = {}) { const p = this.parts[name]; if (!p) throw new Error('no part ' + name); const sx = Array.isArray(s) ? s : [s, s, s], m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(opt.rx || 0, yaw, opt.rz || 0, 'YXZ')), new THREE.Vector3(...sx)), c = V.set(...p.mid).applyMatrix4(m).clone(); (this.list[name] ||= []).push({ m, c, r: p.rad * Math.max(...sx), t: tint || [1, 1, 1, Math.abs(Math.sin(x * 12.9 + z * 78.2 + y * 3.1) * 43758.5) % 1], far: opt.far ? 1 : 0 }); }
  build() {
    for (const [name, items] of Object.entries(this.list)) this.parts[name].lods.forEach((g0, lod) => {
      const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const tint = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 4), 4); tint.setUsage(THREE.DynamicDrawUsage); g.setAttribute('tint', tint);
      const me = new THREE.InstancedMesh(g, this.mat, items.length); me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); me.frustumCulled = false; me.castShadow = me.receiveShadow = this.shadows && !items.every((i) => i.far); me.count = 0; this.group.add(me); this.sets.push({ me, items, lod, n: this.parts[name].lods.length, tint, tris: g.index.count / 3 }); }); return this.group;
  }
  update(cam, bias = 1) {
    F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem); let tris = 0, parts = 0; const C = cam.position;
    for (const s of this.sets) { let k = 0; const M = s.me.instanceMatrix.array, T = s.tint.array; for (const i of s.items) { const d = C.distanceTo(i.c) - i.r * 0.6; S.center.copy(i.c); S.radius = i.r; if (!(d < this.keep && !i.far) && !F.intersectsSphere(S)) continue; const lim = (this.near + i.r * 5) * bias, l = Math.min(s.n - 1, d > lim * 1.9 ? 2 : d > lim ? 1 : 0); if (l !== s.lod) continue; i.m.toArray(M, k * 16); T.set(i.t, k * 4); k++; } s.me.count = k; s.me.visible = k > 0; s.me.instanceMatrix.needsUpdate = true; s.tint.needsUpdate = true; tris += k * s.tris; parts += k; }
    this.stats = { tris, parts, calls: this.sets.filter((s) => s.me.visible).length };
  }
}
