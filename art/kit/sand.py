"""The desert's way of building. Thick walls of clay plaster, sandstone or mud brick, slightly battered; deep openings with
round arches and carved wooden screens; tall panels of carved and painted relief; flat roofs behind parapets, and on the
roofs, canvas pavilions against the sun. Module frame as everywhere: x across the 4 m bay, y depth (negative is out
towards the street), z up from the floor."""
from build import *
G, F = 4.2, 3.2
WALL = {'': 'plaster', '_a': 'ashlar', '_m': 'slate'}
CORNER = (.5, 1.05, 1.6, 2.15, 2.7, 3.25, 3.8, 4.35)  # heights of the corner stones, before the game stretches the pier  # slate is painted as mud brick now


def relief(k, x0, x1, z0, z1, y, band=0, frame=.09, mat='ashlar', sc=1.0, inset=.05):
    """a recessed panel of carved, painted relief with a stone frame round it. The relief's own rows are a metre tall
    (scaled by sc), starting on a row boundary so no motif is cut in half at the bottom"""
    k.grid(lambda u, v: (x0 + (x1 - x0) * u, y + inset, z0 + (z1 - z0) * v), max(1, round((x1 - x0) / .5)), max(1, round((z1 - z0) / .5)), 'frieze',
           uv=lambda u, v: ((x1 - x0) * u * sc, (z1 - z0) * v * sc), off=(k.r.random() * .5, band * .25))
    if frame:
        f = frame; d = .16
        k.block((x0 + x1) / 2, y - d / 2 + .05, z0 - f, x1 - x0 + 2 * f, d, f, mat, bev=.02, jit=.004); k.block((x0 + x1) / 2, y - d / 2 + .05, z1, x1 - x0 + 2 * f, d, f, mat, bev=.02, jit=.004)
        for x in (x0 - f / 2, x1 + f / 2): k.block(x, y - d / 2 + .05, z0, f, d, z1 - z0, mat, bev=.02, jit=.004)


def strip(k, x0, x1, z0, z1, y, band=0):
    """a narrow band of relief standing a little proud of the wall"""
    k.grid(lambda u, v: (x0 + (x1 - x0) * u, y - .04, z0 + (z1 - z0) * v), max(1, round((x1 - x0) / .5)), max(1, round((z1 - z0) / .5)), 'frieze',
           uv=lambda u, v: ((x1 - x0) * u, (z1 - z0) * v), off=(k.r.random() * .5, band * .25))
    for x, w in ((x0 - .02, .04), (x1 + .02, .04)): k.block(x, -.0 + y - .02, z0, w, .06, z1 - z0, 'ashlar', bev=0, jit=0)


def wall(k, m, x0, x1, z0, z1, holes=(), y=0):
    """a flat wall from x0..x1, z0..z1 with rectangular holes (xa, xb, za, zb) cut out of it"""
    xs = sorted({x0, x1, *[h[0] for h in holes], *[h[1] for h in holes]}); off = (k.r.random() * 4, k.r.random() * 4)
    for a, b in zip(xs[:-1], xs[1:]):
        spans = [(z0, z1)]
        for xa, xb, za, zb in holes:
            if xa - 1e-4 <= (a + b) / 2 <= xb + 1e-4: spans = [s for sp in spans for s in ((sp[0], min(sp[1], za)), (max(sp[0], zb), sp[1])) if s[1] - s[0] > .02]
        for p, q in spans: k.panel(a, b, p, q, y, m, .5, off=off)


def reveal(k, m, xa, xb, za, zb, d, y=0, bottom=True):
    """the inside faces of a rectangular opening d deep"""
    for sx, x in ((-1, xa), (1, xb)): k.grid(lambda u, v: (x, y + d * (u if sx < 0 else 1 - u), za + (zb - za) * v), 1, 2, m)
    k.grid(lambda u, v: (xa + (xb - xa) * u, y + d * (1 - v), zb), 2, 1, m, flip=False)
    if bottom: k.grid(lambda u, v: (xa + (xb - xa) * u, y + d * v, za), 2, 1, m)


def arch_reveal(k, m, r, zs, d, y=0):
    pt = lambda a, rr: (math.cos(a) * rr, zs + math.sin(a) * rr)
    for sx in (-1, 1): k.grid(lambda u, v: (sx * r, y + d * (u if sx < 0 else 1 - u), zs * v), 1, 3, m)
    k.grid(lambda u, v: (lambda p: (p[0], y + d * v, p[1]))(pt(pi * (1 - u), r)), 12, 1, m, uv=lambda u, v: (u * pi * r, v * d), flip=True)


def pilaster(k, m, h, x=-2.0):
    """the thickening at the end of each bay, a little proud, wider at the foot"""
    k.block(x, -.10, 0, .44, .26, h, m, bev=.03, jit=.01, taper=.96)


def course(k, m):
    """the string course at the foot of an upper floor: a thin moulding that runs round the house, and a handhold"""
    base = 'ashlar' if m == 'plaster' else m; k.block(0, -.07, -.06, 4.02, .2, .1, base, bev=.025, jit=.004); k.block(0, -.04, .04, 4.0, .14, .06, base, bev=.015, jit=.004)


