import {createEquineFantasyCoat,createEquineWingLibrary,EQUINE_FANTASY_APPEARANCE,fantasyThemes} from './equine-fantasy.js?v=artist-breeds-1';
import {createUnicornHorn} from './unicorn-horn.js?v=creatures-1';
import {CROWNS,createCrown} from './horse-crowns.js?v=1';
import {createEmberFriesian} from './ember-friesian.js?v=akhal-live-1';
import {paintFantasyCoat,dressFantasyHair,FANTASY_PAINT} from './fantasy-coat-paint.js?v=goldseam-1';
import {createDragonHorse} from './dragon-horse.js?v=quick-change-1';
import {createClubPrizeHorse,CLUB_PRIZE_APPEARANCES} from './club-prize-horses.js?v=own-names-1';
import {createWingMotion} from './wing-motion.mjs?v=air-tricks-2';
import {isFlutter} from './butterfly-wings.js?v=1';

// Fantasy adornments fit the cloned native horse, leaving its skin bindings,
// gait tracks, groom bones and Western tack intact. Creator dragons do not use
// this layer.
export const NATIVE_HORSE_FANTASY=EQUINE_FANTASY_APPEARANCE;
/** What a horse of this breed wears, with what his save says instead (`overrides`). */
export function equineAppearance(profile,key,overrides={}){
 const flags=profile.nativeRosterAppearance||{},registered=NATIVE_HORSE_FANTASY[key];
 const theme=flags.theme||(fantasyThemes().includes(flags.coat)||flags.coat==='pearl'?flags.coat:undefined);   // pearl is only a painting (own-magic-coats.js), it has no old theme of its own
 const config={...registered,...flags,...(theme?{theme}:{}),mane:flags.maneCol||flags.mane||registered?.mane,...overrides};
 // Existing club prizes were saved with coat:"fire". Their breed identity now
 // supplies the signature artwork; an explicitly selected different coat still
 // wins, as do the normal saved body/mane/tail dyes applied after this layer.
 config.ember=key==='emberfriesian'&&(config.theme==='fire'||(!Object.prototype.hasOwnProperty.call(overrides,'theme')&&!config.theme));
 // Each club champion has a unique theme token. Explicitly selecting another
 // coat (including a plain coat) disables its signature; saved dyes apply last.
 const clubPrize=CLUB_PRIZE_APPEARANCES[key];
 config.clubPrize=clubPrize&&(config.theme===key||(!Object.prototype.hasOwnProperty.call(overrides,'theme')&&!config.theme))?key:null;
 // A naturally marked horse that inherits wings keeps its authored coat.
 if(!registered&&!flags.horn&&!flags.wings&&!flags.dragon&&!theme){delete config.body;delete config.mane;}
 return config;
}
const appearanceSignature=(key,c)=>JSON.stringify([key,c.theme||null,!!c.horn,!!c.wings,!!c.dragon,c.body||null,c.mane||null,!!c.ember,c.clubPrize||null,...(c.bird?[c.bird]:[]),...(c.crown?[c.crown]:[])]);
const sharedWingLibraries=new WeakMap();
function defaultWings(THREE){
 let library=sharedWingLibraries.get(THREE);
 if(!library){
  // Without a camera/light context disable the optional feather transmission;
  // the feathers still receive the renderer's normal PBR lights and shadows.
  library=createEquineWingLibrary(THREE,{camera:{matrixWorldInverse:new THREE.Matrix4()},sun:{position:new THREE.Vector3(-3,7,5),intensity:.6}});
  sharedWingLibraries.set(THREE,library);
 }
 return library;
}

/* How far out the side of a horse is at the shoulder blade, where the wing leaves it. Every horse of a breed has the
   same shoulder, so it is measured once. */
