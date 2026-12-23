/* The hand-shaped horses: carriage, muscle, coat and hair made for one breed at a time.
 *
 * tools/horse-look draws them; this file only lays the result on the prepared source
 * horse. Vertex counts, skeleton, clips and tack stay what they were, so everything that
 * rides on a horse keeps working. Horses that only borrow a breed's body (the fantasy
 * ones) keep the body they had: a look belongs to the breed's own key. */
import {patientFetch} from './patient-fetch.mjs?v=1';
export const NATIVE_HORSE_LOOK_VERSION='horse-look-3';
const ROLES=['mane','forelock','tail','lash'];
export const nativeLookCatalog=()=>patientFetch(new URL('./models/horse-look/manifest.json',import.meta.url),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);

/** One breed's profile with the hand-shaped records in place of the plain ones. */
export function nativeLookProfile(spec,looks,key=spec?.id){
 const look=looks?.breeds?.[key];if(!look||!spec?.nativeRoster||!spec.nativeVariant)return null;
 return {...spec,...(look.fitScale?{fitScale:look.fitScale}:{}),nativeSourceSeat:look.sourceSeat,nativeNeutralCoatFile:looks.neutral.file,
  nativeVariant:{...spec.nativeVariant,file:look.file,sha256:look.sha256,byteLength:look.byteLength,meshes:look.meshes,coat:look.coat,sourceSeat:look.sourceSeat,groom:null},
  nativeLook:{version:NATIVE_HORSE_LOOK_VERSION,relief:look.relief,strands:looks.strands,neutral:looks.neutral,groom:look.groom,skin:look.skin,carriage:look.carriage,proud:!!look.proud,finish:look.finish,frame:look.frame||null}};
}
/** Swap the shape, coat and hair records of the breeds that have a look. Returns the plain ones by key. */
export function nativeLookProfiles(breeds,looks){
 const plain=new Map();
 for(const key of Object.keys(looks?.breeds||{})){const spec=breeds[key],next=nativeLookProfile(spec,looks,key);if(next){plain.set(key,spec);breeds[key]=next;}}
 return plain;
}
/** The two extra pictures: skin relief for this breed and the shared strand picture. */
export function loadNativeLookPictures({THREE,look,manager,cache}){
 const get=(row,name,setup)=>{const u=new URL(row.file,import.meta.url);u.searchParams.set('build',row.sha256);
  if(!cache.has(u.href))cache.set(u.href,new THREE.TextureLoader(manager).loadAsync(u.href).then(t=>{t.name=name;t.flipY=false;setup(t);return t;}).catch(e=>{cache.delete(u.href);throw e;}));return cache.get(u.href);};
 return Promise.all([get(look.relief,'Horse muscle relief',t=>{t.anisotropy=4;}),get(look.strands,'Horse hair locks',t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;})]);
}
function groomGeometry(THREE,groom,binary){
 const read=(Type,r)=>new Type(binary,r.byteOffset,r.count),n=groom.vertexCount,q=read(Uint16Array,groom.position),nn=read(Int16Array,groom.normal),tt=read(Uint16Array,groom.uv),ww=read(Uint16Array,groom.weights);
 const p=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),w=new Float32Array(n*4);
 for(let i=0;i<n*3;i++){const c=i%3;p[i]=groom.min[c]+(groom.max[c]-groom.min[c])*q[i]/65535;nor[i]=nn[i]/32767;}
 for(let i=0;i<n*2;i++)uv[i]=tt[i]/65535;
 for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++)s+=ww[i*4+k];for(let k=0;k<4;k++)w[i*4+k]=ww[i*4+k]/(s||1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 if(groom.across)g.setAttribute('tangent',new THREE.BufferAttribute(read(Int8Array,groom.across).slice(),4,true));
 g.setAttribute('skinIndex',new THREE.BufferAttribute(read(Uint16Array,groom.joints).slice(),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(w,4));g.setIndex(new THREE.BufferAttribute(read(Uint16Array,groom.index).slice(),1));
 // Where every lock is rooted and what it is, so the hair movement need not guess.
 const locks=read(Uint16Array,groom.locks),rows=[];
 for(let i=0;i<locks.length;i+=4){const [start,count,cols,role]=locks.subarray(i,i+4);rows.push({start,count,role:ROLES[role],root:start,roots:Array.from({length:cols},(_,k)=>start+k)});}
 g.userData={nativeLookHair:true,nativeRidingSourceRoots:rows};g.computeBoundingBox();g.computeBoundingSphere();return g;
}
/** Softer joint weights where the neck meets the shoulder, so grazing folds instead of tearing. */
function softenSkin(THREE,geometry,skin,binary){
 const read=r=>new Uint16Array(binary,r.byteOffset,r.count),ids=read(skin.vertices),j=read(skin.joints),w=read(skin.weights),J=geometry.attributes.skinIndex.array.slice(),W=new Float32Array(geometry.attributes.skinWeight.count*4),old=geometry.attributes.skinWeight;
 for(let i=0;i<W.length;i++)W[i]=old.getComponent(i>>2,i&3);
 for(let i=0;i<ids.length;i++){let s=0;for(let k=0;k<4;k++)s+=w[i*4+k];for(let k=0;k<4;k++){J[ids[i]*4+k]=j[i*4+k];W[ids[i]*4+k]=w[i*4+k]/(s||1);}}
 geometry.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));geometry.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));
}
/** After the breed's body, eyes and tack have been shaped: its own hair and its relief. */
export function applyNativeHorseLook({THREE,gltf,spec,binary,pictures}){
 const look=spec?.nativeLook;if(!look)return null;const [relief,strands]=pictures,meshes=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});
 const body=meshes.find(o=>o.geometry.attributes.position.count===spec.bodyVertexCount),hair=meshes.find(o=>o.geometry.attributes.position.count===spec.hairVertexCount);
 if(!body||!hair||look.groom.vertexCount!==spec.hairVertexCount)throw Error('Horse look topology mismatch: '+spec.id);
 if(look.skin&&body.geometry.attributes.skinIndex)softenSkin(THREE,body.geometry,look.skin,binary);
 body.material.normalMap=relief;body.material.normalScale.set(1,1);body.material.needsUpdate=true;
 hair.geometry=groomGeometry(THREE,look.groom,binary);hair.geometry.userData.nativeReinOverMane=look.finish?.reinOver||0;
 const material=(Array.isArray(hair.material)?hair.material[0]:hair.material).clone();material.map=strands;material.color.fromArray(spec.nativeVariant.coat.hairColorLinear);material.needsUpdate=true;
 hair.material=Array.isArray(hair.material)?hair.material.map(()=>material):material;return {body,hair};
}
/** The breed's own bone lengths: longer or shorter legs, back and neck. Joint angles are untouched,
 * so every clip still fits; clips that also move a joint move it from its new place. */
