/* The herd in the sky without a screen. node --test tools/test-sky-herd.mjs */
import test from 'node:test';import assert from 'node:assert/strict';
import {fakeGame} from './air-school/fake-game.mjs';import {createSkyHerd,buildHerdBody,buildHerdWings,HERD_PLACES,FREE_PLACE} from '../assets/sky-herd.mjs';
const settled=async p=>{let v='open';p.then(x=>v=x);await new Promise(r=>setTimeout(r));return v;};
test('horses, not birds: 2 draw calls and at most 900 triangles each',async()=>{
 const n=buildHerdBody().triangles+buildHerdWings().triangles;assert.ok(n<=900&&n>400,n);const {G}=await fakeGame(),h=createSkyHerd(G);
 assert.equal(G.scene.children.length,3,'nothing before the first pass');h.update(.016,1);assert.equal(h.snapshot().made,false);assert.equal(h.snapshot().drawCalls,0);
 const p=h.pass({from:{x:-90,y:40,z:0},to:{x:90,y:44,z:10},seconds:20});h.update(.016,1);const s=h.snapshot();assert.equal(s.drawCalls,2);assert.ok(s.triangles<=7*900);assert.equal(s.count,7);
 for(let i=0;i<60*21;i++)h.update(1/60,i/60);assert.equal(await settled(p),'done');assert.equal(h.snapshot().drawCalls,0);h.dispose();assert.equal(G.scene.children.length,3);h.dispose();});
test('they keep apart, fly the way they look, and nobody jumps',async()=>{
 const {G}=await fakeGame(),h=createSkyHerd(G);h.circle({x:0,z:0,r:45,y:40,seconds:60});let was=null;
 for(let i=0;i<60*50;i++){h.update(1/60,i/60);const m=HERD_PLACES.map((_,k)=>h.member(k));if(was&&i>120)m.forEach((a,k)=>{const d=Math.hypot(a.x-was[k].x,a.y-was[k].y,a.z-was[k].z);assert.ok(d<.45,'member '+k+' moved '+d);if(d>.05){const go=Math.atan2(a.x-was[k].x,a.z-was[k].z);assert.ok(Math.cos(go-a.heading)>.55,'member '+k+' slides '+Math.cos(go-a.heading));}});was=m;
  if(i>600)for(let a=0;a<7;a++)for(let b=a+1;b<7;b++)assert.ok(Math.hypot(m[a].x-m[b].x,m[a].y-m[b].y,m[a].z-m[b].z)>3.2,a+' '+b+' too near');
  if(i>600){const f=h.freePlace;for(const a of m)assert.ok(Math.hypot(a.x-f.x,a.y-f.y,a.z-f.z)>3.4,'the free place is free');}}});
test('only the white mare comes down, and goes back up',async()=>{
 const {G}=await fakeGame(),h=createSkyHerd(G);h.circle({x:0,z:0,r:40,y:45,seconds:80});for(let i=0;i<600;i++)h.update(1/60,i/60);const p=h.dipLead({x:0,y:16,z:0},10);let low=99,others=99;
 for(let i=0;i<60*14;i++){h.update(1/60,i/60);low=Math.min(low,h.lead.y);for(let k=1;k<7;k++)others=Math.min(others,h.member(k).y);}assert.ok(low<17.5,low);assert.ok(others>38,others);assert.equal(await settled(p),'done');assert.ok(h.lead.y>42);});
test('a pass can be cut short, and follow keeps the free place on the right',async()=>{
 const {G}=await fakeGame(),h=createSkyHerd(G),a=h.pass({from:{x:0,y:30,z:0},to:{x:90,y:30,z:0}});h.update(.1,0);const b=h.pass({from:{x:0,y:30,z:0},to:{x:0,y:30,z:90},seconds:12});assert.equal(await settled(a),'cancelled');h.dispose();assert.equal(await settled(b),'cancelled');
 const h2=createSkyHerd(G);let t0=0;h2.follow(t=>({x:0,y:30,z:t*8,heading:0}));for(let i=0;i<600;i++)h2.update(1/60,t0+=1/60);const f=h2.freePlace,l=h2.lead;assert.ok(l.x-f.x>3.5,'heading 0 looks along +z, right is -x');assert.ok(Math.abs(FREE_PLACE[1])>4);h2.follow(null);assert.equal(h2.snapshot().drawCalls,0);});
test('a real body takes a place only near the eye, never more than three',async()=>{
 const {G}=await fakeGame(),got=[];const h=createSkyHerd(G,{nearBody:i=>{const o={i,on:false,n:0,show(v){o.on=v;},setFlight(s){o.n++;o.s=s;},dispose(){o.gone=true;}};got.push(o);return o;}});G.camera.position.set(0,40,0);h.circle({x:0,z:0,r:12,y:40,seconds:30});for(let i=0;i<300;i++)h.update(1/60,i/60);
 assert.equal(got.filter(o=>o.on).length,3);assert.ok(got[0].s&&Number.isFinite(got[0].s.x));G.camera.position.set(900,0,0);h.update(1/60,9);assert.equal(got.filter(o=>o.on).length,0);h.dispose();});
