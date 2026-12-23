/* Playing with a friend, and names that are chosen instead of typed.

   A page of the club menu ("Join a Friend"): type the code a friend gave you, copy your own code or a link, and
   pick the name other riders read. There is no list of other people's clubs here, and no way to ask a
   stranger to be let in: the code is the only door.
   The fields for a club's name and motto live here too, because they work the same way: words from the game's own
   lists (name-words.mjs, phrases.mjs), so nothing that travels was ever typed. */
import {FIRST_WORDS,SECOND_WORDS,CLUB_WORDS} from './name-words.mjs?v=safe-chat-2';
import {publicName,buildClubName,buildRiderName,suggestName,suggestClubName} from './safe-names.mjs?v=safe-chat-2';
import {MOTTOS,mottoNumber,mottoText} from './phrases.mjs?v=safe-chat-2';

const roomCode=v=>String(v||'').trim().toLowerCase();
/* A friend may send the whole link; the code is the part after club=. */
export function codeFrom(text){
 const t=roomCode(text),link=/[?&]club=([a-z0-9%-]+)/.exec(t);
 return (link?decodeURIComponent(link[1]):t).replace(/[^a-z0-9-]/g,'').slice(0,24);
}
export function createClubJoinView(G,{esc,button,icon}){
 const N=G.net,S=G.save,C=G.clubs;
 if(typeof document!=='undefined'&&!document.getElementById('club-join-css')){const css=document.createElement('link');css.id='club-join-css';css.rel='stylesheet';css.href='assets/club-join.css?v=safe-chat-2';document.head.appendChild(css);}
 let offered='';                                                    // the name a new club starts with, the same until she changes it
 const select=(name,label,list,value,empty)=>'<label>'+label+'<select name="'+name+'">'+(empty?'<option value=""'+(list.includes(value)?'':' selected')+'>'+empty+'</option>':'')+list.map(w=>'<option'+(w===value?' selected':'')+'>'+w+'</option>').join('')+'</select></label>';
 function split(name){
  const w=name.split(' '),end=CLUB_WORDS.includes(w.at(-1))?w.pop():'Riders';
  return FIRST_WORDS.includes(w[0])?{a:w[0],b:w[1]||'',end}:{a:'',b:w[0]||'',end};
 }
 const shownClub=i=>i.name?publicName(i.name,'club'):(offered=offered||suggestClubName());
 function clubFields(i){
  const now=split(shownClub(i)),typed=i.name&&i.name!==shownClub(i),motto=mottoNumber(i.motto),ownMotto=i.motto&&!motto;
  return '<div class="cj-name"><span class="ch-label">Club name</span><strong data-cj-club>'+esc(shownClub(i))+'</strong><div class="cj-words">'+select('clubA','First word',FIRST_WORDS,now.a,now.a?'':'None')+select('clubB','Second word',SECOND_WORDS,now.b,'None')+select('clubEnd','Ending',CLUB_WORDS,now.end)+'</div>'
   +button('name-dice','Surprise me','','quiet')+(typed?'<small class="ch-muted">You call it '+esc(i.name)+'. Other riders read the name above.</small>':'')+'</div>'
   +'<label>Club motto<select name="motto">'+(ownMotto?'<option value="own" selected>'+esc(i.motto)+' (only you see this one)</option>':'')+'<option value="0">No motto</option>'+MOTTOS.map(([n,t])=>'<option value="'+n+'"'+(n===motto?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
 }
 /* What the form says. She keeps a name she typed long ago for herself, as long as she does not pick another. */
 const clubName=f=>buildClubName(...['clubA','clubB','clubEnd'].map(k=>String(f.get(k)||'')));
 function clubPatch(f,i){
  const name=clubName(f),m=f.get('motto');if(!name)return null;
  return {name:i.name&&name===publicName(i.name,'club')?i.name:name,motto:m==='own'?i.motto:mottoText(+m)};
 }
 const myCode=i=>i.code||(S.fresh()||{}).club||N.net.club||'';
 function page(s,i){
  const mine=N.myName(),seen=publicName(mine),[a,b]=(()=>{const w=seen.split(' ');return FIRST_WORDS.includes(w[0])?[w[0],w[1]||'']:['',w[0]];})(),code=myCode(i);
  return '<div class="ch-page-title"><h1>Join a Friend</h1></div><div class="cj-grid">'
   +'<section class="ch-card cj-card"><span class="cj-mark">'+icon('members')+'</span><h2>I have a code</h2><p class="ch-muted">Ask your friend for the club code and write it here.</p><form id="chJoinForm"><label>Club code<input name="code" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="mr-..." required></label><button type="submit" class="ch-btn gold">Join this club</button></form></section>'
   +'<section class="ch-card cj-card"><span class="cj-mark">'+icon('horseshoe')+'</span><h2>Invite a friend</h2>'+(code?'<p class="ch-muted">This is your code. Only riders who have it can come in, so give it to friends you know.</p><strong class="cj-code">'+esc(code)+'</strong><div class="ch-actions">'+button('copy-link','Copy invite link','','gold')+button('copy','Copy code')+'</div>':'<p class="ch-muted">Create a club first. Then you have a code to share.</p>'+button('tab','Create a Club','data-tab="manage"','gold'))+'</section>'
   +'<section class="ch-card cj-card"><span class="cj-mark">'+icon('star')+'</span><h2>Your riding name</h2><p class="ch-muted">Other riders read <strong data-cj-rider>'+esc(seen)+'</strong>'+(seen!==mine?'. On your own screen you are '+esc(mine):'')+'.</p><form id="chRiderForm"><div class="cj-words">'+select('riderA','First word',FIRST_WORDS,a,'None')+select('riderB','Second word',SECOND_WORDS,b,'None')+'</div><div class="ch-actions">'+button('name-dice','Surprise me','','quiet')+'<button type="submit" class="ch-btn gold">Use this name</button></div></form></section>'
   +'</div><p class="ch-footnote">You can also start a trail ride, throw a ranch party or see who is riding with you now.</p><div class="ch-actions">'+button('ranch-panel','Trail rides and parties')+'</div>';
 }
 function setWords(form,name,keys){
  const w=name.split(' ');if(keys.length===3){const p=split(name);w.splice(0,3,p.a,p.b,p.end);}
  keys.forEach((k,n)=>{const e=form.querySelector('[name="'+k+'"]');if(e)e.value=w[n]||'';});
 }
 function preview(form,always=true){
  if(!form||!always&&[...form.querySelectorAll('.cj-words select')].every(e=>e.options[e.selectedIndex]?.defaultSelected))return;
  const f=new FormData(form);
  const club=form.querySelector('[data-cj-club]');if(club)club.textContent=clubName(f)||'Pick other words';
  const rider=form.closest('section')?.querySelector('[data-cj-rider]');if(rider&&form.id==='chRiderForm')rider.textContent=buildRiderName(String(f.get('riderA')||''),String(f.get('riderB')||''))||'nothing yet: pick other words';
 }
 function dice(from){
  const form=from.closest('form');if(!form)return;
  if(form.id==='chRiderForm')setWords(form,suggestName(),['riderA','riderB']);else setWords(form,suggestClubName(),['clubA','clubB','clubEnd']);
  preview(form);
 }
 function useName(f){
  const name=buildRiderName(String(f.get('riderA')||''),String(f.get('riderB')||''));
  if(!name)return {ok:false,reason:'Those two words do not fit together. Try a shorter one.'};
  S.sync(s=>{s.playerName=name;});N.publishMyBoards?.();C.publishClubCard?.();G.toast('You ride as '+name+' now.');return {ok:true};
 }
 async function copyLink(i){
  const code=myCode(i);if(!code)return;const url=location.origin+location.pathname+'?club='+encodeURIComponent(code);
  try{await navigator.clipboard.writeText(url);G.toast('Invite link copied. Send it to a friend you know.');}catch(e){G.toast('Your club code: '+code);}
 }
 return {page,clubFields,clubPatch,preview,dice,useName,copyLink};
}
