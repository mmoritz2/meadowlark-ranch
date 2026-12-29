# python3 tools/rider-gestures/horse.py OUTDIR [SHEET] : the pictures of horse.cjs become assets/textures/rider-gestures/horse.webp, five across
import sys,json,pathlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
HEADS={'nuzzle','toss','look','brush'}                     # done with the head: shown from nearer, down to the knees
d=pathlib.Path(sys.argv[1]);names=json.load(open(d/'names.json'));W,H=300,225;cream=np.array([233,221,192])/255;cells=[]
for n in names:
    b,w=[np.asarray(Image.open(d/f'{n}-{k}.png').convert('RGB')).astype(float)/255 for k in ('black','white')];a=np.clip(1-(w-b).mean(2),0,1)
    ys=np.where(a.max(1)>.5)[0];xs=np.where(a.max(0)>.5)[0];y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max();h,l=a.shape;yy,xx=np.mgrid[0:h,0:l]
    s=np.exp(-(((xx-(x0+x1)/2)/((x1-x0)*.44))**2+((yy-y1+16)/30)**2)**1.4)*.42;s=gaussian_filter(s,9)
    im=(cream*(1-s[...,None])+np.array([.36,.27,.17])*s[...,None])*(1-a[...,None])+b;im=Image.fromarray((np.clip(im,0,1)*255+.5).astype('uint8'))
    if n.split('_')[0] in HEADS:t=(y1-y0)*.60;cx=x0+t*4/3*.42;top=y0-t*.08;box=(cx-t*2/3,top,cx+t*2/3,top+t)
    else:t=max((y1-y0)/.86,(x1-x0)/.90*.75);cx=(x0+x1)/2;top=(y1+t*.075)-t;box=(cx-t*2/3,top,cx+t*2/3,top+t)
    box=tuple(int(round(q)) for q in box);big=Image.new('RGB',(box[2]-box[0],box[3]-box[1]),'#e9ddc0');big.paste(im,(-box[0],-box[1]));cells.append(big.resize((W,H),Image.LANCZOS))
sheet=Image.new('RGB',(W*5,H*((len(cells)+4)//5)),'#e9ddc0')
for i,c in enumerate(cells):sheet.paste(c,(i%5*W,i//5*H))
out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else pathlib.Path(__file__).resolve().parents[2]/'assets/textures/rider-gestures/horse.webp';sheet.save(out,quality=86);print(out.stat().st_size,sheet.size)
