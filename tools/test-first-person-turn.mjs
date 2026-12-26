// First person in a flying trick: the view goes round with the animal. The numbers of assets/first-person-turn.mjs, and the
// game's own lines (the trick in ranch3d.html, the camera in features/course-engine.js) run on them without a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import * as F from '../assets/first-person-turn.mjs';
import {createAirMoves,makeAirTrick,AIR_TRICKS} from '../assets/air-tricks.mjs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,'not found: '+a);return s.slice(i,j);};
const TRICK=cut(read('ranch3d.html'),' const eyesToo=player.trick',' updateCollectionTack(RIG,dt)');
const EYES=cut(read('assets/features/course-engine.js'),' const FP={on:false',' /* ---------------------------------------------------------------- events + gate');
const DEG=180/Math.PI,seeds=n=>{let r=n;return ()=>{r=r*48271%2147483647;return r/2147483647;};};

/* A small game round the real lines: an animal that flies, a camera, and nothing else. */
function game({fps=60,air=true,spin,motion,asks=false,speed=13,ground=()=>0,trees=[],water=null,high=20,vr=false,dragon=false}={}){
 const hooks={},told=[],save={a11y:{motion:!!motion,...(spin===undefined?{}:{spin})},flags:{}},player={trick:null,y:high,flyAlt:high,speed,heading:.7,phase:0,flying:true,pos:new THREE.Vector3(3,0,-5),mesh:new THREE.Group(),rider:null};
 player.mesh.rotation.order='YXZ';const camera=new THREE.PerspectiveCamera(66,1.6,.1,5000),airMoves=createAirMoves(),RIG={nativeOwnEyes:true,nativeFantasy:{pair:air?[1,1]:null,...(dragon?{airborne:.98}:{})}};
 const W={groundH:ground,forestPoints:trees},G={camera,course:{},renderer:{domElement:{},xr:{isPresenting:vr}},cam:{isFree:()=>false},onFoot:{waterAt:(x,z)=>water==null?null:{surface:water}},on:(n,f)=>(hooks[n]=hooks[n]||[]).push(f),save:{fresh:()=>save,sync:f=>f(save),flag:(s,n)=>s.flags[n]?false:(s.flags[n]=1,true)}};
 const body={classList:{toggle(){}}},P={THREE,G,W,player,rig:()=>RIG,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),toast:(m,next)=>{told.push(m);if(next)(told.first??=[]).push(m);},document:{body},addEventListener(){},globalThis:{matchMedia:()=>({matches:asks})},...F};
 const FP=new Function(...Object.keys(P),EYES+'\nreturn {FP,setFP,TURN,SPIN};')(...Object.values(P));
 const turn=new Function('player','G','RIG','airMoves','inVR','_airA','_airB','_airP','dt',TRICK);const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),q=new THREE.Quaternion();
 const g={player,camera,save,told,FP,RIG,G,hooks,calm:{p:new THREE.Vector3(),q:new THREE.Quaternion()},steer:0,climb:0,t:0,
  start(type,o={}){player.trick=air?makeAirTrick(type,{random:seeds(o.seed||77),dir:o.dir}):{type,t:0,dur:type==='spin'?.62:type==='flip'?.95:.55,dir:o.dir||1};},
  step(dt=1/fps){
   for(const f of hooks.ride)f({},dt);g.t+=dt;player.phase+=player.speed*dt*1.1;player.heading+=g.steer*dt;player.flyAlt=Math.max(0,Math.min(42,player.flyAlt+g.climb*16*dt));{const was=player.y;player.y+=(player.flyAlt-player.y)*Math.min(1,dt*2.4);if(player.trick?.air&&player.y<1.6)player.y=Math.max(player.y,Math.min(1.6,was+5*dt));}
   player.pos.x+=Math.sin(player.heading)*player.speed*dt;player.pos.z+=Math.cos(player.heading)*player.speed*dt;if(player.trick?.air)player.trick.t+=dt;airMoves.step(dt,{trick:player.trick,flying:player.flying,climb:g.climb,altitudeM:player.y});
   const m=player.mesh;m.position.set(player.pos.x,ground(player.pos.x,player.pos.z)+player.y+airMoves.air.lift,player.pos.z);m.rotation.y=player.heading;
   m.rotation.x=(g.pitch=(g.pitch||0)+(g.climb*-.2-(g.pitch||0))*Math.min(1,dt*6));m.rotation.z=(g.bank=(g.bank||0)+(-g.steer*.25-(g.bank||0))*Math.min(1,dt*5));
   g.calm.p.copy(m.position);g.calm.q.copy(m.quaternion);turn(player,G,RIG,airMoves,vr,A,B,C,dt);
   if(!vr)if(!G.cam.isFree())for(const f of hooks.camera)f({dt,sp:Math.abs(player.speed)});
   camera.updateMatrixWorld(true);m.updateMatrixWorld(true);return g;
  },
  run(s,dt=1/fps){for(let i=0;i<Math.round(s/dt);i++)g.step(dt);return g;},
  /** a point of the animal (here: its neck) in the picture: left-right, up-down, depth */
  neck(p=[0,1.95,.75]){return new THREE.Vector3(...p).applyMatrix4(player.mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);},
  up(){return new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);},
  look(){return new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);},
 };
 FP.setFP(true);g.run(4);return g;
}
/** films a trick: every frame's view, neck and how far the view turned and moved since the last one (its flight taken out) */
function film(g,type,o={}){
 g.start(type,o);const out=[],was={q:g.camera.quaternion.clone(),p:g.camera.position.clone(),e:g.calm.p.clone()};let n=0;
 do{g.step(...(o.dt?[o.dt]:[]));const q=g.camera.quaternion,d=was.q.angleTo(q)*DEG,rel=g.camera.position.clone().sub(g.calm.p),old=was.p.clone().sub(was.e);
  out.push({t:g.player.trick?.t??Infinity,turned:d,moved:rel.distanceTo(old),neck:g.neck(),up:g.up(),look:g.look(),y:g.camera.position.y,running:!!g.player.trick});was.q.copy(q);was.p.copy(g.camera.position);was.e.copy(g.calm.p);n++;
 }while(g.player.trick||(o.after&&n<out.filter(f=>f.running).length+o.after));return out;
}
const NUMBERS=[];process.on('exit',()=>{if(process.env.SHOW)for(const n of NUMBERS)console.log(n.join(' | '));});
const level=v=>Math.acos(Math.min(1,v.y))*DEG;

