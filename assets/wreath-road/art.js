/* The things of the Wreath Road, built once and drawn in batches: posts with a forged arm,
   wreaths of hay and fir with a lantern in the middle, hay for the herd, a sledge.
   Every part shares one painted picture (feast-colour / feast-relief), so a whole road of
   them is a handful of draws. A wreath is lit by its own lantern in its own shader; no
   light source of the scene is needed for that. Sizes are metres. */
const TAU=Math.PI*2;
/* x, y, width, height of each surface in the picture, counted from the top left. */
const TILE={fir:[0,0,.25,.5],hay:[.25,0,.25,.5],wisp:[0,.5,.25,.5],bark:[.5,0,.125,1],board:[.625,0,.125,1],
 ribbon:[.25,.5,.125,.25],snow:[.375,.5,.125,.25],iron:[.25,.75,.125,.25],plain:[.375,.75,.125,.25],
 pane:[.75,0,.25,.5],strap:[.75,.5,.25,.25],rope:[.75,.75,.25,.25]};
/* roughness, metal, glow, frost */
export const SURF={fir:[.82,0,0,.5],hay:[.93,0,0,.12],bark:[.95,0,0,.1],iron:[.52,.72,0,0],tin:[.46,.8,0,0],snow:[.88,0,0,0],
 ribbon:[.72,0,0,.06],berry:[.32,0,0,.05],cone:[.8,0,0,.2],candle:[.55,0,.55,0],flame:[1,0,15,0],strap:[.62,0,0,0],rope:[.95,0,0,.1],brass:[.34,.9,0,0]};
/* Where the lantern's flame is, measured from the hook the wreath hangs on. */
export const FLAME=[0,-.356,0];
export const HOOK=[.56,2.28,0];

export function randomOf(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
const V=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a)||1e-9,unit=a=>mul(a,1/len(a));
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
const smooth=t=>t*t*(3-2*t);
function lump(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=smooth(x-i),g=smooth(y-j),h=smooth(z-k),m=(a,b,t)=>a+(b-a)*t;
 return m(m(m(hash(i,j,k),hash(i+1,j,k),f),m(hash(i,j+1,k),hash(i+1,j+1,k),f),g),m(m(hash(i,j,k+1),hash(i+1,j,k+1),f),m(hash(i,j+1,k+1),hash(i+1,j+1,k+1),f),g),h);}

/* A growing pile of triangles. */
export class Pile{
 constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.s=[];this.i=[];}
 get count(){return this.p.length/3;}
 at(p,n,u,v,tile,tint=[1,1,1],surf=SURF.bark){const t=TILE[tile],e=.012;u=e+Math.min(1,Math.max(0,u))*(1-2*e);v=e+Math.min(1,Math.max(0,v))*(1-2*e);
  this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.u.push(t[0]+u*t[2],1-(t[1]+(1-v)*t[3]));this.c.push(tint[0],tint[1],tint[2]);this.s.push(surf[0],surf[1],surf[2],surf[3]);return this.count-1;}
 tri(a,b,c){this.i.push(a,b,c);}
 grid(rows,cols,fn,flip=false){const first=this.count;for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++)fn(r/rows,c/cols,r,c);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=first+r*(cols+1)+c,b=a+1,d=a+cols+1,e=d+1;if(flip){this.tri(a,b,d);this.tri(b,e,d);}else{this.tri(a,d,b);this.tri(b,d,e);}}}
 /* A swept tube along points. Its picture runs back and forth so no edge of the tile shows. */
 tube(points,radius,sides,tile,{tint,surf,along=1,around=1,closed=false,cap=true,shape=null,twist=0}={}){
  const N=points.length,R=typeof radius==='function'?radius:()=>radius,T=[];
  for(let i=0;i<N;i++){const a=points[closed?(i-1+N)%N:Math.max(0,i-1)],b=points[closed?(i+1)%N:Math.min(N-1,i+1)];T.push(unit(sub(b,a)));}
  let up=Math.abs(T[0][1])<.9?V(0,1,0):V(1,0,0);const F=[];let nrm=unit(cross(cross(T[0],up),T[0]));
  for(let i=0;i<N;i++){nrm=unit(sub(nrm,mul(T[i],dot(nrm,T[i]))));F.push([nrm,cross(T[i],nrm)]);}
  const rows=closed?N:N-1,ping=t=>{const m=((t%2)+2)%2;return m>1?2-m:m;};
  this.grid(rows,sides,(q,w,r,c)=>{const i=closed?r%N:r,a=w*TAU+twist*q,[A,B]=F[i],k=shape?shape(q,w):1,rr=R(closed?r/N:q)*k,d=add(mul(A,Math.cos(a)),mul(B,Math.sin(a)));
   this.at(add(points[i],mul(d,rr)),d,ping(w*2*around),ping(q*along),tile,typeof tint==='function'?tint(q,w):tint,surf);});
  if(cap&&!closed)for(const [i,s] of [[0,-1],[N-1,1]]){const rr=R(i?1:0);if(rr<1e-4)continue;const n=mul(T[i],s),m=this.at(points[i],n,.5,.5,tile,typeof tint==='function'?tint(i?1:0,0):tint,surf),ring=[];
   for(let c=0;c<=sides;c++){const a=c/sides*TAU+twist*(i?1:0),[A,B]=F[i],d=add(mul(A,Math.cos(a)),mul(B,Math.sin(a)));ring.push(this.at(add(points[i],mul(d,rr*(shape?shape(i?1:0,c/sides):1))),n,.5+Math.cos(a)*.4,.5+Math.sin(a)*.4,tile,typeof tint==='function'?tint(i?1:0,0):tint,surf));}
   for(let c=0;c<sides;c++)s>0?this.tri(m,ring[c],ring[c+1]):this.tri(m,ring[c+1],ring[c]);}
 }
 /* A soft lump of snow, flat below. */
 snow(at,rx,ry,rz,{seed=1,seg=10,rings=5,low=-.35,rough=.22,surf=SURF.snow,tile='snow',tint}={}){
  const pts=[];this.grid(rings,seg,(q,w)=>{const a=w*TAU,e=Math.PI/2-q*(Math.PI/2-low*1.2),x=Math.cos(e)*Math.cos(a),y=Math.sin(e),z=Math.cos(e)*Math.sin(a),k=1-rough+rough*2*lump(x*2.1+seed*7.3,y*2.1+seed,z*2.1-seed*3.1);
   const p=[at[0]+x*rx*k,at[1]+Math.max(low,y)*ry*k,at[2]+z*rz*k];pts.push(p);this.at(p,unit([x/rx,Math.max(.05,y)/ry,z/rz]),.5+x*.45,.5+z*.45,tile,tint||[1,1,1],surf);});
 }
 ball(at,r,seg,rings,tile,tint,surf,squash=1){this.grid(rings,seg,(q,w)=>{const a=w*TAU,e=q*Math.PI,d=[Math.sin(e)*Math.cos(a),Math.cos(e),Math.sin(e)*Math.sin(a)];this.at([at[0]+d[0]*r,at[1]+d[1]*r*squash,at[2]+d[2]*r],d,w,1-q,tile,tint,surf);},true);}
 /* A bent card: root point, the way it grows, the way it faces, width and length. */
 card(root,grow,face,w,l,tile,{bend=0,cup=0,tint,surf,rows=3,cols=2,flip=false}={}){grow=unit(grow);const side=unit(cross(grow,face));face=cross(side,grow);
  this.grid(rows,cols,(q,c)=>{const s=(c-.5)*2,y=q*l,off=bend*q*q*l-cup*s*s*w*.5,p=add(add(add(root,mul(grow,y)),mul(side,s*w*.5)),mul(face,off)),n=unit(add(face,add(mul(grow,-2*bend*q),mul(side,s*(.35+cup)))));
   this.at(p,n,flip?1-c:c,q,tile,tint,surf);});
 }
 box(c,h,tile,{tint,surf,rot=0,uv=1}={}){const cs=Math.cos(rot),sn=Math.sin(rot),R=p=>[c[0]+p[0]*cs+p[2]*sn,c[1]+p[1],c[2]-p[0]*sn+p[2]*cs];
  for(let a=0;a<3;a++)for(const s of [-1,1]){const n=V();n[a]=s;const b=(a+1)%3,d=(a+2)%3,q=[];for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=V();p[a]=s*h[a];p[b]=i*h[b];p[d]=j*h[d];
   const wp=R(p),wn=[n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs],L=h[b]>h[d]?[j,i]:[i,j];q.push(this.at(wp,wn,.5+L[0]*.5*uv,.5+L[1]*.5*uv,tile,tint,surf));}
   s>0?(this.tri(q[0],q[1],q[2]),this.tri(q[0],q[2],q[3])):(this.tri(q[0],q[2],q[1]),this.tri(q[0],q[3],q[2]));}
 }
 /* One stalk of hay, three thin sides. */
 stalk(a,b,r,tint,sag=0,surf=SURF.hay){const m=add(mul(add(a,b),.5),V(0,-sag,0));this.tube([a,m,b],r,3,'hay',{tint,surf,cap:false,along:.2,around:.05});}
 geometry(T){const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);f('surf',this.s,4);g.setIndex(this.i);g.computeBoundingSphere();g.computeBoundingBox();return g;}
}

