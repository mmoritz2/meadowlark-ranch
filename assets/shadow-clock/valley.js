/* The Shadow Clock out in the valley: the evening that waits near a stone, the light that wanders to its slab, the slab that
   wakes, the hours that fly home, the clock that goes again. The page and the save belong to features/shadow-clock.js. */
import * as R from './rules.mjs?v=valley-tales-3';
import {buildClock} from './stones.js?v=valley-tales-3';
import {svgOf} from './pictures.mjs?v=1';
import {createCard} from './card.js?v=old-mine-1';
import {createSounds,TONE} from './sounds.mjs?v=1';
import {starMark} from '../mine/star.js?v=1';
const DAY=480,mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),soft=k=>k*k*(3-2*k);
export async function createValley({G,home,kept,onWake,onWhole,onPage}){
 const T=G.THREE,W=G.world,P=G.horse.player,ground=W.groundH;let rec=kept();
 const art=await buildClock({G,T,scene:G.scene,ground,home,rec,warm:g=>G.programWarmup?.soon?.(g,6000,{files:true})});
 for(const q of art.sets){q.rested=R.restDay(q.s,q.at,ground);q.slab.visible=false;}
 for(const m of art.marks)m.visible=false;art.group.visible=true;G.scene.add(art.group);
 const sound=createSounds(G),ui=createCard({G,onAct:act,onStop:()=>stopRest(true)}),v=new T.Vector3(),w=new T.Vector3();
 /* no loose stone lies on a slab */
 {const m4=new T.Matrix4(),z0=new T.Matrix4().makeScale(0,0,0);G.scene.traverse(o=>{if(!o.isInstancedMesh||!/ground stones|rubble|quarter_inst/i.test(o.name))return;let n=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);const e=m4.elements;if(art.sets.some(q=>Math.hypot(e[12]-q.at.x,e[14]-q.at.z)<1.9)){o.setMatrixAt(i,z0);n++;}}if(n)o.instanceMatrix.needsUpdate=true;});}
 /* solid: three round bodies in a row for a tall stone, one for the table */
 const body=(x,z,r)=>W.colliders.push({x,z,r,keep:true});for(const {s}of art.sets)for(const k of[-.6,0,.6])body(s.x+Math.cos(R.FACE)*k,s.z-Math.sin(R.FACE)*k,.50);body(home.x,home.z,1.62);
 let look=0,near=null,way=-99,t=0,hold=0,rest=null,wakes=null,flights=[],feast=null,rung=null,cleared=0,home_=99;const placed=new Set(rec.whole||R.count(rec)<5?Object.keys(rec.found):Object.keys(rec.found).slice(0,4));
 const day=()=>G.time.dayT(),put=d=>G.time.setDay(d),dist=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z);
 /** somebody else is telling a story or timing a ride: the evening does not wait and nobody rests */
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.photoStudio?.on||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.());
 const clearSky=()=>{const k=G.weather?.kind;if(k&&k!=='clear'&&t-cleared>20){cleared=t;G.weather.go?.('clear',150);}};
 /* ---- resting and turning the day ---- */
 function startRest(left,words,done){if(rest||busy()||!(left>0)){if(!rest&&!(left>0))done?.();return false;}ui.hide();rest={left,gone:0,all:left,done};G.riding?.lock?.('shadow-clock',true);ui.rest(words);clearSky();return true;}
 function stopRest(early){if(!rest)return;const f=rest.done;rest=null;G.riding?.lock?.('shadow-clock',false);ui.rest('');if(!early)f?.();else feast=null;}
 /* ---- cards ---- */
 const reward=g=>'+'+g.c+' coins · +'+g.g+' gems';
 function stoneCard(q){const now=Math.abs(way)<14&&R.glow(day())>.05,left=R.toEvening(day(),q.rested),found=!!rec.found[q.s.id];
  ui.show({pic:svgOf('sun','scCut'),title:q.s.name.replace(/^The stone/,'A tall stone'),lines:[found?'You know this one. Every evening it still sends its light down to the slab.':'A round hole goes right through it, higher than a rider can reach. Somebody bored it on a slant, very long ago.',found?'':now?'The sun is coming round. Look where the light falls!':'In the evening the sun must look straight through.'].filter(Boolean),buttons:left>0?[['rest','Rest here until evening'],['on','Ride on']]:[['on','Ride on']]});}
 function slabCard(q){const show=rec.found[q.s.id];if(!show){ui.show({pic:svgOf('sun','scCut'),title:'A sleeping slab',lines:['Cold stone under the moss, with a sun carved in the middle.','It sleeps. Nothing here can be pushed or turned.'],buttons:[['on','Ride on']]});return;}
  const n=R.stoneOf(show);ui.show({pic:svgOf(show===1?'home':show,'scCut'),awake:true,title:R.hourOf(q.s.hour).name,lines:[R.hourOf(q.s.hour).words],riddle:n&&!rec.found[n.id]?n.hint:'',buttons:[['on','Ride on'],['page','The old clock']]});}
 function act(op){if(op==='page')onPage?.();else if(op==='rest'&&near)startRest(R.toEvening(day(),near.rested),'You rest, and the day goes by');}
 /* ---- a slab wakes ---- */
 function wake(q){const r=onWake(q.s.id);if(!r?.fresh)return false;rec=r.rec;q.awake=true;art.dress(q,r.shows);wakes={q,t:0,r,shown:false};const m=q.mark;art.group.add(m);m.visible=true;m.position.copy(q.at);m.scale.setScalar(.01);sound.grind(2.8);G.beep?.(1200,1800,.12,'sine',.03);return true;}
 function wakeTick(dt){const k=wakes,q=k.q,u=q.u;k.t+=dt;const a=k.t;
  {const e=soft(clamp((a-.3)/2.6,0,1));u.scWild.value=mix(.50,0,e);u.scMoss.value=mix(q.moss,Math.min(.12,q.moss),e);}u.scGlow.value=a<2.4?2.6*soft(clamp(a/1.6,0,1)):mix(2.6,.30,soft(clamp((a-2.4)/3.5,0,1)));
  const up=soft(clamp((a-1.5)/1.8,0,1)),m=q.mark;m.visible=a>1.5;m.scale.setScalar(mix(.4,2.1,up));m.position.set(q.at.x,q.at.y+mix(.02,2.75,up)+.04*Math.sin(a*2.4)*up,q.at.z);
  // it turns so that its sign can be read from the saddle
  v.copy(G.camera.position).sub(m.position).normalize();const face=Math.atan2(v.x,v.z);m.rotation.set(mix(0,Math.PI/2,up),0,0);m.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(w.set(0,1,0),face+(1-soft(clamp((a-1.5)/2.6,0,1)))*7));m.material.emissiveIntensity=.10*up;
  if(!k.rang&&a>2.2){k.rang=true;sound.bell(TONE[q.s.hour],1);sound.bell(TONE[q.s.hour]*1.5,.4,.22);}
  if(!k.shown&&a>3.6){k.shown=true;const h=R.hourOf(q.s.hour),n=R.stoneOf(k.r.shows);ui.show({pic:svgOf(k.r.shows,'scCut'),awake:true,title:h.name,lines:[h.words,n?'The moss is gone. Under it was a picture:':'That was the last one. All five hours are awake.'],riddle:n?n.hint:'Bring us home.',small:reward(R.GIFT)+' · '+R.count(rec)+' of 5 hours',buttons:[['on','Ride on'],['page','The old clock']]});}
  if(a>5.2){const f=soft(clamp((a-5.2)/.9,0,1));v.set(P.pos.x,ground(P.pos.x,P.pos.z)+(P.y||0)+1.5,P.pos.z);m.position.lerp(v,f);m.scale.setScalar(mix(2.1,.05,f));if(f>=1){m.visible=false;wakes=null;}}}
 /* ---- the hours come home ---- */
 function bringHome(){for(const q of art.sets)if(rec.found[q.s.id]&&!placed.has(q.s.id)&&wakes?.q!==q){placed.add(q.s.id);flights.push({q,t:-.55*flights.length});}}
 const seat=q=>{const m=q.mark,p=m.userData.rest;if(m.parent!==art.table.g)art.table.g.add(m);m.position.set(...p);m.rotation.set(0,R.sunAt(R.hourOf(q.s.hour).day).turn,0);m.scale.setScalar(1);m.visible=true;};
 function flyTick(dt){for(const f of flights){f.t+=dt;if(f.t<0)continue;const m=f.q.mark,k=clamp(f.t/1.1,0,1),e=soft(k);if(m.parent!==art.table.g)art.table.g.add(m);v.set(P.pos.x-home.x,1.7+ground(P.pos.x,P.pos.z)+(P.y||0)-art.table.g.position.y,P.pos.z-home.z);w.set(...m.userData.rest);m.visible=true;m.position.lerpVectors(v,w,e);m.position.y+=Math.sin(k*Math.PI)*1.1;m.rotation.set(0,R.sunAt(R.hourOf(f.q.s.hour).day).turn+(1-e)*9,0);m.scale.setScalar(mix(.7,1,e));if(k>=1){seat(f.q);f.done=true;sound.bell(TONE[f.q.s.hour],.8);}}
  if(flights.length&&flights.every(f=>f.done)){flights=[];if(placed.size===5&&!rec.whole)celebrate();}}
 /** The day runs once from dew to gold, and the shadow of the pin rings every hour it touches. */
 function celebrate(){if(feast||rest||busy())return;feast={rung:new Set(),run:false};const go=()=>{feast.run=true;startRest(R.toHour(day(),.80),'Listen: the shadow rings the hours',()=>{feast=null;const g=onWhole();if(g?.rec)rec=g.rec;art.table.u.scGlow.value=1.6;for(const [i,h]of R.HOURS.entries())sound.bell(TONE[h.id],.7,.16*i);
   setTimeout(()=>ui.show({pic:svgOf('home','scCut'),awake:true,title:'The old clock goes again',lines:['Five hours, five stones, and the sun does the rest. From now on you can turn the day here, to any of its hours.','Only the sixth hollow stays dark. No shadow ever falls on it.'],small:g?.fresh?reward(R.LAST):'',buttons:[['on','Ride on'],['page','Turn the day']]}),900);});};
  const d=R.toHour(day(),.185);if(d>0)startRest(d,'The five hours are home',()=>{feast&&go();});else go();}
 /* ---- the sixth hour ---- comes from the old mine, and belongs into the dark hollow */
 const SIX=[R.HOLLOWS[5][0],.838,R.HOLLOWS[5][1]];let six=null,sixFly=0;
 function sixth(d){const m=G.oldMine?.kept?.();if(!m?.star)return;if(!six){six=starMark(T);six.visible=false;art.table.g.add(six);}if(m.night){if(!sixFly){six.position.set(...SIX);six.scale.setScalar(1);six.visible=d<70;}}else if(rec.whole&&d<9&&!sixFly&&!ui.on&&!rest&&!feast&&!wakes)sixFly=1e-4;}
 function sixTick(dt){if(!sixFly)return;sixFly+=dt;const k=clamp(sixFly/1.6,0,1),e=soft(k);v.set(P.pos.x-home.x,1.7+ground(P.pos.x,P.pos.z)+(P.y||0)-art.table.g.position.y,P.pos.z-home.z);w.set(...SIX);six.visible=true;six.position.lerpVectors(v,w,e);six.position.y+=Math.sin(k*Math.PI)*1.3;six.rotation.set(0,(1-e)*11,0);six.scale.setScalar(mix(.7,1,e));
  if(k>=1){sixFly=0;sound.bell(293.66,1);sound.bell(587.33,.4,.3);G.oldMine.placed();ui.show({pic:svgOf('home','scCut'),awake:true,title:'All six hours are home',lines:['The dark hollow is not dark any more. Turn the day here to the Hour of Stars, and the whole sky will come out for you.'],buttons:[['on','Ride on'],['page','Turn the day']]});}}
 /* ---- every moment ---- */
 function lookRound(){
  near=null;let best=1e9;for(const q of art.sets){const d=dist(q.s.x,q.s.z),b=dist(q.at.x,q.at.z),n=Math.min(d,b);q.near.visible=d<48;q.far.visible=!q.near.visible&&d<430;q.slab.visible=b<150;if(n<95&&!q.dressed)art.dress(q,rec.found[q.s.id]===1?'home':rec.found[q.s.id]||null);if(n<best){best=n;near=q;}}
  if(best>95)near=null;const d=dist(home.x,home.z);home_=d;art.table.near.visible=d<42;art.table.far.visible=!art.table.near.visible&&d<300;if(d<70&&!art.table.dressed)art.dressTable();
  for(const q of art.sets)if(placed.has(q.s.id)&&!flights.some(f=>f.q===q)&&wakes?.q!==q){if(d<70)seat(q);else q.mark.visible=false;}
  if(d<9&&!wakes&&!rest&&!ui.on)bringHome();if(d<9&&placed.size===5&&!rec.whole&&!flights.length&&!ui.on)celebrate();sixth(d);}
 const lightNow=()=>1-.92*clamp((globalThis._weather?.grey||0)*1.1+(globalThis._weather?.rain||0),0,1);
 function tick(dt){
  t+=dt;look-=dt;if(look<=0){look=.3;lookRound();}sixTick(dt);let d=day();
  if(rest){const s=R.restStep(rest.left,rest.all-rest.left,dt);rest.left-=s;d=((d+s-dt/DAY)%1+1)%1;put(d);if(feast?.run)for(const h of R.HOURS)if(!feast.rung.has(h.id)&&d>=h.day&&d<h.day+.1){feast.rung.add(h.id);sound.bell(TONE[h.id],1);const q=art.sets.find(q=>q.s.hour===h.id);art.table.u.scGlow.value=1.2;if(q)q.pulse=1;}if(busy())stopRest(true);else if(rest.left<=1e-5)stopRest(false);}
  way=-99;
  if(near){way=R.wayOf(near.s,near.at,ground,d);
   if(!rest&&Math.abs(way)<14&&!busy()&&Math.min(dist(near.s.x,near.s.z),dist(near.at.x,near.at.z))<75){const run=(R.wayOf(near.s,near.at,ground,d+.0004)-way)/(.0004*DAY),p=R.pace(way,run);if(p<1){d=((d-dt/DAY*(1-p))%1+1)%1;put(d);}clearSky();}
   const k=R.glow(d)*lightNow(),b=R.spotOf(near.s,ground,d);if(b&&k>.004){v.set(b.x,ground(b.x,b.z)+(Math.abs(way)<1.2?.08:0),b.z);const u=near.u.scSpot.value;w.copy(v);near.slab.worldToLocal(w);u.set(w.x,w.z,k);v.y+=.03;art.beam.set(near.eye,v,k,t,near.slab.quaternion);}else{art.beam.hide();near.u.scSpot.value.z=0;}
   const close=dist(near.at.x,near.at.z),lit=R.lit(way)&&k>.15;sound.shine(k>.1&&!wakes?clamp(1-Math.abs(way)/9,0,1)*clamp(1-close/40,0,1):0);
   if(!near.awake&&lit&&!wakes&&!rest&&!busy()&&close<R.NEAR&&(P.y||0)<2.2){hold+=dt;near.u.scGlow.value=.7*clamp(hold/.9,0,1);if(hold>.9){hold=0;wake(near);}}else if(!wakes){hold=0;const g=near.awake?.10+.75*(lit?1:0)*k:lit?.28:0;near.u.scGlow.value+=(g-near.u.scGlow.value)*(1-Math.exp(-dt*2));}
  }else{art.beam.hide();sound.shine(0);}
  if(wakes)wakeTick(dt);if(flights.length)flyTick(dt);
  // the pin's shadow touches an hour: one soft stroke for whoever stands by
  if(home_<34){const u=art.table.u;u.scGlow.value+=((rec.whole?.10:0)-u.scGlow.value)*(1-Math.exp(-dt*.8));const h=R.hourNow(d),on=h&&Math.abs(h.day-d)<.004?h.id:null;if(on&&on!==rung&&!rest){const q=art.sets.find(q=>q.s.hour===on);if(q&&placed.has(q.s.id)){sound.bell(TONE[on],.45*clamp(1-home_/34,0,1)+.1);q.pulse=1;}}rung=on;let e=0;for(const q of art.sets)if(q.pulse>0){q.pulse=Math.max(0,q.pulse-dt*.7);e=Math.max(e,q.pulse);}if(!wakes)art.marks[0].material.emissiveIntensity=e*.9;}
  // from far off the eye is a spark in the evening
  {const g=art.glint;let best=0;if(Math.abs(d-R.LIGHT_AT)<.055){const e=soft(clamp((.055-Math.abs(d-R.LIGHT_AT))/.03,0,1))*lightNow(),s=R.sunAt(d);for(const q of art.sets){v.copy(q.eye).sub(G.camera.position);const l=v.length();if(l<9||l>420)continue;v.divideScalar(l);const f=v.x*Math.sin(R.FACE)+v.z*Math.cos(R.FACE),a=v.x*s.x+v.y*s.y+v.z*s.z,k=e*(clamp((f-.35)/.4,0,1)*.55*clamp((l-9)/25,0,1)+clamp((a-.985)/.013,0,1)*.9);if(k>best){best=k;g.position.copy(q.eye);g.scale.setScalar(clamp(l*.034,.8,9)*(1+.06*Math.sin(t*2.3)));}}}
   g.visible=best>.01;g.material.opacity=best;}
 }
 /* what the rider is asked for beside a stone, a slab, the table */
 for(const q of art.sets){W.addThing({kind:'shadowstone',id:'stone-'+q.s.id,x:q.s.x,z:q.s.z,g:null,reach:5.2,label:()=>rest||wakes?'':'Look at the tall stone (E)',use:()=>{near=q;way=R.wayOf(q.s,q.at,ground,day());stoneCard(q);}});
  W.addThing({kind:'shadowslab',id:'slab-'+q.s.id,x:q.at.x,z:q.at.z,g:null,reach:2.6,label:()=>rest||wakes?'':'Look at the slab (E)',use:()=>slabCard(q)});}
 W.addThing({kind:'shadowclock',id:'shadowclock',x:home.x,z:home.z,g:null,reach:4.6,label:()=>rest||flights.length?'':'Look at the old clock (E)',use:()=>onPage?.()});
 lookRound();
 return {art,ui,sound,tick,wake:id=>{const q=art.sets.find(q=>q.s.id===id);return q?wake(q):false;},
  /** turn the day at the clock: only for somebody who stands beside it */
  turn(id){const h=id==='stars'?G.oldMine?.kept?.().night&&G.oldMine.NIGHT:R.hourOf(id);if(!h||!rec.whole||home_>14)return false;const d=R.toHour(day(),h.day);return d>0?startRest(d,h.name,()=>sound.bell(TONE[id]||293.66,1)):(sound.bell(TONE[id]||293.66,1),true);},
  rest:id=>{const q=art.sets.find(q=>q.s.id===id)||near;if(!q)return false;return startRest(R.toEvening(day(),q.rested),'You rest, and the day goes by');},stopRest:()=>stopRest(true),refresh(){rec=kept();},
  key(){if(ui.on){ui.hide();return true;}if(rest){stopRest(true);return true;}return false;},hush(){sound.stop();},
  get beside(){return home_<14;},get resting(){return !!rest;},get state(){return {near:near?.s.id||null,way:+way.toFixed(2),lit:R.lit(way),found:Object.keys(rec.found).length,whole:!!rec.whole,resting:!!rest,waking:!!wakes,card:ui.on,home:+home_.toFixed(1),placed:placed.size,beam:art.beam.mesh.visible};}};
}
