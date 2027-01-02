#!/usr/bin/env python3
"""Paint one colour atlas per resident and one normal/roughness atlas per avatar from the
Rocketbox source textures (MIT). Clothing and hair are re-dyed in Lab so every fold, stitch and
strand of the photographed fabric survives.   python3 -I build-textures.py AVATAR_DIR OUT_DIR [id ...]"""
import json,sys,glob,os,struct,subprocess
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,label,binary_dilation
SRC,OUT=sys.argv[1],sys.argv[2];ONLY=sys.argv[3:]
HERE=os.path.dirname(os.path.abspath(__file__));RECIPES=json.load(open(os.path.join(HERE,'residents.json')));MIXES=json.load(open(os.path.join(HERE,'mixes.json')))
os.makedirs(OUT,exist_ok=True)
W,H=2560,1024;CELLS={'head':(8,8,1008),'body':(1032,8,1008),'opacity':(2056,8,496),'glasses':(2056,520,496)}
M=np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]]);WP=np.array([.95047,1,1.08883]);MI=np.linalg.inv(M)
def lab(rgb):
    c=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)@M.T/WP
    f=np.where(c>.008856,np.cbrt(c),7.787*c+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def rgb(l):
    fy=(l[...,0]+16)/116;f=np.stack([fy+l[...,1]/500,fy,fy-l[...,2]/200],-1);c=np.where(f**3>.008856,f**3,(f-16/116)/7.787)*WP@MI.T
    c=np.clip(c,0,None);return np.clip(np.where(c<=.0031308,12.92*c,1.055*c**(1/2.4)-.055),0,1)
plain=lambda a:MIXES[a]['base'] if a in MIXES and MIXES[a].get('head')==MIXES[a]['base'] else a   # the same person, only the hair is tucked under a hat
def mixed(kind,x,y):  # the part of a mixed avatar's body sheet that shows the borrowed hands, trousers and boots
    side=(x<.306)|(x>.694);return side&((y<.281)|(y>.5))&~((x>.29)&(x<.36)&(y>.9))
hexlab=lambda h:lab(np.array([[int(h[i:i+2],16)/255 for i in(1,3,5)]]))[0]
def load(a,kind,n):
    if a in MIXES:
        if 'head' in MIXES[a]:return load(MIXES[a]['base' if kind.startswith('body') else 'head'],kind,n)
        top,low=load(MIXES[a]['top'],kind,n),load(MIXES[a]['base'],kind,n) if kind.startswith('body') else None
        return top if low is None else np.where(mixed(kind,*grid(n))[...,None],low,top)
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
def under_vest(n):   # Business_Male_04's shirt where the waistcoat leaves it bare: both armholes and the front. Shaded cotton is as dark as the satin, so it is drawn, not guessed
    im=Image.new('1',(n,n));d=ImageDraw.Draw(im)
    hole=[(.281,0),(.312,0),(.315,.04),(.322,.08),(.331,.12),(.337,.15),(.338,.18),(.335,.22),(.331,.26),(.316,.284),(.289,.284),(.289,.10),(.281,.08)];side=[(.27,.42),(.306,.422),(.305,.50),(.306,.555),(.330,.586),(.300,.594),(.286,.602),(.27,.60)]
    front=[(.443,.553),(.466,.540),(.534,.540),(.558,.553),(.541,.611),(.531,.611),(.503,.690),(.497,.690),(.469,.611),(.459,.611)]
    for q in(hole,side,[(1-x,y) for x,y in hole],[(1-x,y) for x,y in side],front):d.polygon([(x*n,y*n) for x,y in q],fill=1)
    return gaussian_filter(np.array(im)*1.,1)
def body_op(a,name,target,cur,L):
    n=L.shape[0];lay=ML if 'Male' in a and 'Female' not in a else FL;s=1-skin(L);R=lambda *k:rects(n,sum((lay[i] for i in k),[])).astype(float)
    lit=ss(4,9,L[...,0]);y0=grid(n)[1]
    if name=='plaid':
        w=R('arms','torso')*s*lit;C=np.hypot(L[...,1],L[...,2]);h=np.arctan2(L[...,2],L[...,1]);shift={'blue':(-2.35,.62,2),'ochre':(.72,.8,8)}[target]
        o=L.copy();o[...,0]=np.clip(L[...,0]+shift[2],0,100);o[...,1]=np.cos(h+shift[0])*C*shift[1];o[...,2]=np.sin(h+shift[0])*C*shift[1];return cur*(1-w[...,None])+o*w[...,None]
    if name=='jeans':w=R('legs')*(1-R('torso'))*s*(y0<.878)*lit   # trousers tucked into boots
    elif name=='legs' and lay is FL:w=R('legs')*(1-R('torso'))*s
    elif name=='tights':w=R('legs')*skin(L)*1.;w=np.maximum(w,R('legs')*near(L,'#c98a62',46)*(L[...,0]>38))
    elif name=='legs':w=R('legs')*s
    elif name=='shoes' and a=='Male_Adult_12':w=rects(n,[(.2,.58,.34,1),(.66,.58,.8,1),(.3,.8,.44,1),(.56,.8,.70,1)])*(L[...,0]>34)*(np.hypot(L[...,1],L[...,2])<9)
    elif name=='shoes':w=R('shoes')*s
    elif name=='boots':w=rects(n,[(0,.3,.34,.47),(.66,.3,1,.47),(.2,.8,.8,1)])*near(L,'#c99a2e',62)
    elif name=='gloves':w=rects(n,[(0,.8,.25,1),(.75,.8,1,1)])*near(L,'#9aa877',52)
    elif name=='scarf':w=R('torso')*near(L,'#a01440',56)*ss(14,24,L[...,1]);return dye(cur,gaussian_filter(w,.8),target,k=.3,c=.12)
    elif name=='vest' and a=='Male_Adult_05':w=rects(n,[(.27,0,.73,.77),(.42,.7,.58,.86)])*near(L,'#d9b987',48)*(L[...,0]>30)*(L[...,2]>12)*(L[...,1]>-1)
    elif name=='vestinner':w=rects(n,[(.36,.36,.64,.90)])*(1-near(L,'#d9b987',44)*(L[...,2]>17))*lit*(L[...,1]<3)
    elif name=='vest' and a=='Business_Male_04':w=rects(n,[(.285,0,.715,.845)])*lit*(1-under_vest(n))
    elif name=='shirt' and a=='Business_Male_04':w=np.maximum(rects(n,[(0,.42,.285,.86),(.715,.42,1,.86)])*s*lit,under_vest(n))   # the waistcoat's back is satin: lighter than its front, darker than the shirt
    elif name=='vest':w=R('torso')*s*(L[...,0]>22)*lit
    elif name=='undershirt':w=R('torso','low','arms')*(L[...,1]>9)*(1-skin(L))*lit*(1-R('shoes'))*(1-rects(n,[(.2,.80,.36,1),(.64,.80,.8,1)]))
    elif name=='jacket' and a=='Male_Adult_07':w=R('torso','arms','low')*(L[...,1]<7)*s*lit
    elif name=='jacket' and a=='Male_Adult_10':w=R('torso','arms','low')*(L[...,1]>16)*(L[...,0]<46)*1.
    elif name=='inner':w=rects(n,[(.2,.3,.72,.78),(.04,.82,.26,.875),(.74,.82,.96,.875)])*ss(7,14,L[...,1])*(1-ss(34,42,L[...,0]))   # shirt front, collar and both cuffs
    elif name=='jacket' and a=='Male_Adult_03':w=np.maximum(R('torso','arms'),rects(n,[(.32,.79,.68,.91)]))*s*lit*(1-ss(7,14,L[...,1]))*(1-rects(n,[(.235,.69,.332,1),(.668,.69,.767,1)]))*(np.abs(grid(n)[0]-.5)<.175-1.1*np.clip(y0-.845,0,1)+(y0<.845))   # not the shoes
    elif name=='blouse':w=rects(n,[(0,.27,.1,.6),(.9,.27,1,.6),(.22,.48,.78,.93)])*(L[...,0]>58)*(1-skin(L))
    elif name=='suit':w=np.maximum(R('arms','torso','low'),rects(n,[(0,.27,1,.52)]))*(L[...,0]<50)*s*ss(2,5,L[...,0])*(1-rects(n,[(0,.52,.29,1),(.71,.52,1,1)]))
    elif name=='trousers':w=R('legs')*(1-R('torso'))*(L[...,0]<50)*s
    elif name=='sleeves':w=rects(n,[(0,.255,.33,.54),(.67,.255,1,.54)])*(L[...,0]>12)*(np.hypot(L[...,1],L[...,2])<9)
    elif name=='sneakers':w=rects(n,[(.12,.12,.33,.29),(.67,.12,.88,.29)])*ss(5,12,L[...,1])*(L[...,2]<0)
    elif name=='tee':w=(rects(n,[(.31,0,.69,1)])*(L[...,1]>28)*(L[...,2]<-5))*1.
    elif name in('shirt','top','cardigan','coat','jacket') and lay is FL:
        w=np.maximum(R('arms'),R('torso','low'))*(s if a!='Female_Adult_05' else 1)*lit*(1-R('legs')*(1-R('torso')))
        w=w*(1-rects(n,[(.148,0,.306,.284),(.694,0,.852,.284)]))   # the shoes lie right beside the jacket
        if a=='Female_Adult_15':w=w*(L[...,2]<2)*(1-rects(n,[(0,.49,.32,1),(.68,.49,1,1)]))
        if a=='Female_Adult_01':w=w*(L[...,1]>10)
        if a=='Female_Adult_05':w=w*(1-ss(-3,-7,L[...,2]))*(1-rects(n,[(.27,.78,.73,1)]))
        if a=='Female_Adult_17':w=w*ss(4,12,-L[...,1])
        if a=='Female_Adult_08':w=w*rects(n,[(.33,0,.67,.80)])
        if a=='Female_Adult_09':w=w*(L[...,2]>3)*(1-ss(66,74,L[...,0]))
        if a=='Female_Adult_14':w=w*(L[...,0]>30)
        if a=='Female_Adult_11':w=np.maximum(rects(n,[(0,.41,1,.602)])*(L[...,1]>2),rects(n,[(.3,0,.7,1)]))*lit*s
        if a=='Female_Adult_04':w=w*(L[...,1]>3)
        if a=='Female_Adult_07':w=w*(1-near(L,'#a01440',56)*(L[...,1]>24))
    elif name in('shirt','coat'):
        w=np.maximum(R('arms','torso'),R('low'))*s*lit*(1-R('shoes'))
        if a=='Gardener_Male_01':w=np.maximum(w,R('legs')*(1-near(L,'#c99a2e',62)))*(1-near(L,'#9aa877',40)*rects(n,[(0,.8,1,1)]))*(np.hypot(L[...,1],L[...,2])>4)
        if a=='Male_Adult_14':w=w*(1-near(L,'#3a1a12',30)*(y0>.7)*ss(5,10,np.hypot(L[...,1],L[...,2])))   # the boots are brown, the shirt's shadows are grey
    elif name=='arms':w=R('arms')*(L[...,1]<4)*s
    else:raise SystemExit(f'{a}: unknown body region {name}')
    return dye(cur,gaussian_filter(np.clip(w,0,1),.8),target)
HAIR={'hair':0,'hair14':0,'hair13':0,'haircurly':0,'hairlong':0,'hairup':0,'hairbob':0,'hairchild':0,'hairpulled':0,'hairwave':0}
HAIRMASK=[];HAIR_ON=[];PIECES=[];RAW=[]   # set for each resident: where a fair dye and where any dye went, the pieces of the head sheet, the untouched photograph
FLAT={'Female_Adult_04':.34,'Female_Adult_14':.42,'Female_Adult_17':.55,'Female_Child_01':.5,'Female_Adult_15':.6,'Wood_Male_01':1.5}   # sun-streaked blondes, dyed brown: the streaks must calm down; black hair, dyed red: the strands must show
BLACK=('Female_Adult_04','Female_Adult_14')
DULL=('Female_Child_01','Female_Adult_15','Female_Adult_17')   # fair in the photograph, dark in the game: their hair is marked where the dye went
# Fair or grey hair is too light to be told from skin by darkness alone: where it grows on these heads.
def fair(x,y,L):C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]));return (np.hypot((x-.5)/.165,(y-.35)/.17)>1.08)*(y<.44)*np.clip(ss(64,72,h)*ss(8,14,C)+(1-ss(34,52,L[...,0])),0,1)
def grey(x,y,L):C=gaussian_filter(np.hypot(L[...,1],L[...,2]),2);return np.maximum((1-ss(20,28,C))*(y<.46)*(np.hypot((x-.5)/.165,(y-.35)/.17)>1.02),(y<.115)*1.)
def strands(L,h0,h1,l0,l1):C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]));return np.clip(ss(h0,h1,h)*ss(8,14,C)+(1-ss(l0,l1,L[...,0])),0,1)
def ears(x,y):return np.minimum(np.hypot((x-.245)/.045,(y-.365)/.075),np.hypot((x-.755)/.045,(y-.365)/.075))
SHINE={'Female_Adult_04':fair,'Female_Adult_14':lambda x,y,L:(np.hypot((x-.5)/.165,(y-.35)/.17)>1.08)*(y<.47)*(1-ss(58,74,L[...,0])),
 'Male_Adult_03':lambda x,y,L:grey(x,y,L)}
