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
    n = fbm(3, s); m = fbm(7, s + 3, 5); run = fbm(22, s + 7, 4, fy=2); c = ramp(['#6d6355', '#938672', '#ad9f87', '#bdb199'], n * .55 + m * .45 + .08)
    c = mix(c, c * hexc('#b79f82') / .42, sm(.55, .72, run) * .28); grey = sm(.5, .68, fbm(4, s + 21)); c = mix(c, hexc('#7f8486') * (0.8 + .5 * m[..., None]), grey * .38)
    bare = sm(.60, .635, warp(fbm(4, s + 40, 5), .05, 9, s)); ids, D, _, _ = blocks(15, s, .12, .2, .004, .01); st = ramp(['#5b4a3e', '#77604e', '#6a625b', '#84705b'], per(ids, s)) * (.65 + .5 * sm(0, .014, D))[..., None]; lip = np.clip(blur(bare, 2.5) - blur(bare, 7), 0, 1) * 2
    c = mix(c, st, bare); c = c * (1 + lip[..., None] * 1.2); cr = cracks(s + 2, 4, .010, .5) * (1 - bare); c = c * (1 - .55 * cr[..., None]); h = .62 + (m - .5) * .25 - bare * (.34 - .2 * sm(0, .014, D)) - cr * .2
    return paint(c, h, np.full((N, N), .25) + (n - .5) * 2.4, seed=s, jitter=.17, angj=1.2)
def ashlar(s=21, rows=6, wmin=.22, wmax=.42, cols=('#4d4840', '#6f6758', '#8a7f6b', '#a09681', '#77756e'), joint=.0034):
    ids, D, u, v = blocks(rows, s, wmin, wmax, joint, .016); D = D + (fbm(40, s + 5, 3) - .5) * .012 + (fbm(9, s + 6, 4) - .5) * .008; t = per(ids, s + 1); m = fbm(8, s + 2, 5); big = fbm(3, s + 8)
    c = ramp(cols, t * .62 + m * .5 - .05) * (.88 + .24 * big)[..., None]; hue = per(ids, s + 4); c = mix(c, c * np.array([1.12, 1.0, .84]), sm(.6, .9, hue) * .7); c = mix(c, c * np.array([.86, .97, 1.08]), sm(.3, .05, hue) * .7)
    inside = sm(-.001, .0045, D); edge = sm(.0, .008, D) * (1 - sm(.008, .022, D)); face = sm(.006, .05, D)
    top = np.clip(1 - v * 2.2, 0, 1); bot = np.clip(v * 2.2 - 1.2, 0, 1); c = c * (1 + edge * (.55 * top + .12) - edge * bot * .30 + (top - bot) * .10 * face)[..., None]  # light from above, painted in
    chip = sm(.60, .66, fbm(26, s + 12, 3)) * (1 - sm(.014, .034, D)); c = mix(c, c * 1.28, chip * .7); cr = cracks(s + 15, 6, .009, .56); c = c * (1 - .5 * (cr * inside)[..., None]); j = hexc('#34302b') * (1 + m[..., None] * .8); c = mix(j, c, inside)
    tone = per(ids, s + 30); h = .16 + inside * (.36 + .18 * face + (tone - .5) * .16 + (m - .5) * .22 - chip * .12) - cr * .1
    return paint(c, h, (per(ids, s + 3) - .5) * 1.5 + .15, seed=s, jitter=.15, angj=1.0)
