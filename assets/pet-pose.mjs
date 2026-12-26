/* A real pet's body put into a pose: sitting, lying, giving a paw, bowing, rolling over. The pose says where the hips and
   the shoulders go and where each paw stands; the legs bend by themselves to reach (a two-bone solve), so paws that stay
   on the grass really stay there. It is laid over whatever clip is playing and taken off again before the next frame.
   Everything is in leg lengths of the animal itself (how high its hips and shoulders are as it stands), so one pose fits a corgi and a goat.

   Q = { k: 0..1 how much of the pose,
         hip, sho: how far the hips and the shoulders go up (negative: down), z: forward,
         feet: [fl, fr, hl, hr] each [outwards, up, forward, paw hanging] from where it stands, free: 0..1 paws go with the body instead of the ground,
         head: + nose down, turn: head to its left, tilt: head to the side, curl: back rounded,
         wag: tail swing, tail: tail up } */
const norm=s=>String(s||'').toLowerCase().replace(/^.*[|:]/,'').replace(/[^a-z0-9]/g,'');
const AUTORIG={legs:{fl:['ar_shoulderL','ar_elbowL','ar_wristL'],fr:['ar_shoulderR','ar_elbowR','ar_wristR'],hl:['ar_hipL','ar_kneeL','ar_hockL'],hr:['ar_hipR','ar_kneeR','ar_hockR']},body:'ar_hips',spine:['ar_spine','ar_chest'],neck:['ar_neck'],head:'ar_head',tail:['ar_tail1','ar_tail2','ar_tail3']};
/* bodies that walk by clips of their own, and so have no "boneGait" that names their legs */
const LEGS={'lamb.glb':AUTORIG,'raccoon.glb':AUTORIG,'snowhare.glb':AUTORIG,
 'mossfawn.glb':{legs:{fl:['bip001_l_upperarm','bip001_l_forearm','bip001_l_hand'],fr:['bip001_r_upperarm','bip001_r_forearm','bip001_r_hand'],hl:['bip001_l_thigh','bip001_l_calf','bip001_l_horselink'],hr:['bip001_r_thigh','bip001_r_calf','bip001_r_horselink']},body:'bip001_pelvis',spine:['bip001_spine1','bip001_spine2'],neck:['bip001_neck'],head:'bip001_head',tail:[]},
 'emberling.glb':{legs:{fl:['DEF-upper_arm.L','DEF-forearm.L','DEF-forearm.L.002'],fr:['DEF-upper_arm.R','DEF-forearm.R','DEF-forearm.R.002'],hl:['DEF-thigh.L','DEF-shin.L','DEF-foot.L'],hr:['DEF-thigh.R','DEF-shin.R','DEF-foot.R']},body:'DEF-Spine',spine:['DEF-Spine.002','DEF-Spine.003'],neck:['DEF-neck.001'],head:'DEF-neck.004',tail:['DEF-tail','DEF-tail.003','DEF-tail.006']}};
