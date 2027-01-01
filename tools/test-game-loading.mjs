import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=await readFile(new URL('../assets/game-loading.js',import.meta.url),'utf8');
function fixture({arriving,ranch}={}){
 let now=0,next,reloads=0,files=0;const flow={arriving};
 const nodes=Object.fromEntries(['load','loadTitle','loadpct','loadRetry','loadHelp','loadTake'].map(id=>[id,{hidden:true,textContent:'',classList:Object.assign(new Set(),{remove(c){this.delete(c);},contains(c){return this.has(c);}})}]));
 const document={visibilityState:'visible',getElementById:id=>nodes[id],addEventListener(){}};
 const copied=[],heard={},window={addEventListener:(kind,fn)=>{(heard[kind]??=[]).push(fn);}};
 vm.runInNewContext(source,{window,document,performance:{now:()=>now,...(arriving?{getEntriesByType:()=>({length:flow.arriving?++files:files})}:{})},location:{reload:()=>reloads++,origin:'https://ranch.test',pathname:'/ranch3d.html'},...(ranch?{localStorage:{getItem:k=>k==='starRanchFable_v1'?JSON.stringify(ranch):null},navigator:{clipboard:{writeText:async t=>{copied.push(t);}}},btoa,unescape}:{}),setTimeout:fn=>{next=fn;}});
 return {window,document,nodes,copied,set arriving(v){flow.arriving=v;},advance(ms,every=500){for(let n=0;n<ms;n+=every){now+=every;const tick=next;next=null;tick?.();}},get reloads(){return reloads;},hear(kind){for(const fn of heard[kind]||[])fn({});}};
}
test('slow imports remain loading, preserve their stage, and offer retry without claiming failure',()=>{
 const f=fixture();f.window.GameLoading.stage('Loading your horse…');f.advance(10000);
 assert.equal(f.nodes.loadpct.textContent,'Loading your horse…');assert(!f.nodes.load.classList.has('load-failed'));assert(f.nodes.loadRetry.hidden);
 f.advance(5000);assert(!f.nodes.loadRetry.hidden);assert(!f.nodes.load.classList.has('load-failed'));assert.equal(f.nodes.loadpct.textContent,'Loading your horse…');
 f.nodes.loadRetry.onclick();assert.equal(f.reloads,1);
 f.window.GameLoading.ready();assert(f.nodes.load.classList.has('load-ready'));assert.equal(f.nodes.loadpct.textContent,'Your horse is ready');
});
test('background time does not trigger slow-connection advice',()=>{
 const f=fixture();f.document.visibilityState='hidden';f.advance(60000);assert(f.nodes.loadRetry.hidden);
 f.document.visibilityState='visible';f.advance(14500);assert(f.nodes.loadRetry.hidden);f.advance(500);assert(!f.nodes.loadRetry.hidden);
});
test('a real model/import failure keeps a retry action and cannot be overwritten by late progress',()=>{
 const f=fixture();f.window.GameLoading.fail('Your horse could not finish loading.');f.window.GameLoading.stage('Loading');f.window.GameLoading.ready();f.advance(20000);
 assert(f.nodes.load.classList.has('load-failed'));assert(!f.nodes.load.classList.has('load-ready'));assert(!f.nodes.loadRetry.hidden);assert.match(f.nodes.loadpct.textContent,/could not finish/);
});


