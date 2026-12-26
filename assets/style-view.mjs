/* The real horse beside the Style screen. While the screen is open the rider steps out of the picture,
   the camera stands at the side his mane falls on and frames him in the space the screen leaves free;
   choosing a mane brings it to his neck, choosing a tail takes it round behind him. A finger or the
   mouse turns the view. Nothing here changes the horse. */
import {overviewHorseGroups,createOverviewVisibility} from './features/care-visibility.js?v=overview-1';

const CSS=`
#stylePanel.se-fr{background:linear-gradient(90deg,#36271c00 38%,#36271c80 100%)!important;backdrop-filter:none!important;cursor:grab;touch-action:none}
#stylePanel.se-fr.turning{cursor:grabbing}
#stylePanel.se-fr>*{width:min(600px,50vw)!important;margin-inline:auto 18px!important;cursor:auto;touch-action:auto}
#stylePanel.se-fr>.mk-panel-body{touch-action:pan-y}
@media(max-width:760px) and (min-height:441px){
 #stylePanel.se-fr{background:linear-gradient(180deg,#36271c00 45%,#36271c80 100%)!important;padding-top:calc(var(--sef-top) + 62px + 33vh)!important}
 #stylePanel.se-fr>*{width:calc(100% - 16px)!important;margin-inline:auto!important}}
@media(max-height:440px){#stylePanel.se-fr>.mk-panel-head{display:none!important}#stylePanel.se-fr>.mk-panel-body{border-radius:14px 14px 0 0!important;padding-top:10px!important}}`;

/* what each view looks at, in metres of a horse of ordinary size: up, along (forward is positive), the width and height that
   must fit, and from where: out to his side, forward, up */
export const VIEWS=Object.freeze({
 whole:Object.freeze({y:.98,z:.17,w:3.0,h:2.25,from:[1,.34,.10]}),
 mane:Object.freeze({y:1.56,z:.74,w:1.45,h:1.15,from:[1,.34,.16],neck:true}),
 tail:Object.freeze({y:.88,z:-.90,w:1.15,h:1.60,from:[.62,-1,.14]}),
 bags:Object.freeze({y:1.28,z:-.36,w:1.75,h:1.25,from:[1,-.42,.30]}),
 legs:Object.freeze({y:.48,z:.02,w:2.1,h:1.15,from:[1,.42,.10]})});
export const viewOf=part=>part==='mane'||part==='mask'||part==='brow'||part==='neck'||part==='horn'?'mane':part==='tail'?'tail':part==='legs'?'legs':part==='bags'?'bags':'whole';

