// The slow work of the start was rewritten to run faster, with the SAME result to the last bit: nothing the
// player sees may move. The files in fixtures/start-work-2389f034 are the versions the live game had before.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import * as shadeNew from '../assets/canopy-shading.js';import * as shadeOld from './fixtures/start-work-2389f034/canopy-shading.mjs';
import * as vinesNew from '../assets/keep-climbing-vines.mjs';import * as vinesOld from './fixtures/start-work-2389f034/keep-climbing-vines.mjs';
import * as routeNew from '../assets/route-clearance.mjs';import * as routeOld from './fixtures/start-work-2389f034/route-clearance.mjs';
import * as footNew from '../assets/hollowpeak-source-foot.mjs';import * as footOld from './fixtures/start-work-2389f034/hollowpeak-source-foot.mjs';
import {prepareHollowpeakRuntime} from '../assets/hollowpeak-field-runtime.mjs';
let s=20261224;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
const same=(a,b,m)=>{assert.equal(a.length,b.length,m);for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))assert.fail(`${m}: number ${i} is ${b[i]}, was ${a[i]}`);};

test('crown shade: every corner of indexed and plain crowns, also when the scan is turned and stretched',()=>{
 for(const indexed of [true,false]){
  const p=[];for(let i=0;i<4000;i++){const c=[(rnd()-.5)*5,2+rnd()*4,(rnd()-.5)*4];for(let k=0;k<3;k++)p.push(c[0]+(rnd()-.5)*.5,c[1]+(rnd()-.5)*.5,c[2]+(rnd()-.5)*.5);}
  const build=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));if(indexed)g.setIndex(Array.from({length:p.length/3},(_,i)=>(i*7)%(p.length/3)));
   const root=new THREE.Group(),leaves=new THREE.Mesh(g,new THREE.MeshStandardMaterial({name:'tree_leaves'}));leaves.rotation.set(.2,1.1,-.1);leaves.scale.set(1.1,.9,1.3);leaves.position.set(.4,.2,-3);root.add(leaves,new THREE.Mesh(g,new THREE.MeshStandardMaterial({name:'bark'})));return [root,leaves];};
  const [a,la]=build(),[b,lb]=build(),ra=shadeOld.prepareCanopyShade(THREE,a),rb=shadeNew.prepareCanopyShade(THREE,b);
  assert.deepEqual(rb,ra);same(la.geometry.attributes.canopyShade.array,lb.geometry.attributes.canopyShade.array,'shade');assert.ok(la.material.color.equals(lb.material.color));
 }
 assert.equal(shadeNew.prepareCanopyShade(THREE,new THREE.Group()),null);
});

test('ivy on the keep: rays against the stones and the grown vines',async()=>{
 // a round tower of loose stones, the same shape the real keep has
 const position=[],normal=[],index=[],pieces=[];
 for(let row=0;row<14;row++)for(let k=0;k<30;k++){const a=(k+.5*(row%2))/30*Math.PI*2,start=position.length/3,r=5.3+rnd()*.06,w=.53,h=.39,y=.45+row*.8,n=[Math.cos(a),0,Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)];
  const at=(u,v)=>[n[0]*r+t[0]*u*w,y+v*h,n[2]*r+t[2]*u*w];
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){position.push(...at(u,v));normal.push(...n);index.push(index.length);}
  pieces.push({id:pieces.length,start,count:6,type:'BoxGeometry'});}
 const ivy=Array.from({length:10},(_,i)=>({start:i*360,count:360,matrix:(()=>{const m=new Array(16).fill(0),a=i*.63;m[0]=m[5]=m[10]=m[15]=1;m[12]=Math.cos(a)*5.4;m[13]=1.2+i*.5;m[14]=Math.sin(a)*5.4;return m;})(),size:[1,1,1]}));
 const args=()=>({stone:{position:new Float32Array(position),normal:new Float32Array(normal),index:new Uint32Array(index)},pieceRanges:pieces,ivyPieces:ivy,groundAt:(x,z)=>x*.02-z*.01});
 const run=m=>{try{return m.buildKeepClimbingVines(args());}catch(e){return {thrown:e.message};}};
 const a=run(vinesOld),b=run(vinesNew);assert.equal(b.thrown,a.thrown);
 if(!a.thrown){for(const k in a.geometry)same(a.geometry[k],b.geometry[k],'vine '+k);assert.deepEqual(b.stats,a.stats);assert.deepEqual(b.roots,a.roots);}
 // The real keep itself is compared number by number in test-keep-climbing-vines.mjs (its fixture pins the result).
});

