"""Hard and soft gear of the suit, sculpted as distance volumes in the bind pose. python gear.py [detail] -> ../models/gear.npz
Detail 1 = fine, 1.6 = light. Every point: bone A, bone B, share of B, material."""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np, sys, time, body as B
from concurrent.futures import ThreadPoolExecutor
from sdf import *
Q = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0; out = sys.argv[2] if len(sys.argv) > 2 else '../models/gear.npz'
SHELL, DARK, METAL, GLASS, LIGHT, BODY, ACCENT, GREY = range(1, 9)
bi = B.BONES.index; j = lambda n: B.J0[n]; A = lambda *v: np.array(v, F)
HC = A(0, 1.722, 0)
def helm(P): d = ell(P, HC+A(0, 0, .012), (.176, .176, .188)); d = smin(d, ell(P, HC+A(0, -.075, .0), (.160, .085, .165)), .03); return d
FACE = A(0, .10, -1)/np.hypot(1, .1)                        # way the face opening looks
def face(P): return (P-HC)@FACE-.062
def shell(P):
    d = helm(P); d = smax(d, face(P), .006); d = smax(d, HC[1]-.118-P[..., 1], .008); return np.maximum(d, -np.maximum(np.abs(P[..., 1]-HC[1]+.062)-.0013, -(helm(P)+.003)))
def visor(P): return np.maximum(ell(P, HC+A(0, -.006, -.066), (.158, .156, .150)), -face(P)-.02)
def rimr(P): h_ = np.abs(helm(P)-.002)-.007; return smax(h_, np.abs(face(P)+.004)-.012, .006)
def band(P): return smax(np.abs(helm(P)-.003)-.006, np.abs(face(P)-.030)-.009, .004)                                 # dark band behind the visor
def side(P): return np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
POD = A(.176, HC[1]-.012, .012)
def podr(P): return cyl(side(P), POD-A(.006, 0, 0), (1, .06, .04), .052, .013, .005)
def pod(P): return cyl(side(P), POD+A(.006, 0, 0), (1, .06, .04), .043, .013, .007)
LAMP = A(.147, HC[1]+.114, -.014)
def lamp(P): return smin(box(side(P), LAMP, (.017, .013, .040), .010), box(side(P), LAMP-A(.012, .014, -.004), (.010, .012, .024), .006), .008)
def lampg(P): return box(side(P), LAMP+A(0, 0, -.038), (.011, .008, .005), .004)
def bellows(P):
    y = P[..., 1]; t = np.clip((y-1.485)/.13, 0, 1); r = .152+.018*t-.012*np.sin(np.pi*t); q = np.hypot(P[..., 0]/1.0, (P[..., 2]-.004)/1.04); w = .0065*np.abs(np.sin((y-1.485+P[..., 2]*.10)*np.pi/.0245)); return smax(smax(np.abs(q-r+.010)-.010-w+.002, 1.482-y, .008), y-1.625, .008)*.8
