"""neck and face angle through every movement of the packed file"""
import sys,pathlib;HERE=pathlib.Path(__file__).resolve().parent;ROOT=str(HERE.parents[1]);sys.path[:0]=[str(HERE)]
import numpy as np
from glb import Glb,skinned
g=Glb(str(__import__('horse').WORK/'first.glb'));a=g.j['meshes'][0]['primitives'][0]['attributes'];P=g.get(a['POSITION']).astype(float);J=g.get(a['JOINTS_0']).astype(int);W=g.get(a['WEIGHTS_0']);W=W/W.sum(1,keepdims=True);N=P*0+[0,1,0]
ib=g.get(g.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);js=g.j['skins'][0]['joints'];bones=lambda p:(lambda M:np.stack([M[i] for i in js])@ib)(g.world(p))
S0,_=skinned(P,N,J,W,bones(None));pick=lambda y,z:np.argmin(((S0[:,1:]-[y,z])**2).sum(1)+9*S0[:,0]**2)
# the same places of the skin as on the old standing horse, found again by their places on the new one
crest,throat,wi,ch,poll,nose=[pick(*q) for q in((1.84,.80),(1.63,1.075),(1.59,.55),(1.25,.95),(2.048,1.046),(1.696,1.408))]
def ang(p):
    d=(p[crest]+p[throat])/2-(p[wi]+p[ch])/2;f=p[nose]-p[poll];return np.degrees(np.arctan2(d[1],d[2])),np.degrees(np.arctan2(f[2],-f[1])),p[:,1].max(),p[:,2].max()-p[ch][2]
print('rest',np.round(ang(S0),2))
for c in g.j['animations']:
    k=g.clip(c['name']);end=max(v[0][-1] for v in k.values());q=np.array([ang(skinned(P,N,J,W,bones(g.pose(k,t)))[0]) for t in np.linspace(0,end,13)]);print(c['name'],'neck',q[:,0].round(0).tolist(),'mean',q[:,0].mean().round(1),'face',q[:,1].mean().round(1),'top',q[:,2].mean().round(2))
i=[n for n in g.j['nodes']];M=g.world(None)
for n in ('DEF-eye.L','DEF-head','DEF-lip_corner.L'): print(n,np.round(M[g.node(n)][:3,3]*1.0232,3))
