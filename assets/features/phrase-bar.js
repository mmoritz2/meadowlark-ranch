/* Feature package 'phrase-bar' — saying something without typing.

   The chat bar is a small sheet of ready phrases in tidy groups, with the signs and the horse's own tricks
   beside them. One tap says it and puts the sheet away, so a rider is back in the saddle at once. On a
   keyboard: Enter opens it, the numbers say a phrase, the arrows change the group, Escape closes it.
   The last tab is for looking after yourself: every rider here, with Block and Report.

   What travels is a number (assets/phrases.mjs); who hears it is the room (social-play.js).
     G.phraseBar = {open(tab), close(), toggle(), choose(title,[[value,label],…],done), get isOpen}
   Nothing here runs when the online part is switched off, and nothing runs at import time. */
import {PHRASE_GROUPS,SIGNS} from '../phrases.mjs?v=safe-chat-2';
export const id='phrase-bar';

const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const ICONS={
 wave:svg('<path d="M7.5 12.5 5.6 9.4a1.4 1.4 0 0 1 2.4-1.5l2 3.2M10 11 7.2 6.4a1.4 1.4 0 0 1 2.4-1.5l3 4.9M12.4 9.6 10.3 6a1.4 1.4 0 0 1 2.4-1.5l3.5 5.8.4-2.6a1.5 1.5 0 0 1 3 .4l-.6 5.6a6.2 6.2 0 0 1-11.5 2.6l-1-1.7"/><path d="M3 14.5c.3 1.8 1.2 3.4 2.6 4.6M16.5 3.2c1 .2 1.9.7 2.6 1.5"/>'),
 horse:svg('<path d="M5 20c0-5 2.2-7.6 3.2-10.3L6 5.2c2 .1 3.6.8 4.7 2 4.6.5 7 3.4 8.3 7.3l-1.6 2.2c-2-.4-3.6-1.3-4.8-2.8-.3 2.4.5 4.2 2 6.1"/><path d="M12.6 10.6h.01M10.7 7.2 11.6 4"/>'),
 rosette:svg('<circle cx="12" cy="9" r="5.4"/><path d="m12 6.6.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2zM8.8 13.6 7 20.5l3-1.4 2 2 2-2 3 1.4-1.8-6.9"/>'),
 hand:svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.9-1.1 1.8M12 16.4h.01"/>'),
 heart:svg('<path d="M12 19.5S4.2 15 4.2 9.3A4 4 0 0 1 12 7.7a4 4 0 0 1 7.8 1.6c0 5.7-7.8 10.2-7.8 10.2z"/>'),
 moon:svg('<path d="M19 14.6A7.8 7.8 0 0 1 9.4 5a7.8 7.8 0 1 0 9.6 9.6z"/><path d="M16 4.5v3M14.5 6h3"/>'),
 star:svg('<path d="m12 3.8 1.9 5 5.3.3-4.1 3.4 1.4 5.2L12 14.8l-4.5 2.9 1.4-5.2-4.1-3.4 5.3-.3z"/>'),
 shield:svg('<path d="M12 3.5 5 6v5.4c0 4.4 2.9 7.4 7 9.1 4.1-1.7 7-4.7 7-9.1V6z"/><path d="m9.2 11.9 2 2 3.6-3.9"/>'),
 laugh:svg('<circle cx="12" cy="12" r="8.5"/><path d="M7.8 13.2h8.4a4.2 4.2 0 0 1-8.4 0zM8.4 9.8c.4-.7 1.4-.7 1.8 0M13.8 9.8c.4-.7 1.4-.7 1.8 0"/>'),
 cheer:svg('<path d="m4.5 19.5 4-10.2 6.2 6.2zM13 8.6c.2-1.8 1.3-2.9 3-3.1M15.4 11.4c1.7-.8 3.3-.5 4.6.7M11 5.6l-.4-1.8M18.7 8l1.7-.7M17 15.6l1.5 1.1"/>'),
 talk:svg('<path d="M12 4.2c4.7 0 8.3 3 8.3 7s-3.6 7-8.3 7c-.9 0-1.8-.1-2.6-.3L5 20.3l.9-3.9c-1.4-1.3-2.2-3.1-2.2-5.2 0-4 3.6-7 8.3-7z"/><path d="M8.6 12.6a3.9 3.9 0 0 0 6.8 0"/>'),
 close:svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
};
const TRICKS='tricks',RIDERS='riders';

