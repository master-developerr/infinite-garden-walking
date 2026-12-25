"""Hard and soft gear of the suit, sculpted as distance volumes in the bind pose. python gear.py [detail] -> ../models/gear.npz
Detail 1 = fine, 1.6 = light. Every point: bone A, bone B, share of B, material."""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np, sys, time, body as B
from concurrent.futures import ThreadPoolExecutor
from sdf import *
Q = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0; out = sys.argv[2] if len(sys.argv) > 2 else '../models/gear.npz'
SHELL, RUBBER, METAL, GLASS, LENS, CANVAS, LEATHER, TAN = range(1, 9)
bi = B.BONES.index; j = lambda n: B.J0[n]; A = lambda *v: np.array(v, F)
HC = A(0, 1.722, 0)
def helm(P): d = ell(P, HC+A(0, 0, .012), (.176, .176, .188)); d = smin(d, ell(P, HC+A(0, -.075, .0), (.160, .085, .165)), .03); return d
FACE = A(0, .10, -1)/np.hypot(1, .1)                        # way the face opening looks
def face(P): return (P-HC)@FACE-.062
def shell(P):
    d = helm(P); d = smax(d, face(P), .006); d = smax(d, HC[1]-.118-P[..., 1], .008); a = np.arctan2(P[..., 0], P[..., 2]+.0)
    g = np.abs(np.abs(P[..., 0])-.062)-.0012; d = np.maximum(d, -np.maximum(g, -(helm(P)+.003)))                    # panel lines
    return np.maximum(d, -np.maximum(np.abs(P[..., 1]-HC[1]+.050)-.0012, -(helm(P)+.003)))
def visor(P): return np.maximum(ell(P, HC+A(0, -.006, -.066), (.158, .156, .150)), -face(P)-.02)
def rimr(P): h_ = np.abs(helm(P)-.002)-.007; return smax(h_, np.abs(face(P)+.004)-.012, .006)
def ridge(P): return smax(np.abs(helm(P)-.004)-.006, np.maximum(np.abs(P[..., 0])-.017-.004*np.sin(P[..., 1]*0), HC[1]+.02-P[..., 1]), .006)
def ears(P):
    q = P*A(1, 1, 1); q = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); c = A(.172, HC[1]-.022, .010); d = cyl(q, c, (1, .1, 0), .050, .016, .008); d = np.minimum(d, cyl(q, c+A(.018, .002, 0), (1, .1, 0), .032, .008, .004)); return np.maximum(smin(d, cone(q, c+A(0, -.03, -.03), c+A(-.02, -.095, -.075), .015, .012), .012), -torus(q, c+A(.016, .002, 0), (1, .1, 0), .040, .003))
def sideR():                                                 # frame of the instrument on the back right of the helmet
    n = A(.80, .22, .56); n /= np.linalg.norm(n); u = np.cross(A(0, 1, 0), n); u /= np.linalg.norm(u); v = np.cross(n, u); return np.stack([u, v, n], 1), HC+n*.176+A(0, .010, 0)
RS, CS = sideR()
def loc(P): return (P-CS)@RS                                 # x: towards the front, y up, z out
def plate(P): q = loc(P); return np.maximum(smax(np.abs(helm(P)-.004)-.008, box(q, (.012, -.004, 0), (.088, .034, .08), .02), .006), -9)
def cups(P):
    q = loc(P); d = None
    for x in (-.042, .044): o = box(q, (x, .004, .010), (.040, .030, .020), .012); i = box(q, (x, .004, .030), (.030, .021, .020), .008); f = smax(o, -i, .003); d = f if d is None else np.minimum(d, f)
    return np.minimum(d, box(q, (.001, .004, .014), (.008, .010, .010), .004))
