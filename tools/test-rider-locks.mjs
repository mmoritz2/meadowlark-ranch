// The girl's grown hairstyles: the files, and how what hangs down moves. node --test tools/test-rider-locks.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
import * as T from '../assets/vendor/three/build/three.module.js';
import {LOCK_STYLES,isLockStyle,read,createLocks,moveHair,clothes,HAIR,HAIR_TIME} from '../assets/rider-locks.mjs?v=1';
const root=new URL('../',import.meta.url),at=p=>fileURLToPath(new URL(p,root)),file=n=>{const b=fs.readFileSync(at('assets/models/rider/locks/'+n+'.bin'));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
globalThis.fetch=async url=>new Response(fs.readFileSync(fileURLToPath(new URL(String(url).replace(/[?].*/,'')))));
const all=LOCK_STYLES.flatMap(s=>[s.id,s.id+'-h']);

test('fifteen styles, each with its file, the one that goes under a helmet, and its little picture',()=>{
 assert.equal(LOCK_STYLES.length,15);assert.equal(new Set(LOCK_STYLES.map(s=>s.id)).size,15);assert(isLockStyle('braid')&&!isLockStyle('ponytail'));
 assert.deepEqual(fs.readdirSync(at('assets/models/rider/locks')).filter(f=>f.endsWith('.bin')).sort(),all.map(n=>n+'.bin').sort());
 for(const n of all)assert(fs.statSync(at('assets/models/rider/locks/'+n+'.bin')).size<1.75e6,n+' stays light');
 for(const s of LOCK_STYLES)assert(fs.statSync(at('assets/textures/rider-hair/'+s.id+'.webp')).size<14000,s.id);
});

test('every point belongs to her head or to a chain, and no hair hangs before her eyes',()=>{
 for(const n of all){
  const {geometry:g,chains,bones}=read(T,file(n)),p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;let low=9;
  assert(bones<=80,n+' '+bones+' bones');for(const c of chains){assert(c.pts.length>=3&&c.pts.length<=12,n);for(const l of c.len)assert(l>.004&&l<.09,n+' '+l);}
  for(const i of g.index.array)assert(i<p.count,n);
  const drawn=new Set(g.index.array);
  for(const i of drawn){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);low=Math.min(low,y);
   assert(Math.abs(sw.getX(i)+sw.getY(i)+sw.getZ(i)+sw.getW(i)-1)<.02,n+' weights');for(let k=0;k<4;k++)assert(si.getComponent(i,k)<bones,n);
   assert(!(y<(n.endsWith('-h')?1.755:1.765)&&y>1.66&&Math.abs(x)<.055&&z>.055),`${n}: hair before her eyes at ${[x,y,z].map(v=>v.toFixed(3))}`);}
  assert(low>1.05,n+' reaches '+low);
  if(n.endsWith('-h'))for(let i=0;i<g.index.count;i+=3)assert(Math.min(...[0,1,2].map(k=>p.getY(g.index.getX(i+k))))<1.801,n+': nothing is drawn inside the helmet');
 }
});

function girl(){
 const body=new T.SkinnedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial()),names={root:[0,0,0],spine_03:[0,1.383,-.003],neck_01:[0,1.577,-.041],Head:[0,1.642,-.011]},bones=[];let up=null;
 for(const [n,q]of Object.entries(names)){const b=new T.Bone();b.name=n;b.position.set(...q);if(up){b.position.sub(new T.Vector3(...names[up.name]));up.add(b);}bones.push(b);up=b;}
 const g=new T.Group();g.add(bones[0],body);g.updateMatrixWorld(true);body.bind(new T.Skeleton(bones));const parts=new Map(['hair_main','hairband'].map(n=>{const m=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial());return [n,m];}));
 return {g,rig:{body,bones:{Head:bones[3]}},parts,head:bones[3]};
}
async function wearing(name,o){const G=girl(),hair=createLocks(T,G.rig,G.parts,o);hair.wants(...name.split('+').slice(0,1),name.endsWith('+h'));await hair.ready();return {...G,hair};}
const stretch=h=>Math.max(...h.chains.flatMap(c=>c.len.map((l,i)=>Math.abs(c.p[i+1].distanceTo(c.p[i])/l-1)))),tips=h=>h.chains.map(c=>c.p.at(-1).clone());

