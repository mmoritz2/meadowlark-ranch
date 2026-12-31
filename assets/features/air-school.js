/* The flying school: rings of light, warm winds, soft landings. For every horse and dragon with wings.
 * This file only holds the doors; the air, the pictures and the eight flights are fetched when somebody asks for them. */
export const id='air-school';
export function install(G){
 const $=G.$,P=G.horse.player;let kit=null,loading=null,page=null,hud=null,F=null,current=null,ours=false;
 const load=()=>kit?Promise.resolve(kit):loading||(loading=Promise.all([import('../air-school-rules.mjs?v=sky-flights-1'),import('../air-school-courses.mjs?v=sky-flights-1'),import('../air-school/flight.mjs?v=sky-flights-1'),import('../air-school/hud.mjs?v=sky-flights-1'),import('../sky-herd.mjs?v=sky-flights-1'),import('../air-school/bodies.mjs?v=sky-flights-1'),import('../air-school/sky.mjs?v=1')]).then(([rules,valley,flight,h,sky,bodies,up])=>{
  const high=up.createSkySchool(G,{herd:(plan,breeds)=>flight.createHerdFlight(G,sky,plan,{nearBody:bodies.nearBodies(G,{breeds})})}),courses={COURSES:[...valley.COURSES,...high.COURSES],courseOf:id=>valley.courseOf(id)||high.courseOf(id),flightOf:(id,g)=>valley.flightOf(id,g)||high.flightOf(id,g)};
  F=flight.createFlights(G,{calmMotion:calm,taught,hud:{begin:f=>hud.begin(f),phase:(p,f)=>hud.phase(p,f),say:t=>hud.say(t),update:(...a)=>hud.update(...a),result:f=>hud.result(f),end:()=>hud.end()}});
  hud=h.createHud(G,{flights:()=>F,onStop:()=>stop('stopped'),onAgain:()=>again(),onNext:()=>{const n=nextOf(current?.id);F.close();if(n)start(n.id,current.grade);},onDone:()=>F.close(),
   name:f=>f.kind==='course'?courses.courseOf(f.id)?.name||'Flying school':'Flying school',hint:(f,short)=>short?'Whenever you are ready':f.kind==='course'?courses.courseOf(f.id)?.tip||'':'Hold Wings to climb. Let go and she glides.'});
  api.COURSES=courses.COURSES;return kit={rules,courses,sky,flight,bodies,high};}).catch(e=>{loading=null;console.error('air school',e);G.toast('The flying school did not open. Please try again.');throw e;}));
 const calm=()=>!!(G.save.fresh()?.a11y?.motion)||matchMedia('(prefers-reduced-motion: reduce)').matches;
 G.save.ensure(s=>{const a=s.airSchool&&typeof s.airSchool==='object'?s.airSchool:(s.airSchool={});a.v=a.v||1;a.best=a.best||{};a.taught=a.taught||{glide:0,lift:0,land:0};});
 const taughtNow={};function taught(k){if(taughtNow[k])return;taughtNow[k]=1;if(!G.save.fresh()?.airSchool?.taught?.[k])G.save.sync(s=>{s.airSchool.taught[k]=1;});}

 const winged=()=>{const h=G.horse.ridden();return !!(h&&h.wings);};
 const anyWings=s=>(s?.horses||[]).some(h=>h&&h.wings)||winged();
 const shown=()=>{const s=G.save.fresh();return anyWings(s)||!!s?.foalTale?.done;};
 /* '' when she can fly now, or one short reason. */
 function why(cid){
  if(!winged())return 'Only a horse with wings can fly this.';
  if(P.onFoot||G.onFoot?.on)return 'Sit on your horse first.';
  if(G.course.get())return 'Finish your event first.';
  if(G.course.drillActive?.())return 'Finish your lesson first.';
  if(G.trail?.ride)return 'Finish your trail ride first.';
  if(G.rescueRide?.snapshot?.().active)return 'Bring the horse home first.';
  if(G.roundup?.state?.().active)return 'Finish the roundup first.';
  if(G.worldPkg?.vehicle?.())return 'Finish your balloon or ferry ride first.';
  if(G.photoPause||G.cam?.isFree?.())return 'Close the camera first.';
  if(G.renderer?.xr?.isPresenting)return 'Take the headset off to fly here.';
  const c=cid&&kit?.courses.courseOf(cid);
  if(c?.sky)return kit.high.why();
  if(c)for(const q of [c.start,c.land,...c.path.map(([x,z])=>({x,z}))]){const l=G.worldPkg?.lockedRegionsAt?.(q.x,q.z);if(l?.length)return G.worldPkg.lockText?.(l[0]).replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').trim()||'This place opens later.';}
  return '';
 }
 const nextOf=cid=>{const L=kit?.courses.COURSES||[],i=L.findIndex(c=>c.id===cid);return i>=0&&i<L.length-1&&!why(L[i+1].id)?L[i+1]:null;};
 function start(cid,grade='easy'){
  if(!kit){load().then(()=>start(cid,grade)).catch(()=>{});return true;}
  const plan=kit.courses.flightOf(cid,grade),no=plan?F.view()&&F.view().phase==='air'?'Land first.':why(cid):'There is no such flight.';if(no){G.toast(no);return false;}
  F.close();G.hidePanels();G.riding?.releaseAll();if(plan.sky)return up(plan);const s=plan.start;P.pos.set(s.x,0,s.z);P.heading=s.heading;P.speed=0;P.y=0;P.vy=0;P.flying=false;P.landing=false;P.stam=1;G.followCam?.reset?.();current={id:cid,grade};
  go(plan,plan.herd?kit.flight.createHerdFlight(G,kit.sky,plan,{nearBody:kit.bodies.nearBodies(G)}):null);return true;
 }
 /* Above the clouds the start is a long way up: first the way there, then the flight. */
 let rising=false;
 function up(plan){if(rising)return false;rising=true;current={id:plan.id,grade:plan.grade};kit.high.bring(plan).then(there=>{rising=false;if(!there||why(plan.id)||F.flight)return;kit.high.late(plan.late);go(plan,plan.herd?kit.high.herd(plan):null);}).catch(e=>{rising=false;console.error('air school',e);});return true;}
 function go(plan,herd){
  const {id:cid,grade}=plan;F.begin({kind:'course',id:cid,grade,mode:'fly',rings:plan.herd?[]:plan.rings,lifts:plan.lifts,land:plan.land,help:plan.help,herd,stay:true,onEnd:r=>{if(plan.late)kit.high.late(false);if(r.done)finish(r);}});
 }
 const again=()=>{const c=current;F.close();if(c)start(c.id,c.grade);};
 function finish(){
  const f=F.flight,r=f.result,{rules}=kit;r.feathers=rules.flightFeathers({rings:r.rings,of:r.of,landing:r});if(r.rings===r.of&&r.feathers===3)r.line=(f.herd?'You flew with the herd, and ':'Every ring, and ')+(r.sink<1?'soft as a feather.':'a lovely landing.');let res=null,gift='';
  G.save.sync(s=>{res=rules.recordFlight(s,{id:f.id,grade:f.grade,feathers:r.feathers,rings:r.rings,of:r.of,soft:r.soft});if(res.pay)G.money.payReward(s,res.pay);if(kit.high.courseOf(f.id))gift=kit.high.gift(s);});
  G.money.refreshWallet?.();if(res.ribbon||gift)G.sChime?.();
  f.paid={coins:res.pay?.c||0,ribbon:res.ribbon?rules.gradeOf(f.grade).ribbon:'',next:nextOf(f.id)?.name||'',gift};
 }
 function stop(reason='stopped'){return !!F?.stop(reason);}

 /* A short lesson for the tale: no clock, no way to fail. The controller answers at once, also while the air is still
  * being fetched. */
 function lesson(spec={}){
  if(why()||active())return null;let over=false,mine=null;const early=reason=>{if(over)return;over=true;try{spec.onEnd?.({done:false,reason,score:null});}catch(e){console.error(e);}};
  const go=()=>{if(over)return;const herd=spec.herd?kit.flight.herdPartner(spec.herd,G):null;mine=F.begin({...spec,kind:'lesson',mode:spec.kind==='glide'?'glide':'fly',help:spec.help??1,quiet:spec.quiet!==false,herd,mate:spec.mate||null,stay:false,onEnd(r){over=true;spec.onEnd?.(r);}});};
  if(kit)go();else load().then(go).catch(()=>early('not loaded'));
  return{stop(reason='stopped'){if(over)return;if(mine&&F.flight===mine)F.stop(reason);else early(reason);},takeOff:()=>!!(mine&&F.flight===mine&&F.takeOff()),snapshot:()=>mine&&F.flight===mine?F.view():{kind:'lesson',id:spec.id,phase:over?'over':'loading',ring:0,rings:spec.rings?.length||0},get over(){return over;}};
 }
 const active=()=>{const v=F?.view();if(!v||v.phase==='down'&&F.flight?.ended)return null;const{kind,ring,rings,t,alt,gliding,landed}=v;return{kind,id:v.id,ring,rings,t,alt,gliding,landed};};

 const api=G.airSchool={COURSES:[],open(part){load().then(async k=>{if(!page)page=(await import('../air-school/page.mjs?v=sky-flights-1')).createPage(G,{why,start,sky:kit.high.COURSES,ready:()=>!active()});page.open(part);}).catch(()=>{});return true;},
  ready:()=>load().then(()=>true),why,start,lesson,active,stop,
  lifts:{add(l){let r=null,gone=false;const go=()=>{if(!gone)r=F.lifts.add(l);};if(kit)go();else load().then(go).catch(()=>{});return{remove(){gone=true;r?.remove();}};},at:(x,z,y)=>F?F.lifts.at(x,z,y):0},
  shadow:{show(on){if(kit)F.shadow(on);else if(on)load().then(()=>F.shadow(true)).catch(()=>{});}},score:l=>kit?kit.rules.score(l):null,inspect:()=>F?{...F.view(),art:F.art(),press:F.press}:null,get kit(){return kit;},get flights(){return F;}};

 G.on('ride',(R,dt)=>{if(F?.flight)F.ride(R,dt);});
 G.on('tick',(dt,t)=>{if(F?.busy())F.tick(dt,t);tile();});
 const gate=what=>{if(what==='flight'||!active())return;G.toast('You are flying. Land first, or press Stop flying.');return true;};
 G.on('activityGate',gate);G.on('courseGate',gate);G.on('travelGate',()=>gate('travel'));
 G.on('escape',()=>{if(hud?.card){F.close();return true;}});
 G.on('key',e=>{if(hud?.card&&e.code==='Enter'&&!e.repeat){again();return true;}if(e.code==='KeyF'&&F?.flight){if(e.repeat)return true;if(F.flight.phase==='air'){F.landNow();return true;}}});
 $('flyBtn')?.addEventListener('click',e=>{if(F?.flight?.phase==='air'&&P.flying){e.stopImmediatePropagation();e.preventDefault();F.landNow();}},true);
 G.on('state',o=>{const a=F?.view();o.airSchool=a?{kind:a.kind,id:a.id,phase:a.phase,ring:a.ring,rings:a.rings,alt:a.alt,score:a.score}:null;});
 // One tile in the menu, once there are wings in the stable.
 let looked=0,b=null;function tile(){const n=performance.now();if(n-looked<2500)return;looked=n;const on=shown();if(!b&&on){const T=$('seTiles');if(!T)return;b=document.createElement('button');b.type='button';b.id='airSchoolBtn';b.dataset.semT='Flying school';b.dataset.semS='Rings of light over the valley';b.setAttribute('aria-label','Flying school');
   b.innerHTML='<span class="sem-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="30" cy="19" r="12.5" fill="none" stroke="#c98f2d" stroke-width="2.6"/><path d="M6 33C8 22 18 15 34 14c-2 4-4 6-7 7l5 0c-3 4-6 5-10 6l4 0c-4 4-12 7-20 6Z" fill="#fffdf8" stroke="#416951" stroke-width="2.4" stroke-linejoin="round"/></svg></span><span class="sem-title">Flying school</span><span class="sem-description">Rings of light over the valley</span><span class="sem-arrow" aria-hidden="true">\u203A</span>';b.onclick=()=>api.open();T.appendChild(b);}
  else if(b)b.style.display=on?'':'none';}
}
