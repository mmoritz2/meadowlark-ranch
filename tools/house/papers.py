"""Wall papers and rugs of the rooms, drawn here from nothing: python3 papers.py OUTDIR. Every paper repeats after 1024 dots (0.72 m of wall)."""
import sys,math,random,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
O=sys.argv[1];N=1024;K=3
def rgb(h):return tuple(int(h[i:i+2],16) for i in(1,3,5))
def mix(a,b,t):return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
class Tile:
    """draws everything nine times, so that it goes over the edge and comes in again on the other side"""
    def __init__(s,color,w=N,h=N,wrap=True):s.w,s.h=w,h;s.im=Image.new('RGB',(w*K,h*K),rgb(color));s.d=ImageDraw.Draw(s.im);s.off=[(i*w,j*h) for i in(-1,0,1) for j in(-1,0,1)] if wrap else [(0,0)]
    def poly(s,p,c):
        for ox,oy in s.off:
            q=[((x+ox)*K,(y+oy)*K) for x,y in p]
            if max(a for a,_ in q)<0 or min(a for a,_ in q)>s.w*K or max(b for _,b in q)<0 or min(b for _,b in q)>s.h*K:continue
            s.d.polygon(q,fill=c)
    def line(s,p,w0,w1,c):
        n=len(p)
        for ox,oy in s.off:
            if max(a+ox for a,_ in p)<-20 or min(a+ox for a,_ in p)>s.w+20 or max(b+oy for _,b in p)<-20 or min(b+oy for _,b in p)>s.h+20:continue
            for i,(x,y) in enumerate(p):
                r=(w0+(w1-w0)*i/max(1,n-1))/2*K;s.d.ellipse(((x+ox)*K-r,(y+oy)*K-r,(x+ox)*K+r,(y+oy)*K+r),fill=c)
    def dot(s,x,y,r,c):
        for ox,oy in s.off:s.d.ellipse(((x+ox-r)*K,(y+oy-r)*K,(x+ox+r)*K,(y+oy+r)*K),fill=c)
    def done(s,name,grain=5,q=84,soft=.6):
        im=s.im.resize((s.w,s.h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft));a=np.asarray(im).astype(np.float32);r=np.random.default_rng(7);g=r.normal(0,1,(s.h,s.w));g=(g+np.roll(g,1,0)+np.roll(g,1,1)+np.roll(g,2,1))/2;a+=g[...,None]*grain*.5
        im=Image.fromarray(np.clip(a,0,255).astype(np.uint8));f=f'{O}/{name}.webp';im.save(f,quality=q,method=6);print(name,os.path.getsize(f)//1024,'KB')
def curve(p0,p1,p2,p3,n=60):return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in np.linspace(0,1,n)]
def leaf(T,x,y,a,l,w,c,vein=None):
    p=[]
    for s in(1,-1):
        ts=np.linspace(0,1,16) if s>0 else np.linspace(1,0,16)
        for t in ts:
            u=l*t;v=s*w*math.sin(math.pi*t**.8)*(1-.25*t);p.append((x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)))
    T.poly(p,c)
    if vein:T.line([(x+l*t*math.cos(a),y+l*t*math.sin(a)) for t in np.linspace(.08,.86,18)],1.6,.8,vein)
def clover(T,x,y,r,a,c,c2):
    for k in range(3):
        b=a+k*2.094;cx,cy=x+r*.62*math.cos(b),y+r*.62*math.sin(b);p=[]
        for t in np.linspace(0,2*math.pi,40):
            q=r*.56*(1-.20*max(0,math.cos(t))**8);p.append((cx+q*math.cos(t+b),cy+q*math.sin(t+b)))
        T.poly(p,c);T.line([(x+r*q*math.cos(b),y+r*q*math.sin(b)) for q in np.linspace(.1,.95,14)],1.6,.8,c2)
def blossom(T,x,y,r,c,c2,c3):
    for ring,(n,q) in enumerate(((11,1),(8,.70),(5,.42))):
        for k in range(n):
            a=k*2*math.pi/n+ring*.3;leaf(T,x,y,a,r*q,r*.17,mix(c,c2,ring/2.2))
    T.dot(x,y,r*.14,c3)
