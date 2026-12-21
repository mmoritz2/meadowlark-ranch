import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createWorldShadows,CASCADE_RATIO} from '../assets/world-shadows.js';

const light=new THREE.DirectionalLight();
const ground=(x,z)=>9+Math.sin(x*.07)*5+Math.cos(z*.03)*3;
const shadows=createWorldShadows({THREE,renderer:{capabilities:{maxTextureSize:4096}},light,heightAt:ground});
const point=new THREE.Vector3();
let samples=0;
for(const tier of ['low','medium','high']){
 shadows.setQuality(tier);
 for(const elevation of [.09,.5,.82])for(let i=0;i<100;i++){
  const rider=new THREE.Vector3(78+i*.3,0,-151+i*.2);
  const direction=new THREE.Vector3(.7,elevation,.5).normalize();
  shadows.update(rider,direction,1-elevation);
  light.updateMatrixWorld();light.target.updateMatrixWorld();light.shadow.updateMatrices(light);
  // The rider and ground nearby must stay inside the shadow volume while
  // travelling over a slope, even when long evening shadows widen the map.
  for(const [dx,dz] of [[0,0],[-10,-10],[10,10]]){
   point.set(rider.x+dx,ground(rider.x+dx,rider.z+dz),rider.z+dz).project(light.shadow.camera);
   assert(point.toArray().every(v=>Number.isFinite(v)&&Math.abs(v)<1),'Ground remains inside the moving shadow volume');
  }
  assert(Math.abs(light.target.position.y-ground(rider.x,rider.z))<.15,'Hilltop contact follows terrain');
  samples++;
 }
}
// Draw the way three's shadow pass does, and report which halves were redrawn.
const draw=(source,map={scissor:new THREE.Vector4(),scissorTest:false,dispose(){}})=>{
 const shadow=source.shadow;shadow.getFrameExtents();const fresh=!shadow.map;if(fresh)shadow.map=map;
 const count=shadow.getViewportCount(),parts=[];
 for(let i=0;i<count;i++){const view=shadow.getViewport(i);shadow.updateMatrices(source,i);parts.push({x:view.x,camera:shadow.camera,projection:shadow.camera.projectionMatrix.clone(),view:shadow.camera.matrixWorldInverse.clone(),keep:shadow.map.scissorTest});}
 shadow.needsUpdate=false;return parts;
};
// The light-space grid must not slide when the rider moves less than a step.
shadows.setQuality('high');
const direction=new THREE.Vector3(.7,.8,.5).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();
shadows.update(new THREE.Vector3(),direction);
const first=draw(light);assert.equal(first.length,2,'A new map draws both halves');
const before=light.shadow.matrix.clone();
shadows.update(right.clone().multiplyScalar(.05),direction);
const second=draw(light);
assert.equal(second.length,1,'The wide map is reused on the next frame');assert.equal(second[0].x,.5,'Only the near half is redrawn');assert.equal(second[0].keep,true,'Clearing the near half keeps the wide half');
assert(light.shadow.matrix.equals(before),'Small rider movement keeps the shadow texel grid fixed');
assert(light.shadow.camera.right-light.shadow.camera.left>=200,'The light reports its wide coverage outside the draw');
// One lookup serves both halves: near coordinates are the wide ones, scaled.
const probe=new THREE.Vector3(3.2,ground(3.2,-2.1),-2.1),a=probe.clone().applyMatrix4(first[0].view).applyMatrix4(first[0].projection),n=probe.clone().applyMatrix4(first[1].view).applyMatrix4(first[1].projection);
assert(Math.abs(a.x*CASCADE_RATIO-n.x)<1e-9&&Math.abs(a.y*CASCADE_RATIO-n.y)<1e-9&&Math.abs(a.z-n.z)<1e-9,'Near and wide maps share one projection');
let wide=0;for(let i=0;i<40;i++){shadows.update(new THREE.Vector3(),direction);if(draw(light).length===2)wide++;}
assert(wide>=8&&wide<=12,'A standing rider redraws the wide map about once in four frames');
// The step is a whole number of texels in both maps, so the grid moves in place.
const texel=shadows.state.span/shadows.state.cell;
shadows.update(right.clone().multiplyScalar(30),direction);draw(light);
const slide=new THREE.Vector3().applyMatrix4(light.shadow.matrix).sub(new THREE.Vector3().applyMatrix4(before)).multiplyScalar(shadows.state.cell);
for(const v of [slide.x,slide.y])assert(Math.abs(v-Math.round(v))<1e-6,'The wide grid moves by whole texels');
assert(texel<.12&&texel/CASCADE_RATIO<.025&&shadows.state.normalBias<.04,'Hooves and rails resolve on High');

let disposed=false;light.shadow.map={dispose(){disposed=true;}};
shadows.setQuality('low');assert(disposed&&light.shadow.map===null,'Quality change releases the old GPU shadow target');
const limitedLight=new THREE.DirectionalLight();
const limited=createWorldShadows({THREE,renderer:{capabilities:{maxTextureSize:2048}},light:limitedLight,heightAt:ground});
assert.equal(limited.state.mapSize,2048,'High respects the device texture limit');
console.log(`Shadow volume and hill contact passed for ${samples} moving rider samples; texel stability, GPU disposal and device limits passed.`);
