"""The other side of the gorge, and the ice that holds it all."""
from parts import *
def H_(k, *a): return k.r.random()
def house(k, w=6.5, d=8, floors=3, H=6.5, mat='roof', timber=True, dorm=1, jet=.35):
    """a whole town house, seen from 30 m or more: big masses, real timbering, no fiddly bits"""
    if k.lod > 1: return houselite(k, w, d, floors, H, mat, timber, jet)
    g = 3.4; f = 2.8; k.block(0, 0, -7, w, d, 7 + g, 'ashlar' if k.r.random() < .5 else 'rubble', bev=.08, jit=.03); y = -d / 2; e = 0
    for i in range(3):
        x = -w / 2 + w * (i + .5) / 3
        if i == 1: k.block(x, y - .02, 0, 1.15, .14, 2.2, 'timber', bev=0); k.arch(x, 1.9, .62, .25, y, .10, n=5, bev=.0)
        else: k.panel(x - .45, x + .45, 1.0, 2.5, y - .03, 'glass', 9, glow=1); k.block(x, y - .08, .85, 1.3, .3, .15, 'ashlar', bev=0); k.block(x, y - .08, 2.5, 1.3, .25, .2, 'ashlar', bev=0)
    z = g
    for q in range(floors - 1):
        e += jet if timber else 0; W = w + 2 * e; D = d + 2 * e; k.block(0, 0, z, W, D, f, 'plaster', bev=.04, jit=.04)
        for side in range(4):
            L, dd = (W, D) if side % 2 == 0 else (D, W); k.at(0, 0, z, rz=side * pi / 2); yy = -dd / 2; n = max(2, round(L / 2.1))
            if timber:
                for zz, hh in ((-.02, .26), (.85, .15), (f - .2, .2)): k.block(0, yy - .04, zz, L + .12, .18, hh, 'timber', bev=0)
                for i in range(n + 1): k.block(-L / 2 + L * i / n, yy - .04, 0, .24, .18, f, 'timber', bev=0)
                for i in range(n):
                    if k.r.random() < .5: a = -L / 2 + L * i / n; k.beam(a + .1, .9 if i % 2 else f - .2, a + L / n - .1, f - .2 if i % 2 else .9, .17, .10, yy)
            else: k.block(0, yy - .05, -.02, L + .2, .25, .18, 'ashlar', bev=0)
            for i in range(n):
                if k.r.random() < .72: x = -L / 2 + L * (i + .5) / n; k.panel(x - .42, x + .42, 1.02, 2.3, yy - .05, 'glass', 9, glow=1); k.block(x, yy - .10, .92, 1.15, .25, .10, 'timber', bev=0); k.block(x, yy - .10, 2.3, 1.15, .22, .12, 'timber', bev=0)
            k.pop()
        z += f
    W = w + 2 * e; D = d + 2 * e; o = .55; h = W / 2
    for sy in (-1, 1): k.grid(lambda u, v: ((-h + W * u) * (1 - v), sy * D / 2, z + H * v), 2, 3, 'plaster', flip=sy > 0)
    if timber:
        for zz in (.04, H * .42): hh = h * (1 - zz / H); k.block(0, -D / 2 - .04, z + zz, hh * 2, .18, .2, 'timber', bev=0)
        for sx in (-1, 1): k.beam(sx * h * .8, z + .1, 0 + sx * .1, z + H * .86, .2, .1, -D / 2); k.beam(sx * h * .42, z, sx * h * .42, z + H * .42, .2, .1, -D / 2)
        k.panel(-.4, .4, z + 1.0, z + 2.3, -D / 2 - .06, 'glass', 9, glow=1)
    sag = .25 + k.r.random() * .25
    for sx in (-1, 1):
        rf = lambda u, v: (sx * (h + o) * (1 - v), (-D / 2 - .5 + (D + 1) * (u if sx > 0 else 1 - u)), z - o * H / h * .6 + (H + o * H / h * .6 + .12) * v - .55 * math.sin(pi * v) * (W / 8) - sag * math.sin(pi * u) * v); k.grid(rf, 6, 5, mat, uv=lambda u, v: (u * D, v * math.hypot(h, H)))
        for sy in (-1, 1): k.beam(sx * (h + o), z - o * H / h * .6, 0, z + H + .12, .3, .12, sy * (D / 2 + .5) if sy < 0 else D / 2 + .62) if not k.lod else None
        for q in range(dorm):
            if k.r.random() < .8:
                yy = (-D / 2 + D * (q + .7) / (dorm + .4)); zz = z + H * .22; xx = sx * h * .80; k.at(xx, yy, zz, rz=sx * pi / 2); k.block(0, .6, 0, 1.3, 1.6, 1.2, 'plaster', bev=0); k.panel(-.38, .38, .2, 1.1, -.22, 'glass', 9, glow=1)
                for t in (-1, 1): k.grid(lambda u, v: (t * .95 * (1 - v), -.45 + 2.6 * (u if t > 0 else 1 - u), 1.0 + 1.15 * v), 1, 1, mat, uv=lambda u, v: (u * 2.6, v * 1.5))
                k.prism([(-.65, 1.2), (.65, 1.2), (0, 2.0)], -.2, -.1, 'plaster', bev=0); k.pop()
    for q in range(1 + (k.r.random() < .6)): cx = (k.r.random() - .5) * w * .5; k.block(cx, (k.r.random() - .5) * D * .6, z + H * .35, .9, .9, H * .65 + 1.5, 'rubble', bev=.05, taper=.85); 
    if k.r.random() < .4: k.lathe([(.1, 0), (.18, .25), (.05, .5), (.12, .9), (0, 1.8)], 5, 'bronze', 0, -D / 2 - .3, z + H)