def rubble(s=31):
    a, b, ids = voro(150, s, 1.0, 1); a, b = warp(a, .03, 8, s), warp(b, .03, 8, s); ids = warp(ids, .03, 8, s); D = (b - a) * .5; m = fbm(9, s, 5); t = per(ids, s); c = ramp(['#3d3a37', '#5e574e', '#7b7060', '#6a6c6c'], t * .7 + m * .45); ins = sm(.0, .007, D); ed = ins * (1 - sm(.007, .020, D)); gy = np.clip(-nd.sobel(blur(D, 2), 0, mode='wrap') * 60, -1, 1)
    c = c * (1 + ed * .5 * np.clip(-gy, 0, 1) - ed * .3 * np.clip(gy, 0, 1))[..., None]; c = mix(hexc('#282522') * np.ones((N, N, 3)), c, ins); return paint(c, .15 + ins * (.4 + .2 * sm(.01, .05, D) + (t - .5) * .25 + (m - .5) * .2), per(ids, s + 2) * 3.1, seed=s, jitter=.17)
def timber(s=41):
    w = warp(X, .02, 4, s); g = fbm(48, s, 4, fy=3); r = fbm(14, s + 4, 4, fy=2); kn = sum(np.exp(-(((X - a + .5) % 1 - .5) ** 2 * 900 + ((Y - b + .5) % 1 - .5) ** 2 * 260)) for a, b in [(.2, .3), (.66, .72), (.45, .9)]); line = np.abs(np.sin((w * 34 + r * 3.2 + kn * 2.4) * np.pi)); c = ramp(['#1d1815', '#34291f', '#4c3b2c', '#66533f', '#7b6a54'], g * .6 + line * .25 + r * .25 - .05)
    c = c * (1 - .6 * np.clip(kn, 0, 1))[..., None]; sp = (1 - sm(0, .05, line)) * sm(.5, .62, r); c = c * (1 - .7 * sp)[..., None]; silver = sm(.55, .75, fbm(6, s + 9, 4, fy=2)); c = mix(c, hexc('#7d7a72') * (.6 + .5 * g[..., None]), silver * .35); return paint(c, .4 + g * .3 + line * .15 - sp * .35, np.full((N, N), np.pi / 2), np.full((N, N), 1.7), seed=s, jitter=.15, angj=.16, imp=.16)
def roof(s=51, cols=('#2c2624', '#4e352d', '#6b4034', '#7d4f3d', '#51504e')):
    R = 12; C = 14; row = np.floor(Y * R).astype(int); fx = X * C + (row % 2) * .5 + (np.random.default_rng(s).random(R)[row] - .5) * .25; col = np.floor(fx).astype(int) % C; ids = row * C + col + 1; u = fx % 1 - .5; v = (Y * R) % 1; jit = (per(ids, s + 2) - .5) * .26; vv = v + jit * .5; rd = .97 - (u * u) * .95; t = per(ids, s); m = fbm(14, s + 5, 4)
    body = sm(0, .05, rd + jit * .4 - v) * sm(.0, .035, .5 - np.abs(u)); c = ramp(cols, t * .72 + m * .38 - .02); c = c * (.62 + .55 * sm(.0, .75, v))[..., None]; lip = sm(.74, .90, v - jit * .4 + u * u * .95) * body; c = c * (1 + lip * .55)[..., None]; under = hexc('#1e1b1a') * np.ones((N, N, 3)); c = mix(under, c, body); moss = sm(.6, .74, fbm(5, s + 11, 4)); c = mix(c, hexc('#6c7472') * (.6 + .6 * m[..., None]), moss * .4); h = .12 + body * (.25 + .5 * v + (t - .5) * .2)
    return paint(c, h, np.full((N, N), np.pi / 2), np.full((N, N), .85), seed=s, jitter=.16, angj=.5)
