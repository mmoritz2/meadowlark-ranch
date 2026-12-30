/* Grows the crag of Ribbon Falls: a cliff with an overhang and a way behind the water, an upper pool, five steps, a lower pool
   and the last sill to the river. All of it is a distance field (our own numbers, nothing downloaded), cut into a mesh by
   surface nets; hollows, sky, wet and damp places are worked out once and for all, and so is the way the water takes down
   the steps: it is let go as drops are, falls when the rock falls away and turns white where it lands.
     node tools/ribbon-falls/bake.mjs [OUTFILE]          ground.json is the land there, read out of the game             */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {AT,LIP,POOL,LOW,WAY,WINDOW} from '../../assets/ribbon-falls/plan.mjs';
const OUT=process.argv[2]||fileURLToPath(new URL('../../assets/models/ribbon-falls/rock.bin',import.meta.url));
const {hypot,abs,max,min,sin,cos,floor,PI,sqrt,pow,round}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
/* ---- the land ---- the ground is made of flat triangles; between its corners it is read as the game reads it ---- */
const L=JSON.parse(readFileSync(new URL('./ground.json',import.meta.url)));
const G=(x,z)=>{const u=(x+AT.x-L.x)/L.step,v=(z+AT.z-L.z)/L.step,i=clamp(floor(u),0,L.nx-2),k=clamp(floor(v),0,L.nz-2),a=u-i,b=v-k,o=k*L.nx+i,h=L.h;return a+b<=1?h[o]+(h[o+1]-h[o])*a+(h[o+L.nx]-h[o])*b:h[o+L.nx+1]+(h[o+L.nx]-h[o+L.nx+1])*(1-a)+(h[o+1]-h[o+L.nx+1])*(1-b);};
/* ---- noise ---- */
const H=(i,j,k,s)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function noise(x,y,z,s=0){const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w);
 return mix(mix(mix(H(i,j,k,s),H(i+1,j,k,s),a),mix(H(i,j+1,k,s),H(i+1,j+1,k,s),a),b),mix(mix(H(i,j,k+1,s),H(i+1,j,k+1,s),a),mix(H(i,j+1,k+1,s),H(i+1,j+1,k+1,s),a),b),c)*2-1;}
const fbm=(x,y,z,s,o=3)=>{let v=0,a=.5,f=1;for(let i=0;i<o;i++){v+=a*noise(x*f+i*7.3,y*f-i*3.1,z*f+i*5.7,s+i);a*=.5;f*=2.03;}return v;};
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h);},smax=(a,b,k)=>-smin(-a,-b,k);
/* ---- the beds of the rock: uneven layers, each pushed out or drawn in, with an open seam between two of them ---- */
const BEDS=[];{let y=-5,i=0;while(y<15){const t=.34+1.0*H(i,3,7,5)**1.6;BEDS.push({y,t,out:(H(i,1,2,9)-.5)*.62});y+=t;i++;}}
function bed(y){let lo=0,hi=BEDS.length-1;while(lo<hi){const m=lo+hi+1>>1;if(BEDS[m].y<=y)lo=m;else hi=m-1;}const b=BEDS[lo];return {i:lo,out:b.out,edge:min(y-b.y,b.y+b.t-y)};}
const BLOCKS=[ // the pieces of the crag: middle, half width, top, front, back, how much it leans back, how its top falls to the side and to the back
 [0,4.7,LIP.y+.95,1.25,-7.0,.05,.02,.10],[-3.9,1.7,LIP.y+1.35,.95,-5.6,.10,-.22,.20],[4.0,1.9,LIP.y+2.35,1.35,-6.4,.09,.24,.16],[1.6,1.2,LIP.y+1.9,-1.6,-6.8,.10,.3,.1],
 [-6.6,2.2,LIP.y-.55,.15,-6.2,.13,-.34,.18],[-7.4,2.7,6.0,1.55,-3.4,.20,-.30,-.10],[-10.4,2.2,6.55,-1.5,-6.6,.24,-.42,.12],
 [7.1,2.2,LIP.y+1.05,.05,-7.6,.12,.30,.14],[7.9,2.7,7.7,1.75,-4.2,.20,.22,-.14],[11.0,2.4,9.75,-1.7,-7.4,.22,.40,.10],
 [.2,2.9,LIP.y+.95,-4.9,-8.1,.0,.05,.06],[9.3,1.5,9.75,-1.2,-6.6,.12,.30,.10],
 [-4.9,1.7,4.7,2.75,-1,.24,-.35,-.20],[4.9,1.6,5.2,3.05,-1,.22,.30,-.25]];
