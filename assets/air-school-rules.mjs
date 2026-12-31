/* The rules of the flying school: how the air carries a horse, what counts as through a ring, what a landing is
 * worth, and what is written in the save. Plain numbers only: no drawing, no page, no clock that runs out. The same
 * code flies the player in the game and the small test rider in the tests.
 *
 * Directions as everywhere in the game: x and z on the ground, y up, heading 0 looks along +z and grows to the left. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,num=(v,d=0)=>Number.isFinite(v)?v:d,mix=(a,b,t)=>a+(b-a)*t;
export const AIR=Object.freeze({
 SINK:1.1,          // open wings, nothing done: down this much a second
 DIVE:3,            // nose down
 CLIMB:4.5,         // the most that wing beats can lift
 LIFT_MAX:6,        // the most that warm wind can lift
 DOWN:2,            // the Land button
 CEIL:40,           // the game keeps a horse within 42 m of the ground below it
 CRUISE:9,FAST:12,SLOW:6,
 TURN:1.2,          // radians a second at full lock: a wide, easy circle of about 8 m
 BEAT_S:1.12,       // one beat of the wings
 SOFT:2.2,          // a landing slower than this is soft
 STEP:1/60});
export const GRADES=Object.freeze([
 Object.freeze({id:'easy',  label:'Easy',  r:4.2,land:1.25,help:1,  ribbon:'white',pay:{c:40,xp:15}}),
 Object.freeze({id:'middle',label:'Middle',r:3.4,land:1.1, help:.45,ribbon:'blue', pay:{c:60,xp:20}}),
 Object.freeze({id:'hard',  label:'Hard',  r:2.7,land:1,   help:0,  ribbon:'gold', pay:{c:90,xp:30}})]);
export const gradeOf=id=>GRADES.find(g=>g.id===id)||GRADES[0];

/* ---- the air ---------------------------------------------------------------------------------------------- */
export const createAir=(y=0,ground=0)=>({y,ground,vy:0,phase:0,beat:0,time:0,beats:0,beating:false,gliding:true,lift:0});

/* Warm wind: strong in the middle, gone at the rim, soft at the foot and at the top. */
export function liftAt(lifts,x,z,y){
 let best=0;
 for(const l of lifts||[]){
  const d2=((x-l.x)**2+(z-l.z)**2)/(l.r*l.r);if(d2>=1)continue;
  const up=y-num(l.y),top=num(l.h,42);if(up<-2||up>top)continue;
  best=Math.max(best,num(l.power,5)*(1-d2)*clamp((up+2)/3)*clamp((top-up)/5));
 }
 return Math.min(AIR.LIFT_MAX,best);
}

