"""The empire's way of building. Stone below, battered and arched; timber above, stepping out over the street; steep roofs with a kick at the eaves."""
from build import *
G, F = 4.2, 3.2
def plinth(k, x0=-2, x1=2, skip=None):
    for z, h, d in ((0, .52, .30), (.52, .40, .17)):
        x = x0
        while x < x1 - .05:
            w = min(k.r.uniform(.7, 1.25), x1 - x); w = x1 - x if x1 - x - w < .45 else w
            if not skip or x + w < skip[0] + .05 or x > skip[1] - .05: k.block(x + w / 2, -d / 2 + .05, z, w - .012, d + .1, h, 'ashlar', bev=.045, jit=.014)
            elif x < skip[0] - .15: k.block((x + skip[0]) / 2, -d / 2 + .05, z, skip[0] - x - .012, d + .1, h, 'ashlar', bev=.045)
            elif x + w > skip[1] + .15: k.block((skip[1] + x + w) / 2, -d / 2 + .05, z, x + w - skip[1] - .012, d + .1, h, 'ashlar', bev=.045)
            x += w
def pier(k, x=-2, h=G - .45, w=.66, d=.30):
    z = 0; i = 0; n = 7 if not k.lod else 1
    if k.lod: k.block(x, -d / 2 + .05, 0, w, d + .1, h, 'ashlar', bev=0, taper=.9); return
    for i in range(n): hh = h / n; q = 1 - .13 * (i / n); k.block(x, -d * q / 2 + .05, i * hh, (w if i % 2 else w * .82) * q, d * q + .1, hh - .01, 'ashlar', bev=.05, jit=.013)
def cornice(k, z=G, x0=-2, x1=2, band='frieze'):
    off = (0, [.0, .25, .5, .75][1]); k.grid(lambda u, v: (x0 + (x1 - x0) * u, -.14, z - .72 + .42 * v), 4, 1, 'frieze', uv=lambda u, v: ((x0 + (x1 - x0) * u), .02 + .96 * v), off=(0, .75)) if band else 0
    k.block(0, -.13, z - .78, x1 - x0, .20, .09, 'ashlar', bev=.025, jit=.004); n = 4
    for i in range(n): w = (x1 - x0) / n; k.block(x0 + w * (i + .5), -.17, z - .30, w - .01, .46, .17, 'ashlar', bev=.04, jit=.008); k.block(x0 + w * (i + .5), -.23, z - .13, w - .01, .58, .13, 'ashlar', bev=.035, jit=.008)
def corbels(k, z, out, n=4):
    for i in range(n):
        x = -2 + 4 * (i + .5) / n; p = [(0, 0), (0, -.62), (-.12 * out / .4, -.60), (-out * .55, -.36), (-out * .72, -.16), (-out, -.10), (-out, 0)]; k.at(x, 0, z, rz=pi / 2); k.prism([(q[0], q[1]) for q in p], -.10, .10, 'timber', bev=.025); k.pop()
def leaded(k, x, z, w, h, y, pt=None, bars=True, rnd=None):
    """a window: deep glass, timber or stone bars"""
    rnd = k.r.random() if rnd is None else rnd; k.panel(x - w / 2, x + w / 2, z, z + h, y, 'glass', 9, off=(k.r.random(), k.r.random()), rnd=rnd, glow=1)
    if bars: k.block(x, y - .04, z, .07, .08, h, 'timber', bev=.015, jit=.003); k.block(x, y - .04, z + h * .6, w, .08, .065, 'timber', bev=.015, jit=.003)
def g_window(k):
    r = 1.08; zs = 2.05; pt = None; y = 0; pier(k); pt = k.arch(0, zs, r, .42, 0, .15, n=11); k.wall_arch(-2, 2, 0, G - .3, 0, r, zs, 0, 'ashlar'); plinth(k, -1.7, 2); k.block(0, .02, 0, 2 * r, .12, .9, 'ashlar', bev=0, jit=0); k.block(0, -.12, .92, 2.62, .44, .17, 'ashlar', bev=.045); k.snowcap(-1.25, 1.25, -.34, .0, 1.09, .09)
    for sx in (-1, 1): k.block(sx * (r + .2), -.06, 1.09, .40, .20, zs - 1.09, 'ashlar', bev=.04); k.grid(lambda u, v: (sx * r, .42 * (u if sx < 0 else 1 - u), 1.0 + (zs - 1) * v), 1, 2, 'ashlar')
    k.grid(lambda u, v: (lambda p: (p[0], .42 * v, p[1]))(pt(pi * (1 - u), r)), 12, 1, 'ashlar', uv=lambda u, v: (u * 3.4, v * .4), flip=True); rn = k.r.random(); k.panel(-r, r, 1.0, zs + r, .40, 'glass', 9, rnd=rn, glow=1)
    for x in (-.40, .40): k.lathe([(.10, 0), (.10, .12), (.065, .18), (.06, zs - 1.2), (.11, zs - 1.08), (.12, zs - .95)], 7, 'ashlar', x, .26, 1.08)
    for cx in (-.74, 0, .74): k.arch(cx, zs - .02, .29, .10, .30, .07, n=5, bev=.015, key=1.1)
    k.arch(0, zs + .55, .20, .09, .30, .07, n=8, bev=.015, key=1); k.arch(0, zs + .55, -.20, -.09, .30, .07, n=8, bev=.015, key=1) if False else None
    cornice(k); k.icicles(-1.2, 1.2, -.33, .93, 7, .34); k.icicles(-1.9, 1.9, -.48, G - .28, 11, .5)
def g_door(k, closed=True):
    r = .98; zs = 2.05; pier(k); pt = k.arch(0, zs, r, .46, 0, .20, n=11, key=1.5); k.wall_arch(-2, 2, 0, G - .3, 0, r, zs, 0, 'ashlar'); plinth(k, -1.7, 2, skip=(-r - .42, r + .42))
    for sx in (-1, 1):
        for i in range(4): k.block(sx * (r + .23), -.08, i * zs / 4, (.46 if i % 2 else .38), .26, zs / 4 - .01, 'ashlar', bev=.05)
        k.grid(lambda u, v: (sx * r, .5 * (u if sx < 0 else 1 - u), zs * v), 1, 3, 'ashlar')
    k.grid(lambda u, v: (lambda p: (p[0], .5 * v, p[1]))(pt(pi * (1 - u), r)), 12, 1, 'ashlar', uv=lambda u, v: (u * 3.2, v * .5), flip=True)
    if closed:
        n = 7
        for i in range(n): x = -r + 2 * r * (i + .5) / n; k.block(x, .42, 0, 2 * r / n - .012, .10, zs + math.sqrt(max(0, r * r - x * x)) + .04, 'timber', bev=.018, jit=.006)
        for z in (.45, 1.75): k.block(0, .35, z, 1.85, .05, .13, 'bronze', bev=.015); 
        for z in (.45, 1.75):
            for x in (-.7, -.35, 0, .35, .7): k.lathe([(.035, 0), (.02, .03), (0, .04)], 6, 'bronze', x, .32, z + .06)
        k.lathe([(.02, 0), (.09, .0), (.09, .03), (.02, .03)], 10, 'bronze', .62, .33, 1.12)
    k.block(0, -.25, -.02, 2.7, .62, .14, 'ashlar', bev=.05); cornice(k); k.icicles(-1.9, 1.9, -.48, G - .28, 9, .42)
    k.at(1.62, -.12, 2.5); bracket(k); k.pop()
def bracket(k): # a lantern on an iron arm
    k.block(0, -.02, -.05, .12, .06, .42, 'bronze', bev=.02); k.beam(0, .3, 0, .3, .04, .04, 0) if False else None; k.block(0, -.28, .30, .045, .56, .045, 'bronze', bev=.01); k.at(0, -.5, -.06); lantern(k); k.pop()
