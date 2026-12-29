import {askAgain,again,shared} from './keep-asking.mjs?v=kept-1';
import {createHelmetForeheadFit98} from './rider-helmet-forehead98.js?v=character-redesign98-20261020';
import { createGroundSupport } from './rider-ground-support.js?v=rider-fit74-20261010';
import {buildHelmetHarness} from './rider-helmet-harness.js?v=character-foundation99-20261021';
import {naturalHandPose,relaxedOnFootFingerPose} from './rider-natural-hand-pose.js?v=character-finish68-20261010';
import {shapeHair as shapeWaveHair} from './rider-hairstyles-shape.js?v=character-polish-20261009';
import {createHairMassResources} from './rider-hair-mass-manager.js?v=character-polish-20261009';
/* The shared rider uses artist-authored Blender Studio CC0 heads (rider-heads.js)
   and Quaternius' CC0 Universal Base Characters (assets/models/rider, cut down by
   tools/asset-gen/build-rider.mjs; licence in that folder).

   The old rider was one generated sculpt, modelled seated in a riding helmet, with bones guessed onto
   it afterwards: no face to speak of, no head under the helmet, clothes that were a height band of
   recolour. This one is a real character — an authored body on a 65-bone skeleton, a face with eyes
   and brows, hairstyles made for the head, outfits made for the body, and an animation library on the
   same skeleton — so she walks with a walk and stands with an idle instead of a seated statue re-aimed
   bone by bone.

   WHAT SHE WEARS
     riding kit   the default, with a fitted cloth shell for the shirt
                  and folded collar, breeches with suede knee patches and a belt, tall boots with
                  a sole and a shine. Every colour is the wardrobe's (shirt, pants, boots), so every piece
                  the game already sells still means something.
     outfits      48 clothing recipes: fitted riding kit and tailored Peasant/Ranger garments, loaded when first worn;
                  the body under them is cut back to the head and neck, as the pack intends.
     helmet       a riding helmet built to her head — shell, peak and harness — in the wardrobe's colour.
     hair         the pack's styles (long, space buns; short, crop and a beard for the other body), and
                  ponytail, braid, bun, pigtails and curls built here for this head: hair drawn back over
                  her own scalp with sculpted front locks, gathered lengths and continuous ringlets. Under a
                  helmet the hair above the brim is pressed in under the shell, what is tied sits low below
                  it, and whatever falls below the brim shows.
     face         skin tone, hair colour on the brows, and eye colour.

   HOW SHE PLUGS INTO THE GAME
   Everything in ranch3d.html that poses a rider — the seat, the posting trot, feet into the irons, hands
   to the bit, the emotes — speaks the old rig's language: seventeen role bones (hips, spine, chest, neck,
   head, arm/fore/hand, thigh/shin/foot a side) with no rest rotation, x to the 'R' side, y up, z ahead,
   and a rest pose that is the sculpt's own seat. adoptRider() gives her exactly that rig, invisible,
   standing on her own joints in a seat built from the sculpt's joint directions (RJ). The game poses it
   as it always has; _sync() then turns each of her real bones by the same rotation its role bone has
   made from rest. Because the role bones sit on her joints, her hands land where the IK put them and her
   feet go into the irons. On foot, locomote() hands her to the animation mixer (idle, walk, jog) and
   syncs the other way, so anything that reads the role bones still finds her.

   Pure module: THREE and friends are injected, nothing runs at import time. */

import {HAND19} from './rider-hand-data.js?v=character-polish-20261009';
import {RIDER_OUTFITS,riderOutfit,CLOTH_GLSL,tailoredTop,tailoredLegs,garmentCut,GARMENT_NECK_GLSL,sewnDetails,ridingBoots,waistband} from './rider-clothes.js?v=tailored-coats69-20261010';
export {RIDER_OUTFITS};
import {EXTRA_HAIR,shapeHair,hairDetails,scalpPoint,gatheredCrown,polishHairSurface} from './rider-hairstyles.js?v=quick-load-1';
import {refineRiderProportions} from './rider-proportions.js?v=character-polish-20261009';
import {RIDER_FACE_GLSL,riderLashGeometry} from './rider-face.js?v=rider-faces-1';
import {prepareRiderHead,patchStylizedHead,patchStylizedEyes} from './rider-heads.js?v=rider-faces-1';
import {prepareRiderHead as prepareLiveHead} from './rider-live-heads.js?v=character-redesign98-20261020';
import {accessoryFit,buildAccessories} from './rider-accessories.js?v=brumby-1';

/* ---- tables ------------------------------------------------------------------------------------ */
/* mesh: a source hairstyle. scalp: a fitted crown and optional sculpted front locks.
   detail: gathered lengths, buns, braids, twists or continuous curls. */
export const RIDER_HAIR=[
 {id:'long',label:'Long',body:['f','m'],mesh:'Hair_Long',shape:'long'},
 {id:'ponytail',label:'Ponytail',body:['f','m'],scalp:true,detail:'ponytail'},
 {id:'braid',label:'Braid',body:['f'],scalp:true,detail:'braidedpony'},
 {id:'bun',label:'Bun',body:['f','m'],scalp:true,detail:'classicbun'},
 {id:'buns',label:'Space buns',body:['f'],mesh:'Hair_Buns'},
 {id:'pigtails',label:'Pigtails',body:['f'],scalp:true,detail:'pigtails'},
 {id:'curly',label:'Curls',body:['f','m'],scalp:true,detail:'ringlets'},
 ...EXTRA_HAIR,
 {id:'short',label:'Short',body:['m'],mesh:'Hair_SimpleParted'},
 {id:'crop',label:'Crop',body:['m'],mesh:'Hair_Buzzed'},
 {id:'beard',label:'Short + beard',body:['m'],mesh:'Hair_SimpleParted',extra:'Hair_Beard'},
];
/* styles the old creator saved, and what each becomes (the pack's men's cuts leave a woman's scalp bare) */
const LEGACY_HAIR={loose:'long',quiff:'short'};
export function riderHairId(id,body){
 id=LEGACY_HAIR[id]||id||'long';
 const h=RIDER_HAIR.find(x=>x.id===id);
 if(h&&h.body.includes(body||'f'))return id;
 if(body!=='m'&&(id==='short'||id==='crop'||id==='beard'))return 'ponytail';
 return (body==='m')?'short':'long';
}
export const RIDER_EYES=[
 {id:'brown',label:'Brown',col:'#6b3f1f'},{id:'hazel',label:'Hazel',col:'#8a6a2c'},{id:'green',label:'Green',col:'#4f8a4a'},
 {id:'blue',label:'Blue',col:'#4a7ec0'},{id:'grey',label:'Grey',col:'#8d98a4'},{id:'amber',label:'Amber',col:'#b87d24'},
 {id:'darkbrown',label:'Espresso',col:'#3a231b'},{id:'olive',label:'Olive',col:'#727341'},
 {id:'steel',label:'Blue-grey',col:'#779399'},{id:'honey',label:'Honey',col:'#a47739'},
];
/* role bone -> her bone. The role 'R' side is the +x side, which is her _l. */
const ROLE_BONE={hips:'pelvis',spine:'spine_01',chest:'spine_03',neck:'neck_01',head:'Head',
 armR:'upperarm_l',foreR:'lowerarm_l',handR:'hand_l',thighR:'thigh_l',shinR:'calf_l',footR:'foot_l',
 armL:'upperarm_r',foreL:'lowerarm_r',handL:'hand_r',thighL:'thigh_r',shinL:'calf_r',footL:'foot_r'};
const ROLE_PARENT={hips:null,spine:'hips',chest:'spine',neck:'chest',head:'neck',armR:'chest',foreR:'armR',handR:'foreR',
 thighR:'hips',shinR:'thighR',footR:'shinR',armL:'chest',foreL:'armL',handL:'foreL',thighL:'hips',shinL:'thighL',footL:'shinL'};
const ROLES=['hips','spine','chest','neck','head','armR','foreR','handR','thighR','shinR','footR','armL','foreL','handL','thighL','shinL','footL'];
/* the textures' own average skin (linear), measured off each image: the tint keeps her shading and her
   lips and cheeks, and moves only the colour */
const SKIN_REF={f:[0.4029,0.1856,0.0854],m:[0.3880,0.1765,0.0822]};
const HAIR_TEX_LUM=0.275;
const DEF_SKIN='#e2ae88';   // no skin picked: a warm fair tone, near the old rider's
/* the helmet's brim height going round the head (th=0 straight ahead), as GLSL and as JS: the hair is
   pressed under the shell only above it, so long hair still falls out below */
const RIM_GLSL=`float riderRim(float th,float cy){float a=abs(th)/3.14159265;
 return a<0.28?cy+0.041-0.028*(a/0.28):a<0.62?cy+0.013-0.053*((a-0.28)/0.34):cy-0.040-0.020*((a-0.62)/0.38);}`;
const rimAt=(th,cy)=>{const a=Math.abs(th)/Math.PI;return a<0.28?cy+0.041-0.028*(a/0.28):a<0.62?cy+0.013-0.053*((a-0.28)/0.34):cy-0.040-0.020*((a-0.62)/0.38);};
const CLIP={idle:'Idle_Loop',talk:'Idle_Talking_Loop',walk:'Walk_Loop',jog:'Jog_Fwd_Loop',sprint:'Sprint_Loop',
 interact:'Interact',pickup:'PickUp_Table',kneel:'Fixing_Kneeling',dance:'Dance_Loop',sit:'Sitting_Idle_Loop',drive:'Driving_Loop'};

