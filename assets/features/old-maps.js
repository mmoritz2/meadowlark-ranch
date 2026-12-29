/* Feature package 'old-maps': Hob's papers. A mail rider drew eight places a hundred years ago; seven chests lie where the crosses
   are, and the last paper leads to what he loved best. What is where and what is in it: assets/old-maps/plan.mjs. */
import * as R from '../old-maps/plan.mjs?v=1';
import {createSheet,page} from '../old-maps/sheet.js?v=1';
import {createSounds} from '../old-maps/sounds.mjs?v=1';
export const id='old-maps';
export function install(G){
 const S=G.save,W=G.world,P=G.horse?.player;if(!P||!W)return;const sound=createSounds(G);let kit=null,dig=null,loading=null,failed=0,slow=0,told='',near=1e9,herd=false,calm=0;
 const sites=R.MAPS.filter(m=>!m.herd).map((m,i)=>({map:m,i,on:false,cairn:null,hole:null}));
 const kept=()=>R.clean(S.fresh()?.hob),write=fn=>{let r=null;S.sync(s=>{const m=R.clean(s.hob);const back=fn(m,s);if(back===false)return;s.hob=back||m;r=s.hob;});rec=kept();return r;};let rec=kept();
 const sheet=createSheet({G,sound,onHeld:on=>write(r=>{r.held=on?1:0;}),onHelp:()=>{write(r=>{r.help=1;});look();},onCard:op=>{if(op==='next')show(true);}});
 const now=()=>R.MAPS[rec.n]||null,show=hold=>{write(r=>{r.held=hold?1:0;});refresh();};
 function refresh(){rec=kept();sheet.set(rec.seen?now():null,{hold:!!rec.held,help:!!rec.help});look();G.ui?.rerender?.('hobPanel');}

 /* ---- in the land: three stones at every place, and an open chest where somebody has dug ---- */
 const load=()=>dig?Promise.resolve(dig):loading||=Promise.all([import('../old-maps/chest.js?v=1'),import('../old-maps/dig.js?v=1')]).then(([c,d])=>{kit=c.createKit({G});G.scene.add(kit.crumbs);dig=d.createDig({G,kit,sound,onOpen:opened,onEnd:ended});return dig;}).catch(e=>{console.warn('old maps',e);failed++;return null;}).finally(()=>{loading=null;});
 function side(m){const a=(m.turn??m.x*.37)+.9;return {x:m.x+Math.sin(a)*1.75,z:m.z+Math.cos(a)*1.75};}
 function stand(o){const q=side(o.map);if(!o.cairn){o.cairn=kit.cairn(q.x,q.z,o.i+1);G.scene.add(o.cairn);W.colliders.push(o.body={x:q.x,z:q.z,r:.34,keep:true});}if(!o.hole){o.hole=kit.hole(o.map.x,o.map.z,o.map.turn??0,o.i<2?1:o.i<5?2:3,o.i+1,o.map.soil);G.scene.add(o.hole.group);for(const g of[o.hole.group,kit.crumbs])Promise.resolve(G.programWarmup?.soon?.(g,6000,{files:true})).catch(()=>{});}o.cairn.visible=true;const been=o.i<rec.n;if(!dig.on||dig.film.hole!==o.hole)o.hole.set(been?1:0,been?1:0,been?1:0,false);o.hole.group.visible=been;o.on=true;}
 function put(o){o.on=false;if(o.cairn)o.cairn.visible=false;if(o.hole)o.hole.group.visible=false;}
 const free=()=>!G.input?.blocked?.()&&!G.course?.get?.()&&!G.course?.drillActive?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on&&!G.oldMine?.mine?.on&&!G.shadowClock?.moment&&!P.flying&&!(P.y>.2);
 for(const o of sites)W.addThing?.({kind:'hobstones',id:'hob_'+o.map.id,x:o.map.x,z:o.map.z,g:null,reach:R.DIG,label:()=>{if(!o.on||dig?.on||sheet.reading||!free())return '';if(o.i<rec.n)return '';if(rec.seen&&o.i===rec.n)return P.onFoot?'Hooves dig better than hands: fetch your horse':'Let '+name()+' dig here (E)';return rec.seen?'':'Look at the three stones (E)';},use:()=>{if(!o.on||dig?.on||!free())return;if(rec.seen&&o.i===rec.n){if(P.onFoot){G.toast?.('Your horse can do that better. Ride up to the stones.');return;}o.hole.group.userData.turn=0;aim(o);dig.start({x:o.map.x,z:o.map.z,map:o.map},o.hole);}else if(!rec.seen)stones();}});
 const name=()=>{const h=G.horse.ridden?.();return h?.name||'your horse';};
 /** the front of the chest looks away from the horse */
 function aim(o){const d=Math.hypot(P.pos.x-o.map.x,P.pos.z-o.map.z),h=d>.35?Math.atan2(o.map.x-P.pos.x,o.map.z-P.pos.z):P.heading;o.hole.chest.parent.rotation.y=h;}
 function stones(){sheet.letter({title:'Three stones',lines:['One on top of the other, as if somebody had put them here on purpose.','The grass around them is short, and the lowest one has a small H cut into it.'],gift:'Somebody at home may know what that means.',buttons:[['on','Ride on']]});}
 function opened(spot){let r=null;S.sync(s=>{r=R.found(s.hob,spot.map.id);if(!r.fresh)return;s.hob=r.rec;R.give(s,r.map,(q,g)=>G.money.payReward(q,g));});rec=kept();if(r?.fresh){G.money.refreshWallet?.();G.run('oldMaps',{found:spot.map.id,n:rec.n});}spot.fresh=!!r?.fresh;look();}
 function ended(spot){const m=spot.map,next=now();refresh();if(!spot.fresh)return;sheet.letter({title:m.title,lines:m.letter,sign:'Hob',gift:'In the chest: '+R.giftWords(m),buttons:next?[['next','Unroll the next map'],['on','Ride on']]:[['on','Ride on']]});G.ui?.rerender?.('hobPanel');}

 /* ---- what he loved best ---- */
 const LAST=R.LAST,wild=()=>G.worldPkg?.herds?.find(h=>h.def.id===R.HERD.id);
 function herdNow(dt){if(rec.n<R.COUNT-1)return;const d=Math.hypot(P.pos.x-LAST.x,P.pos.z-LAST.z);if(!herd&&d<430&&G.worldPkg?.addHerd){herd=true;G.worldPkg.addHerd(R.HERD);}
  if(rec.n!==R.COUNT-1||!herd||d>60||!free()){calm=0;return;}const w=wild();if(!w?.members.length)return;let m=null,far=1e9;for(const q of w.members){const e=Math.hypot(P.pos.x-q.pos.x,P.pos.z-q.pos.z);if(e<far){far=e;m=q;}}
  if(far>15||Math.abs(P.speed)>2.4){calm=Math.max(0,calm-dt);return;}calm+=dt;if(calm<3.2)return;calm=0;let r=null;S.sync(s=>{r=R.found(s.hob,LAST.id);if(!r.fresh)return;s.hob=r.rec;R.give(s,r.map,(q,g)=>G.money.payReward(q,g));});if(!r?.fresh)return;G.money.refreshWallet?.();G.run('oldMaps',{found:LAST.id,n:R.COUNT});m.trust=100;G.worldPkg.trusts?.(m);sound.found();refresh();
  setTimeout(()=>sheet.letter({title:LAST.title,lines:['There they are. No higher than your saddle, and never gone at all.','One of them lifts its head, looks at you for a long time, and comes.','“'+LAST.letter[0]+'”'],sign:'Hob',gift:R.giftWords(LAST),buttons:[['on','Stay very still']]}),900);}

 /* ---- every moment ---- */
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;kit?.tick(dt);dig?.tick(dt);slow-=dt;if(slow>0)return;const step=.35-slow;slow=.35;if(document.getElementById('load')||document.hidden)return;
  near=1e9;let soon=false;for(const o of sites){const d=Math.hypot(P.pos.x-o.map.x,P.pos.z-o.map.z);if(d<near)near=d;if(d<95){soon=true;if(dig&&!o.on)stand(o);}else if(o.on&&d>110)put(o);}if(soon&&!dig&&!loading&&failed<3)load();
  herdNow(step);const m=now();if(!m||!rec.seen||m.herd||dig?.on||P.onFoot||!free())return;const d=Math.hypot(P.pos.x-m.x,P.pos.z-m.z);if(d>R.EARS+14){if(told.startsWith(m.id))told='';return;}
  if(d<R.NOSE&&told!==m.id+'2'){told=m.id+'2';G.toast?.(name()+' snuffles at the ground. It must be very near.');}else if(d<R.EARS&&!told){told=m.id+'1';G.toast?.(name()+' pricks its ears. Something is here.');}});

 /* ---- on the maps, only for those who asked ---- */
 const mark={x:0,z:0,glyph:'❓',label:'Hob’s old map',kind:'hobmap',ring:55},mini={x:0,z:0,col:'#d8a03c',r:3,ring:55};let shown=false;mark.hidden=mini.hidden=()=>!shown;W.mapMarkers?.push(mark);W.miniMarkers?.push(mini);
 function look(){const m=now();shown=!!(m&&rec.seen&&rec.help);if(m){const a=m.x*1.7+m.z;for(const q of[mark,mini]){q.x=m.x+Math.sin(a)*24;q.z=m.z+Math.cos(a)*24;}}}

 /* ---- Grandpa Wren had it all the time ---- */
 G.on('dlgOpen',(def,d)=>{if(def?.id!=='wren')return;const b=document.createElement('button'),n=rec.n;b.type='button';b.className='scAsk';b.style.marginRight='6px';b.textContent=!rec.seen?'What is in that old tin?':n>=R.COUNT?'We found Hob’s little herd!':n?'I found one of Hob’s chests!':'Hob’s old map';
  b.onclick=e=>{e.stopPropagation();const p=d.querySelector('p');if(p)p.textContent=!rec.seen?'Ah, the tin. It was behind a loose board in the barn. There is a drawing in it, with a cross. My grandmother always said that old Hob the mail rider buried things all over this valley. Here, you have better eyes than I have.':n>=R.COUNT?'Little horses? Like Pipit? My grandmother told me about them, and I never believed her. I wish I could tell her that.':n?'So it was true! And I have been sitting on that tin for sixty years. Go on, go on, what does the next one show?':'Find the place that looks like the drawing. Then let your horse do the digging.';b.remove();if(!rec.seen){take();}};
  d.insertBefore(b,d.querySelector('#dlgBtn'));});

 /* ---- the page, and where it is found ---- */
 function openPage(){G.ui?.open?.('hobPanel');}
 function take(){write(r=>{r.seen=1;r.held=1;});refresh();G.hidePanels?.();sound.paper();}
 G.ui?.panel?.({id:'hobPanel',title:'Hob’s Old Maps',render:()=>page(kept())});G.ui?.action?.('hob',a=>{if(a?.[0]==='take')take();else openPage();});
 G.on('escape',()=>{if(dig?.on)return dig.skip()||undefined;if(sheet.reading){sheet.hide();return true;}return sheet.shrink()||undefined;});
 G.on('key',e=>{if(dig?.on){if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','KeyE'].includes(e.code)){if(!e.repeat)dig.skip();return true;}}return false;});
 document.addEventListener('pointerup',()=>{if(dig?.on&&dig.film.all>1.2)dig.skip();});
 const gate=()=>dig?.on||undefined;G.on('activityGate',gate);G.on('courseGate',gate);G.on('travelGate',gate);
 G.quest?.addAch?.({id:'hobmaps',icon:'🗺️',label:'The mail rider’s way',desc:'Follow all eight of Hob’s old maps',v:s=>R.clean(s.hob).n,goal:R.COUNT,r:{g:10,c:1500}});
 S.ensure?.(s=>{if(s.hob!==undefined)s.hob=R.clean(s.hob);});
 G.on('state',o=>{o.oldMaps={n:rec.n,held:!!rec.held,step:dig?.step||null,near:+near.toFixed(1)};});
 refresh();
 G.oldMaps={open:openPage,take,load,kept,refresh,sheet,sites,MAPS:R.MAPS,HERD:R.HERD,get dig(){return dig;},get kit(){return kit;},get herd(){return wild()||null;}};
}
