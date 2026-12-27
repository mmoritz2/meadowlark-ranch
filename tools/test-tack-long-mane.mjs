// The bridle and resting rein of a horse with a long loose mane, on a plain model neck and head.
import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from '../assets/vendor/three/build/three.module.js';
import {longManeOf,headstallLine,restingReinLine} from '../assets/tack-long-mane.mjs';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/** A tube of skin along `line`, half as wide as high: enough for a neck or a head. */
function tube(line,size,round=20){const points=[],triangles=[],curve=new THREE.CatmullRomCurve3(line);for(let i=0;i<=30;i++){const t=i/30,p=curve.getPoint(t),d=curve.getTangent(t),up=V(0,d.z,-d.y).normalize(),r=size(t);for(let k=0;k<round;k++){const a=k/round*Math.PI*2;points.push(p.clone().addScaledVector(up,Math.cos(a)*r).add(V(Math.sin(a)*r*.5,0,0)));if(i<30){const n=i*round,l=(k+1)%round;triangles.push([n+k,n+round+k,n+l],[n+l,n+round+k,n+round+l]);}}}return {points,triangles};}
test('only a horse whose hair says so takes this tack',()=>{
 const g=new THREE.Group(),m=new THREE.Mesh(new THREE.BufferGeometry());g.add(m);assert.equal(longManeOf(g),null);assert.equal(longManeOf(null),null);m.geometry.userData.nativeReinOverMane=.07;assert.equal(longManeOf(g),m);
});
test('the resting rein is one soft loop beside the neck, never in it, and ends under the hair or on the crest',()=>{
 const neck=tube([V(0,1.35,.45),V(0,1.75,.72),V(0,1.95,.80)],t=>.26-.10*t),radius=new THREE.Triangle();
 for(const side of [1,-1]){
  const bit=V(side*.055,1.62,1.12),r=restingReinLine({THREE,...neck,hair:neck.points.filter(p=>p.z<.70).map(p=>p.clone().multiplyScalar(1).setX(p.x*1.15)),bit,side,crestZ:.52}),path=r.path;
  assert.equal(path.length,49);assert.ok(path[0].distanceTo(bit)<1e-9);assert.ok(path.every(p=>p.x*side>-.03),'on its own side');
  const low=Math.min(...path.map(p=>p.y)),i=path.findIndex(p=>p.y===low);assert.ok(low<bit.y-.05&&i>4&&i<36,'it hangs');for(let k=1;k<path.length;k++)assert.ok(k<=i?path[k].y<=path[k-1].y+.004:path[k].y>=path[k-1].y-.004,'down once and up once '+k);
  for(let k=1;k<path.length-1;k++){const a=path[k].clone().sub(path[k-1]).normalize(),b=path[k+1].clone().sub(path[k]).normalize();assert.ok(a.angleTo(b)<(k>40&&r.under===1?.42:.35),'no corner '+k+' '+a.angleTo(b));}
  let top=-9;for(const p of neck.points)if(Math.abs(p.z-.52)<.035)top=Math.max(top,p.y);if(r.under<1)assert.ok(path.at(-1).y<top-.02,'its end stays under the hair');else assert.ok(path.at(-1).y>top-.05&&Math.abs(path.at(-1).x)<.02,'with no hair over it, it goes up to the other rein');assert.ok(r.under>.3&&r.under<=1&&r.outward.every(o=>Math.abs(o.length()-1)<1e-6));
 }
});
test('the headstall is a tight strap round the head behind the ears',()=>{
 const head=tube([V(0,1.90,.60),V(0,2.02,.82),V(0,1.70,1.12)],()=>.15),ears=[V(-.05,2.12,.84),V(.05,2.12,.84)],line=headstallLine({THREE,...head,isEar:()=>false,ears,cheek:s=>V(s*.09,1.93,.88)});
 assert.equal(line.length,61);assert.ok(line[0].distanceTo(V(-.09,1.93,.88))<1e-6&&line.at(-1).distanceTo(V(.09,1.93,.88))<1e-6);
 for(let k=1;k<60;k++)assert.ok(line[k].clone().sub(line[k-1]).angleTo(line[k+1].clone().sub(line[k]))<.4,'no corner '+k);
 const top=line[30];assert.ok(Math.abs(top.x)<.01&&top.y>2.0,'over the poll');for(let k=0;k<30;k++)assert.ok(line[k].distanceTo(V(-line[60-k].x,line[60-k].y,line[60-k].z))<.012,'the same on both sides');
});
