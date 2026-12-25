"""ranch-scans.py SCANS OUT: builds the ranch's sand, stone, shingles, painted boards, stall floor, bank earth and the two leaf sprays
from CC0 scans, so that nothing of unclear licence is left in them (assets/textures/realism/README.md names every source).

SCANS holds the untouched Poly Haven downloads (2k JPEG: <id>_diff_2k.jpg, _nor_gl_2k.jpg, _rough_2k.jpg, _disp_2k.jpg); the leaf and
needle twigs come from the CC0 tree models already in assets/models/world/realism. OUT is assets/textures.
Colour and contrast are set to the tones the ranch's lights were tuned for (TONE); shapes come from the scans alone."""
import json,math,os,struct,sys
from io import BytesIO
import cv2,numpy as np
from PIL import Image
SCANS,OUT=sys.argv[1:3];ONLY=set(sys.argv[3:]);ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=1024
# mean and spread of the sRGB colour, spread of the normal's x/y, mean roughness: what the materials in the game expect
TONE={'arena':((204,190,157),(9,10.5,13),7,.96),'rock':((135,132,119),(27,27,26),23,.94),'siding':((192,188,174),(19,19,19),13,.86),
      'roof':((92,87,75),(24,23,21),14,.92),'forest_floor':((108,96,70),(20,17,14),15,.97),'dirt':((195,167,120),(15,15,14),0,0)}

def load(name,grey=False):
    im=np.asarray(Image.open(os.path.join(SCANS,name)).convert('L' if grey else 'RGB'),np.float32);return im
def small(im,n=N):return cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA)
def blur(im,s):                                                                # wraps round, so the tile stays a tile
    p=int(s*3)+1;q=np.pad(im,((p,p),(p,p))+((0,0),)*(im.ndim-2),'wrap');q=cv2.GaussianBlur(q,(0,0),s);return q[p:-p,p:-p]
def level(im,s,k):b=blur(im,s);return im-(b-b.mean((0,1)))*k                    # takes k of the broad light and dark patches out: they would show as a repeat
def tone(im,name,chroma=.6):                                                    # light and dark to the wanted spread; the colours keep their own, softer, so that grey stone stays grey
    m,d,_,_=TONE[name];g=im@np.array([.3,.59,.11],np.float32);c=im-g[...,None];c-=c.mean((0,1));g=(g-g.mean())/(g.std()+1e-6)
    return np.clip(g[...,None]*np.array(d)+c*chroma+np.array(m),0,255)
def normal(im,name,hard=1.):
    v=im/127.5-1;v[...,0]-=v[...,0].mean();v[...,1]-=v[...,1].mean();want=TONE[name][2]/127.5*hard;k=want/(v[...,:2].std()+1e-6)
    v[...,:2]*=k;v[...,2]=1;v/=np.linalg.norm(v,axis=2,keepdims=True);return np.clip(v*127.5+127.5,0,255)
def from_height(h,name):                                                       # h in pixels, y up in the normal (OpenGL)
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2;v=np.dstack([-gx,gy,np.ones_like(h)])
    v/=np.linalg.norm(v,axis=2,keepdims=True);return normal(v*127.5+127.5,name)
def rough(im,name):
    im=im if im.ndim==2 else im.mean(2);v=(im-im.mean())/(im.std()+1e-6)*6+TONE[name][3]*255;return np.clip(v,0,255)
def save(im,path,q=88):
    path=os.path.join(OUT,path);im=np.clip(im+.5,0,255).astype(np.uint8);Image.fromarray(im).save(path,**({'quality':q,'subsampling':0} if path.endswith('jpg') else {}));print(path,im.shape,os.path.getsize(path))
def tile(scan,name,path,flat=.6,q=(88,84,80),pre=None,chroma=.6):
    a=level(small(load(scan+'_diff_2k.jpg')),N/9,flat)
    if pre:a=pre(a)
    save(tone(a,name,chroma),path+'_albedo.jpg',q[0]);save(normal(small(load(scan+'_nor_gl_2k.jpg')),name),path+'_normal.jpg',q[1])
    save(rough(small(load(scan+'_rough_2k.jpg',True)),name),path+'_roughness.jpg',q[2])

