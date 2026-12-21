/* A scan caught sitting, on its feet.
 * The museum fox sits with rump, hocks and tail grown together on the ground. Stood up by its bones, that skin hung
 * from tail to heel like a curtain and hid the hind legs. Here the animal gets a second, standing shape (one morph
 * target, same mesh and material, no extra draw call): the skin between rump and tail closes over the thighs, and the
 * hind legs below the knee are grown from its own forelegs, fur, paw and all. While it sits, the scan is right as it
 * is: the shape is off and the grown legs lie inside the forelegs they came from.
 * cfg (scan units): {paw: length kept unstretched, relax: rounds, scale:{paw,cannon,hock,shank,knee}, tail: radii of the brush from root to tip} */
export function standingShape({THREE,meshes,names,rest,pose,solve,LEGS,cfg,toB,Hs,cB,sideL}){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),s=solve(pose),M3=()=>new THREE.Matrix3(),m4=new THREE.Matrix4(),RM={};
 for(const n of names)RM[n]=M3().setFromMatrix4(m4.makeRotationFromQuaternion(s.Rw[n]));
 const joints=L=>{const n=LEGS[L];return [s.P[n[0]].clone(),s.P[n[1]].clone(),s.P[n[2]].clone(),s.P[n[2]].clone().add(rest[n[3]].clone().sub(rest[n[2]]).applyQuaternion(s.Rw[n[2]]))];};
 const tailB=['tail1','tail2','tail3'],hindB=['hipL','kneeL','hockL','hipR','kneeR','hockR'],midZ=(toB(s.P.hipL).z+toB(s.P.shoulderL).z)/2;
 const SC=Object.assign({paw:1.05,cannon:.98,hock:1.12,shank:1.35,knee:2.0},cfg.scale||{}),paw=cfg.paw??.6;
 const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
 /* a leg as a curve measured from the toe up, its joints rounded */
 const curve=J=>{const P=[J[3],J[2],J[1],J[0]],D=[0];for(let i=1;i<4;i++)D[i]=D[i-1]+P[i].distanceTo(P[i-1]);
  const raw=a=>{let i=1;while(i<3&&a>D[i])i++;return P[i-1].clone().lerp(P[i],(a-D[i-1])/(D[i]-D[i-1]));};
  const at=(a,r=.16)=>{const p=V();let w=0;for(let k=-3;k<=3;k++){const g=Math.exp(-k*k/4);p.addScaledVector(raw(a+k*r/3),g);w+=g;}return p.multiplyScalar(1/w);};
  return {D,at,dir:a=>at(a+.05).sub(at(a-.05)).normalize(),raw};};
 for(const sm of meshes){
  const g=sm.geometry,pos=g.attributes.position,nor=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=pos.count,ix=g.index.array,v=V(),q=V(),r=V();
  const key=new Map(),wid=new Int32Array(n),qk=1e5/Math.max(1e-9,Hs);let nw=0;for(let i=0;i<n;i++){const k=Math.round(pos.getX(i)*qk)+'_'+Math.round(pos.getY(i)*qk)+'_'+Math.round(pos.getZ(i)*qk);let w=key.get(k);if(w===undefined){w=nw++;key.set(k,w);}wid[i]=w;}
  const lin=new Array(nw),base=new Float32Array(nw*3),at=new Float32Array(nw*3),R0=new Float32Array(nw*3),tail=new Float32Array(nw),low=new Float32Array(nw),hind=new Uint8Array(nw),free=new Uint8Array(nw),nbr=Array.from({length:nw},()=>new Set()),W=(i,list)=>{let t=0;for(let k=0;k<4;k++)if(list.includes(names[si.getComponent(i,k)]))t+=sw.getComponent(i,k);return t;};
  for(let i=0;i<n;i++){const o=wid[i];if(lin[o])continue;const e=new Float32Array(9);let x=0,y=0,z=0;v.fromBufferAttribute(pos,i);R0.set([v.x,v.y,v.z],3*o);
   for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w<=0)continue;const nm=names[si.getComponent(i,k)];q.copy(v).sub(rest[nm]).applyMatrix3(RM[nm]).add(s.P[nm]);x+=w*q.x;y+=w*q.y;z+=w*q.z;const M=RM[nm].elements;for(let j=0;j<9;j++)e[j]+=w*M[j];}
   lin[o]=e;base.set([x,y,z],3*o);at.set([x,y,z],3*o);tail[o]=W(i,tailB);low[o]=W(i,['kneeL','hockL','kneeR','hockR']);hind[o]=toB(q.set(x,y,z)).z<midZ&&tail[o]<(cfg.tailHold??.9)?1:0;}
  for(let t=0;t<ix.length;t+=3){const a=wid[ix[t]],b=wid[ix[t+1]],d=wid[ix[t+2]];nbr[a].add(b).add(d);nbr[b].add(a).add(d);nbr[d].add(a).add(b);}
  /* the skin over the thighs: everything that was stretched, or hung on the lower leg, drawn taut */
  const far=(A,a,b)=>Math.hypot(A[3*a]-A[3*b],A[3*a+1]-A[3*b+1],A[3*a+2]-A[3*b+2]);
  for(let a=0;a<nw;a++)if(hind[a]){if(low[a]>(cfg.low??.35)){free[a]=1;continue;}for(const b of nbr[a])if(far(at,a,b)>1.45*far(R0,a,b)+.004*Hs){free[a]=1;break;}}
  for(let it=0;it<(cfg.ring??3);it++){const add=[];for(let a=0;a<nw;a++)if(!free[a]&&hind[a])for(const b of nbr[a])if(free[b]){add.push(a);break;}for(const a of add)free[a]=1;}
  for(let it=0;it<(cfg.relax??240);it++)for(let a=0;a<nw;a++){const L=nbr[a];if(!free[a]||!L.size)continue;let x=0,y=0,z=0;for(const b of L){x+=at[3*b];y+=at[3*b+1];z+=at[3*b+2];}const k=1/L.size;at[3*a]=x*k;at[3*a+1]=y*k;at[3*a+2]=z*k;}
  /* loose bits (claws, tufts) that belonged to the old feet are tucked away inside the body */
  {const seen=new Uint8Array(nw),st=[];for(let a=0;a<nw;a++)if(!free[a]){seen[a]=1;st.push(a);}while(st.length){for(const b of nbr[st.pop()])if(!seen[b]){seen[b]=1;st.push(b);}}for(let a=0;a<nw;a++)if(free[a]&&!seen[a])s.P.hips.toArray(at,3*a);}
  /* the brush: the tail lay pressed under the haunch; on its feet it is round and full. tail: radii from root to tip */
  if(cfg.tail){const T=['tail1','tail2','tail3'].map(k=>s.P[k].clone());T.push(T[2].clone().add(rest.tailTip.clone().sub(rest.tail3).applyQuaternion(s.Rw.tail3)));T.unshift(T[0].clone().lerp(s.P.hips,.35));
   const near=o=>{let best=1e9,u=0;const c=V();q.fromArray(at,3*o);for(let k=0;k<T.length-1;k++){const d=T[k+1].clone().sub(T[k]),t=Math.min(1,Math.max(0,r.copy(q).sub(T[k]).dot(d)/d.lengthSq()));r.copy(T[k]).addScaledVector(d,t);const e=r.distanceTo(q);if(e<best){best=e;u=(k+t)/(T.length-1);c.copy(r);}}return {e:best,u,c};};
   const B=24,sum=new Float32Array(B+1),cnt=new Float32Array(B+1),L=[];for(let o=0;o<nw;o++)if(tail[o]>.12||free[o]){const h=near(o);if(h.u<=0||h.e>(cfg.tailReach??.75))continue;L.push([o,h]);const b=Math.round(h.u*B);sum[b]+=h.e;cnt[b]++;}
   const R=u=>{const x=u*(cfg.tail.length-1),i=Math.min(cfg.tail.length-2,Math.floor(x));return cfg.tail[i]+(cfg.tail[i+1]-cfg.tail[i])*(x-i);};
   const mean=b=>{let a=0,c=0;for(let k=Math.max(0,b-1);k<=Math.min(B,b+1);k++){a+=sum[k];c+=cnt[k];}return c?a/c:0;};
   for(const [o,h] of L){const b0=Math.min(B-1,Math.floor(h.u*B)),m=mean(b0)+(mean(b0+1)-mean(b0))*(h.u*B-b0);if(m<1e-4)continue;const f=Math.min(3.2,Math.max(1,R(h.u)/m)),k=ss(0,.12,h.u)*Math.min(1,Math.max(tail[o]*1.6,.35));q.fromArray(at,3*o).sub(h.c).multiplyScalar(1+(f-1)*k).add(h.c).toArray(at,3*o);free[o]=1;}
   for(let it=0;it<3;it++)for(const [o,h] of L){const N=nbr[o];if(!N.size||h.u>.97)continue;let x=0,y=0,z=0;for(const b of N){x+=at[3*b];y+=at[3*b+1];z+=at[3*b+2];}const k=1/N.size;at[3*o]+=.5*(x*k-at[3*o]);at[3*o+1]+=.5*(y*k-at[3*o+1]);at[3*o+2]+=.5*(z*k-at[3*o+2]);}}
  /* the lower hind legs, copied from the forelegs */
  const extra={src:[],q:[],n:[],w:[],idx:[]};
  for(const [fL,hL] of [['fL','hL'],['fR','hR']]){const F=curve(joints(fL)),H=curve(joints(hL)),fb=LEGS[fL],hb=LEGS[hL],Lf=F.D[2],Lh=H.D[2],Lt=H.D[1]+(Lh-H.D[1])*(cfg.reach??1),map=new Map(),up=cfg.up??.35;   // reach: how far up the shank the foreleg's elbow lands
   const place=i=>{let id=map.get(i);if(id!==undefined)return id;const o=wid[i];q.fromArray(base,3*o);
    let a=0,best=1e9;for(let k=1;k<4;k++){const A=[F.D[k-1],F.D[k]],p0=F.raw(A[0]),p1=F.raw(A[1]),d=p1.clone().sub(p0),t=Math.max(k===1?-9:0,Math.min(1,r.copy(q).sub(p0).dot(d)/d.lengthSq())),e=p0.addScaledVector(d,t).distanceTo(q);if(e<best){best=e;a=A[0]+t*(A[1]-A[0]);}}
    const b=a<=paw?a:paw+(a-paw)*(Lt-paw)/(Lf-paw),df=F.dir(a),dh=H.dir(b),turn=new THREE.Quaternion().setFromUnitVectors(df,dh),hock=H.D[1];
    const sc=b<paw?SC.paw+(SC.cannon-SC.paw)*ss(0,paw,b):b<hock?SC.cannon+(SC.hock-SC.cannon)*ss(paw,hock,b):b<(hock+Lh)/2?SC.hock+(SC.shank-SC.hock)*ss(hock,(hock+Lh)/2,b):SC.shank+(SC.knee-SC.shank)*ss((hock+Lh)/2,Lh,b);
    r.copy(q).sub(F.at(a)).applyQuaternion(turn).multiplyScalar(sc).add(H.at(b));
    const e=cfg.soft??.2,foot=1-ss(hock-e,hock+e,b),thigh=ss(Lh-e,Lh+e,b),nn=nor?v.fromBufferAttribute(nor,i).applyMatrix3(M3().fromArray(lin[o])).normalize().applyQuaternion(turn).clone():null;
    id=n+extra.src.length;map.set(i,id);extra.src.push(i);extra.q.push(r.clone());extra.n.push(nn);extra.w.push([[hb[2],foot],[hb[1],1-foot-thigh],[hb[0],thigh]]);return id;};
   const keep=i=>{if(W(i,[fb[1],fb[2]])<(cfg.take??.25))return false;q.fromArray(base,3*wid[i]);const top=F.raw(Lf),d=F.dir(Lf);return r.copy(q).sub(top).dot(d)<up;};
   for(let t=0;t<ix.length;t+=3){const T=[ix[t],ix[t+1],ix[t+2]];if(T.every(keep))extra.idx.push(...T.map(place));}}
  /* written back: everything is stored in the scan's own pose, undone through the bones */
  const N=n+extra.src.length,dp=new Float32Array(N*3),dn=new Float32Array(N*3),A=M3(),At=M3(),I=M3(),inv=e=>{A.fromArray(e);At.copy(A).transpose();I.multiplyMatrices(At,A);for(const k of [0,4,8])I.elements[k]+=.004;return I.invert().multiply(At);};
  const p=o=>V(at[3*o],at[3*o+1],at[3*o+2]),fn=new Float32Array(nw*3);
  for(let t=0;t<ix.length;t+=3){const a=wid[ix[t]],b=wid[ix[t+1]],d=wid[ix[t+2]],pa=p(a),nn=p(b).sub(pa).cross(p(d).sub(pa));for(const o of [a,b,d]){fn[3*o]+=nn.x;fn[3*o+1]+=nn.y;fn[3*o+2]+=nn.z;}}
  const near=Uint8Array.from(free);for(let a=0;a<nw;a++)if(free[a])for(const b of nbr[a])near[b]=1;
  for(let i=0;i<n;i++){const o=wid[i];if(!near[o])continue;const K=inv(lin[o]);v.set(at[3*o]-base[3*o],at[3*o+1]-base[3*o+1],at[3*o+2]-base[3*o+2]).applyMatrix3(K);dp.set([v.x,v.y,v.z],3*i);
   if(nor){v.fromArray(fn,3*o).normalize().applyMatrix3(K).normalize();dn.set([v.x-nor.getX(i),v.y-nor.getY(i),v.z-nor.getZ(i)],3*i);}}
  const out={};for(const nm in g.attributes){const a=g.attributes[nm],k=a.itemSize,arr=new a.array.constructor(N*k);arr.set(a.array.subarray?a.array.subarray(0,n*k):a.array);
   for(let j=0;j<extra.src.length;j++)for(let c=0;c<k;c++)arr[(n+j)*k+c]=a.array[extra.src[j]*k+c];out[nm]=new THREE.BufferAttribute(arr,k,a.normalized);}
  for(let j=0;j<extra.src.length;j++){const i=n+j,ws=extra.w[j],e=new Float32Array(9),t=V();let k=0;out.skinIndex.setXYZW(i,0,0,0,0);out.skinWeight.setXYZW(i,0,0,0,0);
   for(const [nm,w] of ws){const M=RM[nm].elements;out.skinIndex.setComponent(i,k,names.indexOf(nm));out.skinWeight.setComponent(i,k++,w);for(let c=0;c<9;c++)e[c]+=w*M[c];t.addScaledVector(v.copy(rest[nm]).negate().applyMatrix3(RM[nm]).add(s.P[nm]),w);}
   const K=inv(e);v.copy(extra.q[j]).sub(t).applyMatrix3(K);dp.set([v.x-out.position.getX(i),v.y-out.position.getY(i),v.z-out.position.getZ(i)],3*i);
   if(nor){v.copy(extra.n[j]).applyMatrix3(K).normalize();dn.set([v.x-out.normal.getX(i),v.y-out.normal.getY(i),v.z-out.normal.getZ(i)],3*i);}}
  const G=new THREE.BufferGeometry();for(const nm in out)G.setAttribute(nm,out[nm]);G.setIndex(Array.from(ix).concat(extra.idx));G.name=g.name;G.userData=g.userData;
  G.morphAttributes.position=[new THREE.Float32BufferAttribute(dp,3)];if(nor)G.morphAttributes.normal=[new THREE.Float32BufferAttribute(dn,3)];G.morphTargetsRelative=true;
  sm.geometry=G;sm.updateMorphTargets();sm.morphTargetInfluences[0]=1;sm.userData.standShape=true;}
}
