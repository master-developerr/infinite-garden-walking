"""The Earth in the word growth: the true coastlines (tools/land-110m.json, Natural Earth, public domain), land coloured by climate, rain and height, sea by depth, clouds that turn round low pressure as they do.
python tools/earth.py -> textures/earth-<fingerprint>.webp (colour; alpha = 1 - cloud). js/desert.js gets the new name."""
import glob, hashlib, io, json, os, re
import numpy as np
from PIL import Image, ImageDraw
F = np.float32; W, H = 2048, 1024; SS = 2
def st(a, b, v): t = np.clip((v-a)/(b-a), 0, 1); return t*t*(3-2*t)
lon = (np.arange(W)+.5)/W*360-180; lat = 90-(np.arange(H)+.5)/H*180; LO, LA = np.meshgrid(lon, lat); la, lo = np.radians(LA), np.radians(LO); P = np.stack([np.cos(la)*np.cos(lo), np.sin(la), np.cos(la)*np.sin(lo)], -1).astype(F)
rng = np.random.default_rng(11); PERM = rng.permutation(256); G = rng.normal(size=(256, 3)).astype(F); G /= np.linalg.norm(G, axis=1, keepdims=True)
def noise(p):
    i = np.floor(p).astype(int); f = p-i; u = f*f*f*(f*(f*6-15)+10); h = lambda a, b, c: PERM[(PERM[(PERM[a & 255]+b) & 255]+c) & 255]; o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): g = G[h(i[..., 0]+a, i[..., 1]+b, i[..., 2]+c)]; w = (u[..., 0] if a else 1-u[..., 0])*(u[..., 1] if b else 1-u[..., 1])*(u[..., 2] if c else 1-u[..., 2]); o = o+w*((f-np.array([a, b, c], F))*g).sum(-1)
    return (o*1.55).astype(F)
def fbm(p, n=6, k=2.03, g=.52):
    s, a, t = 0, 1., 0
    for i in range(n): s = s+a*noise(p+7.3*i); t += a; a *= g; p = p*k
    return s/t*1.6
def blur(a, r):
    for _ in range(3):
        for ax in (0, 1): q = [(0, 0), (0, 0)]; q[ax] = (r+1, r); c = np.cumsum(np.pad(a.astype(np.float64), q, mode='wrap' if ax else 'edge'), ax); m = a.shape[ax]; a = (np.take(c, np.arange(2*r+1, 2*r+1+m), ax)-np.take(c, np.arange(m), ax))/(2*r+1)
    return a.astype(F)
# ------------------------------------------------------------------ land: the arcs of the map, unpacked
D = json.load(open('tools/land-110m.json')); (sx, sy), (tx, ty) = D['transform']['scale'], D['transform']['translate']; ARC = []
for a in D['arcs']: q = np.cumsum(np.array(a, float), 0); ARC.append(q*[sx, sy]+[tx, ty])
def ring(r): return np.concatenate([(ARC[i] if i >= 0 else ARC[~i][::-1])[(0 if k == 0 else 1):] for k, i in enumerate(r)])
im = Image.new('L', (W*SS*2, H*SS*2), 0); d = ImageDraw.Draw(im); obj = D['objects']['land']; geo = obj['geometries'] if 'geometries' in obj else [obj]
for g in geo:
    for poly in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]):
        for k, r in enumerate(poly): p = ring(r); jump = np.round(np.diff(p[:, 0], prepend=p[0, 0])/360); p[:, 0] -= np.cumsum(jump)*360; p = np.concatenate([p, [[p[-1, 0], -90], [p[0, 0], -90]]]) if abs(p[-1, 0]-p[0, 0]) > 300 else p; [d.polygon([((x+q+180)/360*W*SS*2, (90-y)/180*H*SS*2) for x, y in p], fill=0 if k else 255) for q in (-360, 0, 360)]
