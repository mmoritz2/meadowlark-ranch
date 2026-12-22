#!/usr/bin/env python3
"""Sculpt the elder dragon from the CC BY 4.0 European Dragon already in the repo.

  python3 -I tools/dragon-elder/sculpt.py [source.glb] [elder-shape.bin]

Writes only our own changes (vertex moves, normals, re-used antler faces); see assets/elder-dragon.js.
Needs numpy and Pillow. It reads the model as data and runs nothing from it."""
import io,json,os,re,struct,sys,zlib
from collections import defaultdict,Counter
import numpy as np
from PIL import Image
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));KIT=ROOT+'/assets/models/horse-imports/'
SRC=sys.argv[1] if len(sys.argv)>1 else KIT+'european-dragon/game/european-dragon-2k-candidate.glb'
OUT=sys.argv[2] if len(sys.argv)>2 else KIT+'dragon-skin/elder-shape.bin'
raw=open(SRC,'rb').read();n=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+n]);bo=20+n+8
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}[a['componentType']];N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    st=v.get('byteStride',0);o=bo+v.get('byteOffset',0)+a.get('byteOffset',0);sz=np.dtype(T).itemsize*N
    r=np.stack([np.frombuffer(raw,T,N,o+k*st) for k in range(a['count'])]) if st and st!=sz else np.frombuffer(raw,T,N*a['count'],o).reshape(-1,N)
    return r/np.iinfo(T).max if a.get('normalized') else r
P=max((p for m in j['meshes'] for p in m['primitives']),key=lambda p:j['accessors'][p['attributes']['POSITION']]['count']);A=P['attributes']
sk=j['skins'][0]['joints'];ib=acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4)
d=dict(pos=acc(A['POSITION']),nor=acc(A['NORMAL']),uv=acc(A['TEXCOORD_0']),idx=acc(P['indices']).reshape(-1,3).astype(int),J=acc(A['JOINTS_0']).astype(int),W=acc(A['WEIGHTS_0']),names=[j['nodes'][s]['name'] for s in sk],bp=np.array([np.linalg.inv(m.T)[:3,3] for m in ib]))
# the creator's painted colour under every face, in linear light, tells horn and claw from hide
mat=j['materials'][P['material']];im=j['images'][j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];bv=j['bufferViews'][im['bufferView']];o=bo+bv.get('byteOffset',0)
a=np.asarray(Image.open(io.BytesIO(raw[o:o+bv['byteLength']])).convert('RGB'))/255.;L=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
t=d['idx'];uv=d['uv'].copy();pos=d['pos'].astype(float);J=d['J'];W=d['W'];bc=np.random.default_rng(1).dirichlet([1,1,1],12);U=(uv[t][:,None]*bc[None,:,:,None]).sum(2)
wing=np.array([x.startswith(('DEF-Wing','DEF-Shoulder')) for x in d['names']])
tr=dict(C=L[(np.clip(U[...,1]%1,0,.9999)*L.shape[0]).astype(int),(np.clip(U[...,0]%1,0,.9999)*L.shape[1]).astype(int)],tw=((W*wing[J]).sum(1))[t].mean(1))
_,weld=np.unique(np.round(pos,4),axis=0,return_inverse=True);weld=weld.ravel();nw=weld.max()+1
C=np.median(tr['C'],axis=1);lum=C@[.2126,.7152,.0722];gb=C[:,1]-C[:,2]
c=pos[t].mean(1);horn=(lum>.048)&(gb>.005)&(tr['tw']<.3)&(c[:,2]>.9)&(c[:,1]>7.0)
# grow into connected components of horn-coloured faces
p=np.arange(len(t))
def f(x):
    while p[x]!=x:p[x]=p[p[x]];x=p[x]
    return x
edge=defaultdict(list)
for i,(a,b,e) in enumerate(weld[t]):
    if horn[i]:
        for u,v in ((a,b),(b,e),(e,a)): edge[(min(u,v),max(u,v))].append(i)
