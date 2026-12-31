"""The camel: a one-humped dromedary, sculpted as distance volumes (numpy only), meshed with the surface-nets mesher of tools/sdf.py,
and hung on 31 bones for js/camel.js. Metres, rest pose, standing; x = forward, y up, z = its right (the side the camera sees).
python tools/camel.py [cell] -> models/camel-<hash>.bin.gz (and prints the name for js/camel.js)

What is built after a real dromedary: withers 1.8 m, hump top 2.15 m, barrel 0.58 m wide, neck an S that carries the head at 2.6 m, legs of four bones each
(forelimb: humerus, radius+ulna, metacarpus, phalanges; hind limb: femur, tibia, metatarsus, phalanges), a broad two-toed pad instead of a hoof, a sternal callosity
and knee callosities, a split upper lip, small round ears, a long tail with a tuft."""
import os, sys, time, json, gzip, hashlib
os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from sdf import *
A = lambda *v: np.array(v, F)
CELL = float(sys.argv[1]) if len(sys.argv) > 1 else 0.016
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
R_ = np.random.default_rng(11); DIR = R_.normal(size=(16, 3)).astype(F); DIR /= np.linalg.norm(DIR, axis=1, keepdims=True); PH = (R_.random(16)*6.283).astype(F)
def wob(P, f, n=4, s=0):
    o = 0
    for i in range(n): j = (s*n+i) % 16; o = o+np.sin((P@DIR[j])*f*(.7+.23*i)+PH[j])
    return o/(n*.62)
def sq(P, k=(1, 1, 1)): return P*A(*k)

# ------------------------------------------------------------------ the skeleton: name, parent, joint (head of the bone), and the point the bone aims at
HZ, FZ = .20, .19                                                     # how far from the middle the legs stand
JOINT = {'Pelvis': (-.85, 1.55, 0), 'Spine': (-.15, 1.60, 0), 'Chest': (.55, 1.62, 0), 'Hump': (-.15, 1.90, 0),
  'Neck1': (.98, 1.64, 0), 'Neck2': (1.18, 1.86, 0), 'Neck3': (1.38, 2.06, 0), 'Neck4': (1.54, 2.21, 0), 'Head': (1.64, 2.30, 0), 'Jaw': (1.80, 2.25, 0), 'EarR': (1.62, 2.46, .075), 'EarL': (1.62, 2.46, -.075),
  'Tail1': (-1.25, 1.66, 0), 'Tail2': (-1.34, 1.38, 0), 'Tail3': (-1.39, 1.10, 0)}
for S, k in (('R', 1), ('L', -1)):
    JOINT.update({'Femur'+S: (-.88, 1.42, HZ*k), 'Tibia'+S: (-.52, 1.00, HZ*k), 'Meta'+S: (-.98, .58, HZ*k), 'Phal'+S: (-.88, .17, HZ*k),
                  'Humerus'+S: (.80, 1.40, FZ*k), 'Radius'+S: (.56, 1.04, FZ*k), 'Carpus'+S: (.70, .55, FZ*k), 'PhalF'+S: (.80, .17, FZ*k)})
TIP = {'Pelvis': 'Spine', 'Spine': 'Chest', 'Chest': 'Neck1', 'Hump': (-.15, 2.12, 0), 'Neck1': 'Neck2', 'Neck2': 'Neck3', 'Neck3': 'Neck4', 'Neck4': 'Head', 'Head': (2.20, 2.08, 0), 'Jaw': (2.18, 2.03, 0), 'EarR': (1.58, 2.62, .108), 'EarL': (1.58, 2.62, -.108),
  'Tail1': 'Tail2', 'Tail2': 'Tail3', 'Tail3': (-1.40, .84, 0)}
