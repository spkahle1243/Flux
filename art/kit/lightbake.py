"""Bakes the light nobody sees coming: how much sky reaches each cubic metre, and what every lamp throws, round corners included.
python lightbake.py scene.json city.kit out.vol   (scene.json is written by tools/lookshot.mjs)"""
import sys, json, struct, numpy as np, math
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
sc = json.load(open(sys.argv[1])); b = open(sys.argv[2], 'rb').read(); jl = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + jl]); nv, ni = H['nv'], H['ni']; o = 8 + jl; V = np.frombuffer(b, dtype=[('p', '<f4', 3), ('r', 'V12')], count=nv, offset=o)['p']; I = np.frombuffer(b, '<u4', ni, o + nv * 24)
tri = []; lo, hi = np.array(sc['min'], float), np.array(sc['max'], float)
for name, M in sc['items'].items():
    v0, n, i0, c = H['mods'][name]['lod'][-1]; P = V[v0:v0 + n][I[i0:i0 + c]]
    for m in M:
        m = np.array(m).reshape(4, 4).T; q = P @ m[:3, :3].T + m[:3, 3]; a, z = q.min(0), q.max(0)
        if (a < hi + 45).all() and (z > lo - 45).all(): tri.append(q.reshape(-1, 3, 3))
T = np.concatenate(tri).astype(np.float32); S = rs.EmbreeScene(); TriangleMesh(S, T); print(len(T), 'tris'); cell = np.array(sc.get('cell', [1.0, .8, 1.0])); D = np.round((hi - lo) / cell).astype(int); g = np.stack(np.meshgrid(*[(np.arange(d) + .5) / d * (h - l) + l for d, l, h in zip(D, lo, hi)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); N = len(g)
# which points are inside something solid? they borrow from their neighbours later
R = 96; sky = np.zeros(N, np.float32); hits = np.zeros(N, np.float32); short = np.zeros(N); bounce = []
K = np.array([(lambda z, a: (math.cos(a) * math.sqrt(1 - z * z), z, math.sin(a) * math.sqrt(1 - z * z)))(1 - 2 * (i + .5) / R, i * 2.39996) for i in range(R)], np.float32); L = sc['lamps']; lamp = np.zeros((N, 3), np.float32)
for l in L:
    p = np.array([l['x'], l['y'], l['z']]); d = p - g; r = np.linalg.norm(d, axis=1); ok = np.where(r < l['r'] * 1.6)[0]; acc = np.zeros(len(ok))
    for k in range(6): # a lamp is not a point
        j = p + np.random.default_rng(k).normal(0, .16, 3); dd = (j - g[ok]).astype(np.float32); rr = np.linalg.norm(dd, axis=1); h = S.run(g[ok], (dd / rr[:, None]).astype(np.float32), dists=(rr - .35).astype(np.float32), query='DISTANCE'); acc += (h >= rr - .36) / 6
    f = acc / (1.2 + (r[ok] ** 2) * .55) * np.clip(1 - r[ok] / (l['r'] * 1.6), 0, 1); lamp[ok] += (f * l['p'])[:, None] * np.array(l['c'])
vol = lambda a: a.reshape(*D, -1); LG = vol(lamp)
def look(p, A): q = np.clip(((p - lo) / (hi - lo) * D).astype(int), 0, D - 1); return A[q[:, 0], q[:, 1], q[:, 2]]
ind = np.zeros((N, 3), np.float32)
for d in K:
    h = S.run(g, np.repeat(d[None], N, 0), dists=np.full(N, 60, np.float32), query='DISTANCE'); far = h >= 59.9; w = (1.0 if d[1] > -.1 else .25); sky += np.where(far, w * (0.55 + .45 * max(0, d[1])), 0); hits += w * (0.55 + .45 * max(0, d[1])); short += h < .25; hit = ~far; ind[hit] += look(g[hit] + d * np.maximum(h[hit, None] - .7, 0), LG) * .55
sky /= hits; ind /= R; lamp += ind * 2.6
# second bounce of sky: soft lift near open air
SK = sky.reshape(D); from scipy import ndimage as nd; bad = (short > R * .45).reshape(D); wgt = (~bad).astype(np.float32)
def fill(A, s=1.1): n = nd.gaussian_filter(A * wgt, s); w = nd.gaussian_filter(wgt, s); return np.where(bad, n / np.maximum(w, 1e-3), A)
SK = fill(SK); SK = .8 * nd.gaussian_filter(SK, .7) + .2 * nd.gaussian_filter(SK, 3); LM = np.stack([nd.gaussian_filter(fill(vol(lamp)[..., c]), .6) for c in range(3)], -1); out = np.zeros((*D, 4), np.uint8); out[..., :3] = np.clip(np.sqrt(LM / 6) * 255, 0, 255); out[..., 3] = np.clip(SK * 1.25 * 255, 0, 255); o = out.transpose(2, 1, 0, 3) # z,y,x
open(sys.argv[3], 'wb').write(struct.pack('<4s3I6f', b'FLXV', *map(int, D), *lo, *hi) + o.tobytes()); print('volume', D, 'sky', SK.mean().round(2), 'lamp max', LM.max().round(2), 'bad', bad.mean().round(2))
