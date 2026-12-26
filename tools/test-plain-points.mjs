// The quick ways of the 3D library (plainPoints in assets/vendor/three/build/three.module.js) against its own slow ones:
// every number the same to the last bit.  node --test tools/test-plain-points.mjs
import test from 'node:test';import assert from 'node:assert/strict';
const T=await import('../assets/vendor/three/build/three.module.js');
// An attribute with a reader of its own takes the slow way, everywhere.
class Slow extends T.BufferAttribute{getX(i){return super.getX(i);}}
let seed=7;const chance=()=>(seed=(seed*16807)%2147483647)/2147483647;
const numbers=(n,f=()=>(chance()-.5)*200)=>Float32Array.from({length:n},f);
const bits=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('hex');
const boxBits=g=>bits(Float64Array.from([...(g.boundingBox?[...g.boundingBox.min,...g.boundingBox.max]:[]),...(g.boundingSphere?[...g.boundingSphere.center,g.boundingSphere.radius]:[])]));
const quiet=f=>{const e=console.error;console.error=()=>{};try{return f();}finally{console.error=e;}};
function pair(list,{index=null,normals=true}={}){return [T.BufferAttribute,Slow].map(A=>{const g=new T.BufferGeometry();g.setAttribute('position',new A(list.slice(),3));if(normals)g.setAttribute('normal',new A(numbersLike(list),3));if(index)g.setIndex(new T.BufferAttribute(index.slice(),1));return g;});}
const numbersLike=list=>list.map((v,i)=>Math.sin(i*1.7+v*.01));
const same=(a,b,what)=>{for(const k of Object.keys(a.attributes))assert.equal(bits(a.attributes[k].array),bits(b.attributes[k].array),what+' '+k);assert.equal(boxBits(a),boxBits(b),what+' bounds');};
const matrix=()=>new T.Matrix4().compose(new T.Vector3(chance()*90,chance()*9,-chance()*90),new T.Quaternion(chance(),chance(),chance(),chance()).normalize(),new T.Vector3(.2+chance(),1+chance(),-.4-chance()));
test('moving, bounds and normals give the same bits',()=>{
 for(let round=0;round<30;round++){
  const n=3*(1+Math.floor(chance()*90)),list=numbers(n*3),index=round%2?Uint16Array.from({length:3*Math.floor(chance()*200)},()=>Math.floor(chance()*n)):null;
  const [a,b]=pair(list,{index});for(const g of [a,b])quiet(()=>{g.computeBoundingBox();g.computeBoundingSphere();});same(a,b,'bounds');
  const m=matrix();a.applyMatrix4(m);b.applyMatrix4(m);same(a,b,'moved');a.computeVertexNormals();b.computeVertexNormals();same(a,b,'normals');
  const [c,d]=pair(list,{index,normals:false});c.computeVertexNormals();d.setAttribute('normal',new Slow(new Float32Array(n*3),3));d.computeVertexNormals();same(c,d,'new normals');
  const far=new T.Matrix4().makePerspective(-1,1,1,-1,.1,50);a.attributes.position.applyMatrix4(far);b.attributes.position.applyMatrix4(far);same(a,b,'seen through a camera');
 }
});
test('odd shapes too: no points, not a number, the same corner twice, triangles without a size, corners that are not there',()=>{
 for(const [list,index] of [[new Float32Array(0),null],[Float32Array.from([1,2,3,NaN,5,6,7,8,9]),null],[Float32Array.from([1,2,3,4,5,6,7,8,9]),Uint16Array.from([0,0,1,2,2,2,0,1,2])],[Float32Array.from([1,2,3,4,5,6,7,8,9]),Uint16Array.from([0,1,9,0,1,2])],[Float32Array.from([-0,0,0,0,-0,0,0,0,-0]),null],[Float32Array.from([1,2,3,4,5,6,7,8,9,1,1,1]),null],[Float32Array.from([1,2,3,4,5,6,7,8,9]),Uint16Array.from([0,1,2,0])]]){
  const [a,b]=pair(list,{index});quiet(()=>{for(const g of [a,b]){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.applyMatrix4(matrixOf());}});same(a,b,[...list].join());
 }
});
const matrixOf=()=>new T.Matrix4().makeRotationY(.3).setPosition(1,2,3);
test('numbers of another kind keep their own way: short, normalized, among others',()=>{
 const short=new T.BufferGeometry();short.setAttribute('position',new T.BufferAttribute(Int16Array.from([0,0,0,100,0,0,0,100,0]),3));short.computeBoundingBox();assert.deepEqual([...short.boundingBox.max],[100,100,0]);
 const norm=new T.BufferAttribute(Int16Array.from([32767,0,0,0,32767,0,0,0,32767]),3,true),box=new T.Box3().setFromBufferAttribute(norm);assert.deepEqual([...box.max],[1,1,1]);
 const data=numbers(5*30),I=new T.InterleavedBuffer(data.slice(),5),g=new T.BufferGeometry();g.setAttribute('position',new T.InterleavedBufferAttribute(I,3,2));const flat=new T.BufferGeometry();flat.setAttribute('position',new Slow(Float32Array.from({length:90},(_,i)=>data[Math.floor(i/3)*5+2+i%3]),3));
 for(const q of [g,flat]){q.computeBoundingBox();q.computeBoundingSphere();q.computeVertexNormals();}assert.equal(boxBits(g),boxBits(flat));assert.equal(bits(g.attributes.normal.array),bits(flat.attributes.normal.array));assert.equal(bits(I.array),bits(data),'nothing written in between');
 const shift=new T.Matrix4().makeTranslation(1,2,3);g.applyMatrix4(shift);assert.equal(I.array[2],Math.fround(data[2]+1));assert.equal(I.array[0],data[0]);
});
test('a new list of instances stands at the origin, also when a subclass places them itself',()=>{
 const g=new T.BoxGeometry(),m=new T.InstancedMesh(g,null,5),q=new T.Matrix4();for(let i=0;i<5;i++){m.getMatrixAt(i,q);assert.ok(q.equals(new T.Matrix4()));}
 let asked=0;class Own extends T.InstancedMesh{setMatrixAt(i,x){asked++;super.setMatrixAt(i,x);}}new Own(g,null,4);assert.equal(asked,4);
});
