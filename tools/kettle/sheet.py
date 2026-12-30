# python3 -I tools/kettle/sheet.py OUTDIR [LOOK.jpg]: one sheet for the kitchen book, assets/textures/kettle/book.webp, 256 px cells, 6 in a row, clear background.
# Each thing was taken on black and on white; what differs between the two is how much one sees through it.
import sys, json, os
import numpy as np
from PIL import Image
out=sys.argv[1];ids=json.load(open(os.path.join(out,'list.json')));N=256;COL=6;ROW=(len(ids)+COL-1)//COL
sheet=Image.new('RGBA',(COL*N,ROW*N))
for i,k in enumerate(ids):
    b,w=[np.asarray(Image.open(os.path.join(out,f'{k}-{j}.png')).convert('RGB')).astype(np.float32)/255 for j in (0,1)]
    a=np.clip(1-(w-b).mean(2),0,1);a[a<.012]=0
    c=np.where(a[...,None]>0,b/np.maximum(a[...,None],1e-3),0).clip(0,1)
    p=np.dstack([c*a[...,None],a]);ys,xs=np.where(a>.05);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;p=p[y0:y1,x0:x1]
    s=(N-14)/max(p.shape[:2]);im=[Image.fromarray(p[...,q]).resize((max(1,round(p.shape[1]*s)),max(1,round(p.shape[0]*s))),Image.LANCZOS) for q in range(4)]
    p=np.dstack([np.asarray(q) for q in im]);al=p[...,3:4].clip(0,1);p=np.dstack([(p[...,:3]/np.maximum(al,1e-3)).clip(0,1),al]);cell=Image.fromarray((p*255+.5).astype(np.uint8),'RGBA')
    sheet.paste(cell,((i%COL)*N+(N-cell.width)//2,(i//COL)*N+N-7-cell.height))
dst=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/textures/kettle/book.webp');sheet.save(dst,quality=86,method=6,alpha_quality=92)
print(ids,sheet.size,os.path.getsize(dst))
if len(sys.argv)>2:
    bg=Image.new('RGBA',sheet.size,'#f6ecd2');bg.alpha_composite(sheet);bg.convert('RGB').save(sys.argv[2],quality=90)