function airStep(a,q,e,dt){
 const h=a.y-e.ground,glide=q.kind==='glide',lift=clamp(num(e.lift),0,AIR.LIFT_MAX);
 let want,rate=1.9;a.lift=lift;
 const beating=!!q.beat&&!q.down&&!q.dive;
 if(q.down)want=-AIR.DOWN;
 else if(q.dive)want=-AIR.DIVE+lift*.35;
 else if(beating&&!glide){
  // Every beat is a push, and between two pushes she hangs for a moment. A short tap still gives one whole beat.
  want=AIR.CLIMB*(.80+.20*Math.sin(a.phase*Math.PI*2))+lift*.3;rate=3.2;
 }else want=lift-(beating?AIR.SINK*.62:AIR.SINK);
 // Over the landing circle she wants to come down by herself, unless the wings are asked to beat.
 if(num(e.settle)>0&&!beating&&!q.dive)want=Math.min(want,mix(want,-1.9,clamp(e.settle)));
 if(lift>.3&&!q.down&&!q.dive)rate=Math.max(rate,2.6);
 if(num(e.guide)&&!q.down)want+=clamp(e.guide,-1,1)*.9;
 // Close to the ground the air under the wings carries. With the nose down it carries much less.
 if(want<0&&h<2.6)want*=q.dive?mix(.92,1,clamp(h/1.4)):mix(.72,1,clamp(h/2.6));
 // A hillside ahead: she lifts along it by herself instead of running into it.
 const rise=num(e.ahead,e.ground)-e.ground,need=num(e.ahead,e.ground)+1.6-a.y;
 if(rise>2.2&&need>0&&!q.down){want=Math.max(want,Math.min(AIR.LIFT_MAX,need*1.6));rate=4;}
 want=Math.min(want,beating&&!glide&&lift<.3&&!(rise>2.2&&need>0)?AIR.CLIMB:AIR.LIFT_MAX);
 const ceil=num(e.ceil,AIR.CEIL);if(h>ceil-5)want=Math.min(want,(ceil-h)*.7);      // over the clouds the sky is higher
 a.vy+=(want-a.vy)*(1-Math.exp(-rate*dt));
 a.vy=clamp(a.vy,-AIR.DIVE,AIR.LIFT_MAX);
 a.y+=a.vy*dt;a.time+=dt;a.beating=beating;a.gliding=!beating;
 if(beating){a.phase+=dt/AIR.BEAT_S;if(a.phase>=1){a.phase%=1;a.beats++;}}else a.phase=0;
 if(a.time<1.1)a.y=Math.max(a.y,e.ground+Math.min(.62,.55+a.time*.1));      // the push-off: she is off the ground and stays off
 if(a.y<e.ground)a.y=e.ground;
 a.ground=e.ground;return a;
}
/* One picture's worth of air. Slow pictures are cut into even small steps, so a slow computer flies the same line. */
export function stepAir(a,input,env,dt){
 dt=clamp(num(dt),0,.5);const n=Math.max(1,Math.ceil(dt/AIR.STEP-1e-6)),d=dt/n,g0=a.ground,g1=num(env.ground,g0);
 for(let i=1;i<=n;i++)airStep(a,input,{...env,ground:mix(g0,g1,i/n)},d);
 return a;
}
export function airSpeed({beat=false,dive=false,back=false,down=false,kind='fly',height=9,pace=1}={}){
 pace=clamp(num(pace,1),.9,1.14);
 let v=dive?AIR.FAST:beat&&kind!=='glide'?AIR.CRUISE*.9:AIR.CRUISE;
 if(back)v=AIR.SLOW;
 if(down)v=Math.min(v,6.4);
 if(height<4&&!beat&&!dive)v=Math.min(v,mix(4.6,AIR.CRUISE,clamp(height/4)));       // a flare slows her
 return v*pace;
}
/* How hard the reins may turn her. Keys are all or nothing, so the turn grows in over a third of a second. */
export function createTurn(){
 let held=0,side=0;
 return{update(input,dt){const s=Math.abs(input)<.05?0:Math.sign(input);if(s!==side||!s)held=0;side=s;held+=Math.max(0,num(dt));return s?mix(.35,1,clamp(held/.32)):.35;},reset(){held=side=0;}};
}
/* Slow wings turn tighter: while she comes down or holds back, the circle is smaller. */
export const turnGain=q=>q?.down?1.5:q?.back?1.3:1;
/* How strongly the landing circle draws her down: only inside it, only when the rings are behind her. */
export function settleAt(land,x,z,ready=true){if(!land||!ready)return 0;const d=Math.hypot(x-land.x,z-land.z);return clamp((land.r+3-d)/4);}
/* The soft leash of a lesson: outside the circle she turns for home by herself, a little more the farther out. */
export function leashTurn(leash,x,z,heading){
 if(!leash)return 0;const dx=leash.x-x,dz=leash.z-z,d=Math.hypot(dx,dz),out=d-leash.r;if(out<=0)return 0;
 const off=Math.atan2(Math.sin(Math.atan2(dx,dz)-heading),Math.cos(Math.atan2(dx,dz)-heading));
 return clamp(off*1.4,-1,1)*clamp(.35+out/18);
}

/* ---- rings ------------------------------------------------------------------------------------------------ */
/* Did the way from a to b go through the ring, or past it? The whole way counts, so one slow picture misses nothing.
 * `grace` is kindness: a wing tip inside is inside. */
export function crossRing(ring,a,b,grace=.8){
 const nx=Math.sin(ring.yaw),nz=Math.cos(ring.yaw),da=(a.x-ring.x)*nx+(a.z-ring.z)*nz,db=(b.x-ring.x)*nx+(b.z-ring.z)*nz;
 if(da===db||(da>0)===(db>0)&&da!==0&&db!==0)return null;
 const t=da/(da-db);if(t<0||t>1)return null;
 const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t),off=Math.hypot(x-ring.x,y-ring.y,z-ring.z);
 return{off,hit:off<=ring.r+grace,forward:db>da,t};
}
export function createRun({rings=[],land=null,grace=.8}={}){
 const list=rings.map((r,i)=>({x:r.x,y:r.y,z:r.z,r:r.r,yaw:num(r.yaw),i,hit:false,past:false})),run={rings:list,land,time:0,hits:0};
 run.next=()=>list.find(r=>!r.hit&&!r.past)||null;
 run.after=()=>{const n=run.next();return n?list.find(r=>r.i>n.i&&!r.hit&&!r.past)||null:null;};
 run.left=()=>list.length-run.hits;
 run.move=(a,b,dt=0)=>{
  run.time+=Math.max(0,num(dt));const out=[],next=run.next();
  for(const r of list){
   if(r.hit||next&&r.i>next.i+2)continue;                                       // a line that crosses itself skips nothing
   if(Math.min(Math.hypot(a.x-r.x,a.z-r.z),Math.hypot(b.x-r.x,b.z-r.z))>45+Math.hypot(b.x-a.x,b.z-a.z))continue;
   const c=crossRing(r,a,b,grace);if(!c)continue;
   if(c.hit){r.hit=true;run.hits++;for(const q of list)if(q.i<r.i&&!q.hit&&!q.past){q.past=true;}out.push({type:'ring',ring:r});}
   else if(r===next&&c.forward&&c.off<34){r.past=true;out.push({type:'past',ring:r});}
  }
  return out;
 };
 return run;
}

