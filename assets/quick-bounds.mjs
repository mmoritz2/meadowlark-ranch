/* How big a body is, quickly. Three.js multiplies four pairs of matrices for every single point of a horse to learn its box,
 * 75 to 180 thousandths of a second for one horse: everything stands still meanwhile. Here the bones are worked out once and
 * the points run through plain numbers; the answer is the same. One address only (?v=1). */
const scaleOf=a=>!a.normalized?1:a.array instanceof Uint8Array||a.array instanceof Uint8ClampedArray?1/255:a.array instanceof Uint16Array?1/65535:a.array instanceof Int16Array?1/32767:a.array instanceof Int8Array?1/127:0;
/** Where the numbers of an attribute lie: [array, step, first, factor], or null when only its own getters know. */
function row(a){if(!a)return null;const k=a.isInterleavedBufferAttribute?scaleOf({normalized:a.normalized,array:a.data.array}):scaleOf(a);if(!k)return null;return a.isInterleavedBufferAttribute?[a.data.array,a.data.stride,a.offset,k]:[a.array,a.itemSize,0,k];}
const simple=m=>!(m.geometry.morphAttributes?.position?.length)&&m.skeleton?.bones?.length>0;
/** Calls fn(x,y,z,i) for every point of a skinned body as it stands now, in the body's own space (or through the Matrix4
 *  `into`). Answers false, without a single call, when this body has something only the slow way knows. */
export function eachPoint(mesh,fn,into=null){
 if(!mesh.isSkinnedMesh||!simple(mesh))return false;
 const g=mesh.geometry.attributes,P=row(g.position),I=row(g.skinIndex),W=row(g.skinWeight);if(!P||!I||!W||I[3]!==1||g.skinIndex.itemSize<4||g.skinWeight.itemSize<4)return false;
 const {bones,boneInverses}=mesh.skeleton,M=new Float64Array(bones.length*12),b=mesh.bindMatrix.elements;
 for(let j=0;j<bones.length;j++){const w=bones[j].matrixWorld.elements,v=boneInverses[j].elements;
  for(let r=0;r<3;r++){   // world * inverse * bind, three rows of it
   const a0=w[r]*v[0]+w[4+r]*v[1]+w[8+r]*v[2],a1=w[r]*v[4]+w[4+r]*v[5]+w[8+r]*v[6],a2=w[r]*v[8]+w[4+r]*v[9]+w[8+r]*v[10],a3=w[r]*v[12]+w[4+r]*v[13]+w[8+r]*v[14]+w[12+r],o=j*12+r*4;
   M[o]=a0*b[0]+a1*b[1]+a2*b[2];M[o+1]=a0*b[4]+a1*b[5]+a2*b[6];M[o+2]=a0*b[8]+a1*b[9]+a2*b[10];M[o+3]=a0*b[12]+a1*b[13]+a2*b[14]+a3;}}
 const e=into?into.clone().multiply(mesh.bindMatrixInverse).elements:mesh.bindMatrixInverse.elements;
 const [p,ps,po,pk]=P,[ix,is,io]=I,[we,ws,wo,wk]=W,n=g.position.count;
 for(let i=0;i<n;i++){const x=p[i*ps+po]*pk,y=p[i*ps+po+1]*pk,z=p[i*ps+po+2]*pk;let X=0,Y=0,Z=0;
  for(let k=0;k<4;k++){const w=we[i*ws+wo+k]*wk;if(!w)continue;const o=ix[i*is+io+k]*12;X+=w*(M[o]*x+M[o+1]*y+M[o+2]*z+M[o+3]);Y+=w*(M[o+4]*x+M[o+5]*y+M[o+6]*z+M[o+7]);Z+=w*(M[o+8]*x+M[o+9]*y+M[o+10]*z+M[o+11]);}
  fn(e[0]*X+e[4]*Y+e[8]*Z+e[12],e[1]*X+e[5]*Y+e[9]*Z+e[13],e[2]*X+e[6]*Y+e[10]*Z+e[14],i);}
 return true;
}
/** The same for any body: what cannot go the quick way goes the old one. */
export function surface(THREE,mesh,into,fn){if(eachPoint(mesh,fn,into))return;const p=new THREE.Vector3(),n=mesh.geometry.attributes.position.count;for(let i=0;i<n;i++){mesh.getVertexPosition(i,p);if(into)p.applyMatrix4(into);fn(p.x,p.y,p.z,i);}}
/** From now on every skinned body tells its box this way. (Its ball is taken from an even sample of its points already.) */
export function installQuickBounds(THREE){
 const own=THREE.SkinnedMesh.prototype,{computeBoundingBox:box}=own;if(own.quickBounds)return;own.quickBounds=true;
 own.computeBoundingBox=function(){let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity;
  if(!eachPoint(this,(x,y,z)=>{if(x<a)a=x;if(y<b)b=y;if(z<c)c=z;if(x>d)d=x;if(y>e)e=y;if(z>f)f=z;}))return box.call(this);
  const o=this.boundingBox||=new THREE.Box3();o.min.set(a,b,c);o.max.set(d,e,f);};
}
