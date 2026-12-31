#!/usr/bin/env python3
"""A natural crown for the upright broadleaf: leaf masses at the ends of real branches instead of one tall ball.
Reads the model that build-upright-broadleaf.py makes (SOURCE below; `git show 7376e203:assets/models/world/realism/upright_broadleaf_01.glb`),
keeps its trunk, its leaves and its pictures bit for bit, and only moves whole leaf clusters (turned, shifted and a fifth larger, never stretched).
New: thin branches out to every leaf mass, in the same bark. Same height, same foot. Nothing is downloaded.
  python3 -I tools/asset-gen/reshape-upright-broadleaf.py SOURCE.glb TARGET.glb
"""
import copy, hashlib, json, math, struct, sys
import numpy as np
SOURCE='5393f0c370b385920b840850881d4fbb25afc965f3e1dc24bda596572476b538'
raw=open(sys.argv[1],'rb').read();assert hashlib.sha256(raw).hexdigest()==SOURCE,'not the model this script was written for'
n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);old=raw[28+n:]
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];d=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
    return np.ndarray((a['count'],w),dtype=d,buffer=old,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',w*d.itemsize),d.itemsize)).copy()
wood,leaf=g['meshes'][0]['primitives'];W=acc(wood['attributes']['POSITION']).astype(float);WI=acc(wood['indices']).reshape(-1,3)
P=acc(leaf['attributes']['POSITION']).astype(float);N=acc(leaf['attributes']['NORMAL']).astype(float);I=acc(leaf['indices']).reshape(-1,3)
GROW=1.20;TOP=P[:,1].max();rng=np.random.default_rng(20261231);unit=lambda v:v/max(np.linalg.norm(v),1e-9)
# ---- the clusters: twelve whole leaves each, one after the other in the file
parent=np.arange(len(P))
def find(a):
    while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
    return a
for a,b,c in I:
    a,b,c=find(a),find(b),find(c);parent[b]=a;parent[find(c)]=a
root=np.array([find(i) for i in range(len(P))]);first=np.unique(root,return_index=True)[1];first.sort();assert len(first)==10800
starts=list(first[::12])+[len(P)];clusters=[slice(starts[i],starts[i+1]) for i in range(900)]
# ---- the shape of the crown: how far it reaches at every height (metres of the model, which is 9.4 high)
YS=[2.5,3.1,3.9,4.9,5.9,6.9,7.7,8.4,8.9];RS=[1.5,2.35,2.95,3.10,2.85,2.25,1.6,.95,.35];reach=lambda y:float(np.interp(y,YS,RS))
stem=lambda y:np.array([np.interp(y,[0,3,5,7,8],[0,.02,.02,-.05,-.05]),np.interp(y,[0,1.5,3,5,8],[-.02,.25,.30,.10,-.02])])
masses=[]                                      # centre, half width, half height
def mass(y,angle,out,size):
    r=reach(y)*out;c=stem(y);masses.append((np.array([c[0]*.6+math.cos(angle)*r,y,c[1]*.6+math.sin(angle)*r]),size,size*rng.uniform(.58,.72)))
turn=0
for y0,count,size in((3.25,5,.92),(4.15,6,1.02),(5.15,6,1.0),(6.15,5,.95),(7.05,4,.84),(7.85,3,.70)):
    turn+=.9
    for k in range(count):mass(y0+rng.uniform(-.34,.34),turn+k*math.tau/count+rng.uniform(-.24,.24),rng.uniform(.62,.80),size*.90*rng.uniform(.84,1.14))
for y in(4.3,5.4,6.5,7.5):mass(y,rng.uniform(0,6.28),.22,.86)
mass(8.42,1.0,.15,.66)
area=np.array([m[1]*(m[1]+m[2]) for m in masses]);share=area/area.sum()*900;count=np.floor(share).astype(int)
for i in np.argsort(count-share)[:900-count.sum()]:count[i]+=1
# ---- every cluster goes to a place in the shell of its mass, more of them on top and outside, and turns its leaves to the light
def between(a,b):
    a,b=unit(a),unit(b);v=np.cross(a,b);c=float(a@b)
    if c<-.9999:
        x=unit(np.cross(a,[1,0,0] if abs(a[0])<.8 else [0,1,0]));return 2*np.outer(x,x)-np.eye(3)
    k=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+k+k@k/(1+c)
order=rng.permutation(900);at=0;places=[]
for (c,wide,high),m in zip(masses,count):
    outward=unit(np.array([c[0],.0,c[2]])+1e-6)
    for j in range(m):
        z=1-2*(j+.5)/m;z=np.sign(z)*abs(z)**.8;z=z*.82+.14;a=j*2.399963+c[1];r=math.sqrt(max(0,1-z*z));d=np.array([math.cos(a)*r,z,math.sin(a)*r])
        k=rng.uniform(.62,1.0)**.6;p=c+d*np.array([wide,high,wide])*k*(1+.16*math.sin(3*a+c[1]*2)*r)
        p[1]-=.16*max(0,np.hypot(p[0]-c[0],p[2]-c[2])-.55*wide)              # the rim of a leaf mass hangs a little
        s=clusters[order[at]];at+=1;q=P[s];mid=q.mean(0);way=unit(N[s].mean(0));look=unit(d*np.array([.8,.55,.8])+outward*.12+np.array([0,.80,0])+rng.normal(0,.30,3))
        R=between(way,look);spin=rng.uniform(0,math.tau);K=np.array([[0,-look[2],look[1]],[look[2],0,-look[0]],[-look[1],look[0],0]]);R=(np.eye(3)+math.sin(spin)*K+(1-math.cos(spin))*K@K)@R
        P[s]=(q-mid)@R.T*GROW+p;N[s]=N[s]@R.T
        places.append(p)
high=P[:,1].max();s=max(clusters,key=lambda s:P[s][:,1].max());P[:,1]=np.minimum(P[:,1],1e9)
for s in clusters:                                                            # nobody grows over the old tip or down to a rider's knees
    over=P[s][:,1].max()-TOP;under=2.12-P[s][:,1].min();P[s,1]+=(-over if over>0 else 0)+(under if under>0 else 0)
s=max(clusters,key=lambda s:P[s][:,1].max());P[s,1]+=TOP-P[s][:,1].max()
# ---- branches: from the nearest limb out into every mass, and three twigs inside it
tube_p=[];tube_n=[];tube_uv=[];tube_c=[];tube_i=[]
def tube(points,r0,r1,sides):
    base=sum(len(a) for a in tube_p);pts=np.array(points);m=len(pts);run=0
    for i in range(m):
        t=unit(pts[min(i+1,m-1)]-pts[max(i-1,0)]);e=unit(np.cross(t,[.31,.05,.95]));f=np.cross(t,e);r=r0+(r1-r0)*(i/(m-1))**.8
        if i:run+=np.linalg.norm(pts[i]-pts[i-1])
        for k in range(sides+1):
            a=k/sides*math.tau;o=e*math.cos(a)+f*math.sin(a);tube_p.append([pts[i]+o*r]);tube_n.append([o]);tube_uv.append([[k/sides*.25,run*.35]])
    for i in range(m-1):
        for k in range(sides):
            a=base+i*(sides+1)+k;b=a+sides+1;tube_i.extend([[a,b,a+1],[a+1,b,b+1]])
def bend(a,b,lift,steps):
    m=(a+b)/2+np.array([0,lift,0])+rng.normal(0,.05,3);return [(1-t)**2*a+2*t*(1-t)*m+t*t*b for t in np.linspace(0,1,steps)]
limb=W[WI].mean(1)                                                            # the middle of every piece of bark
for c,wide,high in masses:
    flat=np.hypot(limb[:,0]-c[0],limb[:,2]-c[2]);d=np.linalg.norm(limb-c,axis=1)+1.3*np.maximum(0,limb[:,1]-c[1]+.30)+.9*np.maximum(0,2.7-limb[:,1]);j=int(np.argmin(d))
    # start inside the limb, not on its bark
    near=np.linalg.norm(limb-limb[j],axis=1)<.28;a=limb[near].mean(0)*.6+limb[j]*.4;b=c+np.array([0,-.18*high,0]);l=np.linalg.norm(b-a)
    if l<.25:continue
    path=bend(a,b,-.10*l,6);tube(path,.026+.022*l,.014,6)
    for k in range(3):
        w=k*2.1+c[1]*3+rng.uniform(-.4,.4);e=c+np.array([math.cos(w)*wide*.70,high*rng.uniform(.05,.55),math.sin(w)*wide*.70]);tube(bend(path[3+k%2],e,.06,4),.017,.006,4)
tp,tn,tu,ti=(np.concatenate(tube_p),np.concatenate(tube_n),np.concatenate(tube_uv),np.array(tube_i))
P32=P.astype('<f4');N=N/np.linalg.norm(N,axis=1)[:,None]
assert abs(P32[:,1].max()-np.float32(TOP))<1e-5 and np.isfinite(P32).all()
# ---- put the file together again: everything that did not move is copied byte for byte
binary=bytearray();out=copy.deepcopy(g);out['bufferViews']=[];out['accessors']=[];new={}
def blob(data,target=None):
    while len(binary)%4:binary.append(0)
    v={'buffer':0,'byteOffset':len(binary),'byteLength':len(data)};binary.extend(data)
    if target:v['target']=target
    out['bufferViews'].append(v);return len(out['bufferViews'])-1
def put(a,kind,comp=5126,bounds=False,target=34962):
    e={'bufferView':blob(np.ascontiguousarray(a).tobytes(),target),'componentType':comp,'count':len(a),'type':kind}
    if bounds:e.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    out['accessors'].append(e);return len(out['accessors'])-1
def same(i,target):
    a=g['accessors'][i];return put(acc(i),a['type'],a['componentType'],'min' in a,target)
mesh=out['meshes'][0];mesh['primitives']=[
 {'attributes':{k:same(i,34962) for k,i in wood['attributes'].items()},'indices':same(wood['indices'],34963),'material':0},
 {'attributes':{'POSITION':put(P32,'VEC3',bounds=True),'NORMAL':put(N.astype('<f4'),'VEC3'),'TEXCOORD_0':same(leaf['attributes']['TEXCOORD_0'],34962)},'indices':same(leaf['indices'],34963),'material':1},
 {'attributes':{'POSITION':put(tp.astype('<f4'),'VEC3',bounds=True),'NORMAL':put(tn.astype('<f4'),'VEC3'),'TEXCOORD_0':put(tu.astype('<f4'),'VEC2')},'indices':put(ti.reshape(-1,1).astype('<u2'),'SCALAR',5123,target=34963),'material':2}]
for im in out['images']:
    v=g['bufferViews'][im['bufferView']];im['bufferView']=blob(old[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
twig=copy.deepcopy(out['materials'][0]);twig['name']='upright_hybrid_twig';twig['doubleSided']=False;twig['pbrMetallicRoughness']['baseColorFactor']=[.52,.50,.47,1];twig['extras']={'role':'twig','original':'thin branches to the leaf masses'};out['materials'].append(twig)
mesh['name']='CommonTree_3 wood, whole tree_small_02 leaves in masses, own thin branches';out['asset']['generator']='reshape-upright-broadleaf.py: leaf masses on branches'
while len(binary)%4:binary.append(0)
out['buffers']=[{'byteLength':len(binary)}];j=json.dumps(out,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
glb=struct.pack('<III',0x46546c67,2,28+len(j)+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+bytes(binary)
open(sys.argv[2],'wb').write(glb);print(json.dumps({'sha256':hashlib.sha256(glb).hexdigest(),'bytes':len(glb),'masses':len(masses),'leafTriangles':len(I),'branchTriangles':len(ti),'leafBounds':[P32.min(0).round(3).tolist(),P32.max(0).round(3).tolist()]}))
