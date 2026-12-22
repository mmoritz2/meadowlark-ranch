import {createRainWardrobeFit111,createRainSleeveMask111} from './rider-rain-wardrobe111.mjs?v=rain-wardrobe111-20261024';
import {createRiderLibrary as createWardrobe} from './rider-wardrobe.js?v=character-foundation99-20261021';
import {prepareRainPosture111} from './rider-rain-posture111.mjs?v=rain-posture111-20261024';
import {installRainAccessories109} from './rider-rain-accessories109.mjs?v=rain-character109-20261023';
import {RAIN_PAINT,RAIN_SKIN_TINT,rainSurfaceLoader,attachRainSurface,finishSkin,finishEyes,finishHair,finishBrows,finishCloth,finishLeather,finishGarment,finishHelmet,finishWebbing,spreadArmBends} from './rider-rain-finish112.mjs?v=rain-finish112-1';
import {installRainHelmet109} from './rider-rain-helmet109.mjs?v=rain-finish112-1';

// These are variations of Rain's authored hair pieces, with their fitted crown
// retained. Unsupported old saved styles fall back to the complete ponytail.
export const RAIN_HAIR_STYLES=[
 {id:'ponytail',label:'Sculpted ponytail',body:['f']},
 {id:'bun',label:'Sculpted bun',body:['f']},
 {id:'crop',label:'Swept crop',body:['f']},
];
export function rainHairId(id){
 return id==='bun'||id==='lowbun'||id==='highbun'?'bun':id==='crop'||id==='short'||id==='pixie'?'crop':'ponytail';
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const partName=mesh=>mesh.name.replace(/^Rain[_-]/i,'').replace(/^GEO-rain-/,'').replace(/-(evaluated|preview)$/,'');
const shortOutfits=new Set(['polo','sportpolo','breton','daisytee']);
const noSleeveOutfits=new Set([]);
const measuredNecks=new WeakMap();
function measureNeckMask110(T,model,fallbackY){
 let m=measuredNecks.get(model);if(!m||m.fallbackY!==fallbackY)measuredNecks.set(model,m={fallbackY,neck:readNeckMask110(T,model,fallbackY)});
 const n=m.neck;return {...n,bounds:n.bounds.map(b=>b.slice()),uniform:{value:n.uniform.value.clone()},height:{value:n.minY}};
}
function readNeckMask110(T,model,fallbackY){
 let head,body;model.scene.traverse(m=>{if(!m.isMesh)return;const n=partName(m);if(n==='head')head=m.geometry.attributes.position;if(n==='body')body=m.geometry.attributes.position;});
 if(!head||!body)throw Error('Rain neck-mask measurements require head and body');
 const key=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*10000)).join(':'),headKeys=new Set();
 for(let i=0;i<head.count;i++)headKeys.add(key(head,i));
 let ringMin=Infinity,ringCount=0;
 for(let i=0;i<body.count;i++)if(headKeys.has(key(body,i))){ringMin=Math.min(ringMin,body.getY(i));ringCount++;}
 const minY=(Number.isFinite(ringMin)?ringMin:fallbackY)-.012,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let samples=0;
 // A measured neck band excludes the lateral shoulder flare. The same small
 // anatomical limit that removes the old skin wings also bounds this sample.
 for(let i=0;i<body.count;i++)if(body.getY(i)>=minY&&Math.abs(body.getX(i))<=.065){const p=[body.getX(i),body.getY(i),body.getZ(i)];for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[a]);hi[a]=Math.max(hi[a],p[a]);}samples++;}
 if(!samples)throw Error('Rain neck band is empty');
 const cx=(lo[0]+hi[0])*.5,cz=(lo[2]+hi[2])*.5,rx=T.MathUtils.clamp((hi[0]-lo[0])*.5+.001,.052,.065),rz=T.MathUtils.clamp((hi[2]-lo[2])*.5+.006,.055,.075);
 return {centerX:cx,centerZ:cz,radiusX:rx,radiusZ:rz,minY,sharedRingVertices:ringCount,bandSamples:samples,bounds:[lo,hi],uniform:{value:new T.Vector4(cx,cz,rx,rz)},height:{value:minY}};
}
const RAIN_HELMET_RIM_GLSL=`
float rainHelmetRim(float th,float cy){float a=abs(th)/3.14159265359;
 float t=a<.28?a/.28:a<.62?(a-.28)/.34:(a-.62)/.38;t=t*t*(3.-2.*t);return a<.28?cy+.041-.028*t:a<.62?cy+.013-.053*t:cy-.040-.020*t;
}`;

