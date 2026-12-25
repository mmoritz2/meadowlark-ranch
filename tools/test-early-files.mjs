import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync,readdirSync} from 'node:fs';import {join} from 'node:path';
import {AHEAD_FILES,AHEAD_VIEWS,EARLY_FILES,askEarly,fetchAhead,pageAsks} from '../assets/early-files.mjs';
const root=new URL('../',import.meta.url).pathname,read=f=>readFileSync(join(root,f),'utf8');
test('every early file is there, and its address is the one the code will use (else it would be loaded twice)',()=>{
 const code=readdirSync(join(root,'assets')).filter(f=>/\.m?js$/.test(f)&&f!=='early-files.mjs').map(f=>read('assets/'+f)).join('\n')+read('ranch3d.html');
 for(const f of EARLY_FILES){const [path,q]=f.split('?');assert.ok(existsSync(join(root,path)),path);const name=path.split('/').at(-1);
  if(name.startsWith('ochre-arch')){assert.ok(code.includes("ochre-arch-model5.bin?v='+BINARY_SHA")&&code.includes(q.slice(2)),name);continue;}
  const base=name.replace(/\.(glb|webp)$/,'');
  assert.ok(code.includes(name+(q?'?'+q:'')+"'")||!q&&(code.includes("'"+base+"'")||code.includes("'"+base.replace(/_(diff|nor_gl|rough)$/,'')))||code.includes('bark_brown_02')&&name.startsWith('bark'),name);}
 assert.equal(new Set(EARLY_FILES).size,EARLY_FILES.length);
});
test('a returning player is not asked to fetch anything, and a missing file is no error',async()=>{
 const asked=[];assert.equal(await askEarly({kept:true,get:f=>asked.push(f)}),0);assert.equal(asked.length,0);
 assert.equal(await askEarly({files:['a','b','c'],kept:false,get:async f=>{asked.push(f);if(f==='b')throw Error('line');return {ok:f!=='c',arrayBuffer:async()=>0};}}),1);assert.deepEqual(asked,['a','b','c']);
});
test('what the worker fetches ahead is there, once, under the address the code uses',()=>{
 assert.equal(new Set(AHEAD_FILES).size,AHEAD_FILES.length);
 const code=readdirSync(join(root,'assets')).filter(f=>/\.m?js$/.test(f)&&f!=='early-files.mjs').map(f=>read('assets/'+f)).join('\n')+read('ranch3d.html');
 for(const f of [...AHEAD_FILES,AHEAD_VIEWS]){const [path,q]=f.split('?');assert.ok(existsSync(join(root,path)),path);if(q){const value=q.split('=')[1];assert.ok(code.includes(value)||value==='1',f+' is not an address the game asks for');}}
 const views=JSON.parse(read(AHEAD_VIEWS.split('?')[0]));for(const t of views.trees)for(const v of [t.views,t.normals]){assert.ok(existsSync(join(root,'assets/models/world/realism',v.file)),v.file);assert.match(v.sha256,/^[0-9a-f]{64}$/);}
});
test('only a first visit over the net starts the worker, and only once',()=>{
 const sent=[],make=()=>({postMessage:m=>sent.push(m)});
 assert.equal(fetchAhead({kept:true,base:'https://a.test/g/ranch3d.html',make}),false);assert.equal(fetchAhead({kept:false,base:'capacitor://localhost/ranch3d.html',make}),false);assert.equal(fetchAhead({kept:false,base:'https://a.test/g/ranch3d.html',make:()=>{throw Error('no workers');}}),false);
 pageAsks({agent:'Safari'});assert.equal(sent.length,0);
 assert.equal(fetchAhead({files:['./assets/x.glb?v=1'],kept:false,base:'https://a.test/g/ranch3d.html?a=1',make}),true);assert.equal(sent[0].files[0],'https://a.test/g/assets/x.glb?v=1');
 assert.equal(fetchAhead({kept:false,base:'https://a.test/g/ranch3d.html',make}),false);
 pageAsks({agent:'Mozilla/5.0 Chrome/140.0 Safari/537.36'});assert.equal(sent.length,1);pageAsks({agent:'Mozilla/5.0 Version/19.0 Safari/605.1'});assert.deepEqual(sent[1],{stop:true});
});
