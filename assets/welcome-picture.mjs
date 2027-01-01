/* Somebody who comes back is met by her own horse: a picture of it in its stall, taken by the stall menu while she looks at it, waits
 * behind the loading bar next time (assets/game-loading.js reads what is written down here). It never leaves the device.
 *   localStorage mlrWelcome   {now:{id,name}, have:{'ID|SHAPE':when}}      the horse she rides, and whose pictures there are
 *   IndexedDB meadowlark-welcome, shelf "pictures"                         the pictures themselves, by the same 'ID|SHAPE' */
export const WELCOME_KEY='mlrWelcome',BASE='meadowlark-welcome',SHELF='pictures',MOST=8,WIDE=1600;
/* the same three shapes the stall's camera knows; a picture taken upright is of no use on a wide screen (the same line stands in game-loading.js) */
export const welcomeShape=(w,h)=>h<=500&&w>h?'phone':w>=h?'wide':'tall';
export function createWelcome({store=localStorage,db=indexedDB,now=()=>Date.now(),size=()=>[innerWidth,innerHeight],canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})}={}){
 const read=()=>{try{const w=JSON.parse(store.getItem(WELCOME_KEY)||'null');return {now:w?.now||null,have:w?.have||{}};}catch(e){return {now:null,have:{}};}};
 const write=w=>{try{store.setItem(WELCOME_KEY,JSON.stringify(w));}catch(e){}};
 let door=null;const open=()=>door||=new Promise((ok,no)=>{const r=db.open(BASE,1);r.onupgradeneeded=()=>r.result.createObjectStore(SHELF);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}).catch(e=>{door=null;throw e;});
 const shelf=async work=>{const d=await open();await new Promise((ok,no)=>{const t=d.transaction(SHELF,'readwrite');work(t.objectStore(SHELF));t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error);});};
 /** whom she rides now: asked now and then, and written down only when it has changed */
 function follow(h){if(!h||h.id==null||!h.name)return;const w=read();if(w.now?.id===h.id&&w.now.name===h.name)return;w.now={id:h.id,name:h.name};write(w);}
 /** view: a canvas that has just been drawn. It is copied at once; the rest may take its time. */
 async function keep(h,view){if(!h||h.id==null||!h.name||!(view?.width>200))return false;
  const key=h.id+'|'+welcomeShape(...size()),k=Math.min(1,WIDE/Math.max(view.width,view.height)),c=canvas(Math.round(view.width*k),Math.round(view.height*k));
  c.getContext('2d').drawImage(view,0,0,c.width,c.height);
  const as=(type,q)=>new Promise(r=>c.toBlob(r,type,q));let b=await as('image/webp',.84);if(!b||b.type!=='image/webp')b=await as('image/jpeg',.86);c.width=c.height=0;if(!b||b.size<6000)return false;   // a black picture is very small
  const w=read(),old=Object.keys(w.have).filter(x=>x!==key).sort((a,b)=>w.have[b]-w.have[a]).slice(MOST-1);
  await shelf(s=>{s.put(b,key);for(const x of old)s.delete(x);});
  const after=read();after.have[key]=now();for(const x of old)delete after.have[x];after.now={id:h.id,name:h.name};write(after);return true;}
 return {follow,keep,read};
}