def paving(s=61):
    a, b, ids = voro(70, s, 1.0, 2); a, b = warp(a, .02, 6, s), warp(b, .02, 6, s); ids = warp(ids, .02, 6, s); D = (b - a) * .5; m = fbm(8, s, 5); t = per(ids, s); c = ramp(['#3a3a3a', '#55534e', '#6b665c', '#7c766a', '#5c6467'], t * .65 + m * .45 - .03); ins = sm(.0, .0055, D); ed = ins * (1 - sm(.005, .016, D)); c = c * (1 + ed * .35)[..., None] * (.9 + .2 * fbm(3, s + 4))[..., None]; c = mix(hexc('#2a2a29') * np.ones((N, N, 3)), c, ins); cr = cracks(s + 5, 5, .008, .54); c = c * (1 - .45 * cr)[..., None]
    wear = sm(.5, .7, fbm(5, s + 9, 4)) * ins; c = mix(c, c * 1.22, wear); return paint(c, .2 + ins * (.4 + (t - .5) * .22 + (m - .5) * .2 + .08 * sm(.01, .05, D)) - cr * .1, per(ids, s + 2) * 3.1, seed=s, jitter=.14)
def snow(s=71):
    """wind-packed and trodden: soft hollows with blue in them, crust that catches the light, a little soot"""
    d = fbm(4, s, 5) * .55 + fbm(11, s + 2, 4) * .45; a, b, i = voro(90, s, 1.0, 1); crust = sm(0, .05, warp(b - a, .06, 6, s)); hol = sm(.42, .62, fbm(7, s + 5, 4)); hb = blur(d * .8 + hol * .25 + crust * .06, 4); gx = nd.sobel(hb, 1, mode='wrap'); gy = nd.sobel(hb, 0, mode='wrap'); li = np.clip(-(gy * .8 + gx * .5) * 22, -1, 1); c = ramp(['#6f8291', '#8c9ea8', '#a9b6bb', '#c0c8c6', '#d0d2ca'], .56 + li * .30 + (d - .5) * .55 - (1 - hol) * .06); soot = sm(.60, .78, fbm(13, s + 8, 4)); c = mix(c, hexc('#7d786f') * np.ones((N, N, 3)), soot * .20)
    return paint(c, hb * 1.1, (fbm(4, s + 9, 3) - .5) * 5, np.full((N, N), .8), layers=[(60, 120, 0, 2.2, .85), (30, 70, .015, 2.2, .8), (15, 38, .022, 2.2, .8), (8, 22, .03, 2, .85)], seed=s, jitter=.06, angj=1.6, imp=.06)
def rock(s=81):
    a, b, i = voro(46, s, .7, 0); a2, b2, i2 = voro(190, s + 1, .8, 0); i, i2 = warp(i, .10, 5, s), warp(i2, .06, 8, s); D = warp(b - a, .10, 5, s); d2 = warp(b2 - a2, .06, 8, s); t = per(i, s) * .6 + per(i2, s + 2) * .4; m = fbm(8, s, 5); st = fbm(5, s + 6, 5, fy=16); c = ramp(['#25272a', '#3d4145', '#585b5c', '#72716c', '#86816f'], t * .62 + m * .28 + st * .25 - .08); c = c * (.55 + .5 * sm(0, .02, D) * (.6 + .4 * sm(0, .01, d2)))[..., None]; c = c * (1 + .5 * ((1 - sm(.0, .02, np.abs(D - .022)))))[..., None]; return paint(c, .2 + t * .5 + m * .15 - (1 - sm(0, .015, D)) * .2, per(i, s + 3) * 1.6 + .6, seed=s, jitter=.17, angj=.6, imp=.14)
def bronze(s=91):
    m = fbm(6, s, 5); v = sm(.48, .66, fbm(9, s + 4, 5)); run = fbm(30, s + 7, 4, fy=3); c = ramp(['#231a12', '#453220', '#6d5030', '#94713f'], m * .9); g = ramp(['#2d4644', '#46655e', '#6b877b'], m * .5 + run * .5); c = mix(c, g, np.clip(v * .8 + sm(.6, .72, run) * .4, 0, 1)); return paint(c, .5 + (m - .5) * .3, np.full((N, N), np.pi / 2) + (m - .5), seed=s, jitter=.16, angj=.8)
