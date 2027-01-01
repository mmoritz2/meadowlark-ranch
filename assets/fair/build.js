/* The little fair at Cottonwood, built: four stalls under striped canvas, a pole with pennants in the middle, and everything one can throw,
   fish or weigh. Made here, of the game's own timber, canvas and tin. Each stall is told from where its player stands: z goes away from
   them into the stall, and because the world turns the other way round, what lies to their right has a NEGATIVE x. Metres. */
import {inSteps,nextPicture} from '../in-steps.mjs?v=1';
import {SHOE,BOTTLES,TABLE,RING,sand} from './throw.mjs?v=1';
import {TROUGH,HOOK,KINDS,along,LAP} from './ducks.mjs?v=1';
export const COLORS={shoes:['#3c6b52','#efe6d3'],rings:['#a5382f','#f1e6d2'],ducks:['#3f6d8e','#efe7d6'],pony:['#c08a34','#f2e8d2']};
const PI=Math.PI,TAU=PI*2,lerp=(a,b,t)=>a+(b-a)*t;
/** One more surface of the kit: a grid of points with its own picture coordinates. */
function grid(T,n,m,at){const P=[],U=[],I=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const [x,y,z,u,v]=at(i/n,j/m);P.push(x,y,z);U.push(u,v);}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(a,b,c,b,d,c);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
/** A tent roof that hangs a little between its poles, with a scalloped edge. w along x, d along z, y: the eave. */
function canopy(b,T,F,{x=0,z=0,w,d,y,rise=.85,ridge=.7,sag=.07,drop=.15}){const S=.52;
 for(const q of[-1,1])b.put(grid(T,30,9,(i,j)=>{const u=i*2-1,e=u*w/2,px=lerp(e,u*ridge/2,j);return[px,y+rise*(j**.86)-sag*Math.sin(PI*j)-.018*Math.cos(u*PI*1.5)*(1-j),q*d/2*(1-j),e/S,j*1.9];}),F,x,0,z,null,null);
 for(const q of[-1,1])b.put(grid(T,18,9,(i,j)=>{const u=i*2-1,e=u*d/2;return[q*lerp(w/2,ridge/2,j),y+rise*(j**.86)-sag*Math.sin(PI*j),e*(1-j),e/S,j*1.9];}),F,x,0,z,null,null);
 const edge=(L,put)=>{const n=Math.round(L/.26),st=L/n;b.put(grid(T,n*6,3,(i,j)=>{const s=-L/2+L*i,f=(i*n)%1,low=drop*(.62+.38*Math.sqrt(Math.max(0,1-(2*(i===1?0:f)-1)**2)));const [px,pz,nx,nz]=put(s),out=.012*Math.sin(s*9)*j;return[px+nx*out,y+.004-low*j,pz+nz*out,s/st*.5,j*.3];}),F,x,0,z,null,null);};
 for(const q of[-1,1]){edge(w,s=>[s,q*d/2,0,q]);edge(d,s=>[q*w/2,s,q,0]);}
 b.ball(.055,.055,.055,'brass',x,y+rise+.03,z,null,12);b.cyl(.012,.012,.34,'iron',x,y+rise+.2,z);return y+rise+.37;}
/** A string of pennants, and small lamps between them. */
function bunting(b,T,Q,pts,cols,{step=.30,size=.19,lamps=0}={}){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),L=c.getLength(),n=Math.round(L/step);b.put(new T.TubeGeometry(c,Math.max(12,n*2),.0045,4,false),'straw',0,0,0,null,null);
 for(let i=0;i<n;i++){const t=(i+.5)/n,p=c.getPointAt(t),d=c.getTangentAt(t),a=Math.atan2(d.x,d.z)-PI/2;if(lamps&&i%lamps===lamps-1){b.cyl(.011,.013,.035,'iron',p.x,p.y-.02,p.z);b.ball(.026,.034,.026,'flame',p.x,p.y-.065,p.z,null,10);continue;}
  const s=new T.BufferGeometry(),h=size*1.25,w=size/2;s.setAttribute('position',new T.Float32BufferAttribute([-w,0,0, 0,-h*.5,.018, w,0,0, -w*.5,-h*.5,.016, 0,-h,.006, w*.5,-h*.5,.016],3));s.setAttribute('uv',new T.Float32BufferAttribute([0,1,.5,.5,1,1,.25,.5,.5,0,.75,.5],2));s.setIndex([0,3,1,0,1,2,2,1,5,3,4,1,1,4,5]);s.computeVertexNormals();b.put(s,cols[i%cols.length],p.x,p.y-.004,p.z,[.10*Math.sin(i*2.4),a,0],null);}}
