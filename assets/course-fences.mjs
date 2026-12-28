// The fences of a riding course, built like the real ones: poles in cups on wings, planks, a brick wall with loose cap
// stones, water under a rail, hedge in a trough, and for the open country logs with bark, dry stone, bales, a coop, a cart.
// Every fence stands in its own frame: x along the rails (rider's right hand is -x), z the way she rides, y up, metres.
// A round is judged inside |x| < 1.8 and |z| < 1.3 (assets/features/course-engine.js), so all that can be jumped stays in there.
// The wood, stone, straw and leaves are the ones the ranch already has on the graphics card; only the shapes are new, and a
// fence of one kind, height and colour is built once and then shared by every course (geometry.userData.kept: do not dispose).
import {mergeGeometries} from './vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import {setTimberBoxUV} from './timber-cladding.mjs?v=timber-cladding-1';
import {hedgeArrays} from './roadside-hedge.mjs?v=roadside-hedge-1';

export const COURSE_COLOURS=Object.freeze({
 sky:['#3a6c95','#eeeade'],berry:['#93383c','#eeeade'],leaf:['#3b6f52','#eeeade'],sun:['#c9973a','#eeeade'],
 plum:['#65507d','#eeeade'],night:['#2a384b','#d3ac57'],clay:['#a8603f','#efe2ca'],frost:['#86abbf','#f4f5f3'],
});
const rough=(a,b=0)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s);};

