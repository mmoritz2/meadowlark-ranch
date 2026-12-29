// The hedges along the lanes: leafy shoots from a scanned tree (Poly Haven tree_small_02, CC0; baked by tools/asset-gen/bake-hedge-sprigs.cjs)
// set close together, no two metres alike. They stand exactly where the old hedge stood and leave its walls, gates and gaps alone.
// A stretch of hedge is one mesh with two index ranges: many shoots close by, fewer and larger ones from afar.
import {enableOpaqueFoliageCoverage,patchFoliageCoverage,patchSeasonalFoliage} from './tree-impostors.js?v=canopy-lighting-1';
import {patchSeeThrough} from './see-through.mjs?v=see-through-2';
import {patchLeafThrough} from './leaf-through.mjs?v=leaf-through-1';
import {bend} from './weather/wind.mjs?v=1';
export const HEDGE=Object.freeze({profile:'roadside-hedge-1',near:46,slack:6,stretch:14,corners:9,
 files:Object.freeze(['./models/world/hedge/hedge_shoots_diff.webp','./models/world/hedge/hedge_shoots_light.webp'])});
const mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const rough=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);};
function wave(v){const i=Math.floor(v),f=v-i,u=f*f*(3-2*f);return mix(rough(i,3.7),rough(i+1,3.7),u);}

