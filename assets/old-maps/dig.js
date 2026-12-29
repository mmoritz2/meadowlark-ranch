/* The dig: the horse walks up, paws the ground, steps back, and out of the earth comes what Hob put there. A little film of about
   twelve seconds; any key ends it. The save is written by features/old-maps.js at the moment the lid opens. */
import {jointNamed} from '../horse-joints.mjs?v=akhal-4';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),soft=k=>{k=clamp(k,0,1);return k*k*(3-2*k);},turnBy=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
/** where the hole is, seen from the middle of the horse; how far it steps back; the length of each part */
export const REACH=1.18,BACK=1.25,DIGS=7.4,RISE=1.7,LID=1.15;
const HUD='#seHudRoot,#mini,#ctx,#rushQuick,#seGoal,#questTrack,#sgFocus,#seWay,#hint,#turnHint,#leadBtn,#flyBtn,#wallet,#seRidePace,#seJump,#jumpBtn,#stickZone,#stick,#touch,#toasts,#seNorth,#hmBtn,#hmSheet';
export function createDig({G,kit,sound,onOpen,onEnd}){
 const T=G.THREE,W=G.world,P=G.horse.player;let f=null;
 if(!document.getElementById('hmFilmCss')){const s=document.createElement('style');s.id='hmFilmCss';s.textContent='body.hm-film :is('+HUD+'){opacity:0!important;pointer-events:none!important}';document.head.append(s);}
 const rig=()=>G.horse.RIG?.(),act=()=>rig()?.heroMotion;
 /** which side the camera stands on: the one from which it sees the hole and the head */
 function sideOf(c,h){const a=new T.Vector3(),b=new T.Vector3(c.x,W.groundH(c.x,c.z)+.7,c.z);let best=1,most=-1;for(const s of[1,-1]){const q=eyeAt(c,h,s,0,a);const free=W.followCamera?.isClear?W.followCamera.isClear(b,q)?1:0:1;if(free>most){most=free;best=s;}}return best;}
 function eyeAt(c,h,s,k,o){const dx=Math.sin(h),dz=Math.cos(h),sx=Math.cos(h)*s,sz=-Math.sin(h)*s;const along=.55+1.60*k,side=3.75-2.55*k,x=c.x+dx*along+sx*side,z=c.z+dz*along+sz*side;return o.set(x,Math.max(W.groundH(x,z)+.45,W.groundH(c.x,c.z)+.95+.83*k),z);}
 /** spot: the hole of this map; hole: its things (chest.js) */
 function start(spot,hole){if(f)return false;f={spot,hole,step:'walk',t:0,all:0,side:1,k:0,digs:0,dug:0,low:9,was:9,opened:false,home:{x:P.pos.x,z:P.pos.z}};G.riding?.releaseAll?.();G.riding?.selectGait?.('walk');document.body.classList.add('hm-film');
  const d=Math.hypot(spot.x-P.pos.x,spot.z-P.pos.z);f.want=d>.35?Math.atan2(spot.x-P.pos.x,spot.z-P.pos.z):P.heading;hole.group.visible=true;hole.set(0,0,0);hole.soil?.();return true;}
 function stroke(k=1){if(!f)return;f.digs++;f.dug=Math.min(1,f.dug+.16);const h=P.heading,b=hoof();sound.stroke(k);kit.throwEarth(b?b.x:f.spot.x,W.groundH(f.spot.x,f.spot.z)+.05,b?b.z:f.spot.z,-Math.sin(h),-Math.cos(h),11,1);}
 const v=new T.Vector3();function hoof(){const r=rig(),bones=r?.boneMap?[...(r.boneMap.values?.()||Object.values(r.boneMap))]:[];if(!f.bones||f.bonesOf!==bones.length){f.bonesOf=bones.length;f.bones=['DEF-fore_pasternL','DEF-fore_pasternR'].map(n=>jointNamed(bones,n)).filter(Boolean);}let best=null,lift=-1;for(const b of f.bones){b.getWorldPosition(v);const up=v.y-W.groundH(v.x,v.z);if(up>lift){lift=up;best={x:v.x,y:v.y,z:v.z,up};}}return best;}
 function next(step){f.step=step;f.t=0;}
 function open(){if(!f||f.opened)return;f.opened=true;onOpen?.(f.spot);}
 function end(){if(!f)return;const was=f;f=null;was.hole.set(1,1,1,false);document.body.classList.remove('hm-film');G.riding?.releaseAll?.();P.speed=0;const c=G.camera;if(was.fov!=null&&c.fov!==was.fov){c.fov=was.fov;c.updateProjectionMatrix();}act()?.cancelAction?.();G.followCam?.reset?.();onEnd?.(was.spot);}
 function skip(){if(!f)return false;if(f.all<.6)return true;if(!f.opened){f.hole.set(1,1,1);sound.found();open();}end();return true;}
 /** those who come along keep their feet out of it */
 function room(dt){const c=f.spot,herd=G.horse.herd?.()||[],all=[...herd.map(e=>e.pos||e),G.storyQuests?.filly?.pos||G.storyQuests?.filly];for(const q of all){if(!q||typeof q.x!=='number')continue;const x=q.x-c.x,z=q.z-c.z,d=Math.hypot(x,z);if(d<2.7&&d>.01){const k=Math.min(2.7-d,dt*2.2)/d;q.x+=x*k;q.z+=z*k;}}}
 function tick(dt){if(!f)return;room(dt);f.t+=dt;f.all+=dt;const c=f.spot;if(f.h!=null)P.heading=f.h;f.v=(f.v||0)+((f.go||0)-(f.v||0))*Math.min(1,dt*6);if(Math.abs(f.v)<.02)f.v=0;P.speed=f.v;P.vy=0;
  if(f.step==='walk'){const d=Math.hypot(c.x-P.pos.x,c.z-P.pos.z);if(d>.35&&d>REACH*.7)f.want=Math.atan2(c.x-P.pos.x,c.z-P.pos.z);P.heading+=clamp(turnBy(P.heading,f.want),-2.4*dt,2.4*dt);const off=Math.abs(turnBy(P.heading,f.want)),far=d-REACH;f.go=off<.5&&far>.06?Math.min(1.4,.45+far):off<.2&&far<-.10?-Math.min(1,.4-far):0;
   if((off<.06&&Math.abs(far)<=.10)||f.t>5){f.go=0;f.side=sideOf(c,P.heading);f.h=P.heading;G.riding?.releaseAll?.();next('dig');f.beat=.55;}}
  else if(f.step==='dig'){const m=act();if(m&&!m.action&&f.t<DIGS-2.4)try{m.startAction('paw');}catch(e){}const h=hoof(),u=h?h.up:1;
   if(m?.action){f.high=Math.max(f.high||0,u);if(f.high-u>.05&&u<f.high-.05&&f.since>.42){stroke();f.since=0;f.high=u;}f.since=(f.since??1)+dt;}else if(f.t>f.beat){stroke(.8);f.beat=f.t+.95;}
   f.dug=Math.max(f.dug,clamp(f.t/DIGS,0,1)*.9);const peep=clamp((f.t-4.4)/2.4,0,1);f.rise=.34*soft(peep);if(peep>0&&!f.knocked&&peep>.3){f.knocked=true;sound.knock();}f.hole.set(f.shown=(f.shown||0)+(f.dug-(f.shown||0))*Math.min(1,dt*5),f.rise,0);
   if(f.t>DIGS){act()?.cancelAction?.();G.riding?.selectGait?.('walk');next('back');f.from={x:P.pos.x,z:P.pos.z};}}
  else if(f.step==='back'){const gone=Math.hypot(P.pos.x-f.from.x,P.pos.z-f.from.z);f.go=gone<BACK&&f.t<2.6?-1:0;f.k=soft(f.t/2);const r=clamp((f.t-.5)/RISE,0,1);if(r>0&&!f.heave){f.heave=true;sound.stroke(.9);kit.throwEarth(c.x,W.groundH(c.x,c.z)+.12,c.z,Math.sin(f.h)*.5,Math.cos(f.h)*.5,16,.8);}if(r>.5&&!f.heave2){f.heave2=true;sound.stroke(.7);sound.knock();kit.throwEarth(c.x,W.groundH(c.x,c.z)+.2,c.z,-Math.cos(f.h)*.5,Math.sin(f.h)*.5,14,.7);}f.hole.set(1,f.rise+(1-f.rise)*r,0);if(f.t>RISE+1.1){f.go=0;next('open');sound.creak();}}
  else if(f.step==='open'){f.k=1;const o=clamp((f.t-.15)/LID,0,1);f.hole.set(1,1,1-(1-o)**2.4);if(o>.35&&!f.sung){f.sung=true;sound.found();open();}if(f.t>LID+2.3)end();}}
 const eye=new T.Vector3(),look=new T.Vector3(),a=new T.Vector3();
 G.on('camera',({dt}={})=>{if(!f||f.step==='walk')return false;const c=G.camera,s=f.spot,y=W.groundH(s.x,s.z),k=f.k;eyeAt(s,f.h,f.side,k,eye);const slow=f.step==='dig'?clamp(f.t/DIGS,0,1):1;eye.x-=(eye.x-s.x)*.10*slow;eye.z-=(eye.z-s.z)*.10*slow;look.set(s.x-Math.sin(f.h)*(.62*(1-k)),y+1.02*(1-k)+.40*k,s.z-Math.cos(f.h)*(.62*(1-k)));c.position.copy(eye);c.lookAt(look);const fov=46-9*k;f.fov??=c.fov;if(Math.abs(c.fov-fov)>.05){c.fov=fov;c.updateProjectionMatrix();}return true;});
 G.on('ride',r=>{if(!f)return;r.target=f.go||0;r.noJump=true;});
 return {start,tick,skip,end,get on(){return !!f;},get step(){return f?.step||null;},get film(){return f;}};}