def head_op(a,name,target,L,op):
    n=L.shape[0];x,y=grid(n);face=1-ss(.9,1.12,np.hypot((x-.5)/.165,(y-.35)/.17));low=((x<.36)&(y>.60))*1.
    if name.startswith('beard') and a=='Wood_Male_01':   # a goatee and moustache in stubble: found by its darkness in the photograph
        R0=gaussian_filter(RAW[0][...,0],1.2);w=(1-ss(13,24,R0))*(((np.abs(x-.5)<.088)&(y>.425)&(y<.56))|((np.abs(x-.5)<.082)&(y>.368)&(y<.43)&~((np.abs(x-.5)<.062)&(y>.392))))
        return dye(L,gaussian_filter(w*1.,1.2),target,k=.95),op
    if name.startswith('beard'):
        w=(rects(n,[(.24,.36,.76,.62)]) if a!='Delivery_Male_01' else rects(n,[(.265,.33,.735,.60)]));w=(w*(1-ss(.0,.02,(np.abs(x-.5)<.052)*(np.abs(y-.402)<.018)*1.)))
        C=np.hypot(L[...,1],L[...,2]);w=w*(1-ss(13,20,C)) if a!='Delivery_Male_01' else w*(1-ss(22,34,L[...,0]))
        return dye(L,gaussian_filter(w,1.2),target,k=.95),op
    if name=='hairwave' or a in('Female_Child_01','Female_Adult_13'):w=(1-face)*(1-low)*np.clip(ss(20,28,L[...,2])+ (1-ss(38,50,L[...,0])),0,1)*(1-rects(n,[(.14,.42,.86,.86)]))
    else:
        w=(1-face)*(1-low)*(1-ss(38,54,L[...,0]))*(1-(rects(n,[(.2,.55,.8,.86)])*(1.-(y>.63)*(np.abs(x-.5)>.12))))
        if a in('Male_Adult_05','Gardener_Male_01'):w=w*(y<.42)
        if a=='Male_Adult_08':w=w*(y<.47)   # not the shadow under the chin
        if a=='Female_Adult_14':w=np.maximum(w,(1-face)*(y<.47)*(1-ss(58,74,L[...,0])))   # the sunny streaks too
        if a=='Male_Adult_03':w=grey(x,y,L)   # white already: only the scalp's pink goes
    if a=='Female_Adult_17':w=(1-face)*(1-ss(.40,.435,y))*strands(gaussian_filter(RAW[0],(1,1,0)),62,69,40,54)*ss(.85,1.05,ears(x,y))   # not the nape
    if a=='Female_Adult_01':   # fair hair is as light as skin but yellower
        C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]));w=(1-face)*(1-low)*np.clip(ss(62,70,h)*ss(7,12,C)+(1-ss(34,50,L[...,0])),0,1)*(1-rects(n,[(.12,.44,.88,.80)])*(y<.62-.0*x))
    if a=='Female_Adult_04':
        C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]));w=np.maximum((1-face)*(1-low)*np.clip(ss(64,72,h)*ss(8,14,C)+(1-ss(34,52,L[...,0])),0,1)*(y<.44),(x>.66)*(y>np.maximum(.62,.885-1.5*(x-.66)))*1.)
    if a=='Wood_Male_01':w=(1-ss(18,34,gaussian_filter(RAW[0][...,0],.8)))*(y>.18)*(y<.50)*ss(.145,.165,np.abs(x-.5))*(1-gaussian_filter(rects(n,[(.225,.41,.775,1)])*1.,6))
    if a=='Female_Child_01':w=ss(.95,1.05,np.hypot((x-.513)/.150,(y-.33)/.190))*np.maximum(strands(gaussian_filter(RAW[0],(2.5,2.5,0)),59,67,50,64),1-ss(.20,.26,y))*ss(.85,1.05,ears(x,y))*(1-ss(.37,.435,y))*(1-gaussian_filter(rects(n,[(.20,.36,.80,1)])*1.,8))   # not the shade under the chin
    if a=='Female_Adult_15':w=(1-face)*np.maximum(1-ss(40,58,gaussian_filter(RAW[0][...,0],2)),gaussian_filter(rects(n,[(0,0,1,.10),(0,0,.27,.26),(0,0,.20,.36),(.70,0,1,.28),(.80,0,1,.36)])*1.,6))*ss(.85,1.05,ears(x,y))*(1-ss(.42,.49,y))*(1-gaussian_filter(rects(n,[(.24,.40,.76,1)])*1.,8))
    if a=='Female_Adult_08':w=(1-face)*(y<.52)*(1-ss(32,46,gaussian_filter(RAW[0][...,0],2)))
    if a=='Male_Adult_10':w=(1-face)*(y<.52)*(1-ss(30,42,gaussian_filter(RAW[0][...,0],1.5)))*(1-rects(n,[(.25,.44,.75,1)]))   # not the shaded neck
    if a!='Wood_Male_01':   # whole loose pieces are hair to the last strand, only a hair tie keeps its colour; the woodsman's are the cap
        soft=[gaussian_filter(RAW[0][...,c],1.5) for c in range(3)];tie=near(RAW[0],'#1fa584',40) if a=='Female_Adult_09' else np.clip(ss(3,7,-soft[2])+(ss(7,11,soft[1])*(1-ss(11,17,soft[2]))*(soft[0]>45) if a=='Female_Child_01' else 0),0,1)
        w=np.where(PIECES[1],1-tie,w*~PIECES[1])
    if a=='Female_Adult_09':w=np.maximum(w,rects(n,[(.56,0,.82,.13)]))   # a hair slide
    k=FLAT.get(a);out=dye(L,gaussian_filter(np.clip(w,0,1),1.2),target,k=k,c=.7 if k is None else .3)
    HAIR_ON[:]=[gaussian_filter(np.clip(w,0,1),3)];HAIRMASK[:]=[gaussian_filter(np.clip(w,0,1),1.2)] if hexlab(target)[0]>45 or a=='Wood_Male_01' else []   # fair and red hair is as warm as skin: keep the complexion off it
    if op is not None:
        o=lab(op[...,:3]);m=np.ones(o.shape[:2]);o=dye(o,m*(op[...,3]>.02),target,k=k,c=.7 if k is None else .3);op=np.concatenate([rgb(o),op[...,3:]],-1)
    return out,op
