#!/usr/bin/env python3
"""A still model of a farm bird becomes one that walks, runs, forages, preens and sits (used by the living yard).

   python3 -I tools/yard-birds/rig.py hen IN.glb assets/models/pets/hen.glb

IN.glb is the download with its colours as metallic-roughness (tools/prepare-pet-glb.mjs --specgloss --jpeg 88).
What happens here, all of it by numbers and with nothing drawn by hand:
  1. the mesh is thinned out by joining edges (quadric error); a corner where two pieces of the picture meet is never moved,
     so the feathers keep their place;
  2. every point is given to the bones by where it is, softly, and the shares are then smoothed along the skin;
  3. the movements are worked out from what the bird does: a foot on the ground stays where it stands while the body goes
     over it, the hock always bends to the back, and the head of a walking hen waits in the air and then darts forward.
"""
import json,struct,sys,os
import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix,diags
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from thin import thin

BIRDS={
 'hen':dict(tris=20000,rough=.84,relief=.7,
  # the joints, in the file's own measure: x to the bird's left, y up, z ahead
  hip=[(-.34,1.25,-.06),(.34,1.25,-.06)],hock=[(-.34,.72,-.27),(.34,.72,-.27)],foot=[(-.34,.13,-.12),(.34,.13,-.12)],
  neck=[(0,2.02,.78),(0,2.46,1.03),(0,2.85,1.13),(0,3.18,1.27)],beak=(0,3.255,1.98),tail=(0,2.12,-1.00),body=(0,1.55,-.08),
  shank=(.62,.80),thigh=(.88,1.42),leg=(.25,.50),toe=.17,headz=(1.42,1.60),headfrom=3.00,tailz=(-.92,-1.40),
  stand=-.02,belly=.66,step=.50,run=.64),
 # the birds of the pond stand on short legs set far back, roll when they walk, swim, and dip the bill into the water instead of pecking
 'redhead':dict(tris=14000,rough=.80,duck=True,
  hip=[(-.40,1.12,-.60),(.40,1.12,-.60)],hock=[(-.40,.60,-.88),(.40,.60,-.88)],foot=[(-.40,.14,-.76),(.40,.14,-.76)],
  neck=[(0,2.20,.86),(0,2.66,.98),(0,3.04,.92),(0,3.46,.84)],beak=(0,3.27,1.98),tail=(0,1.40,-1.50),body=(0,1.55,-.30),
  shank=(.46,.66),thigh=(.80,1.12),leg=(.15,.32),toe=.16,headz=(1.16,1.30),headfrom=3.12,headsoft=.16,smooth=7,tailz=(-1.45,-2.05),tailfrom=(.95,1.15),
  stand=-.42,belly=.52,step=.34,run=.44,graze=1.95,dip=(.80,1.95)),
 'goose':dict(tris=15000,rough=.82,duck=True,
  hip=[(-.45,1.78,.22),(.50,1.78,.22)],hock=[(-.46,1.05,.22),(.52,1.05,.30)],foot=[(-.44,.17,.38),(.50,.17,.55)],
  neck=[(0,2.36,2.28),(0,2.80,2.42),(0,3.20,2.30),(0,3.66,2.18)],beak=(0,3.64,3.26),tail=(0,2.35,-1.60),body=(0,2.20,.20),
  shank=(.90,1.14),thigh=(1.30,1.72),leg=(.17,.42),toe=.17,headz=(2.52,2.68),headfrom=3.52,headsoft=.16,smooth=7,tailz=(-1.55,-2.30),tailfrom=(1.5,1.7),
  stand=.42,belly=1.12,step=.52,run=.66,roll=.06,graze=3.30,dip=(1.55,3.20),lift=.24,front=(1.70,2.12),fronty=(2.35,2.95)),
 # a tundra swan, only for the water (the lake keeps it there): long neck, feet far back
 'swan':dict(tris=15000,rough=.80,duck=True,
  hip=[(-.50,.95,-.55),(.50,.95,-.55)],hock=[(-.50,.62,-.75),(.50,.62,-.75)],foot=[(-.50,.16,-.60),(.50,.16,-.60)],
  neck=[(0,2.0,.35),(0,2.5,.20),(0,3.1,.12),(0,3.72,.15)],beak=(0,3.93,1.10),tail=(0,1.05,-2.05),body=(0,1.35,-.30),
  shank=(.50,.68),thigh=(.72,1.0),leg=(.17,.36),toe=.18,headz=(.42,.58),headfrom=3.62,headsoft=.16,smooth=7,tailz=(-1.80,-2.25),tailfrom=(-3,-2),
  stand=-.40,belly=.45,step=.34,run=.44,roll=.05,graze=2.2,dip=(.75,2.05),lift=.20,front=(-.45,-.05),fronty=(1.75,2.25),tailup=.95),
}
BIRDS['motherduck']=dict(BIRDS['redhead']);BIRDS['sussex']=dict(BIRDS['hen'])
FPS=24;TAU=2*np.pi
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def quat(m):
    t=np.trace(m)
    if t>0:s=np.sqrt(t+1)*2;q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m)));j,k=(i+1)%3,(i+2)%3;s=np.sqrt(max(1e-12,1+m[i,i]-m[j,j]-m[k,k]))*2;q=[0,0,0,0];q[i]=s/4;q[j]=(m[j,i]+m[i,j])/s;q[k]=(m[k,i]+m[i,k])/s;q[3]=(m[k,j]-m[j,k])/s
    return np.array(q)/np.linalg.norm(q)
