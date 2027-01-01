"""The camel, second pass: a dromedary standing, sculpted for detail (numpy only) and meshed with tools/sdf.py.
Shape and proportions after a reference photograph and the standard dromedary: hump top 2.1 m, belly 1.1 m above the ground (legs as long as the body is deep), a slender S-necked
neck that carries a small, refined head at the height of the hump, knees with callosities, a sternal pad, hocks, broad two-toed pads, a thin tail with a tuft, curly wool on hump, shoulder and haunch.
Metres; x forward, y up, z to its right. python tools/camel2.py [cell] -> tools/_clay/camel2.bin (+ .json)"""
import os, sys, time, json
os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from sdf import *
A = lambda *v: np.array(v, F)
CELL = float(sys.argv[1]) if len(sys.argv) > 1 else 0.02
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
R_ = np.random.default_rng(7); DIR = R_.normal(size=(24, 3)).astype(F); DIR /= np.linalg.norm(DIR, axis=1, keepdims=True); PH = (R_.random(24)*6.283).astype(F)
def wob(P, f, n=4, s=0):
    o = 0
    for i in range(n): j = (s*n+i) % 24; o = o+np.sin((P@DIR[j])*f*(.7+.23*i)+PH[j])
    return o/(n*.62)
def Q(P): return np.stack([P[..., 0], P[..., 1], np.abs(P[..., 2])], -1)
def X(P, c, r): return ell(P, c, r)

# ------------------------------------------------------------------ trunk: a loft of rounded sections, the hump, the withers and the belly
BX = np.array([-1.20, -1.08, -.88, -.58, -.24, .12, .44, .70, .88, 1.00, 1.08], F)
TOP = np.array([1.38, 1.47, 1.52, 1.51, 1.50, 1.52, 1.58, 1.58, 1.54, 1.50, 1.44], F)
BOT = np.array([1.40, 1.25, 1.18, 1.12, 1.08, 1.07, 1.04, 1.06, 1.15, 1.27, 1.36], F)
HW = np.array([.09, .17, .23, .26, .27, .27, .27, .25, .20, .15, .09], F)
def barrel(P):
    x = P[..., 0]; top, bot, hw = np.interp(x, BX, TOP), np.interp(x, BX, BOT), np.interp(x, BX, HW); c, a = (top+bot)/2, np.maximum((top-bot)/2, .03)
    k = (np.abs((P[..., 1]-c)/a)**2.3+np.abs(P[..., 2]/hw)**2.2+1e-9)**(1/2.25); d = (k-1)*np.minimum(a, hw)*.9
    return smax(d, np.abs(x+.06)-1.19, .08)
def hump(P):
    h = smin(X(P, (-.18, 1.78, 0), (.44, .36, .25)), X(P, (.06, 1.74, 0), (.36, .31, .24)), .14)
    return smin(h, X(P, (.55, 1.56, 0), (.30, .20, .22)), .20)                              # the withers
def belly(P): return X(P, (.42, 1.16, 0), (.38, .20, .23))
def sternum(P): return X(Q(P), (.62, 1.03, 0), (.20, .060, .12))                                # the callosity under the chest
def rump(P):
    q = Q(P); return smin(X(q, (-.90, 1.42, .10), (.28, .24, .15)), X(q, (-1.04, 1.50, .04), (.15, .16, .12)), .1)
# the neck: an S, thick at the shoulder, slim at the head
NECK = [((.70, 1.48, 0), .28), ((.90, 1.55, 0), .215), ((1.08, 1.66, 0), .165), ((1.26, 1.82, 0), .130), ((1.44, 1.98, 0), .108), ((1.56, 2.09, 0), .096)]
def neck(P): return smin(chain(P*A(1, 1, 1.1), [(A(*c)*A(1, 1, 1.1), r) for c, r in NECK], .05), X(P, (.84, 1.32, 0), (.26, .26, .17)), .26)

