// node --test tools/test-packed-solid-parts.mjs : the packed boxes answer exactly as the lists they replaced (kept here).
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {createSolidWorld,circleContact} from '../assets/solid-collisions.js';
import {rowContact} from '../assets/packed-solid-parts.mjs';
const hull=points=>{points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const half=p=>{const h=[];for(const v of p){while(h.length>=2&&cross(h.at(-2),h.at(-1),v)<=1e-8)h.pop();h.push(v);}return h;};return half(points).slice(0,-1).concat(half(points.slice().reverse()).slice(0,-1));};
function oldWorld(cellSize=12){
 const cells=new Map(),owners=new Map(),v=new T.Vector3(),m=new T.Matrix4();let count=0;const key=(x,z)=>x+','+z;
 const keysFor=b=>{const keys=[];for(let x=Math.floor(b.minX/cellSize);x<=Math.floor(b.maxX/cellSize);x++)for(let z=Math.floor(b.minZ/cellSize);z<=Math.floor(b.maxZ/cellSize);z++)keys.push(key(x,z));return keys;};
 function unregister(root){const entries=owners.get(root);if(!entries)return;for(const e of entries){for(const k of e.keys){const set=cells.get(k);set?.delete(e);if(!set?.size)cells.delete(k);}count--;}owners.delete(root);}
 function register(root){
  unregister(root);root.updateWorldMatrix(true,true);const entries=[];
  function add(owner,part){
   m.fromArray(part.matrix).premultiply(owner.matrixWorld);const pts=[];let minY=Infinity,maxY=-Infinity;
   for(const x of[part.min[0],part.max[0]])for(const y of[part.min[1],part.max[1]])for(const z of[part.min[2],part.max[2]]){v.set(x,y,z).applyMatrix4(m);pts.push([v.x,v.z]);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);}
   const poly=hull(pts);if(poly.length<3||maxY-minY<.02)return;
   const e={owner,root,registeredParent:root.parent,poly,minY,maxY,minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minZ:Math.min(...pts.map(p=>p[1])),maxZ:Math.max(...pts.map(p=>p[1]))};
   if(e.maxX-e.minX>120||e.maxZ-e.minZ>120)return;e.keys=keysFor(e);for(const k of e.keys){if(!cells.has(k))cells.set(k,new Set());cells.get(k).add(e);}entries.push(e);count++;
  }
  const visit=o=>{if(!o.visible||o.userData.collisionIgnore||o.userData.walkable)return;if(o.userData.solidParts)for(const p of o.userData.solidParts)add(o,p);for(const c of o.children)visit(c);};visit(root);owners.set(root,entries);return entries.length;
 }
 function nearby(x,z,r){const set=new Set();for(const k of keysFor({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r}))for(const e of cells.get(k)||[])set.add(e);return set;}
 function active(e){if(e.registeredParent&&!e.root.parent&&!e.root.userData.collisionBatched)return false;for(let o=e.owner;o;o=o.parent){if(!o.visible)return false;if(o===e.root)break;}return true;}
 function resolve(position,{bottom,top,radius=.55}={}){let contacts=0;for(let pass=0;pass<4;pass++){let changed=false;for(const e of nearby(position.x,position.z,radius)){if(!active(e)||bottom>=e.maxY-.035||top<=e.minY+.025)continue;const hit=circleContact(e.poly,position.x,position.z,radius);if(!hit)continue;position.x+=hit.x;position.z+=hit.z;contacts++;changed=true;}if(!changed)break;}return contacts;}
 function limitVertical(x,z,from,to,height,radius=.5){let result=to;for(const e of nearby(x,z,radius)){if(!active(e)||!circleContact(e.poly,x,z,radius))continue;if(to<from&&from>=e.maxY-.05&&result<e.maxY)result=e.maxY;if(to>from&&from+height<=e.minY+.05&&result+height>e.minY)result=e.minY-height;}return result;}
 return{register,unregister,resolve,limitVertical,refresh(){for(const [root,parts] of [...owners]){if(parts[0]?.registeredParent&&!root.parent&&!root.userData.collisionBatched)unregister(root);else register(root);}},hasParts:root=>(owners.get(root)?.length||0)>0,stats:()=>({parts:count,owners:owners.size,cells:cells.size})};
}
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},span=(a,b)=>a+(b-a)*rnd();
function part(tilt){const m=new T.Matrix4().compose(new T.Vector3(span(-9,9),span(-1,4),span(-9,9)),new T.Quaternion().setFromEuler(new T.Euler(tilt?span(-1,1):0,rnd()<.3?0:span(-3,3),tilt?span(-1,1):0)),new T.Vector3(span(.4,2),span(.4,2),span(.4,2))),s=[span(.02,2),span(.005,2),span(.02,3)];return{min:s.map(v=>-v),max:s,matrix:m.toArray()};}
const scene=new T.Scene();
function model(n){const root=new T.Group();root.position.set(span(-60,60),span(-1,1),span(-60,60));root.rotation.y=span(-3,3);root.userData.solidParts=Array.from({length:n},()=>part(rnd()<.6));const child=new T.Group();child.position.set(1,0,2);child.userData.solidParts=Array.from({length:n>>1},()=>part(false));root.add(child);scene.add(root);return root;}
test('a circle against a row of numbers is a circle against a list of points',()=>{for(let i=0;i<4000;i++){const p=[[0,0],[span(1,4),span(-.5,.5)],[span(2,5),span(2,4)],[span(-1,.5),span(2,4)]],x=span(-3,7),z=span(-3,7),r=span(.1,1.2);assert.deepEqual(rowContact(Float64Array.from([9,9,...p.flat()]),2,10,x,z,r),circleContact(p,x,z,r));}});
test('same pushes, same limits, same order: while things are added, moved, hidden and taken away',()=>{
 const old=oldWorld(),now=createSolidWorld({THREE:T}),roots=Array.from({length:22},()=>model(4+Math.floor(rnd()*40)));let hits=0,limits=0;
 const ask=()=>{assert.deepEqual(now.stats(),old.stats());for(let i=0;i<1500;i++){const near=roots[Math.floor(rnd()*roots.length)].position,x=near.x+span(-11,11),z=near.z+span(-11,11),bottom=span(-1,4),o={bottom,top:bottom+span(.4,2),radius:span(.2,1.4)},a={x,y:0,z},b={x,y:0,z},n=old.resolve(a,o);assert.equal(now.resolve(b,o),n);assert.deepEqual(b,a);hits+=n;
  const from=span(-1,6),to=span(-1,6),l=old.limitVertical(x,z,from,to,1.7,o.radius);assert.equal(now.limitVertical(x,z,from,to,1.7,o.radius),l);limits+=l!==to;}};
 for(const r of roots)assert.equal(now.register(r),old.register(r));ask();
 for(const r of roots.slice(0,6)){r.position.x+=span(-9,9);r.rotation.y+=1;old.register(r);now.register(r);}ask();
 roots[7].visible=false;roots[8].children[0].visible=false;ask();
 roots[9].removeFromParent();roots[10].removeFromParent();roots[10].userData.collisionBatched=true;ask();
 old.refresh();now.refresh();for(const r of roots)assert.equal(now.hasParts(r),old.hasParts(r));ask();
 for(const r of roots.slice(12,16)){old.unregister(r);now.unregister(r);}ask();
 assert.ok(hits>4000&&limits>500,hits+' pushes, '+limits+' limits');
});
