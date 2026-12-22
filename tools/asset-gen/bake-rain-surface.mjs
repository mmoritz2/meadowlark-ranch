/* Per-vertex surface light for the Rain rider: assets/models/rider/rain-surface112.bin
   Four bytes a vertex, in the GLB's own mesh and vertex order:
     x  open sky seen from the bare character (her head, hair and body only)
     y  open sky seen with her own scarf, top, jeans and shoes on
     z  how thin the flesh is just under this point (ears, nostrils, fingers), for light passing through
     w  cavity: open sky within 12 mm, for creases, lids, lips and seams
   Header: 'RSF1', mesh count, then for each mesh a 24-byte name and a vertex count.
   Run: node tools/asset-gen/bake-rain-surface.mjs   (about a minute; no dependencies) */
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),glb=fs.readFileSync(root+'assets/models/rider/rain-f.glb'),jl=glb.readUInt32LE(12),j=JSON.parse(glb.subarray(20,20+jl)),bin=glb.subarray(28+jl);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0),st=v.byteStride;
 if(st&&st!==n*C.BYTES_PER_ELEMENT){const out=new C(a.count*n);for(let k=0;k<a.count;k++)out.set(new C(bin.buffer.slice(bin.byteOffset+o+k*st,bin.byteOffset+o+k*st+n*C.BYTES_PER_ELEMENT)),k*n);return out;}
 return new C(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+a.count*n*C.BYTES_PER_ELEMENT));};
const parts=j.nodes.filter(n=>n.mesh!=null).map(n=>{const p=j.meshes[n.mesh].primitives[0];return{name:n.name||j.meshes[n.mesh].name,pos:acc(p.attributes.POSITION),nor:acc(p.attributes.NORMAL),idx:acc(p.indices)};});
const short=p=>p.name.replace(/^Rain[_-]/,'');for(const p of parts){let lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<p.pos.length;i++){const a=i%3;lo[a]=Math.min(lo[a],p.pos[i]);hi[a]=Math.max(hi[a],p.pos[i]);}console.log(short(p),p.pos.length/3,lo.map(v=>v.toFixed(3)).join(' '),hi.map(v=>v.toFixed(3)).join(' '));}
/* a small median-split tree over triangles */
function tree(list){const T=[];for(const p of list)for(let i=0;i<p.idx.length;i+=3)T.push([0,1,2].flatMap(k=>[...p.pos.subarray(p.idx[i+k]*3,p.idx[i+k]*3+3)]));
 const tri=new Float64Array(T.length*9);T.forEach((t,i)=>tri.set(t,i*9));const order=Uint32Array.from(T,(_,i)=>i),c=a=>i=>tri[i*9+a]+tri[i*9+3+a]+tri[i*9+6+a],N=[];
 const build=(s,e)=>{const n={lo:[9,9,9],hi:[-9,-9,-9],s,e,l:null,r:null};for(let q=s;q<e;q++)for(let k=0;k<9;k++){const v=tri[order[q]*9+k],a=k%3;if(v<n.lo[a])n.lo[a]=v;if(v>n.hi[a])n.hi[a]=v;}
  if(e-s>6){const d=[0,1,2].map(a=>n.hi[a]-n.lo[a]),a=d.indexOf(Math.max(...d)),f=c(a);order.subarray(s,e).sort((x,y)=>f(x)-f(y));const m=(s+e)>>1;n.l=build(s,m);n.r=build(m,e);}return n;};
 const top=build(0,T.length);
 return(o,d,max,both)=>{let best=max;const inv=d.map(v=>1/(Math.abs(v)<1e-12?1e-12:v)),st=[top];while(st.length){const n=st.pop();let a=0,b=best;for(let k=0;k<3;k++){let t0=(n.lo[k]-o[k])*inv[k],t1=(n.hi[k]-o[k])*inv[k];if(t0>t1)[t0,t1]=[t1,t0];if(t0>a)a=t0;if(t1<b)b=t1;}if(a>b)continue;if(n.l){st.push(n.l,n.r);continue;}
  for(let q=n.s;q<n.e;q++){const g=order[q]*9,ax=tri[g],ay=tri[g+1],az=tri[g+2],ex=tri[g+3]-ax,ey=tri[g+4]-ay,ez=tri[g+5]-az,fx=tri[g+6]-ax,fy=tri[g+7]-ay,fz=tri[g+8]-az,px=d[1]*fz-d[2]*fy,py=d[2]*fx-d[0]*fz,pz=d[0]*fy-d[1]*fx,det=ex*px+ey*py+ez*pz;if(Math.abs(det)<1e-14)continue;
   const u0=o[0]-ax,u1=o[1]-ay,u2=o[2]-az,u=(u0*px+u1*py+u2*pz)/det;if(u<0||u>1)continue;const qx=u1*ez-u2*ey,qy=u2*ex-u0*ez,qz=u0*ey-u1*ex,v=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(v<0||u+v>1)continue;const t=(fx*qx+fy*qy+fz*qz)/det;if(t>1e-6&&t<best)best=t;}}return best;};}
