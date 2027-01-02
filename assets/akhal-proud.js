/* The coats and the hair of the new body, and the proud horse made from it, with long hair of our own: Friesians and
 * winged horses (tools/akhal; where every part comes from: models/akhal/ATTRIBUTION.md).
 *
 * Same bones, same movements, same way into the game as akhal-body.js; this file says what each coat needs, and for the
 * proud one also another file and the measures of a broader horse. Metres, +Z forward, +Y up. */
import * as lean from './akhal-body.js?v=crowns-1';
import {loadAkhalMoves} from './akhal-motion.js?v=treat-1';
import {akhalEye} from './akhal-eye.js?v=akhal-eye-1';
import {inSteps} from './in-steps.mjs?v=1';
import {dressHair,levelSteps} from './akhal-hair.js?v=crowns-1';
import {hairSurfaceSteps} from './horse-hair-surface.js?v=hair-surface-1';
import {bakeAkhalFar} from './akhal-far.js?v=comtois-1';
import {proudLook,markedCoat} from './akhal-looks.js?v=month-1';
import {AKHAL_BREEDS_ON} from './akhal-switch.js?v=iphone-1';
import {beforeDrawn} from './pictures-ahead.mjs?v=mill-run-1';
import {BREED_KINDS,foalShapeOf,breedShapeOf,breedCoatFile,readBreed,wearBreed} from './akhal-breeds.js?v=comtois-1';

export const PROUD_FILE='./models/akhal/akhal-proud.glb',PROUD_BUILD='7';
/** The proud breeds. `coat`: the picture under everything he wears; `plain`: that picture is his own coat, not only the ground for a
 * magic one; `tint`: its shade; `colors`: body and mane of his row in the game, for pages that do not know it. */
export const PROUD_KINDS=Object.freeze({
 black:{coat:'black',plain:true,colors:['#26262e','#101015']},sport:{coat:'black',plain:true,tint:[2.3,2.3,2.55],colors:['#2a2a30','#14141a']},
 aether:{coat:'white',colors:['#1a1a2e','#b79dff']},kilnfriesian:{coat:'white',colors:['#3a1410','#ff8a3a']},emberfriesian:{coat:'white',colors:['#1a1412','#ff7a2a']},
 pegasus:{coat:'white',plain:true,colors:['#f2f5fb','#dfe7f4']},aurora:{coat:'white',colors:['#143038','#7df0c4']},phoenix:{coat:'white',colors:['#3a1208','#ff9a4a']},
 ashwing:{coat:'white',colors:['#1c1030','#a070ff']},shadowmare:{coat:'white',colors:['#241830','#a07ce0']},dryadwalker:{coat:'white',colors:['#2f6a1a','#d8ff7a']},cirrus:{coat:'white',colors:['#6f8fb4','#f4f7fb']},alicorn:{coat:'white',plain:true,colors:['#f8f4ff','#e0c8ff']},
});
/** Does this row of the catalogue stand on the new body? A breed that borrows another's shape does as that one. */
export const wearsAkhal=(key,row)=>!!PROUD_KINDS[key]||AKHAL_BREEDS_ON&&!!row?.nativeRoster&&row.nativeKind==='horse'&&!!breedShapeOf(key,row);

/** The three free horses of the shop are a Sporthorse, a Quarter Horse and a white Lipizzaner by shape and coat. */
export const FREE_HORSES=Object.freeze({'bay-sporthorse-native':'bay-sporthorse','bay-western':'bay','white-western':'lipiz'});
export function freeHorses(breeds){for(const [key,shape]of Object.entries(FREE_HORSES)){const own=breeds[key],row=breeds[shape]?.breedShape&&breeds[shape].insteadOf;if(own&&row)breeds[key]=akhalProfile(key,{...row,id:key,name:own.name,label:own.label,coat:own.coat||row.coat,description:own.description,foundation:shape,sameCoat:true});}}

