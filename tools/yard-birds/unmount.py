#!/usr/bin/env python3
"""A museum's scan of a bird on its stand becomes a bird that stands on its own feet, looking along +z, 4.2 units tall
(the measure rig.py works in).

   python3 -I tools/yard-birds/unmount.py goose IN.glb OUT.glb

The scans are the Carnegie Museum of Natural History's own (Innovation Studio, CC BY 4.0). What is done to them:
  1. the bird is turned to look ahead, everything below its ankles (the stand, and the feet glued to it) is cut away;
  2. a head that looks to the side is turned back, a duck that was mounted bolt upright is laid level;
  3. the light of the room, brighter on one side than on the other, is taken out: a bird's two sides are alike;
  4. it gets webbed feet of our own, painted into the corner of the picture where the stand used to be."""
import io,json,os,struct,sys
import numpy as np
from PIL import Image,ImageFilter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rig import read,ss,rx,ry
from thin import normals
# heights in the scan's own metres; `cut` is just above the ankle, `floor` the top of the stand
KINDS={
 'goose':dict(cut=-.150,floor=-.165,skin='#2a2624',web='#1d1a19',foot=.95,ankle=.098,turn=-6.8,twist=[(15.8,.02,.16)]),
 'redhead':dict(cut=-.0885,floor=-.1060,skin='#7f8994',web='#3b4048',foot=1.02,ankle=.085,level=(24,-.078,.055,.115),lift=.036,shin=(.92,.070,.095)),
 'swan':dict(cut=.052,floor=.030,skin='#23201f',web='#191716',foot=.80,ankle=.085,turn=-12,twist=[(33,.45,.66)],white=(1.10,1.13,1.19)),
}
def place(j,i=None,M=None):
    if M is None:
        for r in j['scenes'][j.get('scene',0)]['nodes']:
            q=place(j,r,np.eye(4))
            if q is not None:return q
    n=j['nodes'][i];M=M@(np.array(n['matrix']).reshape(4,4).T if 'matrix' in n else np.eye(4))
    if 'mesh' in n:return M
    for c in n.get('children',[]):
        q=place(j,c,M)
        if q is not None:return q
def weld(P,t=6):_,w=np.unique(P.round(t),axis=0,return_inverse=True);return w.ravel()
def biggest(P,tri):
    w=weld(P);e=w[tri];n=w.max()+1;_,l=connected_components(coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,2]])),(n,n)),directed=False);k=l[e[:,0]];return tri[k==np.bincount(k).argmax()]
def paint(P,U,tri,S):
    """Where on the bird every point of the picture lies."""
    pos=np.full((S,S,3),np.nan)
    for t in tri:
        q=U[t]*S;lo=np.maximum(0,np.floor(q.min(0)-1)).astype(int);hi=np.minimum(S-1,np.ceil(q.max(0)+1)).astype(int)
        if (hi<lo).any():continue
        x,y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
        if abs(d)<1e-9:continue
        a=((q[1,1]-q[2,1])*(x-q[2,0])+(q[2,0]-q[1,0])*(y-q[2,1]))/d;b=((q[2,1]-q[0,1])*(x-q[2,0])+(q[0,0]-q[2,0])*(y-q[2,1]))/d;c=1-a-b;e=.9/max(1,np.sqrt(abs(d)));m=(a>-e)&(b>-e)&(c>-e)
        if m.any():iy,ix=np.nonzero(m);pos[lo[1]+iy,lo[0]+ix]=a[m][:,None]*P[t[0]]+b[m][:,None]*P[t[1]]+c[m][:,None]*P[t[2]]
    return pos
def even(A,pos):
    """The low, broad brightness of the left side and of the right side meet in the middle; every feather keeps its own drawing."""
    on=~np.isnan(pos[...,0]);Q=pos[on];C=np.log(np.clip(A[on],.012,1));T=cKDTree(Q[::5]);c5=C[::5];pick=np.arange(0,len(Q),23);nb=T.query_ball_point(Q[pick],.30);mi=T.query_ball_point(Q[pick]*[-1,1,1],.30)
    f=np.array([(c5[b].mean(0)-c5[a].mean(0))*.5 if len(a)>8 and len(b)>8 else [0,0,0] for a,b in zip(nb,mi)]);f=np.clip(f,-.9,.9);K=cKDTree(Q[pick]);d,i=K.query(Q,k=6);w=1/(d+.02);g=(f[i]*w[...,None]).sum(1)/w.sum(1)[:,None];B=A.copy();B[on]=np.clip(np.exp(C+g),0,1);return B
