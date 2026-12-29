"""Hair for the girl's rider: python3 -I tools/rider-hair/build.py [style …]
Writes assets/models/rider/locks/STYLE.bin and STYLE-h.bin (the same hair under a helmet). See README.md here."""
import json,struct,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import numpy as np
from scipy.spatial import cKDTree
import rain
from rain import CENTRE,ROOT
from locks import *
P=rain.parts();S=rain.Skull(P['head']);SE=rain.Skull(P['head'],True);OUT=ROOT/'assets/models/rider/locks'
V=lambda *a:np.array(a,float)
UP=V(0,1,0)
# ---- what hair falls against: her neck, shoulders, chest and back with clothes on (clothes.py)
_C=np.load(pathlib.Path(__file__).resolve().parent/'clothes.npz');ROUND,TOP=_C['round'],_C['top'];Y0,Y1,X0,X1,Z0,Z1,AX=1.10,1.66,-.24,.24,-.20,.12,-.045
def _pick(m,a,b,wrap):
    """a map read between its points"""
    n,k=m.shape;a=np.clip(a,0,n-1.001);i=np.floor(a).astype(int);f=a-i
    if wrap:j=np.floor(b).astype(int);g=b-j;j0,j1=j%k,(j+1)%k
    else:b=np.clip(b,0,k-1.001);j=np.floor(b).astype(int);g=b-j;j0,j1=j,j+1
    return (m[i,j0]*(1-g)+m[i,j1]*g)*(1-f)+(m[i+1,j0]*(1-g)+m[i+1,j1]*g)*f
def body_depth(p):
    """metres outside her clothes: sideways, and above the shoulders"""
    x,y,z=p[:,0],p[:,1],p[:,2]-AX;r=np.hypot(x,z);R=_pick(ROUND,(y-Y0)/(Y1-Y0)*(ROUND.shape[0]-1),(np.arctan2(x,z)/np.pi/2+.5)*ROUND.shape[1],True);t=_pick(TOP,(x-X0)/(X1-X0)*(TOP.shape[0]-1),(p[:,2]-Z0)/(Z1-Z0)*(TOP.shape[1]-1),False);return np.where(y>Y1,1.,r-R),np.where((y>1.40)&(t>1.3),y-t,-1.),r
def body_out(p,off):
    p=np.array(p,float)
    for _ in range(2):
        a,b,r=body_depth(p);m=(a<off)&(b<off);up=m&(b>a);side=m&~up;p[up,1]+=(off-b)[up];k=1+((off-a)/np.maximum(r,1e-4))[side];p[side,0]*=k;p[side,2]=AX+(p[side,2]-AX)*k
    return p
def head_out(p,off,skull=None):
    d,u=(skull or S).depth(p);off=np.broadcast_to(off,len(p));k=(d<off)&(p[:,1]>1.62);return np.where(k[:,None],p+u*(off-d)[:,None],p)
def dirs(p):q=p-CENTRE;return np.arctan2(q[:,0],q[:,2]),np.arcsin(np.clip(q[:,1]/np.linalg.norm(q,axis=1),-1,1))
def over(a,b,off0,off1,n=26,rise=0.,bow=0.):
    """a line over the scalp from a to b (points), lying off0 … off1 above it"""
    u,v=unit(a-CENTRE),unit(b-CENTRE);w=np.arccos(np.clip(u@v,-1,1));t=np.linspace(0,1,n);side=unit(np.cross(u,v)+1e-9)
    d=(np.sin((1-t)*w)[:,None]*u+np.sin(t*w)[:,None]*v)/max(np.sin(w),1e-6);d=unit(d+side*(np.sin(np.pi*t)*bow)[:,None]);off=off0+(off1-off0)*smooth(0,1,t)+rise*np.sin(np.pi*t)
    return CENTRE+d*(S.reach(d)+off)[:,None]
