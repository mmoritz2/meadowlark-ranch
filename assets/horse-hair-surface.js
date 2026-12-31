/* Mane, tail, forelock and feather on any hair-card or lock mesh.
 * Card UVs only need to run root to tip along V. For each card this finds its
 * root end, how deep it lies in the hair, and a normal for the whole mass, so
 * flat cards light as one body of hair. The shader adds single strands, locks,
 * a broken two-part shine across the strands and light coming through thin
 * edges, and keeps cut-out strands from thinning away far off. Every dye that
 * ran earlier keeps its hue. */
import {horseCoatPictures,horseCoatDetail} from './horse-coat-surface.js?v=coat-surface-1';
import {atOnce,each} from './in-steps.mjs?v=1';
export const HORSE_HAIR_SURFACE_VERSION='hair-surface-1';
const prepared=new WeakMap(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* A horse that comes near is dressed between two pictures, and its mane has tens of thousands of points: everything here goes
   through plain rows of numbers, or the ranch stands still for a quarter of a second. */
function* restOf(THREE,mesh,frame){
 const m=new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(mesh.matrixWorld),{position:a,skinIndex:si,skinWeight:sw}=mesh.geometry.attributes,n=a.count,out=new Float32Array(n*3),p=new THREE.Vector3(),bones=mesh.isSkinnedMesh&&si&&sw&&!mesh.geometry.morphAttributes?.position?.length&&mesh.skeleton?.bones;
 if(!bones){for(let i=0;i<n;i++){if(mesh.isSkinnedMesh)mesh.getVertexPosition(i,p);else p.fromBufferAttribute(a,i);p.applyMatrix4(m).toArray(out,i*3);}return out;}
 // the whole way of a point, once for each joint
 const way=new Float64Array(bones.length*16),w=new THREE.Matrix4();m.multiply(mesh.bindMatrixInverse);bones.forEach((b,k)=>w.multiplyMatrices(m,b.matrixWorld).multiply(mesh.skeleton.boneInverses[k]).multiply(mesh.bindMatrix).toArray(way,k*16));
 yield* each(n,2048,(i0,i1)=>{for(let i=i0,o=i0*3;i<i1;i++,o+=3){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);let X=0,Y=0,Z=0;
  for(let c=0;c<4;c++){const t=sw.getComponent(i,c);if(!t)continue;const k=si.getComponent(i,c)*16;X+=t*(way[k]*x+way[k+4]*y+way[k+8]*z+way[k+12]);Y+=t*(way[k+1]*x+way[k+5]*y+way[k+9]*z+way[k+13]);Z+=t*(way[k+2]*x+way[k+6]*y+way[k+10]*z+way[k+14]);}
  out[o]=X;out[o+1]=Y;out[o+2]=Z;}});
 return out;
}
/* The points of the body in little boxes of `cell` metres, as far as the hair reaches: find(x,y,z) -> the nearest one in the boxes round about, within `reach`. */
function nearestOn(B,P,cell,reach){
 const at=v=>Math.floor(v/cell),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],found={i:-1,d:0};for(let i=0;i<P.length;i++){const c=at(P[i]),k=i%3;if(c<lo[k])lo[k]=c;if(c>hi[k])hi[k]=c;}
 const lx=lo[0]-1,ly=lo[1]-1,lz=lo[2]-1,nx=hi[0]-lx+2,ny=hi[1]-ly+2,nz=hi[2]-lz+2,size=nx*ny*nz,far=reach*reach;if(!(size>0&&size<8e6)||!B.length)return()=>{found.i=-1;return found;};
 const box=new Int32Array(B.length/3),start=new Int32Array(size+1);for(let i=0,v=0;v<B.length;i++,v+=3){const x=at(B[v])-lx,y=at(B[v+1])-ly,z=at(B[v+2])-lz;box[i]=x<0||y<0||z<0||x>=nx||y>=ny||z>=nz?-1:(z*ny+y)*nx+x;if(box[i]>=0)start[box[i]+1]++;}
 for(let i=0;i<size;i++)start[i+1]+=start[i];const next=start.slice(0,size),row=new Int32Array(start[size]),Q=new Float32Array(start[size]*3);for(let i=0;i<box.length;i++){if(box[i]<0)continue;const k=next[box[i]]++;row[k]=i*3;Q[k*3]=B[i*3];Q[k*3+1]=B[i*3+1];Q[k*3+2]=B[i*3+2];}
 return(x,y,z)=>{const cx=at(x)-lx,cy=at(y)-ly,cz=at(z)-lz;let d=far,b=-1;
  for(let r=cz-1;r<=cz+1;r++)for(let q=cy-1;q<=cy+1;q++){const k=(r*ny+q)*nx+cx;for(let v=start[k-1],e=start[k+2];v<e;v++){const o=v*3,dx=Q[o]-x,dy=Q[o+1]-y,dz=Q[o+2]-z,f=dx*dx+dy*dy+dz*dz;if(f<d){d=f;b=v;}}}
  found.i=b<0?-1:row[b];found.d=d;return found;};
}
const median=list=>list.length?Float64Array.from(list).sort()[list.length>>1]:1;
export const prepareHorseHairSurface=o=>atOnce(hairSurfaceSteps(o));
/** The same as work for in-steps.mjs. */
export function* hairSurfaceSteps({THREE,mesh,body,frame,bodyRest,eyes=[],along='v'}={}){
 const geometry=mesh?.geometry,a=geometry?.attributes;if(!THREE||!a?.uv||!a.normal||!geometry.index||!frame)return null;if(prepared.has(geometry))return prepared.get(geometry);
 const V=along==='u'?'getX':'getY',U=along==='u'?'getY':'getX',n=a.position.count,P=yield* restOf(THREE,mesh,frame),B=bodyRest?.array||(body?yield* restOf(THREE,body,frame):new Float32Array(0)),BN=body?.geometry.attributes.normal.array,ix=geometry.index.array,nearest=nearestOn(B,P,.04,.06);
 yield;
 // Away from the body hair is a hanging column (a tail): use its own axis.
 let low=1e9,high=-1e9;for(let i=1;i<P.length;i+=3){const s=Math.floor(P[i]/.05);if(s<low)low=s;if(s>high)high=s;}
 const tall=n?high-low+1:0,slice=new Int32Array(n),sum=new Float64Array(tall*6);for(let i=0;i<n;i++){const s=slice[i]=((P[i*3+2]<0?tall:0)+Math.floor(P[i*3+1]/.05)-low)*3;sum[s]+=P[i*3];sum[s+1]+=P[i*3+2];sum[s+2]++;}
 const gap=new Float32Array(n).fill(.08),deep=new Float32Array(n),outward=new Float32Array(n*3);
 yield* each(n,1024,(i0,i1)=>{for(let i=i0;i<i1;i++){
  const j=i*3,x=P[j],y=P[j+1],z=P[j+2],{i:b,d}=nearest(x,y,z),s=slice[i],ox=x-sum[s]/sum[s+2],oz=z-sum[s+1]/sum[s+2],l=Math.sqrt(ox*ox+oz*oz)||1e-6;let nx=ox/l,ny=.12,nz=oz/l;deep[i]=clamp(l/.05,0,1);
  if(b>=0){const m=Math.sqrt(d),w=clamp((.055-m)/.03,0,1);gap[i]=m;deep[i]=deep[i]*(1-w)+clamp(m/.030,0,1)*w;nx=nx*(1-w)+BN[b]*w;ny=ny*(1-w)+BN[b+1]*w;nz=nz*(1-w)+BN[b+2]*w;}
  outward[j]=nx;outward[j+1]=ny;outward[j+2]=nz;
 }});
 if(!mesh.isSkinnedMesh){
  // Rigid locks keep their normals in their own bone's frame.
  const turn=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(mesh.matrixWorld))).invert(),v=new THREE.Vector3();
  for(let i=0;i<n;i++)v.fromArray(outward,i*3).applyQuaternion(turn).toArray(outward,i*3);
 }
 const uvU=new Float64Array(n),uvV=new Float64Array(n);for(let i=0;i<n;i++){uvU[i]=a.uv[U](i);uvV[i]=a.uv[V](i);}yield;
 const parent=new Int32Array(n);for(let i=0;i<n;i++)parent[i]=i;const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;},perU=[],perV=[];
 yield* each(ix.length,12288,(i0,i1)=>{for(let i=i0;i<i1;i+=3){
  const p=ix[i],q=ix[i+1],r=ix[i+2],root=find(p);parent[find(q)]=root;parent[find(r)]=root;if(i%21)continue;
  const u1=uvU[q]-uvU[p],v1=uvV[q]-uvV[p],u2=uvU[r]-uvU[p],v2=uvV[r]-uvV[p],det=u1*v2-u2*v1;if(Math.abs(det)<1e-12)continue;
  let du=0,dv=0;for(let k=0;k<3;k++){const e1=P[q*3+k]-P[p*3+k],e2=P[r*3+k]-P[p*3+k];du+=((e1*v2-e2*v1)/det)**2;dv+=((e2*u1-e1*u2)/det)**2;}perU.push(Math.sqrt(du));perV.push(Math.sqrt(dv));
 }});
 // Hand-laid locks lie flush in layers: keep them one mass, not a pile of tiles.
 const drawn=!!geometry.userData.nativeLookHair,tilt=drawn?.22:.45,spread=drawn?.45:1;
 // the cards in the order of their first points, and in each its points in order
 const card=new Int32Array(n).fill(-1),of=new Int32Array(n),many=[];for(let i=0;i<n;i++){const k=find(i);if(card[k]<0){card[k]=many.length;many.push(0);}many[of[i]=card[k]]++;}
 const from=new Int32Array(many.length+1);for(let c=0;c<many.length;c++)from[c+1]=from[c]+many[c];const put=from.slice(),row=new Int32Array(n);for(let i=0;i<n;i++)row[put[of[i]]++]=i;yield;
 const mass=new Int8Array(n*4),lay=new Uint8Array(n*4),ends=new Float64Array(6);
 let left=2048;for(let c=0;c<many.length;c++){if(left<0){yield;left=2048;}left-=many[c];
  const s0=from[c],s1=from[c+1];let lo=9,hi=-9;for(let s=s0;s<s1;s++){const v=uvV[row[s]];if(v<lo)lo=v;if(v>hi)hi=v;}
  const range=hi-lo||1e-6;ends.fill(0);for(let s=s0;s<s1;s++){const i=row[s],t=(uvV[i]-lo)/range,e=t<.12?0:t>.88?3:-1;if(e>=0){ends[e]+=P[i*3+1];ends[e+1]+=gap[i];ends[e+2]++;}}
  for(const e of[0,3])if(ends[e+2]){ends[e]/=ends[e+2];ends[e+1]/=ends[e+2];}
  // The root is the end on the skin; failing that, hair hangs from its top.
  const flip=Math.abs(ends[1]-ends[4])>.02?ends[1]>ends[4]:ends[0]<ends[3],h=Math.sin((c+1)*127.1)*43758.5453,hash=h-Math.floor(h);
  const lash=s1-s0<400&&eyes.some(e=>{for(let s=s0;s<s1;s++){const j=row[s]*3;if(Math.hypot(P[j]-e[0],P[j+1]-e[1],P[j+2]-e[2])>=.058)return false;}return true;})?255:0;
  for(let s=s0;s<s1;s++){
   const i=row[s],o=i*4,j=i*3;let t=(uvV[i]-lo)/range;if(flip)t=1-t;
   // A crest is one closed roll of hair: both sides grow from its underside.
   if(along==='u')t=.5+.5*Math.sin(a.uv.getX(i)*Math.PI*2);
   const x=a.normal.getX(i),y=a.normal.getY(i),z=a.normal.getZ(i),side=x*outward[j]+y*outward[j+1]+z*outward[j+2]<0?-tilt:tilt,vx=outward[j]*.70+x*side,vy=outward[j+1]*.70+y*side,vz=outward[j+2]*.70+z*side,l=Math.sqrt(vx*vx+vy*vy+vz*vz)||1;
   mass[o]=Math.round(vx/l*127);mass[o+1]=Math.round(vy/l*127);mass[o+2]=Math.round(vz/l*127);mass[o+3]=Math.round((hash*2-1)*spread*127);lay[o]=Math.round(clamp(t,0,1)*255);lay[o+1]=Math.round((along==='u'?clamp(.30+.85*t,0,1):drawn?.45+.55*deep[i]:deep[i])*255);lay[o+2]=lash;
  }
 }
 geometry.setAttribute('hairMass',new THREE.BufferAttribute(mass,4,true));geometry.setAttribute('hairLay',new THREE.BufferAttribute(lay,4,true));
 const report={vertices:n,cards:many.length,metresPerU:median(perU),metresPerV:median(perV)};prepared.set(geometry,report);return report;
}
const FRAGMENT_PARS=`uniform sampler2D hhStrands;uniform vec2 hhGrain,hhMapSize;uniform vec2 hhWater;uniform float hcDetail,hhGloss;varying vec4 hhMass;varying vec3 hhLay;
#ifdef HH_PALE
uniform float hhCalm;uniform vec3 hhTip,hhBounce;
#endif
`;
const ALPHA=`#ifdef USE_MAP
 {
  // Averaged-down strands lose cover with distance; give it back, then keep
  // each edge about one pixel soft.
  vec2 dx=dFdx(vMapUv)*hhMapSize,dy=dFdy(vMapUv)*hhMapSize;float hhMip=max(0.0,.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.0e-8)));
  float hhA=diffuseColor.a*(1.0+.28*min(hhMip,5.0)),hhEdge=max(fwidth(hhA),.02);diffuseColor.a=clamp(mix(hhA,(hhA-.42)/hhEdge+.5,.55),0.0,1.0);
 }
#endif
#include <alphatest_fragment>`;
const SURFACE=`
 vec2 hhUv=vMapUv*hhGrain,hhDx=dFdx(hhUv),hhDy=dFdy(hhUv);float hhPx=max(length(hhDx),length(hhDy)),hhShow=1.0-smoothstep(.05,.30,hhPx);
 vec4 hhFine=vec4(.5,.5,.47,.5),hhLock=vec4(.5,.5,.47,.5);
 if(hcDetail>.5){hhLock=texture2D(hhStrands,hhUv*vec2(.27,.30)+hhMass.w*.37);if(hhShow>.01)hhFine=mix(hhFine,texture2D(hhStrands,hhUv+hhMass.w*.61),hhShow);}
 float hhDepth=smoothstep(0.0,1.0,hhLay.y),hhTone=(hhFine.b-.47)*1.55+(hhLock.b-.47)*1.15+hhMass.w*.22;
 #ifdef HH_PALE
 // White hair scatters light from strand to strand: the gaps between them never go as dark as in black hair.
 hhTone*=1.0-.55*hhCalm;hhDepth=mix(hhDepth,1.0,.45*hhCalm);
 #ifdef USE_MAP
 diffuseColor.rgb*=pow(max(texture2D(map,vMapUv).g,.03)/.40,-.62*hhCalm);
 #endif
 // and it shades to silver towards the points, a little earlier in some locks than in others.
 diffuseColor.rgb*=mix(vec3(1.0),hhTip,smoothstep(.38,1.0,hhLay.x+hhMass.w*.16));
 #endif
 // Roots sit in shade, tips bleach a little; the hue stays the chosen one.
 float hhShade=mix(.42,1.12,hhDepth)*mix(.74,1.14,smoothstep(0.0,.55,hhLay.x));
 #ifdef HH_PALE
 hhShade=mix(hhShade,.72+.34*hhDepth,.8*hhCalm);
 #endif
 diffuseColor.rgb*=exp2(hhTone*vec3(1.0,1.10,1.22))*hhShade*1.22;
 diffuseColor.rgb+=vec3(.0062,.0052,.0045)*hhShade;
 // Lashes are dark on a horse of any colour.
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.015,.011),step(.5,hhLay.z));
`;
/** Lay the hair shading over a lit material, after any dye hooks already on it. */
export function applyHorseHairSurface({THREE,material,mesh,body,frame,bodyRest,gloss=1,eyes,along='v',pale=null}={}){
 if(!THREE||!material||material.customProgramCacheKey().includes(HORSE_HAIR_SURFACE_VERSION))return false;const report=prepareHorseHairSurface({THREE,mesh,body,frame,bodyRest,eyes,along});if(!report)return false;
 const image=material.map?.image,raw=!material.map,drawn=!!mesh.geometry.userData.nativeLookHair,uniforms={hhStrands:{value:horseCoatPictures(THREE).strands},hhGrain:{value:new THREE.Vector2(clamp(report.metresPerU/.085,.5,60),clamp(report.metresPerV/.42,.2,30))},hhMapSize:{value:new THREE.Vector2(image?.width||1024,image?.height||1024)},hhGloss:{value:gloss},hhWater:{value:new THREE.Vector2()},hcDetail:horseCoatDetail,...(pale?{hhCalm:{value:pale.calm??1},hhTip:{value:new THREE.Color().fromArray(pale.tip||[1,1,1])},hhBounce:{value:new THREE.Vector3().fromArray(pale.bounce||[1,1,1])}}:{})};
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const hook=function(shader,...rest){
  previous?.call(this,shader,...rest);Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='attribute vec4 hairMass,hairLay;varying vec4 hhMass;varying vec3 hhLay;'+(raw?'varying vec2 hhRaw;':'')+'\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=hairMass.xyz;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nhhMass=hairMass;hhLay=hairLay.xyz;'+(raw?'hhRaw=uv;':''));
  const coord=(raw?'hhRaw':'vMapUv')+(along==='u'?'.yx':''),surface=SURFACE.replace('vMapUv*hhGrain',coord+(along==='u'?'*hhGrain.xy':'*hhGrain')),across=along==='u'?'tbn[1]':'tbn[0]';
  shader.fragmentShader=(pale?'#define HH_PALE\n':'')+(raw?'varying vec2 hhRaw;\n':'')+FRAGMENT_PARS+shader.fragmentShader
   .replace('#include <alphatest_fragment>',ALPHA)
   .replace('#include <roughnessmap_fragment>',surface+`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor-(hhFine.a-.5)*.16-(hhLock.b-.47)*.22,.24,.95);
 // Water (x) makes it dark and sleek, lather (y) sits on it in tufts.
 if(hhWater.x+hhWater.y>.002){diffuseColor.rgb*=1.0-.42*hhWater.x;roughnessFactor=mix(roughnessFactor,.26,hhWater.x*.8);float f=smoothstep(1.12-hhWater.y*.52,1.34-hhWater.y*.52,hhFine.a*.6+hhLock.b*.7)*(1.0-smoothstep(.55,.95,hhLay.x));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.455,.475),f*.7);}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {
  // Both faces of a card belong to one mass of hair: do not flip the back.
  normal=normalize(vNormal);${drawn?'\n  // Hair seen from behind still shows its near side, not a mirror of the sky.\n  {vec3 hhEye=normalize(vViewPosition);normal=normalize(normal+hhEye*max(0.0,.16-dot(normal,hhEye)));}':''}
  #ifdef USE_ANISOTROPY
   vec3 hhAcross=normalize(${across}-normal*dot(${across},normal)+vec3(1.0e-6)),hhDown=normalize(cross(normal,hhAcross));
   // Strands stand proud of each other and rise and dip, which breaks the
   // shine into the ragged band real hair shows.
   normal=normalize(normal+hhAcross*((hhFine.r-.502)*1.25+(hhLock.r-.502)*.95)+hhDown*((hhFine.g-.502)*.55+(hhLock.b-.47)*.50+hhMass.w*.10));
   tbn=mat3(normalize(cross(hhDown,normal)),hhDown,normal);
  #endif
 }`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 {
  // Coloured inner shine plus light through the thin outer strands.
  #if NUM_DIR_LIGHTS>0
   vec3 hhV=normalize(vViewPosition),hhL=directionalLights[0].direction,hhC=directionalLights[0].color;float hhThrough=pow(saturate(dot(-hhL,hhV)),5.0)*hhDepth*(1.0-saturate(dot(normal,hhV)));
   reflectedLight.directDiffuse+=hhC*material.diffuseColor*hhThrough*.55*hhGloss;
  #endif
  float hhInside=mix(.55,1.0,hhDepth);reflectedLight.indirectDiffuse*=hhInside;reflectedLight.indirectSpecular*=hhInside*hhInside;
  #ifdef HH_PALE
  reflectedLight.indirectDiffuse*=hhBounce;
  {vec3 hhSky=reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(.001));reflectedLight.indirectDiffuse=mix(hhSky,vec3(dot(hhSky,vec3(.2126,.7152,.0722))),.62)*material.diffuseColor;}
  #if NUM_DIR_LIGHTS>0
  {vec3 hhSun=max(dot(normal,hhL),0.0)*hhC*material.diffuseColor*RECIPROCAL_PI;reflectedLight.directDiffuse+=max(hhSun-reflectedLight.directDiffuse,vec3(0.0))*.26;}
  #endif
  #endif
${drawn?'  // The sky does not shine into hair that hangs in the shade, and dark hair does not turn it white.\n  {vec3 hhD=material.diffuseColor;float hhTop=max(hhD.r,max(hhD.g,hhD.b));reflectedLight.indirectSpecular*=mix(vec3(1.0),hhD/max(hhTop,.004),.4)*mix(.18,1.0,smoothstep(-.5,.45,dot(normal,viewMatrix[1].xyz)))*mix(.55,1.0,smoothstep(.01,.16,hhTop));reflectedLight.directSpecular*=mix(.62,1.0,smoothstep(.01,.16,hhTop));}\n':''} }`);
 };
 material.onBeforeCompile=hook;material.customProgramCacheKey=()=>key+'|'+HORSE_HAIR_SURFACE_VERSION+(along==='u'?'-u':'')+(raw?'-raw':'')+(drawn?'-drawn':'')+(pale?'-pale':'');material.hairWater=uniforms.hhWater;material.userData.horseHairSurface=HORSE_HAIR_SURFACE_VERSION;material.needsUpdate=true;return report;
}