for l in edge.values():
    for k in l[1:]: p[f(k)]=f(l[0])
r=np.array([f(i) if horn[i] else -1 for i in range(len(t))])
comp=r
t=d['idx'].reshape(-1,3).astype(int).copy();uv=d['uv'].copy();P0=d['pos'].astype(float);pos=P0.copy();nor=d['nor'].astype(float);J=d['J'];W=d['W'];names=[re.sub(r'\.','',str(x)) for x in d['names']];bp=d['bp']
_,weld=np.unique(np.round(P0,4),axis=0,return_inverse=True);weld=weld.ravel();N=len(pos)
# the antler pieces miss a few faces the painter shaded dark: take every neighbour above the skull too
cc=P0[t].mean(1);wt0=weld[t]
bigl=[l for l in np.unique(comp[comp>=0]) if (comp==l).sum()>400]
for _ in range(8):
    for l in bigl:
        vs=np.zeros(weld.max()+1,bool);vs[wt0[comp==l]]=True;m=(comp<0)&vs[wt0].any(1)&(cc[:,1]>8.16)&(np.sign(cc[:,0])==np.sign(cc[comp==l][:,0].mean()));comp[m]=l
print('antler faces',[(comp==l).sum() for l in bigl])
def geo(P,T):
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros((weld.max()+1,3))
    for k in range(3):np.add.at(n,weld[T[:,k]],fn)
    n=n[weld];return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
g0=geo(P0,t)
# --- bulk: thicken trunk, neck, tail and limbs around their own bones
idx={n:i for i,n in enumerate(names)}
def chain(rx):
    r=[(int(m.group(1) or 0),i) for i,n in enumerate(names) for m in [re.match(rx,n)] if m];return [i for _,i in sorted(r)]
seg={}
def segs(ids,k,end=None):
    for a,i in enumerate(ids):
        b=bp[ids[a+1]] if a+1<len(ids) else (end if end is not None else bp[i]+(bp[i]-bp[ids[a-1]]));seg[i]=(bp[i],b,k if not callable(k) else k(a/len(ids)))
segs(chain(r'DEF-Spine0*(\d*)_'),lambda f:1.12,bp[idx['DEF-neck_08']])
segs(chain(r'DEF-neck0*([0-3]?)_'),lambda f:1.24-.20*f,bp[idx['DEF-neck004_012']])
segs(chain(r'DEF-tail0*(\d*)_'),lambda f:1.16-.06*f)
for s in 'LR':
    g=lambda stem:[i for i,n in enumerate(names) if n.startswith(stem)]
    order=[*g(f'DEF-thigh{s}_'),*g(f'DEF-thigh{s}001'),*g(f'DEF-shin{s}_'),*g(f'DEF-shin{s}001'),*g(f'DEF-foot{s}_'),*g(f'DEF-foot{s}001')];segs(order,lambda f:1.22-.14*f,bp[g(f'DEF-toe{s}_')[0]])
    order=[*g(f'DEF-upper_arm{s}_'),*g(f'DEF-upper_arm{s}001'),*g(f'DEF-forearm{s}_'),*g(f'DEF-forearm{s}001'),*g(f'DEF-forearm{s}002')];segs(order,lambda f:1.24-.14*f,bp[g(f'DEF-palm003{s}_')[0]])
def near(p,a,b):
    e=b-a;u=np.clip(((p-a)@e)/(e@e),0,1);return a+u[:,None]*e
disp=np.zeros_like(pos)
for i,(a,b,k) in seg.items():
    w=(W*(J==i)).sum(1);m=w>0;disp[m]+=w[m,None]*(k-1)*(pos[m]-near(pos[m],a,b))
