/* Surface finish for the approved native equines. Run on private actor materials,
 * before fantasy artwork or saved dyes are applied. Source textures, UVs, rig,
 * original position/normal/UV/skin arrays and tack materials remain unchanged.
 * A cached rest-position appearance attribute anchors short coat fibers. */
import {applyHorseCoatSurface,naturalPointStrength,HORSE_COAT_LOOK} from './horse-coat-surface.js?v=coat-surface-1';
import {applyHorseEyeSurface} from './horse-eye-surface.js?v=eye-surface-1';
import {applyHorseHairSurface} from './horse-hair-surface.js?v=hair-surface-1';
export const NATIVE_HORSE_MATERIAL_VERSION='native-surface-8';
export const NATIVE_HORSE_MATERIAL_FINISH=Object.freeze({
 body:Object.freeze({roughness:.52,specularIntensity:.72,envMapIntensity:.58,metalness:0,sheen:.12,sheenRoughness:.62,sheenColor:'#f0e7d8',anisotropy:.60}),
 hair:Object.freeze({roughness:.46,specularIntensity:.62,envMapIntensity:.48,metalness:0,anisotropy:.82,alphaCutoff:.18,darkLift:.26}),
 eye:Object.freeze({roughness:.42,specularIntensity:.25,envMapIntensity:.38,metalness:0,clearcoat:1,clearcoatRoughness:.045,color:'#6a4a2e'}),
});
// A shared neutral atlas separates painted anatomy from coat pigment. Lift its
// middle shadows, not near-black nostrils/hooves, and compress the deepest coat
// contrast. Source atlas pixels stay unchanged. Draft legs also use one cached
// appearance scalar; neither treatment needs per-frame CPU work or a new texture.
export const NATIVE_COAT_SHADING=Object.freeze({exponent:.72,maxGain:1.55,skinStart:.018,skinEnd:.085});
// Area-weighted pivots measured from the unchanged neutral atlas on the three
// draft leg skins. Compress around their mean, instead of simply brightening a
// groove. Max delta is in linear light; pigment is still applied afterward.
export const NATIVE_LEG_COAT_SHADING=Object.freeze({strength:.42,maxDelta:.055,foreMean:.2722,hindMean:.3831});
export const NATIVE_COAT_REALISM=Object.freeze({tonePivot:.46,toneStrength:.24,maxToneDelta:.07,fiberHeightM:.000025,roughnessVariation:.10});
const draftLegCoatMasks=new WeakMap(),coatRestPositions=new WeakMap();
function prepareCoatRestPosition(THREE,rig,mesh){
 const geometry=mesh.geometry,a=geometry?.attributes;
 if(!mesh.isSkinnedMesh||mesh!==rig.skin||a?.position?.count!==16159||!a.skinIndex||!a.skinWeight||mesh.skeleton?.bones.length!==677)return null;
 if(coatRestPositions.has(geometry))return coatRestPositions.get(geometry);
 // The first private instance still has the prepared source rest pose. Share
 // only immutable appearance data, never the actor's animated state.
 rig.scene.updateWorldMatrix(true,false);rig.scene.updateMatrixWorld(true);mesh.skeleton.update();
 const toRest=new THREE.Matrix4().copy(rig.scene.matrixWorld).invert().multiply(mesh.matrixWorld),point=new THREE.Vector3(),values=new Float32Array(a.position.count*3);
 for(let i=0;i<a.position.count;i++){
  mesh.getVertexPosition(i,point).applyMatrix4(toRest);
  if(!Number.isFinite(point.x+point.y+point.z))return null;
  point.toArray(values,i*3);
 }
 const attribute=new THREE.BufferAttribute(values,3);geometry.setAttribute('nativeCoatRest',attribute);
 const report={vertices:a.position.count,attribute};coatRestPositions.set(geometry,report);return report;
}
const c2=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*t*(t*(6*t-15)+10);};
function draftLegCoatMask(THREE,rig,mesh){
 if(!rig.profile.nativeRoster||!['percheron','shire','clyde'].includes(rig.profile.nativeVariant?.id)||mesh!==rig.skin)return null;
 const geometry=mesh.geometry,attrs=geometry?.attributes,bones=mesh.skeleton?.bones;
 if(attrs?.position?.count!==16159||attrs.skinIndex?.itemSize!==4||attrs.skinWeight?.itemSize!==4||bones?.length!==677)return null;
 if(draftLegCoatMasks.has(geometry))return draftLegCoatMasks.get(geometry);
 // Cached prepared geometry is shared by instances. Add only this appearance
 // scalar once, before the first animation; positions/normals/UV/skin stay exact.
 const roles=bones.map(b=>/^(fingers_|hand_|wrist_|elbow_|lowerarm_|upperarm_)/.test(b.name)?1:/^(toes_|foot_|ankle_|knee_|lowerleg_|upperleg_)/.test(b.name)?-1:0);
 if(!roles.includes(1)||!roles.includes(-1))return null;
 rig.scene.updateWorldMatrix(true,false);rig.scene.updateMatrixWorld(true);mesh.skeleton.update();
 const toSource=new THREE.Matrix4().copy(rig.scene.matrixWorld).invert().multiply(mesh.matrixWorld),point=new THREE.Vector3(),values=new Float32Array(attrs.position.count);
 let foreVertices=0,hindVertices=0;
 for(let i=0;i<values.length;i++){
  let fore=0,hind=0;
  for(let j=0;j<4;j++){const role=roles[attrs.skinIndex.getComponent(i,j)],weight=attrs.skinWeight.getComponent(i,j);if(role===1)fore+=weight;else if(role===-1)hind+=weight;}
  if(fore<=.10&&hind<=.10)continue;
  mesh.getVertexPosition(i,point).applyMatrix4(toSource);
  const low=c2(.30,.43,point.y),f=c2(.10,.72,fore)*low*(1-c2(.98,1.18,point.y)),h=c2(.10,.72,hind)*low*(1-c2(1.08,1.35,point.y));
  values[i]=f>=h?f:-h;if(f>.01)foreVertices++;if(h>.01)hindVertices++;
 }
 geometry.setAttribute('nativeLegCoat',new THREE.BufferAttribute(values,1));
 const report={version:1,foreVertices,hindVertices,vertices:foreVertices+hindVertices};draftLegCoatMasks.set(geometry,report);return report;
}
function softenNativeCoat(material,neutral,legMask){
 if(!neutral?.isTexture)return false;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
 const {exponent,maxGain,skinStart,skinEnd}=NATIVE_COAT_SHADING;
 material.onBeforeCompile=function(shader){
  previous?.call(this,shader);
  shader.uniforms.nativeCoatNeutral={value:neutral};
  if(legMask){
   shader.vertexShader='attribute float nativeLegCoat;varying float ncLegMask;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nncLegMask=nativeLegCoat;');
   shader.fragmentShader='varying float ncLegMask;\n'+shader.fragmentShader;
  }
  shader.fragmentShader='uniform sampler2D nativeCoatNeutral;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
#ifdef USE_MAP
 // Apply before map sampling and before saved color/markings. Their existing
 // factory can keep its map-fragment seam and paint white markings afterward.
 float ncL=clamp(dot(texture2D(nativeCoatNeutral,vMapUv).rgb,vec3(.2126,.7152,.0722)),0.0,1.0);
 float ncGain=min(${maxGain.toFixed(4)},pow(max(ncL,.0001),${exponent.toFixed(4)})/max(ncL,.0001));
 float ncSkin=smoothstep(${skinStart.toFixed(4)},${skinEnd.toFixed(4)},ncL);
 float ncSoft=ncL*mix(1.0,ncGain,ncSkin);
 // Compress both painted highlights and dark grooves around a measured middle
 // reflectance. Black skin/hooves remain protected; authored pigment and saved
 // white markings still run afterward. The reviewed draft-leg treatment stays
 // intact at full leg influence instead of stacking two contrast corrections.
 float ncTone=clamp((${NATIVE_COAT_REALISM.tonePivot.toFixed(4)}-ncSoft)*${NATIVE_COAT_REALISM.toneStrength.toFixed(4)},-${NATIVE_COAT_REALISM.maxToneDelta.toFixed(4)},${NATIVE_COAT_REALISM.maxToneDelta.toFixed(4)});
 ncSoft+=ncTone*ncSkin*${legMask?'(1.0-abs(ncLegMask))':'1.0'};
 ${legMask?`// Signed original leg skin ownership: positive fore, negative hind.
 float ncPivot=mix(${NATIVE_LEG_COAT_SHADING.hindMean.toFixed(4)},${NATIVE_LEG_COAT_SHADING.foreMean.toFixed(4)},step(0.0,ncLegMask));
 float ncDelta=clamp((ncPivot-ncSoft)*${NATIVE_LEG_COAT_SHADING.strength.toFixed(4)},-${NATIVE_LEG_COAT_SHADING.maxDelta.toFixed(4)},${NATIVE_LEG_COAT_SHADING.maxDelta.toFixed(4)});
 ncSoft+=ncDelta*abs(ncLegMask)*ncSkin;`:''}
 diffuseColor.rgb*=ncL>.0001?ncSoft/ncL:1.0;
#endif
#include <map_fragment>`);
 };
 material.customProgramCacheKey=()=>previousKey+'|native-coat-satin-4'+(legMask?'|native-leg-coat-1':'');
 return true;
}
export function nativeHorseMaterialRole(material){
 return material?.name==='M_Body'?'body':material?.name==='M_Hair'?'hair':material?.name==='M_Eye'?'eye':null;
}
export function applyNativeHorseMaterials({THREE,rig,enabled=true}={}){
 if(!enabled||!THREE||!rig?.profile?.nativeBreed||rig.profile.nativeKind!=='horse'||rig.profile.nativeDragon||rig.profile.dragonLook||!rig.scene)return null;
 // The asset cache and every other horse share source maps and geometry, but
 // must never share a mutable material treatment.
 const owned=new Set(rig.materials||[]),seen=new Set(),counts={body:0,hair:0,eye:0,softCoat:0,legCoatVertices:0,coatFiberVertices:0};
 rig.scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(!owned.has(material)||seen.has(material))continue;seen.add(material);
   const role=nativeHorseMaterialRole(material);if(!role||!material.isMeshPhysicalMaterial)continue;
   counts[role]++;if(material.userData.nativeHorseSurfaceVersion===NATIVE_HORSE_MATERIAL_VERSION)continue;
   const finish=NATIVE_HORSE_MATERIAL_FINISH[role];
   material.roughness=finish.roughness;material.specularIntensity=finish.specularIntensity;
   material.envMapIntensity=finish.envMapIntensity;material.metalness=finish.metalness;
   if(role==='body'){
    material.sheen=finish.sheen;material.sheenRoughness=finish.sheenRoughness;material.sheenColor.set(finish.sheenColor);
    material.anisotropy=finish.anisotropy;
    // Roster and saved aliases (including Belgian) already share the neutral
    // atlas. Raw colored originals retain pigment and receive the PBR finish.
    const legMask=rig.nativeNeutralCoat?draftLegCoatMask(THREE,rig,mesh):null;
    if(legMask)counts.legCoatVertices=legMask.vertices;
    if(softenNativeCoat(material,rig.nativeNeutralCoat,legMask))counts.softCoat++;
    // A hand-shaped breed brings its own muscle relief, coat depth and gloss.
    const look=rig.profile.nativeLook;if(look){const f=look.finish;for(const k of ['roughness','specularIntensity','envMapIntensity','sheen','metalness','clearcoat','clearcoatRoughness'])if(Number.isFinite(f[k]))material[k]=f[k];}
    const rest=prepareCoatRestPosition(THREE,rig,mesh);
    if(rest&&(rig.horseCoat=applyHorseCoatSurface({THREE,material,geometry:mesh.geometry,rest:rest.attribute,eyes:eyeCentres(THREE,rig),look:look?{painted:true,muscle:0,dust:.12,soft:0,fiber:look.finish.fiber??.8,...(look.finish.bounce?{bounce:look.finish.bounce}:{})}:{}})))counts.coatFiberVertices+=rest.vertices;
   }else if(role==='hair'){
    // Lift only naturally dark source pigment, without flattening the hair map.
    // Saved mane/tail dyes run later and keep their exact selected colors.
    const luminance=material.color.r*.2126+material.color.g*.7152+material.color.b*.0722;
    material.color.multiplyScalar(1+finish.darkLift*(1-Math.min(1,Math.max(0,luminance)/.25)));
    material.anisotropy=finish.anisotropy;
    if(material.alphaTest>0){material.alphaTest=Math.min(material.alphaTest,finish.alphaCutoff);material.alphaToCoverage=true;}
   }else if(role==='eye'){
    // The shared atlas is a silver-blue iris that reads as a brown swirl when
    // tinted. Draw a horse's own eye instead: iris fibres, level pupil, tears.
    material.color.set(finish.color);material.clearcoat=finish.clearcoat;material.clearcoatRoughness=finish.clearcoatRoughness;
    applyHorseEyeSurface({THREE,material,geometry:mesh.geometry,calm:!!rig.profile?.nativeLook});
   }
   // Surface properties survive clone(). The coat hook chains prior artwork
   // and is itself chained by saved-color/marking customization.
   material.userData.nativeHorseSurfaceVersion=NATIVE_HORSE_MATERIAL_VERSION;material.needsUpdate=true;
  }
 });
 const summary={version:NATIVE_HORSE_MATERIAL_VERSION,...counts};rig.nativeMaterialPolish=summary;return summary;
}
/** Centres of both eyeballs on the resting horse, for the dark bare lid skin. */
function eyeCentres(THREE,rig){
 const out=[];rig.scene.traverse(mesh=>{if(!mesh.isSkinnedMesh||nativeHorseMaterialRole(Array.isArray(mesh.material)?mesh.material[0]:mesh.material)!=='eye')return;
  const p=new THREE.Vector3(),toRest=new THREE.Matrix4().copy(rig.scene.matrixWorld).invert().multiply(mesh.matrixWorld),sum=[[0,0,0,0],[0,0,0,0]];
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,p).applyMatrix4(toRest);const s=sum[p.x>-.05?1:0];s[0]+=p.x;s[1]+=p.y;s[2]+=p.z;s[3]++;}
  for(const s of sum)if(s[3])out.push([s[0]/s[3],s[1]/s[3],s[2]/s[3]]);});
 return out;
}
/** Second pass, once fantasy artwork and grooms own their materials: every hair
 * mesh gets strand shading, and artwork that replaced the coat gets hair again. */
