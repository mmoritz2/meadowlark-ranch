/* The little one's body at each step: which files she is made of, and how the finished horse is undressed (she wears
 * no saddle) and given her wings. The shapes are drawn by tools/foal-look; skeleton and clips are the good horses'. */
import {nativeLookProfile} from './native-horse-look.mjs?v=pegasus-6';
import {configureNativeCustomization} from './native-horse-customization.js?v=horse-surface-1';
import {loadTaleWool,growTaleWool,calmLight} from './tale-foal-wool.mjs?v=tale-foal-1';
import {createTaleFoalWings,wrapGrownWings} from './tale-foal-wings.mjs?v=tale-foal-1';
export const TALE_STEPS=Object.freeze([
 Object.freeze({step:1,key:'tale-foal-1',look:'foal-1',withers:.96,wing:.45,plumage:'down',coat:'#7f7570',tone:Object.freeze([.80,.805,.825])}),
 Object.freeze({step:2,key:'tale-foal-2',look:'foal-2',withers:1.12,wing:.54,plumage:'first',coat:'#96908c',tone:Object.freeze([.86,.875,.905])}),
 Object.freeze({step:3,key:'tale-foal-3',look:'foal-3',withers:1.38,wing:.92,plumage:'long',coat:'#b0adaa',tone:Object.freeze([.91,.915,.93])}),
]);
const TALE_GROWN='tale-grown';
const catalogs=new WeakMap(),woolRows=new Map(),woolReady=new Map();
/** Tell the horse library about the foal. Nothing big is fetched here, only the list of her files. */
export function registerTaleFoals(library){
 if(!catalogs.has(library))catalogs.set(library,(async()=>{
  await library.manifestReady;const r=await fetch(new URL('./models/tale-foal/manifest.json?v=tale-foal-1',import.meta.url));if(!r.ok)throw Error('Foal list HTTP '+r.status);const looks=await r.json(),breeds=library.manifest.breeds,base=breeds.pegasus?.insteadOf||breeds.pegasus;   // while she is little she keeps the body her foal looks were made for
  if(!base?.nativeLook)throw Error('The foal needs the pegasus body');
  if(!breeds[TALE_GROWN])breeds[TALE_GROWN]={...base,id:TALE_GROWN};   // her mother, and she when she is grown: the same bones as the little one
  for(const s of TALE_STEPS){if(!looks.breeds[s.look])continue;woolRows.set(s.key,looks.breeds[s.look].wool||null);if(breeds[s.key])continue;
   const row=nativeLookProfile(base,{breeds:looks.breeds,strands:base.nativeLook.strands,neutral:base.nativeLook.neutral},s.look);
   breeds[s.key]={...row,id:s.key,name:'The little one',label:'The little one',family:'Tale',withersM:s.withers,nativeRosterAppearance:{wings:false},nativeRosterColors:null,nativeRosterAlias:false};}
  return looks;
 })().catch(e=>{catalogs.delete(library);throw e;}));
 return catalogs.get(library);
}
/** Her body and her wool, ready to be put together. */
export async function loadTaleBody(library,step){
 await registerTaleFoals(library);const key=TALE_STEPS[step-1].key,[asset,wool]=await Promise.all([library.load(key),loadTaleWool(woolRows.get(key)).catch(e=>{console.warn('She is smooth today',e);return null;})]);woolReady.set(key,wool);return asset;
}
/** The grown winged horse of the tale. */
export async function loadTaleGrown(library){await registerTaleFoals(library);return library.load(TALE_GROWN);}
const boneOf=(inst,name)=>inst.bones.find(b=>b.name===name);
/** Undress her, soften her coat and put on her wings. */
export function dressTaleFoal({THREE,inst,step}){
 const S=TALE_STEPS[step-1],scene=inst.scene,hidden=[];
 scene.traverse(o=>{if(o.isSkinnedMesh&&[13895,5092].includes(o.geometry.attributes.position.count)){o.visible=false;hidden.push(o);}});
 const hide=inst.skin.material;hide.color.setRGB(...S.tone);if('sheen'in hide){hide.sheen=.34;hide.sheenRoughness=.80;hide.sheenColor.set('#a8a4a2');hide.roughness=.97;hide.specularIntensity=.14;}calmLight(hide);
 scene.updateWorldMatrix(true,true);
 const local=S.withers/Math.abs(scene.scale.y||1),spine=boneOf(inst,'spine_04_012'),at=scene.worldToLocal(spine.getWorldPosition(new THREE.Vector3())),mount=new THREE.Group();mount.name='Tale foal wing mount';
 mount.position.set(0,local*.915,at.z+local*.035);
 const scale=local/1.52*S.wing;mount.scale.setScalar(scale);
 // How broad she is there, measured on her own skin.
 const p=new THREE.Vector3(),q=inst.skin.geometry.attributes.position,into=scene.matrixWorld.clone().invert().multiply(inst.skin.matrixWorld);let half=0;inst.skin.skeleton.update();
 for(let i=0;i<q.count;i++){inst.skin.getVertexPosition(i,p).applyMatrix4(into);if(p.x>half&&Math.abs(p.y-mount.position.y)<.05&&Math.abs(p.z-mount.position.z)<.09)half=p.x;}
 const out=(half-local*.012)/scale,skin=sideOf(THREE,inst,mount,scale,out),wings=createTaleFoalWings({THREE,plumage:S.plumage,coat:S.coat,skin,tone:S.tone}),wool=growTaleWool({THREE,inst,wool:woolReady.get(S.key),withers:S.withers,tone:S.tone});softHair(inst,S.tone);mount.add(wings.group);
 for(const set of wings.pairs)for(const w of set.pair)w.position.x=w.userData.sgn*out;
 scene.add(mount);scene.updateWorldMatrix(true,true);spine.attach(mount);
 const light=coarser(THREE,inst);return {wings,mount,half:half*Math.abs(scene.scale.y||1),hidden,step:S,wool,far:light.far,dispose(){light.drop();wool?.dispose();}};
}
/* How far out her side is at every height and length round the wing: a small grid measured on her own skin, in the wing's
 * own measure and seen from its shoulder (out). */
