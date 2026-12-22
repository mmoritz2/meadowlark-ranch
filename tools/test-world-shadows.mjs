import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createWorldShadows,CASCADE_RATIO} from '../assets/world-shadows.js';
import {packShadowOffset} from '../assets/world-shadow-filter.js';

const light=new THREE.DirectionalLight();
const ground=(x,z)=>9+Math.sin(x*.07)*5+Math.cos(z*.03)*3;
const shadows=createWorldShadows({THREE,renderer:{capabilities:{maxTextureSize:4096}},light,heightAt:ground});
const point=new THREE.Vector3();
let samples=0;
// Ask for the maps the way the renderer does and report which were redrawn: live
// parts get their moving casters, still ones also lost their cached standing world.
const picture=new THREE.PerspectiveCamera();
const draw=(source,{changed=false,lost=false}={})=>{
 const rows=source.shadow.parts.plan(picture,changed,lost).map((part,i)=>{const row={name:i?'near':'wide',live:part.live,still:part.live&&part.still,x:part.viewport.x,
  camera:part.camera.position.clone(),projection:part.camera.projectionMatrix.clone(),view:part.camera.matrixWorldInverse.clone()};if(part.live)part.still=false;return row;});
 return {wide:rows[0],near:rows[1]};
};
for(const tier of ['low','medium','high']){
 shadows.setQuality(tier);
 for(const elevation of [.09,.5,.82])for(let i=0;i<100;i++){
  const rider=new THREE.Vector3(78+i*.3,0,-151+i*.2);
  const direction=new THREE.Vector3(.7,elevation,.5).normalize();
  shadows.update(rider,direction,1-elevation);
  draw(light);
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
// The light-space grid must not slide when the rider moves a little.
shadows.setQuality('high');
const direction=new THREE.Vector3(.7,.8,.5).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();
const ride=(metres,turn=direction)=>shadows.update(right.clone().multiplyScalar(metres),turn);
ride(0);
const first=draw(light,{lost:true});
assert(first.wide.still&&first.near.still,'New textures draw the standing world into both maps');assert.equal(first.wide.x,0);assert.equal(first.near.x,shadows.state.cell,'The maps lie side by side');
const before=light.shadow.matrix.clone(),bias=light.shadow.bias;
ride(.05);const second=draw(light);
assert(!second.wide.live&&second.near.live&&!second.near.still,'The next frame only adds moving casters near the rider');
assert(light.shadow.matrix.equals(before)&&light.shadow.bias===bias,'Small rider movement keeps the shadow texel grid fixed');
assert(light.shadow.camera.right-light.shadow.camera.left>=200,'The light reports its wide coverage');
// One lookup serves both maps: near coordinates are the wide ones, shifted and scaled.
const texel=shadows.state.span/shadows.state.cell;
const agree=row=>{
 const shift=light.shadow.bias,column=Math.floor(shift/1024),x=column-512,y=shift-column*1024-512;assert.equal(packShadowOffset(x,y),shift);
 for(const at of [[3.2,-2.1],[-6,9],[1,14]]){const probe=new THREE.Vector3(at[0],ground(...at),at[1]),a=probe.clone().applyMatrix4(light.shadow.matrix),n=probe.clone().applyMatrix4(row.view).applyMatrix4(row.projection);
  assert(Math.abs((a.x-.5-x/shadows.state.cell)*CASCADE_RATIO-n.x*.5)<1e-9&&Math.abs((a.y-.5-y/shadows.state.cell)*CASCADE_RATIO-n.y*.5)<1e-9&&Math.abs(a.z*2-1-n.z)<1e-9,'Near and wide maps share one lookup');}
 return x;
};
assert.equal(agree(second.near),0);
let wide=0,stills=0;for(let i=0;i<60;i++){ride(0);const row=draw(light);if(row.wide.live)wide++;if(row.wide.still||row.near.still)stills++;}
assert(wide>=18&&wide<=22&&stills===0,'Standing still redraws no standing world, and the wide map about once in three frames');
// Riding moves the near map first; the wide one only follows at the end of its slack.
ride(4);const near=draw(light);assert(near.near.still&&!near.wide.still,'A few metres redraw only the near ground');assert(agree(near.near)!==0);assert(light.shadow.matrix.equals(before));
const place=near.near.camera.clone();ride(5);draw(light);ride(6.2);draw(light);ride(9.5);const far=draw(light);
assert(far.wide.still&&far.wide.live,'Further on, the wide map follows');agree(far.near);
// The step is a whole number of texels in both maps, so the grid moves in place.
const slide=new THREE.Vector3().applyMatrix4(light.shadow.matrix).sub(new THREE.Vector3().applyMatrix4(before)).multiplyScalar(shadows.state.cell);
for(const v of [slide.x,slide.y])assert(Math.abs(v-Math.round(v))<1e-6,'The wide grid moves by whole texels');assert(Math.abs(slide.x)>50);
const step=near.near.camera.clone().sub(first.near.camera).dot(right)/(texel/CASCADE_RATIO);assert(place.equals(near.near.camera)&&Math.abs(step-Math.round(step))<1e-6,'The near grid moves by whole texels');
// Something in the standing world changed: near at once, far at its next turn.
draw(light);let owed=draw(light,{changed:true}),frames=0;assert(owed.near.still);while(!owed.wide.still&&frames++<4)owed=draw(light);assert(frames<4&&owed.wide.still,'A changed world reaches the wide map within its next turn');
// The sun moves a quarter of a degree before anything is redrawn for it.
ride(9.5,direction.clone().applyAxisAngle(new THREE.Vector3(0,1,0),.002));assert(!draw(light).near.still);
ride(9.5,direction.clone().applyAxisAngle(new THREE.Vector3(0,1,0),.01));const sun=draw(light);assert(sun.near.still&&sun.wide.still);agree(sun.near);
assert(texel<.12&&texel/CASCADE_RATIO<.025&&shadows.state.normalBias<.04,'Hooves and rails resolve on High');

let disposed=false;light.shadow.map={dispose(){disposed=true;}};
shadows.setQuality('low');assert(disposed&&light.shadow.map===null,'Quality change releases the old GPU shadow target');
const limitedLight=new THREE.DirectionalLight();
const limited=createWorldShadows({THREE,renderer:{capabilities:{maxTextureSize:2048}},light:limitedLight,heightAt:ground});
assert.equal(limited.state.mapSize,2048,'High respects the device texture limit');
console.log(`Shadow volume and hill contact passed for ${samples} moving rider samples; texel stability, GPU disposal and device limits passed.`);
