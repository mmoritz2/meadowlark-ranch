// A body measured the quick way has the box three.js finds the slow way.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {eachPoint,surface,installQuickBounds} from '../assets/quick-bounds.mjs';
const near=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<t,a+' against '+b);
let seed=7;const r=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
function body({weights='float',mixed=false,morph=false}={}){
 const n=900,pos=new Float32Array(n*3).map(()=>r()*2-1),idx=new Uint8Array(n*4).map(()=>Math.floor(r()*6)),w=new Float32Array(n*4);for(let i=0;i<n;i++){const a=[r(),r(),r()*(i%3?1:0),0],s=a[0]+a[1]+a[2];for(let k=0;k<4;k++)w[i*4+k]=a[k]/s;}
 const g=new T.BufferGeometry();
 if(mixed){const d=new Float32Array(n*5);for(let i=0;i<n;i++)d.set([9,pos[i*3],pos[i*3+1],pos[i*3+2],9],i*5);g.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d,5),3,1));}else g.setAttribute('position',new T.BufferAttribute(pos,3));
 g.setAttribute('skinIndex',new T.BufferAttribute(idx,4));g.setAttribute('skinWeight',weights==='byte'?new T.BufferAttribute(new Uint8Array(w.map(v=>Math.round(v*255))),4,true):weights==='short'?new T.BufferAttribute(new Uint16Array(w.map(v=>Math.round(v*65535))),4,true):new T.BufferAttribute(w,4));
 if(morph){g.morphAttributes.position=[new T.BufferAttribute(new Float32Array(n*3).fill(.1),3)];g.morphTargetsRelative=true;}
 const bones=[];for(let i=0;i<6;i++){const b=new T.Bone();b.position.set(0,.3,.05*i);(bones[i-1]||{add(){}}).add(b);bones.push(b);}
 const top=new T.Group();top.position.set(3,1,-2);top.rotation.y=.7;top.scale.setScalar(1.3);const m=new T.SkinnedMesh(g,new T.MeshBasicMaterial());m.position.set(.2,0,.1);top.add(m,bones[0]);top.updateMatrixWorld(true);m.bind(new T.Skeleton(bones));
 bones.forEach((b,i)=>{b.rotation.set(r()*.6,r()*.6,r()*.6);b.scale.setScalar(1+i*.02);});top.position.x=5;top.updateMatrixWorld(true);if(morph)m.morphTargetInfluences=[.5];return m;
}
const KINDS=[{},{weights:'byte'},{weights:'short'},{mixed:true},{morph:true}],slow=KINDS.map(k=>{const m=body(k);m.computeBoundingBox();return {m,box:m.boundingBox.clone()};});
test('every point lies where three.js puts it, also through another space',()=>{
 for(const {m} of slow.slice(0,4)){const p=new T.Vector3(),into=m.matrixWorld.clone();let n=0;assert.equal(eachPoint(m,(x,y,z,i)=>{m.getVertexPosition(i,p);near(x,p.x);near(y,p.y);near(z,p.z);n++;}),true);assert.equal(n,900);
  surface(T,m,into,(x,y,z,i)=>{m.getVertexPosition(i,p);p.applyMatrix4(into);near(x,p.x);near(y,p.y);near(z,p.z);});}
});
test('a body that also changes its shape goes the old way',()=>{const {m}=slow[4];assert.equal(eachPoint(m,()=>assert.fail()),false);let n=0;surface(T,m,null,()=>n++);assert.equal(n,900);assert.equal(eachPoint(new T.Mesh(),()=>0),false);});
test('the box comes out the same once it is installed',()=>{
 installQuickBounds(T);installQuickBounds(T);
 for(const {m,box} of slow){const was=m.boundingBox;m.computeBoundingBox();assert.equal(m.boundingBox,was,'the same box, filled anew');for(const k of ['x','y','z']){near(m.boundingBox.min[k],box.min[k]);near(m.boundingBox.max[k],box.max[k]);}}
 const a=new T.Box3().setFromObject(slow[0].m.parent),b=slow[0].box.clone().applyMatrix4(slow[0].m.matrixWorld);for(const k of ['x','y','z']){near(a.min[k],b.min[k]);near(a.max[k],b.max[k]);}
});