# ------------------------------------------------------------------ the head, in a frame of its own: x along the muzzle (forward and down), y up
HO = A(1.64, 2.12, 0); TH = np.deg2rad(-34); HS = .85
def hf(P):
    c, s = np.cos(TH), np.sin(TH); d = P-HO; q = np.stack([d[..., 0]*c+d[..., 1]*s, -d[..., 0]*s+d[..., 1]*c, d[..., 2]], -1)/HS; return np.stack([q[..., 0], q[..., 1], np.abs(q[..., 2])], -1)
def head(P):
    q = hf(P)
    skull = X(q, (.10, .02, 0), (.185, .115, .098)); brow = X(q, (.15, .075, .075), (.085, .03, .045)); cheek = X(q, (.13, -.065, .05), (.12, .075, .052))
    bridge = cone(q, A(.22, .035, 0), A(.50, -.020, 0), .075, .068)                              # the long Roman nose
    muz = X(q, (.40, -.025, 0), (.19, .088, .074)); lipU = X(q, (.53, -.050, 0), (.09, .078, .076)); lipU2 = X(q, (.57, -.088, .035), (.05, .045, .045))
    jaw = cone(q*A(1, 1.12, 1), A(.14, -.12, 0), A(.46, -.115, 0), .062, .040); chin = X(q, (.50, -.118, 0), (.040, .036, .036))
    d = smin(smin(skull, bridge, .06), smin(muz, jaw, .05), .05); d = smin(d, smin(smin(lipU, lipU2, .02), chin, .03), .04); d = smin(d, smin(brow, cheek, .04), .035)
    d = d+.005*np.exp(-((q[..., 1]+.088+.05*(q[..., 0]-.4)**2)/.010)**2)*st(q[..., 0], .10, .22)*(1-st(q[..., 0], .52, .58))                       # the line of the mouth
    d = d+.012*np.exp(-(((q[..., 0]-.53)**2+(q[..., 1]-.0)**2+(q[..., 2]-.045)**2)/.018**2))                           # nostril dimple

    d = smax(d, -X(q, (.075, .047, .094), (.050, .036, .020)), .008)                                # hollow round the eye
    eye = X(q, (.078, .052, .084), (.034, .034, .027)); lid = torus(q, A(.078, .052, .078), A(0, 0, 1), .040, .0085)
    d = smin(d, eye, .012); d = smin(d, lid, .006)
    ear = chain(q, [(A(-.040, .105, .060), .040), (A(-.066, .150, .080), .034), (A(-.076, .185, .088), .024)], .02)
    return smin(d, ear, .03)*HS

# ------------------------------------------------------------------ legs, mirrored at z = 0: each leg stands at z = .205 (hind) and .19 (fore)
def pad(q, c, big=1.):                                                                                 # a broad cushion with two toes, a cleft and small nails
    x, y, z = c; d = None
    for s in (1, -1):
        t = X(q, (x+.015, y+.004, z+s*.040), (.105*big, .042*big, .048*big)); d = t if d is None else smin(d, t, .012)
    nail = None
    for s in (1, -1):
        n = X(q, (x+.105*big, y-.004, z+s*.043), (.020, .016, .024)); nail = n if nail is None else smin(nail, n, .004)
    d = smax(d, -X(q, (x+.06, y+.02, z), (.12, .06, .004)), .008)                                    # the cleft between the toes
    return smin(d, X(q, (x-.04, y+.03, z), (.07*big, .045*big, .07)), .03), nail
def hind(P):
    q = Q(P); z = .17; d = X(q, (-.80, 1.32, z), (.28, .34, .125))                               # thigh
    d = smin(d, X(q, (-.52, 1.14, z), (.11, .13, .085)), .08)                                       # stifle
    d = smin(d, chain(q, [(A(-.55, 1.12, z), .125), (A(-.90, .66, z-.005), .064)], .03), .05)       # gaskin
    d = smin(d, X(q, (-.97, .60, z-.01), (.064, .085, .054)), .03); d = smin(d, X(q, (-1.02, .64, z-.01), (.038, .065, .038)), .02)       # hock and its point
    d = smin(d, chain(q, [(A(-.965, .59, z-.01), .060), (A(-.925, .21, z), .048)], .02), .03)        # cannon
    d = smin(d, X(q, (-.915, .19, z), (.060, .062, .055)), .02); d = smin(d, chain(q, [(A(-.915, .19, z), .050), (A(-.885, .085, z), .053)], .02), .02)
    p, n = pad(q, A(-.845, .036, z)); return smin(d, p, .015), n