m0 = np.asarray(im.resize((W, H), Image.BOX)).astype(F)/255; ragged = fbm(P*60, 4)                                                    # the coast is finer than the map: noise frays it a little
wide = blur(m0, 2); land = st(.42, .58, wide+ragged*.10); shelf = blur(m0, 9)
n1, n2, n3 = fbm(P*3.2), fbm(P*9+3, 6), fbm(P*30+9, 5)
# ------------------------------------------------------------------ climate: how dry, how cold, how high
def bump(x, y, rx, ry, turn=0): a = np.radians(turn); u = (LO-x)*np.cos(np.radians(y)); v = LA-y; u, v = u*np.cos(a)+v*np.sin(a), -u*np.sin(a)+v*np.cos(a); return np.exp(-(u/rx)**2-(v/ry)**2)
dry = sum(k*bump(*b) for k, b in [(1.5, (3, 23, 22, 8.5)), (1.4, (25, 23, 14, 8)), (1.5, (47, 24, 12, 9)), (1.1, (57, 31, 9, 6)), (.8, (71, 27, 6, 6)), (.9, (62, 43, 13, 6)), (1.2, (84, 39, 12, 4.5)), (1.1, (104, 42, 13, 4.5)), (1.3, (131, -25, 14, 7.5)), (.8, (122, -29, 8, 6)), (1.0, (19, -24, 6, 7)), (.55, (23, -22, 9, 5)), (.9, (47, 7, 5, 6)), (1.1, (-113, 33, 7, 7)), (.7, (-106, 27, 5, 6)), (.6, (-108, 40, 7, 5)), (1.2, (-70, -23, 2.6, 10)), (.8, (-68, -44, 4, 9)), (.45, (-40, -9, 5, 5)), (.35, (77, 18, 5, 6))])
high = sum(k*bump(*b) for k, b in [(1, (88, 33, 13, 4)), (.9, (79, 34, 7, 3, -30)), (.7, (76, 41, 9, 3)), (.5, (98, 48, 12, 4)), (.9, (-70, -19, 2.6, 14)), (.8, (-73, -40, 1.8, 14)), (.7, (-77, 0, 2, 10)), (.7, (-116, 48, 4, 14, 25)), (.6, (-107, 39, 4, 8)), (.6, (10, 46.5, 5, 1.4)), (.5, (44, 42.5, 6, 1.3, -20)), (.45, (52, 32, 8, 2.2, -42)), (.45, (38, 9, 4, 5)), (.3, (36, 0, 3, 7)), (.3, (138, 37, 2, 4)), (.35, (14, 63, 3, 7, -25)), (.3, (60, 60, 1.6, 9)), (.7, (-42, 72, 12, 9))])
high = np.clip(high+n2*.25*np.clip(high*2, 0, 1), 0, 1.4); wet = np.clip(bump(-62, -4, 13, 8)+bump(22, 0, 13, 6)+bump(112, 1, 22, 8)+bump(97, 20, 5, 9)*.7+bump(-50, -13, 9, 9)*.5+bump(-85, 13, 7, 6)*.7, 0, 1.2)
dry = np.clip(dry+n1*.28+n2*.18, 0, 1.4); cold = st(52, 68, np.abs(LA)+n1*5+high*14); ice = np.maximum(st(66, 74, np.abs(LA)+n2*4+high*10)*(LA > 0)*.75, st(62, 66, -LA)); ice = np.maximum(ice, bump(-42, 72, 11, 11)*1.6); ice = np.clip(np.maximum(ice, st(.62, 1.05, high+n3*.22)*st(18, 32, np.abs(LA)+n2*6)), 0, 1)
c = lambda *v: np.array(v, F)/255; mx = lambda a, b, t: a+(b-a)*t[..., None]
grass = mx(c(78, 88, 44), c(98, 98, 56), st(-.4, .5, n2)); g = mx(grass, c(42, 62, 28), st(30, 55, np.abs(LA)+n1*6)*.8); g = mx(g, c(26, 50, 20), np.clip(wet*1.2, 0, 1)*st(-.7, .1, n3+.3)); g = mx(g, c(140, 124, 82), st(.16, .50, dry)); sand = mx(c(196, 164, 116), c(218, 190, 142), st(-.4, .5, n2)); sand = mx(sand, c(168, 112, 72), np.clip(bump(131, -25, 15, 9)+bump(20, -24, 7, 7)*.5+bump(9, 25, 7, 4)*.35, 0, 1)*.75); g = mx(g, sand, st(.42, .85, dry)); g = mx(g, c(96, 90, 70), cold*.6); g = mx(g, c(118, 98, 76), np.clip(high*.8, 0, .7)*(1-st(.7, 1, wet))); g = g*(1+.16*n3+.10*n2)[..., None]; g = mx(g, c(238, 243, 248), ice)
deep = mx(c(7, 22, 54), c(12, 38, 78), st(-.6, .7, n1+shelf*.6)); sea = mx(deep, c(20, 74, 108), st(.10, .46, shelf)*.75); sea = mx(sea, c(52, 134, 146), st(.30, .50, shelf)*st(32, 12, np.abs(LA))*.55); pack = st(77, 83, LA+n2*5); sea = mx(sea, c(226, 234, 242), pack)
col = mx(sea, g, land)
# ------------------------------------------------------------------ clouds: carried round lows, drawn out by the wind of each belt
Q = P.copy(); turnby = np.zeros(LA.shape, F); LOWS = [(-28, 52, 11, 1), (20, 58, 9, 1), (-160, 48, 12, 1), (172, 44, 9, 1), (-48, 42, 7, 1), (100, 62, 9, 1), (62, 14, 4.2, 1), (88, 17, 4, 1), (135, 20, 4.5, 1), (-60, 22, 4, 1), (28, -50, 11, -1), (72, -47, 12, -1), (118, -52, 11, -1), (-20, -48, 12, -1), (-95, -52, 12, -1), (160, -46, 10, -1), (62, -18, 4.5, -1)]; arms = np.zeros(LA.shape, F)
for x, y, r, s in LOWS:
    a, b = np.radians(x), np.radians(y); e = np.array([np.cos(b)*np.cos(a), np.sin(b), np.cos(b)*np.sin(a)], F); ang = np.degrees(np.arccos(np.clip(P@e, -1, 1))); w = np.exp(-(ang/r)**1.6)*3.4*s; cw, sw = np.cos(w)[..., None], np.sin(w)[..., None]; Q = Q*cw+np.cross(np.broadcast_to(e, Q.shape), Q)*sw+e*(Q@e)[..., None]*(1-cw)
    east = np.array([-np.sin(a), 0, np.cos(a)]); north = np.cross(east, e)*-1; th = np.arctan2(P@north, P@east); arms = np.maximum(arms, np.exp(-(ang/(r*1.05))**2)*st(.15, .95, np.cos(th*1.0+s*(np.log(ang+.6)*2.6)+x))*st(.25, 1.0, ang+.25*r*0+.4))
