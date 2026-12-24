/* The little one without a browser: the game's own horse library, bodies, bones and clips, run by node. Pictures are
 * left out, everything that moves is real. Used by the tests and by poses.mjs, which draws what comes out of it. */
import fs from 'node:fs';
import path from 'node:path';
import module from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const three=pathToFileURL(path.join(ROOT,'assets/vendor/three/build/three.module.js')).href;
module.register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(three)},shortCircuit:true}:n(s,c);}`));
const REAL=await import(three),{GLTFLoader:Loader}=await import(pathToFileURL(path.join(ROOT,'assets/vendor/three/examples/jsm/loaders/GLTFLoader.js')).href),{clone}=await import(pathToFileURL(path.join(ROOT,'assets/vendor/three/examples/jsm/utils/SkeletonUtils.js')).href);
const plain=()=>{const t=new REAL.DataTexture(new Uint8Array([200,200,200,255]),1,1);t.needsUpdate=true;return t;};
class NoPictures{constructor(){}setCrossOrigin(){return this;}setPath(){return this;}load(u,ok){const t=plain();queueMicrotask(()=>ok?.(t));return t;}loadAsync(){return Promise.resolve(plain());}}
export const THREE={...REAL,TextureLoader:NoPictures,ImageLoader:NoPictures,ImageBitmapLoader:NoPictures};
const web=globalThis.fetch;
globalThis.fetch=async(input,o)=>{const u=String(input?.url||input);if(!u.startsWith('file:'))return web(input,o);try{return new Response(fs.readFileSync(fileURLToPath(u.split('?')[0])),{status:200});}catch(e){return new Response('',{status:404});}};
globalThis.self??=globalThis;
function withoutPictures(file){
 const b=fs.readFileSync(file),n=b.readUInt32LE(12),d=JSON.parse(b.subarray(20,20+n)),rest=b.subarray(20+n);
 const strip=o=>{if(!o||typeof o!=='object')return;for(const k of Object.keys(o)){if(/Texture$/.test(k)||k==='extensions')delete o[k];else strip(o[k]);}};
 strip(d.materials);delete d.images;delete d.textures;delete d.samplers;d.extensionsUsed=[];delete d.extensionsRequired;
 let j=Buffer.from(JSON.stringify(d));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);
 const head=Buffer.alloc(20);head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(20+j.length+rest.length,8);head.writeUInt32LE(j.length,12);head.write('JSON',16);
 const all=Buffer.concat([head,j,rest]);return all.buffer.slice(all.byteOffset,all.byteOffset+all.length);
}
class FileLoader{loadAsync(href){return new Promise((ok,no)=>new Loader().parse(withoutPictures(fileURLToPath(href.split('?')[0])),'',ok,no));}}
const asset=f=>import(pathToFileURL(path.join(ROOT,'assets',f)).href);
export {asset as game};
const {createBreedLibrary}=await asset('breed-models.js');
export const library=createBreedLibrary({THREE,GLTFLoader:FileLoader,clone});
/** One finished horse as the game would stand it in the meadow. */
export async function horse(key){const a=await library.load(key);return library.instantiate(a);}
/** Everything that is to be seen of her as triangles in metres: [{name,position,index,color?}] */
export function skinned(root,{only=null}={}){
 const out=[],p=new REAL.Vector3();root.updateWorldMatrix(true,true);
 root.traverse(o=>{let v=o;while(v){if(!v.visible)return;v=v.parent;}if(!o.isMesh||only&&!only(o))return;const g=o.geometry,n=g.attributes.position.count;
  if(o.isInstancedMesh){const pos=[],idx=[],m=new REAL.Matrix4(),src=g.index?[...g.index.array]:Array.from({length:n},(_,i)=>i);for(let k=0;k<o.count;k++){o.getMatrixAt(k,m);m.premultiply(o.matrixWorld);const b=pos.length/3;for(let i=0;i<n;i++){p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m);pos.push(p.x,p.y,p.z);}for(const i of src)idx.push(i+b);}out.push({name:o.name||'instances',position:Float32Array.from(pos),index:Uint32Array.from(idx)});return;}
  if(o.isSkinnedMesh)o.skeleton.update();const pos=new Float32Array(n*3);for(let i=0;i<n;i++){o.getVertexPosition(i,p);p.applyMatrix4(o.matrixWorld);p.toArray(pos,i*3);}
  const count=g.drawRange.count===Infinity?undefined:g.drawRange.count,idx=g.index?Uint32Array.from(g.index.array.subarray(0,count)):Uint32Array.from({length:n},(_,i)=>i);out.push({name:o.name||String(n),count:n,position:pos,index:idx});});
 return out;
}
/** Collects frames for draw.py. */
export function film(file){
 const parts=[];return {shot(title,root,view,only=null){const list=skinned(root,{only}),meshes=list.map(m=>({name:m.name,vertices:m.position.length/3,triangles:Math.floor(m.index.length/3)}));
   parts.push(Buffer.from(JSON.stringify({title,view:{turn:-90,scale:300,at:[0,.55,0],...view},meshes})+'\n'));for(let i=0;i<list.length;i++){const m=list[i];parts.push(Buffer.from(m.position.buffer,m.position.byteOffset,m.position.byteLength));const t=m.index.subarray(0,meshes[i].triangles*3);parts.push(Buffer.from(t.buffer,t.byteOffset,t.byteLength));}},
  save(){fs.writeFileSync(file,Buffer.concat(parts));}};
}
