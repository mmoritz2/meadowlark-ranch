// The game lowers its picture quality by itself on a slow machine. That must not halt it: the middle grass is sown anew a few cells a frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {createMeadowDistance} from '../assets/meadow-cover.js';
const make=q=>{const state={q},m=createMeadowDistance({THREE:T,scene:new T.Scene(),canGrow:(x,z)=>Math.hypot(x-20,z+10)>9,heightAt:(x,z)=>Math.sin(x*.05)*2+Math.cos(z*.04),managedAt:()=>0,getQuality:()=>state.q});return {m,state};};
const same=(a,b,K)=>{const x=a.instanceMatrix.array,y=b.instanceMatrix.array;assert.equal(x.length,y.length);for(let i=0;i<x.length;i++)assert.equal(x[i],y[i],'place '+i);const c=a.instanceColor.array,d=b.instanceColor.array;for(let i=0;i<c.length;i++)assert.equal(c[i],d[i],'colour '+i);};
test('another quality is sown a few cells a frame, and ends as if it had been so from the start',()=>{
 const {m,state}=make('high');m.tick(0,5,5);assert.equal(m.waiting,0,'the first meadow stands at once');const before=m.mesh.instanceMatrix.version;
 state.q='medium';m.tick(1,5,5);assert.ok(m.waiting>=324-3,'only three cells in the first frame: '+m.waiting);assert.equal(m.mesh.instanceMatrix.version,before,'the old rows stay in sight meanwhile');
 let n=0,most=324;while(m.waiting&&n++<2000){const w=m.waiting;m.tick(1,5,5);assert.ok(w-m.waiting<=3);most=m.waiting;}
 assert.equal(most,0);assert.equal(m.mesh.instanceMatrix.version,before+1,'sent once, when all is sown');const other=make('medium').m;other.tick(0,5,5);same(m.mesh,other.mesh);
});
test('riding on meanwhile loses no cell, and a far jump plants at once',()=>{
 const {m,state}=make('high');m.tick(0,5,5);state.q='low';let x=5;for(let i=0;i<40;i++){x+=.6;m.tick(1,x,5);}assert.ok(m.waiting>0);for(let n=0;n<3000&&m.waiting;n++)m.tick(1,x,5);
 const other=make('low').m;other.tick(0,x,5);same(m.mesh,other.mesh);
 state.q='high';m.tick(2,x,5);assert.ok(m.waiting>0);m.tick(3,x+300,5);assert.equal(m.waiting,0);const third=make('high').m;third.tick(0,x+300,5);same(m.mesh,third.mesh);
});
