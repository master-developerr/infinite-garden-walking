"""Measures sky and ring band colours in the reference -> ../textures/ring.png (1024x1: light over plain sky, sRGB-linear, scaled) and prints the sky ramp"""
import numpy as np
from PIL import Image
f=2074.; hy=800.; M=np.array([16.83311,13.23306,-1.59255,6.2254,22.39077,-3.47084,5.33565,6.67909,1.0]).reshape(3,3)
im=np.asarray(Image.open('../reference/ref.webp').convert('RGB')).astype(float)/255; lin=np.where(im<.04045,im/12.92,((im+.055)/1.055)**2.4)
Y,X=np.mgrid[0:1308,0:736].astype(float); r3=np.stack([(X-368)/f,(hy-Y)/f,np.ones_like(X)],-1)@M.T; R=np.hypot(r3[...,0],r3[...,1])/r3[...,2]; TH=np.arctan2(r3[...,1],r3[...,0])
out=(R>1.53)&(Y<430); ins=(R<.97)&(Y<470)
def ships(m):
    for x,y,s in ((484,295,18),(543,335,26),(409,332,16),(411,356,26),(248,440,18),(524,395,10),(556,393,10),(590,403,10),(543,447,10)): m&=np.hypot(X-x,Y-y)>s
    return m
ins=ships(ins); hx=lambda c:'%02x%02x%02x'%tuple(np.uint8(np.where(c<.0031308,c*12.92,1.055*c**(1/2.4)-.055)*255+.5))
for y in range(0,480,40):
    a=out&(abs(Y-y)<8); b=ins&(abs(Y-y)<8); print(y, hx(np.median(lin[a],0)) if a.sum()>50 else '-', hx(np.median(lin[b],0)) if b.sum()>50 else '-')
# base sky = plane-free ramp by row, joined from outside (top) and inside (bottom)
rows=np.arange(1308); ks,vs=[],[]
for y in range(0,470,10):
    m=((ins if y>215 else out)&(abs(Y-y)<6))
    if m.sum()>50: ks.append(y); vs.append(np.median(lin[m],0))
base=np.stack([np.interp(rows,ks,np.array(vs)[:,c]) for c in range(3)],1)[:,None]; diff=lin-base
sel=(Y<430)&(R>.9)&(R<1.6)&ships(np.ones_like(Y,bool)); u=np.linspace(.94,1.56,1024); prof=np.zeros((1024,3)); w=.0011
Rv,D=R[sel],diff[sel]; o=np.argsort(Rv); Rv,D=Rv[o],D[o]
for i,c in enumerate(u):
    a,b=np.searchsorted(Rv,(c-w,c+w)); prof[i]=np.median(D[a:b],0) if b-a>8 else prof[i-1]
prof=np.clip(prof,0,None); print('peak',prof.max(0),'mean',prof.mean(0)); Image.fromarray(np.uint8(np.clip(prof/.6,0,1)*255+.5)[None]).save('../textures/ring.png')
Image.fromarray(np.uint8(np.clip(prof/.6,0,1)**(1/2.2)*255)[None].repeat(80,0)).save('../reference/_band.png')
n=np.asarray(Image.open('../textures/noise.webp')); print('noise',n.shape,n.reshape(-1,n.shape[-1]).mean(0),n.reshape(-1,n.shape[-1]).std(0))
for nm,(x0,y0,x1,y1) in dict(crestL=(20,960,120,1000),grassR=(560,960,720,1000),front=(20,1240,300,1300),frontflow=(560,1060,700,1130),band=(20,960,180,985),suitback=(300,900,400,980),sleeve=(400,640,440,700),helmet=(335,490,370,520),packtop=(300,610,340,640),land1=(20,560,120,600),land2=(20,700,120,740),landR=(600,600,720,680),valley=(20,860,120,900)).items(): print(nm,hx(lin[y0:y1,x0:x1].reshape(-1,3).mean(0)),'p95',hx(np.percentile(lin[y0:y1,x0:x1].reshape(-1,3),95,0)),'p10',hx(np.percentile(lin[y0:y1,x0:x1].reshape(-1,3),10,0)))
