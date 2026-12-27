/* Mane, tail, forelock and feather on any hair-card or lock mesh.
 * Card UVs only need to run root to tip along V. For each card this finds its
 * root end, how deep it lies in the hair, and a normal for the whole mass, so
 * flat cards light as one body of hair. The shader adds single strands, locks,
 * a broken two-part shine across the strands and light coming through thin
 * edges, and keeps cut-out strands from thinning away far off. Every dye that
 * ran earlier keeps its hue. */
import {horseCoatPictures,horseCoatDetail} from './horse-coat-surface.js?v=coat-surface-1';
export const HORSE_HAIR_SURFACE_VERSION='hair-surface-1';
const prepared=new WeakMap(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function restOf(THREE,mesh,frame){
 const m=new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(mesh.matrixWorld),a=mesh.geometry.attributes.position,out=new Float32Array(a.count*3),p=new THREE.Vector3();
 for(let i=0;i<a.count;i++){if(mesh.isSkinnedMesh)mesh.getVertexPosition(i,p);else p.fromBufferAttribute(a,i);p.applyMatrix4(m).toArray(out,i*3);}return out;
}
const median=list=>list.length?list.sort((p,q)=>p-q)[list.length>>1]:1;
export function prepareHorseHairSurface({THREE,mesh,body,frame,bodyRest,eyes=[],along='v'}={}){
 const geometry=mesh?.geometry,a=geometry?.attributes;if(!THREE||!a?.uv||!a.normal||!geometry.index||!frame)return null;if(prepared.has(geometry))return prepared.get(geometry);
 const V=along==='u'?'getX':'getY',U=along==='u'?'getY':'getX',n=a.position.count,P=restOf(THREE,mesh,frame),B=bodyRest?.array||(body?restOf(THREE,body,frame):new Float32Array(0)),BN=body?.geometry.attributes.normal.array,ix=geometry.index.array;
 const cell=.04,grid=new Map(),key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+z+512,at=v=>Math.floor(v/cell);
 for(let i=0;i<B.length;i+=3){const k=key(at(B[i]),at(B[i+1]),at(B[i+2]));if(grid.has(k))grid.get(k).push(i);else grid.set(k,[i]);}
 // Away from the body hair is a hanging column (a tail): use its own axis.
 const slices=new Map(),slice=i=>Math.floor(P[i*3+1]/.05)+(P[i*3+2]<0?1e4:0);for(let i=0;i<n;i++){const s=slice(i),q=slices.get(s)||[0,0,0];q[0]+=P[i*3];q[1]+=P[i*3+2];q[2]++;slices.set(s,q);}
 const gap=new Float32Array(n).fill(.08),deep=new Float32Array(n),outward=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const j=i*3,x=P[j],y=P[j+1],z=P[j+2],cx=at(x),cy=at(y),cz=at(z);let d=.0036,b=-1;
  for(let r=-1;r<=1;r++)for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){const c=grid.get(key(cx+p,cy+q,cz+r));if(c)for(const v of c){const e=(B[v]-x)**2+(B[v+1]-y)**2+(B[v+2]-z)**2;if(e<d){d=e;b=v;}}}
  const s=slices.get(slice(i)),ox=x-s[0]/s[2],oz=z-s[1]/s[2],l=Math.hypot(ox,oz)||1e-6;let nx=ox/l,ny=.12,nz=oz/l;deep[i]=clamp(l/.05,0,1);
  if(b>=0){const m=Math.sqrt(d),w=clamp((.055-m)/.03,0,1);gap[i]=m;deep[i]=deep[i]*(1-w)+clamp(m/.030,0,1)*w;nx=nx*(1-w)+BN[b]*w;ny=ny*(1-w)+BN[b+1]*w;nz=nz*(1-w)+BN[b+2]*w;}
  outward[j]=nx;outward[j+1]=ny;outward[j+2]=nz;
 }
 if(!mesh.isSkinnedMesh){
  // Rigid locks keep their normals in their own bone's frame.
  const turn=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(mesh.matrixWorld))).invert(),v=new THREE.Vector3();
  for(let i=0;i<n;i++)v.fromArray(outward,i*3).applyQuaternion(turn).toArray(outward,i*3);
 }
 const parent=Int32Array.from({length:n},(_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;},perU=[],perV=[];
 for(let i=0;i<ix.length;i+=3){
  const p=ix[i],q=ix[i+1],r=ix[i+2],root=find(p);parent[find(q)]=root;parent[find(r)]=root;if(i%21)continue;
  const u1=a.uv[U](q)-a.uv[U](p),v1=a.uv[V](q)-a.uv[V](p),u2=a.uv[U](r)-a.uv[U](p),v2=a.uv[V](r)-a.uv[V](p),det=u1*v2-u2*v1;if(Math.abs(det)<1e-12)continue;
  let du=0,dv=0;for(let k=0;k<3;k++){const e1=P[q*3+k]-P[p*3+k],e2=P[r*3+k]-P[p*3+k];du+=((e1*v2-e2*v1)/det)**2;dv+=((e2*u1-e1*u2)/det)**2;}perU.push(Math.sqrt(du));perV.push(Math.sqrt(dv));
 }
 // Hand-laid locks lie flush in layers: keep them one mass, not a pile of tiles.
 const drawn=!!geometry.userData.nativeLookHair,tilt=drawn?.22:.45,spread=drawn?.45:1;
 const cards=new Map();for(let i=0;i<n;i++){const k=find(i);if(cards.has(k))cards.get(k).push(i);else cards.set(k,[i]);}
 const mass=new Int8Array(n*4),lay=new Uint8Array(n*4);let number=1;
 for(const ids of cards.values()){
  let lo=9,hi=-9;for(const i of ids){const v=a.uv[V](i);lo=Math.min(lo,v);hi=Math.max(hi,v);}
  const range=hi-lo||1e-6,ends=[[0,0,0],[0,0,0]];for(const i of ids){const t=(a.uv[V](i)-lo)/range,e=t<.12?ends[0]:t>.88?ends[1]:null;if(e){e[0]+=P[i*3+1];e[1]+=gap[i];e[2]++;}}
  for(const e of ends)if(e[2]){e[0]/=e[2];e[1]/=e[2];}
  // The root is the end on the skin; failing that, hair hangs from its top.
  const flip=Math.abs(ends[0][1]-ends[1][1])>.02?ends[0][1]>ends[1][1]:ends[0][0]<ends[1][0],h=Math.sin(number++*127.1)*43758.5453,hash=h-Math.floor(h);
  const lash=ids.length<400&&eyes.some(e=>ids.every(i=>Math.hypot(P[i*3]-e[0],P[i*3+1]-e[1],P[i*3+2]-e[2])<.058))?255:0;
  for(const i of ids){
   let t=(a.uv[V](i)-lo)/range;if(flip)t=1-t;
   // A crest is one closed roll of hair: both sides grow from its underside.
   if(along==='u')t=.5+.5*Math.sin(a.uv.getX(i)*Math.PI*2);const o=i*4,j=i*3,c=[a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i)],side=c[0]*outward[j]+c[1]*outward[j+1]+c[2]*outward[j+2]<0?-tilt:tilt,v=[0,1,2].map(k=>outward[j+k]*.70+c[k]*side),l=Math.hypot(...v)||1;
   for(let k=0;k<3;k++)mass[o+k]=Math.round(v[k]/l*127);mass[o+3]=Math.round((hash*2-1)*spread*127);lay[o]=Math.round(clamp(t,0,1)*255);lay[o+1]=Math.round((along==='u'?clamp(.30+.85*t,0,1):drawn?.45+.55*deep[i]:deep[i])*255);lay[o+2]=lash;
  }
 }
 geometry.setAttribute('hairMass',new THREE.BufferAttribute(mass,4,true));geometry.setAttribute('hairLay',new THREE.BufferAttribute(lay,4,true));
 const report={vertices:n,cards:cards.size,metresPerU:median(perU),metresPerV:median(perV)};prepared.set(geometry,report);return report;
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