def sprig():
    T=Tile('#f0ead6');g,g2=rgb('#87a071'),rgb('#6d8a5b');p,p2=rgb('#d39a90'),rgb('#e9c0b4');R=random.Random(4)
    for i in range(4):
        for j in range(4):
            x=(i+.5*(j%2))*256+64;y=j*256+150;f=1 if (i+j)%2 else -1;big=(i*3+j)%2==0;s=1.0 if big else .82
            st=curve((x,y+95*s),(x+f*10,y+40*s),(x-f*26,y),(x+f*8,y-62*s));T.line(st,3.4,2.2,g2)
            for k,(t,side,l) in enumerate(((.22,1,40),(.34,-1,44),(.50,1,38),(.62,-1,32),(.74,1,24))):
                px,py=st[int(t*59)];a=-math.pi/2+side*f*(.95-.2*t);leaf(T,px,py,a,l*s*1.15,8.5*s,g if k%2 else mix(g,rgb('#f0ead6'),.18),mix(g,rgb('#f0ead6'),.45))
            ex,ey=st[-1]
            if big:blossom(T,ex,ey-6,25*s,p,p2,rgb('#caa04f'))
            else:clover(T,ex,ey-6,24*s,-math.pi/2,g,mix(g,rgb('#f0ead6'),.5))
            for q in(-1,1):T.dot(x+q*88,y-18+q*22,3.2,mix(p,rgb('#f0ead6'),.25))
    T.done('paper_sprig')