def ringm(P): return np.minimum(torus(P*A(1, 1, .97), (0, 1.612, .004), (0, 1, .03), .1665, .0085), torus(P*A(1, 1, .97), (0, 1.598, .004), (0, 1, .03), .168, .0045))
def collar(P): d = torus(P*A(.86, 1, 1), (0, 1.487, .006), (0, 1, .10), .140, .017); return d
# ---- backpack
def rr(P, c, r, k): q = np.stack([np.abs(P[..., 0]-c[0])-r[0]+k, np.abs(P[..., 1]-c[1])-r[1]+k], -1); return np.hypot(np.maximum(q[..., 0], 0), np.maximum(q[..., 1], 0))+np.minimum(np.maximum(q[..., 0], q[..., 1]), 0)-k      # rounded rectangle seen from behind
def body_(P): w = 1-.10*np.clip((P[..., 1]-1.24)/.24, 0, 1); q = np.stack([P[..., 0]/w, P[..., 1], P[..., 2]], -1); return smin(box(q, (0, 1.250, .232), (.170, .212, .096), .056), box(q, (0, 1.075, .226), (.158, .078, .084), .050), .03)*.92
def packb(P): d = body_(P); g = np.minimum(np.abs(P[..., 2]-.232)-.0016, np.where(P[..., 2] > .2, np.abs(P[..., 1]-1.150)-.0016, 1)); return smax(d, -np.maximum(g, -d-.004), .002)         # joint round the sides and across
BACK = lambda P, up: np.abs(body_(P)-up)                     # follows the curve of the shell
def packr(P): return smax(BACK(P, .002)-.005, np.maximum(rr(P, (0, 1.315), (.128, .128), .046), .27-P[..., 2]), .003)      # dark bed under the lid
def packs(P): d = smax(BACK(P, .006)-.009, np.maximum(rr(P, (0, 1.315), (.119, .119), .040), .27-P[..., 2]), .005); return smax(d, -rr(P, (0, 1.330), (.019, .068), .018), .003)
def packl(P): return smax(BACK(P, .006)-.0035, np.maximum(rr(P, (0, 1.330), (.0075, .056), .007), .27-P[..., 2]), .002)     # strip of light
def vent(P): d = smax(BACK(P, .003)-.006, np.maximum(rr(P, (0, 1.092), (.104, .036), .016), .25-P[..., 2]), .003); return smax(d, -np.maximum(np.maximum(np.abs((P[..., 1]-1.092)*62 % 1-.5)/62-.0042, np.abs(P[..., 0])-.086), .001-body_(P)), .002)
def handle(P): q = side(P); return np.minimum(cone(q, A(-.01, 1.488, .226), A(.044, 1.488, .226), .0075, .0075), cone(q, A(.044, 1.488, .226), A(.056, 1.452, .226), .0075, .0095))
def belt(P): q = np.hypot(P[..., 0]/.166, P[..., 2]/.140); return smax(np.abs((q-1)*.150)-.006, np.abs(P[..., 1]-1.055)-.021, .005)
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
    R, w = handf(S), j('Wrist'+S).astype(F); return lambda P: (lambda q: smax(smax(np.abs(np.hypot(q[..., 0], q[..., 2])-.052)-.007, q[..., 1]-.030, .006), -.022-q[..., 1], .006))((P-w)@R)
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
PARTS = [('shell', shell, (-.21, 1.58, -.12), (.21, 1.92, .22), .0052, 'Head', SHELL), ('visor', visor, (-.18, 1.55, -.24), (.18, 1.9, -.03), .0075, 'Head', GLASS), ('rim', rimr, (-.20, 1.54, -.13), (.20, 1.92, .02), .0045, 'Head', DARK), ('band', band, (-.21, 1.54, -.13), (.21, 1.93, .08), .0045, 'Head', ACCENT),
    ('podr', podr, (-.24, 1.63, -.06), (.24, 1.79, .09), .0036, 'Head', DARK), ('pod', pod, (-.24, 1.63, -.06), (.24, 1.79, .09), .0034, 'Head', SHELL), ('lamp', lamp, (-.19, 1.77, -.09), (.19, 1.88, .05), .0032, 'Head', DARK), ('lampg', lampg, (-.18, 1.80, -.08), (.18, 1.87, -.03), .0026, 'Head', LIGHT),
    ('bellows', bellows, (-.2, 1.47, -.2), (.2, 1.64, .2), .0042, ('Chest', 'Head'), GREY), ('ringm', ringm, (-.19, 1.57, -.2), (.19, 1.64, .2), .0036, 'Head', METAL), ('collar', collar, (-.2, 1.44, -.19), (.2, 1.53, .19), .0050, 'Chest', DARK),
    ('packb', packb, (-.20, .98, .1), (.20, 1.49, .35), .0050, 'Chest', BODY), ('packr', packr, (-.15, 1.17, .24), (.15, 1.46, .36), .0038, 'Chest', DARK), ('packs', packs, (-.14, 1.18, .24), (.14, 1.45, .36), .0034, 'Chest', SHELL), ('packl', packl, (-.02, 1.26, .30), (.02, 1.40, .36), .0022, 'Chest', LIGHT), ('vent', vent, (-.12, 1.04, .24), (.12, 1.14, .35), .0030, 'Chest', DARK), ('handle', handle, (-.08, 1.43, .20), (.08, 1.51, .25), .0036, 'Chest', DARK),
    ('belt', belt, (-.19, 1.02, -.17), (.19, 1.09, .17), .0050, 'Hips', GREY)]
for S in 'RL':
    w = j('Wrist'+S); e = w-j('Elbow'+S); e /= np.linalg.norm(e); c = w+e*.10; k = 1 if S == 'R' else -1; an = j('Ankle'+S)
    PARTS += [('glove'+S, glove(S, .95 if S == 'R' else .62), c-.17, c+.17, .0042, 'Hand'+S, GREY), ('cuff'+S, cuff(S), w-.09, w+.09, .0040, 'Fore'+S, ACCENT), ('boot'+S, boot(S), an+A(-.09, -.11, -.27), an+A(.09, .10, .12), .0060, 'Foot'+S, GREY), ('sole'+S, sole(S), an+A(-.10, -.11, -.27), an+A(.10, -.06, .12), .0050, 'Foot'+S, DARK), ('shaft'+S, shaft(S), an+A(-.10, -.08, -.12), an+A(.10, .32, .12), .0120, 'Shin'+S, GREY)]
PACK = 'packb packr packs packl vent handle'.split()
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
