/* One flight or one lesson, from the first wing beat to the ground. It holds its own running state: the game's events
 * know nothing about it. The horse, the reins and the camera stay the game's; this only says how high she is, how fast
 * she goes and how tight she turns, a moment before the game moves her.
 *
 * Nothing here can be lost: no clock runs out, a ring that was missed waits, and every landing is a good end. */
import {AIR,createAir,stepAir,airSpeed,createTurn,turnGain,settleAt,leashTurn,liftAt,createRun,score} from '../air-school-rules.mjs?v=sky-flights-1';
import {createAirArt} from '../air-school-art.mjs?v=sky-flights-1';
import {FOAM} from './sky-courses.mjs?v=1';
import {readOwnedHollowpeakWater} from '../hollowpeak-water-behavior.mjs?v=hollowpeak-owned-water-1';
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const TUNE=[523.3,587.3,659.3,784,880,1046.5,1174.7,1318.5];
/* Keeping a place in the herd: how close is "in place", how many beats make the flight, how long one beat of it is. */
export const HERD=Object.freeze({need:10,beat:3.6,r:{easy:8,middle:6.8,hard:5.8},speed:8.3});

export function createFlights(G,{hud,calmMotion=()=>false,taught=()=>{}}={}){
 const P=G.horse.player,W=G.world,$=G.$,solid=()=>W.solidWorld;
 let f=null,loose=[],looseArt=null,looseSpot=false,calmWas=null;
 const press={beat:false,down:false,dive:false};                                         // the big buttons
 /* Where a flying horse has something under her: the ground, or the water that lies on it. */
 function waterAt(x,z){const g=W.groundH(x,z);let y=null;const lake=W.loonLake?.waterAt(x,z);if(lake&&lake.depth>.05)y=lake.surface??g+lake.depth;
  if(Math.abs(z-W.riverZ(x))<10){const l=W.riverLevel(x);if(l>g&&!(W.groundH(x,z)>W.terrainH(x,z)+.3))y=Math.max(y??-1e9,l);}
  const own=readOwnedHollowpeakWater(W,x,z);if(own)y=Math.max(y??-1e9,own.surface);return y!=null&&y>g?y:null;}
 /* Above the clouds the turf of an island carries her when she is over it; everywhere else, also under an island, there is only the white sea. */
 const above=()=>G.skyIsles?.on?G.skyIsles.sky:null,turf=(S,x,z,y)=>{const p=S.local(x,z),q=S.feel.at(p.x,p.z);if(!q)return null;const t=S.feel.top(q,p.x,p.z);return y<t-1.4?null:t;};
 const surface=(x,z,y=f?.air?.y??1e9)=>{const S=above();return S?turf(S,x,z,y)??0:waterAt(x,z)??W.groundH(x,z);},/* What P.y is measured from. Above the clouds that is the island one is over NOW: the islands themselves carry the height across a rim, after the move. */
 baseAt=(x,z)=>{const S=above();if(!S)return W.groundH(x,z);const p=S.local(x,z),q=S.state.isle;return q&&S.feel.at(p.x,p.z)===q?S.feel.top(q,p.x,p.z):S.state.base||0;};
 const floorAt=(x,z)=>{const S=above();if(S){const t=turf(S,x,z,f.air.y);return t==null?{y:FOAM,wet:true}:{y:t,wet:false};}const w=waterAt(x,z);return w==null?{y:W.groundH(x,z),wet:false}:{y:w+.35,wet:true};};
 const paused=()=>!!(G.input?.blocked()||G.photoPause||G.cam?.isFree?.());
 const beep=(...a)=>{try{G.beep(...a);}catch(e){}};
 const chime=i=>{const n=TUNE[Math.min(TUNE.length-1,i)];beep(n,n,.5,'sine',.07);beep(n*1.5,n*1.5,.6,'sine',.035,.07);beep(n*2,n*2,.9,'sine',.018,.13);};
 const call=(name,...a)=>{const fn=f?.spec[name];if(typeof fn==='function')try{fn(...a);}catch(e){console.error('air school',name,e);}};
 const me=()=>({x:P.pos.x,y:W.groundH(P.pos.x,P.pos.z)+(P.y||0)+1.2,z:P.pos.z});

 function begin(spec){
  if(f)stop('new');
  const list=(spec.lifts||[]).map(l=>({x:l.x,z:l.z,r:l.r??6,h:l.h??40,power:l.power??5,y:l.y??surface(l.x,l.z)}));
  const calm=!!calmMotion(),art=createAirArt(G,{calm,ground:W.groundH,surface,gold:!!above()});
  const rings=(spec.rings||[]).map(r=>({x:r.x,z:r.z,r:r.r??4,yaw:r.yaw??0,y:r.y??surface(r.x,r.z)+(r.h??8)}));
  f={spec,kind:spec.kind,mode:spec.mode||'fly',id:spec.id,grade:spec.grade||'easy',phase:'ready',t:0,art,calm,lifts:list,land:spec.land||null,leash:spec.leash||null,help:spec.help??0,run:createRun({rings,land:spec.land||null}),
   air:null,turn:createTurn(),aim:{beat:false,dive:false,back:false,down:false},downOn:false,rideDt:0,last:null,horse:G.horse.ridden()?.id,lift:0,inLift:-1,high:0,touch:null,trot:0,herd:null,sinkNow:0,warned:{},stats:spec.stats,seenDown:0};
  art.setRings(spec.herd?[{x:0,y:-900,z:0,yaw:0,r:HERD.r[f.grade]*.62}]:rings);art.setLifts(list);art.setLand(f.land);
  if(spec.herd)f.herd={flock:spec.herd,n:0,hold:0,in:false,far:0,pace:1};
  G.riding?.releaseAll?.();press.beat=press.down=press.dive=false;hud?.begin(f);
  if(P.flying)rise();
  return f;
 }
 /* The first moment in the air, whether she was asked by the wings button, the space bar or the Fly button. */
 function rise(){const g=W.groundH(P.pos.x,P.pos.z);f.phase='air';f.air=createAir(g+Math.max(0,P.y||0),g);f.air.time=(P.y||0)>2?2:0;f.air.vy=(P.y||0)>2?0:1.2;f.last=null;f.downOn=false;P.landing=false;hud?.phase('air',f);if(f.herd)f.herd.flock.start?.();}
 function takeOff(){if(!f||f.phase!=='ready'||P.flying)return false;$('flyBtn')?.click();return !!P.flying;}

 /* 'ride' comes just before the game moves her: here she gets her height, her speed and her turn. */
 function ride(R,dt){
  if(!f)return;f.rideDt=dt;
  if(f.phase==='ready'){if(P.flying)rise();else{R.target=0;if(press.beat)takeOff();if(P.flying)rise();else return;}}
  if(f.phase==='down'){f.trot-=dt;if(f.trot>0)R.target=Math.max(R.target,2.6*clamp(f.trot));if(f.spec.kind==='course')R.noJump=true;return;}
  if(f.phase!=='air')return;
  const hold=paused(),a=f.air,q=f.aim;R.noJump=true;R.jumpMul=0;R.drain=0;
  const c=P.climbInput||0,keyBeat=!!R.jump,keyDive=!R.jump&&c<0;
  q.kind=f.mode;q.beat=!hold&&(press.beat||keyBeat);q.back=!hold&&!!R.back&&!R.fwd;if(q.beat)f.downOn=false;
  // One button for down: high up on the way to a ring it is a dive, near the ground and at the end a calm way down.
  const want=!hold&&!q.beat&&(press.down||press.dive||keyDive),tall=a.y-a.ground;q.dive=want&&tall>6&&(!!f.run.next()||!!f.herd&&f.herd.n<HERD.need||tall>14);q.down=!hold&&!q.beat&&!q.dive&&(want||f.downOn);
  if(hold){R.target=0;R.agMul=0;place(a.y,dt,0);return;}
  const HS=R.HS||{},pace=mix(.92,1.12,clamp(((HS.speed||4)-2)/8)),hand=mix(.9,1.18,clamp(((HS.agility||4)-2)/8)),next=f.run.next(),height=a.y-a.ground;
  R.target=airSpeed({...q,height,pace,kind:f.mode});R.acMul=Math.max(R.acMul,1)*1.6;
  const turnIn=P.turnSm||0;R.agMul=(AIR.TURN/2.6)*hand*turnGain(q)*f.turn.update(turnIn,dt);
  // Home by herself when she leaves the soft leash; and for beginners a light hand on the last metres before a ring.
  if(f.leash)P.heading+=leashTurn(f.leash,P.pos.x,P.pos.z,P.heading)*.75*dt;
  if(next&&f.help&&Math.abs(turnIn)<.1){const d=near(P.pos,next);if(d<17&&d>3){const off=wrap(Math.atan2(next.x-P.pos.x,next.z-P.pos.z)-P.heading);if(Math.abs(off)<.5)P.heading+=clamp(off*1.6,-.32,.32)*f.help*dt;}}
  const v=Math.max(0,P.speed||0),sx=Math.sin(P.heading),sz=Math.cos(P.heading),x=P.pos.x+sx*v*dt,z=P.pos.z+sz*v*dt,here=floorAt(x,z),far=Math.max(5,v*.9),ahead=floorAt(x+sx*far,z+sz*far);
  f.lift=Math.max(liftAt(f.lifts,x,z,a.y),liftAt(loose,x,z,a.y));f.wet=here.wet;
  const ringsDone=!next&&(!f.herd||f.herd.n>=HERD.need),guide=next&&f.help&&near(P.pos,next)<16?clamp((next.y-1.2-a.y)*.35,-1,1)*f.help:0;
  stepAir(a,q,{ground:here.y,ahead:ahead.y,ceil:above()?110:undefined,lift:f.lift,guide,settle:here.wet?0:settleAt(f.land,x,z,ringsDone)},dt);
  f.sinkNow=Math.max(0,-a.vy);place(a.y,dt,c,x,z);
  if(a.time>1.3&&a.y-here.y<.3&&a.vy<=0&&!here.wet){f.touch={sink:-a.vy,speed:v,straight:Math.abs(turnIn)<.35};P.landing=true;P.flyAlt=0;P.y=.02;}
 }
 /* Hands the height to the game: its own climbing then has nothing left to add. */
 function place(y,dt,climb,x=P.pos.x,z=P.pos.z){
  const g=baseAt(x,z,y),from=baseAt(P.pos.x,P.pos.z,y)+(P.y||0),S=above()?null:solid();let to=y;
  if(S?.limitVertical){const lim=S.limitVertical(x,z,from+.38,y+.38,2.3,.55)-.38;if(Math.abs(lim-y)>.02){to=lim;f.air.y=lim;f.air.vy=lim>y?Math.max(0,f.air.vy):Math.min(0,f.air.vy);}}
  const h=Math.max(f.air.time<1.4?.56:.02,to-g);P.y=h;P.flyAlt=clamp(h-climb*16*dt,f.air.time<1.4?.5:0,above()?124:42);P.landing=false;
 }

 function tick(dt,t){
  if(!f){idle(dt,t);return;}
  if(!paused())f.t+=dt;
  if(G.horse.ridden()?.id!==f.horse||P.onFoot){stop('horse');return;}
  if(f.phase==='air'){
   if(!P.flying){if(f.touch||(P.y||0)<1.4){down();}else{stop('other');return;}}
   else if(!paused())fly(dt);
  }
  if(!f)return;
  const w=P.pos,h=(P.y||0),air=f.phase==='air';
  f.herd?.flock.update?.(dt,t,f);
  f.art.setSpot(f.spec.spot!==false&&air&&h>.5,w.x,w.z,f.air?f.air.y-surface(w.x,w.z):0);
  let moving=null;if(f.herd&&!f.spec.quiet){const p=f.herd.flock.freePlace;if(p&&f.phase!=='down')moving={x:p.x,y:p.y,z:p.z,yaw:p.heading,bright:f.herd.n>=HERD.need?0:f.herd.in?1:.7};}
  f.art.update(dt,t,{run:f.herd?null:f.run,moving,player:air?{x:w.x,y:f.air.y+1.2,z:w.z,heading:P.heading}:null,showWay:!f.herd||f.herd.n>=HERD.need});
  if(f.spec.mate)mate(dt,f.spec.mate);
  hud?.update(dt,f,view());
 }
 /* A friend in the air, a foal or a grown horse: beside her, or a little ahead on the way to the next ring. The one who
  * draws the friend gets the place and what the wings do; she follows softly and is never under the ground. */
 function mate(dt,m){
  const h=P.heading,late=Math.abs(P.speed||0)/3.2,up=f.phase==='air'?(f.air?.vy||0)/2.4:0,air=f.phase==='air',n=f.run.next(),b=f.friend,base={x:P.pos.x,y:(f.air?f.air.y:surface(P.pos.x,P.pos.z)),z:P.pos.z};let x,y,z;
  if((m.place||'beside')==='front'){const d=(air?7.5:4)+late,a=air&&n?h+clamp(wrap(Math.atan2(n.x-base.x,n.z-base.z)-h),-.5,.5):h;x=base.x+Math.sin(a)*d;z=base.z+Math.cos(a)*d;y=air&&n?mix(base.y+.5,n.y-1.2,clamp(d/Math.max(d,near(P.pos,n)))*.6):base.y+(air?.5:0);}
  else{const side=m.side==='left'?-1:1,r=m.gap??3.4,d=(m.ahead??(air?1.6:.4))+late;x=base.x-Math.cos(h)*r*side+Math.sin(h)*d;z=base.z+Math.sin(h)*r*side+Math.cos(h)*d;y=base.y+up+(air?Math.sin(f.t*.9)*.25:0);} // the friend follows softly, so her place lies a little further on
  if(!b){f.friend={x,y,z,h,vy:0,bank:0,v:0};return;}
  const ox=b.x,oy=b.y,oz=b.z,k=1-Math.exp(-3.2*dt);b.x=mix(b.x,x,k);b.z=mix(b.z,z,k);b.y=Math.max(mix(b.y,y,1-Math.exp(-2.4*dt)),surface(b.x,b.z)+(air?.35:0));if(dt<=0)return;
  const vx=(b.x-ox)/dt,vz=(b.z-oz)/dt,v=Math.hypot(vx,vz),dh=clamp(wrap((v>.7?Math.atan2(vx,vz):h)-b.h)*4,-1.8,1.8);b.h=wrap(b.h+dh*dt);b.vy=mix(b.vy,(b.y-oy)/dt,1-Math.exp(-4*dt));b.bank=mix(b.bank,clamp(dh*.5,-.5,.5),1-Math.exp(-3*dt));b.v=v;
  try{m.move?.({x:b.x,y:b.y,z:b.z,heading:b.h,pitch:clamp(-Math.atan2(b.vy,Math.max(4,v))*.8,-.5,.45),bank:b.bank,speed:v,vy:b.vy,flying:air,beating:air&&(b.vy>.2||f.air.beating),gliding:air&&!f.air.beating&&b.vy<=.2},dt);}catch(e){console.error('air school mate',e);}
 }
 function fly(dt){
  const now=me(),was=f.last||now;f.last=now;if(above()&&Math.abs(now.y-1.2-f.air.y)>.3)f.air.y=now.y-1.2;          // a rock has pushed her aside
  for(const e of f.run.move(was,now,dt)){
   if(e.type==='ring'){chime(f.run.hits-1);call('onRing',e.ring.i,f.run.rings.length);if(!f.run.next())hud?.say(f.run.left()?'Now land where the ribbon flies.':'Every ring! Now land where the ribbon flies.');}
   else{beep(392,349,.25,'sine',.03);if(!f.warned.past){f.warned.past=1;hud?.say('Never mind. Fly on to the next one.');}}
  }
  const i=f.lifts.findIndex(l=>near(P.pos,l)<l.r*.85&&f.air.y<l.y+l.h);
  if(i>=0&&i!==f.inLift&&f.lift>.6){beep(330,495,.9,'sine',.025);taught('lift');call('onLift',i);}f.inLift=i;
  const high=f.air.y-f.air.ground;if(high>f.high){const was=Math.floor(f.high/2);f.high=high;if(Math.floor(high/2)>was)call('onHigh',+high.toFixed(1));}
  if(!f.air.beating&&f.air.time>4)taught('glide');
  if(f.herd)keep(dt);
 }
 /* With the herd: beside the white mare there is one free place. Being there counts, and what counted stays. */
 function keep(dt){
  const h=f.herd,p=h.flock.freePlace;if(!p)return;const d=Math.hypot(P.pos.x-p.x,P.pos.z-p.z,(f.air.y+1.2-p.y)*.8),ahead=(P.pos.x-p.x)*Math.sin(p.heading)+(P.pos.z-p.z)*Math.cos(p.heading);
  h.far=d;h.in=d<HERD.r[f.grade];/* The herd is kind: it flies as fast as she does, waits when she is behind and hurries when she is in front, and
      * comes a little to her height. The harder the grade, the more it keeps to its own way. */
  const kind={easy:1,middle:.95,hard:.9}[f.grade]??1;h.pace=mix(1.02,clamp((Math.abs(P.speed||0)+ahead*.5)/HERD.speed,.42,1.6),kind);h.flock.pace?.(h.pace,clamp(f.air.y+1.2-p.y,-1.6,4)*.6*kind);
  if(h.n>=HERD.need)return;if(h.in)h.hold+=dt;
  if(h.hold>=HERD.beat){h.hold=0;h.n++;chime(Math.min(7,h.n-1));call('onRing',h.n-1,HERD.need);if(h.n>=HERD.need){hud?.say('You kept your place. Now land where the ribbon flies.');h.flock.leave?.();}}
 }
 function down(){
  const T=f.touch||{sink:f.sinkNow,speed:Math.abs(P.speed||0),straight:true},off=f.land?near(P.pos,f.land):null;
  P.landing=false;const s=score({...T,off,r:f.land?.r});f.phase='down';f.trot=1.7;f.result={...s,off:off==null?null:+off.toFixed(1),rings:f.herd?f.herd.n:f.run.hits,of:f.herd?HERD.need:f.run.rings.length,t:+f.t.toFixed(1),beats:f.air.beats};
  beep(s.soft?196:150,s.soft?165:90,.22,'sine',.06);taught('land');hud?.phase('down',f);call('onLand',f.result);
  if(f&&f.phase==='down')end('landed');
 }
 function end(reason){const g=f;if(!g||g.ended)return;g.ended=true;const done=reason==='landed',r={done,reason,score:g.result||null};
  const stay=g.spec.stay&&done;if(!stay)close();
  try{g.spec.onEnd?.(r);}catch(e){console.error('air school onEnd',e);}          // the pay first, so that the card can tell it
  if(stay&&f===g)hud?.result(g);}
 function close(){if(!f)return;const g=f;f=null;g.art.dispose();g.herd?.flock.dispose?.();hud?.end();press.beat=press.down=press.dive=false;}
 /* Stop flying: she comes down where she is, gently, by the game's own way. */
 function stop(reason='stopped'){
  if(!f)return false;const g=f,was=g.ended;const up=P.flying&&g.phase==='air';
  close();if(up){P.landing=false;P.flyAlt=Math.max(0,P.y||0);if(reason!=='keep'&&!above())gentle=true;}
  if(!was){g.ended=true;try{g.spec.onEnd?.({done:false,reason,score:g.result||null});}catch(e){console.error('air school onEnd',e);}}
  return true;
 }
 let gentle=false;                                      // after "Stop flying" in the air: down at an easy rate, unless she beats her wings
 function settleDown(dt){if(!gentle)return;if(!P.flying||(P.climbInput||0)!==0||P.landing){gentle=false;return;}if((P.y||0)<1.2&&!waterAt(P.pos.x,P.pos.z)){P.flyAlt=0;return;}P.flyAlt=Math.max(waterAt(P.pos.x,P.pos.z)!=null?2.4:.2,P.flyAlt-3.2*dt);}

 /* Warm winds and the spot below her outside of a flight, for the tale and for free riding. */
 function idle(dt,t){
  settleDown(dt);const up=P.flying&&!paused();
  if(loose.length&&up){const l=liftAt(loose,P.pos.x,P.pos.z,W.groundH(P.pos.x,P.pos.z)+(P.y||0));if(l>.05)P.flyAlt=Math.min(42,(P.flyAlt||0)+l*dt);}
  if((loose.length||looseSpot)&&!looseArt){looseArt=createAirArt(G,{calm:!!calmMotion(),ground:W.groundH,surface});looseArt.setLifts(loose);}
  if(!looseArt)return;if(!loose.length&&!looseSpot){looseArt.dispose();looseArt=null;return;}
  looseArt.setSpot(looseSpot&&P.flying&&(P.y||0)>.5,P.pos.x,P.pos.z,P.y||0);looseArt.update(dt,t,{});
 }
 const lifts={add({x,z,r=6,h=42,power=5}={}){const l={x,z,r,h,power,y:surface(x,z)};loose=[...loose,l];looseArt?.setLifts(loose);return{remove(){loose=loose.filter(q=>q!==l);looseArt?.setLifts(loose);}};},
  at:(x,z,y)=>Math.max(liftAt(loose,x,z,y),f?liftAt(f.lifts,x,z,y):0),get count(){return loose.length;}};
 function view(){
  if(!f)return null;const n=f.run.next(),R=f.herd;
  return{kind:f.kind,id:f.id,grade:f.grade,phase:f.phase,ring:R?R.n:f.run.hits,rings:R?HERD.need:f.run.rings.length,next:R?(R.n>=HERD.need?null:R.flock.freePlace||null):n,t:+f.t.toFixed(1),alt:f.phase==='air'?+(f.air.y-f.air.ground).toFixed(1):0,vy:f.air?+f.air.vy.toFixed(2):0,lift:+(f.lift||0).toFixed(2),gliding:f.phase==='air'&&f.air.gliding,landed:f.phase==='down',inPlace:R?R.in:undefined,score:f.result||null};
 }
 return{begin,stop,close,takeOff,ride,tick,press,lifts,view,surface,waterAt,get flight(){return f;},busy:()=>!!f||loose.length>0||looseSpot||gentle||!!looseArt,
  landNow(){if(f?.phase==='air'){f.downOn=!f.downOn;hud?.phase('air',f);return true;}return false;},shadow:on=>{looseSpot=!!on;},
  art:()=>f?.art.stats()||looseArt?.stats()||null};
}

