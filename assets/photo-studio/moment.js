/* The moment of a photograph: the valley holds its breath as soon as the studio opens, just as it was, in full gallop or over
   a fence. From there time can run on slowly or freely, the horse can be asked for a pose, and the pose can be moved to
   and fro until it is just right. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** where in its movement a pose looks best */
const BEST={rear:.47,bow:.5,nuzzle:.5,toss:.4,graze:.5,kick:.42,paw:.45,look:.35,liedown:.55};
export const NAMES={rear:'Rise up',bow:'Bow',liedown:'Lie down',graze:'Graze',look:'Look around',paw:'Paw',toss:'Toss the head',nuzzle:'Nuzzle',kick:'Kick'};
export function createMoment({G}){
 const H=G.horse,P=H.player;let on=false,held=true,slow=0,pose=null,eyes=false,neck={yaw:0,nod:0},v=null,w=null;
 const foot=()=>!!G.onFoot?.on,rig=()=>foot()?G.onFoot.entity?.()?.rig||null:H.RIG(),motion=()=>rig()?.heroMotion;
 const action=()=>{const m=motion(),t=m?.action?.type;if(!t)return null;const name=m.clip;return (m.mixer?._actions||[]).filter(a=>a.getClip().name===name&&a.isScheduled?.()!==false).sort((a,b)=>b.getEffectiveWeight()-a.getEffectiveWeight())[0]||null;};
 const apply=()=>{G.photoPause=on&&(held||slow>0);G.photoSlow=slow;};
 return {
  open(){on=true;held=true;slow=0;pose=null;eyes=false;apply();},
  close(){on=false;held=false;slow=0;apply();relax(true);pose=null;eyes=false;},
  get on(){return on;},get held(){return held;},get pose(){return pose?{...pose}:null;},get eyes(){return eyes;},
  hold(yes){held=!!yes;slow=0;if(!held)pose=null;apply();},
  /** time creeps on while a finger stays down */
  creep(yes){slow=yes&&held?.16:0;if(yes)pose=null;apply();},
  /** what this horse can do, in a sensible order */
  poses(){const m=motion();if(!m?.supportsAction||P.flying)return [];return Object.keys(NAMES).filter(k=>m.supportsAction(k)).map(k=>({id:k,name:NAMES[k]}));},
  /** the horse does it, and time stops where it looks best; answers what is in the way, or nothing */
  ask(type){if(P.flying)return 'Land first.';if((P.y||0)>.05||rig()?.heroJumpAge!=null)return 'Let the horse land first.';const m=motion();if(!m?.supportsAction?.(type))return 'This horse does not know that.';
   G.riding?.releaseAll?.();P.speed=0;if(m.action){m.cancelAction?.();}pose={type,want:BEST[type]??.5,at:0,phase:'ask',t:0};held=false;slow=0;apply();return '';},
  /** 0 to 1: another moment of the same movement */
  seek(p){if(pose?.phase!=='set')return;pose.want=pose.at=clamp(p,.02,.97);},
  /** the horse looks into the lens */
  look(yes){eyes=!!yes;if(!eyes)relax(false);},
  /** every frame, before the horse is drawn; real seconds */
  tick(dt,camera){
   if(!on)return;const m=motion();
   if(pose){pose.t+=dt;
    if(pose.phase==='ask'){P.speed=0;if(m?.action?.type===pose.type)pose.phase='run';else if(!m?.transitioning&&!m?.action&&!m?.blocksTravel){if(!(foot()?G.onFoot.playHorseAction?.(pose.type):H.horseEmote?.(pose.type,{force:true}))&&pose.t>.3){}}if(pose.phase==='ask'&&pose.t>9){pose=null;held=true;apply();}}
    else if(pose.phase==='run'){const a=m?.action;if(!a||a.type!==pose.type){pose=null;held=true;apply();}else if(a.progress>=pose.want-.004&&!m.transitioning){pose.phase='set';pose.at=a.progress;held=true;apply();}}
    else{const a=action();if(!a)pose=null;else{const d=a.getClip().duration,to=pose.want*d;if(Math.abs(a.time-to)>1e-4){a.paused=false;a.enabled=true;a.time=to;}}}}
   if(held){const s=m?.own?.state;if(s?.shut){s.shut=0;s.blink=0;s.next=1;}}   // nobody likes a picture with the eyes shut
   gaze(dt,camera);
  }};
 /* the neck turns towards the lens as far as a neck can, the ears come forward */
 function gaze(dt,camera){
  const r=rig(),felt=motion()?.own?.felt,head=r?.boneMap?.['DEF-head'],chest=r?.boneMap?.['DEF-neck_01'];if(!felt||!head||!chest)return;
  if(!eyes){if(neck.yaw||neck.nod)relax(false,dt);return;}
  const T=G.THREE;v||=new T.Vector3();w||=new T.Vector3();v.setFromMatrixPosition(chest.matrixWorld);w.setFromMatrixPosition(head.matrixWorld);const g=foot()?G.onFoot.horse?.()?.heading??P.heading:P.heading,yaw=turn(Math.atan2(camera.position.x-v.x,camera.position.z-v.z)-g),up=Math.atan2(camera.position.y-w.y,Math.hypot(camera.position.x-w.x,camera.position.z-w.z)),k=1-Math.exp(-dt*5);
  neck.yaw+=(clamp(Math.abs(yaw)>2.4?0:yaw,-1.25,1.25)-neck.yaw)*k;neck.nod+=(clamp(-up*.55,-.35,.3)-neck.nod)*k;felt.on=true;felt.yaw=neck.yaw;felt.nod=neck.nod;felt.ears=0;felt.lids=0;
 }
 function relax(now,dt=.016){const felt=motion()?.own?.felt;const k=now?1:1-Math.exp(-dt*6);neck.yaw-=neck.yaw*k;neck.nod-=neck.nod*k;if(Math.abs(neck.yaw)<.004)neck.yaw=0;if(Math.abs(neck.nod)<.004)neck.nod=0;if(felt){felt.yaw=neck.yaw;felt.nod=neck.nod;if(!neck.yaw&&!neck.nod)felt.on=false;}}
}
