/* The real things in the stall that stand for the sections of the game. */
import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {V,rng,board,rbox,tube,lathe,sheet,strap,Builder,tex} from './kit.mjs?v=stall-menu-2';
import {strawH,L} from './barn.mjs?v=stall-menu-2';
import {strawMaterial,strawSteps} from './straw.mjs?v=stall-menu-2';

const HALF=Math.PI/2;
/* ---- the saddle and bridle on the wall are the ones the horse wears, copied off it part by part -------- */
const shown=(o,top)=>{for(let p=o;p&&p!==top;p=p.parent)if(!p.visible)return false;return true;};
const NOT_ON_A_RACK=/girth|breast|collar|crupper|rein/i;
/* one copy of a material, with the drawing recipe of the original */
function ownCopy(m){const c=m.clone();if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))c.onBeforeCompile=m.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;c.side=THREE.DoubleSide;return c;}
function* takeTack(actor){   // every yield is a moment for the ranch
 const out={saddle:[],bridle:[]},v=V();actor.mount.updateMatrixWorld(true);const inv=actor.mount.matrixWorld.clone().invert();
 const all=[];actor.mount.traverse(m=>all.push(m));
 for(const m of all){if(!m.isSkinnedMesh||!m.geometry.index||!shown(m,actor.mount))continue;const mats=[].concat(m.material);let slot=null;for(let p=m.parent;p;p=p.parent){const q=/^Collection (saddle|pad|bridle)$/.exec(p.name||'');if(q){slot=q[1]==='bridle'?'bridle':'saddle';break;}}
  const authored=!slot&&/^M_Saddle/.test(mats[0]?.name||'');if(!slot&&!authored)continue;yield;
  const g=m.geometry,n=g.attributes.position.count,ix=g.index.array,p=new Float32Array(n*3);for(let i=0;i<n;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);v.toArray(p,i*3);}
  yield;
  /* what each vertex belongs to: a named piece of a collection, or a loose part of the horse's own Western set */
  const kind=new Array(n).fill(null),hangs=new Uint8Array(n);
  if(slot){const parts=m.userData.partRanges;if(parts)for(const q of parts){const k=NOT_ON_A_RACK.test(q.name)?null:slot;const h=/stirrup/i.test(q.name);for(let i=q.start;i<q.start+q.count;i++){kind[i]=k;if(h)hangs[i]=1;}}else if(!NOT_ON_A_RACK.test(m.name))kind.fill(slot);}
  else{const par=new Int32Array(n).map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},key=new Map();
   for(let i=0;i<n;i++){const k=Math.round(p[i*3]*2e3)+','+Math.round(p[i*3+1]*2e3)+','+Math.round(p[i*3+2]*2e3);if(key.has(k))par[f(i)]=f(key.get(k));else key.set(k,i);}
   for(let i=0;i<ix.length;i+=3){par[f(ix[i])]=f(ix[i+1]);par[f(ix[i+1])]=f(ix[i+2]);}
   const box=new Map();for(let i=0;i<n;i++){const r=f(i);let q=box.get(r);if(!q)box.set(r,q=new THREE.Box3());q.expandByPoint(v.fromArray(p,i*3));}
   const of=new Map();for(const [r,b] of box){const lo=b.min,hi=b.max;of.set(r,lo.z>.93?'bridle':hi.z<.42&&!(lo.x<-.2&&hi.x>.2&&lo.y<1.0)&&!(lo.y<1.1&&hi.x-lo.x<.26)?'saddle':null);}
   for(let i=0;i<n;i++)kind[i]=of.get(f(i));}
  const groups=g.groups.length&&mats.length>1?g.groups:[{start:0,count:ix.length,materialIndex:0}];
  for(const gr of groups){const mat=mats[gr.materialIndex]||mats[0];if(!mat||mat.visible===false)continue;
   for(const what of['saddle','bridle']){const id=[];for(let i=gr.start;i<gr.start+gr.count;i+=3)if(kind[ix[i]]===what)id.push(ix[i],ix[i+1],ix[i+2]);if(!id.length)continue;
    const map=new Map(),pos=[],loose=[],jx=[],keep={uv:2,tackCut:4,tackRest:3},ex={};for(const k in keep)if(g.attributes[k])ex[k]=[];
    for(const i of id){let k=map.get(i);if(k===undefined){map.set(i,k=map.size);pos.push(p[i*3],p[i*3+1],p[i*3+2]);loose.push(hangs[i]);for(const e in ex)for(let c=0;c<keep[e];c++)ex[e].push(g.attributes[e].getComponent(i,c));}jx.push(k);}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));for(const e in ex)q.setAttribute(e,new THREE.Float32BufferAttribute(ex[e],keep[e]));q.setIndex(jx);q.computeVertexNormals();q.userData.loose=loose;out[what].push({geometry:q,mat});yield;}}}
 return out;
}
function tackMesh(parts,like){const G=new THREE.Group(),box=new THREE.Box3();for(const {geometry} of parts){geometry.computeBoundingBox();box.union(geometry.boundingBox);}
 const c=like(box);for(const {geometry,mat} of parts){geometry.translate(-c.x,-c.y,-c.z);const m=new THREE.Mesh(geometry,ownCopy(mat));m.castShadow=m.receiveShadow=true;G.add(m);}
 G.userData.free=()=>{G.removeFromParent();for(const m of G.children){m.geometry.dispose();m.material.dispose();}};return G;}
