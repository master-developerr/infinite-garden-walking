"""Quantitative side-view comparison: reference photo silhouette vs model silhouette.
usage: python camel_compare.py <ref_mask.png> <model_sil_side.png> <landmarks.json> <outdir>
Both masks are normalised to ground = 0 and hump-apex height = 1 (units: H), aligned on the hump apex in x.
Reports profile errors (top line, belly line) per body region, leg widths, landmark errors, and an overlay."""
import cv2, numpy as np, json, sys, os
ref_mask_p, mod_mask_p, lm_p, outdir = sys.argv[1:5]
os.makedirs(outdir, exist_ok=True)

# ---- reference (camel faces left in the photo -> flip so both face right)
ref = cv2.imread(ref_mask_p, 0) > 127
ref = ref[:, ::-1].copy()
RW = ref.shape[1]
REF_LM_PX = {  # px in the unflipped photo (Domestic_Dromedary_Merzouga.jpg, 960 px wide); read from gridded zoom
    "muzzle_tip": (136, 228), "eye": (213, 213), "poll": (237, 172), "ear_tip": (258, 181),
    "hump_apex": (595, 125), "knee_f": (545, 478), "fetlock_f": (557, 570), "hock": (838, 462), "fetlock_h": (828, 585),
}
REF_LM = {k: (RW - 1 - x, y) for k, (x, y) in REF_LM_PX.items()}

# ---- model
mod = cv2.imread(mod_mask_p, 0) > 127
PX, CX, CZ = 500.0, 0.47, 1.2            # px/m, image-centre model x, image-centre height (m)
def mod_px(x, y):
    return (800 + (x - CX) * PX, 625 - (y - CZ) * PX)
lm_m = json.load(open(lm_p))
MOD_LM = {k: mod_px(*v) for k, v in lm_m.items()}

def ground_row(m):
    ys = np.where(m.any(1))[0]
    return ys.max()

def norm_frame(m, apex_px, ground):
    H = ground - apex_px[1]
    return H

gr_ref, gr_mod = ground_row(ref), ground_row(mod)
H_ref = gr_ref - REF_LM["hump_apex"][1]
H_mod = gr_mod - MOD_LM["hump_apex"][1]
ax_ref, ax_mod = REF_LM["hump_apex"][0], MOD_LM["hump_apex"][0]

def to_unit(p, ax, gr, H):
    return ((p[0] - ax) / H, (gr - p[1]) / H)

def profile(m, ax, gr, H, xs_unit):
    """For each x (unit), first run from the top: (top_y_unit, bottom_y_unit) or None."""
    out = []
    for xu in xs_unit:
        col = int(round(ax + xu * H))
        if col < 0 or col >= m.shape[1]: out.append(None); continue
        c = m[:, col]
        ys = np.where(c)[0]
        if len(ys) == 0: out.append(None); continue
        top = ys[0]
        # first contiguous run
        k = top
        while k + 1 < len(c) and c[k + 1]: k += 1
        out.append(((gr - top) / H, (gr - k) / H))
    return out

xs = np.linspace(-0.55, 0.98, 154)
pr = profile(ref, ax_ref, gr_ref, H_ref, xs)
pm = profile(mod, ax_mod, gr_mod, H_mod, xs)

REGIONS = [("rump", -0.55, -0.30), ("hump/back", -0.30, 0.15), ("withers/shoulder", 0.15, 0.40), ("neck", 0.40, 0.75), ("head", 0.75, 0.98)]
lines = []
region_err = {}
lines.append(f"scale: reference H = {H_ref:.0f}px, model H = {H_mod:.0f}px (ground to hump apex = 1.0)")
lines.append("\nSILHOUETTE PROFILE ERRORS (model minus reference, % of hump height; +ve = model larger/higher)")
lines.append(f"{'region':<18}{'top line mean':>14}{'top rms':>10}{'lower line mean':>17}{'lower rms':>11}")
for name, a, b in REGIONS:
    dt, db = [], []
    for x, r, m_ in zip(xs, pr, pm):
        if a <= x < b and r and m_:
            dt.append(m_[0] - r[0])
            if r[1] > 0.42 and m_[1] > 0.42:   # lower line only where it is body, not leg
                db.append(m_[1] - r[1])
    f = lambda v: (np.mean(v) * 100, np.sqrt(np.mean(np.square(v))) * 100) if v else (float('nan'), float('nan'))
    (tm, tr), (bm, br) = f(dt), f(db)
    region_err[name] = max(tr, br if (br == br and name != 'rump') else 0)   # rump belly line is leg-pose dependent
    lines.append(f"{name:<18}{tm:>14.1f}{tr:>10.1f}{bm:>17.1f}{br:>11.1f}")

