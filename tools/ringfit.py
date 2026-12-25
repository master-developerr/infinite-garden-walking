"""Solve for the ring as a real flat disc in space from its two edges in the reference picture"""
import numpy as np
f=2074.; hy=800.
o=np.array([(0,25),(90,28),(180,50),(300,88),(400,125),(500,175),(600,235),(736,330)],float); i=np.array([(0,216),(45,200),(90,195),(170,205),(250,232),(330,268),(400,308),(520,392),(630,470),(0,318),(40,372),(90,425)],float)
ray=lambda p: (lambda d:d/np.linalg.norm(d,axis=1,keepdims=True))(np.stack([p[:,0]-368,hy-p[:,1],-f*np.ones(len(p))],1)); ro,ri=ray(o),ray(i)
def rad(q,r):
    n=np.array([np.sin(q[0])*np.cos(q[1]),np.cos(q[0]),np.sin(q[0])*np.sin(q[1])]); C=np.array([q[2],q[3],-1.])*1.; t=(C@n)/(r@n); return np.linalg.norm(r*t[:,None]-C,axis=1), t
def cost(q):
    n=np.array([np.sin(q[0])*np.cos(q[1]),np.cos(q[0]),np.sin(q[0])*np.sin(q[1])]); g=abs(np.array([q[2],q[3],-1.])@n)
    if g<.12 or not 1.12<q[4]<2.2: return 1e3                # the disc may not pass through the camera, and must have a width
    a,t=rad(q,ri); b,u=rad(q,ro); 
    if (t<=0).any() or (u<=0).any(): return 1e3
    m=a.mean(); return ((a/m-1)**2).sum()*len(o)/len(i)*1.0+((b/m-q[4])**2).sum()*.6
rng=np.random.default_rng(0); best=[]
for s in range(24):
    q=np.array([rng.uniform(.2,2.9),rng.uniform(0,6.28),rng.uniform(-.3,.3),rng.uniform(0,.35),1.35]); c=cost(q); st=np.array([.4,.8,.1,.1,.1])
    for k in range(4000):
        p=q+st*rng.normal(size=5)*(.0005**(k/4000)); e=cost(p)
        if e<c: q,c=p,e
    best.append((c,q))
c,q=min(best,key=lambda b:b[0]); a,_=rad(q,ri); print('cost',c,'q',q.round(5).tolist(),'inner radius',a.mean(),(a/a.mean()).round(3),(rad(q,ro)[0]/a.mean()).round(3))
n=[np.sin(q[0])*np.cos(q[1]),np.cos(q[0]),np.sin(q[0])*np.sin(q[1])]; print('normal',np.round(n,5).tolist(),'centre',[round(q[2],5),round(q[3],5),-1])
