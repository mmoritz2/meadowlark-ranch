/* The proud horse made from the Akhal-Teke body: Friesian black and pearl grey, with long hair of our own
 * (tools/akhal/proud.py; where every part comes from: models/akhal/ATTRIBUTION.md).
 *
 * Same bones, same movements, same way into the game as akhal-body.js; this file only says what is different: another
 * file, the measures of a broader horse, two painted coats, and hair that swings. Metres, +Z forward, +Y up. */
import * as lean from './akhal-body.js?v=akhal-1';
import {applyHorseHairSurface} from './horse-hair-surface.js?v=hair-surface-1';

export const PROUD_FILE='./models/akhal/akhal-proud.glb',PROUD_BUILD='1';
/** Which breed wears which coat of the proud horse. */
export const PROUD_COATS=Object.freeze({black:'black',pegasus:'white'});
export const AKHAL_BODY_KEYS=Object.freeze([...lean.AKHAL_BODY_KEYS,...Object.keys(PROUD_COATS)]);

/** Measures of the broader horse, in metres of the horse in the game. */
const FIT={...lean.AKHAL_FIT,withersM:1.60,withersZ:.47,seatZ:.125,seatOver:.090,treadOut:.050};
const FINISH={
 // Deep black with a slightly warm shine: the gleam takes the colour of a coal-brown hair, not of the sky.
 black:{coat:{color:[1,1,1],metalness:0,roughness:.44,envMapIntensity:.72,specularIntensity:.85,specularColor:[1,.86,.74],sheen:.10,sheenRoughness:.5,sheenColor:'#8a5f40',normalScale:.9,look:{painted:true,muscle:0,dust:.04,soft:0,dapple:0,fiber:.42}},
  hair:{color:[.0125,.0104,.0092],roughness:.46,env:.40,specularColor:[1,.86,.74]},eye:'#4a3020'},
 // Pearl grey: a white coat hands light on from hair to hair, so its shade is warm grey and not blue.
 white:{coat:{color:[1,1,1],metalness:0,roughness:.46,envMapIntensity:.55,specularIntensity:.75,specularColor:[1,.97,.92],sheen:.12,sheenRoughness:.55,sheenColor:'#fff0dc',normalScale:.9,look:{painted:true,muscle:0,dust:.05,soft:0,dapple:0,fiber:.55,bounce:[1.38,1.28,1.16]}},
  hair:{color:[1.12,1.07,.98],roughness:.42,env:.34,specularColor:[1,.97,.92],pale:{calm:1,tip:[.66,.655,.645],bounce:[1.42,1.28,1.12]}},eye:'#4a3020'},
};

export function akhalProfile(key,row={}){
 const coat=PROUD_COATS[key];if(!coat)return lean.akhalProfile(key,row);
 return {...lean.akhalProfile(key,row),file:PROUD_FILE,sha256:PROUD_BUILD,coat:row.coat||(coat==='black'?'Friesian black':'Pearl grey'),
  description:'A baroque horse with a high arched neck, long wavy mane and tail, and feathered legs.',
  withersM:FIT.withersM,akhalFit:FIT,akhalCoat:FINISH[coat].coat,proud:{coat,file:`./models/akhal/proud-${coat}.webp`},riderEye:[-.05,2.40],
  tackFit:{crown:1.16,browDrop:.03,browLift:.014,headBones:'head|jaw|lip|muzzle|cheek|brow|lid|chin'},insteadOf:row};
}

const pictures=new Map(),coatOf=(THREE,spec)=>{const u=new URL(spec.proud.file,import.meta.url);u.searchParams.set('build',PROUD_BUILD);
 if(!pictures.has(u.href))pictures.set(u.href,new THREE.TextureLoader().loadAsync(u.href).then(t=>{t.name='Proud coat '+spec.proud.coat;t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=4;return t;}).catch(e=>{pictures.delete(u.href);throw e;}));return pictures.get(u.href);};
