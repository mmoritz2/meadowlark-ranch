/* Where the camera stands while somebody talks to you: beside your line of sight to them, close enough to see
   them blink, never through a horse, and with their face in the part of the screen the words leave free.
   Only numbers here, so node can test it. */
const TURN=Math.PI*2;
export const wrap=a=>{a%=TURN;return a>Math.PI?a-TURN:a<-Math.PI?a+TURN:a;};
/* The free part of the screen: above the card, or beside it when the card stands at the side (a phone held sideways). */
export function room(card,w,h){
 const side=(card.left+card.right)/2>w*.6;
 const r=side?{x0:12,x1:Math.min(w-12,card.left-12),y0:10,y1:h-6}:{x0:12,x1:w-12,y0:12,y1:Math.min(h-12,card.top-6)};
 r.w=r.x1-r.x0;r.h=r.y1-r.y0;r.side=side;return r;
}
/* How far away a piece of the world of this height and width (metres) just fills that room. */
export function distanceFor(r,w,h,fov,tall,wide){
 const span=2*Math.tan(fov*Math.PI/360)/h;                                     // metres per pixel at one metre
 return Math.max(tall/(Math.max(40,r.h)*span),wide/(Math.max(40,r.w)*span));
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* The gap between two straight pieces on the ground. */
export function gap(a,b,c,d){
 const point=(p,q,r)=>{const x=r.x-q.x,z=r.z-q.z,l=x*x+z*z,t=l?clamp(((p.x-q.x)*x+(p.z-q.z)*z)/l,0,1):0;return Math.hypot(p.x-q.x-x*t,p.z-q.z-z*t);};
 const turn=(p,q,r)=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x);
 if(turn(a,b,c)*turn(a,b,d)<0&&turn(c,d,a)*turn(c,d,b)<0)return 0;
 return Math.min(point(a,c,d),point(b,c,d),point(c,a,b),point(d,a,b));
}
/* A horse is two lines: a broad one from tail to chest, a narrow one from chest to nose. A person is a point. */
export function horseLines(x,z,heading,size=1){
 const s=Math.sin(heading)*size,c=Math.cos(heading)*size,at=d=>({x:x+s*d,z:z+c*d});
 return [{a:at(-1.35),b:at(.55),r:.55*size},{a:at(.55),b:at(1.7),r:.2*size}];
}
/* How far a horse (or a rider on foot) has to step aside so that it does not stand on the one who speaks: {x,z}, or null. */
export function stepBack(who,lines,room=.42){
 let out=null;
 for(let round=0;round<3;round++)for(const b of lines){
  const ax=b.a.x+(out?.x||0),az=b.a.z+(out?.z||0),x=b.b.x-b.a.x,z=b.b.z-b.a.z,l=x*x+z*z,t=l?clamp(((who.x-ax)*x+(who.z-az)*z)/l,0,1):0;
  let ox=ax+x*t-who.x,oz=az+z*t-who.z,d=Math.hypot(ox,oz);const need=b.r+room;if(d>=need-1e-6)continue;
  if(d<.03){const s=Math.sqrt(l)||1;ox=-z/s||1;oz=x/s;d=0;}else{ox/=d;oz/=d;}
  out={x:(out?.x||0)+ox*(need-d),z:(out?.z||0)+oz*(need-d)};
 }
 return out;
}
export const manPoint=(x,z)=>({a:{x,z},b:{x,z},r:.36});
export const ANGLES=[.46,-.46,.72,-.72,1.02,-1.02,1.35,-1.35,1.75,-1.75,.12,2.2,-2.2,2.7,-2.7];
/* They look at you and a little toward the viewer; when the view has to come from far round, they turn to it. */
export const gazeOf=off=>Math.abs(off)<1.1?off*.42:off-Math.sign(off)*.62;
/* who {x,z}: the face. toward: the way they look. reach: the camera's distance. clear(angle) -> 0..1: how much of the way is
   free of walls. seen(angle) -> 0..1: nothing small stands in the picture. bodies: horses and people around. sun {x,z}: the lit side wins when both are free.
   want: how far beside their line of sight it would stand best (a horse is loveliest three quarters from the front). */
export function chooseAngle({who,toward,reach,bodies=[],clear=()=>1,seen=()=>1,sun=null,want=0,most=9}){
 let best=null;
 for(const off of ANGLES){
  if(Math.abs(off)>most)continue;
  const a=toward+off,free=clamp(clear(a),0,1),cam={x:who.x+Math.sin(a)*reach*free,z:who.z+Math.cos(a)*reach*free};
  let cost=Math.abs(Math.abs(off)-want)*.55+(1-free)*3.2+(free*reach<.9?4:0)+(1-clamp(seen(a),0,1))*2.6;
  for(const b of bodies){
   /* Somebody's horse stands right on them: every way begins inside it, so take the one that leads out of it. */
   if(b.a!==b.b&&gap(who,who,b.a,b.b)<b.r+.1){const x=b.b.x-b.a.x,z=b.b.z-b.a.z,l=x*x+z*z,t=l?clamp(((who.x-b.a.x)*x+(who.z-b.a.z)*z)/l,0,1):0,ox=who.x-b.a.x-x*t,oz=who.z-b.a.z-z*t,o=Math.hypot(ox,oz);
    cost+=o>.04?1.3*(1-(Math.sin(a)*ox+Math.cos(a)*oz)/o):1.3;continue;}
   const d=gap(who,cam,b.a,b.b)-b.r;if(d<.12)cost+=2.2+Math.min(1,.12-d);else if(d<.35)cost+=(.35-d)*1.5;}
  if(sun)cost-=.14*(Math.sin(a)*sun.x+Math.cos(a)*sun.z);
  if(!best||cost<best.cost-1e-9)best={angle:a,off,cost,free};
 }
 return best;
}
