import * as THREE from 'three';
import { layCity } from '../src/world/city.js'; import { buildCity } from '../src/render/citymesh.js'; import { buildGorge } from '../src/render/vista.js'; import { U } from '../src/render/shaders.js'; import { setClock, setLamps } from '../src/render/atmos.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
R.setSize(innerWidth, innerHeight); document.body.innerHTML = ''; document.body.style.margin = 0; document.body.append(R.domElement);
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.08, 220);
const t0 = performance.now(), L = layCity({ seed: 5, day: 7, flux: 'long' }), C = buildCity(L); sc.add(C.root); const GG = buildGorge(sc); cam.far = 900; cam.updateProjectionMatrix();
window.shot = (x, y, z, yaw, pitch, t) => { cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); setClock(t, y, 1); U.uFogD.value = y < -4 ? 0.033 : 0.021; U.uTime.value = 3; sc.background = U.uFog.value; setLamps(L.lamps, cam.position, 1); R.render(sc, cam); return { calls: R.info.render.calls, tris: R.info.render.triangles, ms: performance.now() - t0 }; };
window.ready = true;
