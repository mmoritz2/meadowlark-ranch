/* Turn the chosen Microsoft Rocketbox avatars (MIT) into one small, single-material GLB each.
   Head, body, hair and glasses share one atlas, so a resident is one draw call. The index holds four
   detail levels over a single vertex buffer; the runtime only moves the draw range.
   mixes.json adds avatars put together from two others. 'base' gives the skeleton; 'head' gives only head
   and hair, 'top' also the upper clothes, so the base keeps hands, trousers and boots. The borrowed part
   moves bone by bone onto the base's skeleton. 'shape' moulds the face; every Rocketbox head shares one
   face layout, so its landmarks are texture places. 'hat' ('brim' or 'knit') is for people whose tied-up hair
   would stick through their hat: 'cut' leaves out a bun and the strands around it, [x, y, z, radius] in metres, and all other hair is tucked in.
   node build-geometry.mjs AVATAR_DIR OUT_DIR [Avatar_Name ...]   (needs three and meshoptimizer; see README.md) */
import fs from 'node:fs';
import path from 'node:path';
globalThis.window=globalThis;globalThis.self=globalThis;
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}}),createElement:()=>({})};
console.warn=()=>{};
const THREE=await import('three'),{FBXLoader}=await import('three/addons/loaders/FBXLoader.js'),{MeshoptSimplifier:MS}=await import('meshoptimizer');
await MS.ready;MS.useExperimentalFeatures=true;
const [,,SRC,OUT,...ONLY]=process.argv,MIXES=JSON.parse(fs.readFileSync(new URL('mixes.json',import.meta.url)));fs.mkdirSync(OUT,{recursive:true});
/* Atlas cells in pixels of a 2560 x 1024 sheet, inset by the 8 px gutter build-textures.py replicates. */
export const ATLAS={w:2560,h:1024,cells:{head:[8,8,1008,1008],body:[1032,8,1008,1008],opacity:[2056,8,496,496],glasses:[2056,520,496,496]}};
const wrap=v=>v>1.0001?v-1:v<-.0001?v+1:Math.min(1,Math.max(0,v));
const report=[];
const clean=n=>n.replace(/^Bip0\d_?/,'')||'Root';
function source(id){
 const buf=fs.readFileSync(path.join(SRC,id,id+'.fbx')),root=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'');
 root.updateMatrixWorld(true);let mesh;root.traverse(n=>{if(n.isSkinnedMesh)mesh=n;});const bones=[];root.traverse(b=>{if(b.isBone)bones.push(b);});return {root,mesh,bones};
}
/* The hands, trousers and boots of a body sheet: the same places build-textures.py takes from the base avatar. */
const lower=(u,v)=>(u<.306||u>.694)&&(v<.281||v>.5)&&!(u>.29&&u<.36&&v>.9);
/* Soft pushes around places on the shared face layout: [u, v, radius, outward, up, forward], the last three in
   millimetres. A place beside the middle line moves both halves of the face. */
function mould(shape,p,u,v){
 for(const [cu,cv,r,out,up,fwd] of shape)for(const side of cu===.5?[0]:[-1,1]){
  const d=Math.hypot(u-(.5+side*(cu-.5)),v-cv)/r;if(d>2.2)continue;const w=Math.exp(-d*d*1.6)*.001;
  if(side)p.x+=Math.sign(p.x)*out*w;p.y+=up*w;p.z+=fwd*w;
 }
}
/* Cloth under cloth. A cardigan hides its lining, the shirt tail and the top of the trousers. Near the person that
   costs nothing, but a coarser cardigan is flatter than the hip beneath it and lets the hidden cloth through as odd
   patches. So the distance levels are made only from what shows (visible), and whatever still comes through is
   found by looking at the finished level from all around and taken out (tidy). */