# ---- where hair grows: the line round the face and neck, as the height above the horizon of the head for every direction
def hairline(az):
    a=np.abs((np.asarray(az,float)+np.pi)%(2*np.pi)-np.pi)
    return np.interp(a,[0,.10,.30,.62,.88,1.12,1.38,1.60,1.80,2.1,2.5,np.pi],[.645,.675,.69,.62,.44,.13,-.07,.10,-.20,-.50,-.66,-.70])
def root(az,up=0.,off=.002):return S.at(az,hairline(az)+up,off)
rng=np.random.default_rng(7)
class Style:
    def __init__(s):s.m=Mesh();s.chains=[];s.ties=Mesh();s.seed=0.
    def chain(s,pts,**k):s.chains.append(dict(pts=np.asarray(pts,float),**k));return len(s.chains)-1
    def next(s):s.seed+=.83;return s.seed
    def cap(s,part,off=.0045,edge=.030,goal=None):
        """the hair that lies on the head: a skin a few millimetres above the scalp, thin at the hairline. part: x of the parting (None = none); goal: points it is combed to"""
        A,E=88,30;az=np.linspace(-np.pi,np.pi,A,endpoint=False);lo=hairline(az);t=np.linspace(0,1,E);el=lo[None,:]+(np.pi/2-.02-lo)[None,:]*t[:,None]
        aa=np.broadcast_to(az,(E,A));arc=(el-lo[None,:])*.1;lift=.0006+(off-.0006)*smooth(0,edge,arc);pos=S.at(aa,el,lift)
        # the direction it is combed in, along the scalp
        flat=pos.reshape(-1,3)
        if goal is not None:
            g=np.asarray(goal,float);k=np.argmin(np.linalg.norm(flat[:,None]-g[None],axis=2)+(np.sign(flat[:,None,0])!=np.sign(g[None,:,0]))*(np.abs(g[None,:,0])>.01)*1.,axis=1);d=g[k]-flat
        else:
            line=S.at(np.where(np.linspace(-1,1,40)<0,0,np.pi),np.pi/2-np.abs(np.linspace(-1,1,40))*.72,0)+V(part or 0,0,0);k=np.argmin(np.linalg.norm(flat[:,None]-line[None],axis=2),axis=1);d=flat-line[k];d=unit(d)-UP*.55
        nrm=unit(flat-CENTRE);d=unit(d-nrm*(d*nrm).sum(1,keepdims=True)+1e-9)
        if part is not None:
            dist=np.abs(flat[:,0]-part)*(1-.0);front=flat[:,1]>1.80;gap=np.where(front&((flat[:,2]>-.095)),1-smooth(.0008,.0030,dist),0);lift=(lift.ravel()*(1-gap)+.0004*gap).reshape(lift.shape);pos=(CENTRE+nrm*(S.reach(nrm)+lift.ravel())[:,None]).reshape(E,A,3)
        across=np.cross(nrm,d);u=(flat*across).sum(1);l=(flat*d).sum(1)
        i=[]
        for r in range(E-1):
            for c in range(A):q=(c+1)%A;i+=[[r*A+c,r*A+q,(r+1)*A+c],[r*A+q,(r+1)*A+q,(r+1)*A+c]]
        i=np.array(i);v=pos.reshape(-1,3);f=np.cross(v[i[:,1]]-v[i[:,0]],v[i[:,2]]-v[i[:,0]]);
        if (f*nrm[i[:,0]]).sum()<0:i=i[:,::-1]
        # strands with no second value are laid flat (see rnLay in rider-rain-finish112.mjs)
        s.m.add(v,nrm,i,np.stack([u,l,np.zeros(len(u)),np.zeros(len(u))],1),d,lift.ravel()*1.0+np.where(lift.ravel()>.0012,.0014,0),np.zeros((len(v),4)),kind=1)
    def lock(s,p,width,thick,where=None,out=None,**k):
        p=np.asarray(p,float);o=unit(p-CENTRE) if out is None else out;n=len(p);where=np.zeros((n,4)) if where is None else where;tube(s.m,p,o,width,thick,where,seed=s.next(),**k)
    def tie(s,at,axis,r=.011,h=.011,where=None):
        a=np.linspace(0,1,7);p=at+unit(axis)*((a-.5)*h)[:,None];w=2*r*(.90+.16*np.sin(np.pi*a));tube(s.ties,p,np.cross(unit(axis),V(1,.1,.2)),w,w,np.zeros((7,4)) if where is None else np.repeat(np.asarray(where,float)[None],7,0),sides=14,lift=.02)