def houselite(k, w, d, floors, H, mat, timber, jet):
    z = 3.4; k.block(0, 0, -7, w, d, 10.4, 'ashlar', bev=0); e = 0
    for q in range(floors - 1): e += jet if timber else 0; k.block(0, 0, z, w + 2 * e, d + 2 * e, 2.8, 'plaster', bev=0); k.block(0, 0, z - .02, w + 2 * e + .2, d + 2 * e + .2, .25, 'timber', bev=0); z += 2.8
    W, D = w + 2 * e, d + 2 * e; h = W / 2
    for sy in (-1, 1): k.grid(lambda u, v: ((-h + W * u) * (1 - v), sy * D / 2, z + H * v), 1, 1, 'plaster', flip=sy > 0)
    for sx in (-1, 1): k.grid(lambda u, v: (sx * (h + .5) * (1 - v), (-D / 2 - .5 + (D + 1) * (u if sx > 0 else 1 - u)), z - .4 + (H + .5) * v - .3 * math.sin(pi * v)), 1, 2, mat, uv=lambda u, v: (u * D, v * math.hypot(h, H)))
    for q in range(floors):
        for s, L, dd in ((0, w, d), (2, w, d), (1, d, w)):
            for i in range(2):
                if k.r.random() < .75: k.at(0, 0, 0, rz=s * pi / 2); x = (i - .5) * L * .5; k.panel(x - .42, x + .42, 1.1 + q * 2.9, 2.4 + q * 2.9, -dd / 2 - (jet * q if timber else 0) - .06, 'glass', 9, glow=1); k.pop()
    k.block(w * .2, 0, z + H * .4, .9, .9, H * .6 + 1.4, 'rubble', bev=0)
def spire(k, r, z, H, n=8, mat='slate', crock=True, bands=True):
    prof = [(r * 1.18, -.25), (r * 1.10, 0), (r * .86, H * .08), (r * .62, H * .26), (r * .40, H * .48), (r * .20, H * .74), (.10, H)]; k.lathe([(a, z + b) for a, b in prof], n, mat, ang=pi / n)
    for i in range(n):
        a = 2 * pi * i / n + pi / n
        for (r0, z0), (r1, z1) in zip(prof[1:-1], prof[2:]):
            m = 3 if crock and not k.lod else 0; k.grid(lambda u, v: (math.cos(a + (u - .5) * .10 / max(.2, v * r1 + (1 - v) * r0)) * ((r0 + (r1 - r0) * v) + .07), math.sin(a + (u - .5) * .10 / max(.2, v * r1 + (1 - v) * r0)) * ((r0 + (r1 - r0) * v) + .07), z + z0 + (z1 - z0) * v), 1, 1, 'ashlar', flip=False, double=True) if not k.lod else None
            for q in range(m): t = (q + .5) / m; rr = r0 + (r1 - r0) * t; k.at(math.cos(a) * (rr + .12), math.sin(a) * (rr + .12), z + z0 + (z1 - z0) * t, rz=a); k.block(.08, 0, 0, .34, .16, .22, 'ashlar', bev=0, taper=.6, shear=.12); k.pop()
    k.lathe([(.16, z + H - .5), (.34, z + H), (.12, z + H + .35), (.26, z + H + .9), (.06, z + H + 1.5), (0, z + H + 3.2)], 6, 'bronze')
