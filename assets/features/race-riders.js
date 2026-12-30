/* Real riders in the races. The horses you race against used to run without a saddle and without anybody on them. Now each
   of the valley's other ranches sends its own rider on its own horse (assets/race-riders.mjs says who they are): they sit in
   the saddle like everybody else, ride through bends, leave each other and you room, say a word when somebody goes past,
   and ride on for a moment after the finish. events2-disciplines.js keeps the field; it asks here for everything about people. */
import {riderOf,layWay,paceTable,meanSpeed,company,lane,startLane,funnel,holding,ROOM,GATE} from '../race-riders.mjs?v=short-cuts-1';
import {cutLine,daring} from '../race-cuts.mjs?v=1';
import {createHoofContacts,playHoofImpact} from '../riding-feedback.js?v=snow-light-1';
import {smallMemory} from '../small-memory.mjs?v=hair-cuts-1';
export function install(G){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,small=smallMemory(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let crew=null,field=null,out=[],finished=null,clock=0;
 const people=new Map();                                                       // one entry a rider: built once, put away far off between races
 const AWAY=1e7;
 function person(who){
  let e=people.get(who.id);if(!e){const g=new T.Object3D();g.name='Race rider '+who.name;g.position.set(AWAY,0,AWAY);g.visible=false;e={def:{id:who.id,name:who.name},g,ride:true};people.set(who.id,e);}
  return e;
 }
 /* The people of the valley know how to sit on a horse already; these are a small company of their own. */
 function company_(){return crew||=W.npcCharacters?.crew?.({limit:5,buildRadius:3e4,keepRadius:3e4,keep:small?0:4,spread:true})||null;}
 const call=e=>{if(e.g.parent!==G.scene){G.scene.add(e.g);}if(Math.abs(e.g.position.x)>=AWAY)e.g.position.set(P.pos.x,0,P.pos.z);};
 const dismiss=e=>{e.g.visible=false;e.g.position.set(AWAY,0,AWAY);};

 /* ---- before the race ---- Whoever opens a race's card will probably ride it: their people and horses are fetched then. */
 function expect(names){if(!company_())return;const come=new Set((names||[]).map(n=>riderOf(n)?.id));
  for(const [id,e] of people)if(!come.has(id)&&!field?.list.some(g=>g.entry===e)&&!guests.has(id))dismiss(e);      // the small company has room for one race: who was only expected before stays at home
  for(const n of names||[]){const w=riderOf(n);if(!w)continue;call(person(w));H.breedModels?.load?.(w.breed)?.catch?.(()=>{});}waiting=30;}
 let waiting=0;const guests=new Set();

 function lineUp(GH,c,by){
  put(out);out=[];const L=GH.fin+GH.run,gates=GH.cum.slice(0,GH.pts.length),raw=s=>{if(s<0)return [GH.g0[0]+GH.dir[0]*s,GH.g0[1]+GH.dir[1]*s];return by.loop(s);};
  if(!GH.list.length)return;const lap=GH.len,every=l=>{const r=[];for(let k=0;k<GH.laps;k++)for(const s of l)r.push(s+k*lap);return r;};
  const way=layWay({raw,from:-GH.run-32,to:GH.fin+60,fin:GH.fin,gates:every(gates)});field={GH,c,by,way,list:GH.list,every};
  const here=[...GH.list].sort((a,b)=>a.lat-b.lat),k0=(here.length-1)/2;
  GH.list.forEach((g,i)=>{const w=riderOf(g.nm);if(!w)return;
   g.who=w;g.entry=person(w);if(!g.rider){g.rider={g:new T.Object3D()};g.parts.group.add(g.rider.g);}g.v=g.v0??=g.v;g.cut=null;g.home=clamp((here.indexOf(g)-k0)*1.25,-ROOM,ROOM);g.off??=null;g.coolTo=17+4.5*i;g.shape=paceTable(way,-GH.run,GH.fin,w.temper);g.hoofs=createHoofContacts();g.told=0;g.gap=null;g.entry.g.visible=false;call(g.entry);});
  bold(raw,gates,L);field.lies=new Map();company_();talk.rest=.7;talk.count=0;finished=null;
 }
 /* One of them, now and then two, takes the short cut (race-cuts.mjs) and is a little slower everywhere else: it changes the
    race, not the result. */
 function bold(raw,gates,L){
  const {GH,c}=field,cut=G.raceCuts?.of?.(c);if(!cut)return;const wk=G.time.weekKey(),luck=n=>{let h=2166136261;for(const ch of c.ev.id+wk+n+'cut')h=Math.imul(h^ch.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
  const line=cutLine(cut,raw,GH.cum),way=layWay({raw:line.raw,from:-GH.run-32,to:GH.fin+60,fin:GH.fin,gates:[...field.every(gates).filter((s,i)=>i!==cut.skip),...line.at].sort((a,b)=>a-b),fences:line.at});   // in the first round, when there are two
  for(const i of daring(GH.list.map(g=>({name:g.nm,temper:g.who?.temper})),luck)){const g=GH.list[i];if(!g?.who)continue;g.cut={...line,way,jumped:0};g.v*=(L-cut.saves)/L;g.shape=paceTable(way,-GH.run,GH.fin,g.who.temper);}
  // they start on the side where it goes off, so that nobody has to cross in front of anybody
  const spots=GH.list.map(g=>[g.lat,g.home,g.s]).sort((a,b)=>(b[0]-a[0])*cut.side);
  [...GH.list].sort((a,b)=>!!b.cut-!!a.cut||(b.lat-a.lat)*cut.side).forEach((g,i)=>{[g.lat,g.home,g.s]=spots[i];});
 }
 /* How fast: a mean speed that fits this rider's own best time here, spent as their temper likes. */
 function pace(c,GH,rank,luck){const s=G.save?.fresh?.()||{},best=c.mix?c.mix.best*GH.laps:+(s.bestTimes||{})[c.ev.id]||0;return meanSpeed(GH.fin+GH.run,best,rank,luck);}   // with friends it is the caller's best time, the same for everybody
 const frac=(g,GH)=>clamp((g.s+GH.run)/Math.max(1,GH.fin+GH.run),0,1);
 function speed(g,me){
  if(!g.shape||!field)return g.v;const GH=field.GH,f=frac(g,GH);
  return Math.min(12.4,g.v*g.shape(g.s)*(me===null||field.c.mix?.shared?1:company(g.s-me,f)))*(g.held||1);   // with friends nobody waits for anybody: the same race on every screen
 }
 /* Past the finish: out of the gallop, and quietly to a stand some way on, off the track. */
 const coolDown=g=>g.who?clamp(g.v*.92*(1-g.cool/(g.coolTo*.92)),1.3,12):1.5;

 const at=[0,0,0],q=[0,0,0];
 /* What lies on the track: a log across it is jumped, a bale or a log lying along it is ridden round. Measured once. */
 function lying(h){
  let l=field.lies.get(h);if(l)return l;const {way,GH}=field;let d=1e9,s0=0;for(let s=-GH.run;s<=Math.min(GH.fin,GH.len);s+=.5){way.at(s,q);const e=(q[0]-h.x)**2+(q[1]-h.z)**2;if(e<d){d=e;s0=s;}}
  way.at(s0,q);const r=h.g?.rotation.y||0,across=Math.abs(Math.cos(r-q[2]));
  field.lies.set(h,l={s:s0,side:(h.x-q[0])*Math.cos(q[2])-(h.z-q[1])*Math.sin(q[2]),on:d<16,log:!h.bale&&across>.55,half:.35+1.4*across});return l;
 }
 function underway(g,s,near){
  const sp=g.sp||0,cut=g.cut;
  if(cut)for(const at of cut.at){const d=(at-s)/cut.k;if(d>.4&&sp>2.4&&d/sp<.64&&g.rig&&g.rig.heroJumpAge==null&&G.anim.jump(g.rig,{railsS:d/sp})){g.rig.nativeJumpHeightScale=1.08;if(!cut.jumped++&&(g.far??99)<30)say(g,'cut');}}
  for(const h of field.c.hazards||[]){const l=lying(h);if(!l.on)continue;let d=l.s-s;const lap=field.GH.len;while(d<-3&&s+d+lap<=field.GH.fin)d+=lap;if(d<-3||d>14||cut&&s+d>cut.a&&s+d<cut.b)continue;
   if(!l.log){near.push([d>6.4?6.4:d,l.side]);continue;}
   if(d>.4&&sp>2.4&&d/sp<.62&&Math.abs(g.off-l.side)<l.half+.25&&g.rig&&g.rig.heroJumpAge==null&&G.anim.jump(g.rig,{railsS:d/sp}))g.rig.nativeJumpHeightScale=.58;}
 }
 function where(g,dt){
  if(!g.entry||!field)return null;const cut=g.cut,{GH}=field,way=cut?.way||field.way;if(cut&&dt&&!g.done&&g.s>cut.a&&g.s<cut.b)g.s+=(g.sp||0)*dt*(cut.k-1);
  const s=g.s+g.cool;way.at(s,at);
  const [x0,z0,h]=at,want0=startLane(s,GH.run,g.lat,g.home);if(g.off===null||!dt)g.off=want0;
  if(dt){
   let want=want0,wait=0;
   if(s>-GH.run+.3){
    const near=[],beside=(p,firm)=>{const dx=p.x-x0,dz=p.z-z0,a=dx*Math.sin(h)+dz*Math.cos(h),b=dx*Math.cos(h)-dz*Math.sin(h);if(Math.abs(a)<8&&Math.abs(b)<5)near.push([a,b,firm]);};
    for(const o of field.list)if(o!==g&&o.off!==null){const two=cut||o.cut;if(!two||cut===o.cut||s<=two.a||s>=two.b+12){const d=(o.s+o.cool-s)/(cut&&s>cut.a&&s<cut.b?cut.k:1);if(Math.abs(d)<3.4&&s>4)beside(o.parts.group.position);else near.push([d,o.off]);continue;}   // in a bend the metres along the way say little about who is close
     beside(o.parts.group.position);if(s>two.b-24&&s<two.b)near.push([o.s-s,(o.cut?.85:-.85)*two.side]);}      // where the ways part, only what is really there counts; before they meet again each keeps to the side it comes from
    if(!P.onFoot&&!P.flying)beside(P.pos,true);
    for(const p of G.raceTogether?.near?.()||[])beside(p,true);
    if(!g.done)underway(g,s,near);
    const r=s<-1?funnel(s,GH.run):way.room(s);({want,wait}=lane(g.done?(g.home<0?-ROOM:ROOM):s<4?want0:clamp(g.home,-r,r),g.off,near,r,s<-1?GATE:Math.min(r,way.room(s+9))));
   }
   const v=Math.max(.6,Math.min(2.2,(g.sp||0)*.3)),step=clamp(want-g.off,-dt*v,dt*v),was=g.off;g.off+=step;
   g.held=holding(g.held||1,wait,dt,g.owed);g.owed=Math.max(0,(g.owed||0)+(1/g.held-1)*(g.sp||0)*dt);
   const slide=Math.atan2(g.off-was,Math.max(.02,(g.sp||0)*dt));g.lean=(g.lean||0)+(clamp(slide,-.42,.42)*Math.min(1,(g.sp||0)/2)-(g.lean||0))*(1-Math.exp(-dt*5));
  }
  return [x0+Math.cos(h)*g.off,z0-Math.sin(h)*g.off,h+(g.lean||0)];
 }
 const dress=g=>g.who?{saddle:g.who.tack,inTurn:true,keep:[g.rider?.g,g.worldReins?.group]}:null;
 /* The rider goes with the horse. Called when the horse has moved. */
 function sit(g,sp,dt,t){
  g.sp=sp;const e=g.entry;if(!e)return;const p=g.parts.group;p.visible=true;if(g.rig?.heroJumpAge!=null)p.position.y+=g.rig.heroJumpExtra||0;
  if(!g.rig){e.g.visible=false;return;}
  const d=Math.hypot(G.camera.position.x-p.position.x,G.camera.position.z-p.position.z);g.far=d;
  if(d>60&&(g.skip=(g.skip||0)+1)%3){e.g.position.copy(p.position);e.g.rotation.y=p.rotation.y;return;}
  G.anim.seat(g,0);e.g.position.copy(p.position);if(g.rig.heroJumpAge!=null)e.g.position.y-=g.rig.heroJumpExtra||0;
  const sits=G.anim.carry(g,sp,dt,s=>crew?.ride?.(e,s));e.g.visible=!!sits;if(!sits)e.g.rotation.y=p.rotation.y;
  if(d<15&&sp>.3)hoofs(g,sp,dt,d);
 }
 let alt=false;
 function hoofs(g,sp,dt,d){
  const A=G.audio,m=g.rig.heroMotion?.state,ctx=A?.ctx?.();if(!ctx||ctx.state!=='running'||A.muted()||!(A.vol()>0)||!m)return;
  const hit=g.hoofs.update({phase:m.phase01,gait:m.gait,lead:m.lead||'left',profile:g.rig.profile,grounded:true,active:true,speed:sp,dt,mountKey:g.nm}),surface=G.hoofPrints?.white?.(g.parts.group.position.x,g.parts.group.position.z)?'snow':'grass';
  for(const c of hit.contacts){alt=!alt;playHoofImpact(ctx,{surface,strength:c.feet.length>1?1.1:.8,volume:A.vol()*.8*(1-d/15),alternate:alt,delay:c.at*Math.min(dt,.04)});}
 }

 /* ---- a word on the way ---- One bubble at a time, over the head of whoever speaks. */
 const talk={who:null,left:0,rest:0,count:0},css=document.createElement('style');
 css.textContent=`#rrSay{position:fixed;left:0;top:0;z-index:12;max-width:230px;padding:7px 13px 8px;border-radius:15px;background:rgba(255,250,238,.96);color:#3a2a1c;font:600 14.5px/1.25 "Trebuchet MS",system-ui,sans-serif;box-shadow:0 3px 14px rgba(30,18,8,.34);pointer-events:none;opacity:0;transition:opacity .22s;text-align:center;will-change:transform}
#rrSay b{display:block;font-size:11.5px;letter-spacing:.03em;color:#8a5a2c;margin-bottom:1px}#rrSay::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:rgba(255,250,238,.96)}#rrSay.on{opacity:1}
body.se-ov-open #rrSay,body.se-frame-open #rrSay,body.se-screen-open #rrSay,body.dialogue-open #rrSay{opacity:0}@media (max-height:480px),(max-width:560px){#rrSay{font-size:12.5px;max-width:170px;padding:5px 10px 6px}#rrSay b{font-size:10.5px}}`;
 document.head.appendChild(css);const box=document.createElement('div');box.id='rrSay';box.setAttribute('role','status');const nameEl=document.createElement('b'),wordEl=document.createElement('span');box.append(nameEl,wordEl);document.body.appendChild(box);
 function say(g,kind,long=2.6){
  if(!g?.who||talk.left>0||talk.rest>0)return false;const l=g.who[kind];if(!l)return false;const n=g.mark||={};n[kind]=n[kind]===undefined?Math.floor(Math.random()*l.length):n[kind]+1;
  nameEl.textContent=g.who.name;wordEl.textContent=l[n[kind]%l.length];talk.who=g;talk.left=long;talk.rest=long+(kind==='ready'?1:6);return true;
 }
 const v=new T.Vector3();
 function speak(dt){
  talk.rest-=dt;if(talk.left<=0){if(box.classList.contains('on'))box.classList.remove('on');return;}
  talk.left-=dt;const g=talk.who,p=g?.parts?.group;if(!p?.parent){talk.left=0;return;}
  v.set(p.position.x,p.position.y+3.05,p.position.z).project(G.camera);const seen=v.z<1&&Math.abs(v.x)<.96&&Math.abs(v.y)<1.1&&(g.far??9)<34;box.classList.toggle('on',seen&&talk.left>.2);
  if(seen){const w=innerWidth,h=innerHeight,bw=box.offsetWidth,bh=box.offsetHeight;box.style.transform=`translate(${clamp((v.x*.5+.5)*w-bw/2,8,w-bw-8).toFixed(1)}px,${clamp((.5-v.y*.5)*h-bh-8,h>480?96:52,h-bh-60).toFixed(1)}px)`;}
 }
 /* Who goes past whom, close enough to call out. */
 function watch(c,mine){
  if(!field||mine===null)return;
  if(!c.started){if(c.cd<2.9&&!talk.count){const l=field.list.filter(g=>g.who&&g.rig);if(l.length){const g=l.reduce((a,b)=>(a.far??99)<(b.far??99)?a:b);if(say(g,'ready',2.7))talk.count=1;}}return;}
  for(const g of field.list){if(!g.who||g.done)continue;const gap=g.s-mine,was=g.gap;g.gap=gap;if(was===null||mine<6||Math.abs(gap)>5)continue;
   if(was<=.4&&gap>.4)say(g,'pass');else if(was>=-.4&&gap<-.4)say(g,'passed');}
 }

 /* ---- after the finish ---- You are through, but they still ride: the last ones home, then all of them out of the gallop. */
 G.on('courseFinish',o=>{if(field&&o?.c===field.c)finished=field.c;});
 function leave(list){
  if(!field||finished!==field.c||!list.length||!list[0].who){for(const g of list)if(g.entry)dismiss(g.entry);return false;}
  out=list.slice();out.left=16;const mine=field.GH.fin,by=[...out].sort((a,b)=>Math.abs(a.s-mine)-Math.abs(b.s-mine))[0],beat=by.done;talk.left=talk.rest=0;say(by,beat?'lost':'won',4);return true;
 }
 function put(list){for(const g of list){if(g.entry)dismiss(g.entry);G.anim.dropReins?.(g);try{if(g.rig&&G.ranchSys?.disposeHorseEnt)G.ranchSys.disposeHorseEnt(g);else G.scene.remove(g.parts.group);}catch(e){G.scene.remove(g.parts.group);}if(talk.who===g)talk.left=0;}}
 function rideOut(dt,t){
  out.left-=dt;let quiet=true;
  for(const g of out){let sp=0;if(!g.done){g.rt+=dt;sp=speed(g,null)*Math.min(1,g.rt);g.s+=sp*dt;quiet=false;if(g.s>=field.GH.fin){g.s=field.GH.fin;g.done=true;}}else if(g.cool<g.coolTo){sp=coolDown(g);g.cool=Math.min(g.coolTo,g.cool+sp*dt);quiet=false;}field.by.place(g,sp,dt,t);}
  if(out.left<=0||quiet&&out.left<9){put(out);out=[];field=null;}
 }
 G.on('tick',(dt,t)=>{
  clock+=dt;if(waiting>0){waiting-=dt;if(waiting<=0&&!field)for(const e of people.values())if(!guests.has(e.def.id))dismiss(e);}
  const live=field||waiting>0||guests.size>0;if(crew&&(live||clock<idle)){if(live)idle=clock+6;crew.update(dt,{entries:[...people.values()],player:P.pos,ready:true});}
  if(out.length&&field)rideOut(dt,t);speak(dt);
 });
 let idle=0;
 /* ---- for another game ---- One of them on the own horse, to be ridden about by that game (ride-days/firefly-ride.js). `move`
    puts horse and rider where they are now; `free` sends both home. */
 function lend(nm,seed=1){
  const w=riderOf(nm);if(!w||!H.makeHorse||!company_())return null;let parts=null;try{parts=H.makeHorse({colors:{body:w.body,mane:w.mane},seed,tack:'#5a3a24',bridle:true});}catch(e){}if(!parts?.group)return null;
  const g={nm,who:w,parts,col:[w.body,w.mane,w.breed],entry:person(w),rider:{g:new T.Object3D()},hoofs:createHoofContacts(),sp:0};parts.group.name='Guest | '+w.name;parts.group.add(g.rider.g);parts.group.visible=false;G.scene.add(parts.group);guests.add(w.id);call(g.entry);H.breedModels?.load?.(w.breed)?.catch?.(()=>{});
  g.dress=()=>{if(!g.rig)try{H.dressWithRig(g,parts,{body:w.body,mane:w.mane},{breed:w.breed,seed,...dress(g)});}catch(e){}return !!g.rig?.skin&&!!crew?.get?.(w.id);};
  g.move=(x,y,z,h,sp,dt,t)=>{parts.group.position.set(x,y,z);parts.group.rotation.y=h;g.dress();if(!g.rig)return;G.anim.tickRig(g,sp||.001,dt,t,0);sit(g,sp,dt,t);};
  g.hide=()=>{parts.group.visible=false;g.entry.g.visible=false;};g.free=()=>{guests.delete(w.id);put([g]);};return g;
 }
 /* one of them is not needed: a friend has taken the place */
 const away=g=>{if(g.entry)dismiss(g.entry);G.anim.dropReins?.(g);if(talk.who===g)talk.left=0;};
 /* a race that was given up: nobody rides on */
 const over=()=>{if(!out.length){field=null;talk.left=0;}};

 G.raceRiders={who:riderOf,name:n=>riderOf(n)?.name||n,tag:n=>{const w=riderOf(n);return w?w.name+' · '+n:n;},expect,lend,lineUp,pace,speed,coolDown,where,dress,sit,watch,leave,over,away,say,
  way:()=>field?.way||null,lies:()=>field?(field.c.hazards||[]).map(h=>({x:h.x,z:h.z,...lying(h)})):[],
  state:()=>({field:!!field,bold:field?field.list.filter(g=>g.cut).map(g=>[g.nm,g.cut.jumped]):[],out:out.length,people:[...people.values()].map(e=>({id:e.def.id,there:!!crew?.get?.(e.def.id),shown:e.g.visible})),talk:talk.left>0?wordEl.textContent:null})};
}
