"""People, sculpted as smooth volumes and then meshed. x right, y up, they look towards -z.
Cloth colours are slots 0-7; the game decides what a slot is worn as: 0 coat 1 mantle 2 scarf 3 leather 4 canvas 5 trousers 6 skin 7 dark"""
from build import *
from skimage import measure
import bpy
ln = lambda p: np.linalg.norm(p, axis=-1)
def ell(p, c, r): q = (p - np.array(c)) / np.array(r); k = ln(q); return (k - 1) * min(r) * .9
def cap(p, a, b, r0, r1=None): a = np.array(a, float); b = np.array(b, float); r1 = r0 if r1 is None else r1; t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return ln(p - (a + t[..., None] * (b - a))) - (r0 + (r1 - r0) * t)
def rbox(p, c, h, r): q = np.abs(p - np.array(c)) - (np.array(h) - r); return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def sd(a, b, k): return -su(-a, b, k)
def lofted(p, ys, rx, rz, cz=None, folds=0, nf=9, ph=0, t0=0):
    """a body of revolution-ish cloth: widths given at heights, folds deepening towards the hem"""
    y = p[..., 1]; X = np.interp(y, ys, rx); Z = np.interp(y, ys, rz); c = np.interp(y, ys, cz) if cz is not None else 0; x, z = p[..., 0], p[..., 2] - c; a = np.arctan2(x / X, -z / Z); t = np.clip((ys[-1] - y) / (ys[-1] - ys[0]), 0, 1) ** 1.6; f = 1 + folds * t * (np.sin(a * nf + ph + 1.3 * np.sin(a * 2 + ph)) * .7 + .3 * np.sin(a * (nf * 2 + 1) + y * 7)); q = np.hypot(x / (X * f), z / (Z * f)); d = (q - 1) * np.minimum(X, Z) * .8; return np.maximum(d, np.maximum(ys[0] - y, y - ys[-1])), a
def sculpt(k, f, lo, hi, mat, slot=None, res=.012, tris=1500, shell=None, rnd=None):
    if k.lod: res *= 1.9; tris = int(tris * .22)
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / res).astype(int) + 1; g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * res for i in range(3)], indexing='ij'), -1); v, fa, _, _ = measure.marching_cubes(f(g).astype(np.float32), 0, spacing=(res,) * 3); v = v + lo
    me = bpy.data.meshes.new('m'); P = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); me.from_pydata(P.tolist(), [], fa[:, ::-1].tolist()); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); s = ob.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 3; d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / max(1, len(fa))); dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); bm.from_object(ob, dg); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); r = (slot + .5) / 8 if slot is not None else rnd; k.flush(bm, mat, rnd=r, smooth=True); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
