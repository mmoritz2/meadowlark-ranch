// The rules of sw.js, played through with a pretend server and a pretend cache: a returning player gets unchanged files
// without asking the server, changed files always from the server, the page and the list never from the cache while the
// network is there, and one page never gets files of two builds.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';import {createHash,webcrypto} from 'node:crypto';import {join} from 'node:path';import {tmpdir} from 'node:os';import vm from 'node:vm';
import {makeFileList,compareLists,listText,PAGES} from './make-file-list.mjs';
const source=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),HOME='https://play.example/ranch/';
const h=t=>createHash('sha256').update(t).digest('hex').slice(0,16);
const build=(page,files)=>({page,files,list:JSON.stringify({pages:{'ranch3d.html':h(page)},files:Object.fromEntries(Object.entries(files).map(([p,t])=>[p,h(t)]))})});
const ONE=build('<html>one</html>',{'assets/a.js':'a1','assets/b.glb':'b1','assets/c.json':'c1'}),TWO=build('<html>two</html>',{'assets/a.js':'a2','assets/b.glb':'b1','assets/c.json':'c1','assets/d.js':'d2'});
// caches that outlive the worker, as in the browser
function disk(){
 const all=new Map(),abs=r=>typeof r==='string'?new URL(r,HOME).href:r.url;
 const open=n=>{if(!all.has(n))all.set(n,new Map());const m=all.get(n);return {match:async(r,o={})=>{const u=abs(r);for(const [k,v] of m)if(k===u||o.ignoreSearch&&k.split('?')[0]===u.split('?')[0])return v.clone();},put:async(r,v)=>{m.set(abs(r),new Response(await v.arrayBuffer(),{headers:v.headers}));},delete:async r=>m.delete(abs(r)),keys:async()=>[...m.keys()].map(url=>({url}))};};
 return {all,caches:{open:async n=>open(n),keys:async()=>[...all.keys()],delete:async n=>all.delete(n),match:async(r,o)=>{for(const n of all.keys()){const v=await open(n).match(r,o);if(v)return v;}}}};
}
function world(store=disk()){
 const w={store,server:ONE,offline:false,log:[],messages:[],open:new Set()};
 // the browser's own cache: address -> bytes, used only for cache:'force-cache'
 const own=w.own=new Map();
 const fetch=async(q,o={})=>{const url=typeof q==='string'?new URL(q,HOME).href:q.url||q.href,how=o.cache||q.cache||'default',path=new URL(url).pathname.slice('/ranch/'.length);
  if(how==='force-cache'&&own.has(url))return new Response(own.get(url),{headers:{'Content-Type':'x/y'}});
  if(w.offline)throw new TypeError('no network');w.log.push(path);
  const t=path==='ranch3d.html'?w.server.page:path==='files.json'?w.server.list:w.server.files[path];
  if(t==null)return new Response('none',{status:404});own.set(url,t);return new Response(t,{status:200,headers:{'Content-Type':path.endsWith('.js')?'text/javascript':'x/y'}});};
 class Request{constructor(q,o={}){this.url=typeof q==='string'?new URL(q,HOME).href:q.url||q.href;this.cache=o.cache||q.cache||'default';this.method='GET';this.headers=new Headers();this.mode='cors';}}
 w.start=()=>{ // a new worker: everything it remembered is gone, the disk is not
  const on={},self={addEventListener:(n,f)=>on[n]=f,skipWaiting(){},location:{href:HOME+'sw.js',origin:'https://play.example'},clients:{claim:async()=>{},get:async id=>w.open.has(id)?{postMessage:m=>w.messages.push([id,m])}:undefined,matchAll:async()=>[...w.open].map(id=>({id}))}};
  vm.runInNewContext(source,{self,caches:store.caches,fetch,Request,Response,Headers,URL,crypto:webcrypto,TextEncoder,Uint8Array,Map,Set,Promise,JSON,Object,Array,String,console,decodeURIComponent,encodeURIComponent});w.on=on;
 };
 w.start();
 w.ask=async(url,{client,result,mode='cors',range}={})=>{let answer=null;const waits=[],request={url:new URL(url,HOME).href,method:'GET',mode,destination:mode==='navigate'?'document':'',headers:new Headers(range?{range}:{}),cache:'default'};
  w.on.fetch({request,clientId:client,resultingClientId:result,respondWith:p=>answer=p,waitUntil:p=>waits.push(p)});if(answer===null)return 'not touched';const r=await answer;await Promise.all(waits);return r.status===200?r.text():r.status;};
 w.visit=async id=>{w.open.add(id);return w.ask('ranch3d.html',{mode:'navigate',result:id});};
 w.tell=async(id,data)=>{const back=[];const waits=[];w.on.message({data:{type:'keep',id:1,...data},source:{id,url:HOME+'ranch3d.html',postMessage:m=>back.push(m)},waitUntil:p=>waits.push(p)});await Promise.all(waits);return back[0];};
 w.asked=()=>{const l=w.log.slice().sort();w.log.length=0;return l;};
 return w;
}
const all=['assets/a.js?v=stamp','assets/b.glb','assets/c.json?v=9'];
const load=async(w,id,files=all)=>{const out=[];for(const f of files)out.push(await w.ask(f,{client:id}));return out;};