def read(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']];w=c*np.dtype(t).itemsize;st=v.get('byteStride') or w;o=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.stack([np.frombuffer(B,t,c,o+k*st) for k in range(a['count'])]) if st!=w else np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
    def pic(t):im=j['images'][j['textures'][t['index']]['source']];v=j['bufferViews'][im['bufferView']];return B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']],im['mimeType']
    m=j['materials'][0];return j,acc,[pic(m['pbrMetallicRoughness']['baseColorTexture'])]+([pic(m['normalTexture'])] if 'normalTexture' in m else [])

class Bird:
    def __init__(S,c):
        S.c=c;n=[np.array(p,float) for p in c['neck']]
        S.names=['root','body','neck1','neck2','neck3','head','tail','hipR','shankR','footR','hipL','shankL','footL']
        S.par=[-1,0,1,2,3,4,1,1,7,8,1,10,11]
        S.at=np.array([[0,0,0],c['body'],*n,c['tail'],c['hip'][0],c['hock'][0],c['foot'][0],c['hip'][1],c['hock'][1],c['foot'][1]],float);S.ix={k:i for i,k in enumerate(S.names)};S.n=n
    def weights(S,P,tri):
        """Who holds a point: a soft rule in space, the same for loose feathers and the skin beneath them, so nothing tears."""
        c=S.c;N=len(P);W=np.zeros((N,len(S.names)));x,y,z=P.T
        # along the neck
        pts=[S.n[0]-(S.n[1]-S.n[0])*.7,*S.n,np.array(c['beak'],float)];L=np.cumsum([0]+[np.linalg.norm(b-a) for a,b in zip(pts,pts[1:])]);best=np.full(N,9e9);sv=np.zeros(N)
        for a,b,l in zip(pts,pts[1:],L):
            d=b-a;t=np.clip((P-a)@d/(d@d),0,1);q=np.linalg.norm(P-(a+t[:,None]*d),axis=1);m=q<best;best[m]=q[m];sv[m]=(l+t*np.linalg.norm(d))[m]
        J=L[1:5];h=c.get('headsoft',.24);w=[ss(J[k]-(.24 if k<3 else h),J[k]+(.24 if k<3 else h),sv) for k in range(4)];hd=np.maximum(w[3],ss(*c['headz'],z)*ss(c['headfrom']-.1,c['headfrom']+.1,y));front=ss(*c.get('front',(.0,.45)),z)*ss(*c.get('fronty',(1.5,2.0)),y)
        g=[w[0]*front,w[1]*front,w[2]*front,hd*front];g[2]=np.maximum(g[2],g[3]);g[1]=np.maximum(g[1],g[2]);g[0]=np.maximum(g[0],g[1])
        W[:,2]=g[0]-g[1];W[:,3]=g[1]-g[2];W[:,4]=g[2]-g[3];W[:,5]=g[3];rest=1-g[0]
        t=ss(-c['tailz'][0],-c['tailz'][1],-z)*ss(*c.get('tailfrom',(1.35,1.75)),y)*rest;W[:,6]=t;rest=rest-t
        for k,side in((7,0),(10,1)):
            hip,hock,foot=(np.array(c[q][side],float) for q in('hip','hock','foot'));sx=np.sign(hip[0]);u=np.clip((y-hock[1])/(hip[1]-hock[1]),0,1);cz=np.where(y>hock[1],hock[2]+(hip[2]-hock[2])*u,foot[2]+(hock[2]-foot[2])*np.clip((y-foot[1])/(hock[1]-foot[1]),0,1));cx=np.where(y>hock[1],hock[0]+(hip[0]-hock[0])*u,foot[0])
            r=np.hypot(x-cx,z-cz);near=np.where(y<c['shank'][0],1.,1-ss(*c['leg'],r))*(x*sx>.02);leg=near*(1-ss(*c['thigh'],y))*rest;low=1-ss(*c['shank'],y);ft=1-ss(c['toe']-.07,c['toe']+.05,y)
            W[:,k]+=leg*(1-low);W[:,k+1]+=leg*low*(1-ft);W[:,k+2]+=leg*low*ft
        W[:,1]=np.clip(1-W.sum(1),0,1)
        _,w=np.unique(P.round(5),axis=0,return_inverse=True);w=w.ravel();n=w.max()+1;e=w[tri];a=np.r_[e[:,0],e[:,1],e[:,2],e[:,1],e[:,2],e[:,0]];b=np.r_[e[:,1],e[:,2],e[:,0],e[:,0],e[:,1],e[:,2]];A=coo_matrix((np.ones(len(a)),(a,b)),(n,n)).tocsr();A.data[:]=1;A=diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
        V=np.zeros((n,W.shape[1]));V[w]=W
        for _ in range(c.get('smooth',4)):V=.5*V+.5*(A@V)
        W=V[w];o=np.argsort(-W,1)[:,:4];G=np.take_along_axis(W,o,1);G[G<.012]=0;G/=G.sum(1,keepdims=True);return o.astype(np.uint8),G.astype(np.float32)
    # ---- poses ----
    def solve(S,p):
        """p: body (dx,dy,dz,pitch,yaw,roll), neck (three pitches, three yaws), head (pitch,yaw,roll), tail, feet [(x,y,z,pitch) in the world] -> turns of the bones."""
        c=S.c;R={};b=p.get('body',(0,)*6);M=ry(b[4])@rx(b[3])@rz(b[5]);at=S.at[1]+np.array(b[:3]);R['body']=M;T=at-S.at[1]
        for i in range(3):R[f'neck{i+1}']=ry(p['ny'][i])@rx(p['np'][i])
        h=p['head'];R['head']=ry(h[1])@rx(h[0])@rz(h[2]);R['tail']=ry(p.get('tail',(0,0))[1])@rx(p.get('tail',(0,0))[0]+c.get('tailup',0))
        for k,s in enumerate('RL'):
            hip,hock,foot=(np.array(c[q][k],float) for q in('hip','hock','foot'));H=at+M@(hip-S.at[1]);F=np.array(p['feet'][k][:3],float);l1=np.linalg.norm(hock-hip);l2=np.linalg.norm(foot-hock);v=F-H;d=np.linalg.norm(v);dm=(l1+l2)*.995
            if d>dm:F=H+v*dm/d;v=F-H;d=dm
            d=max(d,abs(l1-l2)+.02);u=v/np.linalg.norm(v);a=(l1*l1-l2*l2+d*d)/(2*d);q=np.sqrt(max(0,l1*l1-a*a));back=np.array([0,0,-1.])+0*u;back=back-u*(back@u);back/=np.linalg.norm(back);K=H+u*a+back*q
            def turn(a0,b0,a1,b1):   # the smallest turn in the walking plane that takes one bone onto another
                f=lambda w:np.arctan2(w[2],-w[1]);g=lambda w:np.arctan2(w[0],np.hypot(w[1],w[2]));u0=b0-a0;u1=b1-a1;return rz(0)@rx(-(f(u1)-f(u0)))@np.eye(3) if abs(g(u1)-g(u0))<1e-6 else rz((g(u1)-g(u0)))@rx(-(f(u1)-f(u0)))
            A=turn(hip,hock,H,K);B=turn(hock,foot,K,F);C=rx(p['feet'][k][3] if len(p['feet'][k])>3 else 0);R['hip'+s]=M.T@A;R['shank'+s]=A.T@B;R['foot'+s]=B.T@C
        return R,T
    def head_at(S,np_,body=(0,)*6):
        """Where the head joint and the tip of the beak are when the neck is bent so (seen from the side)."""
        M=rx(body[3]);at=S.at[1]+np.array(body[:3]);p=at+M@(S.n[0]-S.at[1]);a=body[3]
        for i in range(3):a+=np_[i];p=p+rx(a)@(S.n[i+1]-S.n[i])
        return p,a
    def neck_to(S,target,pitch,body=(0,)*6,guess=(0,0,0)):
        """Three bends that bring the head to a place, evenly shared; the head itself then looks down by `pitch`."""
        def f(q):p,a=S.head_at(q,body);d=np.array(q)-np.mean(q);return [*(3*(p[1:]-np.array(target))),*(.10*d),*(.03*np.array(q)),.07*(pitch-a)]
        q=least_squares(f,guess).x;_,a=S.head_at(q,body);return q,pitch-a
    def beak_to(S,target,pitch,body,guess):
        k=rx(pitch)@(np.array(S.c['beak'],float)-S.n[3]);return S.neck_to((target[0]-k[1],target[1]-k[2]),pitch,body,guess)

def clips(S):
    c=S.c;X=[abs(f[0]) for f in c['foot']];gy=c['foot'][0][1];z0=c['stand'];h0=S.n[3][1:];out={}
    feet=lambda a=(0,0,0),b=(0,0,0):[(-X[0]*.92,gy+a[1],z0+a[0],a[2]),(X[1]*.92,gy+b[1],z0+b[0],b[2])]
    def make(name,T,f):
        n=int(round(T*FPS));P=[];g=None
        for i in range(n+1):
            q=f((i%n)/n if name!='x' else i/n,g);g=q.pop('_g',None);P.append(q)
        d=np.array(P[0]['np'])-np.array(P[-1]['np']);e=P[0]['head'][0]-P[-1]['head'][0]     # a neck can bend in many ways to the same place: the last half second leads back to the first way
        for i,q in enumerate(P):k=float(ss(n-12,n,i));q['np']=np.array(q['np'])+d*k;q['head']=(q['head'][0]+e*k,*q['head'][1:])
        P=[S.solve(q) for q in P]
        out[name]=(n,P)
    def pose(body=(0,)*6,head=None,pitch=0,yaw=0,tilt=0,feet_=None,tail=(0,0),beak=None,g=None):
        q,h=S.beak_to(beak,pitch,body,g if g is not None else (.4,.5,.5)) if beak is not None else S.neck_to(head,pitch,body,g if g is not None else (0,0,0))
        return dict(body=body,np=q,ny=(yaw*.2,yaw*.25,yaw*.25),head=(h,yaw*.3,tilt),feet=feet_ or feet(),tail=tail,_g=q)
    # what a hen does with its head: still, then a dart; never a slow swing
    def darts(u,row):
        v=np.array(row[-1][1:],float)
        for k,r in enumerate(row):v=v+(np.array(r[1:],float)-v)*ss(r[0],r[0]+.022,u)
        return v
    look=[(.02,.0,0,0,0),(.14,.55,.05,.12,.02),(.27,.75,-.08,-.10,.02),(.38,-.1,0,0,0),(.52,-.62,.04,-.16,.03),(.66,-.35,.34,.10,-.10),(.78,.12,.10,0,-.02),(.92,0,0,0,0)]
    def idle(u,g):
        y,p,t,d=darts(u,look);b=.010*np.sin(TAU*u*3);return pose((0,-.05+b,0,.0,.05*y,0),(h0[0]-.04+d+b,h0[1]-.05),p,y,t,tail=(.02*np.sin(TAU*u*3),0),g=g)
    if c.get('duck'):return duck(S,c,X,gy,z0,h0,feet,make,pose,darts,out)
    make('idle',6,idle)
    def gait(T,step,duty,lift,drop,lean,bob,sway,reach):
        def f(u,g):
            ft=[]
            for k in(0,1):
                v=(u+.5*k)%1
                if v<duty:s=v/duty;z=step*(1-2*s);y=0;p=.0+.55*ss(.72,1,s)*(1 if step>.3 else .5);y=.10*ss(.72,1,s)
                else:s=(v-duty)/(1-duty);z=-step+2*step*ss(0,1,s)*1.0;y=.10*(1-ss(0,.4,s))+lift*np.sin(np.pi*min(1,s*1.02));p=.55*(1-ss(0,.35,s))+.75*np.sin(np.pi*s)*(1 if s<.7 else 1)*.8-.12*ss(.75,.95,s)*(1-ss(.95,1,s))
                ft.append((z,y,p))
            w=(2*u+.18)%1;hold=.62;hz=bob*(1-2*w/hold) if w<hold else bob*(-1+2*ss(0,1,(w-hold)/(1-hold)))
            up=.018*np.cos(TAU*2*u);side=np.sin(TAU*(u-duty/2+.25));return pose((-.05*side*sway,drop+up,0,lean+.015*np.sin(TAU*2*u),.03*side,.045*sway*side),(h0[0]+reach[0]-(.0 if bob<.05 else .02*np.cos(TAU*2*u)),h0[1]+reach[1]+hz),.03,0,0,feet(ft[0],ft[1]),tail=(.05*np.sin(TAU*2*u+1),-.05*side),g=g)
        make('walk' if duty>.5 else 'run',T,f)
        return 2*step/duty
    strides=dict(walk=gait(.75,c['step'],.62,.26,-.09,.02,.20,1,(-.06,.06)),run=gait(.42,c['run'],.44,.34,-.10,.16,.05,.6,(-.30,.34)))
    # foraging: three pecks, a look, two scratches with one foot, a step back to see, two more pecks
    low=(0,-.20,.02,.50,0,0);G=.04
    def eat(u,g):
        t=u*7;peck=0;Y=0;sc=[0,0];dig=0
        for a,y in((.55,-.10),(1.05,.06),(1.55,.12),(5.0,-.22),(5.5,.02),(6.0,.16)):
            k=np.exp(-((t-a)/.105)**2);peck=max(peck,k);Y+=y*np.exp(-((t-a)/.30)**2)
        down=ss(.05,.45,t)*(1-ss(1.75,2.05,t))+ss(4.35,4.8,t)*(1-ss(6.25,6.7,t));mid=ss(2.5,2.8,t)*(1-ss(3.95,4.25,t));dn=max(down,mid*.72)
        for k,a in((0,2.95),(1,3.45)):sc[k]=ss(a-.10,a,t)*(1-ss(a+.26,a+.40,t))*1.0;dig=max(dig,sc[k])
        body=tuple(np.array(low)*dn);ft=[]
        for k,a in((0,2.95),(1,3.45)):v=np.clip((t-(a-.12))/.5,0,1);z=.34*np.sin(np.pi*ss(0,.35,v)/2)-.86*ss(.32,.62,v)+.52*ss(.62,1,v);y=.22*np.sin(np.pi*ss(0,.32,v))*(v<.32)+.0+.20*np.sin(np.pi*np.clip((v-.62)/.38,0,1));z=z if 0<v<1 else 0;ft.append((z,max(0,y),.5*ss(.4,.62,v)*(1-ss(.75,1,v))))
        hy=.30+.52*(1-peck);by=(gy*0+G+hy*.62 if dn>0 else 0);up=S.n[3][1:];tip=np.array(c['beak'][1:],float)+np.array([-.05,-.05]);dn_t=np.array([G+.50*(1-peck),2.02-.06*peck]);k=ss(0,1,dn);tg=tip*(1-k)+dn_t*k+np.array([.95*mid,-.02*mid]);tg=tg+np.array([0,.55*np.sin(np.pi*k)])*(0<k<1)
        return pose(body,None,(.98+.16*peck)*k*(1-.35*mid),Y+.45*darts(u,[(.05,0),(.30,.6),(.36,-.5),(.62,0)])[0]*(1-k),0,feet(*ft),tail=(-.25*k,0),beak=tg,g=g)
    make('eat',7,eat)
    # preening: the head goes back over the shoulder and works in short strokes, then a shake
    def wash(u,g):
        t=u*6;k=ss(.2,.8,t)*(1-ss(4.6,5.1,t));n=.5+.5*np.sin(TAU*t*2.6);y=1.95*k;sh=np.exp(-((t-5.45)/.22)**2)*np.sin(TAU*t*7);q=np.array([-.22,-.10,.34])*k;b=(0,-.06-.04*k,0,-.04*k,.10*k,.05*k+.10*sh)
        return dict(body=b,np=q+np.array([0,.05,.10])*n*k,ny=(y*.30,y*.30,y*.25),head=(.42*k+.16*n*k,y*.22+.25*sh,.22*k),feet=feet(),tail=(.06*k,.10*sh))
    make('wash',6,wash)
    # sitting: down on the hocks, the neck drawn in, breathing
    def sit(u,g):
        b=.012*np.sin(TAU*u*2);y,=darts(u,[(.03,0),(.30,.35),(.62,-.25),(.90,0)]);return pose((0,-c['belly']+b,0,-.03,0,0),(h0[0]-c['belly']-.16+b,h0[1]-.14),.04,y,0,feet((.08,0,0),(.03,0,0)),tail=(.05,0),g=g)
    make('sit',5,sit)
    return out,strides

def duck(S,c,X,gy,z0,h0,feet,make,pose,darts,out):
    look=[(.03,.0,0,0),(.16,.40,.04,.10),(.30,.62,-.05,-.06),(.44,-.05,0,0),(.60,-.55,.05,-.12),(.74,-.20,.18,.05),(.90,0,0,0)];up=lambda d=0,z=0:(h0[0]+d,h0[1]+z)
    def idle(u,g):
        y,p,t=darts(u,look);b=.012*np.sin(TAU*u*3);wag=.16*np.sin(TAU*u*30)*np.exp(-((u-.52)/.035)**2);return pose((0,-.04+b,0,0,.04*y,0),up(-.10+b,-.03),p,y,t,tail=(.02*np.sin(TAU*u*3),wag),g=g)
    make('idle',6,idle)
    def gait(name,T,step,duty,lift,drop,lean,roll,yaw,z):
        def f(u,g):
            ft=[]
            for k in(0,1):
                v=(u+.5*k)%1
                if v<duty:s=v/duty;q=step*(1-2*s);y=.07*ss(.75,1,s);p=.42*ss(.72,1,s)
                else:s=(v-duty)/(1-duty);q=-step+2*step*ss(0,1,s);y=.07*(1-ss(0,.4,s))+lift*np.sin(np.pi*s);p=.42*(1-ss(0,.35,s))+.55*np.sin(np.pi*s)
                ft.append((q,y,p))
            side=np.sin(TAU*(u-duty/2+.25));a=roll*side;return pose((-.10*side*min(1,roll/.12),drop+.02*np.cos(2*TAU*u),0,lean,yaw*side,a),up(-.02,z+.07*np.sin(2*TAU*u+.6)),.02,-yaw*side*.9,-a*.8,feet(ft[0],ft[1]),tail=(.03,-.16*side),g=g)
        make(name,T,f);return 2*step/duty
    strides=dict(walk=gait('walk',c.get('beat',.70),c['step'],.62,c.get('lift',.18),-.06,.03,c.get('roll',.12),.09*c.get('roll',.12)/.12,0),run=gait('run',.40,c['run'],.50,c.get('lift',.18)+.06,-.08,.10,.10,.09,.25))
    # nibbling in the grass: the bill close to the ground, quick small bites, a step of the head to the side now and then
    def eat(u,g):
        t=u*6;k=ss(.1,.6,t)*(1-ss(4.9,5.5,t));Y,=darts(u,[(.05,0),(.22,.30),(.40,-.18),(.56,-.38),(.72,.12),(.88,0)]);bite=.5+.5*np.sin(TAU*t*4.2);tip=np.array(c['beak'][1:],float)-np.array([.10,.03]);dn=np.array([.07+.13*bite,c['graze']+.06*np.sin(TAU*t*.7)]);tg=tip*(1-k)+dn*k+np.array([.30,.45])*np.sin(np.pi*k)*(0<k<1)
        return pose((0,-.12*k,.02*k,.30*k,.10*Y*k,0),None,.92*k,Y*k,0,feet(),tail=(-.10*k,.05*np.sin(TAU*t*2)*k),beak=tg,g=g)
    make('eat',6,eat)
    def wash(u,g):
        t=u*6;k=ss(.2,.9,t)*(1-ss(4.5,5.1,t));n=.5+.5*np.sin(TAU*t*2.8);y=2.15*k;sh=np.exp(-((t-5.45)/.22)**2)*np.sin(TAU*t*7);q=np.array([-.30,-.05,.55])*k;b=(0,-.05-.04*k,0,-.02*k,.08*k,.05*k+.09*sh)
        return dict(body=b,np=q+np.array([0,.06,.12])*n*k,ny=(y*.30,y*.30,y*.25),head=(.50*k+.18*n*k,y*.20+.25*sh,.20*k),feet=feet(),tail=(.05*k,.22*sh))
    make('wash',6,wash)
    # resting: down in the grass, the bill laid on the back
    def sit(u,g):
        b=.014*np.sin(TAU*u*2);y=2.75;return dict(body=(0,-c['belly']+b,0,.02,0,0),np=np.array([-.62,-.30,.75]),ny=(y*.32,y*.32,y*.22),head=(.30+.02*np.sin(TAU*u*2),y*.14,.10),feet=feet((.10,0,0),(.06,0,0)),tail=(.04,0),_g=g)
    make('sit',5,sit)
    # on the water: the feet paddle behind and below, the body rocks, now and then the bill goes in
    def swim(u,g):
        t=u*6;ft=[]
        for k in(0,1):
            v=(t*1.0+.5*k)%1;back=ss(0,.55,v)*(1-ss(.55,1,v));ft.append((.30-.62*back,.10+.10*(1-back),.15+.75*back))
        y,p,q=darts(u,[(.05,0,0,0),(.20,.45,0,.06),(.42,-.10,0,0),(.86,.30,.02,0),(.97,0,0,0)]);d=ss(.50,.55,u)*(1-ss(.60,.66,u));d2=ss(.68,.72,u)*(1-ss(.76,.81,u));dip=max(d,d2);tip=np.array(c['beak'][1:],float)-np.array([.12,.02]);tg=tip*(1-dip)+np.array(c['dip'])*dip+np.array([.10,.35])*np.sin(np.pi*dip)*(0<dip<1)
        return pose((0,.02*np.sin(TAU*u*3),0,.05*dip+.015*np.sin(TAU*u*3),.03*np.sin(TAU*u*2),.02*np.sin(TAU*u*3+1)),None,p+.85*dip,y*(1-dip),q,feet(ft[0],ft[1]),tail=(.03,.14*np.sin(TAU*t*5)*np.exp(-((u-.84)/.03)**2)),beak=tg,g=g)
    make('swim',6,swim)
    return out,strides

def write(f,S,P,Nn,U,tri,J,W,img,anim,strides,name,c):
    B=bytearray();views=[];accs=[]
    def add(a,typ,target=None,mm=False):
        while len(B)%4:B.append(0)
        v=dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes)
        if target:v['target']=target
        B.extend(a.tobytes());views.append(v);q=dict(bufferView=len(views)-1,componentType={'float32':5126,'uint16':5123,'uint8':5121}[a.dtype.name],count=len(a),type=typ)
        if mm:q['min']=np.atleast_1d(a.min(0)).tolist();q['max']=np.atleast_1d(a.max(0)).tolist()
        accs.append(q);return len(accs)-1
    f4=lambda a:np.asarray(a,np.float32);n=len(S.names);nodes=[dict(name=name,mesh=0,skin=0)]
    for i,k in enumerate(S.names):
        d=dict(name=k,translation=(S.at[i]-(S.at[S.par[i]] if S.par[i]>=0 else 0)).tolist());ch=[q+1 for q in range(n) if S.par[q]==i]
        if ch:d['children']=ch
        nodes.append(d)
    ib=np.tile(np.eye(4),(n,1,1));ib[:,:3,3]=-S.at
    prim=dict(attributes=dict(POSITION=add(f4(P),'VEC3',34962,True),NORMAL=add(f4(Nn),'VEC3',34962),TEXCOORD_0=add(f4(U),'VEC2',34962),JOINTS_0=add(J,'VEC4',34962),WEIGHTS_0=add(f4(W),'VEC4',34962)),indices=add(tri.ravel().astype(np.uint16),'SCALAR',34963),material=0);skin=dict(joints=list(range(1,n+1)),skeleton=1,inverseBindMatrices=add(f4(ib.transpose(0,2,1).reshape(n,16)),'MAT4'))
    A=[]
    for k,(m,poses) in anim.items():
        t=add(f4(np.arange(m+1)/FPS),'SCALAR',mm=True);sm=[];ch=[]
        def track(node,path,v,typ):
            if np.abs(v-v[0]).max()<1e-5 and path=='rotation' and abs(abs(v[0][3])-1)<1e-6:return
            sm.append(dict(input=t,output=add(f4(v),typ)));ch.append(dict(sampler=len(sm)-1,target=dict(node=node,path=path)))
        track(S.ix['body']+1,'translation',np.array([S.at[1]+T for _,T in poses]),'VEC3')
        for b in S.names[1:]:
            q=np.array([quat(R[b]) for R,_ in poses])
            for i in range(1,len(q)):
                if q[i]@q[i-1]<0:q[i]*=-1
            track(S.ix[b]+1,'rotation',q,'VEC4')
        A.append(dict(name=name+'.'+k,samplers=sm,channels=ch))
    while len(B)%4:B.append(0)
    ims=[]
    for data,mime in img:
        views.append(dict(buffer=0,byteOffset=len(B),byteLength=len(data)));B.extend(data);ims.append(dict(mimeType=mime,bufferView=len(views)-1))
        while len(B)%4:B.append(0)
    mat=dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=c['rough']))
    if len(ims)>1:mat['normalTexture']=dict(index=1,scale=c.get('relief',.8))
    g=dict(asset=dict(version='2.0',generator='Meadowlark Ranch tools/yard-birds/rig.py'),scene=0,scenes=[dict(nodes=[0,1])],nodes=nodes,meshes=[dict(name=name,primitives=[prim])],skins=[skin],animations=A,materials=[mat],textures=[dict(source=i,sampler=0) for i in range(len(ims))],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],images=ims,accessors=accs,bufferViews=views,buffers=[dict(byteLength=len(B))])
    s=json.dumps(g,separators=(',',':')).encode();s+=b' '*(-len(s)%4);open(f,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(s)+len(B),len(s),0x4E4F534A)+s+struct.pack('<II',len(B),0x004E4942)+bytes(B))
    H=P[:,1].max()-P[:,1].min();print(name,len(tri),'triangles',len(P),'points',os.path.getsize(f)//1024,'KB','stride in heights',{k:round(v/H,3) for k,v in strides.items()})

if __name__=='__main__':
    key,src,dst=sys.argv[1:4];c=BIRDS[key];j,acc,img=read(src);p=j['meshes'][0]['primitives'][0];a=p['attributes'];P=acc(a['POSITION']).astype(float);U=acc(a['TEXCOORD_0']).astype(float);tri=acc(p['indices']).reshape(-1,3).astype(np.int64)
    P,U,Nn,tri=thin(P,U,tri,c['tris']);S=Bird(c);J,W=S.weights(P,tri);anim,strides=clips(S);write(dst,S,P,Nn,U,tri,J,W,img,anim,strides,key,c)
