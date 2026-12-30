#!/usr/bin/env python3
"""Our own hen: nothing here is anybody else's model or picture. The body is drawn as a row of rings from the tail to the beak, the
folded wings, tail feathers, comb, wattles, legs and claws are set on it, and every single feather is laid on the picture one
after the other, from the tail to the head, as they lie on a real bird: the front ones over the ones behind.

   python3 -I tools/yard-birds/hen.py red|sussex OUT.glb      (then rig.py hen|sussex OUT.glb …)"""
import io,os,sys
import numpy as np
from PIL import Image,ImageFilter
from scipy.interpolate import PchipInterpolator,CubicSpline
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rig import ss
from thin import normals
from unmount import foot,write
C=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
# from the end of the body to the root of the beak: height, forward, half width, up, down
RINGS=np.array([(2.24,-1.46,.03,.03,.03),(2.18,-1.32,.23,.16,.27),(2.06,-1.08,.46,.31,.56),(1.91,-.76,.67,.47,.79),(1.78,-.34,.81,.61,.90),(1.74,.08,.87,.70,.90),(1.81,.50,.81,.72,.82),(2.02,.86,.65,.60,.64),(2.31,1.04,.47,.43,.46),(2.62,1.11,.32,.31,.31),(2.90,1.16,.24,.24,.235),(3.12,1.24,.208,.218,.208),(3.29,1.38,.210,.215,.205),(3.375,1.54,.170,.172,.172),(3.37,1.67,.098,.105,.112),(3.35,1.75,.058,.067,.074)])
COATS={
 'red':dict(body='#7d3a1c',edge='#a4592c',deep='#4a1f10',neck='#a5561f',neckedge='#c97e33',stripe=None,tail='#221c19',tailedge='#3c4a3c',wing='#6f3218',wingdark='#2b1c15',fluff='#8f5430',leg='#c9a24a',beak='#a97b3a'),
 'sussex':dict(body='#e4dccb',edge='#f6f1e6',deep='#b7ab97',neck='#e9e2d3',neckedge='#fbf8f0',stripe='#24211f',tail='#1f1d1e',tailedge='#3a463f',wing='#e0d8c7',wingdark='#4a4541',fluff='#d4cab8',leg='#d8b9a0',beak='#cbb394'),
}
W=2048;PX={}          # the big picture; it is halved at the end
class Paint:
    def __init__(s,seed):s.A=np.zeros((W,W,3));s.H=np.zeros((W,W));s.r=np.random.default_rng(seed);s.shade=.30
    def feather(s,box,cx,cy,ux,uy,L,Wd,col,edge,deep,stripe=None,sharp=.55,lift=1.,wrap=False,rough=.05):
        """One feather in the picture. (cx,cy) its root, (ux,uy) a unit step to its tip in points, L and Wd its length and half width in points."""
        x0,y0,x1,y1=box;r=int(max(L,Wd)*1.25)+4;mx,my=cx+ux*L*.5,cy+uy*L*.5;ax=np.arange(int(mx)-r,int(mx)+r+1);ay=np.arange(int(my)-r,int(my)+r+1);X,Y=np.meshgrid(ax,ay);dx=X-cx;dy=Y-cy;l=(dx*ux+dy*uy)/L;a=(-dx*uy+dy*ux)/Wd
        wd=np.clip(l/.22,0,1)**.55*np.where(l>sharp,np.sqrt(np.clip(1-((l-sharp)/(1-sharp))**2,0,1)),1);d=wd-np.abs(a);px=1/Wd;m=np.clip(d/(2.2*px),0,1)*((l>0)&(l<1));sh=np.clip((np.where((l>-.1)&(l<1.14),np.clip(l/.22,0,1)**.55*np.sqrt(np.clip(1-(np.clip(l-sharp,0,9)/(1.14-sharp))**2,0,1))*1.12,0)-np.abs(a))/.34,0,1)*s.shade
        t=np.abs(a)/np.maximum(.05,wd);rim=ss(.62,.98,np.maximum(t,ss(.70,1.0,l)*1.0));barb=np.sin((l*L-np.abs(a)*Wd*.9)*1.15)*.5+.5;shaft=np.exp(-(a*Wd/1.5)**2)*(1-ss(.75,.95,l));k=s.r.normal(0,rough)
        c=col[None,None]*(1-.18*(1-l)[...,None])+0;c=c+(deep-c)*(.42*(1-ss(.05,.55,l)))[...,None]
        if stripe is not None:q=np.exp(-(a/ .52)**4)*ss(.02,.2,l)*(1-ss(.70,.92,l));c=c+(stripe-c)*q[...,None]
        c=c+(edge-c)*(rim*s.r.uniform(.30,.70))[...,None];c=c*(1+k)*(.93+.12*barb)[...,None]*(1+.16*shaft)[...,None]
        if wrap:Y=(Y-y0)%(y1-y0)+y0
        ok=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1);X=X[ok];Y=Y[ok];m=m[ok];sh=sh[ok];s.A[Y,X]*=(1-sh*(1-m))[:,None];s.A[Y,X]=s.A[Y,X]*(1-m)[:,None]+c[ok]*m[:,None]
        h=(np.sqrt(np.clip(1-a*a*.8,0,1))*.5+.5*l+.10*barb*.35+.25*shaft)[ok]*lift;s.H[Y,X]=s.H[Y,X]*(1-m)+(h+0)*m
