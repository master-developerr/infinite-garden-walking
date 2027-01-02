"""The astronaut, sculpted as distance volumes and measured off the character sheet (tools/sheet.webp, read by tools/views.py). numpy only.
Metres; x = his right, y up, he faces -z. Only his right half is made; the browser mirrors it.
python tools/man.py [detail] -> reference/lab/man.npz (then tools/skin.py unfolds it, tools/paint.py paints it and tools/pack15.py packs it)"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); from sdf import *; from views import st
Q = float(sys.argv[1]) if len(sys.argv) > 1 and __name__ == '__main__' else 1.0
A = lambda *v: np.array(v, F)
ARMB, LEGB = ['Upper', 'Fore', 'Hand', 'A0', 'B0', 'A1', 'B1', 'A2', 'B2', 'A3', 'B3', 'Thumb', 'Tip'], ['Thigh', 'Shin', 'Foot', 'Toe']       # fingers 0 (little) to 3 (index), two bones each
BONES = ['Hips', 'Chest', 'Head']+[b+'R' for b in ARMB]+[b+'L' for b in ARMB]+[b+'R' for b in LEGB]+[b+'L' for b in LEGB]+['ClavR', 'BallR', 'ClavL', 'BallL']; bi = BONES.index; EASE = 1.
CLOTH, SHELL, DARK, GOLD, GREY, RED, METAL, PANEL = range(8)
J = {'Hips': A(0, 1.00, -.02), 'Chest': A(0, 1.17, -.01), 'Neck': A(0, 1.625, -.015), 'Shoulder': A(.222, 1.500, .004), 'Elbow': A(.306, 1.280, .004), 'Wrist': A(.357, 1.022, -.082), 'Hip': A(.112, .965, -.02), 'Knee': A(.167, .525, -.016), 'Ankle': A(.190, .125, .045)}
R_ = np.random.default_rng(5); DIR = R_.normal(size=(24, 3)).astype(F); DIR /= np.linalg.norm(DIR, axis=1, keepdims=True); PH = (R_.random(24)*6.283).astype(F)
def wob(P, f, s=0, n=5):
    o = 0
    for i in range(n): j = (s*n+i) % 24; o = o+np.sin((P@DIR[j])*f*(.7+.22*i)+PH[j])
    return o/(n*.62)
def sym(P): return np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
def seg(P, a, b): e = b-a; L = np.linalg.norm(e); return ((P-a)@(e/L))/L, L
def loft(P, tab, p=2.):                                         # sections stacked over the height: y, middle x, half width, middle z, half depth
    t = np.array(tab, F)[::-1]; y = P[..., 1]; f = lambda i: (np.interp(y-.012, t[:, 0], t[:, i])+np.interp(y, t[:, 0], t[:, i])+np.interp(y+.012, t[:, 0], t[:, i])).astype(F)/3; rx, rz = f(2), f(4)
    k = (np.abs((P[..., 0]-f(1))/rx)**p+np.abs((P[..., 2]-f(3))/rz)**p+1e-9)**(1/p); return (k-1)*np.minimum(rx, rz)*.92
# ------------------------------------------------------------------ the body under the cloth
TORSO = [(1.66, 0, .110, -.010, .100), (1.61, 0, .138, -.012, .106), (1.56, 0, .172, -.016, .120), (1.50, 0, .198, -.016, .138), (1.42, 0, .210, -.014, .154), (1.30, 0, .208, -.016, .157), (1.20, 0, .204, -.020, .152), (1.12, 0, .212, -.024, .146), (1.06, 0, .217, -.024, .145), (1.00, 0, .222, -.024, .143), (.93, 0, .217, -.026, .138), (.86, 0, .194, -.028, .128)]
LEG = [(.98, .110, .113, -.026, .137), (.911, .116, .114, -.028, .136), (.832, .124, .115, -.036, .129), (.75, .134, .108, -.034, .121), (.684, .142, .102, -.030, .116), (.604, .155, .095, -.024, .108), (.560, .163, .098, -.024, .112), (.524, .168, .097, -.022, .112), (.470, .171, .090, -.012, .102), (.445, .173, .089, -.004, .099), (.377, .177, .092, .010, .101), (.29, .185, .090, .028, .101), (.229, .190, .090, .040, .099), (.160, .189, .082, .044, .092), (.10, .189, .074, .045, .084)]
ARM = [(A(.225, 1.492, .004), .098), (A(.262, 1.415, .002), .086), (A(.290, 1.345, .001), .080), (A(.306, 1.280, .003), .085), (A(.322, 1.180, -.027), .085), (A(.342, 1.115, -.050), .077), (A(.353, 1.070, -.066), .069), (A(.360, 1.030, -.080), .062)]
def torso(P): return smax(smax(smin(loft(P, TORSO, 2.35), cone(sym(P), A(.075, 1.570, .012), A(.205, 1.525, .006), .070, .076), .05), P[..., 1]-1.645, .02), .872-P[..., 1], .05)
def zf(q): return q*A(1, 1, .90)
def arm(q): return chain(zf(q), [(c*A(1, 1, .90), r) for c, r in ARM], .04)
def leg(q): return smax(loft(q, LEG, 2.1), q[..., 1]-1.02, .05)
UE, UW = J['Elbow']-J['Shoulder'], J['Wrist']-J['Elbow']; HEM = .186
AY = np.array([[c[1], c[0], c[2]] for c, _ in ARM], F)[::-1]; LY = np.array(LEG, F)[::-1]
def facing(q, dt, da, dl):                                      # roughly which way the cloth looks: away from the middle of the limb
    y = q[..., 1]; m = np.where(da < np.minimum(dt, dl), 1, np.where(dl < dt, 2, 0)); cx = np.where(m == 1, np.interp(y, AY[:, 0], AY[:, 1]), np.where(m == 2, np.interp(y, LY[:, 0], LY[:, 1]), 0)); cz = np.where(m == 1, np.interp(y, AY[:, 0], AY[:, 2]), np.where(m == 2, np.interp(y, LY[:, 0], LY[:, 3]), -.02)); nx, nz = (q[..., 0]-cx)*np.where(m == 0, .62, 1), q[..., 2]-cz; l = np.sqrt(nx*nx+nz*nz)+1e-6; return nx/l, nz/l, m
def mix3(q, nx, nz, m, F_, S_, B_):                             # the three views, each where it looks straight on
    f, b, s = np.maximum(-nz, 0)**2.2, np.maximum(nz, 0)**2.2, np.maximum(nx, 0)**2.2*(m > 0); t = f+b+s+1e-3; k = np.where(m == 0, st(np.abs(nz), .22, .60), 1); return (F_*f+B_*b+S_*s)/t*k
def ring(v, w): return np.exp(-(v/w)**2)
TOP = 1.432                                                     # the armpit: below it sleeve and chest are two walls that only lie on each other
def suit_(P, low, whole=False):                                              # cut 8 to 10 % wider than the body; the folds come from tools/drape.py, which lets the cloth hang
    q = sym(P); dt, da, dl = torso(P), arm(q), leg(q); n1, n2 = wob(P, 9, 0), wob(P, 23, 1); s = J['Shoulder']; u, L = seg(q, s, J['Elbow']); v, M_ = seg(q, J['Elbow'], J['Wrist']); y = P[..., 1]; u, v = u*L, v*M_
    fa = .0085*EASE+n1*.0012+.005*st(v, .185, .197)*st(v, .262, .250)-.0035*ring(v-.188, .006)                      # hem of the sleeve, the seam round the upper arm
    if low: return smax(smax(da-fa, v-.243, .010), HEM-.012-u, .006)*.85
    fl = .0095*EASE+.0050*st(y, .50, .66)*st(y, 1.0, .90)+n1*.0014+.0035*ring(y-.525, .085)*st(-(P[..., 2]+.02), -.02, .06)-.009*st(y, .215, .140)
    ft = (.0085+.0035*st(y, 1.08, 1.0))*EASE*st(q[..., 0]*0+np.abs(y-1.11), .0, .06)*st(y, 1.64, 1.52)+n1*.0016-.002*ring(y-1.086, .006); leg_ = smax(dl-fl, .134-y, .010); up = smax(smax(da-fa, u-HEM, .006), 1.30-y, .004)
    chest_ = smin(dt-ft, leg_, .035); d = smin(chest_, up, .010)*.85
    if whole: return d, chest_*.85, up*.85, dt-da
    return smax(d, -smax(smax(np.abs(dt-da)*.5-.010, y-TOP, .012), 1.262-y, .004), .006)
def cloth(P): return suit_(P, False)
def sleeve(P): return suit_(P, True)
def face(P, a, b): return smax(a, b, .006)
# ------------------------------------------------------------------ cargo pockets, belt, harness: they lie on the cloth
def pocket(P):
    q = sym(P); z, y = q[..., 2], q[..., 1]; flap = st(y, .826, .832); t = .0125+.006*flap+.0025*(1-flap)*st(np.abs(z+.082), .072, .02)-.004*ring(y-.829, .0045)+.0010*wob(q, 20, 1); l_ = leg(q); d = smax(l_-.0165-t, -.008-l_, .003); r = .012
    a = np.abs(z+.080)-(.088+.003*flap); b = np.abs(y-.789)-.112; e = np.hypot(np.maximum(a+r, 0), np.maximum(b+r, 0))-r+np.minimum(np.maximum(a, b)+r, 0); return smax(smax(d, e, .008), .150-q[..., 0], .006)*.85
def belt(P): d = np.abs(torso(P)-.007)-.0060; return smax(d, np.abs(P[..., 1]-1.110)-.0185, .003)
def buckle(P): return smin(box(P, (0, 1.110, -.186), (.021, .022, .010), .006), box(P, (0, 1.262, -.182), (.026, .026, .007), .005), .002)
def path(P, pts):
    best = None
    for a, b in zip(pts[:-1], pts[1:]): d = cone(P, a, b, 0, 0); best = d if best is None else np.minimum(best, d)
    return best
STRAP = [A(.160, 1.575, .125), A(.192, 1.606, .060), A(.199, 1.614, .005), A(.197, 1.604, -.050), A(.188, 1.550, -.108), A(.182, 1.45, -.150), A(.190, 1.36, -.150), A(.205, 1.30, -.12), A(.215, 1.25, -.05), A(.212, 1.24, .05), A(.18, 1.24, .125)]; CROSS = [A(.085, 1.335, -.185), A(.130, 1.300, -.170), A(.175, 1.255, -.13), A(.212, 1.235, -.06)]
def strap(P): q = sym(P); d = np.abs(smin(torso(P), smax(arm(q), 1.36-q[..., 1], .01), .030)-.0170)-.0070; s = np.minimum(path(q, STRAP)-.030, path(q, CROSS)-.026); return smax(d, s, .003)
def clip_(P): q = sym(P); d = box(q, (.168, 1.500, -.158), (.019, .026, .009), .005); return np.minimum(d, box(q, (.128, 1.302, -.190), (.017, .015, .010), .005))
# ------------------------------------------------------------------ helmet
HC, HR_ = A(0, 1.795, -.036), A(.1465, .158, .150); VC, VR = A(0, 1.7975, -.066), A(.1335, .1415, .1550); NA = A(0, .956, -.294); NC = A(0, 1.668, -.040)
def mouth(P): return (np.hypot(P[..., 0]/.1345, (P[..., 1]-1.7975)/.1420)-1)*.137                                        # the opening, a ring seen from the front
def edge(P): c = (P[..., 1]-1.7975)/np.maximum(np.hypot(P[..., 0], P[..., 1]-1.7975), 1e-4); return -.098-np.where(c > 0, .040, .034)*c*c                     # how far forward its edge reaches
def low_(P): return (P-NC)@NA
def helm(P):
    d = ell(P, HC, HR_); hood = np.hypot(mouth(P)-.0072, np.maximum(np.abs(P[..., 2]-edge(P)-.030)-.032, 0))-.0098; d = smin(d, hood, .045)
    return d-.0045*st(low_(P), .020, .014)
def shell(P): d = helm(P); m = np.maximum(mouth(P)+.0022, P[..., 2]+.03); d = smax(d, -m, .003); return smax(smax(d, -(ell(P, HC, HR_-.020)), .004), -low_(P), .005)
def visor(P): return smax(ell(P, VC, VR), P[..., 2]+.045, .004)
def rim(P): return np.hypot(mouth(P)+.0065, P[..., 2]-edge(P)+.004)-.0070
def pods(P): q = sym(P); c = A(.1470, 1.7945, -.0765); d = cyl(q, c, (1, .02, 0), .0370, .0130, .006); d = smin(d, cyl(q, c+A(.0095, 0, 0), (1, .02, 0), .0235, .0065, .004), .003); return smin(d, box(q, (.139, 1.795, -.0765), (.010, .026, .030), .008), .006)
def neck(P): w = P-NC; y = w@NA; r = np.linalg.norm((w-y[..., None]*NA)*A(1, 1, 1.05), axis=-1); return smax(np.abs(r-.118)-.010, np.abs(y+.018)-.035, .006)
def collar(P):
    w = P-(NC-NA*.024); y = w@NA; e = w-y[..., None]*NA; a = np.arctan2(e[..., 0], -e[..., 2]); r = np.hypot(e[..., 0], e[..., 2]*1.02/.956); n = wob(P, 16, 2)*.0022; back = st(np.cos(a), .2, -.8)
    d = np.hypot(r-.129, (y+.004)*1.05)-.0225; d = smin(d, np.hypot(r-.143, (y+.040-.004*np.sin(a*3))*1.0)-.0245, .012); return smin(d, np.hypot(r-.150, y+.078)-.026, .016)-n*.7
# ------------------------------------------------------------------ backpack
def slab(P, c, h, r, puffy=.0): w = np.abs(P-A(*c))/A(*h); return box(P, c, h, r)-puffy*np.clip(1-np.sort(w, -1)[..., 1]**2, 0, 1)
def pack(P):                                                    # a hard white case with softly rounded edges
    d = slab(P, (0, 1.395, .200), (.176, .292, .066), .026, .002); q = sym(P); d = smin(d, slab(q, (.150, 1.43, .205), (.034, .215, .046), .020, .001), .004)
    d = smin(d, slab(P, (0, 1.748, .188), (.188, .058, .078), .028, .003), .006); d = smin(d, slab(P, (0, 1.130, .200), (.172, .040, .070), .024, .001), .008); g = np.minimum(np.abs(P[..., 1]-1.171), np.abs(P[..., 1]-1.689)); return d+.0016*ring(g, .0025)
def panel(P):
    d = slab(P, (0, 1.418, .270), (.146, .252, .021), .012, .0015); d = np.maximum(d, -np.maximum(np.abs(P[..., 1]-1.442)-.0018, .2895-P[..., 2])); return smin(d, slab(P, (0, 1.752, .264), (.146, .044, .010), .008, .001), .002)
def packd(P): d = slab(P, (0, 1.592, .293), (.052, .027, .0055), .004); return np.maximum(d, -box(P, (0, 1.592, .300), (.041, .017, .006), .002))
def packv(P): return box(P, (0, 1.592, .2915), (.043, .019, .004), .002)
def buckles(P): q = sym(P); d = box(q, (.098, 1.186, .293), (.015, .018, .006), .003); d = np.minimum(d, box(q, (.176, 1.232, .222), (.013, .018, .038), .005)); d = np.minimum(d, box(q, (.183, 1.690, .215), (.012, .014, .020), .004)); return np.minimum(d, smax(np.abs(np.hypot(P[..., 0]/1.7, P[..., 1]-1.440)-.017)-.004, np.abs(P[..., 2]-.297)-.004, .002))
# ------------------------------------------------------------------ chest box, connectors, hoses
BX = A(-.004, 1.440, -.205)
def chest(P):
    d = box(P, BX, (.112, .090, .034), .013); w = P-BX; g = np.abs(np.maximum(np.abs(w[..., 0])-.103, np.abs(w[..., 1])-.081))-.0011; d = np.maximum(d, -np.maximum(g, .0325+w[..., 2]))
    d = np.maximum(d, -box(P, BX+A(-.040, .022, -.035), (.030, .036, .005), .004)); return np.maximum(d, -cyl(P, BX+A(.074, -.050, -.034), (0, 0, 1), .0205, .005, .002))
def chestp(P): w = P-BX; d = np.maximum(box(P, BX+A(-.040, .022, -.0325), (.0265, .0325, .0045), .003), -np.maximum(np.abs((w[..., 1]-.022+.034) % .0085-.0042)-.0012, -(w[..., 2]+.0345))); return np.minimum(d, box(P, BX+A(.040, .030, -.0345), (.034, .030, .0030), .004))
def knobs(P): d = cyl(P, BX+A(.074, -.050, -.038), (0, 0, 1), .0165, .0085, .003); d = np.minimum(d, cyl(P, BX+A(.026, -.050, -.036), (0, 0, 1), .0085, .006, .002)); d = np.minimum(d, box(P, BX+A(-.062, -.050, -.034), (.014, .005, .003), .001)); d = np.minimum(d, box(P, BX+A(.075, .096, .0), (.016, .010, .010), .004)); return np.minimum(d, box(P, BX+A(-.075, .096, .0), (.016, .010, .010), .004))
P1, P2 = A(.086, 1.268, -.172), A(.104, 1.188, -.166); PA = A(.22, .02, -1); PA /= np.linalg.norm(PA)
def ports(P):                                                   # black rubber: a flange, a ring, a throat
    q = sym(P); d = None
    for c in (P1, P2): w = q-c; y = w@PA; r = np.linalg.norm(w-y[..., None]*PA, axis=-1); k = smax(r-.0400, np.abs(y-.004)-.010, .004); k = np.minimum(k, smax(np.abs(r-.0270)-.0055, np.abs(y-.016)-.010, .003)); k = np.maximum(k, -np.maximum(np.abs(r-.0345)-.0011, .010-y)); d = k if d is None else np.minimum(d, k)
    return d
def spline(p, n=8):
    p = np.array(p, float); p = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); o = []
    for i in range(1, len(p)-2):
        for t in np.arange(n)/n: a, b, c, d = p[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[p[-2]]).astype(F)
HOSES = [spline([P1+PA*.012, P1+PA*.045+A(.012, -.004, 0), A(.150, 1.236, -.212), A(.200, 1.202, -.170), A(.232, 1.190, -.095), A(.238, 1.186, .0), A(.226, 1.190, .085), A(.190, 1.205, .150)]), spline([P2+PA*.012, P2+PA*.045+A(.012, -.008, 0), A(.166, 1.146, -.208), A(.215, 1.118, -.160), A(.243, 1.108, -.080), A(.246, 1.108, .015), A(.230, 1.124, .100), A(.185, 1.150, .165)])]
def along(q, pts):
    best = np.full(q.shape[:-1], 9., F); s = np.zeros_like(best); L = 0.
    for a, b in zip(pts[:-1], pts[1:]): e = b-a; l = np.linalg.norm(e); w = q-a; t = np.clip((w@e)/(l*l), 0, 1); d = np.linalg.norm(w-t[..., None]*e, axis=-1); m = d < best; best = np.where(m, d, best); s = np.where(m, L+t*l, s); L += l
    return best, s
def hose(P):
    q = sym(P); d = None
    for h in HOSES: r, s = along(q, h); k = r-.0200+.0004*np.cos(s*6.283/.013)*st(s, .05, .07); d = k if d is None else np.minimum(d, k)
    return d
def couple(P):
    q = sym(P); d = None
    for h in HOSES: r, s = along(q, h); k = smax(r-.0232, np.abs(s-.030)-.014, .003); d = k if d is None else np.minimum(d, k)
    return d
# ------------------------------------------------------------------ gloves with real fingers. Hand frame: across the knuckles (towards the thumb), along the hand, out of its back
HY = A(-.10, -.985, -.14); HY /= np.linalg.norm(HY); HZ = A(1, -.08, .06); HZ = HZ-HY*(HZ@HY); HZ /= np.linalg.norm(HZ); HX = np.cross(HZ, HY); HR = np.stack([HX, HY, HZ])
KN, MID = .092, .043                                           # wrist to knuckles, knuckle to middle joint
def curl(a): return A(0, np.cos(a), -np.sin(a))
FA, FB = .30, .72                                              # how far the fingers are bent in the sculpt
def hand(P): return (P-J['Wrist'])@HR.T
FX = (-.0455, -.0154, .0154, .0450); FK = (.84, .98, 1.05, .97); FR_ = (.0106, .0116, .0121, .0116)
def bone_(i): a = A(FX[i]*.95, KN-.011*(i == 0)-.003*(i == 3)+.002*(i == 2), .003); s_ = A(FX[i]*.10, 0, 0); b = a+curl(FA)*MID*FK[i]+s_*.4; c = b+curl(FB)*.024*FK[i]+s_*.2; return a, b, c, c+curl(FB+.30)*.0165*FK[i]
def finger(q, i): r = FR_[i]; a, b, c, e = bone_(i); d = chain(q, [(a, r+.0010), (b, r+.0003), (c, r-.0004), (e, r*.90)], .006); f = curl((FA+FB)/2); g = (q-b)@f; return d+.0007*ring(g, .0022)
def fingers(q):
    d = None
    for i in range(4): e = finger(q, i); d = e if d is None else np.minimum(d, e)
    return d
TH = [A(.028, .022, -.009), A(.054, .053, -.021), A(.062, .084, -.031), A(.060, .107, -.038)]
def thumb(q): return chain(q, list(zip(TH, (.0205, .0156, .0130, .0112))), .010)
def glove(P):
    q = hand(P); d = box(q, (0, .054, .000), (.052, .049, .0185), .0175); d = smin(d, cone(q, A(0, -.040, 0), A(0, .02, 0), .043, .042), .03); d = smin(d, fingers(q), .005); d = smin(d, thumb(q), .012)
    pad = smax(np.abs(d-.0015)-.0030, smax(np.maximum(np.abs(q[..., 0]+.002)-.044, np.abs(q[..., 1]-.046)-.032), .006-q[..., 2], .004), .003); d = np.minimum(d, pad); d = smin(d, smax(np.abs(np.hypot(q[..., 0], q[..., 2])-.0455)-.0030, np.abs(q[..., 1]+.006)-.011, .003), .003); return smax(d, -.036-q[..., 1], .006)-.0006*wob(q, 46, 3, 4)
# ------------------------------------------------------------------ boots: leather with a cap, straps and a thick grey sole
def bq(P): return P-A(J['Ankle'][0]+.006, 0, .0)
def last(q): return chain(q*A(1, 1, 1), [(A(0, .262, .040), .067), (A(0, .165, .044), .066), (A(0, .098, .050), .068), (A(.004, .086, -.030), .066), (A(.008, .062, -.118), .060)], .06)
def boot(P):
    q = bq(P); y, z = q[..., 1], q[..., 2]; g = ring(z+.085+.35*(y-.08), .0022)+ring(z-.075-.3*(y-.1), .0022)*st(y, .05, .06)+ring(y-.128-.10*z, .0022); t = z-.55*(y-.12); straps = (st(np.abs(t+.050), .0165, .0105)+st(np.abs(t+.093), .0165, .0105))*st(y, .052, .066)*(1-st(y, .175, .190))       # two broad straps over the instep
    d = last(q)+.0030*np.minimum(g, 1)-wob(P, 34, 4)*.0010-.0058*straps; return smax(smax(d, .030-y, .006), y-.262, .01)*.85
def sole(P):
    q = bq(P); p = np.stack([q[..., 0], 0*q[..., 1], q[..., 2]], -1); d = np.minimum(cone(p, A(0, 0, .050), A(.004, 0, -.040), .076, .074), cone(p, A(.004, 0, -.040), A(.009, 0, -.120), .074, .069)); y = q[..., 1]; d = smax(d, np.abs(y-.0205)-.0205, .005); lug = np.maximum(np.abs((q[..., 2]+.2) % .042-.021)-.0072, y-.0150); d = smax(d, -smax(lug, -(d+.013), .002), .002); return np.maximum(d, -np.maximum(np.abs(q[..., 2]-.012)-.016, y-.009))
# name, volume, box, step, material, bone, mirrored
H1, H2 = (-.20, 1.58, -.26), (.20, 1.98, .15); W_, K_ = J['Wrist'], J['Ankle']
PARTS = [('cloth', cloth, (-.42, .11, -.23), (.42, 1.67, .21), .0106, CLOTH, None, 1), ('sleeve', sleeve, (.18, 1.0, -.20), (.48, 1.36, .14), .0096, CLOTH, 'Sleeve', 1), ('pocket', pocket, (.13, .66, -.20), (.29, .92, .03), .0078, CLOTH, 'ThighR', 1), ('belt', belt, (-.27, 1.07, -.21), (.27, 1.15, .16), .0062, CLOTH, 'Chest', 1), ('strap', strap, (-.32, 1.20, -.23), (.32, 1.69, .17), .0084, CLOTH, 'Chest', 1), ('clip', clip_, (.10, 1.27, -.22), (.20, 1.54, -.13), .0050, DARK, 'Chest', 1),
    ('shell', shell, H1, H2, .0068, SHELL, 'Head', 1), ('visor', visor, H1, H2, .0085, GOLD, 'Head', 1), ('rim', rim, H1, H2, .0052, DARK, 'Head', 1), ('pods', pods, (.115, 1.74, -.125), (.18, 1.85, -.03), .0052, SHELL, 'Head', 1), ('neck', neck, (-.17, 1.52, -.20), (.17, 1.74, .13), .0085, DARK, 'Chest', 1), ('collar', collar, (-.21, 1.46, -.23), (.21, 1.76, .17), .0082, CLOTH, 'Chest', 1),
    ('pack', pack, (-.21, 1.06, .10), (.21, 1.83, .29), .0110, CLOTH, 'Chest', 1), ('panel', panel, (-.17, 1.14, .235), (.17, 1.82, .31), .0085, CLOTH, 'Chest', 1), ('packd', packd, (-.06, 1.55, .27), (.06, 1.63, .31), .0045, CLOTH, 'Chest', 1), ('packv', packv, (-.05, 1.56, .28), (.05, 1.62, .30), .0050, GREY, 'Chest', 1), ('buckles', buckles, (-.21, 1.15, .17), (.21, 1.72, .31), .0050, GREY, 'Chest', 1), ('buckle', buckle, (-.04, 1.07, -.21), (.04, 1.31, -.16), .0050, PANEL, 'Chest', 1),
    ('chest', chest, BX-A(.11, .13, .05), BX+A(.11, .13, .05), .0070, PANEL, 'Chest', 0), ('chestp', chestp, BX-A(.05, .10, .045), BX+A(.08, .10, -.02), .0042, METAL, 'Chest', 0), ('knobs', knobs, BX-A(.09, .10, .055), BX+A(.09, .14, .02), .0044, DARK, 'Chest', 0),
    ('ports', ports, (.03, 1.13, -.23), (.16, 1.32, -.13), .0050, DARK, 'Chest', 1), ('couple', couple, (.05, 1.11, -.26), (.18, 1.32, -.15), .0050, METAL, 'Chest', 1), ('hose', hose, (.07, 1.05, -.26), (.29, 1.30, .20), .0075, CLOTH, 'Chest', 1),
    ('glove', glove, W_-A(.10, .21, .16), W_+A(.10, .06, .11), .0052, GREY, 'Glove', 1), ('boot', boot, K_+A(-.12, -.11, -.26), K_+A(.13, .155, .12), .0080, CLOTH, 'Boot', 1), ('sole', sole, K_+A(-.12, -.14, -.27), K_+A(.13, -.07, .13), .0062, GREY, 'Boot', 1)]
FINE = ('shell', 'chestp', 'rim', 'clip', 'packd', 'packv', 'buckles', 'buckle', 'strap', 'belt', 'knobs', 'couple', 'ports', 'pods')
def links(T): e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); return np.unique(np.sort(e, 1), axis=0)
def armhole(V, T):                                              # closes the gap that the mesh needed: both walls go out to where sleeve and chest really are, so at rest they lie inside each other and nothing is missing once the arm goes up
    V = V.copy(); E = links(T); near_ = (V[:, 0] > .10) & (V[:, 1] > 1.245); k = np.bincount(E.ravel(), minlength=len(V)); d, c, a, g = suit_(V, False, True); on = near_ & (g > 0) & (V[:, 1] > 1.29)
    for i in range(14):
        m = np.stack([np.bincount(E[:, 0], V[E[:, 1], q], len(V))+np.bincount(E[:, 1], V[E[:, 0], q], len(V)) for q in range(3)], 1)/np.maximum(k, 1)[:, None]; d, c, a, _ = suit_(V, False, True); hid = near_*st(-d, .001, .008)
        V = V+((m-V)*(.5*hid*(i < 12))[:, None]).astype(F); d, c, a, _ = suit_(V, False, True); f = lambda q: suit_(q, False, True)[1:3]; h = .004
        G = np.stack([np.stack(f(V+np.eye(3, dtype=F)[q]*h))-np.stack(f(V-np.eye(3, dtype=F)[q]*h)) for q in range(3)], -1); G /= np.maximum(np.linalg.norm(G, axis=-1, keepdims=True), 1e-9); own = np.where(on, a, c); go = np.where(on[:, None], G[1], G[0]); deep = near_*st(-d, .0005, .004)*st(V[:, 1], TOP+.010, TOP-.075)
        V = V-go*(own*deep*.6)[:, None].astype(F)
    return V.astype(F), on
def reach(V, T, on):                                            # how far every point lies from the armhole, measured over the cloth: sleeve plus, chest minus
    E = links(T); L = np.linalg.norm(V[E[:, 0]]-V[E[:, 1]], axis=1); d = np.full(len(V), 9., F); x = on[E[:, 0]] != on[E[:, 1]]
    for i in (0, 1): np.minimum.at(d, E[x, i], L[x]*.5)
    for _ in range(60): np.minimum.at(d, E[:, 0], d[E[:, 1]]+L); np.minimum.at(d, E[:, 1], d[E[:, 0]]+L)
    d = np.minimum(d, .4)*np.where(on, 1, -1); k = np.maximum(np.bincount(E.ravel(), minlength=len(V)), 1)
    for _ in range(6): d = d*.5+.5*(np.bincount(E[:, 0], d[E[:, 1]], len(V))+np.bincount(E[:, 1], d[E[:, 0]], len(V)))/k
    return d, V[E[x]].mean(1)
def clav(V): return st(np.abs(V[:, 0]), .065, .185)*st(V[:, 1], 1.33, 1.47)       # what the collarbone carries: the top of the chest beside the neck, and the straps on it
def pair(n, a, b, w): return np.full(n, bi(a)), np.full(n, bi(b)), w.astype(F)
def weigh(V, d):                                                # chest, collarbone, ball of the shoulder (the swing of the arm without its twist), upper arm: every point hangs on three of them at most
    n = len(V); W = np.zeros((n, len(BONES)), F); u, L = seg(V, J['Shoulder'], J['Elbow']); arm_ = st(d, -.070, .065); twist = st(u*L, .035, .165); c = clav(V); leg_ = st(V[:, 1], 1.030, .880)*st(V[:, 0], .0, .055); l2 = st(V[:, 1], .525+.105, .525-.105); up = st(V[:, 1], .98, 1.14); body = (1-arm_)*(1-leg_)
    for b, x in (('Chest', body*up*(1-c)), ('ClavR', body*up*c), ('Hips', body*(1-up)), ('BallR', arm_*(1-twist)), ('UpperR', arm_*twist), ('ThighR', (1-arm_)*leg_*(1-l2)), ('ShinR', (1-arm_)*leg_*l2)): W[:, bi(b)] += x
    o = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return o[:, 0], o[:, 1], w[:, 1], o[:, 2], w[:, 2]
def weigh_glove(V):
    q = hand(V); n = len(V); D = np.stack([finger(q, i) for i in range(4)], 1); i = D.argmin(1); near_ = D[np.arange(n), i]; pal = box(q, (0, .054, 0), (.052, .049, .0215), .0205); th = thumb(q); t = th < np.minimum(near_, pal)-.0015
    J1 = np.stack([bone_(k)[0] for k in range(4)])[i]; J2 = np.stack([bone_(k)[1] for k in range(4)])[i]; g1 = ((q-J1)@curl(FA*.5)); g2 = ((q-J2)@curl((FA+FB)/2)); A_ = np.array([bi(f'A{k}R') for k in range(4)])[i]; B_ = np.array([bi(f'B{k}R') for k in range(4)])[i]
    a = np.full(n, bi('HandR')); b = A_.copy(); w = st(g1, -.015, .012); far = g2 > -.014; a[far] = A_[far]; b[far] = B_[far]; w[far] = st(g2[far], -.011, .010); e = (TH[2]-TH[0])/np.linalg.norm(TH[2]-TH[0]); g = (q-TH[0])@e; h = (q-TH[2])@((TH[3]-TH[1])/np.linalg.norm(TH[3]-TH[1]))
    a[t] = bi('HandR'); b[t] = bi('ThumbR'); w[t] = st(g[t], -.006, .030); k = t & (h > -.013); a[k] = bi('ThumbR'); b[k] = bi('TipR'); w[k] = st(h[k], -.010, .010); return a, b, w
BALL = -.082                                                    # where the foot bends, z
def weigh_boot(V): toe = st(V[:, 2], BALL+.030, BALL-.026); leg_ = V[:, 1] > .135; n = len(V); return np.full(n, bi('FootR')), np.where(leg_, bi('ShinR'), bi('ToeR')), np.where(leg_, st(V[:, 1], .150, .250)*.85, toe).astype(F)       # the shaft goes up into the trouser leg and bends with it
def make(p):
    name, f, lo, hi, h, mat, bone, two = p; h *= Q if name not in FINE else 1; lo, hi = np.array(lo, F).copy(), np.array(hi, F).copy()
    if two and lo[0] < 0: k = int(np.ceil(-lo[0]/h)); lo[0] = -(k-1)*h                                                           # so that a row of points lies in the middle
    V, T = mesh(f, lo, hi, h)
    if two and lo[0] < 0: V[np.abs(V[:, 0]) < h*.3, 0] = 0; T = T[(V[T][:, :, 0] >= 0).all(1)]
    V, T = compact(V, T); N = grad(f, V, h*.45).astype(F); N[V[:, 0] == 0, 0] *= two == 0; N /= np.linalg.norm(N, axis=1, keepdims=True); n = len(V); z = np.zeros(n, F); b3, w3, on = np.zeros(n, int), z, np.zeros(n, bool)
    if bone is None:
        V, on = armhole(V, T); far, hole = reach(V, T, on); a, b, w, b3, w3 = weigh(V, far); m = normals(V, T); k = (V[:, 0] > .10) & (V[:, 1] > 1.245); N[k] = m[k]; print('armhole', hole.min(0).round(3), hole.max(0).round(3))
    elif name in ('strap', 'clip', 'collar'): a, b, w = pair(n, 'Chest', 'ClavR', clav(V))
    elif bone == 'Sleeve': e = J['Elbow']; q = UE/np.linalg.norm(UE)+UW/np.linalg.norm(UW); a, b, w = pair(n, 'UpperR', 'ForeR', st((V-e)@(q/np.linalg.norm(q)), -.070, .070))
    elif bone == 'Glove': a, b, w = weigh_glove(V)
    elif bone == 'Boot': a, b, w = weigh_boot(V)
    else: a, b, w = pair(n, bone, bone, z)
    return name, V, T, N, a, b, w, mat, two, b3, w3, on
if __name__ == '__main__':
    t = time.time()
    with ThreadPoolExecutor(8) as ex: M = list(ex.map(make, PARTS))
    o = 0; out = {k: [] for k in 'VTNSWDBUA'}; rows = []
    for i, (name, V, T, N, a, b, w, mat, two, b3, w3, on) in enumerate(M): out['B'].append(b3); out['U'].append(w3); out['A'].append(on); out['V'].append(V); out['T'].append(T+o); out['N'].append(N); out['S'].append(np.stack([a, b, np.full(len(V), mat), np.full(len(V), i)], 1)); out['W'].append(w); out['D'].append(np.full(len(V), two)); o += len(V); rows.append((name, len(V)))
    out = {k: np.concatenate(v) for k, v in out.items()}; print(o, 'points', len(out['T']), 'triangles of one half', f'{time.time()-t:.0f}s', rows); np.savez('reference/lab/man.npz', **out)
