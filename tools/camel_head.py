"""Dromedary head, built apart from the body: cross-section lofts (skull, upper jaw, lower jaw) voxel-remeshed
at 2.5 mm, then sculpt strokes placed from measured landmarks (orbit, cheekbone, masseter, nostril slit,
philtrum, lip line). Every stroke moves real vertices along their normals; nothing is a shader trick.
Imported by camel_loft.py (build) or run standalone:  python camel_head.py  -> tools/_clay/head.blend"""
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector
import camel_loft as C

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def seg_dist(a, u, p0, p1):
    """distance from points (a,u) to the segment p0-p1 in the a-u plane"""
    d = np.array(p1) - np.array(p0)
    L2 = float(d @ d)
    t = np.clip(((a - p0[0]) * d[0] + (u - p0[1]) * d[1]) / L2, 0, 1)
    return np.hypot(a - (p0[0] + t * d[0]), u - (p0[1] + t * d[1])), t

EYE_A, EYE_U, EYE_Z = C.fa(0.135), 0.008, 0.088

def eyeballs():
    obs = []
    for sgn in (1, -1):
        c = C.head_local(EYE_A, EYE_U, sgn * EYE_Z)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0235, location=c, segments=40, ring_count=24)
        obs.append(bpy.context.active_object)
        # lid ring: oval rim, heavier on the upper side
        for (du, sx, sy, minor) in ((0.0, 1.18, 0.80, 0.0075), (0.0045, 1.10, 0.62, 0.0065)):
            cc = C.head_local(EYE_A, EYE_U + du, sgn * (EYE_Z + 0.006))
            bpy.ops.mesh.primitive_torus_add(major_radius=0.0255, minor_radius=minor, location=cc, major_segments=48, minor_segments=12)
            t = bpy.context.active_object
            # torus axis is Z (across the head); squash vertically and align the long axis with the head axis
            t.scale = (sx, sy, 1.0)
            t.rotation_euler = (0, 0, math.atan2(C.HEAD_A.y, C.HEAD_A.x))
            obs.append(t)
    return obs

def head_loft(seg=64, sub=10):
    """one continuous loft: top and bottom lines from the table, the mouth is a carved line, not a seam"""
    A = C.spline([p[0] for p in C.HEAD], sub)
    T = C.spline([p[1] for p in C.HEAD], sub)
    B = C.spline([p[2] for p in C.HEAD], sub)
    W = C.spline([p[3] for p in C.HEAD], sub)
    E = C.spline([p[4] for p in C.HEAD], sub)
    rings = []
    for i in range(len(A)):
        cu, hh = 0.5 * (T[i] + B[i]), 0.5 * (T[i] - B[i])
        c0 = C.HEAD_O + C.HEAD_A * A[i] + C.HEAD_U * cu
        ring = []
        for j in range(seg):
            th = 2 * math.pi * j / seg
            c, sn = C.sup(th, E[i])
            q = c0 + C.HEAD_U * (hh * sn)
            ring.append(Vector((q.x, q.y, W[i] * c)))
        rings.append(ring)
    return C.tube("skull", rings, seg=seg)


def ears():
    obs = []
    for sgn in (1, -1):
        base = C.HEAD_O + C.HEAD_A * (-0.075) + C.HEAD_U * 0.060
        up = Vector((-0.10, 1.0, 0.0)).normalized()          # ear axis: up and a little back
        pts = []
        for k, t in enumerate((0.0, 0.028, 0.060, 0.088, 0.104)):
            p = base + up * t
            pts.append(Vector((p.x, p.y, sgn * (0.040 + 0.40 * t))))
        P = C.spline(pts, 6)
        R = C.spline([0.030, 0.046, 0.050, 0.038, 0.014], 6)    # half width: rounded leaf, widest ~55% up
        phi = math.radians(38)                                     # broad face looks outward and forward
        rings = []
        for i, p in enumerate(P):
            ring = []
            t = i / (len(P) - 1)
            for j in range(24):
                th = 2 * math.pi * j / 24
                w, th_ = R[i], 0.33 * R[i]
                lx, lz = w * math.cos(th), th_ * math.sin(th)
                cup = 0.55 * th_ * (1.0 - (abs(math.cos(th))) ** 2) * (1 if math.sin(th) > 0 else 0)
                dx = lx * math.cos(phi) - (lz - sgn * 0) * math.sin(phi) * sgn
                dz = lx * math.sin(phi) * sgn + lz * math.cos(phi)
                ring.append(Vector((p.x + dx, p.y, p.z + dz)))
            rings.append(ring)
        obs.append(C.tube("ear", rings))
    return obs


