// What is new comes into the picture when its surface is ready, and nobody waits for it; and a finished program is kept for the next horse.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {mayComeLate,LARGE} from '../assets/come-late.mjs';
import {createProgramWarmup} from '../assets/program-warmup.mjs';
const text=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const mesh=(size,name='',Kind=T.Mesh)=>{const g=new T.BoxGeometry(size,size,size);g.computeBoundingSphere();const m=new Kind(g,new T.MeshBasicMaterial());m.name=name;m.updateMatrixWorld(true);return m;};
test('small new things may come late; the ground, the hills and what has not been measured may not',()=>{
 const pot=mesh(1),hill=mesh(LARGE*2),plane=mesh(1);plane.scale.setScalar(900);plane.updateMatrixWorld(true);
 assert.equal(mayComeLate(pot,pot.geometry),true);assert.equal(mayComeLate(hill,hill.geometry),false);assert.equal(mayComeLate(plane,plane.geometry),false,'a small shape drawn large is large');
 const bare=new T.Mesh(new T.BufferGeometry(),pot.material);assert.equal(mayComeLate(bare,bare.geometry),false);
});
test('people are always complete, with everything they wear',()=>{
 for(const [root,bones] of [['npc-character-june',[]],['rider-model',['Armature']],['Rain rider',['Armature']],['Resident distance views | ada',[]]]){const g=new T.Group();g.name=root;let at=g;for(const n of bones){const o=new T.Group();o.name=n;at.add(o);at=o;}const shirt=mesh(1,'shirt');at.add(shirt);assert.equal(mayComeLate(shirt,shirt.geometry),false,root);}
 for(const n of ['Head','neck_01','spine_03','Spine2','upperarm_l','LeftForeArm','hand_r']){const b=new T.Bone();b.name=n;const hat=mesh(.3,'hat');b.add(hat);assert.equal(mayComeLate(hat,hat.geometry),false,n);}
 const horse=new T.Bone();horse.name='DEF-spine_02';const wing=mesh(2,'wing');horse.add(wing);assert.equal(mayComeLate(wing,wing.geometry),true);
});
test('a program outlives the last surface that wore it, and only the longest idle go when there are too many',()=>{
 const programs=[],gone=[],make=n=>{const p={n,usedTimes:1,isReady:()=>true,getUniforms(){},destroy(){gone.push(n);}};programs.push(p);return p;};
 const renderer={info:{programs},properties:{get:()=>({})}},real=performance.now.bind(performance);let add=0;performance.now=()=>real()+add;
 try{
  const w=createProgramWarmup({renderer,scene:new T.Scene(),keep:2}),all=[1,2,3,4].map(make);w.ask(50);for(const p of all)assert.equal(p.usedTimes,2,'one hand more');w.ask(50);assert.equal(all[0].usedTimes,2,'only one');
  for(const p of all.slice(0,3)){p.usedTimes--;add+=5000;w.ask(50);}                       // three horses leave, one after the other
  assert.deepEqual(gone,[1]);assert.equal(programs.includes(all[0]),false);assert.equal(programs.length,3);assert.equal(w.state.kept,2);
  all[1].usedTimes++;add+=5000;w.ask(50);const five=make(5);w.ask(50);five.usedTimes--;add+=5000;w.ask(50);assert.deepEqual(gone,[1],'number two is worn again and counts no more');assert.equal(all[3].usedTimes,2);
 }finally{performance.now=real;}
});
test('the renderer leaves out only what was never drawn, only when asked, and draws the kept shadows again',()=>{
 const lib=text('assets/vendor/three/build/three.module.js'),page=text('ranch3d.html');
 assert.match(lib,/_this\.patient === true && object\.wasDrawn === false && scene !== _emptyScene/);assert.match(lib,/program\.isReady\(\) === false && \( _this\.patientFor === null \|\| _this\.patientFor\( object, geometry \) === true \)/);
 assert.match(lib,/if \( program === null \) return;/);assert.match(lib,/part\.still = _renderer\.shadowsLeftOut !== missing;/);assert.equal(new T.Object3D().wasDrawn,false);
 assert.match(page,/renderer\.patientFor=mayComeLate;/);assert.match(page,/renderer\.patient=!manualStepping&&!\$\('load'\)&&!renderer\.xr\.isPresenting;composer\.render\(\);renderer\.patient=false;/,'never for a picture that is made only once');
});
test('a horse gets the looks of the save before the driver is asked, and a borrowed body stays a plain one',()=>{
 const page=text('ranch3d.html');assert.match(page,/const own=looks\?\.\(\);if\(own\)try\{configureArtistCustomization\(inst,own\);\}/);assert.equal((page.match(/looks:\(\)=>/g)||[]).length,3);
 assert.match(page,/configureArtistCustomization\(rig,ent\.rigStandIn\?\{breed:asset\.key,colors:owner\?\.colors\|\|colors\}:owner\|\|/);
});