const shoulders=new WeakMap();
function halfWidthAt(THREE,inst,origin,scale){
 const {skin,scene}=inst,positions=skin.geometry.attributes.position,known=shoulders.get(positions.array);
 if(known&&known.scale===scale)return known.half;
 const p=new THREE.Vector3(),into=scene.matrixWorld.clone().invert().multiply(skin.matrixWorld);let half=0;skin.skeleton.update();
 for(let i=0;i<positions.count;i++){skin.getVertexPosition(i,p).applyMatrix4(into);if(p.x>half&&Math.abs(p.y-origin.y)<.035*scale&&Math.abs(p.z-origin.z)<.055*scale)half=p.x;}
 shoulders.set(positions.array,{scale,half});return half;
}

export function createNativeHorseFantasy({THREE,inst,key=inst?.key,wingLibrary,appearanceOverride}={}){
 if(THREE&&inst?.profile?.dragonLook)return createDragonHorse({THREE,inst});   // scales, armour and wings of their own
 if(!THREE||!inst?.profile?.nativeRoster||inst.profile.nativeKind!=='horse')return null;
 const config=equineAppearance(inst.profile,key,appearanceOverride);
 if(!config.body&&!config.theme&&!config.horn&&!config.crown&&!config.wings&&!config.dragon&&!config.ember&&!config.clubPrize)return null;
 if(inst.nativeFantasy)return inst.nativeFantasy;
 const scene=inst.scene,skin=inst.skin,bones=inst.bones||skin.skeleton.bones;
 const bone=name=>bones.find(b=>b.name===name),head=bone(inst.profile.nativeHeadBone||'head_019');
 const spine=bone('wing_root')||bone('spine_04_012')||bone('spine_03_011');
 scene.updateWorldMatrix(true,true);
 const pointOf=b=>scene.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
 // Position attachments in the outer scene's local coordinates. This wrapper
 // later scales the entire native rig, including tack and these attachments.
 const withers=Math.max(.65,(Number(inst.profile.withersM)||1.65)/Math.abs(scene.scale.y||1));
 const original=skin.material,materials=[],geometry=[],extras=[];
 let material=original,ember=null,clubPrize=null;
 // A horse with a hand-shaped look of its own wears its own painted coat and hair, unless a magical coat was chosen.
 const ownCoat=!!inst.profile.nativeLook&&!config.theme;
 if(config.ember){
  ember=createEmberFriesian({THREE,inst});material=ember.material;
 }else if(config.clubPrize){
  clubPrize=createClubPrizeHorse({THREE,inst,id:config.clubPrize});material=clubPrize.material;
 }else if(config.theme){
  material=createEquineFantasyCoat(THREE,original,config.theme,!!config.dragon,{neutral:inst.nativeNeutralCoat,withers:Number(inst.profile.artWithersM||inst.profile.withersM)||1.6,own:key});
  if(config.dragon&&!material.userData.fantasyPaint){
   // This horse's UV islands cover less of the atlas than the older body did.
   // Keep the reused scale pattern fine enough to read as skin texture.
   const compile=material.onBeforeCompile,keyOf=material.customProgramCacheKey;
   material.onBeforeCompile=function(shader,renderer){compile.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('vec2(52.0,34.0)','vec2(156.0,102.0)');};
   material.customProgramCacheKey=()=>keyOf.call(material)+'_native_uv';
  }
  skin.material=material;inst.materials?.push(material);
 }else if(config.body&&!ownCoat){
  material=original.clone();material.name='NativeFantasyPearl_'+key;
  if(inst.nativeNeutralCoat)material.map=inst.nativeNeutralCoat;
  paintFantasyCoat(THREE,material,original,'pearl',{withers:Number(inst.profile.withersM)||1.6,tint:config.body});
  skin.material=material;inst.materials?.push(material);
 }
 const tintedHair=new Set(),hairRest=[],paintKey=material.userData.fantasyPaint||null;
 if(paintKey&&!skin.geometry.boundingBox)skin.geometry.computeBoundingBox();
 scene.traverse(mesh=>{
  if(ember||clubPrize)return;
  if(!mesh.isSkinnedMesh||mesh===skin||mesh.geometry.attributes.position.count!==inst.profile.hairVertexCount&&!mesh.userData.nativeEquestrianGroom)return;
  for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(tintedHair.has(m))continue;tintedHair.add(m);
   hairRest.push({material:m,color:m.color.clone(),roughness:m.roughness});
   if(ownCoat)continue;
   if(config.mane)m.color.set(config.mane);m.roughness=Math.max(.38,m.roughness||.5);m.needsUpdate=true;
   if(paintKey)hairRest[hairRest.length-1].undo=dressFantasyHair(THREE,m,{type:paintKey,box:skin.geometry.boundingBox});
  }
 });
 // A magical horse looks back with its own iris colour, still through the wet natural eye.
 const iris=FANTASY_PAINT[paintKey]?.eye,eyeRest=[];
 if(iris)for(const m of inst.materials||[])if(m.name==='M_Eye'){eyeRest.push({material:m,color:m.color.clone()});m.color.set(iris);}
 const appearance={...config,material,ember,clubPrize,update(time,dt,state){material.userData.update?.(time);ember?.update(dt,state);clubPrize?.update(dt,state);}};
 let pair=null,wingMount=null,horn=null,crown=null;
 if(config.wings&&spine){
  wingLibrary=wingLibrary||defaultWings(THREE);
  const at=pointOf(spine),seat=inst.nativeSeatFollower?pointOf(inst.nativeSeatFollower):at;
  wingMount=new THREE.Group();wingMount.name='NativeFantasyWings';
  // The shoulder sockets flank the withers ahead of the saddle. The wrapper,
  // rather than each wing pivot, carries body scale: poseWings owns pivot scale.
  wingMount.position.set(0,seat.y-withers*.075,at.z+withers*.035);
  wingMount.scale.setScalar(withers/1.52);
  if(config.dragon){pair=wingLibrary.buildDragonWings();for(const wing of pair)wing.position.set(wing.userData.sgn*.23,0,0);}
  else{
   // Feathered wings grow from the shoulder blade, ahead of the saddle flap and the rider's knee; the down on the
   // muscle that carries them has the colour of this horse's own coat.
   wingMount.position.set(0,withers*.885,at.z+withers*.085);
   const scale=wingMount.scale.x,half=Math.max(withers*.09,Math.min(withers*.17,halfWidthAt(THREE,inst,wingMount.position,scale)||withers*.125)),out=(half-withers*.012)/scale;
   pair=wingLibrary.buildPegasusWings({shoulder:true,flutter:isFlutter(config.bird)?config.bird:null,coat:ownCoat&&inst.profile.nativeLook.finish?.tone||config.body||null});
   for(const wing of pair)wing.position.set(wing.userData.sgn*out,0,0);
  }
  for(const wing of pair){wingMount.add(wing);wingLibrary.tintWingMats(wing,config.bird||config.theme);}
  scene.add(wingMount);scene.updateWorldMatrix(true,true);spine.attach(wingMount);
 }
 if((config.horn||config.crown)&&!config.dragon&&head){
  const poll=pointOf(bone('head_end_027')||head),at=poll.clone();
  crown=CROWNS.includes(config.crown)?createCrown(THREE,config.crown,{withers}):null;
  /* antlers and moon horns stand beside the poll, just ahead of the ears; a single horn on the forehead */
  const aside=crown&&!crown.front?withers*.030:0;
  at.x=0;at.y-=withers*(aside?.034:.080);
  // Fit the horn base to the actual front surface of this clone's forehead,
  // not to the joint pivot inside the skull. Sample only a narrow central strip
  // at the chosen forehead height; mane and tack are separate meshes.
  const p=new THREE.Vector3(),positions=skin.geometry.attributes.position;
  skin.skeleton.update();
  const front=(x,y,wide,high,from)=>{let z=-Infinity,bestY=y;
   for(let i=0;i<positions.count;i++){
    skin.getVertexPosition(i,p);p.applyMatrix4(skin.matrixWorld);scene.worldToLocal(p);
    if(Math.abs(p.x-x)<wide&&Math.abs(p.y-y)<high&&p.z>from&&p.z<poll.z+withers*.33&&p.z>z){z=p.z;bestY=p.y;}
   }
   return {y:bestY,z};};
  const spot=front(aside,at.y,withers*(aside?.014:.035),withers*(aside?.016:.025),poll.z-(aside?withers*.02:0));
  at.z=Number.isFinite(spot.z)?spot.z-withers*.017:poll.z+withers*.09;at.y=spot.y;
  horn=new THREE.Group();horn.name='NativeUnicornHorn';horn.position.copy(at);
  if(crown){geometry.push(...crown.geometry);materials.push(...crown.materials);horn.rotation.x=crown.front?Math.PI*.25:.10;horn.add(crown.group);
   const stone=crown.group.children.find(o=>o.userData.jewel);   // it lies on the forehead, between the eyes
   if(stone){const f=front(0,poll.y-withers*.105,withers*.012,withers*.014,poll.z);horn.updateMatrix();if(Number.isFinite(f.z)){stone.position.set(0,f.y,f.z-withers*.001).applyMatrix4(horn.matrix.clone().invert());stone.rotation.x=.62;}else stone.visible=false;}}
  else{const tusk=createUnicornHorn(THREE,{length:withers*.232,radius:withers*.0172,tint:config.theme?config.mane:null});
   geometry.push(tusk.geometry);materials.push(tusk.material);horn.rotation.x=Math.PI*.25;horn.add(tusk.mesh);}
  scene.add(horn);scene.updateWorldMatrix(true,true);head.attach(horn);
 }
 if(config.dragon&&head){
  const ridge=new THREE.MeshStandardMaterial({color:config.mane||'#bca1e5',roughness:.48,metalness:.12});materials.push(ridge);
  const dark=new THREE.MeshStandardMaterial({color:'#352f3f',roughness:.62,metalness:.1});materials.push(dark);
  function spineMesh(height,radius,backSweep,mat){
   const geo=new THREE.ConeGeometry(radius,height,12,8);geo.translate(0,height*.5,0);
   const position=geo.attributes.position;for(let i=0;i<position.count;i++){const t=Math.max(0,position.getY(i)/height);position.setZ(i,position.getZ(i)-backSweep*t*t);}
   geo.computeVertexNormals();geometry.push(geo);const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;return mesh;
  }
  const poll=pointOf(bone('head_end_027')||head),horns=new THREE.Group();horns.name='NativeDragonHorns';
  for(const sign of [-1,1]){const mesh=spineMesh(withers*.15,withers*.026,withers*.13,dark);mesh.position.set(sign*withers*.056,poll.y-withers*.025,poll.z-withers*.05);mesh.rotation.z=-sign*.18;horns.add(mesh);}
  scene.add(horns);scene.updateWorldMatrix(true,true);head.attach(horns);extras.push(horns);
  const p=new THREE.Vector3(),positions=skin.geometry.attributes.position;skin.skeleton.update();
  for(const [name,height] of [['neck_05_018',.10],['neck_04_017',.14],['neck_03_016',.15],['neck_02_015',.12]]){
   const anchor=bone(name);if(!anchor)continue;const at=pointOf(anchor);let top=-Infinity;
   for(let i=0;i<positions.count;i++){skin.getVertexPosition(i,p);p.applyMatrix4(skin.matrixWorld);scene.worldToLocal(p);if(Math.abs(p.x)<withers*.035&&Math.abs(p.z-at.z)<withers*.035&&p.y>top)top=p.y;}
   at.x=0;at.y=Number.isFinite(top)?top-withers*.012:at.y+withers*.09;
   const crest=spineMesh(withers*height,withers*.026,withers*.075,ridge);crest.name='NativeDragonCrest';crest.position.copy(at);
   scene.add(crest);scene.updateWorldMatrix(true,true);anchor.attach(crest);extras.push(crest);
  }
 }
 let time=0,open=false,openness=.04,beat=0,heave=0,disposed=false;
 // Feathered wings have a life of their own; the dragons' leather keeps its simple beat.
 const life=pair&&!config.dragon?createWingMotion({seed:[...String(key)].reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,Math.floor(Math.random()*9973))/9973}):null;
 const controller={pair,horn,wingMount,extras,appearance,signature:appearanceSignature(key,config),
  get open(){return open;},get openness(){return openness;},get beat(){return beat;},
  /* How far the beat carries him up and lets him down again, in metres. */
  get heave(){return heave;},
  toggle(){this.setOpen(!open);},setOpen(value){open=!!value;life?.hold(open);this.update(0);},
  /* The horse is glad: the wings come up half open and settle again. */
  greet(options){return !!life?.greet(options);},life,
  update(dt,state={}){
   if(disposed)return;
   const {flying=false,power=.65,grounded=true,intensity=0}=state;
   dt=Math.max(0,Number(dt)||0);time+=dt;appearance.update(time,dt,state);crown?.tick(dt,.4);
   if(!pair)return;
   if(life){const m=life.update(dt,{...state,flying,grounded});openness=m.open;beat=m.beat;if(dt>0)heave+=((flying?-.065*m.amp*m.open*m.room*(state.ownEyes?.4:1)*Math.cos(beat*Math.PI*2-.6):0)-heave)*Math.min(1,dt*9);wingLibrary.poseWings(pair,openness,beat,time,m);return;}
   const target=open?.85:flying?1-.72*(state.air?.tuck||0):!grounded?.65:.02+Math.max(0,Math.min(1,intensity))*.08;
   const mix=dt>0?1-Math.exp(-dt*(state.air?.type?14:4)):1;openness+=(target-openness)*mix;
   beat=(beat+dt*(flying?1.05+Math.max(0,Math.min(1,power))*.85:open?.35:.13))%1;
   wingLibrary.poseWings(pair,openness,beat,time);
  },
  dispose(){if(disposed)return;disposed=true;wingLibrary?.disposePair(pair);wingMount?.removeFromParent();horn?.removeFromParent();for(const o of extras)o.removeFromParent();for(const g of geometry)g.dispose();for(const m of materials)m.dispose();
   for(const entry of hairRest){entry.material.color.copy(entry.color);entry.material.roughness=entry.roughness;entry.undo?.();}
   for(const entry of eyeRest)entry.material.color.copy(entry.color);
   ember?.dispose();clubPrize?.dispose();
   if(!ember&&!clubPrize&&material!==original){if(skin.material===material)skin.material=original;material.dispose();const i=inst.materials?.indexOf(material);if(i>=0)inst.materials.splice(i,1);}
  },
 };
 controller.update(0);inst.nativeFantasy=controller;inst.fantasyAppearance=appearance;
 return controller;
}

