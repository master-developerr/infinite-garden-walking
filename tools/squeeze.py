"""models/raw -> small files for the web. Every point is stored as the difference from what its neighbours predict, the walk as
the few movements it is really made of; js/unpack.js undoes it. Largest error: suit 0.2 mm, gear 0.015 mm, mountains 2 cm."""
import glob, hashlib, json, os, re, sys, zlib
import numpy as np
from concurrent.futures import ProcessPoolExecutor
RAW, OUT = '../models/raw/', '../models/'
head = json.load(open(RAW+'suit.json')); blob = open(RAW+'suit.bin', 'rb').read(); get = lambda k: np.frombuffer(blob, head['data'][k][0], head['data'][k][2], head['data'][k][1])

class File:
    def __init__(s, **info): s.info, s.b, s.size = {**info, 'data': {}}, b'', {}
    def put(s, k, a):                                            # signed whole numbers -> zigzag -> one plane per byte
        a = np.asarray(a).astype(np.int64).ravel(); z = np.where(a < 0, -2*a-1, 2*a).astype(np.uint32); w = 1 if z.max() < 256 else 2 if z.max() < 65536 else 3; p = b''.join((z >> 8*i & 255).astype(np.uint8).tobytes() for i in range(w)); s.info['data'][k] = [len(s.b), len(z), w]; s.b += p; s.size[k] = len(zlib.compress(p, 9))
    def raw(s, k, a): p = np.ascontiguousarray(a).tobytes(); s.info['data'][k] = [len(s.b), len(p), 0]; s.b += p; s.size[k] = len(zlib.compress(p, 9))
    def save(s, name):
        j = json.dumps(s.info, separators=(',', ':')).encode(); c = zlib.compressobj(9, zlib.DEFLATED, 31, 9); z = c.compress(len(j).to_bytes(4, 'little')+j+s.b)+c.flush(); f = f'{name}-{hashlib.sha1(z).hexdigest()[:8]}.bin'
        for old in glob.glob(f'{OUT}{name}-*.bin'): os.remove(old)
        open(OUT+f, 'wb').write(z); print(f'{f}  {len(z)/1e6:.2f} MB ', s.size); return f

def mesh(T, n):
    """triangles walked neighbour to neighbour; returns codes, the new order of the points, and each point's predictors"""
    T = T.reshape(-1, 3).tolist(); E = {}
    for t, (a, b, c) in enumerate(T): E.setdefault((a, b), []).append((t, c)); E.setdefault((b, c), []).append((t, a)); E.setdefault((c, a), []).append((t, b))
    done, new, order, codes, vs, fifo, opp, P = bytearray(len(T)), [-1]*n, [], [], [], [], [], []
    def vert(v):
        if new[v] < 0: new[v] = len(order); order.append(v); vs.append(0); return True
        vs.append(len(order)-new[v]); return False
    def emit(t, q, c):
        done[t] = 1
        if q is None:
            codes.append(0); a, b, c = T[t]
            for i, v in enumerate((a, b, c)):
                if vert(v): P.append((new[(a, b, c)[i-1]] if i else -1, -1, -1))
        else:
            codes.append(len(fifo)-q); b, a = fifo[q]                                                      # the neighbour runs along the edge the other way
            if vert(c): P.append((new[a], new[b], new[opp[q]]))
        for x, y, z in ((a, b, c), (b, c, a), (c, a, b)): opp.append(z); fifo.append((x, y))
    for s in range(len(T)):
        if done[s]: continue
        emit(s, None, None)
        while True:
            for q in range(len(fifo)-1, max(-1, len(fifo)-250), -1):                                   # keep to the freshest open edge
                e = fifo[q]; hit = next(((t, c) for t, c in E.get((e[1], e[0]), ()) if not done[t]), None)
                if hit: emit(hit[0], q, hit[1]); break
            else: break
    used = len(order); rest = [v for v in range(n) if new[v] < 0]; order += rest; P += [(-1, -1, -1)]*len(rest); return np.array(codes), np.array(vs), np.array(order), np.array(P)
def predict(Q, P):                                                # a + b - c, the fourth corner of the parallelogram
    Q = Q.astype(np.int64); g = lambda c: np.where(P[:, c, None] >= 0, Q[np.maximum(P[:, c], 0)], 0); return Q-g(0)-g(1)+g(2)