wing=np.array([n.startswith(('DEF-Wing','DEF-Shoulder')) for n in names]);ww=(W*wing[J]).sum(1);pos+=disp*(1-ww[:,None])
# --- dorsal spines: whatever already stands above the ridge line stands taller
line=np.array([bp[i] for i in chain(r'DEF-tail0*(\d*)_')[::-1]]+[bp[i] for i in chain(r'DEF-Spine0*(\d*)_')]+[bp[i] for i in chain(r'DEF-neck0*(\d*)_')]);line[:,0]=0
cum=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))]
q=pos.copy();q[:,0]=0;best=np.full(N,1e9);S=np.zeros(N);Q=np.zeros((N,3));T=np.zeros((N,3))
for k in range(len(line)-1):
    c=near(q,line[k],line[k+1]);e=((c-q)**2).sum(1);m=e<best;best[m]=e[m];S[m]=cum[k]+np.linalg.norm(c[m]-line[k],axis=1);Q[m]=c[m];tt=line[k+1]-line[k];T[m]=tt/np.linalg.norm(tt)
up=np.c_[np.zeros(N),T[:,2],-T[:,1]];h=((pos-Q)*up).sum(1)
ridge=np.where((np.abs(pos[:,0])<.16)&(h>.02)&(ww<.3)&~((pos[:,1]>7.2)&(pos[:,2]>.9)))[0]
add=np.zeros(N)
for i in ridge:
    nb=ridge[np.abs(S[ridge]-S[i])<.42];base=np.percentile(h[nb],35);ex=h[i]-base
    if ex>.035: add[i]=min(.62,(ex-.035)*2.4)
back=np.array([0.,0,0]);pos+=up*add[:,None]-T*add[:,None]*.35
print('spikes',(add>0).sum(),add.max(),'ridge',len(ridge))
# --- horns
uses=np.zeros(N,int);np.add.at(uses,t.ravel(),1);ovUV={};newT={}
big=[l for l in np.unique(comp[comp>=0]) if (comp==l).sum()>400];side=[l for l in np.unique(comp[comp>=0]) if 150<(comp==l).sum()<=400]
def bez(P,u): a,b,c,e=[np.array(x,float) for x in P];u=u[:,None];return (1-u)**3*a+3*(1-u)**2*u*b+3*(1-u)*u*u*c+u**3*e
for l in big:
    f=np.where(comp==l)[0];inner=np.zeros(N,int);np.add.at(inner,t[f].ravel(),1);v=np.where((inner==uses)&(inner>0))[0]
    shared=np.intersect1d(np.unique(weld[t[f]]),np.unique(weld[np.delete(t,np.where(comp==l)[0],0)]));ring=np.isin(weld,shared);cen=pos[ring].mean(0);rad=np.linalg.norm(pos[ring]-cen,axis=1);s=np.sign(cen[0])
    print('horn slots',len(v),'tris',len(f),'socket',cen.round(2),'r',rad.mean().round(2),rad.max().round(2))
    M,K=16,12;u=np.linspace(0,1,M);C=bez([[s*.28,cen[1]-.40,cen[2]-.02],[s*.50,cen[1]+.80,cen[2]-.12],[s*1.10,cen[1]+1.05,cen[2]-1.35],[s*1.10,cen[1]+2.25,cen[2]-2.05]],u)
    tg=np.gradient(C,axis=0);tg/=np.linalg.norm(tg,axis=1,keepdims=True);n1=np.cross(tg,[s*1.,0,0]);n1/=np.linalg.norm(n1,axis=1,keepdims=True);n2=np.cross(tg,n1)
    R=.205*(1-u**1.35)**.80+.004;R*=1+.05*np.where(np.arange(M)%2==0,1,-1)*(1-u)*(np.arange(M)>2);R[0]=.17;R[1]=.20
    slots=v[:M*K];assert len(slots)==M*K,len(v)
    for a in range(M):
        for b in range(K):
            i=slots[a*K+b];w=2*np.pi*b/K;di=np.cos(w)*n1[a]*1.12+np.sin(w)*n2[a]*.88
            pos[i]=C[a]+di*R[a];nor[i]=di/np.linalg.norm(di);ovUV[i]=(.190+.012*np.cos(w),.605+.045*u[a],u[a])
    T2=[]
    for a in range(M-1):
        for b in range(K):
            p,q_,r,z=slots[a*K+b],slots[a*K+(b+1)%K],slots[(a+1)*K+b],slots[(a+1)*K+(b+1)%K]
            T2+=[[p,r,q_],[q_,r,z]] if s>0 else [[p,q_,r],[q_,z,r]]
    # winding must agree with the outward normal
    A,B,Cc=T2[0];o=np.cross(pos[B]-pos[A],pos[Cc]-pos[A])@nor[A]
    if o<0:T2=[[x,z,y] for x,y,z in T2]
    assert len(T2)<=len(f),(len(T2),len(f))
    for k,fi in enumerate(f): newT[fi]=T2[k] if k<len(T2) else [f[0]*0,0,0]
