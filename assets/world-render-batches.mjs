// Draw the standing world in a few large submissions.
//
// The ranch is built from thousands of small meshes: planks, posts, fruit, tiles.
// Each one was a draw call in the view, another in the shadow map and a third in
// the water mirror, although almost none of them ever moves. This module looks at
// the finished scene, a slice per frame, and keeps three render-only views of it:
//
//  1. Plain meshes that stand still are baked into one mesh per texture set and
//     drawn with multi-draw ranges, so culling still works per 40 m cell.
//  2. Still shadow casters go into a cached depth map (see world-shadows.js);
//     only things that move are drawn into the shadow map every frame.
//  3. Objects smaller than a pixel in the view are left out of it.
//     Haze counts: a door that keeps a fifth of its contrast half a mile away has
//     to be larger to be seen than one next to the camera.
//  4. People and animals are culled as a whole, by a sphere that follows them, and
//     sleep while nothing of them is large enough to be drawn.
//  5. Fields of instances and large meshes draw only their visible part
//     (world-render-views.mjs). What is heavy and far away takes a simpler shape
//     (far-shapes.mjs).
//  6. Cells of the same plant are drawn together (world-instance-pools.mjs).
//  7. Subtrees at rest are marked, so the renderer rechecks their matrices less often.
//
// Every source mesh stays in the scene graph, untouched, as the owner of picking,
// collision, visibility and gameplay. As soon as one moves, hides or changes
// material it leaves its batch and is drawn by itself again. The bits it writes to
// Object3D.cullState are read by the vendored renderer:
//   1 skip in views      2 skip whole subtree in views
//   4 casts no shadow    8 nothing below casts
//  16 still caster      32 nothing below casts and moves
//  64 skip in mirror   128 skip whole subtree in mirror
// 256 nothing below is a still caster
import {createWorldRenderViews} from './world-render-views.mjs?v=light-1';
import {createWorldInstancePools} from './world-instance-pools.mjs?v=light-1';
import {setRenderDetail,clearRenderDetail} from './render-detail.mjs?v=render-detail-1';
import {numbersOf} from './folded-shapes.mjs?v=phone-peak-1';
import {createFarShapes,reachOf} from './far-shapes.mjs?v=1';
const SELF=1,TREE=2,NOCAST=4,NOCAST_TREE=8,STILL=16,STILL_TREE=32,MIRROR=64,MIRROR_TREE=128,MOVING_TREE=256,REST=512;
const OWN=SELF|NOCAST|STILL|MIRROR,TREES=TREE|NOCAST_TREE|STILL_TREE|MIRROR_TREE|MOVING_TREE;
const MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','bumpMap','alphaMap','lightMap','displacementMap'];