def lancet(k, x, z, r, h, y, d=.35, w=.24, glass=True, mull=True, bev=.0, n=7):
    pt = k.arch(x, z + h, r, w, y, .12, n=n, pointed=.8, bev=bev)
    for sx in (-1, 1): k.block(x + sx * (r + w / 2), y - .05, z, w, .2, h, 'ashlar', bev=bev)
    k.block(x, y - .10, z - .2, 2 * r + 2 * w + .2, .36, .22, 'ashlar', bev=bev); top = r * 1.9
    k.grid(lambda u, v: (lambda p: (p[0], y - .02, z + (p[1] - z) * v))(pt(pi * (1 - u), r)), 10, 1, 'glass', glow=1, uv=lambda u, v: (u * 2 * r, v * (h + top)))
    if mull: k.block(x, y - .06, z, .12, .12, h + top * .78, 'ashlar', bev=0)
    if r > .9:
        for sx in (-.5, .5): k.block(x + sx * r, y - .06, z, .10, .12, h + top * .35, 'ashlar', bev=0)
        k.block(x, y - .06, z + h * .5, 2 * r, .10, .12, 'ashlar', bev=0)
def pinnacle(k, x, y, z, w=1.0, h=5): k.at(x, y, z); k.block(0, 0, 0, w, w, h * .42, 'ashlar', bev=.05); k.block(0, 0, h * .42, w * 1.25, w * 1.25, .2, 'ashlar', bev=.04); [k.at(0, 0, 0, rz=i * pi / 2) and (k.prism([(-w * .5, h * .42), (w * .5, h * .42), (0, h * .62)], -w * .56, -w * .4, 'ashlar', bev=0), k.pop()) for i in range(4)]; k.lathe([(w * .5, h * .42 + .2), (w * .3, h * .65), (0, h)], 4, 'ashlar', ang=pi / 4); k.lathe([(0, h - .25), (.2, h - .05), (0, h + .3)], 5, 'bronze'); k.pop()
def cathedral(k):
    """Saint Ember's: one great western tower, a nave like an upturned ship, and the buttresses that hold it up"""
    NL, NW, NH = 46, 13, 21; bays = 7; AW, AH = 6.5, 10
    k.block(0, NL / 2, -14, NW + 2 * AW + 5, NL + 22, 14, 'rubble', bev=.3, taper=.97); k.block(0, NL / 2, -.2, NW + 2 * AW + 3, NL + 20, .9, 'ashlar', bev=.15)
    k.block(0, NL / 2, 0, NW, NL, NH, 'ashlar', bev=.08, jit=0); k.block(0, NL / 2, 0, NW + 2 * AW, NL - 3, AH, 'ashlar', bev=.08, jit=0); h = NW / 2
    for sx in (-1, 1):
        k.grid(lambda u, v: (sx * (h + .9) * (1 - v), (NL + 1) * (u if sx > 0 else 1 - u), NH - 1 + 13.5 * v - .9 * math.sin(pi * v) - .5 * math.sin(pi * u) * v), 14, 6, 'slate', uv=lambda u, v: (u * NL, v * 15)); k.grid(lambda u, v: (sx * (h + (AW + .7) * (1 - v)), 1 + (NL - 2) * (u if sx > 0 else 1 - u), AH - .4 + 5.0 * v - .4 * math.sin(pi * v)), 10, 3, 'slate', uv=lambda u, v: (u * NL, v * 8))
        for i in range(bays + 1):
            y = 2.2 + (NL - 4) * i / bays; x = sx * (h + AW); k.block(x + sx * .6, y, 0, 2.6, 1.5, AH + .5, 'ashlar', bev=.08, taper=.86); pinnacle(k, x + sx * .7, y, AH + .5, 1.35, 7.5); k.block(sx * (h + .3), y, AH, 1.0, 1.1, NH - AH, 'ashlar', bev=.06)
            # flying buttress: a half arch leaning on the nave
            m = 6
            for q in range(m):
                a, b = q / m, (q + 1) / m; X = lambda t: sx * (h + .7 + (AW - .5) * (1 - t)); Zt = lambda t: AH + 2.2 + 6.8 * t; Zb = lambda t: AH + .8 + 5.6 * math.sin(t * pi / 2) ; p = [(X(a), Zb(a)), (X(b), Zb(b)), (X(b), Zt(b)), (X(a), Zt(a))]; k.at(0, y, 0); k.prism(p if sx < 0 else p[::-1], -.4, .4, 'ashlar', bev=.04); k.pop()
            if i < bays: yy = y + (NL - 4) / bays / 2; k.at(sx * (h + AW), yy, 0, rz=sx * pi / 2); lancet(k, 0, 2.2, 1.15, 3.6, 0); k.pop(); k.at(sx * h, yy, 0, rz=sx * pi / 2); lancet(k, 0, AH + 5.1 - .2, 1.25, 2.9, 0); k.pop(); k.block(sx * (h + .25), yy, NH - .9, .6, (NL - 4) / bays, .5, 'frieze', bev=.0)
        for i in range(24): k.block(sx * (h + .95), 1 + i * (NL - 2) / 24, NH - .4, .25, .8, .9, 'ashlar', bev=0)
    k.lathe([(1.0, NH + 7), (1.0, NH + 13), (.9, NH + 13.5)], 8, 'ashlar', 0, NL * .62); k.at(0, NL * .62, 0); spire(k, 1.15, NH + 13, 15, 8); k.pop()
    for i in range(18): k.block(0, 1 + i * NL / 18, NH + 12.3, .12, .5, .9, 'bronze', bev=0, taper=.3)
    # the apse
    k.lathe([(h + 2.6, -.1), (h + 2.6, AH - 1), (h + 2.2, AH), (h * .95, AH + 3.4), (h * .95, NH), (h + .5, NH), (h * .55, NH + 8), (0, NH + 12.4)], 12, 'ashlar', 0, NL + .5)
    # --- the western tower
    T = 11; k.at(0, -T / 2 + 1, 0); z = 0
    for fl, (w, hh) in enumerate(((T, 17), (T * .93, 14), (T * .84, 15))):
        k.block(0, 0, z, w, w, hh, 'ashlar', bev=.12, jit=0); k.block(0, 0, z + hh - .9, w + 1.0, w + 1.0, .45, 'ashlar', bev=.08); k.block(0, 0, z + hh - .45, w + 1.5, w + 1.5, .45, 'ashlar', bev=.10)
        for s in range(4):
            k.at(0, 0, z, rz=s * pi / 2); yy = -w / 2; k.grid(lambda u, v: (-w / 2 + w * u, yy - .06, hh - 2.5 + 1.4 * v), 1, 1, 'frieze', uv=lambda u, v: (u * w * .7, .03 + .94 * v), off=(0, .25 * fl))
            for sx in (-1, 1):
                for j in range(3): k.block(sx * (w / 2 - .45), yy - .55 + j * .18, hh * j / 3 - .0, 1.5, 1.5, hh / 3, 'ashlar', bev=.07, taper=.93)
                if s % 2 == 0: pass
            if fl == 0 and s == 0: # great door
                for q in range(4): k.arch(0, 4.6, 2.2 + q * .42, .42, yy - .5 + (-q) * .22, .25, n=13, pointed=.45, bev=.05)
                k.block(0, yy - .3, 0, 4.4, .3, 6.5, 'timber', bev=0); k.prism([(-4.4, 6.2), (4.4, 6.2), (0, 14.2)], yy - .8, yy, 'ashlar', bev=.08); k.arch(0, 8.7, 1.1, .4, yy - .8, .25, n=12, bev=.04); k.arch(0, 8.7, 1.1, .4, yy - .8, .25, n=12, bev=.04); k.lathe([(1.1, 0), (0, .02)], 16, 'glass', 0, 0, 0) if False else None; k.grid(lambda u, v: (math.cos(u * 2 * pi) * 1.15 * v, yy - .86, 8.7 + math.sin(u * 2 * pi) * 1.15 * v), 16, 1, 'glass', glow=1, flip=True)
                for sx in (-1, 1): k.at(sx * 3.6, yy - 1.0, .9, sc=1.35); saint(k); k.pop()
            elif fl == 1:
                R = 3.0; cz = 6.6
                if s == 0:
                    for rr, ww in ((R, .55), (R * .48, .26)): [k.arch(0, cz, sg * rr, sg * ww, yy - .0, .32, n=16, bev=.04, key=1) for sg in (1, -1)]
                    k.grid(lambda u, v: (math.cos(u * 2 * pi) * R * v, yy - .05, cz + math.sin(u * 2 * pi) * R * v), 24, 1, 'glass', glow=1, flip=True)
                    for q in range(12): a = q * pi / 6; k.beam(math.cos(a) * R * .5, cz + math.sin(a) * R * .5, math.cos(a) * R, cz + math.sin(a) * R, .17, .22, yy, 'ashlar', bev=0); k.arch(math.cos(a + pi / 12) * R * .80, cz + math.sin(a + pi / 12) * R * .8, .34, .10, yy, .18, n=6, bev=0)
                else: [lancet(k, x, 2.6, .95, 5.4, yy) for x in (-2, 2)]
            else: [lancet(k, x, 2.0, 1.0, 6.8, yy, n=9) for x in (-1.9, 1.9)]
            k.pop()
        z += hh
    w = T * .84
    for s in range(4):
        k.at(0, 0, z, rz=s * pi / 2); pinnacle(k, -w / 2 - .1, -w / 2 - .1, 0, 1.9, 11)
        for i in range(7): k.block(-w / 2 + w * (i + .5) / 7, -w / 2 - .35, 0, .5, .35, 1.4, 'ashlar', bev=0)
        k.block(0, -w / 2 - .35, 1.3, w, .5, .25, 'ashlar', bev=0); k.prism([(-2.1, 0), (2.1, 0), (0, 6.5)], -w / 2 + .2, -w / 2 + .9, 'ashlar', bev=.06); lancet(k, 0, .8, .6, 1.6, -w / 2 + .18); k.pop()
    spire(k, w * .46, z, 40, 8); k.pop()
