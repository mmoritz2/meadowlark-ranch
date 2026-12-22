/* Which triangles of the Rain rider can never be seen: assets/models/rider/rain-layers112.bin
   Her own clothes are modelled with an inside as well as an outside, two or three millimetres apart. Posed, the
   inside came through the outside as dark shards all over her back, and the skin underneath could do the same.
   Both are left out of the drawing here, so there is nothing left to show through.
     cloth  a triangle goes when it looks into its own garment and one that looks out lies just behind it
     skin   a triangle goes when it and everything within 25 mm of it lies under the top, the jeans or the shoes
   One bit a triangle (1 = leave out), in the GLB's own order.
   Header: 'RLY1', mesh count, then for each mesh a 24-byte name and a triangle count, then the bits, each mesh on its own byte.
   Run: node tools/asset-gen/bake-rain-layers.mjs   (a few seconds; no dependencies) */
import fs from 'node:fs';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),T=await import(pathToFileURL(root+'assets/vendor/three/build/three.module.js').href),{createTriangleSurface}=await import(pathToFileURL(root+'assets/rider-head-surface.js').href);
const glb=fs.readFileSync(root+'assets/models/rider/rain-f.glb'),jl=glb.readUInt32LE(12),j=JSON.parse(glb.subarray(20,20+jl)),bin=glb.subarray(28+jl);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0),st=v.byteStride||n*C.BYTES_PER_ELEMENT,out=new C(a.count*n);
 for(let k=0;k<a.count;k++)out.set(new C(bin.buffer.slice(bin.byteOffset+o+k*st,bin.byteOffset+o+k*st+n*C.BYTES_PER_ELEMENT)),k*n);return out;};
const parts=new Map();for(const node of j.nodes)if(node.mesh!=null){const p=j.meshes[node.mesh].primitives[0],name=(node.name||j.meshes[node.mesh].name).replace(/^Rain[_-]/,''),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(acc(p.attributes.POSITION),3));g.setAttribute('normal',new T.BufferAttribute(acc(p.attributes.NORMAL),3));g.setIndex(new T.BufferAttribute(new Uint32Array(acc(p.indices)),1));parts.set(name,{name,g,p:g.attributes.position,n:g.attributes.normal,i:g.index.array,surface:/^(top|jeans|scarf|shoes)$/.test(name)?createTriangleSurface(T,g):null});}
const V=()=>new T.Vector3(),out=[];
const RAYS=48,dirs=Array.from({length:RAYS},(_,i)=>{const r=Math.sqrt((i+.5)/RAYS),q=i*2.399963229728653;return[r*Math.cos(q),r*Math.sin(q),Math.sqrt(1-r*r)];}),X=V(),Y=V(),d=V(),from=V();
for(const name of['top','jeans','scarf']){const m=parts.get(name),count=m.i.length/3,cut=new Uint8Array(count),a=V(),b=V(),c=V(),n=V(),mid=V(),memo=new Map();
 const face=t=>{a.fromBufferAttribute(m.p,m.i[t*3]);b.fromBufferAttribute(m.p,m.i[t*3+1]);c.fromBufferAttribute(m.p,m.i[t*3+2]);T.Triangle.getNormal(a,b,c,n);mid.copy(a).add(b).add(c).divideScalar(3);return n.lengthSq()>0;};
 // How much of what a triangle looks at is not its own garment: the inside of a sleeve or a waist sees little else.
 const out1=t=>{if(memo.has(t))return memo.get(t);face(t);X.set(0,1,0);if(Math.abs(n.y)>.9)X.set(1,0,0);X.cross(n).normalize();Y.crossVectors(n,X);from.copy(mid).addScaledVector(n,.004);let free=0;for(const q of dirs){d.set(0,0,0).addScaledVector(X,q[0]).addScaledVector(Y,q[1]).addScaledVector(n,q[2]);if(!m.surface.cast(from,d,null,.6))free++;}memo.set(t,free/RAYS);return free/RAYS;};
 for(let t=0;t<count;t++){if(!face(t))continue;const facing=n.clone(),hit=m.surface.cast(mid.clone().addScaledVector(n,.0015),n.clone().negate(),h=>h.faceIndex!==t&&h.normal.dot(facing)<-.4,.0095);if(hit&&out1(t)<out1(hit.faceIndex)-.2)cut[t]=1;}
 out.push([name,cut]);}
{const m=parts.get('body'),count=m.i.length/3,covers=['top','jeans','shoes'].map(n=>parts.get(n).surface),covered=new Uint8Array(m.p.count),o=V(),d=V(),bare=[];
 for(let v=0;v<m.p.count;v++){d.fromBufferAttribute(m.n,v).normalize();o.fromBufferAttribute(m.p,v).addScaledVector(d,-.004);covered[v]=covers.some(s=>s.cast(o,d,null,.034))?1:0;if(!covered[v])bare.push(V().fromBufferAttribute(m.p,v));}
 const deep=new Uint8Array(m.p.count);for(let v=0;v<m.p.count;v++)if(covered[v]){o.fromBufferAttribute(m.p,v);deep[v]=bare.every(q=>q.distanceToSquared(o)>.025*.025)?1:0;}
 const cut=new Uint8Array(count);for(let t=0;t<count;t++)cut[t]=deep[m.i[t*3]]&&deep[m.i[t*3+1]]&&deep[m.i[t*3+2]]?1:0;out.push(['body',cut]);}
const head=Buffer.alloc(8+out.length*28);head.write('RLY1');head.writeUInt32LE(out.length,4);const bits=out.map(([name,cut],i)=>{head.write(name,8+i*28);head.writeUInt32LE(cut.length,8+i*28+24);const b=Buffer.alloc(Math.ceil(cut.length/8));let gone=0;cut.forEach((v,t)=>{if(v){b[t>>3]|=1<<(t&7);gone++;}});console.log(name,cut.length,'triangles,',gone,'never seen');return b;});
fs.writeFileSync(root+'assets/models/rider/rain-layers112.bin',Buffer.concat([head,...bits]));console.log('bytes',fs.statSync(root+'assets/models/rider/rain-layers112.bin').size);
