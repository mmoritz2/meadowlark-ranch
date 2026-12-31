/* The grown deer of the meadow, from the game's rigged fawn (CC BY 4.0, credited in ATTRIBUTION.md): a fawn has a
 * round skull, a button nose and huge eyes; a doe has a long, narrow muzzle, and a thinner throat.
 * Only the rest shape changes; the skeleton, the clips and the texture stay the creator's. The mesh's own axes:
 * -y nose, +z up, in centimetres. options: {muzzle: how many centimetres longer} */
const clamp01=v=>v<0?0:v>1?1:v,ss=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,k)=>a+(b-a)*k;
export async function doeBody({THREE,scene,animations,options,rest=()=>{}}){   // `rest`: see pet-autorig.js
 const long=options?.muzzle??8.5,meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});meshes.sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count);
 const body=meshes[0];if(!body)throw new Error('doe body missing');
 const g=body.geometry=body.geometry.clone(),src=g.attributes.position,n=src.count,P=new Float32Array(n*3),SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,bones=body.skeleton.bones,head=new Set(),neck=new Set();
 bones.forEach((b,i)=>{let h=false;for(let p=b;p&&p.isBone;p=p.parent)if(/head/i.test(p.name))h=true;if(h)head.add(i);else if(/neck/i.test(b.name))neck.add(i);});
 const share=(i,set)=>{let s=0;for(let k=0;k<4;k++)if(set.has(SI.getComponent(i,k)))s+=SW.getComponent(i,k);return clamp01(s);};
 const moved=new Float32Array(n);await rest();
 for(let i=0;i<n;i++){if(!(i&511)){const r=rest();if(r)await r;}let x=src.getX(i),y=src.getY(i),z=src.getZ(i);const h=share(i,head),k=share(i,neck);
  if(h>.01){   // the muzzle grows out of the face as one smooth form (both lips alike, so the mouth stays shut) and ends before the eyes
   const ear=ss(9.5,12.5,Math.abs(x))*ss(-25,-20,y),dz=z-56.6,out=Math.exp(-x*x/17-dz*dz/(dz>0?30:42)),w=h*(1-ear)*ss(-21.5,-28.5,y)*out;
   y-=w*long;z-=w*long*.16;x*=1-.20*w*ss(2,6,Math.abs(x));moved[i]=Math.min(1,w*2.5);}
  if(k>.01){x*=mix(1,.88,k);moved[i]=Math.max(moved[i],k);}
  P[3*i]=x;P[3*i+1]=y;P[3*i+2]=z;}
 const pos=new THREE.BufferAttribute(P,3);await rest();
 /* new normals where the shape changed, one per place in space so the texture's seams stay invisible */
 const key=new Map(),id=new Int32Array(n);let m=0;for(let i=0;i<n;i++){const k=Math.round(src.getX(i)*300)+'_'+Math.round(src.getY(i)*300)+'_'+Math.round(src.getZ(i)*300);let a=key.get(k);if(a===undefined)key.set(k,a=m++);id[i]=a;}
 const N=new Float32Array(m*3),ix=g.index.array,a=new THREE.Vector3(),b=a.clone(),c=a.clone();for(let t=0;t<ix.length;t+=3){a.fromBufferAttribute(pos,ix[t]);b.fromBufferAttribute(pos,ix[t+1]).sub(a);c.fromBufferAttribute(pos,ix[t+2]).sub(a);b.cross(c);for(let k=0;k<3;k++){const o=3*id[ix[t+k]];N[o]+=b.x;N[o+1]+=b.y;N[o+2]+=b.z;}}
 await rest();const old=g.attributes.normal,no=new Float32Array(n*3);for(let i=0;i<n;i++){a.fromArray(N,3*id[i]).normalize();b.fromBufferAttribute(old,i);b.lerp(a,ss(.05,.5,moved[i])).normalize().toArray(no,3*i);}
 g.setAttribute('position',pos);g.setAttribute('normal',new THREE.BufferAttribute(no,3));g.boundingBox=null;g.boundingSphere=null;
 return {scene,animations};
}
