// Snow drifting past the camera: a few thousand flakes that wrap round you, never more.
import * as THREE from 'three/webgpu';
import { instanceIndex, hash, vec3, vec4, float, mod, sin, cameraPosition, uniform, uv, smoothstep, length } from 'three/tsl';
import { L } from './surfaces.js';
export function snowfall(n = 4000, box = 36) {
  const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), i = instanceIndex.toFloat(), a = hash(i), b = hash(i.add(17.31)), c = hash(i.add(41.7)), t = L.time, B = float(box);
  const drift = vec3(t.mul(L.wind.x).mul(b.mul(0.6).add(0.7)).add(sin(t.mul(0.9).add(i)).mul(0.5)), t.mul(-1).mul(a.mul(0.7).add(0.6)), t.mul(L.wind.y).mul(c.mul(0.6).add(0.7)).add(sin(t.mul(1.3).add(i.mul(0.7))).mul(0.4)));
  const p = vec3(a, b, c).mul(B).add(drift), w = mod(p.sub(cameraPosition).add(B.mul(0.5)), B).add(cameraPosition).sub(B.mul(0.5));
  m.positionNode = w; m.scaleNode = float(0.012).add(b.mul(0.022)); m.colorNode = vec4(0.93, 0.96, 1.0, 1); m.opacityNode = float(0.7).mul(L.snowfall).mul(smoothstep(0.5, 0.15, length(uv().sub(0.5)))); m.fog = false;
  const s = new THREE.Sprite(m); s.count = n; s.frustumCulled = false; s.renderOrder = 6; return s;
}
