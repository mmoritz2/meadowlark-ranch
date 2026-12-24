/* A horse's own way of standing — the gift of level 45.

   Horses rest one hind leg when they feel safe: the hip on that side sinks, the hock folds and
   only the tip of the hoof touches the ground, while the other three legs carry the weight.

   The pose is worked out once per body shape, in the horse's own rest frame, from the real skin of
   the two hind hooves: the resting toe is set on the ground, the carrying hoof stays exactly where
   it stood. No clip, no joint length and no gait is changed. standLayer() then lays the pose over
   whatever the animation wrote for this frame, softly in when she has stood still for a while and
   quickly out before the first step. A dragon that can sit down sits; every other body simply
   lowers the head. */
const D=Math.PI/180;
const HIND={l:['upperleg_l_0405','lowerleg_l_0406','foot_l_0407','toes_01_l_0408','toes_02_l_0409'],
 r:['upperleg_r_0474','lowerleg_r_0475','foot_r_0476','toes_01_r_0477','toes_02_r_0478']};
const HIPS='hips_0366',NECK=['neckOff_01_013','neck_01_014','neck_02_015','neck_03_016','neck_04_017','neck_05_018'],HEAD='head_019';
export const REST_LEG={hipDeg:-5,toePitchDeg:38,toeForward:.035,neckDeg:7,headDeg:5};

/* -> {deltas:[[boneName,Quaternion]], report} or null for a body without this skeleton */
export function restingLegPose({THREE,root,body}={}){
 if(!THREE||!root||!body?.isSkinnedMesh)return null;
 const need=[HIPS,HEAD,...NECK,...HIND.l,...HIND.r],bones=new Map();
 root.traverse(o=>{if(need.includes(o.name)&&!bones.has(o.name))bones.set(o.name,o);});
 if(bones.size!==need.length)return null;
 // the bones between the root and the named ones, parents first, with their rest transforms
 const list=[],index=new Map();
 const add=o=>{if(index.has(o))return;if(o!==root&&o.parent)add(o.parent);index.set(o,list.length);list.push(o);};
 for(const b of bones.values())add(b);
 for(const side of ['l','r'])bones.get(HIND[side][4]).traverse(o=>{if(o.isBone)add(o);});
 const parent=list.map(o=>o===root?-1:index.get(o.parent)??-1),restQ=list.map(o=>o.quaternion.clone()),q=restQ.map(x=>x.clone()),world=list.map(()=>new THREE.Matrix4());
 const refresh=()=>{for(let i=0;i<list.length;i++){if(list[i]===root){world[i].identity();continue;}world[i].compose(list[i].position,q[i],list[i].scale);if(parent[i]>=0)world[i].premultiply(world[parent[i]]);}};
 const v=new THREE.Vector3(),s=new THREE.Vector3(),turn=i=>{const out=new THREE.Quaternion();world[i].decompose(v,out,s);return out.normalize();};
 refresh();const restTurn=list.map((o,i)=>turn(i)),X=new THREE.Vector3(1,0,0),at=n=>index.get(bones.get(n));
 // turn a bone about an axis of the horse, seen from the horse itself
 const absolute=(i,pitch,roll=0)=>{const w=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,0,roll,'YXZ')).multiply(restTurn[i]);q[i].copy(turn(parent[i]).invert()).multiply(w).normalize();refresh();};
 const relative=(i,angle)=>{const p=turn(parent[i]);q[i].copy(p.clone().invert()).multiply(new THREE.Quaternion().setFromAxisAngle(X,angle)).multiply(p).multiply(restQ[i]).normalize();refresh();};
 // the skin of each hind hoof
 const g=body.geometry.attributes,skel=body.skeleton,toes={};
 for(const side of ['l','r']){const set=new Set();bones.get(HIND[side][4]).traverse(o=>{const k=skel.bones.indexOf(o);if(k>=0)set.add(k);});toes[side]=set;}
 const skin=pt=>{const out=new THREE.Vector3();for(const w of pt)out.addScaledVector(v.copy(w.p).applyMatrix4(world[w.i]),w.w);return out;};
 const hoof={l:[],r:[]},p=new THREE.Vector3();
 for(let i=0;i<g.position.count;i++)for(const side of ['l','r']){
  let share=0,known=true;const pt=[];
  for(let c=0;c<4;c++)if(toes[side].has(g.skinIndex.getComponent(i,c)))share+=g.skinWeight.getComponent(i,c);
  if(share<=.6)continue;
  for(let c=0;c<4;c++){const w=g.skinWeight.getComponent(i,c);if(!(w>0))continue;const k=g.skinIndex.getComponent(i,c);const bi=index.get(skel.bones[k]);if(bi===undefined){known=false;break;}pt.push({i:bi,w,p:p.fromBufferAttribute(g.position,i).clone().applyMatrix4(skel.boneInverses[k])});}
  if(known)hoof[side].push(pt);
 }
 if(hoof.l.length<12||hoof.r.length<12)return null;
 const lowest=side=>{let best=null;for(const pt of hoof[side]){const w=skin(pt);if(!best||w.y<best.y)best=w;}return best;};
 const middle=side=>{const c=new THREE.Vector3();for(const pt of hoof[side])c.add(skin(pt));return c.multiplyScalar(1/hoof[side].length);};
 const front=side=>{let z=-Infinity;for(const pt of hoof[side]){const w=skin(pt);if(w.z>z)z=w.z;}return z;};
 const floorL=lowest('l').y,floorR=lowest('r').y,midR=middle('r'),midL=middle('l'),toeZ=front('l'),size=(v.setFromMatrixPosition(world[at(HIPS)]).y-Math.min(floorL,floorR))/1.3;
 // three joints reach two goals: damped steps from a pose that already folds the right way
 const solve=(side,goal,bias,end)=>{const ids=HIND[side].slice(0,3).map(at),low=[-.9,-.9,-1.2],high=[.9,1.2,.9],a=bias.slice();let lean=0;
  // the thigh hangs straight down from the tilted hip, and leans just enough to keep the hoof on its own track
  const trial=x=>{absolute(ids[0],x[0],lean);relative(ids[1],x[1]);relative(ids[2],x[2]);end();return goal.read();};let error=Infinity;
  for(let n=0;n<3;n++){trial(a);lean+=(goal.x-middle(side).x)/(1.05*size);}
  for(let n=0;n<40;n++){const now=trial(a),r=[goal.y-now[0],goal.z-now[1]];error=Math.hypot(...r);if(error<.0004*size)break;
   const J=a.map((x,k)=>{const b=a.slice();b[k]+=.0006;const t=trial(b);return [(t[0]-now[0])/.0006,(t[1]-now[1])/.0006];});
   let aa=1e-4,bb=1e-4,ab=0;for(const j of J){aa+=j[0]*j[0];bb+=j[1]*j[1];ab+=j[0]*j[1];}const det=Math.max(1e-12,aa*bb-ab*ab),u=(bb*r[0]-ab*r[1])/det,w=(aa*r[1]-ab*r[0])/det;
   for(let k=0;k<3;k++)a[k]=Math.max(low[k],Math.min(high[k],a[k]+Math.max(-.15,Math.min(.15,J[k][0]*u+J[k][1]*w))));}
  trial(a);return error;};
 absolute(at(HIPS),0,REST_LEG.hipDeg*D);
 const toeL=()=>absolute(at(HIND.l[3]),REST_LEG.toePitchDeg*D),flatR=()=>absolute(at(HIND.r[3]),0);
 const resting=solve('l',{x:midL.x,y:floorL,z:toeZ+REST_LEG.toeForward*size,read:()=>{const w=lowest('l');return [w.y,w.z];}},[-.12,.26,-.30],toeL);
 const carrying=solve('r',{x:midR.x,y:floorR,z:midR.z,read:()=>[lowest('r').y,middle('r').z]},[0,0,0],flatR);
 NECK.forEach((n,k)=>absolute(at(n),REST_LEG.neckDeg*D*(k+1)/NECK.length));absolute(at(HEAD),(REST_LEG.neckDeg+REST_LEG.headDeg)*D);
 const deltas=[HIPS,...HIND.l.slice(0,4),...HIND.r.slice(0,4),...NECK,HEAD].map(n=>{const i=at(n);return [n,restQ[i].clone().invert().multiply(q[i]).normalize()];});
 const report={resting,carrying,hipDrop:0,toeLift:lowest('l').y-floorL,heelLift:Math.max(...hoof.l.map(pt=>skin(pt).y))-floorL,hoofs:[hoof.l.length,hoof.r.length],slide:middle('r').distanceTo(midR),toeAside:Math.abs(middle('l').x-midL.x),size};
 const hip=n=>v.setFromMatrixPosition(world[at(n)]).y;report.hipDrop=hip(HIND.r[0])-hip(HIND.l[0]);
 return {deltas,report};
}
/* The head a little lower: for a body with its own skeleton. */
export function lowHeadPose({THREE,root,headBone}={}){
 let b=root?.getObjectByName(headBone)||root?.getObjectByName(THREE?.PropertyBinding?.sanitizeNodeName(headBone||'')||'');if(!b)return null;
 const chain=[];for(let n=0;n<5&&b?.isBone;n++,b=b.parent)chain.push(b);if(chain.length<3)return null;
 root.updateWorldMatrix(true,true);const base=root.getWorldQuaternion(new THREE.Quaternion()).invert(),bend=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),2.4*D);
 return {deltas:chain.map(o=>{const w=base.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));return [o.name,w.clone().invert().multiply(bend).multiply(w).normalize()];}),report:{chain:chain.length}};
}