# Skin. Melanin filters light, so a new complexion is the photographed skin seen through a tint: every
# pore, blush and shadow stays, and the redder parts keep a little less of their red.
ARMS={'Male_Adult_08':[(0,.72,.26,1),(.74,.72,1,1)],'Male_Adult_11':[(0,.55,.33,1),(.67,.55,1,1)],'Female_Adult_01':[(0,.30,.24,.53),(.76,.30,1,.53),(.46,.44,.54,.57)],'Female_Adult_08':[(0,.27,.345,.53),(.655,.27,1,.53)],
 'Female_Adult_17':[(0,.28,.30,.53),(.70,.28,1,.53),(.40,.42,.60,.58),(.17,.14,.32,.29),(.68,.14,.83,.29)],'Female_Adult_13':[(0,.28,.31,.53),(.69,.28,1,.53),(.44,.43,.56,.58)],'Female_Adult_11':[(.45,.48,.55,.63)],'Female_Adult_07':[(.44,.43,.56,.56)],'Female_Adult_04':[(.44,.43,.56,.56)],
 'Female_Adult_09_Boots':[(.45,.45,.55,.57)],'Business_Female_01':[(0,0,.31,.275),(.69,0,1,.275)],'Female_Child_01':[(0,0,.20,.28),(.80,0,1,.28)],'Female_Adult_05':[(.16,.12,.32,.29),(.68,.12,.84,.29)]}
