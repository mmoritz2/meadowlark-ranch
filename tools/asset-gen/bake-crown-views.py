# bake-crown-views.py DIR KEY NAME W H : puts eight raw views together (4 x 2) and writes NAME_crown.webp and NAME_light.webp
import sys,os
import numpy as np
from PIL import Image
from scipy import ndimage
d,key,name,w,h=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
def raw(i,k,w,h): return np.fromfile(os.path.join(d,'%s-%d-%s.f32'%(key,i,k)),'<f4').reshape(h,w,4)[::-1]
def atlas(tiles): return np.vstack([np.hstack(tiles[:4]),np.hstack(tiles[4:])])
def spread(rgb,cover):   # empty places take the value of the nearest filled one, so no dark rim creeps in from the smaller mip levels
    i=ndimage.distance_transform_edt(cover<=.02,return_distances=False,return_indices=True);return rgb[i[0],i[1]]
crown=[];light=[]
for i in range(8):
    c=raw(i,'col',w,h);a=c[...,3];rgb=np.where(a[...,None]>0,c[...,:3]/np.maximum(a[...,None],1e-6),0);rgb=spread(rgb,a)
    s=np.clip(rgb,0,1);s=np.where(s<=.0031308,s*12.92,1.055*s**(1/2.4)-.055);crown.append(np.dstack([s,np.clip(a,0,1)]))
    n=raw(i,'way',w//2,h//2);o=raw(i,'open',w//2,h//2);k=n[...,3];v=np.where(k[...,None]>0,n[...,:3]/np.maximum(k[...,None],1e-6),0);v=spread(v,k);v/=np.maximum(np.linalg.norm(v,axis=2,keepdims=True),1e-6)
    q=spread(np.where(k>0,o[...,0]/np.maximum(k,1e-6),0)[...,None],k);light.append(np.dstack([v*.5+.5,np.clip(q[...,0],.02,1)]))
for part,tiles,quality in (('crown',crown,86),('light',light,88)):
    im=Image.fromarray(np.round(atlas(tiles)*255).astype(np.uint8),'RGBA');f=os.path.join(d,name+'_'+part+'.webp');im.save(f,quality=quality,method=6,exact=True,alpha_quality=92);print(f,im.size,os.path.getsize(f))
