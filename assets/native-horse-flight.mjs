/* The legs of a horse in the air. There is no ground up there to walk on: he gathers himself as he leaves it,
 * flies with his forelegs softly folded and his hind legs trailing, all four paddling slowly, and stretches them
 * down again for the landing. Every pose is one the horse already knows, taken from his own jump and gallop. */
const D=Math.PI/180,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const FLIGHT_LEGS=Object.freeze({
 // Seconds into the jump: forelegs folded for flight, both pairs drawn up at the take-off, reaching for the ground.
 fold:[.475,.60],swing:.09,tuck:[.72,.68],reach:[1.10,1.14],
 // Seconds into the gallop: the hind leg at the end of its push.
 trail:[.345,.325],kick:.035,
 // Degrees on top: how much further back the hind leg hangs, and how loose the lower joints are.
 back:[['upperleg',11],['lowerleg',2],['foot',8],['toes_01',27]],forward:[['upperarm',-6],['fingers_01',10]],
 beatHz:.40,riseS:.42,fallS:.30,gatherS:[.24,.42,1.15],landM:2.4});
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
  for(const [bone,track]of jump){if(!track.quaternion&&!track.position)continue;rows.push({bone,jump:track,gallop:gallop?.get(bone)||null,extra:extra.get(bone)||null,q:new THREE.Quaternion(),p:new THREE.Vector3()});}
  if(!rows.length)return null;legs.push({hind,beat,rows,index:side==='l'?0:1});
 }
 const a=new THREE.Quaternion(),b=new THREE.Quaternion(),p=new THREE.Vector3(),q=new THREE.Vector3(),none=new THREE.Quaternion();
 let applied=false,weight=0,aloft=0,phase=0,wanted=false,reach=0,hurry=0;
 function beforePose(){if(!applied)return;for(const leg of legs)for(const r of leg.rows){r.bone.quaternion.copy(r.q);r.bone.position.copy(r.p);}applied=false;}
 /** flying: he is off the ground; altitudeM: how high; landing: he is on his way down; speedMps over the land. */
 function fly({flying=false,altitudeM=0,landing=false,speedMps=0}={},dt=0){
  if(flying&&!wanted&&weight<.02)aloft=0;wanted=!!flying;aloft+=dt;
  weight=wanted?Math.min(1,weight+dt/look.riseS):Math.max(0,weight-dt/look.fallS);
  const near=!wanted||landing?1-smooth(altitudeM/look.landM):0;reach+=(near-reach)*Math.min(1,dt*7);if(!wanted&&weight<=0)reach=0;
  hurry+=(clamp(speedMps/9)-hurry)*Math.min(1,dt*2);phase=(phase+dt*look.beatHz*(1.25-.35*hurry))%1;
 }
 function afterPose(){
  beforePose();const w=smooth(weight);if(w<1e-4)return;const [up,hold,open]=look.gatherS,gather=smooth(aloft/up)*(1-smooth((aloft-hold)/(open-hold))),stretch=smooth(reach);
  for(const leg of legs){
   const beat=Math.sin((phase+leg.beat)*Math.PI*2),lag=Math.sin((phase+leg.beat-.12)*Math.PI*2);let time=look.fold[leg.index]+look.swing*beat;
   if(!leg.hind)time+=(look.tuck[leg.index]-time)*gather;const down=look.reach[leg.index];
   const trail=leg.hind?(1-gather)*(.62+.38*hurry):0,push=look.trail[leg.index]+look.kick*beat,under=leg.hind?look.tuck[1-leg.index]:time;
   for(const r of leg.rows){
    r.q.copy(r.bone.quaternion);r.p.copy(r.bone.position);const t=r.jump;
    if(t.quaternion){a.fromArray(t.quaternion.evaluate(under));if(trail>0&&r.gallop?.quaternion)a.slerp(b.fromArray(r.gallop.quaternion.evaluate(push)),trail);
     if(r.extra)a.multiply(b.copy(none).slerp(r.extra,(leg.hind?trail:1-gather)*(1+.45*lag)));if(stretch>0)a.slerp(b.fromArray(t.quaternion.evaluate(down)),stretch);r.bone.quaternion.slerp(a,w);}
    if(t.position){p.fromArray(t.position.evaluate(under));if(trail>0&&r.gallop?.position)p.lerp(q.fromArray(r.gallop.position.evaluate(push)),trail);if(stretch>0)p.lerp(q.fromArray(t.position.evaluate(down)),stretch);r.bone.position.lerp(p,w);}
   }
  }
  applied=true;
 }
 return {beforePose,afterPose,fly,reset(){beforePose();weight=aloft=reach=0;wanted=false;},get weight(){return weight;},get state(){return {weight,aloftS:aloft,reach,phase};}};
}
