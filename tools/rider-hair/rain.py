"""Rain's own shapes, read from her model: what hair grows on and what it falls against (assets/models/rider/rain-f.glb)."""
import json,struct,pathlib
import numpy as np
from scipy.ndimage import gaussian_filter
ROOT=pathlib.Path(__file__).resolve().parents[2]
CENTRE=np.array([0.,1.742,-.020])
def parts():
    b=(ROOT/'assets/models/rider/rain-f.glb').read_bytes();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);data=b[28+n:]
    T={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32,5120:np.int8,5122:np.int16};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k=N[a['type']];t=np.dtype(T[a['componentType']]);o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or k*t.itemsize
        raw=np.frombuffer(data,np.uint8,count=st*(a['count']-1)+k*t.itemsize,offset=o);return np.lib.stride_tricks.as_strided(raw,(a['count'],k*t.itemsize),(st,1)).copy().view(t).reshape(a['count'],k)
    out={}
    for m in j['meshes']:
        p=m['primitives'][0];out[m['name'].replace('Rain_','')]=dict(pos=acc(p['attributes']['POSITION']).astype(float),nor=acc(p['attributes']['NORMAL']).astype(float),idx=acc(p['indices']).reshape(-1,3).astype(int),joints=acc(p['attributes']['JOINTS_0']),weights=acc(p['attributes']['WEIGHTS_0']))
    s=j['skins'][0];out['bones']=[j['nodes'][i]['name'] for i in s['joints']];ib=acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    out['rest']={n:np.linalg.inv(ib[i])[:3,3] for i,n in enumerate(out['bones'])};return out
AZ,EL=144,72
class Skull:
    """how far the scalp reaches in every direction from the middle of the head; ears are left out"""
    def __init__(s,head,ears=False):
        p=head['pos'];q=p-CENTRE;ear=(np.abs(p[:,0])>.080)&(p[:,1]>1.675)&(p[:,1]<1.785)&(p[:,2]>-.060)&(p[:,2]<.030);q=q[(p[:,1]>1.60)&(~ear|ears)]
        # points on the triangles too, or the wide faces of the skull leave holes
        r=np.linalg.norm(q,axis=1);a=np.arctan2(q[:,0],q[:,2]);e=np.arcsin(np.clip(q[:,1]/r,-1,1));i=((a/np.pi/2+.5)*AZ).astype(int)%AZ;k=np.clip(((e/np.pi+.5)*EL).astype(int),0,EL-1)
        g=np.zeros((EL,AZ));np.maximum.at(g,(k,i),r);w=(g>0).astype(float)
        top,wt=g.copy(),w.copy()
        for sig in(1,2,4,8):
            pad=lambda x:np.concatenate([x,x,x],1)
            v=gaussian_filter(pad(top*wt),sig,mode='nearest')[:,AZ:2*AZ];u=gaussian_filter(pad(wt),sig,mode='nearest')[:,AZ:2*AZ];hole=(wt==0)&(u>.02);top=np.where(hole,v/np.maximum(u,1e-9),top);wt=np.where(hole,1.,wt)
        if ears:   # hair lies over an ear like a cloth, not round it
            from scipy.ndimage import grey_dilation
            wide=np.maximum(top,gaussian_filter(grey_dilation(np.concatenate([top]*3,1),(9,9)),(4.5,5.5),mode='nearest')[:,AZ:2*AZ]);el=((np.arange(EL)+.5)/EL-.5)*np.pi;k=np.clip((.95-el)/.5,0,1)*np.clip((el+.95)/.3,0,1);az=np.abs(((np.arange(AZ)+.5)/AZ-.5)*2*np.pi);k=k[:,None]*np.clip((az-1.0)/.25,0,1)[None]*np.clip((2.5-az)/.4,0,1)[None];top=top+(wide-top)*k
        s.map=gaussian_filter(np.concatenate([top,top,top],1),.8,mode='nearest')[:,AZ:2*AZ]
    def reach(s,d):
        d=np.asarray(d,float);d=d/np.linalg.norm(d,axis=-1,keepdims=True);a=(np.arctan2(d[...,0],d[...,2])/np.pi/2+.5)*AZ-.5;e=np.clip((np.arcsin(np.clip(d[...,1],-1,1))/np.pi+.5)*EL-.5,0,EL-1.001)
        i=np.floor(a).astype(int);k=np.floor(e).astype(int);f=a-i;g=e-k;m=s.map
        return (m[k,i%AZ]*(1-f)+m[k,(i+1)%AZ]*f)*(1-g)+(m[k+1,i%AZ]*(1-f)+m[k+1,(i+1)%AZ]*f)*g
    def at(s,az,el,off=0.):
        az=np.asarray(az,float);el=np.asarray(el,float);d=np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],-1);return CENTRE+d*(s.reach(d)+off)[...,None]
    def depth(s,p):
        """metres outside the scalp (negative = inside) and the way out"""
        q=np.asarray(p,float)-CENTRE;r=np.linalg.norm(q,axis=-1);d=q/r[...,None];return r-s.reach(d),d
if __name__=='__main__':
    P=parts();S=Skull(P['head']);print(P['bones'][:14]);print({k:np.round(v,3).tolist() for k,v in P['rest'].items() if k.lower() in('head','neck_01','spine_03','spine_02','spine_01','pelvis','upperarm_l','upperarm_r','clavicle_l','clavicle_r')})
    for n,az,el in(('front',0,.0),('brow',0,.35),('top',0,1.57),('back',np.pi,.2),('nape',np.pi,-.8),('side',np.pi/2,.35),('side low',np.pi/2,-.2)):print(n,np.round(S.at(az,el),3),round(float(S.reach([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)])),3))
    h=P['hair_main']['pos'];d,_=S.depth(h);print('crown above the scalp mm',np.percentile(d*1000,[1,10,50,90,99]).round(1))
