/* The little one in the air: 200 different ways, up hill and down, with sharp and soft bends. Run: node tools/test-tale-foal-flight.mjs */
import assert from 'node:assert/strict';
import {createFoalFlight,createFoalSteering,planFoalFlight,turnTo,FOAL_AIR} from '../assets/tale-foal-flight.mjs';
let seed=20261222;const rnd=()=>(seed=seed*48271%2147483647)/2147483647,D=180/Math.PI;
const hills=(x,z)=>1.6*Math.sin(x*.07)+1.1*Math.cos(z*.05+x*.02),flat=()=>0;
const worst={jump:0,bank:0,bankRate:0,pitch:0,pitchRate:0,speedStep:0,sink:0,miss:0,under:0,turnRate:0};let flown=0,landed=0,leaned=0,bends=0,beatUp=[],beatDown=[];
for(let n=0;n<200;n++){
 const ground=n%2?hills:flat,land=n%4!==3,fps=[60,30,120,24][n%4],speed=4+rnd()*6,size=[.55,.7,.85,1][n%4],path=[];
 let x=rnd()*40,z=rnd()*40,a=rnd()*6.28,y=ground(x,z);const start=a+(rnd()-.5)*1.2;path.push({x,y,z});
 const legs=2+Math.floor(rnd()*5);for(let k=0;k<legs;k++){a+=(rnd()-.5)*(n%5===0?2.6:1.5);const L=4+rnd()*16;x+=Math.sin(a)*L;z+=Math.cos(a)*L;path.push({x,y:ground(x,z)+(k===legs-1&&land?0:1+rnd()*7),z});}
 if(land)path.at(-1).end='land';
 const f=createFoalFlight({path,speed,heading:start,startSpeed:rnd()*3,ground,seed:n+1,size}),end=path.at(-1);let o=f.step(0),p={...o},t=0,touched=null;
 while(!f.done&&t<200){const dt=1/fps*(.8+.4*rnd());o=f.step(dt);t+=dt;
  const moved=Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z);worst.jump=Math.max(worst.jump,moved-Math.max(o.speed,p.speed,.3)*dt-.02);
  worst.bank=Math.max(worst.bank,Math.abs(o.bank)*D);worst.pitch=Math.max(worst.pitch,Math.abs(o.pitch)*D);
  worst.bankRate=Math.max(worst.bankRate,Math.abs(o.bank-p.bank)*D/dt);worst.pitchRate=Math.max(worst.pitchRate,Math.abs(o.pitch-p.pitch)*D/dt);
  worst.turnRate=Math.max(worst.turnRate,Math.abs(turnTo(p.heading,o.heading))*D/dt);
  if(!f.done)worst.speedStep=Math.max(worst.speedStep,Math.abs(o.speed-p.speed)/dt);
  if(ground&&land)worst.under=Math.max(worst.under,ground(o.x,o.z)-o.y>.6&&o.phase!=='air'?ground(o.x,o.z)-o.y:0);
  if(o.phase==='run'&&p.phase!=='run'){touched=Math.abs(p.climb-(ground(o.x,o.z)-ground(p.x,p.z))/dt);worst.sink=Math.max(worst.sink,touched);}
  if(Math.abs(o.turn)>.45&&o.speed>4&&o.y-ground(o.x,o.z)>1.5){bends++;if(Math.sign(o.bank)===-Math.sign(o.turn))leaned++;}
  if(o.climb>1.2&&o.phase==='air')beatUp.push(o.work);if(o.climb<-1.2&&o.phase==='air')beatDown.push(o.work);
  for(const k of ['x','y','z','heading','pitch','bank','speed','work','glide','flare','legs'])assert(Number.isFinite(o[k]),k+' on path '+n);p={...o};}
 assert(f.done,'path '+n+' comes to its end');flown++;worst.miss=Math.max(worst.miss,Math.hypot(o.x-end.x,o.z-end.z));
 if(land){landed++;assert(Math.abs(o.y-ground(end.x,end.z))<.01,'stands on the ground '+n);assert(touched!==null,'touches before the end '+n);}
}
assert.equal(flown,200);assert.equal(landed,150);
assert(worst.miss<.01,'always lands on the point: '+worst.miss);
assert(worst.jump<.1,'no jump: '+worst.jump);
assert(worst.bank<=FOAL_AIR.bankMax*D+3,'bank '+worst.bank);assert(worst.bankRate<150,'soft bank '+worst.bankRate);
assert(worst.pitchRate<120,'soft pitch '+worst.pitchRate);assert(worst.speedStep<12,'soft speed '+worst.speedStep);
assert(worst.sink<1.1,'soft touch '+worst.sink);assert(worst.under===0,'not through the ground '+worst.under);
assert(leaned/bends>.93,'leans into the bend: '+leaned/bends);
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;assert(mean(beatUp)>.45&&mean(beatDown)<.18,'beats up, glides down '+mean(beatUp)+' '+mean(beatDown));
// times on the points are kept, roughly: she may be late in a bend, never early
{const f=planFoalFlight({path:[{x:0,y:3,z:0,t:0},{x:0,y:4,z:30,t:6},{x:0,y:4,z:60,t:12}],speed:9,heading:0,startSpeed:5});assert(f.timed===2&&Math.abs(f.seconds-12)<1.2,'times '+f.seconds);}
// a point without a height: the ground for a landing, a little above it on the way
{const f=planFoalFlight({path:[{x:0,y:2,z:0},{x:5,z:15},{x:0,z:30,end:'land'}],ground:hills});assert(Math.hypot(f.end.x,f.end.z-30)<.01&&Math.abs(f.end.y-hills(0,30))<.01,'lands on a point without a height');}
assert.equal(createFoalFlight({path:[{x:0,y:0,z:0}]}),null,'one point is no path');assert.equal(createFoalFlight({}),null);
// by hand: an hour of nonsense, never under the ground, never a jerk
{let low=1e9,p=null,jump=0;const s=createFoalSteering({x:0,y:4,z:0,ground:hills});for(let i=0;i<60*600;i++){const turn=Math.sin(i*.011)*1.6*(i%700<350?1:-1),lift=i%900<450?-3:Math.cos(i*.02);const o=s.step(1/60,{turn,lift});low=Math.min(low,o.y-hills(o.x,o.z));if(p)jump=Math.max(jump,Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)-Math.max(o.speed,p.speed)/60);p={...o};}assert(low>.8,'keeps off the ground '+low);assert(jump<.1,'jump '+jump);}
console.log('foal flight ok',JSON.stringify(Object.fromEntries(Object.entries(worst).map(([k,v])=>[k,+v.toFixed(3)]))),'leaned',(leaned/bends).toFixed(3),'work up',mean(beatUp).toFixed(2),'down',mean(beatDown).toFixed(2));
