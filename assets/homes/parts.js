/* What the three new ranches are built of (assets/homes/{windfall,sundown,firelight}.js): stone, plaster, sun-baked clay, thatch, clay
   tiles, whole logs, windows that glow after dark. Every picture on them was in the game before; a wood or a wall takes its light and
   dark from the photograph and its colour from here. A Part gathers pieces and joins them by material, so a whole house is a few
   meshes; finish() is a generator, for assets/in-steps.mjs. */
export const TAU=Math.PI*2,PI=Math.PI;
export const hash=(i,s=0)=>{const v=Math.sin(i*127.1+s*311.7+17.3)*43758.5453;return v-Math.floor(v);};
export const soft=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const wave=(x,y)=>Math.sin(x*1.7+y*2.3)*.5+Math.sin(x*3.9-y*3.1+1.3)*.3+Math.sin(x*8.3+y*6.7+4)*.2;
/* the clean insides of six photographed boards, as in assets/timber-cladding.mjs */
const STRIP=[.924,.770,.616,.462,.308,.155],WIDE=.042;
export function createParts({G}){
 const W=G.world,art=W.ranchBuilderArt,K=art.kit,T=K.T,made=new Map(),glows=[];
 const pic=(path,color)=>K.tex('assets/textures/'+path,color);
 /* the photograph gives light and dark (own = how much of its own colour stays), `color` the colour */
 const dye=(m,gain,own,deep=1)=>{const lift=new T.Vector3(gain,own,deep);m.onBeforeCompile=s=>{s.uniforms.homeLift={value:lift};s.fragmentShader='uniform vec3 homeLift;\n'+s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 vec3 homeTexel=min(texture2D(map,vMapUv).rgb*homeLift.x,vec3(1.9));
 diffuseColor.rgb*=max(vec3(.05),1.0+(mix(vec3(dot(homeTexel,vec3(.34,.52,.14))),homeTexel,homeLift.y)-1.0)*homeLift.z);
#endif`);};m.customProgramCacheKey=()=>'homes-dye-1';m.userData.sameLook={homeLift:[gain,own,deep].join()};return m;};
 const surface=(name,color,{map,nor,arm,k=1,gain=1,own=0,rough=.95,metal=0,bump=.8,deep=1,tiles=false}={})=>{
  const m=new T.MeshStandardMaterial({name:'Homes | '+name,color,roughness:rough,metalness:metal,vertexColors:tiles});
  if(map)m.map=pic(map,true);if(nor){m.normalMap=pic(nor);m.normalScale=new T.Vector2(bump,bump);}if(arm){m.roughnessMap=pic(arm);m.aoMap=m.roughnessMap;m.aoMapIntensity=.5;}
  m.userData.k=k;return map?dye(m,gain,own,deep):m;};
 const wood=(name,color,gain=9.5,deep=.8)=>{const a=K.mats.aged,m=new T.MeshStandardMaterial({name:'Homes | '+name,color,roughness:.95});m.map=a.map;m.normalMap=a.normalMap;m.normalScale=new T.Vector2(.5,.5);m.roughnessMap=a.roughnessMap;m.aoMap=a.aoMap;m.aoMapIntensity=.45;m.userData.wood=true;return dye(m,gain,0,deep);};
 /* paint lies over the grain and hides most of it */
 const paint=(name,color)=>wood(name,color,9.5,.36);
 const PL={map:'village/painted_plaster_wall_diff.webp',nor:'village/painted_plaster_wall_nor_gl.webp',arm:'village/painted_plaster_wall_arm.webp'};
 const STUFF={
  stone:()=>surface('dry stone','#eee3cf',{map:'towns/drystone_diff.webp',nor:'towns/drystone_nor.webp',k:2.3,gain:2.5,own:.5,bump:1.1}),
  darkstone:()=>surface('grey field stone','#cfcac2',{map:'towns/drystone_diff.webp',nor:'towns/drystone_nor.webp',k:2.6,gain:2.1,own:.2,bump:1.2}),
  plaster:()=>surface('lime plaster','#f0e3c6',{...PL,k:2.4,gain:2.35}),
  adobe:()=>surface('sun-baked clay','#eebf98',{map:'towns/adobe_diff.webp',nor:'towns/adobe_nor.webp',k:3.1,gain:1.75,own:.35,bump:.9}),
  pale:()=>surface('whitewashed clay','#efd9b8',{map:'towns/adobe_diff.webp',nor:'towns/adobe_nor.webp',k:2.7,gain:1.75,own:.12,bump:.8}),
  tile:()=>surface('clay roof tile','#ffffff',{...PL,k:.9,gain:2.4,tiles:true,rough:.9}),
  thatch:()=>surface('reed thatch','#c4a263',{map:'builder/riet_01_diff.webp',nor:'builder/riet_01_nor_gl.webp',arm:'builder/riet_01_arm.webp',k:1.7,gain:7.2,own:.12,bump:1.25}),
  ridge:()=>surface('reed ridge','#a98647',{map:'builder/riet_01_diff.webp',nor:'builder/riet_01_nor_gl.webp',k:.8,gain:7.2,own:.1,bump:1.1}),
  terra:()=>surface('burnt clay','#b9714c',{...PL,k:1.6,gain:2.3,deep:.8}),agave:()=>surface('agave leaf','#7f9c86',{rough:.62}),
  straw:()=>K.mats.straw,iron:()=>K.mats.iron,trim:()=>surface('cut stone','#ded3bd',{map:'landmarks/limestone_diff.webp',k:1.3,gain:2.7,own:.35,deep:.7}),apple:()=>surface('ripe apple','#a8281e',{rough:.38}),pear:()=>surface('green apple','#93a83c',{rough:.42}),brass:()=>K.mats.brass,soil:()=>K.mats.soil,water:()=>K.mats.water,red:()=>K.mats.red,cloth:()=>K.mats.cloth,
  beam:()=>wood('dark oak beam','#6a4d33'),oak:()=>wood('silvered oak','#a58c6a'),honey:()=>wood('peeled log','#b98751'),cut:()=>wood('fresh cut wood','#d9b683'),dark:()=>wood('stained larch','#5a4130'),shingle:()=>wood('split shingle','#6b5b4c'),
  green:()=>paint('orchard green paint','#6f8f63'),blue:()=>paint('desert blue paint','#4f8c92'),red_:()=>paint('lodge red paint','#a4432b'),cream:()=>paint('cream paint','#efe2c4'),
  snow:()=>{const m=new T.MeshStandardMaterial({name:'Homes | settled snow',color:'#e6ebf0',roughness:.93});m.normalMap=K.mats.cloth.normalMap;m.normalScale=new T.Vector2(.10,.10);m.userData.k=.5;return m;},
  ice:()=>new T.MeshPhysicalMaterial({name:'Homes | ice water',color:'#dbe9f1',roughness:.12,transparent:true,opacity:.72,depthWrite:false}),
  soot:()=>surface('soot','#2a2624',{}),
  pane:()=>{const m=new T.MeshStandardMaterial({name:'Homes | window pane',color:'#1b272e',roughness:.07,metalness:.15,emissive:'#ffb057',emissiveIntensity:0});glows.push([m,0,1.15]);return m;},
  flame:()=>{const m=new T.MeshStandardMaterial({name:'Homes | lamp flame',color:'#ffd79a',emissive:'#ffb052',emissiveIntensity:.5,roughness:.5});glows.push([m,.5,3.2]);return m;},
 };
 const M=name=>{if(typeof name!=='string')return name;let m=made.get(name);if(!m)made.set(name,m=STUFF[name]());return m;};
 /** 0 by day, 1 in the dark: windows and lamps */
 function night(k){for(const [m,a,b]of glows)m.emissiveIntensity=a+(b-a)*k;}

 const q0=new T.Quaternion(),e0=new T.Euler(),p0=new T.Vector3(),s0=new T.Vector3(),mx=new T.Matrix4(),nm=new T.Matrix3(),v0=new T.Vector3();
 class Part{
  constructor(name){this.root=new T.Group();this.root.name='Homes | '+name;this.heap=new Map();this.solids=[];this.frame=new T.Matrix4();this.n=0;}
  /** everything after this is told from here */
  at(x=0,y=0,z=0,ry=0){this.frame.compose(p0.set(x,y,z),q0.setFromEuler(e0.set(0,ry,0)),s0.set(1,1,1));return this;}
  /** uv: 'plan' from the place in metres, 'wood' along the grain, null as the shape has it */
  put(geo,mat,x=0,y=0,z=0,rot=null,uv='plan',scale=null){
   const m=M(mat);let g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();const P=g.attributes.position,N=g.attributes.normal,c=P.count,k=m.userData.k||m.userData.metres||1,i0=++this.n;
   if(m.userData.wood&&uv==='plan')uv='wood';
   if(uv){const U=new Float32Array(c*2);
    if(uv==='wood'){g.computeBoundingBox();const b=g.boundingBox,d=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],o=[b.min.x,b.min.y,b.min.z],A=d[1]>=d[0]&&d[1]>=d[2]?1:d[2]>d[0]?2:0,R=[0,1,2].filter(a=>a!==A),sh=hash(i0,3)*7,st=STRIP[hash(i0,5)*6|0];
     for(let i=0;i<c;i++){const p=[P.getX(i),P.getY(i),P.getZ(i)],n=[Math.abs(N.getX(i)),Math.abs(N.getY(i)),Math.abs(N.getZ(i))],a=n[R[0]]>n[R[1]]?R[1]:R[0];U[i*2]=p[A]/1.8+sh;U[i*2+1]=st+((p[a]-o[a])/(d[a]||1)-.5)*WIDE*Math.min(1,.35+d[a]*4);}}
    else{const ox=hash(i0,7)*5,oy=uv==='level'?0:hash(i0,9)*5;for(let i=0;i<c;i++){const nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i)),nz=Math.abs(N.getZ(i)),X=P.getX(i),Y=P.getY(i),Z=P.getZ(i);if(ny>nx&&ny>nz){U[i*2]=X/k+ox;U[i*2+1]=Z/k;}else if(nx>nz){U[i*2]=Z/k+ox;U[i*2+1]=Y/k+oy;}else{U[i*2]=X/k+ox;U[i*2+1]=Y/k+oy;}}}
    g.setAttribute('uv',new T.BufferAttribute(U,2));}
   mx.compose(p0.set(x,y,z),q0.setFromEuler(rot?e0.set(...rot):e0.set(0,0,0)),scale?s0.set(...scale):s0.set(1,1,1)).premultiply(this.frame);g.applyMatrix4(mx);
   if(!this.heap.has(m))this.heap.set(m,[]);this.heap.get(m).push(g);return this;}
  /** a body to bump into, no picture */
  solid(w,h,d,x=0,y=0,z=0,ry=0){mx.compose(p0.set(x,y+h/2,z),q0.setFromEuler(e0.set(0,ry,0)),s0.set(1,1,1)).premultiply(this.frame);this.solids.push({min:[-w/2,-h/2,-d/2],max:[w/2,h/2,d/2],matrix:mx.toArray()});return this;}
  /** a box with its edges taken off; plain when it is thin */
  box(w,h,d,mat,x=0,y=0,z=0,rot=null,r=.012){return this.put(Math.min(w,h,d)<.045||!r?new T.BoxGeometry(w,h,d):soften(w,h,d,r),mat,x,y,z,rot);}
  cyl(a,b,h,mat,x=0,y=0,z=0,rot=null,n=14,open=false){return this.put(new T.CylinderGeometry(a,b,h,n,1,open),mat,x,y,z,rot);}
  beam(a,b,w,d,mat){const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().add(B).multiplyScalar(.5),L=A.distanceTo(B),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(v0.set(0,1,0),B.sub(A).normalize()));return this.box(w,L,d,mat,mid.x,mid.y,mid.z,[e.x,e.y,e.z]);}
  /** a whole trunk from a to b, not quite straight and not quite round, with its rings to be seen at both ends */
  log(a,b,r,mat='honey',end='cut'){
   const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),i=++this.n,m=M(mat),dir=B.clone().sub(A).normalize(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(v0.set(0,1,0),dir)),mid=A.add(B).multiplyScalar(.5),nh=Math.max(1,Math.min(5,Math.round(L/1.6)));
   const g=new T.CylinderGeometry(r,r,L,12,nh,true),P=g.attributes.position,U=g.attributes.uv,s1=STRIP[hash(i,1)*6|0],sh=hash(i,2)*5;
   for(let j=0;j<P.count;j++){const y=P.getY(j),t=y/L+.5,an=Math.atan2(P.getZ(j),P.getX(j)),k=(1+.05*(hash(i,4)-.5)*(t-.5)*4)*(1+.022*Math.sin(an*2+i)+.016*Math.sin(an*3+y*2.1+i*2)),bend=Math.sin(t*PI)*r*.10*(hash(i,6)-.5);P.setX(j,P.getX(j)*k+bend);P.setZ(j,P.getZ(j)*k);const u=U.getX(j);U.setXY(j,y/1.8+sh,s1+(Math.abs(u*2-1)-.5)*WIDE);}
   g.computeVertexNormals();this.put(g,m,mid.x,mid.y,mid.z,[e.x,e.y,e.z],null);
   if(end)for(const q of[-1,1]){const c=new T.CircleGeometry(r*.985,12);c.rotateX(-PI/2*q);this.put(c,end,mid.x+dir.x*q*L/2,mid.y+dir.y*q*L/2,mid.z+dir.z*q*L/2,[e.x,e.y,e.z]);}
   return this;}
  /** a tube along points */
  tube(points,r,mat,n=6){return this.put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(6,points.length*4),r,n,false),mat);}
  lathe(points,mat,x=0,y=0,z=0,n=24){return this.put(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),mat,x,y,z);}
  ball(rx,ry,rz,mat,x,y,z,rot=null,n=12){return this.put(new T.SphereGeometry(1,n,Math.max(5,n*.6|0)),mat,x,y,z,rot,'plan',[rx,ry,rz]);}
  /** a scanned thing of the ranch builder, joined with the rest */
  scan(id,{x=0,y=0,z=0,ry=0,...size}){
   const box={root:new T.Group(),add(g,...p){g.position.set(p[0]||0,p[1]||0,p[2]||0);g.rotation.y=p[3]||0;this.root.add(g);return g;}};if(!K.scan(box,id,{...size,x,y,z,ry}))return false;
   box.root.updateMatrixWorld(true);box.root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const from=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),g=new T.BufferGeometry();for(const a of['position','normal','uv'])if(from.attributes[a])g.setAttribute(a,plain(from.attributes[a]));g.applyMatrix4(o.matrixWorld);g.applyMatrix4(this.frame);if(!this.heap.has(o.material))this.heap.set(o.material,[]);this.heap.get(o.material).push(g);from.dispose();});return true;}
  /** a ready thing of the ranch builder as it is (its own meshes) */
  prop(type,x,y,z,ry=0,k=1){const g=art.create(type);if(!g)return null;mx.compose(p0.set(x,y,z),q0.setFromEuler(e0.set(0,ry,0)),s0.set(k,k,k)).premultiply(this.frame);mx.decompose(g.position,g.quaternion,g.scale);this.root.add(g);return g;}
  *finish(){for(const [m,list]of this.heap){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=m.vertexColors?new Float32Array(n*3):null;let o=0,k=0;
    for(const g of list){const c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);if(C){if(g.attributes.color)C.set(g.attributes.color.array,o*3);else C.fill(1,o*3,(o+c)*3);}o+=c;g.dispose();if(++k%60===0)yield;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('uv',new T.BufferAttribute(U,2));if(C)geo.setAttribute('color',new T.BufferAttribute(C,3));geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,m);mesh.name=m.name;mesh.castShadow=!m.transparent;mesh.receiveShadow=true;this.root.add(mesh);yield;}
   this.heap.clear();if(this.solids.length)this.root.userData.solidParts=this.solids;return this.root;}
 }
 /* scans come packed: whole numbers become metres again */
 const plain=a=>{const o=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)o[i*a.itemSize+j]=a.getComponent(i,j);return new T.BufferAttribute(o,a.itemSize);};
 function soften(w,h,d,r){r=Math.min(r,w*.2,h*.2,d*.2);const g=new T.BoxGeometry(1,1,1,3,3,3).toNonIndexed(),p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),sx=Math.sign(x),sy=Math.sign(y),sz=Math.sign(z),ex=Math.abs(x)>.3?1:0,ey=Math.abs(y)>.3?1:0,ez=Math.abs(z)>.3?1:0;
   /* the three rows of the face: the outer ones lie r from the edge */
   const at=(v,half,on)=>Math.abs(v)>.4?Math.sign(v)*half:Math.sign(v)*(half-r);let X=at(x,w/2),Y=at(y,h/2),Z=at(z,d/2);const edge=(Math.abs(x)>.4)+(Math.abs(y)>.4)+(Math.abs(z)>.4);
   if(edge>1){const c=[sx*(w/2-r),sy*(h/2-r),sz*(d/2-r)],q=[X-c[0],Y-c[1],Z-c[2]],l=Math.hypot(...q)||1;X=c[0]+q[0]/l*r;Y=c[1]+q[1]/l*r;Z=c[2]+q[2]/l*r;n.setXYZ(i,q[0]/l,q[1]/l,q[2]/l);}
   p.setXYZ(i,X,Y,Z);}
  return g;}

 /* ---- walls ---- */
 /** a wall standing in the frame's x-y plane. top: its height, or points [x,y] from right to left; holes {x,y,w,h,arch}: the middle of the foot, arch = how high the round part is */
 function wall(b,{w,h,t=.4,mat='stone',holes=[],top=null,x=0,y=0,z=0,ry=0,edge=0,solid=true}){
  const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);for(const p of top||[[w/2,h],[-w/2,h]])s.lineTo(...p);s.closePath();
  for(const o of holes){const p=new T.Path(),l=o.x-o.w/2,r=o.x+o.w/2,f=Math.max(o.y||0,.001),up=f+o.h-(o.arch||0);p.moveTo(l,f);p.lineTo(l,up);if(o.arch)p.absellipse(o.x,up,o.w/2,o.arch,PI,0,true);else p.lineTo(r,up);p.lineTo(r,f);p.closePath();s.holes.push(p);}
  const g=new T.ExtrudeGeometry(s,{depth:t-edge*2,bevelEnabled:edge>0,bevelSize:edge,bevelThickness:edge,bevelOffset:-edge,bevelSegments:2,curveSegments:14});g.translate(0,0,-t/2+edge);b.put(g,mat,x,y,z,[0,ry,0],'level');
  if(solid){const c=Math.cos(ry),n=Math.sin(ry);let from=-w/2;const put=(a,e)=>{if(e-a>.05)b.solid(e-a,h||3,t,x+(a+e)/2*c,y,z-(a+e)/2*n,ry);};for(const o of holes.filter(o=>(o.y||0)<.3).sort((p,q)=>p.x-q.x)){put(from,o.x-o.w/2);from=o.x+o.w/2;}put(from,w/2);}
  return b;}
 /** cut corner stones, long and short in turn */
 function quoins(b,x,z,y0,y1,{a=.46,c=.28,d=.44,mat='trim',proud=.035,sx=1,sz=1}={}){const n=Math.round((y1-y0)/.31),h=(y1-y0)/n;for(let i=0;i<n;i++){const long=i%2?a:c,wide=i%2?c:a;b.box(long+proud,h-.014,wide+proud,mat,x-sx*(long/2-proud/2)+sx*.0,y0+(i+.5)*h,z-sz*(wide/2-proud/2),null,.022);}}
 /** planks side by side, w wide and h high, standing or lying */
 function planks(b,w,h,t,mat,x,y,z,{lie=false,pitch=.17,gap=.005,ry=0}={}){const n=Math.max(1,Math.round((lie?h:w)/pitch)),c=Math.cos(ry),s=Math.sin(ry);for(let i=0;i<n;i++){const q=((i+.5)/n-.5);if(lie)b.box(w,h/n-gap,t,mat,x,y+q*h,z,[0,ry,0],.008);else b.box(w/n-gap,h,t,mat,x+q*w*c,y,z-q*w*s,[0,ry,0],.008);}}
 /** logs one on another between two ends, with room for doors and windows; the corners of two walls cross when `half` differs */
 function logs(b,{w,n,r=.17,x=0,y=0,z=0,ry=0,half=0,over=.32,holes=[],mat='honey',upto=null}){const c=Math.cos(ry),s=Math.sin(ry),step=r*1.82;
  for(let i=0;i<n;i++){const Y=y+(i+half)*step+r,rel=Y-y,L=upto?Math.min(w/2+over,upto(rel)):w/2+over;if(L<.2)continue;let runs=[[-L,L]];
   for(const o of holes)if(rel>(o.y||0)-r*.4&&rel<(o.y||0)+o.h+r*.4)runs=runs.flatMap(([a,e])=>{const l=o.x-o.w/2,q=o.x+o.w/2;if(q<=a||l>=e)return[[a,e]];return[[a,l],[q,e]].filter(([f,t])=>t-f>.06);});
   for(const [a,e]of runs)b.log([x+a*c,Y,z-a*s],[x+e*c,Y,z-e*s],r*(.95+.10*hash(i,ry*3+x)),mat);}
  let from=-w/2;const put=(a,e)=>{if(e-a>.05)b.solid(e-a,n*step,r*2,x+(a+e)/2*c,y,z-(a+e)/2*s,ry);};for(const o of holes.filter(o=>(o.y||0)<.3).sort((p,q)=>p.x-q.x)){put(from,o.x-o.w/2);from=o.x+o.w/2;}put(from,w/2);}

 /* ---- roofs ---- */
 /** a thick soft roof (thatch, snow) whose ridge runs along x: half = from the ridge to the eave, lift(s,u) raises it (u −1…1), edge(s,side) lets the eave wander */
 function sheet(b,{len,half,rise,y,z=0,x=0,thick=.36,mat='thatch',ns=40,nu=22,lift=()=>0,edge=()=>0,k=1.7,ry=0,round=.10,droop=.06,ends=.3}){
  const M2=2*(nu+1)+2,P=[],U=[],I=[],line=i=>{const s=-len/2+len*i/ns,top=[],low=[];for(let j=0;j<=nu;j++){const u=-1+2*j/nu,a=Math.abs(u),hw=half+edge(s,Math.sign(u)),v=y+rise*(1-(Math.sqrt(u*u+round*round)-round)/(Math.sqrt(1+round*round)-round))+lift(s,u)-droop*soft(.82,1,a);top.push([s,v,u*hw]);low.push([s,v-thick*(1-.22*soft(.7,1,a)),u*(hw-.10*thick*soft(.8,1,a))]);}
   const e=(t,l,q)=>[s,(t[1]+l[1])/2-thick*.02,Math.max(Math.abs(t[2]),Math.abs(l[2]))*q+q*thick*.20];return[...top,e(top[nu],low[nu],1),...low.reverse(),e(top[0],low[nu],-1)];};
  const rows=[];for(let i=0;i<=ns;i++)rows.push(line(i));
  for(const r of rows){let l=0;r.forEach((p,j)=>{if(j)l+=Math.hypot(p[1]-r[j-1][1],p[2]-r[j-1][2]);P.push(...p);U.push(p[0]/k,l/k);});}
  for(let i=0;i<ns;i++)for(let j=0;j<M2;j++){const a=i*M2+j,c=i*M2+(j+1)%M2;I.push(a,c,a+M2,c,c+M2,a+M2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();b.put(g,mat,x,0,z,[0,ry,0],null);
  /* the two ends: cut straight, a little swollen in the middle */
  for(const q of[0,1]){const r=rows[q?ns:0],E=[],V=[],J=[],o=(q?1:-1)*thick*ends;for(let j=0;j<=nu;j++){const t=r[j],l=r[M2-2-j];for(const [f,d]of[[0,0],[.3,.8],[.7,.8],[1,0]]){E.push(t[0]+o*d,t[1]+(l[1]-t[1])*f,t[2]+(l[2]-t[2])*f);V.push((t[2]+t[1]*.4)/k,(t[1]-thick*f)/k);}}
   for(let j=0;j<nu;j++)for(let f=0;f<3;f++){const a=j*4+f,c=a+4;q?I2(J,a,c,a+1,c+1):I2(J,a,a+1,c,c+1);}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(E,3));e.setAttribute('uv',new T.Float32BufferAttribute(V,2));e.setIndex(J);e.computeVertexNormals();b.put(e,mat,x,0,z,[0,ry,0],null);}
  return b;}
 const I2=(J,a,b,c,d)=>J.push(a,b,c,b,d,c);
 const CLAY=['#b9683f','#c67a4c','#a4573a','#d18f5f','#bd7046','#8f4c36','#cc8453','#dba271'].map(c=>new T.Color(c));
 /** one slope of clay tiles: its upper edge at (x,y,z), going down along the frame's +z turned by ry */
 function tiles(b,{len,run,drop,x=0,y=0,z=0,ry=0,pitch=.235,row=.33,seed=1,high=.040}){
  const cols=Math.max(2,Math.round(len/pitch)),p=len/cols,L=Math.hypot(run,drop),rows=Math.max(2,Math.round(L/row)),q=L/rows,ny=run/L,nz=drop/L,S=6,P=[],C=[],U=[],I=[];
  for(let r=0;r<rows;r++){const base=P.length/3,N=cols*S+1;for(let l=0;l<3;l++)for(let i=0;i<N;i++){const c=Math.min(cols-1,i/S|0),t=(r+(l?1:0))*q+(l?.035+.012*hash(c+r*61,seed+3):0),h=high*Math.cos(i/S*TAU)+(l===1?.034:l===2?.004:.0)+.006*(hash(c+r*97,seed)-.5),X=-len/2+i*p/S;
     P.push(X,-t*drop/L+h*ny,t*run/L+h*nz);U.push(X/.9,t/.9);const col=CLAY[hash(c+r*131,seed+7)*CLAY.length|0],sh=l===2?.45:l===0?.62:.92+.16*hash(c+r*17,seed+9),dip=.80+.20*(Math.cos(i/S*TAU)*.5+.5);C.push(col.r*sh*dip,col.g*sh*dip,col.b*sh*dip);}
   for(let l=0;l<2;l++)for(let i=0;i<N-1;i++){const a=base+l*N+i;I.push(a,a+N,a+1,a+1,a+N,a+N+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();b.put(g,'tile',x,y,z,[0,ry,0],null);return b;}
 /** round tiles along a ridge from a to b */
 function ridgeTiles(b,a,c,r=.125,seed=2){const A=new T.Vector3(...a),B=new T.Vector3(...c),L=A.distanceTo(B),n=Math.max(1,Math.round(L/.36)),d=B.clone().sub(A).normalize(),ry=Math.atan2(d.x,d.z),tilt=-Math.asin(d.y);
  for(let i=0;i<n;i++){const g=new T.CylinderGeometry(r*1.06,r*.94,L/n+.05,9,1,true,-PI/2,PI),m=A.clone().addScaledVector(d,(i+.5)*L/n),col=CLAY[hash(i,seed)*CLAY.length|0],k=new Float32Array(g.attributes.position.count*3);for(let j=0;j<k.length;j+=3){k[j]=col.r;k[j+1]=col.g;k[j+2]=col.b;}g.setAttribute('color',new T.BufferAttribute(k,3));g.rotateX(-PI/2);g.rotateZ(PI);g.scale(1,-1,1);flip(g);b.put(g,'tile',m.x,m.y,m.z,[tilt,ry,0],null);}}
 /* a mirrored shape has its faces inside out */
 const flip=g=>{const i=g.index;if(i)for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+1));i.setX(k+1,a);}const n=g.attributes.normal;g.computeVertexNormals();return n;};

 /* ---- what goes into a wall; (x,y,z) = middle of the foot of the opening, on the face of the wall, looking along +z of the frame turned by ry ---- */
 const turned=(b,x,y,z,ry,fn)=>{const keep=b.frame.clone();b.frame.multiply(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(1,1,1)));fn();b.frame.copy(keep);};
 function window_(b,{x=0,y=0,z=0,ry=0,w=1,h=1.1,t=.4,frame='oak',shutter=null,sill='trim',across=1,down=2,arch=0,box=null,open=2.5}){turned(b,x,y,z,ry,()=>{
   const f=.075,d=-t*.42;b.put(new T.PlaneGeometry(w,h),'pane',0,h/2,d-.03);
   for(const q of[-1,1])b.box(f,h,.10,frame,q*(w/2-f/2),h/2,d);b.box(w,f,.10,frame,0,h-f/2,d);b.box(w,f,.12,frame,0,f/2,d+.01);
   for(let i=1;i<=across;i++)b.box(.045,h-f,.06,frame,-w/2+i*w/(across+1),h/2,d,null,.006);for(let i=1;i<=down;i++)b.box(w-f,.032,.05,frame,0,i*h/(down+1),d,null,0);
   if(arch){const g=new T.TorusGeometry(w/2-f/2,f/2,6,16,PI);g.scale(1,arch/(w/2),1.2);b.put(g,frame,0,h-arch,d);}
   if(sill)b.box(w+.26,.09,.24,sill,0,-.045,.06,null,.018);
   if(shutter)for(const q of[-1,1])turned(b,q*(w/2+.02),0,.035,0,()=>turned(b,0,0,0,q*(open-PI),()=>{const W2=w/2-.02;for(let i=0;i<3;i++)b.box(W2/3-.006,h+.03,.036,shutter,-q*(-(i+.5)*W2/3),h/2,0,null,0);for(const v of[.2,.8]){b.box(W2-.03,.07,.024,shutter,q*W2/2,h*v,.03,null,0);b.box(W2*.62,.028,.012,'iron',q*W2*.31,h*v,.048,null,0);}}));
   if(box)flowerBox(b,0,-.02,.24,w+.08,box);});}
 function door(b,{x=0,y=0,z=0,ry=0,w=1.05,h=2.1,t=.4,mat='green',frame='beam',arch=0,step=true,glass=false}){turned(b,x,y,z,ry,()=>{
   const d=-t*.36,n=Math.round(w/.17);b.box(w,h,.03,'soot',0,h/2,d-.06,null,0);
   for(let i=0;i<n;i++){const q=(i+.5)/n-.5,top=arch?h-arch+arch*Math.sqrt(Math.max(0,1-q*q*4)):h;b.box(w/n-.006,top-.03,.055,mat,q*w,top/2,d,null,.008);}
   for(const v of[.22,.78]){const L=w*.74;b.box(L,.055,.014,'iron',-w/2+L/2+.03,h*v*(arch?.92:1),d+.035,null,0);b.cyl(.045,.045,.012,'iron',-w/2+L+.03,h*v*(arch?.92:1),d+.036,[PI/2,0,0],10);}
   b.put(new T.TorusGeometry(.062,.011,6,16),'iron',w*.36,h*.47,d+.05);b.cyl(.026,.026,.03,'iron',w*.36,h*.47+.062,d+.045,[PI/2,0,0],8);
   if(glass){b.put(new T.PlaneGeometry(w*.42,h*.26),'pane',0,h*.76,d+.031);for(const q of[-1,1])b.box(.035,h*.28,.03,mat,q*w*.21,h*.76,d+.04,null,0);for(const v of[.62,.9])b.box(w*.46,.035,.03,mat,0,h*v,d+.04,null,0);b.box(.022,h*.26,.02,mat,0,h*.76,d+.04,null,0);}
   if(frame&&!arch){for(const q of[-1,1])b.box(.13,h+.06,.20,frame,q*(w/2+.055),h/2,-.03);b.box(w+.40,.20,.24,frame,0,h+.10,-.02);}
   if(step){b.box(w+.55,.16,.62,'trim',0,-.02,.24,null,.03);}});}
 /** the lower half of a stable door */
 function halfDoor(b,{x,y=0,z,w=2.5,h=1.16,mat='green',trim=mat}){const n=Math.round(w/.18);for(let i=0;i<n;i++)b.box(w/n-.005,h-.06,.042,mat,x+((i+.5)/n-.5)*w,y+h/2,z,null,.007);
  for(const v of[.11,h-.09])b.box(w,.13,.035,trim,x,y+v,z+.036,null,.008);for(const q of[-1,0,1])b.box(.12,h-.24,.032,trim,x+q*(w/2-.06),y+h/2,z+.035,null,.008);
  for(const q of[-1,1]){b.beam([x+q*.05,y+.17,z+.036],[x+q*(w/2-.10),y+h-.17,z+.036],.095,.028,trim);}
  b.box(w+.02,.05,.10,trim,x,y+h-.01,z+.01,null,.012);for(const v of[.30,h-.24])b.box(.46,.045,.014,'iron',x-w/2+.22,y+v,z+.062,null,0);b.box(.17,.035,.03,'iron',x+w/2-.10,y+h-.22,z+.066,null,0);b.solid(w,h,.12,x,y,z);}
 function lantern(b,x,y,z,k=1,arm=null){if(arm){b.box(.03,.30*k,.03,'iron',x-arm[0],y+.34*k,z-arm[1],null,0);b.beam([x-arm[0],y+.46*k,z-arm[1]],[x,y+.46*k,z],.022,.022,'iron');b.beam([x-arm[0],y+.24*k,z-arm[1]],[x-arm[0]*.35,y+.45*k,z-arm[1]*.35],.016,.016,'iron');}
  const w=.105*k;b.box(w*2.1,.022*k,w*2.1,'iron',x,y,z,null,0);for(const p of[-1,1])for(const q of[-1,1])b.box(.013*k,.24*k,.013*k,'iron',x+p*w*.92,y+.12*k,z+q*w*.92,null,0);b.put(new T.CylinderGeometry(.03*k,w*1.7,.12*k,4),'iron',x,y+.30*k,z,[0,PI/4,0]);b.cyl(.012*k,.012*k,.08*k,'iron',x,y+.39*k,z,null,6);b.cyl(.030*k,.034*k,.10*k,'cloth',x,y+.06*k,z,null,8);b.ball(.034*k,.062*k,.034*k,'flame',x,y+.155*k,z,null,8);}
 function flowerBox(b,x,y,z,w,mat='beam'){b.box(w,.21,.24,mat,x,y-.10,z,null,.012);b.box(w-.05,.02,.19,'soil',x,y,z,null,0);const n=Math.max(2,Math.round(w/.30));for(let i=0;i<n;i++)b.scan('flower_gazania',{height:.36+.10*hash(i,w),x:x+((i+.5)/n-.5)*(w-.1),y:y-.01,z:z+.04*(hash(i,3)-.5),ry:i*2.4});}
 /** a stack rising through a roof; its smoke starts at the point given back */
 function chimney(b,x,z,y0,y1,{w=.95,d=.8,mat='stone',pots=1,cap='trim'}={}){b.put(new T.BoxGeometry(w,y1-y0,d),mat,x,(y0+y1)/2,z,null,'level');b.box(w+.16,.13,d+.16,cap,x,y1-.32,z,null,.02);b.box(w+.20,.12,d+.20,cap,x,y1+.03,z,null,.025);
  for(let i=0;i<pots;i++){const q=(i-(pots-1)/2)*.36;b.put(new T.LatheGeometry([[.12,0],[.115,.30],[.145,.33],[.14,.39],[.10,.39],[.09,.05]].map(p=>new T.Vector2(...p)),14),'adobe',x+q,y1+.08,z);b.cyl(.09,.09,.02,'soot',x+q,y1+.34,z,null,10);}return[x,y1+.5,z];}

 /* ---- outside ---- */
 const H=(x,z)=>W.groundH(x,z);
 /** posts and split rails along points on the land; gaps are left out of the list. Told in the land's own places: the Part stands at 0 */
 function fence(b,pts,{mat='oak',post='oak',gap=2.6,h=1.18,rails=[.42,.76,1.08],thick=.085,round=false,snow=false}={}){
  for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/gap)),ry=Math.atan2(-(bz-az),bx-ax);
   for(let j=0;j<=n;j++){if(j===n&&i<pts.length-2)continue;const t=j/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=H(x,z),k=.94+.1*hash(i*31+j,2);if(round){b.log([x,y-.25,z],[x+.02*(hash(j,3)-.5),y+h*k+.10,z],.085,post);if(snow)b.ball(.115,.075,.115,'snow',x,y+h*k+.12,z,null,9);}else{b.box(.15,h*k+.30,.15,post,x,y+(h*k+.30)/2-.22,z,[0,ry+.12*(hash(j,5)-.5),0],.02);}}
   for(let j=0;j<n;j++){const p=j/n,q=(j+1)/n,x0=ax+(bx-ax)*p,z0=az+(bz-az)*p,x1=ax+(bx-ax)*q,z1=az+(bz-az)*q,y0=H(x0,z0),y1=H(x1,z1);
    rails.forEach((r,l)=>{const u=.03*(hash(j*7+l,i+9)-.5),w=.03*(hash(j*5+l,i+4)-.5);if(round){b.log([x0,y0+r+u,z0],[x1,y1+r+w,z1],thick*.62,mat,null);if(snow&&l===rails.length-1)b.log([x0,y0+r+u+thick*.52,z0],[x1,y1+r+w+thick*.52,z1],thick*.50,'snow',null);}else b.beam([x0,y0+r+u,z0],[x1,y1+r+w,z1],.05,thick*1.25,mat);});
    const m=Math.max(y0,y1),lo=Math.min(y0,y1);b.solid(L/n,h+m-lo,.16,(x0+x1)/2,lo,(z0+z1)/2,ry);}}}
 /** a low wall that follows the land: stone or clay, with a cap */
 function lowWall(b,pts,{mat='stone',cap='trim',h=.95,t=.46,gap=1.5,round=false}={}){
  for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/gap)),ry=Math.atan2(-(bz-az),bx-ax),P=[],I=[],U=[],sx=-(bz-az)/L*t/2,sz=(bx-ax)/L*t/2,k=M(mat).userData.k||1,prof=round?[[1,-.5],[1,.80],[.86,.93],[.5,1],[0,1.03],[-.5,1],[-.86,.93],[-1,.80],[-1,-.5]]:[[1,-.5],[1,1],[-1,1],[-1,-.5]];
   for(let j=0;j<=n;j++){const f=j/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f,y=H(x,z),hh=h*(1+.05*(hash(j,i)-.5));let l=0;prof.forEach(([s,v],q)=>{const Y=v<0?y-.5:y+v*hh;if(q)l+=Math.hypot((s-prof[q-1][0])*t/2,(v-Math.max(-.5,prof[q-1][1]))*hh);P.push(x+sx*s,Y,z+sz*s);U.push(f*L/k,(Math.abs(s)===1?Y:l)/k);});}
   const m=prof.length;for(let j=0;j<n;j++)for(let q=0;q<m-1;q++){const a=j*m+q,c=a+1;I.push(a,a+m,c,c,a+m,c+m);}
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);if(!round)g=g.toNonIndexed();g.computeVertexNormals();b.put(g,mat,0,0,0,null,null);
   for(const f of[0,1]){const x=ax+(bx-ax)*f,z=az+(bz-az)*f;b.box(.02,h+.3,t*.98,mat,x+(f?.0:0),H(x,z)+h/2-.18,z,[0,ry,0],0);}
   if(!round&&cap){const c=Math.max(1,Math.round(L/.62));for(let j=0;j<c;j++){const f=(j+.5)/c,x=ax+(bx-ax)*f,z=az+(bz-az)*f,s=(H(ax+(bx-ax)*(j+1)/c,az+(bz-az)*(j+1)/c)-H(ax+(bx-ax)*j/c,az+(bz-az)*j/c))/(L/c);b.box(L/c-.015,.11+.03*hash(j,i),t+.11,cap,x,H(x,z)+h+.045,z,[0,ry,Math.atan(s)],.025);}}
   for(let j=0;j<n;j++){const f=(j+.5)/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f;b.solid(L/n,h+.12,t,x,H(x,z)-.05,z,ry);}}}
 /** trodden ground laid over the land: shape(x,z) 0…1 says how much of it is seen */
 function ground({x0,z0,x1,z1,step=.8,name='yard',map,nor=null,k=2.6,color='#ffffff',gain=1,own=1,rough=1,shape,up=.035,order=1}){
  const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),P=[],U=[],C=[],I=[],on=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz,a=shape(x,z);on.push(a);P.push(x,H(x,z)+up,z);U.push(x/k,z/k);const l=.93+.10*wave(x*.21,z*.24);C.push(l,l,l,Math.max(0,Math.min(1,a)));}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;if(on[a]+on[b]+on[c]+on[d]>.004)I.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setIndex(I);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({name:'Homes | ground '+name,color,roughness:rough,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});m.map=pic(map,true);if(nor){m.normalMap=pic(nor);m.normalScale=new T.Vector2(.7,.7);}dye(m,gain,own);
  const o=new T.Mesh(g,m);o.name=m.name;o.receiveShadow=true;o.renderOrder=order;o.userData.collisionIgnore=true;return o;}
 /** words cut into a board, w metres wide */
 function words(b,text,w,h,x,y,z,ry=0,ink='#2b1c10',font=600){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const q=c.getContext('2d');let size=c.height*.72;do{q.font=font+' '+size+'px Georgia, serif';size*=.95;}while(q.measureText(text).width>960);q.textAlign='center';q.textBaseline='middle';q.fillStyle='rgba(255,240,205,.55)';q.fillText(text,512,c.height*.52+3);q.fillStyle=ink;q.fillText(text,512,c.height*.52);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.MeshStandardMaterial({name:'Homes | carved words',map:t,transparent:true,roughness:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});b.put(new T.PlaneGeometry(w,h),m,x,y,z,[0,ry,0],null);}
 return{flames:()=>G.boutique?.decor?.materials?.flame,T,K,art,W,M,wood,paint,surface,Part,wall,quoins,planks,logs,sheet,tiles,ridgeTiles,window:window_,door,halfDoor,lantern,flowerBox,chimney,fence,lowWall,ground,words,turned,night,H,hash,soft,wave,PI,TAU};
}
