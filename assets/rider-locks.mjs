/* The girl's other hairstyles: plaits, buns, open hair, curls. The shapes are grown on her own head beforehand (tools/rider-hair/),
   the strands are drawn by the shader of her sculpted crown, and what hangs down swings: every tail, plait or part of open hair
   follows a short chain that has weight, meets the air and lies on her neck, her shoulders and her back. */
import {HAIR_BODY as HB} from './rider-hair-body.mjs?v=1';
export const LOCK_STYLES=[
 {id:'braid',label:'Long braid',crown:true},{id:'twinbraids',label:'Two braids'},{id:'fishtail',label:'Fishtail braid',crown:true},{id:'sidebraid',label:'Side braid'},{id:'crownbraid',label:'Crown braid'},{id:'boxbraids',label:'Box braids'},
 {id:'curlypony',label:'Curly ponytail',crown:true},{id:'halfup',label:'Half up'},{id:'long',label:'Long and open'},{id:'waves',label:'Long waves'},{id:'bob',label:'Bob'},{id:'curls',label:'Curls'},{id:'coils',label:'Short coils'},{id:'buns',label:'Two buns'},{id:'lowbun',label:'Braided bun'},
];
const KNOWN=new Map(LOCK_STYLES.map(s=>[s.id,s])),BUILD='1';
export const isLockStyle=id=>KNOWN.has(id);
/** how fast time runs for hair that keeps its own clock; `step` (seconds) replaces the clock in checks */
export const HAIR_TIME={scale:1,step:null};
/* In the game all hair moves once in a frame, after everybody has been posed and the camera has been placed (moveHair). A rider on a
   stage of its own (rig.hairStage: the Character screen) goes on moving whenever its bones do. */
