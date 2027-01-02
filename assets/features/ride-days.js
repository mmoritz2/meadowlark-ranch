/* Feature package 'ride-days': one page with the games of the ride days and one long row of forty gifts. This file only
   holds the door, the page and what is remembered; a game (assets/ride-days/) is fetched when somebody wants to ride it. */
import * as K from '../ride-days/rules.mjs?v=firefly-1';
export const id='ride-days';
export function install(G){
 const S=G.save,P=G.horse?.player,T=G.tables;if(!P)return;
 let game=null,UI=null,SUI=null,FUI=null,last=null;const made={},loading={};   // `game` is the one that is being ridden
 const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),kept=()=>K.clean(S.fresh()?.rideDays),ver='?v=1';
 const GAME={tall:{fetch:()=>import('../ride-days/tall-ride.js?v=old-homes-1').then(m=>m.createTallRide),say:'📦 Wren is fetching the parcels.',busy:'Bring the post round first, or press the cross.',fly:'Not with a tower on your back! Bring the post round first.'},
  mill:{fetch:()=>import('../ride-days/mill-ride.js?v=steady-now-1').then(m=>m.createMillRide),say:'The mill run is being set up.',busy:'Ride the mill run to its end first, or press the cross.',fly:'Not between the ropes! Ride the mill run to its end first.'},
  steady:{fetch:()=>import('../ride-days/steady-ride.js?v=families-1').then(m=>m.createSteadyRide),say:'Somebody has lost a horse.',busy:'Bring the runaway home first, or press the cross.',fly:'Wings would frighten it even more! Bring the runaway home first.'},
  firefly:{fetch:()=>import('../ride-days/firefly-ride.js?v=1').then(m=>{FUI=m;return m.createFireflyRide;}),say:'The fireflies are waking up.',busy:'Ride until the light is out, or press the cross.',fly:'No wings tonight! The fireflies stay low.'}};
 const load=(k='tall')=>made[k]?Promise.resolve(made[k]):loading[k]||=Promise.all([GAME[k].fetch(),import('../ride-days/ui.js?v=steady-now-1'),k==='steady'?import('../ride-days/steady-ui.js?v=1'):null]).then(async([make,u,v])=>{UI=u;if(v)SUI=v;return made[k]=await make({G,onDone:done,onCard:card});}).catch(e=>{console.error('ride days',e);G.toast('This ride could not be fetched. Please try again in a little while.');return null;}).finally(()=>{loading[k]=null;});
 /** '' when she may start now, or one short reason */
 function why(){
  if(G.showDay?.state)return 'Ride to the last bow first.';  if(P.onFoot||G.onFoot?.on)return 'Sit on your horse first.';if(P.flying)return 'Land first.';
  if(G.course?.get?.())return 'Finish your event first.';if(G.course?.drillActive?.())return 'Finish your lesson first.';if(G.trail?.ride)return 'Finish your trail ride first.';
  if(G.airSchool?.active?.())return 'Land first.';if(G.rescueRide?.snapshot?.().active)return 'Bring the horse home first.';if(G.roundup?.state?.().active)return 'Finish the roundup first.';
  if(G.valleyTales?.busy)return 'Finish your tale first.';if(G.wreathRoad?.feast?.ride?.on||G.letterDay?.feast?.ride?.on)return 'Finish your ride first.';if(G.worldPkg?.vehicle?.())return 'Finish your balloon or ferry ride first.';
  if(G.photoPause||G.cam?.isFree?.())return 'Close the camera first.';if(G.renderer?.xr?.isPresenting)return 'Take the headset off for this ride.';return '';
 }
 let rounds=0,asked=null;
 async function start(mode='calm'){
  if(asked)return false;const no=why();if(no){G.toast(no);return false;}asked=mode;
  const kind=K.GAMES[mode]?.game||'tall';if(!made[kind])G.toast(GAME[kind].say);
  const g=await load(kind);asked=null;if(!g)return false;const late=why();if(late){G.toast(late);return false;}
  G.hidePanels?.();G.seFrame?.settle?.();G.dialogue?.settle?.();const n=kept()[mode]?.rounds||0,bad=(game?.drop(),game=g).start({mode,back:n%2===1,turn:rounds++});if(bad){G.toast(bad);return false;}return true;
 }
 /* ---- the row ---- */
 const FOOD=T?.FOODS3||{},label={carrot:'carrots',apple:'apples',oats:'bowls of oat mash',truffle:'truffles'};
 function view(g){
  if(g.k==='coins')return {name:g.n+' coins',emoji:'🪙'};if(g.k==='gems')return {name:g.n+' gems',emoji:'💎'};if(g.k==='tickets')return {name:g.n+' race tickets',emoji:'🎟️'};
  if(g.k==='food')return {name:g.n+' '+(label[g.id]||g.id),emoji:FOOD[g.id]?.emoji||{carrot:'🥕',apple:'🍎',oats:'🥣',truffle:'🍄'}[g.id]||'🥕'};
  const i=G.boutique?.item?.(g.id);return {name:i?.name||'Something to wear',img:i?.pic||'',text:i?.desc||''};
 }
 const face=(v,size=64)=>v.img?'<img src="'+esc(v.img)+'" alt="" loading="lazy" decoding="async">':'<span class="rdFace" style="font-size:'+Math.round(size*.62)+'px">'+v.emoji+'</span>';
 /** open the next gift that has been earned. Whoever owns the piece already gets coins for it. */
 function openGift(){
  let out=null;S.sync(s=>{const r=K.clean(s.rideDays),w=K.row(r);if(!w.ready){s.rideDays=r;return;}const g=K.giftAt(r.opened),i=g.k==='wear'?G.boutique?.item?.(g.id):null;out={g,...view(g),place:r.opened+1};r.opened++;s.rideDays=r;
   if(g.k==='coins')G.money.payReward(s,{c:g.n});else if(g.k==='gems')G.money.payReward(s,{g:g.n});else if(g.k==='tickets')s.tickets=(s.tickets||0)+g.n;
   else if(g.k==='food'){s.items=s.items||{};s.items[g.id]=(s.items[g.id]||0)+g.n;}
   else if(!i||G.boutique.owned(g.id,s)){const n=Math.max(150,Math.round((i?.coins||400)*.6/10)*10);G.money.payReward(s,{c:n});out.instead=n;}
   else if(i.kind==='horse'){(s.accInv||={})[g.id]=true;}else{s.boutique=s.boutique||{own:{},wear:{}};(s.boutique.own||={})[g.id]=Date.now();}});
  if(out){G.money.refreshWallet?.();G.sGem?.();last=out;G.ui?.rerender?.('rideDaysPanel');}return out;
 }
 const told=o=>o.instead?'You have the '+esc(o.name)+' already, so here are '+o.instead+' coins.':o.g.k==='wear'?esc(o.text||'You find it in your wardrobe.'):'It is in your bag.';
 /* ---- after a round ---- */
 function done(r){
  const given=r.game==='mill'?r.ribbons:r.game==='steady'?r.hearts:r.game==='firefly'?7-r.place:r.given;let w=null,c=0;S.sync(s=>{w=K.record(s.rideDays,{mode:r.mode,given,time:r.game==='firefly'?r.held:r.time,stamps:r.stamps});s.rideDays=w.rec;c=K.coins(given,9,r.mode);if(c)G.money.payReward(s,{c});});
  G.money.refreshWallet?.();G.quest?.dailyEvt?.('trail',1);G.run('rideDay',r.game||'tall',r);return {coins:c,first:w?.first,more:w?.more,quick:w?.quick,row:K.row(w?.rec)};
 }
 const clockOf=t=>{t=Math.round(t);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
 function paint(r,gift=null){
  if(r.game==='steady')return paintSteady(r,gift);if(r.game==='firefly')return paintFirefly(r,gift);
  const p=r.paid,w=K.row(kept()),mill=r.game==='mill',n=mill?r.ribbons:r.given,title=mill?(n>=3?'All three ribbons!':n===2?'Two ribbons home':n===1?'One brave ribbon':'Home, and dusted with flour'):n>=9?'All nine parcels!':n>=6?'A proper post round':n>=1?'The post has arrived':'Home again',news=p.quick?(mill?'Your fastest ride with all three':'Your fastest whole tower'):p.more?(mill?'More ribbons than ever before':'More parcels than ever before'):'';
  return '<h2>'+title+'</h2><div class="rdStars" role="img" aria-label="'+r.stars+' of 3 stars">'+UI.stars(r.stars)+'</div>'+(mill?'<div class="rdRib" role="img" aria-label="'+n+' of 3 ribbons">'+UI.ribbonsPic(n)+'</div><p>'+n+' of 3 ribbons in ':'<div class="rdParcels" role="img" aria-label="'+n+' of 9 parcels">'+Array.from({length:9},(_,i)=>'<u'+(i<n?'':' class="no"')+'></u>').join('')+'</div><p>'+n+' of 9 parcels in ')+clockOf(r.time)+(p.coins?' · +'+p.coins+' coins':'')+'</p>'+(news?'<p><b>'+news+'</b></p>':'')+foot(r,gift);
 }
 /* the lower half of the card is the same for every game: the gift, the way to the next one, and what now */
 function foot(r,gift){
  const w=K.row(kept()),nv=view(K.giftAt(w.next));
  return ''
   +(gift?'<div class="rdGift">'+face(gift,76)+'<div><b>'+esc(gift.name)+'</b>'+told(gift)+'</div></div>':'')
   +'<div class="rdBar"><span>+'+r.stamps+(r.stamps===1?' stamp':' stamps')+'</span><i><u style="width:'+Math.round(Math.min(1,w.ready?1:w.have/w.need)*100)+'%"></u></i><span>'+(w.ready?(w.ready===1?'A gift is waiting':w.ready+' gifts are waiting'):w.have+' of '+w.need)+'</span></div>'+(w.ready?'':'<p style="font-size:15px">Next gift: '+esc(nv.name)+'</p>')
   +'<div class="rdDo">'+(w.ready?'<button type="button" class="open first" data-rd="gift">Open your gift</button>':'')+'<button type="button" class="'+(w.ready?'':'first')+'" data-rd="again">Once more</button><button type="button" data-rd="page">All gifts</button><button type="button" data-rd="on">Ride on</button></div>';
 }
 function paintSteady(r,gift){
  const p=r.paid,n=r.hearts,news=p.quick?'Your fastest ride with all three hearts':p.more?'Calmer than ever before':'';
  return '<h2>'+esc(r.horse)+' is home!</h2><div class="rdStars" role="img" aria-label="'+r.stars+' of 3 stars">'+UI.stars(r.stars)+'</div><div class="rdHearts" role="img" aria-label="'+n+' of 3 hearts">'+SUI.heartsPic(n)+'</div><p>'+(n>=3?'It was never frightened again':n===2?'It was frightened once':n===1?'It was frightened twice':'A hard ride, and still it came along')+' · '+clockOf(r.time)+(p.coins?' · +'+p.coins+' coins':'')+'</p>'+(r.wrong?'<p>You asked '+(r.wrong===1?'one person':r.wrong+' people')+' too many. Look at what it wears!</p>':'')+(news?'<p><b>'+news+'</b></p>':'')+foot(r,gift);
 }
 const PLACE=['','You kept the light!','So close!','A bright evening','Fourth in the glow','Fifth in the glow','A lovely evening ride'];
 function paintFirefly(r,gift){
  const p=r.paid,news=p.quick&&!p.first?'Longer than ever before':p.more?'Your best place so far':'';
  return '<h2>'+PLACE[r.place]+'</h2><div class="rdStars" role="img" aria-label="'+r.stars+' of 3 stars">'+UI.stars(r.stars)+'</div>'+FUI.tablePic(r.table)+'<p>You had the light for '+r.held+' seconds'+(p.coins?' · +'+p.coins+' coins':'')+(news?'<br><b>'+news+'</b>':'')+'</p>'+foot(r,gift);
 }
 let shown=null;
 function card(op,r){
  if(op==='show'){shown=r;game.ui.card(paint(r));return;}
  if(op==='gift'){const g=openGift();if(g)game.ui.card(paint(shown,g));return;}
  const mode=shown?.mode||'calm';shown=null;game.drop();if(op==='again')start(mode);else if(op==='page')open();
 }
 /* ---- the page ---- */
 const CSS=`
#rideDaysPanel .rpGames{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:16px}
#rideDaysPanel .rpGame{display:flex;flex-direction:column;background:#fffaf0;border:1px solid #dcccae;border-radius:18px;overflow:hidden;box-shadow:0 2px 8px rgba(70,45,20,.12)}
#rideDaysPanel .rpPic{position:relative;aspect-ratio:9/5;flex:none;overflow:hidden;background:#b9c4a4}#rideDaysPanel .rpPic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#rideDaysPanel .rpText{flex:1;padding:16px 20px 18px;display:flex;flex-direction:column;gap:8px}#rideDaysPanel .rpText h3{margin:0;font-size:26px;line-height:1.15;color:#33241a}#rideDaysPanel .rpText p{margin:0;font-size:16px;line-height:1.45;color:#5a4634}
#rideDaysPanel .rpBest{display:flex;align-items:center;gap:8px;font-weight:800;font-size:15px;color:#6b4d22;min-height:26px}#rideDaysPanel .rpBest svg{width:22px;height:22px;flex:none}
@media(min-width:656px) and (max-width:971px){#rideDaysPanel .rpGame:last-child:nth-child(odd){grid-column:1/-1;flex-direction:row}#rideDaysPanel .rpGame:last-child:nth-child(odd) .rpPic{flex:0 0 calc(50% - 8px)}#rideDaysPanel .rpGame:last-child:nth-child(odd) .rpPic img{height:100%;aspect-ratio:auto}#rideDaysPanel .rpGame:last-child:nth-child(odd) .rpText{flex:1}}
#rideDaysPanel .rpDo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:auto}#rideDaysPanel .rpDo div{font-size:14px;color:#6b5540;line-height:1.3;margin-top:5px}
#rideDaysPanel.rpP .rpDo button{width:100%;min-height:50px;font-size:17px}
#rideDaysPanel .rpRow{margin-top:18px}#rideDaysPanel .rpHead{display:flex;align-items:baseline;justify-content:space-between;gap:14px;margin:0 4px 8px}#rideDaysPanel .rpHead b{font-size:20px;white-space:nowrap;color:#fff6e2}#rideDaysPanel .rpHead span{font-size:15px;text-align:right;font-weight:700;color:#f0dfbd}
#rideDaysPanel .rpLine{display:flex;gap:10px;overflow-x:auto;padding:4px 4px 12px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
#rideDaysPanel .rpGift{position:relative;flex:0 0 128px;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px 12px;border-radius:14px;background:#fffaf0;border:1px solid #dcccae;text-align:center;color:#3b2c1a;box-sizing:border-box}
#rideDaysPanel .rpGift .rpFace{width:84px;height:84px;display:grid;place-items:center}#rideDaysPanel .rpGift img{width:84px;height:84px;object-fit:contain;display:block}#rideDaysPanel .rpGift .rdFace{line-height:1}#rideDaysPanel .rpGift .rdFace .noe{width:52px;height:52px}
#rideDaysPanel .rpGift b{font-size:14.5px;line-height:1.2;min-height:35px;display:flex;align-items:center}#rideDaysPanel .rpGift small{font-size:13px;font-weight:700;color:#8a6a3a;min-height:20px}
#rideDaysPanel .rpGift i.no{position:absolute;left:8px;top:7px;font:800 13px/1 inherit;font-style:normal;color:#a58a60}
#rideDaysPanel .rpGift.had{background:#efe6d2}#rideDaysPanel .rpGift.had .rpFace,#rideDaysPanel .rpGift.had b{opacity:.55}#rideDaysPanel .rpGift.had small{color:#3f7048}
#rideDaysPanel .rpGift.ready{border:2px solid #d08b35;background:#fff3d6;box-shadow:0 0 0 3px rgba(208,139,53,.22)}#rideDaysPanel .rpGift.next{border:2px solid #b79b68}
#rideDaysPanel .rpGift .bar{width:100%;height:9px;border-radius:6px;background:#e6dabd;overflow:hidden}#rideDaysPanel .rpGift .bar u{display:block;height:100%;background:#d08b35;border-radius:6px}
:root:root #rideDaysPanel .rpOpen.rpOpen{min-height:44px!important;width:100%!important;padding:0 6px!important;font-size:15px!important;background:#c77a2a!important;color:#fff!important;border:0!important;border-radius:11px!important}
#rideDaysPanel .rpNew{display:flex;align-items:center;gap:16px;margin-top:16px;padding:12px 18px;border-radius:16px;background:#fff3d6;border:2px solid #d08b35;color:#3b2c1a}#rideDaysPanel .rpNew img{width:96px;height:96px;object-fit:contain}#rideDaysPanel .rpNew .rdFace .noe{width:60px;height:60px}#rideDaysPanel .rpNew b{display:block;font-size:20px}#rideDaysPanel .rpNew div{font-size:15px;line-height:1.4}
@media(max-width:700px){#rideDaysPanel .rpText{padding:14px 16px 16px}#rideDaysPanel .rpText h3{font-size:23px}}
@media(min-width:656px){#rideDaysPanel .rpGames{grid-template-columns:1fr 1fr}#rideDaysPanel .rpPic{aspect-ratio:9/4}}
@media(max-height:480px){#rideDaysPanel .rpPic{aspect-ratio:2.6}#rideDaysPanel .rpText{padding:12px 16px;gap:5px}#rideDaysPanel .rpText h3{font-size:21px}#rideDaysPanel .rpText p{font-size:14.5px;line-height:1.35}#rideDaysPanel .rpDo div{font-size:13px}#rideDaysPanel.rpP .rpDo button{min-height:44px}#rideDaysPanel .rpRow{margin-top:12px}}
`;
 let styled=false,slide=false;
 function best(b,all=9){return b.rounds?'Best '+b.most+' of '+all+(b.fast?', all '+(all===9?'nine':'three')+' in '+clockOf(b.fast):''):'Not ridden yet';}
 const evening=b=>b.rounds?'Best place '+(7-b.most)+' of 6, '+b.fast+' s of light':'Not ridden yet';
 function gift(i,r,w){
  const g=K.giftAt(i),v=view(g),had=i<r.opened,ready=!had&&i<r.opened+w.ready,next=i===w.next,first=i===r.opened&&ready;
  return '<div class="rpGift'+(had?' had':ready?' ready':next?' next':'')+'" data-place="'+(i+1)+'"><i class="no">'+(i+1)+'</i><div class="rpFace">'+face(v,84)+'</div><b>'+esc(v.name)+'</b>'+(had?'<small>Yours</small>':first?'<button type="button" class="rpOpen" data-fx="ridedays:gift">Open</button>':ready?'<small>Waiting for you</small>':next?'<div class="bar"><u style="width:'+Math.round(w.have/w.need*100)+'%"></u></div><small>'+w.have+' of '+w.need+' stamps</small>':'<small>'+K.cost(i)+' stamps</small>')+'</div>';
 }
 function render(){
  if(!styled){styled=true;const css=document.createElement('style');css.id='rideDaysPageCss';css.textContent=CSS;document.head.append(css);}
  const r=kept(),w=K.row(r),all=Math.max(40,w.next+1),from=r.opened>=40?Math.max(0,r.opened-3):0,panel=document.getElementById('rideDaysPanel');panel?.classList.add('rpP');slide=true;const most=Math.max(r.calm.most,r.windy.most),star=n=>n>=9?3:n>=6?2:n>0?1:0,ribs=Math.max(r.slow.most,r.quick.most),mills=r.slow.rounds+r.quick.rounds,hrts=Math.max(r.shy.most,r.wild.most),runs=r.shy.rounds+r.wild.rounds,dk=r.dusk||{rounds:0,most:0,fast:0},nt=r.night||{rounds:0,most:0,fast:0},glow=Math.max(dk.most,nt.most);
  const S5='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7l-6.4 3.5L7 14.1 1.7 9.1l7.2-.9z" ';
  setTimeout(()=>{const L=document.querySelector('#rideDaysPanel .rpLine'),q=L?.querySelector('.ready,.next');if(slide&&L&&q){slide=false;L.scrollLeft=q.offsetLeft-L.offsetLeft-L.clientWidth/2+q.offsetWidth/2;}},0);
  const line=n=>'<div class="rpBest">'+[0,1,2].map(i=>S5+'fill="'+(i<n?'#e2a52c':'#e6dabd')+'"/></svg>').join('')+'</div>',two=(a,ta,sa,b,tb,sb)=>'<div class="rpDo"><div><button type="button" class="claimBtn" data-fx="ridedays:go:'+a+'">'+ta+'</button><div>'+sa+'</div></div><div><button type="button" data-fx="ridedays:go:'+b+'">'+tb+'</button><div>'+sb+'</div></div></div>';
  return '<div class="rpGames"><section class="rpGame"><div class="rpPic"><img src="assets/ride-days/tall-post.webp'+ver+'" alt="A horse with a tall tower of parcels behind the saddle"></div><div class="rpText"><h3>The Tall Post</h3><p>Nine parcels stand behind your saddle, and nine people wait for them. Ride softly: the tower leans when you turn, start and stop. A parcel that slides off lies in the grass until you ride over it.</p>'
   +line(star(most))+two('calm','Calm day',best(r.calm),'windy','Windy day',r.windy.rounds?best(r.windy):'Gusts, and more stamps')+'</div></section>'
   +'<section class="rpGame"><div class="rpPic"><img src="assets/ride-days/mill-run.webp'+ver+'" alt="A horse trots between two swinging flour sacks"></div><div class="rpText"><h3>The Mill Run</h3><p>Sacks swing, sails turn, a barrel rolls and buckets tip over. Pick your moment and slip through. Every bump costs a ribbon from your saddle, and one of them can be fetched back.</p>'
   +line(ribs>=3?3:ribs>0?2:mills?1:0)+two('slow','Slow wheels',best(r.slow,3),'quick','Quick wheels',r.quick.rounds?best(r.quick,3):'Faster, and more stamps')+'</div></section>'
   +'<section class="rpGame"><div class="rpPic"><img src="assets/ride-days/steady-now.webp'+ver+'" alt="A rider gallops beside a frightened horse"></div><div class="rpText"><h3>Steady Now</h3><p>A frightened horse runs through the valley. Ride up beside it and breathe with it until it stands. Then look closely: somebody is missing it, and what it wears tells you who.</p>'
   +line(hrts>=3?3:hrts>0?2:runs?1:0)+two('shy','Shy horse',best(r.shy,3),'wild','Wild one',r.wild.rounds?best(r.wild,3):'It shies, and more stamps')+'</div></section>'
   +'<section class="rpGame"><div class="rpPic"><img src="assets/ride-days/firefly.webp'+ver+'" alt="A rider with a swarm of fireflies gallops over an evening meadow"></div><div class="rpText"><h3>The Firefly</h3><p>Six riders on an evening meadow, and one light. Ride up close and it comes to you. Now everybody is after you! Whoever keeps the light longest wins.</p>'
   +line(glow>=6?3:glow>=4?2:dk.rounds+nt.rounds?1:0)+two('dusk','At dusk',evening(dk),'night','By night',nt.rounds?evening(nt):'Two lights, and more stamps')+'</div></section></div>'
   +(last?'<div class="rpNew">'+face(last,96)+'<div><b>'+esc(last.name)+'</b>'+told(last)+'</div></div>':'')
   +'<section class="rpRow"><div class="rpHead"><b>Forty gifts</b><span>'+(r.opened>=40?'All forty are yours. Now a purse of coins every ten stamps':'Every ride brings stamps · '+r.opened+' of 40')+'</span></div><div class="rpLine">'+Array.from({length:all-from},(_,k)=>gift(from+k,r,w)).join('')+'</div></section>';
 }
 G.ui?.panel?.({id:'rideDaysPanel',title:'Ride days',render});
 function open(){last=null;G.ui?.open?.('rideDaysPanel');G.ui?.rerender?.('rideDaysPanel');}
 G.ui?.action?.('ridedays',a=>{if(a?.[0]==='go')start(K.GAMES[a[1]]?a[1]:'calm');else if(a?.[0]==='gift')openGift();else open();});
 /* ---- the game runs with the world ---- */
 G.on('tick',dt=>{game?.tick(dt);});G.on('lighting',dt=>{game?.draw(dt);});G.on('ride',R=>{game?.ride(R);});G.on('camera',c=>game?.camera?.(c)||false);
 const gate=what=>{if(!game?.on)return;const g=GAME[game.game||'tall'];G.toast(what==='flight'?g.fly:g.busy);return true;};
 G.on('activityGate',gate);G.on('courseGate',()=>gate('course'));G.on('travelGate',()=>gate('travel'));
 G.on('escape',()=>{if(game?.ui.carded){card('on');return true;}});
 G.on('state',o=>{if(game?.on)o.rideDays=game.state;});
 S.ensure?.(s=>{if(s.rideDays!==undefined)s.rideDays=K.clean(s.rideDays);});
 G.rideDays={open,start,why,openGift,load,kept,row:()=>K.row(kept()),stop:()=>game?.stop(),get game(){return game;},get state(){return game?.state||null;},
  /** the place where companions wait while a ride is ridden alone, or null */
  get alone(){return game?.on&&game.alone||G.showDay?.alone||G.oldMine?.alone||G.house?.alone||G.party?.alone||null;}};
}
