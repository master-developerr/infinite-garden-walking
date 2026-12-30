"""cloth.npz + gear -> ../models/raw/suit.bin + suit.json, which squeeze.py makes small: walk frames as 16-bit points, normals, and soft shade between folds."""
import os; os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np, json, body as B
from concurrent.futures import ThreadPoolExecutor
from sdf import normals, F
d = np.load('../models/cloth.npz'); X, T = d['X'], d['T']; FR, n = X.shape[:2]; RNG = 1.25; c0 = np.array([0, .95, 0], F); LO = np.array([-.9, -.1, -.9], F); H = .02; DIM = np.array([90, 108, 90])
def posed(g, ph):
    P = B.pose(ph); V, N, W, S = g['V'], g['N'], g['W'][:, None], g['S']; O, M = np.zeros_like(V), np.zeros_like(V)
    for q, b in enumerate(B.BONES):
        R, t = P[b][0].astype(F), P[b][1].astype(F)
        for col, w in ((0, 1-W), (1, W)):
            m = S[:, col] == q
            if m.any(): O[m] += (V[m]@R.T+t)*w[m]; M[m] += (N[m]@R.T)*w[m]
    return O, M
def area(V, T): a = np.linalg.norm(np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]), axis=1)/6; return np.bincount(T.ravel(), np.repeat(a, 3), len(V))
def grid(sets):
    G = np.zeros(DIM.prod())
    for V, a in sets: i = np.clip(((V-LO)/H).astype(int), 0, DIM-1); G += np.bincount(np.ravel_multi_index(i.T, DIM), a, DIM.prod())
    return (G/H**2).reshape(DIM).astype(F)
def blur(G, r):
    for a in range(3): c = np.cumsum(np.pad(G, [(r+1, r) if q == a else (0, 0) for q in range(3)]), a); n_ = G.shape[a]; G = (np.take(c, np.arange(2*r+1, n_+2*r+1), a)-np.take(c, np.arange(n_), a))/(2*r+1)
    return G
def shade(G, V, N):                                         # how much cloth and gear stands in the way outside this point
    s = 0
    for r, dist, k in ((1, .045, .50), (2, .085, .75), (4, .17, 1.25)):
        q = ((V+N*dist-LO)/H-.5); i = np.clip(np.floor(q).astype(int), 0, DIM-2); f = q-i; b = blur(G, r); v = 0
        for c in range(8): o = np.array([c & 1, c >> 1 & 1, c >> 2]); w = np.prod(np.where(o, f, 1-f), 1); v = v+w*b[tuple((i+o).T)]
        s = s+k*np.maximum(v, 0)
    return np.exp(-1.15*s)
def oct8(N): N = N/np.abs(N).sum(1, keepdims=True); p = N[:, :2].copy(); m = N[:, 2] < 0; p[m] = (1-np.abs(N[m][:, 1::-1]))*np.where(N[m][:, :2] >= 0, 1, -1); return np.round((p*.5+.5)*255).astype(np.uint8)
gf = np.load('../models/gear.npz'); gl = np.load('../models/gear_light.npz')
def one(f):
    V = X[f]; N = normals(V, T); g, _ = posed(gl, f/FR); G = grid([(V, area(V, T)), (g, area(g, gl['T']))]); return N, shade(G, V, N)
with ThreadPoolExecutor(8) as ex: R = list(ex.map(one, range(FR)))
pos = np.zeros((FR*n, 4), np.int16); nor = np.zeros((FR*n, 4), np.uint8)
for f, (N, a) in enumerate(R): pos[f*n:(f+1)*n, :3] = np.round((X[f]-c0)/RNG*32767); nor[f*n:(f+1)*n, :2] = oct8(N); nor[f*n:(f+1)*n, 2] = np.round(a*255)
TW = 1024; TH = -(-FR*n//TW); pos = np.pad(pos, ((0, TW*TH-FR*n), (0, 0))); nor = np.pad(nor, ((0, TW*TH-FR*n), (0, 0)))
blob, head = b'', {'frames': FR, 'points': n, 'texture': [TW, TH], 'range': RNG, 'centre': c0.tolist(), 'period': B.T, 'speed': B.SPEED, 'bones': B.BONES, 'joints': {k: v.tolist() for k, v in B.J0.items()}, 'data': {}}
def put(k, a): global blob; blob += b'\0'*(-len(blob) % 4); head['data'][k] = [str(a.dtype), len(blob), int(a.size)]; blob += np.ascontiguousarray(a).tobytes()
put('clothPos', pos); put('clothNor', nor); put('clothIndex', T.astype(np.uint32)); put('clothBind', d['bind'].astype(F))
M = np.zeros((FR*3, len(B.BONES), 12), F)
for i in range(FR*3):
    P = B.pose(i/FR/3)
    for q, b in enumerate(B.BONES): M[i, q] = np.concatenate([P[b][0], P[b][1][:, None]], 1).ravel()
put('bones', M); head['boneFrames'] = FR*3
for tag, g in (('gear', gf), ('gearLight', gl)):
    a = np.zeros(len(g['V']))
    for f in (4, 14, 24, 34): O, N = posed(g, f/FR); V = X[f]; L, _ = posed(gl, f/FR); a += shade(grid([(V, area(V, T)), (L, area(L, gl['T']))]), O, N)/4
    put(tag+'Pos', g['V'].astype(F)); put(tag+'Nor', np.concatenate([np.round(g['N']*127).astype(np.int8), np.zeros((len(a), 1), np.int8)], 1)); put(tag+'Skin', np.concatenate([g['S'], np.round(g['W']*255).astype(np.uint8)[:, None]], 1)); put(tag+'Shade', np.stack([np.round(a*255).astype(np.uint8)]*4, 1)); put(tag+'Index', g['T'].astype(np.uint32))
open('../models/raw/suit.bin', 'wb').write(blob); json.dump(head, open('../models/raw/suit.json', 'w')); print(len(blob)/1e6, 'MB', TW, TH)
