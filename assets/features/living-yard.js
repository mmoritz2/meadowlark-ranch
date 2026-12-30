/* Feature package 'living-yard': homes for animals and garden beds, placed like every other piece of the ranch.
   What there is and how it goes: assets/yard/plan.mjs; the houses: homes.js; the animals: family.js; what grows: beds.js. Save: s.yard. */
import * as Y from '../yard/plan.mjs?v=1';
import {smallMemory} from '../small-memory.mjs?v=hair-cuts-1';
export const id='living-yard';
export function install(G){
 const S=G.save,W=G.world,DC=G.tables.DECOR_CAT,P=G.horse?.player,RS=G.ranchSys,T=G.THREE;for(const k in Y.HOMES)DC[k]={...Y.HOMES[k],mk(){}};if(!P||!W?.things||!RS?.decorObjs)return;
 S.ensure?.(s=>{if(s.yard!==undefined)s.yard=Y.clean(s.yard);});let rec=Y.clean(S.fresh()?.yard),art=null,kit=null,slow=0,rain=0;
 const today=()=>new Date().toDateString(),few=smallMemory(),MOST=few?Y.MANY.small:Y.MANY.big,live=new Map(),FOOD=G.tables.FOODS3||{};
 const write=f=>{S.sync(s=>{const y=Y.clean(s.yard);f(y,s);s.yard=y;rec=y;});};
 /* the houses are part of the builder's art, so the ghost, the shop and the moving of pieces need to know nothing about them */
 const homes=import('../yard/homes.js?v=1').then(m=>{const wait=()=>{art=W.ranchBuilderArt;if(!art?.kit)return setTimeout(wait,400);m.createHomes(art);RS.rebuildDecor?.();};wait();}).catch(e=>console.warn('living yard',e));
 let loading=null,failed=0;const load=()=>kit?Promise.resolve(kit):loading||=Promise.all([import('../yard/family.js?v=1'),import('../yard/beds.js?v=1')]).then(([f,b])=>kit={createFamily:f.createFamily,beds:b.createBeds({G})}).catch(e=>{console.warn('living yard',e);failed++;return null;}).finally(()=>{loading=null;});
 const free=()=>!G.input?.blocked?.()&&!G.course?.get?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on&&!P.flying&&!(P.y>.3)&&!G.onFoot?.sitting,calm=()=>Math.abs(P.speed||0)<3.2;

 /* ---- grain ---- */
 function scatter(e){const f=e.home;if(!f||f.inside)return;const h=P.heading||0,o=e.o.g.position;let x=P.pos.x+Math.sin(h)*1.7,z=P.pos.z+Math.cos(h)*1.7;const toward=Math.atan2(o.x-P.pos.x,o.z-P.pos.z);if(Math.hypot(x-o.x,z-o.z)<1.9){x=P.pos.x+Math.sin(toward+1.5)*1.6;z=P.pos.z+Math.cos(toward+1.5)*1.6;}
  kit.beds.scatter(x,W.groundH(P.pos.x,P.pos.z),z,P.pos.x+Math.sin(h)*.35,P.pos.z+Math.cos(h)*.35);f.feed(x,z);G.petVoice?.(f.voice());
  const r=Y.feed(S.fresh()?.yard,f.family,today());if(!r.thanks)return;write((y,s)=>{const q=Y.feed(y,f.family,today());Object.assign(y,q.rec);if(!q.thanks)return;if(q.thanks.c)G.money.payReward(s,{c:q.thanks.c});else (s.items||={})[q.thanks.item]=(s.items[q.thanks.item]||0)+q.thanks.n;});G.money.refreshWallet?.();G.run('livingYard',{fed:f.family,days:rec.days[f.family]});
  setTimeout(()=>{const t=r.thanks;G.sChime?.();G.toast?.(t.say+': '+(t.c?'+'+t.c+' coins':'+'+t.n+' '+(FOOD[t.item]?.label||t.item).toLowerCase())+(r.now?'. They know you now and come to meet you!':''));},2600);}

 /* ---- garden beds ---- */
 let card=null,asked=null;const bedOf=o=>rec.beds[o.d.id]||null;
 function ask(o){asked=o;if(!card){const css=document.createElement('style');css.textContent=CSS;document.head.appendChild(css);card=document.createElement('section');card.id='ydCard';card.setAttribute('role','dialog');card.setAttribute('aria-label','What shall grow here?');document.body.appendChild(card);
   card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();const c=b.dataset.crop,q=asked;hide();if(c&&q)plant(q,c);});addEventListener('keydown',e=>{if(card.classList.contains('on')&&e.key==='Escape'){e.stopPropagation();hide();}},true);}
  card.innerHTML='<h2>What shall grow here?</h2><div class="ydRow">'+Object.entries(Y.CROPS).map(([k,c])=>'<button type="button" data-crop="'+k+'"><i style="background-position:'+Object.keys(Y.CROPS).indexOf(k)*50+'% 0"></i><b>'+c.label+'</b><span>'+(c.min<60?c.min+' minutes':'1 hour')+'</span></button>').join('')+'</div><button type="button" class="ydNo">Not now</button>';card.classList.add('on');document.body.classList.add('yd-card');card.querySelector('button').focus({preventScroll:true});}
 function hide(){card?.classList.remove('on');document.body.classList.remove('yd-card');asked=null;}
 function plant(o,c){write(y=>{y.beds[o.d.id]=Y.plant(c,Date.now());});G.beep?.(240,180,.12,'triangle',.08);G.toast?.(Y.CROPS[c].sown+' in the ground now and will grow while you ride, and even while you are away.');G.run('livingYard',{planted:c});}
 function water(o){write(y=>{const b=y.beds[o.d.id];if(b&&!b.w)b.w=Date.now();});kit?.beds.water(o);for(let i=0;i<9;i++)G.beep?.(1500+300*Math.sin(i*2.1),900,.07,'sine',.02,i*.12);G.run('livingYard',{watered:1});}
 function pick(o){let got=null;const now=Date.now();write((y,s)=>{const b=y.beds[o.d.id];if(!b||Y.growth(b,now)<1)return;const c=Y.CROPS[b.c];got={c:b.c,n:c.n};(s.items||={})[b.c]=(s.items[b.c]||0)+c.n;delete y.beds[o.d.id];});if(!got)return;G.sChime?.();G.refreshWallet?.();G.toast?.('+'+got.n+' '+Y.CROPS[got.c].label.toLowerCase()+' for your horse, fresh from the garden.');G.run('livingYard',{picked:got.c,n:got.n});}
 function bedLabel(o){if(!free()||!calm()||card?.classList.contains('on')||!kit)return '';const b=bedOf(o);if(!b)return 'Plant something (E)';const g=Y.growth(b,Date.now());if(g>=1)return 'Pick the '+Y.CROPS[b.c].label.toLowerCase()+' (E)';const m=Y.wait(b,Date.now());return b.w?Y.CROPS[b.c].label+': '+m+(m===1?' minute':' minutes')+' to go':'Water the '+Y.CROPS[b.c].label.toLowerCase()+' (E) · '+m+' min to go';}
 function bedUse(o){const b=bedOf(o);if(!b)return ask(o);if(Y.growth(b,Date.now())>=1)return pick(o);if(!b.w)water(o);}

 /* ---- which of them are near ---- */
 function enter(o){const fam=Y.HOMES[o.d.t].family,e={o,home:null,bed:null,things:[]},add=k=>{k.g=null;k.piece=o;e.things.push(k);W.things.push(k);};
  if(fam){e.home=kit.createFamily({G,o,family:fam,few});add({kind:'yardhome',id:'yd_'+o.d.id,x:0,z:0,reach:4.6,label:()=>!free()||!calm()||!e.home.list.length?'':e.home.inside?'':e.home.eating?'':'Scatter some grain for '+Y.FAMILIES[fam].word+' (E)',use:()=>scatter(e)});}
  else{e.bed=kit.beds.create(o);add({kind:'yardbed',id:'yd_'+o.d.id,x:0,z:0,reach:2.7,label:()=>bedLabel(o),use:()=>bedUse(o)});}
  live.set(o,e);return e;}
 function leave(o,e){e.home?.dispose();e.bed?.dispose();for(const k of e.things){const i=W.things.indexOf(k);if(i>=0)W.things.splice(i,1);}live.delete(o);if(asked===o)hide();}
 function look(){const near=[];for(const o of RS.decorObjs){if(!Y.HOMES[o.d.t])continue;const d=Math.hypot(o.g.position.x-P.pos.x,o.g.position.z-P.pos.z),e=live.get(o);if(d<(e?Y.NEAR+10:Y.NEAR))near.push([d,o]);}
  if(near.length&&!kit){if(failed<3)load();return;}near.sort((a,b)=>a[0]-b[0]);const keep=new Set(),size=near.map(([,o])=>{const f=Y.HOMES[o.d.t].family;return f?Y.FAMILIES[f].who.reduce((a,w)=>a+(few?w.small:w.n),0):0;}),gets=Y.share(size,MOST);
  for(let i=0;i<near.length;i++){const o=near[i][1];if(size[i]&&!gets[i])continue;keep.add(o);const e=live.get(o)||enter(o);if(e.home)e.home.limit=gets[i];for(const k of e.things){k.x=o.g.position.x;k.z=o.g.position.z;}}
  for(const [o,e]of live)if(!keep.has(o)||!RS.decorObjs.includes(o))leave(o,e);
  if(!keep.size)return;const now=Date.now();for(const [o,e]of live)if(e.home&&!e.home.full){e.home.more();break;}
  let wet=null;for(const [o,e]of live)if(e.bed){const b=bedOf(o);e.bed.set(b?.c||null,b?Y.growth(b,now):0);if(b&&!b.w&&rain>.35&&Y.growth(b,now)<1)(wet||=[]).push(o.d.id);}
  if(wet)write(y=>{for(const q of wet)if(y.beds[q]&&!y.beds[q].w)y.beds[q].w=now;});}   // the rain does the watering, too
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0)||document.getElementById('load'))return;slow-=dt;if(slow<=0&&!document.hidden){slow=.35;rain=G.weather?.now?.rain||0;look();}if(!live.size)return;
  const night=Y.homeTime(G.time?.dayT?.()??.5,rain);kit.beds.tick(dt);for(const e of live.values())if(e.home&&e.o.g.visible)e.home.tick(dt,{night,friends:(rec.days[e.home.family]||0)>=Y.FRIENDS});if(card?.classList.contains('on')&&(!asked||Math.hypot(asked.g.position.x-P.pos.x,asked.g.position.z-P.pos.z)>5))hide();});
 G.on('decorRemoved',d=>{for(const [o,e]of live)if(o.d===d||o.d.id===d?.id)leave(o,e);if(rec.beds[d?.id])write(y=>{delete y.beds[d.id];});});
 G.on('decorPlaced',()=>{slow=0;});
 G.livingYard={Y,get rec(){return rec;},live,load,homes,look,scatter,plant,water,pick,ask,hide,get kit(){return kit;},reread(){rec=Y.clean(S.fresh()?.yard);}};
}
const CSS=`
#ydCard{position:fixed;left:50%;bottom:calc(5vh + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:12;display:none;box-sizing:border-box;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:18px 20px 16px;border-radius:20px;background:#fbf4e2;border:1px solid #d9c79f;box-shadow:0 16px 50px rgba(20,24,12,.4);color:#33241a;font-family:Nunito,system-ui,sans-serif;text-align:center}
#ydCard.on{display:block;animation:ydUp .28s cubic-bezier(.2,.8,.3,1)}@keyframes ydUp{from{opacity:0;transform:translate(-50%,24px)}}
#ydCard h2{margin:0 0 12px;font:700 25px/1.2 Georgia,serif;color:#33241a}#ydCard .ydRow{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#ydCard button{font-family:inherit;cursor:pointer;touch-action:manipulation;color:#33241a}#ydCard [data-crop]{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:8px 6px 11px;border-radius:14px;border:1px solid #cdb888;background:#fffaf0}#ydCard [data-crop]:hover{background:#eef3dc;border-color:#8fa86a}
#ydCard i{display:block;width:100%;max-width:150px;aspect-ratio:4/3;border-radius:10px;background:url(assets/yard/crops.webp?v=1) 0 0/300% 100% no-repeat #cfd9b0}#ydCard b{font-size:18px;line-height:1.25}#ydCard span{font-size:15.5px;color:#5a4634}
#ydCard .ydNo{margin-top:12px;min-height:44px;padding:8px 22px;border-radius:12px;border:1px solid #cdb888;background:transparent;font-weight:800;font-size:16px}#ydCard button:focus-visible{outline:3px solid #d8902c;outline-offset:2px}
body.yd-card :is(#ctx,#rushQuick,#seRidePace,#seJump,#jumpBtn,#stickZone,#seEmote,#hint,#leadBtn,#flyBtn,#rrChip){display:none!important}
body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.talk-view,.freecam,.posing,.photo-studio) #ydCard{display:none!important}
@media(max-height:500px){#ydCard{padding:10px 14px;bottom:calc(6px + env(safe-area-inset-bottom))}#ydCard h2{font-size:20px;margin-bottom:7px}#ydCard i{max-width:112px}#ydCard .ydNo{margin-top:7px}}
@media(prefers-reduced-motion:reduce){#ydCard{animation:none!important}}`;