export const HAIR={driven:false,live:new Set(),near:18};
export function moveHair(dt,eye,wind){HAIR.driven=true;for(const step of HAIR.live)step(dt,eye,wind);}
const files=new Map(),ready=new Map();
export function lockFile(T,name){if(!files.has(name))files.set(name,fetch(new URL('./models/rider/locks/'+name+'.bin?build='+BUILD,import.meta.url)).then(r=>{if(!r.ok)throw Error('hair '+name+' '+r.status);return r.arrayBuffer();}).then(b=>read(T,b)).catch(e=>{files.delete(name);throw e;}).then(f=>{ready.set(name,f);return f;}));return files.get(name);}
export function read(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x52484c4d)throw Error('not a hair file');const size=v.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,size))),n=head.count;let o=8+size;
 const take=(A,k)=>{const a=new A(buffer.slice(o,o+n*k*A.BYTES_PER_ELEMENT));o+=n*k*A.BYTES_PER_ELEMENT;return a;};
 const q=take(Uint16Array,4),where=take(Uint16Array,4),strand=take(Int16Array,4),nor=take(Int8Array,4),along=take(Int8Array,4),light=take(Uint8Array,4),I=head.wide?Uint32Array:Uint16Array,index=new I(buffer.slice(o,o+head.index*I.BYTES_PER_ELEMENT));
 const pos=new Float32Array(n*3),s=head.span/65535;for(let i=0;i<n;i++)for(let k=0;k<3;k++)pos[i*3+k]=head.lo[k]+q[i*4+k]*s;
 // the chains, and which of their bones every point follows: bone 0 is her head, then those of the first chain, …
 const chains=[];let first=1;for(const c of head.chains){const pts=[];for(let i=0;i<c.pts.length;i+=3)pts.push(new T.Vector3(c.pts[i],c.pts[i+1],c.pts[i+2]));const len=[],to=[0];for(let i=1;i<pts.length;i++){len.push(pts[i].distanceTo(pts[i-1]));to.push(to[i-1]+len[i-1]);}chains.push({pts,len,to,first,drag:c.drag??1.4,stiff:c.stiff??.3,front:c.front??-1,ease:c.ease??.42,span:pts.slice(2).map((p,i)=>Math.min(p.distanceTo(pts[i])*.99,(len[i]+len[i+1])*(head.chains.length<3?.965:.80)))});first+=len.length;}
 const si=new Uint8Array(n*4),sw=new Uint16Array(n*4),put=(i,at,chain,l,share)=>{const c=chains[chain];if(!c||l<=0){si[i*4+at]=0;sw[i*4+at]=Math.round(share*65535);return;}let k=0;while(k<c.len.length-1&&l>c.to[k+1])k++;const f=k+Math.min(1.5,(l-c.to[k])/c.len[k]);let a,b,w;if(f<.5){a=0;b=c.first;w=f*2;}else{const x=Math.min(c.len.length-1,f-.5),j=Math.min(c.len.length-1,Math.floor(x));a=c.first+j;b=c.first+Math.min(c.len.length-1,j+1);w=x-j;}w=w*w*(3-2*w);si[i*4+at]=a;si[i*4+at+1]=b;sw[i*4+at]=Math.round(share*(1-w)*65535);sw[i*4+at+1]=Math.round(share*w*65535);};
 for(let i=0;i<n;i++){const l=where[i*4+3]/65535*1.6,w=where[i*4+2]/65535;put(i,0,where[i*4],l,1-w);put(i,2,where[i*4+1],l,w);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));
 g.setAttribute('rainStrand',new T.BufferAttribute(strand,4,true));g.setAttribute('rainAlong',new T.BufferAttribute(along,4,true));g.setAttribute('rainSurface',new T.BufferAttribute(light,4,true));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
 g.setIndex(new T.BufferAttribute(index,1));g.addGroup(0,head.hair,0);if(head.index>head.hair)g.addGroup(head.hair,head.index-head.hair,1);g.computeBoundingSphere();g.computeBoundingBox();
 return {geometry:g,chains,bones:first};
}
/* What hair lies against: her clothes, as measured (rider-hair-body.mjs, moves with her upper back), and her head with the ears, a little egg. */
const EGG={x:0,y:1.742,z:-.022,a:.097,b:.116,c:.108},HAT={x:0,y:1.752,z:-.026,a:.112,b:.130,c:.126};
const pick=(m,n,k,a,b,wrap)=>{a=Math.max(0,Math.min(n-1.001,a));const i=a|0,f=a-i;let j0,j1,g;if(wrap){const j=Math.floor(b);g=b-j;j0=(j%k+k)%k;j1=(j0+1)%k;}else{b=Math.max(0,Math.min(k-1.001,b));j0=b|0;g=b-j0;j1=j0+1;}return ((m[i*k+j0]*(1-g)+m[i*k+j1]*g)*(1-f)+(m[(i+1)*k+j0]*(1-g)+m[(i+1)*k+j1]*g)*f)*.001;};
const hold={side:0,up:0,r:0};
/** how far a point of her bind pose lies outside her clothes: sideways, and above her shoulders (never above her neck) */
export function clothes(x,y,z){const dz=z-HB.axis,r=Math.hypot(x,dz);hold.r=r;if(y>HB.y1||y<HB.y0-.1){hold.side=hold.up=1;return hold;}
 hold.side=r-pick(HB.round,HB.ny,HB.na,(y-HB.y0)/(HB.y1-HB.y0)*(HB.ny-1),(Math.atan2(x,dz)/Math.PI/2+.5)*HB.na,true);
 const t=y>1.4&&r>.072?pick(HB.top,HB.nx,HB.nz,(x-HB.x0)/(HB.x1-HB.x0)*(HB.nx-1),(z-HB.z0)/(HB.z1-HB.z0)*(HB.nz-1),false):0;hold.up=t>1.3?y-t:-1;return hold;}