def cloth(s=101):
    fold = fbm(9, s, 3, fy=2); m = fbm(10, s + 3, 5); w = np.abs(np.sin((X + (fold - .5) * .12) * np.pi * 10)); c = ramp(['#260f0e', '#471a17', '#6d2a22', '#86402f'], w * .45 + fold * .4 + m * .25 - .05); worn = sm(.6, .74, fbm(7, s + 8, 5)); c = mix(c, hexc('#7d5b4c') * np.ones((N, N, 3)), worn * .4); return paint(c, .4 + w * .3, np.full((N, N), np.pi / 2), np.full((N, N), 1.6), seed=s, jitter=.14, angj=.25)
def ice(s=111):
    d = fbm(3, s, 5); v = fbm(6, s + 4, 5, fy=2); a, b, i = voro(26, s, 1, 0); D = warp(b - a, .16, 4, s); cr = (1 - sm(0, .014, D)) * sm(.4, .56, fbm(4, s + 3, 4)); fine = cracks(s + 9, 8, .010, .48); c = ramp(['#1b2a31', '#31464e', '#50686d', '#778d8e', '#a3b1ad'], d * .5 + v * .55 - .02 + (per(warp(i, .16, 4, s), s) - .5) * .30 + (fbm(30, s + 31, 3, fy=2) - .5) * .5); c = mix(c, hexc('#c3d3d1') * np.ones((N, N, 3)), np.clip(cr * .30 + fine * .16, 0, 1)); return paint(c, .3 + d * .3 + v * .25 + cr * .1, np.full((N, N), np.pi / 2) + (d - .5) * .9, np.full((N, N), 1.6), seed=s, jitter=.17, angj=.45, imp=.16)
def frieze(s=121):
    """carved band: the empire's running ornament, four storeys of it to a tile"""
    h = np.zeros((N, N), np.float32) + .35; m = fbm(8, s, 5)
    def band(y0, y1, f): k = (Y >= y0) & (Y < y1); v = (Y - y0) / (y1 - y0); g = f(v); h[k] = g[k]
    def wave(v): # rolling wave with a drop
        x = (X * 8) % 1; r = np.hypot((x - .5), (v - .5) * .9); a = np.arctan2(v - .5, x - .5); sp = np.sin(a * 1 + r * 22); return .34 + .3 * sm(.1, .4, sp) * sm(.47, .42, r) + .34 * (sm(.06, .10, v) * sm(.14, .10, v) + sm(.86, .9, v) * sm(.94, .9, v))
    def arc(v): x = (X * 8) % 1 - .5; y = 1 - v; r = np.hypot(x, np.maximum(y - .42, 0)); in_ = sm(.36, .33, np.where(y > .42, r, np.abs(x))); out = sm(.48, .44, np.where(y > .42, r, np.abs(x))); return .62 * (1 - out) + out * (1 - in_) * .86 + in_ * .12
    def dia(v): x = np.abs((X * 8) % 1 - .5); d = x + np.abs(v - .5) * .9; return .3 + .42 * sm(.46, .42, d) * (1 - sm(.36, .32, d)) + .5 * sm(.22, .10, d) + .4 * sm(.05, .1, v) * sm(.02, .0, v)
    def flame(v): x = (X * 4) % 1 - .5; y = 1 - v; w = .30 * np.maximum(np.sin(np.clip(y, 0, 1) * np.pi), 0) ** .8 * (1 - y * .55); d = np.abs(x + .07 * np.sin(y * 7)) - w; o = sm(.0, -.03, d); i = sm(-.08, -.11, d); return .34 + .42 * (o - i) + .2 * i
    band(0, .25, wave); band(.25, .5, arc); band(.5, .75, dia); band(.75, 1, flame); h = warp(h, .004, 16, s) + (m - .5) * .10; hb = blur(h, 1.5); gy = nd.sobel(hb, 0, mode='wrap'); cav = np.clip(blur(h, 9) - hb, 0, 1)
    c = ramp(['#4a443b', '#77705f', '#998e78', '#aaa08a'], .25 + hb * .6 + (m - .5) * .5); c = c * np.clip(1 + gy * .9, .55, 1.7)[..., None] * (1 - 1.5 * cav)[..., None]; gold = sm(.55, .68, fbm(6, s + 4, 4)) * sm(.6, .72, hb); c = mix(c, hexc('#b08440') * (.7 + .5 * m[..., None]), gold * .55); return paint(c, h, np.zeros((N, N)), np.full((N, N), .7), layers=[(34, 80, 0, 2.2, .85), (14, 40, .02, 2.2, .85), (7, 22, .03, 2.2, .9), (3.6, 12, .04, 2, .9)], seed=s, jitter=.13)