def footing(k, m, gap=0):
    """the plinth along the foot of a wall; gap is the half width of a doorway, which it stops either side of"""
    base = 'ashlar' if m == 'plaster' else m
    for c, w in (((-1 - gap / 2, 2 - gap), (1 + gap / 2, 2 - gap)) if gap else ((0, 4.0),)): k.block(c, -.13, 0, w, .34, .45, base, bev=.04, jit=.01); k.block(c, -.07, .45, w, .22, .3, base, bev=.03, jit=.008)


def beams(k, z, n=5, out=.48, x0=-1.6, x1=1.6):
    """the ends of the floor beams, sticking out through the wall"""
    for i in range(n): x = x0 + (x1 - x0) * i / max(1, n - 1); k.block(x, -out / 2 + .05, z, .15 + k.r.uniform(-.02, .02), out, .15, 'timber', bev=.02, jit=.01, rnd=k.r.random())


def topband(k, m, z, kind):
    if kind == 'beams': beams(k, z - .45); k.block(0, -.06, z - .22, 4.0, .18, .22, m, bev=.03, jit=.006)
    elif kind == 'relief': strip(k, -2, 2, z - .62, z - .12, -.03, band=0); k.block(0, -.09, z - .12, 4.02, .24, .12, 'ashlar', bev=.03, jit=.004); k.block(0, -.08, z - .70, 4.02, .2, .08, 'ashlar', bev=.02, jit=.004)
    else: k.block(0, -.07, z - .2, 4.02, .2, .2, m, bev=.04, jit=.006)


def lattice(k, xa, xb, za, zb, y):
    k.panel(xa, xb, za, zb, y, 'glass', 9, off=(k.r.random(), k.r.random()), rnd=k.r.random(), glow=1)
    k.block((xa + xb) / 2, y - .03, za - .02, xb - xa + .04, .06, .05, 'timber', bev=.01); k.block((xa + xb) / 2, y - .03, zb - .03, xb - xa + .04, .06, .05, 'timber', bev=.01)
    for x in (xa, xb): k.block(x, y - .03, za, .05, .06, zb - za, 'timber', bev=.01)


# ---- ground floor bays ----------------------------------------------------------------------------
def g_sdoor(k, w='', closed=False, top='beams'):
    """a round-arched doorway, deep in the wall, framed by a band of relief"""
    m = WALL[w]; r = .98; zs = 2.1; d = .5; footing(k, m, r + .03)
    k.wall_arch(-2, 2, 0, G, 0, r, zs, 0, m); arch_reveal(k, m, r, zs, d)
    for sx in (-1, 1): strip(k, sx * (r + .14) - .17, sx * (r + .14) + .17, .75, zs + r + .3, -.02, band=2)
    strip(k, -r - .31, r + .31, zs + r + .3, zs + r + .64, -.02, band=2)
    k.block(0, .1, -.16, 2 * r, .6, .18, 'ashlar', bev=.01, jit=0)  # the threshold, flush with the floor
    if closed:
        n = 7
        for i in range(n): x = -r + 2 * r * (i + .5) / n; k.block(x, d - .08, 0, 2 * r / n - .012, .09, zs + math.sqrt(max(0, r * r - x * x)) - .02, 'timber', bev=.018, jit=.006, rnd=.3)
        for z in (.5, 1.8):
            for x in (-.66, -.33, 0, .33, .66): k.lathe([(.04, 0), (.02, .03), (0, .045)], 6, 'bronze', x, d - .13, z, ang=0)
        k.lathe([(.02, 0), (.10, .0), (.10, .03), (.02, .03)], 10, 'bronze', .55, d - .14, 1.1)
    topband(k, m, G, top)


def g_swin(k, w='', rel=False, top='beams'):
    """a small deep window with a carved wooden screen; with rel, tall relief panels either side"""
    m = WALL[w]; xa, xb, za, zb = -.45, .45, 1.25, 2.45; d = .42; footing(k, m)
    wall(k, m, -2, 2, 0, G, [(xa, xb, za, zb)] + ([(sx * 1.33 - .3, sx * 1.33 + .3, 1.0, 3.2) for sx in (-1, 1)] if rel else [])); reveal(k, m, xa, xb, za, zb, d); lattice(k, xa, xb, za, zb, d - .06)
    k.block(0, -.07, zb, 1.4, .3, .2, 'timber', bev=.03, jit=.01); k.block(0, -.1, za - .12, 1.2, .34, .12, 'ashlar' if m == 'plaster' else m, bev=.03); k.snowcap(-.55, .55, -.26, -.0, za, .04)
    if rel:
        for sx in (-1, 1): relief(k, sx * 1.33 - .3, sx * 1.33 + .3, 1.0, 3.2, -.02, band=1 + (sx > 0), frame=.07)
    topband(k, m, G, top)


def g_spanel(k, w='', top='relief'):
    """a bay of wall carved with a tall panel of relief, nothing to see through"""
    m = WALL[w]; footing(k, m); wall(k, m, -2, 2, 0, G, [(-1.3, 1.3, .95, 3.35)]); relief(k, -1.3, 1.3, .95, 3.35, .04, band=k.r.randrange(4), frame=.1)
    topband(k, m, G, top)


