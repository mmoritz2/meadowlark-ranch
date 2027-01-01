/* The game reads to you, with the voice the phone or the computer has of its own. Nothing is sent anywhere: voices that live on
 * somebody's server are never used (Chrome offers some), because what is read holds the names of a child's horses.
 * Nothing here touches the voices before somebody has asked for them: on a busy device that alone can take seconds. */
export const MODES=['off','tap','all'];
/* ---- what there is to read ------------------------------------------------------------------------------------------- */
const SKIP='script,style,svg,img,input,select,textarea,kbd,[aria-hidden="true"],[hidden],.raBtn,.x,.panelClose';
const BLOCK=new Set('P DIV LI UL OL H1 H2 H3 H4 B SMALL SECTION FIGURE FIGCAPTION ARTICLE HEADER BUTTON TR TD TH BR HR'.split(' '));
/* pictures inside the text say nothing; they become blanks of the same length, so that every letter keeps its place */
const PICTURES=/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}\u200D\uFE0E\uFE0F\u20E3]|[✕✖▸▹►◂←→↑↓↗↺✓✅•◆★☆♥♡]/gu;
export const plain=s=>s.replace(PICTURES,m=>' '.repeat(m.length)).replace(/[·|]/g,',').replace(/[“”]/g,'"').replace(/\s/g,' ');
/** Everything readable inside `host`: pieces {text, parts:[{node,from,at,len}], button}. A piece is a paragraph, a title or a button. */
export function pieces(host,{buttons=false,skip=SKIP}={}){
 const out=[];let now=null;const cut=()=>{if(now&&/[\p{L}\p{N}]/u.test(now.text))out.push(now);now=null;};
 const walk=(el,button)=>{for(const n of el.childNodes){
  if(n.nodeType===3){const t=plain(n.data);if(!t.trim()){if(now)now.text+=' '.repeat(t.length?1:0);continue;}now||={text:'',parts:[],button};now.parts.push({node:n,from:now.text.length,len:t.length});now.text+=t;continue;}
  if(n.nodeType!==1||n.matches(skip))continue;const b=n.tagName==='BUTTON';if(b&&!buttons)continue;
  const inline=!BLOCK.has(n.tagName)||(n.tagName==='B'||n.tagName==='SMALL')&&el.tagName==='P';
  if(!inline)cut();walk(n,b||button);if(!inline)cut();}};
 walk(host,host.tagName==='BUTTON');cut();return out;}
