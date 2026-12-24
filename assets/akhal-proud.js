/* The coats and the hair of the new body, and the proud horse made from it: Friesian black and pearl grey, with long
 * hair of our own (tools/akhal; where every part comes from: models/akhal/ATTRIBUTION.md).
 *
 * Same bones, same movements, same way into the game as akhal-body.js; this file says what each coat needs, and for the
 * proud one also another file and the measures of a broader horse. Metres, +Z forward, +Y up. */
import * as lean from './akhal-body.js?v=akhal-3';
import {loadAkhalMoves} from './akhal-motion.js?v=akhal-motion-1';
import {akhalEye} from './akhal-eye.js?v=akhal-eye-1';
import {dressHair,hairLevels} from './akhal-hair.js?v=akhal-hair-2';

export const PROUD_FILE='./models/akhal/akhal-proud.glb',PROUD_BUILD='7';
/** Which breed wears which coat of the proud horse. */
export const PROUD_COATS=Object.freeze({black:'black',pegasus:'white'});
export const AKHAL_BODY_KEYS=Object.freeze([...lean.AKHAL_BODY_KEYS,...Object.keys(PROUD_COATS)]);

/** Measures of the broader horse, in metres of the horse in the game. */
const FIT={...lean.AKHAL_FIT,withersM:1.60,withersZ:.47,seatZ:.125,seatOver:.090,treadOut:.090};
const FINISH={
 // Pale gold like thin metal under hair, cream mane and tail; and the warm dark bay with black points.
 gold:{shade:[1.34,.95,.84],coat:lean.AKHAL_COAT,hair:{color:[1.02,.84,.58],roughness:.42,env:.36,specularColor:[1,.95,.86],sun:.14,long:.5,pale:{calm:.8,tip:[.98,.94,.86],bounce:[1.34,1.20,1.0]}},eye:'#66482b'},
 bay:{shade:[1.10,.985,.93],coat:lean.AKHAL_COAT,hair:{color:[.0150,.0120,.0108],roughness:.42,env:.38,specularColor:[.92,.94,1],sun:0,long:.5},eye:'#66482b'},
 // Deep black that shows its muscles: a soft gleam, and a breath of cool sky light where the coat turns away. Never brown, never grey.
 black:{coat:{color:[1,1,1],metalness:0,roughness:.41,envMapIntensity:1.15,specularIntensity:.5,specularColor:[.82,.91,1],sheen:.29,sheenRoughness:.42,sheenColor:'#7f90ab',normalScale:.9,look:{painted:true,muscle:0,dust:.04,soft:0,dapple:0,fiber:.42,bounce:[1.14,1.06,1.0]}},
  hair:{color:[.0088,.0092,.0106],roughness:.40,env:.38,specularColor:[.80,.90,1],sun:0,even:.35},eye:'#543f2c'},
 // Pearl grey: a white coat hands light on from hair to hair, so its shade is warm grey and not blue.
 white:{coat:{color:[1,1,1],metalness:0,roughness:.46,envMapIntensity:.55,specularIntensity:.75,specularColor:[1,.97,.92],sheen:.12,sheenRoughness:.55,sheenColor:'#fff0dc',normalScale:.9,look:{painted:true,muscle:0,dust:.05,soft:0,dapple:0,fiber:.55,bounce:[1.38,1.28,1.16]}},
  hair:{color:[1.12,1.07,.98],roughness:.42,env:.34,specularColor:[1,.97,.92],sun:.16,pale:{calm:.85,tip:[.76,.745,.72],bounce:[1.42,1.28,1.12]}},eye:'#543f2c'},
};

export function akhalProfile(key,row={}){
 const coat=PROUD_COATS[key];if(!coat)return {...lean.akhalProfile(key,row),proud:{coat:'gold',other:'bay'},akhalLidsMore:4,insteadOf:row};
 return {...lean.akhalProfile(key,row),file:PROUD_FILE,sha256:PROUD_BUILD,coat:row.coat||(coat==='black'?'Friesian black':'Pearl grey'),
  description:'A baroque horse with a high arched neck, long wavy mane and tail, and feathered legs.',
  withersM:FIT.withersM,akhalFit:FIT,akhalCoat:FINISH[coat].coat,proud:{coat},riderEye:[-.05,2.40],akhalLidsMore:10,akhalWings:{born:key==='pegasus',tone:coat==='white'?'#dad5cf':'#17171a'},
  tackFit:{crown:1.16,browDrop:.03,browLift:.014,fender:.010,leatherIn:.055,headBones:'head|jaw|lip|muzzle|cheek|brow|lid|chin'},insteadOf:row};
}