def free(used,n):
    """The emptiest square of n points in the picture."""
    I=np.pad(used.astype(np.int32),((1,0),(1,0))).cumsum(0).cumsum(1);s=I[n:,n:]-I[:-n,n:]-I[n:,:-n]+I[:-n,:-n];i=np.unravel_index(s.argmin(),s.shape);return i,s.min()
def foot(side,scale,ankle,shin=None,web=True):
    """One webbed foot around its own ankle: three long toes with claws, the skin between them, a small toe behind. u,v run from 0 to 1: v<.5 skin of the toes, v>.5 web."""
    P=[];U=[];F=[]
    def tube(path,rad,seg=8,v0=.02,v1=.46):
        path=np.array(path,float);o=len(P);n=len(path)
        for i,(p,r) in enumerate(zip(path,rad)):
            d=path[min(n-1,i+1)]-path[max(0,i-1)];d/=np.linalg.norm(d);a=np.cross(d,[0,1,0]) if abs(d[1])<.9 else np.cross(d,[0,0,1]);a/=np.linalg.norm(a);b=np.cross(a,d)
            for k in range(seg+1):t=2*np.pi*k/seg;P.append(p+r*(a*np.cos(t)+b*np.sin(t)*.86));U.append((v0+(v1-v0)*k/seg,.04+.40*i/(n-1)))
        for i in range(n-1):
            for k in range(seg):q=o+i*(seg+1)+k;F.extend([(q,q+1,q+seg+1),(q+1,q+seg+2,q+seg+1)])
    toes=[];L=scale
    for a,l in((-.50*side,.86),(0.03*side,1.0),(.46*side,.92)):
        d=np.array([np.sin(a),0,np.cos(a)]);q=[];r=[]
        for t in np.linspace(0,1,9):q.append(d*l*L*t+[0,.055*L*(1-t)**1.4+.028*L+.022*L*np.sin(np.pi*3*t)*(1-t),0]);r.append(L*(.058*(1-t)**.8+.018+.010*max(0,np.sin(np.pi*3*t-.4))))
        end=q[-1]+d*.085*L;q+=[(q[-1]+end)/2+[0,.012*L,0],end+[0,-.012*L,0]];r+=[.013*L,.002*L];toes.append((np.array(q[:9]),d));tube(q,r)
    tube([[0,.09*L,-.02*L],[.05*L*side,.06*L,-.11*L],[.06*L*side,.02*L,-.20*L]] if web else [[0,.10*L,-.02*L],[.02*L*side,.06*L,-.16*L],[.03*L*side,.04*L,-.34*L],[.04*L*side,.005*L,-.46*L]],[.035*L,.026*L,.004*L] if web else [.055*L,.045*L,.030*L,.003*L],6)
    for (a,_),(b,_) in zip(toes,toes[1:]) if web else ():       # the web hangs a little between two toes, and its front edge runs in
        o=len(P);m=7
        for i in range(9):
            for k in range(m+1):
                u=k/m;back=.20*np.sin(np.pi*u)*(i/8)**2;ia=i*(1-back);f=int(min(7,ia));t=ia-f;pa=a[f]*(1-t)+a[f+1]*t;pb=b[f]*(1-t)+b[f+1]*t;p=pa*(1-u)+pb*u;p[1]-=.012*L*np.sin(np.pi*u);p[1]=max(p[1],.004*L);P.append(p);U.append((.04+.92*u,.56+.40*i/8))
        for i in range(8):
            for k in range(m):q=o+i*(m+1)+k;F.extend([(q,q+1,q+m+1),(q+1,q+m+2,q+m+1)])
    if shin:h,r0,r1=shin;hs=np.linspace(.06*L,h,9);tube([[0,q,-.01*L+.05*np.sin(np.pi*i/8)*-1] for i,q in enumerate(hs)],[r0+(r1-r0)*(i/8)**2+.012*np.exp(-((i-5)/1.2)**2) for i in range(9)],10)
    # the ankle, a knob that closes the cut
    o=len(P);n=8
    for i in range(n+1):
        t=np.pi*i/n
        for k in range(11):s=2*np.pi*k/10;P.append([ankle*np.sin(t)*np.cos(s),.115*L+ankle*.95*np.cos(t),-.01*L+ankle*np.sin(t)*np.sin(s)*1.1]);U.append((.02+.44*k/10,.04+.4*i/n))
    for i in range(n):
        for k in range(10):q=o+i*11+k;F.extend([(q,q+1,q+11),(q+1,q+12,q+11)])
    return np.array(P,float),np.array(U,float),np.array(F)