/* Tubes and cards are wound inside out. A wreath on a post does not mind, its own flame lights it in the
   shader; but one that takes the real lights would shine on the side turned away from the lantern.
   This turns every triangle round that looks against its own normals. */
export function outward(pile){
 const {p,n,i}=pile;let turned=0;for(let t=0;t<i.length;t+=3){const a=i[t]*3,b=i[t+1]*3,c=i[t+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  if((uy*vz-uz*vy)*(n[a]+n[b]+n[c])+(uz*vx-ux*vz)*(n[a+1]+n[b+1]+n[c+1])+(ux*vy-uy*vx)*(n[a+2]+n[b+2]+n[c+2])<0){const k=i[t+1];i[t+1]=i[t+2];i[t+2]=k;turned++;}}
 return turned;
}
/* ---- the post: a stripped trunk with bark left on, an iron arm, snow on its head ---- */
export function buildPost(pile,{fine=true,seed=1}={}){
 const r=randomOf(seed*977),lean=(r()-.5)*.03,sway=q=>[Math.sin(q*2.1+seed)*.018+lean*q*2.4,0,Math.cos(q*1.7+seed*2)*.014],H=2.52;
 const rows=fine?14:3,pts=[];for(let i=0;i<=rows;i++){const q=i/rows,s=sway(q);pts.push([s[0],-.45+q*(H+.45),s[2]]);}
 const top=pts[pts.length-1];
 pile.tube(pts,q=>.079-.013*q+(fine?.022*Math.exp(-q*14):.01*(1-q)),fine?16:6,'bark',{surf:SURF.bark,along:1,around:.5,shape:fine?(q,w)=>.94+.11*lump(Math.cos(w*TAU)*2.2,q*9+seed*5,Math.sin(w*TAU)*2.2):null,tint:q=>{const k=.72+.28*Math.min(1,q*3);return [k,k,k];}});
 const h=HOOK[1],arm=[];const n=fine?16:4;for(let i=0;i<=n;i++){const q=i/n;arm.push([.03+q*(HOOK[0]-.03),h+.075*Math.sin(q*Math.PI*.72)+.012,0]);}
 if(fine){for(let i=1;i<=10;i++){const a=i/10*Math.PI*1.35;arm.push([HOOK[0]+Math.sin(a)*.026,h+.053-.026*(1-Math.cos(a))-.03*Math.min(1,i/4),0]);}}
 pile.tube(arm,fine?.0095:.012,fine?8:4,'iron',{surf:SURF.iron,tint:[.62,.6,.58]});
 if(fine){
  const brace=[];for(let i=0;i<=12;i++){const q=i/12;brace.push([.055+.30*Math.sin(q*Math.PI/2),h-.32+.375*q*q*.98+.02*q,0]);}
  pile.tube(brace,.0075,7,'iron',{surf:SURF.iron,tint:[.58,.56,.55]});
  const curl=[];for(let i=0;i<=16;i++){const a=i/16*TAU*1.15,R=.052*(1-i/24);curl.push([.205+Math.cos(a)*R,h-.075+Math.sin(a)*R,0]);}
  pile.tube(curl,.0055,6,'iron',{surf:SURF.iron,tint:[.58,.56,.55]});
  pile.box([.077,h-.13,0],[.007,.24,.026],'iron',{surf:SURF.iron,tint:[.6,.58,.56]});
  for(const y of [h+.07,h-.13,h-.33])pile.ball([.088,y,0],.0105,7,5,'iron',[.7,.68,.66],SURF.iron,.8);
  // a rope wound round the trunk, with a tuft of straw to be seen from afar
  const rope=[];for(let i=0;i<=66;i++){const a=i/22*TAU;rope.push([Math.cos(a)*.083+sway(.6)[0],1.13+i/22*.021,Math.sin(a)*.083+sway(.6)[2]]);}pile.tube(rope,.0105,6,'rope',{surf:SURF.rope,along:9,tint:[.8,.78,.74]});
  for(let i=0;i<46;i++){const a=r()*TAU,y=1.16+(r()-.5)*.03,l=.13+r()*.11,o=.088+r()*.012,p=[Math.cos(a)*o,y+l*.6,Math.sin(a)*o],q=[Math.cos(a+(r()-.5)*.5)*(o+.02+r()*.035),y-l*.8,Math.sin(a+(r()-.5)*.5)*(o+.02+r()*.035)],k=.7+r()*.4;pile.stalk(p,q,.0017+r()*.0012,[k,k*.97,k*.9],0);}
 }
 // snow: a cap on the head, a line along the arm, a heap at the foot
 pile.snow([top[0],H-.02,top[2]],.098,.085,.094,{seed:seed+1,seg:fine?18:7,rings:fine?9:3,rough:.16});
 if(fine)for(let i=0;i<7;i++){const q=.14+i/7*.76;pile.snow([.03+q*(HOOK[0]-.03),h+.075*Math.sin(q*Math.PI*.72)+.02,0],.046,.018+.01*r(),.015,{seed:seed+i*3,seg:9,rings:4,rough:.3});}
 pile.snow([.02,.01,.01],.27,.13,.25,{seed:seed+5,seg:fine?20:7,rings:fine?7:3,rough:.34,low:-.5});
 return pile;
}

/* ---- the lantern: old tin, four panes, a candle ---- */
const LT={top:-.205,roof:-.262,body:-.285,floor:-.452,w:.062};
export function buildLantern(pile,{fine=true,snow=true}={}){
 const {top,roof,body,floor,w}=LT,tin=SURF.tin,tc=[.52,.47,.40];
 if(!fine){pile.box([0,(body+floor)/2,0],[w*.9,(body-floor)/2,w*.9],'plain',{surf:[1,0,3.1,0],tint:[1,.60,.24]});
  pile.grid(1,4,(q,c)=>{const a=c*TAU+Math.PI/4,R=.02+(1-q)*0+q*.105;pile.at([Math.cos(a)*R,roof+.035-q*.055,Math.sin(a)*R],unit([Math.cos(a),1.2,Math.sin(a)]),c,q,'iron',tc,tin);},true);
  pile.box([0,floor-.012,0],[w*1.12,.012,w*1.12],'iron',{surf:tin,tint:tc});return pile;}
 pile.box([0,floor-.008,0],[w*1.2,.008,w*1.2],'iron',{surf:tin,tint:tc});pile.box([0,floor+.006,0],[w*1.06,.007,w*1.06],'iron',{surf:tin,tint:tc});
 for(const x of [-1,1])for(const z of [-1,1])pile.ball([x*w*1.02,floor-.02,z*w*1.02],.009,7,5,'iron',tc,tin);
 for(const x of [-1,1])for(const z of [-1,1])pile.tube([[x*w,floor,z*w],[x*w,body+.004,z*w]],.0048,6,'iron',{surf:tin,tint:tc,cap:false});
 for(const y of [floor+.014,body])for(const [a,b] of [[[-w,-w],[w,-w]],[[w,-w],[w,w]],[[w,w],[-w,w]],[[-w,w],[-w,-w]]])pile.tube([[a[0],y,a[1]],[b[0],y,b[1]]],.0044,5,'iron',{surf:tin,tint:tc,cap:false});
 for(const s of [-1,1]){const y=(floor+body)/2;for(const f of [-.33,.33]){pile.tube([[-w,y+f*.12,s*w*1.03],[w,y+f*.12,s*w*1.03]],.0016,4,'iron',{surf:tin,tint:tc,cap:false});pile.tube([[s*w*1.03,y+f*.12,-w],[s*w*1.03,y+f*.12,w]],.0016,4,'iron',{surf:tin,tint:tc,cap:false});}}
 // roof: four sloping faces, curved like a small bell, then the chimney and its cap
 pile.grid(6,4,(q,c)=>{const a=c*TAU+Math.PI/4,R=.026+Math.pow(q,1.55)*.084,y=roof+.030-q*.056+.010*Math.sin(q*Math.PI);pile.at([Math.cos(a)*R,y,Math.sin(a)*R],unit([Math.cos(a)*.8,1,Math.sin(a)*.8]),c,1-q,'iron',tc,tin);},true);
 pile.tube([[0,roof+.028,0],[0,roof+.052,0]],.021,12,'iron',{surf:tin,tint:mul(tc,.7)});
 pile.grid(3,12,(q,c)=>{const a=c*TAU,R=q*.034;pile.at([Math.cos(a)*R,roof+.066-q*q*.017,Math.sin(a)*R],unit([Math.cos(a)*q,1,Math.sin(a)*q]),c,q,'iron',tc,tin);},true);
 const ring=[];for(let i=0;i<20;i++){const a=i/20*TAU;ring.push([Math.cos(a)*.021,top+.004+Math.sin(a)*.021,0]);}pile.tube(ring,.0032,6,'iron',{surf:SURF.brass,tint:[.86,.62,.30],closed:true});
 if(snow){pile.snow([.004,roof+.066,0],.030,.017,.030,{seed:4,seg:12,rings:5,rough:.2});
   // and a coat on the four slopes, close to the metal, with an uneven lower edge
   pile.grid(5,24,(q,c)=>{const a=c*TAU,x=Math.cos(a),z=Math.sin(a),end=.68+.15*Math.sin(a*2+.7)+.07*Math.sin(a*5+2),k=.08+q*(end-.08),R=(.026+Math.pow(k,1.55)*.084)*.7071/Math.max(Math.abs(x),Math.abs(z)),y=roof+.030-k*.056+.010*Math.sin(k*Math.PI)+.0125*Math.pow(1-q*q*q,.6)-.0015;
    pile.at([x*R,y,z*R],unit([x*(.45+q*.9),1,z*(.45+q*.9)]),.5+x*R*5,.5+z*R*5,'snow',[1,1,1],SURF.snow);},true);}
 // wax and flame
 pile.tube([[0,floor+.012,0],[0,floor+.05,0],[0,floor+.078,0]],q=>.0175-.002*q,12,'plain',{surf:SURF.candle,tint:[1,.80,.52],shape:(q,k)=>.93+.12*lump(k*9,q*3,2)});
 const fl=[];for(let i=0;i<=7;i++)fl.push([0,floor+.081+i/7*.034,0]);pile.tube(fl,q=>.0068*Math.sin(Math.min(1,q*1.05+.10)*Math.PI)**.8*(1-.42*q)+.0002,8,'plain',{surf:SURF.flame,tint:[1,.62,.22],cap:false});
 return pile;
}
export function buildPanes(pile){const {body,floor,w}=LT;for(let i=0;i<4;i++){const a=i*Math.PI/2,n=[Math.cos(a),0,Math.sin(a)],t=[-n[2],0,n[0]];pile.grid(1,1,(q,c)=>{pile.at([n[0]*w*.985+t[0]*(c-.5)*2*w,floor+.01+q*(body-floor-.01),n[2]*w*.985+t[2]*(c-.5)*2*w],n,c,q,'pane',[1,1,1],[.12,0,1,0]);});}return pile;}

/* ---- the wreath: hay wound round a hoop, fir laid over it, ribbon, berries, cones, snow ---- */
export function buildWreath(pile,{fine=true,seed=3,centre=[0,-.40,0],R=.292,tube=.062,snow=true,hang=true,fir=1,bow=true,mid=false}={}){
 const r=randomOf(seed*7919),C=centre,on=(a,b,k=1)=>{const c=Math.cos(a),s=Math.sin(a),o=R+Math.cos(b)*tube*k;return [C[0]+c*o,C[1]+s*o,C[2]+Math.sin(b)*tube*k];},out=(a,b)=>[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)],along=a=>[-Math.sin(a),Math.cos(a),0];
 const N=fine?mid?26:56:14,hoop=[];for(let i=0;i<N;i++){const a=i/N*TAU;hoop.push([C[0]+Math.cos(a)*R,C[1]+Math.sin(a)*R,C[2]]);}
 pile.tube(hoop,tube*(fine?.90:1.36),fine?mid?8:12:6,'hay',{surf:fine?SURF.hay:[.9,0,0,.10],closed:true,along:fine?8:4,around:1,shape:fine?(q,w)=>.90+.22*lump(Math.cos(q*TAU)*6,Math.sin(q*TAU)*6,w*5):(q,w)=>.86+.3*hash(Math.floor(q*14+.5)%14,Math.floor(w*5+.5)%5,3),tint:fine?[.92,.88,.80]:(q,w)=>{const g=hash(Math.floor(q*14+.5)%14,3,Math.floor(w*6+.5)%6);return g<.30?[.95,.86,.66]:[.20+g*.16,.34+g*.18,.21+g*.12];}});
 if(!fine){if(bow)pile.box([C[0],C[1]-R,C[2]+.0],[.07,.05,tube*1.3],'ribbon',{surf:SURF.ribbon});if(snow)for(const a of [1.0,1.57,2.14])pile.snow([C[0]+Math.cos(a)*R,C[1]+Math.sin(a)*R+tube*.7,C[2]],.085,.038,.05,{seed:a*3,seg:6,rings:2});return pile;}
 // loose stalks, wound with the ring and standing off it
 for(let i=0;i<430;i++){const a=r()*TAU,b=r()*TAU,l=.12+r()*.22,da=l/R,db=(r()-.5)*1.7,lift=.94+r()*.20,A=on(a,b,lift),B=on(a+da,b+db,lift+(r()<.3?r()*.62:r()*.12)),k=.72+r()*.5,w=.0014+r()*.0014;if(!mid||i%5===0)pile.stalk(A,B,mid?w*1.5:w,[k,k*.96,k*.86],-.006*Math.sin(a));}
 // twine
 if(!mid)for(let t=0;t<9;t++){const a0=t/9*TAU+.2,ring=[];for(let i=0;i<14;i++){const b=i/14*TAU;ring.push(on(a0+.05*Math.sin(b),b,1.01));}pile.tube(ring,.0034,5,'rope',{surf:SURF.rope,closed:true,along:4,tint:[.8,.72,.6]});}
 // fir: three rows all the way round, all lying the same way, both faces covered
 const rows=[[.15,1.18,.155],[1.05,1.12,.150],[-.85,1.12,.150],[2.25,1.02,.125],[-2.05,1.02,.125]];
 for(const [b,k,size] of rows){const n=Math.round((b===.15?25:21)*fir);for(let i=0;i<n;i++){const a=i/n*TAU+r()*.16+b,bb=b+(r()-.5)*.5;
  if(b!==.15&&Math.abs(b)<1.2&&r()<.16)continue;   // hay shows through here and there
  const root=on(a,bb,k-.18),f=out(a,bb),g=unit(add(add(along(a),mul(f,.24+r()*.34)),[(r()-.5)*.34,(r()-.5)*.34,(r()-.5)*.34])),s=size*(.82+r()*.42),c=.74+r()*.42;
  pile.card(root,g,f,s*.86,s*1.12,'fir',{bend:-.16+r()*.30,cup:.18+r()*.14,rows:mid?1:3,cols:mid?1:2,flip:r()<.5,tint:[c*(.94+r()*.1),c,c*(.9+r()*.08)],surf:[.80,0,0,.16+.60*Math.max(0,f[1])*Math.min(1,r()*1.5+.2)]});}}
 // rowan berries in three bunches
 for(const [a,s] of [[2.55,1],[.62,1],[4.05,-1],[5.25,1],[1.7,-1]]){for(let i=0;i<13;i++){const p=on(a+(r()-.5)*.20,s*(.95+(r()-.5)*.9),1.40+r()*.16),q=.0088+r()*.0024,k=.8+r()*.3;pile.ball(p,q,mid?5:8,mid?3:6,'plain',[.62*k,.055*k,.035*k],SURF.berry);}}
 // cones
 for(const [a,s] of [[2.2,1],[.95,1],[.70,-1],[2.42,-1],[4.55,1]]){const c=on(a,s*1.12,1.34),f=out(a,s*1.12),g=unit(add(mul(f,.8),mul(along(a),.75)));const side=unit(cross(g,[.2,.3,.9])),up=cross(side,g);
  for(let i=0;i<46;i++){const q=i/46,w=i*2.39996,R2=.0215*Math.sin(Math.min(1,q*.92+.12)*Math.PI)**.75,d=add(mul(side,Math.cos(w)),mul(up,Math.sin(w))),root=add(c,add(mul(g,q*.056-.02),mul(d,R2*.45))),k=.55+q*.35+r()*.15;if(mid&&i%3)continue;
   pile.card(root,add(mul(d,.85),mul(g,.42)),add(mul(g,1),mul(d,-.25)),.0145,.0165,'plain',{rows:1,cols:1,bend:.25,tint:[.36*k,.235*k,.145*k],surf:[.8,0,0,.5*Math.max(0,d[1])]});}}
 if(bow)buildBow(pile,[C[0],C[1]-R-.01,C[2]],tube*1.45,r);
 // snow, lying where it falls: on the upper side of the ring only
 if(snow)for(let i=0;i<24;i++){const a=Math.PI/2+(i/23-.5)*2.25+(r()-.5)*.08,h=Math.max(.2,Math.sin(a)),z=(r()-.5)*tube*1.1;pile.snow([C[0]+Math.cos(a)*(R+tube*.86),C[1]+Math.sin(a)*(R+tube*.86)-.006,C[2]+z],.026+r()*.024,.013+.014*h*r(),.022+r()*.016,{seed:i+seed,seg:mid?6:9,rings:mid?2:4,rough:.45});}
 if(hang){pile.tube([[0,.012,0],[0,-.045,.004],[0,C[1]+R+tube,0]],.0042,6,'rope',{surf:SURF.rope,along:3,tint:[.8,.72,.6]});
  // the short chain the lantern hangs on
  for(let i=0;i<3;i++){const y=C[1]+R-tube*.7-.012-i*.017,ring=[];for(let j=0;j<10;j++){const a=j/10*TAU;ring.push(i%2?[Math.cos(a)*.006,y+Math.sin(a)*.0105,0]:[0,y+Math.sin(a)*.0105,Math.cos(a)*.006]);}pile.tube(ring,.0019,5,'iron',{surf:SURF.iron,closed:true,tint:[.6,.58,.56]});}}
 return pile;
}
/* A ribbon tied in a bow on both faces: loops with a fold in them, two notched tails. */
export function buildBow(pile,at,z0,r,scale=1,sides=[1,-1]){
 for(const s of sides){const band=(path,w,tint=[1,1,1])=>{const n=path.length-1;pile.grid(n,3,(q,c,i)=>{const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(n,i+1)],t=unit(sub(b,a)),fold=(c-.5)*2,wv=[0,1,0],side=unit(cross(t,[0,0,s]).some(v=>Math.abs(v)>1e-3)?cross(t,[0,0,s]):wv),nn=unit(cross(side,t)),e=p[3]||1;
   pile.at(add(p.slice(0,3),add(mul(side,(c-.5)*w*e),mul(nn,.006*Math.cos(fold*3)*e))),add(mul(nn,1),mul(side,fold*.4)),((i%8)/8<.5?(i%8)/4:2-(i%8)/4),c,'ribbon',tint,SURF.ribbon);});};
  const z=at[2]+s*z0;
  for(const d of [1,-1]){const loop=[];for(let i=0;i<=16;i++){const q=i/16,a=q*TAU,l=Math.sin(q*Math.PI);loop.push([at[0]+d*(.012+.088*l*scale),at[1]+.012+Math.sin(a)*.030*scale+.030*l*scale,z+s*(.012+.032*Math.sin(q*Math.PI)*(q<.5?1:.45)),.55+.55*l]);}band(loop,.050*scale,[1,1,1]);
   const tail=[];for(let i=0;i<=10;i++){const q=i/10;tail.push([at[0]+d*(.008+q*.060*scale),at[1]-.004-q*.185*scale,z+s*(.016+.016*Math.sin(q*7+d)*(1-q*.3)),.6+.5*q]);}band(tail,.044*scale,[.92,.92,.92]);}
  pile.snow([at[0],at[1]+.010,z+s*.018],.020,.022,.016,{seed:3,seg:10,rings:6,low:-.95,tile:'ribbon',surf:SURF.ribbon,tint:[.95,.95,.95]});}
}

