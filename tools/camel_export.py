"""Web export of the clay camel: decimate, weight to a 30-bone skeleton, paint vertex colours.

  /tmp/bpyenv/bin/python camel_export.py   (after camel_loft.py build)
  -> models/camel-preview.json + models/camel-preview.bin

Modelling frame of the output is Y-up, camel facing +X, Z across (same as camel_loft.py).
The walk is played in js/camel-preview.js from the bone list written here.

Binary layout (little endian), n verts, f triangles:
  position f32x3 | normal i8x4 (xyz, pad; normalised) | color u8x4 (rgb sRGB, a = fur length 0..255)
  skinIndex u8x4 | skinWeight u8x4 (sum 255) | index u32 x (3f)
"""
import bpy, bmesh, json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TARGET_TRIS = int(os.environ.get("TRIS", 52000))
Z = 0.17  # lateral offset of the limbs (camel_loft.py)

# name, parent, rest position (x, y, z) in the modelling frame
B = []
def bone(name, parent, x, y, z=0.0):
    B.append((name, parent, (x, y, z)))

bone("root", None, 0.0, 1.55)
bone("spine", "root", -0.55, 1.58)
bone("chest", "root", 0.45, 1.58)
bone("neck1", "chest", 0.62, 1.50)
bone("neck2", "neck1", 0.92, 1.33)
bone("neck3", "neck2", 1.15, 1.42)
bone("head", "neck3", 1.33, 1.66)
bone("jaw", "head", 1.40, 1.62)
for s, sg in (("L", 1), ("R", -1)):
    bone(f"ear{s}", "head", 1.30, 1.80, 0.05 * sg)
    bone(f"fu{s}", "chest", 0.55, 1.42, Z * sg)      # shoulder: upper arm
    bone(f"fl{s}", f"fu{s}", 0.47, 0.90, Z * sg)     # elbow/forearm pivot
    bone(f"fk{s}", f"fl{s}", 0.51, 0.58, Z * sg)     # knee
    bone(f"ff{s}", f"fk{s}", 0.56, 0.16, Z * sg)     # fetlock
    bone(f"hu{s}", "spine", -0.52, 1.36, Z * sg)     # hip
    bone(f"hl{s}", f"hu{s}", -0.42, 1.06, Z * sg)    # stifle
    bone(f"hk{s}", f"hl{s}", -0.75, 0.60, Z * sg)    # hock
    bone(f"hf{s}", f"hk{s}", -0.69, 0.16, Z * sg)    # fetlock
bone("tail1", "spine", -1.02, 1.47)
bone("tail2", "tail1", -1.06, 1.15)
bone("tail3", "tail2", -1.07, 0.92)
IDX = {b[0]: i for i, b in enumerate(B)}

# weight segments: bone -> (start, end, radius); a vertex is weighted by how close it is to the segment
def seg(a, b): return np.array(a, float), np.array(b, float)
SEG = {
    "root": (seg((-0.2, 1.6, 0), (0.15, 1.6, 0)), 0.55),
    "spine": (seg((-1.10, 1.52, 0), (-0.25, 1.6, 0)), 0.80),
    "chest": (seg((0.1, 1.6, 0), (0.55, 1.6, 0)), 0.75),
    "neck1": (seg((0.55, 1.52, 0), (0.92, 1.33, 0)), 0.34),
    "neck2": (seg((0.92, 1.33, 0), (1.15, 1.42, 0)), 0.30),
    "neck3": (seg((1.15, 1.42, 0), (1.33, 1.66, 0)), 0.28),
    "head": (seg((1.33, 1.66, 0), (1.80, 1.62, 0)), 0.30),
    "jaw": (seg((1.42, 1.58, 0), (1.76, 1.56, 0)), 0.07),
    "tail1": (seg((-1.02, 1.47, 0), (-1.06, 1.15, 0)), 0.16),
    "tail2": (seg((-1.06, 1.15, 0), (-1.07, 0.92, 0)), 0.14),
    "tail3": (seg((-1.07, 0.92, 0), (-1.06, 0.70, 0)), 0.14),
}
for s, sg in (("L", 1), ("R", -1)):
    z = Z * sg
    SEG[f"fu{s}"] = (seg((0.55, 1.42, z), (0.47, 0.90, z)), 0.30)
    SEG[f"fl{s}"] = (seg((0.47, 0.90, z), (0.51, 0.58, z)), 0.20)
    SEG[f"fk{s}"] = (seg((0.51, 0.58, z), (0.56, 0.16, z)), 0.14)
    SEG[f"ff{s}"] = (seg((0.56, 0.16, z), (0.80, 0.03, z)), 0.16)
    SEG[f"hu{s}"] = (seg((-0.52, 1.36, z), (-0.42, 1.06, z)), 0.30)
    SEG[f"hl{s}"] = (seg((-0.42, 1.06, z), (-0.75, 0.60, z)), 0.20)
    SEG[f"hk{s}"] = (seg((-0.75, 0.60, z), (-0.69, 0.16, z)), 0.14)
    SEG[f"hf{s}"] = (seg((-0.69, 0.16, z), (-0.54, 0.03, z)), 0.16)
    SEG[f"ear{s}"] = (seg((1.30, 1.80, 0.05 * sg), (1.30, 1.95, 0.08 * sg)), 0.07)


