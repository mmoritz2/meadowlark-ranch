/* Two moments of Steady Now for which the camera leaves the rider's shoulder: a slow look round the lost horse while its
   clues are read, and the meeting at the end. It only borrows the camera and gives it back as it was. */
import {room,distanceFor,chooseAngle,horseLines,manPoint} from '../talk-shot.mjs?v=valley-tales-1';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createLook({G}){
 const T=G.THREE,W=G.world,at=new T.Vector3(),eye=new T.Vector3(),safe=new T.Vector3(),aim=new T.Vector3(),before=new T.Vector3(),turned=new T.Quaternion();let L=null;
 /** a: the horse {pos,heading}; to: a person {x,z} it has come home to, or nothing; card: the element that covers a part of the screen;
     near: what matters hangs in the mane, and a mane falls to the left */
 function on(a,to,card,near=false){if(!L){before.copy(G.camera.position);turned.copy(G.camera.quaternion);}L={a,to:to||null,card,near,t:0,angle:0,reach:0,yaw:W.camOrbit?.yaw||0};beside(null);document.body.classList.add('rd-look');}
 function off(){if(!L)return;L=null;document.body.classList.remove('rd-look');G.camera.position.copy(before);G.camera.quaternion.copy(turned);G.followCam?.reset?.();}
 const size=()=>L.a.parts?.group?.scale?.x||1;
 function others(){
  const p=G.horse.player,list=[...horseLines(p.pos.x,p.pos.z,p.heading,1.05)];
  for(const e of W.npcList||[]){const q=e.g?.position;if(q&&e.g.visible!==false&&!(L.to&&Math.hypot(q.x-L.to.x,q.z-L.to.z)<.3)&&Math.hypot(q.x-at.x,q.z-at.z)<8)list.push(manPoint(q.x,q.z));}
  for(const k of W.colliders||[]){const d=Math.hypot(k.x-at.x,k.z-at.z);if(k.r<=1&&d<7&&d>k.r)list.push({a:k,b:k,r:Math.min(.6,k.r)*.8});}
  return list;
 }
 const middle=()=>{const p=L.a.pos,q=L.to;at.set(q?(p.x+q.x)/2:p.x,0,q?(p.z+q.z)/2:p.z);at.y=W.groundH(at.x,at.z)+1.18*(q?1:size());};
 /* On a telephone held upright the horse beside you would be outside the picture. The riding camera stays where it is; its
    lens becomes a little wider and slides to the side, so that both horses are to be seen. */
 let pal=null,b=0,m=0;
 function lens(z,f){const c=G.camera;if(Math.abs(c.zoom-z)<1e-4&&Math.abs(c.filmOffset-f)<1e-3)return;c.zoom=z;c.filmOffset=f;c.updateProjectionMatrix();}
 /** once a frame, after the riding camera */
 function beside(e,dt=0){
  pal=e||null;const P=G.horse.player,c=G.camera;if(L||!pal&&b<.02){if(b)lens(1,0);b=m=0;return;}
  let x=0,near=false;if(pal){const dx=pal.pos.x-P.pos.x,dz=pal.pos.z-P.pos.z,r=c.matrixWorld.elements;x=dx*r[0]+dz*r[2];near=innerHeight>innerWidth*1.1&&!P.onFoot&&!document.body.classList.contains('fpv')&&Math.hypot(dx,dz)<8;}
  dt=Math.min(.1,dt);b+=((near?1:0)-b)*(1-Math.exp(-dt*(near?1.8:2.6)));m+=((near?Math.max(-1.35,Math.min(1.35,x*.5)):0)-m)*(1-Math.exp(-dt*2.4));if(b<.02&&!near){lens(1,0);b=m=0;return;}
  lens(1-.27*b,m/Math.max(4,c.position.distanceTo(P.pos))*c.getFilmWidth());
 }
 function camera(c){
  if(!L)return false;const cam=G.camera,w=innerWidth,h=innerHeight,dt=Math.min(.1,Math.max(0,c?.dt||0));if(!(w>0&&h>0))return false;
  const el=L.card?.(),r=el?.getBoundingClientRect(),free=room(r&&r.width>0?r:{left:0,right:w,top:h,bottom:h},w,h),tan=Math.tan(cam.fov*Math.PI/360),tall=h>w*1.1;if(tall){free.y0=Math.min(104,free.y1*.4);free.h=free.y1-free.y0;}
  const down=((free.y0+free.y1)/h-1)*tan,s=L.to?1:size();
  middle();const reach=Math.min(12,Math.max(3.6,distanceFor(free,w,h,cam.fov,(L.to?2.8:2.6)*s,(L.to?tall?4.4:5.4:tall?3.1:4.3)*s))),low=Math.max(.12+down*reach*.55,reach>5.4?Math.min(1.5,(reach-5.4)*.9):0);   // from farther away it looks over the high grass
  const place=(k,d)=>eye.set(at.x+Math.sin(k)*d,at.y+low,at.z+Math.cos(k)*d);
  if(!L.t){
   const p=G.horse.player.pos,clear=k=>{place(k,reach);return W.followCamera?W.followCamera.resolve(at,eye,safe):1;},bodies=others();let toward=L.a.heading,want=1.02;
   if(L.to){const along=Math.atan2(L.a.pos.x-L.to.x,L.a.pos.z-L.to.z),you=Math.atan2(p.x-at.x,p.z-at.z);toward=Math.abs(wrap(along+Math.PI/2-you))<Math.PI/2?along-Math.PI/2:along+Math.PI/2;want=0;}
   L.angle=(L.best=chooseAngle({who:at,toward,reach,want,bodies,clear,seen:k=>L.near&&wrap(k-L.a.heading)<0?0:1,sun:W.sunDir||null})).angle;L.reach=reach;}
  L.t+=dt;L.reach+=(reach-L.reach)*(1-Math.exp(-dt*5));
  /* it walks slowly to and fro round the horse; who turns the view with the mouse or a finger turns it further */
  const swing=L.to?Math.sin(L.t*.3)*.06:Math.sin(L.t*.32)*.34,mine=(W.camOrbit?.yaw||0)-L.yaw,come=1+.1*Math.exp(-L.t*1.8);
  place(L.angle+swing+mine,L.reach*come);if(W.followCamera)W.followCamera.resolve(at,eye,safe);else safe.copy(eye);
  const floor=W.groundH(safe.x,safe.z)+.5;if(safe.y<floor)safe.y=floor;cam.position.copy(safe);aim.copy(at);cam.lookAt(aim);cam.rotateY(Math.atan(((free.x0+free.x1)/w-1)*tan*cam.aspect));cam.rotateX(Math.atan(down));return true;
 }
 return {on,off,camera,beside,get active(){return !!L;},get state(){return L&&{t:L.t,angle:L.angle,reach:L.reach,free:L.best?.free,home:!!L.to};}};
}
