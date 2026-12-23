/* The legs of a horse in the air. There is no ground up there to walk on: he gathers himself as he leaves it,
 * flies with his forelegs softly folded and his hind legs trailing, all four paddling slowly, and comes down with
 * bent forelegs reaching ahead and his hocks under him, which open as the ground comes near. Every pose is one the horse already knows, taken from his own jump and gallop. */
const D=Math.PI/180,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const FLIGHT_LEGS=Object.freeze({
 // Seconds into the jump: forelegs folded for flight, both pairs drawn up at the take-off, reaching for the ground.
 fold:[.475,.60],swing:.09,tuck:[.72,.68],
 // Landing, front and hind, left and right: first drawn under him and reaching, then opened to take the ground.
 reach:[[.965,.915],[.935,.90]],stand:[[1.10,1.07],[1.07,1.04]],standM:[.85,.06],
 // Seconds into the gallop: the hind leg at the end of its push.
 trail:[.345,.325],kick:.035,
 // Degrees on top: how much further back the hind leg hangs, and how loose the lower joints are.
 back:[['upperleg',11],['lowerleg',2],['foot',8],['toes_01',27]],forward:[['upperarm',-6],['fingers_01',10]],
 // Degrees on top while he reaches: the foreleg swings ahead, the hind leg comes under the belly.
 ahead:{upperarm:-17,lowerarm:-5,upperleg:-13,lowerleg:4},
 beatHz:.40,riseS:.42,fallS:.30,gatherS:[.24,.42,1.15],landM:3.2,
 // Radians, minus is nose up: on the way down, and the flare over the last metres, level again as he touches.
 pitch:{climb:-.20,dive:.13,flare:-.16,flareM:[3.4,1.3],levelM:[.45,.03]}});