def tower(k, r=3.2, h=20, cone=11, mat='slate', square=False):
    if square:
        k.block(0, 0, -10, 2 * r, 2 * r, h + 10, 'ashlar', bev=.1, taper=.93); w = 2 * r
        for s in range(4):
            k.at(0, 0, 0, rz=s * pi / 2); lancet(k, 0, h - 5.5, .7, 2.2, -r * .955); k.panel(-.4, .4, h * .35, h * .35 + 1.8, -r * .985, 'glass', 9, glow=1)
            for i in range(5): k.block(-r + w * (i + .5) / 5, -r - .28, h - .6, .5, .8, .8, 'ashlar', bev=0)
            for sx in (-1, 1): k.grid(lambda u, v: ((-r - .9 + (w + 1.8) * u) * (1 - v), -(r + .9) * (1 - v), h + 1.5 + cone * v - 1.0 * math.sin(pi * v)), 3, 5, mat, uv=lambda u, v: (u * w, v * cone)) if sx < 0 else None
            k.pop()
        k.block(0, 0, h, w + 1.3, w + 1.3, 1.6, 'ashlar' if k.r.random() < .5 else 'plaster', bev=.08)
    else:
        k.lathe([(r * 1.2, -10), (r * 1.12, 0), (r, h * .3), (r * .95, h - 1.2), (r * 1.2, h), (r * 1.22, h + 2.4)], 14, 'ashlar' if k.r.random() < .6 else 'rubble'); k.lathe([(r * 1.45, h + 2.1), (r * 1.2, h + 2.8), (r * .78, h + 2.4 + cone * .36), (r * .36, h + 2.4 + cone * .72), (.05, h + 2.4 + cone)], 14, mat)
        for i in range(5): a = i * 2 * pi / 5; k.at(0, 0, 0, rz=a); k.panel(-.35, .35, h + .5, h + 1.9, -r * 1.23, 'glass', 9, glow=1); k.panel(-.3, .3, h * .5, h * .5 + 1.6, -r * 1.0, 'glass', 9, glow=1) if i % 2 else None; k.pop()
        for i in range(14): a = i * 2 * pi / 14; k.at(0, 0, 0, rz=a); k.block(0, -r * 1.12, h - 1.2, .4, .7, 1.1, 'ashlar', bev=0); k.pop()
    k.lathe([(.1, 0), (.3, .3), (.08, .7), (.2, 1.1), (0, 2.6)], 6, 'bronze', 0, 0, h + (1.5 if square else 2.4) + cone)
