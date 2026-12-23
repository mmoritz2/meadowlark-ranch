/* What other people may see of a name.

   On her own screen a child reads the names she typed. But a name also travels: over the horse, on the boards, in
   the club list, and a typed name can be a message. So everything sent to others and everything received from
   others goes through publicName(), which only ever answers with words from name-words.mjs:

     a name made of those words      stays the same           "Luna" -> "Luna", "Starry Comet" -> "Starry Comet"
     a name with such words in it    keeps those words        "xx-Luna22" -> "Luna"
     any other name                  gets a name from the lists, always the same one for the same typing

   The same typing gives the same name on every computer, so boards and friend lists agree. Adding words to the
   lists moves some of those given names once.

   Pure text in, text out: no page, no save, no network. Runs in node. */
import {FIRST_WORDS,SECOND_WORDS,SINGLE_WORDS,CLUB_WORDS,RANCH_WORDS,HOME_RANCH} from './name-words.mjs?v=safe-chat-2';

export const NAME_MAX={rider:14,horse:14,club:24,ranch:24};
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const book=(...lists)=>new Map(lists.flat().map(w=>[fold(w),w]));
const first=book(FIRST_WORDS),second=book(SECOND_WORDS),alone=book(SINGLE_WORDS,FIRST_WORDS,SECOND_WORDS),clubWord=book(CLUB_WORDS),ranchWord=book(RANCH_WORDS);
const text=raw=>{try{return String(raw??'').slice(0,400).normalize('NFKC');}catch(e){return '';}};
const wordsOf=raw=>fold(text(raw).replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2')).split(/[^\p{L}]+/u).filter(Boolean);

/* The first two of our words that stand side by side, or else the first one that is ours. */
function pick(words,max){
 for(let i=0;i+1<words.length;i++){const a=first.get(words[i]),b=second.get(words[i+1]);if(a&&b&&a!==b&&a.length+b.length<max)return a+' '+b;}
 for(const w of words)if(alone.has(w))return alone.get(w);
 return '';
}
function hash(s){let h=0x811c9dc5|0;for(const c of fold(text(s)).trim()){h^=c.codePointAt(0);h=Math.imul(h,0x01000193);}h^=h>>>15;return (Math.imul(h,0x2c1b3c6d)>>>4)&0xffffff;}
const PAIRS=FIRST_WORDS.flatMap(a=>SECOND_WORDS.filter(b=>b!==a&&a.length+b.length<NAME_MAX.rider).map(b=>a+' '+b));
const given=raw=>PAIRS[hash(raw)%PAIRS.length];

function decide(raw,kind){
 const words=wordsOf(raw);
 if(kind==='club'||kind==='ranch'){
  if(kind==='ranch'&&(!words.length||fold(text(raw)).trim()===fold(HOME_RANCH)))return HOME_RANCH;
  const ends=kind==='club'?clubWord:ranchWord,end=ends.get([...words].reverse().find(w=>ends.has(w)))||(kind==='club'?'Riders':'Ranch');
  return (pick(words.filter(w=>!ends.has(w)),NAME_MAX[kind]-end.length-1)||given(raw))+' '+end;
 }
 if(kind==='rider'&&(!words.length&&!text(raw).trim()||words.length===1&&words[0]==='rider'&&/^\p{L}+$/u.test(text(raw).trim())))return 'Rider';     // nobody has named her yet
 return pick(words,NAME_MAX[kind]||NAME_MAX.rider)||given(raw);
}
const known=new Map();
export function publicName(raw,kind='rider'){
 if(typeof raw!=='string')raw=typeof raw==='number'?String(raw):'';                  // a crafted message may hold anything here
 const key=kind+'|'+raw.slice(0,400);let v=known.get(key);
 if(v===undefined){v=decide(raw,kind);if(known.size>4000)known.clear();known.set(key,v);}
 return v;
}
export const isPublicName=(raw,kind='rider')=>typeof raw==='string'&&publicName(raw,kind)===raw;
const one=(list,random)=>list[Math.min(list.length-1,Math.floor(random()*list.length))];
/* A friendly name to offer. Other riders read it exactly as she does. */
export const suggestName=(random=Math.random)=>one(PAIRS,random);
export const suggestClubName=(random=Math.random)=>one(FIRST_WORDS,random)+' '+one(CLUB_WORDS,random);
/* The choices behind "name your club": one or two words from the lists and an ending. */
export function buildClubName(a,b,end){
 const name=[a,b,end].filter(Boolean).join(' ');
 return (a||b)&&a!==b&&(!a||FIRST_WORDS.includes(a))&&(!b||SECOND_WORDS.includes(b))&&CLUB_WORDS.includes(end)&&isPublicName(name,'club')?name:'';
}
export function buildRiderName(a,b){
 const name=[a,b].filter(Boolean).join(' ');
 return name&&(!a||FIRST_WORDS.includes(a))&&(!b||SECOND_WORDS.includes(b))&&isPublicName(name)?name:'';
}
