/* Brushing without the game: the map of what was brushed (kept in numbers, read the same way by the shader), the ways of the
   brush, and feet that stay where they stand. Looked at in the running game by tools/qa-hands-on.cjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {createShine,shineVertex,shineUniforms,SHINE_VERTEX_PARS,NZ,NY,Z0,Z1,Y0,Y1} from '../assets/coat-shine.mjs';
import {createSteps,STEP} from '../assets/side-step.mjs';
import {strokesOf,progress,buildBrush,bodyNet} from '../assets/hand-brush.mjs';
const NECK=[[{z:1.05,y:1.8},{z:.78,y:1.6}],[{z:1.08,y:1.7},{z:.78,y:1.45}],[{z:1.02,y:1.55},{z:.80,y:1.35}]];

test('the shader finds the same place in the map as the game does, on both sides of him',()=>{
 const s=createShine();for(let i=0;i<s.map.length;i++)s.map[i]=((i*37)%101)/101;
 const N=t=>Number(t),src=shineVertex('position'),m=/vec2\(([-\d.]+),([-\d.]+)\)\)\/vec2\(([-\d.]+),([-\d.]+)\)/.exec(src),[z0,y0,dz,dy]=m.slice(1).map(N);
 for(const side of [1,-1])for(const [z,y] of [[-.9,1.3],[.13,1.02],[.77,1.66],[1.19,2.0]]){const g=[(z-z0)/dz,(y-y0)/dy],c=g.map(Math.floor),k=[g[0]-c[0],g[1]-c[1]],l=c[0]*NY+c[1]+(side>0?0:NZ*NY),at=i=>s.map[i],mix=(a,b,t)=>a+(b-a)*t;
  assert.ok(Math.abs(mix(mix(at(l),at(l+NY),k[0]),mix(at(l+1),at(l+NY+1),k[0]),k[1])-s.at(side,z,y))<1e-4,`${side} ${z} ${y}`);}
 assert.ok(SHINE_VERTEX_PARS.includes(`uniform vec4 csMap[${NZ*NY*2/4}]`));assert.equal(shineUniforms(T).csMap.value.length,NZ*NY*2);assert.equal(shineUniforms(T).csLook.value.length(),0,'nobody is dusty by himself');
});
test('the brush works where it is and nowhere else, never beyond done',()=>{
 const s=createShine();for(let i=0;i<60;i++)s.rub(1,.1,1.3,.2);assert.ok(s.at(1,.1,1.3)>.75);assert.equal(s.at(-1,.1,1.3),0);assert.equal(s.at(1,-.6,1.3),0);for(const v of s.map)assert.ok(v>=0&&v<=1);
 for(const [z,y] of [[Z0-1,1],[Z1+1,1],[0,Y0-1],[0,Y1+1]])assert.ok(Number.isFinite(s.at(1,z,y))&&s.rub(1,z,y,.2)>=0);
});
test('going along all her ways once or twice leaves him brushed; a winged horse only in front of his wings',()=>{
 for(const winged of [false,true]){const ways=strokesOf(NECK,winged),s=createShine();assert.equal(progress(s,1,ways),0);assert.equal(ways.length,winged?5:14);if(winged)assert.ok(ways.flat().every(p=>p.z>.3));
  let n=0;while(progress(s,1,ways)<.94&&n<4){n++;for(const [a,b] of ways)for(let k=0;k<=40;k++){const d=Math.hypot(a.z-b.z,a.y-b.y)/40;s.rub(1,a.z+(b.z-a.z)*k/40,a.y+(b.y-a.y)*k/40,d*8.5);}}
  assert.ok(n<=2,'after '+n);assert.equal(progress(s,-1,ways),0);}
});
test('she goes along him on her own feet: a planted foot does not move, one foot at a time, and she ends tidily',()=>{
 const st=createSteps((x,z)=>.1*x),b={x:0,z:0,fx:1,fz:0,rx:0,rz:1,vx:0,vz:0};st.begin({x:.02,z:-STEP.wide},{x:.02,z:STEP.wide});let steps=0,air=null,last=null;
 for(let i=0;i<400;i++){const go=i>20&&i<140;b.vz=go?.6:0;b.z+=b.vz/60;const was={l:{...st.feet.l},r:{...st.feet.r}},a=st.tick(1/60,b);if(a!==last){if(a)steps++;last=a;}
  for(const s of ['l','r'])if(s!==a){assert.equal(st.feet[s].x,was[s].x);assert.equal(st.feet[s].z,was[s].z);assert.ok(Math.abs(st.feet[s].y-.1*st.feet[s].x-STEP.ankle)<1e-9);}else assert.ok(Math.hypot(st.feet[s].x-was[s].x,st.feet[s].z-was[s].z)<.06);}
 assert.ok(steps>=5&&steps<=16,steps+' steps');for(const [s,d] of [['l',-1],['r',1]])assert.ok(Math.abs(st.feet[s].z-(b.z+d*STEP.wide))<=STEP.tidy+1e-6,s);
});
test('the brush is one small mesh with its bristles towards the coat',()=>{
 const m=buildBrush(T),g=m.geometry;g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3());assert.ok(s.x>.15&&s.x<.2&&s.z>.08&&s.z<.11);assert.ok(g.attributes.position.count<9000,g.attributes.position.count);assert.ok(g.boundingBox.max.y>.025&&g.boundingBox.min.y>-.06);for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v));
});
test('every knot of the net over his body has a point of his skin on the right side',()=>{
 const g=new T.SphereGeometry(.5,60,40);g.scale(.6,1.1,1.8);g.translate(0,1.3,.1);const n=bodyNet(g),q=g.attributes.position;for(const side of [1,-1]){assert.ok(n[side].all.length>150);for(const i of n[side].fill)assert.ok(q.getX(i)*side>0);}assert.equal(bodyNet(g),n,'made once');
});
