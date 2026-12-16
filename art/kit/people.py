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
    ys = [.40, .62, .90, 1.0, 1.20, 1.36, 1.44]; coat = lambda p: lofted(p, ys, [.375, .33, .225, .215, .245, .20, .10], [.335, .285, .185, .175, .19, .15, .09], folds=.10, nf=8, ph=.6)
    def f(p):
        d, a = coat(p); y = p[..., 1]; slit = np.abs(p[..., 0] - .02) - (.10 * np.clip((.84 - y) / .45, 0, 1)); cut = np.maximum(slit, p[..., 2] + .05); hem = y - (.53 + .035 * np.sin(a * 5 + 1) + .02 * np.sin(a * 13)); return np.maximum(np.maximum(d, -cut), -hem)
    sculpt(k, f, (-.46, .36, -.44), (.46, 1.48, .44), W, 0, res=.0125, tris=3000); sculpt(k, lambda p: np.maximum(coat(p)[0] + .02, -(p[..., 1] - .45)), (-.42, .40, -.4), (.42, .95, .4), W, 7, res=.02, tris=420)
    # the coat's front edge, turned back
    for sx in (-1, 1): sculpt(k, lambda p: np.maximum(np.abs(coat(p)[0] - .004) - .010, np.abs(p[..., 0] - .02 - sx * (.045 + .10 * np.clip((.84 - p[..., 1]) / .45, 0, 1))) - .03) if True else 0, (-.2, .45, -.42), (.24, 1.22, -.08), W, 1, res=.011, tris=360)
    # mantle over the shoulders, its hem cut ragged
    def m(p): d, a = lofted(p, [.98, 1.10, 1.28, 1.40, 1.50], [.375, .355, .315, .215, .11], [.285, .27, .235, .165, .105], cz=[.02, .02, .02, .01, .0], folds=.11, nf=7, ph=2.1); hem = 1.06 + .05 * np.sin(a * 3 + .5) + .022 * np.sin(a * 11 + 1) + .07 * np.clip(np.cos(a), 0, 1) ** 3; return np.maximum(np.maximum(d, -(d + .032)), hem - p[..., 1])
    sculpt(k, m, (-.46, .92, -.38), (.46, 1.54, .40), W, 1, res=.0125, tris=2000)
    # scarf: two fat turns and a tail thrown over the shoulder
    def s(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = np.arctan2(x, -z); t1 = np.hypot(np.hypot(x, z * 1.08) - .118, (y - 1.455 - .022 * np.sin(a + 1) - .01 * np.sin(a * 5)) * .85) - (.050 + .006 * np.sin(a * 9)); t2 = np.hypot(np.hypot(x, z * 1.05 + .012) - .104, (y - 1.525 - .018 * np.cos(a * 2)) * .9) - (.042 + .006 * np.sin(a * 7 + 2)); return su(t1, t2, .02)
    sculpt(k, s, (-.22, 1.36, -.22), (.22, 1.61, .22), W, 2, res=.0085, tris=1400)
    tail = lambda p, x0, y0, y1, w, ph: np.maximum(np.maximum(np.abs(p[..., 2] - (.215 + .13 * np.clip((1.45 - p[..., 1]) / .6, 0, 1) + .022 * np.sin(p[..., 1] * 17 + ph))) - .011, np.abs(p[..., 0] - x0 - .035 * np.sin(p[..., 1] * 6 + ph)) - w * (1 + .25 * (1.45 - p[..., 1]))), np.maximum(y1 - p[..., 1], p[..., 1] - y0))
    # the pack
    sculpt(k, lambda p: su(rbox(p, (0, 1.08, .325), (.185, .225, .105), .06), rbox(p, (0, .98, .42), (.12, .10, .06), .04), .03) + .006 * np.sin(p[..., 1] * 40) * .4, (-.24, .80, .17), (.24, 1.36, .52), W, 4, res=.0125, tris=1100); sculpt(k, lambda p: rbox(p, (0, 1.255, .335), (.20, .065, .125), .045), (-.25, 1.15, .18), (.25, 1.36, .50), W, 3, res=.0125, tris=420)
    sculpt(k, lambda p: cap(p, (-.27, 1.395, .32), (.27, 1.395, .32), .082) - .006 * np.sin(np.arctan2(p[..., 1] - 1.395, p[..., 2] - .32) * 3 + ln(p[..., 1:] - np.array([1.395, .32])) * 90), (-.38, 1.28, .2), (.38, 1.50, .44), W, 1, res=.012, tris=700)
    for sx in (-.17, .17): sculpt(k, lambda p: np.abs(np.hypot(p[..., 1] - 1.395, p[..., 2] - .32) - .088) * 1 + 0 - .007 if False else np.maximum(np.abs(np.hypot(p[..., 1] - 1.395, p[..., 2] - .32) - .09) - .008, np.abs(p[..., 0] - sx) - .018), (sx - .04, 1.28, .2), (sx + .04, 1.51, .44), W, 3, res=.01, tris=160)
    sculpt(k, lambda p: tail(p, .13, 1.50, .74, .060, .4), (-.02, .72, .14), (.30, 1.52, .42), W, 2, res=.0105, tris=420) if False else None
    sculpt(k, lambda p: np.maximum(np.maximum(np.abs(p[..., 2] + (.235 + .05 * np.clip((1.45 - p[..., 1]) / .5, 0, 1) + .012 * np.sin(p[..., 1] * 19))) - .010, np.abs(p[..., 0] - .105 - .02 * np.sin(p[..., 1] * 8)) - .058 * (1 + .3 * (1.45 - p[..., 1]))), np.maximum(.98 + .02 * np.sin(p[..., 0] * 160) - p[..., 1], p[..., 1] - 1.47)), (.0, .94, -.36), (.22, 1.49, -.18), W, 2, res=.0095, tris=420)
    # straps, belt, buckle, pouches
    for sx in (-1, 1): sculpt(k, lambda p: np.maximum(np.abs(lofted(p, [.9, 1.10, 1.28, 1.40, 1.50], [.30, .37, .33, .232, .13], [.21, .285, .25, .182, .12], cz=[.0, .02, .02, .01, 0])[0]) - .010, np.abs(p[..., 0] - sx * (.135 - .02 * (p[..., 1] - 1.2))) - .022), (sx * .13 - .08, .98, -.33), (sx * .13 + .08, 1.47, .0), W, 3, res=.01, tris=240)
    sculpt(k, lambda p: np.maximum(np.abs(lofted(p, [.85, .95, 1.1], [.236, .224, .232], [.196, .184, .186])[0]) - .012, np.abs(p[..., 1] - .955) - .030), (-.28, .9, -.24), (.28, 1.01, .24), W, 3, res=.0105, tris=520)
    k.at(0, .205, .955); k.block(0, 0, -.034, .075, .03, .068, 'bronze', bev=.008, jit=0); k.pop()
    for x, z, s in ((-.17, -.15, .05), (.19, -.11, .045), (-.235, .02, .05)): sculpt(k, lambda p: rbox(p, (x, .885, z), (s, .062, s * .75), .022), (x - .08, .8, z - .08), (x + .08, .97, z + .08), W, 3, res=.0105, tris=200)
    # coil of rope and the little lamp that means someone is coming home
    sculpt(k, lambda p: np.hypot(np.hypot(p[..., 1] - 1.0, (p[..., 2] - .33)) - .095, p[..., 0] - .215) - (.026 + .004 * np.sin(np.arctan2(p[..., 1] - 1.0, p[..., 2] - .33) * 24)), (.17, .86, .19), (.26, 1.14, .47), W, 4, res=.009, tris=500); k.at(-.245, -.36, .98); k.push(Matrix.Scale(.42, 4)); from_lantern(k); k.pop(); k.pop()
def from_lantern(k): import parts; parts.lantern(k)
def hero_head(k):
    # origin at the neck, y 0 = 1.44
    def h(p):
        q = p.copy(); out = su(ell(q, (0, .205, .015), (.158, .185, .172)), cap(q, (0, .33, .02), (0, .25, .20), .085, .03), .07); out = su(out, ell(q, (0, .05, .03), (.165, .10, .16)), .05); brow = cap(q, (-.085, .285, -.135), (.085, .285, -.135), .028); out = su(out, brow, .05); hole = ell(q, (0, .165, -.165), (.112, .145, .165)); a = np.arctan2(q[..., 0], q[..., 1] - .18); return sd(out, hole, .02) + .004 * np.sin(q[..., 1] * 34 + q[..., 2] * 18)
    sculpt(k, h, (-.20, -.06, -.22), (.20, .45, .28), W, 1, res=.0105, tris=1900); sculpt(k, lambda p: su(ell(p, (0, .17, -.02), (.108, .135, .122)), cap(p, (0, .145, -.135), (0, .165, -.148), .016), .02), (-.14, .0, -.18), (.14, .33, .14), W, 6, res=.0105, tris=500)
    sculpt(k, lambda p: su(ell(p, (0, .085, -.030), (.122, .088, .128)), ell(p, (0, .10, -.10), (.070, .055, .062)), .04) + .0035 * np.sin(p[..., 1] * 95 + p[..., 0] * 20), (-.16, -.03, -.2), (.16, .20, .14), W, 2, res=.0095, tris=700)
    for sx in (-1, 1): # goggles pushed into use: brass rims, dark glass
        k.at(sx * .046, .128, .198, rx=-pi / 2 - .08, rz=0); k.lathe([(.038, 0), (.043, .006), (.043, .026), (.033, .030), (.032, .018)], 14, 'bronze'); k.lathe([(.031, .019), (.0, .025)], 14, 'glass', rnd=.3); k.pop()
    sculpt(k, lambda p: np.maximum(np.abs(ell(p, (0, .19, -.012), (.121, .16, .128))) - .006, np.abs(p[..., 1] - .200) - .017), (-.15, .16, -.17), (.15, .24, .02), W, 3, res=.009, tris=300)
def hero_arm(k):
    # shoulder at 0, hangs down; bent by the game at the elbow
    sculpt(k, lambda p: su(su(ell(p, (0, -.02, 0), (.095, .10, .098)), cap(p, (0, -.04, 0), (0, -.31, .01), .082, .070), .05) + .006 * np.sin(p[..., 1] * 55 + p[..., 0] * 30), ell(p, (0, -.31, .012), (.072, .075, .075)), .03), (-.13, -.42, -.13), (.13, .11, .13), W, 0, res=.0115, tris=800)
def hero_fore(k):
    sculpt(k, lambda p: cap(p, (0, .01, 0), (0, -.20, 0), .070, .060) + .006 * np.sin(p[..., 1] * 70 + p[..., 2] * 25), (-.1, -.28, -.1), (.1, .10, .1), W, 0, res=.011, tris=420); sculpt(k, lambda p: np.maximum(cap(p, (0, -.07, 0), (0, -.235, 0), .071, .076), np.maximum(p[..., 1] + .085, -.232 - p[..., 1])), (-.11, -.25, -.11), (.11, -.07, .11), W, 3, res=.0105, tris=420)
    hand = lambda p: su(su(ell(p, (0, -.30, -.005), (.038, .060, .050)), cap(p, (.0, -.30, -.045), (.004, -.355, -.058), .017, .014), .02), su(cap(p, (.004, -.34, -.028), (-.012, -.395, -.040), .0185, .015), su(cap(p, (.004, -.345, 0), (-.012, -.405, -.012), .0185, .015), cap(p, (.004, -.34, .026), (-.012, -.395, .016), .0175, .014), .008), .008), .02)
    sculpt(k, hand, (-.08, -.44, -.1), (.08, -.22, .08), W, 7, res=.0075, tris=560)
def hero_thigh(k): sculpt(k, lambda p: su(cap(p, (0, .02, 0), (0, -.36, -.01), .105, .078) + .006 * np.sin(p[..., 1] * 48 + p[..., 0] * 22), ell(p, (0, -.37, -.02), (.076, .085, .085)), .03), (-.15, -.50, -.15), (.15, .16, .15), W, 5, res=.013, tris=560)
def hero_shin(k):
    sculpt(k, lambda p: su(cap(p, (0, .02, 0), (0, -.17, .01), .082, .080), np.hypot(np.hypot(p[..., 0], p[..., 2]) - .070, p[..., 1] + .10) - .030, .02) + .004 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 14) * np.exp(-((p[..., 1] + .1) / .04) ** 2), (-.13, -.22, -.13), (.13, .12, .13), W, 4, res=.0115, tris=500)
    sculpt(k, lambda p: np.maximum(su(su(cap(p, (0, -.11, .01), (0, -.36, .015), .079, .070), ell(p, (0, -.375, -.055), (.066, .068, .125)), .05), ell(p, (0, -.38, .03), (.062, .06, .07)), .03), -.432 - p[..., 1]), (-.12, -.45, -.22), (.12, -.08, .14), W, 3, res=.011, tris=700); sculpt(k, lambda p: np.maximum(ell(p, (0, -.42, -.035), (.078, .05, .160)), np.maximum(p[..., 1] + .405, -.445 - p[..., 1])), (-.1, -.46, -.22), (.1, -.39, .15), W, 7, res=.011, tris=240)
    for y in (-.20, -.29): sculpt(k, lambda p: np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2] - .012) - .079) - .007, np.abs(p[..., 1] - y) - .014), (-.1, y - .03, -.1), (.1, y + .03, .12), W, 7, res=.0095, tris=180)
PEOPLE = [('hero_body', hero_body, 1), ('hero_head', hero_head, 2), ('hero_arm', hero_arm, 3), ('hero_fore', hero_fore, 4), ('hero_thigh', hero_thigh, 5), ('hero_shin', hero_shin, 6)]
