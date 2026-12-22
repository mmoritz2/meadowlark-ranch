#!/usr/bin/env python3
"""Paint one colour atlas per resident and one normal/roughness atlas per avatar from the
Rocketbox source textures (MIT). Clothing and hair are re-dyed in Lab so every fold, stitch and
strand of the photographed fabric survives.   python3 -I build-textures.py AVATAR_DIR OUT_DIR [id ...]"""
import json,sys,glob,os,subprocess
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,label,binary_dilation
SRC,OUT=sys.argv[1],sys.argv[2];ONLY=sys.argv[3:]
HERE=os.path.dirname(os.path.abspath(__file__));RECIPES=json.load(open(os.path.join(HERE,'residents.json')))
os.makedirs(OUT,exist_ok=True)
W,H=2560,1024;CELLS={'head':(8,8,1008),'body':(1032,8,1008),'opacity':(2056,8,496),'glasses':(2056,520,496)}
M=np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]]);WP=np.array([.95047,1,1.08883]);MI=np.linalg.inv(M)
def lab(rgb):
    c=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)@M.T/WP
    f=np.where(c>.008856,np.cbrt(c),7.787*c+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def rgb(l):
    fy=(l[...,0]+16)/116;f=np.stack([fy+l[...,1]/500,fy,fy-l[...,2]/200],-1);c=np.where(f**3>.008856,f**3,(f-16/116)/7.787)*WP@MI.T
    c=np.clip(c,0,None);return np.clip(np.where(c<=.0031308,12.92*c,1.055*c**(1/2.4)-.055),0,1)
hexlab=lambda h:lab(np.array([[int(h[i:i+2],16)/255 for i in(1,3,5)]]))[0]
def load(a,kind,n):
    f=[x for x in glob.glob(f'{SRC}/{a}/*_{kind}.tga') if ('glasses' in x)==('glasses' in kind)]
    if not f:return None
    im=Image.open(f[0]);return np.asarray(im.resize((n,n),Image.BOX if im.width%n==0 else Image.LANCZOS)).astype(np.float64)/255
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def grid(n):
    v=(np.arange(n)+.5)/n;return np.meshgrid(v,v)
def rects(n,rs):
    x,y=grid(n);m=np.zeros((n,n),bool)
    for a,b,c,d in rs:m|=(x>=a)&(x<=c)&(y>=b)&(y<=d)
    return m
def skin(L):  # photographed skin: warm, fairly light, never saturated like dyed cloth
    C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]));return ss(12,18,C)*(1-ss(46,56,C))*ss(28,36,h)*(1-ss(74,80,h))*ss(48,56,L[...,0])
def dye(L,w,target,k=None,c=.55):
    t=hexlab(target)*[.94,.8,.8];s=w.sum()+1e-6;m=(L*w[...,None]).sum((0,1))/s
    k=k if k is not None else np.clip((t[0]/max(m[0],8))**.7,.55,1.4)
    out=np.empty_like(L);d=(L[...,0]-m[0])*k;out[...,0]=np.clip(t[0]+np.where(d>0,22*np.tanh(d/22),d),0,100)
    dark=np.clip(out[...,0]/max(t[0],1),0,1.25);out[...,1]=t[1]*dark+(L[...,1]-m[1])*c;out[...,2]=t[2]*dark+(L[...,2]-m[2])*c
    return L*(1-w[...,None])+out*w[...,None]
