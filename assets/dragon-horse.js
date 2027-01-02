/* Horse-shaped dragons: a proud horse's build and stance under scales, plates, horns, crest, wings and a tail of
 * their own (made by tools/dragon-look; the horse under the scales is that of akhal-body.js, which may be sold). They keep
 * his skeleton, gaits, gestures, saddle and bridle, and add flight and breath. Names, prices, colours and saves are what
 * they were. Everything of them is in one file of their own: skin, eyes, joints, armour.
 *
 * ONE SWITCH, in dragon-horse-switch.js: with it off, or ?olddragon=1 in the address, these dragons wear the creators'
 * lizard bodies again. The other ten dragons always do. */
import {patientFetch} from './patient-fetch.mjs?v=1';
import {HORSE_SHAPED_DRAGONS,HORSE_SHAPED_DRAGONS_ON,DRAGON_HORSE_KEYS} from './dragon-horse-switch.js?v=dragon-family-1';
export {HORSE_SHAPED_DRAGONS,DRAGON_HORSE_KEYS};
import {createDragonHide,DRAGON_HORSE_PALETTES} from './dragon-horse-skin.js?v=dragon-family-1';
import {buildLeatherWings} from './leather-wings.js?v=dragon-akhal-1';
import {tearParts} from './wing-tears.js?v=dragon-family-1';
import {createFlightBody} from './dragon-flight-body.mjs?v=dragon-akhal-1';
import {airBeat} from './air-tricks.mjs?v=air-tricks-2';
import {AKHAL_FIT,akhalProfile,prepareAkhalBody,dressAkhalBody} from './akhal-body.js?v=crowns-1';
import {loadAkhalMoves} from './akhal-motion.js?v=treat-1';
let state=null;
export const dragonHorseCatalog=()=>!HORSE_SHAPED_DRAGONS_ON?Promise.resolve(null):patientFetch(new URL('./models/dragon-look/manifest.json',import.meta.url),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
/** Told once by the breed library: the catalogue of their parts. */
export function useDragonHorses(catalog){state=catalog?.schemaVersion===2?{catalog}:null;return !!state;}
/** The profile of a horse-shaped dragon, or null when this dragon keeps its old body. */
export function dragonHorseProfile(key,row,variant){
 if(!state||!DRAGON_HORSE_KEYS.includes(key)||!variant)return null;const c=state.catalog,tall=c.withers[0]*c.scale;
 return {...akhalProfile(key,{name:row?.[1]||variant.name,label:row?.[1]||variant.name,family:'dragon',coat:variant.theme}),
  file:c.file,sha256:c.sha256,withersM:tall,artWithersM:tall,riderEye:[-.05,tall+.80],akhalWings:null,akhalStride:c.leg,akhalLidsMore:-LIDS[key],
  akhalFit:{...AKHAL_FIT,withersM:tall,withersZ:c.withers[1],seatZ:c.seat*c.scale,seatOver:.09},
  dragonLook:{key,parts:['all',...c.dragons[key]],catalog:c},dragonVariant:{...variant,model:'horse-shaped'},dragonBaseModel:'horse-shaped',dragonDefaultColors:row?{body:row[5],mane:row[6]}:null,
  tackFit:{crown:1.075,browDrop:.10,browLift:.013,fender:.010,leatherIn:.055,headBones:'head|jaw|lip|muzzle|cheek|brow|lid|chin'},   // the bridle lies round the horns: browband under their bony roots, crownpiece behind them
  nativeFlySpeedMps:20,nativeSoftLanding:true,nativeBreath:c.breath,
  description:'Horse-shaped dragon with scales, plates, horns and folding leather wings: walks, trots, canters, gallops, jumps, flies, lands and breathes its element.',
  sourceBasis:'Scales, plates, horns, crest, wings and tail are original work for this game. The horse under them was generated with AI by its maker and reshaped for this game.'};
}

/* ---- loading -------------------------------------------------------------------------------------- */
const bins=new Map(),pictures=new Map(),bodies=new Map();
const reader=binary=>(Type,r)=>new Type(binary,r.byteOffset,r.count);
/** Everything one of them needs: {scene, animations, dragonParts}, ready for the breed library. Skin and pictures are the same for all of them. */
export async function loadDragonHorse({THREE,spec,manager,construct=fn=>fn()}){
 const c=spec.dragonLook.catalog,address=(file,sha)=>{const u=new URL(file,import.meta.url);u.searchParams.set('build',sha);return u.href;},once=(map,key,make)=>{if(!map.has(key))map.set(key,make().catch(e=>{map.delete(key);throw e;}));return map.get(key);};
 const get=(row,name,setup)=>{const u=address(row.file,row.sha256);return once(pictures,u,()=>new THREE.TextureLoader(manager).loadAsync(u).then(t=>{t.name=name;t.flipY=false;setup?.(t);return t;}));},P=c.pictures,sharp=t=>{t.anisotropy=4;},file=address(c.file,c.sha256);
 const shape=u=>once(bins,u,()=>fetch(u).then(r=>{if(!r.ok)throw Error('Dragon shape HTTP '+r.status);return r.arrayBuffer();})),parts=spec.dragonLook.parts,own=parts.map(k=>c.armour[k]?.file?address(c.armour[k].file,c.armour[k].sha256):file);   // the younger ones bring horns and crest in a small file of their own (tools/dragon-look/more.py)
 const [binary,more,relief,mask,web]=await Promise.all([shape(file),Promise.all(own.map(shape)),get(P.relief,'Dragon scale relief',sharp),get(P.mask,'Dragon scale tones',sharp),get(P.web,'Dragon wing veins',t=>{t.anisotropy=4;t.wrapS=THREE.MirroredRepeatWrapping;}),loadAkhalMoves()]);
 if(!bodies.has(file))bodies.set(file,await construct(()=>readBody(THREE,c,reader(binary))));
 return construct(()=>{
  const gltf=prepareAkhalBody({THREE,gltf:{scene:standing(THREE,c,bodies.get(file),spec.dragonLook.key)},spec});
  gltf.dragonParts={pictures:{relief,mask,web},armour:armourGeometry(THREE,c,parts,more.map(reader))};return gltf;});
}
/* Each of them carries itself in its own way: degrees added along the neck and at the head. The red one stands as
 * built, the green one reaches lower and further forward, the silver one stands highest. */
const CARRIAGE=['DEF-neck_01','DEF-neck_02','DEF-neck_03','DEF-neck_04','DEF-neck_05','DEF-head'],BEARING={verdant:[-5,-2,0,2,4,2],frostdrake:[3,2,1,-1,-2,-2],coaldrake:[7,4,1,-2,-4,-5],thunderdrake:[-1,0,2,3,1,1],reefdrake:[-3,-1,1,1,1,-2],honeydrake:[-4,-2,1,2,1,-4],peonydrake:[4,2,0,-2,-1,-3],moondrake:[2,0,-1,1,2,1]};
// How far the upper lids hang over the eye of each, in degrees: a dragon's look. A blink closes what is left.
const LIDS={emberdrake:9,verdant:6,frostdrake:10,coaldrake:11,thunderdrake:8,reefdrake:5,honeydrake:9,peonydrake:7,moondrake:10};
const placesOf=(r,read)=>{const q=read(Uint16Array,r.position),out=new Float32Array(q.length);for(let k=0;k<q.length;k++)out[k]=r.min[k%3]+(r.max[k%3]-r.min[k%3])*q[k]/65535;return out;};
function readBody(THREE,c,read){
 const dress=(r,indices,more={})=>{const n=read(Int16Array,r.normal),normal=new Float32Array(r.vertexCount*3);for(let i=0;i<r.vertexCount;i++)for(let k=0;k<3;k++)normal[i*3+k]=n[i*4+k]/32767;
  const a={position:new THREE.BufferAttribute(placesOf(r,read),3),normal:new THREE.BufferAttribute(normal,3),uv:new THREE.BufferAttribute(read(Uint16Array,r.uv).slice(),2,true),skinIndex:new THREE.BufferAttribute(read(Uint8Array,r.joints).slice(),4),skinWeight:new THREE.BufferAttribute(read(Uint8Array,r.weights).slice(),4,true),...more};
  return indices.map(i=>{const g=new THREE.BufferGeometry();for(const [k,v]of Object.entries(a))g.setAttribute(k,v);g.setIndex(new THREE.BufferAttribute(read(Uint16Array,i).slice(),1));g.computeBoundingBox();g.computeBoundingSphere();return g;});};
 return {body:dress(c.body,c.body.index,{dhPart:new THREE.BufferAttribute(read(Uint8Array,c.body.part).slice(),4)}),eyes:dress(c.eyes,[c.eyes.index],{dhLook:new THREE.BufferAttribute(read(Int16Array,c.eyes.look).slice(),4,true)})[0]};
}
/** The joints as they stand, and the skin on them; then the neck is set as this one carries it. */
function standing(THREE,c,made,key){
 const root=new THREE.Group(),bones=c.bones.map(([name,,x,y,z,a,b,d,w])=>{const o=new THREE.Bone();o.name=name;o.position.set(x,y,z);o.quaternion.set(a,b,d,w).normalize();return o;});root.name='DragonHorse';c.bones.forEach(([,up],i)=>(up<0?root:bones[up]).add(bones[i]));root.updateMatrixWorld(true);
 const skeleton=new THREE.Skeleton(bones),one=new THREE.Matrix4(),put=(name,geometry,material)=>{const m=new THREE.SkinnedMesh(geometry,material);m.name=name;root.add(m);m.bind(skeleton,one);},hide=new THREE.MeshStandardMaterial({name:'DragonHide'});
 // Geometries of his own round the shared numbers: what is measured on one of them is noted there.
 ['AkhalBody','AkhalBodyMiddle','AkhalBodyFar'].forEach((name,i)=>{const from=made.body[i],g=new THREE.BufferGeometry();for(const [k,v]of Object.entries(from.attributes))g.setAttribute(k,v);g.setIndex(from.index);g.boundingBox=from.boundingBox;g.boundingSphere=from.boundingSphere;put(name,g,hide);});
 put('AkhalEyes',made.eyes,new THREE.MeshStandardMaterial({name:'DragonEye'}));
 const turn=new THREE.Quaternion(),side=new THREE.Vector3();BEARING[key]?.forEach((degrees,i)=>{const b=bones.find(o=>o.name===CARRIAGE[i]);side.set(1,0,0).applyQuaternion(b.parent.getWorldQuaternion(turn).invert());b.quaternion.premultiply(turn.setFromAxisAngle(side,-degrees*Math.PI/180));b.updateMatrixWorld(true);});
 for(const [name,way]of [['DEF-lid_upperL',-1],['DEF-lid_upperR',1]])bones.find(o=>o.name===name).quaternion.multiply(turn.setFromAxisAngle(side.set(way,0,0),(LIDS[key]||0)*Math.PI/180));
 return root;
}
/** Called by the breed library for every single dragon, once it has bones and materials of its own. */
export function dressDragonHorse({THREE,inst}){dressAkhalBody({THREE,inst,bare:true});inst.nativeFantasy=createDragonHorse({THREE,inst});inst.fantasyAppearance=inst.nativeFantasy.appearance;return inst;}
function armourGeometry(THREE,c,parts,readers){
 const rows=parts.map(k=>c.armour[k]);if(rows.some(r=>!r))throw Error('Dragon part missing');
 const n=rows.reduce((a,r)=>a+r.vertexCount,0),total=k=>rows.reduce((a,r)=>a+r[k].count,0),p=new Float32Array(n*3),nor=new Int8Array(n*4),uv=new Uint16Array(n*2),part=new Uint8Array(n*4),J=new Uint8Array(n*4),W=new Uint8Array(n*4),near=new Uint16Array(total('index')),far=new Uint16Array(total('far'));let v=0,i=0,f=0;
 for(const [at,r] of rows.entries()){const read=readers[at];p.set(placesOf(r,read),v*3);nor.set(read(Int8Array,r.normal),v*4);uv.set(read(Uint16Array,r.uv),v*2);part.set(read(Uint8Array,r.part),v*4);J.set(read(Uint8Array,r.joints),v*4);W.set(read(Uint8Array,r.weights),v*4);
  for(const x of read(Uint16Array,r.index))near[i++]=x+v;for(const x of read(Uint16Array,r.far))far[f++]=x+v;v+=r.vertexCount;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,4,true));g.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));g.setAttribute('dhPart',new THREE.BufferAttribute(part,4));g.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));
 g.setIndex(new THREE.BufferAttribute(near,1));g.computeBoundingBox();g.computeBoundingSphere();
 // The same points with only the big parts, for a dragon far away. Both belong to the prepared breed and are shared.
 const simple=new THREE.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))simple.setAttribute(k,a);simple.setIndex(new THREE.BufferAttribute(far,1));simple.boundingBox=g.boundingBox;simple.boundingSphere=g.boundingSphere;return {full:g,simple};
}