def lantern(k, s=1.0):
    k.push(Matrix.Scale(s, 4)); k.lathe([(.0, .34), (.02, .33), (.02, .28), (.15, .20), (.17, .17), (.13, .165)], 6, 'bronze'); k.lathe([(.075, -.20), (.12, .165)], 6, 'glass', rnd=1, ang=.0); k.A = [(a[0], a[1], a[2], 1.0) if i >= len(k.A) - 36 * 2 and a[0] == MAT['glass'] else a for i, a in enumerate(k.A)]
    for i in range(6): a = 2 * pi * i / 6; k.at(math.cos(a) * .1, math.sin(a) * .1, -.21, rz=a, ry=.12); k.block(0, 0, 0, .022, .022, .38, 'bronze', bev=.004, jit=0); k.pop()
    k.lathe([(.0, -.27), (.05, -.23), (.095, -.215), (.09, -.19)], 6, 'bronze'); k.pop()
def g_niche(k):
    r = .78; zs = 2.3; pier(k); pt = k.arch(0, zs, r, .34, 0, .14, n=9); k.wall_arch(-2, 2, 0, G - .3, 0, r, zs, 0, 'ashlar'); plinth(k, -1.7, 2); n = 8
    k.block(0, .0, 0, 2 * r, .2, .95, 'ashlar', bev=0, jit=0); k.grid(lambda u, v: (-r * math.cos(u * pi), .05 + r * .75 * math.sin(u * pi), .95 + (zs - .95) * v), n, 3, 'rubble', uv=lambda u, v: (u * 2.5, v * 1.4), flip=False); k.grid(lambda u, v: (lambda a, b: (-r * math.cos(a) * math.cos(b), .05 + r * .75 * math.sin(a) * math.cos(b), zs + r * math.sin(b)))(u * pi, v * pi / 2), n, 4, 'rubble', uv=lambda u, v: (u * 2.5, 2 + v * 1.2)); k.block(0, -.10, .95, 1.75, .5, .16, 'ashlar', bev=.04)
    k.at(0, .18, 1.11, sc=.62); saint(k); k.pop(); cornice(k); k.snowcap(-.8, .8, -.32, -.02, 1.11, .08); k.icicles(-1.9, 1.9, -.48, G - .28, 9, .5)
def saint(k): # a hooded keeper with a flame, simplified to big folds
    n = 14; seed = k.r.random() * 9; fold = lambda a, z: 1 + .09 * math.sin(a * 7 + z * 1.2 + seed) * (1 - z / 3.4) + .05 * math.sin(a * 4 + seed)
    prof = [(.62, 0), (.56, .3), (.47, .9), (.42, 1.4), (.45, 1.75), (.40, 2.0), (.24, 2.2), (.21, 2.28), (.27, 2.42), (.27, 2.58), (.19, 2.74), (.0, 2.84)]
    k.grid(lambda u, v: (lambda a, i: (lambda r, z: (math.cos(a) * r * fold(a, z) * (1.06 if z < 2.1 else 1), math.sin(a) * r * .8 * fold(a, z) - (.06 if z > 2.3 else 0), z))(*(prof[int(i)][j] + (prof[min(int(i) + 1, len(prof) - 1)][j] - prof[int(i)][j]) * (i % 1) for j in (0, 1))))(u * 2 * pi, v * (len(prof) - 1)), n if k.lod else 26, len(prof) - 1 if k.lod else 22, 'ashlar', uv=lambda u, v: (u * 3, v * 3)); k.block(0, -.27, 2.36, .20, .07, .24, 'ashlar', bev=.03); k.lathe([(.17, 1.45), (.20, 1.53), (.07, 1.58), (.09, 1.66), (.05, 1.82), (0, 1.98)], 8, 'bronze', 0, -.42, 0, rnd=.9)
def g_arcade(k):
    r = 1.48; zs = 2.2; pt = k.arch(0, zs, r, .44, 0, .10, n=13, key=1.3); k.wall_arch(-2, 2, zs, G - .3, 0, r, zs, 0, 'ashlar')
    for sx in (-1, 1): k.block(sx * 1.76, .16, 0, .50, .62, .34, 'ashlar', bev=.05); k.block(sx * 1.76, .16, .34, .42, .50, zs - .62, 'ashlar', bev=.05, taper=.92); k.block(sx * 1.76, .16, zs - .28, .56, .66, .28, 'ashlar', bev=.05)
    k.grid(lambda u, v: (lambda p: (p[0], .5 * v, p[1]))(pt(pi * (1 - u), r)), 14, 1, 'ashlar', uv=lambda u, v: (u * 4.6, v * .5), flip=True); cornice(k); k.icicles(-1.9, 1.9, -.48, G - .28, 13, .6)
def jetty(k, out): corbels(k, .02, out); k.block(0, -out / 2 + .04, 0, 4.0, out + .12, .26, 'timber', bev=.035, jit=.01)
def frame(k, y, posts, rails, z0=.26, z1=F):
    for x in posts: k.block(x, y - .03, z0, .24 * k.r.uniform(.92, 1.1), .16, z1 - z0, 'timber', bev=.03, jit=.016)
    for z, h in rails: k.block(0, y - .035, z, 4.0, .17, h, 'timber', bev=.03, jit=.012)
def window(k, x, z, w, h, y, shutter=0, hood=True):
    f = .13; k.block(x - w / 2 - f / 2, y - .07, z - .03, f, .20, h + .06, 'timber', bev=.025); k.block(x + w / 2 + f / 2, y - .07, z - .03, f, .20, h + .06, 'timber', bev=.025); k.block(x, y - .10, z - .16, w + .44, .30, .13, 'timber', bev=.03); k.block(x, y - .10, z + h, w + .42, .26, .15, 'timber', bev=.03, taper=.94); leaded(k, x, z, w, h, y + .10); k.block(x, y + .13, z, w, .02, h, 'timber', bev=0) if False else None
    k.snowcap(x - w / 2 - .2, x + w / 2 + .2, y - .25, y - .0, z - .03, .07); k.icicles(x - w / 2 - .15, x + w / 2 + .15, y - .22, z - .16, 4, .26)
    for sx in ([-1, 1] if shutter == 2 else [shutter] if shutter else []):
        sw = w * .52; cx = x + sx * (w / 2 + f + sw / 2); k.at(cx, y - .07, z, rz=sx * .16)
        for i in range(3): k.block((i - 1) * sw / 3, 0, 0, sw / 3 - .008, .05, h, 'timber', bev=.012, jit=.004, rnd=.02)
        for zz in (.2, .75): k.block(0, -.035, h * zz, sw * .96, .03, .09, 'timber', bev=.01, rnd=.02)
        k.pop()
def braces(k, x0, x1, z0, z1, y, kind):
    b = lambda a, c, d, e, bow=0: k.beam(a, c, d, e, .19, .10, y, bow=bow)
    if kind == 'x': b(x0, z0, x1, z1, .05); b(x0, z1, x1, z0, -.05)
    elif kind == 'l': b(x0, z0, x1, z1, .10)
    elif kind == 'r': b(x1, z0, x0, z1, .10)
    elif kind == 'k': b(x1, z0, x0, (z0 + z1) / 2, .04); b(x0, (z0 + z1) / 2, x1, z1, .04)
    elif kind == 'd': m = (x0 + x1) / 2; c = (z0 + z1) / 2; b(m, z0, x1, c); b(x1, c, m, z1); b(m, z1, x0, c); b(x0, c, m, z0)
def u_timber(k, kind=('l', 'r'), out=.38, shutter=2):
    jetty(k, out); y = -out; k.panel(-2, 2, .2, F, y + .02, 'plaster', .5, off=(k.r.random() * 4, k.r.random() * 4)); frame(k, y, (-1.98, -.80, .80), ((F - .22, .22), (.95, .16))); window(k, 0, 1.2, 1.15, 1.42, y, shutter if False else 0); braces(k, -1.84, -.94, 1.12, F - .24, y, kind[0]); braces(k, .94, 1.86, 1.12, F - .24, y, kind[1])
    for x in (-1.4, -.27, .27, 1.4): k.block(x, y - .02, .26, .17, .12, .70, 'timber', bev=.025)