test('roads: the same detours round the same footprints',()=>{
 let repaired=0;for(let k=0;k<16;k++){const colliders=[];for(let i=0;i<900;i++)colliders.push({x:-200+rnd()*300,z:-90+rnd()*260,r:rnd()<.05?3+rnd()*12:rnd()*2,...(rnd()<.05?{decor:true}:{})});
  const pts=[];let x=-150+rnd()*40,z=rnd()*80;for(let i=0;i<25;i++){pts.push([x,z]);x+=1+rnd()*2;z+=(rnd()-.5)*2;}
  const o={colliders,clearance:3.2-(k%4),isAllowed:(x,z)=>Math.sin(x*.1)*Math.cos(z*.13)<.93,maxExpanded:4000};
  const [a,b]=[routeOld,routeNew].map(m=>{const r=m.repairRouteClearance(pts,o);delete r.stats.elapsedMs;return r;});assert.deepEqual(b,a);repaired+=a.changed?1:0;}
 assert.ok(repaired>3,'the comparison met real detours');
});

test('paths package: points pushed off the same footprints, the same tight places',()=>{
 const cut=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i);assert.ok(i>=0&&j>i,'the paths package still has '+a);return t.slice(i,j);};
 const now=readFileSync(new URL('../assets/features/world-paths.js',import.meta.url),'utf8'),make=t=>new Function('W','DRIFT','TRACKS',t+'\nreturn {avoid,tight};');
 const old=make(readFileSync(new URL('./fixtures/start-work-2389f034/world-paths-checks.txt',import.meta.url),'utf8')),fresh=make(cut(now,' function avoid(','\n /* Water is not')+cut(now,' const tight=()=>{',' P.preExistingTight'));let hits=0;
 for(let k=0;k<8;k++){const home=[];let x=-400,z=rnd()*200-100;for(let i=0;i<300;i++){home.push([x,z]);x+=2.6;z+=(rnd()-.5)*3;}
  const colliders=[{x:home[5][0],z:home[5][1],r:2}];for(let i=0;i<3000;i++)colliders.push({x:-500+rnd()*1000,z:-250+rnd()*500,r:rnd()<.05?3+rnd()*17:rnd()*2,...(rnd()<.05?{decor:true}:{}),...(rnd()<.05?{precise:true}:{})});
  const [a,b]=[old,fresh].map(m=>{const T=[],q=m({colliders},9,T),p=home.map(v=>v.slice());q.avoid(p,home,3.2,9);q.avoid(p,home,3,26);q.avoid(p,home,2.8);T.push({id:'road',pts:p});return [p,q.tight()];});assert.deepEqual(b,a);hits+=a[1].length;}
 assert.ok(hits>5,'the comparison met tight places');
});

test('mountain trees: the same plan for upright, stretched and leaning trees on the real field',async()=>{
 const heights=new Float32Array(513*513),rt=await prepareHollowpeakRuntime({heights,outsideHeightAt:()=>0,fetchImpl:async u=>{const b=readFileSync(new URL(u.href.split('?')[0]));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};}});
 const sources=Array.from({length:3},(_,k)=>{const trunk=new THREE.CylinderGeometry(.12,.5+k*.15,6,24,30+k*9).translate(0,2.95,0),p=trunk.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+(rnd()-.5)*.05,p.getY(i)+(rnd()-.5)*.08,p.getZ(i)+(rnd()-.5)*.05);
  return [{geo:trunk,mat:{name:'bark'}},{geo:k===1?new THREE.BoxGeometry(1.6,.3,.3).toNonIndexed():new THREE.BoxGeometry(1.6,.3,.3),mat:{name:'roots'}},{geo:new THREE.SphereGeometry(2).translate(0,6,0),mat:{name:'leaves'}}];});
 const actions={};for(let k=0;k<260;k++){const x=-300+rnd()*290,z=-430+rnd()*230,q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),rnd()*6.28);if(rnd()<.1)q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.2));
  const c=.7+rnd()*.8,w=rnd()<.5?1:1+rnd()*.3,ground=rt.queries.ownedSupportHeightAt(x,z),matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,ground-.07-(rnd()-.5)*.6,z),q,new THREE.Vector3(c*w,c,c*w)),parts=sources[k%3],args=()=>({id:'t'+k,parts,matrix,queries:rt.queries,sourceKey:'s'+k%3}),lift=rnd()-.5;
  const [a,b]=[footOld,footNew].map(m=>{try{return k%4?m.planHollowpeakSourceFoot(args()):m.planHollowpeakRebasedSourceFoot(args(),ground+lift);}catch(e){return {thrown:e.message};}});assert.deepEqual(b,a);const n=a.thrown?'thrown':a.affected?a.action:'outside';actions[n]=(actions[n]||0)+1;
  // The first pass over the trees asks only whether one stands on mountain ground; it does not measure the foot for that.
  if(!a.thrown)assert.equal(footNew.planHollowpeakSourceFoot({...args(),onlyAffected:true}).affected,footOld.planHollowpeakSourceFoot(args()).affected);}
 assert.ok(actions.keep&&actions.retire&&actions.fit&&actions.outside,'the comparison met every kind of plan: '+JSON.stringify(actions));
});

