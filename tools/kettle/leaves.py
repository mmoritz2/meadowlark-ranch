"""One picture with every leaf and petal of Marta's herbs, put together from photographs of real plants.
Sources (all CC0, polyhaven.com): shrub_sorrel_01, nettle_plant, periwinkle_plant, wild_rooibos_bush, celandine_01, shrub_02.
Each folder holds the 1k gltf (its mesh cuts the leaves out), diff2k.jpg and alpha2k.png.
Run: python3 -I tools/kettle/leaves.py SOURCES_DIR assets/textures/kettle/leaves.webp"""
import json,sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as N
R=sys.argv[1].rstrip('/')+'/';OUT=sys.argv[2]
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def uvmask(k):
    d=json.load(open(R+k+'/'+k+'.gltf'));b=open(R+k+'/'+d['buffers'][0]['uri'],'rb').read()
    def acc(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(b,CT[a['componentType']],a['count']*NC[a['type']],o).reshape(a['count'],-1)
    M=Image.new('L',(2048,2048),0);dr=ImageDraw.Draw(M)
    for m in d['meshes']:
        for p in m['primitives']:
            n=d['materials'][p['material']]['name']
            if len(d['materials'])>1 and 'leaves' not in n and 'twigs' not in n: continue
            U=acc(p['attributes']['TEXCOORD_0'])*2048;T=acc(p['indices']).reshape(-1,3);q=np.unique(np.round(U[T].reshape(-1,6)).astype(int),axis=0)
            for t in q:
                if np.ptp(t[::2])<1500 and np.ptp(t[1::2])<1500: dr.polygon([tuple(x) for x in t.reshape(3,2)],fill=255,outline=255)
    return np.asarray(M)/255.
cache={}
def load(k):
    if k not in cache:
        im=np.asarray(Image.open(R+k+'/diff2k.jpg').convert('RGB'),dtype=float)/255;a=np.asarray(Image.open(R+k+'/alpha2k.png').convert('F'),dtype=float);a=a/a.max()*uvmask(k)
        near=N.distance_transform_edt(a<.6,return_distances=False,return_indices=True);im=im[near[0],near[1]]          # the colour of the leaf goes on beyond its edge
        cache[k]=np.dstack([im,a])
    return cache[k]
def cut(k,base,tip,half,size,long=1.0,clean=True,one=False):
    """the leaf from base to tip, standing upright in a picture of size (w,h): base in the middle below, tip above. half: how wide it is to each side"""
    s=load(k);w,h=size;b=np.array(base,float);t=np.array(tip,float);up=(t-b);L=np.hypot(*up);up/=L;side=np.array([-up[1],up[0]])
    ss=3;ys,xs=np.mgrid[0:h*ss,0:w*ss];u=((xs+.5)/(w*ss)-.5)*2*half;v=(1-(ys+.5)/(h*ss))*L*long
    X=b[0]+side[0]*u+up[0]*v;Y=b[1]+side[1]*u+up[1]*v
    out=np.dstack([N.map_coordinates(s[...,c],[Y,X],order=1,mode='constant') for c in range(4)])
    out=out.reshape(h,ss,w,ss,4).mean((1,3))
    if one:                                                               # nothing of the neighbour's leaf
        l,n=N.label(out[...,3]>.3);big=1+np.argmax([np.sum(l==i) for i in range(1,n+1)]);out[...,3]*=N.binary_dilation(l==big,iterations=1)
    if clean:                                                             # brown spots and holes: a healthy leaf
        rgb=out[...,:3];bad=((rgb[...,0]>rgb[...,1]*.98)&(out[...,3]>.3)).astype(float);bad=N.gaussian_filter(N.binary_dilation(bad>.5,iterations=2).astype(float),1.2)[...,None]
        good=((rgb[...,0]<rgb[...,1]*.92)&(out[...,3]>.5)).astype(float);f=np.dstack([N.gaussian_filter(rgb[...,c]*good,7) for c in range(3)])/np.maximum(N.gaussian_filter(good,7),1e-3)[...,None]
        out[...,:3]=rgb*(1-bad)+f*bad
        holes=N.binary_fill_holes(out[...,3]>.5);out[...,3]=np.maximum(out[...,3],N.gaussian_filter((holes&(out[...,3]<.5)).astype(float),.4)*holes)
    return out
def square(k,c,half,n,clean=True): return cut(k,(c[0],c[1]+half),(c[0],c[1]-half),half,(n,n),1,clean,True)
def tone(p,mul=(1,1,1),gamma=1.,sat=1.):
    q=p.copy();g=q[...,:3].mean(2,keepdims=True);q[...,:3]=np.clip(np.clip(g+(q[...,:3]-g)*sat,0,1)**gamma*np.array(mul),0,1);return q
def over(dst,src,x,y):
    """src laid on dst with its upper left corner at x,y"""
    h,w=src.shape[:2];X0,Y0=max(0,x),max(0,y);X1,Y1=min(dst.shape[1],x+w),min(dst.shape[0],y+h)
    if X1<=X0 or Y1<=Y0:return
    s=src[Y0-y:Y1-y,X0-x:X1-x];d=dst[Y0:Y1,X0:X1];a=s[...,3:4];d[...,:3]=np.where(d[...,3:4]+a>1e-4,(s[...,:3]*a+d[...,:3]*d[...,3:4]*(1-a))/np.maximum(a+d[...,3:4]*(1-a),1e-4),d[...,:3]);d[...,3]=(a+d[...,3:4]*(1-a))[...,0]
def turned(p,deg,scale=1.):
    """turned about the middle of its lower edge; gives picture and where that point is"""
    h,w=p.shape[:2];n=int(2*math.hypot(w/2,h)*scale)+4;c=np.zeros((n,n,4));a=math.radians(deg);ys,xs=np.mgrid[0:n,0:n];dx=(xs-n/2)/scale;dy=(ys-n/2)/scale
    X=math.cos(a)*dx+math.sin(a)*dy+w/2;Y=-math.sin(a)*dx+math.cos(a)*dy+h
    pre=p.copy();pre[...,:3]*=pre[...,3:4]
    if scale<1:
        for i in range(4): pre[...,i]=N.gaussian_filter(pre[...,i],.42/scale)
    for i in range(4): c[...,i]=N.map_coordinates(pre[...,i],[Y-.5,X-.5],order=1,mode='constant')
    c[...,:3]/=np.maximum(c[...,3:4],1e-4);return c,n//2
def put(dst,p,x,y,deg,scale): q,m=turned(p,deg,scale);over(dst,q,int(round(x))-m,int(round(y))-m)
def line(dst,pts,w0,w1,col0,col1):
    n=60
    P=np.array(pts,float);t=np.linspace(0,1,n);idx=np.linspace(0,1,len(P));X=np.interp(t,idx,P[:,0]);Y=np.interp(t,idx,P[:,1]);h,w=dst.shape[:2];ys,xs=np.mgrid[0:h,0:w]
    best=np.full((h,w),9e9);at=np.zeros((h,w));
    for i in range(n):
        d=np.hypot(xs-X[i],ys-Y[i])-(w0+(w1-w0)*t[i]);m=d<best;best[m]=d[m];at[m]=t[i]
    a=np.clip(.5-best,0,1);src=np.dstack([np.array(col0)*(1-at[...,None])+np.array(col1)*at[...,None],a]);src[...,:3]*=(1-.25*np.clip(best+w0,0,2)/2)[...,None];over(dst,src,0,0)
A=np.zeros((1024,1024,4));C=256
def cell(cx,cy,p,x=0,y=0): A[cy*C+y:cy*C+y+p.shape[0],cx*C+x:cx*C+x+p.shape[1]]=p
sor,net,per,roo,cel,shr='shrub_sorrel_01','nettle_plant','periwinkle_plant','wild_rooibos_bush','celandine_01','shrub_02'
green=lambda p:tone(p,(1.0,1.0,1.0),1.0)
cell(0,0,tone(square(sor,(436,1242),430,C),(.92,1.04,.86)));cell(1,0,tone(square(sor,(1330,410),425,C),(.92,1.04,.86)))
mintA=cut(net,(995,1702),(1000,1275),222,(C,C));mintB=cut(net,(1105,795),(1262,1180),165,(C,C),1,True,True)
cell(2,0,tone(mintA,(1.10,1.22,1.05),.86));cell(3,0,tone(mintB,(1.0,1.12,1.02),.88))
s1=cut(shr,(1585,1684),(1404,845),118,(128,C));s2=cut(shr,(1889,1678),(1706,835),118,(128,C));cell(0,1,tone(s1,(1.12,1.10,1.12),.80,.72));cell(0,1,tone(s2,(1.12,1.10,1.12),.80,.72),128)
leafR=tone(cut(per,(1205,195),(1536,250),88,(150,190),1,True,True),(1.10,.98,.92),.74,.82)
def saw(p,teeth=13,deep=5.5):
    """a fine saw edge, as a rose leaf has"""
    a=p[...,3]>.5;d=N.distance_transform_edt(a);h=p.shape[0];ys=np.mgrid[0:h,0:p.shape[1]][0];t=((ys/h*teeth)%1);p[...,3]=np.clip(d-deep*t*(np.sin(np.pi*np.clip(ys/h,0,1))**.5),0,1);return p
leafR=saw(leafR)
rose=np.zeros((C*2,C*2,4));line(rose,[(256,510),(250,300),(262,130)],5,2.4,(.30,.24,.10),(.30,.34,.12))
for x,y,d,s in [(252,372,-68,1.0),(254,364,66,1.02),(256,248,-56,1.10),(258,240,60,1.08),(260,160,3,1.16)]: put(rose,leafR,x,y,d,s*.98)
small=lambda p:np.dstack([p[...,:3]*p[...,3:4],p[...,3:4]]).reshape(p.shape[0]//2,2,p.shape[1]//2,2,4).mean((1,3))
def half(p): q=small(p);q[...,:3]/=np.maximum(q[...,3:4],1e-4);return q
cell(1,1,half(rose));cell(2,1,tone(square(cel,(1742,485),228,C),(1.05,1.12,1.0),.80));cell(3,1,tone(cut(per,(655,1978),(1246,1636),172,(C,C)),(.74,.92,.80)))
def petals(col,edge,eye,eyeR):
    p=square(per,(1804,1401),180,C,False) if col=='gold' else square(per,(834,750),245,C,False);g=p[...,:3].mean(2);g=g/np.percentile(g[p[...,3]>.8],70);ys,xs=np.mgrid[0:C,0:C];r=np.hypot(xs-C/2,ys-C/2)/(C/2)
    a=np.array(edge[0]);b=np.array(edge[1]);k=np.clip(r,0,1)[...,None];c=(a*(1-k)+b*k)*np.clip(g,.45,1.25)[...,None]
    w=np.clip((eyeR-r)/.05,0,1)[...,None];c=c*(1-w)+np.array(eye)*w;return np.dstack([np.clip(c,0,1),p[...,3]])
gold=petals('gold',[(.98,.70,.02),(1.0,.84,.06)],(.80,.62,.05),.12)
rng=np.random.default_rng(3)
def dots(p,n,r0,col):
    d=ImageDraw.Draw(im:=Image.fromarray((p*255).clip(0,255).astype('uint8'),'RGBA'))
    for i in range(n): a=i*2.4;r=r0*C/2*math.sqrt((i+.5)/n);x,y=C/2+math.cos(a)*r,C/2+math.sin(a)*r;q=rng.uniform(.8,1.1);d.line((C/2,C/2,x,y),fill=tuple(int(v*200*q) for v in col)+(255,),width=2);d.ellipse((x-4,y-4,x+4,y+4),fill=tuple(int(min(255,v*255*q)) for v in col)+(255,))
    return np.asarray(im,dtype=float)/255
cell(0,2,dots(gold,34,.27,(.98,.80,.18)));cell(1,2,petals('pale',[(.86,.76,1.0),(.97,.95,1.0)],(.46,.24,.72),.13))
def juniper(seed):
    q=np.zeros((C*2,C*2,4));r=np.random.default_rng(seed);t=[tone(cut(roo,(928,276),(712,58),100,(120,190),1,False),(.42,.80,.74),.62,.55),tone(cut(roo,(495,276),(330,75),90,(120,190),1,False),(.46,.86,.78),.62,.55)]
    br=[[(256,508),(250,330),(262,60)],[(252,400),(170,320),(96,250)],[(252,360),(340,290),(420,230)],[(254,270),(180,190),(130,120)],[(256,230),(320,160),(382,104)]]
    for b in br: line(q,b,4.5 if b is br[0] else 3,1.6,(.33,.24,.15),(.36,.34,.17))
    for b in br:
        P=np.array(b,float);n=17 if b is br[0] else 11
        for i in range(n):
            u=.14+.86*i/(n-1);x=np.interp(u,[0,.5,1],P[:,0]);y=np.interp(u,[0,.5,1],P[:,1]);d=math.degrees(math.atan2(P[2,0]-P[0,0],-(P[2,1]-P[0,1])))
            for s in (-1,1): put(q,t[r.integers(2)],x,y,d+s*r.uniform(18,46),r.uniform(.42,.58)*(1.1-.35*u))
        put(q,t[0],P[2,0],P[2,1]+4,d,.46)
    return half(q)
cell(2,2,juniper(5));cell(2,3,juniper(9));cell(3,2,tone(cut(net,(880,1102),(585,1062),205,(C,C),1,False),(1.12,1.24,1.02),.82))
def flower5(n):
    """a small white flower out of five real petals"""
    p=cut(sor,(1322,1140),(1255,890),105,(100,130),1,False);g=p[...,:3].mean(2);p=np.dstack([np.repeat(np.clip(g/np.percentile(g[p[...,3]>.8],80),.55,1.05)[...,None],3,2).clip(0,1),p[...,3]]);q=np.zeros((n*2,n*2,4))
    for i in range(5): put(q,p,n,n+4,i*72,n/134)
    for y in range(n*2):
        for x in range(n*2):
            r=math.hypot(x-n,y-n)
            if r<n*.13: q[y,x]=(.93,.80,.42,1)
    return half(q)
f=flower5(128);cell(1,3,f)
def thyme(seed):
    q=np.zeros((C*2,C,4));r=np.random.default_rng(seed);l=tone(cut(per,(1205,195),(1536,250),84,(60,110)),(.86,.98,.92),.9,.8);line(q,[(128,508),(120+seed,300),(130,34)],4,2.2,(.42,.24,.16),(.50,.42,.22))
    for i in range(13):
        y=486-i*35;w=(1-.45*i/13)
        for s in(-1,1): put(q,l,126,y,s*(58+r.uniform(-10,12)),.62*w)
    return half(q)
cell(0,3,thyme(4));cell(0,3,thyme(12),128)
A[3*C:3*C+120,C+136:2*C-8]=1                                              # plain white: colours come from the points
def strip(k,p0,p1,h,mul,w=40,sat=1.,gam=1.): return tone(cut(k,p0,p1,h,(w,C-8),1,False),mul,gam,sat)
st=strip(sor,(1965,2010),(1945,520),17,(1.25,1.25,1.05),36,.9,.72);st[...,3]=1;A[3*C+136:4*C-4,C+8:C+44]=st[:116][:C-140];tw=strip(shr,(303,1700),(222,800),16,(1.05,1.15,1.15),36,.62,.62);tw[...,3]=1;A[3*C+136:4*C-4,C+60:C+96]=tw[:C-140]
A[3*C+136:4*C-4,C+8:C+44]=st[60:60+C-140]
bl=tone(cut(net,(1385,900),(1385,130),24,(48,C),1,False),(1.35,1.35,1.2),.6,.5);bl[...,3]=1;A[3*C+136:4*C-4,C+136:C+184]=bl[40:40+C-140]
kc=cut(cel,(810,1300),(395,1470),95,(100,C),1,False);cell(3,3,tone(kc,(1.0,1.1,.95),.8))
a=A[...,3];near=N.distance_transform_edt(a<.55,return_distances=False,return_indices=True);A[...,:3]=A[near[0],near[1],:3]
Image.fromarray((A*255+.5).clip(0,255).astype('uint8'),'RGBA').save(OUT,quality=86,alpha_quality=92,method=6,exact=True)
bg=np.full((1024,1024,3),.86);Image.fromarray(((A[...,:3]*a[...,None]+bg*(1-a[...,None]))*255).clip(0,255).astype('uint8')).save(OUT.rsplit('/',1)[0]+'/leaves-look.jpg') if len(sys.argv)>3 else None
print(OUT,A.shape)