def cupglass(P): q = loc(P); return np.minimum(box(q, (-.042, .004, .012), (.031, .022, .004), .003), box(q, (.044, .004, .011), (.031, .022, .004), .003))
def slats(P): q = loc(P); return np.maximum(box(q, (-.042, .004, .017), (.030, .021, .003), .002), np.abs((q[..., 0]*120) % 1-.5)/120-.0024)
def bellows(P):
    y = P[..., 1]; t = np.clip((y-1.485)/.13, 0, 1); r = .152+.018*t-.012*np.sin(np.pi*t); q = np.hypot(P[..., 0]/1.0, (P[..., 2]-.004)/1.04); w = .0065*np.abs(np.sin((y-1.485+P[..., 2]*.10)*np.pi/.0245)); return smax(smax(np.abs(q-r+.010)-.010-w+.002, 1.482-y, .008), y-1.625, .008)*.8
def ringm(P): return np.minimum(torus(P*A(1, 1, .97), (0, 1.612, .004), (0, 1, .03), .1665, .0085), torus(P*A(1, 1, .97), (0, 1.598, .004), (0, 1, .03), .168, .0045))
def collar(P): d = torus(P*A(.86, 1, 1), (0, 1.487, .006), (0, 1, .10), .140, .017); return d
# ---- backpack
rng = np.random.default_rng(3); k3 = rng.normal(size=(9, 3))*np.linspace(14, 44, 9)[:, None]; p3 = rng.uniform(0, 6.3, 9); a3 = 1/np.linspace(1, 3.4, 9)
def crumple(P): return sum(a*(1-2*np.abs(np.sin((P@k+p)*.5))) for k, p, a in zip(k3.astype(F), p3, a3))/4
def packb(P):
    w = 1-.16*np.clip((P[..., 1]-1.24)/.24, 0, 1); q = np.stack([P[..., 0]/w, P[..., 1], P[..., 2]], -1); d = box(q, (0, 1.235, .232), (.172, .225, .098), .062); d = smin(d, box(q, (0, 1.08, .245), (.160, .070, .090), .055), .03); seam = np.abs(np.abs(P[..., 0])-.150*w)-.002
    return smax(d+crumple(P)*.0045, -np.maximum(seam, -d-.004), .004)*.9
def oct_(P, c, r, k=.72): x, y = np.abs(P[..., 0]-c[0]), np.abs(P[..., 1]-c[1]); return np.maximum(np.maximum(x-r[0], y-r[1]), (x+y-(r[0]+r[1])*k))
def packs(P):
    o = oct_(P, (0, 1.372), (.150, .132), .80); dome = smin(box(P, (0, 1.235, .232), (.172, .225, .098), .062), np.sqrt(np.sum(((P-A(0, 1.392, .190))/A(1.12, 1, 1))**2, -1))-.162, .05)-.010; d = smax(np.abs(dome+.004)-.010, o, .010); z = P[..., 2]
    g = np.minimum(np.abs(oct_(P, (0, 1.372), (.126, .108), .80))-.0016, np.where(P[..., 1] < 1.340, np.abs(np.abs(P[..., 0])-.036)-.0014, 1)); d = smax(d, -np.maximum(g, -(dome+.004)), .002)
    for x, y in ((-.100, 1.280), (.100, 1.280), (-.122, 1.420), (.122, 1.420)): c = A(x, y, 0); q = P-c; r_ = np.hypot(q[..., 0], q[..., 1]); d = np.minimum(d, np.maximum(np.maximum(r_-.009, np.abs(dome-.004)-.004), -np.maximum(np.abs(q[..., 0])-.0012, -dome-.003+.008)))
    d = np.minimum(d, np.maximum(np.maximum(box(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1), (.088, 1.325, .34), (.016, .034, .1), .006), np.abs(dome-.001)-.007), z*0-1)); return np.maximum(d, .2-z)
