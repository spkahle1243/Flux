"""The painted surfaces of Flux. Each one is designed as a flat picture, then painted over with brush strokes.
python materials.py <outdir> [name ...]"""
import numpy as np, ctypes, sys, os, cv2
from scipy import ndimage as nd
N = 1024
LIB = ctypes.CDLL(os.environ.get('PAINTER', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'painter.so'))); F = ctypes.POINTER(ctypes.c_float)
def hexc(h): h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16) for i in (0, 2, 4)]) / 255; return (c ** 2.2).astype(np.float32)
def noise(f, seed, n=N, fy=None):
    """tileable value noise, f cells across"""
    fy = fy or f; r = np.random.default_rng(seed); g = r.random((fy, f)).astype(np.float32); x = np.arange(n) * f / n; y = np.arange(n) * fy / n
    i = np.floor(x).astype(int); j = np.floor(y).astype(int); u = x - i; v = (y - j)[:, None]; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
    a = g[j % fy][:, i % f]; b = g[j % fy][:, (i + 1) % f]; c = g[(j + 1) % fy][:, i % f]; d = g[(j + 1) % fy][:, (i + 1) % f]
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v
def fbm(f, seed, o=5, n=N, fy=None, g=.5):
    v = 0; a = 1; t = 0; fy = fy or f
    for k in range(o):
        if f * 2 ** k > n // 2 or fy * 2 ** k > n // 2: break
        v = v + noise(f * 2 ** k, seed + k * 17, n, fy * 2 ** k) * a; t += a; a *= g
    return v / t
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a + b) != 2 else t)
def ramp(cols, t):
    cols = np.array([hexc(c) for c in cols]); t = np.clip(t, 0, 1) * (len(cols) - 1); i = np.minimum(t.astype(int), len(cols) - 2); f = (t - i)[..., None]; return cols[i] * (1 - f) + cols[i + 1] * f
blur = lambda a, s: nd.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s, mode='wrap').astype(np.float32)
Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N
def warp(a, amt, f, seed):
    dx = (fbm(f, seed, 4) - .5) * amt * N; dy = (fbm(f, seed + 5, 4) - .5) * amt * N
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    if a.dtype.kind in 'iu': return a[(yy + dy).astype(int) % N, (xx + dx).astype(int) % N]
    return nd.map_coordinates(a, [yy + dy, xx + dx], order=1, mode='grid-wrap').astype(np.float32)
def blocks(rows, seed, wmin=.2, wmax=.4, joint=.008, rnd=.02, vary=.25):
    """coursed stone: returns id map, signed distance inside each block (in tile units), local uv"""
    r = np.random.default_rng(seed); h = 1 + (r.random(rows) - .5) * vary; h = np.cumsum(np.concatenate([[0], h / h.sum()])); ids = np.zeros((N, N), int); D = np.zeros((N, N), np.float32); U = np.zeros((N, N), np.float32); V = np.zeros((N, N), np.float32); k = 1; info = []
    for q in range(rows):
        y0, y1 = h[q], h[q + 1]; ws = []
        while sum(ws) < 1: ws.append(r.uniform(wmin, wmax))
        ws = np.array(ws) / sum(ws); xs = np.cumsum(np.concatenate([[0], ws])); off = r.random()
        sel = (Y[:, 0] >= y0) & (Y[:, 0] < y1); yy = Y[sel]; xx = (X[sel] + off) % 1
        for a, b in zip(xs[:-1], xs[1:]):
            m = (xx >= a) & (xx < b); cx, cy = (a + b) / 2, (y0 + y1) / 2; hw, hh = (b - a) / 2 - joint, (y1 - y0) / 2 - joint; qx = np.abs(xx - cx) - hw + rnd; qy = np.abs(yy - cy) - hh + rnd
            d = np.minimum(np.maximum(qx, qy), 0) + np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - rnd; T = D[sel]; T[m] = -d[m]; D[sel] = T; I = ids[sel]; I[m] = k; ids[sel] = I; u = U[sel]; u[m] = ((xx - a) / (b - a))[m]; U[sel] = u; v = V[sel]; v[m] = ((yy - y0) / (y1 - y0))[m]; V[sel] = v; k += 1
    return ids, D, U, V