test('who gets the turning view: her own choice first, then nobody who asked for calm',()=>{
 assert.equal(F.wantsTurn(undefined),true);assert.equal(F.wantsTurn({}),true);assert.equal(F.wantsTurn({motion:true}),false);assert.equal(F.wantsTurn({},true),false);
 assert.equal(F.wantsTurn({motion:true,spin:true},true),true);assert.equal(F.wantsTurn({spin:false}),false);
});
for(const air of [true,false])for(const type of Object.keys(AIR_TRICKS))test((air?'winged ':'without wings ')+type+': goes round exactly once, left and right, level before and after, the neck stands still',()=>{
 for(const fps of [60,30,12])for(const dir of [1,-1]){
  const g=game({fps,air}),before={up:g.up(),look:g.look(),neck:g.neck()},list=film(g,type,{dir,after:Math.ceil(fps*.6)}),name=type+' '+fps+' '+dir;
  // one whole turn about the trick's own axis, the right way round
  let sum=0;const axis=type==='roll'?[0,0,1]:type==='spin'?[0,1,0]:[1,0,0],a=new THREE.Vector3(...axis).applyQuaternion(g.calm.q);
  {const h=game({fps,air});h.start(type,{dir});const was=h.camera.quaternion.clone(),d=new THREE.Quaternion();do{h.step();d.copy(h.camera.quaternion).multiply(was.conjugate());if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const s=2*Math.atan2(Math.hypot(d.x,d.y,d.z),d.w),l=Math.hypot(d.x,d.y,d.z)||1;sum+=s*(d.x*a.x+d.y*a.y+d.z*a.z)/l;was.copy(h.camera.quaternion);}while(h.player.trick);}
  assert.ok(Math.abs(sum*DEG-360*dir)<.5,name+' goes round '+(sum*DEG).toFixed(2));
  assert.ok(level(list.at(-1).up)-level(before.up)<.05,name+' ends level');assert.ok(list.at(-1).look.angleTo(before.look)*DEG<.2,name+' looks ahead again');
  // what is seen of the animal does not move: it never rocks more than in ordinary flight, and hardly at all once the bobbing has died away
  let far=0,usual=0,last=null;{const h=game({fps,air});for(let i=0;i<fps*2;i++){const n=h.step().neck();if(last)usual=Math.max(usual,n.angleTo(last)*DEG);last=n;}}
  for(let i=1;i<list.length;i++){const f=list[i],step=f.neck.angleTo(list[i-1].neck)*DEG,quiet=f.running&&f.t>.2;if(quiet)far=Math.max(far,f.neck.angleTo(list.find(f=>f.t>.2).neck)*DEG);
   assert.ok(step<(quiet?.6/fps*(fps===12?2:6):usual*1.3+.05),name+' the neck jerks '+step.toFixed(2)+' degrees at '+f.t.toFixed(2)+', in ordinary flight '+usual.toFixed(2));}
  NUMBERS.push([(air?'winged ':'wingless ')+name,'neck a frame, ordinary '+usual.toFixed(2),'wanders '+far.toFixed(2)]);assert.ok(far<1.2,name+' the neck wanders '+far.toFixed(2));
  // no jump: never more than the trick itself turns in that time, gently at both ends
  const most=Math.max(...list.map(f=>f.turned)),run=list.filter(f=>f.running),fast=air?2.05*360/((AIR_TRICKS[type].turn[1]-AIR_TRICKS[type].turn[0])):2.05*360/{roll:.55,spin:.62,flip:.95}[type];
  assert.ok(most<fast/fps+.5,name+' '+most.toFixed(1)+' degrees in one frame');{const at=[list[0],list.filter(f=>f.running).reduce((a,b)=>b.turned>a.turned?b:a),list[run.length-1],list[run.length]];NUMBERS.push([name,'first/most/last/after '+at.map(f=>f.turned.toFixed(2)+'° '+(f.moved*100).toFixed(1)+'cm').join('  ')]);}
  if(air){assert.ok(list[0].turned<(fps===12?7:3),name+' starts with '+list[0].turned.toFixed(2));const end=list[run.length];assert.ok(end.turned<(fps===12?4:2),name+' ends with '+end.turned.toFixed(2));for(const f of list.slice(run.length+1))assert.ok(f.turned<.3&&f.moved<.075,name+' settles in a jump');}
 }
});
test('out of a turn, a climb and a dive, with the next trick at once, and with frames of uneven length',()=>{
 for(const [steer,climb] of [[1.2,0],[-1.2,1],[.6,-1],[0,1]])for(const fps of [60,12])for(const type of ['roll','flip','spin']){
  const g=game({fps,high:30});let usual=0,p=g.neck();const see=n=>{for(let i=0;i<n;i++){g.step();const a=g.neck();usual=Math.max(usual,a.angleTo(p)*DEG);p=a;}};see(fps);g.steer=steer;g.climb=climb;see(Math.round(fps*.6));const was=g.neck();let last=was.clone(),q=g.camera.quaternion.clone();
  for(let n=0;n<3;n++){g.start(type,{dir:n%2?1:-1,seed:n*31+5});let i=0;do{g.step();const a=g.neck(),t=q.angleTo(g.camera.quaternion)*DEG;assert.ok(a.angleTo(last)*DEG<usual*1.3+.1,type+' neck '+(a.angleTo(last)*DEG).toFixed(2)+', in ordinary flight '+usual.toFixed(2)+' '+[fps,steer,climb,n,i]);if(i++===0)assert.ok(t<(fps===60?3:11),type+' begins with '+t.toFixed(1));last=a.clone();q.copy(g.camera.quaternion);}while(g.player.trick);}
  g.step();assert.ok(q.angleTo(g.camera.quaternion)*DEG<(fps===60?2:8));assert.ok(level(g.up())<4,'level again');
 }
 const g=game({}),r=seeds(9);let last=g.neck(),usual=0,most=0;const next=()=>{g.step(r()<.5?1/60:1/20);const a=g.neck(),d=a.angleTo(last)*DEG;last=a.clone();return d;};
 for(let i=0;i<80;i++)usual=Math.max(usual,next());g.start('roll');while(g.player.trick){const d=next();if(g.player.trick?.t>.3)most=Math.max(most,d);}
 assert.ok(most<.25&&most<usual*.3,'uneven frames rock the neck '+most.toFixed(2)+', in ordinary flight '+usual.toFixed(2));NUMBERS.push(['uneven frames, neck a frame: ordinary '+usual.toFixed(2)+', in the trick '+most.toFixed(2)]);
});
test('the eye goes nowhere the trick has no room for: over the ground, water and trees it turns about itself',()=>{
 const low=(o,type='roll')=>{const g=game(o),e=[];g.start(type);do{g.step();e.push(g.camera.position.clone());}while(g.player.trick);return {g,e};};
 for(const type of ['roll','flip','spin'])for(const high of [.2,1.6,3,30])for(const air of [true,false]){const {g,e}=low({high,air},type);for(const p of e)assert.ok(p.y>.45,type+' '+high+' '+air+': '+p.y.toFixed(2)+' m over the ground');}
 {const {e}=low({high:3,water:2.4});for(const p of e)assert.ok(p.y>2.75,'over the water '+p.y.toFixed(2));}
 {const free=low({high:7}).g,trees=[],oak=game({high:7,trees});trees.push({x:oak.player.pos.x+Math.sin(.7)*6+1,z:oak.player.pos.z+Math.cos(.7)*6,s:1.1});const tree=(film(oak,'roll'),oak);assert.equal(free.FP.TURN.state.near,0);assert.equal(tree.FP.TURN.state.near,1);}
 // something turns up in the middle of it: the eye slides out of the way, it does not jump
 {const g=game({high:7});g.start('flip');let was=null,most=0;do{if(g.player.trick.t>.6&&!g.FP.TURN.state.want)g.FP.TURN.state.want=1;g.step();const p=g.camera.position.clone().sub(g.calm.p);if(was)most=Math.max(most,p.distanceTo(was));was=p;}while(g.player.trick);assert.ok(most<.45,'it jumps '+most.toFixed(2)+' m');}
});
test('a trick right after the horse was set down somewhere else: the eye does not trail for the whole trick',()=>{
 for(const fps of [60,12]){const g=game({fps}),was=g.neck();g.player.pos.x-=Math.sin(.7)*1.2;g.player.pos.z-=Math.cos(.7)*1.2;g.step();g.start('roll');let t=0;while(g.player.trick){g.step();t+=1/fps;if(t>.35)assert.ok(g.neck().distanceTo(was)<.35,fps+' at '+t.toFixed(2)+' still '+g.neck().distanceTo(was).toFixed(2)+' m off');}}
});
test('a dragon leans into its turns and her head leans with it: the neck stands still in a trick, and she is never thrown about when the turning view is off',()=>{
 for(const steer of [0,1.2,-1.2])for(const type of ['roll','flip','spin'])for(const dir of [1,-1]){
  const g=game({dragon:true,high:30});g.steer=steer;g.run(1.5);let usual=0,p=g.neck();for(let i=0;i<60;i++){g.step();const a=g.neck();usual=Math.max(usual,a.angleTo(p)*DEG);p=a;}
  const off=()=>new THREE.Vector3(...[0,2.25,-.55]).applyMatrix4(g.player.mesh.matrixWorld).distanceTo(g.camera.position),calm=off();let last=g.neck();g.start(type,{dir});
  do{g.step();const a=g.neck();assert.ok(a.angleTo(last)*DEG<usual*1.3+.1,type+' '+steer+': the neck jerks '+(a.angleTo(last)*DEG).toFixed(2));assert.ok(Math.abs(off()-calm)<.25,type+' '+steer+': her eyes leave the saddle by '+(off()-calm).toFixed(2));last=a;}while(g.player.trick);
  for(let i=0;i<40;i++){g.step();const a=g.neck();assert.ok(a.angleTo(last)*DEG<usual*1.3+.1,'and after it');last=a;}
  const still=game({dragon:true,high:30,spin:false});still.steer=steer;still.run(2.5);const at=()=>still.camera.position.clone().sub(still.calm.p).applyAxisAngle(new THREE.Vector3(0,1,0),-still.player.heading),was=at();still.start(type,{dir});
  do{still.step();assert.ok(at().distanceTo(was)<.12,type+' '+steer+': with the switch off the eye goes '+at().distanceTo(was).toFixed(2)+' m');}while(still.player.trick);
 }
});
test('switched off, in a headset or with less motion asked for, everything is as it was',()=>{
 for(const o of [{spin:false},{motion:true},{asks:true}])for(const type of ['roll','spin','flip']){const g=game(o),list=film(g,type,{dir:1});for(const f of list){assert.ok(level(f.up)<3.2,'the horizon tips');}assert.equal(g.FP.SPIN.shown,false);assert.equal(g.told.length,1);}
 const v=game({vr:true});v.start('roll');v.step();assert.equal(v.FP.SPIN.fresh,false);
});
test('the friendly line comes with the first turning trick of a save and never again',()=>{
 const g=game({});film(g,'roll');film(g,'flip');const lines=g.told.filter(m=>/Dizzy/.test(m));assert.equal(lines.length,1);g.FP.setFP(false);g.FP.setFP(true);film(g,'roll');assert.equal(g.told.filter(m=>/Dizzy/.test(m)).length,1);
 assert.equal(g.save.flags['seen-spin-along'],1);
});
test('the switch pressed in the middle of a trick: this one is flown to its end as it began, the next one asks again',()=>{
 for(const fps of [60,30,12])for(const from of [true,false]){
  const g=game({fps,spin:from}),same=film(game({fps,spin:from}),'roll',{dir:1,after:10});g.start('roll',{dir:1});let i=0,q=g.camera.quaternion.clone(),tips=0;
  do{if(g.player.trick?.t>.5&&g.save.a11y.spin===from){g.save.a11y.spin=!from;for(const f of g.hooks.a11y)f(g.save.a11y);}g.step();tips=Math.max(tips,level(g.up()));const t=q.angleTo(g.camera.quaternion)*DEG;assert.ok(Math.abs(t-same[i].turned)<1e-6,'frame '+i+' turns '+t.toFixed(2)+' instead of '+same[i].turned.toFixed(2));q.copy(g.camera.quaternion);i++;}while(g.player.trick);
  assert.equal(g.save.a11y.spin,!from);assert.equal(tips>90,from);const next=film(g,'roll',{dir:1});assert.equal(Math.max(...next.map(f=>level(f.up)))>90,!from,'the next trick');
 }
});
test('photo mode in the middle of a trick begins outside, with the whole animal and its rider in the picture',()=>{
 for(const type of ['roll','flip','spin'])for(const at of [.35,.55,.7,.95]){
  const g=game({}),pos=new THREE.Vector3(),d=new THREE.Vector3();g.player.rider={g:{visible:true}};g.step();assert.equal(g.player.rider.g.visible,false);assert.equal(g.G.course.watchFrom(pos,d),false,'in ordinary flight it begins as ever');
  g.start(type);while(g.player.trick.t<at)g.step();assert.equal(g.G.course.watchFrom(pos,d),true);assert.equal(g.player.rider.g.visible,true);
  const far=pos.distanceTo(d);assert.ok(far>5&&far<7,'as near as '+far.toFixed(1)+' m');assert.ok(pos.y>d.y+1);const look=d.clone().sub(pos).normalize(),ahead=new THREE.Vector3(Math.sin(g.player.heading),0,Math.cos(g.player.heading));assert.ok(look.dot(ahead)>.6,'from behind');
  // it goes on turning about its middle, in front of the camera that stands still
  g.G.cam.isFree=()=>true;const mid=()=>new THREE.Vector3(0,1.28,0).applyMatrix4(g.player.mesh.matrixWorld).sub(new THREE.Vector3(0,1.28,0).applyQuaternion(g.calm.q).add(g.calm.p)).length();while(g.player.trick){g.step();assert.ok(mid()<1e-6,'its middle wanders '+mid().toFixed(2));}
  assert.equal(g.player.rider.g.visible,true);g.G.cam.isFree=()=>false;g.run(.5);assert.equal(g.player.rider.g.visible,false,'back in first person');assert.ok(level(g.up())<3.2);assert.equal(g.G.course.watched(g.player.mesh),null);
 }
});
test('the friendly line goes in front of the messages that wait',()=>{
 const g=game({});film(g,'roll');assert.equal(g.told.first.length,1);assert.match(g.told.first[0],/Dizzy/);
 const shown=[],timers=[],P={document:{createElement:()=>({classList:{add(){}},remove(){}})},$:()=>({replaceChildren:t=>shown.push(t.textContent)}),setTimeout:f=>timers.push(f),window:{},touchWords:t=>t};
 const toast=new Function(...Object.keys(P),cut(read('ranch3d.html'),'const toastQueue=[]','/* ================= tiny sounds')+'\nreturn toast;')(...Object.values(P));
 for(const m of ['one','two','three'])toast(m);toast('dizzy',true);for(let i=0;i<20&&timers.length;i++)timers.shift()();assert.deepEqual(shown,['one','dizzy','two','three']);
});
test('the mirror picture in the water fades out before the view outruns it, and comes back softly',()=>{
 const camera=new THREE.PerspectiveCamera();const make=()=>new Function('camera','let away=0,seenAt=0;'+cut(read('assets/water-reflections.js'),'  function fadeAway','  return {\n    state')+'return fadeAway;')(camera);
 for(const [axis,type] of [[[0,0,1],'roll'],[[1,0,0],'flip'],[[0,1,0],'spin']]){
  const fade=make(),level=new THREE.Quaternion().setFromEuler(new THREE.Euler(.1,.7,0)),moves=createAirMoves(),trick=makeAirTrick(type,{random:seeds(77)});let now=0,last=0,behind=0,most=0;const past=[];
  assert.equal(fade(now),0);do{trick.t+=1/60;now+=1000/60;moves.step(1/60,{trick,flying:true,altitudeM:20});camera.userData.level=level;camera.quaternion.setFromAxisAngle(new THREE.Vector3(...axis),moves.air.angle+moves.air.swing).multiply(level);past.push(camera.quaternion.clone());
   const a=fade(now),old=past[Math.max(0,past.length-5)];behind=Math.max(behind,old.angleTo(camera.quaternion)*DEG*(1-a));if(a<last)most=Math.max(most,last-a);last=a;if(camera.quaternion.angleTo(level)*DEG>12)assert.equal(a,1);}while(trick.t<trick.dur);
  assert.ok(behind<8,type+': a picture '+behind.toFixed(1)+' degrees behind');assert.ok(most<.06,'it comes back in a jump');camera.userData.level=null;for(let i=0;i<25;i++)fade(now+=1000/60);assert.equal(fade(now),0);
 }
});