const painted=new Map();
export async function loadAkhalBody({THREE,loader,spec,construct=fn=>fn()}){
 if(!spec.proud)return lean.loadAkhalBody({THREE,loader,spec,construct});
 const url=new URL(spec.file,import.meta.url);url.searchParams.set('build',spec.sha256);
 const [gltf,coat]=await Promise.all([loader.loadAsync(url.href),coatOf(THREE,spec)]);painted.set(spec.proud.coat,coat);
 return construct(()=>{const own=new Set(gltf.animations),out=lean.prepareAkhalBody({THREE,gltf,spec});moveToProud(THREE,out,own);
  let hair=null;out.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==='ProudHair')hair=o;});const g=hair.geometry;g.userData.nativeLookHair=true;
  // Fewer locks farther away: the most needed ones come first in the file.
  g.userData.proudLevels=[g,...[hair.userData.middle,hair.userData.far].map(n=>{const c=new THREE.BufferGeometry();for(const [k,a]of Object.entries(g.attributes))c.setAttribute(k,a);c.setIndex(g.index);c.setDrawRange(0,n*3);c.boundingSphere=g.boundingSphere;c.boundingBox=g.boundingBox;return c;})];
  return out;});
}
/** Movements that did not come with this file (made for the lean horse): the joints get their new places, the head its turn. */
export function moveToProud(THREE,gltf,own=new Set()){
 const at=gltf.asset?.extras?.places||gltf.parser?.json?.asset?.extras?.places;if(!at)return gltf;const plain=n=>n.replace(/\./g,''),was=Object.fromEntries(Object.entries(at.old).map(([k,v])=>[plain(k),v])),now=Object.fromEntries(Object.entries(at.new).map(([k,v])=>[plain(k),v])),big=new Set(at.onHead.map(plain)),turn=new THREE.Quaternion().fromArray(at.turn),q=new THREE.Quaternion();
 gltf.animations=gltf.animations.map(clip=>own.has(clip)?clip:new THREE.AnimationClip(clip.name,clip.duration,clip.tracks.map(t=>{
  const [bone,path]=[t.name.slice(0,t.name.lastIndexOf('.')),t.name.slice(t.name.lastIndexOf('.')+1)],next=t.clone(),v=next.values;
  if(path==='position'&&was[bone]){const s=big.has(bone)?at.size:1;for(let i=0;i<v.length;i++)v[i]=now[bone][i%3]+s*(v[i]-was[bone][i%3]);}
  if(path==='quaternion'&&bone===plain(at.head))for(let i=0;i<v.length;i+=4)q.fromArray(v,i).multiply(turn).toArray(v,i);
  return next;}),clip.blendMode));
 return gltf;
}

const SWAY=`
 {
  // Long hair lags behind the horse and streams back when he runs; what lies on the neck slides along it, never into it.
  float phH=_hang.x/255.0,phR=_hang.y,phMine=.82+.36*(hairMass.w*.5+.5);phH*=phH*(phR>2.5?.30:phR>1.5?.75:1.0)*phMine;
  vec3 phD=phSway*phH;float phOut=transformed.x<0.0?-1.0:1.0;if(phR<.5)phD.x=phD.x*.35+phOut*(abs(phD.z)*.34+abs(phD.y)*.18);
  phD+=vec3(.6,.25,1.0)*sin(phTime*(5.0+phMine)+transformed.y*8.0+hairMass.w*5.0)*phWind*.020*phH;
  transformed+=phD;
 }`;
