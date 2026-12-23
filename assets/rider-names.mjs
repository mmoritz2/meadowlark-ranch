/* Two friends may both be called Luna.

   Names come from the game's own lists, so it happens that two riders in one club have the same one. Everything on
   the screen goes by name: the friends list, who is blocked, who said what. So this book gives every rider she has
   met a name that is hers alone on THIS computer, and remembers it by the rider's id:

     the first Luna is "Luna", the next one "Luna 2", the third "Luna 3"

   A rider keeps her number for good. When a friend picks another name, the friendship moves with her. A rider who
   is blocked or muted keeps the name the child knows, so a new name does not bring her back.

   Only what she says herself, now, can give her a new name: shown(). The server also keeps rows from before, and
   others write about her; those may still carry her old name, so for them the name in the book counts: known().

   The gate (safe-wire.mjs) asks this book for every name that comes in, and for the id behind a name that goes out.
   Pure: the caller reads and writes the save. Runs in node. */
import {publicName,isPublicName,NAME_MAX} from './safe-names.mjs?v=safe-chat-2';

const LONGEST=NAME_MAX.rider,KEEP=300,MOST=99,OWN_LOOK=2000,RENAME_WAIT=10000;
const goodId=v=>typeof v==='string'&&/^[A-Za-z0-9_#:.|-]{1,64}$/.test(v)&&!['__proto__','prototype','constructor'].includes(v);
const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function numbered(base,k){
 if(k<2)return base;const n=String(k),tight=base.replace(/ /g,'');
 return base.length+1+n.length<=LONGEST?base+' '+n:tight.slice(0,LONGEST-n.length)+n;
}
/* "Luna 2" is one of our names with one of our numbers. */
export function isShownName(v){
 if(isPublicName(v))return true;
 const m=typeof v==='string'&&v.length<=LONGEST&&/^(\p{L}[\p{L} ]*?) ?([2-9]|[1-9]\d)$/u.exec(v);
 return !!m&&numbered(publicName(m[1]),+m[2])===v;
}
/* What the save may hold: [id, name from the lists, number]. Anything else is left out. */
export function tidyRiderNames(rows){
 const out=[],ids=new Set(),names=new Set();
 for(const r of Array.isArray(rows)?rows.slice(-KEEP):[]){
  if(!Array.isArray(r)||!goodId(r[0])||!isPublicName(r[1])||!Number.isInteger(r[2])||r[2]<1||r[2]>MOST)continue;
  const n=numbered(r[1],r[2]);if(ids.has(r[0])||names.has(n))continue;
  ids.add(r[0]);names.add(n);out.push([r[0],r[1],r[2]]);
 }
 return out;
}
/* A friend has a new name: the friendship and a waiting letter go with her, and what she brought to the club basket
   is not counted twice. */
export function carryName(s,from,to){
 for(const m of [s.friends,s.friendReq?.in,s.friendReq?.out,s.likesGiven])if(isMap(m)&&Object.hasOwn(m,from)&&!Object.hasOwn(m,to)){m[to]=m[from];delete m[from];}
 for(const club of isMap(s.coopByClub)?Object.values(s.coopByClub):[])for(const w of isMap(club)?Object.values(club):[])if(isMap(w)&&Object.hasOwn(w,from)){w[to]=Math.max(+w[to]||0,+w[from]||0);delete w[from];}
 return s;
}
/* mine() -> my own names, which nobody else may wear here     save() -> the save, read only
   changed(rows,moves) is called when there is something to write: the rows, and [from,to] for every new name */
export function createRiderNames({mine=()=>[],save=()=>null,changed=()=>{},now=Date.now}={}){
 const book=new Map(),taken=new Map();                                   // id -> {base,k,name,at,moved}     name -> id
 let own=new Set(),ownAt=-1e9;
 const names=()=>{const t=now();if(t-ownAt>OWN_LOOK||t<ownAt){ownAt=t;own=new Set(mine().filter(Boolean));}return own;};
 function put(id,base,k){const old=book.get(id);if(old)taken.delete(old.name);const e={base,k,name:numbered(base,k),at:now(),moved:old?now():0};book.set(id,e);taken.set(e.name,id);return e;}
 const rows=()=>[...book].map(([id,e])=>[id,e.base,e.k]);
 const held=(s,name)=>{const until=s?.tempMute?.[name];return !!(s?.blocked?.[name]||s?.muteList?.[name]||until>now());};
 function read(s=save()){
  book.clear();taken.clear();ownAt=-1e9;
  for(const [id,base,k] of tidyRiderNames(s?.riderNames))put(id,base,k);
  /* Riders blocked before this book existed: their name is theirs. */
  if(isMap(s?.blockedIds))for(const [id,n] of Object.entries(s.blockedIds))if(goodId(id)&&!book.has(id)&&isPublicName(n)&&!taken.has(n))put(id,n,1);
  for(const e of book.values())e.moved=0;
 }
 function free(id,base){for(let k=1;k<=MOST;k++){const n=numbered(base,k),who=taken.get(n);if((who===undefined||who===id)&&!names().has(n))return k;}return MOST;}
 function forget(s){
  if(book.size<KEEP)return;
  const known=n=>!!(s?.friends?.[n]||s?.friendReq?.in?.[n]||s?.friendReq?.out?.[n]||held(s,n));
  for(const [id,e] of [...book].sort((a,b)=>a[1].at-b[1].at)){if(book.size<KEEP)break;if(known(e.name)||s?.blockedIds?.[id])continue;book.delete(id);taken.delete(e.name);}
 }
 function shown(id,name){
  if(!goodId(id))return name;
  const e=book.get(id);
  if(e&&e.base===name&&!names().has(e.name)){e.at=now();return e.name;}
  const s=save();
  if(e){
   if(s?.blockedIds?.[id]||held(s,e.name))return e.name;                       // she stays who the child blocked
   if(e.moved&&now()-e.moved<RENAME_WAIT&&!names().has(e.name))return e.name;  // two names in turn are noise
   const from=e.name,to=put(id,name,free(id,name)).name;
   changed(rows(),from===to?[]:[[from,to]]);return to;
  }
  forget(s);const n=put(id,name,free(id,name)).name;changed(rows(),[]);return n;
 }
 /* A name that is not news: a row the server kept, or somebody else's word for her. It never renames anybody. */
 const known=(id,name)=>shown(id,book.get(id)?.base||name);
 read();
 return {shown,known,read,rows,
  nameOf:id=>book.get(id)?.name||'',idOf:name=>taken.get(name),baseOf:name=>book.get(taken.get(name))?.base||''};
}