def voro(n, seed, sx=1, relax=2):
    """tileable cells: nearest, second nearest distance, id"""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); p = r.random((n, 2))
    def q(p):
        t = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); t[:, 0] *= sx; return cKDTree(t)
    g = np.stack([X.ravel() * sx, Y.ravel()], 1)
    for _ in range(relax):
        d, i = q(p).query(g[::16]); i = i % n; sh = g[::16] / [sx, 1]; dl = (sh - p[i] + .5) % 1 - .5; p = (p + np.stack([np.bincount(i, dl[:, k], n) / np.maximum(1, np.bincount(i, minlength=n)) for k in (0, 1)], 1)) % 1
    d, i = q(p).query(g, k=2); return d[:, 0].reshape(N, N).astype(np.float32), d[:, 1].reshape(N, N).astype(np.float32), (i[:, 0] % n).reshape(N, N)
def per(ids, seed): r = np.random.default_rng(seed).random(ids.max() + 2).astype(np.float32); return r[ids]
def cracks(seed, f=5, w=.012, keep=.5): c = np.abs(fbm(f, seed, 5) - .5); return (1 - sm(0, w, c)) * sm(keep - .06, keep + .1, fbm(4, seed + 9, 3))
def paint(rgb, h, ang=None, length=None, layers=None, seed=1, jitter=.16, angj=.9, imp=.10, finest=True):
    src = np.dstack([np.clip(rgb, 0, 2), h]).astype(np.float32); can = blur(src, 40).copy(); ang = np.zeros((N, N), np.float32) if ang is None else ang.astype(np.float32); length = np.ones((N, N), np.float32) if length is None else length.astype(np.float32)
    # strokes follow strong edges in the picture
    lum = blur(src[..., :3].mean(2) + .5 * src[..., 3], 3); gx = nd.sobel(lum, 1, mode='wrap'); gy = nd.sobel(lum, 0, mode='wrap'); s = blur(np.dstack([gx * gx - gy * gy, 2 * gx * gy]), 5); mag = np.hypot(s[..., 0], s[..., 1]); ea = .5 * np.arctan2(s[..., 1], s[..., 0]) + np.pi / 2; k = sm(.0012, .012, mag)
    c = (1 - k) * np.cos(2 * ang) + k * np.cos(2 * ea); d = (1 - k) * np.sin(2 * ang) + k * np.sin(2 * ea); A = (.5 * np.arctan2(d, c)).astype(np.float32); len2 = (length * (1 - .35 * k)).astype(np.float32)
    P = lambda a: a.ctypes.data_as(F)
    for j, (w, L, thr, cov, op) in enumerate(layers or [(70, 190, 0, 2.2, .85), (36, 110, .02, 2.2, .8), (18, 62, .035, 2.1, .8), (9, 34, .05, 1.9, .85), (4.5, 18, .07, 1.7, .9)]):
        b = np.ascontiguousarray(blur(src, w * .22)); can = np.ascontiguousarray(can); LIB.layer(P(b), P(can), P(A), P(len2), N, ctypes.c_float(w), ctypes.c_float(L), ctypes.c_float(jitter * (1 - j * .13)), ctypes.c_float(angj * (1 - j * .12)), ctypes.c_float(thr), ctypes.c_float(cov), ctypes.c_float(op), ctypes.c_float(imp * (w / 36) ** .35), seed * 31 + j)
    return can[..., :3], can[..., 3]

# ---- the surfaces. height 0..1; rgb linear ------------------------------------------------
def plaster(s=11):
    """clay plaster, trowelled by hand and baked: a warm neutral the game tints per house, mud brick where it has flaked"""
    n = fbm(3, s); m = fbm(7, s + 3, 5); run = fbm(22, s + 7, 4, fy=2); c = ramp(['#b89a80', '#ceae92', '#ddc0a4', '#e9d3b8'], n * .55 + m * .45 + .05)
    tr = fbm(10, s + 12, 3, fy=5); c = c * (.94 + .12 * sm(.45, .7, tr))[..., None]; c = mix(c, c * hexc('#c79a7a') / .55, sm(.55, .72, run) * .22)
    bare = sm(.70, .72, warp(fbm(4, s + 40, 5), .05, 9, s)); ids, D, _, _ = blocks(15, s, .12, .2, .006, .01); st = ramp(['#7d5641', '#946650', '#a5765a', '#8a624c'], per(ids, s)) * (.62 + .5 * sm(0, .016, D))[..., None]; lip = np.clip(blur(bare, 2.5) - blur(bare, 7), 0, 1) * 2
    c = mix(c, st, bare); c = c * (1 + lip[..., None] * .9); cr = cracks(s + 2, 4, .008, .52) * (1 - bare); c = c * (1 - .45 * cr[..., None]); h = .62 + (m - .5) * .25 + (tr - .5) * .08 - bare * (.34 - .2 * sm(0, .016, D)) - cr * .2
    return paint(c, h, np.full((N, N), .25) + (n - .5) * 2.4, seed=s, jitter=.17, angj=1.2)