/** Sentences with their places in the text. A long one is cut at a comma: a voice has to breathe too. */
export function sentences(text,most=170){const out=[];
 const put=(a,b)=>{while(a<b&&text[a]===' ')a++;while(b>a&&text[b-1]===' ')b--;if(b>a&&/[\p{L}\p{N}]/u.test(text.slice(a,b)))out.push([a,b]);};
 let a=0;const ends=/[.!?…]+["')\]]*(?=\s|$)/g;let m;
 const long=(a,b)=>{while(b-a>most){let k=Math.max(text.lastIndexOf(', ',a+most),text.lastIndexOf('; ',a+most),text.lastIndexOf(': ',a+most))+1;if(k<=a+20)k=text.lastIndexOf(' ',a+most);if(k<=a)k=a+most;put(a,k);a=k;}put(a,b);};
 while((m=ends.exec(text))){const b=m.index+m[0].length;if(/(?:^|\s)(?:Mr|Mrs|Dr|St)\.$/.test(text.slice(a,b)))continue;long(a,b);a=b;}
 long(a,text.length);return out;}
/** The word that begins at or around a place. */
export function wordAt(text,at){let a=at,b=at;const w=c=>c!==undefined&&/[\p{L}\p{N}'’-]/u.test(c);while(a<text.length&&!w(text[a])&&a-at<3)a++;b=a;while(w(text[b]))b++;while(a>0&&w(text[a-1]))a--;return b>a?[a,b]:null;}
/* ---- who speaks -------------------------------------------------------------------------------------------------------- */
const TOYS=/albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|zarvox|junior|ralph|\bfred\b|kathy|princess|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak|novelty/i;
const WOMEN=/female|samantha|ava|allison|susan|zoe|nicky|joelle|noelle|karen|moira|tessa|serena|kate|stephanie|fiona|martha|catherine|veena|isha|matilda|victoria|vicki|zira|aria|jenny|hazel|libby|sonia|natasha|clara|michelle|ana\b|emma|siri.*voice [14]|voice 1|voice 4/i;
const MEN=/\bmale|alex\b|tom\b|evan|nathan|aaron|daniel|oliver|arthur|gordon|\blee\b|rishi|david|mark\b|guy\b|george|james|ryan|william|liam|bruce|voice 2|voice 3/i;
const better=v=>(/premium/i.test(v.name+v.voiceURI)?40:0)+(/enhanced|natural|neural/i.test(v.name+v.voiceURI)?30:0)+(/siri/i.test(v.name+v.voiceURI)?20:0)+(/^en[-_]US/i.test(v.lang)?6:/^en[-_]GB/i.test(v.lang)?4:/^en[-_](AU|IE|CA)/i.test(v.lang)?2:0)+(/samantha|ava|allison|daniel|aaron/i.test(v.name)?5:0)+(/compact/i.test(v.voiceURI)?-4:0)+(v.default?1:0);
export function sortVoices(all,lang='en'){const own=[...all].filter(v=>v.localService!==false&&new RegExp('^'+lang+'\\b|^'+lang+'[-_]','i').test(v.lang)&&!TOYS.test(v.name));
 const by=l=>[...l].sort((a,b)=>better(b)-better(a)||a.name.localeCompare(b.name)),women=by(own.filter(v=>WOMEN.test(v.name))),men=by(own.filter(v=>!WOMEN.test(v.name)&&MEN.test(v.name)));
 return {all:by(own),women,men};}
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
/** The same person always sounds the same. person: {id, name, body:'f'|'m'}, or null for the one who tells the tale. */
export function castVoice(person,voices){const best=voices.women[0]||voices.all[0]||null;if(!best)return null;if(!person)return {voice:best,pitch:1,rate:1};
 const man=person.body==='m',list=man?voices.men:voices.women,h=hash(person.id||person.name||'');
 // the two best of each are good company; the rest of the list is a lottery
 const others=list.filter(v=>v!==best||list.length===1).slice(0,3),voice=others.length?others[h%others.length]:best;
 let pitch=.94+(h>>>8)%15/100,rate=.97+(h>>>16)%7/100;if(man&&!list.length)pitch-=.22;if(/^(grandpa|grandma|old|auntie)\b/i.test(person.name||'')){pitch-=.08;rate-=.06;}if(person.child){pitch+=.22;rate+=.02;}
 return {voice,pitch:Math.round(pitch*100)/100,rate:Math.round(rate*100)/100};}
/* ---- reading ------------------------------------------------------------------------------------------------------------ */
/** reader.read(pieces, {person, me, slow, volume}); what it is at tells `onWord(piece,from,to)`, and `onEnd(how)` when it is through. */
export function createReader({synth=()=>globalThis.speechSynthesis,Words=()=>globalThis.SpeechSynthesisUtterance,later=(f,ms)=>setTimeout(f,ms),clear=t=>clearTimeout(t)}={}){
 let voices=null,turn=0,now=null;const live=[];
 const can=()=>{try{return !!synth()&&!!Words();}catch(e){return false;}};
 /** The list comes at once, or a moment after it was first asked for. */
 const find=()=>{if(voices?.all.length)return Promise.resolve(voices);const s=synth(),list=()=>sortVoices(s.getVoices()||[]);voices=list();if(voices.all.length)return Promise.resolve(voices);
  return new Promise(ok=>{let n=0;const look=()=>{voices=list();if(voices.all.length||++n>=12)ok(voices);else later(look,150);};later(look,150);});};
 const finish=how=>{const r=now;now=null;live.length=0;if(r){clear(r.wait);r.onWord?.(null);r.onEnd?.(how);}};
 const api={can,find,get reading(){return !!now;},get at(){return now?.at||null;},
  stop(how='stopped'){turn++;if(!now)return;try{synth().cancel();}catch(e){}finish(how);},
  async read(list,{person=null,me=null,slow=false,volume=1,onWord=null,onEnd=null}={}){api.stop('another');const mine=++turn,r=now={onWord,onEnd,at:null,wait:0};
   const v=can()?await find():null;if(mine!==turn)return 'another';if(!v?.all.length){finish('no voice');return 'no voice';}
   const teller=castVoice(person,v),asker=castVoice(me||{id:'me',body:'f',child:true},v),lines=[];for(const p of list)for(const [a,b] of sentences(p.text))lines.push([p,a,b]);
   for(const [p,a,b] of lines){if(mine!==turn)return 'another';const c=p.button?asker:teller;
    const how=await new Promise(ok=>{const u=new (Words())(p.text.slice(a,b));live[0]=u;let begun=false;const over=w=>{clear(r.wait);u.onend=u.onerror=u.onboundary=u.onstart=null;ok(w);};
     u.voice=c.voice;u.lang=c.voice.lang;u.pitch=c.pitch;u.rate=c.rate*(slow?.74:.96);u.volume=volume;
     u.onstart=()=>{begun=true;clear(r.wait);r.at=p;onWord?.(p,a,b,true);r.wait=later(()=>over('lost'),4000+(b-a)*260);};
     u.onboundary=e=>{if(mine!==turn||e.name==='sentence')return;const w=wordAt(p.text,a+(e.charIndex||0));if(w)onWord?.(p,Math.max(a,w[0]),Math.min(b,w[1]),false);};
     u.onend=()=>over('said');u.onerror=e=>over(e?.error==='interrupted'||e?.error==='canceled'?'another':'error');
     r.wait=later(()=>over('silent'),7000);   // a device whose sound is stuck never begins
     r.over=over;try{synth().speak(u);}catch(e){over('error');}});
    if(mine!==turn)return 'another';if(how==='silent'||how==='error'){try{synth().cancel();}catch(e){}finish(how);return how;}}
   finish('read');return 'read';}};
 const stop=api.stop;api.stop=how=>{const r=now;stop(how);r?.over?.('another');};return api;}
