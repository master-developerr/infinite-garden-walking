"""Paints the sheet made by skin.py. Side photograph -> evened out -> onto every dot it sees; elsewhere cloth grown from pieces of the same photograph, seams, hems, dust and shade in the folds.
python tools/paint.py -> reference/lab/skin.png (and reference/lab/cloth.png, the grown cloth)"""
import os, sys, time; os.environ['OPENBLAS_NUM_THREADS'] = '4'
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); import man as M; from sdf import F
t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True); CLOTH, SHELL, DARK, GOLD, GREY, RED, METAL, PANEL = range(8); NAMES = [p[0] for p in M.PARTS]; pi = NAMES.index; KIND = np.array([p[5] for p in M.PARTS]+[0])
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def blur(a, r, n=3):                                            # three passes of a box, quick for any size
    a = a.astype(np.float64)
    for ax in (0, 1):
        for _ in range(n):
            p = [(0, 0)]*a.ndim; p[ax] = (r+1, r); c = np.cumsum(np.pad(a, p, mode='edge'), ax); n_ = a.shape[ax]; a = (np.take(c, np.arange(2*r+1, 2*r+1+n_), ax)-np.take(c, np.arange(n_), ax))/(2*r+1)
    return a.astype(F)
def near(im, x, y):                                              # between the dots of a picture
    h, w = im.shape[:2]; x = np.clip(x, 0, w-1.001); y = np.clip(y, 0, h-1.001); i, j = x.astype(int), y.astype(int); u, v = (x-i)[..., None], (y-j)[..., None]; return im[j, i]*(1-u)*(1-v)+im[j, i+1]*u*(1-v)+im[j+1, i]*(1-u)*v+im[j+1, i+1]*u*v