def u_twin(k, out=.38):
    jetty(k, out); y = -out; k.panel(-2, 2, .2, F, y + .02, 'plaster', .5, off=(k.r.random() * 4, k.r.random() * 4)); frame(k, y, (-1.98, 0), ((F - .22, .22), (.95, .16))); window(k, -1.0, 1.2, .86, 1.42, y, 0); window(k, 1.02, 1.2, .86, 1.42, y, 0); braces(k, -1.84, -.12, .28, .95, y, 'x'); braces(k, .12, 1.88, .28, .95, y, 'x')
def u_plaster(k, sh=2):
    k.panel(-2, 2, 0, F, 0, 'plaster', .5, off=(k.r.random() * 4, k.r.random() * 4)); k.block(0, -.06, 0, 4, .22, .16, 'ashlar', bev=.035)
    for i in range(6): k.block(-2, -.035, .16 + i * (F - .16) / 6, .56 if i % 2 else .40, .13, (F - .16) / 6 - .012, 'ashlar', bev=.035, jit=.01)
    window(k, 0, 1.0, 1.15, 1.62, 0, sh); k.block(0, -.10, 2.80, 1.9, .28, .13, 'ashlar', bev=.035); k.snowcap(-.9, .9, -.23, 0, 2.93, .07)
def u_stone(k):
    r = .62; zs = 1.75; pt = k.arch(0, zs, r, .30, 0, .13, n=8, key=1.0, pointed=.7); k.wall_arch(-2, 2, 0, F, 0, r, zs, 0, 'ashlar', pt=pt); k.block(0, -.07, .0, 4, .24, .15, 'ashlar', bev=.035); k.block(0, -.10, .60, 1.95, .34, .15, 'ashlar', bev=.04); k.panel(-r, r, 0, .62, -.005, 'ashlar', 9); k.snowcap(-.9, .9, -.26, 0, .75, .08)
    for sx in (-1, 1): k.block(sx * (r + .14), -.05, .75, .28, .18, zs - .75, 'ashlar', bev=.035); k.grid(lambda u, v: (sx * r, .34 * (u if sx < 0 else 1 - u), .7 + (zs - .7) * v), 1, 1, 'ashlar')
    k.grid(lambda u, v: (lambda p: (p[0], .34 * v, p[1]))(pt(pi * (1 - u), r)), 12, 1, 'ashlar', flip=True, uv=lambda u, v: (u * 2, v * .34)); k.panel(-r, r, .7, zs + 1.1, .30, 'glass', 9, glow=1); k.block(0, .22, .74, .11, .14, zs + .35, 'ashlar', bev=.025); k.lathe([(.16, 0), (.12, 2.3), (.2, 2.45), (.2, 2.6)], 8, 'ashlar', -2, -.08, .15)
def u_oriel(k, out=.38):
    jetty(k, out); y = -out; k.panel(-2, 2, .2, F, y + .02, 'plaster', .5); frame(k, y, (-1.98, -1.25, 1.25), ((F - .22, .22), (.95, .16))); braces(k, -1.12, -1.12, 0, 0, y, ''); P = [(-1.12, 0), (-.68, -.72), (.68, -.72), (1.12, 0)]
    for (ax, ay), (bx, by) in zip(P[:-1], P[1:]):
        L = math.hypot(bx - ax, by - ay); k.at(ax, y + ay, 0, rz=math.atan2(by - ay, bx - ax)); k.grid(lambda u, v: (L * u, 0, .32 + .75 * v), 2, 1, 'timber', uv=lambda u, v: (u * L, v)); n = max(1, round(L / .68))
        for i in range(n): w = L / n; k.panel(w * i, w * (i + 1), 1.15, 2.55, .06, 'glass', 9, glow=1); k.block(w * i, 0, .3, .13, .16, 2.5, 'timber', bev=.025); k.block(w * (i + .5), .03, 1.95, w, .07, .06, 'timber', bev=.01)
        k.block(L / 2, -.02, 1.02, L + .1, .20, .14, 'timber', bev=.03); k.block(L / 2, -.02, 2.52, L + .1, .20, .16, 'timber', bev=.03); k.block(L / 2, -.01, .26, L + .12, .22, .16, 'timber', bev=.03); k.block(L, 0, .3, .13, .16, 2.5, 'timber', bev=.025); k.pop()
    Q = [(x * 1.13, y + yy * 1.16 - .02) for x, yy in P]; top = (0, y + .0, 3.75)
    for (a, b) in zip(Q[:-1], Q[1:]): k.grid(lambda u, v: (lambda q: ((a[0] + (b[0] - a[0]) * u) * (1 - q), (a[1] + (b[1] - a[1]) * u) * (1 - q) + top[1] * q, 2.66 + 1.09 * (v ** 1.35)))(v), 4, 4, 'slate', uv=lambda u, v: (a[0] + (b[0] - a[0]) * u + a[1], v * 1.6))
    k.lathe([(1.12, 0), (.72, -.28), (.34, -.62), (.12, -.82), (0, -.95)], 10, 'ashlar', 0, y + .02, .28); k.snowcap(-.95, .95, y - .84, y - .4, 2.72, .13)
def slope(k, x0, x1, y0, z0, y1, z1, mat, nu=6, nv=6, sag=.10, kick=.5, over=0, snow=.0):
    L = math.hypot(y1 - y0, z1 - z0); f = lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v - kick * (z1 - z0) * .16 * math.sin(pi * min(1, v * 1.0)) - sag * math.sin(pi * u) * math.sin(pi * v)); nu, nv = (nu, nv) if not k.lod else (1, 3)
    k.grid(f, nu, nv, mat, uv=lambda u, v: (x0 + (x1 - x0) * u, v * L)); return f
def r_eave(k, mat='roof', D=4.0, H=4.9, dormer=False, snowy=True):
    f = slope(k, -2.0, 2.0, -.85, -.18, D, H, mat)
    k.block(0, -.80, -.30, 4, .09, .18, 'timber', bev=.02)
    for i in range(6): k.block(-2 + 4 * (i + .5) / 6, -.38, -.22, .13, .85, .15, 'timber', bev=.02)
    k.grid(lambda u, v: (-2 + 4 * u, -.84 + .9 * v, -.10 + .05 * v), 1, 1, 'timber', flip=True); k.icicles(-1.95, 1.95, -.84, -.27, 14, .75)
    if snowy and not k.lod: # the snow that has slid to the eaves
        sd = k.r.random() * 50; k.grid(lambda u, v: (lambda p, q: (p[0], p[1] - .02, p[2] + .03 + .16 * math.sin(pi * min(1, q * 1.02)) ** .6 * (.5 + abs(mn.noise(Vector((u * 5 + sd, v * 2, 0)))))))(f(u, v * (.24 + .20 * mn.noise(Vector((u * 4, sd, 1))))), v), 12, 4, 'snow', uv=lambda u, v: (u * 4, v * 1.6))
    if dormer:
        k.at(0, .55, .75); w = .72; k.prism([(-w, 0), (w, 0), (w, 1.35), (0, 2.35), (-w, 1.35)], 0, .15, 'plaster', bev=.0); leaded(k, 0, .42, .74, .95, -.03); k.block(0, -.05, .30, 1.25, .2, .12, 'timber'); k.block(0, -.04, 1.37, 1.2, .16, .12, 'timber')
        for sx in (-1, 1): k.block(sx * .46, -.04, .4, .13, .14, 1.0, 'timber'); k.grid(lambda u, v: (sx * w, 2.4 * (u if sx > 0 else 1 - u), -.2 + 1.5 * v), 1, 1, 'timber'); k.grid(lambda u, v: ((sx * (w + .26)) * (1 - v), -.28 + 3.2 * (u if sx > 0 else 1 - u), 1.08 + 1.42 * v ** .85), 3, 3, mat, uv=lambda u, v: (u * 3.2, v * 1.8)); k.beam(sx * (w + .24), 1.02, 0, 2.48, .17, .10, -.24)
        k.lathe([(.06, 0), (.10, .12), (.04, .2), (.07, .34), (0, .62)], 6, 'bronze', 0, -.22, 2.45); k.pop()
