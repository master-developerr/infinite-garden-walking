"""The astronaut, sculpted as distance volumes and measured off the side photograph (tools/side.webp). numpy only.
Metres; x = his right, y up, he faces -z. The photograph looks along -x: z = (560-X)/1400, y = 1.98-Y/1400. Only his right half is made; the browser mirrors it.
python tools/man.py [detail] -> reference/lab/man.npz (then tools/skin.py paints it and tools/pack15.py packs it)"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); from sdf import *
Q = float(sys.argv[1]) if len(sys.argv) > 1 and __name__ == '__main__' else 1.0
A = lambda *v: np.array(v, F)
def at(x, X, Y): return A(x, 1.98-Y/1400, (560-X)/1400)           # a point of the photograph, x metres to his right
BONES = ['Hips', 'Chest', 'Head', 'UpperR', 'ForeR', 'HandR', 'FingR', 'TipR', 'ThumbR', 'UpperL', 'ForeL', 'HandL', 'FingL', 'TipL', 'ThumbL', 'ThighR', 'ShinR', 'FootR', 'ThighL', 'ShinL', 'FootL']; bi = BONES.index
CLOTH, SHELL, DARK, GOLD, GREY, RED, METAL, PANEL = range(8)
J = {'Hips': A(0, 1.00, 0), 'Chest': A(0, 1.20, -.01), 'Neck': at(0, 640, 560), 'Shoulder': at(.248, 510, 700), 'Elbow': at(.338, 478, 1130), 'Wrist': at(.378, 655, 1512), 'Hip': A(.118, .985, 0), 'Knee': A(.150, .535, -.005), 'Ankle': A(.165, .125, .02)}
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
R_ = np.random.default_rng(5); DIR = R_.normal(size=(24, 3)).astype(F); DIR /= np.linalg.norm(DIR, axis=1, keepdims=True); PH = (R_.random(24)*6.283).astype(F)
def wob(P, f, s=0, n=5):
    o = 0
    for i in range(n): j = (s*n+i) % 24; o = o+np.sin((P@DIR[j])*f*(.7+.22*i)+PH[j])
    return o/(n*.62)
def sym(P): return np.stack([np.abs(P[..., 0]), P[..., 1], P[..., 2]], -1)
def puff(u, pitch, amp): return amp*(np.abs(np.sin(np.pi*u/pitch))**.6-.62)
def seg(P, a, b): e = b-a; L = np.linalg.norm(e); return ((P-a)@(e/L))/L, L
def tube(P, pts, k=.03):                                        # radius changes along the points, elliptical if a pair is given
    return chain(P, pts, k)
# ------------------------------------------------------------------ soft suit
def torso(P):
    q = sym(P); d = box(P, (0, 1.335, -.028), (.225, .205, .200), .150); d = smin(d, box(P, (0, 1.10, -.030), (.218, .17, .208), .165), .08); d = smin(d, box(P, (0, .935, -.004), (.224, .125, .188), .160), .09)
    d = smin(d, cone(q, A(.09, 1.500, .005), A(.225, 1.480, .030), .115, .128), .07); n = at(0, 668, 575); w = P-n; a = A(0, .922, -.388); y = w@a; r = np.linalg.norm(w-y[..., None]*a, axis=-1); return smin(d, smax(r-.178+.25*np.maximum(-y, 0)*0, np.abs(y+.045)-.055, .03), .07)
def arm(q): return chain(q, [(at(.255, 512, 722), .138), (at(.283, 508, 860), .143), (at(.322, 480, 1010), .113), (at(.338, 480, 1130), .107), (at(.352, 540, 1280), .106), (at(.366, 612, 1405), .097), (at(.376, 650, 1500), .072)], .05)
def leg(q): p = np.stack([(q[..., 0]-.150)*1.20, q[..., 1], q[..., 2]], -1); return chain(p, [((-.022, .985, .000), .166), ((-.012, .760, .006), .160), ((-.004, .620, .002), .142), ((.0, .535, -.006), .130), ((.006, .37, .012), .127), ((.012, .22, .022), .119)], .06)*.92
HEM = .238                                                     # metres from the shoulder: here the upper sleeve ends and lies over the lower one
def suit_(P, low):
    q = sym(P); dt, da, dl = torso(P), arm(q), leg(q); n1, n2 = wob(P, 9, 0), wob(P, 21, 1)
    s, e, w = J['Shoulder'], J['Elbow'], J['Wrist']; u, L = seg(q, s, e); v, M = seg(q, e, w)
    pad = .010*st(u*L, .245, .225)*st(u*L, -.12, .02); cuff_ = .009*st(v*M, .165, .180)                                     # the sleeve pad with its open hem, the gauntlet
    fa = pad+cuff_*(1-st(v*M, .30, .33))+puff(v*M+n1*.008, .040, .0045)*np.exp(-((v*M-.0)/.055)**2)+n1*.0022+n2*.0012
    k, a = J['Knee'], J['Ankle']; y = P[..., 1]; fl = puff(y+n1*.010+n2*.004, .070, .0085)*st(y, .60, .53)*st(y, .165, .215)+n1*.0030+n2*.0016
    ft = n1*.0042+n2*.0018+puff(y+n1*.02, .085, .006)*np.exp(-((y-1.02)/.05)**2)
    if low: return smax(smax(da-fa+pad*.35, (q-J['Wrist'])@HY+.012, .010), .205-u*L, .006)*.9                             # a sleeve of its own, so that the arm can leave the hip
    leg_ = smax(dl-fl, .178-y, .012); d = smin(dt-ft, leg_, .05); return smin(d, smax(da-fa, u*L-HEM, .008), .035)*.9
def cloth(P): return suit_(P, False)
def sleeve(P): return suit_(P, True)
def pocket(P):
    q = sym(P); d = np.abs(leg(q)-.005)-.0085; X = 560-q[..., 2]*1400; Y = (1.98-q[..., 1])*1400; flap = np.maximum(np.maximum(438-X, X-772), np.maximum(1760+(X-440)*.13-Y, Y-1895-(X-440)*.17))/1400
    return smax(smax(d, flap, .008), .16-q[..., 0]+0*d, .004)
# ------------------------------------------------------------------ helmet
HC = at(0, 715, 330); VC = at(0, 800, 365)
NC, NA = at(0, 668, 540), A(0, .922, -.388)
def helm0(P):
    d = ell(P, HC, (.200, .2155, .206)); w = P-NC; y = w@NA; r = np.linalg.norm((w-y[..., None]*NA)*A(1.06, 1, 1), axis=-1); return smin(d, smax(r-.172+.10*np.maximum(y, 0), np.abs(y-.045)-.055, .02), .045)
def mouth(P): Z = (560-P[..., 2]*1400-1010)/270; Y = ((1.98-P[..., 1])*1400-390)/200; k = np.hypot(Z, Y); return (k-1)*.150                                      # the opening, seen from the side an ellipse
def helm(P): d = helm0(P); m = mouth(P); lip = st(P[..., 1], 1.70, 1.80); return d-.011*lip*st(m, .060, .040)*st(m, -.03, .0)-.004*(1-lip)*st(m, .034, .026)
def shell(P): d = helm(P); d = smax(d, -mouth(P), .010); w = (P-NC)@NA; return smax(d, .004-w, .006)
def visor(P): return smax(ell(P, VC, (.180, .196, .1695)), mouth(P)-.022, .004)
def rim(P): d = helm(P); return smax(smax(np.abs(d+.013)-.010, np.abs(mouth(P)-.001)-.007, .003), .02-(P-NC)@NA, .004)
def pods(P): q = sym(P); c = at(.196, 672, 297); d = cyl(q, c, (1, .04, .0), .0515, .024, .007); return smin(d, cyl(q, at(.176, 752, 318), (1, 0, -.18), .034, .014, .006), .004)
def ringm(P):
    w = P-NC; y = w@NA; r = np.linalg.norm((w-y[..., None]*NA)*A(1.05, 1, 1), axis=-1); d = np.maximum(np.abs(r-.180)-.014, np.abs(y)-.0125); g = np.maximum(np.abs(y)-.0018, .1885-r); return np.maximum(d, -g)
def latch(P): return cyl(P, at(.0, 914, 641), (0, -.25, -1), .012, .013, .004)
# ------------------------------------------------------------------ backpack
def bag(P, c, h, r, puffy): d = box(P, c, h, r); w = np.abs(P-np.asarray(c, F))/np.asarray(h, F); return d-puffy*np.clip(1-w.max(-1)*0-(np.sort(w, -1)[..., 1])**2, 0, 1)
def pack(P):
    lo = bag(P, at(0, 186, 1030), (.232, .302, .103), .036, .012); p = P.copy(); c = at(0, 238, 440); p = (P-c); a = -.10; ca, sa = np.cos(a), np.sin(a); z, y = p[..., 2]*ca-p[..., 1]*sa, p[..., 2]*sa+p[..., 1]*ca; p = np.stack([p[..., 0], y, z], -1)
    up = bag(p, (0, 0, 0), (.212, .118, .128), .045, .014); return smin(lo, up, .006)
def packd(P):                                                   # the port with the hose, a vent on the back, two buckles
    q = sym(P); d = cyl(q, at(.240, 188, 1205), (1, 0, 0), .034, .012, .005); return d
def packv(P): d = cyl(P, at(0, 40, 780), (0, 0, 1), .030, .010, .004); q = sym(P); d = np.minimum(d, box(q, at(.150, 38, 640), (.016, .024, .008), .004)); return np.minimum(d, box(q, at(.150, 38, 1300), (.016, .024, .008), .004))
def path(P, pts):
    best = None
    for a, b in zip(pts[:-1], pts[1:]): d = cone(P, a, b, 0, 0); best = d if best is None else np.minimum(best, d)
    return best
STRAP = [at(.165, 330, 560), at(.150, 520, 505), at(.150, 640, 560), at(.150, 740, 690), at(.135, 850, 860)]; CROSS = [at(.120, 880, 1000), at(.185, 800, 1100), at(.235, 660, 1230), at(.245, 520, 1235), at(.24, 360, 1225)]
def strap(P):
    q = sym(P); d = np.abs(cloth(P)/.9-.0055)-.0050; s = np.minimum(path(q, STRAP), path(q, CROSS))-.024; return smax(d, s, .003)
# ------------------------------------------------------------------ chest box, ports, hoses
def chest(P):
    d = box(P, at(0, 918, 878), (.128, .094, .056), .014); f = -P[..., 2]-.3105                                         # front plate, set in
    r = box(P, (.0, 1.353, -.314), (.104, .070, .0045), .003); return np.maximum(d, -r)
def chestp(P): q = sym(P); d = box(P, (-.052, 1.366, -.3095), (.040, .044, .0045), .003); return np.minimum(d, box(P, (.050, 1.386, -.3095), (.042, .024, .0045), .003))
def chestd(P): d = box(P, (-.052, 1.372, -.3135), (.030, .028, .0025), .001); return np.minimum(d, box(P, (.050, 1.386, -.3135), (.034, .015, .0025), .001))
def knobs(P):
    d = None
    for x, y in ((.022, 1.336), (.050, 1.336), (.078, 1.336)): c = cyl(P, (x, y, -.3165), (0, 0, 1), .0100, .010, .003); d = c if d is None else np.minimum(d, c)
    for x, X in ((-.09, 856), (0, 922), (.09, 922)): d = np.minimum(d, cyl(P, at(x, X, 738), (0, 1, 0), .0095, .011, .003))
    return d
def knobr(P): return np.minimum(cyl(P, at(-.070, 1006, 935), (0, 0, 1), .018, .014, .004), cyl(P, (-.024, 1.312, -.3165), (0, 0, 1), .0095, .008, .003))
PORT = at(.108, 880, 1062)
def ports(P): q = sym(P); a = A(.35, -.10, -1); d = cyl(q, PORT, a, .033, .020, .007); return smin(d, cyl(q, PORT+A(.006, -.026, -.014), (.15, -1, -.25), .026, .020, .005), .010)
def portr(P): q = sym(P); a = A(.35, -.10, -1); return np.minimum(cyl(q, PORT-a*.022, a, .041, .012, .004), cyl(q, PORT+A(.010, -.050, -.020), (.15, -1, -.25), .0285, .007, .003))
def spline(p, n=9):
    p = np.array(p, float); p = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); o = []
    for i in range(1, len(p)-2):
        for t in np.arange(n)/n: a, b, c, d = p[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[p[-2]]).astype(F)
HOSE = spline([at(.118, 892, 1122), at(.170, 852, 1215), at(.236, 760, 1365), at(.282, 640, 1480), at(.300, 500, 1548), at(.302, 335, 1590), at(.292, 215, 1530), at(.276, 166, 1390), at(.262, 164, 1270), at(.246, 188, 1205)])
def hose(P):
    q = sym(P); best = np.full(P.shape[:-1], 9., F); s = np.zeros_like(best); L = 0.
    for a, b in zip(HOSE[:-1], HOSE[1:]): e = b-a; l = np.linalg.norm(e); w = q-a; t = np.clip((w@e)/(l*l), 0, 1); d = np.linalg.norm(w-t[..., None]*e, axis=-1); m = d < best; best = np.where(m, d, best); s = np.where(m, L+t*l, s); L += l
    return best-.0245+.0010*np.cos(s*6.283/.026)
# ------------------------------------------------------------------ gloves with real fingers. Hand frame: across the knuckles (towards the thumb), along the hand, out of its back
HY = at(.386, 694, 1700)-J['Wrist']; HY /= np.linalg.norm(HY); HZ = A(1, .10, .10); HZ = HZ-HY*(HZ@HY); HZ /= np.linalg.norm(HZ); HX = np.cross(HZ, HY); HR = np.stack([HX, HY, HZ])
KN, MID = .098, .046                                           # wrist to knuckles, knuckle to middle joint
def curl(a): return A(0, np.cos(a), -np.sin(a))
FA, FB = .34, 1.05                                             # how far the fingers are bent in the sculpt
def hand(P): return (P-J['Wrist'])@HR.T
def fingers(q):
    d = None
    for i, fx in enumerate((-.0495, -.0165, .0165, .0490)):
        k = (.90, 1.0, 1.0, .94)[i]; r = (.0158, .0172, .0174, .0168)[i]; a = A(fx*.92, KN-.010*(i == 0)-.004*(i == 3), .004); b = a+curl(FA)*MID*k; c = b+curl(FB)*.036*k; e = chain(q, [(a, r+.0012), (b, r), (c, r*.93)], .006); d = e if d is None else np.minimum(d, e)
    return d
TH = [A(.040, .028, -.012), A(.072, .064, -.026), A(.078, .098, -.036), A(.072, .124, -.044)]
def thumb(q): return chain(q, list(zip(TH, (.026, .0215, .0185, .0160))), .012)
def glove(P):
    q = hand(P); d = box(q, (0, .056, .000), (.064, .052, .0275), .0265); d = smin(d, cone(q, A(0, -.035, 0), A(0, .02, 0), .062, .058), .03); d = smin(d, fingers(q), .010); d = smin(d, thumb(q), .016); return smax(d, -.030-q[..., 1], .006)-.0010*wob(q, 60, 3, 4)
def cuff(P): q = hand(P); return smax(np.abs(np.hypot(q[..., 0], q[..., 2]*1.02)-.0715)-.0065, np.abs(q[..., 1]+.004-.10*q[..., 0])-.0085, .003)
def band(P): q = sym(P); p = q-A(.148, .575, 0); y = p@A(0, .985, -.17); r = leg(q); return smax(np.abs(r-.003)-.0075, np.abs(y)-.0135, .004)
# ------------------------------------------------------------------ boots
def bq(P): return P-A(J['Ankle'][0], 0, 0)
def last(q): return chain(q, [(A(0, .150, .030), .112), (A(0, .098, .032), .106), (A(.002, .084, -.075), .090), (A(.004, .072, -.172), .076)], .05)
def boot(P): q = bq(P); n = wob(P, 30, 4); d = last(q)-puff(q[..., 1]+n*.006, .042, .005)*st(q[..., 1], .10, .14)*st(q[..., 2], -.10, -.02)-n*.0014; d = smax(d, .032-q[..., 1], .01); return smax(d, q[..., 1]-.235, .02)*.9
def toe(P): q = bq(P); d = last(q)-.0060-.0032*np.abs(np.sin(q[..., 0]*np.pi/.0150))**.6*st(-q[..., 2], .10, .15); c = q[..., 2]+.100+.9*np.maximum(q[..., 1]-.095, 0); return smax(smax(d, c, .008), .028-q[..., 1], .006)*.85
def sole(P): q = bq(P); p = np.stack([q[..., 0], 0*q[..., 1], q[..., 2]], -1); d = np.minimum(cone(p, A(0, 0, .042), A(.002, 0, -.075), .100, .094), cone(p, A(.002, 0, -.075), A(.004, 0, -.176), .094, .082)); d = smax(d, np.abs(q[..., 1]-.022)-.022, .007); return np.maximum(d, -np.maximum(np.abs(q[..., 1]-.022)-.0022, -(d+.004)))
# name, volume, box, step, material, bone, mirrored
H1, H2 = (-.26, 1.50, -.40), (.26, 2.00, .13); W_, K_ = J['Wrist'], J['Ankle']
PARTS = [('cloth', cloth, (-.55, .16, -.34), (.55, 1.66, .26), .0150, CLOTH, None, 1), ('sleeve', sleeve, (.19, .84, -.20), (.54, 1.34, .20), .0125, CLOTH, 'Sleeve', 1), ('pocket', pocket, (.1, .54, -.2), (.34, .75, .12), .0090, CLOTH, 'Knee', 1), ('strap', strap, (-.3, 1.05, -.33), (.3, 1.68, .26), .0078, CLOTH, 'Chest', 1),
    ('shell', shell, H1, H2, .0105, SHELL, 'Head', 1), ('visor', visor, H1, H2, .0120, GOLD, 'Head', 1), ('rim', rim, H1, H2, .0065, DARK, 'Head', 1), ('pods', pods, (.13, 1.68, -.20), (.24, 1.84, .0), .0070, SHELL, 'Head', 1), ('ringm', ringm, (-.23, 1.47, -.30), (.23, 1.72, .14), .0072, METAL, 'Chest', 1), ('latch', latch, (-.05, 1.49, -.30), (.05, 1.56, -.22), .0050, RED, 'Chest', 1),
    ('pack', pack, (-.27, .92, .04), (.27, 1.82, .40), .0135, CLOTH, 'Chest', 1), ('packd', packd, (.2, 1.06, .2), (.28, 1.18, .32), .0060, PANEL, 'Chest', 1), ('packv', packv, (-.19, 1.0, .34), (.19, 1.6, .40), .0070, DARK, 'Chest', 1),
    ('chest', chest, (-.15, 1.24, -.33), (.15, 1.46, -.18), .0085, PANEL, 'Chest', 0), ('chestp', chestp, (-.11, 1.30, -.325), (.11, 1.43, -.29), .0058, METAL, 'Chest', 0), ('chestd', chestd, (-.10, 1.32, -.32), (.10, 1.42, -.30), .0050, DARK, 'Chest', 0), ('knobs', knobs, (-.12, 1.30, -.34), (.12, 1.48, -.18), .0046, METAL, 'Chest', 0), ('knobr', knobr, (-.10, 1.28, -.34), (.0, 1.35, -.29), .0050, RED, 'Chest', 0),
    ('ports', ports, (.04, 1.14, -.30), (.18, 1.28, -.16), .0058, RED, 'Chest', 1), ('portr', portr, (.04, 1.13, -.30), (.18, 1.29, -.14), .0056, DARK, 'Chest', 1), ('hose', hose, (.07, .80, -.29), (.36, 1.22, .32), .0085, CLOTH, 'Hose', 1),
    ('glove', glove, W_-.17, W_+.17, .0062, GREY, 'Glove', 1), ('cuff', cuff, W_-.11, W_+.11, .0068, METAL, 'ForeR', 1), ('band', band, (-.0, .50, -.2), (.34, .66, .2), .0085, RED, 'Knee', 1),
    ('boot', boot, K_+A(-.15, -.13, -.30), K_+A(.15, .14, .18), .0100, CLOTH, 'FootR', 1), ('toe', toe, K_+A(-.14, -.13, -.30), K_+A(.14, .07, -.04), .0062, GREY, 'FootR', 1), ('sole', sole, K_+A(-.14, -.14, -.30), K_+A(.14, -.07, .18), .0080, GREY, 'FootR', 1)]
def pair(n, a, b, w): return np.full(n, bi(a)), np.full(n, bi(b)), w.astype(F)
def weigh(V):
    n = len(V); W = np.zeros((n, len(BONES)), F); q = V; arm_ = st(np.minimum(torso(V), leg(q))-arm(q), -.035, .040)*st(V[:, 1], 1.10, 1.17); s, e, w = J['Shoulder'], J['Elbow'], J['Wrist']; u, L = seg(q, s, e); d = (e-s)/L+(w-e)/np.linalg.norm(w-e); d /= np.linalg.norm(d)
    a1 = arm_*st(u*L, -.085, .095); a2 = arm_*st((q-e)@d, -.085, .085); leg_ = st(V[:, 1], 1.050, .895)*st(q[:, 0], .0, .075); l2 = st(V[:, 1], .535+.115, .535-.115); up = st(V[:, 1], .99, 1.16); body = (1-a1)*(1-leg_)
    for b, x in (('Chest', body*up), ('Hips', body*(1-up)), ('UpperR', a1*(1-a2)), ('ForeR', a1*a2), ('ThighR', (1-a1)*leg_*(1-l2)), ('ShinR', (1-a1)*leg_*l2)): W[:, bi(b)] += x
    o = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return o[:, 0], o[:, 1], w[:, 1]
def weigh_glove(V):
    q = hand(V); y = q[:, 1]; t = thumb(q) < np.minimum(fingers(q), box(q, (0, .056, 0), (.064, .052, .0275), .0265))-.002; f = (fingers(q) < .004)&~t; a = np.full(len(V), bi('HandR')); b, w = a.copy(), np.zeros(len(V), F)
    m = ~t&(y < KN+MID*.45); b[m] = bi('FingR'); w[m] = st(y[m], KN-.020, KN+.008); m = ~t&(y >= KN+MID*.45); a[m] = bi('FingR'); b[m] = bi('TipR'); g = (q-A(0, KN, .004))@curl(FA); w[m] = st(g[m], MID-.010, MID+.008); b[t] = bi('ThumbR'); w[t] = st(((q-TH[0])@((TH[2]-TH[0])/np.linalg.norm(TH[2]-TH[0])))[t], -.004, .026); return a, b, w
def make(p):
    name, f, lo, hi, h, mat, bone, two = p; h *= Q if name not in ('chestd', 'chestp', 'strap', 'latch', 'band', 'rim') else 1; lo, hi = np.array(lo, F).copy(), np.array(hi, F).copy()
    if two and lo[0] < 0: k = int(np.ceil(-lo[0]/h)); lo[0] = -(k-1)*h                                                           # so that a row of points lies in the middle
    V, T = mesh(f, lo, hi, h)
    if two and lo[0] < 0: V[np.abs(V[:, 0]) < h*.3, 0] = 0; T = T[(V[T][:, :, 0] >= 0).all(1)]
    V, T = compact(V, T); N = grad(f, V, h*.45).astype(F); N[V[:, 0] == 0, 0] *= two == 0; N /= np.linalg.norm(N, axis=1, keepdims=True); n = len(V); z = np.zeros(n, F)
    if bone is None: a, b, w = weigh(V)
    elif bone == 'Sleeve': s, e, w = J['Shoulder'], J['Elbow'], J['Wrist']; q = (e-s)/np.linalg.norm(e-s)+(w-e)/np.linalg.norm(w-e); a, b, w = pair(n, 'UpperR', 'ForeR', st((V-e)@(q/np.linalg.norm(q)), -.085, .085))
    elif bone == 'Knee': a, b, w = pair(n, 'ThighR', 'ShinR', st(V[:, 1], .535+.115, .535-.115))
    elif bone == 'Glove': a, b, w = weigh_glove(V)
    elif bone == 'Hose': a, b, w = pair(n, 'Chest', 'Hips', st(V[:, 1], 1.02, .90)*.6*st(V[:, 2], .20, .02))
    else: a, b, w = pair(n, bone, bone, z)
    return name, V, T, N, a, b, w, mat, two
if __name__ == '__main__':
    t = time.time()
    with ThreadPoolExecutor(8) as ex: M = list(ex.map(make, PARTS))
    o = 0; out = {k: [] for k in 'VTNSWD'}; rows = []
    for i, (name, V, T, N, a, b, w, mat, two) in enumerate(M): out['V'].append(V); out['T'].append(T+o); out['N'].append(N); out['S'].append(np.stack([a, b, np.full(len(V), mat), np.full(len(V), i)], 1)); out['W'].append(w); out['D'].append(np.full(len(V), two)); o += len(V); rows.append((name, len(V)))
    out = {k: np.concatenate(v) for k, v in out.items()}; print(o, 'points', len(out['T']), 'triangles of one half', f'{time.time()-t:.0f}s', rows); np.savez('reference/lab/man.npz', **out)
