"""The top of the clouds, as one picture that joins up with itself on all sides: round heads upon round heads upon round heads, the way
cumulus grows. Red and green: which way the surface leans; blue: how high it is. Our own numbers.
    python3 -I tools/sky-isles/clouds.py OUT.webp [look.jpg]"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
N=1024; SIZE=640.0; PX=SIZE/N; rng=np.random.default_rng(20261230)
H=np.full((N,N),-60.0)
def heads(H, count, r0, r1, sit, flat, keep=None):
    """count round heads of radius r0..r1; each sits on what is there already, `sit` of its radius sunk in"""
    out=H.copy()
    for _ in range(count):
        x,y=rng.random(2)*N; r=r0+(r1-r0)*rng.random()**1.8; ix,iy=int(x),int(y); base=H[iy%N,ix%N]
        if keep is not None and rng.random()>keep(base): continue
        k=int(r/PX)+1; ys=np.arange(iy-k,iy+k+1); xs=np.arange(ix-k,ix+k+1); X,Y=np.meshgrid((xs-x)*PX,(ys-y)*PX); d=1-(X*X+Y*Y)/(r*r)
        top=base-sit*r+flat*r*np.sqrt(np.maximum(d,0)); top[d<=0]=-999; iyw=ys%N; ixw=xs%N; sub=out[np.ix_(iyw,ixw)]
        # neighbours melt into each other a little
        m=0.10*r; hh=np.clip(.5+.5*(top-sub)/m,0,1); out[np.ix_(iyw,ixw)]=np.where(top<-900,sub,sub*(1-hh)+top*hh+m*hh*(1-hh))
    return out
def base():
    # broad swells first
    f=np.fft.fftfreq(N)*N; X,Y=np.meshgrid(f,f); k=np.hypot(X,Y); a=np.where((k>0)&(k<5),1/np.maximum(k,1)**1.1,0); w=np.fft.ifft2(a*np.exp(2j*np.pi*rng.random((N,N)))).real; return w/w.std()*5.0
H=base(); lo=lambda b: 1.0
H=heads(H,150,34,78,.55,.95)
m,s=H.mean(),H.std()
H=heads(H,1500,9,26,.42,.95,lambda b: np.clip(.45+.35*(b-m)/s,.12,1))
H=heads(H,7500,3.0,10.5,.50,.92,lambda b: np.clip(.42+.35*(b-m)/s,.06,1))
H=heads(H,9000,1.8,4.2,.45,.80,lambda b: np.clip(.35+.35*(b-m)/s,.03,1))
g=lambda a,q: gaussian_filter(a,q,mode='wrap')
# in the hollows the cloud is thin and smooth, on the heads it stays curly
high=np.clip((H-(m-.9*s))/(1.6*s),0,1); H=g(H,1.25)*high+g(H,4.2)*(1-high)
lo_,hi_=np.percentile(H,.05),np.percentile(H,99.95); h=np.clip((H-lo_)/(hi_-lo_),0,1); real=h*(hi_-lo_)
gx=(np.roll(real,-1,1)-np.roll(real,1,1))/(2*PX); gy=(np.roll(real,-1,0)-np.roll(real,1,0))/(2*PX); l=np.sqrt(1+gx*gx+gy*gy)
img=np.stack([-gx/l*.5+.5,-gy/l*.5+.5,h],-1); Image.fromarray((np.clip(img,0,1)*255+.5).astype(np.uint8)).save(sys.argv[1],quality=93,method=6); print('height',round(hi_-lo_,1),'m over',SIZE,'m')
if len(sys.argv)>2:
    L=np.array([.6,.5,.35]); L=L/np.linalg.norm(L); d=np.clip((-gx*L[0]+L[1]-gy*L[2])/l,0,1); ao=np.clip(.55+(real-g(real,14))/26,.2,1); c=.35+.65*d; c=c*ao; Image.fromarray((np.clip(np.tile(c,(1,1)),0,1)*255).astype(np.uint8)).save(sys.argv[2],quality=90)
