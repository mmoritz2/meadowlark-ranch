/* The long tail of a proud horse in motion. Standing and walking it hangs as it was groomed; the faster he goes, the
 * further it lifts and streams out behind, and in the air it floats there in a slow wave, clear of the hind legs.
 * The turns come on top of the clip's own swing, joint by joint, and are taken off again before the next one: not every
 * clip moves the tail, and the mixer would otherwise take a lifted tail for the one he was born with. */
const D=Math.PI/180,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const TAIL_STREAM=Object.freeze({
 // Degrees of lift for each step along the tail, from the dock down: at a full gallop, and in flight.
 run:[7,8,8,7,5,3,1,0],air:[11,11,11,10,8,5,2,-1],
 // The wave that runs down it: degrees, turns a second, and how far behind the next step follows.
 wave:{run:[1.6,1.9],air:[3.2,.55],sway:[2.6,.38],lag:.085},
 riseS:.55,fallS:.70});
const STEP=/^(?:dyn_)?(?:bounce_)?tail_(\d+)(?:_(?:left|right|front|back))?_\d+$/;
/** rest: [bone, position, quaternion, scale] of the standing horse, for one who is already moving. */
export function createNativeHorseTail({THREE,root,rest=null,look=TAIL_STREAM}={}){
 if(!THREE||!root)return null;root.updateWorldMatrix(true,true);
 const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert(),rows=[],still=rest?new Map(rest.map(r=>[r[0],r])):null,frames=new Map();
 const stands=o=>{if(o===root)return new THREE.Matrix4();let m=frames.get(o);if(!m){const s=still.get(o);m=stands(o.parent).clone().multiply(new THREE.Matrix4().compose(s?s[1]:o.position,s?s[2]:o.quaternion,s?s[3]:o.scale));frames.set(o,m);}return m;};
 root.traverse(o=>{const step=o.isBone&&STEP.exec(o.name);if(!step)return;const k=Number(step[1])-1;if(k<0||k>=look.run.length)return;
  // The horse's own side and height axes, seen from the joint as he stands.
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(still?stands(o):new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld))).invert();
  rows.push({bone:o,k,side:new THREE.Vector3(1,0,0).applyQuaternion(q).normalize(),up:new THREE.Vector3(0,1,0).applyQuaternion(q).normalize(),mixed:new THREE.Quaternion()});});
 if(rows.length<5)return null;
 const turn=new THREE.Quaternion();let applied=false,ran=0,flown=0,runBeat=0,airBeat=0,swayBeat=0,last={};
 function beforePose(){if(!applied)return;for(const r of rows)r.bone.quaternion.copy(r.mixed);applied=false;}
 const follow=(value,wanted,dt)=>value+(wanted-value)*(1-Math.exp(-dt*3/(wanted>value?look.riseS:look.fallS)));
 /** run: how much of a gallop he is in, 0..1; air: how much he flies, 0..1. Goes after the mixer. */
 function afterPose(dt=0,now={}){
  beforePose();const {run=0,air=0,speedMps=0}=last=now,step=Math.max(0,Math.min(.1,Number(dt)||0)),pace=clamp((Math.abs(speedMps)-2.5)/6.5);
  flown=follow(flown,clamp(air)*(.72+.28*pace),step);ran=follow(ran,(1-clamp(air))*Math.max(clamp(run)*(.55+.45*pace),.16*pace),step);
  runBeat=(runBeat+step*look.wave.run[1])%1;airBeat=(airBeat+step*look.wave.air[1])%1;swayBeat=(swayBeat+step*look.wave.sway[1])%1;
  for(const r of rows)r.mixed.copy(r.bone.quaternion);applied=true;
  const a=smooth(flown),b=smooth(ran);if(a+b<1e-4)return;const lag=look.wave.lag;
  for(const r of rows){const k=r.k,grow=Math.min(1,(k+1)/4),wave=t=>Math.sin((t-k*lag)*Math.PI*2);
   const lift=(look.air[k]+wave(airBeat)*look.wave.air[0]*grow)*a+(look.run[k]+wave(runBeat)*look.wave.run[0]*grow)*b,sway=wave(swayBeat+.2)*look.wave.sway[0]*grow*(a+.5*b);
   r.bone.quaternion.multiply(turn.setFromAxisAngle(r.side,lift*D)).multiply(turn.setFromAxisAngle(r.up,sway*D)).normalize();}
 }
 /** Puts the same turns on once more after the mixer has let go of a clip. */
 const again=()=>afterPose(0,last);
 return {beforePose,afterPose,again,reset(){beforePose();ran=flown=0;},get state(){return {run:ran,air:flown,joints:rows.length};}};
}
