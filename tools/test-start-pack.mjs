// The pack of the game's code: named after the page, made again before every ship, never used when it does not fit.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync,existsSync,symlinkSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import vm from 'node:vm';import {webcrypto} from 'node:crypto';
import {readPage,prepareSource,makeStartPack,checkStartPack} from './make-start-pack.mjs';
const root=new URL('../',import.meta.url).pathname,html=readFileSync(join(root,'ranch3d.html'),'utf8'),page=readPage(html);
// The page's own starter, run with a pretend document.
async function starter({protocol='https:',search='',arrives=true}={}){
 const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(t=>t.includes("getElementById('gameModule')"));assert.ok(code,'the page has its starter');
 const added=[],src={textContent:page.code,after:s=>{added.push(s);if(s.src)setTimeout(()=>{if(!arrives)s.on.error();},0);}};
 const context={location:{protocol,search},window:{},TextEncoder,Uint8Array,Array,setTimeout,crypto:webcrypto,document:{getElementById:id=>id==='gameModule'?src:null,querySelector:q=>{assert.equal(q,'script[type="importmap"]');return {textContent:page.map};},createElement:()=>({on:{},addEventListener(n,f){this.on[n]=f;}})}};
 vm.runInNewContext(code,context);for(let i=0,quiet=0,n=0;i<400&&quiet<10;i++){await new Promise(r=>setTimeout(r,10));quiet=added.length&&added.length===n?quiet+1:0;n=added.length;}return added; // a busy computer may take its time
}
test('the live page asks for the pack that carries the name of its own code',async()=>{
 const [a,b]=await starter();assert.equal(a.type,'module');assert.equal(a.src,'start/'+page.id+'.js');assert.equal(b,undefined);
});
test('no fitting pack: the single files start the game, once',async()=>{
 const added=await starter({arrives:false});assert.equal(added.length,2);assert.equal(added[1].textContent,page.code);assert.equal(added[1].src,undefined);
});
test('helpers on localhost always run the files in the folder',async()=>{
 const added=await starter({protocol:'http:'});assert.equal(added.length,1);assert.equal(added[0].textContent,page.code);
 assert.equal((await starter({protocol:'http:',search:'?pack'}))[0].src,'start/'+page.id+'.js');
});
test('addresses inside packed files stay what they were, and every put-together import is known',()=>{
 assert.equal(prepareSource("new URL('./x.bin',import.meta.url)",'./assets/a.js?v=1'),"new URL('./x.bin',__home(\"./assets/a.js?v=1\"))");
 for(const f of ['assets/pet-library.js','assets/pet-autorig.js','assets/features/pet-models.js'])assert.ok(!/import\([^)]*\+/.test(prepareSource(readFileSync(join(root,f),'utf8'),'./'+f).replace(/^\s*(\/\/|\*).*$/gm,'')),f);
});
test('the app can still put its own steps into the start, and does not carry the pack',()=>{
 const html=readFileSync(join(root,'ranch3d.html'),'utf8'),stage=readFileSync(join(root,'mobile/scripts/stage.mjs'),'utf8'),roots=JSON.parse(readFileSync(join(root,'mobile/runtime-assets.json'),'utf8')).roots;
 for(const name of ['runner','close']){const m=stage.match(new RegExp('^const '+name+"='(.*)';$",'m'));assert.ok(m,name);const text=m[1].replace(/\\n/g,'\n').replace(/\\'/g,"'");assert.equal(html.split(text).length,2,name);}
 assert.deepEqual(roots,['assets']);assert.equal(JSON.parse(readFileSync(join(root,'mobile/capacitor.config.json'),'utf8')).server.iosScheme,'capacitor');
});
const esbuild=process.env.ESBUILD||join(root,'mobile/node_modules/esbuild');
test('packing a small page: same modules, two stamps stay two modules, a change is noticed',{skip:existsSync(esbuild)?false:'esbuild is not installed here (npm ci --prefix mobile)'},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'start-pack-'));try{
  mkdirSync(join(dir,'assets'));mkdirSync(join(dir,'mobile/node_modules'),{recursive:true});symlinkSync(esbuild,join(dir,'mobile/node_modules/esbuild'));
  const write=(f,t)=>writeFileSync(join(dir,f),t);
  write('assets/count.js','export let n=0;export const more=()=>++n;');write('assets/a.js',"import {more} from './count.js?v=1';globalThis.said.push('a'+more(),new URL('./a.bin',import.meta.url).href);");write('assets/b.js',"import {more} from './count.js?v=old';globalThis.said.push('b'+more());");write('assets/late.js',"globalThis.said.push('late');");
  write('ranch3d.html','<script type="importmap">{"imports":{"thing":"./assets/a.js","./assets/count.js?v=old":"./assets/count.js?v=2"}}</script><script id="gameModule" type="text/plain">\nimport "thing";import "./assets/b.js";globalThis.said.push("page");await import("./assets/late.js");\n</script>');
  const pack=await makeStartPack(dir);assert.deepEqual(checkStartPack(dir),[]);assert.deepEqual(Object.keys(pack.inputs),['assets/a.js','assets/b.js','assets/count.js','assets/late.js']);
  globalThis.said=[];globalThis.document={baseURI:'https://play.example/ranch/'};globalThis.console;await import(join(dir,'start',pack.id+'.js').replaceAll('\\','/').replace(/^/,'file://'));
  assert.deepEqual(globalThis.said,['a1','https://play.example/ranch/assets/a.bin','b1','page','late']);
  write('assets/late.js',"globalThis.said.push('later');");assert.deepEqual(checkStartPack(dir),['changed after packing: assets/late.js']);
  // a part that was lost on the way is asked for under a new address, not under the one a browser may remember as lost
  mkdirSync(join(dir,'assets/features'));write('assets/pet-library.js','globalThis.said.push(new URL(import.meta.url).search);');
  write('assets/features/pet-models.js',"const REAL={again:0};globalThis.askPets=n=>{REAL.again=n;return import('../pet-library.js?v=pl4'+(REAL.again?'&again='+REAL.again:''));};");write('assets/late.js',"import './features/pet-models.js';");
  const second=await makeStartPack(dir),asks=second.files.map(f=>readFileSync(join(dir,'start',f),'utf8')).join('\n').match(/import\("\.\/part-[A-Z0-9]+\.js"\+\([^)]*\)\)/g);
  assert.equal(asks?.length,1);assert.deepEqual([0,1,2].map(n=>new Function('REAL','return '+asks[0].slice(7,-1))({again:n}).replace(/part-\w+/,'part')),['./part.js','./part.js?again=1','./part.js?again=2']);
  write('assets/b.js',"import(globalThis.name);");await assert.rejects(makeStartPack(dir),/put together at run time/);
 }finally{rmSync(dir,{recursive:true});}
});