/* ---- loose hay in a heap, for the herd ---- */
export function buildHayHeap(pile,{seed=1,rx=1.15,ry=.56,rz=.98,stalks=1150,cards=250,far=false}={}){
 const r=randomOf(seed*331),top=(x,z)=>{const q=Math.hypot(x/rx,z/rz);return q>=1?0:ry*Math.pow(1-q*q,.72)*(.80+.40*lump(x*2.2+seed,3,z*2.2));};
 // the heart of the heap lies in its own shade, so a gap between the stalks looks deep
 pile.grid(far?5:9,far?14:22,(q,w)=>{const a=w*TAU,R=q*.99,x=Math.cos(a)*rx*R,z=Math.sin(a)*rz*R,h=top(x,z)*.93-.03,e=.05,nx=top(x-e,z)-top(x+e,z),nz=top(x,z-e)-top(x,z+e),ping=t=>{const m=((t%2)+2)%2;return m>1?2-m:m;};pile.at([x,h,z],unit([nx,2*e,nz]),ping(x*1.6+3),ping(z*1.6+3),'hay',far?[1.95,1.74,1.12]:[1.12,.95,.58],[.97,0,0,.02]);},true);
 for(let i=0;i<cards;i++){const a=r()*TAU,R=Math.sqrt(r())*1.03,x=Math.cos(a)*rx*R,z=Math.sin(a)*rz*R,h=top(x,z),d=r()*TAU,s=.36+r()*.30,k=.80+r()*.42,g=r(),steep=(r()-.45)*.45;
  if(far&&i%3)continue;pile.card([x-Math.cos(d)*s*.5,h+.004+r()*.035,z-Math.sin(d)*s*.5],[Math.cos(d),steep,Math.sin(d)],[Math.cos(a)*R*.7,1,Math.sin(a)*R*.7],s*1.15,s,'wisp',{bend:-.12+r()*.22,cup:.12,rows:far?1:2,cols:far?1:2,tint:[k*(2.30-g*.30),k*(2.06+g*.02),k*(1.30-g*.12)],surf:[.94,0,0,.03]});}
 for(let i=0;i<stalks;i++){const a=r()*TAU,R=Math.sqrt(r())*1.12,x=Math.cos(a)*rx*R,z=Math.sin(a)*rz*R,h=top(x,z),d=r()*TAU,l=.13+r()*.28,e=(r()-.25)*.55,k=1.5+r()*.95,w=.0020+r()*.0016,A=[x,h+.008,z],B=[x+Math.cos(d)*l*Math.cos(e),Math.max(.008,h+Math.sin(e)*l),z+Math.sin(d)*l*Math.cos(e)];if(far&&i%8)continue;pile.stalk(A,B,far?w*1.8:w,[k,k*.95,k*.72],.012);}
 // fresh snow has settled on it: one thin cover that follows the heap, lies thickest on top
 // and frays out between the stalks
 const lie=(x,z)=>{const q=Math.hypot(x/rx,z/rz),n=lump(x*3.1+seed*2,7,z*3.1)*.62+lump(x*8.3,seed+3,z*8.3)*.38;return -.045+.105*Math.max(0,Math.min(1,(n+(far?.20:.36)-q*.92)*1.9));},skin=(x,z)=>top(x,z)+lie(x,z);
 pile.grid(far?6:20,far?12:44,(q,w)=>{const a=w*TAU,R=q*.86,x=Math.cos(a)*rx*R,z=Math.sin(a)*rz*R,e=.03;return pile.at([x,skin(x,z),z],unit([skin(x-e,z)-skin(x+e,z),2*e,skin(x,z-e)-skin(x,z+e)]),x*.40+.5,z*.46+.5,'snow',[1,1,1],SURF.snow);},true);
 return pile;
}

