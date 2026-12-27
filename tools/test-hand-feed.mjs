/* Feeding from the flat hand, without the game: what lies on her palm, which places of his mouth are followed, how he chews.
   The rest is looked at in the running game (tools/qa-hands-on.cjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {TREATS,buildTreat} from '../assets/hand-treats.mjs';
import {TIMES,chewAt,lipSkin} from '../assets/hand-feed.mjs';

test('every food the game knows can lie on her hand, and fresh grass',()=>{
 const page=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8'),at=page.indexOf('const FOODS3={'),foods=[...page.slice(at,page.indexOf('};',at)).matchAll(/^(?:const FOODS3=\{| )(\w+):\{hunger/gm)].map(m=>m[1]);
 assert.ok(foods.length>=8);for(const k of [...foods,'grass'])assert.ok(TREATS.includes(k),k);
});
test('each treat is two bites, small enough for a palm, lies on it and is cheap to draw',()=>{
 for(const k of TREATS){const bites=buildTreat(T,k);assert.equal(bites.length,2,k);let points=0;const all=new T.Box3();
  for(const b of bites){const g=b.geometry,p=g.attributes.position;points+=p.count;for(const v of p.array)assert.ok(Number.isFinite(v),k);for(const v of g.attributes.color.array)assert.ok(v>=0&&v<=1.01,k);g.computeBoundingBox();all.union(g.boundingBox);}
  const s=all.getSize(new T.Vector3());assert.ok(s.x>.05&&s.x<.19,k+' '+s.x);assert.ok(s.z<.10,k+' '+s.z);assert.ok(all.min.y>-.012&&all.max.y<.062,k+' '+all.min.y+' '+all.max.y);assert.ok(points<26000,k);
  // the first bite is the one at her fingertips, nearer to him
  const mid=bites.map(b=>b.geometry.boundingBox.getCenter(new T.Vector3()).x);assert.ok(mid[0]>mid[1],k);}
});
test('he chews in circles, never with a jerk',()=>{
 let last=chewAt(0);const seen={open:0,left:0,right:0};for(let t=.01;t<TIMES.chew;t+=.01){const c=chewAt(t);assert.ok(c.open>=0&&c.open<=1);assert.ok(Math.abs(c.open-last.open)<.12&&Math.abs(c.side-last.side)<.12);seen.open=Math.max(seen.open,c.open);seen.left=Math.min(seen.left,c.side);seen.right=Math.max(seen.right,c.side);last=c;}
 assert.ok(seen.open>.95&&seen.left<-.95&&seen.right>.95);
});
test('only what goes with his lips and chin is followed, and not too much of it',()=>{
 const g=new T.BufferGeometry(),n=4000,j=new Uint16Array(n*4),w=new Float32Array(n*4);for(let i=0;i<n;i++){j[i*4]=i%4;j[i*4+1]=3;w[i*4]=i%8<4?.8:.2;w[i*4+1]=1-w[i*4];}
 g.setAttribute('skinIndex',new T.BufferAttribute(j,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4));const a=lipSkin(g,i=>i===2,90);assert.ok(a.length>60&&a.length<=95);for(const i of a)assert.ok(i%4===2&&i%8<4);assert.deepEqual(lipSkin(new T.BufferGeometry(),()=>true),[]);
});
test('the picture of the button is there and small',()=>{assert.ok(statSync(new URL('../assets/hands/treat.webp',import.meta.url)).size<14000);});