hornv=set(ovUV)
for l in side:   # cheek horns: longer from their own root
    f=np.where(comp==l)[0];vs=np.unique(t[f]);shared=np.intersect1d(np.unique(weld[t[f]]),np.unique(weld[t[comp!=l]]));ring=np.isin(weld,shared);cen=pos[ring].mean(0);allv=np.isin(weld,np.unique(weld[t[f]]))&~ring
    print('cheek',cen.round(2),allv.sum());pos[allv]=cen+(pos[allv]-cen)*1.62
# --- claws
C=np.median(tr['C'],axis=1);lum=C@[.2126,.7152,.0722];gb=C[:,1]-C[:,2];c=P0[t].mean(1);cl=np.where((lum>.045)&(gb>.004)&(tr['tw']<.3)&(c[:,1]<3.4)&(c[:,2]>-2.6)&(np.abs(c[:,0])>.6))[0]
p=np.arange(N)
def fd(x):
    while p[x]!=x:p[x]=p[p[x]];x=p[x]
    return x
wt=weld[t]
for f in cl: a,b,e=wt[f];p[fd(b)]=fd(a);p[fd(e)]=fd(a)
gr=defaultdict(list)
for f in cl: gr[fd(wt[f][0])].append(f)
k=0
for l,f in gr.items():
    if len(f)<14: continue
    vs=np.unique(weld[t[f]]);oth=np.unique(weld[np.delete(t,f,0)]);sh=np.intersect1d(vs,oth);
    if len(sh)<3 or len(sh)==len(vs): continue
    ring=np.isin(weld,sh);cen=pos[ring].mean(0);al=np.isin(weld,vs)&~ring;pos[al]=cen+(pos[al]-cen)*1.55;k+=1
print('claws',k)
for fi,tri in newT.items(): t[fi]=tri
g1=geo(pos,t);n=nor+(g1-g0);n[list(hornv)]=nor[list(hornv)];n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
dp=pos-P0;print('max move',np.abs(dp).max(),'bbox',pos.min(0).round(2),pos.max(0).round(2))
used=np.zeros(N,bool);used[t]=True;dp[~used]=0
sc=1/4096;I=np.clip(np.round(dp/sc),-32767,32767).astype('<i2');Nn=np.clip(np.round(n*127),-127,127).astype('i1');Nn=np.c_[Nn,np.zeros(N,'i1')]
hv=np.array(sorted(hornv),'<u2');hu=np.array([ovUV[i] for i in sorted(hornv)],'<f4');fk=np.array(sorted(newT),'<u2');ft=np.array([newT[i] for i in sorted(newT)],'<u2')
b=struct.pack('<4sIIII',b'MLD1',N,len(hv),len(fk),names.index('DEF-neck004_012'))
def pad(x):return x+b'\0'*((4-len(x)%4)%4)
b+=pad(I.tobytes())+Nn.tobytes()+pad(hu.tobytes())+pad(hv.tobytes())+pad(fk.tobytes())+pad(ft.tobytes())
open(OUT,'wb').write(b);print(len(b),'bytes');print('deflated',len(zlib.compress(b,9)))
