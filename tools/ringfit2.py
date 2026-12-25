"""Free fit: ring radius from view direction by a 3x3 map (direction -> disc plane). Physical start, then Gauss-Newton."""
import numpy as np
from PIL import Image
f=2074.; hy=800.
o=np.array([(0,25),(90,28),(180,50),(300,88),(400,125),(500,175),(600,235),(736,330)],float); i=np.array([(0,216),(45,200),(90,195),(170,205),(250,232),(330,268),(400,308),(520,392),(630,470),(0,318),(40,372),(90,425)],float)
ray=lambda x,y: np.stack([(x-368)/f,(hy-y)/f,np.ones_like(x)],-1)
def R(m,r): 
    M=np.append(m,1).reshape(3,3); q=r@M.T; return np.hypot(q[...,0],q[...,1])/q[...,2]
import sys; RO=float(sys.argv[1])
def res(m,l): return np.concatenate([R(m,ray(o[:,0],o[:,1]))-RO,R(m,ray(i[:,0],i[:,1]))-1, l*(m-m0)])
best=None; rng=np.random.default_rng(1)
for s in range(80):
    m0=np.array([rng.uniform(3,14),rng.uniform(-8,8),rng.uniform(-1,1),rng.uniform(-8,8),rng.uniform(3,14),rng.uniform(-4,0),rng.uniform(-3,3),rng.uniform(-3,3)]); m=m0.copy(); mu=1.; l=.002
    r=res(m,l); c=r@r
    for k in range(60):
        J=np.stack([(res(m+1e-5*np.eye(8)[q],l)-r)/1e-5 for q in range(8)],1); d=np.linalg.solve(J.T@J+mu*np.eye(8)*.01,-J.T@r); n=res(m+d,l); e=n@n
        if e<c: m,r,c,mu=m+d,n,e,mu*.4
        else: mu*=3
    w=np.concatenate([ray(o[:,0],o[:,1]),ray(i[:,0],i[:,1])])@np.append(m,1).reshape(3,3)[2]
    if (w<=.02).any() or not np.isfinite(c): continue
    if best is None or c<best[0]: best=(c,m); 
c,m=best; print('cost',c); print('outer',R(m,ray(o[:,0],o[:,1])).round(3),'inner',R(m,ray(i[:,0],i[:,1])).round(3)); print('M',np.append(m,1).round(5).tolist())
W=2325; X,Y=np.meshgrid(np.arange(0,W,3)-(W-736)//2.,np.arange(0,1308,3.)); wz=ray(X,Y)@np.append(m,1).reshape(3,3)[2]; r=np.where(wz>0,R(m,ray(X,Y)),9); im=np.where((r>1)&(r<RO),.7+.3*np.sin(r*60),.35)
ref=np.asarray(Image.open('../reference/ref.webp').convert('L').resize((246,436)))/255.; out=np.stack([im]*3,-1); a=(W-736)//2//3; out[:436,a:a+246,0]=ref; out[:436,a:a+246,2]=ref
Image.fromarray(np.uint8(out*255)).save('../reference/_ring'+sys.argv[1]+'.png')
