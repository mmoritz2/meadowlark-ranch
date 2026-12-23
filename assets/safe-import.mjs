/* A ranch that comes in from outside: a hand-off link or a pasted code.

   Anybody can make such a code, so nothing in it is believed. It cannot say that it is already clean, and it brings
   no words of its maker along:

     the ranch itself        her own ranch: horses, coins, items, tack, story and map are kept as they are. Any other
                             ranch: every place takes what the game writes there, and nothing else (ranch-shape.mjs)
     letters                 written again from the game's own texts; a letter the game does not know loses its words
     names                   her own ranch: kept as she typed them. Any other ranch: names from the game's lists
     who you ride with       club, friends, requests, room, chat, blocked riders, name and player ID: these stay as
                             they are on THIS device, unless the child says it is her own ranch
     how the game is set     sound, picture, keys: her own ranch brings them along, any other leaves them as they are
     everything else         words are left out, unless they are words the game itself uses for its things

   Riders blocked on this device stay blocked in every case.
   Pure: a save object in, a save object out. No page, no storage. Runs in node. */
import {publicName} from './safe-names.mjs?v=safe-chat-2';
import {FIRST_WORDS,SECOND_WORDS,SINGLE_WORDS,RANCH_WORDS} from './name-words.mjs?v=safe-chat-2';
import {tidySocialSave} from './safe-save.mjs?v=safe-chat-4';
import {isShownName,tidyRiderNames} from './rider-names.mjs?v=safe-chat-4';
import {shapeRanch,time,DEVICE_KEYS} from './ranch-shape.mjs?v=safe-chat-5';
import {phraseNumber,noticeNumber,mottoNumber,RIDE_NAMES,RIDE_NOTES} from './phrases.mjs?v=safe-chat-2';

