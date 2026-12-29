/* Plays the gestures of rider-gestures.mjs on a rider of the game: in the saddle, on foot, the player and the friends. It also gives the reins to the
 * other hand meanwhile, brings the telephone and the guitar, and turns the whole body in a backflip.
 *   e = {type, t, dur, hold?}: `hold` (0..1 of its time) keeps the pose, for a photograph.
 */
import {GESTURES,createGestures} from './rider-gestures.mjs?v=1';
export {GESTURES};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),soft=k=>k*k*(3-2*k);

/** A small guitar: one body with a waist, a round hole, a neck with frets. Its origin is the hole, the neck looks along +x. */
function buildGuitar(T){
 const g=new T.Group(),wood=new T.MeshStandardMaterial({color:0xb87333,roughness:.34}),side=new T.MeshStandardMaterial({color:0x5e2f16,roughness:.45}),dark=new T.MeshStandardMaterial({color:0x24140c,roughness:.55}),metal=new T.MeshStandardMaterial({color:0xd8d2c4,roughness:.3,metalness:.8});
 const s=new T.Shape();s.moveTo(-.215,0);s.bezierCurveTo(-.215,.125,-.10,.135,-.055,.095);s.bezierCurveTo(-.02,.070,.01,.070,.035,.088);s.bezierCurveTo(.085,.120,.135,.085,.135,0);s.bezierCurveTo(.135,-.085,.085,-.120,.035,-.088);s.bezierCurveTo(.01,-.070,-.02,-.070,-.055,-.095);s.bezierCurveTo(-.10,-.135,-.215,-.125,-.215,0);
 const body=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.062,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:14}),[wood,side]);body.position.z=-.066;g.add(body);
 const add=(geo,mat,x,y,z,ry)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);if(ry)m.rotation.z=ry;g.add(m);return m;};
 add(new T.CircleGeometry(.036,28),dark,.03,0,.0015);add(new T.RingGeometry(.037,.045,32),side,.03,0,.0018);
 add(new T.BoxGeometry(.012,.085,.008),dark,-.115,0,.006);add(new T.BoxGeometry(.40,.040,.016),dark,.285,0,.006);add(new T.BoxGeometry(.36,.034,.018),side,.265,0,-.010);
 for(let i=0;i<11;i++)add(new T.BoxGeometry(.0018,.040,.0022),metal,.470-(1-Math.pow(2,-i/12))*.62,0,.0145);
 add(new T.BoxGeometry(.105,.058,.014),side,.530,0,.000);for(const y of [-1,1])for(let i=0;i<3;i++)add(new T.CylinderGeometry(.0045,.0045,.018,8),metal,.500+i*.028,y*.035,.000);
 const strings=[];for(let i=0;i<6;i++){const y=-.0135+i*.0054,m=add(new T.CylinderGeometry(.0006+.0002*(5-i),.0006+.0002*(5-i),.595,5),metal,.183,y,.0175,Math.PI/2);strings.push(m);}
 g.userData.strings=strings;g.name='guitar';g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}
/** A telephone, the lens looking at the rider: origin in the palm, +y up along it, +z its glass. */
function buildPhone(T){
 const g=new T.Group(),s=new T.Shape(),w=.036,h=.076,r=.010;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
 const body=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.006,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2,curveSegments:6}),new T.MeshStandardMaterial({color:0x6f8fa8,roughness:.3,metalness:.35}));body.position.z=-.007;g.add(body);
 const glass=new T.Mesh(new T.PlaneGeometry(.066,.146),new T.MeshStandardMaterial({color:0x0b1016,roughness:.12,emissive:0x9fc4dd,emissiveIntensity:.35}));glass.position.z=.0006;g.add(glass);
 const eye=new T.Mesh(new T.CylinderGeometry(.007,.007,.003,16),new T.MeshStandardMaterial({color:0x10161c,roughness:.15}));eye.rotation.x=Math.PI/2;eye.position.set(-.02,.055,-.0095);g.add(eye);
 g.name='telephone';g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}

