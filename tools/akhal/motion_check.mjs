/* node tools/akhal/motion_check.mjs [breed] - plays the movements with the game's own gait code, moves the horse over the
 * ground as the player does, and measures what a sharp eye would see: hooves that slide (cm for each time a hoof stands),
 * hooves under the ground (mm), jerks (greatest change of speed of the head and the seat between two pictures), and the
 * angle of the neck above level. 60 pictures a second, without a picture. */
import {build,THREE} from './game.mjs';import {fileURLToPath} from 'node:url';
const FEET={FL:'DEF-fore_hoofL',FR:'DEF-fore_hoofR',HL:'DEF-hind_hoofL',HR:'DEF-hind_hoofR'};
export async function stage(key='akhal'){
 // Pictures are not needed: every one is there at once, and empty.
 document.createElementNS=()=>{const on={},img={style:{},width:4,height:4,addEventListener(n,f){on[n]=f;},removeEventListener(){}};Object.defineProperty(img,'src',{set(){setTimeout(()=>on.load?.call(img),0);}});return img;};
 const g=await build(key),{inst,mount}=g,skin=inst.skin,sk=skin.skeleton,at=skin.geometry.attributes,index=n=>sk.bones.findIndex(b=>b.name===n),v=new THREE.Vector3();
 // The points of each sole, in the frame of its hoof bone, read while he stands still.
 inst.heroMotion.update(0);mount.updateMatrixWorld(true);
 const soles=Object.fromEntries(Object.entries(FEET).map(([f,n])=>{const j=index(n),out=[];if(j<0)throw Error('no bone '+n);for(let i=0;i<at.position.count;i++){let w=0;for(let c=0;c<4;c++)if(at.skinIndex.getComponent(i,c)===j)w+=at.skinWeight.getComponent(i,c);if(w<.6)continue;v.fromBufferAttribute(at.position,i).applyMatrix4(skin.bindMatrix).applyMatrix4(sk.boneInverses[j]);out.push(v.clone());}return [f,{bone:sk.bones[j],all:out}];}));
 const low=Math.min(...Object.values(soles).flatMap(s=>s.all.map(p=>p.clone().applyMatrix4(s.bone.matrixWorld).y)));
 for(const s of Object.values(soles)){const h=s.all.map(p=>p.clone().applyMatrix4(s.bone.matrixWorld).y);const floor=Math.min(...h);s.p=s.all.filter((_,i)=>h[i]<floor+.010);}
 // Four places of the neck as tools/akhal/angles.py measures it: crest, throat, withers, chest.
 const inRoot=new THREE.Matrix4().copy(inst.nativeRoot.matrixWorld).invert(),all=[];for(let i=0;i<at.position.count;i++){skin.getVertexPosition(i,v);all.push(v.clone().applyMatrix4(skin.matrixWorld).applyMatrix4(inRoot));}
 const marks=[[1.84,.80],[1.63,1.075],[1.59,.55],[1.25,.95]].map(([y,z])=>{let k=0,d=9;all.forEach((q,i)=>{const e=(q.y-y)**2+(q.z-z)**2+9*q.x*q.x;if(e<d){d=e;k=i;}});return k;});
 const neck=()=>{const [a,b,c,d]=marks.map(i=>skin.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(skin.matrixWorld));a.add(b).sub(c).sub(d);return Math.atan2(a.y,Math.hypot(a.x,a.z))*180/Math.PI;};
 return {...g,soles,low,neck,bone:n=>sk.bones[index(n)]};
}
/** the player's horse for `seconds`; how(t) gives {speed, yaw, turn, reverse, jump, action} */
export function ride(st,how,seconds,{warm=1.5,dt=1/60}={}){
 const {inst,mount,hero,soles,low}=st,feet=Object.fromEntries(Object.keys(soles).map(f=>[f,{on:null,slides:[],deep:0,was:null,downs:[]}])),head=st.bone('DEF-head'),seat=st.bone('DEF-spine_02'),p=new THREE.Vector3(),old={};let t=-warm,jerk={head:0,seat:0},angles=[],n=0,heading=mount.rotation.y,modes=new Set();
 while(t<seconds){const s=how(Math.max(0,t));if(s.jump&&!old.jump)hero.startGameHeroJump(inst,{});old.jump=s.jump;if(s.action&&old.action!==s.action)inst.heroMotion.startAction(s.action);old.action=s.action;
  const v=(s.speed||0)*(s.reverse?-1:1);heading+=(s.yaw||0)*dt;mount.rotation.y=heading;mount.position.x+=Math.sin(heading)*v*dt;mount.position.z+=Math.cos(heading)*v*dt;
  inst.nativeReverse=!!s.reverse;inst.nativeRequestedGait=s.gait||null;hero.tickGameHero(inst,s.speed||0,dt,s.turn??Math.max(-1,Math.min(1,(s.yaw||0)/.58)));mount.position.y=inst.heroJumpExtra||0;mount.updateMatrixWorld(true);t+=dt;if(t<0)continue;n++;modes.add(inst.heroMotion.mode);
  for(const [f,s]of Object.entries(soles)){const w=s.p.map(a=>a.clone().applyMatrix4(s.bone.matrixWorld)),o=feet[f],y=Math.min(...w.map(a=>a.y))-low;o.deep=Math.min(o.deep,y);
   // Sliding: the points that touch the ground in this picture and in the one before.
   if(o.was){const both=w.map((a,i)=>[a,o.was[i]]).filter(([a,b])=>a.y-low<.0045&&b.y-low<.0045);if(both.length){let d=0,dx=0,dz=0;for(const [a,b]of both){dx+=(a.x-b.x)/both.length;dz+=(a.z-b.z)/both.length;}d=Math.hypot(dx,dz);if(!o.on)o.on={path:0,x:0,z:0,n:0,at:t};o.on.path+=d;o.on.x+=dx;o.on.z+=dz;o.on.n++;}else if(o.on){if(o.on.n>2)o.slides.push({cm:Math.hypot(o.on.x,o.on.z)*100,path:o.on.path*100,n:o.on.n,at:o.on.at});o.on=null;}}
   o.was=w;}
  for(const [k,b]of [['head',head],['seat',seat]]){b.getWorldPosition(p);p.sub(mount.position).applyAxisAngle(new THREE.Vector3(0,1,0),-heading);const a=old[k];if(a){const vel=p.clone().sub(a.p).divideScalar(dt);if(a.v)jerk[k]=Math.max(jerk[k],vel.clone().sub(a.v).length());old[k]={p:p.clone(),v:vel};}else old[k]={p:p.clone()};}
  angles.push(st.neck());}
 const slides=Object.values(feet).flatMap(o=>o.slides);const sorted=slides.map(s=>s.cm).sort((a,b)=>a-b);
 return {feet,slides,mean:sorted.reduce((a,b)=>a+b,0)/Math.max(1,sorted.length),worst:sorted.at(-1)||0,deep:Math.min(...Object.values(feet).map(o=>o.deep))*1000,jerk,neck:[Math.min(...angles),angles.reduce((a,b)=>a+b,0)/angles.length,Math.max(...angles)],modes:[...modes],steps:slides.length};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const st=await stage(process.argv[2]||'akhal'),f=(v,d=1)=>v.toFixed(d),say=(name,r)=>console.log(name.padEnd(26),r.modes.join('+').padEnd(12),'slide cm a step: mean',f(r.mean),'worst',f(r.worst),'| under ground mm',f(-r.deep,0),'| jerk m/s head',f(r.jerk.head,2),'seat',f(r.jerk.seat,2),'| neck',r.neck.map(v=>f(v,0)).join('/'),'| rate',f(st.inst.heroRate,2));
 console.log('lowest point standing',f(st.low*1000,1),'mm');
 say('stand',ride(st,()=>({speed:0}),16));
 for(const [gait,list]of Object.entries({walk:[.3,.6,1,1.4,2,2.6],trot:[2.6,3.4,4.2,5.5],canter:[5,6.2,7.5,10],gallop:[9,12,15,20]}))for(const v of list)say(gait+' '+v,ride(st,()=>({speed:v,gait:gait==='canter'?'canterLeft':gait==='gallop'?'gallopLeft':gait}),4));
 say('canter right 7',ride(st,()=>({speed:7,turn:-.5,gait:'canterLeft'}),4));say('gallop right 14',ride(st,()=>({speed:14,turn:-.5,gait:'gallopLeft'}),4));
 for(const y of [.58,-.58,.25])say('turn on the spot '+y,ride(st,()=>({speed:0,yaw:y}),6));for(const v of [.5,1,1.6])say('back '+v,ride(st,()=>({speed:v,reverse:true}),5));
 say('walk 1.5 turning .7',ride(st,()=>({speed:1.5,yaw:.7}),5));say('trot 4 turning .8',ride(st,()=>({speed:4,yaw:.8,gait:'trot'}),5));
 say('from 0 to 15 in 6 s',ride(st,t=>({speed:Math.min(15,t*2.5)}),6.5,{warm:.1}));say('from 15 to 0 in 4 s',ride(st,t=>({speed:Math.max(0,15-t*3.75)}),5,{warm:1}));
 say('jump from the canter',ride(st,t=>({speed:7,gait:'canterLeft',jump:t>.5&&t<.6}),3));for(const a of st.inst.heroMotion.supportedActions)say('gesture '+a,ride(st,t=>({speed:0,action:t>.1&&t<9?a:null}),9.5));
}