# UV islands. Men and women use two different Rocketbox body layouts.
ML={'legs':[(0,0,.30,.43),(.70,0,1,.43)],'arms':[(0,.42,.32,.86),(.68,.42,1,.86)],'torso':[(.28,0,.72,.80)],'low':[(.30,.78,.70,1)],'shoes':[(.20,.84,.40,1),(.60,.84,.80,1)]}
FL={'arms':[(0,.27,1,.56)],'torso':[(.29,0,.71,.86)],'low':[(.28,.8,.72,1)],'legs':[(0,.52,.33,1),(.67,.52,1,1)],'shoes':[(.22,0,.35,.29),(.65,0,.78,.29)]}
def near(L,h,r):return 1-ss(r*.75,r,np.sqrt((((L-hexlab(h))*[.55,1,1])**2).sum(-1)))
def body_op(a,name,target,cur,L):
    n=L.shape[0];lay=ML if 'Male' in a and 'Female' not in a else FL;s=1-skin(L);R=lambda *k:rects(n,sum((lay[i] for i in k),[])).astype(float)
    lit=ss(4,9,L[...,0]);y0=grid(n)[1]
    if name=='plaid':
        w=R('arms','torso')*s*lit;C=np.hypot(L[...,1],L[...,2]);h=np.arctan2(L[...,2],L[...,1]);shift={'blue':(-2.35,.62,2),'ochre':(.72,.8,8)}[target]
        o=L.copy();o[...,0]=np.clip(L[...,0]+shift[2],0,100);o[...,1]=np.cos(h+shift[0])*C*shift[1];o[...,2]=np.sin(h+shift[0])*C*shift[1];return cur*(1-w[...,None])+o*w[...,None]
    if name=='legs' and lay is FL:w=R('legs')*(1-R('torso'))*s
    elif name=='tights':w=R('legs')*skin(L)*1.;w=np.maximum(w,R('legs')*near(L,'#c98a62',46)*(L[...,0]>38))
    elif name=='legs':w=R('legs')*s
    elif name=='shoes' and a=='Male_Adult_12':w=rects(n,[(.2,.58,.34,1),(.66,.58,.8,1),(.3,.8,.44,1),(.56,.8,.70,1)])*(L[...,0]>34)*(np.hypot(L[...,1],L[...,2])<9)
    elif name=='shoes':w=R('shoes')*s
    elif name=='boots':w=rects(n,[(0,.3,.34,.47),(.66,.3,1,.47),(.2,.8,.8,1)])*near(L,'#c99a2e',62)
    elif name=='gloves':w=rects(n,[(0,.8,.25,1),(.75,.8,1,1)])*near(L,'#9aa877',52)
    elif name=='scarf':w=R('torso')*near(L,'#a01440',56)*ss(14,24,L[...,1]);return dye(cur,gaussian_filter(w,.8),target,k=.3,c=.12)
    elif name=='vest' and a=='Male_Adult_05':w=rects(n,[(.27,0,.73,.77),(.42,.7,.58,.86)])*near(L,'#d9b987',48)*(L[...,0]>30)*(L[...,2]>12)*(L[...,1]>-1)
    elif name=='vestinner':w=rects(n,[(.36,.36,.64,.90)])*(1-near(L,'#d9b987',44)*(L[...,2]>17))*lit*(L[...,1]<3)
    elif name=='vest' and a=='Business_Male_04':w=rects(n,[(.28,.36,.72,.86),(.40,0,.60,.40),(.28,.0,.72,.13)])*lit*s*near(L,'#3c3b36',26)
    elif name=='shirt' and a=='Business_Male_04':w=np.maximum(R('arms')*s*lit,rects(n,[(.28,0,.72,.40)])*s*lit*(L[...,0]>27))
    elif name=='vest':w=R('torso')*s*(L[...,0]>22)*lit
    elif name=='undershirt':w=R('torso','low','arms')*(L[...,1]>9)*(1-skin(L))*lit*(1-R('shoes'))*(1-rects(n,[(.2,.80,.36,1),(.64,.80,.8,1)]))
    elif name=='jacket' and a=='Male_Adult_07':w=R('torso','arms','low')*(L[...,1]<7)*s*lit
    elif name=='jacket' and a=='Male_Adult_10':w=R('torso','arms','low')*(L[...,1]>16)*(L[...,0]<46)*1.
    elif name=='inner':w=rects(n,[(.2,.3,.72,1)])*(L[...,1]>17)*(L[...,0]<34)*1.
    elif name=='jacket' and a=='Male_Adult_03':w=np.maximum(R('torso','arms'),rects(n,[(.32,.79,.68,.91)]))*s*lit*(L[...,1]<15)
    elif name=='blouse':w=rects(n,[(0,.27,.1,.6),(.9,.27,1,.6),(.22,.48,.78,.93)])*(L[...,0]>58)*(1-skin(L))
    elif name=='suit':w=np.maximum(R('arms','torso','low'),rects(n,[(0,.27,1,.52)]))*(L[...,0]<50)*s*ss(2,5,L[...,0])*(1-rects(n,[(0,.52,.29,1),(.71,.52,1,1)]))
    elif name=='trousers':w=R('legs')*(1-R('torso'))*(L[...,0]<50)*s
    elif name=='tee':w=(rects(n,[(.31,0,.69,1)])*(L[...,1]>28)*(L[...,2]<-5))*1.
    elif name in('shirt','top','cardigan','coat','jacket') and lay is FL:
        w=np.maximum(R('arms'),R('torso','low'))*s*lit*(1-R('legs')*(1-R('torso')))
        if a=='Female_Adult_15':w=w*(L[...,2]<2)*(1-rects(n,[(0,.49,.32,1),(.68,.49,1,1)]))
        if a=='Female_Adult_01':w=w*(L[...,1]>10)
        if a=='Female_Adult_08':w=w*rects(n,[(.33,0,.67,.80)])
        if a=='Female_Adult_09':w=w*(L[...,2]>3)
        if a=='Female_Adult_14':w=w*(L[...,0]>30)
        if a=='Female_Adult_11':w=np.maximum(rects(n,[(0,.41,1,.602)])*(L[...,1]>2),rects(n,[(.3,0,.7,1)]))*lit*s
        if a=='Female_Adult_04':w=w*(L[...,1]>3)
        if a=='Female_Adult_07':w=w*(1-near(L,'#a01440',56)*(L[...,1]>24))
    elif name in('shirt','coat'):
        w=np.maximum(R('arms','torso'),R('low'))*s*lit*(1-R('shoes'))
        if a=='Gardener_Male_01':w=np.maximum(w,R('legs')*(1-near(L,'#c99a2e',62)))*(1-near(L,'#9aa877',40)*rects(n,[(0,.8,1,1)]))*(np.hypot(L[...,1],L[...,2])>4)
        if a=='Male_Adult_14':w=w*(1-near(L,'#3a1a12',30)*(y0>.7))
    elif name=='arms':w=R('arms')*(L[...,1]<4)*s
    else:raise SystemExit(f'{a}: unknown body region {name}')
    return dye(cur,gaussian_filter(np.clip(w,0,1),.8),target)
