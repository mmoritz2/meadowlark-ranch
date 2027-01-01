import {isBasicRidingTack,withBasicTackConstruction} from './basic-riding-tack.mjs?v=starter-tack-2';
import {longManeOf,headstallLine,restingReinSteps,skinFinderSteps} from './tack-long-mane.mjs?v=quick-change-1';
import {applyTackSurface} from './tack-surface.js?v=tack-surface-1';
import {DISPLAY_REIN_COMPONENTS} from './native-rider.js?v=gestures-1';
import {createSkinCells} from './skin-cells.mjs?v=skin-cells-1';
import {smallMemory} from './small-memory.mjs?v=light-1';
import {PRINTS,WIDE,dye,sewnName} from './cloth-prints.mjs?v=1';
import {dyed} from './own-tack.mjs?v=1';
/* Fitted collection tack. Every design is geometry, cloth and hardware; the
 * horse's hidden native rig keeps its seat/IK contacts. Equipped pieces
 * share the existing skin, weights and animations without altering any bones.
 * No game globals: also used by the boutique's isolated 3D fitting room. */
const SLOTS=['saddle','pad','bridle','shoes'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=value=>{let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export function tackDesignFingerprint(piece){return hash(JSON.stringify({slot:piece?.slot,...piece?.design})).toString(16);}

// How the source tack falls into connected pieces depends on its geometry alone, and all
// horses of a breed share that: worked out for the first horse, kept for the others.
const reinPieces=new WeakMap(),tackPieces=new WeakMap();
/* All horses of a breed have the same body: it is measured once and every piece is cut once, for as many horses as wear
 * it. The measures are taken from the first horse that needs them, in one go and standing as it was put together, whatever
 * it is doing at that moment; working them out and cutting can then be spread over frames while it runs about. A piece
 * that nobody wears any more is kept for a while: the next horse is often the one that had it. */
const bodies=new WeakMap(),measured=[],unworn=new Set(),cloths=new Map(),onHorses=new WeakMap();
const SMALL=smallMemory(),MEASURED=SMALL?2:8,UNWORN=SMALL?12e6:48e6;
function standStill(rig){
 const pose=rig.standing;if(!pose)return()=>{};const {nodes,at}=pose,was=new Float64Array(at.length);
 const put=a=>{for(let i=0,k=0;i<nodes.length;i++,k+=10){const o=nodes[i];o.position.fromArray(a,k);o.quaternion.fromArray(a,k+3);o.scale.fromArray(a,k+7);}};
 for(let i=0,k=0;i<nodes.length;i++,k+=10){const o=nodes[i];o.position.toArray(was,k);o.quaternion.toArray(was,k+3);o.scale.toArray(was,k+7);}
 put(at);return()=>{put(was);rig.scene.updateMatrixWorld(true);};
}
function readBody({THREE,rig,mount}){
 rig.scene.updateWorldMatrix(true,false);rig.scene.updateMatrixWorld(true);mount.updateWorldMatrix(true,false);
}
// Two horses have the same body when every joint lies where the other's does: to a hundredth of a millimetre.
function printOf({THREE,rig,mount}){
 const source=rig.skin,fit=rig.profile?.tackFit,back=mount.matrixWorld.clone().invert(),m=new THREE.Matrix4(),bones=source.skeleton.bones,at=new Float64Array(bones.length*16);
 for(let i=0;i<bones.length;i++){m.multiplyMatrices(back,bones[i].matrixWorld).multiply(source.skeleton.boneInverses[i]).multiply(source.bindMatrix);at.set(m.elements,i*16);}
 return {at,also:JSON.stringify([rig.key,rig.fitScale,rig.fitY,fit,rig.profile?.anchors,rig.nativeContacts?.treadRanges,rig.nativeContacts?.bitRanges,!!longManeOf(rig.scene)])};
}
const samePrint=(a,b)=>{if(a.also!==b.also||a.at.length!==b.at.length)return false;for(let i=0;i<a.at.length;i++)if(!(Math.abs(a.at[i]-b.at[i])<((i&15)>11?1e-5:1e-7)))return false;return true;};
function bodyOf(options,nativeHorse){
 const rig=options.rig,still=standStill(rig);
 try{readBody(options);const print=printOf(options),geometry=rig.skin.geometry.userData.nativeTackIndex||rig.skin.geometry,list=bodies.get(geometry)||[];if(!bodies.has(geometry))bodies.set(geometry,list);   // the lighter levels of one body are the same body
  const known=nativeHorse&&list.find(b=>samePrint(b.print,print));if(known)return known;
  const body={print,tailor:null,cuts:new Map(),fitProfile:null,legFit:null,alone:!nativeHorse};if(nativeHorse){list.push(body);if(list.length>6)list.shift();}return body;
 }finally{still();}
}
function* measureBody(body,options){
 putAwayLater();
 if(body.tailor){const i=measured.indexOf(body);if(i>=0){measured.splice(i,1);measured.push(body);}return body.tailor;}
 const steps=tailorSteps(options);let at;
 const still=standStill(options.rig);try{readBody(options);at=steps.next();}finally{still();}   // up to here everything is read from the living horse
 while(!at.done){yield;at=steps.next();}
 if(!body.tailor){putAwayLater();body.tailor=at.value;body.fitProfile=at.value.fitProfile;body.legFit=at.value.legFit;if(!body.alone){measured.push(body);while(measured.length>MEASURED)measured.shift().tailor=null;}}
 return body.tailor;
}
// Where memory is small the measures of a horse are only kept while tack is being cut: finished pieces stay, and measuring takes a moment.
let away=0;function putAwayLater(){if(!SMALL)return;clearTimeout(away);away=setTimeout(()=>{for(const b of measured.splice(0))b.tailor=null;},20000);}
const pieceKey=(slot,piece)=>JSON.stringify([slot,piece.catalogId||piece.id,piece.design||piece])+(isBasicRidingTack(piece)?'basic':'');
const isCut=(piece,nativeHorse)=>{const d=piece&&(piece.design||piece);return !!d?.profile&&!(nativeHorse&&d.nativeOriginal===true);};
function* pieceFor(body,slot,piece,options,patient){
 const key=pieceKey(slot,piece);if(body.cuts.has(key))return body.cuts.get(key);
 const tailor=yield* measureBody(body,options),made=yield* tailor.cut(slot,piece,patient);
 if(body.cuts.has(key)){spoil(made);return body.cuts.get(key);}
 if(body.alone){made.alone=true;return made;}
 made.forget=()=>body.cuts.delete(key);body.cuts.set(key,made);lay(made);return made;
}
// Worn pieces lie on the graphics card. Of the others only the plain numbers are kept, the last ones first.
function lay(cut){unworn.add(cut);let bytes=0;for(const c of unworn)bytes+=c.bytes;for(const c of unworn){if(bytes<=UNWORN||c===cut)break;unworn.delete(c);bytes-=c.bytes;c.forget();spoil(c);}}
function wearPiece(cut){if(!cut.worn++)unworn.delete(cut);for(const t of cut.textures)onHorses.set(t,(onHorses.get(t)||0)+1);return cut;}
function dropPiece(cut){for(const t of cut.textures){const n=onHorses.get(t)-1;onHorses.set(t,n);if(!n)t.dispose();}if(--cut.worn)return;if(cut.alone){spoil(cut);return;}for(const g of cut.geometries)g.dispose();lay(cut);}
function spoil(cut){for(const m of cut.materials)m.dispose();for(const g of cut.geometries)g.dispose();for(const c of cut.cloths)if(!--c.used&&cloths.get(c.key)===c)cloths.delete(c.key);}
export const tackStore=()=>({measured:measured.length,unworn:unworn.size,unwornMB:Math.round([...unworn].reduce((n,c)=>n+c.bytes,0)/1e6),cloths:cloths.size});
const toTheEnd=steps=>{let at;do at=steps.next();while(!at.done);return at.value;};
export function createTackCollection(options){return toTheEnd(tackCollectionSteps(options));}
/* Cuts what a horse is going to wear before it wears it; nothing is seen of it. In small steps, like the fit below. */
export function* cutTackAhead({THREE,rig,mount,designs={},tack={}}={}){
 const nativeHorse=!!(rig?.profile?.nativeBreed&&rig.profile.nativeKind==='horse');if(!nativeHorse||!rig.skin?.isSkinnedMesh||!mount)return;
 const options={THREE,rig,mount,tack},body=bodyOf(options,true);for(const slot of SLOTS)if(isCut(designs[slot],!rig.ownRider)){yield* pieceFor(body,slot,designs[slot],options,true);yield;}
}

/* A piece that nobody wears: the same leather, cut for this horse and standing as it lies on his back, in plain meshes
 * without bones, for a rack. `without` names the parts that stay away (a girth hangs under nobody). The value is
 * {group, box, dispose} in metres, his nose to +z, or null when this horse cannot be measured. */
export function* pieceAlone({THREE,rig,mount,slot='saddle',piece,tack={},without=/girth/i}={}){
 const nativeHorse=!!(rig?.profile?.nativeBreed&&rig.profile.nativeKind==='horse');if(!nativeHorse||!rig.skin?.isSkinnedMesh||!mount||!isCut(piece,!rig.ownRider))return null;
 const options={THREE,rig,mount,tack},body=bodyOf(options,true),cut=wearPiece(yield* pieceFor(body,slot,piece,options,true)),at=body.print.at,group=new THREE.Group(),own=[],box=new THREE.Box3();group.name='Tack alone | '+(piece.catalogId||piece.id);
 yield;
 for(const m of cut.meshes){
  const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,J=g.attributes.skinIndex,W=g.attributes.skinWeight,pos=new Float32Array(P.count*3),nor=new Float32Array(P.count*3),e=new Float64Array(12);
  for(let i=0;i<P.count;i++){
   e.fill(0);for(let k=0;k<4;k++){const w=W.getComponent(i,k);if(!w)continue;const o=J.getComponent(i,k)*16;for(let c=0;c<4;c++)for(let r=0;r<3;r++)e[c*3+r]+=at[o+c*4+r]*w;}
   const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),c=N.getZ(i);let l=0;
   for(let r=0;r<3;r++){pos[i*3+r]=e[r]*x+e[3+r]*y+e[6+r]*z+e[9+r];const n=e[r]*a+e[3+r]*b+e[6+r]*c;nor[i*3+r]=n;l+=n*n;}l=Math.sqrt(l)||1;for(let r=0;r<3;r++)nor[i*3+r]/=l;
  }
  const flat=new THREE.BufferGeometry();flat.setAttribute('position',new THREE.BufferAttribute(pos,3));flat.setAttribute('normal',new THREE.BufferAttribute(nor,3));for(const n of ['uv','uv1','color'])if(g.attributes[n])flat.setAttribute(n,g.attributes[n].clone());
  const from=g.index?g.index.array:Uint32Array.from({length:P.count},(_,i)=>i),ranges=m.userData.partRanges,parts=m.userData.parts,index=[];
  const gone=ranges&&parts?ranges.filter((r,i)=>without?.test(parts[i])):without?.test(m.name)?[{start:0,count:P.count}]:[];   // ranges count points, not corners
  for(let k=0;k+2<from.length;k+=3){const v=from[k];if(!gone.some(r=>v>=r.start&&v<r.start+r.count))index.push(v,from[k+1],from[k+2]);}
  yield;if(!index.length){flat.dispose();continue;}
  flat.setIndex(index);for(const v of index)box.expandByPoint(new THREE.Vector3(pos[v*3],pos[v*3+1],pos[v*3+2]));
  const c=m.material.clone();if(Object.prototype.hasOwnProperty.call(m.material,'onBeforeCompile'))c.onBeforeCompile=m.material.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m.material,'customProgramCacheKey'))c.customProgramCacheKey=m.material.customProgramCacheKey;
  const mesh=new THREE.Mesh(flat,c);mesh.name=m.name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);own.push(flat,c);yield;
 }
 return {group,box,dispose(){for(const o of own)o.dispose();dropPiece(cut);group.removeFromParent();}};
}