def gable(k, W, H, y, wall, kind=0, stone=False):
    h = W / 2; k.prism([(-h, 0), (h, 0), (0, H)], y, y + .2, wall, bev=0, jit=0) if k.lod else k.grid(lambda u, v: ((-h + W * u) * (1 - v), y, H * v), 8, 8, wall, off=(k.r.random() * 4, k.r.random() * 4))
def r_gable(k, W=4.0, H=4.6, mat='roof', out=.38, D=4.5, kind=0):
    y = -out; h = W / 2; gable(k, W, H, y + .02, 'plaster'); k.block(0, y - .03, 0, W, .2, .24, 'timber', bev=.03); s = W / 4
    half = lambda z: h * (1 - z / H); wz = .75; window(k, 0, wz, .95 if W < 6 else 1.15, 1.30, y)
    for z in ([1.0 * s + .0] if W < 6 else []) + [2.45 * s if W < 6 else 2.5] + ([4.7] if W > 6 else []): k.block(0, y - .03, z if W > 6 else 2.35, 2 * half(z if W > 6 else 2.35) - .1, .16, .19, 'timber', bev=.03) if z > 1.2 else None
    for sx in (-1, 1):
        k.block(sx * .72, y - .03, .24, .20, .15, 2.1 if W < 6 else 2.3, 'timber', bev=.03); k.beam(sx * (h - .35), .24, sx * .80, 1.6 if W < 6 else 2.2, .18, .10, y, bow=.08 * sx)
        if W > 6: window(k, sx * 2.0, .75, .85, 1.25, y); k.beam(sx * 1.6, 2.7, sx * .15, 4.6, .18, .1, y); k.block(sx * 1.3, y - .03, .24, .18, .15, 2.3, 'timber')
        # barge boards, bowed and carved, then the roof behind them
        n = 5; e = .42
        for i in range(n if not k.lod else 1):
            m = n if not k.lod else 1; a, b = i / m, (i + 1) / m; q = lambda t: (sx * (h + e) * (1 - t), -e * H / h * .55 + (H + e * H / h * .55 + .14) * t - .30 * math.sin(pi * t) * (W / 6)); (xa, za), (xb, zb) = q(a), q(b); k.beam(xa, za, xb, zb, .27, .13, y - .40, bev=.035)
        k.grid(lambda u, v: (lambda t: (sx * (h + e + .04) * (1 - t), y - .46 + (D + .5) * (u if sx > 0 else 1 - u), -e * H / h * .55 + .14 + (H + e * H / h * .55 + .16) * t - .30 * math.sin(pi * t) * (W / 6)))(v), 6 if not k.lod else 1, 6 if not k.lod else 2, mat, uv=lambda u, v: (u * D, v * math.hypot(h, H)))
        k.grid(lambda u, v: (lambda t: (sx * (h + e) * (1 - t), y - .44 + .46 * (1 - u if sx > 0 else u), -e * H / h * .55 + .0 + (H + e * H / h * .55 + .14) * t - .30 * math.sin(pi * t) * (W / 6)))(v), 1, 4, 'timber')
        if not k.lod: sd = k.r.random() * 50; k.grid(lambda u, v: (lambda t: (sx * (h + e + .06) * (1 - t), y - .48 + (D * .9) * (u if sx > 0 else 1 - u), .20 - e * H / h * .55 + (H + e * H / h * .55 + .1) * t - .30 * math.sin(pi * t) * (W / 6) + .10 * math.sin(pi * v) ** .6))(v * (.30 + .25 * mn.noise(Vector((u * 4, sd, 0))))), 10, 4, 'snow', uv=lambda u, v: (u * 4, v * 2))
    k.block(0, y - .55, H - .55, .16, .95, .16, 'timber', bev=.03); k.lathe([(.07, 0), (.14, .16), (.05, .26), (.10, .46), (.03, .7), (0, 1.15)], 6, 'bronze', 0, y - .40, H + .12)
    k.icicles(-h - .3, -h + .3, y - .42, -.35, 4, .5); k.icicles(h - .3, h + .3, y - .42, -.35, 4, .5)
def r_crow(k, W=8.0, H=7.2, D=5):
    """stone gable climbing in steps, with a great window"""
    n = 6; r = 1.15; zs = 2.3; pt = k.arch(0, zs, r, .36, 0, .16, n=11, key=1.4)
    for sx in (-1, 1): k.grid(lambda u, v: (lambda x, t: (x, 0, t * v))(sx * (W / 2) + (sx * r - sx * W / 2) * (u if sx < 0 else 1 - u) if False else (-W / 2 + (W / 2 - r) * u if sx < 0 else r + (W / 2 - r) * u), max(.4, H * (1 - abs(-W / 2 + (W / 2 - r) * u if sx < 0 else r + (W / 2 - r) * u) / (W / 2)))), 8, 8, 'ashlar', off=(0, 0))
    k.grid(lambda u, v: (lambda p: (p[0], 0, p[1] + (H * (1 - abs(p[0]) / (W / 2)) - p[1]) * v))(pt(pi * (1 - u), r)), 12, 5, 'ashlar', off=(0, 0)); k.panel(-r, r, 0, .7, 0, 'ashlar', off=(0, 0))
    k.grid(lambda u, v: (lambda p: (p[0], .42 * v, p[1]))(pt(pi * (1 - u), r)), 12, 1, 'ashlar', flip=True, uv=lambda u, v: (u * 3.6, v * .4)); k.panel(-r, r, .7, zs + r, .38, 'glass', 9, glow=1); k.block(0, -.12, .62, 2.9, .4, .18, 'ashlar', bev=.045); k.snowcap(-1.35, 1.35, -.3, 0, .8, .1)
    for sx in (-1, 1): k.grid(lambda u, v: (sx * r, .42 * (u if sx < 0 else 1 - u), .7 + (zs - .7) * v), 1, 2, 'ashlar'); k.block(sx * (r + .17), -.07, .8, .34, .22, zs - .8, 'ashlar')
    for x in (-.38, .38): k.block(x, .26, .75, .12, .14, zs + .4, 'ashlar', bev=.025)
    for i in range(n):
        for sx in (-1, 1): w = W / 2 / n; x = sx * (W / 2 - w * (i + .5)); z = H * (i + .1) / n; k.block(x, .12, z - .9, w + .02, .62, 1.75, 'ashlar', bev=.05); k.block(x, .10, z + .85, w + .16, .80, .20, 'ashlar', bev=.05); k.snowcap(x - w / 2 - .06, x + w / 2 + .06, -.28, .46, z + 1.05, .13)
    k.lathe([(.22, 0), (.30, .2), (.12, .34), (.24, .7), (.08, 1.1), (0, 1.9)], 7, 'bronze', 0, .1, H + .95); k.arch(0, H * .70, .34, .16, 0, .10, n=8)
    for sx in (-1, 1): k.grid(lambda u, v: (sx * (W / 2) * (1 - v), .3 + D * (u if sx > 0 else 1 - u), H * v + .05), 4, 5, 'slate', uv=lambda u, v: (u * D, v * math.hypot(W / 2, H)))
def chimney(k, h=2.6):
    k.block(0, 0, -1.2, .95, .78, h + 1.2, 'rubble', bev=.05, taper=.88); k.block(0, 0, h, 1.12, .95, .2, 'ashlar', bev=.045); k.snowcap(-.5, .5, -.42, .42, h + .2, .12)
    for x in (-.24, .24): k.lathe([(.17, 0), (.13, .5), (.18, .56), (.18, .64)], 8, 'roof', x, 0, h + .15)
def quoin(k, h=G):
    n = int(h / .5)
    for i in range(n): k.block(0, 0, i * h / n, .62 if i % 2 else .46, .46 if i % 2 else .62, h / n - .012, 'ashlar', bev=.05, jit=.012)
