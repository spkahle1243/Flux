// Loads a .kit file: every modelled part, its simpler versions, and its size.
import * as THREE from 'three/webgpu';
import { bytes } from './fetch.js';
const half = THREE.DataUtils.fromHalfFloat;
export async function loadKit(url) {
  const buf = await bytes(url), dv = new DataView(buf), jl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl)));
  const at = 8 + jl, nv = head.nv, f = new Float32Array(buf, at, nv * 6), b = new Uint8Array(buf, at, nv * 24), h = new Uint16Array(buf, at, nv * 12), idx = new Uint32Array(buf, at + nv * 24, head.ni), parts = {};
  for (const [name, m] of Object.entries(head.mods)) {
    const lods = m.lod.map(([v0, n, i0, ni]) => {
      const P = new Float32Array(n * 3), N = new Int8Array(n * 4), T = new Float32Array(n * 2), A = new Uint8Array(n * 4);
      for (let k = 0; k < n; k++) { const o = v0 + k; P.set(f.subarray(o * 6, o * 6 + 3), k * 3); for (let j = 0; j < 4; j++) { N[k * 4 + j] = b[o * 24 + 12 + j] << 24 >> 24; A[k * 4 + j] = b[o * 24 + 20 + j]; } if (N[k * 4 + 3] > 60) A[k * 4] += 16; N[k * 4 + 3] = 0; T[k * 2] = half(h[o * 12 + 8]); T[k * 2 + 1] = half(h[o * 12 + 9]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('surf', new THREE.BufferAttribute(A, 4, true)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(idx.subarray(i0, i0 + ni)) : idx.slice(i0, i0 + ni), 1)); return g;
    });
    const a = m.min, c = m.max, mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]; parts[name] = { name, lods, min: a, max: c, mid, rad: Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / 2 };
  }
  return parts;
}
