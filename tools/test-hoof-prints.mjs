import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {hoofHeight,bootHeight,hoofEdge,reliefPixels,createHoofPrints} from '../assets/hoof-prints.mjs';
import {hoofTouch,tellTouch} from '../assets/hoof-touch.mjs';
const V=(x,z,w=1)=>new THREE.Vector4(x,0,z,w),sole=(x,z,r=.066)=>Array.from({length:8},(_,k)=>V(x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4)));
const world=(kindAt=()=>({deep:1,white:1}),heightAt=()=>0)=>{const scene=new THREE.Scene(),sun=new THREE.DirectionalLight(0xffffff,3),hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);sun.castShadow=true;sun.position.set(3,4,0);scene.add(sun,hemi);return {scene,sun,hemi,prints:createHoofPrints({THREE,scene,heightAt,kindAt,most:200})};};
const at=(p,i)=>{const m=new THREE.Matrix4();p.mesh.getMatrixAt(i,m);return new THREE.Vector3().setFromMatrixPosition(m);};

test('a hoof and a boot press a hollow with a rim, and leave the ground beside it alone',()=>{
 assert.ok(hoofHeight(.02,.02)<-.014);assert.ok(bootHeight(.004,.06)<-.010);
 assert.ok(hoofHeight(0,-.01)>hoofHeight(.045,0),'the frog stands higher than the rest of the sole');
 let rim=0;for(let k=0;k<60;k++){const a=k/60*2*Math.PI;for(let r=.05;r<.11;r+=.002){const x=Math.cos(a)*r,z=Math.sin(a)*r;if(hoofEdge(x,z)>.008)rim=Math.max(rim,hoofHeight(x,z));}}
 assert.ok(rim>.003&&rim<.016,'rim '+rim);
 for(const f of [hoofHeight,bootHeight])for(const [x,z] of [[.165,.165],[-.165,.165],[.165,-.165]])assert.ok(Math.abs(f(x,z))<.0012);
 const p=reliefPixels(32);assert.equal(p.length,32*64*4);for(const i of [0,31,32,63])assert.ok(Math.abs(p[i*4]-128)<3&&p[i*4+2]>250,'the tile ends flat');
});
test('a hoof tells of its touch once each time it comes down, not while it stands, swings or flies',()=>{
 const said=[],leg={soles:sole(0,0),ahead:1},frame=new THREE.Matrix4().makeRotationY(.5).setPosition(4,2,9),root={},was=hoofTouch.on;hoofTouch.on=t=>said.push(t);
 try{
  const up=()=>leg.soles.forEach(o=>o.w=0),down=()=>leg.soles.forEach(o=>o.w=1);
  up();assert.equal(tellTouch(leg,frame,root,2,false,false),false);down();assert.equal(tellTouch(leg,frame,root,2,false,false),true);
  for(let i=0;i<5;i++)assert.equal(tellTouch(leg,frame,root,2,false,false),false);assert.equal(said.length,1);
  assert.ok(Math.abs(said[0].heading[0]-Math.sin(.5))<1e-9&&Math.abs(said[0].heading[1]-Math.cos(.5))<1e-9);assert.equal(said[0].y,2);assert.equal(said[0].fore,true);assert.equal(said[0].root,root);
  up();tellTouch(leg,frame,root,2,false,false);down();assert.equal(tellTouch(leg,frame,root,2,false,true),false,'a hoof that only brushes the ground while it swings');assert.equal(tellTouch(leg,frame,root,2,false,false),true);
  up();tellTouch(leg,frame,root,2,false,false);down();assert.equal(tellTouch(leg,frame,root,2,true,false),false,'nothing in the air');assert.equal(said.length,2);
 }finally{hoofTouch.on=was;}
});
test('prints lie where the hoof stood, on the slope, as big as the hoof; hard ground keeps none',()=>{
 const slope=(x,z)=>.2*x,{prints}=world((x)=>x>50?null:{deep:.8,white:0,lift:.02},slope);
 assert.ok(prints.hoof({soles:sole(3,5),y:.6,heading:[0,1],fore:true,speed:1}));const q=at(prints,0);assert.ok(Math.abs(q.x-3)<.02&&Math.abs(q.z-5)<.02&&Math.abs(q.y-.6-.026)<.004);
 const m=new THREE.Matrix4();prints.mesh.getMatrixAt(0,m);const up=new THREE.Vector3().setFromMatrixColumn(m,1);assert.ok(Math.abs(up.x/up.y+.2)<1e-6);assert.ok(new THREE.Matrix3().setFromMatrix4(m).determinant()>0);
 const big=new THREE.Vector3().setFromMatrixColumn(m,2).length();prints.hoof({soles:sole(4,5,.045),y:.8,heading:[0,1],fore:true,speed:1});prints.mesh.getMatrixAt(1,m);assert.ok(new THREE.Vector3().setFromMatrixColumn(m,2).length()<big*.8,'a foal leaves small ones');
 assert.equal(prints.hoof({soles:sole(60,5),y:12,heading:[0,1],fore:true,speed:1}),false);assert.equal(prints.hoof({soles:sole(3,9),y:3,heading:[0,1],fore:true,speed:1}),false,'not from a rock or a bridge above');assert.equal(prints.pressed,2);
});
test('a hind hoof set in the print of the fore hoof wipes it out',()=>{
 const {prints}=world(),how=prints.mesh.geometry.getAttribute('how');prints.press(0,0,0,[0,1]);prints.press(0,.05,.03,[0,1]);prints.press(0,.4,0,[0,1]);
 assert.equal(how.getY(0),0);assert.ok(how.getY(1)>0&&how.getY(2)>0);
});
test('one draw call, a fixed number of prints, the oldest go first, and uploads stay small',()=>{
 const PRINTS=200,{scene,prints}=world();assert.equal(prints.mesh.count,1,'ready to be compiled before the first hoof');assert.equal(scene.children.filter(o=>o.isMesh).length,1);
 for(let i=0;i<PRINTS+40;i++){prints.press(0,i,0,[0,1]);assert.ok(prints.mesh.instanceMatrix.updateRanges.length<=65);}
 assert.equal(prints.mesh.count,PRINTS);assert.ok(Math.abs(at(prints,39).x-(PRINTS+39))<.02);assert.equal(prints.mesh.material.uniforms.head.value,PRINTS+40);prints.clear();assert.equal(prints.mesh.count,1);
});
test('the light is that of the sun of the world',()=>{
 const {sun,prints}=world(),u=prints.mesh.material.uniforms;prints.light();assert.ok(Math.abs(u.sunWay.value.x-.6)<1e-6&&Math.abs(u.sunWay.value.y-.8)<1e-6);sun.intensity=1.2;prints.light();assert.equal(u.sunPower.value,1.2);
});
test('horses in the menus leave nothing in the world, and the parts share one module',()=>{
 const f=fs.readFileSync(new URL('../assets/features/hoof-prints.js',import.meta.url),'utf8'),m=fs.readFileSync(new URL('../assets/akhal-motion.js',import.meta.url),'utf8'),ask=/hoof-touch\.mjs\?v=[\w-]+/;
 assert.match(f,/o===G\.scene/);assert.match(f,/mine\?own:others/);assert.equal(f.match(ask)[0],m.match(ask)[0]);
});
