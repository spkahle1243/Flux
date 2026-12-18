// A fire, the only warm thing in the valley. Its light is real: it moves on the walls of the shelters.
import * as THREE from 'three/webgpu';
import { uv, vec3, float, sin, smoothstep, pow, mx_noise_float, abs, positionLocal } from 'three/tsl';
import { L } from './surfaces.js';
export function fire(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.fog = false;
  const u = uv(), n = mx_noise_float(vec3(u.x.mul(4), u.y.mul(3).sub(L.time.mul(2.6)), 1.3)).mul(0.5).add(0.5), shape = smoothstep(0.5, 0.0, abs(u.x.sub(0.5)).add(u.y.mul(0.45)).add(n.mul(0.22).sub(0.1))), hot = pow(float(1).sub(u.y), 1.6);
  m.colorNode = vec3(1.0, 0.36, 0.08).mul(shape).mul(hot.mul(3.4).add(0.5)).add(vec3(1, 0.8, 0.45).mul(shape).mul(smoothstep(0.55, 0.15, u.y)).mul(1.2)); m.opacityNode = shape;
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), m); p.position.y = 0.85; p.rotation.y = (i * Math.PI) / 3; p.renderOrder = 7; g.add(p); }
  const l = new THREE.PointLight(0xff8a3a, 30, 22, 1.6); l.position.y = 1.2; l.castShadow = false; g.add(l);
  g.userData.tick = (t) => { l.intensity = 26 + Math.sin(t * 13) * 3 + Math.sin(t * 7.3) * 4 + Math.sin(t * 23.1) * 2; };
  return g;
}