def body(n=108,m=48):
    k=np.r_[0,np.cumsum(np.hypot(np.diff(RINGS[:,0]),np.diff(RINGS[:,1])))];L=k[-1];y=CubicSpline(k,RINGS[:,0]);z=CubicSpline(k,RINGS[:,1]);f=[PchipInterpolator(k,RINGS[:,i]) for i in(2,3,4)];s=np.linspace(0,1,n)**.92*L;s[0]=0
    def at(s,th,out=0):
        """th 0 below, pi above, going up the bird's left side (+x)."""
        s=np.asarray(s,float);th=np.asarray(th,float);ty=y(s,1);tz=z(s,1);q=np.hypot(ty,tz);ty,tz=ty/q,tz/q;ny,nz=tz,-ty;w,u,d=(g(s) for g in f);c=-np.cos(th);sn=np.sin(th);e=.90;cc=np.sign(c)*np.abs(c)**e;sc=np.sign(sn)*np.abs(sn)**e
        cape=.045*ss(2.35,2.62,s)*(1-ss(2.62,3.0,s))*0+.05*np.exp(-((s-2.55)/.16)**2)*ss(.2,.7,th/np.pi*2-0)*(np.abs(th/np.pi-1)<.72);keel=.05*np.exp(-(sn/.35)**2)*(c<0)*np.exp(-((s-1.9)/.6)**2)
        r=out+cape;hh=np.where(cc>0,u,d);return np.stack([(w+r)*sc,y(s)+ny*((hh+r+keel)*cc),z(s)+nz*((hh+r+keel)*cc)],-1)
    return at,s,L,f
