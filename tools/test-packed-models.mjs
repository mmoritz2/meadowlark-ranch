/* The packed copies of the big models: complete, up to date, and what comes out of them is the model again. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {PACK,packModel,readGlb,sha,sourceOf} from './pack-models.mjs';
import {packedAddress,unpackModel} from '../assets/packed-models.mjs';import {PACKED} from '../assets/packed-list.mjs';
const root=new URL('../',import.meta.url),buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
const N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},read={5120:['getInt8',1],5121:['getUint8',1],5122:['getInt16',2],5123:['getUint16',2],5125:['getUint32',4],5126:['getFloat32',4]};
test('every listed model has its packed copy, none is left over, and none is older than its model',()=>{
 assert.deepEqual(Object.keys(PACKED).sort(),[...PACK.models].sort());const there=new Set(readdirSync(new URL('assets/packed/',root)));
 for(const name of PACK.models){const at=packedAddress('./assets/models/'+name+'?v=1');assert.ok(existsSync(new URL(at,root)),at);there.delete(at.split('/').pop());const packed=readFileSync(new URL(at,root));assert.equal(sha(packed).slice(0,12),PACKED[name]);
  assert.equal(sha(packModel(sourceOf(name),{exact:PACK.exact.includes(name)}).packed).slice(0,12),PACKED[name],name+' has changed: run node tools/pack-models.mjs');}
 assert.deepEqual([...there],[]);
});
test('unpacked again: the same file, animals and people bit for bit, scenery to a hair\'s breadth',()=>{
 for(const name of PACK.models){const was=sourceOf(name),now=Buffer.from(unpackModel(buffer(readFileSync(new URL(packedAddress('assets/models/'+name),root)))));assert.equal(now.length,was.length,name);const {json,bin}=readGlb(was);
  if(PACK.exact.includes(name)||json.skins?.length){for(const [k,a] of json.accessors.entries())same(was,now,json,bin,a,0,name+' '+k);continue;}
  assert.ok(was.subarray(0,bin).equals(now.subarray(0,bin)));for(const i of json.images||[]){const v=json.bufferViews[i.bufferView],o=bin+(v.byteOffset||0);assert.ok(was.subarray(o,o+v.byteLength).equals(now.subarray(o,o+v.byteLength)),name+' picture');}
  let widest=0;const P=json.meshes.flatMap(m=>m.primitives);for(const p of P){const a=json.accessors[p.attributes.POSITION];for(let k=0;k<3;k++)widest=Math.max(widest,a.max[k]-a.min[k]);}
  for(const p of P)for(const [what,i] of [...Object.entries(p.attributes),['index',p.indices]])if(i!==undefined)same(was,now,json,bin,json.accessors[i],what==='POSITION'?widest/65534*.501+1e-6*widest:/NORMAL|TANGENT/.test(what)?.0011:/TEXCOORD/.test(what)?1/16000:0,name+' '+what);}
});
function same(was,now,json,bin,a,near,what){const v=json.bufferViews[a.bufferView];if(!v)return;const [get,size]=read[a.componentType],n=N[a.type],step=v.byteStride||size*n,o=bin+(v.byteOffset||0)+(a.byteOffset||0),A=new DataView(buffer(was)),B=new DataView(buffer(now));let worst=0;
 for(let i=0;i<a.count;i++)for(let k=0;k<n;k++){const at=o+i*step+k*size,d=Math.abs(A[get](at,true)-B[get](at,true));if(d>worst||d!==d)worst=d;}assert.ok(worst<=near,what+' is off by '+worst+', allowed '+near);}
test('points that lay on one another still do',()=>{
 const was=sourceOf('world/realism/tree_small_02.glb'),now=Buffer.from(unpackModel(buffer(packModel(was).packed))),{json,bin}=readGlb(was),first=new Map();let met=0;
 for(const m of json.meshes)for(const p of m.primitives){const a=json.accessors[p.attributes.POSITION],v=json.bufferViews[a.bufferView],step=v.byteStride||12;for(let i=0;i<a.count;i++){const o=bin+(v.byteOffset||0)+(a.byteOffset||0)+i*step,key=was.subarray(o,o+12).toString('hex'),is=now.subarray(o,o+12).toString('hex');if(first.has(key)){met++;assert.equal(first.get(key),is);}else first.set(key,is);}}assert.ok(met>1000);
});
test('addresses: only listed models, whatever stands around them; a plain model is handed through',()=>{
 const list={'world/a_b.glb':'0123456789ab'};
 assert.equal(packedAddress('https://x.y/g/assets/models/world/a_b.glb?v=2#q',list),'https://x.y/g/assets/packed/world-a_b-0123456789ab.bin');assert.equal(packedAddress('./assets/models/world/other.glb',list),null);assert.equal(packedAddress('blob:abc',list),null);assert.equal(packedAddress('assets/models/constructor',list),null);
 const plain=buffer(sourceOf('world/shrub_03.glb'));assert.equal(unpackModel(plain),plain);assert.throws(()=>{const p=packModel(sourceOf('world/shrub_03.glb')).packed;unpackModel(buffer(Buffer.concat([p,Buffer.alloc(4)])));},/does not fit/);
});
test('the loader takes the packed copy, and the model itself when the copy is missing or damaged',async()=>{
 const code=readFileSync(new URL('assets/vendor/three/examples/jsm/loaders/GLTFLoader.js',root),'utf8'),from=code.indexOf('const parse = function ( data ) {'),to=code.indexOf('else plain();',from)+13;assert.ok(from>0&&to>from);
 const run=files=>{const asked=[],got=[],errors=[],loader={load(u,ok,_,bad){asked.push(u);files[u]===undefined?bad(Error('404')):ok(files[u]);}},scope={parse:(d,_,ok)=>ok(d),manager:{itemEnd(){}}};
  new Function('scope','loader','url','resourcePath','onLoad','onProgress','_onError','packedAddress','unpackModel','console',code.slice(from,to))(scope,loader,'m.glb','',g=>got.push(g),null,e=>errors.push(e.message),u=>'p.bin',d=>{if(d==='broken')throw Error('x');return 'un'+d;},{warn(){}});return {asked,got,errors};};
 assert.deepEqual(run({'p.bin':'packed','m.glb':'plain'}),{asked:['p.bin'],got:['unpacked'],errors:[]});assert.deepEqual(run({'m.glb':'plain'}),{asked:['p.bin','m.glb'],got:['plain'],errors:[]});
 assert.deepEqual(run({'p.bin':'broken','m.glb':'plain'}).got,['plain']);assert.deepEqual(run({}).errors,['404']);
});
test('a packed model is only ever read by the loader, which unpacks it',()=>{
 const walk=d=>readdirSync(new URL(d,root),{withFileTypes:true}).flatMap(e=>e.isDirectory()?/^(vendor|models|textures|packed)$/.test(e.name)?[]:walk(d+e.name+'/'):/\.m?js$/.test(e.name)?[d+e.name]:[]);
 for(const file of [...walk('assets/'),'ranch3d.html','breeds.html','tack-studio.html']){if(/early-files|packed-/.test(file))continue;const code=readFileSync(new URL(file,root),'utf8');if(!code.includes('arrayBuffer('))continue;
  for(const name of PACK.models){const at=code.indexOf(name.split('/').pop());if(at>=0&&/fetch|Url=|URL=/.test(code.slice(Math.max(0,at-90),at+90)))assert.fail(file+' reads '+name+' itself: take it off the list in tools/pack-models.json');}}
});