def terrace(k, w=12, h=11, top=True):
    """a length of retaining wall: three deep arches, a parapet, the street above"""
    n = 2 if w > 6 else 1; s = w / n; r = min(2.05, s * .36); zs = h - 4.4
    for i in range(n):
        cx = -w / 2 + s * (i + .5); pt = k.arch(cx, zs, r, .62, 0, .22, n=11, bev=.05); k.wall_arch(cx - s / 2, cx + s / 2, -14, h, cx, r, zs, 0, 'ashlar', step=3); k.grid(lambda u, v: (lambda p: (p[0], 2.6 * v, p[1]))(pt(pi * (1 - u), r)), 10, 1, 'rubble', flip=True, uv=lambda u, v: (u * 6, v * 2.6)); k.panel(cx - r, cx + r, -14, zs + r, 2.6, 'rubble', 4)
        for sx in (-1, 1): k.grid(lambda u, v: (cx + sx * r, 2.6 * (u if sx < 0 else 1 - u), -14 + (zs + 14) * v), 1, 3, 'rubble')
        for j in range(4): k.block(cx - s / 2, -.55 + j * .1, -14 + j * (h + 13) / 4, 1.7 - j * .1, 1.6 - j * .1, (h + 13) / 4, 'ashlar', bev=.08)
        if k.r.random() < .6: k.panel(cx - .8, cx + .8, 1.2, 4, 2.5, 'glass', 9, glow=1)
    k.block(0, -.2, h - .5, w, 1.0, .5, 'ashlar', bev=.08); k.block(0, -.35, h, w, .5, 1.15, 'ashlar', bev=.07); k.block(0, -.35, h + 1.15, w, .8, .22, 'ashlar', bev=.06); k.snowcap(-w / 2, w / 2, -.75, .05, h + 1.37, .28); k.grid(lambda u, v: (-w / 2 + w * u, 9 * v, h + .02), 3, 2, 'snow') if top else None
