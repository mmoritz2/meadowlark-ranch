"""slim-pictures.py : PNG pictures of the first visit as WebP.
The plants' eight views (world/undergrowth) without any loss; the three pictures inside the palm at quality 95.
Needs cwebp. Writes the new files, the plants' list (views.json) and the palm's record. The PNGs stay for artists."""
import json,struct,subprocess,hashlib,os,sys,io
import numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','models')
sha=lambda b:hashlib.sha256(b).hexdigest()
def webp(png,*how):
    a,b='/tmp/slim-%d.png'%os.getpid(),'/tmp/slim-%d.webp'%os.getpid();open(a,'wb').write(png)
    subprocess.run(['cwebp','-quiet',*how,'-metadata','none',a,'-o',b],check=True);d=open(b,'rb').read();os.remove(a);os.remove(b);return d
def plants():
    d=os.path.join(R,'world','undergrowth');p=os.path.join(d,'views.json');c=json.load(open(p));was=now=0
    for plant in c['plants']:
        for f in plant['files'].values():
            old=open(os.path.join(d,f['file'].replace('.webp','.png')),'rb').read();new=webp(old,'-lossless','-exact','-z','9')
            A,B=(np.asarray(Image.open(io.BytesIO(x)).convert('RGBA')) for x in(old,new));assert (A==B).all(),f['file']
            f.update(file=f['file'].replace('.png','.webp'),bytes=len(new),sha256=sha(new));open(os.path.join(d,f['file']),'wb').write(new);was+=len(old);now+=len(new)
    open(p,'w').write(json.dumps(c,indent=2)+'\n');print('plants',was,'->',now)
def palm():
    p=os.path.join(R,'oasis','next_spring_palm.glb');b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
    pics={i['bufferView']:i for i in j['images']};out=bytearray()
    for k,v in enumerate(j['bufferViews']):
        d=B[v.get('byteOffset',0):][:v['byteLength']]
        if k in pics and pics[k]['mimeType']=='image/png':
            d=webp(d,'-q','95','-alpha_q','100','-exact','-m','6','-sharp_yuv');pics[k]['mimeType']='image/webp'
        while len(out)%4:out.append(0)
        v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
    while len(out)%4:out.append(0)
    for t in j['textures']:
        if 'source' in t:t.setdefault('extensions',{})['EXT_texture_webp']={'source':t.pop('source')}
    for key in('extensionsUsed','extensionsRequired'):j[key]=sorted(set(j.get(key,[]))|{'EXT_texture_webp'})
    j['buffers'][0]['byteLength']=len(out);t=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();t+=b' '*(-len(t)%4)
    g=struct.pack('<4sII',b'glTF',2,28+len(t)+len(out))+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',len(out),b'BIN\0')+out;open(p,'wb').write(g)
    m=os.path.join(R,'oasis','manifest.json');r=json.load(open(m));r.update(sha256=sha(g),bytes=len(g),sourceFileModified='The three pictures were saved again as WebP (quality 95). Shapes unchanged.');open(m,'w').write(json.dumps(r,indent=2,ensure_ascii=False)+'\n');print('palm',len(b),'->',len(g))
if sys.argv[1]=='plants':plants()
elif sys.argv[1]=='palm':palm()