def fore(P):
    q = Q(P); z = .17; d = X(q, (.62, 1.28, z), (.25, .32, .115))                                   # shoulder and arm
    d = smin(d, X(q, (.42, 1.05, z), (.10, .10, .08)), .06)                                    # elbow
    d = smin(d, chain(q, [(A(.46, .99, z), .105), (A(.67, .57, z), .066)], .03), .05)              # forearm
    d = smin(d, X(q, (.665, .555, z), (.068, .068, .058)), .03); d = smin(d, X(q, (.715, .545, z), (.036, .056, .048)), .02)          # knee and its callosity
    d = smin(d, chain(q, [(A(.67, .53, z), .058), (A(.70, .21, z), .048)], .02), .03)
    d = smin(d, X(q, (.715, .19, z), (.058, .060, .052)), .02); d = smin(d, chain(q, [(A(.715, .19, z), .048), (A(.745, .085, z), .052)], .02), .02)
    p, n = pad(q, A(.795, .036, z)); return smin(d, p, .015), n
def tail(P):
    d = chain(P, [(A(-1.14, 1.62, 0), .036), (A(-1.21, 1.46, 0), .028), (A(-1.25, 1.16, 0), .022), (A(-1.26, .86, 0), .018)], .02)
    return smin(d, X(P, (-1.265, .76, 0), (.040, .14, .040)), .05)                                    # the tuft

# ------------------------------------------------------------------ everything
def curl(P, d):                                                                                     # curly wool on the hump, shoulder and haunch; smooth belly, legs and neck
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; hump_ = st(y, 1.64, 1.90)*st(x, -1.02, -.82)*(1-st(x, .66, .86)); haunch = st(y, 1.22, 1.50)*st(-x, .50, .86)*.85; shoulder = st(x, .26, .46)*(1-st(x, .86, 1.0))*st(y, 1.22, 1.55)*(1-st(y, 1.62, 1.85))*.8
    m = np.clip(hump_+haunch+shoulder, 0, 1); clump = 1-np.abs(wob(P, 95, 8, 1)); tuft = 1-np.abs(wob(P, 230, 8, 2)); return d - m*(.010*clump*clump+.004*tuft)+m*.008
def body(P):
    d = smin(barrel(P), hump(P), .30); d = smin(d, belly(P), .16); d = smin(d, rump(P), .14); d = smin(d, sternum(P), .06); d = smin(d, neck(P), .17)
    h = head(P); d = smin(d, h, .035)
    return d
def surface(P):
    d = body(P); hd, hn = hind(P); fd, fn = fore(P); d = smin(d, hd, .075); d = smin(d, fd, .08); d = smin(d, tail(P), .04)
    d = curl(P, d)
    return d
def nails(P): return np.minimum(hind(P)[1], fore(P)[1])
def everything(P): return np.minimum(surface(P), nails(P)+.0)

if __name__ == '__main__':
    t0 = time.time(); V, T = mesh(everything, (-1.36, -.02, -.42), (2.34, 2.52, .42), CELL); V, T = compact(V, T); print('mesh', len(V), len(T), f'{time.time()-t0:.1f}s', flush=True)
    g = grad(everything, V, CELL*.6); Nn = g.astype(F)
    os.makedirs(os.path.join(os.path.dirname(__file__), '_clay'), exist_ok=True); out = os.path.join(os.path.dirname(__file__), '_clay', 'camel2')
    open(out+'.bin', 'wb').write(V.astype(F).tobytes()+Nn.tobytes()+T.astype(np.uint32).tobytes()); json.dump(dict(n=len(V), f=len(T), cell=CELL), open(out+'.json', 'w')); print('wrote', out, f'{time.time()-t0:.1f}s')
