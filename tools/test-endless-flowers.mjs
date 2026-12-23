// Larkgate Valley: flowers grow where the drifts are, never on the way and never among the houses of Willowmere.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})};
const T=await import('../assets/vendor/three/build/three.module.js'),L=await import('../assets/endless/land.mjs');
const {createFlowers}=await import('../assets/endless/flowers.mjs');
const sown=(x,z)=>{const flowers=createFlowers({THREE:T,parent:new T.Group(),groundAt:()=>0,shown:{value:1}});flowers.update(0,x,z,1e9);
 return flowers.fields.map(f=>{const a=f.mesh.instanceMatrix.array,at=[];for(let i=0;i<f.mesh.count;i++)at.push([a[i*16+12],a[i*16+14]]);return {at,room:f.mesh.instanceMatrix.count};});};

test('the way itself stays bare, all along it',()=>{
 let seen=0;for(let u=480;u<=1200;u+=90){const p=L.wayPoint(u);for(const field of sown(p.x,p.z))for(const [x,z] of field.at){seen++;assert.ok(L.wayDistance(x,z)>1.49,`a flower on the way at ${x.toFixed(1)},${z.toFixed(1)}`);}}
 assert.ok(seen>5000,'and there are flowers beside it');
});
test('they follow the drifts: thick in one, thin between two',()=>{
 for(const [x,z] of [[640,520],[700,640]])for(const field of sown(x,z)){
  const share=list=>{let all=0;for(const [a,b] of list)all+=L.bloomAt(a,b).cover;return all/list.length;},even=[];for(let i=0;i<4000;i++)even.push([x+((i*.618034)%1-.5)*80,z+((i*.754878)%1-.5)*80]);
  assert.ok(field.at.length<field.room*.8,'not every place is taken');assert.ok(share(field.at)>share(even)*1.1,'they stand where the drifts are');
 }
});
test('none stands inside the old border, where Willowmere is',()=>{
 for(const [x,z] of [[310,300],[340,257],[362,270]])for(const field of sown(x,z))for(const [a,b] of field.at)assert.ok(Math.hypot(a,b)>456,`a flower among the houses at ${a.toFixed(1)},${b.toFixed(1)}`);
});
