/* Valley Tales: the small part that is always there. It keeps how far each tale has come, puts the question into the
   talk of whoever has a tale to tell, a painted bubble over their head, and the page in the Journey. The tales
   themselves (assets/valley-tales/) are fetched when one of them is begun, or when you ride past what one has changed. */
import * as R from '../valley-tales/rules.mjs?v=valley-tales-3';
import {ABOUT,NAMES,UI,TITLE} from '../valley-tales/words.mjs?v=valley-tales-3';
export const id='valley-tales';
const PICTURES='1',NEAR={gate:[223,-146,230],letter:[18,17,130],kip:[233,-87,170],tracks:[-152,-195,120],bridge:[0,118,70],thief:[-208,122,110],bell:[-232,-262,150],still:[-240,286,215],punt:[305,300,120]},SPEAKS={letter:{rook:'rook',tell:'june'},kip:{theo:'theo'},tracks:{back:'tomas'},bell:{back:'qf_ebbe'},still:{wait:'qo_juno'},punt:{rope:'qw_nel'}};
export function install(G){
 const S=G.save,W=G.world,T=G.THREE,P=G.horse?.player;if(!T||!W||!S||!P)return;
 S.ensure?.(s=>{if(!s.tales||typeof s.tales!=='object')s.tales=R.sanitize(null);});
 let rec=R.sanitize(S.fresh()?.tales),book=null,loading=null,failed=0,slow=1.2;
 const today=()=>new Date().toDateString(),esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function change(f){let out=false,done=false;S.sync(s=>{const r=R.sanitize(s.tales);out=f(r,s);s.tales=r;rec=r;done=true;});if(!done)out=f(rec,null);G.ui?.rerender?.('questPanel');return out;}
 const step=t=>R.stepOf(rec,t),region=r=>{const w=G.worldPkg,rg=w?.regionById?.(r);try{return !rg||w.regionUnlocked(rg);}catch(e){return true;}};
 const may=t=>R.mayStart(t,{story:G.quest?.storyIdx?.()??0,open:region})&&!step(t);
 const store={step,get rec(){return rec;},get following(){return rec.follow;},teller:t=>R.taleOf(t)?.teller,picture:t=>new URL('../valley-tales/'+t+'.webp?v='+PICTURES,import.meta.url).href,
  begin:t=>change(r=>R.begin(r,t)),advance:(t,from)=>change(r=>R.advance(r,t,from,today())),follow:t=>change(r=>R.follow(r,t)),
  /** The end of a tale, and what it brings: once. */
  finish(t,from){let gift='';change((r,s)=>{if(R.advance(r,t,from,today())!=='done')return;const w=R.taleOf(t).reward;if(s)G.money?.payReward?.(s,w);gift=G.money?.rewardLabel?.(w)||'';});G.money?.refreshWallet?.();G.sGem?.();return gift;}};
 const load=()=>book?Promise.resolve(book):loading||=import('../valley-tales/book.js?v=valley-tales-3').then(m=>book=m.openBook(G,store)).catch(e=>{console.warn('valley tales',e);loading=null;failed++;return null;});

 /* ---- who has something to tell ---- */
 const speaker=t=>{const s=step(t);return s===''?(may(t)?R.taleOf(t).teller:''):SPEAKS[t]?.[s]||'';};
 const mine=def=>R.TALES.filter(t=>speaker(t.id)===def.id).map(t=>t.id);
 /* Somebody you are on your way to for a tale speaks about it at once; a new tale is a question in the talk. */
 G.on('talk',def=>{
  if(book?.S.busy)return true;
  for(const t of R.TALES){const s=step(t.id);if(!s||s==='done'||!t.people.includes(def.id))continue;const story=G.quest?.STORY?.[G.quest.storyIdx?.()],theirs=story&&(story.npc||'wren')===def.id;if(theirs&&rec.follow!==t.id)continue;if(book?.talk(def.id,t.id))return true;}
  return false;
 });
 G.on('dlgOpen',(def,d)=>{
  for(const t of mine(def)){const s=step(t),b=document.createElement('button');b.type='button';b.className='vtAsk';b.textContent=s?ABOUT[t].title:UI.ask[t];b.style.marginRight='6px';b.onclick=e=>{e.stopPropagation();d.style.display='none';G.dialogue?.settle?.();if(s)load().then(k=>k?.talk(def.id,t));else begin(t);};d.insertBefore(b,d.querySelector('#dlgBtn'));}
 });
 async function begin(t){if(step(t))return false;const k=await load();return k?k.begin(t):false;}

 /* ---- the bubble over their head ---- */
 let face=null;const bubbles=new Map();
 function paint(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),b=new Path2D('M30 14H98Q116 14 116 32V68Q116 86 98 86H70L52 110 50 86H30Q12 86 12 68V32Q12 14 30 14Z');x.shadowColor='rgba(20,14,6,.55)';x.shadowBlur=9;x.shadowOffsetY=3;x.fillStyle='#fff6df';x.fill(b);x.shadowColor='transparent';x.lineWidth=5;x.strokeStyle='#c08a3a';x.stroke(b);x.fillStyle='#8a5a22';for(const k of [40,64,88]){x.beginPath();x.arc(k,50,7.5,0,7);x.fill();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
 function bubble(who,on){
  let b=bubbles.get(who);if(!on){if(b)b.visible=false;return;}if(!b){const e=W.npcList?.find(n=>n.def?.id===who);if(!e)return;face||=new T.SpriteMaterial({name:'World | tale bubble',map:paint(),transparent:true,depthWrite:false});b=new T.Sprite(face);b.scale.setScalar(.5);b.raycast=()=>{};b.position.y=b.userData.lift=e.def.rider?3.5:2.62;e.g.add(b);bubbles.set(who,b);}
  b.visible=true;
 }
 const marks=R.TALES.map(t=>{const row={id:t.id,x:0,z:0,on:false},hidden=()=>!row.on;row.map={x:0,z:0,glyph:'\u{1F4AC}',label:ABOUT[t.id].title,hidden};row.mini={x:0,z:0,col:'#fff1c9',r:4,hidden};W.mapMarkers?.push(row.map);W.miniMarkers?.push(row.mini);return row;});
 function look(){
  const quiet=!!(G.dialogue?.active||book?.S.busy||G.foalTale?.busy),want=new Set(quiet?[]:R.TALES.map(t=>speaker(t.id)).filter(Boolean));for(const who of new Set([...bubbles.keys(),...want]))bubble(who,want.has(who));
  for(const m of marks){const s=step(m.id);let p=null;if(rec.follow===m.id)p=book?.target?.()||null;if(!p){const who=speaker(m.id),e=who&&W.npcList?.find(n=>n.def?.id===who);if(e)p={x:e.g.position.x,z:e.g.position.z};}
   m.on=!!p&&s!=='done';if(p){m.map.x=m.mini.x=p.x;m.map.z=m.mini.z=p.z;m.map.ring=m.mini.ring=p.r||0;}}
  if(failed>3)return;let need=false;for(const t of R.TALES){const s=step(t.id),n=NEAR[t.id],close=Math.hypot(P.pos.x-n[0],P.pos.z-n[1])<n[2];if(book?.open[t.id])continue;if(close&&(t.id!=='letter'||s)||s&&s!=='done'&&rec.follow===t.id){if(book)book.set(t.id);else need=true;}}
  if(need||rec.follow&&!book)load();
 }
 G.on('tick',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;book?.tick(dt);slow-=dt;if(slow<=0){slow=.5;if(!document.getElementById('load'))look();}
  if(bubbles.size){const t=performance.now()/1000;for(const b of bubbles.values())if(b.visible)b.position.y=b.userData.lift+Math.sin(t*2.1)*.035;}});
 G.on('key',e=>{if(!book)return false;return book.key(e.code)||false;});
 G.on('escape',()=>book?.key('Escape')||undefined);
 G.on('ride',r=>{if(book?.S.busy){r.target=0;r.noJump=true;}});

 /* ---- the page ---- */
 const css=document.createElement('style');css.textContent='.vtTales{display:grid;gap:12px;margin-top:8px}.vtTale{display:flex;gap:14px;align-items:stretch;background:#fffaf0;border:1px solid #e2d3ae;border-radius:14px;overflow:hidden;color:#3b2c1a}.vtPic{width:min(38%,250px);flex:none;overflow:hidden;background:#d9cdb2}.vtPic img{display:block;width:100%;height:100%;min-height:118px;object-fit:cover}.vtTale.shut .vtPic img{filter:blur(9px) saturate(.45) brightness(.95);transform:scale(1.12)}.vtTale>div:last-child{flex:1;min-width:0;padding:11px 14px 12px 0;display:flex;flex-direction:column;gap:4px;align-items:flex-start}.vtTale b{font-size:17px}.vtTale small{font-weight:800;color:#8a6a3a}.vtTale p{margin:0 0 6px;font-size:14px;line-height:1.38}.vtTale button{margin-top:auto;min-height:42px}@media(max-width:600px){.vtTale{flex-direction:column;gap:0}.vtPic{width:100%;height:150px}.vtTale>div:last-child{padding:11px 14px 14px}.vtTale button{width:100%;min-height:48px}}';document.head.append(css);
 function render(){
  const all=R.finished(rec)===R.TALES.length;
  return '<div class="vtPanel"><p style="margin:4px 0">'+esc(all?UI.all:UI.intro)+'</p><div class="vtTales">'+R.TALES.map(t=>{const s=step(t.id),A=ABOUT[t.id],done=s==='done',on=s&&!done,open=may(t.id),line=done?A.page:on?A.steps[s]:open?A.little:R.PLACE[t.id]?'Somebody in '+A.where+' has a tale. The road there is still closed.':'Somebody '+(t.id==='letter'?'at the ranch':'in Cottonwood')+' has a tale, but does not know you well enough yet.';
   return '<div class="vtTale '+(done||on?'':'shut')+'"><div class="vtPic"><img alt="" loading="lazy" src="'+store.picture(t.id)+'"></div><div><small>'+esc(A.where)+' · '+(done?UI.done:on?UI.on:open?UI.waits:'')+'</small><b>'+esc(done||on?A.title:open?A.title:'\u2026')+'</b><p>'+esc(line)+'</p>'+(done?'<button data-fx="tales:page:'+t.id+'">'+esc(UI.again)+'</button>':on||open?'<button class="claimBtn" data-fx="tales:show:'+t.id+'">'+esc(UI.show)+'</button>':'')+'</div></div>';}).join('')+'</div></div>';
 }
 G.ui?.questTab?.({id:'tales',label:TITLE,pos:2,render});
 G.ui?.action?.('tales',a=>{const [op,t]=a||[];if(!R.taleOf(t))return;G.hidePanels?.();if(op==='show'){store.follow(t);load();}else if(op==='page')load().then(k=>k?.again(t));});
 /** For the card in the Journey. */
 function card(){const n=R.finished(rec),on=rec.follow&&step(rec.follow),wait=R.TALES.filter(t=>may(t.id)).length;return {pct:Math.round(100*R.TALES.reduce((a,t)=>a+R.share(rec,t.id),0)/R.TALES.length),sub:on?ABOUT[rec.follow].title:n+' of '+R.TALES.length+' told',status:on?ABOUT[rec.follow].steps[step(rec.follow)]:wait?ABOUT[R.TALES.find(t=>may(t.id)).id].little:'',art:store.picture(rec.follow||(rec.done.gate?'gate':'letter')),isNew:wait>0&&!n,sig:'tales'+n+wait};}
 G.valleyTales={get busy(){return !!book?.S.busy;},get hush(){return !!book?.open.thief?.hush;},get filming(){return !!book?.S.run?.film;},get rec(){return rec;},step,may,begin,card,follow:store.follow,open:load,change,get book(){return book;}};
 G.on('state',o=>{o.valleyTales={...rec,...(book?.state||{})};});
}