def balustrade(k):
    k.block(0, 0, 0, 4, .62, .22, 'ashlar', bev=.045); k.block(0, 0, .96, 4, .56, .17, 'ashlar', bev=.05); k.snowcap(-2, 2, -.27, .27, 1.13, .11)
    for i in range(7): x = -1.5 + i * .5; k.lathe([(.13, .22), (.13, .28), (.075, .33), (.135, .50), (.12, .60), (.06, .82), (.11, .88), (.13, .96)], 9, 'ashlar', x, 0, 0)
    k.block(-2, 0, 0, .78, .84, .30, 'ashlar', bev=.06); k.block(-2, 0, .30, .64, .70, .84, 'ashlar', bev=.05); k.block(-2, 0, 1.14, .84, .88, .18, 'ashlar', bev=.06); k.grid(lambda u, v: (-2 + (-.2 + .4 * u), -.362, .42 + .55 * v), 1, 1, 'frieze', uv=lambda u, v: (.25 + u * .5, .02 + v * .96), off=(0, .25)); k.icicles(-1.6, 2, -.30, .02, 10, .6); k.icicles(-1.6, 2, -.26, .98, 8, .22)
def urn(k): k.lathe([(.30, 0), (.30, .08), (.14, .16), (.12, .26), (.36, .52), (.40, .70), (.34, .82), (.44, .90), (.44, .96), (.34, .97)], 12, 'ashlar'); k.lathe([(.36, .92), (.26, 1.06), (.10, 1.16), (0, 1.18)], 10, 'snow')
def lamp(k):
    k.lathe([(.34, 0), (.34, .14), (.25, .20), (.25, .34), (.15, .46), (.10, .62), (.085, 2.5), (.12, 2.58), (.07, 2.66), (.065, 2.95)], 9, 'bronze'); k.lathe([(.13, 1.2), (.13, 1.28)], 9, 'bronze')
    for a in (0, pi): # two swept arms
        k.at(0, 0, 2.9, rz=a); pts = [(0, 0), (.22, .34), (.52, .42), (.72, .26)]
        for p, q in zip(pts[:-1], pts[1:]): k.beam(p[0], p[1], q[0], q[1], .06, .06, .03, 'bronze', bev=.012)
        k.at(.72, 0, -.10); lantern(k, 1.15); k.pop(); k.pop()
    k.lathe([(.07, 2.9), (.15, 3.05), (.05, 3.18), (.10, 3.4), (0, 3.85)], 7, 'bronze'); k.snowcap(-.3, .3, -.3, .3, .16, .07)
def banner(k, L=5.2, W=1.3):
    y = -.62; k.block(0, y / 2, 0, .09, abs(y) + .1, .09, 'bronze', bev=.02); k.block(0, y, .0, W + .4, .09, .09, 'bronze', bev=.02)
    for sx in (-1, 1): k.lathe([(.05, -.06), (.10, .04), (.04, .14), (0, .3)], 6, 'bronze', sx * (W / 2 + .2), y, .03)
    f = lambda u, v: (-W / 2 + W * u + .04 * math.sin(v * 6), y + .10 * math.sin(v * 5 + u * 3) * v + .05 * math.sin(u * 9 + v * 2), -.02 - v * L + (.55 * abs(u - .5) * 2 * (-1) * -1 * 0 + (.5 * (1 - abs(u - .5) * 2) * -1 if v > .97 else 0)))
    k.grid(f, 8, 18, 'cloth', uv=lambda u, v: (u * W * 1.2, -v * L), flip=True, double=True); g = lambda a, b, c, d: k.grid(lambda u, v: (lambda p: (p[0], p[1] - .012, p[2]))(f(a + (b - a) * u, c + (d - c) * v)), 4, 8, 'bronze', flip=True, rnd=.95)
    g(.06, .12, .02, .93); g(.88, .94, .02, .93); g(.30, .70, .30, .33); g(.30, .70, .58, .61); g(.47, .53, .24, .66)
def cart(k):
    for sx in (-.95, .95):
        for sy in (-.75, .75):
            k.at(sx, sy, .52, rx=pi / 2); k.lathe([(.40, -.04), (.52, -.05), (.52, .05), (.40, .04), (.40, -.04)], 16, 'timber'); k.lathe([(.11, -.09), (.11, .09)], 8, 'bronze')
            for i in range(8): k.at(0, 0, 0, rz=i * pi / 4); k.block(.25, 0, -.025, .32, .06, .05, 'timber', bev=.01); k.pop()
            k.pop()
    k.block(0, 0, .50, 2.2, .12, .12, 'timber'); k.at(0, 0, .72, ry=-.03)
    for i in range(6): k.block(0, -.55 + i * .22, 0, 3.0, .21, .08, 'timber', bev=.015)
    for sy in (-1, 1):
        for j in range(2): k.block(0, sy * .68, .1 + j * .24, 3.0, .07, .22, 'timber', bev=.015)
        for x in (-1.4, -.5, .5, 1.4): k.block(x, sy * .74, -.05, .10, .08, .68, 'timber', bev=.015)
        k.block(2.2, sy * .5, .05, 1.9, .10, .12, 'timber', bev=.02)
    k.snowcap(-1.45, 1.45, -.62, .62, .42, .34); k.pop()
def crates(k): k.block(0, 0, 0, .95, .95, .85, 'timber', bev=.02); [k.block(sx * .42, sy * .49, 0, .14, .05, .86, 'timber') for sx in (-1, 1) for sy in (-1, 1)]; [k.block(0, sy * .50, z, .95, .05, .12, 'timber') for sy in (-1, 1) for z in (.0, .74)]; k.snowcap(-.5, .5, -.5, .5, .85, .13); k.at(1.0, .2, 0, rz=.4); k.block(0, 0, 0, .7, .7, .6, 'timber'); k.snowcap(-.36, .36, -.36, .36, .6, .1); k.pop(); k.at(.45, -.95, 0); barrel(k); k.pop()
def barrel(k): k.lathe([(.27, 0), (.34, .22), (.36, .42), (.34, .62), (.27, .84), (.24, .84), (.24, .78), (0, .78)], 12, 'timber'); [k.lathe([(r, z), (r, z + .06)], 12, 'bronze') for r, z in ((.335, .14), (.355, .34), (.335, .60))]; k.snowcap(-.24, .24, -.24, .24, .78, .13)
def bench(k): [k.block(sx * .75, 0, 0, .16, .46, .42, 'ashlar', bev=.04) for sx in (-1, 1)]; k.block(0, 0, .42, 2.0, .54, .13, 'ashlar', bev=.04); k.snowcap(-.98, .98, -.25, .25, .55, .16)
def stairs(k, n=8, w=4, rise=.2, run=.36):
    for i in range(n): k.block(0, i * run + run / 2, -.4, w, run + .06, (i + 1) * rise + .4, 'ashlar', bev=.035, jit=.008)
def floor_(k, s=4): k.grid(lambda u, v: (-s / 2 + s * u, -s / 2 + s * v, .05 * mn.noise(Vector((u * 2, v * 2, 0))) * (1 - (2 * u - 1) ** 4) * (1 - (2 * v - 1) ** 4)), 6, 6, 'paving', uv=lambda u, v: (s * u, s * v), off=(0, 0))
# --- pieces for free-standing houses on uneven ground --------------------------------------
def g_plain(k, door=False):
    """a side or back bay: plain stone, one small window or a plank door"""
    pier(k); k.panel(-2, 2, 0, G - .3, 0, 'ashlar', .5, off=(k.r.random() * 4, k.r.random() * 4)); plinth(k, -1.7, 2, skip=(-.8, .8) if door else None)
    if door:
        for sx in (-1, 1): k.block(sx * .74, -.09, 0, .30, .26, 2.35, 'ashlar', bev=.04)
        k.block(0, -.12, 2.35, 1.9, .32, .32, 'ashlar', bev=.045); n = 5
        for i in range(n): k.block(-.58 + 1.16 * (i + .5) / n, -.03, 0, 1.16 / n - .012, .08, 2.34, 'timber', bev=.015, jit=.008, rnd=.05)
        k.block(0, -.08, .5, 1.2, .04, .12, 'bronze', bev=.01); k.block(0, -.08, 1.8, 1.2, .04, .12, 'bronze', bev=.01)
    else: window(k, k.r.uniform(-.45, .45), 1.55, .72, 1.05, 0)
    cornice(k, band=None); k.icicles(-1.9, 1.9, -.48, G - .28, 7, .5)
