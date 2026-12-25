"""Signed-distance kit and mesher (surface nets). numpy only, metres."""
import numpy as np
F = np.float32
def smin(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*k*.25
def smax(a, b, k): return -smin(-a, -b, k)
def cone(P, a, b, ra, rb):
    a, b = np.asarray(a, F), np.asarray(b, F); e = b-a; w = P-a; t = np.clip((w@e)/(e@e), 0, 1); return np.linalg.norm(w-t[..., None]*e, axis=-1)-(ra+(rb-ra)*t)
def chain(P, pts, k=.02):
    d = None
    for (a, ra), (b, rb) in zip(pts[:-1], pts[1:]): c = cone(P, a, b, ra, rb); d = c if d is None else smin(d, c, k)
    return d
def ell(P, c, r): q = (P-np.asarray(c, F))/np.asarray(r, F); k = np.linalg.norm(q, axis=-1)+1e-6; m = np.linalg.norm(q/np.asarray(r, F), axis=-1)+1e-6; return (k-1)*k/m
def box(P, c, h, r=.01):
    q = np.abs(P-np.asarray(c, F))-np.asarray(h, F)+r; return np.linalg.norm(np.maximum(q, 0), axis=-1)+np.minimum(q.max(-1), 0)-r
def rot(P, R, c=(0, 0, 0)): return (P-np.asarray(c, F))@np.asarray(R, F)+np.asarray(c, F)      # look at P in a frame turned by R about c
def cyl(P, c, axis, r, h, ch=.004):                # chamfered disc
    a = np.asarray(axis, F); a = a/np.linalg.norm(a); w = P-np.asarray(c, F); y = w@a; q = np.linalg.norm(w-y[..., None]*a, axis=-1)-r; y = np.abs(y)-h; return np.maximum(np.maximum(q, y), (q+y+ch)*.7071)
def torus(P, c, axis, R, r):
    a = np.asarray(axis, F); a = a/np.linalg.norm(a); w = P-np.asarray(c, F); y = w@a; return np.hypot(np.linalg.norm(w-y[..., None]*a, axis=-1)-R, y)-r

def mesh(f, lo, hi, h):
    """f(P)->distance. Surface nets: one vertex per crossed cell, then pulled onto the surface"""
    lo, hi = np.asarray(lo, F)-1.5*h, np.asarray(hi, F)+1.5*h; n = np.ceil((hi-lo)/h).astype(int)+1; ax = [lo[i]+np.arange(n[i], dtype=F)*h for i in range(3)]
    D = np.empty(n, F); st = max(1, int(400000/(n[1]*n[2])))
    for i in range(0, n[0], st): P = np.stack(np.meshgrid(ax[0][i:i+st], ax[1], ax[2], indexing='ij'), -1); D[i:i+st] = f(P)
    s = D < 0; m = n-1; cnt = np.zeros(m, np.int8); acc = np.zeros((*m, 3), F)
    for a in range(3):
        for u in (0, 1):
            for v in (0, 1):
                b, c = [q for q in range(3) if q != a]; i0 = [None]*3; i1 = [None]*3; i0[a] = slice(0, m[a]); i1[a] = slice(1, m[a]+1); i0[b] = i1[b] = slice(u, m[b]+u); i0[c] = i1[c] = slice(v, m[c]+v)
                d0, d1 = D[tuple(i0)], D[tuple(i1)]; x = (d0 < 0) != (d1 < 0); t = np.where(x, d0/np.where(x, d0-d1, 1), 0); cnt += x; acc[..., a] += t*x; acc[..., b] += u*x; acc[..., c] += v*x
    act = cnt > 0; ix = -np.ones(m, np.int64); ix[act] = np.arange(act.sum()); ijk = np.argwhere(act).astype(F); V = lo+(ijk+acc[act]/cnt[act][:, None])*h; T = []
    for a in range(3):
        b, c = [(1, 2), (2, 0), (0, 1)][a]; sl = [None]*3; sl[a] = slice(0, m[a]); sl[b] = slice(1, m[b]); sl[c] = slice(1, m[c]); nx = list(sl); nx[a] = slice(1, m[a]+1)
        s0, s1 = s[tuple(sl)], s[tuple(nx)]
        def cell(db, dc): q = list(sl); q[b] = slice(1-db, m[b]-db); q[c] = slice(1-dc, m[c]-dc); return ix[tuple(q)]
        A, B, C_, E = cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)
        for w, o in ((s0 & ~s1, (A, B, C_, E)), (~s0 & s1, (A, E, C_, B))): q = np.stack([k[w] for k in o], 1); T.append(q)
    Qd = np.concatenate(T)
    for _ in range(3):                                # relax, then back onto the surface
        E_ = np.concatenate([Qd[:, [0, 1]], Qd[:, [1, 2]], Qd[:, [2, 3]], Qd[:, [3, 0]]]); s_ = np.zeros_like(V); k = np.bincount(E_.ravel(), minlength=len(V)); 
        for q in range(3): s_[:, q] = np.bincount(E_[:, 0], V[E_[:, 1], q], len(V))+np.bincount(E_[:, 1], V[E_[:, 0], q], len(V))
        V = V*.5+.5*s_/np.maximum(k, 1)[:, None]; g = grad(f, V, h*.5); V = V-(f(V)[:, None]*g).clip(-h, h)
    d1 = np.linalg.norm(V[Qd[:, 0]]-V[Qd[:, 2]], axis=1); d2 = np.linalg.norm(V[Qd[:, 1]]-V[Qd[:, 3]], axis=1); k = d1 < d2
    Tr = np.concatenate([Qd[k][:, [0, 1, 2]], Qd[k][:, [0, 2, 3]], Qd[~k][:, [0, 1, 3]], Qd[~k][:, [1, 2, 3]]]); return V.astype(F), Tr
def grad(f, V, e):
    g = np.stack([f(V+np.eye(3, dtype=F)[a]*e)-f(V-np.eye(3, dtype=F)[a]*e) for a in range(3)], -1); return g/np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def normals(V, T):
    n = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]); N = np.stack([np.bincount(T.ravel(), np.repeat(n[:, a], 3), len(V)) for a in range(3)], 1); return (N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)).astype(F)
def compact(V, T, *extra): k = np.unique(T); m = -np.ones(len(V), np.int64); m[k] = np.arange(len(k)); return (V[k], m[T], *[e[k] for e in extra])
