"""Anatomical sculpt strokes for the body (scapula, ribs, flank, pelvis, thigh muscles, brisket pad, carpal/fetlock
landmarks, tendon grooves, throat folds). They move real vertices along their normals, symmetric left/right, at the
body mesh resolution (6 mm). Positions are in the modelling frame (x forward, y up, z across), metres."""
import numpy as np
import bpy

def sstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def seg_d(P, p0, p1):
    p0, p1 = np.array(p0, float), np.array(p1, float)
    d = p1 - p0
    t = np.clip(((P - p0) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - (p0 + t[:, None] * d), axis=1), t

def blob(P, c, r, amp):
    c = np.array(c, float)
    r = np.array(r, float)
    return amp * np.exp(-np.sum(((P - c) / r) ** 2, axis=1))

def ridge(P, p0, p1, w, amp, taper=True):
    dd, t = seg_d(P, p0, p1)
    f = np.exp(-(dd / w) ** 2)
    if taper:
        f = f * np.sin(np.pi * t) ** 0.5
    return amp * f

def sculpt_body(ob):
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    nm = np.empty(n * 3); me.vertex_normals.foreach_get("vector", nm); nm = nm.reshape(-1, 3)
    P = co.copy(); P[:, 2] = np.abs(P[:, 2])                 # mirror: define everything for +z
    side = sstep(0.25, 0.7, np.abs(nm[:, 2]))                # faces sideways
    up = sstep(0.2, 0.7, nm[:, 1])
    down = sstep(0.2, 0.7, -nm[:, 1])
    fwd = sstep(0.2, 0.7, nm[:, 0])
    back = sstep(0.2, 0.7, -nm[:, 0])
    d = np.zeros(n)

    # --- shoulder: scapular spine ridge with a fossa either side, and the shoulder point
    d += ridge(P, (0.20, 1.74, 0.20), (0.50, 1.34, 0.27), 0.014, 0.010) * side
    d -= ridge(P, (0.30, 1.78, 0.18), (0.58, 1.40, 0.27), 0.030, 0.006, False) * side * 0.6
    d -= ridge(P, (0.08, 1.62, 0.26), (0.36, 1.22, 0.32), 0.032, 0.006, False) * side * 0.6
    d += blob(P, (0.52, 1.30, 0.22), (0.07, 0.07, 0.07), 0.012) * side                    # point of shoulder
    d += blob(P, (0.36, 1.18, 0.24), (0.06, 0.07, 0.06), 0.010) * side                    # elbow (olecranon) mass
    # --- ribcage: shallow ribs, steep and sloping back, fading toward the top and the belly
    for k in range(7):
        x0 = 0.30 - 0.085 * k
        fade = sstep(0.0, 0.3, 0.30 - abs(x0 - 0.0)) if False else 1.0
        d += ridge(P, (x0 + 0.02, 1.58, 0.30), (x0 - 0.13, 1.10, 0.31), 0.020, 0.0016) * side * (0.5 + 0.5 * (k % 2))
    # --- flank: tuck behind the last rib, fold running from flank to stifle
    d -= blob(P, (-0.42, 1.20, 0.27), (0.13, 0.11, 0.09), 0.016) * side
    d += ridge(P, (-0.30, 1.42, 0.27), (-0.40, 1.08, 0.24), 0.013, 0.007) * side
    # --- pelvis: hip points (tuber coxae), sacral top, ischial points under the tail
    d += blob(P, (-0.55, 1.74, 0.19), (0.06, 0.05, 0.05), 0.016) * up
    d += blob(P, (-0.82, 1.66, 0.09), (0.07, 0.05, 0.05), 0.010) * up
    d += blob(P, (-0.96, 1.42, 0.08), (0.05, 0.06, 0.05), 0.012) * back
    # --- thigh: muscle masses separated by grooves (front edge of biceps femoris, semitendinosus)
    d += blob(P, (-0.62, 1.36, 0.22), (0.14, 0.22, 0.07), 0.012) * side
    d -= ridge(P, (-0.42, 1.36, 0.27), (-0.40, 1.02, 0.22), 0.012, 0.006) * side
    d -= ridge(P, (-0.86, 1.45, 0.20), (-0.74, 0.92, 0.17), 0.012, 0.005) * side
    d += blob(P, (-0.52, 0.90, 0.16), (0.07, 0.15, 0.06), 0.010) * side                    # gastrocnemius
    # --- brisket (sternal) pad on the chest floor
    d += blob(P, (0.60, 0.98, 0.0), (0.10, 0.04, 0.12), 0.014) * down
    # --- forearm: extensor mass, carpal callus, tendon groove behind cannon, fetlock joint
    d += blob(P, (0.47, 0.88, 0.17), (0.05, 0.14, 0.04), 0.008) * side
    d += blob(P, (0.545, 0.58, 0.07), (0.035, 0.05, 0.05), 0.010) * fwd                    # knee callus
    d -= ridge(P, (0.50, 0.50, 0.05), (0.56, 0.20, 0.05), 0.012, 0.004) * back
    d += blob(P, (0.56, 0.16, 0.05), (0.04, 0.035, 0.045), 0.006)                          # fetlock
    # hind: hock point, cannon tendon groove, fetlock
    d += blob(P, (-0.75, 0.60, 0.07), (0.04, 0.05, 0.05), 0.010) * back
    d -= ridge(P, (-0.72, 0.52, 0.05), (-0.69, 0.22, 0.05), 0.012, 0.004) * fwd
    d += blob(P, (-0.69, 0.15, 0.05), (0.04, 0.035, 0.045), 0.006)
    # --- neck: jugular groove, brachiocephalic ridge, throat folds
    d -= ridge(P, (1.18, 1.62, 0.07), (0.62, 1.55, 0.14), 0.018, 0.007) * side
    d += ridge(P, (1.16, 1.54, 0.09), (0.66, 1.42, 0.15), 0.014, 0.005) * side
    for k in range(6):
        x0 = 0.72 + 0.085 * k
        d += ridge(P, (x0, 1.20 + 0.05 * k, 0.07), (x0 + 0.02, 1.36 + 0.05 * k, -0.07 if False else 0.0), 0.009, 0.0035) * down
    # --- hump: soft fatty mound, slightly fuller on the leading slope
    d += blob(P, (0.0, 1.98, 0.0), (0.20, 0.10, 0.12), 0.012) * up

    d *= 1.0
    co += nm * d[:, None]
    me.vertices.foreach_set("co", co.ravel())
    me.update()
    return d