function sourceDye(T,material,kind,uniforms,state,strands=true){
 const m=material.clone(),previous=m.onBeforeCompile,previousKey=m.customProgramCacheKey();
 // Keep the accepted painted skin, physical eye material and all source maps.
 // Colours only change after a corresponding wardrobe field is supplied.
 const dye=kind==='hair'?uniforms.hair:kind==='top'?uniforms.shirt:kind==='jeans'?uniforms.pants:kind==='shoes'?uniforms.boots:kind==='head'||kind==='body'?uniforms.skin:kind==='eyebrows'?uniforms.hair:null;
 if(dye||kind==='body'||kind==='eyes'||kind==='scarf'){
  m.onBeforeCompile=shader=>{
   previous.call(m,shader);
   shader.uniforms.uRainDye=dye||uniforms.skin;
   shader.uniforms.uRainDyeEnabled=kind==='hair'||kind==='eyebrows'?uniforms.hairOn:kind==='top'?uniforms.shirtOn:kind==='jeans'?uniforms.pantsOn:kind==='shoes'?uniforms.bootsOn:uniforms.skinOn;
   shader.uniforms.uRainEye=uniforms.eyes;shader.uniforms.uRainEyeEnabled=uniforms.eyesOn;
   shader.uniforms.uRainSourceOutfit=state.sourceUniform;shader.uniforms.uRainArmCuff=state.armCuff;
   if(kind==='body'){shader.uniforms.uRainNeckFit=state.neckFit.uniform;shader.uniforms.uRainNeckMinY=state.neckFit.height;shader.uniforms.uRainSleeveL=state.sleeveMask.left;shader.uniforms.uRainSleeveR=state.sleeveMask.right;}
   if(kind==='hair')Object.assign(shader.uniforms,{uRainHelmet:state.helmetUniforms.enabled,uRainHeadInverse:state.helmetUniforms.headInverse,uRainHelmetInverse:state.helmetUniforms.objectInverse,uRainHelmetCenter:state.helmetUniforms.center});
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRainBind;'+(kind==='body'?'\nattribute vec2 rainArmCoverage;varying vec2 vRainArm;varying vec3 vRainPosedWorld;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvRainBind=position;'+(kind==='body'?'vRainArm=rainArmCoverage;':''));
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRainBind;'+(kind==='body'?'varying vec2 vRainArm;varying vec3 vRainPosedWorld;uniform vec4 uRainNeckFit,uRainSleeveL,uRainSleeveR;uniform float uRainNeckMinY;':'')+'uniform vec3 uRainDye,uRainEye;uniform float uRainDyeEnabled,uRainEyeEnabled,uRainSourceOutfit,uRainArmCuff;');
   if(kind==='body')shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\nvRainPosedWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
   let tint='';
   if(kind==='hair')tint='float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.75,1.55,1.45),uRainDye*.66*pow(clamp(l/'+RAIN_PAINT.hair+',.25,2.2),.55),uRainDyeEnabled);';
   else if(kind==='eyes'||kind==='scarf'||kind==='eyebrows')tint='';
   else if(kind==='head'||kind==='body')tint=RAIN_SKIN_TINT;
   else tint='float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,uRainDye*clamp(l/'+(RAIN_PAINT[kind]||.35)+',.30,1.45),uRainDyeEnabled);';
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{'+tint+'}');
   if(kind==='hair'){
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uRainHelmet;uniform mat4 uRainHeadInverse,uRainHelmetInverse;uniform vec3 uRainHelmetCenter;\n'+RAIN_HELMET_RIM_GLSL);
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(uRainHelmet>.5){vec3 hp=(uRainHelmetInverse*uRainHeadInverse*vec4(vRainBind,1.0)).xyz;float rim=rainHelmetRim(atan(hp.x-uRainHelmetCenter.x,hp.z-uRainHelmetCenter.z),uRainHelmetCenter.y);if(hp.y>rim-.002)discard;}');
   }
   if(kind==='body')shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(uRainSourceOutfit<.5){vec2 neckUV=vec2((vRainBind.x-uRainNeckFit.x)/uRainNeckFit.z,(vRainBind.z-uRainNeckFit.y)/uRainNeckFit.w);bool neckSkin=vRainBind.y>uRainNeckMinY+.060*smoothstep(-.050,-.080,vRainBind.z) && dot(neckUV,neckUV)<1.0;vec4 cuff=vRainBind.x>=0.0?uRainSleeveL:uRainSleeveR;bool exposedArm=max(vRainArm.x,vRainArm.y)>=.025 && dot(cuff.xyz,vRainPosedWorld)+cuff.w>=0.0;if(!neckSkin && !exposedArm)discard;}');
   if(kind==='head'||kind==='body')finishSkin(shader,state,kind,RAIN_HELMET_RIM_GLSL);
   else if(kind==='eyes')finishEyes(T,m,shader,state,RAIN_HELMET_RIM_GLSL);
   else if(kind==='hair'){if(strands)finishHair(shader,state);}   // the tie round the ponytail has no strands to follow
   else if(kind==='eyebrows')finishBrows(shader,uniforms);
   else if(kind==='shoes')finishLeather(shader);
   else finishCloth(shader,{baked:true,tuck:kind==='jeans'?'.012*smoothstep(1.030,1.058,position.y)':'',weave:kind==='jeans'?1:0,fold:kind==='jeans'?.55:kind==='top'?.95:.2});
  };
  m.customProgramCacheKey=()=>previousKey+'-rain112-'+kind+(kind==='hair'?strands?'-helmet-rim1':'-tie':'');m.needsUpdate=true;
 }
 return m;
}