/* the arm the saddle sits on: where its pin stands on the wall, how far it is swung toward the door, and the wooden roof on top */
const RACK={x:.36,z:.078,turn:.74,len:.94,roof:.62,top:.098,pitch:.40,seat:.57};
/* A saddle on a horse is spread by the horse. Off it, the flaps, the pad and the stirrups hang straight down, and the arch
   under the seat comes to rest on the ridge of the rack: this finds that arch, and lets everything below it drop. */
function settle(parts){
 const box=new THREE.Box3();for(const {geometry:g} of parts){g.computeBoundingBox();box.union(g.boundingBox);}
 const z=(box.min.z+box.max.z)/2,half=(box.max.z-box.min.z)*.30,N=9,W=.018,low=new Array(N).fill(1e9);
 for(const {geometry:g} of parts){const p=g.attributes.position;for(let i=0;i<p.count;i++){const b=Math.floor(Math.abs(p.getX(i))/W);if(b<N&&Math.abs(p.getZ(i)-z)<half)low[b]=Math.min(low[b],p.getY(i));}}
 let y=Math.min(low[0],low[1]);if(y>1e8)y=box.max.y-.2;
 let lift=0;for(let b=0;b<7;b++)if(low[b]<1e8){const x=(b+.5)*W;lift=Math.max(lift,y-low[b]-x*Math.tan(RACK.pitch));}
 const X0=.125,K=.36;for(const {geometry:g} of parts){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),a=Math.abs(x);if(a<=X0)continue;const o=a-X0,s=Math.min(1,o/.05);p.setX(i,Math.sign(x)*(X0+o*(1-(1-K)*s)));p.setY(i,p.getY(i)-o*(1-K)*.42*s);}p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();}
 /* stirrups swing back under the rider's leg; without a rider they hang plumb */
 for(const s of[-1,1]){const each=f=>{for(const {geometry:g} of parts){const l=g.userData.loose,p=g.attributes.position;if(l)for(let i=0;i<p.count;i++)if(l[i]&&p.getX(i)*s>0)f(p,i);}};let hi=-1e9,lo=1e9;each((p,i)=>{hi=Math.max(hi,p.getY(i));lo=Math.min(lo,p.getY(i));});if(hi-lo<.1)continue;
  let a=0,na=0,b=0,nb=0;each((p,i)=>{const q=(p.getY(i)-lo)/(hi-lo);if(q>.8){a+=p.getZ(i);na++;}else if(q<.2){b+=p.getZ(i);nb++;}});if(!na||!nb)continue;const k=(a/na-b/nb)/.8;each((p,i)=>p.setZ(i,p.getZ(i)+k*Math.max(0,.9-(p.getY(i)-lo)/(hi-lo))));}
 let edge=1e9,out=0;for(const {geometry:g} of parts){const p=g.attributes.position,l=g.userData.loose;for(let i=0;i<p.count;i++)if(!l?.[i]&&Math.abs(p.getZ(i)-z)<.10&&p.getX(i)<-.08&&p.getY(i)<edge){edge=p.getY(i);out=p.getX(i);}g.computeVertexNormals();}
 return {y,z,lift:Math.min(.05,lift),edge,out};
}
const BRIDLE={x:.57,y:.62,r:.088};
/* the girth, let down on the near side */
function girth(M,s,x,y){const b=new Builder(M,'girth'),l=.27;b.add(strap([[x,y+.10,0],[x+.003,y-.05,0],[x-.002,y-l*.7,.002],[x,y-l,.004]],.062,.006,{up:V(1,0,0),n:30}),'leather',{},[.46,.29,.21]);
 for(const e of[-.016,.016])b.add(strap([[x,y-l+.05,e],[x-.004,y-l-.02,e+.002],[x,y-l-.052,e+.003]],.016,.004,{up:V(1,0,0),n:12}),'leather',{},[.62,.42,.32]);
 for(const e of[-.016,.016])b.add(tube([[x-.007,y-l-.036,e-.010],[x-.007,y-l-.066,e-.010],[x-.007,y-l-.066,e+.014],[x-.007,y-l-.036,e+.014]],.0022,{closed:true,seg:8,n:28}),'brass');
 for(const m of b.build().children.slice()){m.material=ownCopy(m.material);s.add(m);}}