export function install(G){
 const {$}=G,N=G.net,bar=$('chatBar');
 if(!N.SOCIAL||!bar)return;
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const plainLabel=v=>String(v).replace(/^[^\p{L}\p{N}]+/u,'');
 const css=document.createElement('link');css.rel='stylesheet';css.href='assets/phrase-bar.css?v=safe-chat-3';document.head.appendChild(css);
 bar.classList.add('phb');bar.setAttribute('role','dialog');bar.setAttribute('aria-label','Say something');
 const TABS=[...PHRASE_GROUPS.map(g=>({id:g.id,label:g.label,icon:g.icon})),{id:TRICKS,label:'Signs',icon:'star'},{id:RIDERS,label:'Riders',icon:'shield'}];
 let tab='hello',asking=null,before=null,told='';
 const isOpen=()=>bar.style.display==='flex';

 /* What the current tab offers: each row is [label, icon, what it does]. */
 function rows(){
  if(asking)return asking.choices.map(([v,l])=>({label:l,go:()=>{const done=asking.done;close();done(v);}}));
  const g=PHRASE_GROUPS.find(x=>x.id===tab);
  if(g)return g.phrases.map(([n,t])=>({label:t,go:()=>speak(n)}));
  if(tab===TRICKS)return [...SIGNS.map(([n,,l,i])=>({label:l,icon:i,go:()=>speak(n)})),
   ...Object.entries(G.tables.EMOTES).map(([k,e])=>({label:plainLabel(e.label),icon:'horse',go:()=>{close();G.horse.horseEmote(k);}}))];
  return [];
 }
 /* a sentence may bring its gesture: whoever says hello, waves */
 const SHOWS={1:'wave',2:'wave',3:'wave',4:'wave',7:'wave',10:'come',11:'come',14:'point',20:'clap',21:'clap',24:'thumbs',25:'clap',26:'yes',30:'what',32:'what',35:'thumbs',36:'dismiss',40:'yes',41:'dance',42:'hug',43:'facepalm',46:'thumbs',50:'wave',51:'wave',52:'salute',53:'heart',56:'wave',90:'wave',91:'heart',92:'laugh',93:'cheer'};
 function speak(n){if(G.social.say(n)!==false){close();if(SHOWS[n])G.horse.riderEmote?.(SHOWS[n],{quiet:true});}}
 function riderRows(){
  const s=G.save.fresh()||{},here=[...new Set(Object.values(N.remotes).map(r=>r.name))].sort((a,b)=>a.localeCompare(b)),blocked=Object.keys(s.blocked||{});
  return (told?'<p class="phb-note phb-told" role="status">'+esc(told)+'</p>':'<p class="phb-note">Is somebody not kind? Block hides this rider. Report blocks too, but no grown-up reads it: please tell a grown-up you trust.</p>')
   +'<ul class="phb-riders">'+(here.length?here.map(n=>'<li><b>'+esc(n)+'</b><button type="button" data-care="block" data-name="'+esc(n)+'">Block</button><button type="button" data-care="report" data-name="'+esc(n)+'">Report</button></li>').join(''):'<li><span>No other riders here right now.</span></li>')
   +blocked.map(n=>'<li class="off"><b>'+esc(n)+'</b><span>Blocked</span><button type="button" data-care="unblock" data-name="'+esc(n)+'">Unblock</button></li>').join('')+'</ul>';
 }
 function draw(){
  const list=rows(),rooms=G.social.CHAT_ROOMS,room=G.social.room;
  bar.innerHTML='<div class="phb-top">'+(asking?'<h2>'+esc(asking.title)+'</h2>'
    :'<div class="phb-tabs" role="tablist">'+TABS.map(t=>'<button type="button" role="tab" data-tab="'+t.id+'" aria-selected="'+(t.id===tab)+'" class="'+(t.id===tab?'on':'')+'">'+ICONS[t.icon]+'<span>'+t.label+'</span></button>').join('')+'</div>')
   +'<button type="button" class="phb-x" aria-label="Close">'+ICONS.close+'</button></div>'
   +(tab===RIDERS&&!asking?riderRows():'<div class="phb-list'+(tab===TRICKS&&!asking?' small':'')+'">'+list.map((r,i)=>'<button type="button" data-row="'+i+'">'+(r.icon?ICONS[r.icon]:i<9?'<kbd>'+(i+1)+'</kbd>':'')+'<span>'+esc(r.label)+'</span></button>').join('')+'</div>')
   +(asking||tab===RIDERS?'':'<div class="phb-rooms"><span>Who hears it?</span>'+G.social.ROOM_ORDER.map(k=>'<button type="button" data-room="'+k+'" class="'+(k===room?'on':'')+'" aria-pressed="'+(k===room)+'" title="'+esc(rooms[k].note)+'">'+esc(rooms[k].name)+'</button>').join('')+'</div>');
 }
 function show(t){tab=t;told='';draw();const b=bar.querySelector('[data-tab="'+t+'"]');if(b)b.focus({preventScroll:true});}
 function open(t){
  asking=null;told='';if(TABS.some(x=>x.id===t))tab=t;else if(tab===RIDERS)tab='hello';
  if(!isOpen())before=document.activeElement;
  draw();bar.style.display='flex';lookAround();
  const first=bar.querySelector('[data-row],[data-tab].on');if(first)first.focus({preventScroll:true});
 }
 function close(){asking=null;if(!isOpen())return;bar.style.display='none';lookAround();try{(before&&before.isConnected&&before!==document.body?before:document.activeElement).blur?.();}catch(e){}before=null;}
 function choose(title,choices,done){if(!choices.length)return;open();asking={title,choices,done};draw();bar.querySelector('[data-row]')?.focus({preventScroll:true});}
 const toggle=()=>isOpen()?close():open();

 bar.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  if(b.classList.contains('phb-x'))return close();
  if(b.dataset.tab)return show(b.dataset.tab);
  if(b.dataset.room){G.social.setRoom(b.dataset.room);return draw();}
  if(b.dataset.row!==undefined)return rows()[+b.dataset.row]?.go();
  const name=b.dataset.name;
  if(b.dataset.care==='report'){G.social.reportRider(name);told=name+' is blocked for you now. No grown-up reads this report, so please tell a grown-up you trust.';}else told='';
  if(b.dataset.care&&b.dataset.care!=='report')G.social.setBlocked(name,b.dataset.care==='block');
  if(b.dataset.care)draw();
 });
 /* Keys belong to the sheet while it is open: the horse must not hear them. */
 addEventListener('keydown',e=>{
  if(!isOpen()||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key,list=[...bar.querySelectorAll('[data-row],[data-care]')],at=list.indexOf(document.activeElement);
  if(k==='Tab'||k==='Shift')return;
  e.stopImmediatePropagation();
  if(k==='Escape'){e.preventDefault();close();}
  else if(/^[1-9]$/.test(k)){e.preventDefault();rows()[+k-1]?.go();}
  else if((k==='ArrowRight'||k==='ArrowLeft')&&!asking){e.preventDefault();const i=TABS.findIndex(t=>t.id===tab);show(TABS[(i+(k==='ArrowRight'?1:TABS.length-1))%TABS.length].id);}
  else if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();if(list.length)list[(at+(k==='ArrowDown'?1:list.length-1)+(at<0&&k==='ArrowUp'?1:0))%list.length].focus();}
  else if((k==='Enter'||k===' ')&&!bar.contains(document.activeElement))e.preventDefault();
 },true);
 /* On a phone or tablet: one button over the ranch opens the phrases in one tap. It is there only while somebody else
    is riding here to read them. */
 const talk=document.createElement('button');talk.type='button';talk.id='talkBtn';talk.hidden=true;talk.setAttribute('aria-label','Say something');talk.title='Say something';talk.innerHTML=ICONS.talk;
 talk.onclick=e=>{e.stopPropagation();toggle();};document.body.appendChild(talk);
 function lookAround(){const none=isOpen()||!N.net.client?.connected||!Object.keys(N.remotes).length;if(talk.hidden!==none)talk.hidden=none;}
 setInterval(lookAround,700);
 const chatBtn=$('chatBtn');if(chatBtn)chatBtn.onclick=toggle;
 G.on('chatRoom',()=>{if(isOpen()&&!asking)draw();});
 G.phraseBar={open,close,toggle,choose,ICONS,get isOpen(){return isOpen();}};
}