export function createGesturePlayer(THREE){
 const T=THREE,G=createGestures(T),v=()=>new T.Vector3(),a=v(),b=v(),home=v(),q=new T.Quaternion(),q2=new T.Quaternion(),m=new T.Matrix4(),x=v(),y=v(),z=v(),eul=new T.Euler();
 const known=id=>Object.hasOwn(GESTURES,id);
 /** the gesture for this seat: a hug goes round the horse's neck from the saddle */
 const variant=(id,seat)=>seat&&known(id+'seat')?id+'seat':id;
 const timeOf=e=>e.hold!=null?e.hold*GESTURES[e.type].dur:e.t;
 const worldQ=(rig,name)=>rig.bones[name].getWorldQuaternion(q).multiply(q2.copy(G.restOf(rig)[name].q).invert());
 function props(R,g,k,t){
  const rig=R.rig,want=k>.35?g?.prop:null;
  for(const [name,make] of [['guitar',buildGuitar],['phone',buildPhone]]){
   const have=R['_'+name];if(want!==name){if(have)have.visible=false;continue;}
   const o=have||(R['_'+name]=make(T));if(!o.parent)rig.root.add(o);o.visible=true;
   if(name==='phone'){   // upright in the hand, its glass to the face
    rig.bones.hand_l.getWorldPosition(a);rig.bones.middle_01_l.getWorldPosition(b);y.copy(b).sub(a).normalize();a.lerp(b,1.18);rig.bones.Head.getWorldPosition(b);z.copy(b).sub(a);z.addScaledVector(y,-z.dot(y)).normalize();x.crossVectors(y,z);q.setFromRotationMatrix(m.makeBasis(x,y,z));a.addScaledVector(z,.030);
   }else{   // on the belly, the neck up to the left hand
    worldQ(rig,'spine_03');rig.bones.spine_03.getWorldPosition(a);a.add(b.set(-.045,-.150,.158).applyQuaternion(q));q2.setFromEuler(eul.set(-.08,-.16,.26));q.multiply(q2);
    const s=Math.sin(t*44)*.0009;for(const l of o.userData.strings)l.position.z=.0175+s;
   }
   o.parent.worldToLocal(a);o.position.copy(a);o.quaternion.copy(o.parent.getWorldQuaternion(q2).invert().multiply(q));const sc=o.parent.getWorldScale(x).x||1;o.scale.setScalar(1/sc);
  }
 }
 /** The reins while a hand is away: into the other hand, or down on the neck if both are. mount: the horse's group. */
 function reins(R,hands,mount){
  if(!hands||!mount||!R.handL||!R.handR){R.holds=null;return;}
  const h=R.holds||(R.holds={left:null,right:null}),left=R.handL,right=R.handR,both=Math.min(hands.r,hands.l);   // the game's "left" rein runs to the hand on the horse's -x side: her right hand
  mount.getWorldQuaternion(q);
  for(const [side,own,other,k] of [['left',left,right,hands.r],['right',right,left,hands.l]]){
   if(!(k>.004)){h[side]=null;continue;}
   const to=h[side]||(h[side]=v()),e=soft(clamp(k*1.6));own.getWorldPosition(home);other.getWorldPosition(a);a.lerp(home,.16);b.copy(home).add(x.set(0,-.125,.05).applyQuaternion(q));
   to.copy(home).lerp(a.lerp(b,soft(clamp(both*1.6))),e);
  }
 }
 /** One frame of gesture `e` on rider R, whose own pose has just been made. seat: sits on a horse. */
 function pose(R,e,{seat=false,mount=null}={}){
  const rig=R?.rig;if(!rig?.bones||!known(e?.type))return false;const id=variant(e.type,seat),g=GESTURES[id],t=e.hold!=null?e.hold*g.dur:Math.min(e.t*g.dur/(e.dur||g.dur),g.dur);
  const hands=G.apply(rig,id,t);if(!hands)return false;
  if(id==='backflip'&&!seat)flip(R,t/g.dur);
  props(R,g,Math.max(hands.r,hands.l),t);reins(R,seat?hands:null,mount);rig.updateHairMass?.();return true;
 }
 const TUCK=['thigh_l','thigh_r'],SHIN=['calf_l','calf_r'];
 function flip(R,p){
  const k=clamp((p-.20)/.58),up=Math.sin(Math.PI*k),turn=soft(k)*Math.PI*2,tuck=Math.sin(Math.PI*clamp((p-.24)/.50))**.7||0,crouch=Math.sin(Math.PI*clamp(p/.20))*.10+Math.sin(Math.PI*clamp((p-.78)/.22))*.10,rig=R.rig,b0=rig.bones;
  rig._legs=[...TUCK,...SHIN].map(n=>[b0[n],b0[n].quaternion.clone()]);const undo=rig.ungesture;rig.ungesture=()=>{undo?.();for(const [bone,o] of rig._legs||[])bone.quaternion.copy(o);rig._legs=null;R.g.rotation.x=0;rig.ungesture=undo;};
  const bend=(name,by)=>{const bone=b0[name];rig.root.getWorldQuaternion(q);x.set(1,0,0).applyQuaternion(q);bone.getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(x,by));bone.parent.getWorldQuaternion(q).invert();bone.quaternion.copy(q.multiply(q2));bone.updateWorldMatrix(false,true);};
  const th=-(tuck*1.75+crouch*5),sh=tuck*1.95+crouch*8;for(const n of TUCK)bend(n,th);for(const n of SHIN)bend(n,sh);
  R.g.position.y+=up*.98-crouch;R.g.rotation.x=-turn;R.g.updateMatrixWorld(true);
 }
 function clear(R){if(!R)return;R.holds=null;R.rig?.ungesture?.();for(const k of ['_guitar','_phone'])if(R[k])R[k].visible=false;}
 return {pose,clear,known,variant,timeOf,GESTURES};
}