for S, k in (('R', 1), ('L', -1)): TIP.update({'Femur'+S: 'Tibia'+S, 'Tibia'+S: 'Meta'+S, 'Meta'+S: 'Phal'+S, 'Phal'+S: (-.78, .03, HZ*k), 'Humerus'+S: 'Radius'+S, 'Radius'+S: 'Carpus'+S, 'Carpus'+S: 'PhalF'+S, 'PhalF'+S: (.89, .03, FZ*k)})
PARENT = {'Pelvis': None, 'Spine': 'Pelvis', 'Chest': 'Spine', 'Hump': 'Spine', 'Neck1': 'Chest', 'Neck2': 'Neck1', 'Neck3': 'Neck2', 'Neck4': 'Neck3', 'Head': 'Neck4', 'Jaw': 'Head', 'EarR': 'Head', 'EarL': 'Head', 'Tail1': 'Pelvis', 'Tail2': 'Tail1', 'Tail3': 'Tail2'}
for S in 'RL': PARENT.update({'Femur'+S: 'Pelvis', 'Tibia'+S: 'Femur'+S, 'Meta'+S: 'Tibia'+S, 'Phal'+S: 'Meta'+S, 'Humerus'+S: 'Chest', 'Radius'+S: 'Humerus'+S, 'Carpus'+S: 'Radius'+S, 'PhalF'+S: 'Carpus'+S})
NAMES = list(JOINT); BI = {n: i for i, n in enumerate(NAMES)}
HEAD_ = {n: A(*JOINT[n]) for n in NAMES}; TAIL_ = {n: HEAD_[TIP[n]] if isinstance(TIP[n], str) else A(*TIP[n]) for n in NAMES}
# how far each bone holds the skin round it (a bone gets no say beyond this)
REACH = {'Pelvis': .34, 'Spine': .34, 'Chest': .34, 'Hump': .26, 'Neck1': .20, 'Neck2': .16, 'Neck3': .14, 'Neck4': .13, 'Head': .20, 'Jaw': .075, 'EarR': .045, 'EarL': .045, 'Tail1': .05, 'Tail2': .045, 'Tail3': .06}
for S in 'RL': REACH.update({'Femur'+S: .17, 'Tibia'+S: .10, 'Meta'+S: .06, 'Phal'+S: .09, 'Humerus'+S: .15, 'Radius'+S: .10, 'Carpus'+S: .06, 'PhalF'+S: .09})

# ------------------------------------------------------------------ the body
BX = np.array([-1.32, -1.18, -.98, -.72, -.42, -.10, .22, .52, .76, .96, 1.10], F)
TOP = np.array([1.60, 1.74, 1.80, 1.78, 1.80, 1.82, 1.84, 1.87, 1.80, 1.70, 1.58], F)
BOT = np.array([1.50, 1.38, 1.27, 1.17, 1.10, 1.08, 1.08, 1.10, 1.15, 1.26, 1.42], F)
HW = np.array([.12, .21, .27, .30, .31, .31, .305, .30, .28, .225, .14], F)
def barrel(P):
    x = P[..., 0]; top, bot, hw = np.interp(x, BX, TOP), np.interp(x, BX, BOT), np.interp(x, BX, HW); c, a = (top+bot)/2, (top-bot)/2
    k = (np.abs((P[..., 1]-c)/a)**2.4+np.abs(P[..., 2]/hw)**2.3+1e-9)**(1/2.35); d = (k-1)*np.minimum(a, hw)*.9
    return smax(d, np.abs(x-.0)-1.34, .06)
def hump(P): return ell(P, (-.14, 1.96, 0), (.54, .38, .26))
def tube(P, pts, rr, k=.03, z=1.): return chain(sq(P, (1, 1, z)), [(A(*c)*A(1, 1, z), r) for c, r in zip(pts, rr)], k)
NECK = [(.92, 1.60), (1.10, 1.80), (1.30, 1.99), (1.47, 2.15), (1.61, 2.27)]; NR = [.31, .27, .225, .19, .16]
def neck(P): return tube(P, [(x, y, 0) for x, y in NECK], NR, .06, 1.22)
def head_frame(P):                                                    # the head's own frame: x along the muzzle (pointing forward and down), y up
    th = np.deg2rad(-30); c, s = np.cos(th), np.sin(th); o = A(1.68, 2.34, 0); d = P-o
    return np.stack([d[..., 0]*c+d[..., 1]*s, -d[..., 0]*s+d[..., 1]*c, d[..., 2]], -1)/1.2