def g_swall(k, w='', top='beams'):
    """plain wall with a slit high up for air"""
    m = WALL[w]; footing(k, m); x = k.r.uniform(-.8, .8); wall(k, m, -2, 2, 0, G, [(x - .12, x + .12, 2.6, 3.2)]); reveal(k, m, x - .12, x + .12, 2.6, 3.2, .3); k.panel(x - .12, x + .12, 2.6, 3.2, .28, 'glass', 9, glow=1)
    topband(k, m, G, top)


def g_sarch(k, w='', top='relief'):
    """an open arcade bay: a wide round arch on square piers"""
    m = WALL[w]; r = 1.42; zs = 1.95; d = .5; footing(k, m, r + .03)
    for sx in (-1, 1): k.block(sx * 1.78, -.10, 0, .5, .3, zs + .05, 'ashlar' if m == 'plaster' else m, bev=.04)
    k.wall_arch(-2, 2, 0, G, 0, r, zs, 0, m); arch_reveal(k, m, r, zs, d); k.arch(0, zs, r, .2, 0, .06, n=15, mat='ashlar', bev=.02, key=1.2)
    topband(k, m, G, top)


def g_sshop(k, w='', closed=False):
    """a stall front: a wide opening under a timber lintel, a counter board, a dyed awning on two poles"""
    m = WALL[w]; xa, xb = -1.45, 1.45; zb = 2.6; footing(k, m); wall(k, m, -2, 2, 0, G, [(xa, xb, .0, zb)]); reveal(k, m, xa, xb, .0, zb, .45, bottom=False)
    k.block(0, -.06, zb, 3.3, .36, .26, 'timber', bev=.03, jit=.01)
    if closed: planks_ = 9; [k.block(xa + (xb - xa) * (i + .5) / planks_, .32, 0, (xb - xa) / planks_ - .012, .08, zb, 'timber', bev=.012, jit=.01, rnd=k.r.random()) for i in range(planks_)]
    else:
        k.block(0, -.12, .86, 2.9, .6, .08, 'timber', bev=.015); k.block(0, .2, 0, 2.8, .14, .86, 'timber', bev=.02)
        for i in range(5): k.lathe([(.13, 0), (.17, .1), (.12, .26), (.06, .3)], 8, 'roof', -1.1 + i * .55, -.15, .94)
        o = 1.55; k.grid(lambda u, v: (-1.8 + 3.6 * u, -o * v, 3.05 - .62 * v - .08 * math.sin(pi * v) + .02 * math.sin(u * 30)), 8, 3, 'wool', uv=lambda u, v: (u * 3.6, v * 1.6), double=True, rnd=(2 + .5) / 8)
        k.grid(lambda u, v: (-1.8 + 3.6 * u, -o, 2.43 - .22 * v * (1 + .5 * abs(math.sin(u * pi * 9)))), 9, 1, 'wool', uv=lambda u, v: (u * 3.6, v * .3), double=True, rnd=(2 + .5) / 8)
        for sx in (-1, 1): k.block(sx * 1.75, -o, 0, .08, .08, 2.45, 'timber', bev=.015)
    topband(k, m, G, 'plain')


# ---- upper floors -----------------------------------------------------------------------------------
def u_swin(k, w='', band=False):
    m = WALL[w]; xa, xb, za, zb = -.4, .4, 1.0, 2.2; d = .4; wall(k, m, -2, 2, 0, F, [(xa, xb, za, zb)]); reveal(k, m, xa, xb, za, zb, d); lattice(k, xa, xb, za, zb, d - .06)
    k.block(0, -.06, zb, 1.2, .26, .18, 'timber', bev=.03, jit=.01); k.block(0, -.08, za - .1, 1.05, .28, .1, 'ashlar' if m == 'plaster' else m, bev=.03)
    if band: strip(k, -2, 2, F - .75, F - .25, -.03, band=k.r.choice((0, 2)))
    course(k, m)


def u_spanel(k, w=''):
    m = WALL[w]; wall(k, m, -2, 2, 0, F, [(-1.2, 1.2, .45, 2.75)]); relief(k, -1.2, 1.2, .45, 2.75, .04, band=k.r.randrange(4), frame=.09); course(k, m)


def u_stwin(k, w=''):
    m = WALL[w]; H = [(-1.2, -.6, 1.0, 2.25), (.6, 1.2, 1.0, 2.25)]; wall(k, m, -2, 2, 0, F, H)
    for xa, xb, za, zb in H: reveal(k, m, xa, xb, za, zb, .38); lattice(k, xa, xb, za, zb, .32); k.block((xa + xb) / 2, -.06, zb, xb - xa + .3, .24, .16, 'timber', bev=.03); k.block((xa + xb) / 2, -.08, za - .1, xb - xa + .2, .26, .1, 'ashlar' if m == 'plaster' else m, bev=.03)
    course(k, m)


