/* A soft rope: a loop round the neck of the horse that is led, and the line from it to the saddle, which hangs in a bow when
   the two are close together and is drawn out when they are not. Metres, in the world. */
export function createRope({THREE:T,scene}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),N=26,SIDES=7,R=.0125,group=new T.Group();group.name='Steady now | rope';
 const art=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),d=x.createImageData(64,64);for(let j=0;j<64;j++)for(let i=0;i<64;i++){const u=((i+j)/64*2)%1,s=Math.sin(Math.PI*u),n=((i*73+j*151+i*j*7)%17)/17-.5,k=.52+.48*Math.sqrt(s)+n*.07,o=(j*64+i)*4;d.data[o]=226*k;d.data[o+1]=205*k;d.data[o+2]=164*k;d.data[o+3]=255;}x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
 let mat=null,line=null,loop=null,on=null;const now=new T.Matrix4(),a=V(),b=V(),p=V(),q=V(),t=V(),n1=V(),n2=V(),knot=V();
 function tube(){const g=new T.BufferGeometry(),count=(N+1)*(SIDES+1),uv=[],ix=[];for(let i=0;i<=N;i++)for(let k=0;k<=SIDES;k++)uv.push(i*3.2,k/SIDES);for(let i=0;i<N;i++)for(let k=0;k<SIDES;k++){const o=i*(SIDES+1)+k;ix.push(o,o+1,o+SIDES+1,o+1,o+SIDES+2,o+SIDES+1);}for(const n of ['position','normal'])g.setAttribute(n,new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}
 const made=g=>{const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.raycast=()=>{};group.add(m);return m;};
 /** F: the horse as boutique-wear.js measures it; ring: its measure round a body */
 function tie(F,ring){
  untie();const M=F?.neck?.(.24);if(!M||!ring)return false;const up=M.axis.clone().add(V(0,.16,0)).normalize(),C=ring(F.pts,M.c,up,V(0,0,1),{slab:.028,max:.5,bins:48});if(!C)return false;
  mat||=new T.MeshStandardMaterial({name:'Steady now | rope',map:art(),roughness:.94,metalness:0});
  const pts=[];let low=9,at=0;for(let i=0;i<44;i++){const f=i/44*Math.PI*2,v=C.point(f,.017);v.y-=.05*Math.max(0,-C.dir(f).y);pts.push(v);if(v.y<low){low=v.y;at=i;}}
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),120,R*1.12,SIDES,true),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*44);loop=made(g);loop.matrixAutoUpdate=false;
  const k=pts[at].clone();for(const [r,x,y] of [[.030,0,-.012],[.024,.012,-.038]]){const s=new T.SphereGeometry(r,12,8);s.scale(1,.8,.9);s.translate(k.x+x,k.y+y,k.z);const m=made(s);m.matrixAutoUpdate=false;m.userData.neck=true;}loop.userData.neck=true;
  const w=F.near(M.c.clone()).slice().sort((x,y)=>y[1]-x[1])[0][0],bone=F.B[F.find(/^neck_02/)]||F.B[w];on={bone,was:bone.matrixWorld.clone().invert(),from:F.scene.matrixWorld.clone(),knot:k.add(V(0,-.045,0)),sag:.5};
  line=made(tube());scene.add(group);return true;}
 function untie(){if(!on&&!line&&!loop)return;for(const m of [...group.children]){m.geometry.dispose();group.remove(m);}group.removeFromParent();on=line=loop=null;}
 /** hand: where the rider holds it; long: metres of rope between the two */
 function tick(dt,hand,long=2.9){
  if(!on)return;on.bone.updateWorldMatrix(true,false);now.copy(on.bone.matrixWorld).multiply(on.was).multiply(on.from);for(const m of group.children)if(m.userData.neck){m.matrix.copy(now);m.matrixWorldNeedsUpdate=true;}
  knot.copy(on.knot).applyMatrix4(now);line.visible=!!hand;if(!hand)return;a.copy(knot);b.copy(hand);const d=a.distanceTo(b),deep=d<long?Math.min(1.05,Math.sqrt((long*long-d*d)*.375)*.8):.03;on.sag+=(deep-on.sag)*(1-Math.exp(-Math.min(.1,dt||0)*4));
  const A=line.geometry.attributes.position,B=line.geometry.attributes.normal,at=(f,o)=>o.copy(a).lerp(b,f).setY(a.y+(b.y-a.y)*f-on.sag*4*f*(1-f));
  for(let i=0;i<=N;i++){const f=i/N;at(f,p);at(Math.min(1,f+.01),q);at(Math.max(0,f-.01),t);t.subVectors(q,t).normalize();n1.set(0,1,0).cross(t);if(n1.lengthSq()<1e-5)n1.set(1,0,0);n1.normalize();n2.crossVectors(t,n1);for(let k=0;k<=SIDES;k++){const w=k/SIDES*Math.PI*2,c=Math.cos(w),s=Math.sin(w),x=n1.x*c+n2.x*s,y=n1.y*c+n2.y*s,z=n1.z*c+n2.z*s,o=i*(SIDES+1)+k;A.setXYZ(o,p.x+x*R,p.y+y*R,p.z+z*R);B.setXYZ(o,x,y,z);}}
  A.needsUpdate=B.needsUpdate=true;}
 return {tie,untie,tick,get on(){return !!on;},knot,group};
}