export function createStyleView({G,THREE,panel}){
 let ready=false;
 const others=createOverviewVisibility(),S={on:false,view:'whole',snap:true,turn:0,rider:null,fov:null,heading:null,side:0},eye=new THREE.Vector3(),at=new THREE.Vector3(),goal=new THREE.Vector3(),look=new THREE.Vector3(),bone=new THREE.Vector3(),gap={l:.1,r:.5,t:.1,b:1};
 const shown=()=>{const p=panel();return !!p&&p.classList.contains('se-fr')&&p.style.display!=='none'&&p.style.display!=='';};
 function measure(){const W=innerWidth||1,H=innerHeight||1,p=panel(),body=p.querySelector(':scope>.mk-panel-body'),head=p.querySelector(':scope>.mk-panel-head,:scope>.ph'),tabs=p.querySelector('.se-tabcol'),top=document.getElementById('seFrameTop');if(!body)return;
  const b=(head?.offsetHeight?head:body).getBoundingClientRect(),t=tabs?.getBoundingClientRect(),bar=top?.getBoundingClientRect().bottom||0;
  if(b.left<W*.3){gap.l=0;gap.r=1;gap.t=(t?.bottom||bar)/H;gap.b=Math.min(1,b.top/H);}else{gap.l=t&&t.right<W*.4?t.right/W:0;gap.r=body.getBoundingClientRect().left/W;gap.t=Math.max(bar,t&&t.right>=W*.4?t.bottom:0)/H;gap.b=1;}}
 function begin(){const p=G.horse.player;S.on=true;document.body.classList.add('se-ov-open');   // as in the Horse Overview: every other camera steps aside
  S.snap=true;S.turn=0;S.view='whole';S.side=0;S.heading=p?.heading??null;S.fov=G.camera?.fov??null;S.rider=p?.rider?.g?p.rider.g.visible:null;S.measured=0;}
 function end(){S.on=false;document.body.classList.remove('se-ov-open');others.restore();const p=G.horse.player;if(p?.rider?.g&&S.rider!=null)p.rider.g.visible=S.rider;if(G.camera&&S.fov){G.camera.fov=S.fov;G.camera.updateProjectionMatrix();}}
 G.on('tick',()=>{const open=shown();if(open!==S.on)open?begin():end();if(!S.on)return;const p=G.horse.player;if(!p)return;p.speed=0;if(S.heading!=null)p.heading=S.heading;if(p.rider?.g)p.rider.g.visible=false;});
 G.on('camera',c=>{
  if(!S.on||!shown())return false;const p=G.horse.player,cam=G.camera;if(!p||!cam)return false;
  if(S.measured--<=0){measure();S.measured=20;}
  let x=p.pos.x,z=p.pos.z,h=p.heading,y=p.y||0,k=p.mesh?.scale?.x||1;const foot=G.onFoot?.on&&G.onFoot.horse?.();if(foot){x=foot.x;z=foot.z;h=foot.heading;y=0;k=foot.sc||k;}
  const ground=G.world.groundH(x,z)+y,V=VIEWS[S.view],rig=G.horse.RIG?.(),fx=Math.sin(h),fz=Math.cos(h),dt=c.dt||.016;
  others.update(overviewHorseGroups(G),{x,z,protectedGroups:[p.mesh,foot?.group]});
  const vf=32*Math.PI/180,tv=Math.tan(vf/2),th=tv*(cam.aspect||1.5),w=Math.max(.2,gap.r-gap.l),hh=Math.max(.2,gap.b-gap.t),d=k*Math.max(V.w/(2*.90*w*th),V.h/(2*.90*hh*tv));
  let up=V.y*k,along=V.z*k;const b=V.neck&&!foot&&rig?.boneMap?.['DEF-neck_03'];
  if(b){bone.setFromMatrixPosition(b.matrixWorld);up=bone.y-ground+.06*k;along=(bone.x-x)*fx+(bone.z-z)*fz+.04*k;}
  goal.set(x+fx*along,ground+up,z+fz*along);
  if(S.snap)look.copy(goal);else look.lerp(goal,1-Math.exp(-(b?2.2:5)*dt));
  const right=rig?.proudHair?.worn?.shape?.mane?.side===1,want=S.side||(right&&S.view==='mane'?-1:1),place=(s,out)=>{const a=S.turn*s,ox=V.from[0]*s,oz=V.from[1],cx=ox*Math.cos(a)+oz*Math.sin(a),cz=oz*Math.cos(a)-ox*Math.sin(a),n=Math.hypot(cx,cz);
   // his left is (cos h, -sin h)
   out.set(look.x+(cx*fz+cz*fx)/n*d,look.y+V.from[2]*d,look.z+(-cx*fx+cz*fz)/n*d);out.y=Math.max(out.y,G.world.groundH(out.x,out.z)+.25);try{G.world.followCamera.resolve(look,out,out);}catch{}return out.distanceTo(look);};
  if(place(want,at)<d*.72&&!S.side&&S.view==='whole'){if(place(-want,at)>=d*.9)S.side=-want;else place(want,at);}
  if(S.snap){eye.copy(at);S.snap=false;}else eye.lerp(at,1-Math.exp(-5*dt));
  cam.position.copy(eye);cam.lookAt(look);cam.rotateY(Math.atan(((gap.l+gap.r)/2-.5)*2*th));cam.rotateX(Math.atan(((gap.t+gap.b)/2-.5)*2*tv));
  if(Math.abs(cam.fov-32)>.05){cam.fov=32;cam.updateProjectionMatrix();}return true;});
 let from=null;
 const down=e=>{if(e.target!==panel()||!S.on)return;from={x:e.clientX,turn:S.turn};panel().classList.add('turning');try{e.target.setPointerCapture(e.pointerId);}catch{}};
 const move=e=>{if(from)S.turn=from.turn-(e.clientX-from.x)/Math.max(240,innerWidth*.35)*Math.PI*(S.side<0?-1:1);};
 const up=()=>{from=null;panel()?.classList.remove('turning');};
 /* once, when the screen is drawn for the first time: its look and the finger that turns the horse */
 function prepare(){if(ready)return;ready=true;const st=document.createElement('style');st.id='styleViewCss';st.textContent=CSS;document.head.appendChild(st);
  addEventListener('pointerdown',down);addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('resize',()=>{S.measured=0;});}
 return{prepare,show(part){const v=viewOf(part);if(v!==S.view){S.view=v;S.turn=0;}S.measured=0;},state:()=>({on:S.on,view:S.view,turn:S.turn,gap:{...gap}})};
}
