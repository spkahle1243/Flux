// The sandstorm, which decides how long you can stay out. Clear weather for a while, then a wall of dust on the horizon,
// then the storm itself: you can't see far, the wind leans on you, and out in the open the sand fills your lungs. Inside a
// building, or in the lee of the camp, you can wait it out. Then it passes and the clock starts again.
import * as THREE from 'three/webgpu';
// how long each part lasts, in seconds. The first clear spell is shorter, so the first trip out is a short one.
export const PHASES = { clear: 300, rising: 75, storm: 120, passing: 50 }, ORDER = ['clear', 'rising', 'storm', 'passing'], FIRST = 210;
// how fast exposure fills out in a full storm (whole bar in about 40 s), how fast shelter empties it, and what a full bar costs
export const EXPOSE = { fill: 100 / 40, drain: 100 / 14, hurt: 9 };
const DUST_NEAR = new THREE.Color(0.50, 0.33, 0.19), DUST_FAR = new THREE.Color(0.68, 0.47, 0.28), DUST_SKY = new THREE.Color(0.62, 0.42, 0.24), C = new THREE.Color();
const ease = (x) => x * x * (3 - 2 * x);
export class Storm {
  constructor() { this.i = 0; this.t = 0; this.len = FIRST; this.k = 0; this.exposure = 0; this.gust = 0; this.base = null; this.time = 0; }
  get phase() { return ORDER[this.i]; }
  // seconds until the full storm hits (counting the rising), or 0 once it's here
  get until() { return this.phase === 'clear' ? this.len - this.t + PHASES.rising : this.phase === 'rising' ? this.len - this.t : 0; }
  next() { this.i = (this.i + 1) % ORDER.length; this.t = 0; this.len = PHASES[this.phase]; }
  call() { if (this.phase === 'clear') { this.t = this.len - 3; } else if (this.phase === 'passing') { this.i = 3; this.next(); this.t = this.len - 3; } } // bring it on now (for trying it out)
  update(dt, sheltered) {
    this.time += dt; this.t += dt; while (this.t >= this.len) this.next();
    const f = this.t / this.len, gust = 0.5 + 0.5 * Math.sin(this.time * 0.37) * Math.sin(this.time * 1.13 + 2); this.gust = gust;
    this.k = this.phase === 'clear' ? 0.03 + 0.03 * gust : this.phase === 'rising' ? ease(f) * (0.92 + 0.08 * gust) : this.phase === 'storm' ? 0.88 + 0.12 * gust : (1 - ease(f)) * (0.92 + 0.08 * gust);
    const k = this.k, out = !sheltered, was = this.exposure;
    if (out && k > 0.35) this.exposure = Math.min(100, this.exposure + EXPOSE.fill * Math.pow((k - 0.35) / 0.65, 1.3) * dt);
    else this.exposure = Math.max(0, this.exposure - EXPOSE.drain * (sheltered ? 1 : 0.35) * dt);
    return { k, hurt: this.exposure >= 100 && out ? EXPOSE.hurt * k : 0, rising: this.exposure > was };
  }
  // what the storm does to the air, the light and the wind; base holds the clear-weather values to come back to
  apply(L, st, inside) {
    if (!this.base) this.base = { fogD: L.fogD.value, mistD: L.mistD.value, near: L.fogNear.value.clone(), far: L.fogFar.value.clone(), zen: L.zenith.value.clone(), sun: st.sun.intensity, cloud: L.cloud.value, sky: L.sky.value.clone(), skyI: L.skyI.value, sunC: st.sun.color.clone() };
    const B = this.base, k = this.k, k2 = k * k;
    L.fogD.value = B.fogD + 0.026 * Math.pow(k, 1.6); L.mistD.value = B.mistD + 0.01 * k2;
    L.fogNear.value.copy(B.near).lerp(DUST_NEAR, Math.min(1, k * 1.2)); L.fogFar.value.copy(B.far).lerp(DUST_FAR, Math.min(1, k * 1.3)); L.zenith.value.copy(B.zen).lerp(DUST_SKY, Math.min(1, k * 1.4));
    L.cloud.value = B.cloud + (0.95 - B.cloud) * k; L.sky.value.copy(B.sky).lerp(C.setRGB(0.66, 0.48, 0.32), k * 0.85); L.skyI.value = B.skyI * (1 - 0.25 * k);
    st.sun.intensity = B.sun * (1 - 0.8 * Math.pow(k, 0.8)); st.sun.color.copy(B.sunC).lerp(C.setRGB(1.0, 0.62, 0.36), k);
    const w = 1.6 + 13 * k * (0.7 + 0.3 * this.gust); L.wind.value.set(w * 0.92, w * 0.38);
  }
  // the wind's push on someone standing out in it, m/s along the ground
  push() { const k = this.k; if (k < 0.4) return [0, 0]; const s = 0.7 * (k - 0.4) / 0.6 * (0.6 + 0.4 * this.gust); return [0.92 * s, 0.38 * s]; }
  // how far raiders can see and hear, as a share of a clear day
  get sight() { return 1 - 0.72 * Math.pow(this.k, 1.2); }
  get hearing() { return 1 - 0.55 * this.k; }
  label() { const s = this.until, mm = Math.floor(s / 60), ss = String(Math.floor(s % 60)).padStart(2, '0'); return this.phase === 'clear' ? `Storm in ${mm}:${ss}` : this.phase === 'rising' ? `Storm coming ${mm}:${ss}` : this.phase === 'storm' ? 'Sandstorm: get under a roof' : 'The storm is passing'; }
}