def u_sbox(k, w=''):
    """a carved wooden screen-box hung out over the street, so the house can watch without being seen"""
    m = WALL[w]; xa, xb, za, zb = -.7, .7, .3, 2.5; wall(k, m, -2, 2, 0, F, [(xa, xb, za, zb)]); reveal(k, m, xa, xb, za, zb, .35); course(k, m)
    o = .62; X0, X1 = -.86, .86
    for x in (-.6, 0, .6): k.at(x, 0, .3, rz=pi / 2); k.prism([(0, 0), (0, -.4), (-.2, -.36), (-o * .8, -.12), (-o, 0)], -.07, .07, 'timber', bev=.02); k.pop()
    k.block(0, -o / 2, .22, X1 - X0 + .1, o + .05, .12, 'timber', bev=.02)
    lattice(k, X0 + .06, X1 - .06, .5, 2.2, -o); k.block(0, -o + .02, .34, X1 - X0, .07, .16, 'timber', bev=.01)
    for sx in (-1, 1):
        k.at(sx * X1, 0, 0, rz=0); k.grid(lambda u, v: (0, -o * (u if sx > 0 else 1 - u), .5 + 1.7 * v), 1, 1, 'glass', glow=1, rnd=k.r.random()); k.pop()
        k.block(sx * X1, -o + .03, .34, .07, .07, 2.05, 'timber', bev=.01); k.block(sx * X1, -.03, .34, .07, .07, 2.05, 'timber', bev=.01)
    k.block(0, -o / 2, 2.38, X1 - X0 + .3, o + .25, .1, 'timber', bev=.02); k.block(0, -o / 2 + .02, 2.48, X1 - X0 + .1, o + .1, .12, 'timber', bev=.02)


def u_splain(k, w=''):
    """an upper bay of plain wall: most of a desert house is wall, not window. Now and then a little square vent"""
    m = WALL[w]; vent = k.r.random() < .45; x = k.r.uniform(-1, 1); wall(k, m, -2, 2, 0, F, [(x - .14, x + .14, 2.0, 2.3)] if vent else [])
    if vent: reveal(k, m, x - .14, x + .14, 2.0, 2.3, .3); k.panel(x - .14, x + .14, 2.0, 2.3, .28, 'glass', 9, glow=1)
    course(k, m)


def g_sportal(k, w=''):
    """the great door of a hall: a tall round-arched recess two storeys high, the door at its foot, a carved panel and a screened
    window above the door, the whole framed in bands of relief. Takes the ground bay and the bay above it."""
    m = WALL[w]; H = G + F; r = 1.25; zs = H - 1.9; d = .28; footing(k, m, r + .03)
    k.wall_arch(-2, 2, 0, H, 0, r, zs, 0, m); arch_reveal(k, m, r, zs, d)
    wall(k, m, -r, r, 0, zs, [(-.8, .8, 0, 2.6), (-1.0, 1.0, 3.0, 4.6), (-.45, .45, 4.9, 5.6)], y=d)
    k.grid(lambda u, v: (math.cos(pi * u) * r * v, d, zs + math.sin(pi * u) * r * v), 12, 2, m, double=True)
    reveal(k, m, -.8, .8, 0, 2.6, .22, y=d, bottom=False); reveal(k, m, -.45, .45, 4.9, 5.6, .2, y=d); lattice(k, -.45, .45, 4.9, 5.6, d + .16)
    relief(k, -1.0, 1.0, 3.0, 4.6, d, band=1, frame=.08)
    for sx in (-1, 1): strip(k, sx * (r + .38) - .2, sx * (r + .38) + .2, .7, zs + r + .3, -.03, band=0)
    strip(k, -r - .58, r + .58, zs + r + .3, zs + r + .75, -.03, band=0); k.arch(0, zs, r, .14, 0, .05, n=17, mat='ashlar', bev=.015, key=1.1)
    k.block(0, -.08, H - .22, 4.02, .22, .22, 'ashlar' if m == 'plaster' else m, bev=.03, jit=.004)


def scorner(k, w=''):
    """the corner of a house: a thickened, slightly battered pier that runs the full height (the game stretches it)"""
    m = WALL[w]; k.block(0, 0, -.6, .62, .62, G + .6, m, bev=.06, jit=.01, taper=.94)
    # stones left proud up the corner, every so often: the way up any building, if you can find the corner
    for j, z in enumerate(CORNER):  # quoins, long and short by turns, standing a hand's depth proud
        q = .31 * (1 - .06 * (z + .6) / (G + .6)); L1, L2 = (.62, .4) if j % 2 else (.4, .62)
        for sx, sy, L in ((1, 0, L1), (-1, 0, L1), (0, 1, L2), (0, -1, L2)): k.block(sx * (q + .02) + (0 if sx else 0), sy * (q + .02), z - .2, .08 if sx else L + .12, .08 if sy else L + .12, .2, 'ashlar', bev=.02, jit=.006)


# ---- roofs ----------------------------------------------------------------------------------------------
def r_spar(k, w='', kind='plain'):
    """the parapet round a flat roof. plain: a coping; step: stepped merlons; spike: tapering pinnacles, Sahel style; band: a carved band on the outside"""
    m = WALL[w]; base = 'ashlar' if m == 'plaster' else m; k.block(0, -.02, -.52, 4.04, .34, .2, base, bev=.03, jit=.006); k.block(0, -.08, -.32, 4.06, .5, .32, base, bev=.03, jit=.006); k.block(0, .14, -.02, 4.0, .4, .92, m, bev=.03, jit=.01)
    if kind == 'band': strip(k, -2, 2, .08, .74, -.065, band=k.r.choice((0, 2)))
    if kind == 'step':
        for i in range(4):
            x = -1.5 + i; k.at(0, 0, .9); k.block(x, .14, 0, .72, .38, .22, m, bev=.02, jit=.005); k.block(x, .14, .22, .4, .36, .22, m, bev=.02, jit=.005); k.block(x, .14, .44, .14, .34, .18, m, bev=.02, jit=.005); k.pop()
    elif kind == 'spike':
        for x in (-2, 0): k.lathe([(.26, 0), (.24, .6), (.16, 1.1), (.05, 1.45), (0, 1.5)], 8, m, x, .14, .9)
        k.block(0, .14, .9, 4.0, .38, .1, m, bev=.03)
    else: k.block(0, .12, .9, 4.08, .5, .12, 'ashlar' if m == 'plaster' else m, bev=.03, jit=.004)
    if k.r.random() < .6: x = k.r.uniform(-1.4, 1.4); k.block(x, -.3, .02, .14, .7, .12, 'timber', bev=.02)  # a spout


