// Dust and blown sand going past the camera: a few thousand motes that wrap round you, never more. L.snowfall is how much is in the air;
// in a storm it rises, the motes thicken and race along the wind.
import * as THREE from 'three/webgpu';
import { instanceIndex, hash, vec3, vec4, float, mod, sin, cameraPosition, uniform, uv, smoothstep, length } from 'three/tsl';
import { L } from './surfaces.js';
export function snowfall(n = 4000, box = 36) {
  const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), i = instanceIndex.toFloat(), a = hash(i), b = hash(i.add(17.31)), c = hash(i.add(41.7)), t = L.time, B = float(box);
  const gust = L.snowfall.mul(L.snowfall).mul(5).add(1), drift = vec3(t.mul(L.wind.x).mul(gust).mul(b.mul(0.6).add(0.7)).add(sin(t.mul(0.9).add(i)).mul(0.5)), t.mul(-0.12).mul(a.mul(0.7).add(0.3)).add(sin(t.mul(0.7).add(i.mul(1.3))).mul(0.35)), t.mul(L.wind.y).mul(gust).mul(c.mul(0.6).add(0.7)).add(sin(t.mul(1.3).add(i.mul(0.7))).mul(0.4)));
  const p = vec3(a, b, c).mul(B).add(drift), w = mod(p.sub(cameraPosition).add(B.mul(0.5)), B).add(cameraPosition).sub(B.mul(0.5));
  m.positionNode = w; m.scaleNode = float(0.008).add(b.mul(0.016)).mul(L.snowfall.mul(0.6).add(0.7)); m.colorNode = vec4(0.84, 0.70, 0.52, 1); m.opacityNode = float(0.55).mul(L.snowfall).mul(float(1).sub(a.mul(0.6).sub(L.snowfall.mul(0.6)).max(0))).mul(smoothstep(0.5, 0.15, length(uv().sub(0.5)))); m.fog = false;
  const s = new THREE.Sprite(m); s.count = n; s.frustumCulled = false; s.renderOrder = 6; return s;
}
