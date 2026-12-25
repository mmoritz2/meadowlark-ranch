/* The hand inside the puppet: lays a pose over whatever the horse's own clips are doing, and keeps her feet where they
 * were put down. The skeleton, the skin and the clips are the good horses'; nothing here changes a bone's length.
 *
 * A pose is a short list of numbers (see POSE below). Lengths are shares of her height at the withers, so the same
 * pose fits the little one and the grown one; angles are radians, + is nose down, turned to her left, leaning right.
 * Every number is laid over the clip of the moment, so a pose of nothing but zeros is simply that clip. */
/* The same joints on the body that may be sold. It has one bone less in the back and one less at the root of the neck. */
import {jointNamed} from './horse-joints.mjs?v=akhal-4';
const OTHER={spine_02_010:'DEF-spine_01',spine_03_011:'DEF-spine_02',jaw_020:'DEF-jaw',
 clavicle_l_0203:'DEF-scapulaL',upperarm_l_0204:'DEF-humerusL',lowerarm_l_0205:'DEF-radiusL',fingers_02_l_0208:'DEF-fore_hoofL',clavicle_r_0269:'DEF-scapulaR',upperarm_r_0270:'DEF-humerusR',lowerarm_r_0271:'DEF-radiusR',fingers_02_r_0274:'DEF-fore_hoofR',
 upperleg_l_0405:'DEF-femurL',lowerleg_l_0406:'DEF-tibiaL',toes_02_l_0409:'DEF-hind_hoofL',upperleg_r_0474:'DEF-femurR',lowerleg_r_0475:'DEF-tibiaR',toes_02_r_0478:'DEF-hind_hoofR',
 uppereyelid_l_086:'DEF-lid_upperL',lowereyelid_l_089:'DEF-lid_lowerL',uppereyelid_r_092:'DEF-lid_upperR',lowereyelid_r_095:'DEF-lid_lowerR'};
/** Her joint of that name, on either body; null where a body has none. */
export const foalJoint=(bones,name)=>jointNamed(bones,name)||(OTHER[name]?bones.find(b=>b.name===OTHER[name]):null)||null;
const NECK_LOW=['neckOff_01_013','neck_01_014','neck_02_015'],NECK_HIGH=['neck_03_016','neck_04_017','neck_05_018'];
const SPINE=['spine_01_09','spine_02_010','spine_03_011','spine_04_012'],TAIL=['tail_01_0367','tail_02_0368','tail_03_0369','tail_04_0370','tail_05_0371'];
export const FEET=['FL','FR','HL','HR'];
const CHAINS={
 FL:['clavicle_l_0203','upperarm_l_0204','lowerarm_l_0205','hand_l_0206','fingers_01_l_0187','fingers_02_l_0208'],
 FR:['clavicle_r_0269','upperarm_r_0270','lowerarm_r_0271','hand_r_0272','fingers_01_r_0273','fingers_02_r_0274'],
 HL:[null,'upperleg_l_0405','lowerleg_l_0406','foot_l_0407','toes_01_l_0408','toes_02_l_0409'],
 HR:[null,'upperleg_r_0474','lowerleg_r_0475','foot_r_0476','toes_01_r_0477','toes_02_r_0478']};
const LIDS=[['uppereyelid_l_086','lowereyelid_l_089','eye_l_059'],['uppereyelid_r_092','lowereyelid_r_095','eye_r_063']];
/* body: x y z move her, pitch yaw roll turn her about the middle of her back; arch bend twist run through the spine.
   neckLow and neckHigh are the two halves of the neck, head is the head against the world (level 1) or the neck.
   ground: 1 = nothing of her may sink into the ground, she is lifted until it does not. */
const BODY=['x','y','z','pitch','yaw','roll','arch','bend','twist','neckLow','neckHigh','neckYaw','neckRoll','head','headYaw','headRoll','jaw','ears','earsOut','tail','tailSide','lids','ground','sit','breath'];
/* a leg: x y z move the hoof from where it would stand, tip lifts the heel; plant 1 = it stays on its place on the
   ground, 0 = it goes where the body goes; fold lays the leg together under her, reach lays it out in front. */
