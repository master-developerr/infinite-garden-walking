"""The character sheet (tools/sheet.webp), measured. Metres: x = his right, y up, he faces -z. Every view gives light (evened out) and relief: creases lie deep, and what is bright faces the sky.
Whole figure 293 dots a metre, helmet close-ups 561, backpack 420."""
import numpy as np
from PIL import Image
F = np.float32; S0 = np.asarray(Image.open('tools/sheet.webp').convert('RGB')).astype(F)/255
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def blur(a, r, n=3):
    a = a.astype(np.float64)
    for ax in (0, 1):
        for _ in range(n): p = [(0, 0)]*a.ndim; p[ax] = (r+1, r); c = np.cumsum(np.pad(a, p, mode='edge'), ax); m = a.shape[ax]; a = (np.take(c, np.arange(2*r+1, 2*r+1+m), ax)-np.take(c, np.arange(m), ax))/(2*r+1)
    return a.astype(F)
def near(im, x, y):
    h, w = im.shape[:2]; x = np.clip(x, 0, w-1.001); y = np.clip(y, 0, h-1.001); i, j = x.astype(int), y.astype(int); u, v = x-i, y-j
    if im.ndim == 3: u, v = u[..., None], v[..., None]
    return (im[j, i]*(1-u)*(1-v)+im[j, i+1]*u*(1-v)+im[j+1, i]*(1-u)*v+im[j+1, i+1]*u*v).astype(F)
Z = 3                                                            # finer than the picture, so that nothing shows its dots
class View:
    def __init__(s, box, k, ox, oy, right, holes=()):             # box in the sheet; dots a metre; where the point (0, 0) lies; which way the picture's right side points
        s.k, s.ox, s.oy, s.right, s.box = k*Z, (ox-box[0])*Z, (oy-box[1])*Z, right, box; a = Image.fromarray((S0[box[1]:box[3], box[0]:box[2]]*255+.5).astype(np.uint8)); a = a.resize((a.width*Z, a.height*Z), Image.BICUBIC); c = np.asarray(a).astype(F)/255; s.lin = c**2.2
        L = s.lin@np.array([.3, .59, .11], F); w = np.ones_like(L)
        for x0, y0, x1, y1 in holes: w[int((y0-box[1])*Z):int((y1-box[1])*Z), int((x0-box[0])*Z):int((x1-box[0])*Z)] = 0
        w = np.clip(blur(w, 3, 2)*2-1, 0, 1); q = w*st(L, .05, .16)+1e-4; r = int(11*k/293*Z); low = blur(L*q, r)/blur(q, r); I = np.log(np.maximum(L, .01)/np.maximum(low, .02))*w; s.light = np.exp(np.clip(I, -1.6, .5)); s.keep = w; I = np.clip(I, -.8, .4); fine = blur(I, 1); dot = 1/s.k
        lean = np.zeros_like(I); acc = np.zeros(I.shape[1]); d = np.exp(-1/(12*k/293*Z))
        for j in range(len(I)): acc = acc*d+fine[j]; lean[j] = acc
        lean -= blur(lean, r); s.relief = (lean*dot*1.15+np.minimum(fine, 0)*.0085+np.maximum(fine, 0)*.003)*w; s.relief = np.clip(s.relief, -.011, .009); s.broad = blur(s.relief, max(2, int(.0065*s.k))); s.fine = (s.relief-s.broad).clip(-.0026, .0026)      # what is too small for the points of the skin
    def at(s, P): h = P[..., 2] if s.right in ('z', '-z') else P[..., 0]; return s.ox+(h if s.right in ('x', 'z') else -h)*s.k, s.oy-P[..., 1]*s.k
    def get(s, im, P): return near(im, *s.at(P))
u = lambda x, y, w, h, X=40: (X+x/3, 20+y/3, X+w/3, 20+h/3)
FRONT = View((40, 20, 181+20, 612), 293, 180, 597, '-x', [u(345, 335, 560, 570), u(215, 575, 400, 790), u(225, 300, 345, 600), u(110, 345, 215, 455), u(250, 0, 600, 335)])       # only his right side: the left one is its mirror image
SIDE = View((330, 20, 500, 612), 293, 426.7, 597, '-z', [u(195, 325, 375, 432, 330), u(0, 80, 200, 740, 330), u(405, 380, 510, 720, 330), u(120, 660, 480, 780, 330), u(315, 795, 450, 1000, 330)])
BACK = View((660, 20, 830, 612), 293, 681, 597, 'x', [u(0, 80, 1080-900+260, 790, 660-260/3-.3), u(1110-390, 340, 1200-390, 450, 550+130)])
H_F = View((575, 655, 801, 911), 561, 692.5, 768+1.7975*561, '-x'); H_S = View((819, 655, 1040, 911), 561, 898, 770+1.7975*561, '-z'); H_B = View((1057, 655, 1284, 911), 561, 1172, 773+1.7975*561, 'x')
PACK = View((1322, 655, 1514, 911), 420, 1422, 655+(28/2)+1.80*420, 'x')