HAIR={'hair':0,'hair14':0,'hair13':0,'haircurly':0,'hairlong':0,'hairup':0,'hairbob':0,'hairchild':0,'hairpulled':0,'hairwave':0}
def head_op(a,name,target,L,op):
    n=L.shape[0];x,y=grid(n);face=1-ss(.9,1.12,np.hypot((x-.5)/.165,(y-.35)/.17));low=((x<.36)&(y>.60))*1.
    if name.startswith('beard'):
        w=(rects(n,[(.24,.36,.76,.62)]) if a!='Delivery_Male_01' else rects(n,[(.265,.33,.735,.60)]));w=(w*(1-ss(.0,.02,(np.abs(x-.5)<.052)*(np.abs(y-.402)<.018)*1.)))
        C=np.hypot(L[...,1],L[...,2]);w=w*(1-ss(13,20,C)) if a!='Delivery_Male_01' else w*(1-ss(22,34,L[...,0]))
        return dye(L,gaussian_filter(w,1.2),target,k=.95),op
    if name=='hairwave' or a in('Female_Child_01','Female_Adult_13'):w=(1-face)*(1-low)*np.clip(ss(20,28,L[...,2])+ (1-ss(38,50,L[...,0])),0,1)*(1-rects(n,[(.14,.42,.86,.86)]))
    else:
        w=(1-face)*(1-low)*(1-ss(38,54,L[...,0]))*(1-(rects(n,[(.2,.55,.8,.86)])*(1.-(y>.63)*(np.abs(x-.5)>.12))))
        if a in('Male_Adult_05','Gardener_Male_01'):w=w*(y<.42)
    if a=='Female_Child_01':w=np.maximum(w,(y>.79-.4*(x-.5))*(x>.52)*(L[...,2]>14)*(L[...,0]>12))
    out=dye(L,gaussian_filter(np.clip(w,0,1),1.2),target,c=.7)
    if op is not None:
        o=lab(op[...,:3]);m=np.ones(o.shape[:2]);op=np.concatenate([rgb(dye(o,m*(op[...,3]>.02),target,c=.7)),op[...,3:]],-1)
    return out,op
