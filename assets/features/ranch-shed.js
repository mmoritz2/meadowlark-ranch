/* ============================================================================================
   The shed — every placed ranch thing back under one roof, with one question first.
   ============================================================================================
   Nothing is lost. The pieces lie in the save as they were, with the spot where they stood, and still
   belong to the ranch: builder points, level, stars and finished sets stay. From the shed a piece is
   set down again for free, one by one, or everything goes back to its old spot at once.
     s.decorShed [{id,t,x,z,ry,tight?}]   tight: it stood closer to something than the rules of today allow
   Houses and stables on bought land are not things in a shed; they stay. */
export const id='ranch-shed';
export const MOST=2000;   // as many pieces as the valley holds (placeAt in ranch3d.html)
const shedOf=s=>s?.decorShed||[];
export const countIn=(s,t)=>shedOf(s).filter(d=>d.t===t).length;
const newId=()=>Math.random().toString(36).slice(2,8);
/* All standing pieces go into the shed; a horse at a post goes home. */
export function putAway(s,tight=new Set()){
 const all=s.decor||[];if(!all.length)return {n:0,horses:0};
 let horses=0;for(const h of s.horses||[])if(h.hitch){h.hitch=null;horses++;}
 s.decorShed=shedOf(s).concat(all.map(d=>({...d,id:d.id||newId(),...(tight.has(d.id)?{tight:1}:{})})));s.decor=[];
 return {n:all.length,horses};
}
/* The pieces named go back to the spot where they stood; the others wait in the shed. */
export function putBack(s,ids){
 const go=[],stay=[],room=MOST-(s.decor||[]).length;for(const d of shedOf(s))(ids.has(d.id)&&go.length<room?go:stay).push(d);
 s.decor=(s.decor||[]).concat(go.map(({tight,...d})=>d));s.decorShed=stay;return {n:go.length,left:stay.length};
}
/* One piece of this kind leaves the shed, if there is one. */
export function take(s,t){const i=shedOf(s).findIndex(d=>d.t===t);return i<0?null:s.decorShed.splice(i,1)[0];}