// Outside of tailorSteps on purpose: a function that is born in there keeps all the measures of that horse alive for as long as
// the material lives (some 25 MB in Safari's engine), whoever has put them away long since.
function underMane(own,before,key){
 own.onBeforeCompile=function(shader,renderer){before?.call(this,shader,renderer);shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 trUnder=projectionMatrix*vec4(mvPosition.xyz*(1.0+.007*smoothstep(.40,.45,uv.y)/max(length(mvPosition.xyz),.2)),1.0);gl_Position.z=trUnder.z/trUnder.w*gl_Position.w;}`);};
  own.customProgramCacheKey=()=>key+'|rein-under-mane';
}
/* The tailor of one body: measures it and cuts pieces for it. */
function* tailorSteps({THREE,rig,mount,tack={}}){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4();
 const nativeHorse=!!(rig.profile?.nativeBreed&&rig.profile.nativeKind==='horse');
 let source=rig.skin;const geometry=source.geometry,position=geometry.attributes.position,skinIndex=geometry.attributes.skinIndex,skinWeight=geometry.attributes.skinWeight;
 // What is being cut right now. Two pieces can be in work at once, each in its own steps: see `cut`.
 let queue=null,slotGroups={},batches=[],resources=new Set(),textures=new Set(),stats={vertices:0,triangles:0,meshes:0};
 let skinWeightResolver=null;const legFit={};
 const mountWorld=mount.matrixWorld.clone(),toSource=source.matrixWorld.clone().invert().multiply(mountWorld),toMount=mountWorld.clone().invert().multiply(source.matrixWorld);
 const bind=source.bindMatrix.clone(),bindInverse=source.bindMatrixInverse.clone(),bindMode=source.bindMode;
 const boneMatrices=source.skeleton.bones.map((bone,i)=>M().multiplyMatrices(bone.matrixWorld,source.skeleton.boneInverses[i]));
 const points=[],weights=[],cellSize=.07,blendCache=new Map(),blendOf=new WeakMap();
 const tmp=V();
 // From here to the first pause the horse stands still, and everything is read that moves with it.
 const mountInverse=mountWorld.clone().invert(),places=new Map(source.skeleton.bones.map(b=>[b,V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(mountInverse)]));
 // Where the points of a mesh lie in this pose, to be worked out later: the very numbers of getVertexPosition.
 const frozen=(mesh,moves=false)=>{
  const g=mesh.geometry,at=moves?g.attributes.position.clone():g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,b=mesh.bindMatrix.clone(),bi=mesh.bindMatrixInverse.clone(),start=V(),part=V();
  if(mesh.morphTargetInfluences?.some(Boolean)){const all=Array.from({length:at.count},(_,i)=>mesh.getVertexPosition(i,V()));return (i,out)=>out.copy(all[i]);}
  const joints=mesh.skeleton.boneInverses===source.skeleton.boneInverses&&mesh.skeleton.bones.every((o,i)=>o===source.skeleton.bones[i])?boneMatrices:mesh.skeleton.bones.map((bone,i)=>M().multiplyMatrices(bone.matrixWorld,mesh.skeleton.boneInverses[i]));
  return (i,out)=>{start.fromBufferAttribute(at,i).applyMatrix4(b);out.set(0,0,0);for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w!==0)out.addScaledVector(part.copy(start).applyMatrix4(joints[si.getComponent(i,k)]),w);}return out.applyMatrix4(bi);};
 };
 function profilePoint(name,fallback){const a=rig.profile?.anchors?.[name]?.[0];return a?V(...a).multiplyScalar(rig.fitScale||1).add(V(0,rig.fitY||0,0)):V(...fallback);}
 const nativeBone=name=>rig.boneMap?.[name]||source.skeleton.bones.find(b=>b.name===name),mountBone=bone=>{if(!bone)return null;const known=places.get(bone);return known?known.clone():mount.worldToLocal(bone.getWorldPosition(V()));};
 const nativePoint=(mesh,range,top=false)=>{if(!mesh||!range)return null;mesh.updateMatrixWorld(true);const box=new THREE.Box3();for(let i=range[0];i<=range[1];i++){mesh.getVertexPosition(i,tmp);box.expandByPoint(mount.worldToLocal(mesh.localToWorld(tmp.clone())));}const point=box.getCenter(V());if(top)point.y=box.max.y;return point;};
 const mane=nativeHorse?longManeOf(rig.scene):null,longMane=!!mane,manePoint=mane&&frozen(mane,true),maneCount=mane?Math.min(mane.geometry.attributes.position.count,mane.geometry.userData.nativeReinHairPoints||Infinity):0,maneWorld=mane?.matrixWorld.clone();
 let hair=null;function* hairPoints(){if(!hair){const all=[];for(let i=0;i<maneCount;i++){all.push(manePoint(i,V()).applyMatrix4(maneWorld).applyMatrix4(mountInverse));if(i%1500===1499)yield;}hair=all;}return hair;}   // nativeReinHairPoints: the first locks alone cover the neck
 let skinFound=null;function* skinOf(){return skinFound||=yield* skinFinderSteps(THREE,points,tri,()=>true);}
 // Shared joint indices let generated hardware follow the same authored
 // tread/bit skin as the invisible source contacts used by the rider.
 function contactWeights(range){const mesh=rig.nativeContacts?.tack;if(!mesh||!range)return null;const scores=new Map(),g=mesh.geometry;for(let i=range[0];i<=range[1];i++)for(let k=0;k<4;k++){const joint=g.attributes.skinIndex.getComponent(i,k),weight=g.attributes.skinWeight.getComponent(i,k);scores.set(joint,(scores.get(joint)||0)+weight);}return compactWeights(scores);}
 const nativeTreads=nativeHorse?['left','right'].map(side=>({point:nativePoint(rig.nativeContacts?.tack,rig.nativeContacts?.treadRanges?.[side],true),weights:contactWeights(rig.nativeContacts?.treadRanges?.[side])})):[];
 const seat=(nativeHorse?mountBone(rig.nativeContacts?.seatFollower||rig.nativeSeatFollower):null)||rig.henryContacts?.point('seat',mount,V())?.clone()||profilePoint('saddle',[0,1.4,-.15]);
 const nativeBitWeights=nativeHorse?['left','right'].map(side=>contactWeights(rig.nativeContacts?.bitRanges?.[side])):[];
 const nativeBits=nativeHorse?['left','right'].map(side=>nativePoint(rig.nativeContacts?.tack,rig.nativeContacts?.bitRanges?.[side])):[];
 const skinPoint=frozen(source),ears=longMane?['ear_01_l_051','ear_01_r_055'].map(nativeBone):[],behindEars=ears.length===2&&ears.every(Boolean),earPoints=behindEars?ears.map(mountBone):[],earJoints=new Set();
 if(behindEars)for(const b of ears)b.traverse(o=>{const i=source.skeleton.bones.indexOf(o);if(i>=0)earJoints.add(i);});
 yield;
 for(let i=0;i<position.count;i++){
  skinPoint(i,tmp);const p=tmp.clone().applyMatrix4(toMount);points.push(p);
  const indices=[],values=[];for(let j=0;j<4;j++){indices.push(skinIndex.getComponent(i,j));values.push(skinWeight.getComponent(i,j));}weights.push({indices,values});
  if(i%1500===1499)yield;
 }
 const cells=createSkinCells(points,cellSize),nearest=cells.nearest;yield;
 function inverseBlend(i){
  const w=typeof i==='number'?weights[i]:i,known=blendOf.get(w);if(known)return known;const id=w.indices.join(',')+'|'+w.values.join(',');if(blendCache.has(id)){const same=blendCache.get(id);blendOf.set(w,same);return same;}
  const mix=M();mix.elements.fill(0);for(let j=0;j<4;j++)for(let k=0;k<16;k++)mix.elements[k]+=boneMatrices[w.indices[j]].elements[k]*w.values[j];
  const inv=M().multiplyMatrices(bindInverse,mix).multiply(bind).invert();blendCache.set(id,inv);blendOf.set(w,inv);return inv;
 }
 // A body with lighter levels says which of them is fine enough to lay leather on (nativeTackIndex).
 const surface=geometry.userData.nativeTackIndex||geometry.index;
 const tri=[];for(let i=0;i<(surface?.count||position.count);i+=3)tri.push([0,1,2].map(k=>surface?surface.getX(i+k):i+k));
 yield;
 function compactWeights(scores){const entries=[...scores].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,4),total=entries.reduce((n,[,v])=>n+v,0);while(entries.length<4)entries.push([0,0]);return {indices:entries.map(([i])=>i),values:entries.map(([,v])=>v/total)};}
 function mixWeights(a,b,t){const scores=new Map();for(const [w,f]of [[a,1-t],[b,t]])for(let k=0;k<4;k++)scores.set(w.indices[k],(scores.get(w.indices[k])||0)+w.values[k]*f);return compactWeights(scores);}
 function withWeights(resolver,build){const previous=skinWeightResolver;skinWeightResolver=resolver;try{return build();}finally{skinWeightResolver=previous;}}
 const floor=Math.min(...points.map(p=>p.y));
 // Surface sections use the actual deformed triangles, not ellipsoid guesses.
 // A list of points or triangles is read hundreds of times: once as plain numbers.
 const plain=new WeakMap();
 const numbersOf=(list,Type,put)=>{let a=plain.get(list);if(!a||a.length!==list.length*3){a=new Type(list.length*3);for(let i=0;i<list.length;i++)put(a,i*3,list[i]);plain.set(list,a);}return a;};
 function section(center,axis,u,v,filter=()=>true,surfacePoints=points,surfaceTriangles=tri,fixedOrigin=false){
  const segments=[];let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
  // Only triangles that cross the plane need their other two coordinates.
  const P=numbersOf(surfacePoints,Float64Array,(a,k,p)=>{a[k]=p.x;a[k+1]=p.y;a[k+2]=p.z;}),F=numbersOf(surfaceTriangles,Int32Array,(a,k,t)=>{a[k]=t[0];a[k+1]=t[1];a[k+2]=t[2];}),along=new Float64Array(surfacePoints.length),cx=center.x,cy=center.y,cz=center.z,nx=axis.x,ny=axis.y,nz=axis.z;for(let i=0,k=0;i<along.length;i++,k+=3)along[i]=(P[k]-cx)*nx+(P[k+1]-cy)*ny+(P[k+2]-cz)*nz;
  const flat=i=>{const p=surfacePoints[i],x=p.x-center.x,y=p.y-center.y,z=p.z-center.z;return [x*u.x+y*u.y+z*u.z,x*v.x+y*v.y+z*v.z];};
  for(let k=0;k<F.length;k+=3){const s0=along[F[k]]<0,s1=along[F[k+1]]<0;if(s0===s1&&s1===along[F[k+2]]<0)continue;const ids=surfaceTriangles[k/3];if(!ids.some(i=>filter(surfacePoints[i],i)))continue;const hits=[];
   for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3],da=along[a],db=along[b];if((da<0)===(db<0)||Math.abs(da-db)<1e-9)continue;const f=da/(da-db),p=flat(a),q=flat(b);hits.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]);}
   if(hits.length===2){segments.push(hits);for(const p of hits){minU=Math.min(minU,p[0]);maxU=Math.max(maxU,p[0]);minV=Math.min(minV,p[1]);maxV=Math.max(maxV,p[1]);}}
  }
  if(!segments.length)return null;
  const cu=fixedOrigin?0:(minU+maxU)/2,cv=fixedOrigin?0:(minV+maxV)/2,origin=center.clone().addScaledVector(u,cu).addScaledVector(v,cv);
  const radiusAt=(angle,from=null)=>{const dx=Math.sin(angle),dy=Math.cos(angle);let radius=0,ou=cu,ov=cv;if(from){const x=from.x-center.x,y=from.y-center.y,z=from.z-center.z;ou=x*u.x+y*u.y+z*u.z;ov=x*v.x+y*v.y+z*v.z;}
   for(const [a,b]of segments){const ax=a[0]-ou,ay=a[1]-ov,ex=b[0]-a[0],ey=b[1]-a[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const r=(ax*ey-ay*ex)/den,t=(ax*dy-ay*dx)/den;if(r>0&&t>=0&&t<=1)radius=Math.max(radius,r);}
   if(!radius)radius=1/Math.sqrt(dx*dx/Math.max(.001,(maxU-minU)**2/4)+dy*dy/Math.max(.001,(maxV-minV)**2/4));
   return radius;};
  return {origin,radiusAt,sample(angle,lift=.013){const r=radiusAt(angle)+lift;return origin.clone().addScaledVector(u,Math.sin(angle)*r).addScaledVector(v,Math.cos(angle)*r);}};
 }
 // Cut leather lies in one smooth curve across a horse, not on each polygon.
 // Radii from neighbouring sections are blended, then read between samples, so
 // edges stay straight and stacked layers keep their order.
 const TURN=160,SOFT=[.06,.24,.40,.24,.06];
 function smoothSurface(step,make,wander=0){
  const raw=new Map(),soft=new Map();
  const rawRow=i=>{if(raw.has(i))return raw.get(i);const s=make(i*step),row=s&&{origin:s.origin,at:s,radius:wander?null:Float32Array.from({length:TURN},(_,k)=>s.radiusAt(k/TURN*Math.PI*2))};raw.set(i,row||null);return row||null;};
  // A head's outline shifts its own centre from slice to slice; steady that
  // line first or every strap along it zigzags.
  const steady=i=>{const row=rawRow(i);if(!row||row.radius)return row;const c=V();let n=0;for(let j=-wander;j<=wander;j++){const r=rawRow(i+j)||row;const w=wander+1-Math.abs(j);c.addScaledVector(r.origin,w);n+=w;}c.divideScalar(n);row.centre=c;row.radius=Float32Array.from({length:TURN},(_,k)=>row.at.radiusAt(k/TURN*Math.PI*2,c));return row;};
  const softRow=i=>{if(soft.has(i))return soft.get(i);if(!steady(i)){soft.set(i,null);return null;}
   const sum=new Float32Array(TURN),origin=V();let total=0;for(let j=-2;j<=2;j++){const row=steady(i+j)||steady(i),w=SOFT[j+2];origin.addScaledVector(row.centre||row.origin,w);total+=w;for(let k=0;k<TURN;k++)sum[k]+=row.radius[k]*w;}
   const radius=new Float32Array(TURN);for(let k=0;k<TURN;k++){let r=0;for(let j=-2;j<=2;j++)r+=sum[(k+j+TURN)%TURN]*SOFT[j+2];radius[k]=r/total;}const row={origin:origin.divideScalar(total),radius};soft.set(i,row);return row;};
  const read=(at,angle,lift,u,v,axis)=>{const x=at/step,i=Math.floor(x+1e-6),f=Math.max(0,x-i),a=softRow(i),b=f>1e-4&&softRow(i+1)||a;if(!a)return null;
   let q=angle/(Math.PI*2)*TURN;q-=Math.floor(q/TURN)*TURN;const k=Math.floor(q)%TURN,g=q-Math.floor(q),n=(k+1)%TURN,r=(a.radius[k]*(1-g)+a.radius[n]*g)*(1-f)+(b.radius[k]*(1-g)+b.radius[n]*g)*f+.0012+lift;
   return a.origin.clone().lerp(b.origin,b===a?0:f).addScaledVector(u,Math.sin(angle)*r).addScaledVector(v,Math.cos(angle)*r);};
  read.ahead=function*(from,to){const a=Math.floor(from/step),b=Math.ceil(to/step);for(let i=a-2-wander;i<=b+2+wander;i++){rawRow(i);yield;}for(let i=a;i<=b;i++){softRow(i);yield;}};
  return read;
 }

 const backSurface=smoothSurface(1/90,zi=>section(V(0,seat.y-(nativeHorse?.45*clamp(seat.y/1.74,.7,1.25):.30),zi),V(0,0,1),V(1,0,0),V(0,1,0),p=>p.y>seat.y-(nativeHorse?.90:.68)&&Math.abs(p.z-seat.z)<.70,points,tri,nativeHorse)),RIGHT=V(1,0,0),UP=V(0,1,0);
 yield;if(nativeHorse)yield* backSurface.ahead(seat.z-.02,seat.z+.02);
 function back(z,angle,lift=.021){return backSurface(z,angle,lift,RIGHT,UP)||V(Math.sin(angle)*.28,seat.y-.27+Math.cos(angle)*.3,z);}
 const headPoll=(nativeHorse?mountBone(nativeBone('head_019')):null)||profilePoint('poll',[0,1.72,1.05]),headMuzzle=nativeBits.every(Boolean)&&nativeBits.length===2?nativeBits[0].clone().add(nativeBits[1]).multiplyScalar(.5):profilePoint('muzzle',[0,1.32,1.36]),headAxis=headPoll.clone().sub(headMuzzle).normalize(),headSide=nativeHorse&&nativeBits.every(Boolean)&&nativeBits.length===2?nativeBits[1].clone().sub(nativeBits[0]).normalize():V(1,0,0);
 headSide.addScaledVector(headAxis,-headSide.dot(headAxis)).normalize();if(headSide.x<0)headSide.negate();const headFront=V().crossVectors(headSide,headAxis).normalize();if(headFront.z<0)headFront.negate();
 const nativeFore=nativeHorse?mountBone(nativeBone('upperarm_l_0204')):null,nativeHind=nativeHorse?mountBone(nativeBone('upperleg_l_0405')):null;
 const fitLength=nativeFore&&nativeHind?clamp(Math.abs(nativeFore.z-nativeHind.z)/1.38,.67,1.25):1,fitWidth=nativeHorse?clamp(back(seat.z,Math.PI/2,0).distanceTo(back(seat.z,-Math.PI/2,0))/.62,.74,1.24):1;
 const fitProfile={nativeHorse,seat:seat.toArray(),poll:headPoll.toArray(),muzzle:headMuzzle.toArray(),lengthScale:fitLength,widthScale:fitWidth};
 // The native saddle contains disconnected horn, seat, skirt and strap
 // islands. A radial maximum through those parts jumps between surfaces. Keep
 // overlays on a continuous torso envelope; the authored seat remains the fit
 // contact foundation, even when its visible parts are unequipped. Fixed section origins prevent neck/leg
 // islands from moving the cloth coordinate frame from one row to the next.
 function saddleBack(z,angle,lift){return back(z,angle,lift);}
 const headBones=rig.profile?.tackFit?.headBones?RegExp(rig.profile.tackFit.headBones,'i'):/head|jaw|lip|nose/i;
 const headSurface=smoothSurface(.025,fi=>section(headMuzzle.clone().lerp(headPoll,fi),headAxis,headSide,headFront,(p,i)=>p.y>headMuzzle.y-.15&&p.z>headMuzzle.z-.58&&weights[i].indices.some((n,j)=>weights[i].values[j]>.25&&headBones.test(source.skeleton.bones[n].name))),4);
 function head(f,angle,lift=.013){return headSurface(f,angle,lift,headSide,headFront)||headMuzzle.clone().lerp(headPoll,f).addScaledVector(headSide,Math.sin(angle)*.10).addScaledVector(headFront,Math.cos(angle)*.07);}
 // GLTFLoader sanitizes reserved dots in artist joint names (FL.pastern ->
 // FLpastern). Use the same canonical lookup as the artist motion controller.
 const jointKey=name=>name.replace(/[.\s]/g,''),jointMap=new Map(source.skeleton.bones.map(b=>[jointKey(b.name),b]));
 const legSections=new Map(),findBone=names=>names.map(name=>jointMap.get(jointKey(name))).find(Boolean),bonePoint=mountBone;
 const legFrames=[
  [['fingers_01_l_0187','BN_L_Hand_041_042','FL.pastern','DEF-fore_pastern.L'],['hand_l_0206','BN_l_Forearm_040_041','FL.cannon','DEF-metacarpus.L']],
  [['fingers_01_r_0273','BN_R_Hand_046_048','FR.pastern','DEF-fore_pastern.R'],['hand_r_0272','BN_R_Forearm_045_047','FR.cannon','DEF-metacarpus.R']],
  [['toes_01_l_0408','BN_L_Foot_054_057','HL.pastern','RL.pastern','DEF-hind_pastern.L'],['foot_l_0407','BN_L_HorseLink_053_056','HL.cannon','RL.cannon','DEF-metatarsus.L']],
  [['toes_01_r_0477','BN_R_Foot_00_063','HR.pastern','RR.pastern','DEF-hind_pastern.R'],['foot_r_0476','BN_R_HorseLink_058_062','HR.cannon','RR.cannon','DEF-metatarsus.R']],
 ].map(([lower,upper],i)=>{const lowerBone=findBone(lower),upperBone=findBone(upper),low=bonePoint(lowerBone)||V(i%2?-.12:.12,floor+.18,i<2?.45:-.62),high=bonePoint(upperBone)||low.clone().add(V(0,.34,0)),axis=high.clone().sub(low).normalize(),u=V(1,0,0).addScaledVector(axis,-axis.x).normalize(),v=V().crossVectors(u,axis).normalize();const branch=upperBone?.parent,ownedBones=new Set();if(nativeHorse&&branch)branch.traverse(b=>{if(b.isBone)ownedBones.add(source.skeleton.bones.indexOf(b));});return {low,high,axis,u,v,ownedBones,lower:lowerBone?.name||null,upper:upperBone?.name||null};});
 Object.assign(legFit,{resolvedEndpoints:legFrames.reduce((n,f)=>n+!!f.lower+!!f.upper,0),frames:legFrames.map(f=>({lower:f.lower,upper:f.upper})),fallbackSections:0});
 // From here on only the measures count. The horse itself is let go, it may be sold tomorrow.
 yield;source={skeleton:{bones:source.skeleton.bones.map(b=>({name:b.name}))}};rig={profile:{tackFit:rig.profile?.tackFit},henryRoot:!!rig.henryRoot};tack={saddle:!!tack.saddle,bridle:!!tack.bridle};mount=null;places.clear();jointMap.clear();
 function leg(legIndex,t,angle,lift=.012){const f=legFrames[legIndex],ti=Math.round(t*100)/100,id=legIndex+':'+ti;let s=legSections.get(id);if(!legSections.has(id)){const center=f.low.clone().lerp(f.high,ti);s=section(center,f.axis,f.u,f.v,(p,i)=>{const d=p.clone().sub(center);return Math.abs(d.dot(f.u))<(nativeHorse?.105:.13)&&Math.abs(d.dot(f.v))<(nativeHorse?.105:.13)&&(!nativeHorse||weights[i].indices.some((bone,k)=>weights[i].values[k]>.12&&f.ownedBones.has(bone)));});legSections.set(id,s);if(!s)legFit.fallbackSections++;}return s?s.sample(angle,lift):f.low.clone().lerp(f.high,t).addScaledVector(f.u,Math.sin(angle)*.06).addScaledVector(f.v,Math.cos(angle)*.06);}

 // Small reusable material maps add real surface relief. Cloth seams recede into
 // padded cells; leather has finer grain and pressed tooling rather than noise.
 const weave=cloth=>{if(!textures.has(cloth)){textures.add(cloth);cloth.used++;}};
 function textile(d,kind,rainbowAxis=null){
  const same=JSON.stringify([d.pattern,d.variant,kind,kind==='cloth'?d.cloth:d.leather,d.lining,rainbowAxis,rainbowAxis&&d.palette]),known=cloths.get(same);if(known){weave(known);return known.look;}
  const size=256,color=new Uint8Array(size*size*4),height=new Uint8Array(size*size*4),base=new THREE.Color(kind==='cloth'?d.cloth:d.leather),lining=new THREE.Color(d.lining),seed=hash(d.pattern+d.variant+kind);base.convertLinearToSRGB();lining.convertLinearToSRGB();
  const spectrum=rainbowAxis?(Array.isArray(d.palette)&&d.palette.length===6?d.palette:['#ef4559','#f78d32','#f4cf44','#42b976','#418bed','#9254d9']).map(hex=>new THREE.Color(hex).convertLinearToSRGB()):null;
  const line=t=>{const f=Math.abs(t-Math.round(t));return Math.exp(-f*f/0.0022);};
  const fill=y=>{for(let x=0;x<size;x++){
   const u=x/size,v=y/size,noise=((Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263))>>>0)%1000/1000-.5;let seam=0;
   if(d.pattern==='quilt')seam=Math.max(line((u+v)*5),line((u-v)*5));
   else if(d.pattern==='chevron')seam=line((v+Math.abs(u*4%1-.5)*.44)*10);
   else if(d.pattern==='lattice')seam=Math.max(line(u*8),line(v*8));
   else if(d.pattern==='herringbone')seam=line(u*8+(Math.floor(v*12)%2?1:-1)*v*6);
   else if(d.pattern==='plain')seam=kind==='cloth'?Math.max(line((u+v)*5),line((u-v)*5)):0;
   else seam=Math.pow(Math.abs(Math.sin(u*25+Math.sin(v*20)*1.8)),18);
   const cloth=kind==='cloth',weave=cloth?((x%3===0||y%3===0)?-.022:.008):0,shade=1+noise*(cloth?.042:.065)+weave-seam*(cloth?.14:.11),stitch=seam*(cloth?.075:.035),h=clamp(cloth?.72-seam*.50+noise*.045:.50+noise*.19-seam*.13,0,1);
   // Broad dyed bands retain the fabric grain and recessed stitching. Tiny
   // transitions soften the woven join without washing the six hues together.
   let dyed=base;if(spectrum){const phase=clamp((rainbowAxis==='u'?u:v)*6,0,5.999),band=Math.floor(phase),f=phase-band,blend=clamp((f-.90)/.10,0,1);dyed=spectrum[band].clone().lerp(spectrum[Math.min(5,band+1)],blend);}
   for(let k=0;k<3;k++){const a=[dyed.r,dyed.g,dyed.b][k],b=[lining.r,lining.g,lining.b][k];color[(y*size+x)*4+k]=clamp((a*(1-stitch)+b*stitch)*shade*255,0,255);height[(y*size+x)*4+k]=h*255;}color[(y*size+x)*4+3]=height[(y*size+x)*4+3]=255;
  }};
  const cloth={key:same,used:0,look:null},ready=()=>{if(!cloths.has(same))cloths.set(same,cloth);};
  if(queue)queue.push(function*(){for(let y=0;y<size;y++){fill(y);if(y%16===15)yield;}ready();});else{for(let y=0;y<size;y++)fill(y);ready();}
  const make=(bytes,srgb)=>{const tex=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);if(srgb)tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=rainbowAxis?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;};
  cloth.look={map:make(color,true),bumpMap:make(height,false),bumpScale:kind==='cloth'?.007:.0023};weave(cloth);return cloth.look;
 }
 /* Printed cloth of somebody's own (cloth-prints.mjs). On a pad the print stands upright on both sides and meets on the
  * spine; round a leg it closes without a seam. The quilting of the plain cloth lies over it. */
 function printed(d,slot){
  const leg=slot==='shoes',same=JSON.stringify(['print',d.print,d.cloth,d.second,d.pattern,leg]),known=cloths.get(same);if(known){weave(known);return known.look;}
  const plain=textile({...d,print:'none'},'cloth'),W=leg?384:512,H=leg?256:512,wide=WIDE[d.print],motifs=leg?6:0,metres=leg?[wide*6,wide*6*.9]:[.76,.56],rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),color=new Uint8Array(W*H*4);
  const base=rgb(d.cloth),second=rgb(d.second),pale=rgb('#f6f0e2'),dark=rgb('#3a2d26'),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),thread=Math.min(far(pale,base),far(pale,second)*1.3)>.30?pale:dark,f=v=>v*v*(3-2*v);
  // Yarn and quilting as light and shade: the print takes them over from the plain cloth of this design.
  const seamAt=(u,v)=>{const line=t=>{const q=Math.abs(t-Math.round(t));return Math.exp(-q*q/.0022);};return d.pattern==='quilt'?Math.max(line((u+v)*5),line((u-v)*5)):d.pattern==='chevron'?line((v+Math.abs(u*4%1-.5)*.44)*10):d.pattern==='lattice'?Math.max(line(u*8),line(v*8)):d.pattern==='herringbone'?line(u*8+(Math.floor(v*12)%2?1:-1)*v*6):Math.pow(Math.abs(Math.sin(u*25+Math.sin(v*20)*1.8)),18);};
  const lit=function*(){for(let y=0;y<H;y++){for(let x=0;x<W;x++){const u=leg?x/W:y/H/2,v=leg?y/H:x/W,n=((Math.imul(x+7,374761393)^Math.imul(y+3,668265263))>>>0)%1000/1000-.5;color[(y*W+x)*4+3]=clamp((.955+n*.05+((x%3===0||y%3===0)?-.022:.008)-seamAt(u,v)*.15)*255,0,255);}if(y%16===15)yield;}};
  const cloth={key:same,used:0,look:null,bytes:W*H*4},ready=()=>{if(!cloths.has(same))cloths.set(same,cloth);};
  const all=function*(){yield* lit();yield* dye({kind:d.print,size:[W,H],metres,base,second,thread,out:color,rows:12,around:motifs});ready();};
  if(queue)queue.push(all);else{for(const _ of all());}
  const tex=new THREE.DataTexture(color,W,H,THREE.RGBAFormat);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=8;
  // A pad: along the horse = across the print, and from the lower edge up to the spine = up. Both halves are the same cloth, mirrored.
  if(leg){tex.wrapS=THREE.RepeatWrapping;tex.wrapT=THREE.ClampToEdgeWrapping;}else{tex.wrapS=THREE.ClampToEdgeWrapping;tex.wrapT=THREE.MirroredRepeatWrapping;tex.matrixAutoUpdate=false;tex.matrix.set(0,1,0,2,0,0,0,0,1);}
  tex.needsUpdate=true;cloth.look={map:tex,bumpMap:plain.bumpMap,bumpScale:plain.bumpScale};weave(cloth);return cloth.look;
 }
 // What somebody made at Bo's bench is to look like the swatch it was picked from (own-tack.mjs `dyed`).
 const toned=new WeakMap(),inSun=d=>{if(!d.own)return d;let t=toned.get(d);if(!t)toned.set(d,t={...d,leather:dyed(d.leather,'leather'),cloth:dyed(d.cloth,'cloth'),second:dyed(d.second,'cloth'),accent:dyed(d.accent,'edge')});return t;};
 function materials(d,slot){
  d=inSun(d);
  const make=(color,opts={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.67,...opts});resources.add(m);return m;};
  const mat={leather:make('#ffffff',{...textile(d,'leather'),roughness:.49}),cloth:make('#ffffff',{...PRINTS[d.print]?printed(d,slot):textile(d,'cloth'),roughness:.89}),lining:make(d.lining,{roughness:.95}),edge:make(d.accent,{roughness:.49}),metal:make(d.metal,{metalness:.8,roughness:.27}),gem:make(d.accent,{metalness:.35,roughness:.18})};
  if(d.named&&slot==='pad'){mat.sewn=make('#ffffff',{roughness:.62,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});mat.sewn.name='sewn name';}
  if(PRINTS[d.print]&&slot==='shoes')mat.band=make('#ffffff',{...textile({...d,print:'none',cloth:d.accent},'cloth'),roughness:.89});   // the bandage over printed legwear is plain
  if(d.rainbow===true){mat.rainbowCloth=make('#ffffff',{...textile(d,'cloth','v'),roughness:.84});mat.rainbowLeather=make('#ffffff',{...textile(d,'leather','u'),roughness:.57});for(const name of ['rainbowCloth','rainbowLeather']){mat[name].name=name;mat[name].userData.collectionRainbow=true;}}
  // Thread that shows on both dark hide and pale cloth of the same set.
  const pick=(on,...from)=>{const base=new THREE.Color(on),l=c=>c.r*.2126+c.g*.7152+c.b*.0722;return from.map(c=>new THREE.Color(c)).sort((a,b)=>Math.abs(l(b)-l(base))-Math.abs(l(a)-l(base)))[0];};
  for(const [name,kind,on]of[['leather','leather',d.leather],['edge','leather',d.accent],['cloth','cloth',d.cloth],['band','cloth',d.accent],['rainbowCloth','cloth',d.cloth],['rainbowLeather','leather',d.leather]])if(mat[name])applyTackSurface({THREE,material:mat[name],kind,thread:pick(on,d.lining,d.accent,d.metal)});
  return mat;
 }
 // Layers a centimetre apart used to copy whichever single skin vertex was
 // nearest, bend differently and cut through each other. Average the skin
 // around that spot, so a saddle's leathers all move as one.
 const EASE={saddle:.085,pad:.085,bridle:.030},easedWeights=new Map();
 function easedWeight(i,slot){
  const reach=EASE[slot];if(!reach)return weights[i];const id=slot+i;if(easedWeights.has(id))return easedWeights.get(id);
  const c=points[i],scores=new Map();
  cells.near(c.x,c.y,c.z,Math.ceil(reach/cellSize),j=>{const t=1-points[j].distanceToSquared(c)/(reach*reach);if(t<=0)return;for(let k=0;k<4;k++)scores.set(weights[j].indices[k],(scores.get(weights[j].indices[k])||0)+weights[j].values[k]*t*t);});
  const out=compactWeights(scores);easedWeights.set(id,out);return out;
 }
 // Under a long mane the saddle and its pad stay on the back: they take nothing from the neck, or their front would
 // stretch along with it when the horse grazes.
 const neckJoints=longMane?new Set(source.skeleton.bones.flatMap((b,i)=>/^neck/i.test(b.name)?[i]:[])):null,backJoint=longMane?source.skeleton.bones.findIndex(b=>b.name==='spine_04_012'):-1,backWeights=new Map();
 function tackWeight(i,slot){
  const w=easedWeight(i,slot);if(!neckJoints||backJoint<0||slot!=='saddle'&&slot!=='pad'||!w.indices.some((j,k)=>w.values[k]>0&&neckJoints.has(j)))return w;
  const id=slot+i;if(!backWeights.has(id)){const scores=new Map();w.indices.forEach((j,k)=>{const to=neckJoints.has(j)?backJoint:j;scores.set(to,(scores.get(to)||0)+w.values[k]);});backWeights.set(id,compactWeights(scores));}return backWeights.get(id);
 }
 // In patient work each piece waits in line, and is laid on the horse some hundred points at a time.
 const inTurn=make=>(...args)=>{if(!queue)return make(...args);const resolver=skinWeightResolver;queue.push(()=>withWeights(resolver,()=>{make(...args);}));};
 function skinGeo(geo,material,slot,name){const steps=skinSteps(geo,material,slot,name,skinWeightResolver);if(queue){queue.unshift(()=>steps);return null;}let at;do at=steps.next();while(!at.done);return at.value;}
 function* skinSteps(geo,material,slot,name,resolver){const p=geo.attributes.position,raw=[],indices=[],values=[],v=V();geo.setAttribute('tackRest',new THREE.BufferAttribute(Float32Array.from(p.array),3));if(!geo.attributes.tackCut)geo.setAttribute('tackCut',new THREE.BufferAttribute(new Float32Array(p.count*4),4));for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const j=nearest(v),w=resolver?.(v)||tackWeight(j,slot);v.applyMatrix4(toSource).applyMatrix4(inverseBlend(w));raw.push(v.x,v.y,v.z);indices.push(...w.indices);values.push(...w.values);if(i%160===159)yield;}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(raw,3));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(values,4));geo.deleteAttribute('normal');geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new THREE.SkinnedMesh(geo,material);mesh.name=name;slotGroups[slot].add(mesh);batches.push(mesh);resources.add(geo);stats.vertices+=p.count;stats.triangles+=(geo.index?.count||p.count)/3;stats.meshes++;return mesh;
 }
 function* mergeSteps(slot){
  const byMaterial=new Map();for(const mesh of slotGroups[slot].children){if(!byMaterial.has(mesh.material))byMaterial.set(mesh.material,[]);byMaterial.get(mesh.material).push(mesh);}
  for(const [material,meshes]of byMaterial){if(meshes.length<2)continue;const total=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0),geo=new THREE.BufferGeometry(),attributes={position:[Float32Array,3],normal:[Float32Array,3],uv:[Float32Array,2],skinIndex:[Uint16Array,4],skinWeight:[Float32Array,4],tackRest:[Float32Array,3],tackCut:[Float32Array,4]},indices=[];
   for(const [name,[Type,width]]of Object.entries(attributes)){const data=new Type(total*width);let offset=0;for(const m of meshes){const a=m.geometry.attributes[name];if(a)data.set(a.array,offset*width);offset+=m.geometry.attributes.position.count;}geo.setAttribute(name,new THREE.BufferAttribute(data,width));}
   let offset=0;for(const mesh of meshes){const g=mesh.geometry,n=g.attributes.position.count;for(let i=0;i<(g.index?.count||n);i++)indices.push(offset+(g.index?g.index.getX(i):i));offset+=n;mesh.removeFromParent();batches.splice(batches.indexOf(mesh),1);resources.delete(g);g.dispose();}
   geo.setIndex(indices);geo.computeBoundingSphere();resources.add(geo);const merged=new THREE.SkinnedMesh(geo,material);merged.name=slot+' / '+meshes.map(m=>m.name).join(', ');merged.userData.parts=meshes.map(m=>m.name);let partOffset=0;merged.userData.partRanges=meshes.map(m=>{const part={name:m.name,start:partOffset,count:m.geometry.attributes.position.count};partOffset+=part.count;return part;});slotGroups[slot].add(merged);batches.push(merged);stats.meshes-=meshes.length-1;
   yield;
  }
 }
 // Close a sampled surface with an inset underside and edge walls. Separate
 // wall vertices preserve the visible leather/cloth thickness at each cut edge.
 const patch=inTurn(patchNow),tube=inTurn(tubeNow),placeGeo=inTurn(placeNow);
 function patchNow(slot,name,material,n,m,sample,thickness=0,flip=false){
  const p=[],uv=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){p.push(...sample(i/n,j/m).toArray());uv.push(i/n,j/m);}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(...(flip?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals();
  if(thickness){const count=p.length/3,normals=geo.attributes.normal.array;
   // One side of every pair is wound the other way. Its lining used to be laid
   // on the outside, so the piece above it broke through in ragged flecks.
   if(slot==='saddle'||slot==='pad'||slot==='bridle'){let out=0,all=0;const c=V(),e=V();for(let i=0;i<count;i++){c.fromArray(p,i*3);if(slot==='bridle')e.copy(headMuzzle).lerp(headPoll,clamp(c.clone().sub(headMuzzle).dot(headAxis)/headPoll.distanceTo(headMuzzle),0,1));else e.set(0,Math.min(c.y,seat.y-.30),c.z);c.sub(e).normalize();const d=c.x*normals[i*3]+c.y*normals[i*3+1]+c.z*normals[i*3+2];out+=d;all+=Math.abs(d);}
    if(out<0&&all/count>.45){for(let i=0;i<normals.length;i++)normals[i]*=-1;for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t;}flip=!flip;}}
   const front=ix.slice();for(let i=0;i<count;i++){p.push(p[i*3]-normals[i*3]*thickness,p[i*3+1]-normals[i*3+1]*thickness,p[i*3+2]-normals[i*3+2]*thickness);uv.push(uv[i*2],uv[i*2+1]);}for(let i=0;i<front.length;i+=3)ix.push(front[i]+count,front[i+2]+count,front[i+1]+count);
   const rim=[];for(let i=0;i<=n;i++)rim.push(i);for(let j=1;j<=m;j++)rim.push(j*(n+1)+n);for(let i=n-1;i>=0;i--)rim.push(m*(n+1)+i);for(let j=m-1;j>0;j--)rim.push(j*(n+1));
   // One continuous wall: its light rolls round the cut instead of breaking at
   // every quad, with half the vertices.
   const at=p.length/3,wall=rim.length;for(let i=0;i<=wall;i++){const j=rim[i%wall];for(const k of[j,j+count]){p.push(...p.slice(k*3,k*3+3));uv.push(i/wall,k===j?0:1);}}
   for(let i=0;i<wall;i++){const a=at+i*2;ix.push(...(flip?[a,a+3,a+2,a,a+1,a+3]:[a,a+2,a+3,a,a+3,a+1]));}
  }
  // Metres in from each cut edge, for stitching and burnished rims.
  const gap=(a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]),row=n+1;let wide=0,tall=0;for(let i=0;i<n;i++)wide+=gap((m>>1)*row+i,(m>>1)*row+i+1);for(let j=0;j<m;j++)tall+=gap(j*row+(n>>1),(j+1)*row+(n>>1));
  const cut=new Float32Array(p.length/3*4);for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)cut.set([i/n*wide,j/m*tall,wide,tall],(j*row+i)*4);geo.setAttribute('tackCut',new THREE.BufferAttribute(cut,4));
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);material.side=THREE.DoubleSide;return skinGeo(geo,material,slot,name);
 }
 function tubeNow(slot,name,points,radius,material,closed=false){if(closed&&points[0].distanceToSquared(points.at(-1))<1e-12)points=points.slice(0,-1);const curve=new THREE.CatmullRomCurve3(points,closed,'centripetal'),geo=new THREE.TubeGeometry(curve,Math.max(8,Math.min(100,points.length*2)),radius,5,closed);return skinGeo(geo,material,slot,name);}
 function placeNow(slot,name,geo,material,point,normal,size=1,turn=0){const q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),normal.clone().normalize()),mat=M().compose(point,q,V(size,size,size));if(turn)mat.multiply(M().makeRotationZ(turn));geo.applyMatrix4(mat);return skinGeo(geo,material,slot,name);}
 // Premium collections use the same fitted surfaces and materials. These
 // small raised settings add distinct craft/silhouette without animation loops.
 function premiumEmbellishment(slot,d,mat,point,normal,size){
  const theme=d.premiumTheme;if(!['starlight','dragonfire','blossom','glacier','forestguardian'].includes(theme))return;
  const q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),normal.clone().normalize()),at=(x,y,z=.23)=>V(x,y,z).multiplyScalar(size).applyQuaternion(q).add(point);
  const plate=(name,shapes,material=mat.metal,depth=.10)=>placeGeo(slot,name,new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:5}),material,at(0,0),normal,size);
  if(theme==='starlight'){
   const stars=[[-1.00,.73],[-.12,1.34],[.92,.96]];tube(slot,'Starlight constellation inlay',stars.map(([x,y])=>at(x,y)),size*.024,mat.metal);
   for(const [x,y]of stars)placeGeo(slot,'Starlight moonstone setting',new THREE.OctahedronGeometry(1,0),mat.gem,at(x,y,.29),normal,size*.135);
  }else if(theme==='dragonfire'){
   const flames=[];for(const side of[-1,1]){const shape=new THREE.Shape();shape.moveTo(side*.40,-.55);shape.bezierCurveTo(side*1.34,-.05,side*1.29,.42,side*.72,1.39);shape.bezierCurveTo(side*.92,.31,side*.31,.52,side*.40,-.55);shape.closePath();flames.push(shape);}plate('Dragonfire swept flame crest',flames,mat.metal,.11);
  }else if(theme==='blossom'){
   const petals=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5,shape=new THREE.Shape(),xy=(x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];shape.moveTo(...xy(0,.09));shape.bezierCurveTo(...xy(-.48,.44),...xy(-.33,.90),...xy(0,.81));shape.bezierCurveTo(...xy(.33,.90),...xy(.48,.44),...xy(0,.09));shape.closePath();petals.push(shape);}plate('Cherry Blossom layered petals',petals,mat.edge,.17);
   placeGeo(slot,'Cherry Blossom gold pollen centre',new THREE.SphereGeometry(1,8,5),mat.metal,at(0,0,.48),normal,size*.17);
  }else if(theme==='glacier'){
   for(const [x,y,height,turn]of[[-.56,.15,.57,-.23],[0,.38,.90,0],[.56,.15,.57,.23]]){const crystal=new THREE.OctahedronGeometry(1,0);crystal.scale(.20,height,.20);placeGeo(slot,'Glacier faceted crystal cluster',crystal,mat.gem,at(x,y,.37),normal,size,turn);}
  }else{
   const leaves=[];for(const side of[-1,1]){const shape=new THREE.Shape();shape.moveTo(side*.60,-.55);shape.bezierCurveTo(side*1.65,-.14,side*1.28,.67,side*.80,.94);shape.bezierCurveTo(side*.49,.12,side*.37,-.02,side*.60,-.55);shape.closePath();leaves.push(shape);tube(slot,'Forest Guardian golden leaf vein',[at(side*.60,-.55,.38),at(side*.82,.13,.38),at(side*.80,.90,.38)],size*.024,mat.metal);}plate('Forest Guardian paired leaf border',leaves,mat.edge,.12);
  }
 }
 function ornament(slot,d,mat,point,normal,size){
  if(d.ornament==='none')return;
  const kind=d.ornament,shape=new THREE.Shape(),outline=[],add=(x,y)=>outline.push([x,y]);let shapes=[shape];
  const radial=(count,inner=.45,phase=Math.PI/2)=>{for(let i=0;i<count*2;i++){const a=phase+i*Math.PI/count,r=i%2?inner:1;add(Math.cos(a)*r,Math.sin(a)*r);}};
  if(kind==='crescent'){shape.absarc(0,0,1,.6,Math.PI*2-.6,false);shape.absarc(.48,0,.79,Math.PI*2-.45,.45,true);}
  else if(['leaf','feather','wisp','flame'].includes(kind)){shape.moveTo(0,-1);shape.bezierCurveTo(-1,-.3,-.8,.4,kind==='flame'?.12:0,1);shape.bezierCurveTo(kind==='wisp'?-.2:.85,.45,1,-.25,0,-1);}
  else if(kind==='bolt')outline.push([.05,1],[-.72,-.12],[-.08,-.12],[-.25,-1],[.74,.18],[.10,.18]);
  else if(kind==='compass'){for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?.18:i%4===0?1:.6;add(Math.sin(a)*r,Math.cos(a)*r);}}
  else if(kind==='snowflake')radial(6,.29);
  else if(kind==='maple')outline.push([0,1],[.2,.53],[.55,.72],[.46,.22],[1,.32],[.72,-.12],[.87,-.39],[.24,-.5],[.09,-1],[-.09,-1],[-.24,-.5],[-.87,-.39],[-.72,-.12],[-1,.32],[-.46,.22],[-.55,.72],[-.2,.53]);
  else if(kind==='thorn')radial(5,.19);
  else if(kind==='star')radial(5,.45);
  else if(kind==='crystal')outline.push([0,1],[.61,.38],[.46,-.55],[0,-1],[-.46,-.55],[-.61,.38]);
  else if(kind==='shell'){shape.moveTo(0,-.8);for(let i=0;i<=12;i++){const a=Math.PI*(i/12),r=1+(i%2?.1:0);shape.lineTo(Math.cos(a)*r,Math.sin(a)*r-.25);}shape.closePath();}
  else if(kind==='moth'||kind==='ribbon'){shape.moveTo(0,.2);shape.bezierCurveTo(-1,1,-1.1,-.6,0,-.2);shape.bezierCurveTo(1.1,-.6,1,1,0,.2);}
  else if(kind==='wave'){for(let i=0;i<=30;i++){const x=i/15-1;add(x,Math.sin(x*5)*.27+.26);}for(let i=30;i>=0;i--){const x=i/15-1;add(x,Math.sin(x*5)*.27-.26);}}
  else if(['rose','orchid','thistle'].includes(kind)){const count=kind==='rose'?9:kind==='orchid'?5:14;for(let i=0;i<80;i++){const a=i/80*Math.PI*2,r=.74+.24*Math.cos(a*count);add(Math.cos(a)*r,Math.sin(a)*r);}}
  else if(kind==='pearl'){placeGeo(slot,'Pearl button',new THREE.SphereGeometry(.82,12,8),mat.gem,point,normal,size);return;}
  else if(['wheat','vine','lavender','reeds','laurel'].includes(kind)){
   shapes=[];const stem=(x,top,bottom=-1)=>{const s=new THREE.Shape();s.moveTo(x-.045,bottom);s.lineTo(x+.045,bottom);s.lineTo(x+.035,top);s.lineTo(x-.035,top);s.closePath();shapes.push(s);};
   const leaf=(x,y,rx,ry,turn=0)=>{const s=new THREE.Shape();for(let i=0;i<=20;i++){const a=i/20*Math.PI*2,px=Math.cos(a)*rx,py=Math.sin(a)*ry,nx=x+px*Math.cos(turn)-py*Math.sin(turn),ny=y+px*Math.sin(turn)+py*Math.cos(turn);if(i)s.lineTo(nx,ny);else s.moveTo(nx,ny);}s.closePath();shapes.push(s);};
   if(kind==='reeds'){for(const [x,top]of[[-.45,.65],[0,1],[.45,.42]]){stem(x,top-.12);leaf(x,top-.12,.11,.30);} }
   else if(kind==='laurel'){for(const side of[-1,1])for(let j=0;j<5;j++){const a=j/5*Math.PI*.75,x=side*(.25+.42*Math.sin(a)),y=-.76+j*.34;leaf(x,y,.14,.27,-side*(.42+j*.16));}}
   else if(kind==='lavender'){stem(0,.92);for(let j=0;j<5;j++)for(const side of[-1,1])leaf(side*(.17-j*.022),-.05+j*.22,.12-j*.010,.145,side*.45);leaf(-.3,-.56,.12,.32,-.7);leaf(.3,-.37,.12,.32,.7);}
   else{stem(0,.96);const count=kind==='wheat'?5:3;for(let j=0;j<count;j++)for(const side of[-1,1])leaf(side*(kind==='wheat'?.22:.34),-.59+j*(kind==='wheat'?.29:.52),kind==='wheat'?.11:.21,kind==='wheat'?.22:.34,-side*.68);}
  }
  else radial(7,.6);
  if(outline.length){shape.moveTo(...outline[0]);for(const p of outline.slice(1))shape.lineTo(...p);shape.closePath();}
  const geo=new THREE.ExtrudeGeometry(shapes,{depth:.15,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:10});placeGeo(slot,kind+' engraved emblem',geo,mat.metal,point,normal,size);
  if(!['wheat','vine','lavender','reeds','laurel','pearl'].includes(kind))placeGeo(slot,'Inset '+kind+' stone',new THREE.OctahedronGeometry(.20,0),mat.gem,point.clone().addScaledVector(normal,size*.20),normal,size);
  premiumEmbellishment(slot,d,mat,point,normal,size);
 }
 function buckle(slot,mat,point,normal,width=.040,height=.048,turn=0){
  const shape=new THREE.Shape(),hole=new THREE.Path(),w=width/2,h=height/2,r=Math.min(w,h)*.22;
  shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
  hole.moveTo(-w*.61,-h*.62);hole.lineTo(-w*.61,h*.62);hole.lineTo(w*.61,h*.62);hole.lineTo(w*.61,-h*.62);hole.closePath();shape.holes.push(hole);
  placeGeo(slot,'Rounded cast buckle',new THREE.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:true,bevelSize:.0014,bevelThickness:.0014,bevelSegments:1,curveSegments:3,steps:1}),mat.metal,point,normal,1,turn);
  placeGeo(slot,'Buckle tongue',new THREE.BoxGeometry(.003,height*.75,.004),mat.metal,point.clone().addScaledVector(normal,.005),normal,1,turn);
 }
 function rim(slot,d,mat,points,r=.007){
  tube(slot,d.trim+' rolled bound edge',points,r,mat.edge,true);
  if(d.trim==='double')tube(slot,'Inner double binding',points.map(p=>p.clone().lerp(seat,.020)),r*.48,mat.metal,true);
  if(d.trim==='studded')for(let i=0;i<points.length;i+=4)placeGeo(slot,'Edge rivet',new THREE.SphereGeometry(r*.72,6,4),mat.metal,points[i],V(0,1,0));
  if(d.trim==='braid')for(const phase of[0,Math.PI])tube(slot,'Braided border strand',points.map((p,i)=>p.clone().add(V(Math.sin(i*2.4+phase)*r*.54,Math.cos(i*2.4+phase)*r*.54,0))),r*.30,mat.leather,true);
  if(d.trim==='scallop')tube(slot,'Scalloped stitched binding',points.map((p,i)=>p.clone().lerp(seat,.012+.008*(1+Math.cos(i*Math.PI/2)))),r*.35,mat.metal,true);
 }
 function pad(d,mat){const profile=d.profile,roomy=d.own?1.10:1,half=(profile==='round'?.32:profile==='swallowtail'?.40:.365)*roomy*fitLength,spread=(profile==='shield'?1.36:1.28)*(d.own?1.07:1);   // what one made oneself is to show round the saddle
  const sample=(u,v,lift=.039)=>{const a=(u*2-1)*spread,s=Math.abs(u*2-1);let front=half,backHalf=half;
   if(profile==='round'){front*=Math.sqrt(Math.max(.12,1-.56*s*s));backHalf=front;}
   if(profile==='swallowtail')backHalf*=1+.23*s-.16*(1-s);if(profile==='shield')backHalf*=1.1-.36*s;if(profile==='scallop')backHalf+=.025*Math.cos(u*Math.PI*8);
   return back(seat.z-backHalf+(front+backHalf)*v,a,lift);};
  patch('pad','Thick quilted '+profile+' pad',mat.cloth,24,20,(u,v)=>sample(u,v),.017);
  if(mat.rainbowCloth)for(const side of[0,1])patch('pad','Dyed rainbow quilted side panel',mat.rainbowCloth,8,24,(u,v)=>sample(side?1-(.075+u*.23):.075+u*.23,.065+v*.86,.047),.005);
  // Broad contrast binding is a cut fabric band, with a rolled outer finish.
  const hem=d.named?.105:.065;   // a name needs room
  for(const side of[0,1])patch('pad','Tailored side binding',mat.edge,3,20,(u,v)=>sample(side?1-u*hem:u*hem,v,.044),.006);
  for(const end of[0,1])patch('pad','Tailored end binding',mat.edge,24,2,(u,v)=>sample(u,end?1-v*.046:v*.046,.044),.006);
  const outline=[];for(let i=0;i<=24;i++)outline.push(sample(i/24,0,.047));for(let i=1;i<=20;i++)outline.push(sample(1,i/20,.047));for(let i=23;i>=0;i--)outline.push(sample(i/24,1,.047));for(let i=19;i>=1;i--)outline.push(sample(0,i/20,.047));rim('pad',d,mat,outline,.007);
  for(const side of[0,1]){const p=sample(d.own?side?1-.055:.055:side,d.named?.88:.21,.052);ornament('pad',d,mat,p,V(side?1:-1,.15,0),d.own?.040:.049+(d.variant%3)*.003);}
  // The horse's name in thread on the broad lower band, behind the rider's leg and below the saddle, read from the side one stands on.
  // What it says each horse brings itself (hang).
  if(d.named){const long=Math.min(.44,.27/Math.max(.3,sample(0,1).distanceTo(sample(0,0))));for(const side of[0,1])patch('pad','Sewn name',mat.sewn,20,3,(u,v)=>sample(side?1-.019-v*.070:.019+v*.070,side?.055+long-u*long:.055+u*long,.0525));}
  if(profile==='swallowtail')for(const side of[0,1]){const p=sample(side,0,.045);tube('pad','Short woven corner tassel',[p,p.clone().add(V(0,-.033,0))],.006,mat.edge);}
 }
 function nativeSaddleSupports(d,mat){
  const scale=clamp(seat.y/1.74,.7,1.25),hornZ=seat.z+.20*fitLength;
  placeGeo('saddle','Fitted Western horn',new THREE.CylinderGeometry(.020*scale,.028*scale,.086*scale,12),mat.leather,V(0,seat.y+.086*scale,hornZ),V(0,0,1));const cap=new THREE.SphereGeometry(.034*scale,12,8);cap.scale(1,.42,1);placeGeo('saddle','Fitted horn cap',cap,mat.leather,V(0,seat.y+.132*scale,hornZ),V(0,0,1));
  patch('saddle','Fitted padded girth',mat.leather,3,40,(u,v)=>back(seat.z+.075*fitLength+(u-.5)*.055*scale,.90+v*(Math.PI*2-1.8),.022),.008);
  for(const contact of nativeTreads){if(!contact.point||!contact.weights)continue;const end=contact.point.clone(),side=Math.sign(end.x)||1,top=saddleBack(seat.z+.10*fitLength,side*1.34,.099),ironCenter=end.clone().add(V(0,.044*scale,0)),join=ironCenter.clone().add(V(0,.078*scale,0)),topWeights=weights[nearest(top)],axis=join.clone().sub(top),lengthSq=axis.lengthSq(),turn=rig.profile?.tackFit?.leatherIn,strap=turn?new THREE.CatmullRomCurve3([top,join.clone().lerp(top,.60).setX(join.x-side*turn*1.15*scale),join.clone().add(V(-side*turn*scale,.13*scale,-.004*scale)),join],false,'centripetal'):null;   // leatherIn: up from the iron the strap goes in between leg and horse
   withWeights(p=>mixWeights(topWeights,contact.weights,clamp(p.clone().sub(top).dot(axis)/lengthSq,0,1)),()=>patch('saddle','Fitted stirrup leather',mat.leather,2,12,(u,v)=>(strap?strap.getPoint(v):top.clone().lerp(join,v)).add(V(0,0,(u-.5)*.031*scale)),.008));
   withWeights(()=>contact.weights,()=>{// An arched iron on a flat tread. It faces forward, so a riding boot goes through it and not into it.
    const arch=[[-.044,-.048],[-.056,-.040],[-.058,-.010],[-.053,.030],[-.031,.063],[0,.074],[.031,.063],[.053,.030],[.058,-.010],[.056,-.040],[.044,-.048]].map(([x,y])=>V((x*1.12+side*.006)*scale,y*scale,0)),iron=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch,false,'centripetal'),22,.0050*scale,7,false);placeGeo('saddle','Contact-fitted stirrup iron',iron,mat.metal,ironCenter,V(0,0,1));placeGeo('saddle','Contact-fitted stirrup tread',new THREE.BoxGeometry(.112*scale,.012*scale,.034*scale),mat.metal,end.clone().add(V(0,-.006*scale,0)),V(0,0,1));});
  }
 }
 function nativeBridleSupports(d,mat){
  if(behindEars){
   tube('bridle','Fitted headstall behind the ears',headstallLine({THREE,points,triangles:tri,isEar:i=>weights[i].indices.some((n,k)=>earJoints.has(n)&&weights[i].values[k]>.30),ears:earPoints.map(p=>p.clone()),cheek:side=>head(.80,side*1.60,.025)}),.0075,mat.leather);
  }else{
   // One curve behind the ears that bends down into both cheek straps. The ears must not push it off the head: it stays
   // within a tenth of an oval through the poll and both cheeks. A head with horns wears it behind them (tackFit.crown).
   const end=1.5,crownAt=(a,q=Math.pow(Math.abs(a)/end,5),f0=rig.profile?.tackFit?.crown||.995)=>head(f0*(1-q)+.825*q,a,.019),low=[crownAt(-end),crownAt(end)],mid=low[0].clone().lerp(low[1],.5),wide=Math.max(.02,low[0].distanceTo(low[1])/2),tall=Math.max(.02,crownAt(0).sub(mid).dot(headFront));
   tube('bridle','Fitted crownpiece',Array.from({length:41},(_,i)=>{const p=crownAt((i/40*2-1)*end),d=p.clone().sub(mid),x=d.dot(headSide),y=d.dot(headFront),r=Math.hypot(x,y)||1,most=1.09/Math.sqrt((x/r/wide)**2+(y/r/tall)**2);return r>most?p.addScaledVector(headSide,x*(most/r-1)).addScaledVector(headFront,y*(most/r-1)):p;}),.008,mat.leather);
  }
  for(let i=0;i<nativeBits.length;i++){const bit=nativeBits[i],contact= nativeBitWeights[i];if(!bit||!contact)continue;const side=Math.sign(bit.clone().sub(headMuzzle).dot(headSide)),bottom=head(.35,side*1.54,.027),cheek=behindEars?Array.from({length:20},(_,j)=>head(.80-j/19*.45,side*1.60,.025)):Array.from({length:24},(_,j)=>{const t=j/23,on=Math.sin(Math.min(1,t*1.02)*Math.PI);return head(.825-t*.475,side*(1.5+.04*t-.05*on),.019-.007*on);});tube('bridle','Fitted headstall strap',cheek,.007,mat.leather);
   const axis=bit.clone().sub(bottom),lengthSq=axis.lengthSq(),topWeights=weights[nearest(bottom)];withWeights(p=>mixWeights(topWeights,contact,clamp(p.clone().sub(bottom).dot(axis)/lengthSq,0,1)),()=>tube('bridle','Fitted bit connector',[bottom,bottom.clone().lerp(bit,.5),bit],.007,mat.leather));
   withWeights(()=>contact,()=>placeGeo('bridle','Contact-fitted bit ring',new THREE.TorusGeometry(.024,.004,7,22),mat.metal,bit,headSide.clone().multiplyScalar(side)));
  }
 }
 function saddle(d,mat){
  const profile=d.profile,length=({trail:.32,roper:.34,endurance:.28,show:.365,barrel:.27}[profile]||.3)*fitLength,spread=profile==='show'?1.10:1.01;
  const sample=(u,v,lift=.081)=>{const s=Math.abs(u*2-1),a=(u*2-1)*spread;let end=length*(1-.14*s*s);if(profile==='show')end+=.017*Math.sin(u*Math.PI*6);if(profile==='barrel')end*=Math.sqrt(Math.max(.16,1-.55*s*s));return saddleBack(seat.z+(v*2-1)*end,a,lift);};
  patch('saddle',profile+' thick tooled leather skirts',mat.leather,20,16,(u,v)=>sample(u,v),.018);
  const outline=[];for(let i=0;i<=20;i++)outline.push(sample(i/20,0,.088));for(let i=1;i<=16;i++)outline.push(sample(1,i/16,.088));for(let i=19;i>=0;i--)outline.push(sample(i/20,1,.088));for(let i=15;i>=1;i--)outline.push(sample(0,i/16,.088));rim('saddle',d,mat,outline,.008);
  for(const side of[0,1]){
   patch('saddle','Inset shaped skirt panel',mat.rainbowLeather||mat.edge,5,10,(u,v)=>sample(side?1-.19*u:.19*u,.12+v*.73,.087),.005);
   const p=sample(side,.27,.100);ornament('saddle',d,mat,p,V(side?1:-1,.35,0),.050);
  }
  // The seat centre stays at the native rider contact height. Raised padded
  // sides, a sculpted rear wall and pommel frame add volume around that seat.
  const seatWidth=(profile==='roper'?.188:profile==='barrel'?.159:.176)*fitWidth,seatLength=(profile==='show'?.237:.218)*fitLength;
  patch('saddle','Inset cushioned Western seat',mat.leather,20,12,(u,v)=>{// Rounded toward the pommel and a little toward the cantle; its edges roll over and run down into the skirts, or they would stick out over the rider's thigh.
   const w=v*2-1,s=u*2-1,side=Math.sign(s)||1,e=Math.min(1,Math.abs(s)/.72),over=clamp((Math.abs(s)-.72)/.28,0,1),front=clamp((w-.20)/.80,0,1),rear=clamp((-w-.55)/.45,0,1),wide=seatWidth*.90*(1-.40*front*front-.16*rear*rear);
   const p=V(side*e*wide,seat.y+.012+.020*Math.pow(e,3)*(1-front)+.027*Math.pow(Math.abs(w),4),seat.z+w*seatLength*(1-.05*front*e*e));
   if(over>0){const foot=saddleBack(p.z,side*(.62-.16*front),.070);if(foot.y<p.y-.01){const q=over*over*(3-2*over)*.55+over*.45,x=p.x;p.lerp(foot,q);p.x=Math.max(Math.abs(p.x),Math.abs(x))*side+side*.012*Math.sin(Math.PI*over);}}
   return p;},.026);
  const cantleHeight={trail:.120,roper:.135,endurance:.105,show:.156,barrel:.132}[profile],cantleZ=seat.z-seatLength+.008;
  const cantle=(u,v)=>{const x=(u*2-1)*seatWidth*1.12,a=u*Math.PI,top=seat.y+.045+cantleHeight*Math.pow(Math.sin(a),.60),y=seat.y+.012+(top-seat.y-.012)*v,z=cantleZ-.035*Math.sin(a)-.017*v;return V(x,y,z);};
  patch('saddle','Sculpted '+profile+' padded cantle',mat.leather,20,6,cantle,.031);
  if(mat.rainbowLeather)patch('saddle','Rainbow cantle inlay',mat.rainbowLeather,24,3,(u,v)=>cantle(.08+u*.84,.49+v*.29).add(V(0,0,-.035)),.004);
  const crest=Array.from({length:25},(_,i)=>cantle(i/24,1));tube('saddle','Rolled cantle cushion',crest,.016,mat.edge);tube('saddle','Cantle inset metal stitching',crest.map(p=>p.clone().add(V(0,-.022,-.018))),.0035,mat.metal);
  ornament('saddle',d,mat,cantle(.5,.60).add(V(0,0,-.037)),V(0,0,-1),.047);
  const pommel=Array.from({length:23},(_,i)=>{const t=i/22,a=t*Math.PI;return V(Math.cos(a)*seatWidth,seat.y+.044+Math.sin(a)*(profile==='roper'?.084:.065),seat.z+seatLength-.008);});
  // Its two arms do not end in the air: they bend back and down into the skirts.
  for(const side of[1,-1]){const top=side>0?pommel[0]:pommel.at(-1),foot=saddleBack(seat.z+seatLength-.075,side*.62,.074);if(foot.y<top.y){const mid=top.clone().lerp(foot,.45);mid.x+=side*.010;if(side>0)pommel.unshift(foot,mid);else pommel.push(mid,foot);}}
  tube('saddle','Padded swept pommel',pommel,.023,mat.leather);tube('saddle','Pommel rolled trim',pommel.map(p=>p.clone().add(V(0,.011,.014))),.005,mat.rainbowLeather||mat.edge);
  ornament('saddle',d,mat,V(0,seat.y+.074,seat.z+seatLength+.019),V(0,0,1),.029);
  // Broad layered fenders read from the side; the original native stirrups and
  // rider contact remain untouched. The stand-alone artist view gets stirrups.
  for(const side of[-1,1]){
   const fender=(u,v,lift=.091)=>saddleBack(seat.z+.10*fitLength+(u-.5)*(.17-.055*v)*fitLength,side*(.70+v*.68),lift+.010-(rig.profile?.tackFit?.fender||0));   // a broad barrel lays it closer, inside of the boot
   patch('saddle','Layered tapered Western fender',mat.leather,7,12,(u,v)=>fender(u,v),.014);
   patch('saddle','Tooled inset fender plaque',mat.rainbowLeather||mat.edge,6,8,(u,v)=>fender(.5+(u-.5)*(.45+.25*Math.sin(v*Math.PI)),.17+v*.43,.101),.004);
   ornament('saddle',d,mat,fender(.5,.39,.112),V(side,.05,0),.049);
   tube('saddle','Fender rolled edge',Array.from({length:18},(_,i)=>fender(side>0?1:0,i/17,.102)),.0045,mat.edge);
   buckle('saddle',mat,fender(.5,.76,.107),V(side,.10,0),.041,.056);
  }
  if(profile==='trail'||profile==='endurance')for(const side of[-1,1]){const p=sample(side>0?1:0,.13,.113),geo=new THREE.SphereGeometry(1,12,8);geo.scale(.030,.057,.077);placeGeo('saddle','Rounded leather trail pouch',geo,mat.leather,p.clone().add(V(side*.012,-.026,0)),V(0,0,1));buckle('saddle',mat,p.clone().add(V(side*.040,-.018,0)),V(side,0,0),.024,.031);}
  if(nativeHorse)nativeSaddleSupports(d,mat);
  if(!nativeHorse&&!rig.henryRoot&&!tack.saddle){
   placeGeo('saddle','Western horn',new THREE.CylinderGeometry(.021,.033,.105,12),mat.leather,V(0,seat.y+.112,seat.z+.20),V(0,0,1));const cap=new THREE.SphereGeometry(.038,12,8);cap.scale(1,.45,1);placeGeo('saddle','Rounded horn cap',cap,mat.leather,V(0,seat.y+.165,seat.z+.20),V(0,0,1));
   for(const side of[-1,1]){const top=back(seat.z+.13,side*.68,.10),end=V(side*.27,seat.y-.43,seat.z+.17);tube('saddle','Stirrup leather',[top,top.clone().lerp(end,.5).add(V(side*.02,0,0)),end],.012,mat.leather);const iron=new THREE.TorusGeometry(.050,.006,7,22);iron.scale(.80,1,1);placeGeo('saddle','Western stirrup',iron,mat.metal,end,V(side,0,0));placeGeo('saddle','Stirrup tread',new THREE.BoxGeometry(.018,.014,.078),mat.metal,end.clone().add(V(0,-.048,0)),V(0,0,1));}
  }
 }
 function bridle(d,mat){
  const profile=d.profile,n=35,brow=[],browLift=rig.profile?.tackFit?.browLift||.026;for(let i=0;i<n;i++){const t=i/(n-1),a=(t*2-1)*1.52,q=clamp((Math.abs(a)-.42)/.93,0,1),low=rig.profile?.tackFit?.browDrop||0,drop=low?low*(1-q*q*(3-2*q)):profile==='crescent'?.12*Math.sin(t*Math.PI):profile==='crown'?-.040*Math.sin(t*Math.PI):0;   // below the horns of a head that has them
   brow.push(head(.84-drop,a,browLift));}
  const normalAt=i=>brow[i].clone().sub(headMuzzle.clone().lerp(headPoll,.84)).normalize();
  patch('bridle',profile+' padded browband',mat.rainbowLeather||mat.leather,n-1,3,(u,v)=>{const i=Math.round(u*(n-1)),width=profile==='crown'?.047:.035;return brow[i].clone().addScaledVector(headAxis,(v-.5)*width);},.006);
  for(const sign of[-1,1])tube('bridle','Browband rolled edge',brow.map(p=>p.clone().addScaledVector(headAxis,sign*.018)),.0038,sign>0?mat.metal:mat.edge);
  if(profile==='plaited')for(const phase of[0,Math.PI])tube('bridle','Plaited brow strand',brow.map((p,i)=>p.clone().addScaledVector(headAxis,Math.sin(i*.8+phase)*.011).addScaledVector(headFront,.006)),.0038,phase?mat.edge:mat.leather);
  const at=profile==='browband'?[7,12,17,22,27]:profile==='crown'?[9,17,25]:[17];for(const i of at)ornament('bridle',d,mat,brow[i].clone().addScaledVector(normalAt(i),.010),normalAt(i),i===17?.028:.018);
  for(const side of[-1,1]){
   // Padded in the middle and as narrow as the strap at both ends, so that one runs into the other without a step.
   const wide=v=>.050+.140*Math.pow(Math.max(0,Math.sin(v*Math.PI)),.75),heart=v=>1.47+.045*Math.pow(Math.abs(v*2-1),3);
   patch('bridle','Shaped padded cheekpiece',mat.leather,5,18,(u,v)=>head(.352+v*.50,side*(heart(v)+(u-.5)*wide(v)),.021+.008*Math.sin(v*Math.PI)),.008);
   if(mat.rainbowCloth)patch('bridle','Rainbow cheekpiece inset',mat.rainbowCloth,3,14,(u,v)=>head(.43+v*.30,side*(1.47+(u-.5)*.105),.039),.004);
   tube('bridle','Cheekpiece contrast seam',Array.from({length:22},(_,i)=>{const v=.06+i/21*.88;return head(.352+v*.50,side*(heart(v)+.36*wide(v)),.024+.011*Math.sin(v*Math.PI));}),.0033,mat.edge);
   const p=head(.65,side*1.49,.040);ornament('bridle',d,mat,p,V(side,0,0),.026);buckle('bridle',mat,head(.80,side*1.49,browLift+.016),V(side,0,0),.024,.033);
  }
  if(nativeHorse)nativeBridleSupports(d,mat);
  if(!nativeHorse&&!rig.henryRoot&&!tack.bridle){
   tube('bridle','Western crownpiece',Array.from({length:35},(_,i)=>head(.995,(i/34*2-1)*1.66,.019)),.009,mat.leather);
   for(const side of[-1,1]){const cheek=Array.from({length:31},(_,i)=>head(.99-i/30*.85,side*1.62,.024));tube('bridle','Fitted cheek strap',cheek,.007,mat.leather);placeGeo('bridle','Bit ring',new THREE.TorusGeometry(.019,.0035,6,20),mat.metal,cheek.at(-1),V(side,0,0));}
  }
 }
 function shoes(d,mat){const profile=d.profile,bottom=profile==='guards'?-.18:.065,height={wraps:.72,boots:.86,guards:.46,ribbon:.80,plated:.89}[profile]||.78;
  for(let k=0;k<4;k++){
   const n=24,m=10,sample=(u,v,lift=.014)=>{const angle=u*Math.PI*2,cut=(profile==='boots'||profile==='plated')?-.095*Math.cos(angle)*(v*v):profile==='guards'?.055*Math.cos(angle)*v:0,t=bottom+height*v+cut;let l=lift;if(profile==='boots')l+=.009*Math.sin(v*Math.PI);if(profile==='guards')l+=.014*(1-v);if(profile==='plated')l+=.004*Math.sin(u*Math.PI*6)**2;return leg(k,t,angle,l);};
   patch('shoes',profile+' shaped padded leg '+(k+1),mat.rainbowCloth||(profile==='boots'||profile==='plated'?mat.leather:mat.cloth),n,m,(u,v)=>sample(u,v),.007,true);
   for(const v of[.015,.985])tube('shoes','Soft rolled leg opening',Array.from({length:25},(_,i)=>sample(i/24,v,.019)),.0038,mat.edge,true);
   if(profile==='wraps'||profile==='ribbon'){
    // Flat overlapping cloth bands, not rigid spiral ropes.
    patch('shoes','Overlapping woven wrap',mat.rainbowCloth?mat.leather:mat.band||(profile==='ribbon'?mat.edge:mat.cloth),54,2,(u,v)=>sample((u*3.15)%1,.075+u*.81+(v-.5)*.065,.020),.003,true);
    tube('shoes','Fine wrap seam',Array.from({length:76},(_,i)=>sample((i/75*3.15)%1,.075+i/75*.81+.032,.021)),.0016,mat.leather);
   }else{
    patch('shoes','Sculpted front protection panel',profile==='plated'?mat.metal:mat.edge,10,7,(u,v)=>sample((u-.5)*.33,.15+v*.68,.028),.007,true);
    for(const v of[.24,.72])patch('shoes','Broad fitted fastening strap',mat.edge,24,2,(u,w)=>sample(u,v+(w-.5)*.090,.026),.004,true);
   }
   const side=k%2===0?1:-1,outer=side>0?.25:.75,normal=legFrames[k].u.clone().multiplyScalar(side);
   ornament('shoes',d,mat,sample(outer,.48,.036),normal,profile==='guards'?.019:.024);
   buckle('shoes',mat,sample(outer,.78,.034),normal,.026,.032);
  }
 }
 // A long loose mane falls over the resting rein: from the first locks upwards (uv.y .40) the rein is sorted a hand's
 // breadth further from the eye, so no short end of it shows between them.
 function underLongMane(material){
  if(!longMane)return material;
  const own=material.clone(),before=material.onBeforeCompile,key=material.customProgramCacheKey?.()||'';resources.add(own);
  underMane(own,before,key);return own;
 }
 // Basic resting reins are original rounded ribbons around actual coat
 // sections. Only bit/contact weights come from the hidden native guide;
 // no source tack positions, indices, UVs, maps or display mesh are copied.
 // Side by side, and laid on the horse some hundred points at a time: in one go it would hold up the picture.
 function* basicRestingReinSteps(material){
  let restingReins=null;const vertices=[],uv=[],indices=[],paths=[],loose=[],count=48,width=.015;
  for(let sideIndex=0;sideIndex<2;sideIndex++){
   const bit=nativeBits[sideIndex],bitWeight=nativeBitWeights[sideIndex];if(!bit||!bitWeight)throw Error('Basic bridle lacks native bit contact');
   if(longMane){
    // Its own soft loop, from the bit to the crest in front of the withers.
    const side=Math.sign(bit.x-headMuzzle.x)||(sideIndex===0?-1:1),r=yield* restingReinSteps({THREE,points,triangles:tri,skin:yield* skinOf(),hair:yield* hairPoints(),bit,side,crestZ:seat.z+.56*fitLength,count:count+1,lift:.010+sideIndex*.004}),offset=vertices.length/3;paths.push(r.path.map(p=>p.toArray()));loose.push({side,bit,weight:bitWeight,land:r.path[Math.round(r.land*count)].clone(),landWeight:null,length:r.land});
    for(let i=0;i<=count;i++){const tangent=r.path[Math.min(count,i+1)].clone().sub(r.path[Math.max(0,i-1)]).normalize(),across=V().crossVectors(tangent,r.outward[i]).normalize(),t=i/count,v=t<r.under?t/r.under*.40:.40+(t-r.under)/Math.max(.001,1-r.under)*.60;if(side<0)across.negate();
     vertices.push(...r.path[i].clone().addScaledVector(across,-width/2).toArray(),...r.path[i].clone().addScaledVector(across,width/2).toArray());uv.push(0,v,1,v);if(i<count){const a=offset+i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
    yield;continue;
   }
   const side=Math.sign(bit.x)|| (sideIndex===0?-1:1),shoulder=back(seat.z+.60*fitLength,side*.62,.030),path=[bit.clone()];
   for(let j=1;j<=3;j++){
    const t=j/4,center=bit.clone().lerp(shoulder,t),sectionAt=section(center,V(0,0,1),V(1,0,0),V(0,1,0),p=>p.y>Math.min(bit.y,seat.y)-.40,points,tri,true);
    path.push(sectionAt?sectionAt.sample(side*(1.95-.45*t),.034):center.add(V(side*.13,.018,0)));
   }
   // Both reins rise over the shoulder and rest across the withers, just
   // ahead of the pommel, instead of ending loose on the saddle cloth.
   for(const [a,z]of[[.62,.600],[.46,.580],[.32,.565],[.20,.552],[.09,.543],[-.03,.538],[-.15,.543],[-.28,.556],[-.44,.575]])path.push(back(seat.z+z*fitLength,side*a,.034+.012*Math.max(0,1-Math.abs(a)/.45)+sideIndex*.007));paths.push(path.map(p=>p.toArray()));
   const curve=new THREE.CatmullRomCurve3(path,false,'centripetal'),centers=Array.from({length:count+1},(_,i)=>curve.getPoint(i/count)),offset=vertices.length/3;
   for(let i=0;i<=count;i++){
    const tangent=centers[Math.min(count,i+1)].clone().sub(centers[Math.max(0,i-1)]).normalize(),p=centers[i],near=clamp((seat.z+.80*fitLength-p.z)/(.22*fitLength),0,1),crest=near?back(Math.min(p.z,seat.z+.62*fitLength),0,0).y-.15:0,out=V(side,0,0).multiplyScalar(1-near).add(V(p.x,p.y-crest,0).normalize().multiplyScalar(near)),across=V().crossVectors(tangent,out).normalize();
    // The flat of the strap lies against the neck all the way over the crest.
    if(side<0)across.negate();
    vertices.push(...centers[i].clone().addScaledVector(across,-width/2).toArray(),...centers[i].clone().addScaledVector(across,width/2).toArray());uv.push(0,i/count,1,i/count);
    if(i<count){const a=offset+i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
   }
   yield;
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  // Between the bit and the neck a loose rein takes a share of each end's movement, not that of the jaw beside it.
  for(const l of loose)l.landWeight=easedWeight(nearest(l.land),'saddle');
  const swinging=p=>{for(const l of loose){const axis=l.land.clone().sub(l.bit),t=p.clone().sub(l.bit).dot(axis)/axis.lengthSq();if((p.x-headMuzzle.x)*l.side>0&&t<1&&p.z>l.land.z)return mixWeights(l.weight,l.landWeight,clamp(t,0,1));}return null;};
  yield;restingReins=yield* skinSteps(geo,underLongMane(material),'bridle','Basic draped leather reins',p=>{for(let i=0;i<nativeBits.length;i++)if(p.distanceTo(nativeBits[i])<.018)return nativeBitWeights[i];return swinging(p);});
  restingReins.userData.originalBasicReins={widthM:width,segments:count,paths};return restingReins;
 }
 function* cutSteps(slot,piece){
  const d=piece.design||piece,make={saddle,pad,bridle,shoes}[slot],L=fitLength;let mat=null;
  if(queue){
   if(nativeHorse&&(slot==='saddle'||slot==='pad'))yield* backSurface.ahead(seat.z-.44*L,seat.z+.42*L);
   if(slot==='bridle')yield* headSurface.ahead(.35,.995);
   queue.push(()=>{mat=materials(d,slot);},()=>{make(d,mat);});while(queue.length){const part=queue.shift()();if(part?.next)while(!part.next().done)yield;yield;}queue=null;
  }else{mat=materials(d,slot);make(d,mat);}
  yield* mergeSteps(slot);
  // A basic bridle brings its own resting reins. They are drawn apart from it: a rider takes them up.
  const reins=slot==='bridle'&&nativeHorse&&isBasicRidingTack(piece)?yield* basicRestingReinSteps(mat.leather):null,meshes=slotGroups[slot].children.filter(m=>m!==reins),geometries=[...meshes,...reins?[reins]:[]].map(m=>m.geometry),cloth=[...textures];
  return {slot,meshes,reins,geometries,materials:[...resources].filter(r=>r.isMaterial),cloths:cloth,textures:[...new Set(cloth.flatMap(c=>[c.look.map,c.look.bumpMap]))],worn:0,forget(){},
   bytes:geometries.reduce((n,g)=>n+Object.values(g.attributes).reduce((m,a)=>m+a.array.byteLength,g.index?.array.byteLength||0),0)+cloth.reduce((n,c)=>n+(c.bytes||524288),0)};
 }
 // One piece, in steps. Between two steps another piece may be cut: each has a table of its own.
 function* cut(slot,piece,patient=false){
  let table=[patient?[]:null,{[slot]:withBasicTackConstruction(piece,()=>new THREE.Group())},[],new Set(),new Set(),{vertices:0,triangles:0,meshes:0}],at;const steps=cutSteps(slot,piece);
  do{const other=[queue,slotGroups,batches,resources,textures,stats];[queue,slotGroups,batches,resources,textures,stats]=table;
   try{at=withBasicTackConstruction(piece,()=>steps.next());}finally{table=[queue,slotGroups,batches,resources,textures,stats];[queue,slotGroups,batches,resources,textures,stats]=other;}
   if(!at.done)yield;}while(!at.done);
  return at.value;
 }
 return {cut,fitProfile,legFit,bind,bindMode};
}

/* The tack of one horse. In one go with createTackCollection; or in small steps, for a horse that is dressed while
 * somebody is riding: call next() whenever there is a moment to spare, until it is done; its value is the collection.
 * The horse may move meanwhile. `patient` also cuts the pieces themselves in steps of a few milliseconds each. With
 * `ifCut` the horse puts the tack on only if every piece of it is lying ready, and nothing at all otherwise. */
/* Light thread on dark cloth and dark thread on light cloth, with the edge in the other. */
const threadOn=d=>{const n=parseInt(d.accent.slice(1),16),l=((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255;return l>.56?{thread:'#4a2f22',edge:'#f3ead6'}:{thread:'#f6ecd2',edge:'#33251d'};};
/* sewnFor: the name for a pad that carries one; nobody gives it for a rider from elsewhere, and then none is sewn. */
export function* tackCollectionSteps({THREE,rig,mount,equippedDesigns={},tack={},nativeVisibility,patient=false,ifCut=false,sewnFor=null}={}){
 if(!THREE||!rig?.skin?.isSkinnedMesh||!mount)throw new Error('Collection tack needs THREE, a skinned horse rig and its mount');
 const M=()=>new THREE.Matrix4(),group=new THREE.Group();group.name='FittedTackCollection';group.userData.collectionTack=true;mount.add(group);
 const nativeHorse=!!(rig.profile?.nativeBreed&&rig.profile.nativeKind==='horse'),authored=nativeHorse&&!rig.ownRider,nativeFoundations=[];   // authored: its own file holds a saddle; a body with a seat of its own wears cut leather only
 // Prepared rider geometry has already removed these display triangles.
 // Raw studio/herd geometry retains all 300 source components. Preserve the
 // same authored strip positions/skin rather than inventing a neck route.
 function sourceReinIndices(){
  const mesh=rig.nativeContacts?.tack,g=mesh?.geometry,index=g?.index?.array;if(!nativeHorse||!index)return [];
  const saved=mesh.userData.nativeRestingReinIndices;if(Array.isArray(saved)&&saved.length===4920)return saved;
  if(g.attributes.position.count!==13895||index.length!==17194*3)return [];
  const kept=reinPieces.get(g);if(kept?.index===index&&kept.version===g.index.version)return kept.out;
  const parent=Array.from({length:13895},(_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;};for(let i=0;i<index.length;i+=3){const r=find(index[i]);parent[find(index[i+1])]=r;parent[find(index[i+2])]=r;}
  const ids=new Map();for(let i=0;i<parent.length;i++){const root=find(i);if(!ids.has(root))ids.set(root,ids.size);}if(ids.size!==300)return [];
  const hidden=new Set(DISPLAY_REIN_COMPONENTS),out=[];for(let i=0;i<index.length;i+=3)if(hidden.has(ids.get(find(index[i]))))out.push(index[i],index[i+1],index[i+2]);const result=out.length===4920?out:[];reinPieces.set(g,{index,version:g.index.version,out:result});return result;
 }
 const nativeReinIndices=sourceReinIndices(),nativeReinVertices=new Set(nativeReinIndices);
 const source=rig.skin,options={THREE,rig,mount,tack},body=bodyOf(options,nativeHorse),nativeBatchSources=new WeakMap();
 const resources=new Set(),batches=[],overrides=[],hiddenOriginals=new Map(),slotGroups={},worn=[],stats={pieces:{},vertices:0,triangles:0,meshes:0,fit:'native-weight-transfer',sourceJoints:source.skeleton.bones.length,get fitProfile(){return body.fitProfile;},get legFit(){return body.legFit;}};
 let restingReins=null,disposed=false,key='',current={},state={bareback:false,wild:false,reinsMode:'resting'};
 function styledMaterial(mat,d){const copy=mat.clone(),metal=mat.metalness>.5;copy.color.set(metal?d.metal:d.own?dyed(d.leather,'leather'):d.leather);copy.roughness=metal?.27:.49;
   // Preserve the artist's authored wrinkles, UV detail and normal map while
   // removing baked brown pigment. Multiplying another brown tint cannot make
   // the native foundation match an ivory, lilac or teal collection.
   if(mat.map&&!metal){const before=copy.onBeforeCompile;copy.onBeforeCompile=function(shader,renderer){before?.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
    vec4 tackSource = texture2D(map, vMapUv);
    float tackLuminance = dot(tackSource.rgb, vec3(0.2126, 0.7152, 0.0722));
    float tackRelief = clamp(pow(max(tackLuminance, 0.0001), 0.32) * 1.37, 0.26, 1.16);
    diffuseColor *= vec4(vec3(tackRelief), tackSource.a);
    #endif`);};copy.customProgramCacheKey=()=> 'collection-neutral-leather-v2';copy.userData.collectionNeutralLeather=true;}
   resources.add(copy);return copy;}
 function overrideMaterial(object,d,slot){if(!object)return;object.traverse(o=>{if(!o.isMesh)return;const original=o.material,old=Array.isArray(original)?original:[original];if(slot==='saddle'&&old.includes(tack.saddle?.userData.mats?.pad))return;const next=old.map(mat=>styledMaterial(mat,d));o.material=Array.isArray(original)?next:next[0];overrides.push({object:o,original,next,colors:next.map(m=>m.color.clone()),roughness:next.map(m=>m.roughness),slot});});}
 function makeRestingReins(piece){
  if(!nativeHorse||!piece||!slotGroups.bridle||!nativeReinIndices.length)return;const mesh=rig.nativeContacts.tack,sourceGeometry=mesh.geometry,d=piece.design||piece,unique=[...nativeReinVertices],remap=new Map(unique.map((value,i)=>[value,i])),geo=new THREE.BufferGeometry();
  for(const [name,attribute]of Object.entries(sourceGeometry.attributes)){const data=new attribute.array.constructor(unique.length*attribute.itemSize);for(let i=0;i<unique.length;i++)for(let k=0;k<attribute.itemSize;k++)data[i*attribute.itemSize+k]=attribute.array[unique[i]*attribute.itemSize+k];geo.setAttribute(name,new THREE.BufferAttribute(data,attribute.itemSize,attribute.normalized));}
  geo.setIndex(nativeReinIndices.map(i=>remap.get(i)));geo.computeBoundingSphere();const original=Array.isArray(mesh.material)?mesh.material[1]:mesh.material,material=d.nativeOriginal?original.clone():styledMaterial(original,d);material.side=THREE.DoubleSide;resources.add(material);resources.add(geo);
  restingReins=new THREE.SkinnedMesh(geo,material);restingReins.name='Resting leather reins';restingReins.bind(mesh.skeleton,mesh.bindMatrix);restingReins.bindMode=mesh.bindMode;restingReins.matrixAutoUpdate=false;restingReins.castShadow=true;restingReins.receiveShadow=true;restingReins.frustumCulled=false;nativeBatchSources.set(restingReins,mesh);restingReins.userData.sourceVertexIds=unique;restingReins.userData.restingReins=true;slotGroups.bridle.add(restingReins);batches.push(restingReins);
  stats.vertices+=unique.length;stats.triangles+=nativeReinIndices.length/3;stats.meshes++;stats.pieces.bridle.vertices+=unique.length;stats.pieces.bridle.triangles+=nativeReinIndices.length/3;stats.restingReins={triangles:nativeReinIndices.length/3,vertices:unique.length,mode:state.reinsMode};
 }
 function splitTack(object,original,materialName,ix){
   const weightsOf=original.attributes.skinWeight,indicesOf=original.attributes.skinIndex,reins=nativeReinIndices,bones=object.skeleton.bones.map(b=>b.name).join('|');
   const kept=tackPieces.get(original);if(kept&&kept.ix===ix&&kept.version===original.index.version&&kept.weightsOf===weightsOf&&kept.indicesOf===indicesOf&&kept.materialName===materialName&&kept.bones===bones&&(kept.reins===reins||kept.reins.length===reins.length&&kept.reins.every((v,i)=>v===reins[i])))return kept.triangles;
   const count=original.attributes.position.count,parent=Array.from({length:count},(_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;};
   for(let i=0;i<ix.length;i+=3){const r=find(ix[i]);parent[find(ix[i+1])]=r;parent[find(ix[i+2])]=r;}
   const componentIds=new Map();for(let i=0;i<count;i++){const root=find(i);if(!componentIds.has(root))componentIds.set(root,componentIds.size);}
   const scores=new Map(),weights=original.attributes.skinWeight,indices=original.attributes.skinIndex;
   for(let i=0;i<count;i++){const root=find(i),score=scores.get(root)||[0,0];for(let k=0;k<4;k++){const weight=weights.getComponent(i,k),name=object.skeleton.bones[indices.getComponent(i,k)].name;score[/head|jaw|lip|nose|reins/i.test(name)?1:0]+=weight;}scores.set(root,score);}
   // These twelve connected UV islands are the source pad's two faces and
   // bound perimeter. The smaller skirt, fenders and girth belong to saddle.
   // All native roster variants retain this exact 5092-vertex topology.
   const padParts=new Set([12,13,14,15,16,38,46,47,57,58,59,60]);
   const triangles=[[],[],[],[],[]];for(let i=0;i<ix.length;i+=3){const root=find(ix[i]),score=scores.get(root);let slot=score[1]>score[0]?1:0;if(materialName==='M_Saddle1')slot=count===5092&&componentIds.size===65&&padParts.has(componentIds.get(root))?3:2;if(materialName==='M_Saddle2'&&nativeReinVertices.has(ix[i])&&nativeReinVertices.has(ix[i+1])&&nativeReinVertices.has(ix[i+2]))slot=4;triangles[slot].push(ix[i],ix[i+1],ix[i+2]);}
   tackPieces.set(original,{ix,version:original.index.version,weightsOf,indicesOf,materialName,bones,reins,triangles});return triangles;
 }
 // A native source has saddle, bridle and straps in combined meshes. Partition
 // only its current display index (after the rider's rein clone); preserve all
 // source vertices/weights and restore that exact geometry when this kit clears.
 function nativeFoundation(designs){
  if(!nativeHorse)return;const found=[];rig.scene.traverse(o=>{if(o.isSkinnedMesh&&/^M_Saddle[12]$/.test(o.material?.name||''))found.push(o);});
  stats.nativeFoundation={meshes:found.length,saddleTriangles:0,bridleTriangles:0};
  for(const object of found){const original=object.geometry,material=object.material,g=original.clone(),ix=original.index?.array;if(!ix){g.dispose();continue;}
   const triangles=splitTack(object,original,material.name,ix);
   const roles=['saddle','bridle','saddle','pad','sourceReins'],next=roles.map(()=>{const m=material.clone();resources.add(m);return m;});
   g.setIndex(triangles.flat());g.clearGroups();let offset=0;for(let i=0;i<roles.length;i++){if(triangles[i].length)g.addGroup(offset,triangles[i].length,i);offset+=triangles[i].length;}object.geometry=g;object.material=next;resources.add(g);
   const selected=roles.map(slot=>(designs[slot]?.design||designs[slot])?.nativeOriginal===true);
   nativeFoundations.push({object,geometry:original,material,visible:object.visible,next,counts:triangles.map(a=>a.length),selected,roles});stats.nativeFoundation.saddleTriangles+=(triangles[0].length+triangles[2].length)/3;stats.nativeFoundation.bridleTriangles+=triangles[1].length/3;stats.nativeFoundation.padTriangles=(stats.nativeFoundation.padTriangles||0)+triangles[3].length/3;stats.nativeFoundation.hiddenSourceReinTriangles=(stats.nativeFoundation.hiddenSourceReinTriangles||0)+triangles[4].length/3;
   for(let i=0;i<4;i++)if(selected[i]&&stats.pieces[roles[i]])stats.pieces[roles[i]].sourceTriangles=(stats.pieces[roles[i]].sourceTriangles||0)+triangles[i].length/3;

  }
 }
 function clear(){restingReins=null;delete stats.restingReins;for(const e of nativeFoundations){e.object.geometry=e.geometry;e.object.material=e.material;e.object.visible=e.visible;}nativeFoundations.length=0;for(const o of overrides){o.object.material=o.original;}overrides.length=0;for(const [obj,visible]of hiddenOriginals)obj.visible=visible;hiddenOriginals.clear();for(const mesh of batches)mesh.removeFromParent();batches.length=0;for(const r of resources)r.dispose?.();resources.clear();for(const cut of worn)dropPiece(cut);worn.length=0;group.clear();for(const slot of SLOTS)delete slotGroups[slot];stats.vertices=stats.triangles=stats.meshes=0;stats.pieces={};}
 const nameFor=designs=>designs.pad?.design?.named?String(sewnFor?.()||''):'',designsKey=designs=>JSON.stringify([SLOTS.map(slot=>designs[slot]?[slot,designs[slot].catalogId||designs[slot].id,designs[slot].design||designs[slot]]:null),nameFor(designs)]);let names='';
 // The horse keeps what it wears until all of the new tack is ready; then everything changes at once.
 function* applySteps(designs={},patient=true){
  const nextKey=designsKey(designs);if(disposed||nextKey===key)return api;const cuts={};
  try{for(const slot of SLOTS)if(isCut(designs[slot],authored)){cuts[slot]=wearPiece(yield* pieceFor(body,slot,designs[slot],options,patient));if(patient)yield;}
   if(disposed)return api;
   clear();key=nextKey;current=designs;names=nameFor(designs);
   for(const slot of SLOTS){const piece=designs[slot];if(!piece)continue;const d=piece.design||piece;if(!d.profile)continue;withBasicTackConstruction(piece,()=>hang(slot,piece,d,cuts[slot]));delete cuts[slot];
    if(!nativeHorse&&slot==='saddle')overrideMaterial(rig.henryRoot?.getObjectByName('Object_115')||tack.saddle,d,slot);
    if(!nativeHorse&&slot==='bridle')overrideMaterial(rig.henryRoot?.getObjectByName('Object_12')||tack.bridle,d,slot);
   }
  }finally{for(const cut of Object.values(cuts))dropPiece(cut);}
  if(designs.pad&&tack.saddle?.userData.mats?.pad){const material=tack.saddle.userData.mats.pad;tack.saddle.traverse(o=>{if(o.isMesh&&(o.material===material||Array.isArray(o.material)&&o.material.includes(material))){hiddenOriginals.set(o,o.visible);}});}
  if(!restingReins)makeRestingReins(designs.bridle);nativeFoundation(designs);update(0,state);return api;
 }
 const apply=(designs={})=>toTheEnd(applySteps(designs,false));
 const ready=(designs={})=>SLOTS.every(slot=>!isCut(designs[slot],authored)||body.cuts.has(pieceKey(slot,designs[slot])));
 function hang(slot,piece,d,cut){
  const node=new THREE.Group(),id=piece.catalogId||piece.id;node.name='Collection '+slot;node.userData.catalogId=id;slotGroups[slot]=node;group.add(node);
  if(!cut){stats.pieces[slot]={id,profile:d.profile,nativeOriginal:true,vertices:0,triangles:0};return;}
  worn.push(cut);const copies=new Map(),before={v:stats.vertices,t:stats.triangles};
  // Shapes and cloth are shared with every horse that wears the same; the materials are this horse's own.
  const own=m=>{if(!copies.has(m)){const c=m.clone();if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))c.onBeforeCompile=m.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;copies.set(m,c);resources.add(c);}return copies.get(m);};
  const wear=m=>{const mesh=new THREE.SkinnedMesh(m.geometry,own(m.material));mesh.name=m.name;if(m.userData.parts){mesh.userData.parts=[...m.userData.parts];mesh.userData.partRanges=m.userData.partRanges.map(r=>({...r}));}mesh.bind(source.skeleton,source.bindMatrix);mesh.bindMode=source.bindMode;mesh.matrixAutoUpdate=false;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;node.add(mesh);batches.push(mesh);stats.vertices+=m.geometry.attributes.position.count;stats.triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;stats.meshes++;return mesh;};
  for(const m of cut.meshes){const mesh=wear(m);if(m.material.name!=='sewn name')continue;
   const sewn=names?sewnName(THREE,names,threadOn(d)):null;mesh.castShadow=false;mesh.visible=!!sewn;if(sewn){Object.assign(mesh.material,{map:sewn.map,bumpMap:sewn.bumpMap,bumpScale:1.6});resources.add(sewn.map);resources.add(sewn.bumpMap);}}
  if(cut.reins){restingReins=wear(cut.reins);const g=cut.reins.geometry,basic=cut.reins.userData.originalBasicReins;restingReins.userData.originalBasicReins=basic;stats.restingReins={triangles:g.index.count/3,vertices:g.attributes.position.count,mode:state.reinsMode,originalBasic:true};}
  stats.pieces[slot]={id,profile:d.profile,ornament:d.ornament,fingerprint:tackDesignFingerprint({slot,design:d}),vertices:stats.vertices-before.v,triangles:stats.triangles-before.t};
 }
 const relative=M();
 function update(_dt=0,{bareback=tack.saddle?.visible===false,wild=false,reinsMode='resting'}={}){if(disposed)return;state={bareback,wild,reinsMode};group.visible=!wild;for(const [slot,node]of Object.entries(slotGroups))node.visible=!(bareback&&(slot==='saddle'||slot==='pad'));
  rig.scene.updateWorldMatrix(true,false);rig.scene.updateMatrixWorld(true);group.updateWorldMatrix(true,false);relative.copy(group.matrixWorld).invert().multiply(source.matrixWorld);
  for(const mesh of batches){if(nativeBatchSources.has(mesh))mesh.matrix.copy(group.matrixWorld).invert().multiply(nativeBatchSources.get(mesh).matrixWorld);else mesh.matrix.copy(relative);mesh.matrixWorldNeedsUpdate=true;mesh.updateMatrixWorld(true);}
  if(restingReins){restingReins.visible=!wild&&reinsMode==='resting';stats.restingReins.mode=reinsMode;}
  for(const entry of overrides)for(let i=0;i<entry.next.length;i++){entry.next[i].color.copy(entry.colors[i]);entry.next[i].roughness=entry.roughness[i];}
  for(const [obj]of hiddenOriginals)obj.visible=false;
  nativeVisibility?.({saddle:!!current.saddle&&!bareback&&!wild,bridle:!!current.bridle&&!wild});
  for(const e of nativeFoundations){for(let i=0;i<e.next.length;i++)e.next[i].visible=!wild&&(e.roles[i]==='bridle'||!bareback)&&e.selected[i];e.object.visible=!wild&&e.next.some((m,i)=>m.visible&&e.counts[i]>0);}


 }
 function dispose(){if(disposed)return;clear();group.removeFromParent();disposed=true;}
 const api={group,root:group,stats,apply,applySteps,ready,update,dispose,get equipped(){return current;},get disposed(){return disposed;}};
 let whole=false;try{yield* applySteps(!ifCut||ready(equippedDesigns)?equippedDesigns:{},patient);whole=true;}finally{if(!whole)dispose();}return api;
}
