/* Feature package 'moon-lamp': the old lamp on the meadow between the barley and the red woods. By day there is a moth scratched into the
   glass and a line under it; after dark somebody may light it. What comes then: assets/moon-lamp/stage.js, fetched when somebody is near.
   Whoever is quiet long enough takes the Luna Moth Pegasus home; the lamp itself can be lit again on every night after that, only
   because it is nice. Save: s.moonLamp. */
import * as K from '../moon-lamp/plan.mjs?v=1';
import {takeAlong} from '../families/plan.mjs?v=1';
export const id='moon-lamp';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player;if(!P||!W?.addThing||!H?.standing)return;
 let stage=null,card=null,coming=null,failed=0,slow=0,rec=null,rest=null,body=null,shown=false;
 const kept=()=>rec||=K.clean(S.fresh()?.moonLamp),write=fn=>{let r=null;S.sync(s=>{const k=K.clean(s.moonLamp);if(fn(k,s)===false)return;s.moonLamp=k;r=k;});if(r)rec=r;return r;};
 const day=()=>G.time?.dayT?.()??.5,far=()=>Math.hypot(P.pos.x-K.LAMP.x,P.pos.z-K.LAMP.z);
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||G.oldMine?.mine?.busy||G.skyIsles?.on||P.flying);

 /* ---- fetched when needed ---- */
 const load=()=>stage?.ready?Promise.resolve(stage):coming||=Promise.all([import('../moon-lamp/stage.js?v=light-1'),import('../shadow-clock/card.js?v=old-mine-1')]).then(async([s,c])=>{card||=c.createCard({G,onAct:act,onStop:()=>endRest()});stage||=s.createStage({G,onTouch});await stage.build();return stage;}).catch(e=>{console.warn('moon lamp',e);failed++;return null;}).finally(()=>{coming=null;});
 /** her own coat and wings first, never borrowed ones */
 const model=()=>body||=Promise.resolve(H.breedModels?.get?.(K.KEY)||H.worldLOD?.loadFull?.(K.KEY)).catch(()=>{setTimeout(()=>{body=null;},8000);});
 const MOTH='<svg class="scCut" viewBox="0 0 100 100" aria-hidden="true"><path stroke-width="3.4" d="M50 34C42 18 24 10 8 11c2 14 12 26 30 29-9 3-14 10-12 19 1 6 5 9 8 11 3 8 1 15-4 21 10-3 15-11 15-20 3-3 5-6 5-11 0 5 2 8 5 11 0 9 5 17 15 20-5-6-7-13-4-21 3-2 7-5 8-11 2-9-3-16-12-19 18-3 28-15 30-29-16-1-34 7-42 23Zm0 0v32M50 34c-2-7-6-11-11-13M50 34c2-7 6-11 11-13"/><circle cx="28" cy="27" r="3.4" stroke-width="2.6"/><circle cx="72" cy="27" r="3.4" stroke-width="2.6"/></svg>';

 /* ---- the lamp ---- */
 function use(){if(busy()||rest)return;if(!stage?.ready){load();return;}
  if(!K.isNight(day())){if(!kept().seen)write(k=>{k.seen=1;});look();card.show({pic:MOTH,title:'An old lamp',lines:['Somebody has scratched a moth into the glass, with long tails on its wings. There is still oil in the lamp. Under the moth stands:'],riddle:kept().mare?'Light me when it is dark. I like to see them dance.':'Light me when it is dark. Then be quiet.',buttons:[['wait','Wait for the night'],['on','Ride on']]});return;}
  const alone=!!kept().mare;stage.lightUp(alone);model();if(!kept().lit)write(k=>{k.seen=1;k.lit=1;});look();}
 W.addThing({kind:'moonlamp',id:'old-lamp',x:K.LAMP.x,z:K.LAMP.z,g:null,reach:4.2,label:()=>!stage?.ready||stage.lit||rest||busy()||card?.on?'':K.isNight(day())?'Light the old lamp (E)':'Look at the old lamp (E)',use});
 function act(op){if(op==='wait')startRest();else if(op==='horses')G.ui?.openStable?.();}

 /* ---- waiting for the dark ---- */
 function startRest(){if(rest||busy()||K.isNight(day()))return;rest={left:((K.NIGHT.rest-day())%1+1)%1,gone:0};model();G.riding?.lock?.('moon-lamp',true);card.rest('You wait for the night');}
 function endRest(){if(!rest)return;rest=null;G.riding?.lock?.('moon-lamp',false);card?.rest('');}
 function restTick(dt){const step=Math.min(rest.left,dt*Math.min(.085,.006+rest.gone*1.1,.004+rest.left*1.1));rest.left-=step;rest.gone+=step;G.time.setDay(day()+step-dt/480);if(busy()||rest.left<=1e-5)endRest();}

 /* ---- she comes home with you ---- */
 function onTouch(at){let h=null;
  write((k,s)=>{if(k.mare)return false;h=H.grantHorse(s,K.KEY,{name:K.NAME,src:'exclusive',bond:55,extra:{sex:'f',exclusive:'She came down to the light and stayed with you'}});if(!h)return false;k.mare=k.lit=k.seen=1;G.money?.payReward?.(s,K.GIFT);try{takeAlong(s,h.id,H.alongRoom?.()||1);}catch(e){}});
  if(!h)return;H.reloadHorses?.();G.money?.refreshWallet?.();const mate=H.herd?.().find(a=>H.myHorses[a.idx]?.id===h.id);if(mate){mate.pos.set(at.x,0,at.z);mate.heading=at.h;mate.parts.group.position.set(at.x,W.groundH(at.x,at.z),at.z);mate.parts.group.rotation.y=at.h;}
  card?.show({pic:G.ui?.k?.thumb?.(K.KEY,{size:158,alt:''})||MOTH,title:K.NAME+' goes home with you',lines:['You stood so still that a small moth sat down on your sleeve. That is what she was waiting for.','The lamp is yours now, too. You may light it whenever you like.'],small:'+'+K.GIFT.c+' coins · +'+K.GIFT.g+' gems',buttons:[['on','Ride on'],['horses','My horses']]});G.sChime?.();G.run('moonLamp',{id:h.id});look();}

 /* ---- the letter and the mark ---- */
 function post(){const s=S.fresh();if(!s||(s.story?.era===2&&(s.story.idx||0)<3))return;const l=K.letterDue(s,kept());if(l&&!(s.inbox||[]).some(q=>q.id===l.id)){S.sync(q=>{G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});G.toast?.('A letter from Hesper is in your inbox.');}look();}
 function look(){shown=!kept().mare&&(!!kept().seen||!!(S.fresh()?.inbox||[]).some(q=>q.id===K.LETTER.id));}
 W.mapMarkers?.push({x:K.LAMP.x,z:K.LAMP.z,glyph:'🌙',label:'The old lamp',hidden:()=>!shown});W.miniMarkers?.push({x:K.LAMP.x,z:K.LAMP.z,col:'#c9e4a8',r:4,hidden:()=>!shown});

 let bare=false;const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;p.excludesGroundCover=(x,z)=>K.trodden(x,z)||was(x,z);bare=true;};

 /* ---- every moment ---- */
 G.on('tick',(dt0,t0)=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;if(!bare)sweep();
  if(rest)restTick(dt);const t=day();if(stage){stage.tick(dt,{busy:busy(),night:K.isNight(t)});if(stage.on&&!stage.on.alone){if(t>.075&&t<K.NIGHT.to)G.time.setDay(t-dt/480*.96);}}   // the night waits for her
  slow-=dt;if(slow>0)return;slow=.5;if(document.hidden||failed>3)return;const d=far();if(d<210&&!stage?.ready&&H.RIG?.()?.ready)load();if(d<120&&!kept().mare&&K.isNight(t))model();});
 G.on('interval30',()=>post());G.on('boot',()=>setTimeout(()=>{rec=null;post();look();},12500));G.on('rebuild',()=>{rec=null;});
 G.on('ride',r=>{if(rest){r.target=0;r.noJump=true;}});G.on('escape',()=>{if(rest){endRest();return true;}if(card?.mine){card.hide();return true;}});
 G.on('travelGate',()=>{if(stage?.on)stage.putOut();return undefined;});
 S.ensure?.(s=>{if(s.moonLamp!==undefined)s.moonLamp=K.clean(s.moonLamp);});
 G.quest?.addAch?.({id:'moonlamp',icon:'🌙',label:'A light in the dark',desc:'Light the old lamp at night and wait quietly',v:s=>s.moonLamp?.mare?1:0,goal:1,r:{g:4,c:300}});
 G.moonLamp={K,load,kept,post,startRest,reread(){rec=null;look();},get stage(){return stage;},get card(){return card;},get resting(){return !!rest;}};
}