/* ---- a small freight sledge, its runners bent up at the front ---- */
export function buildSledge(pile){
 const L=1.05,W=.46,b=SURF.bark,wood=[.92,.86,.80];
 for(const s of [-1,1]){const run=[];for(let i=0;i<=26;i++){const q=i/26,x=-L-.12+q*(2*L+.42),f=Math.max(0,(q-.76)/.24);run.push([x-f*f*.10,.035+f*f*.40,s*W]);}
  pile.tube(run,.030,6,'board',{surf:b,tint:wood,along:2,around:.5,shape:(q,w)=>.92+.3*Math.abs(Math.cos(w*TAU*2+.78))});
  pile.tube(run.map(p=>[p[0],p[1]-.030,p[2]]),.0085,5,'iron',{surf:SURF.iron,tint:[.6,.58,.56]});
  for(const x of [-.82,-.25,.32,.80])pile.tube([[x,.05,s*W],[x,.345,s*(W-.03)]],.026,8,'board',{surf:b,tint:wood});
  pile.tube([[-L-.06,.36,s*(W-.03)],[L+.02,.36,s*(W-.03)]],.028,8,'board',{surf:b,tint:wood,along:2});
  for(const x of [-.98,-.35,.30,.95])pile.tube([[x,.36,s*(W+.02)],[x+.01,.84,s*(W+.11)]],.017,7,'board',{surf:b,tint:wood});
  for(const y of [.56,.76])pile.box([0,y,s*(W+.055+(y-.56)*.2)],[1.02,.052,.011],'board',{surf:b,tint:wood});}
 for(let i=0;i<8;i++)pile.box([-.94+i*.27,.40,0],[.118,.014,W+.02],'board',{surf:b,tint:mul(wood,.9+.14*hash(i,2,3))});
 for(const x of [-.82,.80])pile.tube([[x,.30,-W],[x,.30,W]],.024,7,'board',{surf:b,tint:wood});
 pile.tube([[1.18,.33,-W],[1.20,.36,0],[1.18,.33,W]],.022,7,'board',{surf:b,tint:wood});
 for(const s of [-1,1]){const rope=[];for(let i=0;i<=14;i++){const q=i/14;rope.push([1.20+q*.95,.36-.33*Math.sin(Math.min(1,q*1.25)*Math.PI/2)+.02,s*.40*(1-q)]);}pile.tube(rope,.0125,6,'rope',{surf:SURF.rope,along:9});}
 for(const x of [-.98,-.35,.30,.95])for(const s of [-1,1])pile.snow([x+.01,.845,s*(W+.11)],.026,.022,.026,{seed:x*3+s,seg:8,rings:4});
 for(let i=0;i<9;i++)for(const s of [-1,1])pile.snow([-.95+i*.235,.815,s*(W+.10)],.13,.014,.017,{seed:i*3+s,seg:8,rings:3,rough:.4});
 return pile;
}