def modes(X, step):                                               # separate the movements, keep each to `step`
    m = X.mean(0); w, V = np.linalg.eigh((X-m).T@(X-m)); V = V[:, ::-1]; Q = np.round((X-m)@V/step).astype(np.int64); k = int(np.nonzero(np.abs(Q).max(0))[0].max())+1; return m, V[:, :k], Q[:, :k], np.abs(Q[:, :k]@V[:, :k].T*step+m-X)

def walker():
    n, FR = head['points'], head['frames']; T = get('clothIndex'); codes, vs, o, P = mesh(T, n); f = File(**{k: v for k, v in head.items() if k != 'data'})
    X = (get('clothPos').reshape(-1, 4)[:n*FR, :3].reshape(FR, n, 3)*(head['range']/32767)).transpose(1, 0, 2).reshape(n, -1)[o]; S = .00015; m, V, Q, e = modes(X, S); print('suit error mm: max', (e.max()*1000).round(3), 'rms', (np.sqrt((e**2).mean())*1000).round(3), 'movements', Q.shape[1])
    f.info |= {'step': S, 'modes': Q.shape[1]}; f.put('codes', codes); f.put('verts', vs); f.raw('mean', m.astype(np.float32)); f.raw('basis', V.astype(np.float32)); f.put('coef', predict(Q, P).T)
    A = get('clothNor').reshape(-1, 4)[:n*FR, 2].reshape(FR, n).T[o].astype(float); m, V, Q, e = modes(A, 3.); print('suit shade error of 255: max', e.max().round(1)); f.info |= {'shadeStep': 3, 'shadeModes': Q.shape[1]}; f.raw('shadeMean', m.astype(np.float32)); f.raw('shadeBasis', V.astype(np.float32)); f.put('shade', predict(Q, P).T)
    f.put('bind', predict(np.round(get('clothBind').reshape(-1, 3)[o]/1e-4), P).T); f.raw('bones', get('bones')); gear(f, 'gearLight'); return f.save('walker')
def gear(f, tag):
    V = get(tag+'Pos').reshape(-1, 3); codes, vs, o, P = mesh(get(tag+'Index'), len(V)); f.put('gearCodes', codes); f.put('gearVerts', vs); f.put('gearPos', predict(np.round(V[o]/3e-5), P).T); f.put('gearShade', predict(get(tag+'Shade').reshape(-1, 4)[o, :1], P)); f.put('gearSkin', np.diff(get(tag+'Skin').reshape(-1, 4)[o].astype(int), axis=0, prepend=0).T); f.info['gearPoints'] = len(V)
def full(): f = File(); gear(f, 'gear'); return f.save('gear')
def land():
    NX, NZ = 1280, 1024; L = open(RAW+'land.bin', 'rb').read(); H = np.frombuffer(L, np.float32, NX*NZ).reshape(NZ, NX); t = np.frombuffer(L, np.uint8, offset=NX*NZ*4).reshape(NZ, NX, 4).astype(int); f = File(step=.04, shadeStep=2)
    pad = lambda a: np.pad(a, ((1, 0), (1, 0))); d = lambda a: (lambda p: p[1:, 1:]-p[:-1, 1:]-p[1:, :-1]+p[:-1, :-1])(pad(a.astype(np.int64)))
    f.put('height', d(np.round(H/.04))); f.put('lit', np.diff(np.round(t[..., 2]/2).astype(int), axis=1, prepend=0)); f.put('open', d(np.round(t[..., 3]/2))); return f.save('land')
if __name__ == '__main__':
    with ProcessPoolExecutor(3) as ex: R = [ex.submit(j) for j in (walker, full, land)]; names = {k: [r.result(), os.path.getsize(OUT+r.result())] for k, r in zip(('walker', 'gear', 'land'), R)}
    open('../js/files.js', 'w').write('// written by tools/squeeze.py: the names carry a fingerprint, so browsers may keep the files for ever\nexport default ' + json.dumps(names) + ';\n')
    p = '../index.html'; h = open(p, encoding='utf8').read(); h2 = re.sub(r'(\./models/)(walker|land)-\w+\.bin', lambda m: m[1]+names[m[2]][0], h); open(p, 'w', encoding='utf8', newline='\n').write(h2)
