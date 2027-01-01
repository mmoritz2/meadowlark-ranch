/* Nearby townspeople are the photographed residents in resident-library.js. If one cannot load, the
   game's CC0 Quaternius rider bodies, clothes and native clips stand in for that person.
   This helper never changes the interactable root, quest data, labels or collision geometry. */
import {renderDetail} from './render-detail.mjs?v=render-detail-1';
import {createGroundSupport} from './rider-ground-support.js?v=rider-fit74-20261010';
import {castFor} from './resident-cast.js?v=race-riders-1';
import {GESTURES,createGestures} from './rider-gestures.mjs?v=1';
import {residentHands} from './wave-back.mjs?v=1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const STAND_IN=8;                                         // seconds without a model before the plain stand-in figure is shown
export const npcAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const NAMED={
 cw_ned:{body:'m',outfit:'canvas',hairStyle:'beard',hair:'#b5afa2',skin:'#b98c6b',eyes:'grey',shirt:'#7a5a3a',pants:'#4d525b',scale:.98},
 hp_bjorn:{body:'m',outfit:'alpine',hairStyle:'beard',hair:'#735441',skin:'#c99b78',eyes:'grey',shirt:'#4a6a8a',pants:'#465366',scale:1.04},
 bf_lotte:{body:'f',outfit:'cardigan',hairStyle:'braid',hair:'#9d744e',skin:'#d7a88b',eyes:'green',shirt:'#8ab0e0',pants:'#536272',scale:.97},
 wren:{body:'m',outfit:'canvas',hairStyle:'beard',hair:'#bdb7ad',skin:'#c99774',eyes:'grey',shirt:'#8a6745',pants:'#46515f',scale:1.01},
 june:{body:'f',outfit:'cardigan',hairStyle:'bun',hair:'#6c5348',skin:'#c48e6d',eyes:'hazel',shirt:'#b0685c',pants:'#534e55',scale:.97},
 ada:{body:'f',outfit:'gingham',hairStyle:'braid',hair:'#392923',skin:'#aa7151',eyes:'brown',shirt:'#6887a3',pants:'#485e6c',scale:1},
 otto:{body:'m',outfit:'overalls',hairStyle:'crop',hair:'#684a35',skin:'#cd9a72',eyes:'green',shirt:'#d0b88a',pants:'#506b7e',scale:1.04},
 bea:{body:'f',outfit:'western',hairStyle:'ponytail',hair:'#352b24',skin:'#a57155',eyes:'amber',shirt:'#b06a3a',pants:'#3f4145',scale:1.02},
 ilse:{body:'f',outfit:'alpine',hairStyle:'long',hair:'#d5c4a0',skin:'#e5b695',eyes:'blue',shirt:'#746489',pants:'#50566c',scale:1},
 bram:{body:'m',outfit:'denim',hairStyle:'short',hair:'#342721',skin:'#9b6549',eyes:'darkbrown',shirt:'#5c688a',pants:'#615246',scale:1.03},
 saddler:{body:'m',outfit:'canvas',hairStyle:'beard',hair:'#614331',skin:'#c28c64',eyes:'hazel',shirt:'#927451',pants:'#514a3f',scale:1.01},
 hesper:{body:'f',outfit:'flannel',hairStyle:'ponytail',hair:'#7d472a',skin:'#deb18d',eyes:'green',shirt:'#628269',pants:'#4b5564',scale:1.02},
 rook:{body:'m',outfit:'cable',hairStyle:'beard',hair:'#a9a6a0',skin:'#b78260',eyes:'grey',shirt:'#80735e',pants:'#4c5260',scale:.99},
 tamsin:{body:'f',outfit:'safari',hairStyle:'bun',hair:'#31251f',skin:'#976446',eyes:'brown',shirt:'#bd7047',pants:'#536148',scale:1.01},
 marta:{body:'f',outfit:'canvas',hairStyle:'bun',hair:'#69574c',skin:'#ce9a78',eyes:'hazel',shirt:'#b49b60',pants:'#5e6957',scale:.99},
 stallkeep:{body:'m',outfit:'tweed',hairStyle:'short',hair:'#453628',skin:'#c39272',eyes:'olive',shirt:'#746785',pants:'#4d4559',scale:1.02},
};
export function npcAppearance(def={}){
 const n=hash(def.id||def.name||'npc'),body=(n&1)?'f':'m';
 const fallback={body,outfit:['flannel','canvas','denim','cable','western','gingham'][n%6],
  hairStyle:body==='m'?['short','crop','beard'][n%3]:['ponytail','bun','braid','long'][n%4],
  hair:['#382a22','#71513a','#b49c72','#8a4b30','#aaa398'][n%5],
  skin:['#d9a780','#ae7958','#956347','#e1b496','#bd8966'][n%5],
  eyes:['brown','hazel','green','grey'][n%4],shirt:def.shirt||'#718472',pants:['#4b5b6b','#625548','#49484e'][n%3],scale:.98+(n%6)*.01};
 const cast=castFor(def);
 return {...fallback,...NAMED[def.id],resident:cast.look,revision:cast.revision,scale:cast.scale||1,helmet:'none',boots:'#49382b',eyewear:'none',earrings:'none',neckwear:'none'};
}
export function npcUpdateInterval(distance,talking=false){return talking?1/30:distance<18?1/30:distance<38?1/15:1/6;}