def warm(L):
    C=np.hypot(L[...,1],L[...,2]);h=np.degrees(np.arctan2(L[...,2],L[...,1]));return ss(26,40,L[...,0])*ss(9,15,C)*ss(16,26,h)*(1-ss(68,75,h))
def tone(L,w,target,calm=.72):
    keep=w>.6
    if keep.sum()<50:return L
    m=np.array([np.median(L[...,c][keep&(L[...,0]>np.percentile(L[...,0][keep],35))]) for c in range(3)]);t=hexlab(target);low=L.copy()
    toLin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);toS=lambda c:np.where(c<=.0031308,12.92*c,1.055*np.clip(c,0,None)**(1/2.4)-.055)
    ratio=toLin(rgb(t[None])[0])/np.maximum(toLin(rgb(m[None])[0]),.004);o=lab(np.clip(toS(toLin(np.clip(rgb(L),0,1))*ratio),0,1));dark=np.clip(o[...,0]/max(t[0],1),.2,1.3)
    for c in(1,2):o[...,c]=t[c]*dark**.8+(o[...,c]-t[c]*dark**.8)*calm
    return L*(1-w[...,None])+o*w[...,None]
def eye_tiles(x,y):return np.hypot(x-.262,y-.932)<.092
def head_skin(a,L):
    n=L.shape[0];x,y=grid(n);face=1-ss(.93,1.1,np.hypot((x-.5)/.165,(y-.35)/.17));hair=(1-ss(24,36,L[...,0]))*(y<.24);w=np.maximum(np.maximum(face*(1-hair),neck_island(L,x,y)*(y>.5)),warm(L))
    if a=='Male_Adult_12':w=np.maximum(face,PIECES[0]*ss(11,16,gaussian_filter(np.hypot(L[...,1],L[...,2]),2)))   # deep brown skin is as dark as other people's hair, but warmer
    eyes=eye_tiles(x,y) if a!='Wood_Male_01' else np.hypot(x-.19,y-.70)<.092
    if a=='Wood_Male_01':w=np.maximum(w,gaussian_filter(rects(n,[(.27,.30,.73,.60)])*1.,8)*(L[...,0]>14))*(y>.19)*(y<np.where(np.abs(x-.5)<.30,.712,.615))*(1-(y<.25)*(np.abs(x-.5)>.165))   # not the cap
    return gaussian_filter(np.clip(w*(1-eyes)*(1-(x<.20)*(y>.60)*~PIECES[0]),0,1),1.1)
