/* Feature package 'shadow-clock': five tall stones with an eye, five sleeping slabs, and an old clock in the meadow
   behind Loon Lake. This file holds the door, the page and what is remembered; what happens in the valley is in assets/shadow-clock/. */
import * as R from '../shadow-clock/rules.mjs?v=valley-tales-3';
import {svgOf,signOf} from '../shadow-clock/pictures.mjs?v=1';
export const id='shadow-clock';
export function install(G){
 const S=G.save,W=G.world,P=G.horse?.player;if(!P||!W)return;let valley=null,coming=null,failed=0,wait=9,slow=0;
 const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),kept=()=>R.clean(S.fresh()?.shadow);
 /* ---- where the old clock stands: in the meadow behind Loon Lake, and beside whatever the player has built there ---- */
 function home(){const own=G.ranchSys?.decorObjs||[];for(const [x,z]of R.HOME)if(!own.some(o=>Math.hypot((o.d?.x??999)-x,(o.d?.z??999)-z)<6))return {x,z};return {x:R.HOME[0][0],z:R.HOME[0][1]};}
 const load=()=>valley?Promise.resolve(valley):coming||=import('../shadow-clock/valley.js?v=valley-tales-3').then(m=>{const at=home();for(const m of [rows[0].map,rows[0].mini])Object.assign(m,at);return m.createValley({G,home:at,kept,onWake,onWhole,onPage:open});}).then(v=>valley=v).catch(e=>{console.warn('shadow clock',e);failed++;wait=30;return null;}).finally(()=>{coming=null;});

 /* ---- what is remembered and given ---- */
 function onWake(id){let r=null;S.sync(s=>{r=R.wake(s.shadow,id);if(!r.fresh)return;s.shadow=r.rec;G.money.payReward(s,R.GIFT);});if(r.fresh){G.money.refreshWallet?.();G.run('shadowClock',{woke:id,found:R.count(r.rec)});G.ui?.rerender?.('shadowPanel');}return r;}
 function onWhole(){let r=null;S.sync(s=>{r=R.finish(s.shadow);if(!r.fresh)return;s.shadow=r.rec;G.money.payReward(s,R.LAST);});if(r.fresh){G.money.refreshWallet?.();G.run('shadowClock',{whole:true,found:5});G.ui?.rerender?.('shadowPanel');}return r;}
 function seen(){if(!kept().seen)S.sync(s=>{s.shadow={...R.clean(s.shadow),seen:1};});}
 function ask(id){if(!R.stoneOf(id)||kept().ask[id])return;S.sync(s=>{const r=R.clean(s.shadow);r.ask[id]=1;s.shadow=r;});valley?.refresh();look();}

 /* ---- on the maps: the old clock, the stones that were found, and a circle where a clearer hint was asked for ---- */
 const rows=[{id:'home',...home()},...R.STONES].map(q=>{const row={id:q.id,on:false,map:{x:q.x,z:q.z,glyph:'⏳',label:q.id==='home'?'The Shadow Clock':q.name,kind:'shadow'},mini:{x:q.x,z:q.z,col:'#e9c98a',r:4}};row.map.hidden=row.mini.hidden=()=>!row.on;W.mapMarkers?.push(row.map);W.miniMarkers?.push(row.mini);return row;});
 function look(){const r=kept(),n=R.nextOf(r);for(const m of rows){const found=!!r.found[m.id],near=!found&&r.ask[m.id]&&n?.id===m.id;m.on=m.id==='home'?!!(r.seen||R.count(r)):found||near;m.map.ring=m.mini.ring=near?46:0;}}
 const quiet=()=>!document.getElementById('load')&&!document.hidden&&!G.course?.get?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on;
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;if(valley)valley.tick(dt);slow-=dt;if(slow<=0){slow=1;if(!document.getElementById('load'))look();}
  if(!valley&&!coming&&failed<4&&quiet()){wait-=dt;if(wait<=0&&W.fallsLandscape?.rock?.material?.map)load();}});
 G.on('ride',r=>{if(valley?.resting){r.target=0;r.noJump=true;}});
 G.on('key',e=>{if(!valley?.resting)return false;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){valley.stopRest();return true;}return false;});
 G.on('escape',()=>valley?.key()||undefined);G.on('state',o=>{if(valley)o.shadowClock=valley.state;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)valley?.hush();});

 /* ---- Old Rook fishes within sight of it ---- */
 G.on('dlgOpen',(def,d)=>{
  if(def?.id!=='rook')return;const r=kept(),b=document.createElement('button');b.type='button';b.className='scAsk';b.style.marginRight='6px';b.textContent=r.whole?'The clock goes again!':'What is that stone table behind the lake?';
  b.onclick=e=>{e.stopPropagation();seen();b.remove();const p=d.querySelector('p');if(p)p.textContent=r.whole?'I heard it ring, all the way out on the lake. My grandfather always said it would, if only somebody would look at a shadow long enough.':R.count(r)?'So the stones are waking up! Take what they gave you to the table. It has been waiting longer than I have.':'That is the Shadow Clock. Older than the ranch, older than the bridge. It lost its hours, all five. My grandfather used to say: look west when the sun goes down, and watch where the light falls. I never had the patience. Fish are easier.';};
  d.insertBefore(b,d.querySelector('#dlgBtn'));
 });

 /* ---- the page ---- */
 const CSS=`
#shadowPanel .scp{display:grid;grid-template-columns:minmax(280px,390px) 1fr;gap:18px;color:#33241a}#shadowPanel .scTable{background:#fffaf0;border:1px solid #dcccae;border-radius:20px;padding:16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px}
#shadowPanel .scDial{width:100%;max-width:330px;display:block}#shadowPanel .scTable p{margin:0;font-size:16px;line-height:1.42;color:#5a4634}#shadowPanel .scTable b.now{font-size:20px}
#shadowPanel .scTurn{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}#shadowPanel .scTurn button:last-child:nth-child(odd){grid-column:1/3}
#shadowPanel.scP .scTurn button{min-height:46px;padding:4px 8px;font-size:15px}
#shadowPanel .scRows{display:flex;flex-direction:column;gap:10px;min-width:0}#shadowPanel .scRow{display:flex;gap:16px;align-items:center;background:#fffaf0;border:1px solid #dcccae;border-radius:18px;padding:10px 16px 10px 12px;min-height:88px}#shadowPanel .scRow.next{background:#fff3d3;border-color:#d8a03c;box-shadow:inset 0 0 0 1px #d8a03c}#shadowPanel .scRow.shut{background:#efe8d8;border-color:#d9ccb0}#shadowPanel .scRow.shut h3{color:#6d5c47}#shadowPanel .scRow.shut p{color:#7d6c56}
#shadowPanel .scCutStone{flex:none;width:86px;height:86px;border-radius:47% 53% 50% 50%/52% 49% 51% 48%;background:radial-gradient(circle at 38% 30%,#bdb9ae,#918e86 62%,#73706a);display:grid;place-items:center;box-shadow:inset 0 2px 4px rgba(255,255,255,.4),inset 0 -4px 8px rgba(20,18,14,.3)}#shadowPanel .six .scCutStone{background:radial-gradient(circle at 38% 30%,#55575f,#33353c 62%,#24262c)}#shadowPanel .six .scCutStone svg,#shadowPanel .six.found .scCutStone svg{stroke:#cfe2ff;filter:drop-shadow(0 0 3px rgba(150,200,255,.8))}#shadowPanel .shut .scCutStone{background:radial-gradient(circle at 38% 30%,#a9b096,#7f8a6c 62%,#64704f)}
#shadowPanel .scCutStone svg{width:74px;height:74px;fill:none;stroke:#3b382f;stroke-linecap:round;stroke-linejoin:round}#shadowPanel .found .scCutStone svg{stroke:#5a3a10;filter:drop-shadow(0 0 2px rgba(255,190,90,.9))}
#shadowPanel .scRow>div:last-child{flex:1;min-width:0}#shadowPanel .scRow h3{margin:0;font-size:19px;line-height:1.2;color:#33241a}#shadowPanel .scCutStone svg.sg{width:58px;height:58px;stroke-width:1.45}
#shadowPanel .scRow p{margin:3px 0 0;font-size:16px;line-height:1.4;color:#5a4634}#shadowPanel .scRow p.r{font-size:18px;font-weight:800;color:#33241a}#shadowPanel.scP .scRow button{margin-top:8px;min-height:42px;padding:0 16px;font-size:15px}
@media(max-width:820px){#shadowPanel .scp{grid-template-columns:1fr}#shadowPanel .scDial{max-width:260px}}
@media(max-height:480px) and (min-width:700px){#shadowPanel .scp{grid-template-columns:270px 1fr;gap:12px}#shadowPanel .scDial{max-width:190px}#shadowPanel .scTable{padding:10px}#shadowPanel .scCutStone{width:66px;height:66px}#shadowPanel .scCutStone svg{width:56px;height:56px}#shadowPanel .scCutStone svg.sg{width:44px;height:44px}#shadowPanel .scRow{min-height:70px}}
`;
 let styled=false;
 /* the table seen from above, north at the top, with the pin's shadow where it lies at this moment */
 function dial(r){
  const d=G.time.dayT(),sun=R.sunAt(d),k=92/R.RING,at=h=>{const a=R.sunAt(h).turn+Math.PI;return [150-Math.sin(a)*R.RING*k,150-Math.cos(a)*R.RING*k];};let o='<svg class="scDial" viewBox="0 0 300 300" role="img" aria-label="The old clock from above, '+R.count(r)+' of 5 hours are home"><defs><radialGradient id="scG" cx=".4" cy=".32" r=".75"><stop offset="0" stop-color="#d0cbbe"/><stop offset=".7" stop-color="#a5a198"/><stop offset="1" stop-color="#817e77"/></radialGradient></defs><circle cx="150" cy="153" r="139" fill="rgba(60,45,20,.18)"/><circle cx="150" cy="150" r="138" fill="url(#scG)" stroke="#6d6a62" stroke-width="2"/><circle cx="150" cy="150" r="124" fill="none" stroke="#8b887f" stroke-width="2.5"/>';
  if(sun.height>.02){const l=Math.min(116,30/Math.tan(sun.height)*1.25+12),x=150+Math.sin(sun.turn)*l,y=150+Math.cos(sun.turn)*l,nx=Math.cos(sun.turn)*5,ny=-Math.sin(sun.turn)*5;o+='<path d="M'+(150-nx).toFixed(1)+' '+(150-ny).toFixed(1)+'L'+(x-nx*.4).toFixed(1)+' '+(y-ny*.4).toFixed(1)+'L'+(x+nx*.4).toFixed(1)+' '+(y+ny*.4).toFixed(1)+'L'+(150+nx).toFixed(1)+' '+(150+ny).toFixed(1)+'Z" fill="rgba(38,36,44,.55)"/>';}
  for(const h of R.HOURS){const [x,y]=at(h.day),q=R.STONES.find(s=>s.hour===h.id),on=!!r.found[q.id];o+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="17" fill="'+(on?'#d29a45':'#6f6c65')+'" stroke="'+(on?'#8a5a1c':'#55524c')+'" stroke-width="2"/>'+(on?'<g transform="translate('+(x-12).toFixed(1)+' '+(y-12).toFixed(1)+')" fill="none" stroke="#4a2c08" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+R_SIGN(h.id)+'</g>':'');}
  const s6=R.HOLLOWS[5];o+='<circle cx="'+(150-s6[0]*k).toFixed(1)+'" cy="'+(150-s6[1]*k).toFixed(1)+'" r="11" fill="'+(G.oldMine?.kept?.().night?'#33507e':'#2e2c2a')+'" stroke="#4a4843" stroke-width="2"/><circle cx="150" cy="150" r="8" fill="#8a8780" stroke="#5c5a54" stroke-width="2"/></svg>';return o;}
 const R_SIGN=k=>signOf(k).replace(/^<svg[^>]*>|<\/svg>$/g,'');
 /* the dark hollow in the middle: what is known about it */
 const STAR='<svg class="sg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5L13.9 9.4L21 12L13.9 14.6L12 21.5L10.1 14.6L3 12L10.1 9.4Z"/><path d="M18.500 4.500V6.500M17.500 5.500H19.500M5.500 17.500V19.500M4.500 18.500H6.500"/></svg>';
 function sixRow(q){if(!q)return '';const lit=['isle','carry','home'].includes(q.k);return '<section class="scRow six '+(q.k==='home'?'found':q.k==='shut'?'shut':'next')+'"><div class="scCutStone">'+(lit?STAR:'')+'</div><div><h3>'+esc(q.title)+'</h3><p>'+esc(q.words)+'</p>'+(q.k==='open'&&!G.oldMine.kept().ask&&!G.oldMine.kept().seen?'<button type="button" class="claimBtn" data-fx="shadow:mine">Give me a clearer hint</button>':q.k==='open'?'<p>There is a mark on your map now, in the far north, where the mountains begin.</p>':'')+'</div></section>';}
 function render(){
  if(!styled){styled=true;const css=document.createElement('style');css.id='shadowPageCss';css.textContent=CSS;document.head.append(css);}document.getElementById('shadowPanel')?.classList.add('scP');
  const r=kept(),n=R.nextOf(r),c=R.count(r),h=R.hourNow(G.time.dayT()),beside=!!valley?.beside,six=G.oldMine?.sixth?.()||null;
  const words=r.whole?(beside?'Turn the day to any of its hours. The sun will hurry for you.':'All five hours are home. Ride to the old clock to turn the day.'):c===5?'All five hours are awake. Bring them home, to the round stone table in the meadow behind Loon Lake.':c?c+' of 5 hours '+(c===1?'is':'are')+' awake. Every evening, one more can wake.':'Five hollows, and nothing in them. Somewhere in the valley the hours of this clock are asleep. When the sun goes down, light wakes them.';
  const dialBox='<section class="scTable">'+dial(r)+(r.whole?'<b class="now">'+(h?esc(h.name):'Night')+'</b>':'')+'<p>'+esc(words)+'</p>'+(r.whole&&beside?'<div class="scTurn">'+R.HOURS.map(q=>'<button type="button" class="claimBtn" data-fx="shadow:turn:'+q.id+'">'+esc(q.name.replace('The Hour of ',''))+'</button>').join('')+(six?.k==='home'?'<button type="button" class="claimBtn" data-fx="shadow:turn:stars">Stars</button>':'')+'</div>':'')+'</section>';
  const list=R.STONES.map(s=>{const f=r.found[s.id],hr=R.hourOf(s.hour);
   if(f)return '<section class="scRow found"><div class="scCutStone">'+signOf(hr.id,'sg')+'</div><div><h3>'+esc(hr.name)+'</h3><p>'+esc(s.name)+', '+esc(s.land)+'. '+esc(hr.words)+'</p></div></section>';
   if(n?.id===s.id)return '<section class="scRow next"><div class="scCutStone">'+svgOf(s.id)+'</div><div><h3>Where the next one sleeps</h3><p class="r">“'+esc(s.hint)+'”</p>'+(r.ask[s.id]?'<p>'+esc(s.clear)+' There is a circle on your map now. Be there in the evening, or rest beside the stone until then.</p>':'<button type="button" class="claimBtn" data-fx="shadow:ask:'+s.id+'">Give me a clearer hint</button>')+'</div></section>';
   return '<section class="scRow shut"><div class="scCutStone"></div><div><h3>Still asleep under its moss</h3><p>Another slab will show you the way.</p></div></section>';}).join('')+sixRow(six);
  return '<div class="scp">'+dialBox+'<div class="scRows">'+list+'</div></div>';
 }
 G.ui?.panel?.({id:'shadowPanel',title:'The Shadow Clock',render});
 function open(){seen();look();G.ui?.open?.('shadowPanel');G.ui?.rerender?.('shadowPanel');load();}
 G.ui?.action?.('shadow',a=>{if(a?.[0]==='ask'){ask(a[1]);G.ui.rerender('shadowPanel');}else if(a?.[0]==='mine'){G.oldMine?.askHint?.();G.ui.rerender('shadowPanel');}else if(a?.[0]==='turn'){G.hidePanels?.();G.seFrame?.settle?.();valley?.turn(a[1]);}else open();});
 G.quest?.addAch?.({id:'shadowclock',icon:'⏳',label:'The clock goes again',desc:'Wake all five hours of the Shadow Clock',v:s=>R.count(R.clean(s.shadow)),goal:5,r:{g:5,c:500}});
 S.ensure?.(s=>{if(s.shadow!==undefined)s.shadow=R.clean(s.shadow);});
 G.shadowClock={open,load,kept,render,ask,get valley(){return valley;},get state(){return valley?.state||null;},get resting(){return !!valley?.resting;},/** nothing heavy just now, please */get moment(){const s=valley?.state;return !!s&&(s.resting||s.waking||s.beam&&!!s.near);},rules:R};
}