test('successful readiness clears obsolete slow-load advice and retry controls',()=>{
 const f=fixture();f.advance(15000);
 assert.equal(f.nodes.loadRetry.hidden,false);assert.equal(f.nodes.loadHelp.hidden,false);
 f.window.GameLoading.ready();
 assert.equal(f.nodes.loadRetry.hidden,true);assert.equal(f.nodes.loadHelp.hidden,true);assert.equal(f.nodes.loadHelp.textContent,'');
 f.advance(60000);assert.equal(f.nodes.loadRetry.hidden,true);assert.equal(f.nodes.loadHelp.hidden,true);
});
test('leaving a slow start says so, and a real error does not pass for one',()=>{
 for(const [what,slow] of [[()=>{},1],[f=>f.window.GameLoading.fail('No.'),0],[f=>f.hear('error'),0],[f=>f.hear('unhandledrejection'),0]]){
  const f=fixture();let told=0;f.window.GameLoading.slow=()=>told++;f.advance(15000);what(f);f.nodes.loadRetry.onclick();f.hear('pagehide');assert.equal(told,slow);
 }
 const f=fixture();f.hear('pagehide');                                             // before the game has said what to do
});
test('retry is not offered while files are still arriving, but it is when nothing moves or after a minute and a half',()=>{
 const f=fixture({arriving:true});f.advance(60000);assert(f.nodes.loadRetry.hidden,'files arrive: starting again would throw them away');
 f.arriving=false;f.advance(14500);assert(f.nodes.loadRetry.hidden);f.advance(1000);assert(!f.nodes.loadRetry.hidden);
 const g=fixture({arriving:true});g.advance(90500);assert(!g.nodes.loadRetry.hidden);
});
test('on a computer with too much to do it says so and does not ask to start again, until nothing has moved for a long time',()=>{
 const f=fixture({arriving:true});f.advance(120000,4000);assert.match(f.nodes.loadHelp.textContent,/very busy/);assert.equal(f.nodes.loadHelp.hidden,false);assert(f.nodes.loadRetry.hidden,'starting again would only take longer');
 f.arriving=false;f.advance(400000,4000);assert(!f.nodes.loadRetry.hidden);
 const g=fixture({arriving:true});g.advance(12000,700);assert(g.nodes.loadHelp.hidden,'a few late calls are nothing to speak of');
});
test('a page script that ended half way is told apart from a slow one, soon',()=>{
 const f=fixture();f.window.__gameModuleRan=true;f.hear('error');f.advance(4500);assert(f.nodes.loadRetry.hidden);f.advance(1000);assert(!f.nodes.loadRetry.hidden);assert.match(f.nodes.loadHelp.textContent,/did not arrive/);assert(!f.nodes.load.classList.has('load-failed'));
 const g=fixture();g.window.__gameModuleRan=g.window.__gameModuleDone=true;g.hear('error');g.advance(10000);assert(g.nodes.loadRetry.hidden,'an error in one corner of a ranch that is all there');
 const page=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');assert.match(page,/\nwindow\.__gameModuleDone=true;[^\n]*\n<\/script>\n<script>\n\(\(\)=>\{\n const src=/,'the last line of the page script');
});
test('a browser that gives no 3D pictures is named as the reason, with what helps',()=>{
 const f=fixture();f.window.GameLoading.noPictures();f.advance(120000);
 assert(f.nodes.load.classList.has('load-failed'));assert.match(f.nodes.loadpct.textContent,/3D/);assert.match(f.nodes.loadHelp.textContent,/restart the device.*new ranch/);assert(!f.nodes.loadRetry.hidden);
});
test('a browser without 3D pictures gives the ranch along to another one, as a link the game understands',async()=>{
 const {readSaveCode}=await import('../assets/safe-import.mjs'),ranch={v:3,coins:21644,ww:[1,2],horses:[{id:1,name:'Gänseblümchen'}]};
 const f=fixture({ranch});assert(f.nodes.loadTake.hidden);f.window.GameLoading.noPictures();assert(!f.nodes.loadTake.hidden);assert.match(f.nodes.loadHelp.textContent,/Restarting the device.*take your ranch along/);
 f.nodes.loadTake.onclick();await new Promise(r=>setTimeout(r,5));assert.equal(f.copied.length,1);assert.match(f.nodes.loadHelp.textContent,/copied.*another browser/);
 const [page,code]=f.copied[0].split('#import=');assert.equal(page,'https://ranch.test/ranch3d.html');
 const got=readSaveCode(decodeURIComponent(code));assert.equal(got.horses[0].name,'Gänseblümchen');assert.equal(got.coins,21644);assert.equal(got.ww,undefined);
 const empty=fixture();empty.window.GameLoading.noPictures();assert(empty.nodes.loadTake.hidden,'no ranch here, nothing to take along');
 const other=fixture({ranch});other.window.GameLoading.fail('No connection');assert(other.nodes.loadTake.hidden);
});