export const poseLegs=e=>(e&&((e.boneGait&&e.boneGait.legs&&e.boneGait)||LEGS[e.file]))||null;
export function createPoser(THREE,{model,root,cfg}){
 const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);});
 const B=n=>{if(!n)return null;const k=norm(n);let best=null,bl=1e9;for(const b of bones){if(b.name===n)return b;const m=norm(b.name);if(m===k)return b;if(k&&m.startsWith(k)&&m.length<bl){best=b;bl=m.length;}}return best;};
 const list=v=>[].concat(v||[]).map(B).filter(Boolean),V=()=>new THREE.Vector3(),Qt=()=>new THREE.Quaternion();
 const legs=['fl','fr','hl','hr'].map((id,i)=>{const ch=[].concat(cfg.legs[id]).map(B),n=ch.length;return{i,A:ch[n-3],K:ch[n-2],E:ch[n-1],base:V(),t:V(),sgn:0};});
 if(legs.some(l=>!l.A||!l.K||!l.E))return null;
 let body=B(cfg.body);if(!body){const anc=b=>{const a=[];for(let p=b.parent;p&&p.isBone;p=p.parent)a.push(p);return a;},sets=legs.map(l=>anc(l.A));body=sets[0].find(b=>sets.every(x=>x.includes(b)))||null;}
 if(!body)return null;
 const spine=list(cfg.spine).filter(b=>b!==body),neck=list(cfg.neck),head=B(cfg.head),tail=list(cfg.tail),touched=[...new Set([body,...spine,...neck,head,...tail,...legs.flatMap(l=>[l.A,l.K,l.E])].filter(Boolean))];
 const clean=touched.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone()}));let dirty=false,L=0;
 const a=V(),b=V(),c=V(),u1=V(),u2=V(),ax=V(),tmp=V(),t2=V(),lat=V(),up=V(),fwd=V(),H=V(),S=V(),inv=new THREE.Matrix4(),pq=Qt(),dq=Qt(),qE=Qt(),rq=Qt();
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),ang=(p,q)=>Math.acos(clamp(p.dot(q)/Math.max(1e-12,p.length()*q.length()),-1,1));
 function rotW(bone,axis,an){if(!an||!bone||!bone.parent)return;bone.parent.getWorldQuaternion(pq);dq.setFromAxisAngle(axis,an);bone.quaternion.premultiply(pq.clone().invert().multiply(dq).multiply(pq));bone.updateMatrixWorld(true);}
 function moveW(bone,d){bone.getWorldPosition(u1);u2.copy(u1).add(d);bone.parent.worldToLocal(u1);bone.parent.worldToLocal(u2);bone.position.add(u2.sub(u1));bone.updateMatrixWorld(true);}
 const local=(bone,out)=>bone.getWorldPosition(out).applyMatrix4(inv);
 function solve(l,tw,droop){const{A,K,E}=l;E.getWorldQuaternion(qE);A.getWorldPosition(a);K.getWorldPosition(b);E.getWorldPosition(c);
  const lab=a.distanceTo(b),lcb=b.distanceTo(c),d=clamp(a.distanceTo(tw),Math.abs(lab-lcb)*1.02+1e-5,(lab+lcb)*.9995);u1.copy(c).sub(a);u2.copy(b).sub(a);
  const a0=ang(u1,u2),b0=ang(tmp.copy(a).sub(b),t2.copy(c).sub(b)),a1=Math.acos(clamp((lcb*lcb-lab*lab-d*d)/(-2*lab*d),-1,1)),b1=Math.acos(clamp((d*d-lab*lab-lcb*lcb)/(-2*lab*lcb),-1,1));
  ax.crossVectors(u1,u2);if(ax.lengthSq()<1e-8*u1.lengthSq()*u2.lengthSq()||ax.dot(lat)*l.sgn<0)ax.copy(lat).multiplyScalar(l.sgn);ax.normalize();
  rotW(A,ax,a1-a0);rotW(K,ax,b1-b0);E.getWorldPosition(c);A.getWorldPosition(a);u1.copy(c).sub(a);u2.copy(tw).sub(a);ax.crossVectors(u1,u2);if(ax.lengthSq()>1e-14){ax.normalize();rotW(A,ax,ang(u1,u2));}
  if(droop)qE.premultiply(dq.setFromAxisAngle(lat,droop));E.parent.getWorldQuaternion(pq);E.quaternion.copy(pq.invert().multiply(qE));E.updateMatrixWorld(true);}
 /* how far the neck stands up from the line of the back, now */
 const reach=()=>{const n=neck[0]||head;if(!n||!head)return 0;local(n,a);const nx=a.clone();if(n!==head)local(head,b);else{const tip=head.children.find(x=>x.isBone);if(!tip)return .6;local(tip,b);}b.sub(nx);return clamp(Math.atan2(b.y,b.z)-.12,0,1.5);};
 return{
  /* before the clips are advanced: the pose of the last frame comes off again */
  restore(){if(!dirty)return;for(const x of clean){x.b.position.copy(x.p);x.b.quaternion.copy(x.q);}dirty=false;},
  apply(Q){const k=clamp(+Q.k||0,0,1)*(Q.deep&&cfg.deep||1);if(k<.002)return;for(const x of clean){x.p.copy(x.b.position);x.q.copy(x.b.quaternion);}dirty=true;
   root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();root.getWorldQuaternion(rq);lat.set(1,0,0).applyQuaternion(rq);up.set(0,1,0).applyQuaternion(rq);fwd.set(0,0,1).applyQuaternion(rq);const ws=root.matrixWorld.getMaxScaleOnAxis();
   for(const l of legs)local(l.E,l.base);
   if(!L){let h=0;for(const l of legs){l.A.getWorldPosition(a);l.K.getWorldPosition(b);l.E.getWorldPosition(c);h+=local(l.A,tmp).y;u1.copy(c).sub(a);u2.copy(b).sub(a);l.sgn=ax.crossVectors(u1,u2).dot(lat)>=0?1:-1;}L=h/4;}
   const mid=(i,j,out)=>{local(legs[i].A,a);local(legs[j].A,b);return out.copy(a).add(b).multiplyScalar(.5);};
   mid(2,3,H);mid(0,1,S);const hy=H.y+(Q.hip||0)*k*L,hz=H.z+(Q.z||0)*k*L,len=Math.hypot(S.y-H.y,S.z-H.z),a0=Math.atan2(S.y-H.y,S.z-H.z),a1=Math.asin(clamp((S.y+(Q.sho||0)*k*L-hy)/len,-.98,.98)),th=a0-a1;
   rotW(body,lat,th);if(Q.curl)for(const s of spine)rotW(s,lat,Q.curl*k/spine.length);mid(2,3,H);moveW(body,tmp.copy(up).multiplyScalar((hy-H.y)*ws).addScaledVector(fwd,(hz-H.z)*ws));
   const fr=clamp((Q.free||0)*k,0,1);
   for(const l of legs){const f=Q.feet&&Q.feet[l.i]||[0,0,0],side=l.i%2?-1:1;l.t.copy(l.base);if(fr){local(l.E,c);l.t.lerp(c,fr);}l.t.x+=f[0]*side*k*L;l.t.y+=f[1]*k*L;l.t.z+=f[2]*k*L;solve(l,tmp.copy(l.t).applyMatrix4(root.matrixWorld).clone(),(f[3]||0)*k);}
   const hb=neck.length?[...neck,...(head&&!neck.includes(head)?[head]:[])]:head?[head]:[],bow=(Q.head||0)*k-th*(1-(Q.stiff||0))-(Q.curl||0)*k+(Q.line?Q.line*k*reach():0);for(const n of hb){rotW(n,lat,bow/hb.length);if(Q.turn)rotW(n,up,Q.turn*k/hb.length);}if(Q.tilt&&head)rotW(head,fwd,Q.tilt*k);
   for(let j=0;j<tail.length;j++){if(Q.tail)rotW(tail[j],lat,Q.tail*k/tail.length);if(Q.wag)rotW(tail[j],up,Q.wag*k*Math.cos(j*.5)/Math.sqrt(tail.length));}},
  get reach(){return L;}};
}