function sideOf(THREE,inst,mount,scale,out){
 const Y0=-1.15,Z0=-2.3,D=.055,NY=31,NZ=56,x=new Float32Array(NY*NZ).fill(-1),p=new THREE.Vector3(),q=inst.skin.geometry.attributes.position,into=inst.scene.matrixWorld.clone().invert().multiply(inst.skin.matrixWorld);
 for(let i=0;i<q.count;i++){inst.skin.getVertexPosition(i,p).applyMatrix4(into).sub(mount.position).divideScalar(scale);const y=(p.y-Y0)/D,z=(p.z-Z0)/D;if(y<0||z<0||y>NY-1||z>NZ-1)continue;const a=Math.abs(p.x);for(const j of [Math.floor(y),Math.ceil(y)])for(const k of [Math.floor(z),Math.ceil(z)]){const n=j*NZ+k;if(a>x[n])x[n]=a;}}
 for(let pass=0;pass<40;pass++){let open=0;const old=x.slice();for(let j=0;j<NY;j++)for(let k=0;k<NZ;k++){const n=j*NZ+k;if(old[n]>=0)continue;let sum=0,w=0;for(const [a,b]of [[1,0],[-1,0],[0,1],[0,-1]]){const J=j+a,K=k+b;if(J>=0&&J<NY&&K>=0&&K<NZ&&old[J*NZ+K]>=0){sum+=old[J*NZ+K];w++;}}if(w)x[n]=sum/w;else open++;}if(!open)break;}
 for(let pass=0;pass<2;pass++){const old=x.slice();for(let j=1;j<NY-1;j++)for(let k=1;k<NZ-1;k++){const n=j*NZ+k;x[n]=Math.max(old[n]*.98,(old[n]*4+(old[n-1]+old[n+1]+old[n-NZ]+old[n+NZ])*1.5+(old[n-NZ-1]+old[n-NZ+1]+old[n+NZ-1]+old[n+NZ+1])*.5)/12);}}
 return (y,z)=>{const a=Math.max(0,Math.min(NY-1.001,(y-Y0)/D)),b=Math.max(0,Math.min(NZ-1.001,(z-Z0)/D)),j=a|0,k=b|0,u=a-j,v=b-k,n=j*NZ+k;return (x[n]*(1-v)+x[n+1]*v)*(1-u)+(x[n+NZ]*(1-v)+x[n+NZ+1]*v)*u-out;};
}
/* Baby hair does not shine, and it is paler toward its ends. */
function softHair(inst,tone){
 const box=inst.skin.geometry.boundingBox||(inst.skin.geometry.computeBoundingBox(),inst.skin.geometry.boundingBox),low=box.min.y,tall=box.max.y-low,leg={value:{x:low+tall*.09,y:low+tall*.17}};
 inst.scene.traverse(o=>{if(!o.isSkinnedMesh||o===inst.skin||!o.geometry.userData.nativeLookHair)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m.userData.taleSoft)continue;m.userData.taleSoft=true;m.roughness=.95;m.specularIntensity=.22;m.envMapIntensity=.55;m.anisotropy=.15;m.sheen=.4;m.sheenRoughness=.8;m.sheenColor?.set('#c4bfbb');m.color.multiplyScalar((tone[0]+1)*.5);const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(sh,r){before?.call(this,sh,r);sh.uniforms.taleLeg=leg;sh.vertexShader='varying float vTaleY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTaleY=position.y;');
   // over the hooves it is as dark as her legs
   sh.fragmentShader='uniform vec2 taleLeg;varying float vTaleY;\n'+sh.fragmentShader.replace('#include <alphamap_fragment>','float taleUp=smoothstep(taleLeg.x,taleLeg.y,vTaleY);diffuseColor.rgb*=mix(mix(.42,.62,vMapUv.y),mix(.86,1.62,smoothstep(.30,.98,vMapUv.y)),taleUp);\n#include <alphamap_fragment>');};m.customProgramCacheKey=()=>key+'|tale-soft-2';calmLight(m);}});
}
/* The coarse skin for far away: the same points and bones, only fewer triangles between them. Points that lie in the
 * same small box of the resting body are taken together, so no new shape has to be loaded. */