def neck_island(L,x,y):  # only the neck and chest: buns, ponytails and the mouth share this corner of the sheet
    warm=(L[...,0]>34)&(np.hypot(L[...,1],L[...,2])>9)&~((x<.13)&(y>.615));part,_=label(warm&(y>.56));n=L.shape[0]
    return binary_dilation(part==part[int(.72*n),int(.5*n)],iterations=4)*1.
def plain_shirt(L):  # weave the printed picture on this shirt back into bare cloth
    n=L.shape[0];x,y=grid(n);w=gaussian_filter(rects(n,[(.425,.475,.572,.622)])*1.,4);keep=1-(w>.004)
    base=np.stack([gaussian_filter(L[...,c]*keep,40)/(gaussian_filter(keep*1.,40)+1e-9) for c in range(3)],-1)
    cloth=np.roll(L,int(.385*n),0);weave=cloth-np.stack([gaussian_filter(cloth[...,c],22) for c in range(3)],-1)
    return L*(1-w[...,None])+(base+weave)*w[...,None]
def patch(L,rect,dx):  # cover a small printed or sewn mark with the cloth beside it
    n=L.shape[0];w=gaussian_filter(rects(n,[rect])*1.,2)[...,None];return L*(1-w)+np.roll(L,int(dx*n),1)*w
def unmarked(a,L):  # no slogans, pictures or maker's tabs on anyone's clothes
    if a=='Female_Adult_08':return plain_shirt(L)
    if a=='Female_Child_01':return patch(patch(L,(.571,.709,.609,.737),.05),(.856,.639,.881,.664),.032)
    return L
def head_paint(a,name,target,L):
    n=L.shape[0];x,y=grid(n);sk=skin(L)
    if name=='neckline':   # a plain tee under an open collar: ribbed edge, seam, soft folds
        line=float(NECK.get(a,.655))-.22*np.abs(x-.5);d=y-line;w=ss(0,.0022,d)*neck_island(L,x,y)
        t=hexlab(target)*[.94,.8,.8];rib=np.sin(x*n*.55)*1.1*(d<.022);soft=gaussian_filter(L[...,0],6);o=np.empty_like(L)
        o[...,0]=np.clip(t[0]+(soft-soft[(w>.5)].mean())*.35+rib-5*np.exp(-((d-.024)/.0022)**2)-7*np.exp(-(d/.003)**2),0,100);o[...,1:]=t[1:]
        return L*(1-w[...,None])+o*w[...,None]
    # Bjorn and Mattis come sooty from the mine; wash the forehead, temples and cheeks
    washed=ss(8,13,np.hypot(L[...,1],L[...,2]))*ss(24,33,L[...,0])*(1-ss(.92,1.0,np.hypot((x-.5)/.185,(y-.27)/.115)))*(1-rects(n,[(.37,.225,.475,.262),(.525,.225,.63,.262)])*(1-ss(34,46,L[...,0])))
    washed=np.maximum(washed,ss(.5,.72,gaussian_filter(washed,6))*(1-rects(n,[(.37,.225,.475,.262),(.525,.225,.63,.262)])))   # close the speckles
    m=washed*ss(.035,.055,np.minimum(np.hypot((x-.43),(y-.285)*1.5),np.hypot((x-.57),(y-.285)*1.5)))
    base=np.stack([gaussian_filter(L[...,c]*m,9)/(gaussian_filter(m,9)+1e-3) for c in range(3)],-1);goal=np.array([np.percentile(L[...,0][m>.7],66),np.median(L[...,1][m>.7]),np.median(L[...,2][m>.7])])
    w=gaussian_filter(m*(gaussian_filter(m,9)>.15),2.5)[...,None]*[.92,.95,.95];return L+w*(goal-base)