LC = A(0, 1.408, .368)
def shellcut(P): return np.maximum(packs(P), -cyl(P, LC+A(0, 0, .016), (0, .06, 1), .066, .030))   # recess behind the lens
def lens1(P): d = np.minimum(cyl(P, LC-A(0, 0, .018), (0, .06, 1), .090, .020, .008), torus(P, LC+A(0, 0, .002), (0, .06, 1), .074, .010)); d = np.minimum(d, torus(P, LC+A(0, .001, .006), (0, .06, 1), .056, .0045)); return np.maximum(d, -cyl(P, LC+A(0, 0, .010), (0, .06, 1), .062, .024))
def lens2(P): return np.minimum(torus(P, LC-A(0, 0, .001), (0, .06, 1), .060, .0060), torus(P, LC+A(0, 0, -.001), (0, .06, 1), .040, .0035))
def lens3(P): return ell(P, LC-A(0, 0, .010), (.058, .058, .014))
def spline(K, n):                                             # smooth bend through the given points
    K = np.array(K, float); K = np.concatenate([[2*K[0]-K[1]], K, [2*K[-1]-K[-2]]]); o = []
    for i in range(1, len(K)-2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = K[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[K[-2]], F)
TUBE = spline([(.070, 1.498, .225), (.108, 1.522, .245), (.156, 1.478, .262), (.178, 1.398, .262), (.180, 1.330, .250)], 7)
def tubes(P):
    q = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); d = None
    for a, b in zip(TUBE[:-1], TUBE[1:]): c = cone(q, a, b, .0150, .0150); d = c if d is None else np.minimum(d, c)
    return d
def tubeends(P): q = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); return np.minimum(cone(q, A(.180, 1.336, .250), A(.180, 1.305, .243), .021, .021), cone(q, A(.060, 1.495, .220), A(.082, 1.504, .230), .019, .018))
def pocket(P):
    q = P-A(-.025, 0, 0); d = box(q, (0, 1.128, .338), (.118, .066, .040), .022)+crumple(P*1.3)*.0025; fl = box(q, (0, 1.168, .347), (.124, .036, .042), .018); d = np.minimum(d, fl); return smax(d, -np.maximum(np.abs(np.abs(q[..., 0])-.100)-.001, -d-.003), .003)
def pplate(P): q = P-A(-.030, 0, 0); d = box(q, (0, 1.152, .392), (.088, .030, .006), .012); d = np.maximum(d, -np.maximum(np.abs(box(q, (0, 1.152, .398), (.078, .021, .02), .010))-.0012, .3946-P[..., 2])); s = np.minimum(np.hypot(q[..., 0]-.066, P[..., 1]-1.152), np.hypot(q[..., 0]+.066, P[..., 1]-1.152)); d = np.maximum(d, -np.maximum(np.abs(s-.012)-.0014, .394-P[..., 2])); return np.minimum(d, np.maximum(s-.0095, np.abs(P[..., 2]-.397)-.004))
def tab(P): q = P-A(-.028, 0, 0); return np.minimum(box(q, (0, 1.118, .396), (.022, .020, .004), .005), box(q-A(0, 0, 0), (.004, 1.075, .388+0), (.017, .036, .005), .006))
def straps(P):
    d = None
    for s in (1, -1):
        L = [A(.108*s, 1.475, .185), A(.122*s, 1.545, .105), A(.130*s, 1.575, .010), A(.126*s, 1.530, -.100), A(.118*s, 1.40, -.172), A(.125*s, 1.22, -.170), A(.150*s, 1.10, -.120)]
        for a, b in zip(L[:-1], L[1:]): c = np.linalg.norm(((P-(a+(b-a)*np.clip(((P-a)@(b-a))/((b-a)@(b-a)), 0, 1)[..., None])))*A(.36, 1, 1), axis=-1)-.0085; d = c if d is None else smin(d, c, .008)
    e = [A(.192, 1.475, .130), A(.200, 1.36, .150), A(.196, 1.20, .160), A(.178, 1.09, .130)]
    for s in (1, -1):
        for a, b in zip(e[:-1], e[1:]): a, b = a*A(s, 1, 1), b*A(s, 1, 1); d = smin(d, np.linalg.norm(((P-(a+(b-a)*np.clip(((P-a)@(b-a))/((b-a)@(b-a)), 0, 1)[..., None])))*A(1, 1, .42), axis=-1)-.0075, .006)
    return d*.8
