/* The game's own horse code without the game: builds the Akhal-Teke as the player gets him, in node, with tack and
 * reins, moves him, and measures. node tools/akhal/game.mjs [OUT.json] writes the standing horse and his tack for
 * tack.py to picture. No textures, no browser. */
import {register} from 'node:module';import {readFile,writeFile} from 'node:fs/promises';import {fileURLToPath,pathToFileURL} from 'node:url';import path from 'node:path';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),V=pathToFileURL(ROOT+'/assets/vendor/three/').href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return n('${V}build/three.module.js',c);if(s.startsWith('three/addons/'))return n('${V}examples/jsm/'+s.slice(13),c);const r=await n(s.split('?')[0],c);return r;}
export async function load(u,c,n){if(u.startsWith('file:')&&/\\.(js|mjs)$/.test(u)&&!u.includes('node_modules'))return n(u,{...c,format:'module'});return n(u,c);}`));
globalThis.location={search:'?body=akhal',href:'http://localhost/?body=akhal'};globalThis.self=globalThis;
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='createImageData'||k==='getImageData'?(a,b,c,d)=>{const w=c||a,h=d||b;return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};}:k==='measureText'?()=>({width:10}):/Gradient|Pattern/.test(k)?()=>({addColorStop(){}}):()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:()=>ctx,addEventListener(){}}),createElementNS:()=>{const on={};return {style:{},width:4,height:4,removeEventListener(){},addEventListener(k,f){on[k]=f;},set src(_){setTimeout(()=>on.load?.call(this,{}));}};},getElementById:()=>null};
globalThis.ProgressEvent??=class{};
const local=url=>fileURLToPath(new URL(String(url)).href.split('?')[0]);
globalThis.fetch=async url=>{const b=await readFile(local(url));return {ok:true,status:200,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
export const THREE=await import('three');
const {GLTFLoader:Real}=await import(V+'examples/jsm/loaders/GLTFLoader.js'),{clone}=await import(V+'examples/jsm/utils/SkeletonUtils.js');
class GLTFLoader{async loadAsync(url){const b=await readFile(local(url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n));delete j.textures;delete j.images;j.extensionsRequired=(j.extensionsRequired||[]).filter(e=>!/texture/.test(e));for(const m of j.materials||[]){delete m.normalTexture;delete m.pbrMetallicRoughness?.baseColorTexture;delete m.pbrMetallicRoughness?.metallicRoughnessTexture;}
 let t=Buffer.from(JSON.stringify(j));t=Buffer.concat([t,Buffer.alloc((4-t.length%4)%4,32)]);const bin=b.subarray(20+n),h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+t.length+bin.length,8);h.writeUInt32LE(t.length,12);h.write('JSON',16);const all=Buffer.concat([h,t,bin]);
 return new Promise((ok,no)=>new Real().parse(all.buffer.slice(all.byteOffset,all.byteOffset+all.byteLength),'',ok,no));}}
const A=pathToFileURL(ROOT+'/assets/').href;
const {createBreedLibrary}=await import(A+'breed-models.js'),hero=await import(A+'game-hero-horse.js'),{createTackCollection}=await import(A+'tack-collection-models.js'),{BASIC_RIDING_TACK}=await import(A+'basic-riding-tack.mjs'),{createNativeRiderBridge}=await import(A+'native-rider.js');
export async function build(key='akhal'){
 const lib=createBreedLibrary({THREE,GLTFLoader,clone});await lib.manifestReady;const asset=await lib.load(key),inst=lib.instantiate(asset);
 const scene=new THREE.Scene(),mount=new THREE.Group();scene.add(mount);mount.add(inst.scene);mount.updateMatrixWorld(true);hero.initGameHero(THREE,inst);
 const rider={sk:{},fitG:new THREE.Group(),handL:new THREE.Object3D(),handR:new THREE.Object3D()};
 const bridge=createNativeRiderBridge({THREE,scene,mount,rig:inst,rider,saddleProxy:null,collectionOwned:true}),contact=bridge.updateContacts(),s=contact.seat;
 rider.handL.position.set(-.09,s[1]+.22,s[2]+.34);rider.handR.position.set(.09,s[1]+.22,s[2]+.34);mount.add(rider.handL,rider.handR,rider.fitG);mount.updateMatrixWorld(true);
 const tack=createTackCollection({THREE,rig:inst,mount});tack.apply(BASIC_RIDING_TACK);
 return {lib,asset,inst,scene,mount,rider,bridge,contact,tack,hero};
}
/** Every drawn skinned part as points in the metres of the mount. */
export function points(mesh,mount){const p=new THREE.Vector3(),out=[];mesh.updateWorldMatrix(true,false);for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,p);out.push(...mount.worldToLocal(p.applyMatrix4(mesh.matrixWorld)).toArray());}return out;}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const g=await build(),{inst,hero:h,mount,bridge,tack}=g,p=inst.profile,parts=[];
 console.log('scale',p.fitScale.toFixed(4),'seat',g.contact.seat.map(v=>+v.toFixed(3)),'bare',bridge.barebackSeatLocal().toArray().map(v=>+v.toFixed(3)),'treads',g.contact.leftTread.map(v=>+v.toFixed(3)),g.contact.rightTread.map(v=>+v.toFixed(3)),'bits',g.contact.leftBit.map(v=>+v.toFixed(3)),g.contact.rightBit.map(v=>+v.toFixed(3)));
 console.log('fit',JSON.stringify(tack.stats?.fitProfile),'legs',JSON.stringify(tack.stats?.legFit),'tack',tack.stats?.triangles,'modes',inst.heroMotion.availableModes.join());
 for(const [speed,name]of [[0,'stand'],[1.8,'walk'],[4,'trot'],[7,'canter'],[13,'gallop']]){let s;for(let i=0;i<90;i++)s=h.tickGameHero(inst,speed,1/60,0);console.log(name,s.gait,'rate',inst.heroRate.toFixed(2),'phase',s.phase01.toFixed(2));}
 console.log('jump',h.startGameHeroJump(inst,{}));let top=0;for(let i=0;i<80;i++){h.tickGameHero(inst,8,1/60,0);top=Math.max(top,inst.heroJumpExtra);}console.log('jump height',top.toFixed(2),inst.heroMotion.mode);
 const frames=[];for(const [name,speed,ticks]of [['stand',0,200],['trot',3.6,100],['trot2',3.6,12],['canter',6.5,100],['canter2',6.5,8],['gallop',12,100],['gallop2',12,8]]){for(let i=0;i<ticks;i++)h.tickGameHero(inst,speed,1/60,0);tack.update(0,{});mount.updateMatrixWorld(true);bridge.setMode('saddled');bridge.setTackVisible(true);bridge.showReins(true);bridge.updateContacts();bridge.updateReins();
  const list=[];g.scene.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry.attributes.position)return;const m=Array.isArray(o.material)?o.material[0]:o.material;list.push({name:o.name,material:m?.name||'',color:m?.color?.toArray()||[.5,.5,.5],metal:m?.metalness||0,p:(o.isSkinnedMesh?points(o,mount):points({...o,updateWorldMatrix(){},matrixWorld:o.matrixWorld,geometry:o.geometry,getVertexPosition(i,v){return v.fromBufferAttribute(o.geometry.attributes.position,i);}},mount)).map(v=>+v.toFixed(5)),i:[...(o.geometry.index?.array||Array.from({length:o.geometry.attributes.position.count},(_,k)=>k))],uv:o.name==='AkhalBody'||/^Akhal/.test(o.name)?[...(o.geometry.attributes.uv?.array||[])]:null});});
  frames.push({name,parts:list});}
 if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(frames));
 for(const f of frames)console.log(f.name,f.parts.map(q=>q.name+':'+q.i.length/3).join(' '));
}