def headp(P):
    q = head_frame(P); a = np.abs(q[..., 2]); qq = np.stack([q[..., 0], q[..., 1], a], -1)
    skull = ell(qq, (.10, .03, 0), (.21, .135, .115)); brow = ell(qq, (.15, .085, .08), (.085, .04, .07))
    muz = cone(qq*A(1, 1.1, 1), A(.24, -.03, 0), A(.55, -.05, 0), .098, .083); lip = ell(qq, (.55, -.05, 0), (.085, .072, .092)); lip2 = ell(qq, (.58, -.075, .03), (.055, .05, .05))
    jaw = cone(qq*A(1, 1.15, 1), A(.16, -.125, 0), A(.50, -.12, 0), .072, .056)
    d = smin(smin(smin(skull, muz, .07), smin(lip, lip2, .02), .04), smin(jaw, brow, .03), .045)
    d = smax(d, -(ell(qq, (.43, -.082, 0), (.17, .0085, .095))), .012)                          # the mouth
    d = smax(d, -ell(qq, (.50, .012, .042), (.022, .016, .016)), .008)                           # nostrils
    d = smax(d, -ell(qq, (.575, -.026, 0), (.012, .05, .005)), .006)                             # the split of the lip
    eye = ell(qq, (.09, .06, .102), (.040, .040, .026)); return smin(d, eye, .02)
def ears(P):
    q = P.copy(); q[..., 2] = np.abs(q[..., 2]); return cone(q, A(1.61, 2.45, .075), A(1.575, 2.545, .100), .034, .024)
def throat(P):
    d = chain(sym(P), [(A(1.40, 1.80, 0), .045), (A(1.22, 1.62, 0), .075), (A(1.02, 1.38, 0), .085)], .05); return d+.012*wob(P, 30, 3, 2)
def tail(P): return chain(sq(P, (1, 1, 1)), [(A(-1.25, 1.66, 0), .05), (A(-1.34, 1.38, 0), .036), (A(-1.39, 1.10, 0), .030), (A(-1.40, .88, 0), .052), (A(-1.40, .80, 0), .045)], .03)
def sym(P): return np.stack([P[..., 0], P[..., 1], np.abs(P[..., 2])], -1)
HIND = [(A(-.88, 1.42, HZ), 0.226), (A(-.70, 1.24, HZ), 0.189), (A(-.52, 1.00, HZ), 0.153), (A(-.76, .80, HZ), 0.116), (A(-.98, .58, HZ), 0.095), (A(-.945, .38, HZ), 0.067), (A(-.90, .21, HZ), 0.062), (A(-.88, .17, HZ), 0.075)]
FORE = [(A(.80, 1.40, FZ), 0.202), (A(.68, 1.22, FZ), 0.164), (A(.56, 1.04, FZ), 0.137), (A(.63, .80, FZ), 0.107), (A(.70, .55, FZ), 0.088), (A(.745, .36, FZ), 0.064), (A(.78, .21, FZ), 0.059), (A(.80, .17, FZ), 0.073)]
def pad(P, x0, z):                                                    # the broad soft foot of a camel
    q = P-A(x0, 0, z); d = ell(q, (.050, .050, 0), (.112, .056, .066)); return smax(d, -q[..., 1]+.004, .016)
def legs(P):
    q = sym(P); h = chain(q, HIND, .035); f = chain(q, FORE, .035)
    h = smin(h, ell(q, (-.86, 1.28, HZ+.03), (.23, .28, .17)), .12); h = smin(h, ell(q, (-.78, .86, HZ), (.11, .22, .09)), .08)                                    # the muscle of the thigh
    f = smin(f, ell(q, (.74, 1.28, FZ+.04), (.19, .26, .15)), .10)
    f = smin(f, ell(q, (.74, .55, FZ), (.05, .075, .055))*1, .02)                                       # the knee
    return smin(smin(h, pad(q, -.88, HZ), .03), smin(f, pad(q, .80, FZ), .03), .02), q
