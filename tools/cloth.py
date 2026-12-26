"""Loose pressure-suit coverall as real cloth: cut oversize, hung on the walker, simulated until the stride repeats.
python cloth.py [edge cm] [out]   ->  ../models/cloth.npz"""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np, sys, time, body as B
from sdf import *
h = float(sys.argv[1])/100 if len(sys.argv) > 1 else .014; out = sys.argv[2] if len(sys.argv) > 2 else '../models/cloth.npz'
FR, SUB = 40, 20                                            # stored frames per stride, solver steps per frame
j = lambda n: B.J0[n]
def garment(P):
    d = chain(P, [((0, 1.53, .008), .075), ((0, 1.43, .006), .135), ((0, 1.30, .004), .158), ((0, 1.15, .002), .150), ((0, 1.045, .0), .140), ((0, .97, .004), .150)], .05); q = P*np.array([.80, 1, 1.02], F); d = np.minimum(d, d)
    d = chain(q, [((0, 1.55, .008), .078), ((0, 1.43, .006), .140), ((0, 1.30, .004), .160), ((0, 1.15, .002), .154), ((0, 1.045, .0), .138), ((0, .965, .004), .152)], .05)
    for S, k in (('R', 1), ('L', -1)):
        l = chain(P, [(j('Hip'+S)+np.array([.006*k, .0, .004]), .128), ((.113*k, .74, -.004), .118), (j('Knee'+S), .108), ((.138*k, .34, .006), .112), ((.150*k, .17, .014), .118), ((.153*k, .02, .016), .120)], .04)
        a = chain(P, [((.10*k, 1.42, .006), .110), (j('Shoulder'+S), .100), (j('Shoulder'+S)*.45+j('Elbow'+S)*.55, .090), (j('Elbow'+S), .085), (j('Elbow'+S)*.4+j('Wrist'+S)*.6, .076), (j('Wrist'+S)*1.06-j('Elbow'+S)*.06, .054)], .03)
        d = smin(d, l, .045); d = smin(d, a, .035)
    return d
t0 = time.time(); V, T = mesh(garment, (-.70, .0, -.24), (.70, 1.62, .24), h); C = V[T].mean(1)
def armlen(P, S): a, b = j('Elbow'+S), j('Wrist'+S); e = (b-a)/np.linalg.norm(b-a); return (P-b)@e
cut = (C[:, 1] < 1.555) & (C[:, 1] > .085) & (armlen(C, 'R') < .005) & (armlen(C, 'L') < .005) | ((np.abs(C[:, 0]) < .28) & (C[:, 1] < 1.555) & (C[:, 1] > .085))
V, T = compact(V, T[cut]); V = V.astype(np.float64); n = len(V)
rim = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); rim, c_ = np.unique(rim, axis=0, return_counts=True); rim = np.unique(rim[c_ == 1]); hem = rim[V[rim, 1] < .16]; V[hem, 1] = .088      # a straight hem
E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); op = np.concatenate([T[:, 2], T[:, 0], T[:, 1]]); o = np.lexsort(E.T[::-1]); E, op = E[o], op[o]; same = (E[1:] == E[:-1]).all(1); first = np.r_[True, ~same]
bend = np.stack([op[:-1][same], op[1:][same]], 1); E = E[first]
print(f'{n} points, {len(T)} triangles, {len(E)} threads, {len(bend)} bends, {time.time()-t0:.1f}s', flush=True)