const coarse=new WeakMap();
function coarseIndex(geometry){
 if(coarse.has(geometry))return coarse.get(geometry);const p=geometry.attributes.position,I=geometry.index,own=new Uint32Array(p.count),boxes=new Map();geometry.computeBoundingBox();const size=geometry.boundingBox.max.y-geometry.boundingBox.min.y,cell=size*.030;
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)/cell)+','+Math.round(p.getY(i)/cell)+','+Math.round(p.getZ(i)/cell);if(!boxes.has(k))boxes.set(k,i);own[i]=boxes.get(k);}
 const out=[];for(let i=0;i<I.count;i+=3){const a=own[I.getX(i)],b=own[I.getX(i+1)],c=own[I.getX(i+2)];if(a!==b&&b!==c&&a!==c)out.push(a,b,c);}
 const index=new Uint32Array(out);coarse.set(geometry,index);return index;
}
function coarser(THREE,inst){
 const skin=inst.skin,fine=skin.geometry;let light=null;const small=[];inst.scene.traverse(o=>{if(o.isSkinnedMesh&&o!==skin&&o.visible&&o.geometry.attributes.position.count===2028)small.push(o);});
 return {far(on){if(on&&!light){light=new THREE.BufferGeometry();for(const [k,a]of Object.entries(fine.attributes))light.setAttribute(k,a);light.setIndex(new THREE.BufferAttribute(coarseIndex(fine),1));light.boundingBox=fine.boundingBox;light.boundingSphere=fine.boundingSphere;}
   skin.geometry=on?light:fine;for(const o of small)o.visible=!on;},
  // the points belong to the shared body and stay
  drop(){if(!light)return;skin.geometry=fine;for(const k of Object.keys(light.attributes))light.deleteAttribute(k);light.dispose();light=null;}};
}
/* The coat of a baby gives way to the coat of a grown horse, from the shoulders outwards, with a soft edge. A dyed coat
 * is a copy of the plain one and brings along what was already written into that: then only the numbers are handed on. */