def viaduct(k, span=14, h=46, th=6.5):
    r = span / 2 - 1.5; zs = h - r - 3.2
    for sy, fl in ((-th / 2, False), (th / 2, True)):
        k.push(Matrix.Rotation(pi, 4, 'Z') if fl else Matrix()); pt = k.arch(0, zs, r, .9, -th / 2, .25, n=15, bev=.07); k.wall_arch(-span / 2, span / 2, zs, h, 0, r, zs, -th / 2, 'ashlar', step=2.5, off=(0, 0)); k.arch(0, h - 2.2, .0 + .55, .22, -th / 2, .12, n=8, bev=0) if False else None; k.block(0, -th / 2 - .25, h - .55, span, .9, .55, 'ashlar', bev=.08); k.block(0, -th / 2 - .30, h, span, .45, 1.1, 'ashlar', bev=.06); k.block(0, -th / 2 - .30, h + 1.1, span, .75, .2, 'ashlar', bev=.05); k.snowcap(-span / 2, span / 2, -th / 2 - .66, -th / 2 + .08, h + 1.3, .25); k.pop()
    k.grid(lambda u, v: (lambda p: (p[0], -th / 2 + th * v, p[1]))((math.cos(pi * (1 - u)) * r, zs + math.sin(pi * (1 - u)) * r)), 14, 1, 'ashlar', flip=True, uv=lambda u, v: (u * pi * r, v * th))
    for i in range(6): t = 1 - i * .045; k.block(-span / 2, 0, i * zs / 6 - .1, 3.0 * (1.32 - i * .055), th * (1.30 - i * .045), zs / 6 + .12, 'ashlar', bev=.10)
    k.block(-span / 2, 0, zs - .6, 3.7, th + .9, .7, 'ashlar', bev=.1); k.grid(lambda u, v: (-span / 2 + span * u, -th / 2 + th * v, h + .03), 4, 2, 'snow')
def rockface(k, w=30, h=34, seed=0, mat='rock', amp=4.5, nu=26, nv=28):
    sd = seed * 13.7; nz = lambda x, z, f: mn.noise(Vector((x * f + sd, z * f * .62, sd)))
    def f(u, v):
        x = -w / 2 + w * u; z = h * v; c = mn.cell(Vector((x * .16 + sd + nz(x, z, .1) * 1.5, z * .09, sd))); d = amp * (.55 * nz(x, z, .07) + .8 * (c - .5)) + .9 * nz(x, z, .35); d += .28 * h * .25 * v ** 1.2; ev = min(1, min(u, 1 - u) * 7); return (x + nz(z, x, .2) * .6, (-d) * ev + h * .12 * v + (1 - ev) * 2.5, z)
    k.grid(f, nu, nv, mat, uv=lambda u, v: (w * u, h * v)); 
def icewall(k, seed=0, w=4.6, h=34, amp=.9):
    """a hanging wall of old ice: vertical flutes, ledges and drips"""
    sd = seed * 7.3
    def f(u, v):
        x = -w / 2 + w * u; z = h * v; fl = abs(mn.noise(Vector((x * .95 + sd, z * .05, sd)))) * 1.5 + abs(mn.noise(Vector((x * 2.6 + sd, z * .10, sd + 4)))) * .45; st = mn.noise(Vector((sd, z * .22, x * .18))) * .5; lean = -2.0 * max(0, v - .25) ** 1.5 * 1.4; return (x, -.25 - fl * amp + st * amp * .7 + lean, z - .4)
    k.grid(f, 14 if not k.lod else 5, 34 if not k.lod else 10, 'ice', uv=lambda u, v: (w * u, h * v)); k.icicles(-w / 2, w / 2, -1.0, 3.6, 9, 1.5); k.icicles(-w / 2, w / 2, -1.3, 7.5, 9, 2.4)
def icicle(k, L=14, R=2.2, seed=0): # a great hanging one
    sd = seed * 3.1; k.grid(lambda u, v: (lambda a, r: (math.cos(a) * r, math.sin(a) * r, -L * v))(u * 2 * pi, R * (1 - v) ** 1.25 * (1 + .30 * mn.noise(Vector((math.cos(u * 2 * pi) * 1.6 + sd, math.sin(u * 2 * pi) * 1.6, v * 3)))) * (1 + .12 * math.sin(v * 24 + sd) * (1 - v))), 12, 14, 'ice', uv=lambda u, v: (u * 2 * pi * R, -v * L), flip=True)