const LEG=['x','y','z','tip','plant','fold','reach'];
export const POSE=Object.freeze([...BODY,...FEET.flatMap(f=>LEG.map(k=>f+'.'+k))]);
const AT=Object.fromEntries(POSE.map((k,i)=>[k,i]));
export const blankPose=()=>{const a=new Float64Array(POSE.length);for(const f of FEET)a[AT[f+'.plant']]=1;return a;};
/** {y:-.1, FL:{z:.2}, front:{fold:1}} -> the row of numbers. front, hind and legs mean both or all. */
export function pack(o,out=blankPose()){
 for(const [k,v]of Object.entries(o||{})){if(typeof v==='number'){if(AT[k]===undefined)throw Error('No such number in a pose: '+k);out[AT[k]]=v;}
  else for(const f of k==='legs'?FEET:k==='front'?['FL','FR']:k==='hind'?['HL','HR']:[k])for(const [q,w]of Object.entries(v)){const i=AT[f+'.'+q];if(i===undefined)throw Error('No such leg number: '+f+'.'+q);out[i]=w;}}
 return out;
}
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
export function createFoalRig({THREE,frame,inst}){
 const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),find=n=>foalJoint(inst.bones,n),has=n=>!!find(n),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1),ONE=new THREE.Quaternion();
 const joints=[],byName=new Map(),byBone=new Map();
 function joint(name){if(byName.has(name))return byName.get(name);const bone=find(name);if(!bone)throw Error('Foal joint missing: '+name);const j={name,bone,parent:null,p0:V(),q0:Q(),qp:Q(),D:Q(),P:V(),lq:Q(),lp:V(),rest:Q(),index:joints.length};let up=bone.parent;while(up&&!byBone.has(up))up=up.parent;j.parent=up?byBone.get(up):null;byName.set(name,j);byBone.set(bone,j);joints.push(j);return j;}
 const pelvis=joint('pelvis_08'),spine=SPINE.filter(has).map(joint),chest=spine.at(-1),low=NECK_LOW.filter(has).map(joint),high=NECK_HIGH.map(joint),head=joint('head_019'),jaw=joint('jaw_020'),ears=[joint('ear_01_l_051'),joint('ear_01_r_055')],tail=TAIL.map(joint);
 const legs=Object.fromEntries(FEET.map(f=>[f,{name:f,front:f[0]==='F',side:f[1]==='L'?1:-1,top:CHAINS[f][0]&&joint(CHAINS[f][0]),chain:CHAINS[f].slice(1).map(joint),neutral:V(),toe:V(),height:0,reachLength:0,goal:V(),tip:0,error:0,phi:[0,0,0,0]}]));
 const lids=LIDS.map(([u,l,e])=>({upper:find(u),lower:find(l),eye:find(e),axis:V(),gap:0})).filter(l=>l.upper&&l.lower&&l.eye);for(const l of lids){l.uq=Q();l.lq=Q();l.up=V();l.lp=V();}
 const own=inst.animations?.own?.closed?.()||[],closed=new Map(own.filter(c=>c.quaternion).map(c=>[c.bone,Q().fromArray(c.quaternion)])),balls=own.filter(c=>c.back).map(c=>({bone:c.bone,back:V().fromArray(c.back),was:V()}));   // a body that says itself how its lids lie when they are shut
 const inv=new THREE.Matrix4(),m=new THREE.Matrix4(),s1=V(),v1=V(),v2=V(),v3=V(),q1=Q(),q2=Q(),q3=Q(),euler=new THREE.Euler(0,0,0,'YXZ'),turn=(out,pitch,yaw=0,roll=0)=>out.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'));
 let applied=false,size=1;
 function read(){
  frame.updateWorldMatrix(true,false);inv.copy(frame.matrixWorld).invert();
  for(const j of joints){m.multiplyMatrices(inv,j.bone.matrixWorld).decompose(j.p0,j.q0,s1);j.lq.copy(j.bone.quaternion);j.lp.copy(j.bone.position);if(j.parent&&j.parent.bone===j.bone.parent)j.qp.copy(j.parent.q0);else m.multiplyMatrices(inv,j.bone.parent.matrixWorld).decompose(v1,j.qp,s1);}
 }
 // -- measured once, as she stands: where the hooves are, how long the legs, where her skin is lowest
 const samples=[],partHead={},partBody={},muzzle=V();
 function measure(withers){
  size=withers;frame.updateWorldMatrix(true,true);read();const skin=inst.skin,pos=skin.geometry.attributes.position,si=skin.geometry.attributes.skinIndex,sw=skin.geometry.attributes.skinWeight,all=new Float32Array(pos.count*3);skin.skeleton.update();
  for(let i=0;i<pos.count;i++){skin.getVertexPosition(i,v1);v1.applyMatrix4(skin.matrixWorld).applyMatrix4(inv).toArray(all,i*3);}
  for(const L of Object.values(legs)){const f=L.chain[4];let lowest=9;for(let i=0;i<pos.count;i++){if(Math.abs(all[i*3]-f.p0.x)<.06*size&&Math.abs(all[i*3+2]-f.p0.z)<.09*size&&all[i*3+1]<.10*size){if(all[i*3+1]<lowest)lowest=all[i*3+1];}}
   let toe=-9,heel=9;for(let i=0;i<pos.count;i++)if(Math.abs(all[i*3]-f.p0.x)<.06*size&&Math.abs(all[i*3+2]-f.p0.z)<.09*size&&all[i*3+1]<lowest+.012*size){toe=Math.max(toe,all[i*3+2]);heel=Math.min(heel,all[i*3+2]);}
   L.height=f.p0.y-lowest;L.neutral.set(f.p0.x,0,f.p0.z);L.toe.set(0,-L.height,toe-f.p0.z);L.heel=heel-f.p0.z;f.rest.copy(f.q0);L.reachLength=0;for(let i=0;i<4;i++)L.reachLength+=L.chain[i].p0.distanceTo(L.chain[i+1].p0);}
  // both feet of a pair stand level, a little apart, as she would place them herself
  for(const [a,b]of [['FL','FR'],['HL','HR']]){const z=(legs[a].neutral.z+legs[b].neutral.z)/2,x=(Math.abs(legs[a].neutral.x)+Math.abs(legs[b].neutral.x))/2,wide=Math.max(x,.062*size);legs[a].neutral.set(wide,0,z);legs[b].neutral.set(-wide,0,z);}
  // skin that could touch the ground when she lies or rolls: the outermost points in many directions, part by part
  const bones=skin.skeleton.bones,owner=bones.map(b=>{let u=b;while(u&&!byBone.has(u))u=u.parent;return u?byBone.get(u):null;}),groups=new Map();
  for(let i=0;i<pos.count;i++){let best=0,at=0;for(let c=0;c<4;c++)if(sw.getComponent(i,c)>best){best=sw.getComponent(i,c);at=si.getComponent(i,c);}const j=owner[at];if(!j)continue;if(!groups.has(j))groups.set(j,[]);groups.get(j).push(i);}
  for(const [j,list]of groups){const picked=new Set(),n=j===head||j===pelvis||spine.includes(j)?26:12;for(let k=0;k<n;k++){const y=1-2*(k+.5)/n,r=Math.sqrt(1-y*y),a=k*2.39996,dx=r*Math.cos(a),dz=r*Math.sin(a);let best=-1e9,at=-1;for(const i of list){const d=all[i*3]*dx+all[i*3+1]*y+all[i*3+2]*dz;if(d>best){best=d;at=i;}}picked.add(at);}
   for(const i of picked){const inf=[];for(let c=0;c<4;c++){const w=sw.getComponent(i,c);if(w>.02)inf.push({bone:bones[si.getComponent(i,c)],inverse:skin.skeleton.boneInverses[si.getComponent(i,c)],joint:owner[si.getComponent(i,c)],w,p:V().fromBufferAttribute(pos,i).applyMatrix4(skin.bindMatrix)});}samples.push({inf,index:i,part:j.name,heady:HEADY.has(j.name)});}}
  let nose=-1e9;for(const s of samples)if(s.part==='head_019'||s.part==='jaw_020'){const z=all[s.index*3+2]-.25*all[s.index*3+1];if(z>nose&&Math.abs(all[s.index*3])<.05*size){nose=z;muzzle.fromArray(all,s.index*3);muzzle.x=head.p0.x;}}
  for(const l of lids){l.eye.getWorldPosition(v1).applyMatrix4(inv);const out=l.eye.children[0]?l.eye.children[0].getWorldPosition(v2).applyMatrix4(inv).sub(v1).normalize():v2.set(1,0,0);l.axis.crossVectors(out,v3.set(0,1,0)).normalize().applyQuaternion(q1.copy(head.q0).invert());}
  return api;
 }
 const HEADY=new Set(['head_019','jaw_020','ear_01_l_051','ear_01_r_055',...NECK_HIGH]);
 const BACK=new Set(['pelvis_08',...['HL','HR'].flatMap(f=>legs[f].chain.slice(0,1).map(j=>j.name)),...['HL','HR'].map(f=>legs[f].top?.name)]);
 const SHANK=new Set(['HL','HR'].flatMap(f=>legs[f].chain.slice(1).map(j=>j.name)));
 // resting: 0..1, then the lower hind legs lay themselves down and do not carry her
 const lowestOf=(heady,behind=false,resting=0)=>{let min=1e9,at=null;for(const s of samples){if(s.heady!==heady||behind&&!BACK.has(s.part))continue;let y=0,w=0;for(const i of s.inf){if(!i.joint)continue;v1.copy(i.v).sub(i.joint.p0).applyQuaternion(i.joint.D);y+=(i.joint.P.y+v1.y)*i.w;w+=i.w;}y/=w||1;if(resting&&SHANK.has(s.part))y+=resting*.5*size;if(y<min){min=y;at=s;}}(heady?partHead:partBody).name=at?.part;return min;};
 function readSamples(){for(const s of samples)for(const i of s.inf){(i.v||=V()).copy(i.p).applyMatrix4(m.multiplyMatrices(i.bone.matrixWorld,i.inverse)).applyMatrix4(inv);}}
 const under=(j,D)=>{j.D.copy(D);j.P.copy(j.p0).sub(j.parent.p0).applyQuaternion(j.parent.D).add(j.parent.P);return j;};
 // -- how a leg lies folded: where each part points, down and forward, in the frame of her body
 let floorNow=0;const LAID=[0,.052,.042,.052,.044];
 const FOLD={F:[[-.31,.20],[-.20,-.27],[-.12,.436],[.02,-.363],[.02,-.118]],H:[[-.24,.36],[.02,-.385],[.02,.429],[0,.108]],R:[[-.22,.30],[-.17,-.24],[-.11,.44],[-.125,.41],[-.05,.115]]};
 // half way out the knee is lifted, so that the hoof swings through under it and not through the ground
 const MID=[[-.20,.30],[-.10,-.22],[.33,.32],[-.36,.03],[-.12,-.04]],swing=(from,mid,to,t,out)=>{const A=r=>Math.atan2(r[1],-r[0]),a=A(from),near=(x,y)=>{let d=y-x;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return x+d;},b=near(a,A(mid)),c=near(b,A(to)),l=Math.hypot(...from),u=t<.5?t*2:t*2-1,e=u*u*(3-2*u),w=mix(u,e,.35),g=t<.5?mix(a,b,w):mix(b,c,w);out[0]=-Math.cos(g)*l;out[1]=Math.sin(g)*l;return out;},row2=[0,0];
 const pointed=(a,b,y,z,out)=>{v1.copy(b).sub(a);const n=v1.length();v1.divideScalar(n||1);v2.set(v1.x*.6,y,z).normalize();return out.setFromUnitVectors(v1,v2);};
 const seg=[0,1,2,3].map(()=>({y:0,z:0})),J=[0,0,0,0],WEIGHT={F:[.55,1,1.1,.45],H:[.7,1,1,.45]},LOW={F:[-1.0,-1.25,-.12,-.75],H:[-1.1,-.35,-1.45,-.7]},HIGH={F:[.7,.85,2.45,1.5],H:[.85,1.5,.35,1.2]};
 /* One leg, in the plane it swings in: the four joints turn as little as they can, and the way a horse's would. */
 function solveLeg(L,p,pose,ground){
  const c=L.chain,front=L.front,trunk=front?chest:pelvis,k=L.name+'.',plant=pose[AT[k+'plant']],fold=pose[AT[k+'fold']],reach=pose[AT[k+'reach']],kind=front?'F':'H';
  if(L.top)under(L.top,q1.copy(trunk.D).multiply(turn(q2,fold*.10,0,0)));
  under(c[0],trunk.D);const S=c[0].P;
  // the frame the leg hangs in: the world's while it stands, the body's while it does not
  const D0=q1.copy(trunk.D).slerp(ONE,plant);
  // where the hoof is to be
  const tip=L.tip;v3.copy(L.goal);
  const carried=v2.copy(c[4].p0).sub(c[0].p0);carried.x+=pose[AT[k+'x']]*size*L.side;carried.y+=pose[AT[k+'y']]*size;carried.z+=pose[AT[k+'z']]*size;carried.applyQuaternion(trunk.D).add(S);
  v3.lerp(carried,1-plant);let room=1;if(L.floor>-50){const low=plant>0?Math.min(L.goal.y,L.floor+L.height):L.floor+L.height;v3.y=Math.max(v3.y,mix(L.floor+L.height,low,plant));room=clamp((v3.y-L.floor-L.height)/(.11*size));}L.room=room;const G=L.at||=V();G.copy(v3);
  const w=v3.sub(S).applyQuaternion(q2.copy(D0).invert()),base=v2.copy(c[4].p0).sub(c[0].p0);
  const side=clamp(Math.atan2(w.x,Math.max(.12*size,-w.y))-Math.atan2(base.x,-base.y),-.6,.6)*clamp(-w.y/(.18*size));
  let ty=w.y*Math.cos(side)-w.x*Math.sin(side),tz=w.z;
  let full=0;for(let i=0;i<4;i++){seg[i].y=c[i+1].p0.y-c[i].p0.y;seg[i].z=c[i+1].p0.z-c[i].p0.z;full+=Math.hypot(seg[i].y,seg[i].z);}
  const lo=LOW[kind],hi=HIGH[kind];if(!L.most){const len=(b,c,d)=>{let y=0,z=0,a=0;[0,b,c,d].forEach((q,i)=>{a+=q;y+=seg[i].y*Math.cos(a)-seg[i].z*Math.sin(a);z+=seg[i].y*Math.sin(a)+seg[i].z*Math.cos(a);});return Math.hypot(y,z);};let m=0;for(let b=0;b<=6;b++)for(let c=0;c<=6;c++)for(let d=0;d<=6;d++)m=Math.max(m,len(mix(Math.max(-.5,lo[1]),Math.min(.5,hi[1]),b/6),mix(Math.max(-.5,lo[2]),Math.min(.5,hi[2]),c/6),mix(-.4,.4,d/6)));L.most=m;}
  // farther than she can stretch: as far as she can, in that direction
  const wish=Math.hypot(ty,tz),short=wish>L.most*.996?1-L.most*.996/wish:0,ly=ty*short,lz=tz*short;ty-=ly;tz-=lz;
  const by=base.y,bz=base.z,far=Math.hypot(ty,tz),close=clamp(1-far/Math.hypot(by,bz),0,.75),phi=L.phi,W=WEIGHT[kind],bias=front?[-.55*close,-1.15*close,2.7*close,.35*close]:[-1.15*close,1.75*close,-1.9*close,.55*close];
  for(let i=0;i<4;i++)phi[i]=bias[i];
  let ey=0,ez=0;const P=[[0,0],[0,0],[0,0],[0,0],[0,0]];
  for(let it=0;it<18;it++){
   let y=0,z=0,a=0;for(let i=0;i<4;i++){P[i][0]=y;P[i][1]=z;a+=phi[i];const C=Math.cos(a),N=Math.sin(a);y+=seg[i].y*C-seg[i].z*N;z+=seg[i].y*N+seg[i].z*C;}
   ey=ty-y;ez=tz-z;if(it>2&&Math.hypot(ey,ez)<.0008*size)break;
   let aa=1e-5,bb=1e-5,ab=0;const jy=[],jz=[];for(let i=0;i<4;i++){const free=!(phi[i]<=lo[i]+1e-6||phi[i]>=hi[i]-1e-6)||it%3===0?1:0;jy[i]=-(z-P[i][1])*free;jz[i]=(y-P[i][0])*free;aa+=W[i]*jy[i]*jy[i];bb+=W[i]*jz[i]*jz[i];ab+=W[i]*jy[i]*jz[i];}
   const det=Math.max(1e-9,aa*bb-ab*ab),pull=it<9?.35:0;let ry=ey,rz=ez;if(pull)for(let i=0;i<4;i++){const d=(bias[i]-phi[i])*pull;ry-=jy[i]*d;rz-=jz[i]*d;}
   const u=(bb*ry-ab*rz)/det,v=(aa*rz-ab*ry)/det;for(let i=0;i<4;i++){J[i]=W[i]*(jy[i]*u+jz[i]*v)+(pull?(bias[i]-phi[i])*pull:0);phi[i]=clamp(phi[i]+clamp(J[i],-.45,.45),lo[i],hi[i]);}
  }
  // Nearly straight the joints have no say left. Then the whole leg turns until the hoof lies on the line to its goal, and only the length may be missing.
  if(Math.hypot(ey,ez)>.0008*size)for(let k=0;k<3;k++){
   let y=0,z=0,a=0;for(let i=0;i<4;i++){a+=phi[i];y+=seg[i].y*Math.cos(a)-seg[i].z*Math.sin(a);z+=seg[i].y*Math.sin(a)+seg[i].z*Math.cos(a);}
   let d=Math.atan2(tz,-ty)-Math.atan2(z,-y);d=Math.atan2(Math.sin(d),Math.cos(d));phi[0]+=clamp(-d,-.7,.7);const C=Math.cos(-d),N=Math.sin(-d);ey=ty-(y*C-z*N);ez=tz-(y*N+z*C);if(Math.abs(d)<1e-4)break;}
  L.error=Math.hypot(ey+ly,ez+lz);
  let a=0;const A=q2.copy(D0).multiply(q3.setFromAxisAngle(Z,side));const lean=L.lean||=Q();lean.copy(A);
  for(let i=0;i<4;i++){a+=phi[i];(c[i].T||=Q()).copy(lean).multiply(q3.setFromAxisAngle(X,a));}
  (c[4].T||=Q()).copy(D0).multiply(q3.setFromAxisAngle(X,tip+pose[AT[k+'tip']])).multiply(c[4].rest).multiply(q3.copy(c[4].q0).invert());
  if(plant<1)c[4].T.slerp(q2.copy(c[3].T).multiply(turn(q3,.25)),(1-plant)*.8*L.room);
  if(fold>0||reach>0){
   const list=FOLD[kind],off=front?1:0,all=clamp(fold+reach),out=reach/Math.max(1e-6,fold+reach);
   // lying or sitting, hock, fetlock and hoof rest on the grass and do not hang at her side
   const rest=front?0:pose[AT.sit]*(1-over()),at=(L.at||=V()).copy(c[0].P),floor=floorNow;
   for(let i=0;i<5;i++){const next=i<4?c[i+1].p0:v3.copy(c[4].p0).add(L.toe),row=list[Math.min(list.length-1,i+off)],far=front?FOLD.R[Math.min(4,i+1)]:[-.12,.42];swing(row,front?MID[Math.min(4,i+1)]:[mix(row[0],far[0],.5)-.06,mix(row[1],far[1],.5)],far,out,row2);
    if(rest>.001&&i){const long=(L.v||=V()).copy(next).sub(c[i].p0).length(),drop=clamp((floor+LAID[i]*size-at.y)/long,-.62,.30),was=Math.hypot(row2[0],row2[1])||1,y=mix(row2[0]/was,drop,rest);row2[1]=Math.sign(row2[1])*Math.sqrt(Math.max(.05,1-y*y));row2[0]=y;}
    const F=pointed(c[i].p0,next,row2[0],row2[1],L.f||=Q());
    // folded under her on the ground the hind legs lie flat, even while her forehand rises
    const base=q2.copy(trunk.D);if(!front&&pose[AT.sit]>0)base.slerp(ONE,.8*pose[AT.sit]*(1-over()));c[i].T.slerp(base.multiply(F),all);if(rest>.001)at.add((L.v||=V()).copy(next).sub(c[i].p0).applyQuaternion(c[i].T));}
   if(all>.02)for(let i=0;i<5;i++)c[i].T.normalize();
  }
  // No joint snaps over: between lying, reaching and standing a leg takes the time a leg takes.
  const loose=Math.max(1-plant,clamp((fold+reach)*8));L.loose=loose;
  if(L.was&&step>0&&loose>.02){const most=mix(40,15,loose)*step;for(let i=0;i<5;i++){const now=q2.copy(trunk.D).invert().multiply(c[i].T),turned=now.angleTo(L.was[i]);if(turned>most)c[i].T.copy(trunk.D).multiply(q3.copy(L.was[i]).slerp(now,most/turned));}}
  for(let i=0;i<5;i++){if(i)under(c[i],c[i].T);else{c[0].D.copy(c[0].T);}}
 }
 const remember=()=>{for(const f of FEET){const L=legs[f],D=q2.copy((L.front?chest:pelvis).D).invert(),w=L.was||=[Q(),Q(),Q(),Q(),Q()];for(let i=0;i<5;i++)w[i].copy(D).multiply(L.chain[i].T);}};
 // how far she is turned over: 0 on her feet or lying, 1 upside down
 const over=()=>{const t=clamp((.78-(1-2*(chest.D.x**2+chest.D.z**2)))/.6);return t*t*(3-2*t);};
 function trunk(pose,lift){
  const g=k=>pose[AT[k]],mid=v3.copy(pelvis.p0).add(chest.p0).multiplyScalar(.5);mid.y+=.02*size;
  turn(pelvis.D,g('pitch'),g('yaw'),g('roll'));pelvis.P.copy(pelvis.p0).sub(mid).applyQuaternion(pelvis.D).add(mid);pelvis.P.x+=g('x')*size;pelvis.P.y+=g('y')*size+lift;pelvis.P.z+=g('z')*size;
  spine.forEach((j,i)=>{const t=(i+1)/spine.length;under(j,q1.copy(pelvis.D).multiply(turn(q2,g('arch')*t,g('bend')*t,g('twist')*t)));});
  const breath=g('breath');
  // The neck begins from the chest, but gives way to the level of the world, the way a horse carries it.
  const flat=turn(q3,0,Math.atan2(2*(chest.D.w*chest.D.y+chest.D.x*chest.D.z),1-2*(chest.D.y**2+chest.D.x**2)),0),from=(neckBase||=Q()).copy(chest.D);const tilt=clamp((1-2*(chest.D.x**2+chest.D.z**2)-.05)/.6),level=tilt*tilt*(3-2*tilt);from.slerp(flat,.45*level);
  low.forEach((j,i)=>{const t=(i+1)/low.length,b=i===0?.45:t;under(j,q1.copy(chest.D).slerp(from,t).multiply(turn(q2,g('neckLow')*b,g('neckYaw')*.48*t,g('neckRoll')*.4*t)));});
  high.forEach((j,i)=>{const t=(i+1)/3;under(j,q1.copy(from).multiply(turn(q2,g('neckLow')+g('neckHigh')*t,g('neckYaw')*(.48+.52*t),g('neckRoll')*(.4+.6*t))));});
  // the head keeps its own level, wherever the neck goes
  const headBase=(headFrom||=Q()).copy(from);headBase.slerp(flat,.7*level);
  under(head,q1.copy(headBase).multiply(turn(q2,g('head'),g('neckYaw')+g('headYaw'),g('neckRoll')*.8+g('headRoll'))));
  under(jaw,q1.copy(head.D).multiply(turn(q2,g('jaw'),0,0)));
  ears.forEach((j,i)=>{const s=i?-1:1;under(j,q1.copy(head.D).multiply(turn(q2,-g('ears'),0,-s*g('earsOut'))));});
  tail.forEach((j,i)=>{const t=[.45,.75,.95,1.05,1.1][i];under(j,q1.copy(pelvis.D).multiply(turn(q2,g('tail')*t,g('tailSide')*t*.4,g('tailSide')*t)));});
  void breath;
 }
 const muzzleNow=out=>out.copy(muzzle).sub(head.p0).applyQuaternion(head.D).add(head.P);
 /* The muzzle goes to a point: the two halves of the neck and its turn are tried, a little at a time. */
 const REACH=[['neckLow',-.75,1.5],['neckHigh',-.5,.85],['neckYaw',-1.9,1.9],['z',-.06,.09]],mark=V(),here=V();
 function aimAt(pose,point,weight,lift){
  const start=REACH.map(([k])=>pose[AT[k]]),a=Math.atan2(point.x-low[0].P.x,point.z-low[0].P.z);pose[AT.neckYaw]=clamp(a,-1.7,1.7);
  for(let it=0;it<7;it++){trunk(pose,lift);muzzleNow(here);mark.copy(point).sub(here);if(mark.length()<.006*size)break;
   const G=[];for(const [k,lo,hi]of REACH){const i=AT[k],was=pose[i],h=k==='z'?.01:.02;pose[i]=was+h;trunk(pose,lift);muzzleNow(v2);G.push([v2.x-here.x,v2.y-here.y,v2.z-here.z].map(q=>q/h));pose[i]=was;void lo;void hi;}
   // least squares with a little damping, four numbers for three
   const W=[1,.8,1,.02],A=[[0,0,0],[0,0,0],[0,0,0]];for(let r=0;r<3;r++)for(let c=0;c<3;c++){for(let n=0;n<4;n++)A[r][c]+=G[n][r]*G[n][c]*W[n];if(r===c)A[r][c]+=.004*size*size;}
   const b=[mark.x,mark.y,mark.z],det=A[0][0]*(A[1][1]*A[2][2]-A[1][2]*A[2][1])-A[0][1]*(A[1][0]*A[2][2]-A[1][2]*A[2][0])+A[0][2]*(A[1][0]*A[2][1]-A[1][1]*A[2][0]);if(Math.abs(det)<1e-14)break;
   const cof=(p,q)=>{const r=[0,1,2].filter(n=>n!==p),c=[0,1,2].filter(n=>n!==q);return((p+q)%2?-1:1)*(A[r[0]][c[0]]*A[r[1]][c[1]]-A[r[0]][c[1]]*A[r[1]][c[0]]);},x=[0,1,2].map(r=>[0,1,2].reduce((sum,c)=>sum+cof(c,r)*b[c],0)/det);
   REACH.forEach(([k,lo,hi],n)=>{const i=AT[k];pose[i]=clamp(pose[i]+clamp(W[n]*(G[n][0]*x[0]+G[n][1]*x[1]+G[n][2]*x[2]),-.4,.4),lo,hi);});}
  REACH.forEach(([k],n)=>{pose[AT[k]]=mix(start[n],pose[AT[k]],weight);});trunk(pose,lift);api.reached=muzzleNow(here).distanceTo(point);
 }
 let neckBase=null,headFrom=null,sink=0,held=null,gave=0,step=0,pushing=0;
 /** goals: for each foot where its hoof is to stand, in her own frame, and how far the heel is up. */
 function apply(pose,goals,dt=0,aim=null){
  step=dt;floorNow=goals.floor||0;
  for(const f of FEET){const L=legs[f],g=goals[f];L.tip=g.tip||0;L.floor=(goals.floor||0)>-50?g.y:-99;const k=f+'.';v1.set(g.x+pose[AT[k+'x']]*size*L.side,g.y+pose[AT[k+'y']]*size,g.z+pose[AT[k+'z']]*size);const t=L.tip+pose[AT[k+'tip']];
   // a lifted heel turns about the toe
   L.goal.copy(v1).add(v2.copy(L.toe).multiplyScalar(-1).applyAxisAngle(X,t)).add(v2.set(0,0,L.toe.z));}
  trunk(pose,0);let need=0;
  // Feet that stand and cannot reach pull her down to them, never the other way round.
  for(const f of FEET){const L=legs[f],plant=pose[AT[f+'.plant']]*(1-pose[AT[f+'.fold']])*(goals[f].hold??1);if(plant<.05)continue;const j=L.chain[0],par=L.front?chest:pelvis;v1.copy(j.p0).sub(par.p0).applyQuaternion(par.D).add(par.P);v2.copy(L.goal);const dx=v2.x-v1.x,dz=v2.z-v1.z,max=L.reachLength*.992,down=Math.sqrt(Math.max(.01,max*max-dx*dx-dz*dz));need=Math.max(need,(v1.y-v2.y-down)*plant);}
  sink=Math.max(need,dt>0?mix(sink,need,1-Math.exp(-9*dt)):need);let lift=-Math.max(sink,0);
  if(lift)trunk(pose,lift);if(aim&&aim.weight>.001)aimAt(pose,aim.point,aim.weight,lift);for(const f of FEET)solveLeg(legs[f],null,pose);
  const ground=pose[AT.ground];api.touch=0;
  const deepNeck=pose[AT.neckLow]>.30||pose[AT.y]<-.10||ground>.001;if(deepNeck)readSamples();
  // Sitting, her hindquarters rest on the ground, whatever her forelegs do.
  const sit=pose[AT.sit]*(1-over());if(sit>.001){const was=lift;for(let k=0;k<4;k++){const y=lowestOf(false,true)-(goals.floor||0)-.002*size;if(Math.abs(y)<.0015*size)break;lift-=y;trunk(pose,lift);for(const f of ['HL','HR'])solveLeg(legs[f],null,pose);}lift=mix(was,lift,sit);trunk(pose,lift);for(const f of FEET)solveLeg(legs[f],null,pose);}
  if(ground>.001){const floor=goals.floor||0,before=lift;for(let k=0;k<5;k++){const o=over(),y=Math.min(lowestOf(false,false,sit),lowestOf(true)+(1-o)*.6*size)-floor-.002*size;if(y>=-.0015*size)break;lift-=y*ground;trunk(pose,lift);for(const f of FEET)solveLeg(legs[f],null,pose);api.touch=-y;}
   // what lifts her off the ground takes its time, or she would twitch
   let up=lift-before;if(held!==null&&dt>0){const want=clamp((up-held)/Math.max(dt,.045),-2.2*size,1.9*size);pushing+=clamp(want-pushing,-26*size*dt,48*size*dt);up=held+pushing*dt;}else pushing=0;if(Math.abs(up-(lift-before))>1e-5){lift=before+up;trunk(pose,lift);for(const f of FEET)solveLeg(legs[f],null,pose);}held=up;}else held=null;
  // Her head lies on the ground, not in it: the neck gives way.
  {const was=gave,start=pose[AT.neckLow];gave=dt>0?Math.max(0,was-3.4*dt):0;if(gave>0){pose[AT.neckLow]-=gave;trunk(pose,lift);}
   if(deepNeck){const free=1-over();if(free>.01)for(let k=0;k<5;k++){const y=lowestOf(true)-(goals.floor||0)-.004*size;if(y>=-.0005)break;const len=Math.max(.2*size,head.P.distanceTo(low[1].P)),up=clamp(-y/len*1.15,0,.5)*free;pose[AT.neckLow]-=up;trunk(pose,lift);}}
   gave=clamp(start-pose[AT.neckLow],0,1.6);if(gave<.004)gave=0;}
  remember();
  // into the bones
  for(const j of joints){const b=j.bone;q1.copy(j.parent&&j.parent.bone===b.parent?j.parent.D:j.parent?j.parent.D:ONE).multiply(j.qp).invert();b.quaternion.copy(q1.multiply(q2.copy(j.D).multiply(j.q0))).normalize();}
  m.multiplyMatrices(inv,pelvis.bone.parent.matrixWorld).invert();pelvis.bone.position.copy(v1.copy(pelvis.P).applyMatrix4(m));
  const shut=clamp(pose[AT.lids]);for(const b of balls){b.was.copy(b.bone.position);b.bone.position.addScaledVector(b.back,shut);}
  for(const l of lids){l.uq.copy(l.upper.quaternion);l.lq.copy(l.lower.quaternion);if(shut>0&&closed.has(l.upper)){l.upper.quaternion.slerp(closed.get(l.upper),shut);if(closed.has(l.lower))l.lower.quaternion.slerp(closed.get(l.lower),shut);}
   else if(shut>0){const own=q3.setFromAxisAngle(l.axis,-api.lidAngle*.78*shut);l.upper.quaternion.premultiply(own);l.lower.quaternion.premultiply(q3.setFromAxisAngle(l.axis,api.lidAngle*.22*shut));}}
  applied=true;
 }
 /** Before the clips move on, everything is put back the way they left it. */
 function restore(){if(!applied)return;for(const j of joints){j.bone.quaternion.copy(j.lq);j.bone.position.copy(j.lp);}for(const l of lids){l.upper.quaternion.copy(l.uq);l.lower.quaternion.copy(l.lq);}for(const b of balls)b.bone.position.copy(b.was);applied=false;}
 const toeOf=(f,out=V())=>{const L=legs[f];return out.copy(L.toe).applyQuaternion(L.chain[4].D.clone().multiply(L.chain[4].q0).multiply(L.chain[4].rest.clone().invert())).add(L.chain[4].P);};
 const api={toeOf,measure,read,apply,restore,legs,joints,samples,lidAngle:.9,touch:0,get size(){return size;},joint:n=>byName.get(n)||null,/* where things are while she only stands */stands:(n,out=V())=>out.copy(n==='muzzle'?muzzle:byName.get(n).p0),at:(n,out=V())=>out.copy(byName.get(n).P),errors:()=>FEET.map(f=>legs[f].error),muzzleNow,behind:()=>{readSamples();return lowestOf(false,true);},lowest:()=>{readSamples();return {body:lowestOf(false),head:lowestOf(true),bodyPart:partBody.name,headPart:partHead.name};}};
 return api;
}