/* Several pictures of one thing in one geometry: the fine one, the ones for further away, and
   last a simple body that only throws the shadow. Which part is drawn is chosen just before
   drawing, so it stays one draw and a shadow of twenty thousand stalks costs a few triangles. */
export function layered(T,piles){
 const all=new Pile(),parts=[];for(const q of piles){const first=all.count,start=all.i.length;for(const k of ['p','n','u','c','s'])for(let i=0;i<q[k].length;i++)all[k].push(q[k][i]);for(let i=0;i<q.i.length;i++)all.i.push(q.i[i]+first);parts.push([start,q.i.length]);}
 const g=all.geometry(T);g.userData.parts=parts;g.setDrawRange(...parts[0]);return g;
}
export function layers(mesh,{far=[]}={}){
 const g=mesh.geometry,parts=g.userData.parts,shade=parts[parts.length-1];
 mesh.onBeforeRender=(r,s,cam)=>{let k=0;if(far.length){const e=mesh.matrixWorld.elements,c=cam.matrixWorld.elements,d=Math.hypot(e[12]-c[12],e[13]-c[13],e[14]-c[14]);while(k<far.length&&d>far[k])k++;}g.setDrawRange(...parts[k]);};
 mesh.onBeforeShadow=()=>g.setDrawRange(...shade);mesh.onAfterShadow=()=>g.setDrawRange(...parts[0]);return mesh;
}
/* The simple bodies. */
export function shadeFir(p,height){p.grid(6,9,(q,w)=>{const a=w*TAU,R=q===0?0:(height*.30*Math.pow(q,.85)+.05)*(Math.round(q*6)%2?.72:1);p.at([Math.cos(a)*R,height*(1-q)+.25*q,Math.sin(a)*R],[Math.cos(a),.4,Math.sin(a)],.5,.5,'plain');});return p;}
export function shadeHay(p){p.grid(3,12,(q,w)=>{const a=w*TAU;p.at([Math.cos(a)*1.12*q,.54*Math.pow(1-q*q,.7),Math.sin(a)*.95*q],[0,1,0],.5,.5,'plain');},true);return p;}

