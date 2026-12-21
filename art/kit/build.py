"""Small modelling kit on top of Blender. Everything is in metres, Z up, front faces -Y.
Each piece is cut, bevelled and knocked slightly out of true, the way a mason or carpenter would leave it."""
import bpy, bmesh, math, random, numpy as np, struct, json
from mathutils import Matrix, Vector, noise as mn
MAT = {n: i for i, n in enumerate('plaster ashlar rubble timber roof paving snow rock bronze cloth ice frieze glass slate wool pine'.split())}
SCALE = dict(plaster=4, ashlar=4.4, rubble=4, timber=2.2, roof=3.4, slate=3.4, paving=5, snow=5, rock=8, bronze=1.6, cloth=3, ice=7, frieze=4, glass=2.1, wool=1.4, pine=2.6)
pi = math.pi
class Kit:
    def __init__(s, name, seed=1, lod=0): s.name = name; s.r = random.Random(seed); s.lod = lod; s.P = []; s.N = []; s.UV = []; s.A = []; s.xf = Matrix(); s.stack = []; s.seed = seed
    def push(s, m): s.stack.append(s.xf.copy()); s.xf = s.xf @ m; return s
    def pop(s): s.xf = s.stack.pop(); return s
    def at(s, x=0, y=0, z=0, rz=0, rx=0, ry=0, sc=1): return s.push(Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Scale(sc, 4))
    def flush(s, bm, mat, uvs=None, flag=None, rnd=None, smooth=False, off=None, glow=0, box=None):
        bm.normal_update(); rnd = s.r.random() if rnd is None else rnd; sc = SCALE[mat]; off = off if off is not None else (s.r.random() * 9, s.r.random() * 9)
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update(); vn = {}
        for v in bm.verts:
            n = Vector()
            for f in v.link_faces: n += f.normal * (f.calc_area() + 1e-9)
            vn[v] = n.normalized() if n.length > 1e-9 else Vector((0, 0, 1))
        M = s.xf; NM = M.to_3x3().inverted().transposed(); mi = MAT[mat]; uvl = bm.loops.layers.uv.active
        for f in bm.faces:
            e = 1.0 if flag is not None and f[flag] else 0.0; n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]) + (.02 if i == 1 else 0))
            for l in f.loops:
                p = l.vert.co; q = M @ p; s.P.append(q[:]); s.N.append((NM @ (vn[l.vert] if smooth or e or True else n)).normalized()[:])
                if uvl is not None: u = l[uvl].uv; uv = (u[0], u[1])
                else:
                    uv = (p.y, p.z) if ax == 0 else (p.x, p.z) if ax == 1 else (p.x, p.y)
                    if box == 'x' : uv = (uv[1], uv[0]) if ax != 0 else uv   # grain along x
                    uv = (uv[0] / sc + off[0], uv[1] / sc + off[1])
                s.UV.append(uv); s.A.append((mi, e, rnd, glow))
        bm.free()
    def block(s, x, y, z, w, d, h, mat, bev=.035, jit=.012, taper=1.0, rnd=None, off=None, shear=0, seg=1, glow=0, cut=None, box=None):
        """centre x,y; base z"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if v.co.z > 0 else 1; v.co = Vector((v.co.x * w * t + shear * (v.co.z + .5), v.co.y * d * t, (v.co.z + .5) * h)); v.co += Vector((s.r.uniform(-jit, jit), s.r.uniform(-jit, jit), s.r.uniform(-jit, jit)))
        s._bev(bm, bev, seg, (w, d, h)); bmesh.ops.translate(bm, verts=bm.verts, vec=(x, y, z)); s.flush(bm, mat, flag=bm.faces.layers.int.get('e'), rnd=rnd, off=off, glow=glow, box=box or ('x' if mat == 'timber' and w > h and w > d else None))
    def _bev(s, bm, bev, seg, dims=None):
        fl = bm.faces.layers.int.new('e')
        if s.lod or bev <= 0: return
        b = min(bev, *(q * .3 for q in dims)) if dims else bev; keep = set(bm.faces); r = bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, affect='EDGES', profile=.6, clamp_overlap=True); fl = bm.faces.layers.int['e']
        for f in r['faces']: f[fl] = 1
    def prism(s, pts, y0, y1, mat, bev=.03, jit=.008, rnd=None, off=None, glow=0):
        """polygon in x,z (counter-clockwise seen from the front) pushed back from y0 to y1"""
        bm = bmesh.new(); a = [bm.verts.new((p[0] + s.r.uniform(-jit, jit), y0, p[1] + s.r.uniform(-jit, jit))) for p in pts]; b = [bm.verts.new((v.co.x, y1, v.co.z)) for v in a]; n = len(a); bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); xs = [p[0] for p in pts]; zs = [p[1] for p in pts]; s._bev(bm, bev, 1, (max(xs) - min(xs), abs(y1 - y0), max(zs) - min(zs))); s.flush(bm, mat, flag=bm.faces.layers.int.get('e'), rnd=rnd, off=off, glow=glow)
    def beam(s, x0, z0, x1, z1, w, d, y, mat='timber', bev=.03, bow=0):
        """timber from point to point on a wall; y is the wall face, d how far it stands out"""
        L = math.hypot(x1 - x0, z1 - z0); a = math.atan2(z1 - z0, x1 - x0); bm = bmesh.new(); n = 3 if bow and not s.lod else 1; rows = []
        for i in range(n + 1):
            t = i / n; ww = w * (1 + s.r.uniform(-.1, .1)); c = math.sin(t * pi) * bow; rows.append([bm.verts.new((t * L, yy, c + zz)) for yy, zz in ((-d, -ww / 2), (0, -ww / 2), (0, ww / 2), (-d, ww / 2))])
        for i in range(n):
            for k in range(4): bm.faces.new((rows[i][k], rows[i][(k + 1) % 4], rows[i + 1][(k + 1) % 4], rows[i + 1][k]))
        bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); s._bev(bm, bev, 1, (L, d, w)); s.at(x0, y, z0, ry=-a); s.flush(bm, mat, flag=bm.faces.layers.int.get('e'), box='x'); s.pop()
    def grid(s, fn, nu, nv, mat, uv=None, rnd=None, off=None, flip=False, double=False, glow=0, edge=None):
        """a surface from fn(u,v) -> xyz, uv in metres from uv(u,v)"""
        bm = bmesh.new(); L = bm.loops.layers.uv.new('u'); fl = bm.faces.layers.int.new('e'); sc = SCALE[mat]; off = off or (s.r.random() * 9, s.r.random() * 9); V = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; q = q[::-1] if flip else q
                try: f = bm.faces.new([V[a][b] for a, b in q])
                except ValueError: continue
                if not uv: f.normal_update(); fx = max(range(3), key=lambda t: abs(f.normal[t]))
                for l, (a, b) in zip(f.loops, q): c = V[a][b].co; w = uv(a / nu, b / nv) if uv else ((c.y, c.z), (c.x, c.z), (c.x, c.y))[fx]; l[L].uv = (w[0] / sc + off[0], w[1] / sc + off[1])
        if double:
            g = bmesh.ops.duplicate(bm, geom=bm.faces[:] + bm.verts[:] + bm.edges[:]); bmesh.ops.reverse_faces(bm, faces=[q for q in g['geom'] if isinstance(q, bmesh.types.BMFace)])
        s.flush(bm, mat, flag=fl, rnd=rnd, smooth=True, glow=glow)
    def panel(s, x0, x1, z0, z1, y, mat, step=.5, off=(0, 0), rnd=None, glow=0):
        if x1 - x0 < .01 or z1 - z0 < .01: return
        k = 1 if s.lod else 0; nu = max(1, round((x1 - x0) / (step if not k else 9))); nv = max(1, round((z1 - z0) / (step if not k else 9))); s.grid(lambda u, v: (x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v), nu, nv, mat, off=off, rnd=rnd, glow=glow)
    def lathe(s, prof, n, mat, x=0, y=0, z=0, ang=0, rnd=None, sq=False, twist=0):
        """profile [(radius, z)...]; sq makes it square in plan"""
        bm = bmesh.new(); L = bm.loops.layers.uv.new('u'); fl = bm.faces.layers.int.new('e'); sc = SCALE[mat]; o = (s.r.random() * 9, s.r.random() * 9); n = max(4, n // 2) if s.lod and not sq else n; V = []; run = 0; R = []
        for k, (r, h) in enumerate(prof):
            if k: run += math.hypot(r - prof[k - 1][0], h - prof[k - 1][1])
            R.append(run); V.append([bm.verts.new((x + math.cos(ang + twist * k + 2 * pi * i / n) * r, y + math.sin(ang + twist * k + 2 * pi * i / n) * r, z + h)) for i in range(n)])
        rm = max(p[0] for p in prof)
        for k in range(len(prof) - 1):
            for i in range(n):
                q = [(k, i), (k, (i + 1) % n), (k + 1, (i + 1) % n), (k + 1, i)]
                try: f = bm.faces.new([V[a][b] for a, b in q])
                except ValueError: continue
                for l, (a, b), c in zip(f.loops, q, (i, i + 1, i + 1, i)): l[L].uv = (c / n * 2 * pi * rm / sc + o[0], R[a] / sc + o[1])
        if prof[0][0] > .01: bm.faces.new(V[0][::-1])
        if prof[-1][0] > .01: bm.faces.new(V[-1])
        if sq: # crisp corners: split and bevel
            bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-5 or True])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6) if not sq else None
        s.flush(bm, mat, flag=fl, rnd=rnd, smooth=True)
    def arch(s, cx, z, r, w, y, d, mat='ashlar', n=9, key=1.35, pointed=0, bev=.03, start=0):
        """ring of cut stones round an opening of radius r, w deep, standing d proud of y"""
        n = n if not s.lod else max(5, n - 4); gap = .006
        def pt(a, rr): # a 0..pi
            if pointed: # two centres
                c = r * pointed; R = r + c; t = math.acos(min(1, c / R)); b = a / pi * 2
                if b <= 1: q = b * (pi / 2 + (pi / 2 - t) * 0 ) ; ang = b * (pi - t - 0) * 0 + b * (math.acos(c / R)); return (cx - c + math.cos(ang) * (R + rr - r), z + math.sin(ang) * (R + rr - r))
                ang = (2 - b) * math.acos(c / R); return (cx + c - math.cos(ang) * (R + rr - r), z + math.sin(ang) * (R + rr - r))
            return (cx + math.cos(a) * rr, z + math.sin(a) * rr)
        for i in range(n):
            a0 = pi * i / n + gap; a1 = pi * (i + 1) / n - gap; k = i == n // 2; ww = w * (key if k else 1 + s.r.uniform(-.07, .1)); p = [pt(a0, r), pt(a0, r + ww), pt((a0 + a1) / 2, r + ww * (1.03 if not k else 1.06)), pt(a1, r + ww), pt(a1, r), pt((a0 + a1) / 2, r)]
            s.prism(p[::-1] if False else p, y - d * (1.35 if k else 1) * s.r.uniform(.92, 1.06), y + .10, mat, bev=bev)
        return pt
    def wall_arch(s, x0, x1, z0, z1, cx, r, zs, y, mat, step=.5, off=(0, 0), pt=None):
        """wall with an arched opening cut out: springing at zs, open to z0"""
        s.panel(x0, cx - r, z0, z1, y, mat, step, off); s.panel(cx + r, x1, z0, z1, y, mat, step, off); n = 12 if not s.lod else 6; pt = pt or (lambda a, rr: (cx + math.cos(a) * rr, zs + math.sin(a) * rr))
        s.grid(lambda u, v: (lambda p: (p[0], y, p[1] + (z1 - p[1]) * v))(pt(pi * (1 - u), r)), n, 2, mat, off=off)
    def snowcap(s, x0, x1, y0, y1, z, h=.12):
        h *= .5  # blown sand on the ledges, thinner than the snow was
        if s.lod: s.block((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, h * .7, 'snow', bev=0, jit=0); return
        sd = s.r.random() * 99; n = max(3, int((x1 - x0) / .28)); f = lambda u: (max(0, 1 - (2 * u - 1) ** 6)) ** .5
        s.grid(lambda u, v: (x0 + (x1 - x0) * u + (0), y0 + (y1 - y0) * v - (.04 if v < .01 else 0), z + h * f(u) * f(v) * (.55 + .9 * mn.noise(Vector((x0 + u * (x1 - x0), sd, v))) ** 2 + .35 * mn.noise(Vector((u * 5, sd, v * 2)))) - (.03 if f(u) * f(v) < .05 else 0)), n, 4, 'snow', uv=lambda u, v: (x0 + (x1 - x0) * u, (y1 - y0) * v))
    def icicles(s, x0, x1, y, z, n, L=.5):
        return  # a desert now: nothing hangs from the eaves
        for i in range(n if not s.lod else 0): l = L * s.r.uniform(.25, 1) ** 1.3; s.lathe([(.045 * l / L + .02, .02), (.032 * l / L + .008, -l * .35), (.0, -l)], 5, 'ice', s.r.uniform(x0, x1), y + s.r.uniform(-.03, .03), z)
    def mesh(s, me_or_bm, mat, smooth=True, rnd=None, uvscale=None):
        s.flush(me_or_bm, mat, rnd=rnd, smooth=smooth)
    # --- finish
    def arrays(s): return np.array(s.P, np.float32).reshape(-1, 3), np.array(s.N, np.float32).reshape(-1, 3), np.array(s.UV, np.float32).reshape(-1, 2), np.array(s.A, np.float32).reshape(-1, 4)

def occlusion(P, N, reach=2.4, rays=64, ground=None, extra=None):
    """how much of the sky each point sees, by casting rays"""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    T = P.reshape(-1, 3, 3); T = np.concatenate([T] + ([extra] if extra is not None else []))
    if ground is not None: g = ground; a = 60; T = np.concatenate([T, np.array([[[-a, -a, g], [a, -a, g], [a, a, g]], [[-a, -a, g], [a, a, g], [-a, a, g]]], np.float32)])
    sc = rs.EmbreeScene(); TriangleMesh(sc, T.astype(np.float32)); K = np.round(np.concatenate([P * 200, N * 20], 1)).astype(np.int64); _, ix, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); p = P[ix]; n = N[ix]; r = np.random.default_rng(3); occ = np.zeros(len(p)); w = np.zeros(len(p))
    for k in range(rays):
        u = (k + .5) / rays; a = k * 2.39996; ct = math.sqrt(1 - u); st = math.sqrt(u); h = np.where(np.abs(n[:, 2:3]) < .9, np.array([[0, 0, 1.]]), np.array([[1., 0, 0]])); t = np.cross(h, n); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; b = np.cross(n, t); d = (t * math.cos(a) * st + b * math.sin(a) * st + n * ct).astype(np.float32); o = (p + n * .012 + d * .004).astype(np.float32); dist = np.full(len(p), reach, np.float32); hit = sc.run(o, d, dists=dist.copy(), query='DISTANCE'); hit = np.minimum(hit, reach); occ += np.where(hit < reach, (hit / reach) ** .7, 1); w += 1
    return (occ / w)[inv.ravel()]

def pack(P, N, UV, A, ao):
    """weld and quantise. 24 bytes a vertex: position f32x3 is kept exact enough as u16x3 in the module's box"""
    V = np.concatenate([np.round(P * 1000), np.round(N * 60), np.round(UV * 1024), A[:, :2] * 100, np.round(A[:, 2:3] * 250), A[:, 3:4] * 100, np.round(ao[:, None] * 40)], 1).astype(np.int64); _, ix, inv = np.unique(V, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv.reshape(-1, 3); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    P, N, UV, A, ao = P[ix], N[ix], UV[ix], A[ix], ao[ix]; P = P[:, [0, 2, 1]] * [1, 1, -1]; N = N[:, [0, 2, 1]] * [1, 1, -1]; return P.astype(np.float32), N, UV, A, ao, T
class Pack:
    """all modules in one file: flux.kit (binary) + table of contents"""
    def __init__(s): s.v = []; s.i = []; s.toc = {}; s.nv = 0; s.ni = 0
    def add(s, name, lods, **meta):
        e = []
        for P, N, UV, A, ao, T in lods:
            n = len(P); b = np.zeros(n, dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('uv', '<f2', 2), ('a', 'u1', 4)]); b['p'] = P; b['n'][:, :3] = np.round(np.clip(N, -1, 1) * 127); b['n'][:, 3] = np.round(A[:, 3] * 127); UV = UV - np.floor(UV.min(0)); b['uv'] = UV; b['a'][:, 0] = A[:, 0]; b['a'][:, 1] = np.round(np.clip(ao, 0, 1) * 255); b['a'][:, 2] = np.round(A[:, 1] * 255); b['a'][:, 3] = np.round(A[:, 2] * 255)
            s.v.append(b); s.i.append(T.astype('<u4').ravel()); e.append([s.nv, n, s.ni, T.size]); s.nv += n; s.ni += T.size
        P = lods[0][0]; s.toc[name] = dict(lod=e, min=[round(float(x), 3) for x in P.min(0)], max=[round(float(x), 3) for x in P.max(0)], **meta)
    def save(s, path):
        v = np.concatenate(s.v); i = np.concatenate(s.i); j = json.dumps(dict(nv=len(v), ni=len(i), mods=s.toc)).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sI', b'FLXK', len(j)) + j + v.tobytes() + i.tobytes()); print('kit', len(s.toc), 'modules', len(v), 'verts', len(i) // 3, 'tris', round((len(v) * 24 + len(i) * 4) / 1e6, 1), 'MB')
def finish(fn, name, seed=1, reach=2.4, ground=None, lods=(0, 1), rays=64, **kw):
    out = []
    for l in lods: k = Kit(name, seed, l); fn(k, **kw); P, N, UV, A = k.arrays(); ao = occlusion(P, N, reach, rays if l == 0 else 24, ground); out.append(pack(P, N, UV, A, ao))
    print(f'{name:22s}', ' '.join(f'{len(o[5]):6d}' for o in out), flush=True); return out