# ---- thickness (vertical depth of first run) for trunk, neck
def depth_at(p, x):
    i = int(np.argmin(np.abs(xs - x)))
    return None if p[i] is None else p[i][0] - p[i][1]
lines.append("\nBODY / NECK / HEAD DEPTH (vertical extent, % of H)   ref -> model")
for label, x in [("trunk depth behind hump (x=-0.20)", -0.20), ("trunk depth at hump (x=0)", 0.0), ("trunk depth mid-back (x=0.12)", 0.12), ("neck at mid (x=0.55)", 0.55), ("neck near head (x=0.72)", 0.72), ("head at eye (x=0.86)", 0.86), ("muzzle (x=0.95)", 0.95)]:
    r, m_ = depth_at(pr, x), depth_at(pm, x)
    if r is not None and m_ is not None:
        lines.append(f"  {label:<36}{r*100:6.1f} -> {m_*100:6.1f}   err {100*(m_-r):+6.1f}")

# ---- landmarks
lines.append("\nLANDMARK POSITION ERRORS (model minus reference, % of H; x forward, y up)")
worst = []
for k in REF_LM:
    if k in MOD_LM:
        r = to_unit(REF_LM[k], ax_ref, gr_ref, H_ref); m_ = to_unit(MOD_LM[k], ax_mod, gr_mod, H_mod)
        dx, dy = (m_[0] - r[0]) * 100, (m_[1] - r[1]) * 100
        lines.append(f"  {k:<12} ref ({r[0]:+.3f},{r[1]:.3f})  model ({m_[0]:+.3f},{m_[1]:.3f})  dx {dx:+5.1f}  dy {dy:+5.1f}  |err| {np.hypot(dx,dy):4.1f}")
        worst.append((np.hypot(dx, dy), k))
def dist(frame, a, b, lm, ax, gr, H):
    pa, pb = to_unit(lm[a], ax, gr, H), to_unit(lm[b], ax, gr, H)
    return float(np.hypot(pa[0] - pb[0], pa[1] - pb[1]))
hl_r = dist(0, "poll", "muzzle_tip", REF_LM, ax_ref, gr_ref, H_ref)
hl_m = dist(0, "poll", "muzzle_tip", MOD_LM, ax_mod, gr_mod, H_mod)
lines.append(f"  head length poll->muzzle: ref {hl_r*100:.1f}%H ({hl_r*2.07:.2f} m at H=2.07) -> model {hl_m*100:.1f}%H  err {100*(hl_m/hl_r-1):+.0f}%")
er_r = dist(0, "eye", "muzzle_tip", REF_LM, ax_ref, gr_ref, H_ref)
er_m = dist(0, "eye", "muzzle_tip", MOD_LM, ax_mod, gr_mod, H_mod)
lines.append(f"  eye->muzzle (face length): ref {er_r*100:.1f}%H -> model {er_m*100:.1f}%H  err {100*(er_m/er_r-1):+.0f}%")

# ---- leg widths (median horizontal run width at given heights, % of H)
def runs(row):
    idx = np.where(row)[0]
    if len(idx) == 0: return []
    cuts = np.where(np.diff(idx) > 1)[0]
    starts = np.r_[idx[0], idx[cuts + 1]]; ends = np.r_[idx[cuts], idx[-1]]
    return [(s, e) for s, e in zip(starts, ends)]
def leg_width(m, ax, gr, H, yu, front):
    row = int(round(gr - yu * H))
    out = []
    for s, e in runs(m[row]):
        cx = ((s + e) / 2 - ax) / H
        w = (e - s + 1) / H
        if w < 0.02: continue
        if front and cx > 0.0 and cx < 0.40: out.append(w)
        if (not front) and cx < 0.0 and cx > -0.55: out.append(w)
    return np.median(out) if out else float('nan')
lines.append("\nLEG THICKNESS, side view (median leg width at height, % of H)   ref -> model")
for front in (True, False):
    for yu in (0.06, 0.15, 0.24, 0.35, 0.45):
        r = leg_width(ref, ax_ref, gr_ref, H_ref, yu, front); m_ = leg_width(mod, ax_mod, gr_mod, H_mod, yu, front)
        lines.append(f"  {'fore' if front else 'hind'} leg at {yu*100:>3.0f}% H   {r*100:5.1f} -> {m_*100:5.1f}   err {100*(m_-r):+5.1f}")

