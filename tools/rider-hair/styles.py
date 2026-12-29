"""The styles themselves. Each gets an empty Style and whether a helmet is worn (then the hair is tied low, below its rim)."""
import sys
import numpy as np
from locks import *
B=sys.modules['__main__']
V=B.V;UP=B.UP;S=B.S;CENTRE=B.CENTRE;rng=B.rng;over=B.over;root=B.root;hang=B.hang;hairline=B.hairline
TIE=V(0,1.808,-.128);NAPE=V(0,1.676,-.112)
J=lambda s:rng.uniform(-s,s)
def rows(p,chain,start=0.):
    """the lock hangs on one chain from metre `start` of its length on"""
    l=along(p);return np.stack([np.full(len(p),chain),np.full(len(p),chain),np.zeros(len(p)),np.maximum(l-start,0)],1)
def tuft(st,p0,d,out,chain,at,size=1.,n=7,curl_=0.):
    """the loose end below a tie"""
    d=unit(d)
    for i in range(n):
        a=i/n*2*np.pi;side=np.cross(d,unit(out));f=unit(d+(unit(out)*np.sin(a)+side*np.cos(a))*.20);L=(.055+J(.010))*size;q=p0+(unit(out)*np.sin(a)+side*np.cos(a))*.0035*size+f*np.linspace(0,L,10)[:,None]+d*(np.linspace(0,1,10)**2*L*.12)[:,None]
        k=len(q);tube(st.m,q,out,.012*size*taper(k,.8,.3,.35,.06),.008*size*taper(k,.8,.3,.35,.06),np.stack([np.full(k,chain),np.full(k,chain),np.zeros(k),at+along(q)],1),sides=6,seed=st.next())
def tail(st,start,d0,length,front=None,off=.022,room=.020,grav=.45,lean=.75,**k):
    p=hang(start,d0,length,off,grav=grav,front=front,room=room,lean=lean);p=resample(p,step=.0054);c=st.chain(resample(p,n=8),front=int(front or -1),**k);return p,c
def comb(st,goals,part=None,hat=False,n=50,high=.010,thick=.0062,back=True,wide=0,fan=0):
    """hair drawn over the head to where it is tied: a skin, and locks on it that all run together there"""
    st.cap(part,off=.0035 if hat else .0050,goal=goals);goals=[np.asarray(g,float) for g in goals]
    lines=[]
    for s in((-1,1) if len(goals)>1 or part is not None else (0,)):
        mine=[g for g in goals if s==0 or np.sign(g[0])==s or abs(g[0])<.01][0]
        az=np.linspace(.05,np.pi-.05,n)*s if s else np.linspace(-np.pi,np.pi,2*n,endpoint=False)
        for a in az:lines.append((root(a+J(.02),.035),mine,0))
        if part is not None:
            for t in np.linspace(.0,1,int(n*.95)):   # from the parting, front to back
                e=.76+t*2.78;q=S.at(0 if e<np.pi/2 else np.pi,e if e<np.pi/2 else np.pi-e,.002);q=q+V(part+s*.0035,0,0);lines.append((q,mine,1))
    # Tied at one side: seen from there the locks come in evenly from all round, so that none of the far ones bunch together.
    g=goals[0];o=unit(g-CENTRE);x=unit(np.cross(o,V(0,1,0)));y=np.cross(o,x)
    for f in np.linspace(0,2*np.pi,fan,endpoint=False):
        d=x*np.cos(f)+y*np.sin(f);last=None
        for th in np.linspace(.25,2.95,90):
            r=o*np.cos(th)+d*np.sin(th);a,e=np.arctan2(r[0],r[2]),np.arcsin(r[1])
            if e<float(hairline(a))+.03:break
            last=(a,e)
        if last:lines.append((S.at(*last,.002),g,0))
    for a,b,kind in lines:
        L=np.linalg.norm(a-b)
        if L<.018:continue
        k=max(8,int(L/.009));t=np.linspace(0,1,k);H=(.55 if hat else 1)*high*rng.uniform(.8,1.15);p=over(a,b,0,0,n=k,bow=J(.05));p=p+unit(p-CENTRE)*(.0016+.0036*smooth(0,.07,t)+(H-.0052)*smooth(.06,.75,t)+(0 if hat else .0022*rng.uniform(0,1.4))*np.sin(np.pi*t))[:,None]
        r=p-CENTRE;az_=np.arctan2(r[:,0],r[:,2]);el_=np.arcsin(r[:,1]/np.linalg.norm(r,axis=1))
        if np.any((el_<hairline(az_)-.03)&(np.abs(az_)<1.25)):continue   # the short way to a low knot would lead across her face
        w=(.017+.004*kind)*(1+wide*smooth(.12,.24,L)*np.sin(np.pi*t))*(1-.42*t)*(.45+.55*smooth(0,.16,t))*rng.uniform(.85,1.2);h=thick*(.35+.65*smooth(0,.3,t))*(1-.1*t)*(.7 if hat else 1);st.lock(p,w,h,cup=.12,sides=8,lift=.002+.012*smooth(0,.25,t))