export function applyNativeHorseFrame({THREE,gltf,spec}){
 const frame=spec?.nativeLook?.frame;if(!frame)return gltf;
 for(const [name,d]of Object.entries(frame)){const bone=gltf.scene.getObjectByName(name);if(!bone?.isBone)throw Error('Horse frame joint missing: '+name);bone.position.x+=d[0];bone.position.y+=d[1];bone.position.z+=d[2];}
 gltf.scene.updateMatrixWorld(true);
 const animations=(gltf.animations||[]).map(clip=>{
  if(!clip.tracks.some(t=>t.name.endsWith('.position')&&frame[t.name.slice(0,-9)]))return clip;
  const next=new THREE.AnimationClip(clip.name,clip.duration,clip.tracks.map(t=>{const d=t.name.endsWith('.position')&&frame[t.name.slice(0,-9)];if(!d)return t;const own=t.clone();own.values=Float32Array.from(own.values,(v,i)=>v+d[i%3]);return own;}),clip.blendMode);
  next.userData=clip.userData;next.uuid=clip.uuid;return next;
 });
 return {...gltf,animations};
}

const D=Math.PI/180,smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
/* How much of the breed's own carriage each way of going keeps. Horses reach their neck
 * forward to gallop and jump, and drop it completely to graze, drink or lie down. */