def sculpt(ob):
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    nm = np.empty(n * 3); me.vertex_normals.foreach_get("vector", nm); nm = nm.reshape(-1, 3)
    O = np.array([C.HEAD_O.x, C.HEAD_O.y, 0.0]); A = np.array([C.HEAD_A.x, C.HEAD_A.y, 0.0]); U = np.array([C.HEAD_U.x, C.HEAD_U.y, 0.0])
    rel = co - O
    a, u, z = rel @ A, rel @ U, co[:, 2]
    az = np.abs(z)
    side = smoothstep(0.30, 0.70, np.abs(nm[:, 2]))            # surface facing sideways
    front = smoothstep(0.25, 0.60, nm @ A)                     # surface facing along the snout
    d = np.zeros(n)
    dr = np.hypot(a - EYE_A, u - EYE_U)
    ang = np.arctan2(u - EYE_U, a - EYE_A)                     # 0 = towards nose, +90 deg = up
    # orbital rim (bony ring) with a heavier upper brow
    d += (0.0045 + 0.0035 * smoothstep(0.0, 1.0, np.sin(ang))) * np.exp(-((dr - 0.047) / 0.010) ** 2) * side
    # supra-orbital fullness and the dip behind the brow
    d += 0.005 * np.exp(-(((a - EYE_A + 0.01) / 0.05) ** 2 + ((u - EYE_U - 0.06) / 0.022) ** 2)) * side
    # forehead dome and nasal stop
    d += 0.006 * np.exp(-(((a - 0.04) / 0.075) ** 2 + ((u - 0.075) / 0.05) ** 2)) * smoothstep(0.2, 0.8, nm @ U)
    d -= 0.005 * np.exp(-(((a - 0.185) / 0.03) ** 2 + ((u - 0.075) / 0.03) ** 2)) * smoothstep(0.2, 0.8, nm @ U)
    # zygomatic ridge under the eye running back toward the ear
    dz, _ = seg_dist(a, u, (0.17, -0.035), (0.01, -0.052))
    d += 0.0065 * np.exp(-(dz / 0.011) ** 2) * side
    # masseter (jaw muscle) and the jaw edge
    d += 0.010 * np.exp(-(((a - 0.035) / 0.05) ** 2 + ((u + 0.088) / 0.042) ** 2)) * side
    # nostril slit + raised rim
    for (p0, p1) in (((0.330, 0.058), (0.385, 0.032)),):
        dn, _ = seg_dist(a, u, p0, p1)
        m_ = smoothstep(0.015, 0.04, az)
        d -= 0.0085 * np.exp(-(dn / 0.0032) ** 2) * m_
        d += 0.0025 * np.exp(-(((dn - 0.0078) / 0.0035) ** 2)) * m_
    # philtrum: the groove that splits the upper lip
    mouth_u = np.array([C.mouth(v) if C.mouth(v) is not None else -0.07 for v in a])
    ph = np.exp(-(az / 0.0045) ** 2) * smoothstep(0.34, 0.42, a) * smoothstep(mouth_u, mouth_u + 0.012, u) * front
    d -= 0.0075 * ph
    # lip line
    d -= 0.0045 * np.exp(-((u - mouth_u) / 0.0035) ** 2) * smoothstep(0.10, 0.16, a) * np.where(a > 0.10, 1.0, 0.0)
    # upper lip slightly fuller, lower lip slightly heavy
    d += 0.004 * np.exp(-(((a - 0.42) / 0.07) ** 2 + ((u - (-0.02)) / 0.035) ** 2)) * side
    co += nm * d[:, None]
    me.vertices.foreach_set("co", co.ravel())
    me.update()
    return d

def build_head(voxel=0.0025):
    parts = [head_loft()] + ears() + eyeballs()
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    ob = bpy.context.active_object
    ob.name = "head"
    ob.data.remesh_voxel_size = voxel
    ob.data.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    sm = ob.modifiers.new("relax", 'SMOOTH'); sm.factor = 0.5; sm.iterations = 6
    bpy.ops.object.modifier_apply(modifier="relax")
    sculpt(ob)
    sm = ob.modifiers.new("relax2", 'SMOOTH'); sm.factor = 0.35; sm.iterations = 2
    bpy.ops.object.modifier_apply(modifier="relax2")
    return ob

if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob = build_head()
    print("head verts", len(ob.data.vertices))
    ob.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(C.HERE, "_clay", "head.blend"))