def ashlar(s=21, rows=6, wmin=.22, wmax=.42, cols=('#8f6550', '#b2846a', '#c99a7a', '#d9ae8a', '#b9927a'), joint=.0034):
    """dressed sandstone, rose to honey, every block its own colour; light painted in from above"""
    ids, D, u, v = blocks(rows, s, wmin, wmax, joint, .016); D = D + (fbm(40, s + 5, 3) - .5) * .012 + (fbm(9, s + 6, 4) - .5) * .008; t = per(ids, s + 1); m = fbm(8, s + 2, 5); big = fbm(3, s + 8)
    c = ramp(cols, t * .62 + m * .5 - .05) * (.88 + .24 * big)[..., None]; hue = per(ids, s + 4); c = mix(c, c * np.array([1.08, .98, .86]), sm(.6, .9, hue) * .7); c = mix(c, c * np.array([1.06, .90, .86]), sm(.3, .05, hue) * .6)
    bed = fbm(6, s + 40, 4, fy=24); c = c * (.92 + .16 * bed)[..., None]  # the bedding of the stone shows as fine bands
    inside = sm(-.001, .0045, D); edge = sm(.0, .008, D) * (1 - sm(.008, .022, D)); face = sm(.006, .05, D)
    top = np.clip(1 - v * 2.2, 0, 1); bot = np.clip(v * 2.2 - 1.2, 0, 1); c = c * (1 + edge * (.45 * top + .10) - edge * bot * .28 + (top - bot) * .08 * face)[..., None]
    chip = sm(.60, .66, fbm(26, s + 12, 3)) * (1 - sm(.014, .034, D)); c = mix(c, c * 1.18, chip * .7); cr = cracks(s + 15, 6, .009, .58); c = c * (1 - .45 * (cr * inside)[..., None]); j = hexc('#6e4e3d') * (1 + m[..., None] * .6); c = mix(j, c, inside)
    tone = per(ids, s + 30); h = .16 + inside * (.36 + .18 * face + (tone - .5) * .16 + (m - .5) * .22 - chip * .12) - cr * .1
    return paint(c, h, (per(ids, s + 3) - .5) * 1.5 + .15, seed=s, jitter=.15, angj=1.0)
def rubble(s=31):
    """field stone in mud mortar: sandstone, a few dark river cobbles"""
    a, b, ids = voro(150, s, 1.0, 1); a, b = warp(a, .03, 8, s), warp(b, .03, 8, s); ids = warp(ids, .03, 8, s); D = (b - a) * .5; m = fbm(9, s, 5); t = per(ids, s); c = ramp(['#6d5040', '#92684f', '#b48a6a', '#c8a07c', '#7a6a5e'], t * .7 + m * .45); ins = sm(.0, .007, D); ed = ins * (1 - sm(.007, .020, D)); gy = np.clip(-nd.sobel(blur(D, 2), 0, mode='wrap') * 60, -1, 1)
    c = c * (1 + ed * .5 * np.clip(-gy, 0, 1) - ed * .3 * np.clip(gy, 0, 1))[..., None]; c = mix(hexc('#5a4334') * np.ones((N, N, 3)), c, ins); return paint(c, .15 + ins * (.4 + .2 * sm(.01, .05, D) + (t - .5) * .25 + (m - .5) * .2), per(ids, s + 2) * 3.1, seed=s, jitter=.17)