def baby(st,n=16):
    """short hairs at the temples and the nape"""
    for i in range(int(n*.7)):
        s=-1 if i%2 else 1;a=s*rng.uniform(.95,1.35);q=root(a,-.004,.0015);d=unit(V(s*.2,-1,.15 if i<n*.6 else -.35));L=rng.uniform(.018,.034);p=q+d*np.linspace(0,L,7)[:,None];p=B.head_out(p,.0012);k=len(p);st.lock(p,.0022*taper(k,.6,.2,.3,.03),.0012*taper(k,.6,.2,.3,.03),sides=5,lift=.006)

# ---- tied back ------------------------------------------------------------------------------------
def crownless(st,hat):return NAPE if hat else TIE
def braid(st,hat):
    a=crownless(st,hat);p,c=tail(st,a+V(0,0,-.012),V(0,.05,-1) if not hat else V(0,-.7,-.7),.40 if not hat else .33,drag=.9,stiff=.35)
    k=len(p);w=.049*(1-.42*np.linspace(0,1,k))*(.62+.38*smooth(0,.10,np.linspace(0,1,k)));plait(st.m,p,V(0,.15,-1),w,rows(p,c),seed=st.next());st.tie(a+V(0,-.002,-.006),V(0,.2,-1) if not hat else V(0,-.7,-.7),.0125,.012)
    st.tie(p[-1],p[-1]-p[-3],.0095,.012,rows(p,c)[-1]);tuft(st,p[-1],p[-1]-p[-3],V(0,0,-1),c,along(p)[-1],1.0)
def fishtail(st,hat):
    a=crownless(st,hat);p,c=tail(st,a+V(0,0,-.012),V(0,.05,-1) if not hat else V(0,-.7,-.7),.40 if not hat else .33,drag=.9,stiff=.35)
    k=len(p);l=along(p);t,N,X=frames(p,V(0,.15,-1));W=lambda x:np.interp(x,l,.052*(1-.40*np.linspace(0,1,k))*(.6+.4*smooth(0,.1,np.linspace(0,1,k))))
    at=lambda x,f:np.array([np.interp(x,l,f[:,j]) for j in range(3)])
    tube(st.m,p,V(0,0,-1),W(l)*.72,W(l)*.40,rows(p,c),seed=st.next())
    for i,s0 in enumerate(np.arange(.004,l[-1]-.012,.0070)):
        s=1 if i%2 else -1;q=[]
        for u in np.linspace(0,1,8):x=s0+u*W(s0)*.70;w=W(x);q.append(at(x,p)+at(x,X)*s*w*(.52*np.cos(u*np.pi*.56))+at(x,N)*w*(.02+.30*np.sin(u*np.pi*.62)))
        q=np.array(q);kk=len(q);where=np.stack([np.full(kk,c)]*2+[np.zeros(kk),s0+np.linspace(0,1,kk)*W(s0)*.70],1);tube(st.m,q,N[min(k-1,int(s0/l[-1]*k))],.0125*taper(kk,.7,.3,.7,.5),.0075*taper(kk,.7,.3,.7,.5),where,sides=6,seed=st.next(),lift=.016)
    st.tie(a+V(0,-.002,-.006),V(0,.2,-1) if not hat else V(0,-.7,-.7),.0125,.012);st.tie(p[-1],p[-1]-p[-3],.0095,.012,rows(p,c)[-1]);tuft(st,p[-1],p[-1]-p[-3],V(0,0,-1),c,l[-1],1.05)