def swallow():
    T=Tile('#cddadf');ink=rgb('#4a6076');light=rgb('#f3efe3');br=rgb('#8fa6b0');L=rgb('#a5b9ba')
    def bird(x,y,a,s,f):
        def P(pts):return [(x+(u*math.cos(a)-v*f*math.sin(a))*s,y+(u*math.sin(a)+v*f*math.cos(a))*s) for u,v in pts]
        w1=curve((8,-3),(-2,-40),(-34,-66),(-78,-74),24)+curve((-78,-74),(-50,-48),(-30,-26),(-16,-2),24);w2=curve((10,2),(4,30),(-14,54),(-50,72),24)+curve((-50,72),(-32,46),(-22,24),(-16,4),24)
        T.poly(P(w2),mix(ink,rgb('#cddadf'),.18));T.poly(P(curve((-20,-5),(-50,-8),(-74,-16),(-104,-20),20)+curve((-104,-20),(-78,-8),(-60,-2),(-52,0),14)+curve((-52,0),(-60,4),(-78,12),(-100,22),14)+curve((-100,22),(-72,14),(-48,8),(-20,6),20)),ink)
        T.poly(P(curve((44,0),(36,-12),(4,-12),(-26,-4),20)+curve((-26,-4),(-8,12),(26,14),(44,0),20)),ink);T.poly(P(curve((30,4),(20,12),(-4,11),(-20,3),18)+curve((-20,3),(-4,4),(14,3),(30,4),18)),light);T.poly(P(w1),ink)
        T.poly(P([(42,-3),(54,1),(42,4)]),ink);T.poly(P(curve((43,1),(40,8),(30,9),(27,3),12)),rgb('#b9785e'))
    def branch(x,y,f):
        st=curve((x-150*f,y+30),(x-60*f,y-10),(x+40*f,y+50),(x+170*f,y-8),90);T.line(st,4.2,1.8,br)
        for k in range(8,86,8):
            px,py=st[k];a=math.atan2(st[k+3][1]-st[k][1],st[k+3][0]-st[k][0]);side=1 if (k//8)%2 else -1;leaf(T,px,py,a+side*.85,36,8,L if side>0 else mix(L,light,.35),br)
        for k in(20,52,84):
            px,py=st[k];q=py-34;T.line([(px,py),(px+4*f,py-17),(px+3*f,q)],1.8,1.4,br)
            for n in range(5):leaf(T,px+3*f,q,n*1.2566-1.57,15,5.6,light)
            T.dot(px+3*f,q,3.2,rgb('#c9a35c'))
    branch(230,250,1);branch(742,762,-1);bird(500,120,-.35,1.05,1);bird(700,330,2.7,.86,-1);bird(180,560,-.55,.95,1);bird(330,830,2.95,1.05,-1);bird(930,560,-.15,.8,1)
    T.done('paper_swallow')
def stripe():
    T=Tile('#f3e3b6')
    for i in range(8):
        x=i*128;T.poly([(x,0),(x+64,0),(x+64,N),(x,N)],rgb('#ebd08f'))
        for u,w,c in((6,2,'#f8edcb'),(56,2,'#f8edcb'),(94,3,'#e3c47f'),(88,1.4,'#e3c47f'),(101,1.4,'#e3c47f')):T.poly([(x+u,0),(x+u+w,0),(x+u+w,N),(x+u,N)],rgb(c))
        for j in range(8):clover(T,x+32,j*128+(64 if i%2 else 0),9,-1.571,rgb('#f8edcb'),rgb('#ebd08f'))
    T.done('paper_stripe',4)
def star():
    T=Tile('#2c3b57');R=random.Random(11);gold=rgb('#e2c687');pale=rgb('#93a6c6')
    def s(x,y,r,c,n=8,k=.30):T.poly([(x+(r if i%2==0 else r*k)*(1 if i%4==0 or i%2 else .62)*math.cos(i*math.pi/n),y+(r if i%2==0 else r*k)*(1 if i%4==0 or i%2 else .62)*math.sin(i*math.pi/n)) for i in range(2*n)],c)
    pts=[]
    while len(pts)<34:
        x,y=R.random()*N,R.random()*N
        if all(min(abs(x-a),N-abs(x-a))**2+min(abs(y-b),N-abs(y-b))**2>112**2 for a,b in pts):pts.append((x,y))
    for i,(x,y) in enumerate(pts):s(x,y,R.choice((20,25,31)),gold) if i%2==0 else s(x,y,R.choice((9,12)),pale)
    for _ in range(170):
        x,y=R.random()*N,R.random()*N
        if all(min(abs(x-a),N-abs(x-a))**2+min(abs(y-b),N-abs(y-b))**2>34**2 for a,b in pts):T.dot(x,y,R.choice((1.5,2,2.6)),mix(rgb('#2c3b57'),pale,R.choice((.4,.7,1))))
    T.done('paper_star',3)
# ---- rugs: 1024 dots along the longer side ----
def weave(im,name,amp=.10,q=84):
    a=np.asarray(im).astype(np.float32)/255;h,w,_=a.shape;y,x=np.mgrid[0:h,0:w];r=np.random.default_rng(3);n=r.normal(0,1,(h//2+1,w//4+1));n=np.asarray(Image.fromarray(n.astype(np.float32)).resize((w,h),Image.BILINEAR));rib=np.sin(y*math.pi/2.5+np.sin(x*.8)*.5);wear=r.normal(0,1,(9,13));wear=np.asarray(Image.fromarray(wear.astype(np.float32)).resize((w,h),Image.BICUBIC))
    a*=1+amp*.45*rib[...,None]+amp*.55*n[...,None]+.035*wear[...,None];im=Image.fromarray(np.clip(a*255,0,255).astype(np.uint8));f=f'{O}/{name}.webp';im.save(f,quality=q,method=6);print(name,im.size,os.path.getsize(f)//1024,'KB')
def cut(T,size):return T.im.resize(size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))
def frame(T,w,h,m,c):T.poly([(m,m),(w-m,m),(w-m,h-m),(m,h-m)],rgb(c))
def rug_star():
    w,h=1024,683;T=Tile('#7d2a25',w,h,False)
    for m,c in((22,'#e6d3b0'),(34,'#8e322b'),(70,'#e6d3b0'),(78,'#2f3a4a'),(92,'#a23a30')):frame(T,w,h,m,c)
    for x in range(40,w-20,36):
        for y in(52,h-52):T.poly([(x,y-13),(x+13,y),(x,y+13),(x-13,y)],rgb('#e6d3b0'))
    for y in range(86,h-60,36):
        for x in(52,w-52):T.poly([(x,y-13),(x+13,y),(x,y+13),(x-13,y)],rgb('#e6d3b0'))
    def star8(cx,cy,r):
        q=r*math.sqrt(2)/2*.0+r*.5
        for i in range(8):
            a=i*math.pi/4;b=a+math.pi/4;m=r*.5412
            for f,(c1,c2) in enumerate((('#e9d8b6','#cbb084'),)):
                p0=(cx,cy);p1=(cx+m*math.cos(a),cy+m*math.sin(a));p2=(cx+r*math.cos(a+math.pi/8),cy+r*math.sin(a+math.pi/8));p3=(cx+m*math.cos(b),cy+m*math.sin(b));T.poly([p0,p1,p2],rgb(c1));T.poly([p0,p2,p3],rgb(c2))
                e=.52;T.poly([(cx+(x-cx)*e,cy+(y-cy)*e) for x,y in(p0,p1,p2,p3)],rgb('#2f3a4a' if i%2 else '#c98a3f'))
    star8(w/2,h/2,222)
    for x in(215,w-215):star8(x,h/2,112)
    for x in(150,w-150):
        for y in(158,h-158):star8(x,y,46)
    weave(cut(T,(w,h)),'rug_star')
def rug_blue():
    w,h=1024,706;T=Tile('#e7dfcd',w,h,False)
    for m,c in((20,'#3f5a78'),(62,'#e7dfcd'),(72,'#6f8aa6'),(80,'#e7dfcd'),(118,'#dcd2bc')):frame(T,w,h,m,c)
    def wave_(x0,y0,x1,y1,n):
        for i in range(n):
            t=(i+.5)/n;x,y=x0+(x1-x0)*t,y0+(y1-y0)*t;blossom(T,x,y,15,rgb('#e7dfcd'),rgb('#c9d5df'),rgb('#caa256')) if i%2 else [leaf(T,x,y,a+math.atan2(y1-y0,x1-x0),22,5.5,rgb('#b9c9d6')) for a in(.4,-.4,2.74,-2.74)]
    wave_(20,41,w-20,41,27);wave_(20,h-41,w-20,h-41,27);wave_(41,52,41,h-52,17);wave_(w-41,52,w-41,h-52,17)
    for i in range(13):
        for j in range(8):
            x=160+i*(w-320)/12;y=160+j*(h-320)/7
            if (i+j)%2==0:T.poly([(x,y-11),(x+11,y),(x,y+11),(x-11,y)],rgb('#8aa1b8'));T.poly([(x,y-5),(x+5,y),(x,y+5),(x-5,y)],rgb('#e7dfcd'))
    weave(cut(T,(w,h)),'rug_blue',.09)
def rug_meadow():
    w,h=1024,683;T=Tile('#5f7257',w,h,False);R=random.Random(5)
    for m,c in((18,'#efe4c8'),(28,'#51654c'),(104,'#efe4c8'),(112,'#e9dcbc')):frame(T,w,h,m,c)
    cols=[('#d98f7c','#efc3b0','#d6a849'),('#e2b95c','#f3dc9c','#a8702f'),('#b9c6de','#e4e8ee','#d6a849'),('#c9718a','#ecb7bd','#e2b95c')]
    def garland(p,flip):
        T.line(p,4,4,rgb('#93a878'))
        for k in range(4,len(p)-4,9):
            x,y=p[k];a=math.atan2(p[k+2][1]-y,p[k+2][0]-x);s=1 if (k//9)%2 else -1;leaf(T,x,y,a+s*.9,27,6.5,rgb('#a9bd8b' if s>0 else '#8ba274'),rgb('#6f8560'))
            if (k//9)%3==0:c=cols[(k//27)%4];blossom(T,x+math.sin(a)*s*17,y-math.cos(a)*s*17,18,rgb(c[0]),rgb(c[1]),rgb(c[2]))
    def run(x0,y0,x1,y1,n):
        L=math.hypot(x1-x0,y1-y0);nx,ny=-(y1-y0)/L,(x1-x0)/L;return [(x0+(x1-x0)*t+nx*13*math.sin(t*n*math.pi),y0+(y1-y0)*t+ny*13*math.sin(t*n*math.pi)) for t in np.linspace(0,1,int(L/4))]
    garland(run(50,66,w-50,66,12),1);garland(run(50,h-66,w-50,h-66,12),1);garland(run(66,100,66,h-100,6),1);garland(run(w-66,100,w-66,h-100,6),1)
    for i in range(70):
        x,y=R.uniform(150,w-150),R.uniform(150,h-150);c=cols[i%4];s=R.uniform(.55,1)
        if i%2:blossom(T,x,y,17*s,rgb(c[0]),rgb(c[1]),rgb(c[2]))
        else:
            for a in(-2.2,-1.57,-.95):leaf(T,x,y,a,28*s,5.5*s,rgb('#93a878'),None)
    weave(cut(T,(w,h)),'rug_meadow',.09)
def rug_stripe():
    w,h=1024,372;T=Tile('#e8dcc3',w,h,False);x=0;R=random.Random(9);cs=['#9b4a38','#e8dcc3','#c98f4b','#e8dcc3','#4d6470','#e8dcc3','#7c8a5f','#e8dcc3'];i=0
    while x<w:
        a=R.choice((14,22,34)) if i%2==0 else R.choice((26,40,52));T.poly([(x,0),(x+a,0),(x+a,h),(x,h)],rgb(cs[i%8]))
        if i%2==0 and a>20:
            for y in range(0,h,22):T.poly([(x+4,y+11),(x+a/2,y+2),(x+a-4,y+11),(x+a/2,y+20)],rgb('#e8dcc3'))
        x+=a;i+=1
    im=T.im.resize((w,h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7));weave(im,'rug_stripe',.12)
def rug_braid():
    n=900;cs=[rgb(c) for c in('#5d7083','#e4d8be','#a4553f','#e4d8be','#7f8d68','#c9a262','#e4d8be','#5d7083','#a4553f','#dccdae','#7f8d68')];y,x=np.mgrid[0:n,0:n].astype(np.float32);u,v=(x-n/2+.5)/(n/2),(y-n/2+.5)/(n/2);r=np.hypot(u,v);a=np.arctan2(v,u);rings=22;k=r*rings+a/(2*math.pi)*1.0;i=np.floor(k).astype(int);f=k-i;L=np.maximum(r,.03)*rings*.62;pl=a/(2*math.pi)*np.round(np.maximum(1,i)*3.4)*2
    s1=np.sin(math.pi*(pl+f*1.1));s2=np.sin(math.pi*(pl-f*1.1)+1.57);out=np.zeros((n,n,3),np.float32);base=np.array([cs[(q*5+q//3)%len(cs)] for q in range(rings+3)],np.float32);alt=np.array([mix(cs[(q*5+q//3)%len(cs)],cs[(q*3+2)%len(cs)],.45) for q in range(rings+3)],np.float32)
    w=(s1>s2)[...,None];q=np.clip(i,0,rings+2);out=np.where(w,base[q],alt[q]);shade=.62+.38*np.clip(np.sin(math.pi*f),0,1)**.55;strand=.80+.20*np.abs(np.where(s1>s2,s1,s2));out*= (shade*strand)[...,None]
    im=Image.fromarray(np.clip(out,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.5));weave(im,'rug_braid',.07)
def rug_horse():
    """horses at a gallop, one behind the other: the outline is the game's own (assets/rider-road/runner.mjs)"""
    import re
    here=os.path.dirname(os.path.abspath(__file__));f=[q for q in(here+'/../../assets/rider-road/runner.mjs',here+'/../../wt/sky/assets/rider-road/runner.mjs') if os.path.exists(q)][0]
    run=[(float(a),float(b)) for a,b in re.findall(r'\[(-?[\d.]+),(-?[\d.]+)\]',open(f).read())]
    w,h=1024,683;T=Tile('#6b2f26',w,h,False)
    for m,c in((16,'#e4d2ac'),(26,'#6b2f26'),(84,'#e4d2ac'),(92,'#b98a45'),(100,'#33424c')):frame(T,w,h,m,c)
    def tri(x,y,a,c):T.poly([(x-a,y+a*.8),(x+a,y+a*.8),(x,y-a*.8)],c)
    for i in range(27):
        x=46+i*(w-92)/26;tri(x,55,15,rgb('#e4d2ac' if i%2 else '#c98f4b'));T.poly([(x-15,h-67),(x+15,h-67),(x,h-43)],rgb('#e4d2ac' if i%2 else '#c98f4b'))
    for i in range(1,16):
        y=55+i*(h-110)/16
        for x,s in((55,1),(w-55,-1)):T.poly([(x-s*12,y-15),(x-s*12,y+15),(x+s*12,y)],rgb('#e4d2ac' if i%2 else '#c98f4b'))
    def horse(cx,foot,size,c,flip):
        T.poly([(cx+(-a if flip else a)*size,foot-b*size) for a,b in run],rgb(c))
    rows=[(262,['#e4d2ac','#c98f4b','#e4d2ac'],False,0),(418,['#c98f4b','#e4d2ac','#a9583c'],True,0),(574,['#e4d2ac','#a9583c','#c98f4b'],False,0)]
    for y,cs,flip,_ in rows:
        for i,c in enumerate(cs):horse(w/2+(i-1)*252,y-10,214,c,flip)
        if y<570:
            for i in range(37):T.poly([(152+i*20-5,y+15),(152+i*20,y+10),(152+i*20+5,y+15),(152+i*20,y+20)],rgb('#b98a45' if i%2 else '#7f8f94'))
    for y in(150,306,462):
        for x in(w/2-126,w/2+126):
            for k in range(8):
                a=k*math.pi/4;b=a+math.pi/8;q=a-math.pi/8;r=13 if k%2==0 else 9;T.poly([(x,y),(x+r*.45*math.cos(q),y+r*.45*math.sin(q)),(x+r*math.cos(a),y+r*math.sin(a)),(x+r*.45*math.cos(b),y+r*.45*math.sin(b))],rgb('#e4d2ac'))
    weave(cut(T,(w,h)),'rug_horse',.10)
only=sys.argv[2:]
for f in(sprig,swallow,stripe,star,rug_star,rug_blue,rug_meadow,rug_stripe,rug_braid,rug_horse):
    if not only or f.__name__ in only:f()
