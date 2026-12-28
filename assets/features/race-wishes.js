/* Feature package 'race-wishes': the three wishes of the week. Each of the seven races wishes for a certain heart and two
   strengths (assets/race-wishes.mjs), and the horse that has them is helped in that race: bumps that cost nothing, pads that
   carry longer, a push at the start. It wears a ribbon behind the saddle for every wish that came true, a short one for the
   first step and a long one for the full wish. Once a week each race pays for them. */
import * as R from '../race-wishes.mjs?v=1';
import {createSaddleRibbons} from '../saddle-ribbons.mjs?v=2';
export const id='race-wishes';
export const COLOURS=['#c22f49','#2c69b8','#e0ab2c'];
export function install(G){
 const H=G.horse,P=H.player,T=G.tables;if(!T?.EVENTS3||!H)return;
 const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),stats=h=>{try{return G.xp.effStats(h)||{};}catch(e){return {};}};
 let week='',list=null,last=null,ribbons=null,soon=null;
 /* the strengths of the week are the ones the race favours: the pace they give and the pages that name them follow */
 function turn(){
  const w=G.time.weekKey();if(w===week)return;week=w;list=R.weekOf(w);for(const id in list){const ev=T.EVENTS3.find(e=>e.id===id);if(ev)ev.traits=[...list[id].legs];}
 }
 const of=ev=>{turn();return ev?list[ev.base||ev.id]||null:null;};
 const steps=(ev,h)=>{const w=of(ev);return w&&h?R.steps(w,h,stats(h)):null;};
 /** one line for each wish: what it asks, how far this horse is, what it gives and what to do about it */
 function rows(ev,h){
  const w=of(ev);if(!w||!h)return [];const s=stats(h),at=R.steps(w,h,s),per=T.PERS[h.pers]?.label||'',who=w.heart&&R.HEARTS[w.heart],label=k=>T.PERS[k]?.label||k,name=h.name||'Your horse',bond=Math.round(h.bond||0);
  return [{kind:'heart',title:who.title,step:at[0],help:R.HEART_HELP[Math.max(0,at[0]-1)],
    say:at[0]===2?name+' is '+per+'. Just right!':at[0]===1?name+' does it for you, because you are friends':label(who.pers[0])+' and '+label(who.pers[1])+' horses are. '+name+' is '+(per||'not')+', but does it for a friend: bond '+bond+' of '+R.FRIEND,act:at[0]?null:{op:'prepare:feeding',label:'Bond & feed'}},
   ...w.legs.map((k,i)=>{const L=R.LEGS[k],v=Math.round((s[k]||0)*10)/10,g=at[i+1],cap=Math.min(G.xp.statCap?.(h)??10,G.xp.statCeil?.(h,k)??10);
    return {kind:k,title:L.title,step:g,help:L.help[Math.max(0,g-1)],say:g===2?L.word+' '+v+'. Just right!':g===1?L.word+' '+v+'. With '+R.FULL+' it helps twice as much':L.word+' '+v+' of '+R.SMALL,act:g<2&&(h.stats?.[k]||0)<cap?{op:'wish:'+k,label:'Train '+L.word}:null};})];
 }
 const dots=at=>'<u class="rwDots" aria-hidden="true">'+at.map((v,i)=>'<u class="rwDot s'+v+'" style="--c:'+COLOURS[i]+'"></u>').join('')+'</u>';
 const count=at=>{const n=R.granted(at);return n===3?'All three wishes':n+' of 3 wishes';};
 const rosette=(c,v)=>'<svg viewBox="0 0 44 54" aria-hidden="true" class="rwRos s'+v+'"><path d="M15 28 9 52l8-4 5 5 1-22zM29 28l6 24-8-4-5 5-1-22z" fill="'+c+'"/><path d="M15 28 9 52l8-4 5 5 1-22z" fill="#000" opacity=".16"/>'
  +Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return '<circle cx="'+(22+Math.cos(a)*14).toFixed(1)+'" cy="'+(20+Math.sin(a)*14).toFixed(1)+'" r="4.6" fill="'+c+'"/>';}).join('')+'<circle cx="22" cy="20" r="14" fill="'+c+'"/><circle cx="22" cy="20" r="14" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.6"/><circle cx="22" cy="20" r="10" fill="#fdf6e6"/>'
  +(v===2?'<path d="m16.5 20.5 4 4 7.5-8.5" fill="none" stroke="'+c+'" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>':v===1?'<path d="M22 20m-5 0a5 5 0 0 0 5 5v-10a5 5 0 0 0-5 5" fill="'+c+'"/><circle cx="22" cy="20" r="5" fill="none" stroke="'+c+'" stroke-width="2"/>':'<circle cx="22" cy="20" r="5" fill="none" stroke="#bfae94" stroke-width="2"/>')+'</svg>';
 /** the best horse of the stable for this race, if it is not the one she rides */
 function better(ev,h,s){const mine=R.points(steps(ev,h)||[0]);let best=null;for(const o of s?.horses||[]){if(o.foal||o.egg||o.id===h.id)continue;const v=R.points(steps(ev,o)||[0]);if(v>mine&&(!best||v>best.v))best={h:o,v};}return best?.h||null;}
 const got=s=>R.kept(s?.raceWish,week).got;
 function section(ev,h,s){
  const list=rows(ev,h);if(!list.length)return '';const at=list.map(r=>r.step),had=got(s)[ev.base||ev.id]||0,due=R.pay(at,had),o=better(ev,h,s),pace=Math.round((G.events?.raceTraitMul?.(ev,h)-1||0)*1000)/10;
  return '<section class="rwCard"><div class="rwHead"><h3>Three wishes this week</h3><b>'+count(at)+'</b></div><div class="rwRow">'
   +list.map((r,i)=>'<div class="rwWish s'+r.step+'">'+rosette(COLOURS[i],r.step)+'<div><b>'+esc(r.title)+'</b><p>'+esc(r.say)+'</p><p class="rwHelp">'+(r.step?esc(r.help):'Would give: '+esc(r.help.charAt(0).toLowerCase()+r.help.slice(1)))+'</p>'+(r.act?'<button class="se-cream" data-sev="'+r.act.op+'">'+esc(r.act.label)+'</button>':'')+'</div></div>').join('')+'</div>'
   +'<div class="rwFoot"><span>'+(due.c?'Finish the race for '+due.c+' coins'+(due.g?' and '+due.g+' gems':'')+' from the wishes':had?'This week\'s wishes are paid. A horse that fits better earns the rest':'Every wish that comes true pays once a week')+(pace>0?' · +'+pace+'% pace':'')+'</span>'
   +(o?'<button class="se-cream" data-sev="prepare:myhorses">'+esc(o.name)+' fits better</button>':'')+'</div></section>';
 }
 /* ---- in the race ---- */
 const rig=()=>H.RIG?.();
 function tie(at){
  const r=rig(),wear=G.boutique?.wearKit?.();ribbons?.untie();if(!R.granted(at)||!r?.skin||!r.profile?.akhalBody||r.unsaddled||!wear?.frame||P.onFoot)return;
  ribbons||=createSaddleRibbons({THREE:G.THREE,scene:G.scene,kit:G.boutique.kit});let F=null;try{F=wear.frame(r);}catch(e){return;}
  const h=H.ridden(),full=!!(h?.acc?.bags),done=ribbons.tie(F,at.map((v,i)=>v?{col:COLOURS[i],len:h?.wings?(v===2?.40:.30):v===2?.66:.42,w:v===2?.026:.021}:null).filter(Boolean),full?{z:-.66,lift:.03}:{});
  if(done){ribbons.rig=r;ribbons.group.visible=false;ribbons.tick(.016,0);Promise.resolve(G.programWarmup?.soon?.(ribbons.group,6000,{files:true})).then(()=>{ribbons.group.visible=true;});}
 }
 const loose=()=>{soon=null;ribbons?.untie();P.padMore=0;};
 G.on('courseStart',c=>{
  loose();if(!c?.race||c.dressage)return;const w=of(c.ev),h=H.ridden(),at=w&&steps(c.ev,h);if(!at)return;
  const k=R.helps(w,at);c.wishes={at,helps:k,ev:c.ev.base||c.ev.id};c.calm=k.calm;c.gateMore=k.gate;c.railShare=k.rail;P.padMore=k.pad;soon={at,t:.8};   // tied while the race is counted down: the first moment has enough to do
  const n=R.granted(at);if(!c.resumedStarted)G.toast('🎀 '+(n===3?'All three wishes of the week come true. ':n?n+' of 3 wishes come true. ':'')+(n?(h.name||'Your horse')+' gets help in this race!':'This race wishes for '+R.HEARTS[w.heart].title.toLowerCase()+', '+w.legs.map(k=>R.LEGS[k].word.toLowerCase()).join(' and ')+'.'));
 });
 G.on('ride',(ride,dt)=>{const c=G.course.get();if(c?.wishes&&c.started&&!c.done)ride.drain*=c.wishes.helps.drain;});
 G.on('courseTick',c=>{const w=c.wishes;if(w&&c.started&&!w.off){w.off=true;if(w.helps.start&&!c.resumedStarted&&c.t<1)P.boostT=Math.max(P.boostT||0,w.helps.start);}});
 G.on('courseFinish',({c,ev})=>{
  const w=c.wishes;if(!w)return;let due=null;turn();G.save.sync(s=>{const r=R.kept(s.raceWish,week);due=R.pay(w.at,r.got[w.ev]||0);if(due.points)r.got[w.ev]=due.points;s.raceWish=r;if(due.c||due.g)G.money.payReward(s,{c:due.c,g:due.g});});
  last={ev:ev.id,at:w.at,rows:rows(ev,H.ridden()),due,calm:w.helps.calm-(c.calm||0)};if(due?.c||due?.g)G.money.refreshWallet();
 });
 G.on('tick',dt=>{const c=G.course.get();if(!c?.wishes){if(soon||ribbons?.on||P.padMore)loose();}else if(soon&&(soon.t-=dt)<=0){const a=soon.at;soon=null;tie(a);}});
 G.on('lighting',dt=>{if(!ribbons?.on)return;const r=rig();if(r!==ribbons.rig||P.onFoot||r?.unsaddled){ribbons.untie();return;}ribbons.tick(dt,Math.abs(P.speed||0)+(P.flying?2:0));});
 G.on('interval30',turn);G.on('boot',turn);turn();
 /** the lines of the result card */
 function result(L){
  if(!last||!L?.ev||last.ev!==L.ev.id)return '';
  return '<div class="ph"><b>🎀 The three wishes</b></div><div class="ladGrid">'+last.rows.map((r,i)=>'<span class="ladChip'+(last.at[i]?' on':'')+'">'+esc(r.title)+(last.at[i]===2?' · all the way':last.at[i]?' · a first step':' · not yet')+'</span>').join('')+(last.due?.c?'<span class="ladChip on">+'+last.due.c+'🪙'+(last.due.g?' +'+last.due.g+'💎':'')+'</span>':'')+'</div>';
 }
 const line=(ev,h)=>{const at=steps(ev,h);return at?'<p class="rwLine">'+dots(at)+' '+count(at)+'</p>':'';};
 const small=ev=>{const w=of(ev),h=H.ridden(),at=steps(ev,h);return at?dots(at)+' <span>'+esc(R.HEARTS[w.heart].title)+', '+w.legs.map(k=>R.LEGS[k].word).join(', ')+'</span>':'';};
 G.raceWishes={of,steps,rows,section,line,small,result,ribbons:()=>ribbons,get week(){turn();return week;}};
}