/* loose blocks: x, z, half sizes, how far it is sunk, turn */
const STONES=[[-3.9,7.0,1.05,.95,.9,.42,.5],[3.7,6.6,1.15,1.1,.95,.40,-.4],[-4.3,8.9,.80,.70,.75,.40,1.1],[3.2,8.7,.90,.85,.80,.40,.3],[-4.7,10.8,.95,.75,.85,.45,-.2],[2.6,10.5,.75,.62,.80,.40,.9],[-5.2,12.9,1.05,.80,.90,.50,.6],[3.0,12.6,.95,.72,.85,.45,-.8],[-3.9,14.6,.70,.52,.62,.45,.2],[1.6,14.7,.80,.58,.66,.45,1.3],
 [-6.3,4.3,1.25,1.05,1.05,.50,.2],[6.2,4.1,1.35,1.2,1.10,.50,-.6],[-2.6,15.6,.52,.42,.48,.5,.3],[.6,15.9,.48,.40,.44,.5,.9]];
/* and the rubble at the foot of the walls and beside the water: smaller the farther it has rolled */
{let s=5;const dice=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return(s>>>0)/4294967296;};for(let i=0;i<900&&STONES.length<104;i++){const side=dice()<.5?-1:1,low=dice()<.5,x=low?side*(3.3+3.4*dice()**1.4)-.4:side*(4.4+7.4*dice()),z=low?6.5+9.5*dice():(abs(x)<9?2.0:.1)+3.4*dice()**1.6,a=(.20+.42*dice()**1.7)*(low?.9:1);if(STONES.some(q=>hypot(q[0]-x,q[1]-z)<(q[2]+a)*.72))continue;STONES.push([x,z,a,a*(.62+.25*dice()),a*(.7+.3*dice()),.42+.20*dice(),dice()*3.1]);}}
const wayAt=(x,z)=>{let best={d:1e9,t:0};let run=0;for(let i=1;i<WAY.length;i++){const a=WAY[i-1],b=WAY[i],u=b[0]-a[0],v=b[1]-a[1],l=hypot(u,v),q=clamp(((x-a[0])*u+(z-a[1])*v)/(l*l),0,1),d=hypot(x-a[0]-u*q,z-a[1]-v*q);if(d<best.d)best={d,t:run+l*q};run+=l;}return best;};
function column(x,z){
 const g=G(x,z),way=wayAt(x,z),c={x,z,g,way};
 // the floor of the way behind the water: trodden rock, a hand above the land
 c.floor=g+.13+.05*fbm(x*.8,1,z*.8,71,2);
 // where stone lies open on the hill at all: round the crag, the pools and the steps, with a ragged edge
 const a=hypot((x-.2)/13.2,(z+2.6)/6.9),b=hypot((x+.1)/(6.1-.05*max(0,z-6)),(z-7.8)/8.9),e=.34*fbm(x*.33,2,z*.33,73);c.open=min(a,b)+e;
 c.skin=mix(.20,-1.1,soft(.90,1.24,c.open))+.16*fbm(x*.9,3,z*.9,75);
 return c;}
