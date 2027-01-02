# get.py RES OUTDIR ids… : photographs of the sky from Poly Haven (CC0)
import json,os,sys,urllib.request
RES,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
def get(u):return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'model-search'}),timeout=120).read()
for k in sys.argv[3:]:
    p=os.path.join(OUT,k+'.hdr')
    if os.path.exists(p):continue
    try:
        u=json.loads(get('https://api.polyhaven.com/files/'+k))['hdri'][RES]['hdr']['url'];assert u.startswith('https://dl.polyhaven.org/')
        b=get(u);assert b[:10] in(b'#?RADIANCE',) or b[:6]==b'#?RGBE',b[:12];open(p,'wb').write(b);print(k,len(b)//1000,'k',flush=True)
    except Exception as e:print(k,'FAILED',repr(e)[:160],flush=True)
