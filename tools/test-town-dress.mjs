import {LANE_THINGS} from '../assets/lane-things.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../assets/vendor/three/build/three.module.js';
import {plank,upright,splitRail,driftwood,looseInto,pile,readFence,paddockFence,corral,arenaFloor,arenaSand,wallRuns,wallStretch,laneWall,wallPier,joinGeometries,copeInto,pierCap,gateArch,wallMaterial,TOWN_DRESS} from '../assets/town-dress.mjs';
import {ESTATE_LOOKS} from '../assets/estate-outbuildings.mjs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),hill=(x,z)=>Math.sin(x*.05)*1.4+Math.cos(z*.07)*.9;
const outward=s=>{let v=0;for(let i=0;i<s.position.length;i+=9){const p=s.position,a=[p[i],p[i+1],p[i+2]],b=[p[i+3],p[i+4],p[i+5]],c=[p[i+6],p[i+7],p[i+8]];v+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}return v;};
const finite=g=>{for(const n of Object.keys(g.attributes))for(const v of g.attributes[n].array)assert.ok(Number.isFinite(v),n);};
function ring(A=20,B=15){   // the plain boxes as assets/features/world.js lays them
 const list=[],box=(w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d));m.position.set(x,y,z);list.push(m);return m;};let prev=null;
 for(let k=0;k<=36;k++){const t=k/36*Math.PI*2,x=Math.cos(t)*A,z=Math.sin(t)*B,y=hill(x,z);if(k%2===0)box(.18,1.1,.18,x,y+.55,z);
  if(prev&&k!==27&&k!==28){const r=box(Math.hypot(x-prev.x,z-prev.z),.09,.07,(x+prev.x)/2,(y+prev.y)/2+.9,(z+prev.z)/2);r.rotation.y=-Math.atan2(z-prev.z,x-prev.x);}prev={x,z,y};}
 for(const s of[-1,1])box(.2,3.2,.2,s*2.6,hill(s*2.6,-B)+1.6,-B);return list;
}
test('a board and a post are closed solids that face outwards',()=>{
 assert.ok(Math.abs(outward(plank(2,.135,.026))-2*.135*.026)<2*.135*.026*.06);
 assert.ok(outward(upright([[1,1],[1,-1],[-1,-1],[-1,1]].map(p=>p.map(v=>v*.1)),[[0,1],[1,1]]))>0);assert.ok(outward(splitRail(3,.06))>3*.06*.06*.9);
 const pier=wallPier(T,{x:0,z:0,dir:[.6,.8],ground:()=>0}),p=pier.attributes.position,n=pier.attributes.normal,I=pier.index.array,v=k=>new T.Vector3().fromBufferAttribute(p,k);
 for(let i=0;i<I.length;i+=3){const a=v(I[i]),f=v(I[i+1]).sub(a).cross(v(I[i+2]).sub(a)).normalize(),m=new T.Vector3().fromBufferAttribute(n,I[i]);assert.ok(f.dot(m)>.99&&m.x*a.x+m.z*a.z>0);}
});
test('the old boxes are read as posts and rails, and a hidden one is left out',()=>{
 const s=ring(),f=readFence(T,s);assert.equal(f.posts.length,21);assert.equal(f.rails.length,34);s[0].visible=false;assert.equal(readFence(T,s).posts.length,20);
 for(const r of f.rails)assert.ok(Math.abs(Math.hypot(r.a[0]/20,r.a[2]/15)-1)<.01,'a rail runs from post to post');
});
test('driftwood is a closed trunk facing outwards, and every loose stone lies where the plain one lay',()=>{
 for(let k=0;k<12;k++){const s=driftwood(k,2.4,.16),v=outward(s);assert.ok(v>2.4*.16*.16*1.4&&v<2.4*.16*.16*5,k+' '+v);}
 const p=pile(T);looseInto(T,p,'stone',[{x:10,y:1,z:5,sx:1,sy:.6,sz:1,c:'#96512f'}]);const g=p.geometry(),b=g.boundingBox;finite(g);assert.ok(b.min.x>8.8&&b.max.x<11.2&&b.min.y>.2&&b.max.y<1.8);
});
test('the show fence stands on the hill and leaves the way in open',()=>{
 const p=paddockFence(T,readFence(T,ring()),{ground:hill}),g=p.geometry();finite(g);const a=g.attributes.position;let low=0;
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i)-hill(x,a.getZ(i)),z=a.getZ(i);assert.ok(y>-.75&&y<4.2);if(y>.15&&y<2.4&&z<-13.8&&Math.abs(x)<2.2)low++;}
 assert.equal(low,0,'nothing between the sign posts below a rider');assert.ok(p.triangles<30000);
});
test('the corral follows its boxes and has a trough and a crib',()=>{
 const f=readFence(T,ring(14,14)),bare=corral(T,f,{ground:hill}),full=corral(T,f,{ground:hill,troughAt:[-11,3],cribAt:[0,-11]});finite(full.geometry());assert.ok(full.pieces>bare.pieces+20);
});
test('the arena floor lies on the ground and faces the sky',()=>{
 const g=arenaFloor(T,{A:19.9,B:14.9,ground:hill}),p=g.attributes.position,I=g.index.array;finite(g);
 for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-hill(p.getX(i),p.getZ(i))-.035)<1e-4);
 for(let i=0;i<I.length;i+=3){const[a,b,c]=[I[i],I[i+1],I[i+2]].map(k=>new T.Vector3().fromBufferAttribute(p,k));assert.ok(b.sub(a).cross(c.sub(a)).y>0);}
});
test('the sand refuses to be laid when the home arena changes its shader',()=>{
 const home=new T.MeshStandardMaterial(),m=arenaSand(T,home,{x:1,z:2,A:20,B:15,name:'t',dress(){}});
 assert.throws(()=>m.onBeforeCompile({uniforms:{},vertexShader:'',fragmentShader:'void main(){}'}),/home arena footing/);
 const ground=read('assets/ground-realism.mjs')+read('assets/ranch-arrival-art.js');assert.ok(ground.includes('vec2(23.5,18.5)'));
});
const rec=(run,x,z,rotation,visible=true)=>({run,x,z,rotation,body:{visible}});
test('wall pieces join into runs; a missing piece opens the wall; corners have no pier',()=>{
 const row=Array.from({length:6},(_,i)=>rec(0,3.05+i*6.1,0,0)),side=Array.from({length:3},(_,i)=>rec(1,0,3.05+i*6.1,-Math.PI/2));
 const whole=wallRuns([...row,...side]);assert.equal(whole.length,2);assert.ok(Math.abs(whole[0].length-36.6)<1e-6);assert.equal(whole[0].freeA,false,'corner');assert.equal(whole[0].freeB,true);
 row[3].body.visible=false;assert.equal(wallRuns(row).length,2);
});
test('the wall leans in, faces outwards on both sides and is closed by its cope stones',()=>{
 const run={a:[0,0],dir:[1,0],length:24.4},q=wallStretch(T,run,{ground:hill}),g=q.geometry,p=g.attributes.position,n=g.attributes.normal;finite(g);
 for(let i=0;i<p.count;i++)assert.ok(n.getZ(i)*p.getZ(i)>0,'normals point away from the core');
 const w=q.cope.reduce((s,c)=>s+c.w/1.16,0);assert.ok(w>23.5&&w<25.2,'stones shoulder to shoulder '+w);for(const c of q.cope)assert.ok(c.d>=.58);
 const pl=pile(T);copeInto(T,pl,q.cope);pierCap(T,pl,{x:0,z:0,dir:run.dir,y:2.6});finite(pl.geometry());
 const j=joinGeometries(T,[g,wallPier(T,{x:0,z:0,dir:[1,0],ground:hill})]);finite(j);assert.ok(Math.max(...j.index.array)<j.attributes.position.count);
});
test('a lane wall follows its bends, stays low enough to jump and is closed at both ends',()=>{
 const line=Array.from({length:14},(_,i)=>[i*1.1,Math.sin(i*.35)*3]),w=laneWall(T,line,{ground:hill}),g=w.geometry,p=g.attributes.position,I=g.index.array;finite(g);assert.ok(w.length>14&&w.length<19);
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.min(...line.map(q=>Math.hypot(q[0]-x,q[1]-z)));assert.ok(d<.85,'near its line '+d);assert.ok(p.getY(i)-hill(x,z)<.80);}
 let v=0;const at=k=>[p.getX(k),p.getY(k),p.getZ(k)];for(let i=0;i<I.length;i+=3){const[a,b,c]=[at(I[i]),at(I[i+1]),at(I[i+2])];v+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}
 for(const c of w.cope)assert.ok(c.y+c.h/2-hill(c.x,c.z)<1.12,'a stone sticks up too far');
 const n=g.attributes.normal,first=p.count-10;for(let k=0;k<2;k++){const i=p.count-20+k*10+2,dir=k?1:-1;assert.ok(n.getX(i)*dir>.7,'the end faces away from the wall');}
});
test('two stretches of one run meet without a step',()=>{
 const run={a:[5,9],dir:[0,1],length:48.8},a=wallStretch(T,run,{from:0,to:24.4,ground:hill}).geometry.attributes.position,b=wallStretch(T,run,{from:24.4,to:48.8,ground:hill}).geometry.attributes.position;
 const end=(p,z)=>{const o=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i)-z)<1e-4)o.push(p.getX(i).toFixed(4)+','+p.getY(i).toFixed(4));return[...new Set(o)].sort();};assert.deepEqual(end(a,33.4),end(b,33.4));
});
test('a rider passes under the gate arch',()=>{const p=pile(T),a=gateArch(T,p,{x:0,z:0,dir:[1,0],ground:hill});assert.ok(a.beam-Math.max(hill(-2.75,0),hill(2.75,0))>3.9);assert.ok(a.signY-.25-hill(0,0)>2.8);finite(p.geometry());});
test('the wall keeps the snow: its normal step is still the one winter writes into',()=>{
 const m=wallMaterial(T,{map:null,normalMap:null}),old=T.ShaderChunk.normal_fragment_maps;T.ShaderChunk.normal_fragment_maps=old+'\n/*snow*/';
 try{const s={fragmentShader:'#include <map_fragment>\n#include <normal_fragment_maps>',uniforms:{}};m.onBeforeCompile(s);assert.ok(s.fragmentShader.includes('/*snow*/'));assert.ok(s.fragmentShader.includes('wallOther)*2.0-1.0'));}finally{T.ShaderChunk.normal_fragment_maps=old;}
});
test('the four pictures are free ones, unchanged since they were listed',()=>{
 const list=JSON.parse(read('assets/textures/towns/manifest.json'));assert.deepEqual(list.map(q=>q.license),['CC0-1.0','CC0-1.0']);const names=new Set(Object.values(TOWN_DRESS.files).map(f=>f.split('/').pop()));
 for(const q of list)for(const f of q.files){const at=new URL('assets/textures/towns/'+f.output.file,root);assert.ok(names.delete(f.output.file));assert.equal(statSync(at).size,f.output.bytes);assert.equal(createHash('sha256').update(readFileSync(at)).digest('hex'),f.output.sha256);}assert.equal(names.size,0);
});
test('every look a town asks for exists',()=>{for(const f of['assets/features/world.js','assets/features/world-quarters.js','assets/features/market-summon-keys-pets.js'])for(const m of read(f).matchAll(/look:'([a-z]+)'/g))assert.ok(ESTATE_LOOKS[m[1]],m[1]);});
test('the things beside the lanes are whole, stand on the ground and stay inside the room the road keeps for them',()=>{
 const flatGround=()=>0,room={woodpile:1.25,barrels:.85,cart:2.75,trough:1.45,cairn:.95,leanpost:1.6},tall={woodpile:1.35,barrels:1,cart:1.75,trough:1.35,cairn:1.8,leanpost:1.35};
 assert.deepEqual(Object.keys(LANE_THINGS).sort(),Object.keys(room).sort());
 for(const[kind,make]of Object.entries(LANE_THINGS))for(const[x,z,yaw,ground]of[[0,0,0,flatGround],[41,-17,2.1,flatGround],[-23,8,-1.2,hill]])for(const load of['logs','stones']){
  const p=pile(T);make(T,p,{x,z,yaw,ground,load,country:'desert'});const g=p.geometry(),q=g.attributes.position,n=g.attributes.normal;finite(g);assert.ok(p.triangles>40&&p.triangles<3500,kind+' has '+p.triangles);
  let top=-9,wrong=0;for(let i=0;i<q.count;i++){const X=q.getX(i),Z=q.getZ(i);assert.ok(Math.hypot(X-x,Z-z)<room[kind]+.12,kind+' reaches '+Math.hypot(X-x,Z-z));top=Math.max(top,q.getY(i)-ground(X,Z));}
  assert.ok(top>.8&&top<tall[kind]+.35,kind+' is '+top);
  for(let i=0;i<q.count;i+=3){const v=k=>new T.Vector3().fromBufferAttribute(q,i+k),a=v(0),f=v(1).sub(a).cross(v(2).sub(a));if(f.lengthSq()>1e-12&&f.dot(new T.Vector3().fromBufferAttribute(n,i))<=0)wrong++;}
  assert.equal(wrong,0,kind+' has faces turned inside out');
 }
});
