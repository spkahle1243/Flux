// A tiny modelling kit: coloured boxes, cylinders and quads, merged into one mesh.
import * as THREE from 'three';
const C = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), N3 = new THREE.Matrix3();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.m = null; }
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { E.set(rx, ry, rz, 'YXZ'); this.m = new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E), S1); this.nm = new THREE.Matrix3().getNormalMatrix(this.m); return this; }
  off() { this.m = null; return this; }
  v(x, y, z, nx, ny, nz, r, g, b, e) {
    if (this.m) { P.set(x, y, z).applyMatrix4(this.m); x = P.x; y = P.y; z = P.z; P.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); nx = P.x; ny = P.y; nz = P.z; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.e.push(e);
  }
  tri(a, b, c, col, e = 0) {
    C.set(col); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c]) this.v(q[0], q[1], q[2], nx, ny, nz, C.r * (q[3] ?? 1), C.g * (q[3] ?? 1), C.b * (q[3] ?? 1), e);
  }
  quad(a, b, c, d, col, e = 0) { this.tri(a, b, c, col, e); this.tri(a, c, d, col, e); return this; }
  // Box by centre of its base. Taper shrinks the top.
  box(x, y, z, w, h, d, col, { e = 0, t = 1, tz = t, skip = '' } = {}) {
    const a = w / 2, b = d / 2, A = a * t, B = b * tz, y1 = y + h;
    const f = [[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x - A, y1, z - B], [x + A, y1, z - B], [x + A, y1, z + B], [x - A, y1, z + B]];
    if (!skip.includes('t')) this.quad(f[7], f[6], f[5], f[4], col, e);
    if (!skip.includes('b')) this.quad(f[0], f[1], f[2], f[3], col, e);
    this.quad(f[3], f[2], f[6], f[7], col, e); this.quad(f[1], f[0], f[4], f[5], col, e);
    this.quad(f[2], f[1], f[5], f[6], col, e); this.quad(f[0], f[3], f[7], f[4], col, e);
    return this;
  }
  cyl(x, y, z, r0, r1, h, n, col, { e = 0, cap = true, a0 = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2, b = a0 + ((i + 1) / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const p0 = [x + ca * r0, y, z + sa * r0], p1 = [x + cb * r0, y, z + sb * r0], p2 = [x + cb * r1, y + h, z + sb * r1], p3 = [x + ca * r1, y + h, z + sa * r1];
      if (r1 > 0.001) this.quad(p3, p2, p1, p0, col, e); else this.tri(p3, p1, p0, col, e);
      if (cap && r1 > 0.001) this.tri([x, y + h, z], p2, p3, col, e);
      if (cap && r0 > 0.001) this.tri([x, y, z], p0, p1, col, e);
    }
    return this;
  }
  ball(x, y, z, r, col, { e = 0, sy = 1, d = 1 } = {}) {
    const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) this.tri([x + p.getX(i), y + p.getY(i) * sy, z + p.getZ(i)], [x + p.getX(i + 1), y + p.getY(i + 1) * sy, z + p.getZ(i + 1)], [x + p.getX(i + 2), y + p.getY(i + 2) * sy, z + p.getZ(i + 2)], col, e);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aEmi', new THREE.Float32BufferAttribute(this.e, 1));
    g.computeBoundingSphere(); return g;
  }
  get size() { return this.p.length; }
}