stretch = Q*np.array([1, 2.2, 1], F); w1 = np.stack([fbm(Q*2.6+20, 4), fbm(Q*2.6+40, 4), fbm(Q*2.6+60, 4)], -1); f1 = fbm(stretch*2.4+w1*.55, 8, g=.56); f2 = fbm(Q*9+w1*.9+5, 6, g=.60); belt = .34*np.exp(-((LA-6-3*n1)/7)**2)+.26*np.exp(-((LA-50)/13)**2)+.36*np.exp(-((LA+53)/13)**2)-.34*np.exp(-((LA-24)/9)**2)-.22*np.exp(-((LA+22)/8)**2)
v = f1*.80+f2*.34+belt+arms*.62-.16*np.clip(dry, 0, 1)*land; cloud = np.clip(st(.18, .92, v), 0, 1)**1.15; puffs = st(.30, .75, fbm(P*46+w1*2, 4, g=.6))*st(-.1, .25, f1+belt)*.42*(1-cloud); cloud = np.clip(cloud*(.80+.32*f2)+puffs, 0, 1); cloud = np.maximum(cloud, st(76, 90, LA)*.25)
a = np.clip(1-cloud*.96, .02, 1); out = np.dstack([np.clip(col, 0, 1), a]); b = io.BytesIO(); Image.fromarray((out*255+.5).astype(np.uint8), 'RGBA').save(b, 'WEBP', quality=84, alpha_quality=86, method=5, exact=True); b = b.getvalue(); f = f'earth-{hashlib.sha1(b).hexdigest()[:8]}.webp'
for old in glob.glob('textures/earth-????????.webp'): os.remove(old)
open('textures/'+f, 'wb').write(b); [open(p, 'w', encoding='utf8', newline='\n').write(t) for p, t in [(p, re.sub(r'earth-[0-9a-f]{8}\.webp', f, open(p, encoding='utf8').read())) for p in ('js/desert.js', 'index.html')]]; print(f, len(b)//1024, 'KB', 'land', land.mean().round(2), 'cloud', cloud.mean().round(2))
view = np.clip(col*a[..., None]+(1-a[..., None]), 0, 1); Image.fromarray((view*255).astype(np.uint8)).resize((1400, 700), Image.LANCZOS).save('reference/_a.png')
