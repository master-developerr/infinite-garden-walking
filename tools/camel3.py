"""The camel, third pass: proportions measured from the reference photograph (dromedary standing, belly clearance 52% of hump height,
a deep ribcage, a trunk only 0.7x as long as the camel is tall, the neck running forward from the chest before it climbs to the head).
Smooth anatomy only: no fur on the mesh (the hair is grown in Blender, tools/camel_blender.py).
Metres; x forward, y up, z to its right; feet on y = 0.   python3 tools/camel3.py [cell] -> tools/_clay/camel3.bin/.json"""
import os, sys, time, json
os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from sdf import *
A = lambda *v: np.array(v, F)
CELL = float(sys.argv[1]) if len(sys.argv) > 1 else 0.012
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def Q(P): return np.stack([P[..., 0], P[..., 1], np.abs(P[..., 2])], -1)
def X(P, c, r): return ell(P, c, r)
def limb(P, pts, k=.03, zs=1.0):                                                                    # a tapered chain, a little flatter across than along
    S = A(1, 1, zs); return chain(P*S, [(A(*c)*S, r) for c, r in pts], k)

# ------------------------------------------------------------------ the trunk: a loft of rounded sections, the hump and the belly
BX = np.array([-1.02, -.90, -.62, -.30, 0.00, .28, .48, .64], F)
TOP = np.array([1.54, 1.67, 1.71, 1.70, 1.68, 1.66, 1.62, 1.52], F)
BOT = np.array([1.38, 1.26, 1.15, 1.09, 1.07, 1.09, 1.12, 1.22], F)
HW = np.array([.14, .24, .285, .30, .30, .29, .26, .17], F)
def barrel(P):
    x = P[..., 0]; top, bot, hw = np.interp(x, BX, TOP), np.interp(x, BX, BOT), np.interp(x, BX, HW); c, a = (top+bot)/2, np.maximum((top-bot)/2, .03)
    k = (np.abs((P[..., 1]-c)/a)**2.4+np.abs(P[..., 2]/hw)**2.3+1e-9)**(1/2.35); d = (k-1)*np.minimum(a, hw)*.9
    return smax(d, np.abs(x+.19)-.835, .10)
def hump(P):                                                                                        # one organic hump, long and low at the front, steeper behind
    h = smin(X(P, (-.34, 1.80, 0), (.40, .29, .245)), X(P, (-.04, 1.73, 0), (.40, .20, .235)), .22)
    h = smin(h, X(P, (-.68, 1.74, 0), (.26, .20, .24)), .20)
    return smin(h, X(P, (.30, 1.63, 0), (.30, .13, .20)), .22)                               # the withers, easing into the neck
def belly(P): return smin(X(P, (-.20, 1.25, 0), (.52, .20, .275)), X(P, (-.55, 1.30, 0), (.26, .17, .22)), .2)
def chest(P): return smin(X(P, (.50, 1.28, 0), (.24, .27, .22)), X(Q(P), (.46, 1.00, 0), (.19, .055, .11)), .08)     # brisket and the sternal pad
def rump(P):
    q = Q(P); r = smin(X(q, (-.80, 1.50, .13), (.26, .27, .17)), X(q, (-.93, 1.54, .06), (.15, .18, .13)), .12)
    return smin(r, X(q, (-.74, 1.22, .15), (.16, .16, .11)), .15)                           # the buttock and the stifle fold
NECK = [((.46, 1.46, 0), .26), ((.68, 1.41, 0), .205), ((.90, 1.40, 0), .170), ((1.10, 1.47, 0), .150), ((1.27, 1.61, 0), .138), ((1.40, 1.77, 0), .126), ((1.47, 1.90, 0), .115)]
def neck(P): return chain(P*A(1, 1, 1.12), [(A(*c)*A(1, 1, 1.12), r) for c, r in NECK], .16)

# ------------------------------------------------------------------ the head, in a frame of its own: x along the muzzle, y up (origin at the poll)
HO = A(1.40, 1.99, 0); TH = np.deg2rad(-12)
def hf(P):
    c, s = np.cos(TH), np.sin(TH); d = P-HO; q = np.stack([d[..., 0]*c+d[..., 1]*s, -d[..., 0]*s+d[..., 1]*c, d[..., 2]], -1); return np.stack([q[..., 0], q[..., 1], np.abs(q[..., 2])], -1)
EYE = (.158, .052, .088); HSX, HSY = .90, 1.12
def head(P):
    q = hf(P)/A(HSX, HSY, HSY); X_, Y_, Z_ = q[..., 0], q[..., 1], q[..., 2]
    skull = X(q, (.085, .012, 0), (.150, .115, .094)); brow = smin(X(q, (.158, .078, .066), (.060, .026, .040)), X(q, (.20, .070, 0), (.09, .035, .06)), .03)
    nose = smin(cone(q, A(.20, .045, 0), A(.50, -.005, 0), .066, .058), X(q, (.34, .040, 0), (.13, .030, .042)), .05)                 # the straight, slightly Roman bridge
    muz = cone(q*A(1, 1.12, 1), A(.26, -.015*1.12, 0), A(.48, -.035*1.12, 0), .074, .068)
    lip = X(q, (.525, -.052, 0), (.066, .056, .068)); lip2 = X(q, (.51, -.088, .026), (.05, .032, .038))                              # the upper lip hangs over the lower
    jaw = cone(q*A(1, 1.12, 1), A(.15, -.112*1.12, 0), A(.44, -.100*1.12, 0), .056, .040); chin = X(q, (.46, -.108, 0), (.04, .03, .036)); cheek = X(q, (.17, -.068, .060), (.105, .075, .046))
    d = smin(smin(skull, nose, .07), smin(muz, jaw, .05), .06); d = smin(d, smin(smin(lip, lip2, .025), chin, .03), .04); d = smin(d, smin(brow, cheek, .05), .045)
    ym = -.086-.060*(X_-.50)**2*3.0                                                                                                # the line of the mouth: curves down towards the cheek
    d = d+.0075*np.exp(-((Y_-ym)/.0065)**2)*st(X_, .14, .24)*(1-st(X_, .575, .62))
    d = d+.0060*np.exp(-((Z_-.001)/.0042)**2)*st(X_, .55, .60)*st(Y_, -.095, -.07)*(1-st(Y_, -.02, .02))                            # the philtrum, the split of the upper lip
    nos = X(q, (.563, -.020, .033), (.026, .010, .011)); d = smax(d, -nos, .006)                                                      # the nostril slit
    d = d+.0060*np.exp(-(((X_-.48)**2+(Y_-.008)**2+(Z_-.052)**2)/.016**2))                                                           # the dimple above the nostril
    d = smax(d, -X(q, EYE, (.036, .029, .024)), .007)                                                                                # the socket
    lid = torus(q, A(*EYE), A(0, 0, 1), .045, .0095); d = smin(d, lid, .008)
    ear = smin(X(q, (-.006, .160, .066), (.032, .062, .038)), X(q, (-.004, .108, .060), (.04, .05, .04)), .03); 
    return smin(d, ear, .03)*HSX