def curlypony(st,hat):
    a=crownless(st,hat);p,c=tail(st,a+V(0,0,-.012),V(0,.15,-1) if not hat else V(0,-.7,-.7),.29,drag=1.0,stiff=.22);st.tie(a+V(0,-.002,-.006),V(0,.2,-1) if not hat else V(0,-.7,-.7),.0125,.012)
    for i in range(30):
        g=i/30*2*np.pi*2.4;R=.011+.028*np.sqrt((i+.5)/30);L=rng.uniform(.62,1.02);q=resample(p[:max(8,int(len(p)*L))],step=.0055);t,N,X=frames(q,V(0,.15,-1));l=along(q);s=smooth(0,.07,l)*R*(1+.25*np.sin(l*20+i));core=q+X*(np.cos(g)*s)[:,None]+N*(np.sin(g)*s)[:,None];z=curl(core,V(0,.15,-1),rng.uniform(.0060,.0090),rng.uniform(.026,.036),phase=J(3),hand=1 if i%2 else -1);k=len(z)
        tube(st.m,z,core-z+1e-6 if False else V(0,.15,-1),.0085*taper(k,.7,.15,.7,.25),.0052*taper(k,.7,.15,.7,.25),rows(q,c),sides=6,seed=st.next(),lift=.018)
def buns(st,hat):
    goals=[V(s*.062,1.826,-.052) if not hat else S.at(s*(np.pi-.40),-.50,.010) for s in(-1,1)];comb(st,goals,part=0.,hat=hat)
    for g in goals:wound(st,g,unit(g-CENTRE)+(UP*.25 if not hat else -UP*.1),.031 if not hat else .021)
    baby(st)
def wound(st,at,axis,R,plaited=False,turns=2.6):
    """a rope wound round itself"""
    n=150 if plaited else 110;axis=unit(axis);x=unit(np.cross(axis,UP+V(.01,0,0)));y=np.cross(axis,x);t=np.linspace(0,1,n);r=R*(1-.80*t);th=R*(.74-.18*t);f=t*turns*2*np.pi;p=at+axis*(R*.42+R*.80*t)[:,None]+x*(np.cos(f)*r)[:,None]+y*(np.sin(f)*r)[:,None]
    w=th*2*.80*(.35+.65*smooth(0,.08,t))*(1-.6*smooth(.86,1,t))
    if plaited:plait(st.m,p,axis,w*1.05,np.zeros((n,4)),seed=st.next(),sides=7,pitch=1.5)
    else:
        for j in range(3):  # three strands of the rope
            g=f*1.0+j*2*np.pi/3+t*9;q=p+(axis*np.sin(g)[:,None]+(x*np.cos(f)[:,None]+y*np.sin(f)[:,None])*np.cos(g)[:,None])*(w*.20)[:,None];tube(st.m,q,axis,w*.72,w*.62,np.zeros((n,4)),sides=8,seed=st.next())
    m=at+axis*R*.45;ball=np.stack([m-axis*R*.5*(1-k)+axis*R*.72*k for k in np.linspace(0,1,8)]);tube(st.m,ball,x,2*R*np.array([.5,.95,1.05,1.,.9,.72,.45,.1]),2*R*np.array([.5,.95,1.05,1.,.9,.72,.45,.1]),np.zeros((8,4)),sides=12,seed=st.next(),lift=.010)
def lowbun(st,hat):
    g=V(0,1.708,-.122) if not hat else V(0,1.674,-.094);comb(st,[g],hat=hat,high=.011);wound(st,g+V(0,-.004,.002),V(0,-.25,-1),.036 if not hat else .024,plaited=True,turns=2.2);baby(st)
def twinbraids(st,hat):
    goals=[V(s*.076,1.688,-.040) if not hat else V(s*.074,1.678,-.044) for s in(-1,1)];comb(st,goals,part=0.,hat=hat)
    for g in goals:
        s=np.sign(g[0]);p,c=tail(st,g+V(s*.005,-.004,.004),V(s*.12,-1,.45),.33,front=1.,off=.012,room=.017,lean=1.5,drag=.8,stiff=.30);k=len(p);t=np.linspace(0,1,k);out=np.stack([np.full(k,s*.9),np.zeros(k),.25+1.0*smooth(.15,.6,t)],1)
        plait(st.m,p,out,.037*(1-.36*t)*(.66+.34*smooth(0,.10,t)),rows(p,c),seed=st.next());st.tie(p[-1],p[-1]-p[-3],.0082,.011,rows(p,c)[-1]);tuft(st,p[-1],p[-1]-p[-3],out[-1],c,along(p)[-1],.9)
    baby(st)
