/* Races that always start (the rules: assets/race-together.mjs). Line up on one of the seven loops: friends near you get a card
   with a button and a few seconds; the places nobody takes go to riders of the valley's other ranches, who trot up to the line
   behind you. The board says openly who is a friend and who is ridden by the computer. A friendly race is free, as often as
   you like, with your own wishes; a race for points takes a ticket. Without a club the same races are there for you alone.
   events-pvp.js keeps tickets, points and the start itself; events2-disciplines.js and race-riders.js ride the horses. */
import * as R from '../race-together.mjs?v=1';
export const id='race-together';
export function install(G){
 const T=G.tables,H=G.horse,P=H.player,N=G.net,E=()=>G.events,$=i=>document.getElementById(i),now=()=>Date.now();
 const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const races=()=>T.EVENTS3.filter(e=>e.race&&!e.gauntlet&&!e.xc&&!e.plan&&!e.rush),race=i=>races().find(e=>e.id===i);
 const online=()=>!!(N.SOCIAL&&N.net.client?.connected&&N.net.club),ranches=()=>(T.NEIGHBOURS||[]).map(r=>r[0]).filter(n=>G.raceRiders?.who(n));
 const said=race=>{if(online())N.sendChat('',{race});};
 let W=null,offer=null,last=null;                                              // the race I wait for or ride, the call on my screen, my last call
 const pick={ev:'pp',ticket:false,...R.wishes()};                              // what is chosen on the page; it does not go into the save

 /* ---- lining up ---- */
 function friendly(base,o){return {id:'fr',town:base.town,name:base.name+' · friendly',lvl:1,race:true,route:base.route,rev:!!base.rev,reward:0,friendly:true,traits:base.traits,laps:o.laps,logs:o.logs,gifts:o.gifts,base:base.id};}
 const someone=who=>online()&&who!=='me'&&Object.values(H.remotes||{}).some(r=>who!=='friends'||N.isFriend?.(r.name));
 function ticketFor(ev){const ok=G.course.eventOk?G.course.eventOk(ev):{ok:true};if(!ok.ok){G.toast('🔒 '+ev.name+' is above this horse just now.');return false;}return E().spendTicket();}
 /* The next race's riders are drawn as soon as the page or a result card is open: their people and horses are there before anybody lines up. */
 let next=0;
 function prepare(){if(!next){next=1+Math.floor(Math.random()*9e6);G.raceRiders?.expect(R.field(next,ranches(),R.filled(1)));}}
 function call({ev,route,ticket=false,...wish}={}){
  const base=race(ev)||races().find(e=>e.route===route)||races()[0];if(!base)return false;
  if(ticket&&!ticketFor(base))return false;
  const o=R.wishes(wish),near=someone(o.who),seed=next||1+Math.floor(Math.random()*9e6),best=+((G.save.fresh()||{}).bestTimes||{})[base.id]||0,me=N.net.id,e=ticket?base:friendly(base,o);
  last={ev:base.id,ticket,...o};next=0;
  if(!begin({ev:e,base,seed,best,ticket,caller:me,at:now()+(near?R.CALL:R.ALONE),ids:[me],open:near}))return false;
  W.word={e:ticket?base.id:'fr',ev:base.id,rt:base.route,seed,bt:best,lap:o.laps,log:+o.logs,gift:+o.gifts,...(!ticket&&{fr:1}),...(o.who==='friends'&&{fo:1})};W.near=near;W.friends=o.who==='friends';
  if(near)N.sendChat(ticket?'🏁 challenges the club to '+base.name+'!':'🏁 calls a friendly race',{race:{...W.word,w:R.left(W,now())}});
  paint();return true;
 }
 function begin({ev,base,seed,best,ticket,caller,at,ids,open}){
  const w=Object.assign(R.waiting({seed,me:N.net.id,caller,at,ids,open}),{ev,base,ticket,names:new Map(),people:new Map(),lost:new Set(),near:open,done:false}),need=Math.max(1,R.filled(w.ids.length));
  const mix={seed,best,shared:w.ids.length>1,names:R.field(seed,ranches(),need)};
  G.raceRiders?.expect(mix.names);W=w;
  if(!E().ride({ev,at,seed,friendly:!ticket,mix})){W=null;if(ticket)E().refundTicket();return false;}
  w.c=G.course.get();place();paint();return true;
 }
 /* everybody stands in a lane of their own; mine is the middle one when I called */
 const LANE=[0,4.4,-4.4,6.6,-6.6,8.8,-8.8,11,-11];
 function place(){
  const c=W?.c,at=G.events2?.state?.start;if(!c||c.started||!at||P.flying)return;const k=LANE[R.seat(W)]||0;if(W.lane===k)return;
  P.pos.x=at.x+Math.cos(at.heading)*k;P.pos.z=at.z-Math.sin(at.heading)*k;P.heading=at.heading;P.speed=0;W.lane=k;
 }
 function tell(){if(W&&R.mine(W)&&W.word)said({...W.word,up:1,w:Math.max(0,Math.round(R.left(W,now()))),ids:W.ids});}
 function clock(){if(W?.c&&!W.c.started)W.c.cd=Math.max(.05,R.left(W,now())/1000);}
 function shut(){
  W.open=false;const c=W.c,n=R.filled(W.ids.length);c.mix.shared=W.ids.length>1;place();
  if(n!==G.events2.ghosts.list.length||c.mix.shared)G.events2.refield(c,n,R.taken(W));
  G.ladder?.refield?.(c);tell();paint();
 }

 /* ---- the riders of the other ranches come up from behind ---- */
 function hold(GH,c,{free,place}){
  const S=GH.dir[0],C=GH.dir[1];GH.list.forEach((g,i)=>{
   let far=3;for(const d of [9.5,8,6.5,5]){let ok=true;for(let b=1.5;b<=d+1;b+=1.5){const s=g.s-b;if(!free(GH.g0[0]+S*s+GH.lat[0]*g.lat,GH.g0[1]+C*s+GH.lat[1]*g.lat)){ok=false;break;}}if(ok){far=d;break;}}
   g.up=far+(i%3)*.4;g.s-=g.up;g.late=.12*i;place(g,0,0,0);});
 }
 function rideUp(g,c,dt){if(!W||W.c!==c||W.open)return 0;const v=R.rideUp(g.up,c.cd-.3-g.late);if(!v){g.up=0;return 0;}const d=Math.min(g.up,v*dt);g.up-=d;g.s+=d;return v;}

 /* ---- the friends in the race ---- */
 const nameOf=i=>W?.names.get(i)||H.remotes?.[i]?.name||'A friend';
 function folk(){
  const l=[];if(!W)return l;const seen=new Set([W.me]);
  for(const i of W.ids)if(!seen.has(i)){seen.add(i);l.push(i);}
  for(const i in H.remotes||{})if(!seen.has(i)&&H.remotes[i]?.rc?.k===W.seed)l.push(i);
  return l;
 }
 function look(i){                                                             // what is known of one of them, kept when their signal is gone
  let p=W.people.get(i);if(!p)W.people.set(i,p={arc:null,t:null,quiet:0});return p;
 }
 function follow(dt){
  const c=W.c,GH=G.events2.ghosts;
  for(const i of folk()){const p=look(i),r=H.remotes?.[i],rc=r?.rc;if(rc?.k===W.seed&&typeof rc.s==='number'){if(rc.s!==p.arc){p.quiet=0;if(W.lost.delete(i))W.gone.delete(i);}p.arc=rc.s;p.at=rc.t;}   // heard again after a while: back in the race
   p.quiet=c.started?p.quiet+dt:0;p.breed=r?.breed||p.breed;if(p.t==null&&c.started&&p.quiet>9&&!W.gone.has(i)){if(p.arc!=null&&p.arc>GH.fin-9)p.t=p.at+1;else{W.gone.add(i);W.lost.add(i);G.toast('🏁 '+nameOf(i)+' has left the race. It goes on!');}}}
 }
 const RUN=()=>G.events2.ghosts,row=i=>{const p=look(i),GH=RUN(),gone=W.gone.has(i),arc=gone?-999:p.t!=null?GH.fin:p.arc??-GH.run;return {n:nameOf(i),arc,v:7.4,prog:Math.max(0,Math.min(1,(arc+GH.run)/Math.max(1,GH.fin+GH.run))),proj:p.t??R.comingHome(Math.max(-GH.run,arc),GH.fin,GH.run,W.c.t||0),done:p.t!=null,gone,human:true};};
 const rows=c=>W&&W.c===c?folk().map(row):[];
 const finals=c=>rows(c).map(r=>({n:r.n,proj:+r.proj.toFixed(1),human:true,...(r.gone&&{gone:true})}));
 const near=()=>{if(!W)return [];const l=[];for(const i of folk()){const p=H.remotes?.[i]?.parts?.group?.position;if(p)l.push(p);}return l;};

 /* ---- what the others say ---- */
 G.on('chat',(m,nm)=>{
  const r=m.race;if(!r||m.id===undefined)return;const t=now();
  if(r.done!==undefined){home(m.id,nm,r.done);return;}
  if(r.e){
   if(W&&r.seed===W.seed){if(r.up&&R.hear(W,m.id,r,t)){W.names.set(m.id,nm);if(!W.c?.started){clock();place();paint();}}return;}
   if(offer&&offer.seed===r.seed){if(typeof r.w==='number')offer.at=t+r.w;if(r.ids)offer.ids=r.ids;if(R.left(offer,t)<900)drop();else card();return;}
   heard(m,nm,r,t);return;
  }
  if(r.in!==undefined&&W&&r.in===W.seed){W.names.set(m.id,nm);if(R.mine(W)&&!(W.friends&&!N.isFriend?.(nm))&&R.comes(W,m.id,t)){G.sChime?.();G.toast('🏁 '+nm+' rides along!');tell();paint();}return;}
  if(r.out!==undefined){
   if(W&&r.out===W.seed&&W.ids.includes(m.id)){const was=W.open;R.goes(W,m.id);if(was&&R.mine(W))tell();else if(W.c?.started)G.toast('🏁 '+nm+' has left the race. It goes on!');paint();}
   if(offer&&r.out===offer.seed&&m.id===offer.id)drop();return;
  }
 });
 /* Somebody is through. When I was quicker, my card already hangs there with a guess: now it gets the true time. */
 function home(i,nm,t){
  if(W&&folk().includes(i)){const p=look(i);p.t=t;p.quiet=0;G.toast('🏁 '+nm+' is home in '+t.toFixed(1)+' s');}
  else if(after&&after.until>now()&&after.ids.has(i)){after.ids.delete(i);G.toast('🏁 '+nm+' is home in '+t.toFixed(1)+' s');G.ladder?.arrived?.(nm,t);}
 }
 let after=null;
 function heard(m,nm,r,t){
  const base=race(r.ev)||(r.fr?races().find(e=>e.route===r.rt):race(r.e));if(!base||r.fo&&!N.isFriend?.(nm))return;
  const wait=typeof r.w==='number'?r.w:Math.max(0,Math.min(R.LONGEST,(r.at||t+R.CALL)-t));if(wait<700)return;
  const o=R.wishes({laps:r.lap,logs:r.log,gifts:r.gift}),ticket=!r.fr;
  offer={id:m.id,by:nm,base,ev:ticket?base:friendly(base,o),ticket,at:t+wait,seed:r.seed||0,best:r.bt||0,ids:r.ids||[m.id]};
  E().PVP.offer={ev:offer.ev,at:offer.at,seed:offer.seed,by:nm,friendly:!ticket};G.ui.hud?.pips?.();G.sChime?.();card();
 }
 function drop(){offer=null;if(E().PVP)E().PVP.offer=null;card();G.ui.hud?.pips?.();}
 function join(){
  const o=offer,t=now();if(!o){G.toast('🏁 No race is waiting just now.');return false;}
  if(R.left(o,t)<500){G.toast('🏁 That race has already gone.');drop();return false;}
  if(o.ticket&&!ticketFor(o.ev))return false;
  drop();G.hidePanels?.();
  if(!begin({ev:o.ev,base:o.base,seed:o.seed,best:o.best,ticket:o.ticket,caller:o.id,at:o.at,ids:[...o.ids,N.net.id],open:true}))return false;
  W.names.set(o.id,o.by);last={ev:o.base.id,ticket:o.ticket,...R.wishes(o.ev)};said({in:o.seed});paint();return true;
 }

 /* ---- the row of places while you wait, and the card when somebody calls ---- */
 const css=document.createElement('style');css.textContent=`
#rtLine,#rtCall{position:fixed;left:50%;transform:translateX(-50%);z-index:13;box-sizing:border-box;background:linear-gradient(180deg,rgba(58,41,26,.95),rgba(38,26,16,.95));color:#fff8ea;border:1px solid rgba(255,226,170,.28);border-radius:18px;box-shadow:0 8px 26px rgba(20,12,4,.42);font-family:var(--display,"Nunito",system-ui,sans-serif);display:none}
#rtLine.on,#rtCall.on{display:block}#rtLine{bottom:calc(92px + env(safe-area-inset-bottom));padding:10px 14px 11px;max-width:calc(100vw - 24px)}
#rtLine .rtTop{display:flex;align-items:center;justify-content:center;gap:10px;font-size:14.5px;font-weight:800;margin:0 0 7px}#rtLine .rtTop span{color:#ffd166}.rtBar{height:5px;margin:0 4px 9px;border-radius:3px;background:rgba(255,248,234,.16);overflow:hidden}.rtBar i{display:block;height:100%;border-radius:3px;background:#ffd166;transform-origin:left}
body.rt-wait #countdown,body.rt-wait #ev2Call{visibility:hidden}
#rtLine ol{display:flex;gap:9px;justify-content:center;margin:0;padding:0;list-style:none}#rtLine li{width:76px;text-align:center;font-size:12px;font-weight:700;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#rtLine .rtPic{display:block;width:52px;height:52px;margin:0 auto 4px;border-radius:50%;overflow:hidden;background:#6d543b;border:2px solid #cdb891;box-sizing:border-box}#rtLine .rtPic>*{width:100%!important;height:100%!important;object-fit:cover;display:block;margin:0!important;border-radius:0!important}
#rtLine li.me .rtPic{border-color:#ffd166;box-shadow:0 0 0 2px rgba(255,209,102,.35)}#rtLine li.pal .rtPic{border-color:#8fdc9c;box-shadow:0 0 0 2px rgba(143,220,156,.35)}#rtLine li.no .rtPic{border-style:dashed;border-color:#a08a6c;background:rgba(255,248,234,.07)}#rtLine li.no{color:#d9c6a4}
#rtLine small{display:block;font-size:10.5px;font-weight:700;color:#d9c6a4;overflow:hidden;text-overflow:ellipsis}#rtLine li.pal small{color:#a8e6b0}
#rtLine .rtDo{display:flex;gap:9px;justify-content:center;margin-top:9px}#rtLine button,#rtCall button{min-height:44px;padding:8px 18px;border:0;border-radius:13px;font:800 14px/1.1 inherit;font-family:inherit;color:#3d2a12;background:linear-gradient(180deg,#ffdf8e,#eab54c);cursor:pointer}#rtLine button.q,#rtCall button.q{color:#fff8ea;background:rgba(255,248,234,.16)}
#rtCall{top:calc(118px + env(safe-area-inset-top));z-index:64;padding:12px 16px 13px;width:min(400px,calc(100vw - 24px))}#rtCall .rtTop{display:flex;gap:12px;align-items:center}#rtCall .rtSec{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 19px/1 inherit;color:#ffd166;border:3px solid #ffd166;font-variant-numeric:tabular-nums}#rtCall b{display:block;font-size:16px}#rtCall span{font-size:13px;color:#e8d8bb}#rtCall .rtDo{display:flex;gap:10px;margin-top:11px}#rtCall button{flex:1}
body.se-frame-open #rtLine,body.se-screen-open #rtLine,body.dialogue-open #rtLine{display:none}
@media (max-height:500px){body.rt-line #seRidePace{visibility:hidden}#rtLine{bottom:calc(8px + env(safe-area-inset-bottom));padding:6px 10px 7px}#rtLine .rtTop{margin-bottom:4px;font-size:13px}#rtLine .rtPic{width:38px;height:38px;margin-bottom:2px}#rtLine li{width:64px;font-size:11px}#rtLine .rtDo{margin-top:5px}#rtLine button{padding:6px 14px}#rtCall{top:calc(50px + env(safe-area-inset-top))}}
@media (max-width:560px){#rtLine{bottom:calc(210px + env(safe-area-inset-bottom))}#rtLine li{width:58px;font-size:11px}#rtLine ol{gap:6px}#rtLine .rtPic{width:44px;height:44px}#rtCall{top:calc(176px + env(safe-area-inset-top))}}
${`§{color:#4a3526;margin:0 0 14px;padding:16px 18px 18px;border-radius:18px;background:linear-gradient(180deg,#fffdf6,#fbf3df);border:1px solid #e4d5b8;box-shadow:0 3px 12px rgba(70,45,20,.12)}
§ h3{margin:0 0 3px;font:800 20px/1.2 var(--display,inherit);color:#3d2a18}§ p{margin:0 0 12px;font-size:13.5px;line-height:1.45;color:#6b5540}
§ button{margin:0;box-sizing:border-box;cursor:pointer;text-shadow:none;letter-spacing:0;font-family:inherit;transform:none}
§ .rtpRow{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:11px;margin:0 0 15px}
§ .rtpCard{grid-column:span 3;position:relative;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;width:auto;min-width:0;min-height:0;padding:0;overflow:hidden;text-align:left;white-space:normal;border-radius:14px;background:#fffdf6;border:2px solid #e4d5b8;box-shadow:0 2px 7px rgba(70,45,20,.12);color:#3d2a18}
§ .rtpCard:nth-child(n+5){grid-column:span 4}§ .rtpCard img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;margin:0;border-radius:0;background:linear-gradient(180deg,#a9cbe0,#7da866)}§ .rtpCard:nth-child(n+5) img{aspect-ratio:64/27}
§ .rtpCard b{display:block;padding:8px 11px 0;font-size:14px;font-weight:800;line-height:1.2;color:#3d2a18}§ .rtpCard small{display:block;padding:3px 11px 10px;font-size:11.5px;font-weight:600;line-height:1.35;color:#80684c}§ .rtpCard .rtpWish{margin-top:auto;padding-top:0;color:#5c4635}§ .rtpCard .rtpWish:empty{display:none}
§ .rtpCard[aria-pressed=true]{border-color:#dc9a26;background:#fff6dd;box-shadow:0 0 0 3px rgba(226,163,59,.4),0 4px 12px rgba(70,45,20,.2)}§ .rtpCard[aria-pressed=true]:after{content:'';position:absolute;top:8px;right:8px;width:24px;height:24px;border-radius:50%;background:#dc9a26 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6.5 12.5l3.7 3.7 7.3-8'/%3E%3C/svg%3E") center/20px no-repeat;box-shadow:0 1px 5px rgba(40,25,8,.45)}
§ button:focus-visible{outline:3px solid #3f8f4c;outline-offset:2px}
§ .rtpSet{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px 18px;margin:0 0 16px}§ .rtpSet>div>span{display:block;font-size:12px;font-weight:800;color:#80684c;margin:0 0 5px}
§ .rtpSeg{display:flex;border-radius:13px;background:#ecdfc4;padding:3px;gap:3px;border:0}§ .rtpSeg button{flex:1 1 0;width:auto;min-width:0;min-height:40px;display:grid;place-items:center;text-align:center;padding:4px 8px;border:0;border-radius:10px;background:transparent;box-shadow:none;font-size:13px;font-weight:700;line-height:1.15;color:#6b5540;white-space:normal}§ .rtpSeg button[aria-pressed=true]{background:linear-gradient(180deg,#ffdc86,#efbd55);color:#3d2a12;font-weight:800;box-shadow:0 1px 4px rgba(70,45,20,.3)}
§ .rtpGo{display:flex;align-items:center;gap:16px;flex-wrap:wrap}§ .rtpGo>button{flex:0 0 auto;width:auto;min-height:54px;padding:12px 40px;border:0;border-radius:16px;font:800 19px/1.1 var(--display,inherit);color:#3d2a12;background:linear-gradient(180deg,#ffdf8e,#e6ab3c);box-shadow:0 3px 0 #b5802a,0 7px 16px rgba(70,45,20,.25)}§ .rtpGo>button:active{transform:translateY(2px);box-shadow:0 1px 0 #b5802a}§ .rtpGo>span{flex:1;min-width:190px;font-size:12.5px;line-height:1.45;color:#6b5540}
§ .rtpOffer{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:10px 14px;border-radius:14px;background:#e6f3df;border:2px solid #8cc08a}§ .rtpOffer b{flex:1}§ .rtpOffer button{width:auto;min-height:44px;padding:8px 20px;border:0;border-radius:12px;font:800 14px/1 inherit;background:#3f8f4c;color:#fffdf6}
@media (max-height:500px),(max-width:640px){§{padding:12px 12px 14px}§ p{font-size:12.5px;line-height:1.35;margin-bottom:9px}§ .rtpRow{display:flex;gap:9px;overflow-x:auto;scroll-snap-type:x proximity;padding:4px 4px 10px;margin:0 -4px 6px;-webkit-overflow-scrolling:touch}§ .rtpCard,§ .rtpCard:nth-child(n+5){flex:0 0 150px;scroll-snap-align:center}§ .rtpCard:nth-child(n+5) img{aspect-ratio:16/9}§ .rtpCard b{font-size:13px}§ .rtpCard small{font-size:11px}}`.replace(/\{([^{}]+)\}/g,(m,b)=>'{'+b.split(';').filter(Boolean).map(x=>x+'!important').join(';')+'}').replace(/§/g,':root:root #pvpPanel .rtp.rtp')}`;
 document.head.appendChild(css);
 const line=document.createElement('div');line.id='rtLine';line.setAttribute('role','status');document.body.appendChild(line);
 const ring=document.createElement('div');ring.id='rtCall';ring.setAttribute('role','dialog');ring.setAttribute('aria-label','Somebody calls a race');document.body.appendChild(ring);
 const pic=(breed,alt)=>breed&&G.ui.k?.thumb?.(breed,{size:52,alt})||'';
 function paint(){
  const c=W?.c;document.body.classList.toggle('rt-wait',!!(W&&c&&!c.started&&W.open&&W.near));document.body.classList.toggle('rt-line',!!(W&&c&&!c.started&&!c.done));if(!W||!c||c.started||c.done){line.classList.remove('on');return;}
  const li=(cls,breed,name,what)=>'<li class="'+cls+'"><span class="rtPic">'+pic(breed,'')+'</span>'+esc(name)+'<small>'+what+'</small></li>';
  let html=li('me',(H.ridden()||{}).breed,'You','ready');for(const i of folk())html+=li('pal',H.remotes?.[i]?.breed,nameOf(i),'friend');
  const free=R.filled(W.ids.length);
  if(W.open&&W.near)for(let k=0;k<free;k++)html+=li('no',null,'free','friend?');
  else for(const n of c.mix.names.slice(0,free)){const w=G.raceRiders?.who(n);html+=li('',w?.breed,w?.name||n,'computer');}
  const mine=R.mine(W)&&W.open&&W.near;
  line.innerHTML='<div class="rtTop">'+esc(W.base.name)+(W.ev.laps>1?' · 2 rounds':'')+(W.open&&W.near?' · <span>friends can come</span>':'')+'</div>'+(W.open&&W.near?'<div class="rtBar"><i id="rtSec"></i></div>':'')+'<ol>'+html+'</ol>'+(mine?'<div class="rtDo"><button data-rt="now">Start now</button><button class="q" data-rt="longer">Wait longer</button></div>':'');
  line.classList.add('on');
 }
 function calm(){return !G.course.get()&&(G.save.fresh()?.story?.era??2)===2&&!P.flying&&!document.body.classList.contains('dialogue-open')&&!document.body.classList.contains('vt-film');}
 function card(){
  if(!offer||!calm()){ring.classList.remove('on');return;}
  ring.innerHTML='<div class="rtTop"><div class="rtSec" id="rtLeft"></div><div><b>'+esc(offer.by)+' calls a race</b><span>'+esc(offer.base.name)+(offer.ev.laps>1?' · 2 rounds':'')+(offer.ticket?' · takes one race ticket':' · free')+'</span></div></div><div class="rtDo"><button data-rt="join">Ride along</button><button class="q" data-rt="no">Not now</button></div>';
  ring.classList.add('on');
 }
 const press=e=>{const k=e.target.closest?.('[data-rt]')?.dataset.rt;if(!k)return;e.preventDefault();e.stopPropagation();const t=now();
  if(k==='join')join();else if(k==='no')drop();else if(W&&k==='now'&&R.atOnce(W,t)||W&&k==='longer'&&R.longer(W,t)){clock();tell();paint();}};
 for(const el of [line,ring]){el.addEventListener('click',press);el.addEventListener('pointerdown',e=>e.stopPropagation());el.addEventListener('keydown',e=>{if(['Enter','Space'].includes(e.code)&&e.target.closest('button'))e.stopPropagation();});}

 G.on('tick',dt=>{
  const c=G.course.get(),t=now();
  if(offer){const l=R.left(offer,t);if(l<500||!calm())(l<500?drop:card)();else{const el=$('rtLeft'),n=String(Math.ceil(l/1000));if(!el)card();else if(el.textContent!==n)el.textContent=n;}}
  if(!W)return;
  if(c!==W.c){
   if(W.c?.finished&&!W.done){W.done=true;prepare();}
   if(W.c?.finished)after={until:t+90000,ids:new Set(folk().filter(i=>look(i).t==null&&!W.gone.has(i)))};else if(W.ids.length>1)said({out:W.seed});
   W=null;paint();return;
  }
  if(!c.started){
   if(W.near)c.cd=Math.min(c.cd,Math.max(.02,R.left(W,t)/1000));                // a slow frame must not make me start after my friends
   if(W.open&&(R.closes(W,t)||c.cd*1000<=R.CLOSE)||!W.shut&&!W.open&&c.cd*1000<=R.CLOSE){W.shut=true;shut();}
   const el=$('rtSec');if(el)el.style.transform='scaleX('+Math.max(0,Math.min(1,(c.cd*1000-R.CLOSE)/8000)).toFixed(3)+')';
  }else if(!W.off){W.off=true;paint();}
  if(W.ids.length>1||W.near)follow(dt);
 });

 /* ---- the page in the Race Club ---- */
 const metres=ev=>{let r=(T.RACE_ROUTES[ev.route]||[]),d=0;for(let i=0;i<r.length-1;i++)d+=Math.hypot(r[i+1][0]-r[i][0],r[i+1][1]-r[i][1]);return Math.round(d/10)*10;};
 const cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
 function page(s){
  prepare();const K=G.seFrame,view=G.seEvents?.venueView,tix=E().tix(s||{}),club=online();
  const cards=races().map(ev=>{const v=K&&view?view(ev):null,shot=v?K.snap(v):null,cut=G.raceCuts?.plan(ev);
   return '<button type="button" class="rtpCard" data-fx="rt:ev:'+ev.id+'" aria-pressed="'+(pick.ev===ev.id)+'">'+(v?'<img alt="" data-snap="'+esc(v.key)+'"'+(shot?.url?' src="'+shot.url+'"':'')+'>':'')+'<b>'+esc(ev.name)+'</b><small>'+esc(ev.town)+' · '+metres(ev)+' m'+(cut?'<br>Short cut: '+esc(cut.over):'')+'</small><small class="rtpWish">'+(G.raceWishes?.small?.(ev)||'')+'</small></button>';}).join('');
  const seg=(key,label,list)=>'<div><span>'+label+'</span><div class="rtpSeg" role="group" aria-label="'+label+'">'+list.map(([v,t])=>'<button type="button" data-fx="rt:set:'+key+':'+v+'" aria-pressed="'+(String(pick[key])===String(v))+'">'+t+'</button>').join('')+'</div></div>';
  return '<section class="rtp"><h3>Race together</h3><p>There are always five horses on the line. Friends come first, and the computer rides for the free places.</p>'
   +(offer?'<div class="rtpOffer"><b>'+esc(offer.by)+' calls a race: '+esc(offer.base.name)+'</b><button type="button" data-fx="rt:join">Ride along</button></div>':'')
   +'<div class="rtpRow">'+cards+'</div><div class="rtpSet">'
   +seg('ticket','What for',[['false','For fun, free'],['true','For points']])
   +(pick.ticket?'':seg('laps','Rounds',[[1,'One'],[2,'Two']])+seg('logs','Logs on the track',[['true','Yes'],['false','No']])+seg('gifts','Gifts and tricks',[['true','Yes'],['false','No']]))
   +(club?seg('who','Who may ride along',[['club','My club'],['friends','Friends'],['me','Just me']]):'')
   +'</div><div class="rtpGo"><button type="button" data-fx="rt:go">Line up!</button><span>'
   +(pick.ticket?'It takes one race ticket, you have '+tix+'. Every rider you beat gives you racing points. ':'')+(!N.SOCIAL||pick.who==='me'?'You ride against four riders from the other ranches.':club?'Friends who are near get a card and eight seconds to come. You can wait longer or start at once.':'You are not in a club just now, so you ride against four riders from the other ranches.')+'</span></div></section>';
 }
 function openPage(id){if(race(id))pick.ev=id;G.hidePanels();setTimeout(()=>{G.ui.open('pvpPanel');setTimeout(()=>document.querySelector('#pvpPanel .rtpCard[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'}),60);},30);}
 G.ui.action('rt',a=>{
  const k=a[0];
  if(k==='ev'&&race(a[1]))pick.ev=a[1];
  else if(k==='set'){if(a[1]==='ticket')pick.ticket=a[2]==='true';else Object.assign(pick,R.wishes({...pick,[a[1]]:a[1]==='laps'?+a[2]:a[1]==='who'?a[2]:a[2]==='true'}));}
  else if(k==='go'){G.hidePanels();call({...pick});return;}
  else if(k==='join'){join();return;}
  else if(k==='again'){G.hidePanels();call(last||pick);return;}
  else if(k==='open'){openPage(a[1]);return;}
  const x=document.querySelector('#pvpPanel .rtpRow')?.scrollLeft;G.ui.rerender('pvpPanel');const row=document.querySelector('#pvpPanel .rtpRow');if(row&&x)row.scrollLeft=x;
 });

 G.raceTogether={call,join,page,openPage,hold,rideUp,rows,finals,near,races,pick,
  get calling(){return !!W&&!W.c;},offer:()=>offer,
  state:()=>W&&{seed:W.seed,ids:[...W.ids],open:W.open,mine:R.mine(W),left:R.left(W,now()),seat:R.seat(W),gone:[...W.gone],ticket:W.ticket,ev:W.ev.id,base:W.base.id,folk:folk().map(i=>({id:i,...look(i)}))}};
}