/** Records in the order they were planted -> stretches of neighbours. A gap in the hedge starts a new stretch. */
export function hedgeStretches(records,{most=HEDGE.stretch,gap=2.2}={}){
 const out=[];let now=null,last=null;
 for(const r of records){
  const near=last&&Math.hypot(r.x-last.x,r.z-last.z)<=gap;
  if(!now||!near||now.length>=most)out.push(now=[]);
  now.push(r);last=r;
 }
 return out;
}
/** Everything one stretch needs, in metres around its middle. groundAt gives the height of the field. */
export function hedgeArrays(records,groundAt){
 const P=[],N=[],U=[],C=[],near=[],far=[],mid=[0,0,0];
 for(const r of records){mid[0]+=r.x/records.length;mid[2]+=r.z/records.length;}mid[1]=groundAt(mid[0],mid[2]);
 let cards=0;
 function card(r,list,o0){
  const k=r.k||1,o=k===1?o0:{...o0,s:o0.s*k,a:o0.a*k,size:o0.size*k};
  // o: s along, a across (metres), y foot, size, yaw, lean, roll (in its own plane), side (which way is out, 0 = both), depth 0 rim .. 1 middle
  const base=P.length/3,cx=r.x+r.tx*o.s+r.nx*o.a,cz=r.z+r.tz*o.s+r.nz*o.a,ground=groundAt(cx,cz);
  const ca=Math.cos(o.yaw),sa=Math.sin(o.yaw),face=[r.nx*ca+r.tx*sa,0,r.nz*ca+r.tz*sa];
  const cl=Math.cos(o.lean),sl=Math.sin(o.lean),cr=Math.cos(o.roll||0),sr=Math.sin(o.roll||0),flat=[face[2],0,-face[0]],rise0=[face[0]*sl,cl,face[2]*sl],out=[face[0]*cl,-sl,face[2]*cl];
  const up=rise0.map((v,i)=>v*cr+flat[i]*sr),right=flat.map((v,i)=>v*cr-rise0[i]*sr);
  const cell=Math.floor(o.pick*4)%4,flip=o.pick*8%2<1,H=r.h;
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const u=i/2-.5,v=j/2,belly=(1-4*u*u)*Math.sin(Math.PI*Math.min(1,v+.12))*.13*o.size;
   const x=cx+right[0]*u*o.size+up[0]*v*o.size+out[0]*belly,y=o.y+right[1]*u*o.size+up[1]*v*o.size+out[1]*belly,z=cz+right[2]*u*o.size+up[2]*v*o.size+out[2]*belly;
   P.push(x-mid[0],ground+y-mid[1],z-mid[2]);
   // Light falls on the hedge as a whole: outwards from its heart, a little the way the shoot itself looks.
   const across=(x-r.x)*r.nx+(z-r.z)*r.nz,along=(x-r.x)*r.tx+(z-r.z)*r.tz,rise=y-H*.46,look=o.side||Math.sign(across)||1;
   let nx=r.nx*across*1.55+r.tx*along*.22+out[0]*.22*look*(o.side||1),ny=rise*1.05+.16,nz=r.nz*across*1.55+r.tz*along*.22+out[2]*.22*look*(o.side||1);
   const l=Math.hypot(nx,ny,nz)||1;N.push(nx/l,ny/l,nz/l);
   U.push(((cell%2)+(flip?.5-u:.5+u))/2,((cell<2?1:0)+v)/2);
   const light=mix(.52,1,smooth(-.05,.72,y/H))*mix(1,.62,o.depth);C.push(light,light,light);
  }
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const a=base+j*3+i;list.push(a,a+1,a+3,a+1,a+4,a+3);}
  cards++;
 }
 for(const r of records){
  let n=0;const q=()=>rough(r.x*3.1+n*1.7,r.z*2.3-(n++)*.9),H=r.h,D=r.d;
  // A shoot either shows its face or sprays outwards and up, so the outline is broken from every side.
  const k0=r.k||1,spray=(s,side,y,size,out,depth)=>card(r,near,{s,a:side*(.02+q()*.12),y,size,yaw:Math.PI/2+(q()-.5)*1.1,lean:(q()-.5)*.35,roll:-side*(out+q()*.35),side,pick:q(),depth});
  if(r.standard){   // left to grow into a small round tree on its own stem
   for(let k=0;k<26;k++){const a=k*2.399963,e=1-(k+.5)/26*1.6,ring=Math.sqrt(1-e*e)*.42;card({...r,h:H},near,{s:Math.cos(a)*ring,a:Math.sin(a)*ring,y:H-1.42+e*.50+q()*.14,size:.62+q()*.26,yaw:Math.PI/2-a+(q()-.5)*2.2,lean:(1-e)*.38*(q()-.2),roll:(q()-.5)*(1.5-e*.7),side:0,pick:q(),depth:.22*q()});}
   for(let k=0;k<6;k++)card(r,far,{s:q()*.3-.15,a:q()*.3-.15,y:H-1.55+q()*.2,size:1.42,yaw:k*Math.PI/6,lean:0,side:0,pick:q(),depth:.12});
   continue;
  }
  for(const side of[1,-1])for(let row=0;row<3;row++)for(let k=0;k<3;k++){
   const size=.68+q()*.24,s=(k-1+(row%2?.5:0)-.17)*.44+(q()-.5)*.30,foot=mix(-.14*k0,H-size*k0*1.10,row/2)+(q()-.5)*.14*k0;
   card(r,near,{s,a:side*(D*[.30,.30,.20][row]+(q()-.5)*.16),y:foot,size,yaw:(side>0?0:Math.PI)+(q()-.5)*1.5,lean:row<2?.05+q()*.30:.12-q()*.45,roll:(q()-.5)*.8,side,pick:q(),depth:q()*.2});
   if(k<2)spray((k-.5)*.62+(q()-.5)*.36,side,mix(.02,H-.86*k0,row/2)+q()*.18*k0,.62+q()*.24,[.80,.62,.40][row],q()*.18);
  }
  for(let k=0;k<6;k++){const size=.56+q()*.30;card(r,near,{s:(k-2.5)*.24+(q()-.5)*.24,a:(q()-.5)*D*.6,y:H-size*k0*(.78+q()*.2),size,yaw:q()*Math.PI,lean:(q()-.5)*.6,roll:(q()-.5)*.8,side:0,pick:q(),depth:.08+q()*.1});}
  for(let k=0;k<3;k++){const size=.92+q()*.2;card(r,near,{s:(k-1)*.42,a:(q()-.5)*.2,y:(k%2)*.40*H-.08*k0,size,yaw:Math.PI/2+(q()-.5)*.9,lean:(q()-.5)*.3,side:0,pick:q(),depth:.9});}
  for(const side of[1,-1])for(let k=0;k<2;k++)card(r,far,{s:(k-.5)*.66,a:side*D*.22,y:(-.12+(q()-.5)*.1)*k0,size:Math.max(1.05,H*.84/k0),yaw:(side>0?0:Math.PI)+(q()-.5)*.7,lean:-.04,side,pick:q(),depth:.12});
  for(let k=0;k<2;k++)card(r,far,{s:(k-.5)*.6,a:0,y:H-(1.12-q()*.1)*k0,size:1.16,yaw:Math.PI/2*k+(q()-.5)*.8,lean:(q()-.5)*.3,side:0,pick:q(),depth:.1});
 }
 return{middle:mid,positions:new Float32Array(P),normals:new Float32Array(N),uvs:new Float32Array(U),colors:new Float32Array(C),
  index:new Uint32Array([...near,...far]),near:near.length,far:far.length,cards};
}
/** The place, height and depth of a hedge plant from the old row, softened so that the top runs on instead of hopping. */
export function hedgeRecord({x,z,tx,tz,nx,nz},height){
 const run=x*.31+z*.23,h=Math.max(1.25,Math.min(2.05,mix(height,1.42+.52*wave(run),.62)+(rough(x,z)-.5)*.16));
 return{x,z,tx,tz,nx,nz,h,d:1.02+.26*wave(run*1.7+9)};
}
const READ_NORMAL=/vec3 mapN = texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0;/,USE_NORMAL=/normal = normalize\( tbn \* mapN \);/;
export function hedgeNormalStep(chunk){
 if(!READ_NORMAL.test(chunk)||!USE_NORMAL.test(chunk))throw new Error('The normal step of three.js has changed');
 return'vec3 hedgeLie=texture2D(normalMap,vNormalMapUv).rgb;\n'+chunk.replace(READ_NORMAL,'vec3 mapN=vec3(hedgeLie.rg*2.0-1.0,1.0);')
  .replace(USE_NORMAL,`mapN.z=sqrt(max(.12,1.0-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);
  // Both faces of a shoot are lit as part of the hedge: the hedge decides which side is out.
  if(dot(normal,normalize(vNormal))<0.0)normal=-normal;`);
}
export function createHedgeMaterial(T,{map,light,daylight=null,sway={value:0},anisotropy=4}){
 map.colorSpace=T.SRGBColorSpace;light.colorSpace=T.NoColorSpace;for(const t of[map,light]){t.anisotropy=anisotropy;t.needsUpdate=true;}
 const m=new T.MeshStandardMaterial({name:'Bridleway | leafy hedge',map,normalMap:light,normalScale:new T.Vector2(.62,.62),color:'#dcd6da',vertexColors:true,alphaTest:.30,side:T.DoubleSide,shadowSide:T.DoubleSide,roughness:1,envMapIntensity:.48});
 enableOpaqueFoliageCoverage(T,m);
 m.onBeforeCompile=(sh,renderer)=>{
  sh.uniforms.hedgeSway=sway;
  sh.vertexShader='uniform float hedgeSway;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 hedgeAt=(modelMatrix*vec4(position,1.0)).xyz;float hedgeTip=color.r*uv.y;
   transformed.x+=sin(hedgeSway*1.05+hedgeAt.x*.55+hedgeAt.z*.35)*.012*hedgeTip;
   transformed.z+=sin(hedgeSway*1.35+hedgeAt.x*.30-hedgeAt.z*.62)*.010*hedgeTip;`);bend(sh);
  patchSeasonalFoliage(sh,true,daylight);
  // Red and green: how each leaf lies. Blue: how much of the sky it sees between its neighbours.
  // The rest of that step stays as it is: in winter the snow is laid on there.
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',hedgeNormalStep(T.ShaderChunk.normal_fragment_maps))
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
   float hedgeOpen=smoothstep(.12,.82,hedgeLie.b);
   reflectedLight.indirectDiffuse*=mix(.42,1.12,hedgeOpen);reflectedLight.directDiffuse*=mix(.50,1.06,hedgeOpen);`);
  // Bare twigs stay brown in the shade instead of taking on the blue of the sky.
  sh.fragmentShader=sh.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
   diffuseColor.rgb*=mix(vec3(.60,.46,.32),vec3(1.0),leafMask);
   // A shoot seen from its thin edge would be a streak: it makes way for its neighbours.
   vec3 hedgeFlat=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   diffuseColor.a*=smoothstep(.05,.34,abs(dot(hedgeFlat,normalize(vViewPosition))));`);
  patchLeafThrough(T,sh);
  patchSeeThrough(sh,{corners:HEDGE.corners,grain:44});
  patchFoliageCoverage(sh,renderer);
 };
 m.customProgramCacheKey=()=>HEDGE.profile+'-'+!!daylight;
 return m;
}
/** A bush in a garden bed: as tall and wide as the bed asks, its shoots in proportion. */
export function hedgeBush({x,z,tx,tz,height,radius}){
 const k=Math.max(.5,Math.min(1,height/1.5));return{x,z,tx,tz,nx:-tz,nz:tx,h:height,k,d:Math.max(.7,Math.min(1.35,radius*1.9/k))};
}
/** Swaps the old hedge for the new one. legacy: the old instanced leaves; a plant with any row cleared off a course goes altogether. */
export async function installRoadsideHedges({THREE:T,scene,legacy,records,groundH,camera,anisotropy=4,daylight=null,on,load}){
 const urls=HEDGE.files.map(f=>new URL(f,import.meta.url).href),[map,light]=await Promise.all(urls.map(load||(u=>new T.TextureLoader().loadAsync(u))));
 const probe=new T.Matrix4(),stands=r=>r.rows.every(i=>{legacy.getMatrixAt(i,probe);return Math.abs(probe.determinant())>1e-8;});
 const kept=records.filter(r=>legacy.visible&&stands(r)),sway={value:0},material=createHedgeMaterial(T,{map,light,daylight,sway,anisotropy}),group=new T.Group(),stretches=[];
 group.name='Bridleway | leafy hedges';
 function plant(list,parent=group,name='worldPaths:leafy hedge'){
  const made=[];
  for(const part of hedgeStretches(list)){
   const a=hedgeArrays(part,groundH),g=new T.BufferGeometry();
   for(const[n,v,k]of[['position',a.positions,3],['normal',a.normals,3],['uv',a.uvs,2],['color',a.colors,3]])g.setAttribute(n,new T.BufferAttribute(v,k));
   g.setIndex(new T.BufferAttribute(a.index,1));g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,material);mesh.position.set(...a.middle);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
   const s={mesh,near:a.near,far:a.far,plants:part.length,cards:a.cards,close:null};stretches.push(s);made.push(s);pick(s,false);
  }
  return made;
 }
 const pick=(s,close)=>{if(s.close===close)return;s.close=close;s.mesh.geometry.setDrawRange(close?0:s.near,close?s.near:s.far);};
 function update(eye){for(const s of stretches){const d=s.mesh.position.distanceTo(eye)-s.mesh.geometry.boundingSphere.radius;pick(s,d<HEDGE.near+(s.close?HEDGE.slack:0));}}
 plant(kept);
 // No picture ever shows both: the old rows go in the same breath as the new hedge comes.
 const gone=new T.Matrix4().makeScale(0,0,0);for(const r of records)for(const i of r.rows)legacy.setMatrixAt(i,gone);
 let left=false;for(let i=0;i<legacy.count&&!left;i++){legacy.getMatrixAt(i,probe);left=Math.abs(probe.determinant())>1e-8;}legacy.visible=left;
 legacy.instanceMatrix.needsUpdate=true;scene.add(group);
 let wait=0;on?.('tick',(dt,t)=>{sway.value=t??sway.value+dt;if((wait-=dt)>0)return;wait=.25;update(camera.position);});
 if(camera)update(camera.position);
 return{status:'ready',profile:HEDGE.profile,group,material,stretches,plant,plants:kept.length,skipped:records.length-kept.length,cards:stretches.reduce((n,s)=>n+s.cards,0),
  triangles:()=>stretches.reduce((n,s)=>n+(s.close?s.near:s.far)/3,0),update};
}
