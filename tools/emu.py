"""The astronaut of the opening: a bulky moon suit sculpted as distance volumes, numpy only. Metres; x = his right, y up, he faces -z.
python tools/emu.py [detail] -> reference/lab/emu.npz, then models/astro-*.bin through the packer in squeeze.py"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); from sdf import *
Q = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
A = lambda *v: np.array(v, F)
BONES = ['Hips', 'Chest', 'Head', 'UpperR', 'ForeR', 'HandR', 'UpperL', 'ForeL', 'HandL', 'ThighR', 'ShinR', 'FootR', 'ThighL', 'ShinL', 'FootL']; bi = BONES.index
CLOTH, SHELL, DARK, GOLD, GREY, RED, METAL, PANEL = range(8)
J = {'Hips': (0, 1.02, 0), 'Chest': (0, 1.25, 0), 'Neck': (0, 1.56, 0)}
for S, k in (('R', 1), ('L', -1)): J |= {'Shoulder'+S: (.225*k, 1.455, .005), 'Elbow'+S: (.410*k, 1.235, -.025), 'Wrist'+S: (.533*k, 1.040, -.160), 'Hip'+S: (.112*k, .985, 0), 'Knee'+S: (.148*k, .545, -.015), 'Ankle'+S: (.165*k, .125, .02)}
J = {k: A(*v) for k, v in J.items()}
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
R_ = np.random.default_rng(5); DIR = R_.normal(size=(24, 3)).astype(F); DIR /= np.linalg.norm(DIR, axis=1, keepdims=True); PH = (R_.random(24)*6.283).astype(F)
def wob(P, f, s=0, n=5):                                       # soft irregular field, about -1..1
    o = 0
    for i in range(n): j = (s*n+i) % 24; o = o+np.sin((P@DIR[j])*f*(.7+.22*i)+PH[j])
    return o/(n*.62)
def abox(P, c, h, r): return box(np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1), c, h, r)
def sym(P): return np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
def side(S): return 1 if S == 'R' else -1
def puff(u, pitch, amp): return amp*(np.abs(np.sin(np.pi*u/pitch))**.55-.62)                      # a row of soft tubes with sharp valleys
# ------------------------------------------------------------------ soft suit
def seg(P, a, b): e = b-a; L = np.linalg.norm(e); return ((P-a)@(e/L))/L, L
def torso(P):
    d = box(P, (0, 1.355, .0), (.205, .175, .150), .125); d = smin(d, box(P, (0, 1.115, .0), (.178, .13, .138), .12), .09); d = smin(d, box(P, (0, .985, .005), (.196, .115, .152), .125), .07); q = sym(P); d = smin(d, cone(q, A(.10, 1.475, .0), A(.205, 1.455, .0), .112, .112), .05)
    return d
def arm(q):                                                     # q: mirrored to the right side
    s, e, w = J['ShoulderR'], J['ElbowR'], J['WristR']; return chain(q, [(s, .116), (s*.5+e*.5, .108), (e, .096), (e*.45+w*.55, .096), (w, .073)], .03)
def leg(q):
    h, k, a = J['HipR'], J['KneeR'], J['AnkleR']; return chain(q, [(h, .142), (h*.5+k*.5, .139), (k, .120), (k*.55+a*.45, .127), (a, .104)], .04)
def cloth(P):
    q = sym(P); dt, da, dl = torso(P), arm(q), leg(q); s = np.where(P[..., 0] > 0, 1., -1.).astype(F)
    n1, n2, n3 = wob(P, 9, 0), wob(P, 21, 1), wob(P, 46, 2)
    # sleeves: broad creases, tighter round the elbow
    u, L = seg(q, J['ShoulderR'], J['ElbowR']); v, M = seg(q, J['ElbowR'], J['WristR']); el = np.exp(-((u-1)*L/.085)**2); up = st(u, .15, .45)
    fa = puff(u*L+n1*.016+n2*.005, .060, .0095)*(.25+.75*up)*(.65+.5*el)*(v < 0) + puff(v*M+n1*.012+n2*.004, .047, .0085)*(1-.55*st(v, .35, .8))*(v >= 0); fa = fa*(1-.70*el*st(-P[..., 2], .02, .10))+n2*.0022+n3*.0009
    # legs: calm thighs, below the knee a stack of rings
    u, L = seg(q, J['HipR'], J['KneeR']); v, M = seg(q, J['KneeR'], J['AnkleR']); fl = puff(u*L+n1*.022+n2*.007, .088, .0085)*st(u, .1, .5)*.7*(v < 0) + puff(v*M+n1*.011+n2*.004, .0640, .0082)*(v >= 0)*(1-.55*np.exp(-(v/.30)**2))*(1-.7*st(v, .82, 1.)); fl = fl*(1-.80*np.exp(-((P[..., 1]-.545)/.115)**2)*st(P[..., 2], -.05, .05))+n2*.0024+n3*.0009
    ft = (n1*.0045+n2*.0030+n3*.0010)+puff(P[..., 1]+n1*.018, .075, .0065)*np.exp(-((P[..., 1]-1.13)/.075)**2)
    d = smin(dt-ft, dl-fl, .045); d = smin(d, da-fa, .035); return d*.86
def pocket(P):                                                  # flap pockets on both thighs, a little to the front
    q = sym(P); d = np.abs(leg(q)-.004)-.0095; c = J['HipR']*.52+J['KneeR']*.48; w = q-c; ax = J['KneeR']-J['HipR']; ax /= np.linalg.norm(ax); t = A(.80, 0, -.60); t -= ax*(t@ax); t /= np.linalg.norm(t); b = np.cross(ax, t)
    return smax(smax(d, np.abs(w@ax)-.078, .010), smax(np.abs(w@b)-.054, -(w@t), .004), .010)
# ------------------------------------------------------------------ helmet
HC = A(0, 1.762, -.012); FN = A(0, -.26, -1)/np.hypot(1, .26)
def helm(P): d = ell(P, HC, (.193, .196, .205)); return smin(d, ell(P, HC+A(0, -.095, .005), (.172, .085, .178)), .04)
def face(P): return (P-HC)@FN-.072
def shell(P): d = helm(P); d = smax(d, face(P), .012); d = smax(d, HC[1]-.158-P[..., 1], .008); g = np.abs((P-HC)@FN+.055)-.0016; return np.maximum(d, -np.maximum(g, -(helm(P)+.0035)))
def visor(P): return smax(ell(P, HC+A(0, -.004, -.052), (.164, .160, .176)), -face(P)-.03, .004)
def rim(P): return smax(np.abs(helm(P)+.004)-.0135, np.abs(face(P)-.006)-.016, .008)
def pods(P): q = sym(P); c = HC+A(.188, -.030, .012); d = cyl(q, c, (1, 0, .05), .050, .021, .014); return smin(d, cyl(q, c+A(.018, 0, 0), (1, 0, .05), .030, .012, .008), .006)
def lamp(P): q = sym(P); return box(q, HC+A(.146, .124, -.060), (.015, .020, .034), .012)
def neck(P): return smin(torus(P, (0, 1.588, -.002), (0, 1, 0), .158, .017), torus(P, (0, 1.562, 0), (0, 1, 0), .166, .013), .006)
# ------------------------------------------------------------------ backpack
def pack0(P): d = box(P, (0, 1.375, .262), (.212, .375, .108), .040); d = smax(d, (P[..., 1]-1.70)*.80+(P[..., 2]-.330)*.60, .02); return d
def pack(P):
    d = pack0(P); y, z, x = P[..., 1], P[..., 2], np.abs(P[..., 0]); g = lambda t: np.maximum(np.abs(t)-.0026, -(d+.007)); d = np.maximum(d, -np.minimum(np.minimum(g(y-1.565), g(y-1.150)), g(z-.300)))
    r = box(sym(P), (.222, 1.36, .245), (.016, .115, .040), .008); return np.maximum(d, -r)
def packd(P): q = sym(P); d = box(q, (.205, 1.36, .245), (.012, .112, .037), .006); d = np.minimum(d, box(q, (.216, 1.655, .235), (.0035, .036, .024), .003)); d = np.minimum(d, box(q, (.216, 1.075, .245), (.0035, .030, .032), .003)); return np.minimum(d, box(P, (0, 1.36, .369), (.090, .070, .004), .004))
def strap(P):                                                  # harness over the shoulders and round the waist
    q = sym(P); d = torso(P); s = smax(np.abs(d-.006)-.006, np.abs(q[..., 0]-.118-.02*(P[..., 1]-1.4))-.021, .004); s = smax(s, 1.30-P[..., 1], .01); w = smax(np.abs(d-.008)-.008, np.abs(P[..., 1]-1.075)-.017, .004); return np.minimum(s, w)
# ------------------------------------------------------------------ chest box, dials, hoses
def chest(P): d = box(P, (0, 1.345, -.172), (.112, .082, .044), .012); q = sym(P); d = np.minimum(d, box(q, (.062, 1.462, -.128), (.020, .040, .026), .007)); return np.maximum(d, -box(P, (0, 1.362, -.219), (.086, .040, .006), .003))
def chestd(P): d = box(P, (.030, 1.372, -.2145), (.048, .022, .003), .002); d = np.minimum(d, box(P, (-.056, 1.362, -.214), (.020, .032, .004), .002)); return d
def knobs(P):
    d = None
    for x, y in ((-.075, 1.292), (-.030, 1.292), (.015, 1.292), (.060, 1.292), (.012, 1.335), (.046, 1.335), (.078, 1.335)): c = cyl(P, (x, y, -.222), (0, 0, 1), .0105, .011, .003); d = c if d is None else np.minimum(d, c)
    return d
PORT = A(.088, 1.168, -.158)
def ports(P): q = sym(P); a = (.28, -.05, -1); return cyl(q, PORT, a, .033, .017, .006)
def portr(P): q = sym(P); a = A(.28, -.05, -1); return smax(cyl(q, PORT-a*.010, a, .042, .010, .003), .034-np.linalg.norm(np.cross(q-PORT, a/np.linalg.norm(a)), axis=-1), .002)
def bez(p, n=26): p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]; m = len(p)-1; import math; return sum(math.comb(m, i)*(1-t)**(m-i)*t**i*p[i] for i in range(m+1)).astype(F)
HOSE = bez([(.094, 1.166, -.182), (.150, 1.120, -.265), (.275, 1.060, -.175), (.285, 1.110, .02), (.215, 1.150, .19)])
def hose(P):
    q = sym(P); best = np.full(P.shape[:-1], 9., F); s = np.zeros_like(best); L = 0.
    for a, b in zip(HOSE[:-1], HOSE[1:]): e = b-a; l = np.linalg.norm(e); w = q-a; t = np.clip((w@e)/(l*l), 0, 1); d = np.linalg.norm(w-t[..., None]*e, axis=-1); m = d < best; best = np.where(m, d, best); s = np.where(m, L+t*l, s); L += l
    return (best-.0185+.0022*np.cos(s*6.283/.0125))*.8
# ------------------------------------------------------------------ bands, gloves, boots
def ring(S, a, b, t, w, r, th=.006):
    k = side(S); a, b = J[a+'R'], J[b+'R']; c = a*(1-t)+b*t; ax = (b-a)/np.linalg.norm(b-a)
    def f(P): q = P*A(k, 1, 1); p = q-c; y = p@ax; rr = np.linalg.norm(p-y[..., None]*ax, axis=-1); return smax(np.abs(rr-r)-th, np.abs(y)-w, .004)
    return f
def handR():                                                    # rows: across the knuckles, along the hand, out of the back of the hand
    y = J['WristR']-J['ElbowR']; y = y/np.linalg.norm(y); z = A(.62, .30, -.30); z = z-y*(z@y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z])
HR = handR()
def glove(S):
    k = side(S); w = J['WristR']
    def f(P):
        q = ((P*A(k, 1, 1))-w)@HR.T; x, y, z = q[..., 0], q[..., 1], q[..., 2]; d = box(q, (0, .052, .004), (.047, .050, .026), .024); d = smin(d, cone(q, A(0, -.02, 0), A(0, .02, 0), .054, .050), .02)
        # four fingers closed round a rope that runs along x through (.098, -.030)
        r = np.hypot(y-.098, z+.026); an = np.arctan2(z+.026, y-.098)
        for i, fx in enumerate((-.0375, -.0125, .0125, .0375)): rr = .0345-(.002 if i in (0, 3) else 0); t = np.hypot(r-rr, x-fx)-.0148+.0016*np.cos(an*5); t = np.where((an > 2.50) | (an < -2.95), np.maximum(t, .004+.02*np.abs(an-2.8)), t); d = smin(d, t, .0075)
        d = smin(d, chain(q, [(A(-.044, .030, -.010), .021), (A(-.052, .068, -.040), .0175), (A(-.024, .094, -.066), .0155), (A(.004, .102, -.071), .0140)], .008), .012)
        return (d-.0012*wob(q, 90, 3, 4)-.0014*np.sin(y*230)*np.exp(-((y-.012)/.02)**2))*.8
    return f
def cuff(S): return lambda P: np.minimum(ring(S, 'Elbow', 'Wrist', .97, .021, .078, .010)(P), ring(S, 'Elbow', 'Wrist', .87, .010, .088, .007)(P))
def bq(P, S): q = P*A(side(S), 1, 1)-A(J['AnkleR'][0], 0, 0); return q
def last(q): return chain(q, [(A(0, .130, .030), .108), (A(0, .092, .030), .100), (A(.002, .078, -.075), .083), (A(.004, .066, -.165), .070)], .05)
def boot(S):
    def f(P): q = bq(P, S); n = wob(P, 30, 4); d = last(q)-puff(q[..., 1]+n*.006, .040, .006)*st(q[..., 1], .09, .13)*st(q[..., 2], -.10, -.02)-n*.0016; d = smax(d, .030-q[..., 1], .01); return smax(d, q[..., 1]-.225, .02)*.9
    return f
def toe(S):
    def f(P): q = bq(P, S); d = last(q)-.0055-.0030*np.abs(np.sin(q[..., 0]*np.pi/.0135))**.6*st(-q[..., 2], .10, .14); c = q[..., 2]+.098+.9*np.maximum(q[..., 1]-.085, 0); d = smax(d, c, .008); return smax(d, .026-q[..., 1], .006)*.85
    return f
def sole(S):
    def f(P): q = bq(P, S); p = np.stack([q[..., 0], 0*q[..., 1], q[..., 2]], -1); d = np.minimum(cone(p, A(0, 0, .040), A(.002, 0, -.075), .094, .088), cone(p, A(.002, 0, -.075), A(.004, 0, -.168), .088, .076)); d = smax(d, np.abs(q[..., 1]-.020)-.020, .007); return np.maximum(d, -np.maximum(np.abs(q[..., 1]-.020)-.0022, -(d+.004)))
    return f
# name, volume, box, step, material, bone (None = worked out point by point)
H1, H2 = (-.26, 1.55, -.27), (.26, 1.98, .23)
PARTS = [('cloth', cloth, (-.66, .10, -.27), (.66, 1.63, .22), .0080, CLOTH, None), ('pocket', pocket, (-.32, .62, -.2), (.32, .92, .16), .0048, CLOTH, 'Thigh'), ('strap', strap, (-.24, 1.03, -.2), (.24, 1.62, .2), .0066, GREY, 'Chest'),
    ('shell', shell, H1, H2, .0066, SHELL, 'Head'), ('visor', visor, H1, H2, .0072, GOLD, 'Head'), ('rim', rim, H1, H2, .0050, DARK, 'Head'), ('pods', pods, (-.25, 1.66, -.08), (.25, 1.80, .09), .0048, SHELL, 'Head'), ('lamp', lamp, (-.18, 1.84, -.12), (.18, 1.92, 0), .0050, DARK, 'Head'), ('neck', neck, (-.2, 1.53, -.2), (.2, 1.62, .2), .0056, METAL, 'Chest'),
    ('pack', pack, (-.24, .97, .13), (.24, 1.77, .39), .0070, SHELL, 'Chest'), ('packd', packd, (-.23, 1.03, .19), (.23, 1.71, .38), .0050, DARK, 'Chest'),
    ('chest', chest, (-.13, 1.24, -.24), (.13, 1.52, -.08), .0050, PANEL, 'Chest'), ('chestd', chestd, (-.10, 1.31, -.23), (.10, 1.41, -.20), .0036, DARK, 'Chest'), ('knobs', knobs, (-.10, 1.27, -.24), (.10, 1.36, -.20), .0032, METAL, 'Chest'),
    ('ports', ports, (-.14, 1.12, -.20), (.14, 1.22, -.12), .0040, RED, 'Chest'), ('portr', portr, (-.15, 1.11, -.20), (.15, 1.23, -.10), .0040, METAL, 'Chest'), ('hose', hose, (-.30, 1.05, -.26), (.30, 1.20, .22), .0044, PANEL, 'Chest')]
for S in 'RL':
    k = side(S); w, a, kn, h = (J[n+'R']*A(k, 1, 1) for n in ('Wrist', 'Ankle', 'Knee', 'Hip')); b = h*.14+kn*.86
    PARTS += [('band'+S, ring(S, 'Hip', 'Knee', .80, .015, .1385, .0085), b-.19, b+.19, .0056, RED, 'Thigh'+S), ('glove'+S, glove(S), w-.17, w+.17, .0046, GREY, 'Hand'+S), ('cuff'+S, cuff(S), w-.13, w+.12, .0052, PANEL, 'Fore'+S),
        ('boot'+S, boot(S), a+A(-.14, -.13, -.28), a+A(.14, .13, .17), .0070, CLOTH, 'Foot'+S), ('toe'+S, toe(S), a+A(-.13, -.13, -.28), a+A(.13, .06, -.04), .0052, GREY, 'Foot'+S), ('sole'+S, sole(S), a+A(-.13, -.14, -.28), a+A(.13, -.07, .17), .0060, GREY, 'Foot'+S)]
def weigh(V):                                                   # which two bones carry each point of the soft suit
    q = sym(V); R = V[:, 0] > 0; n = len(V); W = np.zeros((n, 15), F); half = lambda b, w: (np.add.at(W, (np.arange(n), np.where(R, bi(b+'R'), bi(b+'L'))), w))
    arm_ = st(torso(V)-arm(q), -.030, .035); u, L = seg(q, J['ShoulderR'], J['ElbowR']); v, M = seg(q, J['ElbowR'], J['WristR']); x = J['ElbowR']; d = (J['ElbowR']-J['ShoulderR'])/L+(J['WristR']-J['ElbowR'])/M; d /= np.linalg.norm(d); a1 = arm_*st(u*L, -.075, .085); a2 = arm_*st((q-x)@d, -.080, .080)
    leg_ = st(V[:, 1], 1.045, .905)*st(q[:, 0], -.02, .055); l2 = st(V[:, 1], .545+.115, .545-.115); l3 = st(V[:, 1], .235, .165); up = st(V[:, 1], 1.03, 1.20)
    body_ = (1-a1)*(1-leg_); W[:, bi('Chest')] += body_*up; W[:, bi('Hips')] += body_*(1-up); half('Upper', a1*(1-a2)); half('Fore', a1*a2); g = (1-a1)*leg_; half('Thigh', g*(1-l2)); half('Shin', g*l2*(1-l3)); half('Foot', g*l2*l3)
    o = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return o[:, 0], o[:, 1], w[:, 1]
def make(p):
    name, f, lo, hi, h, mat, bone = p; V, T = mesh(f, lo, hi, h*Q); V, T = compact(V, T); N = grad(f, V, h*.6).astype(F)
    if bone is None: a, b, w = weigh(V)
    elif bone == 'Thigh': a = np.where(V[:, 0] > 0, bi('ThighR'), bi('ThighL')); b, w = a, np.zeros(len(V), F)
    else: a = np.full(len(V), bi(bone)); b, w = a, np.zeros(len(V), F)
    return name, f, V, T, N, a, b, w, mat
SOLID = [cloth, shell, visor, pack0, chest, hose, neck]+[boot('R'), boot('L'), glove('R'), glove('L')]
def shade_ao(V, N):
    o = np.zeros(len(V), F); 
    for h, k in ((.008, .9), (.022, .7), (.055, .55), (.13, .42)): P = V+N*h; d = np.minimum.reduce([np.clip(f(P), -.2, h) for f in SOLID]); o += k*np.clip((h-d)/h, 0, 1.4)
    return np.clip(1.10-o*.52, .06, 1)
if __name__ == '__main__':
    t = time.time()
    with ThreadPoolExecutor(8) as ex: M = list(ex.map(make, PARTS)); AO = list(ex.map(lambda m: shade_ao(m[2], m[4]), M))
    o = 0; V, T, S, X, W, Z = [], [], [], [], [], []
    for (name, f, v, tr, n, a, b, w, mat), ao in zip(M, AO): V.append(v); T.append(tr+o); S.append(np.stack([a, b, np.full(len(v), mat)], 1)); X.append(ao); W.append(w); o += len(v); Z.append((name, len(v)))
    V, T, S, X, W = map(np.concatenate, (V, T, S, X, W)); print(o, 'points', len(T), 'triangles', f'{time.time()-t:.0f}s', Z)
    np.savez('reference/lab/emu.npz', V=V, T=T, S=S, X=X, W=W)