# ---------------------------------------------------------------- the photograph, its light evened out
ph = np.asarray(Image.open('tools/side.webp').convert('RGBA')).astype(F)/255; al = ph[..., 3]; raw = ph[..., :3]; raw = np.where(al[..., None] > .02, raw, 0); inside = (al > .98).astype(F); H, W = al.shape; lin = raw**2.2; L = lin@np.array([.3, .59, .11], F)
special = np.zeros((H, W), F); special[655:795, 395:622] = 1; special[720:1020, 838:1030] = 1; special[1015:1125, 832:930] = 1; special[1470:1575, 545:755] = 0                  # sign, box, connector keep their own colours
soft = inside*(1-special); w = soft*st(L, .012, .05)+1e-4; low = blur(L*w, 60)/blur(w, 60)
for _ in range(3): c_ = np.minimum(L, low*1.12); low = blur(c_*w, 46)/blur(w, 46)                  # the light of the shaded side; patches of sun do not count
r = L/np.maximum(low, .02); r = np.where(r > 1.06, 1.06+.17*(1-np.exp(-(r-1.06)/.55)), np.where(r < .74, .74-.34*(1-np.exp(-(.74-r)/.30)), r)); base = .70; mean = (lin*w[..., None]).sum((0, 1))/(L*w).sum(); chroma = lin/np.maximum(L, .004)[..., None]/mean; chroma = 1+(np.clip(chroma, .7, 1.35)-1)*.22
even = base*r[..., None]*chroma*np.array([1.02, .985, .925], F); own = np.clip(lin*2.1, 0, .9); photo = even*(1-special[..., None])+own*special[..., None]; metal = lin/np.maximum(low, .05)[..., None]*.42
# ---------------------------------------------------------------- cloth grown from quiet pieces of it
def grow(size=1024, b=150, lap=54, seed=7):
    rng = np.random.default_rng(seed); areas = [(52, 640, 215, 540), (52, 300, 170, 210), (330, 1430, 165, 330), (330, 1700, 150, 300), (500, 930, 160, 190), (350, 1010, 165, 210), (430, 1200, 160, 180), (330, 560, 210, 160)]
    src = photo.copy(); g = blur(src.mean(-1), 24); src *= (base/np.maximum(g, .2))[..., None]**.6; src = np.clip(src, base*.45, base*1.2); out = np.zeros((size, size, 3), F); step = b-lap; n = size//step; step = size/n; ar = np.array([max(0, a[2]-b+1)*max(0, a[3]-b+1)+1 for a in areas], float); ar **= .6; ar /= ar.sum()
    def pick(): x, y, w_, h_ = areas[rng.choice(len(areas), p=ar)]; x += rng.integers(0, max(1, w_-b+1)); y += rng.integers(0, max(1, h_-b+1)); p = src[y:y+b, x:x+b]; p = p[:, ::-1] if rng.random() < .5 else p; return p[::-1] if rng.random() < .3 else p
    full = np.zeros((size, size), bool)
    for j in range(n):
        for i in range(n):
            Y, X = (np.arange(b)+round(j*step)) % size, (np.arange(b)+round(i*step)) % size; ix = np.ix_(Y, X); old, m = out[ix], full[ix]; cand = []; tries = 0
            while len(cand) < 40 and tries < 400:
                p = pick(); tries += 1
                if p.shape[:2] != (b, b) or p.min() < .30 or p[..., 2].max() > .86: continue
                e = (((p-old)**2).sum(-1)*m).sum()
                cand.append((e, p))
            cand.sort(key=lambda k: k[0] if m.any() else k[1].std()); p = cand[rng.integers(0, 5) if m.any() else 0][1]; E = ((p-old)**2).sum(-1); a = np.ones((b, b), F)
            def seam(E_):                                      # the least visible cut through the overlap
                D_ = E_.copy()
                for y in range(1, len(D_)): q = np.pad(D_[y-1], 1, constant_values=9e9); D_[y] += np.minimum(np.minimum(q[:-2], q[1:-1]), q[2:])
                k = np.zeros(len(D_), int); k[-1] = D_[-1].argmin()
                for y in range(len(D_)-2, -1, -1): c0 = max(0, k[y+1]-1); k[y] = c0+D_[y, c0:k[y+1]+2].argmin()
                return k
            col = np.arange(b)
            if m[b//2, :lap//2].all(): a *= st(col[None]-seam(E[:, :lap])[:, None], -5, 5)
            if m[b//2, -lap//2:].all(): a *= st((b-1-col)[None]-seam(E[:, ::-1][:, :lap])[:, None], -5, 5)
            if m[:lap//2, b//2].all(): a *= st(col[None]-seam(E.T[:, :lap])[:, None], -5, 5).T
            if m[-lap//2:, b//2].all(): a *= st((b-1-col)[None]-seam(E.T[:, ::-1][:, :lap])[:, None], -5, 5).T
            a = np.where(m & (old.sum(-1) > .3), a, 1)[..., None]; out[ix] = old*(1-a)+p*a; full[ix] = True
    big = np.pad(out, ((128, 128), (128, 128), (0, 0)), mode='wrap'); return out*(base/blur(big.mean(-1), 40)[128:-128, 128:-128, None])**.7
fab = grow(); fab = np.where((fab.min(-1) < .22)[..., None], base, fab); say('cloth grown'); Image.fromarray((np.clip(fab, 0, 1)**(1/2.2)*255).astype(np.uint8)).save('reference/lab/cloth.png'); FAB = np.pad(fab, ((0, 1), (0, 1), (0, 0)), mode='wrap')
def tile(u, v, s=1400): return near(FAB, (u*s) % 1024, (v*s) % 1024)
if '-c' in sys.argv: sys.exit()
# ---------------------------------------------------------------- what the camera at his right saw
d = np.load('reference/lab/sheet.npz'); who = d['who']; on = who >= 0; P, N, A = d['pos'][on], d['nor'][on], who[on]; K = KIND[A]; x, y = 560-P[:, 2]*1400, (1.98-P[:, 1])*1400; say(len(P), 'dots')
g = 2; gw, gh = 1100//g, 2900//g; ix = np.clip((x/g).round().astype(int), 0, gw-1); iy = np.clip((y/g).round().astype(int), 0, gh-1); z = np.full(gw*gh, -9., F); flat = iy*gw+ix; np.maximum.at(z, flat, P[:, 0]); z = z.reshape(gh, gw); zz = z.copy()
for sy in (-1, 0, 1):
    for sx in (-1, 0, 1): zz = np.maximum(zz, np.roll(z, (sy, sx), (0, 1)))
top = P[:, 0] > zz[iy, ix]-.010-.02*np.sqrt(np.clip(1/np.maximum(N[:, 0], .1)**2-1, 0, 9)); wmap = np.full(gw*gh, -1); wmap[flat[top]] = A[top]; wmap = wmap.reshape(gh, gw)       # edges between parts are not trusted: the photograph bleeds there
edge = np.zeros((gh, gw), F); e = (wmap[1:] != wmap[:-1]); edge[1:] += e; edge[:-1] += e; e = (wmap[:, 1:] != wmap[:, :-1]); edge[:, 1:] += e; edge[:, :-1] += e; jump = np.abs(np.diff(z, axis=0)) > .03; edge[1:] += jump; jump = np.abs(np.diff(z, axis=1)) > .03; edge[:, 1:] += jump; edge = blur((edge > 0).astype(F), 3, 2)
solid = blur(inside, 6, 2); isolid = np.clip((solid-.93)/.07, 0, 1); py, px = np.clip(y, 0, H-1).astype(int), np.clip(x, 0, W-1).astype(int); ok = (x > 4) & (x < W-5) & (y > 4) & (y < H-25)
see = top*ok*st(N[:, 0], .16, .42)*isolid[py, px]*(1-st(edge[iy, ix], .04, .22)); say('seen by the photograph', f'{(see > .5).mean():.0%}')
# ---------------------------------------------------------------- cloth from all three sides, so no border shows
def cloth(P, N):
    w = np.abs(N)**5; w /= w.sum(1, keepdims=True); f = np.where((N[:, 0] > 0), 1, -1); return tile(P[:, 2]*-1+.11, -P[:, 1])*w[:, :1]+tile(P[:, 0]+.37, P[:, 2]+.2)*w[:, 1:2]+tile(P[:, 0]+.05, -P[:, 1]+.31)*w[:, 2:]
grown = cloth(P, N); noise = lambda f, s=0: M.wob(P, f, s)
def line(v, width=.0011, stitch=None, gap=.0042):                  # a seam: a dark cut, a soft swelling, a row of stitches beside it
    k = 1-.42*np.exp(-(v/width)**2)-.10*np.exp(-(v/(width*5))**2)
    if stitch is not None:
        for s in (-1, 1): k -= .20*np.exp(-((v-s*gap)/.00075)**2)*(np.sin(stitch*6.283/.0042) > -.25)
    return k
X, Y, Z = P.T; tone = np.ones(len(P), F); slv = A == pi('sleeve'); c = (A == pi('cloth')) | slv; arm = M.arm(P)-M.torso(P) < 0; body = c & ~slv & ~(arm & (Y > .86)); u, L_ = M.seg(P, M.J['Shoulder'], M.J['Elbow']); v, M_ = M.seg(P, M.J['Elbow'], M.J['Wrist'])
def put(m, val):
    global tone; tone = np.where(m, tone*val, tone)
front = N[:, 2] < 0
put(body & (Y > .80) & front, line(X-.028, stitch=Y)); put(body & (Y > .80) & front & (X < .028), 1.03)                                          # the covered zip
put(body & (Y > .8), line(Y-1.022+.01*np.sin(X*9), stitch=X)); put(body & (Y > 1.36) & front, line(Y-1.445+.25*(X-.1)*0-.02*np.cos(X*14), stitch=X)); put(body & (Y < 1.0) & (Y > .6), line(np.where(front, 1, -1)*0+X-.150-.02*(1-Y), stitch=Y)*0+line((X-.155)*1.0, stitch=Y))
put(body & (Y < .60), line(Y-.455, stitch=X+Z)); put(body & (Y < .60), line(Y-.315, stitch=X+Z)); put(body & (Y < .2), line(Y-.193, stitch=X+Z)); ins = c & ~body
put(ins & (see < .5) & (u < 1) , line(u*L_-.226, stitch=X+Z)); put(ins & (v > 0), line(v*M_-.178, stitch=X+Z*2)); put(ins & (see < .5), line(Z-np.interp(Y, [.9, 1.17, 1.48], [-.05, .07, .05]), stitch=Y))
k = A == pi('pack'); zs = Z-.268; put(k & (np.abs(N[:, 1]) < .9), np.maximum(line(np.abs(zs)-.0905), .55)*0+1); put(k & (N[:, 2] > .3), line(X-.206, stitch=Y)); put(k & (N[:, 2] > .3) & (Y < 1.5), line(Y-1.02, stitch=X)); put(k & (N[:, 2] > .3) & (Y < 1.5), line(Y-1.33, stitch=X)); put(k & (N[:, 1] > .5), line(Z-.24, stitch=X))
k = A == pi('strap'); put(k, .97+.05*np.sin((X+Y+Z)*6.283/.0024)); k = A == pi('hose'); 
# hard and coloured parts
col = grown*tone[:, None]; n1, n2 = noise(9)[:, None], noise(38, 2)[:, None]; fine = tile(P[:, 0]+P[:, 2], P[:, 1]+P[:, 2]*.5)/base; one = lambda *v: np.array(v, F)[None]
def solid_(m, c_, rough=.25, dirt=.05): col[m] = (one(*c_)*(1-rough+rough*fine)*(1+dirt*n1+dirt*.6*n2))[m]
hel = A == pi('shell'); q = tile(P[:, 0]*.6+.3, P[:, 1]*.6+P[:, 2]*.6)/base; col[hel] = (one(.80, .795, .775)*(.86+.14*q)*(1+.012*n1))[hel]; mth = M.mouth(P)
put(hel, 1); kk = np.ones(len(P), F); kk *= 1-.30*np.exp(-((mth-.040)/.0011)**2); kk *= np.where(np.abs(X) < .075, 1-.30*np.exp(-((np.abs(X)-.062)/.0011)**2), 1)*1; kk *= 1-.28*np.exp(-(((P-M.NC)@M.NA-.062)/.0011)**2); col[hel] *= kk[hel, None]
for n, c_ in (('pods', (.80, .795, .775)), ('packd', (.62, .61, .59)), ('chest', (.74, .73, .70))): solid_(A == pi(n), c_, .18, .03)
solid_(K == DARK, (.020, .021, .024), .3, .2); solid_(K == RED, (.150, .012, .016), .35, .10); solid_(K == METAL, (.40, .41, .43), .12, .08); solid_(K == GREY, (.205, .210, .218), .30, .06); solid_(A == pi('sole'), (.15, .153, .158), .2, .1); solid_(A == pi('band'), (.215, .016, .022), .45, .08); solid_(K == GOLD, (.5, .3, .1), 0, 0)
# glove: white cloth on the back, grey rubber inside and on the fingertips
gl = A == pi('glove'); h = M.hand(P); back = st(N@M.HZ, -.15, .10); tip = st((h-np.array([0, M.KN, .004], F))@M.curl(M.FA), .052, .060); tip = np.maximum(tip, st(h[:, 1], .088, .096)*(M.thumb(h) < M.fingers(h))*(h[:, 0] > .055)); g_ = np.where(back[:, None]*(1-tip[:, None]) > .5, grown, one(.20, .205, .213)*(.75+.25*fine)); g_ *= line(h[:, 1]-.030, stitch=h[:, 0])[:, None]; g_ *= (1-.35*np.exp(-((h[:, 1]-M.KN+.004)/.0022)**2)*back)[:, None]; col[gl] = g_[gl]
# front of the chest box: markings
b = (A == pi('chest')) & (N[:, 2] < -.6); 
for x0, y0, w_, h_ in ((.05, 1.412, .030, .0022), (-.052, 1.422, .030, .0022), (.05, 1.352, .036, .0014)): m = b & (np.abs(X-x0) < w_) & (np.abs(Y-y0) < h_) & (np.sin(X*6.283/.0075) > -.35); col[m] *= .22
cd = (A == pi('chestd')) & (N[:, 2] < -.5); m = cd & (np.abs((Y-1.372) % .0095-.0047) < .0010) & (np.abs(X+.052) < .022); col[m] = one(.85, .32, .16); m = cd & (np.abs(X-.05) < .026) & (np.abs(Y-1.386-.007*np.sin(X*190)) < .0012); col[m] = one(.95, .55, .28)
# ---------------------------------------------------------------- shade in the folds where the photograph does not bring its own; dust from the ground
SOL = [f for n, f, *_ in M.PARTS if n in ('cloth', 'pack', 'shell', 'chest', 'glove', 'hose', 'ports', 'boot', 'ringm', 'visor', 'sole', 'band', 'pocket')]
def shade(i):
    p, n, own = P[i], N[i], slv[i]; o = np.zeros(len(p), F)
    for h_, k_ in ((.006, .55), (.016, .55), (.040, .50), (.095, .40)): q = p+n*h_; dd = np.minimum.reduce([np.clip(f(q), -.05, h_) for f in SOL]); dd[own] = np.minimum(dd[own], M.sleeve(q[own])) if own.any() else 0; o += k_*np.clip((h_-dd)/h_, 0, 1.3)
    return np.clip(1.06-.50*o, .10, 1)
near4 = np.arange(0, len(P)); parts = np.array_split(near4, max(1, len(P)//60000))
import hashlib; tag = hashlib.sha1(P[::997].tobytes()+b'2').hexdigest()[:12]; keep = 'reference/lab/shade.npz'
if os.path.exists(keep) and str(np.load(keep)['tag']) == tag: ao = np.load(keep)['ao']
else:
    with ThreadPoolExecutor(8) as ex: ao = np.concatenate(list(ex.map(shade, parts)))
    np.savez(keep, ao=ao, tag=tag)
say('shade'); q = near(photo, x, y); mt = near(metal, x, y); k = A == pi('ringm'); q[k] = np.clip(.16+.30*np.exp(-((mt[k]-.42)/.5)**2)*(.6+.8*np.clip(mt[k], 0, 1)), .05, .5); k = A == pi('cuff'); q[k] = np.clip(mt[k], .03, .8)
use = see*np.isin(A, [pi(n) for n in ('cloth', 'sleeve', 'pocket', 'strap', 'shell', 'pods', 'ringm', 'pack', 'packd', 'chest', 'ports', 'portr', 'hose', 'glove', 'cuff')]); sg = st(x, 380, 392)*(1-st(x, 625, 637))*st(y, 640, 652)*(1-st(y, 798, 810)); use *= 1-sg*(A == pi('cloth')); use = use*np.where(A == pi('ringm'), .45, 1)
dust = st(Y, .42, .02)*(.35+.25*n1[:, 0]); col = col*(1-dust[:, None]*.55)+col*one(.92, .74, .53)*dust[:, None]*.62; aoc = ao[:, None]**np.array([.92, .98, 1.06], F)
col = col*aoc*(1-use[:, None])+q*(.75+.25*np.minimum(ao*1.3, 1))[:, None]*use[:, None]
# ---------------------------------------------------------------- out, with the colours carried past every border
SZ = who.shape[0]; im = np.zeros((SZ, SZ, 3), F); im[on] = np.clip(col, 0, 1)**(1/2.2); wgt = on.astype(F)
fill, wg = im*wgt[..., None], wgt.copy(); res = im.copy(); have = on.copy()
for r in (1, 2, 4, 8, 24, 80): a_, b_ = blur(fill, r, 1), blur(wg, r, 1); m = ~have & (b_ > 1e-3); res[m] = a_[m]/b_[m][:, None]; have |= m
res[~have] = .75; Image.fromarray((np.clip(res, 0, 1)*255+.5).astype(np.uint8)).save('reference/lab/skin.png'); say('done')