def lay(q,ang,off,low=-.20,margin=.05,step=.010,ears=True):
    """from its root over the scalp to the side it leaves the head at (direction ang, height low), keeping out of her face"""
    k=SE if ears else S;a0,e0=dirs(q[None]);a0,e0=float(a0[0]),float(e0[0]);low=min(low,e0-.10);u,v=unit(q-CENTRE),V(np.sin(ang)*np.cos(low),np.sin(low),np.cos(ang)*np.cos(low));w=np.arccos(np.clip(u@v,-1,1));n=max(6,int(w*.105/step));t=np.linspace(0,1,n);d=unit((np.sin((1-t)*w)[:,None]*u+np.sin(t*w)[:,None]*v)/max(np.sin(w),1e-6))
    az=np.arctan2(d[:,0],d[:,2]);el=np.arcsin(np.clip(d[:,1],-1,1));face=np.interp(np.abs(az),[0,1.02,1.22],[1,1,0]);el=np.maximum(el,(hairline(az)+margin)*face-9*(1-face)*(face<1));el[0]=e0
    for _ in range(4):el[1:-1]=(el[:-2]+2*el[1:-1]+el[2:])/4
    d=np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],1);o=np.interp(t,[0,.12,.4,1],[.12,.62,1,.95])*off+.002;return CENTRE+d*(k.reach(d)+o)[:,None]
def path(q,ang,length,off,front=None,low=-.20,margin=.05,grav=.34,ears=True,room=.007):
    """one lock of open hair: over the head, then down"""
    a=lay(q,ang,off,low,margin,ears=ears);l=along(a);left=length-l[-1]
    if left<.012:k=max(4,int(np.searchsorted(l,length)));return a[:k]
    p,d=a[-1].copy(),unit(a[-1]-a[-3]);out=[]
    for i in range(int(left/.010)):
        g=-UP
        if front is not None and p[1]<1.66:g=g+V(-np.sign(p[0])*.6*smooth(.085,.12,abs(p[0])),0,front*.75*smooth(1.66,1.59,p[1])*smooth(1.42,1.52,p[1]))
        d=unit(d*.80+unit(g)*grav);nx=p+d*.010;nx=head_out(nx[None],off*.75+.002,SE if ears else S)[0];nx=body_out(nx[None],room+off*.45)[0];d=unit(nx-p);p=p+d*.010;out.append(p.copy())
    return np.r_[a,np.array(out)]
def hang(p0,d0,length,off,step=.010,grav=.35,wide=0.,front=None,stiff=.80,head=None,room=.010,lean=.75):
    """the line of a lock that starts at p0 in direction d0 and falls: head, neck and shoulders are in its way"""
    p=np.array(p0,float);d=unit(np.array(d0,float));out=[p.copy()];n=int(length/step)
    for i in range(n):
        g=-UP*1.
        if front is not None and p[1]<1.67:g=g+V(-np.sign(p[0])*.6*smooth(.085,.12,abs(p[0])),0,front*lean*smooth(1.67,1.60,p[1])*smooth(1.42,1.50,p[1]))
        d=unit(d*stiff+unit(g)*grav);q=p+d*step;o=off[min(i,len(off)-1)] if np.ndim(off) else off
        q=head_out(q[None],o)[0];q=body_out(q[None],room)[0];d=unit(q-p);p=p+d*step;out.append(p.copy())
    return np.array(out)