export function createWorldRenderBatches({THREE:T,scene,camera,renderer,quality=()=>'high',changingMaterials=()=>[],excluded=()=>false,far=true}){
 const CELL=40,STILL_CYCLES=3,REST_CYCLES=3,MAX_TRIANGLES=14000,COLOR_SCALE=4;
 const hooks=['onBeforeRender','onAfterRender','onBeforeShadow','onAfterShadow','raycast','updateMatrixWorld','updateWorldMatrix','updateMatrix'];
 const group=new T.Group();group.name='World render batches';group.userData.collisionIgnore=true;group.userData.worldRenderBatches=true;
 scene.add(group);
 const aims=new WeakSet(),actors=new Map(),live=new WeakSet(),classes=new Map(),signatures=new Map(),near=[];
 scene.traverse(o=>{if(o.isLight&&o.target)aims.add(o.target);});
 const state={enabled:true,haze:true,members:0,classes:0,cycle:0,ejected:0,rebuilt:0,still:0,small:0,building:0,shadow:{map:null,refresh:true,renders:0,dirty:true,last:0,area:null}};
 // Something the cached shadow map holds has changed. The map covers a hundred metres
 // around the rider: a hen that gets up beyond that changes nothing in it.
 const spot=new T.Vector3(),place=new T.Matrix4();
 function soil(centre,radius){
  const a=state.shadow.area;
  if(a&&centre&&radius<200){spot.copy(centre).sub(a.centre);if(Math.abs(spot.dot(a.right))>a.radius+radius+2||Math.abs(spot.dot(a.vertical))>a.radius+radius+2)return;}
  state.shadow.dirty=true;
 }
 function soilAt(o,elements){
  if(o.isInstancedMesh||!o.geometry.boundingSphere){state.shadow.dirty=true;return;}
  sphere.copy(o.geometry.boundingSphere).applyMatrix4(place.fromArray(elements));soil(sphere.center,sphere.radius);
 }
 const plainCompile=T.Material.prototype.onBeforeCompile,plainKey=T.Material.prototype.customProgramCacheKey;
 const eye=new T.Vector3(),lastEye=new T.Vector3(1e9,0,0),sphere=new T.Sphere(),m3=new T.Matrix3();
 let focal=800,nodes=0,cursor=0,job=null,queue=[],changing=0;
 const TIERS={high:{pixel:.9,shadow:1.6,mirror:2.4,far:1},medium:{pixel:1.4,shadow:2.4,mirror:3,far:.75},low:{pixel:2.6,shadow:4,mirror:4,far:.5}};
 let tier=TIERS.high,viewBudget=0,fog=0;
 // What the haze leaves of an object's size on screen. A dot half as clear is as
 // hard to find as one of .7 the width; never less than a third, because against the
 // sky even a fully hazed object keeps an outline. Lit windows shine through.
 const shines=m=>!!m.emissive&&m.emissiveIntensity*Math.max(m.emissive.r,m.emissive.g,m.emissive.b)>.3;
 const clear=(distance,m)=>fog===0||Array.isArray(m)||m.fog===false||shines(m)?1:Math.max(1/3,Math.exp(-.5*(fog*distance)**2));
 const NOWHERE=new T.Sphere(new T.Vector3(),-1e9);
 // How far away one row of a field is still drawn. size reaches from the row's own
 // origin, radius is the plant itself.
 function farthest(size,radius,m){
  const pixel=tier.pixel*.5;if(fog===0)return size*focal/pixel;
  const plain=radius*focal/pixel;if(clear(plain,m)===1)return plain;
  let a=plain/3,b=plain;for(let i=0;i<12;i++){const d=(a+b)/2;if(d>plain*clear(d,m))b=d;else a=d;}
  return b;
 }
 // How many pixels a metre has at one metre, for the simpler shapes: lower settings take them sooner.
 let pictures=0;const shapes=far?createFarShapes({THREE:T}):null,lens=()=>focal*tier.far*shapes.state.lens;
 const views=createWorldRenderViews({THREE:T,camera,renderer,farthest,haze:()=>fog,group,shapes,focal:lens,picture:()=>pictures});
 const pools=createWorldInstancePools({THREE:T,group,camera,renderer,views,farthest,shapes,focal:lens,
  hidden:o=>{o.cullState|=SELF|MIRROR;if(o.renderView)views.drop(o.renderView);},release:o=>{o.cullState&=~(SELF|MIRROR);markParents(o);}});

 /* ---------- what may be baked ---------- */
 const ownHook=o=>hooks.some(k=>Object.prototype.hasOwnProperty.call(o,k));
 function groupOrder(o){for(let p=o;p;p=p.parent)if(p.renderOrder!==0||p.layers.mask!==1&&p===o)return true;return false;}
 function baseTransform(m){
  let first=null;
  for(const k of MAPS){const t=m[k];if(!t)continue;if(t.matrixAutoUpdate)t.updateMatrix();const e=t.matrix.elements;
   if(!first)first=e;else for(let i=0;i<9;i++)if(first[i]!==e[i])return null;}
  return first||'none';
 }
 const texKey=t=>t?t.source.uuid+','+t.wrapS+','+t.wrapT+','+t.magFilter+','+t.minFilter+','+t.colorSpace+','+t.channel+','+t.anisotropy+','+t.flipY:'-';
 const ready=t=>{const i=t?.image;return !t||t.version>0&&!!i&&(i.complete===undefined||i.complete)&&(i.width>0||i.data!==undefined);};
 function signature(m){
  let s=m.version+'|'+m.visible+m.transparent+m.opacity+m.side+m.alphaTest+m.vertexColors+'|'+(m.color?m.color.r+','+m.color.g+','+m.color.b:'')+'|'+m.roughness+'|'+m.metalness+'|'+m.envMapIntensity+'|'+(m.emissive?m.emissive.r+','+m.emissive.g+','+m.emissive.b+','+m.emissiveIntensity:'')+'|'+(m.normalScale?m.normalScale.x:'');
  for(const k of MAPS){const t=m[k];if(t)s+='|'+t.id+','+t.version+','+t.repeat.x+','+t.repeat.y+','+t.offset.x+','+t.offset.y;}
  return s;
 }
 // A material with a shader text of its own may be bundled when that text leaves the corners alone (the renderer notes it
 // when it compiles). Two of them look the same when everything about them is the same, and the numbers of their own text
 // are shared; userData.sameLook says it in words where each material has its own.
 const marks=new WeakMap();let marked=0;const mark=x=>{let n=marks.get(x);if(!n)marks.set(x,n=++marked);return n;};
 const usual=new Set();for(const k of ['basic','lambert','phong','standard','physical'])for(const u in T.ShaderLib?.[k]?.uniforms||{})usual.add(u);
 const ownText=m=>m.onBeforeCompile!==plainCompile||m.customProgramCacheKey!==plainKey;
 const plainCorners=m=>renderer.properties?.get(m)?.vertexAsMade===true;
 function looks(m){
  const uniforms=renderer.properties.get(m).uniforms||{},same=m.userData.sameLook||{};let own='';
  for(const k in uniforms)if(!usual.has(k))own+=k+(same[k]!==undefined?'='+same[k]:'#'+mark(uniforms[k]))+';';
  let s=signature(m);s=s.slice(s.indexOf('|'));for(const k of MAPS){const t=m[k];if(t)s=s.replace('|'+t.id+',','|'+texKey(t)+','+t.rotation+',');}
  return [m.type,m.customProgramCacheKey(),own,s,m.flatShading,m.fog,m.toneMapped,m.dithering,m.polygonOffset?m.polygonOffsetFactor+','+m.polygonOffsetUnits:0,m.shadowSide,m.alphaToCoverage,m.bumpMap?m.bumpScale:0,m.aoMap?m.aoMapIntensity:0,m.envMap?.uuid,JSON.stringify(m.defines)].join('|');
 }
 function describe(o){
  const m=o.material,g=o.geometry;
  if(!m||Array.isArray(m)||!m.visible||m.transparent||m.wireframe||m.stencilWrite||m.clippingPlanes?.length||!m.depthTest||!m.depthWrite||m.transmission>0)return null;
  if(!(m.isMeshStandardMaterial||m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return null;
  const own=ownText(m);if(own&&!plainCorners(m))return null;
  // Vertices that are rewritten at run time (reins, ropes) and meshes that opted
  // out of culling have bounds nobody can trust.
  if(!o.frustumCulled||g.attributes.position?.usage!==T.StaticDrawUsage&&g.attributes.position?.usage!==undefined)return null;
  if(o.customDepthMaterial||o.customDistanceMaterial||ownHook(o)||o.morphTargetInfluences)return null;
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  if(!p||!p.array||p.isInterleavedBufferAttribute&&!p.data?.array||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length)return null;
  if(!n&&!m.isMeshBasicMaterial&&!m.flatShading)return null;
  if(g.drawRange.start!==0||g.drawRange.count!==Infinity)return null;
  const triangles=(g.index?g.index.count:p.count)/3;
  if(!(triangles>0)||triangles>MAX_TRIANGLES||triangles%1)return null;
  const maps=MAPS.filter(k=>m[k]);
  if(maps.length&&!u)return null;
  if(maps.some(k=>m[k].channel!==0||!ready(m[k])||m[k].isVideoTexture||m[k].isRenderTargetTexture))return null;
  const colors=m.vertexColors?g.attributes.color:null;
  if(m.vertexColors&&!colors)return null;
  const c=m.color,scale=m.normalScale;
  const bakes=!own&&!live.has(m)&&!m.isMeshPhysicalMaterial&&!m.isMeshPhongMaterial&&(!c||Math.max(c.r,c.g,c.b)<=COLOR_SCALE)&&(!colors||colors.itemSize===3)
   &&!(m.envMapIntensity>3.9)&&(!scale||scale.x===scale.y&&scale.x>=0&&scale.x<3.9);
  const transform=baseTransform(m);
  if(bakes&&transform){
   const e=m.emissive&&m.emissiveIntensity&&(m.emissive.r||m.emissive.g||m.emissive.b)?m.emissive.getHexString()+m.emissiveIntensity:0;
   return {bakes:true,material:m,transform:transform==='none'?null:transform,triangles,
    key:['b',m.type,m.side,m.alphaTest,m.flatShading,e,m.fog,m.toneMapped,m.dithering,m.polygonOffset?m.polygonOffsetFactor+','+m.polygonOffsetUnits:0,m.shadowSide,m.alphaToCoverage,m.bumpMap?m.bumpScale:0,m.aoMap?m.aoMapIntensity:0,m.envMap?.uuid,o.receiveShadow,...MAPS.map(k=>texKey(m[k]))].join('|')};
  }
  if(colors&&colors.itemSize!==3)return null;
  const shared=own&&!live.has(m);
  return {bakes:false,shared,material:m,transform:null,triangles,key:'s|'+(shared?looks(m):m.uuid)+'|'+o.receiveShadow+'|'+!!n+!!u+!!colors};
 }

 /* ---------- baking ---------- */
 const VERT_DECL='attribute vec4 bakedColor;\nattribute vec4 bakedSurface;\nvarying vec4 vBakedColor;\nvarying vec4 vBakedSurface;\n';
 const FRAG_DECL='varying vec4 vBakedColor;\nvarying vec4 vBakedSurface;\n';
 function bakeShader(shader){
  shader.vertexShader=VERT_DECL+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBakedColor=bakedColor;vBakedSurface=bakedSurface;');
  shader.fragmentShader=FRAG_DECL+shader.fragmentShader
   .replace('#include <envmap_common_pars_fragment>','#include <envmap_common_pars_fragment>\n#ifdef STANDARD\n#define envMapIntensity (vBakedSurface.y*4.0)\n#endif')
   .replace('#include <normalmap_pars_fragment>','#include <normalmap_pars_fragment>\n#ifdef STANDARD\n#define normalScale vec2(vBakedSurface.z*4.0)\n#endif')
   .replace('#include <map_fragment>','diffuseColor.rgb*=vBakedColor.rgb*'+COLOR_SCALE.toFixed(1)+';\n#include <map_fragment>')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=vBakedColor.a;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=vBakedSurface.x;');
 }
 function sharedMaterial(source){
  const saved=source.userData;let m;
  try{source.userData={};m=source.clone();}finally{source.userData=saved;}
  m.name='World batch | '+(source.name||source.type);
  if(m.color)m.color.setRGB(1,1,1);
  if(m.isMeshStandardMaterial){m.roughness=1;m.metalness=1;m.envMapIntensity=1;}
  if(m.normalScale)m.normalScale.set(1,1);
  m.vertexColors=false;
  for(const k of MAPS){
   const t=m[k];if(!t)continue;
   if(t.repeat.x===1&&t.repeat.y===1&&t.offset.x===0&&t.offset.y===0&&t.rotation===0&&t.matrixAutoUpdate)continue;
   // Shares the uploaded image: only the UV transform, now baked, differs.
   const version=t.source.version,c=t.clone();t.source.version=version;
   c.repeat.set(1,1);c.offset.set(0,0);c.rotation=0;c.matrixAutoUpdate=true;c.updateMatrix();m[k]=c;
  }
  m.onBeforeCompile=bakeShader;m.customProgramCacheKey=()=>'world-render-batch-1';
  return m;
 }
 const read=(a,i,k)=>k===0?a.getX(i):k===1?a.getY(i):a.getZ(i);
 // The first `size` numbers of every corner as a plain list: most shapes have one already (`list`, every `step`th), for the others it is made.
 let lent=new Float64Array(0);
 const plain=(a,size)=>{
  if(a.isBufferAttribute&&!a.normalized){const list=numbersOf(a);if(list instanceof Float32Array)return {list,step:a.itemSize};}
  const n=a.count;if(lent.length<n*size)lent=new Float64Array(n*size);for(let i=0;i<n;i++)for(let k=0;k<size;k++)lent[i*size+k]=read(a,i,k);return {list:lent,step:size};
 };
 // Each corner at its place in the world. Three small loops of their own, because one long one is never made quick.
 function placePoints(p,w,to,at){const {list,step}=plain(p,3),n=p.count,[a,b,c,,d,e,f,,g,h,j,,l,m,o]=w;for(let i=0,s=0,k=at*3;i<n;i++,s+=step,k+=3){const x=list[s],y=list[s+1],z=list[s+2];to[k]=a*x+d*y+g*z+l;to[k+1]=b*x+e*y+h*z+m;to[k+2]=c*x+f*y+j*z+o;}}
 function placeNormals(p,q,to,at,n){const {list,step}=plain(p,3);for(let i=0,s=0,k=at*4;i<n;i++,s+=step,k+=4){const a=list[s],b=list[s+1],d=list[s+2],nx=q[0]*a+q[3]*b+q[6]*d,ny=q[1]*a+q[4]*b+q[7]*d,nz=q[2]*a+q[5]*b+q[8]*d,l=127/(Math.hypot(nx,ny,nz)||1);to[k]=Math.round(nx*l);to[k+1]=Math.round(ny*l);to[k+2]=Math.round(nz*l);}}
 function placeUv(p,f,to,at,n){const {list,step}=plain(p,2);for(let i=0,s=0,k=at*2;i<n;i++,s+=step,k+=2){const a=list[s],b=list[s+1];if(f){to[k]=f[0]*a+f[3]*b+f[6];to[k+1]=f[1]*a+f[4]*b+f[7];}else{to[k]=a;to[k+1]=b;}}}
 function*bake(cls){
  const list=[...cls.members].filter(e=>!e.dead);
  if(!list.length)return null;
  let verts=0,count=0;
  for(const e of list){const g=e.mesh.geometry;verts+=g.attributes.position.count;count+=g.index?g.index.count:g.attributes.position.count;}
  list.sort((a,b)=>a.cell-b.cell||b.cast-a.cast||b.radius-a.radius);
  const bakes=cls.bakes,lit=list[0].mesh.geometry.attributes.normal!==undefined,hasUv=MAPS.some(k=>cls.source[k])||!bakes&&!!list[0].mesh.geometry.attributes.uv,colored=!bakes&&cls.source.vertexColors;
  const position=new Float32Array(verts*3),normal=lit?new Int8Array(verts*4):null,uv=hasUv?new Float32Array(verts*2):null;
  const color=bakes?new Uint16Array(verts*4):colored?new Float32Array(verts*3):null,surface=bakes?new Uint8Array(verts*4):null;
  const index=verts>65535?new Uint32Array(count):new Uint16Array(count),clusters=[];
  let at=0,put=0,since=0,cluster=null;
  for(const e of list){
   const g=e.mesh.geometry,p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv,c=g.attributes.color,w=e.mesh.matrixWorld.elements,mat=e.mesh.material;
   if(!cluster||cluster.cell!==e.cell||cluster.cast!==e.cast){
    cluster={cell:e.cell,cast:e.cast,center:new T.Vector3(),radius:-1,sphere:new T.Sphere(e.center.clone(),e.radius),entries:[],start:put,count:0,dead:0,first:Infinity,max:e.radius,min:e.radius};clusters.push(cluster);
   }else{sphere.center.copy(e.center);sphere.radius=e.radius;cluster.sphere.union(sphere);}
   cluster.min=e.radius;
   m3.getNormalMatrix(e.mesh.matrixWorld);const q=m3.elements,count0=p.count;
   placePoints(p,w,position,at);if(lit&&n)placeNormals(n,q,normal,at,count0);if(hasUv&&t)placeUv(t,e.transform,uv,at,count0);
   if(bakes){
    const base=mat.color,rough=mat.roughness===undefined?1:mat.roughness,metal=mat.metalness||0,env=mat.envMapIntensity===undefined?1:mat.envMapIntensity,bump=mat.normalScale?mat.normalScale.x:1,own=mat.vertexColors&&c?plain(c,3):null;
    const to=65535/COLOR_SCALE,R=base.r*to,G=base.g*to,B=base.b*to,A=Math.round(Math.min(1,rough)*65535);
    for(let i=0;i<count0;i++){
     const k=(at+i)*4;
     color[k]=Math.min(65535,Math.round(own?R*own.list[i*own.step]:R));color[k+1]=Math.min(65535,Math.round(own?G*own.list[i*own.step+1]:G));color[k+2]=Math.min(65535,Math.round(own?B*own.list[i*own.step+2]:B));color[k+3]=A;
     surface[k]=Math.round(metal*255);surface[k+1]=Math.round(env/4*255);surface[k+2]=Math.round(bump/4*255);surface[k+3]=255;
    }
   }else if(colored){const own=plain(c,3);for(let i=0;i<count0;i++)for(let k=0;k<3;k++)color[(at+i)*3+k]=own.list[i*own.step+k];}
   const start=put;
   if(g.index){const a=numbersOf(g.index);for(let i=0;i<a.length;i++)index[put++]=at+a[i];}else for(let i=0;i<count0;i++)index[put++]=at+i;
   cluster.entries.push({e,start,count:put-start,radius:e.radius,at,levels:null,level:-1});cluster.count=put-cluster.start;
   e.stamp=e.mesh.worldVersion;at+=count0;since+=count0;
   if(since>12000){since=0;yield;}
  }
  yield;
  const geometry=new T.BufferGeometry();
  const free=function(){this.array=null;};
  const add=(name,array,size,normalized)=>{const a=new T.BufferAttribute(array,size,normalized);if(name)geometry.setAttribute(name,a);else geometry.setIndex(a);a.onUpload(free);return a;};
  add('position',position,3,false);if(normal)add('normal',normal,4,true);if(uv)add('uv',uv,2,false);
  if(bakes){add('bakedColor',color,4,true);add('bakedSurface',surface,4,true);}else if(colored)add('color',color,3,false);
  add(null,index,1,false);geometry.index.countedInBytes=true; // `bytes`
  const whole=clusters[0].sphere.clone();for(const c of clusters)whole.union(c.sphere);
  geometry.boundingSphere=whole;geometry.boundingBox=whole.getBoundingBox(new T.Box3());
  // What is heavy gets its simpler shapes later; a leaf picture keeps its leaves.
  const wait=new Set();if(shapes&&!(cls.source.alphaTest>0))for(const e of list){const r=shapes.of(e.mesh.geometry,e.material,1);if(r&&!r.leaf)wait.add(r);}
  return {geometry,clusters,list,bytes:index.BYTES_PER_ELEMENT,triangles:count/3,verts,count,wait:wait.size?wait:null};
 }
 // The simpler shapes of a bundle use its own corners: only the list of corners grows.
 function*lengthen(cls){
  const built=cls.built;if(!built)return null;let more=0,since=0;
  for(const c of built.clusters)for(const row of c.entries){const r=row.e.dead?null:shapes.of(row.e.geometry,row.e.material,0);if(r&&!r.leaf&&r.levels.length)for(const l of r.levels)more+=l.geometry.index.count;}
  if(!more)return null;
  const index=built.bytes===4?new Uint32Array(built.count+more):new Uint16Array(built.count+more);let put=built.count;
  for(const c of built.clusters){c.first=Infinity;for(const row of c.entries){
   const e=row.e,g=e.geometry,at=row.at;if(g.index){const a=numbersOf(g.index);for(let i=0;i<row.count;i++)index[row.start+i]=at+a[i];}else for(let i=0;i<row.count;i++)index[row.start+i]=at+i;since+=row.count;
   const r=e.dead?null:shapes.of(g,e.material,0);
   if(r&&!r.leaf&&r.levels.length){const levels=[];for(const l of r.levels){const a=numbersOf(l.geometry.index),start=put;for(let i=0;i<a.length;i++)index[put++]=at+a[i];levels.push({start,count:a.length,from:reachOf(row.radius,l,1)});}row.next=levels;c.first=Math.min(c.first,levels[0].from);}
   if(since>60000){since=0;yield;}
  }}
  return {index,put};
 }
 function longer(cls,built,made){
  const old=built.geometry;if(!made||cls.built!==built||!cls.meshes[0])return;
  const g=new T.BufferGeometry();g.attributes=old.attributes;g.boundingSphere=old.boundingSphere;g.boundingBox=old.boundingBox;const a=new T.BufferAttribute(made.index,1);a.countedInBytes=true;a.onUpload(function(){this.array=null;});g.setIndex(a);
  cls.meshes[0].geometry=built.geometry=g;for(const c of built.clusters)for(const row of c.entries)if(row.next){row.levels=row.next;row.next=null;}
  old.attributes={};old.dispose();state.longer=(state.longer||0)+1;
 }
 function ranges(built){
  const passes=[0,1].map(()=>({starts:new Int32Array(64),counts:new Int32Array(64),count:0}));
  function push(out,start,count,bytes){
   if(out.count&&out.end===start){out.counts[out.count-1]+=count;out.end=start+count;return;}
   if(out.count===out.starts.length)for(const k of ['starts','counts']){const next=new Int32Array(out[k].length*2);next.set(out[k]);out[k]=next;}
   out.starts[out.count]=start*bytes;out.counts[out.count++]=count;out.end=start+count;
  }
  return {passes,select(pass,frustum,view){
   const out=passes[pass],bytes=built.bytes;out.count=0;out.end=-1;
   const perMetre=pass?tier.shadow/focal:(view===camera?tier.pixel:tier.mirror)/focal;
   for(const c of built.clusters){
    if(pass&&!c.cast||c.dead===c.entries.length)continue;
    const s=c.sphere,distance=Math.max(.1,Math.hypot(s.center.x-eye.x,s.center.y-eye.y,s.center.z-eye.z)-s.radius),least=distance*perMetre;
    if(c.max<least||!frustum.intersectsSphere(s))continue;
    // Far away some of it takes a simpler shape (not in the shadow maps).
    const lengths=!pass&&c.first<Infinity&&distance+2*s.radius>c.first*lens();
    if(!lengths&&!c.dead&&c.min>=least){push(out,c.start,c.count,bytes);continue;}
    for(const e of c.entries){
     if(e.radius<least)break;if(e.e.dead)continue;let from=e;
     if(lengths&&e.levels){const p=e.e.center,away=Math.max(0,Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z)-e.radius*.5),f=lens();let level=-1;for(let l=0;l<e.levels.length&&away>e.levels[l].from*f*(l<=e.level?.93:1);l++)level=l;e.level=level;if(level>=0)from=e.levels[level];}
     push(out,from.start,from.count,bytes);
    }
   }
   return out.count>0;
  }};
 }
 function commit(cls,built){
  for(const mesh of cls.meshes){mesh.removeFromParent();mesh.geometry.dispose();}
  cls.meshes=[];cls.built=null;
  for(const e of cls.members)if(e.dead)cls.members.delete(e);
  if(!built){if(!cls.members.size){cls.material&&cls.bakes&&cls.material.dispose();classes.delete(cls.key);}return;}
  // A source may have moved or been restyled while its class was being baked.
  cls.material||=cls.bakes?sharedMaterial(cls.source):cls.source;
  const mesh=new T.Mesh(built.geometry,cls.material);
  mesh.name='World render batch';mesh.userData.collisionIgnore=true;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;
  mesh.castShadow=built.clusters.some(c=>c.cast);mesh.receiveShadow=cls.receive;mesh.multiRange=ranges(built);mesh.cullState=STILL;
  cls.meshes=[mesh];cls.built=built;group.add(mesh);
  for(const c of built.clusters)for(const row of c.entries){
   const e=row.e;e.cluster=c;
   if(e.dead||!valid(e)){if(!e.dead)eject(e);c.dead++;continue;}
   e.baked=true;e.mesh.cullState|=SELF|NOCAST;
  }
  for(const e of built.list)if(!e.dead)markParents(e.mesh);
  state.rebuilt++;state.shadow.dirty=true;
 }

 /* ---------- membership ---------- */
 // What an object says about everything below it includes itself: that goes as well, or nobody would draw it until the walk comes by again.
 function markParents(o){for(let p=o;p;p=p.parent)p.cullState&=~TREES;}
 const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 function valid(e){
  const o=e.mesh;
  return o.parent!==null&&o.geometry===e.geometry&&o.material===e.material&&o.castShadow===e.castFlag&&o.receiveShadow===e.receive&&o.layers.mask===1&&o.geometry.attributes.position.version===e.version&&shown(o)&&inScene(o);
 }
 const inScene=o=>{let p=o;while(p.parent)p=p.parent;return p===scene;};
 function eject(e){
  if(e.dead)return;e.dead=true;state.members--;state.ejected++;
  const o=e.mesh;o.cullState&=~(SELF|NOCAST|STILL);markParents(o);
  if(e.baked&&e.cluster)e.cluster.dead++;
  if(o.renderRecord){o.renderRecord.entry=null;o.renderRecord.still=0;o.renderRecord.strikes++;}
  soil(e.center,e.radius);
 }
 function enlist(o,record,found){
  let cls=classes.get(found.key);
  if(!cls){cls={key:found.key,bakes:found.bakes,shared:!!found.shared,source:found.material,receive:o.receiveShadow,members:new Set(),meshes:[],built:null,queued:false,settled:false,waited:0,size:-1,material:null};classes.set(found.key,cls);}
  const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
  sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
  if(!(sphere.radius>=0)||!Number.isFinite(sphere.center.x+sphere.radius)||o.matrixWorld.determinant()<=0){record.never=true;return;}
  const e={mesh:o,material:o.material,geometry:g,version:g.attributes.position.version,castFlag:o.castShadow,cast:o.castShadow?1:0,receive:o.receiveShadow,transform:found.transform,center:sphere.center.clone(),radius:sphere.radius,
   cell:(Math.floor(sphere.center.x/CELL)+64)*4096+Math.floor(sphere.center.z/CELL)+64,dead:false,baked:false,cluster:null,stamp:o.worldVersion};
  record.entry=e;cls.members.add(e);state.members++;
  if(!cls.queued){cls.queued=true;queue.push(cls);}
  if(!signatures.has(o.material))signatures.set(o.material,signature(o.material));
 }
 // The renderer reports a flagged object the moment its world matrix is rewritten.
 const same=(a,b)=>{for(let i=0;i<16;i++)if(a[i]!==b[i])return false;return true;};
 T.Object3D.onStillMoved=o=>{
  const r=o.renderRecord;if(!r||!r.matrix||same(o.matrixWorld.elements,r.matrix))return;
  const cached=!r.entry&&(o.cullState&STILL)!==0;if(cached){r.wander=Math.min(6,(r.wander||0)+1);soilAt(o,r.matrix);}
  r.matrix.set(o.matrixWorld.elements);r.still=0;
  if(r.entry)eject(r.entry);
  else if(cached){o.cullState&=~STILL;markParents(o);}
 };

 T.Object3D.onDetached=root=>{
  if(!state.enabled||root===group)return;
  root.traverse(o=>{const r=o.renderRecord;if(!r)return;
   if(r.pool)pools.eject(o);
   if(r.entry){eject(r.entry);r.strikes--;}
   else if(o.cullState&STILL){o.cullState&=~STILL;r.still=0;markParents(o);state.shadow.dirty=true;}});
 };

 /* ---------- the walk ---------- */
 const nothing=TREES|REST;
 function visit(o,visible){
  nodes++;
  if(o===group)return STILL_TREE;
  visible=visible&&o.visible;
  let below=nothing;
  const children=o.children;for(let i=0;i<children.length;i++)below&=visit(children[i],visible);
  if(o.restVersion===o.worldVersion){if(o.restCount<REST_CYCLES){o.restCount++;below&=~REST;}}
  else{o.restVersion=o.worldVersion;o.restCount=0;below&=~REST;}
  o.restVisible=o.visible;
  if(o.isLight||o.isCamera||o.isLOD){o.cullState&=~TREES;o.resting=false;return 0;}
  if(!o.matrixWorldAutoUpdate||aims.has(o))below&=~REST;
  if(o.isMesh||o.isSprite||o.isLine||o.isPoints){
   if(o.layers.mask!==0)below&=self(o,visible);
   else o.cullState&=~OWN;
  }
  const own=o.cullState&OWN,trees=below&TREES;
  if(o.cullState!==(own|trees))o.cullState=own|trees;
  o.resting=(below&REST)!==0;
  return below;
 }
 function self(o,visible){
  let r=o.renderRecord;
  if(!r)r=o.renderRecord={version:-1,shape:0,still:0,matrix:null,entry:null,never:false,strikes:0,rows:-1,count:-1,shown:null,material:null,radius:-1,geometry:null,moves:!!(o.isSkinnedMesh||o.isSprite||o.morphTargetInfluences?.length)};
  let still=visible;
  if(o.worldVersion!==r.version){
   if(!r.matrix){r.matrix=new Float64Array(16);still=false;}
   if(!same(o.matrixWorld.elements,r.matrix)){r.matrix.set(o.matrixWorld.elements);still=false;}
   r.version=o.worldVersion;
  }
  const shape=o.geometry.attributes.position?.version??0;
  if(r.geometry!==o.geometry){r.geometry=o.geometry;r.shape=shape;r.radius=-1;r.never=false;still=false;}
  else if(r.shape!==shape){r.shape=shape;r.radius=-1;r.moves=true;still=false;}
  if(o.isInstancedMesh){const rows=o.instanceMatrix.version;if(r.rows!==rows||r.count!==o.count){r.rows=rows;r.count=o.count;r.radius=-1;still=false;}}
  if(r.shown!==visible){r.shown=visible;if(r.still>=STILL_CYCLES&&o.castShadow)soilAt(o,o.matrixWorld.elements);still=false;}
  if(r.entry&&!valid(r.entry))eject(r.entry);
  if(r.moves){still=false;if(r.entry)eject(r.entry);}
  if(o.isSkinnedMesh&&visible)enrol(o,r);
  if(still)r.still++;else if(!r.entry){r.still=0;}
  let bits=0;
  const casts=o.castShadow&&!excluded(o);
  if(r.entry&&r.entry.baked&&!r.entry.dead)bits=SELF|NOCAST|MIRROR;
  else{
   if(visible){
    if(!r.never&&!r.entry&&o.isMesh&&!o.isInstancedMesh&&r.still>=STILL_CYCLES+r.strikes*12&&r.strikes<4&&state.enabled){
     if(o.constructor!==T.Mesh||groupOrder(o)||excluded(o))r.never=true;
     else if(r.material!==o.material||(r.tries=(r.tries||0)+1)%8===0){r.material=o.material;const found=describe(o);if(found)enlist(o,r,found);}
    }
    // Apparent size decides whether the object reaches the view at all.
    const size=o.isSkinnedMesh?partSize(o,r):o.frustumCulled&&!r.moves?reach(o,r):-1;
    if(size>=0){if(size<tier.pixel)bits|=SELF;if(size<tier.mirror)bits|=MIRROR;if(size<tier.shadow)bits|=NOCAST;}
   }
   // An animal that grazes, walks on and grazes again is asked to rest longer each time.
   if(casts&&r.still>=STILL_CYCLES<<(r.wander||0)){bits|=STILL;}
   if(o.isInstancedMesh&&!r.pool&&!r.moves&&!r.unpooled&&r.pooledAs!==o.geometry&&o.count&&state.enabled){if(pools.consider(o,r))r.pooledAs=o.geometry;}
   if(r.pooled)bits|=SELF|MIRROR;
  }
  if(visible&&!r.moves&&!o.renderView&&!r.entry&&!r.pooled&&r.viewed!==o.geometry&&viewBudget>0){
   // Rows may stream with the rider, so instances need not be still; a mesh must.
   if(o.isInstancedMesh){if(o.count){r.viewed=o.geometry;if(views.considerInstances(o))viewBudget--;}}
   else if(o.isMesh&&o.constructor===T.Mesh&&r.still>=STILL_CYCLES){r.viewed=o.geometry;if(views.considerCells(o))viewBudget-=4;else if(views.considerSingle(o))viewBudget--;}
  }
  if(o.isSkinnedMesh&&visible&&r.actor){r.actor.looked=state.cycle;if(!(bits&SELF))r.actor.drawn=state.cycle;}
  const before=o.cullState&OWN;
  if(before!==bits){
   if((before^bits)&STILL||bits&STILL&&(before^bits)&NOCAST){
    const s=state.shadow,dirty=s.dirty;s.dirty=false;soilAt(o,o.matrixWorld.elements);
    // It leaves the live pass now, so the cached map must hold it now.
    if(s.dirty&&bits&STILL&&!(bits&NOCAST)&&!(before&STILL))s.refresh=true;
    s.dirty||=dirty;
   }
   o.cullState=o.cullState&~OWN|bits;
  }
  let tree=REST;
  if(bits&SELF)tree|=TREE;if(bits&(SELF|MIRROR))tree|=MIRROR_TREE;
  if(!o.castShadow||bits&NOCAST)tree|=NOCAST_TREE|STILL_TREE|MOVING_TREE;
  else if(bits&STILL)tree|=STILL_TREE;else tree|=MOVING_TREE;
  return tree;
 }
 /* ---------- people and animals ---------- */
 // Skinned meshes have no useful bounds of their own, so the engine drew every
 // horse and rider in the world every frame, behind the camera or not. An actor
 // is the outermost group that still has a body-sized reach.
 const at=new T.Vector3(),origin=new T.Vector3();let actorTurn=0;
 let wide=0,loose=false;                                  // how far the last extent() reached with its wings, and whether anything but skin is drawn
 function extent(root){
  if(root.staleBelow)root.updateMatrixWorld();
  origin.setFromMatrixPosition(root.matrixWorld);let far=0;wide=0;loose=false;
  const scan=o=>{
   // Wings are part of the animal: they count for where it can be seen, not for how near it is.
   if(o.isInstancedMesh&&o.userData.actorPart&&o.boundingSphere){if(o.visible){wide=Math.max(wide,at.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(origin)+o.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis());if(!(o.cullState&SELF))loose=true;}return true;}
   if(o.isPoints||o.isLine||o.isInstancedMesh||o.isLight)return false; // skipping a light would recompile every lit material
   if(!o.visible)return true;
   if((o.isMesh||o.isSprite)&&!o.isSkinnedMesh&&!(o.cullState&SELF))loose=true;
   at.setFromMatrixPosition(o.matrixWorld);let more=0;
   if(o.isSkinnedMesh)more=0;
   else if(o.isMesh){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();at.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);more=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();}
   else if(o.isSprite)more=Math.hypot(o.scale.x,o.scale.y);
   if(!(more<40))return false;
   if(!o.isSkinnedMesh)far=Math.max(far,at.distanceTo(origin)+more);
   for(const c of o.children)if(!scan(c))return false;
   return far<14;
  };
  return scan(root)?far+.9:Infinity; // flesh, hair and cloth outside the bones
 }
 function enrol(o,r){
  if(r.actor&&actors.get(r.actor.root)===r.actor&&r.actorParent===o.parent)return;
  let root=o;while(root.parent&&root.parent!==scene)root=root.parent;
  if(!root.parent)return;
  // A scene-level group may hold a whole paddock: step down to the animal.
  let actor=actors.get(root),reach=actor?actor.reach:extent(root);
  while(!actor&&reach===Infinity&&root!==o){let next=o;while(next.parent!==root)next=next.parent;root=next;actor=actors.get(root);reach=actor?actor.reach:extent(root);}
  if(!actor){
   if(reach===Infinity)return;
   actor={root,reach,wide,sphere:new T.Sphere(new T.Vector3(),reach),shown:true,distance:0,phase:actors.size,looked:state.cycle,drawn:state.cycle,loose:true};
   actors.set(root,actor);setRenderDetail(root,actor);
  }
  r.actor=actor;r.actorParent=o.parent;
  for(let p=o.parent;p&&p!==actor.root.parent;p=p.parent)p.sweep=true;
  for(let p=o.skeleton.bones[0];p&&p!==scene&&p!==actor.root.parent;p=p.parent)p.sweep=true;
 }
 const actorFrustum=new T.Frustum(),viewProjection=new T.Matrix4();
 function follow(){
  viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);actorFrustum.setFromProjectionMatrix(viewProjection);
  let i=0;const turn=actorTurn++%Math.max(1,actors.size);
  for(const [root,a] of actors){
   if(!root.parent){root.cullSphere=null;root.asleep=root.held=false;clearRenderDetail(root);actors.delete(root);continue;}
   if(i++===turn){const now=extent(root);if(now===Infinity){root.cullSphere=null;root.asleep=root.held=false;clearRenderDetail(root);actors.delete(root);continue;}a.reach=Math.max(now,a.reach*.97);a.wide=wide;a.loose=loose;}
   // Position now, not last frame's matrix: a rider may just have been moved.
   if(root.parent===scene&&root.matrixAutoUpdate)a.sphere.center.copy(root.position);
   else{at.copy(root.position);a.sphere.center.copy(at.applyMatrix4(root.parent.matrixWorld));}
   a.sphere.radius=Math.max(a.reach,a.wide)+.5;a.distance=Math.max(0,a.sphere.center.distanceTo(eye)-a.reach);
   // Looked at during the last whole walk over the scene, and not one of its parts was
   // large enough for the picture. Whoever was hidden then has not been looked at, and
   // whoever is this close is never too small: they are in the first picture they are shown in.
   const tiny=a.looked>=state.cycle-1&&a.drawn<state.cycle-1&&!a.loose&&a.reach*focal<8*tier.pixel*a.distance;
   a.shown=root.visible&&!tiny&&actorFrustum.intersectsSphere(a.sphere);root.cullSphere=tiny?NOWHERE:a.sphere;
   // Out of sight its parts are placed every eighth frame, or when a shadow or a reflection needs them.
   root.asleep=!a.shown&&(T.Object3D.restFrame+a.phase&7)!==0;
   // A gallop is a quarter of a metre per frame. Where that is under a pixel for
   // two, three or four frames, the actor is placed every second to fourth frame.
   const rest=fog===0||!a.shown?1:Math.min(4,Math.floor(a.distance/(focal*.25)));
   root.held=rest>1&&(T.Object3D.restFrame+a.phase)%rest!==0;
  }
 }
 // Size on screen of one part of an actor (an eye, a buckle), from its posed vertices.
 function partSize(o,r){
  const a=r.actor;if(!a||!o.skeleton)return -1;
  if(r.radius<0||!Number.isFinite(r.radius)){
   if(a.root.staleBelow)a.root.updateMatrixWorld();
   const p=o.geometry.attributes.position;if(!p?.array||!p.count)return -1;
   let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;const step=Math.max(1,Math.floor(p.count/40));
   for(let i=0;i<p.count;i+=step){o.getVertexPosition(i,at).applyMatrix4(o.matrixWorld);x0=Math.min(x0,at.x);y0=Math.min(y0,at.y);z0=Math.min(z0,at.z);x1=Math.max(x1,at.x);y1=Math.max(y1,at.y);z1=Math.max(z1,at.z);}
   r.radius=Math.hypot(x1-x0,y1-y0,z1-z0)*.65+.004;
   if(!Number.isFinite(r.radius)||r.radius>20){r.radius=-1;return -1;}
  }
  return r.radius*focal/Math.max(.1,a.distance)*clear(a.distance,o.material);
 }
 // Apparent radius in pixels of one object (for instances: of the largest one).
 function reach(o,r){
  const g=o.geometry;if(!g.boundingSphere){if(!g.attributes.position?.array)return -1;g.computeBoundingSphere();}
  if(r.radius<0){
   if(o.isInstancedMesh){
    if(!o.count||o.boundingSphere===null&&o.count>20000)return -1;
    if(o.boundingSphere===null)o.computeBoundingSphere();
    let top=0;const a=o.instanceMatrix.array;if(!a)return -1;
    for(let i=0;i<o.count;i++){const k=i*16;top=Math.max(top,a[k]*a[k]+a[k+1]*a[k+1]+a[k+2]*a[k+2],a[k+4]*a[k+4]+a[k+5]*a[k+5]+a[k+6]*a[k+6],a[k+8]*a[k+8]+a[k+9]*a[k+9]+a[k+10]*a[k+10]);}
    r.radius=g.boundingSphere.radius*Math.sqrt(top)*o.matrixWorld.getMaxScaleOnAxis()+1e-6;
   }else r.radius=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()+1e-6;
  }
  if(!(r.radius>0)||!Number.isFinite(r.radius))return -1;
  sphere.copy(o.boundingSphere||g.boundingSphere).applyMatrix4(o.matrixWorld);
  if(!(sphere.radius>=0))return -1;
  const distance=Math.max(.1,sphere.center.distanceTo(eye)-sphere.radius-6);
  // A field of small things is seen as a whole: its rows keep the plain rule.
  return r.radius*focal/distance*(o.isInstancedMesh?1:clear(distance,o.material));
 }

 /* ---------- each frame ---------- */
 function walk(budget){
  const roots=scene.children;nodes=0;
  while(nodes<budget){
   if(cursor>=roots.length){cursor=0;state.cycle++;endCycle();return true;}
   visit(roots[cursor++],scene.visible);
  }
  return false;
 }
 function endCycle(){
  pools.settle();
  const now=changingMaterials();if(now.length!==changing){changing=now.length;for(const row of now)live.add(row.mat||row);}
  const used=new Set();for(const cls of classes.values())for(const e of cls.members)if(!e.dead)used.add(e.material);
  for(const [m,s] of signatures){
   if(!used.has(m)){signatures.delete(m);continue;}
   if(signature(m)===s)continue;
   signatures.delete(m);
   // A material that changes at run time (a window lit at dusk) keeps its identity.
   live.add(m);
   for(const cls of classes.values())if(cls.bakes||cls.shared)for(const e of cls.members)if(e.material===m){eject(e);if(e.mesh.renderRecord)e.mesh.renderRecord.strikes=0;}
  }
  near.length=0;
  for(const cls of classes.values())for(const e of cls.members){
   if(e.dead)continue;
   if(!inScene(e.mesh)){eject(e);continue;}
   if(e.baked&&e.center.distanceToSquared(eye)<(e.radius+24)**2)near.push(e);
  }
  // The simpler shapes of a bundle are all made: put them in.
  if(!job)for(const cls of classes.values()){const b=cls.built;if(!b?.wait||cls.queued)continue;let all=true;for(const r of b.wait)if(!r.ready){all=false;break;}if(all){b.wait=null;job={cls,far:b,run:lengthen(cls)};break;}}
  // Rebuild a class once enough of it has gone.
  for(const cls of classes.values())if(!cls.queued&&cls.built){let dead=0;for(const c of cls.built.clusters)dead+=c.dead;if(dead>40&&dead>cls.built.list.length*.3){cls.queued=true;queue.push(cls);}}
 }
 function build(milliseconds){
  const end=performance.now()+milliseconds;
  while(performance.now()<end){
   if(!job){
    if(!queue.length)return true;
    // Wait for a class to stop growing, so the world is baked once, not in crumbs.
    const i=queue.findIndex(c=>c.settled);
    if(i<0)return false;
    const cls=queue.splice(i,1)[0];cls.queued=cls.settled=false;cls.waited=0;cls.size=-1;job={cls,run:bake(cls)};
   }
   const step=job.run.next();
   if(step.done){const {cls,far}=job;job=null;if(far)longer(cls,far,step.value);else commit(cls,step.value);}
  }
  return !job&&!queue.length;
 }

 function update({covered=false,milliseconds=covered?24:2}={}){
  if(!state.enabled)return;
  tier=TIERS[quality()]||TIERS.high;fog=state.haze&&scene.fog?.isFogExp2?scene.fog.density:0;
  camera.updateMatrixWorld();eye.setFromMatrixPosition(camera.matrixWorld);
  focal=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));
  viewBudget=covered?24:4;
  const jumped=eye.distanceToSquared(lastEye)>400;lastEye.copy(eye);
  const cycle=state.cycle;
  if(jumped){follow();cursor=0;while(!walk(1e9));} // new distances first: people are measured by them
  else walk(covered?4000:700);
  if(cycle!==state.cycle)for(const c of queue){c.waited++;c.settled=c.size===c.members.size||c.waited>8;c.size=c.members.size;}
  for(const e of near)if(!e.dead&&!valid(e))eject(e);
  pools.check();pictures++;
  // The simpler shapes come after the start, a little in every picture.
  if(shapes&&!covered&&state.cycle>4)shapes.work(1.2);
  follow();T.Object3D.restFrame=T.Object3D.restFrame%1e9+1;
  build(milliseconds);
  state.classes=classes.size;state.building=queue.length+(job?1:0);
  const s=state.shadow,now=performance.now();
  if(s.refresh||s.dirty&&now-s.last>180){s.dirty=false;s.last=now;s.refresh=true;}
 }
 // A restored graphics context has none of the uploaded buffers, whose arrays are gone.
 function restore(){if(!state.enabled)return;setEnabled(false);state.shadow.map=null;state.shadow.refresh=true;setEnabled(true);}
 // Bring every view up to date now: photographs, tests and scene jumps.
 function flush(){for(let i=0;i<STILL_CYCLES+8;i++){lastEye.set(1e9,0,0);update({milliseconds:0});build(400);}return inspect();}
 function setEnabled(on){
  state.enabled=!!on;
  if(!on){
   for(const cls of classes.values()){for(const e of cls.members)eject(e);for(const mesh of cls.meshes){mesh.removeFromParent();mesh.geometry.dispose();}}
   for(const root of actors.keys()){root.cullSphere=null;root.asleep=root.held=false;clearRenderDetail(root);}actors.clear();pools.clear();views.clear();T.Object3D.restFrame=0;
   classes.clear();queue=[];job=null;near.length=0;state.members=0;
   scene.traverse(o=>{if(o!==group){o.cullState=0;o.resting=false;if(o.renderRecord){o.renderRecord.strikes=0;o.renderRecord.still=0;o.renderRecord.entry=null;o.renderRecord.material=null;o.renderRecord.viewed=null;o.renderRecord.pooledAs=null;}}});
  }
  state.shadow.dirty=true;
 }
 function inspect(){let triangles=0,verts=0,meshes=0;for(const c of classes.values())if(c.built){triangles+=c.built.triangles;verts+=c.built.verts;meshes++;}return {...state,shadow:state.shadow.renders,meshes,triangles,verts,near:near.length,actors:actors.size,views:{...views.state},pools:{...pools.state}};}
 return {state,group,update,flush,setEnabled,restore,inspect,classes,far:shapes?.state||null};
}
