# bake.py SOURCES OUTDIR [keys…] : the photographed skies for the game: the half above the horizon, turned so that the sun stands in the middle,
# already toned (x/(1+x)) the way the sky shader wants them, 8 bit sRGB. Prints the numbers for SKIES in assets/sky-days.mjs. SOURCES: a folder with the 4k .hdr files (get.py 4k SOURCES ids…).
import os
os.environ['OPENBLAS_NUM_THREADS']=os.environ['VECLIB_MAXIMUM_THREADS']='1' # many threads only stand in each other's way here
import cv2,sys,json,numpy as np
S=''
CUT={'castles':9.,'lambs':9.,'sails':11.} # these have land along the edge: so many degrees of it are left out, and the lowest sky is drawn down to the horizon
HAZE=np.array([.66,.60,.52],np.float32) # bgr, linear: the air over the far land
# key: source, kind, median brightness after toning (None: as it came), blue pigment 0..1, saturation, (red, blue) of the whole, split 0..1
SKIES={
 'puffs':('kloofendal_48d_partly_cloudy','fair',None,1,1,(1,1),0),
 'sails':('golden_gate_hills','fair',.2,.6,1.1,(1.05,1.08),0),
 'castles':('clarens_midday','fair',.21,1,1.1,(1,1),0),
 'lambs':('rosendal_plains_2','fair',.22,.7,.95,(1.04,1.05),0),
 'drifts':('farm_field','mixed',.28,1,1.3,(1,1),0),
 'ember':('kloppenheim_06','gold',.25,0,1.5,(1.06,.96),.7),
 'towers':('table_mountain_2','gold',.27,0,1.15,(1.05,.97),.3),
 'ripples':('evening_road_01','gold',.25,0,1.4,(1.06,.96),.7),
 'gusts':('table_mountain_1','gold',.25,0,1.2,(1.05,.97),.35),
 'islands':('citrus_orchard','gold',.28,0,1.5,(1.06,.96),.6),
 'rose':('belfast_sunset','dusk',.24,0,1.5,(1.03,1),.4),
 'coals':('industrial_sunset','dusk',.22,0,1.6,(1.05,.97),.7),
 'blush':('qwantani_dusk_2','dusk',.24,0,1.4,(1.03,1),.2),
 'wool':('kloofendal_overcast','grey',.44,0,.7,(1,1),0),
 'slate':('overcast_soil','storm',.33,0,.8,(.98,1.04),0),
}
LUM=np.array([.0722,.7152,.2126],np.float32) # bgr
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def pigment(p,k):
    b,g,r=p[...,0],p[...,1],p[...,2];mn=np.minimum(r,g);ch=(b-mn)/np.maximum(b,1e-5)
    m=sm(.12,.36,ch)*sm(.01,.06,np.minimum(b-r,b-g))*(1-sm(.62,.82,np.minimum(mn,b)));l=p@LUM
    q=p*np.array([1.10,.97,.68],np.float32);q*=(l/np.maximum(q@LUM,1e-5))[...,None];room=np.clip((1-b)/np.maximum(q[...,0]-b,1e-5),0,1)
    return p+(q-p)*(.8*k*m*room)[...,None]
def srgb(x):return np.where(x<.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-7),1/2.4)-.055)
def make(key,W=4096):
    src,kind,med,pig,sat,(wr,wb),split=SKIES[key];f=os.path.join(S,src+'_puresky.hdr');im=cv2.imread(f if os.path.exists(f) else f.replace('_puresky',''),cv2.IMREAD_UNCHANGED)[:,:,:3].astype(np.float32);h,w=im.shape[:2];top=im[:h//2]
    high=(h//2-.5-np.arange(h//2))*180/h # degrees over the horizon, row by row
    if key in CUT:
        row=(h//2-.5-(high+CUT[key]*np.clip(1-high/48,0,1)**2)*h/180).astype(np.float32);xs,ys=np.meshgrid(np.arange(w,dtype=np.float32),row)
        top=cv2.remap(top,xs,ys,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    L=top@LUM;y,x=np.unravel_index(np.argmax(cv2.GaussianBlur(L,(0,0),w/512)),L.shape);el=90-(y+.5)*180/h
    top=np.roll(top,w//2-x,1);e=1.5307518967427918
    if med is not None:
        band=(top@LUM)[:int(h//2*.9)];m=np.median(band);e=med/(1-med)/m
    p=top*e*np.array([wb,1,wr],np.float32);p=p/(1+p)
    if pig:p=pigment(p,pig)
    if kind in('fair','mixed') and key!='puffs': # the far air, as it lies over the far land of the game
        k=(.62*np.exp(-high/5.5)).astype(np.float32)[:,None,None];p=p+(HAZE-p)*k
    if kind in('grey','storm'): # a closed cover has little shape of its own: what there is, comes out
        d=cv2.resize(np.hstack([p[:,-512:],p,p[:,:512]]),None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA);d=cv2.resize(cv2.GaussianBlur(d,(0,0),26),(w+1024,h//2),interpolation=cv2.INTER_LINEAR)[:,512:-512];p=np.clip(d+(p-d)*(2.1 if kind=='grey' else 1.5),0,1)
    l=(p@LUM)[...,None];p=np.clip(l+(p-l)*sat,0,1)
    if split: # the evening: what is bright turns to gold, what lies in shade to blue
        l=p@LUM;t=sm(.18,.62,l)[...,None];g=p*(np.array([1-.34*split,1-.02*split,1+.13*split],np.float32)*t+np.array([1+.16*split,1,1-.05*split],np.float32)*(1-t));p=np.clip(g*(l/np.maximum(g@LUM,1e-5))[...,None],0,1)
    if W!=w:p=cv2.resize(p,(W,W//4),interpolation=cv2.INTER_AREA)
    rng=np.random.default_rng(3);q=srgb(p)*255+rng.triangular(-.8,0,.8,p.shape[:2]+(1,)) # a breath of grain, so that the blue does not step
    low=p[int(p.shape[0]*.91):int(p.shape[0]*.98)].mean((0,1))[::-1]
    return np.clip(q+.5,0,255).astype(np.uint8),dict(key=key,kind=kind,sun=round(float(el),2),exposure=round(float(e),4),low=[round(float(v),3) for v in low],mid=round(float(np.median(p@LUM)),3))
if __name__=='__main__':
    S,out=sys.argv[1:3];os.makedirs(out,exist_ok=True);rows=[]
    for k in sys.argv[3:] or SKIES:
        for W,name,q in((4096,k,88),(2048,k+'-s',86)):
            im,row=make(k,W);cv2.imwrite(f'{out}/{name}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]);row['kb' if W==4096 else 'small']=os.path.getsize(f'{out}/{name}.webp')//1024
            rows.append(row) if W==4096 else rows[-1].update(small=row['small'])
        print(json.dumps(rows[-1]),flush=True)
