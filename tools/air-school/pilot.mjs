/* A simple test rider for the flying school: holds left or right, holds the wing button, lets go, notices things a
 * fifth of a second late. It flies the school's own air model over any land, with keys or with a thumb stick, on a
 * gentle or a fast horse, at any picture rate. Used by the tests; never shipped to a player. */
import {createAir,stepAir,airSpeed,createTurn,liftAt,settleAt,turnGain,createRun,score,AIR} from '../../assets/air-school-rules.mjs';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* What the rider does now, from what it saw a moment ago. */
export function decide(s,{keys=true}={}){
 const {x,z,y,heading,ground,aim,kind,speed,vy}=s,dx=aim.x-x,dz=aim.z-z,d=Math.hypot(dx,dz),off=wrap(Math.atan2(dx,dz)-heading);
 const q={turn:0,beat:false,dive:false,back:false,down:false,kind};
 const dead=aim.land?.10:.07;
 q.turn=keys?(Math.abs(off)<dead?0:Math.sign(off)):clamp(off*2.4,-1,1);
 // A target close beside her and far round: slow down for it.
 if(Math.abs(off)>1.3&&d<14)q.back=true;
 const want=(aim.y-y)/Math.max(.5,d/Math.max(5,speed));
 if(aim.land){
  // The rider keeps to a gentle slope down to the middle: too low, one more beat; too high, the Down button; much too
  // high and already there, round once more.
  const h=y-ground,H=y-aim.y,slope=H/Math.max(1,d-1.5);
  if(H<d*.13+(d>12?1:0)&&d>7)q.beat=true;
  else if(slope>.24)q.down=true;
  if(d<16&&H<7)q.back=true;
  if(d>5&&slope>.75&&H>5&&Math.abs(off)<.9)q.turn=keys?1:.8;
  if(d<aim.r*.8&&h<4&&Math.abs(off)>.9){q.turn=0;q.down=true;q.beat=false;}
  return q;
 }
 if(want>.15+(vy>1?-.5:0))q.beat=true;else if(want<-2.05)q.dive=true;
 return q;
}
/* flight: {start:{x,z,heading}, rings, lifts, land, kind, help}. land: {ground(x,z)}. Gives back the whole story. */
export function fly(flight,{ground,dt=1/60,keys=true,pace=1,agility=1,late=.2,limit=240,trace=false,onStep=null}={}){
 const {start,rings=[],lifts=[],land=null,kind='fly',help=0,ceil}=flight,run=createRun({rings,land}),turn=createTurn();
 const p={x:start.x,z:start.z,heading:start.heading},a=createAir(ground(p.x,p.z),ground(p.x,p.z));let speed=6,t=0,q={kind},seen=[],line=[],lowest=99,rate=0;
 while(t<limit){
  const next=run.next(),aim=next?{x:next.x,y:next.y-1.2,z:next.z}:{x:land.x,z:land.z,y:ground(land.x,land.z),land:true,r:land.r},g=ground(p.x,p.z,a.y);
  seen.push({t,q:decide({x:p.x,z:p.z,y:a.y,heading:p.heading,ground:g,aim,kind,speed,vy:a.vy},{keys})});
  while(seen.length>1&&seen[1].t<=t-late)seen.shift();q=seen[0].q;
  if(a.time<.8)q={...q,beat:true,dive:false,down:false};
  speed+=(airSpeed({...q,height:a.y-g,pace})-speed)*(1-Math.exp(-dt*2));
  // The game turns the horse the same way: a base rate that grows with speed, times agility, times the school's own hand.
  const base=1.7+Math.min(1.5,speed*.1),want=q.turn*base*(AIR.TURN/2.6)*agility*turnGain(q)*turn.update(q.turn,dt);rate=keys?want:rate+(want-rate)*(1-Math.exp(-11*dt));
  const from={x:p.x,y:a.y+1.2,z:p.z},steps=Math.max(1,Math.ceil(speed*dt/.3));
  for(let i=0;i<steps;i++){p.heading+=rate*dt/steps;p.x+=Math.sin(p.heading)*speed*dt/steps;p.z+=Math.cos(p.heading)*speed*dt/steps;}
  const g1=ground(p.x,p.z,a.y),ax=p.x+Math.sin(p.heading)*speed*.9,az=p.z+Math.cos(p.heading)*speed*.9;
  const guide=next&&help?clamp((next.y-1.2-a.y)*.35,-1,1)*help*(Math.hypot(next.x-p.x,next.z-p.z)<16?1:0):0;
  stepAir(a,{...q,kind},{ground:g1,ahead:ground(ax,az,a.y),ceil,lift:liftAt(lifts,p.x,p.z,a.y),guide,settle:settleAt(land,p.x,p.z,!next)},dt);t+=dt;
  run.move(from,{x:p.x,y:a.y+1.2,z:p.z},dt);if(a.time>2)lowest=Math.min(lowest,a.y-g1);
  if(trace)line.push([+t.toFixed(2),+p.x.toFixed(1),+a.y.toFixed(1),+p.z.toFixed(1)]);
  onStep?.({t,x:p.x,y:a.y,z:p.z,ground:g1,q,air:a,run});
  if(a.time>1.3&&a.y-g1<.35&&a.vy<=0){
   const l=land?score({sink:-a.vy,off:Math.hypot(p.x-land.x,p.z-land.z),r:land.r,speed,straight:Math.abs(q.turn)<.5}):score({sink:-a.vy});
   return{done:true,t,hits:run.hits,of:rings.length,landing:l,off:land?Math.hypot(p.x-land.x,p.z-land.z):0,beats:a.beats,lowest,line,missed:run.rings.filter(r=>!r.hit).map(r=>r.i)};
  }
 }
 return{done:false,t,hits:run.hits,of:rings.length,landing:null,beats:a.beats,lowest,line,missed:run.rings.filter(r=>!r.hit).map(r=>r.i)};
}
