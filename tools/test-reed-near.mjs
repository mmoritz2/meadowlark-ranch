import test from 'node:test';import assert from 'node:assert/strict';
import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return{url:${JSON.stringify(new URL('../assets/vendor/three/build/three.module.js',import.meta.url).href)},shortCircuit:true};return n(s,c);}`));
const T=await import('../assets/vendor/three/build/three.module.js'),{createNearReeds,NEAR}=await import('../assets/reed-near.js?v=1');
const windy=(m,amt,tag)=>{m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'flora:'+tag;return m;};
function bed(places){
 const im=new T.InstancedMesh(new T.PlaneGeometry(1,1),windy(new T.MeshStandardMaterial(),0,'reed'),Math.max(1,places.length)),m=new T.Matrix4();
 places.forEach(([x,z,s=1],i)=>{im.setMatrixAt(i,m.makeScale(s,s,s).setPosition(x,0,z));im.setColorAt(i,new T.Color(i/1000,1,1));});
 return im;
}
const at=(mesh,i)=>[mesh.instanceMatrix.array[i*16+12],mesh.instanceMatrix.array[i*16+14]];

test('only the reeds beside the eye are leaves, in the place and colour of their card',()=>{
 const cards=bed([[3,0],[0,12],[28,0],[80,0],[5,5,1e-9]]),scene=new T.Scene(),reeds=createNearReeds({THREE:T,scene,bank:{im:cards},windy});
 assert.equal(scene.children[0],reeds.mesh);assert.equal(reeds.mesh.visible,false);
 reeds.update({x:0,z:0},'high');
 assert.equal(reeds.mesh.count,3,'the far one stays a card, the cleared one stays away');assert.deepEqual([0,1,2].map(i=>at(reeds.mesh,i)),[[3,0],[0,12],[28,0]]);
 assert(Math.abs(reeds.mesh.instanceColor.array[3]-cards.instanceColor.array[3])<1e-6);assert.equal(reeds.reach.value,NEAR.high[0]);
 reeds.update({x:200,z:0},'high');assert.equal(reeds.mesh.count,0);assert.equal(reeds.mesh.visible,false);
});
test('a thick bed never asks for more than the tier allows, and the cards take over exactly there',()=>{
 const places=Array.from({length:600},(_,i)=>[(i%30)-15,Math.floor(i/30)-10]),reeds=createNearReeds({THREE:T,scene:new T.Scene(),bank:{im:bed(places)},windy});
 for(const tier of['low','high','medium']){
  reeds.update({x:0,z:0},tier);assert(reeds.mesh.count<=NEAR[tier][1]);assert(reeds.mesh.count<=reeds.mesh.instanceMatrix.count);
  const farthest=Math.max(...Array.from({length:reeds.mesh.count},(_,i)=>Math.hypot(...at(reeds.mesh,i))));assert(farthest<=reeds.reach.value+1e-6,'no leaf beyond the line where cards begin');
 }
});
test('what a race clears later is gone from the leaves too',()=>{
 const cards=bed([[3,0],[4,0]]),reeds=createNearReeds({THREE:T,scene:new T.Scene(),bank:{im:cards},windy});reeds.update({x:0,z:0},'high');assert.equal(reeds.mesh.count,2);
 cards.setMatrixAt(0,new T.Matrix4().makeScale(0,0,0));cards.instanceMatrix.needsUpdate=true;reeds.update({x:0,z:0},'high');assert.equal(reeds.mesh.count,1);assert.deepEqual(at(reeds.mesh,0),[4,0]);
});
