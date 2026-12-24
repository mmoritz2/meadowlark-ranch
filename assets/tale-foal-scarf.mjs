/* A knitted scarf for the little one: one turn low round the neck, a knot on her left and two short ends that swing.
 * One mesh, one draw call. It lies where the mane has ended, so it presses no hair into her neck. */
import {jointNamed} from './horse-joints.mjs?v=akhal-4';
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
/** Fits it to her own neck. inst: the finished horse; frame: the group she stands in; withers: her height; wool: how thick her coat is there, in metres.
 * It hangs on her skin and not on one bone: where her neck bends, the turn bends with it and never floats or cuts in. */
export function createTaleScarf({THREE,inst,frame,withers,color='#3f72a8',wool=0,over=[]}){
 const bone=n=>jointNamed(inst.bones,n),names=['neck_01_014','neck_02_015','neck_03_016','head_019'].map(bone);if(names.some(b=>!b))return null;
 frame.updateMatrixWorld(true);const inv=frame.matrixWorld.clone().invert(),V=()=>new THREE.Vector3(),[root,second,third,head]=names.map(b=>b.getWorldPosition(V()).applyMatrix4(inv));
 // the ring lies square to the neck, low down, so in front it is lower than behind
 const axis=head.clone().sub(root).normalize(),centre=second.clone().lerp(third,.30),side=new THREE.Vector3(1,0,0),front=side.clone().cross(axis).normalize();if(front.z<0)front.negate();side.copy(front).cross(axis).normalize();if(side.x<0)side.negate();
 const skin=inst.skin,geo=skin.geometry,q=geo.attributes.position,SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight,p=V(),N=48,far=new Float32Array(N),mid=V(),near=[];skin.skeleton.update();
 for(let i=0;i<q.count;i++){skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld).applyMatrix4(inv);p.sub(centre);const h=p.dot(axis);if(Math.abs(h)<.075*withers&&p.length()<.25*withers)near.push({i,x:p.dot(side),y:p.dot(front),h});}
 const ring=near.filter(n=>Math.abs(n.h)<.022*withers);if(ring.length<12)return null;
 let x0=9,x1=-9,y0=9,y1=-9;for(const n of ring){x0=Math.min(x0,n.x);x1=Math.max(x1,n.x);y0=Math.min(y0,n.y);y1=Math.max(y1,n.y);}mid.set((x0+x1)/2,(y0+y1)/2,0);
 // Cloth in a turn is pulled tight: it lies on the outermost places and bridges the hollows. That is the hull of the neck, taken at its lower edge, middle and upper edge.
 const hullAt=h=>{const pts=near.filter(n=>Math.abs(n.h-h)<.016*withers).map(n=>[n.x,n.y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(pts.length<8)return null;
  const turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{const r=[];for(const q of list){while(r.length>1&&turn(r.at(-2),r.at(-1),q)<=0)r.pop();r.push(q);}r.pop();return r;},H=[...half(pts),...half([...pts].reverse())],out=new Float32Array(N);
  for(let i=0;i<N;i++){const c=Math.cos(i/N*TAU),s=Math.sin(i/N*TAU);for(let k=0;k<H.length;k++){const [ax,ay]=H[k],[bx,by]=H[(k+1)%H.length],ex=bx-ax,ey=by-ay,den=c*ey-s*ex;if(Math.abs(den)<1e-9)continue;const px=ax-mid.x,py=ay-mid.y,t=(px*ey-py*ex)/den,u=(px*s-py*c)/den;if(t>0&&u>=-1e-6&&u<=1+1e-6)out[i]=Math.max(out[i],t);}}
  for(let pass=0;pass<2;pass++){const old=out.slice();for(let i=0;i<N;i++)out[i]=Math.max(old[i],(old[(i+N-1)%N]+old[i]*2+old[(i+1)%N])/4);}return out;};
 const span=.030*withers,hulls=[hullAt(-span),hullAt(0),hullAt(span)];hulls[1]||=hulls[0]||hulls[2];if(!hulls[1])return null;hulls[0]||=hulls[1];hulls[2]||=hulls[1];far.set(hulls[1]);
 /* over: a long mane that falls down one side of her neck. The scarf is tied over it, not through it: on that side it lies as far out as the hair does. */
 const hair=new Float32Array(N);for(const o of over){const a=o.geometry?.attributes.position;if(!a)continue;o.updateWorldMatrix(true,false);const step=Math.max(1,Math.floor(a.count/60000));for(let i=0;i<a.count;i+=step){if(o.getVertexPosition)o.getVertexPosition(i,p);else p.fromBufferAttribute(a,i);p.applyMatrix4(o.matrixWorld).applyMatrix4(inv).sub(centre);if(Math.abs(p.dot(axis))>.05*withers)continue;const x=p.dot(side)-mid.x,y=p.dot(front)-mid.y,k=((Math.round(Math.atan2(y,x)/TAU*N)%N)+N)%N,l=Math.hypot(x,y)-far[k];if(l>hair[k]&&l<.07*withers)hair[k]=l;}}
 for(let pass=0;pass<3;pass++){const old=hair.slice();for(let i=0;i<N;i++)hair[i]=Math.max(old[i]*.98,(old[(i+N-1)%N]+old[i]+old[(i+1)%N])/3);}
 const out=i=>Math.max(wool*.7,hair[i%N]);
 const wide3=(i,h)=>{const t=clamp(h/span,-1.25,1.25),o=t<0?hulls[0]:hulls[2];return mix(hulls[1][i%N],o[i%N],Math.abs(t));};
 // the skin a place hangs on: the nearest points of it, mixed
 const hang=(x,y,h)=>{const best=[];for(const n of near){const d=(n.x-x)**2+(n.y-y)**2+(n.h-h)**2;if(best.length<8||d<best[best.length-1].d){best.push({d,i:n.i});best.sort((a,b)=>a.d-b.d);if(best.length>8)best.pop();}}
  const sum=new Map();for(const b of best){const w=1/(b.d+1e-5*withers*withers);for(let e=0;e<4;e++){const v=SW.getComponent(b.i,e);if(v>0)sum.set(SI.getComponent(b.i,e),(sum.get(SI.getComponent(b.i,e))||0)+v*w);}}
  const four=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4),all=four.reduce((t,f)=>t+f[1],0);while(four.length<4)four.push([0,0]);return four.map(([k,v])=>[k,v/all]);};
 const M4=()=>new THREE.Matrix4(),t4=M4(),place=(four,out)=>{out.elements.fill(0);for(const [k,w]of four)if(w>0){t4.multiplyMatrices(skin.skeleton.bones[k].matrixWorld,skin.skeleton.boneInverses[k]);for(let e=0;e<16;e++)out.elements[e]+=t4.elements[e]*w;}return out.multiply(skin.bindMatrix);};
 const thick=.024*withers,wide=.056*withers,M=12,pos=[],uv=[],index=[],si=[],sw=[],m=M4(),put=(v,four)=>{p.copy(v).applyMatrix4(frame.matrixWorld).applyMatrix4(place(four,m).invert());pos.push(p.x,p.y,p.z);for(const [k,w]of four){si.push(k);sw.push(w);}},v=V();
 const spot=(x,y,h,out=V())=>out.copy(centre).addScaledVector(side,x).addScaledVector(front,y).addScaledVector(axis,h);
 // the turn round the neck: a soft flat tube, fuller where it folds
 for(let i=0;i<=N;i++){const t=(i%N)/N*TAU,r=far[i%N]+out(i)+thick*.42,cx=mid.x+Math.cos(t)*r,cy=mid.y+Math.sin(t)*r,fold=1+.12*Math.sin(t*3+1)+.06*Math.sin(t*7),four=hang(cx,cy,0);
  for(let j=0;j<=M;j++){const u=(j%M)/M*TAU,o=Math.sign(Math.cos(u))*Math.abs(Math.cos(u))**.8*thick*.62*fold,l=Math.sin(u)*wide*.62*fold+.008*withers*Math.sin(t*2),g=wide3(i,l)-hulls[1][i%N];put(spot(cx+Math.cos(t)*(o+g),cy+Math.sin(t)*(o+g),l,v),four);uv.push(i/N*20,j/M*3.5);}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const k=i*(M+1)+j;index.push(k,k+1,k+M+1,k+1,k+M+2,k+M+1);}
 // the knot, on her left in front; the ends hang from it
 const at=.125*TAU,r=far[Math.round(at/TAU*N)%N]+Math.max(wool*.75,hair[Math.round(at/TAU*N)%N])+thick*1.0,kx=mid.x+Math.cos(at)*r,ky=mid.y+Math.sin(at)*r,knot=spot(kx,ky,-.004*withers),hold=hang(kx,ky,0);
 {const base=pos.length/3,A=8,B=12;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const f=i/A*Math.PI,g=(j%B)/B*TAU,e=Math.sin(f);v.copy(knot);v.x+=Math.cos(g)*e*thick*1.05;v.y+=Math.cos(f)*thick*1.35;v.z+=Math.sin(g)*e*thick*1.15;put(v,hold);uv.push(j/B*3,i/A*2);}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const k=base+i*(B+1)+j;index.push(k,k+1,k+B+1,k+1,k+B+2,k+B+1);}}
 // two ends, flat and doubled so that they have a back; their points move, see swing()
 const ends=[],E=9,C=5;for(const [length,spread]of [[.215,-.30],[.165,.42]]){const base=pos.length/3;for(let i=0;i<=E;i++)for(let j=0;j<C*2;j++){put(knot,hold);uv.push(j/(C*2)*4,i/E*length*20);}for(let i=0;i<E;i++)for(let j=0;j<C*2;j++){const k=base+i*C*2+j,n=base+i*C*2+(j+1)%(C*2);index.push(k,n,k+C*2,n,n+C*2,k+C*2);}
  const cap=base+E*C*2;for(let j=1;j<C*2-1;j++)index.push(cap,cap+j,cap+j+1);ends.push({base,length:length*withers,spread,angle:0,speed:0,out:0,outV:0});}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geometry.setIndex(index);geometry.boundingSphere=geo.boundingSphere;geometry.boundingBox=geo.boundingBox;
 const cloth=knit(THREE),material=new THREE.MeshPhysicalMaterial({name:'Tale scarf',color,map:cloth.map,normalMap:cloth.normal,roughness:.96,metalness:0,sheen:.45,sheenRoughness:.7,side:THREE.DoubleSide,sheenColor:new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.35)});
 const mesh=new THREE.SkinnedMesh(geometry,material);mesh.name='Tale scarf';mesh.bind(skin.skeleton,skin.bindMatrix);mesh.bindMode=skin.bindMode;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.position.copy(skin.position);mesh.quaternion.copy(skin.quaternion);mesh.scale.copy(skin.scale);(skin.parent||inst.scene).add(mesh);
 const P=geometry.attributes.position,local=V(),turn=new THREE.Quaternion(),old=V(),own=V(),back=M4(),grid=knot.clone().applyMatrix4(frame.matrixWorld).applyMatrix4(place(hold,m).invert());let primed=false,time=0;
 // the knot where it is in the world now; back: from the world into the points of the cloth
 const find=()=>{for(const [k,w]of hold)if(w>0)skin.skeleton.bones[k].updateWorldMatrix(true,false);place(hold,m);own.copy(grid).applyMatrix4(m);back.copy(m).invert();frame.getWorldQuaternion(turn);};
 function shape(){
  for(const e of ends)for(let i=0;i<=E;i++){const t=i/E,w=wide*mix(.40,.60,Math.min(1,t*2.2))*(1-.08*Math.sin(t*9)),d=thick*mix(.50,.30,t),bow=.10*Math.sin(t*3.2+e.spread*4)*e.length;
   // hangs straight down in the world, turned by the swing, and stands off her chest
   const swing=e.angle*(t+.35*t*t),x=e.spread*.34*e.length*t+Math.sin(e.out)*e.length*t,y=-e.length*t*Math.cos(swing),z=Math.sin(swing)*e.length*t+.16*e.length*Math.sin(t*2.2)+thick*.5+bow*.4;
   for(let j=0;j<C*2;j++){const f=j/(C*2)*TAU,k=(e.base+i*C*2+j);local.set(x+Math.cos(f)*w,y,z+Math.sin(f)*d).applyQuaternion(turn).add(own).applyMatrix4(back);P.setXYZ(k,local.x,local.y,local.z);}}
  P.needsUpdate=true;
 }
 find();shape();geometry.computeVertexNormals();
 // where the tube closes, both edges are lit alike
 {const n=geometry.attributes.normal;for(let i=0;i<=N;i++){const a=i*(M+1),b=a+M;n.setXYZ(b,n.getX(a),n.getY(a),n.getZ(a));}for(let j=0;j<=M;j++)n.setXYZ(N*(M+1)+j,n.getX(j),n.getY(j),n.getZ(j));}
 return {mesh,material,/* for the tests: how far the ring lies off the skin, in metres */ring:{N,M,far,hair},
  colour(c){material.color.set(c);material.sheenColor.set(c).lerp(new THREE.Color('#ffffff'),.35);},
  /** After her bones have moved. forward: metres a second she moves through the air. */
  swing(dt,forward=0,lively=0){
   time+=dt;find();const vy=primed&&dt>0?clamp((own.y-old.y)/dt,-4,4):0;old.copy(own);primed=true;
   for(const [i,e]of ends.entries()){const wind=clamp(-forward*.16,-1.25,1.25)-vy*.10*(i?1:-1)+Math.sin(time*(1.7+i*.6))*.04+Math.sin(time*(7+i))*.05*clamp(Math.abs(forward)/4+lively),k=46;e.speed+=(-(e.angle-wind)*k-e.speed*5.2)*Math.min(dt,.04);e.angle=clamp(e.angle+e.speed*Math.min(dt,.04),-1.5,1.5);e.outV+=(-(e.out-.05*Math.sin(time*2.3+i))*k-e.outV*5)*Math.min(dt,.04);e.out+=e.outV*Math.min(dt,.04);}
   shape();},
  dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
