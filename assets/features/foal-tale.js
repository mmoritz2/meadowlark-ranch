/* The Foal Who Learns to Fly: the small part that is always there. It keeps the tale in the save, opens it, and fetches
 * the rest only when the player comes near a place of the tale or asks for it. */
import {sanitizeTale,taleOpen,taleBegin,chapterOf,progress,lastPart,notchesAt,DONE,TALE} from '../foal-tale-rules.mjs?v=foal-tale-1';
import {PLACES,STARTS,inValley} from '../foal-tale-places.mjs?v=foal-tale-1';
import {WORDS,CARD} from '../foal-tale-words.mjs?v=foal-tale-1';
export const id='foal-tale';
export const BUILT=12;
export function install(G){
 if(!G.THREE||!G.horse?.player||!G.world||!G.save)return;
 const player=G.horse.player,P=player.pos;
 G.save.ensure(s=>{if(!s.foalTale||typeof s.foalTale!=='object')s.foalTale=sanitizeTale(null);});
 let tale=sanitizeTale(G.save.fresh()?.foalTale),open=false,director=null,loading=null,slow=1.5,told=false,failed=0,passed=false,proud=false,dark=true,mark=null,mini=null;
 const read=()=>{const s=G.save.fresh();if(s)tale=sanitizeTale(s.foalTale);return s;};
 /* Written and read back. The game swallows a full or closed storage without a word, so we look. */
 function change(f){
  const before=JSON.stringify(tale);let want=null;G.save.sync(s=>{const t=sanitizeTale(f(sanitizeTale(s.foalTale)));s.foalTale=t;want=JSON.stringify(t);});
  const s=G.save.fresh(),got=s&&JSON.stringify(sanitizeTale(s.foalTale));if(got===want){tale=JSON.parse(want);return true;}tale=JSON.parse(before);return false;
 }
 const store={get tale(){return tale;},get open(){return open;},change,read,last:lastPart(BUILT)};
 function look(){
  if(open)return true;const s=read(),Q=G.quest;let idx=null;try{idx=Q?.storyIdx?.();}catch(e){}open=taleOpen(s,Q?.STORY||[],idx);
  if(open&&tale.ch===0)change(t=>taleBegin(t,Date.now()));return open;
 }
 const load=()=>loading||(loading=import('../foal-tale-director.mjs?v=sky-flights-1').then(m=>{director=m.createDirector(G,{store,art:picture});director.warm();return director;}).catch(e=>{console.warn('foal tale',e);loading=null;failed++;return null;}));
 const start=()=>{const c=chapterOf(tale.ch);return c?PLACES[STARTS[c.id][0]]:null;};
 /* Which place matters now: the next chapter's, or wherever she lives. */
 const near=()=>{const p=director?.life.spot()||start()||PLACES.post,q=start();return !!p&&(Math.hypot(P.x-p.x,P.z-p.z)<120||!!q&&Math.hypot(P.x-q.x,P.z-q.z)<120||tale.ch>1&&tale.ch<DONE&&inValley(P.x,P.z));};
 const free=()=>{try{const c=document.body.classList;return !(c.contains('se-screen-open')||c.contains('se-ov-open')||G.dialogue?.active||G.course?.get?.()||document.getElementById('load'));}catch(e){return true;}};
 // Grown up and ridden, she wears her scarf as she always did.
 let worn=null,sewing=false;
 G.on('tick',dt=>{if(!sewing&&G.horse.ridden?.()?.taleFoal){sewing=true;import('../foal-tale-wear.mjs?v=akhal-live-1').then(m=>{worn=m.createTaleWear(G);}).catch(e=>console.warn('foal tale',e));}worn?.update(dt||0);});
 G.on('tick',dt=>{
  slow-=dt||0;if(slow>0)return;slow=1;if(!look()){return;}
  if(!mark&&!director){mark={x:0,z:0,glyph:'🪶',label:CARD.little,hidden:()=>dark};mini={x:0,z:0,col:'#fff1c9',r:4,hidden:()=>dark};G.world.mapMarkers?.push(mark);G.world.miniMarkers?.push(mini);}
  if(mark){const p=!director&&tale.ch<DONE?start():null;dark=!p;if(p){mark.x=mini.x=p.x;mark.z=mini.z=p.z;}}
  // From then on Wren tells anybody who will listen.
  if(tale.ch>=DONE&&tale.horseId!=null&&!proud){const w=G.quest?.NPC_DEFS?.find?.(d=>d.id==='wren');if(w){proud=true;w.idle=WORDS.after[1];}}
  if(!told&&tale.ch===1&&tale.step==='rook'&&free()){told=true;hint();}
  const day=G.time?.dayT?.();if(day>.15&&day<.18){if(!passed&&tale.ch>1&&Math.hypot(P.x,P.z)<190&&free()){passed=true;load().then(d=>d?.dawn());}}else passed=false;
  if(!director&&!loading&&failed<4&&(tale.ch<DONE||tale.notches)&&near())load();
 });
 /* The one line that opens it, with the wind in the grass. No scene, nothing to press. */
 function hint(){load().then(d=>{if(d&&d.idle()){d.sound.gust(3.2,.07);d.ui.say(WORDS.open[1],'',6);}});}
 async function go(){look();if(!open)return false;const d=await load();return d?d.takeThere():false;}
 async function find(){look();if(!open)return false;const d=await load();return d?d.life.find()||d.ui.say(WORDS.rain.where[1],'',5)>0:false;}
 async function book(){const d=await load();d?.book();return !!d;}
 function scarf(c){const ok=change(t=>({...t,scarf:c}));if(ok&&tale.horseId!=null)G.save.sync(s=>{const h=(s.horses||[]).find(h=>h.id===tale.horseId);if(h)h.scarf=c;});director?.foal?.setScarf(c);return ok;}
 /** For the Journey card, the stable and the map: what to show, in numbers and words. */
 function state(){
  const c=chapterOf(tale.ch),done=tale.ch>=DONE,on=c&&(tale.ch>1||tale.step!=='rook')&&tale.step===c.steps[0]?STARTS[c.id][1]:'';look();
  return {open,ch:tale.ch,step:tale.step,done,pct:done?100:open?Math.round(progress(tale)*100):0,title:c?.title||'',minutes:c?.minutes||0,line:tale.book.length?TALE[tale.book.at(-1)-1].line:'',book:[...tale.book],scarf:tale.scarf,name:tale.name,horseId:tale.horseId,next:on&&CARD.next+': '+on[0].toLowerCase()+on.slice(1)+'.',where:director?.life.text()||(tale.ch>=4&&tale.ch<9?CARD.stall:tale.ch===0||done?'':c?STARTS[c.id][1]+'.':''),notches:notchesAt(tale.ch,tale.step),with:!!director?.life.with,running:!!director?.run};
 }
 const picture=ch=>new URL('../foal-tale/'+ch+'.jpg?v=foal-tale-2',import.meta.url).href;
 /** The card beside the main story, and what opens when it is touched. */
 function card(){const o=state(),c=chapterOf(o.ch);return {pct:o.open?o.pct:null,locked:o.open?null:CARD.closed,sub:o.done?CARD.done:o.ch>1||o.step!=='rook'?c?.title||'':CARD.waiting,status:o.next?(o.with?o.where+' ':'')+o.next:o.where||o.line,art:picture(o.book.at(-1)||0),isNew:o.open&&o.ch===1&&o.step==='rook',sig:'tale1'};}
 async function sheet(){const o=state();if(!o.open){G.toast?.(CARD.closed);return false;}const d=await load();if(!d)return false;const c=chapterOf(o.ch),lost=o.ch===9&&!['high','gone'].includes(o.step);
  d.ui.sheet({title:CARD.title,sub:c?c.title+', about '+c.minutes+' minutes':CARD.done,line:[o.where,o.next].filter(Boolean).join(' ')||o.line||CARD.waiting,art:picture(o.book.at(-1)||0),buttons:[c?[CARD.go,go,1]:[CARD.again,()=>d.again(),1],...(c&&(o.ch>1||o.step==='found'||o.step==='dawn')&&!lost?[[CARD.find,find]]:[]),...(o.scarf?[[CARD.scarf,()=>d.scarves()]]:[]),...(o.book.length?[[CARD.book,book]]:[])]});return true;}
 /** Her row in the stable, from chapter three until she is a horse like the others. */
 function row(){const o=state();if(!o.open||o.ch<3||o.horseId!=null)return '';const b=(k,l)=>'<button class="se-cream" data-tale="'+k+'">'+l+'</button>';return '<div class="shs-coat"><b>'+CARD.little+'.</b><span>'+(o.where||CARD.stall)+'</span><span class="sp"></span>'+(o.ch===9&&o.step!=='high'||o.ch>10?'':b('find',CARD.find))+(o.scarf?b('scarf',CARD.scarf):'')+b('go',CARD.go)+'</div>';}
 globalThis.document?.addEventListener?.('click',e=>{const k=e.target?.closest?.('[data-tale]')?.dataset.tale;if(!k)return;e.stopPropagation();G.hidePanels?.();if(k==='find')find();else if(k==='go')go();else if(k==='scarf')load().then(d=>d?.scarves());},true);
 G.foalTale={/** A scene is running, or its last page is open: whoever else has something to say waits. */get busy(){return !!(director&&(director.run||director.ui?.paged));},
  /** The tale is asking whether she wants to go on: a second invitation would lie on top of it. */get asking(){return !!director?.ui?.starting;},state,card,sheet,row,picture,go,find,book,scarf,open:load,actor:()=>director?.foal||null,pause:()=>director?.leave('later'),snapshot:()=>({tale:{...tale},open,...(director?director.snapshot():{loaded:false})}),
  whistle(){const d=director;if(!d||d.run||!d.foal?.shown||tale.ch<4||tale.ch>8&&tale.ch!==10)return false;if(Math.hypot(d.foal.pos.x-P.x,d.foal.pos.z-P.z)>90)return false;d.sound.call({who:'foal'});d.life.follow(true);return true;},
  /** Grown up, she still answers with her own three notes. */
  hers(h){if(!h||h.id!==tale.horseId||tale.horseId==null)return false;load().then(d=>d?.sound.call({who:'foal'}));return true;}};
 if(typeof location!=='undefined'&&/[?&]qa/.test(location.search))G.foalTale.qa={jump:(ch,step)=>{director?.leave('jump');change(()=>sanitizeTale({...sanitizeTale(null),opened:1,ch,step,scarf:ch>4?'blue':null,book:TALE.filter(c=>c.ch<ch).map(c=>c.ch)}));open=true;return load();},director:()=>director,store};
 G.on('state',o=>{const x=director?.snapshot();o.foalTale={ch:tale.ch,step:tale.step,with:!!x?.with,dist:x?.dist??null,where:x?.where??null,body:tale.body,running:x?.run?.id||null};});
}