const LEGS=[['l','clavicle','upperarm',0,0],['r','clavicle','upperarm',0,.42],['l','upperleg','upperleg',1,.55],['r','upperleg','upperleg',1,.97]];
/** beforePose goes ahead of the mixer and afterPose after it, like every other layer on the horse's own clips. */
export function createNativeHorseFlight({THREE,root,clips,look=FLIGHT_LEGS}={}){
 if(!THREE||!root||!clips?.jump||!clips.gallopLeft||!clips.gallopRight)return null;
 root.updateWorldMatrix(true,true);const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert(),bones=new Map();root.traverse(o=>{if(o.isBone)bones.set(o.name,o);});
 const named=(stem,side)=>{for(const [name,bone]of bones)if(new RegExp('^'+stem+'_'+side+'_\\d+$').test(name))return bone;return null;};
 const sampler=(clip,inside)=>{const out=new Map();for(const track of clip.tracks){const dot=track.name.lastIndexOf('.'),name=track.name.slice(0,dot),kind=track.name.slice(dot+1),bone=bones.get(name);if(!bone||!inside.has(bone)||kind==='scale')continue;if(!out.has(bone))out.set(bone,{});out.get(bone)[kind]=track.createInterpolant();}return out;};
 const legs=[];
 for(const [side,top,,hind,beat]of LEGS){
  const head=named(top,side);if(!head)return null;const inside=new Set();head.traverse(o=>{if(o.isBone)inside.add(o);});
  const jump=sampler(clips.jump,inside),gallop=hind?sampler(clips[side==='l'?'gallopLeft':'gallopRight'],inside):null,rows=[];
  const extra=new Map();for(const [stem,degrees]of hind?look.back:look.forward){const bone=named(stem,side);if(!bone)return null;
   // The horse's own side axis, seen from the joint as he stands.
   const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().multiplyMatrices(inverse,bone.matrixWorld)));
   extra.set(bone,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0).applyQuaternion(q.invert()).normalize(),degrees*D));}
  const ahead=new Map();for(const [stem,degrees]of Object.entries(look.ahead)){if(/leg$/.test(stem)!==!!hind)continue;const bone=named(stem,side);if(!bone)return null;
   const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().multiplyMatrices(inverse,bone.matrixWorld)));
   ahead.set(bone,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0).applyQuaternion(q.invert()).normalize(),degrees*D));}
  for(const [bone,track]of jump){if(!track.quaternion&&!track.position)continue;rows.push({bone,jump:track,gallop:gallop?.get(bone)||null,extra:extra.get(bone)||null,ahead:ahead.get(bone)||null,q:new THREE.Quaternion(),p:new THREE.Vector3()});}
  if(!rows.length)return null;legs.push({hind,beat,rows,index:side==='l'?0:1});
 }
 const a=new THREE.Quaternion(),b=new THREE.Quaternion(),p=new THREE.Vector3(),q=new THREE.Vector3(),none=new THREE.Quaternion(),q4=new THREE.Quaternion();
 let applied=false,weight=0,aloft=0,phase=0,wanted=false,reach=0,open=0,hurry=0;
 function beforePose(){if(!applied)return;for(const leg of legs)for(const r of leg.rows){r.bone.quaternion.copy(r.q);r.bone.position.copy(r.p);}applied=false;}
 /** flying: he is off the ground; altitudeM: how high; landing: he is on his way down; speedMps over the land. */
 function fly({flying=false,altitudeM=0,landing=false,speedMps=0}={},dt=0){
  if(flying&&!wanted&&weight<.02)aloft=0;wanted=!!flying;aloft+=dt;
  weight=wanted?Math.min(1,weight+dt/look.riseS):Math.max(0,weight-dt/look.fallS);
  const near=!wanted||landing?1-smooth(altitudeM/look.landM):0;reach+=(near-reach)*Math.min(1,dt*7);if(!wanted&&weight<=0)reach=0;
  const [from,to]=look.standM,firm=!wanted||landing?1-smooth((altitudeM-to)/(from-to)):0;open+=(firm-open)*Math.min(1,dt*9);if(!wanted&&weight<=0)open=0;
  hurry+=(clamp(speedMps/9)-hurry)*Math.min(1,dt*2);phase=(phase+dt*look.beatHz*(1.25-.35*hurry))%1;
 }
 function afterPose(){
  beforePose();const w=smooth(weight);if(w<1e-4)return;const [up,hold,over]=look.gatherS,gather=smooth(aloft/up)*(1-smooth((aloft-hold)/(over-hold))),stretch=smooth(reach),firm=smooth(open);
  for(const leg of legs){
   const beat=Math.sin((phase+leg.beat)*Math.PI*2),lag=Math.sin((phase+leg.beat-.12)*Math.PI*2);let time=look.fold[leg.index]+look.swing*beat;
   if(!leg.hind)time+=(look.tuck[leg.index]-time)*gather;const from=look.reach[leg.hind?1:0][leg.index],down=from+(look.stand[leg.hind?1:0][leg.index]-from)*firm;
   const trail=leg.hind?(1-gather)*(.62+.38*hurry):0,push=look.trail[leg.index]+look.kick*beat,under=leg.hind?look.tuck[1-leg.index]:time;
   for(const r of leg.rows){
    r.q.copy(r.bone.quaternion);r.p.copy(r.bone.position);const t=r.jump;
    if(t.quaternion){a.fromArray(t.quaternion.evaluate(under));if(trail>0&&r.gallop?.quaternion)a.slerp(b.fromArray(r.gallop.quaternion.evaluate(push)),trail);
     if(r.extra)a.multiply(b.copy(none).slerp(r.extra,(leg.hind?trail:1-gather)*(1+.45*lag)));if(stretch>0){b.fromArray(t.quaternion.evaluate(down));if(r.ahead&&firm<1)b.multiply(q4.copy(none).slerp(r.ahead,1-firm));a.slerp(b,stretch);}r.bone.quaternion.slerp(a,w);}
    if(t.position){p.fromArray(t.position.evaluate(under));if(trail>0&&r.gallop?.position)p.lerp(q.fromArray(r.gallop.position.evaluate(push)),trail);if(stretch>0)p.lerp(q.fromArray(t.position.evaluate(down)),stretch);r.bone.position.lerp(p,w);}
   }
  }
  applied=true;
 }
 /** How far his body tips in the air. climb: 1 up, -1 down, 0 level. */
 function pitch(climb=0,altitudeM=0,landing=false){const p=look.pitch,on=landing?1-smooth((altitudeM-p.flareM[1])/(p.flareM[0]-p.flareM[1])):0,level=smooth((altitudeM-p.levelM[1])/(p.levelM[0]-p.levelM[1])),free=climb>0?p.climb*climb:-p.dive*climb;return (free+(p.flare-free)*on)*(landing?level:1);}
 return {beforePose,afterPose,fly,pitch,reset(){beforePose();weight=aloft=reach=open=0;wanted=false;},get weight(){return weight;},get landing(){return smooth(weight)*smooth(reach);},get state(){return {weight,aloftS:aloft,reach,phase};}};
}
