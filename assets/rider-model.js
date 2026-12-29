import {RAIN_HAIR_STYLES,rainHairId,withRainCharacter} from './rider-rain109.mjs?v=riding-boots-1';
import {finishLegacyRider} from './rider-rain-finish112.mjs?v=rain-finish112-1';
import {installHair99} from './rider-hair99.mjs?v=character-foundation99-20261021';
import {installLong98} from './rider-long98.js?v=character-redesign98-20261020';
import {createRiderLibrary as create59} from './rider-model-braids.js?v=character-foundation99-20261021';
export * from './rider-model-braids.js?v=character-foundation99-20261021';
import {installSideflow7} from './rider-long-framing.js?v=hair-flow76-20261012';
import {finishRiderComplexion} from './rider-complexion.mjs?v=character-foundation99-20261021';
import {riderMaterialLifecycle15} from './rider-material-lifecycle.js?v=character-polish-20261009';
import {installSweptCrown} from './rider-swept-crown.mjs?v=quick-load-1';
import {createFaceLook} from './rider-face-look.mjs?v=1';
import {refineRiderNeckNormals} from './rider-neck-normals.mjs?v=neck-fairing-20261020';
/** freckles and face paint for the boy (the girl's are put on in rider-rain109.mjs) */
function paintable(T,rig){
 const face=rig.faceLook=createFaceLook(T),look=rig.setLook,dispose=rig.dispose;Object.assign(rig.u,face.uniforms);
 rig.setLook=f=>{const r=look.call(rig,f);face.wear(f);return r;};rig.dispose=(...a)=>{face.dispose();return dispose.apply(rig,a);};
}
function createLegacyRiderLibrary(options){
 const lifecycle=options.riderMaterialLifecycle||riderMaterialLifecycle15;
 // Finish every material before the world receiver installs its shader hooks.
 const base=create59({...options,riderMaterialLifecycle:{...lifecycle,trackRig:rig=>rig}});
 return {...base,materialLifecycle:lifecycle,build(...args){
  const rig=installSideflow7(options.THREE,base.build(...args));
  refineRiderNeckNormals(options.THREE,rig);
  installSweptCrown(options.THREE,rig);
  finishRiderComplexion(rig);
  finishLegacyRider(options.THREE,rig);
  if(rig.kit.body==='m')paintable(options.THREE,rig);
  lifecycle.trackRig(rig);
  try{return rig.kit.headAsset.portrait99?installHair99(options.THREE,rig,lifecycle):installLong98(options.THREE,rig,lifecycle);}catch(error){rig.dispose();throw error;}
 }};
}

export function createRiderLibrary(options){return withRainCharacter(options,createLegacyRiderLibrary(options),options.riderMaterialLifecycle||riderMaterialLifecycle15);}

import {RIDER_HAIR as legacyHair,riderHairId as legacyHairId} from './rider-model-base.js?v=character-foundation99-20261021';
export const RIDER_HAIR=[...RAIN_HAIR_STYLES.map(h=>({...h,body:legacyHair.some(x=>x.id===h.id&&x.body.includes('m'))?['f','m']:['f']})),...legacyHair.filter(h=>h.body.includes('m')&&!RAIN_HAIR_STYLES.some(x=>x.id===h.id)).map(h=>({...h,body:['m']}))];
export const riderHairId=(id,body)=>body==='m'?legacyHairId(id,body):rainHairId(id);
