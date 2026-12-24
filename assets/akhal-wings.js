/* Wings on the new body. The pearl grey horse is the ranch's Pegasus, and a foal can have wings from its parents.
 *
 * Feathers, folding and beat are the game's own (feathered-wings.js, wing-motion.mjs), hung on by the same code that
 * hangs them on the other horses (native-horse-fantasy.js). That code looks for a joint `wing_root` between the
 * shoulders: a small empty one is set there, on the bone that carries the withers. */
import {createNativeHorseFantasy} from './native-horse-fantasy.js?v=equestrian-style-20261012';

/** `at`: height of the withers and how far ahead of the seat the wings grow, in metres of the horse in the game; `tone`: colour of the down. */
export function createAkhalWings({THREE,inst,at,tone=null,born=false}){
 const scale=inst.scene.scale.y||1,withers=inst.profile.withersM/scale,root=new THREE.Object3D();root.name='wing_root';
 inst.scene.updateWorldMatrix(true,true);
 // The wings are set .085 of the withers' height ahead of that joint.
 root.position.set(0,inst.profile.withersM*.9/scale,at/scale-withers*.085);inst.scene.add(root);root.updateWorldMatrix(true,false);inst.boneMap['DEF-spine_02'].attach(root);
 let on=null;
 // Shut, the wing lies broad and short on his side: its hand is drawn in until the tips end at the root of the tail.
 const SHORT=.70,drawIn=pair=>{for(const wing of pair||[]){const open=Math.min(1,Math.max(0,(wing.userData.last?.[0]??0)/.55)),k=open*open*(3-2*open);wing.scale.z=SHORT+(1-SHORT)*k;}};
 function set(wanted){
  if(wanted===!!on)return on;
  if(on){on.dispose();on=null;inst.nativeFantasy=null;inst.fantasyAppearance=null;return null;}
  // He keeps his own painted coat and hair: only the wings are asked for.
  const view=Object.create(inst,{bones:{value:[root]},nativeFantasy:{value:null,writable:true},fantasyAppearance:{value:null,writable:true},
   profile:{value:{...inst.profile,nativeRoster:true,nativeKind:'horse',nativeRosterAppearance:{},nativeLook:{finish:{tone}}}}});
  on=createNativeHorseFantasy({THREE,inst:view,key:'akhal-'+inst.profile.id,appearanceOverride:{wings:true}});
  const update=on.update;on.update=function(...now){const out=update.apply(this,now);drawIn(on.pair);return out;};drawIn(on.pair);inst.nativeFantasy=on;inst.fantasyAppearance=on.appearance;return on;
 }
 set(born);
 /** Called with the horse of the save, before he is seen and when he is changed at the stable. */
 return {sync:horse=>set(horse?.wings===undefined?born:!!horse.wings&&!horse.dragon),get pair(){return on?.pair||null;},root};
}
