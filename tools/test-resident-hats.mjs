/* Nobody's hair may stick through a hat. Puts every resident's real hat on the real model (no browser, no textures)
   and looks for hair above the brim or outside the wool: a bun through the crown of a straw hat fails here. */
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createResidentProps} from '../assets/resident-props.js';
import {RESIDENT_CAST} from '../assets/resident-cast.js';
const DIR=new URL('../assets/models/residents/',import.meta.url),props=createResidentProps(THREE),still=new THREE.Matrix4();
function read(slug){
 const b=fs.readFileSync(new URL(slug+'.glb',DIR)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),A=j.meshes[0].primitives[0].attributes;
 const take=(i,T,c)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];return new T(Uint8Array.from(bin.subarray(v.byteOffset,v.byteOffset+a.count*c*T.BYTES_PER_ELEMENT)).buffer);};
 return {P:take(A.POSITION,Float32Array,3),U:take(A.TEXCOORD_0,Uint16Array,2),I:take(j.meshes[0].primitives[0].indices,Uint16Array,1),lods:j.extras.lods,hat:j.extras.hat};
}
export function hairThroughHat(cast,model=read(cast.avatar)){   // corners and middles of head and hair triangles outside the hat, over all detail levels
 const head=new THREE.Object3D();head.name='Head';props.dress({avatar:cast.avatar,hat:cast.hat},{hat:model.hat,world:new Map([['Head',still]])},{Head:head});head.updateMatrixWorld(true);
 let hat;head.traverse(o=>{if(o.isMesh)hat=o;});const box=new THREE.Box3().setFromObject(hat),mid=box.getCenter(new THREE.Vector3()),ray=new THREE.Raycaster(),brim=cast.hat[0]==='straw'||cast.hat[0]==='felt',seen=new Set(),out=[];
 const hits=(p,d,near=0,far=1)=>{ray.set(p,d);ray.near=near;ray.far=far;return ray.intersectObject(hat).length>0;},down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0),{P,U,I}=model;
 for(const [start,count] of model.lods)for(let t=start;t<start+count;t+=3){
  const v=[I[t],I[t+1],I[t+2]],u=U[v[0]*2]/65535;if(u>.4&&u<.8||v.every(i=>P[i*3+1]<box.min.y))continue;      // body
  const c=v.map(i=>new THREE.Vector3(P[i*3],P[i*3+1],P[i*3+2])),points=[...c,c[0].clone().add(c[1]).add(c[2]).multiplyScalar(1/3)];
  for(const p of points){
   const key=p.toArray().map(x=>x.toFixed(4)).join();if(p.y<box.min.y||seen.has(key))continue;seen.add(key);
   const inward=new THREE.Vector3(mid.x-p.x,0,mid.z-p.z),deep=inward.length();inward.normalize();
   if(hits(p,down,.006)&&!hits(p,up)||!brim&&hits(p,inward,.006,deep))out.push(p);   // on top of the hat, or outside the wool
  }}
 return out;
}
const done=new Set();                                      // a few single tips of hair may touch the straw from inside
for(const [id,cast] of Object.entries(RESIDENT_CAST)){
 if(!cast.hat)continue;const key=cast.avatar+cast.hat[0];if(done.has(key))continue;done.add(key);
 test(id+' has no hair through the '+cast.hat[0]+' hat',()=>{const out=hairThroughHat(cast),far=Math.max(0,...out.map(p=>p.y));assert(out.length<10,`${out.length} points of hair outside the hat, up to ${far.toFixed(3)} m high`);});
}
