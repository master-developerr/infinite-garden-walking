"""tiny software preview: shade(list of (V, T, colour)) seen from behind at an angle"""
import numpy as np
from PIL import Image
from sdf import normals
def shade(parts, yaw=-.38, size=(560, 900), scale=430, cx=0, cy=.98, sun=(.85, .45, -.10)):
    c, s = np.cos(yaw), np.sin(yaw); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); w, h = size; Z = np.full(w*h, -9.); I = np.zeros((w*h, 3)); sun = np.array(sun)/np.linalg.norm(sun)
    for V, T, col in parts:
        P = V@R.T; N = normals(P, T); a, b, c_ = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; e = max(np.linalg.norm(b-a, axis=1).max(), 1e-3); k = int(np.ceil(e*scale*1.1))+1; k = min(k, 16)
        g = [(i/k, j/k) for i in range(k+1) for j in range(k+1-i)]
        for u, v in g:
            q = a*(1-u-v)+b*u+c_*v; n = N[T[:, 0]]*(1-u-v)+N[T[:, 1]]*u+N[T[:, 2]]*v; n /= np.linalg.norm(n, axis=1, keepdims=True)+1e-9; X = np.round((q[:, 0]-cx)*scale+w/2).astype(int); Y = np.round(h/2-(q[:, 1]-cy)*scale).astype(int); ok = (X >= 0)*(X < w)*(Y >= 0)*(Y < h); f = (Y*w+X)[ok]; z = q[ok, 2]; o = np.argsort(z); f, z = f[o], z[o]; nn = n[ok][o]; m = z >= Z[f]; f, z, nn = f[m], z[m], nn[m]; Z[f] = z
            lam = np.maximum(nn@sun, 0)[:, None]*np.array([1.5, 1.1, .75])+(.45+.35*nn[:, 1:2])*np.array([.62, .55, .60])+.10*np.maximum(nn[:, 2:3], 0); I[f] = np.array(col)*lam
    I[Z < -8] = .55; return Image.fromarray((np.clip(I, 0, 1)**(1/2.2)*255).astype(np.uint8).reshape(h, w, 3))
def sheet(ims, path): W = Image.new('RGB', (sum(i.width for i in ims), ims[0].height)); x = 0; [(W.paste(i, (sum(k.width for k in ims[:q]), 0))) for q, i in enumerate(ims)]; W.save(path)
if __name__ == '__main__':
    import sys; d = np.load(sys.argv[1]); sheet([shade([(d['X'][f], d['T'], (.52, .44, .35))], yaw=y) for f, y in ((8, -.38), (28, -.38), (18, 1.2))], '../reference/_cloth.png')
