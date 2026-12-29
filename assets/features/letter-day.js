/* Feature package 'letter-day': the door to the kind post. This small file is always there; the feast itself
   (assets/letter-day/) is fetched from 7 to 21 February by the date of the device, every year again, and on every
   other day when somebody opens it from the ranch calendar. ?feast=letters shows it at once.
   The letterbox by the ranch gate stays all year. */
import * as R from '../letter-day/rules.mjs?v=letters-1';
import {WORDS} from '../letter-day/words.mjs?v=letters-1';
import {installFeastsPage} from '../feasts-page.mjs?v=feasts-1';
export const id='letter-day';
export function install(G){
 const S=G.save,search=typeof location==='undefined'?'':location.search,runs=()=>R.lettersRun(search,new Date()),year=()=>new Date().getFullYear();
 let feast=null,opening=null,gifts=null,making=null,booted=false;
 installFeastsPage(G);   // "Feast days" in the menu: every feast of the year on one page
 const kept=()=>R.sanitizeLetters(S.fresh()?.letterDay),worn=(r,g)=>!!r.gifts[g]&&r.wear[g]!==false;
 const openGifts=()=>making||=import('../letter-day/gifts.js?v=letters-1').then(m=>gifts=m.createLetterGifts({G,shared:()=>feast}));
 function open(){
  if(feast)return Promise.resolve(feast);if(opening)return opening;
  opening=(async()=>{const [m,g]=await Promise.all([import('../letter-day/feast.js?v=letters-1'),openGifts()]);feast=await m.openLetters({G,year,gifts:g});g.refresh(feast.rec);G.ui.rerender?.('letterPanel');return feast;})().catch(e=>{console.error('letter day',e);return null;}).finally(()=>{opening=null;});return opening;
 }
 const plain=()=>!(G.input?.blocked?.()||document.body.classList.contains('se-screen-open')||G.dialogue?.active||G.wreathRoad?.feast?.ride?.on||G.valleyTales?.busy||G.rideDays?.state||G.showDay?.state||G.course?.get?.());
 /* Said once a year to somebody who has not begun, and to a rider who left letters in the bag. */
 async function greet(){
  const f=await open();if(!f)return;const w=R.welcome(f.rec,year());if(w==='none'||w===null||w==='again')return;
  const wait=setInterval(()=>{if(f.ride.on){clearInterval(wait);return;}if(!plain())return;clearInterval(wait);
   if(w==='hint'){f.change(r=>{r.told=year();});f.ui.card({title:WORDS.hint.title,lines:WORDS.hint.lines,buttons:[{label:WORDS.hint.go,main:true,go:()=>openPanel()},{label:WORDS.hint.later}]});return;}
   f.ui.card({title:WORDS.back.title,lines:[backLine(f.rec)],buttons:[{label:WORDS.on,main:true,go:()=>go()},{label:WORDS.later}],seconds:40});},700);
 }
 const backLine=r=>{const n=R.next(r),B=WORDS.back;return n.step==='boxes'?R.posted(r,n.round)?B.some(R.posted(r,n.round),n.round.boxes.length):B.next(WORDS.roads[n.round.id]):n.step==='hand'?B.hand(WORDS.people[n.round.hand]):n.step==='bench'?B.bench:'';};
 /* From the page out onto the road. Somebody far away is asked whether to be taken there. */
 async function go(){G.hidePanels?.();const f=await open();if(!f)return;const g=f.goal(),P=G.horse.player;if(!g)return;f.startRide();if(Math.hypot(g.x-P.pos.x,g.z-P.pos.z)>110)f.onward();}
 G.on('boot',()=>{booted=true;setTimeout(()=>{if(runs())greet();else if(worn(kept(),'box'))openGifts().then(g=>g.refresh(kept()));},120);});
 G.on('tick',(dt,t)=>{feast?.tick(dt,t);gifts?.tick(dt,t);});
 const paper=code=>!!(feast?.ui.key(code)||gifts?.paper?.key(code));
 G.on('escape',()=>paper('Escape'));
 G.on('key',e=>{if(paper(e.code))return true;if(!feast)return false;const m=/^(?:Digit|Numpad)([1-6])$/.exec(e.code);if(m&&feast.bagOpen){if(!e.repeat)feast.pick(+m[1]-1);return true;}
  if(e.code!=='KeyE')return false;return !e.repeat&&!!feast.near&&feast.goNow()||feast.justDid(e.repeat);});
 // midnight may bring the feast while somebody is playing
 G.on('interval30',()=>{if(booted&&runs()&&!feast&&!opening)greet();});

 /* ---- the ranch calendar and the page ---- */
 G.ui?.lbWeekSection?.(()=>{const on=runs(),n=R.daysLeft(new Date()),C=WORDS.calendar;return '<div class="passCard" style="background:linear-gradient(180deg,#fdf0ea,#f2d9cd)"><div class="ph"><b>'+WORDS.title+'</b><span style="font-size:11px;color:#8a3a2c">'+(on&&n?C.on(n):WORDS.when)+'</span></div><div class="sub">'+C.text+(on?'':' '+C.early)+'</div><button data-fx="letters:panel"'+(on?' class="claimBtn"':'')+'>'+C.open+'</button></div>';});
 (G.feasts||=[]).push({id:'letters',title:WORDS.title,picture:'assets/feasts/letter-day.webp?v=1',now:()=>{const on=runs(),n=R.daysLeft(new Date()),C=WORDS.calendar;return {on,when:on&&n?C.on(n):WORDS.when,text:C.text+(on?'':' '+C.early),open:'letters:panel',button:C.open,main:true};}});
 const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));let U=null;
 function openPanel(){feast?.ui.card(null);import('../letter-day/ui.js?v=letters-1').then(u=>{U=u;u.styleOnce();G.ui?.open?.('letterPanel');G.ui.rerender?.('letterPanel');});}
 const read=()=>{G.hidePanels?.();open().then(f=>f?.read());};
 const button=(op,label,main)=>'<button data-fx="letters:'+op+'"'+(main?' class="claimBtn"':'')+'>'+esc(label)+'</button>';
 function render(){
  if(!U)return '<p>'+esc(WORDS.story)+'</p>';
  const r=feast?.rec||kept(),n=R.next(r),begun=R.postedAll(r)>0,rows=R.ROUNDS.map(q=>'<div class="ldRound"><span>'+esc(WORDS.rounds[q.id])+'<small>'+esc(WORDS.roads[q.id])+'</small></span><span class="ldSeals">'+q.boxes.map((k,i)=>U.picture(k,R.inBox(r,q.id,i)?'in':'')).join('')+'</span></div>').join('');
  let gift='';if(r.gifts.box)gift='<div class="ldGiftRow"><b>'+esc(WORDS.giftNames.box)+'</b>'+button('wear:box',r.wear.box!==false?WORDS.putAway:WORDS.putUp)+'</div>';
  return '<div class="ldPage"><p>'+esc(WORDS.story)+'</p><div class="ldRounds">'+rows+'</div>'+(begun&&n.step!=='done'?'<p><b>'+esc(backLine(r))+'</b></p>':begun?'':'<p>'+esc(WORDS.how)+'</p>')+'<div class="ldDo">'+(n.step==='done'?button('again',WORDS.again,true):button('go',begun?WORDS.on:WORDS.out,true))+(begun||r.times?button('letters',WORDS.read):'')+'</div>'+gift+'</div>';
 }
 G.ui?.panel?.({id:'letterPanel',title:WORDS.title,render});
 G.ui?.action?.('letters',a=>{const op=a?.[0];if(op==='panel')openPanel();else if(op==='go')go();else if(op==='letters')read();
  else if(op==='again')open().then(f=>{if(f){f.again();go();}});
  else if(op==='wear'&&R.GIFTS.includes(a[1])){const flip=r=>{r.wear[a[1]]=r.wear[a[1]]===false;};if(feast)feast.change(flip);else{S.sync(s=>{const r=R.sanitizeLetters(s.letterDay);flip(r);s.letterDay=r;});openGifts().then(g=>g.refresh(kept()));}G.ui.rerender?.('letterPanel');}});
 // A place that is still closed to a new rider would end the road at its edge: while the post is out, it is open.
 G.letterDay={opens:id=>(runs()||!!feast)&&['barleyfold','hollowpeak'].includes(id),get feast(){return feast;},get gifts(){return gifts;},get bag(){return !!feast?.bagOpen;},open,go,openPanel,runs};
}