export function createNPCCharacters({THREE,riderLibrary,residents=null,limit=12,buildRadius=55,keepRadius=85,distantCharacters=null,spread=false,keep=0,onError=console.warn}){
 const records=new Map(),away=[];let pending=null,disposed=false,clock=0,turn=null,hands=null;
 // With spread, a person is built in one frame and attached and first drawn in the next, instead of both in one long frame.
 const nextUpdate=()=>new Promise(resolve=>{turn=resolve;});
 const axis=new THREE.Vector3(),q=new THREE.Quaternion(),worldQ=new THREE.Quaternion(),parentQ=new THREE.Quaternion();
 const groundSupport=createGroundSupport(THREE),parentInverse=new THREE.Matrix4(),soleToParent=new THREE.Matrix4();
 // Connected wardrobe boots live outside outfit.meshes. Keep their exact
 // indexed support in the interaction root's frame, including mesh/rig scale.
 function soleMeshes(rig){
  const meshes=[];
  rig.root.traverse(mesh=>{
   if(mesh.isSkinnedMesh&&(mesh.userData.riderSurfaceRole==='footwear'||/Feet/.test(mesh.name))){
    groundSupport.prepare(mesh);meshes.push(mesh);
   }
  });return meshes;
 }
 function visibleSole(mesh,root){
  for(let node=mesh;node;node=node.parent){if(!node.visible)return false;if(node===root)return true;}
  return false;
 }
 function groundSoles(r){
  if(!r.soles?.length)return;
  // Refresh moving ancestors before SkinnedMesh refreshes its attached bind inverse.
  const root=r.rig.root;root.updateWorldMatrix(true,false);root.updateMatrixWorld(true);
  parentInverse.copy(r.entry.g.matrixWorld).invert();let low=Infinity;
  for(const mesh of r.soles){
   if(!visibleSole(mesh,root))continue;
   soleToParent.multiplyMatrices(parentInverse,mesh.matrixWorld);
   low=Math.min(low,groundSupport.minimum(mesh,soleToParent));
  }
  if(Number.isFinite(low)){root.position.y+=.003-low;root.updateMatrixWorld(true);}
 }
 const turnWorld=(bone,angle)=>{
  if(!bone||Math.abs(angle)<1e-5)return;
  q.setFromAxisAngle(axis,angle);bone.getWorldQuaternion(worldQ).premultiply(q);
  bone.parent.getWorldQuaternion(parentQ);bone.quaternion.copy(parentQ.invert().multiply(worldQ));bone.updateMatrixWorld(true);
 };
 function register(entry){
  if(!entry?.g||entry.def?.rider||records.has(entry))return;
  const r={entry,fit:npcAppearance(entry.def),fallback:entry.g.children.filter(c=>!c.isSprite),rig:null,
   failed:false,phase:(hash(entry.def.id)%1000)/1000,elapsed:0,talk:0,turn:0,distance:Infinity,
   lastX:entry.g.position.x,lastZ:entry.g.position.z,speed:0,lastSeen:clock,missing:0};
  r.distant=distantCharacters?.create(entry,r.fit)||null;records.set(entry,r);
 }
 function updateShadows(r){
  const near=r.distance<=28;if(r.shadowed===near)return;r.shadowed=near;
  for(const {mesh,castShadow} of r.shadowMeshes||[])mesh.castShadow=near&&castShadow;
 }
 function discard(rig){
  const skeletons=new Set();rig.root.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);});
  rig.root.removeFromParent();rig.dispose();for(const s of skeletons)s.dispose();
 }
 function comeBack(r){
  const {rig,soles,shadowMeshes}=r.away;away.splice(away.indexOf(r),1);r.away=null;
  r.rig=rig;r.soles=soles;r.shadowMeshes=shadowMeshes;r.shadowed=undefined;rig.root.visible=true;
  r.entry.g.add(rig.root);pose(r,.001,false,null);updateShadows(r);
  for(const child of r.fallback)child.visible=false;
  if(r.distant)r.distant.root.visible=false;
 }
 function release(r){
  if(!r.rig)return;
  // The last few people left behind stay dressed: riding back to them costs nothing.
  if(keep>0&&!disposed&&r.soles&&r.shadowMeshes){
   const {rig,soles,shadowMeshes}=r;rig.root.removeFromParent();r.away={rig,soles,shadowMeshes};away.push(r);
   if(away.length>keep){const old=away.shift();discard(old.away.rig);old.away=null;}
  }else discard(r.rig);
  r.rig=null;r.soles=null;r.shadowMeshes=null;r.shadowed=undefined;
  for(const child of r.fallback)child.visible=(!residents||r.failed)&&!r.distant?.ready;
  if(r.distant?.ready)r.distant.root.visible=r.distance<r.distant.range;
 }
 function pose(r,dt,talking,player,gaze=null){
  const rig=r.rig;if(!rig)return;
  r.talk+=(Number(talking)-r.talk)*(1-Math.exp(-dt*5));
  const movement=clamp(r.speed/.65,0,1),tw=r.talk*(1-movement);
  rig.action('idle').setEffectiveWeight((1-movement)-tw);
  rig.action('talk')?.setEffectiveWeight(tw);
  const walk=rig.action('walk');if(walk){walk.setEffectiveWeight(movement);walk.timeScale=clamp(r.speed/(rig.walkSpeed?rig.walkSpeed*r.fit.scale:1.3),.55,1.5);}
  r.hands?.ungesture?.();if(r.bent){for(const [b,o] of r.bent)b.quaternion.copy(o);r.bent=null;}      // the clips get their own pose back first
  if(r.saddled){r.saddled=false;rig.root.position.set(0,0,0);}
  rig.mixer.update(dt);const sit=r.entry.sit||0;
  if(talking&&gaze)player=gaze;                        // face to face: a little toward the viewer too
  if(r.entry.gaze)player=r.entry.gaze;                 // in a scene they look at each other
  const g=r.entry.g,desired=player?npcAngle(Math.atan2(player.x-g.position.x,player.z-g.position.z)-g.rotation.y):0;
  // Walking folk retain their path heading. Only a stationary speaker turns their whole body.
  const want=sit>.01?0:talking&&(!r.entry.def.folk||r.speed<.15)?desired:0;            // nobody turns round on a bucket
  r.turn+=clamp(npcAngle(want-r.turn),-dt*1.25,dt*1.25);rig.root.rotation.y=r.turn;
  rig.root.updateMatrixWorld(true);
  // The shared clips already contain the standing pose and relaxed fingers.
  // Keep NPCs aligned with the player's and wardrobe's authored motion.
  if(sit>.01)sitDown(r,sit);
  if(r.entry.reachK>.01&&r.entry.reach)reachOut(r,r.entry.reach,r.entry.reachK);
  if((r.distance<7||r.entry.gaze||r.entry.gest)&&player){
   const look=clamp(npcAngle(desired-r.turn),sit>.01?-1.1:-.7,sit>.01?1.1:.7);
   axis.set(0,1,0);turnWorld(rig.bones.neck_01,look*.25);turnWorld(rig.bones.Head,look*.5);
  }
  if(r.entry.gest)gesture(r,dt,sit);
  rig.root.updateMatrixWorld(true);groundSoles(r);rig.updateHairMass?.();
 }
 /* A wave, a clap, a bow: entry.gest={type,t,wait} is played once over whatever they are doing (assets/rider-gestures.mjs, assets/wave-back.mjs). */
 function gesture(r,dt,sit){
  const e=r.entry.gest,g=GESTURES[e.type];if(!g){r.entry.gest=null;return;}if((e.wait=(e.wait||0)-dt)>0)return;
  e.t=(e.t||0)+dt;if(e.t>=g.dur){r.entry.gest=null;return;}
  hands||=createGestures(THREE);r.hands=handsOf(r);if(!r.hands||!hands.apply(r.hands,e.type,e.t))r.entry.gest=null;
 }
 const handsOf=r=>r.hands?.root===r.rig.root?r.hands:residentHands(r.rig);
 /* Sitting on something as high as a pail: thighs forward, shins down, a little round in the back, hands on the knees.
    The feet stay on the ground, because the soles are set down afterwards as for everybody else. entry.sit is 0 to 1. */
 const SIT=[['Spine',.10],['Spine1',.07],['L_Thigh',-1.50,.10],['R_Thigh',-1.50,-.10],['L_Calf',1.36],['R_Calf',1.36],['L_Foot',.02],['R_Foot',.02],['L_UpperArm',-.50,.06],['R_UpperArm',-.50,-.06],['L_Forearm',-.36,-.12],['R_Forearm',-.36,.12]];
 function sitDown(r,k){
  const {bones,root}=r.rig,yaw=r.entry.g.rotation.y+root.rotation.y,cx=Math.cos(yaw),sx=Math.sin(yaw);r.bent=[];
  for(const [name,bend,out=0] of SIT){const b=bones[name];if(!b)continue;r.bent.push([b,b.quaternion.clone()]);
   axis.set(cx,0,-sx);turnWorld(b,bend*k);if(out){axis.set(0,1,0);turnWorld(b,out*k);}}
  root.updateMatrixWorld(true);
 }
 /* In the saddle. `S` comes from world-riders.mjs `carry`: where the seat, the irons and the hands are. Returns the two fists. */
 const at=new THREE.Vector3(),joint=new THREE.Vector3(),tip=new THREE.Vector3(),reach=new THREE.Vector3(),side=new THREE.Vector3(),goal=new THREE.Vector3(),fist={1:new THREE.Vector3(),[-1]:new THREE.Vector3()};
 const place=(b,out)=>out.setFromMatrixPosition(b.matrixWorld);
 function aim(bone,end,x,y,z){                                               // turns `bone` so that `end`, which hangs on it, points to a place
  place(bone,at);place(end,tip).sub(at).normalize();reach.set(x,y,z).sub(at).normalize();if(!(tip.lengthSq()>.5&&reach.lengthSq()>.5))return;
  q.setFromUnitVectors(tip,reach);bone.getWorldQuaternion(worldQ).premultiply(q);bone.parent.getWorldQuaternion(parentQ);bone.quaternion.copy(parentQ.invert().multiply(worldQ));bone.updateMatrixWorld(true);
 }
 function limb(upper,lower,end,target,pole){                                 // two bones that reach a place, the joint toward `pole`
  place(upper,at);place(lower,joint);place(end,tip);const a=at.distanceTo(joint),b=joint.distanceTo(tip),far=target.distanceTo(at),d=clamp(far,Math.abs(a-b)+.01,(a+b)*.995);
  reach.copy(target).sub(at).normalize();const along=(a*a-b*b+d*d)/(2*d),out=Math.sqrt(Math.max(0,a*a-along*along));
  side.copy(pole).sub(at);side.addScaledVector(reach,-side.dot(reach)).normalize();goal.copy(at).addScaledVector(reach,d);
  joint.copy(at).addScaledVector(reach,along).addScaledVector(side,out);const gx=goal.x,gy=goal.y,gz=goal.z;aim(upper,lower,joint.x,joint.y,joint.z);aim(lower,end,gx,gy,gz);
 }
 /* The right hand goes out to a place: entry.reach is where, entry.reachK how far it has got, 0 to 1. */
 function reachOut(r,to,k){
  const {bones:B,root}=r.rig,yaw=r.entry.g.rotation.y+root.rotation.y,s=Math.sin(yaw),c=Math.cos(yaw);r.bent||=[];for(const n of ['R_UpperArm','R_Forearm','R_Hand'])r.bent.push([B[n],B[n].quaternion.clone()]);
  place(B.R_Hand,foot).lerp(to,k);place(B.R_UpperArm,knee);knee.x+=-s*.25-c*.22;knee.y-=.7;knee.z+=-c*.25+s*.22;limb(B.R_UpperArm,B.R_Forearm,B.R_Hand,foot,knee);
  const f=B.R_Finger2;if(f){place(f,knee);foot.set(to.x+s*.3,to.y+.02,to.z+c*.3);knee.lerp(foot,k);aim(B.R_Hand,f,knee.x,knee.y,knee.z);}root.updateMatrixWorld(true);
 }
 const knee=new THREE.Vector3(),foot=new THREE.Vector3(),BENT=['Spine','Spine1','L_Thigh','R_Thigh','L_Calf','R_Calf','L_Foot','R_Foot','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm','L_Hand','R_Hand'];
 const FINGERS=['1','11','2','21','3','31','4','41'];
 function inSaddle(r,S){
  const {rig}=r,{bones:B,root}=rig,g=r.entry.g;
  r.hands?.ungesture?.();r.entry.gest=null;if(r.bent){for(const [b,o] of r.bent)b.quaternion.copy(o);r.bent=null;}
  for(const n of ['walk','talk'])rig.action(n)?.setEffectiveWeight(0);rig.action('idle').setEffectiveWeight(1);rig.mixer.update(S.dt);
  r.bent=[];for(const n of BENT)if(B[n])r.bent.push([B[n],B[n].quaternion.clone()]);for(const h of 'LR')for(const f of FINGERS){const b=B[h+'_Finger'+f];if(b)r.bent.push([b,b.quaternion.clone()]);}
  r.saddled=true;r.turn=0;r.speed=0;root.rotation.y=0;g.rotation.y=Math.atan2(S.F.x,S.F.z);g.updateWorldMatrix(true,false);root.updateMatrixWorld(true);
  // the hips come down on the saddle, whatever they are doing in the clip
  place(B.Pelvis,at);goal.copy(S.seat).addScaledVector(S.U,-.045).sub(at);parentInverse.copy(g.matrixWorld).invert();at.setFromMatrixPosition(root.matrixWorld).add(goal).applyMatrix4(parentInverse);root.position.copy(at);root.updateMatrixWorld(true);
  axis.copy(S.X);turnWorld(B.Spine,S.lean*.6+.03);turnWorld(B.Spine1,S.lean*.4-.02);axis.copy(S.F);turnWorld(B.Spine,-S.side);
  for(const k of [1,-1]){const n=k>0?'L':'R',iron=S.iron[k];                   // +x is the left hand of somebody who looks along +z
   foot.copy(iron).addScaledVector(S.U,.115).addScaledVector(S.F,-.115);
   place(B[n+'_Thigh'],knee).addScaledVector(S.F,.9).addScaledVector(S.U,.25).addScaledVector(S.X,k*.42);
   limb(B[n+'_Thigh'],B[n+'_Calf'],B[n+'_Foot'],foot,knee);
   place(B[n+'_Foot'],foot).addScaledVector(S.F,.30).addScaledVector(S.U,-.10).addScaledVector(S.X,k*.07);aim(B[n+'_Foot'],B[n+'_Toe0'],foot.x,foot.y,foot.z);
   place(B[n+'_UpperArm'],knee).addScaledVector(S.U,-.6).addScaledVector(S.F,-.42).addScaledVector(S.X,k*.16);
   limb(B[n+'_UpperArm'],B[n+'_Forearm'],B[n+'_Hand'],S.hand[k],knee);
   const h=B[n+'_Hand'],f=B[n+'_Finger2'];if(f){place(h,foot).addScaledVector(S.F,.30).addScaledVector(S.U,-.07).addScaledVector(S.X,-k*.05);aim(h,f,foot.x,foot.y,foot.z);axis.copy(S.U);for(const m of FINGERS)turnWorld(B[n+'_Finger'+m],-k*1.05);place(f,fist[k]).addScaledVector(S.F,-.02).addScaledVector(S.X,-k*.025);}else place(h,fist[k]);
  }
  if(S.look){axis.set(0,1,0);turnWorld(B.neck_01,S.look*.3);turnWorld(B.Head,S.look*.45);}
  root.updateMatrixWorld(true);return fist;
 }
 async function build(r){
  pending=r;
  try{
   let rig=null;
   if(residents)try{rig=await residents.build(r.entry.def);}catch(error){onError('Resident model unavailable; using the wardrobe body for '+r.entry.def.id,error);}
   if(rig&&(disposed||r.distance>keepRadius)){discard(rig);return;}
   if(!rig){
    const kit=await riderLibrary.kit(r.fit.body);
    // Connected wardrobe factories construct the chosen outfit in build().
    // Native kits still require their asynchronous imported outfit source.
    if(!kit.connectedWardrobe)await riderLibrary.outfitFor(kit,r.fit.outfit);
    if(disposed||r.distance>keepRadius)return;
    rig=riderLibrary.build(kit,r.fit);
   }
   rig.root.name='npc-character-'+r.entry.def.id;rig.root.scale.setScalar(r.fit.scale);
   const idle=rig.action('idle'),talk=rig.action('talk'),walk=rig.action('walk');
   if(!idle||!talk||!walk)throw new Error('NPC requires the existing idle, talk and walk clips');
   for(const a of [idle,talk,walk])a.time=r.phase*a.getClip().duration;
   idle.timeScale=.94+r.phase*.12;rig.setDetail?.(r.distance);
   // Cached clothing promises attach in the next microtask; never reveal a bare intermediary.
   // Their far figure stays in place until then.
   await Promise.resolve();if(spread)await nextUpdate();r.rig=rig;
   if(disposed||r.distance>keepRadius){release(r);return;}
   r.entry.g.add(rig.root);pose(r,.001,false,null);
   r.soles=soleMeshes(rig);groundSoles(r);rig.updateHairMass?.();
   r.shadowMeshes=[];rig.root.traverse(mesh=>{if(mesh.isMesh)r.shadowMeshes.push({mesh,castShadow:mesh.castShadow});});updateShadows(r);
   for(const child of r.fallback)child.visible=false;
   if(r.distant)r.distant.root.visible=false;
  }catch(error){release(r);r.failed=true;onError('NPC character unavailable; keeping original '+r.entry.def.id,error);}
  finally{pending=null;}
 }
 function update(dt,{entries=[],player,ready=false,talkingId=null,gaze=null}={}){
  if(turn){const go=turn;turn=null;go();}
  if(disposed||!player)return;
  dt=clamp(Number.isFinite(dt)?dt:0,0,.25);clock+=dt;
  for(const entry of entries)register(entry);
  let active=0,best=null,furthest=null;
  for(const r of records.values()){
   const p=r.entry.g.position;r.distance=Math.hypot(player.x-p.x,player.z-p.z);
   const moved=Math.hypot(p.x-r.lastX,p.z-r.lastZ);r.lastX=p.x;r.lastZ=p.z;
   // A warp or an external root reset is not a sprint animation.
   const speed=dt>0&&moved<2&&!(r.entry.sit>.01)?moved/dt:0;r.speed+=(speed-r.speed)*(1-Math.exp(-dt*10));
   if(r.distance<keepRadius)r.lastSeen=clock;
   if(r.rig&&r.distance>keepRadius&&clock-r.lastSeen>3)release(r);
   if(r.rig&&r.entry.ride){updateShadows(r);r.rig.setDetail?.(r.distance);active++;r.rig.root.visible=r.entry.g.visible;for(const child of r.fallback)child.visible=false;r.distant?.update(dt,{distance:Infinity,show:false,speed:0});continue;}   // their horse moves them: `ride`
   if(r.rig){
    updateShadows(r);r.rig.setDetail?.(r.distance);active++;if(!furthest||r.distance>furthest.distance)furthest=r;
    r.rig.root.visible=r.entry.g.visible&&r.distance<keepRadius;
    r.elapsed+=dt;const talking=talkingId===r.entry.def.id;
    if(r.distance<keepRadius&&r.elapsed>=(r.entry.gest?0:!talking&&renderDetail(r.rig.root)?.shown===false?1/6:npcUpdateInterval(r.distance,talking))){
     pose(r,Math.min(r.elapsed,.25),talking,player,gaze);r.elapsed=0;
    }
   }else if(ready&&!r.failed&&r!==pending&&r.distance<buildRadius&&(!best||r.distance<best.distance))best=r;
   const nativeVisible=!!r.rig&&r.rig.root.visible;if(r.distant)r.distant.root.position.y=r.entry.ride?.55:-.44*(r.entry.sit||0);   // from far away: up on their horse, or down on a bench
   r.distant?.update(dt,{distance:ready?r.distance:Infinity,show:!nativeVisible,speed:r.speed});
   const missing=!nativeVisible&&!r.entry.ride&&!r.distant?.ready&&(!r.distant||r.distance<r.distant.range);
   // After a warp a person needs a moment to load. Nobody is better than a toy in their place: the
   // plain figure steps in only when their own model has failed, or is taking far too long.
   r.missing=missing?r.missing+dt:0;
   for(const child of r.fallback)child.visible=missing&&(!residents||r.failed||r.missing>STAND_IN);
  }
  distantCharacters?.endFrame();
  if(ready&&!pending&&best){
   if(active>=limit&&furthest&&furthest.distance>best.distance+12){release(furthest);active--;}
   if(active<limit){if(best.away)comeBack(best);else void build(best);}
  }
 }
 /** Somebody whose entry says `ride` sits on a horse: called once a picture, after the horse has moved. */
 function ride(entry,S){const r=records.get(entry);return r?.rig&&entry.ride?inSaddle(r,S):null;}
 /* A company of its own (the riders of a race): the same people's wardrobe, with its own limits, called by whoever leads it. */
 const crew=(options={})=>createNPCCharacters({THREE,riderLibrary,residents,onError,...options});
 return {update,ride,crew,hasModel:id=>{const r=[...records.values()].find(r=>r.entry.def.id===id);return !!(r?.rig||r?.distant?.ready);},get:id=>[...records.values()].find(r=>r.entry.def.id===id)?.rig||null,
  stats:()=>({registered:records.size,active:[...records.values()].filter(r=>r.rig).length,pending:pending?.entry.def.id||null,
   failed:[...records.values()].filter(r=>r.failed).map(r=>r.entry.def.id),distance:distantCharacters?.stats()||null}),
  dispose(){disposed=true;if(turn){const go=turn;turn=null;go();}for(const r of away.splice(0)){discard(r.away.rig);r.away=null;}for(const r of records.values()){release(r);r.distant?.dispose();}records.clear();distantCharacters?.dispose();}};
}
