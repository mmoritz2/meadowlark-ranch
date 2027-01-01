// The big Hollowpeak fall: its water really falls, never through the rock, and every setting a shader asks for is given.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {GRAND_FALLS_PLAN as P,GRAND_FALLS_ROCKS,planGrandFall,createGrandFalls,fillPool,thinnedStone,placeGrandFallRocks,stoneColliders,trimOldStream} from '../assets/grand-falls.mjs';
// a simple mountain: a stream bed at 14, a cliff with a ledge at 5, a basin
const height=(x,z)=>{const s=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);};let h=14-9*s(-242.4,-239.6,z)-5.6*s(-238.2,-236,z)-1.2*s(-236,-231,z)+1.9*s(-227,-222,z);return h+Math.max(0,Math.abs(x+151)-9)*.25*s(-236,-226,z);};
const plan=planGrandFall(height);
test('every thread of water ends in the pool, in front of the cliff',()=>{
 for(const [x,y,z] of plan.landings){assert.ok(Number.isFinite(x+y+z));assert.equal(y,P.poolY);assert.ok(z>-237&&z<-228,'landing '+z);assert.ok(Math.abs(x-P.x)<9);}
 for(const v of [...plan.pos,...plan.flow,...plan.tear])assert.ok(Number.isFinite(v));
});
test('the water is never inside the rock',()=>{
 let deep=0;for(let o=0;o<plan.pos.length;o+=3){const [x,y,z]=plan.pos.slice(o,o+3);if(y>P.poolY+.4)deep=Math.max(deep,height(x,z)-y);}
 assert.ok(deep<.25,'deepest '+deep);
});
test('the sheet hangs together from one row to the next',()=>{
 const W=plan.columns+1;for(let j=1;j<=plan.rows;j++)for(let i=0;i<W;i++){const a=(j*W+i)*3,b=a-W*3,d=Math.hypot(plan.pos[a]-plan.pos[b],plan.pos[a+1]-plan.pos[b+1],plan.pos[a+2]-plan.pos[b+2]);assert.ok(d<1.6,'gap '+d);}
});
test('every uniform a shader declares is really handed over',()=>{
 const falls=createGrandFalls({THREE,heightAt:height,time:{value:0}});
 for(const mesh of [...falls.sheets,falls.foam,...falls.spray]){
  const kind=mesh.material.isMeshStandardMaterial?'standard':'basic',lib=THREE.ShaderLib[kind],sh={uniforms:THREE.UniformsUtils.clone(lib.uniforms),vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};
  mesh.material.onBeforeCompile(sh,null);
  for(const [,name] of (sh.vertexShader+sh.fragmentShader).matchAll(/uniform \w+ (fall\w+);/g))assert.ok(sh.uniforms[name],mesh.name+' misses '+name);
  for(const [,name] of sh.vertexShader.matchAll(/attribute \w+ (fall\w+|spray\w+);/g))assert.ok(mesh.geometry.attributes[name],mesh.name+' misses '+name);
  assert.ok(sh.vertexShader!==lib.vertexShader||sh.fragmentShader!==lib.fragmentShader);
 }
 falls.dispose();
});
test('the pool reaches its shore and no further',()=>{
 const g=fillPool({THREE,heightAt:height}),p=g.attributes.position,d=g.attributes.hydroWaterDepth;assert.ok(p.count>200);
 for(let i=0;i<p.count;i++){assert.ok(Math.abs(p.getY(i)-P.poolY)<1e-5);assert.ok(d.getX(i)>=0);assert.ok(p.getZ(i)<-220);}
});
test('far stones are light, and stones on walkable ground are solid',()=>{
 const geo=new THREE.SphereGeometry(1,48,32),mat=new THREE.MeshStandardMaterial();geo.computeBoundingBox();const thin=thinnedStone(THREE,geo,.4);
 assert.ok(thin.index.count<geo.index.count*.35);assert.ok(thin.index.count>60);
 // closed: every side of every triangle is shared with exactly one other one
 const p=thin.attributes.position,name=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join(),edges=new Map();for(let k=0;k<thin.index.count;k+=3){const t=[0,1,2].map(j=>name(thin.index.getX(k+j)));for(let j=0;j<3;j++){const e=[t[j],t[(j+1)%3]].sort().join('|');edges.set(e,(edges.get(e)||0)+1);}}
 assert.deepEqual([...edges.values()].filter(v=>v!==2),[]);
 const pieces={};for(const [k,n] of GRAND_FALLS_ROCKS)pieces[k+n]={geo,mat};const rocks=placeGrandFallRocks({THREE,pieces,heightAt:height});assert.equal(rocks.list.length,GRAND_FALLS_ROCKS.length);
 const solid=stoneColliders({THREE,rocks:rocks.list,pieces,heightAt:height});assert.ok(solid.length>0);for(const c of solid)assert.ok(c.r>0&&c.height>=.5);
});
test('the old stream is cut only where the new water takes over',()=>{
 const g=new THREE.PlaneGeometry(6,24,6,48);g.rotateX(-Math.PI/2);g.translate(-151,14.3,-255);const n=g.index.count,cut=trimOldStream(g,()=>14);
 assert.ok(cut.removed>0&&g.index.count<n&&g.index.count>n*.3);cut.restore();assert.equal(g.index.count,n);
});
test('the game puts it in after the mountain, and keeps going without it',async()=>{
 const html=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8'),line=html.split('\n').find(l=>l.includes('installGrandFalls({G})'));assert.ok(line,'the game asks for the falls');
 const run=async(value,broken)=>{const seen=[],step=name=>()=>{seen.push(name);if(name===broken)throw Error(name);};
  await new (async()=>{}).constructor('value','G','installOchreArch','installGrandFalls','configureOchreCoverFrame','nearGrass','console',line)(value,{world:{ochreArch:null},makeRoom:{begin:step('room')}},step('arch'),step('falls'),()=>false,null,{error(){}});return seen.join();};
 assert.equal(await run(true),'arch,falls,room');assert.equal(await run(true,'falls'),'arch,falls,room','a falls that cannot be built stops nothing');assert.equal(await run(true,'arch'),'arch,falls,room');
 assert.equal(await run(null),'arch,room','no mountain, no falls');
});