def timber(s=41):
    """acacia and palm wood, bleached by the sun: grey on top, honey where it was sheltered"""
    w = warp(X, .02, 4, s); g = fbm(48, s, 4, fy=3); r = fbm(14, s + 4, 4, fy=2); kn = sum(np.exp(-(((X - a + .5) % 1 - .5) ** 2 * 900 + ((Y - b + .5) % 1 - .5) ** 2 * 260)) for a, b in [(.2, .3), (.66, .72), (.45, .9)]); line = np.abs(np.sin((w * 34 + r * 3.2 + kn * 2.4) * np.pi)); c = ramp(['#3a2c22', '#5c4836', '#7b644d', '#988066', '#ad987d'], g * .6 + line * .25 + r * .25 - .02)
    c = c * (1 - .5 * np.clip(kn, 0, 1))[..., None]; sp = (1 - sm(0, .05, line)) * sm(.5, .62, r); c = c * (1 - .6 * sp)[..., None]; silver = sm(.5, .72, fbm(6, s + 9, 4, fy=2)); c = mix(c, hexc('#a39a8c') * (.6 + .5 * g[..., None]), silver * .4); return paint(c, .4 + g * .3 + line * .15 - sp * .35, np.full((N, N), np.pi / 2), np.full((N, N), 1.7), seed=s, jitter=.15, angj=.16, imp=.16)
def roof(s=51, cols=('#5c2f22', '#7d4130', '#9a5639', '#ad6b48', '#8a6a52')):
    """fired clay tiles, faded to dust at the top of each"""
    R = 12; C = 14; row = np.floor(Y * R).astype(int); fx = X * C + (row % 2) * .5 + (np.random.default_rng(s).random(R)[row] - .5) * .25; col = np.floor(fx).astype(int) % C; ids = row * C + col + 1; u = fx % 1 - .5; v = (Y * R) % 1; jit = (per(ids, s + 2) - .5) * .26; vv = v + jit * .5; rd = .97 - (u * u) * .95; t = per(ids, s); m = fbm(14, s + 5, 4)
    body = sm(0, .05, rd + jit * .4 - v) * sm(.0, .035, .5 - np.abs(u)); c = ramp(cols, t * .72 + m * .38 - .02); c = c * (.62 + .55 * sm(.0, .75, v))[..., None]; lip = sm(.74, .90, v - jit * .4 + u * u * .95) * body; c = c * (1 + lip * .45)[..., None]; under = hexc('#3a2219') * np.ones((N, N, 3)); c = mix(under, c, body); dust = sm(.55, .74, fbm(5, s + 11, 4)); c = mix(c, hexc('#c9a882') * (.6 + .6 * m[..., None]), dust * .35); h = .12 + body * (.25 + .5 * v + (t - .5) * .2)
    return paint(c, h, np.full((N, N), np.pi / 2), np.full((N, N), .85), seed=s, jitter=.16, angj=.5)
def paving(s=61):
    """sandstone flags worn smooth, sand in the joints"""
    a, b, ids = voro(70, s, 1.0, 2); a, b = warp(a, .02, 6, s), warp(b, .02, 6, s); ids = warp(ids, .02, 6, s); D = (b - a) * .5; m = fbm(8, s, 5); t = per(ids, s); c = ramp(['#8a5f43', '#a7714f', '#bb8862', '#cc9d73', '#b07c5e'], t * .65 + m * .45 - .03); ins = sm(.0, .0055, D); ed = ins * (1 - sm(.005, .016, D)); c = c * (1 + ed * .30)[..., None] * (.9 + .2 * fbm(3, s + 4))[..., None]; c = mix(hexc('#a88660') * np.ones((N, N, 3)) * (.8 + .3 * m[..., None]), c, ins); cr = cracks(s + 5, 5, .008, .54); c = c * (1 - .35 * cr)[..., None]
    wear = sm(.5, .7, fbm(5, s + 9, 4)) * ins; c = mix(c, c * 1.16, wear); return paint(c, .2 + ins * (.4 + (t - .5) * .22 + (m - .5) * .2 + .08 * sm(.01, .05, D)) - cr * .1, per(ids, s + 2) * 3.1, seed=s, jitter=.14)