function measureSourceSoles(T,rig,shoes){
 const saved=new Map(Object.entries(rig.bones).map(([name,b])=>[name,{p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}])),contacts={},V=(...v)=>new T.Vector3(...v);
 try{
  for(const[name,s]of rig.kit.seat.local){const b=rig.bones[name];if(b){b.position.copy(s.p);b.quaternion.copy(s.q);}}
  rig.root.updateWorldMatrix(true,true);rig.root.updateMatrixWorld(true);rig.body.skeleton.update();
  const matrix=rig.root.matrixWorld.clone().invert(),point=name=>rig.bones[name].getWorldPosition(V()).applyMatrix4(matrix),a=shoes.geometry.attributes,names=rig.body.skeleton.bones.map(b=>b.name);
  for(const S of['R','L']){
   const side=S==='R'?'l':'r',ankle=point('foot_'+side),ball=point('ball_'+side),forward=ball.clone().sub(ankle).normalize(),up=V(0,1,0).addScaledVector(forward,-forward.y).normalize(),right=V().crossVectors(forward,up).normalize(),near=[];
   for(let i=0;i<a.position.count;i++){
    let owned=0;for(let k=0;k<4;k++)if(['foot_'+side,'ball_'+side].includes(names[a.skinIndex.getComponent(i,k)]))owned+=a.skinWeight.getComponent(i,k);
    if(owned<.65)continue;const p=shoes.getVertexPosition(i,V()).applyMatrix4(shoes.matrixWorld).applyMatrix4(matrix),delta=p.clone().sub(ball);
    if(Math.abs(delta.dot(forward))<.045&&Math.abs(delta.dot(right))<.045)near.push({p,height:delta.dot(up),id:i});
   }
   if(!near.length)throw Error('Rain shoe lacks measured '+S+' ball-of-foot support');
   const lowest=Math.min(...near.map(v=>v.height)),sole=near.filter(v=>v.height<=lowest+.006),contact=V();for(const v of sole)contact.add(v.p);contact.multiplyScalar(1/sole.length);
   contacts[S]={point:contact.sub(ankle),forward:ball.sub(ankle),samples:sole.length,vertices:sole.map(v=>v.id),source:'Rain_shoes'};
  }
 }finally{for(const[name,s]of saved){const b=rig.bones[name];b.position.copy(s.p);b.quaternion.copy(s.q);b.scale.copy(s.s);}rig.root.updateMatrixWorld(true);rig.body.skeleton.update();}
 return contacts;
}

