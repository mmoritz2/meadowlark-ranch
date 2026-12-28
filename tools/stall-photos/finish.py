# finish.py DIR : the photographs of shoot.cjs as small webp files, and the list of breeds that have one
import sys,os,glob,json,hashlib
from PIL import Image
D=sys.argv[1];R=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));O=R+'/assets/menu-stall/photos'
SIZE={'wide':(1280,720),'phone':(1280,589)};keys=set();n=0
for s in SIZE:os.makedirs(f'{O}/{s}',exist_ok=True)
for f in sorted(glob.glob(D+'/*-*.png')):
    k,s=os.path.basename(f)[:-4].rsplit('-',1);im=Image.open(f).convert('RGB').resize(SIZE[s],Image.LANCZOS)
    im.save(f'{O}/{s}/{k}.webp',quality=68,method=6);keys.add(k);n+=os.path.getsize(f'{O}/{s}/{k}.webp')
print(len(keys),'breeds',round(n/1e6,1),'MB')
import re
p=R+'/assets/menu-stall/photos.mjs';t=open(p).read();have=sorted(os.path.basename(f)[:-5] for f in glob.glob(O+'/wide/*.webp') if not f.endswith('/empty.webp'))
t,c=re.subn(r"new Set\('[^']*'\.split",lambda m:"new Set('"+' '.join(have)+"'.split",t);assert c==1;open(p,'w').write(t);print(len(have),'in the list')