def sidebraid(st,hat):
    g=V(.050,1.688,-.088) if not hat else V(.050,1.676,-.092);comb(st,[g],hat=hat,high=.011,n=40,wide=.35,fan=110);p,c=tail(st,g+V(.006,-.004,-.004),V(.7,-1,.35),.36,front=1.,off=.014,room=.021,lean=1.7,drag=.8,stiff=.30);k=len(p);t=np.linspace(0,1,k);out=np.stack([np.full(k,.9),np.zeros(k),-.3+1.5*smooth(.1,.5,t)],1)
    plait(st.m,p,out,.050*(1-.38*t)*(.66+.34*smooth(0,.10,t)),rows(p,c),seed=st.next());st.tie(p[-1],p[-1]-p[-3],.0095,.012,rows(p,c)[-1]);tuft(st,p[-1],p[-1]-p[-3],out[-1],c,along(p)[-1],1.05);baby(st)
def crownbraid(st,hat):
    if hat:return lowbun(st,hat)
    g=V(0,1.712,-.120);comb(st,[g],hat=False,high=.009);f=np.linspace(-np.pi*.985,np.pi*.985,150);el=np.interp(np.abs(f),[0,.8,1.6,2.4,np.pi],[1.02,.90,.62,.34,.20]);p=S.at(f,el,.015);p=resample(p,n=170);plait(st.m,p,p-CENTRE,np.full(len(p),.034),np.zeros((len(p),4)),seed=st.next(),sides=8);baby(st)

# ---- open -----------------------------------------------------------------------------------------
def curtain(st,length,low=1.715,ears=True,off=.011,**k):
    """the chains that open hair hangs on: eight lines round her head, from where hair leaves it"""
    names=[-2.75,-2.1,-1.55,-1.18,1.18,1.55,2.1,2.75];ids=[]
    for a in names:
        fr=1. if abs(a)<1.72 else -1.;p=B.path(S.at(a,.6,.003),a,length+.10,off,front=fr if length>=.2 else None,ears=ears);p=resample(p[p[:,1]<low],step=.004);ids.append(st.chain(resample(p,n=max(3,min(9,int(along(p)[-1]/.042)+1))),front=int(fr),**k))
    return np.array(names),ids