/** Measures of the broader horse, in metres of the horse in the game. */
const FIT={...lean.AKHAL_FIT,withersM:1.60,withersZ:.47,seatZ:.125,seatOver:.090,treadOut:.090};
const FINISH={
 // Deep black that shows its muscles: a soft gleam, and a breath of cool sky light where the coat turns away. Never brown, never grey.
 black:{coat:{color:[1,1,1],metalness:0,roughness:.41,envMapIntensity:1.15,specularIntensity:.5,specularColor:[.82,.91,1],sheen:.29,sheenRoughness:.42,sheenColor:'#7f90ab',normalScale:.9,look:{painted:true,muscle:0,dust:.04,soft:0,dapple:0,fiber:.42,bounce:[1.14,1.06,1.0]}},
  hair:{color:[.0088,.0092,.0106],roughness:.40,env:.38,specularColor:[.80,.90,1],sun:0,even:.35},eye:'#543f2c'},
 // Pearl grey: a white coat hands light on from hair to hair, so its shade is warm grey and not blue.
 white:{coat:{color:[1,1,1],metalness:0,roughness:.46,envMapIntensity:.55,specularIntensity:.75,specularColor:[1,.97,.92],sheen:.12,sheenRoughness:.55,sheenColor:'#fff0dc',normalScale:.9,look:{painted:true,muscle:0,dust:.05,soft:0,dapple:0,fiber:.55,bounce:[1.38,1.28,1.16]}},
  hair:{color:[1.12,1.07,.98],roughness:.42,env:.34,specularColor:[1,.97,.92],sun:.16,pale:{calm:.85,tip:[.76,.745,.72],bounce:[1.42,1.28,1.12]}},eye:'#543f2c'},
 // Every other breed in his own colours: hair that gleams softly, never lacquer.
 breed:{coat:{color:[1,1,1],metalness:0,roughness:.50,envMapIntensity:.75,specularIntensity:.62,specularColor:[1,.96,.90],sheen:.16,sheenRoughness:.5,sheenColor:'#e6cfa8',normalScale:.9,look:{painted:true,muscle:0,dust:.05,soft:0,dapple:0,fiber:.50,bounce:[1.24,1.15,1.05]}},eye:'#543f2c'},
 // The silver Orlov's: the same gleam, cool as moonlight.
 silver:{coat:{color:[1,1,1],metalness:.34,roughness:.44,envMapIntensity:1.0,specularIntensity:.62,specularColor:[.93,.96,1],sheen:.24,sheenRoughness:.42,sheenColor:'#dbe6f6',normalScale:.75,look:{painted:true,muscle:0,dust:.03,soft:0,dapple:.02,fiber:.36,bounce:[1.16,1.14,1.12]}},eye:'#4a3524'},
 // The Akhal-Teke's: like polished metal under hair, and the gleam comes in the colour of the coat.
 metal:{coat:{color:[1,1,1],metalness:.30,roughness:.50,envMapIntensity:1.05,specularIntensity:.60,specularColor:[1,.95,.86],sheen:.28,sheenRoughness:.45,sheenColor:'#ffdca0',normalScale:.75,look:{painted:true,muscle:0,dust:.04,soft:0,dapple:.02,fiber:.36,bounce:[1.30,1.10,.98]}},eye:'#66482b'},
 // Ground for dark dyes and for magic coats, which bring their own colour, gleam and roughness.
 dark:{coat:{color:[1,1,1],metalness:0,roughness:.44,envMapIntensity:.9,specularIntensity:.6,specularColor:[.96,.97,1],sheen:.18,sheenRoughness:.48,sheenColor:'#c9bfae',normalScale:.9,look:{painted:true,muscle:0,dust:.04,soft:0,dapple:0,fiber:.50,bounce:[1.20,1.13,1.06]}},eye:'#543f2c'},
};

