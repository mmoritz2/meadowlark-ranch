/* The horses of the night at Wrenfell Keep: their hours, their ways through the air, and that nobody loses one it is making friends with. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return {url:new URL('../assets/vendor/three/build/three.module.js','${import.meta.url}').href,shortCircuit:true};return n(s,c);}`));
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),T=await import('three'),N=await import('../assets/night-herd/plan.mjs'),{KEEP,HERD}=N;
const path=way=>{const c=new T.CatmullRomCurve3(way.map(p=>new T.Vector3(...p)),false,'centripetal');return Array.from({length:301},(_,i)=>c.getPointAt(i/300));};
const EYES=[[-268,-44],[-279,-60],[-300,-70],[-250,-95],[-280,-125],[-280,-90],[-262,-66],[-296,-58]],SPOTS=[[-279,-64.5],[-287,-60],[-271,-69],[-280,-74],[-275,-55]];
const inWall=p=>Math.hypot(p.x-KEEP.x,p.z-KEEP.z)<KEEP.r+1.4&&p.y<KEEP.top;
test('they are there in the dark and nowhere else',()=>{
 for(const t of[.2,.34,.5,.7,.84])assert(!N.comes(t)&&!N.stays(t),'by day '+t);for(const t of[.88,.95,0,.05])assert(N.comes(t)&&N.stays(t),'at night '+t);assert(!N.comes(.12)&&N.stays(.12),'nobody arrives just before the morning');
 const elev=t=>-12+66*(.5-.5*Math.cos(t*Math.PI*2));assert(elev(N.COME)<0&&elev(N.GO)<3,'dark enough');assert((1-N.COME+N.GO)*480>120,'a night that is long enough to make friends');});
test('the way in comes over the wall and ends softly on the grass',()=>{
 for(const e of EYES)for(const s of SPOTS)for(let i=0;i<3;i++){const p=path(N.wayIn({x:e[0],z:e[1]},{x:s[0],z:s[1]},i)),end=p.at(-1);
  assert(Math.hypot(end.x-s[0],end.z-s[1])<.01&&Math.abs(end.y)<.01);assert(Math.hypot(p[0].x-KEEP.x,p[0].z-KEEP.z)>120,'it begins far away');
  assert(!p.some(inWall),'through the tower, seen from '+e+' to '+s+' '+i);assert(p.every(q=>q.y>-.02),'below the grass');const near=p.filter(q=>Math.hypot(q.x-s[0],q.z-s[1])>9);assert(near.every(q=>q.y>1.8),'it skims the ground too early');}});
test('the way out leads up and away, never through the tower',()=>{
 for(const e of EYES)for(const s of SPOTS)for(let h=0;h<6.2;h+=.9){const p=path(N.wayOut({x:s[0],z:s[1]},h,{x:e[0],z:e[1]},1));assert(!p.some(inWall),'through the tower '+[e,s,h]);assert(p.at(-1).y>50&&Math.hypot(p.at(-1).x-s[0],p.at(-1).z-s[1])>130);let low=0;for(const q of p){assert(q.y>low-1.5,'down again');low=Math.max(low,q.y);}}});
test('a startled one jumps into the air and comes down a little further on',()=>{for(const [a,b]of[[SPOTS[0],SPOTS[1]],[SPOTS[2],SPOTS[4]],[SPOTS[0],SPOTS[0]]]){const p=path(N.hop({x:a[0],z:a[1]},{x:b[0],z:b[1]})),top=Math.max(...p.map(q=>q.y));assert(top>2.5&&top<9);assert(p.every(q=>q.y>-.05));}});
test('slowly up and slowly down',()=>{assert(N.pace(0,200)<3&&N.pace(60,200)===14.5&&N.pace(200,0)<2);for(let s=0;s<200;s++)assert(N.pace(s,200-s)>1.4);});
test('one that is making friends stays when the morning comes',()=>{assert(N.mayLeave({trust:0}));for(const m of[{trust:40},{trust:0,follow:true},{trust:0,taming:true},{trust:0,pending:{}}])assert(!N.mayLeave(m));assert(N.mayLeave({trust:40},.4)&&!N.mayLeave({trust:40,follow:true},.4),'it does not wait all day, unless it walks with somebody');});
test('three of them, each with a coat of the catalogue, and the feathers lie where one can see them',()=>{
 const rows=read('assets/expansion-horses.js');assert.equal(HERD.own.length,HERD.n);for(const w of HERD.own){assert.equal(w.breed,'barnowl');assert(rows.includes(`'${w.variant}','${w.body}','${w.mane}'`),w.variant);}
 assert.equal(N.FEATHERS.length,3);for(const f of N.FEATHERS)assert(Math.hypot(f.x-KEEP.x,f.z-KEEP.z)<14&&f.up>.2&&f.up<.7);assert(Math.hypot(HERD.x-KEEP.x,HERD.z-KEEP.z)>HERD.r+KEEP.r+6,'they land among the fallen stones');});
test('wired in: the feature, the words for chat and save, and no second herd after one is tamed',()=>{
 const w=read('assets/features/world.js'),f=read('assets/features/night-herd.js');assert.match(read('assets/features/index.js'),/wOutcrops,nightHerd,/);assert.match(w,/HERD_KINDS=\[\.\.\.WILD_HERDS,\{id:'hob'\},\{id:'owls'\}\]/);assert.match(read('assets/ranch-shape.mjs'),/herd:G=>ids\(G\.worldPkg\.HERD_KINDS\)/);assert.match(w,/if\(!m\.herd\.night\)H2\.respawn\.push/);assert.match(w,/if\(m\.fly\)\{m\.fly\(dt,t\);continue;\}/);assert.match(f,/wildSeen\?\.owls/);});
