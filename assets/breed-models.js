/* Realistic breed variants share the approved native source and movement.
 * Prepared geometry/textures are cached; each actor owns its skeleton and
 * materials. Actor axes: +Z forward, +Y up. */
import {AKHAL_BODY_ON} from './akhal-switch.js?v=breeds-20261224';
import {fillOutTail,fillOutMane} from './horse-hair-volume.js';
import {applyNativeHorseMaterials,finishNativeHorseSurfaces} from './native-horse-materials.js?v=horse-surface-1';
import {prepareNativeHorseActionClips} from './native-horse-actions.mjs?v=gestures-ahead-1';
import {applyNativeFjordGroom,prepareNativeFjordCrest} from './native-fjord-groom.js?v=fjord-brushed-crest-5';
import {applyNativeEquestrianGroom,prepareNativeEquestrianGroom} from './native-equestrian-groom.js?v=horse-realism-20261020a';
import {NATIVE_BREED_PROFILES,nativeBreedProfile} from './native-breed-profiles.js?v=dragon-acting-1';
import {nativeRosterProfiles,applyNativeRosterShape} from './native-roster.js?v=draft-collar-1';
import {nativeLookCatalog,nativeLookProfiles,nativeLookProfile,loadNativeLookPictures,applyNativeHorseLook,applyNativeHorseFrame} from './native-horse-look.mjs?v=pegasus-6';
import {easeNativeNeck} from './native-neck-topline.mjs?v=neck-topline-3';
import {createNativeHorseFantasy} from './native-horse-fantasy.js?v=equestrian-style-20261012';
import {dragonProfiles,dragonProfile,configureDragonAppearance,attachDragonBreath} from './dragon-roster.js?v=dragon-roster-1';
import {loadElderShape,applyElderShape} from './elder-dragon.js?v=creatures-1';
import {dragonHorseCatalog,useDragonHorses,loadDragonHorseFiles,applyDragonHorseLook} from './dragon-horse.js?v=dragon-horse-9b';
export function createBreedLibrary({THREE, GLTFLoader, clone}) {
  const base=new URL('./models/artist-breeds/',import.meta.url),pending=new Map(),ready=new Map(),files=new Map();
  let manifest=null,revision='';
  const variantFiles=new Map(),coatFiles=new Map(),lookFiles=new Map(),extraRows=new Map(),lookCatalog=nativeLookCatalog(),dragonCatalog=dragonHorseCatalog();let plainBodies=new Map(),looks=null;
  // The Friesians and the winged horses have a body of their own (akhal-switch.js).
  let akhal=null;const akhalBody=AKHAL_BODY_ON?import('./akhal-proud.js?v=breeds-20261225b').then(m=>akhal=m,e=>console.warn('The new horse body did not come; the old one stays.',e)):null;
  // The two catalogues are read once for the whole visit, so a lost request is repeated here.
  const patientFetch=async(url,options)=>{for(let attempt=1;;attempt++){try{const r=await fetch(url,options);if(r.ok||r.status<500||attempt>=4)return r;}catch(error){if(attempt>=4)throw error;}await new Promise(r=>setTimeout(r,attempt*700));}};
  const rosterCatalog=patientFetch(new URL('./models/native-roster/manifest.json',import.meta.url),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Realistic horse catalog HTTP '+r.status);return r.json();});
  const manager=new THREE.LoadingManager();
  manager.setURLModifier(url=>{if(!revision||!url.startsWith(base.href))return url;const u=new URL(url);u.searchParams.set('build',revision);return u.href;});
  const loader=new GLTFLoader(manager);
  const manifestReady=patientFetch(new URL('manifest.json',base),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(`Artist breed catalog HTTP ${r.status}`);return r.json();}).then(async m=>{const variants=await rosterCatalog;const breeds=nativeRosterProfiles(m,variants,NATIVE_BREED_PROFILES['white-western']);looks=await lookCatalog;plainBodies=nativeLookProfiles(breeds,looks);useDragonHorses(plainBodies.get('black')||breeds.black,await dragonCatalog);m={...m,breeds:{...breeds,...NATIVE_BREED_PROFILES,...dragonProfiles(NATIVE_BREED_PROFILES)}};if(akhalBody){await akhalBody;if(akhal)for(const key of Object.keys(m.breeds))if(akhal.wearsAkhal(key,m.breeds[key]))m.breeds[key]=akhal.akhalProfile(key,m.breeds[key]);akhal?.freeHorses(m.breeds);}let hash=2166136261;for(const c of JSON.stringify(m))hash=Math.imul(hash^c.charCodeAt(0),16777619);revision=(hash>>>0).toString(16);manifest=m;for(const key of extraRows.keys())registerProfile(key);return m;});
  manifestReady.catch(()=>{});
  /* Feature aliases borrow a body shape while retaining their own ID, coat,
   * fantasy traits and source attribution. */
  const extraAliases={};
  function registerProfile(key){
    registerRow(key);const own=manifest?.breeds[key];if(own&&!own.akhalBody&&akhal?.wearsAkhal(key,own))manifest.breeds[key]=akhal.akhalProfile(key,own);
  }
  function registerRow(key){
    if(!manifest)return;const row=extraRows.get(key),to=extraAliases[key]||row?.[7]?.body;
    const dragon=dragonProfile(NATIVE_BREED_PROFILES,key,row);if(dragon){manifest.breeds[key]=dragon;return;}
    const existed=!!manifest.breeds[key];let original=manifest.breeds[key]||manifest.breeds[to];if(original?.insteadOf&&(!existed||row&&!ready.has(key)&&!pending.has(key)))original=original.insteadOf;if(!original?.nativeRoster)return;
    // A borrowed body stays the plain one: a hand-shaped look belongs to its own breed.
    if(!existed&&original.nativeLook)original=plainBodies.get(original.id);
    const flags=row?.[7]||{};manifest.breeds[key]={...original,id:key,name:row?.[1]||original.name,label:row?.[1]||original.label,
      family:flags.family||original.family,coat:flags.coatLabel||original.coat,description:flags.description||original.description,
      nativeRosterAlias:original.nativeRosterAlias||!existed,nativeRosterAppearance:{...original.nativeRosterAppearance,...flags,body:row?.[5],mane:row?.[6]},
      nativeRosterColors:row?{body:row[5],mane:row[6]}:original.nativeRosterColors};
    // A natural breed that has its own look wears its own coat, not a dyed grey one.
    const own=existed?null:nativeLookProfile(manifest.breeds[key],looks,key);if(own)manifest.breeds[key]={...own,nativeRosterAlias:false};
  }
  function register(row){if(Array.isArray(row)){extraRows.set(row[0],row);registerProfile(row[0]);}}
  function alias(key,to,row){if(row)extraRows.set(key,row);if(key&&to){extraAliases[key]=to;registerProfile(key);}return extraAliases;}
  function resolve(key='bay') {if(nativeBreedProfile(key)||manifest?.breeds?.[key])return key;const seen=new Set();while((manifest?.aliases?.[key]||extraAliases[key])&&!seen.has(key)){seen.add(key);key=manifest?.aliases?.[key]||extraAliases[key];}return manifest?.breeds?.[key]?key:'bay';}
  function profile(key){const own=manifest?.breeds?.[key];return own?.akhalBody?own:nativeBreedProfile(key)||manifest?.breeds?.[resolve(key)]||null;}
  /** The foal of a breed: the name of his own body in this library, or the breed's own name where there is none. */
  const foals=new Map();
  function foal(key){const own=manifest?.breeds?.[key];if(!own?.akhalBody||own.foal||!akhal?.foalProfile)return key;const id='foal:'+key;if(foals.get(id)!==own&&!ready.has(id)&&!pending.has(id)){foals.set(id,own);manifest.breeds[id]=akhal.foalProfile(id,own);}return id;}
  function bodyIn(scene,spec){let body=null;scene.traverse(o=>{if(o.isSkinnedMesh&&(spec?.nativeBreed?o.geometry.attributes.position.count===spec.bodyVertexCount:o.name===spec?.bodyMesh||o.name==='HorseBody'||/^Artist_body/.test(o.name)))body=o;});return body;}
  function nativeBone(root,name){return root.getObjectByName(name)||root.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));}
  function prepareNative(gltf,key,spec){
    const nativeRoot=gltf.scene,skins=[];nativeRoot.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});
    if(!skins.length||skins.some(o=>o.skeleton.bones.length!==spec.jointCount))throw new Error(`Invalid native ${spec.jointCount}-joint rig: ${key}`);
    const skin=bodyIn(nativeRoot,spec);if(!skin)throw new Error(`Native body missing: ${key}`);
    const names=new Set((gltf.animations||[]).map(c=>c.name));for(const clip of [spec.nativeIdleClip,spec.nativeSitClip,...Object.values(spec.nativeGaits||{}).map(r=>r.clip)].filter(Boolean))if(!names.has(clip))throw new Error(`Native clip missing: ${clip}`);
    if(spec.nativeRemoveFloor){const floor=nativeRoot.getObjectByName(spec.nativeRemoveFloor);if(floor){if(floor.isSkinnedMesh)throw new Error('Native source floor unexpectedly skinned');floor.removeFromParent();}}
    if(spec.nativeDarkAppearance)for(const mesh of skins){const darken=m=>{if(!['Game_dragon','Game_dragon.001'].includes(m.name))return m;const tint=m.clone();tint.color.multiplyScalar(.16);tint.opacity=1;tint.transparent=false;tint.depthWrite=true;tint.metalness=Math.min(tint.metalness,.12);tint.roughness=Math.max(tint.roughness,.62);if('transmission'in tint)tint.transmission=0;if('clearcoat'in tint)tint.clearcoat=Math.min(tint.clearcoat,.15);if('specularIntensity'in tint)tint.specularIntensity=Math.min(tint.specularIntensity,.35);return tint;};mesh.material=Array.isArray(mesh.material)?mesh.material.map(darken):darken(mesh.material);}
    nativeRoot.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
    const scene=new THREE.Group(),normalization=new THREE.Group();scene.name='Native actor '+key;scene.userData.nativeBreed=true;normalization.name='Native normalization';normalization.position.fromArray(spec.nativeTranslation);normalization.scale.setScalar(spec.nativeScale);normalization.add(nativeRoot);scene.add(normalization);scene.updateMatrixWorld(true);
    const authored={...JSON.parse(JSON.stringify(spec)),heightM:0,anchors:{}};const bbox=new THREE.Box3().setFromObject(scene);authored.heightM=bbox.max.y-bbox.min.y;
    const seat=new THREE.Vector3().fromArray(spec.nativeSourceSeat);nativeRoot.localToWorld(seat);authored.anchors.saddle=[seat.toArray()];const head=nativeBone(nativeRoot,spec.nativeHeadBone);if(head)authored.anchors.head=[head.getWorldPosition(new THREE.Vector3()).toArray()];
    const asset={key,scene,nativeRoot,skin,profile:authored,fitScale:spec.fitScale||1,fitY:0,baseMat:skin.material,nativeNeutralCoat:gltf.nativeNeutralCoat,dragonParts:gltf.dragonParts,animations:gltf.animations||[]};ready.set(key,asset);return asset;
  }
  function prepare(gltf,key,spec){
    const scene=gltf.scene,skin=bodyIn(scene,spec);
    if(!skin||!skin.skeleton.bones.some(b=>b.name==='head')||!skin.skeleton.bones.some(b=>b.name.replace('.','')==='FLhoof'))throw new Error(`Invalid authored breed rig: ${key}`);
    scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
    scene.updateMatrixWorld(true);skin.geometry.computeBoundingBox();
    const bbox=new THREE.Box3().setFromObject(scene),withersM=Number(spec.withersM)||1.55;
    const fitScale=Number.isFinite(spec.fitScale)?spec.fitScale:1.45/withersM,fitY=Number.isFinite(spec.fitY)?spec.fitY:-bbox.min.y*fitScale;
    const authored={...spec,id:key,artistBreed:true,hero:false,withersM,heightM:spec.heightM||bbox.max.y-bbox.min.y,anchors:JSON.parse(JSON.stringify(spec.anchors||{}))};
    const saddle=authored.anchors.saddle?.[0];
    if(saddle){let surface=-Infinity;const p=skin.geometry.attributes.position;for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-saddle[0])<.055&&Math.abs(p.getZ(i)-saddle[2])<.075)surface=Math.max(surface,p.getY(i));if(Number.isFinite(surface))authored.anchors.saddle=[[saddle[0],surface+.008,saddle[2]]];}
    /* Fuller tails and manes (horse-hair-volume.js): the authored strands reshaped. Here,
     * after the fit has been measured and once per file, so every horse cloned from this model
     * shares the one spread geometry and the fit is exactly what it was. */
    scene.traverse(o=>{if(o.isSkinnedMesh&&o!==skin&&(o.name===spec.hairMesh||o.parent?.name===spec.hairMesh||/strand|groom/i.test(o.name))){fillOutTail(THREE,o);fillOutMane(THREE,o,skin);}});
    const asset={key,scene,skin,profile:authored,fitScale,fitY,baseMat:skin.material,animations:gltf.animations||[]};ready.set(key,asset);return asset;
  }
  // The gestures of a new horse are fitted here, a little per frame, so that it does
  // not hold the game up when it is first dressed. Behind the loading picture it may take longer steps.
  async function fitGestures(asset){
    if(asset.profile.nativeKind==='horse'){
      const root=asset.scene.children[0]?.children[0],covered=()=>typeof document!=='undefined'&&!!document.getElementById('load');
      try{const step=prepareNativeHorseActionClips({THREE,root,profile:asset.profile});while(!step(covered()?120:4))await new Promise(r=>setTimeout(r,covered()?0:16));}
      catch(error){console.warn('Horse gestures were not prepared ahead',asset.key,error);}
    }
    return asset;
  }
  function gltfFile(url){
    if(!files.has(url.href))files.set(url.href,loader.loadAsync(url.href).catch(e=>{files.delete(url.href);throw e;}));
    return files.get(url.href);
  }
  function rosterFiles(spec){
    if(!spec.nativeRoster)return Promise.resolve(null);
    if(spec.dragonLook)return loadDragonHorseFiles({THREE,spec,manager,binaries:variantFiles,pictures:lookFiles});
    const v=spec.nativeVariant,vu=new URL(v.file,import.meta.url);vu.searchParams.set('build',v.sha256);
    if(!variantFiles.has(vu.href))variantFiles.set(vu.href,fetch(vu).then(r=>{if(!r.ok)throw Error('Horse shape HTTP '+r.status);return r.arrayBuffer();}).catch(e=>{variantFiles.delete(vu.href);throw e;}));
    const cu=new URL(v.coat.file,import.meta.url);cu.searchParams.set('build',v.coat.sha256||v.sha256);
    if(!coatFiles.has(cu.href))coatFiles.set(cu.href,new THREE.TextureLoader(manager).loadAsync(cu.href).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;return t;}).catch(e=>{coatFiles.delete(cu.href);throw e;}));
    return Promise.all([variantFiles.get(vu.href),coatFiles.get(cu.href),spec.nativeLook?loadNativeLookPictures({THREE,look:spec.nativeLook,manager,cache:lookFiles}):null]);
  }
  async function load(requested='bay',construct=fn=>fn(),residentOnly=false){
    await manifestReady;const key=resolve(requested);if(ready.has(key))return ready.get(key);
    if(!pending.has(key)){
      const spec=manifest.breeds[key];if(!spec)throw new Error(`Missing authored breed: ${requested}`);
      if(spec.akhalBody){if(residentOnly)return null;pending.set(key,akhal.loadAkhalBody({THREE,loader,spec,clone,construct}).then(g=>construct(()=>prepareNative(g,key,spec))).then(asset=>fitGestures(asset)).catch(e=>{pending.delete(key);throw e;}));return pending.get(key);}
      const url=new URL(spec.file,spec.nativeBreed?import.meta.url:base);url.searchParams.set('build',spec.sha256||revision);
      if(residentOnly&&!files.has(url.href))return null;
      if(residentOnly&&spec.motionFile){const mu=new URL(spec.motionFile,import.meta.url);mu.searchParams.set('build',spec.motionSha256);if(!files.has(mu.href))return null;}
      const source=gltfFile(url),roster=construct(()=>rosterFiles(spec));
      let motion=Promise.resolve(null);
      if(spec.motionFile){const mu=new URL(spec.motionFile,import.meta.url);mu.searchParams.set('build',spec.motionSha256);if(residentOnly&&!files.has(mu.href))return null;motion=gltfFile(mu);}
      // Independent files start together. Preparation still uses a private clone
      // and the same shape, coat, then motion ordering as every approved breed.
      const shape=spec.dragonShapeFile?loadElderShape(new URL(spec.dragonShapeFile,import.meta.url)):null;
      pending.set(key,Promise.all([source,roster,motion,shape]).then(([source,roster,extra,elder])=>construct(()=>{
        let g={...source,scene:spec.nativeKind==='horse'?cloneSharedNativeHorse(source.scene):clone(source.scene)};
        if(roster){g.nativeNeutralCoat=spec.nativeLook?null:bodyIn(g.scene,spec)?.material.map;const [binary,coat,pictures]=roster;applyNativeRosterShape({THREE,gltf:g,spec,binary,coat});if(spec.dragonLook)applyDragonHorseLook({THREE,gltf:g,spec,binary,pictures});else applyNativeHorseLook({THREE,gltf:g,spec,binary,pictures});prepareNativeFjordCrest({THREE,gltf:g,spec,binary});prepareNativeEquestrianGroom({THREE,gltf:g,spec,binary});}
        if(elder)applyElderShape(THREE,bodyIn(g.scene,spec),elder);
        if(!spec.nativeLook)easeNativeNeck({THREE,gltf:g,spec});
        if(extra){const replaced=new Set(extra.animations.map(c=>c.name));g={...g,animations:[...g.animations.filter(c=>!replaced.has(c.name)),...extra.animations]};}
        g=applyNativeHorseFrame({THREE,gltf:g,spec});
        return spec.nativeBreed?prepareNative(g,key,spec):prepare(g,key,spec);
      })).then(asset=>fitGestures(asset)).catch(e=>{pending.delete(key);throw e;}));
    }
    return pending.get(key);
  }
  // SkeletonUtils clones each mesh palette separately. Keep proven native horse
  // source sharing within this clone; every mesh retains its own bind matrices.
  function cloneSharedNativeHorse(source){
    const scene=clone(source),sources=[],copies=[],shared=new Map();
    source.traverse(o=>{if(o.isSkinnedMesh)sources.push(o);});
    scene.traverse(o=>{if(o.isSkinnedMesh)copies.push(o);});
    if(sources.length!==copies.length||sources.some((o,i)=>o.geometry!==copies[i].geometry||o.name!==copies[i].name))return scene;
    for(let i=0;i<copies.length;i++){
      const original=sources[i].skeleton,next=copies[i].skeleton,prior=shared.get(original);
      if(!prior){shared.set(original,next);continue;}
      if(next.boneTexture===null&&next.boneInverses===prior.boneInverses&&next.bones.length===prior.bones.length&&next.bones.every((b,j)=>b===prior.bones[j]))copies[i].skeleton=prior;
    }
    return scene;
  }
  function instantiate(asset,{materialPolish=true}={}){
    const scene=asset.profile.nativeKind==='horse'?cloneSharedNativeHorse(asset.scene):clone(asset.scene),materials=[],copies=new Map();
    const copy=m=>{if(!copies.has(m)){const next=m.clone();copies.set(m,next);materials.push(next);}return copies.get(m);};
    scene.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);});
    const skin=bodyIn(scene,asset.profile);scene.scale.setScalar(asset.fitScale);scene.position.set(0,asset.fitY,0);scene.rotation.set(0,0,0);
    const boneMap=Object.fromEntries(skin.skeleton.bones.map(b=>[b.name.replace(/[.\s]/g,''),b]));
    const inst={...asset,scene,skin,bones:skin.skeleton.bones,boneMap,materials,baseMat:skin.material};
    applyNativeHorseMaterials({THREE,rig:inst,enabled:materialPolish});
    if(asset.profile.nativeBreed){
      inst.nativeRoot=scene.children[0].children[0];scene.updateMatrixWorld(true);
      const seatBone=nativeBone(inst.nativeRoot,asset.profile.nativeSeatBone);if(!seatBone)throw new Error('Native seat bone missing: '+asset.key);
      const seat=new THREE.Vector3().fromArray(asset.profile.nativeSourceSeat);inst.nativeRoot.localToWorld(seat);inst.nativeSeatFollower=new THREE.Object3D();inst.nativeSeatFollower.name='Native seat contact';inst.nativeSeatFollower.position.copy(seatBone.worldToLocal(seat));seatBone.add(inst.nativeSeatFollower);
      let tack=null;scene.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position.count===asset.profile.tackVertexCount)tack=o;});
      inst.nativeContacts={tack,seatFollower:inst.nativeSeatFollower,sourceSeat:[...asset.profile.nativeSourceSeat],sourceToGameTranslation:[...asset.profile.nativeTranslation],nativeScale:asset.profile.nativeScale,tackVertexCount:asset.profile.tackVertexCount||0,treadRanges:{left:[2792,2845],right:[2716,2769]},bitRanges:{left:[7894,8124],right:[6954,7184]}};
      if(asset.profile.akhalBody)akhal.dressAkhalBody({THREE,inst});
    }
    inst.nativeBreath=attachDragonBreath(THREE,inst);
    configureDragonAppearance(THREE,inst);
    if(asset.profile.nativeRoster){inst.nativeFantasy=createNativeHorseFantasy({THREE,inst,key:inst.key});inst.fantasyAppearance=inst.nativeFantasy?.appearance;}
    inst.nativeFjordGroom=applyNativeFjordGroom({THREE,rig:inst});
    inst.nativeEquestrianGroom=applyNativeEquestrianGroom({THREE,rig:inst});
    finishNativeHorseSurfaces({THREE,rig:inst,enabled:materialPolish});
    return inst;
  }
  function mountPoint(asset,point){if(!Array.isArray(point))return null;if(Array.isArray(point[0]))point=point[0];if(point.length!==3||!point.every(Number.isFinite))return null;return new THREE.Vector3(point[0]*asset.fitScale,point[1]*asset.fitScale+asset.fitY,point[2]*asset.fitScale);}
  return {foal,load,loadVisual:(key,construct)=>load(key,construct,true),resolve,profile,instantiate,mountPoint,alias,register,nativeProfiles:NATIVE_BREED_PROFILES,get:key=>ready.get(resolve(key)),get manifest(){return manifest;},manifestReady};
}