def main(kind,src,dst):
    c=KINDS[kind];j,acc,img=read(src);p=j['meshes'][0]['primitives'][0];M=place(j);P=acc(p['attributes']['POSITION']).astype(float)@M[:3,:3].T+M[:3,3];U=acc(p['attributes']['TEXCOORD_0']).astype(float);tri=acc(p['indices']).reshape(-1,3).astype(np.int64);H=P[:,1].max()-c['floor'];rel=(P[:,1]-c['floor'])/H
    b=P[rel>.25];m=b.mean(0);w,v=np.linalg.eigh(np.cov((b-m)[:,[0,2]].T));a=v[:,1];h=P[rel>.93].mean(0)-m;a=-a if a@h[[0,2]]<0 else a;t=np.arctan2(a[0],a[1])-np.radians(c.get('turn',0));P=(P-[m[0],0,m[2]])@ry(-t).T
    for deg,y0,y1 in c.get('twist',()):
        top=P[P[:,1]>y1];ax=P[(P[:,1]>y0)&(P[:,1]<y1)].mean(0);k=np.radians(deg)*ss(y0,y1,P[:,1]);d=P-ax;P=np.c_[ax[0]+d[:,0]*np.cos(k)+d[:,2]*np.sin(k),P[:,1],ax[2]-d[:,0]*np.sin(k)+d[:,2]*np.cos(k)]
    tri=biggest(P,tri[(P[tri][:,:,1]>c['cut']).all(1)])
    use=np.unique(tri);low=P[use];low=low[(low[:,1]<c['cut']+.007)&(low[:,2]>-.085 if kind=='redhead' else True)];ends=[low[low[:,0]*s>0].mean(0) for s in(-1,1)];print('ankles',[e.round(3).tolist() for e in ends],'from',len(low))
    if 'level' in c:      # lay the body level round the hips; the neck stands up again, the legs stay as they are
        deg,hip,n0,n1=c['level'];o=np.array([0,hip,np.mean([e[2] for e in ends])]);k=np.radians(deg)*ss(hip-.010,hip+.008,P[:,1]+0*P[:,2]);body=(P[:,1]>hip-.008)|(P[:,2]<o[2]-.03);k=np.where(P[:,2]<o[2]-.028,np.radians(deg),k);d=P-o;Q=P.copy();Q[:,1]=o[1]+d[:,1]*np.cos(k)-d[:,2]*np.sin(k);Q[:,2]=o[2]+d[:,1]*np.sin(k)+d[:,2]*np.cos(k)
        near=(P[:,1]>n0-.01)&(P[:,1]<n0+.01);nk=P[near].mean(0);dn=nk-o;g=np.radians(deg);N=np.array([nk[0],o[1]+dn[1]*np.cos(g)-dn[2]*np.sin(g),o[2]+dn[1]*np.sin(g)+dn[2]*np.cos(g)]);q=g*(1-.85*ss(n0-.035,n1,P[:,1]));u=P-nk;up=ss(n0-.035,n0,P[:,1])[:,None];R=np.c_[P[:,0],N[1]+u[:,1]*np.cos(q)-u[:,2]*np.sin(q),N[2]+u[:,1]*np.sin(q)+u[:,2]*np.cos(q)];P=Q*(1-up)+R*up
    P[:,1]+=c.get('lift',0);k=4.2/(P[use][:,1].max()-c['floor']);P=(P-[0,c['floor'],0])*k;ends=[(e-[0,c['floor'],0])*k for e in ends]
    S=1024;im=Image.open(io.BytesIO(img[0][0])).convert('RGB').resize((S,S),Image.LANCZOS);A=np.asarray(im,float)/255;U=U%1;pos=paint(P,U,tri,S);A=even(A,pos);A=np.clip(A*np.array(c.get('white',(1,1,1))),0,1);used=~np.isnan(pos[...,0]);A0=A.copy();m=used.copy()
    for _ in range(12):
        for d in((0,1),(0,-1),(1,1),(1,-1)):r=np.roll(A0,d[1],d[0]);rm=np.roll(m,d[1],d[0]);f=rm&~m;A0[f]=r[f];m|=f
    n=140;(iy,ix),bad=free(np.asarray(Image.fromarray((used*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0,n);print('room for the feet at',ix,iy,'taken points',bad);rng=np.random.default_rng(5);C=lambda q:np.array([int(q[i:i+2],16)/255 for i in(1,3,5)]);patch=np.ones((n,n,3))*C(c['skin']);y,x=np.mgrid[0:n,0:n]/n
    patch*=(.86+.22*np.abs(np.sin(x*70+np.sin(y*30)))*np.abs(np.sin(y*150)))[...,None];wb=np.ones((n,n,3))*C(c['web'])*(.86+.16*np.sin(y*190+4*np.sin(x*9)))[...,None];patch=np.where((y>.5)[...,None],wb,patch)*(1+rng.normal(0,.035,(n,n,1)));A0[iy:iy+n,ix:ix+n]=np.clip(patch,0,1)
    V=[P];X=[U];T=[tri];o=len(P)
    for s,e in zip((-1,1),ends):f,u,t=foot(s,c['foot'],c['ankle'],c.get('shin'));f=f@ry(.10*s).T;V.append(f+[e[0],0,e[2]]);X.append((u*(n-6)+3+[ix,iy])/S);T.append(t+o);o+=len(f)
    P=np.concatenate(V);U=np.concatenate(X);tri=np.concatenate(T);use,tri=np.unique(tri,return_inverse=True);tri=tri.reshape(-1,3);P=P[use];U=U[use];N=normals(P,tri)
    b=io.BytesIO();Image.fromarray((np.clip(A0,0,1)*255).astype(np.uint8)).save(b,'JPEG',quality=92,subsampling=0);write(dst,kind,P,N,U,tri,b.getvalue());print(kind,len(tri),'triangles; ankles',[e.round(2).tolist() for e in ends],'from',P.min(0).round(2),'to',P.max(0).round(2))
def write(f,name,P,N,U,tri,pic,relief=None):
    parts=[np.asarray(P,np.float32),np.asarray(N,np.float32),np.asarray(U,np.float32),tri.ravel().astype(np.uint32)];B=bytearray();views=[]
    for a in parts:views.append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes));B.extend(a.tobytes())
    views.append(dict(buffer=0,byteOffset=len(B),byteLength=len(pic)));B.extend(pic)
    while len(B)%4:B.append(0)
    if relief:
        views.append(dict(buffer=0,byteOffset=len(B),byteLength=len(relief)));B.extend(relief)
        while len(B)%4:B.append(0)
    acc=[dict(bufferView=0,componentType=5126,count=len(P),type='VEC3',min=parts[0].min(0).tolist(),max=parts[0].max(0).tolist()),dict(bufferView=1,componentType=5126,count=len(P),type='VEC3'),dict(bufferView=2,componentType=5126,count=len(P),type='VEC2'),dict(bufferView=3,componentType=5125,count=tri.size,type='SCALAR')]
    g=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0)],meshes=[dict(name=name,primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2),indices=3,material=0)])],materials=[dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.8),**(dict(normalTexture=dict(index=1)) if relief else {}))],textures=[dict(source=i,sampler=0) for i in range(2 if relief else 1)],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],images=[dict(mimeType='image/jpeg',bufferView=4+i) for i in range(2 if relief else 1)],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(B))])
    s=json.dumps(g,separators=(',',':')).encode();s+=b' '*(-len(s)%4);open(f,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(s)+len(B),len(s),0x4E4F534A)+s+struct.pack('<II',len(B),0x004E4942)+bytes(B))
if __name__=='__main__':main(*sys.argv[1:4])