def boards():                                                                  # the peeled spots of the scan show orange primer: here it is weathered grey wood
    ao=small(load('distressed_painted_planks_ao_2k.jpg',True))/255
    def pre(a):
        g=a.mean(2,keepdims=True);c=a-g;orange=np.clip((a[...,:1]-a[...,2:]-10)/30,0,1);orange=blur(orange[...,0],.8)[...,None]
        return (g*(1-.10*orange)+c*(1-orange)+np.array([5,1,-7])*orange)*(ao[...,None]/ao.mean())**1.6
    tile('distressed_painted_planks','siding','realism/siding',.75,pre=pre,chroma=.7)

def beds():
    """limestone lies in beds: the scanned face, cut into uneven layers that stand out and step back a little. Each bed carries the fine
    level laminae of such stone (the scan itself, drawn out sideways), and its seam opens and closes along the way instead of being a line."""
    r=np.random.default_rng(3);c0=level(small(load('worn_rock_natural_01_diff_2k.jpg')),N/9,.5);h0=small(load('worn_rock_natural_01_disp_2k.jpg',True));h0=(h0-blur(h0,40))/h0.std();g0=c0.mean(2)
    X=np.arange(N)*2*math.pi/N
    def wave(n0,n1,fall):w=sum(k**-fall*np.sin(k*X+r.uniform(0,6.3)) for k in range(n0,n1));return w/np.abs(w).max()
    def drawn(q,fx,fy,sh):                                                      # fx times as long, fy times as thin, still a tile: whole copies of the scan side by side
        t=cv2.resize(q,(N*fx,N//fy),interpolation=cv2.INTER_AREA);t=np.roll(t,sh,(0,1));out=np.zeros((N,N),np.float32);w=(1-np.cos(X))/2;h=np.vstack([t]*fy)
        return (h[:,:N]*w+h[:,N//2+N:N//2+2*N]*(1-w))/np.sqrt(w*w+(1-w)**2)     # two far parts blended over, so left meets right
    lam=drawn(g0-g0.mean(),6,4,(11,300));lam=lam/lam.std();lam2=drawn(h0,4,2,(0,900));lam2=lam2/lam2.std()
    tall=r.permutation([46,58,66,78,90,100,112,128,150,196]).astype(float);tall*=N/tall.sum();base=np.concatenate([[0],np.cumsum(tall)]);n=len(tall)
    line=[base[i]+3.2*wave(1,7,.4)+2.6*wave(9,60,.5)+1.2*wave(60,220,.2) for i in range(n)];line.append(line[0]+N)
    gape=[np.clip(.55+.75*wave(2,26,.35),.08,1) for _ in range(n)];gape.append(gape[0]);Y=np.arange(N)[:,None];col=np.zeros((N,N,3),np.float32);hei=np.zeros((N,N),np.float32)
    for i in range(n):
        sh=(int(r.integers(N)),int(r.integers(N)));age=r.normal(0,1,2);flip=r.random()<.5;c=np.roll(c0[:,::-1] if flip else c0,sh,(0,1));h=np.roll(h0[:,::-1] if flip else h0,sh,(0,1))
        for lift in (0,-N,N):
            t,b=line[i]+lift,line[i+1]+lift;m=(Y>=t)&(Y<b);up,down=np.maximum(Y-t[None],0),np.maximum(b[None]-Y,0);o1,o2=gape[i][None],gape[i+1][None]
            under=1-o1*(.62*np.exp(-up/2.2)+.26*np.exp(-up/9));lip=1+.10*o2*np.exp(-((down-4)/4)**2)
            col=np.where(m[...,None],(c+age[0]*np.array([7,7,6.6])+lam[...,None]*7)*(under*lip)[...,None],col)
            hei=np.where(m,h*3.4+lam*.16+lam2*.55+age[1]*1.2-o1*4.2*np.exp(-up/3)-o2*3.0*np.exp(-down/2.2),hei)
    save(tone(col,'rock',.35),'realism/rock_albedo.jpg');save(from_height(blur(hei,.7),'rock'),'realism/rock_normal.jpg',84);save(rough(small(load('worn_rock_natural_01_rough_2k.jpg',True)),'rock'),'realism/rock_roughness.jpg',80)

# The roof's own geometry follows these rows and upright joints (assets/ranch-roof-courses.mjs, profile "cedar"): keep them.
BUTTS=[0,131,255,386,509,642,767,898,1024]
JOINTS=[[262,511,785],[217,552,833],[263,512,722],[233,561,821],[265,513,778],[283,476,826],[229,494,714],[278,528,754]]
def shingles():
    r=np.random.default_rng(7);src=[]                                           # upright boards of three weathered scans, cut between their joints
    for scan,xs,ppm in (('wood_planks_grey',[(20,390),(430,800),(840,1210),(1250,1620),(1660,2030)],1365),('old_planks_02',[(50,320),(350,620),(650,920),(950,1210),(1240,1500),(1530,1770),(1810,2040)],1024),
                        ('weathered_planks',[(140,330),(370,560),(600,790),(1060,1240),(1300,1480),(1530,1700)],1024)):
        d,h=load(scan+'_diff_2k.jpg'),load(scan+'_disp_2k.jpg',True)
        for a,b in xs:src.append((d[:,a:b],h[:,a:b],ppm))
    ppm=N/1.8;col=np.zeros((N,N,3),np.float32);hei=np.zeros((N,N),np.float32);X=np.arange(N)
    for row in range(8):
        y0,y1=BUTTS[row],BUTTS[row+1];cuts=sorted(JOINTS[row]);ends=[]
        for a,b in zip(cuts,cuts[1:]+[cuts[0]+N]):                              # between the three given joints: shingles 8 to 19 cm wide
            n=max(1,round((b-a)/r.uniform(68,96)));w=r.uniform(.72,1.28,n);w=np.cumsum(w)/w.sum()*(b-a);ends+=[(a+(w[i-1] if i else 0),a+w[i]) for i in range(n)]
        for a,b in ends:
            a,b=int(round(a)),int(round(b));w,h=b-a,y1-y0+6;best=None
            while best is None:
                d,hh,p=src[r.integers(len(src))];sw,sh=int(w*p/ppm),int(h*p/ppm)
                if sw+4<d.shape[1]:best=(d,hh,sw,sh)
                elif sw<d.shape[1]*1.5:best=(d,hh,d.shape[1]-4,sh)
            d,hh,sw,sh=best;sx,sy=r.integers(0,d.shape[1]-sw),r.integers(0,2048-sh)
            c=cv2.resize(d[sy:sy+sh,sx:sx+sw],(w,h),interpolation=cv2.INTER_AREA);g=cv2.resize(hh[sy:sy+sh,sx:sx+sw],(w,h),interpolation=cv2.INTER_AREA)
            if r.random()<.5:c,g=c[:,::-1],g[:,::-1]
            c=(c-c.mean((0,1)))*(17/(c.mean(2).std()+4));c=c*.75+c.mean(2,keepdims=True)*.25                                # one grain strength for all three woods
            age=r.normal(0,1);c=c+np.array([90,85,74])+age*np.array([13,13,12.5])+r.normal(0,1)*np.array([4,1,-5])
            u=(np.arange(w)+.5);edge=np.minimum(u,w-u);side=np.clip(edge/3.2,0,1)**.8;t=np.arange(h)/(y1-y0)
            up=np.clip(t/.10,0,1);c*=(.34+.66*side)[None,:,None]*(.40+.60*up**.7)[:,None,None]*(1+.10*np.clip((t-.86)/.14,0,1))[:,None,None]
            lie=(3.0*t[:,None]+r.uniform(-.7,.7)+r.uniform(-1.1,1.1)*(u/w-.5)[None])*np.ones((h,w));lie+=(g-cv2.GaussianBlur(g,(0,0),9))*.035+(c.mean(2)-cv2.GaussianBlur(c.mean(2),(0,0),5))*.018
            lie-=(1-side)[None]*3.2;lap=int(r.integers(0,3));xs=(np.arange(a,b))%N
            for k in range(y1-y0):col[y0+k,xs]=c[k];hei[y0+k,xs]=lie[k]
    save(tone(col*.96+blur(col,.6)*.04,'roof'),'realism/roof_albedo.jpg');save(from_height(blur(hei,.55),'roof'),'realism/roof_normal.jpg',84)
    save(rough(-col.mean(2),'roof'),'realism/roof_roughness.jpg',80)

def glb(name):
    f=open(os.path.join(ROOT,'assets/models/world/realism',name+'.glb'),'rb').read();n=struct.unpack('<I',f[12:16])[0];j=json.loads(f[20:20+n]);b=f[28+n:]
    def view(i):v=j['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']],v.get('byteStride',0)
    return j,view
def picture(j,view,part):
    i=next(i for i,m in enumerate(j['images']) if part in m['name']);return np.asarray(Image.open(BytesIO(view(j['images'][i]['bufferView'])[0])).convert('RGBA'),np.float32)
def clean(a):                                                                  # every see-through pixel takes the colour of the nearest leaf: no light rims in the small mip levels
    s=a[...,3]>200;_,l=cv2.distanceTransformWithLabels((~s).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.where(s);t=np.zeros(l.max()+1,int);t[l[ys,xs]]=np.arange(len(ys))
    k=t[l];o=a.copy();o[...,:3]=np.where(s[...,None],a[...,:3],a[ys[k],xs[k],:3]);return o
def lay(o,p,foot,at,size,turn,light,tint=(0,0,0),flip=False,fold=1.):
    """puts the cut-out p on o: its foot (x,y in p) goes to `at`, `size` = scale, `turn` in degrees (0 = as in the picture, clockwise), light = brightness"""
    if flip:p=p[:,::-1];foot=(p.shape[1]-1-foot[0],foot[1])
    a=math.radians(turn);c,s=math.cos(a)*size,math.sin(a)*size;M=np.array([[c*fold,-s,0],[s*fold,c,0]],np.float32);M[:,2]=np.array(at)-M[:,:2]@np.array(foot)
    pre=p.copy();pre[...,:3]*=pre[...,3:]/255;q=cv2.warpAffine(pre,M,(o.shape[1],o.shape[0]),flags=cv2.INTER_AREA if size<.6 else cv2.INTER_LINEAR);k=q[...,3:]/255
    sh=cv2.GaussianBlur(cv2.warpAffine(k[...,0],np.float32([[1,0,5],[0,1,9]]),(o.shape[1],o.shape[0])),(0,0),7)[...,None]                # the soft shadow it throws on what lies below
    o[...,:3]=o[...,:3]*(1-.42*sh*(1-k));o[...,:3]=o[...,:3]*(1-k)+(q[...,:3]*light+np.array(tint)*k);o[...,3:]=o[...,3:]*(1-k)+255*k
def finish(o,mean,spread,path):
    a=o.copy();s=a[...,3]>40;a[s,:3]=a[s,:3]/np.maximum(a[s,3:]/255,.2);m=a[...,3]>128;g=a[...,:3]@np.array([.3,.59,.11],np.float32);c=a[...,:3]-g[...,None];gm=g[m]
    a[...,:3]=np.clip(((g-gm.mean())/gm.std()*spread)[...,None]+c-c[m].mean(0)+np.array(mean),0,255);a=clean(a);print(path,'covers',round(float((a[...,3]>110).mean()),3))
    b=8;a[:b]*=[1,1,1,0];a[-b:]*=[1,1,1,0];a[:,:b]*=[1,1,1,0];a[:,-b:]*=[1,1,1,0];save(a,path)
def fir():
    j,view=glb('fir_sapling_medium');a=picture(j,view,'twigs_diff');K=1024/1040;_,l=cv2.connectedComponents(cv2.dilate((a[...,3]>60).astype(np.uint8),np.ones((3,3),np.uint8)))
    P=[]                                                                       # whole twigs of the scan, each alone: a point on it and its foot
    for px,py,fx,fy in ((316,200,318,322),(842,260,840,382),(500,600,502,805),(822,780,820,862),(562,390,562,413)):
        px,py,fx,fy=(int(v*K) for v in (px,py,fx,fy));w=l[py-6:py+7,px-6:px+7];m=l==np.bincount(w[w>0]).argmax();ys,xs=np.where(m);q=clean(a*np.dstack([np.ones_like(m)]*3+[m]));y0,x0=ys.min(),xs.min();P.append((q[y0:ys.max()+1,x0:xs.max()+1],(fx-x0,fy-y0)))
    r=np.random.default_rng(11);S=2;o=np.zeros((N*S,N*S,4),np.float32);stem=lambda t:((512+math.sin(t*3)*8)*S,(992-t*760)*S)
    wide=lambda t:np.interp(t,(0,.10,.26,.45,.70,1),(.42,.80,1,.86,.52,.20))*470*S                       # how far the side branches reach: widest a third of the way up
    for depth,(light,scale) in enumerate(((.50,1.02),(.76,.97),(1.04,.86))):
        for i,t in enumerate(np.linspace(.02,.88,12)):
            for side in (-1,1):
                t2=min(.93,t+r.uniform(-.02,.02)+depth*.02);at=stem(t2);ang=side*(np.interp(t2,(0,.5,1),(72,50,26))+r.uniform(-6,6)+(depth-1)*5);reach=wide(t2)*scale*r.uniform(.92,1.06);h=math.radians(ang)
                n=3 if reach>300*S else 2 if reach>170*S else 1;L=reach/(1+.56*(n-1))
                for k in range(n):
                    p,f=P[int(r.integers(0,4))];d=k*.56*L;lay(o,p,f,(at[0]+math.sin(h)*d,at[1]-math.cos(h)*d),L*(1-.07*k)/p.shape[0],ang+r.uniform(-8,8),light*r.uniform(.9,1.1),flip=r.random()<.5)
        for t in np.linspace(.02,.86,9):
            p,f=P[int(r.integers(0,4))];lay(o,p,f,stem(t),230*S*(1.05-.35*t)*scale/p.shape[0],r.uniform(-12,12),light*r.uniform(.95,1.12),flip=r.random()<.5)
    finish(cv2.resize(o,(N,N),interpolation=cv2.INTER_AREA),(91,111,68),31,'realism/foliage_needle_rgba.png')
# The eight leaves of the scanned twig, each with the point where its stalk begins (pixels of the scan).
LEAVES=((712,163),(684,225),(735,288),(694,352),(735,425),(699,481),(735,548),(696,585))
def leaves():
    j,view=glb('tree_small_02');a=picture(j,view,'leaves_diff');pr=next(p for p in j['meshes'][0]['primitives'] if 'leaves' in j['materials'][p['material']]['name'])
    def acc(i,w):
        c=j['accessors'][i];d,st=view(c['bufferView']);t={5126:np.float32,5125:np.uint32,5123:np.uint16}[c['componentType']];sz=np.dtype(t).itemsize*w;st=st or sz;o=c.get('byteOffset',0)
        return np.frombuffer(b''.join(d[o+k*st:o+k*st+sz] for k in range(c['count'])),t).reshape(-1,w)
    uv=acc(pr['attributes']['TEXCOORD_0'],2).astype(np.float64);ix=acc(pr['indices'],1).reshape(-1,3)
    tx=j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture'].get('extensions',{}).get('KHR_texture_transform',{});uv=uv*np.array(tx.get('scale',[1,1]))+np.array(tx.get('offset',[0,0]))
    m=np.zeros(a.shape[:2],np.uint8)                                             # inside the cards of the model, without the thin smears round each leaf
    for t in np.unique(np.round(uv[ix].reshape(-1,6)*4096).astype(int),axis=0):cv2.fillPoly(m,[np.round(t.reshape(3,2)/4096*a.shape[0]).astype(np.int32)],1)
    m=cv2.morphologyEx(m*(a[...,3]>128).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)));_,l=cv2.connectedComponents(m);out=[]
    for x,y in LEAVES:
        w=l[y-16:y+17,x-16:x+17];q=(l==np.bincount(w[w>0]).argmax()).astype(np.float32);ys,xs=np.where(q>0);b=clean(np.dstack([a[...,:3],q*255]));b[...,3]=cv2.GaussianBlur(q,(0,0),.8)*255
        x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4;out.append((b[y0:y1,x0:x1],(x-x0,y-y0),math.degrees(math.atan2(xs.mean()-x,y-ys.mean())),math.hypot(xs.mean()-x,ys.mean()-y)*2))
    return out
def branch():
    L=leaves();r=np.random.default_rng(5);S=2;o=np.zeros((N*S,N*S,4),np.float32);BARK=((78,66,50),(98,84,64),(118,103,81))
    def limb(p0,ang,length,w0,bend,n=60):
        p=[];x,y=p0
        for i in range(n+1):p.append((x,y));h=math.radians(ang+bend*(i/n)+math.sin(i*.35)*4);x+=math.sin(h)*length/n;y-=math.cos(h)*length/n
        for c,dx,k in zip(BARK,(0,-.08,-.18),(1,.66,.30)):
            for i in range(n):w=max(2.4,w0*(1-.74*i/n));cv2.line(o,(round((p[i][0]+dx*w)*16),round(p[i][1]*16)),(round((p[i+1][0]+dx*w)*16),round(p[i+1][1]*16)),(*c,255),max(1,round(w*k)),cv2.LINE_AA,4)
        return p
    def leaf(at,ang,size,light):
        """a leaf on its own little stalk, pointing to `ang`"""
        x,y=at;h=math.radians(ang);st=size*.16;e=(x+math.sin(h)*st,y-math.cos(h)*st);cv2.line(o,(round(x*16),round(y*16)),(round(e[0]*16),round(e[1]*16)),(*(np.array((122,128,66))*light),255),3,cv2.LINE_AA,4)
        p,f,own,long=L[int(r.integers(len(L)))];flip=r.random()<.5;lay(o,p,f,e,size/long,ang-(-own if flip else own),light,flip=flip,fold=1,tint=(r.uniform(-4,14),r.uniform(-3,8),r.uniform(-6,2)))
    main=limb((512*S,962*S),0,800*S,17*S,3);limbs=[(main,0,800,.40)]
    for t,ang,le in ((.13,-44,520),(.18,42,540),(.36,-37,430),(.42,36,410),(.60,-31,280),(.65,31,265)):limbs.append((limb(main[int(t*60)],ang,le*S,9.5*S,-math.copysign(12,ang)),ang,le,.24))
    todo=[]
    for p,ang,le,start in limbs:                                               # leafy side twigs all along, as on a real branch: leaves left and right in turn, one at the tip
        for k,t in enumerate(np.linspace(start,.97,max(3,round(le/62)))):
            i=min(59,int(t*60));here=math.degrees(math.atan2(p[i+1][0]-p[i][0],p[i][1]-p[i+1][1]));todo.append((p[i],here+(-1)**k*r.uniform(34,62)*(1 if t<.93 else .15),r.uniform(88,132)*(1.05-.3*t)))
    for z,(light,part) in enumerate(((.60,.35),(.86,.6),(1.08,.9))):
        for (x,y),ang,le in todo:
            if r.random()>part:continue
            ang2=ang+r.uniform(-24,24)*(1 if z<2 else .3);tw=limb((x,y),ang2,le*S*r.uniform(.8,1.1),3.4*S,r.uniform(-14,14),24)
            for k,t in enumerate((.30,.52,.74,.90)):leaf(tw[int(t*24)],ang2+(-1)**(k+z)*r.uniform(38,66),r.uniform(58,80)*S*(1.08-.2*t),light*r.uniform(.86,1.12))
            leaf(tw[24],ang2+r.uniform(-10,10),r.uniform(58,76)*S,light*r.uniform(.95,1.15))
    finish(cv2.resize(o,(N,N),interpolation=cv2.INTER_AREA),(120,130,74),33,'realism/foliage_branch_rgba.png')

JOBS={'arena':lambda:tile('sandy_gravel','arena','pastoral/arena',.75),'rock':beds,'siding':boards,'roof':shingles,
      'floor':lambda:tile('dirt','forest_floor','realism/forest_floor',.3),'dirt':lambda:save(tone(level(small(load('gravelly_sand_diff_2k.jpg'),512),60,.7),'dirt'),'ground_dirt.jpg'),'fir':fir,'branch':branch}
for k,f in JOBS.items():
    if not ONLY or k in ONLY:f()
