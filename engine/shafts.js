// Daylight falling through the broken vault. Soft tubes that fade where you look along them.
import * as THREE from 'three/webgpu';
import { uv, vec3, float, smoothstep, pow, abs, dot, normalize, positionWorld, normalWorld, cameraPosition, mx_noise_float, attribute, sin, length } from 'three/tsl';
export function shafts(list, L, H = 210, base = -60) {
  const g = new THREE.Group(), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); m.fog = false;
  const V = normalize(cameraPosition.sub(positionWorld)), face = pow(abs(dot(V, normalWorld)), 2.4), streak = mx_noise_float(vec3(uv().x.mul(22), 0.3, L.time.mul(0.03))).mul(0.6).add(0.62).mul(mx_noise_float(vec3(uv().x.mul(7), 2.3, L.time.mul(0.02))).mul(0.7).add(0.6)), fall = smoothstep(0.0, 0.28, uv().y).mul(smoothstep(1.0, 0.55, uv().y)), near = smoothstep(40, 95, length(cameraPosition.sub(positionWorld)));
  m.colorNode = L.fogSun.mul(0.30).mul(attribute('power', 'float')); m.opacityNode = face.mul(streak).mul(fall).mul(near);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, L.sunDir.value.clone().setComponent(1, L.sunDir.value.y * 3.4).normalize());
  for (const [x, z, r, p] of list) for (const k of [1, 0.62]) { const c = new THREE.CylinderGeometry(r * k * 0.75, r * k * 1.25, H, 28, 1, true); c.setAttribute('power', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count).fill(p), 1)); const me = new THREE.Mesh(c, m); me.quaternion.copy(q); me.position.set(x, base + H * 0.47, z).addScaledVector(L.sunDir.value, 0); me.renderOrder = 5; me.frustumCulled = false; g.add(me); }
  return g;
}