def shares(p,A,ids,top=1.715):
    """which two of the chains round her head a lock belongs to, and how far down it is"""
    az,_=B.dirs(p[-max(3,len(p)//3):]);a0=np.arctan2(np.sin(az).mean(),np.cos(az).mean());k=int(np.searchsorted(A,a0))%len(A);i=(k-1)%len(A);w=((a0-A[i])%(2*np.pi))/((A[k]-A[i])%(2*np.pi));l=along(p);over_=np.where(p[:,1]>=top)[0];l0=l[over_[-1]] if len(over_) else 0.;n=len(p);return np.stack([np.full(n,ids[i]),np.full(n,ids[k]),np.full(n,w),np.maximum(l-l0,0)],1)
def fall(st,hat,length,part=.018,wave=0.,pitch=.11,vol=1.,width=.024,thick=.0080,ends=.12,jag=.10,n=(26,20,16),front=1.,lift0=0.,skip=lambda a,row:False,curls=None,drag=1.05,tuck=False,cut=None,ring=.46,stiff=None):
    """open hair: rows of locks from the parting, from half way down and from the nape; the lower ones lie underneath"""
    st.cap(part,off=.0035 if hat else .0055)
    A,ids=curtain(st,length,ears=not tuck,drag=drag,stiff=stiff or (.30 if length>.2 else .30),ease=.60)
    where=lambda p:shares(p,A,ids)
    def one(q,ang,L,off,w,h,row,margin=.05):
        fr=None if length<.22 else (1. if abs(ang)<1.72 else -1.)*front
        p=B.path(q,ang,L+(.05 if cut else 0),off,front=fr,margin=margin,ears=not tuck)
        if cut:low_=np.interp(abs(ang),[1.1,2.2,np.pi],cut)+J(.0035);p=p[:max(6,int(np.sum(p[:,1]>low_)))]
        p=resample(p,step=(.0125 if row in(0,3) else .0145) if curls is None else .0068);l=along(p);k=len(p);t=l/l[-1];wh=where(p);out=p-CENTRE*[1,0,1]-UP*p[:,1:2]+UP*(np.clip(p[:,1:2]-1.742,0,1));z=p
        if wave:tt,N,X=frames(p,out);ph=J(.7)+l*2*np.pi/pitch;a=wave*smooth(.05,.16,l);z=p+X*(np.sin(ph)*a)[:,None]+N*(np.cos(ph)*a*.55)[:,None]
        if curls:z=curl(p,out,curls[0]*rng.uniform(.75,1.2),curls[1]*rng.uniform(.85,1.2),phase=J(3),hand=1 if rng.random()<.5 else -1,grow=.35)
        prof=taper(k,.55,.18,.62,ends);st.lock(z,w*prof,h*prof,wh,out=out,cup=0. if curls else .16,sides=(8 if row==0 else 5 if row==3 else 6) if curls is None else 5,lift=.003+.014*smooth(0,.03,l))
    half=.62 if hat else 1.
    # row 1: from the parting
    for s in(-1,1):
        for i in range(n[0]):
            t=(i+.5)/n[0];e=.72+t*1.86;q=S.at(0 if e<np.pi/2 else np.pi,e if e<np.pi/2 else np.pi-e,.0025)+V((part or 0)*(1-smooth(.8,1.1,t))+s*.0025,0,0);ang=np.interp(t,[0,.20,.42,.68,1],[1.14,1.30,1.58,2.10,2.98])*s
            if skip(ang,0):continue
            one(q,ang,(length+.105)*(1+J(jag)),.0140*vol*half*rng.uniform(.8,1.1),width*rng.uniform(.85,1.2),thick*rng.uniform(.85,1.2),0,margin=.02+.10*t+J(.02))
    # row 2: a ring half way down; row 3: the nape and behind the ears
    for i in range(n[1]):
        a=np.interp(i/(n[1]-1),[0,1],[-np.pi+.05,np.pi-.05]);a=np.sign(a)*max(abs(a),1.14)
        if skip(a,1):continue
        q=S.at(a,max(ring,float(hairline(a))+.10),.003);one(q,a,length*(1+J(jag))+.035,.0085*vol*half,width*rng.uniform(.8,1.2),thick*rng.uniform(.8,1.1),1)
    for i in range(n[2]):
        a=np.interp(i/(n[2]-1),[0,1],[1.75,2*np.pi-1.75]);a=(a+np.pi)%(2*np.pi)-np.pi;q=S.at(a,float(hairline(a))+.10,.0025);one(q,a,length*.90*(1+J(jag))-.02,.0045*vol,width*rng.uniform(.8,1.1),thick*.9,2)
    # single thin locks, so that the edge is not smooth like clay
    if curls is None:
        for i in range(26 if not hat else 12):
            a=rng.uniform(1.16,np.pi)*(1 if i%2 else -1);q=S.at(a,rng.uniform(.40,1.05),.0035)
            if skip(a,3):continue
            one(q,a,length*rng.uniform(.86,1.05)+.04,.0165*vol*half,.0055,.0032,3)
def long(st,hat):fall(st,hat,.36,wave=.0022,pitch=.19,width=.030,n=(34,26,18))
def waves(st,hat):fall(st,hat,.33,wave=.0085,pitch=.105,vol=1.18,width=.028,part=-.016,n=(32,26,16))
def bob(st,hat):fall(st,hat,.105,part=.020,wave=.0012,pitch=.12,width=.033,thick=.0080,ends=.62,jag=.0,cut=(1.632,1.640,1.646),n=(36,30,22))
def curls(st,hat):fall(st,hat,.21,part=.012,vol=1.7,width=.0115,thick=.0066,curls=(.0105,.034),n=(36,32,22),ends=.35,drag=.95)
def halfup(st,hat):
    fall(st,hat,.33,part=None,wave=.0065,pitch=.12,vol=.92,width=.028,tuck=True,ring=.24,skip=lambda a,row:abs(a)<1.74,n=(0,38,20))
    g=TIE+V(0,-.020,0)
    for i in range(34):
        a=np.interp(i/33,[0,1],[-1.95,1.95]);a0=root(a,.03 if abs(a)<1.3 else .05 if abs(a)<1.62 else .34);p=over(a0,g,.0055,.0135 if not hat else .006,n=16,rise=.002,bow=J(.05));k=len(p);t=np.linspace(0,1,k);st.lock(p,.020*(1-.45*t)*(.5+.5*smooth(0,.16,t)),.0075*(.4+.6*smooth(0,.3,t)),cup=.12,lift=.002+.014*smooth(0,.2,t))
    if not hat:
        p,c=tail(st,g+V(0,0,-.010),V(0,-.8,-.7),.27,off=.017,drag=2.,stiff=.25);st.tie(g+V(0,0,-.006),V(0,.1,-1),.0105,.011)
        for i in range(13):
            f=i/13*2*np.pi;l=along(p);t=l/l[-1];w=(np.cos(f)*V(1,0,0)+np.sin(f)*V(0,.3,-.6))*.014;q=p+w*(smooth(0,.12,t)*(1-.45*smooth(.5,1,t)))[:,None]+V(1,0,0)*(np.sin(l*52+f)*.0045*smooth(.1,.4,t))[:,None];k=len(q);st.lock(q,.015*taper(k,.6,.2,.5,.1),.009*taper(k,.6,.2,.5,.1),rows(p,c),out=V(0,.2,-1))
def boxbraids(st,hat):
    st.cap(None,off=.0022);length=.31;A,ch=curtain(st,length,drag=.85,stiff=.26,ease=.60)
    rings=[(1.40,8),(1.10,15),(.78,20),(.46,20),(.14,18),(-.20,14),(-.46,10)]
    for ri,(el,m) in enumerate(rings):
        for i in range(m):
            a=((i+.5*(ri%2))/m*2*np.pi-np.pi+J(.05)+np.pi)%(2*np.pi)-np.pi
            if el<float(hairline(a))+.05:continue
            q=S.at(a,el,.003);s=np.sign(a) or 1;ang=s*np.interp(abs(a),[0,.6,1.2,1.7,np.pi],[1.24,1.34,1.55,1.95,np.pi]);off=np.interp(ri,[0,6],[.0165,.005])*(.6 if hat else 1);p=B.path(q,ang,(length+max(0,el)*.085)*(1+J(.05)),off,front=1. if abs(ang)<1.72 else -1.,margin=.04+.05*(6-ri)/6+J(.02),room=.006)
            p=resample(p,step=.0056);l=along(p);k=len(p);t=l/l[-1];r=.0120*(1-.32*t)*(1-.7*smooth(.97,1,t));tube(st.m,p,p-CENTRE*[1,0,1]-UP*p[:,1:2]+V(0,1e-4,1e-4),r,r,shares(p,A,ch),sides=6,lobes=(2,.46,1/.0300),seed=st.next(),lift=.004+.014*smooth(0,.02,l))
def coils(st,hat):
    """short, thick, tightly curled hair: little corkscrews that stand up and lean every way"""
    st.cap(None,off=.008 if not hat else .004,edge=.014);n=900 if not hat else 300
    for i in range(n):
        g=i*2.39996+J(.10);e=np.arcsin(np.clip(1-1.55*(i+.5+J(.8))/n,-1,.9995));a=(g+np.pi)%(2*np.pi)-np.pi;h=float(hairline(a))
        if e<h+.02:continue
        full=smooth(0,.50,e-h);th=(.019 if not hat else .004)*full+(.012 if not hat else .006);q=S.at(a,e,th);o=unit(q-CENTRE);x=unit(np.cross(o,V(J(1),J(1),J(1))));y=np.cross(o,x);lean=unit(o+x*J(.9)+y*J(.9));L=(.026 if not hat else .012)*(.45+.55*full)*rng.uniform(.8,1.2);k=13;t=np.linspace(0,1,k);R=rng.uniform(.0050,.0072)*(1 if not hat else .75);f=t*2*np.pi*rng.uniform(1.7,2.3)*(1 if i%2 else -1)+J(3);u=unit(np.cross(lean,x+V(.01,0,0)));v=np.cross(lean,u)
        p=q+lean*((t-.55)*L)[:,None]+u*(np.cos(f)*R*(1-.35*t))[:,None]+v*(np.sin(f)*R*(1-.35*t))[:,None];tube(st.m,p,o,.0062*taper(k,.7,.15,.7,.3),.0050*taper(k,.7,.15,.7,.3),np.zeros((k,4)),sides=4,seed=st.next(),lift=.004+.014*smooth(0,.4,e-h)*t)
STYLES=dict(braid=braid,fishtail=fishtail,twinbraids=twinbraids,sidebraid=sidebraid,crownbraid=crownbraid,curlypony=curlypony,buns=buns,lowbun=lowbun,halfup=halfup,long=long,waves=waves,bob=bob,curls=curls,boxbraids=boxbraids,coils=coils)
