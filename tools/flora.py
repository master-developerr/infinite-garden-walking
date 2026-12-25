"""Paints the small plant pictures: blossoms, buds, leaves. R = light and shade, G = where sun shines through, B = petal/leaf vs heart/vein, A = cut-out. python flora.py"""
import numpy as np
from PIL import Image, ImageFilter
S = 256; K = 2; N = S*K; y, x = np.mgrid[0:N, 0:N]; x = (x+.5)/N*2-1; y = 1-(y+.5)/N*2; rng = np.random.default_rng(5)
ss = lambda a, b, v: (lambda t: t*t*(3-2*t))(np.clip((v-a)/(b-a), 0, 1))
def blank(): return np.zeros((N, N, 4))
def over(D, L, G, B, A): 
    for i, v in enumerate((L, G, B)): D[..., i] = D[..., i]*(1-A)+v*A
    D[..., 3] = D[..., 3]*(1-A)+A
X_, Y_ = x, y
def win(cx, cy, r): i0, i1 = int(max(0, (1-cy-r)*N/2-2)), int(min(N, (1-cy+r)*N/2+3)); j0, j1 = int(max(0, (cx-r+1)*N/2-2)), int(min(N, (cx+r+1)*N/2+3)); return slice(i0, max(i1, i0+1)), slice(j0, max(j1, j0+1))
def petal(D, cx, cy, a, L, W, notch=.0, tone=1.):
    w_ = win(cx, cy, L*1.15); x, y, D = X_[w_], Y_[w_], D[w_]
    u = (x-cx)*np.cos(a)+(y-cy)*np.sin(a); v = -(x-cx)*np.sin(a)+(y-cy)*np.cos(a); t = u/L; w = W*np.sqrt(np.clip(np.sin(np.pi*np.clip(t, 0, 1)**.72), 0, 1)); w = w*(1-.10*np.sin(9*t+cx*20)); d = np.minimum(w-np.abs(v), (1-notch*np.exp(-(v/W*4)**2)-t)*L*1.2); A = ss(0, .012, d)*(t > 0); vein = .5+.5*np.cos(v/W*17+3*t); sh = (.50+.42*ss(0, .7, t)+.10*vein-.26*np.exp(-(v/W*5)**2)*ss(1, .1, t))*tone*(.80+.20*ss(-W, W, v)); over(D, sh, .45+.5*ss(.1, .9, t), 1, A)
def heart(D, cx, cy, r):
    w_ = win(cx, cy, r*1.1); x, y, D = X_[w_], Y_[w_], D[w_]; d = np.hypot(x-cx, y-cy); over(D, .55+.45*ss(r, 0, d)*(.6+.4*np.sin(40*np.arctan2(y-cy, x-cx))), .3, 0, ss(r, r*.75, d))
def blossom(D, cx, cy, r, rot, n=5, tone=1.):
    for i in range(n): petal(D, cx, cy, rot+i*2*np.pi/n+rng.normal()*.08, r*rng.uniform(.9, 1.05), r*.40, .16, tone*rng.uniform(.88, 1.06))
    heart(D, cx, cy, r*.16)
def leaf(D, x0, y0, a, L, W, tone=1.):
    u = (x-x0)*np.cos(a)+(y-y0)*np.sin(a); v = -(x-x0)*np.sin(a)+(y-y0)*np.cos(a); t = u/L; v = v-.10*L*np.sin(np.pi*np.clip(t, 0, 1))*W*3; w = W*np.sin(np.pi*np.clip(t, 0, 1)**.80)**.85*(1+.03*np.sin(t*70)); A = ss(0, .010, w-np.abs(v))*(t > 0)*(t < 1); rib = np.exp(-(v/.012)**2); side = np.abs((t*9-np.abs(v)/W*2.2) % 1-.5); over(D, (.56+.16*np.sign(v)*ss(0, .02, np.abs(v))+.22*rib+.10*ss(.35, .5, side))*tone, .55+.35*ss(0, W, np.abs(v)), rib*.5+.5, A)
T = []
D = blank(); blossom(D, 0, 0, .95, .3); T.append(D)
D = blank(); blossom(D, .0, -.02, .92, 1.0, 6); T.append(D)
def heather(n, spread, r0):                                   # upright sprigs, tiny blossoms up each stem
    D = blank(); S_ = []
    for i in range(n):
        q = (i/(n-1)-.5)*2*spread+rng.normal()*.08; h = rng.uniform(1.25, 1.88)*(1-.18*abs(q)); S_.append((q, h)); t = np.clip((y+1)/h, 0, 1); over(D, .40+.3*t, .35, 0, ss(.013, .006, np.abs(x-.10*q-q*.62*t**1.4*h*.6))*((y+1) < h))
    for q, h in S_:
        for k in range(17): t = .30+.70*k/16; cx = .10*q+q*.62*t**1.4*h*.6+rng.normal()*.050*(1.15-t); cy = -1+h*t; r = r0*(1.25-.65*t)*rng.uniform(.7, 1.2); blossom(D, np.clip(cx, -.9, .9), min(cy, .9), r, rng.random()*6, 4 if rng.random() < .5 else 5, (.45+.62*t)*rng.uniform(.8, 1.15))
    return D
T.append(heather(6, .85, .088)); T.append(heather(9, 1.0, .070))
D = blank(); leaf(D, -.95, 0, 0, 1.9, .46); T.append(D); D = blank(); leaf(D, -.95, 0, 0, 1.9, .24); T.append(D)
D = blank()                                                  # twig with many leaves
over(D, .35, .1, 0, ss(.016, .006, np.abs(y-.12*np.sin(x*2)))*(x > -.98)*(x < .8))
for i in range(13): t = -.8+i*.135; s = 1 if i % 2 else -1; leaf(D, t, .12*np.sin(t*2), s*(.95-.25*i/13)+rng.normal()*.1, .62-.018*i, .15, rng.uniform(.75, 1.1))
leaf(D, .72, .12*np.sin(1.5), .05, .27, .10); T.append(D)
D = blank()                                                  # tuft of fine grass, for the far field
for _ in range(46): b = rng.uniform(-.55, .55); q = rng.uniform(-.5, .5)+b*.5; h = rng.uniform(.9, 1.9); t = np.clip((y+1)/h, 0, 1); v = x-b-q*t**2; w = .020*(1-t)**.7+.003; over(D, .45+.5*t, .5+.4*t, 1, ss(0, .006, w-np.abs(v))*((y+1) < h))
T.append(D); out = np.zeros((2*S, 4*S, 4), np.uint8)
for i, D in enumerate(T):
    A = D[..., 3:]; im = D[..., :3].copy(); im8 = Image.fromarray((np.clip(np.concatenate([im*A, A], 2), 0, 1)*255).astype(np.uint8)); bl = np.asarray(im8.filter(ImageFilter.GaussianBlur(14))).astype(float)/255; fill = bl[..., :3]/np.maximum(bl[..., 3:], .02); im = np.where(A > .02, im, np.where(bl[..., 3:] > .01, fill, .5)); full = np.concatenate([im, A], 2).reshape(S, K, S, K, 4).mean((1, 3)); out[(i//4)*S:(i//4+1)*S, (i % 4)*S:(i % 4+1)*S] = (np.clip(full, 0, 1)*255).astype(np.uint8)
Image.fromarray(out).save('../textures/flora.webp', lossless=True, quality=100, method=6, exact=True); W = Image.new('RGB', (4*S, 2*S), (60, 40, 60)); W.paste(Image.fromarray(out[..., :3]), (0, 0), Image.fromarray(out[..., 3])); W.save('../reference/_flora.png')