/* The flight with the herd: a white mare leads six others on a long loop over the valley. She never turns sharper
 * than a horse can, waits in a wide circle when you are far behind, and climbs away when you have flown with them. */
/* With the herd you fly at the end, close to the white mare and one friend who are real horses; the other five go ahead. */
const WITH=Object.freeze({places:[[-35.5,0,0],[-32,12.5,.7],[-14,-8.5,1.6],[-11,7.5,-.4],[-4,-1.5,1.9],[-1,12.5,.6],[0,-12,-.3]],freeAt:[-39,5.6,-.2]});
export function createHerdFlight(G,sky,plan,{nearBody=null}={}){
 const herd=sky.createSkyHerd(G,{count:7,seed:5,nearBody,...WITH}),line=plan.rings.map(r=>[r.x,r.y,r.z]),n=line.length,at=u=>{const i=Math.floor(u),t=u-i,p=k=>line[((i+k)%n+n)%n];return[0,1,2].map(k=>.5*(2*p(0)[k]+(p(1)[k]-p(-1)[k])*t+(2*p(-1)[k]-5*p(0)[k]+4*p(1)[k]-p(2)[k])*t*t+(3*p(0)[k]-p(-1)[k]-3*p(1)[k]+p(2)[k])*t*t*t));};
 const s=plan.start,wait={x:s.x+Math.sin(s.heading)*30,z:s.z+Math.cos(s.heading)*30},gy=G.world.groundH(wait.x,wait.z),L={x:wait.x+17,y:gy+15,z:wait.z,h:0,v:HERD.speed};let u=0,going=false,left=false,pace=1,lift=0,ring=0,round=null,time=0;
 herd.follow(()=>({x:L.x,y:L.y,z:L.z,heading:L.h,speed:L.v}));
 return{start(){going=true;},pace(k,up=0){pace=k;lift=up;},leave(){left=true;},
  update(dt,t,f){time+=dt;let tx,ty,tz;const far=f.herd?.far||0;
   if(going&&!left&&!round&&far>46)round={x:L.x-Math.cos(L.h)*-14,z:L.z+Math.sin(L.h)*-14};if(round&&(far<24||left))round=null;
   const c=!going?wait:round;
   if(c){const a=Math.atan2(L.x-c.x,L.z-c.z)+.75,r=!going?17:14;tx=c.x+Math.sin(a)*r;tz=c.z+Math.cos(a)*r;ty=!going?gy+15:L.y;}
   else{let p=at(u);for(let i=0;i<60&&Math.hypot(p[0]-L.x,p[2]-L.z)<13;i++){u+=.02;p=at(u);}[tx,ty,tz]=p;ty+=left?26:lift;}
   const off=wrap(Math.atan2(tx-L.x,tz-L.z)-L.h);L.h=wrap(L.h+clamp(off*1.5,-.45,.45)*Math.min(1.1,Math.max(.5,L.v/HERD.speed))*dt);L.v+=(HERD.speed*(going?pace:.9)-L.v)*(1-Math.exp(-1.2*dt));L.x+=Math.sin(L.h)*L.v*dt;L.z+=Math.cos(L.h)*L.v*dt;L.y+=clamp((ty-L.y)*.5,-1.8,left?3.2:2.8)*dt;L.y=Math.max(L.y,G.world.groundH(L.x,L.z)+7);
   herd.update(dt,t);},
  get freePlace(){return herd.freePlace;},get herd(){return herd;},dispose(){herd.dispose();}};
}
/* A herd that somebody else leads (the tale): the lesson only looks where the free place is. */
export const herdPartner=h=>({update(){},get freePlace(){return h.freePlace;}});