def brows(L,by):  # eyebrows as dark as the hair
    n=L.shape[0];zone=gaussian_filter(rects(n,[(.36,.218,.476,.264),(.524,.218,.64,.264)])*1.,3);w=zone*ss(1.5,9,gaussian_filter(L[...,0],14)-L[...,0]);o=L.copy();o[...,0]*=1-by;o[...,1:]*=1-by*.6
    w=gaussian_filter(w,.7)[...,None];return L*(1-w)+o*w
def creases(L,by):  # laughter lines: from the nose past the corners of the mouth, and fans beside the eyes
    n=L.shape[0];x,y=grid(n);d=np.zeros((n,n))
    for s in(-1,1):
        X=(x-.5)*s
        t=np.clip((y-.352)/.066,0,1);c=.040+.030*t**.8;d=np.maximum(d,np.exp(-((X-c)/.0042)**2)*ss(0,.25,(y-.352)/.066)*(1-ss(.75,1.05,(y-.352)/.066))*.9)
        for k,(y0,sl) in enumerate([(.277,-.25),(.287,.05),(.297,.38)]):u=(X-.103)/.022;d=np.maximum(d,np.exp(-((y-y0-sl*(X-.103))/.0014)**2)*ss(0,.3,u)*(1-ss(.5,1.1,u))*.55)
        u=(X-.066)/.036;d=np.maximum(d,np.exp(-((y-.306-.012*(1-u*u))/.0026)**2)*(1-ss(.55,1,np.abs(u)))*.45)
    d=gaussian_filter(d,.8);hi=np.roll(d,-5,1)*(x<.5)+np.roll(d,5,1)*(x>=.5);o=L.copy();o[...,0]=np.clip(L[...,0]-by*d*7+by*np.clip(hi-d,0,1)*2.2,0,100);return o