export function createRiderLibrary({THREE,GLTFLoader,clone,RJ}){
 const base=new URL('./models/rider/',import.meta.url);
 const loader=new GLTFLoader();
 const files=new Map();
 /* a lost file is asked for a few times, and never remembered as lost: the next one who wants it asks again */
 const file=name=>shared(files,name,()=>askAgain(n=>new Promise((res,rej)=>loader.load(again(new URL(name+(name.includes('?')?'&':'?')+'v=character-polish-20261009',base).href,n),res,undefined,rej))));
 const kits={},kitReady={};
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_wq=new THREE.Quaternion(),_pq=new THREE.Quaternion();
 const _v=new THREE.Vector3(),_v2=new THREE.Vector3(),_m=new THREE.Matrix4();

 /* ------------------------------------------------------------------ the kit, once per body -- */
 function kit(body){
  body=body==='m'?'m':'f';
  if(!kits[body])kits[body]=Promise.all([file('rider-'+body+'.glb'),file('rider-hair.glb'),file('rider-anims.glb'),file('stylized-'+body+'-head.glb'),file(body==='m'?'connected/body-m.glb':'connected/body-f.glb'),file('connected/neck-guide-'+body+'.glb'),file('connected/contact-neck-'+body+'.glb'),file('portrait99-'+body+'.glb')])
   .then(([g,h,a,n,p,q,r,s])=>{const k=prepareKit(body,g,h,a,n,p,q,r,s);kitReady[body]=k;return k;}).catch(e=>{delete kits[body];throw e;});
  return kits[body];
 }
 function prepareKit(body,gBody,gHair,gAnim,gHead,gArtistBody,gNativeNeck,gPhysicalNeck,gPortrait){
  const scene=gBody.scene; let skin=null,eyes=null,brows=null;
  scene.traverse(o=>{if(!o.isSkinnedMesh)return; if(/superhero/i.test(o.name))skin=o; else if(/^Eyes/.test(o.name))eyes=o; else if(/^Eyebrows/.test(o.name))brows=o;});
  if(!skin)throw new Error('rider body mesh missing');
  const bones={}; skin.skeleton.bones.forEach(b=>{bones[b.name]=b;});
  for(const r of ROLES)if(!bones[ROLE_BONE[r]])throw new Error('rider bone missing: '+ROLE_BONE[r]);
  scene.updateMatrixWorld(true);
  const proportionLift=refineRiderProportions(THREE,scene,skin,body);
  // Exact published upper face/neck preparation, before artist BODY replacement.
  const liveHead=prepareLiveHead(THREE,skin,eyes,brows,gHead.scene,body);
  const J=n=>bones[n].getWorldPosition(new THREE.Vector3());
  /* bind-pose landmarks, for the clothes and the slimming (all T-pose, metres) */
  const L={neck:J('neck_01'),pelvis:J('pelvis'),calf:J('calf_l'),hand:J('hand_l'),arm:J('upperarm_l'),elbow:J('lowerarm_l'),thigh:J('thigh_l'),head:J('Head')};
  const zones={neckY:L.neck.y-0.038,neckZ:L.neck.z+0.012,waistY:L.pelvis.y+0.068,bootY:L.calf.y-0.070,cuffX:L.hand.x-0.014,armY:L.arm.y,armZ:L.arm.z,headY:L.head.y-0.02};
  // Offline pilot: artist body in prepared canonical BODY bind, not the old sculpt.
  // The named65 skeleton, inverse binds, joint centers and manual mounted pose stay canonical.
  let artistSource=null;gArtistBody.scene.traverse(o=>{if(o.isMesh)artistSource=o;});
  if(!artistSource)throw Error('Artist body pilot geometry missing');
  const artistBodyGeometry=artistSource.geometry.clone();
  artistBodyGeometry.userData={...artistSource.userData,...artistBodyGeometry.userData,artistBodyPilot:true};
  // Diagnostic-only original-ID hand19 merge, before head preparation and garmentSkin capture.
  const hand19=HAND19[body], canonicalNames=skin.skeleton.bones.map(b=>b.name);
  if(JSON.stringify(hand19.canonicalJointNames)!==JSON.stringify(canonicalNames))throw Error('Hand19 canonical65 joint order mismatch');
  const pa=artistBodyGeometry.attributes.position,ia=artistBodyGeometry.attributes.skinIndex,wa=artistBodyGeometry.attributes.skinWeight;
  for(let k=0;k<hand19.sourceIDs.length;k++){const id=hand19.sourceIDs[k];if(id>=12502||id>=pa.count)throw Error('Hand19 source ID outside original prefix');pa.setXYZ(id,...hand19.positions[k]);ia.setXYZW(id,...hand19.skinIndices[k]);wa.setXYZW(id,...hand19.skinWeights[k]);}
  artistBodyGeometry.userData.hand19={originalIDCount:12502,mergedIDs:hand19.sourceIDs.length,served:false};
  artistBodyGeometry.computeVertexNormals();artistBodyGeometry.computeBoundingBox();artistBodyGeometry.computeBoundingSphere();
  skin.geometry=artistBodyGeometry;
  let nativeSource=null;gPhysicalNeck.scene.updateMatrixWorld(true);gPhysicalNeck.scene.traverse(o=>{if(o.isMesh)nativeSource=o;});if(!nativeSource)throw Error('Actual-height native neck source missing');
  const nativeSourceGeometry=nativeSource.geometry.clone().applyMatrix4(nativeSource.matrixWorld);
  const headAsset=prepareRiderHead(THREE,skin,eyes,brows,gPortrait.scene,body,liveHead,nativeSourceGeometry);nativeSourceGeometry.dispose();eyes=headAsset.eyes;brows=headAsset.brows;
  /* ---- the seat, from the sculpt's joint directions ---- */
  const grip=gAnim.animations.find(c=>c.name===CLIP.drive)||gAnim.animations.find(c=>c.name===CLIP.idle);
  const seat=buildSeat(scene,bones,grip,skin,gAnim.scene);
  naturalHandPose(THREE,scene,bones,seat);
  const relaxedOnFootFingers=body==='f'?relaxedOnFootFingerPose(THREE,scene,bones,seat,.50):null;
  /* ---- clips: her bones by name; the pelvis track moved onto her own hip height ---- */
  const clips={};
  let ualPelvis=null; gAnim.scene.traverse(o=>{if(o.name==='pelvis')ualPelvis=o.position.clone();});
  const herPelvis=seat.restLocal.get('pelvis').p;
  // Exact world-rest-frame retarget, expressed as constant two-sided local rotations.
  // Canonical joint parent names match; all key times and translation handling are retained.
  scene.updateMatrixWorld(true);gAnim.scene.updateMatrixWorld(true);
  const animationSourceRest=new Map();gAnim.scene.traverse(o=>{if(seat.restLocal.has(o.name))animationSourceRest.set(o.name,{node:o,q:o.quaternion.clone(),world:o.getWorldQuaternion(new THREE.Quaternion()),parentWorld:o.parent.getWorldQuaternion(new THREE.Quaternion())});});
  if(animationSourceRest.size!==seat.restLocal.size)throw Error('Artist pilot source rest joint map incomplete');
  const targetWorldRest=new Map([...seat.restLocal.keys()].map(name=>[name,bones[name].getWorldQuaternion(new THREE.Quaternion())]));
  const restHierarchy={canonicalParents:{},externalParents:{}};
  for(const[name,source]of animationSourceRest){const target=bones[name],sourceParent=source.node.parent,targetParent=target.parent;
   const sourceCanonical=animationSourceRest.has(sourceParent.name),targetCanonical=seat.restLocal.has(targetParent.name);
   if(sourceCanonical!==targetCanonical||(sourceCanonical&&sourceParent.name!==targetParent.name))throw Error('Artist pilot65 source/target parent hierarchy mismatch: '+name);
   restHierarchy.canonicalParents[name]={source:sourceParent.name,target:targetParent.name,canonical:sourceCanonical};
   if(!sourceCanonical){const sourceAncestors=[];for(let n=sourceParent;n;n=n.parent)sourceAncestors.push(n.name);
    const externalTrack=gAnim.animations.flatMap(c=>c.tracks).find(t=>sourceAncestors.some(n=>t.name===n+'.quaternion'||t.name===n+'.position'||t.name===n+'.scale'));
    if(externalTrack)throw Error('Artist pilot animated external root frame unsupported: '+externalTrack.name);
    restHierarchy.externalParents[name]={source:sourceParent.name,target:targetParent.name,sourceWorldQuaternion:source.parentWorld.toArray(),targetWorldQuaternion:targetParent.getWorldQuaternion(new THREE.Quaternion()).toArray(),sourceWorldMatrix:sourceParent.matrixWorld.toArray(),targetWorldMatrix:targetParent.matrixWorld.toArray(),animatedSourceAncestors:false};
   }
  }
  const restRetarget={source:'rider-anims.glb exact source and prepared canonical target world rest frames',formula:'inverse(targetParentRestWorld) * sourceParentRestWorld * sourceKey * inverse(sourceBoneRestWorld) * targetBoneRestWorld',worldFormula:'sourceAnimatedWorld * inverse(sourceRestWorld) * targetRestWorld',hierarchy:restHierarchy,tracks:0,unchangedTracks:0,missing:[],joints:{}};
  const retargetRotation=track=>{
   const match=/^(.+)\.quaternion$/.exec(track.name);if(!match)return;
   const name=match[1],source=animationSourceRest.get(name),target=bones[name];
   if(!source||!target){if(!restRetarget.missing.includes(name))restRetarget.missing.push(name);return;}
   if(track.getValueSize()!==4||track.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline)throw Error('Artist pilot unsupported quaternion interpolation: '+track.name);
   if(animationSourceRest.has(source.node.parent.name)&&source.node.parent.name!==target.parent.name)throw Error('Artist pilot source/target canonical parent mismatch: '+name);
   const left=target.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(source.parentWorld).normalize(),right=source.world.clone().invert().multiply(targetWorldRest.get(name)).normalize(),same=left.angleTo(new THREE.Quaternion())<1e-12&&right.angleTo(new THREE.Quaternion())<1e-12;
   restRetarget.tracks++;restRetarget.joints[name]={source:source.q.toArray(),target:seat.restLocal.get(name).q.toArray(),sourceParent:source.node.parent.name,targetParent:target.parent.name,left:left.toArray(),right:right.toArray(),same,restOffsetDeg:source.q.angleTo(seat.restLocal.get(name).q)*180/Math.PI};
   if(same){restRetarget.unchangedTracks++;return;}
   for(let i=0;i<track.values.length;i+=4)_q.fromArray(track.values,i).premultiply(left).multiply(right).normalize().toArray(track.values,i);
  };
  for(const c of gAnim.animations){
   const cl=c.clone();for(const track of cl.tracks)retargetRotation(track);
   if(c.name==='Idle_Loop')for(const track of cl.tracks){
    if(track.name==='Head.quaternion'||track.name==='neck_01.quaternion'){const rest=seat.restLocal.get(track.name.split('.')[0]);
     if(rest)for(let i=0;i<track.values.length;i+=4)_q.fromArray(track.values,i).slerp(rest.q,track.name.startsWith('Head')?.40:.15).toArray(track.values,i);
    }
   }
   if(['Idle_Loop','Idle_Talking_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop'].includes(c.name))for(const track of cl.tracks){
    const match=/^((?:index|middle|ring|pinky|thumb)_0[123]_[lr])\.quaternion$/.exec(track.name),relaxed=match&&seat.relax.get(match[1]);
    if(relaxed)for(let i=0;i<track.values.length;i+=4){_q.fromArray(track.values,i).slerp(relaxed,.92).toArray(track.values,i);}
   }
   // Female idle, conversation and walking share a partial curl without residual grip.
   const relaxedFingers=relaxedOnFootFingers&&['Idle_Loop','Idle_Talking_Loop','Walk_Loop'].includes(c.name)?relaxedOnFootFingers:null;
   if(relaxedFingers)for(const track of cl.tracks){const q=relaxedFingers.get(track.name.replace(/\.quaternion$/,''));if(q&&track.name.endsWith('.quaternion'))for(let i=0;i<track.values.length;i+=4)q.toArray(track.values,i);}
   // Several source clips omit finger tracks. Explicit relaxed tracks prevent
   // the last mounted grip from leaking into idle, walking or wardrobe previews.
   if(['Idle_Loop','Idle_Talking_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop'].includes(c.name)){
    const tracked=new Set(cl.tracks.map(t=>t.name));
    for(const [name,q]of seat.relax)if(!tracked.has(name+'.quaternion')){const target=relaxedFingers?.get(name)||q;cl.tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion',[0,cl.duration],[...target.toArray(),...target.toArray()]));}
   }
   for(const t of cl.tracks)if(t.name==='pelvis.position'&&ualPelvis){const v=t.values;for(let i=0;i<v.length;i+=3){v[i]+=herPelvis.x-ualPelvis.x;v[i+1]+=herPelvis.y-ualPelvis.y;v[i+2]+=herPelvis.z-ualPelvis.z;}}
   clips[c.name]=cl;
  }
  clips.Idle_Loop=relaxedIdle(scene,skin,bones,clips.Idle_Loop,seat.restLocal,body);
  /* ---- hair meshes, in Head space ---- */
  const hair={};
  gHair.scene.traverse(o=>{if(o.isMesh)hair[o.name]={geometry:o.geometry,material:o.material};});
  /* ---- head: the skull for the helmet ---- */
  const head=headShape(headAsset.mesh,bones.Head);
  if(headAsset.portrait99)head.chin.fromArray(headAsset.portrait99.chin);
  /* the top of the brows, in Head space: the hairline is measured from it */
  head.browTop=0.139;
  if(brows){const bp=brows.geometry.attributes.position,hi=brows.skeleton.bones.indexOf(brows.skeleton.bones.find(b=>b.name==='Head')),inv=brows.skeleton.boneInverses[hi];
   let t=-1e9;for(let i=0;i<bp.count;i++){_v.fromBufferAttribute(bp,i).applyMatrix4(inv);if(_v.y>t)t=_v.y;}if(t>-1e8)head.browTop=t;}
  head.browTop=headAsset.browTop;head.eyeX=headAsset.config.target[0];head.eyeY=headAsset.config.target[1];head.eyeZ=headAsset.config.target[2];
  const lashGeo=riderLashGeometry(THREE,headAsset.mesh,eyes,body,headAsset);
  const helmetGeo=buildHelmetGeometry(head,headAsset,body);
  const prepared={body,proportionLift,animationRestRetarget:restRetarget,scene,skin,eyes,brows,bones,seat,zones,clips,hair,head,headAsset,garmentSkin:headAsset.garmentSkin,helmetGeo,lashGeo,materials:{body:skin.material,eyes:eyes&&eyes.material,brows:brows&&brows.material},outfits:{}};
  for(const [name,source]of Object.entries(hair))hair[name]={...source,geometry:polishHairSurface(THREE,source.geometry,prepared,name)};
  return prepared;
 }

 /* Bake a comfortable standing pose into the idle itself, so previews and the
    live controller use identical arms, wrists and foot spacing. Retain the source
    breathing and head motion; mounted poses and locomotion joints are separate. */
 function relaxedIdle(scene,skin,bones,clip,rest,body){
  if(!clip)return clip;
  const F=body==='f',names=['upperarm','lowerarm','hand','thigh','calf','foot'].flatMap(n=>[n+'_l',n+'_r']);
  if(F)names.push('pelvis','spine_01','spine_03','neck_01','Head');
  const headRest=bones.Head.getWorldQuaternion(new THREE.Quaternion()),neckRest=bones.neck_01.getWorldQuaternion(new THREE.Quaternion());
  const footRest=Object.fromEntries(['l','r'].map(sd=>[sd,bones['foot_'+sd].getWorldQuaternion(new THREE.Quaternion())]));
  const p=skin.geometry.attributes.position,sole=[];
  for(let i=0;i<p.count;i++)if(p.getY(i)<.018)sole.push(i);
  const mixer=new THREE.AnimationMixer(scene),action=mixer.clipAction(clip);action.play();
  const count=Math.max(2,Math.ceil(clip.duration*30)),times=[],rotations=new Map(names.map(n=>[n,[]])),positions=[];
  const point=n=>bones[n].getWorldPosition(new THREE.Vector3());
  const setWorld=(bone,q)=>{const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());bone.quaternion.copy(parent.invert().multiply(q));bone.updateMatrixWorld(true);};
  const aim=(name,child,dir)=>{const from=point(child).sub(point(name)).normalize(),turn=new THREE.Quaternion().setFromUnitVectors(from,dir.clone().normalize());setWorld(bones[name],turn.multiply(bones[name].getWorldQuaternion(new THREE.Quaternion())));};
  const floor=()=>{scene.updateMatrixWorld(true);skin.skeleton.update();let low=Infinity;for(const i of sole)low=Math.min(low,skin.getVertexPosition(i,new THREE.Vector3()).y);return low;};
  for(let i=0;i<=count;i++){
   const time=clip.duration*i/count;mixer.setTime(time);scene.updateMatrixWorld(true);const oldFloor=floor();
   if(F){
    setWorld(bones.pelvis,new THREE.Quaternion().setFromAxisAngle(V(0,0,1),.026).multiply(bones.pelvis.getWorldQuaternion(new THREE.Quaternion())));
    setWorld(bones.spine_01,new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-.028).multiply(bones.spine_01.getWorldQuaternion(new THREE.Quaternion())));
    setWorld(bones.neck_01,bones.neck_01.getWorldQuaternion(new THREE.Quaternion()).slerp(neckRest,.65));
    setWorld(bones.Head,bones.Head.getWorldQuaternion(new THREE.Quaternion()).slerp(headRest,.82));
   }
   for(const side of [1,-1]){
    const sd=side>0?'l':'r',upper='upperarm_'+sd,lower='lowerarm_'+sd,hand='hand_'+sd;
    aim(upper,lower,V((F?(side>0?.18:.23):.32)*side,-1,-.015));
    aim(lower,hand,V((F?(side>0?.125:.155):.06)*side,-1,F?(side>0?.10:.15):.14));
    // Turn the forearm as a whole: thumb forward, palm toward the thigh.
    // This avoids twisting only the wrist against a fixed forearm.
    bones[hand].quaternion.copy(rest.get(hand).q);bones[hand].updateMatrixWorld(true);
    const axis=point(hand).sub(point(lower)).normalize(),width=point('index_01_'+sd).sub(point('pinky_01_'+sd));
    width.addScaledVector(axis,-width.dot(axis)).normalize();const target=V(0,0,1).addScaledVector(axis,-axis.z).normalize();
    const angle=Math.atan2(axis.dot(new THREE.Vector3().crossVectors(width,target)),width.dot(target));
    setWorld(bones[lower],new THREE.Quaternion().setFromAxisAngle(axis,angle).multiply(bones[lower].getWorldQuaternion(new THREE.Quaternion())));
    aim(hand,'middle_01_'+sd,V((F?.10:.04)*side,-1,.10));
    aim('thigh_'+sd,'calf_'+sd,V((F?(side>0?.04:.08):.055)*side,-1,F?(side>0?-.01:.13):-.035));
    aim('calf_'+sd,'foot_'+sd,V(.015*side,-1,F?(side>0?.035:-.065):.04));
    setWorld(bones['foot_'+sd],new THREE.Quaternion().setFromAxisAngle(V(0,1,0),side*(F?(side>0?.025:.08):.05)).multiply(footRest[sd]));
   }
   // Changing leg spread must not sink the soles through the ground.
   bones.pelvis.position.y+=oldFloor-floor();scene.updateMatrixWorld(true);
   times.push(time);positions.push(...bones.pelvis.position.toArray());
   for(const name of names){const q=bones[name].quaternion,values=rotations.get(name),n=values.length;
    if(n&&q.x*values[n-4]+q.y*values[n-3]+q.z*values[n-2]+q.w*values[n-1]<0)values.push(-q.x,-q.y,-q.z,-q.w);else values.push(q.x,q.y,q.z,q.w);}
  }
  mixer.stopAllAction();mixer.uncacheRoot(scene);
  for(const [name,r]of rest){bones[name].position.copy(r.p);bones[name].quaternion.copy(r.q);}scene.updateMatrixWorld(true);skin.skeleton.update();
  // Close the retained breathing/head tracks too, including the source's tiny seam.
  const replaced=new Set([...names.map(n=>n+'.quaternion'),'pelvis.position']),tracks=clip.tracks.filter(t=>!replaced.has(t.name)).map(t=>{const copy=t.clone(),size=copy.getValueSize();copy.values.set(copy.values.slice(0,size),copy.values.length-size);return copy;});
  for(const [name,values]of rotations)tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion',times,values));
  tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',times,positions));
  return new THREE.AnimationClip(clip.name,clip.duration,tracks);
 }

 /* Reshape the source's exaggerated muscle volumes in the bind pose. Keep joint
    centers and hand positions fixed so the same animation and rein grips still fit;
    clothing is constructed from this edited surface. */
 function slim(geo,body,L){
  if(geo.userData.slimmed)return; geo.userData.slimmed=true;
  const p=geo.attributes.position, sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const F=body==='f',thighK=F?.89:.97,bustK=F?.70:1;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i); const ax=Math.abs(x);
   if(F){
    // Include the deltoid at the shoulder, not just the arm beyond it. Blend
    // through the elbow and back to the original wrist without a sudden step.
    const arm=sm(L.arm.x-.067,L.arm.x+.022,ax)
     *(1-sm(L.hand.x-.095,L.hand.x-.006,ax))
     *sm(L.arm.y-.18,L.arm.y-.095,y)*(1-sm(L.neck.y-.005,L.neck.y+.045,y));
    const fore=sm(L.elbow.x-.065,L.elbow.x+.055,ax),a=ax<L.elbow.x?L.arm:L.elbow,b=ax<L.elbow.x?L.elbow:L.hand;
    const t=Math.max(0,Math.min(1,(ax-a.x)/(b.x-a.x))),cy=a.y+(b.y-a.y)*t,cz=a.z+(b.z-a.z)*t;
    y=cy+(y-cy)*(1-arm*(.31-.035*fore));
    z=cz+(z-cz)*(1-arm*(.29-.03*fore));
   }else if(ax>L.arm.x&&y>L.arm.y-.16){
    const inArm=sm(L.arm.x,L.arm.x+.07,ax)*(1-sm(L.hand.x-.03,L.hand.x+.01,ax));
    const k=1-(1-(ax<L.elbow.x?.95:.97))*inArm;
    y=L.arm.y+(y-L.arm.y)*k; z=L.arm.z+(z-L.arm.z)*k;
   }
   // Ease the outer thigh into the unchanged hip and knee.
   if(y<L.thigh.y&&y>L.calf.y&&ax>.015){
    const t=sm(L.calf.y+.02,L.calf.y+.16,y)*(1-sm(L.thigh.y-.12,L.thigh.y-.02,y));
    const k=1-(1-thighK)*t,cx=Math.sign(x)*L.thigh.x,cz=-.045;
    x=cx+(x-cx)*k; z=cz+(z-cz)*k;
   }
   if(bustK<1&&z>.03&&ax<.17&&y>L.neck.y-.30&&y<L.neck.y-.06){
    const t=sm(L.neck.y-.30,L.neck.y-.22,y)*(1-sm(L.neck.y-.13,L.neck.y-.06,y))*(1-sm(.12,.17,ax));
    z=.03+(z-.03)*(1-(1-bustK)*t);
   }
   p.setXYZ(i,x,y,z);
  }
  if(F){
   // Soften the sculpted biceps/forearm ridges across welded UV seams. Only
   // cross-sections move: arm length, wrists, hands and every skin weight stay fixed.
   const groups=[],lookup=new Map(),ids=[],index=geo.index;
   for(let i=0;i<p.count;i++){
    const point=V(p.getX(i),p.getY(i),p.getZ(i)),key=point.toArray().map(v=>Math.round(v*1e5)).join(',');
    let id=lookup.get(key);if(id===undefined){id=groups.length;lookup.set(key,id);groups.push({point,vertices:[],near:new Set()});}
    groups[id].vertices.push(i);ids.push(id);
   }
   for(let i=0;i<(index?index.count:p.count);i+=3)for(let j=0;j<3;j++){
    const a=ids[index?index.getX(i+j):i+j],b=ids[index?index.getX(i+(j+1)%3):i+(j+1)%3];groups[a].near.add(b);groups[b].near.add(a);
   }
   for(let pass=0;pass<3;pass++){
    const next=groups.map(g=>{
     const {x,y}=g.point,ax=Math.abs(x),weight=sm(L.arm.x-.045,L.arm.x+.035,ax)*(1-sm(L.hand.x-.12,L.hand.x-.03,ax))*sm(L.arm.y-.13,L.arm.y-.075,y);
     if(!weight||!g.near.size||y>L.neck.y)return g.point.clone();
     const mean=V(0,0,0);for(const i of g.near)mean.add(groups[i].point);mean.divideScalar(g.near.size);
     const point=g.point.clone().lerp(mean,.28*weight);point.x=x;return point;
    });
    groups.forEach((g,i)=>g.point.copy(next[i]));
   }
   for(const g of groups)for(const i of g.vertices)p.setXYZ(i,g.point.x,g.point.y,g.point.z);
  }
  // refineRiderFace recomputes seam-averaged normals after both sculpt passes.
  p.needsUpdate=true; geo.computeBoundingSphere();
 }

 /* The skull, in the Head bone's space (which is the model's own axes at bind): the helmet is made to
    this, and the drawn-back hair is tied at points on it. */
 function headShape(skin,headBone){
  const g=skin.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  const hi=skin.skeleton.bones.indexOf(headBone), inv=skin.skeleton.boneInverses[hi];
  const lo=V(1e9,1e9,1e9),hiV=V(-1e9,-1e9,-1e9);let top=-1e9;const chin=V(0,1e9,0);
  const cmp=(a,i,k)=>k===0?a.getX(i):k===1?a.getY(i):k===2?a.getZ(i):a.getW(i);
  for(let i=0;i<p.count;i++){let w=0;for(let k=0;k<4;k++)if(cmp(si,i,k)===hi)w+=cmp(sw,i,k);if(w<0.35)continue;
   _v.fromBufferAttribute(p,i).applyMatrix4(inv);
   if(Math.abs(_v.x)<0.02&&_v.z>0.03&&_v.y<chin.y)chin.copy(_v);   // the point of the chin (the jaw is shared with the neck)
   if(w<0.9)continue; lo.min(_v);hiV.max(_v);top=Math.max(top,_v.y);}
  /* the cranium: the part of the head above the ears */
  return {min:lo,max:hiV,top,chin,cx:0,cy:top-0.102,cz:(lo.z+hiV.z)*0.5-0.012,rx:(hiV.x-lo.x)*0.5,ry:0.104,rz:(hiV.z-lo.z)*0.5-0.004};
 }

 /* ---- the seat: her skeleton aimed, bone by bone, along the sculpt's own joint directions -------- */
 function buildSeat(scene,bones,grip,skin,animationScene){
  const rest=new Map();
  scene.traverse(o=>{if(o.isBone)rest.set(o.name,{q:o.quaternion.clone(),p:o.position.clone()});});
  const P=n=>bones[n].getWorldPosition(new THREE.Vector3());
  const boneY=b=>V(0,1,0).applyQuaternion(b.getWorldQuaternion(_wq)).normalize();
  const aim=(b,from,to)=>{if(from.lengthSq()<1e-12||to.lengthSq()<1e-12)return;_q.setFromUnitVectors(from.clone().normalize(),to.clone().normalize());
   b.getWorldQuaternion(_wq);_wq.premultiply(_q);b.parent.getWorldQuaternion(_pq);b.quaternion.copy(_pq.invert().multiply(_wq));b.updateMatrixWorld(true);};
  const turn=(b,axisW,ang)=>{_q.setFromAxisAngle(axisW.clone().normalize(),ang);b.getWorldQuaternion(_wq);_wq.premultiply(_q);b.parent.getWorldQuaternion(_pq);b.quaternion.copy(_pq.invert().multiply(_wq));b.updateMatrixWorld(true);};
  const d=(a,b,s)=>V((RJ[b][0]-RJ[a][0])*(s||1),RJ[b][1]-RJ[a][1],RJ[b][2]-RJ[a][2]);
  scene.updateMatrixWorld(true);
  // Isolated hand15: source Driving finger keys transported through exact
  // source/target world rest frames before posing. Curl and manual seat stay fixed.
  animationScene.updateMatrixWorld(true);
  const sourceRest=new Map(),targetRest=new Map();
  animationScene.traverse(o=>{if(rest.has(o.name))sourceRest.set(o.name,{node:o,world:o.getWorldQuaternion(new THREE.Quaternion()),parentWorld:o.parent.getWorldQuaternion(new THREE.Quaternion())});});
  for(const[name,b]of Object.entries(bones))targetRest.set(name,{world:b.getWorldQuaternion(new THREE.Quaternion()),parentWorld:b.parent.getWorldQuaternion(new THREE.Quaternion())});
  const relax=new Map(),fingerRetarget={formula:'inverse(targetParentRestWorld) * sourceParentRestWorld * sourceKey * inverse(sourceBoneRestWorld) * targetBoneRestWorld',source:'rider-anims.glb Driving_Loop first key',manualArmsUnchanged:true,curlUnchanged:true,joints:{}};
  if(grip)for(const t of grip.tracks){const m=/^((?:index|middle|ring|pinky|thumb)_0[123]_[lr])\.quaternion$/.exec(t.name);
   if(m&&bones[m[1]]){const name=m[1],b=bones[name],r0=rest.get(name).q,src=sourceRest.get(name),tar=targetRest.get(name);
    if(!src||!tar||src.node.parent.name!==b.parent.name||t.getValueSize()!==4)throw Error('Hand15 finger rest-frame mapping missing/mismatched: '+name);
    const left=tar.parentWorld.clone().invert().multiply(src.parentWorld).normalize(),right=src.world.clone().invert().multiply(tar.world).normalize(),raw=new THREE.Quaternion().fromArray(t.values,0).normalize();
    b.quaternion.copy(raw).premultiply(left).multiply(right).normalize();
    const curl=name.startsWith('thumb')?.12:name.includes('_02_')?.28:name.includes('_03_')?.18:.20;
    relax.set(name,r0.clone().slerp(b.quaternion,curl));
    fingerRetarget.joints[name]={left:left.toArray(),right:right.toArray(),raw:raw.toArray(),mapped:b.quaternion.toArray(),curl};}}
  if(Object.keys(fingerRetarget.joints).length!==30)throw Error('Hand15 expected 30 source Driving finger tracks');
  scene.updateMatrixWorld(true);
  aim(bones.pelvis,P('spine_01').sub(P('pelvis')),d('hips','spine'));
  aim(bones.spine_01,P('spine_03').sub(P('spine_01')),d('spine','chest'));
  aim(bones.spine_03,P('neck_01').sub(P('spine_03')),d('chest','neck'));
  aim(bones.neck_01,P('Head').sub(P('neck_01')),d('neck','head'));
  aim(bones.Head,boneY(bones.Head),d('head','headEnd'));
  for(const s of [1,-1]){const sd=s>0?'l':'r';
   aim(bones['upperarm_'+sd],P('lowerarm_'+sd).sub(P('upperarm_'+sd)),d('shoulder','elbow',s));
   aim(bones['lowerarm_'+sd],P('hand_'+sd).sub(P('lowerarm_'+sd)),d('elbow','wrist',s));
   /* roll the forearm so the fists stand thumbs-up, as a rider holds the reins */
   turn(bones['lowerarm_'+sd],P('hand_'+sd).sub(P('lowerarm_'+sd)),-s*1.05);
   aim(bones['hand_'+sd],P('middle_01_'+sd).sub(P('hand_'+sd)),d('wrist','hand',s));
   aim(bones['thigh_'+sd],P('calf_'+sd).sub(P('thigh_'+sd)),d('legTop','knee',s));
   aim(bones['calf_'+sd],P('foot_'+sd).sub(P('calf_'+sd)),d('knee','ankle',s));
   aim(bones['foot_'+sd],P('ball_'+sd).sub(P('foot_'+sd)),d('ankle','ball',s));
  }
  // Isolated grip17: canonical-length three-segment thumb opposition arc.
  // Full Driving thumb stays the factual mapped baseline, but hooks into middle.
  // The authored target lies on the index-side pad; the bow stays on the thumb
  // side of the actual seated palm. No scalar clamp of the driving curl.
  const authoredReinGrip={scope:'Three canonical-length thumb segments on index-side opposition arc; physical contacts/art pending',targets:{},longDigitsUnchanged:true,reinAnchorUnchanged:true};
  for(const sd of ['l','r']){
   scene.updateMatrixWorld(true);
   const names=['thumb_01_'+sd,'thumb_02_'+sd,'thumb_03_'+sd,'thumb_04_leaf_'+sd],original=names.map(P),lengths=original.slice(1).map((p,i)=>p.distanceTo(original[i])),lateral=P('index_01_'+sd).sub(P('pinky_01_'+sd)).normalize(),base=original[0],target=P('index_03_'+sd).addScaledVector(lateral,lengths[2]*.5),delta=target.clone().sub(base),distance=delta.length(),forward=delta.clone().normalize(),bow=lateral.clone().addScaledVector(forward,-lateral.dot(forward)).normalize();
   if(distance>=lengths.reduce((a,b)=>a+b,0)||bow.lengthSq()<.99)throw Error('Grip17 thumb opposition target unreachable/degenerate');
   const reach=a=>Math.hypot((lengths[0]+lengths[2])*Math.cos(a)+lengths[1],(lengths[0]-lengths[2])*Math.sin(a));
   let lo=0,hi=Math.PI*.5;for(let i=0;i<60;i++){const a=(lo+hi)*.5;if(reach(a)>distance)lo=a;else hi=a;}const curvature=(lo+hi)*.5,beta=-Math.atan2((lengths[0]-lengths[2])*Math.sin(curvature),(lengths[0]+lengths[2])*Math.cos(curvature)+lengths[1]),angles=[beta+curvature,beta,beta-curvature],points=[base.clone()];
   for(let i=0;i<3;i++)points.push(points[i].clone().addScaledVector(forward,lengths[i]*Math.cos(angles[i])).addScaledVector(bow,lengths[i]*Math.sin(angles[i])));
   for(let i=0;i<3;i++){const from=P(names[i+1]).sub(P(names[i])),to=points[i+1].clone().sub(points[i]);aim(bones[names[i]],from,to);}
   authoredReinGrip.targets[sd]={target:target.toArray(),actualTip:P(names[3]).toArray(),tipError:P(names[3]).distanceTo(target),thumbSide:lateral.toArray(),forward:forward.toArray(),bow:bow.toArray(),canonicalLengths:lengths,curvatureDeg:curvature*180/Math.PI,anglesDeg:angles.map(a=>a*180/Math.PI),points:points.map(p=>p.toArray()),offset:lengths[2]*.5};
  }
  scene.updateMatrixWorld(true);
  skin.skeleton.update();
  const local=new Map(),world=new Map(),footContacts={};
  scene.traverse(o=>{if(!o.isBone)return;local.set(o.name,{q:o.quaternion.clone(),p:o.position.clone()});world.set(o.name,{q:o.getWorldQuaternion(new THREE.Quaternion()),p:o.getWorldPosition(new THREE.Vector3())});});
  /* the role rig's joints: where each role bone stands in the seat */
  const jp={hips:P('pelvis'),spine:P('spine_01'),chest:P('spine_03'),neck:P('neck_01'),head:P('Head')};
  for(const s of [1,-1]){const S=s>0?'R':'L',sd=s>0?'l':'r';
   jp['arm'+S]=P('upperarm_'+sd);jp['fore'+S]=P('lowerarm_'+sd);jp['hand'+S]=P('hand_'+sd);
   jp['thigh'+S]=P('thigh_'+sd);jp['shin'+S]=P('calf_'+sd);jp['foot'+S]=P('foot_'+sd);
   // Measure the actual boot sole at the ball of this character's foot. The
   // legacy sculpt's ankle offset is not the new character's contact point.
   const ankle=jp['foot'+S],ball=P('ball_'+sd),forward=ball.clone().sub(ankle).normalize(),
    up=V(0,1,0).addScaledVector(forward,-forward.y).normalize(),right=V().crossVectors(forward,up).normalize(),
    indices=skin.geometry.attributes.skinIndex,weights=skin.geometry.attributes.skinWeight,near=[];
   for(let i=0;i<indices.count;i++){
    let owned=0;for(const getter of ['getX','getY','getZ','getW'])if(['foot_'+sd,'ball_'+sd].includes(skin.skeleton.bones[indices[getter](i)]?.name))owned+=weights[getter](i);
    if(owned<.65)continue;
    const p=skin.getVertexPosition(i,new THREE.Vector3());skin.localToWorld(p);
    const delta=p.clone().sub(ball);if(Math.abs(delta.dot(forward))<.045&&Math.abs(delta.dot(right))<.04)near.push({p,height:delta.dot(up),index:i});
   }
   if(near.length){const lowest=Math.min(...near.map(p=>p.height)),sole=near.filter(p=>p.height<=lowest+.008),contact=V();for(const p of sole)contact.add(p.p);contact.multiplyScalar(1/sole.length);
    footContacts[S]={point:contact.sub(ankle),forward:ball.sub(ankle),samples:sole.length,vertices:sole.map(p=>p.index)};}
   /* the middle of her fist, for the rein to leave from */
   jp['fist'+S]=P('hand_'+sd).lerp(P('middle_02_'+sd),0.62);
  }
  /* back to the T-pose: the kit is what every rider is cloned from */
  scene.traverse(o=>{if(o.isBone){const r=rest.get(o.name);o.quaternion.copy(r.q);o.position.copy(r.p);}});
  scene.updateMatrixWorld(true);
  return {local,world,joints:jp,restLocal:rest,relax,footContacts,fingerRetarget,authoredReinGrip};
 }

 /* ---- hair for this head --------------------------------------------------------------------------
    The pack's hairstyles are made for it, but its only tied-back style is a buzz cut with a ragged edge,
    and the old procedural pieces were cut for the sculpt's much bigger head. So the drawn-back styles are
    built here: a cap of hair grown from her own scalp (her head's triangles above a hairline, lifted a few
    millimetres, with the edge carved irregular in the shader and the strands of the pack's hair texture
    running from the tie), and what is tied from it — a ponytail, a bun, a plaited braid, pigtails. Under a
    helmet they sit low, below the brim, as riders wear them. */
 function hairline(kit,gathered=false){
  const bt=kit.head.browTop;
  const K=gathered?[[0,bt+.052],[.35,bt+.046],[.80,bt+.016],[1.30,bt-.012],[1.62,bt-.022],[2.05,bt-.058],[2.60,bt-.090],[Math.PI,bt-.102]]:[[0,bt+0.043],[0.35,bt+0.041],[0.80,bt+0.029],[1.30,bt+0.004],[1.62,bt-0.010],[2.05,bt-0.058],[2.60,bt-0.090],[Math.PI,bt-0.102]];
  return th=>{const a=Math.abs(th);for(let i=1;i<K.length;i++)if(a<=K[i][0]){const t=(a-K[i-1][0])/(K[i][0]-K[i-1][0]),e=t*t*(3-2*t);return K[i-1][1]+(K[i][1]-K[i-1][1])*e;}return K[K.length-1][1];};
 }
 function tiePoint(kit,tie){const H=kit.head;
  const target=tie==='crown'?V(H.cx,H.cy+H.ry*.83,H.cz-H.rz*.42):tie==='nape'?V(H.cx,H.cy-.060,H.cz-H.rz*.84):V(H.cx,H.cy+.028,H.cz-H.rz*.97);
  return scalpPoint(THREE,kit,target,.001);
 }
 function scalpGeometry(kit,tie){
  kit.scalps=kit.scalps||{}; if(kit.scalps[tie])return kit.scalps[tie];
  const skin=kit.headAsset?.mesh||kit.skin,g=skin.geometry,pos=g.attributes.position,nor=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,idx=g.index;
  const hi=skin.skeleton.bones.indexOf(kit.bones.Head),inv=skin.skeleton.boneInverses[hi],nm=new THREE.Matrix3().getNormalMatrix(inv);
  const H=kit.head,hl=hairline(kit,tie==='gathered'),C=V(H.cx,H.cy,H.cz),td=tiePoint(kit,tie).sub(C).normalize();
  const up=Math.abs(td.y)<0.9?V(0,1,0):V(0,0,-1),ax=up.clone().sub(td.clone().multiplyScalar(up.dot(td))).normalize(),bx=td.clone().cross(ax);
  const cmp=(a,i,k)=>k===0?a.getX(i):k===1?a.getY(i):k===2?a.getZ(i):a.getW(i);
  const n=pos.count,w=new Float32Array(n),loc=new Float32Array(n*3),fade=new Float32Array(n);
  for(let i=0;i<n;i++){let hw=0;for(let k=0;k<4;k++)if(cmp(si,i,k)===hi)hw+=cmp(sw,i,k);w[i]=hw;if(hw<0.5)continue;
   _v.fromBufferAttribute(pos,i).applyMatrix4(inv);loc.set([_v.x,_v.y,_v.z],i*3);fade[i]=(_v.y-hl(Math.atan2(_v.x-H.cx,_v.z-H.cz)))/0.010;}
  const map=new Int32Array(n).fill(-1),P=[],N=[],UV=[],F=[],T=[],I=[];
  const vtx=i=>{if(map[i]>=0)return map[i];
   let x=loc[i*3];const y=loc[i*3+1],z=loc[i*3+2]; _v2.fromBufferAttribute(nor,i).applyMatrix3(nm).normalize();
   // The hair follows the skull behind the ears, never the ear's folded surface.
   if(tie==='gathered'&&y<H.browTop+.035&&z>H.cz-.065&&z<H.cz+.065){
    const side=H.rx*.85*Math.sqrt(Math.max(.2,1-((y-H.cy)/.13)**2-((z-H.cz)/.16)**2));
    if(Math.abs(x)>side){x=Math.sign(x)*side;_v2.set(x-H.cx,y-H.cy,z-H.cz).normalize();}
   }
   const d=V(x-C.x,y-C.y,z-C.z).normalize(),pol=Math.acos(Math.max(-1,Math.min(1,d.dot(td)))),az=Math.atan2(d.dot(bx),d.dot(ax));
   const volume=Math.max(0,Math.min(1,fade[i]/5));
   const off=tie==='gathered'?.004+volume*(.010+.0015*Math.sin(az*10+pol*3)*Math.sin(pol)):.0034+.003*volume;
   P.push(x+_v2.x*off,y+_v2.y*off,z+_v2.z*off);N.push(_v2.x,_v2.y,_v2.z);
   const tangent=td.clone().cross(d);if(tangent.lengthSq()<1e-8)tangent.copy(ax);tangent.addScaledVector(_v2,-tangent.dot(_v2)).normalize();T.push(tangent.x,tangent.y,tangent.z,1);
   UV.push(az/(Math.PI*2)*4,pol/Math.PI*1.7);F.push(fade[i]);map[i]=P.length/3-1;return map[i];};
  for(let t=0;t<idx.count;t+=3){const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2);
   if(w[a]<0.5||w[b]<0.5||w[c]<0.5)continue; if(Math.max(fade[a],fade[b],fade[c])<-1.3)continue;
   I.push(vtx(a),vtx(b),vtx(c));}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));geo.setAttribute('hairFade',new THREE.Float32BufferAttribute(F,1));geo.setAttribute('tangent',new THREE.Float32BufferAttribute(T,4));
  geo.setIndex(I);geo.computeBoundingSphere();
  kit.scalps[tie]=geo;return geo;
 }
 /* a tapered tube through points, strands running along it */
 function tubeGeo(pts,radii,segs,rad){
  segs=segs||28;rad=rad||12;
  const curve=new THREE.CatmullRomCurve3(pts),geo=new THREE.TubeGeometry(curve,segs,1,rad,false),pa=geo.attributes.position,uv=geo.attributes.uv,cen=V(0,0,0);
  const rAt=t=>{const f=t*(radii.length-1),i=Math.min(radii.length-2,Math.floor(f));return radii[i]+(radii[i+1]-radii[i])*(f-i);};
  for(let i=0;i<=segs;i++){const t=i/segs,rr=rAt(t);curve.getPointAt(t,cen);
   for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;_v.fromBufferAttribute(pa,k).sub(cen).multiplyScalar(rr).add(cen);pa.setXYZ(k,_v.x,_v.y,_v.z);uv.setXY(k,j/rad*2,t*3);}}
  /* close the tip */
  pa.needsUpdate=true;uv.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
 }
 function mergeGeos(list){
  let nv=0,ni=0;for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=[],braidBindings=[];let o=0;
  for(const g of list){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
   P.set(p.array,o*3);N.set(n.array,o*3);if(u)U.set(u.array,o*2);
   if(g.index)for(let k=0;k<g.index.count;k++)I.push(g.index.getX(k)+o);else for(let k=0;k<p.count;k++)I.push(k+o);
   if(g.userData.braidBinding)braidBindings.push({...g.userData.braidBinding,start:o,count:p.count});o+=p.count;g.dispose();}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(U,2));geo.setIndex(I);geo.computeBoundingSphere();if(braidBindings.length)geo.userData.braidBindings=braidBindings;return geo;
 }
 /* ---- the helmet: a shell to her skull, a peak, a harness to the chin --------------------------- */
 function buildHelmetGeometry(h,headAsset,body){
  const cx=h.cx,cy=h.cy+0.006,cz=h.cz-0.004, rx=h.rx+0.021, ry=h.ry+0.024, rz=h.rz+0.020;
  /* the brim: just above the brows at the front, over the tops of the ears, low at the back of the skull */
  const rimY=th=>rimAt(th,cy);
  const foreheadFit=createHelmetForeheadFit98(THREE,headAsset,{cx,cy,cz,clearance:.0045});
  const onShell=(th,y,out)=>{const k=Math.max(0,1-Math.pow((y-cy)/ry,2)),r=Math.sqrt(k)*(1+out);return foreheadFit.fit(th,[cx+Math.sin(th)*rx*r,y,cz+Math.cos(th)*rz*r]);};
  const NT=64,NY=20,pos=[],uv=[],idx=[];
  for(let j=0;j<=NY;j++){const v=j/NY;for(let i=0;i<=NT;i++){const u=i/NT,th=(u-0.5)*Math.PI*2;
   const yTop=cy+ry*0.999,y=yTop+(rimY(th)-yTop)*Math.pow(v,0.9);pos.push(...onShell(th,y,0));uv.push(u,v);}}
  for(let j=0;j<NY;j++)for(let i=0;i<NT;i++){const a=j*(NT+1)+i,b=a+NT+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));shell.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));shell.setIndex(idx);shell.computeVertexNormals();
  /* a rolled edge round the brim so it reads as a thing with thickness */
  const rimPts=[];for(let i=0;i<=NT;i++){const th=(i/NT-0.5)*Math.PI*2;rimPts.push(V(...onShell(th,rimY(th),0.004)));}
  const rim=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts,true),NT,0.0042,6,true);
  /* the peak: out from the brim across the front, dipping a little */
  const pk=[],pu=[],pi=[],NP=24,NW=6,span=0.36;
  for(let w=0;w<=NW;w++){const f=w/NW;for(let i=0;i<=NP;i++){const th=(i/NP-0.5)*Math.PI*2*span;const e=onShell(th,rimY(th),0.003);
   const out=0.050*f*Math.pow(Math.cos((i/NP-0.5)*Math.PI),0.6);const nx=Math.sin(th),nz=Math.cos(th);pk.push(e[0]+nx*out,e[1]-0.002-0.006*f*f,e[2]+nz*out);pu.push(i/NP,f);}}
  for(let w=0;w<NW;w++)for(let i=0;i<NP;i++){const a=w*(NP+1)+i,b=a+NP+1;pi.push(a,a+1,b,b,a+1,b+1);}
  const peak=new THREE.BufferGeometry();peak.setAttribute('position',new THREE.Float32BufferAttribute(pk,3));peak.setAttribute('uv',new THREE.Float32BufferAttribute(pu,2));peak.setIndex(pi);peak.computeVertexNormals();
  const straps=buildHelmetHarness(THREE,h,headAsset,body,{onShell,rimY,cy,cz});
  const foreheadFitEvidence=foreheadFit.evidence();shell.userData.helmetForehead98=foreheadFitEvidence;foreheadFit.dispose();
  return {shell,rim,peak,straps,cx,cy,cz,rx,ry,rz,rimY,foreheadFitEvidence};
 }

 /* ------------------------------------------------------------------ shaders ------------------- */
 /* One set of uniforms per rider, shared by every material she wears. */
 function riderUniforms(kit){
  const z=kit.zones,ref=SKIN_REF[kit.body];
  return {uRunway:{value:kit.body==='f'?1:0},uFaceBind:{value:kit.skin.skeleton.boneInverses[kit.skin.skeleton.bones.indexOf(kit.bones.Head)].clone()},uSkin:{value:new THREE.Color(DEF_SKIN)},uSkinW:{value:1},uBootMesh:{value:0},uBootRef:{value:0.1},uSkinRef:{value:new THREE.Vector3(...ref)},
   uShirt:{value:new THREE.Color('#3d4a6e')},uPants:{value:new THREE.Color('#cfc6ae')},uBoot:{value:new THREE.Color('#3b2a14')},
   uClothes:{value:new THREE.Vector4(0,0,0,0)},uTailor:{value:new THREE.Vector4(0,0,0,0)},uHair:{value:new THREE.Color('#4a2e1c')},uEye:{value:new THREE.Color('#6b3f1f')},uEyeW:{value:0},uOutfit:{value:0},uTopOnly:{value:0},uFitted:{value:0},uCollared:{value:0},uNeckReserve:{value:new THREE.Vector2()},
   uZ1:{value:new THREE.Vector4(z.neckY,z.neckZ,z.waistY,z.bootY)},uZ2:{value:new THREE.Vector4(z.cuffX,z.armY,z.armZ,z.headY)},
   uHelmet:{value:0},uHelm:{value:new THREE.Vector4(0,0,0,0)},uHelmR:{value:new THREE.Vector4(0,0,0,0)}};
 }
 /* the skin tint: the chosen tone, shaded as the texture is shaded, keeping most of its local colour
    (lips, cheeks, knuckles) as a ratio to the texture's own average */
 const SKIN_GLSL=`
vec3 riderSkin(vec3 t){ if(uSkinW<0.5)return t;
 float L=dot(t,vec3(0.2126,0.7152,0.0722)), Lr=dot(uSkinRef,vec3(0.2126,0.7152,0.0722));
 vec3 ch=(t/max(L,1e-3))/(uSkinRef/Lr);
 /* the source paints hard shadow into the face (a superhero's hollows): take the edge off it */
 return uSkin*pow(max(L/Lr,0.02),0.43)*mix(vec3(1.0),ch,0.54); }`;
 const HEAD_GLSL=`uniform vec3 uSkin,uShirt,uPants,uBoot,uHair,uEye; uniform float uSkinW,uEyeW,uOutfit,uTopOnly,uFitted,uCollared,uHelmet,uBootMesh,uBootRef; uniform vec2 uNeckReserve; uniform vec3 uSkinRef; uniform vec4 uZ1,uZ2,uHelm,uHelmR;`;
 function patchBody(mat,u){
  // TMP authored-body material: its UVs do not match the legacy superhero atlas.
  // Clear every inherited atlas input on this rider-owned clone, never the shared source.
  for(const key of ['map','normalMap','bumpMap','displacementMap','roughnessMap','metalnessMap','aoMap','lightMap','emissiveMap','alphaMap'])mat[key]=null;
  mat.color.set(0xffffff);mat.emissive.set(0x000000);mat.metalness=0;
  mat.normalScale.set(1,1);mat.roughness=.62;
  mat.userData.artistSkinMaterial={source:'shared warm uSkin; authored geometric normals',legacyAtlas:false};
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   sh.vertexShader=sh.vertexShader
    .replace('#include <common>','#include <common>\n'+HEAD_GLSL+'\nuniform mat4 uFaceBind; varying vec3 vFace; varying vec3 vBind; varying vec3 vBindN;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
 vBind=position; vBindN=normal; vFace=(uFaceBind*vec4(position,1.0)).xyz;
 { float ax=abs(position.x);
   float arm=smoothstep(uZ2.y-0.20,uZ2.y-0.14,position.y)*smoothstep(0.17,0.20,ax);
   float boot=(1.0-smoothstep(uZ1.w-0.004,uZ1.w+0.002,position.y))*(1.0-arm)*(1.0-uBootMesh);
   float rim=smoothstep(uZ1.w-0.016,uZ1.w-0.004,position.y)*boot;
   /* boots stand off the leg, and a turned top; breeches and shirt a touch of cloth */
   float cloth=(1.0-step(uZ1.x,position.y))*(1.0-arm*smoothstep(uZ2.x-0.01,uZ2.x,ax));
   transformed+=normal*(boot*(0.0055+rim*0.0022)+(1.0-boot)*cloth*0.0016)*(1.0-uOutfit); }`);
   sh.fragmentShader=sh.fragmentShader
    .replace('#include <common>','#include <common>\n'+HEAD_GLSL+'\nvarying vec3 vBind; varying vec3 vBindN;\n'+SKIN_GLSL+RIDER_FACE_GLSL+CLOTH_GLSL+GARMENT_NECK_GLSL+`
float rBand(float x,float a,float b){return step(a,x)*step(x,b);}
float rHash(vec3 p){p=fract(p*0.3183099+vec3(0.1,0.2,0.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(rHash(i),rHash(i+vec3(1,0,0)),f.x),mix(rHash(i+vec3(0,1,0)),rHash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(rHash(i+vec3(0,0,1)),rHash(i+vec3(1,0,1)),f.x),mix(rHash(i+vec3(0,1,1)),rHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rwSkinZ,rwBoot,rwSole,rwMetal,rwRough;`)
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 { float ax=abs(vBind.x), y=vBind.y;
   float rN=length(vec2(vBind.x,vBind.z-uZ1.y));
   float neckY=uZ1.x+0.042*smoothstep(0.0,-0.09,vBind.z-uZ1.y);
   float arm=smoothstep(uZ2.y-0.20,uZ2.y-0.14,y)*smoothstep(0.17,0.20,ax);
   float headZ=max(step(uZ2.w,y)*(1.0-arm),step(neckY,y)*(1.0-smoothstep(0.070,0.080,rN))*(1.0-arm));
   // Skin overlaps the sewn opening by 4 mm. The polo's draped front has
   // different projected x/depth than the chest, so keep skin to the deepest
   // V point in its narrow center strip. Retain 60 mm beneath it for the
   // different chest/garment joint blends in bent poses; cloth covers this reserve.
   float fittedNeck=garmentNeckY(vBind,uZ1.xy,uCollared,uTailor.w);
   // A bent chest projects through the front opening from a wider bind-space
   // x/depth than the garment rim. Keep the shoulder height outside this strip.
   float neckReserve=0.0;
   if(uNeckReserve.x>0.0&&ax<.170&&vBind.z>uZ1.y-.065){
    vec3 opening=vec3(clamp(vBind.x,-.060,.060),y,uZ1.y+.040);
    fittedNeck=min(fittedNeck,garmentNeckY(opening,uZ1.xy,uCollared,uTailor.w));
    neckReserve=mix(uNeckReserve.x,uNeckReserve.y,smoothstep(.060,.100,ax));
   }
   if(uTailor.w>.5&&ax<.060&&vBind.z>uZ1.y+.010){
    float poloFront=garmentNeckY(vec3(0.0,y,uZ1.y+.040),uZ1.xy,uCollared,uTailor.w);
    fittedNeck=min(fittedNeck,poloFront-.060);
   }
   headZ=mix(headZ,step(fittedNeck-.004-neckReserve,y)*(1.0-arm),uFitted);
   float hand=arm*step(uZ2.x-0.017,ax);
   float bareArm=arm*step(uZ2.x-0.30,ax)*uClothes.y;
   float keep=max(headZ,max(hand,bareArm)*uFitted);
   if(uOutfit>0.5&&keep<0.5&&(uTopOnly<.5||y>uZ1.z-.026))discard;
   if(uBootMesh>0.5&&arm<0.5&&y<uZ1.w-0.085)discard;   // inside the boot shaft
 }`)
    .replace('#include <map_fragment>',`#include <map_fragment>
 { float ax=abs(vBind.x), y=vBind.y;
   float rN=length(vec2(vBind.x,vBind.z-uZ1.y));
   float neckY=uZ1.x+0.042*smoothstep(0.0,-0.09,vBind.z-uZ1.y);
   float arm=smoothstep(uZ2.y-0.20,uZ2.y-0.14,y)*smoothstep(0.17,0.20,ax);
   float headZ=max(step(uZ2.w,y)*(1.0-arm),step(neckY,y)*(1.0-smoothstep(0.070,0.080,rN))*(1.0-arm));
   // Skin overlaps the sewn opening by 4 mm. The polo's draped front has
   // different projected x/depth than the chest, so keep skin to the deepest
   // V point in its narrow center strip. Retain 60 mm beneath it for the
   // different chest/garment joint blends in bent poses; cloth covers this reserve.
   float fittedNeck=garmentNeckY(vBind,uZ1.xy,uCollared,uTailor.w);
   // A bent chest projects through the front opening from a wider bind-space
   // x/depth than the garment rim. Keep the shoulder height outside this strip.
   float neckReserve=0.0;
   if(uNeckReserve.x>0.0&&ax<.170&&vBind.z>uZ1.y-.065){
    vec3 opening=vec3(clamp(vBind.x,-.060,.060),y,uZ1.y+.040);
    fittedNeck=min(fittedNeck,garmentNeckY(opening,uZ1.xy,uCollared,uTailor.w));
    neckReserve=mix(uNeckReserve.x,uNeckReserve.y,smoothstep(.060,.100,ax));
   }
   if(uTailor.w>.5&&ax<.060&&vBind.z>uZ1.y+.010){
    float poloFront=garmentNeckY(vec3(0.0,y,uZ1.y+.040),uZ1.xy,uCollared,uTailor.w);
    fittedNeck=min(fittedNeck,poloFront-.060);
   }
   headZ=mix(headZ,step(fittedNeck-.004-neckReserve,y)*(1.0-arm),uFitted);
   float hand=arm*step(uZ2.x-0.017,ax);
   float shortSleeve=arm*step(uZ2.x-0.31,ax)*uClothes.y;
   float skinZ=max(max(headZ,hand),shortSleeve);
   float collar=(1.0-arm)*rBand(y,neckY,neckY+0.030)*(1.0-smoothstep(0.070,0.084,rN))*(1.0-step(uZ2.w,y));
   float bootY=uZ1.w-0.075*uBootMesh;
   float boot=(1.0-step(bootY,y))*(1.0-arm);
   float sole=boot*(1.0-step(0.013,y));
   float bootTop=boot*step(bootY-0.012,y)*(1.0-uBootMesh);
   float belt=(1.0-arm)*rBand(y,uZ1.z-0.016,uZ1.z+0.016)*(1.0-skinZ);
   float buckle=belt*step(0.04,vBind.z)*step(ax,0.026);
   float pants=(1.0-arm)*(1.0-boot)*(1.0-step(uZ1.z-0.016,y));
   float kneeP=pants*rBand(y,uZ1.w+0.02,uZ1.w+0.20)*step(0.25,-sign(vBind.x)*vBindN.x)*step(ax,0.15);
   float grain=rNoise(vBind*vec3(380.0,150.0,380.0));
   vec3 cloth=riderFabric(uShirt,vBind);
   cloth=mix(cloth,riderBreeches(uPants,vBind),pants);
   cloth=mix(cloth,uBoot,boot);
   cloth=mix(cloth,uBoot*1.18+0.02,bootTop);
   cloth=mix(cloth,vec3(0.035,0.028,0.024),sole);
   cloth=mix(cloth,vec3(0.10,0.07,0.05),belt);
   cloth=mix(cloth,vec3(0.78,0.70,0.52),buckle);
   cloth=mix(cloth,vec3(0.93,0.92,0.88),collar);
   cloth*=0.95+0.06*grain*(1.0-boot);
   vec3 skin=uSkin; // Authored body uses the same linear skin uniform as the head.
   diffuseColor.rgb=mix(cloth,skin,skinZ);
   rwSkinZ=skinZ; rwBoot=boot; rwSole=sole; rwMetal=buckle;
   rwRough=mix(mix(mix(riderFabricRoughness(),0.34,boot),0.5,belt),0.85,sole);
 }`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(rwRough,roughnessFactor,rwSkinZ); roughnessFactor=mix(roughnessFactor,.62,smoothstep(-.12,-.076,vFace.y)*rwSkinZ); roughnessFactor=mix(roughnessFactor,.46,riderLip(vFace)*uRunway*.55*rwSkinZ);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=max(metalnessFactor,rwMetal*0.85);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(riderFabricNormal(nonPerturbedNormal,vBind,0.0),normal,max(rwSkinZ,rwBoot)));');
  };
  mat.customProgramCacheKey=()=>'rider-artist-body-skin-material-1';
 }
 /* skin parts of an outfit (the Ranger's bare forearms), and an outfit's hands */
 function patchOutfit(mat,u,allSkin,part,reference=0.2,cut='shirt'){
  const tailored=!['body','arms','trim'].includes(part);
  if(tailored){mat.map=null;mat.normalMap=null;mat.roughness=0.84;mat.side=['tailored','lining','legs'].includes(part)?THREE.FrontSide:THREE.DoubleSide;}
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u,{uClothRef:{value:reference}});
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBind;').replace('#include <begin_vertex>','#include <begin_vertex>\n vBind=position;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+HEAD_GLSL+'\nuniform float uClothRef; varying vec3 vBind; float rwClothSkin;\n'+SKIN_GLSL+CLOTH_GLSL)
    .replace('#include <map_fragment>',`#include <map_fragment>
 { float sk=${allSkin?'1.0':'step(uZ2.x+0.004,abs(vBind.x))*step(uZ2.y-0.14,vBind.y)'};
   float shade=clamp(pow(dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722))/uClothRef,0.60),0.40,1.6);
   vec3 cloth=${part==='contrast'?'vec3(.84,.81,.73)':part==='stitch'?'mix(uShirt,vec3(.81,.75,.61),.40)':part==='seam'?'uShirt*.79':part==='crest'?'uPants*.72':part==='shirtcollar'?'vec3(.92,.90,.83)':part==='lining'?'vec3(.84,.82,.75)':part==='lapel'?'uShirt*.76':part==='rib'?'uShirt*(.78+.04*clothWave(vBind.x+vBind.y,1100.0))':part==='piping'?'mix(uShirt,vec3(.68,.61,.44),.28)':part==='placket'?'uShirt*.88':part==='pocket'?'uShirt*.91':part==='collar'?'uShirt*.82':part==='legs'?'riderBreeches(uPants,vBind)':part==='trim'||part==='leather'?'uBoot':part==='arms'?'mix(riderFabric(uShirt,vBind),vec3(0.82,0.77,0.65),uClothes.w)':'riderFabric(uShirt,vBind)'};

   rwClothSkin=sk;
   diffuseColor.rgb=mix(cloth*${tailored?'1.0':'shade'},riderSkin(diffuseColor.rgb),sk); }`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n roughnessFactor=mix(${part==='leather'?'.46':'riderFabricRoughness()'},roughnessFactor,rwClothSkin);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=normalize(mix(${['lining','shirtcollar','collar','lapel','piping','placket','pocket','leather','contrast','stitch','seam','crest'].includes(part)?'normal':`riderFabricNormal(normal,vBind,${part==='legs'?'1.0':'0.0'})`},normal,rwClothSkin));`);
  };
  mat.customProgramCacheKey=()=>'rider-outfit-tailored-3-'+part+'-'+(allSkin?1:0)+'-'+cut;
 }
 /* hair: the grey strand texture takes the chosen colour. Under a helmet everything above the brim is
    pressed in under the shell, so long hair still falls out below it and nothing pokes through. */
 /* hair under a helmet: everything above the brim pressed in under the shell (fully in by the brim, so
    nothing shows through it) — in the shadow pass too, or the hair's tips shade the helmet from inside */
 const squashVerts=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uHelmet; uniform vec4 uHelm,uHelmR;\n'+RIM_GLSL)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
 if(uHelmet>0.5){ vec3 c=uHelm.xyz, r=uHelmR.xyz, q=transformed-c; float rim=riderRim(atan(q.x,q.z),c.y);
   float above=smoothstep(rim-0.024,rim-0.004,transformed.y); vec3 d=q/r; float n=length(d);
   if(n>0.93&&above>0.0){ transformed=mix(transformed,c+d/n*0.93*r,above); } }`);};
 function hairDepth(u){
  const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);squashVerts(sh);};
  m.customProgramCacheKey=()=>'rider-hair-depth';
  return m;
 }
 function patchBrows(mat,u){
  mat.map=null;mat.normalMap=null;mat.roughness=.85;mat.alphaTest=.25;
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vBrowUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBrowUV=uv;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uHair;varying vec2 vBrowUV;').replace('#include <map_fragment>',`#include <map_fragment>
    float grain=sin(vBrowUV.x*230.0-vBrowUV.y*7.0);
    diffuseColor.rgb=(uHair*.72+vec3(.012))*(.88+.12*grain);
    diffuseColor.a*=smoothstep(0.0,.13,vBrowUV.y)*(1.0-smoothstep(.87,1.0,vBrowUV.y))*smoothstep(0.0,.06,vBrowUV.x);`);
  };mat.customProgramCacheKey=()=>'rider-brows-natural-1';
 }
 /* Directional highlights follow each lock's UVs, with a restrained reflection
    instead of the broad varnished highlight of the original standard material. */
 function hairTangents(geometry){
  if(geometry.attributes.tangent||!geometry.index)return;
  // Three's tangent builder reads tightly packed arrays; the imported GLB uses
  // interleaved position/normal/UV buffers. Unpack them before building tangents.
  for(const name of ['position','normal','uv']){
   const source=geometry.attributes[name];if(!source.isInterleavedBufferAttribute)continue;
   const data=new Float32Array(source.count*source.itemSize);
   for(let i=0;i<source.count;i++)for(let j=0;j<source.itemSize;j++)data[i*source.itemSize+j]=j===0?source.getX(i):j===1?source.getY(i):source.getZ(i);
   geometry.setAttribute(name,new THREE.BufferAttribute(data,source.itemSize));
  }
  geometry.computeTangents();
 }
 function hairMaterial(source){
  const mat=new THREE.MeshPhysicalMaterial();THREE.MeshStandardMaterial.prototype.copy.call(mat,source);
  mat.defines={STANDARD:'',PHYSICAL:''};mat.anisotropy=.50;mat.anisotropyRotation=Math.PI/2;
  mat.specularIntensity=.72;mat.ior=1.46;return mat;
 }
 function hairFibers(shader,phase){
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef USE_ANISOTROPY
    float fiberPhase=${phase};
    float fiberResolved=1.0-smoothstep(.6,2.0,fwidth(fiberPhase));
    normal=normalize(normal+tbn[0]*cos(fiberPhase)*.035*fiberResolved);
   #endif`);
 }
 function patchHair(mat,u,brows,noSquash,strands=false){
  if(strands){mat.map=null;mat.normalMap=null;}
  mat.normalScale.set(brows?.22:.20,brows?.22:.20);mat.roughness=brows?.85:.57;
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   if(!noSquash)squashVerts(sh);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vHairUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHairUV=uv;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vHairUV;');
   hairFibers(sh,strands?'vHairUV.x*105.0+sin(vHairUV.y*4.0)*1.2':'vHairUV.x*880.0+sin(vHairUV.y*11.0)*.35');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uHair;')
    .replace('#include <map_fragment>',`#include <map_fragment>
 float sourceShade=clamp(dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722))/${HAIR_TEX_LUM.toFixed(3)},.48,1.45);
 diffuseColor.rgb=${brows?'(uHair*.72+vec3(.012))':'uHair'}*mix(1.0,sourceShade,${brows?'.40':'.16'});`);
  };
  if(strands){
   const original=mat.onBeforeCompile;
   mat.onBeforeCompile=sh=>{original(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vStrandUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvStrandUV=uv;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vStrandUV;').replace('#include <color_fragment>',`#include <color_fragment>
     float fine=vStrandUV.x*105.0+sin(vStrandUV.y*4.0)*1.2;
     float detail=(1.0-smoothstep(.5,2.0,fwidth(fine)))*sin(fine)*.035;
     float rootTone=mix(.83,1.035,smoothstep(0.0,1.9,vStrandUV.y));
     diffuseColor.rgb=uHair*(rootTone+.045*sin(vStrandUV.x*25.1327)+detail);`);
   };
  }
  mat.customProgramCacheKey=()=>'rider-hair-'+(brows?1:0)+(noSquash?'n':'')+(strands?'strands':'');
 }
 /* the cap of drawn-back hair: tinted like the rest, its edge carved into a hairline of loose strands, the
    roots there a shade darker where the scalp shows through */
 function patchScalp(mat,u){
  mat.alphaTest=0.5;mat.alphaToCoverage=true; mat.side=THREE.FrontSide;mat.normalMap=null;mat.roughness=.60;
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   squashVerts(sh);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float hairFade; varying float vFade; varying vec3 vHP; varying vec2 vCombUV;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vFade=hairFade; vHP=position;vCombUV=uv;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uHair; varying float vFade; varying vec3 vHP; varying vec2 vCombUV;\nfloat sHash(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
    .replace('#include <map_fragment>',`#include <map_fragment>
 float comb=vCombUV.x*420.0+sin(vCombUV.y*9.0)*3.0;
 float strands=sin(comb)*.045+sin(comb*2.71+1.8)*.025;
 float resolved=1.0-smoothstep(.7,2.5,fwidth(comb));
 float clumps=sin(vCombUV.x*47.0+sin(vCombUV.y*6.0)*1.4)*.045;
 diffuseColor.rgb=uHair*(.94+clumps+strands*resolved);
 { float nz=sHash(floor(vHP*vec3(1100.0,420.0,1100.0)))*0.7+sHash(floor(vHP*300.0))*0.5;
   diffuseColor.a=clamp(vFade*0.85+0.5+(nz-0.6)*0.12,0.0,1.0);
   diffuseColor.rgb*=mix(0.88,1.0,smoothstep(-0.5,2.5,vFade)); }`);
  };
  const scalpCompile=mat.onBeforeCompile;mat.onBeforeCompile=sh=>{scalpCompile(sh);hairFibers(sh,'vCombUV.x*420.0+sin(vCombUV.y*9.0)*3.0');};
  mat.customProgramCacheKey=()=>'rider-scalp';
 }
 function patchBoot(mat,u){
  mat.map=null;mat.normalMap=null;mat.roughness=.40;
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBoot;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBoot=position;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uBoot; uniform vec4 uZ1; varying vec3 vBoot;')
    .replace('#include <map_fragment>',`#include <map_fragment>
     float sole=1.0-smoothstep(.016,.024,vBoot.y),rim=smoothstep(uZ1.w+.007,uZ1.w+.017,vBoot.y);
     float grain=sin(vBoot.x*1700.0+sin(vBoot.y*1400.0))*sin(vBoot.z*1500.0);
     diffuseColor.rgb=uBoot*(.95+.024*grain+rim*.13);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.016,.014),sole);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=.39;');
  };
  mat.customProgramCacheKey=()=>'rider-boot-tailored-2';
 }
 function patchEyes(mat,u){
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uEye; uniform float uEyeW;')
    .replace('#include <map_fragment>',`#include <map_fragment>
 #ifdef USE_MAP
 { float r=distance(vMapUv,vec2(0.496,0.496)); float iris=(1.0-smoothstep(0.100,0.114,r))*smoothstep(0.036,0.048,r);
   float L=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
   diffuseColor.rgb=mix(diffuseColor.rgb,uEye*clamp(L*4.2,0.0,1.6),iris*uEyeW); }
 #endif`);
  };
  mat.customProgramCacheKey=()=>'rider-eyes';
 }

 /* ------------------------------------------------------------------ one rider ------------------ */
 function build(kit,fit){
  const root=clone(kit.scene); root.name='rider-model';
  const bones={}; let body=null,eyes=null,brows=null,face=null;
  root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh){if(/superhero/i.test(o.name))body=o;else if(/^Eyes/.test(o.name))eyes=o;else if(/^Eyebrows/.test(o.name))brows=o;else if(o.name==='Rider_Head')face=o;}
   if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  const u=riderUniforms(kit);
  const mats=[], depthMat=hairDepth(u);
  mats.push(depthMat);
  const own=(m,patch,...a)=>{const c=m.clone();patch(c,u,...a);mats.push(c);return c;};
  body.material=own(kit.materials.body,patchBody);
  if(face)face.material=own(kit.headAsset.mesh.material,patchStylizedHead,kit.headAsset,kit.body);
  if(eyes){const m=new THREE.MeshPhysicalMaterial({map:kit.materials.eyes.map,color:0xffffff,roughness:.20,metalness:0,clearcoat:.7,clearcoatRoughness:.09,ior:1.4,side:THREE.DoubleSide});patchStylizedEyes(m,u,kit.headAsset,kit.body);eyes.material=m;mats.push(m);}
  if(brows){brows.material=own(kit.materials.brows,patchBrows);brows.castShadow=false;}
  const hb=bones.Head,hairRestBind=kit.skin.skeleton.boneInverses[kit.skin.skeleton.bones.indexOf(kit.bones.Head)].clone().invert();
  if(kit.lashGeo){const material=new THREE.MeshBasicMaterial({color:0x090605});const lashes=new THREE.Mesh(kit.lashGeo,material);lashes.name='rider-eyelashes';lashes.frustumCulled=false;hb.add(lashes);mats.push(material);}
  /* helmet: built once per kit, dressed per rider */
  const hg=kit.helmetGeo;
  u.uHelm.value.set(hg.cx,hg.cy,hg.cz,0); u.uHelmR.value.set(hg.rx-0.006,hg.ry-0.006,hg.rz-0.006,hg.rimY(Math.PI*0.5));
  const helmMat=new THREE.MeshStandardMaterial({color:0x2e2e38,roughness:0.5,metalness:0.02,side:THREE.DoubleSide});
  const strapMat=new THREE.MeshStandardMaterial({color:0x17120f,roughness:0.6,metalness:0.05});
  mats.push(helmMat,strapMat);
  const helmet=new THREE.Group();helmet.name='rider-helmet';
  for(const g of [hg.shell,hg.rim,hg.peak]){const m=new THREE.Mesh(g,helmMat);m.castShadow=true;m.receiveShadow=true;helmet.add(m);}
  for(const g of hg.straps){const m=new THREE.Mesh(g,strapMat);m.castShadow=false;helmet.add(m);}
  const mixer=new THREE.AnimationMixer(root), actions={};
  const action=name=>{const c=kit.clips[CLIP[name]||name];if(!c)return null;if(!actions[name]){const a=mixer.clipAction(c);a.enabled=true;a.setEffectiveWeight(0);a.play();actions[name]=a;}return actions[name];};
  const dropHair=g=>g.traverse(o=>{if(!o.isMesh)return;o.userData.hairMassResource?.dispose();if(o.userData.ownMat)o.material.dispose();if(o.userData.ownGeo)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});
  const rig={kit,root,bones,body,eyes,brows,face,u,helmet,mixer,action,actions,mats,hair:null,outfit:null,outfitId:'riding',look:null,disposed:false};
  const hairMass=createHairMassResources({THREE,rig,restHeadWorld:hairRestBind,allowedStyles:['waves']});
  rig.updateHairMass=hairMass.update;rig.hairMassEvidence=hairMass.evidence;

  rig.setHair=(style,color,helmetOn)=>{
   if(rig.hair){hb.remove(rig.hair);dropHair(rig.hair);}
   rig.hair=null;
   let h=RIDER_HAIR.find(x=>x.id===style)||RIDER_HAIR[0];
   const g=new THREE.Group();g.name='hair-'+h.id;let nativeCap=false;
   /* space buns cannot go under a helmet: she wears them as one low bun until it comes off */
   if(helmetOn&&h.id==='buns')h=RIDER_HAIR.find(x=>x.id==='bun');
   const base=(kit.hair.Hair_Long||kit.hair[Object.keys(kit.hair)[0]]).material;   // the pack's strand texture
   const put=(geo,mat,o)=>{if(mat?.isMeshPhysicalMaterial)hairTangents(geo);
    const continuous=!(o&&o.inst)&&!(o&&o.noDepth)?hairMass.createMesh({geometry:geo,material:mat,style:h.id,depthMaterial:depthMat}):null,flexible=!continuous&&!(o&&o.inst)&&geo.userData.flexibleHair,m=continuous||(o&&o.inst?geo:flexible?new THREE.SkinnedMesh(geo,mat):new THREE.Mesh(geo,mat));
    // Head-local lengths borrow the body skeleton; their current world inverse
    // cancels the Head parent while roots with Head100% retain exact placement.
    if(flexible){m.bindMode=THREE.AttachedBindMode;m.bind(body.skeleton,hairRestBind);m.userData.flexibleHair=true;}
    m.userData.ownMat=true;m.userData.ownGeo=!!(o&&o.ownGeo);
    if(!continuous&&!(o&&o.noDepth))m.customDepthMaterial=depthMat;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;g.add(m);return m;};
   const addMesh=(name,dim)=>{const src=kit.hair[name];if(!src)return;const mat=hairMaterial(src.material);if(dim)mat.color.setScalar(dim);patchHair(mat,u,false);const geo=h.shape&&name===h.mesh?(h.id==='waves'?shapeWaveHair:shapeHair)(src.geometry,h.shape,kit.head,THREE,kit):src.geometry;if(geo.userData.proceduralHair){nativeCap=true;patchHair(mat,u,false,false,true);}put(geo,mat,{ownGeo:geo!==src.geometry});};
   if(h.mesh)addMesh(h.mesh); if(h.extra)addMesh(h.extra);
   if(h.scalp&&!nativeCap&&h.detail!=='ringlets'){
    if(!h.mesh&&!['coils','croppedcoils','twists'].includes(h.detail)){const crownMat=hairMaterial(base);patchHair(crownMat,u,false);put(kit.gatheredCrown||(kit.gatheredCrown=gatheredCrown(THREE,kit.hair.Hair_Long.geometry,kit)),crownMat);}
    const cap=hairMaterial(base);patchScalp(cap,u);
    let scalp=scalpGeometry(kit,!h.mesh&&!['coils','croppedcoils','twists'].includes(h.detail)?'gathered':'back');
    if(h.detail==='coils'){
     scalp=scalp.clone();const p=scalp.attributes.position,H=kit.head;
     for(let i=0;i<p.count;i++)p.setXYZ(i,H.cx+(p.getX(i)-H.cx)*1.10,H.cy+(p.getY(i)-H.cy)*1.10,H.cz+(p.getZ(i)-H.cz)*1.10);
     scalp.computeBoundingSphere();
    }
    put(scalp,cap,{ownGeo:h.detail==='coils'}).castShadow=false;

   }
   if(h.detail){
    const pieces=hairDetails({THREE,kit,style:h.detail,helmet:helmetOn,tube:tubeGeo,merge:mergeGeos,tiePoint});
    for(const geo of pieces.hair){const mat=hairMaterial(base);patchHair(mat,u,false,false,true);put(geo,mat,{ownGeo:true});}
    if(pieces.ties.length)put(mergeGeos(pieces.ties),new THREE.MeshStandardMaterial({color:0x30251d,roughness:0.85}),{ownGeo:true,noDepth:true});
    if(pieces.ribbon.length)put(mergeGeos(pieces.ribbon),new THREE.MeshStandardMaterial({color:0x7b3548,roughness:0.8,side:THREE.DoubleSide}),{ownGeo:true,noDepth:true});
   }
   hb.add(g);rig.hair=g;rig.updateHairMass();
  };
  const dropMeshes=list=>{for(const m of list){m.parent&&m.parent.remove(m);const k=mats.indexOf(m.material);if(k>=0)mats.splice(k,1);m.material.dispose();if(m.skeleton)m.skeleton.dispose();}};
  const skinned=(s,mat)=>{const m=new THREE.SkinnedMesh(s.geometry,mat);m.name=s.name;
   m.bind(new THREE.Skeleton(s.skeleton.bones.map(b=>bones[b.name]),s.skeleton.boneInverses),s.bindMatrix);
   m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;body.parent.add(m);return m;};
  /* The riding kit's boots are real boots — the Stable outfit's, which are a rider's tall boots — in the
     wardrobe's boot colour. A painted boot on the body kept the shape of a bare foot, toes and all. */
  rig.setBoots=on=>{
   if(!on){if(rig.boots){dropMeshes(rig.boots);rig.boots=null;}u.uBootMesh.value=0;return;}
   if(rig.boots){u.uBootMesh.value=1;return;}
   outfitFor(kit,'peasant').then(src=>{
    if(rig.disposed||rig.boots||riderOutfit(rig.outfitId).source!=='riding')return;
    const feet=src.meshes.filter(m=>/Feet/.test(m.name)); if(!feet.length)return;
    rig.boots=feet.map(sm=>{const mat=sm.material.clone();patchBoot(mat,u);mats.push(mat);return skinned(sm,mat);});
    u.uBootRef.value=src.bootRef||0.1; u.uBootMesh.value=1;
   }).catch(e=>console.warn('rider boots failed to load',e));
  };
  rig.setOutfit=(id,cb)=>{
   const outfit=riderOutfit(id);id=outfit.id;
   rig.outfitId=id;
   u.uClothes.value.set(outfit.design,outfit.cut==='short'?1:0,outfit.cut==='sweater'?1:0,outfit.cut==='gilet'?1:0);
   const cut=garmentCut(outfit);u.uTailor.value.set(cut.formal?1:0,cut.vest?1:0,outfit.category==='Ranch'?1:0,cut.polo?1:0);u.uCollared.value=cut.collared&&!cut.cardigan?1:0;
   // Reserves measured over idle/talk/walk/jog/sprint/seated opening coverage.
   // Geometry and cloth depth testing cover the skin below the visible rim.
   const neckReserve=({overshirt:[.024,.040],knit:[.058,.058]})[cut.family]||[0,0];u.uNeckReserve.value.set(...neckReserve);
   const done=()=>{u.uOutfit.value=rig.outfit?1:0;u.uTopOnly.value=0;u.uFitted.value=rig.outfit?.meshes.some(m=>m.name==='Tailored_Body')?1:0;rig.setBoots(outfit.source==='riding');if(rig.refreshAccessories)rig.refreshAccessories();if(cb)cb();};
   if(rig.outfit&&rig.outfit.id===id)return done();
   if(rig.outfit){dropMeshes(rig.outfit.meshes);rig.outfit=null;}
   u.uOutfit.value=0;
   outfitFor(kit,id).then(src=>{
    if(rig.disposed||rig.outfitId!==id||rig.outfit)return;
    const meshes=src.meshes.map(sm=>{
     const mat=sm.material.clone(),feet=/Feet/.test(sm.name),part=sm.clothPart|| (sm.name==='Tailored_Collars'?'collar':/^Tailored/.test(sm.name)?'tailored':/Legs/.test(sm.name)?'legs':/Belt|Bracer/.test(sm.name)?'trim':/Arms/.test(sm.name)?'arms':'body');
     if(feet)patchBoot(mat,u);else if(sm.name!=='Sewn_Buttons')patchOutfit(mat,u,/Regular/.test(sm.material.name),part,src.refs.get(sm)||0.2,outfit.cut);
     mats.push(mat);return skinned(sm,mat);
    });
    if(outfit.source!=='riding')u.uBootRef.value=src.bootRef||0.1;
    rig.outfit={id,meshes};done();
   }).catch(e=>{if(rig.disposed||rig.outfitId!==id)return;console.warn('rider outfit failed to load',id,e);rig.setOutfit('riding',cb);});
  };
  rig.refreshAccessories=()=>{
   const f=rig.accessoryConfig;if(!f||rig.disposed)return;
   const key=[f.eyewear,f.earrings,f.neckwear,f.neckwear!=='none'?f.outfit:''].join('|'),source=f.neckwear!=='none'?rig.outfit:null;
   if(rig.accessoryKey===key&&rig.accessorySource===source)return;
   if(rig.accessories)rig.accessories.dispose();
   rig.accessories=buildAccessories(THREE,kit,bones,f,source?.meshes||[],body.parent);rig.accessoryKey=key;rig.accessorySource=source;
  };
  /* the whole look; a helmet or a new style rebuilds the hair, colours only move uniforms */
  rig.setLook=f=>{
   f=f||{};
   const bodyId=kit.body, style=riderHairId(f.hairStyle,bodyId), helm=f.helmet&&f.helmet!=='none'?f.helmet:(f.helmet==='none'?null:'#2e2e38');
   u.uShirt.value.set(f.shirt||'#3d4a6e'); u.uPants.value.set(f.pants||'#cfc6ae'); u.uBoot.value.set(f.boots||'#3b2a14');
   u.uSkin.value.set(f.skin||DEF_SKIN); u.uSkinW.value=1;
   u.uHair.value.set(f.hair||'#4a2e1c');
   const eye=RIDER_EYES.find(e=>e.id===f.eyes); if(eye){u.uEye.value.set(eye.col);u.uEyeW.value=eye.id==='brown'?0:1;}else u.uEyeW.value=0;
   u.uHelmet.value=helm?1:0;
   if(helm){helmMat.color.set(helm);if(helmet.parent!==hb)hb.add(helmet);}else if(helmet.parent)helmet.parent.remove(helmet);
   const key=style+'|'+(helm?1:0);   // the colour is a uniform: only the style and the helmet rebuild her hair
   if(rig.look!==key){rig.setHair(style,f.hair||'#4a2e1c',!!helm);rig.look=key;}
   const {freckles,paint,legs,feet,hands,...pieces}=accessoryFit(f);rig.accessoryConfig={...pieces,outfit:f.outfit||'riding'};   // only what is a thing of its own is built anew
   rig.setOutfit(f.outfit||'riding');rig.refreshAccessories();
  };
  rig.dispose=()=>{
   rig.disposed=true;
   try{mixer.stopAllAction();mixer.uncacheRoot(root);}catch(e){}
   if(rig.hair)dropHair(rig.hair);hairMass.dispose();
   if(rig.accessories)rig.accessories.dispose();
   if(rig.outfit)dropMeshes(rig.outfit.meshes);
   if(rig.boots)dropMeshes(rig.boots);
   for(const m of mats){try{m.dispose();}catch(e){}}
  };
  rig.setLook(fit);
  return rig;
 }
 /* Read the texture through each garment's UVs, once: shirt, leather and trousers
    share atlases but need their own brightness reference when the player dyes them. */
 function clothReference(mesh){
  try{
   const img=mesh.material.map&&mesh.material.map.image;if(!img)return 0.2;
   const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.drawImage(img,0,0,128,128);
   const d=x.getImageData(0,0,128,128).data,uv=mesh.geometry.attributes.uv;
   const lin=v=>{v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
   let sum=0,n=0;
   for(let i=0;i<uv.count;i+=3){const px=Math.min(127,Math.max(0,Math.floor(uv.getX(i)*128))),py=Math.min(127,Math.max(0,Math.floor(uv.getY(i)*128))),o=(py*128+px)*4;
    sum+=0.2126*lin(d[o])+0.7152*lin(d[o+1])+0.0722*lin(d[o+2]);n++;}
   return Math.max(0.02,sum/Math.max(1,n));
  }catch(e){return 0.2;}
 }
 function outfitFor(kit,id){
  const outfit=riderOutfit(id),cut=garmentCut(outfit);
  if(!kit.outfits[id]){
   const makeTops=()=>{const top=tailoredTop(THREE,kit,outfit),meshes=[];
    if(cut.formal||cut.vest||cut.cardigan)meshes.push(tailoredTop(THREE,kit,outfit,'lining'));
    const legs=tailoredLegs(THREE,kit,outfit);meshes.push(top,legs,...sewnDetails(THREE,top,outfit,kit),...waistband(THREE,kit,legs));return meshes;};
   if(outfit.source==='riding')kit.outfits[id]=Promise.resolve({meshes:makeTops(),refs:new Map()});
   else kit.outfits[id]=file('outfit-peasant-'+kit.body+'.glb').then(g=>{
    const meshes=makeTops(),refs=new Map();g.scene.updateMatrixWorld(true);
    g.scene.traverse(o=>{if(o.isSkinnedMesh&&/Feet/.test(o.name)){for(const boot of ridingBoots(THREE,kit,o)){meshes.push(boot);refs.set(boot,.1);}}});
    const feet=meshes.find(m=>/Feet/.test(m.name));return {meshes,refs,bootRef:feet?refs.get(feet):0.1};
   }).catch(e=>{delete kit.outfits[id];throw e;});
  }
  return kit.outfits[id];
 }

 /* ------------------------------------------------------------------ the old rig's language ----- */
 /* R is the game's rider object (makeRider). Give it role bones on her joints, the fit, the sync, and
    the walking; leave the seat and the IK to the game. */
 function adoptRider(R,rig,opt){
  opt=opt||{};
  const kit=rig.kit, J=kit.seat.joints;
  const by={},list=[];
  for(const r of ROLES){
   const b=new THREE.Bone();b.name=r;
   const par=ROLE_PARENT[r], jp=J[r];
   if(par){const pp=J[par];b.position.set(jp.x-pp.x,jp.y-pp.y,jp.z-pp.z);by[par].add(b);}else b.position.copy(jp);
   b.userData.rest=b.position.clone(); b.userData.h=[jp.x,jp.y,jp.z];
   by[r]=b;list.push(b);
  }
  R.sk={root:by.hips,by,list,ubc:true};
  for(const S of ['L','R'])if(kit.seat.footContacts[S])by['foot'+S].userData.soleContact=kit.seat.footContacts[S];
  R.rig=rig; R.mesh=rig.body; R.walkScale=1;
  /* the legacy uniform bag some callers still poke (tack-wardrobe's old recolour): harmless here */
  rig.body.material.userData.u=rig.body.material.userData.u||{};
  R.fitG.add(rig.root); R.fitG.add(by.hips);
  /* the rein leaves from the middle of each fist */
  for(const s of [1,-1]){const S=s>0?'R':'L',f=J['fist'+S],w=J['hand'+S],anchor=s>0?R.handR:R.handL;
   by['hand'+S].add(anchor);anchor.position.set(f.x-w.x,f.y-w.y,f.z-w.z);}
  /* her bones, parents first, each with its seat pose and its role (if it has one) */
  const order=[];
  const roleOf={};for(const r of ROLES)roleOf[ROLE_BONE[r]]=r;
  rig.root.traverse(o=>{if(!o.isBone)return;const s=kit.seat.local.get(o.name),w=kit.seat.world.get(o.name);
   order.push({bone:o,role:roleOf[o.name]||null,lq:s.q,lp:s.p,wq:w.q,parentBone:o.parent&&o.parent.isBone?o.parent:null});});
  const idx=new Map(order.map((e,i)=>[e.bone,i]));
  for(const e of order)e.pi=e.parentBone?idx.get(e.parentBone):-1;
  const W=order.map(()=>new THREE.Quaternion()), D={};
  const rootParentQ=new THREE.Quaternion();   // the armature node above the root bone: identity in these files
  {let p=order[0].bone.parent;const q=new THREE.Quaternion();while(p&&p!==rig.root){q.premultiply(p.quaternion);p=p.parent;}rootParentQ.copy(q);}
  let mode='seat',gaitPhase=0;
  /* the role rig's rotations from rest, down the chain */
  const roleWorld=()=>{for(const r of ROLES){const b=by[r],p=ROLE_PARENT[r];D[r]=D[r]||new THREE.Quaternion();if(p)D[r].multiplyQuaternions(D[p],b.quaternion);else D[r].copy(b.quaternion);}};
  R._sync=()=>{
   rig.ungesture?.();
   if(mode!=='seat'){mode='seat';for(const k in rig.actions)rig.actions[k].setEffectiveWeight(0);}
   roleWorld();
   for(let i=0;i<order.length;i++){const e=order[i],Wp=e.pi>=0?W[e.pi]:rootParentQ;
    if(e.role){W[i].multiplyQuaternions(D[e.role],e.wq);e.bone.quaternion.copy(_q.copy(Wp).invert().multiply(W[i]));}
    else{e.bone.quaternion.copy(e.lq);W[i].multiplyQuaternions(Wp,e.lq);}
    e.bone.position.copy(e.lp);}
   /* the hips carry the rise out of the saddle: her pelvis goes where the role hips went */
   /* (the root bone sits at the origin in these files, so only its turn stands between the two) */
   const pe=order[idx.get(rig.bones.pelvis)],pp=pe.pi>=0?W[pe.pi]:rootParentQ;
   pe.bone.position.copy(_v.copy(by.hips.position).applyQuaternion(_q.copy(pp).invert()));
   rig.root.updateMatrixWorld(true);rig.updateHairMass();
  };
  /* ...and the other way, after the mixer has had her: the role bones follow, for anyone reading them */
  const _mi=new THREE.Matrix4(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_wqq=new THREE.Quaternion();
  const syncBack=()=>{
   R.fitG.updateMatrixWorld(true); _mi.copy(R.fitG.matrixWorld).invert();
   for(const r of ROLES){const b=rig.bones[ROLE_BONE[r]];_m.multiplyMatrices(_mi,b.matrixWorld);_m.decompose(_p,_wqq,_s);
    const e=order[idx.get(b)];D[r]=D[r]||new THREE.Quaternion();D[r].multiplyQuaternions(_wqq,_q2.copy(e.wq).invert());
    const p=ROLE_PARENT[r],rb=by[r];
    if(p)rb.quaternion.copy(_q.copy(D[p]).invert().multiply(D[r]));else{rb.quaternion.copy(D[r]);rb.position.copy(_p);}}
   R.fitG.updateMatrixWorld(true);
  };
  /* aim a bone so it points (towards its child) along a world direction, blended in by wt */
  const _aq=new THREE.Quaternion(),_aw=new THREE.Quaternion(),_ap=new THREE.Quaternion(),_a0=new THREE.Vector3(),_a1=new THREE.Vector3();
  const aimW=(b,child,dirW,wt)=>{if(!b||!child)return;b.updateMatrixWorld(true);b.getWorldPosition(_a0);child.getWorldPosition(_a1);_a1.sub(_a0);
   if(_a1.lengthSq()<1e-10)return;_aq.setFromUnitVectors(_a1.normalize(),dirW.normalize());b.getWorldQuaternion(_aw);_aw.premultiply(_aq);
   b.parent.getWorldQuaternion(_ap);_ap.invert().multiply(_aw);b.quaternion.slerp(_ap,wt);b.updateMatrixWorld(true);};
  /* On foot: idle, walk, jog and sprint, weighted by speed and kept in step with each other; and what
     on-foot says she is doing besides: o.air (0..1) how much she is off the ground (the library's
     in-air pose; the game moves her), o.land how far through coming down (its landing, played by
     hand), o.roll the same for a roll out of a long drop, o.swim (0..1) how much she is swimming and
     o.swimMove how much of that is a stroke rather than treading water, and o.climb (0..1) with
     o.climbPh, a climbing motion laid over the rest (the library has no climb). The clip weights
     always sum to one, or the mixer lets the T-pose show through the gap. */
  const groundSupport=createGroundSupport(THREE),floorInverse=new THREE.Matrix4(),floorMesh=new THREE.Matrix4();
  const lowestSole=()=>{
   const feet=[];rig.root.traverseVisible(m=>{if(m.isSkinnedMesh&&(m.userData.riderSurfaceRole==='footwear'||/Feet/.test(m.name)))feet.push(m);});
   if(!feet.length)feet.push(rig.body);
   // Attached skinned meshes refresh bindMatrixInverse in updateMatrixWorld.
   rig.root.updateWorldMatrix(true,false);rig.root.updateMatrixWorld(true);
   floorInverse.copy(rig.root.matrixWorld).invert();let lowest=Infinity;
   for(const mesh of feet){floorMesh.multiplyMatrices(floorInverse,mesh.matrixWorld);lowest=Math.min(lowest,groundSupport.minimum(mesh,floorMesh));}
   return Number.isFinite(lowest)?lowest:0;
  };
  // Build support hulls during adoption, not the first walking frame.
  rig.root.traverse(m=>{if(m.isSkinnedMesh&&(m.userData.riderSurfaceRole==='footwear'||/Feet/.test(m.name)))groundSupport.prepare(m);});
  const SIT_HIP=.062,SIT_ANKLE=.075;   // hip joint above the seat, ankle joint above the sole, metres
  const _pt=new THREE.Vector3(),_pu=new THREE.Vector3();R.boneAt=(name,out)=>{const b=rig.bones[name];if(!b)return null;return b.getWorldPosition(out);};
  const strides=new Array(20).fill(0);let runLift=null,softLift=null;   // how high she must be for the lower foot to stand, once round a stride
  R.locomote=(dt,o)=>{
   rig.ungesture?.();o=o||{}; const sp=Math.abs(o.speed||0), back=(o.speed||0)<-0.05;
   const fresh=mode!=='clip';if(fresh){mode='clip';rig.mixer.stopAllAction();for(const k in rig.actions){rig.actions[k].play();rig.actions[k].setEffectiveWeight(0);}}
   const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
   const pose=o.pose||null, idleK=pose||'idle';
   const idle=rig.action(idleK),walk=rig.action('walk'),jog=rig.action('jog'),sprint=rig.action('sprint'),inAir=rig.action('Jump_Loop'),landing=rig.action('Jump_Land');
   const roll=rig.action('Roll'),swimF=rig.action('Swim_Fwd_Loop'),swimI=rig.action('Swim_Idle_Loop');
   const mv=sm(0.05,0.55,sp),run=sm(1.9,2.9,sp),fast=sm(3.9,5.0,sp);
   let rem=1; const take=v=>{v=Math.max(0,Math.min(rem,v||0));rem-=v;return v;};
   /* sitting down (a bench, a log, a swing): o.sit (0..1) how far down she is, o.seat how high the seat
      is above the ground at her feet, in metres; o.ankle (radians) lets the feet hang when it swings */
   const wSit=take(o.sit), sitting=wSit>.001?rig.action('sit'):null;
   const wSwim=take(o.swim), wRoll=take(o.roll!=null?1-sm(0.82,1,o.roll):0), wAir=take(o.air), wLand=take(o.land!=null?1-sm(0.5,1,o.land):0);
   const ground=rem, sm2=Math.max(0,Math.min(1,o.swimMove||0));
   const w={idle:(1-mv)*ground,walk:mv*(1-run)*ground,jog:mv*run*(1-fast)*ground,sprint:mv*run*fast*ground,
    Jump_Loop:wAir,Jump_Land:wLand,Roll:wRoll,Swim_Fwd_Loop:wSwim*sm2,Swim_Idle_Loop:wSwim*(1-sm2)};
   w[idleK]=w.idle; if(sitting)w.sit=wSit;
   for(const k in rig.actions)rig.actions[k].setEffectiveWeight(w[k]||0);
   // Keep one phase even when a gait has zero weight. Snapping the dominant
   // jog to an independently advancing walk caused a jerk when slowing down.
   const step=Math.min(dt||.016,.1),walkRate=Math.max(.55,sp/1.30)/walk.getClip().duration,
    jogRate=Math.max(.7,sp/3.0)/jog.getClip().duration,sprintRate=sprint?Math.max(.8,sp/5.6)/sprint.getClip().duration:jogRate;
   const cadence=(walkRate*(1-run)+jogRate*run)*(1-fast)+sprintRate*fast;
   gaitPhase=(gaitPhase+(back?-1:1)*step*cadence)%1;if(gaitPhase<0)gaitPhase+=1;
   for(const action of [walk,jog,sprint])if(action){action.timeScale=0;action.time=gaitPhase*action.getClip().duration;}
   if(landing){landing.timeScale=0;landing.time=(o.land||0)*0.62;}   // the crouch and the rise, by hand
   if(roll){roll.timeScale=0;roll.time=(o.roll||0)*roll.getClip().duration;}
   if(swimF)swimF.timeScale=Math.max(0.6,Math.min(1.6,sp/1.3));
   rig.mixer.update(step);
   // The same relaxed idle clip is used by the game, creator and outfit cards.
   // Avoid applying a second arm rotation or hand curl after the mixer.
   rig.root.updateMatrixWorld(true);
   /* Climbing: hands reaching up in turn, the opposite knee up to find a hold, body into the rock and the
      head tipped back to look for the next grip. Each limb is aimed in her own frame (x her left, y up,
      z into the rock) and blended over whatever the clips had by o.climb. */
   if(o.climb>0.01){
    rig.root.getWorldQuaternion(_wq); const toW=v=>v.applyQuaternion(_wq);
    const ph=o.climbPh||0, cw=Math.min(1,o.climb), B=rig.bones;
    for(const s of [1,-1]){ const sd=s>0?'l':'r', up=0.5+0.5*Math.sin(ph+(s>0?0:Math.PI)), kn=1-up;
     aimW(B['upperarm_'+sd],B['lowerarm_'+sd],toW(V(0.22*s,0.28+0.66*up,0.92-0.55*up)),cw);
     aimW(B['lowerarm_'+sd],B['hand_'+sd],toW(V(0.06*s,0.62+0.34*up,0.78-0.5*up)),cw);
     aimW(B['thigh_'+sd],B['calf_'+sd],toW(V(0.14*s,-0.97+0.62*kn,0.20+0.72*kn)),cw);
     aimW(B['calf_'+sd],B['foot_'+sd],toW(V(0.05*s,-0.96,0.08-0.25*kn)),cw);
    }
    const hd=B.Head; if(hd){_q.setFromAxisAngle(V(1,0,0),-0.32*cw);hd.quaternion.multiply(_q);}
   }
   /* Down on the seat: the clip sits on a chair of its own height. Her thighs slope to the seat she is
      on, and her shins hang straight down from there, so her soles meet the ground when they can reach it. */
   if(sitting){
    rig.root.getWorldQuaternion(_wq);const toW=v=>v.applyQuaternion(_wq),B=rig.bones,far=(a,b)=>a.getWorldPosition(_a0).distanceTo(b.getWorldPosition(_a1));
    const hip=(o.seat||.45)+SIT_HIP,swing=o.ankle||0;
    for(const s of [1,-1]){const sd=s>0?'l':'r',th=B['thigh_'+sd],ca=B['calf_'+sd],ft=B['foot_'+sd];if(!th||!ca||!ft)continue;
     const T=far(th,ca),C=far(ca,ft),a=Math.asin(Math.max(-.62,Math.min(.42,(C*Math.cos(swing)+SIT_ANKLE-hip)/T)));
     aimW(th,ca,toW(V(.13*s,Math.sin(a),Math.cos(a))),wSit);
     aimW(ca,ft,toW(V(.02*s,-Math.cos(swing+.05),Math.sin(swing+.05))),wSit);
    }
   }
   /* A hose or a sponge in her hand: o.point (a direction in the world) is where the right arm goes, o.pointK how much; with o.elbow the upper arm goes there and only the lower arm where o.point says. */
   if(o.point&&o.pointK>.01){const B=rig.bones,p=_pt.copy(o.point).normalize(),k=Math.min(1,o.pointK);
    aimW(B.upperarm_r,B.lowerarm_r,o.elbow?_pu.copy(o.elbow):_pu.copy(p).add(V(0,-.55,0)),k);aimW(B.lowerarm_r,B.hand_r,p.clone().add(V(0,o.elbow?0:.10,0)),k);
    if(o.both){aimW(B.upperarm_l,B.lowerarm_l,_pu.copy(p).add(V(0,-.75,0)),k*.9);aimW(B.lowerarm_l,B.hand_l,p.clone().add(V(0,.02,0)),k*.9);}}
   /* a turn of the head when she is standing about */
   if(o.look){const hd=rig.bones.Head;_q.setFromAxisAngle(V(0,1,0),o.look*0.6);hd.quaternion.multiply(_q);}
   rig.root.updateMatrixWorld(true);
   syncBack();
   /* stand her on the ground: the group's origin at her feet */
   let soleLift=ground>.999&&!(o.climb>.01)?-lowestSole()*R.fitG.scale.y:sitting?R._soleLift||0:0;
   /* Running, both feet are off the ground between two steps. Setting the lower one down in every picture would pull her
      hips up and down by a hand's breadth, so then one height counts for the whole stride: that of the foot she stands on. */
   if(ground>.999&&run>0&&mv>0){if(runLift===null)strides.fill(soleLift);strides[Math.floor(gaitPhase*strides.length)%strides.length]=soleLift;let top=-Infinity;for(const v of strides)if(v>top)top=v;runLift=runLift===null?soleLift:runLift+(top-runLift)*(1-Math.exp(-step*(top>runLift?16:5)));
    // the jog of the library hops: half of that, evenly round the stride
    let sum=0,much=0;const at=gaitPhase*strides.length-.5;for(let i=0;i<strides.length;i++){let d=Math.abs(i-at);d=Math.min(d,strides.length-d);if(d>3.5)continue;const g=Math.cos(d/3.5*Math.PI/2)**2;sum+=strides[i]*g;much+=g;}
    const low=Math.min(runLift,sum/much+.004);soleLift+=(runLift+(low-runLift)*.52*(1-fast)-soleLift)*run;}
   else runLift=null;
   // setting off and coming to a halt the weight goes from one foot to the other in a single picture: she does not drop with it
   if(ground>.999&&!(o.climb>.01)){softLift=softLift===null||fresh||dt>.3?soleLift:softLift+(soleLift-softLift)*(1-Math.exp(-step*30));soleLift=softLift;}else softLift=null;
   if(ground>.999)R._soleLift=soleLift;
   R.g.position.set(-R.fitG.position.x,-R.fitG.position.y+soleLift,-R.fitG.position.z);
   if(sitting&&R.g.parent){   // her hips come down onto the seat
    R.g.updateWorldMatrix(true,false);rig.root.updateMatrixWorld(true);const k=R.g.parent.getWorldScale(_a1).y||1;   // (in her own frame, so a seat that tips takes her with it)
    R.g.position.y+=(((o.seat||.45)+SIT_HIP)/k-R.g.parent.worldToLocal(rig.bones.pelvis.getWorldPosition(_a1)).y)*wSit;R.g.updateMatrixWorld(true);}
   rig.updateHairMass();
  };
  R.play=(name,opt2)=>{const a=rig.action(name);return a;};
  R.setLook=f=>rig.setLook(f);
  /* the fit: her hip at the group's origin, her seat where the sculpt's was */
  const F=opt.fit||{s:0.94,dy:0,dz:0};
  R._fit=()=>{const s=F.s,H=J.hips;R.fitG.scale.setScalar(s);R.fitG.position.set(-H.x*s,-H.y*s+F.dy,-H.z*s+F.dz);if(R._apply)R._apply();};
  R._apply=()=>{if(!R.sk||R._ik){return;}R._rest();R._seat(R.pose.lean,R.pose.side,R.pose.head,R.pose.rise,R.pose.spread);R.fitG.updateMatrixWorld(true);R._sync();};
  R._setHero=hero=>{R._hero=hero;R._fit();};
  R._dispose=()=>rig.dispose();
  R._fit();
  return R;
 }

 return {kit,ready:b=>kitReady[b==='m'?'m':'f']||null,build,adoptRider,outfitFor,
  hairStyles:RIDER_HAIR,outfits:RIDER_OUTFITS,eyes:RIDER_EYES,hairId:riderHairId,file};
}