W = 'wool'
def hero_body(k):
    """lean, travelling light through hot country: a loose knee-length robe, a shawl over the shoulders, a wide sash, a bow and a quiver, a satchel"""
    ys = [.50, .70, .92, 1.02, 1.20, 1.36, 1.45]; coat = lambda p: lofted(p, ys, [.300, .262, .196, .184, .204, .168, .084], [.238, .212, .156, .148, .158, .128, .078], folds=.16, nf=8, ph=.6)
    def f(p):
        d, a = coat(p); y = p[..., 1]; split = lambda x0: np.abs(p[..., 0] - x0) - .05 * np.clip((.86 - y) / .36, 0, 1); cut = np.minimum(np.maximum(split(.01), p[..., 2] + .04), np.maximum(split(0), -p[..., 2] - .04))
        hem = y - (.52 + .03 * np.sin(a * 5 + 1) + .015 * np.sin(a * 13) + .04 * np.clip(-np.cos(a), 0, 1)); return np.maximum(np.maximum(d, -cut), -hem)
    sculpt(k, f, (-.40, .40, -.36), (.40, 1.50, .36), W, 0, res=.0115, tris=3200); sculpt(k, lambda p: np.maximum(coat(p)[0] + .018, -(p[..., 1] - .55)), (-.36, .45, -.32), (.36, .95, .32), W, 7, res=.02, tris=380)
    # a shawl over the shoulders, longer behind, open at the throat
    def m(p): d, a = lofted(p, [1.12, 1.22, 1.32, 1.41, 1.47], [.262, .262, .248, .19, .10], [.204, .206, .196, .148, .092], cz=[.03, .02, .02, .01, .0], folds=.12, nf=7, ph=2.1); hem = 1.16 + .04 * np.sin(a * 3 + .5) + .02 * np.sin(a * 11 + 1) + .12 * np.clip(np.cos(a), 0, 1) ** 2 - .10 * np.clip(-np.cos(a), 0, 1) ** 4; return np.maximum(np.maximum(d, -(d + .022)), hem - p[..., 1])
    sculpt(k, m, (-.36, 1.02, -.30), (.36, 1.52, .32), W, 1, res=.0115, tris=1600)
    # a wide sash round the waist, knotted at the left hip, the tails hanging
    sculpt(k, lambda p: np.maximum(np.abs(lofted(p, [.88, .96, 1.06], [.204, .196, .190], [.162, .154, .150])[0]) - .016, np.abs(p[..., 1] - .97) - .055), (-.25, .86, -.21), (.25, 1.08, .21), W, 2, res=.0095, tris=700)
    sculpt(k, lambda p: su(ell(p, (-.19, .97, -.07), (.045, .05, .04)), su(rbox(p, (-.215, .80, -.08), (.035, .15, .012), .01), rbox(p, (-.17, .78, -.095), (.03, .17, .011), .01), .02), .02), (-.30, .58, -.16), (-.10, 1.04, .0), W, 2, res=.008, tris=500)
    # bandolier across the chest, belt, satchel
    sculpt(k, lambda p: np.maximum(np.abs(coat(p)[0] - .007) - .010, np.abs(p[..., 0] * .67 - (p[..., 1] - 1.15) * .74) - .026), (-.3, .85, -.26), (.3, 1.48, .26), W, 3, res=.0095, tris=700)
    sculpt(k, lambda p: su(rbox(p, (-.235, .80, .03), (.045, .11, .12), .03), rbox(p, (-.25, .885, .03), (.05, .03, .125), .02), .01), (-.32, .66, -.12), (-.16, .95, .18), W, 4, res=.0095, tris=420)
    for x, z in ((.16, -.11), (.20, .02)): sculpt(k, lambda p: rbox(p, (x, .895, z), (.038, .055, .03), .016), (x - .06, .82, z - .06), (x + .06, .97, z + .06), W, 3, res=.009, tris=160)
    # quiver, slung high on the right
    qa, qb = np.array([.07, .86, .20]), np.array([.20, 1.50, .25])
    sculpt(k, lambda p: cap(p, qa, qb, .052, .060), (-.02, .78, .12), (.29, 1.58, .34), W, 3, res=.009, tris=700)
    for i in range(5):
        o = np.array([(i % 3 - 1) * .022, 0, (i // 3 - .5) * .03]); a0 = qb + o + np.array([.005, -.02, 0]); a1 = a0 + (qb - qa) / np.linalg.norm(qb - qa) * .17
        sculpt(k, lambda p: su(cap(p, a0, a1, .006), cap(p, a1 - (qb - qa) / np.linalg.norm(qb - qa) * .08, a1, .018) * 1.0 + np.abs(p[..., 2] - a1[2]) * .0, .004), tuple(a0 - .06), tuple(a1 + .06), W, 4 if i % 2 else 6, res=.006, tris=90)
    # (the bow is its own part now: hero_bow, on the back or in the hand)
def from_lantern(k): import parts; parts.lantern(k)
def hero_head(k):
    # origin at the neck, y 0 = 1.44. A head wrap against sun and sand: turns of cloth round the head, a veil over the nose and mouth
    # that hangs to the chest, only the eyes showing; sand goggles pushed up on the wrap for when the storm comes
    sculpt(k, lambda p: su(ell(p, (0, .17, -.02), (.108, .135, .122)), cap(p, (0, .145, -.135), (0, .165, -.148), .016), .02), (-.14, .0, -.18), (.14, .33, .14), W, 6, res=.0105, tris=500)
    def wrap(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; out = ell(p, (0, .285, .02), (.122, .085, .132))
        for i, (yc, r, tilt) in enumerate(((.225, .128, .10), (.26, .132, -.06), (.295, .126, .14), (.325, .11, -.03))):
            q = np.hypot(x, (z - .015) * .95); out = su(out, np.hypot(q - r, (y - yc - tilt * z)) - .034, .03)
        out = su(out, ell(p, (0, .205, .07), (.118, .12, .1)), .05)  # the back of the wrap, down over the nape
        return out + .004 * np.sin(np.arctan2(x, -z) * 13 + y * 60)
    sculpt(k, wrap, (-.19, .10, -.19), (.19, .43, .22), W, 1, res=.0095, tris=1800)
    def veil(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; shell = np.abs(ell(p, (0, .10, -.015), (.128, .115, .138))) - .012; front = np.maximum(shell, y - .148 - .01 * np.cos(x * 20))
        drape = cap(p, (0, .05, -.11), (0, -.12, -.13), .085, .06) + .006 * np.sin(x * 40); return su(np.maximum(front, -(z + .01) * 0 + -1), np.maximum(drape, y - .1), .04)
    sculpt(k, veil, (-.18, -.17, -.22), (.18, .18, .16), W, 1, res=.0095, tris=1100)
    for sx in (-1, 1):  # goggles up on the wrap
        k.at(sx * .05, .148, .292, rx=-pi / 2 + .55, rz=0); k.lathe([(.036, 0), (.041, .006), (.041, .022), (.031, .026), (.030, .016)], 14, 'bronze'); k.lathe([(.029, .017), (.0, .022)], 14, 'glass', rnd=.3); k.pop()
    sculpt(k, lambda p: np.maximum(np.abs(np.hypot(p[..., 0], (p[..., 2] - .015) * .95) - .137) - .005, np.abs(p[..., 1] - .29 - .14 * p[..., 2]) - .012), (-.17, .24, -.18), (.17, .34, .18), W, 7, res=.0085, tris=300)
def hero_arm(k):
    # shoulder at 0, hangs down; bent by the game at the elbow
    sculpt(k, lambda p: su(su(ell(p, (0, -.02, 0), (.078, .085, .080)), cap(p, (0, -.04, 0), (0, -.31, .01), .066, .054), .05) + .006 * np.sin(p[..., 1] * 55 + p[..., 0] * 30), ell(p, (0, -.31, .012), (.056, .06, .06)), .03), (-.13, -.42, -.13), (.13, .11, .13), W, 0, res=.0115, tris=800)
def hero_fore(k):
    sculpt(k, lambda p: cap(p, (0, .01, 0), (0, -.20, 0), .054, .046) + .006 * np.sin(p[..., 1] * 70 + p[..., 2] * 25), (-.1, -.28, -.1), (.1, .10, .1), W, 0, res=.011, tris=420); sculpt(k, lambda p: np.maximum(cap(p, (0, -.07, 0), (0, -.235, 0), .056, .060), np.maximum(p[..., 1] + .085, -.232 - p[..., 1])), (-.11, -.25, -.11), (.11, -.07, .11), W, 3, res=.0105, tris=420)
    hand = lambda p: su(su(ell(p, (0, -.30, -.005), (.038, .060, .050)), cap(p, (.0, -.30, -.045), (.004, -.355, -.058), .017, .014), .02), su(cap(p, (.004, -.34, -.028), (-.012, -.395, -.040), .0185, .015), su(cap(p, (.004, -.345, 0), (-.012, -.405, -.012), .0185, .015), cap(p, (.004, -.34, .026), (-.012, -.395, .016), .0175, .014), .008), .008), .02)
    sculpt(k, hand, (-.08, -.44, -.1), (.08, -.22, .08), W, 7, res=.0075, tris=560)
def hero_thigh(k): sculpt(k, lambda p: su(cap(p, (0, .02, 0), (0, -.40, -.01), .084, .060) + .006 * np.sin(p[..., 1] * 48 + p[..., 0] * 22), ell(p, (0, -.41, -.02), (.060, .068, .068)), .03), (-.15, -.52, -.15), (.15, .16, .15), W, 5, res=.013, tris=560)
def hero_shin(k):
    sculpt(k, lambda p: su(cap(p, (0, .02, 0), (0, -.17, .01), .062, .058), np.hypot(np.hypot(p[..., 0], p[..., 2]) - .054, p[..., 1] + .10) - .030, .02) + .004 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 14) * np.exp(-((p[..., 1] + .1) / .04) ** 2), (-.13, -.22, -.13), (.13, .12, .13), W, 4, res=.0115, tris=500)
    sculpt(k, lambda p: np.maximum(su(su(cap(p, (0, -.11, .01), (0, -.36, .015), .064, .057), ell(p, (0, -.375, -.055), (.056, .060, .115)), .05), ell(p, (0, -.38, .03), (.052, .05, .06)), .03), -.432 - p[..., 1]), (-.12, -.45, -.22), (.12, -.08, .14), W, 3, res=.011, tris=700); sculpt(k, lambda p: np.maximum(ell(p, (0, -.42, -.035), (.064, .045, .145)), np.maximum(p[..., 1] + .405, -.445 - p[..., 1])), (-.1, -.46, -.22), (.1, -.39, .15), W, 7, res=.011, tris=240)
    for y in (-.20, -.29): sculpt(k, lambda p: np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2] - .012) - .064) - .006, np.abs(p[..., 1] - y) - .014), (-.1, y - .03, -.1), (.1, y + .03, .12), W, 7, res=.0095, tris=180)