const sag=(a,b,drop=.35,n=7)=>Array.from({length:n},(_,i)=>{const t=i/(n-1);return[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-drop*4*t*(1-t),lerp(a[2],b[2],t)];});
/** The painted board over a stall. */
function sign(b,X,text,w,x,y,z,col,ry=PI){b.box(w,.40,.045,X.paint('fair '+col,col),x,y,z,[0,ry,0],.012);b.box(w+.05,.045,.06,'cream',x,y+.20,z,[0,ry,0],.01);b.box(w+.05,.045,.06,'cream',x,y-.20,z,[0,ry,0],.01);for(const q of[-1,1])b.box(.045,.44,.06,'cream',x+q*w/2,y,z,[0,ry,0],.01);X.words(b,text,w*.90,.30,x+.026*Math.sin(ry),y,z+.026*Math.cos(ry),ry,'#f7ecd2',700);}

/** A horseshoe. Lies flat, opens towards +z. */
export function shoeShape(T,r=(SHOE.arm+SHOE.inner)/2){const pts=[];for(let i=0;i<=20;i++){const a=(i/20*1.56-.78)*PI;pts.push(new T.Vector3(Math.sin(a)*r*(1-.10*Math.abs(i/10-1)**3),Math.cos(a)*r*1.12,0));}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),30,.0098,6,false);g.scale(1,1,.55);g.rotateX(-PI/2);return g;}
/** A turned ring of ash. */
export const ringShape=T=>{const g=new T.TorusGeometry(RING.inner+RING.wood,RING.wood,9,34);g.rotateX(PI/2);return g;};

/** the striped canvas of one stall; after dark it glows a little, as cloth does with a lamp under it */
const cloth=(Q,id)=>{const m=Q.fabric('awning',...COLORS[id]);if(!cloth.all.includes(m)){m.emissive.set('#ffb070');m.emissiveMap=m.map;m.emissiveIntensity=0;m.needsUpdate=true;cloth.all.push(m);}return m;};cloth.all=[];
/** a lantern on its cord under a roof or a beam at height `top` */
const hang=(b,X,x,top,z,k=.85,cord=.10)=>{const y=top-cord-.43*k;b.cyl(.006,.006,cord+.02,'straw',x,top-cord/2,z,null,6);X.lantern(b,x,y,z,k);};
/** where the light of each stall comes from: x, y, z, strength */
const LIGHT={shoes:[0,1.85,7.1,10],rings:[0,1.95,1.5,8.5],ducks:[0,2.0,1.35,9],pony:[.7,2.15,2.2,10]};