def sternum(P): return ell(sym(P), (.78, 1.13, 0), (.19, .075, .14))
def body(P):
    q = sym(P); d = smin(smin(barrel(P), hump(P), .24), neck(P), .13)
    d = smin(d, tail(P), .02); d = smin(d, sternum(P), .07); d = smin(d, throat(P), .06); L, _ = legs(P); d = smin(d, L, .06)
    return smin(d, smin(headp(P), ears(P), .015), .05)
def fur(P): return body(P)+.0016*wob(P, 62, 3)+.0030*wob(P, 17, 2, 1)*st(P[..., 1], .55, 1.5)
# the saddle blanket, the seat, the halter and straps: thin skins that lie on the body
def blanket(P):
    x, y, z = P[..., 0], P[..., 1], np.abs(P[..., 2]); b = smin(barrel(P), hump(P), .24); edge = 1.13+.045*np.sin(x*21+z*3)+.02*np.sin(x*57)+.07*st(z, .24, .36)*0
    shell = np.abs(b-.026)-.014; return smax(smax(shell, edge-y, .006), np.maximum(x-.60, -x-.80), .006)
def seat(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = ell(P, (.42, 1.97, 0), (.30, .060, .21)); front = ell(P, (.68, 2.02, 0), (.05, .07, .09)); back = ell(P, (.16, 2.02, 0), (.06, .08, .19))
    return smin(smin(d, front, .04), back, .05)
def straps(P):
    x, y, z = P[..., 0], P[..., 1], np.abs(P[..., 2]); b = smin(barrel(P), hump(P), .24); shell = np.abs(b-.030)-.012
    girth = smax(smax(shell, np.abs(x-.30)-.038, .004), y-1.50, .004)                                   # round the belly
    breast = torus(P, (.98, 1.64, 0), (.62, .78, 0), .245, .013)
    return smin(girth, breast, .01)
def halter(P):
    q = head_frame(P); a = np.abs(q[..., 2]); qq = np.stack([q[..., 0], q[..., 1], a], -1); skin = headp(P); shell = np.abs(skin-.012)-.009
    band1 = np.abs(qq[..., 0]-.40)-.020; band2 = np.abs(qq[..., 0]-.02)-.018
    line = cone(qq, A(.40, -.04, 0), A(.04, .10, 0), .011, .011); line = np.minimum(line, cone(qq, A(.40, -.03, 0), A(.27, -.12, 0), .011, .011))
    m = np.minimum(np.minimum(band1, band2), line-.0); return smax(shell, np.where(a > .0, m, 9), .003)
def rings(P):
    q = head_frame(P); a = np.abs(q[..., 2]); qq = np.stack([q[..., 0], q[..., 1], a], -1); return torus(qq, A(.30, -.115, .097), A(0, 0, 1), .021, .0055)
def _z(P): return np.stack([P[..., 0], P[..., 1], np.abs(P[..., 2])], -1)
def bags(P):                                                           # a leather pouch on each side, with a flap
    Q = _z(P); b = ell(Q, (-.03, 1.22, .385), (.20, .20, .090)); f = ell(Q, (-.03, 1.38, .365), (.21, .08, .10)); return smin(b, f, .03)
def tassels(P):                                                        # red wool tassels along the hem and under the pouches
    Q = _z(P); d = np.full(P.shape[:-1], 9., F)
    for xs in np.linspace(-.62, .62, 8): d = np.minimum(d, chain(Q, [(A(xs, 1.14, .215), .017), (A(xs, 1.05, .23), .013), (A(xs, .97, .235), .009)], .01))
    for xs in (-.14, .10): d = np.minimum(d, chain(Q, [(A(xs, 1.06, .385), .02), (A(xs, .97, .39), .016), (A(xs, .88, .39), .011)], .012))
    return d
def tuft(P): return chain(P, [(A(-1.40, .94, 0), .055), (A(-1.41, .84, 0), .05), (A(-1.405, .76, 0), .03)], .02)

# kind of every point: where the colour comes from
FUR, BLANKET, SEAT, STRAP, HALTER, PAD, EYE, MOUTH, TUFT, MANE, NOSE = range(11)
def everything(P):
    d = fur(P); d = np.minimum(d, blanket(P)); d = np.minimum(d, seat(P)); d = np.minimum(d, straps(P)); d = np.minimum(d, halter(P)); d = np.minimum(d, rings(P)); d = np.minimum(d, tuft(P)); d = np.minimum(d, bags(P)); d = np.minimum(d, tassels(P)); return d

if __name__ == '__main__':
    t0 = time.time(); V, T = mesh(everything, (-1.52, -.02, -.45), (2.35, 2.95, .45), CELL); V, T = compact(V, T); print('mesh', len(V), len(T), f'{time.time()-t0:.1f}s', flush=True)
    N = normals(V, T)
    # ---- what each point is
    P = V; D = np.stack([fur(P), blanket(P)+.001, seat(P)+.001, straps(P)+.002, halter(P)+.001, rings(P)+.002, tuft(P)+.004, bags(P)+.0015, tassels(P)+.003], -1); k = D.argmin(-1); kind = np.zeros(len(V), np.uint8); kind[k == 1] = BLANKET; kind[k == 2] = SEAT; kind[k == 3] = STRAP; kind[k == 4] = HALTER; kind[k == 5] = HALTER; kind[k == 6] = TUFT; kind[k == 7] = SEAT; kind[k == 8] = TUFT
    q = sym(P); h = head_frame(P); hz = np.abs(h[..., 2]); hq = np.stack([h[..., 0], h[..., 1], hz], -1)
    furmask = kind == FUR
    kind[furmask & (P[..., 1] < .055)] = PAD
    kind[furmask & (ell(hq, (.09, .06, .102), (.052, .052, .040)) < 0)] = EYE
    kind[furmask & (ell(hq, (.43, -.082, 0), (.20, .017, .1)) < 0)] = MOUTH
    kind[furmask & (ell(hq, (.50, .012, .042), (.034, .026, .026)) < 0)] = NOSE
    kind[furmask & (ell(P, (-.15, 2.02, 0), (.40, .24, .19)) < 0) & (P[..., 1] > 2.12)] = MANE
    kind[furmask & (throat(P) < .004)] = MANE                     # the hair on the hump
    kind[furmask & (ell(P, (1.12, 1.82, 0), (.22, .30, .2)) < 0) & (P[..., 1] < 1.85) & (P[..., 0] > 1.0)] = MANE
    # ---- weights: a bone holds the skin within its reach; the nearer, the more. The leg bones only speak for their own side.
    nb = len(NAMES); C = np.full((len(V), nb), 9., F); span = np.zeros((len(V), nb), F)
    for i, n in enumerate(NAMES):
        a, b = HEAD_[n], TAIL_[n]; e = b-a; w = P-a; t = np.clip((w@e)/(e@e), 0, 1); d = np.linalg.norm(w-t[:, None]*e, axis=-1); C[:, i] = np.maximum(d-REACH[n], 0)+.25*d*d; span[:, i] = t
        if n[-1] in 'RL' and n[:-1] in ('Femur', 'Tibia', 'Meta', 'Phal', 'Humerus', 'Radius', 'Carpus', 'PhalF'):
            wrong = (P[:, 2] < -.04) if n[-1] == 'R' else (P[:, 2] > .04); C[wrong, i] += .6; C[(kind == BLANKET) | (kind == SEAT) | (kind == STRAP) | ((kind == TUFT) & (P[:, 0] > -1.2)), i] += 1.2
            if n[:-1] in ('Femur', 'Humerus'): C[:, i] += .22*(1-st(t, .0, .7))                                  # near the hip and shoulder the body is stronger than the leg
        if n[:3] == 'Ear': C[:, i] += .0
        if n == 'Jaw': C[:, i] += np.where((hq[:, 1] < -.065) & (hq[:, 0] > .10), 0, .5)
        if n[:3] == 'Ear' or n == 'Jaw': pass
        if n == 'Head': C[:, i] -= 0
    # the middle of the barrel is the body's, the head only near the skull and the jaw
    W = np.exp(-(C-C.min(1, keepdims=True))/.030); keep = np.argsort(-W, 1)[:, :4]; Wk = np.take_along_axis(W, keep, 1); Wk /= Wk.sum(1, keepdims=True)
    sk = keep.astype(np.uint8); sw = np.round(Wk*255).astype(np.uint8); sw[:, 0] += (255-sw.sum(1, dtype=np.int32)).astype(np.uint8)
    # ---- colour of every point: warm sand-cream fur, paler under the belly, darker on the hump and on the throat
    rng = np.random.default_rng(3); fl = wob(P, 38, 4, 2)*.5+.5; big = wob(P, 5, 3, 3)*.5+.5
    base = np.array([.74, .57, .37], F); belly = np.array([.85, .71, .51], F); dark = np.array([.56, .40, .27], F)
    low = st(-P[:, 1], -1.55, -1.15)
    col = base+(belly-base)*low[:, None]*.8; col = col*(.96+.06*fl[:, None])*(.97+.06*big[:, None])
    for m, c, a in ((MANE, A(.52, .37, .24), .85),): col[kind == m] = col[kind == m]*(1-a)+c*a
    col[kind == PAD] = A(.43, .33, .26); col[kind == EYE] = A(.03, .02, .02); col[kind == NOSE] = A(.20, .15, .13); col[kind == MOUTH] = A(.42, .30, .27); col[kind == TUFT] = A(.30, .20, .14)
    col[kind == SEAT] = A(.33, .17, .11); col[(kind == SEAT) & (P[:, 1] < 1.7)] = A(.62, .50, .34); col[(kind == TUFT) & (P[:, 0] > -1.2)] = A(.55, .08, .09); col[kind == STRAP] = A(.36, .13, .11); col[kind == HALTER] = A(.40, .15, .12)
    col[(kind == FUR) & (P[:, 0] > 1.55) & (P[:, 1] > 2.2)] *= .92                                         # the head a little warmer
    col[(kind == FUR) & ((np.abs(P[:, 0]-.55) < 0) )] *= 1
    col[(kind == FUR) & (P[:, 1] < .62)] *= A(.90, .86, .82)                                               # the lower legs are a little dirtier
    col = np.clip(col, 0, 1); rgbk = np.concatenate([np.round(col*255), kind[:, None]], 1).astype(np.uint8)
    # ---- write it
    bb = np.array([P.min(0), P.max(0)], F); q16 = np.round((P-bb[0])/(bb[1]-bb[0])*65535).astype(np.uint16); n8 = np.round(N*127).astype(np.int8); n8 = np.concatenate([n8, np.zeros((len(V), 1), np.int8)], 1)
    idx = T.astype(np.uint16 if len(V) < 65536 else np.uint32)
    head = dict(count=len(V), faces=len(T), box=bb.tolist(), index=idx.dtype.itemsize, bones=[dict(name=n, parent=PARENT[n], head=HEAD_[n].round(4).tolist(), tail=TAIL_[n].round(4).tolist()) for n in NAMES])
    hb = json.dumps(head).encode(); blob = b''.join([len(hb).to_bytes(4, 'little'), hb, q16.tobytes(), n8.tobytes(), rgbk.tobytes(), sk.tobytes(), sw.tobytes(), idx.tobytes()])
    z = gzip.compress(blob, 9); name = 'camel-'+hashlib.sha1(z).hexdigest()[:8]+'.bin.gz'; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for old in os.listdir(os.path.join(here, 'models')):
        if old.startswith('camel-'): os.remove(os.path.join(here, 'models', old))
    open(os.path.join(here, 'models', name), 'wb').write(z); print(name, len(z)//1024, 'KB', f'{time.time()-t0:.1f}s')