def r_end(k, W=8.0, H=4.9):
    """the triangle of wall under a gable"""
    h = W / 2; k.grid(lambda u, v: ((-h + W * u) * (1 - v), 0, -.05 + (H + .1) * v), 8, 8, 'plaster', off=(k.r.random() * 4, k.r.random() * 4)); k.block(0, -.04, -.1, W, .18, .24, 'timber', bev=.03)
    for sx in (-1, 1): k.beam(sx * (h - .15), .1, sx * .2, H - .35, .2, .11, 0, bow=.06 * sx)
    k.block(0, -.04, H * .42, W * .56, .16, .19, 'timber', bev=.03); k.block(0, -.04, .1, .2, .15, H * .9, 'timber', bev=.03); k.block(-.7, -.04, .12, .18, .15, H * .42, 'timber', bev=.03)
    leaded(k, .62, .7, .62, .95, -.05); k.block(.62, -.1, .58, .95, .26, .12, 'timber', bev=.02); k.snowcap(.25, 1.0, -.22, 0, .7, .06)
def r_broken(k, mat='roof', D=4.0, H=4.9):
    """a roof that the snow has broken: the lower courses hang on, the rafters stand bare"""
    sag = .16; f = lambda u, v: (-2 + 4 * u, -.85 + (D + .85) * v, -.18 + (H + .18) * v - .5 * (H + .18) * .16 * math.sin(pi * min(1, v)) - sag * math.sin(pi * u) * math.sin(pi * v))
    cut = k.r.uniform(.28, .45); k.grid(lambda u, v: f(u, v * cut), 6, 3, mat, uv=lambda u, v: (4 * u, v * cut * 6.4))
    k.grid(lambda u, v: f(u * .34, cut + v * (1 - cut)), 2, 4, mat, uv=lambda u, v: (u * 1.4, 4 + v * 4))
    L = math.hypot(D + .85, H + .18); a = math.atan2(H + .18, D + .85)
    for x in (-.55, .35, 1.25):
        if k.r.random() < .8: k.at(x, -.85, -.18, rx=a); k.block(0, L * .5, -.17, .15, L * k.r.uniform(.55, 1.0), .16, 'timber', bev=.02); k.pop()
    k.block(0, -.80, -.30, 4, .09, .18, 'timber', bev=.02); k.icicles(-1.95, 1.95, -.84, -.27, 10, .8)
    k.grid(lambda u, v: (lambda p: (p[0], p[1], p[2] + .05 + .12 * math.sin(pi * v)))(f(u, v * cut * .9)), 8, 3, 'snow', uv=lambda u, v: (u * 4, v * 2))
def footing(k): k.block(0, .18, -8, 4.04, .56, 8.06, 'rubble', bev=.05, jit=.02)
def pedestal(k):
    k.block(0, 0, 0, 2.1, 2.1, .45, 'ashlar', bev=.06); k.block(0, 0, .45, 1.55, 1.55, 2.0, 'ashlar', bev=.05); k.block(0, 0, 2.45, 1.95, 1.95, .32, 'ashlar', bev=.06); k.snowcap(-.98, .98, -.98, .98, 2.77, .16)
    k.grid(lambda u, v: (-.6 + 1.2 * u, -.785, .8 + 1.1 * v), 1, 1, 'frieze', uv=lambda u, v: (u * .6, .5 + v * .24), off=(0, 0))
def tent(k):
    """a lean shelter of stitched canvas over two poles: somebody is camped here"""
    L, W, H = 3.4, 2.8, 1.75
    for sx in (-1, 1): k.grid(lambda u, v: (-L / 2 + L * u, sx * W / 2 * (1 - v), H * v - .10 * math.sin(pi * u) * math.sin(pi * v) + .03 * math.sin(u * 23)), 8, 4, 'wool', uv=lambda u, v: (u * L, v * 1.8), double=True, rnd=(4 + .5) / 8)
    for sx in (-1, 1): k.block(sx * (L / 2 - .05), 0, 0, .09, .09, H + .2, 'timber', bev=.02)
    k.block(0, 0, H - .02, L + .5, .09, .09, 'timber', bev=.02); k.snowcap(-1.6, 1.6, -.9, .0, H * .45, .1); k.at(.3, 0, 0); k.block(0, 0, 0, .8, .9, .25, 'wool', bev=.04, rnd=(0 + .5) / 8); k.pop()
def firepit(k):
    for i in range(11): a = 2 * pi * i / 11; k.at(math.cos(a) * .78, math.sin(a) * .78, -.05, rz=a + k.r.random()); k.block(0, 0, 0, .34, .26, .24, 'rubble', bev=.05, jit=.03); k.pop()
    k.grid(lambda u, v: (math.cos(u * 2 * pi) * .72 * v, math.sin(u * 2 * pi) * .72 * v, .04 + .06 * (1 - v)), 12, 2, 'rubble', uv=lambda u, v: (u * 2, v))
    for i in range(4): k.at(0, 0, .12 + i * .04, rz=i * .8 + .3, rx=.25); k.block(0, 0, 0, 1.0, .12, .12, 'timber', bev=.02, rnd=.01); k.pop()
# --- furniture: what tells you who lived here ----------------------------------------------
def table(k, L=2.2, W=.9):
    k.block(0, 0, .74, L, W, .08, 'timber', bev=.02, jit=.006)
    for sx in (-1, 1):
        k.block(sx * (L / 2 - .2), 0, 0, .12, W * .7, .12, 'timber', bev=.02); k.block(sx * (L / 2 - .2), 0, .1, .1, .1, .64, 'timber', bev=.015, taper=.85)
    k.block(0, 0, .25, L - .4, .08, .08, 'timber', bev=.01)
    for x in (-.5, .3): k.lathe([(.06, .82), (.05, .9), (.07, .95), (0, .95)], 8, 'bronze', x, .1, 0)
    k.at(.6, -.15, .82, rz=.4); k.block(0, 0, 0, .28, .2, .03, 'timber', bev=.005); k.pop()
def stool(k):
    k.lathe([(.2, .44), (.2, .48), (0, .48)], 9, 'timber')
    for a in (0, 2.1, 4.2): k.at(math.cos(a) * .12, math.sin(a) * .12, 0, rx=math.sin(a) * .12, ry=-math.cos(a) * .12); k.block(0, 0, 0, .05, .05, .46, 'timber', bev=.01); k.pop()
def bedstead(k):
    k.block(0, 0, 0, 1.0, 2.0, .38, 'timber', bev=.03); k.block(0, .98, 0, 1.08, .1, .95, 'timber', bev=.02); k.block(0, -.98, 0, 1.08, .1, .6, 'timber', bev=.02)
    k.block(0, .05, .38, .9, 1.8, .16, 'wool', bev=.06, rnd=(4 + .5) / 8); k.block(.0, -.25, .52, .94, 1.15, .07, 'wool', bev=.03, rnd=(1 + .5) / 8); k.block(0, .7, .53, .6, .3, .12, 'wool', bev=.05, rnd=(4 + .5) / 8)
def shelf(k):
    k.block(-.75, 0, 0, .06, .4, 2.0, 'timber'); k.block(.75, 0, 0, .06, .4, 2.0, 'timber'); k.block(0, .18, 0, 1.56, .04, 2.0, 'timber')
    for z in (.1, .62, 1.14, 1.66):
        k.block(0, 0, z, 1.5, .38, .04, 'timber', bev=.008)
        x = -.65
        while x < .6:
            t = k.r.random(); w = .1 + k.r.random() * .12
            if t < .45: k.lathe([(w * .5, 0), (w * .6, .1), (w * .35, .22), (w * .2, .26)], 7, k.r.choice(['rubble', 'bronze', 'glass']), x, -.02, z + .04)
            elif t < .8: k.block(x, 0, z + .04, w * .6, .26, .26 + k.r.random() * .1, k.r.choice(['wool', 'timber', 'cloth']), bev=.01, rnd=k.r.random())
            x += w + .02