/* hang this horse's saddle and bridle by the door; a horse without them leaves a folded blanket on the arm */
export function hangTack(things,actor){const w=hangSteps(things,actor);let q;do q=w.next();while(!q.done);return q.value;}
export function* hangSteps(things,actor){
 const parts=actor?yield* takeTack(actor):{saddle:[],bridle:[]};
 const T=things.tack;for(const k of['saddle','bridle']){T[k]?.userData.free();T[k]=null;}
 if(parts.saddle.length){const under=settle(parts.saddle);yield;const s=tackMesh(parts.saddle,()=>V(0,under.y,under.z)),k=.92;
  if(under.edge<1e8)girth(T.M,s,under.out+.014,under.edge-under.y);
  s.scale.setScalar(k);s.rotation.y=Math.PI-RACK.turn;const d=RACK.seat;s.position.set(RACK.x-Math.sin(RACK.turn)*d,RACK.top-.003+under.lift*k,RACK.z+Math.cos(RACK.turn)*d);T.group.add(s);T.saddle=s;yield;}
 if(parts.bridle.length){
  /* the headpiece lies over the round bracket, and the rest hangs straight down from it, flat against the wall */
  let top=-1e9,n=0;const c=V(),m=V();for(const {geometry:g} of parts.bridle){const p=g.attributes.position;for(let i=0;i<p.count;i++)top=Math.max(top,p.getY(i));}
  let k=0;for(const {geometry:g} of parts.bridle){const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);m.x+=p.getX(i);m.y+=y;m.z+=p.getZ(i);n++;if(y>top-.022){c.x+=p.getX(i);c.z+=p.getZ(i);k++;}}}
  c.multiplyScalar(1/k);m.multiplyScalar(1/n);c.x=m.x;c.y=top-.008;
  const s=tackMesh(parts.bridle,()=>c),G=new THREE.Group();s.rotation.x=Math.atan2(m.z-c.z,c.y-m.y);s.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(s);G.add(s);G.scale.set(1,1,Math.min(1,Math.max(.3,.050/Math.max(.01,-b.min.z))));G.position.set(BRIDLE.x,BRIDLE.y,.058);G.rotation.z=.015;G.userData.free=()=>{G.removeFromParent();s.userData.free();};T.group.add(G);T.bridle=G;}
 T.rug.visible=!T.saddle;T.strap.visible=!T.bridle;return T;
}

/* ---- small recipes ------------------------------------------------------------------------------------ */
function rosette(b,{c,c2,r=.062,tails=.17}){
 const ring=(R0,R1,n,z,col,amp)=>b.add(sheet((u,v)=>{const a=u*Math.PI*2,k=n*a,rr=R0+(R1-R0)*v,w=(Math.abs(((k/Math.PI)%2)-1)*2-1)*amp*v;return V(Math.cos(a+.12*Math.sin(k)*v/n*3)*rr,Math.sin(a)*rr,z+w-v*.006);},n*10,5),'satin',{},col);
 ring(r*.42,r,22,.012,c,.007);ring(r*.36,r*.74,18,.021,c2,.006);ring(r*.3,r*.52,14,.028,c,.004);
 b.add(lathe([[0,.012],[r*.30,.010],[r*.36,.004],[r*.36,0]],{seg:32}),'gold',{p:[0,0,.027],r:[HALF,0,0]});
 const s=new THREE.Shape([[0,.013],[.004,.004],[.013,.004],[.006,-.002],[.009,-.012],[0,-.005],[-.009,-.012],[-.006,-.002],[-.013,.004],[-.004,.004]].map(p=>new THREE.Vector2(...p)));b.add(new THREE.ExtrudeGeometry(s,{depth:.002,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0008,bevelSegments:1}),'brass',{p:[0,0,.039]});
 const tail=(x0,x1,col,z,l)=>b.add(sheet((u,v)=>{const w=r*.40,X=x0+(x1-x0)*v+(u-.5)*w;let y=-r*.5-l*v;if(v>.97)y+=Math.abs(u-.5)*-.03;return V(X,y,z+.007*Math.sin(v*7+x0*60)+.003*Math.cos(u*3));},8,20),'satin',{},col);
 tail(-r*.18,-r*.5,c,.008,tails);tail(r*.18,r*.5,c,.007,tails*.94);tail(0,0,c2,.012,tails*.8);
}
function hook(b,mat='brass'){b.add(rbox(.05,.09,.008,.003),mat);b.add(tube([[0,.012,0],[0,.012,.045],[0,.0,.075],[0,.022,.095],[0,.045,.098]],.0065,{seg:10}),mat);b.add(new THREE.SphereGeometry(.0105,14,10),mat,{p:[0,.05,.098]});for(const y of[-.03,.032])b.add(new THREE.SphereGeometry(.0045,8,6),'iron',{p:[0,y,.004],s:[1,1,.5]});}
function mapPrint(){const N=1024,c=document.createElement('canvas');c.width=N;c.height=N;const x=c.getContext('2d');x.fillStyle='#c9a86d';x.fillRect(0,0,N,N);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const im=new Image();im.src=new URL('./img/map.webp',import.meta.url).href;im.onload=()=>{
  x.filter='brightness(.80) contrast(2.1) saturate(1.15) sepia(.52)';x.drawImage(im,0,0,N,N);x.filter='none';
  x.globalCompositeOperation='multiply';const g=x.createRadialGradient(N/2,N/2,N*.30,N/2,N/2,N*.74);g.addColorStop(0,'#fff3d6');g.addColorStop(.7,'#ecd3a0');g.addColorStop(1,'#a97c42');x.fillStyle=g;x.fillRect(0,0,N,N);
  for(let i=0;i<9;i++){const a=.07+.03*(i%3);x.fillStyle=`rgba(120,78,34,${a})`;x.beginPath();x.ellipse((i*397)%N,(i*271)%N,60+i*14,48+i*9,i,0,7);x.fill();}
  x.globalCompositeOperation='source-over';x.strokeStyle='#5b3a1c';x.lineWidth=7;x.strokeRect(34,34,N-68,N-68);x.lineWidth=2;x.strokeRect(46,46,N-92,N-92);
  x.setLineDash([16,13]);x.lineWidth=7;x.strokeStyle='#8c2a20';x.beginPath();x.moveTo(514,512);x.bezierCurveTo(430,440,390,380,350,296);x.stroke();x.beginPath();x.moveTo(514,512);x.bezierCurveTo(620,470,700,420,740,404);x.stroke();x.setLineDash([]);
  x.fillStyle='#8c2a20';for(const [a,b] of[[350,296],[740,404]]){x.beginPath();x.arc(a,b,11,0,7);x.fill();}
  x.save();x.translate(850,850);x.fillStyle='#5b3a1c';for(let i=0;i<8;i++){x.rotate(Math.PI/4);const l=i%2?46:82;x.beginPath();x.moveTo(0,-l);x.lineTo(11,-11);x.lineTo(0,0);x.fill();x.globalAlpha=.45;x.beginPath();x.moveTo(0,-l);x.lineTo(-11,-11);x.lineTo(0,0);x.fill();x.globalAlpha=1;}x.beginPath();x.lineWidth=3;x.strokeStyle='#5b3a1c';x.arc(0,0,58,0,7);x.stroke();x.restore();
  const say=()=>{x.fillStyle='#4a2d14';x.textAlign='center';x.font='600 56px Stix, Georgia, serif';x.fillText('Meadowlark Ranch',N/2,122);t.needsUpdate=true;};say();document.fonts?.load('600 56px Stix').then(()=>0,()=>0);t.needsUpdate=true;};return t;}
