"""Paints the sheet made by skin.py: the evened light of the character sheet from every side, seams with stitches, straps, dust, shade in the folds. The weave itself is made in the browser (js/bake.js), so it is sharp at any size.
python tools/paint.py -> reference/lab/skin.png (colour), reference/lab/high.png (relief, -3 to 3 mm)"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); import man as M, views as VW; from views import F, st, blur, near
t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True); NAMES = [p[0] for p in M.PARTS]; pi = NAMES.index; J = M.J
d = np.load('reference/lab/sheet.npz'); who = d['who']; SZ = len(who); on = who >= 0; P, N, A = d['pos'][on], d['nor'][on], who[on]; n = len(P); del d; say(n, 'dots'); X, Y, Z = P.T
def is_(*k): return np.isin(A, [pi(i) for i in k])
def par(f, *a, size=400000):
    c = [slice(i, i+size) for i in range(0, n, size)]
    with ThreadPoolExecutor(6) as ex: return np.concatenate(list(ex.map(lambda s: f(*[k[s] for k in a]), c)))
# ---------------------------------------------------------------- what every view of the sheet sees: nothing that is hidden behind something else
VIEWS = [(VW.FRONT, (0, 0, -1), ('cloth', 'sleeve', 'pocket', 'boot', 'belt', 'glove')), (VW.SIDE, (1, 0, 0), ('cloth', 'sleeve', 'pocket', 'boot', 'glove', 'pack')), (VW.BACK, (0, 0, 1), ('cloth', 'sleeve', 'pocket', 'boot', 'glove')), (VW.H_F, (0, 0, -1), ('shell', 'collar')), (VW.H_S, (1, 0, 0), ('shell', 'pods', 'collar')), (VW.H_B, (0, 0, 1), ('shell', 'collar')), (VW.PACK, (0, 0, 1), ('pack', 'panel', 'packd'))]
tone, fine, sumw = np.zeros(n, F), np.zeros(n, F), np.full(n, 1e-4, F)
for v, to, parts in VIEWS:
    to = np.array(to, F); x, y = v.at(P); g = 3; w_, h_ = v.light.shape[1]//g+2, v.light.shape[0]//g+2; ok = (x > 2) & (y > 2) & (x < v.light.shape[1]-3) & (y < v.light.shape[0]-3); ix, iy = np.clip(x/g, 0, w_-1).astype(int), np.clip(y/g, 0, h_-1).astype(int); dep = P@to; zb = np.full(w_*h_, -9., F); np.maximum.at(zb, (iy*w_+ix)[ok], dep[ok]); zb = zb.reshape(h_, w_)
    far = zb.copy(); jump = np.zeros_like(zb)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): r = np.roll(zb, (a, b), (0, 1)); far = np.maximum(far, r)
    for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0)): jump = np.maximum(jump, np.abs(np.roll(zb, (a, b), (0, 1))-zb) > .035)       # at an edge the picture mixes two things
    edge = blur(jump.astype(F), 2, 2); c = N@to; see = ok*(dep > far[iy, ix]-.012-.02*np.sqrt(np.clip(1/np.maximum(c, .1)**2-1, 0, 9)))*st(c, .22, .75)**1.5*(1-st(edge[iy, ix], .03, .25))*is_(*parts)*v.get(v.keep, P); see = see**3 if 'shell' in parts else see; tone += see*np.log(v.get(v.light, P)); fine += see*v.get(v.fine, P); sumw += see
share = np.clip(sumw*2.2, 0, 1); tone = tone/sumw*share; fine = fine/sumw*share; say('seen', f'{(share > .5).mean():.0%}'); n1 = par(lambda p: M.wob(p, 9), P); n2 = par(lambda p: M.wob(p, 38, 2), P); n3 = par(lambda p: M.wob(p, 130, 3), P)
high = fine*.8+(1-share)*(n2*.00035+n3*.0001); col = np.exp(np.clip(tone, -1.1, .3)*.42)[:, None]*np.array([.690, .682, .660], F)*(1+.018*n1+.014*n2)[:, None]; one = lambda *v: np.array(v, F)[None]
# ---------------------------------------------------------------- seams: a cut, a swelling beside it, one or two rows of stitches
def seam(m, v, along=None, rows=(-1, 1), width=.0010, gap=.0042, deep=1.):
    global col, high; v = np.where(m, v, 9.); c = np.exp(-(v/width)**2); high = high-(.0013*c-.0007*np.exp(-((np.abs(v)-.0045)/.0035)**2))*deep; k = 1-.40*c-.10*np.exp(-(v/.006)**2)
    if along is not None:
        for s in rows: q = np.exp(-((v-s*gap)/.00062)**2); on_ = np.sin(along*6.283/.0040) > -.2; k = k-.17*q*on_; high = high+.00035*q*on_-.0003*q*~on_
    col = col*k[:, None]
body = is_('cloth'); front, back = N[:, 2] < -.05, N[:, 2] > .05; u, L_ = M.seg(P, J['Shoulder'], J['Elbow']); v, M_ = M.seg(P, J['Elbow'], J['Wrist']); u, v = u*L_, v*M_; armc = body & (Y > 1.30) & (par(lambda p: M.arm(p)-M.torso(p), P) < .004); tr = body & ~armc & (Y > .87); lg = body & (Y < .93)
seam(tr & front & (Y < 1.40), X-.0225, Y); seam(tr & front & (Y > .885) & (Y < 1.095), X-.125*np.sqrt(np.clip((Y-.875)/.21, 0, 1))-.004, Y); seam(tr & back & (Y < 1.09), X-.0015, Y, rows=(1,)); seam(tr & back, Y-1.045-.02*np.cos(X*12), X); seam(tr & front & (Y > 1.33), Y-1.505+.12*X, X)
seam(lg & (N[:, 0] > .35), Z+.028-.05*(.8-Y), Y, rows=(1,)); seam(lg & (N[:, 0] < -.35), Z+.02, Y, rows=(1,)); seam(lg & front, Y-.600-.012*np.cos((X-.16)*28), X); seam(lg & front, Y-.452+.022*np.cos((X-.17)*26), X); seam(lg, Y-.178, X+Z, rows=(1,)); seam(lg & back, Y-.560, X, rows=(-1,)); seam(lg & front & (Y > .62), X-.205, Y, rows=(-1,))
sl = is_('sleeve'); seam(armc, u-.092, X+Z); seam(armc, u-M.HEM+.008, X+Z, rows=(-1,)); seam(sl, v-.183, X+Z*1.3, rows=(-1,)); seam(sl & (N[:, 2] > -.2) & (N[:, 2] < .9), X-.305-.0*Y-.25*(1.28-Y), Y, rows=(1,)); seam(sl, v-.055, X+Z)
k = is_('pocket'); seam(k, Y-.846, Z, rows=(1,)); seam(k & (Y < .826), np.maximum(np.abs(Z+.080)-.079, np.abs(Y-.789)-.103), Y+Z, rows=(-1,)); k = is_('belt'); seam(k, np.abs(Y-1.110)-.0135, X+Z, rows=()); seam(k, np.abs(Y-1.110)-.0115, X+Z, rows=(-1,), width=.0004, gap=.001, deep=.1)
k = is_('panel') & (N[:, 2] > .4); seam(k & (Y < 1.69), np.maximum(np.abs(X)-.136, np.abs(Y-1.418)-.242), X+Y, rows=(-1,)); seam(k & (Y > 1.70), np.maximum(np.abs(X)-.137, np.abs(Y-1.752)-.036), X+Y, rows=(-1,)); seam(k, Y-1.442, X); seam(k & (Y < 1.43), np.abs(X)-.118, Y, rows=(1,)); k = is_('pack'); seam(k & (N[:, 2] > .3), X-.150, Y, rows=(1,)); seam(k & (N[:, 0] > .3), Z-.200, Y); seam(k & (N[:, 0] > .3), Y-1.165, Z); seam(k & (N[:, 1] > .4), Z-.19, X); seam(k & (N[:, 2] < -.3), X-.12, Y)
say('seams')
# ---------------------------------------------------------------- everything that is not white cloth
grain = 1+.05*n2+.05*n3
def solid(m, c, keep=.0, hi=0.): global col, high; col = np.where(m[:, None], one(*c)*grain[:, None]*(np.exp(tone*keep)[:, None]), col); high = np.where(m, hi*n3*.0002, high)
solid(is_('shell'), (.735, .728, .708), .55, .3); hl = P@M.NA-M.NC@M.NA; seam(is_('shell'), hl-.0175, None)
solid(is_('pods'), (.72, .715, .70), .12); seam(is_('pods') & (N[:, 0] > .5), np.hypot(Y-1.7945, Z+.0765)-.0205, None); solid(is_('rim'), (.014, .014, .016)); solid(is_('neck'), (.105, .105, .110)); solid(is_('strap'), (.375, .372, .362)); k = is_('strap'); s_ = np.minimum(M.path(np.abs(P)*np.sign(P+1e-9) if False else P, M.STRAP)-.030, M.path(P, M.CROSS)-.026) if k.any() else 0; seam(k, s_+.0055, X+Y+Z, rows=(), width=.0008); seam(k, s_+.010, X+Y+Z, rows=(1,), deep=.4)
solid(is_('clip', 'knobs'), (.055, .056, .060)); solid(is_('buckle'), (.40, .40, .395)); solid(is_('buckles'), (.150, .148, .146)); k = is_('buckles') & (Y < 1.26) & (X > .16) & (np.abs(Y-1.232) < .011) & (Z < .245); col[k] = one(.150, .075, .045)*grain[k, None]; solid(is_('packv'), (.115, .118, .120)); k = is_('packv'); high = np.where(k, .0005*np.sin(Y*6.283/.004), high); col = np.where(k[:, None], col*(.8+.3*(np.sin(Y*6.283/.004) > 0))[:, None], col)
solid(is_('ports'), (.017, .017, .019)); solid(is_('couple'), (.30, .30, .31)); k = is_('couple') & (Y < 1.215); col[k] = one(.17, .085, .055)*grain[k, None]; k = is_('hose'); col = np.where(k[:, None], one(.545, .535, .510)*grain[:, None], col); solid(is_('sole'), (.225, .220, .214))
solid(is_('chest'), (.735, .730, .715)); solid(is_('chestp'), (.33, .335, .34)); w = P-M.BX; bx = is_('chest') & (N[:, 2] < -.6); x_, y_ = w[:, 0], w[:, 1]
def box_(x0, y0, a, b): return np.maximum(np.abs(x_-x0)-a, np.abs(y_-y0)-b)
seam(bx, box_(.040, -.028, .036, .050), None); seam(bx, box_(-.0095, .052, .025, .044), None, deep=.5); seam(bx, box_(-.054, -.070, .026, .026), None, deep=.5)
for a in (-1, 1):
    for b in (-1, 1): r = np.hypot(x_-a*.080, y_-b*.097); m = bx & (r < .0044); col[m] *= .42; high[m] -= .0006
for yy, ww in ((.086, .020), (.080, .014), (.074, .017)): m = bx & (np.abs(x_-.055) < ww) & (np.abs(y_-yy) < .0011) & (np.sin(x_*6.283/.0052) > -.5); col[m] *= .30
for yy in (-.034, -.040): m = bx & (np.abs(x_+.054) < .014) & (np.abs(y_-yy) < .0010) & (np.sin(x_*6.283/.0045) > -.5); col[m] *= .30
m = is_('chestp') & (x_ > .005+.012); col[m] = one(.62, .615, .60)*grain[m, None]
# boots, gloves
bt = is_('boot'); b = P-np.array([J['Ankle'][0]+.006, 0, 0], F); col = np.where(bt[:, None], col*.94, col); seam(bt, b[:, 1]-.046, b[:, 0]+b[:, 2], rows=(1,))
g = is_('glove'); h = M.hand(P); tip = np.maximum(st((h-np.array([0, M.KN, .003], F))@M.curl(M.FA), .012, .017), st(h[:, 1], .070, .076)*(M.thumb(h) < M.fingers(h))); bk = st(N@M.HZ, -.10, .05); gm = np.maximum(tip, 1-bk); gc = one(.600, .594, .578)*(1-gm[:, None])+one(.215, .213, .212)*gm[:, None]; col = np.where(g[:, None], gc*grain[:, None]*np.exp(tone*.45)[:, None], col); seam(g, h[:, 1]-.012, h[:, 0]+h[:, 2], rows=(1,)); seam(g, h[:, 1]-M.KN+.012, h[:, 0]); seam(g & (h[:, 1] > M.KN), ((h[:, 1]-M.KN) % .034)-.017, None, deep=.6); seam(g & (bk > .5), np.maximum(np.abs(h[:, 0]+.002)-.040, np.abs(h[:, 1]-.046)-.028), h[:, 0]+h[:, 1], rows=(-1,)); say('parts')
# ---------------------------------------------------------------- shade in the folds and where things touch, measured in the sculpt on every fourth dot
SOL = [f for n_, f, *_ in M.PARTS if n_ in ('cloth', 'pack', 'panel', 'shell', 'chest', 'glove', 'hose', 'ports', 'boot', 'collar', 'visor', 'sole', 'belt', 'pocket', 'strap', 'pods')]; BOX = [(np.array(lo, F)-.09, np.array(hi, F)+.09) for n_, f, lo, hi, *_ in M.PARTS if n_ in ('cloth', 'pack', 'panel', 'shell', 'chest', 'glove', 'hose', 'ports', 'boot', 'collar', 'visor', 'sole', 'belt', 'pocket', 'strap', 'pods')]
G = 4; full = np.full(who.shape, -1, np.int64); full[on] = np.arange(n); cj, ci = np.meshgrid(np.arange(G//2, SZ, G), np.arange(G//2, SZ, G), indexing='ij'); small = full[cj, ci]; pick = small[small >= 0]; own = is_('sleeve')[pick]
def shade(i):
    p, q_, o_, oc = P[pick[i]], N[pick[i]], own[i], np.zeros(len(i), F)
    for h_, k_ in ((.005, .50), (.014, .55), (.036, .50), (.085, .42)):
        q = p+q_*h_; m_ = np.full(len(p), h_, F)
        for f, (lo, hi) in zip(SOL, BOX): j = np.where(((q > lo) & (q < hi)).all(1) & ((q[:, 0] > -.05)))[0]; m_[j] = np.minimum(m_[j], np.maximum(f(q[j]), -.05)) if len(j) else m_[j]
        if o_.any(): j = np.where(o_)[0]; m_[j] = np.minimum(m_[j], M.sleeve(q[j]))
        oc += k_*np.clip((h_-m_)/h_, 0, 1.3)
    return np.clip(1.08-.46*oc, .12, 1)
with ThreadPoolExecutor(7) as ex: s = np.concatenate(list(ex.map(shade, np.array_split(np.arange(len(pick)), max(1, len(pick)//30000)))))
im = np.zeros(small.shape, F); im[small >= 0] = s; wg = (small >= 0).astype(F); a, b = blur(im, 1, 1), blur(wg, 1, 1); im = np.where(wg > 0, im*.5+.5*a/np.maximum(b, 1e-3), a/np.maximum(b, 1e-3)); yy, xx = np.where(on); ao = near(im, (xx-G//2)/G, (yy-G//2)/G); ao = np.where(ao < .1, 1, ao); say('shade', len(pick))
dust = st(Y, .36, .0)*(.30+.22*n1)*(~is_('visor')); col = col*(1-dust[:, None]*.35)+one(.62, .50, .37)*(col.mean(1)*1.25)[:, None]*dust[:, None]*.35; col = col*ao[:, None]**one(.80, .83, .88)
# ---------------------------------------------------------------- out, carried past every border
def out(v, name):
    im = np.zeros((SZ, SZ, 3) if v.ndim == 2 else (SZ, SZ), F); im[on] = v; have = on.copy(); fill, wg = np.where(on[..., None] if v.ndim == 2 else on, im, 0), on.astype(F)
    for r in (1, 3, 8, 40): b_ = blur(wg, r, 1); a_ = blur(fill, r, 1); m = ~have & (b_ > 1e-3); im[m] = a_[m]/(b_[m][:, None] if v.ndim == 2 else b_[m]); have |= m
    im[~have] = .7 if v.ndim == 2 else .5; Image.fromarray((np.clip(im, 0, 1)*255+.5).astype(np.uint8)).save(name, compress_level=1)
out(np.clip(col, 0, 1)**(1/2.2), 'reference/lab/skin.png'); out(np.clip(.5+high/.006, 0, 1), 'reference/lab/high.png'); say('done')