export const CARRIAGE_SHARE=Object.freeze({rest:1,stand:1,walk:.92,trot:1,canterLeft:.92,canterRight:.92,gallopLeft:.62,gallopRight:.62,jump:.55,sit:.8});
/* A proud horse runs with his neck up as well: degrees on top at the full gallop, base of the neck first, the head last.
 * He takes his nose in a little, so the crest stays one bow and does not climb again in front of the ears. */
export const PROUD_RUN=Object.freeze([11,4,1,-1,3,-12]);
/* The skin above his breast hangs on a small joint of its own that no clip moves. With the neck stretched out it is
 * pushed forward, in metres of the source horse, so that neck and breast stay one line and no step comes between them. */
export const PROUD_BREAST=Object.freeze({joint:'neck_01_middleslider_01_0171',forwardM:.044,landing:.6});
export const RUN_SHARE=Object.freeze({canterLeft:.45,canterRight:.45,gallopLeft:1,gallopRight:1,jump:.7});
/** Holds the neck and head as the breed does, on top of any clip. Call beforePose ahead of
 * the mixer and afterPose straight after it, before matrices are brought up to date.
 * A proud breed keeps the base of its neck up at the gallop too and opens its throat there, so its
 * crest stays one bow and its cheek free of the neck. */
export function createNativeHorseCarriage({THREE,root,profile}={}){
 const turns=profile?.nativeLook?.carriage;if(!THREE||!root||!turns)return null;
 root.updateWorldMatrix(true,true);const rootInverse=new THREE.Matrix4().copy(root.matrixWorld).invert(),rows=[];
 for(const [k,[name,degrees]]of Object.entries(turns).entries()){
  const bone=root.getObjectByName(name);if(!bone?.isBone)return null;
  // The horse's own side axis, seen from the joint at rest.
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().multiplyMatrices(rootInverse,bone.matrixWorld)));
  rows.push({bone,keep:profile.nativeLook.proud?degrees>0?1:2:0,axis:new THREE.Vector3(1,0,0).applyQuaternion(q.invert()).normalize(),angle:-degrees*D,run:profile.nativeLook.proud?-(PROUD_RUN[k]||0)*D:0,mixed:new THREE.Quaternion()});
 }
 // The breast's own joint, its place at rest (no clip moves it), and the horse's forward as that joint's parent sees it.
 // Always counted from that place: the mixer may take a pushed joint for the horse's own pose when an action starts.
 const breast=profile.nativeLook.proud?root.getObjectByName(PROUD_BREAST.joint):null,ahead=new THREE.Vector3(),still=new THREE.Vector3();
 if(breast)still.copy(breast.position);
 if(breast?.parent)ahead.set(0,0,PROUD_BREAST.forwardM).applyMatrix3(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().multiplyMatrices(rootInverse,breast.parent.matrixWorld).invert()));
 const turn=new THREE.Quaternion();let applied=false,pushed=false,share=1;
 function beforePose(){if(pushed){breast.position.copy(still);pushed=false;}if(!applied)return;for(const r of rows)r.bone.quaternion.copy(r.mixed);applied=false;}
 /** amount: how much of his own carriage; run: how much of a gallop; full: how far the breast is filled, 0..1. */
 function afterPose(amount=1,run=0,full=run){beforePose();if(breast){breast.position.copy(still);if(full>1e-4){breast.position.addScaledVector(ahead,Math.min(1,full));pushed=true;}}share=smooth(amount);if(share<1e-4)return;const high=smooth(amount/.6);for(const r of rows){r.mixed.copy(r.bone.quaternion);r.bone.quaternion.multiply(turn.setFromAxisAngle(r.axis,r.angle*(r.keep===1?high:r.keep===2?share*share:share)+r.run*run)).normalize();}applied=true;}
 return {beforePose,afterPose,reset:beforePose,get share(){return applied?share:0;}};
}