/* Hair under a hat. The same fit as headFit and the hats of assets/resident-props.js: what lies above the brim or the
   knitted edge moves inside the crown, so a ponytail comes out from under the hat instead of through it. */
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
function tuck(P,list,kind,hat){
 const rx0=(hat.x1-hat.x0)/2+.006,z1=hat.z1+.006,rx=Math.max(.083,Math.min(.106,rx0)),rz=Math.max(.104,Math.min(.126,Math.max(rx0*1.2,Math.min(rx0*1.3,(z1-hat.z0)/2+.004)))),x=(hat.x0+hat.x1)/2*.4,z=z1-rz;
 const edge=hat.top-(kind==='knit'?.108:.080),X=kind==='knit'?Math.min(rx,.094):rx,Z=kind==='knit'?Math.min(rz,.112):rz,roof=kind==='knit'?hat.top+.010:hat.top-.003;
 for(const q of new Set(list)){
  const y=P[q*3+1],w=smooth(edge-.045,edge-.012,y);if(!w)continue;
  const up=Math.max(0,y-edge)/(roof-edge),k=(kind==='knit'?.95-.55*up**3:.955-.12*up**2),dx=P[q*3]-x,dz=P[q*3+2]-z,r=Math.hypot(dx/(X*k),dz/(Z*k));
  if(r>1){P[q*3]+=dx*(1/r-1)*w;P[q*3+2]+=dz*(1/r-1)*w;}
  if(y>roof)P[q*3+1]=roof;
 }
}
const POSES=[['idle',25],['idle',110],['walk',4],['walk',12],['walk',20],['talk',95]];
const PX=420,VW=Math.round(PX*1.9),VH=Math.round(PX*2.1),VIEWS=[];for(const pitch of [0,.18,.5,1])for(let v=0;v<24;v++)VIEWS.push([(v+.5*(pitch>0))/24*Math.PI*2,pitch]);
const layer=()=>({z:new Float32Array(VW*VH),t:new Int32Array(VW*VH),u:new Float32Array(VW*VH),v:new Float32Array(VW*VH)});
function look(P,U,tris,[yaw,pitch],A,B,area){   // A gets the nearest surface of every pixel, B the one behind it
 const n=P.length/3,X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n),c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 for(let i=0;i<n;i++){const x=P[i*3]*c-P[i*3+2]*s,z=P[i*3]*s+P[i*3+2]*c,y=P[i*3+1]-.92;X[i]=VW/2+x*PX;Y[i]=VH/2-(y*cp-z*sp)*PX;Z[i]=y*sp+z*cp;}
 for(const L of [A,B])if(L){L.z.fill(-1e9);L.t.fill(-1);}
 for(let t=0;t<tris.length;t+=3){
  const i=tris[t],j=tris[t+1],k=tris[t+2],D=(Y[j]-Y[k])*(X[i]-X[k])+(X[k]-X[j])*(Y[i]-Y[k]);if(Math.abs(D)<1e-6)continue;
  const x0=Math.max(0,Math.ceil(Math.min(X[i],X[j],X[k]))),x1=Math.min(VW-1,Math.floor(Math.max(X[i],X[j],X[k]))),y0=Math.max(0,Math.ceil(Math.min(Y[i],Y[j],Y[k]))),y1=Math.min(VH-1,Math.floor(Math.max(Y[i],Y[j],Y[k])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const a=((Y[j]-Y[k])*(x-X[k])+(X[k]-X[j])*(y-Y[k]))/D,b=((Y[k]-Y[i])*(x-X[k])+(X[i]-X[k])*(y-Y[k]))/D,g=1-a-b;if(a<0||b<0||g<0)continue;if(area)area[t/3]++;
   const z=a*Z[i]+b*Z[j]+g*Z[k],q=y*VW+x;if(z<=A.z[q]&&(!B||z<=B.z[q]))continue;
   let L=A;if(z<=A.z[q])L=B;else if(B){B.z[q]=A.z[q];B.t[q]=A.t[q];B.u[q]=A.u[q];B.v[q]=A.v[q];}
   L.z[q]=z;L.t[q]=t/3;L.u[q]=a*U[i*2]+b*U[j*2]+g*U[k*2];L.v[q]=a*U[i*2+1]+b*U[j*2+1]+g*U[k*2+1];
  }}
}
/* The same body in frames of its own motion clips, as the game shows it: skirts swing and knees lift. */
function poses(main,keep,P,J,W,body){
 const file=path.join(OUT,'motion-'+body+'.bin');if(!fs.existsSync(file))throw Error('Run build-motion.mjs first: '+file);
 const b=fs.readFileSync(file),size=b.readUInt32LE(4),head=JSON.parse(b.subarray(8,8+size)),at=8+size,rest=main.bones.map(o=>[o.position.clone(),o.quaternion.clone(),o.matrixWorld.clone().invert()]),out=[];
 for(const [clip,frame] of POSES){
  for(const [name,kind,n,to,vo] of head.clips[clip].tracks){
   const k=main.bones.findIndex(o=>clean(o.name)===name);if(k<0||kind==='d')continue;const time=i=>b.readUInt16LE(at+to+i*2);let i=0;while(i<n-2&&time(i+1)<=frame)i++;
   const f=Math.min(1,Math.max(0,(frame-time(i))/(time(i+1)-time(i)||1))),c=kind==='p'?3:4,v=Array.from({length:c},(_,x)=>b.readInt16LE(at+vo+(i*c+x)*2)*(1-f)+b.readInt16LE(at+vo+(i*c+c+x)*2)*f);
   if(kind==='p'){if(name!=='Root')main.bones[k].position.copy(rest[k][0]).add(new THREE.Vector3(...v).multiplyScalar(.001));}else main.bones[k].quaternion.set(...v).normalize();
  }
  main.root.updateMatrixWorld(true);const M=keep.map(k=>new THREE.Matrix4().multiplyMatrices(main.bones[k].matrixWorld,rest[k][2])),Q=new Float32Array(P.length),p=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<P.length/3;i++){q.set(0,0,0);for(let c=0;c<4;c++){const w=W[i*4+c]/255;if(w)q.addScaledVector(p.set(P[i*3]*100,P[i*3+1]*100,P[i*3+2]*100).applyMatrix4(M[J[i*4+c]]),w*.01);}Q.set([q.x,q.y,q.z],i*3);}
  out.push(Q);main.bones.forEach((o,k)=>{o.position.copy(rest[k][0]);o.quaternion.copy(rest[k][1]);});
 }
 main.root.updateMatrixWorld(true);return out;
}
/* Every way of looking: all around the resting body, and a coarser round for each frame of motion. */
const looks=(P,moving)=>[...VIEWS.filter((_,i)=>i%2===0||i<24).map(v=>[P,v]),...moving.flatMap((Q,k)=>VIEWS.filter((_,i)=>i<24&&i%3===k%3).map(v=>[Q,[v[0],k%2*.25]]))];
function visible(P,U,tris,share,moving){   // a triangle counts when from some side this share of it shows
 const A=layer(),n=tris.length/3,seen=new Uint8Array(n),area=new Uint32Array(n),count=new Uint32Array(n);
 const sole=t=>[0,1,2].every(k=>P[tris[t*3+k]*3+1]<.22);   // a walker shows the underside of the shoes, so those are also looked at from below
 for(const [Q,view] of [...looks(P,moving),...VIEWS.slice(0,24).filter((_,i)=>i%3===0).map(v=>[P,[v[0],-1.2]])]){area.fill(0);count.fill(0);look(Q,U,tris,view,A,null,area);for(const t of A.t)if(t>=0)count[t]++;for(let t=0;t<n;t++)if(count[t]>1&&count[t]>=share*area[t]&&(view[1]>=0||sole(t)))seen[t]=1;}
 return seen;
}
function tidy(P,U,full,level,from,moving){   // level: triangles of a distance level; those before 'from' (the head) are never taken out
 const R=layer(),A=layer(),B=layer(),all=looks(P,moving);let left=level,out=0;
 for(let round=0;round<5;round++){
  const n=left.length/3,good=new Float64Array(n),bad=new Float64Array(n);
  for(const [Q,view] of all){look(Q,U,full,view,R);look(Q,U,left,view,A,B);
   for(let q=0;q<VW*VH;q++){const t=A.t[q];if(t<0||R.t[q]<0)continue;const near=L=>L.t[q]>=0&&Math.hypot((L.u[q]-R.u[q])*2.5,L.v[q]-R.v[q])<.06;const a=near(A),b=near(B);if(a&&!b)good[t]+=B.t[q]<0?3:.7;else if(!a&&b)bad[t]++;}}
  const drop=new Uint8Array(n);let d=0;for(let t=from/3;t<n;t++)if(bad[t]>12&&bad[t]>good[t]){drop[t]=1;d++;}
  if(!d)break;out+=d;left=left.filter((_,i)=>!drop[(i-i%3)/3]);
 }
 return [left.slice(from),out];
}
const jobs=[...fs.readdirSync(SRC).filter(d=>/_\d\d$/.test(d)&&fs.existsSync(path.join(SRC,d,d+'.fbx'))),...Object.keys(MIXES)].filter(d=>!ONLY.length||ONLY.includes(d)).sort();
for(const id of jobs){
 const mix=MIXES[id],main=source(mix?mix.base:id),other=mix&&source(mix.top||mix.head),{mesh,bones}=main;
 /* Which part of a mixed avatar comes from the base. */
 const mine=(kind,u,v)=>kind==='body'&&(!!mix.head||lower(u,v));
 if(mix){   // the eyes, lids, jaw and brows keep the pivots they were made with
  const by=new Map(other.bones.map(b=>[clean(b.name),b]));for(const b of bones){let up=b.parent;while(up&&clean(up.name)!=='Head')up=up.parent;const o=up&&by.get(clean(b.name));if(o){b.position.copy(o.position);b.quaternion.copy(o.quaternion);}}
  main.root.updateMatrixWorld(true);
 }
 const keep=bones.map((b,i)=>i).filter(i=>!/Footsteps|Nub/.test(bones[i].name)),place=new Map(keep.map((b,i)=>[clean(bones[b].name),i]));   // the source skin lists only weighted bones; keep the whole chain
 const p=new THREE.Vector3(),n=new THREE.Vector3();
 const verts=new Map(),P=[],N=[],U=[],J=[],W=[],parts={head:[],body:[],opacity:[],glasses:[]};
 for(const [from,want] of mix?[[main,true],[other,false]]:[[main,null]]){
 const g=from.mesh.geometry,mats=[].concat(from.mesh.material).map(m=>m.name.replace(/^[a-z]+\d+_/,'')),skinned=from.mesh.skeleton.bones,slot={get:i=>place.get(clean(skinned[i].name))};
 const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,nm=new THREE.Matrix3().getNormalMatrix(from.mesh.matrixWorld);
 /* How each of the top avatar's bones sits on the base skeleton. The face moves as one piece with the head. */
 const carry=want===false?skinned.map(b=>{let o=b;while(o&&!/^(Head|Neck|Spine\d?|Pelvis|[LR]_(Clavicle|UpperArm|Forearm|Hand|Thigh|Calf))$/.test(clean(o.name)))o=o.parent;const t=o&&main.bones.find(x=>clean(x.name)===clean(o.name));return t?new THREE.Matrix4().multiplyMatrices(t.matrixWorld,new THREE.Matrix4().copy(o.matrixWorld).invert()):new THREE.Matrix4();}):null;
 const q0=new THREE.Vector3(),q1=new THREE.Vector3(),carried=(v,i,normal)=>{q1.set(0,0,0);let s=0;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w){q0.copy(v);normal?q0.transformDirection(carry[si.getComponent(i,k)]):q0.applyMatrix4(carry[si.getComponent(i,k)]);q1.addScaledVector(q0,w);s+=w;}}return v.copy(q1).multiplyScalar(1/s);};
 for(const gr of g.groups){
  const kind=mats[gr.materialIndex],cell=ATLAS.cells[kind];if(!cell)throw Error(id+' unknown material '+kind);
  for(let i=gr.start;i<gr.start+gr.count;i++){
   if(mix){const a=i-(i-gr.start)%3;let cu=0,cv=0;for(let k=0;k<3;k++){cu+=wrap(uv.getX(a+k))/3;cv+=(1-wrap(uv.getY(a+k)))/3;}if(mine(kind,cu,cv)!==want)continue;}
   p.fromBufferAttribute(pos,i).applyMatrix4(from.mesh.matrixWorld);n.fromBufferAttribute(nor,i).applyMatrix3(nm).normalize();if(carry){carried(p,i,false);carried(n,i,true).normalize();}p.multiplyScalar(.01);
   if(mix?.shape&&kind==='head')mould(mix.shape,p,wrap(uv.getX(i)),1-wrap(uv.getY(i)));
   const u=(cell[0]+wrap(uv.getX(i))*cell[2])/ATLAS.w,v=(cell[1]+(1-wrap(uv.getY(i)))*cell[3])/ATLAS.h;
   let j=[0,1,2,3].map(k=>[slot.get(si.getComponent(i,k)),sw.getComponent(i,k)]).filter(a=>a[0]!==undefined&&a[1]>.004).sort((a,b)=>b[1]-a[1]);
   const total=j.reduce((s,a)=>s+a[1],0)||1;j=j.map(a=>[a[0],Math.round(a[1]/total*255)]);if(!j.length)j=[[0,255]];j[0][1]+=255-j.reduce((s,a)=>s+a[1],0);while(j.length<4)j.push([0,0]);
   const key=[p.x,p.y,p.z].map(x=>Math.round(x*2e4)).join()+'|'+[n.x,n.y,n.z].map(x=>Math.round(x*50)).join()+'|'+Math.round(u*8192)+','+Math.round(v*8192)+'|'+kind;
   let q=verts.get(key);if(q===undefined){q=P.length/3;verts.set(key,q);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);U.push(u,v);J.push(...j.map(a=>a[0]));W.push(...j.map(a=>a[1]));}
   parts[kind].push(q);
  }
 }
 }
 /* Where a hat sits: the outline of the crown measured in the Head bone's rest frame. */
 const headSlot=place.get('Head'),fit=()=>{
  let top=-9;const crown=[],on=k=>[...new Set(k)].filter(q=>{let w=0;for(let c=0;c<4;c++)if(J[q*4+c]===headSlot)w+=W[q*4+c];return w>200;});
  for(const q of on(parts.head))top=Math.max(top,P[q*3+1]);for(const q of on(Object.values(parts).flat()))if(P[q*3+1]>top-.115&&P[q*3+1]<top-.065)crown.push(q);
  const xs=crown.map(q=>P[q*3]),zs=crown.map(q=>P[q*3+2]);return {top:+top.toFixed(4),x0:+Math.min(...xs).toFixed(4),x1:+Math.max(...xs).toFixed(4),z0:+Math.min(...zs).toFixed(4),z1:+Math.max(...zs).toFixed(4)};
 };
 if(mix?.cut){const [x,y,z,r]=mix.cut;for(const kind of ['head','opacity']){const L=parts[kind];parts[kind]=L.filter((_,i)=>{const t=i-i%3,c=[0,1,2].map(k=>(P[L[t]*3+k]+P[L[t+1]*3+k]+P[L[t+2]*3+k])/3);return Math.hypot(c[0]-x,c[1]-y,c[2]-z)>(kind==='head'?r:r*1.4);});}}
 const hat=fit();if(mix?.hat)tuck(P,[...parts.head,...parts.opacity],mix.hat,hat);
 /* Loose hair comes as pairs of strips, one for each side. The game draws both sides of every strip anyway, and some
    copies carry the other side's normals or face into the skull: lit from inside or lost in the head's own shadow, they
    made hard dark and white streaks. One copy of each strip stays, and it faces away from the head. */
 {const L=parts.opacity,at=i=>new THREE.Vector3(P[i*3],P[i*3+1],P[i*3+2]),strips=new Map(),turned=new Map();
  let top=-9,z=0,n=0;for(const q of parts.head)top=Math.max(top,P[q*3+1]);for(const q of parts.head)if(P[q*3+1]>top-.2){z+=P[q*3+2];n++;}z/=n;
  const turn=q=>{if(!turned.has(q)){turned.set(q,P.length/3);P.push(P[q*3],P[q*3+1],P[q*3+2]);N.push(-N[q*3],-N[q*3+1],-N[q*3+2]);U.push(U[q*2],U[q*2+1]);J.push(...J.slice(q*4,q*4+4));W.push(...W.slice(q*4,q*4+4));}return turned.get(q);};
  for(let i=0;i<L.length;i+=3){
   const t=L.slice(i,i+3),[a,b,c]=t.map(at),mid=a.clone().add(b).add(c).multiplyScalar(1/3),face=b.sub(a).cross(c.sub(a)).normalize(),n=t.reduce((s,q)=>s.add(new THREE.Vector3(N[q*3],N[q*3+1],N[q*3+2])),new THREE.Vector3());
   const away=mid.sub(new THREE.Vector3(0,Math.min(mid.y,top-.12),z)).normalize();
   const key=t.map(q=>[P[q*3],P[q*3+1],P[q*3+2],U[q*2]/4,U[q*2+1]/4].map(x=>Math.round(x*2e4)).join()).sort().join('|');if(!strips.has(key))strips.set(key,[]);
   strips.get(key).push({t,facing:face.dot(n),out:n.dot(away)});
  }
  parts.opacity=[...strips.values()].flatMap(l=>{
   const best=l.sort((a,b)=>Math.min(b.facing,b.out)-Math.min(a.facing,a.out))[0];let {t,facing,out}=best;
   if(facing<0)t=[t[0],t[2],t[1]];return out<0?[turn(t[0]),turn(t[2]),turn(t[1])]:t;});}
 const moving=poses(main,keep,P,J,W,/Female/.test(mix?mix.base:id)?'f':'m'),show=visible(P,U,[...parts.head,...parts.body],.02,moving),cloth=parts.body.filter((_,i)=>show[(parts.head.length+i-i%3)/3]);
 /* The mouth cavity, tongue and eye sockets are only ever seen in a close conversation. */
 const mouth=q=>{const u=U[q*2]*ATLAS.w-8,v=U[q*2+1]*ATLAS.h-8;return u<.18*1008&&v>.62*1008;};
 const F=new Float32Array(P),attr=new Float32Array(P.length/3*5);for(let i=0;i<P.length/3;i++){attr.set([N[i*3],N[i*3+1],N[i*3+2],U[i*2]*2,U[i*2+1]],i*5);}
 const simplify=(list,ratio,error)=>{if(!list.length)return list;const src=new Uint32Array(list),target=Math.floor(src.length*ratio/3)*3;
  const [out]=MS.simplifyWithAttributes(src,F,3,attr,5,[.35,.35,.35,.6,.6],null,target,error,['Sparse']);return [...out];};
 const lids=parts.head.length;const outer=[];for(let i=0;i<lids;i+=3){const t=parts.head.slice(i,i+3);if(!t.every(mouth))outer.push(...t);}
 const full=[...parts.head,...parts.body],taken=[],body=(head,ratio,error)=>{const [b,n]=tidy(P,U,full,[...head,...simplify(cloth,ratio*parts.body.length/cloth.length,error)],head.length,moving);taken.push(n);return b;};
 const near=simplify(outer,.46,.02),mid=simplify(outer,.18,.05),far=simplify(outer,.12,.05);
 const clothes=body(mid,.17,.05);   // the farthest level wears these too: any coarser, and a shirt hem lets dark notches through
 const levels=[
  [parts.head,parts.body,parts.glasses,parts.opacity],
  [near,body(near,.42,.02),parts.glasses,simplify(parts.opacity,.7,.03)],
  [mid,clothes,simplify(parts.glasses,.4,.05),simplify(parts.opacity,.5,.08)],
  [far,clothes,[],simplify(parts.opacity,.25,.3)],
 ].map(l=>l.flat());
 /* One vertex buffer in first-use order, shared by every level. */
 const all=[],lods=[];for(const l of levels){lods.push([all.length,l.length]);for(const x of l)all.push(x);}
 const map=new Map(),order=[];for(const i of all)if(!map.has(i)){map.set(i,order.length);order.push(i);}
 const count=order.length;if(count>65535)throw Error('too many vertices');
 const index=new Uint16Array(all.map(i=>map.get(i))),position=new Float32Array(count*3),normal=new Int8Array(count*4),tex=new Uint16Array(count*2),joints=new Uint8Array(count*4),weights=new Uint8Array(count*4);
 order.forEach((i,k)=>{for(let c=0;c<3;c++){position[k*3+c]=P[i*3+c];normal[k*4+c]=Math.round(N[i*3+c]*127);}tex[k*2]=Math.round(U[i*2]*65535);tex[k*2+1]=Math.round(U[i*2+1]*65535);for(let c=0;c<4;c++){joints[k*4+c]=J[i*4+c];weights[k*4+c]=W[i*4+c];}});
 const nodes=keep.map(i=>{const b=bones[i];return {name:clean(b.name),translation:b.position.clone().multiplyScalar(.01).toArray().map(v=>+v.toFixed(6)),rotation:b.quaternion.toArray().map(v=>+v.toFixed(7))};});
 keep.forEach((i,k)=>{const kids=keep.map((x,c)=>[x,c]).filter(([x])=>bones[x].parent===bones[i]).map(a=>a[1]);if(kids.length)nodes[k].children=kids;});
 const rootBone=keep.findIndex(i=>!keep.includes(bones.indexOf(bones[i].parent)));
 const ibm=new Float32Array(keep.length*16),m=new THREE.Matrix4();keep.forEach((i,k)=>{const e=bones[i].matrixWorld.clone();e.elements[12]*=.01;e.elements[13]*=.01;e.elements[14]*=.01;m.copy(e).invert();ibm.set(m.elements,k*16);});
 const chunks=[],views=[],accessors=[];let offset=0;
 const add=(arr,type,componentType,n,extra={})=>{const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);const pad=(4-b.length%4)%4;views.push({buffer:0,byteOffset:offset,byteLength:b.length,...(extra.stride?{byteStride:extra.stride}:{}),...(extra.target?{target:extra.target}:{})});chunks.push(b,Buffer.alloc(pad));offset+=b.length+pad;accessors.push({bufferView:views.length-1,componentType,count:n,type,...(extra.normalized?{normalized:true}:{}),...(extra.min?{min:extra.min,max:extra.max}:{})});return accessors.length-1;};
 const min=[9,9,9],max=[-9,-9,-9];for(let i=0;i<count;i++)for(let c=0;c<3;c++){min[c]=Math.min(min[c],position[i*3+c]);max[c]=Math.max(max[c],position[i*3+c]);}
 const attributes={POSITION:add(position,'VEC3',5126,count,{target:34962,min,max}),NORMAL:add(normal,'VEC3',5120,count,{target:34962,normalized:true,stride:4}),TEXCOORD_0:add(tex,'VEC2',5123,count,{target:34962,normalized:true}),JOINTS_0:add(joints,'VEC4',5121,count,{target:34962}),WEIGHTS_0:add(weights,'VEC4',5121,count,{target:34962,normalized:true})};
 const indices=add(index,'SCALAR',5123,index.length,{target:34963}),inverse=add(ibm,'MAT4',5126,keep.length);
 nodes.push({name:id,mesh:0,skin:0});
 const json={asset:{version:'2.0',generator:'Meadowlark resident builder',copyright:'Copyright (c) 2020 Microsoft, MIT License (Microsoft Rocketbox Avatar Library)'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[rootBone,nodes.length-1]}],nodes,skins:[{joints:keep.map((_,k)=>k),skeleton:rootBone,inverseBindMatrices:inverse}],meshes:[{name:id,primitives:[{attributes,indices}]}],accessors,bufferViews:views,buffers:[{byteLength:offset}],extras:{lods,hat}};
 let jb=Buffer.from(JSON.stringify(json));jb=Buffer.concat([jb,Buffer.alloc((4-jb.length%4)%4,32)]);
 const head=Buffer.alloc(12),c1=Buffer.alloc(8),c2=Buffer.alloc(8);head.writeUInt32LE(0x46546C67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+jb.length+offset,8);c1.writeUInt32LE(jb.length,0);c1.writeUInt32LE(0x4E4F534A,4);c2.writeUInt32LE(offset,0);c2.writeUInt32LE(0x004E4942,4);
 const file=path.join(OUT,id.toLowerCase().replace(/_/g,'-')+'.glb');fs.writeFileSync(file,Buffer.concat([head,c1,jb,c2,...chunks]));
 console.log(id,'hidden cloth',Math.round(100-cloth.length/parts.body.length*100)+'%','taken out',taken.join('/'),'verts',count,'lods',lods.map(l=>l[1]/3).join('/'),'KB',Math.round(fs.statSync(file).size/1024),JSON.stringify(hat));
}