def buckles(P):
    q = np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1); d = 9.
    for c, h_ in ((A(.202, 1.415, .142), A(.010, .040, .020)), (A(.203, 1.335, .153), A(.012, .012, .026)), (A(.199, 1.195, .162), A(.010, .034, .027))): o = box(q, c, h_, .006); d = np.minimum(d, smax(o, -box(q, c+A(.010, 0, 0), h_*A(1, .6, .58), .004), .002))
    return d
def belt(P): q = np.hypot(P[..., 0]/.166, P[..., 2]/.140); return smax(np.abs((q-1)*.150)-.006, np.abs(P[..., 1]-1.055)-.021, .005)
def pouch(P): d = box(P, (.092, 1.030, .158), (.036, .042, .026), .010); return smax(d, -np.maximum(np.abs(P[..., 1]-1.044)-.001, -d-.003), .002)
def pouch2(P): return np.minimum(box(P, (.150, 1.030, .108), (.016, .034, .018), .008), box(P, (-.150, 1.028, .100), (.020, .036, .020), .008))
def hooks(P):
    d = 9.
    for c, a, l in ((A(-.080, .985, .165), .5, 1.0), (A(-.105, .965, .160), -.35, 1.15), (A(.020, .985, .165), -.75, .95)):
        R = B.rz(a).astype(F); q = (P-c)@R; q = q/A(.62, l, 1); d = np.minimum(d, (np.hypot(np.hypot(q[..., 0], q[..., 1])-.036, q[..., 2])-.0075)*.6)
    return np.minimum(d, chain(P, [(A(-.02, 1.045, .160), .006), (A(-.06, 1.005, .170), .006), (A(-.085, 1.02, .165), .006)], .005))
# ---- gloves, in a frame hanging from the wrist: -y down the fingers, x away from the thigh, z back
def handf(S): e = (j('Wrist'+S)-j('Elbow'+S)); return B.frame(e, np.array([0, 0, 1.])).astype(F)
def glove(S, grip):
    R, w, k = handf(S), j('Wrist'+S).astype(F), 1 if S == 'R' else -1
    def f(P):
        q = (P-w)@R; q = np.stack([q[..., 0]*k, q[..., 1], q[..., 2]], -1); d = smin(cone(q, A(0, .02, 0), A(0, -.03, 0), .040, .034), ell(q, A(.002, -.072, .002), (.027, .050, .048)), .03); g = grip
        for i, (z, l) in enumerate(((-.034, .92), (-.011, 1.0), (.012, .95), (.033, .80))):
            a = A(.004, -.105-.006*(i in (1, 2)), z); c = g+.06*i; p1_ = a+A(-np.sin(c*.55), -np.cos(c*.55), 0)*.040*l; p2 = p1_+A(-np.sin(c*1.5), -np.cos(c*1.5), 0)*.030*l; p3_ = p2+A(-np.sin(c*2.3), -np.cos(c*2.3), 0)*.024*l; d = smin(d, chain(q, [(a, .0155), (p1_, .0150), (p2, .0140), (p3_, .0125)], .006), .010)
        t0 = A(-.006, -.045, -.036); t1 = t0+A(-.022, -.034, -.022); t2 = t1+A(-.018-.01*g, -.032, .004); d = smin(d, chain(q, [(t0, .019), (t1, .0165), (t2, .0135)], .008), .014); y = q[..., 1]
        return (d-.0016*np.sin(y*210)*np.exp(-((y+.012)/.02)**2)-.0018*np.sin(q[..., 0]*190+y*120)*np.exp(-((y+.10)/.03)**2))*.85
    return f
