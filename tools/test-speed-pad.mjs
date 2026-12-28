// The speed pad: lies on the ground, bursts when it is used, fills its ring while it rests, frees its memory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createSpeedPad,PAD_RADIUS,PAD_REST} from '../assets/speed-pad.mjs';
let passed=0;const test=(name,run)=>{run();passed++;console.log('ok - '+name);};
const groundH=(x,z)=>.2*x-.1*z+7;
test('every point lies just over the hill, and every triangle uses real points',()=>{
 const {object}=createSpeedPad({THREE,groundH,x:30,z:-12}),place=object.geometry.attributes.position,part=object.geometry.attributes.part,index=object.geometry.index;
 for(let i=0;i<place.count;i++){
  const x=object.position.x+place.getX(i),z=object.position.z+place.getZ(i),over=object.position.y+place.getY(i)-groundH(x,z);
  assert.ok(Math.hypot(place.getX(i),place.getZ(i))<=PAD_RADIUS+1e-6);
  assert.ok(Math.abs(over-(part.getX(i)?.05+.55*part.getY(i):.05))<1e-5);
 }
 for(let i=0;i<index.count;i++)assert.ok(index.getX(i)<place.count);
});
test('ready, used, resting, ready again',()=>{
 const pad=createSpeedPad({THREE}),U=pad.object.material.uniforms;
 pad.update(.016,0);assert.equal(U.charge.value,1);assert.equal(U.burst.value,0);
 pad.update(.016,PAD_REST);assert.equal(U.burst.value,1);assert.equal(U.charge.value,0);
 let last=0;for(let left=PAD_REST-.016;left>0;left-=.016){pad.update(.016,left);assert.ok(U.charge.value>=last);last=U.charge.value;}
 assert.equal(U.burst.value,0);pad.update(.016,-.01);assert.equal(U.charge.value,1);
});
test('it leaves the world without leaving anything behind',()=>{
 const scene=new THREE.Scene(),pad=createSpeedPad({THREE});let freed=0;
 pad.object.geometry.addEventListener('dispose',()=>freed++);pad.object.material.addEventListener('dispose',()=>freed++);
 scene.add(pad.object);scene.remove(pad.object);assert.equal(freed,2);
});
test('races and the ranch use the same pad, with the boost as before',()=>{
 const engine=fs.readFileSync(new URL('../assets/features/course-engine.js',import.meta.url),'utf8');
 assert.equal(engine.split('makePad(').length-1,3);assert.equal(engine.split('runPad(').length-1,3);
 assert.match(engine,/dist<1\.6&&Math\.abs\(player\.speed\)>1/);assert.match(engine,/Math\.max\(player\.boostT\|\|0,2\.2\+\(player\.padMore\|\|0\)\)/);assert.equal(PAD_REST,4);
});
console.log(passed+' tests passed');
