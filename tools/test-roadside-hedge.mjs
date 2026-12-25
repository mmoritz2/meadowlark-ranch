// The hedges along the lanes and in the yard, and the gazanias: they stand where they should, stay light, and never show twice.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {HEDGE,hedgeStretches,hedgeArrays,hedgeRecord,hedgeBush,hedgeNormalStep,createHedgeMaterial,installRoadsideHedges} from '../assets/roadside-hedge.mjs';
import {GAZANIA,gazaniaArrays,gazaniaCushions} from '../assets/gazania-cushion.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url)),ground=(x,z)=>10+x*.08-z*.05;
const lane=(n,x0=0,step=1.3)=>Array.from({length:n},(_,i)=>({...hedgeRecord({x:x0+i*step,z:4,tx:1,tz:0,nx:0,nz:1},1.7),rows:[i*2,i*2+1]}));
test('the pictures are the ones the note describes, small and with an outline',()=>{
 const dir='assets/models/world/hedge/',note=JSON.parse(read(dir+'manifest.json'));assert.match(note.licence,/CC0/);let bytes=0;
 for(const f of HEDGE.files){const b=read('assets/'+f.slice(2)),name=f.split('/').pop();bytes+=b.length;assert.equal(createHash('sha256').update(b).digest('hex'),note.files[name]);assert.equal(b.toString('latin1',8,12),'WEBP');}
 assert.ok(bytes<700e3,'small download '+bytes);
 const early=read('assets/early-files.mjs').toString();for(const f of HEDGE.files)assert.ok(early.includes(f.split('/').pop().replace('.webp','')),'fetched early');
});
test('a gap in the hedge stays a gap',()=>{
 const parts=hedgeStretches([...lane(5),...lane(4,20)]);assert.deepEqual(parts.map(p=>p.length),[5,4]);
 assert.ok(hedgeStretches(lane(60)).every(p=>p.length<=HEDGE.stretch));assert.deepEqual(hedgeStretches([]),[]);
});
test('it stands on the ground, as high as asked, and every number is sound',()=>{
 for(const list of [lane(8),[...lane(3),{...lane(1,4)[0],h:3.55,standard:true}],[hedgeBush({x:1,z:2,tx:1,tz:0,height:.6,radius:.6}),hedgeBush({x:2,z:2,tx:1,tz:0,height:1.5,radius:.7})]]){
  const a=hedgeArrays(list,ground),n=a.positions.length/3,most=Math.max(...list.map(r=>r.h));
  for(const k of['positions','normals','uvs','colors'])assert.ok(a[k].every(Number.isFinite),k);
  for(let i=0;i<n;i++){
   const x=a.positions[i*3]+a.middle[0],y=a.positions[i*3+1]+a.middle[1],z=a.positions[i*3+2]+a.middle[2],over=y-ground(x,z);assert.ok(over>-.75&&over<most+.45,'height '+over);
   assert.ok(Math.abs(Math.hypot(a.normals[i*3],a.normals[i*3+1],a.normals[i*3+2])-1)<1e-4);
   for(const t of[a.uvs[i*2],a.uvs[i*2+1]])assert.ok(t>=0&&t<=1);
   const near=Math.min(...list.map(r=>Math.hypot(x-r.x,z-r.z)));assert.ok(near<1.9,'stays by its plant '+near);
  }
  assert.equal(a.index.length,a.near+a.far);assert.ok(a.index.every(i=>i<n));assert.ok(a.far<a.near*.5||list.length<4,'light from afar');
 }
 assert.deepEqual(hedgeArrays(lane(3),ground).positions,hedgeArrays(lane(3),ground).positions,'the same every time');
});
test('a small bush has small shoots',()=>{
 const wide=h=>{const a=hedgeArrays([hedgeBush({x:0,z:0,tx:1,tz:0,height:h,radius:.6})],()=>0);let m=0;for(let i=0;i<a.positions.length;i+=3)m=Math.max(m,Math.hypot(a.positions[i],a.positions[i+2]));return m;};
 assert.ok(wide(.55)<wide(1.5)*.75);assert.ok(wide(.55)<1);
});
test('the snow is still laid on in the normal step, and a new three.js is noticed',()=>{
 const step=hedgeNormalStep(THREE.ShaderChunk.normal_fragment_maps+'\n/*SNOW*/');assert.ok(step.includes('/*SNOW*/')&&step.includes('hedgeLie')&&!step.includes('xyz * 2.0 - 1.0;\n\tmapN.xy *= normalScale'));
 assert.ok(step.indexOf('vNormal))<0.0')<step.indexOf('/*SNOW*/'),'the side is settled before the snow falls');assert.throws(()=>hedgeNormalStep('something else'));
 const m=createHedgeMaterial(THREE,{map:new THREE.Texture(),light:new THREE.Texture()}),lib=THREE.ShaderLib.standard,sh={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};m.onBeforeCompile(sh,{capabilities:{},getContext:()=>({getContextAttributes:()=>({antialias:true})})});
 for(const w of['hedgeOpen','hedgeFlat','vSeeLeaf','leafThrough'])assert.ok(sh.fragmentShader.includes(w),w);assert.ok(sh.uniforms.hedgeSway&&m.alphaTest>0);
});
test('the old cards go when the new hedge comes, and a cleared course stays clear',async()=>{
 const legacy=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial(),10),one=new THREE.Matrix4(),zero=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<10;i++)legacy.setMatrixAt(i,one);legacy.setMatrixAt(3,zero);
 const scene=new THREE.Scene(),ticks=[],camera=new THREE.PerspectiveCamera();camera.position.set(3,11,4);
 const h=await installRoadsideHedges({THREE,scene,legacy,records:lane(5),groundH:ground,camera,on:(_,f)=>ticks.push(f),load:async()=>new THREE.Texture()});
 assert.deepEqual([h.status,h.plants,h.skipped,h.stretches.length],['ready',4,1,2]);assert.equal(legacy.visible,false);
 const m=new THREE.Matrix4();for(let i=0;i<10;i++){legacy.getMatrixAt(i,m);assert.equal(m.determinant(),0,'half a plant does not stay');}
 assert.ok(h.stretches.every(s=>s.close));const near=h.triangles();camera.position.set(300,11,4);ticks[0](1,1);assert.ok(h.stretches.every(s=>!s.close)&&h.triangles()<near*.5);
 const more=h.plant([hedgeBush({x:40,z:0,tx:1,tz:0,height:.8,radius:.6})],new THREE.Group(),'garden');assert.equal(more.length,1);assert.equal(h.stretches.length,3);assert.equal(more[0].mesh.material,h.material);
});
test('every gazania is full of flowers and still cheap',()=>{
 for(let k=0;k<GAZANIA.kinds;k++){
  const a=gazaniaArrays(k),n=a.positions.length/3;assert.ok(a.index.length/3<420);assert.ok(a.index.every(i=>i<n));let top=0,wide=0;
  for(let i=0;i<n;i++){top=Math.max(top,a.positions[i*3+1]);wide=Math.max(wide,Math.hypot(a.positions[i*3],a.positions[i*3+2]));assert.ok(a.positions[i*3+1]>0);}
  assert.ok(top>.2&&top<.36,'a hand high '+top);assert.ok(wide>.22&&wide<.42,'width '+wide);for(const u of a.uvs)assert.ok(u>=0&&u<=1);
 }
 const made=gazaniaCushions(THREE,new THREE.MeshStandardMaterial({map:new THREE.Texture()}));assert.equal(made.length,GAZANIA.kinds);assert.ok(made.every(v=>v.mat===made[0].mat&&v.geo.attributes.color));
});