# ------------------------------------------------------------------ the feet: broad, two toes, a cleft, small dark nails, then the fetlock and the leg
def foot(q, x, z, y0=.0, toe=1.12):
    d = None
    for s in (1, -1):
        t = smin(X(q, (x+.045*toe, y0+.036, z+s*.046), (.138, .043, .058)), X(q, (x-.025, y0+.054, z+s*.042), (.10, .065, .056)), .03)
        n = X(q, (x+.160*toe, y0+.020, z+s*.047), (.020, .018, .030)); t = smin(t, n, .004); d = t if d is None else smin(d, t, .01)
    d = smax(d, -X(q, (x+.12, y0+.05, z), (.12, .06, .0025)), .006)
    return smin(d, X(q, (x-.04, y0+.07, z), (.075, .07, .08)), .035)
def hind(P):
    q = Q(P); z = .150
    d = limb(q, [((-.74, 1.30, z), .160), ((-.70, 1.10, z), .135), ((-.84, .80, z-.005), .074)], .05, 1.1)                                           # thigh and gaskin
    d = smin(d, X(q, (-.70, 1.10, z+.04), (.044, .066, .026)), .02)                                                                                        # the callus on the stifle
    d = smin(d, limb(q, [((-.86, .80, z-.01), .076), ((-.93, .79, z-.01), .052)], .03), .04)                                                              # the hock and the point of it
    d = smin(d, limb(q, [((-.86, .79, z-.005), .066), ((-.80, .26, z+.002), .056)], .03, 1.15), .035)                                                    # the cannon, a flat cord behind
    d = smin(d, limb(q, [((-.80, .26, z+.002), .056), ((-.77, .15, z+.003), .064), ((-.75, .09, z+.003), .058)], .03), .02)                              # the fetlock and the pastern
    return smin(d, foot(q, -.74, z+.003), .02)
def fore(P):
    q = Q(P); z = .165
    d = smin(X(q, (.41, 1.38, z+.03), (.25, .31, .115)), limb(q, [((.35, 1.24, z+.01), .135), ((.40, 1.08, z), .112), ((.55, .59, z), .074)], .05, 1.1), .08)       # shoulder, elbow and forearm
    d = smin(d, smin(X(q, (.565, .585, z), (.07, .075, .062)), X(q, (.60, .562, z), (.030, .06, .05)), .02), .035)                                         # the carpus and its callus
    d = smin(d, limb(q, [((.56, .57, z), .064), ((.58, .27, z), .057)], .03, 1.15), .035)
    d = smin(d, limb(q, [((.58, .27, z), .057), ((.585, .16, z), .066), ((.59, .09, z), .060)], .03), .02)
    return smin(d, foot(q, .60, z), .02)
def tail(P): return limb(P, [((-1.00, 1.53, 0), .040), ((-1.06, 1.38, 0), .032), ((-1.09, 1.18, 0), .028), ((-1.10, 1.02, 0), .026)], .03)

# ------------------------------------------------------------------ everything
def surface(P):
    d = smin(barrel(P), hump(P), .32); d = smin(d, belly(P), .20); d = smin(d, rump(P), .16); d = smin(d, chest(P), .12); d = smin(d, neck(P), .20); d = smin(d, head(P), .04)
    d = smin(d, hind(P), .09); d = smin(d, fore(P), .09); return smin(d, tail(P), .05)

if __name__ == '__main__':
    HEADONLY = os.environ.get('HEAD')
    t0 = time.time(); fn, lo, hi = (head, (1.20, 1.60, -.20), (2.15, 2.35, .20)) if HEADONLY else (surface, (-1.30, -.02, -.40), (2.10, 2.32, .40)); V, T = mesh(fn, lo, hi, CELL); V, T = compact(V, T); print('mesh', len(V), len(T), f'{time.time()-t0:.1f}s', flush=True)
    N = grad(fn, V, CELL*.6).astype(F)
    os.makedirs(os.path.join(os.path.dirname(__file__), '_clay'), exist_ok=True); out = os.path.join(os.path.dirname(__file__), '_clay', 'head3' if HEADONLY else 'camel3')
    open(out+'.bin', 'wb').write(V.astype(F).tobytes()+N.tobytes()+T.astype(np.uint32).tobytes()); json.dump(dict(n=len(V), f=len(T), cell=CELL), open(out+'.json', 'w')); print('wrote', out, f'{time.time()-t0:.1f}s')