function sourceHair(T,rig,parts,hat){
 const pony=parts.get('hair_ponytail'),strand=parts.get('hair_strand'),band=parts.get('hairband'),crown=parts.get('hair_main');
 const sources=new Map(),owned=new Set(),headId=rig.body.skeleton.bones.indexOf(rig.bones.Head),inverse=rig.body.skeleton.boneInverses[headId],bind=rig.body.bindMatrix;
 const local=inverse.clone().multiply(bind),world=local.clone().invert(),V=(...x)=>new T.Vector3(...x);
 for(const m of[pony,strand,band])if(m){const g=m.geometry.clone();m.geometry=g;owned.add(g);sources.set(m,g.attributes.position.array.slice());}
 const combed=rig.kit.rainSurface112?.strandMeshes&&pony?.geometry.attributes.rainAlong?pony.geometry.attributes.rainAlong.array.slice():null;
 let key='',style='ponytail',helmet=false;
 const anchor=band?new T.Box3().setFromBufferAttribute(band.geometry.attributes.position).getCenter(V()).applyMatrix4(local):V(0,.09,-.08);
 function apply(id,on=false){
  style=rainHairId(id);helmet=!!on;const next=style+'|'+helmet;
  // Creator staging can re-enable shadows on every mesh after construction.
  // Restore the clipped crown's depth-pass state even for an unchanged look.
  if(next===key){for(const m of[crown,strand,band])if(m)m.castShadow=!helmet;return;}key=next;
  for(const[m,source]of sources){const p=m.geometry.attributes.position;p.array.set(source);m.visible=true;
   if(m===pony&&combed){const a=m.geometry.attributes.rainAlong;a.array.set(combed);a.needsUpdate=true;}
   if(m===pony&&style==='bun'&&combed){
    // The tail wound once and a bit round the tie: each point keeps its place along the tail and round it.
    const s=m.geometry.attributes.rainStrand,a=m.geometry.attributes.rainAlong,k=.5/32767,back=V(0,.10,-1).normalize(),up=V(0,1,0).addScaledVector(back,-back.y).normalize(),side=V().crossVectors(up,back),mid=anchor.clone().addScaledVector(back,.006),turnBack=world.clone();
    let length=0;for(let i=0;i<p.count;i++)length=Math.max(length,s.array[i*4+1]*k);
    for(let i=0;i<p.count;i++){const l=s.array[i*4+1]*k/length,angle=Math.atan2(s.array[i*4+3],s.array[i*4]),turn=l*Math.PI*2.35,ring=.0185-.004*l,thick=.0165*Math.min(1,.45+l*4)*(1-.65*smooth(.80,1,l)),out=V().addScaledVector(up,Math.cos(turn)).addScaledVector(side,Math.sin(turn)),q=mid.clone().addScaledVector(out,ring+Math.cos(angle)*thick).addScaledVector(back,Math.sin(angle)*thick+.010+.006*l).applyMatrix4(world);
     p.setXYZ(i,q.x,q.y,q.z);const t=V().addScaledVector(up,-Math.sin(turn)).addScaledVector(side,Math.cos(turn)).transformDirection(turnBack);for(let c=0;c<3;c++)a.array[i*4+c]=Math.round(t.getComponent(c)*127);}
   }else if(m===pony&&style==='bun'){
    for(let i=0;i<p.count;i++){
     const q=V().fromBufferAttribute(p,i).applyMatrix4(local),delta=q.clone().sub(anchor),t=smooth(.016,.065,delta.length());
     // The attachment is exact; the hanging tail gathers into an oval roll
     // immediately behind the tie instead of separating from the crown.
     const gathered=V(delta.x*1.30,delta.y*.16-.012,-.035+delta.z*.23);
     q.copy(anchor).add(delta.lerp(gathered,t));q.applyMatrix4(world);p.setXYZ(i,q.x,q.y,q.z);
    }
   }
   // Under a helmet the tie sits at the nape, just below the back rim. Left where it is loose, the rim cut
   // straight through the tail and the rest of it hung in the air behind her.
   if(helmet&&hat&&m!==strand&&style!=='crop'){
    const drop=V(0,hat.rimY(Math.PI)-.020-anchor.y,hat.cz-hat.rz+.040-anchor.z);
    for(let i=0;i<p.count;i++){const q=V().fromBufferAttribute(p,i).applyMatrix4(local),far=m===band?0:q.distanceTo(anchor);q.addScaledVector(drop,1-.55*smooth(.05,.34,far)).applyMatrix4(world);p.setXYZ(i,q.x,q.y,q.z);}
   }
   if(style==='crop'&&(m===pony||m===band))m.visible=false;
   if(helmet&&m===strand)m.visible=false;
   p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
  }
  if(crown)crown.visible=true;
  // A clipped quiff must not remain in the unpatched depth shadow pass. Lower
  // ponytail pieces still cast below the helmet; crown/strand/band resume their
  // source shadows immediately when the helmet is removed.
  for(const m of[crown,strand,band])if(m)m.castShadow=!helmet;
 }
 return {apply,get style(){return style;},evidence:()=>({style,helmet,sourceCrownPreserved:true,variants:RAIN_HAIR_STYLES.map(s=>s.id)}),dispose(){for(const g of owned)g.dispose();sources.clear();}};
}

