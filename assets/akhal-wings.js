/* Wings on the new body. The pearl grey horse is the ranch's Pegasus, and a foal can have wings from its parents.
 *
 * Feathers, folding and beat are the game's own (feathered-wings.js, wing-motion.mjs), hung on by the same code that
 * hangs them on the other horses (native-horse-fantasy.js). That code looks for a joint `wing_root` between the
 * shoulders: a small empty one is set there, on the bone that carries the withers. */
import {createNativeHorseFantasy} from './native-horse-fantasy.js?v=equestrian-style-20261012';
import {CLUB_PRIZE_APPEARANCES} from './club-prize-horses.js?v=own-names-1';

/** How the shut wing lies on this body: `short`, how far its hand is drawn in, so that the tips end at the root of the tail; `round`,
 * how much of the point is taken from the feather ends; `under`, with somebody in the saddle: 1 the wing hangs outside her leg
 * like a cloak, 0 it lies on his side as if nobody sat there. */
export const SHUT={short:.70,round:.6,under:1};
/** How far the shut wing is turned outwards, or his hip would come through the long feathers. */
const LEAN=.055;
const rounded=new WeakMap();
/** Shut, the game's feathers end in a long point. Here their ends are fuller: the second number of `fwEdge` is how slim they get. */
function roundEnds(THREE,pair){
 for(const level of pair[0].userData.geos||[])for(const g of level){const old=g.attributes.fwEdge;if(!old)continue;let a=rounded.get(old);
  if(!a){a=new THREE.BufferAttribute(old.array.slice(),2);for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+(1-a.getY(i))*SHUT.round);rounded.set(old,a);}g.setAttribute('fwEdge',a);}
}

/** Gives `inst.asMade(make)`: does something while he stands as he was made. What he is to wear is measured so, whatever he
 * is doing just then. */
export function asMade(inst){
 const bones=inst.skin.skeleton.bones,rest=bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
 return inst.asMade=make=>{const now=bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]),put=all=>{bones.forEach((b,i)=>{b.position.copy(all[i][0]);b.quaternion.copy(all[i][1]);b.scale.copy(all[i][2]);});inst.scene.updateMatrixWorld(true);};put(rest);try{return make();}finally{put(now);}};
}

/** `at`: how far ahead of the seat the wings grow, in metres of the horse in the game; `tone`: colour of the down.
 * `places`: joints of the head, neck and tail that the game's horns, dragon crests, cinders and motes ask for by their old names:
 * [name, bone it moves with, [y, z] on the standing horse in metres of the game]. */
export function createAkhalWings({THREE,inst,at,tone=null,born=false,places=[]}){
 const scale=inst.scene.scale.y||1,withers=inst.profile.withersM/scale,root=new THREE.Object3D();root.name='wing_root';
 inst.scene.updateWorldMatrix(true,true);
 // The wings are set .085 of the withers' height ahead of that joint.
 root.position.set(0,inst.profile.withersM*.9/scale,at/scale-withers*.085);inst.scene.add(root);root.updateWorldMatrix(true,false);inst.boneMap['DEF-spine_02'].attach(root);
 // Each stands where the standing horse has it, also when it is first asked for in the middle of a stride.
 let joints=null;const p=new THREE.Vector3(),m=new THREE.Matrix4(),bones=inst.skin.skeleton.bones;
 const jointsOf=()=>joints||=places.map(([name,by,[y,z]])=>{const j=bones.findIndex(b=>b.name===by);if(j<0)throw Error('Akhal bone missing: '+by);const o=new THREE.Object3D();o.name=name;
  // Bind pose to bone: skeleton inverses hold the rest pose, whatever he is doing now.
  p.set(0,y/scale,z/scale).applyMatrix4(inst.skin.bindMatrix).applyMatrix4(m.copy(inst.skin.skeleton.boneInverses[j]));o.position.copy(p);bones[j].add(o);return o;});
 // Horn and wings are measured on the standing horse, whatever he is doing when he gets them.
 const standing=asMade(inst);
 let on=null,key=null;
 const drawIn=pair=>{if(pair?.[0].userData.kind==='scale')return;for(const wing of pair||[]){const open=Math.min(1,Math.max(0,(wing.userData.last?.[0]??0)/.55)),k=open*open*(3-2*open);const short=inst.profile.foal?.56:SHUT.short;wing.scale.z=short+(1-short)*k;}};
 /** `want`: null, or {over:{wings,horn,dragon,theme}, flags, name, tone, neutral, ember}: what of the game's magic he wears. */
 function set(want){
  const next=want?JSON.stringify([want.over,want.flags||0,want.name||0,want.tone||0,want.ember||0]):null;if(next===key)return on;key=next;
  if(on){on.dispose();on=null;inst.nativeFantasy=null;inst.fantasyAppearance=null;}
  if(!want)return null;
  // The game's magic knows its own horses only: it is shown one that looks like them. Hair and eyes are coloured by akhal-proud.js.
  const {over,flags={},name='akhal-'+inst.profile.id,neutral=null}=want,down='tone' in want?want.tone:tone,plain=!over.theme&&!want.ember;
  const view=Object.create(inst,{bones:{value:[root,...(over.horn||over.crown||over.dragon||want.ember||CLUB_PRIZE_APPEARANCES[over.theme]?jointsOf():[])]},nativeFantasy:{value:null,writable:true},fantasyAppearance:{value:null,writable:true},nativeNeutralCoat:{value:neutral},
   profile:{value:{...inst.profile,nativeRoster:true,nativeKind:'horse',nativeHeadBone:'head_019',hairVertexCount:-1,nativeRosterAppearance:flags,nativeLook:plain?{finish:{tone:down}}:null}}});
  on=standing(()=>createNativeHorseFantasy({THREE,inst:view,key:name,appearanceOverride:over}));if(!on){return null;}
  // A foal's wings and horn have still to grow.
  if(inst.profile.foal){on.wingMount?.scale.multiplyScalar(.56);for(const w of on.pair||[])w.position.x=w.position.x/.56+w.userData.sgn*.05;on.horn?.scale.multiplyScalar(.45);}
  if(on.pair&&!over.dragon&&on.pair[0].userData.kind==='feather'){roundEnds(THREE,on.pair);if(!inst.profile.foal)for(const w of on.pair)w.userData.lean=LEAN;}
  /** For whoever moves these wings himself, or more like them (tale-foal-wings.mjs): as they lie on this body. */
  on.lay=(pair=on.pair,fresh=false)=>{if(fresh&&!over.dragon){roundEnds(THREE,pair);pair[0].userData.lean=pair[1].userData.lean=LEAN;}drawIn(pair);};const life=on.life,seen={};if(life){const move=life.update;life.update=(dt,s)=>{const m=move(dt,s),open=Math.min(1,m.open*2);Object.assign(seen,m);seen.ride=m.ride*(SHUT.under+(1-SHUT.under)*open);return seen;};
   const update=on.update;on.update=function(...now){const out=update.apply(this,now);drawIn(on.pair);return out;};drawIn(on.pair);}
  inst.nativeFantasy=on;inst.fantasyAppearance=on.appearance;return on;
 }
 const plainWings=wanted=>set(wanted?{over:{wings:true}}:null);
 plainWings(born);
 /** `sync` is called with the horse of the save, before he is seen and when he is changed at the stable. */
 return {set,sync:horse=>plainWings(horse?.wings===undefined?born:!!horse.wings&&!horse.dragon),get pair(){return on?.pair||null;},root};
}