const by=n=>parts.filter(p=>n.includes(short(p))),skin=['head','body','eyes','hair_main','hair_ponytail','hairband'],bare=tree(by(skin)),dressed=tree(by([...skin,'scarf','top','jeans','shoes'])),flesh=tree(by(['head','body']));
const RAYS=96,dirs=Array.from({length:RAYS},(_,i)=>{const r=Math.sqrt((i+.5)/RAYS),a=i*2.399963229728653;return[r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r)];});
const out=[],head=Buffer.alloc(8+parts.length*28);head.write('RSF1');head.writeUInt32LE(parts.length,4);
parts.forEach((p,pi)=>{const n=p.pos.length/3,b=new Uint8Array(n*4),name=short(p),cloth=/top|jeans|shoes|scarf/.test(name),fleshy=/head|body/.test(name),memo=new Map(),t0=Date.now();
 for(let i=0;i<n;i++){const P=[...p.pos.subarray(i*3,i*3+3)],N=[...p.nor.subarray(i*3,i*3+3)],l=Math.hypot(...N)||1;N.forEach((v,k)=>N[k]=v/l);const key=P.concat(N).map(v=>Math.round(v*2e4)).join();if(memo.has(key)){b.copyWithin(i*4,memo.get(key)*4,memo.get(key)*4+4);continue;}memo.set(key,i);
  const up=Math.abs(N[1])<.9?[0,1,0]:[1,0,0],X=[up[1]*N[2]-up[2]*N[1],up[2]*N[0]-up[0]*N[2],up[0]*N[1]-up[1]*N[0]],xl=Math.hypot(...X);X.forEach((v,k)=>X[k]=v/xl);const Y=[N[1]*X[2]-N[2]*X[1],N[2]*X[0]-N[0]*X[2],N[0]*X[1]-N[1]*X[0]];
  const O=P.map((v,k)=>v+N[k]*.0009),I=P.map((v,k)=>v-N[k]*.0006);let a=0,c=0,near=0,thin=0;
  for(const d of dirs){const D=[0,1,2].map(k=>X[k]*d[0]+Y[k]*d[1]+N[k]*d[2]),open=h=>Math.min(1,h/.26)**.75,h=cloth?.26:bare(O,D,.26),h2=dressed(O,D,.26);a+=open(h);c+=open(h2);near+=Math.min(1,Math.min(h,h2)/.012);}
  if(fleshy)for(let q=0;q<RAYS;q+=6){const d=dirs[q],D=[0,1,2].map(k=>X[k]*d[0]+Y[k]*d[1]-N[k]*d[2]);thin+=1-Math.min(1,flesh(I,D,.022)/.022);}
  b[i*4]=Math.round(a/RAYS*255);b[i*4+1]=Math.round(c/RAYS*255);b[i*4+2]=Math.round(thin/16*255);b[i*4+3]=Math.round(near/RAYS*255);}
 head.write(name,8+pi*28);head.writeUInt32LE(n,8+pi*28+24);out.push(Buffer.from(b.buffer));console.log('baked',name,n,((Date.now()-t0)/1e3).toFixed(1)+'s');});
fs.writeFileSync(root+'assets/models/rider/rain-surface112.bin',Buffer.concat([head,...out]));console.log('bytes',fs.statSync(root+'assets/models/rider/rain-surface112.bin').size);
