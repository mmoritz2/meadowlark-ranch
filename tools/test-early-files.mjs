import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync,readdirSync} from 'node:fs';import {join} from 'node:path';
import {EARLY_FILES,askEarly} from '../assets/early-files.mjs';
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
