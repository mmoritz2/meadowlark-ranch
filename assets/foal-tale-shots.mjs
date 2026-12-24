/* Ways of looking, shared by the scenes. A view is written as metres ahead, to the right and up from somebody, and it
 * moves with them. The camera stays calm: it drifts by a hand's width and never shakes. */
const V=(o,x,y,z)=>o.set(x,y,z);
export const right=h=>({x:-Math.cos(h),z:Math.sin(h)});
export const from=(p,h,ahead,side,up=0)=>({x:p.x+Math.sin(h)*ahead-Math.cos(h)*side,y:(p.y||0)+up,z:p.z+Math.cos(h)*ahead+Math.sin(h)*side});
export function headOf(C,who){const f=who?.anchors?.forehead;if(who?.ready&&f){const v=who.headAt||(who.headAt=C.V());f.getWorldPosition(v);return v;}const p=who.pos;return {x:p.x+Math.sin(who.heading)*.4,y:p.y+(who.step===1?.95:who.step===2?1.1:who.step===3?1.4:1.8),z:p.z+Math.cos(who.heading)*.4};}
/** eye and at: functions that give a point, or points. */
export function view(eye,at,fov=42,drift=.03){const g=f=>typeof f==='function'?f():f;return (t,o)=>{const e=g(eye),a=g(at);V(o.eye,e.x+Math.sin(t*.31)*drift,e.y+Math.sin(t*.47+1)*drift*.6,e.z+Math.cos(t*.27)*drift);V(o.at,a.x,a.y,a.z);o.fov=typeof fov==='function'?fov():fov;return o;};}
/* How far away the eye has to be, so that something this wide is in the picture whole. */
const wide=(C,w,fov,fill)=>w/2/(fill*Math.tan(fov*Math.PI/360)*Math.min(2,Math.max(.6,C.G.camera?.aspect||1.7)));
/** From the side, with both of them in the picture. back: how far away; up: how high. When they stand far from each
 * other the eye steps back, so that neither is left out. side 0: whichever side the eye is on already. */
export const pair=(C,a,b,{back:near=3.2,up=.9,side=1,look=.6,fov=40,lead=0}={})=>view(()=>{const p=a(),q=b(),dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;if(!side){const e=C.cam.eye;side=(e.x-(p.x+q.x)/2)*-dz+(e.z-(p.z+q.z)/2)*dx<0?-1:1;}const back=Math.min(11,Math.max(near,wide(C,l+.7,fov,.92))),mx=(p.x+q.x)/2+dx/l*lead,mz=(p.z+q.z)/2+dz/l*lead;return {x:mx-dz/l*back*side,y:Math.max(C.ground(mx,mz),Math.min(p.y??1e9,q.y??1e9)===1e9?C.ground(mx,mz):Math.min(p.y??1e9,q.y??1e9))+up,z:mz+dx/l*back*side};},()=>{const p=a(),q=b();return {x:(p.x+q.x)/2,y:((p.y??C.ground(p.x,p.z))+(q.y??C.ground(q.x,q.z)))/2+look,z:(p.z+q.z)/2};},fov);
export const meAt=C=>()=>({x:C.me.x,y:C.me.y,z:C.me.z}),herAt=C=>()=>({x:C.foal.pos.x,y:C.foal.pos.y,z:C.foal.pos.z});
/** Over the player's shoulder, at somebody's face. */
export const shoulder=(C,who,{back=.85,side=.42,up=1.45,fov=38,at=null}={})=>view(()=>{const t=who.pos,h=Math.atan2(t.x-C.me.x,t.z-C.me.z),p=from({x:C.me.x,y:C.me.y,z:C.me.z},h,-back,side,up);return p;},()=>at?at():headOf(C,who),fov);
/** Through the player's own eyes, so that nobody stands in the way. */
export const eyes=(C,look,{ahead=.16,side=0,up=0,fov=46}={})=>view(()=>{const e=C.head(),h=C.me.heading;return {x:e.x+Math.sin(h)*ahead-Math.cos(h)*side,y:e.y+up,z:e.z+Math.cos(h)*ahead+Math.sin(h)*side};},look,fov,.012);
export const face=(C,who,{away=1.5,side=.5,up=.1,fov=32}={})=>view(()=>{const p=headOf(C,who),h=who.heading;return {x:p.x+Math.sin(h)*away-Math.cos(h)*side,y:Math.max(p.y+up,C.floor(p.x,p.z)+.25),z:p.z+Math.cos(h)*away+Math.sin(h)*side};},()=>headOf(C,who),fov,.02);
/** Running with both of them: the eye goes along at one corner (ahead and side say which, seen from the player), looks at
 * the middle between the two, and steps back when they part. lean: more toward the player (0) or toward her (1).
 * start: the corner it comes from; then it walks round the two of them in `sec` seconds, not through them. */
export const duo=(C,{ahead=-.86,side=-.5,dist=5,up=1.2,look=.9,fov=46,lean=.5,start=null,sec=2.2}={})=>{const to=Math.atan2(side,ahead),old=start?Math.atan2(start[1],start[0]):to;let h=C.me.heading,t=C.t,d=dist,r=start?0:1;const mid=()=>{const f=C.foal.pos,u=C.me;return {x:C.mix(u.x,f.x,lean),y:C.mix(u.y,Math.min(f.y,u.y+1.2),lean),z:C.mix(u.z,f.z,lean)};},step=()=>{const n=C.t,dt=Math.min(.1,Math.max(0,n-t)),k=1-Math.exp(-dt*3);t=n;h+=C.wrap(C.me.heading-h)*k;const gap=Math.hypot(C.foal.pos.x-C.me.x,C.foal.pos.z-C.me.z);d+=(Math.min(11,Math.max(dist,wide(C,gap+1.8+Math.abs(lean-.5)*gap*2,fov,.86)))-d)*k;r=Math.min(1,r+dt/sec);const a=C.mix(old,to,C.smooth(r));return from(mid(),h,Math.cos(a)*d,Math.sin(a)*d,0);};
 return view(()=>{const p=step();return {x:p.x,y:Math.max(p.y,C.ground(p.x,p.z)-.4)+up,z:p.z};},()=>{const m=mid();return {x:m.x,y:m.y+look,z:m.z};},fov,.015);};
/** Walking behind and beside somebody, low. */
export const run=(C,who,{back=2.6,side=1.5,up=.9,look=.8,fov=52,ahead=1.2}={})=>view(()=>from(who(),who().h,-back,side,up),()=>from(who(),who().h,ahead,0,look),fov,.015);
/** Behind her while she walks herself: like the game's own camera, but it swings softly and knows the trees. */
export const behind=(C,{back=3.3,side=1,up=1.75,fov=52}={})=>{let h=C.me.heading,t=C.t;const turn=()=>{const n=C.t,dt=Math.min(.1,Math.max(0,n-t));t=n;h+=C.wrap(C.me.heading-h)*(1-Math.exp(-dt*3));return h;};const at=()=>({x:C.me.x,y:C.me.y,z:C.me.z});return view(()=>from(at(),turn(),-back,side,up),()=>from(at(),h,3,-.2,.9),fov);};
