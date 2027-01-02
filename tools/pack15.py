"""reference/lab/skin.npz (made by man.py, then skin.py) -> models/man-<fingerprint>.bin: one half of the astronaut. Every point is stored as the difference from what its neighbours predict; js/unpack.js undoes it and adds the other half.
reference/lab/skin.png (made by paint.py) -> textures/sheet-*.webp (4096, small 2048), reference/lab/high.png -> textures/high-*.webp (3072, small 1536). js/suit.js gets the new names."""
import glob, hashlib, io, os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from pack14 import File, mesh, predict
P = 'js/suit.js'; src = open(P, encoding='utf8').read()
def name(s, key, f): return re.sub(r"(['\"])"+key+r"-[0-9a-f]{8}\.\w+\1", f"'{f}'", s)
if '-t' not in sys.argv:
    d = np.load('reference/lab/skin.npz'); codes, vs, o, Q = mesh(d['T'], len(d['V'])); n = d['N'][o]; n = n/np.abs(n).sum(1, keepdims=True); low = n[:, 1] < 0; q = n[:, [0, 2]].copy(); f_ = (1-np.abs(q[:, ::-1]))*np.where(q >= 0, 1, -1); q[low] = f_[low]
    S = d['S'][o].astype(int); f = File(points=len(o)); skin = np.column_stack([S[:, 0], S[:, 1], S[:, 2], np.round(d['W'][o]*255).astype(int), d['D'][o].astype(int), d['B'][o].astype(int), np.round(d['U'][o]*255).astype(int)])
    f.put('codes', codes); f.put('verts', vs); f.put('pos', predict(np.round(d['V'][o]/6e-5), Q).T); f.put('uv', predict(np.round(d['uv'][o]*8192), Q).T); f.put('nor', predict(np.round(q*127), Q).T); f.put('skin', np.diff(skin, axis=0, prepend=0).T); src = name(src, 'man', f.save('man')); print(len(o), 'points', len(d['T']), 'triangles of one half')
if '-m' not in sys.argv:
    src = re.sub(r"SPAN = [\d.]+", f"SPAN = {float(np.load('reference/lab/skin.npz')['span']):.4f}", src)
    for pic, key, size, q in (('skin', 'sheet', 4096, 82), ('skin', 'sheet-s', 2048, 82), ('high', 'high', 3072, 78), ('high', 'high-s', 1536, 80)):
        im = Image.open(f'reference/lab/{pic}.png').convert('RGB' if pic == 'skin' else 'L'); b = io.BytesIO(); (im if im.width == size else im.resize((size, size), Image.LANCZOS)).convert('RGB').save(b, 'WEBP', quality=q, method=5); b = b.getvalue(); f = f'{key}-{hashlib.sha1(b).hexdigest()[:8]}.webp'
        for old in glob.glob(f'textures/{key}-????????.webp'): os.remove(old)
        open('textures/'+f, 'wb').write(b); src = name(src, key, f); print(f, f'{len(b)/1e6:.2f} MB')
open(P, 'w', encoding='utf8', newline='\n').write(src)