export function installRain109(T,rig,initialLook={},lifecycle){
 if(rig.rain109)return rig;
 const imported=[],materials=[],privateGeometry=new Set(),parts=new Map(),bind=rig.body.bindMatrix,oldHair=rig.hair;
 const old={look:rig.setLook,outfit:rig.setOutfit,hair:rig.setHair,dispose:rig.dispose,refresh:rig.refreshAccessories,update:rig.updateHairMass};
 let look={...initialLook},nested=0,dead=false;
 const color=()=>({value:new T.Color(1,1,1)}),toggle=()=>({value:0});
 const uniforms={hair:color(),shirt:color(),pants:color(),boots:color(),skin:color(),eyes:color(),hairOn:toggle(),shirtOn:toggle(),pantsOn:toggle(),bootsOn:toggle(),skinOn:toggle(),eyesOn:toggle()};
 const state=rig.rain109={source:'Rain Rig (CC) Blender Foundation | studio.blender.org',imported,eyeColors:rig.rainEyeColors109||[],sourceOutfit:true,sourceUniform:{value:1},armCuff:{value:rig.kit.zones.cuffX-.012},neckCut:rig.kit.zones.neckY+.055};
 state.neckFit=measureNeckMask110(T,rig.kit.rain109,state.neckCut);
 state.sleeveMask=createRainSleeveMask111(T,rig);
 const headIndex=rig.body.skeleton.bones.indexOf(rig.bones.Head),helmetGeo=rig.kit.helmetGeo;
 rig.helmet.updateMatrix();
 state.helmetUniforms={enabled:rig.u.uHelmet,headInverse:{value:rig.body.skeleton.boneInverses[headIndex].clone().multiply(bind)},objectInverse:{value:rig.helmet.matrix.clone().invert()},center:{value:new T.Vector3(helmetGeo.cx,helmetGeo.cy,helmetGeo.cz)},shape:{value:new T.Vector4(.09,.10,0,0)},headWorldInverse:{value:new T.Matrix4()}};
 rig.root.name='Rain rider';
 rig.kit.rain109.scene.traverse(src=>{
  if(!src.isMesh)return;const name=partName(src),kind=name.startsWith('hair')?'hair':name;
  const material=Array.isArray(src.material)?src.material.map(m=>sourceDye(T,m,kind,uniforms,state,name!=='hairband')):sourceDye(T,src.material,kind,uniforms,state,name!=='hairband');
  materials.push(...(Array.isArray(material)?material:[material]));
  let geometry=src.geometry;
  if(name==='body'){
   geometry=src.geometry.clone();privateGeometry.add(geometry);
   const a=geometry.attributes,coverage=new Float32Array(a.position.count*2),names=rig.body.skeleton.bones.map(b=>b.name);let handVertices=0,armVertices=0;
   for(let i=0;i<a.position.count;i++){let hand=0,arm=0;for(let k=0;k<4;k++){const bone=names[a.skinIndex.getComponent(i,k)]||'',w=a.skinWeight.getComponent(i,k);if(/^(hand|index|middle|ring|pinky|thumb)_/.test(bone))hand+=w;if(/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)_/.test(bone))arm+=w;}coverage[i*2]=hand;coverage[i*2+1]=arm;if(hand>.025)handVertices++;if(arm>.025)armVertices++;}
   geometry.setAttribute('rainArmCoverage',new T.BufferAttribute(coverage,2));state.skinCoverage={handVertices,armVertices,source:'canonical deform weights'};
   const jointX=bone=>Math.abs(new T.Vector3().setFromMatrixPosition(rig.body.skeleton.boneInverses[names.indexOf(bone)].clone().invert()).applyMatrix4(bind.clone().invert()).x);
   state.armBends=spreadArmBends(T,geometry,names,{shoulder:jointX('upperarm_l'),elbow:jointX('lowerarm_l')});
  }
  const mesh=new T.SkinnedMesh(geometry,material);mesh.name='Rain_'+name;mesh.bind(rig.body.skeleton,bind);mesh.frustumCulled=false;
  mesh.castShadow=!['eyes','eye_dots','eyelashes','eyebrows'].includes(name);mesh.receiveShadow=!['eye_dots','eyelashes'].includes(name);mesh.userData.rain109=true;mesh.userData.rainPart=name;
  if(name==='body')mesh.onBeforeRender=()=>state.sleeveMask.update(mesh);
  if(name==='head'||name==='eyes')mesh.onBeforeRender=()=>state.helmetUniforms.headWorldInverse.value.copy(rig.bones.Head.matrixWorld).invert();
  if(name==='shoes')mesh.userData.riderSurfaceRole='footwear';
  rig.body.parent.add(mesh);parts.set(name,mesh);imported.push(mesh);
 });
 if(!parts.get('head')||!parts.get('body')||!parts.get('eyes'))throw Error('Complete Rain109 source body, head and eyes required');
 const fittedHelmet=installRainHelmet109(T,rig,{head:parts.get('head'),eyes:parts.get('eyes')});
 state.helmetUniforms.center.value.set(fittedHelmet.metadata.cx,fittedHelmet.metadata.cy,fittedHelmet.metadata.cz);
 state.helmetUniforms.shape.value.set(fittedHelmet.metadata.rx,fittedHelmet.metadata.rz,0,0);
 state.helmetMetadata=fittedHelmet.metadata;
 for(const m of rig.helmet.children)if(m.visible&&m.isMesh&&!state.helmetFinished?.has(m.material)){(state.helmetFinished||=new Set()).add(m.material);if(m.name.includes('strap'))finishWebbing(m.material);else finishHelmet(T,m.material,fittedHelmet.metadata,{rim:RAIN_HELMET_RIM_GLSL});}
 const hair=sourceHair(T,rig,parts,fittedHelmet.metadata),fit=createRainWardrobeFit111(T,rig,parts),sourceSoles=measureSourceSoles(T,rig,parts.get('shoes'));
 state.parts=parts;state.hair=hair;state.fit=fit;
 state.sourceFootContacts=sourceSoles;state.updateSoleContacts=()=>{if(state.adoptedR)for(const S of['L','R'])state.adoptedR.sk.by['foot'+S].userData.soleContact=state.sourceOutfit?sourceSoles[S]:rig.kit.seat.footContacts[S];};
 function updateColors(){
  for(const key of['hair','shirt','pants','boots','skin']){if(look[key]){uniforms[key].value.set(look[key]);uniforms[key+'On'].value=1;}else uniforms[key+'On'].value=0;}
  const e=rig.rain109.eyeColors?.find(e=>e.id===look.eyes);if(e){uniforms.eyes.value.set(e.col);uniforms.eyesOn.value=1;}else uniforms.eyesOn.value=0;
 }
 function refresh(){
  if(dead||rig.disposed)return;
  state.sourceOutfit=rig.outfitId==='riding';state.sourceUniform.value=state.sourceOutfit?1:0;
  const cuff=shortOutfits.has(rig.outfitId)?.315:noSleeveOutfits.has(rig.outfitId)?.205:rig.kit.zones.cuffX-.012;state.armCuff.value=cuff;
  for(const m of[rig.body,rig.face,rig.eyes,rig.brows,oldHair])if(m)m.visible=false;
  rig.root.getObjectByName('rider-eyelashes')?.removeFromParent();
  {const g=parts.get('body').geometry,bends=state.armBends,set=state.sourceOutfit?bends.bare:shortOutfits.has(rig.outfitId)||noSleeveOutfits.has(rig.outfitId)?bends.short:bends.authored;for(const k in set)if(g.attributes[k]!==set[k])g.setAttribute(k,set[k]);}
  for(const m of rig.outfit?.meshes||[])m.visible=!state.sourceOutfit;
  for(const m of rig.boots||[])m.visible=!state.sourceOutfit;
  for(const name of['top','jeans','shoes','scarf'])if(parts.has(name))parts.get(name).visible=state.sourceOutfit;
  for(const m of rig.outfit?.meshes||[])finishGarment(m,false,!!rig.connectedWardrobe?.polo99Selected);for(const m of rig.boots||[])finishGarment(m,true);
  // Her mouth never opens, so nothing behind her lips needs drawing.
  for(const name of['gums_lower','gums_upper','tongue'])if(parts.has(name))parts.get(name).visible=false;
  hair.apply(look.hairStyle,rig.u.uHelmet.value>.5);
  rig.helmet.updateMatrix();state.helmetUniforms.objectInverse.value.copy(rig.helmet.matrix).invert();
  fit.apply();state.sleeveMask.measure();updateColors();state.updateSoleContacts();
 }
 rig.setHair=(id,colorValue,helmet)=>{if(!nested)look={...look,hairStyle:rainHairId(id),...(colorValue?{hair:colorValue}:{})};if(typeof helmet==='boolean')rig.u.uHelmet.value=helmet?1:0;hair.apply(look.hairStyle,rig.u.uHelmet.value>.5);updateColors();};
 rig.setOutfit=(id,callback)=>{look={...look,outfit:id||'riding'};nested++;try{return old.outfit.call(rig,id,()=>{if(!nested)refresh();callback?.();});}finally{if(!--nested)refresh();}};
 rig.setLook=f=>{look={...look,...f};nested++;try{return old.look.call(rig,look);}finally{if(!--nested)refresh();}};
 rig.refreshAccessories=(...args)=>old.refresh?.apply(rig,args);
 // The old crown is retained only for its owner's cleanup; the source hair is
 // the sole visible hair and receives all style changes.
 rig.updateHairMass=(...args)=>{old.update?.apply(rig,args);};
 rig.dispose=(...args)=>{if(dead)return;dead=true;fittedHelmet.dispose();hair.dispose();fit.dispose();for(const m of imported)m.removeFromParent();privateGeometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());return old.dispose.apply(rig,args);};
 rig.setLook(look);
 installRainAccessories109(T,rig,{head:parts.get('head'),eyes:[parts.get('eyes')],top:parts.get('top')});
 state.inspect=()=>({source:state.source,sourceOutfit:state.sourceOutfit,sourceMeshCount:imported.length,hair:hair.evidence(),garmentFit:fit.evidence(),sleeveMask:state.sleeveMask.evidence(),skinCoverage:state.skinCoverage,neckMask:{center:[state.neckFit.centerX,state.neckFit.centerZ],radii:[state.neckFit.radiusX,state.neckFit.radiusZ],minY:state.neckFit.minY,sharedRingVertices:state.neckFit.sharedRingVertices,bandSamples:state.neckFit.bandSamples},sourceSoleSamples:Object.fromEntries(Object.entries(sourceSoles).map(([s,c])=>[s,c.samples])),acceptedFace:'Rain108',canonicalDriverVisible:rig.body.visible});
 return lifecycle?.trackRig?lifecycle.trackRig(rig):rig;
}

