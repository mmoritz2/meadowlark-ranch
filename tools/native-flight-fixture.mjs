/* The source horse's joints with his jump and gallop, without his skin: enough to test how he holds his legs. */
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as THREE from '../assets/vendor/three/build/three.module.js';
const at=f=>fileURLToPath(new URL('../'+f,import.meta.url)),SIZE={SCALAR:1,VEC3:3,VEC4:4},TYPE={5126:Float32Array,5122:Int16Array};
function open(file){
 const data=fs.readFileSync(at(file)),length=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+length)),bin=data.subarray(28+length);
 const read=i=>{const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T=TYPE[a.componentType],n=a.count*SIZE[a.type],start=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);const raw=new T(bin.buffer.slice(start,start+n*T.BYTES_PER_ELEMENT));return a.normalized?Float32Array.from(raw,x=>Math.max(-1,x/32767)):Float32Array.from(raw);};
 return {doc,read};
}
export function loadNativeHorseFixture(){
 const {doc}=open('review/native-trot-reference-kit/white/model.glb'),motion=open('assets/models/horse-motions/white-western.glb');
 const nodes=doc.nodes.map((n,i)=>{const o=new THREE.Bone();o.name=n.name||'node'+i;if(n.matrix)new THREE.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}return o;});
 doc.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>nodes[i].add(nodes[c])));const root=new THREE.Group();doc.scenes[doc.scene||0].nodes.forEach(i=>root.add(nodes[i]));root.updateMatrixWorld(true);
 const clip=name=>{const a=motion.doc.animations.find(x=>x.name===name);return new THREE.AnimationClip(name,-1,a.channels.map(c=>{
  const s=a.samplers[c.sampler],times=motion.read(s.input);let values=motion.read(s.output);if(s.interpolation==='CUBICSPLINE'){const w=values.length/times.length/3;values=Float32Array.from({length:times.length*w},(_,i)=>values[(Math.floor(i/w)*3+1)*w+i%w]);}
  const [path,Track]={rotation:['quaternion',THREE.QuaternionKeyframeTrack],translation:['position',THREE.VectorKeyframeTrack],scale:['scale',THREE.VectorKeyframeTrack]}[c.target.path];return new Track(motion.doc.nodes[c.target.node].name+'.'+path,times,values);}));};
 return {root,clips:{jump:clip('Target Native Jump'),gallopLeft:clip('Target Native Gallop Left'),gallopRight:clip('Target Native Gallop Right')},bone:n=>nodes.find(o=>new RegExp('^'+n+'_\\d+$').test(o.name))};
}
