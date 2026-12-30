/* A small animal that plays a part in a tale: the real body of one of the pets (assets/features/pet-models.js), but with nobody it belongs to.
   It walks where the tale sends it, sits up and looks round, washes, lies down and sleeps, and carries something in its mouth. */
import {createPoser,poseLegs} from '../pet-pose.mjs?v=pet-pals-1';
import {pose as moveOf,MOVE_T} from '../pet-moves.mjs?v=pet-pals-1';
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** A bird has no paws to show: its whole body tips, sinks into the grass, or shakes. In parts of its own height. */
export function birdAct(name,k,t){
 if(name==='nibble'){const w=t*.55%1,p=w<.62?Math.pow(Math.max(0,Math.sin(t*8.2)),.7):0;return {pitch:k*(.16+.62*p),y:0,s:1};}
 if(name==='sleep'||name==='nap')return {pitch:.10*k,y:-.20*k,s:1+.03*k+.008*k*Math.sin(t*1.7)};
 if(name==='wash')return {pitch:k*(.20+.08*Math.sin(t*6)),y:0,s:1+.05*k,yaw:k*.35*Math.sin(t*1.3)};
 return null;
}
/** An animal that brings its own movement for one of these (the hen: tools/yard-birds/rig.py) plays that instead. */
const OWN={nibble:'eat',sniff:'eat',wash:'wash',nap:'sit',sleep:'sit'};
/** What its paws do, as pet-pose.mjs wants it. `t` is in seconds. */
export function act(name,k,t){
 if(k<=0)return null;
 if(name==='wash'){const a=Math.sin(t*9),b=Math.sin(t*9+2.2);return {k,hip:-.16,sho:-.10,z:-.02,feet:[[-.05,.17+.05*a,.40+.06*b],[-.05,.17-.05*a,.40-.06*b],[.05,0,.06],[.05,0,.06]],head:.44+.05*Math.sin(t*2.1),curl:.12,tail:-.2,wag:.12*Math.sin(t*1.7)};}
 if(name==='turn'){const a=Math.sin(t*4.4);return {k,hip:-.44,sho:.10,z:-.06,feet:[[-.09,.60+.06*a,.40],[-.09,.60-.06*a,.40],[.10,0,.20],[.10,0,.20]],head:.20,curl:.10,wag:.1*Math.sin(t*2)};}   // sitting up, turning it in its hands
 if(name==='watch'){return {k,hip:-.42,sho:.16,z:-.05,feet:[[0,.34,.16,.6],[0,.34,.16,.6],[.10,0,.20],[.10,0,.20]],head:-.10,turn:.75*Math.sin(t*1.15),wag:.06*Math.sin(t*3)};}
 if(name==='nibble'){const b=Math.sin(t*7.5);return {k,sho:-.20,hip:-.02,feet:[[.03,0,.10],[.03,0,.02],[0,0,0],[0,0,0]],head:.62+.05*b+.10*Math.sin(t*.9),curl:.08,wag:.10*Math.sin(t*2.6)};}
 if(name==='sniff'){return {k,sho:-.05,head:.16+.06*Math.sin(t*21),tilt:.10*Math.sin(t*2.3)};}   // the same for a rabbit: its nose is near the grass anyway
 if(name==='nap'){const b=Math.sin(t*1.6);return {k,deep:1,hip:-.34+.012*b,sho:-.32+.016*b,head:.10};}
 if(name==='sleep'){const b=Math.sin(t*1.5);return {k,deep:1,hip:-.60+.012*b,sho:-.60+.02*b,feet:[[.05,0,.30],[.05,0,.30],[.16,0,.40],[.16,0,.40]],head:.34,tilt:.12,curl:.10};}
 return null;
}
export async function createCritter(G,key,{scale=1,seed=0,kind='quad'}={}){
 const T=G.THREE,W=G.world,I=await G.petModels.realInstance(key);if(!I)throw Error('no '+key);
 const g=new T.Group();g.name='Valley tale | '+key;g.add(I.root);I.root.scale.setScalar(scale);g.userData.collisionIgnore=true;g.traverse(o=>{o.raycast=()=>{};});
 const cfg=poseLegs(I.asset.entry),poser=cfg?createPoser(T,{model:I.model,root:I.root,cfg}):null,w={},head=I.model.getObjectByName('ar_head')||I.root;
 const clips=[...new Set(Object.values(OWN))].filter(n=>I.has(n));let clip='';
 let goal=null,v=0,want=0,doing='',k=0,t=seed,show=null,mouth=null,first=true,look=[0,0];const v3=new T.Vector3(),q=new T.Quaternion(),floor=(x,z)=>(C.floor||W.groundH)(x,z);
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
  /** One of the pets' own little shows (assets/pet-moves.mjs), once: 'jump', 'twirl', 'fluff', 'flap' … */
  show(name,side=1,sec=0){show={name,side,u:0,T:sec||MOVE_T[name]||2};return C;},get showing(){return show?.name||'';},afloat:false,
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
   if(!I.has('walk')&&I.has('run')){w.run=w.walk;w.idle=1-w.run;w.walk=0;}if(C.afloat){w.idle=1;w.walk=0;if(w.trot)w.trot=0;if(w.run)w.run=0;}if(I.has('swim')){w.swim=C.afloat?1:0;if(C.afloat)w.idle=0;}
   const sp={};for(const n of['walk','trot','run'])if(I.has(n))sp[n]=cl(m*I.dur(n)/Math.max(.08,I.stride(n)||.34),.2,3.5);
   const still=v<.06,own=OWN[doing]&&I.has(OWN[doing])?OWN[doing]:'';for(const n of clips)w[n]=0;let restart;if(own&&still&&!C.afloat){w[own]=1;w.idle=0;if(clip!==own)restart=own;clip=own;}else clip='';
   poser?.restore();I.update(dt,{w,speed:sp,snap:first,restart,fade:clip?.18:.12});first=false;k=cl(k+(doing&&still?dt/.45:-dt/.3));if(!doing&&k<=0)C.was='';if(doing)C.was=doing;
   const e=k*k*(3-2*k),body=I.root;let M=null;if(show){show.u+=dt/show.T;if(show.u>=1)show=null;else M=moveOf(show.name,kind,show.u,show.u*show.T,show.side);}
   if(kind!=='quad'||M){const b=M?.body,q=!M&&kind==='bird'&&C.was&&!clips.length?birdAct(C.was,e,t):null,H=I.dims.h*scale;body.position.y=b?b.y*H*1.6:q?q.y*H:0;body.rotation.set(b?b.pitch:q?q.pitch:0,b?b.yaw:q?q.yaw||0:0,b?b.roll:0);body.scale.setScalar(scale*(b?b.s:q?q.s:1));if(!show&&!q)body.rotation.set(0,0,0);}
   if(M){if(M.Q&&poser)poser.apply(M.Q);return;}
   const Q=kind!=='bird'&&!clips.length&&C.was&&act(C.was,e,t);if(Q&&poser)poser.apply(Q);else if(!clip&&(look[0]||look[1]))I.look(look[0],look[1]);
  },
  dispose(){g.removeFromParent();I.dispose();}};
 g.updateMatrixWorld(true);I.update(0,{w:{idle:1},snap:true});return C;
}
