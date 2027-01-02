/* The people of the Basin: photographed faces and clothes on motion-captured bodies.
   Meshes, textures and motion come from the Microsoft Rocketbox Avatar Library (MIT); see
   models/residents/ATTRIBUTION.md. One person is one draw call and one texture pair. Four detail
   levels live in a single index buffer, so walking away from somebody only moves a draw range. */
import {beforeDrawn,pictureFromFile} from './pictures-ahead.mjs?v=mill-run-1';
import {RESIDENT_CAST,castFor} from './resident-cast.js?v=fair-1';
import {createResidentProps} from './resident-props.js?v=race-riders-1';
import {enableOpaqueFoliageCoverage,patchFoliageCoverage} from './tree-impostors.js?v=canopy-lighting-1';
const DETAIL=[9,30,55];                                    // metres at which levels 1, 2 and 3 take over
const SMILE=[['MouthCorner',.0042,-.0012,.0028],['Cheek',.0016,.0006,.0004],['EyeBlinkBottom',.0006,0,0],['InnerEyebrow',.0014,0,.0004]];   // bone, up, forward, outward in metres
export const residentDetail=(distance,scale=1)=>{let i=0;while(i<DETAIL.length&&distance*scale>DETAIL[i])i++;return i;};

/* Motion file: 'RMOT', header length, JSON header, then uint16 frame numbers and int16 values.
   'q' is a bone's own rotation, 'd' a rotation from the face's resting angle, 'p' an offset in 1/1000 cm. */
export function readMotion(buffer){
 const view=new DataView(buffer);if(view.getUint32(0)!==0x524D4F54)throw Error('Not a resident motion file');
 const size=view.getUint32(4,true),header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,size))),base=8+size;
 return {header,times:(o,n)=>new Uint16Array(buffer,base+o,n),values:(o,n)=>new Int16Array(buffer,base+o,n)};
}
export function bindMotion(THREE,motion,rest,ratio){
 const {header}=motion,clips={},q=new THREE.Quaternion();
 for(const [name,clip] of Object.entries(header.clips)){
  const tracks=[];
  for(const [bone,kind,count,at,vt] of clip.tracks){
   const home=rest.get(bone);if(!home)continue;
   const times=Float32Array.from(motion.times(at,count),f=>f/header.fps),n=kind==='p'?3:4,raw=motion.values(vt,count*n),values=new Float32Array(count*n);
   if(kind==='p')for(let i=0;i<count;i++)for(let c=0;c<3;c++)values[i*3+c]=home.position[c]+raw[i*3+c]*1e-5*ratio;
   else for(let i=0;i<count;i++){q.set(raw[i*4]/32767,raw[i*4+1]/32767,raw[i*4+2]/32767,raw[i*4+3]/32767).normalize();if(kind==='d')q.premultiply(home.quaternion);q.toArray(values,i*4);}
   tracks.push(kind==='p'?new THREE.VectorKeyframeTrack(bone+'.position',times,values):new THREE.QuaternionKeyframeTrack(bone+'.quaternion',times,values));
  }
  clips[name]=new THREE.AnimationClip(name,(clip.frames-1)/header.fps,tracks);
 }
 return clips;
}