def dist_to_segment(P, a, b):
    ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0.0, 1.0)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)


def weights(P):
    W = np.zeros((len(P), len(B)))
    for name, ((a, b), R) in SEG.items():
        d = dist_to_segment(P, a, b)
        w = np.clip(1.0 - d / R, 0.0, 1.0) ** 2
        W[:, IDX[name]] = w
    weak = W.sum(axis=1) < 0.05
    if weak.any():
        best = np.full(len(P), -1); bd = np.full(len(P), 9.0)
        for name, ((a_, b_), R) in SEG.items():
            d = dist_to_segment(P, a_, b_) / R
            m = d < bd; bd[m] = d[m]; best[m] = IDX[name]
        W[weak, best[weak]] = 1.0
    # a leg vertex belongs to its own side: damp the other side's leg bones by lateral distance (already in 3D distance)
    W[:, IDX["root"]] += 1e-4
    top = np.argsort(-W, axis=1)[:, :4]
    out = np.zeros_like(W)
    rows = np.arange(len(P))[:, None]
    out[rows, top] = W[rows, top]
    out /= out.sum(axis=1, keepdims=True)
    return top.astype(np.uint8), out[rows, top]


def srgb(*c): return np.array(c, float) / 255.0


def colours(P, N):
    """Per-vertex skin colour (sRGB 0..255) and fur length (0..1)."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    az = np.abs(z)
    base = np.array([178, 142, 102], float)        # sandy fawn coat
    col = np.tile(base, (len(P), 1))
    fur = np.ones(len(P))

    def mix(mask, target, amt=1.0):
        m = (mask * amt)[:, None]
        col[:] = col * (1 - m) + np.array(target, float) * m

    def sm(e0, e1, v): 
        t = np.clip((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

    # belly and inner legs lighter, back and hump a little darker and redder
    mix(sm(1.15, 0.85, y) * (x > -0.7) * (x < 0.6), (214, 176, 128), 0.55)
    mix(sm(1.55, 2.05, y) * (x < 0.7), (150, 112, 74), 0.5)
    # lower legs paler and shorter haired
    mix(sm(0.75, 0.30, y) * (x < 1.0), (200, 160, 112), 0.6)
    fur *= 1.0 - 0.7 * sm(0.55, 0.18, y) * (x < 1.0)
    # throat / chest hair: longer and paler
    throat = sm(0.95, 1.10, x) * sm(1.75, 1.45, y) * (x < 1.5) * (1 - sm(1.55, 1.7, y))
    mix(throat, (218, 184, 140), 0.5); fur *= 1.0 + 0.5 * throat
    # neck crest and hump: longer hair
    crest = sm(0.6, 1.0, x) * sm(1.55, 1.85, y) * (x < 1.4) * (N[:, 1] > 0.2)
    fur *= 1.0 + 0.4 * crest
    # head: short hair, darker muzzle, dark nostril/lip area
    head = (x > 1.36).astype(float)
    fur *= 1.0 - 0.80 * head
    mix(sm(1.62, 1.78, x) * (y < 1.66) * head, (84, 62, 46), 0.8)
    fur *= 1.0 - 0.6 * sm(1.66, 1.80, x) * head
    # eyes
    for ez in (0.075, -0.075):
        pass
    eye = np.array([1.5055, 1.7013])
    de = np.hypot(x - eye[0], y - eye[1])
    mix(sm(0.028, 0.012, de) * (az > 0.05), (30, 22, 18), 1.0)
    fur *= 1.0 - sm(0.05, 0.02, de) * (az > 0.05)
    # ears: dark tips and short hair
    ear = (y > 1.82) * (x > 1.22) * (x < 1.42)
    fur *= 1.0 - 0.6 * ear
    mix(sm(1.90, 1.99, y) * ear, (70, 52, 40), 0.7)
    # hooves / foot pads
    foot = sm(0.075, 0.03, y)
    mix(foot, (92, 78, 68), 0.9); fur *= 1.0 - foot
    # knee and chest callus pads, hock
    for cx, cy, cz in ((0.51, 0.58, 0), (0.55, 1.08, 0)):
        d = np.hypot(x - cx, y - cy)
        if cz == 0 and cy < 0.7:
            mix(sm(0.075, 0.03, d) * (N[:, 0] > 0.3), (110, 88, 70), 0.7)
    # tail tuft: long dark hair
    tuft = sm(1.0, 0.82, y) * (x < -0.95)
    mix(tuft, (88, 62, 42), 0.85); fur *= 1.0 + 1.4 * tuft
    # soft tone mottling so the coat is not uniform
    col *= (1.0 + 0.04 * np.sin(x * 9 + y * 5) * np.cos(z * 14 + y * 7))[:, None]
    return np.clip(col, 0, 255), np.clip(fur, 0, 2.0) / 2.0


def main():
    blend = os.path.join(HERE, "_clay", "loft.blend")
    bpy.ops.wm.open_mainfile(filepath=blend)
    ob = bpy.data.objects["camel"]
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    tris = len(ob.data.polygons)  # voxel-remeshed quads/tris
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    tris = len(ob.data.polygons)
    dec = ob.modifiers.new("dec", 'DECIMATE')
    dec.ratio = min(1.0, TARGET_TRIS / tris)
    bpy.ops.object.modifier_apply(modifier="dec")
    me = ob.data
    me.calc_loop_triangles()
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    # Blender Z-up (X, Y, Z) -> Y-up modelling frame (x, y, z) = (X, Z, -Y)
    print('rotation', tuple(ob.rotation_euler), 'range', co.min(0), co.max(0))
    P = co.copy()  # mesh data is already in the Y-up modelling frame; the object only carries the 90 degree display rotation
    me.update()
    nm = np.empty(n * 3); me.vertex_normals.foreach_get("vector", nm); nm = nm.reshape(-1, 3)
    N = nm.copy()
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    tri = np.empty(len(me.loop_triangles) * 3, dtype=np.int32)
    me.loop_triangles.foreach_get("vertices", tri)
    f = len(tri) // 3
    idx, wgt = weights(P)
    col, fur = colours(P, N)
    # quantise weights to sum to 255
    w8 = np.round(wgt * 255).astype(np.int32)
    diff = 255 - w8.sum(axis=1)
    w8[np.arange(n), 0] += diff
    w8 = np.clip(w8, 0, 255).astype(np.uint8)
    rgba = np.concatenate([col, (fur * 255)[:, None]], axis=1).round().astype(np.uint8)
    n8 = np.zeros((n, 4), np.int8); n8[:, :3] = np.round(N * 127).astype(np.int8)
    out = os.path.join(ROOT, "models")
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "camel-preview.bin"), "wb") as fh:
        fh.write(P.astype("<f4").tobytes()); fh.write(n8.tobytes()); fh.write(rgba.tobytes())
        fh.write(idx.tobytes()); fh.write(w8.tobytes()); fh.write(tri.astype("<u4").tobytes())
    meta = {"n": n, "f": f, "bones": [{"name": b[0], "parent": b[1], "pos": [round(v, 4) for v in b[2]]} for b in B]}
    json.dump(meta, open(os.path.join(out, "camel-preview.json"), "w"))
    print("exported", n, "verts", f, "tris", "size", os.path.getsize(os.path.join(out, "camel-preview.bin")) // 1024, "KB")


main()