# ---- saving
BONES=['Head','neck_01','spine_03']
def write(name,st):
    q=st.m.join()
    if name.endswith('-h'):q['i']=q['i'][(q['v'][q['i'],1].min(1)<1.800)]   # nothing of it shows under the helmet
    ties=st.ties.join() if st.ties.count else None;v,n=q['v'],unit(q['n'])
    # light: how deep a point lies under the outermost hair in its direction, and how close to the neck
    d=unit(v-V(0,1.70,-.02)*[1,0,1]-UP*np.clip(v[:,1:2],1.0,1.74)+0);tree=cKDTree(v);r=.022
    probe=v+n*.011;near=np.array([len(a) for a in tree.query_ball_point(probe,.0095)]);lit=np.clip(1.12-near/np.percentile(near,92)*.80,.16,1);lit=np.minimum(lit,np.clip(.35+q['lift']/.012*.65,.3,1))
    # smoothed over the neighbours, or it speckles
    k=tree.query(v,12)[1];lit=lit[k].mean(1)
    if ties:off=len(v);v=np.r_[v,ties['v']];n=np.r_[n,unit(ties['n'])];q['i']=np.r_[q['i'],ties['i']+off];lit=np.r_[lit,np.full(len(ties['v']),.9)];q['strand']=np.r_[q['strand'],ties['strand']];q['along']=np.r_[q['along'],ties['along']];q['lift']=np.r_[q['lift'],ties['lift']];q['chain']=np.r_[q['chain'],ties['chain']];first=len(q['i'])-len(ties['i'])
    else:first=len(q['i'])
    lo,hi=v.min(0),v.max(0);span=(hi-lo).max();N=len(v)
    st_=q['strand'].copy();st_[:,2]=np.clip(q['lift'],0,.0499)/.05*.5;st_=np.clip(np.round(st_/.5*32767),-32767,32767).astype('<i2')
    pos=np.round((v-lo)/span*65535).astype('<u2');pos=np.c_[pos,np.zeros(N,'<u2')].astype('<u2')
    wh=np.zeros((N,4),'<u2');c=q['chain'];wh[:,0]=c[:,0];wh[:,1]=c[:,1];wh[:,2]=np.round(np.clip(c[:,2],0,1)*65535);wh[:,3]=np.round(np.clip(c[:,3],0,1.6)/1.6*65535)
    nn=np.c_[np.round(n*127),np.zeros(N)].astype('i1');al=np.c_[np.round(unit(q['along'])*127),np.zeros(N)].astype('i1');su=np.c_[np.round(lit*255),np.round(lit*255),np.zeros(N),np.round(np.clip(.35+q['lift']/.02,0,1)*255)].astype('u1')
    ix=q['i'].astype('<u2' if N<65536 else '<u4').ravel()
    head=dict(count=N,index=len(ix),hair=first*3,lo=lo.round(6).tolist(),span=round(float(span),6),chains=[dict(pts=np.round(k['pts'],4).ravel().tolist(),**{a:b for a,b in k.items() if a!='pts'}) for k in st.chains],wide=N>=65536)
    js=json.dumps(head,separators=(',',':')).encode();js+=b' '*(-len(js)%4);blob=b'MLHR'+struct.pack('<I',len(js))+js+pos.tobytes()+wh.tobytes()+st_.tobytes()+nn.tobytes()+al.tobytes()+su.tobytes()+ix.tobytes()
    OUT.mkdir(exist_ok=True);(OUT/(name+'.bin')).write_bytes(blob);print(f'{name:14s} {N:6d} points {len(ix)//3:6d} faces {len(blob)/1024:7.0f} KB  chains {len(st.chains)}  light {lit.min():.2f}…{lit.mean():.2f}')
from styles import STYLES
if __name__=='__main__':
    want=sys.argv[1:] or list(STYLES)
    for name in want:
        for hat in(False,True):
            rng.bit_generator.state=np.random.default_rng(11).bit_generator.state
            st=Style();STYLES[name](st,hat);write(name+('-h' if hat else ''),st)
