"""Paints the sheet made by skin.py: clean white cloth and white hard parts, fine seams with stitches, the relief of the hanging cloth (tools/drape.py) and the soft shade in its folds. The weave itself is made in the browser (js/bake.js), so it is sharp at any size.
python tools/paint.py -> reference/lab/skin.png (colour), reference/lab/high.png (relief, -3 to 3 mm)"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); import man as M; from views import F, st, blur, near
t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True); NAMES = [p[0] for p in M.PARTS]; pi = NAMES.index; J = M.J
d = np.load('reference/lab/sheet.npz'); who = d['who']; SZ = len(who); on = who >= 0; P, N, A = d['pos'][on], d['nor'][on], who[on]; relief, cave, SIDE = d['relief'][on], d['cave'][on], d['side'][on]; n = len(P); del d; say(n, 'dots'); X, Y, Z = P.T
def is_(*k): return np.isin(A, [pi(i) for i in k])
def par(f, *a, size=400000):
    c = [slice(i, i+size) for i in range(0, n, size)]
    with ThreadPoolExecutor(6) as ex: return np.concatenate(list(ex.map(lambda s: f(*[k[s] for k in a]), c)))
tone = np.zeros(n, F); n1 = par(lambda p: M.wob(p, 9), P); n2 = par(lambda p: M.wob(p, 38, 2), P); n3 = par(lambda p: M.wob(p, 130, 3), P)
high = relief+n2*.00018+n3*.00005; col = np.array([.790, .795, .805], F)*(1+.008*n1+.006*n2)[:, None]; one = lambda *v: np.array(v, F)[None]
# ---------------------------------------------------------------- seams: a cut, a swelling beside it, one or two rows of stitches
def seam(m, v, along=None, rows=(-1, 1), width=.0010, gap=.0042, deep=1.):
    global col, high; v = np.where(m, v, 9.); c = np.exp(-(v/width)**2); high = high-(.0013*c-.0007*np.exp(-((np.abs(v)-.0045)/.0035)**2))*deep; k = 1-.24*c-.04*np.exp(-(v/.006)**2)
    if along is not None:
        for s in rows: q = np.exp(-((v-s*gap)/.00062)**2); on_ = np.sin(along*6.283/.0040) > -.2; k = k-.09*q*on_; high = high+.00035*q*on_-.0003*q*~on_
    col = col*k[:, None]
body = is_('cloth'); front, back = N[:, 2] < -.05, N[:, 2] > .05; u, L_ = M.seg(P, J['Shoulder'], J['Elbow']); v, M_ = M.seg(P, J['Elbow'], J['Wrist']); u, v = u*L_, v*M_; armc = body & SIDE; pit = body & (X > .10) & (Y > 1.245); WALL = np.zeros(n, F); WALL[pit] = st(-par(lambda p: M.suit_(p, False, True)[0], P[pit]), .001, .008); tr = body & ~armc & (Y > .87); lg = body & (Y < .93)
seam(tr & front & (Y < 1.40), X-.0225, Y); seam(tr & front & (Y > .885) & (Y < 1.095), X-.125*np.sqrt(np.clip((Y-.875)/.21, 0, 1))-.004, Y); seam(tr & back & (Y < 1.09), X-.0015, Y, rows=(1,)); seam(tr & back, Y-1.045-.02*np.cos(X*12), X); seam(tr & front & (Y > 1.33), Y-1.505+.12*X, X)
seam(lg & (N[:, 0] > .35), Z+.028-.05*(.8-Y), Y, rows=(1,)); seam(lg & (N[:, 0] < -.35), Z+.02, Y, rows=(1,)); seam(lg & front, Y-.600-.012*np.cos((X-.16)*28), X); seam(lg & front, Y-.452+.022*np.cos((X-.17)*26), X); seam(lg, Y-.178, X+Z, rows=(1,)); seam(lg & back, Y-.560, X, rows=(-1,)); seam(lg & front & (Y > .62), X-.205, Y, rows=(-1,))
sl = is_('sleeve'); seam(armc, u-.092, X+Z); seam(armc, u-M.HEM+.008, X+Z, rows=(-1,)); seam(sl, v-.183, X+Z*1.3, rows=(-1,)); seam(sl & (N[:, 2] > -.2) & (N[:, 2] < .9), X-.305-.0*Y-.25*(1.28-Y), Y, rows=(1,)); seam(sl, v-.055, X+Z)
k = is_('pocket'); seam(k, Y-.846, Z, rows=(1,)); seam(k & (Y < .826), np.maximum(np.abs(Z+.080)-.079, np.abs(Y-.789)-.103), Y+Z, rows=(-1,)); k = is_('belt'); seam(k, np.abs(Y-1.110)-.0135, X+Z, rows=()); seam(k, np.abs(Y-1.110)-.0115, X+Z, rows=(-1,), width=.0004, gap=.001, deep=.1)
k = is_('panel') & (N[:, 2] > .4); seam(k & (Y < 1.69), np.maximum(np.abs(X)-.136, np.abs(Y-1.418)-.242), X+Y, rows=(-1,)); seam(k & (Y > 1.70), np.maximum(np.abs(X)-.137, np.abs(Y-1.752)-.036), X+Y, rows=(-1,)); seam(k, Y-1.442, X); seam(k & (Y < 1.43), np.abs(X)-.118, Y, rows=(1,)); k = is_('pack'); seam(k & (N[:, 2] > .3), X-.150, Y, rows=(1,)); seam(k & (N[:, 0] > .3), Z-.200, Y); seam(k & (N[:, 0] > .3), Y-1.165, Z); seam(k & (N[:, 1] > .4), Z-.19, X); seam(k & (N[:, 2] < -.3), X-.12, Y)
# the two walls of the armpit, seen only when the arm goes up: soft folds, across the sleeve and round the side of the chest
k = WALL > 0; w_ = np.where(SIDE, u/.030+.55*n1+.25*n2, Y/.034+1.6*(Z+.02)+.6*n1+.25*n2)*6.283; s_ = np.sin(w_)*(.6+.4*n1)+.35*np.sin(w_*1.9+2*n2); high = high+np.where(k, WALL*.00085*s_, 0); cave = cave+np.where(k, WALL*.0030*np.clip(-s_, 0, 1), 0)
say('seams')
# ---------------------------------------------------------------- everything that is not white cloth
grain = 1+.05*n2+.05*n3
def solid(m, c, keep=.0, hi=0.): global col, high; col = np.where(m[:, None], one(*c)*grain[:, None]*(np.exp(tone*keep)[:, None]), col); high = np.where(m, hi*n3*.0002, high)
solid(is_('shell'), (.810, .814, .822), hi=.0); hl = P@M.NA-M.NC@M.NA; seam(is_('shell'), hl-.0175, None); r_ = np.hypot(X, Y-1.795)
seam(is_('shell') & (Z > -.075), np.abs(X)-.052-.25*(Z*Z), None, deep=.45, width=.0008); seam(is_('shell') & (Z > -.06), Y-1.862+.55*(Z-.02)**2, None, deep=.45, width=.0008); seam(is_('shell') & (Z > .03), Y-1.772, None, deep=.45, width=.0008)       # the hard shell is made of plates
solid(is_('pods'), (.80, .803, .81)); seam(is_('pods') & (N[:, 0] > .5), np.hypot(Y-1.7945, Z+.0765)-.0205, None); solid(is_('rim'), (.020, .020, .022)); solid(is_('neck'), (.30, .305, .315)); solid(is_('strap'), (.735, .740, .752)); k = is_('strap'); s_ = np.minimum(M.path(P, M.STRAP)-.030, M.path(P, M.CROSS)-.026) if k.any() else 0; seam(k, s_+.0055, X+Y+Z, rows=(), width=.0008); seam(k, s_+.010, X+Y+Z, rows=(1,), deep=.4)
solid(is_('clip', 'knobs'), (.060, .061, .065)); solid(is_('buckle'), (.60, .605, .615)); solid(is_('buckles'), (.085, .086, .090)); solid(is_('packv'), (.30, .305, .315)); k = is_('packv'); high = np.where(k, .0005*np.sin(Y*6.283/.004), high); col = np.where(k[:, None], col*(.8+.3*(np.sin(Y*6.283/.004) > 0))[:, None], col); solid(is_('panel', 'packd'), (.815, .818, .826)); k = is_('panel') & (N[:, 2] > .4)
seam(k & (Y < 1.69), np.maximum(np.abs(X)-.134, np.abs(Y-1.418)-.240), None, deep=.7); seam(k & (Y > 1.70), np.maximum(np.abs(X)-.135, np.abs(Y-1.752)-.034), None, deep=.7); seam(k, Y-1.442, None)
for a in (-1, 1): r = np.hypot(X-a*.112, Y-1.196); m = k & (r < .0125); col[m] = one(.60, .605, .615)*(1-.35*(np.abs(r[m]-.0115) < .0012))[:, None]; m = k & (r < .0032); col[m] = .22
solid(is_('ports'), (.022, .022, .024)); k = is_('ports'); w_ = [np.linalg.norm((np.abs(P)*np.array([1, 1, 0])+P*np.array([0, 0, 1])-c)-(((np.abs(P)*np.array([1, 1, 0])+P*np.array([0, 0, 1])-c)@M.PA)[:, None])*M.PA, axis=1) for c in (M.P1, M.P2)]; r = np.minimum(*w_); m = k & (r > .0335) & (r < .0375); col[m] = one(.42, .030, .022)*grain[m, None]       # a red ring on the black connectors
solid(is_('couple'), (.42, .425, .435)); solid(is_('hose'), (.785, .790, .80)); solid(is_('sole'), (.52, .525, .535))
solid(is_('chest'), (.815, .818, .826)); solid(is_('chestp'), (.36, .365, .375)); w = P-M.BX; bx = is_('chest') & (N[:, 2] < -.6); x_, y_ = w[:, 0], w[:, 1]
def box_(x0, y0, a, b): return np.maximum(np.abs(x_-x0)-a, np.abs(y_-y0)-b)
seam(bx, box_(-.040, .022, .037, .043), None, deep=.5); seam(bx, box_(.040, .030, .042, .038), None, deep=.4)
for a in (-1, 1):
    for b in (-1, 1): r = np.hypot(x_-a*.096, y_-b*.074); m = bx & (r < .0040); col[m] *= .50; high[m] -= .0006
for yy, ww in ((-.030, .026), (-.036, .018)): m = bx & (np.abs(x_+.040) < ww) & (np.abs(y_-yy) < .0010) & (np.sin(x_*6.283/.0052) > -.5); col[m] *= .45
for x0 in (.026, .074): m = bx & (np.abs(x_-x0) < .013) & (np.abs(y_+.0745) < .0010) & (np.sin(x_*6.283/.0045) > -.5); col[m] *= .40
m = is_('chestp') & (x_ > .0); col[m] = one(.70, .705, .715)*grain[m, None]
# boots, gloves
bt = is_('boot'); b = P-np.array([J['Ankle'][0]+.006, 0, 0], F); col = np.where(bt[:, None], one(.795, .80, .81)*(1+.006*n2)[:, None], col); seam(bt, b[:, 1]-.046, b[:, 0]+b[:, 2], rows=(1,))
g = is_('glove'); h = M.hand(P); tip = np.maximum(st((h-np.array([0, M.KN, .003], F))@M.curl(M.FA), .012, .017), st(h[:, 1], .070, .076)*(M.thumb(h) < M.fingers(h))); bk = st(N@M.HZ, -.10, .05); gm = np.maximum(tip, 1-bk); gc = one(.775, .780, .792)*(1-gm[:, None])+one(.50, .505, .52)*gm[:, None]; col = np.where(g[:, None], gc*(1+.02*n2+.02*n3)[:, None], col); seam(g, h[:, 1]-.012, h[:, 0]+h[:, 2], rows=(1,)); seam(g, h[:, 1]-M.KN+.012, h[:, 0]); seam(g & (bk > .5), np.maximum(np.abs(h[:, 0]+.002)-.040, np.abs(h[:, 1]-.046)-.028), h[:, 0]+h[:, 1], rows=(-1,)); say('parts')
# ---------------------------------------------------------------- shade in the folds and where things touch, measured in the sculpt on every fourth dot
SOL = [f for n_, f, *_ in M.PARTS if n_ in ('cloth', 'pack', 'panel', 'shell', 'chest', 'glove', 'hose', 'ports', 'boot', 'collar', 'visor', 'sole', 'belt', 'pocket', 'strap', 'pods')]; BOX = [(np.array(lo, F)-.09, np.array(hi, F)+.09) for n_, f, lo, hi, *_ in M.PARTS if n_ in ('cloth', 'pack', 'panel', 'shell', 'chest', 'glove', 'hose', 'ports', 'boot', 'collar', 'visor', 'sole', 'belt', 'pocket', 'strap', 'pods')]
G = 4; full = np.full(who.shape, -1, np.int64); full[on] = np.arange(n); cj, ci = np.meshgrid(np.arange(G//2, SZ, G), np.arange(G//2, SZ, G), indexing='ij'); small = full[cj, ci]; pick = small[small >= 0]; own = is_('sleeve')[pick]
def shade(i):
    p, q_, o_, oc = P[pick[i]], N[pick[i]], own[i], np.zeros(len(i), F); wa, sd, pt = WALL[pick[i]], SIDE[pick[i]], pit[pick[i]]
    for h_, k_ in ((.005, .50), (.014, .55), (.036, .50), (.085, .42)):
        q = p+q_*h_; m_ = np.full(len(p), h_, F)
        for f, (lo, hi) in zip(SOL, BOX):
            j = np.where(((q > lo) & (q < hi)).all(1) & ((q[:, 0] > -.05)))[0]
            if not len(j): continue
            e = np.maximum(f(q[j]), -.05); t = pt[j]
            if t.any(): d_, c_, a_, _ = M.suit_(q[j][t], False, True); g_ = np.maximum(wa[j][t], .85*st(p[j][t][:, 1], 1.42, 1.36)); mine = np.where(sd[j][t], a_, c_); e[t] = d_*(1-g_)+np.maximum(mine, -.05)*g_ if f is M.cloth else np.where(sd[j][t], e[t]*(1-g_)+np.maximum(e[t], .09)*g_, e[t])       # sleeve and chest part when the arm goes up: each keeps mostly its own shade
            m_[j] = np.minimum(m_[j], e)
        if o_.any(): j = np.where(o_)[0]; m_[j] = np.minimum(m_[j], M.sleeve(q[j]))
        oc += k_*np.clip((h_-m_)/h_, 0, 1.3)
    return np.clip(1.08-.46*oc, .12, 1)
with ThreadPoolExecutor(7) as ex: s = np.concatenate(list(ex.map(shade, np.array_split(np.arange(len(pick)), max(1, len(pick)//30000)))))
im = np.zeros(small.shape, F); im[small >= 0] = s; wg = (small >= 0).astype(F); a, b = blur(im, 1, 1), blur(wg, 1, 1); im = np.where(wg > 0, im*.5+.5*a/np.maximum(b, 1e-3), a/np.maximum(b, 1e-3)); yy, xx = np.where(on); ao = near(im, (xx-G//2)/G, (yy-G//2)/G); ao = np.where(ao < .1, 1, ao); say('shade', len(pick))
fold = np.exp(-np.clip(cave-.0012, 0, .014)/.0125)                  # deep in a fold less light arrives
ao = ao*fold; col = col*(np.clip(ao, .10, 1)[:, None]**one(.80, .76, .70)*.90)+col*.10       # white cloth throws the light on: its shade is soft and a little blue
# ---------------------------------------------------------------- out, carried past every border
def out(v, name):
    im = np.zeros((SZ, SZ, 3) if v.ndim == 2 else (SZ, SZ), F); im[on] = v; have = on.copy(); fill, wg = np.where(on[..., None] if v.ndim == 2 else on, im, 0), on.astype(F)
    for r in (1, 3, 8, 40): b_ = blur(wg, r, 1); a_ = blur(fill, r, 1); m = ~have & (b_ > 1e-3); im[m] = a_[m]/(b_[m][:, None] if v.ndim == 2 else b_[m]); have |= m
    im[~have] = .7 if v.ndim == 2 else .5; Image.fromarray((np.clip(im, 0, 1)*255+.5).astype(np.uint8)).save(name, compress_level=1)
out(np.clip(col, 0, 1)**(1/2.2), 'reference/lab/skin.png'); out(np.clip(.5+high/.006, 0, 1), 'reference/lab/high.png'); say('done')
