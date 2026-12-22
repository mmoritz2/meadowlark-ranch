/* Turn the chosen Microsoft Rocketbox avatars (MIT) into one small, single-material GLB each.
   Head, body, hair and glasses share one atlas, so a resident is one draw call. The index holds four
   detail levels over a single vertex buffer; the runtime only moves the draw range.
   mixes.json adds avatars put together from two others. 'base' gives the skeleton; 'head' gives only head
   and hair, 'top' also the upper clothes, so the base keeps hands, trousers and boots. The borrowed part
   moves bone by bone onto the base's skeleton. 'shape' moulds the face; every Rocketbox head shares one
   face layout, so its landmarks are texture places.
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
 /* The mouth cavity, tongue and eye sockets are only ever seen in a close conversation. */
 const mouth=q=>{const u=U[q*2]*ATLAS.w-8,v=U[q*2+1]*ATLAS.h-8;return u<.18*1008&&v>.62*1008;};
 const F=new Float32Array(P),attr=new Float32Array(P.length/3*5);for(let i=0;i<P.length/3;i++){attr.set([N[i*3],N[i*3+1],N[i*3+2],U[i*2]*2,U[i*2+1]],i*5);}
 const simplify=(list,ratio,error)=>{if(!list.length)return list;const src=new Uint32Array(list),target=Math.floor(src.length*ratio/3)*3;
  const [out]=MS.simplifyWithAttributes(src,F,3,attr,5,[.35,.35,.35,.6,.6],null,target,error,['Sparse']);return [...out];};
 const lids=parts.head.length;const outer=[];for(let i=0;i<lids;i+=3){const t=parts.head.slice(i,i+3);if(!t.every(mouth))outer.push(...t);}
 const levels=[
  [parts.head,parts.body,parts.glasses,parts.opacity],
  [simplify(outer,.46,.02),simplify(parts.body,.42,.02),parts.glasses,simplify(parts.opacity,.7,.03)],
  [simplify(outer,.18,.05),simplify(parts.body,.17,.05),simplify(parts.glasses,.4,.05),simplify(parts.opacity,.5,.08)],
  [simplify(outer,.075,.2),simplify(parts.body,.075,.2),[],simplify(parts.opacity,.25,.3)],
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
 /* Where a hat sits: the outline of the crown measured in the Head bone's rest frame. */
 const headIndex=keep.findIndex(i=>clean(bones[i].name)==='Head'),hp=new THREE.Vector3();let top=-9;const crown=[];
 const isHead=k=>{let w=0;for(let c=0;c<4;c++)if(joints[k*4+c]===headIndex)w+=weights[k*4+c];return w>200;};
 for(let k=0;k<count;k++)if(isHead(k)&&tex[k*2]/65535*ATLAS.w<1024){top=Math.max(top,position[k*3+1]);}
 for(let k=0;k<count;k++)if(isHead(k)&&position[k*3+1]>top-.115&&position[k*3+1]<top-.065)crown.push([position[k*3],position[k*3+2]]);
 const xs=crown.map(c=>c[0]),zs=crown.map(c=>c[1]),hat={top:+top.toFixed(4),x0:+Math.min(...xs).toFixed(4),x1:+Math.max(...xs).toFixed(4),z0:+Math.min(...zs).toFixed(4),z1:+Math.max(...zs).toFixed(4)};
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
 console.log(id,'verts',count,'lods',lods.map(l=>l[1]/3).join('/'),'KB',Math.round(fs.statSync(file).size/1024),JSON.stringify(hat));
}