test('at a gallop it flies behind her, keeps its length and comes to rest again',async()=>{
 HAIR_TIME.step=1/60;
 for(const n of ['long','braid','twinbraids','curls','boxbraids+h','sidebraid','curlypony']){
  const {g,hair}=await wearing(n);assert(hair.on,n);for(let i=0;i<240;i++)hair.move();const still=tips(hair);let worst=0,back=0;
  for(let i=1;i<=300;i++){g.position.set(0,.04*Math.sin(i/60/.45*2*Math.PI),i/60*12.5);g.updateMatrixWorld(true);hair.move();worst=Math.max(worst,stretch(hair));if(i>200)back+=tips(hair).reduce((s,p,k)=>s+(p.z-g.position.z)-still[k].z,0)/hair.chains.length/100;
   for(const c of hair.chains)for(const p of c.p)assert(Number.isFinite(p.x+p.y+p.z),n);}
  assert(worst<.012,n+' stretches '+worst);assert(back<-.05,n+' flies back '+back);
  // …when she reins in, and when she stops dead
  const end=g.position.clone();for(let i=0;i<600;i++)hair.move();const now=tips(hair);now.forEach((p,k)=>{const d=p.sub(end).distanceTo(still[k]);assert(d<.075,n+' rests '+d+' m from where it lay '+p.toArray().map(v=>v.toFixed(2))+' '+still[k].toArray().map(v=>v.toFixed(2)));});hair.dispose();
 }
 HAIR_TIME.step=null;
});

test('it lies on her clothes, not in them',async()=>{
 HAIR_TIME.step=1/60;for(const n of ['long','waves','twinbraids','sidebraid','braid']){const {hair}=await wearing(n);for(let i=0;i<300;i++)hair.move();
  for(const c of hair.chains)c.p.forEach((p,i)=>{if(!i)return;const h=clothes(p.x,p.y,p.z),room=Math.max(h.side,h.up);assert(room>Math.min(-.012,c.room[i].body-.012),`${n}: ${room.toFixed(3)} at ${p.toArray().map(v=>v.toFixed(2))}`);});hair.dispose();}HAIR_TIME.step=null;
});

test('a jump across the valley takes the hair along, time that stands still holds it, and far riders spare the work',async()=>{
 const {g,hair,head}=await wearing('long'),eye=new T.Vector3(0,1.6,3),valley=new T.Scene();valley.add(g);for(let i=0;i<120;i++)moveHair(1/60,eye);
 const was=tips(hair);g.position.set(300,2,-120);g.updateMatrixWorld(true);moveHair(1/60,g.position);tips(hair).forEach((p,i)=>assert(p.sub(g.position).distanceTo(was[i])<.05,'it came along'));assert(stretch(hair)<.012);
 const held=tips(hair);for(let i=0;i<30;i++)moveHair(0,g.position,{x:9,z:9});tips(hair).forEach((p,i)=>assert(p.distanceTo(held[i])<1e-6,'a photograph'));
 hair.move();tips(hair).forEach((p,i)=>assert(p.distanceTo(held[i])<1e-6,'in the game only the game moves it'));
 const steps=hair.stats.steps;for(let i=0;i<30;i++)moveHair(1/60,new T.Vector3(300,2,-120+HAIR.near+5));assert.equal(hair.stats.steps,steps,'nobody sees it swing from there');
 const s=hair.mesh.boundingSphere.clone().applyMatrix4(hair.mesh.matrixWorld);assert(s.center.distanceTo(new T.Vector3().setFromMatrixPosition(head.matrixWorld))<.01,'the camera looks for it where she is');
 // wind from the west moves it east
 const calm=tips(hair);for(let i=0;i<240;i++)moveHair(1/60,g.position,{x:6,z:0});assert(tips(hair).reduce((a,p,i)=>a+p.x-calm[i].x,0)>.05,'it feels the wind');
 // a rider who left costs nothing any more, and comes back with the next pose
 const all=HAIR.live.size;valley.remove(g);moveHair(1/60,g.position);assert.equal(HAIR.live.size,all-1,'gone home');valley.add(g);hair.move();assert.equal(HAIR.live.size,all,'back again');
 const n=HAIR.live.size;hair.off();assert(!hair.on);assert.equal(HAIR.live.size,n-1,'taken off, it is forgotten');hair.dispose();HAIR.driven=false;
});

test('a new style waits for its file on the old one; a helmet never sits on open hair',async()=>{
 const {hair,rig}=await wearing('bob');let told=0;rig.onHair=()=>told++;assert.equal(hair.wants('halfup',false),true,'she keeps the bob meanwhile');assert.equal(hair.name,'bob');await hair.ready();assert.equal(hair.name,'halfup');assert.equal(told,1);
 await new Promise(r=>setTimeout(r,50));assert.equal(hair.wants('halfup',true),true,'its helmet file came along');assert.equal(hair.name,'halfup-h');assert.equal(hair.wants('buns',false),false);hair.dispose();
});
