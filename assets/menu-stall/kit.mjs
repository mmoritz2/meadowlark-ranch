/* Shared pieces for the stall menu: textures, materials, board geometry and a small mesh builder.
 * Units are metres. x = right, y = up, z = toward the player standing in the stall. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function rng(seed=1){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const BASE=new URL('../',import.meta.url).href;
const loader=new THREE.TextureLoader();
/* The files are fetched at once, but unpacked one after the other, away from the ranch's frames where the browser can do that:
 * a large picture unpacked is sixteen megabytes, and each(t) sends it to the graphics card and lets go of it before the next. */
const pending=[];
export async function texturesReady(each=()=>{}){while(pending.length){const t=await pending.shift()();if(t)await each(t);}}
export function tex(path,{srgb=false,repeat=true,flipY=false,aniso=8}={}){
 const t=new THREE.Texture(),file=flipY||typeof createImageBitmap!=='function'?null:fetch(BASE+path).then(r=>{if(!r.ok)throw new Error('picture '+r.status);return r.blob();});file?.catch(()=>{});
 pending.push(async()=>{try{
   if(file)try{t.image=await createImageBitmap(await file,{premultiplyAlpha:'none',colorSpaceConversion:'none'});t.userData.unpacked=true;}catch(e){}
   if(!t.image)t.image=(await loader.loadAsync(BASE+path)).image;t.needsUpdate=true;return t;}
  catch(e){console.warn('stall texture missing',path);return null;}});
 t.flipY=flipY;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

/* ---- materials -------------------------------------------------------------------------------- */
/* Barn dirt: boards are darker and dustier near the ground, and straw dust sits on top edges. */
const grimeHead='varying vec3 vBarnP;varying vec3 vBarnN;\n';
function grime(m,{floor=.55,dust=.35}={}){
 m.onBeforeCompile=s=>{
  s.vertexShader=grimeHead+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBarnP=(modelMatrix*vec4(transformed,1.)).xyz;vBarnN=normalize(mat3(modelMatrix)*objectNormal);');
  s.fragmentShader=grimeHead+`float bH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.7);return fract(p.x*p.y*95.43);}
float bN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bH(i),bH(i+vec2(1,0)),f.x),mix(bH(i+vec2(0,1)),bH(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {vec3 bP=vec3(mod(vBarnP.x+2.1,4.8)-2.1,vBarnP.yz);vec2 q=vec2(bP.x+bP.z,bP.y);float n=bN(q*vec2(2.3,3.1))*.6+bN(q*vec2(9.,11.))*.4;
 float low=1.-smoothstep(.05,1.15,bP.y+n*.5-.25);diffuseColor.rgb*=mix(1.,${(1-floor).toFixed(3)},low);
 diffuseColor.rgb*=.80+.36*n;
 float up=smoothstep(.55,.95,vBarnN.y)*(.45+.55*bN(bP.xz*14.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.27,.15),up*${dust.toFixed(3)});}`);
 };
 m.customProgramCacheKey=()=>'stall-grime-'+floor+'-'+dust;return m;
}
/* trodden earth: the woodland ground with its leaves' colour taken out, swept paler down the middle */
function earth(m){m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vBarnP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBarnP=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vBarnP;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {float l=dot(diffuseColor.rgb,vec3(.35,.55,.1));vec3 far=texture2D(map,vMapUv/3.).rgb;float b=dot(far,vec3(.35,.55,.1));diffuseColor.rgb=vec3(1.18,1.0,.80)*(.075+l*.55)*(.65+b*2.2);
 float mid=smoothstep(1.5,.2,abs(vBarnP.z+3.7));diffuseColor.rgb*=vBarnP.z>-5.35&&vBarnP.x>-7.3?mix(.7,1.12,mid):1.;if(vBarnP.z<-5.4||vBarnP.x<-7.3)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.17,.05),.55);}`);};
 m.customProgramCacheKey=()=>'stall-earth';return m;}
export function createMaterials(){
 const T={};
 const set=(n,p)=>({map:tex(`textures/builder/${p}_diff.webp`,{srgb:true}),normalMap:tex(`textures/builder/${p}_nor_gl.webp`),arm:tex(`textures/builder/${p}_arm.webp`)});
 T.planks=set('planks','weathered_brown_planks');T.pine=set('pine','coated_pine');T.leather=set('leather','brown_leather');T.linen=set('linen','rough_linen');
 T.floor={map:tex('textures/realism/forest_floor_albedo.jpg',{srgb:true}),normalMap:tex('textures/realism/forest_floor_normal.jpg')};
 const std=(o,t,arm=true)=>new THREE.MeshStandardMaterial({vertexColors:true,...(t?{map:t.map,normalMap:t.normalMap}:{}),...(t&&t.arm&&arm?{roughnessMap:t.arm,roughness:1}:{}),...o});
 const N=v=>new THREE.Vector2(v,-v);
 const M={
  wood:grime(std({normalScale:N(1.5),color:0xffffff,metalness:0},T.planks)),
  pine:grime(std({normalScale:N(.9),color:0xffffff,metalness:0},T.pine),{floor:.2,dust:.12}),
  leather:std({normalScale:N(.7),color:0xffffff,metalness:0,envMapIntensity:1.2},T.leather),
  linen:std({normalScale:N(.8),color:0xffffff,side:THREE.DoubleSide},T.linen),
  brass:std({color:0xb0843f,metalness:.72,roughness:.42,envMapIntensity:1.7}),
  gold:std({color:0xe6b656,metalness:1,roughness:.3,envMapIntensity:2.2}),
  iron:std({color:0x4a4744,metalness:.85,roughness:.56,envMapIntensity:1.1}),
  rubber:std({color:0x15130f,roughness:.75}),
  satin:new THREE.MeshPhysicalMaterial({vertexColors:true,color:0xffffff,roughness:.55,sheen:1,sheenRoughness:.35,sheenColor:new THREE.Color(.5,.5,.5),side:THREE.DoubleSide}),
  paper:std({color:0xffffff,roughness:.86,side:THREE.DoubleSide}),
  glass:new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.06,transparent:true,opacity:.10,envMapIntensity:2.2,depthWrite:false}),
  dirt:earth(std({color:0xffffff,roughness:1,normalScale:N(.8)},T.floor)),
 };
 for(const [k,m] of Object.entries(M))m.name='stall-'+k;
 return {M,T};
}

/* ---- geometry --------------------------------------------------------------------------------- */
const ROWS=12,ROW0=37/900,ROWH=69.15/900;       // the 12 whole boards in the weathered planks picture
/* One real board: length on X, height on Y, thickness on Z, worn chamfered edges, a slight natural bend. */
export function board(L,H,T,{r=Math.random,row=Math.floor(r()*ROWS),u=r()*4,tile=2.1,seg=Math.max(1,Math.round(L/.35)),warp=.0025,ch=Math.min(.006,T*.3,H*.2),pine=false}={}){
 const h=H/2,t=T/2,a=[[-h+ch,t],[h-ch,t],[h,t-ch],[h,-t+ch],[h-ch,-t],[-h+ch,-t],[-h,-t+ch],[-h,t-ch]];
 const v0=pine?r():ROW0+row*ROWH+.0055,vh=pine?H/1.2:ROWH-.011;
 const pos=[],nor=[],uv=[],ix=[],p1=r()*6,p2=r()*6,w1=warp*(r()*2-1),w2=warp*(r()*2-1);
 const bend=x=>[Math.sin(x/L*Math.PI+p1*.1)*w1+Math.sin(x/L*7+p2)*w1*.25,Math.sin(x/L*Math.PI)*w2+Math.sin(x/L*9+p1)*w2*.2];
 for(let e=0;e<8;e++){
  const A=a[e],B=a[(e+1)%8],dy=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(dy,dz),ny=-dz/l*-1,nz=dy/l;
  const face=e===0||e===4,back=e>=3&&e<=5;const f0=(A[0]+h)/H,f1=(B[0]+h)/H;const base=pos.length/3;
  for(let i=0;i<=seg;i++){const x=-L/2+L*i/seg,[by,bz]=bend(x);
   for(const [P,f] of [[A,f0],[B,f1]]){pos.push(x,P[0]+by,P[1]+bz);nor.push(0,-dz/l,dy/l);const edge=e===2||e===6;uv.push((u+(back?.37:0)+x/tile),v0+vh*(edge?(P[1]+t)/T*.35+.3:1-f));}}
  for(let i=0;i<seg;i++){const q=base+i*2;ix.push(q,q+2,q+1,q+1,q+2,q+3);}
 }
 for(const s of[-1,1]){const base=pos.length/3,x=s*L/2,[by,bz]=bend(x);pos.push(x,by,bz);nor.push(s,0,0);uv.push(u+.02,v0+vh*.5);
  for(const P of a){pos.push(x,P[0]+by,P[1]+bz);nor.push(s,0,0);uv.push(u+.02+P[1]*.8,v0+vh*(1-(P[0]+h)/H));}
  for(let i=0;i<8;i++){const p=base+1+i,q=base+1+(i+1)%8;s>0?ix.push(base,q,p):ix.push(base,p,q);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return fixWinding(g);
}
/* make every triangle face the way its normals point (saves arguing about winding in each recipe) */
export function fixWinding(g){const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,a=V(),b=V(),c=V(),m=V();
 for(let i=0;i<ix.length;i+=3){a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2]);b.sub(a);c.sub(a);b.cross(c);m.fromBufferAttribute(n,ix[i]);if(b.dot(m)<0){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t;}}return g;}
export function rbox(w,h,d,r=.01,seg=2){                                    // box with rounded edges, uv in metres
 const n=seg*2+1;r=Math.min(w/2,h/2,d/2,r);const g=new THREE.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,q=g.attributes.normal,uv=g.attributes.uv,b=[w/2-r,h/2-r,d/2-r],hs=.5/n;
 for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],N=[Math.abs(q.getX(i)),Math.abs(q.getY(i)),Math.abs(q.getZ(i))],c=v.map(k=>k-Math.sign(k)*hs),l=Math.hypot(...c)||1;
  const P=v.map((k,j)=>b[j]*Math.sign(k)+c[j]/l*r);p.setXYZ(i,...P);q.setXYZ(i,c[0]/l,c[1]/l,c[2]/l);N[0]>.5?uv.setXY(i,P[2],P[1]):N[1]>.5?uv.setXY(i,P[0],P[2]):uv.setXY(i,P[0],P[1]);}
 return g;}
export function tube(pts,r,{closed=false,seg=8,n}={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),closed,'centripetal');return new THREE.TubeGeometry(c,n||Math.max(10,pts.length*7),r,seg,closed);}
export function lathe(pts,{seg=40,smooth=0}={}){let q=pts.map(p=>new THREE.Vector2(...p));if(smooth){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],0)),false,'centripetal');q=c.getPoints(smooth).map(p=>new THREE.Vector2(Math.max(1e-4,p.x),p.y));}return new THREE.LatheGeometry(q,seg);}
export function sheet(f,n,m){const pos=[],uv=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const p=f(i/n,j/m);pos.push(p.x,p.y,p.z);uv.push(i/n,j/m);}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}
export function strap(pts,w,t,{n,up=V(0,0,1)}={}){                       // a flat leather strap that follows a path
 const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal');n=n||pts.length*7;const pos=[],uv=[],ix=[],nor=[];let len=0,prev=null;
 for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),g=c.getTangentAt(i/n),s=V().crossVectors(g,up).normalize(),o=V().crossVectors(s,g).normalize();if(prev)len+=p.distanceTo(prev);prev=p;
  const q=[[-1,1],[1,1],[1,-1],[-1,-1]];for(let k=0;k<4;k++)for(const e of[k,(k+1)%4]){const P=p.clone().addScaledVector(s,q[e][0]*w/2).addScaledVector(o,q[e][1]*t/2);pos.push(P.x,P.y,P.z);const N=k===0?o:k===1?s:k===2?o.clone().negate():s.clone().negate();nor.push(N.x,N.y,N.z);uv.push(len*2.2,(q[e][0]*w/2+q[e][1]*t)*2.2);}}
 for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*8+k*2,b=a+8;ix.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return fixWinding(g);}

/* ---- builder: many small parts in, one mesh per material out ------------------------------------- */
const _c=new THREE.Color();
export class Builder{
 constructor(M,name=''){this.M=M;this.parts=new Map();this.stack=[new THREE.Matrix4()];this.name=name;}
 at(o,fn){const m=mat4(o);this.stack.push(this.stack.at(-1).clone().multiply(m));fn();this.stack.pop();return this;}
 add(g,mat,o={},color=0xffffff,k=1){
  const m=this.stack.at(-1).clone().multiply(mat4(o));let q=g.index?g:g;if(!q.index){const n=q.attributes.position.count,ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;q.setIndex(new THREE.BufferAttribute(ix,1));}
  for(const a of Object.keys(q.attributes))if(!['position','normal','uv','color'].includes(a))q.deleteAttribute(a);
  const n=q.attributes.position.count;if(!q.attributes.uv)q.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
  if(o.uv){const uv=q.attributes.uv;for(let i=0;i<n;i++)uv.setXY(i,uv.getX(i)*o.uv[0]+(o.uv[2]||0),uv.getY(i)*o.uv[1]+(o.uv[3]||0));}
  if(!q.attributes.color){_c.set(color);if(typeof color==='object'&&color.length)_c.setRGB(...color);const a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=_c.r*k;a[i*3+1]=_c.g*k;a[i*3+2]=_c.b*k;}q.setAttribute('color',new THREE.BufferAttribute(a,3));}
  if(q.index.array instanceof Uint16Array)q.setIndex(new THREE.BufferAttribute(new Uint32Array(q.index.array),1));
  q.applyMatrix4(m);if(!this.parts.has(mat))this.parts.set(mat,[]);this.parts.get(mat).push(q);return this;
 }
 build(o){const w=this.steps(o);let q;while(!(q=w.next()).done);return q.value;}
 *steps({cast=true,receive=true}={}){const G=new THREE.Group();G.name=this.name;
  for(const [k,list] of this.parts){yield;const g=mergeGeometries(list,false);if(!g)throw new Error('merge '+k);const mat=typeof k==='string'?this.M[k]:k;const m=new THREE.Mesh(g,mat);m.name=this.name+'-'+(typeof k==='string'?k:'own');m.castShadow=cast&&!mat.transparent;m.receiveShadow=receive;G.add(m);list.length=0;}
  this.parts.clear();return G;}
}
const _q=new THREE.Quaternion(),_e=new THREE.Euler();
export function mat4(o={}){if(o.isMatrix4)return o;const p=o.p||[0,0,0],r=o.r||[0,0,0],s=o.s==null?[1,1,1]:typeof o.s==='number'?[o.s,o.s,o.s]:o.s;return new THREE.Matrix4().compose(V(...p),_q.setFromEuler(_e.set(r[0],r[1],r[2],o.order||'XYZ')).clone(),V(...s));}
