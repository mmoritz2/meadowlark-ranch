"""Locks, plaits and curls as closed shapes along a line. Lengths in metres, everything in Rain's bind pose."""
import numpy as np
def unit(v):v=np.asarray(v,float);return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def smooth(a,b,x):t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def resample(p,step=None,n=None):
    p=np.asarray(p,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];n=n or max(3,int(round(l[-1]/step))+1);s=np.linspace(0,l[-1],n)
    # smooth through the points
    q=np.stack([np.interp(s,l,p[:,k]) for k in range(3)],1)
    for _ in range(2):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
    return q
def along(p):l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];return l
def frames(p,out):
    """direction of the lock, the side that looks away from the head, and across"""
    t=np.gradient(p,axis=0);t=unit(t);out=np.asarray(out,float);out=np.broadcast_to(out,p.shape);n=unit(out-t*(out*t).sum(1,keepdims=True));return t,n,np.cross(t,n)
class Mesh:
    def __init__(s):s.v=[];s.n=[];s.i=[];s.strand=[];s.along=[];s.lift=[];s.chain=[];s.kind=[];s.count=0
    def add(s,pos,nor,idx,strand,along,lift,where,kind=0):
        """where: rows (chain a, chain b, share of b, metres along the chain)"""
        m=len(pos);s.v.append(pos);s.n.append(nor);s.i.append(np.asarray(idx)+s.count);s.strand.append(strand);s.along.append(along);s.lift.append(np.broadcast_to(lift,m).astype(float));s.chain.append(np.asarray(where,float));s.kind.append(np.full(m,kind));s.count+=m
    def join(s):return {k:np.concatenate(getattr(s,k)) for k in('v','n','i','strand','along','lift','chain','kind')}
def tube(mesh,p,out,width,thick,where,sides=8,lift=.02,seed=0.,cup=0.,lobes=None,tip=True,kind=0,start=0.):
    """a lock: width across, thick away from the head; cup bends its edges towards the head; lobes: (count, depth, turns per metre)"""
    n=len(p);t,N,B=frames(p,out);l=along(p)+start;w=np.broadcast_to(np.asarray(width,float),n)/2;h=np.broadcast_to(np.asarray(thick,float),n)/2;a=np.arange(sides)/sides*2*np.pi
    ca,sa=np.cos(a),np.sin(a);shape=np.ones((n,sides))
    if lobes:shape=1-lobes[1]*(.5+.5*np.cos(lobes[0]*(a[None,:]-(l*lobes[2]*2*np.pi)[:,None])))
    x=ca[None,:]*w[:,None]*shape;y=sa[None,:]*h[:,None]*shape-(cup*w[:,None]*(ca[None,:]**2))
    pos=p[:,None]+B[:,None]*x[...,None]+N[:,None]*y[...,None]
    # normals from the surface itself
    du=np.roll(pos,-1,1)-np.roll(pos,1,1);dv=np.gradient(pos,axis=0);nor=np.cross(dv,du);flip=((nor*(pos-p[:,None])).sum(-1)<0).mean()>.5;nor=unit(-nor if flip else nor)
    r=float(np.mean((w+h)/2));strand=np.stack([np.broadcast_to(ca*r,(n,sides)),np.broadcast_to((l+seed)[:,None],(n,sides)),np.zeros((n,sides)),np.broadcast_to(sa*r,(n,sides))],-1)
    al=np.gradient(pos,axis=0);al=unit(al);i=[]
    for r0 in range(n-1):
        for k in range(sides):
            q=(k+1)%sides;A,Bb,C,D=r0*sides+k,r0*sides+q,(r0+1)*sides+k,(r0+1)*sides+q;i+=[[A,Bb,C],[Bb,D,C]]
    i=np.array(i);tri=pos.reshape(-1,3)[i];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);
    if (fn*nor.reshape(-1,3)[i[:,0]]).sum()<0:i=i[:,::-1]
    where=np.asarray(where,float);where=np.repeat(where,sides,0) if len(where)==n else where
    # the side that looks at the head lies in the dark
    under=np.clip(-sa,0,1)[None,:]*np.ones((n,1))
    mesh.add(pos.reshape(-1,3),nor.reshape(-1,3),i,strand.reshape(-1,4),al.reshape(-1,3),(np.broadcast_to(np.asarray(lift,float).reshape(-1,1),(n,sides))-under*.35*np.broadcast_to(np.asarray(lift,float).reshape(-1,1),(n,sides))).ravel(),where,kind)
def taper(n,root=.6,full=.25,tip=.55,end=.12):
    """1 in the middle of a lock, thinner where it grows and towards its tip"""
    t=np.linspace(0,1,n);return (root+(1-root)*smooth(0,full,t))*(1-(1-end)*smooth(tip,1,t)**1.3)
def plait(mesh,p,out,width,where,strands=3,sides=10,seed=0,depth=.62,lift=.02,pitch=1.75):
    """a plait of three: the outer strand always goes over the middle one"""
    n=len(p);t,N,B=frames(p,out);l=along(p);w=np.broadcast_to(np.asarray(width,float),n);turn=np.r_[0,np.cumsum(np.diff(l)/((w[1:]+w[:-1])/2*pitch))]
    for k in range(strands):
        f=2*np.pi*(turn/1.+k/strands);x=np.sin(f)*w*.29;z=np.sin(2*f)*w*depth*.23
        c=p+B*x[:,None]+N*z[:,None];tube(mesh,c,N,w*.50,w*depth*.52,where,sides=sides,lift=lift,seed=seed+k*.4,start=0)
def curl(p,out,radius,pitch,phase=0.,hand=1,grow=.25):
    """the line of a curl round p"""
    n=len(p);t,N,B=frames(p,out);l=along(p);r=np.broadcast_to(np.asarray(radius,float),n)*smooth(0,grow,l/max(l[-1],1e-9));f=phase+hand*2*np.pi*l/pitch;return p+B*(np.cos(f)*r)[:,None]+N*(np.sin(f)*r)[:,None]
