"""reference/lab/emu.npz (made by emu.py) -> models/astro-<fingerprint>.bin. Every point is stored as the difference from what its neighbours predict; js/unpack.js undoes it"""
import glob, hashlib, json, os, re, sys, zlib
import numpy as np
OUT = 'models/'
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
if __name__ == '__main__':
    name = sys.argv[1] if len(sys.argv) > 1 else 'astro'       # astro: strong graphics chips; lite: everyone else
    os.makedirs(OUT, exist_ok=True); d = np.load('reference/lab/emu.npz'); V, T = d['V'], d['T']; codes, vs, o, P = mesh(T, len(V)); f = File(points=len(V)); S = np.column_stack([d['S'], np.round(d['W']*255)]).astype(int)[o]
    f.put('codes', codes); f.put('verts', vs); f.put('pos', predict(np.round(V[o]/6e-5), P).T); f.put('ao', predict(np.round(d['X'][o, None]*60), P)); f.put('skin', np.diff(S, axis=0, prepend=0).T); n = f.save(name)
    p = 'js/suit.js'
    if os.path.exists(p): s = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8', newline='\n').write(re.sub(name+r'-\w+\.bin', n, s))
