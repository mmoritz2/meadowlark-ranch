# finish.py DIR shots.json (after draw.cjs) : horse in front of a painted sky, with light from the sky around the edges
import sys,json,numpy as np
from PIL import Image,ImageFilter
D=sys.argv[1];S=json.load(open(sys.argv[2]))
L=lambda f:np.asarray(Image.open(f).convert('RGB'),float)/255
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
def blur(a,r):
    if a.ndim==2:return np.asarray(Image.fromarray((np.clip(a,0,1)*65535).astype('uint16').astype('int32'),'I').convert('F').filter(ImageFilter.BoxBlur(0)) if 0 else gauss(a,r))
    return np.stack([gauss(a[...,i],r) for i in range(a.shape[2])],-1)
import cv2
gauss=lambda a,r:cv2.GaussianBlur(a.astype('float32'),(0,0),r)
def sky(s,N):
    y=np.linspace(0,1,N)[:,None];x=np.linspace(0,1,N)[None,:];c=[hexc(k) for k in s['sky']];p=np.linspace(0,1,len(c));img=np.stack([np.interp(y[:,0],p,[k[i] for k in c]) for i in range(3)],-1)[:,None,:].repeat(N,1)
    u,v,r,col=s['glow'];d=np.sqrt((x-u)**2+(y-v)**2)/r;g=np.clip(np.exp(-(d*1.9)**2),0,1)[...,None];img=1-(1-img)*(1-g*hexc(col)*.95)
    rng=np.random.default_rng(s.get('seed',5))
    for _ in range(s.get('bokeh',0)):
        cx,cy,cr,a=rng.random(),.45+.55*rng.random(),.015+.05*rng.random(),.05+.16*rng.random();q=np.sqrt((x-cx)**2+(y-cy)**2)/cr;disk=1/(1+np.exp((q-1)*22))*(.75+.25*np.clip(q,0,1)**3);img=1-(1-img)*(1-(disk*a)[...,None]*np.array([1,.90,.70]))
    return img
def grade(c,sat,con,gain):
    c=np.clip(c*gain,0,None);l=(c*[.3,.59,.11]).sum(-1,keepdims=True);c=l+(c-l)*sat;c=np.clip(c,0,1);return np.clip(c+(con*(c-.5)*(1-np.abs(2*c-1))*1.0),0,1)
for s in S:
    b,w=L(f"{D}/{s['name']}-black.png"),L(f"{D}/{s['name']}-white.png");N=b.shape[0]
    a=np.clip(1-(w-b).mean(-1),0,1);fg=b/np.maximum(a[...,None],1e-3)*(a[...,None]>1e-3);fg=np.clip(fg,0,1)
    fg=grade(fg,s.get('sat',1.25),s.get('con',.35),s.get('gain',1.15))
    G=s.get('gamma',1);fg=fg**G;fg=np.where(fg>.78,.78+.22*(1-np.exp(-(fg-.78)/.22)),fg)
    bg=sky(s,N);soft=blur(a,N*.012);edge=np.clip((1-soft)*2,0,1)*a;soft2=blur(a,N*.045);wide=np.clip((1-soft2)*1.5,0,1)*a
    lit=blur(bg,N*.03)
    side=np.clip(.35+.9*(np.linspace(0,1,N)[None,:]),0,1.2)
    k=s.get('wrap',.8);fg=1-(1-fg)*(1-np.clip((edge*.75+wide*.35)*side*k,0,1)[...,None]*lit)
    img=bg*(1-a[...,None])+fg*a[...,None]
    bloom=blur(np.clip(img-.72,0,1),N*.02);img=1-(1-img)*(1-np.clip(bloom*.9,0,1))
    yy,xx=np.mgrid[0:N,0:N]/N;vig=1-.20*np.clip(((xx-.5)**2+(yy-.5)**2)*2.2-.25,0,1);img=img*vig[...,None]
    im=Image.fromarray((np.clip(img,0,1)*255).round().astype('uint8')).resize((1024,1024),Image.LANCZOS);im.save(f"{D}/{s['name']}.png")