def hearth(k):
    """a fireplace against the wall, cold for years"""
    k.block(0, .25, 0, 2.2, .7, .35, 'ashlar', bev=.04); k.block(-.95, .2, .35, .35, .6, 1.25, 'ashlar', bev=.04); k.block(.95, .2, .35, .35, .6, 1.25, 'ashlar', bev=.04); k.block(0, .45, .35, 1.6, .2, 1.3, 'rubble', bev=.02)
    k.block(0, .2, 1.6, 2.5, .8, .25, 'ashlar', bev=.05); k.block(0, .3, 1.85, 2.1, .55, 1.4, 'plaster', bev=.04, taper=.55); k.block(0, .3, 3.2, .9, .5, 1.6, 'plaster', bev=.03)
    for i in range(3): k.at(-.2 + i * .2, .1, .38, rz=.4 * i, rx=.2); k.block(0, 0, 0, .75, .1, .1, 'timber', rnd=.01); k.pop()
    k.lathe([(.22, .6), (.26, .75), (.24, .95), (.2, .98)], 10, 'bronze', .35, .05, .38); k.block(.35, .05, 1.05, .04, .04, .55, 'bronze')
def chest(k):
    k.block(0, 0, 0, 1.0, .58, .48, 'timber', bev=.02); k.grid(lambda u, v: (-.5 + u, (math.cos(v * pi) * .29), .48 + math.sin(v * pi) * .16), 1, 5, 'timber', uv=lambda u, v: (u, v))
    for x in (-.35, .35): k.block(x, 0, 0, .06, .62, .5, 'bronze', bev=.008)
    k.block(0, -.3, .34, .14, .04, .16, 'bronze', bev=.01)
def cupboard(k): k.block(0, 0, 0, 1.2, .5, 2.1, 'timber', bev=.03); [k.block(x, -.26, .15, .52, .03, 1.8, 'timber', bev=.01) for x in (-.29, .29)]; k.block(0, 0, 2.1, 1.35, .58, .12, 'timber', bev=.03); [k.block(x, -.29, 1.0, .04, .03, .2, 'bronze') for x in (-.05, .05)]
def counter(k, L=3.0): k.block(0, 0, 0, L, .7, 1.0, 'timber', bev=.03); k.block(0, 0, 1.0, L + .1, .8, .07, 'timber', bev=.02); [k.block(-L / 2 + L * (i + .5) / 5, -.36, .1, .03, .03, .8, 'timber') for i in range(5)]; [k.lathe([(.1, 1.07), (.12, 1.2), (.06, 1.32), (.08, 1.36)], 8, 'rubble', x, 0, 0) for x in (-.9, .4, 1.1)]
def anvil(k): k.block(0, 0, 0, .55, .55, .55, 'timber', bev=.05); k.block(0, 0, .55, .3, .22, .25, 'bronze', bev=.02); k.block(0, 0, .8, .7, .26, .16, 'bronze', bev=.02); k.lathe([(.12, 0), (.01, .01)], 6, 'bronze', .42, 0, .9) if False else k.block(.45, 0, .84, .25, .12, .1, 'bronze', bev=.02, taper=.4)
def pew(k, L=3.0): k.block(0, 0, .42, L, .42, .06, 'timber', bev=.015); k.block(0, .2, .45, L, .05, .55, 'timber', bev=.015); [k.block(sx * (L / 2 - .05), 0, 0, .07, .46, .95, 'timber', bev=.015) for sx in (-1, 1)]
def altar(k): k.block(0, 0, 0, 2.2, 1.0, .95, 'ashlar', bev=.05); k.block(0, 0, .95, 2.4, 1.15, .12, 'ashlar', bev=.04); k.block(0, -.05, .98, 2.5, .9, .03, 'cloth', bev=.0); k.grid(lambda u, v: (-1.1 + 2.2 * u, -.58, .99 - .5 * v), 1, 1, 'cloth', uv=lambda u, v: (u, v)); [k.lathe([(.06, 1.07), (.03, 1.1), (.025, 1.35)], 6, 'bronze', x, .2, 0) for x in (-.8, .8)]; k.lathe([(.08, 1.07), (.05, 1.2), (.15, 1.7), (.0, 1.75)], 6, 'bronze', 0, .25, 0)
def rack(k): [k.block(sx * .9, 0, 0, .1, .8, 1.3, 'timber', bev=.02) for sx in (-1, 1)]; k.block(0, 0, .55, 1.9, .7, .08, 'timber'); [(k.at(x, 0, z + .35, rx=pi / 2), k.lathe([(.3, -.4), (.36, -.15), (.36, .15), (.3, .4)], 10, 'timber'), k.pop()) for x in (-.45, .45) for z in (0, .62)]
def sacks(k):
    for i in range(5): a = k.r.random() * 6; q = k.r.random() * .5; k.at(math.cos(a) * q, math.sin(a) * q, (.0 if i < 3 else .4), rz=a); k.block(0, 0, 0, .55, .38, .42, 'wool', bev=.15, jit=.04, taper=.8, rnd=(4 + .5) / 8); k.pop()
def cauldron(k): k.lathe([(.05, 0), (.32, .1), (.42, .35), (.38, .6), (.4, .62), (.34, .62)], 12, 'bronze'); [k.block(math.cos(a) * .3, math.sin(a) * .3, -.25, .05, .05, .3, 'bronze') for a in (0, 2.1, 4.2)]
def wheel(k): # a candle wheel hung from the beams, every candle burnt out
    k.lathe([(.85, 0), (.85, .06), (.8, .06), (.8, 0)], 16, 'bronze'); k.block(0, 0, .03, 1.6, .04, .04, 'bronze'); k.block(0, 0, .03, .04, 1.6, .04, 'bronze'); k.block(0, 0, .05, .03, .03, 2.0, 'bronze')
    for i in range(8): a = i * pi / 4; k.lathe([(.04, .06), (.03, .2)], 5, 'plaster', math.cos(a) * .82, math.sin(a) * .82, 0)
def loom(k): [k.block(sx * .8, 0, 0, .1, .9, 1.9, 'timber') for sx in (-1, 1)]; [k.block(0, y, z, 1.7, .08, .08, 'timber') for y, z in ((-.4, .8), (.4, .8), (0, 1.85), (0, .25))]; k.grid(lambda u, v: (-.7 + 1.4 * u, -.02, .85 + 1.0 * v), 1, 1, 'cloth', uv=lambda u, v: (u, v), double=True)

# ---- more ways to build: plank sheds, slate-hung walls, galleries, shop fronts, battlements ----
def planks(k, x0, x1, z0, z1, y=-.02, n=None, gaps=()):
    """upright boards between x0 and x1, leaving the openings in gaps: (xa, xb, za, zb)"""
    n = n or max(2, round((x1 - x0) / .29))
    for i in range(n):
        a = x0 + (x1 - x0) * i / n; b = x0 + (x1 - x0) * (i + 1) / n; m = (a + b) / 2; rnd = k.r.random(); spans = [(z0, z1)]
        for (xa, xb, za, zb) in gaps:
            if xa - .01 < m < xb + .01: spans = [s for sp in spans for s in ((sp[0], min(sp[1], za)), (max(sp[0], zb), sp[1])) if s[1] - s[0] > .05]
        for (p, q) in spans: k.block(m, y, p, b - a - .014, .075, q - p, 'timber', bev=.012, jit=.012, rnd=rnd)
