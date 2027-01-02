/* "Read to me": a talk, a story or a letter is read aloud by the device's own voice, and the word that is being spoken lights up.
 *   off    nothing
 *   tap    a small button in every talk and on every page of a tale (this is how it comes)
 *   all    everything that is said is read by itself, the tales wait until it is through, and in the menus whatever you point at
 *          for a moment, or hold a finger on, is read too
 * The voices live in assets/read-aloud.mjs; kept in the save under a11y, which stays on this device. */
import {createReader,pieces,plain} from '../read-aloud.mjs?v=1';
import {RESIDENT_CAST} from '../resident-cast.js?v=fair-1';
export const id='read-aloud';
/* where something is said: film = over a picture that plays, page = a card or a sheet, talk = somebody speaks with you, passing = in passing, only read by itself */
export const PLACES=[
 {id:'vtPage',kind:'page',in:'figure',z:64},{id:'ftPage',kind:'page',in:'figure'},
 {id:'dlg',kind:'talk'},
 {id:'vtLine',kind:'film',said:'b',who:'small'},{id:'ftLine',kind:'film',said:'b',who:'small'},
 ...['scCard','fmCard','ydCard','hrCard','rrCard','hmCard','rdCard','ptCard'].map(id=>({id,kind:'page'})),
 ...['tsLine','mlLine','gbLine','nyLine'].map(id=>({id,kind:'passing'})),{id:'vtNote',kind:'passing',said:'span',who:'small'},{id:'rdSay',kind:'passing'}];