function rock(c,y,fine=true){
 const {x,z,g}=c;let v=9;
 /* the crag */
 {const b=bed(y+.30*noise(x*.16,0,z*.16,21)+.05*x*.5),yy=y;
  const warp=.55*noise(x*.23,y*.20,z*.23,95);for(let i=0;i<BLOCKS.length;i++){const [mx,hw,top,front,back,tilt,fx,fz]=BLOCKS[i],cell=floor((x+.5*noise(y*.35,z*.3,i,23))/(1.25+.8*H(i,1,1,96))+H(b.i,i,1,25)*.7),push=b.out*.70+(H(cell,b.i>>1,i,27)-.5)*.80;
   const X=x+warp-mx,foot=1.25*soft(1.7,-.3,y-g)**1.5,lean=(yy-4)*tilt-foot,q=smax(abs(X)-hw+max(0,yy-top+2.6)*.24-push*.35-foot*.8,smax(z-front-push+lean,back-z+max(0,yy-6)*.40-push*.5,.6),.55),t=yy-top-(H(floor(x/1.45+i),floor(z/1.6),3,29)-.5)*.90-b.out*.2+(fx<0?-X:X)*abs(fx)-fz*(z-front)*(fz<0?-1:1)*-1;v=smin(v,smax(q,t,.38),i?.20:9);}
  if(fine){v+=.13*soft(.085,.0,b.edge)*soft(1.2,.2,abs(v));const j=abs(((x+.5*noise(y*.35,z*.3,0,23))/1.75+H(b.i,0,1,25)*.7)%1+1)%1,jj=min(j,1-j)*1.75;v+=.10*soft(.07,0,jj)*soft(1.2,.2,abs(v))*(H(floor(x/1.75),b.i,4,31)>.35?1:0);}
  v+=.62*fbm(x*.19,y*.24,z*.19,33,2)+.24*fbm(x*.62,y*.75,z*.62,34,2);}
 /* the lip the water leaves, and the bed it has cut in the top */
 {const w=LIP.half+.10*sin(z*1.3)+.12*noise(z*.7,2,3,35),cx=.22*sin(z*.55+.6);v=smin(v,smax(smax(abs(x)-LIP.half-.55,abs(y-(LIP.y-.62))-.42,.25),smax(z-LIP.z,-1.2-z,.1),.22),.30);
  const bedY=LIP.y-.13-.16*soft(0,-3,z)-.20*soft(1.8,.5,hypot(x-.3,(z+3.9)));const cut=smax(smin(abs(x-cx)-w,hypot(x-.3,z+3.9)-1.6,.6),bedY-y,.22);v=smax(v,-smax(cut,-5.6-z,.2),.18);}
 /* the way behind the water, and the window it looks out of */
 {const d=c.way.d,h=y-c.floor,wide=1.98+.16*noise(c.way.t*.5,y*.6,2,37)-.10*max(0,h-1.6),roof=3.42+.20*noise(x*.5,z*.5,4,39)-.10*d*d,hall=smax(smax(d-wide,h-roof,.55),-h,.10);
  const top=WINDOW.top-.075*(x-.5)**2-.55*soft(-1.2,-3.0,x)+.34*noise(x*.75,z*.6,6,41),rim=WINDOW.rim+.26*noise(x*1.0,z*1.3,8,43)+.035*x*x*.6,win=smax(smax(abs(x-.05)-WINDOW.half,y-top,.7),smax(rim-y,smax(-2.4-z,z-4,.1),.12),.25);
  v=smax(v,-hall,.16);v=smax(v,-win,.22);}
 /* the bowl of the upper pool */
 {const lump=.30*fbm(x*.5,y*.6,z*.5,45),r=pow(pow(abs(x-POOL.x)/(POOL.rx+1.35),2.5)+pow(abs(z-POOL.z)/(POOL.rz+1.05),2.5),1/2.5);const b=bed(y*1.15+1.7+.2*noise(x*.4,1,z*.4,47));
  let m=smax((r-1)*(POOL.rz+1.05)-(POOL.y-y)*.10-b.out*.45+lump,y-(POOL.y+.24+.16*noise(x*1.1,0,z*1.1,49)+.10*b.out),.18);v=smin(v,m,.35);
  const deep=y>POOL.y+.1?0:(y-POOL.y-.1)/1.05,bowl=(sqrt(((x-POOL.x)/POOL.rx)**2+((z-POOL.z)/POOL.rz)**2+deep*deep)-1)*POOL.rz+.16*fbm(x*.9,y,z*.9,51,2);v=smax(v,-bowl,.16);
  const n=smax(abs(x-POOL.out[0]-.12*sin(z*2))-.92,smax(POOL.y-.15-y,smax(POOL.out[1]-1.1-z,z-POOL.out[1]-1.6,.1),.12),.18);v=smax(v,-n,.14);}
 /* the steps */
 {const S=[[-.15,2.55,1.62,8.25],[-.45,2.75,.45,9.35],[-.75,2.95,-.62,10.45]];for(let i=0;i<S.length;i++){const [mx,hw,top,front]=S[i],k=floor((x+9)/1.35+i*.4),p=(H(k,i,3,53)-.5)*.50,q=smax(smax(abs(x-mx)-hw,z-front-p-(top-y)*.10,.2),y-top-(H(k,i,5,55)-.5)*.26+.05*(z-front+1)+.05*fbm(x*1.7,1,z*1.7,57,2),.10);v=smin(v,q+.12*fbm(x*.8,y*.9,z*.8,59),.10);}
  // the water has taken its own way through them
  const cx=mix(.05,-.95,soft(6.5,11,z))+.25*sin(z*1.1),w=mix(.95,1.55,soft(6.5,11,z));v+=.30*soft(w,w*.4,abs(x-cx))*soft(6.8,7.4,z)*soft(11.4,10.6,z)*soft(-1.6,-.6,y-g);}
 /* the lower pool and the last sill */
 {const r=pow(pow(abs(x-LOW.x)/(LOW.rx+.95),2.4)+pow(abs(z-LOW.z)/(LOW.rz+.80),2.4),1/2.4);let m=smax((r-1)*(LOW.rz+.80)-(LOW.y-y)*.25+.26*fbm(x*.7,y*.8,z*.7,61),y-(LOW.y+.16+.17*noise(x*1.3,0,z*1.3,63)),.14);v=smin(v,m,.25);
  const deep=y>LOW.y+.1?0:(y-LOW.y-.1)/.8,bowl=(sqrt(((x-LOW.x)/LOW.rx)**2+((z-LOW.z)/LOW.rz)**2+deep*deep)-1)*LOW.rz+.12*fbm(x*1.1,y,z*1.1,65,2);v=smax(v,-bowl,.12);
  const n=smax(abs(x-LOW.out[0]-.10*sin(z*2.4))-1.05,smax(LOW.y-.13-y,smax(LOW.out[1]-1-z,z-LOW.out[1]-1.5,.1),.1),.14);v=smax(v,-n,.12);
  const sill=smax(smax(abs(x-LOW.out[0]-.1)-1.75-.25*noise(z*1.1,1,1,67),z-LOW.out[1]-1.75-.4*noise(x*1.2,2,2,69),.2),y-(LOW.y-.62-.24*(z-LOW.out[1]))-.13*fbm(x*1.6,0,z*1.6,70,2),.12);v=smin(v,sill,.12);}
 /* stone lying open, and loose blocks on it */
 v=smin(v,y-g-c.skin,.16);
 for(let i=0;i<STONES.length;i++){const [sx,sz,a,h,b,sunk,turn]=STONES[i],dx=x-sx,dz=z-sz;if(abs(dx)>a*1.9||abs(dz)>a*1.9)continue;const gy=G(sx,sz)+h*(1-2*sunk)+max(0,h*.0),C=cos(turn),S=sin(turn),u=(dx*C-dz*S)/a,w=(dx*S+dz*C)/b,t=(y-gy)/h,r=pow(pow(abs(u),3.2)+pow(abs(w),3.2)+pow(abs(t),3.2),1/3.2);
  let q=(r-1)*min(a,b,h);for(let k=0;k<4;k++){const an=H(i,k,1,81)*6.283,up=H(i,k,2,81)*1.3-.25,l=hypot(1,up);q=smax(q,((cos(an)*u+sin(an)*w+up*t)/l-(.70+.22*H(i,k,3,81)))*min(a,b,h),.05);}q+=.17*fbm(x*.9,y*.9,z*.9,83+i)*min(1,a);v=smin(v,q,.05);}
 if(fine)v+=.115*fbm(x*1.25,y*1.5,z*1.25,85)+.045*fbm(x*3.6,y*4.2,z*3.6,87,2);
 return v;}
