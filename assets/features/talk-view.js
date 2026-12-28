/* A talk in the Basin is face to face: the camera steps up to whoever speaks, they look at you, blink and speak,
   and the words stand underneath. It only borrows the camera: closing the card gives it back exactly as it was. */
import {room,distanceFor,chooseAngle,horseLines,manPoint,gazeOf,stepBack} from '../talk-shot.mjs?v=valley-tales-1';
export const id='talk-view';
const TALL=.94,WIDE=.8;                                     // what the picture shows of somebody: hat to belt, and room for the hands
export function install(G){
 const dlg=document.getElementById('dlg'),T=G.THREE;if(!dlg||!T||!G.world)return;
 const W=G.world,V=()=>new T.Vector3(),at=V(),head=V(),eye=V(),safe=V(),before=V(),stood=V(),aim=V();
 let S=null,light=0,lit=null,horse=false;
 const css=document.createElement('style');css.textContent=`
@keyframes talkIn{from{opacity:0}}
body.dialogue-open.talk-view #dlg{transition:none!important;animation:talkIn .28s ease-out!important}      /* it stands where it stands: the camera measures it at once */
body:is(.talk-view,.talk-horse) #dialogueShade{background:linear-gradient(180deg,rgba(13,26,29,0) 45%,rgba(13,26,29,.18) 70%,rgba(13,26,29,.46))}
body.dialogue-open.talk-side #dlg{left:auto!important;right:max(28px,5vw)!important;bottom:50%!important;transform:translateY(50%)!important;width:clamp(380px,36vw,520px)!important;max-height:calc(100dvh - 60px)!important}
@media(max-height:500px) and (min-width:560px){body.dialogue-open.talk-view #dlg{left:auto!important;right:calc(14px + env(safe-area-inset-right))!important;bottom:calc(12px + env(safe-area-inset-bottom))!important;transform:none!important;width:min(54vw,500px)!important;max-height:calc(100dvh - 24px)!important}}
@media(max-width:559px){body.dialogue-open.talk-view #dlg{max-height:62dvh!important}body.talk-view #dlg .qsay{display:none!important}body.talk-view #dlg .qrow{padding-block:3px!important;margin-block:0!important}}`;
 document.head.append(css);
 const riderHead=g=>{let b=null;g.traverse(o=>{if(!b&&o.isBone&&/^(DEF-)?(spine006|head)$/i.test(o.name)&&/rider/i.test(path(o,g)))b=o;});return b;};
 const path=(o,top)=>{let s='';for(let p=o;p&&p!==top;p=p.parent)s+=p.name+'/';return s;};
 const personOf=q=>W.npcCharacters?.get?.(q.def.id)||null;
 /* The face, or where it will be once they have loaded. */
 function face(out){
  const q=S.q,bone=personOf(q)?.bones?.Head;
  if(bone){bone.getWorldPosition(out);S.size=q.g.scale.x||1;return;}
  q.g.getWorldPosition(out);out.y+=q.def.rider?2.28:1.52;
 }
 const boxOf=a=>horseLines(a.pos.x,a.pos.z,a.heading||0,a.parts?.group?.scale?.x||1);
 /* Whoever stands round `at`: `me` is the one the picture is of (a group), and `rider` says they sit on a horse. */
 function bodies(at,me,rider){
  const p=G.horse.player,list=[],near=(x,z)=>Math.hypot(x-at.x,z-at.z)<8;
  if(G.onFoot?.on)list.push(manPoint(p.pos.x,p.pos.z));else list.push(...horseLines(p.pos.x,p.pos.z,p.heading,G.horse.ridden?.()?.parts?.group?.scale?.x||1));
  for(const group of [G.horse.herd?.(),W.visitors,W.ponies,...(G.worldPkg?.herds||[]).map(h=>h.members)])for(const a of group||[])if(a?.pos&&a.parts?.group&&a.parts.group!==me&&near(a.pos.x,a.pos.z)&&a.parts.group.visible!==false)list.push(...boxOf(a));
  const filly=G.storyQuests?.filly;if(filly?.group?.parent&&filly.group.visible&&near(filly.group.position.x,filly.group.position.z))list.push(...horseLines(filly.group.position.x,filly.group.position.z,filly.group.rotation.y,filly.group.scale.x));
  for(const k of W.colliders||[]){const d=Math.hypot(k.x-at.x,k.z-at.z);if(k.r<=1&&d<6&&d>k.r)list.push({a:k,b:k,r:Math.min(.6,k.r)*.7});}   // posts, bushes and trunks
  if(rider){const h=me.rotation.y,s=Math.sin(h),c=Math.cos(h);list.push({a:{x:at.x+s*.7,z:at.z+c*.7},b:{x:at.x+s*1.7,z:at.z+c*1.7},r:.3});}   // and the head of the horse somebody sits on
  for(const e of W.npcList||[])if(e.g!==me&&!e.def.rider&&near(e.g.position.x,e.g.position.z))list.push(manPoint(e.g.position.x,e.g.position.z));
  return list;
 }
 /* Jumps, tables and barrels no wall list knows: every solid small thing round them is asked once, when the talk begins. */
 const ray=new T.Raycaster(),ball=new T.Sphere(),dir=V(),spot=V(),HITS=[];
 function things(reach){
  const list=[],skip=new Set([G.horse.player.mesh,S.q.g,...(W.visitors||[]).map(v=>v.parts.group),...(W.ponies||[]).map(v=>v.parts.group),...(G.horse.herd?.()||[]).map(a=>a.parts?.group)]);
  const visit=o=>{
   if(!o.visible||skip.has(o))return;
   const g=o.geometry,m=o.material;
   if(o.isMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&!(o.isInstancedMesh&&o.count>600)&&g?.attributes?.position?.count<30000&&!(m&&!Array.isArray(m)&&(m.transparent||m.depthTest===false||m.alphaTest>0))){
    if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();ball.copy(o.boundingSphere);}else{if(!g.boundingSphere)g.computeBoundingSphere();ball.copy(g.boundingSphere);}
    ball.applyMatrix4(o.matrixWorld);if((o.isInstancedMesh||ball.radius<5)&&ball.center.distanceTo(at)<reach+ball.radius+.4)list.push(o);
   }
   for(const c of o.children)visit(c);
  };
  visit(G.scene);return list;
 }
 const hit=(list,from,to)=>{dir.copy(to).sub(from);ray.near=.02;ray.far=dir.length();ray.set(from,dir.normalize());HITS.length=0;for(const o of list){o.raycast(ray,HITS);if(HITS.length)return true;}return false;};   // asked one by one: what is drawn in a batch has left its layer, and intersectObjects would pass it by
 /* 1: nothing between the lens and them. The way is asked from both ends: to the face, past both shoulders, to chest and waist. */
 function open(angle,reach,list){
  place(angle,reach,eye);if(hit(list,at,eye)||hit(list,eye,at))return 0;
  let seen=1;for(const k of [-.24,.24]){spot.set(eye.x+Math.cos(angle)*k,eye.y,eye.z-Math.sin(angle)*k);if(hit(list,at,spot)||hit(list,spot,at))seen-=.3;}
  if(!S.q.def.rider)for(const k of [.3,.5,.68]){spot.set(at.x,at.y-k*S.size,at.z);if(hit(list,spot,eye)||hit(list,eye,spot))seen-=.35;}
  return seen;
 }
 const place=(angle,reach,out)=>out.set(at.x+Math.sin(angle)*reach,at.y+S.low,at.z+Math.cos(angle)*reach);
 function begin(q){
  const cam=G.camera;before.copy(cam.position);stood.copy(G.horse.player.pos);
  S={q,t:0,angle:0,size:1,low:0,gaze:{x:0,z:0},turned:cam.quaternion.clone()};face(at);
  S.tall=q.def.rider?1.9:TALL;S.wide=q.def.rider?innerWidth<innerHeight?1.35:1.8:WIDE;
  /* A horse that stands right on them takes a step back first: nobody talks out of a horse's belly. */
  const p=G.horse.player;if(!q.def.rider){const s=stepBack({x:at.x,z:at.z},G.onFoot?.on?[manPoint(p.pos.x,p.pos.z)]:horseLines(p.pos.x,p.pos.z,p.heading,G.horse.ridden?.()?.parts?.group?.scale?.x||1));if(s){p.pos.x+=s.x;p.pos.z+=s.z;p.speed=0;}}
  document.body.classList.add('talk-view');G.dialogue.settle?.();                // the card has its place before it is measured
 }
 function end(){
  const cam=G.camera,p=G.horse.player.pos;
  if(Math.hypot(p.x-stood.x,p.z-stood.z)<1.5){cam.position.copy(before);cam.quaternion.copy(S.turned);}
  S=null;document.body.classList.remove('talk-view','talk-side');
 }
 /* 0 by day, 1 at night. */
 const dark=d=>{const s=(a,b)=>{const k=Math.max(0,Math.min(1,(d-a)/(b-a)));return k*k*(3-2*k);};return Math.max(s(.82,.89),1-s(.19,.25));};
 /* A soft light on the one who speaks: they often stand with their back to the sun or under a roof. */
 function shine(dt){
  const rig=S?personOf(S.q):null;if(rig&&rig!==lit){lit?.setTalkLight?.(0);lit=rig;light=0;}
  light+=((S?1:0)-light)*(1-Math.exp(-dt*(S?5:9)));if(!S&&light<.01){light=0;lit?.setTalkLight?.(0);lit=null;return;}
  lit?.setTalkLight?.(light*(1-.68*dark(G.time?.dayT?.()??.4)));                 // by moonlight a little is enough: at full strength a face looked like chalk
 }
 G.on('camera',c=>{
  const dt=Math.min(.1,Math.max(0,c.dt||0)),q=G.dialogue?.speaker||null;
  const want=q&&q.g?.parent&&!G.dialogue.framing?q:null;
  if(S&&S.q!==want)end();
  if(want&&!S)begin(want);
  shine(dt);if(!!G.dialogue?.framing!==horse)document.body.classList.toggle('talk-horse',horse=!horse);
  if(!S)return false;
  const cam=G.camera,w=innerWidth,h=innerHeight;if(w<=0||h<=0)return false;
  let card=dlg.getBoundingClientRect();
  if(!S.beside&&w>=900&&h>500&&card.height>h*.4){S.beside=true;document.body.classList.add('talk-side');card=dlg.getBoundingClientRect();}   // a long card stands beside them, not over them
  const free=room(card,w,h),tan=Math.tan(cam.fov*Math.PI/360),down=((free.y0+free.y1)/h-1)*tan;
  face(head);if(!S.t)at.copy(head);else at.lerp(head,1-Math.exp(-dt*3));        // they move their head while they speak; the picture follows calmly
  const reach=Math.min(q.def.rider?7:4.6,Math.max(1.35,distanceFor(free,w,h,cam.fov,S.tall*S.size,S.wide*S.size)));
  /* The middle of what we want to see goes to the middle of the free room; the eye sinks with it, so the picture stays nearly level. */
  const mid=(q.def.rider?.38:.26)*S.size-S.tall*S.size/2;S.low=mid+down*reach*.62;
  if(!S.t||S.wait&&personOf(q)){
   S.wait=!personOf(q)&&!q.def.rider;const p=G.horse.player.pos,solid=things(reach),sits=q.sit>.5;      // somebody who sits does not turn round: the camera walks round to them
   const best=chooseAngle({who:at,toward:sits?q.g.rotation.y:Math.atan2(p.x-at.x,p.z-at.z),want:sits?.45:0,most:sits?1.05:9,reach,bodies:bodies(at,q.g,q.def.rider),sun:W.sunDir||null,seen:a=>open(a,reach,solid),
    clear:a=>{place(a,reach,eye);return W.followCamera?W.followCamera.resolve(at,eye,safe):1;}});
   S.angle=best.angle;S.reach=reach;S.best=best;
  }
  S.t+=dt;S.reach+=(reach-S.reach)*(1-Math.exp(-dt*6));
  const come=1-.06*(1-Math.exp(-S.t/6));                                        // and it leans in a little while you listen
  place(S.angle+Math.sin(S.t*.23)*.012,S.reach*come,eye);eye.y+=Math.sin(S.t*.31)*.006;
  if(W.followCamera)W.followCamera.resolve(at,eye,safe);else safe.copy(eye);
  cam.position.copy(safe);
  aim.set(at.x,at.y+mid,at.z);cam.lookAt(aim);
  cam.rotateY(Math.atan(((free.x0+free.x1)/w-1)*tan*cam.aspect));cam.rotateX(Math.atan(down));
  /* They look at you, and a little toward the viewer. */
  const p=G.horse.player.pos,look=q.sit>.5?S.angle-S.best.off*.25:Math.atan2(p.x-at.x,p.z-at.z)+gazeOf(S.best.off);S.gaze.x=at.x+Math.sin(look)*3;S.gaze.z=at.z+Math.cos(look)*3;
  return true;
 });
 /* The picture of a wild horse that has just chosen you (dialogue-focus.js): from the side where nobody stands in front of it. */
 G.dialogue.pickAngle=({at:a,heading,reach,group})=>chooseAngle({who:a,toward:heading,reach,want:1.12,bodies:bodies(a,group,false),sun:W.sunDir||null,
  clear:k=>{eye.set(a.x+Math.sin(k)*reach,a.y+reach*.12,a.z+Math.cos(k)*reach);return W.followCamera?W.followCamera.resolve(a,eye,safe):1;}}).angle;
 G.talkView={get on(){return !!S;},get gaze(){return S?.t?S.gaze:null;},get state(){return S&&{id:S.q.def.id,angle:S.angle,off:S.best?.off,free:S.best?.free,cost:S.best?.cost,reach:S.reach};}};
}
