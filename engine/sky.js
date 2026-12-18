// The sky over the valley: thin cloud moving east, a weak sun, and a horizon that melts into the haze.
import { Fn, vec2, vec3, float, mix, smoothstep, pow, max, dot, clamp, normalize, mx_fractal_noise_float, positionWorld, cameraPosition } from 'three/tsl';
import { L } from './surfaces.js';
export const sky = Fn(([d]) => {
  const y = d.y, up = clamp(y, 0, 1), s = max(dot(d, L.sunDir), 0);
  let c = mix(L.fogFar, L.zenith, pow(up, 0.6)).toVar();
  c.addAssign(L.fogSun.mul(pow(s, 6).mul(0.22).add(pow(s, 60).mul(0.35))));
  const p = d.xz.div(y.max(0.035)).mul(0.55).add(vec2(L.time.mul(0.004), L.time.mul(0.0015))), n = mx_fractal_noise_float(vec3(p, 0.3), 5, 2.1, 0.55, 1).mul(0.5).add(0.5), n2 = mx_fractal_noise_float(vec3(p.add(L.sunDir.xz.mul(0.08)), 0.3), 4, 2.1, 0.55, 1).mul(0.5).add(0.5);
  const cover = smoothstep(L.cloud.sub(0.18), L.cloud.add(0.16), n).mul(smoothstep(0.0, 0.16, y)), lit = clamp(n.sub(n2).mul(5).add(0.55), 0, 1);
  const cl = mix(L.zenith.mul(0.92).add(vec3(0.05)), mix(L.fogFar, L.fogSun, 0.35).mul(1.08), lit).add(L.fogSun.mul(pow(s, 10).mul(0.5)));
  c.assign(mix(c, cl, cover.mul(0.9)));
  c.addAssign(L.fogSun.mul(pow(s, 900).mul(6)).mul(float(1).sub(cover.mul(0.8))));
  return mix(c, L.fogFar, smoothstep(0.06, -0.02, y));
});
export const skyNode = () => sky(normalize(positionWorld.sub(cameraPosition)));