const eggs=(E,x,y,z)=>Math.hypot((x-E.x)/E.a,(y-E.y)/E.b,(z-E.z)/E.c);
const STEP=1/120;
export function createLocks(T,rig,parts,{near=()=>true}={}){
 const V=()=>new T.Vector3(),M=()=>new T.Matrix4(),bones=rig.body.skeleton.bones,inverses=rig.body.skeleton.boneInverses,bind=rig.body.bindMatrix,by=n=>bones.findIndex(b=>b.name===n),headBone=by('Head');
 const crown=parts.get('hair_main'),band=parts.get('hairband'),uvAt=m=>{const a=m?.geometry.attributes.uv,i=Math.floor((a?.count||2)/2);return a?[a.getX(i),a.getY(i)]:[0,0];},uv=[uvAt(crown),uvAt(band)];
 const poses=new Map(['Head','spine_03'].map(n=>{const i=by(n);return [n,{bone:bones[i],back:inverses[i].clone().multiply(bind),m:M()}];}));
 const headBack=M(),chestBack=M();
 const unbind=bind.clone().invert(),q0=new T.Quaternion(),q1=new T.Quaternion(),d0=V(),d1=V(),e=V(),f=V(),scale=V(),spot=V(),turn=new T.Quaternion(),m0=M();
 let current=null,want='',waiting=null,dead=false,last=0,clock=0,stats={steps:0,resets:0,ms:0};
 function drop(){HAIR.live.delete(driven);if(!current)return;current.mesh.removeFromParent();current.mesh.skeleton.dispose();current=null;}
 function dress(file,name,hat){
  drop();const {geometry,chains,bones:count}=file,root=new T.Bone();root.name='hair-head';const own=[root];for(let i=1;i<count;i++){const b=new T.Bone();b.name='hair-'+i;own.push(b);}
  for(const b of own){b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;}
  if(!geometry.userData.painted){geometry.userData.painted=true;const a=geometry.attributes.uv;for(const[k,g]of geometry.groups.entries())for(let i=g.start;i<g.start+g.count;i++){const j=geometry.index.getX(i);a.setXY(j,uv[k][0],uv[k][1]);}}
  const mesh=new T.SkinnedMesh(geometry,[crown.material,(band||crown).material]);mesh.name='Rain_locks_'+name;mesh.bindMode=T.AttachedBindMode;mesh.bind(new T.Skeleton(own,own.map(()=>unbind.clone())),bind);mesh.boundingSphere=new T.Sphere(new T.Vector3(),1.1);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.rain109=true;mesh.userData.rainPart='locks';
  rig.body.parent.add(mesh);mesh.updateWorldMatrix(true,false);current={name,hat,mesh,own,chains:chains.map(c=>({...c,p:c.pts.map(()=>V()),was:c.pts.map(()=>V()),room:c.pts.map(q=>rooms(q,hat?HAT:EGG)),rest:c.pts.slice(1).map((q,i)=>q.clone().sub(c.pts[i]).normalize()),from:V(),to2:V()})),fresh:true};run(0,true);if(!rig.hairStage)HAIR.live.add(driven);else HAIR.live.delete(driven);
 }
 /** asks for a style; until its file has come she keeps the grown hair she has (true), if that goes with what is on her head */
 function wants(id,helmet){const name=id+(helmet?'-h':''),have=()=>!!current&&current.hat===!!helmet;if(want===name)return have();want=name;waiting=null;
  if(ready.has(name)){dress(ready.get(name),name,!!helmet);return true;}
  waiting=lockFile(T,name).then(file=>{if(dead||want!==name)return;dress(file,name,!!helmet);rig.onHair?.(name);},err=>{if(want===name)want='';console.warn(err.message);});lockFile(T,id+(helmet?'':'-h')).catch(()=>{});return have();}
 /** out of her clothes and her head; room = how far this point stays off them, or nearer when it grew nearer */
 function hit(p,room,E,front){
  let touched=false,deep=0;f.copy(p).applyMatrix4(chestBack);const h=clothes(f.x,f.y,f.z);
  if(h.side<room.body&&h.up<room.body){deep=room.body-Math.max(h.side,h.up);if(h.up>h.side){f.y+=room.body-h.up;f.z+=front*.0009;if(Math.abs(f.x)>.10)f.x-=Math.sign(f.x)*.0009;}else{const k=1+(room.body-h.side)/Math.max(h.r,1e-3);f.x*=k;f.z=HB.axis+(f.z-HB.axis)*k;}p.copy(f).applyMatrix4(poses.get('spine_03').m);touched=true;}
  f.copy(p).applyMatrix4(headBack);const d=eggs(E,f.x,f.y,f.z);if(d<room.head){deep=Math.max(deep,(room.head-d)*.11);const k=room.head/Math.max(d,1e-3);p.set(E.x+(f.x-E.x)*k,E.y+(f.y-E.y)*k,E.z+(f.z-E.z)*k).applyMatrix4(poses.get('Head').m);touched=true;}
  return touched?deep||1e-6:0;}
 function rooms(q,E){const h=clothes(q.x,q.y,q.z);return {body:Math.min(.011,Math.max(h.side,h.up)-.001),head:Math.min(1.06,eggs(E,q.x,q.y,q.z)-.005)};}
 function measure(){for(const o of poses.values())o.m.multiplyMatrices(o.bone.matrixWorld,o.back);const H=poses.get('Head').m;H.decompose(spot,turn,scale);headBack.copy(H).invert();chestBack.copy(poses.get('spine_03').m).invert();return H;}
 /** called after her bones have moved, by herself or once a frame by the game */
 function move(){if(!current)return;if(HAIR.driven&&!rig.hairStage){HAIR.live.add(driven);return;}const now=performance.now(),dt=HAIR_TIME.step??Math.min(.05,(now-last)/1000)*HAIR_TIME.scale;last=now;run(dt,near());}
 function driven(dt,eye,wind){if(!current)return;let top=current.mesh;while(top.parent)top=top.parent;if(rig.hairStage||!top.isScene){HAIR.live.delete(driven);return;}   // on a stage of her own, or gone home (her next pose brings her back)
  const b=poses.get('Head').bone;b.updateWorldMatrix(true,false);d0.setFromMatrixPosition(b.matrixWorld);run(Math.min(dt,.05),!eye||d0.distanceToSquared(eye)<HAIR.near*HAIR.near,wind);}
 function run(dt,close,wind){
  if(!current||!current.mesh.visible)return;const t0=performance.now(),H=measure(),c0=current.chains[0];clock+=dt;
  if(current.fresh||!close){for(const c of current.chains)for(let i=0;i<c.p.length;i++){c.p[i].copy(c.pts[i]).applyMatrix4(H);c.was[i].copy(c.p[i]);c.from.copy(c.p[0]);}current.fresh=false;}
  else if(c0){
   if(d0.copy(c0.pts[0]).applyMatrix4(H).distanceTo(c0.from)>1.6){stats.resets++;for(const c of current.chains){d1.copy(c.pts[0]).applyMatrix4(H).sub(c.from);for(let i=0;i<c.p.length;i++){c.p[i].add(d1);c.was[i].add(d1);}c.from.add(d1);}}
   const n=dt>0?Math.max(1,Math.min(6,Math.round(dt/STEP))):0,h=n?dt/n:0;
   for(const c of current.chains){c.to2.copy(c.pts[0]).applyMatrix4(H);
    if(!n){d0.subVectors(c.to2,c.from);for(let i=0;i<c.p.length;i++){c.p[i].add(d0);c.was[i].add(d0);}c.from.copy(c.to2);continue;}
    const w0=clock+c.first,air=Math.exp(-c.drag*(1+.35*Math.sin(w0*7)+.2*Math.sin(w0*12.7+1))*h),fall=9.81*h*h,bx=(wind?.x||0)*h*(1-air),bz=(wind?.z||0)*h*(1-air);
    for(let s=1;s<=n;s++){c.p[0].lerpVectors(c.from,c.to2,s/n);
     for(let i=1;i<c.p.length;i++){const p=c.p[i],w=c.was[i];d0.subVectors(p,w).multiplyScalar(air);w.copy(p);p.add(d0);p.x+=bx;p.y-=fall;p.z+=bz;}
     // near the head it keeps the way it grows
     for(let i=1;i<c.p.length;i++){const p=c.p[i];d1.copy(c.rest[i-1]).applyQuaternion(turn);p.lerp(d0.copy(c.p[i-1]).addScaledVector(d1,c.len[i-1]*scale.x),1-Math.exp(-c.stiff*70*h*Math.pow(c.ease,i-1)));}
     // its length: both ends give way, or the tip would crack like a whip
     for(let k=0;k<3;k++){for(let i=1;i<c.p.length;i++){const p=c.p[i],a=c.p[i-1],L=c.len[i-1]*scale.x;d0.subVectors(p,a);const l=d0.length()||1e-6,o=(l-L)/l;if(i===1)p.addScaledVector(d0,-o);else{p.addScaledVector(d0,-o*.5);a.addScaledVector(d0,o*.5);}}
      // and it does not kink: from one point to the next but one it keeps nearly the straight way
      for(let i=2;i<c.p.length;i++){const p=c.p[i],a=c.p[i-2],L=c.span[i-2]*scale.x;d0.subVectors(p,a);const l=d0.length()||1e-6;if(l>=L)continue;const o=(L-l)/l*.45;p.addScaledVector(d0,i===2?o*2:o);if(i>2)a.addScaledVector(d0,-o);}
      for(let i=1;i<c.p.length;i++){const deep=hit(c.p[i],c.room[i],current.hat?HAT:EGG,c.front);if(!deep)continue;c.was[i].lerp(c.p[i],.12);
       // thrown right into her (a dead stop at full speed): back to where it grows, or it would stay caught in there
       if(deep>.03){c.p[i].lerp(e.copy(c.pts[i]).applyMatrix4(H),.35);c.was[i].copy(c.p[i]);}}}
     for(let i=1;i<c.p.length;i++){const p=c.p[i],a=c.p[i-1];d0.subVectors(p,a);const l=d0.length()||1e-6;d0.multiplyScalar(c.len[i-1]*scale.x/l-1);p.add(d0);c.was[i].add(d0);}
     stats.steps++;}
    c.from.copy(c.to2);}
  }
  current.own[0].matrixWorld.copy(H);
  for(const c of current.chains)for(let i=0;i<c.len.length;i++){d0.subVectors(c.p[i+1],c.p[i]).normalize();d1.copy(c.rest[i]).applyQuaternion(turn);q0.setFromUnitVectors(d1,d0).multiply(turn);
   m0.makeRotationFromQuaternion(q0).scale(scale);e.copy(c.pts[i]).applyMatrix4(m0);m0.setPosition(c.p[i].x-e.x,c.p[i].y-e.y,c.p[i].z-e.z);current.own[c.first+i].matrixWorld.copy(m0);}
  for(const b of current.own)b.worldVersion++;   // our three.js uploads a skeleton only when a bone says that it moved
  current.mesh.boundingSphere.center.setFromMatrixPosition(poses.get('Head').bone.matrixWorld).applyMatrix4(m0.copy(current.mesh.matrixWorld).invert());
  stats.ms=performance.now()-t0;
 }
 return {wants,move,off(){want='';waiting=null;drop();},ready:()=>waiting||Promise.resolve(),style:id=>KNOWN.get(id)||null,get on(){return !!current;},get name(){return current?.name||'';},get worn(){return current?KNOWN.get(current.name.replace(/-h$/,'')):null;},get mesh(){return current?.mesh||null;},get chains(){return current?.chains||[];},stats,dispose(){dead=true;drop();}};
}