/** Where the pole of the small fence can lie: one hole every seven centimetres, from the ankle to the chest. */
export const SCHOOL_HOLES=Object.freeze(Array.from({length:15},(_,i)=>+(.22+i*.07).toFixed(2)));
export function createCourseFences({THREE:T,kit,groundH=()=>0,hedge=()=>null,trunk=()=>null,anisotropy=4}){
 const C=kit.mats,kept=new Map(),lin=new Map();
 const colour=c=>{if(!lin.has(c))lin.set(c,new T.Color(c));return lin.get(c);};

 /* ---- surfaces ---- */
 // Gloss paint on planed wood: the grain shows a little, it is worn where hooves and poles have knocked, and dusty at the foot.
 const painted=new T.MeshStandardMaterial({name:'Course | painted wood',vertexColors:true,roughness:.62,metalness:0,envMapIntensity:.75,
  normalMap:kit.tex('assets/textures/builder/coated_pine_nor_gl.webp'),normalScale:new T.Vector2(.28,.28),roughnessMap:kit.tex('assets/textures/builder/coated_pine_arm.webp')});
 painted.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFenceAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFenceAt=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vFenceAt;
   float fenceHash(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float fenceNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
    return mix(mix(mix(fenceHash(i),fenceHash(i+vec3(1,0,0)),f.x),mix(fenceHash(i+vec3(0,1,0)),fenceHash(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(fenceHash(i+vec3(0,0,1)),fenceHash(i+vec3(1,0,1)),f.x),mix(fenceHash(i+vec3(0,1,1)),fenceHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   float fenceGrain=texture2D(roughnessMap,vRoughnessMapUv).g;
   float fenceWear=smoothstep(.70,.86,fenceNoise(vFenceAt*vec3(5.0,17.0,17.0)))*smoothstep(.35,.75,fenceNoise(vFenceAt*41.0));
   float fenceDust=(1.0-smoothstep(.02,.30,vFenceAt.y))*(.35+.65*fenceNoise(vFenceAt*9.0));
   diffuseColor.rgb*=mix(.88,1.03,fenceGrain)*mix(.93,1.03,fenceNoise(vFenceAt*vec3(2.0,6.0,6.0)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.27,.17)*(.6+.6*fenceGrain),fenceWear*.75);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.34,.24),fenceDust*.55);`);
 };
 painted.customProgramCacheKey=()=>'course-paint-1';
 const bark=new T.MeshStandardMaterial({name:'Course | bark',roughness:1,envMapIntensity:.5,
  map:kit.tex('assets/textures/scanned/pine_sapling_small_bark_diff.webp',true),normalMap:kit.tex('assets/textures/scanned/pine_sapling_small_bark_nor_gl.webp'),normalScale:new T.Vector2(1.5,1.5)});
 bark.color.setRGB(2.5,2.05,1.6);bark.userData.metres=.62;
 // old casks, and field stone, greyer than the ranch's own
 const cask=C.oak.clone();cask.name='Course | cask';cask.color.setRGB(.50,.60,.52);cask.roughness=1;cask.envMapIntensity=.45;cask.userData={...C.oak.userData};
 const dry=C.stone.clone();dry.name='Course | field stone';dry.color.multiply(new T.Color(.60,.70,.80));dry.userData={...C.stone.userData};
 // A sawn end: year rings round a heart that never sits quite in the middle.
 function rings(){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#c79a63';x.fillRect(0,0,256,256);
  for(let i=46;i>0;i--){const r=i/46*131,k=rough(i,3);x.beginPath();for(let a=0;a<=40;a++){const t=a/40*Math.PI*2,q=r*(1+.035*Math.sin(t*3+i*.21)+.02*Math.sin(t*7+i));x[a?'lineTo':'moveTo'](122+Math.cos(t)*q,133+Math.sin(t)*q);}
   x.fillStyle=i>42?'#6a4a2e':`rgb(${184+k*30|0},${138+k*28|0},${86+k*24|0})`;x.fill();x.strokeStyle=`rgba(96,58,28,${.25+k*.3})`;x.lineWidth=1+k;x.stroke();}
  x.strokeStyle='rgba(60,34,16,.6)';for(let i=0;i<5;i++){const a=i*1.31+.4;x.lineWidth=1.6;x.beginPath();x.moveTo(122,133);x.lineTo(122+Math.cos(a)*(40+60*rough(i,1)),133+Math.sin(a)*(40+60*rough(i,2)));x.stroke();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;return t;
 }
 let sawn=null;const cutEnd=()=>sawn||(sawn=new T.MeshStandardMaterial({name:'Course | sawn end',map:rings(),roughness:.95}));
 // One picture with all numbers: every board shows its own window of it.
 let numbers=null;
 function numberMaterial(){
  if(numbers)return numbers;const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#f4efe2';x.fillRect(0,0,1024,512);x.textAlign='center';x.textBaseline='middle';
  for(let i=0;i<32;i++){const u=i%8*128+64,v=(i>>3)*128+64;x.strokeStyle='#23303d';x.lineWidth=5;x.strokeRect(u-55,v-55,110,110);x.fillStyle='#1d2833';x.font='800 '+(i>8?70:84)+'px Georgia, "Times New Roman", serif';x.fillText(String(i+1),u,v+5);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;
  return numbers=new T.MeshStandardMaterial({name:'Course | number board',map:t,roughness:.72});
 }
 const flagCloth=new T.MeshStandardMaterial({name:'Course | flag',vertexColors:true,side:T.DoubleSide,roughness:.9});

 /* ---- shapes ---- */
 class Fence{
  constructor(){this.parts=new Map();this.loose=[];this.extra=[];}
  put(g,m,{x=0,y=0,z=0,rot=null,tint=null,into=null}={}){
   if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}
   if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));if(x||y||z)g.translate(x,y,z);
   if(m.vertexColors&&tint!==false){const c=colour(tint||'#f1ece0'),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new T.BufferAttribute(a,3));}
   else if(!m.vertexColors&&g.attributes.color)g.deleteAttribute('color');
   const into_=into||this.parts;if(!into_.has(m))into_.set(m,[]);into_.get(m).push(g);return this;
  }
  // a sawn piece with broken edges; its grain runs along the longest side
  box(w,h,d,m,o={}){
   const seed=o.seed??w*7+h*3+(o.x||0)*5+(o.y||0)*11,g=chamfer(w,h,d,Math.min(o.edge??.012,w*.3,h*.3,d*.3),m.userData.metres||.74,seed);
   if(m===C.aged)setTimberBoxUV(g,{width:w,height:h,depth:d,x:(o.x||0)+seed*.37,y:(o.y||0)+seed,z:o.z||0,lengthMetres:1.8});   // each board gets one board of the picture
   return this.put(g,m,o);
  }
  // a round pole along x, `bands` = colours from one end to the other
  pole(r,length,y,z,bands,{x=0,into=null,sides=14}={}){
   const n=bands.length;for(let i=0;i<n;i++){const l=length/n,g=new T.CylinderGeometry(r,r,l,sides,1,!(i===0||i===n-1));polish(g,.74);
    this.put(g,painted,{x:x-length/2+(i+.5)*l,y,z,rot:[0,0,Math.PI/2],tint:bands[i],into});}
   return this;
  }
  // a tree trunk along x: not quite straight, not quite round, sawn at both ends
  log(r,length,{x=0,y=0,z=0,turn=0,tilt=0,seed=1,ends=true,taper=.10}={}){
   const S=20,N=Math.max(6,Math.round(length/.28)),g=new T.CylinderGeometry(1,1,1,S,N,true),p=g.attributes.position,u=g.attributes.uv,at=t=>[r*.10*Math.sin(t*2.6+seed*3),r*.12*Math.sin(t*3.4+seed*5)];
   const R=(t,a)=>r*(1+taper*(.5-t))*(1+.05*Math.sin(a*2+seed)+.035*Math.sin(a*3+t*7+seed*2)+.025*Math.sin(a*5-t*11));
   for(let i=0;i<p.count;i++){const t=p.getY(i)+.5,a=Math.atan2(p.getX(i),p.getZ(i)),q=R(t,a),c=at(t);p.setXYZ(i,(t-.5)*length,c[0]+Math.cos(a)*q,c[1]+Math.sin(a)*q);u.setXY(i,u.getX(i)*Math.max(1,Math.round(r*2*Math.PI/bark.userData.metres)),t*length/bark.userData.metres);}
   g.computeVertexNormals();seam(g,S,N);const turned=[0,turn,tilt];this.put(g,bark,{x,y,z,rot:turned});
   if(ends)for(const s of[0,1]){const c=at(s),e=new T.CircleGeometry(1,S),q=e.attributes.position;for(let i=0;i<q.count;i++){const X=q.getX(i),Y=q.getY(i),l=Math.hypot(X,Y),a=Math.atan2(Y,X),k=l>.01?R(s,a)*.985:0;q.setXYZ(i,(s-.5)*length,c[0]+Math.cos(a)*k,c[1]+Math.sin(a)*k*(1));}
    if(!s)flip(e);e.computeVertexNormals();this.put(e,cutEnd(),{x,y,z,rot:turned});}
   return this;
  }
  // green shoots, `h` high and `d` deep, along x from -half to half
  green(half,h,d,{y=0,z=0,k=.52,seed=1,step=.42,x=0}={}){
   const m=hedge();if(!m)return this;const n=Math.max(1,Math.round(half*2/step)),records=[];
   for(let i=0;i<n;i++)records.push({x:x+(n===1?0:-half+(i+.5)*half*2/n)+seed*13.7,z:z+seed*7.1,tx:1,tz:0,nx:0,nz:1,h:h*(.96+.08*rough(i,seed)),d,k});
   const a=hedgeArrays(records,()=>0),g=new T.BufferGeometry();for(const[name,v,size]of[['position',a.positions,3],['normal',a.normals,3],['uv',a.uvs,2],['color',a.colors,3]])g.setAttribute(name,new T.BufferAttribute(v,size));
   g.setIndex(new T.BufferAttribute(a.index.slice(0,a.near),1));g.translate(a.middle[0]-seed*13.7,y,a.middle[2]-seed*7.1);this.extra.push([g,m]);return this;
  }
  scan(id,o){const b={root:new T.Group(),add(g,x,y,z,ry=0){g.position.set(x,y,z);g.rotation.y=ry;this.root.add(g);return g;}};b.root.userData.solidParts=[];if(!kit.scan(b,id,o))return false;this.extra.push([b.root,null]);return true;}
  // what comes down when a horse hits it: its own little group of parts, resting in the cups at `at`
  rail(at,build){const parts=new Map();build(parts);this.loose.push({at,parts});return this;}
  finish(){
   const root=new T.Group(),mesh=(list,m)=>{const g=list.length>1?mergeGeometries(list):list[0];if(!g)throw Error('Fence parts do not fit together');if(list.length>1)for(const q of list)q.dispose();g.userData.kept=true;g.computeBoundingSphere();const o=new T.Mesh(g,m);o.castShadow=!m.transparent;o.receiveShadow=true;o.name=m.name;return o;};
   for(const[m,list]of this.parts)root.add(mesh(list,m));
   for(const[g,m]of this.extra){if(!m){g.traverse(o=>{if(o.isMesh)o.geometry.userData.kept=true;});root.add(g);}else root.add(mesh([g],m));}
   for(const{at,parts}of this.loose){const g=new T.Group();g.name='Course | loose rail';g.userData.rail=at;for(const[m,list]of parts)g.add(mesh(list,m));root.add(g);}
   return root;
  }
 }
 function polish(g,k){const p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){if(Math.abs(n.getY(i))>.9)u.setXY(i,p.getX(i)/k,p.getZ(i)/k);else u.setXY(i,p.getY(i)/k,u.getX(i)*.5);}}
 function flip(g){const i=g.index;for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+2));i.setX(k+2,a);}}
 // the two edges of the bark where its picture closes get one normal, or a line of light runs along the log
 function seam(g,S,N){const n=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3();for(let j=0;j<=N;j++){const a=j*(S+1),b=a+S;v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}}
 function chamfer(w,h,d,b,metres,seed){
  const H=[w/2,h/2,d/2],P=[],N=[],U=[],long=w>=h&&w>=d?0:h>=d?1:2,su=rough(seed,1)*3,sv=rough(seed,2)*3;
  const quad=(a,c,e,f,n)=>{const l=Math.hypot(...n);n=n.map(v=>v/l);const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]],x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const up=x[0]*n[0]+x[1]*n[1]+x[2]*n[2]>0,t=f?(up?[a,c,e,a,e,f]:[a,e,c,a,f,e]):(up?[a,c,e]:[a,e,c]),ax=[0,1,2].filter(k=>k!==long),side=Math.abs(n[ax[0]])>Math.abs(n[ax[1]])?ax[1]:ax[0];
   for(const q of t){P.push(...q);N.push(...n);if(Math.abs(n[long])>.8)U.push(q[ax[0]]/metres+su,q[ax[1]]/metres+sv);else U.push(q[long]/metres+su,q[side]/metres+sv);}};
  const at=(s,k)=>[0,1,2].map(i=>s[i]*(H[i]-(i===k?0:b)));
  for(let k=0;k<3;k++)for(const s of[-1,1]){const[i,j]=[0,1,2].filter(v=>v!==k),q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,r])=>{const e=[0,0,0];e[k]=s;e[i]=p;e[j]=r;return at(e,k);}),n=[0,0,0];n[k]=s;quad(...q,n);}
  if(b>.0005){for(let k=0;k<3;k++){const[i,j]=[0,1,2].filter(v=>v!==k);for(const p of[-1,1])for(const r of[-1,1]){const e=s=>{const a=[0,0,0];a[k]=s;a[i]=p;a[j]=r;return a;},n=[0,0,0];n[i]=p;n[j]=r;quad(at(e(-1),i),at(e(1),i),at(e(1),j),at(e(-1),j),n);}}
   for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const e=[x,y,z];quad(at(e,0),at(e,1),at(e,2),null,e);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g;
 }

 /* ---- the pieces a show ground owns ---- */
 const IN=1.77,W=IN*2-.04;                                   // between the uprights, and a pole that lies in the cups
 const stripes=([a,b],n=7)=>Array.from({length:n},(_,i)=>i%2?b:a);
 // wide = a wing beside the fence; otherwise a single upright, for a course that has only just room for itself
 function sides(F,P,{height,cups=[],z=0,wide=true,back=false}){
  const[a,b]=P;
  for(const s of[-1,1]){
   const x=s*(IN+.045);F.box(.09,height,.09,painted,{x,y:height/2,z,tint:b,seed:s+z});F.box(.105,.035,.105,painted,{x,y:height+.012,z,tint:a});
   for(const y of cups){F.box(.055,.05,.10,C.iron,{x:s*(IN-.02),y:y-.075,z,edge:.006});F.box(.02,.10,.06,C.iron,{x:s*(IN-.004),y:y-.03,z,edge:.004});}
   F.box(wide?.60:.32,.075,.10,painted,{x:s*(IN+(wide?.30:.14)),y:.045,z,tint:a});F.box(.10,.07,back?.36:.66,painted,{x,y:.05,z:z+(back?.10:0),tint:a,seed:s});
   if(wide){const X=s*(IN+.56),h=height*.74;F.box(.08,h,.08,painted,{x:X,y:h/2,z,tint:b,seed:s*3+z});F.box(.095,.03,.095,painted,{x:X,y:h+.01,z,tint:a});
    const rise=Math.atan2(height-h,.515);F.box(.60,.075,.035,painted,{x:s*(IN+.30),y:(height+h)/2-.075,z,tint:a,rot:[0,0,-s*rise]});F.box(.52,.075,.035,painted,{x:s*(IN+.30),y:.23,z,tint:a});
    for(let k=0;k<4;k++){const f=(k+.5)/4,top=height-.13-(height-h)*f;F.box(.07,top-.23,.022,painted,{x:s*(IN+.09+f*.42),y:(top+.23)/2,z,tint:k%2?a:b,seed:k*s});}}
  }
 }
 const pole=(F,P,y,z,n)=>F.pole(.05,W,y,z,stripes(P,n));
 const loosePole=(F,P,y,z,n)=>F.rail([0,y,z],into=>F.pole(.05,W,y,z,stripes(P,n),{into}));
 // boxes of flowers under the rails
 function troughs(F,P,z=0,list=[-1.12,0,1.12],y=0){for(const[i,x]of list.entries()){F.box(.98,.20,.26,painted,{x,y:y+.115,z,tint:P[i%2?0:1]});F.box(1.03,.035,.31,painted,{x,y:y+.225,z,tint:P[i%2?1:0]});F.box(.90,.02,.20,C.soil,{x,y:y+.232,z,edge:.002});}
  F.extraFlowers=(F.extraFlowers||[]).concat(list.flatMap((x,i)=>[-.38,-.19,0,.19,.38].map((d,k)=>[x+d,y+.225,z+(rough(i,k)-.5)*.10,rough(i*3+k,7)*6.3,.30+.07*rough(k,i)])));}
 function bricks(F,P,{half=1.60,h,d=.36}){
  const bh=.074,rows=Math.max(4,Math.round(h/(bh+.008))),step=h/rows,long=.235,tones=['#7e4838','#8a523f','#70402f','#956149','#83503f','#754031'];
  F.box(half*2-.03,h-.02,d-.03,C.mortar,{y:h/2,edge:.004});
  for(let r=0;r<rows;r++){const odd=r%2*.5,n=Math.round(half*2/long),l=half*2/n;for(let i=-1;i<=n;i++){let x0=-half+(i+odd)*l+.004,x1=x0+l-.009;x0=Math.max(x0,-half);x1=Math.min(x1,half);if(x1-x0<.03)continue;const k=rough(i*7+r*3,r);
   F.put(chamfer(x1-x0,step-.009,d+.006*k,.004,.3,i+r*17),brick,{x:(x0+x1)/2,y:(r+.5)*step,tint:tones[Math.floor(k*tones.length)]});}}
 }
 const brick=new T.MeshStandardMaterial({name:'Course | brick',vertexColors:true,roughness:.96,envMapIntensity:.5,normalMap:C.stone.normalMap,normalScale:new T.Vector2(.55,.55)});
 // dry stone: every stone found, none cut
 function stones(F,{half=1.72,h,d=.52,seed=1,caps=true}){
  const top=caps?h-.19:h,rows=Math.max(3,Math.round(top/.145));F.box(half*2-.12,top-.05,d-.16,C.mortar,{y:top/2,edge:.02});
  for(let r=0;r<rows;r++)for(const s of[-1,1]){let x=-half;const lean=d/2*(1-.18*(r+.5)/rows),y0=r*top/rows,sh=top/rows;while(x<half-.03){const k=rough(x*9+r*5+seed,s+r),w=Math.min(half-x,.17+.25*k),t=.17+.07*rough(k*31,r);
   F.put(chamfer(w-.012,sh*(.90+.14*rough(k*57,s)),t,.028+.012*k,1.4,k*91+r),dry,{x:x+w/2,y:y0+sh/2,z:s*(lean-t/2+.02*(k-.5)),rot:[(rough(k,3)-.5)*.10,(rough(k,4)-.5)*.14,(rough(k,5)-.5)*.09]});x+=w;}}
  for(const s of[-1,1])for(let r=0;r<rows;r++){const k=rough(r*3+seed,s*7);F.put(chamfer(.20,top/rows*.94,d*(1-.18*(r+.5)/rows)*.94,.03,1.4,k*77),dry,{x:s*(half-.09),y:(r+.5)*top/rows,rot:[0,(k-.5)*.1,0]});}
  if(caps){let x=-half,i=0;while(x<half-.05){const k=rough(i*3.7+seed,9),w=Math.min(half-x,.085+.075*k);F.put(chamfer(w,.20+.05*k,d*(.82+.14*k),.024,1.4,k*63),dry,{x:x+w/2,y:top+.095,rot:[(k-.5)*.12,(rough(i,2)-.5)*.10,.16+(rough(i,4)-.5)*.16]});x+=w*.96;i++;}}
 }
 function bales(F,list){for(const[x,y,z,ry,k]of list){const w=1.10,h=.40,d=.52,q=[0,ry,0],c=Math.cos(ry),s=Math.sin(ry);
   F.put(shaggy(w,h,d,k),C.straw,{x,y:y+h/2,z,rot:q});for(const a of[-.27,.27])F.put(chamfer(.010,h+.012,d+.012,.003,.3,k),twine,{x:x+c*a,y:y+h/2,z:z-s*a,rot:q});
   for(let i=0;i<46;i++){const a=rough(i,k),b=rough(i,k+1),e=rough(i,k+2),face=i%3,L=.10+.13*rough(i,k+4),px=(a-.5)*w,py=face?h*b:h,pz=face?(face===1?1:-1)*d/2:(b-.5)*d;F.put(chamfer(L,.004,.005,.0008,.3,i),C.straw,{x:x+c*px+s*pz,y:y+py,z:z-s*px+c*pz,rot:[(e-.5)*.8,ry+(e-.5)*2.4,(rough(i,k+5)-.5)*.9]});}}}
 // straw is never a smooth block: many small faces, pushed in and out
 function shaggy(w,h,d,seed){const g=new T.BoxGeometry(w,h,d,12,6,7),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.max(Math.abs(x)/w,Math.abs(y)/h,Math.abs(z)/d)*2,round=1-.05*Math.pow(Math.max(0,(Math.abs(x)/w+Math.abs(y)/h+Math.abs(z)/d)*2-1.8),1.4),n=(rough(Math.round(x*50)+seed,Math.round(y*50)*3+Math.round(z*50)*7)-.5)*.028,band=1-.03*Math.exp(-Math.pow((Math.abs(x)-.27)/.05,2));p.setXYZ(i,x*round+n*.6,y*round*band+n,z*round*band+n);}
  g.computeVertexNormals();const u=g.attributes.uv,q=g.toNonIndexed();g.dispose();const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,m=C.straw.userData.metres||.45;for(let i=0;i<P.count;i++){const nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i)),nz=Math.abs(N.getZ(i));if(ny>nx&&ny>nz)U.setXY(i,P.getX(i)/m,P.getZ(i)/m);else if(nx>nz)U.setXY(i,P.getZ(i)/m,P.getY(i)/m);else U.setXY(i,P.getX(i)/m,P.getY(i)/m);}return q;}
 const twine=new T.MeshStandardMaterial({name:'Course | twine',color:'#4f7f97',roughness:.9});
 function posts(F,h,z=0,m=C.aged){for(const s of[-1,1])F.box(.15,h,.15,m,{x:s*1.80,y:h/2-.02,z,edge:.02,seed:s*5+z});}

 /* ---- the fences ---- f: how high the course is set (1 = as laid), P: the course's two colours, wide: room for wings */
 const SHOW={
  vertical:{label:'vertical',mul:1,rails:true,build(F,f,P,wide){sides(F,P,{height:1.22*f+.10,cups:[.95*f,.68*f,.41*f],wide});loosePole(F,P,.95*f,0);pole(F,P,.68*f,0);pole(F,P,.41*f,0);troughs(F,P,-.02);}},
  oxer:{label:'oxer',mul:1.25,rails:true,build(F,f,P,wide){sides(F,P,{height:1.16*f+.08,cups:[.90*f,.62*f,.34*f],z:-.45,wide});sides(F,P,{height:1.24*f+.08,cups:[.98*f],z:.45,wide:false,back:true});loosePole(F,P,.98*f,.45);loosePole(F,P,.90*f,-.45);pole(F,P,.62*f,-.45);pole(F,P,.34*f,-.45);F.pole(.05,W,.06,-.62,stripes(P));}},
  triple:{label:'triple bar',mul:1.3,rails:true,build(F,f,P,wide){for(const[z,h]of[[-.62,.46],[0,.72],[.62,.98]]){sides(F,P,{height:h*f+.20,cups:[h*f],z,wide:wide&&z===0,back:z>0});if(z>0)loosePole(F,P,h*f,z);else pole(F,P,h*f,z);}pole(F,P,.38*f,0);pole(F,P,.62*f,.62);pole(F,P,.22*f,-.62);}},
  wall:{label:'wall',mul:1.2,rails:true,build(F,f,P){const h=.72*f;bricks(F,P,{h});for(const s of[-1,1]){F.box(.36,.92*f,.46,C.stone,{x:s*1.80,y:.46*f,edge:.02});F.box(.44,.07,.54,C.stone,{x:s*1.80,y:.95*f,edge:.02});}
    for(let i=0;i<5;i++){const x=(i-2)*.638,y=h+.105;F.rail([x,y,0],into=>{F.put(loaf(.62,.21,.42),painted,{x,y,tint:i%2?P[0]:P[1],into});});}}},
  planks:{label:'planks',mul:1.1,rails:true,build(F,f,P,wide){sides(F,P,{height:1.24*f+.08,cups:[],wide});for(let r=0;r<4;r++){const y=(.24+r*.235)*f,make=into=>{for(let i=0;i<3;i++)F.box(W/3-.002,.205*f,.032,painted,{x:(i-1)*W/3,y,tint:(i+r)%2?P[0]:P[1],into,seed:r*5+i});};if(r===3)F.rail([0,y,0],make);else make(null);}}},
  gate:{label:'gate',mul:1.15,rails:true,build(F,f,P,wide){sides(F,P,{height:1.26*f+.08,cups:[.98*f,.30*f],wide});F.rail([0,.62*f,0],into=>{const o={into,tint:'#f3efe4'};for(const y of[.20,.40,.58,.76,.97])F.box(W-.06,.085*f,.034,painted,{...o,y:y*f,seed:y*9});for(const x of[-1.64,1.64,0])F.box(.095,.90*f,.045,painted,{...o,x,y:.585*f,seed:x});
     for(const s of[-1,1]){const w=1.58,h=.74*f,a=Math.atan2(h,w);F.box(Math.hypot(w,h),.075,.028,painted,{...o,x:s*.82,y:.585*f,z:-.034,rot:[0,0,s*a]});}});troughs(F,P,-.34,[-1.28,1.28]);}},
  water:{label:'water tray',mul:1.35,rails:true,build(F,f,P,wide){sides(F,P,{height:1.16*f+.08,cups:[.92*f,.66*f],wide});loosePole(F,P,.92*f,0);pole(F,P,.66*f,0);F.box(3.36,.05,1.16,painted,{y:.025,z:.02,tint:P[0]});F.put(new T.PlaneGeometry(3.22,1.02).rotateX(-Math.PI/2),C.water,{y:.082,z:.02});
    for(const z of[-.56,.60])F.box(3.44,.10,.10,painted,{y:.05,z,tint:P[1]});for(const s of[-1,1])F.box(.10,.10,1.06,painted,{x:s*1.67,y:.05,z:.02,tint:P[1]});for(const s of[-1,1])F.green(.42,.46*f,.30,{x:s*1.22,z:-.72,k:.34,seed:s+3,step:.30});}},
  brush:{label:'brush',mul:1.1,rails:true,build(F,f,P,wide){sides(F,P,{height:1.18*f+.08,cups:[.95*f],z:-.30,wide});for(const z of[-.20,.24])F.box(3.40,.27,.035,painted,{y:.155,z,tint:P[0],seed:z});for(const s of[-1,1])F.box(.035,.27,.42,painted,{x:s*1.69,y:.155,z:.02,tint:P[0]});for(const y of[.05,.27])F.box(3.44,.035,.045,painted,{y,z:-.232,tint:P[1]});
    F.green(1.56,.80*f,.26,{y:.15,z:.03,k:.42,seed:5,step:.30});loosePole(F,P,.95*f,-.30);}},
  flowers:{label:'flower boxes',mul:1.05,rails:true,build(F,f,P,wide){sides(F,P,{height:1.18*f+.08,cups:[.94*f,.70*f],wide});loosePole(F,P,.94*f,0);pole(F,P,.70*f,0);troughs(F,P,-.06,[-1.12,0,1.12]);for(const x of[-.56,.56])F.box(.92,.20,.24,painted,{x,y:.345,z:.12,tint:P[0]});F.extraFlowers.push(...[-.92,-.74,-.56,-.38,-.20,.20,.38,.56,.74,.92].map((x,i)=>[x,.44,.12+.05*(rough(i,2)-.5),i*1.7,.31+.06*rough(i,5)]));for(const s of[-1,1])F.green(.18,.62*f,.42,{x:s*1.42,z:.16,k:.36,seed:s*2+6,step:.3});}},
  pickets:{label:'picket fence',mul:1.15,rails:true,build(F,f,P,wide){sides(F,P,{height:1.20*f+.08,cups:[.98*f],wide});loosePole(F,P,.98*f,0);for(const y of[.20,.62])F.box(W,.07,.035,painted,{y:y*f,z:.03,tint:'#f3efe4'});const n=23;for(let i=0;i<n;i++){const x=(i/(n-1)-.5)*(W-.14),h=(.72+.10*Math.cos((i/(n-1)-.5)*Math.PI*2))*f;F.box(.085,h-.05,.022,painted,{x,y:.04+(h-.05)/2,tint:'#f3efe4',seed:i});F.box(.062,.062,.021,painted,{x,y:.04+h-.05,tint:i%2?P[0]:'#f3efe4',rot:[0,0,Math.PI/4],edge:.004});}}},
  barrels:{label:'barrels',mul:1.15,rails:true,build(F,f,P,wide){sides(F,P,{height:1.18*f+.08,cups:[.94*f],wide});loosePole(F,P,.94*f,0);barrels(F,P,4,true);}},
  rustic:{label:'rustic rails',mul:1.05,rails:false,build(F,f){for(const s of[-1,1]){F.log(.085,1.24*f,{x:s*1.80,y:.62*f-.02,tilt:Math.PI/2,seed:s*2+4,taper:.05});F.log(.06,.95*f,{x:s*2.0,y:.42*f,tilt:Math.PI/2+s*.42,seed:s+9});}
    for(const[y,r,k]of[[.92,.075,1],[.60,.070,2],[.28,.080,3]])F.log(r,3.66,{y:y*f,z:k%2?-.10:.10,seed:k*3,tilt:(rough(k,2)-.5)*.02});for(const s of[-1,1])F.green(.34,.55,.44,{x:s*1.35,z:.24,k:.38,seed:s+12,step:.34});}},
 };
 // the round top of a show wall
 function loaf(w,h,d){const S=new T.Shape();S.moveTo(-d/2,-h/2);S.lineTo(d/2,-h/2);S.lineTo(d/2,-h*.02);S.absellipse(0,-h*.02,d/2,h*.52,0,Math.PI,false);S.lineTo(-d/2,-h/2);const g=new T.ExtrudeGeometry(S,{depth:w-.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:9});g.translate(0,0,-(w-.03)/2);g.rotateY(Math.PI/2);const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/.74,p.getZ(i)/.74+p.getY(i)/.74);return g;}
 // lying barrels, end to end
 function barrels(F,P,n,show){const L=3.44/n,r=.31;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*L,prof=[[0,-.5],[.80,-.5],[.80,-.47],[.90,-.30],[1,0],[.90,.30],[.80,.47],[.80,.5],[0,.5]].map(([a,b])=>new T.Vector2(a*r,b*(L-.05))),g=new T.LatheGeometry(prof,28);polish(g,.74);
   if(show)F.put(g,painted,{x,y:r+.015,rot:[0,0,Math.PI/2],tint:P[i%2]});else F.put(g,cask,{x,y:r+.015,rot:[0,0,Math.PI/2]});
   for(const b of[-.40,-.17,.17,.40]){const q=r*(1-.2*Math.pow(Math.abs(b)*2,1.7))+.004,h=new T.CylinderGeometry(q,q,.035,28,1,true);F.put(h,show?C.steel:C.iron,{x:x+b*(L-.05),y:r+.015,rot:[0,0,Math.PI/2]});}}
  for(const s of[-1,1])F.box(3.5,.07,.09,C.aged,{y:.04,z:s*.22});}
 const WILD={
  log:{label:'log',mul:1,build(F,f){F.log(.29*f,3.7,{y:.56*f,seed:2});for(const s of[-1,1]){F.log(.14,.95,{x:s*1.22,y:.13,turn:Math.PI/2,seed:s+4});F.box(.10,.42,.10,C.aged,{x:s*1.22,y:.36*f,z:.36,rot:[-.18,0,0]});F.box(.10,.42,.10,C.aged,{x:s*1.22,y:.36*f,z:-.36,rot:[.18,0,0]});}
    F.green(.42,.40,.42,{x:-1.62,z:.30,k:.36,seed:3,step:.34});F.green(.34,.34,.36,{x:1.58,z:-.34,k:.34,seed:8,step:.34});}},
  ditch:{label:'ditch',mul:1.3,build(F,f){F.log(.19,3.8,{y:.72*f,seed:6});for(const s of[-1,1])for(const z of[-.20,.20])F.log(.085,.95*f,{x:s*1.70,y:.42*f,z,tilt:Math.PI/2,turn:0,seed:s*3+z*9+9});
    F.box(3.60,.02,1.30,C.soil,{y:.018,edge:.004});for(const z of[-.62,.62])F.log(.085,3.6,{y:.07,z,seed:z*5+7});for(let i=0;i<9;i++)F.put(chamfer(.16+.12*rough(i,2),.09,.15,.03,1.4,i),C.stone,{x:(i-4)*.40+.1*rough(i,4),y:.05,z:(rough(i,5)-.5)*.8,rot:[0,rough(i,6)*3,0]});}},
  bank:{label:'table',mul:1.2,build(F,f){const h=.92*f,d=1.10;for(let i=0;i<6;i++)F.box(3.52,.055,d/6-.008,C.aged,{y:h-.028,z:-d/2+(i+.5)*d/6,seed:i*3});for(const s of[-1,1])for(const z of[-d/2+.10,d/2-.10])F.box(.15,h-.06,.15,C.aged,{x:s*1.62,y:(h-.06)/2,z,edge:.018,seed:s+z});
    for(const z of[-d/2+.05,d/2-.05])F.box(3.4,.15,.06,C.aged,{y:h-.13,z});const n=5;for(let r=0;r<n;r++){const t=(r+.5)/n;F.box(3.34,h/n*1.01-.012,.035,C.aged,{y:.06+t*(h-.20),z:-d/2-.10+t*.12,rot:[.13,0,0],seed:r*7});}
    for(const s of[-1,1])F.green(.32,.42,.40,{x:s*1.70,z:-.72,k:.36,seed:s+20,step:.32});}},
  corner:{label:'corner',mul:1.35,build(F,f){const y=.84*f;F.log(.15,3.62,{x:0,y,z:-.30,turn:.0,seed:4});F.log(.15,3.70,{x:0,y:y+.01,z:.12,turn:-.23,seed:7});F.box(.20,y+.20,.20,C.aged,{x:-1.78,y:(y+.2)/2,z:-.10,edge:.025});for(const z of[-.32,.52])F.box(.15,y+.12,.15,C.aged,{x:1.78,y:(y+.12)/2,z,edge:.02});F.green(1.30,.74*f,.52,{x:.28,z:.10,k:.44,seed:9,step:.34});}},
  brush:{label:'brush',mul:1.15,build(F,f){F.log(.17,3.6,{y:.20,z:-.34,seed:5});F.log(.17,3.6,{y:.20,z:.34,seed:12});posts(F,.80*f,0);F.green(1.62,1.02*f,.48,{y:.05,k:.50,seed:2,step:.32});F.box(3.42,.07,.07,C.aged,{y:.52*f,z:-.29});F.box(3.42,.07,.07,C.aged,{y:.52*f,z:.29});}},
  stone:{label:'stone wall',mul:1.25,build(F,f){stones(F,{h:.92*f});F.green(.36,.34,.34,{x:-1.52,z:-.44,k:.34,seed:31,step:.32});F.green(.30,.30,.30,{x:1.36,z:.46,k:.32,seed:33,step:.32});}},
  bales:{label:'hay bales',mul:1.1,build(F,f){bales(F,[[-1.14,.0,-.04,.03,1],[0,0,.03,-.04,5],[1.14,0,-.02,.02,9],...(f>.9?[[-.58,.40,.02,.05,13],[.58,.40,-.03,-.03,17]]:[[0,.40,0,.03,13]])]);for(const s of[-1,1])F.log(.07,1.16*f,{x:s*1.84,y:.56*f,tilt:Math.PI/2,seed:s+2});if(f>.9)F.log(.065,3.7,{y:.93*f,seed:3});}},
  coop:{label:'coop',mul:1.2,build(F,f){const h=.86*f,d=.62,a=Math.atan2(d,h),L=Math.hypot(h,d),n=5;for(const s of[-1,1])for(let r=0;r<n;r++){const t=(r+.5)/n;F.box(3.50,L/n-.010,.032,C.aged,{y:t*h+.02,z:s*d*(1-t),rot:[s*-a,0,0],seed:r*3+s});}
    F.box(3.58,.06,.17,C.oak,{y:h+.045,edge:.015});for(const x of[-1.68,0,1.68])for(const s of[-1,1])F.box(.09,L,.04,C.oak,{x,y:h/2+.02,z:s*(d/2+.028),rot:[s*-a,0,0]});}},
  barrels:{label:'barrels',mul:1.15,build(F,f,P){barrels(F,P,4,false);for(const s of[-1,1])F.log(.075,1.12*f,{x:s*1.82,y:.55*f,tilt:Math.PI/2,seed:s+14});F.log(.075,3.7,{y:.88*f,seed:15});}},
  woodpile:{label:'woodpile',mul:1.25,build(F,f){let k=1;for(const[y,zs]of[[.13,[-.46,-.23,0,.23,.46]],[.335,[-.34,-.11,.12,.35]],[.54,[-.23,0,.23]],[.745,[-.11,.12]]])for(const z of zs){k++;F.log(.118+.012*rough(k,3),3.42+.22*(rough(k,5)-.5),{x:(rough(k,7)-.5)*.10,y:y*f,z,seed:k,taper:.05});}
    for(const s of[-1,1])for(const z of[-.62,.62])F.box(.08,.72*f,.08,C.aged,{x:s*1.25,y:.34*f,z,rot:[z>0?.05:-.05,0,0]});}},
  rails:{label:'rustic rails',mul:1.05,build(F,f,P){SHOW.rustic.build(F,f,P);}},
  trunk:{label:'fallen tree',mul:1.2,build(F,f){const t=trunk();if(!t)return WILD.log.build(F,f);const g=t.geometry;if(!g.boundingBox)g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3()),c=g.boundingBox.getCenter(new T.Vector3()),long=s.x>s.z,k=4.4/(long?s.x:s.z),m=new T.Mesh(g,t.material),tall=.86*f/(s.y*k);
    const turn=new T.Group();m.position.set(-c.x,-g.boundingBox.min.y,-c.z);turn.add(m);turn.scale.set(k,k*tall,k);turn.rotation.y=long?0:Math.PI/2;turn.position.y=-.03;m.castShadow=m.receiveShadow=true;const r=new T.Group();r.add(turn);F.extra.push([r,null]);F.green(.40,.42,.42,{x:-1.3,z:.40,k:.36,seed:41,step:.32});F.green(.40,.36,.40,{x:1.5,z:-.40,k:.34,seed:43,step:.32});}},
  cart:{label:'hay cart',mul:1.3,build(F,f){const y=.46*f;for(let i=0;i<5;i++)F.box(3.30,.045,.185,C.aged,{y,z:(i-2)*.19,seed:i});for(const z of[-.47,.47])F.box(3.36,.13,.05,C.oak,{y:y+.02,z});for(const x of[-1.05,1.05])F.box(.09,.10,1.06,C.oak,{x,y:y-.09});
    for(const x of[-1.05,1.05])for(const s of[-1,1]){const z=s*.585,r=.42*f;F.put(new T.TorusGeometry(r-.03,.034,8,30),C.aged,{x,y:r,z});F.put(new T.TorusGeometry(r+.006,.014,6,30),C.iron,{x,y:r,z});F.put(new T.CylinderGeometry(.065,.065,.13,12),C.oak,{x,y:r,z,rot:[Math.PI/2,0,0]});for(let i=0;i<10;i++){const a=i*Math.PI/5;F.box(.030,r-.06,.034,C.oak,{x:x+Math.sin(a)*r*.47,y:r+Math.cos(a)*r*.47,z,rot:[0,0,-a]});}}
    bales(F,[[-1.10,y+.03,0,.02,21],[0,y+.03,.02,-.03,25],[1.10,y+.03,-.01,.04,29]]);}},
  picnic:{label:'picnic table',mul:1.25,build(F,f){if(!F.scan('wooden_picnic_table',{width:2.2,y:0}))return WILD.bank.build(F,f);for(const s of[-1,1])F.log(.12,1.0*f,{x:s*1.62,y:.5*f,tilt:Math.PI/2,seed:s+50});F.log(.075,3.5,{y:.90*f,z:-.36,seed:52});}},
 };

 /* ---- what a seasonal trial is ridden round ---- */
 const MARKS={
  // one barrel on its end, to be turned round, with a pennant to see it by
  barrel:{label:'barrel',build(F,f,P){const prof=[[0,0],[.80,0],[.80,.03],[.90,.20],[1,.5],[.90,.80],[.80,.97],[.80,1],[.70,1],[.70,.965],[0,.965]].map(([a,b])=>new T.Vector2(a*.32,b*.92)),g=new T.LatheGeometry(prof,30);polish(g,.74);F.put(g,painted,{tint:P[0]});
    for(const[y,k]of[[.13,.875],[.34,.965],[.58,.965],[.79,.875]])F.put(new T.CylinderGeometry(.32*k+.006,.32*k+.006,.04,30,1,true),C.steel,{y});F.put(new T.CylinderGeometry(.326,.326,.12,30,1,true),painted,{y:.46,tint:P[1]});
    F.box(.035,1.55,.035,painted,{y:1.62,tint:'#f1ece0',edge:.006});const q=new T.PlaneGeometry(.62,.34,8,3),p=q.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i)/.62+.5;p.setXYZ(i,.02+t*.62,p.getY(i)*(1-.85*t)-.05*t*t,.05*t*Math.sin(t*6));}q.computeVertexNormals();F.put(q,flagCloth,{y:2.20,tint:P[0]});}},
  // three bending poles on their feet, one behind the other
  poles:{label:'bending poles',build(F,f,P){for(let i=0;i<3;i++){const z=(i-1)*2.1;const foot=new T.CylinderGeometry(.21,.25,.10,24);polish(foot,.74);F.put(foot,painted,{y:.05,z,tint:P[0]});const n=8,h=1.92;for(let k=0;k<n;k++){const g=new T.CylinderGeometry(.024,.024,h/n,12,1,k<n-1);polish(g,.74);F.put(g,painted,{y:.10+(k+.5)*h/n,z,tint:k%2?P[0]:P[1]});}F.put(new T.SphereGeometry(.05,14,10),painted,{y:.12+h,z,tint:P[i%2?1:0]});}}},
 };

 /* ---- a fence to learn on ---- a row of holes in the uprights, one pole, and two cups that go into any of the holes. Pole and cups are
    two `rail` groups (first the pole, then the cups), built one metre up: whoever owns the fence puts them at `height - 1`. */
 MARKS.school={label:'small fence',build(F,f,P){sides(F,P,{height:1.36,cups:[],wide:true});
  for(const y of SCHOOL_HOLES)for(const s of[-1,1]){F.box(.006,.016,.016,C.iron,{x:s*(IN-.001),y:y-.055,z:0,edge:.002});for(const z of[-.046,.046])F.box(.016,.016,.004,C.iron,{x:s*(IN+.045),y:y-.055,z,edge:.001});}
  F.rail([0,1,0],into=>F.pole(.05,W,1,0,stripes(P),{into}));
  F.rail([0,1,0],into=>{for(const s of[-1,1]){F.box(.055,.05,.10,C.iron,{x:s*(IN-.02),y:.925,z:0,edge:.006,into});F.box(.02,.10,.06,C.iron,{x:s*(IN-.004),y:.97,z:0,edge:.004,into});}});}};

 /* ---- one fence, once ---- */
 let blossom=null;
 // the flower scan as one shape for each of its surfaces, to be set out many at a time
 function blossoms(){
  if(blossom)return blossom;const b={root:new T.Group(),add(g){this.root.add(g);return g;}};b.root.userData.solidParts=[];if(!kit.scan(b,'flower_gazania',{height:1}))return null;
  b.root.updateMatrixWorld(true);const out=[];b.root.traverse(o=>{if(o.isMesh)out.push({geometry:o.geometry,material:o.material,matrix:o.matrixWorld.clone()});});for(const p of out)p.geometry.userData.kept=true;return blossom=out;
 }
 function template(kind,{wild=false,f=1,colours='sky',wide=true}={}){
  const row=(wild?WILD:SHOW)[kind]||MARKS[kind]||(wild?WILD.log:SHOW.vertical),key=[wild?'w':'s',kind,f,wild&&kind!=='barrels'?'':colours,wide].join('|');if(kept.has(key))return kept.get(key);
  const F=new Fence();row.build(F,f,COURSE_COLOURS[colours]||COURSE_COLOURS.sky,wide);const root=F.finish();root.name='Course | '+row.label;
  const all=F.extraFlowers,look=all&&blossoms();
  if(look)for(const p of look){const m=new T.InstancedMesh(p.geometry,p.material,all.length),q=new T.Matrix4(),e=new T.Euler(),r=new T.Quaternion(),s=new T.Vector3();all.forEach(([x,y,z,a,h],i)=>{q.compose(new T.Vector3(x,y,z),r.setFromEuler(e.set(0,a,0)),s.setScalar(h)).multiply(p.matrix);m.setMatrixAt(i,q);});m.name='Course | flowers';m.castShadow=false;m.receiveShadow=true;m.computeBoundingSphere();root.add(m);}
  const complete=(!all||look)&&(hedge()||!/green/.test(row.build.toString()));
  if(complete)kept.set(key,root);return root;
 }
 const board=new T.PlaneGeometry(.40,.40);board.userData.kept=true;
 function numberBoard(n,P){
  const g=new T.Group(),F=new Fence(),i=(n-1)%32;F.box(.05,.46,.05,painted,{y:.25,tint:P[0]});F.box(.46,.46,.035,painted,{y:.70,tint:P[0]});F.box(.34,.05,.24,painted,{y:.03,tint:P[0]});g.add(...F.finish().children);
  const q=board.clone(),u=q.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%8+u.getX(k))/8,1-((i>>3)+1-u.getY(k))/4);
  for(const s of[-1,1]){const m=new T.Mesh(q,numberMaterial());m.position.set(0,.70,s*.0195);if(s<0)m.rotation.y=Math.PI;m.receiveShadow=true;g.add(m);}
  g.name='Course | number '+n;return g;
 }
 // red on her right hand, white on her left
 const flagged={};
 function flag(side,h=1.75){
  if(!flagged[side]){const F=new Fence();F.box(.035,h,.035,painted,{y:h/2,tint:'#f1ece0',edge:.006});const g=new T.PlaneGeometry(.38,.26,6,3),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const t=p.getX(i)/.38+.5;p.setXYZ(i,side*t*.38,p.getY(i)*(1-.12*t),.035*Math.sin(t*5+side));}g.computeVertexNormals();F.put(g,flagCloth,{x:side*.02,y:h-.16,tint:side<0?'#8e2a2c':'#e9e4d6'});flagged[side]=F.finish();}
  return flagged[side].clone(true);
 }
 /** A fence at x, z facing rotY. number: its board stands on the rider's right. */
 function make(kind,{x,z,rotY=0,wild=false,f=1,colours='sky',wide=true,number=0}={}){
  const P=COURSE_COLOURS[colours]||COURSE_COLOURS.sky,g=new T.Group(),t=template(kind,{wild,f,colours,wide}).clone(true),body=new T.Group();g.name=t.name;body.name='Course | fence';body.add(...t.children.slice());g.add(body);
  const c=Math.cos(rotY),s=Math.sin(rotY),y0=groundH(x,z),ground=(a,b)=>groundH(x+c*a+s*b,z-s*a+c*b)-y0;
  // flags and board stand upright, each on its own ground
  if(wild)for(const side of[-1,1]){const o=flag(side);o.position.set(side*2.02,ground(side*2.02,-.06),-.06);g.add(o);}
  if(number){const a=wild?-2.44:wide?-2.62:-2.05,o=numberBoard(number,P);o.position.set(a,ground(a,-.42),-.42);o.rotation.y=-.10;g.add(o);}
  g.position.set(x,y0,z);g.rotation.y=rotY;
  // on a slope the fence leans with the ground from side to side, never forward
  const rise=ground(1.7,0)-ground(-1.7,0);body.rotation.z=Math.max(-.14,Math.min(.14,Math.atan2(rise,3.4)));
  g.userData.rails=body.children.filter(o=>o.userData.rail);g.userData.courseFence=kind;return g;
 }

 /* ---- the gateways of a race ---- */
 // Two posts with stones packed round the foot, a beam high enough for rider and camera, and the gate's number on top. A route has
 // up to two dozen of them, so all posts, all beams and all number plates of a course are each drawn in one go.
 const GATE_HALF=2.6,gateParts=new Map();
 const pieces=F=>F.finish().children.map(o=>({geometry:o.geometry,material:o.material}));
 function gatePost(side){
  if(gateParts.has(side))return gateParts.get(side);const F=new Fence();
  F.log(.125,4.0,{y:1.92,tilt:Math.PI/2,seed:side*3+5,taper:.12});
  for(let i=0;i<7;i++){const a=i*.9+side,k=rough(i,side+4),r=.21+.05*k;F.put(chamfer(.24+.10*k,.17+.09*rough(i,6),.20+.06*k,.035,1.4,i*3+side),dry,{x:Math.cos(a)*r,y:.055,z:Math.sin(a)*r,rot:[(k-.5)*.3,-a+k*.5,(k-.5)*.3]});}
  F.log(.052,1.16,{x:-side*.40,y:3.52,z:.02,tilt:side<0?Math.PI/4:-Math.PI/4,seed:side+21});
  F.box(.045,.05,.30,C.iron,{x:0,y:3.86,edge:.008});
  // a long pennant on the outer side: red on her right hand, white on her left
  const g=new T.PlaneGeometry(1.05,.50,10,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i)/1.05+.5,y=p.getY(i);p.setXYZ(i,side*(.10+t*1.05),y*(1-.80*t)-.10*t*t,.10*t*Math.sin(t*6.2+side*1.3)+.02*Math.sin(y*9));}g.computeVertexNormals();
  F.put(g,flagCloth,{y:3.42,tint:side<0?'#96282b':'#ddd3b8'});
  const out=pieces(F);gateParts.set(side,out);return out;
 }
 function gateBeam(colours){
  const key='beam '+colours;if(gateParts.has(key))return gateParts.get(key);const F=new Fence(),P=COURSE_COLOURS[colours]||COURSE_COLOURS.leaf;
  F.log(.105,6.35,{y:3.98,seed:11,taper:.08});for(const s of[-1,1])F.box(.10,.52,.05,C.aged,{x:s*.24,y:4.26,z:0});
  F.box(.74,.62,.06,painted,{y:4.50,tint:P[0]});F.box(.84,.07,.13,painted,{y:4.84,tint:P[1]});
  const out=pieces(F);gateParts.set(key,out);return out;
 }
 // black and white cloth under the beam of the last gate
 let chequers=null;
 function finishCloth(at){
  if(!chequers){const c=document.createElement('canvas');c.width=512;c.height=64;const x=c.getContext('2d');for(let i=0;i<32;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#1f2730':'#f1ede2';x.fillRect(i*16,j*16,16,16);}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;chequers=new T.MeshStandardMaterial({name:'Course | finish cloth',map:t,side:T.DoubleSide,roughness:.9});}
  const g=new T.PlaneGeometry(3.5,.44,42,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=.5-p.getY(i)/.44,swag=1-Math.pow(Math.abs(Math.sin(x*2.7)),.6);p.setXYZ(i,x,3.90-t*(.40+.05*swag)-.035*(1-swag),(Math.sin(x*5.4)*.045+Math.sin(x*12+1)*.014)*(.25+t));}
  g.computeVertexNormals();g.applyMatrix4(at);const o=new T.Mesh(g,chequers);o.castShadow=o.receiveShadow=true;o.name='Course | finish cloth';return o;
 }
 /** Gateways at `list` ({x, z, rotY, number}). The answer has `root` for the scene and `dispose` for the end of the course. */
 function gateways(list,{colours='leaf',finish=true}={}){
  const root=new T.Group(),n=list.length,base=new T.Matrix4(),m=new T.Matrix4(),t=new T.Matrix4(),qt=new T.Quaternion(),at=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),along=new T.Vector3(0,0,1);root.name='Course | gateways';
  const sets=[[gatePost(-1),[]],[gatePost(1),[]],[gateBeam(colours),[]]],plates=[];
  for(const{x,z,rotY,number}of list){
   const c=Math.cos(rotY),s=Math.sin(rotY),y=groundH(x,z),a=groundH(x-c*GATE_HALF,z+s*GATE_HALF)-y,b=groundH(x+c*GATE_HALF,z-s*GATE_HALF)-y;base.compose(at.set(x,y,z),qt.setFromAxisAngle(up,rotY),one);
   sets[0][1].push(m.multiplyMatrices(base,t.makeTranslation(-GATE_HALF,a,0)).clone());sets[1][1].push(m.multiplyMatrices(base,t.makeTranslation(GATE_HALF,b,0)).clone());
   const beam=m.multiplyMatrices(base,t.compose(at.set(0,(a+b)/2,0),qt.setFromAxisAngle(along,Math.atan2(b-a,GATE_HALF*2)),one)).clone();sets[2][1].push(beam);
   const i=(number-1)%32;for(const side of[-1,1]){const q=new T.PlaneGeometry(.50,.50),u=q.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%8+u.getX(k))/8,1-((i>>3)+1-u.getY(k))/4);if(side<0)q.rotateY(Math.PI);q.translate(0,4.50,side*.0325);q.applyMatrix4(beam);plates.push(q);}
  }
  for(const[parts,at]of sets)for(const p of parts){const o=new T.InstancedMesh(p.geometry,p.material,n);at.forEach((k,i)=>o.setMatrixAt(i,k));o.computeBoundingSphere();o.castShadow=o.receiveShadow=true;o.name=p.material.name||'Course | gateway part';root.add(o);}
   if(finish&&n>1)root.add(finishCloth(sets[2][1][n-1]));
  const all=mergeGeometries(plates);for(const q of plates)q.dispose();const o=new T.Mesh(all,numberMaterial());o.receiveShadow=true;o.name='Course | gate numbers';root.add(o);
  return{root,dispose(){for(const k of root.children){if(k.isInstancedMesh)k.dispose();else k.geometry.dispose();}}};
 }

 /* ---- what lies on the track ---- */
 // A fallen trunk with the stubs of its branches; two of them, so a route does not show the same one seven times.
 const LITTER={
  trunk:F=>{F.log(.25,2.75,{y:.20,seed:31,taper:.22});F.log(.062,.62,{x:.42,y:.50,z:.12,turn:.5,tilt:1.0,seed:7,taper:.3});F.log(.05,.44,{x:-.55,y:.40,z:-.16,turn:-.7,tilt:2.0,seed:9,taper:.3});F.green(.32,.15,.24,{x:-.92,z:.30,k:.30,seed:3,step:.34});},
  bole:F=>{F.log(.29,2.45,{y:.23,seed:47,taper:.12});F.log(.105,1.35,{x:.28,y:.12,z:.52,turn:.32,seed:52,taper:.3});F.log(.055,.50,{x:-.62,y:.55,z:.05,turn:-.3,tilt:1.25,seed:5,taper:.3});F.green(.26,.13,.22,{x:.95,z:-.32,k:.28,seed:8,step:.34});},
  bale:F=>{F.box(1.12,.50,.56,C.straw,{y:.26,edge:.05});for(const x of[-.27,.27])F.box(.022,.515,.575,painted,{x,y:.26,tint:'#8c7440',edge:.004});},
 };
 const litterKept=new Map();
 function litter(kind){if(!litterKept.has(kind)){const F=new Fence();(LITTER[kind]||LITTER.trunk)(F);litterKept.set(kind,F.finish());}const g=litterKept.get(kind).clone(true);if(kind==='bale')g.scale.setScalar(1.35);g.name='Course | '+kind;return g;}

 /* ---- the pick-ups of a race ---- */
 // Small things to ride through, floating at the height of the rider's boot: each kind is one shape, drawn once for the whole course.
 const cloth=new T.MeshStandardMaterial({name:'Course | pick-up',vertexColors:true,side:T.DoubleSide,roughness:.55,envMapIntensity:.8});
 const gold=new T.MeshStandardMaterial({name:'Course | gold',color:'#d9a441',metalness:.92,roughness:.28,envMapIntensity:1.25});
 let dial=null;
 function dialMaterial(){
  if(dial)return dial;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#f6f1e4';x.fillRect(0,0,256,256);x.translate(128,128);x.strokeStyle='#23303d';
  for(let i=0;i<60;i++){x.save();x.rotate(i*Math.PI/30);x.lineWidth=i%5?2:6;x.beginPath();x.moveTo(0,-112);x.lineTo(0,i%5?-101:-92);x.stroke();x.restore();}
  x.fillStyle='#23303d';x.font='700 30px Georgia, serif';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<4;i++)x.fillText(['60','15','30','45'][i],Math.sin(i*Math.PI/2)*72,-Math.cos(i*Math.PI/2)*72);
  x.lineCap='round';x.lineWidth=8;x.strokeStyle='#96282b';x.beginPath();x.moveTo(-10,26);x.lineTo(30,-76);x.stroke();x.beginPath();x.arc(0,0,9,0,7);x.fillStyle='#96282b';x.fill();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;return dial=new T.MeshStandardMaterial({name:'Course | watch face',map:t,roughness:.35,envMapIntensity:.9});
 }
 const lathe=(rows,k=28)=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(Math.max(r,.0001),y)),k);
 // a leaf in its own plane, y up from the stalk; `at(t)` = half its width
 function leaf(l,at,{n=8,curl=.1,fold=.12}={}){const p=[],i=[];for(let k=0;k<=n;k++){const t=k/n,w=at(t)*l;for(const s of[-1,0,1])p.push(s*w,t*l,curl*l*Math.sin(t*2.4)+Math.abs(s)*w*fold);if(k<n)for(const s of[0,1]){const a=k*3+s;i.push(a,a+1,a+3,a+1,a+4,a+3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(i);g.computeVertexNormals();return g;}
 const sheet=(p,ix,c)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;};
 const TREATS={
  // three carrots tied into a bunch
  carrot(F){for(let k=0;k<3;k++){const a=k*2.094+.5,x=Math.sin(a)*.068,z=Math.cos(a)*.068,out=.13+.05*rough(k,2),rows=[],l=.40+.06*rough(k,5);for(let i=0;i<=18;i++){const t=i/18;rows.push([(.010+.062*Math.pow(t,.60)*(1-.62*Math.pow(t,16)))*(1+.030*Math.sin(t*43+k*2)+.02*Math.sin(t*17+k)),-l+t*(l+.02)]);}rows.push([0,.022]);
    F.put(lathe(rows,18),cloth,{x,y:.06,z,rot:[-Math.cos(a)*out,k*2,Math.sin(a)*out],tint:['#d97725','#df8230','#cf6c1f'][k]});
    for(let i=0;i<6;i++){const b=i*1.047+k*.35,g=leaf(.27+.12*rough(k,i),t=>.070*Math.sin(Math.PI*Math.min(1,t*.92+.06))*(1+.42*Math.sin(t*44)),{n:22,curl:.30});F.put(g.rotateX(.16+.34*rough(i,k)),cloth,{x:x*.55,y:.075,z:z*.55,rot:[0,b,0],tint:['#4f7d35','#68963f','#5a8a38'][i%3]});}}
   for(const y of[.098,.110])F.put(new T.TorusGeometry(.066,.0075,7,24),cloth,{y,rot:[Math.PI/2+.05,0,0],tint:'#b08d57'});},
  // a gold stop-watch
  watch(F){const rim=lathe([[0,-.045],[.235,-.045],[.262,-.03],[.27,0],[.262,.03],[.24,.045],[.225,.045],[.222,.03],[0,.03]],44);F.put(rim,gold,{rot:[Math.PI/2,0,0]});for(const s of[0,1]){const f=new T.CircleGeometry(.223,40);F.put(f,dialMaterial(),{z:s?-.047:.034,rot:[0,s?Math.PI:0,0]});}
   F.put(lathe([[0,0],[.028,0],[.028,.05],[.045,.055],[.045,.10],[.036,.112],[0,.112]],18),gold,{y:.262});for(const s of[-1,1])F.put(lathe([[0,0],[.018,0],[.018,.035],[.028,.04],[.028,.065],[0,.07]],14),gold,{x:s*.16,y:.205,rot:[0,0,-s*.66]});F.put(new T.TorusGeometry(.062,.010,8,26),gold,{y:.405});},
  // a clover with four leaves
  clover(F){for(let q=0;q<4;q++){const l=.25,p=[],c=[],ix=[],n=9,m=8,k=new T.Color(),deep=new T.Color(q%2?'#3f7d33':'#468a39'),pale=new T.Color('#a9cf8d');
    for(let i=0;i<=n;i++){const t=i/n,w=l*.56*Math.sin(Math.PI*.5*Math.min(1,.10+t*1.25))*(1-.30*Math.pow(t,5));for(let j=0;j<=m;j++){const u=j/m*2-1,a=Math.abs(u),y=t*l*(1-.17*Math.pow(1-a,3)*t-.16*Math.pow(a,5)*t);p.push(u*w,y+.012,-.05*l*Math.sin(t*3)+a*l*.16*(1-.4*t)-.10*l*t*t);
     const band=Math.max(0,1-Math.abs(t-(.60-.24*a))*9);k.copy(deep).lerp(pale,.55*band+(a<.02?.30:0)+.08*t);c.push(k.r,k.g,k.b);if(i<n&&j<m){const e=i*(m+1)+j;ix.push(e,e+1,e+m+1,e+1,e+m+2,e+m+1);}}}
    F.put(sheet(p,ix,c).rotateX(-.22),cloth,{tint:false,y:.05,rot:[0,0,q*Math.PI/2+.62]});}
   const stalk=new T.TubeGeometry(new T.CatmullRomCurve3([[0,.05,-.01],[.012,-.08,-.03],[.05,-.22,-.02],[.055,-.34,.02]].map(q=>new T.Vector3(...q))),16,.0105,8);F.put(stalk,cloth,{tint:'#6fa24e'});},
  // a falcon's feather, rust with dark bars
  feather(F){const l=.78,n=52,p=[],c=[],ix=[],rust=new T.Color('#b0673a'),dark=new T.Color('#2b211d'),pale=new T.Color('#efe3cf'),k=new T.Color();for(let i=0;i<=n;i++){const t=i/n,w=l*.105*Math.pow(Math.sin(Math.PI*Math.min(1,t*.93+.05)),.55),notch=i%9===4?.72:1;for(const s of[-1,-.5,0,.5,1]){const v=Math.abs(s),h=t-.07*v;p.push(s*w*(s<0?.72:1.1)*notch+.10*Math.sin(t*2)*l*.4,-l/2+h*l,.06*Math.sin(t*3)*l-.02*v*v);const bar=t>.86?dark:t<.16?pale:Math.sin(t*46)>.35&&v>.2?dark:rust;k.copy(bar).lerp(pale,t>.955?.8:0);c.push(k.r,k.g,k.b);}
    if(i<n)for(let j=0;j<4;j++){const a=i*5+j;ix.push(a,a+1,a+5,a+1,a+6,a+5);}}
   F.put(sheet(p,ix,c),cloth,{tint:false,rot:[0,0,-.32]});
   const quill=new T.TubeGeometry(new T.CatmullRomCurve3([0,.2,.5,.8,1.02].map(t=>new T.Vector3(.10*Math.sin((1-t)*2)*l*.4,l/2-t*l,.06*Math.sin((1-t)*3)*l+.004))),20,.008,6);F.put(quill,cloth,{rot:[0,0,-.32],tint:'#efe6d2'});},
  // a wooden pail of mud
  pail(F){const wall=lathe([[0,-.19],[.145,-.19],[.150,-.17],[.198,.17],[.200,.19],[.180,.19],[.170,.10]],26);polish(wall,.74);F.put(wall,cask);F.put(new T.CircleGeometry(.176,26).rotateX(-Math.PI/2),C.soil,{y:.125});
   for(const[y,r]of[[-.12,.163],[.10,.192]])F.put(new T.CylinderGeometry(r+.004,r-.002,.028,26,1,true),C.iron,{y});F.put(new T.TorusGeometry(.19,.0085,8,30,Math.PI),C.iron,{y:.17,rot:[.5,0,0]});},
  bale(F){F.box(.58,.27,.30,C.straw,{edge:.03});for(const x of[-.14,.14])F.box(.014,.28,.31,painted,{x,tint:'#8c7440',edge:.003});},
 };
 const TREAT_OF={boost:'carrot',time:'watch',clover:'clover',shield:'feather',mud:'pail',ladSlick:'pail',bale:'bale',ladBale:'bale'},treatKept=new Map(),FLAT=new Set(['watch','clover','feather']);   // these have a face, and it swings to and fro before the rider
 function treat(kind){if(!treatKept.has(kind)){const F=new Fence();TREATS[kind](F);treatKept.set(kind,pieces(F));}return treatKept.get(kind);}
 let halo=null;
 function haloMaterial(){
  if(halo)return halo;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.35,'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return halo=new T.PointsMaterial({name:'Course | glow',map:t,size:1.9,vertexColors:true,transparent:true,opacity:.62,depthWrite:false,fog:true});
 }
 /** The pick-ups of a course: `items` are the engine's own ({m, type}); each m stays where it is and says where and whether it is to be seen. */
 function pickups(items,eye=null){
  const root=new T.Group(),rows=[],by=new Map(),none=new T.Matrix4().makeScale(0,0,0),m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),k=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0);root.name='Course | pick-ups';
  for(const it of items){const kind=TREAT_OF[it.type];if(!kind||!it.m)continue;const list=by.get(kind)||by.set(kind,[]).get(kind);rows.push({it,kind,i:list.length,seen:null});list.push(it);}
  if(!rows.length)return null;
  const sets=new Map();for(const[kind,list]of by)sets.set(kind,treat(kind).map(p=>{const o=new T.InstancedMesh(p.geometry,p.material,list.length);o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;o.name='Course | '+kind;root.add(o);return o;}));
  const spot=new Float32Array(rows.length*3),tone=new Float32Array(rows.length*3),glow=new T.BufferGeometry();glow.setAttribute('position',new T.BufferAttribute(spot,3));glow.setAttribute('color',new T.BufferAttribute(tone,3));
  const TONE={carrot:'#ffb45e',watch:'#ffe08a',clover:'#9dea8c',feather:'#a9d4ff',pail:'#c79a6a',bale:'#ffd98a'};rows.forEach((r,i)=>{const c=colour(TONE[r.kind]);tone[i*3]=c.r;tone[i*3+1]=c.g;tone[i*3+2]=c.b;});
  const points=new T.Points(glow,haloMaterial());points.frustumCulled=false;points.name='Course | glow';root.add(points);
  let clock=0;
  function update(dt){
   clock+=dt;rows.forEach((r,i)=>{const o=r.it.m,seen=o.visible;if(!seen&&r.seen===false)return;r.seen=seen;
    if(seen){v.copy(o.position);v.y+=.10*Math.sin(clock*2.1+i*1.7);const flat=eye&&FLAT.has(r.kind),a=flat?Math.atan2(eye.x-v.x,eye.z-v.z)+.55*Math.sin(clock*1.6+i):o.rotation.y*.5+i;m.compose(v,q.setFromAxisAngle(up,a),k.setScalar(1.35));spot[i*3]=v.x;spot[i*3+1]=v.y;spot[i*3+2]=v.z;}else spot[i*3+1]=-999;
    for(const mesh of sets.get(r.kind)){mesh.setMatrixAt(r.i,seen?m:none);mesh.instanceMatrix.needsUpdate=true;}});
   glow.attributes.position.needsUpdate=true;
  }
  for(const r of rows){r.it.m.material.visible=false;}
  update(0);
  return{root,update,dispose(){for(const o of root.children)if(o.isInstancedMesh)o.dispose();glow.dispose();}};
 }

 /* ---- petals, straw, leaves or frost blown over a seasonal course ---- */
 function strewn(kind,spots){
  const look={petal:['#f3b9cf','#fbdce6',.055,.5],dust:['#d6bd80','#b99a5a',.16,.09],leaf:['#b5611f','#8a3f1a',.085,.42],frost:['#e6f1f7','#c4d9e6',.07,.34]}[kind]||['#f3b9cf','#fbdce6',.055,.5],per=34,n=spots.length*per;
  const g=leaf(1,t=>look[3]*Math.sin(Math.PI*Math.min(1,t*.94+.05)),{n:4,curl:.20,fold:.25});g.translate(0,-.5,0);g.rotateX(-Math.PI/2);if(g.attributes.uv)g.deleteAttribute('uv');
  const mat=new T.MeshStandardMaterial({name:'Course | strewn '+kind,side:T.DoubleSide,roughness:kind==='frost'?.45:.9}),o=new T.InstancedMesh(g,mat,n),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),k=new T.Vector3(),a=colour(look[0]),b=colour(look[1]),c=new T.Color();
  let i=0;spots.forEach(([x,z],s)=>{for(let j=0;j<per;j++,i++){const u=rough(i,s),w=rough(s,j+3),r=1.5*Math.sqrt(u),t=w*6.283,X=x+Math.cos(t)*r,Z=z+Math.sin(t)*r*.8;m.compose(v.set(X,groundH(X,Z)+.03+.02*rough(j,s),Z),q.setFromEuler(e.set((rough(j,7)-.5)*.9,rough(i,9)*6.283,(rough(i,11)-.5)*.9)),k.setScalar(look[2]*(.7+.6*rough(i,13))));o.setMatrixAt(i,m);o.setColorAt(i,c.copy(a).lerp(b,rough(i,17)));}});
  o.receiveShadow=true;o.computeBoundingSphere();o.name='Course | strewn '+kind;const root=new T.Group();root.add(o);root.name='Course | season';return root;
 }

 /* ---- where a round begins ---- */
 let startSign=null,lime=null;
 /** The start box: a rail on both sides, the sign and the line of lime. The same box is moved from start to start, so there
  * `fit(ground)` lays it down anew: ground(x,z) is how much higher the ground is at that place of the box than in its middle. */
 function startPen(){
  const F=new Fence(),root=new T.Group(),rails=[];
  for(const z of[-3.2,-1.6,0]){F.box(.13,1.36,.13,painted,{y:.48,z,tint:'#f1ece0'});F.box(.17,.035,.17,painted,{y:1.175,z,tint:'#3a6c95'});F.put(new T.SphereGeometry(.058,14,10),painted,{y:1.235,z,tint:'#3a6c95'});}
  for(const y of[.46,.94])F.box(.055,.12,3.16,painted,{y,z:-1.6,tint:'#f1ece0'});
  {const one=F.finish();for(const s of[-1,1]){const rail=s<0?one:one.clone(true);rail.name='Course | start rail';rail.position.x=s*3.1;rails.push(rail);root.add(rail);}}
  if(!startSign){const c=document.createElement('canvas');c.width=512;c.height=160;const x=c.getContext('2d');x.fillStyle='#f4efe2';x.fillRect(0,0,512,160);for(let i=0;i<26;i++)for(const r of[0,1]){x.fillStyle=(i+r)%2?'#23303d':'#f4efe2';x.fillRect(i*20,r*14,20,14);x.fillRect(i*20,132+r*14,20,14);}
   x.fillStyle='#1d2833';x.font='800 88px Georgia, "Times New Roman", serif';x.textAlign='center';x.textBaseline='middle';x.fillText('START',256,83);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;startSign=new T.MeshStandardMaterial({name:'Course | start sign',map:t,roughness:.72});}
  const S=new Fence();S.box(.07,2.18,.07,painted,{y:.89,z:.06,tint:'#f1ece0'});S.box(1.16,.42,.045,painted,{y:1.76,tint:'#3a6c95'});for(const f of[-1,1]){const p=new T.PlaneGeometry(1.08,.3375);if(f<0)p.rotateY(Math.PI);S.put(p,startSign,{y:1.76,z:f*.0245});}
  const sign=S.finish();sign.name='Course | start sign';sign.position.set(3.72,0,.12);sign.rotation.y=-.12;root.add(sign);
  // the line is lime on the grass, thin and broken where hooves have been
  if(!lime){const c=document.createElement('canvas');c.width=512;c.height=64;const x=c.getContext('2d');for(let i=0;i<5200;i++){const u=rough(i,1),v=rough(i,2),e=1-Math.pow(Math.abs(v*2-1),3);x.fillStyle=`rgba(250,248,240,${.16+.5*e*rough(i,3)})`;const r=1+3.2*rough(i,4);x.beginPath();x.arc(u*512,6+v*52,r,0,7);x.fill();}
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;lime=new T.MeshStandardMaterial({name:'Course | lime line',map:t,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});}
  const line=new T.Mesh(new T.PlaneGeometry(6.2,.34,24,1).rotateX(-Math.PI/2),lime);line.geometry.attributes.position.setUsage(T.DynamicDrawUsage);line.position.set(0,.04,.1);line.receiveShadow=true;line.renderOrder=2;line.name='Course | start line';line.userData.boxLine=true;root.add(line);
  const fit=ground=>{
   for(const rail of rails){const a=ground(rail.position.x,0);rail.position.y=a;rail.rotation.x=Math.atan2(ground(rail.position.x,-3.2)-a,3.2);}
   sign.position.y=ground(sign.position.x,sign.position.z);
   const p=line.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)+.1));
   p.needsUpdate=true;line.geometry.computeVertexNormals();line.geometry.computeBoundingSphere();
  };
  return{root,sign,line,fit};
 }

 /* ---- the signpost of a short cut ---- a post with one board that ends in a point; `side` +1 points to the rider's left. It is
    read by whoever comes riding towards +z, so the board looks towards -z. */
 const cutSigns={};let cutWords=null;
 function cutSign(side=1){
  if(!cutSigns[side]){
   if(!cutWords){const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#f4efe2';x.fillRect(0,0,512,128);x.fillStyle='#1d2833';x.textAlign='center';x.textBaseline='middle';x.font='800 74px Georgia, "Times New Roman", serif';x.fillText('SHORT CUT',256,68,484);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.userData.paintedOnce=true;cutWords=new T.MeshStandardMaterial({name:'Course | short cut',map:t,roughness:.72});}
   const F=new Fence();F.log(.075,2.55,{y:1.16,tilt:Math.PI/2,seed:5,taper:.08});
   const board=(half,tall,deep)=>{const s=new T.Shape();s.moveTo(-half,-tall);s.lineTo(half-.02,-tall);s.lineTo(half+tall*.95,0);s.lineTo(half-.02,tall);s.lineTo(-half,tall);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:false});g.translate(0,0,-deep/2);if(side<0)g.rotateY(Math.PI);return g;};
   F.put(board(.80,.27,.05),painted,{x:side*.10,y:2.02,z:-.10,tint:'#b3362a'});F.put(board(.765,.225,.056),painted,{x:side*.10,y:2.02,z:-.10,tint:'#f4efe2'});
   F.put(new T.PlaneGeometry(1.42,.355).rotateY(Math.PI),cutWords,{x:side*.085,y:2.02,z:-.1295});
   for(let i=0;i<6;i++){const a=i*1.05,k=rough(i,9);F.put(chamfer(.20+.08*k,.15+.07*rough(i,6),.17+.05*k,.03,1.4,i+40),dry,{x:Math.cos(a)*.19,y:.05,z:Math.sin(a)*.19,rot:[(k-.5)*.3,-a,(k-.5)*.3]});}
   cutSigns[side]=F.finish();cutSigns[side].name='Course | signpost';}
  const g=new T.Group();g.name='Course | signpost';g.add(...cutSigns[side].clone(true).children);return g;
 }

 /* ---- a rail comes down ---- */
 const falling=[],q=new T.Quaternion(),v=new T.Vector3(),e=new T.Euler();
 /** Knocks the top piece out of its cups. push: +1 the way she rides. */
 function knock(g,push=1){
  const up=(g.userData.rails||[]).filter(r=>!r.userData.down);if(!up.length)return false;up.sort((a,b)=>b.userData.rail[1]-a.userData.rail[1]);
  const hit=up.slice(0,up.length>3?2:1);hit.forEach((r,i)=>{r.userData.down=true;falling.push({r,lie:lying(g,r.userData.rail),at:r.userData.rail,t:0,y:0,vy:.5,z:0,vz:push*(.9+.5*rough(falling.length,i)),roll:0,vr:push*(4+2*rough(i,3)),yaw:0,vyaw:(rough(falling.length+7,i)-.5)*1.1,tip:0,vtip:(rough(i,falling.length)-.5)*1.4});});return true;
 }
 /** Height and tilt of the ground where a rail comes to rest, seen from its fence. */
 function lying(g,at){
  const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y),tilt=Math.tan(g.children[0]?.children[0]?.rotation.z||g.children[0]?.rotation.z||0),h=(x,z)=>groundH(g.position.x+c*x+s*z,g.position.z-s*x+c*z)-g.position.y-tilt*x;
  return z=>{const a=h(at[0]-1.4,z),b=h(at[0]+1.4,z);return[Math.max((a+b)/2,h(at[0],z)),Math.atan2(b-a,2.8)];};
 }
 function pose(o){const a=o.at;q.setFromEuler(e.set(o.roll,o.yaw,o.tip,'YXZ'));v.set(a[0],a[1],a[2]).applyQuaternion(q);o.r.quaternion.copy(q);o.r.position.set(a[0]-v.x,a[1]+o.y-v.y,a[2]+o.z-v.z);}
 function update(dt){
  for(let i=falling.length-1;i>=0;i--){const o=falling[i];o.t+=dt;o.vy-=9.8*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.roll+=o.vr*dt;o.yaw+=o.vyaw*dt;o.tip+=o.vtip*dt;const[ground,tilt]=o.lie(o.at[2]+o.z),floor=ground+.075-o.at[1];
   if(o.y<floor){o.y=floor;if(o.vy<0)o.vy*=-.28;o.vz*=.62;o.vr*=.62;o.vyaw*=.5;o.vtip=(tilt-o.tip)*9;}
   pose(o);if(o.t>2.4){o.tip=tilt;o.y=floor;pose(o);falling.splice(i,1);}}
 }
 /** Every rail back in its cups. */
 function restore(g){for(const r of g.userData.rails||[]){r.userData.down=false;r.position.set(0,0,0);r.quaternion.identity();const i=falling.findIndex(o=>o.r===r);if(i>=0)falling.splice(i,1);}}
 return{SHOW,WILD,MARKS,make,template,gateways,litter,pickups,strewn,startPen,cutSign,TREAT_OF,knock,update,restore,flag,numberBoard,materials:{painted,bark,brick},state:{kept,falling}};
}
