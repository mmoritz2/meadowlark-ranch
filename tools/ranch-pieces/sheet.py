"""Puts the pictures of shoot.cjs on one sheet and writes the row of names into assets/ranch-pieces.mjs."""
import json,os,re,sys
from PIL import Image
src=sys.argv[1];here=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets')
keys=[k for k in json.load(open(os.path.join(src,'keys.json'))) if os.path.exists(os.path.join(src,k+'.png'))];COLS=8;W,H=240,192
get=lambda n,w,h:Image.open(os.path.join(src,n+'.png')).convert('RGB').resize((w,h),Image.LANCZOS)
s=Image.new('RGB',(COLS*W,-(-len(keys)//COLS)*H),(211,220,184))
for i,k in enumerate(keys):s.paste(get(k,W,H),(i%COLS*W,i//COLS*H))
s.save(os.path.join(here,'ranch-pieces.webp'),quality=80,method=6)
f=os.path.join(here,'ranch-pieces.mjs');t=open(f).read();t=re.sub(r'/\*row\*/.*?/\*end\*/','/*row*/'+','.join("'"+k+"'" for k in keys)+'/*end*/',t,flags=re.S);open(f,'w').write(t)
if os.path.exists(os.path.join(src,'crop-carrot.png')):
    c=Image.new('RGB',(3*360,270))
    for i,k in enumerate(('carrot','lettuce','pumpkin')):p=get('crop-'+k,360,288);c.paste(p.crop((0,9,360,279)),(i*360,0))
    c.save(os.path.join(here,'yard','crops.webp'),quality=82,method=6)
print(len(keys),'pieces',s.size,os.path.getsize(os.path.join(here,'ranch-pieces.webp'))//1024,'KB')
