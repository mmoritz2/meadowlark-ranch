/* Steady Now: a frightened horse runs round the valley. You ride up beside it, breathe with it until it stands, lay a rope
   round its neck, find out from what it wears whose it is, and lead it home. It cannot be lost; only hearts can. */
import * as R from './steady-now.mjs?v=1';
import {HORSES,PEOPLE,HOME,WORDS,draw as pick,faces} from './steady-cast.mjs?v=1';
import {RING,STARTS,ring as measure} from './steady-way.mjs?v=1';
import {createUI} from './ui.js?v=steady-now-1';
import {createSteadyUI,signHearts} from './steady-ui.js?v=1';
import {createRope} from './steady-rope.js?v=1';
import {createLook} from './steady-look.js?v=1';
import {createGuide,clearLine} from './way-finder.mjs?v=1';
import {runAlong} from '../side-by-side.mjs?v=side-by-side-1';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(dt,k)=>1-Math.exp(-dt*k);
const LEAD={side:2.05,back:1.5,behind:4.6,wide:1.35},HOLD=.75,FACES=new URL('./faces.webp?v=1',import.meta.url).href;
export async function createSteadyRide({G,onDone,onCard,random=Math.random}){
 const T=G.THREE,W=G.world,P=G.horse.player,H=G.horse,ground=W.groundH,way=measure(RING),touch=()=>document.body.classList.contains('touch');
 const ui=createUI({G,onStop:()=>stop(),onCard}),air=createSteadyUI({G,onChoose:id=>choose(id),faces:FACES}),rope=createRope({THREE:T,scene:G.scene}),look=createLook({G}),spot=new T.Vector3(),
  /* room for a horse: no wall and no tree, and nothing else that would hold it, a flower bed or a well */
  free=(x,z)=>{if(G.worldPkg?.open&&!G.worldPkg.open(x,z))return false;const S=G.world?.solidWorld;if(!S)return true;const y=G.world.groundH(x,z);spot.set(x,0,z);S.resolve(spot,{bottom:y+.38,top:y+2.65,radius:.55,previous:{x,z}});return Math.hypot(spot.x-x,spot.z-z)<.02;},guide=createGuide(free);
 let S=null,clock=0,had=[];const hand=new T.Vector3(),head=new T.Vector3(),one=l=>l[Math.floor(random()*l.length)%l.length];new Image().src=FACES;
 /* ---- sounds: only air ---- */
 let noise=null;function breathe(inn,sec,loud=1){const A=G.audio,ac=A?.ctx?.(),v=A?.muted?.()?0:A?.vol?.()??1;if(!ac||!v||ac.state!=='running')return;try{if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;s.loop=true;f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(inn?420:820,t);f.frequency.exponentialRampToValueAtTime(inn?900:300,t+sec);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime((inn?.05:.075)*v*loud,t+sec*(inn?.6:.22));g.gain.exponentialRampToValueAtTime(.0001,t+sec);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t);s.stop(t+sec+.05);}catch(e){}}
 const snort=()=>{breathe(false,.35,2.2);G.beep?.(190,120,.16,'triangle',.05);};
 /* ---- the way, in the direction in which it runs ---- */
 const lineOf=(s0,back)=>back?{at:(s,side=0)=>{const q=way.at(s0-s,-side);return {x:q.x,z:q.z,yaw:q.yaw+Math.PI};},near:(x,z,from)=>{const q=way.near(x,z,s0-from);return {s:s0-q.s,side:-q.side};}}:{at:(s,side=0)=>way.at(s0+s,side),near:(x,z,from)=>{const q=way.near(x,z,s0+from);return {s:q.s-s0,side:q.side};}};
 /* ---- the other horse ---- */
 async function bring(now,h,at){
  const row=(G.tables.BREEDS3||[]).find(b=>b[0]===h.breed),colors={body:row?.[5]||'#7a5636',mane:row?.[6]||'#2b2018'};await H.breedModels?.load?.(h.breed)?.catch?.(()=>{});if(S!==now)return;
  const parts=H.makeHorse({colors,seed:h.seed,breed:h.breed}),e=now.e={parts,pos:new T.Vector3(at.x,0,at.z),heading:at.yaw,phase:0,sp:0,wsp:0,rest:0,colors,dress(){H.dressWithRig(e,parts,colors,{breed:h.breed,seed:h.seed});}};
  parts.group.name='Steady now | '+h.name;parts.group.visible=false;parts.group.position.set(at.x,ground(at.x,at.z),at.z);parts.group.rotation.y=at.yaw;G.scene.add(parts.group);
  for(let i=0;i<240&&S===now;i++){e.dress();if(e.rig?.skin&&e.rig.ready!==false)break;await new Promise(r=>setTimeout(r,50));}if(S!==now||!e.rig?.skin)return;
  G.anim.tickRig(e,.001,.016,clock,0);wear(e,h.acc);await Promise.resolve(G.programWarmup?.soon?.(parts.group,6000,{files:true})).catch(()=>{});
 }
 const wear=(e,acc)=>{try{G.mastery?.applyLook?.(e.rig,e.parts.group,{id:-7001,breed:S?.h.breed,colors:e.colors,acc},true);}catch(x){console.warn('steady now, what it wears',x);}};
 function away(e){if(!e)return;try{if(e.rig)G.mastery?.applyLook?.(e.rig,e.parts.group,{id:-7001,breed:'',colors:e.colors,acc:{}},true);}catch(x){}G.scene.remove(e.parts.group);try{if(e.rig)G.ranchSys?.disposeHorseEnt?.(e);}catch(x){}}
 const show=(e,sp,dt)=>{const g=e.parts.group;e.dress();g.position.set(e.pos.x,ground(e.pos.x,e.pos.z),e.pos.z);g.rotation.y=e.heading;e.phase+=dt*(sp<.2?.9:sp<3?1.6:7.5);if(e.rig)G.anim.tickRig(e,sp>.05?sp:.001,dt,clock,0);};
 /** where the rider is, seen from the other horse: x to its left, z ahead of it */
 const seen=()=>{const e=S.e,dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,s=Math.sin(e.heading),c=Math.cos(e.heading);return {x:dx*c-dz*s,z:dx*s+dz*c};};
 /* ---- a ride ---- */
 function start({mode='shy',back=false,turn=0}={}){
  drop();if(!G.mastery?.applyLook||!H.makeHorse||!H.dressWithRig)return 'This ride is resting today.';
  G.riding?.releaseAll?.();const mine=H.ridden?.()?.breed,owner=pick(random,had.concat(Object.keys(HORSES).filter(k=>HORSES[k].breed===mine)));had.push(owner);if(had.length>6)had.shift();   // nobody again who was here in the last six rides
  const h=HORSES[owner],line=lineOf(STARTS[turn%STARTS.length],back),p=line.at(0,-1.4),q=line.at(17,1.1);
  P.pos.set(p.x,0,p.z);P.heading=p.yaw;P.speed=0;P.y=0;P.vy=0;P.stam=1;P.boostT=0;G.followCam?.reset?.();
  const now=S={phase:'wait',mode,back,owner,h,line,s:17,off:1.1,t:0,wait:.4,top:8.6,press:false,steady:R.createSteady({mode,random}),shyT:4+random()*3,spooks:0,list:faces(owner,random),no:[],clues:[h.look,h.smell],asked:0,hold:0,ready:false};
  G.riding?.lock?.('steady-now',true);document.body.classList.add('rd-calm');ui.riding(true);ui.sign({name:WORDS.runaway,how:WORDS.loading,here:true});
  bring(now,h,q).catch(e=>console.error('steady now',e)).then(()=>{if(S!==now)return;if(!now.e?.rig?.skin){drop();G.toast?.('This horse could not be fetched. Please try again in a little while.');return;}now.e.parts.group.visible=true;now.ready=true;});return '';
 }
 const hearts=()=>ui.picture('h'+S.steady.state.hearts,signHearts(S.steady.state.hearts));
 function said(ev){
  if(!ev)return;const e=S.e;
  if(ev.begin){ui.note(WORDS.begin(touch()),{sec:4.2});}
  if(ev.fright){S.spooks++;snort();for(let i=0;i<8;i++)W.puffDust?.(e.pos.x+(random()-.5)*1.2,ground(e.pos.x,e.pos.z)+.2+random()*.3,e.pos.z+(random()-.5)*1.2,{size:1.1+random(),opacity:.5});ui.note(WORDS.fright[ev.fright],{sec:3.2});G.run?.('rideDayBump','steady',ev.fright);}
  if(ev.lost)ui.note(WORDS.lost,{sec:2});if(ev.again)ui.note(one(WORDS.again),{sec:2.8});
  if(ev.slower){air.pop();G.sChime?.();ui.note(WORDS.slower[ev.slower],{sec:3});}
  if((ev.turn||ev.begin||ev.again||ev.slower)&&S.steady.state.on){const st=S.steady.state,b=R.breath(st.gait,S.mode),inn=ev.turn!=='out';breathe(inn,inn?b.in:b.out);if(!inn)steam();}
 }
 /** a little breath in the cold air before both noses */
 function steam(){for(const [r,yaw] of [[S.e.rig,S.e.heading],[H.RIG?.(),P.heading]]){const b=r?.bones?.find(b=>/^head/.test(b.name))||r?.skin?.skeleton?.bones.find(b=>/^head/.test(b.name));if(!b)continue;b.getWorldPosition(head);for(let i=0;i<2;i++)W.puffDust?.(head.x+Math.sin(yaw)*(.5+i*.16),head.y-.32,head.z+Math.cos(yaw)*(.5+i*.16),{size:.42+i*.2,opacity:.34,snow:true});}}
 /* ---- it runs ---- */
 function run(dt){
  const e=S.e,st=S.steady.state,me=seen(),far=Math.hypot(me.x,me.z);S.place=me;
  said(S.steady.step(dt,{x:me.x,z:me.z,v:P.speed,own:e.sp,hold:S.press||air.held}));
  if(S.mode==='wild'&&st.on&&(S.shyT-=dt)<=0){S.shyT=6+random()*5;if(S.steady.shy()){snort();ui.note(one(WORDS.shy),{sec:2.4});}}
  /* it looks round for company: whoever is far behind is waited for */
  let want=R.speeds(S.top)[st.gait]+(st.bolt>0?1.5:0);if(me.z<-13)want=Math.min(want,me.z<-32?0:clamp(6.4+(me.z+13)*.26,1.6,want));
  e.sp+=(want-e.sp)*ease(dt,want<e.sp?1.15:1.5);if(want===0&&e.sp<.12)e.sp=0;
  const side=me.x>0?-1.25:1.25;if(far<14)S.off+=(side-S.off)*ease(dt,.5);
  if(e.sp>0){const q=S.line.at(S.s+4.5+e.sp*.55,S.off);W.steer(e,q.x,q.z,dt,e.sp,{stop:.05,base:99,turn:3,pad:.7});S.s=S.line.near(e.pos.x,e.pos.z,S.s).s;}
  /* two horses side by side like to keep together: without a strong hand on the reins yours turns with it */
  const place=st.place;if(place==='beside'&&P.speed>1.5&&Math.abs(P.turnSm||0)<.3&&!P.onFoot){const to=e.heading-Math.sign(me.x)*clamp((Math.abs(me.x)-2.35)*.16,-.22,.22);P.heading+=wrap(to-P.heading)*ease(dt,2.2);}
  if(st.phase==='rope'){S.phase='rope';S.hold=0;return;}
  const talk=place==='front'?WORDS.front:place==='heels'?WORDS.heels:place==='beside'?({gallop:'It gallops',canter:'It canters',trot:'It trots',walk:'It walks'})[R.GAITS[st.gait]]:far>9?Math.round(far)+' m':WORDS.beside;
  ui.sign({name:WORDS.runaway,how:talk,here:place==='beside',turn:wrap(Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)-P.heading)});hearts();
  if(st.on){const inn=st.part==='in',hold=S.press||air.held;air.ring({k:st.k,text:inn?WORDS.hold:WORDS.go,good:hold===inn,part:st.good/4});}
  else air.ring(far<16?{k:.22+.06*Math.sin(clock*2),text:WORDS.ride,far:true,part:st.good/4}:null);
 }
 /* ---- it stands: the rope ---- */
 function catchIt(dt){
  const e=S.e,me=seen(),d=Math.hypot(me.x,me.z),hold=S.press||air.held,near=d<3.7&&Math.abs(P.speed)<1.2;e.sp=Math.max(0,e.sp-dt*1.4);
  S.hold=near&&hold?S.hold+dt:Math.max(0,S.hold-dt*2);air.ring({k:near?.45+.55*Math.min(1,S.hold/HOLD):.2,text:near?WORDS.rope:WORDS.nearer,good:near&&hold,far:!near,part:S.hold/HOLD});
  ui.sign({name:WORDS.runaway,how:near?WORDS.take(touch()):'Ride up to it slowly',here:near,turn:wrap(Math.atan2(e.pos.x-P.pos.x,e.pos.z-P.pos.z)-P.heading)});hearts();
  if(S.hold<HOLD)return;S.steady.rope();air.ring(null);let ok=false;try{const w=G.boutique.wearKit();ok=rope.tie(w.frame(e.rig),w.ring);}catch(x){console.warn('steady now, rope',x);}S.roped=ok;G.sCoin?.();ui.note(WORDS.roped,{sec:2.2});S.phase='look';S.wait=1.5;
 }
 /** a mane falls to the left, and so does what is braided into it: then the rider waits on the other side while one looks */
 function makeRoom(){
  const e=S.e,me=seen();if(!S.h.acc.mane||me.x<0||P.onFoot)return;const c=Math.cos(e.heading),s=Math.sin(e.heading),x=e.pos.x-c*me.x+s*me.z,z=e.pos.z+s*me.x+c*me.z,open=G.worldPkg?.open;
  for(const k of [0,1.4,-1.4])if(open&&!open(x+Math.sin(P.heading)*k,z+Math.cos(P.heading)*k))return;P.pos.x=x;P.pos.z=z;P.speed=0;
 }
 function ask(){S.phase='who';makeRoom();G.riding?.lock?.('steady-now',true);ui.sign(null);ui.hush();air.who({clues:S.clues,list:S.list,no:S.no});look.on(S.e,null,()=>air.whoEl,!!S.h.acc.mane);}
 function choose(id){if(S?.phase!=='who')return;S.goal=id;air.who(null);look.off();S.phase='lead';G.riding?.lock?.('steady-now',false);const g=person(id);guide.to(g.x,g.z);ui.note(WORDS.lead,{sec:3});}
 const person=id=>{const q=W.npcList?.find(n=>n.def.id===id),p=q?.g?.position;return p?{x:p.x,z:p.z,y:p.y}:{x:HOME[id][0],z:HOME[id][1],y:ground(...HOME[id])};};
 /* ---- it comes along ---- */
 function follow(dt){
  const e=S.e,d=Math.hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z);if(d>16){const s=Math.sin(P.heading),c=Math.cos(P.heading);e.pos.x=P.pos.x-s*4.2;e.pos.z=P.pos.z-c*4.2;e.heading=P.heading;e.flank=null;}
  if(runAlong(e,P,dt,{place:LEAD,free:G.worldPkg?.open})){e.sp=e.wsp;W.pushOut?.(e,.5);return;}
  e.sp=d>3.9?W.steer(e,P.pos.x,P.pos.z,dt,2.2,{stop:3.2,base:.6,gain:.5,turn:3,pad:.6}):Math.max(0,e.sp-dt*3);e.wsp=e.sp;
 }
 function lead(dt){
  follow(dt);const g=person(S.goal),d=Math.hypot(g.x-P.pos.x,g.z-P.pos.z),q=d<4||d<9&&clearLine(free,P.pos.x,P.pos.z,g.x+(P.pos.x-g.x)/d*3.4,g.z+(P.pos.z-g.z)/d*3.4)?{x:g.x,z:g.z,left:d}:guide.tick(P.pos.x,P.pos.z,dt)||{x:g.x,z:g.z,left:d};ui.picture('h'+S.steady.state.hearts,signHearts(S.steady.state.hearts));
  ui.sign({name:'To '+PEOPLE[S.goal][0],how:d<11?WORDS.there:Math.round(q.left)+' m',here:d<4.6,turn:wrap(Math.atan2(q.x-P.pos.x,q.z-P.pos.z)-P.heading)});
  if(d>4.9||Math.abs(P.speed)>1.5)return;const say=(words,sec)=>ui.say({x:g.x,y:g.y+2.05,z:g.z},PEOPLE[S.goal][0],words,sec);
  if(S.goal!==S.owner){S.asked++;S.no.push(S.goal);if(!S.clues.includes(S.h.tip))S.clues.push(S.h.tip);say(one(WORDS.notMine)+' '+S.h.tip,5);S.phase='look';S.wait=3.6;return;}
  say(S.h.thanks[(S.asked+S.spooks)%2],6);S.steady.home();G.sGem?.();S.phase='home';S.wait=4.2;S.at=g;look.on(S.e,g,()=>ui.cardEl);
 }
 /** the last steps to its own person, without a rope */
 function home(dt){
  const e=S.e,g=S.at,dx=e.pos.x-g.x,dz=e.pos.z-g.z,d=Math.hypot(dx,dz)||1;if(rope.on&&S.wait<2.6)rope.untie();
  e.sp=d>1.9?W.steer(e,g.x+dx/d*1.7,g.z+dz/d*1.7,dt,1.3,{stop:.2,base:1.3,gain:0,turn:2.6,pad:.5}):0;if(!e.sp)e.heading+=wrap(Math.atan2(g.x-e.pos.x,g.z-e.pos.z)-e.heading)*ease(dt,2);
  ui.sign({name:S.h.name,how:'is home again',here:true});if((S.wait-=dt)<=0)finish();
 }
 function finish(){
  if(!S||S.phase==='over')return;S.phase='over';ui.sign(null);const n=S.steady.state.hearts;
  S.result={game:'steady',mode:S.mode,back:S.back,hearts:n,wrong:S.asked,horse:S.h.name,owner:S.owner,time:S.t,stars:R.stars(n,S.asked),stamps:R.stamps(n)+(S.mode==='wild'?2:0),home:true};S.result.paid=onDone?.(S.result)||{};
  G.riding?.lock?.('steady-now',true);onCard?.('show',S.result);
 }
 function stop(){if(!S)return false;drop();G.toast?.(WORDS.wait);return true;}
 function drop(){if(!S)return;const c=S;S=null;rope.untie();look.off();document.body.classList.remove('rd-calm');away(c.e);G.riding?.lock?.('steady-now',false);air.clear();ui.clear();look.beside(null);}
 function tick(dt){
  clock+=dt;ui.tick(dt);if(!S||!(dt>0))return;dt=Math.min(.1,dt);if(P.flying){drop();return;}
  if(S.phase==='wait'){S.wait-=dt;if(S.e?.rig)show(S.e,0,dt);if(S.wait>0||!S.ready)return;S.phase='run';S.steady.state.bolt=1.2;G.riding?.lock?.('steady-now',false);snort();ui.note(WORDS.start,{sec:4.4});return;}
  if(G.input?.blocked?.()&&S.phase!=='who'&&S.phase!=='over'){show(S.e,S.e.sp,dt);return;}
  if(S.phase!=='who'&&S.phase!=='over')S.t+=dt;
  if(S.phase==='run')run(dt);else if(S.phase==='rope')catchIt(dt);
  else if(S.phase==='look'){follow(dt);ui.sign(null);if((S.wait-=dt)<=0)ask();}
  else if(S.phase==='who'){S.e.sp=0;}
  else if(S.phase==='lead')lead(dt);else if(S.phase==='home')home(dt);else S.e.sp=0;
  show(S.e,S.e.sp,dt);
 }
 /** the riding itself: no jumps, for the button is the breath; beside the other horse yours keeps its pace, and nobody gallops with a rope */
 function ride(r){
  if(!S)return;if(r.gallop&&r.fwd&&r.target>S.top)S.top=Math.min(r.target,12);S.press=!!r.jump;r.noJump=true;r.drain*=.5;const p=S.phase;
  if(p==='run'&&S.place&&S.steady.state.bolt<=0)r.target=R.together(r.target,S.place,S.e.sp);else if(p==='rope'&&S.e){const me=seen(),d=Math.hypot(me.x,me.z);if(d<9)r.target=Math.min(r.target,d<3.4?.0:1.7);}else if(p==='look'||p==='home')r.target=Math.min(r.target,1.2);else if(p==='lead')r.target=Math.min(r.target,4.7);
 }
 function draw(dt){
  look.beside(S?.e&&['run','rope','look','lead'].includes(S.phase)?S.e:null,dt);
  if(!S||!rope.on)return;const g=P.mesh;if(!g)return;g.updateWorldMatrix?.(true,false);const me=S.e.pos,dx=me.x-P.pos.x,dz=me.z-P.pos.z,s=(dx*Math.cos(P.heading)-dz*Math.sin(P.heading))<0?-1:1,rig=H.RIG?.();
  /* the rider holds it in front of the saddle, on the side where the other horse goes */
  const seat=rig?.nativeRiderHand?.(s)||null;if(seat)hand.copy(seat);else{hand.set(s*.17,(rig?.profile?.saddleHeight||1.42)+.12,.30).applyMatrix4(g.matrixWorld);}
  rope.tick(dt,hand);
 }
 return {start,stop,drop,tick,draw,ride,ui,air,rope,look,guide,choose,camera:look.camera,game:'steady',get on(){return !!S;},get alone(){return S&&{x:-3,z:13};},get entity(){return S?.e||null;},get rules(){return S?.steady||null;},
  get state(){return S&&{game:'steady',phase:S.phase,mode:S.mode,back:S.back,t:S.t,owner:S.owner,goal:S.goal||null,list:[...S.list],no:[...S.no],hearts:S.steady.state.hearts,gait:R.GAITS[S.steady.state.gait],on:S.steady.state.on,part:S.steady.state.part,k:S.steady.state.k,place:S.steady.state.place||null,good:S.steady.state.good,s:S.s,me:S.place||null,sp:S.e?.sp||0,at:S.e?[S.e.pos.x,S.e.pos.z,S.e.heading]:null,result:S.result||null};}};
}