function swing(THREE,inst,mesh,material){
 const u={phSway:{value:new THREE.Vector3()},phTime:{value:0},phWind:{value:0}},previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,...rest){previous?.call(this,shader,...rest);Object.assign(shader.uniforms,u);shader.vertexShader='attribute vec2 _hang;uniform vec3 phSway;uniform float phTime,phWind;\n'+shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>'+SWAY);};
 material.customProgramCacheKey=()=>key+'|proud-sway-1';
 const bone=inst.boneMap['DEF-neck_03'],p=new THREE.Vector3(),o=new THREE.Vector3(),turn=new THREE.Quaternion(),place=new THREE.Vector3(),size=new THREE.Vector3(),last=new THREE.Vector3(),root=new THREE.Vector3(),v=new THREE.Vector3(),speed=new THREE.Vector3(),s=new THREE.Vector3(),ds=new THREE.Vector3(),pull=new THREE.Vector3();let then=0;
 const levels=mesh.geometry.userData.proudLevels;
 mesh.onBeforeRender=()=>{
  const level=levels[Math.min(inst.akhalLevel||0,levels.length-1)];if(mesh.geometry!==level)mesh.geometry=level;
  const now=performance.now()/1000,dt=now-then;if(dt<.004)return;then=now;u.phTime.value=now%1000;
  // Everything in the horse's own directions: how the middle of the neck moves on him, and how fast he goes.
  inst.scene.matrixWorld.decompose(place,turn,size);turn.invert();p.setFromMatrixPosition(bone.matrixWorld).sub(place).applyQuaternion(turn);o.copy(place).sub(root).applyQuaternion(turn).divideScalar(dt);root.copy(place);
  if(dt>.12||o.length()>40){last.copy(p);v.set(0,0,0);return;}
  pull.copy(p).sub(last).divideScalar(dt);last.copy(p);const ax=(pull.x-v.x)/dt,ay=(pull.y-v.y)/dt,az=(pull.z-v.z)/dt;v.copy(pull);speed.lerp(o,1-Math.exp(-dt*5));
  const fast=Math.min(1,Math.max(0,speed.z)/14),k=72,c=6.5,step=Math.min(dt,.05),lim=a=>Math.max(-14,Math.min(14,a));
  pull.set(-lim(ax)*.5,-lim(ay)*.8,-lim(az)*.8);pull.addScaledVector(s,-k).addScaledVector(ds,-c);pull.z-=k*.20*fast;pull.y+=k*.085*fast;
  ds.addScaledVector(pull,step);s.addScaledVector(ds,step);if(s.length()>.26)s.setLength(.26);if(!Number.isFinite(s.x+s.y+s.z)){s.set(0,0,0);ds.set(0,0,0);}
  u.phSway.value.copy(s);u.phWind.value=fast;
 };
 inst.proudHair={mesh,uniforms:u,levels};
}

export function dressAkhalBody({THREE,inst}){
 lean.dressAkhalBody({THREE,inst});const proud=inst.profile.proud;if(!proud)return inst;
 const finish=FINISH[proud.coat],coat=inst.skin.material;coat.map=painted.get(proud.coat);coat.specularColor.setRGB(...finish.coat.specularColor);coat.anisotropy=.35;coat.needsUpdate=true;
 let hair=null,eyes=null;inst.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==='ProudHair')hair=o;if(o.name==='AkhalEyes')eyes=o;});if(eyes)eyes.material.color.set(finish.eye);
 const old=hair.material,h=finish.hair,m=new THREE.MeshPhysicalMaterial({name:'ProudHair',map:old.map,alphaTest:.18,alphaToCoverage:true,side:THREE.DoubleSide,roughness:h.roughness,metalness:0,specularIntensity:.62,envMapIntensity:h.env,anisotropy:.82});
 m.color.setRGB(...h.color);m.specularColor.setRGB(...h.specularColor);if(m.map)m.map.anisotropy=4;hair.material=m;const i=inst.materials.indexOf(old);if(i>=0)inst.materials[i]=m;else inst.materials.push(m);old.dispose();
 inst.scene.updateMatrixWorld(true);applyHorseHairSurface({THREE,material:m,mesh:hair,body:inst.skin,frame:inst.scene,eyes:[],pale:h.pale||null});swing(THREE,inst,hair,m);
 // The levels share every attribute, also those that the hair shading has added.
 const near=hair.geometry;for(const g of near.userData.proudLevels||[])if(g!==near)for(const [name,a]of Object.entries(near.attributes))g.setAttribute(name,a);
 return inst;
}