def drift(k, seed=0): # snow blown up against a wall
    sd = seed * 5.5; k.grid(lambda u, v: (-2.05 + 4.1 * u, -(1.0 + .9 * mn.noise(Vector((u * 2.1 + sd, 3, 1)))) * (1 - v) + .12, -.04 + .55 * v ** 2.1 * (.5 + .8 * (mn.noise(Vector((u * 1.6 + sd, 0, 0))) * (1 - abs(2 * u - 1) ** 4) + .35))), 12, 6, 'snow', uv=lambda u, v: (u * 4 + sd, v * 1.6))
def rubbleheap(k): # fallen blocks
    for i in range(16): a = k.r.random() * 6.28; q = k.r.random() ** .7 * 1.5; s = .25 + k.r.random() * .55 * (1.6 - q); k.at(math.cos(a) * q, math.sin(a) * q, -.08, rz=k.r.random() * 3, rx=(k.r.random() - .5) * .9, ry=(k.r.random() - .5) * .7); k.block(0, 0, 0, s * 1.3, s, s * .8, k.r.choice(['ashlar', 'ashlar', 'rubble']), bev=.04, jit=.04); k.pop()
    k.snowcap(-1.3, 1.3, -1.2, 1.2, .0, .5)
def person(k, seed=0): # seen from far off, a cloaked stroke
    k.lathe([(.30, 0), (.27, .5), (.20, 1.1), (.22, 1.38), (.10, 1.52), (.13, 1.62), (.11, 1.76), (0, 1.84)], 7, 'wool')
def snowroof(k): # fills the gap between two facing roofs
    k.grid(lambda u, v: (-2 + 4 * u, -2 + 4 * v, .9 * math.sin(pi * u) ** .5 * math.sin(pi * v) ** .5 + .15 * mn.noise(Vector((u * 4, v * 4, 1)))), 10, 10, 'snow')

def vault(k, seed=5):
    """the roof of the world: old ice, hung with flutes, broken where the daylight comes in"""
    R = 400; nz = lambda x, y, z, f: mn.noise(Vector((x * f + seed, y * f, z * f)))
    def f(u, v):
        a = u * 2 * pi; e = v * pi / 2; c = math.cos(e) ** .75; x = math.cos(a) * c; y = math.sin(a) * c; z = math.sin(e) ** 1.15; r = 1 + .10 * nz(x, y, z, 2.2) + .07 * abs(nz(x, y, z, 5)) + .025 * nz(x, y, z, 14); return (x * R * 1.08 * r, y * R * r, z * 205 * (1 + .22 * nz(x, y, z, 2.6) + .16 * abs(nz(x, y, z, 6.5))) - 4)
    k.grid(f, 96 if not k.lod else 48, 40 if not k.lod else 20, 'ice', uv=lambda u, v: (u * 2 * pi * R * .22, v * 300 * .22), flip=True)
def bed(k): # the gorge floor: a frozen river between drifts
    def f(u, v): x = -420 + 840 * u; y = -420 + 840 * v; rv = abs(y - 6 + 46 * math.sin(x * .011) + 14 * math.sin(x * .03)); b = min(1, max(0, (rv - 15) / 46)); return (x, y, b * b * (3 - 2 * b) * 15 + b * 12 * mn.noise(Vector((x * .03, y * .03, 2))))
    k.grid(f, 70, 70, 'snow', uv=lambda u, v: (u * 190, v * 190))
def river(k): k.grid(lambda u, v: (-420 + 840 * u, -420 + 840 * v, 2.2), 8, 8, 'ice', uv=lambda u, v: (u * 220, v * 220))
def icecol(k, seed=1, H=32, w=2.35):
    """a pillar of wind-cut sandstone where the dune meets the town: fluted, broad at the foot, broken into shelves"""
    sd = seed * 11.3; nu, nv = (40, 34) if not k.lod else (14, 10)
    def f(u, v):
        a = u * 2 * pi; z = H * v ** 1.25; ca, sa = math.cos(a), math.sin(a); sq = 1 / max(abs(ca), abs(sa)) ** .72; nx, ny = ca * 1.7 + sd, sa * 1.7; fl = abs(mn.noise(Vector((nx * 1.5, ny * 1.5, z * .05)))) * 1.1; big = mn.noise(Vector((nx * .7, ny * .7, z * .16 + sd))); step = mn.cell(Vector((nx * .8, ny * .8, math.floor(z * .23 + big * 1.2)))) - .5
        r = w * sq * (1.0 + .34 * math.exp(-z * .55) - .34 * fl + .22 * big + .16 * step + .10 * max(0, z - 12) / 12); return (ca * r, sa * r, z - .3)
    k.grid(f, nu, nv, 'rock', uv=lambda u, v: (u * 15, H * v ** 1.25))  # wind-cut sandstone now, not ice
    for i in range(0): a = k.r.random() * 6.28; z = k.r.choice([3.4, 5.2, 7.6, 10]) + k.r.random(); r = w * 1.02; l = k.r.uniform(.5, 1.9); k.lathe([(.10 * l, .3), (.07 * l, -l * .35), (0, -l)], 6, 'ice', math.cos(a) * r, math.sin(a) * r, z)