# ---- which part of the body each point follows
def weights(P):
    x, y = P[:, 0], P[:, 1]; k = np.where(x > 0, 1, -1); W = {b: np.zeros(len(P)) for b in B.BONES}; ss = lambda a, b, v: B.smooth((v-a)/(b-a))
    arm = np.zeros(len(P)); Pf = P.astype(F); tor = chain(Pf*np.array([.80, 1, 1], F), [((0, 1.45, 0), .130), ((0, 1.30, 0), .150), ((0, 1.0, 0), .145)], .02)
    for S, s in (('R', 1), ('L', -1)):
        a, b, c = j('Shoulder'+S), j('Elbow'+S), j('Wrist'+S); d = chain(Pf, [(a, .095), (b, .085), (c, .06)], .01); r = ss(.045, -.045, d-tor)*(x*s > .06)*(y > .9)
        f = ss(-.05, .05, (P-b)@((c-a)/np.linalg.norm(c-a))); W['Upper'+S] += r*(1-f); W['Fore'+S] += r*f; arm = np.maximum(arm, r)
    leg = (1-ss(.86, 1.0, y))*(np.abs(x) < .34); g = ss(-.05, .05, x)
    for S, s in (('R', g), ('L', 1-g)): sh = 1-ss(.44, .59, y); W['Thigh'+S] += (1-arm)*leg*s*(1-sh); W['Shin'+S] += (1-arm)*leg*s*sh
    c = ss(1.02, 1.22, y); W['Chest'] += (1-arm)*(1-leg)*c; W['Hips'] += (1-arm)*(1-leg)*(1-c); M = np.stack([W[b] for b in B.BONES], 1); return M/M.sum(1, keepdims=True)
W = weights(V)
def skin(P, Q, W): return sum(W[:, i:i+1]*(P@Q[b][0].T+Q[b][1]) for i, b in enumerate(B.BONES) if W[:, i].any())

# ---- fastened edges: neck ring, waist belt, wrist cuffs
belt = (np.abs(V[:, 1]-1.055) < .016) & (np.abs(V[:, 0]) < .23); neck = V[:, 1] > 1.535; wr = (np.abs(V[:, 0]) > .40) & ((armlen(V, 'R') > -.018)*(V[:, 0] > 0) | (armlen(V, 'L') > -.018)*(V[:, 0] < 0)); ankle = V[:, 1] < .105
pin = belt | neck | wr; H = V.copy()
r = np.hypot(V[belt, 0]/.148, V[belt, 2]/.122); H[belt, 0] /= r; H[belt, 2] /= r
for S, k in (('R', 1), ('L', -1)):
    m = wr & (V[:, 0]*k > 0); a, b = j('Elbow'+S), j('Wrist'+S); e = (b-a)/np.linalg.norm(b-a); q = V[m]-b; ax = (q@e)[:, None]*e; H[m] = b+ax+(q-ax)*(.047/np.linalg.norm(q-ax, axis=1))[:, None]
# ---- oversize cut: extra length along limbs makes the folds, a little extra round them
rng = np.random.default_rng(4); p1 = rng.uniform(0, 6.28, 6); K = rng.normal(size=(6, 3))*11
def oversize(E):                                             # every link knows how long it was cut
    D = V[E[:, 1]]-V[E[:, 0]]; L = np.linalg.norm(D, axis=1); mid = (V[E[:, 0]]+V[E[:, 1]])/2; axis = np.tile([0, 1., 0], (len(E), 1))
    for S, k in (('R', 1), ('L', -1)): m = (mid[:, 0]*k > .20) & (mid[:, 1] > .9); e = j('Wrist'+S)-j('Shoulder'+S); axis[m] = e/np.linalg.norm(e)
    al = np.abs((D*axis).sum(1))/np.maximum(L, 1e-9); y = mid[:, 1]; more = np.where((np.abs(mid[:, 0]) > .20) & (y > .9), .115, np.where(y < 1.0, .125+.07*np.exp(-((y-.16)/.13)**2)+.05*np.exp(-((y-.50)/.12)**2), .10))
    lump = sum(np.sin(mid@K[i]+p1[i]) for i in range(6))/6*.6          # cloth is never cut or worn perfectly evenly
    return L*(1+(more*al**2+.030*(1-al**2))*(1+lump))