def main(coat,dst):
    c={k:(C(v) if v else None) for k,v in COATS[coat].items()};G=Paint(4 if coat=='red' else 9);r=G.r;at,S,L,f=body();P=[];U=[];F=[];off=lambda:sum(map(len,P))
    def add(p,u,t):o=off();P.append(np.asarray(p,float));U.append(np.asarray(u,float));F.append(np.asarray(t)+o)
    def sheet(n,m,flip=False):
        i,k=np.meshgrid(np.arange(n-1),np.arange(m-1),indexing='ij');q=(i*m+k).ravel();t=np.concatenate([np.c_[q,q+1,q+m],np.c_[q+1,q+m+1,q+m]]);return t[:,[0,2,1]] if flip else t
    # ---- the picture's plan ----
    B=(0,0,2048,1240);WG=(0,1262,1100,1842);TF=[(1124,1262+i*104,1920,1262+i*104+96) for i in range(4)];RED=(1124,1704,1500,2044);LEG=(1524,1704,1800,2044);BK=(1824,1704,2044,1860);EYE=(1824,1884,1984,2044);TH=(0,1864,1100,2044)
    uv=lambda b,a,v:np.stack([(b[0]+3+np.asarray(a)*(b[2]-b[0]-6))/W,(b[1]+3+np.asarray(v)*(b[3]-b[1]-6))/W],-1)
    # ---- body, neck and head in one piece ----
    n,m=len(S),49;th=np.linspace(0,2*np.pi,m);ss_,tt=np.meshgrid(S,th,indexing='ij');add(at(ss_,tt).reshape(-1,3),np.stack([ss_/L,tt/(2*np.pi)*(B[3]-B[1])/W],-1).reshape(-1,2),sheet(n,m))
    # the feathers of the body: rows from the tail to the head
    lx=W/L;hy=B[3];G.A[B[1]:B[3]]=c['deep'];hackle=2.55
    def size(s):
        a=np.interp(s,[0,.6,1.4,2.2,2.55,3.0,3.5,3.8,4.1,4.4],[.40,.36,.30,.24,.46,.38,.26,.14,.085,.06]);b=np.interp(s,[0,.6,1.4,2.2,2.5,2.56,3.0,3.5,3.8,4.1,4.4],[.115,.12,.105,.092,.088,.055,.045,.034,.030,.026,.020]);return a,b
    s=.02;row=0
    while s<L-.02:
        ln,wd=size(s);w,u,d=(float(g(s)) for g in f);per=np.pi*(w+(u+d)/2);cnt=max(8,int(per/(wd*1.42)));neck=ss(2.45,2.70,s)
        for i in range(cnt):
            q=(i+.5*(row%2)+r.uniform(-.16,.16))/cnt;up=1-np.abs(q-.5)*2;lw=ln*(1+.25*up*(1-neck))*r.uniform(.9,1.1);k=neck if s<L-.65 else 1
            col=c['body']+(c['neck']-c['body'])*k;ed=c['edge']+(c['neckedge']-c['edge'])*k;low=1-ss(.12,.34,up);col=col+(c['fluff']-col)*low*(1-k)*.8;col=col*(1-.10*up*(1-k));st=c['stripe'] if (k>.5 and s<3.75) else None
            root=s+lw*.45;G.feather(B,root*lx,q*hy,-1,r.normal(0,.10)*.6,lw*lx,wd/per*hy,col,ed,c['deep'] if k<.5 else c['neck']*.62,st,sharp=.42 if k<.5 else .28,wrap=True)
        s+=ln*(.30 if s<2.4 else .24);row+=1
    # the bare face: red skin with small bumps, round the eye down to the wattles
    X,Y=np.meshgrid(np.arange(W),np.arange(B[3]));sv=X/lx;q=np.abs(Y/hy-.5)*2;bump=np.sin(X*.31+3*np.sin(Y*.07))*np.sin(Y*.23+2*np.sin(X*.05));face=ss(L-.72,L-.60,sv+.05*bump*0-.10*ss(.62,.30,q)*0)*ss(.20,.30,q+.03*bump)*(1-ss(.985,1.0,q)*0);face=np.maximum(face,ss(L-.33,L-.26,sv));red=C('#98302a')*(1+.13*bump)[...,None];red=red*(1-.25*ss(.75,1.0,q))[...,None];G.A[:B[3]]=G.A[:B[3]]*(1-face[...,None])+red*face[...,None];G.H[:B[3]]=G.H[:B[3]]*(1-face)+(.5+.35*bump)*face
    lobe=np.exp(-(((sv-(L-.62))/.055)**2+((q-.52)/.085)**2)**2);G.A[:B[3]]=G.A[:B[3]]*(1-.8*lobe[...,None])+C('#a83a30')*.8*lobe[...,None]
    # ---- the folded wings ----
    na,nb=34,17;a=np.linspace(0,1,na);b=np.linspace(-1,1,nb);aa,bb=np.meshgrid(a,b,indexing='ij')
    half=np.interp(aa,[0,.05,.16,.34,.55,.75,.90,1],[.02,.30,.52,.66,.62,.46,.27,.05]);mid=np.interp(aa,[0,.3,.7,1],[1.52,1.60,1.74,1.90]);sw=2.36-aa*2.02;rimw=np.maximum(np.abs(bb),np.maximum(1-aa/.04,(aa-.97)/.03));o=.085*(1-ss(.55,1.0,rimw))*(1-.35*aa)+.030-.075*ss(.93,1.0,rimw)
    for side in(1,-1):
        t=mid+bb*half;p=at(sw,t,o).reshape(-1,3);p[:,0]*=side;add(p,uv(WG,aa,(1-bb)/2).reshape(-1,2),sheet(na,nb,side<0))
    x0,y0,x1,y1=WG;ww=x1-x0;wh=y1-y0;G.A[y0:y1,x0:x1]=c['wing']*.6
    for i in range(9):      # the flight feathers, the lowest first
        v=1-.06-.098*i;dark=c['wingdark']+(c['wing']-c['wingdark'])*min(1,.45+i*.14);G.feather(WG,x0+ww*(.30+.012*i),y0+wh*(v-.02*i*0),.996,-.085,ww*(.70-.015*i),wh*.066,dark,dark+(c['edge']-dark)*.55,dark*.6,sharp=.80,lift=1.4)
    for j,(xa,ln,wd,cnt,lo,hi) in enumerate([(.36,.30,.060,11,.10,.95),(.26,.24,.056,12,.06,.95),(.17,.19,.052,13,.04,.96),(.10,.16,.048,14,.02,.98),(.04,.13,.044,15,.0,1),(-.01,.11,.040,16,.0,1),(-.05,.10,.038,17,.0,1)]):
        for i in range(cnt):v=lo+(hi-lo)*(i+.5*(j%2)+.25)/cnt;G.feather(WG,x0+ww*(xa+r.uniform(-.008,.008)+.05*(1-v)),y0+wh*v,.995,r.normal(-.05,.05),ww*ln*r.uniform(.94,1.06),wh*wd,c['wing'],c['edge'],c['deep'],sharp=.5,lift=1.2)
    # ---- the tail: two rows of broad feathers like a steep roof ----
    for i,bx in enumerate(TF):
        G.A[bx[1]:bx[3],bx[0]:bx[2]]=c['tail'];X,Y=np.meshgrid(np.arange(bx[2]-bx[0]),np.arange(bx[3]-bx[1]));a_=(Y/(bx[3]-bx[1])-.5)*2;l_=X/(bx[2]-bx[0]);barb=np.sin((X-np.abs(a_)*48)*.9);k=.86+.12*barb+.22*np.exp(-(a_/.045)**2);sheen=np.exp(-((np.abs(a_)-.45)/.3)**2)*.55*(.4+.6*l_);q=c['tail'][None,None]*(1-sheen[...,None])+c['tailedge']*sheen[...,None]
        if i>=2:q=q+(c['body']*.8-q)*(np.clip(1-l_*1.7,0,1)*.9)[...,None]
        G.A[bx[1]:bx[3],bx[0]:bx[2]]=q*k[...,None]*(1+r.normal(0,.05));G.H[bx[1]:bx[3],bx[0]:bx[2]]=.5+.3*np.exp(-(a_/.06)**2)+.12*barb*.4
    def blade(root,d,nrm,ln,wd,bend,pic,flip):
        d=d/np.linalg.norm(d);sd=np.cross(d,nrm);sd/=np.linalg.norm(sd);nn=np.cross(sd,d);q=[];u=[]
        for i,l in enumerate([0,.15,.32,.5,.66,.78,.87,.93,.97,1]):
            w=wd*(.42+.58*min(1,l/.45))*(max(0,1-((l-.66)/.34)**2.6)**.5 if l>.66 else 1);w=max(w,.012)
            for k in(-1,-.5,0,.5,1):q.append(root+d*l*ln+nn*(bend*l*l*ln-.10*wd*k*k*4*.25)+sd*w*k);u.append((l,(k+1)/2))
        add(q,uv(pic,*np.array(u).T),sheet(10,5,flip))
    for layer,(cnt,ln,wd,h0) in enumerate([(7,1.06,.150,0.),(6,.80,.135,.02),(6,.52,.125,.05)]):
        for side in(1,-1):
            for i in range(cnt):
                k=i/(cnt-1);el=np.radians(66-58*k-(3*layer));lean=.03+.44*k;d=np.array([side*np.sin(lean)*.62,np.sin(el),-np.cos(el)]);nrm=np.array([side*np.cos(lean*.7),.30*np.cos(el)+.15,.30*np.sin(el)]);root=np.array([side*(.008+.15*k+.02*layer),2.26-.36*k+h0,-1.06-.05*np.sin(np.pi*k)+.13*layer]);blade(root,d,nrm,ln*(1-.20*abs(k-.25))*r.uniform(.96,1.04),wd,-.05,TF[(i+layer)%2+(2 if layer else 0)],side<0)
    # ---- thighs, shanks and feet ----
    x0,y0,x1,y1=TH;G.A[y0:y1,x0:x1]=c['fluff']*.7
    for j in range(17):
        for i in range(12):G.feather(TH,x0+(x1-x0)*(-.09+j*.062),y0+(y1-y0)*((i+.5*(j%2))/12),1,r.normal(0,.06),150,11,c['fluff'],c['edge'],c['deep'],sharp=.45,wrap=True)
    for side in(1,-1):
        q=[];u=[];ks=np.linspace(0,1,12);A0=np.array([.36*side,1.36,-.08]);B0=np.array([.34*side,.70,-.26])
        for i,k in enumerate(ks):
            p=A0+(B0-A0)*k;rx_=np.interp(k,[0,.25,.6,.88,1],[.30,.33,.22,.095,.052]);rz_=np.interp(k,[0,.25,.6,.88,1],[.42,.43,.27,.108,.058])
            for g in np.linspace(0,2*np.pi,15):q.append(p+[rx_*np.cos(g),0,rz_*np.sin(g)]);u.append((k,g/(2*np.pi)))
        add(q,uv(TH,*np.array(u).T),sheet(12,15,True))
        p,v,t=foot(side,.62,.058,(.74,.044,.056),web=False);add(p+[.34*side,0,-.10],uv(LEG,v[:,0],v[:,1]*2),t)
    # the shank leans: its upper end meets the hock
    for k in(-1,-3):p=P[k];h=ss(.10,.74,p[:,1]);p[:,2]-=.17*h
    x0,y0,x1,y1=LEG;X,Y=np.meshgrid(np.arange(x1-x0),np.arange(y1-y0));sc=np.abs(np.sin(Y*.20))**.5*(.75+.25*np.abs(np.sin(X*.09+np.floor(Y*.0637)*1.3)));G.A[y0:y1,x0:x1]=c['leg']*(.62+.42*sc)[...,None];G.H[y0:y1,x0:x1]=sc
    # ---- comb, wattles, beak and eyes ----
    x0,y0,x1,y1=RED;X,Y=np.meshgrid(np.arange(x1-x0),np.arange(y1-y0));b_=np.sin(X*.33+3*np.sin(Y*.09))*np.sin(Y*.29+2*np.sin(X*.06));G.A[y0:y1,x0:x1]=C('#a42a25')*(1+.15*b_+.12*(1-Y/(y1-y0)))[...,None];G.H[y0:y1,x0:x1]=.5+.4*b_
    top=at(np.linspace(L-.62,L-.10,41),np.full(41,np.pi));nu=41;nv=7
    for side in(1,-1):
        q=[];u=[]
        for i in range(nu):
            k=i/(nu-1);pt=k*5;tooth=1-abs((pt%1)*2-1);env=np.interp(k,[0,.12,.40,.75,1],[.05,.55,1,.72,.10]);h=(.135+.125*np.sin(np.pi/2*tooth)**1.1)*env*1.12
            for g in range(nv):v=g/(nv-1);q.append(top[i]+[side*(.046*(1-v**1.6)+.006)*(.55+.45*env),-.03+v*h,-.35*v*h]);u.append((k,v))
        add(q,uv(RED,*np.array(u).T),sheet(nu,nv,side<0))
    for side in(1,-1):      # a wattle on each side: a flat drop
        q=[];u=[];o0=np.array([.052*side,3.275,1.635])
        for i,k in enumerate(np.linspace(0,1,10)):
            w=.012+.085*np.sin(np.pi*min(1,k*.92+.05))**.8;t_=.020*np.sin(np.pi*min(1,k*.9+.08))+.004
            for g in np.linspace(0,2*np.pi,11):q.append(o0+[side*(t_*np.cos(g)+.022*k),-.27*k,-.02*k+w*np.sin(g)*(.95)]);u.append((g/(2*np.pi),k))
        add(q,uv(RED,*np.array(u).T),sheet(10,11,False))
    x0,y0,x1,y1=BK;X,Y=np.meshgrid(np.arange(x1-x0),np.arange(y1-y0));G.A[y0:y1,x0:x1]=c['beak']*(1.12-.45*X/(x1-x0)+.05*np.sin(Y*.4))[...,None]
    for up in(1,0):         # the beak in two halves
        q=[];u=[];nr=11
        for i,k in enumerate(np.linspace(0,1,nr)):
            if up:w=.074*(1-k)**.62+.002;cy=3.370-.02*k-.115*k**2.1;cz=1.695+.285*k;hu=.070*(1-k)**.7+.003;hd=.012
            else:w=.058*(1-k)**.7+.002;cy=3.315-.005*k-.02*k*k;cz=1.695+.215*k;hu=.020;hd=.036*(1-k)**.8+.002
            for g in np.linspace(0,2*np.pi,13):sg=np.sin(g);q.append([w*np.cos(g),cy+(hu if sg>0 else hd)*sg,cz]);u.append((k,g/(2*np.pi)))
        add(q,uv(BK,*np.array(u).T),sheet(nr,13,True))
    x0,y0,x1,y1=EYE;X,Y=np.meshgrid((np.arange(x1-x0)-79.5)/80,(np.arange(y1-y0)-79.5)/80);R=np.hypot(X,Y);e=C('#c4701f')[None,None]*(1.05-.4*R+.12*np.sin(np.arctan2(Y,X)*22))[...,None];e=np.where((R<.44)[...,None],C('#0b0908'),e);e=np.where((R>.80)[...,None],C('#3a120d'),e);e=np.where((np.hypot(X+.26,Y+.28)<.13)[...,None],C('#f4efe6'),e);G.A[y0:y1,x0:x1]=e;G.H[y0:y1,x0:x1]=.5
    for side in(1,-1):
        ce=at(L-.44,np.pi*.60 if side>0 else np.pi*1.40);nrm=np.array([side*.97,.12,.22]);nrm/=np.linalg.norm(nrm);ax=np.cross([0,1,0],nrm);ax/=np.linalg.norm(ax);ay=np.cross(nrm,ax);q=[];u=[]
        for i,k in enumerate(np.linspace(0,1,6)):
            for g in np.linspace(0,2*np.pi,15):rr=.047*np.sin(k*1.35);q.append(ce+ax*rr*np.cos(g)+ay*rr*np.sin(g)+nrm*(.030*np.cos(k*1.35)-.006));u.append((.5+.5*k*np.cos(g),.5-.5*k*np.sin(g)))
        add(q,uv(EYE,*np.array(u).T),sheet(6,15,False))
    P=np.concatenate(P);U=np.concatenate(U);F=np.concatenate(F);g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);F=F[np.linalg.norm(g,axis=1)>1e-9]
    # ---- the two pictures: the colours, and the relief of the feathers ----
    A=np.clip(G.A,0,1);im=Image.fromarray((A*255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS);h=np.asarray(Image.fromarray((np.clip(G.H/1.8,0,1)*255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)),float)/255*1.8
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*1.5;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*1.5;N=np.stack([-gx,gy,np.ones_like(gx)],-1);N/=np.linalg.norm(N,axis=2,keepdims=True);nm=Image.fromarray(((N*.5+.5)*255).astype(np.uint8))
    a=io.BytesIO();im.save(a,'JPEG',quality=91,subsampling=0);b=io.BytesIO();nm.save(b,'JPEG',quality=86,subsampling=0);write(dst,'hen',P,normals(P,F),U,F,a.getvalue(),b.getvalue());print(coat,len(F),'triangles',len(P),'points',len(a.getvalue())//1024,len(b.getvalue())//1024,'KB; from',P.min(0).round(2),'to',P.max(0).round(2));im.save(dst.replace('.glb','.png'))
if __name__=='__main__':main(*sys.argv[1:3])