export function install(G){
 const S=G.save,R=G.ranchSys,DC=G.tables.DECOR_CAT,toast=G.toast,esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const things=n=>n===1?'1 thing':n+' things',loan=new Set();   // loan: set down from the shed since the page was opened
 const count=t=>countIn(S.fresh(),t);
 function settle(horses){R.refreshLevel();G.ranch.refreshCaches();if(horses)G.horse.reloadHorses();G.ranch.rebuildStanding();repaint();}
 function repaint(){const b=G.$('buildPanel');if(b&&b.style.display==='flex'){b.style.display='none';G.ui.openBuild();}G.ui.rerender('shedPanel');}
 function awayAll(){
  R.endBuild();const tight=new Set();for(const o of R.decorObjs)if(o.d.id&&R.decorOk(o.d.t,o.d.x,o.d.z,o))tight.add(o.d.id);
  let got={n:0,horses:0};S.sync(s=>{got=putAway(s,tight);});if(!got.n)return got;
  for(const o of R.decorObjs.slice())R.liftDecor(o);
  settle(got.horses);G.sChime?.();toast('🛖 '+things(got.n)+' in the shed. Nothing is lost.');return got;
 }
 function taken(d){   // does something else stand on its old spot now?
  const c=DC[d.t];if(!c||!R.decorOk(d.t,d.x,d.z))return false;if(!d.tight)return true;
  return !c.flat&&R.decorObjs.some(o=>{const oc=DC[o.d.t]||{r:.3};return !oc.flat&&Math.hypot(o.d.x-d.x,o.d.z-d.z)<(c.r+oc.r)*.85;});
 }
 function backAll(){
  R.endBuild();const ids=new Set(shedOf(S.fresh()).filter(d=>!taken(d)).map(d=>d.id));
  let got={n:0,left:0};S.sync(s=>{got=putBack(s,ids);});if(got.n)R.rebuildDecor();
  settle(0);if(got.n){G.quest.questEvt('build2',0);G.quest.questEvt('ranchlvl',0);G.sChime?.();}
  toast(!got.n?'🛖 Something else stands on those spots now. You can set each thing down where you like.':'🏡 '+things(got.n)+' back in the old place.'+(got.left?' '+things(got.left)+' still in the shed, because something else stands there now.':''));return got;
 }
 function ask(){
  const s=S.fresh()||{},n=(s.decor||[]).length;if(!n){toast('🛖 No ranch things are standing outside just now.');return;}
  const tied=(s.horses||[]).some(h=>h.hitch),built=Object.keys(s.land?.b||{}).length;
  G.ask({title:'Put all your ranch things in the shed?',yes:'Yes, tidy up',no:'No, leave them',onYes:awayAll,
   text:(n===1?'One thing goes':'All '+n+' things go')+' into the shed. Nothing is lost, and your ranch level stays. You can put everything back where it was, or set it down somewhere new for free.'+(tied?' Horses at a post walk home to the barn.':'')+(built?' The buildings on your land stay.':'')});
 }
 /* "Remove last" while building: a thing from the shed goes back into the shed, it is not sold. */
 function giveBack(o){
  if(!o||!loan.has(o.d.id))return false;let post=false;
  S.sync(s=>{const d=(s.decor||[]).find(d=>d.id===o.d.id);if(!d)return;s.decor=s.decor.filter(x=>x!==d);s.decorShed=shedOf(s).concat(d);for(const h of s.horses||[])if(h.hitch===d.id){h.hitch=null;post=true;}});
  loan.delete(o.d.id);R.liftDecor(o);settle(post);toast('🛖 Back in the shed.');return true;
 }
 function page(){
  const s=S.fresh()||{},shed=shedOf(s),out=(s.decor||[]).length,kinds=new Map();for(const d of shed)kinds.set(d.t,(kinds.get(d.t)||0)+1);
  let h='<div class="ph">🛖 The Shed<button data-fx="close:shedPanel" style="margin-left:auto">✖</button></div>';
  h+=shed.length?'<p class="rsNote">'+things(shed.length)+' here, all yours. Setting them down again is free.</p><button class="claimBtn rsBig" data-fx="shed:back">🏡 Put everything back where it was</button>'
   :'<p class="rsNote">The shed is empty. Your ranch things can rest here whenever you want an empty yard.</p>';
  for(const [t,n] of kinds){const c=DC[t]||{label:'Ranch thing',emoji:'📦'};h+='<div class="evrow">'+c.emoji+' <b>'+esc(c.label)+'</b><span>'+n+' in the shed</span>'+(DC[t]?'<button data-fx="ranch:place:'+t+'">Set down</button>':'')+'</div>';}
  if(out)h+='<button class="rsBig" data-fx="shed:ask">🛖 Put all my ranch things in the shed ('+out+')</button>';
  return h+'<button class="rsBig" data-fx="ranch:build">🏗️ Build</button>';
 }
 const css=document.createElement('style');css.textContent='#shedPanel .rsNote{font-size:15px;line-height:1.5;margin:4px 0 8px}#shedPanel .rsBig,#buildPanel .rsBig{min-height:46px;font-size:15px;padding:8px 16px;margin:6px 0}#shedPanel .rsBig{display:block;width:100%}#buildPanel .rsRow{display:flex;flex-wrap:wrap;gap:0 8px}#buildPanel .rsRow .rsBig{flex:1 1 220px}';document.head.appendChild(css);
 G.ui.panel({id:'shedPanel',title:'🛖 The Shed',render:page});
 G.ui.action('shed',a=>{if(a[0]==='ask')ask();else if(a[0]==='back')backAll();else if(a[0]==='open')G.ui.open('shedPanel');});
 G.on('state',o=>{const s=S.fresh()||{};o.shed={n:shedOf(s).length,out:(s.decor||[]).length};});
 G.ranchShed={count,take(s,t){const d=take(s,t);if(d)loan.add(d.id);return d;},giveBack,awayAll,backAll,ask,
  buttons:s=>'<div class="rsRow"><button class="rsBig" data-fx="shed:ask"'+((s.decor||[]).length?'':' disabled')+'>🛖 Put all my ranch things back in the shed</button>'+(shedOf(s).length?'<button class="rsBig" data-fx="shed:open">🛖 Open the shed ('+shedOf(s).length+')</button>':'')+'</div>'};
}