const nailAt=(b,x,y,z)=>{b.add(new THREE.SphereGeometry(.0085,12,8),'brass',{p:[x,y,z+.003],s:[1,1,.55]});};

export function* thingSteps({scene,M,strawMat,blade}){
 const things={},r=rng(33);
 /* fn may stop for a moment between its parts; so does the joining of them */
 const make=function*(id,o,fn,pick){const b=new Builder(M,id),w=fn(b);if(w)yield* w;const g=yield* b.steps();g.position.set(...o.p);if(o.r)g.rotation.set(...o.r);scene.add(g);g.updateMatrixWorld(true);
  const m=new THREE.Mesh(new THREE.BoxGeometry(...pick.s),new THREE.MeshBasicMaterial());m.position.set(...pick.p);m.visible=false;m.name='pick-'+id;g.add(m);m.userData.id=id;things[id]={id,group:g,pick:m,at:V()};m.updateMatrixWorld(true);m.getWorldPosition(things[id].at);return things[id];};
 const Z=L.ZF+.016;
 /* World Map: the game's own map, printed on old paper and pinned to the boards */
 M.mapArt=new THREE.MeshStandardMaterial({map:mapPrint(),roughness:.82,side:THREE.DoubleSide,color:0xc6b8a2});yield;
 yield* make('map',{p:[-.33,1.60,Z],r:[0,0,.022]},b=>{const w=.52,h=.47;
  b.add(sheet((u,v)=>{const x=(u-.5)*w,y=(v-.5)*h,e=Math.pow(Math.abs(u-.5)*2,6)*.006,curl=Math.pow(1-v,5)*(.012+.022*Math.pow(u,3)),fold=.0035*Math.abs(((u*4)%1)-.5)+.003*Math.abs(((v*3)%1)-.5);const rag=(Math.sin(v*37)+Math.sin(v*91+2))*.0012*Math.pow(Math.abs(u-.5)*2,30)*Math.sign(u-.5);return V(x+rag,y+(Math.sin(u*43)+Math.sin(u*87))*.0012*Math.pow(Math.abs(v-.5)*2,30),.006+e+curl+fold);},52,44),'mapArt');
  for(const [x,y] of[[-.235,.21],[.235,.212],[-.232,-.205]])nailAt(b,x,y,.012);},{p:[0,0,.03],s:[.54,.5,.08]});
 /* Breeding: the foal in a wooden frame */
 M.photo=new THREE.MeshStandardMaterial({map:tex('menu-stall/img/foal.webp',{srgb:true,repeat:false,flipY:true}),roughness:.6});
 yield* make('breeding',{p:[-.42,2.055,Z],r:[-.05,0,-.02]},b=>{const w=.25,h=.25,f=.032;for(const s of[-1,1]){b.add(board(w+f*2,f,.022,{r,pine:true,ch:.004}),'pine',{p:[0,s*(h/2+f/2),.013]},[.62,.46,.34]);b.add(board(h,f,.022,{r,pine:true,ch:.004}),'pine',{p:[s*(w/2+f/2),0,.013],r:[0,0,HALF]},[.62,.46,.34]);}
  b.add(new THREE.PlaneGeometry(w+.004,h+.004),'photo',{p:[0,0,.006]});b.add(new THREE.PlaneGeometry(w,h),'glass',{p:[0,0,.012]});},{p:[0,0,.02],s:[.33,.33,.07]});
 /* Friends and Club: show ribbons on a peg rail */
 yield* make('club',{p:[.17,2.085,Z]},function*(b){b.add(board(.62,.055,.026,{r,ch:.005}),'wood',{p:[0,.0,.017]},[1.0,.78,.62]);
  let i=-1;for(const [x,c,c2,q] of[[-.21,'#1f4f9c','#f3ecdf',.30],[-.02,'#a81f27','#f3ecdf',.10],[.19,'#c99216','#f6f0e4',-.08]]){i++;yield;b.at({p:[x,-.045-(i===1?.02:0),.030],r:[0,0,q*.12]},()=>{const R=i===1?.074:.062;rosette(b,{c,c2,r:R,tails:i===1?.19:.16});for(const s of[-1,1])b.add(strap([[s*.011,R*.7,.004],[s*.007,R+.012,.006],[0,R+.030,.010]],.007,.0012,{n:14}),'satin',{},c);b.add(new THREE.SphereGeometry(.0085,14,10),'brass',{p:[0,R+.030,.012],s:[1,1,.7]});b.add(new THREE.CylinderGeometry(.0028,.0028,.03,8),'brass',{p:[0,R+.030,-.002],r:[HALF,0,0]});});}},{p:[0,-.1,.04],s:[.66,.36,.1]});
 /* Tack and Wardrobe: the saddle on its arm, the bridle on its hook */
yield;
 const tack=yield* make('tack',{p:[-.24,1.10,Z]},function*(b){
  /* a swinging saddle rack: an oak plate bolted to the boards, an iron pin, and a strong arm on a strut that comes out under the saddle */
  const oak=[1.55,1.28,1.05],iron=(q,w,h,d,rr=.004)=>b.add(rbox(w,h,d,rr),'iron',{p:q});
  b.add(board(.86,.17,.042,{r,ch:.008}),'wood',{p:[RACK.x,-.20,.021],r:[0,0,HALF]},oak);
  for(const x of[-.055,.055])for(const y of[.18,-.20,-.58]){iron([RACK.x+x,y,.044],.036,.036,.006,.002);b.add(new THREE.SphereGeometry(.0125,14,10),'iron',{p:[RACK.x+x,y,.047],s:[1,1,.62]});}
  iron([RACK.x,.035,.049],.13,.062,.012);iron([RACK.x,-.47,.049],.13,.062,.012);b.add(tube([[RACK.x,-.52,RACK.z],[RACK.x,-.2,RACK.z],[RACK.x,.10,RACK.z]],.0135,{seg:14}),'iron');b.add(new THREE.SphereGeometry(.019,14,10),'iron',{p:[RACK.x,.103,RACK.z]});
  for(const y of[.035,-.47])b.add(lathe([[.0135,-.031],[.026,-.031],[.029,-.026],[.029,.026],[.026,.031],[.0135,.031]],{seg:22}),'iron',{p:[RACK.x,y,RACK.z]});
  yield;b.at({p:[RACK.x,0,RACK.z],r:[0,-RACK.turn,0]},()=>{
   b.add(board(RACK.len-.03,.092,.074,{r,ch:.010}),'wood',{p:[0,.004,RACK.len/2+.015],r:[0,-HALF,0]},oak);
   for(const x of[-1,1])iron([x*.0405,.004,.085],.007,.060,.15);iron([0,.053,.10],.088,.007,.05);for(const z of[.05,.13])for(const x of[-1,1])b.add(new THREE.SphereGeometry(.009,12,8),'iron',{p:[x*.045,.004,z],s:[.6,1,1]});
   {const y0=-.465,z0=.03,y1=-.045,z1=.66,l=Math.hypot(y1-y0,z1-z0),a=Math.atan2(y1-y0,z1-z0);b.add(board(l,.066,.058,{r,ch:.009}),'wood',{p:[0,(y0+y1)/2,(z0+z1)/2],r:[0,-HALF,a],order:'YXZ'},oak);}
   /* the roof the saddle sits on, and the round nose at its end */
   for(const s of[-1,1])b.add(board(RACK.roof,.118,.020,{r,ch:.006}),'wood',{p:[s*.052,RACK.top-.011-.052*Math.tan(RACK.pitch),RACK.len-RACK.roof/2+.01],r:[HALF-s*RACK.pitch,-HALF,0],order:'YXZ'},oak);
   const q=new THREE.Shape();q.moveTo(-.115,-.055);q.lineTo(.115,-.055);q.lineTo(.118,.040);q.quadraticCurveTo(.085,.105,0,.128);q.quadraticCurveTo(-.085,.105,-.118,.040);q.closePath();b.add(new THREE.ExtrudeGeometry(q,{depth:.024,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:3,curveSegments:18}),'wood',{p:[0,0,RACK.len+.012]},oak);});
  
  /* a round bridle bracket: a slice of oak on a plate, so that the headpiece keeps its shape */
  yield;b.add(board(.20,.062,.020,{r,ch:.005}),'wood',{p:[BRIDLE.x,BRIDLE.y-BRIDLE.r-.018,.010]},oak);for(const x of[-.08,.08]){b.add(new THREE.SphereGeometry(.0085,12,8),'iron',{p:[BRIDLE.x+x,BRIDLE.y-BRIDLE.r-.018,.021],s:[1,1,.6]});}
  {const q=new THREE.Shape(),R=BRIDLE.r;q.moveTo(-R,-.004);q.absarc(0,0,R,Math.PI,0,true);q.lineTo(R,-.004);q.closePath();b.add(new THREE.ExtrudeGeometry(q,{depth:.070,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:26}),'wood',{p:[BRIDLE.x,BRIDLE.y-R-.006,.010]},oak);}},{p:[-.10,-.02,.40],s:[.80,.62,.62]});
 tack.M=M;
 {const c=new Builder(M,'headstall');for(const [x,w,h2,z] of[[0,.055,.60,.085],[.012,.035,.50,.075]])c.add(strap([[.57+x-.012,.655,z],[.57+x-w,.48,z-.03],[.57+x-w*1.3,.655-h2*.7,z-.055],[.57+x-w*.5,.655-h2,z-.05],[.57+x+w*.6,.655-h2*.98,z-.05],[.57+x+w*1.3,.655-h2*.65,z-.055],[.57+x+w*.9,.48,z-.03],[.57+x+.012,.655,z]],.013,.0032,{n:64}),'leather',{},[.62,.42,.32]);yield;tack.strap=c.build();tack.group.add(tack.strap);}yield;
 {const c=new Builder(M,'rug');c.at({p:[RACK.x,0,RACK.z],r:[0,-RACK.turn,0]},()=>{for(const [w,y,l] of[[.52,.004,.34],[.49,.016,.30]])c.add(sheet((u,v)=>{const a=(u-.5)*2,k=Math.abs(a),e=Math.min(1,k/.24)*(.122+y),drop=Math.max(0,k-.24)*l*1.25;return V(-Math.sign(a)*(e+.006*Math.sin(v*17+k*5)*k),RACK.top+y-e*Math.tan(RACK.pitch)*.96-drop,RACK.seat+(v-.5)*w+.004*Math.sin(u*23));},48,24),'linen',{uv:[3,3]},w>.5?'#d9c39a':'#8f3a30');});tack.rug=c.build();tack.group.add(tack.rug);}
 {const q=tack.pick.clone();q.geometry=new THREE.BoxGeometry(.24,.74,.12);q.position.set(.57,.34,.08);tack.group.add(q);q.updateMatrixWorld(true);tack.pick2=q;}
yield;
 /* Shop: the feed trunk with a wrapped parcel on it */
 const paper='#b98a57',ty=strawH(.36,-1.7)-.05;
 yield* make('shop',{p:[.36,ty,-1.70],r:[0,-.12,0]},function*(b){const w=.74,h=.40,d=.40;
  for(const s of[-1,1])for(let i=0;i<3;i++)b.add(board(w,h/3-.002,.022,{r}),'wood',{p:[0,h/3*(i+.5),s*(d/2-.011)]},[1.15,1.35,1.18]);for(const s of[-1,1])for(let i=0;i<3;i++)b.add(board(d-.04,h/3-.002,.022,{r}),'wood',{p:[s*(w/2-.011),h/3*(i+.5),0],r:[0,HALF,0]},[1.15,1.35,1.18]);
  for(let i=0;i<3;i++)b.add(board(w+.03,(d+.03)/3-.001,.026,{r}),'wood',{p:[0,h+.013,((i+.5)/3-.5)*(d+.03)],r:[HALF,0,0]},[1.2,1.4,1.22]);
  yield;for(const x of[-.25,.25]){b.add(rbox(.05,h,.006,.002),'leather',{p:[x,h/2,d/2+.003],uv:[2,2]},[.75,.6,.5]);b.add(rbox(.05,.006,d+.03,.002),'leather',{p:[x,h+.029,0],uv:[2,2]},[.75,.6,.5]);b.add(rbox(.062,.05,.008,.003),'brass',{p:[x,h*.78,d/2+.008]});b.add(rbox(.03,.026,.012,.003),'iron',{p:[x,h*.78,d/2+.008]});}
  for(const x of[-1,1])for(const y of[.03,h-.03])b.add(rbox(.06,.06,.008,.003),'brass',{p:[x*(w/2-.028),y,d/2+.002]});b.add(rbox(.07,.085,.01,.003),'brass',{p:[0,h-.05,d/2+.004]});b.add(lathe([[0,.012],[.011,.010],[.013,0]],{seg:20}),'brass',{p:[0,h-.055,d/2+.008],r:[HALF,0,0]});
  yield;b.at({p:[.10,h+.028,.0],r:[0,.32,0]},()=>{b.add(rbox(.27,.15,.20,.006,2),'paper',{p:[0,.075,0]},paper);for(const [s,p] of[[[.274,.0035,.024],[0,.1505,0]],[[.024,.0035,.204],[0,.1512,0]],[[.274,.024,.0035],[0,.075,.1005]],[[.0035,.153,.024],[.136,.075,0]],[[.024,.153,.0035],[0,.075,.1008]]])b.add(rbox(...s,.001,1),'satin',{p},'#9c2a32');
   for(const s of[-1,1])b.add(sheet((u,v)=>{const a=u*Math.PI*2;return V(s*(.004+.052*(1-Math.cos(a))*.5+.004),.153+.026*Math.sin(a)*(1-.2*u)+.012*(1-Math.cos(a))*.5,(v-.5)*.024*(1+.3*Math.sin(a)));},26,3),'satin',{r:[0,s*.25,0]},'#a92f37');b.add(rbox(.022,.016,.022,.005),'satin',{p:[0,.158,0]},'#9c2a32');
   for(const s of[-1,1])b.add(sheet((u,v)=>V(s*(.008+.07*v),.154-.0*v+.012*Math.sin(v*4),.012+.05*v+(u-.5)*.022),3,12),'satin',{},'#a92f37');});},{p:[0,.28,0],s:[.8,.62,.5]});
yield;
 /* Journey: the leather journal on a bale of straw */
 const bale=new Builder(M,'bale');const bx=-.92,bz=-1.0,by=strawH(bx,bz)-.03;
 M.twine=new THREE.MeshStandardMaterial({color:0x8d3f2c,roughness:.9});
 bale.add(rbox(.90,.40,.44,.045,3),'bale',{p:[0,.20,0]},[.50,.44,.36]);for(const z of[-.12,.12])bale.add(tube([[-.455,.0,z],[-.458,.2,z],[-.44,.395,z],[0,.406,z],[.44,.395,z],[.458,.2,z],[.455,0,z]],.0028,{seg:5,n:60}),'twine');
 yield;const bg=yield* bale.steps();bg.position.set(bx,by,bz);bg.rotation.y=.34;scene.add(bg);bg.updateMatrixWorld(true);
 {const w=.90,h=.40,d=.44,size=q=>({len:.05+q()*q()*.20,w:.0026+q()*.0024}),e=q=>q()-.5;
  bg.add(yield* strawSteps(1900,(i,q)=>{const flat=q()<.75,rim=q()<.14;return rim?{p:V(e(q)*w,h*(.96+q()*.06),d/2*(.9+q()*.1)),yaw:q()*6.283,pitch:e(q)*1.1,roll:q()*6,k:.62,...size(q)}:{p:V(e(q)*w*.97,h+.002+q()*.006,e(q)*d*.97),yaw:flat?e(q)*1.1:q()*6.283,pitch:e(q)*.30,roll:q()*6,k:.84,...size(q)};},strawMat,blade,{seed:21}));
  bg.add(yield* strawSteps(2300,(i,q)=>{const front=q()<.68,y=q()*h*.98,k=.42+.42*y/h+q()*.22;return front?{p:V(e(q)*w*.98,y,d/2+.001+q()*.006),yaw:e(q)*.35,pitch:e(q)*(q()<.75?.5:2.2),roll:q()*6,k,...size(q)}:{p:V((q()<.5?-1:1)*(w/2+.002),y,e(q)*d*.97),yaw:HALF+e(q)*.4,pitch:e(q)*1.4,roll:q()*6,k,...size(q)};},strawMaterial({packed:true}),blade,{seed:22}));things.bale=bg;}
yield;
 const top=by+.415;
 yield* make('journey',{p:[bx+.15,top,bz+.02],r:[.02,.62,.0]},function*(b){const w=.19,h=.25,d=.036;
  b.add(rbox(w-.012,d-.008,h-.014,.002),'paper',{p:[.002,d/2+.001,0]},'#e2d3b0');for(const y of[.0015,d+.0015])b.add(rbox(w,.0055,h,.0025,2),'leather',{p:[0,y+.001,0],uv:[2.4,2.4]},[1.0,.62,.46]);b.add(rbox(.012,d+.006,h,.005,3),'leather',{p:[-w/2+.001,d/2+.002,0],uv:[2.4,2.4]},[.95,.58,.42]);
  for(const s of[-1,1]){b.add(rbox(w-.022,.0012,.0016,.0005,1),'brass',{p:[0,d+.0062,s*(h/2-.012)]});b.add(rbox(.0016,.0012,h-.024,.0005,1),'brass',{p:[s*(w/2-.011),d+.0062,0]});}
  yield;const S=[],Q=[];for(let i=0;i<=28;i++){const a=-.62+i/28*(Math.PI+1.24);S.push(new THREE.Vector2(Math.cos(a)*.036,Math.sin(a)*.040*(Math.sin(a)<0?1.45:1)));Q.push(new THREE.Vector2(Math.cos(a)*.0255,Math.sin(a)*.028*(Math.sin(a)<0?1.75:1)));}
  b.add(new THREE.ExtrudeGeometry(new THREE.Shape([...S,...Q.reverse()]),{depth:.0018,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0006,bevelSegments:1}),'brass',{p:[0,d+.0055,-.004],r:[-HALF,0,0]});
  b.add(strap([[w/2-.03,d+.008,.02],[w/2+.002,d+.006,.02],[w/2+.006,d/2,.02],[w/2+.002,.0,.02]],.018,.003,{up:V(0,0,1)}),'leather',{},[.7,.42,.3]);b.add(rbox(.016,.005,.026,.002),'brass',{p:[w/2-.028,d+.011,.02]});
  b.add(sheet((u,v)=>V(-.02+(u-.5)*.009,d*.6-.0*v-.012*v*v,h/2-.004+.055*v),2,10),'satin',{},'#9c2a32');},{p:[0,.03,0],s:[.26,.12,.32]});
 return things;
}