NECK={'Female_Adult_07':.655,'Female_Adult_13':.665,'Female_Adult_11':.665}
def place(atlas,cell,img):
    x,y,n=CELLS[cell];g=8
    a=np.pad(img,((g,g),(g,g),(0,0)),'edge');atlas[y-g:y+n+g,x-g:x+n+g]=a
def webp(arr,path,q,alpha=False):
    tmp=path+'.png';Image.fromarray((np.clip(arr,0,1)*255+.5).astype(np.uint8),'RGBA' if alpha else 'RGB').save(tmp)
    subprocess.run(['cwebp','-quiet','-m','6','-q',str(q),'-sharp_yuv',*(['-alpha_q','90','-exact'] if alpha else []),tmp,'-o',path],check=True);os.remove(tmp);return os.path.getsize(path)
done=set()
for rid,r in RECIPES.items():
    if ONLY and rid not in ONLY and r['avatar'] not in ONLY:continue
    a=r['avatar'];slug=a.lower().replace('_','-')
    head,body=load(a,'head_color',1008),load(a,'body_color',1008);op=load(a,'opacity_color',496);gl=load(a,'glasses_opacity_color',496)
    hl,bl=lab(head[...,:3]),lab(body[...,:3]);bl=unmarked(a,bl);b0=bl
    for name,target in r['ops']:
        if name in HAIR or name.startswith('beard'):hl,op=head_op(a,name,target,hl,op)
        elif name in('neckline','clean'):hl=head_paint(a,name,target,hl);bl=dye(bl,gaussian_filter(ss(.1,.4,gaussian_filter(rects(1008,[(.40,.36,.60,.66)])*skin(b0),1.5)),1.),target,k=.25,c=.12) if name=='neckline' else bl
        else:bl=body_op(a,name,target,bl,b0)
    atlas=np.zeros((H,W,4));atlas[...,3]=1;atlas[:,2048:,3]=0
    one=np.ones((1008,1008,1));place(atlas,'head',np.concatenate([rgb(hl),one],-1));place(atlas,'body',np.concatenate([rgb(bl),one],-1))
    for cell,img in(('opacity',op),('glasses',gl)):
        if img is not None:img=img.copy();img[...,3]=np.clip(img[...,3]*1.45,0,1);place(atlas,cell,img)
    size=webp(atlas,f'{OUT}/{rid}.webp',84,True);line=f'{rid:10s} {a:20s} colour {size//1024} KB'
    if a not in done:
        done.add(a);nr=np.zeros((H,W,3));nr[...,0:2]=.5;nr[...,2]=.7
        for cell,kind,n in(('head','head',1008),('body','body',1008),('glasses','glasses',496)):
            nm,sp=load(a,kind+'_normal',n),load(a,kind+'_specular',n)
            if nm is None:continue
            s=sp[...,:3].max(-1);rough=np.clip(.93-.72*np.sqrt(s),.34,.95) if kind!='head' else np.clip(.80-.62*np.sqrt(s),.40,.80)
            if kind=='head':
                x,y=grid(n);ex,ey=(.19,.70) if a=='Wood_Male_01' else (.262,.932)
                eye=np.hypot(x-ex,y-ey)<.085;rough=np.where(eye,.09,rough)
            if kind=='glasses':rough[:]=.25
            place(nr,cell,np.concatenate([nm[...,:2],rough[...,None]],-1))
        half=nr.reshape(H//2,2,W//2,2,3).mean((1,3));line+=f' | normal+roughness {webp(half,f"{OUT}/{slug}-nr.webp",88)//1024} KB'
    print(line,flush=True)
