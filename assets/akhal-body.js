/* The Akhal-Teke body that may be sold: "Akhal-Teke Stallion - Rigged & Animated 3D Model" by Animal Animator
 * (animalanimator.com), CC BY 4.0, generated with AI; changed by tools/akhal, see models/akhal/ATTRIBUTION.md.
 *
 * It enters the game as one more "native" horse, so the player, the tack and the camera treat it like the others. What
 * is different about it (its bones, its contacts, its coat) is said here and nowhere else. Its measures are taken from
 * the model as it stands, not written down, so a reshaped body with the same bones fits without a change here.
 * Metres, +Z forward, +Y up; the left of the horse is +X and its bones end in L. */
import {applyHorseCoatSurface} from './horse-coat-surface.js?v=coat-surface-1';
import {applyHorseEyeSurface} from './horse-eye-surface.js?v=eye-surface-1';
import {AKHAL_BODY_ON,AKHAL_BODY_KEYS} from './akhal-switch.js?v=akhal-1';
import {createAkhalTackModes,createAkhalRiderBridge} from './akhal-rider.js?v=akhal-1';
import {createAkhalWings} from './akhal-wings.js?v=akhal-wings-1';
import {AKHAL_GAITS,AKHAL_STEPS,akhalClipNames,createAkhalMotion,loadAkhalMoves} from './akhal-motion.js?v=akhal-motion-1';
export {AKHAL_BODY_ON,AKHAL_BODY_KEYS};

export const AKHAL_FILE='./models/akhal/akhal.glb',AKHAL_BUILD='9';
/** Bones, by the names the tack and the head camera ask for. */
const ALIAS={head_019:'DEF-head',jaw_020:'DEF-jaw',upperarm_l_0204:'DEF-humerusL',upperleg_l_0405:'DEF-femurL',ear_01_l_051:'DEF-ear_01L',ear_01_r_055:'DEF-ear_01R'};
/** Where the seat is and what hangs from it, in metres of the horse in the game (withers 1.59 m). */
export const AKHAL_FIT={withersM:1.59,withersZ:.47,seatZ:.115,seatOver:.088,treadDrop:.625,treadAhead:.17,treadOut:.052,treadHalf:.032,bitOut:.012};
const JUMP=1.1;
if(AKHAL_BODY_ON)loadAkhalMoves().catch(()=>{});
const lift=Array.from({length:23},(_,i)=>{const t=i/22*JUMP,u=(t-.24)/(.86-.24);return [t,u>0&&u<1?.78*Math.sin(Math.PI*u)**1.3:0];});