/** Another breed: his height is that of his row, everything else is measured on his shape when it is there. */
function breedProfile(key,row){
 const shape=breedShapeOf(key,row),kind={...BREED_KINDS[shape],shape,colors:[row.nativeRosterColors?.body||BREED_KINDS[shape].colors[0],row.nativeRosterAppearance?.maneCol||row.nativeRosterColors?.mane||BREED_KINDS[shape].colors[1]]},tall=kind.tall||row.withersM||1.6;
 // A row that only borrows the shape has colours of its own: his coat is dyed.
 if(shape!==key&&!row.sameCoat)kind.plain=false;
 return {...lean.akhalProfile(key,row),file:PROUD_FILE,sha256:PROUD_BUILD,breedShape:shape,coat:row.coat,description:row.description,withersM:tall,artWithersM:1.60,akhalFit:{...FIT,withersM:tall,treadDrop:Math.min(.625,.10+.42*tall)},
  akhalCoat:FINISH.breed.coat,proud:kind,riderEye:[-.02,tall+.72],akhalLidsMore:kind.lids??9,akhalWings:{born:false,tone:null},nativeRosterAppearance:row.nativeRosterAppearance,nativeRosterColors:{body:kind.colors[0],mane:kind.colors[1]},
  tackFit:{crown:1.12,browDrop:.03,browLift:.014,fender:.010,leatherIn:.055,headBones:'head|jaw|lip|muzzle|cheek|brow|lid|chin'},insteadOf:row};
}
export function akhalProfile(key,row={}){
 const kind=PROUD_KINDS[key];if(!kind)return breedProfile(key,row);
 return {...lean.akhalProfile(key,row),file:PROUD_FILE,sha256:PROUD_BUILD,coat:row.coat||'Friesian black',
  description:row.nativeRosterAlias&&row.description||'A baroque horse with a high arched neck, long wavy mane and tail, and feathered legs.',
  withersM:FIT.withersM,artWithersM:1.558,emberAt:{shoulder:['.435','.31'],flank:['-.065','.325']},akhalFit:FIT,akhalCoat:FINISH[kind.coat].coat,proud:kind,riderEye:[-.05,2.40],akhalLidsMore:10,akhalWings:{born:false,tone:null},
  nativeRosterAppearance:row.nativeRosterAppearance,nativeRosterColors:row.nativeRosterColors||{body:kind.colors[0],mane:kind.colors[1]},
  tackFit:{crown:1.16,browDrop:.03,browLift:.014,fender:.010,leatherIn:.055,headBones:'head|jaw|lip|muzzle|cheek|brow|lid|chin'},insteadOf:row};
}
/** The foal of a horse on this body: `own` is the profile of the grown one. What he wears is what his breed wears (`proud.key`). */
export function foalProfile(id,own){
 return {...own,id,foal:true,breedShape:foalShapeOf(own.breedShape),artWithersM:1.60,akhalLidsMore:20,proud:{...own.proud,key:own.id,short:true}};
}
/** Joints that horns, dragon crests and cinders are hung on: name, bone, height and place on the standing horse in metres of the game. */
/** Height at the withers of the file of the proud horse, in its own metres. */
const PROUD_WITHERS=1.558;
const PLACES=[['head_end_027','DEF-head',[2.165,1.06]],['head_019','DEF-head',[1.955,1.13]],['neck_05_018','DEF-neck_05',[2.10,.90]],['neck_04_017','DEF-neck_04',[1.99,.79]],['neck_03_016','DEF-neck_03',[1.80,.67]],['neck_02_015','DEF-neck_02',[1.64,.57]],['tail_01_0367','DEF-tail_02',[1.36,-.76]],['tail_03_0369','DEF-tail_04',[1.05,-.90]]];

/** Pictures of the coats; one that begins with `breed:` is a breed's own, with `coat:` one that any breed may wear. */
const FILES={black:'proud-black',white:'proud-white'};
const pictures=new Map(),coatOf=(THREE,name)=>{let u;if(name.includes(':'))u=new URL(breedCoatFile(name.replace('breed:','').replace(':','-')));else{u=new URL(`./models/akhal/${FILES[name]}.webp`,import.meta.url);u.searchParams.set('build',PROUD_BUILD);}
 if(!pictures.has(u.href))pictures.set(u.href,new THREE.TextureLoader().loadAsync(u.href).then(t=>{t.name='Akhal coat '+name;t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=4;return beforeDrawn(t);}).catch(e=>{pictures.delete(u.href);throw e;}));return pictures.get(u.href);};
