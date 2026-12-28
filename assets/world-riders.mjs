/* Everybody else in the saddle: Mia and Theo, the riders on the lanes, friends from the club. They used to sit like
   dolls with their legs inside the horse and nothing in their hands. Near you they now sit as you do: feet in the
   irons, a calm pair of hands, reins to the bit, up and down at the trot, and they turn their head when you come by.
   Far away they keep the still pose; it costs nothing and nobody can see the difference. */
export const HAND={x:.105,y:.150,z:.272};                    // where the fists are, from the seat (metres, measured on the player's rider)
export const NEAR=26,REIN_NEAR=16;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* How far they turn their head to somebody at (dx,dz) when they look along `heading`: not at all behind them. */
export function glance(dx,dz,heading,reach=9){
 const d=Math.hypot(dx,dz);if(d>reach||d<.3)return 0;
 const a=turn(Math.atan2(dx,dz)-heading);if(Math.abs(a)>2.1)return 0;
 return clamp(a,-1.15,1.15)*clamp((reach-d)/2.5,0,1);
}
export function createWorldRiders({THREE,camera,ikChain,boneAim,riderLegs,elbow,ribbon,seat:sampleSeat,look=()=>null}){
 const V=()=>new THREE.Vector3(),F=V(),U=V(),X=V(),q=new THREE.Quaternion(),v=V(),hand=V(),pole=V(),shoulder=V(),mid=V(),at=V();
 const leather=new THREE.MeshStandardMaterial({color:0x4a2a16,roughness:.82,metalness:0,side:THREE.DoubleSide});leather.name='World rider reins';
 /* The four places the tack knows: two treads, two ends of the bit. Only the bones that carry them are asked. */
 function contacts(rig){
  if(rig.worldContacts)return rig.worldContacts;
  const c=rig.nativeContacts,tack=c?.tack,si=tack?.geometry?.attributes.skinIndex,sw=tack?.geometry?.attributes.skinWeight;if(!c?.treadRanges||!c.bitRanges||!si)return rig.worldContacts=null;
  const bones=new Set(),list=[c.treadRanges.left,c.treadRanges.right,c.bitRanges.left,c.bitRanges.right];
  for(const [a,b] of list)for(let i=a;i<=b;i++)for(let k=0;k<4;k++)if(sw.getComponent(i,k)>.01)bones.add(tack.skeleton.bones[si.getComponent(i,k)]);
  const mean=([a,b],out)=>{out.set(0,0,0);for(let i=a;i<=b;i++){tack.getVertexPosition(i,v);out.add(v.applyMatrix4(tack.matrixWorld));}return out.multiplyScalar(1/(b-a+1));};
  const o={treadL:V(),treadR:V(),bitL:V(),bitR:V(),rest:null,read(){for(const b of bones)b.updateWorldMatrix(true,false);mean(list[0],o.treadL);mean(list[1],o.treadR);mean(list[2],o.bitL);mean(list[3],o.bitR);}};
  o.stir={L:{getWorldPosition:p=>p.copy(o.treadL)},R:{getWorldPosition:p=>p.copy(o.treadR)}};
  return rig.worldContacts=o;
 }
 function reins(ent,mount){
  if(ent.worldReins)return ent.worldReins;
  const group=new THREE.Group();group.name='World rider reins';mount.add(group);
  const one=n=>{const r=ribbon(THREE,group,leather,n,.017,16);r.mesh.castShadow=false;r.mesh.receiveShadow=false;r.mesh.frustumCulled=true;return r;};
  return ent.worldReins={group,left:one('left rein'),right:one('right rein')};
 }
 function still(ent){
  const R=ent.rider;if(ent.worldReins)ent.worldReins.group.visible=false;if(R._world&&ent.rig)ent.rig.reinsHeld=false;
  if(R._world){R._world=null;R._ik=false;R.pose.rise=R.pose.lean=R.pose.side=R.pose.head=0;R._apply();}
 }
 /* ent {rig,rider,parts,bareback}: the horse has just been moved and the seat has its place. */
 function pose(ent,speed=0,dt=1/60){
  const {rig,rider:R}=ent,mount=ent.parts?.group;
  if(!rig||!mount||!R?.sk||!R._sync||!R.g?.visible)return false;
  mount.updateWorldMatrix(true,false);at.setFromMatrixPosition(mount.matrixWorld);
  const away=at.distanceTo(camera.position),c=away<NEAR&&rig.profile?.nativeKind==='horse'&&!ent.bareback&&(rig.collectionPieces?.saddle||rig.saddle)?contacts(rig):null;
  if(!c||rig.nativeActionSeatActive){still(ent);return false;}
  const W=R._world||={look:0,skip:0};
  if(away>12&&W.set&&(W.skip^=1))return true;                                // every second picture is enough from there
  c.read();
  const s=sampleSeat({gait:rig.heroMotion?.state?.gait||'stand',phase:rig.phase||0,speed,turn:0,yawRate:0,western:false,bareback:false}),trot=rig.heroMotion?.mode==='trot'&&speed>.3;
  mount.getWorldQuaternion(q);F.set(0,0,1).applyQuaternion(q);U.set(0,1,0).applyQuaternion(q);X.set(1,0,0).applyQuaternion(q);
  const to=look(ent),want=to?glance(to.x-at.x,to.z-at.z,Math.atan2(F.x,F.z)):0;W.look+=(want-W.look)*(1-Math.exp(-dt*4));
  W.post=(W.post||0)+((trot?1:0)-(W.post||0))*(1-Math.exp(-dt*4));
  R.pose.rise=W.post*(s.postRise||0);R.pose.lean=(s.lean||0)+W.post*(s.postLean||0);R.pose.side=s.side||0;R.pose.head=W.look;
  R._ik=true;R._rest();R._seat(R.pose.lean,R.pose.side,R.pose.head,R.pose.rise,0);
  R.g.updateWorldMatrix(true,false);R.fitG.updateMatrixWorld(true);
  riderLegs(R,F,U,X,0,c.stir,true);
  /* Hands: low and quiet, following the mouth a little. */
  const B=R.sk.by,k=R.g.scale.x||1,grow=mount.scale.x||1;
  mid.copy(c.bitL).add(c.bitR).multiplyScalar(.5);mount.worldToLocal(mid);if(!c.rest)c.rest=mid.clone();else c.rest.lerp(mid,.02);mid.sub(c.rest).multiplyScalar(.17);
  for(const side of [1,-1]){
   const S=side>0?'R':'L',arm=B['arm'+S];
   hand.set(side*HAND.x*k,HAND.y*k,HAND.z*k).add(R.g.position).add(mid);mount.localToWorld(hand);
   arm.getWorldPosition(shoulder);pole.copy(shoulder).addScaledVector(U,-.36).addScaledVector(F,-.28).addScaledVector(X,side*.10);
   ikChain(arm,B['fore'+S],B['hand'+S],elbow(S),hand,pole);
  }
  R._sync();W.set=true;
  if(rig.reinsHeld!==away<REIN_NEAR)rig.reinsHeld=away<REIN_NEAR;              // the pair that lies on the neck is put away while these are in the hands
  if(away<REIN_NEAR){R.fitG.updateMatrixWorld(true);hold(ent,mount,grow,[[c.bitL,R.handL.getWorldPosition(V())],[c.bitR,R.handR.getWorldPosition(V())]]);}
  else if(ent.worldReins)ent.worldReins.group.visible=false;
  return true;
 }
 /* Two reins from the bit to the fists: [[end of the bit, fist], …] in the world. */
 function hold(ent,mount,grow,pairs){
  const r=reins(ent,mount);r.group.visible=true;
  for(const [i,[bit,fist]] of pairs.entries()){
   const strap=i?r.right:r.left,from=mount.worldToLocal(bit.clone()),end=mount.worldToLocal(fist),sign=Math.sign(end.x)||1,knots=[from];
   for(const [t,out,sag] of [[.3,.115,.02],[.55,.165,.035],[.8,.135,.02]]){const p=from.clone().lerp(end,t);p.x=sign*Math.max(Math.abs(p.x),out/grow);p.y-=sag;knots.push(p);}
   knots.push(end);strap.update(knots,v.set(sign,.12,0).normalize());strap.mesh.geometry.computeBoundingSphere();strap.mesh.visible=true;   // a horse that is still being dressed puts away whatever hangs on it
  }
 }
 /* Somebody from the valley in the saddle (npc-characters.js `ride`): they have a body of their own, so this only says where
    the seat, the irons and the hands are and how the horse moves them, and gives them the reins. Same rules as above. */
 const S={seat:V(),F:V(),U:V(),X:V(),iron:{1:V(),[-1]:V()},hand:{1:V(),[-1]:V()},lean:0,side:0,look:0,dt:0};
 function carry(ent,speed,dt,body){
  const {rig}=ent,mount=ent.parts?.group;if(!rig||!mount||!ent.rider?.g)return false;
  mount.updateWorldMatrix(true,false);at.setFromMatrixPosition(mount.matrixWorld);const c=contacts(rig);if(!c)return false;c.read();
  const W=ent.carried||={post:0,look:0},s=sampleSeat({gait:rig.heroMotion?.state?.gait||'stand',phase:rig.phase||0,speed,turn:0,yawRate:0,western:false,bareback:false}),trot=rig.heroMotion?.mode==='trot'&&speed>.3,grow=mount.scale.x||1;
  mount.getWorldQuaternion(q);S.F.set(0,0,1).applyQuaternion(q);S.U.set(0,1,0).applyQuaternion(q);S.X.set(1,0,0).applyQuaternion(q);
  W.post+=((trot?1:0)-W.post)*(1-Math.exp(-dt*4));const to=look(ent),want=to?glance(to.x-at.x,to.z-at.z,Math.atan2(S.F.x,S.F.z)):0;W.look+=(want-W.look)*(1-Math.exp(-dt*4));
  S.lean=(s.lean||0)+W.post*(s.postLean||0);S.side=s.side||0;S.look=W.look;S.dt=dt;
  S.seat.copy(ent.rider.g.position);mount.localToWorld(S.seat);S.seat.addScaledVector(S.U,W.post*(s.postRise||0));
  // which iron hangs on which side is asked of the place, not of the name
  mount.worldToLocal(hand.copy(c.treadL));const left=hand.x>0?1:-1;S.iron[left].copy(c.treadL);S.iron[-left].copy(c.treadR);
  mid.copy(c.bitL).add(c.bitR).multiplyScalar(.5);mount.worldToLocal(mid);if(!c.rest)c.rest=mid.clone();else c.rest.lerp(mid,.02);mid.sub(c.rest).multiplyScalar(.17);mid.applyQuaternion(q);
  for(const side of [1,-1])S.hand[side].copy(S.seat).add(mid).addScaledVector(S.X,side*HAND.x).addScaledVector(S.U,HAND.y+.02).addScaledVector(S.F,HAND.z+.05);
  const fists=body(S);if(!fists)return false;
  const near=at.distanceTo(camera.position)<REIN_NEAR;if(rig.reinsHeld!==near)rig.reinsHeld=near;
  if(near){mount.worldToLocal(hand.copy(c.bitL));const b=hand.x>0?1:-1;hold(ent,mount,grow,[[c.bitL,fists[b].clone()],[c.bitR,fists[-b].clone()]]);}else if(ent.worldReins)ent.worldReins.group.visible=false;
  return true;
 }
 function drop(ent){const r=ent.worldReins;if(!r)return;r.group.removeFromParent();r.left.mesh.geometry.dispose();r.right.mesh.geometry.dispose();ent.worldReins=null;}
 return {pose,carry,still,drop};
}
