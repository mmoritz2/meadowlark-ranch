#!/usr/bin/env python3
"""Original tileable dragon scales: R,G = slope, B = height above the seams, A = one random tone per scale.

  python3 -I tools/dragon-elder/scales.py assets/models/horse-imports/dragon-skin/dragon-scales.webp"""
import numpy as np,sys
from PIL import Image
N=1024;C=30;R=34  # cells across, rows down (even rows)
rng=np.random.default_rng(7)
cx=np.zeros((R,C));cy=np.zeros((R,C));sz=np.zeros((R,C));idr=rng.random((R,C));tilt=rng.normal(0,.10,(R,C,2))
for r in range(R):
    cx[r]=(np.arange(C)+.5*(r%2)+rng.uniform(-.11,.11,C))/C; cy[r]=(r+.5+rng.uniform(-.11,.11,C))/R; sz[r]=rng.uniform(.88,1.10,C)
v,u=np.mgrid[0:N,0:N];u=(u+.5)/N;v=(v+.5)/N
best=np.full((N,N),-9.);ident=np.zeros((N,N))
for r in range(R):
    for c in range(C):
        dx=(u-cx[r,c]+.5)%1-.5;dy=(v-cy[r,c]+.5)%1-.5
        m=(np.abs(dx)<1.25/C)&(np.abs(dy)<1.7/R)
        x=dx[m]*C/sz[r,c];y=dy[m]*R/sz[r,c]
        # a rounded shield: broad at the root, softly pointed at the free edge (+y), lying over the next row
        w=.60*(1-.30*np.clip(y,-1,1.2)**2)-.10*np.clip(y,0,2)
        d=np.sqrt((x/w)**2*.72+((y-.04)/.90)**2)
        dome=1-d**2.6
        keel=.16*np.exp(-(x/.10)**2)*np.clip(1-d,0,1)
        h=np.where(d<1.12,.30*y+dome*.62+keel+tilt[r,c,0]*x+tilt[r,c,1]*y+.02*idr[r,c],-9)
        b=best[m];i=ident[m];k=h>b;b[k]=h[k];i[k]=idr[r,c];best[m]=b;ident[m]=i
h=best.copy();print('holes',(h<-5).sum());h[h<-5]=h[h>-5].min()
# local cavity: height against its blurred surroundings
def blur(a,s):
    f=np.fft.fftfreq(N);g=np.exp(-2*(np.pi*s)**2*(f[:,None]**2+f[None]**2));return np.real(np.fft.ifft2(np.fft.fft2(a)*g))
# pores and hairline wear on each scale
n=rng.random((N,N));n=blur(n,1.6);n=(n-n.mean())/n.std();h=h+.012*n
h=blur(h,.8)
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5
k=6.0;nx=-gx*k;ny=gy*k;l=np.sqrt(nx**2+ny**2+1);nx/=l;ny/=l
cav=h-blur(h,9);lo,hi=np.percentile(cav,[2,96]);cav=np.clip((cav-lo)/(hi-lo),0,1)
im=np.stack([nx*.5+.5,ny*.5+.5,cav,.02+.98*ident],-1)
Image.fromarray((im*255+.5).clip(0,255).astype(np.uint8),'RGBA').save(sys.argv[1],quality=86,method=6,exact=True)
