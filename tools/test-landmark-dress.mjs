// The lookouts' building kit: true sizes on photographed surfaces, sound shapes, and the seams of three.js it leans on.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import * as T from '../assets/vendor/three/build/three.module.js';
import {recordSolidPart} from '../assets/solid-collisions.js';
import {DRESS,STONE,WOOD,STEEL,PLATE,WATER,PLAIN,surfaceOf,layPiece,stoneKit,angleIron,girder,windSail,tankWall,turned,cutSheet,wearStone,masonryRanges,breakJoints,mortarSkins,dressMaterial} from '../assets/landmark-dress.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),vistas=read('assets/features/world-vistas.js');
const lay=(kind,g,scale=[1,1,1],round=false,at=3)=>{const b=(g.computeBoundingBox(),g.boundingBox),n=g.index?g.toNonIndexed():g;return layPiece({uv:[],kind:[]},{kind,position:n.attributes.position.array,normal:n.attributes.normal.array,count:n.attributes.position.count,scale,min:b.min.toArray(),max:b.max.toArray(),round,at});};
function sound(g,name){
 const p=g.attributes.position,n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3();assert.equal(p.count%3,0);
 for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);b.cross(c);assert.ok(b.length()>1e-10,name+' has an empty triangle');for(let j=0;j<3;j++){m.fromBufferAttribute(n,i+j);assert.ok(Math.abs(m.length()-1)<1e-4,name);assert.ok(m.dot(b)>0,name+' has a normal that looks inwards');}}
}
test('every shape has whole triangles, and normals that look the way the triangle does',()=>{
 stoneKit(T).forEach((g,i)=>sound(g,'stone '+i));sound(angleIron(T),'angle iron');sound(girder(T),'girder');sound(windSail(T),'sail');sound(tankWall(T,{radius:3.3,height:1.1,wave:.2}),'tank');
 sound(turned(T,[[4,0],[4,7]],32),'drum');sound(turned(T,[[4.4,0],[0,2]],32),'roof');sound(turned(T,[[3,0],[0,0]],32),'water');assert.equal(turned(T,[[3,0],[0,0]],8).attributes.normal.getY(0),1);sound(cutSheet(T,[[0,0],[1,0],[1,1],[0,1]]),'sheet');
});
test('stones fill their box without leaving it by more than a twentieth, and differ from each other',()=>{
 const seen=new Set();for(const g of stoneKit(T)){g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3());for(const v of s.toArray())assert.ok(v>.78&&v<=1.081,String(v));seen.add(s.toArray().map(v=>v.toFixed(3)).join());}assert.ok(seen.size>6);
});
test('surfaces lie at their true size: a metre is a metre on stone, plates and round a drum, without a torn seam',()=>{
 const stone=lay(STONE,new T.BoxGeometry(1,1,1),[1.8,1.8,1.8]);const span=(o,k)=>{let a=Infinity,b=-Infinity;for(let i=k;i<o.uv.length;i+=2){a=Math.min(a,o.uv[i]);b=Math.max(b,o.uv[i]);}return b-a;};assert.ok(Math.abs(span(stone,0)-1)<1e-6&&Math.abs(span(stone,1)-1)<1e-6);
 const drum=lay(PLATE,turned(T,[[4.05,0],[4.05,6.9]],64),[1,1,1],true);assert.ok(Math.abs(span(drum,1)-6.9)<1e-5);
 for(let i=0;i<drum.uv.length;i+=6)assert.ok(Math.max(drum.uv[i],drum.uv[i+2],drum.uv[i+4])-Math.min(drum.uv[i],drum.uv[i+2],drum.uv[i+4])<.5,'one plate is smeared round the whole drum');
 assert.equal(drum.kind.length*2,drum.uv.length);
});
test('a plank is cut from one board of the photograph and a post from one, without crossing a gap',()=>{
 for(const [g,size,round]of [[new T.BoxGeometry(1,1,1),[2.4,.05,.17],false],[new T.CylinderGeometry(.5,.5,1,9),[.16,1.6,.16],true]])for(let at=0;at<20;at++){const o=lay(WOOD,g,size,round,at),long=[];for(let i=0;i<o.uv.length;i+=6){const v=[o.uv[i+1],o.uv[i+3],o.uv[i+5]].map(v=>v*13);long.push(Math.floor(v[0]+1e-9));for(const q of v)assert.ok(q-Math.floor(v[0]+1e-9)>.05&&q-Math.floor(v[0]+1e-9)<.95,'across a gap: '+v);}assert.equal(new Set(long).size,1);}
});
test('the colours of the lookouts name their surface',()=>{
 for(const [hex,kind]of [['#8d8a80',STONE],['#7a5c3c',WOOD],['#7c817d',STEEL],['#aab3ac',PLATE],['#22343a',WATER],['#123456',PLAIN]])assert.equal(surfaceOf(hex),kind);
 const own=vistas.match(/const STONE='#8d8a80'[\s\S]{0,520}?;\n/)[0]+vistas.match(/const TIMBER=[^\n]+/)[0];for(const hex of own.match(/#[0-9a-f]{6}/g))if(!['#8a7a5e','#7d8a5a','#efebdc'].includes(hex))assert.notEqual(surfaceOf(hex),PLAIN,hex+' would stay a plain colour');
});
test('the shared material keeps the normal step (the snow of the winter feast is laid there) and three.js still has the line it reads',()=>{
 const m=new T.MeshStandardMaterial({vertexColors:true}),d=dressMaterial(T,m),sh={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <normal_fragment_maps>'};
 const chunk=T.ShaderChunk.normal_fragment_maps;T.ShaderChunk.normal_fragment_maps=chunk+'\n// SNOW';try{m.onBeforeCompile(sh);}finally{T.ShaderChunk.normal_fragment_maps=chunk;}
 assert.match(sh.fragmentShader,/\/\/ SNOW/);assert.match(sh.fragmentShader,/mapN=dressLie\*2\.0-1\.0/);assert.doesNotMatch(sh.fragmentShader,/vec3 mapN = texture2D/);assert.ok(sh.uniforms.dressSteel&&sh.uniforms.dressTime===d.uniforms.dressTime);
 assert.doesNotMatch(m.name,/water|river|floor|sign|plate/i,'winter would leave the snow off');T.ShaderChunk.normal_fragment_maps='x';try{assert.throws(()=>m.onBeforeCompile(sh),/normal step/);}finally{T.ShaderChunk.normal_fragment_maps=chunk;}
});
test('pictures that do not come leave the plain colours, and pictures that come need no new shader',async()=>{
 const m=new T.MeshStandardMaterial({vertexColors:true}),d=dressMaterial(T,m),v=m.version;await assert.rejects(d.load({load:async()=>{throw Error('offline');}}));assert.equal(d.status,'plain');assert.ok(m.map&&m.normalMap);
 const asked=[];await d.load({load:async u=>{asked.push(u);return new T.Texture();}});assert.equal(d.status,'ready');assert.equal(m.version,v);assert.equal(asked.length,4);for(const u of asked)assert.ok(fs.existsSync(new URL(u)),u);assert.equal(m.map.colorSpace,T.SRGBColorSpace);assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
});
function tower(n=30,courses=4){const ranges=[],P=[],N=[],U=[],C=[],e=new T.Euler(),q=new T.Quaternion();
 for(let y=0;y<courses;y++)for(let k=0;k<n;k++){if(k===7&&y<2)continue;const a=k/n*Math.PI*2,m=new T.Matrix4().compose(new T.Vector3(Math.cos(a)*5.2,.3+y*.85,Math.sin(a)*5.2),q.setFromEuler(e.set(0,Math.PI/2-a,0)),new T.Vector3(1.36,.8,1.15)),start=P.length/3;
  for(const t of[-1,1])for(const h of[-.4,.4])for(const r of[4.63,5.77]){const b=a+t*Math.PI/30*.975;P.push(Math.cos(b)*r,.3+y*.85+h,Math.sin(b)*r);N.push(Math.cos(a),0,Math.sin(a));U.push(0,0);const c=.78+((k*7+y)%9)/8*.25;C.push(c,c,c);}
  ranges.push({start,count:8,type:'BoxGeometry',size:[1.36,.8,1.15],matrix:m.toArray()});}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return{g,ranges};}
test('the keep gets a bond: joints of neighbouring courses part, no stone becomes a sliver, and the edges of the doorway do not move',()=>{
 const {g,ranges}=tower(),p=g.attributes.position,edge=(r,j)=>{const i=r.start+j;return Math.atan2(p.getZ(i),p.getX(i));},before=ranges.map(r=>[edge(r,0),edge(r,4)]);assert.ok(breakJoints(g,ranges)>90);
 const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),half=Math.PI/30;
 ranges.forEach((r,i)=>{const w=turn(edge(r,4),edge(r,0));assert.ok(w>half*.7&&w<half*3.3,'stone '+i+' is '+w/half);});
 const at=(k,y)=>ranges.findIndex(r=>Math.abs(r.matrix[13]-.3-y*.85)<1e-6&&Math.round(((Math.atan2(r.matrix[14],r.matrix[12])/(half*2))+30)%30)%30===k);
 for(const y of[0,1]){assert.ok(Math.abs(turn(edge(ranges[at(6,y)],4),before[at(6,y)][1]))<1e-6);assert.ok(Math.abs(turn(edge(ranges[at(8,y)],0),before[at(8,y)][0]))<1e-6);}
 for(const k of[12,20,25]){const a=edge(ranges[at(k,2)],4),b=edge(ranges[at(k,3)],4);assert.ok(Math.abs(turn(a,b))>half*.4,'joints stand above each other');assert.ok(Math.abs(turn(edge(ranges[at(k,2)],4),edge(ranges[at(k+1,2)],0)))<half*.1,'a gap opened between neighbours');}
});
test('mortar stands behind every stone, and masonry takes the limestone',()=>{
 const {g,ranges}=tower(),skins=mortarSkins(T,ranges);sound(skins,'mortar');for(let i=0;i<skins.attributes.position.count;i++){const r=Math.hypot(skins.attributes.position.getX(i),skins.attributes.position.getZ(i));assert.ok(r<5.2+.575-.03&&r>5.2-.575+.03);}
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial()),former=mesh.material,m=new T.MeshStandardMaterial();wearStone(T,mesh,m);assert.equal(mesh.material,m);assert.equal(mesh.userData.formerMaterial,former);assert.ok([...g.attributes.surfaceKind.array].every(v=>v===STONE));const c=[...g.attributes.color.array];assert.ok(Math.min(...c)>.1&&Math.max(...c)<.45);
});
test('the pasture is worn by painting, no plate of plain colour lies on it any more, and the keep and its kin keep their own shapes',()=>{
 assert.match(vistas,/patch\(cx,cz,r,hex,rim,lift,segs,rings\)\{\n\s+if\(dress\)return A;/);assert.match(read('assets/features/world-paths.js'),/G\.vistas\?\.wornGround/);for(const id of['thunderoak','wrenfell','ninesisters'])assert.match(vistas,new RegExp("id:'"+id+"',ownArt:true"));
 assert.match(read('assets/world-photoscans.js'),/if\(t\.authoredLookout\)return variants\[4\]/);
});
test('a dressed stone still stops a horse',()=>{const owner={userData:{}};for(const g of stoneKit(T))recordSolidPart(T,owner,g,{name:'Landmark | stone, timber and steel'},new T.Matrix4());assert.equal(owner.userData.solidParts.length,9);});
test('the two photographed surfaces are CC0, recorded, and unchanged since',()=>{
 const list=JSON.parse(read('assets/textures/landmarks/manifest.json'));for(const id of['rock_boulder_dry','rusty_metal_sheet']){const e=list.find(x=>x.id===id);assert.equal(e.license,'CC0-1.0');for(const f of e.files){const b=fs.readFileSync(new URL('../assets/textures/landmarks/'+f.output.file,import.meta.url));assert.equal(b.length,f.output.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),f.output.sha256);assert.ok(b.length<260000);}}
 for(const f of Object.values(DRESS.files))assert.ok(fs.existsSync(new URL('../assets/'+f,import.meta.url)));
});
test('the stones of the finished keep are found again by their number alone',()=>{
 const pieces=[{type:'BoxGeometry',size:[1.36,.8,1.15],count:36},{type:'BoxGeometry',size:[1.5,.22,.95],count:36},{type:'CylinderGeometry',size:[1,1,1],count:312}];const r=masonryRanges(pieces,144+192+312);assert.deepEqual(r.map(x=>[x.start,x.count]),[[0,144],[144,192],[336,312]]);assert.deepEqual(masonryRanges(pieces,999),[]);
});
