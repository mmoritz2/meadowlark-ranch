#!/usr/bin/env python3
"""The mother duck: the redhead drake's own body in another coat. A redhead hen is brown all over, each feather a little lighter
at its edge, with a tawny head that is pale round a slate-coloured bill.
   python3 -I tools/yard-birds/motherduck.py redhead-1.glb motherduck-1.glb      (then rig.py motherduck …)"""
import io,os,sys
import numpy as np
from PIL import Image,ImageFilter
from scipy.spatial import cKDTree
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rig import read,ss
from unmount import paint,write
src,dst=sys.argv[1:3];j,acc,img=read(src);p=j['meshes'][0]['primitives'][0];P=acc(p['attributes']['POSITION']).astype(float);N=acc(p['attributes']['NORMAL']);U=acc(p['attributes']['TEXCOORD_0']).astype(float);tri=acc(p['indices']).reshape(-1,3).astype(np.int64)
old=Image.open(io.BytesIO(img[0][0])).convert('RGB');S=old.size[0];A=np.asarray(old,float)/255;pos=paint(P,U%1,tri,S);on=~np.isnan(pos[...,0]);Q=pos[on];x,y,z=Q.T;o=A[on];lum=o@[.3,.59,.11]
L=np.log(np.clip(np.asarray(old.convert('L'),float)/255,.02,1));near=lambda s:np.asarray(Image.fromarray((np.exp(L)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(s)),float)/255
fine=np.clip(L-np.log(np.clip(near(3.2),.02,1)),-.35,.35)[on]
rng=np.random.default_rng(11);C=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]);flat=lambda h:np.tile(C(h),(len(Q),1));mix=lambda a,b,k:a+(b-a)*np.asarray(k)[:,None]
def feathers(size,stretch):
    s=np.array([size,size,size*stretch]);lo=P.min(0)-.3;hi=P.max(0)+.3;n=((hi-lo)/s).astype(int)+1;g=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3).astype(float);g[:,2]+=.5*(g[:,0]%2);g+=rng.uniform(-.30,.30,g.shape);pts=g*s+lo;k=cKDTree(Q[::7]).query(pts,distance_upper_bound=size*1.2)[0]<9;pts=pts[k];d,i=cKDTree(pts/s).query(Q/s,k=2);return np.clip(d[:,0]/np.maximum(1e-6,d[:,1]),0,1),(Q[:,2]-pts[i[:,0]][:,2])/s[2],rng.uniform(0,1,len(pts))[i[:,0]]
e,b,luck=feathers(.12,1.7);e2,b2,luck2=feathers(.24,1.5);rim=.9*ss(.45,.95,e)*ss(.12,-.32,b)+.35*ss(.5,.95,e2)*ss(.1,-.3,b2);core=np.exp(-(e/.5)**2)
back=ss(1.75,2.35,y+.35*np.abs(x)*-1+.12*(-z)*0)*(1-ss(.55,1.05,z));back=np.maximum(back,ss(.9,1.5,-z)*ss(1.25,1.55,y));under=(1-ss(1.05,1.55,y))*(1-ss(.8,1.2,-z))
base=mix(flat('#83664b'),flat('#574434'),back*.85);base=mix(base,flat('#b39f86'),under*.75);edge=mix(flat('#b08f6b'),flat('#8a745d'),back);body=mix(base,flat('#4a3728'),core*(.22+.20*luck)*(1-under*.6));body=mix(body,edge,np.clip(rim,0,1)*(.62-.25*under)*(.7+.6*luck2))
head=ss(2.62,3.12,y+.10*z);st=np.sin(x*96+4*np.sin(z*17))*np.sin(y*88+5*np.sin(x*21+z*9));H=mix(flat('#8c6443'),flat('#6d4c33'),np.clip(.35+.35*st,0,1)*.8);H=mix(H,flat('#5a3f2b'),ss(3.86,4.12,y)*.65);H=mix(H,flat('#c4a682'),np.exp(-((z-1.52)/.20)**2-((y-3.55)/.34)**2)*.85);H=mix(H,flat('#b59470'),(1-ss(3.30,3.52,y))*ss(.95,1.25,z)*.6);H=mix(H,flat('#c7aa86'),np.exp(-((z-1.33)/.12)**2-((y-3.92)/.055)**2)*.6)
out=mix(body,H,head)*np.exp(fine*.85)[:,None]
pale=(o[:,2]>o[:,0]*.98)&(lum>.36);bill=np.zeros((S,S));bill[on]=((z>1.36)&(y>3.05)&(pale|(lum<.17))&(z>1.44+.25*(y-3.5)));bill=np.asarray(Image.fromarray((bill*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.4)),float)[on]/255
B=mix(o*np.array([.52,.55,.58])+.03,flat('#17181b'),ss(1.80,1.88,z));out=mix(out,B,np.clip(bill*1.25,0,1)*(z>1.36))
eye=(np.hypot(y-3.90,z-1.37)<.075)&(np.abs(x-.05)>.12);out=mix(out,o,eye*1.);out=mix(out,o,(1-ss(.86,.98,y))*(np.abs(z+.75)<.75)*(np.abs(x)>.05)*(o[:,2]>=o[:,0]*.93))
new=np.zeros_like(A);new[on]=np.clip(out,0,1);m=on.copy()
for _ in range(10):
    for d in((0,1),(0,-1),(1,1),(1,-1)):r=np.roll(new,d[1],d[0]);rm=np.roll(m,d[1],d[0]);f=rm&~m;new[f]=r[f];m|=f
q=io.BytesIO();Image.fromarray((new*255).astype(np.uint8)).save(q,'JPEG',quality=91,subsampling=0);write(dst,'motherduck',P,N,U,tri,q.getvalue());print('painted',int(on.sum()))