/* ---- the four stalls ---- */
function* shoes(X,Q,b){const {T}=X,z=SHOE.stake,F=cloth(Q,'shoes');
 // where to stand: a worn board; where to throw: a box of sand between four trunks
 b.box(1.5,.05,.16,'oak',0,.025,.30,null,.012);b.box(1.5,.012,.05,'cream',0,.054,.34,null,0);
 for(const q of[-1,1]){b.log([q*.95,.055,z-1.25],[q*.95,.055,z+.95],.085,'honey');b.log([-1.03,.06,z+q*1.1-.15],[1.03,.06,z+q*1.1-.15],.085,'honey');}yield;
 b.put(grid(T,46,52,(i,j)=>{const x=(i-.5)*1.86,y=(j-.5)*2.12;return[-x,sand(x,y-.15),z-.15+y,x/1.2,y/1.2];}),X.surface('lane sand','#d8c19a',{map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:1.2,gain:1.9,own:.3,rough:1}),0,0,0,null,null);
 b.cyl(.0125,.0125,.44,'iron',0,.14,z,[-.05,0,0],12);b.ball(.016,.010,.016,'iron',0,.362,z-.011,null,10);yield;
 // the wall behind, so that no shoe runs away
 for(const q of[-1,1])b.log([q*1.15,-.2,z+1.12],[q*1.15,2.55,z+1.12],.06,'honey');X.planks(b,2.2,.82,.045,'dark',0,.43,z+1.10,{lie:true,pitch:.165});b.beam([-1.3,2.42,z+1.12],[1.3,2.42,z+1.12],.07,.09,'honey');sign(b,X,'HORSESHOES',1.9,0,2.07,z+1.05,'#3c6b52');yield;
 // the keeper's table under its own small roof
 for(const [x,y]of[[1.72,2.6],[3.18,2.6],[1.72,4.0],[3.18,4.0]])b.log([x,-.2,y],[x,2.12,y],.045,'honey');canopy(b,T,F,{x:2.45,z:3.3,w:1.86,d:1.74,y:2.12,rise:.62,ridge:.4});yield;
 b.box(1.30,.05,.62,'oak',2.45,.80,3.05,null,.014);for(const q of[-1,1])for(const s of[-1,1])b.box(.06,.78,.06,'oak',2.45+q*.58,.39,3.05+s*.25,null,.008);
 const sh=shoeShape(T);for(let i=0;i<9;i++)b.put(sh.clone(),i%3?'iron':X.K.mats.steel,2.02+(i%5)*.16,.833+.011*Math.floor(i/5)+(i>4?.006:0),2.90+(i>4?.05:0),[0,i*1.9,0],null);sh.dispose();
 prizes(b,X,Q,2.45,.825,3.22);for(const q of[-1,1])X.lantern(b,q*1.15,1.28,z+.84,.9,[0,-.28]);hang(b,X,2.45,2.28,3.3);b.solid(2.2,.9,.14,0,0,z+1.1);b.solid(1.3,.85,.62,2.45,0,3.05);yield;return{};}