const smooth=x=>x*x*x*(10+x*(6*x-15));
/* One horse's layer. update() runs after the animation of the frame and before the hair. */
export function standLayer({THREE,root,pose,waitS=2.4,inS=1.6,outS=.28}={}){
 const rows=[];for(const [name,delta] of pose?.deltas||[]){const bone=root.getObjectByName(name);if(bone)rows.push({bone,delta,base:new THREE.Quaternion(),put:null});}
 if(!rows.length)return null;
 let still=0,w=0;const q=new THREE.Quaternion(),none=new THREE.Quaternion();
 const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z&&a.w===b.w;
 // the mixer only writes a joint when its value changes, so what is found there may be our own last pose
 function take(row){if(!row.put||!same(row.bone.quaternion,row.put))row.base.copy(row.bone.quaternion);}
 function release(){for(const row of rows){if(row.put&&same(row.bone.quaternion,row.put))row.bone.quaternion.copy(row.base);row.put=null;}w=0;still=0;}
 function update(dt,standing){
  still=standing?still+dt:0;const before=w;w=Math.max(0,Math.min(1,w+(still>waitS?dt/inS:standing?0:-dt/outS)));
  if(!w){if(before)release();return 0;}
  const k=smooth(w);for(const row of rows){take(row);row.bone.quaternion.copy(row.base).multiply(q.copy(none).slerp(row.delta,k));(row.put||(row.put=new THREE.Quaternion())).copy(row.bone.quaternion);}
  return w;
 }
 return {update,release,get weight(){return w;}};
}
