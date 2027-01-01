/* Feature package 'families': two or three horses at your side (who and where: assets/families/plan.mjs, assets/side-by-side.mjs; the moving
   itself is the herd loop of ranch3d.html), foals that play with each other when nobody hurries them (play.mjs), foals that may stay little,
   and good homes: a horse of yours moves in with people of the valley, really stands there, can be visited, writes letters (through its
   people) and can always come back. Never for money. Save: s.along, horse.little, s.homes. */
import * as F from '../families/plan.mjs?v=1';
import {begin,play,pair,apart} from '../families/play.mjs?v=1';
import {createView} from '../families/page.js?v=1';
import {createHay,HAY,HALF} from '../families/hay.js?v=1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
export const id='families';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player,A=G.anim,T=G.THREE;if(!P||!W?.things||!H?.standing||!T)return;
 const few=smallMemory(),MOST=few?3:6,SEE=few?46:70,rnd=Math.random,hyp=Math.hypot,dist=(x,z)=>hyp(P.pos.x-x,P.pos.z-z),fresh=()=>S.fresh()||{},V=new T.Vector3();
 const open=(x,z)=>G.worldPkg?.open?.(x,z)!==false&&!(G.onFoot?.waterAt?.(x,z)?.depth>.12);
 const calm=()=>!G.input?.blocked?.()&&!G.course?.get?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on&&!P.flying&&!(P.y>.3);

 /* ---- foals play ---- */
 let games=[],stood=0,watch=0;const rested=new WeakMap();
 const act=(e,k)=>{const m=e.rig?.heroMotion;if(m?.supportsAction?.(k))m.startAction(k);};
 function endGame(g,now){games=games.filter(x=>x!==g);for(const e of [g.a,g.b]){e.play=null;e.rest=.7;e.tx=e.pos.x;e.tz=e.pos.z;rested.set(e,now+9+rnd()*14);}}
 function foalsAtPlay(dt,now){
  const herd=H.herd(),along=H.alongIds();stood=Math.abs(P.speed||0)<.35&&!P.flying?stood+dt:0;
  for(const g of [...games]){const off=[g.a,g.b].some(e=>!herd.includes(e)||e.called||!H.myHorses[e.idx]?.foal||e.along&&(stood<.05||e.flank?.on)||e.sky!=null);
   const o=!off&&play(g,dt,{free:open});if(!o){endGame(g,now);continue;}
   for(const [e,w] of [[g.a,o.a],[g.b,o.b]]){const d=hyp(w.x-e.pos.x,w.z-e.pos.z);
    if(w.speed&&d>.18){e.play={speed:w.speed};e.rest=0;e.graze=Math.max(0,e.graze-dt*4);e.tx=w.x;e.tz=w.z;}
    else{e.play={speed:0};e.rest=.22;e.graze=0;e.tx=e.pos.x;e.tz=e.pos.z;if(w.look){let a=Math.atan2(w.look.x-e.pos.x,w.look.z-e.pos.z)-e.heading;a=Math.atan2(Math.sin(a),Math.cos(a));e.heading+=a*Math.min(1,dt*3.4);}}
    if(w.do==='nuzzle'||w.do==='toss')act(e,w.do);}
   apart(g.a,g.b);}
  watch-=dt;if(watch>0)return;watch=.5;if(games.length>=(few?1:2)||G.course?.get?.()||G.leading?.on||G.rideDays?.alone)return;
  const list=[];for(const e of herd){const h=H.myHorses[e.idx];if(!h?.foal||h.egg||e.sky!=null||e.called||e.play||!e.rig||dist(e.pos.x,e.pos.z)>60)continue;if(along.includes(h.id)&&(stood<2.4||dist(e.pos.x,e.pos.z)>14))continue;list.push({pos:e.pos,busy:false,until:rested.get(e)||0,e});}
  const two=pair(list,now);if(two){const g=begin(two[0].e,two[1].e);g.reach=.62*Math.max(two[0].e.parts.group.scale.x,.8)+.28;games.push(g);}}

 /* ---- the horses that live with friends ---- */
 let rec=fresh().homes||[],live=new Map(),slow=0,near=null,met=null;const reread=()=>{rec=fresh().homes||[];};
 const spotOf=new Map(),asked=new Map();
 /** a place near the people's own: free, dry and level, looked for once */
 function spot(f){if(spotOf.has(f.id))return spotOf.get(f.id);const [x0,z0]=f.at,level=(x,z)=>{const y=W.groundH(x,z);return [[1.7,0],[-1.7,0],[0,1.7],[0,-1.7],[1.2,1.2],[-1.2,-1.2]].every(([a,b])=>open(x+a,z+b)&&Math.abs(W.groundH(x+a,z+b)-y)<.45);};
  let got=null;for(let r=0;r<14&&!got;r+=.9)for(let i=0;i<(r?12:1);i++){const a=i*.5236+r,x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if(open(x,z)&&level(x,z)){got={x,z};break;}}
  got??={x:x0,z:z0};spotOf.set(f.id,got);return got;}
 /** the box with hay of a family that has one of your horses; it stands there while you are near */
 let made=false;const hays=new Map(),UP=new T.Vector3(0,1,0),N=new T.Vector3(),Q=new T.Quaternion();
 function hayOf(f){let box=hays.get(f.id);if(box)return box;const at=spot(f);box={...at,ry:f.at[2],g:null,col:{x:at.x,z:at.z,r:.6}};hays.set(f.id,box);W.colliders.push(box.col);
  const art=W.ranchBuilderArt;if(art?.kit)try{if(!made){createHay(art);made=true;}const g=art.create(HAY),d=.7,y=W.groundH;N.set((y(at.x-d,at.z)-y(at.x+d,at.z))/(2*d),1,(y(at.x,at.z-d)-y(at.x,at.z+d))/(2*d)).normalize();
   g.name='hay for a friend';g.position.set(at.x,y(at.x,at.z),at.z);g.quaternion.setFromUnitVectors(UP,N).multiply(Q.setFromAxisAngle(UP,box.ry));g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});g.visible=false;G.scene.add(g);box.g=g;
   Promise.resolve(G.programWarmup?.soon?.(g,4000)).catch(()=>{}).then(()=>{if(hays.get(f.id)===box)g.visible=true;});}catch(x){console.warn('hay',x);}
  return box;}
 function hayAway(id){const box=hays.get(id);if(!box)return;const i=W.colliders.indexOf(box.col);if(i>=0)W.colliders.splice(i,1);if(box.g)G.scene.remove(box.g);hays.delete(id);}
 /** where it stands to eat: up to three round one box, each with its head over the hay */
 function atHay(e){const h=hayOf(e.f),[sx,sz]=F.ROUND[e.slot],far=(e.h.foal?.66:1.12)+(sx?HALF[0]:HALF[1]),c=Math.cos(h.ry),n=Math.sin(h.ry);return {x:h.x+(sx*c+sz*n)*far,z:h.z+(-sx*n+sz*c)*far};}
 const clear=(e,x,z,m)=>![...live.values()].some(q=>q!==e&&hyp(q.pos.x-x,q.pos.z-z)<m);
 function enter(o){const f=F.family(o.fam),used=[...live.values()].filter(e=>e.f===f).map(e=>e.slot),slot=[0,1,2].find(k=>!used.includes(k))??-1,home=spot(f),e=H.standing.make(o.h),g=e.parts.group;
  Object.assign(e,{o,f,h:o.h,home,slot,eat:slot>=0,heading:rnd()*6.283,rest:9+rnd()*12,graze:0,v:0,look:rnd(),hello:0});hayOf(f);
  let at=slot>=0?atHay(e):null;for(let i=0;i<14&&!at;i++){const a=rnd()*6.283,x=home.x+Math.cos(a)*(3+i*.3),z=home.z+Math.sin(a)*(3+i*.3);if(open(x,z)&&clear(e,x,z,2.6))at={x,z};}at??={x:home.x+3,z:home.z};if(e.eat)e.heading=Math.atan2(home.x-at.x,home.z-at.z);e.pos=new T.Vector3(at.x,0,at.z);e.tx=at.x;e.tz=at.z;
  g.name='horse with friends';const sp=H.standing.plate(e,o.h.name);sp.position.set(0,3,0);sp.scale.set(2.4,.6,1);g.add(sp);g.position.set(at.x,W.groundH(at.x,at.z),at.z);g.rotation.y=e.heading;g.visible=false;
  e.thing={kind:'family',id:'fam_'+o.h.id,x:at.x,z:at.z,g:null,reach:3.4,label:()=>e.parts.group.visible&&calm()&&Math.abs(P.speed||0)<2&&!view.carded?'Say hello to '+o.h.name+' (E)':'',use:()=>hello(e)};W.things.push(e.thing);live.set(o.h.id,e);return e;}
 function leave(e){if(met===e)bye();const i=W.things.indexOf(e.thing);if(i>=0)W.things.splice(i,1);H.standing.away(e);live.delete(e.h.id);if(![...live.values()].some(q=>q.f===e.f))hayAway(e.f.id);}
 function lookRound(){const want=rec.map(o=>{const f=F.family(o.fam);return f&&{o,d:dist(f.at[0],f.at[1])};}).filter(q=>q&&q.d<SEE+(live.has(q.o.h.id)?14:0)).sort((a,b)=>a.d-b.d).slice(0,MOST),keep=new Set(want.map(q=>q.o.h.id));
  for(const e of [...live.values()])if(!keep.has(e.h.id)||!rec.some(o=>o.h.id===e.h.id))leave(e);
  if(document.hidden||!H.RIG()?.ready)return;const next=want.find(q=>!live.has(q.o.h.id));if(!next)return;
  const M=H.breedModels,h=next.o.h,key=h.foal&&M?.foal?M.foal(h.breed):h.breed;if(M?.get&&!M.get(key)){if((asked.get(key)||0)<performance.now()){asked.set(key,performance.now()+6000);Promise.resolve(H.worldLOD?.loadFull?.(key)??M.load(key)).catch(()=>{});}return;}   // its own body first, never a borrowed one
  enter(next.o);}   // one at a time
 function turn(e,to,dt,k=2.6){const a=Math.atan2(Math.sin(to-e.heading),Math.cos(to-e.heading));e.heading+=a*Math.min(1,dt*k);return Math.abs(a);}
 function move(e,dt,t){const d=dist(e.pos.x,e.pos.z),you=Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z),come=d<13&&Math.abs(P.speed||0)<2.6&&!P.flying&&hyp(P.pos.x-e.home.x,P.pos.z-e.home.z)<11;let v=0;
  if(come||met===e){                                                      // it knows you and comes to meet you
   e.graze=Math.max(0,e.graze-dt*2);if(!e.hello){e.hello=1;act(e,'toss');}
   /* to a place in front of you and a little to the side: seen past the ears of the horse you sit on */
   const on=G.onFoot?.on,sn=Math.sin(P.heading),cs=Math.cos(P.heading),lat=(e.pos.x-P.pos.x)*cs-(e.pos.z-P.pos.z)*sn;if(!e.side||Math.abs(lat)>1.2)e.side=lat<0?-1:1;
   const wx=P.pos.x+sn*(on?1.5:1.9)+cs*e.side*(on?.8:2.3),wz=P.pos.z+cs*(on?1.5:1.9)-sn*e.side*(on?.8:2.3),q=hyp(wx-e.pos.x,wz-e.pos.z);
   if(q>(e.there?1.3:.5)&&met!==e){e.there=false;const near=turn(e,Math.atan2(wx-e.pos.x,wz-e.pos.z),dt)<.8,x=e.pos.x+Math.sin(e.heading)*.9,z=e.pos.z+Math.cos(e.heading)*.9;if(near&&open(x,z)&&clear(e,x,z,1.7)&&hyp(x-P.pos.x,z-P.pos.z)>1.1)v=1.25;else if(near)turn(e,you,dt,2);}else{e.there=true;turn(e,you,dt,2);}
   e.tx=e.pos.x;e.tz=e.pos.z;e.rest=2.5;e.eat=false;
  }else{if(d>20)e.hello=0;
   if(e.rest>0){e.rest-=dt;if(e.eat)turn(e,Math.atan2(e.home.x-e.pos.x,e.home.z-e.pos.z),dt,2);e.graze=e.eat||e.f.ft<4?Math.min(1,e.graze+dt*.8):Math.max(0,e.graze-dt*2);   // in snow and sand there is nothing to graze but the hay
    if(e.rest<=0){const hungry=e.slot>=0&&!e.eat&&rnd()<.75;if(hungry){const q=atHay(e);if(clear(e,q.x,q.z,1.5)){e.tx=q.x;e.tz=q.z;e.eat=true;}}
     else{e.eat=false;for(let i=0;i<9;i++){const a=rnd()*6.283,r=2.6+rnd()*2.4,x=e.home.x+Math.cos(a)*r,z=e.home.z+Math.sin(a)*r;if(open(x,z)&&clear(e,x,z,2.4)){e.tx=x;e.tz=z;break;}}}}}
   else{e.graze=Math.max(0,e.graze-dt*2);const q=hyp(e.tx-e.pos.x,e.tz-e.pos.z);if(q<.3||(e.stuck=(e.stuck||0)+dt)>12){e.rest=e.eat?14+rnd()*16:7+rnd()*9;if(q>.8)e.eat=false;e.stuck=0;}else if(e.graze<.3&&turn(e,Math.atan2(e.tx-e.pos.x,e.tz-e.pos.z),dt,2)<.9)v=.95;}}
  e.v+=(v-e.v)*Math.min(1,dt*4);e.pos.x+=Math.sin(e.heading)*e.v*dt;e.pos.z+=Math.cos(e.heading)*e.v*dt;if(e.v>.05)G.worldPkg?.pushOut?.(e,.5);
  e.phase+=e.v>.15?e.v*dt/1.7*Math.PI*2:dt*1.2;const h=e.h,quiet=e.v<.15;
  A.animateHorse(e.parts,e.phase,quiet?.05:.42,A.GAITS.walk,true,t,e.graze,dt);
  H.dressWithRig(e,e.parts,h.colors,{inTurn:true,breed:h.breed,foal:h.foal,horn:h.horn,wings:h.wings,tailCol:h.tailCol,coat:h.coat,dragon:h.dragon,mark:h.mark,markCol:h.markCol,mark2:h.mark2,seed:h.id});A.tickRig(e,quiet?0:e.v,dt,t,e.graze>.4?1:0);
  e.parts.group.visible=!!e.rig&&!e.rigStandIn;                                // not in a borrowed coat while its own is on the way
  if(e.rig?.skin&&(e.look-=dt)<0){e.look=1.6;try{G.mastery?.applyLook?.(e.rig,e.parts.group,h);H.finishLook?.(e.rig,h);}catch(x){}}
  e.parts.group.position.set(e.pos.x,W.groundH(e.pos.x,e.pos.z),e.pos.z);e.parts.group.rotation.y=e.heading;e.thing.x=e.pos.x;e.thing.z=e.pos.z;}

 /* ---- a visit ---- */
 const today=()=>new Date().toDateString(),seen=new Map();
 function hello(e){met=e;act(e,'nuzzle');G.petVoice?.('horse');const s=fresh(),o=e.o,n=s.items?.carrot||0,first=seen.get(e.h.id)!==today();if(first){seen.set(e.h.id,today());S.sync(q=>{const r=(q.homes||[]).find(x=>x.h.id===e.h.id);if(r)r.h.bond=Math.min(100,(r.h.bond||0)+2);});reread();}
  view.card(e.f,e.h.name,'Lives with '+e.f.name+' '+F.since(o.t,Date.now())+'. '+(e.graze>.2?'The mouth is full, but the ears are all yours.':first?e.h.name+' knew you from far away.':e.h.name+' is glad that you are still here.'),
   [['stroke','Stroke '+e.h.name],...(n?[['carrot','Give a carrot']]:[]),['home','Come home with me'],['bye','See you soon']]);}
 function bye(){met=null;view.hide();}
 function comeAlong(hid){const e=live.get(hid),at=e&&{x:e.pos.x,z:e.pos.z,h:e.heading};let h=null;S.sync(s=>{h=F.comeHome(s,hid);if(h&&at)F.takeAlong(s,hid,H.alongRoom());});if(!h)return;met=null;view.hide();if(e)leave(e);reread();H.reloadHorses?.();
  if(at){const mate=H.herd().find(a=>H.myHorses[a.idx]?.id===hid);if(mate){mate.pos.set(at.x,0,at.z);mate.heading=at.h;mate.parts.group.position.set(at.x,W.groundH(at.x,at.z),at.z);mate.parts.group.rotation.y=at.h;}}
  G.sChime?.();G.toast?.(at?h.name+' comes along with you. Home again!':h.name+' is back on your pasture.');G.seHorses?.repaint?.();G.run('families',{home:hid});}

 /* ---- a home is looked for ---- */
 let asking=null;
 const placeOpen=f=>{const i=f.ft,row=G.tables.FT?.[i],r=row&&G.worldPkg?.ftRegion?.(row);return !r||G.worldPkg.regionUnlocked(r);};
 const busyHorse=h=>H.busyIds?.().includes(h?.id)?h.id:null;
 function lookOf(h){const row=G.tables.BREEDS3?.find(b=>b[0]===h.breed),p=H.breedModels?.profile?.(h.breed);return {height:p?.withersM||1.55,heavy:/shire|clydesdale|belgian|percheron|ardennes|suffolk|noriker|blackforest|vanner|comtois|friesian/.test(h.breed)||/draft/i.test(row?.[7]?.description||'')};}
 function find(hid){const s=fresh(),h=s.horses.find(x=>x.id===hid);const why=F.mayGo(s,h,{riding:H.ridden()?.id,busy:busyHorse(h)});if(why){G.toast?.(why);return false;}
  const asks=F.whoAsks(h,F.sees(h,lookOf(h)),s.homes||[],placeOpen);asking={h,asks};view.choose(h,asks,G.ui?.k?.thumb?.(h.breed,{size:104,alt:''})||'<span></span>');return true;}
 function pick(fam){const a=asking?.asks.find(x=>x.f.id===fam),h=asking?.h;if(!a)return;asking.fam=fam;
  view.ask(h,a.f,['Shall '+h.name+' move in with '+a.f.name+'?',a.f.name+' is ready, and there is fresh straw in '+a.f.place+'. The saddle and everything '+h.name+' wears stay in your tack room. '+h.name+' can come back to you on any day.'],['yes',h.name+' moves in'],['again','Let me think']);}
 function moveIn(){const {h,fam}=asking||{};if(!h)return;let done=null,why='';S.sync(s=>{const q=s.horses.find(x=>x.id===h.id);why=F.mayGo(s,q,{riding:H.ridden()?.id,busy:busyHorse(q)});if(why)return;done=F.giveHome(s,h.id,fam,Date.now());if(done){delete done.h.gear;s.stats=s.stats||{};s.stats.homes=(s.stats.homes||0)+1;}});
  if(!done){view.close();asking=null;G.toast?.(why||'That did not work. Try again in a moment.');return;}
  reread();H.reloadHorses?.();G.ui?.renderStable?.();G.seHorses?.repaint?.();G.sGem?.();const f=F.family(fam);asking={h,fam,done:true};view.ask(h,f,[h.name+' lives with '+f.name+' now','They are getting to know each other over an apple. There will be a letter for you tomorrow.'],['visit','Ride over and see'],['close','See you soon, '+h.name]);G.run('families',{gave:h.id,fam});}
 function visit(hid){const o=rec.find(q=>q.h.id===hid),f=o&&F.family(o.fam);if(!f)return false;view.close();asking=null;G.hidePanels?.();if(!placeOpen(f)){G.toast?.('The way to '+f.place+' is not open yet.');return false;}
  if(W.travelTo(f.ft)===false)return false;const at=spot(f);let best=null;for(let i=0;i<16&&!best;i++){const a=f.at[2]+(i%2?1:-1)*Math.ceil(i/2)*.39,x=at.x+Math.sin(a)*8.5,z=at.z+Math.cos(a)*8.5;if(open(x,z)&&W.solidWorld){V.set(x,0,z);const y=W.groundH(x,z);W.solidWorld.resolve(V,{bottom:y+.38,top:y+2.65,radius:.55,previous:{x,z}});if(hyp(V.x-x,V.z-z)<.03)best=[x,z,a+Math.PI];}}
  if(best){P.pos.set(best[0],0,best[1]);P.heading=best[2];P.speed=0;P.y=0;G.followCam?.reset?.();}slow=0;return true;}
 function little(hid){let h=null,now=false;S.sync(s=>{h=s.horses.find(x=>x.id===hid);if(!h||!h.foal)return;now=!h.little;F.stayLittle(h,now,Date.now());});if(!h?.foal)return;H.reloadHorses?.();G.toast?.(now?h.name+' stays little for as long as you like.':(h.level||1)>=3?h.name+' is ready to grow up. It will not be long.':h.name+' may grow up now. One more day!');G.seHorses?.repaint?.();}

 const view=createView((op,v)=>{
  if(op==='close'){view.close();asking=null;G.seHorses?.repaint?.();}else if(op==='pick')pick(v);else if(op==='again'){if(asking)find(asking.h.id);}else if(op==='yes')moveIn();else if(op==='visit')visit(v||asking?.h.id);
  else if(op==='bye')bye();else if(op==='stroke'&&met)act(met,'nuzzle');else if(op==='home'&&met)comeAlong(met.h.id);
  else if(op==='carrot'&&met){let had=false;S.sync(s=>{if(s.items?.carrot>0){s.items.carrot--;had=true;const r=(s.homes||[]).find(x=>x.h.id===met.h.id);if(r)r.h.bond=Math.min(100,(r.h.bond||0)+1);}});if(!had)return;reread();G.refreshWallet?.();act(met,'nuzzle');for(let i=0;i<4;i++)G.beep?.(260+rnd()*90,150,.06,'triangle',.05,.5+i*.23);G.toast?.(met.h.name+' takes it very carefully. Crunch.');}});

 /* ---- the post ---- */
 function post(){const now=Date.now(),s0=fresh();if(!s0.homes?.length)return 0;const probe=F.news(structuredClone({homes:s0.homes}),now);if(!probe.length)return 0;
  S.sync(s=>{for(const {o,...l} of F.news(s,now))G.inbox?.push(s,{id:'home-'+o.h.id+'-'+(l.grown?'big':l.n),from:l.from,title:l.title,body:l.body,r:l.r});});reread();
  for(const e of [...live.values()])if(e.h.foal&&!rec.find(o=>o.h.id===e.h.id)?.h.foal)leave(e);G.toast?.(probe[0].title+'. The letter is in your inbox.');return probe.length;}
 G.on('interval30',()=>{post();});G.on('boot',()=>setTimeout(post,9000));

 /* ---- in My Horses ---- */
 {const st=document.createElement('style');st.textContent='#seHs .shs-friends{margin-top:26px}#seHs .shs-friends .shs-coat{margin:0 0 10px;padding:8px 14px}#seHs .shs-friends .mk-thumb{--mk-thumb:56px!important;width:56px;height:56px;border-radius:12px;flex:none}#seHs .shs-friends .shs-coat span{min-width:0}';document.head.appendChild(st);}
 const chips=(h,s)=>{const l=[];if(!h||h.egg)return l;if(h.foal)l.push({k:'fam:little',on:!!h.little,l:h.little?'Stays little':'Stay little',t:h.little?'Let it grow up after all':'It stays a foal for as long as you like',i:'sparkle',main:true});
  if(!h.taleFoal&&h.id!==H.ridden()?.id)l.push({k:'fam:home',on:false,l:'A new home',t:'Find a good home with people of the valley',i:'heart'});return l;};
 const row=()=>{reread();if(!rec.length)return '';const E=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  return '<section class="shs-sec shs-friends" aria-label="Living with friends"><div class="shs-section-heading"><h2 class="shs-h">Living with friends</h2><span>'+rec.length+(rec.length===1?' horse':' horses')+'</span></div>'+rec.map(o=>{const f=F.family(o.fam);return f?'<div class="shs-coat">'+(G.ui?.k?.thumb?.(o.h.breed,{size:56,alt:''})||'')+'<b>'+E(o.h.name)+'</b><span>with '+E(f.name)+' in '+E(f.place)+', '+F.since(o.t,Date.now())+'</span><span class="sp"></span><button class="se-cream" data-family="visit:'+o.h.id+'">Visit</button><button class="se-cream" data-family="home:'+o.h.id+'">Bring home</button></div>':'';}).join('')+'</section>';};
 document.addEventListener('click',e=>{const k=e.target?.closest?.('[data-family]')?.dataset.family;if(!k)return;e.stopPropagation();const [op,hid]=k.split(':');if(op==='visit')visit(+hid);else if(op==='home')comeAlong(+hid);},true);
 const chip=(k,hid)=>{if(k==='little')little(hid);else if(k==='home')find(hid);};

 G.on('tick',(dt0,t0)=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;const now=performance.now()/1e3;
  foalsAtPlay(dt,now);slow-=dt;if(slow<=0){slow=.6;if(rec.length||live.size)lookRound();}
  for(const e of live.values())move(e,dt,typeof t0==='number'?t0:now);if(met&&(dist(met.pos.x,met.pos.z)>6||!calm()))bye();});
 G.on('escape',()=>{if(view.on){view.close();asking=null;return true;}if(view.carded){bye();return true;}});
 G.on('rebuild',()=>{const herd=H.herd();for(const g of [...games])if(!herd.includes(g.a)||!herd.includes(g.b))endGame(g,performance.now()/1e3);});
 W.mapMarkers?.push(...F.FAMILIES.map(f=>({x:f.at[0],z:f.at[1],glyph:'🏡',get label(){const l=rec.filter(o=>o.fam===f.id).map(o=>o.h.name);return l.join(', ')+' lives here';},hidden:()=>!rec.some(o=>o.fam===f.id)})));
 G.quest?.addAch?.({id:'home1',icon:'🏡',label:'A good home',desc:'Find a good home for a horse',v:s=>s.stats?.homes||0,goal:1,r:{c:150}});
 G.quest?.addAch?.({id:'home5',icon:'📬',label:'Friends all over the valley',desc:'Find good homes for 5 horses',v:s=>s.stats?.homes||0,goal:5,r:{g:3}});
 G.families={F,view,chips,chip,row,find,pick,moveIn,visit,comeAlong,little,post,reread,spot,hello,live,get games(){return games;},get homes(){return rec;}};
}
