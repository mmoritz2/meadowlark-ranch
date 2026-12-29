"""An old map-maker's hand: turns a view of the land into brown ink and thin colour on a torn sheet of paper.
   python3 -I sketch.py VIEW.png OUT.webp seed  xpixel ypixel  [wash]      (the red cross is put on xpixel,ypixel of the view)"""
import sys,numpy as np,cv2
from scipy.ndimage import gaussian_filter as G
def noise(h,w,cell,rng,oct=4):
    out=np.zeros((h,w),np.float32);a=1.;t=0.
    for o in range(oct):
        c=max(2,cell/2**o);g=rng.random((int(h/c)+3,int(w/c)+3)).astype(np.float32);big=cv2.resize(g,(int(g.shape[1]*c),int(g.shape[0]*c)),interpolation=cv2.INTER_CUBIC);out+=a*big[:h,:w];t+=a;a*=.5
    return out/t
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def sketch(src,seed,cross,wash=.34,W=1400,H=900,margin=62):
    rng=np.random.default_rng(seed);im=cv2.cvtColor(src,cv2.COLOR_BGR2RGB).astype(np.float32)/255.
    iw,ih=W-2*margin,H-2*margin;s=max(iw/im.shape[1],ih/im.shape[0]);im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC);oy,ox=(im.shape[0]-ih)//2,(im.shape[1]-iw)//2;im=im[oy:oy+ih,ox:ox+iw]
    # a hand that is not quite steady
    dx=(noise(ih,iw,46,rng,2)-.5)*7;dy=(noise(ih,iw,46,rng,2)-.5)*7;yy,xx=np.mgrid[0:ih,0:iw].astype(np.float32);im=cv2.remap(im,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    flat=im.copy()
    for _ in range(3):flat=cv2.bilateralFilter(flat,9,.10,7)
    L=cv2.cvtColor(flat,cv2.COLOR_RGB2LAB)[...,0]/100.;lo,hi=np.percentile(L,[2,98]);L=np.clip((L-lo)/(hi-lo+1e-6),0,1)
    # pen lines
    def xdog(sig,k,p,eps,phi):
        a,b=G(L,sig),G(L,sig*k);d=(1+p)*a-p*b;return np.where(d>=eps,1.,1.+np.tanh(phi*(d-eps)))
    fine=1-np.clip(xdog(.9,1.6,17,.62,7),0,1);bold=1-np.clip(xdog(1.9,1.6,20,.40,6),0,1)
    lab=cv2.cvtColor(flat,cv2.COLOR_RGB2LAB);e=sum(np.hypot(cv2.Sobel(G(lab[...,i],1.6),cv2.CV_32F,1,0),cv2.Sobel(G(lab[...,i],1.6),cv2.CV_32F,0,1)) for i in range(3));edge=smooth(9,30,e)
    press=.55+.75*noise(ih,iw,70,rng,3);ink=np.clip(.40*fine+.42*bold*edge+.75*edge*(.5+.5*fine),0,1)*np.clip(press,.35,1.15)
    # hatching where it is dark
    def hatch(ang,step,wid):
        c,si=np.cos(ang),np.sin(ang);u=xx*c+yy*si+(noise(ih,iw,60,rng,2)-.5)*9;v=np.abs((u/step)%1-.5)*2;return smooth(1-wid,1,v)*(.55+.45*noise(ih,iw,24,rng,2))
    soft=G(L,2.2);h=hatch(.95,6.5,.42)*smooth(.52,.30,soft)*.62;h=np.maximum(h,hatch(-.55,6.,.42)*smooth(.30,.14,soft)*.72);h=np.maximum(h,hatch(.25,7,.4)*smooth(.15,.05,soft)*.6)
    ink=np.clip(ink+h*(1-ink*.6),0,1)
    # the sheet
    full=np.zeros((H,W),np.float32);mask=np.zeros((H,W),np.float32);full[margin:H-margin,margin:W-margin]=ink
    Y,X=np.mgrid[0:H,0:W].astype(np.float32);fx=np.minimum(X-margin,W-margin-X);fy=np.minimum(Y-margin,H-margin-Y);inner=np.minimum(fx,fy)+(noise(H,W,60,rng,3)-.5)*54;mask=smooth(0,46,inner);full*=mask
    n1,n2,n3=noise(H,W,420,rng,4),noise(H,W,60,rng,3),noise(H,W,5,rng,2);base=np.array([.905,.820,.655])[None,None]*(.90+.17*n1[...,None]+.07*(n2[...,None]-.5)+.06*(n3[...,None]-.5))
    stain=smooth(.60,.72,noise(H,W,300,rng,3))[...,None];base=base*(1-stain*.10*np.array([.5,1.,1.7]))
    col=np.zeros((H,W,3),np.float32);col[margin:H-margin,margin:W-margin]=cv2.GaussianBlur(flat,(0,0),3.2);g=col.mean(2,keepdims=True);tint=np.clip(g+(col-g)*1.25,0,1);wet=(mask*wash*(.70+.6*noise(H,W,90,rng,3)))[...,None];paper=base*(1-wet)+base*np.clip(tint*1.12+.10,0,1)*1.10*wet
    brown=np.array([.235,.140,.075]);k=(full*.92)[...,None];paper=paper*(1-k)+brown*k
    # folded twice, carried in a pocket for a hundred years
    for a,ax in ((W*(.5+rng.uniform(-.02,.02)),0),(H*(.5+rng.uniform(-.02,.02)),1),(W*(.25+rng.uniform(-.01,.01)),0),(W*(.75+rng.uniform(-.01,.01)),0)):
        d=(X if ax==0 else Y)-a+(noise(H,W,120,rng,2)-.5)*3;paper*=(1-.16*np.exp(-(d/1.6)**2)*(.5+n2)-.055*np.exp(-((d-5)/9)**2)+.05*np.exp(-((d+6)/7)**2))[...,None]
    # the cross
    cx=(cross[0]*s-ox)+margin;cy=(cross[1]*s-oy)+margin;layer=np.zeros((H*2,W*2),np.uint8)
    for a,b in (((-30,-23),(29,25)),((27,-27),(-28,24))):
        q=np.linspace(0,1,26);p=np.stack([cx+a[0]+(b[0]-a[0])*q+np.sin(q*5+a[0])*1.6,cy+(a[1]+(b[1]-a[1])*q)*.86+np.cos(q*4)*1.4],1)*2
        for i in range(25):cv2.line(layer,tuple(int(v) for v in p[i]),tuple(int(v) for v in p[i+1]),255,int(17-6*abs(q[i]-.4)*2),cv2.LINE_AA)
    r=cv2.resize(layer,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255;r=G(r,.7)*(.80+.25*n3);paper=paper*(1-r[...,None])+np.array([.62,.085,.055])*r[...,None]
    # torn all round, a corner missing
    edge=np.minimum(np.minimum(X,W-X),np.minimum(Y,H-Y))+(noise(H,W,90,rng,5)-.5)*46+(noise(H,W,14,rng,2)-.5)*9-14
    ccx,ccy=[(0,0),(W,0),(W,H),(0,H)][seed%4];edge=np.minimum(edge,np.hypot(X-ccx,Y-ccy)-rng.uniform(60,120)+(noise(H,W,30,rng,3)-.5)*46);al=smooth(-.8,1.2,edge);paper*=(1-.42*np.exp(-np.clip(edge,0,None)/15))[...,None]*(1-.10*np.exp(-np.clip(edge,0,None)/70))[...,None]
    return np.dstack([np.clip(paper,0,1),al])
if __name__=='__main__':
    a=sys.argv;im=cv2.imread(a[1]);out=sketch(im,int(a[3]),(float(a[4]),float(a[5])),float(a[6]) if len(a)>6 else .34)
    from PIL import Image
    Image.fromarray((out*255).astype(np.uint8),'RGBA').save(a[2],quality=84,method=6) if a[2].endswith('.webp') else Image.fromarray((out*255).astype(np.uint8),'RGBA').save(a[2])