/** three rosettes on a little stand: what there is to win */
function prizes(b,X,Q,x,y,z,ry=PI){const s=Math.sin(ry),c=Math.cos(ry);b.box(.62,.30,.02,'dark',x,y+.17,z,[-.0,ry,0],.006);b.box(.66,.03,.12,'oak',x,y+.012,z,[0,ry,0],.006);[['#3f7a52',-.2],['#3c6a96',0],['#b0302a',.2]].forEach(([col,o])=>{const px=x+o*c+.018*s,pz=z-o*s+.018*c;rosette(b,X.T,Q,col,px,y+.20,pz,ry,.062);});}
function rosette(b,T,Q,col,x,y,z,ry,r){const S=Q.satin(col),W=Q.satin('#efe4cc'),n=18,P=[],U=[],I=[];for(let k=0;k<2;k++)for(let i=0;i<=n*2;i++){const a=i/(n*2)*TAU,w=i%2?.010:-.004,R=(k?r:r*.42);P.push(Math.sin(a)*R,Math.cos(a)*R,w*(k?1:.3)+.004);U.push(i/2,k);}for(let i=0;i<n*2;i++){const a=i,c=i+n*2+1;I.push(a,a+1,c,a+1,c+1,c);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();b.put(g,S,x,y,z,[0,ry,0],null);const f=.010;b.put(new T.CylinderGeometry(r*.46,r*.46,.010,22),W,x+Math.sin(ry)*f,y,z+Math.cos(ry)*f,[PI/2,0,0].map((v,i)=>i?v:v),null);for(const q of[-1,1]){const t=new T.PlaneGeometry(r*.44,r*1.9,1,4);t.translate(0,-r*.95,0);b.put(t,q>0?S:W,x+Math.cos(ry)*q*r*.26,y-r*.5,z-Math.sin(ry)*q*r*.26-.002*q,[0,ry,q*.16],null);}}

/** the booth that two of the stalls share: four poles, a counter with a canvas skirt, a back wall, a roof */
function* booth(X,Q,b,cols,{w=3.0,front=.78,back=3.0,counter=.95,title,id,behind}){const {T}=X,F=cloth(Q,id),y=2.28,d=back-front+.5,cz=(front+back)/2+.02;
 for(const q of[-1,1])for(const s of[front,back]){b.log([q*w/2,-.2,s],[q*w/2,y+.02,s],.05,'honey');}for(const s of[front,back])b.beam([-w/2-.05,y-.03,s],[w/2+.05,y-.03,s],.06,.07,'honey');yield;
 b.box(w+.16,.045,.46,'oak',0,counter,front+.02,null,.014);b.box(w-.06,.05,.05,'oak',0,.12,front-.02,null,.008);
 b.put(grid(T,60,6,(i,j)=>{const x=(i-.5)*(w-.02);return[x,counter-.03-(counter-.11)*j,front-.10-.022*Math.sin(x*23)*(.25+j)-.02*j,x/.52,j*1.5];}),F,0,0,0,null,null);
 for(const q of[-1,1])b.put(grid(T,20,5,(i,j)=>{const s=front+(back-front)*i;return[q*w/2+q*.012*Math.sin(s*19)*(.3+j),.95-.82*j,s,s/.52,j*1.5];}),F,0,0,0,null,null);yield;
 X.planks(b,w-.08,2.1,.03,'dark',0,1.06,back+.02,{pitch:.17});
 // the canvas that hangs down behind: nobody comes to a fair to look at boards
 b.put(grid(T,60,8,(i,j)=>{const x=(i-.5)*(w+.02);return[x,2.24-2.14*j,back+.085+.020*Math.sin(x*21)*(.25+j)+.02*j,x/.52,j*4.1];}),F,0,0,0,null,null);if(behind)sign(b,X,behind,2.05,0,1.52,back+.17,cols[0],0);for(const q of[-1,1])hang(b,X,q*(w/2-.34),y-.06,front+.02,.78,.07);yield;
 const top=canopy(b,T,F,{z:cz,w:w+.50,d:d+.30,y,rise:.86,ridge:.9});yield;
 sign(b,X,title,Math.min(2.5,w-.3),0,y+.16,front-.37,cols[0]);b.solid(w,1,.46,0,0,front);b.solid(w,2.2,.1,0,0,back);for(const q of[-1,1])b.solid(.1,1,back-front,q*w/2,0,(front+back)/2);return top;}
export const bottleShape=(T,tall)=>{const k=tall/TABLE.tall,r=TABLE.wide-.001,n=RING.neck-.0035;return new T.LatheGeometry([[0,.004],[r*.82,.0],[r*.98,.006],[r,.02],[r,.145*k],[r*.97,.160*k],[r*.80,.180*k],[r*.52,.197*k],[n*1.06,.214*k],[n,.235*k],[n*.96,.270*k],[n*1.22,.272*k],[n*1.22,.283*k],[n*.9,.285*k]].map(p=>new T.Vector2(...p)),28);};
function* rings(X,Q,b){const {T}=X;yield* booth(X,Q,b,COLORS.rings,{id:'rings',title:'RINGS ON BOTTLES'});
 const t=TABLE.top,z=TABLE.near+.22;b.box(1.34,.04,.94,X.paint('fair table','#7d2b26'),0,t-.02,z,null,.012);for(const q of[-1,1])for(const s of[-1,1])b.box(.07,t-.04,.07,'oak',q*.58,(t-.04)/2,z+s*.38,null,.01);for(const q of[-1,1])b.box(1.34,.05,.02,'cream',0,t+.012,z+q*.465,null,.004);for(const q of[-1,1])b.box(.02,.05,.94,'cream',q*.665,t+.012,z,null,.004);yield;
 prizes(b,X,Q,1.02,1.28,2.90);b.box(.78,.03,.20,'oak',1.02,1.27,2.92,null,.006);b.box(.78,.03,.20,'oak',-1.02,1.27,2.92,null,.006);for(let i=0;i<3;i++)b.prop('planter',-1.25+i*.24,1.285,2.92,i,.16);yield;return{};}
function* ducks(X,Q,b){const {T}=X;yield* booth(X,Q,b,COLORS.ducks,{id:'ducks',title:'DUCKS ON A STRING',behind:'THE LITTLE FAIR',front:1.72,back:2.9,counter:.92,w:2.9});prizes(b,X,Q,.95,1.28,2.80);b.box(.78,.03,.20,'oak',.95,1.27,2.82,null,.006);yield;
 // the tin trough on its trestles, in front of the counter
 const {half,round,wide}=TROUGH,out=round+wide/2+.03,inn=round-wide/2-.03,tin=X.K.mats.steel,path=r=>{const p=[];for(let i=0;i<=24;i++){const a=-PI/2+PI*i/24;p.push([half+Math.cos(a)*r,Math.sin(a)*r]);}for(let i=0;i<=24;i++){const a=PI/2+PI*i/24;p.push([-half+Math.cos(a)*r,Math.sin(a)*r]);}p.push(p[0]);return p;};
 const z=DUCKS.z,y=DUCKS.y,wall=(r,lo,hi,t)=>{const p=path(r),q=path(r+t);for(const [a,sgn]of[[p,1],[q,-1]]){const g=grid(T,a.length-1,1,(i,j)=>{const k=a[Math.round(i*(a.length-1))];return[k[0],lerp(lo,hi,sgn>0?j:1-j),k[1],i*5,j*.3];});b.put(g,tin,0,y,z,null,null);}};
 wall(out,-.14,.045,.008);wall(inn-.008,-.14,.045,.008);yield;
 for(const r of[out+.004,inn-.004])b.put(new T.TubeGeometry(new T.CatmullRomCurve3(path(r).slice(0,-1).map(p=>new T.Vector3(p[0],0,p[1])),true),110,.0085,6,true),tin,0,y+.045,z,null,null);
 {const s=new T.Shape(path(out).map(p=>new T.Vector2(...p))),g=new T.ShapeGeometry(s,8);g.rotateX(-PI/2);b.put(g,X.paint('fair trough','#5d7f86'),0,y-.13,z,null,null);const k=new T.ShapeGeometry(new T.Shape(path(inn).map(p=>new T.Vector2(...p))),8);k.rotateX(-PI/2);b.put(k,X.paint('fair island','#54735a'),0,y+.02,z,null,null);}
 for(const q of[-1,1]){b.box(.09,.06,.86,'oak',q*.46,y-.17,z,null,.01);for(const s of[-1,1])b.beam([q*.46,y-.19,z+s*.30],[q*.52,0,z+s*.38],.055,.055,'oak');}b.beam([-.46,y-.42,z],[.46,y-.42,z],.05,.06,'oak');
 b.prop('planter',0,y+.02,z,.3,.20);b.solid(1.7,.95,.86,0,0,z);yield;return{};}
/** The water in the trough: one strip all round, its picture coordinates along the way it runs, so that it can flow. */
export function waterShape(T,n=96){return grid(T,n,3,(i,j)=>{const [x,z,ax,az]=along(i*LAP),o=(j-.5)*(TROUGH.wide+.066);return[-(x-az*o),0,z+ax*o,i*LAP/.34,j*.75];});}
/** the trough: its middle and the height of the water */
export const DUCKS={z:1.02,y:.84},SCALE={z:2.25,w:2.7,d:1.25,h:.14,dial:{x:-1.62,y:1.72,z:3.02,r:.44}};
function* pony(X,Q,b){const {T}=X,S=SCALE,F=cloth(Q,'pony');
 // the platform of the old cattle scales
 b.box(S.w+.16,.06,S.d+.16,'iron',0,.03,S.z,null,.01);for(let i=0;i<14;i++)b.box(S.w/14-.006,.06,S.d,'oak',-S.w/2+S.w*(i+.5)/14,S.h-.03,S.z,null,.008);for(const q of[-1,1])b.box(S.w+.02,.05,.03,'iron',0,S.h-.05,S.z+q*(S.d/2+.012),null,0);for(const q of[-1,1])b.box(.56,.05,S.d,'oak',q*(S.w/2+.30),.055,S.z,[0,0,-q*.21],.008);yield;
 for(const q of[-1,1])b.log([q*1.62,-.2,3.28],[q*1.62,2.66,3.28],.055,'honey');b.beam([-1.75,2.56,3.28],[1.75,2.56,3.28],.07,.09,'honey');X.planks(b,3.2,.95,.035,'dark',0,.52,3.30,{lie:true,pitch:.19});sign(b,X,'WHAT DOES THE PONY WEIGH?',2.5,.12,2.28,3.20,'#9c6a22');yield;
 // the dial on its iron post
 const D=S.dial;b.cyl(.045,.06,D.y-.3,'iron',D.x,(D.y-.3)/2,D.z,null,14);b.cyl(D.r+.05,D.r+.05,.11,'iron',D.x,D.y,D.z,[PI/2,0,0],40);b.put(new T.TorusGeometry(D.r+.035,.022,8,48),'brass',D.x,D.y,D.z-.055,null,null);
 const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');q.fillStyle='#f3ead2';q.fillRect(0,0,512,512);const v=q.createRadialGradient(256,256,90,256,256,256);v.addColorStop(0,'rgba(120,80,30,0)');v.addColorStop(1,'rgba(120,80,30,.22)');q.fillStyle=v;q.fillRect(0,0,512,512);q.translate(256,256);q.textAlign='center';q.textBaseline='middle';for(let k=0;k<=600;k+=10){const a=dialAngle(k),big=k%100===0,mid=k%50===0,r0=238,r1=big?200:mid?212:224;q.strokeStyle='#33261a';q.lineWidth=big?6:mid?4:2;q.beginPath();q.moveTo(Math.sin(a)*r0,-Math.cos(a)*r0);q.lineTo(Math.sin(a)*r1,-Math.cos(a)*r1);q.stroke();if(big){q.fillStyle='#33261a';q.font='700 40px Georgia, serif';q.fillText(k,Math.sin(a)*168,-Math.cos(a)*168+2);}}q.font='italic 600 34px Georgia, serif';q.fillText('kilos',0,96);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;b.put(new T.CircleGeometry(D.r,48),new T.MeshStandardMaterial({name:'Fair | dial',map:t,roughness:.35}),D.x,D.y,D.z-.058,[0,PI,0],null);yield;
 // a small roof for the keeper, hay, a bucket
 for(const [x,z]of[[1.98,-.30],[3.14,-.30],[1.98,1.0],[3.14,1.0]])b.log([x,-.2,z],[x,2.1,z],.045,'honey');canopy(b,T,F,{x:2.56,z:.35,w:1.56,d:1.66,y:2.1,rise:.6,ridge:.4});b.box(1.0,.05,.5,'oak',2.56,.80,.05,null,.012);for(const q2 of[-1,1])for(const s of[-1,1])b.box(.055,.78,.055,'oak',2.56+q2*.44,.39,.05+s*.19,null,.008);prizes(b,X,Q,2.56,.825,.14);b.prop('haybale',-2.9,0,3.45,.5,.8);
 X.lantern(b,1.62,1.62,3.0,.9,[0,-.28]);hang(b,X,2.56,2.26,.35);b.solid(3.3,1.1,.12,0,0,3.3);b.solid(1.0,.85,.5,2.56,0,.05);b.solid(.2,2,.2,D.x,0,D.z);yield;return{};}
/** the needle goes once round the face, from half past six to half past five */
export const dialAngle=kg=>-PI*.86+PI*1.72*Math.max(0,Math.min(600,kg))/600;
const MAKE={shoes,rings,ducks,pony},WOOL=['#a5382f','#efe6d3','#3f6d8e','#c08a34','#3c6b52'];

/** place: {id:[x,z,heading]}, pole: [x,z]. `floor(x,z)` gives the height of the lawn. */
export async function buildFair({X,Q,G},place,pole){const {T,Part}=X,W=G.world,root=new T.Group();root.name='Cottonwood | the little fair';const made={};
 // every cloth is woven in a picture of its own
 for(const weave of[...Object.keys(COLORS).map(id=>()=>cloth(Q,id)),...WOOL.map(c=>()=>Q.fabric('wool',c,c))]){await nextPicture();weave();}
 for(const id of Object.keys(place)){const [x,z,ry]=place[id],b=new Part('fair | '+id),y=level(W,place[id],id==='shoes');b.at(x,y,z,ry);function* all(){yield* MAKE[id](X,Q,b);return yield* b.finish();}const g=await inSteps(all());g.userData.stall=id;root.add(g);made[id]={g,x,z,ry,y,light:LIGHT[id]};}
 {const [x,z]=pole,b=new Part('fair | pole'),y=W.groundH(x,z),cols=WOOL.map(c=>Q.fabric('wool',c,c)),H=4.7;b.at(0,0,0,0);b.log([x,y-.4,z],[x,y+H,z],.07,'honey');b.ball(.10,.10,.10,'brass',x,y+H+.08,z,null,16);b.put(new T.TorusGeometry(.09,.012,6,20),'iron',x,y+H-.16,z,[PI/2,0,0]);
  for(const id of Object.keys(place)){const m=made[id],s=Math.sin(m.ry),c=Math.cos(m.ry);for(const q of[-1,1]){const lx=q*TIES[id][0]+(TIES[id][3]||0),lz=TIES[id][1];bunting(b,T,Q,sag([x,y+H-.16,z],[m.x+lx*c+lz*s,m.y+TIES[id][2],m.z-lx*s+lz*c],.55),cols,{lamps:4});}}
  root.add(await inSteps(b.finish()));}
 return{root,made,glow(k){for(const m of cloth.all)m.emissiveIntensity=.30*k;X.night(k);}};}
/** where the strings of pennants are tied: half width, z, height */
const TIES={shoes:[1.15,7.52,2.5],rings:[1.5,.78,2.3],ducks:[1.45,1.72,2.3],pony:[1.62,3.28,2.6]};
/** as high as the lawn at its highest corner, so that nothing sinks in */
function level(W,[x,z,ry],far){const c=Math.cos(ry),s=Math.sin(ry);return Math.max(...(far?[[.9,5.3],[-.9,5.3],[.9,7.3],[-.9,7.3]]:[[1.4,.2],[-1.4,.2],[1.4,3],[-1.4,3]]).map(([u,v])=>W.groundH(x+u*c+v*s,z-u*s+v*c)));}
const DUCK={red:'#b5372b',blue:'#2f6c9c',gold:'#e2aa2e'};
/** A wooden duck as long as a hand, painted, with a screw eye in its back: one piece, its colours in the points. It looks along +z. */
export function duckShape(T,Q,kind){const P=[],N=[],C=[],col=new T.Color(),put=(g,c,x,y,z,rx=0,sx=1,sy=1,sz=1)=>{const q=g.index?g.toNonIndexed():g;q.scale(sx,sy,sz);q.rotateX(rx);q.translate(x,y,z);q.computeVertexNormals();P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);col.set(c);for(let i=0;i<q.attributes.position.count;i++)C.push(col.r,col.g,col.b);};
 const gold=kind.col==='gold',main=DUCK[kind.col],white=gold?'#e9bb4a':'#f0e7d3',ball=(r,n=18)=>new T.SphereGeometry(r,n,Math.round(n*.7));
 put(ball(.036,22),white,0,.014,0,0,.92,.70,1.45);put(ball(.0375,22),main,0,.019,-.006,0,.90,.56,1.30);put(new T.ConeGeometry(.016,.036,12),main,0,.032,-.052,-1.05);
 put(new T.CylinderGeometry(.0125,.018,.034,14),gold?main:white,0,.046,.032,.12);put(ball(.0205,18),main,0,.071,.036,0,.94,.96,1.06);put(ball(.0100,10),'#e58a24',0,.067,.060,.1,1.05,.42,1.5);for(const q of[-1,1])put(ball(.0034,8),'#16120e',q*.0172,.0755,.0445);
 const eye=new T.TorusGeometry(.0085,.0017,6,16);put(eye,'#6d6a64',0,.052,-.006);put(new T.CylinderGeometry(.0017,.0017,.014,6),'#6d6a64',0,.040,-.006);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));const m=new T.Mesh(g,duckShape.mat||=new T.MeshStandardMaterial({name:'Fair | painted ducks',vertexColors:true,roughness:.36}));m.name='Fair | duck '+kind.col;return m;}