R0 = oversize(E); LB = oversize(bend)*1.004
# ---- hand over to the solver (cloth.mjs: point-by-point work runs far faster there)
import json, os, subprocess
far = 3.2*h; key = np.floor(V/far).astype(int); cells = {}
for i, k in enumerate(map(tuple, key)): cells.setdefault(k, []).append(i)
N0 = normals(V.astype(F), T); LG = []
for (a, b, c), ids in cells.items():
    pool = np.array(sum((cells.get((a+i, b+q, c+w), []) for i in (-1, 0, 1) for q in (-1, 0, 1) for w in (-1, 0, 1)), [])); ids = np.array(ids); d = np.linalg.norm(V[ids][:, None]-V[pool][None], axis=2); ok = (np.abs(d-far*.94) < .06*far) & (N0[ids]@N0[pool].T > .55) & (ids[:, None] < pool[None]); q = np.argwhere(ok); LG.append(np.stack([ids[q[:, 0]], pool[q[:, 1]]], 1))
LG = np.concatenate(LG); LG = LG[rng.permutation(len(LG))[:n*4]]; LL = oversize(LG)*1.0
order = rng.permutation(len(E)); E, R0 = E[order], R0[order]; order = rng.permutation(len(bend)); bend, LB = bend[order], LB[order]; steps = FR*SUB
CN = B.cones(); M = np.zeros((steps+1, 15, 12), F)
for i in range(steps+1):
    P = B.pose(i/steps) if i < steps else B.BIND
    for q, b in enumerate(B.BONES): M[i, q] = np.concatenate([P[b][0], P[b][1][:, None]], 1).ravel()
CB = np.array([[B.BONES.index(c[0]), B.BONES.index(c[1]), *c[2], *c[3], c[4], c[5]] for c in CN], F); near = np.stack([cone(V.astype(F), p, q, ra, rb) < .19 for _, _, p, q, ra, rb in CN], 1)
part = np.where(W[:, B.BONES.index('ThighR')]+W[:, B.BONES.index('ShinR')] > .8, 1, np.where(W[:, B.BONES.index('ThighL')]+W[:, B.BONES.index('ShinL')] > .8, 2, 0))
arr = dict(V=V.astype(F), H=H.astype(F), W=W.astype(F), pin=pin.astype(np.uint8), E=E.astype(np.uint32), R=R0.astype(F), B=bend.astype(np.uint32), L=LB.astype(F), E3=LG.astype(np.uint32), L3=LL.astype(F), M=M, C=CB, near=near.astype(np.uint8), T=T.astype(np.uint32), hold=(.0035+.016*B.smooth((V[:, 1]-1.36)/.10)).astype(F), part=part.astype(np.uint8))
head, blob = {'FR': FR, 'SUB': SUB, 'n': n, 'dt': B.T/FR/SUB, 'g': 9.81*B.GRAVITY}, b''
for k, a in arr.items():
    blob += b'\0'*(-len(blob) % 4); head[k] = [str(a.dtype), len(blob), a.size]; blob += np.ascontiguousarray(a).tobytes()
tmp = out+'.sim'; open(tmp, 'wb').write(blob); json.dump(head, open(tmp+'.json', 'w')); subprocess.run(['node', 'cloth.mjs', tmp, *sys.argv[3:]], check=True)
K = np.fromfile(tmp+'.out', F).reshape(-1, n, 3); [os.remove(tmp+e) for e in ('', '.json', '.out')]
O = K[8:].copy()                                             # one stride; its last 8 frames fade into the 8 before it began, so the loop has no seam
for i in range(8): w = B.smooth((i+1)/8); O[FR-8+i] = O[FR-8+i]*(1-w)+K[i]*w
np.savez(out, X=O, T=T, bind=V.astype(F), W=W.astype(F), belt=belt, neck=neck, wrist=wr); print('done', O.shape, f'{time.time()-t0:.0f}s')      # frame 0 = phase 0
