/* Her hands on her horse, without the game: the stroke, the way round him, how an elbow bends, where his skin is felt, and
   that every place named on the horses' bodies is there. The rest is looked at in the running game (tools/qa-hands-on.cjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {TOUCHES,touchOf,STROKE,strokeAt,sideOf,wayRound} from '../assets/hands-on.mjs';
import {SPOTS,spotsOf,elbow} from '../assets/hand-touch.mjs';
import {patchOf,downFrom,createFeel} from '../assets/hand-feel.mjs';
import {RIM,rimAt,lidTurn} from '../assets/rider-lids.mjs';

test('six touches: three for everybody, the others each ask for a little more friendship than the one before',()=>{
 assert.deepEqual(TOUCHES.map(t=>t.id),['stroke','brush','treat','scratch','face','hug']);for(const id of ['stroke','brush','treat'])assert.equal(touchOf(id).level,0);
 for(let i=3;i<TOUCHES.length;i++)assert.ok(TOUCHES[i].level>TOUCHES[i-1].level);
});
test('a stroke goes down him with the palm on, comes back through the air, and never jumps',()=>{
 let last=strokeAt(0);assert.equal(last.at,0);assert.equal(last.off,0);
 for(let t=.01;t<STROKE*3;t+=.01){const s=strokeAt(t);assert.ok(s.at>=-1e-9&&s.at<=1+1e-9);assert.ok(Math.abs(s.at-last.at)<.03&&Math.abs(s.off-last.off)<.012,'jump at '+t);if(s.on)assert.equal(s.off,0);last=s;}
});
test('she knows which side of him she is on, however he stands',()=>{
 for(const heading of [0,1,2.5,-2])for(const s of [1,-1])assert.equal(sideOf({x:3,z:4,heading},{x:3+Math.cos(heading)*s,z:4-Math.sin(heading)*s}),s);
});
test('the way to a touch goes round him, never through him',()=>{
 const inside=p=>Math.abs(p.x)<.30&&p.z>-1.0&&p.z<.95;
 for(const size of [.64,1,1.14])for(const from of [{x:1.2,z:.5},{x:-1.2,z:.5},{x:.7,z:-1.1},{x:-.7,z:-1.1},{x:0,z:2.4}])for(const to of [{x:.6*size,z:.7*size},{x:-.6*size,z:.7*size},{x:0,z:1.75*size}]){
  const line=[from,...wayRound(from,to,size),to];for(let i=1;i<line.length;i++)for(let k=0;k<=20;k++){const p={x:(line[i-1].x+(line[i].x-line[i-1].x)*k/20)/size,z:(line[i-1].z+(line[i].z-line[i-1].z)*k/20)/size};assert.ok(!inside(p),JSON.stringify({size,from,to,p}));}}
});
test('an elbow bends so that both halves of the arm keep their length',()=>{
 for(const d of [.12,.3,.45,.6]){const e=elbow(.26,.24,d),up=Math.hypot(e.x,e.out),low=Math.hypot(e.r-e.x,e.out);assert.ok(Math.abs(up-.26)<2e-3&&Math.abs(low-.24)<2e-3);assert.ok(e.r<=.5);}
});
test('both kinds of body have every place, inside their own number of points; other bodies have none',()=>{
 for(const count of [26827,24096]){const s=spotsOf(count);for(const side of [1,-1]){assert.equal(s.neck[side].length,8);for(const k of ['shoulder','cheek','jaw','under'])assert.ok(Number.isInteger(s[k][side]));}assert.equal(s.crest.length,8);for(const i of JSON.stringify(s).match(/\d{2,}/g).map(Number))assert.ok(i<count);}
 assert.equal(spotsOf(26827),SPOTS);assert.equal(spotsOf(1000),null);
});
test('a finger feels how far it is from the skin: outside, on it and inside',()=>{
 const g=new T.CylinderGeometry(.2,.2,2,48,60).rotateX(0),mesh=new T.Mesh(g);mesh.applyBoneTransform=(i,v)=>v;mesh.updateMatrixWorld(true);const q=g.attributes.position;let at=0,b=9;for(let i=0;i<q.count;i++){const d=Math.hypot(q.getX(i)-.2,q.getY(i),q.getZ(i));if(d<b){b=d;at=i;}}
 const feel=createFeel(T),P=feel.follow(mesh,feel.patch(mesh,at));assert.ok(P.v.length>20&&P.v.length<q.count/4);
 for(const d of [.05,.01,-.02])assert.ok(Math.abs(feel.gap(P,new T.Vector3(.2+d,.02,.01))-d)<.002,'at '+d);assert.equal(feel.gap(P,new T.Vector3(-1,0,0)),null);assert.equal(feel.patch(mesh,at),P,'made once');
 const line=downFrom(T,g,at,1,5,.1);assert.equal(line.length,5);for(let i=1;i<5;i++)assert.ok(q.getY(line[i])<q.getY(line[i-1]));assert.ok(patchOf(T,g,at,.05).v.length<P.v.length);
});
test('the upper lid comes down to the lower one everywhere along the eye, and nothing beside the eye moves',()=>{
 for(let a=RIM[0][0]+1;a<RIM.at(-1)[0];a+=2){const [u,l]=rimAt(a);assert.ok(u>=l);const turn=lidTurn(a,u,.027);assert.ok(Math.abs(turn+(u-l)*1.03)<1e-6);assert.equal(lidTurn(a,u+60,.027),0);assert.equal(lidTurn(a,l,.027)||0,u-l<1e-9?lidTurn(a,l,.027):0);}
 assert.equal(rimAt(RIM[0][0]-1),null);assert.equal(lidTurn(90,0,.027),0);
});