def cuff(S):
    R, w = handf(S), j('Wrist'+S).astype(F); return lambda P: (lambda q: smax(smax(np.abs(np.hypot(q[..., 0], q[..., 2])-.052)-.006-.0022*np.abs(np.sin(q[..., 1]*230)), q[..., 1]-.030, .006), -.022-q[..., 1], .006))((P-w)@R)
def boot(S):
    k = 1 if S == 'R' else -1
    def f(P):
        q = np.stack([P[..., 0]*k, P[..., 1], P[..., 2]], -1); d = chain(q, [(A(.150, .115, .030), .062), (A(.151, .070, .045), .058), (A(.156, .055, -.080), .054), (A(.160, .046, -.165), .046)], .03); return smax(d, .022-q[..., 1], .008)
    return f
def sole(S):
    k = 1 if S == 'R' else -1
    def f(P):
        q = np.stack([P[..., 0]*k, 0*P[..., 1], P[..., 2]], -1); d = np.minimum(cone(q, A(.150, 0, .055), A(.156, 0, -.07), .052, .062), cone(q, A(.156, 0, -.07), A(.160, 0, -.165), .062, .052)); d = smax(d, np.abs(P[..., 1]-.016)-.016, .006); lug = np.maximum(np.abs((P[..., 2]*36) % 1-.5)/36-.005, .010-P[..., 1]); return np.maximum(d, -np.maximum(-lug-.004, P[..., 1]-.008))
    return f
def shaft(S): return lambda P: np.maximum(cone(P, j('Knee'+S)*.5+j('Ankle'+S)*.5, j('Ankle'+S), .064, .062), -9)

N = None
PARTS = [('shell', shell, (-.21, 1.58, -.12), (.21, 1.92, .22), .0052, 'Head', SHELL), ('visor', visor, (-.18, 1.55, -.24), (.18, 1.9, -.03), .0075, 'Head', GLASS), ('rim', rimr, (-.20, 1.54, -.13), (.20, 1.92, .02), .0045, 'Head', RUBBER), ('ridge', ridge, (-.03, 1.72, -.13), (.03, 1.93, .22), .0045, 'Head', RUBBER),
    ('ears', ears, (-.24, 1.58, -.10), (.24, 1.79, .08), .0040, 'Head', RUBBER), ('plate', plate, (.0, 1.66, -.04), (.25, 1.83, .22), .0045, 'Head', LEATHER), ('cups', cups, (.0, 1.66, -.04), (.26, 1.84, .23), .0030, 'Head', METAL), ('cupglass', cupglass, (.0, 1.66, -.04), (.26, 1.84, .23), .0035, 'Head', RUBBER), ('slats', slats, (.0, 1.66, -.04), (.26, 1.84, .23), .0025, 'Head', RUBBER),
    ('bellows', bellows, (-.2, 1.47, -.2), (.2, 1.64, .2), .0038, ('Chest', 'Head'), RUBBER), ('ringm', ringm, (-.19, 1.57, -.2), (.19, 1.64, .2), .0036, 'Head', METAL), ('collar', collar, (-.2, 1.44, -.19), (.2, 1.53, .19), .0050, 'Chest', TAN),
    ('packb', packb, (-.22, .97, .1), (.22, 1.50, .37), .0060, 'Chest', CANVAS), ('packs', shellcut, (-.17, 1.22, .2), (.17, 1.54, .40), .0036, 'Chest', SHELL), ('lens1', lens1, (-.105, 1.30, .30), (.105, 1.52, .40), .0030, 'Chest', SHELL), ('lens2', lens2, (-.07, 1.34, .33), (.07, 1.48, .39), .0026, 'Chest', METAL), ('lens3', lens3, (-.065, 1.34, .33), (.065, 1.48, .39), .0030, 'Chest', LENS),
    ('tubes', tubes, (-.22, 1.29, .19), (.22, 1.55, .29), .0042, 'Chest', LEATHER), ('tubeends', tubeends, (-.22, 1.27, .18), (.22, 1.54, .28), .0040, 'Chest', METAL), ('pocket', pocket, (-.17, 1.04, .27), (.12, 1.23, .41), .0048, 'Chest', LEATHER), ('pplate', pplate, (-.14, 1.11, .37), (.08, 1.20, .42), .0026, 'Chest', METAL), ('tab', tab, (-.07, 1.02, .37), (.02, 1.15, .42), .0030, 'Chest', TAN),
    ('straps', straps, (-.25, 1.05, -.2), (.25, 1.61, .22), .0055, 'Chest', LEATHER), ('buckles', buckles, (-.24, 1.14, .08), (.24, 1.48, .2), .0035, 'Chest', METAL), ('belt', belt, (-.19, 1.02, -.17), (.19, 1.09, .17), .0050, 'Hips', LEATHER), ('pouch', pouch, (.04, .97, .12), (.14, 1.09, .2), .0036, 'Hips', LEATHER), ('pouch2', pouch2, (-.19, .97, .07), (.19, 1.08, .14), .0042, 'Hips', LEATHER), ('hooks', hooks, (-.17, .90, .13), (.09, 1.07, .20), .0034, 'Hips', RUBBER)]