export function withRainCharacter(options,legacy,lifecycle){
 const T=options.THREE,female=createWardrobe({...options,riderMaterialLifecycle:{...lifecycle,trackRig:rig=>rig}}),loader=new options.GLTFLoader(),ready=new Map();
 let pending,modelPromise;const surface=rainSurfaceLoader(import.meta.url);const model=()=>modelPromise||(modelPromise=loader.loadAsync(new URL('./models/rider/rain-f.glb?v=rain-character110-20261023',import.meta.url).href));
 const kit=body=>body==='m'?legacy.kit(body):pending||(pending=Promise.all([female.kit('f'),model(),surface()]).then(([k,g,light])=>{k.rain109=g;k.rainSurface112=attachRainSurface(T,g.scene,light);prepareRainPosture111(T,k);k.characterSource='Blender Studio Rain';ready.set('f',k);return k;}));
 return {...legacy,materialLifecycle:lifecycle,hairStyles:[...RAIN_HAIR_STYLES.map(h=>({...h,body:legacy.hairStyles.some(x=>x.id===h.id&&x.body.includes('m'))?['f','m']:['f']})),...legacy.hairStyles.filter(h=>h.body.includes('m')&&!RAIN_HAIR_STYLES.some(x=>x.id===h.id)).map(h=>({...h,body:['m']}))],hairId:(id,body)=>body==='m'?legacy.hairId(id,body):rainHairId(id),kit,ready:body=>body==='m'?legacy.ready(body):ready.get('f')||null,
  outfitFor:(k,id)=>k.body==='m'?legacy.outfitFor(k,id):female.outfitFor(k,id),
  build(k,look={}){if(k.body==='m')return legacy.build(k,look);const rig=female.build(k,{...look,neckwear:'none'});rig.rainEyeColors109=legacy.eyes;return installRain109(T,rig,look,lifecycle);},
  adoptRider(R,rig,opt){if(rig.kit.body==='m')return legacy.adoptRider(R,rig,opt);const result=female.adoptRider(R,rig,opt);rig.rain109.adoptedR=R;rig.rain109.updateSoleContacts();return result;}
 };
}
