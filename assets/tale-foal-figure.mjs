/* One little winged horse, complete: body, bones, hooves, wings and what she is doing. Whoever owns her says where she
 * is and how fast she goes; this makes it look alive. No game in here, so node can run and measure all of it. */
import {createNativeHorseMotion} from './native-horse-motion.js?v=equestrian-style-20261012-native-riding-locks-1';
import {createWingMotion} from './wing-motion.mjs?v=air-tricks-2';
import {createFoalRig,blankPose,POSE} from './tale-foal-rig.mjs?v=tale-akhal-1';
import {createFoalSteps,paceFor} from './tale-foal-steps.mjs?v=tale-foal-1';
import {degrees,TOP} from './tale-foal-acts.mjs?v=tale-akhal-1';
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x);},ease=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt)),AT=Object.fromEntries(POSE.map((k,i)=>[k,i])),TAU=Math.PI*2;
const LEGS=['FL','FR','HL','HR'],LEG_AT=new Set(POSE.map((k,i)=>k.includes('.')?i:-1).filter(i=>i>=0));
/* The turn of head and neck toward something she looks at; her neck is not an owl's. */
const LOOK={yaw:1.15,up:.55,down:.75};
export function createFoalFigure({THREE,inst,withers=.96,ground=()=>0,wings=null,seed=7,heavy=0,gestures=null}){
 const group=new THREE.Group(),frame=new THREE.Group();group.name='The little one';group.add(frame);frame.add(inst.scene);
 // The body that may be sold sets its hooves itself; here that is the rig's work.
 const mine=inst.animations.own,clips=mine?Object.assign([...inst.animations],{own:{...mine,settle(){}}}):inst.animations;
 const motion=createNativeHorseMotion({THREE,root:inst.nativeRoot,clips,profile:inst.profile});motion.set('rest');motion.update(.001);
 const rig=createFoalRig({THREE,frame,inst}).measure(withers),neutral=Object.fromEntries(LEGS.map(f=>[f,rig.legs[f].neutral.clone()])),steps=createFoalSteps({neutral,withers,ground}),wing=createWingMotion({seed:((seed*.6180339)%1+1)%1||.5});
 const pos=new THREE.Vector3(),old=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3(),goals={FL:{},FR:{},HL:{},HR:{},floor:0},inv=new THREE.Matrix4();
 const shown=blankPose(),from=blankPose(),want=blankPose(),own=blankPose();let heading=0,blend=1,blendS=.35,pace=null,slope=0,across=0,clock=seed*3.1,last='',airborne=false,touchdown=9,breathAt=seed*.37%1,breath=0,lookYaw=0,lookPitch=0,lookWeight=0,wingOpen=0,tremble=0,flap=0;
 const mood={fear:0,joy:0,tired:0},feel={fear:0,joy:0,tired:0},left={open:0,beat:0,motion:{}},right={open:0,beat:0,motion:{}};
 function place(x,y,z,h){pos.set(x,y,z);old.copy(pos);heading=h;group.position.copy(pos);group.rotation.set(0,h,0);frame.rotation.set(0,0,0);group.updateWorldMatrix(true,true);steps.place(pos,heading);shown.set(blankPose());blend=1;}
 /* a pose from a move that has just begun takes over from whatever was seen before */
 function change(seconds=.35){from.set(shown);blend=0;blendS=Math.max(.02,seconds);}
 function lookAt(point,weight,dt){
  let y=0,p=0,to=0;if(point){group.updateWorldMatrix(true,false);v.set(point.x,point.y,point.z);group.worldToLocal(v);w.copy(rig.at('neck_02_015'));v.sub(w);const flat=Math.hypot(v.x,v.z);y=Math.atan2(v.x,v.z);
    // Something behind her she only glances round to, she does not screw her head off.
    to=weight*(1-smooth((Math.abs(y)-1.7)/.9));y=clamp(y,-LOOK.yaw,LOOK.yaw);p=clamp(-Math.atan2(v.y-.22*withers,Math.max(.1,flat)),-LOOK.up,LOOK.down);}
  lookWeight=ease(lookWeight,to,3.2,dt);if(point){lookYaw=ease(lookYaw,y,4.2,dt);lookPitch=ease(lookPitch,p,4.2,dt);}
 }
 /** state: {x,y,z,heading,speed,turnRate,air,act,over,look,lookWeight,mood,wings,cover,far} */
 function update(dt,s){
  dt=clamp(Number(dt)||0,0,.1);clock+=dt;old.copy(pos);pos.set(s.x,s.y,s.z);const turnRate=s.turnRate||0;heading=s.heading;
  for(const k of ['fear','joy','tired']){mood[k]=clamp(s.mood?.[k]||0);feel[k]=ease(feel[k],mood[k],1.6,dt);}
  const act=s.act||null,air=s.air||null,speed=s.speed||0,moving=!air&&speed>.06,flat=!air;
  // -- the clip of the moment and its rhythm
  const quick=1-.12*heavy;pace=moving?paceFor(speed,withers,pace?.name):null;if(pace&&heavy)pace.rate*=.96;
  const gait=pace?pace.name:'stand';motion.set(gait);
  const rec=inst.profile.nativeGaits[gait]||inst.profile.nativeGaits[gait+'Left'];
  frame.position.set(0,0,0);group.position.copy(pos);group.rotation.set(0,heading,0);
  // The ground under her fore and hind feet tips her a little.
  const sn=Math.sin(heading),cs=Math.cos(heading),reach=.24*withers;if(flat&&s.level!==1){const a=ground(pos.x+sn*reach,pos.z+cs*reach),b=ground(pos.x-sn*reach*1.2,pos.z-cs*reach*1.2);slope=ease(slope,clamp(Math.atan2(a-b,reach*2.2),-.5,.5),7,dt);}else slope=ease(slope,0,3,dt);
  // Lying down she lies the way the bank goes, along it and across it; standing, her legs make up for it.
  const lay=clamp(shown[AT.sit]);{const side=.20*withers,a=flat?ground(pos.x+cs*side,pos.z-sn*side):0,b=flat?ground(pos.x-cs*side,pos.z+sn*side):0;across=ease(across,flat?clamp(Math.atan2(a-b,side*2),-.45,.45):0,7,dt);}
  frame.rotation.x=-slope*mix(.72,1,lay);frame.rotation.z=across*lay;group.updateWorldMatrix(true,true);
  rig.restore();mine?.pace({gait:gait.replace(/Left|Right/,''),lead:gait.endsWith('Right')?'right':'left',speed:speed/(withers/1.60)/(inst.profile.akhalStride||1),turn:clamp(turnRate/1.6,-1,1),dt,frame:null,lengthS:rec?.durationS||1});motion.setTurn(clamp(turnRate/1.6,-1,1));motion.update(dt,{rate:rec&&pace?pace.rate*rec.durationS:quick});
  // -- where the hooves are
  const vx=sn*speed,vz=cs*speed;
  if(air){airborne=true;touchdown=0;}
  else if(airborne){airborne=false;for(const f of LEGS){v.copy(rig.legs[f].at||neutral[f]);frame.localToWorld(v);steps.settle(f,v.x,v.z);}}
  if(!airborne)touchdown+=dt;
  // A hoof that is off the ground in this act comes down where she is by then, not where it left.
  if(act?.pose)for(const f of LEGS)if(act.pose[AT[f+'.plant']]<.04){v.copy(neutral[f]);const q=act.stance?.[f];if(q){v.x+=(q.x||0)*withers*Math.sign(v.x);v.z+=(q.z||0)*withers;}frame.localToWorld(v);steps.settle(f,v.x,v.z);}
  steps.update(dt,{pos,heading,vx,vz,turnRate,pace:moving?pace:null,phase:motion.state.phase01,stance:act?.stance||null,quick:mix(1,1.5,feel.joy)});
  inv.copy(frame.matrixWorld).invert();for(const f of LEGS){const q=steps.feet[f];v.set(q.x,q.y,q.z).applyMatrix4(inv);const g=goals[f];g.x=v.x;g.y=v.y;g.z=v.z;g.tip=q.tip;g.hold=q.hold;}
  // -- the pose: what she is doing, over it what she does with her head, over it how she feels
  want.set(blankPose());if(act?.pose)want.set(act.pose);
  if(s.over?.pose)for(const k of TOP)want[AT[k]]+=s.over.pose[AT[k]];
  if(air){const tuck=air.legs||0,hang=1-tuck,o=degrees({pitch:-air.pitch*57.3,roll:air.bank*57.3,yaw:0,neckLow:4*air.glide-6*air.flare,neckHigh:-2,head:-3,ears:10+8*clamp(air.speed/8),tail:16+10*air.glide,tailSide:-air.bank*14,arch:-2*air.glide,front:{plant:0,fold:.80*tuck,z:.05*hang+.05*air.flare,y:.03*air.flare},hind:{plant:0,fold:.26*tuck,z:-.15*tuck-.03+.09*air.flare,y:.05*tuck}});
   const loose=Math.sin(clock*2.3)*.5+Math.sin(clock*3.9)*.5;o[AT['FL.z']]+=.012*loose;o[AT['HR.z']]+=.02*loose;o[AT['HL.z']]-=.02*loose;
   const body=['pitch','roll','tail','tailSide','arch'];if(act?.pose){for(const k of body)want[AT[k]]+=o[AT[k]];}else for(let i=0;i<want.length;i++)want[i]=o[i]+(s.over&&TOP.includes(POSE[i])?s.over.pose[i]:0);}
  if(blend<1){blend=Math.min(1,blend+dt/blendS);const k=smooth(blend);for(let i=0;i<shown.length;i++)shown[i]=mix(from[i],want[i],k);}else shown.set(want);
  own.set(shown);const busy=act?1:0,alive=1-clamp((shown[AT['FL.fold']]+shown[AT['HL.fold']]))*.5,f=feel.fear,j=feel.joy,q=feel.tired;
  // breath: slow when she sleeps, quick after a run or when she is afraid
  const rate=mix(mix(.27,.62,Math.max(f,clamp(speed/6))),.19,shown[AT.lids]>.7?1:q*.5);breathAt=(breathAt+dt*rate)%1;breath=breathAt<.5?smooth(breathAt*2):1-smooth((breathAt-.5)*2);
  own[AT.y]+=.0035*breath-.030*f-.016*q;own[AT.arch]+=-.010*breath;
  lookAt(s.look,s.lookWeight??1,dt);const turnHead=lookWeight*(1-.85*Math.min(1,s.over?.aim||act?.aim||0));
  own[AT.neckYaw]+=lookYaw*.78*turnHead;own[AT.headYaw]+=lookYaw*.22*turnHead;own[AT.neckLow]+=lookPitch*.42*turnHead;own[AT.neckHigh]+=lookPitch*.18*turnHead;own[AT.head]+=lookPitch*.62*turnHead;own[AT.ears]-=.13*turnHead;
  // leaning into a bend, on the ground too
  own[AT.neckYaw]+=clamp(turnRate*.22,-.35,.35)*(moving?1:0);own[AT.bend]+=clamp(turnRate*.16,-.24,.24)*(moving?1:0);own[AT.roll]-=clamp(speed*turnRate/9.8*.55,-.22,.22)*(moving?1:0);
  own[AT.neckLow]+=(-.10*f-.10*j+.26*q)*alive;own[AT.head]+=(-.05*j+.10*q)*alive;own[AT.ears]+=(.34*f-.12*j+.12*q)*(busy?.5:1);own[AT.earsOut]+=.18*f+.30*q;own[AT.tail]+=-.22*f+.42*j-.05*q;own[AT.lids]+=.30*q-.18*f;own[AT.tailSide]+=Math.sin(clock*(1.1+j*4))*(.05+.20*j)*(1-f);
  tremble=ease(tremble,f>.6&&!moving?f:0,2,dt);if(tremble>.02){own[AT.roll]+=Math.sin(clock*41)*.0035*tremble;own[AT.neckLow]+=Math.sin(clock*37+1)*.006*tremble;}
  const lids=own[AT.lids];own[AT.lids]=clamp(Math.max(lids,blink(clock+seed)));
  // ears never both still
  own[AT.ears]+=.05*Math.sin(clock*.83+seed)*Math.sin(clock*.31);
  let aim=null;const wantAim=s.over?.aim>0?s.over:act?.aim>0?act:null,point=s.aimAt||null;if(wantAim&&point){v.set(point.x,point.y,point.z).applyMatrix4(inv);aim={point:w.copy(v),weight:wantAim.aim};}
  goals.floor=flat?0:-99;rig.read();rig.apply(own,goals,dt,aim);
  // -- the wings
  if(wings)poseWings(dt,s,act,air,speed);
  return api;
 }
 const blink=t=>{const b=t%5.7;let x=0;for(const a of [1.3,3.9,4.25]){const u=b-a;if(u>0&&u<.24)x=Math.max(x,u<.08?smooth(u/.08):1-smooth((u-.10)/.14));}return x;};
 function poseWings(dt,s,act,air,speed){
  const small=clamp((1.68-withers)/.72),pace2=1+.75*small,flying=!!air,m=wing.update(dt*pace2,{flying,grounded:!flying,speedMps:speed*(1+.6*small),altitude:flying?Math.max(0,air.above??3):0,landing:!!air&&air.flare>.35,phase01:motion.state.phase01}),a=act?.wing||{},b=s.over?.wing||{},g=s.wings||{};
  const mods=Object.assign({},b,a);
  // In the air the flight says how hard she works; the beat itself is the wing's own.
  if(flying){m.amp=mix(m.amp,.30+.80*air.work,.75)*(1-.92*air.glide);m.glide=air.glide;m.flare=Math.max(m.flare,air.flare);m.bank=air.bank;}
  const forced=Number.isFinite(g.open)?g.open:mods.open??null;wingOpen=forced===null?ease(wingOpen,0,5,dt):ease(wingOpen,forced,mods.quick?14:7,dt);
  const beating=Math.max(Number.isFinite(g.beat)?g.beat:0,mods.flap||0);flap=ease(flap,beating,9,dt);if(flap>.01)flapAt=(flapAt+dt*mix(.9,2.5+1.4*small,flap))%1;
  const hang=clamp(Math.max(mods.hang||0,g.hang||0)),run=clamp(s.wingsOut||0);
  for(const [side,o]of [[1,left],[-1,right]]){
   const mine=!g.side||g.side===side||!Number.isFinite(g.open)?1:0,cover=s.cover&&s.cover.side===side?s.cover.weight:0,open=Math.max(m.open,(mine?wingOpen:mods.open?wingOpen:0),run,cover*.86);
   o.open=clamp(open);o.beat=flap>.03?flapAt:m.beat;o.motion=Object.assign(o.motion,m,{amp:Math.max(m.amp*(flying?1:o.open>.05?1-clamp(api.still||0):0),flap*1.05,(mods.fan||0)*.16),show:Math.max(m.show,mods.show||0),ruffle:Math.max(m.ruffle,mods.ruffle||0),snug:Math.max(m.snug,mods.snug||0),glide:Math.max(m.glide,hang*.0),wave:mods.ruffle?(clock*.8)%1:m.wave,room:1});
   if(flap>.03&&!flying)o.motion.room=.75;
  }
  wings.pose(left,right,clock);
 }
 let flapAt=0;
 const api={group,frame,inst,motion,rig,steps,wing,place,change,update,get pos(){return pos;},get heading(){return heading;},get breath01(){return breathAt;},get pace(){return pace?.name||'stand';},shown,feel,neutral,last,
  dispose(){rig.restore();motion.dispose();wings?.dispose();group.removeFromParent();for(const m of inst.materials||[])m.dispose?.();}};
 return api;
}
