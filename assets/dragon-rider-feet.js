/* Other people's riders on the horse-shaped dragons keep their feet in the stirrups.
 *
 * The game poses a rider's legs properly only for the player: on a horse nobody notices that a stranger's boot hangs a
 * hand behind the iron. On these dragons the shut wing lies outside the rider's lower leg and is shaped to leave room for a
 * boot in the iron, no more: a boot anywhere else would come through the skin. Only riders near the eye are worked out. */
export function createIronFeet(THREE,{ik,aim,hinge,near=32}){
 const P=[new THREE.Vector3(),new THREE.Vector3()],min=new THREE.Vector3(),max=new THREE.Vector3(),v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),pole=new THREE.Vector3(),toe=new THREE.Vector3(),want=new THREE.Vector3(),F=new THREE.Vector3(),U=new THREE.Vector3(),X=new THREE.Vector3(),q=new THREE.Quaternion();
 function tread(mesh,[from,to],out){                                          // the middle of the iron's flat top, in the world
  min.setScalar(Infinity);max.setScalar(-Infinity);for(let i=from;i<=to;i+=3){mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);min.min(v);max.max(v);}
  out.addVectors(min,max).multiplyScalar(.5);out.y=max.y;return out;
 }
 /** rig: the dragon; rider: what makeRider gave; group: both of them in the world; eye: where the camera is. */
 return function(rig,rider,group,eye){
  const by=rider?.sk?.by,c=rig?.nativeContacts;if(rig?.nativeFantasy?.signature!=='dragon-horse'||!by||!c?.tack||!c.treadRanges||!rig.collectionPieces?.saddle||!rider.g.visible||eye&&eye.distanceToSquared(group.position)>near*near)return false;
  group.updateMatrixWorld(true);group.getWorldQuaternion(q);F.set(0,0,1).applyQuaternion(q);U.set(0,1,0).applyQuaternion(q);X.set(1,0,0).applyQuaternion(q);
  tread(c.tack,c.treadRanges.left,P[0]);tread(c.tack,c.treadRanges.right,P[1]);const swap=v.copy(P[1]).sub(P[0]).dot(X)<0;let done=0;
  for(const s of [1,-1]){
   const S=s>0?'R':'L',at=P[(s>0)!==swap?1:0],thigh=by['thigh'+S],shin=by['shin'+S],foot=by['foot'+S],sole=foot?.userData.soleContact;if(!thigh||!shin||!foot||!sole)continue;
   thigh.getWorldPosition(a);pole.copy(a).addScaledVector(F,.52).addScaledVector(U,.06).addScaledVector(X,s*.36);b.copy(at).addScaledVector(U,.096).addScaledVector(F,-.206).addScaledVector(X,s*.014);ik(thigh,shin,foot,hinge['knee'+S],b,pole);
   want.copy(F).multiplyScalar(Math.cos(.22)).addScaledVector(U,Math.sin(.22)).addScaledVector(X,s*.115);
   for(let j=0;j<2;j++){aim(foot,toe.copy(sole.forward).transformDirection(foot.matrixWorld),want);toe.copy(sole.point).applyMatrix4(foot.matrixWorld);b.setFromMatrixPosition(foot.matrixWorld).add(at).sub(toe);ik(thigh,shin,foot,hinge['knee'+S],b,pole);}
   aim(foot,toe.copy(sole.forward).transformDirection(foot.matrixWorld),want);done++;
  }
  if(done)rider._sync?.();return done>0;
 };
}
