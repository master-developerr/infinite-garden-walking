"""Unfolds the sculpt (reference/lab/man.npz) into one sheet and paints it: colour, relief and weave come from tools/paint.py.
python tools/skin.py [size of the sheet] -> reference/lab/skin.npz, reference/lab/skin.png"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); import man as M; from sdf import F
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True)
CLOTH, SHELL, DARK, GOLD, GREY, RED, METAL, PANEL = range(8); NAMES = [p[0] for p in M.PARTS]; pi = NAMES.index
d = np.load('reference/lab/man.npz'); V, T, N, S, W, D, B3, W3, ARM_ = (d[k] for k in 'VTNSWDBUA')
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
# ---------------------------------------------------------------- leave out what nobody can ever see: faces buried in another part
SOLID = {n: f for n, f, *_ in M.PARTS if n in ('cloth', 'sleeve', 'pack', 'panel', 'shell', 'chest', 'glove', 'boot', 'sole', 'visor', 'neck', 'collar', 'pocket')}; part = S[T[:, 0], 3]; keep = np.ones(len(T), bool); C = V[T].mean(1); Nf = N[T].mean(1)
for n, f in SOLID.items():
    q = (part != pi(n)); 
    if n == 'cloth': q &= ~np.isin(part, [pi('glove'), pi('sleeve')]) | ((part == pi('sleeve')) & (C[:, 1] > M.J['Shoulder'][1]-M.HEM+.012))       # the arm moves: what only touches the hip stays
    if n == 'sleeve': q &= (part == pi('glove')) & (((C-M.J['Wrist'])@M.HY) < -.022)
    if n == 'visor': q &= part == pi('shell')
    if n == 'pocket': q &= part != pi('cloth')                                                       # the trousers under a pocket move on their own
    if n == 'boot': q &= part == pi('sole')                                                            # the ankle bends: trouser and boot keep the faces that touch
    if n == 'cloth': q &= part != pi('boot')
    i = np.where(q)[0]; keep[i[f(C[i]+Nf[i]*.004) < -.0045]] = False
if True: i = np.where(part == pi('visor'))[0]; keep[i[(M.mouth(C[i]) > .012)]] = False; i = np.where(part == pi('shell'))[0]; keep[i[(M.helm(C[i]) < -.012)]] = False
T, part, Nf, C = T[keep], part[keep], Nf[keep], C[keep]; say('triangles kept', len(T), 'of', len(keep))
# ---------------------------------------------------------------- charts: which way a face looks, pieces that hang together
AX = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], F); bias = np.array([1.25, 1, .92, .92, 1, 1.05], F); Fn = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]); area = np.linalg.norm(Fn, axis=1)/2; Fn /= np.maximum(area[:, None]*2, 1e-12); lab = np.argmax((Nf*.6+Fn*.4)@AX.T*bias, 1)
grp = part.astype(int)*16; bone = S[T, 0]; w = W[T]; hand = np.isin(part, [pi('glove')]); q = M.hand(C)
k = part == pi('cloth'); armish = k & (ARM_[T].sum(1) > 1); grp[armish] += 1; grp[hand] += 2*(q[hand, 1] > M.KN-.012)*(1+np.stack([M.finger(q[hand], i) for i in range(4)], 1).argmin(1)).astype(int)+(M.thumb(q[hand]) < M.fingers(q[hand])-.001)*9*(q[hand, 1] <= 9)
i = hand & (M.thumb(q) < np.minimum(M.fingers(q), 1)-.001) & (M.thumb(q) < .003) & (q[:, 0] > .036); grp[hand] = np.where(i[hand], part[hand]*16+15, grp[hand])
e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e.sort(1); own = np.tile(np.arange(len(T)), 3); o = np.lexsort((e[:, 1], e[:, 0])); e, own = e[o], own[o]; same = (e[1:] == e[:-1]).all(1); nb = np.stack([own[:-1][same], own[1:][same]], 1)
for _ in range(14):                                             # calm the borders between the directions
    v = np.zeros((len(T), 6), F); v[np.arange(len(T)), lab] += 1.2; np.add.at(v, nb[:, 0], np.eye(6, dtype=F)[lab[nb[:, 1]]]); np.add.at(v, nb[:, 1], np.eye(6, dtype=F)[lab[nb[:, 0]]]); v[(Nf@AX.T) < .28] = -1; lab = np.argmax(v+.001*(Nf@AX.T), 1)
def pieces(key):
    c = np.arange(len(T)); a, b = nb[key[nb[:, 0]] == key[nb[:, 1]]].T
    while True:
        m = np.minimum(c[a], c[b]); n = c.copy(); np.minimum.at(n, a, m); np.minimum.at(n, b, m); n = n[n]; n = n[n]
        if (n == c).all(): return np.unique(c, return_inverse=True)[1]
        c = n
for _ in range(5):                                               # crumbs join their largest neighbour
    c = pieces(grp*8+lab); n = np.bincount(c); small = n[c] < 26; x = nb[(grp[nb[:, 0]] == grp[nb[:, 1]]) & (c[nb[:, 0]] != c[nb[:, 1]])]; x = np.concatenate([x, x[:, ::-1]]); x = x[small[x[:, 0]] & ((Nf[x[:, 0]]*AX[lab[x[:, 1]]]).sum(1) > .15)]
    if not len(x): break
    x = x[np.argsort(n[c[x[:, 1]]])]; best = {}; 
    for a, b in x: best[c[a]] = lab[b]
    lab = np.array([best.get(ci, li) for ci, li in zip(c, lab)])
c = pieces(grp*8+lab); K = c.max()+1; say(K, 'pieces')
UA = {0: (2, -1, 1, 1), 1: (2, 1, 1, 1), 2: (0, 1, 2, -1), 3: (0, 1, 2, 1), 4: (0, 1, 1, 1), 5: (0, -1, 1, 1)}      # axes of the sheet for every direction
dens = np.array([{'sole': .55, 'packv': .6, 'rim': .4, 'visor': .08, 'hose': .8, 'neck': .5, 'chest': 1.35, 'chestp': 1.2, 'glove': 1.1, 'buckles': .7}.get(NAMES[p], 1.) for p in range(len(NAMES))]); inner = {1: .62, 2: .8, 3: .6, 4: .85, 5: 1., 0: 1.}
P2 = np.zeros((len(T), 3, 2), F); sc = np.zeros(K)
for l in range(6): m = lab == l; a, sa, b, sb = UA[l]; P2[m, :, 0], P2[m, :, 1] = V[T[m]][..., a]*sa, V[T[m]][..., b]*sb
lo = np.full((K, 2), 9.); hi = np.full((K, 2), -9.); np.minimum.at(lo, c, P2.min(1)); np.maximum.at(hi, c, P2.max(1)); first = np.unique(c, return_index=True)[1]; sc = np.array([dens[part[i]]*(inner[lab[i]] if NAMES[part[i]] in ('cloth', 'sleeve', 'boot') else 1) for i in first])
def pack(s, gap, G=8):                                          # every piece as a coarse mask, set into the first free spot from the top
    n = SIZE//G; wh = ((hi-lo)*sc[:, None]*s+2*gap+1)/G; rot = wh[:, 0] > wh[:, 1]; at = np.zeros((K, 2), int); free = np.zeros((n, n), F); o = np.argsort(-(wh.prod(1)))
    from numpy.fft import rfft2, irfft2
    order = np.argsort(c, kind='stable'); cut = np.r_[0, np.cumsum(np.bincount(c))]; dirty = True
    for i in o:
        t = order[cut[i]:cut[i+1]]; p = (P2[t]-lo[i])*sc[i]*s/G; p = p[..., ::-1] if rot[i] else p; w_, h_ = np.ceil((hi[i]-lo[i])[::-1 if rot[i] else 1]*sc[i]*s/G+2*gap/G+.5).astype(int)+1
        if w_ >= n or h_ >= n: return None
        mk = np.zeros((h_, w_), F); k = max(2, int(np.ceil(np.ptp(p, axis=1).max()*1.6))); g = np.stack(np.meshgrid(np.arange(k+1), np.arange(k+1)), -1).reshape(-1, 2)/k; g = g[g.sum(1) <= 1.0001]; q = p[:, :1]+(p[:, 1:2]-p[:, :1])*g[None, :, :1]+(p[:, 2:]-p[:, :1])*g[None, :, 1:]; q = q.reshape(-1, 2)
        for ex in (0, 2*gap/G):
            for ey in (0, 2*gap/G): mk[np.minimum((q[:, 1]+ey).astype(int), h_-1), np.minimum((q[:, 0]+ex).astype(int), w_-1)] = 1
        if dirty: Ff = rfft2(free); dirty = False
        hit = irfft2(Ff*np.conj(rfft2(mk, (n, n))), (n, n))[:n-h_, :n-w_] < .5
        if not hit.any(): return None
        y, x = np.unravel_index(np.argmax(hit), hit.shape); at[i] = x*G, y*G; free[y:y+h_, x:x+w_] = np.maximum(free[y:y+h_, x:x+w_], mk); dirty = True
    return at, rot
gap = max(3, SIZE//512); a, b = SIZE*.40, SIZE*.72
for _ in range(6):
    m = (a+b)/2
    if pack(m, gap): a = m
    else: b = m
at, rot = pack(a, gap); DOTS = a; say('dots per metre', round(a))
UV = (P2-lo[c][:, None])*sc[c][:, None, None]*a+gap+.5; UV = np.where(rot[c][:, None, None], UV[..., ::-1], UV)+at[c][:, None]
# points that lie on a border get one copy for every piece
key = T.ravel().astype(np.int64)*K+np.repeat(c, 3); u, first, inv = np.unique(key, return_index=True, return_inverse=True); src = T.ravel()[first]; T2 = inv.reshape(-1, 3); uv = UV.reshape(-1, 2)[first]; say(len(u), 'points')
# ---------------------------------------------------------------- the sheet: place, direction and part of every dot
pos = np.zeros((SIZE, SIZE, 3), F); nor = np.zeros((SIZE, SIZE, 3), F); who = np.full((SIZE, SIZE), -1, np.int16); side = np.zeros((SIZE, SIZE), bool); twice = 0; over = np.zeros(len(NAMES), int)
for t in range(len(T2)):
    p = uv[T2[t]]; x0, y0 = np.floor(p.min(0)-.5).astype(int); x1, y1 = np.ceil(p.max(0)+.5).astype(int); X, Y = np.meshgrid(np.arange(x0, x1+1), np.arange(y0, y1+1)); X, Y = X.ravel(), Y.ravel(); (ax, ay), (bx, by), (cx, cy) = p; den = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if abs(den) < 1e-9: continue
    A_ = ((by-cy)*(X+.5-cx)+(cx-bx)*(Y+.5-cy))/den; B_ = ((cy-ay)*(X+.5-cx)+(ax-cx)*(Y+.5-cy))/den; C_ = 1-A_-B_; m = np.minimum(np.minimum(A_, B_), C_) >= -.02
    if not m.any(): continue
    X, Y, b_ = X[m], Y[m], np.stack([A_[m], B_[m], C_[m]], 1); i = T[t]; bad = np.linalg.norm(pos[Y, X]-b_@V[i], axis=1)*(who[Y, X] >= 0) > .012; twice += bad.sum(); over[part[t]] += bad.sum(); pos[Y, X] = b_@V[i]; nor[Y, X] = b_@N[i]; who[Y, X] = part[t]; side[Y, X] = armish[t]
nor /= np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-9); on = who >= 0; say('sheet filled', f'{on.mean():.0%}', 'twice', f'{twice/on.sum():.1%}', {NAMES[i]: int(v) for i, v in enumerate(over) if v > 50})
if '-i' in sys.argv: Image.fromarray(((nor*.5+.5)*255*on[..., None]).astype(np.uint8)).save('reference/_a.png')
# ---------------------------------------------------------------- the hanging cloth (tools/drape.py): the points of the skin go where the cloth went; what is finer than the skin stays as relief
from views import blur
R_ = np.load('reference/lab/drape.npz'); S2 = S[src].copy(); V2 = V[src]; X2 = V2.copy(); g_ = .004; relief = np.zeros((SIZE, SIZE), F); cave = np.zeros((SIZE, SIZE), F)
def blur3(a, r):
    for ax in (0, 1, 2): p = [(0, 0)]*3; p[ax] = (r+1, r); c = np.cumsum(np.pad(a.astype(np.float64), p), ax); m = a.shape[ax]; a = (np.take(c, np.arange(2*r+1, 2*r+1+m), ax)-np.take(c, np.arange(m), ax))/(2*r+1)
    return a.astype(F)
def tri(G, P, lo, n):
    q = np.clip((P-lo)/g_, 0, np.array(n)-1.001); i = q.astype(int); f = (q-i).astype(F); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c_ in (0, 1): w = (f[:, 0] if a else 1-f[:, 0])*(f[:, 1] if b else 1-f[:, 1])*(f[:, 2] if c_ else 1-f[:, 2]); o = o+w[:, None]*G[i[:, 0]+a, i[:, 1]+b, i[:, 2]+c_]
    return o
FIELD = {}
def own(P, arm):                                                 # 0 where sleeve and chest lie against each other under the arm: there the folds of one would be read off the other
    o = np.ones(len(P), F); i = np.where((P[:, 0] > .10) & (P[:, 1] > 1.245) & (P[:, 1] < 1.42))[0]
    if len(i): _, c_, a_, _ = M.suit_(P[i], False, True); o[i] = 1-st(np.where(arm[i], c_, a_), .022, .006)*st(P[i][:, 1], 1.41, 1.37)
    return o
for name, k in (('cloth', 'cloth'), ('sleeve', 'sleeve')):
    v, x, nn = R_[k+'V'], R_[k+'X'], R_[k+'N']; lo_ = v.min(0)-.024; n_ = np.ceil((v.max(0)+.024-lo_)/g_).astype(int)+2; q = (v-lo_)/g_; i = q.astype(int); f = q-i; W_ = np.zeros(n_, F).ravel(); D_ = [np.zeros_like(W_) for _ in range(4)]; d_ = x-v; h_ = (d_*nn).sum(1)
    for a in (0, 1):
        for b in (0, 1):
            for c_ in (0, 1): w = (f[:, 0] if a else 1-f[:, 0])*(f[:, 1] if b else 1-f[:, 1])*(f[:, 2] if c_ else 1-f[:, 2]); j = ((i[:, 0]+a)*n_[1]+i[:, 1]+b)*n_[2]+i[:, 2]+c_; W_ += np.bincount(j, w, len(W_)).astype(F); [np.add(D_[t], np.bincount(j, w*(d_[:, t] if t < 3 else h_), len(W_)), out=D_[t], casting='unsafe') for t in range(4)]
    W_ = W_.reshape(n_); D_ = [t.reshape(n_) for t in D_]; w1 = blur3(W_, 1)*.5+W_*.5; w4 = blur3(blur3(W_, 1), 5)                                                                                    # soft: the cloth without its folds
    w6, w2 = blur3(blur3(W_, 2), 2), blur3(blur3(W_, 1), 3); hs = lambda t, r: blur3(blur3(t, r[0]), r[1]); G_ = np.stack([(blur3(t, 1)*.5+t*.5)/np.maximum(w1, 1e-6) for t in D_]+[hs(D_[3], (1, 3))/np.maximum(w2, 1e-6), hs(D_[3], (1, 5))/np.maximum(w4, 1e-6)], -1).astype(F); FIELD[k] = (G_, lo_, n_)
    m = S2[:, 3] == pi(name); X2[m] = V2[m]+tri(G_[..., :3], V2[m], lo_, n_)*(own(V2[m], ARM_[src][m])[:, None] if name == 'cloth' else 1)
# lids that lie on the trousers move with them
m = S2[:, 3] == pi('pocket'); X2[m] = V2[m]+0
N2 = N[src].copy(); mv = np.isin(S2[:, 3], [pi('cloth'), pi('sleeve')]); e1, e2 = X2[T2[:, 1]]-X2[T2[:, 0]], X2[T2[:, 2]]-X2[T2[:, 0]]; fn = np.cross(e1, e2); k = src[T2]; acc = np.stack([np.bincount(k.ravel(), np.repeat(fn[:, a], 3), len(V)) for a in range(3)], 1); acc /= np.maximum(np.linalg.norm(acc, axis=1, keepdims=True), 1e-12)
flip = (acc*N).sum(1) < -.5; nn = acc[src].astype(F); nn[flip[src]] *= -1; mid = np.abs(V2[:, 0]) < 1e-6; nn[mid, 0] = 0; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); N2[mv] = nn[mv]
yy, xx = np.where(np.isin(who, [pi('cloth'), pi('sleeve')])); tri_of = np.full((SIZE, SIZE), -1, np.int32)
for t in np.where(np.isin(part, [pi('cloth'), pi('sleeve')]))[0]:
    p = uv[T2[t]]; x0, y0 = np.maximum(np.floor(p.min(0)-.5).astype(int), 0); x1, y1 = np.minimum(np.ceil(p.max(0)+.5).astype(int), SIZE-1); X, Y = np.meshgrid(np.arange(x0, x1+1), np.arange(y0, y1+1)); X, Y = X.ravel(), Y.ravel(); (ax, ay), (bx, by), (cx, cy) = p; den = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if abs(den) < 1e-9: continue
    A_ = ((by-cy)*(X+.5-cx)+(cx-bx)*(Y+.5-cy))/den; B_ = ((cy-ay)*(X+.5-cx)+(ax-cx)*(Y+.5-cy))/den; m = (np.minimum(np.minimum(A_, B_), 1-A_-B_) >= -.02) & (who[Y, X] == part[t]); tri_of[Y[m], X[m]] = t
m = tri_of[yy, xx] >= 0; yy, xx = yy[m], xx[m]
for s0 in range(0, len(yy), 600000):
    Y, X = yy[s0:s0+600000], xx[s0:s0+600000]; t = tri_of[Y, X]; p = uv[T2[t]]; den = (p[:, 1, 1]-p[:, 2, 1])*(p[:, 0, 0]-p[:, 2, 0])+(p[:, 2, 0]-p[:, 1, 0])*(p[:, 0, 1]-p[:, 2, 1]); A_ = ((p[:, 1, 1]-p[:, 2, 1])*(X+.5-p[:, 2, 0])+(p[:, 2, 0]-p[:, 1, 0])*(Y+.5-p[:, 2, 1]))/den; B_ = ((p[:, 2, 1]-p[:, 0, 1])*(X+.5-p[:, 2, 0])+(p[:, 0, 0]-p[:, 2, 0])*(Y+.5-p[:, 2, 1]))/den; b_ = np.stack([A_, B_, 1-A_-B_], 1).astype(F)[:, :, None]
    P0 = pos[Y, X]; low_ = (X2[T2[t]]*b_).sum(1); nm = (N2[T2[t]]*b_).sum(1); nm /= np.maximum(np.linalg.norm(nm, axis=1, keepdims=True), 1e-9); o = np.zeros((len(Y), 6), F)
    for k in FIELD: m = who[Y, X] == pi(k); o[m] = tri(FIELD[k][0], P0[m], *FIELD[k][1:])*(own(P0[m], side[Y, X][m])[:, None] if k == 'cloth' else 1) if m.any() else 0
    relief[Y, X] = ((P0+o[:, :3]-low_)*nm).sum(1); cave[Y, X] = np.maximum(o[:, 4]-o[:, 3], 0)*.8+np.maximum(o[:, 5]-o[:, 3], 0)
say('cloth laid on', 'relief mm', np.percentile(relief[yy, xx]*1e3, [1, 10, 50, 90, 99]).round(2), 'in folds mm', np.percentile(cave[yy, xx]*1e3, [50, 90, 99]).round(1))
np.savez('reference/lab/sheet.npz', pos=pos, nor=nor, who=who, relief=relief, cave=cave, side=side); np.savez('reference/lab/skin.npz', V=X2, N=N2, S=S[src], W=W[src], B=B3[src], U=W3[src], D=D[src], uv=uv/SIZE, T=T2, span=SIZE/DOTS)