/* ---- one living dragon ------------------------------------------------------------------------------ */
const clamp01=v=>v<0?0:v>1?1:v,ease=(a,b,dt,r)=>a+(b-a)*(1-Math.exp(-dt*r)),soft=x=>{x=clamp01(x);return x*x*(3-2*x);};
/** Same shape as the controller of the winged horses, so everything that asks for wings finds them. */
export function createDragonHorse({THREE,inst}={}){
 const look=inst?.profile?.dragonLook;if(!look||inst.nativeFantasy)return inst?.nativeFantasy||null;const parts=inst.dragonParts;if(!parts)throw Error('Dragon parts were not prepared');
 const c=look.catalog,skin=inst.skin,skeleton=skin.skeleton,hide=createDragonHide(THREE,{palette:DRAGON_HORSE_PALETTES[look.key],pictures:parts.pictures,name:'Dragon_'+look.key+'_'}),bone=n=>skeleton.bones.find(b=>b.name===n);
 const oldBody=skin.material;skin.material=hide.hide;inst.baseMat=hide.hide;
 let eyes=null;inst.scene.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.dhLook)eyes=o;});const oldEye=eyes?.material;if(eyes)eyes.material=hide.eye;
 for(const m of [oldBody,oldEye]){const i=inst.materials?.indexOf(m);if(i>=0)inst.materials.splice(i,1);}
 const armour=new THREE.SkinnedMesh(parts.armour.full,hide.hide);armour.name='DragonArmour';armour.userData.dragonArmour=true;armour.castShadow=armour.receiveShadow=true;armour.frustumCulled=false;armour.position.copy(skin.position);armour.quaternion.copy(skin.quaternion);armour.scale.copy(skin.scale);skin.parent.add(armour);armour.bind(skeleton,skin.bindMatrix);
 // Wings and breath are fixed to one joint each; the catalogue gives their places on the standing dragon.
 const carrier=(name,from)=>{const i=skeleton.bones.indexOf(bone(name));if(i<0)throw Error('Dragon joint missing: '+name);return new THREE.Matrix4().fromArray(from).premultiply(skin.bindMatrix).premultiply(skeleton.boneInverses[i]);};
 // The horse's own saddle: with it on, the shut wing lies further out even when nobody rides.
 const saddles=[];inst.scene.traverse(o=>{if(o.isSkinnedMesh&&/Saddle/.test(o.material?.name||''))saddles.push(o);});const seen=o=>{for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===inst.scene)break;}return true;};
 // A saddle from the shop is a model of its own beside the horse. It can be changed at any time, so look again now and then.
 let shop=null,shopAge=9;const saddled=dt=>{if((shopAge+=dt)>.5){shopAge=0;let top=inst.scene;while(top.parent&&!top.parent.isScene)top=top.parent;shop=top.getObjectByName('Collection saddle')||null;}for(let p=shop;p;p=p.parent)if(!p.visible)return saddles.some(seen);return !!shop||saddles.some(seen);};
 const wings=buildLeatherWings(THREE,{material:hide.wing,chart:c.armChart}),mount=wings.group,torn=tearParts(THREE,wings.pair,{tears:hide.sail.dhTear.value,material:hide.torn,shadow:hide.shadow});torn.follow();mount.name='NativeFantasyWings';mount.matrixAutoUpdate=false;mount.matrix.copy(carrier(c.wing.bone,c.wing.from));bone(c.wing.bone).add(mount);
 {const m=carrier(c.breath.bone,c.breath.from),o=new THREE.Vector3(...c.breath.origin),t=new THREE.Vector3(...c.breath.direction).multiplyScalar(.2).add(o).applyMatrix4(m);o.applyMatrix4(m);inst.nativeBreath={bone:bone(c.breath.bone),origin:o,direction:t.sub(o).normalize()};}
 // How far the camera is, asked of the picture itself: no list of cameras to keep.
 const eye=new THREE.Vector3(),here=new THREE.Vector3();let distance=0;const watch=skin.onBeforeRender;skin.onBeforeRender=(renderer,scene,camera,...rest)=>{watch.call(skin,renderer,scene,camera,...rest);if(camera.isPerspectiveCamera)distance=eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here.setFromMatrixPosition(skin.matrixWorld));};
 const clip=n=>inst.animations?.find(a=>a.name===n),legs=createFlightBody(THREE,{root:inst.nativeRoot,stand:clip(inst.profile.nativeJump?.clip)});let aloft=0,gape=0;const head=headBody(THREE,inst.nativeRoot);
 // Standing, it looks about and now and then shakes its wings into place (not with a rider's leg before them).
 let turn=0,nod=0,wantTurn=0,wantNod=0,hold=1+Math.random()*3,settle=4+Math.random()*9,calm=0;
 let time=Math.abs(hashOf(inst.scene.uuid))%97,open=false,openness=0,beat=.2,amp=0,glide=0,flare=0,ride=0,leg=0,heat=0,show=0,since=0,own=0,altitude=0,climb=0,near=0,heave=0,low=0,level='full',disposed=false,rest=0,from=null,late=1,down=0,turning=0;const pose={},move={};
 const appearance={dragonHorse:true,material:hide.hide,wings:true,update(){}};
 const controller={pair:wings.pair,horn:null,wingMount:mount,extras:[armour],appearance,armour,hide,wings,signature:'dragon-horse',
  /* heave: how far the great beat lifts the whole animal (metres); airborne: 0..1, for the riding camera, which comes closer then */
  get heave(){return heave;},get airborne(){return aloft;},get glide(){return glide;},
  legs,get open(){return open;},get openness(){return openness;},get beat(){return beat;},get level(){return level;},get gape(){return gape;},get triangles(){return armour.geometry.index.count/3+wings.triangles;},
  glance(yaw=0,pitch=0,seconds=6){wantTurn=yaw;wantNod=pitch;hold=seconds;},toggle(){open=!open;},setOpen(v){open=!!v;},setHeat(v){heat=Math.max(heat,clamp01(v));},show(seconds=1.6){show=seconds;},
  tint(custom){hide.tint(DRAGON_HORSE_PALETTES[look.key],custom);},
  update(dt,s={}){
   if(disposed)return;dt=Math.min(.25,Math.max(0,Number(dt)||0));time+=dt;show=Math.max(0,show-dt);
   const flying=!!s.flying,speed=Math.abs(s.speedMps||0),ridden=s.ridden??!!inst.nativeRidden,high=Number(s.altitude??inst.nativeAltitude)||0,jump=s.gait==='jump'&&s.grounded===false;
   climb=dt>0?ease(climb,Math.max(-6,Math.min(6,(high-altitude)/dt)),dt,4):climb;altitude=high;
   const landing=!!(s.landing??inst.nativeLanding)&&flying&&high<5,rearing=s.action?.type==='rear'||s.gait==='rear';
   const room=ridden||saddled(dt)?1:0,still_=!flying&&!open&&!rearing&&!jump&&speed<.15&&!s.action&&heat<.05;calm=dt>0?ease(calm,still_?1:0,dt,still_?1.2:5):0;
   if(still_){hold-=dt;settle-=dt;if(hold<0){hold=2.5+Math.random()*6;wantTurn=Math.random()<.30?0:(Math.random()<.5?-1:1)*(.14+.26*Math.random());wantNod=(Math.random()-.5)*.12;}if(settle<-1.5)settle=9+Math.random()*12;}else settle=Math.max(settle,3);
   turn=ease(turn,wantTurn,dt,1.7);nod=ease(nod,wantNod,dt,1.7);
   const shake=still_&&settle<0?Math.sin(Math.PI*Math.min(1,-settle/1.5))*(room?0:.15):0,want=flying?1:open?.9:show>0?.62:rearing?.55:jump?.30:shake;openness=dt>0?ease(openness,want,dt,want>openness?(flying?3.4:2.8):2.2):want;if(openness<.002&&!want)openness=0;
   // Strong strokes to leave the ground and to climb; long glides once there is speed and height.
   if(flying&&since===0&&openness<.35)beat=.82;                                    // it leaves the ground with its wings going up, then throws itself off on the first great stroke
   since=flying?since+dt:0;const work=flying?clamp01(1-since/2.4)+clamp01(climb/3)+clamp01(1-speed/9)*.7+(landing?.5:0):0,soar=flying&&since>2.6&&speed>7&&climb<1.2&&!landing?clamp01(.5+.9*Math.sin(time*.42+1.1)+.4*Math.sin(time*.23)):0;
   own=ease(own,flying&&s.ownEyes?1:0,dt,2.2);glide=ease(glide,soar,dt,1.6);amp=ease(amp,flying?(.80+.20*clamp01(work))*(s.ownEyes?.42:1):open||rearing||show>0?.16:0,dt,3.5);flare=ease(flare,landing?1:0,dt,2.6);ride=dt>0?ease(ride,room,dt,3):room;leg=dt>0?ease(leg,ridden?1:0,dt,3):ridden?1:0;
   // One great stroke takes about two seconds, a little less while it works. Near the ground, the wing stays above the grass.
   // A trick or a dive (air-tricks.mjs): one strong stroke that ends in shut wings, the turn, and the wings catch the air again. The game turns the animal itself.
   const air=flying&&s.air?.active?s.air:null,trick=air?.type||null,tuck=air?air.tuck:0,shut=1-soft(tuck/.8);
   if(trick){if(from===null){from=beat;late=0;}if(!late&&Math.abs(air.tuckL-air.tuckR)>1e-4)late=air.tuckL<air.tuckR?-1:1;beat=airBeat(from,air);amp=ease(amp,1,dt,16);glide=ease(glide,0,dt,16);}
   else{from=null;beat=(beat+dt*(flying?(.44+.20*clamp01(work))*(1-.6*(air?.dive||0)):openness>.05?.30:0))%1;if(air?.dive)glide=ease(glide,1,dt,3*air.dive);if(air?.brake)flare=ease(flare,1,dt,9*air.brake);}
   const size=amp*(1-glide)*shut,was=heave;near=ease(near,flying?1-clamp01((high-.6)/3.2):1,dt,3);heave=-.16*size*aloft*(1-.7*near)*Math.cos(beat*6.2832-.55);heat=Math.max(0,heat-dt*1.7);
   aloft=dt>0?ease(aloft,flying&&!(landing&&high<1.6)?1:0,dt,3.2):aloft;if(aloft<.001&&!flying)aloft=0;down=ease(down,landing?1:0,dt,3);turning=ease(turning,flying?Math.max(-1,Math.min(1,Number(s.turn)||0)):0,dt,4);
   move.beat=beat;move.stroke=size;move.work=trick?.6:work;move.turn=turning;move.legs=air?air.legs:0;move.tuck=tuck;move.dive=air?air.dive:0;move.pull=air?air.catchIt:0;move.down=down;move.heave=dt>0?(heave-was)/dt:0;move.swing=Math.sin(beat*6.2832)*size;move.trick=trick;move.angle=trick?(air.angle+air.swing)*air.dir:0;
   legs?.update(dt,aloft*aloft*(3-2*aloft),time,move);
   // While it breathes the jaw drops and the nose comes up, so that the fire leaves between the teeth and not into the grass.
   // Seen with her own eyes from the saddle, on the ground, it stretches its head low and forward instead: the horns stay clear of her eyes and she sees her fire.
   // At a canter the nose points a little lower, or she would ride through her own mist.
   low=dt>0?ease(low,s.ownEyes&&!flying&&!rearing?1:0,dt,flying&&s.ownEyes?1.8:8):low;if(low<.002)low=0;
   gape=dt>0?ease(gape,heat>.55?1:0,dt,heat>.55?13:5):gape;if(gape<.002)gape=0;head?.update(gape,time,calm*turn,calm*nod+low*gape*.3*clamp01((speed-4)/4)*clamp01((19-speed)/5),low);
   const far=distance>34,middle=distance>13;if((far?'simple':'full')!==level){level=far?'simple':'full';armour.geometry=parts.armour[level];}wings.use(distance>55?'far':middle?'middle':'near');torn.follow();
   // Shut wings breathe a little; far away nobody can see it.
   rest+=dt;const still=openness<.01,breath=still?.006+.006*Math.sin(time*1.15):0;if(!still||rest>(far?1:.05)){rest=0;pose.open=openness+breath;pose.beat=beat;pose.amp=amp*shut;pose.glide=glide;pose.flare=flare;pose.ride=ride;pose.leg=leg;pose.near=near;pose.own=own;pose.time=time;
    pose.tuck=tuck;pose.pull=air?air.catchIt:0;pose.dive=air?air.dive:0;pose.late=late;pose.lag=trick?.034*soft(air.stroke*2.4)*(1-soft((air.take-.55)/.45)):0;wings.update(pose);torn.follow();}
   // Shut in a twelfth of a second, open again a little slower; now and then twice.
   const u=hide.uniforms;u.dhTime.value=time%600;u.dhHeat.value=heat;u.dhFold.value=1-Math.min(1,openness*1.6);
  },
  dispose(){if(disposed)return;disposed=true;torn.dispose();wings.dispose();armour.removeFromParent();skin.onBeforeRender=watch;hide.dispose();},
 };
 controller.update(0,{});inst.nativeCanFly=true;return controller;
}
/* Jaw, head and neck, laid over the moving horse as dragon-flight-body.mjs lays its legs: how it opens its mouth to breathe
 * (w), and where it looks (yaw: a turn of the whole neck, most of it near the head; pitch). low: 1 when its own rider looks through her
 * own eyes; the breath then goes out under them, with the neck stretched forward (the last number of each joint). The neck
 * goes first and comes back last, so that the horns never sweep through her eyes on the way. */