test('mountain heights: the short way gives the same number as the full reading, and the same complaints',async()=>{
 const {createHollowpeakDesign}=await import('../assets/hollowpeak-design.mjs'),heights=Float32Array.from({length:513*513},()=>rnd()*80-5),d=createHollowpeakDesign({heights});
 for(let k=0;k<40000;k++){const edge=k%50===0,x=edge?[-500,500,0,1.953125*7][k/50%4]:-500+rnd()*1000,z=edge?[500,-500,-1.953125*31][k/50%3]:-500+rnd()*1000;assert.equal(d.heightAt(x,z),d.derivativesAt(x,z).height);}
 for(const [x,z] of [[NaN,0],[0,Infinity],[500.01,0],[0,-501]]){const say=f=>{try{f();}catch(e){return e.name+e.message;}};assert.ok(say(()=>d.heightAt(x,z)));assert.equal(say(()=>d.heightAt(x,z)),say(()=>d.derivativesAt(x,z)));}
 heights[300*513+300]=NaN;assert.throws(()=>d.heightAt(-500+300*1.953125+.1,-500+300*1.953125+.1),/Nonfinite/);
});

test('cloning a material whose notes hold a texture does not write the picture out, and gives the same notes',()=>{
 const live=readFileSync(new URL('../assets/vendor/three/build/three.module.js',import.meta.url),'utf8');assert.match(live,/image: isRootObject \? this\.source\.uuid : this\.source\.toJSON\( meta \)\.uuid,/);
 let read=0;const picture={width:2,height:2,get data(){read++;return new Uint8Array(16);}},map=new THREE.Texture(picture),m=new THREE.MeshStandardMaterial();m.userData.map=map;
 const copy=m.clone().userData.map;assert.equal(copy.image,map.source.uuid);assert.equal(copy.uuid,map.uuid);
 const meta={textures:{},images:{},materials:{},shapes:{},geometries:{}};assert.equal(map.toJSON(meta).image,map.source.uuid);assert.ok(meta.images[map.source.uuid].url,'a whole scene is still written with its pictures');assert.ok(read>0);
});

test('far tree cards: a copy of the card material is what clone() gave, without writing its pictures out',()=>{
 for(const f of ['assets/world-photoscans.js','assets/young-outer-woodland.mjs']){
  const text=readFileSync(new URL('../'+f,import.meta.url),'utf8'),code=text.match(/const base=source\.card\.mat,[^\n]*?mat\.userData=\{\.\.\.\w+(?:\.userData)?\};/g);assert.equal(code?.length,1,f);
  let read=0;const picture={width:2,height:2,get data(){read++;return new Uint8Array(16);}},make=()=>{const m=new THREE.MeshStandardMaterial({name:'card',color:0x829155,roughness:.7,alphaTest:.4,side:THREE.DoubleSide,map:new THREE.Texture(picture)});m.userData={depth:new THREE.MeshDepthMaterial({map:new THREE.Texture(picture)}),wind:{value:2}};return m;};
  const base=make(),notes=base.userData,mat=new Function('source',code[0]+'return mat;')({card:{mat:base}});assert.equal(read,0,f);
  assert.equal(base.userData,notes);assert.deepEqual(Object.keys(mat.userData),['depth','wind']);assert.equal(mat.userData.depth,notes.depth);assert.equal(mat.userData.wind,notes.wind);assert.notEqual(mat.userData,notes);
  const old=base.clone();assert.ok(read>0,'clone() itself still does');for(const k of Object.keys(old))if(!['uuid','userData'].includes(k)&&typeof old[k]!=='function')assert.deepEqual(mat[k],old[k],f+' '+k);
 }
});

test('mountain trees: the first pass leaves every tree where it stood before',async()=>{
 const text=readFileSync(new URL('../assets/hollowpeak-tree-cohort.mjs',import.meta.url),'utf8');assert.equal(text.match(/onlyAffected:true/g).length,1);const body=text.slice(text.indexOf('export function prepareHollowpeakDecisionTree'),text.indexOf('function ownedRefs('));
 assert.deepEqual([...new Set(body.match(/\bplan\.\w+/g))],['plan.affected'],'whoever needs more of the plan there has to have it measured again');
});
