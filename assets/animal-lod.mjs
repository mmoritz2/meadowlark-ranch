/* Cheaper bodies for animals that are far away. reduceBody() lays a grid over a skinned model and lets every cell
 * keep one point per side it shows (so a thin leg stays a leg instead of folding flat) and per patch of the texture
 * (so the coat never smears across a seam). Same skeleton, same material, same clips: only mesh.geometry changes. */
export function reduceBody(T,g,part){
 const P=g.attributes.position,N=g.attributes.normal,n=P.count,index=g.index?g.index.array:Uint32Array.from({length:n},(_,i)=>i),count=index.length;
 if(!g.boundingBox)g.computeBoundingBox();
 const b=g.boundingBox,size=Math.hypot(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)*part;
 /* the texture's patches: corners that share triangles */
 const up=new Uint32Array(n);for(let i=0;i<n;i++)up[i]=i;const root=i=>{while(up[i]!==i){up[i]=up[up[i]];i=up[i];}return i;};
 for(let t=0;t<count;t+=3){const a=root(index[t]);up[root(index[t+1])]=a;up[root(index[t+2])]=root(a);}
 const cells=new Map(),cell=new Uint32Array(n),sum=[];
 for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
  const side=ax>=ay&&ax>=az?(nx<0?0:1):ay>=az?(ny<0?2:3):(nz<0?4:5),k=((Math.floor((x-b.min.x)/size)*512+Math.floor((y-b.min.y)/size))*512+Math.floor((z-b.min.z)/size))*6+side;
  let c=cells.get(k);if(c===undefined){cells.set(k,c=sum.length/7);sum.push(0,0,0,0,0,0,0);}cell[i]=c;const s=c*7;sum[s]+=x;sum[s+1]+=y;sum[s+2]+=z;sum[s+3]+=nx;sum[s+4]+=ny;sum[s+5]+=nz;sum[s+6]++;}
 const m=sum.length/7,near=new Int32Array(m).fill(-1),nearD=new Float32Array(m).fill(Infinity),groups=new Map(),of=new Uint32Array(n),best=[],bestD=[];
 for(let i=0;i<n;i++){const c=cell[i],s=c*7,q=sum[s+6],d=(P.getX(i)-sum[s]/q)**2+(P.getY(i)-sum[s+1]/q)**2+(P.getZ(i)-sum[s+2]/q)**2;if(d<nearD[c]){nearD[c]=d;near[c]=i;}
  const k=c*n+root(i);let a=groups.get(k);if(a===undefined){groups.set(k,a=best.length);best.push(i);bestD.push(d);}else if(d<bestD[a]){bestD[a]=d;best[a]=i;}of[i]=a;}
 const out=[],seen=new Set();
 for(let t=0;t<count;t+=3){const a=index[t],c=index[t+1],d=index[t+2],A=cell[a],C=cell[c],D=cell[d];if(A===C||C===D||A===D)continue;
  const lo=Math.min(A,C,D),k=lo===A?A+'_'+C+'_'+D:lo===C?C+'_'+D+'_'+A:D+'_'+A+'_'+C;if(seen.has(k))continue;seen.add(k);out.push(of[a],of[c],of[d]);}
 const r=new T.BufferGeometry(),v=best.length;r.name=(g.name||'animal')+' | far';
 for(const name of Object.keys(g.attributes)){const a=g.attributes[name],w=a.itemSize,whole=name==='skinIndex',A=whole?new Uint16Array(v*w):new Float32Array(v*w),skin=whole||name==='skinWeight';
  for(let j=0;j<v;j++){const i=skin?near[cell[best[j]]]:best[j],s=cell[best[j]]*7;
   if(name==='position')for(let k=0;k<3;k++)A[3*j+k]=sum[s+k]/sum[s+6];
   else if(name==='normal'){const l=Math.hypot(sum[s+3],sum[s+4],sum[s+5])||1;for(let k=0;k<3;k++)A[3*j+k]=sum[s+3+k]/l;}
   else for(let k=0;k<w;k++)A[j*w+k]=a.getComponent?a.getComponent(i,k):a[['getX','getY','getZ','getW'][k]](i);}
  r.setAttribute(name,new T.BufferAttribute(A,w));}
 r.setIndex(new T.BufferAttribute(v>65535?Uint32Array.from(out):Uint16Array.from(out),1));r.boundingBox=b.clone();if(g.boundingSphere)r.boundingSphere=g.boundingSphere.clone();
 return r;
}
/* the near, middle and far body of every skinned mesh under a model, made once per file (shared by its animals) */
const made=new WeakMap();
export function bodySteps(T,g,parts){let s=made.get(g);if(!s){made.set(g,s=[g]);for(const p of parts)s.push(reduceBody(T,g,p));}return s;}
/* A sphere the animal never leaves, so that the renderer can skip it when it is out of view. */
export function boundAnimal(T,root,meshes,height,length){
 root.updateWorldMatrix(true,true);const inv=new T.Matrix4(),e=root.matrixWorld,scale=new T.Vector3().setFromMatrixScale(e).x;
 for(const m of meshes){inv.copy(m.matrixWorld).invert().multiply(e);const c=new T.Vector3(0,height*.5,0).applyMatrix4(inv),k=new T.Vector3().setFromMatrixScale(inv).x;m.boundingSphere=new T.Sphere(c,Math.max(height,length)*.95*k);m.frustumCulled=true;}
 return scale;
}
