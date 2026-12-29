/* Feature package 'show-day': the ride to music. This file only holds the door, the page and what is remembered; the ride
   itself (assets/show-day/) is fetched when somebody wants to ride it. */
import * as K from '../show-day/keep.mjs?v=1';
import {TESTS} from '../show-day/way.mjs?v=1';
export const id='show-day';
export function install(G){
 const S=G.save,P=G.horse?.player;if(!P)return;let game=null,coming=null,asked=false,UI=null,slow=false,view='first';
 const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),week=()=>G.time?.weekKey?.()||'',kept=()=>K.clean(S.fresh()?.showDay,week()),pct=m=>(m/10).toFixed(1)+' %',ver='?v=1',nth=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:Math.min(n%10,4)%4]);
 const load=()=>game?Promise.resolve(game):coming||=Promise.all([import('../show-day/show-ride.js?v=1'),import('../ride-days/ui.js?v=steady-now-1')]).then(([m,u])=>{UI=u;return m.createShowRide({G,onDone:done,onCard:card});}).then(g=>game=g).catch(e=>{console.error('show day',e);G.toast('The band could not come. Please try again in a little while.');return null;}).finally(()=>{coming=null;});
 const why=()=>G.showDay?.state?'Ride to the last bow first.':G.rideDays?.state?'Finish your ride first.':G.rideDays?.why?.()||'';
 async function start(k='first',o={}){
  if(asked)return false;if(game?.state?.phase==='over'){shown=null;game.drop();}const t=TESTS.find(t=>t.id===k)||TESTS[0],no=why()||(o.free?'':K.shut(kept(),t.id));if(no){G.toast(no);return false;}asked=true;if(!game)G.toast('🎵 The band is coming.');
  const g=await load();asked=false;if(!g)return false;const late=why();if(late){G.toast(late);return false;}G.hidePanels?.();G.seFrame?.settle?.();G.dialogue?.settle?.();const bad=await g.start({id:t.id,slow:!!(o.slow??slow)});if(bad){G.toast(bad);return false;}return true;
 }
 /* ---- after a ride ---- */
 function done(r){
  const mark=Math.round(r.mark*10);let w=null,c=0,g=0;S.sync(s=>{w=K.record(s.showDay,{id:r.id,mark,week:week()});s.showDay=w.rec;c=K.coins(r.id,mark)+w.prize;g=K.gems(w.stars);G.money.payReward(s,{c,g});});
  G.money.refreshWallet?.();G.quest?.dailyEvt?.('trail',1);G.run('showDay',r);return {...w,coins:c,gems:g,mark};
 }
 function paint(r){
  const p=r.paid,m=p.mark,news=p.opened?'A new ride is open: '+esc(TESTS.find(t=>t.id===p.opened).name)+'!':p.place&&p.place<=3&&(!p.before||p.place<p.before)?nth(p.place)+' place this week!':p.more?'Your best ride so far':'';
  return '<h2>'+(r.stars>=3?'What a dance!':r.stars===2?'A lovely ride':r.stars===1?'Well ridden':'The tune plays again for you')+'</h2><div class="rdStars" role="img" aria-label="'+r.stars+' of 3 stars">'+UI.stars(r.stars)+'</div><p style="font-size:24px;font-weight:900;color:#2f261b">'+pct(m)+'</p><p>'+[p.coins?'+'+p.coins+' coins':'',p.gems?'+'+p.gems+' gems':'',r.best>=4?r.best+' in step, one after the other':''].filter(Boolean).join(' · ')+'</p>'+(news?'<p><b>'+news+'</b></p>':'')
   +'<p>“'+esc(K.verdict({mark:m,best:r.best,missed:r.missed,early:r.early,wrong:r.wrong,signs:r.signs}))+'”</p>'
   +'<div class="rdDo"><button type="button" class="first" data-rd="again">Once more</button><button type="button" data-rd="page">The board</button><button type="button" data-rd="on">Ride on</button></div>';
 }
 let shown=null;
 function card(op,r){if(op==='show'){shown=r;game.ui.card(paint(r));return;}const s=shown;shown=null;game.drop();if(op==='again')start(s?.id,{slow:s?.slow});else if(op==='page'){view=s?.id||view;open();}}
 /* ---- the page ---- */
 const CSS=`
#showDayPanel .sdCards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
#showDayPanel .sdCard{display:flex;flex-direction:column;background:#fffaf0;border:1px solid #dcccae;border-radius:18px;overflow:hidden;box-shadow:0 2px 8px rgba(70,45,20,.12)}#showDayPanel .sdCard.shut .sdPic img{filter:saturate(.6) brightness(.86)}
#showDayPanel .sdPic{position:relative;aspect-ratio:9/5;flex:none;background:#b9c4a4}#showDayPanel .sdPic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#showDayPanel .sdText{flex:1;padding:14px 18px 16px;display:flex;flex-direction:column;gap:7px}#showDayPanel .sdText h3{margin:0;font-size:24px;line-height:1.15;color:#33241a}#showDayPanel .sdText p{margin:0;font-size:15.5px;line-height:1.42;color:#5a4634}
#showDayPanel .sdBest{display:flex;align-items:center;gap:7px;font-weight:800;font-size:15px;color:#6b4d22;min-height:26px;margin-top:auto}#showDayPanel .sdBest svg{width:22px;height:22px;flex:none}#showDayPanel .sdBest span{margin-left:auto}
#showDayPanel.sdP .sdText button{width:100%;min-height:50px;font-size:17px}#showDayPanel .sdShut{min-height:50px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px 12px;border-radius:12px;background:#efe6d2;color:#6b5540;font-size:15px;font-weight:800;line-height:1.25}
#showDayPanel .sdHow{display:flex;align-items:center;gap:14px;margin:14px 0;padding:12px 18px;border-radius:16px;background:#fffaf0;border:1px solid #dcccae;color:#4a3826;font-size:15.5px;line-height:1.4}#showDayPanel .sdHow div{flex:1}#showDayPanel .sdHow b{font-size:17px;color:#33241a}
#showDayPanel.sdP .sdHow button{flex:none;min-height:46px;padding:0 18px;font-size:15.5px}
#showDayPanel .sdBoard{padding:14px 18px 16px;border-radius:18px;background:#fffaf0;border:1px solid #dcccae;color:#33241a}#showDayPanel .sdTop{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px}#showDayPanel .sdTop b{font-size:20px}#showDayPanel .sdTop small{font-size:14.5px;font-weight:700;color:#7a5f3c}#showDayPanel .sdTabs{display:flex;gap:8px;margin-left:auto}
#showDayPanel.sdP .sdTabs button{min-height:44px;padding:0 14px;font-size:14.5px}
#showDayPanel .sdRows{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(5,auto);gap:3px 22px}
#showDayPanel .sdRow{display:flex;align-items:center;gap:11px;padding:6px 10px;border-radius:10px;font-size:16px;font-weight:700;min-height:28px}#showDayPanel .sdRow.you{background:#ffe9b8;box-shadow:inset 0 0 0 2px #d8a03c}#showDayPanel .sdRow i{font-style:normal;flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#eadfc6;color:#5a4634;font-size:14.5px;font-weight:900}
#showDayPanel .sdRow.p1 i{background:#2f6fb3;color:#fff}#showDayPanel .sdRow.p2 i{background:#b8373a;color:#fff}#showDayPanel .sdRow.p3 i{background:#e3b23c;color:#3a2a10}#showDayPanel .sdRow small{font-size:14px;font-weight:600;color:#7a654a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}#showDayPanel .sdRow u{margin-left:auto;text-decoration:none;font-variant-numeric:tabular-nums;white-space:nowrap}
@media(max-width:900px){#showDayPanel .sdCards{grid-template-columns:1fr}#showDayPanel .sdCard{flex-direction:row}#showDayPanel .sdPic{flex:0 0 40%;aspect-ratio:auto;min-height:170px}}
@media(max-width:600px){#showDayPanel .sdCard{flex-direction:column}#showDayPanel .sdPic{aspect-ratio:9/5;min-height:0;flex:none}#showDayPanel .sdRows{display:flex;flex-direction:column}#showDayPanel .sdHow{flex-direction:column;align-items:stretch}#showDayPanel .sdTabs{margin-left:0;width:100%;gap:4px}#showDayPanel.sdP .sdTabs button{flex:1 1 auto;padding:0 4px;font-size:14px;letter-spacing:-.1px}}
@media(max-height:480px){#showDayPanel .sdPic{min-height:130px}#showDayPanel .sdText{padding:10px 16px 12px;gap:4px}#showDayPanel .sdText h3{font-size:21px}#showDayPanel .sdText p{font-size:14.5px}#showDayPanel.sdP .sdText button,#showDayPanel .sdShut{min-height:44px}}
`;
 const ABOUT={first:['Walk and trot to a calm tune, one circle, and a bow for the judge.','A horse bows to the judge'],open:['A quick reel. Trot and canter, a circle to each side, and once all the way round.','A horse canters past white flower boxes'],grand:['Under the evening sky: the snake, two small circles, and at the end your horse rises on its hind legs.','A horse rises in the ring in the evening']};
 let styled=false;
 function render(){
  if(!styled){styled=true;const css=document.createElement('style');css.id='showDayPageCss';css.textContent=CSS;document.head.append(css);}document.getElementById('showDayPanel')?.classList.add('sdP');
  const r=kept(),S5='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7l-6.4 3.5L7 14.1 1.7 9.1l7.2-.9z" ',rows=K.board(view,week(),r.top[view]),me=r.top[view];
  return '<div class="sdCards">'+TESTS.map(t=>{const no=K.shut(r,t.id),b=r[t.id],n=K.starsOf(b.best);return '<section class="sdCard'+(no?' shut':'')+'"><div class="sdPic"><img src="assets/show-day/'+t.id+'.webp'+ver+'" alt="'+esc(ABOUT[t.id][1])+'"></div><div class="sdText"><h3>'+esc(t.name)+'</h3><p>'+esc(ABOUT[t.id][0])+'</p><div class="sdBest" role="img" aria-label="'+n+' of 3 stars">'+[0,1,2].map(i=>S5+'fill="'+(i<n?'#e2a52c':'#e6dabd')+'"/></svg>').join('')+'<span>'+(b.rides?'Best '+pct(b.best):no?'':'Not ridden yet')+'</span></div>'+(no?'<div class="sdShut">'+esc(no)+'</div>':'<button type="button" class="claimBtn" data-fx="showday:go:'+t.id+'">Ride</button>')+'</div></section>';}).join('')+'</div>'
   +'<div class="sdHow"><div><b>Ride in step with the tune</b><br>Your horse knows its way through the ring. Give the sign when it lies in the ring at the bottom of the picture: press for a tap, stay down for a long one, left or right for a bend.</div><button type="button" data-fx="showday:slow" aria-pressed="'+slow+'">'+(slow?'Tempo: slow':'Tempo: normal')+'</button></div>'
   +'<section class="sdBoard"><div class="sdTop"><b>This week’s board</b><small>'+(me?'You are '+nth(rows.find(w=>w.you).place)+' of '+rows.length:'Ride once, and your name stands here too')+'</small><div class="sdTabs">'+TESTS.map(t=>'<button type="button" class="tabbtn'+(t.id===view?' on':'')+'" aria-pressed="'+(t.id===view)+'" data-fx="showday:view:'+t.id+'">'+esc(t.name)+'</button>').join('')+'</div></div><div class="sdRows">'
   +rows.map(w=>'<div class="sdRow p'+w.place+(w.you?' you':'')+'"><i>'+w.place+'</i>'+(w.you?'You':esc(w.name))+'<small>'+(w.you?'':esc(w.horse)+', '+esc(w.home))+'</small><u>'+pct(w.mark)+'</u></div>').join('')+'</div></section>';
 }
 G.ui?.panel?.({id:'showDayPanel',title:'Show day',render});
 function open(){G.ui?.open?.('showDayPanel');G.ui?.rerender?.('showDayPanel');load();}
 G.ui?.action?.('showday',a=>{if(a?.[0]==='go')start(K.KEYS.includes(a[1])?a[1]:'first');else if(a?.[0]==='slow'){slow=!slow;G.ui.rerender('showDayPanel');}else if(a?.[0]==='view'&&K.KEYS.includes(a[1])){view=a[1];G.ui.rerender('showDayPanel');}else open();});
 /* ---- the ride runs with the world ---- */
 G.on('ride',(r,dt)=>{if(game?.on)game.ride(r,Math.min(dt||0,.1));});
 G.on('lighting',dt=>{if(game)game.tick(Math.min(dt||0,.1));});
 G.on('camera',c=>game?.on?game.camera(c)||false:false);
 const gate=()=>{if(!game?.on)return;G.toast('Ride to the last bow first, or press the cross.');return true;};
 G.on('activityGate',gate);G.on('courseGate',gate);G.on('travelGate',gate);
 G.on('escape',()=>{if(!game?.on)return;if(game.ui.carded)card('on');else game.stop();return true;});G.on('state',o=>{if(game?.on)o.showDay=game.state;});
 document.addEventListener('visibilitychange',()=>{if(!game?.on)return;if(document.hidden)game.hush();else game.wake();});
 S.ensure?.(s=>{if(s.showDay!==undefined)s.showDay=K.clean(s.showDay);});
 G.showDay={open,load,start,why,kept,render,board:k=>K.board(k,week(),kept().top[k]),stop:()=>game?.stop(),get game(){return game;},get state(){return game?.state||null;},get alone(){return game?.on&&game.alone||null;}};
}
