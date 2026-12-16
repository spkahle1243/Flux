// The stage: renderer, key light, shadows, air, and the finish on the picture.
import * as THREE from 'three/webgpu';
import { reference, texture, pass, uniform, vec2, vec3, vec4, float, mix, smoothstep, dot, length, pow, max, Fn, screenUV, positionWorld, fog, output, mx_noise_float, screenCoordinate, clamp } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { L, haze } from './surfaces.js';
export const TIERS = { high: { dpr: 2, shadow: 2048, tex: 1024, rich: true, bloom: true, msaa: 4, lod: 1.5 }, mid: { dpr: 1.5, shadow: 1536, tex: 1024, rich: true, bloom: true, msaa: 4, lod: 1 }, low: { dpr: 1.25, shadow: 1024, tex: 512, rich: false, bloom: true, msaa: 1, lod: 0.28 } };
// Nine steady taps: soft edges without the speckle that dithering leaves on flat paint.
const softShadow = Fn(({ depthTexture, shadowCoord, shadow }) => { const px = reference('mapSize', 'vec2', shadow).reciprocal().mul(1.35), at = (x, y) => texture(depthTexture, shadowCoord.xy.add(px.mul(vec2(x, y)))).compare(shadowCoord.z); return at(0, 0).mul(0.24).add(at(1, 0).add(at(-1, 0)).add(at(0, 1)).add(at(0, -1)).mul(0.12)).add(at(1, 1).add(at(-1, 1)).add(at(1, -1)).add(at(-1, -1)).mul(0.07)); });
export class Stage {
  constructor(canvas, tier = 'high', { gl = false } = {}) { this.tier = TIERS[tier]; this.name = tier; this.r = new THREE.WebGPURenderer({ canvas, antialias: this.tier.msaa > 1, powerPreference: 'high-performance', forceWebGL: gl }); this.r.toneMapping = THREE.NoToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, 0.1, 1400); this.sunTint = new THREE.Color(); }
  async init() { await this.r.init(); this.gpu = this.r.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2'; const s = this.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; const c = s.shadow; c.mapSize.set(this.tier.shadow, this.tier.shadow); c.camera.near = 1; c.camera.far = 190; c.bias = -0.0012; c.normalBias = 0.12; c.radius = 3; this.span = 46; Object.assign(c.camera, { left: -this.span, right: this.span, top: this.span, bottom: -this.span }); c.filterNode = softShadow; this.scene.add(s, s.target); this.finish(); return this; }
  finish() {
    const p = this.pipe = new THREE.RenderPipeline(this.r), sp = pass(this.scene, this.cam, { samples: this.tier.msaa }), c = sp.getTextureNode('output'); this.G = { exp: uniform(1.12), lift: uniform(new THREE.Color(0.0, 0.004, 0.010)), shadow: uniform(new THREE.Color(0.86, 0.97, 1.10)), light: uniform(new THREE.Color(1.07, 1.0, 0.90)), sat: uniform(0.82), con: uniform(1.14), vig: uniform(0.42), grain: uniform(0.018) }; const G = this.G;
    const film = Fn(([x]) => { const a = x.mul(x.mul(2.51).add(0.03)), b = x.mul(x.mul(2.43).add(0.59)).add(0.14); return clamp(a.div(b), 0, 1); });
    let img = c.rgb; if (this.tier.bloom) img = img.add(bloom(c, 0.22, 0.45, 0.95).rgb);
    const out = Fn(() => { let q = film(img.mul(G.exp).mul(0.72)).toVar(); const l = dot(q, vec3(0.3, 0.59, 0.11)).toVar(); q.mulAssign(mix(G.shadow, G.light, smoothstep(0.08, 0.62, l))); q.assign(mix(vec3(l), q, G.sat)); q.assign(pow(max(q, 0), vec3(G.con)).mul(pow(float(0.4), float(1).sub(G.con)))); q.addAssign(G.lift); const e = screenUV.sub(0.5).mul(vec2(1.15, 1)), v = smoothstep(0.28, 0.86, length(e)).mul(G.vig); q.mulAssign(float(1).sub(v)); q.addAssign(mx_noise_float(vec3(screenCoordinate.xy.mul(0.55), L.time.mul(9).floor())).mul(G.grain).mul(q.r.add(0.15))); return vec4(q, 1); })(); p.outputNode = out;
  }
  size(w, h, dpr = Math.min(globalThis.devicePixelRatio || 1, this.tier.dpr)) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  light(dir, color, power) { L.sunDir.value.copy(dir).normalize(); this.sun.color.copy(color); this.sun.intensity = power; }
  follow(x, y, z) { const d = L.sunDir.value, k = this.span * 2 / this.tier.shadow * 4; x = Math.round(x / k) * k; y = Math.round(y / k) * k; z = Math.round(z / k) * k; this.sun.target.position.set(x, y, z); this.sun.position.set(x + d.x * 95, y + d.y * 95, z + d.z * 95); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld(); }
  render() { this.pipe.render(); }
}
export { haze };