test('second visit to the same build: only the page and the list are asked for',async()=>{
 const w=world();assert.equal(await w.visit('p1'),ONE.page);assert.deepEqual(await load(w,'p1'),['a1','b1','c1']);w.asked();
 w.start();await w.visit('p2');assert.deepEqual(await load(w,'p2'),['a1','b1','c1']);assert.deepEqual(w.asked(),['files.json','ranch3d.html']);
});
test('first visit after an update: the new page, and only what changed',async()=>{
 const w=world();await w.visit('p1');await load(w,'p1');w.asked();w.server=TWO;
 assert.equal(await w.visit('p2'),TWO.page);assert.deepEqual(await load(w,'p2',[...all,'assets/d.js']),['a2','b1','c1','d2']);
 assert.deepEqual(w.asked(),['assets/a.js','assets/d.js','files.json','ranch3d.html']);assert.deepEqual(w.messages,[]);
});
test('a page that is still open keeps getting the files of its own build, also after the worker was stopped',async()=>{
 const w=world();await w.visit('p1');await load(w,'p1');w.server=TWO;await w.visit('p2');await load(w,'p2',[...all,'assets/d.js']);w.start();
 assert.deepEqual(await load(w,'p1'),['a1','b1','c1']);assert.deepEqual(await load(w,'p2'),['a2','b1','c1']);
});
test('an update that arrives while the page is loading: the page is told, and the wrong file is never kept as the right one',async()=>{
 const w=world();await w.visit('p1');w.server=TWO;assert.equal(await w.ask('assets/a.js',{client:'p1'}),'a2');
 assert.deepEqual(w.messages.map(m=>[m[0],m[1].type]),[['p1','another-build']]);
 w.server=ONE;assert.equal(await w.ask('assets/a.js',{client:'p1'}),'a1');
});
test('page and list do not belong together (list forgotten at a ship): the network decides, as before',async()=>{
 const w=world();await w.visit('p1');await load(w,'p1');w.asked();
 w.server={...TWO,list:ONE.list};await w.visit('p2');assert.deepEqual(await load(w,'p2'),['a2','b1','c1']);
 assert.deepEqual(w.asked(),['assets/a.js','assets/b.glb','assets/c.json','files.json','ranch3d.html']);
 w.server={...TWO,list:'<not json>'};await w.visit('p3');assert.deepEqual(await load(w,'p3'),['a2','b1','c1']);
});
test('first visit ever: what came before the worker is kept from the browser’s own cache without asking again',async()=>{
 const w=world();w.open.add('p1');for(const f of ['ranch3d.html',...all]){w.own.set(HOME+f,f==='ranch3d.html'?ONE.page:ONE.files[f.split('?')[0]]);}
 const r=await w.tell('p1',{urls:all.map(f=>HOME+f)});assert.equal(r.kept,3);assert.deepEqual(w.asked(),['files.json']);
 await w.visit('p2');assert.deepEqual(await load(w,'p2'),['a1','b1','c1']);assert.deepEqual(w.asked(),['files.json','ranch3d.html']);
});
test('files kept by the worker before this one are taken over by content, and its store is removed at the end',async()=>{
 const w=world(),old=await w.store.caches.open('meadowlark-moonlit-riding-20261010');for(const f of all)await old.put(HOME+f,new Response(f.includes('a.js')?'much older':ONE.files[f.split('?')[0]]));
 w.open.add('p1');w.own.set(HOME+'ranch3d.html',ONE.page);const r=await w.tell('p1',{urls:all.map(f=>HOME+f)});assert.equal(r.kept,3);assert.deepEqual(w.asked(),['assets/a.js','files.json'],'only the file whose old copy is of another build');
 await w.tell('p1',{urls:[],done:true});assert.ok(!w.store.all.has('meadowlark-moonlit-riding-20261010'));
});
test('a page of an unknown build keeps nothing',async()=>{
 const w=world();w.open.add('p1');w.own.set(HOME+'ranch3d.html','<html>something else</html>');const r=await w.tell('p1',{urls:all.map(f=>HOME+f)});assert.ok(r.unknown);assert.ok(!(w.store.all.get('meadowlark-files-by-content-1')?.size>0));
});
test('sweeping: contents of an old build go when nobody uses them any more',async()=>{
 const w=world();await w.visit('p1');await load(w,'p1');w.server=TWO;await w.visit('p2');await load(w,'p2',[...all,'assets/d.js']);
 await w.tell('p2',{urls:[],done:true});assert.equal(w.store.all.get('meadowlark-files-by-content-1').size,5,'p1 is still open');
 w.open.delete('p1');await w.tell('p2',{urls:[],done:true});assert.equal(w.store.all.get('meadowlark-files-by-content-1').size,4);
 await w.visit('p3');w.asked();assert.deepEqual(await load(w,'p3',[...all,'assets/d.js']),['a2','b1','c1','d2']);assert.deepEqual(w.asked(),[]);
});
test('no network: the last whole build, page and files',async()=>{
 const w=world();await w.visit('p1');await load(w,'p1');w.offline=true;w.start();assert.equal(await w.visit('p2'),ONE.page);assert.deepEqual(await load(w,'p2'),['a1','b1','c1']);
});
test('sound in pieces, accounts and other sites are not touched',async()=>{
 const w=world();await w.visit('p1');assert.equal(await w.ask('assets/b.glb',{client:'p1',range:'bytes=0-1'}),'not touched');assert.equal(await w.ask('api/me',{client:'p1'}),'not touched');assert.equal(await w.ask('https://elsewhere.example/x.js',{client:'p1'}),'not touched');
});
test('a file that is not in the list is asked from the network, a missing one stays missing',async()=>{
 const w=world();await w.visit('p1');w.server={...ONE,files:{...ONE.files,'assets/new.json':'n'}};assert.equal(await w.ask('assets/new.json',{client:'p1'}),'n');assert.equal(await w.ask('assets/none.json',{client:'p1'}),404);
});
test('the tool: a list that does not fit any more is noticed',()=>{
 const root=mkdtempSync(join(tmpdir(),'kept-files-'));try{
  mkdirSync(join(root,'assets'));mkdirSync(join(root,'review/live-horse'),{recursive:true});mkdirSync(join(root,'review/old-study'),{recursive:true});
  for(const p of PAGES)writeFileSync(join(root,p),'page');writeFileSync(join(root,'assets/x.js'),'load("review/live-horse/m.glb")');writeFileSync(join(root,'assets/notes.md'),'no');writeFileSync(join(root,'review/live-horse/m.glb'),'m');writeFileSync(join(root,'review/old-study/m.glb'),'m');
  const one=makeFileList(root);assert.deepEqual(Object.keys(one.files),['assets/x.js','review/live-horse/m.glb']);assert.deepEqual(JSON.parse(listText(one)),one);assert.deepEqual(compareLists(one,makeFileList(root)),[]);
  writeFileSync(join(root,'assets/x.js'),'load("review/live-horse/m.glb")//');writeFileSync(join(root,'assets/y.js'),'');assert.deepEqual(compareLists(one,makeFileList(root)),[['assets/x.js','changed'],['assets/y.js','missing in the list']]);
 }finally{rmSync(root,{recursive:true});}
});

