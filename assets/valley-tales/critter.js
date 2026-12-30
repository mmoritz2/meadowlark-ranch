/* A small animal that plays a part in a tale: the real body of one of the pets (assets/features/pet-models.js), but with nobody it belongs to.
   It walks where the tale sends it, sits up and looks round, washes, lies down and sleeps, and carries something in its mouth. */
import {createPoser,poseLegs} from '../pet-pose.mjs?v=pet-pals-1';
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** What its paws do, as pet-pose.mjs wants it. `t` is in seconds. */
export function act(name,k,t){
 if(k<=0)return null;
 if(name==='wash'){const a=Math.sin(t*9),b=Math.sin(t*9+2.2);return {k,hip:-.16,sho:-.10,z:-.02,feet:[[-.05,.17+.05*a,.40+.06*b],[-.05,.17-.05*a,.40-.06*b],[.05,0,.06],[.05,0,.06]],head:.44+.05*Math.sin(t*2.1),curl:.12,tail:-.2,wag:.12*Math.sin(t*1.7)};}
 if(name==='turn'){const a=Math.sin(t*4.4);return {k,hip:-.44,sho:.10,z:-.06,feet:[[-.09,.60+.06*a,.40],[-.09,.60-.06*a,.40],[.10,0,.20],[.10,0,.20]],head:.20,curl:.10,wag:.1*Math.sin(t*2)};}   // sitting up, turning it in its hands
 if(name==='watch'){return {k,hip:-.42,sho:.16,z:-.05,feet:[[0,.34,.16,.6],[0,.34,.16,.6],[.10,0,.20],[.10,0,.20]],head:-.10,turn:.75*Math.sin(t*1.15),wag:.06*Math.sin(t*3)};}
 if(name==='sleep'){const b=Math.sin(t*1.5);return {k,deep:1,hip:-.60+.012*b,sho:-.60+.02*b,feet:[[.05,0,.30],[.05,0,.30],[.16,0,.40],[.16,0,.40]],head:.34,tilt:.12,curl:.10};}
 return null;
}
export async function createCritter(G,key,{scale=1,seed=0}={}){
 const T=G.THREE,W=G.world,I=await G.petModels.realInstance(key);if(!I)throw Error('no '+key);
 const g=new T.Group();g.name='Valley tale | '+key;g.add(I.root);I.root.scale.setScalar(scale);g.userData.collisionIgnore=true;g.traverse(o=>{o.raycast=()=>{};});
 const cfg=poseLegs(I.asset.entry),poser=cfg?createPoser(T,{model:I.model,root:I.root,cfg}):null,w={},head=I.model.getObjectByName('ar_head')||I.root;
 let goal=null,v=0,want=0,doing='',k=0,t=seed,mouth=null,first=true,look=[0,0];const v3=new T.Vector3(),q=new T.Quaternion(),floor=(x,z)=>(C.floor||W.groundH)(x,z);
 /* The foremost point of its face, looked for once as it stands: there it holds what it carries, fixed to the head. */
 function nose(){
  I.root.updateMatrixWorld(true);const m=I.body,p=m.geometry.attributes.position,h=I.dims.h*scale,inv=new T.Matrix4().copy(g.matrixWorld).invert();let best=-9;const at=new T.Vector3();
  for(let i=0;i<p.count;i+=3){m.getVertexPosition(i,v3);v3.applyMatrix4(m.matrixWorld).applyMatrix4(inv);if(v3.y>h*.42&&Math.abs(v3.x)<.12*scale&&v3.z>best){best=v3.z;at.copy(v3);}}
  return at.applyMatrix4(g.matrixWorld);
 }
 const C={key,g,I,heading:0,floor:null,get x(){return g.position.x;},get z(){return g.position.z;},get speed(){return v;},get walking(){return !!goal;},get doing(){return doing;},
  put(x,z,h=C.heading){g.position.set(x,floor(x,z),z);C.heading=h;g.rotation.y=h;goal=null;v=0;return C;},
  /** Along the points, at so many metres a second. `then` is told when the last one is reached. */
  go(points,speed=1,then=null){doing='';goal={p:points.map(o=>[...o]),i:0,speed,then};return C;},
  halt(){if(goal)goal.held=true;},on(){if(goal)goal.held=false;},get held(){return !!goal?.held;},get left(){if(!goal)return 0;let d=0,a=[C.x,C.z];for(let i=goal.i;i<goal.p.length;i++){d+=Math.hypot(goal.p[i][0]-a[0],goal.p[i][1]-a[1]);a=goal.p[i];}return d;},
  stop(){goal=null;return C;},do(name){if(name!==doing){doing=name;}return C;},see(yaw,pitch=0){look=[yaw,pitch];return C;},
  /** Something to carry: a small group whose own origin is where the teeth hold it. */
  carry(o){if(mouth){mouth.removeFromParent();mouth=null;}if(!o)return;const at=nose();head.updateWorldMatrix(true,false);const s=head.getWorldScale(new T.Vector3()).x||1;head.getWorldQuaternion(q);o.position.copy(head.worldToLocal(at));o.quaternion.copy(q.invert().multiply(g.getWorldQuaternion(new T.Quaternion())));o.scale.setScalar(1/s);head.add(o);mouth=o;},
  tick(dt){
   if(!g.visible||!(dt>0))return;t+=dt;want=0;
   if(goal&&!goal.held){const o=goal.p[goal.i],dx=o[0]-C.x,dz=o[1]-C.z,d=Math.hypot(dx,dz),last=goal.i===goal.p.length-1;
    if(d<(last?.05:.22)){if(last){const f=goal.then;goal=null;f?.();}else goal.i++;}
    else{const off=wrap(Math.atan2(dx,dz)-C.heading);C.heading+=off*(1-Math.exp(-dt*7));want=goal.speed*cl(1.2-Math.abs(off)*.8,.12)*(last?cl(.25+d*2):1);
     v+=(want-v)*(1-Math.exp(-dt*6));const m=Math.min(d,v*dt);g.position.x+=Math.sin(C.heading)*m*.4+dx/d*m*.6;g.position.z+=Math.cos(C.heading)*m*.4+dz/d*m*.6;}}
   else v+=(0-v)*(1-Math.exp(-dt*8));
   const y=floor(C.x,C.z);g.position.y+=(y-g.position.y)*(1-Math.exp(-dt*18));g.rotation.y=C.heading;
   // which gait: a walk, and a trot from about a metre a second on
   const m=v/scale,trot=cl((m-1.0)/.7),walk=cl(m/.25)*(1-trot);w.idle=1-Math.max(walk,cl(m/.25)*trot);w.walk=walk;if(I.has('trot'))w.trot=trot;else w.walk=cl(m/.25);
   const sp={};for(const n of['walk','trot'])if(I.has(n))sp[n]=cl(m*I.dur(n)/Math.max(.08,I.stride(n)||.34),.2,3.5);
   poser?.restore();I.update(dt,{w,speed:sp,snap:first});first=false;const still=v<.06;k=cl(k+(doing&&still?dt/.45:-dt/.3));if(!doing&&k<=0)C.was='';if(doing)C.was=doing;
   const Q=C.was&&act(C.was,k*k*(3-2*k),t);if(Q&&poser)poser.apply(Q);else if(look[0]||look[1])I.look(look[0],look[1]);
  },
  dispose(){g.removeFromParent();I.dispose();}};
 g.updateMatrixWorld(true);I.update(0,{w:{idle:1},snap:true});return C;
}
