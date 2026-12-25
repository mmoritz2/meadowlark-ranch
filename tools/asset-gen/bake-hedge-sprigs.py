# bake-hedge-sprigs.py DIR COUNT SIZE try|sheet names.. : puts the shoots together; "sheet" writes hedge_shoots_diff.webp and hedge_shoots_light.webp
import sys,os
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
d,n,s,mode=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
raw=lambda i,k: np.fromfile(os.path.join(d,'%d-%s.f32'%(i,k)),'<f4').reshape(s,s,4)[::-1]
def spread(v,cover):   # empty places take the nearest filled value, so no dark rim creeps in from the smaller mip levels
    i=ndimage.distance_transform_edt(cover<=.02,return_distances=False,return_indices=True);return v[i[0],i[1]]
srgb=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.clip(v,1e-9,None)**(1/2.4)-.055)
col=[];lit=[]
for i in range(n):
    c,l,o=raw(i,'col'),raw(i,'lie'),raw(i,'sky');a=c[...,3];k=np.maximum(a[...,None],1e-6)
    rgb=spread(np.where(a[...,None]>0,c[...,:3]/k,0),a);v=spread(np.where(a[...,None]>0,l[...,:3]/k,0),a);v/=np.maximum(np.linalg.norm(v,axis=2,keepdims=True),1e-6);sky=spread(np.where(a>0,o[...,0]/k[...,0],0)[...,None],a)
    col.append(np.dstack([srgb(np.clip(rgb,0,1)),np.clip(a,0,1)]));lit.append(np.dstack([v[...,0]*.5+.5,v[...,1]*.5+.5,np.clip(sky,0,1)]))
    print(sys.argv[5+i],'cover %.2f'%a.mean(),'sky %.2f'%(sky[...,0][a>.5].mean() if (a>.5).any() else 0))
if mode=='try':
    W=8;t=[np.vstack([np.hstack([(c[...,:3]*(.35+.65*l[...,2:]))*c[...,3:]+(1-c[...,3:])*np.array([.55,.35,.55]) for c,l in list(zip(col,lit))[k:k+W]]+[np.zeros((s,s,3))]*(max(0,k+W-n))) for k in range(0,n,W)])][0]
    im=Image.fromarray((t*255).clip(0,255).astype(np.uint8));g=ImageDraw.Draw(im)
    for i in range(n): g.text((i%W*s+4,i//W*s+4),sys.argv[5+i],fill=(255,255,255))
    im.save(os.path.join(d,'try.jpg'))
else:
    two=lambda t:np.vstack([np.hstack(t[:2]),np.hstack(t[2:4])])
    im=Image.fromarray(np.round(two(col)*255).astype(np.uint8),'RGBA');f=os.path.join(d,'hedge_shoots_diff.webp');im.save(f,quality=88,method=6,exact=True,alpha_quality=92);print(f,im.size,os.path.getsize(f))
    im=Image.fromarray(np.round(two(lit)*255).astype(np.uint8),'RGB');f=os.path.join(d,'hedge_shoots_light.webp');im.save(f,quality=88,method=6);print(f,im.size,os.path.getsize(f))
