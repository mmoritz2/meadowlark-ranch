/* The foal who learns to fly: one actor for whoever tells her tale.
 *
 *   const foal=createTaleFoal(G,{step:1,x,z,heading});   // there at once, seen as soon as her body has come
 *   G.on('tick',(dt,t)=>foal.update(dt,t));
 *   foal.walk({x,z}); await foal.act('sniffHand',{at:hand}); await foal.fly(path);
 *
 * She is the good horses' body and bones made small (tale-foal-body, -rig, -steps), with a pair of growing wings
 * (tale-foal-wings), and does what is written in tale-foal-acts and tale-foal-flight. Step 4 is the game's own pegasus. */
import {loadTaleBody,loadTaleGrown,dressTaleFoal,dressGrownFoal,paintWool} from './tale-foal-body.mjs?v=tale-akhal-1';
import {foalJoint} from './tale-foal-rig.mjs?v=tale-akhal-1';
import {createFoalFigure} from './tale-foal-figure.mjs?v=tale-akhal-1';
import {createAct,ACTS,ACT_NAMES,LYING} from './tale-foal-acts.mjs?v=tale-akhal-1';
import {createFoalFlight,createFoalSteering,turnTo} from './tale-foal-flight.mjs?v=tale-foal-1';
import {createWallSense,wallRadius} from './tale-foal-walls.mjs?v=tale-foal-1';
import {createTaleScarf,TALE_SCARVES} from './tale-foal-scarf.mjs?v=akhal-live-1';
export {TALE_SCARVES};
export const FOAL_STEPS=Object.freeze([
 Object.freeze({step:1,key:'tale-foal-1',withers:.96,wing:.34,plumage:'down'}),
 Object.freeze({step:2,key:'tale-foal-2',withers:1.12,wing:.52,plumage:'first'}),
 Object.freeze({step:3,key:'tale-foal-3',withers:1.38,wing:.88,plumage:'long'}),
 Object.freeze({step:4,key:'pegasus',withers:1.68,wing:1,plumage:'grown'})]);
export const TALE_COATS=Object.freeze([
 Object.freeze({id:'moon',label:'Moon',body:'#f2f5fb',mane:'#dfe7f4',mark:'none',markCol:null}),
 Object.freeze({id:'rain',label:'Rain',body:'#b9bec6',mane:'#787f8a',mark:'dapple',markCol:null}),
 Object.freeze({id:'night',label:'Night',body:'#2a2a3a',mane:'#14141c',mark:'none',markCol:null})]);
export function taleHorseTraits(coatId){const c=TALE_COATS.find(c=>c.id===coatId)||TALE_COATS[0];return {breed:'pegasus',colors:{body:c.body,mane:c.mane},mark:c.mark,markCol:c.markCol,wings:true,ability:'fly'};}
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt)),finite=(...n)=>n.every(Number.isFinite);
const specOf=step=>FOAL_STEPS[Math.max(1,Math.min(4,Math.round(step)||1))-1];
async function bodyFor(G,step){const lib=G.horse.breedModels;return step<4?loadTaleBody(lib,step):loadTaleGrown(lib);}
/** true when a step can be shown without a wait. */
export function preloadTaleFoal(G,step){return bodyFor(G,step).then(a=>!!a,e=>{console.warn('Tale foal body',step,e);return false;});}

/** The next picture comes first: making her is cut into pieces, so that no picture waits for all of them. */
const breath=()=>new Promise(go=>{const late=setTimeout(go,60);globalThis.requestAnimationFrame?.(()=>{clearTimeout(late);setTimeout(go,0);});});

