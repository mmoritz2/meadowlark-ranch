/* A knitted scarf for the little one: one turn low round the neck, a knot on her left and two short ends that swing.
 * One mesh, one draw call. It lies where the mane has ended, so it presses no hair into her neck. */
export const TALE_SCARVES=Object.freeze([{id:'blue',col:'#3f72a8'},{id:'red',col:'#b03a35'},{id:'yellow',col:'#d8a63a'},{id:'green',col:'#4d7d4b'}].map(Object.freeze));
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
const cloths=new WeakMap();
/* Stocking stitch: rows of little v's, painted once, light and dark for the light to play on. */
function knit(THREE){
 if(cloths.has(THREE))return cloths.get(THREE);const n=64,px=new Uint8Array(n*n*4),up=new Uint8Array(n*n*4);
 const h=(x,y)=>{const u=((x/n*4)%1+1)%1,v=((y/n*4)%1+1)%1,arm=Math.abs(u-.5)*2,line=((v-arm*.55)%1+1)%1;return Math.sin(Math.PI*clamp(line*1.15))*(.55+.45*Math.sin(Math.PI*u*2)**2)*(1-.55*Math.max(0,1-Math.abs(arm-1)*7));};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,s=h(x,y),c=mix(120,255,clamp(s));px[i]=px[i+1]=px[i+2]=c;px[i+3]=255;const dx=h(x+1,y)-h(x-1,y),dy=h(x,y+1)-h(x,y-1);up[i]=clamp(128-dx*150,0,255);up[i+1]=clamp(128-dy*150,0,255);up[i+2]=220;up[i+3]=255;}
 const make=(data,srgb)=>{const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 const out={map:make(px,true),normal:make(up,false)};cloths.set(THREE,out);return out;
}
/** Fits it to her own neck. inst: the finished horse; frame: the group she stands in; withers: her height. */
export function createTaleScarf({THREE,inst,frame,withers,color='#3f72a8'}){
 const bone=n=>inst.bones.find(b=>b.name===n),carrier=bone('neck_01_014'),above=bone('neck_03_016');if(!carrier||!above)return null;
 frame.updateWorldMatrix(true,false);frame.updateMatrixWorld(true);const inv=frame.matrixWorld.clone().invert(),V=()=>new THREE.Vector3(),a=carrier.getWorldPosition(V()).applyMatrix4(inv),b=above.getWorldPosition(V()).applyMatrix4(inv);
 // the ring lies across the root of the neck, a little lower in front, where a scarf slides to
 const axis=b.clone().sub(a).normalize(),centre=a.clone().lerp(b,.30);axis.applyAxisAngle(new THREE.Vector3(1,0,0),-.30);
 const side=new THREE.Vector3(1,0,0),front=side.clone().cross(axis).normalize().negate();side.copy(axis).cross(front).normalize();
 const skin=inst.skin,q=skin.geometry.attributes.position,p=V(),N=40,far=new Float32Array(N),mid=V();skin.skeleton.update();const near=[];
 for(let i=0;i<q.count;i++){skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld).applyMatrix4(inv);p.sub(centre);if(Math.abs(p.dot(axis))<.035*withers&&p.length()<.30*withers)near.push([p.dot(side),p.dot(front)]);}
 for(const [x,y]of near){mid.x+=x/near.length;mid.y+=y/near.length;}
 for(const [x,y]of near){const k=((Math.atan2(y-mid.y,x-mid.x)/TAU+1)%1)*N,r=Math.hypot(x-mid.x,y-mid.y);for(const j of [Math.floor(k),Math.ceil(k)])far[j%N]=Math.max(far[j%N],r);}
 for(let pass=0;pass<3;pass++){const old=far.slice();for(let i=0;i<N;i++){const l=old[(i+N-1)%N],r=old[(i+1)%N];far[i]=old[i]>.01?Math.max(old[i],(l+old[i]*2+r)/4):(l+r)/2;}}
 const thick=.026*withers,wide=.052*withers,M=10,pos=[],uv=[],index=[];
 // the turn round the neck: a soft flat tube, fuller where it folds
 for(let i=0;i<=N;i++){const t=i/N*TAU,r=far[i%N]+thick*.55,cx=mid.x+Math.cos(t)*r,cy=mid.y+Math.sin(t)*r,fold=1+.14*Math.sin(t*3+1)+.08*Math.sin(t*7);for(let j=0;j<=M;j++){const u=j/M*TAU,o=Math.cos(u)*thick*.8*fold,l=Math.sin(u)*wide*.62*fold+.012*withers*Math.sin(t*2),x=cx+Math.cos(t)*o,y=cy+Math.sin(t)*o;pos.push(centre.x+side.x*x+front.x*y+axis.x*l,centre.y+side.y*x+front.y*y+axis.y*l,centre.z+side.z*x+front.z*y+axis.z*l);uv.push(i/N*18,j/M*3);}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const k=i*(M+1)+j;index.push(k,k+M+1,k+1,k+1,k+M+1,k+M+2);}
 // the knot, on the left in front
 const at=.115*TAU,r=far[Math.round(at/TAU*N)%N]+thick*1.35,knot=centre.clone().addScaledVector(side,mid.x+Math.cos(at)*r).addScaledVector(front,mid.y+Math.sin(at)*r);
 {const base=pos.length/3,A=8,B=12;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const f=i/A*Math.PI,g=j/B*TAU,s=Math.sin(f);pos.push(knot.x+Math.cos(g)*s*thick*1.15,knot.y+Math.cos(f)*thick*1.45,knot.z+Math.sin(g)*s*thick*1.25);uv.push(j/B*3,i/A*2);}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const k=base+i*(B+1)+j;index.push(k,k+1,k+B+1,k+1,k+B+2,k+B+1);}}
 // two ends, flat and doubled so that they have a back; their points move, see swing()
 const ends=[],E=9,C=5;for(const [length,spread]of [[.215,-.35],[.165,.45]]){const base=pos.length/3;for(let i=0;i<=E;i++)for(let j=0;j<C*2;j++){pos.push(0,0,0);uv.push(j/(C*2)*4,i/E*length*18);}for(let i=0;i<E;i++)for(let j=0;j<C*2;j++){const k=base+i*C*2+j,n=base+i*C*2+(j+1)%(C*2);index.push(k,k+C*2,n,n,k+C*2,n+C*2);}ends.push({base,length:length*withers,spread,angle:0,speed:0,out:0,outV:0});}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(index);
 const cloth=knit(THREE),material=new THREE.MeshPhysicalMaterial({name:'Tale scarf',color,map:cloth.map,normalMap:cloth.normal,roughness:.96,metalness:0,sheen:.6,sheenRoughness:.7,sheenColor:new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.5)});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Tale scarf';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
 const P=geometry.attributes.position,down=V(),local=V(),q1=new THREE.Quaternion(),old=V();let primed=false,time=0;
 function shape(){
  for(const e of ends)for(let i=0;i<=E;i++){const t=i/E,w=wide*mix(.42,.62,Math.min(1,t*2.2))*(1-.10*Math.sin(t*9)),d=thick*mix(.55,.34,t),bow=.10*Math.sin(t*3.2+e.spread*4)*e.length;
   // hangs straight down in the world, turned by the swing, and stands off her chest
   const swing=e.angle*(t+.35*t*t),x=e.spread*.34*e.length*t+Math.sin(e.out)*e.length*t,y=-e.length*t*Math.cos(swing),z=Math.sin(swing)*e.length*t+.10*e.length*Math.sin(t*2.2)+bow*.4;
   for(let j=0;j<C*2;j++){const f=j/(C*2)*TAU,k=(e.base+i*C*2+j);local.set(x+Math.cos(f)*w,y,z+Math.sin(f)*d).applyQuaternion(q1).add(knot);P.setXYZ(k,local.x,local.y,local.z);}}
  P.needsUpdate=true;
 }
 shape();geometry.computeVertexNormals();
 mesh.applyMatrix4(frame.matrixWorld);frame.parent?.add(mesh);(frame.parent||frame).updateWorldMatrix(true,true);carrier.attach(mesh);
 const bind=mesh.quaternion.clone();void bind;
 return {mesh,material,
  colour(c){material.color.set(c);material.sheenColor.set(c).lerp(new THREE.Color('#ffffff'),.5);},
  /** After her bones have moved. forward: metres a second she moves through the air. */
  swing(dt,forward=0,lively=0){
   time+=dt;mesh.updateWorldMatrix(true,false);mesh.matrixWorld.decompose(local,q1,down);const knotAt=local.copy(knot).applyMatrix4(mesh.matrixWorld);q1.invert();
   // which way is down for the cloth, however the neck is held
   const heading=frame.getWorldQuaternion(new THREE.Quaternion());q1.multiply(heading);
   const vy=primed&&dt>0?clamp((knotAt.y-old.y)/dt,-4,4):0;old.copy(knotAt);primed=true;
   for(const [i,e]of ends.entries()){const wind=clamp(-forward*.16,-1.25,1.25)-vy*.10*(i?1:-1)+Math.sin(time*(1.7+i*.6))*.04+Math.sin(time*(7+i))*.05*clamp(Math.abs(forward)/4+lively),k=46;e.speed+=(-(e.angle-wind)*k-e.speed*5.2)*Math.min(dt,.04);e.angle=clamp(e.angle+e.speed*Math.min(dt,.04),-1.5,1.5);e.outV+=(-(e.out-.05*Math.sin(time*2.3+i))*k-e.outV*5)*Math.min(dt,.04);e.out+=e.outV*Math.min(dt,.04);}
   shape();},
  dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