def snow(s=71):
    """sand (the layer keeps its old name): wind ripples over soft dunes, light on their faces, a little dark grit in the troughs"""
    d = fbm(4, s, 5) * .55 + fbm(11, s + 2, 4) * .45; bend = (fbm(3, s + 4, 4) - .5) * 1.4 + (fbm(9, s + 6, 3) - .5) * .25; ph = (Y * 46 + X * 9 + bend * 9) % 1; rip = np.where(ph < .72, ph / .72, (1 - ph) / .28)  # long gentle windward face, short steep lee
    fade = sm(.3, .7, fbm(5, s + 21, 4)); hb = blur(d * .9 + rip * (.012 + .022 * fade), 2.5); gx = nd.sobel(hb, 1, mode='wrap'); gy = nd.sobel(hb, 0, mode='wrap'); li = np.clip(-(gy * .8 + gx * .5) * 20, -1, 1)
    c = ramp(['#a9825c', '#c29a6e', '#d6b283', '#e3c497', '#ecd4aa'], .55 + li * .32 + (d - .5) * .45); grit = sm(.62, .8, fbm(13, s + 8, 4)) * sm(.8, .95, rip); c = mix(c, hexc('#8a6a52') * np.ones((N, N, 3)), grit * .25)
    return paint(c, hb * 1.1, np.full((N, N), np.arctan2(1, 9 / 46)) + bend * .2, np.full((N, N), .9), layers=[(60, 120, 0, 2.2, .85), (30, 70, .015, 2.2, .8), (15, 38, .022, 2.2, .8), (8, 22, .03, 2, .85)], seed=s, jitter=.05, angj=.4, imp=.05)
def rock(s=81):
    """cliff sandstone in beds: red below, rose and bone above, cracked into tall blocks, streaked where water ran"""
    bend = warp(Y, .03, 3, s); strata = fbm(2, s + 1, 5, fy=40); band = (bend * 9 + strata * 1.6) % 1; tone = ramp(['#4e2c20', '#6e3e2c', '#8c5640', '#a87258', '#c4987a', '#d9b998'], np.clip((np.sin(band * 6.283) * .5 + .5) * .5 + fbm(5, s + 3, 4) * .6 - .05, 0, 1))
    a, b, i = voro(46, s, .45, 0); D = warp(b - a, .06, 5, s); joint = 1 - sm(.0, .012, D); m = fbm(8, s, 5); ledge = sm(.9, .97, band); c = tone * (.85 + .25 * m)[..., None]
    c = c * (1 - .55 * joint)[..., None] * (1 + .35 * ledge)[..., None]; streak = sm(.55, .7, fbm(30, s + 9, 3, fy=2)) * sm(.4, .6, fbm(3, s + 11, 3)); c = mix(c, c * np.array([.62, .58, .58]), streak * .45)
    return paint(c, .3 + m * .2 + ledge * .25 - joint * .3 + (band - .5) * .1, np.zeros((N, N)) + (m - .5) * .6, np.full((N, N), 1.4), seed=s, jitter=.16, angj=.5, imp=.14)
def bronze(s=91):
    m = fbm(6, s, 5); v = sm(.48, .66, fbm(9, s + 4, 5)); run = fbm(30, s + 7, 4, fy=3); c = ramp(['#231a12', '#453220', '#6d5030', '#94713f'], m * .9); g = ramp(['#2d4644', '#46655e', '#6b877b'], m * .5 + run * .5); c = mix(c, g, np.clip(v * .8 + sm(.6, .72, run) * .4, 0, 1)); return paint(c, .5 + (m - .5) * .3, np.full((N, N), np.pi / 2) + (m - .5), seed=s, jitter=.16, angj=.8)
def cloth(s=101):
    """canvas and linen for shades and canopies, bleached cream, darker in the folds and along the seams"""
    fold = fbm(9, s, 3, fy=2); m = fbm(10, s + 3, 5); w = np.abs(np.sin((X + (fold - .5) * .12) * np.pi * 10)); seam = 1 - sm(0, .012, np.abs((X * 3) % 1 - .5) - .48 + .012)
    c = ramp(['#7d6c56', '#a8987c', '#c9bb9c', '#ddd1b6'], w * .4 + fold * .45 + m * .25 + .02); c = c * (1 - .25 * seam)[..., None]; dust = sm(.6, .76, fbm(7, s + 8, 5)); c = mix(c, hexc('#b99470') * np.ones((N, N, 3)), dust * .3)
    return paint(c, .4 + w * .3, np.full((N, N), np.pi / 2), np.full((N, N), 1.6), seed=s, jitter=.14, angj=.25)
def ice(s=111):
    """open water (the layer keeps its old name): green in the deep, the sky laid on it in long broken streaks"""
    d = fbm(3, s, 5); v = fbm(5, s + 4, 5, fy=18); w = fbm(20, s + 7, 3, fy=90); streak = sm(.56, .72, v * .6 + w * .5); c = ramp(['#1e3a35', '#2c514a', '#3f6b61', '#5f8a7e'], d * .6 + (v - .5) * .4 + .1)
    c = mix(c, hexc('#a7c2b8') * np.ones((N, N, 3)), streak * .45); silt = sm(.55, .8, fbm(4, s + 9, 4)); c = mix(c, hexc('#7d7458') * np.ones((N, N, 3)), silt * .25)
    return paint(c, .3 + d * .25 + streak * .3, np.zeros((N, N)) + (d - .5) * .3, np.full((N, N), 2.2), seed=s, jitter=.08, angj=.15, imp=.08)
