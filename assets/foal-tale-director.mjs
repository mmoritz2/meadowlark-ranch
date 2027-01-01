/* The one who tells the tale: runs the scenes, keeps the little one's life between them, holds the light, the camera
 * and the player's hands, and gives everything back the moment somebody would rather do something else.
 *
 * A scene is a list of steps, each a small async function that waits on frames, never on a clock. Whenever the player
 * leaves, every wait ends with Left, the scene falls away, and the tale stands at the last finished step. */
import {TALE,DONE,CHAPTERS,chapterOf,bodyAt,notchesAt,nextStep,sanitizeTale,taleBegin,adoptTale,adopted} from './foal-tale-rules.mjs?v=foal-tale-1';
import {PLACES,STARTS,inValley,dist,STALL,stallFloor,HUT} from './foal-tale-places.mjs?v=foal-tale-1';
import {WORDS,CARD,VERBS,NAMES} from './foal-tale-words.mjs?v=foal-tale-1';
import {createTaleHands} from './tale-hands.mjs?v=foal-tale-1';
import {createTaleUI} from './foal-tale-ui.mjs?v=read-aloud-1';
import {createTaleSound} from './foal-tale-sound.mjs?v=foal-tale-1';
import {createTaleProps} from './foal-tale-props.mjs?v=foal-tale-1';
import {createFollower} from './foal-tale-follow.mjs?v=mill-run-1';
import {createTaleFoal,preloadTaleFoal} from './tale-foal.mjs?v=sky-isles-1';
import {createSkyHerd,HERD_PLACES} from './sky-herd.mjs?v=sky-flights-1';
import {nearBodies} from './air-school/bodies.mjs?v=sky-flights-1';
import {SCENES_A} from './foal-tale-scenes-a.mjs?v=foal-tale-1';
import {SCENES_B} from './foal-tale-scenes-b.mjs?v=foal-tale-1';
import {atRunway} from './foal-tale-last-ride.mjs?v=foal-tale-1';
import {createPathSense} from './foal-tale-path.mjs?v=foal-tale-1';
import {createLead} from './foal-tale-lead.mjs?v=foal-tale-1';
import {createClearSight,roundHead} from './foal-tale-sight.mjs?v=foal-tale-1';
import {headOf} from './foal-tale-shots.mjs?v=foal-tale-1';
export class Left extends Error{constructor(why=''){super('left '+why);this.left=true;this.why=why;}}
/* Where the seven fly when there is room for one more: ahead, right, up of the white mare. The rider's own place is RIDER. */
const ROOM=[[0,0,0],[-4,15,.5],[12,15.5,2],[14,-6.5,1],[20,4.5,4],[23,23.5,3],[28,-13.5,5]];export const RIDER=[-8,6.5,-1];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const SCENES={...SCENES_A,...SCENES_B};
export function createDirector(G,{store,art=ch=>'assets/foal-tale/'+ch+'.jpg'}={}){
 const THREE=G.THREE,W=G.world,player=G.horse.player,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
 const land=(x,z)=>{const h=W.groundH(x,z);return Number.isFinite(h)?h:0;},ground=(x,z)=>{const up=stallFloor(x,z);return up>.1?land(STALL.x,STALL.z)+up:land(x,z)+up;};
 /* She and the small things of the tale know the boards of the old stall, and while its door is open for a scene its walls
  * do not hold her. Everybody else keeps the ranch as it is. */
 const inside=(x,z)=>!!stallWall&&Math.hypot(x-STALL.x,z-STALL.z)<3.3,solid=W.solidWorld,mine=Object.create(W,{groundH:{value:ground},walls:{get:()=>life?.leading?lines():W.walls},solidWorld:{value:solid?{resolve:(p,o)=>inside(p.x,p.z)?0:solid.resolve(p,o)}:null}}),own=Object.create(G,{world:{value:mine}});
 const hands=createTaleHands(G),ui=createTaleUI(G,{hands,art}),sound=createTaleSound(G),props=createTaleProps(own);
 const waits=new Set(),people=new Map();let stallWall=null,stallDoor=null,run=null,foal=null,mother=null,herd=null,clock=0,paused=false,asked=null,declined=null,busy=false,locked=false,lastPos=null,wayTo=null,wayOn=0,walkFrom=null,trouble='',life=null;
 const water=(x,z)=>{try{return G.onFoot?.waterAt?.(x,z)||W.loonLake?.waterAt?.(x,z)||null;}catch(e){return null;}},floor=(x,z)=>Math.max(ground(x,z),water(x,z)?.surface??-1e9);
 // ---- the way round fences, posts, houses and deep water, for the feather
 const spot=V(),shut=(x,z)=>{if((water(x,z)?.depth||0)>.7)return true;const g=ground(x,z);spot.set(x,g,z);try{return !!(solid&&!inside(x,z)&&solid.resolve(spot,{bottom:g+.22,top:g+1.75,radius:.36})>0);}catch(e){return false;}};
 /* While the old stall is open for a scene it is no round thing any more: whoever walks to its door goes round its walls. */
 let hutted=null,hutFor=null;const lines=()=>{const w=W.walls||[];if(!stallWall)return w;if(hutFor!==w||hutted.length!==w.length+HUT.length){hutFor=w;hutted=[...w,...HUT];}return hutted;};
 const round={walls:lines,posts:()=>(W.colliders||[]).filter(c=>!c.precise&&!c.climb&&!c.terrainCliff),shut},trail=createPathSense(round);let corner=null;
 // the little one finds her own way round the same things
 const herWay=createLead({...round,sense:createPathSense(round)});
 // ---- and the reeds that would stand before a face
 const sight=createClearSight({THREE,scene:G.scene,beds:()=>['reeds','reedBed'].map(k=>props.get(k)?.userData.bed).filter(Boolean)});let veil=false;
 const inFrame=(p,eye,look,tan)=>{const dx=p.x-eye.x,dz=p.z-eye.z,a=dx*look.x+dz*look.z;return a>.5&&a<15&&Math.abs(dx*look.z-dz*look.x)<a*tan+.5;};
 function faces(eye,look){
  const out=[],tan=Math.tan((G.camera?.fov||45)*Math.PI/360)*Math.min(2.2,G.camera?.aspect||1.7);
  for(const f of [foal,mother])if(f?.shown){const down=['hide','lie','sleep','peek'].includes(f.acting),h=f.ready||!down?headOf(C,f):{x:f.pos.x,y:f.pos.y+.45,z:f.pos.z},k=f.step||4;out.push({x:h.x,y:h.y,z:h.z,r:.42,low:.30});out.push({x:f.pos.x,y:f.pos.y+(h.y-f.pos.y>.62?.55+.12*k:.34),z:f.pos.z,r:.46,low:.24});}
  const m=C.head();out.push({x:m.x,y:m.y,z:m.z,r:.30,low:.34});
  return out.filter(p=>inFrame(p,eye,look,tan));
 }
 // ---- waiting: every wait is asked once a frame
 const wait=(token,check)=>new Promise((res,rej)=>{if(token.dead)return rej(new Left(token.dead));waits.add({token,check,res,rej});});
 /* While a scene runs nobody else stands in the picture and nobody wears a name plate. Afterwards all is as it was. */
 const hushed=new Map(),signs=[],poles=[];let signsAt=-1e9;
 function hush(on){
  if(!on){for(const [o,l]of hushed)l===null?o.visible=true:o.layers.mask=l;hushed.clear();signsAt=-1e9;return;}
  const p=player.pos,plate=g=>{for(const c of g?.children||[])if(c.isSprite&&!hushed.has(c)){hushed.set(c,c.layers.mask);c.layers.set(30);}},away=g=>{if(!g||!g.visible)return;if(!hushed.has(g))hushed.set(g,null);g.visible=false;};
  for(const n of W.npcList||[]){const g=n.g;if(!g)continue;const mine=people.has(n.def?.id),d=Math.hypot(g.position.x-p.x,g.position.z-p.z);if(mine||d<60)plate(g);if(mine&&hushed.get(g)===null){g.visible=true;hushed.delete(g);}if(!mine&&d<15&&!run.riding)away(g);}
  for(const t of W.things||[])if(t.kind==='bottle'||t.kind==='chest'&&cam.on&&t.g&&Math.hypot(t.g.position.x-p.x,t.g.position.z-p.z)<8)away(t.g);
  // Her own horse waits a little out of the picture while the picture is being told.
  const wait=player.onFoot&&G.onFoot?.horse?.(),hg=wait?.group;if(hg){/* once out of the way it stays so, until you have walked on */const close=(cam.on||run&&!run.riding&&(hushed.get(hg)===null||ui.faded>.9))&&Math.hypot(wait.x-p.x,wait.z-p.z)<14;if(close)away(hg);else if(hushed.get(hg)===null){hg.visible=true;hushed.delete(hg);}}
  // The boards with names over houses and gates rest as well.
  if(clock-signsAt>6||clock<signsAt){signsAt=clock;signs.length=0;poles.length=0;const heads=[];G.scene?.traverse?.(o=>{if(o.name==='Arena | floodlight')poles.push({o,x:o.position.x,z:o.position.z});else if(o.isMesh&&o.name==='World render batch'){const s=o.geometry?.boundingSphere;if(s&&s.radius<1.2){const c=s.center.clone().applyMatrix4(o.matrixWorld);heads.push({o,x:c.x,z:c.z});}}if(o.isSprite&&o.material?.name==='World | floating label')signs.push(o);});for(const o of signs)if(!hushed.has(o)){hushed.set(o,o.layers.mask);o.layers.set(30);}for(const h of heads)if(poles.some(p=>Math.hypot(p.x-h.x,p.z-h.z)<1.6))poles.push(h);}
  // So does a lamp post that would stand in the middle of it.
  if(cam.on)for(const q of poles)if(Math.hypot(q.x-p.x,q.z-p.z)<15)away(q.o);
  plate(G.storyQuests?.stall?.()?.g);away(G.storyQuests?.foal?.()?.group);
 }
 function tickWaits(dt){for(const w of [...waits]){if(w.token.dead){waits.delete(w);w.rej(new Left(w.token.dead));continue;}let v;try{v=w.check(dt);}catch(e){waits.delete(w);w.rej(e);continue;}if(v){waits.delete(w);w.res(v);}}}
 // ---- light and weather
 const sky=(()=>{let held=null,from=0,to=0,t=0,s=0,wet=false;const now=()=>G.time.dayT?.()??.4,put=v=>{v=((v%1)+1)%1;(G.time.setDay||globalThis._setDay)?.(v);};return {
  get now(){return now();},get held(){return held!==null;},
  /** Keeps the light at one hour. It gets there softly, forward through the day unless the way back is much shorter. */
  hold(day,sec=2.5){from=now();let d=((day-from)%1+1)%1;if(d>.75)d-=1;to=from+d;s=Math.max(.01,sec);t=0;held=day;},
  run(day,sec=8){sky.hold(day,sec);const d=((day-from)%1+1)%1;to=from+(d<.02?0:d);return ()=>t>=s;},
  give(){held=null;},
  rain(on){if(on===wet)return;wet=on;G.time.setSky?.(on?'rain':'clear',on?900:170);},get wet(){return wet;},
  update(dt){if(wet)G.time.setSky?.('rain',900);else if(run&&G.time.skyNow?.()==='rain')G.time.setSky?.('clear',170);if(held===null)return;t=Math.min(s,t+dt);put(mix(from,to,smooth(t/s)));},
  reset(){held=null;if(wet)sky.rain(false);}
 };})();
 // ---- the camera, only while a scene asks for it
 const cam=(()=>{let shot=null,cutNow=false,k=1,len=1,fromEye=V(),fromAt=V(),eye=V(),at=V(),fov=55,fromFov=55,out=false,raw=false,live=false,fresh=true;const base={eye:V(),at:V(),fov:55},dir=V(),seen=V(),o={eye:V(),at:V(),fov:50};
  // A tree between the eye and what it looks at: the eye steps softly aside, and back when the tree is past.
  let aside=0,wish=0,trunkT=0;const trunks=[];
  function round(dt,cut){
   const dx=eye.x-at.x,dz=eye.z-at.z,L=Math.hypot(dx,dz);if((trunkT-=dt)<0||cut){trunkT=.4;trunks.length=0;for(const c of W.colliders||[])if(c.height>2.5&&Math.hypot(c.x-at.x,c.z-at.z)<16)trunks.push(c);}
   const px=-dz/(L||1),pz=dx/(L||1),free=s=>{const vx=dx+px*s,vz=dz+pz*s,q=vx*vx+vz*vz||1;for(const c of trunks){const t=Math.min(1,((c.x-at.x)*vx+(c.z-at.z)*vz)/q);if(t>.1&&Math.hypot(at.x+vx*t-c.x,at.z+vz*t-c.z)<Math.min(c.r||.6,.75)+.2)return false;}return true;};
   if(L<1.2||L>13||free(0))wish=0;else if(!wish||!free(wish))wish=[.7,-.7,1.4,-1.4,2.2,-2.2,3.1,-3.1,4.2,-4.2].find(free)||0;
   aside=cut?wish:aside+(wish-aside)*(1-Math.exp(-dt*(wish?3:1.4)));if(Math.abs(aside)>.004){eye.x+=px*aside;eye.z+=pz*aside;}
  }
  const brow=()=>C.head();
  G.on('camera',c=>{
   const C=G.camera;if(!shot&&!out){live=false;return false;}const cl=document.body?.classList;if(cl?.contains('se-ov-open')||cl?.contains('fpv')||G.photoPause)return false;
   base.eye.copy(C.position);C.getWorldDirection(dir);base.at.copy(C.position).addScaledVector(dir,5);base.fov=55;
   if(!live){eye.copy(base.eye);at.copy(base.at);fov=C.fov;fromEye.copy(eye);fromAt.copy(at);fromFov=fov;live=true;if(len<.02)k=1;}
   const dt=Math.min(c?.dt||.016,.1);k=Math.min(1,k+dt/Math.max(.001,len));let target=base;if(shot){o.fov=46;const r=shot(clock,o)||o;target=r;}
   const e=smooth(k);eye.lerpVectors(fromEye,target.eye,e);if(shot&&k<1&&!raw)roundHead(eye,fromEye,target.eye,e,brow());at.lerpVectors(fromAt,target.at,e);fov=mix(fromFov,target.fov||50,e);
   if(shot&&!raw&&!inside(at.x,at.z)&&!inside(eye.x,eye.z)){round(dt,fresh);fresh=false;try{seen.copy(at);seen.y=Math.max(at.y,floor(at.x,at.z)+.35);W.followCamera?.resolve?.(seen,eye,eye);}catch(x){}}
   const low=floor(eye.x,eye.z)+.16;if(shot&&eye.y<low&&!raw)eye.y=low;
   if(shot){sight.look(dt,{views:k<1?[{eye,at},{eye:target.eye,at:target.at}]:[{eye,at}],faces,cut:cutNow,beds:!veil});cutNow=false;}
   C.position.copy(eye);C.lookAt(at);if(Math.abs(C.fov-fov)>.02){C.fov=fov;C.updateProjectionMatrix();}
   if(out&&k>=1){out=false;live=false;if(C.fov!==55){C.fov=55;C.updateProjectionMatrix();}}
   return true;
  });
  return {
   /** fn(t,o) writes o.eye, o.at and o.fov. sec: how long the camera takes to get there; 0 is a cut. */
   to(fn,sec=1.8,opt={}){fromEye.copy(eye);fromAt.copy(at);fromFov=fov;if(!live&&G.camera){const d=V();G.camera.getWorldDirection(d);fromEye.copy(G.camera.position);fromAt.copy(G.camera.position).addScaledVector(d,5);fromFov=G.camera.fov;}shot=fn;raw=!!opt.raw;out=!fn;k=sec<.02?1:0;len=sec;fresh=cutNow=sec<.02;if(!fn)sight.release(true);},
   free(sec=1.4){if(shot||out)cam.to(null,sec);},drop(){shot=null;out=false;live=false;sight.release();},get on(){return !!shot;},get gliding(){return k<1;},eye,at
  };})();
 // ---- the player herself
 const me=(()=>{let auto=null,look=null,drive=null;return {
  get x(){return player.pos.x;},get z(){return player.pos.z;},get heading(){return player.heading;},get y(){return G.onFoot?.on?(G.onFoot.height??land(player.pos.x,player.pos.z))+hands.boards:ground(player.pos.x,player.pos.z)+(player.y||0);},get speed(){return Math.abs(player.speed||0);},get foot(){return !!player.onFoot;},get auto(){return !!(auto||drive);},
  place(x,z,h=player.heading){player.pos.x=x;player.pos.z=z;player.heading=h;player.speed=0;auto=null;look=null;lastPos={x,z};},
  /** Walks there by herself, round nothing cleverer than a post. After a while she is simply there. */
  walk(token,x,z,{speed=1.35,near=.25,max=14}={}){auto={x,z,speed,near,t:0,max};lock(false);return wait(token,()=>!auto).then(()=>{lock(locked);});},
  stop(){auto=null;},
  /** Steered by a scene: {x,z,speed} may be changed every frame. null gives her back to the player's hands. */
  drive(d){drive=d;if(d){look=null;lock(false,false);}else lock(locked);return d;},
  turn(a){player.heading+=a;look=null;},
  face(x,z=null){look=z===null?x:Math.atan2(x-player.pos.x,z-player.pos.z);},
  ride(R,dt){
   if(drive){const dx=drive.x-player.pos.x,dz=drive.z-player.pos.z,d=Math.hypot(dx,dz);if(d>.3)player.heading+=wrap(Math.atan2(dx,dz)-player.heading)*(1-Math.exp(-(drive.k||6)*dt));R.target=drive.speed||0;R.acMul=3;R.noJump=true;return;}
   if(auto){const a=auto,dx=a.x-player.pos.x,dz=a.z-player.pos.z,d=Math.hypot(dx,dz);a.t+=dt;if(d<a.near){auto=null;R.target=0;player.speed*=.3;return;}if(a.t>a.max){player.pos.x=a.x;player.pos.z=a.z;auto=null;player.speed=0;lastPos={x:a.x,z:a.z};return;}player.heading+=wrap(Math.atan2(dx,dz)-player.heading)*(1-Math.exp(-7*dt));R.target=Math.min(a.speed,.45+d*1.6);R.acMul=3;R.noJump=true;look=null;}
   else if(look!==null){const d=wrap(look-player.heading);player.heading+=d*(1-Math.exp(-4.2*dt));if(Math.abs(d)<.01)look=null;}
  },clear(){auto=null;look=null;drive=null;}
 };})();
 function lock(on,remember=true){if(remember&&!me.auto)locked=on;try{G.riding?.lock?.('foal-tale',!!on);if(on)G.riding?.releaseAll?.();}catch(e){}}
 // ---- who is there
 function needFoal(step,opt={}){if(!foal){foal=createTaleFoal(own,{step,scarf:store.tale.scarf,...opt});foal.show(false);foal.onCue=cue;}return foal;}
 function needMother(){if(!mother){mother=createTaleFoal(own,{role:'mother',seed:11});mother.show(false);mother.onCue=cue;}return mother;}
 function needHerd(){if(!herd){let near=null;try{near=nearBodies(G,{max:2});}catch(e){}const slots=HERD_PLACES.map(p=>[...p]);herd=createSkyHerd(G,{count:7,seed:3,nearBody:near,places:slots});
  /* k 0: a herd on its way. k 1: they have made room, and somebody flies in the middle of them. */
  herd.room=k=>{k=smooth(k);HERD_PLACES.forEach((p,i)=>{for(let j=0;j<3;j++)slots[i][j]=mix(p[j],ROOM[i][j],k);});};}return herd;}
 function cue(name,who){const m=who===mother;if(name==='call'){if(C.oneNote&&!m)sound.one();else sound.call({who:m?'mother':'foal'});}else if(name==='nocall')sound.none();else if(name==='sneeze')sound.sneeze();else if(name==='splash')sound.splash(.35);else if(name==='stamp')sound.knock();else if(name==='one')sound.one();}
 const token=()=>run?.token;
 // ---- what a scene is given
 const C={G,THREE,hands,ui,sound,props,sky,cam,me,W:WORDS,places:PLACES,ground,water,floor,V,smooth,clamp,mix,wrap,
  get foal(){return needFoal(bodyAt(store.tale.ch,store.tale.step));},get mother(){return needMother();},get herd(){return needHerd();},get tale(){return store.tale;},get t(){return clock;},get waits(){return run?.waits||0;},
  wait:s=>{let n=s;return wait(token(),dt=>(n-=dt)<=0);},
  /** Until something is true. After max seconds it goes on all the same and says false. */
  until:(f,max=Infinity)=>{let n=max,r;return wait(token(),dt=>{n-=dt;r=f(dt);return r||n<=0?{r}:0;}).then(o=>o.r||false);},
  frame:()=>wait(token(),()=>1),
  tween:(s,f)=>{let t=0;return wait(token(),dt=>{t=Math.min(1,t+dt/Math.max(.001,s));f(smooth(t),t);return t>=1;});},
  /** Something another part of the game has promised, unless the player leaves first. */
  join:(p,max=30)=>{let done=false,v,err=null,n=max;Promise.resolve(p).then(x=>{v=x;done=true;},e=>{err=e;done=true;});return wait(token(),dt=>done||(n-=dt)<=0).then(()=>{if(err)throw err;return v;});},
  act:(name,opt)=>C.join(C.foal.act(name,opt),opt?.max||9),
  say:(l,s)=>l?ui.say(l[1],l[0],s):ui.say(''),
  async tell(...ls){for(const l of ls){const s=C.say(l);await C.wait(Math.max(1.6,s-.5));if(G.readAloud?.holds?.())await C.until(()=>!G.readAloud.holds(),40);}},
  hush(){ui.say('');},
  lock:on=>lock(on),
  /** The big button, touched once. */
  async tap(verb,{max=Infinity}={}){hands.listen(true);ui.ask(verb,'tap');const r=await C.until(()=>hands.tap(),max);ui.ask(null);hands.listen(false);return r;},
  /** The big button, held for s seconds in all. each(progress, dt, held) is called every frame. */
  async hold(verb,{s=2,back=.6,each=null,max=Infinity,mode='hold',keep=false}={}){hands.listen(true);ui.ask(verb,mode);let p=0;const ok=await C.until(dt=>{p=clamp(p+(hands.hold?dt/s:-dt/s*back));ui.fill(p);each?.(p,dt,hands.hold);return p>=1;},max);if(!keep){ui.ask(null);hands.listen(false);}return !!ok;},
  /** Strokes to and fro. need: how many. fast(): called when it was too hasty. */
  async strokes(verb,{need=6,mode='sweep',each=null,fast=null,back=null,pull=1,max=45}={}){hands.listen(true);ui.ask(verb,mode);let n=0,cool=0;await C.until(dt=>{cool-=dt;const o=hands.sweep(),l=mode==='brush'?Math.max(0,o.x)+Math.max(0,o.y)*.35:Math.abs(o.x)+Math.abs(o.y)*.35;if(back&&o.x<-.3&&cool<=0){cool=2.4;back();}if(fast&&o.fast>.75&&l>.02&&cool<=0){cool=3.4;n=Math.max(0,n-1);fast();}else if(cool<=(fast?2.2:9)||!fast)n+=Math.min(l,.5+dt*7)*pull;each?.(clamp(n/need),dt,o);return n>=need;},max);ui.ask(null);hands.listen(false);},
  /** Breathing with somebody. Sitting still works as well, it only takes longer. */
  async breathe({with:who=C.foal,need=3,max=60,each=null}={}){C.breathing=!!who.ready;hands.listen(true);ui.ask('breathe','breathe');let good=0,cloud=0;const all=need*3.2;const ok=await C.until(dt=>{const b=who.breath01||0,up=b<.5,her=Math.sin(Math.PI*clamp(b)),match=hands.hold===up;good+=dt*(match&&(hands.hold||good>0)?1:.34);ui.ring(her,hands.breath,match?1:0);if((cloud-=dt)<0&&!up){cloud=1.6;sound.breathOut();props.breath?.(who.anchors?.muzzle);if(match)props.breath?.('me');}each?.(clamp(good/all),dt,match);return good>=all;},max);ui.ring(null);ui.ask(null);hands.listen(false);C.breathing=false;return ok;},
  async choose(list,opt){let v=null;ui.choose(list,id=>{v=id;},opt);await C.until(()=>v!==null);return v;},
  walk:(x,z,o)=>me.walk(token(),x,z,o),drive:d=>me.drive(d),
  /** One jump, from where she is to another place: up on a bale, down into straw. y is the height of what she lands on. */
  async hop({x,z,y=0},{s=.75,high=.5}={}){const a={x:me.x,z:me.z,y:hands.lifted},g=ground(a.x,a.z),h=ground(x,z);await C.tween(s,(k,t)=>{const px=mix(a.x,x,t),pz=mix(a.z,z,t),top=mix(g+a.y,h+y,t)+4*high*t*(1-t);player.pos.x=px;player.pos.z=pz;lastPos={x:px,z:pz};hands.lift(top-ground(px,pz));});hands.lift(y);},
  /** Dark for a moment, while something is put in its place. */
  async dark(f,{out=.45,into=.7,hold=.12}={}){ui.fade(1,out);await C.until(()=>ui.faded>=1,3);let late=0;const w=wait(token(),dt=>{late+=dt;if(late>1.6&&ui.faded>.98)ui.moment(true);return late<0;}).catch(()=>{});void w;try{await f?.();await C.wait(hold);/* never an empty place where she should stand */if(foal&&foal.shown&&!foal.ready)await C.until(()=>foal.ready,15);}finally{late=-1e9;ui.moment(false);ui.fade(0,into);}},
  /** "Stay until morning": the light runs on for eight seconds. */
  async morning(day=.165,s=8){const done=sky.run(day,s);await C.until(()=>done());sky.hold(day,.01);},
  /** Puts the little one somewhere. Only in the dark, or when nobody is looking. */
  put(who,x,z,h){const was=who.shown;who.show(false);who.place(x,z,h);who.show(was);return who;},
  async ready(who=C.foal,step=null){if(step)await C.join(who.setStep(step),20);await C.until(()=>who.ready,20);},
  distance:(a=foal,b=me)=>dist(a.pos||a,b.pos||b),
  head:()=>{const w=G.onFoot?.on?1.52:2.35;return {x:me.x,y:me.y+(hands.weights.lie>.5?.25:hands.weights.sit>.5?.72:w),z:me.z};},
  /** A neighbour comes and stands here while the scene runs; afterwards he is back where he was. */
  person(id,x,z,heading=0){const n=W.npcList?.find(n=>n.def?.id===id);if(!n?.g)return null;if(!people.has(id))people.set(id,{g:n.g,x:n.g.position.x,y:n.g.position.y,z:n.g.position.z,r:n.g.rotation.y});n.g.position.set(x,ground(x,z),z);n.g.rotation.y=heading;return n;},
  /** The old stall is one round thing nobody can walk into. While somebody is in it, that round thing is away. */
  stall(open){const S=G.storyQuests?.stall?.();if(S?.door){if(open&&stallDoor===null){stallDoor=S.door.rotation.y;S.door.rotation.y=-1.75;}else if(!open&&stallDoor!==null){S.door.rotation.y=stallDoor;stallDoor=null;}}if(open&&!stallWall){const i=W.colliders?.findIndex(c=>Math.abs(c.x+3)<.01&&Math.abs(c.z+26)<.01&&c.r>1.5);if(i>=0){stallWall=W.colliders[i];W.colliders.splice(i,1);}}else if(!open&&stallWall){W.colliders.push(stallWall);stallWall=null;}},
  follow:on=>life.follow(on),count:()=>++run.waits,flag:o=>store.change(t=>({...t,...o})),
  /* on: how many metres there are still to go behind this place. A place on the way is no end: the feather stays. */
  way:(p,on=0)=>{wayTo=p;wayOn=on;corner=null;},
  /** While you part the reeds yourself they may stand before her. */
  veil:on=>{veil=!!on;},
  /** She comes into the stable. True only when the save that was read back has her. */
  adopt(choice){G.save.sync(s=>{adoptTale(s,G.horse.grantHorse,choice);});const s=G.save.fresh(),ok=adopted(s);store.read();if(ok)try{G.horse.reloadHorses?.();}catch(e){console.warn('foal tale',e);}return ok;},
  /** From the grass onto her back: she is the player's own horse now. */
  mountHer(){const id=store.tale.horseId,i=G.horse.myHorses?.findIndex(h=>h?.id===id);if(!(i>=0))return false;if(G.horse.ridden?.()?.id!==id){G.save.sync(s=>{if((s.horses||[]).some(h=>h.id===id))s.ridingHorseId=id;});G.riding?.releaseAll?.();player.speed=player.y=player.vy=0;G.ranchSys.setRideIdx(i);G.horse.rebuildAll();}if(G.onFoot?.on)G.onFoot.mount({here:true});return true;},get left(){return !!run?.token.dead;},get corner(){return corner;},
  /** Her way round, and when there is none, over the rail: she opens her wings and lands beside you. Whoever is too small for that, or caught twice, is put there in the dark. */
  herWay,lines,
  async over(h=me.heading,dark=false){
   const f=C.foal,p=herWay.beside(me,h)||{x:me.x+Math.sin(h)*.9,z:me.z+Math.cos(h)*.9};if(C.distance(f,p)>12&&f.place(p.x,p.z,h))return 'placed';
   if(dark||(f.step||1)<3){await C.dark(()=>{f.cancel();C.put(f,p.x,p.z,h);});return 'put';}
   sound.feathers(1.6,.15);return C.join(f.fly(herWay.leap(f.pos,p,ground),{speed:5.4}),8);
  }
 };
 life=createFollower({G,THREE,C,store,ui,sound,props,foal:()=>foal,needFoal,scene:()=>run,ground,water,player});
 // ---- telling it
 const near=(p,r)=>Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<r;
 const startPlace=(t=store.tale)=>{const c=chapterOf(t.ch);if(!c)return null;const S=SCENES[c.id],p=S?.at?.(t.step);if(p)return p;return PLACES[STARTS[c.id][0]];};
 function why(){
  if(G.course?.get?.())return 'race';if(G.course?.drillActive?.())return 'lesson';if(G.worldPkg?.vehicle?.())return 'ride';if(G.roundup?.state?.().active||G.roundup?.isActive?.())return 'roundup';if(G.airSchool?.active?.()&&!run?.flying)return 'air school';if(G.mastery?.isWild?.())return 'wild';if(G.summon?.state?.open)return 'summon';if(G.rescueRide?.snapshot?.()?.active)return 'rescue ride';return '';
 }
 const covered=()=>{const c=document.body?.classList;return !!(c&&(c.contains('se-ov-open')||c.contains('se-screen-open')||c.contains('fpv')||c.contains('posing'))||G.dialogue?.active||G.screenInput?.active||G.photoPause||G.cam?.isFree?.()||ui.reading);};
 async function begin(){
  if(run||busy||why())return false;const t=store.tale,c=chapterOf(t.ch);if(!c||!SCENES[c.id])return false;busy=true;
  ui.start(null);const S=SCENES[c.id],tk={dead:''};run={ch:t.ch,id:c.id,token:tk,waits:t.waits||0,from:t.step,home:startPlace(),range:S.range||60,t:0};declined=null;asked=null;busy=false;lastPos={x:player.pos.x,z:player.pos.z};
  ui.later(()=>leave('later'));ui.warm(t.ch);life.scene(true);wayTo=null;G.run('foalTale',{on:true,ch:t.ch,step:t.step});for(const n of [bodyAt(t.ch,chapterOf(t.ch).steps.at(-1)),bodyAt(t.ch+1,chapterOf(t.ch+1)?.steps[0])])if(n&&n!==foal?.step)preloadTaleFoal(own,n);
  try{
   ui.scene(true,true);lock(true);
   if(!player.onFoot&&S.foot!==false&&!S.mounted?.(t.step)){if(!G.onFoot?.dismount?.()&&!player.onFoot)throw new Left('horse');await C.until(()=>player.onFoot,3);}
   await S.enter?.(C,store.tale.step);
   while(store.tale.ch===run.ch){
    const step=store.tale.step;await S.steps[step](C);if(tk.dead)throw new Left(tk.dead);
    if(!store.change(x=>x.ch===run.ch&&x.step===step?nextStep(x,Date.now()):x)){ui.say(...['The game could not write that down.','',4]);await C.tap('again');continue;}
   }
   const done=run.ch;await S.close?.(C);finish('done');G.run('foalTale',{on:false,ch:done,done:true});await turnPage(done);
   return true;
  }catch(e){if(!e?.left){console.warn('foal tale',run?.id,store.tale.step,e);trouble=String(e?.stack||e);}finish(e?.why||'trouble');return false;}
 }
 function leave(reason='later'){if(!run)return;run.token.dead=reason||'later';if(reason==='later'||reason==='away')declined={ch:run.ch,x:player.pos.x,z:player.pos.z};tickWaits(0);}
 function finish(reason){
  const r=run;run=null;if(!r)return;r.token.dead=r.token.dead||reason;tickWaits(0);try{SCENES[r.id].leave?.(C,reason);}catch(e){console.warn(e);}
  for(const p of people.values()){p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.r;}people.clear();hush(false);C.stall(false);
  hands.reset();ui.clear();ui.scene(false);veil=false;corner=null;cam.free(reason==='done'?1.4:.7);me.clear();lock(false);sky.reset();sound.bed('');sight.release();props.clear(r.ch);herd?.show(false);herd?.room(0);mother?.show(false);
  if(foal){foal.cover(null);foal.wings(null);foal.look(null);foal.mood({fear:0,joy:.2,tired:0});foal.anchorPoint=null;}
  life.scene(false,{reason,ch:r.ch});keepsakes();
 }
 // What stays at the old stall for good: the notches on the post, and one day her long feather. Out of sight, out of the picture.
 function keepsakes(){const t=store.tale,p=PLACES.post,n=near(p,46)?notchesAt(t.ch,t.step):0;props.notches(n);props.postFeather(n>0&&(t.ch>12||t.ch===12&&t.step!=='hang'));}
 let lookAgain=0;
 // Far away the wings change to a coarser plumage that is not laid anew in every frame; cut to a foal's size its feathers
 // would grow like needles. One little horse can afford the finer one at any distance.
 const plumes=new Set();let plumeT=0;
 /* Whoever sits or lies in the bedding lies on the straw, not under it. */
 const inStraw=()=>Math.hypot(player.pos.x-STALL.x,player.pos.z-STALL.z)<1.15&&props.get('bedding')?.visible?.11*Math.max(hands.weights.lie,hands.weights.sit):0;
 /* On the ground an open wing is held still. It beats when she runs, when she flies, and when an act says so. */
 const stillness=new Map();
 function calmWings(who,dt){const f=who?.figure;if(!f)return;let k=stillness.get(who)||0;k+=((!who.flying&&(who.speed||0)<1.2?1:0)-k)*(1-Math.exp(-3*dt));stillness.set(who,k);f.still=.92*k;}
 function fineWings(dt){if((plumeT-=dt)<0){plumeT=.25;plumes.clear();foal.root?.traverse?.(o=>{if(o.name==='WingCoverts'&&o.parent?.userData.kind==='feather')plumes.add(o.parent.userData);});}for(const u of plumes)if(u.next>2)u.next=2;}
 /* The page of her book, and where the tale goes on: straight there, or later with the feather to show the way. */
 async function turnPage(ch){
  const c=chapterOf(ch),n=chapterOf(store.tale.ch);sound.chime();turnedAt=clock;hands.listen(true);const how=await new Promise(done=>ui.page({ch,title:c.title,line:c.line,next:n?CARD.next+': '+n.title+'. '+STARTS[n.id][1]+'.':''},done));hands.listen(false);offerAt=clock+.2;if(!n)return;
  freshT=300;if(how==='go'&&takeThere())return;declined={ch:n.ch};ui.say(CARD.along,'',6);
 }
 /* Between two chapters a feather floats toward the place where the tale goes on, and says how far it is. It rests while
  * something else is going on, and where somebody has just said "Later". */
 let offerAt=0,turnedAt=0,freshT=180;
 function onward(){
  const t=store.tale,c=chapterOf(t.ch);if(run||busy||!store.open||!c||t.ch>store.last||t.ch===1&&t.step==='rook'&&freshT<=0||ui.starting||ui.paged||why()||covered()||player.flying)return null;
  const p=startPlace(t);return p&&!(declined&&near(p,18))&&(inValley(player.pos.x,player.pos.z)||near(p,120))?p:null;
 }
 function offer(){
  const t=store.tale,c=chapterOf(t.ch);let show=false;
  if(!run&&!busy&&c&&SCENES[c.id]&&t.ch<=store.last&&!why()&&!covered()&&!player.flying&&!ui.paged&&clock>offerAt){
   const p=startPlace(t);if(declined&&(declined.ch!==t.ch||!near(p,18)))declined=null;
   const close=near(p,SCENES[c.id].near||9)||player.onFoot&&life.with&&near(p,(SCENES[c.id].near||9)*1.4);
   // A dark feast post within reach comes first: one press of E must not hang a wreath and open the tale at once.
   show=close&&!declined&&!G.wreathRoad?.feast?.near;
  }
  if(show&&!ui.starting){hands.listen(true);ui.start({title:c.title,small:CARD.title,verb:CARD.go,go:()=>begin(),later:()=>{declined={ch:t.ch};ui.start(null);hands.listen(false);}});}
  else if(!show&&ui.starting){ui.start(null);hands.listen(false);}
  if(ui.starting&&hands.tap())begin();
  // The first moment of a page is only for looking.
  if(ui.paged){if(clock-turnedAt<1.3)hands.tap();else if(hands.tap())ui.paged.done('go');}
 }
 // ---- the way there: a light that stands over the place, and how far it is
 function takeThere(){
  // Far away the player is set down near the place; the way there is no part of the tale.
  const p=startPlace();if(!p)return false;if(why())return false;declined=null;
  if(near(p,24)){begin();return true;}
  if(G.run('travelGate','foal-tale'))return false;busy=true;ui.fade(1,.4);const tk={dead:''};
  wait(tk,()=>ui.faded>=1).then(()=>{if(player.onFoot)G.onFoot.mount();G.riding?.releaseAll?.();const h=p.heading??0,x=p.x-Math.sin(h)*3.4+Math.cos(h)*2,z=p.z-Math.cos(h)*3.4-Math.sin(h)*2,q=dry(x,z)?{x,z}:p;player.pos.x=q.x;player.pos.z=q.z;player.heading=Math.atan2(p.x-q.x,p.z-q.z)||h;player.speed=0;G.followCam?.reset?.();lastPos={...q};return wait(tk,(n=>()=>--n<0)(8));}).then(()=>{ui.fade(0,.6);busy=false;return begin();}).catch(e=>{busy=false;ui.fade(0,.3);console.warn(e);});
  return true;
 }
 const dry=(x,z)=>!(water(x,z)?.depth>.15);
 // ---- every frame
 G.on('ride',(R,dt)=>{if(run||me.auto){me.ride(R,dt);if(run){R.noJump=true;run.ride?.(R,dt);}}});
 G.on('tick',(dt,t)=>{
  dt=Math.min(dt||0,.1);if(!(dt>0))return;const hold=covered();paused=hold&&!!run;ui.root.hidden=hold&&!ui.reading||!!run?.blank;
  if(!paused){clock+=dt;hands.think(dt);}
  if(run){
   run.t+=dt;const w=why();if(w)leave(w);
   else{const p=player.pos,jump=lastPos&&Math.hypot(p.x-lastPos.x,p.z-lastPos.z);if(jump>22)leave('travel');else if(!run.wide&&run.home&&Math.hypot(p.x-run.home.x,p.z-run.home.z)>run.range&&!near(startPlace()||run.home,run.range))leave('away');else if(SCENES[run.id].foot!==false&&!run.riding&&!player.onFoot&&run.t>1&&!SCENES[run.id].mounted?.(store.tale.step))leave('horse');}
   lastPos={x:player.pos.x,z:player.pos.z};
  }
  if(!paused)tickWaits(dt);sky.update(paused?0:dt);if(run)hush(true);hands.boards=player.onFoot&&run?ground(player.pos.x,player.pos.z)-land(player.pos.x,player.pos.z)+inStraw():0;
  life.update(dt,t);if(!run&&(lookAgain-=dt)<0){lookAgain=.7;keepsakes();}
  if(foal){fineWings(dt);calmWings(foal,dt);foal.update(paused?0:dt,t);}if(mother?.shown){calmWings(mother,dt);mother.update(paused?0:dt,t);}herd?.update(paused?0:dt,t);
  hands.pose(paused?0:dt,t);sight.tick(dt);sound.update(dt);props.update(paused?0:dt,t,C);if(!paused)run?.each?.(dt,t);ui.update(dt);if(freshT>0&&!run)freshT-=dt;if(walkFrom&&(!run||Math.hypot(player.pos.x-walkFrom.x,player.pos.z-walkFrom.z)>5)){walkFrom=null;if(ui.tipped==='walk')ui.tip(null);}{/* one thing shows the way at a time: while the tale is fresh the feather, afterwards the arrow of the game */const p=wayTo||life.way();let q=p?null:onward();if(q&&freshT<=0&&G.seHud?.way?.classList?.contains('on'))q=null;corner=p&&!paused?trail.next(player.pos,p,dt):null;const e=ui.way(p||q,W,G.camera,player.pos,!!q&&freshT<=0,corner,p&&p===wayTo?wayOn:0);document.body?.classList?.toggle?.('ft-way',!!e);}offer();
 });
 // A horse that can fly may not steal the show in chapter eleven, and nobody travels away unasked in the dark.
 G.on('activityGate',kind=>{if(run&&run.id==='edge'&&kind==='flight'){ui.say(WORDS.edge.herself[1]);return true;}if(run&&kind!=='flight'&&!run.flying)leave(String(kind||'other'));});
 G.on('escape',()=>{if(ui.reading){ui.book(null);return true;}if(ui.paged){ui.paged.done('later');return true;}if(run){leave('later');return true;}return false;});
 const api={C,ui,sound,hands,cam,sky,props,me,life,secret:null,
  get run(){return run;},get foal(){return foal;},get mother(){return mother;},get herd(){return herd;},get clock(){return clock;},get trouble(){return trouble;},get wayTo(){return wayTo&&(corner||wayTo);},get goal(){return wayTo;},trail,sight,get veiled(){return veil;},get onward(){return onward();},get paused(){return paused;},
  begin,leave,takeThere,startPlace,book(){const t=store.tale;ui.book(TALE.filter(c=>t.book.includes(c.ch)));},
  /** The four scarves, to change the colour as often as anybody likes. */
  scarves(){if(run)return;const cols={blue:'#3d6fb4',red:'#b5342e',yellow:'#e0b23c',green:'#4d8a4f'};ui.choose(Object.keys(cols).map(id=>({id,label:NAMES.scarves[id],color:cols[id]})),id=>{G.foalTale.scarf(id);},{on:store.tale.scarf});},
  /** Up to the herd once more, as often as anybody likes. */
  async again(){
   if(run||busy||why()||store.tale.horseId==null)return false;run={ch:DONE,id:'back',token:{dead:''},waits:0,home:null,range:1e9,t:0,riding:true,flying:true,wide:true};ui.later(()=>leave('later'));lastPos={x:player.pos.x,z:player.pos.z};life.scene(true);
   try{const p=PLACES.door;await C.dark(async()=>{if(!C.mountHer())throw new Left('gone');if(Math.hypot(player.pos.x-p.x,player.pos.z-p.z)>200||!player.flying)atRunway(C);await C.wait(.5);});await SCENES.back.fly(C);finish('done');return true;}catch(e){if(!e?.left)console.warn('foal tale',e);finish('left');return false;}
  },
  /** The herd goes over at dawn, for whoever is awake. Somebody up there is flown with for a while. */
  dawn(){if(run||why()||herd?.flying)return false;const H=needHerd(),p=player.pos,g=ground(p.x,p.z),up=player.flying&&player.y>8,y=up?g+player.y+3:g+48,a=.35,s=Math.sin(a),c=Math.cos(a),at=(d,side,h)=>({x:p.x+s*d+c*side,y:h,z:p.z+c*d-s*side});H.show(true);H.pass({from:at(-190,-30,y+26),via:[at(-60,-6,y+3),at(10,4,y),at(80,10,y+3)],to:at(230,-30,y+34),seconds:36}).then(()=>{if(!run)H.show(false);}).catch(()=>{});sound.call({who:'mother',far:1,at:9});return true;},
  setRun:o=>{if(run)Object.assign(run,o);},
  /** For the visit after the reload: her body is fetched before she is needed. */
  warm(){const t=store.tale;return preloadTaleFoal(G,bodyAt(t.ch,t.step));},
  idle(){return !run&&!busy;},
  snapshot(){return {run:run?{ch:run.ch,id:run.id,step:store.tale.step,t:+run.t.toFixed(1)}:null,said:ui.said,ask:ui.asked,choice:!ui.root.hidden&&ui.choice?.list?.map(o=>o.id)||null,starting:!!ui.starting,page:ui.paged?.ch||null,foal:foal?.snapshot()||null,mother:mother?.shown?mother.snapshot():null,...life.snapshot(),camera:cam.on,sky:+sky.now.toFixed(3),trouble};}
 };
 C.api=api;C.run=()=>run;C.moving=on=>{ui.stick(on);ui.tip(on?'walk':null);walkFrom=on?{x:player.pos.x,z:player.pos.z}:null;if(on){hands.listen(false);lock(false);}else lock(true);};
 return api;
}
