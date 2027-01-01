// A player who comes back is met by her own horse: what is laid by, and when the loading screen may show it.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {createWelcome,welcomeShape,WELCOME_KEY,BASE,SHELF,MOST} from '../assets/welcome-picture.mjs';
const loading=fs.readFileSync(new URL('../assets/game-loading.js',import.meta.url),'utf8'),page=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
function shelfDB(pics=new Map()){return {pics,open(){const r={};queueMicrotask(()=>{r.result={close(){},createObjectStore(){},transaction(){const t={objectStore:()=>({put(b,k){pics.set(k,b);},delete(k){pics.delete(k);},get(k){const a={};queueMicrotask(()=>{a.result=pics.get(k);a.onsuccess();});return a;}})};queueMicrotask(()=>queueMicrotask(()=>t.oncomplete?.()));return t;}};r.onsuccess();});return r;}};}
function device({type='image/webp',size=50000,screen=[1280,800]}={}){const mem=new Map(),store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)},db=shelfDB(),made=[];let t=0;
 const canvas=(width,height)=>{made.push([width,height]);return {width,height,getContext:()=>({drawImage(){}}),toBlob(ok,want){ok({type:want===type||want==='image/jpeg'?want:'image/png',size});}};};
 return {mem,store,db,made,screen,w:createWelcome({store,db,now:()=>++t,size:()=>screen,canvas}),saved:()=>JSON.parse(mem.get(WELCOME_KEY)||'null')};}
test('the picture is copied at no more than 1600 points and written down under the horse and the shape of the screen',async()=>{
 const d=device();assert.equal(await d.w.keep({id:7,name:'Juniper'},{width:2560,height:1600}),true);
 assert.deepEqual(d.made,[[1600,1000]]);assert.deepEqual([...d.db.pics.keys()],['7|wide']);assert.deepEqual(d.saved(),{now:{id:7,name:'Juniper'},have:{'7|wide':1}});
 d.screen[0]=390;d.screen[1]=844;await d.w.keep({id:7,name:'Juniper'},{width:780,height:1688});assert.deepEqual([...d.db.pics.keys()],['7|wide','7|tall']);
});
test('a browser without webp gets a jpeg; a black or empty picture is not kept',async()=>{
 const d=device({type:'none'});await d.w.keep({id:1,name:'A'},{width:900,height:600});assert.equal(d.db.pics.get('1|wide').type,'image/jpeg');
 const e=device({size:3000});assert.equal(await e.w.keep({id:1,name:'A'},{width:900,height:600}),false);assert.equal(e.db.pics.size,0);assert.equal(e.saved(),null);
 assert.equal(await e.w.keep({id:1,name:'A'},{width:2,height:2}),false);assert.equal(await e.w.keep(null,{width:900,height:600}),false);
});
test('only the last eight pictures stay',async()=>{
 const d=device();for(let i=1;i<=12;i++)await d.w.keep({id:i,name:'H'+i},{width:900,height:600});
 assert.equal(d.db.pics.size,MOST);assert.deepEqual(Object.keys(d.saved().have).sort(),[...d.db.pics.keys()].sort());assert(d.db.pics.has('12|wide')&&!d.db.pics.has('1|wide'));
});
test('another horse or another name is followed; nothing is written when nothing has changed',()=>{
 const d=device();let writes=0;const set=d.store.setItem;d.store.setItem=(k,v)=>{writes++;set(k,v);};
 d.w.follow({id:3,name:'Fern'});d.w.follow({id:3,name:'Fern'});assert.equal(writes,1);d.w.follow({id:3,name:'Fern Two'});d.w.follow(null);assert.equal(writes,2);assert.deepEqual(d.saved().now,{id:3,name:'Fern Two'});
});
/* the loading screen's own script, run as it stands */
async function start({now,have,ranch,pics=new Map(),screen=[1280,800]}){
 const classes=new Set(),added=[],el=id=>({id,hidden:true,textContent:'',classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},querySelector:s=>({append:x=>added.push([s,x])}),style:{setProperty(){}}}),nodes={};
 const document={visibilityState:'visible',getElementById:id=>nodes[id]??=el(id),addEventListener(){},createElement:t=>({tag:t})},mem={mlrWelcome:now?JSON.stringify({now,have}):null,starRanchFable_v1:ranch};
 const window={addEventListener(){}},done=[];
 vm.runInNewContext(loading,{window,document,innerWidth:screen[0],innerHeight:screen[1],localStorage:{getItem:k=>mem[k]??null,setItem(){}},indexedDB:shelfDB(pics),URL:{createObjectURL:()=>'blob:x',revokeObjectURL(){}},Image:class{set src(v){queueMicrotask(()=>this.onload());}},requestAnimationFrame:f=>f(),performance:{now:()=>0,getEntriesByType:()=>[]},location:{},setTimeout:f=>{done.push(f);return done.length;},clearTimeout(){}});
 await new Promise(r=>setImmediate(r));return {classes,added,nodes};
}
const juniper={now:{id:7,name:'Juniper "June"'},have:{'7|wide':1},ranch:JSON.stringify({horses:[{id:7,name:'Juniper "June"'}]}),pics:new Map([['7|wide',{}]])};
test('the loading screen shows the own horse, by name',async()=>{const s=await start(juniper);assert(s.classes.has('own')&&s.classes.has('met'));assert.equal(s.added[0][1].className,'intro-own');assert.equal(s.added[1][1].textContent,'Juniper "June" is waiting for you');assert.equal(s.nodes.loadTitle.textContent,'Saddling up Juniper "June"');});
test('never a horse that is not in this ranch, never a picture of another shape, and the show of the ranch when the picture is gone',async()=>{
 for(const change of [{ranch:undefined},{ranch:JSON.stringify({horses:[{id:7,name:'Somebody'}]})},{screen:[390,844]},{now:null},{pics:new Map()}]){const s=await start({...juniper,...change});assert(!s.classes.has('own')&&!s.classes.has('met'),JSON.stringify(change));assert.equal(s.added.length,0);}
});
test('the page and the module speak of the same things',()=>{
 assert(loading.includes("'"+WELCOME_KEY+"'")&&loading.includes("'"+BASE+"',1")&&loading.includes("objectStore('"+SHELF+"')"));
 const key=/const SAVE_KEY='([^']+)'/.exec(page)[1];assert(loading.includes("getItem('"+key+"')"),'the save has the name the page gives it');
 const own=new Function('w','h','return '+/shape=\(w,h\)=>([^,]+),/.exec(loading)[1]);for(const [w,h] of [[1280,800],[844,390],[390,844],[800,800],[1000,500],[1000,501],[768,1024]])assert.equal(own(w,h),welcomeShape(w,h),w+'x'+h);
});