def glass(s=131):
    """leaded panes, seen from a dark street; height marks the panes so they can glow"""
    u = X * 8; v = Y * 8; p = np.abs(((u + v) % 1) - .5); q = np.abs(((u - v) % 1) - .5); lead = np.minimum(.5 - p, .5 - q); pane = sm(.045, .075, lead); ids = (np.floor(u + v).astype(int) % 8) * 8 + (np.floor(u - v).astype(int) % 8) + 1; t = per(ids, s); m = fbm(9, s, 4); c = ramp(['#12191d', '#223038', '#3b4a50', '#5f6b6b'], t * .7 + m * .4 - .1); c = mix(hexc('#0e0d0c') * np.ones((N, N, 3)), c, pane); a, h = paint(c, pane * (.55 + .45 * t), (per(ids, s + 2) - .5) * 1.2 + .7, np.full((N, N), .6), seed=s, jitter=.14); return a, h
def slate(s=141): return roof(s, ('#1f2326', '#33393d', '#485056', '#5a6165', '#6a6257'))
def wool(s=151):
    """neutral cloth and hide for people; tinted in the game"""
    m = fbm(9, s, 5); w = fbm(24, s + 3, 3, fy=8); c = ramp(['#565350', '#827e78', '#a5a19a', '#bab6ae'], m * .55 + w * .5 - .03); return paint(c, .4 + w * .3 + m * .1, np.full((N, N), np.pi / 2) + (m - .5) * 1.2, np.full((N, N), 1.2), seed=s, jitter=.15, angj=.6)
def pine(s=161):
    """fir needles in hanging tiers, nearly black, with cold light on the upper edges"""
    m = fbm(12, s, 5); tier = (Y * 6 + (fbm(4, s + 3, 3) - .5) * .5) % 1; drop = sm(.0, .85, tier); strand = fbm(80, s + 5, 3, fy=6); c = ramp(['#0c1310', '#16211b', '#22302a', '#36463c', '#5a6a63'], drop * .55 + strand * .4 + m * .2 - .12); edge = sm(.88, .99, tier); c = mix(c, hexc('#7d8f94') * np.ones((N, N, 3)), edge * .35 * (strand > .5))
    return paint(c, .25 + drop * .5 + strand * .2, np.full((N, N), np.pi / 2) + (strand - .5) * .5, np.full((N, N), .9), layers=[(40, 90, 0, 2.2, .85), (18, 46, .02, 2.2, .85), (8, 26, .03, 2, .85), (4, 14, .04, 1.8, .9)], seed=s, jitter=.16, angj=.35)
ORDER = [plaster, ashlar, rubble, timber, roof, paving, snow, rock, bronze, cloth, ice, frieze, glass, slate, wool, pine]
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); pick = sys.argv[2:]
    for f in ORDER:
        if pick and f.__name__ not in pick: continue
        c, h = f(); h = np.clip(h, 0, 1); rgb = (np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8); cv2.imwrite(f'{out}/{f.__name__}.png', np.dstack([rgb[..., ::-1], (h * 255).astype(np.uint8)])); print(f.__name__, rgb.mean((0, 1)).round(), flush=True)
