"""Thins a mesh out by joining edges, the cheapest first (quadric error). A point is only ever moved onto one of its neighbours,
and a point where the picture has a seam, or where the skin ends, is never moved: so every corner keeps its true place in the picture."""
import heapq
import numpy as np
def normals(P,tri):
    _,w=np.unique(P.round(6),axis=0,return_inverse=True);w=w.ravel();f=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]]);N=np.zeros((w.max()+1,3))
    for k in range(3):np.add.at(N,w[tri[:,k]],f)
    N/=np.maximum(1e-12,np.linalg.norm(N,axis=1,keepdims=True));return N[w]
def thin(P,U,tri,target):
    Nn=normals(P,tri)
    _,w=np.unique(P.round(6),axis=0,return_inverse=True);w=w.ravel();n=w.max()+1;many=np.bincount(w,minlength=n)>1      # places with more than one point in the picture
    Q0=np.zeros((n,4,4));f=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]]);A=np.linalg.norm(f,axis=1);ok=A>1e-12;tri=tri[ok];f=f[ok]/A[ok][:,None];A=A[ok];pl=np.c_[f,-(f*P[tri[:,0]]).sum(1)];K=pl[:,:,None]*pl[:,None,:]*A[:,None,None]
    for k in range(3):np.add.at(Q0,w[tri[:,k]],K)
    T=[list(t) for t in tri];alive=[True]*len(T);at=[set() for _ in range(n)]
    for i,t in enumerate(T):
        for v in t:at[w[v]].add(i)
    cnt={}
    for t in T:
        for a,b in((0,1),(1,2),(2,0)):e=tuple(sorted((w[t[a]],w[t[b]])));cnt[e]=cnt.get(e,0)+1
    lock=many.copy()
    for (a,b),k in cnt.items():
        if k!=2:lock[a]=lock[b]=True
    pos=np.zeros((n,3));pos[w]=P;Q=[Q0[i] for i in range(n)];ver=[0]*n;gone=[False]*n;heap=[]
    def cost(u,v):h=np.append(pos[v],1);return float(h@(Q[u]+Q[v])@h)+1e-7*float(((pos[u]-pos[v])**2).sum())
    def near(u):return {w[x] for i in at[u] for x in T[i]}-{u}
    def push(u):
        if lock[u]:return
        b=min(((cost(u,v),v) for v in near(u)),default=None)
        if b:heapq.heappush(heap,(b[0],u,b[1],ver[u]))
    for u in range(n):push(u)
    left=len(T)
    while left>target and heap:
        c,u,v,k=heapq.heappop(heap)
        if gone[u] or k!=ver[u] or gone[v]:
            if not gone[u] and k==ver[u]:ver[u]+=1;push(u)
            continue
        both=[i for i in at[u] if any(w[x]==v for x in T[i])];ids={x for i in both for x in T[i] if w[x]==v};bad=len(both)!=2 or len(ids)!=1 or len(near(u)&near(v))!=2
        if not bad:
            to=ids.pop()
            for i in at[u]:
                if i in both:continue
                a=[pos[w[x]] for x in T[i]];b=[pos[v] if w[x]==u else pos[w[x]] for x in T[i]];n0=np.cross(a[1]-a[0],a[2]-a[0]);n1=np.cross(b[1]-b[0],b[2]-b[0]);l0=np.linalg.norm(n0);l1=np.linalg.norm(n1)
                if l1<1e-10 or n0@n1<.25*l0*l1:bad=True;break
        if bad:
            opts=sorted((cost(u,q),q) for q in near(u) if q!=v and cost(u,q)>c)
            if opts:ver[u]+=1;heapq.heappush(heap,(opts[0][0],u,opts[0][1],ver[u]))
            continue
        for i in list(at[u]):
            if i in both:
                for x in T[i]:at[w[x]].discard(i)
                alive[i]=False;left-=1
            else:T[i]=[to if w[x]==u else x for x in T[i]];at[v].add(i)
        gone[u]=True;at[u]=set();Q[v]=Q[v]+Q[u];ver[v]+=1;push(v)
        for q in near(v):ver[q]+=1;push(q)
    F=np.array([t for t,a in zip(T,alive) if a]);use,F=np.unique(F,return_inverse=True);F=F.reshape(-1,3);return P[use],U[use],Nn[use],F