/* a brass plate with the horse's name cut into it, screwed to the stall door */
export function doorPlate(M,name,x,z){
 const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.scale(.5,.5);q.fillStyle='#b78a48';q.fillRect(0,0,1024,256);{const g=q.createRadialGradient(512,128,90,512,128,560);g.addColorStop(0,'rgba(235,205,140,.55)');g.addColorStop(.6,'rgba(150,108,52,.25)');g.addColorStop(1,'rgba(52,32,12,.85)');q.fillStyle=g;q.fillRect(0,0,1024,256);}for(let i=0;i<900;i++){q.fillStyle=`rgba(${i%2?255:60},${i%2?230:40},${i%2?170:10},${.02+Math.random()*.05})`;q.fillRect(Math.random()*1024,Math.random()*256,60+Math.random()*300,1);}
 q.strokeStyle='#5d3f16';q.lineWidth=5;q.strokeRect(26,26,972,204);q.textAlign='center';q.textBaseline='middle';const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 /* a long name goes on two lines, split where the longer half is shortest */
 const F=k=>q.font=`italic 500 ${k}px Stix, Georgia, serif`,fit=(lines,max)=>{let k=max;for(F(k);k>40&&lines.some(l=>q.measureText(l).width>880);)F(k-=6);return k;};
 const write=()=>{let lines=[name],k=fit(lines,150);const w=name.split(' ');if(k<92&&w.length>1){const two=w.slice(1).map((_,i)=>[w.slice(0,i+1).join(' '),w.slice(i+1).join(' ')]).sort((a,b)=>Math.max(...a.map(l=>q.measureText(l).width))-Math.max(...b.map(l=>q.measureText(l).width)))[0],k2=fit(two,92);if(k2>k){lines=two;k=k2;}}
  F(k);lines.forEach((l,i)=>{const y=lines.length>1?(i?178:84):132;q.fillStyle='rgba(255,226,160,.8)';q.fillText(l,514,y+5);q.fillStyle='#3b2408';q.fillText(l,511,y);});t.needsUpdate=true;};
 (document.fonts?document.fonts.load('italic 500 150px Stix'):Promise.resolve()).then(write,write);
 const G=new THREE.Group(),m=new THREE.Mesh(rbox(.42,.105,.006,.003),new THREE.MeshStandardMaterial({color:0x8f6a35,metalness:1,roughness:.38,envMapIntensity:1.5}));const f=new THREE.Mesh(new THREE.PlaneGeometry(.412,.098),new THREE.MeshStandardMaterial({map:t,metalness:.92,roughness:.33,envMapIntensity:1.7}));f.position.z=.0035;G.add(m,f);
 for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.SphereGeometry(.006,10,8),M.iron);b.position.set(s*.192,0,.004);b.scale.z=.5;G.add(b);}
 G.position.set(x,.80,z);G.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});G.name='plate-'+name;G.userData.free=()=>{t.dispose();G.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();if(o.material!==M.iron)o.material.dispose();});};return G;
}
/* an egg keeps warm in a nest on top of a bale, high enough to see over the door */
export function buildNest(M,h){
 const b=new Builder(M,'nest');b.add(rbox(.62,.46,.44,.04,3),'bale',{p:[0,.86,0]},[.62,.55,.45]);for(const z of[-.12,.12])b.add(tube([[-.315,.64,z],[-.31,1.085,z],[0,1.095,z],[.31,1.085,z],[.315,.64,z]],.0028,{seg:5,n:40}),'twine');const G=b.build();
 const c=new THREE.Color(h.colors?.body||'#e8dcc4').lerp(new THREE.Color('#f3e9d6'),.55),pts=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI;pts.push(new THREE.Vector2(Math.max(1e-4,Math.sin(a)*.115*(1-.10*Math.cos(a))),.16-Math.cos(a)*.16));}
 const egg=new THREE.Mesh(new THREE.LatheGeometry(pts,40),new THREE.MeshPhysicalMaterial({color:c,roughness:.42,sheen:.4,clearcoat:.25,clearcoatRoughness:.4}));egg.position.set(0,1.06,.02);egg.rotation.z=.16;egg.castShadow=egg.receiveShadow=true;G.add(egg);
 G.userData.free=()=>{egg.geometry.dispose();egg.material.dispose();for(const m of G.children)m.geometry.dispose();};return G;
}
/* the pet's place in the straw: an empty blanket until there is somebody to lie on it */
export function buildBlanket(M,{at,strawH}){
 const b=new Builder(M,'blanket');b.add(sheet((u,v)=>{const x=(u-.5)*.72,z=(v-.5)*.56,e=Math.max(Math.abs(u-.5),Math.abs(v-.5))*2;return V(x+.012*Math.sin(v*11),strawH(at.x+x,at.z+z)+.035+.012*Math.sin(u*9+v*4)+.016*Math.sin(v*13-u*6)*e-.03*Math.pow(e,8),z+.012*Math.sin(u*13));},36,28),'linen',{uv:[4,3]},[.66,.115,.085]);
 for(const s of[-1,1])b.add(sheet((u,v)=>{const x=(u-.5)*.725,z=s*.195+(v-.5)*.052;return V(x+.012*Math.sin((z/.56+.5)*11),strawH(at.x+x,at.z+z)+.041+.012*Math.sin(u*9+(z/.56+.5)*4)+.016*Math.sin((z/.56+.5)*13-u*6)*Math.max(Math.abs(u-.5)*2,.70),z+.012*Math.sin(u*13));},36,4),'linen',{uv:[4,.4]},[1.20,.90,.52]);
 const g=b.build({cast:false});g.position.set(at.x,0,at.z);g.rotation.y=.22;return g;
}