const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const BAD_KEY=/^(__proto__|prototype|constructor)$|[<>"`\u0000-\u001f]/;
const ID=/^(?!.*\/\/)[A-Za-z0-9_#:.|/-]{0,120}$/,DAY_IN=/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2} \d{4}\b/,DAY={test:v=>DAY_IN.test(v)&&v.replace(DAY_IN,'')===''};
export const ourPlayerId=v=>typeof v==='string'&&/^MR-[A-Z0-9]{8}$/.test(v)?v:'';

/* Everything about other people, and who she is to them. */
export const SOCIAL_KEYS=['pid','playerName','club','clubPriv','ridingClub','pubWorld','pubChat','chatRoom','chatLog','friends','friendReq','blocked','blockedIds','tempMute','muteList','reports',
 'riderNames','likesGiven','giftDay','giftN','clubMembership','clubRecords','clubMeta','clubNotice','clubSeen','clubWeek','clubWeekLast','clubActivities','clubRally','clubMessages','clubHerdRecords',
 'clubPostRelayRecords','clubRideResume','clubRideHistory','coopByClub','coopClaims','coopClubClaims','coopClaimsScoped'];
/* What a save says about itself. A save from outside does not get to say it. */
const MARKS=['safeNames','ww','_outside'];

const plain=(v,max)=>String(v).replace(/[<>"`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g,'').trim().slice(0,max);
/* A telephone number, an address on the web, an @name. */
const links=v=>/@|:\/\/|www\.|\w\.(com|net|org|info|nl|de|be|fr|uk|eu|gg|io|tv|me|app|co)\b/i.test(v),reaches=v=>links(v)||(v.match(/\p{N}/gu)||[]).length>3;
const SPOKEN=/^(t|nm|motto|title|label|text|note|notes|caption|msg|sub|desc|clubName|meetingPoint)$/;      // places that hold words, never an id
const NOTE=/^(label|text|note|notes|caption|msg|sub|desc)$/;                    // the same outside the club: there "t" and "title" are ids of things
const wordsIn=v=>v.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').split(/[^\p{L}]+/u).filter(Boolean);
export const wordBook=(...lists)=>new Set(['of','the','a','and','foal',...lists.flat(4).filter(v=>typeof v==='string').flatMap(wordsIn)]);
const OUR_WORDS=wordBook(FIRST_WORDS,SECOND_WORDS,SINGLE_WORDS,RANCH_WORDS);

/* game: {words:Set, kinds:{breed:Set, …} (kindsOf), letter(id) -> {from,title,body,r,open} or null, titles:[…], codes:[…], food(id)} */
export function readSaveCode(text){
 let o=null;const t=String(text||'').trim();if(t.length>6e6)return null;
 try{o=JSON.parse(decodeURIComponent(escape(atob(t))));}catch(e){}
 if(!isMap(o)||typeof o.v!=='number'||!Array.isArray(o.horses))return null;
 return o.horses.some(h=>isMap(h)&&typeof h.name==='string')?o:null;
}
const count=(v,most)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(most,Math.floor(v))):0;
/* What the question may show of a ranch: numbers, and an ID in exactly our own form. */
export const ranchFacts=s=>({horses:Array.isArray(s?.horses)?Math.min(999,s.horses.filter(isMap).length):0,coins:count(s?.coins,999999999),id:ourPlayerId(s?.pid)});
/* The same of a code nobody has looked into yet. The question shows it before anything is cleaned, so: no number in which
   a telephone number fits, and an ID only when it is the one of this device. */
export const codeFacts=(s,here)=>{const f=ranchFacts(s);return {...f,coins:Number(f.coins.toPrecision(3)),id:f.id&&f.id===here?.pid?f.id:''};};

const NUMBERS=['c','g','k','p','sp','dust','btok','tickets'];
function parcel(r,game,own){
 if(!isMap(r))return null;const o={};
 const some=v=>own?count(v,5000):Number(count(v,5000).toPrecision(3));                       // three digits that say something, as everywhere in a strange ranch
 for(const k of NUMBERS)if(some(r[k]))o[k]=some(r[k]);
 if(isMap(r.items)){const items={};for(const k of Object.keys(r.items).slice(0,40))if(game.food?.(k)&&count(r.items[k],500))items[k]=count(r.items[k],500);if(Object.keys(items).length)o.items=items;}
 if(own)for(const k of ['gear','pet','emote','bag','scroll'])if(typeof r[k]==='number'?count(r[k],5000):typeof r[k]==='string'&&r[k]&&ID.test(r[k])&&!links(r[k]))o[k]=r[k];      // a present she has not opened yet
 return Object.keys(o).length?o:null;
}
function letters(rows,game,own){
 const out=[],ids=new Set();
 for(const l of Array.isArray(rows)?rows.slice(-60):[]){
  if(!isMap(l)||typeof l.id!=='string'||!/^[A-Za-z0-9.-]{1,48}$/.test(l.id)||ids.has(l.id))continue;ids.add(l.id);
  const known=game.letter?.(l.id),r=known?known.r||null:parcel(l.r,game,own),claimed=l.claimed?own&&count(l.claimed,9e15)||1:false;
  if(!known&&!r)continue;                                                       // words only, and not ours: nothing is left of it
  out.push({id:own||known?l.id:'mail-'+(out.length+1),t:own?count(l.t,Date.now()):time(l.t)||0,from:known?.from||'Meadowlark Ranch',title:known?.title||'A parcel for the ranch',body:known?.body||'',r,open:known?.open||null,claimed});
 }
 return out;
}

/* here: the ranch on this device (or null). own: the child said that this is her own ranch. */
export function cleanImport(from,{here=null,own=false,game={},knowsStop=()=>false}={}){
 const s=JSON.parse(JSON.stringify(from)),known=game.words||new Set(),ours=v=>{const w=wordsIn(v);return w.length>0&&!/\p{N}/u.test(v)&&w.every(x=>known.has(x)||OUR_WORDS.has(x));};
 const named=(v,kind,max)=>{const t=plain(v,max);return t&&(ours(t)||!reaches(t))?t:publicName(t||v,kind);};
 /* Her own ranch, whole. like: the same place in the ranch on this device. Where the game keeps a number, a word has no business. */
 function clean(v,key,like,depth){
  if(typeof v==='string'){
   if(typeof like==='number')return v.trim()!==''&&Number.isFinite(+v)?+v:undefined;
   if(key==='ranchName')return named(v,'ranch',24);
   if(/names?$/i.test(key))return named(v,'horse',40);
   if(DAY.test(v)||ID.test(v)&&!NOTE.test(key)&&!links(v))return v;
   const t=plain(v,120);return ours(t)||!/[\p{L}\p{N}]/u.test(t)?t:'';
  }
  if(!v||typeof v!=='object')return v;
  if(depth>14)return undefined;
  if(Array.isArray(v)){const first=Array.isArray(like)?like.find(isMap):undefined;return v.slice(0,20000).map(x=>clean(x,key,isMap(x)?first:undefined,depth+1)??null);}
  const o={};
  for(const k of Object.keys(v).slice(0,20000)){
   if(BAD_KEY.test(k)||k.length>160||!ID.test(k)&&!ID.test(k.replace(DAY_IN,''))&&!ours(k)||links(k))continue;
   const x=clean(v[k],k,isMap(like)&&Object.hasOwn(like,k)?like[k]:undefined,depth+1);if(x!==undefined)o[k]=x;
  }
  return o;
 }
 const social={},mail=letters(s.inbox,game,own);
 for(const k of SOCIAL_KEYS){if(own&&s[k]!==undefined)social[k]=s[k];delete s[k];}
 for(const k of [...MARKS,'inbox'])delete s[k];
 const out=own?clean(s,'',here||undefined,0):shapeRanch(s,game.kinds||{}).ranch;
 out.horses=out.horses.filter(h=>isMap(h)&&typeof h.name==='string');
 out.inbox=mail;
 if(own&&isMap(out.prestige))out.prestige.title=(game.titles||[]).includes(s.prestige.title)?s.prestige.title:'';
 if(own&&isMap(out.codes))for(const k of Object.keys(out.codes))if(!(game.codes||[]).includes(k))delete out.codes[k];

 if(own){
  /* Her club, her friends: every name, notice, motto and plan in them goes through the whole clean-up, and none is
     kept because the save says "she wrote it herself". */
  const mine={...JSON.parse(JSON.stringify(social)),horses:[]};delete mine.safeNames;
  tidySocialSave(mine,'',knowsStop,false);delete mine.safeNames;delete mine.horses;
  Object.assign(out,said(mine,knowsStop),{riderNames:tidyRiderNames(social.riderNames)});
  out.pid=ourPlayerId(social.pid)||ourPlayerId(here?.pid)||undefined;
  out.playerName=typeof social.playerName==='string'&&social.playerName.trim()?named(social.playerName,'rider',14):here?.playerName||undefined;
 }else if(here)for(const k of [...SOCIAL_KEYS,...DEVICE_KEYS])if(here[k]!==undefined)out[k]=JSON.parse(JSON.stringify(here[k]));
 if(!own&&!ourPlayerId(out.pid))delete out.pid;
 for(const k of ['pid','playerName'])if(out[k]===undefined)delete out[k];                 // the game gives her an ID of her own
 for(const k of ['blocked','blockedIds'])if(isMap(here?.[k])&&own)out[k]={...(isMap(out[k])?out[k]:{}),...here[k]};
 if(!own)out._outside=1;                                                         // the copy of the child's own ranch is never pushed out by this one
 return out;
}
const NAMES=new Set(['n','name','host','by','founder','partner','partnerName','who']);
/* The last look at the social half. Only sentences and names from the game's own lists are left standing. */
function said(v,knowsStop,key='',depth=0){
 if(typeof v==='string'){
  if(!v||key==='playerName')return v;                                               // the riding name is checked by itself
  if(NAMES.has(key))return isShownName(v)||key==='name'&&publicName(v,'club')===v?v:publicName(v);
  if(DAY.test(v)||ID.test(v)&&!SPOKEN.test(key)&&!links(v)||phraseNumber(v)||noticeNumber(v)||mottoNumber(v)||RIDE_NAMES.includes(v)||RIDE_NOTES.includes(v)||knowsStop(v))return v;
  return v&&(key==='clubName'||publicName(v,'club')===v)?publicName(v,'club'):'';
 }
 if(!v||typeof v!=='object')return v;
 if(depth>14)return null;
 if(Array.isArray(v))return v.map(x=>said(x,knowsStop,key,depth+1)).filter(x=>!(isMap(x)&&'t' in x&&'n' in x&&!x.t));      // a line without words is no line
 const o={};for(const k of Object.keys(v)){if(BAD_KEY.test(k)||!ID.test(k)&&!isShownName(k))continue;o[k]=said(v[k],knowsStop,k,depth+1);}
 return o;
}
