/* The hand-shaped horses: files match the manifest, counts stay what the rest of the
 * game expects, borrowed bodies stay plain, and the carriage never drifts. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {nativeLookProfiles,createNativeHorseCarriage,applyNativeHorseLook,CARRIAGE_SHARE} from '../assets/native-horse-look.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),ASSETS=path.join(ROOT,'assets'),read=f=>fs.readFileSync(path.join(ASSETS,f)),looks=JSON.parse(read('models/horse-look/manifest.json'));
const KEYS=['black','grey','bay-sporthorse'],COUNTS={0:16159,1:2028,2:23514,3:13895,4:5092},SOURCE_HAIR_TRIANGLES=26588,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const buffer=row=>{const b=read(row.file);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
test('every file is the one the manifest names',()=>{
 assert.deepEqual(Object.keys(looks.breeds).sort(),[...KEYS].sort());let total=0;
 for(const row of [looks.strands,looks.neutral,...KEYS.flatMap(k=>[looks.breeds[k],looks.breeds[k].coat,looks.breeds[k].relief])]){const b=read(row.file);total+=b.length;assert.equal(sha(b),row.sha256,row.file);}
 assert.ok(total<8e6,'three horses stay under 8 MB, got '+total);
});
test('vertex counts, triangles and weights fit the horse they are made for',()=>{
 for(const key of KEYS){const look=looks.breeds[key],bin=buffer(look),g=look.groom;
  for(const m of look.meshes){assert.equal(m.vertexCount,COUNTS[m.meshIndex]);assert.equal(m.positionDelta.count,m.vertexCount*3);assert.equal(m.normalDelta.count,m.vertexCount*3);}
  assert.equal(g.vertexCount,COUNTS[2]);assert.ok(g.index.count/3<=SOURCE_HAIR_TRIANGLES,key+' hair costs no more than before');
  const index=new Uint16Array(bin,g.index.byteOffset,g.index.count),used=new Uint8Array(g.vertexCount);for(const i of index)used[i]=1;assert.ok(used.every(Boolean),key+' has no loose hair vertex');
  const w=new Uint16Array(bin,g.weights.byteOffset,g.weights.count),j=new Uint16Array(bin,g.joints.byteOffset,g.joints.count);
  for(let i=0;i<g.vertexCount;i++){const s=w[i*4]+w[i*4+1]+w[i*4+2]+w[i*4+3];assert.ok(Math.abs(s-65535)<=3);for(let k=0;k<4;k++)assert.ok(j[i*4+k]<677);}
  // Locks and lashes tile the vertices exactly once.
  const locks=new Uint16Array(bin,g.locks.byteOffset,g.locks.count);let at=0;for(let i=0;i<locks.length;i+=4){assert.equal(locks[i],at);at+=locks[i+1];assert.equal(locks[i+1]%locks[i+2],0);}
  assert.equal(at,g.lash[0]);assert.equal(at+g.lash[1],g.vertexCount);
 }
});
test('only the breed itself gets its look',()=>{
 const breeds=Object.fromEntries(['black','grey','bay-sporthorse','fjord'].map(k=>[k,{id:k,nativeRoster:true,nativeVariant:{id:k,meshes:[],groom:{equestrian:true}},nativeSourceSeat:[0,0,0]}])),before={...breeds},plain=nativeLookProfiles(breeds,looks);
 for(const k of KEYS){assert.ok(breeds[k].nativeLook);assert.equal(breeds[k].nativeVariant.groom,null);assert.equal(plain.get(k),before[k]);assert.ok(!before[k].nativeLook);}
 assert.equal(breeds.fjord,before.fjord);assert.equal(nativeLookProfiles({},null).size,0);
});
test('hair replacement keeps the exact topology and its own lock list',()=>{
 for(const key of KEYS){const look=looks.breeds[key],scene=new THREE.Group(),mesh=n=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const m=new THREE.SkinnedMesh(g,new THREE.MeshPhysicalMaterial());scene.add(m);return m;};
  const body=mesh(COUNTS[0]),hair=mesh(COUNTS[2]),relief=new THREE.Texture(),strands=new THREE.Texture();
  applyNativeHorseLook({THREE,gltf:{scene},spec:{id:key,bodyVertexCount:COUNTS[0],hairVertexCount:COUNTS[2],nativeVariant:look,nativeLook:look},binary:buffer(look),pictures:[relief,strands]});
  const a=hair.geometry.attributes;assert.equal(body.material.normalMap,relief);assert.equal(hair.material.map,strands);assert.equal(a.position.count,COUNTS[2]);assert.ok(a.skinWeight.array instanceof Float32Array&&!a.skinWeight.normalized);
  assert.equal(a.tangent.count,COUNTS[2]);assert.equal(hair.geometry.userData.nativeRidingSourceRoots.length,look.groom.locks.count/4);assert.ok(Array.from(a.position.array).every(Number.isFinite));
 }
});
test('shoulder skin gets its softer weights without touching the shared source',()=>{
 for(const key of KEYS){const look=looks.breeds[key],bin=buffer(look),g=new THREE.BufferGeometry(),scene=new THREE.Group(),hg=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(COUNTS[0]*3),3));
  const J=new THREE.BufferAttribute(new Uint16Array(COUNTS[0]*4),4),W=new THREE.BufferAttribute(new Float32Array(COUNTS[0]*4).map((_,i)=>i%4?0:1),4);g.setAttribute('skinIndex',J);g.setAttribute('skinWeight',W);hg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(COUNTS[2]*3),3));
  scene.add(new THREE.SkinnedMesh(g,new THREE.MeshPhysicalMaterial()),new THREE.SkinnedMesh(hg,new THREE.MeshPhysicalMaterial()));
  applyNativeHorseLook({THREE,gltf:{scene},spec:{id:key,bodyVertexCount:COUNTS[0],hairVertexCount:COUNTS[2],nativeVariant:look,nativeLook:look},binary:bin,pictures:[new THREE.Texture(),new THREE.Texture()]});
  const ids=new Uint16Array(bin,look.skin.vertices.byteOffset,look.skin.vertices.count),w=g.attributes.skinWeight,j=g.attributes.skinIndex;assert.ok(ids.length>500&&ids.length<4000);assert.notEqual(w,W);assert.ok(W.array.every((v,i)=>v===(i%4?0:1)));
  for(const i of ids){let s=0;for(let k=0;k<4;k++){s+=w.getComponent(i,k);assert.ok(j.getComponent(i,k)<677);}assert.ok(Math.abs(s-1)<1e-5);}
 }
});
test('the carriage lies on top of a clip and leaves it exactly as it was',()=>{
 const root=new THREE.Group();let parent=root;const names=Object.keys(looks.breeds.black.carriage),bones=names.map((n,i)=>{const b=new THREE.Bone();b.name=n;b.position.y=.2;b.quaternion.setFromEuler(new THREE.Euler(.1*i,.05,.02*i));parent.add(b);parent=b;return b;});
 const carriage=createNativeHorseCarriage({THREE,root,profile:{nativeLook:{carriage:looks.breeds.black.carriage}}}),before=bones.map(b=>b.quaternion.clone()),tip=()=>{root.updateMatrixWorld(true);return bones.at(-1).getWorldPosition(new THREE.Vector3());},low=tip();
 for(let i=0;i<500;i++){carriage.beforePose();carriage.afterPose(1);}
 assert.ok(tip().distanceTo(low)>.005);assert.ok(Math.abs(tip().x-low.x)<.03,'the neck is raised, not turned aside');carriage.beforePose();
 bones.forEach((b,i)=>assert.ok(b.quaternion.equals(before[i])));
 carriage.afterPose(0);assert.equal(carriage.share,0);bones.forEach((b,i)=>assert.ok(b.quaternion.equals(before[i])));
 for(const v of Object.values(CARRIAGE_SHARE))assert.ok(v>0&&v<=1);assert.equal(createNativeHorseCarriage({THREE,root,profile:{}}),null);
});