// Called before saved dyes/markings are reapplied. A foal can inherit a horn
// independently of its breed, and explicit false means that trait is absent.
export function syncNativeHorseFantasy({THREE,rig,horse}={}){
 if(rig?.profile?.dragonLook){rig.nativeCanFly=true;return rig.nativeFantasy||null;}
 if(!rig?.profile?.nativeRoster||rig.profile.nativeKind!=='horse'||!horse)return rig?.nativeFantasy||null;
 const key=rig.key||rig.modelKey||rig.profile.id,overrides={};
 for(const trait of ['horn','wings','dragon'])if(horse[trait]!==undefined)overrides[trait]=!!horse[trait];
 if(horse.coat!==undefined)overrides.theme=horse.coat||null;
 const config=equineAppearance(rig.profile,key,overrides),signature=appearanceSignature(key,config);
 if((rig.nativeFantasy?.signature||rig.nativeFantasySignature)===signature)return rig.nativeFantasy||null;
 rig.nativeCustomization?.dispose?.();rig.nativeFantasy?.dispose?.();
 rig.nativeFantasy=null;rig.fantasyAppearance=null;rig.skin.material=rig.baseMat;
 rig.nativeFantasy=createNativeHorseFantasy({THREE,inst:rig,key,appearanceOverride:overrides});
 rig.fantasyAppearance=rig.nativeFantasy?.appearance||null;
 rig.nativeFantasySignature=signature;rig.nativeCanFly=!!config.wings;
 return rig.nativeFantasy;
}
