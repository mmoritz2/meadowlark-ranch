"""The painted wall in the old mine: five horses that run through a day, painted with ochre, charcoal and chalk.

The outlines are our own horses, photographed from the side by tools/app-icon/draw.cjs (IN holds p1-white.png, p1-black.png …).
     python3 tools/mine/paint.py IN [OUT.webp]
The picture has colour in RGB and in alpha how much pigment lies there; assets/mine/rock.js lays it on the rock."""
import sys,re,os
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter
IN=sys.argv[1];ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));OUT=sys.argv[2] if len(sys.argv)>2 else ROOT+'/assets/textures/mine/painted-wall.webp'
W,H=2048,768;rng=np.random.default_rng(5)
def blur(a,r):
    return gaussian_filter(np.float32(a),r,mode='nearest')
def noise(w,h,step,seed):
    r=np.random.default_rng(seed);g=r.random((h//step+3,w//step+3)).astype(np.float32);return np.asarray(Image.fromarray(g).resize((w+2*step,h+2*step),Image.BICUBIC))[step:step+h,step:step+w]
def fbm(w,h,step,seed):
    a=0;t=0;k=1.
    while step>=2:
        a=a+k*noise(w,h,step,seed);t+=k;k*=.55;step//=2;seed+=7
    return a/t
soft=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rgb=np.zeros((H,W,3),np.float32);alpha=np.zeros((H,W),np.float32)
def lay(col,a,x0,y0):
    h,w=a.shape;X0,Y0=max(0,x0),max(0,y0);X1,Y1=min(W,x0+w),min(H,y0+h);a=a[Y0-y0:Y1-y0,X0-x0:X1-x0,None];c=np.broadcast_to(np.float32(col),(h,w,3))[Y0-y0:Y1-y0,X0-x0:X1-x0]
    was=alpha[Y0:Y1,X0:X1,None];new=a+was*(1-a);rgb[Y0:Y1,X0:X1]=np.where(new>1e-4,(c*a+rgb[Y0:Y1,X0:X1]*was*(1-a))/np.maximum(new,1e-4),0);alpha[Y0:Y1,X0:X1]=new[...,0]
CHAR=(.055,.045,.040);RED=(.40,.115,.040);OCHRE=(.62,.30,.075);GOLD=(.74,.47,.15);CHALK=(.86,.80,.68);SUN=(.50,.19,.030)
def horse(name,x,foot,size,body,seed,dots=0):
    w=np.float32(Image.open(f'{IN}/{name}-white.png').convert('RGB'))/255;b=np.float32(Image.open(f'{IN}/{name}-black.png').convert('RGB'))/255
    m=1-np.clip((w-b).mean(2),0,1);lum=(b/np.maximum(m,.05)[...,None]).mean(2);ys,xs=np.where(m>.5);bx=(max(0,xs.min()-60),max(0,ys.min()-60),min(m.shape[1],xs.max()+60),min(m.shape[0],ys.max()+60))
    fade=np.clip(np.minimum(np.arange(m.shape[1]),np.arange(m.shape[1])[::-1])/90,0,1)[None];m=m*(1-(1-fade)*(noise(m.shape[1],m.shape[0],24,seed)*.6+.4)>.35)*np.clip(fade*3,0,1)   # a tail that leaves the photograph thins out
    s=size/(ys.max()-ys.min());x=x-int((xs.min()-bx[0])*s);cut=lambda a:np.asarray(Image.fromarray(np.float32(a)).crop(bx).resize((int((bx[2]-bx[0])*s),int((bx[3]-bx[1])*s)),Image.LANCZOS))
    m=np.clip(cut(m),0,1);lum=np.clip(cut(lum),0,1);h,wd=m.shape
    # an old hand: the outline wanders a little
    dy,dx=np.mgrid[0:h,0:wd];jx=(fbm(wd,h,64,seed)-.5)*9;jy=(fbm(wd,h,64,seed+50)-.5)*9;ix=np.clip(dx+jx,0,wd-1).astype(int);iy=np.clip(dy+jy,0,h-1).astype(int);m=m[iy,ix];lum=lum[iy,ix]
    wear=fbm(wd,h,48,seed+90);grain=rng.random((h,wd)).astype(np.float32);grit=blur(grain,1.0);grit=(grit-grit.mean())/grit.std()
    ink=lambda a,k=1.:np.clip(a*np.clip(.92+.22*grit-.95*soft(.50,.72,wear)*k,0,1),0,1)
    up=np.linspace(0,1,h)[:,None];y0=np.argmax(m>.5,0)
    # pigment blown on with the mouth: thick along the back, thin at the belly
    inner=blur(m,14);cover=m*np.clip(1.10-1.0*soft(.30,.66,up+.10*(wear-.5)),.0,1)
    lay(CHALK,ink(m*soft(.34,.55,up)*(1-soft(.60,.74,up))*.62),x,foot-h+int(60*s))
    lay(body,ink(cover*(.60+.36*blur(grain,5)/.5)*.95),x,foot-h+int(60*s))
    dark=m*soft(.36,.20,lum);lay(CHAR,ink(blur(dark,1.1)*.93,.8),x,foot-h+int(60*s))
    edge=np.clip(blur(m,1.6)-blur(m,5.6),0,1)*3.1;wide=.55+.9*noise(wd,h,72,seed+12);lay(CHAR,ink(np.clip(edge*wide,0,1)*.95,.7),x,foot-h+int(60*s))
    gx=np.gradient(blur(lum,2.2));fold=np.clip(np.hypot(*gx)*26-.42,0,1)*soft(.7,.98,inner);lay(CHAR,ink(blur(fold,1.)*.40),x,foot-h+int(60*s))
    if dots:
        D=Image.new('L',(wd,h));d=ImageDraw.Draw(D);r=np.random.default_rng(seed+3)
        for _ in range(400):
            px,py=r.integers(0,wd),r.integers(0,h)
            if inner[py,px]>.985 and up[py,0]<.5:
                q=r.uniform(5,8);d.ellipse((px-q,py-q,px+q,py+q),fill=230);inner[max(0,py-26):py+26,max(0,px-26):px+26]=0
        lay(CHAR,ink(blur(np.float32(D)/255,1.4)*.85),x,foot-h+int(60*s))
def curve(path,size,wide):
    """a sign of the clock (24 x 24) as brush strokes"""
    im=Image.new('L',(size,size));d=ImageDraw.Draw(im);k=size/24
    from math import sin,cos,pi,atan2,sqrt,acos
    for p in path:
        t=re.findall(r'[MLQHVZaAz]|-?\d*\.?\d+',p);i=0;x=y=sx=sy=0;pts=[];cmd=None
        def flush():
            if len(pts)>1:
                for a,b in zip(pts,pts[1:]):
                    n=max(1,int(np.hypot(b[0]-a[0],b[1]-a[1])*k/2))
                    for q in range(n+1):
                        X=(a[0]+(b[0]-a[0])*q/n)*k;Y=(a[1]+(b[1]-a[1])*q/n)*k;r=wide*(.8+.35*rng.random());d.ellipse((X-r,Y-r,X+r,Y+r),fill=255)
        num=lambda:float(t[i])
        while i<len(t):
            if re.match(r'[A-Za-z]',t[i]):cmd=t[i];i+=1
            if cmd in 'Zz':pts.append((sx,sy));continue
            g=lambda n:[float(v) for v in t[i:i+n]]
            if cmd=='M':flush();x,y=g(2);i+=2;pts=[(x,y)];sx,sy=x,y;cmd='L'
            elif cmd=='L':x,y=g(2);i+=2;pts.append((x,y))
            elif cmd=='H':x=g(1)[0];i+=1;pts.append((x,y))
            elif cmd=='V':y=g(1)[0];i+=1;pts.append((x,y))
            elif cmd=='Q':
                a,b,c,e=g(4);i+=4;X,Y=x,y
                for q in range(1,13):u=q/12;pts.append(((1-u)**2*X+2*u*(1-u)*a+u*u*c,(1-u)**2*Y+2*u*(1-u)*b+u*u*e))
                x,y=c,e
            elif cmd in 'aA':
                rx,ry,rot,big,sw,ex,ey=g(7);i+=7
                if cmd=='a':ex+=x;ey+=y
                if abs(ex-x)+abs(ey-y)<.1:                      # a whole ellipse, begun at its top
                    for q in range(1,41):u=q/40*2*pi;pts.append((x+rx*sin(u),y+ry-ry*cos(u)))
                else:                                           # half of one
                    cx,cy=(x+ex)/2,(y+ey)/2;a0=atan2(y-cy,x-cx)
                    for q in range(1,21):u=a0+(pi if sw else -pi)*q/20;pts.append((cx+rx*cos(u),cy+ry*sin(u)))
                x,y=ex,ey
        flush()
    return np.float32(im)/255
SIGN=dict(re.findall(r"^ (\w+):(\[.*?\]),?$",open(ROOT+'/assets/shadow-clock/pictures.mjs').read().split('export const SIGNS')[1].split('});')[0],re.M));SIGN={k:re.findall(r"'([^']+)'",v) for k,v in SIGN.items()}
def sign(k,cx,cy,size,col):
    a=curve(SIGN[k],size,size*.024);w=fbm(size,size,32,int(cx));halo=blur(a,9)*.42
    lay(CHALK,np.clip(halo*(1.2-w),0,1),cx-size//2,cy-size//2);lay(col,np.clip(blur(a,1.2)*np.clip(1.25-1.1*soft(.45,.75,w)+.0,0,1),0,1)*.95,cx-size//2,cy-size//2)
# the ground they run on, a few strokes
for q in range(3):
    xs=np.arange(W);y=690+q*14+10*np.sin(xs*.004+q)+8*(noise(W,8,128,60+q)[0]-.5);d=np.abs(np.arange(H)[:,None]-y[None]);a=np.exp(-(d/(2.5+2*noise(W,8,64,70+q)[0]))**2)*soft(.35,.6,noise(W,8,90,80+q)[0]);lay(RED,np.float32(a*.55),0,0)
horse('p1',44,676,258,OCHRE,101);horse('p2',412,672,274,RED,202);horse('p8',806,664,300,GOLD,303);horse('p5',1240,672,268,OCHRE,404,1);horse('p6',1668,678,258,RED,505)
for k,x,y,c in (('dew',205,275,CHAR),('bees',600,172,RED),('short',1010,118,SUN),('grass',1440,172,RED),('gold',1830,275,CHAR)):sign(k,x,y,170,c)
# the way of the sun, dots of red from one sign to the next
for t in np.linspace(.03,.97,54):
    x=205+t*(1830-205);y=275-(1-((t-.5)*2)**2)*157+0;
    if min(abs(x-v) for v in (205,600,1010,1440,1830))<112:continue
    q=np.zeros((28,28),np.float32);yy,xx=np.mgrid[0:28,0:28];q=soft(8.5,5.,np.hypot(xx-14,yy-14))*(.6+.4*rng.random());lay(RED,np.float32(q*.85),int(x)-14,int(y)-14)
a=np.clip(alpha,0,1);im=np.dstack([np.clip(rgb,0,1)**(1/2.2),a]);Image.fromarray((im*255+.5).astype(np.uint8),'RGBA').save(OUT,quality=84,alpha_quality=80,method=6,exact=True)
print(OUT,os.path.getsize(OUT)//1024,'kB')
wall=np.float32([.40,.30,.20])*(.75+.5*fbm(W,H,128,9))[...,None];Image.fromarray((np.clip(wall*(1-a[...,None]*.9)+rgb*a[...,None]*.9,0,1)**(1/2.2)*255).astype(np.uint8)).save(IN+'/wall.jpg',quality=88)