/* ---- landing ---------------------------------------------------------------------------------------------- */
/* landing: {sink: m/s down at the touch, off: metres from the middle or null when any place will do, r: how wide the
 * place is, speed: m/s, straight: was she straight}. One feather is always yours. */
export function score(landing={}){
 const sink=Math.max(0,num(landing.sink)),soft=sink<AIR.SOFT,free=landing.off==null,r=num(landing.r,8),onPlace=free||num(landing.off,99)<=r,straight=landing.straight!==false;
 const feathers=1+(soft?1:0)+(onPlace?1:0);
 const line=soft&&onPlace?(sink<1?'Soft as a feather.':straight?'A lovely landing.':'Down softly, right on the spot.')
  :soft?'Soft! The circle was a little way off.':onPlace?'Right on the spot, with a bump.':'Down safe. Let go sooner and she floats.';
 return{feathers,soft,onPlace,line,sink:Math.round(sink*100)/100};
}
/* A whole flight: three feathers are for every ring, the right place and a soft touch. */
export function flightFeathers({rings=0,of=0,landing=null}={}){
 const l=landing||score({sink:9,off:99}),all=rings>=of,both=l.soft&&l.onPlace;
 return all&&both?3:both||all&&(l.soft||l.onPlace)?2:1;
}

/* ---- the save: s.airSchool --------------------------------------------------------------------------------- */
const cleanBest=b=>{if(!b||typeof b!=='object')return null;const g={};for(const q of GRADES){const v=b.grades?.[q.id];if(Number.isInteger(v)&&v>0)g[q.id]=Math.min(3,v);}
 const f=clamp(Math.round(num(b.feathers)),0,3);return{...b,feathers:Math.max(f,...Object.values(g),0),rings:Math.max(0,Math.round(num(b.rings))),rings_of:Math.max(0,Math.round(num(b.rings_of))),soft:!!b.soft,grades:g};};
export function sanitizeAirSave(v){
 const src=v&&typeof v==='object'&&!Array.isArray(v)?v:{},best={},taught={glide:0,lift:0,land:0};
 if(src.best&&typeof src.best==='object'&&!Array.isArray(src.best))for(const id of Object.keys(src.best)){const b=cleanBest(src.best[id]);if(b)best[id]=b;}
 if(src.taught&&typeof src.taught==='object')for(const k of Object.keys(src.taught))taught[k]=src.taught[k]?1:0;
 return{...src,v:1,best,taught};
}
/* Writes one flight. Gives back what is new: feathers never go down, and each feather pays once. */
export function recordFlight(s,{id,grade='easy',feathers=1,rings=0,of=0,soft=false}){
 const a=s.airSchool=sanitizeAirSave(s.airSchool),row=a.best[id]||(a.best[id]={feathers:0,rings:0,rings_of:0,soft:false,grades:{}}),was=row.grades[grade]||0,now=clamp(Math.round(feathers),1,3);
 const better=now>row.feathers||now===row.feathers&&rings/(of||1)>=row.rings/(row.rings_of||1);
 row.grades[grade]=Math.max(was,now);row.feathers=Math.max(row.feathers,now);row.soft=row.soft||!!soft;
 if(better){row.rings=rings;row.rings_of=of;}
 const fresh=Math.max(0,now-was),p=gradeOf(grade).pay;
 return{fresh,ribbon:was<3&&now===3,best:row.grades[grade],pay:fresh?{c:p.c*fresh,xp:p.xp*fresh}:null};
}
export const feathersOf=(s,id,grade)=>s?.airSchool?.best?.[id]?.grades?.[grade]||0;