def frieze(s=121):
    """carved and painted relief, four bands to a tile: chevrons, arches, lozenges, palm flames. Raised work is painted in ochre, red and blue-black, the ground left as stone"""
    h = np.zeros((N, N), np.float32) + .35; m = fbm(8, s, 5); P = np.zeros((N, N), np.float32)
    def band(y0, y1, f, pig): k = (Y >= y0) & (Y < y1); v = (Y - y0) / (y1 - y0); g = f(v); h[k] = g[k]; P[k] = pig
    def wave(v):
        x = (X * 8) % 1; z = np.abs(((x * 2 + v * 1.6) % 1) - .5); return .34 + .34 * sm(.22, .16, z) * sm(.08, .14, v) * sm(.92, .86, v) + .34 * (sm(.02, .05, v) * sm(.08, .05, v) + sm(.92, .95, v) * sm(.98, .95, v))
    def arc(v): x = (X * 8) % 1 - .5; y = 1 - v; r = np.hypot(x, np.maximum(y - .42, 0)); in_ = sm(.36, .33, np.where(y > .42, r, np.abs(x))); out = sm(.48, .44, np.where(y > .42, r, np.abs(x))); return .62 * (1 - out) + out * (1 - in_) * .86 + in_ * .12
    def dia(v): x = np.abs((X * 8) % 1 - .5); d = x + np.abs(v - .5) * .9; return .3 + .42 * sm(.46, .42, d) * (1 - sm(.36, .32, d)) + .5 * sm(.22, .10, d) + .4 * sm(.05, .1, v) * sm(.02, .0, v)
    def flame(v): x = (X * 4) % 1 - .5; y = 1 - v; w = .30 * np.maximum(np.sin(np.clip(y, 0, 1) * np.pi), 0) ** .8 * (1 - y * .55); d = np.abs(x + .07 * np.sin(y * 7)) - w; o = sm(.0, -.03, d); i = sm(-.08, -.11, d); return .34 + .42 * (o - i) + .2 * i
    band(0, .25, wave, 0); band(.25, .5, arc, 1); band(.5, .75, dia, 2); band(.75, 1, flame, 3); h = warp(h, .004, 16, s) + (m - .5) * .08; hb = blur(h, 1.5); gy = nd.sobel(hb, 0, mode='wrap'); cav = np.clip(blur(h, 9) - hb, 0, 1)
    ground = ramp(['#9c7257', '#b88b6c', '#cfa483', '#dcb593'], .3 + hb * .5 + (m - .5) * .5); pig = np.stack([hexc(c) for c in ('#8e3826', '#2c3038', '#c08a3c', '#7f3422')]); inner = np.stack([hexc(c) for c in ('#c58a3e', '#8e3826', '#2c3038', '#d8c7a6')])
    raised = sm(.5, .6, hb); top = sm(.72, .8, hb); col = pig[P.astype(int)] * (.8 + .4 * m[..., None]); col = mix(col, inner[P.astype(int)] * (.8 + .4 * m[..., None]), top)
    flake = sm(.55, .66, fbm(12, s + 4, 4)); c = mix(ground, col, raised * (1 - flake * .7)); c = c * np.clip(1 + gy * .7, .6, 1.6)[..., None] * (1 - 1.3 * cav)[..., None]
    return paint(c, h, np.zeros((N, N)), np.full((N, N), .7), layers=[(34, 80, 0, 2.2, .85), (14, 40, .02, 2.2, .85), (7, 22, .03, 2.2, .9), (3.6, 12, .04, 2, .9)], seed=s, jitter=.12)
