/* Two things a photograph from one side does not show.
   From a distance nobody's hidden clothes may show. Draws every resident avatar's detail levels from four sides
   (no browser, no textures) and compares which part of the photographed sheet each pixel shows with the full
   model. A cardigan that lets its lining or the trousers beneath it through fails here.
   And every strip of loose hair must face away from the head and carry the normals of that side: the material draws
   both sides, so a strip turned the other way is lit from inside, or lies in the head's own shadow, and makes hard
   dark and white streaks in the hair. */
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const DIR=new URL('../assets/models/residents/',import.meta.url),W=220,H=460,PX=240;
const LIMIT=[0,.005,.006,.04];                            // the most any detail level may show in the wrong place, as a share of the person
function read(file){
 const b=fs.readFileSync(new URL(file,DIR)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),A=j.meshes[0].primitives[0].attributes;
 const take=(i,T,c)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];return new T(Uint8Array.from(bin.subarray(v.byteOffset,v.byteOffset+a.count*c*T.BYTES_PER_ELEMENT)).buffer);};
 return {P:take(A.POSITION,Float32Array,3),N:take(A.NORMAL,Int8Array,4),U:take(A.TEXCOORD_0,Uint16Array,2),I:take(j.meshes[0].primitives[0].indices,Uint16Array,1),lods:j.extras.lods};
}
function draw({P,U,I},[start,count],yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw),z=new Float32Array(W*H).fill(-9),u=new Float32Array(W*H).fill(-1),v=new Float32Array(W*H),p=i=>[W/2+(P[i*3]*c-P[i*3+2]*s)*PX,H-8-P[i*3+1]*PX,P[i*3]*s+P[i*3+2]*c];
 for(let t=start;t<start+count;t+=3){
  const i=I[t],j=I[t+1],k=I[t+2];if(U[i*2]>.8*65535)continue;      // loose strands and glasses are see-through
  const a=p(i),b=p(j),d=p(k),D=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(D)<1e-6)continue;
  for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1])));y<=Math.min(H-1,Math.max(a[1],b[1],d[1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0])));x<=Math.min(W-1,Math.max(a[0],b[0],d[0]));x++){
   const e=((b[1]-d[1])*(x-d[0])+(d[0]-b[0])*(y-d[1]))/D,f=((d[1]-a[1])*(x-d[0])+(a[0]-d[0])*(y-d[1]))/D,g=1-e-f;if(e<0||f<0||g<0)continue;const depth=e*a[2]+f*b[2]+g*d[2],q=y*W+x;
   if(depth>z[q]){z[q]=depth;u[q]=(e*U[i*2]+f*U[j*2]+g*U[k*2])/65535;v[q]=(e*U[i*2+1]+f*U[j*2+1]+g*U[k*2+1])/65535;}
  }}
 return {u,v};
}
export function strayShare(model){                          // per level: the worst side's share of pixels in 3 x 3 patches from elsewhere on the sheet
 const worst=model.lods.map(()=>0);
 for(const yaw of [0,1.57,3.14,4.71]){
  const full=draw(model,model.lods[0],yaw);let body=0;for(const u of full.u)if(u>=0)body++;
  for(let l=1;l<model.lods.length;l++){
   const far=draw(model,model.lods[l],yaw),bad=new Uint8Array(W*H);for(let q=0;q<W*H;q++)if(full.u[q]>=0&&far.u[q]>=0&&Math.hypot((full.u[q]-far.u[q])*2.5,full.v[q]-far.v[q])>.08)bad[q]=1;
   let n=0;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){let all=1;for(let j=-1;j<2&&all;j++)for(let i=-1;i<2;i++)if(!bad[(y+j)*W+x+i]){all=0;break;}n+=all;}
   worst[l]=Math.max(worst[l],n/body);
  }}
 return worst;
}
for(const file of fs.readdirSync(DIR).filter(f=>f.endsWith('.glb')))test(file.replace('.glb','')+' keeps hidden clothes hidden at every distance',()=>{
 const share=strayShare(read(file));for(let l=1;l<share.length;l++)assert(share[l]<=LIMIT[l],`detail level ${l} shows ${(share[l]*100).toFixed(1)}% of the wrong cloth, limit ${LIMIT[l]*100}%`);
});
for(const file of fs.readdirSync(DIR).filter(f=>f.endsWith('.glb')))test(file.replace('.glb','')+' has no loose hair lit from inside',()=>{
 const {P,N,U,I,lods}=read(file),seen=new Set();let wrong=0,twice=0,inward=0,top=0,z=0,k=0;
 for(let i=1;i<P.length;i+=3)top=Math.max(top,P[i]);for(let i=0;i<P.length;i+=3)if(P[i+1]>top-.2&&U[i/3*2]<.35*65535){z+=P[i+2];k++;}z/=k;
 for(let t=lods[0][0];t<lods[0][0]+lods[0][1];t+=3){
  const v=[I[t],I[t+1],I[t+2]];if(U[v[0]*2]<.8*65535)continue;
  const [a,b,c]=v.map(i=>[P[i*3],P[i*3+1],P[i*3+2]]),e=b.map((x,i)=>x-a[i]),f=c.map((x,i)=>x-a[i]),n=[0,1,2].map(i=>v.reduce((s,q)=>s+N[q*4+i],0));
  if((e[1]*f[2]-e[2]*f[1])*n[0]+(e[2]*f[0]-e[0]*f[2])*n[1]+(e[0]*f[1]-e[1]*f[0])*n[2]<0)wrong++;
  const m=[0,1,2].map(i=>(a[i]+b[i]+c[i])/3),d=[m[0],Math.max(0,m[1]-top+.12),m[2]-z];if((d[0]*n[0]+d[1]*n[1]+d[2]*n[2])/Math.hypot(...d)<-127*3*.15)inward++;
  const key=v.map(i=>[P[i*3],P[i*3+1],P[i*3+2],U[i*2],U[i*2+1]].map(x=>x.toFixed(4)).join()).sort().join('|');if(seen.has(key))twice++;seen.add(key);
 }
 assert.equal(wrong,0,wrong+' strips are lit from inside');assert(inward<4,inward+' strips face into the head');assert(twice<20,twice+' strips are there twice');
});
