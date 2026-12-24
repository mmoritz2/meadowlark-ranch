/* A game without a picture, for playing the tale in node: the same hooks in the same order, walking and riding, the
 * measured land, townsfolk, a day, a save that is written and read back as text. What the tale draws is made but not
 * shown; the little one has no body here, only her place, her pace and what she is doing. */
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
const FENCES=JSON.parse(readFileSync(new URL('./foal-tale-fences.json',import.meta.url),'utf8'));
const three=new URL('../assets/vendor/three/build/three.module.js',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){return s==='three'?{url:${JSON.stringify(three)},shortCircuit:true}:next(s,c);}`),import.meta.url);
const {ground,floor,wet}=await import('./air-school/land.mjs');
/* rails: other walls by the river and on the hill instead of the measured ones (foal-tale-rails.json). */
const byRiver=w=>{const x=(w[0]+w[2])/2,z=(w[1]+w[3])/2;return x>-75&&x<14&&z>95&&z<205;};
export async function taleGame({rails=null,save={},dt=1/30,horse=null,noStorage=()=>false}={}){
 const el=()=>{const e={style:{},dataset:{},tag:'',textContent:'',innerHTML:'',className:'',hidden:false,children:[],on:{},classList:{s:new Set,add(...a){a.forEach(x=>this.s.add(x));},remove(...a){a.forEach(x=>this.s.delete(x));},toggle(x,on){on??!this.s.has(x)?this.s.add(x):this.s.delete(x);},contains(x){return this.s.has(x);}},setAttribute(){},appendChild(c){this.children.push(c);return c;},replaceChildren(...c){this.children=c;},remove(){},addEventListener(n,f){(this.on[n]=this.on[n]||[]).push(f);},querySelector(q){return (this.kids??={})[q]??=el();},querySelectorAll:()=>[],setPointerCapture(){},getContext(){return new Proxy({},{get:(t,k)=>k in t?t[k]:k==='canvas'?e:k==='getImageData'||k==='createImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(4*(w||x)*(h||y))}):()=>({addColorStop(){},width:9}),set:(t,k,v)=>{t[k]=v;return true;}});}};return e;};
 const doc={createElement:t=>{const e=el();e.tag=t;return e;},getElementById:()=>null,head:el(),body:el(),addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[]};globalThis.document=doc;globalThis.innerWidth??=1280;globalThis.innerHeight??=720;globalThis.location??={search:'?qa'};
 const T=await import('../assets/vendor/three/build/three.module.js'),scene=new T.Scene(),sun=new T.DirectionalLight(0xfff0dd,3),hemi=new T.HemisphereLight(0xbfd4ee,0x7f7a5e,1.2);scene.add(sun,sun.target,hemi);scene.fog=new T.FogExp2(0xbcd,.00125);
 const camera=new T.PerspectiveCamera(55,16/9,.1,900),hooks={},P={pos:new T.Vector3(8,0,14),heading:0,speed:0,y:0,vy:0,flyAlt:0,flying:false,landing:false,turnSm:0,climbInput:0,stam:1,onFoot:false,rider:null},locks=new Set(),keys={fwd:false,run:false,turn:0,up:false,down:false},toasts=[],colliders=[{x:-3,z:-26,r:2.1}],WALLS=rails?[...FENCES.walls.filter(w=>!byRiver(w)),...rails]:FENCES.walls,walls=WALLS.map(([x1,z1,x2,z2])=>({x1,z1,x2,z2})),things=[];
 let store=JSON.stringify({horses:[{id:1,name:'Bramble',breed:'bay-sporthorse',colors:{}}],nextId:2,gems:40,coins:500,story:{idx:0,era:1},stats:{dist:0},mig:{'sq-init':1},...save}),dayT=.42,day={mode:'clear'},ride=0,parked=null,walker=null,ensures=[],granted=0,rebuilt=0,course=null,vehicle=null,travelled=0;
 const run=(n,...a)=>{let out;for(const f of hooks[n]||[]){const r=f(...a);if(r&&out===undefined)out=r;}return out;},parse=()=>{const s=JSON.parse(store);for(const f of ensures)f(s);return s;};
 const horses=()=>parse().horses,water=(x,z)=>wet(x,z)?{surface:floor(x,z),depth:floor(x,z)-ground(x,z)}:null;
 const G={THREE:T,scene,camera,renderer:null,$:id=>id==='flyBtn'?fly:null,hidePanels(){},sChime(){},money:{payReward(){},refreshWallet(){}},tables:{},toast:t=>toasts.push(t),beep(){},qa:true,trail:null,
  save:{fresh:parse,sync(f){const s=parse();f(s);if(!noStorage())store=JSON.stringify(s);return s;},ensure:f=>ensures.push(f),ensureHorse(){}},
  time:{dayT:()=>dayT,setDay:v=>{dayT=v;},setSky:m=>{day.mode=m;}},audio:{ctx:()=>null,vol:()=>.6,muted:()=>false},
  horse:{player:P,rideIdx:()=>ride,get myHorses(){return horses();},ridden:()=>horses()[ride],RIG:()=>null,breedModels:{load:()=>Promise.reject(Error('no bodies in node'))},reloadHorses(){rebuilt++;},rebuildAll(){rebuilt++;if(P.onFoot)G.onFoot.mount({here:true});},horseValue:()=>0,
   grantHorse(s,breed,o={}){granted++;const h={id:s.nextId++,breed,name:o.name,colors:o.colors,stats:o.stats,bond:o.bond||0,src:o.src,wings:breed==='pegasus',ability:breed==='pegasus'?'fly':null,...(o.extra||{})};s.horses.push(h);run('grantHorse',s,h,o);return h;}},
  ranchSys:{setRideIdx:i=>{ride=i;}},input:{blocked:()=>false},riding:{lock:(id,on)=>on?locks.add(id):locks.delete(id),releaseAll(){}},cam:{isFree:()=>false},ui:{nameDialog:o=>{G.dialog=o;},action(){}},course:{get:()=>course,drillActive:()=>false},quest:{STORY:[{label:'a'},{label:'Visit Loon Lake'},{label:'b'}],storyIdx:()=>parse().story?.idx||0},
  onFoot:{get on(){return P.onFoot;},get height(){return P.onFoot?floor(P.pos.x,P.pos.z):null;},walker:()=>walker,waterAt:water,horse:()=>parked,dismount(){if(P.onFoot)return false;parked={x:P.pos.x,z:P.pos.z,heading:P.heading,group:null};P.pos.x+=1;P.onFoot=true;walker=new T.Group();scene.add(walker);return true;},mount(o){if(!P.onFoot)return false;if(parked&&!o?.here){P.pos.x=parked.x;P.pos.z=parked.z;}P.onFoot=false;parked=null;walker?.removeFromParent();walker=null;return true;},callHorse(up){if(!parked)return;parked.t=2;parked.up=up;}},
  world:{groundH:ground,terrainH:ground,colliders,walls,things,npcList:[['rook',26,22],['wren',-11,-15.8],['june',9,-9]].map(([id,x,z])=>{const g=new T.Group();g.position.set(x,ground(x,z),z);scene.add(g);return {def:{id},g};}),mapMarkers:[],miniMarkers:[],mats:{plankBrownMat:new T.MeshStandardMaterial()},loonLake:{waterAt:water},followCamera:{resolve:(a,e,o)=>o.copy(e),register(){}},solidWorld:null,addThing:t=>things.push(t),buildDecorMesh:()=>new T.Mesh(new T.BoxGeometry(1.1,.7,.7),new T.MeshStandardMaterial()),riverZ:x=>120+45*Math.sin(.012*x),riverLevel:x=>floor(x,120+45*Math.sin(.012*x))},
  on:(n,f)=>(hooks[n]=hooks[n]||[]).push(f),run,airSchool:null,worldPkg:{vehicle:()=>vehicle}};
 const fly=el();fly.click=()=>{const h=horses()[ride];if(P.onFoot||!h?.wings||run('activityGate','flight'))return;P.flying=!P.flying;P.landing=false;if(P.flying)P.flyAlt=Math.max(P.y,.5);};globalThis.matchMedia??=()=>({matches:false});globalThis.MutationObserver??=class{observe(){}};
 let t=0,frames=0;const fake={G,T,P,keys,hooks,toasts,colliders,locks,get save(){return JSON.parse(store);},set save(s){store=JSON.stringify(s);},get text(){return store;},get granted(){return granted;},get time(){return t;},get weather(){return day.mode;},get dayT(){return dayT;},set course(c){course=c;},set vehicle(v){vehicle=v;},
  step(d=dt){
   t+=d;const locked=locks.size>0,flying=P.flying,R={target:locked?0:keys.fwd?(P.onFoot?(keys.run?5.5:1.45):keys.run?11:4.8):0,acMul:1,agMul:1,jpMul:1,jumpMul:1,noJump:locked,back:false,fwd:keys.fwd&&!locked,gallop:keys.run,jump:keys.up&&!locked,drain:1,regen:1,spMul:1,HS:{speed:8,agility:8},PM:{}};
   P.turnSm=locked?0:keys.turn;run('ride',R,d);if(locks.size>0)R.target=0;
   P.speed+=(R.target-P.speed)*(1-Math.exp(-d*(R.target>P.speed?1.7*R.acMul:2.8)));if(Math.abs(P.speed)<.05&&!R.target)P.speed=0;P.heading+=d*P.turnSm*1.7;P.pos.x+=Math.sin(P.heading)*P.speed*d;P.pos.z+=Math.cos(P.heading)*P.speed*d;
   if(P.flying){const climb=P.landing?-1:(keys.up?1:0)-(keys.down?1:0);P.climbInput=climb;P.flyAlt=P.landing?0:Math.max(0,Math.min(42,P.flyAlt+climb*16*d));P.y+=(P.flyAlt-P.y)*Math.min(1,d*2.4);if(P.flyAlt<.35&&P.y<.5){P.flying=false;P.landing=false;P.y=0;}}
   for(const w of WALLS){const x=P.pos.x,z=P.pos.z,ex=w[2]-w[0],ez=w[3]-w[1],q=Math.max(0,Math.min(1,((x-w[0])*ex+(z-w[1])*ez)/(ex*ex+ez*ez||1))),dx=x-w[0]-ex*q,dz=z-w[1]-ez*q,l=Math.hypot(dx,dz),r=P.onFoot?.4:.9;if(l<r&&l>1e-6&&!(P.y>1.2)){P.pos.x=w[0]+ex*q+dx/l*r;P.pos.z=w[1]+ez*q+dz/l*r;}}
  if(!(P.y>1.2))for(const [cx,cz,r0]of FENCES.posts){const dx=P.pos.x-cx,dz=P.pos.z-cz,l=Math.hypot(dx,dz),r=r0+(P.onFoot?.3:.9);if(l<r&&l>1e-6){P.pos.x=cx+dx/l*r;P.pos.z=cz+dz/l*r;}}
  for(const c of colliders){const dx=P.pos.x-c.x,dz=P.pos.z-c.z,l=Math.hypot(dx,dz),r=c.r+(P.onFoot?.3:.9);if(l<r&&l>1e-6){P.pos.x=c.x+dx/l*r;P.pos.z=c.z+dz/l*r;}}
   if(P.onFoot&&walker)walker.position.set(P.pos.x,floor(P.pos.x,P.pos.z),P.pos.z);if(parked?.t){parked.t-=d;if(parked.t<=0){parked.x=P.pos.x+1.5;parked.z=P.pos.z;const up=parked.up;parked.t=0;if(up)G.onFoot.mount();}}
   run('tick',d,t);
   camera.position.set(P.pos.x-Math.sin(P.heading)*5,ground(P.pos.x,P.pos.z)+P.y+2.2,P.pos.z-Math.cos(P.heading)*5);camera.lookAt(P.pos.x,ground(P.pos.x,P.pos.z)+P.y+1.4,P.pos.z);run('camera',{dt:d});camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
   dayT=(dayT+d/480)%1;
  },
  /** Frames, with room for the promises between them. */
  async play(sec,each=null){for(let n=Math.round(sec/dt);n>0;n--){if(each?.(fake)===true)return true;fake.step();if(++frames%12)for(let i=0;i<6;i++)await null;else await new Promise(r=>setImmediate(r));}return false;}
 };
 return fake;
}
/* The tale asks for pictures and bodies that are not here; it goes on without them. */
const warn=console.warn;console.warn=(...a)=>{if(/THREE.Material|Tale foal/.test(String(a[0])))return;warn(...a);};
/** Everything the tale fetches on its way, fetched beforehand: here a second of play is over in a blink. */
export async function warmTale(){for(const m of ['foal-tale-director.mjs?v=foal-tale-1','marsh-dressing.js?v=marsh-dressing-1','foal-tale-mirror.mjs?v=foal-tale-1','air-school-rules.mjs?v=air-school-1','air-school-courses.mjs?v=air-school-1','air-school/flight.mjs?v=air-school-1','air-school/hud.mjs?v=air-school-1','sky-herd.mjs?v=air-school-1','air-school/bodies.mjs?v=air-school-1'])await import('../assets/'+m);}