def shards(k): # ice that has come down
    for i in range(13): a = k.r.random() * 6.28; q = k.r.random() ** .6 * 1.5; s = k.r.uniform(.25, .75) * (1.5 - q * .45); k.at(math.cos(a) * q, math.sin(a) * q, -.1, rz=k.r.random() * 6, rx=k.r.uniform(-.6, .6), ry=k.r.uniform(-.6, .6)); k.lathe([(.30 * s, 0), (.42 * s, .5 * s), (.26 * s, 1.3 * s), (0, 1.75 * s)], 5, 'ice'); k.pop()
    k.snowcap(-1.4, 1.4, -1.3, 1.3, -.02, .32)

def stair4(k): # one cell of stairs climbing 1 m towards the back; the game stretches it to fit
    n = 10
    for i in range(n): k.block(0, -2 + .4 * i + .2, -.9, 4.0, .44, .9 + (i + 1) / n, 'ashlar', bev=.03, jit=.006)
def glacier(k, L=90, W=42, H=26, seed=1):
    """the dune that came down the side valley and did not stop at the town (it was a glacier once, in the cold version)"""
    sd = seed * 4.7; nz = lambda a, b, c: mn.noise(Vector((a + sd, b, c)))
    def f(u, v):
        x = -L / 2 + L * u; a = pi * v; t = max(0, 1 - u ** 7) ** .5; w = W / 2 * (.7 + .3 * (1 - u)) * max(0.02, 1 - u ** 10) ** .3 * (1 + .10 * nz(x * .04, v * 3, 1)); h = H * t * (1 + .16 * nz(x * .03, v * 4, 2) + .06 * nz(x * .2, v * 9, 3))
        sa = max(0.0, math.sin(a)); crev = -1.2 * math.sin(x * .09 + 2 * nz(x * .03, v * 2, 4)) * sa ** 3 * t; flute = .5 * nz(x * .015, a * 2, 5) * sa  # dune ridges, not crevasses
        return (x, math.cos(a) * (w + flute), sa ** .75 * h - crev - 3)
    k.grid(f, 90 if not k.lod else 36, 28 if not k.lod else 12, 'snow', uv=lambda u, v: (u * L, v * W * 1.4), flip=True)
def span(k, L=14, h=8.6, th=6.6):
    viaduct(k, span=L, h=h, th=th)
def bridgepier(k, th=6.6):
    k.block(0, 0, -7, 3.4, th + 1.2, 7.6, 'ashlar', bev=.1, taper=.95)
    for sy in (-1, 1): k.lathe([(1.75, -7), (1.65, .35), (.15, 1.7)], 3, 'ashlar', 0, sy * (th / 2 + .6), 0, ang=(pi / 2 if sy > 0 else -pi / 2))

def pine(k, seed=0, H=15):
    """a fir loaded with snow, its tiers hanging"""
    r = random.Random(seed); k.lathe([(.36, -.6), (.26, H * .45), (.07, H)], 6 if k.lod < 2 else 4, 'timber')
    tiers = (11, 7, 4)[k.lod]; nu = (16, 9, 6)[k.lod]
    for i in range(tiers):
        t = i / tiers; z0 = H * (.16 + .80 * t); R = 3.3 * (1 - t) ** .95 + .35; dr = (1.5 * (1 - t) + .5); ph = r.random() * 6; jag = r.uniform(.12, .22)
        k.grid(lambda u, v: (lambda a, q: (math.cos(a) * q, math.sin(a) * q, z0 - dr * v ** 1.5 + .25 * (1 - v)))(u * 2 * pi, R * v * (1 + jag * math.sin(u * 2 * pi * 7 + ph) + .08 * math.sin(u * 2 * pi * 3 + ph))), nu, 2, 'pine', uv=lambda u, v: (u * R * 2.4, v * 1.3 + i * .4), double=True)
