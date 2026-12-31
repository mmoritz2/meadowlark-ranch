"""The soft dark where a piece meets the floor (or the wall it hangs on): for every small square of the floor, how much of the room above it the piece hides.
   python3 contact.py PIECES(glb + sizes.json) OUT.webp OUT.json"""
import sys,json,os
import numpy as np,open3d as o3d
from PIL import Image,ImageFilter
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from tops import load
D,OW,OJ=sys.argv[1:4];S=json.load(open(D+'/sizes.json'));R=np.random.default_rng(2);n=220
i=np.arange(n)+.5;r=np.sqrt(i/n);a=i*2.399963;dirs=np.stack([r*np.cos(a),np.sqrt(1-r*r),r*np.sin(a)],1).astype(np.float32)
maps={}
for id,q in S.items():
    if q['place']=='c':continue
    P,F=load(id)
    if q['place']=='w':P=np.stack([P[:,0],P[:,2],-P[:,1]],1)          # the wall lies down and becomes the floor: x, z of the room -> x, -y
    sc=o3d.t.geometry.RaycastingScene();sc.add_triangles(o3d.core.Tensor(P.astype(np.float32)),o3d.core.Tensor(F.astype(np.uint32)))
    lo,hi=P.min(0),P.max(0);big=q['place']=='f';m=.30 if big else .10;cell=.045 if big else .016;x0,x1,z0,z1=lo[0]-m,hi[0]+m,lo[2]-m,hi[2]+m;w,h=int(np.ceil((x1-x0)/cell)),int(np.ceil((z1-z0)/cell))
    X,Z=np.meshgrid(x0+(np.arange(w)+.5)*(x1-x0)/w,z0+(np.arange(h)+.5)*(z1-z0)/h);o=np.stack([X,np.full_like(X,.006),Z],-1).reshape(-1,3).astype(np.float32);reach=.75 if big else .28
    rays=np.concatenate([np.repeat(o,n,0),np.tile(dirs,(len(o),1))],1);t=sc.cast_rays(o3d.core.Tensor(rays))['t_hit'].numpy().reshape(-1,n);hid=np.clip(1-t/reach,0,1);hid=np.where(np.isfinite(t),hid,0)**.7;A=hid.mean(1).reshape(h,w)
    # nothing at the rim, so that no edge is seen
    e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None]/4,np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]/4);A*=np.clip(e,0,1);maps[id]=(A,[round(float(v),3) for v in(x0,z0,x1,z1)])
W=512;order=sorted(maps,key=lambda k:-maps[k][0].shape[0]);x=y=row=1;at={}
for k in order:
    h,w=maps[k][0].shape
    if x+w+1>W:x=1;y+=row+2;row=0
    at[k]=(x,y);x+=w+2;row=max(row,h)
H=2**int(np.ceil(np.log2(y+row+1)));img=np.zeros((H,W),np.uint8);J={'w':W,'h':H,'at':{}}
for k,(x,y) in at.items():
    A,b=maps[k];h,w=A.shape;img[y:y+h,x:x+w]=np.clip(A*255,0,255);J['at'][k]=[x,y,w,h,*b]
Image.fromarray(img).convert('RGB').save(OW,quality=88,method=6);json.dump(J,open(OJ,'w'),separators=(',',':'));print(W,H,len(at),os.path.getsize(OW)//1024,'KB',os.path.getsize(OJ)//1024,'KB')
