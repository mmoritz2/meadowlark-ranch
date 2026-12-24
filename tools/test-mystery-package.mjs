// The daily mystery package: sits on the ground, stays small, opens once and clears itself away, and looks for a flat free place.
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(new URL('../assets/vendor/three/build/three.module.js',import.meta.url).href)},shortCircuit:true}:n(s,c);}`));
const brush=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>brush})};
const THREE=await import('../assets/vendor/three/build/three.module.js');
const {createMysteryPackage,flatPlace,PACKAGE_SIZE}=await import('../assets/mystery-package.js');
let passed=0;const test=(name,run)=>{run();passed++;console.log('ok - '+name);};
const finite=g=>{for(const k of['position','normal','uv'])for(const v of g.attributes[k].array)assert.ok(Number.isFinite(v),k);};
test('three draw calls, under ten thousand triangles, no broken number, normals of length one',()=>{
 const p=createMysteryPackage(THREE);assert.equal(p.children.length,3);assert.ok(p.userData.package.triangles<1e4);
 for(const m of p.children){finite(m.geometry);const n=m.geometry.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.02);}
 const b=new THREE.Box3().setFromObject(p),s=b.getSize(new THREE.Vector3());assert.ok(b.min.y>-.02&&b.min.y<.01,'stands on the ground');
 assert.ok(s.x<PACKAGE_SIZE[0]+.16&&s.z<PACKAGE_SIZE[2]+.16&&s.y>PACKAGE_SIZE[1]+.1&&s.y<PACKAGE_SIZE[1]+.3);
});
test('opens: hops, bursts, scraps stay over the ground, then it is over and the memory is free',()=>{
 const p=createMysteryPackage(THREE),step=p.userData.open(),body=p.children.slice(0,3),scraps=p.children.slice(3);let t=0,most=0,going=true;
 assert.ok(scraps.every(m=>!m.visible));for(const m of scraps)assert.ok(body.some(b=>b.material===m.material),'no new material');
 while(going&&t<10){going=step(1/60);t+=1/60;if(t>.6){assert.ok(body.every(b=>!b.visible));for(const m of scraps){finite(m.geometry);const y=m.geometry.attributes.position;for(let i=0;i<y.count;i++){most=Math.max(most,y.getY(i));assert.ok(y.getY(i)>-.15);}}}}
 assert.ok(t>2&&t<4,'lasts '+t);assert.ok(most>1.4&&most<4,'flies up to '+most);
 let freed=0;p.traverse(o=>o.geometry?.addEventListener('dispose',()=>freed++));p.userData.dispose();assert.equal(freed,5);
});
test('a flat spot stays, a steep one moves to flat ground, a full one moves to a free place',()=>{
 assert.deepEqual(flatPlace(5,6,()=>1),{x:5,z:6,grade:0});
 const bank=(x,z)=>x>4?0:(4-x)*.7,a=flatPlace(0,0,bank);assert.ok(a.grade<.07&&a.x>4,JSON.stringify(a));assert.ok(Math.hypot(a.x,a.z)<=14.01);
 const b=flatPlace(0,0,()=>0,(x,z)=>Math.hypot(x,z)>5);assert.ok(Math.hypot(b.x,b.z)>5);
 const hill=flatPlace(0,0,(x,z)=>x*.4);assert.equal(hill.x,0);   // nothing flatter anywhere near: it stays
 assert.deepEqual(flatPlace(3,4,()=>0,()=>false),{x:3,z:4,grade:null});
});
console.log(passed+' passed');
