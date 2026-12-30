/* The Firefly: an evening on the long meadow. Six riders and one light; whoever comes close takes it, and whoever had it longest
   wins. firefly.mjs knows the rules, firefly-lights.js makes the evening glow, race-riders.js lends the people. */
import {createFirefly,stamps,stars,LONG,RING,HEAVY} from './firefly.mjs?v=1';
import {createLights} from './firefly-lights.js?v=1';
import {createFireflyUI} from './firefly-ui.js?v=1';
export {tablePic} from './firefly-ui.js?v=1';
import {createUI} from './ui.js?v=steady-now-1';
import {FIELD} from './firefly-place.mjs?v=1';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(dt,k)=>1-Math.exp(-dt*k);
export const GUESTS=['Willowbrook','Copper Creek','Thistledown','Ash Hollow','Redgate','Silverbirch','Fernmere','Hollypark'];
/** what the sky does: from the last red to the first stars, and the darker evening */
export const SKY={dusk:[.857,.876],night:[.905,.925]};
const SAY={go:['Catch the light!','There it goes!'],mine:['You have the light! Ride!','It is yours. Do not let them near!','Got it! Now ride!'],lost:['has the light!','took the light!','got it from you!'],edge:'Stay between the lanterns'};
export async function createFireflyRide({G,onDone,onCard,random=Math.random}){
 const T=G.THREE,W=G.world,P=G.horse.player,ground=W.groundH,ui=createUI({G,onStop:()=>stop(),onCard}),air=createFireflyUI({onStop:()=>stop()}),one=l=>l[Math.floor(random()*l.length)%l.length],{x:CX,z:CZ}=FIELD;
 let S=null,clock=0,lights=null,evening=0,lit=0;
 /* ---- sounds, made here ---- */
 const tone=(f,sec,v,late=0,kind='sine')=>G.beep?.(f,f*1.002,sec,kind,v,late),SCALE=[392,440,523.25,587.33,659.25,783.99,880,1046.5];
 const chime=up=>{const l=up?[523.25,659.25,783.99,1046.5]:[783.99,659.25,523.25];l.forEach((f,i)=>tone(f,.5,.05,i*.075,'triangle'));};
 /** while you carry the light it hums a little tune of its own, higher the longer you keep it */
 function hum(dt){if(!S||!S.F.mine().glow){S&&(S.kept=0);return;}S.kept+=dt;S.hum-=dt;if(S.hum>0)return;S.hum=.34;const top=2+Math.min(5,Math.floor(S.kept/2.2));tone(SCALE[Math.floor(random()*(top+1))],.42,.022);}
 /* ---- a game ---- */
 const spotOf=(i,n)=>{const a=Math.PI*(.62+.76*(i/(n-1)));return {x:Math.sin(a)*-RING*.62,z:-Math.cos(a)*RING*.62};};
 function start({mode='dusk'}={}){
  const again=S?.before||null;drop(true);if(!G.raceRiders?.lend)return 'The others are not here tonight.';
  const list=[...GUESTS],names=[];while(names.length<5)names.push(list.splice(Math.floor(random()*list.length),1)[0]);
  const before=again||{t:G.time?.dayT?.()??.5,sky:G.time?.skyNow?.()};G.riding?.releaseAll?.();
  const guests=names.map((n,i)=>G.raceRiders.lend(n,3+i)).filter(Boolean);if(guests.length<3){for(const g of guests)g.free();return 'The others are not here tonight.';}
  P.pos.set(CX,0,CZ-RING*.62);P.heading=0;P.speed=0;P.y=0;P.vy=0;P.stam=1;P.boostT=0;G.followCam?.reset?.();
  const riders=[{name:'You',me:true,x:0,z:-RING*.62,h:0,top:9},...guests.map((g,i)=>{const p=spotOf(i,guests.length);return {name:g.who.name,temper:g.who.temper,g,x:p.x,z:p.z,h:Math.atan2(-p.x,-p.z)};})];
  const now=S={phase:'wait',mode,before,guests,F:createFirefly({mode,riders,random}),top:9.5,t:0,wait:0,hum:0,kept:0,count:4,edge:0,said:0,ready:false};
  lights||=createLights({T,G,scene:G.scene,ground,cx:CX,cz:CZ,ring:RING,lights:2,small:!!document.body.classList.contains('phone-mode')});lights.show(true);sky(0);G.weather?.go?.('clear',240);G.weather?.snap?.();G.riding?.lock?.('firefly',true);ui.riding(true);
  G.travelMist?.cover?.(FIELD.name,true,{small:'An evening on',ready:()=>S!==now||now.ready,most:14000});return '';
 }
 function sky(f){const [a,b]=SKY[S.mode]||SKY.dusk;evening=a+(b-a)*f;G.time?.setDay?.(evening);}
 const world=r=>[CX+r.x,CZ+r.z],put=(r,dt)=>{const [x,z]=world(r);r.g.move(x,ground(x,z),z,r.h,r.v,dt,clock);};
 /** nobody rides through anybody; you are not pushed */
 function room(){const l=S.F.S.riders;for(let i=0;i<l.length;i++)for(let k=i+1;k<l.length;k++){const a=l[i],b=l[k];let dx=b.x-a.x,dz=b.z-a.z;const d=Math.hypot(dx,dz)||.01;if(d>=1.75)continue;const p=(1.75-d)*.5;dx/=d;dz/=d;if(!a.me){a.x-=dx*p*(b.me?2:1);a.z-=dz*p*(b.me?2:1);}if(!b.me){b.x+=dx*p*(a.me?2:1);b.z+=dz*p*(a.me?2:1);}}}
 function drive(r,dt,w){
  const want=wrap(Math.atan2(w.x-r.x,w.z-r.z)-r.h),t=w.turn*dt/(1+r.v*.045);r.h=wrap(r.h+clamp(want,-t,t));r.v+=(w.v-r.v)*ease(dt,1.8);if(r.v<.05)r.v=0;r.x+=Math.sin(r.h)*r.v*dt;r.z+=Math.cos(r.h)*r.v*dt;
  const o=Math.hypot(r.x,r.z);if(o>RING+1&&S.phase==='run'){const k=1-(1-(RING+1)/o)*ease(dt,5);r.x*=k;r.z*=k;}   // the lanterns are the edge
 }
 const you=()=>{const m=S.F.mine();m.x=P.pos.x-CX;m.z=P.pos.z-CZ;m.h=P.heading;m.v=P.speed;return m;};
 function wait(dt){
  S.wait+=dt;for(const r of S.F.S.riders)if(r.g)put(r,dt);
  if(!S.ready){S.ready=S.guests.every(g=>g.dress())&&S.wait>.4;if(!S.ready&&S.wait>13){drop();G.toast?.('The others lost their way in the mist. Please try again.');}if(S.ready)S.wait=0;return;}
  if(G.travelMist?.on){S.wait=0;return;}
  const k=3-Math.floor(S.wait);if(k!==S.count&&k>0){S.count=k;air.count(String(k));tone(523.25,.18,.05,0,'triangle');}
  if(S.wait>=3){S.phase='run';S.F.begin();air.open(S.F.S.riders);air.count(one(SAY.go),1.5);chime(true);G.riding?.lock?.('firefly',false);for(let i=0;i<S.F.S.lights.length;i++)lights.jump(i);}
 }
 function run(dt){
  const F=S.F,m=you();for(const r of F.S.riders)if(r.g)drive(r,dt,F.think(r,dt,S.top));room();
  for(const j of F.step(dt)){lights.jump(j.k);if(j.to.me){chime(true);S.hum=.5;air.count(one(SAY.mine),1.5);}else{if(j.from.me){chime(false);air.count(j.to.name+' '+one(SAY.lost),1.4);}if(clock-S.said>5&&Math.hypot(j.to.x-m.x,j.to.z-m.z)<13){S.said=clock;G.raceRiders.say?.(j.to.g,j.from.me?'pass':'cut');}}}
  for(const r of F.S.riders)if(r.g)put(r,dt);hum(dt);sky(F.S.t/LONG);
  let near=null,nd=1e9;for(const l of F.S.lights){const o=F.S.riders[l.by],d=Math.hypot(o.x-m.x,o.z-m.z);if(!o.me&&d<nd){nd=d;near=o;}}
  air.tick(dt,{sec:F.S.left,riders:F.S.riders,mine:m.glow>0,turn:near?wrap(Math.atan2(near.x-m.x,near.z-m.z)-P.heading):null});
  S.edge=Math.max(0,S.edge-dt);if(Math.hypot(m.x,m.z)>RING+1&&S.edge<=0&&P.speed>1){S.edge=6;ui.note(SAY.edge,{sec:2.2});}
  if(F.S.over){S.phase='end';S.wait=2.6;air.close();chime(true);S.table=F.table();air.count(S.table[0].me?'You kept the light!':S.table[0].name+' kept the light',2.4);}
 }
 /** they ride out, and turn to whoever kept the light */
 function end(dt){for(const r of S.F.S.riders)if(r.g){drive(r,dt,{x:r.x+Math.sin(r.h)*4,z:r.z+Math.cos(r.h)*4,v:Math.max(0,r.v-dt*6),turn:1});if(Math.hypot(r.x,r.z)>RING)r.h=wrap(r.h+dt);}room();for(const r of S.F.S.riders)if(r.g)put(r,dt);if(S.phase==='end'&&(S.wait-=dt)<=0)finish();}
 function finish(){
  S.phase='over';const t=S.table,place=t.find(r=>r.me).place;S.result={game:'firefly',mode:S.mode,place,held:Math.round(t.find(r=>r.me).held),table:t,time:S.F.S.t,stars:stars(place),stamps:stamps(place,S.mode)};S.result.paid=onDone?.(S.result)||{};G.riding?.lock?.('firefly',true);onCard?.('show',S.result);
 }
 function stop(){if(!S)return false;drop();G.toast?.('The fireflies are there every evening.');return true;}
 /** `on` when the next game follows at once: then it stays evening */
 function drop(on=false){
  if(!S)return;const c=S;S=null;for(const g of c.guests)g.free();air.close();ui.clear();G.riding?.lock?.('firefly',false);if(on)return;
  lights?.show(false);G.travelMist?.cover?.('Back to the day',false,{small:'Good night, fireflies'});G.time?.setDay?.(c.before.t);
 }
 function tick(dt){
  clock+=dt;ui.tick(dt);air.fade?.(S?.phase==='run'?0:dt);if(!S||!(dt>0))return;dt=Math.min(.1,dt);if(P.flying){drop();return;}
  if(S.phase==='wait')wait(dt);else if(G.input?.blocked?.()&&S.phase==='run'){for(const r of S.F.S.riders)if(r.g){r.v*=1-ease(dt,3);put(r,dt);}sky(S.F.S.t/LONG);}else if(S.phase==='run')run(dt);else{end(dt);sky(1);}
 }
 function draw(dt){
  if(!lights?.root.visible)return;const F=S?.F;lights.tick(dt,k=>{const l=F?.S.lights[k];if(!l)return null;const r=F.S.riders[l.by],me=r.me,x=me?P.pos.x:CX+r.x,z=me?P.pos.z:CZ+r.z;return {x,y:ground(x,z)+(me?P.y:0),z,turn:me?P.heading:r.h};},G.camera,innerHeight*Math.min(2,G.renderer?.getPixelRatio?.()||1));
 }
 /** the light is a little heavy, and nobody rides away from the meadow */
 function ride(r){
  if(!S)return;if(r.gallop&&r.fwd&&r.target>6)S.top=clamp(r.target,8,12.5);r.drain*=.45;if(S.phase==='end')r.target=Math.min(r.target,2);if(S.phase!=='run')return;if(S.F.mine().glow)r.target*=HEAVY;
  const x=P.pos.x-CX,z=P.pos.z-CZ,o=Math.hypot(x,z);if(o>RING+1){const out=(x*Math.sin(P.heading)+z*Math.cos(P.heading))/o;if(out>0)r.target=Math.min(r.target,Math.max(0,(RING+7-o)*.9));}
 }
 return {start,stop,drop,tick,draw,ride,ui,air,game:'firefly',field:FIELD,get lights(){return lights;},get on(){return !!S;},get alone(){return S&&{x:CX,z:CZ-RING-6};},get rules(){return S?.F||null;},
  get state(){return S&&{game:'firefly',phase:S.phase,mode:S.mode,ready:S.ready,top:S.top,left:S.F.S.left,jumps:S.F.S.jumps,mine:S.F.mine().glow>0,held:S.F.mine().held,riders:S.F.S.riders.map(r=>({name:r.name,me:!!r.me,x:CX+r.x,z:CZ+r.z,v:r.v,glow:r.glow,held:r.held})),result:S.result||null};}};
}
