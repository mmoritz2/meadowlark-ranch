/* The old hills in the gap. A second version of the outer ring and of the two nearer
   ridges leaves the gap's triangles out and shares every vertex with the first, so only
   an index is added. One version is drawn at a time: at home nothing costs more. What was
   left out is a piece of its own, drawn only for the seconds in which one turns into the other. */
import {GATE,inset} from './land.mjs?v=larkgate-1';
import {copyMaterial} from './ground.mjs?v=larkgate-1';
import {veiled} from './opening.mjs?v=larkgate-1';
const TURN=6.283185307179586;
export function readRing(ring){
 // The two cuts are columns of the ring: every vertex on them lies on one straight ray.
 const p=ring.geometry.attributes.position,rows={rayA:new Map(),rayB:new Map()};
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);if(x<=0||z<=0)continue;
  for(const [name,q] of [['rayA',GATE.a],['rayB',GATE.b]]){
   const l=Math.hypot(q[0],q[1]),off=Math.abs(q[0]*z-q[1]*x)/l;
   if(off<.01){const r=Math.hypot(x,z);rows[name].set(Math.round(r*8),[r,p.getY(i)]);}
  }
 }
 const out={};for(const k in rows)out[k]=[...rows[k].values()].sort((a,b)=>a[0]-b[0]);return out;
}
export function without(T,geometry,gone){
 const p=geometry.attributes.position,from=geometry.index.array,kept=[];
 for(let i=0;i<from.length;i+=3){
  const a=from[i],b=from[i+1],c=from[i+2];
  if(!gone((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3))kept.push(a,b,c);
 }
 const g=new T.BufferGeometry();for(const k in geometry.attributes)g.setAttribute(k,geometry.attributes[k]);
 g.setIndex(new T.BufferAttribute(new from.constructor(kept),1));
 g.boundingSphere=geometry.boundingSphere?.clone()||null;if(!g.boundingSphere)g.computeBoundingSphere();return g;
}
/* What the ranch had planted behind Willowmere before there was a way there. Its reed and tussock
   cards took their light from one side only, so half of every clump stood there black: like all
   other grass they now take the light of the meadow. And nothing grows on the way itself. */
export function tendOldGrowth(scene,wayDistance){
 let cleared=0;
 for(const kind of ['reed','tuft'])meadowLight(scene.getObjectByName('flora_'+kind)?.material);
 for(const kind of ['reed','tuft','brack','petal','scrub','sage','juni']){
  const mesh=scene.getObjectByName('flora_'+kind);if(!mesh?.isInstancedMesh)continue;const a=mesh.instanceMatrix.array;let some=false;
  for(let i=0;i<mesh.count;i++){const o=i*16,x=a[o+12],z=a[o+14];if(x<238||z<238||x>500||z>500||!a[o+5]||wayDistance(x,z)>(kind==='scrub'?2.6:1.9))continue;for(let k=0;k<12;k++)a[o+k]=0;some=true;cleared++;}
  if(some)mesh.instanceMatrix.needsUpdate=true;
 }
 return cleared;
}
function meadowLight(m){
 if(!m||m.userData.meadowLight)return false;
 const made=m.onBeforeCompile,key=m.customProgramCacheKey;m.userData.meadowLight=true;
 m.onBeforeCompile=function(sh,renderer){made.call(this,sh,renderer);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mat3(viewMatrix)*vec3(0.0,1.0,0.0)*.8+vNormal*.3);');};
 m.customProgramCacheKey=()=>key.call(m)+':meadow-light';m.needsUpdate=true;return true;
}
export function createGateScenery({THREE:T,scene,ring,shown}){
 const leaving=new Map(),old=m=>{if(!leaving.has(m))leaving.set(m,veiled(copyMaterial,m,shown,true));return leaving.get(m);};
 const swaps=[],parts=[],twin=(mesh,gone)=>{
  const open=new T.Mesh(without(T,mesh.geometry,gone),mesh.material);open.name=mesh.name+' | open gate';
  open.position.copy(mesh.position);open.quaternion.copy(mesh.quaternion);open.scale.copy(mesh.scale);open.matrixAutoUpdate=mesh.matrixAutoUpdate;open.updateMatrix();
  open.castShadow=mesh.castShadow;open.receiveShadow=mesh.receiveShadow;open.frustumCulled=mesh.frustumCulled;open.renderOrder=mesh.renderOrder;open.userData={...mesh.userData,larkgate:true};
  open.visible=false;(mesh.parent||scene).add(open);swaps.push([mesh,open]);
  const part=new T.Mesh(without(T,mesh.geometry,(x,z)=>!gone(x,z)),old(mesh.material));part.name=mesh.name+' | leaving';
  part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale);part.matrixAutoUpdate=mesh.matrixAutoUpdate;part.updateMatrix();
  part.castShadow=false;part.receiveShadow=mesh.receiveShadow;part.renderOrder=mesh.renderOrder;part.userData={larkgate:true};part.visible=false;(mesh.parent||scene).add(part);parts.push(part);
 };
 twin(ring,(x,z)=>x>0&&z>0&&inset(x,z)>0);
 /* The ridges stand in 512 columns of their own. Theirs are cut just outside the ring's
    cut, where the ring is the higher of the two, so neither edge is ever seen. */
 const step=TURN/512,from=Math.floor(Math.atan2(GATE.a[1],GATE.a[0])/step)*step,to=Math.ceil(Math.atan2(GATE.b[1],GATE.b[0])/step)*step;
 const ridges=[];scene.traverse(o=>{if(o.isMesh&&(o.userData.regionalLayer===1||o.userData.regionalLayer===2)&&!o.userData.larkgate)ridges.push(o);});
 for(const mesh of ridges)twin(mesh,(x,z)=>{const a=Math.atan2(z,x);return a>from&&a<to;});
 /* Trees, stones and young growth of the old hills: rows standing in the gap go to the
    end of their mesh, so they can be left out by counting to a smaller number. */
 const rows=[];
 function gather(meshes){
  for(const mesh of meshes){
   if(rows.some(r=>r.mesh===mesh)||!mesh.isInstancedMesh)continue;
   const m=mesh.instanceMatrix,c=mesh.instanceColor,n=mesh.count,isGone=i=>{const x=m.array[i*16+12],z=m.array[i*16+14];return x>0&&z>0&&(x>498||z>498)&&inset(x,z)>-6;};
   const order=[],gone=[];for(let i=0;i<n;i++)(isGone(i)?gone:order).push(i);
   if(!gone.length)continue;
   for(const [a,w] of [[m,16],[c,3]]){if(!a)continue;const old=a.array.slice(0,n*w);order.concat(gone).forEach((i,k)=>a.array.set(old.subarray(i*w,i*w+w),k*w));a.needsUpdate=true;}
   rows.push({mesh,all:n,kept:order.length});
   const part=new T.InstancedMesh(mesh.geometry,old(mesh.material),gone.length);part.name=mesh.name+' | leaving';
   part.instanceMatrix.array.set(m.array.subarray(order.length*16,n*16));if(c)part.instanceColor=new T.InstancedBufferAttribute(c.array.slice(order.length*3,n*3),3);
   part.castShadow=false;part.receiveShadow=mesh.receiveShadow;part.matrixAutoUpdate=mesh.matrixAutoUpdate;part.matrix.copy(mesh.matrix);part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale);part.userData={larkgate:true};
   part.computeBoundingSphere();part.visible=false;(mesh.parent||scene).add(part);parts.push(part);
  }
 }
 const state={open:false,swaps,rows,parts,gather,
  /** between: the old hills are still partly there. */
  set(open,between=false){
   for(const part of parts)part.visible=between;if(state.open===open)return;
   state.open=open;for(const [shut,wide] of swaps){shut.visible=!open;wide.visible=open;}
   for(const r of rows){r.mesh.count=open?r.kept:r.all;r.mesh.instanceMatrix.needsUpdate=true;}
  }};
 return state;
}