/* ---- the grid ---- */
const t0=Date.now(),say=s=>console.log(((Date.now()-t0)/1000).toFixed(1)+' s',s),LO=[-14.6,-4.4,-10.6],HI=[15.4,13.2,17.6];
function grid(h,fine){const [A,B,C]=LO.map((v,i)=>Math.ceil((HI[i]-v)/h)+1),V=new Float32Array(A*B*C);for(let k=0;k<C;k++)for(let i=0;i<A;i++){const c=column(LO[0]+i*h,LO[2]+k*h);for(let j=0;j<B;j++){const y=LO[1]+j*h;V[(k*B+j)*A+i]=y<c.g-1.6?-1:rock(c,y,fine);}}
 const at=(x,y,z)=>{const u=clamp((x-LO[0])/h,0,A-1.001),v=clamp((y-LO[1])/h,0,B-1.001),w=clamp((z-LO[2])/h,0,C-1.001),i=u|0,j=v|0,k=w|0,a=u-i,b=v-j,c=w-k,o=(k*B+j)*A+i,K=A*B;return mix(mix(mix(V[o],V[o+1],a),mix(V[o+A],V[o+A+1],a),b),mix(mix(V[o+K],V[o+K+1],a),mix(V[o+K+A],V[o+K+A+1],a),b),c);};
 return {A,B,C,V,h,at};}
