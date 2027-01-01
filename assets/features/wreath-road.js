/* Feature package 'wreath-road': the door to the winter feast. This small file is always
   there; the feast itself (assets/wreath-road/) is fetched only from 21 December to 6 January
   by the date of the device, every year again, or with ?feast=on for a look at any time.
   A gift that is worn (neck wreath, saddle lantern, stall bell) stays all year. */
import {feastRuns,feastYear,feastOn,daysLeft,GIFTS} from '../wreath-road/rules.mjs?v=letters-1';
import {WORDS,giftRows} from '../wreath-road/words.mjs?v=feasts-1';
export const id='wreath-road';
export function install(G){
 const T=G.THREE,S=G.save,search=typeof location==='undefined'?'':location.search,runs=()=>feastRuns(search,new Date());
 let feast=null,opening=null,gifts=null,booted=false;const lights=[];
 const kept=()=>S.fresh()?.wreathRoad,worn=(r,g)=>!!r?.gifts?.[g]&&r.wear?.[g]!==false;
 // Never a light of its own: one more in the scene makes every material compile again (lamp-light.mjs).
 function lamp(){const l=G.lampLight.lamp(0xffb468,0,15,1.9);l.name='Wreath Road lantern light';l.position.set(0,-50,0);G.scene.add(l);lights.push(l);return l;}
 if(runs()){lamp();lamp();}else if(worn(kept(),'lantern'))lamp();
 async function openGifts(){if(gifts)return gifts;const m=await import('../wreath-road/gifts.js?v=home-ranch-1');gifts=m.createGifts({G,lamp:()=>lights[lights.length-1]||lamp(),shared:()=>feast});return gifts;}
 async function open(){
  if(feast||opening||!runs())return opening;while(lights.length<2)lamp();
  opening=(async()=>{const [m,g]=await Promise.all([import('../wreath-road/feast.js?v=living-sky-1'),openGifts()]);feast=await m.openFeast({G,lights,gifts:g,season:()=>feastYear(new Date())});g.refresh(feast.rec);
   const v=await import('../wreath-road/valley.js?v=new-year-1');await v.dressValley({G,feast,kept,open:openPanel});})().catch(e=>{console.error('wreath road',e);}).finally(()=>{opening=null;});return opening;
 }
 // Snow on the ground, on roofs and trees: decided while the game is still loading.
 // The days of the feast are white, and so is the whole winter, unless somebody has chosen another season for the land (land-year.js).
 const winter=(G.land?G.land.snow(runs()):runs())?import('../wreath-road/winter.js?v=wild-flowers-1').catch(()=>null):null;
 let whiter=null;const whiten=()=>{if(!winter)return;winter.then(w=>{if(!w)return;whiter||=w.letItSnow(G);whiter?.pass?.();if(document.getElementById('load'))setTimeout(whiten,400);});};
 G.on('boot',()=>{booted=true;whiten();setTimeout(()=>{if(runs())open();else if(GIFTS.some(g=>worn(kept(),g)))openGifts().then(g=>g.refresh(kept()));},60);});
 G.on('tick',(dt,t)=>{feast?.tick(dt,t);gifts?.tick(dt,t);});
 G.on('key',e=>{if(e.code!=='KeyE'||!feast)return false;return !e.repeat&&!!feast.near&&feast.hangNow()||feast.justHung(e.repeat);});
 // midnight may bring the feast, or end it, while somebody is playing
 G.on('interval30',()=>{if(!booted)return;if(runs()){if(!feast)open();}else if(feast&&!feast.film?.running){feast.close();feast=null;}});

 /* ---- the ranch calendar ---- */
 G.ui?.lbWeekSection?.(()=>{const on=runs(),r=kept(),n=daysLeft(new Date());
  return '<div class="passCard" style="background:linear-gradient(180deg,#fff6e2,#f3e3c0)"><div class="ph"><b>'+WORDS.calendar.title+'</b><span style="font-size:11px;color:#7a5a2c">'+(on&&n?WORDS.calendar.on(n):WORDS.calendar.when)+'</span></div><div class="sub">'+(on||!r||r.herd?.year?WORDS.calendar.before:WORDS.calendar.after)+'</div>'+(on?'<button data-fx="wreath:panel" class="claimBtn">'+WORDS.calendar.open+'</button>':GIFTS.some(g=>r?.gifts?.[g])?'<button data-fx="wreath:panel">'+WORDS.calendar.gifts+'</button>':'')+'</div>';});
 (G.feasts||=[]).push({id:'wreath',title:WORDS.calendar.title,picture:'assets/feasts/wreath-road.webp?v=1',now:()=>{const on=runs(),r=kept(),n=daysLeft(new Date()),C=WORDS.calendar,gift=GIFTS.some(g=>r?.gifts?.[g]);
  return {on,when:on&&n?C.on(n):C.when,text:on||!r||r.herd?.year?C.before:C.after,open:on||gift?'wreath:panel':'',button:on?C.open:C.gifts,note:C.wait};}});
 // Between two winters the gifts can still be put on and taken off.
 function wear(g){if(!GIFTS.includes(g))return;S.sync(s=>{const r=s.wreathRoad;if(r?.gifts?.[g])(r.wear||={})[g]=r.wear[g]===false;});openGifts().then(o=>o.refresh(kept()));G.ui.rerender?.('wreathPanel');}
 function openPanel(){G.ui?.open?.('wreathPanel');}
 G.ui?.panel?.({id:'wreathPanel',title:WORDS.title,render:()=>feast?.panel?.()||'<b>'+WORDS.title+'</b><p>'+WORDS.calendar.when+'. '+WORDS.calendar.before+'</p>'+giftRows(kept(),GIFTS,gifts?.fits?.()!==false)});
 G.ui?.action?.('wreath',(a)=>{const op=a?.[0];if(op==='panel')openPanel();else if(feast)feast.act?.(op,a[1]);else if(op==='wear')wear(a[1]);});
 // A place that is still closed to a new rider would end the road at its edge: in these days it is open.
 G.wreathRoad={opens:id=>runs()&&['barleyfold','hollowpeak','falls'].includes(id),get white(){return whiter;},get feast(){return feast;},get gifts(){return gifts;},lights,open,openPanel,runs,on:()=>feastOn(new Date())};
}