def opening(k, x, z, w, h, y=-.02, glass=True, shut=0):
    """a plain cut window in a board wall: frame, sill, glass set back, maybe a shutter hanging open"""
    f = .12; k.block(x - w / 2 - f / 2, y - .06, z - .04, f, .16, h + .08, 'timber', bev=.02); k.block(x + w / 2 + f / 2, y - .06, z - .04, f, .16, h + .08, 'timber', bev=.02); k.block(x, y - .09, z - .13, w + .34, .26, .11, 'timber', bev=.025); k.block(x, y - .06, z + h, w + .3, .18, .12, 'timber', bev=.02)
    if glass: k.panel(x - w / 2, x + w / 2, z, z + h, y + .14, 'glass', 9, glow=1); k.block(x, y + .1, z, .06, .07, h, 'timber', bev=.01)
    if shut: k.at(x + shut * (w / 2 + .06), y - .05, z, rz=shut * 1.9); n = 4; [k.block(shut * (w / n) * (i + .5) * -1 if False else (w / n) * (i + .5) * (1 if shut < 0 else -1), 0, 0, w / n - .012, .05, h, 'timber', bev=.01, jit=.01) for i in range(n)]; k.pop()
    k.snowcap(x - w / 2 - .17, x + w / 2 + .17, y - .22, y + .0, z - .07, .06)
def g_plank(k, door=None):
    """a bay of upright boards on a rubble sill: sheds, huts, the fish quarter"""
    k.panel(-2, 2, 0, .62, 0, 'rubble', .5, off=(k.r.random() * 4, k.r.random() * 4)); k.block(0, -.07, .55, 4.04, .26, .16, 'timber', bev=.03)
    gaps = [(-.9, .9, 0, 2.32)] if door else [(-.45, .45, 1.45, 2.45)]; planks(k, -1.9, 1.9, .71, G - .38, gaps=[(a, b, max(c, .71), d) for a, b, c, d in gaps])
    for sx in (-1, 1): k.block(sx * 1.96, -.09, 0, .22, .22, G - .3, 'timber', bev=.03, jit=.01)
    k.block(0, -.11, G - .44, 4.06, .24, .2, 'timber', bev=.03)
    if door:
        for sx in (-1, 1): k.block(sx * .98, -.09, .6, .16, .2, 1.74, 'timber', bev=.02)
        k.block(0, -.1, 2.32, 2.2, .22, .16, 'timber', bev=.02); k.panel(-.9, .9, 0, .62, .25, 'paving', .5)
        if door == 'closed': planks(k, -.9, .9, 0, 2.32, y=.06, n=5); k.block(0, -.0, .55, 1.7, .04, .11, 'bronze', bev=.01); k.block(0, -.0, 1.75, 1.7, .04, .11, 'bronze', bev=.01)
    else: opening(k, 0, 1.45, .9, 1.0, shut=-1 if k.r.random() < .5 else 0)
    k.icicles(-1.9, 1.9, -.24, G - .44, 6, .42)
def u_plank(k):
    """an upper floor of weatherboards, one small window"""
    k.block(0, -.06, 0, 4.06, .24, .24, 'timber', bev=.03); planks(k, -1.9, 1.9, .24, F, gaps=[(-.45, .45, 1.1, 2.2)])
    for sx in (-1, 1): k.block(sx * 1.96, -.09, 0, .2, .2, F, 'timber', bev=.03)
    opening(k, 0, 1.1, .9, 1.1, shut=1 if k.r.random() < .4 else 0)
def u_slate(k):
    """an upper floor hung with slates against the weather"""
    k.block(0, -.07, 0, 4.06, .26, .22, 'timber', bev=.03)
    for (a, b) in ((-2, -.62), (.62, 2)): k.panel(a, b, .22, F, -.05, 'slate', .5, off=(k.r.random() * 4, 0))
    k.panel(-.62, .62, .22, 1.02, -.05, 'slate', .5); k.panel(-.62, .62, 2.62, F, -.05, 'slate', .5); window(k, 0, 1.05, 1.1, 1.5, -.05); k.panel(-.55, .55, 1.05, 2.55, .04, 'glass', 9, glow=1)
def u_gallery(k):
    """a timber gallery along an upper floor, roofed over: somewhere to hang washing and watch the street"""
    out = .95; k.panel(-2, 2, 0, F, 0, 'plaster', .5, off=(k.r.random() * 4, k.r.random() * 4)); frame(k, 0, (-1.98, -.8, .8), ((F - .22, .22), (.95, .16))); window(k, 0, 1.2, 1.15, 1.42, 0)
    k.block(0, -out / 2, 0, 4.06, out, .16, 'timber', bev=.02)
    for i in range(5): k.block(-2 + i, -out + .07, -.32, .14, .14, .4, 'timber', bev=.02)
    for x in (-1.93, 0, 1.93): k.block(x, -out + .1, .16, .14, .14, F - .3, 'timber', bev=.025)
    k.block(0, -out + .08, 1.02, 4.06, .1, .1, 'timber', bev=.02); k.block(0, -out + .08, .3, 4.06, .08, .08, 'timber', bev=.02)
    for i in range(16): x = -1.88 + 3.76 * (i + .5) / 16; k.block(x, -out + .09, .38, .05, .05, .64, 'timber', bev=.008)
    k.grid(lambda u, v: (-2.05 + 4.1 * u, -(out + .25) * v, F + .05 - .5 * v), 2, 1, 'slate', double=True); k.snowcap(-2, 2, -out - .2, -.1, F - .44, .1); k.icicles(-1.95, 1.95, -out - .22, F - .5, 9, .5)
def g_shop(k, closed=False):
    """a shop front: stone piers, a wide opening, a stall board let down on brackets and a shutter propped up above"""
    for sx in (-1, 1): pier(k, sx * 1.72, h=G - .45, w=.56)
    k.panel(-2, 2, 2.62, G - .3, 0, 'ashlar', .5, off=(k.r.random() * 4, 0)); k.panel(-2, 2, 0, .86, 0, 'ashlar', .5, off=(k.r.random() * 4, 0)); k.block(0, -.12, 2.58, 3.1, .3, .16, 'timber', bev=.03)
    if closed: planks(k, -1.45, 1.45, .86, 2.58, y=.02, n=9); k.block(0, -.04, 1.6, 2.8, .04, .1, 'bronze', bev=.01)
    else:
        k.block(0, -.32, .8, 2.9, .62, .08, 'timber', bev=.015)
        for sx in (-1, 1): k.beam(sx * 1.25, .3, sx * 1.25, .78, .08, .12, -.55)
        k.at(0, -.05, 2.58, rx=-1.1); planks(k, -1.45, 1.45, 0, 1.05, y=0, n=9); k.pop()
        for sx in (-1, 1): k.beam(sx * 1.3, 1.85, sx * 1.3, 2.55, .05, .05, -.75)
        k.panel(-1.45, 1.45, .86, 2.58, .36, 'plaster', .5)
    cornice(k, band=None); k.icicles(-1.9, 1.9, -.48, G - .28, 7, .5)
def r_flat(k):
    """a parapet with merlons round a flat roof: the watch towers and keeps"""
    k.block(0, -.05, -.32, 4.06, .5, .3, 'ashlar', bev=.04); k.block(0, .14, -.02, 4.0, .4, .78, 'ashlar', bev=.035, jit=.01)
    for i in range(4): k.block(-1.5 + i, .14, .76, .58, .42, .62, 'ashlar', bev=.04, jit=.012)
    k.snowcap(-2, 2, -.06, .34, .76, .08)
    for i in range(4): k.snowcap(-1.75 + i, -1.25 + i, -.06, .34, 1.38, .07)
def barrel(k):
    k.lathe([(.27, 0), (.33, .2), (.36, .43), (.33, .66), (.27, .86), (0, .87)], 12, 'timber')
    for z in (.1, .76): k.lathe([(.32, z), (.345, z + .02), (.345, z + .06), (.32, z + .08)], 12, 'bronze')
def oven(k):
    """a baker's oven: a stone hearth with a domed chamber and a black mouth"""
    k.block(0, 0, 0, 1.9, 1.5, .85, 'rubble', bev=.05); k.lathe([(.82, 0), (.78, .3), (.62, .62), (.36, .84), (0, .93)], 14, 'rubble', 0, .05, .85)
    k.block(0, -.72, .9, .62, .12, .5, 'bronze', bev=.02); k.block(0, -.62, .85, .86, .22, .1, 'ashlar', bev=.02); k.block(.55, .55, .85, .3, .3, 1.5, 'ashlar', bev=.03)
