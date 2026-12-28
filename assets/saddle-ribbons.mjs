/* Silk ribbons tied behind the saddle: they lie over the croup while the horse stands and fly out behind it at the gallop.
   Each ribbon is a short chain of points that hangs, is carried by the wind of the ride and rests on the horse's own back,
   which is measured once on the skin. The knot follows the bone it is tied beside. */
const N=12,SUB=3,ROWS=N*SUB,GRID={x0:-.36,x1:.36,nx:31,z1:-.36,z0:-1.14,nz:33};
export function createSaddleRibbons({THREE:T,scene,kit}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),group=new T.Group();group.name='Saddle ribbons';scene.add(group);
 let on=null,t=0;const now=new T.Matrix4(),back=new T.Matrix4(),p=V(),q=V(),d=V(),side=V(),up=V(),nrm=V(),acc=V(),wind=V(),right=V(),head=V();
 /** F: the horse as boutique-wear.js measures it (points of the skin in the standing frame) */
 function backOf(F){
  const {x0,x1,nx,z0,z1,nz}=GRID,Y=new Float32Array(nx*nz).fill(-9),P=F.pts;
  /* the triangles of the skin seen from above, highest wins */
  const ix=F.skin.geometry.index,n=ix?ix.count:P.length/3,sx=(nx-1)/(x1-x0),sz=(nz-1)/(z1-z0);let top=-9;
  for(let t=0;t<n;t+=3){const a=(ix?ix.getX(t):t)*3,b=(ix?ix.getX(t+1):t+1)*3,c=(ix?ix.getX(t+2):t+2)*3;if(P[a+2]>z1+.05||P[a+2]<z0-.05||P[a+1]<.5)continue;
   const ax=(P[a]-x0)*sx,az=(P[a+2]-z0)*sz,bx=(P[b]-x0)*sx,bz=(P[b+2]-z0)*sz,cx=(P[c]-x0)*sx,cz=(P[c+2]-z0)*sz,D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(D)<1e-9)continue;
   for(let j=Math.max(0,Math.ceil(Math.min(az,bz,cz)-.001)),J=Math.min(nz-1,Math.floor(Math.max(az,bz,cz)+.001));j<=J;j++)for(let i=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.001)),I=Math.min(nx-1,Math.floor(Math.max(ax,bx,cx)+.001));i<=I;i++){
    const u=((bz-cz)*(i-cx)+(cx-bx)*(j-cz))/D,v=((cz-az)*(i-cx)+(ax-cx)*(j-cz))/D,w=1-u-v;if(u<-.01||v<-.01||w<-.01)continue;const y=u*P[a+1]+v*P[b+1]+w*P[c+1],o=j*nx+i;if(y>Y[o])Y[o]=y;if(y>top)top=y;}}
  if(top<0)return null;
  return (x,z)=>{const a=(x-x0)/(x1-x0)*(nx-1),b=(z-z0)/(z1-z0)*(nz-1);if(a<0||b<0||a>nx-1||b>nz-1)return -9;const i=Math.min(nx-2,a|0),j=Math.min(nz-2,b|0),u=a-i,v=b-j,A=j*nx+i;if(Math.min(Y[A],Y[A+1],Y[A+nx],Y[A+nx+1])<0)return -9;return (Y[A]*(1-u)+Y[A+1]*u)*(1-v)+(Y[A+nx]*(1-u)+Y[A+nx+1]*u)*v;};
 }
 function strip(){const g=new T.BufferGeometry(),pos=new Float32Array((ROWS+1)*2*3),uv=[],ix=[];for(let i=0;i<=ROWS;i++){uv.push(0,i/ROWS,1,i/ROWS);if(i<ROWS){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2);}}
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(pos.length),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}
 /* list: [{col,len}] from left to right; z: where they are tied, in metres behind the middle of the horse */
 function tie(F,list,{z=-.50,lift=.022}={}){
  untie();if(!F?.near||!list.length)return false;const at=backOf(F);if(!at)return false;
  const y=at(0,z);if(y<0)return false;const knot=V(0,y+lift,z),W=F.near(knot).slice().sort((a,b)=>b[1]-a[1])[0][0],bone=F.B[W],k=V().setFromMatrixScale(F.scene.matrixWorld).x||1,loops=kit.bow({tails:0,width:.30,loops:.42});
  const L=on={bone,at,lift,k,from:F.scene.matrixWorld.clone(),toF:F.scene.matrixWorld.clone().invert(),was:bone.matrixWorld.clone().invert(),z,cords:[],fresh:true,last:V()};
  list.forEach((r,i)=>{const x=(i-(list.length-1)/2)*.108,tied=V(x,at(x,z)+lift,z),mat=kit.satin(r.col);
   for(const s of [-1,1]){const g=strip(),m=new T.Mesh(g,mat);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;group.add(m);const len=r.len*(s<0?1:.86);
    L.cords.push({m,tied:tied.clone().add(V(s*.008,-.004,-.012)),step:len/N,w:r.w||.022,s,x,h:.010+(i*2+(s>0?1:0))*.0032,ph:i*1.9+(s>0?.8:0),P:Array.from({length:N+1},()=>V()),O:Array.from({length:N+1},()=>V()),lies:Array.from({length:N+1},()=>({v:V(0,1,0),k:0}))});}
   const b=new T.Mesh(loops,mat);b.castShadow=true;b.matrixAutoUpdate=false;b.userData.tied=new T.Matrix4().compose(tied.clone().add(V(0,.010,0)),new T.Quaternion().setFromEuler(new T.Euler(-1.12,0,(i-(list.length-1)/2)*-.34)),V(.155,.155,.155));group.add(b);});
  L.loops=loops;return true;
 }
 function untie(){if(!on)return;on.cords.forEach(c=>c.m.geometry.dispose());on.loops.dispose();group.clear();on=null;}
 function tick(dt,speed=0,wet=0){
  if(!on)return;const L=on;dt=Math.min(.05,Math.max(0,dt));t+=dt;L.bone.updateWorldMatrix(true,false);
  /* standing frame -> world as the horse is now */
  now.copy(L.bone.matrixWorld).multiply(L.was).multiply(L.from);back.copy(now).invert();
  p.setFromMatrixPosition(now);if(p.distanceTo(L.last)>2.5)L.fresh=true;L.last.copy(p);
  right.set(1,0,0).transformDirection(now);head.set(0,0,1).transformDirection(now);const fast=Math.min(1,Math.max(0,speed)/9),n=dt>.0005?Math.max(1,Math.ceil(dt/.012)):0,h=n?dt/n:0;
  for(const o of group.children)if(o.userData.tied){o.matrix.copy(now).multiply(o.userData.tied);o.matrixWorldNeedsUpdate=true;}
  for(const c of L.cords){
   const tied=q.copy(c.tied).applyMatrix4(now).clone();
   /* laid down along the back, a hand's breadth at a time; over the edge it hangs */
   if(L.fresh){let x=c.tied.x,y=c.tied.y,z=c.tied.z;for(let i=0;i<=N;i++){if(i){const dx=(c.x*1.5+c.s*.045)/N;let dz=c.step,Y=0;for(let k=0;k<4;k++){Y=L.at(x+dx,z-dz)+.007;const dy=Y-y;dz=Math.sqrt(Math.max(.0001,c.step*c.step-dy*dy-dx*dx));if(Math.abs(dy)>c.step)break;}
     if(Y<0||Math.abs(Y-y)>c.step){y-=c.step*.97;z-=c.step*.2;}else{y=Y;z-=dz;}x+=dx;}
    c.P[i].set(x,y,z).applyMatrix4(now);c.O[i].copy(c.P[i]);}}
   for(let s=0;s<n;s++){
    c.P[0].copy(tied);
    for(let i=1;i<=N;i++){const a=c.P[i],o=c.O[i],u=i/N;
     /* the air stands still, the ribbon is pulled through it; behind the horse it whirls a little */
     const wave=Math.sin(t*(9+7*fast)-i*1.05+c.ph),roll=Math.sin(t*(6.1+5*fast)-i*.8+c.ph*1.7);
     acc.set(0,-9.8,0);wind.copy(head).multiplyScalar(-(.4+24*fast)).addScaledVector(right,roll*(.6+17*fast)*u+c.x*20*fast).addScaledVector(up.set(0,1,0),(7*fast+wave*(.5+26*fast)*(.25+.75*u)));acc.add(wind);
     d.copy(a).sub(o).multiplyScalar(1-Math.min(.5,h*(3.2+3*fast)));o.copy(a);a.add(d).addScaledVector(acc,h*h);}
    for(let k=0;k<5;k++)for(let i=1;i<=N;i++){const a=c.P[i-1],b=c.P[i];d.copy(b).sub(a);const l=d.length()||1e-6,f=(l-c.step*L.k)/l;if(i===1)b.addScaledVector(d,-f);else{a.addScaledVector(d,f*.5);b.addScaledVector(d,-f*.5);}}
    for(let i=1;i<=N;i++){const lie=c.lies[i];lie.k*=.9;p.copy(c.P[i]).applyMatrix4(back);const y=L.at(p.x,p.z)+c.h;if(p.y<y+.012&&y>0&&p.y>y-.2){
      /* pushed out the shortest way: on the flank that is sideways, not up */
      const E=.024,rise=(x,z,q)=>{const a=L.at(x,z);return a>0?(a-y+c.h)/E*q:-2.5*q;},gx=(rise(p.x+E,p.z,1)+rise(p.x-E,p.z,-1))/2,gz=(rise(p.x,p.z+E,1)+rise(p.x,p.z-E,-1))/2;lie.v.set(-gx,1,-gz).normalize().transformDirection(now);lie.k=1;if(p.y>=y)continue;
      const f=(y-p.y)/(1+gx*gx+gz*gz);p.x-=gx*f;p.y+=f;p.z-=gz*f;p.applyMatrix4(now);
      /* moved out, not thrown out: what is left of its own movement is only the part along the skin */
      d.copy(c.P[i]).sub(c.O[i]).multiplyScalar(.12+.5*fast);d.addScaledVector(lie.v,-Math.min(0,d.dot(lie.v)));c.P[i].copy(p);c.O[i].copy(p).sub(d);}}
   }
   const A=c.m.geometry.attributes.position,B=c.m.geometry.attributes.normal;
   for(let i=0;i<=ROWS;i++){const u=i/ROWS,k=Math.min(N-1,i/SUB|0),f=i/SUB-k,a=c.P[Math.max(0,k-1)],b=c.P[k],e=c.P[k+1],g=c.P[Math.min(N,k+2)],f2=f*f,f3=f2*f;
    /* a smooth line through the points, and its direction */
    for(const x of ['x','y','z']){p[x]=.5*(2*b[x]+(e[x]-a[x])*f+(2*a[x]-5*b[x]+4*e[x]-g[x])*f2+(3*b[x]-a[x]-3*e[x]+g[x])*f3);d[x]=(e[x]-a[x])+2*(2*a[x]-5*b[x]+4*e[x]-g[x])*f+3*(3*b[x]-a[x]-3*e[x]+g[x])*f2;}d.normalize();
    /* flat on the skin where it lies, turning in the wind where it does not */
    const lk=c.lies[k],le=c.lies[k+1],on=lk.k*(1-f)+le.k*f,turn=(.10+.95*fast)*Math.sin(t*(5+4*fast)-u*8+c.ph)*u*(1-on);
    side.copy(right);if(on>.02){nrm.copy(lk.v).lerp(le.v,f);acc.copy(d).cross(nrm).normalize();if(acc.dot(right)<0)acc.negate();side.lerp(acc,on);}side.addScaledVector(d,-side.dot(d)).normalize();nrm.copy(d).cross(side).normalize();side.multiplyScalar(Math.cos(turn)).addScaledVector(nrm,Math.sin(turn)).normalize();up.copy(side).cross(d).normalize();
    const w=c.w*L.k*(.42+.58*Math.min(1,u*5));A.setXYZ(i*2,p.x-side.x*w,p.y-side.y*w,p.z-side.z*w);if(i===ROWS)p.addScaledVector(d,-c.w*L.k*1.3);   // cut slantwise at the end
    A.setXYZ(i*2+1,p.x+side.x*w,p.y+side.y*w,p.z+side.z*w);B.setXYZ(i*2,up.x,up.y,up.z);B.setXYZ(i*2+1,up.x,up.y,up.z);}
   A.needsUpdate=true;B.needsUpdate=true;
  }
  L.fresh=false;void wet;
 }
 return {group,tie,untie,tick,get on(){return !!on;},state:()=>on&&{cords:on.cords.length,ends:on.cords.map(c=>c.P[N].toArray().map(v=>+v.toFixed(3))),knot:on.last.toArray(),inside:on.cords.reduce((a,c)=>a+c.P.filter(v=>{p.copy(v).applyMatrix4(back);const y=on.at(p.x,p.z);return y>0&&p.y<y-.004&&p.y>y-.2;}).length,0)}};
}
