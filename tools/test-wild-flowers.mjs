// The wildflowers of the home meadows (assets/wild-flowers.mjs): sound shapes, drifts with open pasture between them, no flower where none may grow.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {KINDS,driftAt,createWildflowerGeometry,createWildflowers,withGrassEars} from '../assets/wild-flowers.mjs';
import {createGrassFamilyGeometry} from '../assets/grass-families.mjs';
const page=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
test('every kind is a whole plant, close up and far off',()=>{
 assert.equal(KINDS.length,6);
 for(const kind of KINDS){
  const [rich,far]=[true,false].map(r=>createWildflowerGeometry(T,kind,r));
  for(const g of [rich,far]){
   const p=g.attributes.position,n=g.attributes.normal,I=g.index.array,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
   for(const k of ['position','normal','color','petal']){assert.equal(g.attributes[k].count,p.count,kind+' '+k);assert(g.attributes[k].array.every(Number.isFinite),kind+' '+k);}
   for(let i=0;i<n.count;i++)assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<1e-5);
   for(let i=0;i<I.length;i+=3){a.fromBufferAttribute(p,I[i]);b.fromBufferAttribute(p,I[i+1]).sub(a);c.fromBufferAttribute(p,I[i+2]).sub(a);assert(b.cross(c).length()>1e-9,kind+' has a face without a surface');}
   assert(g.attributes.petal.array.some(v=>v===1)&&g.attributes.petal.array.some(v=>v===0),kind+' has petals and green');
   assert(g.boundingBox.min.y>-.01&&g.boundingBox.max.y>.2&&g.boundingBox.max.y<.62,kind+' '+g.boundingBox.max.y);
  }
  assert(rich.index.count/3<2300,kind+' '+rich.index.count/3);assert(far.index.count/3<=240,kind+' far '+far.index.count/3);
  assert(Math.abs(rich.boundingBox.max.y-far.boundingBox.max.y)<.03,'a clump keeps its height when it is drawn lighter');
 }
});
test('flowers stand in drifts of every kind, with more open pasture than flowers',()=>{
 let all=0,sum=0,open=0;const seen=new Set();for(let x=-300;x<300;x+=3)for(let z=-300;z<300;z+=3){const d=driftAt(x,z);assert(d.cover>=0&&d.cover<=1&&KINDS[d.kind]);all++;sum+=d.cover;if(d.cover===0)open++;if(d.cover>.5)seen.add(d.kind);}
 assert.equal(seen.size,KINDS.length);assert(sum/all>.15&&sum/all<.42,String(sum/all));assert(open/all>.45);
});
test('building them takes nothing from the shared stream of chance, and the same place always has the same flowers',()=>{
 const old=Math.random,rooms=[new T.Group(),new T.Group()];let calls=0;Math.random=()=>{calls++;return .5;};
 try{
  const make=()=>createWildflowers({THREE:T,scene:rooms.pop(),heightAt:(x,z)=>x*.01+z*.02,allowed:x=>x>0?1:0}),A=make(),B=make();assert.equal(calls,0);
  const rows=w=>[...w.near,...w.far].flatMap(m=>Array.from({length:m.count},(_,i)=>[...m.instanceMatrix.array.slice(i*16+12,i*16+15)].map(v=>v.toFixed(3)).join())).sort();
  A.tick(0,30,20);for(let x=0;x<=30;x+=.5)B.tick(0,x,20);for(let i=0;i<400;i++)B.tick(0,30,20);
  const a=rows(A),b=rows(B);assert(a.length>60);assert.deepEqual(b,a,'ridden up to or set down there, the meadow is the same');
  for(const r of a){const [x,y,z]=r.split(',').map(Number);assert(x>0,'none where none may grow');assert(Math.abs(y-(x*.01+z*.02-.006))<.002,'each on the ground');}
  assert.equal(calls,0);
 }finally{Math.random=old;}
});
test('grazed to the ground means gone, and a change of the land is sown again',()=>{
 let free=true;const w=createWildflowers({THREE:T,scene:new T.Group(),heightAt:()=>0,allowed:()=>free?1:0,seat:m=>{if(m.elements[12]>30)m.elements[5]*=.1;}});
 w.tick(0,30,20);const rows=()=>[...w.near,...w.far].reduce((n,m)=>n+m.count,0);for(const m of [...w.near,...w.far])for(let i=0;i<m.count;i++)assert(m.instanceMatrix.array[i*16+12]<=30);assert(rows()>40);
 free=false;w.invalidate();w.tick(0,30,20);assert.equal(rows(),0);free=true;w.invalidate(()=>true);for(let i=0;i<400;i++)w.tick(0,30,20);assert(rows()>40);
});
test('the tall grass gets real ears for as many faces, and keeps its leaves',()=>{
 const old=createGrassFamilyGeometry(T,2),g=withGrassEars(T,old),leaves=(old.index.count-84);assert.equal(g.index.count,old.index.count);assert.deepEqual([...g.index.array.slice(0,leaves)],[...old.index.array.slice(0,leaves)]);
 const kept=Math.max(...old.index.array.slice(0,leaves))+1;for(const [k,n] of [['position',3],['normal',3],['color',3],['uv',2]]){assert.equal(g.attributes[k].count,g.attributes.position.count);assert(g.attributes[k].array.every(Number.isFinite));if(k!=='normal')assert.deepEqual([...g.attributes[k].array.slice(0,kept*n)],[...old.attributes[k].array.slice(0,kept*n)],k);}
 assert(Math.max(...g.index.array)<g.attributes.position.count);assert(Math.abs(g.boundingBox.max.y-old.boundingBox.max.y)<.30&&g.boundingBox.min.y>=-1e-6);assert.equal(g.userData.grassFamily.id,2);
 assert.match(page,/mixedSward\.ready\.then\(sward=>\{const tall=sward\?\.basalMeshes\?\.\[2\];if\(tall\)tall\.geometry=withGrassEars/);
});
test('the ranch uses them in place of the painted cards, and snow covers them',()=>{
 assert.match(page,/createWildflowers\(\{THREE,scene,heightAt:groundH/);assert.match(page,/flow\.visible=false;/);assert.match(page,/wildflowers\.tick\(t,px,pz,camera\.position\.x,camera\.position\.z\)/);
 assert.match(readFileSync(new URL('../assets/wreath-road/winter.js',import.meta.url),'utf8'),/UNDER=\/[^/]*Wildflowers/);
});