# ---- on the roofs and in the streets -------------------------------------------------------------------
def canopy(k, W=3.4, H=2.55, rise=1.05):
    """a square pavilion: four slender posts and a canvas roof drawn up to a point, with a scalloped valance"""
    h = W / 2; e = h + .28
    for sx in (-1, 1):
        for sy in (-1, 1): k.lathe([(.09, 0), (.07, .12), (.055, H - .15), (.09, H)], 8, 'timber', sx * (h - .1), sy * (h - .1), 0)
    for s in range(4): k.at(0, 0, 0, rz=s * pi / 2); k.block(0, -(h - .1), H - .1, W, .1, .12, 'timber', bev=.015); k.pop()
    for s in range(4):
        k.at(0, 0, 0, rz=s * pi / 2)
        k.grid(lambda u, v: (lambda q: ((-e + 2 * e * u) * (1 - q), -e * (1 - q), H + rise * (q ** .8) - .12 * math.sin(pi * u) * (1 - q) * .5))(v), 8, 5, 'cloth', uv=lambda u, v: (u * 2 * e, v * e * 1.2), double=True)
        k.grid(lambda u, v: (-e + 2 * e * u, -e, H - .32 * v * (.55 + .45 * abs(math.cos(u * pi * 5)))), 10, 1, 'cloth', uv=lambda u, v: (u * 2 * e, v * .3), double=True)
        k.pop()
    k.lathe([(.06, 0), (.12, .12), (.03, .35), (0, .5)], 6, 'bronze', 0, 0, H + rise - .05)


def canopy2(k, R=2.1, H=2.5):
    """a round pavilion: six posts and a canvas umbrella with a flared edge"""
    for i in range(6): a = 2 * pi * i / 6; k.lathe([(.08, 0), (.06, .12), (.05, H - .12), (.08, H)], 7, 'timber', math.cos(a) * (R - .3), math.sin(a) * (R - .3), 0)
    prof = [(R + .35, H - .12), (R + .1, H + .08), (R * .62, H + .62), (R * .28, H + 1.1), (.05, H + 1.38)]
    k.lathe(prof, 18, 'cloth'); k.lathe([(r, z - .03) for r, z in prof[::-1]], 18, 'cloth')
    k.grid(lambda u, v: (math.cos(u * 2 * pi) * (R + .35), math.sin(u * 2 * pi) * (R + .35), H - .12 - .3 * v * (.6 + .4 * abs(math.cos(u * pi * 18)))), 36, 1, 'cloth', uv=lambda u, v: (u * 2 * pi * R, v * .3), double=True)
    k.lathe([(.06, 0), (.11, .1), (.03, .3), (0, .45)], 6, 'bronze', 0, 0, H + 1.33)


def shade(k, W=4.2, D=3.6):
    """a canvas sail stretched from the wall out to two poles"""
    k.grid(lambda u, v: (-W / 2 + W * u, -D * v, 2.9 - .55 * v - .18 * math.sin(pi * u) * math.sin(pi * v)), 8, 6, 'wool', uv=lambda u, v: (u * W, v * D), double=True, rnd=(4 + .5) / 8)
    for sx in (-1, 1): k.block(sx * (W / 2 - .05), -D, 0, .09, .09, 2.4, 'timber', bev=.015)


def stall(k):
    """a market stall: a board on trestles, pots and bundles, a dyed cloth on four poles"""
    for sx in (-1, 1):
        for sy in (-1, 1): k.block(sx * 1.05, sy * .7, 0, .08, .08, 2.25 if sy > 0 else 2.0, 'timber', bev=.015)
    k.block(0, 0, .78, 2.2, 1.0, .07, 'timber', bev=.015); [k.block(sx * .8, 0, 0, .1, .9, .78, 'timber', bev=.015) for sx in (-1, 1)]
    k.grid(lambda u, v: (-1.25 + 2.5 * u, -.95 + 1.9 * v, 2.0 + .25 * v - .07 * math.sin(pi * u)), 6, 3, 'wool', uv=lambda u, v: (u * 2.5, v * 1.9), double=True, rnd=(2 + .5) / 8)
    for i in range(4): x = -.75 + i * .5; k.lathe([(.11, 0), (.17, .12), (.15, .24), (.07, .3), (.08, .36)], 8, 'roof', x, k.r.uniform(-.25, .25), .85)
    k.block(.3, .55, 0, .5, .4, .45, 'wool', bev=.06, rnd=(4 + .5) / 8); k.lathe([(.3, 0), (.34, .3), (.3, .42), (.26, .42)], 10, 'timber', -.6, .6, 0)