def hero_bow(k):
    # a strung recurve: grip at the origin, limbs up and down y, bending back toward the archer (+z); string drawn by the game
    up = [(0, .07, .0), (0, .22, .025), (0, .40, .070), (0, .56, .118), (0, .67, .140), (0, .735, .122)]
    P = [(x, -y, z) for (x, y, z) in reversed(up)] + up
    def limb(p):
        d = 1e9
        for i in range(len(P) - 1):
            t = 1 - abs((i + .5) - (len(P) - 1) / 2) / ((len(P) - 1) / 2)
            d = np.minimum(d, cap(p, P[i], P[i + 1], .009 + .012 * t, .009 + .012 * t))
        return d
    sculpt(k, limb, (-.06, -.8, -.06), (.06, .8, .2), W, 3, res=.0065, tris=900)
    sculpt(k, lambda p: cap(p, (0, -.085, .004), (0, .085, .004), .021), (-.05, -.12, -.05), (.05, .12, .05), W, 9, res=.006, tris=200)
    for sy in (-1, 1): sculpt(k, lambda p: cap(p, (0, sy * .70, .135), (0, sy * .745, .118), .011), (-.03, min(sy * .68, sy * .77), .09), (.03, max(sy * .68, sy * .77), .16), W, 14, res=.005, tris=80)