const painted=new Map(),paintNow=(THREE,name)=>coatOf(THREE,name).then(t=>{painted.set(name,t);return t;});
/* The proud breeds differ in what they wear, not in shape: the file is read and measured once for all of them, a few milliseconds in each picture (in-steps.mjs). */
const bodies=new Map(),shared=new Map(),MEASURED=['akhalFit','akhalPlaces','akhalStride','bodyVertexCount','jointCount','akhalSoles','fitScale','nativeTranslation','nativeSourceSeat','akhalContacts'];
export async function loadAkhalBody({THREE,loader,spec,clone,construct=fn=>fn()}){
 const url=new URL(spec.file,import.meta.url);url.searchParams.set('build',spec.sha256);
 const shape=spec.breedShape,id=url.href+(shape?'#'+shape+'@'+spec.withersM:'');
 // The file is read once; each breed gets a copy of its bones, and points of his own.
 if(!shared.has(url.href))shared.set(url.href,loader.loadAsync(url.href).then(gltf=>({gltf,plain:clone(gltf.scene)})).catch(e=>{shared.delete(url.href);throw e;}));
 if(!bodies.has(id))bodies.set(id,Promise.all([shared.get(url.href),shape?readBreed(shape):null,loadAkhalMoves()]).then(([{gltf:first,plain},breed])=>inSteps((function*(){const own={...spec};let gltf=first;
  if(breed){plain.updateMatrixWorld(true);const was=new Map();plain.traverse(o=>{if(o.isBone)was.set(o.name,o.matrixWorld.clone());});const scene=wearBreed(THREE,clone(plain),breed),h=breed.head,s=own.withersM/h.tall*(h.tall/1.60);gltf={...first,scene};
   own.akhalFit={...own.akhalFit,withersZ:h.withersZ,seatZ:h.seatZ*s};own.akhalStride=h.leg;
   // Horns and dragon crests stand on the same spot of the head as on the horse they were made for.
   own.akhalPlaces=PLACES.map(([name,by,[y,z]])=>{const bone=scene.getObjectByName(by.replace(/[.\s]/g,'')),k=FIT.withersM/PROUD_WITHERS,p=new THREE.Vector3(0,y/k,z/k).applyMatrix4(was.get(bone.name).clone().invert()).applyMatrix4(bone.matrixWorld);return [name,by,[p.y*s,p.z*s]];});yield;}
  const out=lean.prepareAkhalBody({THREE,gltf,spec:own});
  let hair=null;out.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==='ProudHair')hair=o;});const g=hair.geometry;g.userData.nativeLookHair=true;const flat=!!spec.proud.short;g.userData.akShort=flat;g.userData.nativeReinOverMane=flat?.02:.06;   // the empty saddle's rein and the headstall go under the mane (tack-long-mane.mjs)
  yield;const {scene}=out;let body=null;scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position.count===own.bodyVertexCount)body=o;});if(body)yield* hairSurfaceSteps({THREE,mesh:hair,body,frame:scene});
  yield;yield* levelSteps(THREE,hair);return {gltf:out,own,hair};})(),construct)).catch(e=>{bodies.delete(id);throw e;}));
 const [{gltf,own}]=await Promise.all([bodies.get(id),paintNow(THREE,spec.proud.breed&&spec.proud.plain?'breed:'+spec.proud.shape:spec.proud.coat)]);
 for(const k of MEASURED)spec[k]=own[k];return {...gltf,scene:clone(gltf.scene)};
}
/** The colours of the hair as akhal-looks.js names them, as a finish for akhal-hair.js. */
function hairFinish(h){
 const own=h.own&&FINISH[h.own].hair,share=c=>c.map((v,i)=>v/Math.max(.002,(own?own.color:h.root)[i]));let out=own;
 if(!own){const [r,g,b]=h.root,top=Math.max(r,g,b,.01),soft=[r,g,b].map(v=>.62+.38*v/top);
  out=h.pale?{color:h.root,roughness:.42,env:.36,specularColor:soft,sun:.10,glow:h.glow,pale:{calm:.40,tip:h.tip.map((v,i)=>v/Math.max(.002,h.root[i])),bounce:[1.26,1.18,1.10]}}:{...FINISH.black.hair,color:h.root};}
 return {...out,...(h.tail?{tail:share(h.tail)}:{}),...(h.feather?{feather:share(h.feather)}:{}),...(h.leg&&!h.feather?{leg:h.leg}:{}),...(h.core?{core:share(h.core)}:{}),...(h.bars?{bars:share(h.bars)}:{})};
}
const finishOf=(name,own)=>name.includes(':')?own||'breed':name;
/** The base material of the coat, set for the picture `name`. The three proud finishes share one program. */
function finishCoat(THREE,inst,name){
 const f=FINISH[finishOf(name,inst.profile.proud.finish)].coat,m=inst.baseMat,u=inst.horseCoat.uniforms;m.map=painted.get(name==='dark'?'white':name);
 for(const k of ['metalness','roughness','envMapIntensity','specularIntensity','sheen','sheenRoughness'])m[k]=f[k];
 m.color.setRGB(...f.color);m.specularColor.setRGB(...f.specularColor);m.sheenColor.set(f.sheenColor);m.anisotropy=.35;m.needsUpdate=true;
 // Foal's wool does not gleam.
 if(inst.profile.foal){m.roughness=Math.max(m.roughness,.64);m.specularIntensity*=.5;m.envMapIntensity*=.8;m.sheen=Math.max(m.sheen,.36);m.sheenRoughness=.70;m.normalScale.setScalar(f.normalScale*.45*Math.sign(m.normalScale.x||1));}
 u.hcDust.value=f.look.dust;u.hcFiber.value=f.look.fiber;u.hcBounce.value.set(...f.look.bounce);inst.akhalCoat=name;
}
export function dressAkhalBody({THREE,inst}){
 const own=inst.profile.proud;lean.dressAkhalBody({THREE,inst,places:inst.profile.akhalPlaces||PLACES});let hair=null,eye=null;inst.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==='ProudHair')hair=o;if(o.name==='AkhalEyes'){eye=o.material;akhalEye(THREE,eye,o.geometry,FINISH[own.coat].eye);}if(o.name==='AkhalLashes')Object.assign(o.material,{roughness:1,specularIntensity:.05,envMapIntensity:.1}).color.setScalar(.12);});
 return dressProud({THREE,inst,hair,eye});
}
/** A proud horse in what his breed wears, and `inst.syncOwnTraits(horse,row)` for what his save says. */
function dressProud({THREE,inst,hair,eye}){
 const scale=inst.scene.scale.y||1;let marked=null,shown=null,wanted=null,hairNow=null;
 function show(look,sign){
  shown=sign;const file=look.paint,key=inst.profile.proud.key||inst.key||inst.profile.id,magic=look.theme||look.ember;
  if(marked){marked.dispose();const i=inst.materials.indexOf(marked);if(i>=0)inst.materials.splice(i,1);marked=null;}
  inst.akhalWings.set(null);inst.skin.material=inst.baseMat;finishCoat(THREE,inst,magic?'dark':file);
  // Wings, horn and magic paint are the game's own; the down on the wings has the colour of the coat.
  if(magic||look.wings||look.horn||look.crown||look.dragon){const flags=inst.profile.nativeRosterAppearance||{};
   inst.akhalWings.set({name:key,ember:look.ember,flags:{...flags,mane:inst.profile.nativeRosterColors.mane},neutral:painted.get('white')||null,tone:magic?null:look.dye||(file==='white'?'#dad5cf':file==='black'?'#17171a':inst.profile.proud.colors[0]),
    over:{wings:look.wings,horn:look.horn,dragon:look.dragon,theme:look.ember?'fire':look.theme,...(look.bird?{bird:look.bird}:{}),crown:look.crown||null}});}
  const own=inst.skin.material.userData.fantasyUniforms;if(own?.uFcGain)own.uFcGain.value*=look.gain;if(own?.uFcPage&&look.page)own.uFcPage.value.set(...look.page);
  if(look.dye||look.mark||look.mark2||look.tint.some(v=>v!==1)){marked=inst.profile.breedShape?markedCoat(THREE,inst.skin.material,look,FIT.withersM/PROUD_WITHERS,true):markedCoat(THREE,inst.skin.material,look,scale);inst.materials.push(marked);inst.skin.material=marked;}
  const h=JSON.stringify(look.hair);if(h!==hairNow){hairNow=h;dressHair(THREE,inst,hair,hairFinish(look.hair));}
  eye.color.set(FINISH[finishOf(file)].eye);if(look.eye)eye.color.lerp(new THREE.Color(look.eye),.7);
 }
 const rigs=new Set();
 inst.syncOwnTraits=function(horse,row=null){
  const look=proudLook({THREE,key:inst.profile.proud.key||inst.key||inst.profile.id,profile:inst.profile,horse,row}),sign=JSON.stringify(look),tell=rig=>{if(rig.skin===inst.skin){rig.nativeFantasy=inst.nativeFantasy;rig.fantasyAppearance=inst.fantasyAppearance;}};
  wanted=sign;rigs.add(this);
  if(sign!==shown){const file=look.paint==='dark'?'white':look.paint;
   if(painted.has(file))show(look,sign);
   else inst.paintComing=paintNow(THREE,file).then(()=>{if(wanted===sign&&shown!==sign){show(look,sign);for(const rig of rigs)tell(rig);}}).catch(()=>{}).finally(()=>{inst.paintComing=null;});}
  tell(this);return inst.nativeFantasy;
 };
 inst.syncOwnTraits(null);rigs.clear();
 // Far away he is a small figure without bones, in a small picture of the same coat.
 inst.bakeFar=({motion,rest})=>bakeAkhalFar({THREE,inst,hair,motion,rest,colours:({horse=null,row=null,key=null,profile=null})=>{
  // One horse may stand in for another breed: then he wears what that breed would.
  const look=proudLook({THREE,...(profile?.proud?{key,profile}:{key:inst.profile.proud.key||inst.key||inst.profile.id,profile:inst.profile}),horse,row}),h=look.hair.own?FINISH[look.hair.own].hair.color:look.hair.root;
  return {paint:look.dye?'white':look.paint,coat:look.dye?new THREE.Color(look.dye).multiplyScalar(1.25):new THREE.Color(...look.tint),hair:new THREE.Color(...h).multiplyScalar(look.hair.own==='white'?.62:1)};}});
 return inst;
}