def jar(k):
    """a big clay storage jar, a smaller one leaning on it"""
    k.lathe([(.14, 0), (.32, .18), (.40, .55), (.34, .92), (.16, 1.08), (.14, 1.2), (.19, 1.24), (.12, 1.24)], 12, 'roof')
    k.at(.48, .15, 0, rx=.15); k.lathe([(.1, 0), (.22, .12), (.26, .36), (.2, .6), (.1, .7), (.12, .76), (.08, .76)], 10, 'roof'); k.pop()


# ---- far off: whole buildings, towers, the palace ---------------------------------------------------------
def fhouse(k, w=6.5, d=8, floors=3, mat='plaster', can=True):
    """a whole house seen from 30 m or more: the mass, a band of beam ends, dark openings, a parapet and maybe a pavilion"""
    g = G; f = F; base = 'ashlar' if mat == 'plaster' else mat; k.block(0, 0, -6, w, d, 6 + g, mat, bev=.06, jit=.02, taper=.995); z = g
    for q in range(floors - 1): k.block(0, 0, z, w, d, f, mat, bev=.04, jit=.03); z += f
    k.block(0, 0, -.2, w + .3, d + .3, .7, base, bev=.05)
    for side in range(4):
        L, dd = (w, d) if side % 2 == 0 else (d, w); k.at(0, 0, 0, rz=side * pi / 2); yy = -dd / 2; n = max(1, round(L / 3.2))
        for i in range(n):
            x = -L / 2 + L * (i + .5) / n
            if side == 0 and i == n // 2: k.panel(x - .7, x + .7, 0, 2.6, yy - .03, 'glass', 9, glow=1)
            elif k.r.random() < .7: k.panel(x - .4, x + .4, 1.3, 2.4, yy - .03, 'glass', 9, glow=1)
            for q in range(floors - 1):
                if k.r.random() < .65: k.panel(x - .35, x + .35, g + f * q + 1.0, g + f * q + 2.1, yy - .03, 'glass', 9, glow=1)
        if k.lod < 2:
            for i in range(max(2, round(L / .8))): k.block(-L / 2 + L * (i + .5) / max(2, round(L / .8)), yy - .2, g - .5, .14, .4, .14, 'timber', bev=0)
        k.block(0, yy + .2, z - .02, L + .2, .4, 1.0, mat, bev=.03); k.pop()
    k.block(0, 0, z - .1, w - .6, d - .6, .2, 'paving', bev=0)
    if can and k.r.random() < .75: k.at(k.r.uniform(-.2, .2) * w, k.r.uniform(-.2, .2) * d, z); (canopy if k.r.random() < .6 else canopy2)(k); k.pop()


def rtower(k, r=4.0, h=13, can=True, mat='plaster'):
    """a round tower: battered at the foot, two bands of painted relief, a parapet, a pavilion on top"""
    k.lathe([(r * 1.1, -8), (r * 1.08, 0), (r * 1.0, h * .5), (r * .97, h)], 20, mat)
    for z0, z1, b in ((h * .55, h * .55 + 1.0, 2), (h - 1.9, h - .9, 0)):
        rr = r * (1.0 - .03 * z0 / h) + .02; k.grid(lambda u, v: (math.cos(-u * 2 * pi) * rr, math.sin(-u * 2 * pi) * rr, z0 + (z1 - z0) * v), 32, 1, 'frieze', uv=lambda u, v: (2 * pi * rr * u * 1.0, (z1 - z0) * v), off=(0, b * .25))
    for i in range(6):
        a = 2 * pi * i / 6 + .3; k.at(0, 0, 0, rz=a + pi / 2)
        k.panel(-.35, .35, h * .3, h * .3 + 1.2, -r * 1.035 - .02, 'glass', 9, glow=1); k.panel(-.3, .3, h * .72, h * .72 + 1.0, -r * .99 - .02, 'glass', 9, glow=1) if i % 2 else None; k.pop()
    k.lathe([(r * 1.06, h - .1), (r * 1.06, h + 1.0), (r * .9, h + 1.0), (r * .9, h + .2)], 20, mat)
    k.lathe([(r * .9, h + .2), (0, h + .2)], 16, 'paving')
    if can: k.at(0, 0, h + .2); canopy2(k, R=min(2.6, r * .7)); k.pop()


def stower(k, w=6.0, h=20, mat='plaster'):
    """a tall slab of a tower, slightly tapered, carved panels high up, beam ends, a pavilion on the roof"""
    k.block(0, 0, -8, w, w, h + 8, mat, bev=.08, jit=.02, taper=.92)
    for s in range(4):
        k.at(0, 0, 0, rz=s * pi / 2); yy = -w / 2 * (1 - .08 * .75) - .03
        relief(k, -w * .3, w * .3, h * .55, h * .55 + 3.0, -w / 2 * (1 - .08 * .6) - .12, band=s % 4, frame=.12, inset=-.04)
        k.panel(-.45, .45, 1.5, 3.2, -w / 2 - .02, 'glass', 9, glow=1); k.panel(-.35, .35, h * .3, h * .3 + 1.3, -w / 2 * .975 - .02, 'glass', 9, glow=1)
        for i in range(7): k.block(-w * .38 + w * .76 * i / 6, -w / 2 * .93 - .2, h - 2.0, .16, .45, .16, 'timber', bev=0)
        k.pop()
    t = w * .92; k.block(0, 0, h - .1, t + .3, t + .3, 1.1, mat, bev=.05); k.block(0, 0, h - .2, t - .4, t - .4, .2, 'paving', bev=0)
    k.at(0, 0, h); canopy(k, W=min(3.6, t * .62)); k.pop()


