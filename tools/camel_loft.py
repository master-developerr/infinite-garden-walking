"""Dromedary clay base from anatomical cross-section rings.

Every region (trunk, neck, head, each limb, tail) is a loft of closed rings. The
rings are set by measured landmarks (metres, camel facing +X, Y up, Z across) and
each ring is a super-ellipse with its own depth, width and flatness, so the cannon
bone, carpus, fetlock, ribcage, hump and skull all get their own section instead of
a blended ball. The lofts are unioned, remeshed into one skin and relaxed.

  python camel_loft.py build   -> tools/_clay/loft.blend (+ loft.obj)
  python camel_loft.py render VIEW[,VIEW] -> renders grey clay (env OUT, W, H, S)
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("OUT", os.path.join(HERE, "_clay"))
BLEND = os.path.join(HERE, "_clay", "loft.blend")
os.makedirs(os.path.dirname(BLEND), exist_ok=True)


def cr(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3)


def spline(vals, sub):
    """Catmull-Rom through a list of floats or Vectors, `sub` samples per span."""
    out = []
    n = len(vals)
    for i in range(n - 1):
        a, b = vals[max(i - 1, 0)], vals[i]
        c, d = vals[i + 1], vals[min(i + 2, n - 1)]
        for k in range(sub):
            t = k / sub
            out.append(cr(a, b, c, d, t))
    out.append(vals[-1])
    return out


def sup(th, n):
    c, s = math.cos(th), math.sin(th)
    e = 2.0 / n
    return math.copysign(abs(c) ** e, c), math.copysign(abs(s) ** e, s)


def tube(name, rings, seg=36):
    """rings: list of lists of Vectors (same length). Closed tube with end fans."""
    me = bpy.data.meshes.new(name)
    verts, faces = [], []
    for r in rings:
        verts += [tuple(v) for v in r]
    n = len(rings[0])
    for i in range(len(rings) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    c0 = sum((Vector(v) for v in rings[0]), Vector()) / n
    c1 = sum((Vector(v) for v in rings[-1]), Vector()) / n
    verts += [tuple(c0), tuple(c1)]
    i0, i1 = len(verts) - 2, len(verts) - 1
    last = (len(rings) - 1) * n
    for j in range(n):
        faces.append((i0, (j + 1) % n, j))
        faces.append((i1, last + j, last + (j + 1) % n))
    me.from_pydata(verts, [], faces)
    me.update()
    me.validate()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return ob


# --------------------------------------------------------------------------- trunk
TRUNK = [  # x, top, bottom, half width, top exponent
    (-1.09, 1.42, 1.36, 0.07, 2.0),
    (-1.05, 1.47, 1.33, 0.12, 2.1),
    (-1.02, 1.50, 1.30, 0.17, 2.2),
    (-0.92, 1.56, 1.31, 0.23, 2.3),
    (-0.82, 1.66, 1.30, 0.26, 2.3),
    (-0.72, 1.75, 1.27, 0.27, 2.4),
    (-0.52, 1.81, 1.19, 0.285, 2.5),
    (-0.30, 1.84, 1.12, 0.30, 2.5),
    (-0.08, 1.83, 1.05, 0.32, 2.4),
    (0.15, 1.83, 1.03, 0.33, 2.4),
    (0.38, 1.83, 0.99, 0.325, 2.3),
    (0.58, 1.72, 0.97, 0.29, 2.2),
    (0.76, 1.59, 1.07, 0.23, 2.1),
    (0.86, 1.56, 1.10, 0.165, 2.0),
    (0.95, 1.49, 1.13, 0.135, 2.0),
    (1.03, 1.42, 1.16, 0.11, 2.0),
    (1.09, 1.36, 1.20, 0.06, 2.0),
]


def trunk(seg=64):
    xs = spline([t[0] for t in TRUNK], 8)
    cols = [spline([t[k] for t in TRUNK], 8) for k in range(1, 5)]
    rings = []
    for i, x in enumerate(xs):
        top, bot, hw, ne = cols[0][i], cols[1][i], cols[2][i], cols[3][i]
        # hump: adds height on the centre line only, rounded and narrow
        hump = 0.27 * math.exp(-(((x + 0.14) / 0.27) ** 2))
        top += hump
        cy, hy = 0.5 * (top + bot), 0.5 * (top - bot)
        ring = []
        for j in range(seg):
            th = 2 * math.pi * j / seg
            cz, sy = sup(th, ne if math.sin(th) > 0 else 2.0)
            w = hw * (1.0 - 0.38 * (hump / 0.27) * max(sy, 0.0))  # hump is narrower than the ribs
            ring.append(Vector((x, cy + hy * sy, w * cz)))
        rings.append(ring)
    return tube("trunk", rings)


# --------------------------------------------------------------------------- limbs
def limb(name, pts, zc, seg=28, taper_end=True):
    """pts: (x, y, depth(x-ish), width(z-ish), exponent). Rings follow the path."""
    P = spline([Vector((p[0], p[1], 0)) for p in pts], 5)
    D = spline([p[2] for p in pts], 5)
    W = spline([p[3] for p in pts], 5)
    E = spline([p[4] for p in pts], 5)
    rings = []
    for i, p in enumerate(P):
        a, b = P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]
        t = (b - a).normalized()
        nrm = Vector((-t.y, t.x, 0))  # in-plane normal (front/back), z stays lateral
        ring = []
        for j in range(seg):
            th = 2 * math.pi * j / seg
            c, s = sup(th, E[i])
            q = p + nrm * (D[i] * c)
            ring.append(Vector((q.x, q.y, zc + W[i] * s)))
        rings.append(ring)
    return tube(name, rings)


# x, y, ap depth, lateral width, exponent
FORE = [
    (0.56, 1.46, 0.16, 0.11, 2.0),   # inside shoulder mass
    (0.50, 1.34, 0.19, 0.12, 2.0),   # upper arm, muscular
    (0.45, 1.14, 0.14, 0.098, 2.1),  # elbow
    (0.47, 0.92, 0.102, 0.078, 2.2),  # forearm
    (0.50, 0.70, 0.072, 0.062, 2.3),  # lower forearm
    (0.51, 0.58, 0.086, 0.078, 2.0),  # carpus (knee) with callus
    (0.52, 0.50, 0.056, 0.054, 2.6),  # cannon top
    (0.54, 0.30, 0.050, 0.046, 2.6),  # cannon, tendon behind bone
    (0.56, 0.16, 0.062, 0.056, 2.2),  # fetlock
    (0.60, 0.09, 0.050, 0.048, 2.3),  # pastern
    (0.66, 0.035, 0.08, 0.08, 2.0),   # foot
]
HIND = [
    (-0.58, 1.44, 0.17, 0.11, 2.0),  # inside rump
    (-0.48, 1.28, 0.30, 0.17, 2.0),  # thigh
    (-0.42, 1.06, 0.18, 0.13, 2.1),  # stifle
    (-0.55, 0.86, 0.165, 0.11, 2.2),  # gaskin
    (-0.70, 0.66, 0.105, 0.080, 2.2),  # lower gaskin toward hock
    (-0.75, 0.60, 0.100, 0.080, 2.0),  # hock (point)
    (-0.72, 0.44, 0.056, 0.054, 2.6),  # cannon
    (-0.71, 0.26, 0.050, 0.046, 2.6),
    (-0.69, 0.15, 0.062, 0.056, 2.2),  # fetlock
    (-0.66, 0.09, 0.050, 0.048, 2.3),
    (-0.62, 0.035, 0.08, 0.08, 2.0),
]


def foot_pad(x, sign, z):
    """Two-toed foot: flat pad with two rounded toes."""
    me = bpy.data.meshes.new("foot")
    bm = bmesh.new()
    for tz in (-0.034, 0.034):
        r = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=1.0)
        for v in r["verts"]:
            v.co = Vector((x + 0.03 + v.co.x * 0.12, v.co.z * 0.040 + 0.038, z + tz + v.co.y * 0.060))
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("foot", me)
    bpy.context.collection.objects.link(ob)
    return ob


def blob(name, c, r, rot_z=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=c, segments=32, ring_count=20)
    o = bpy.context.active_object
    o.scale = r
    o.rotation_euler = (0, 0, math.radians(rot_z))
    o.name = name
    return o


def muscles():
    out = []
    for sg in (1, -1):
        out.append(blob("haunch", (-0.62, 1.42, sg * 0.17), (0.17, 0.26, 0.06), -8))   # gluteal mass, low and broad
        out.append(blob("brisket", (0.55, 1.10, sg * 0.09), (0.15, 0.08, 0.09), 0))
        out.append(blob("stifle", (-0.38, 1.10, sg * 0.20), (0.09, 0.10, 0.06), 0))
        out.append(blob("forearm", (0.475, 0.86, sg * 0.20), (0.05, 0.15, 0.05), 0))     # extensor mass
        out.append(blob("gaskin", (-0.58, 0.86, sg * 0.20), (0.07, 0.16, 0.06), -10))    # gastrocnemius
    return out


def tail():
    pts = [(-1.02, 1.47, 0.075, 0.075, 2.0), (-1.00, 1.44, 0.060, 0.060, 2.0), (-1.05, 1.24, 0.034, 0.034, 2.0),
           (-1.07, 1.02, 0.028, 0.028, 2.0), (-1.07, 0.92, 0.060, 0.064, 2.0), (-1.06, 0.80, 0.055, 0.058, 2.0), (-1.06, 0.70, 0.020, 0.020, 2.0)]
    return limb("tail", pts, 0.0, seg=16)


# --------------------------------------------------------------------------- neck and head
NECK = [  # x, y, half height, half width  (fitted to the photo: deep low neck that rises to the head)
    (0.40, 1.52, 0.22, 0.150),
    (0.60, 1.43, 0.245, 0.135),
    (0.79, 1.325, 0.195, 0.125),
    (1.00, 1.29, 0.20, 0.115),
    (1.10, 1.375, 0.19, 0.120),
    (1.21, 1.465, 0.177, 0.112),
    (1.31, 1.565, 0.153, 0.104),
    (1.36, 1.68, 0.122, 0.086),
    (1.385, 1.73, 0.112, 0.082),
]


def neck(seg=32):
    P = spline([Vector((p[0], p[1], 0)) for p in NECK], 5)
    H = spline([p[2] for p in NECK], 5)
    W = spline([p[3] for p in NECK], 5)
    rings = []
    for i, p in enumerate(P):
        a, b = P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]
        t = (b - a).normalized()
        nrm = Vector((-t.y, t.x, 0))
        ring = []
        for j in range(seg):
            th = 2 * math.pi * j / seg
            c, s = sup(th, 2.2)
            q = p + nrm * (H[i] * s)
            ring.append(Vector((q.x, q.y, W[i] * c)))
        rings.append(ring)
    return tube("neck", rings)


HEAD_O = Vector((1.376, 1.723, 0.0))
HEAD_A = Vector((0.974, -0.225, 0.0)).normalized()
HEAD_U = Vector((0.225, 0.974, 0.0)).normalized()
def fa(a):
    """compress the snout: photo measurement says poll-to-muzzle is 0.50 m, the first pass had 0.60 m"""
    return a if a <= 0.12 else 0.12 + (a - 0.12) * 0.74


HEAD_RAW = [  # a, top u, bottom u, half width, exponent
    (-0.16, 0.040, -0.040, 0.030, 2.0),   # occiput, tapers into the neck
    (-0.11, 0.075, -0.090, 0.062, 2.0),
    (-0.06, 0.108, -0.112, 0.080, 2.0),
    (0.00, 0.126, -0.130, 0.092, 2.0),    # poll, jowl
    (0.06, 0.132, -0.138, 0.099, 2.0),    # cheek, jaw angle
    (0.12, 0.120, -0.122, 0.100, 2.3),    # orbits
    (0.18, 0.102, -0.104, 0.088, 2.4),
    (0.25, 0.090, -0.092, 0.072, 2.5),    # nasal bridge: flat, then the muzzle drops steeply
    (0.33, 0.087, -0.098, 0.072, 2.5),
    (0.40, 0.081, -0.110, 0.078, 2.4),    # muzzle, heavy lips
    (0.46, 0.072, -0.120, 0.084, 2.3),
    (0.51, 0.058, -0.122, 0.089, 2.2),
    (0.545, 0.036, -0.116, 0.089, 2.1),   # blunt, deep lip face (upper lip overhangs)
    (0.570, 0.004, -0.104, 0.079, 2.0),
    (0.585, -0.038, -0.088, 0.058, 2.0),
    (0.592, -0.062, -0.074, 0.034, 2.0),
]
HEAD = [(fa(r[0]),) + r[1:] for r in HEAD_RAW]
MOUTH_RAW = [(0.10, -0.080), (0.20, -0.074), (0.32, -0.070), (0.46, -0.078), (0.57, -0.088)]
MOUTH = [(fa(a), m) for a, m in MOUTH_RAW]


def mouth(a):
    if a <= MOUTH[0][0]:
        return None
    for (a0, m0), (a1, m1) in zip(MOUTH, MOUTH[1:]):
        if a <= a1:
            return m0 + (m1 - m0) * (a - a0) / (a1 - a0)
    return MOUTH[-1][1]


def jaw_loft(upper, seg=32):
    A = spline([p[0] for p in HEAD], 5)
    T = spline([p[1] for p in HEAD], 5)
    B = spline([p[2] for p in HEAD], 5)
    W = spline([p[3] for p in HEAD], 5)
    E = spline([p[4] for p in HEAD], 5)
    rings = []
    idx = [i for i in range(len(A)) if (upper or A[i] > 0.09)]
    for i in idx:
        top, bot = T[i], B[i]
        m = mouth(A[i])
        if m is None:
            lo, hi, wid = bot, top, W[i]
        elif upper:
            lo, hi, wid = max(m - 0.007, bot + 0.02), top, W[i]
        else:
            lo, hi, wid = bot, min(m + 0.007, top - 0.02), W[i] * 0.92
        cu, hh = 0.5 * (hi + lo), 0.5 * (hi - lo)
        c0 = HEAD_O + HEAD_A * A[i] + HEAD_U * cu
        ring = []
        for j in range(seg):
            th = 2 * math.pi * j / seg
            c, sn = sup(th, E[i])
            q = c0 + HEAD_U * (hh * sn)
            ring.append(Vector((q.x, q.y, wid * c)))
        rings.append(ring)
    return tube("upper" if upper else "lower", rings)


def head_local(a, u, z):
    p = HEAD_O + HEAD_A * a + HEAD_U * u
    return Vector((p.x, p.y, z))


def eyes():
    obs = []
    for sgn in (1, -1):
        c = head_local(fa(0.135), 0.008, sgn * 0.090)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.024, location=c, segments=24, ring_count=16)
        obs.append(bpy.context.active_object)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.029, minor_radius=0.008, location=c + Vector((0, 0, sgn * 0.003)),
                                         major_segments=32, minor_segments=10)
        obs.append(bpy.context.active_object)
        # brow ridge above the eye
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=head_local(fa(0.125), 0.062, sgn * 0.084), segments=20, ring_count=12)
        br = bpy.context.active_object
        br.scale = (0.05, 0.011, 0.022)
        br.rotation_euler = (0, 0, math.radians(-12))
        obs.append(br)
    for sgn in (1, -1):  # nostril rims
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.18, location=head_local(fa(0.505), -0.012, sgn * 0.040),
                                         major_segments=24, minor_segments=8)
        n = bpy.context.active_object
        n.scale = (0.022, 0.010, 0.008)
        n.rotation_euler = (0, math.radians(sgn * 70), math.radians(-28))
        obs.append(n)
    return obs


def ears():
    obs = []
    for sgn in (1, -1):
        base = HEAD_O + HEAD_A * 0.0 + HEAD_U * 0.10
        pts = [Vector((base.x, base.y - 0.01, sgn * 0.05)), Vector((base.x - 0.01, base.y + 0.03, sgn * 0.072)),
               Vector((base.x - 0.025, base.y + 0.075, sgn * 0.098)), Vector((base.x - 0.04, base.y + 0.108, sgn * 0.118))]
        P = spline(pts, 5)
        R = spline([0.026, 0.040, 0.036, 0.015], 5)
        rings = []
        for i, p in enumerate(P):
            ring = []
            for j in range(16):
                th = 2 * math.pi * j / 16
                ring.append(Vector((p.x + 0.9 * R[i] * math.cos(th), p.y, p.z + 0.30 * R[i] * math.sin(th))))
            rings.append(ring)
        obs.append(tube("ear", rings))
    return obs


# --------------------------------------------------------------------------- assemble
def write_landmarks():
    import json
    hl = lambda a, u: head_local(a, u, 0)
    base = HEAD_O + HEAD_A * (-0.075) + HEAD_U * 0.060
    up = Vector((-0.10, 1.0, 0.0)).normalized()
    lm = {
        "muzzle_tip": hl(fa(0.578), -0.070), "eye": hl(fa(0.135), 0.008), "poll": hl(0.0, 0.126),
        "ear_tip": Vector((base.x + up.x * 0.104, base.y + up.y * 0.104, 0)), "jaw_angle": hl(0.06, -0.138),
        "hump_apex": Vector((-0.14, 2.07, 0)), "knee_f": Vector((FORE[5][0], FORE[5][1], 0)),
        "fetlock_f": Vector((FORE[8][0], FORE[8][1], 0)), "hock": Vector((HIND[5][0], HIND[5][1], 0)),
        "fetlock_h": Vector((HIND[8][0], HIND[8][1], 0)),
    }
    json.dump({k: [round(v.x, 4), round(v.y, 4)] for k, v in lm.items()}, open(os.path.join(HERE, "_clay", "landmarks.json"), "w"), indent=1)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import camel_head
    parts = [trunk(), neck(), tail()] + muscles()
    for sgn in (1, -1):
        parts.append(limb("fore", FORE, 0.17 * sgn))
        parts.append(limb("hind", HIND, 0.17 * sgn))
        parts.append(foot_pad(0.66, 1, 0.17 * sgn))
        parts.append(foot_pad(-0.65, 1, 0.17 * sgn))
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = "body"
    body.data.remesh_voxel_size = 0.006
    body.data.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    sm = body.modifiers.new("relax", 'SMOOTH'); sm.factor = 0.7; sm.iterations = 14
    bpy.ops.object.modifier_apply(modifier="relax")
    import camel_body
    camel_body.sculpt_body(body)
    sm = body.modifiers.new("relax2", 'SMOOTH'); sm.factor = 0.3; sm.iterations = 2
    bpy.ops.object.modifier_apply(modifier="relax2")
    head = camel_head.build_head()
    # union body + head (exact boolean keeps the head's 2.5 mm detail)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = body
    bo = body.modifiers.new("union", 'BOOLEAN')
    bo.operation = 'UNION'; bo.solver = 'EXACT'; bo.object = head
    bpy.ops.object.modifier_apply(modifier="union")
    bpy.data.objects.remove(head)
    # relax the neck/head junction only (vertex weights fall off with distance from the joint)
    import numpy as np
    me = body.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    j = np.array([1.30, 1.76, 0.0])
    dist = np.sqrt(((co - j) * np.array([1.0, 1.0, 0.0])) ** 2 @ np.ones(3) + (np.abs(co[:, 2]) * 0.0) ** 2)
    w = np.clip(1.0 - (np.linalg.norm(co * np.array([1, 1, 0.6]) - j * np.array([1, 1, 0.6]), axis=1) / 0.16), 0, 1)
    vg = body.vertex_groups.new(name="joint")
    for i in np.nonzero(w > 0.01)[0]:
        vg.add([int(i)], float(w[i]), 'REPLACE')
    sm = body.modifiers.new("joint_relax", 'SMOOTH'); sm.factor = 1.0; sm.iterations = 25; sm.vertex_group = "joint"
    bpy.ops.object.modifier_apply(modifier="joint_relax")
    # relax the neck root and the hind thigh / rump join (smooth, weighted by distance from a centre in x,y; z is squashed)
    for nm_, (cx, cy, rad, its) in (("neckroot", (0.86, 1.28, 0.34, 30)), ("rumpjoin", (-0.50, 1.10, 0.26, 12)), ("withers", (0.62, 1.76, 0.22, 25)), ("necktop", (0.86, 1.55, 0.26, 40)), ("shoulder", (0.55, 1.35, 0.26, 14))):
        co = np.empty(len(body.data.vertices) * 3); body.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
        c = np.array([cx, cy, 0.0]); sc = np.array([1, 1, 0.5])
        w = np.clip(1.0 - np.linalg.norm((co - c) * sc, axis=1) / rad, 0, 1)
        vg = body.vertex_groups.new(name=nm_)
        for i in np.nonzero(w > 0.01)[0]:
            vg.add([int(i)], float(w[i]), 'REPLACE')
        m_ = body.modifiers.new(nm_, 'SMOOTH'); m_.factor = 1.0; m_.iterations = its; m_.vertex_group = nm_
        bpy.ops.object.modifier_apply(modifier=nm_)
    ob = body
    ob.name = "camel"
    bpy.ops.object.shade_smooth()
    # Y-up modelling space -> Blender Z-up: (x, y, z) -> (x, -z, y)
    ob.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    print("camel verts", len(ob.data.vertices), "faces", len(ob.data.polygons))
    write_landmarks()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    bpy.ops.wm.obj_export(filepath=os.path.join(HERE, "_clay", "loft.obj"), export_selected_objects=True)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, "_clay", "loft.glb"), export_format='GLB', use_selection=True, export_apply=False)


VIEWS = {  # name: (yaw deg about Y around the camel centre, distance, height, lens mm, target)
    "side": (0, 9.0, 1.25, 60, (0.0, 1.05, 0.0)),
    "rear": (-90, 9.0, 1.25, 60, (0.0, 1.05, 0.0)),
    "front": (90, 9.0, 1.25, 60, (0.0, 1.05, 0.0)),
    "front34": (38, 8.0, 1.6, 55, (0.0, 1.05, 0.0)),     # camera in front of the animal, on its left side
    "rear34": (-38, 8.0, 1.6, 55, (0.0, 1.05, 0.0)),
    "head": (-15, 3.0, 2.15, 70, (1.55, 1.92, 0.0)),
    "head34": (-55, 2.6, 2.3, 70, (1.55, 1.92, 0.0)),
    "headside": (0, 1.6, 1.70, 85, (1.62, 1.70, 0.0)),
    "headfront": (90, 1.6, 1.74, 85, (1.62, 1.70, 0.0)),
    "head34b": (48, 1.6, 1.80, 85, (1.62, 1.70, 0.0)),
    "headtop": (0, 0.01, 2.6, 85, (1.62, 1.70, 0.0)),
}


def render(views):
    bpy.ops.wm.open_mainfile(filepath=os.environ.get("BLEND_IN", BLEND))
    sc = bpy.context.scene
    ob = bpy.data.objects[os.environ.get("OBJ", "camel")]
    mat = bpy.data.materials.new("clay")
    mat.use_nodes = True
    b = mat.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.42, 0.41, 0.40, 1)
    b.inputs["Roughness"].default_value = 0.75
    ob.data.materials.clear(); ob.data.materials.append(mat)
    # floor
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    fl = bpy.context.active_object
    fm = bpy.data.materials.new("floor"); fm.use_nodes = True
    fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.22, 0.22, 0.23, 1)
    fl.data.materials.append(fm)
    # world and lights
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.28, 0.28, 0.29, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    def m(v):
        return Vector((v[0], -v[2], v[1]))
    def area(loc, energy, size):
        bpy.ops.object.light_add(type='AREA', location=loc)
        l = bpy.context.active_object
        l.data.energy, l.data.size = energy, size
        loc = m(loc)
        l.location = loc
        d = m((0, 1.0, 0)) - Vector(loc)
        l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    area((-4, 5, 5), 420, 4)
    area((5, 3, 3), 130, 4)
    area((0, 3, -5), 180, 4)
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get("S", 48))
    sc.cycles.use_denoising = True
    sc.render.resolution_x = int(os.environ.get("W", 1280))
    sc.render.resolution_y = int(os.environ.get("H", 720))
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    for v in views:
        yaw, dist, h, lens, tg = VIEWS[v]
        cam.data.lens = lens
        a = math.radians(yaw)
        # camera orbits; camel faces +X, yaw 0 = camera on +Z (left flank of an animal facing +X is -Z; we show +Z)
        cam.location = m((tg[0] + dist * math.sin(a), h, tg[2] + dist * math.cos(a)))
        d = m(tg) - cam.location
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, f"loft_{v}.png")
        bpy.ops.render.render(write_still=True)
        print("wrote", sc.render.filepath)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    if args and args[0] == "build":
        build()
    elif args and args[0] == "render":
        render(args[1].split(","))