for S in 'RL':
    w = j('Wrist'+S); e = w-j('Elbow'+S); e /= np.linalg.norm(e); c = w+e*.10; k = 1 if S == 'R' else -1; an = j('Ankle'+S)
    PARTS += [('glove'+S, glove(S, .95 if S == 'R' else .62), c-.17, c+.17, .0042, 'Hand'+S, TAN if S == 'R' else LEATHER), ('cuff'+S, cuff(S), w-.09, w+.09, .0040, 'Fore'+S, LEATHER), ('boot'+S, boot(S), an+A(-.09, -.11, -.27), an+A(.09, .10, .12), .0060, 'Foot'+S, RUBBER), ('sole'+S, sole(S), an+A(-.10, -.11, -.27), an+A(.10, -.06, .12), .0050, 'Foot'+S, RUBBER), ('shaft'+S, shaft(S), an+A(-.10, -.08, -.12), an+A(.10, .32, .12), .0120, 'Shin'+S, RUBBER)]
PACK = 'packb packs lens1 lens2 lens3 tubes tubeends pocket pplate tab'.split()
def make(p):
    name, f, lo, hi, h, bone, mat = p; V, T = mesh(f, lo, hi, h*Q)
    if name in PACK: V[:, 1] -= .038                          # the pack hangs low enough to show the ribbed neck, the helmet rides a little higher
    elif bone == 'Head': V[:, 1] += .026
    elif name == 'bellows': V[:, 1] += .026*B.smooth((V[:, 1]-1.49)/.10).astype(F)
    N = normals(V, T); a, b = (bone, bone) if isinstance(bone, str) else bone; w = np.zeros(len(V), F) if a == b else B.smooth((V[:, 1]-1.50)/.10).astype(F); return name, V, T, N, a, b, w, mat
if __name__ == '__main__':
    t = time.time(); R = list(ThreadPoolExecutor(8).map(make, PARTS)); o = 0; V, T, N, S, W, G = [], [], [], [], [], {}
    for name, v, tr, n, a, b, w, m in R: V.append(v); T.append(tr+o); N.append(n); S.append(np.tile(np.array([bi(a), bi(b), m], np.uint8), (len(v), 1))); W.append(w); G[name] = (o, len(v)); o += len(v)
    np.savez(out, V=np.concatenate(V), T=np.concatenate(T), N=np.concatenate(N), S=np.concatenate(S), W=np.concatenate(W), names=np.array(list(G)), spans=np.array(list(G.values()))); print(o, 'points', sum(map(len, T)), 'triangles', f'{time.time()-t:.0f}s'); print({k: v[1] for k, v in G.items()})