const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
function nets({A,B,C,V,h}){const at=(i,j,k)=>(k*B+j)*A+i,id=new Int32Array(A*B*C).fill(-1),P=[],I=[];
 for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){const v=V[at(i+(q&1),j+(q>>1&1),k+(q>>2))];c.push(v);if(v<0)m|=1<<q;}if(!m||m===255)continue;let x=0,y=0,z=0,n=0;for(const [p,q]of E)if((c[p]<0)!==(c[q]<0)){const t=c[p]/(c[p]-c[q]);x+=mix(p&1,q&1,t);y+=mix(p>>1&1,q>>1&1,t);z+=mix(p>>2,q>>2,t);n++;}id[at(i,j,k)]=P.length/3;P.push(LO[0]+(i+x/n)*h,LO[1]+(j+y/n)*h,LO[2]+(k+z/n)*h);}
 const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;const D=(p,q)=>hypot(P[p*3]-P[q*3],P[p*3+1]-P[q*3+1],P[p*3+2]-P[q*3+2]),t=D(a,c)<D(b,d)?[a,b,c,a,c,d]:[a,b,d,b,c,d];if(flip)for(let i=0;i<6;i+=3)[t[i],t[i+1]]=[t[i+1],t[i]];I.push(...t);};
 for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const s=V[at(i,j,k)]<0;
  if(s!==V[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!s);
  if(s!==V[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!s);
  if(s!==V[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!s);}
 return {P,I};}
/** what lies under the land, and what hangs loose in the air, is left out */
function keep(m,deep){const {P,I}=m,n=P.length/3,up=new Int32Array(n).map((_,i)=>i),root=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a;};for(let i=0;i<I.length;i+=3){up[root(I[i])]=root(I[i+1]);up[root(I[i+1])]=root(I[i+2]);}const size=new Map();for(let i=0;i<n;i++)size.set(root(i),(size.get(root(i))||0)+1);
 const ok=t=>size.get(root(t[0]))>90&&t.some(v=>P[v*3+1]>G(P[v*3],P[v*3+2])-deep),to=new Int32Array(n).fill(-1),Q=[],J=[];for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]];if(!ok(t))continue;for(const v of t){if(to[v]<0){to[v]=Q.length/3;Q.push(P[v*3],P[v*3+1],P[v*3+2]);}J.push(to[v]);}}return {P:Q,I:J};}