def arrow(k):
    # nock at the origin, flying toward -z
    sculpt(k, lambda p: cap(p, (0, 0, -.01), (0, 0, -.70), .0055), (-.02, -.02, -.72), (.02, .02, .01), W, 3, res=.004, tris=160)
    sculpt(k, lambda p: np.maximum(cap(p, (0, 0, -.69), (0, 0, -.79), .014, .001), -cap(p, (0, 0, -.69), (0, 0, -.79), .013, .0)) if False else cap(p, (0, 0, -.69), (0, 0, -.785), .0135, .0015), (-.03, -.03, -.80), (.03, .03, -.67), W, 8, res=.003, tris=140)
    for a in (0, 2.094, 4.189):
        c, s_ = np.cos(a), np.sin(a)
        sculpt(k, lambda p: np.maximum(np.abs(p[..., 0] * -s_ + p[..., 1] * c) - .0018, np.maximum(cap(p, (c * .008, s_ * .008, -.03), (c * .008, s_ * .008, -.13), .004) - .012 * np.clip((-p[..., 2] - .03) / .1, 0, 1) - .006, -(p[..., 0] * c + p[..., 1] * s_))), (-.04, -.04, -.15), (.04, .04, -.01), W, 9, res=.0035, tris=120)
PEOPLE = [('hero_body', hero_body, 1), ('hero_head', hero_head, 2), ('hero_arm', hero_arm, 3), ('hero_fore', hero_fore, 4), ('hero_thigh', hero_thigh, 5), ('hero_shin', hero_shin, 6), ('hero_bow', hero_bow, 7), ('arrow', arrow, 8)]
