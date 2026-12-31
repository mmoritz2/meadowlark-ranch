/* Cheaper bodies for animals that are far away. reduceBody() lays a grid over a skinned model and lets every cell
 * keep one point per side it shows (so a thin leg stays a leg instead of folding flat) and per patch of the texture
 * (so the coat never smears across a seam). Same skeleton, same material, same clips: only mesh.geometry changes. */

/* All of it is written in steps (in-steps.mjs), so that a deer that is made while somebody rides costs a few milliseconds of
 * each picture; faceOut, reduceBody and bodySteps do the same at once. */
import {atOnce} from './in-steps.mjs?v=1';
/* Which way every corner of a model really faces, read from its triangles: corners at one spot (the two sides of a
 * texture seam) share one answer. Where a sheet lies back to back on itself there is none, and the stored normal stands.
 * Some downloaded models store part of their normals pointing inwards; those are turned round here, in place. */
export const faceOut=(T,g)=>atOnce(faceSteps(T,g));
function* faceSteps(T,g){
 if(g.userData.faceOut)return g.userData.faceOut;
 const P=g.attributes.position,N=g.attributes.normal,n=P.count,index=g.index?g.index.array:Uint32Array.from({length:n},(_,i)=>i);
 if(!g.boundingBox)g.computeBoundingBox();
 const b=g.boundingBox,q=99999/Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z,1e-9),ids=new Map(),spot=new Uint32Array(n);
 for(let i=0;i<n;i++){const k=(Math.round((P.getX(i)-b.min.x)*q)*1e5+Math.round((P.getY(i)-b.min.y)*q))*1e5+Math.round((P.getZ(i)-b.min.z)*q);let v=ids.get(k);if(v===undefined)ids.set(k,v=ids.size);spot[i]=v;if(!(i&2047))yield;}
 const sum=new Float64Array(ids.size*4);
 for(let t=0;t<index.length;t+=3){const a=index[t],c=index[t+1],d=index[t+2],ax=P.getX(a),ay=P.getY(a),az=P.getZ(a),ux=P.getX(c)-ax,uy=P.getY(c)-ay,uz=P.getZ(c)-az,wx=P.getX(d)-ax,wy=P.getY(d)-ay,wz=P.getZ(d)-az,x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx,l=Math.hypot(x,y,z);
  for(const v of [a,c,d]){const s=spot[v]*4;sum[s]+=x;sum[s+1]+=y;sum[s+2]+=z;sum[s+3]+=l;}if(t%6144===0)yield;}
 if(g.userData.faceOut)return g.userData.faceOut;   // somebody else was quicker: the normals must not be turned round twice
 const out=new Float32Array(n*3);let turned=0;
 for(let i=0;i<n;i++){const s=spot[i]*4,l=Math.hypot(sum[s],sum[s+1],sum[s+2]),x=N.getX(i),y=N.getY(i),z=N.getZ(i);
  if(l>sum[s+3]*.35){out[3*i]=sum[s]/l;out[3*i+1]=sum[s+1]/l;out[3*i+2]=sum[s+2]/l;if(x*out[3*i]+y*out[3*i+1]+z*out[3*i+2]<-.3){N.setXYZ(i,-x,-y,-z);turned++;}}
  else{out[3*i]=x;out[3*i+1]=y;out[3*i+2]=z;}}
 if(turned)N.needsUpdate=true;
 return g.userData.faceOut={normals:out,turned};
}
export const reduceBody=(T,g,part)=>atOnce(reduceSteps(T,g,part));
function* reduceSteps(T,g,part){
 const P=g.attributes.position,N=g.attributes.normal,n=P.count,index=g.index?g.index.array:Uint32Array.from({length:n},(_,i)=>i),count=index.length;
 if(!g.boundingBox)g.computeBoundingBox();
 const b=g.boundingBox,size=Math.hypot(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)*part;
 const F=(yield* faceSteps(T,g)).normals;yield;
 /* the texture's patches: corners that share triangles */
 const up=new Uint32Array(n);for(let i=0;i<n;i++)up[i]=i;const root=i=>{while(up[i]!==i){up[i]=up[up[i]];i=up[i];}return i;};
 for(let t=0;t<count;t+=3){const a=root(index[t]);up[root(index[t+1])]=a;up[root(index[t+2])]=root(a);if(t%12288===0)yield;}
 const cells=new Map(),cell=new Uint32Array(n),sum=[];
 for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),fx=F[3*i],fy=F[3*i+1],fz=F[3*i+2],nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),ax=Math.abs(fx),ay=Math.abs(fy),az=Math.abs(fz);
  const side=ax>=ay&&ax>=az?(fx<0?0:1):ay>=az?(fy<0?2:3):(fz<0?4:5),k=((Math.floor((x-b.min.x)/size)*512+Math.floor((y-b.min.y)/size))*512+Math.floor((z-b.min.z)/size))*6+side;
  let c=cells.get(k);if(c===undefined){cells.set(k,c=sum.length/7);sum.push(0,0,0,0,0,0,0);}cell[i]=c;const s=c*7;sum[s]+=x;sum[s+1]+=y;sum[s+2]+=z;sum[s+3]+=nx;sum[s+4]+=ny;sum[s+5]+=nz;sum[s+6]++;if(!(i&2047))yield;}
 const m=sum.length/7,near=new Int32Array(m).fill(-1),nearD=new Float32Array(m).fill(Infinity),groups=new Map(),of=new Uint32Array(n),best=[],bestD=[];
 for(let i=0;i<n;i++){const c=cell[i],s=c*7,q=sum[s+6],d=(P.getX(i)-sum[s]/q)**2+(P.getY(i)-sum[s+1]/q)**2+(P.getZ(i)-sum[s+2]/q)**2;if(d<nearD[c]){nearD[c]=d;near[c]=i;}
  const k=c*n+root(i);let a=groups.get(k);if(a===undefined){groups.set(k,a=best.length);best.push(i);bestD.push(d);}else if(d<bestD[a]){bestD[a]=d;best[a]=i;}of[i]=a;if(!(i&2047))yield;}
 const out=[],seen=new Set();
 const at=(c,k)=>sum[c*7+k]/sum[c*7+6];
 for(let t=0;t<count;t+=3){if(t%6144===0)yield;let a=index[t],c=index[t+1],d=index[t+2],A=cell[a],C=cell[c],D=cell[d];if(A===C||C===D||A===D)continue;
  /* a triangle that folded over is turned to face the way its corners do: left alone it would be a hole in the coat */
  const ux=at(C,0)-at(A,0),uy=at(C,1)-at(A,1),uz=at(C,2)-at(A,2),wx=at(D,0)-at(A,0),wy=at(D,1)-at(A,1),wz=at(D,2)-at(A,2);let out3=0;
  for(const q of [A,C,D]){const s=q*7,l=Math.hypot(sum[s+3],sum[s+4],sum[s+5])||1;out3+=((uy*wz-uz*wy)*sum[s+3]+(uz*wx-ux*wz)*sum[s+4]+(ux*wy-uy*wx)*sum[s+5])/l;}
  if(out3<0){[c,d]=[d,c];[C,D]=[D,C];}
  const lo=Math.min(A,C,D),k=lo===A?A+'_'+C+'_'+D:lo===C?C+'_'+D+'_'+A:D+'_'+A+'_'+C;if(seen.has(k))continue;seen.add(k);out.push(of[a],of[c],of[d]);}
 const r=new T.BufferGeometry(),v=best.length;r.name=(g.name||'animal')+' | far';
 for(const name of Object.keys(g.attributes)){const a=g.attributes[name],w=a.itemSize,whole=name==='skinIndex',A=whole?new Uint16Array(v*w):new Float32Array(v*w),skin=whole||name==='skinWeight';
  for(let j=0;j<v;j++){const i=skin?near[cell[best[j]]]:best[j],s=cell[best[j]]*7;
   if(name==='position')for(let k=0;k<3;k++)A[3*j+k]=sum[s+k]/sum[s+6];
   else if(name==='normal'){const l=Math.hypot(sum[s+3],sum[s+4],sum[s+5])||1;for(let k=0;k<3;k++)A[3*j+k]=sum[s+3+k]/l;}
   else for(let k=0;k<w;k++)A[j*w+k]=a.getComponent?a.getComponent(i,k):a[['getX','getY','getZ','getW'][k]](i);}
  r.setAttribute(name,new T.BufferAttribute(A,w));yield;}
 r.setIndex(new T.BufferAttribute(v>65535?Uint32Array.from(out):Uint16Array.from(out),1));r.boundingBox=b.clone();if(g.boundingSphere)r.boundingSphere=g.boundingSphere.clone();
 return r;
}
/* the near, middle and far body of every skinned mesh under a model, made once per file (shared by its animals) */
const made=new WeakMap();
export const bodySteps=(T,g,parts)=>atOnce(bodyWork(T,g,parts));
/** The same as work for inSteps: whoever has let it run gets the bodies at once from bodySteps. */
export function* bodyWork(T,g,parts){let s=made.get(g);if(!s){yield* faceSteps(T,g);s=[g];for(const p of parts)s.push(yield* reduceSteps(T,g,p));if(made.has(g))return made.get(g);made.set(g,s);}return s;}
/* A sphere the animal never leaves, so that the renderer can skip it when it is out of view. */
export function boundAnimal(T,root,meshes,height,length){
 root.updateWorldMatrix(true,true);const inv=new T.Matrix4(),e=root.matrixWorld,scale=new T.Vector3().setFromMatrixScale(e).x;
 for(const m of meshes){inv.copy(m.matrixWorld).invert().multiply(e);const c=new T.Vector3(0,height*.5,0).applyMatrix4(inv),k=new T.Vector3().setFromMatrixScale(inv).x;m.boundingSphere=new T.Sphere(c,Math.max(height,length)*.95*k);m.frustumCulled=true;}
 return scale;
}
