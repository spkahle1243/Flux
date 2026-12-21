// The painted material. One material draws every built thing: the surface is picked per vertex from a stack of paintings.
import * as THREE from 'three/webgpu';
import { Fn, attribute, texture, texture3D, uv, uniform, vec2, vec3, vec4, float, int, positionWorld, normalWorldGeometry, positionView, normalView, cameraPosition, cameraViewMatrix, dFdx, dFdy, mix, smoothstep, clamp, max, min, pow, dot, cross, sign, abs, normalize, length, exp, fract, floor, sin, faceDirection, varying, select, mx_noise_float, oneMinus, reflect, uniformArray } from 'three/tsl';
export const SURF = 'plaster ashlar rubble timber roof paving snow rock bronze cloth ice frieze glass slate wool pine'.split(' ');
export async function loadSurfaces(base, size = 1024, aniso = 8) {
  const n = SURF.length, data = new Uint8Array(size * size * 4 * n), c = new OffscreenCanvas(size, size), x = c.getContext('2d', { willReadFrequently: true });
  const px = async (u) => { const b = await createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none' }); x.drawImage(b, 0, 0, size, size); b.close?.(); return x.getImageData(0, 0, size, size).data; };
  for (let i = 0; i < n; i++) { const a = await px(`${base}${SURF[i]}.webp`), o = i * size * size * 4; data.set(a, o); const h = await px(`${base}${SURF[i]}.h.webp`); for (let k = 0; k < size * size; k++) data[o + k * 4 + 3] = h[k * 4]; }
  const t = new THREE.DataArrayTexture(data, size, size, n); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
// What people wear, desert clothes: eight to a row: robe, shawl and head wrap, sash, leather, canvas, trousers, skin, dark. A part's tint.w picks the row.
const dyes = ['#cdb791 #33415e #a3432c #5e4430 #b09b72 #7a6650 #a37e67 #2a221c', '#ddd4bf #8a6a35 #3a4a6e #4c3524 #8c7c5c #3d3128 #b98a6a #231c17', '#3c4a68 #2c3348 #d0ccbe #3a322c #6a6a66 #2b2c30 #8a6448 #17181b', '#ad8f66 #6b5a48 #dccfb2 #4c3524 #7d7256 #40382f #b98a6a #211d1a', '#6e5236 #4a3a2c #8c6a3c #3e2e22 #7a7358 #37382f #9a7458 #1e1e1a', '#7f4030 #553a38 #b49c70 #4a352a #7d6f5c #3c302d #8a6450 #1f1a19', '#5e5a66 #46424f #c08a3e #46362e #77706a #35333a #b98a6a #1c1b1f', '#c6baa2 #615c52 #7c2f24 #54412f #8a8069 #45413a #b98a6a #23201c'];
export const PALETTE = uniformArray(dyes.join(' ').split(' ').map((h) => new THREE.Color(h)), 'color');
// Everything the light director can turn.
export const L = {
  sunDir: uniform(new THREE.Vector3(-0.62, 0.62, -0.34).normalize()), sky: uniform(new THREE.Color(0.52, 0.66, 0.70)), bounce: uniform(new THREE.Color(0.30, 0.285, 0.26)), skyI: uniform(1.0), lampI: uniform(1.0),
  fogNear: uniform(new THREE.Color(0.10, 0.17, 0.20)), fogFar: uniform(new THREE.Color(0.235, 0.335, 0.365)), fogSun: uniform(new THREE.Color(1.35, 1.12, 0.78)), fogD: uniform(0.0030), mistY: uniform(-46), mistD: uniform(0.0075), glow: uniform(1.0), lit: uniform(0.3), snow: uniform(1.0), time: uniform(0),
  volMin: uniform(new THREE.Vector3(0, 0, 0)), volSize: uniform(new THREE.Vector3(1, 1, 1)), volOn: uniform(0), zenith: uniform(new THREE.Color(0.30, 0.40, 0.52)), cloud: uniform(0.52), wind: uniform(new THREE.Vector2(1.6, 0.4)), snowfall: uniform(1), frost: uniform(0.0), sat: uniform(1.0),
};
export const haze = Fn(([p, col]) => { // air: dark and clear near you, pale and thick far away, gold towards the light
  const v = p.sub(cameraPosition), d = length(v), dir = v.div(max(d, 0.001)), s = max(dot(dir, L.sunDir), 0), low = smoothstep(L.mistY.add(34), L.mistY.sub(16), p.y), k = d.mul(L.fogD).add(d.mul(L.mistD).mul(low)), f = oneMinus(exp(k.negate()));
  const far = mix(L.fogNear, L.fogFar, smoothstep(0.15, 0.85, f)), tint = mix(far, L.fogSun, pow(s, 5).mul(0.62).mul(smoothstep(0.1, 0.8, f))).mul(mix(float(1.22), float(0.50), smoothstep(-0.02, 0.62, dir.y))); return mix(col, tint, clamp(f, 0, 0.985)); });
const relief = Fn(([h0, hx, hy, k]) => { // bump from the painting's own thickness
  const sx = dFdx(positionView), sy = dFdy(positionView), n = normalView, r1 = cross(sy, n), r2 = cross(n, sx), det = dot(sx, r1).mul(faceDirection), g = sign(det).mul(hx.sub(h0).mul(r1).add(hy.sub(h0).mul(r2))).mul(k); return normalize(abs(det).mul(n).sub(g)); });
export function surfaceMaterial(tex, vol, { rich = true, instanced = true, tintMin = 0.8 } = {}) {
  const m = new THREE.MeshStandardNodeMaterial(); m.side = THREE.FrontSide; const a = varying(attribute('surf', 'vec4')), code = a.x.mul(255).add(0.5).floor(), layer = int(code.mod(16)), ao0 = a.y, edge = a.z, rnd = a.w, st = uv().mul(vec2(1, -1)), glowA = code.greaterThan(15.5).select(1.0, 0.0), tint = instanced ? varying(attribute('tint', 'vec4')) : vec4(1, 1, 1, 0.5);
  const T = texture(tex, st).depth(layer), snN = texture(tex, positionWorld.xz.mul(0.31)).depth(int(6)), snF = texture(tex, positionWorld.xz.mul(0.043).add(0.3)).depth(int(6)), sn = mix(snN, snF.mul(vec4(1.02, 1.02, 1.03, 1)), smoothstep(14, 90, length(positionWorld.sub(cameraPosition)))), T2 = texture(tex, st.mul(0.273).add(0.37)).depth(layer), P = positionWorld, N = normalWorldGeometry;
  const is = (i) => float(layer.equal(int(i)));
  const isGlass = is(12), isIce = is(10), isPlaster = is(0), isTimber = is(3), isBronze = is(8), isSnow = is(6), isWool = is(14);
  const n1 = mx_noise_float(P.mul(0.21)).toVar(), n2 = mx_noise_float(P.mul(vec3(1.15, 0.62, 1.15)).add(7)).toVar();
  const tw = fract(tint.w), ind = clamp(tint.w.sub(1.5).mul(100), 0, 1); // tint.w above 1.5: indoors, under a roof
  // snow lies on what faces up, deepest in the hollows of the paint
  const up = N.y, isRock = clamp(is(7).add(is(4)).add(is(13)), 0, 1), lie = smoothstep(mix(float(0.50), float(0.86), isRock), mix(float(0.80), float(0.975), isRock), up.add(n2.mul(0.22)).add(T.a.sub(0.5).mul(-0.30))).mul(L.snow).mul(oneMinus(ind)).mul(oneMinus(isGlass)).mul(oneMinus(isWool)).mul(oneMinus(isIce)).mul(oneMinus(is(15).mul(0.85))).mul(smoothstep(0.22, 0.60, ao0.add(n1.mul(0.15)))).toVar(), pav = is(5), n3 = mx_noise_float(P.mul(vec3(2.7, 1, 2.7)).add(3)), trod = smoothstep(-0.16, 0.34, n1.mul(1.1).add(n2.mul(0.45)).add(n3.mul(0.28)).add(T.a.sub(0.52).mul(-1.5)));
  const scour = mix(float(1), smoothstep(0.05, 0.55, n1.add(n2.mul(0.4)).add(0.1)), isIce);
  const snowK = clamp(mix(lie, lie.mul(clamp(trod.add(L.snow).sub(1), 0, 1)), pav).mul(scour).add(isSnow), 0, 1).toVar();
  const dye = PALETTE.element(int(tw.mul(8)).mul(8).add(int(rnd.mul(8))));
  m.colorNode = Fn(() => {
    let c = mix(T.rgb, mix(T2.rgb, T2.rgb.mul(T.a.mul(1.1).add(0.45)), 0.8), isIce.mul(0.62)).toVar(); c.mulAssign(T2.a.mul(0.5).add(0.76)); c.assign(mix(c, dye.mul(c.mul(2.9).add(0.05)), isWool)); c.mulAssign(mix(vec3(1), tint.rgb, clamp(isPlaster.add(isWool).add(is(4).mul(0.45)).add(is(13).mul(0.3)).add(is(9).mul(0.2)).add(0.12), 0, 1)));
    c.mulAssign(mix(mix(float(0.80), float(1.20), rnd.mul(0.75).add(tw.mul(0.25))), float(1), isWool)); // every piece is its own stone
    c.mulAssign(n1.mul(0.20).add(1)); c.assign(mix(c, c.mul(vec3(1.12, 0.99, 0.84)), smoothstep(0.0, 0.5, n2).mul(0.5)));
    const wear = edge.mul(smoothstep(0.0, 0.45, n2.add(T.a).sub(0.25))).mul(oneMinus(isGlass)); c.assign(mix(c, c.mul(1.5).add(0.035), wear.mul(0.75))); // worn, light-catching edges
    const fr = smoothstep(0.25, 0.85, n2.mul(0.6).add(0.5).add(edge.mul(0.35)).add(T.a.mul(0.25)).sub(N.y.mul(0.2))).mul(L.frost).mul(oneMinus(ind.mul(0.85))).mul(oneMinus(isGlass)).mul(oneMinus(isIce)).mul(oneMinus(isWool)); c.assign(mix(c, vec3(0.62, 0.70, 0.76).mul(n1.mul(0.25).add(0.9)), fr.mul(0.55))); c.assign(mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, mix(float(1), L.sat, oneMinus(is(9)))));
    const damp = smoothstep(0.75, 0.25, ao0).mul(0.55); c.assign(mix(c, c.mul(vec3(0.46, 0.50, 0.58)), damp)); // dark gathers where hands and brooms never reached
    c.assign(mix(c, mix(sn.rgb, T.rgb, isSnow).mul(vec3(1.0, 1.015, 1.03)), snowK)); return c; })();
  m.roughnessNode = mix(mix(float(0.93), float(0.42), isBronze.mul(0.8).add(isIce.mul(0.85)).add(isGlass)), float(0.85), snowK); m.metalnessNode = isBronze.mul(0.35);
  if (rich) { const dx = dFdx(st), dy = dFdy(st), hx = texture(tex, st.add(dx)).depth(layer).a, hy = texture(tex, st.add(dy)).depth(layer).a; m.normalNode = relief(T.a, hx, hy, mix(float(0.055), float(0.02), snowK).mul(oneMinus(isGlass))); }
  const ao = mix(float(1), ao0, 0.95);
  m.emissiveNode = Fn(() => {
    const nW = normalWorldGeometry, q = P.add(nW.mul(0.9)).sub(L.volMin).div(L.volSize), inV = L.volOn.mul(float(q.x.greaterThan(0).and(q.x.lessThan(1)).and(q.y.greaterThan(0)).and(q.y.lessThan(1)).and(q.z.greaterThan(0)).and(q.z.lessThan(1)))), v = texture3D(vol, clamp(q, 0.001, 0.999)), open = mix(float(0.85), v.a, inV), lamp = v.rgb.mul(v.rgb).mul(inV).mul(6);
    const hemi = mix(L.bounce, L.sky, nW.y.mul(0.5).add(0.5)).mul(L.skyI).mul(open).mul(oneMinus(ind.mul(0.12))).mul(mix(float(1), dot(nW, L.sunDir).mul(0.5).add(0.5), 0.55)), shade = mix(mix(vec3(0.74, 0.72, 0.92), vec3(0.88, 0.78, 0.70), ind), vec3(1), ao).mul(ao); // shadows go violet-blue, never grey
    const col = m.colorNode; let e = col.mul(hemi.add(lamp.mul(L.lampI))).mul(shade).toVar();
    const V = normalize(cameraPosition.sub(P)), rim = pow(oneMinus(abs(dot(V, nW))), 3); e.addAssign(L.sky.mul(rim).mul(0.10).mul(open).mul(ao).mul(oneMinus(isGlass)));
    const thick = smoothstep(0.15, 0.85, T.a); e.addAssign(vec3(0.02, 0.06, 0.05).mul(isIce).mul(oneMinus(snowK)).mul(mix(float(0.35), float(1.25), thick)).mul(mix(float(0.5), float(1.2), open)).mul(L.skyI)); // light down in the water
    const who = fract(sin(rnd.mul(255).add(0.5).floor().mul(0.359).add(tint.w.mul(512).add(0.5).floor().mul(0.8537)).add(P.y.mul(0.31).floor().mul(3.7))).mul(4375.5)), on = float(who.lessThan(L.lit)).mul(isGlass).mul(smoothstep(0.3, 0.7, T.a.mul(1.8))), warm = mix(vec3(1.0, 0.42, 0.11), vec3(1.0, 0.63, 0.27), T.a.mul(who.mul(2).fract())); e.addAssign(warm.mul(on).mul(L.glow).mul(T.a.mul(1.5).add(0.15)).mul(1.35)); // somebody is still keeping the lamps
    e.addAssign(vec3(1.0, 0.50, 0.16).mul(L.lampI).mul(glowA).mul(float(glowA.greaterThan(0.9))).mul(float(rnd.greaterThan(0.995))).mul(isGlass).mul(2.6).mul(L.glow)); return e; })();
  const D = globalThis.location ? new URLSearchParams(location.search).get('dbg') : null; if (D) { m.colorNode = vec3(0); m.normalNode = null; m.emissiveNode = D === 'tex' ? T.rgb : D === 'layer' ? vec3(float(layer).div(15), fract(float(layer).mul(0.37)), fract(float(layer).mul(0.71))) : D === 'sn' ? sn.rgb : D === 'pw' ? vec3(fract(positionWorld.x), 0, fract(positionWorld.z)) : D === 'snk' ? vec3(snowK) : D === 'uv' ? vec3(fract(st), 0) : D === 'one' ? texture(tex, st).depth(int(1)).rgb : vec3(ao0); m.fog = false; }
  m.fog = true; return m;
}
