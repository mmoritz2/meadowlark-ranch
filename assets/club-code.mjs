/* Club codes that must not become a meeting place for strangers.

   A code is a door: whoever knows it can come in. Two kinds of code are no door at all:

     the old room for everybody    closed for good, also when somebody writes it with spaces, dots, dashes,
                                   capitals, a zero for the o, or a letter wrong
     a code anybody would guess    very short, or just a word. The game offers a surprise code instead. A child
                                   whose friend really has such a code can still go there

   Pure text in, text out: no page, no save, no network. Runs in node. */
export const CLOSED_ROOM='meadowlark-commons';
export const plainCode=v=>String(v??'').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,24);

/* Signs and letters of other alphabets that look like ours. i, l and 1 look alike, so they become one letter. */
const LOOKS={'0':'o','1':'l','!':'l','|':'l','i':'l','3':'e','4':'a','@':'a','5':'s','$':'s','7':'t','+':'t','8':'b','9':'g','6':'b','2':'z',
 'а':'a','с':'c','ԁ':'d','е':'e','к':'k','м':'m','п':'n','о':'o','р':'p','ѕ':'s','т':'t','ѡ':'w','у':'y','х':'x','і':'l','ӏ':'l','ı':'l','ł':'l','ø':'o',
 'α':'a','ε':'e','κ':'k','ο':'o','ρ':'p','τ':'t','ω':'w','ι':'l','μ':'m','ν':'n','σ':'o'};
function bones(v){
 let s='';try{s=String(v??'').slice(0,200).normalize('NFKD');}catch(e){}
 s=[...s.toLowerCase().replace(/[\u0300-\u036f]/g,'')].map(c=>LOOKS[c]??c).join('');
 return s.replace(/vv|uu/g,'w').replace(/rn/g,'m').replace(/[^a-z]/g,'').replace(/(.)\1+/g,'$1');
}
/* How many letters must change to make b out of a; gives up above `most`. */
function apart(a,b,most){
 if(Math.abs(a.length-b.length)>most)return most+1;
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next;}
 return row[b.length];
}
const CLOSED=bones(CLOSED_ROOM),FIRST=bones('meadowlark'),LAST=bones('commons').slice(0,-1);
function closed(v){const b=bones(v);return b.includes(FIRST)&&b.includes(LAST)||apart(b,CLOSED,2)<=2;}
const seen=new Map();                                 // asked for every message that arrives
export function isClosedRoom(v){
 const key=String(v??'').slice(0,200);if(key.length<8)return false;
 let r=seen.get(key);if(r===undefined){r=closed(key);if(seen.size>500)seen.clear();seen.set(key,r);}
 return r;
}
/* Easy to guess: short, only letters, a word with a few numbers behind it, or only numbers. A code the game made
   itself ("mr-..." with a random end) never is. */
export function isGuessable(v){
 const c=plainCode(v),core=c.replace(/-/g,'');if(!core)return false;
 if(/^mr-[a-z0-9]{5,}(-[a-z0-9]+)?$/.test(c))return false;
 return core.length<8||/^[a-z]+\d{0,4}$/.test(core)||/^\d{1,11}$/.test(core)||new Set(core).size<5;
}
export const CLOSED_WORDS='That was the old room for everybody, and it is closed now. Ask a friend you know for the code of your club.';