def temple(k):
    """the Sun Court (where Saint Ember's stood): a podium of dressed stone climbed by a great stair, a hall of carved
    panels on it, two slab towers at the gate, pavilions on every roof. Front faces -y, as the cathedral did."""
    PW, PD, PH = 34, 48, 6.0; y0 = -10
    k.block(0, y0 + PD / 2, -10, PW + 2, PD + 2, 10, 'rubble', bev=.2, taper=.98); k.block(0, y0 + PD / 2, 0, PW, PD, PH, 'ashlar', bev=.1, jit=.02, taper=.985)
    for s in range(4):  # relief bands round the podium, and the water spouts
        L, dd = (PW, PD) if s % 2 == 0 else (PD, PW); k.push(Matrix.Translation((0, y0 + PD / 2, 0)) @ Matrix.Rotation(s * pi / 2, 4, 'Z'))
        n = max(2, round(L / 8))
        for i in range(n):
            x = -L / 2 + L * (i + .5) / n
            if s == 0 and abs(x) < 7: continue
            relief(k, x - 2.2, x + 2.2, 1.6, 4.6, -dd / 2 - .03, band=(i + s) % 4, frame=.18, inset=-.04)
        k.block(0, -dd / 2 - .2, PH - .45, L + .4, .5, .45, 'ashlar', bev=.05); k.pop()
    # the great stair, from the square up to the podium, with wide cheeks
    n = 24; SW = 12
    for i in range(n): k.block(0, y0 - 9.6 + .4 * i + .2, 0, SW, .42, PH * (i + 1) / n, 'ashlar', bev=.03, jit=.005)
    for sx in (-1, 1):
        for j in range(6): k.block(sx * (SW / 2 + .5), y0 - 9.8 + 1.63 * j + .82, 1.2, 1.0, 1.63, PH * (j + .5) / 6 - .2, 'ashlar', bev=.04)
    # the hall
    HW, HD, HH = 24, 30, 13; hy = y0 + 9 + HD / 2
    k.block(0, hy, PH, HW, HD, HH, 'plaster', bev=.1, jit=.02, taper=.97)
    for s in range(4):
        L, dd = (HW, HD) if s % 2 == 0 else (HD, HW); k.push(Matrix.Translation((0, hy, PH)) @ Matrix.Rotation(s * pi / 2, 4, 'Z')); n = max(2, round(L / 6.5))
        for i in range(n):
            x = -L / 2 + L * (i + .5) / n
            if s == 0 and i == n // 2: continue
            relief(k, x - 1.9, x + 1.9, 2.5, 9.5, -dd / 2 * (1 - .03 * 6 / HH) - .12, band=(i * 3 + s) % 4, frame=.16, inset=-.04)
        for i in range(max(3, round(L / .9))): k.block(-L / 2 + L * (i + .5) / max(3, round(L / .9)), -dd / 2 * .985 - .25, HH - 1.6, .2, .6, .2, 'timber', bev=0)
        k.block(0, -dd / 2 * .985 + .35, HH - .1, L * .985 + .4, .7, 1.4, 'plaster', bev=.05); k.pop()
    # the great door
    k.push(Matrix.Translation((0, hy - HD / 2 * .99, PH))); r = 2.6; zs = 4.2; k.block(0, -.6, 0, 2 * r + 2.4, 1.2, zs + r + 2.2, 'ashlar', bev=.06)
    k.panel(-r, r, 0, zs, -1.25, 'glass', 9, glow=1); k.grid(lambda u, v: (math.cos(pi * u) * r * (1 - v), -1.25, zs + math.sin(pi * u) * r * (1 - v)), 10, 2, 'glass', glow=1, flip=True)
    k.arch(0, zs, r, .55, -1.2, .25, n=15, bev=.04, key=1.25); strip(k, -r - 1.0, r + 1.0, zs + r + .9, zs + r + 1.8, -1.2, band=2); k.pop()
    roof = PH + HH
    for x, y in ((-6.5, hy - 6), (6.5, hy - 6), (0, hy + 7)): k.at(x, y, roof); canopy(k, W=4.4, H=2.9, rise=1.4); k.pop()
    # two slab towers at the gate
    for sx in (-1, 1): k.at(sx * 10.5, y0 + 5, PH); stower(k, w=6.4, h=19); k.pop()