test('the keeper comes in only after the start: the first visit takes its files the straight way',async()=>{
 const page=readFileSync(new URL('../assets/kept-files.js',import.meta.url),'utf8');let up=true,asked=[],steps=0;
 const sw={controller:null,addEventListener(){},removeEventListener(){},startMessages(){},ready:Promise.resolve(),register:async f=>{asked.push([f,up]);throw Error('enough');}};
 const run=new Function('navigator','location','document','window','sessionStorage','performance','addEventListener','setTimeout','clearTimeout',page);
 run({serviceWorker:sw},{protocol:'https:',search:'',origin:'https://play.example'},{readyState:'complete',hidden:false,getElementById:id=>id==='load'&&up?{}:null},{},{getItem:()=>null,setItem(){}},{getEntriesByType:()=>[]},()=>{},f=>{if(++steps===5)up=false;setImmediate(f);},()=>{});
 for(let i=0;i<40;i++)await new Promise(ok=>setImmediate(ok));assert.deepEqual(asked,[['sw.js',false]]);
});

test('a player who left before the files were kept: the next visit takes them from the browser’s own cache, not from the server',async()=>{
 const w=world();for(const f of all)w.own.set(HOME+f,ONE.files[f.split('?')[0]]);
 await w.visit('p2');assert.deepEqual(await load(w,'p2'),['a1','b1','c1']);assert.deepEqual(w.asked(),['files.json','ranch3d.html']);
 assert.equal(w.store.all.get('meadowlark-files-by-content-1').size,3);assert.ok(!w.store.all.has('meadowlark-moonlit-riding-20261010'),'the store of the worker before this one is not made again');
});
test('the same after an update: the browser’s old copy of a changed file is never used',async()=>{
 const w=world();for(const f of all)w.own.set(HOME+f,ONE.files[f.split('?')[0]]);w.server=TWO;
 await w.visit('p2');assert.deepEqual(await load(w,'p2',[...all,'assets/d.js']),['a2','b1','c1','d2']);assert.deepEqual(w.asked(),['assets/a.js','assets/d.js','files.json','ranch3d.html']);assert.deepEqual(w.messages,[]);
});
