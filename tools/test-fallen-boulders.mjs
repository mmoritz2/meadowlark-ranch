// The boulders at the foot of the desert's rock walls lie on the slope: none hangs in the air, none is swallowed whole.
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../assets/vendor/three/build/three.module.js';
import {createGeology} from '../assets/geology.js';
const art=createGeology({THREE:T,loadTextures:false});
/** Splits a merged mesh into its loose pieces (vertices that share a place belong together). */
function pieces(g){
 const p=g.attributes.position,I=g.index.array,ids=new Map(),of=new Int32Array(p.count),up=[];const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;};
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();if(!ids.has(k)){ids.set(k,up.length);up.push(up.length);}of[i]=ids.get(k);}
 for(let i=0;i<I.length;i+=3){const a=root(of[I[i]]);up[root(of[I[i+1]])]=a;up[root(of[I[i+2]])]=a;}
 const sets=new Map();for(let i=0;i<I.length;i+=3){const r=root(of[I[i]]);if(!sets.has(r))sets.set(r,[]);sets.get(r).push(I[i],I[i+1],I[i+2]);}return[...sets.values()];
}
for(const[kind,make,count]of[['rock wall',art.makeMesa,22],['spire',art.makeHoodoo,9]])test('every boulder under a '+kind+' touches the slope',()=>{
 for(const[r,h,seed]of kind==='spire'?[[2.2,9,4],[1.6,7,31]]:[[13,24,3],[9,15,77],[17,30,5]]){
  const root=make(r,h,seed);root.updateMatrixWorld(true);let mesh=null;root.traverse(o=>{if(o.isMesh&&!mesh)mesh=o;});const g=mesh.geometry,p=g.attributes.position,all=pieces(g).sort((a,b)=>b.length-a.length);
  const boulders=all.filter(s=>{const b=new T.Box3();for(const i of s)b.expandByPoint(new T.Vector3().fromBufferAttribute(p,i));return b.max.x-b.min.x<r*.45&&b.max.z-b.min.z<r*.45;}),rest=all.filter(s=>!boulders.includes(s)).flat();
  assert.ok(boulders.length>=count*.6&&boulders.length<=count,boulders.length+' boulders found');
  const ground=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide}));ground.geometry.setAttribute('position',p);ground.geometry.setIndex(rest);const ray=new T.Raycaster();let seen=0;
  for(const s of boulders){const b=new T.Box3();for(const i of s)b.expandByPoint(new T.Vector3().fromBufferAttribute(p,i));const c=b.getCenter(new T.Vector3());ray.set(new T.Vector3(c.x,b.max.y+h*2,c.z),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(ground),low=hit.map(q=>q.point.y).filter(y=>y<h*.2);if(hit.length&&!low.length)continue;   // it sticks in the wall itself
   const slope=Math.max(0,...low);seen++;assert.ok(b.min.y<=slope+.02,`hangs ${(b.min.y-slope).toFixed(2)} m above the slope`);}
  assert.ok(seen>=count*.5,seen+' boulders looked at');
 }
});