const FILES={gold:'akhal-gold',bay:'akhal-bay',black:'proud-black',white:'proud-white'};
const pictures=new Map(),coatOf=(THREE,name)=>{const u=new URL(`./models/akhal/${FILES[name]}.webp`,import.meta.url);u.searchParams.set('build',PROUD_BUILD);
 if(!pictures.has(u.href))pictures.set(u.href,new THREE.TextureLoader().loadAsync(u.href).then(t=>{t.name='Akhal coat '+name;t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=4;return t;}).catch(e=>{pictures.delete(u.href);throw e;}));return pictures.get(u.href);};
const painted=new Map();
export async function loadAkhalBody({THREE,loader,spec,construct=fn=>fn()}){
 const url=new URL(spec.file,import.meta.url);url.searchParams.set('build',spec.sha256);
 const [gltf,coat]=await Promise.all([loader.loadAsync(url.href),coatOf(THREE,spec.proud.coat),loadAkhalMoves()]);painted.set(spec.proud.coat,coat);
 return construct(()=>{const out=lean.prepareAkhalBody({THREE,gltf,spec});
  let hair=null;out.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==='ProudHair')hair=o;});const g=hair.geometry;g.userData.nativeLookHair=true;g.userData.akShort=!!spec.proud.other;g.userData.nativeReinOverMane=spec.proud.other?.02:.06;   // the empty saddle's rein and the headstall go under the mane (tack-long-mane.mjs)
  hairLevels(THREE,hair);return out;});
}
/** Gold or bay: whichever is nearer to the colour that the horse of the save has. */
const GOLD=[201,162,74],BAY=[134,72,34];
function coatFor(horse){const c=horse?.colors?.body,m=/^#?([0-9a-f]{6})$/i.exec(typeof c==='string'?c:'');if(!m)return 'gold';const n=parseInt(m[1],16),v=[n>>16,n>>8&255,n&255],far=q=>Math.hypot(...q.map((x,i)=>x-v[i]));return far(BAY)<far(GOLD)?'bay':'gold';}

/** A golden coat stays golden in the shade: under a blue sky it would turn green there, which no horse does. How warm the shade of
 * each coat is stands in FINISH (`shade`); all coats of this body share one program. */
function warmShade(THREE,coat){
 const tint={value:new THREE.Vector3(1,1,1)},previous=coat.onBeforeCompile,key=coat.customProgramCacheKey();
 coat.onBeforeCompile=function(shader,...rest){previous?.call(this,shader,...rest);const at='#include <aomap_fragment>';if(!shader.fragmentShader.includes(at))throw Error('Akhal coat: no place for the shade');shader.uniforms.akShade=tint;shader.fragmentShader='uniform vec3 akShade;\n'+shader.fragmentShader.replace(at,at+'\n reflectedLight.indirectDiffuse*=akShade;reflectedLight.indirectSpecular*=mix(vec3(1.0),akShade,.5);');};
 coat.customProgramCacheKey=()=>key+'|akhal-shade-2';coat.needsUpdate=true;return tint.value;
}
export function dressAkhalBody({THREE,inst}){
 const own=inst.profile.proud;lean.dressAkhalBody({THREE,inst});let hair=null;inst.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==='ProudHair')hair=o;if(o.name==='AkhalEyes')akhalEye(THREE,o.material,o.geometry,FINISH[own.coat].eye);if(o.name==='AkhalLashes')Object.assign(o.material,{roughness:1,specularIntensity:.05,envMapIntensity:.1}).color.setScalar(.12);});
 const shade=warmShade(THREE,inst.skin.material),wear=name=>{const finish=FINISH[name],coat=inst.skin.material;shade.set(...finish.shade||[1,1,1]);coat.map=painted.get(name);if(finish.coat.specularColor)coat.specularColor.setRGB(...finish.coat.specularColor);coat.anisotropy=.35;coat.needsUpdate=true;dressHair(THREE,inst,hair,finish.hair);inst.akhalCoat=name;};
 wear(own.coat);if(!own.other)return inst;
 // The second coat of the Akhal-Teke is fetched when a horse wants it.
 let wanted=own.coat;const traits=inst.syncOwnTraits;
 inst.syncOwnTraits=function(horse){const name=coatFor(horse);if(name!==wanted){wanted=name;coatOf(THREE,name).then(t=>{painted.set(name,t);if(wanted===name&&inst.akhalCoat!==name)wear(name);}).catch(()=>{wanted=inst.akhalCoat;});}return traits.call(this,horse);};
 return inst;
}
