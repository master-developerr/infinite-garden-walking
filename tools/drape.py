"""Hangs the suit on the body: the smooth garment of man.py, cut longer than the limbs, falls under its own weight, piles up over boots and cuffs and is held by belt, straps and seams (solver: tools/drape.mjs).
python tools/drape.py [step] -> reference/lab/drape.npz: how far every point of the smooth cloth moved. tools/skin.py lays it on the skin and into the relief."""
import json, os, subprocess, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '2'
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import man as M; from sdf import mesh, compact, normals, F; from views import st
H = float(sys.argv[1]) if len(sys.argv) > 1 else .0050; t0 = time.time(); J = M.J; OUT = {}
def edges(T): e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); o = np.concatenate([T[:, 2], T[:, 0], T[:, 1]]); s = np.sort(e, 1); k = np.lexsort((s[:, 1], s[:, 0])); s, o = s[k], o[k]; two = np.r_[(s[1:] == s[:-1]).all(1), False]; first = np.r_[True, (s[1:] != s[:-1]).any(1)]; return s[first], np.stack([o[:-1][two[:-1]], o[1:][two[:-1]]], 1)
def grid(f, lo, hi, h=.007): n = np.ceil((np.array(hi)-lo)/h).astype(int)+1; ax = [lo[i]+np.arange(n[i])*h for i in range(3)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(F); return np.concatenate([f(P[i:i+16]) for i in range(0, n[0], 16)]).astype(F), n
for name, f, lo, hi in (('cloth', M.cloth, (-.03, .11, -.24), (.42, 1.67, .22)), ('sleeve', M.sleeve, (.18, 1.0, -.21), (.48, 1.36, .15))):
    lo = np.array(lo, F); 
    if name == 'cloth': k = int(np.ceil(-lo[0]/H)); lo[0] = -(k-1)*H
    V, T = mesh(f, lo, hi, H)
    if name == 'cloth': V[np.abs(V[:, 0]) < H*.3, 0] = 0; T = T[(V[T][:, :, 0] >= 0).all(1)]
    V, T = compact(V, T); inside = np.zeros(len(V), F)
    if name == 'cloth': V, _ = M.armhole(V, T); inside = st(-M.suit_(V, False, True)[0], .0015, .006)*(V[:, 0] > .10)*(V[:, 1] > 1.245)       # the two walls of the armpit lie inside each other here: the cloth there hangs from nothing and stays as it was cut
    N = normals(V, T); n = len(V); E, B = edges(T); y = V[:, 1]; dt, da, dl = M.torso(V), M.arm(V), M.leg(V); u, L = M.seg(V, J['Shoulder'], J['Elbow']); v, M_ = M.seg(V, J['Elbow'], J['Wrist']); u, v = u*L, v*M_
    arm_ = st(np.minimum(dt, dl)-da, -.02, .03)*st(y, 1.28, 1.33) if name == 'cloth' else np.ones(n); leg_ = st(y, 1.0, .90) if name == 'cloth' else np.zeros(n)
    ua, wa = (J['Elbow']-J['Shoulder'])/L, (J['Wrist']-J['Elbow'])/M_; low = st(v, -.03, .03)[:, None]; ax = arm_[:, None]*(ua*(1-low)+wa*low)+(1-arm_)[:, None]*np.array([0, -1, 0]); ax /= np.linalg.norm(ax, axis=1, keepdims=True)
    # how much longer than the limb the cloth is cut: a lot below the knee and on the lower sleeve, little where it is belted
    n1, n2 = M.wob(V, 6, 2), M.wob(V, 12, 4); zf = V[:, 2]; long_ = np.full(n, .022, F)+.016*n1
    long_ = long_+leg_*(1+.35*n1)*(.055+.012*st(y, .80, .70)+.060*st(y, .62, .44)+.060*st(y, .32, .20)+.04*np.exp(-((y-.535)/.06)**2)*st(zf, -.03, .05))+.065*np.exp(-((y-.925)/.050)**2)*(1-arm_)+.07*np.exp(-((y-1.045)/.045)**2)*(1-arm_)
    long_ = long_*(1-arm_)+arm_*(1+.35*n1)*((.15+.07*np.exp(-(v/.06)**2)+.05*st(v, .08, .18)) if name == 'sleeve' else .11*st(u, .02, .10)); wide = (.024+.016*n2)*(1-.8*np.exp(-((y-.525)/.07)**2)*(1-arm_))+.012*leg_*st(y, .5, .3)+.012*(name == 'sleeve')
    sl = (V*ax).sum(1); side = np.arctan2(N@np.cross(ax, [0, 0, 1]).mean(0), -N[:, 2]); seed = np.sin(sl*2*np.pi/.030+1.9*M.wob(V, 9, 1)+1.3*np.sin(side*2+sl*14))*(.55+.45*M.wob(V, 11, 3))*(arm_+leg_)
    d = V[E[:, 1]]-V[E[:, 0]]; l0 = np.linalg.norm(d, axis=1); c = np.abs((d*ax[E[:, 0]]).sum(1))/np.maximum(l0, 1e-9); m = lambda q: (q[E[:, 0]]+q[E[:, 1]])/2; R = l0*np.sqrt((c*(1+m(long_)))**2+(1-c*c)*(1+m(wide))**2)
    d2 = V[B[:, 1]]-V[B[:, 0]]; l2 = np.linalg.norm(d2, axis=1); c = np.abs((d2*ax[B[:, 0]]).sum(1))/np.maximum(l2, 1e-9); mb = lambda q: (q[B[:, 0]]+q[B[:, 1]])/2; L2 = l2*np.sqrt((c*(1+mb(long_)))**2+(1-c*c)*(1+mb(wide))**2)
    # what holds the cloth: belt, collar, straps, the seams of cuffs and boots
    pin = np.zeros(n, F)
    if name == 'cloth': q = V; s_ = np.minimum(M.path(q, M.STRAP)-.030, M.path(q, M.CROSS)-.026); near_ = st(s_, .012, -.004)*(y > 1.2); pin = np.maximum.reduce([near_*.9, st(np.abs(y-1.110), .026, .014)*(1-arm_), st(y, 1.56, 1.60), st(y, .152, .140), .5*st(y, 1.18, 1.24)*(1-arm_)*(np.abs(V[:, 0]) < .15)*(zf < 0), st(np.maximum(np.abs(V[:, 0]+.004)-.115, np.abs(y-1.44)-.095), .01, -.01)*(zf < 0)*.6])
    pin = np.maximum(pin, inside)
    if name != 'cloth': pin = np.maximum.reduce([st(v, .222, .234), st(u, M.HEM+.012, M.HEM), .22*np.exp(-((v-.132)/.005)**2), .15*np.exp(-((v-.050)/.005)**2)])
    hold = (.0030+.0060*(1-leg_)*st(y, 1.06, 1.16)+.0016*(1-leg_)+.0022*st(y, .56, .70)*leg_) if name == 'cloth' else np.full(n, .0060); fall = 1-.75*arm_-.40*leg_*st(y, .56, .70)
    box_ = (V.min(0)-.05, V.max(0)+.05); body = (lambda P: np.minimum(np.minimum(M.torso(P), M.arm(P)), M.leg(P))) if name == 'cloth' else M.arm; G, g = grid(body, box_[0], box_[1])
    data = dict(V=V.astype(F), N=N.astype(F), T=T.astype(np.uint32), E=E.astype(np.uint32), R=R.astype(F), B=B.astype(np.uint32), L=L2.astype(F), pin=pin.astype(F), S=(seed*(1-pin)).astype(F), K=hold.astype(F), W=fall.astype(F), G=G.astype(F)); o, info, raw = 0, dict(n=n, lo=box_[0].tolist(), g=g.tolist(), step=.007, mid=int(name == 'cloth')), b''
    for k, a in data.items(): info[k] = [a.dtype.name, o, a.size]; b = a.tobytes(); raw += b; o += len(b)
    tmp = f'reference/lab/_drape_{name}'; open(tmp, 'wb').write(raw); json.dump(info, open(tmp+'.json', 'w')); print(name, n, 'points', f'{time.time()-t0:.0f}s', flush=True); OUT[name] = (V, T, N)
P_ = [subprocess.Popen(['node', 'tools/drape.mjs', f'reference/lab/_drape_{k}']+sys.argv[2:]) for k in OUT]; [p.wait() for p in P_]; save = {}
for k, (V, T, N) in OUT.items(): X = np.fromfile(f'reference/lab/_drape_{k}.out', F).reshape(-1, 3); save.update({k+'V': V, k+'T': T, k+'N': N, k+'X': X}); D = X-V; print(k, 'moved mm: mean', (np.linalg.norm(D, axis=1).mean()*1e3).round(1), 'in/out', np.percentile((D*N).sum(1)*1e3, [2, 20, 50, 80, 98]).round(1))
np.savez('reference/lab/drape.npz', **save); print(f'{time.time()-t0:.0f}s')