/** The profile of a breed that wears this body; `row` is the breed's own entry in the catalogue. */
export function akhalProfile(key,row={}){
 return {id:key,name:row.name||'Akhal-Teke',label:row.label||row.name||'Akhal-Teke',family:row.family||'breed',coat:row.coat||'Metallic golden buckskin',conformation:row.conformation,
  description:'Lithe golden Akhal-Teke with a metallic coat, his own way of going.',
  akhalBody:true,nativeBreed:true,nativeRoster:false,artistBreed:false,hero:false,referenceMotion:false,nativeKind:'horse',file:AKHAL_FILE,sha256:AKHAL_BUILD,
  nativeHoofFlex:false,nativeExpressions:false,nativeSupportsJump:true,nativeSupportsGallop:true,
  withersM:AKHAL_FIT.withersM,fitScale:1,fitY:0,displayScale:1,nativeScale:1,nativeTranslation:[0,0,0],nativeSourceSeat:[0,1.5,0],
  nativeHeadBone:'DEF-head',nativeSeatBone:'DEF-spine_02',nativeIdleClip:'Akhal Stand',jointCount:87,bodyVertexCount:0,hairVertexCount:0,tackVertexCount:0,
  // First person: metres ahead of the seat and above the ground, where the rider's own eyes are, over his high neck.
  riderEye:[.02,2.28],
  nativeMaxSpeedMps:3,nativeStepSpeeds:AKHAL_STEPS,nativeStepRateMax:1.5,tackFit:{crown:1.12,browDrop:.03,browLift:.013,headBones:'head|jaw|lip|muzzle|cheek|brow|lid|chin'},
  akhalWings:{born:false,tone:'#b9894c'},
  // All movements are his own: akhal-motion.js.
  nativeGaits:AKHAL_GAITS,
  nativeJump:{clip:'Akhal Jump',durationS:JUMP,flightStartS:.24,flightEndS:.86,actorLiftM:lift},
  artist:'Animal Animator',sourceUrl:'https://sketchfab.com/3d-models/akhal-teke-stallion-rigged-animated-3d-model-3d6e93ffd4154c308ee2e35cfde3bc42',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',sourceBasis:'Generated with AI by its maker; body, pictures, eyes and standing pose changed for this game.'};
}

/** Reads the file and measures the standing horse; fills in the measures of `spec`. */
export async function loadAkhalBody({THREE,loader,spec,construct=fn=>fn()}){
 const url=new URL(spec.file,import.meta.url);url.searchParams.set('build',spec.sha256);
 const [gltf]=await Promise.all([loader.loadAsync(url.href),loadAkhalMoves()]);
 return construct(()=>prepareAkhalBody({THREE,gltf,spec}));
}
export function prepareAkhalBody({THREE,gltf,spec}){
 const root=gltf.scene,part=name=>{let found=null;root.traverse(o=>{if(o.isSkinnedMesh&&o.name===name)found=o;});return found;};
 const body=part('AkhalBody'),levels=[body.geometry];
 for(const name of ['AkhalBodyMiddle','AkhalBodyFar']){const m=part(name);if(m){levels.push(m.geometry);m.removeFromParent();}}
 // Normals as plain numbers: hair and tack are laid on the skin by reading them.
 const packed=body.geometry.attributes.normal,normal=new Float32Array(packed.count*3);for(let i=0;i<packed.count;i++)normal.set([packed.getX(i),packed.getY(i),packed.getZ(i)],i*3);
 const plain=new THREE.BufferAttribute(normal,3);for(const g of levels)g.setAttribute('normal',plain);
 body.geometry.userData.akhalLevels=levels;
 spec.bodyVertexCount=body.geometry.attributes.position.count;spec.jointCount=body.skeleton.bones.length;
 // One skeleton for all parts, or its matrices would be uploaded once for each.
 root.traverse(o=>{if(o.isSkinnedMesh&&o!==body){o.bind(body.skeleton,o.bindMatrix);}});
 measure(THREE,root,body,spec);
 // The clips themselves are made for every horse from his own standing pose, in dressAkhalBody; here only their names.
 gltf.animations=akhalClipNames().map(name=>new THREE.AnimationClip(name,1,[]));return gltf;
}
/** Places round the edge of each sole, in the frame of its hoof bone, as he stands: what must stay on the ground. */
function measureSoles(THREE,body,points,low){
 const g=body.geometry.attributes,out={};
 body.skeleton.bones.forEach((b,j)=>{if(!/hoof[LR]$/.test(b.name))return;const under=[];
  for(let i=0;i<points.length;i++){if(points[i].y>low+.010)continue;let w=0;for(let c=0;c<4;c++)if(g.skinIndex.getComponent(i,c)===j)w+=g.skinWeight.getComponent(i,c);if(w>.6)under.push(points[i]);}
  if(!under.length)return;const mid=under.reduce((m,q)=>m.add(q),new THREE.Vector3()).multiplyScalar(1/under.length),own=new THREE.Matrix4().copy(b.matrixWorld).invert(),edge=new Set();
  for(let k=0;k<8;k++){const x=Math.cos(k*Math.PI/4),z=Math.sin(k*Math.PI/4);let best=null,far=-Infinity;for(const q of under){const d=(q.x-mid.x)*x+(q.z-mid.z)*z;if(d>far){far=d;best=q;}}edge.add(best);}
  out[b.name]=[...edge].map(q=>q.clone().applyMatrix4(own).toArray());});
 return out;
}
function measure(THREE,root,body,spec){
 root.updateMatrixWorld(true);const n=body.geometry.attributes.position.count,p=new THREE.Vector3(),points=[];for(let i=0;i<n;i++){body.getVertexPosition(i,p);points.push(p.clone().applyMatrix4(body.matrixWorld));}
 let low=Infinity;for(const q of points)low=Math.min(low,q.y);spec.akhalSoles=measureSoles(THREE,body,points,low);
 const top=(z,wide=.035,near=.03)=>{let y=-Infinity;for(const q of points)if(Math.abs(q.x)<wide&&Math.abs(q.z-z)<near)y=Math.max(y,q.y);return y;};
 const F=spec.akhalFit||AKHAL_FIT,s=F.withersM/(top(F.withersZ)-low),z=F.seatZ/s,seatY=top(z)+F.seatOver/s;
 // Half the width of the horse at a height below the seat, on each side.
 const wide=(side,y,at)=>{let x=0;for(const q of points)if(q.x*side>0&&Math.abs(q.y-y)<.04&&Math.abs(q.z-at)<.05)x=Math.max(x,q.x*side);return x;};
 const treads=[-1,1].map(side=>{const y=seatY-F.treadDrop/s,at=z+F.treadAhead/s;let out=0;for(let k=0;k<6;k++)out=Math.max(out,wide(side,y+k*.07,at));return [side*(out+F.treadOut/s),y,at];});
 const bone=name=>root.getObjectByName(name).getWorldPosition(new THREE.Vector3());
 const bits=['R','L'].map((S,i)=>{const c=bone('DEF-lip_corner'+S),side=i?1:-1;let x=0;for(const q of points)if(q.x*side>0&&Math.abs(q.y-c.y)<.014&&Math.abs(q.z-c.z)<.014)x=Math.max(x,q.x*side);return [side*((x||Math.abs(c.x))+F.bitOut/s),c.y,c.z];});
 Object.assign(spec,{fitScale:s,nativeTranslation:[0,-low,-z],nativeSourceSeat:[0,seatY,z],akhalContacts:{treads,bits,half:F.treadHalf/s,backY:top(z)}});
}

/** Points the rider and the tack hold on to: four small rings, never drawn, that move with the back and the head. */
function contactMesh(THREE,inst){
 const c=inst.profile.akhalContacts,bones=inst.skin.skeleton.bones,index=name=>bones.findIndex(b=>b.name===name),P=[],J=[],W=[],ranges={treads:[],bits:[]},rest=new THREE.Vector3(),m=new THREE.Matrix4();
 inst.nativeRoot.updateWorldMatrix(true,true);const toRoot=new THREE.Matrix4().copy(inst.nativeRoot.matrixWorld).invert();
 const ring=(kind,at,r,name,flat)=>{const joint=index(name),from=P.length/3;
  // Written where the bone has it at rest, so that skinning brings it exactly here.
  m.multiplyMatrices(toRoot,bones[joint].matrixWorld).multiply(inst.skin.skeleton.boneInverses[joint]).invert();
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;rest.set(at[0]+(flat?Math.cos(a)*r:0),at[1]+(flat?0:Math.cos(a)*r),at[2]+Math.sin(a)*r).applyMatrix4(m);P.push(...rest.toArray());J.push(joint,0,0,0);W.push(1,0,0,0);}
  ranges[kind].push([from,P.length/3-1]);};
 for(const t of c.treads)ring('treads',t,c.half,'DEF-spine_02',true);for(const b of c.bits)ring('bits',b,.012,'DEF-head',false);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(J,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.setIndex(Array.from({length:P.length/3},(_,i)=>i));
 const mesh=new THREE.SkinnedMesh(g,new THREE.MeshBasicMaterial({visible:false}));mesh.name='Akhal contacts';mesh.visible=false;mesh.frustumCulled=false;mesh.bind(inst.skin.skeleton,inst.skin.bindMatrix);inst.skin.parent.add(mesh);inst.materials.push(mesh.material);
 return {mesh,treadRanges:{left:ranges.treads[0],right:ranges.treads[1]},bitRanges:{left:ranges.bits[0],right:ranges.bits[1]}};
}

/** A coat like polished metal under hair, not like lacquer: the gleam comes in the colour of the coat. */
export const AKHAL_COAT={color:[1.55,1.68,1.66],metalness:.40,roughness:.85,envMapIntensity:1.1,specularIntensity:.6,sheen:.30,sheenRoughness:.45,sheenColor:'#ffdca0',normalScale:.6,look:{painted:true,muscle:0,dust:.05,soft:0,dapple:.02,fiber:.32}};
function dressMaterials(THREE,inst){
 // Drawn from both sides: where the skin folds in behind the elbow of a leg that is far back, its inside shows.
 const coat=inst.profile.akhalCoat||AKHAL_COAT,swap=new Map(),make=(old,values)=>{const m=new THREE.MeshPhysicalMaterial({name:old.name,color:old.color.clone(),map:old.map,normalMap:old.normalMap,roughnessMap:old.roughnessMap,metalnessMap:old.metalnessMap,roughness:old.roughness,metalness:old.metalness,alphaTest:old.alphaTest,side:old.side});if(old.normalMap)m.normalScale.copy(old.normalScale);const {normalScale,sheenColor,color,look,specularColor,...rest}=values;Object.assign(m,rest);if(color)m.color.setRGB(...color);if(sheenColor)m.sheenColor.set(sheenColor);if(normalScale)m.normalScale.multiplyScalar(normalScale);return m;};
 // The ranch's hair finish (features/horse-roster.js) lays a sheen on every mane and tail. On thin locks seen from the edge it drew
 // light dotted lines, so this hair keeps none, whoever asks.
 const dull=m=>Object.defineProperty(m,'sheen',{configurable:true,enumerable:true,get:()=>0,set(){}});
 inst.scene.traverse(o=>{if(!o.isMesh||!/^Akhal/.test(o.material?.name||''))return;const old=o.material;
  if(!swap.has(old)){const n=old.name;swap.set(old,n==='AkhalCoat'?make(old,{...coat,side:THREE.DoubleSide}):n==='AkhalEye'?make(old,{roughness:.42,specularIntensity:.25,envMapIntensity:.38,metalness:0,clearcoat:1,clearcoatRoughness:.045}):n==='AkhalTailHair'?dull(make(old,{color:[.55,.5,.48],roughness:.78,specularIntensity:.22,envMapIntensity:.35,alphaToCoverage:true})):make(old,{}));}
  o.material=swap.get(old);});
 for(const [old,next]of swap){const i=inst.materials.indexOf(old);if(i>=0)inst.materials[i]=next;else inst.materials.push(next);old.dispose();}
 inst.baseMat=inst.skin.material;
 const eyes=[];inst.scene.traverse(o=>{if(o.isMesh&&o.name==='AkhalEyes'){o.material.color.set('#6a4a2e');applyHorseEyeSurface({THREE,material:o.material,geometry:o.geometry,calm:true});const a=o.geometry.attributes.position,s=[[0,0,0,0],[0,0,0,0]];const half=a.count/2;for(let i=0;i<a.count;i++){const t=s[i<half?0:1];t[0]+=a.getX(i);t[1]+=a.getY(i);t[2]+=a.getZ(i);t[3]++;}for(const t of s)eyes.push([t[0]/t[3],t[1]/t[3],t[2]/t[3]]);}});
 const near=inst.skin.geometry,levels=near.userData.akhalLevels;
 if(!near.attributes.nativeCoatRest)near.setAttribute('nativeCoatRest',near.attributes.position.clone());
 inst.horseCoat=applyHorseCoatSurface({THREE,material:inst.skin.material,geometry:near,rest:near.attributes.nativeCoatRest,eyes,look:coat.look});
 for(const g of levels)if(g!==near)for(const [name,a]of Object.entries(near.attributes))if(g.attributes[name]!==a)g.setAttribute(name,a);
}

/** Fewer triangles when he is small in the picture; chosen while one picture is drawn, used from the next one on. */
function watchDistance(THREE,inst){
 const skin=inst.skin,levels=skin.geometry.userData.akhalLevels,at=new THREE.Vector3(),bone=inst.boneMap['DEF-spine_02'];if(!levels||levels.length<2)return;
 inst.akhalLevel=0;skin.onBeforeRender=(renderer,scene,camera)=>{if(!camera.isPerspectiveCamera||inst.akhalHoldLevel!==undefined)return;
  at.setFromMatrixPosition(bone.matrixWorld);const far=at.distanceTo(camera.getWorldPosition(new THREE.Vector3()))*Math.tan(camera.fov*Math.PI/360)/.42,k=inst.akhalLevel,edge=[13,34];
  let next=far<edge[0]*(k>0?.9:1)?0:far<edge[1]*(k>1?.9:1)?1:2;next=Math.min(next,levels.length-1);if(next!==k){inst.akhalLevel=next;skin.geometry=levels[next];}};
 inst.setAkhalLevel=k=>{inst.akhalHoldLevel=k===null?undefined:k;if(k!==null){inst.akhalLevel=k;skin.geometry=levels[k];}};
}

/** Called for every horse made from this body, once it has its own bones and materials. */
export function dressAkhalBody({THREE,inst}){
 for(const [name,mine]of Object.entries(ALIAS)){const b=inst.boneMap[mine];if(!b)throw Error('Akhal bone missing: '+mine);inst.boneMap[name]=b;}
 inst.akhalHead=inst.boneMap['DEF-head'];
 dressMaterials(THREE,inst);
 const c=contactMesh(THREE,inst);
 inst.nativeContacts={...inst.nativeContacts,tack:c.mesh,tackVertexCount:c.mesh.geometry.attributes.position.count,treadRanges:c.treadRanges,bitRanges:c.bitRanges};
 // The bridge between horse and rider, asked for by native-rider.js.
 inst.ownRider={modes:options=>createAkhalTackModes(options),bridge:options=>createAkhalRiderBridge(options)};
 watchDistance(THREE,inst);
 inst.animations=createAkhalMotion({THREE,bones:inst.skin.skeleton.bones,soles:inst.profile.akhalSoles,lidsMore:inst.profile.akhalLidsMore});
 const F=inst.profile.akhalFit||AKHAL_FIT,W=inst.profile.akhalWings;
 inst.akhalWings=createAkhalWings({THREE,inst,at:F.withersZ-F.seatZ+.02,tone:W?.tone||null,born:!!W?.born});
 // The ridden horse is a copy of this record (Object.assign in ranch3d.html): whoever asks is told, and a horse without
 // wings says so, or he would keep the flight of the one ridden before him.
 inst.nativeFantasy??=null;inst.fantasyAppearance??=null;inst.nativeFantasySignature=null;inst.nativeCanFly=false;
 inst.syncOwnTraits=function(horse){const on=inst.akhalWings.sync(horse);this.nativeFantasy=inst.nativeFantasy;this.fantasyAppearance=inst.fantasyAppearance;return on;};
 return inst;
}