export function createResidentLibrary({THREE,GLTFLoader,clone,textureScale=()=>1,base=new URL('./models/residents/',import.meta.url),stamp='residents-4'}){
 const avatars=new Map(),motions=new Map(),textures=new Map(),wrappers=new Map(),props=createResidentProps(THREE);
 const MENDED=/^(?:rr_maren|rr_noor|rr_isla|fr_tilda)\.webp$/;   // painted anew on 1 January 2027
 const url=file=>new URL(file+'?v='+stamp+(MENDED.test(file)?'-eyes':''),base).href,loader=new GLTFLoader(),images=new THREE.TextureLoader();
 const once=(map,key,make)=>{let p=map.get(key);if(!p){p=make();map.set(key,p);p.catch(()=>map.delete(key));}return p;};
 const motion=body=>once(motions,body,async()=>{const r=await fetch(url('motion-'+body+'.bin'));if(!r.ok)throw Error('Resident motion '+r.status);return readMotion(await r.arrayBuffer());});
 // Where memory is small a picture stays a file until it is wanted; pictures-ahead.mjs unpacks it then, also away from the main thread.
 const late=()=>!!THREE.ImageBitmapLoader?.late;
 /* Decode and shrink away from the main thread; smaller devices keep the same faces in less memory. */
 async function picture(file,scale){
  if(typeof createImageBitmap!=='function')return images.loadAsync(url(file));
  const response=await fetch(url(file));if(!response.ok)throw Error('Resident texture '+file+' '+response.status);
  const plain={premultiplyAlpha:'none',colorSpaceConversion:'none'};let image;
  try{
   const file=await response.blob();if(late()&&scale>=1)return new THREE.Texture(await pictureFromFile(file));image=await createImageBitmap(file,plain);
   if(scale<1){const full=image;image=await createImageBitmap(full,{...plain,resizeWidth:Math.round(full.width*scale),resizeHeight:Math.round(full.height*scale),resizeQuality:'high'});full.close();}
   image.file=file;                                      // the unpacked pixels need not stay (picture-press.mjs)
  }catch{return images.loadAsync(url(file));}             // older Safari lacks these options
  const texture=new THREE.Texture(image);texture.addEventListener('dispose',()=>image.close());return texture;
 }
 /* Texture pairs are shared while anybody wears them and leave the GPU with the last wearer. */
 function borrow(file,colour){
  let item=textures.get(file);
  if(!item){item={users:0,texture:null};item.ready=picture(file,textureScale()).then(t=>{t.flipY=false;t.colorSpace=colour?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=colour?4:2;t.needsUpdate=true;return beforeDrawn(t);}).then(t=>{item.texture=t;if(!item.users){t.dispose();textures.delete(file);}return t;});item.ready.catch(()=>textures.delete(file));textures.set(file,item);}
  item.users++;return {ready:item.ready,release(){if(--item.users===0&&item.texture){item.texture.dispose();textures.delete(file);}}};
 }
 const avatar=(slug,body)=>once(avatars,slug,async()=>{
  const [gltf,moves]=await Promise.all([loader.loadAsync(url(slug+'.glb')),motion(body)]);
  let mesh;gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
  /* The library's resting faces are stern. Lift the mouth corners and cheeks a few millimetres so
     everyone looks pleased to see you; blinks, glances and speech all play on top of this pose. */
  for(const [name,up,forward,out] of SMILE)for(const side of ['L','R']){const b=mesh.skeleton.bones.find(b=>b.name===side+name);if(b){b.position.x+=up;b.position.y+=forward;b.position.z+=side==='L'?out:-out;}}
  gltf.scene.updateMatrixWorld(true);
  const rest=new Map(),world=new Map();for(const b of mesh.skeleton.bones){rest.set(b.name,{position:b.position.toArray(),quaternion:b.quaternion.clone()});world.set(b.name,b.matrixWorld.clone());}
  const ratio=(Math.hypot(...rest.get('L_Calf').position)+Math.hypot(...rest.get('L_Foot').position))/moves.header.leg;
  const extras=gltf.parser.json.extras,pos=mesh.geometry.attributes.position,si=mesh.geometry.attributes.skinIndex,names=mesh.skeleton.bones.map(b=>b.name),sole=[];let floor=Infinity;
  for(let i=0;i<pos.count;i++)floor=Math.min(floor,pos.getY(i));
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<floor+.028&&/Foot|Toe|Calf/.test(names[si.getX(i)]))sole.push(i);
  while(sole.length%3)sole.push(sole[0]);
  return {gltf,mesh,rest,world,ratio,lods:extras.lods,hat:extras.hat,sole,clips:bindMotion(THREE,moves,rest,ratio),walkSpeed:Math.max(.4,moves.header.clips.walk.speed*ratio)};
 });
 /* Residents who share a body share its vertex buffers; each keeps a private draw range. */
 function wrapper(id,source){
  let g=wrappers.get(id);if(!g){g=new THREE.BufferGeometry();g.setIndex(source.mesh.geometry.index);for(const [k,a] of Object.entries(source.mesh.geometry.attributes))g.setAttribute(k,a);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.92,0),1.25);wrappers.set(id,g);}
  return g;
 }
 const soleMaterial=new THREE.MeshBasicMaterial({visible:false}),bounds=new THREE.Sphere(new THREE.Vector3(0,.92,0),1.25);
 function skin(map,nr,id){
  const m=new THREE.MeshStandardMaterial({name:'Resident | '+id,map,normalMap:nr,roughness:1,metalness:0,alphaTest:.45,side:THREE.DoubleSide,envMapIntensity:.85});
  m.normalScale.set(.9,.9);enableOpaqueFoliageCoverage(THREE,m);
  const talk=m.userData.talkLight={value:0};
  m.onBeforeCompile=(sh,renderer)=>{
   sh.uniforms.residentTalk=talk;
   /* Red and green carry the surface normal, blue the roughness measured from the photographed gloss. */
   sh.fragmentShader=('uniform float residentTalk;\n'+sh.fragmentShader).replace('#include <roughnessmap_fragment>',`vec3 residentSurface=texture2D(normalMap,vNormalMapUv).xyz;
    float roughnessFactor=roughness*residentSurface.z;`)
    .replace('#include <normal_fragment_maps>',`vec2 residentXY=(residentSurface.xy*2.0-1.0)*normalScale;
    normal=normalize(tbn*vec3(residentXY,sqrt(max(.05,1.0-dot(residentXY,residentXY)))));`)
    /* A blue of almost 1 marks hair: strands trap the sky's glare that would turn black hair grey. */
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    float residentHair=smoothstep(.95,.98,residentSurface.z);material.specularColor*=1.0-.75*residentHair;material.specularF90*=1.0-.6*residentHair;`)
    /* Light bleeds a little way through skin: lift the shaded edge toward warm red, only on skin tones. */
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS>0
     vec3 tone=diffuseColor.rgb;float warmth=smoothstep(.02,.16,tone.r-tone.b)*smoothstep(1.02,1.25,tone.r/max(tone.g,.001))*smoothstep(.0,.05,tone.g-tone.b);
     float facing=dot(geometryNormal,directionalLights[0].direction),soft=smoothstep(-.42,.16,facing)*(1.0-smoothstep(.06,.62,facing));
     reflectedLight.directDiffuse+=warmth*soft*directionalLights[0].color*tone*vec3(.085,.028,.016);
    #endif
    /* The light of a talk: from beside the viewer, round the cheek, never flat. */
    if(residentTalk>.001){float key=dot(geometryNormal,normalize(vec3(-.55,.42,.72)));reflectedLight.directDiffuse+=residentTalk*diffuseColor.rgb*vec3(1.,.94,.86)*(.14+.56*smoothstep(-.25,1.,key));}`);
   patchFoliageCoverage(sh,renderer);
  };
  m.customProgramCacheKey=()=>'resident-skin-3';return m;
 }
 async function build(def){
  const cast=castFor(def),slug=cast.avatar,colour=borrow(cast.look+'.webp',true),surface=borrow(slug+'-nr.webp',false);
  try{
   const [source,map,nr]=await Promise.all([avatar(slug,cast.body),colour.ready,surface.ready]);
   const root=clone(source.gltf.scene),bones={};let mesh;root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh)mesh=o;});
   const id=def.id+'|'+slug,geometry=wrapper(id,source),material=skin(map,nr,def.id);
   mesh.geometry=geometry;mesh.material=material;mesh.name='Resident_Body';mesh.castShadow=true;mesh.receiveShadow=true;mesh.boundingSphere=bounds.clone();
   /* An undrawn copy of the shoe soles lets the ground solver stay exact and cheap. */
   const soleGeometry=wrapper(slug+'|sole',source);if(!soleGeometry.userData.sole){soleGeometry.setIndex(source.sole);soleGeometry.userData.sole=true;}
   const sole=new THREE.SkinnedMesh(soleGeometry,soleMaterial);sole.name='Resident_Sole_Support';sole.userData.riderSurfaceRole='footwear';sole.boundingSphere=bounds.clone();sole.castShadow=false;
   mesh.parent.add(sole);sole.position.copy(mesh.position);sole.quaternion.copy(mesh.quaternion);sole.scale.copy(mesh.scale);sole.bind(mesh.skeleton,mesh.bindMatrix);
   const worn=props.dress(cast,source,bones),mixer=new THREE.AnimationMixer(root),actions={};
   bones.neck_01=bones.Neck;
   /* The world turns head and neck toward the rider after each step. Give the mixer its own pose back
      first, or a held key would let those turns add up. */
   const steered=[bones.Neck,bones.Head].map(b=>[b,b.quaternion.clone()]);
   const rig={root,bones,kit:{body:cast.body},resident:cast,scale:cast.scale||1,walkSpeed:source.walkSpeed,level:0,
    action(name){if(!actions[name]){const a=mixer.clipAction(source.clips[name]);a.play();a.setEffectiveWeight(0);actions[name]=a;}return actions[name];},
    mixer:{update(dt){for(const [b,q] of steered)b.quaternion.copy(q);mixer.update(dt);for(const [b,q] of steered)q.copy(b.quaternion);}},
    setTalkLight(v){material.userData.talkLight.value=v;},
    setDetail(distance){const i=residentDetail(distance,1/Math.max(.35,textureScale())**.5);rig.level=i;geometry.setDrawRange(...source.lods[i]);worn.setDetail(i);},
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(root);material.dispose();worn.dispose();colour.release();surface.release();}};
   rig.setDetail(0);return rig;
  }catch(error){colour.release();surface.release();throw error;}
 }
 return {build,cast:RESIDENT_CAST,stats:()=>({avatars:avatars.size,textures:textures.size})};
}
