// The ice is the clock: turquoise at noon, violet as it ends, dark when it closes.
import * as THREE from 'three';
import { U, NL } from './shaders.js';
import { clamp, smooth, damp } from '../core/math.js';
const c = (r, g, b) => new THREE.Color(r, g, b);
const KEYS = [
  [0.00, { ice: c(.07, .50, .56), top: c(.62, 1.0, 1.02), amb: c(.15, .26, .31), bounce: c(.08, .12, .15), fog: c(.045, .20, .24), deep: c(.008, .06, .095) }],
  [0.60, { ice: c(.08, .46, .58), top: c(.60, .92, 1.04), amb: c(.15, .24, .31), bounce: c(.08, .11, .15), fog: c(.05, .17, .235), deep: c(.010, .05, .095) }],
  [0.84, { ice: c(.50, .20, .30), top: c(1.10, .60, .56), amb: c(.18, .14, .26), bounce: c(.11, .08, .12), fog: c(.23, .095, .115), deep: c(.02, .016, .065) }],
  [0.96, { ice: c(.24, .07, .17), top: c(.52, .24, .30), amb: c(.10, .08, .16), bounce: c(.06, .05, .08), fog: c(.10, .034, .07), deep: c(.01, .008, .035) }],
  [1.00, { ice: c(.020, .026, .065), top: c(.05, .055, .12), amb: c(.055, .062, .11), bounce: c(.03, .034, .06), fog: c(.010, .013, .03), deep: c(.003, .004, .012) }],
];
const cur = { ice: c(0, 0, 0), top: c(0, 0, 0), amb: c(0, 0, 0), bounce: c(0, 0, 0), fog: c(0, 0, 0), deep: c(0, 0, 0) }, tmp = c(0, 0, 0);
export function setClock(t, camY, dt = 1) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) if (t >= KEYS[i][0] && t <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; }
  const f = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])), dp = smooth(-1, -7, camY), hi = smooth(6, 11, camY), k = dt >= 1 ? 1 : 1 - Math.exp(-3 * dt);
  for (const n in cur) {
    tmp.copy(a[1][n]).lerp(b[1][n], f);
    if (n === 'top') tmp.multiplyScalar(1 - dp * 0.72 - hi * 0.16); else if (n === 'ice') tmp.multiplyScalar(1 - dp * 0.62 + hi * 0.10);
    else if (n === 'fog') { tmp.multiplyScalar(1 - dp * 0.72 + hi * 0.5); } else if (n !== 'deep') tmp.multiplyScalar(1 - dp * 0.35);
    cur[n].lerp(tmp, k);
  }
  const pit = smooth(-9.5, -12.2, camY); U.uIce.value.copy(cur.ice).multiplyScalar(1 - pit * 0.62); U.uTop.value.copy(cur.top); U.uAmb.value.copy(cur.amb); U.uBounce.value.copy(cur.bounce); U.uFog.value.copy(cur.fog).lerp(tmp.setRGB(.020, .0095, .006), pit); U.uDeep.value.copy(cur.deep);
  U.uFogD.value = damp(U.uFogD.value, 0.021 + dp * 0.012, 2, dt); U.uOut.value = 0;
}
export function setCrown(hour) { // the towns on the peaks, late afternoon
  U.uOut.value = 1; U.uTop.value.setRGB(1.75, 1.12, .62); U.uAmb.value.setRGB(.17, .26, .42); U.uBounce.value.setRGB(.13, .15, .22); U.uFog.value.setRGB(.36, .47, .60); U.uWarm.value.setRGB(.95, .70, .46); U.uFogD.value = 0.00062; U.uIce.value.setRGB(.10, .62, .66); U.uDeep.value.setRGB(.01, .10, .15); U.uPulse.value = 0;
}
const HUE = { gold: [1.0, .56, .20], green: [.25, .95, .62], fire: [1, .42, .12], white: [.8, .9, 1], flash: [1, .75, .45] };
// Pick the lamps that matter from here and fade them in and out so nothing pops.
export function setLamps(list, cam, time, extra = []) {
  const near = [];
  for (const l of list) { const d = Math.hypot(l.x - cam.x, (l.y - cam.y) * 1.4, l.z - cam.z); if (d < 46) near.push([d, l]); }
  near.sort((a, b) => a[0] - b[0]);
  const all = extra.map((l) => [0, l]).concat(near).slice(0, NL), cut = all.length === NL ? all[NL - 1][0] : 46;
  for (let i = 0; i < NL; i++) {
    const q = all[i], P = U.uLampP.value[i], C = U.uLampC.value[i];
    if (!q) { P.set(0, -999, 0, 1); C.set(0, 0, 0); continue; }
    const [d, l] = q, h = HUE[l.hue] || HUE.gold, fl = l.steady ? 1 : 0.9 + 0.1 * Math.sin(time * 9 + l.x * 7) * Math.sin(time * 5.3 + l.z * 3), fade = d === 0 ? 1 : smooth(cut, cut * 0.72, d), p = (l.pow ?? 1) * fl * fade * 1.9;
    P.set(l.x, l.y, l.z, l.r || 11); C.set(h[0] * p, h[1] * p, h[2] * p);
  }
}
