// Baked light on a 3D grid: colour is lamplight, alpha is how much sky gets in.
import * as THREE from 'three/webgpu';
import { L } from './surfaces.js';
import { bytes } from './fetch.js';
export async function loadVolume(url) {
  let D = [1, 1, 1], a = new Uint8Array([0, 0, 0, 255]); try { if (url) { const b = await bytes(url), v = new DataView(b); D = [4, 8, 12].map((o) => v.getUint32(o, true)); const f = [...Array(6)].map((_, i) => v.getFloat32(16 + i * 4, true)); a = new Uint8Array(b, 40); L.volMin.value.set(f[0], f[1], f[2]); L.volSize.value.set(f[3] - f[0], f[4] - f[1], f[5] - f[2]); L.volOn.value = 1; } } catch { /* no bake yet */ }
  const t = new THREE.Data3DTexture(a, ...D); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