export function babyCoat(THREE,inst){
 const u={taleShed:{value:1},taleBaby:{value:new THREE.Color('#b0adaa')},taleBox:{value:new THREE.Vector4()}},g=inst.skin.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;u.taleBox.value.set(b.min.y,b.max.y-b.min.y,b.min.z,b.max.z-b.min.z);
 const done=new WeakSet();
 return {u,patch(m){if(!m||done.has(m))return;done.add(m);const before=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=function(shader,r){before?.call(this,shader,r);Object.assign(shader.uniforms,u);if(shader.fragmentShader.includes('taleShed'))return;
   shader.vertexShader='varying vec3 taleAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntaleAt=position;');
   shader.fragmentShader='uniform float taleShed;uniform vec3 taleBaby;uniform vec4 taleBox;varying vec3 taleAt;\nfloat taleHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float taleNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(taleHash(i),taleHash(i+vec3(1,0,0)),f.x),mix(taleHash(i+vec3(0,1,0)),taleHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(taleHash(i+vec3(0,0,1)),taleHash(i+vec3(1,0,1)),f.x),mix(taleHash(i+vec3(0,1,1)),taleHash(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+shader.fragmentShader.replace('#include <alphamap_fragment>',`
    if(taleShed<.999){float ty=(taleAt.y-taleBox.x)/taleBox.y,tz=(taleAt.z-taleBox.z)/taleBox.w,away=clamp(length(vec2((tz-.62)*1.1,(ty-.66)*.95)),0.,1.),n=taleNoise(taleAt*(9./taleBox.y))*.16+taleNoise(taleAt*(38./taleBox.y))*.07,hair=taleNoise(taleAt*vec3(420.,130.,110.)/taleBox.y);
     // tuft by tuft, the way a foal sheds: single hairs of the new coat come first
     float grown=smoothstep(-.13,.13,taleShed*1.46-.18-away-n+(hair-.5)*.30),shade=dot(diffuseColor.rgb,vec3(.3,.59,.11));vec3 baby=taleBaby*mix(.72,1.08,clamp(shade*1.1,0.,1.))*mix(.58,1.,smoothstep(.10,.42,ty));diffuseColor.rgb=mix(mix(baby,diffuseColor.rgb,step(shade,.018)),diffuseColor.rgb,grown);}
    #include <alphamap_fragment>`);};
   m.customProgramCacheKey=()=>key.includes('|tale-shed-2')?key:key+'|tale-shed-2';m.needsUpdate=true;}};
}
/** Step 4 is the game's own pegasus: she only leaves her saddle off, and may still wear the last of her baby coat. */
export function dressGrownFoal({THREE,inst,traits=null}){
 const hidden=[];inst.scene.traverse(o=>{if(o.isSkinnedMesh&&[13895,5092].includes(o.geometry.attributes.position.count)){o.visible=false;hidden.push(o);}});
 const shed=babyCoat(THREE,inst),f=inst.nativeFantasy,wings=wrapGrownWings({THREE,fantasy:f});let worn=null;
 function wear(t){if(!t||worn===t.colors.body)return;worn=t.colors.body;configureNativeCustomization({THREE,rig:inst,horse:{breed:'pegasus',id:7,colors:t.colors,mark:t.mark,markCol:t.markCol||undefined},defaults:null});}
 if(traits)wear(traits);
 const pair=f?.pair;let half=0;if(pair){inst.scene.updateWorldMatrix(true,true);half=pair[0].getWorldPosition(new THREE.Vector3()).distanceTo(pair[1].getWorldPosition(new THREE.Vector3()))/2;}
 return {wings,mount:f?.wingMount||inst.scene,half,hidden,step:null,...coarser(THREE,inst,null),
  reveal(id,amount){const t=REVEAL[id];if(t)wear(t);shed.patch(inst.skin.material);shed.u.taleShed.value=amount;},dispose(){inst.nativeCustomization?.dispose?.();inst.nativeFantasy?.dispose?.();}};
}
const REVEAL={moon:{colors:{body:'#f2f5fb',mane:'#dfe7f4'},mark:'none'},rain:{colors:{body:'#b9bec6',mane:'#787f8a'},mark:'dapple'},night:{colors:{body:'#2a2a3a',mane:'#14141c'},mark:'none'}};