export function finishNativeHorseSurfaces({THREE,rig,enabled=true}={}){
 if(!enabled||!THREE||!rig?.nativeMaterialPolish||!rig.skin)return null;
 const rest=rig.skin.geometry.attributes.nativeCoatRest,fantasy=rig.fantasyAppearance;let hair=0;
 if(rest&&fantasy&&!fantasy.dragon)applyHorseCoatSurface({THREE,material:rig.skin.material,geometry:rig.skin.geometry,rest,look:{dust:.10,dapple:.03,soft:0}});
 rig.scene.updateMatrixWorld(true);const eyes=eyeCentres(THREE,rig);
 rig.scene.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||mesh===rig.skin||mesh.geometry.attributes.position.count!==rig.profile.hairVertexCount&&!mesh.userData.nativeEquestrianGroom&&!mesh.userData.nativeFjordCrest)return;
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(finishNativeHairMesh({THREE,rig,mesh,material,rest,eyes}))hair++;
 });
 return {hair};
}
export function finishNativeHairMesh({THREE,rig,scene=rig?.scene,skin=rig?.skin,mesh,material=mesh?.material,rest=skin?.geometry.attributes.nativeCoatRest,eyes}={}){
 if(!rest||!material?.isMeshPhysicalMaterial)return false;const finish=NATIVE_HORSE_MATERIAL_FINISH.hair;
 material.roughness=Math.min(material.roughness,finish.roughness+.06);material.specularIntensity=finish.specularIntensity;material.envMapIntensity=finish.envMapIntensity;material.anisotropy=finish.anisotropy;
 const pale=mesh.geometry.userData.nativeLookHair&&rig?.profile?.nativeLook?.finish?.pale||null;if(pale?.roughness)material.roughness=pale.roughness;if(pale?.env)material.envMapIntensity=pale.env;
 return !!applyHorseHairSurface({THREE,material,mesh,body:skin,frame:scene,bodyRest:rest,eyes,pale,along:mesh.userData.nativeFjordCrest?'u':'v'});
}
/** Called with the horse's current colours whenever they change. */
export function setNativeHorsePoints({THREE,rig,body,mane,mark}={}){
 const u=rig?.horseCoat?.uniforms;if(!u||!body||!mane)return 0;const on=rig.fantasyAppearance||mark==='points'||rig.profile?.nativeLook&&!rig.nativeCustomization?.neutral?0:naturalPointStrength(THREE,body,mane)*.92;
 u.hcDapple.value=mark==='dapple'?.13:HORSE_COAT_LOOK.dapple;u.hcPoints.value=on;u.hcPointColor.value.set(mane).lerp(new THREE.Color('#1b1410'),.5);return on;
}