const near=grid(.25,true);say('grid '+[near.A,near.B,near.C].join('x'));
let near_=keep(nets(near),.30);say('near '+near_.P.length/3+' points '+near_.I.length/3+' triangles');
const wideGrid=grid(.62,false),far_=keep(nets(wideGrid),.5),coll=keep(nets(grid(.5,false)),.4);say('far '+far_.I.length/3+', walls '+coll.I.length/3);
/* ---- close: every point on to the fine field, the way it looks, how much sky and air there is ---- */
const DIRS=[];for(let i=0;i<30;i++){const y=1-(i+.5)/30*1.12,r=sqrt(max(0,1-y*y)),a=i*2.39996;DIRS.push([cos(a)*r,y,sin(a)*r]);}
function finish(m,h,fine){const {P}=m,n=P.length/3,N=new Float32Array(n*3),S=new Uint8Array(n*4);
 for(let i=0;i<n;i++){const o=i*3;let [x,y,z]=[P[o],P[o+1],P[o+2]];const e=fine?.07:.25,c=column(x,z),cx=column(x+e,z),cX=column(x-e,z),cz=column(x,z+e),cZ=column(x,z-e),g=[rock(cx,y)-rock(cX,y),rock(c,y+e)-rock(c,y-e),rock(cz,y)-rock(cZ,y)],l=hypot(...g)||1,f=rock(c,y),mv=fine?clamp(-f/max(.35,l/(2*e)),-h*.45,h*.45):0;for(let q=0;q<3;q++){N[o+q]=g[q]/l;P[o+q]+=g[q]/l*mv;}[x,y,z]=[P[o],P[o+1],P[o+2]];const nx=N[o],ny=N[o+1],nz=N[o+2];
  let a=0;for(const [t,w]of[[.22,.34],[.5,.30],[1.1,.22],[2.4,.14]])a+=w*clamp(near.at(x+nx*t,y+ny*t,z+nz*t)/t,0,1);let sky=0,all=0;for(const d of DIRS){const w=max(0,d[0]*nx+d[1]*ny+d[2]*nz);if(w<.02)continue;all+=w*(.55+.45*d[1]);let t=.35,open=1;while(t<11){const v=near.at(x+nx*.15+d[0]*t,y+ny*.15+d[1]*t,z+nz*.15+d[2]*t);if(v<.02){open=0;break;}open=min(open,.25+v*3/t);t+=max(.28,v*.8);}sky+=w*(.55+.45*d[1])*open;}
  const w=damp(x,y,z,ny);S[i*4]=round(clamp(.10+1.0*a,0,1)*255);S[i*4+1]=round(clamp(all?sky/all:0,0,1)*255);S[i*4+2]=round(clamp(w[0],0,1)*255);S[i*4+3]=round(clamp(w[1],0,1)*255);}
 return {...m,N,S};}
/** wet = water runs or splashes there all the time; damp = moss likes it */
function damp(x,y,z,ny){const p1=hypot(x-POOL.x,(z-3.0)*1.1),spl=soft(4.6,1.2,p1)*soft(3.4,.4,abs(y-POOL.y)),edge=soft(.42,.05,y-POOL.y)*soft(1.35,1.0,hypot((x-POOL.x)/POOL.rx,(z-POOL.z)/POOL.rz)),cx=mix(.05,-.95,soft(6.5,11,z)),st=soft(2.5,1.25,abs(x-cx))*soft(6.2,6.9,z)*soft(11.9,11,z)*soft(4,2,y),e2=soft(.38,.05,y-LOW.y)*soft(1.4,1.0,hypot((x-LOW.x)/LOW.rx,(z-LOW.z)/LOW.rz)),out=soft(2.2,1.0,abs(x-LOW.out[0]))*soft(13.0,13.7,z),lip=soft(1.9,1.1,abs(x))*soft(-7,-5,z)*soft(LIP.y+.35,LIP.y+.05,y)*(z<LIP.z+.6?1:0)*soft(LIP.y-1.3,LIP.y-.7,y)*soft(-.45,.05,ny),run=soft(3.6,1.4,abs(x))*soft(LIP.y-.6,LIP.y-3,y)*soft(1.0,2.2,z)*soft(4,3,z)*.8,river=soft(-2.15,-2.5,y);
 const wet=max(spl,edge,st,e2,out,lip,run,river)-.18*(noise(x*1.6,y*1.6,z*1.6,91)*.5+.5);return [wet,max(soft(9,2.5,p1)*.9,.75*soft(5.5,2,hypot(x+.8,(z-10)*.55)),.55*soft(3.5,1.5,wayAt(x,z).d)*soft(3.9,2.2,y-G(x,z)))];}