/* ================= materials ================= */
let shared=null;
export function loadArt(T){
 if(shared)return shared;
 const at=f=>new URL('./'+f,import.meta.url).href+'?v=wreath-road-3',get=(f,srgb)=>new T.TextureLoader().loadAsync(at(f)).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;});
 return shared=Promise.all([get('feast-colour.webp',true),get('feast-relief.webp',false)]).then(([colour,relief])=>({colour,relief}));
}

const LIGHT_GLSL=`
uniform float uTime; varying vec4 vSurf; varying vec3 vLocal; varying vec3 vLocalN; varying vec2 vLit;`;
/* Everything that hangs swings a little in the wind, and settles after it was hung.
   lit = x: how bright the lantern burns, y: its own rhythm, z: seconds since it was hung. */
const SWING=`
 float wrSway=.028*sin(uTime*1.25+lit.y*6.28)+.016*sin(uTime*2.3+lit.y*17.)+.62*exp(-lit.z*1.35)*cos(lit.z*5.2);
 float wrC=cos(wrSway),wrS=sin(wrSway);
 #define WR_TURN(v) v.yz=vec2(v.y*wrC-v.z*wrS,v.y*wrS+v.z*wrC)
`;
export function createFeastMaterials(T,{colour,relief}){
 const uTime={value:0},uWarm={value:new T.Color(1,.52,.18)},uDark={value:1};
 // The flame in the middle lights its own wreath in the shader below. A real light so close would
 // burn the picture out, so the wreath leaves the real ones alone (lamps: it takes them).
 const unlit=T.ShaderChunk.lights_fragment_begin.replaceAll('NUM_POINT_LIGHTS > 0','NUM_POINT_LIGHTS > 999');
 function make({swing,instanced,self=1,lamps=false}){
  const m=new T.MeshStandardMaterial({map:colour,normalMap:relief,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:1,metalness:0});m.normalScale.set(.9,.9);
  m.name='Wreath Road '+(swing?'hanging':'standing');m.shadowSide=T.DoubleSide;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uTime,uWarm,uDark});
   sh.vertexShader='attribute vec4 surf;\n'+(instanced?'attribute vec4 lit;\n':'uniform vec4 lit;\n')+LIGHT_GLSL+'\n'+sh.vertexShader
    .replace('#include <beginnormal_vertex>',SWING_IF(swing)+'\n#include <beginnormal_vertex>\n vLocalN=objectNormal;'+(swing?'\n WR_TURN(objectNormal);':''))
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vSurf=surf; vLit=lit.xy; vLocal=position;'+(swing?'\n WR_TURN(transformed);':''));
   if(!instanced)sh.uniforms.lit=m.userData.lit;
   sh.fragmentShader='uniform vec3 uWarm; uniform float uDark;\n'+LIGHT_GLSL+'\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
 float wrLum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
 diffuseColor.rgb=mix(diffuseColor.rgb*.9,vec3(.62,.67,.74),clamp(vSurf.w*(.25+2.6*wrLum),0.,.84));   // not brighter: the last low sun would burn a white wreath out`)
    .replace('#include <lights_fragment_begin>',lamps?'#include <lights_fragment_begin>':unlit)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {
  float fl=vLit.x*(.90+.07*sin(uTime*9.+vLit.y*40.)+.05*sin(uTime*23.+vLit.y*90.));
  vec3 toFlame=vec3(${FLAME.map((v,i)=>(self==='post'?v+HOOK[i]:v).toFixed(4)).join(',')})-vLocal; float d2=dot(toFlame,toFlame);
  vec3 ln=normalize(vLocalN)*(gl_FrontFacing?1.:-1.); float facing=dot(ln,toFlame/sqrt(d2+1e-5));
  float lamp=(.22+.78*max(facing,0.)+.30*max(-facing,0.))/(1.+d2*26.);
  // glowing parts burn, everything else is lit by the flame in the middle
  totalEmissiveRadiance+=diffuseColor.rgb*uWarm*(1.-vSurf.y*.35)*lamp*fl*1.75*step(vSurf.z,.01)*uDark;
  totalEmissiveRadiance+=diffuseColor.rgb*vSurf.z*fl;
 }`);};
  m.customProgramCacheKey=()=>'wreath-road-3-'+(swing?'s':'')+(instanced?'i':'')+(lamps?'l':'')+self;return m;
 }
 const SWING_IF=s=>s?SWING:'';
 const standing=make({swing:false,instanced:true,self:'post'}),hanging=make({swing:true,instanced:true});
 const plain=make({swing:false,instanced:false});plain.userData.lit={value:new T.Vector4(0,0,99,0)};
 const glass=new T.MeshStandardMaterial({map:colour,transparent:true,depthWrite:false,roughness:.10,metalness:0,side:T.DoubleSide,envMapIntensity:1.2});glass.name='Wreath Road glass';
 glass.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uTime,uWarm});sh.vertexShader='attribute vec4 lit;\nuniform float uTime; varying vec2 vLit; varying vec2 vPane;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>',SWING+'\n#include <beginnormal_vertex>\n WR_TURN(objectNormal);').replace('#include <begin_vertex>',`#include <begin_vertex>\n vLit=lit.xy; vPane=vec2((uv.x-.75)*4.,(uv.y-.5)*2.); WR_TURN(transformed);`);
  sh.fragmentShader='uniform float uTime; uniform vec3 uWarm; varying vec2 vLit; varying vec2 vPane;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  float fl=vLit.x*(.90+.07*sin(uTime*9.+vLit.y*40.)+.05*sin(uTime*23.+vLit.y*90.));
  vec2 q=(vPane-vec2(.5,.52))*vec2(1.15,1.); float g=exp(-dot(q,q)*5.5);
  totalEmissiveRadiance+=mix(vec3(1.,.36,.08),vec3(1.,.72,.36),g)*(.55+3.0*g)*fl;
  // from close by one looks through the pane at the candle
  float wrBy=1.-smoothstep(1.2,5.5,length(vViewPosition));totalEmissiveRadiance*=1.-.62*wrBy;
  diffuseColor.a=clamp(diffuseColor.a+.16+.52*g*vLit.x*(1.-.72*wrBy),0.,.96);`);};
 glass.customProgramCacheKey=()=>'wreath-road-glass-2';
 return {uTime,uWarm,uDark,standing,hanging,plain,glass,make,dispose(){for(const m of [standing,hanging,plain,glass])m.dispose();}};
}

/* ---- a feast fir for a village square: real branches, straw stars, little lanterns.
   Returns where its lights are, so the shared shine can sit on them. ---- */
export function buildFir(pile,{seed=1,height=4.2,tiers=23,far=false}={}){
 const r=randomOf(seed*613),lamps=[],R0=height*.30;
 const trunk=[];for(let i=0;i<=8;i++){const q=i/8;trunk.push([Math.sin(q*3+seed)*.02,-.3+q*(height+.12),Math.cos(q*2.3)*.02]);}pile.tube(trunk,q=>.075*(1-q)+.010,9,'bark',{surf:SURF.bark,along:2,tint:[.7,.68,.66]});
 for(let t=0;t<tiers;t++){const q=t/(tiers-1),y=.42+q*(height-.50),reach=R0*Math.pow(1-q,.80)+.13,n=Math.max(6,Math.round(11-4*q)),droop=.36-.72*q;
  for(let i=0;i<n;i++){const a=i/n*TAU+t*2.4+r()*.35,L=reach*(.84+r()*.3),d=[Math.cos(a),0,Math.sin(a)],side=[-d[2],0,d[0]],k=.62+r()*.34,frost=.22+.45*r();
   // a branch: one long spray, two or three shorter ones growing out of it, and a drooping skirt
   const tip=j=>[d[0]*L*j,y-droop*L*j*j*.8+.05*j,d[2]*L*j];
   pile.card([d[0]*.03,y+.03,d[2]*.03],[d[0],-droop*.55+.08,d[2]],[0,1,0],L*.62,L*1.04,'fir',{bend:-.18*droop,cup:.16,rows:far?1:4,cols:far?1:2,flip:r()<.5,tint:[k*.94,k,k*.90],surf:[.82,0,0,frost]});
   for(const s of [-1,1]){const b=tip(.34+r()*.16);pile.card(b,add(mul(d,.72),add(mul(side,s*.72),[0,-droop*.6,0])),[0,1,0],L*.40,L*.56,'fir',{bend:-.12,cup:.14,rows:far?1:3,cols:far?1:2,flip:r()<.5,tint:[k*.90,k*.96,k*.86],surf:[.82,0,0,frost]});}
   if(r()<.8){const b=tip(.52);pile.card(b,[d[0]*.55,-.75,d[2]*.55],d,L*.36,L*.40,'fir',{bend:.14,cup:.2,rows:far?1:2,cols:far?1:2,tint:[k*.66,k*.72,k*.62],surf:[.84,0,0,.12]});}
   if(r()<.62){const b=tip(.70);pile.snow([b[0],b[1]+.022,b[2]],L*.15,.022+.012*r(),L*.12,{seed:t*13+i,seg:far?5:8,rings:far?1:3,rough:.4});}
   if((i+t*2)%4===0&&q<.96){const b=tip(.93);lamps.push([b[0],b[1]-.03,b[2]]);pile.ball([b[0],b[1]-.035,b[2]],.017,far?4:8,far?2:6,'plain',[1,.60,.22],[1,0,5.5,0],1.35);}
   else if(r()<.30&&q<.9){const b=tip(.86),c=[b[0],b[1]-.10,b[2]];for(let p=0;p<(far?0:8);p++){const w=p/8*TAU;pile.stalk(c,add(c,add(mul(side,Math.cos(w)*.055),[0,Math.sin(w)*.055,0])),.0028,[1.12,1.0,.78],0);}pile.tube([[b[0],b[1],b[2]],c],.0012,3,'rope',{surf:SURF.rope,cap:false});}
   else if(r()<.22&&q<.85){const b=tip(.80);pile.ball([b[0],b[1]-.055,b[2]],.030,far?5:12,far?3:9,'plain',[.60,.05,.035],SURF.berry);}
  }}
 // a straw star on top
 const c=[0,height+.02,0];for(let p=0;p<16;p++){const w=p/16*TAU,l=p%2?.11:.19;for(let j=0;j<3;j++)pile.stalk(add(c,[0,0,(j-1)*.007]),add(c,[Math.cos(w)*l,Math.sin(w)*l+.12,(j-1)*.012]),.0042,[1.2,1.05,.80],0);}lamps.push([0,height+.14,0]);
 pile.snow([0,.0,0],.62,.12,.58,{seed:seed+3,seg:22,rings:6,rough:.34,low:-.5});
 return lamps;
}
