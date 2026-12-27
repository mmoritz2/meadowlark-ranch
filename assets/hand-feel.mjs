/* What her fingertips feel: how far a point is from the skin of a moving horse, near one place on him. Only a hand's
   breadth of him is followed (a few hundred points), so it costs next to nothing. Metres, in the world. */
const unitOf=(T,g)=>{g.boundingBox||g.computeBoundingBox();return g.boundingBox.getSize(new T.Vector3()).y/2;};
/** The points and faces of a skin within r of one of its points, as it was modelled: those that face about the same way,
 * and with `wide` only so far to either side of his middle. */
export function patchOf(T,geometry,i,r=.13,wide=9){
 const q=geometry.attributes.position,m=geometry.attributes.normal,ix=geometry.index,U=unitOf(T,geometry),R=r*U,W=wide*U,nx=m.getX(i),ny=m.getY(i),nz=m.getZ(i),x=q.getX(i),y=q.getY(i),z=q.getZ(i),local=new Int32Array(q.count).fill(-1),v=[],f=[];
 for(let k=0;k<q.count;k++){const a=q.getX(k)-x,b=q.getY(k)-y,c=q.getZ(k)-z;if(a*a+b*b+c*c<R*R&&Math.abs(q.getX(k))<W&&m.getX(k)*nx+m.getY(k)*ny+m.getZ(k)*nz>-.1){local[k]=v.length;v.push(k);}}
 for(let k=0;k<ix.count;k+=3){const a=local[ix.getX(k)],b=local[ix.getX(k+1)],c=local[ix.getX(k+2)];if(a>=0&&b>=0&&c>=0)f.push(a,b,c);}
 const round=v.map(()=>[]);for(let k=0;k<f.length;k+=3){round[f[k]].push(k);round[f[k+1]].push(k);round[f[k+2]].push(k);}
 return {v,f,round,w:new Float32Array(v.length*3)};
}
/** From a point on the crest down his side: a line of his points, `step` apart. side 1 = his left. */
export function downFrom(T,geometry,i,side,count=8,step=.035){
 const q=geometry.attributes.position,n=geometry.attributes.normal,u=unitOf(T,geometry),y=q.getY(i),z=q.getZ(i),out=[i];
 for(let k=1;k<count;k++){let best=1e9,at=i;for(let j=0;j<q.count;j++){if(n.getX(j)*side<.15||q.getX(j)*side<0)continue;const a=q.getY(j)-(y-k*step*u),b=q.getZ(j)-z,d=a*a+b*b;if(d<best){best=d;at=j;}}out.push(at);}
 return out;
}
const kept=new WeakMap();
export function createFeel(T){
 const a=new T.Vector3(),t=new T.Vector3(),n=new T.Vector3(),tri=new T.Triangle(new T.Vector3(),new T.Vector3(),new T.Vector3());
 const of=(g,key,make)=>{let m=kept.get(g);if(!m)kept.set(g,m=new Map());let r=m.get(key);if(!r)m.set(key,r=make());return r;};
 return {
  patch:(mesh,i,r=.13,wide=9)=>of(mesh.geometry,'p'+i+'|'+r,()=>patchOf(T,mesh.geometry,i,r,wide)),
  down:(mesh,i,side)=>of(mesh.geometry,'d'+i+'|'+side,()=>downFrom(T,mesh.geometry,i,side)),
  /** where the patch is in this picture */
  follow(mesh,P){const q=mesh.geometry.attributes.position;P.v.forEach((i,k)=>{a.fromBufferAttribute(q,i);mesh.applyBoneTransform(i,a);a.applyMatrix4(mesh.matrixWorld).toArray(P.w,k*3);});return P;},
  /** how far a point is from him: + in the air, - inside; null when it is not near this patch at all */
  gap(P,c){let b=1e9,j=-1;const w=P.w;for(let k=0;k<P.v.length;k++){const x=w[k*3]-c.x,y=w[k*3+1]-c.y,z=w[k*3+2]-c.z,d=x*x+y*y+z*z;if(d<b){b=d;j=k;}}if(j<0||b>.0225)return null;
   let best=1e9,sign=1;for(const k of P.round[j]){tri.a.fromArray(w,P.f[k]*3);tri.b.fromArray(w,P.f[k+1]*3);tri.c.fromArray(w,P.f[k+2]*3);tri.closestPointToPoint(c,t);const d=t.distanceTo(c);if(d<best-1e-6){best=d;tri.getNormal(n);sign=n.dot(a.copy(c).sub(t))<0?-1:1;}}return best===1e9?null:best*sign;}
 };
}