const CSS=`
.raBtn{position:absolute;right:12px;top:10px;z-index:3;display:inline-flex;align-items:center;gap:7px;min-height:44px;min-width:44px;padding:0 13px 0 10px;border-radius:999px;border:1px solid #cdb98e;background:#fffdf6;color:#3d5a45;font:800 14px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.raBtn svg{width:20px;height:20px;flex:none}.raBtn .w{opacity:.35;transition:opacity .2s}.raBtn.on{background:#3d5a45;border-color:#3d5a45;color:#fffbe9}.raBtn.on .w{animation:raWave 1s ease-in-out infinite alternate}.raBtn.on .w+.w{animation-delay:.3s}@keyframes raWave{to{opacity:1}}.raBtn:focus-visible{outline:3px solid #d8922c;outline-offset:2px}
#dlg>.raBtn.raBtn{margin:0;top:9px;min-height:44px}body.dialogue-open #dlg.ra-has>b:first-child{display:block;box-sizing:border-box;padding-top:5px;min-height:36px;margin-bottom:5px;max-width:calc(100% - 140px)}body.dialogue-open #dlg.ra-has>p:first-child{padding-right:130px}:is(#scCard,#fmCard,#ydCard,#hrCard,#rrCard,#hmCard,#rdCard,#ptCard).ra-has :is(h2,h3):first-of-type{padding-right:52px}
:is(#scCard,#fmCard,#ydCard,#hrCard,#rrCard,#hmCard,#rdCard,#ptCard)>.raBtn{padding:0;width:44px;justify-content:center}:is(#scCard,#fmCard,#ydCard,#hrCard,#rrCard,#hmCard,#rdCard,#ptCard)>.raBtn span{display:none}
:is(#vtPage,#ftPage) figure{position:relative}:is(#vtPage,#ftPage) .raBtn.raBtn{right:22px;top:22px;min-height:44px;min-width:44px;padding:0 15px 0 12px;border:1px solid rgba(244,232,196,.5);border-radius:999px;background:rgba(36,44,34,.78);color:#fff9ea;font:800 14px/1 Nunito,system-ui,sans-serif;margin:0}:is(#vtPage,#ftPage) .raBtn.raBtn.on{background:#fff3cf;color:#3b2c1a}body.ft-fly #raFilm{top:calc(84px + env(safe-area-inset-top))}#inboxPanel .qmain{position:relative}#inboxPanel .qmain{padding-right:50px}:root:root #inboxPanel .raBtn.raBtn{position:absolute!important;right:0!important;top:-4px!important;width:40px!important;min-width:40px!important;min-height:36px!important;padding:0!important;justify-content:center}#inboxPanel .raBtn span{display:none}
#raFilm{position:fixed;right:calc(16px + env(safe-area-inset-right));top:calc(16px + env(safe-area-inset-top));z-index:64;display:none;background:rgba(36,44,34,.72);border-color:rgba(244,232,196,.4);color:#fff9ea}#raFilm.show{display:inline-flex}#raFilm.on{background:#fff3cf;color:#3b2c1a}
@media(max-width:600px){.raBtn{padding:0;width:44px;justify-content:center}.raBtn span{display:none}body.dialogue-open #dlg.ra-has>b:first-child{max-width:calc(100% - 52px)}body.dialogue-open #dlg.ra-has>p:first-child{padding-right:50px}}
::highlight(ra-line){background-color:rgba(255,206,92,.24)}::highlight(ra-word){background-color:#ffd563;color:#2b2013}
@media(prefers-reduced-motion:reduce){.raBtn.on .w{animation:none;opacity:1}}`;
const SPEAKER='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path class="w" d="M15.300 9.200a4 4 0 0 1 0 5.600"/><path class="w" d="M17.900 6.600a7.600 7.600 0 0 1 0 10.800"/></svg><span></span>';
const MENUS='.se-fr,.fpanel,.panel,#seHs,#seEv,#seJy,#seOv,#seChar,#seMenu,#dlg,#fmPage,#kpPage,#ktPage,#gbPage,#hsPage,#bnPage,#gsPage,#ptPage,[role="dialog"]',POINTED='button,[role="button"],[role="tab"],summary,label,h1,h2,h3,h4,p,li,td,.lbl,.sub,.qmain,small';
export function install(G){
 const d=document,$=i=>d.getElementById(i),reader=createReader(),style=d.createElement('style');style.textContent=CSS;d.head.append(style);
 let mode='tap',slow=false,timer=0,at=null,asked='',told=0,rest=0;
 /* ---- lighting up what is spoken, without touching the text itself ---- */
 const ink=(()=>{try{if(!CSS_HAS())return null;const line=new Highlight(),word=new Highlight();word.priority=1;globalThis.CSS.highlights.set('ra-line',line);globalThis.CSS.highlights.set('ra-word',word);return {line,word};}catch(e){return null;}})();
 function CSS_HAS(){return !!globalThis.CSS?.highlights&&typeof globalThis.Highlight==='function';}
 function light(p,a,b,whole){if(!ink)return;if(!p){ink.line.clear();ink.word.clear();return;}const to=whole?ink.line:ink.word;to.clear();if(whole)ink.word.clear();
  for(const q of p.parts){const x=Math.max(a,q.from),y=Math.min(b,q.from+q.len);if(y<=x||!q.node.isConnected)continue;try{const r=new Range();r.setStart(q.node,x-q.from);r.setEnd(q.node,y-q.from);to.add(r);}catch(e){}}
  if(whole)p.parts[0]?.node.parentElement?.closest('button')?.scrollIntoView?.({block:'nearest'});}
 /* ---- who says it ---- */
 const folk=()=>G.world?.npcList||[],named=t=>{t=String(t||'').trim();if(!t)return null;const q=folk().find(q=>q.def?.name===t||q.def?.name?.replace(/^(Grandpa|Farmer|Sheriff|Auntie) /,'')===t);return q?person(q.def):{id:t,name:t,body:'f'};};
 const person=def=>def&&{id:def.id,name:def.name,body:RESIDENT_CAST[def.id]?.body||'f',child:!!def.child};
 const me=()=>{let b='f';try{b=G.save.fresh()?.rider?.body||'f';}catch(e){}return {id:'rider',body:b,child:true};};
 const shown=e=>!!e&&!e.hidden&&(e.id==='dlg'?e.style.display!=='none'&&e.getClientRects().length>0:e.classList.contains('on')&&e.getClientRects().length>0);
 const open=()=>PLACES.find(p=>shown($(p.id))&&!(p.kind!=='film'&&p.kind!=='page'&&d.body.classList.contains('vt-film')))||null;
 const text=p=>{const e=$(p.id);return p.said?e.querySelector(p.said)?.textContent||'':pieces(e,{buttons:true}).map(x=>x.text).join('|');};   // without the button that reads, which changes its own words
 function script(p){const e=$(p.id);if(p.said){const t=e.querySelector(p.said);return t?pieces(t):[];}
  /* in a talk the name of who speaks is not part of what is said; the answers are */
  let list=pieces(e,{buttons:p.kind==='talk'});if(p.kind==='talk'&&e.firstElementChild?.tagName==='B'){const name=e.firstElementChild;list=list.filter(x=>!x.parts.every(q=>name.contains(q.node)));}return list;}
 const speaker=p=>p.id==='dlg'?person(G.dialogue?.speaker?.def):p.who?named($(p.id).querySelector(p.who)?.hidden?'':$(p.id).querySelector(p.who)?.textContent):null;
 const loud=()=>{const v=G.audio?.vol?.()??1;return Math.max(.35,Math.min(1,v||1));};
 const mark=()=>{const on=reader.reading;for(const b of d.querySelectorAll('.raBtn')){if(b.classList.contains('on')!==on)b.classList.toggle('on',on);const t=on?'Stop':'Read to me';if(b.lastElementChild.textContent!==t){b.lastElementChild.textContent=t;b.setAttribute('aria-label',on?'Stop reading':'Read to me');}}};
 function after(how){mark();rest=performance.now()+350;if(how==='no voice')G.toast?.(reader.can()?'This device has no English voice of its own yet. You can add one in its settings, under speech.':'This browser cannot read aloud. Another browser can.',true);else if(how==='silent')G.toast?.('The voice of this device does not answer right now.',true);}
 function begin(list,who,p){if(!list.length)return;at=p;asked=p?text(p):'';const run=reader.read(list,{person:who,me:me(),slow,volume:loud(),onWord:light,onEnd:after});mark();return run;}
 const stop=()=>{reader.stop();mark();};
 function press(letter){if(reader.reading){const same=!letter||at===letter;stop();if(same)return;}
  if(letter){begin(pieces(letter,{skip:'.meta,.raBtn,svg,[hidden]'}),named(/from (.+?) ·/.exec(letter.querySelector('.meta')?.textContent||'')?.[1]),null);at=letter;return;}
  const p=open();if(!p)return;begin(script(p),speaker(p),p);if(mode==='tap'&&++told===3)G.toast?.('It can read everything by itself: Settings, Accessibility, Read to me.');}
 /* ---- the button: a talk is written anew with every answer, so it is looked for again and again ---- */
 function button(letter){const b=d.createElement('button');b.type='button';b.className='raBtn';b.innerHTML=SPEAKER;b.lastElementChild.textContent='Read to me';b.setAttribute('aria-label','Read to me');
  for(const k of ['pointerdown','pointerup','touchstart'])b.addEventListener(k,e=>e.stopPropagation(),{passive:true});b.addEventListener('keydown',e=>{if(['Enter','Space','KeyE'].includes(e.code))e.stopPropagation();});b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();press(letter);});return b;}
 const film=button();film.id='raFilm';d.body.append(film);
 function look(){const p=open(),over=p&&(p.kind==='film');film.classList.toggle('show',!!over);
  if(p&&(p.kind==='page'||p.kind==='talk')){const host=p.in?$(p.id).querySelector(p.in):$(p.id);if(host&&![...host.children].some(c=>c.classList.contains('raBtn'))){host.append(button());$(p.id).classList.add('ra-has');mark();}}
  for(const l of d.querySelectorAll('#inboxPanel .inboxRow .qmain')){if(!l.querySelector('.raBtn')&&l.getClientRects().length){l.append(button(l));mark();}}
  if(at&&reader.reading&&at!=='pointed'){const gone=at.nodeType?!at.isConnected||!at.getClientRects().length:p!==at||text(at)!==asked;if(gone)stop();}
  if(mode==='all'&&p&&!G.audio?.muted?.()){const t=text(p),key=p.id+'|'+t;if(t.trim()&&key!==last){last=key;const l=script(p);if(l.length)begin(l,speaker(p),p);}}
  if(!p)last='';}
 let last='';
 const tick=()=>{if(d.hidden)return;try{look();}catch(e){if(!tick.told){tick.told=1;console.warn('read to me',e);}}};
 function set(m,s){mode=['off','tap','all'].includes(m)?m:'tap';slow=!!s;clearInterval(timer);timer=0;if(mode==='off'){stop();film.classList.remove('show');for(const b of d.querySelectorAll('.raBtn'))if(b!==film)b.remove();}else timer=setInterval(tick,130);}
 /* ---- pointing at something in a menu ---- */
 let wait=0,mine=null,swallow=0,from=null;
 const target=e=>{const t=e.target?.closest?.(POINTED);return t&&!t.closest('.raBtn')&&t.closest(MENUS)?t.closest('button,[role="button"]')||t:null;};
 const words=t=>{const l=pieces(t,{buttons:true});if(!l.length){const a=(t.getAttribute('aria-label')||t.title||'').trim();return a?[{text:plain(a),parts:[]}]:[];}let n=0;return l.filter(p=>(n+=p.text.length)<900).map(p=>({...p,button:false}));};
 const aim=(t,ms,hold)=>{clearTimeout(wait);mine=t;wait=setTimeout(()=>{if(mine!==t||!t.isConnected)return;const l=words(t);if(!l.length)return;if(hold)swallow=performance.now();begin(l,null,null);at='pointed';},ms);};
 const drop=()=>{clearTimeout(wait);mine=null;};
 d.addEventListener('pointerover',e=>{if(mode!=='all'||e.pointerType==='touch')return;const t=target(e);if(t===mine)return;if(t)aim(t,600);else drop();},{capture:true,passive:true});
 d.addEventListener('pointerdown',e=>{if(mode==='all'&&!unlocked)unlock();if(mode!=='all'||e.pointerType!=='touch'){if(at==='pointed')stop();drop();return;}const t=target(e);from=[e.clientX,e.clientY];if(t)aim(t,480,true);},{capture:true,passive:true});
 d.addEventListener('pointermove',e=>{if(from&&mine&&e.pointerType==='touch'&&Math.hypot(e.clientX-from[0],e.clientY-from[1])>12)drop();},{capture:true,passive:true});
 for(const k of ['pointerup','pointercancel'])d.addEventListener(k,e=>{if(e.pointerType==='touch'){drop();from=null;}},{capture:true,passive:true});
 d.addEventListener('click',e=>{if(swallow&&performance.now()-swallow<6000&&e.target?.closest?.(MENUS)){swallow=0;e.preventDefault();e.stopImmediatePropagation();}swallow=0;},true);
 d.addEventListener('focusin',e=>{if(mode==='all'&&e.target.matches?.(':focus-visible')){const t=target(e);if(t)aim(t,500);}});
 /* an iPhone lets a page speak only after it has spoken once at the touch of a finger */
 let unlocked=false;function unlock(){unlocked=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);}catch(e){}}
 d.addEventListener('visibilitychange',()=>{if(d.hidden)stop();});addEventListener('pagehide',stop);
 G.on?.('a11y',a=>set(a?.read,a?.readSlow));set(mode,slow);
 G.readAloud={set,stop,press,reader,get mode(){return mode;},get slow(){return slow;},
  /** the tales ask before they go on: is a line still being read by itself? */
  holds:()=>mode==='all'&&(reader.reading&&at&&at.id&&PLACES.includes(at)||performance.now()<rest),
  try(){const box=d.querySelector('[data-read-try]');begin(box?pieces(box):[{text:'Hello! I will read to you.',parts:[]}],null,null);at='pointed';}};
}