def glass(s=131):
    """a window: a carved wooden screen (eight-point stars on a square lattice) over the dark of the room; height marks the holes so a lamp can show through"""
    u = (X * 8) % 1 - .5; v = (Y * 8) % 1 - .5; sq = np.maximum(np.abs(u), np.abs(v)); dm = (np.abs(u) + np.abs(v)) / 1.414; star = np.minimum(sq, dm * 1.1); bar = np.minimum(np.abs(u), np.abs(v)); hole = sm(.03, .05, bar) * sm(.36, .30, star) + sm(.18, .14, star)
    hole = np.clip(hole, 0, 1); m = fbm(9, s, 4); wood = ramp(['#3c2a1e', '#5c4330', '#78593f', '#8e6e50'], m * .6 + .3 + np.clip(.4 - star, 0, 1) * .5); dark = ramp(['#0d0a08', '#1b1410', '#2a2019'], m)
    c = mix(wood, dark, hole); a, h = paint(c, hole * (.55 + .45 * m) + (1 - hole) * .15, np.full((N, N), .78), np.full((N, N), .5), seed=s, jitter=.12); return a, h
def slate(s=141):
    """mud brick (the layer keeps its old name): sun-dried blocks laid in mud, the plaster gone"""
    ids, D, u, v = blocks(14, s, .12, .2, .009, .012, vary=.2); t = per(ids, s + 1); m = fbm(8, s + 2, 5); straw = fbm(60, s + 5, 3, fy=20)
    c = ramp(['#8a6a50', '#a3805f', '#b38f6d', '#c3a07c'], t * .6 + m * .5 + straw * .15 - .05); inside = sm(-.001, .006, D); top = np.clip(1 - v * 2.2, 0, 1); edge = sm(.0, .01, D) * (1 - sm(.01, .03, D)); c = c * (1 + edge * .3 * top)[..., None]
    erode = sm(.55, .7, fbm(10, s + 9, 4)) * (1 - sm(.0, .03, D)); c = mix(hexc('#7a5a44') * (1 + m[..., None] * .5), c, inside * (1 - erode * .5)); skin = sm(.56, .6, warp(fbm(4, s + 30, 5), .05, 8, s)); c = mix(c, ramp(['#b3906e', '#c7a583', '#d4b493'], fbm(9, s + 31, 4)), skin); h = np.maximum(.2 + inside * (.4 + (t - .5) * .15 + (m - .5) * .2 - erode * .2), skin * .68)
    return paint(c, h, (per(ids, s + 3) - .5) * 1.2, seed=s, jitter=.16, angj=.9)
def wool(s=151):
    """neutral cloth and hide for people; tinted in the game"""
    m = fbm(9, s, 5); w = fbm(24, s + 3, 3, fy=8); c = ramp(['#565350', '#827e78', '#a5a19a', '#bab6ae'], m * .55 + w * .5 - .03); return paint(c, .4 + w * .3 + m * .1, np.full((N, N), np.pi / 2) + (m - .5) * 1.2, np.full((N, N), 1.2), seed=s, jitter=.15, angj=.6)
def pine(s=161):
    """leaves (the layer keeps its old name): small olive leaves in clumps, sun on the tops, dark gaps between"""
    a, b, i = voro(220, s, 1, 1); a = warp(a, .02, 12, s); t = per(warp(i, .02, 12, s), s); blob = sm(.05, .0, a - .018); m = fbm(10, s + 2, 5); leaf = fbm(90, s + 4, 2); up = np.clip(.5 - (Y * 220 % 1) * 0 + (m - .5), 0, 1)
    c = ramp(['#1f2614', '#34401f', '#4f5d2d', '#6b783c', '#8b9150'], blob * .45 + t * .3 + leaf * .35 + (m - .5) * .4); dry = sm(.6, .76, fbm(5, s + 7, 4)); c = mix(c, hexc('#8a7a4a') * np.ones((N, N, 3)), dry * .3)
    return paint(c, .2 + blob * .45 + leaf * .25, (t - .5) * 3, np.full((N, N), .7), layers=[(30, 60, 0, 2.2, .85), (14, 32, .02, 2.2, .85), (7, 18, .03, 2, .85), (3.5, 10, .04, 1.8, .9)], seed=s, jitter=.18, angj=1.2)
ORDER = [plaster, ashlar, rubble, timber, roof, paving, snow, rock, bronze, cloth, ice, frieze, glass, slate, wool, pine]
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); pick = sys.argv[2:]
    for f in ORDER:
        if pick and f.__name__ not in pick: continue
        c, h = f(); h = np.clip(h, 0, 1); rgb = (np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8); cv2.imwrite(f'{out}/{f.__name__}.png', np.dstack([rgb[..., ::-1], (h * 255).astype(np.uint8)])); print(f.__name__, rgb.mean((0, 1)).round(), flush=True)