def body_skin(a,L):
    n=L.shape[0];x,y=grid(n);female='Female' in a;hands=rects(n,[(0,0,.148,.24),(.852,0,1,.24)] if female else [(0,.83,.25,1),(.75,.83,1,1)])*np.maximum(warm(L),(rects(n,[(0,0,.13,.24),(.87,0,1,.24)])*(L[...,0]>12) if female else 0))
    w=np.maximum(hands,rects(n,ARMS.get(a,[]))*warm(L));return gaussian_filter(np.clip(w,0,1),1.)
def beard_from(donor,target,L):  # a photographed beard on another face; every Rocketbox head shares one face layout
    n=L.shape[0];D=lab(load(donor,'head_color',n)[...,:3]);x,y=grid(n);X=np.abs(x-.5);lips=(X<.047)&(np.abs(y-.402)<.014)
    if donor=='Delivery_Male_01':   # short and dark: only the hairs
        w=gaussian_filter(rects(n,[(.265,.30,.735,.60)])*1.,3)*(1-ss(30,46,D[...,0]))*(1-gaussian_filter(lips*1.,1.5))*ss(-.004,.012,y-np.interp(X,[0,.05,.075,.10,.13,.17,.205,.235],[.355,.36,.375,.392,.375,.34,.335,.36]))   # not the soot above it
        w=gaussian_filter(np.clip(w,0,1),.9);return dye(L*(1-w[...,None])+D*w[...,None],w,target,k=1.,c=.7)
    # long and grey: skin shines through, so the lower face comes along in the wearer's own complexion
    cheek=(X>.07)&(X<.12)&(y>.325)&(y<.355);C=np.hypot(D[...,1],D[...,2]);O=D+np.array([np.median(L[...,c][cheek])-np.median(D[...,c][cheek]) for c in range(3)])*np.clip(C/22,0,1)[...,None]
    zone=np.maximum(ss(.350,.374,y),ss(.150,.172,X)*ss(.285,.315,y))*(1-ss(.56,.60,y))*(1-ss(.205,.222,X)*(1-ss(.40,.42,y)))*(1-ss(.23,.25,X));zone=gaussian_filter(zone,2)
    O=dye(O,gaussian_filter(zone*(1-ss(13,20,C))*(1-lips),1.2),target,k=.95);return L*(1-zone[...,None])+O*zone[...,None]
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
def chest(hl,bl,h0,b0):  # the skin in an open collar is half head sheet, half body sheet: one colour, no edge
    n=hl.shape[0];x,y=grid(n);top=(np.abs(x-.5)<.10)&(y>.74)&(y<.82)&(neck_island(h0,x,y)>.5);w=gaussian_filter(rects(n,ARMS['Female_Adult_09_Boots'])*warm(b0),1.);on=w>.6
    goal=np.array([np.median(hl[...,c][top]) for c in range(3)]);soft=np.stack([gaussian_filter(np.where(on,bl[...,c],0),30)/(gaussian_filter(on*1.,30)+1e-6) for c in range(3)],-1)
    return bl*(1-w[...,None])+(goal+(bl-soft))*w[...,None]
