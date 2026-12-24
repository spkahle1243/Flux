// Places thousands of parts and draws only those you can see, at the detail they deserve.
// A group is one house made of many parts; past a distance the whole group gives way to a single stand-in.
import * as THREE from 'three/webgpu';
const V = new THREE.Vector3(), S = new THREE.Sphere(), F = new THREE.Frustum(), PM = new THREE.Matrix4();
export class Scatter {
  constructor(parts, material, { near = 34, keep = 50, shadows = true, groupNear = 115 } = {}) { this.parts = parts; this.mat = material; this.near = near; this.keep = keep; this.shadows = shadows; this.groupNear = groupNear; this.group = new THREE.Group(); this.list = {}; this.sets = {}; this.stats = {}; this.groups = []; }
  cluster(x, y, z, r, near = 0, obj = null) { this.groups.push({ c: new THREE.Vector3(x, y, z), r, on: true, vis: true, near, obj }); return this.groups.length - 1; }
  add(name, x, y, z, yaw = 0, s = 1, tint = null, opt = {}) { const p = this.parts[name]; if (!p) throw new Error('no part ' + name); const sx = Array.isArray(s) ? s : [s, s, s], m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(opt.rx || 0, yaw, opt.rz || 0, 'YXZ')), new THREE.Vector3(...sx)), c = V.set(...p.mid).applyMatrix4(m).clone(); (this.list[name] ||= []).push({ m, c, r: p.rad * Math.max(...sx.map(Math.abs)), t: tint || [1, 1, 1, Math.abs(Math.sin(x * 12.9 + z * 78.2 + y * 3.1) * 43758.5) % 1], far: opt.far ? 1 : 0, g: opt.grp ?? -1, px: opt.proxyOf ?? -1 }); }
  build() {
    for (const [name, items] of Object.entries(this.list)) this.sets[name] = this.parts[name].lods.map((g0, lod) => {
      const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const tint = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 4), 4); g.setAttribute('tint', tint);
      const me = new THREE.InstancedMesh(g, this.mat, items.length); me.frustumCulled = false; me.castShadow = me.receiveShadow = this.shadows && !items.every((i) => i.far); me.count = 0; this.group.add(me); return { me, tint, tris: g.index.count / 3, ids: new Int32Array(items.length).fill(-1), lo: 0, k: 0 }; }); return this.group;
  }
  update(cam, bias = 1) {
    F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem); let tris = 0, parts = 0, calls = 0; const C = cam.position, gn = this.groupNear * Math.max(0.6, bias);
    for (const g of this.groups) { const d = C.distanceTo(g.c) - g.r; g.on = d < (g.near ? g.near * Math.max(0.6, bias) : gn); S.center.copy(g.c); S.radius = g.r; g.vis = d < this.keep || F.intersectsSphere(S); if (g.obj) g.obj.visible = g.on && g.vis; }
    for (const [name, items] of Object.entries(this.list)) {
      const sets = this.sets[name], n = sets.length; for (const s of sets) { s.k = 0; s.lo = -1; }
      for (let j = 0; j < items.length; j++) { const i = items[j];
        if (i.g >= 0) { const g = this.groups[i.g]; if (!g.on || !g.vis) continue; } else if (i.px >= 0) { const g = this.groups[i.px]; if (g.on || !g.vis) continue; }
        const d = C.distanceTo(i.c) - i.r * 0.6; if (!(d < this.keep && !i.far)) { S.center.copy(i.c); S.radius = i.r; if (!F.intersectsSphere(S)) continue; }
        const lim = (this.near + i.r * 5) * bias, l = Math.min(n - 1, d > lim * 1.9 ? 2 : d > lim ? 1 : 0), s = sets[l], at = s.k++; if (s.ids[at] !== j) { s.ids[at] = j; if (s.lo < 0) s.lo = at; s.hi = at; i.m.toArray(s.me.instanceMatrix.array, at * 16); s.tint.array.set(i.t, at * 4); }
      }
      // send the card only what has changed since the last frame: standing still costs nothing
      for (const s of sets) { s.me.count = s.k; s.me.visible = s.k > 0; if (!s.k) continue; if (s.lo >= 0) for (const [a, w] of [[s.me.instanceMatrix, 16], [s.tint, 4]]) { if (a.updateRanges.length > 8) { a.clearUpdateRanges(); a.addUpdateRange(0, a.array.length); } a.addUpdateRange(s.lo * w, (s.hi - s.lo + 1) * w); a.needsUpdate = true; } tris += s.k * s.tris; parts += s.k; calls++; }
    }
    this.stats = { tris, parts, calls };
  }
}
