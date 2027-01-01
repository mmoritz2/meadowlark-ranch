/* Feature package 'old-mine': the mine under the hill that the Shadow Clock opens. This file holds the way in, what is remembered
   and what is given; the mine itself is in assets/mine/ and is only fetched when somebody comes near its door. */
import * as M from '../mine/song.mjs?v=1';
export const id='old-mine';
/** where the round stone stands: the way in looks to -turn; `sink` metres of the hill are under the ground */
export const SITE=Object.freeze({x:-101,z:-363,turn:-1.45,sink:.30});
export function install(G){
 const S=G.save,W=G.world,P=G.horse?.player;if(!P||!W)return;let door=null,mine=null,stage=null,sound=null,card=null,opening=null,coming=null,failed=0,wait=11,slow=0,far=1e9,note=0;
 const kept=()=>M.clean(S.fresh()?.cave),clock=()=>G.shadowClock?.rules?.clean?.(S.fresh()?.shadow)||null,write=fn=>{let r=null;S.sync(s=>{const m=M.clean(s.cave);if(fn(m,s)===false)return;s.cave=m;r=m;});return r;};
 /* ---- fetched when needed ---- */
 const loadDoor=()=>door?Promise.resolve(door):opening||=Promise.all([import('../mine/door.js?v=valley-tales-3'),import('../shadow-clock/sounds.mjs?v=1')]).then(async([d,q])=>{const s=q.createSounds(G);const o=await d.createDoor({G,site:SITE,sound:s,warm:g=>G.programWarmup?.soon?.(g,6000,{files:true})});if(M.opens(kept(),clock())&&kept().been)o.stand();return door=o;}).catch(e=>{console.warn('old mine, door',e);failed++;wait=30;return null;}).finally(()=>{opening=null;});
 const load=()=>mine?Promise.resolve(mine):coming||=Promise.all([import('../mine/world.js?v=1'),import('../mine/stage.js?v=valley-tales-3'),import('../mine/sounds.mjs?v=1'),import('../shadow-clock/card.js?v=old-mine-1')]).then(async([w,q,o,k])=>{sound=o.createSounds(G);card=k.createCard({G,onAct:act});const m=await w.createMine({G,exit:()=>door?.exit()||{x:SITE.x,z:SITE.z-6,turn:SITE.turn+Math.PI},onIn:()=>stage?.came(),onOut:()=>{stage?.left();card.hide();}});
   stage=q.createStage({G,mine:m,sound,card,kept,onSung,onPony,onStar});return mine=m;}).catch(e=>{console.warn('old mine',e);failed++;return null;}).finally(()=>{coming=null;});
 async function enter(){if(mine?.on||mine?.busy)return false;const m=await load();if(!m){G.toast?.('It is too dark in there just now. Try again in a moment.');return false;}if(!kept().been)write(r=>{r.seen=1;r.been=1;});return m.enter();}

 /* ---- what is given ---- */
 function act(op){if(op==='mine-pony')stage?.take();}
 function onSung(){let fresh=false;const rec=write((r,s)=>{if(r.sung)return;r.seen=r.been=r.sung=1;fresh=true;G.money.payReward(s,M.GIFT);});if(fresh){G.money.refreshWallet?.();G.run('oldMine',{sung:true});G.ui?.rerender?.('shadowPanel');}return {rec:rec||kept(),fresh};}
 function onPony(){let h=null;const rec=write((r,s)=>{if(r.pony||!r.sung)return false;h=G.horse.grantHorse(s,M.PONY,{src:'exclusive',bond:35,extra:{exclusive:'The shy one from the cave'}});if(!h)return false;r.pony=1;});if(!rec||!h)return null;G.horse.reloadHorses?.();G.run('oldMine',{pony:h.id});return {rec,name:h.name};}
 function onStar(){const rec=write(r=>{if(!r.sung)return false;r.star=1;});G.ui?.rerender?.('shadowPanel');return {rec:rec||kept()};}
 /** the clock has its sixth hour back */
 function placed(){const rec=write(r=>{if(!r.star||r.night)return false;r.night=1;});if(rec){G.run('oldMine',{night:true});G.ui?.rerender?.('shadowPanel');}return !!rec;}

 /* ---- every moment ---- */
 const quiet=()=>!document.getElementById('load')&&!document.hidden&&!G.course?.get?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on;
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.photoStudio?.on||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.());
 let seconds=0,marks=-1;
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;seconds+=dt;
  if(mine){mine.tick(dt);if(mine.on)stage?.tick(dt,seconds);}
  if(mine?.on)return;
  far=Math.hypot(P.pos.x-SITE.x,P.pos.z-SITE.z);slow-=dt;
  if(slow<=0){slow=.5;look();if(!door&&!opening&&failed<4&&quiet()){wait-=.5;if(wait<=0&&far<430&&W.fallsLandscape?.rock?.material?.map)loadDoor();}
   if(door){const c=clock(),n=(c?Object.keys(c.found):[]).length,hours=G.shadowClock?.rules;if(hours&&n!==marks){marks=n;door.light(hours.HOURS.map(h=>{const q=hours.STONES.find(s=>s.hour===h.id);return !!c?.found[q.id];}));}
    if(far<26&&!kept().seen){write(r=>{r.seen=1;});look();}
    const open=M.opens(kept(),clock());if(open&&door.state==='shut'&&far<19&&!busy()&&!document.body.classList.contains('dialogue-open'))door.roll();
    if(open&&far<120&&!mine&&!coming&&quiet())load();}}
  if(door){door.tick(dt,far);if(far<8&&door.crossing(P.pos)&&!P.flying&&!busy()&&!mine?.busy&&!document.body.classList.contains('om-wait')){document.body.classList.add('om-wait');enter().finally(()=>setTimeout(()=>document.body.classList.remove('om-wait'),900));}}});
 /* the round stone, while it is shut */
 {const a=SITE.turn+Math.PI,x=SITE.x+Math.sin(a)*3,z=SITE.z+Math.cos(a)*3;W.addThing?.({kind:'minedoor',id:'mine_door',x,z,g:null,reach:5.5,label:()=>door&&door.state==='shut'&&!busy()?'Look at the round stone (E)':'',use:()=>{if(door?.state==='shut')ask();}});}
 async function ask(){const k=await import('../shadow-clock/card.js?v=old-mine-1');card||=k.createCard({G,onAct:act});const c=clock(),n=c?Object.keys(c.found).length:0;card.show({awake:n>0,title:'A round stone in the side of the hill',lines:['It is as high as a rider on a horse, and it looks like a clock without hands: five hollows, and a sixth in the middle.',n===5?'All five signs glow. It is waiting for something: the old clock is not whole yet.':n?n+' of the five signs '+(n===1?'glows':'glow')+'. The others are cold.':'There is a sign in every hollow. All of them are cold, and nothing here can be pushed.','A little warm air comes out from behind it, and very far away something drips.'],buttons:[['on','Ride on']]});}

 /* ---- on the maps ---- */
 const map={x:SITE.x,z:SITE.z,glyph:'⛏️',label:'The Old Mine',kind:'mine',ring:0},mini={x:SITE.x,z:SITE.z,col:'#9fb8d8',r:4,ring:0};let shown=false;map.hidden=mini.hidden=()=>!shown;W.mapMarkers?.push(map);W.miniMarkers?.push(mini);
 function look(){const r=kept();shown=!!(r.seen||r.ask);map.ring=mini.ring=r.seen?0:60;}
 function askHint(){write(r=>{r.ask=1;});look();}

 /* ---- while somebody is in there ---- */
 const inside=()=>!!(mine?.on||mine?.busy);
 const gate=kind=>{if(!inside())return;G.toast?.(kind==='flight'?'There is no sky in here.':'First ride out of the mine.');return true;};G.on('activityGate',gate);G.on('courseGate',()=>gate('course'));
 G.on('travelGate',()=>mine?.busy||stage?.filming?true:undefined);
 // the others see you at the round door
 G.on('netPos',p=>{if(!inside())return;const o=door?.exit();if(!o)return;p.x=+o.x.toFixed(2);p.z=+o.z.toFixed(2);});
 G.on('ride',r=>{if(stage?.filming||mine?.busy){r.target=0;r.noJump=true;}else if(mine?.on&&r.target>9.5)r.target=9.5;});
 G.on('key',e=>{if(stage?.filming&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))return stage.key()||undefined;return false;});
 G.on('escape',()=>stage?.key()||card?.mine&&(card.hide(),true)||undefined);G.on('state',o=>{if(mine)o.oldMine={in:mine.on,...stage?.state};});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sound?.hush();});
 G.quest?.addAch?.({id:'oldmine',icon:'⛏️',label:'Song of the cave',desc:'Let the five stones in the old mine sing in the right order',v:s=>s.cave?.sung?1:0,goal:1,r:{g:5,c:500}});
 S.ensure?.(s=>{if(s.cave!==undefined)s.cave=M.clean(s.cave);});
 G.oldMine={load,loadDoor,enter,askHint,placed,kept,sixth:()=>M.sixth(kept(),clock()),NIGHT:M.NIGHT,SITE,get mine(){return mine;},get stage(){return stage;},get door(){return door;},get card(){return card;},/** whoever comes along waits at the round door */get alone(){return inside()?door?.exit()||{x:SITE.x,z:SITE.z}:null;}};
}