def iris(L,target):  # eye colour: only the ring between pupil and white
    x,y=grid(L.shape[0]);d=np.hypot(x-.2625,y-.9315);w=(1-ss(.0158,.0185,d))*ss(9,20,L[...,0])*(1-ss(62,74,L[...,0]));t=hexlab(target);o=L.copy();o[...,0]=np.clip(L[...,0]*1.12+3,0,100);f=np.clip(L[...,0]/max(t[0],1),.35,1.3)
    for c in(1,2):o[...,c]=t[c]*f+(L[...,c]-np.median(L[...,c][w>.5]))*.35
    return L*(1-w[...,None])+o*w[...,None]
def unmarked(a,L):  # no slogans, pictures or maker's tabs on anyone's clothes
    if a=='Female_Adult_08':return plain_shirt(L)
    if a=='Female_Child_01':return patch(patch(L,(.571,.709,.609,.737),.05),(.856,.639,.881,.664),.032)
    return L
def head_paint(a,name,target,L,raw):
    n=L.shape[0];x,y=grid(n);sk=skin(L)
    if name=='neckline':   # a plain tee under an open collar: ribbed edge, seam, soft folds
        line=float(NECK.get(a,.655))-.22*np.abs(x-.5);d=y-line;w=ss(0,.0022,d)*neck_island(raw,x,y)*(binary_dilation(PIECES[0],iterations=30)&~PIECES[1]&~eye_tiles(x,y)&~((x<.18)&(y>.63)))   # only where the neck is: eyes, teeth and loose hair lie on the same sheet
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
def pieces(slug,n=1008):  # the cut-out pieces of the head sheet, from the finished model: the face with its neck, and all loose pieces of hair
    b=open(f'{OUT}/{slug}.glb','rb').read();k=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+k])
    def acc(i,c):
        a=j['accessors'][i];return np.frombuffer(b,np.uint16,a['count']*c,28+k+j['bufferViews'][a['bufferView']]['byteOffset']).reshape(-1,c)
    p=j['meshes'][0]['primitives'][0];uv=acc(p['attributes']['TEXCOORD_0'],2)/65535*[W,H];s,c=j['extras']['lods'][0];T=acc(p['indices'],1)[s:s+c,0].reshape(-1,3).astype(int);T=T[uv[T[:,0],0]<1024]
    ids={};key=np.array([ids.setdefault(tuple(q),len(ids)) for q in np.round(uv*4).astype(int)]);up=list(range(len(ids)))
    def root(i):
        while up[i]!=i:up[i]=up[up[i]];i=up[i]
        return i
    for a,b1,c1 in key[T]:up[root(a)]=root(b1);up[root(b1)]=root(c1)
    of=np.array([root(q) for q in key[T[:,0]]]);face,hair,rest=(np.zeros((n,n),bool) for _ in range(3))
    for r in np.unique(of):
        im=Image.new('1',(n,n));d=ImageDraw.Draw(im)
        for q in T[of==r]:d.polygon([tuple(v) for v in uv[q]-8],fill=1,outline=1)
        m=np.array(im);y,x=np.nonzero(m)
        if m[int(.33*n),n//2]:face|=m
        elif not(x.mean()<.2*n and y.mean()>.6*n and(x.mean()<.15*n or y.mean()>.8*n)) and not(.2*n<x.mean()<.33*n and y.mean()>.85*n):hair|=m
        else:rest|=m   # mouth and eyes
    face=binary_dilation(face,iterations=8);return face,binary_dilation(hair,iterations=28)&~face&~binary_dilation(rest,iterations=6)
done=set()
for rid,r in RECIPES.items():
    if ONLY and rid not in ONLY and r['avatar'] not in ONLY:continue
    slug=r['avatar'].lower().replace('_','-');a=plain(r['avatar']);m=MIXES.get(a,{});top=m.get('top',m.get('base',a));face=m.get('top',m.get('head',a));PIECES[:]=pieces(slug)
    head,body=load(a,'head_color',1008),load(a,'body_color',1008);op=load(a,'opacity_color',496);gl=load(a,'glasses_opacity_color',496)
    hl,bl=lab(head[...,:3]),lab(body[...,:3]);bl=unmarked(top,bl)
    if face=='Female_Adult_09':hl=patch(hl,(.645,.02,.712,.152),.075)   # a bright hairpin reads as a scratch
    b0,h0=bl,hl;RAW[:]=[h0]   # what is skin, hair or cloth is judged on the untouched photographs
    HAIRMASK.clear()
    for name,target in r['ops']:
        if name=='iris':hl=iris(hl,target);continue
        if name=='chest':bl=chest(hl,bl,h0,b0);continue
        if name=='creases':hl=creases(hl,float(target));continue
        if name=='brows':hl=brows(hl,float(target));continue
        if name=='skin':
            hl=tone(hl,head_skin(a,h0)*(1-HAIRMASK[0] if HAIRMASK else 1),target);bl=tone(bl,body_skin(a,b0),target)   # b0 stays light: the clothes are told apart from photographed skin
            if op is not None and face!='Female_Adult_08':   # that one's loose strands are all hair
                o=lab(op[...,:3]);w=warm(o)*(o[...,0]>40)*(op[...,3]>.02)
                if (w>.6).sum()>200:op=np.concatenate([rgb(tone(o,gaussian_filter(w,.8),target)),op[...,3:]],-1)
            continue
        if name.startswith('beardof:'):hl=beard_from(name[8:],target,hl);continue
        if name=='band':   # the hair tie
            w=near(hl,'#1fa584',40)*(grid(1008)[1]>.6);hl=dye(hl,gaussian_filter(w,.8),target);o=lab(op[...,:3]);op=np.concatenate([rgb(dye(o,gaussian_filter(near(o,'#1fa584',40),.6),target)),op[...,3:]],-1);continue
        if name=='eyes':
            x,y=grid(1008);w=eye_tiles(x,y)[...,None]*1.;hl=hl*(1-w)+lab(load(target,'head_color',1008)[...,:3])*w;continue
        if name in HAIR or name.startswith('beard'):hl,op=head_op(face,name,target,hl,op)
        elif name in('neckline','clean'):hl=head_paint(face,name,target,hl,h0);bl=dye(bl,gaussian_filter(ss(.1,.4,gaussian_filter(rects(1008,[(.40,.36,.60,.66)])*skin(b0),1.5)),1.),target,k=.25,c=.12) if name=='neckline' else bl
        else:
            was=bl;bl=body_op(top,name,target,bl,b0)
            if 'top' in m and name!='jeans':bl=np.where(mixed('body',*grid(1008))[...,None],was,bl)   # the borrowed jacket's dye stays off the base's hands and boots
    atlas=np.zeros((H,W,4));atlas[...,3]=1;atlas[:,2048:,3]=0
    one=np.ones((1008,1008,1));place(atlas,'head',np.concatenate([rgb(hl),one],-1));place(atlas,'body',np.concatenate([rgb(bl),one],-1))
    for cell,img in(('opacity',op),('glasses',gl)):
        if img is not None:img=img.copy();img[...,3]=np.clip(img[...,3]*1.45,0,1);place(atlas,cell,img)
    size=webp(atlas,f'{OUT}/{rid}.webp',84,True);line=f'{rid:10s} {a:20s} colour {size//1024} KB'
    if slug not in done:
        done.add(slug);nr=np.zeros((H,W,3));nr[...,0:2]=.5;nr[...,2]=.7
        if a in MIXES or a in BLACK or a in DULL:cx,cy,cn=CELLS['opacity'];nr[cy-8:cy+cn+8,cx-8:cx+cn+8,2]=.99   # loose strands are hair as well
        for cell,kind,n in(('head','head',1008),('body','body',1008),('glasses','glasses',496)):
            nm,sp=load(a,kind+'_normal',n),load(a,kind+'_specular',n)
            if nm is None:continue
            s=sp[...,:3].max(-1);rough=np.clip(.93-.72*np.sqrt(s),.34,.95) if kind!='head' else np.clip(.80-.62*np.sqrt(s),.40,.80)
            if kind=='head':
                x,y=grid(n);ex,ey=(.19,.70) if a=='Wood_Male_01' else (.262,.932)
                if a in DULL:rough=rough*(1-HAIR_ON[0])+.99*HAIR_ON[0]
                elif a in MIXES or a in BLACK or a=='Male_Adult_12':   # hair: this value also tells resident-library.js to dim the sky's glare, which turns black hair grey
                    hw=gaussian_filter((lab(load(a,'head_color',n)[...,:3])[...,0]<{'Female_Adult_17':60,'Male_Adult_12':20}.get(face,34))*(y<.52)*~((face=='Male_Adult_12')&(np.abs(x-.5)<.24)&(y>.40))*(np.hypot((x-.5)/.165,(y-.35)/.17)>1.02)*1.,5);hw=np.maximum(ss(.3,.7,hw),y<.11)
                    if face in SHINE:hw=np.maximum(hw,gaussian_filter(SHINE[face](x,y,lab(load(a,'head_color',n)[...,:3])),4))
                    rough=rough*(1-hw)+.99*hw
                eye=np.hypot(x-ex,y-ey)<.085;rough=np.where(eye,.09,rough)
            if kind=='glasses':rough[:]=.25
            place(nr,cell,np.concatenate([nm[...,:2],rough[...,None]],-1))
        half=nr.reshape(H//2,2,W//2,2,3).mean((1,3));line+=f' | normal+roughness {webp(half,f"{OUT}/{slug}-nr.webp",88)//1024} KB'
    print(line,flush=True)