# ---- trees -------------------------------------------------------------------------------------------------
def acacia(k, seed=0, H=7.5, R=4.5):
    """an umbrella thorn: a short trunk that splits, the branches spreading, a flat crown in a few layers"""
    r = random.Random(seed); lean = r.uniform(-.25, .25); fork = H * r.uniform(.35, .5); nl = (8, 6, 4)[k.lod]
    k.lathe([(.28, -.5), (.24, .5), (.2, fork)], nl, 'timber', ang=r.random())
    tips = []
    for i in range(r.randint(3, 4)):
        a = 2 * pi * i / 4 + r.uniform(-.4, .4); rr = R * r.uniform(.35, .65); zt = H * r.uniform(.78, .92); tips.append((math.cos(a) * rr, math.sin(a) * rr, zt))
        L = math.dist((0, 0, fork), tips[-1]); el = math.asin((zt - fork) / L)
        k.push(Matrix.Translation((0, 0, fork)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(pi / 2 - el, 4, 'Y')); k.lathe([(.16, 0), (.11, L * .6), (.06, L)], max(4, nl - 2), 'timber'); k.pop()
    nlay = (3, 2, 1)[k.lod]; nu = (18, 10, 7)[k.lod]
    for j in range(nlay):
        cx = sum(t[0] for t in tips) / len(tips) * .6 + r.uniform(-.4, .4); cy = sum(t[1] for t in tips) / len(tips) * .6 + r.uniform(-.4, .4); z = H * (.86 + .07 * j); RR = R * (1 - .22 * j) * r.uniform(.9, 1.05); th = H * .1 * (1 - .2 * j); ph = r.random() * 6
        f = lambda u, v, RR=RR, th=th, z=z, ph=ph, cx=cx, cy=cy: (lambda a, q: (cx + math.cos(a) * q * (1 + .14 * math.sin(a * 5 + ph) + .07 * math.sin(a * 11 + ph)), cy + math.sin(a) * q * (1 + .14 * math.sin(a * 5 + ph)), z + th * (math.cos(v * pi) * .5 + .5 - .5) * 2 * (1 - .3 * (q / RR) ** 2) + th * .5))(u * 2 * pi, RR * math.sin(v * pi) ** .6)
        k.grid(f, nu, (6, 4, 3)[k.lod], 'pine', uv=lambda u, v, RR=RR: (u * 2 * pi * RR * .5, v * RR), flip=True)


def palm(k, seed=0, H=10):
    """a date palm: a ringed trunk with a gentle curve, a crown of drooping fronds"""
    r = random.Random(seed); bend = r.uniform(.4, 1.4); a0 = r.random() * 2 * pi; n = (10, 6, 4)[k.lod]; seg = 6; prev = (0, 0, 0)
    pts = [(math.cos(a0) * bend * (t / seg) ** 2, math.sin(a0) * bend * (t / seg) ** 2, H * t / seg) for t in range(seg + 1)]
    for i in range(seg):
        p, q = pts[i], pts[i + 1]; L = math.dist(p, q); dx, dy, dz = q[0] - p[0], q[1] - p[1], q[2] - p[2]; yaw = math.atan2(dy, dx); pitch = math.acos(dz / L)
        k.push(Matrix.Translation(p) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'Y')); rr = .36 - .1 * i / seg; k.lathe([(rr + .03, 0), (rr, L * .5), (rr + .035, L * .95), (rr, L + .02)], n, 'timber'); k.pop()
    top = pts[-1]; nf = (18, 11, 7)[k.lod]
    for i in range(nf):
        a = 2 * pi * i / nf + r.uniform(-.2, .2); up = r.uniform(.3, .95); L = r.uniform(4.0, 5.4); w = .8
        def f(u, v, a=a, up=up, L=L):
            s = u * L; droop = s * math.sin(up) - .085 * s * s * (1 + .6 * (1 - up)); rad = s * math.cos(up); ww = w * math.sin(min(1, u * 1.4) * pi) * (1 - u * .35) * (v - .5) * 2
            return (top[0] + math.cos(a) * rad - math.sin(a) * ww, top[1] + math.sin(a) * rad + math.cos(a) * ww, top[2] + droop + abs(ww) * .25)
        k.grid(f, (7, 4, 3)[k.lod], 2, 'pine', uv=lambda u, v, L=L: (u * L, v * .6), double=True)
    k.lathe([(.4, -.6), (.48, -.1), (.2, .3), (0, .4)], n, 'timber', top[0], top[1], top[2] - .1)


def bush(k, seed=0, R=1.3, H=1.0):
    """a clump of scrub: a few lumps of small leaves pushed together, sitting on the sand"""
    r = random.Random(seed); n = (4, 3, 1)[k.lod]; nu = (12, 8, 6)[k.lod]
    for i in range(n):
        a = r.random() * 2 * pi; q = R * .45 * r.random() if i else 0; rr = R * r.uniform(.55, .85) * (1 if i == 0 else .8); hh = H * r.uniform(.7, 1.1); ph = r.random() * 6; cx, cy = math.cos(a) * q, math.sin(a) * q
        k.grid(lambda u, v, rr=rr, hh=hh, ph=ph, cx=cx, cy=cy: (lambda A, s: (cx + math.cos(A) * s * (1 + .18 * math.sin(A * 4 + ph)), cy + math.sin(A) * s * (1 + .18 * math.sin(A * 3 + ph)), -.15 + hh * math.cos(v * pi / 2) * (1 + .1 * math.sin(A * 5 + ph))))(u * 2 * pi, rr * math.sin(v * pi / 2) ** .8), nu, (5, 3, 2)[k.lod], 'pine', uv=lambda u, v, rr=rr: (u * 2 * pi * rr, v * rr * 1.5), flip=True)