# ---- silhouette IoU on the upper body (above 40% H) after alignment
def warp_unit(m, ax, gr, H, W=1600, Hh=1000, ppu=600.0):
    # canvas: x unit from -0.7..1.0 ; y unit 0..1.2
    M = np.float32([[ppu / H, 0, ppu * 0.7 - ax * ppu / H], [0, ppu / H, ppu * 1.2 - gr * ppu / H]])
    return cv2.warpAffine(m.astype(np.uint8) * 255, M, (int(ppu * 1.7), int(ppu * 1.25)), flags=cv2.INTER_NEAREST) > 127
A, B = warp_unit(ref, ax_ref, gr_ref, H_ref), warp_unit(mod, ax_mod, gr_mod, H_mod)
ppu = 600.0
cut = int(ppu * 1.2 - 0.42 * ppu)
ub_iou = (A[:cut] & B[:cut]).sum() / max((A[:cut] | B[:cut]).sum(), 1)
full_iou = (A & B).sum() / (A | B).sum()
lines.append(f"\nSILHOUETTE IoU: upper body (above 42% H) {ub_iou*100:.1f}%   full body {full_iou*100:.1f}% (legs are in a different pose in the photo, so full-body is pessimistic)")

# ---- overlay
ov = np.zeros(A.shape + (3,), np.uint8)
ov[A & ~B] = (60, 60, 255)      # reference only  (red)
ov[B & ~A] = (255, 200, 40)     # model only      (cyan-blue)
ov[A & B] = (200, 200, 200)     # both
for k, p in REF_LM.items():
    u = to_unit(p, ax_ref, gr_ref, H_ref); cv2.circle(ov, (int(ppu * 0.7 + u[0] * ppu), int(ppu * 1.2 - u[1] * ppu)), 6, (0, 0, 255), 2)
for k, p in MOD_LM.items():
    u = to_unit(p, ax_mod, gr_mod, H_mod); cv2.circle(ov, (int(ppu * 0.7 + u[0] * ppu), int(ppu * 1.2 - u[1] * ppu)), 6, (255, 128, 0), 2)
cv2.putText(ov, "red = reference photo only, blue = model only, grey = overlap", (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
cv2.imwrite(os.path.join(outdir, "overlay_side.png"), ov)

worst.sort(reverse=True)
lines.append("\nBIGGEST ERRORS (regions, by rms %H): " + ", ".join(f"{k} {v:.1f}" for k, v in sorted(region_err.items(), key=lambda kv: -kv[1])))
txt = "\n".join(lines)
open(os.path.join(outdir, "report.txt"), "w").write(txt)
print(txt)

# ---- landmark comparison sheet: reference photo (flipped) beside the clay, both normalised to H and the hump apex
def frame_img(img, ax, gr, H, bg):
    ppu = 560.0
    M = np.float32([[ppu / H, 0, ppu * 0.7 - ax * ppu / H], [0, ppu / H, ppu * 1.2 - gr * ppu / H]])
    return cv2.warpAffine(img, M, (int(ppu * 1.7), int(ppu * 1.25)), flags=cv2.INTER_AREA, borderValue=bg), ppu
photo = cv2.imread("/home/user/work/refs/Domestic_Dromedary_Merzouga_jpg.jpg")[:, ::-1].copy()
clay = cv2.imread(os.path.join(os.path.dirname(mod_mask_p), "clay_side.png"))
A_img, ppu = frame_img(photo, ax_ref, gr_ref, H_ref, (236, 236, 236))
B_img, _ = frame_img(clay, ax_mod, gr_mod, H_mod, (236, 236, 236))
for img, LM, ax, gr, H, col in ((A_img, REF_LM, ax_ref, gr_ref, H_ref, (0, 0, 220)), (B_img, MOD_LM, ax_mod, gr_mod, H_mod, (200, 100, 0))):
    for k, p in LM.items():
        u = to_unit(p, ax, gr, H); c = (int(ppu * 0.7 + u[0] * ppu), int(ppu * 1.2 - u[1] * ppu))
        cv2.circle(img, c, 7, col, 2); cv2.putText(img, k, (c[0] + 9, c[1] - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.45, col, 1, cv2.LINE_AA)
    for yy, lab in ((0.0, "ground"), (1.0, "hump apex height"), (0.5, "50%")):
        y = int(ppu * 1.2 - yy * ppu); cv2.line(img, (0, y), (img.shape[1], y), (150, 150, 150), 1); cv2.putText(img, lab, (4, y - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (110, 110, 110), 1)
cv2.putText(A_img, "REFERENCE PHOTO (mirrored)", (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 0, 0), 2)
cv2.putText(B_img, "CLAY MODEL (same scale, same anchors)", (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 0, 0), 2)
sheet = np.hstack([A_img, B_img])
cv2.imwrite(os.path.join(outdir, "landmark_comparison.png"), sheet)
