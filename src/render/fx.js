// Dust, snow, smoke and sparks: one cloud of points.
import * as THREE from 'three';
export class Fx {
  constructor(scene, max = 900) {
    this.max = max; this.n = 0; this.p = []; const g = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.siz = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aSiz', new THREE.BufferAttribute(this.siz, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 600 } }, vertexShader: 'attribute vec4 aCol; attribute float aSiz; varying vec4 vC; uniform float uH; void main(){ vC=aCol; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(260.,aSiz*uH/max(.2,-m.z)); vC.a*=smoothstep(.2,1.4,-m.z); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,d)*vC.a; if(a<.01) discard; gl_FragColor=vec4(vC.rgb,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, life, size, col, grav = 0, drag = 0, a = 0.7) { if (this.p.length >= this.max) this.p.shift(); this.p.push({ x, y, z, vx, vy, vz, t: life, life, size, col, grav, drag, a }); }
  burst(x, y, z, n, sp, col, size = 0.05, life = 0.5, grav = 9) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 2 - 1, q = Math.sqrt(1 - b * b), s = sp * (0.3 + Math.random()); this.add(x, y, z, Math.cos(a) * q * s, b * s + 1, Math.sin(a) * q * s, life * (0.5 + Math.random()), size * (0.6 + Math.random() * 0.8), col, grav, 0, 0.95); } }
  update(dt) {
    let k = 0; const P = this.p;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.t -= dt; if (p.t <= 0) continue; p.vy -= p.grav * dt; if (p.drag) { const d = Math.exp(-p.drag * dt * 4); p.vx *= d; p.vy *= d; p.vz *= d; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; P[k++] = p; }
    P.length = k;
    for (let i = 0; i < k; i++) { const p = P[i], f = p.t / p.life; this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; this.col[i * 4] = p.col[0]; this.col[i * 4 + 1] = p.col[1]; this.col[i * 4 + 2] = p.col[2]; this.col[i * 4 + 3] = p.a * Math.min(1, f * 2.5) * Math.min(1, (1 - f) * 8 + 0.2); this.siz[i] = p.size * (p.grav < 2 ? 1.6 - f * 0.6 : 1); }
    this.geo.setDrawRange(0, k); for (const n in this.geo.attributes) this.geo.attributes[n].needsUpdate = true;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