export function createTaleFoal(G,{step=1,coat=null,scarf=null,x=0,z=0,heading=0,seed=7,role='foal'}={}){
 const THREE=G.THREE,W=G.world,mother=role==='mother';if(mother){step=4;coat='moon';scarf=null;}
 const root=new THREE.Group();root.name=mother?'Tale mother':'Tale foal';G.scene.add(root);
 const pos=new THREE.Vector3(),v=new THREE.Vector3(),anchors=Object.fromEntries(['muzzle','forehead','withers','back','wingL','wingR','scarf'].map(n=>{const o=new THREE.Object3D();o.name='Tale foal '+n;root.add(o);return [n,o];}));
 let spec=specOf(step),fig=null,dress=null,cloth=null,scarfId=scarf,loading=0,disposed=false,shown=true,ready=false,face=heading,speed=0,turnRate=0,clock=0,skip=0,pend=0,far=false;
 let walkTo=null,arrived=true,stuckFor=0,lastWay=9,dodge=0,held=null,over=null,flight=null,free=null,steer={turn:0,lift:0,age:9},landing=0,perch=null,lookPoint=null,lookWeight=1,wingWish=null,coverAt=null,coverSide=1,coverWeight=0,reveal={id:coat,amount:coat?1:0},cueOf='',queue=null;
 const mood={fear:0,joy:0,tired:0};
 const ground=(gx,gz)=>{if(perch&&Math.hypot(gx-perch.x,gz-perch.z)<perch.r)return perch.y;const h=W.groundH(gx,gz);return Number.isFinite(h)?h:0;};
 pos.set(x,ground(x,z),z);
 // ---- her body
 async function build(n){
  const turn=++loading,next=specOf(n);let asset;
  try{asset=await bodyFor(G,next.step);}catch(e){console.warn('Tale foal body',next.key,e);if(turn===loading&&!disposed)setTimeout(()=>{if(turn===loading&&!disposed&&!ready)build(n).catch(()=>{});},6000);return false;}
  const lost=()=>disposed||turn!==loading;if(lost())return false;
  if(next.step<4){paintWool(THREE);await breath();if(lost())return false;}
  const inst=G.horse.breedModels.instantiate(asset),drop=()=>{for(const m of inst.materials||[])m.dispose?.();return false;};await breath();if(lost())return drop();
  const d=next.step<4?dressTaleFoal({THREE,inst,step:next.step}):dressGrownFoal({THREE,inst,traits:reveal.id?taleHorseTraits(reveal.id):null});
  await breath();if(lost()){d.wings?.dispose?.();d.dispose?.();return drop();}
  const f=createFoalFigure({THREE,inst,withers:next.withers,ground,wings:d.wings,seed,heavy:mother?1:0});
  if(fig)strip();fig=f;dress=d;spec=next;root.add(f.group);f.place(pos.x,pos.y,pos.z,face);fit();if(scarfId)wear(scarfId);if(next.step===4&&reveal.id)dress.reveal?.(reveal.id,reveal.amount);
  // The card learns her before she is seen, so that she does not stop the picture.
  f.group.visible=shown;far=false;try{if(G.renderer?.compileAsync&&G.camera){const was=f.group.visible;f.group.visible=true;const p=G.renderer.compileAsync(f.group,G.camera,G.scene);f.group.visible=was;await Promise.race([p,new Promise(r=>setTimeout(r,1500))]);}}catch(e){}
  if(disposed||turn!==loading)return false;
  ready=true;return true;
 }
 function strip(){cloth?.dispose();cloth=null;for(const o of Object.values(anchors))root.add(o);dress?.dispose?.();fig?.dispose();fig=null;}
 /* The seven places others hold on to ride along on her bones. */
 function fit(){
  const rig=fig.rig,at=(name,bone,p)=>{const b=foalJoint(fig.inst.bones,bone);if(!b)return;const o=anchors[name];o.position.copy(p).applyMatrix4(fig.frame.matrixWorld);root.updateWorldMatrix(true,false);b.updateWorldMatrix(true,false);b.worldToLocal(o.position);b.add(o);o.quaternion.identity();};
  const s=spec.withers,j=n=>rig.stands(n);root.updateMatrixWorld(true);fig.inst.skin.skeleton.update();const top=(zAt,w=.05)=>{const q=fig.inst.skin.geometry.attributes.position,inv=fig.frame.matrixWorld.clone().invert();let y=0;for(let i=0;i<q.count;i+=2){fig.inst.skin.getVertexPosition(i,v).applyMatrix4(fig.inst.skin.matrixWorld).applyMatrix4(inv);if(Math.abs(v.z-zAt)<w*s&&Math.abs(v.x)<.04*s&&v.y>y)y=v.y;}return new THREE.Vector3(0,y,zAt);};
  const chest=j('spine_04_012'),back=j('spine_02_010');const nose=rig.stands('muzzle');at('muzzle','head_019',nose.clone());
  const head=j('head_019');at('forehead','head_019',head.clone().lerp(nose,.30).add(new THREE.Vector3(0,.075*s,.045*s)));
  at('withers','spine_04_012',top(chest.z-.02*s));at('back','spine_02_010',top(back.z));
  const m=dress.mount;for(const [n,side]of [['wingL',1],['wingR',-1]]){v.set(side*dress.half,0,0);m.getWorldPosition(v);v.applyMatrix4(fig.frame.matrixWorld.clone().invert());v.x=side*(dress.half||.12*s);at(n,'spine_04_012',v.clone());}
  at('scarf','neck_01_014',j('neck_01_014').lerp(j('neck_03_016'),.3));
 }
 function wear(id){cloth?.dispose();cloth=null;const c=TALE_SCARVES.find(s=>s.id===id);if(c&&fig){fig.rig.restore();cloth=createTaleScarf({THREE,inst:fig.inst,frame:fig.frame,withers:spec.withers,color:c.col,wool:dress?.wool?(spec.withers<1?.013:spec.withers<1.2?.010:.006):0});}}
 // ---- keeping clear
 const near=[];let nearAt=-9;
 function others(){                                        // posts, trees and people round her, looked up a few times a second
  if(clock-nearAt<.25)return near;nearAt=clock;near.length=0;const R=9;
  for(const c of W.colliders||[]){if(!c||c.plant===true&&c.r<.4)continue;const d=Math.hypot(c.x-pos.x,c.z-pos.z);if(d<R+c.r)near.push({x:c.x,z:c.z,r:c.r,wall:true});}
  const person=(p,r)=>{if(p&&finite(p.x,p.z)&&Math.hypot(p.x-pos.x,p.z-pos.z)<R)near.push({x:p.x,z:p.z,r,wall:false});};
  const pl=G.horse?.player;if(pl?.pos&&!(pl.flying&&pl.y>2))person(pl.pos,pl.onFoot?.34:.85);
  for(const n of W.npcList||[])person(n?.g?.visible===false?null:n?.g?.position||n?.mesh?.position||n?.pos||n,.36);
  return near;
 }
 const mine=()=>.20*spec.withers,walls=createWallSense(()=>W.walls);
 function keepClear(){
  if(!perch){walls.near(pos,clock);walls.keep(pos,wallRadius(spec.withers));}else walls.forget();
  for(const o of others()){const dx=pos.x-o.x,dz=pos.z-o.z,d=Math.hypot(dx,dz),r=o.r+mine();if(d<r&&d>1e-4&&!(perch&&!o.wall)){const push=Math.min(r-d,o.wall?r-d:.03);pos.x+=dx/d*push;pos.z+=dz/d*push;}}
  if(W.solidWorld?.resolve&&!perch){const before=keepClear.old||=new THREE.Vector3().copy(pos),g=ground(pos.x,pos.z);if(before.distanceToSquared(pos)<9){v.copy(pos);v.y=g;try{W.solidWorld.resolve(v,{bottom:g+.28,top:g+spec.withers*1.1,radius:Math.max(.24,mine()),previous:before});if(finite(v.x,v.z)&&Math.hypot(v.x-pos.x,v.z-pos.z)<1.5){pos.x=v.x;pos.z=v.z;}}catch(e){}}keepClear.old.copy(pos);}
 }
 function onScreen(px,pz,within=40){const cam=G.camera;if(!cam||!ready||!shown)return false;const y=ground(px,pz);if(Math.hypot(cam.position.x-px,cam.position.y-y,cam.position.z-pz)>within)return false;v.set(px,y+spec.withers*.6,pz).project(cam);return v.z>-1&&v.z<1&&Math.abs(v.x)<1.12&&Math.abs(v.y)<1.2;}
 // ---- acts
 const finish=(slot,how)=>{if(!slot)return;const done=slot.resolve;slot.resolve=null;done?.(how);};
 const lying=()=>!!held&&LYING.has(held.name);
 function endHeld(how='cancelled',blend=.4){if(!held)return;const h=held;held=null;fig?.change(blend);finish(h,how);}
 function endOver(how='cancelled'){if(!over)return;const o=over;over=null;finish(o,how);}
 function start(name,opts,resolve){
  const A=ACTS[name],W1=spec.withers;let side=-Math.sign(opts.side||0),at=opts.at; /* asked for as -1 left, 1 right; in here left is +x */if(at&&at.isVector3&&!opts.live)at=at.clone();      // live: a hand that still moves, she goes with it
  
  if(!side){if(at&&finite(at.x,at.z)){const l=(at.x-pos.x)*Math.cos(face)-(at.z-pos.z)*Math.sin(face);side=l<0?-1:1;}else side=seed%2?1:-1;}
  let reach=0,aimHeading=null,target=null;if((name==='hopUp'||name==='hopDown')&&at&&finite(at.x,at.z)){const d=Math.hypot(at.x-pos.x,at.z-pos.z);reach=clamp(d/W1/1.0,.35,2.2);aimHeading=Math.atan2(at.x-pos.x,at.z-pos.z);target={x:at.x,z:at.z,y:Number.isFinite(at.y)?at.y:null};}
  const act=createAct(name,{hold:!!opts.hold,side,at,size:W1,seed,held:lying()?held.name:null,reach}),slot={name,act,at,resolve,travel:0,y0:pos.y,x0:pos.x,z0:pos.z,h0:face,aimHeading,target,out:null};
  if(act.top&&(held||walkTo||flight||free||A.held!==true)&&!A.held){endOver();over=slot;return slot;}
  endOver();if(held)endHeld('cancelled',ACTS[name].from?.3:.42);else fig?.change(.32);held=slot;speed=ACTS[name].held||name==='tumble'||name==='stumble'?speed:0;return slot;
 }
 const actor={
  get ready(){return ready;},get step(){return spec.step;},pos,get heading(){return face;},get speed(){return speed;},anchors,root,
  get breath01(){return fig?.breath01||0;},get arrived(){return arrived&&!queue;},get stuck(){return stuckFor>2.5;},get acting(){return over?.name||held?.name||null;},get flying(){return !!(flight||free);},get shown(){return shown;},
  onCue:null,
  place(nx,nz,h=face){if(!finite(nx,nz))return false;if(onScreen(pos.x,pos.z)||onScreen(nx,nz))return false;perch=null;walkTo=null;arrived=true;flight?.finish('cancelled');flight=free=null;endOver();endHeld();speed=0;face=h;pos.set(nx,ground(nx,nz),nz);keepClear.old=null;walls.forget();keepClear();pos.y=ground(pos.x,pos.z);fig?.place(pos.x,pos.y,pos.z,face);return true;},
  show(on=true){shown=!!on;if(fig)fig.group.visible=shown;},
  setStep(n){const s=specOf(n);if(s.step===spec.step&&ready)return Promise.resolve(true);if(shown&&onScreen(pos.x,pos.z,400))return Promise.resolve(false);return build(s.step);},
  setScarf(id=null){scarfId=TALE_SCARVES.some(s=>s.id===id)?id:null;if(fig){if(cloth&&scarfId)cloth.colour(TALE_SCARVES.find(s=>s.id===scarfId).col);else wear(scarfId);}},
  walk({x:tx,z:tz,heading:h=null,speed:s=1.4,flow=0}={}){ /* flow: how fast that place moves on itself, or how fast she may still be there; she brakes only down to that */
   if(!finite(tx,tz)||disposed)return false;walkTo={x:tx,z:tz,heading:Number.isFinite(h)?h:null,speed:clamp(s,.2,11),flow:clamp(flow,0,11)};if(Math.hypot(tx-pos.x,tz-pos.z)>.16)arrived=false;else arrived=walkTo.heading===null||Math.abs(turnTo(face,walkTo.heading))<.08;
   if(!arrived&&held&&!flight&&!free){if(lying()){const h2=held;held=null;finish(h2,'cancelled');start('riseSoon',{},null);fig?.change(.35);}else if(held.act.act.held||!['tumble','stumble','hopUp','hopDown','rise','riseSoon','startle','flutter'].includes(held.name))endHeld();}
   return true;},
  stop(){walkTo=null;arrived=true;},
  act(name,opts={}){
   if(!ACTS[name])return Promise.reject(Error('She does not know how to: '+name));if(disposed)return Promise.resolve('cancelled');
   if(ACTS[name].from==='lie'&&!lying()&&fig)return Promise.resolve('done');
   return new Promise(resolve=>{const s=start(name,opts,resolve);if(ACTS[name].from==='lie')s.from=true;if(!ACTS[name].top&&!['hopUp','hopDown','stumble','tumble'].includes(name)){walkTo=null;arrived=true;}});},
  release(){(over||held)?.act.release();},
  cancel(){endOver();endHeld();},
  look(point,weight=1){lookPoint=point&&finite(point.x,point.y,point.z)?point:null;lookWeight=clamp(Number(weight)||0);},
  mood(m={}){for(const k of Object.keys(mood))if(Number.isFinite(m[k]))mood[k]=clamp(m[k]);},
  wings(w={}){wingWish=w&&(Number.isFinite(w.open)||Number.isFinite(w.beat)||w.hang)?{open:Number.isFinite(w.open)?clamp(w.open):null,beat:Number.isFinite(w.beat)?clamp(w.beat):null,side:-Math.sign(w.side||0),hang:clamp(w.hang||0)}:null;},
  fly(path,{speed:s=8,beat='auto',legs='tuck'}={}){
   if(disposed||!Array.isArray(path)||path.length<1)return Promise.resolve('cancelled');flight?.finish('cancelled');endOver();if(held)endHeld('cancelled',.35);else fig?.change(.35);walkTo=null;arrived=true;
   const here={x:pos.x,y:pos.y,z:pos.z},points=path.map(p=>({...p}));if(Math.hypot(points[0].x-here.x,points[0].z-here.z)>.5||Math.abs(points[0].y-here.y)>1)points.unshift(here);else Object.assign(points[0],here);
   const f=createFoalFlight({path:points,speed:s,heading:face,startSpeed:Math.max(speed,free?speed:0),ground,beat,legs,seed,size:clamp(spec.withers/1.68,.5,1)});if(!f)return Promise.resolve('cancelled');perch=null;
   return new Promise(resolve=>{let open=true;free=null;flight={f,land:f.plan.land,beat,legs,out:null,finish(how){if(open){open=false;resolve(how);}}};});},
  steerFlight({turn=0,lift=0}={}){if(!flight&&!free)return false;steer={turn:clamp(turn,-1,1),lift:clamp(lift,-1,1),age:0};if(flight){flight.finish('end');flight=null;}if(!free)free=createFoalSteering({x:pos.x,y:pos.y,z:pos.z,heading:face,speed:Math.max(3.4,speed),ground,seed,size:clamp(spec.withers/1.68,.5,1),top:mother?9.5:9});return true;},
  cover(point=null){coverAt=point&&finite(point.x,point.z)?point:null;if(coverAt)coverSide=((point.x-pos.x)*Math.cos(face)-(point.z-pos.z)*Math.sin(face))<0?-1:1;},
  coatReveal(id,amount=1){if(!TALE_COATS.some(c=>c.id===id))return false;reveal={id,amount:clamp(amount)};if(spec.step!==4)return false;dress?.reveal?.(id,reveal.amount);return !!fig;},
  update(dt,t){
   if(disposed)return;dt=clamp(Number(dt)||0,0,.1);clock+=dt;const old=v.copy(pos).clone(),oldFace=face;let air=null,wingsOut=0;
   if(flight){const f=flight,o=f.f.step(dt);pos.set(o.x,o.y,o.z);face=o.heading;speed=Math.hypot(o.speed,0);
    if(f.f.done){if(f.land){flight=null;landing=1;speed=0;pos.y=ground(pos.x,pos.z);f.finish('landed');}else{free=createFoalSteering({x:o.x,y:o.y,z:o.z,heading:o.heading,speed:Math.max(3.4,f.f.plan.V.at(-1)),ground,seed,size:clamp(spec.withers/1.68,.5,1)});flight=null;steer={turn:0,lift:0,age:0};speed=free.state.speed;f.finish('end');air=o;}}
    else if(o.phase==='run'){pos.y=ground(pos.x,pos.z);landing=1;wingsOut=.9;}else{air=o;air.above=o.y-ground(o.x,o.z);}
   }else if(free){steer.age+=dt;const on=steer.age<.6,o=free.step(dt,on?steer:{turn:0,lift:0});pos.set(o.x,o.y,o.z);face=o.heading;speed=o.speed;air=o;air.above=o.y-ground(o.x,o.z);}
   else{
    landing=ease(landing,0,1.5,dt);wingsOut=landing*.75;
    const busy=held&&(ACTS[held.name].held||!ACTS[held.name].top);
    if(walkTo&&!busy)stride(dt);else{speed=busy?ease(speed,0,9,dt):Math.max(0,speed-dt*3.2);turnRate=ease(turnRate,0,8,dt);if(speed<.02)speed=0;pos.x+=Math.sin(face)*speed*dt;pos.z+=Math.cos(face)*speed*dt;}
   }
   // ---- what she is doing
   let act=null,top=null;
   if(held){const o=held.act.step(dt),h=held,step1=(o.travel-h.travel)*spec.withers;h.travel=o.travel;
    if(h.aimHeading!==null&&h.act.time<.34)face+=turnTo(face,h.aimHeading)*(1-Math.exp(-14*dt));
    if(step1){pos.x+=Math.sin(face)*step1;pos.z+=Math.cos(face)*step1;}
    if(!air){if(h.name==='hopUp'||h.name==='hopDown'){const k=clamp((h.act.time-.30)/.46),e=k*k*(3-2*k),yEnd=h.target?.y??ground(pos.x+Math.sin(face)*.2,pos.z+Math.cos(face)*.2);if(k>0&&perch&&!h.off){h.off=true;perch=null;}pos.y=mix(h.y0,yEnd,e);if(k>=1&&h.target&&h.target.y!==null&&Math.abs(h.target.y-W.groundH(h.target.x,h.target.z))>.06)perch={x:h.target.x,z:h.target.z,y:h.target.y,r:.75*spec.withers};h.lift=o.rise*spec.withers;}else h.lift=o.rise*spec.withers;}
    act=o;h.out=o;if(o.cue!==cueOf){cueOf=o.cue||'';if(o.cue)try{actor.onCue?.(o.cue,actor);}catch(e){}}
    if(h.act.phase==='done'){held=null;fig?.change(ACTS[h.name].from||h.name==='tumble'?.25:.18);finish(h,ACTS[h.name].held||o.keeps?'released':'done');}
   }
   if(over){const o=over.act.step(dt),h=over;top=o;if(o.cue!==cueOf){cueOf=o.cue||'';if(o.cue)try{actor.onCue?.(o.cue,actor);}catch(e){}}if(h.act.phase==='done'){over=null;finish(h,o.keeps?'released':'done');}}
   if(!held&&!over)cueOf='';
   if(!air&&!flight&&!free){if(speed>.02||held?.travel||turnRate)keepClear();if(perch&&Math.hypot(pos.x-perch.x,pos.z-perch.z)>perch.r)perch=null;if(!(held&&(held.name==='hopUp'||held.name==='hopDown'))){const g=ground(pos.x,pos.z);pos.y=Math.abs(g-pos.y)>.6?g:ease(pos.y,g,22,dt);}}else walls.forget();
   coverWeight=ease(coverWeight,coverAt?1:0,2.6,dt);
   root.position.set(0,0,0);if(!fig||!shown){pend=0;return;}
   // ---- far away she needs less of the machine
   const cam=G.camera?.position,d=cam?Math.hypot(cam.x-pos.x,cam.y-pos.y,cam.z-pos.z):0;pend+=dt;skip++;dress.wool?.distance(d*(cam?Math.tan((G.camera.fov||50)*.00873)/.466:1));const every=d>140?4:d>70?2:1;distance(d);if(skip%every&&d>70)return;
   const step2=pend;pend=0;
   const spin=dt>0?clamp(turnTo(oldFace,face)/dt,-4,4):0;void old;
   fig.update(step2,{x:pos.x,y:pos.y+(held?.lift||0),z:pos.z,heading:face,speed:air?speed:speed,turnRate:spin,air,act,over:top,look:lookPoint,lookWeight,mood,wings:wingWish,aimAt:(over||held)?.at||null,cover:coverWeight>.01?{side:coverSide,weight:coverWeight}:null,wingsOut});
   if(cloth&&d<60)cloth.swing(step2,air?speed:speed*.8,held?.name==='shake'?1:0);
  },
  snapshot(){return {ready,step:spec.step,x:+pos.x.toFixed(2),y:+pos.y.toFixed(2),z:+pos.z.toFixed(2),heading:+face.toFixed(2),speed:+speed.toFixed(2),pace:fig?.pace||null,acting:actor.acting,flying:actor.flying,arrived:actor.arrived,stuck:actor.stuck,shown,scarf:scarfId,mood:{...mood},far,...(role==='mother'?{role}:{})};},
  dispose(){if(disposed)return;disposed=true;loading++;flight?.finish('cancelled');flight=free=null;endOver();endHeld();strip();root.removeFromParent();},
  /** for tests and photographs */
  get figure(){return fig;},
 };
 // ---- walking to a place
 function stride(dt){
  const t=walkTo,dx=t.x-pos.x,dz=t.z-pos.z,d=Math.hypot(dx,dz),tall=Math.sqrt(spec.withers/.96);
  if(d<.10+.02*speed&&speed<.7||d<.05){speed=Math.max(0,speed-dt*4);if(t.heading!==null&&Math.abs(turnTo(face,t.heading))>.05){turnRate=ease(turnRate,clamp(turnTo(face,t.heading)*2.6,-1.5,1.5),7,dt);face+=turnRate*dt;}else{turnRate=0;if(speed<.05){speed=0;walkTo=null;arrived=true;stuckFor=0;}}pos.x+=Math.sin(face)*speed*dt;pos.z+=Math.cos(face)*speed*dt;return;}
  arrived=false;let want=Math.atan2(dx,dz);
  // round posts, trees and people, on the side that is nearer to where she is going
  let push=0,slow=1;for(const o of others()){const ox=o.x-pos.x,oz=o.z-pos.z,l=Math.hypot(ox,oz),r=o.r+mine()+.14;if(l>1.1+speed*1.1+r||Math.hypot(o.x-t.x,o.z-t.z)<r*.8&&d<l+.1)continue;const ahead=ox*Math.sin(want)+oz*Math.cos(want),aside=ox*Math.cos(want)-oz*Math.sin(want);if(ahead<-.05||Math.abs(aside)>r)continue;const need=Math.asin(clamp(r/Math.max(l,r)))-Math.abs(Math.atan2(aside,ahead));const s=aside>=0?-1:1;if(Math.abs(need)>Math.abs(push))push=s*Math.max(0,need);slow=Math.min(slow,clamp((l-r+.5)/1.0,.35,1));}
  dodge=ease(dodge,push,5,dt);want+=dodge;if(!perch){walls.near(pos,clock);want=walls.along(pos,want,t,wallRadius(spec.withers));}
  const off=turnTo(face,want),room=Math.max(0,d-.06),top=Math.min(t.speed*slow,Math.sqrt(t.flow*t.flow+2*1.5*room)+.12),hard=Math.abs(off)>1.05?.12:clamp(1.15-Math.abs(off)*.75,.25,1),goal=top*hard;
  speed=goal>speed?Math.min(goal,speed+dt*(2.1+speed*.35)*(mother?.7:1)):Math.max(goal,speed-dt*(3.4+speed*.4));
  const most=clamp(2.7/tall-speed*.17,.9,2.7);turnRate=ease(turnRate,clamp(off*3.4,-most,most),9,dt);face+=turnRate*dt;
  pos.x+=Math.sin(face)*speed*dt;pos.z+=Math.cos(face)*speed*dt;
  // Does she get any nearer? Whoever leads her may want to know when she does not.
  if(d<lastWay-.02){lastWay=d;stuckFor=0;}else{stuckFor+=dt;if(stuckFor>1.2)dodge+=(seed%2?1:-1)*dt*1.4;if(d>lastWay+1.5)lastWay=d;}
 }
 // Beyond a stone's throw nobody sees single hairs; beyond ninety metres a coarser skin does.
 function distance(d){const f=d>95?true:d<88?false:far;if(f===far)return;far=f;dress?.far?.(far);}
 build(spec.step).catch(e=>console.warn('Tale foal',e));
 return actor;
}
export {ACT_NAMES};