export function headBody(THREE,root){
 if(!root)return null;root.updateWorldMatrix(true,true);const list=[],by=new THREE.Quaternion(),base=root.getWorldQuaternion(new THREE.Quaternion());
 for(const [name,roar,yaw,pitch,under] of [['DEF-jaw',.40,0,0,.40],['DEF-head',-.56,.28,.5,-1.42],['DEF-neck_05',-.13,.24,.3,-.55],['DEF-neck_04',-.10,.20,.2,-.10],['DEF-neck_03',0,.16,0,.10],['DEF-neck_02',0,.12,0,.40],['DEF-neck_01',0,0,0,.50]]){
  const bone=root.getObjectByName(name);if(!bone)continue;const back=bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert(),axis=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(base).applyQuaternion(back).normalize();
  list.push({bone,roar,under,yaw,pitch,side:axis(1,0,0),up:axis(0,1,0),was:new THREE.Quaternion(),set:new THREE.Quaternion(),on:false});}
 return {count:list.length,update(w,time,yaw=0,pitch=0,low=0){const looks=Math.abs(yaw)+Math.abs(pitch)>.0005;
  for(const e of list){const now=e.bone.quaternion;if(!(e.on&&now.equals(e.set)))e.was.copy(now);else now.copy(e.was);const roar=low?e.roar+(e.under*(e.under<0?w:2-w)-e.roar)*low:e.roar;e.on=w>.001&&roar!==0||looks&&e.yaw!==0;if(!e.on)continue;
   if(looks&&e.yaw)now.premultiply(by.setFromAxisAngle(e.side,pitch*e.pitch)).premultiply(by.setFromAxisAngle(e.up,yaw*e.yaw));
   if(w>.001&&roar)now.premultiply(by.setFromAxisAngle(e.side,w*roar*(1+.05*Math.sin(time*17+e.roar*9))));e.set.copy(now);}}};
}
function hashOf(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
/** The player's own colours, exactly as the save keeps them. */
export function configureDragonHorse(THREE,rig,horse,defaults){
 const control=rig?.nativeFantasy;if(!rig?.profile?.dragonLook||!control?.tint)return false;const base=rig.profile.dragonDefaultColors||{body:defaults?.[5],mane:defaults?.[6]};
 const custom=(v,o)=>v&&o&&new THREE.Color(v).getHex()!==new THREE.Color(o).getHex()?v:null;control.tint({body:custom(horse?.colors?.body,base.body),accent:custom(horse?.colors?.mane,base.mane)});return true;
}