near_=finish(near_,.25,true);say('near finished');const farF=finish(far_,.62,false);
/* ---- the water on the steps ---- drops are let go side by side at the notch and followed; `h` is the top of the rock under a drop ---- */
function topOf(x,z,from){let y=from;const c=column(x,z);let last=1;for(;y>-3.4;y-=.05){const v=rock(c,y);if(v<0)return y+.05*v/(v-last||1e-6);last=v;}return -3.4;}
function flow({x0,x1,half0,half1,z0,z1,y0,end,cols=13,dz=.10,v0=.9}){const rows=[],Q=[];for(let j=0;j<cols;j++){const u=j/(cols-1)*2-1;Q.push({u,y:y0,vy:0,vz:v0,air:false,foam:.05,s:0});}
 const n=round((z1-z0)/dz);for(let i=0;i<=n;i++){const z=z0+i*dz,k=i/n,mid=mix(x0,x1,soft(0,1,k))+.16*sin(z*1.3),half=mix(half0,half1,soft(0,.8,k));const tops=Q.map(q=>topOf(mid+q.u*half,z,q.y+.12));
  // water stands level across a step: every drop leans on its neighbours
  const row=Q.map((q,j)=>{let h=tops[j];h=max(h,.55*h+.45*((tops[j-1]??h)+(tops[j+1]??h))/2);return h;});
  Q.forEach((q,j)=>{const floor_=row[j]+.055;if(i){const t=dz/max(.35,q.vz);q.vy-=9.8*t;let y=q.y+q.vy*t;q.foam*=Math.exp(-t*1.5);if(y<=floor_){const hit=max(0,-q.vy-1.0);if(hit>.3)q.foam=min(1,q.foam+hit*.30);q.vz=clamp(q.vz*(1-min(.55,hit*.13))+max(0,(q.y-floor_))*.30,.55,2.6);q.vy=max(-1.2,(floor_-q.y)/t*.35);y=floor_;q.air=false;}else{q.air=true;q.foam=min(1,q.foam+t*.9);}const step=hypot(dz,y-q.y);q.s+=step/ hypot(q.vz,q.vy||0,.4);q.len=(q.len||0)+step;q.y=max(y,end-.01);}});
  // neighbours pull each other a little, so a sheet stays a sheet
  const ys=Q.map(q=>q.y);rows.push(Q.map((q,j)=>({x:mid+q.u*half,y:(ys[j]*2+(ys[j-1]??ys[j])+(ys[j+1]??ys[j]))/4,z,t:q.s,foam:clamp(q.foam,0,1),u:(q.u+1)/2,v:hypot(q.vz,q.vy)})));if(rows.at(-1).every(p=>p.y<=end+.005)&&i>6)break;}
 return rows;}
