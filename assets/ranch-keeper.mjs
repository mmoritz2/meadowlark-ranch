/* The ranch that was here before another one was loaded.

   Loading a ranch replaces the one on this device. So the present one is put away first, whole, in a place of its
   own, and the child can have it back. Bringing it back puts the other one away in turn, so nothing is ever lost by
   trying. At most three are kept, and a ranch of the child's own never makes room for one from outside.

   And if a loaded ranch does not run at all, the one before comes back by itself: `settle` after a good start,
   `rescue` before the save is read. A start that was only slow does not count (`slow`), but not without end: a ranch
   that never gets ready and never says why goes out as well.

   store: {getItem,setItem,removeItem}. No page. Runs in node. */
export const KEPT_KEY='starRanchFable_before_v1',MOST_KEPT=3,TRIES=3,WAITS=12;
const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const parse=t=>{try{return JSON.parse(t);}catch(e){return null;}};
export function createRanchKeeper(store,saveKey,now=Date.now){
 function read(){
  let raw=null;try{raw=store.getItem(KEPT_KEY);}catch(e){}                       // a browser that keeps nothing has nothing put away
  const o=parse(raw),list=(Array.isArray(o?.list)?o.list:[]).filter(r=>isMap(r)&&typeof r.save==='string'&&Array.isArray(parse(r.save)?.horses));
  return {list,trying:Number.isInteger(o?.trying)?o.trying:0,slow:Number.isInteger(o?.slow)?o.slow:0,offered:!!o?.offered};
 }
 const write=o=>{store.setItem(KEPT_KEY,JSON.stringify(o));};
 const row=(text,s)=>({at:now(),horses:s.horses.length,coins:Math.max(0,Math.floor(+s.coins||0)),own:!s._outside,save:text});
 /* Swap: the present ranch into the drawer, the other one into its place. All of it, or nothing. */
 function swap(next,{taken=null,trying=0}={}){
  const text=store.getItem(saveKey),s=parse(text),o=read(),before=store.getItem(KEPT_KEY);
  let list=o.list.filter(r=>r!==taken&&r.save!==taken);
  if(isMap(s)&&Array.isArray(s.horses)&&s.horses.length)list=list.concat(row(text,s));
  const spare=()=>{const i=list.slice(0,-1).findIndex(r=>!r.own);return i>=0?i:0;};
  while(list.length>MOST_KEPT)list.splice(spare(),1);
  for(;;){
   try{write({list,trying,offered:!!taken});store.setItem(saveKey,next);return true;}
   catch(e){                                                                    // no room: an older one goes, but never the one put away now
    try{if(before===null)store.removeItem(KEPT_KEY);else store.setItem(KEPT_KEY,before);if(text!==null)store.setItem(saveKey,text);}catch(x){}
    if(list.length<2||list.slice(0,-1).every(r=>r.own))return false;list.splice(spare(),1);
   }
  }
 }
 return {
  kept:()=>read().list.map((r,i)=>({i,at:r.at,horses:r.horses,coins:r.coins,own:!!r.own})).reverse(),
  load:next=>swap(typeof next==='string'?next:JSON.stringify(next),{trying:1}),
  bringBack(i){const r=read().list[i];return r?swap(r.save,{taken:r.save}):false;},
  /* Once, after a ranch was loaded: is there something to bring back? */
  offer(){const o=read();if(o.offered||!o.list.length)return null;write({...o,offered:true});const r=o.list.at(-1);return {i:o.list.length-1,at:r.at,horses:r.horses,coins:r.coins};},
  settle(){const o=read();if(o.trying)write({...o,trying:0,slow:0});},
  /* The child did not wait for the end of this start, and nothing had gone wrong in it: take the count of rescue() back. */
  slow(){const o=read();if(o.trying>1&&o.slow<WAITS)try{write({...o,trying:o.trying-1,slow:o.slow+1});}catch(e){}},
  /* Before the save is read. A loaded ranch that never got as far as settle() in three starts goes out again. */
  rescue(){
   const o=read();if(!o.trying)return false;
   if(o.trying<=TRIES){try{write({...o,trying:o.trying+1});}catch(e){}return false;}
   const r=o.list.at(-1);if(!r)return false;
   try{store.setItem(saveKey,r.save);write({list:o.list.slice(0,-1),trying:0,offered:true});return true;}catch(e){return false;}
  }};
}
