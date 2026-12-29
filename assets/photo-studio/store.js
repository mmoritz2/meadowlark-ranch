/* The pictures of the album. They lie on this device only (IndexedDB), never in the save and never on the way to anybody. */
const BASE='meadowlark-pictures',SHELF='pictures',MOST=80;let door=null;
function open(){return door||=new Promise((done,fail)=>{const r=indexedDB.open(BASE,1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore(SHELF,{keyPath:'id'});s.createIndex('t','t');};r.onsuccess=()=>done(r.result);r.onerror=()=>fail(r.error);r.onblocked=()=>fail(Error('blocked'));}).catch(e=>{door=null;throw e;});}
const run=async(mode,work)=>{const db=await open();return new Promise((done,fail)=>{const t=db.transaction(SHELF,mode),r=work(t.objectStore(SHELF));t.oncomplete=()=>done(r?.result);t.onabort=t.onerror=()=>fail(t.error);});};
/* one picture is put away after the other, and whoever looks into the drawer waits for that */
let busy=Promise.resolve();const look=()=>run('readonly',s=>s.getAll()).then(l=>(l||[]).sort((a,b)=>b.t-a.t)).catch(()=>[]);
export const all=()=>busy.then(look);
export const get=id=>run('readonly',s=>s.get(id)).catch(()=>null);
const away=id=>run('readwrite',s=>s.delete(id)).catch(()=>{});export const drop=id=>busy=busy.then(()=>away(id));
/** keeps a picture; the oldest ones that belong to no album page make room */
export const put=p=>busy=busy.then(()=>p).then(store).catch(()=>false);
async function store(p){try{await run('readwrite',s=>s.put(p));const l=await look();const loose=l.filter(q=>!q.tasks?.length&&!q.keep);let over=l.length-MOST;for(let i=loose.length-1;i>=0&&over>0;i--,over--)await away(loose[i].id);return true;}catch(e){console.warn('picture not kept',e);return false;}}
export const LIMIT=MOST;