const steps=flow({x0:POOL.out[0],x1:LOW.x+.15,half0:.98,half1:1.75,z0:POOL.out[1]-.25,z1:LOW.z-.6,y0:POOL.y-.01,end:LOW.y+.01}),last=flow({x0:LOW.out[0],x1:LOW.out[0]-.15,half0:1.10,half1:1.75,z0:LOW.out[1]-.35,z1:17.2,y0:LOW.y-.01,end:AT.river+.02,v0:.7});say('water: '+steps.length+' and '+last.length+' rows');
/* ---- ferns ---- wherever it is damp and there is a ledge or a crack: [x, y, z, how it leans (x, z), height, turn, which of the four] */
const ferns=[];{let s=77;const dice=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return(s>>>0)/4294967296;},{P,N,S}=near_,L_=[];
 for(let i=0;i<P.length/3;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],ny=N[i*3+1],sky=S[i*4+1]/255,wet=S[i*4+2]/255,dp=S[i*4+3]/255,w=wayAt(x,z);if(ny<.45||wet>.42||dp<.22||sky<.16||y<G(x,z)-.05)continue;if(w.d<2.35&&y<G(x,z)+3.6)continue;if(abs(x+.4)<1.9&&z>6.3&&z<12)continue;if(hypot((x-POOL.x)/POOL.rx,(z-POOL.z)/POOL.rz)<1.06||hypot((x-LOW.x)/LOW.rx,(z-LOW.z)/LOW.rz)<1.06)continue;L_.push([dp*.7+sky*.25+dice()*.55,x,y,z,N[i*3],N[i*3+2],ny]);}
 L_.sort((a,b)=>b[0]-a[0]);for(const [,x,y,z,nx,nz,ny]of L_){if(ferns.length>=120)break;const h=.30+.42*dice()**1.5;if(ferns.some(f=>hypot(f[0]-x,f[1]-y,f[2]-z)<.36+(f[5]+h)*.42))continue;ferns.push([x,y,z,nx*(1.4-ny),nz*(1.4-ny),h,dice()*6.28,dice()<.72?2+(dice()<.5?1:0):dice()<.5?1:0].map(v=>+v.toFixed(3)));}
 say(ferns.length+' ferns');}
/* ---- where a horse can stand ---- the way behind the water, every quarter of a metre ---- */
const FL={x:-14,z:-9,step:.5,nx:59,nz:17,h:[]};for(let k=0;k<FL.nz;k++)for(let i=0;i<FL.nx;i++){const x=FL.x+i*FL.step,z=FL.z+k*FL.step,w=wayAt(x,z);if(w.d>2.6){FL.h.push(null);continue;}const y=topOf(x,z,column(x,z).floor+1.2);FL.h.push(+y.toFixed(3));}
/* ---- write ---- */
const head={at:AT,parts:[],floor:FL,ferns,water:[]},blobs=[];let bytes=0;const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4,o=bytes;blobs.push(b);if(pad)blobs.push(Buffer.alloc(pad));bytes+=b.length+pad;return o;};
const lo=LO.map(v=>v-1),span=36;
for(const [name,m]of[['near',near_],['far',farF],['walls',coll]]){const n=m.P.length/3,pos=new Uint16Array(n*3);for(let i=0;i<n*3;i++)pos[i]=round((m.P[i]-lo[i%3])/span*65535);const p={name,n,t:m.I.length/3,wide:n>65535,pos:put(pos),ix:put(n>65535?new Uint32Array(m.I):new Uint16Array(m.I))};if(m.N){const q=new Int8Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<3;j++)q[i*4+j]=round(m.N[i*3+j]*127);p.nor=put(q);p.say=put(m.S);}head.parts.push(p);}
head.lo=lo;head.span=span;for(const [name,rows]of[['steps',steps],['sill',last]]){const w=rows[0].length,f=new Float32Array(rows.length*w*7);rows.forEach((r,i)=>r.forEach((p,j)=>f.set([p.x,p.y,p.z,p.u,p.t,p.foam,p.v],(i*w+j)*7)));head.water.push({name,rows:rows.length,cols:w,at:put(f)});}
const text=Buffer.from(JSON.stringify(head)),pad=Buffer.alloc((4-(text.length+4)%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(text.length+pad.length);mkdirSync(OUT.replace(/[^/]*$/,''),{recursive:true});writeFileSync(OUT,Buffer.concat([len,text,pad,...blobs]));say('written '+((bytes+text.length)/1e6).toFixed(2)+' MB');
