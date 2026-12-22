/* The Gryphling: a griffin cub with a real body.
 * The lion half is the game's scanned, rigged cat ("Bicolor Cat", CC BY 4.0, credited in ATTRIBUTION.md) with its
 * own head taken off, a cub's gold coat and a tufted tail. The eagle half is original: a sculpted head (skull,
 * overhanging brows, hooked beak, cere, wet eyes), a ruff of separate feathers that rides on the neck's own skin
 * weights, ear tufts, and the same layered wings the winged horses have, in small.
 * gryphlingBody() builds it once, when the file loads; gryphlingWings() gives each cub its pair. */
import {createFeatheredWings} from './feathered-wings.js?v=proud-wings-2';
const clamp01=v=>v<0?0:v>1?1:v,ss=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);},hash=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s);};
const HEAD=.050,WING=.27;   // the skull's radius and the wings' size, in the cat's own units (it stands .37 high)

/* ---- the skull, as distances; its radius is found by stepping in from outside ------------------- */
const smin=(a,b,k)=>{const h=clamp01(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h);},smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k0=Math.hypot(a,b,c),k1=Math.hypot(a/rx,b/ry,c/rz);return k1<1e-9?-Math.min(rx,ry,rz):k0*(k0-1)/k1;};
const cap=(x,y,z,a,b,ra,rb)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=clamp01(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-(ra+(rb-ra)*t);};
const EYE=[.60,.13,.50],EYE_R=.235;
function skull(X,y,z){const x=Math.abs(X);
 let d=ell(x,y,z,0,.02,-.08,.84,.80,1.0);
 d=smin(d,ell(x,y,z,.34,-.27,.12,.50,.48,.62),.22);                       // cheeks and jaw muscle
 d=smin(d,ell(x,y,z,0,-.07,.66,.43,.44,.56),.24);                         // the lores, running into the beak
 d=smax(d,y-.72+.10*z*z,.18);                                             // an eagle's flat crown
 d=smax(d,-ell(x,y,z,.80,.11,.60,.27,.21,.34),.10);                       // the hollow the eye sits in
 d=smin(d,cap(x,y,z,[.70,.40,.12],[.38,.34,.86],.10,.075),.10);           // the brow over it
 return d;}
function headGeometry(THREE){
 const pos=[],reg=[],flow=[],idx=[],nA=44,nB=30;
 // skull: rings from the front pole (hidden in the beak) back to the nape. reg 0 feathers, 1 beak, 2 eyeball
 for(let i=0;i<=nB;i++){const v=i/nB,th=Math.PI*(.06+.94*Math.pow(v,.92));for(let j=0;j<=nA;j++){const ph=j/nA*Math.PI*2,dx=Math.sin(th)*Math.sin(ph),dy=Math.sin(th)*Math.cos(ph),dz=Math.cos(th);let t=1.9;for(let k=0;k<60;k++){const d=skull(dx*t,dy*t,dz*t);if(d<.0008)break;t-=d*.8;if(t<.05)break;}
  pos.push(dx*t,dy*t,dz*t);reg.push(0);flow.push(j/nA,v);}}
 for(let i=0;i<nB;i++)for(let j=0;j<nA;j++){const a=i*(nA+1)+j,b=a+nA+1;idx.push(a,b,a+1,a+1,b,b+1);}
 const tube=(P,nr,ns,sec)=>{const base=pos.length/3,R=[];for(let i=0;i<=nr;i++){const u=i/nr,x=u*(P.length-1),k=Math.min(P.length-2,Math.floor(x)),f=x-k,p0=P[Math.max(0,k-1)],p1=P[k],p2=P[k+1],p3=P[Math.min(P.length-1,k+2)];
   R.push(p1.map((_,c)=>.5*(2*p1[c]+(p2[c]-p0[c])*f+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*f*f+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*f*f*f)));}
  for(let i=0;i<=nr;i++){const a=R[Math.max(0,i-1)],b=R[Math.min(nr,i+1)],ty=b[1]-a[1],tz=b[0]-a[0],l=Math.hypot(ty,tz)||1,ny=tz/l,nz=-ty/l;for(let j=0;j<=ns;j++){const an=j/ns*Math.PI*2,q=sec(Math.sin(an),Math.cos(an),i/nr);pos.push(q[0]*R[i][2],R[i][1]+q[1]*R[i][3]*ny,R[i][0]+q[1]*R[i][3]*nz);reg.push(1);flow.push(j/ns,i/nr);}}
  for(let i=0;i<nr;i++)for(let j=0;j<ns;j++){const a=base+i*(ns+1)+j,b=a+ns+1;idx.push(a,b,a+1,a+1,b,b+1);}};
 // beak: [z, y, half width, half height]; a keel along the top, a sharp edge below
 tube([[.70,.02,.33,.33],[.96,.03,.275,.305],[1.20,.015,.215,.262],[1.41,-.07,.155,.210],[1.56,-.22,.102,.152],[1.625,-.41,.056,.096],[1.61,-.57,.020,.042],[1.595,-.635,.004,.006]],22,18,(s,c)=>[s*(c>0?1-.28*c*c:1),c>0?c:c*.72]);
 tube([[.68,-.26,.28,.15],[.92,-.275,.225,.125],[1.15,-.30,.155,.095],[1.33,-.345,.080,.058],[1.41,-.38,.008,.01]],10,14,(s,c)=>[s,c>0?c*.55:c]);
 for(const sg of [-1,1]){const base=pos.length/3,n=16,m=12;for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const t=i/m*Math.PI,p=j/n*Math.PI*2;pos.push(sg*EYE[0]+EYE_R*Math.sin(t)*Math.cos(p),EYE[1]+EYE_R*Math.cos(t),EYE[2]+EYE_R*Math.sin(t)*Math.sin(p));reg.push(2);flow.push(0,0);}
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=base+i*(n+1)+j,b=a+n+1;idx.push(a,a+1,b,a+1,b+1,b);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos.map(v=>v*HEAD),3));g.setAttribute('aReg',new THREE.Float32BufferAttribute(reg,1));g.setAttribute('aFlow',new THREE.Float32BufferAttribute(flow,2));g.setIndex(idx);g.computeVertexNormals();
 // the seams of the closed rings share their normals
 const N=g.attributes.normal,n=new THREE.Vector3();for(let i=0;i<=nB;i++){const a=i*(nA+1),b=a+nA;n.set(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,n.x,n.y,n.z);N.setXYZ(b,n.x,n.y,n.z);}
 return g;}
export const GRYPHLING_EYES={at:[[EYE[0]*HEAD+.10*HEAD,EYE[1]*HEAD,(EYE[2]+.12)*HEAD],[-EYE[0]*HEAD-.10*HEAD,EYE[1]*HEAD,(EYE[2]+.12)*HEAD]],to:[[.78,.02,.62],[-.78,.02,.62]],r:.185*HEAD};

function headMaterial(THREE){
 const m=new THREE.MeshPhysicalMaterial({name:'gryph-head',color:'#ffffff',roughness:.78,sheen:.35,sheenRoughness:.6,sheenColor:new THREE.Color('#fff4de'),envMapIntensity:.5});
 return m;}
function paintHead(m){const prev=m.onBeforeCompile,k0=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?m.customProgramCacheKey.bind(m):()=>'';
 m.onBeforeCompile=(sh,r)=>{prev&&prev.call(m,sh,r);
  sh.vertexShader='attribute float aReg;attribute vec2 aFlow;varying float vReg;varying vec2 vFlow;varying vec3 vHd;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvReg=aReg;vFlow=aFlow;vHd=position/'+HEAD.toFixed(4)+';');
  sh.fragmentShader=`varying float vReg;varying vec2 vFlow;varying vec3 vHd;
float ghH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ghN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ghH(i),ghH(i+vec2(1,0)),f.x),mix(ghH(i+vec2(0,1)),ghH(i+vec2(1,1)),f.x),f.y);}
/* small pointed feathers in staggered rows, laid from the beak back: x tone, y height */
vec2 ghFeather(vec2 uv,vec2 n){vec2 best=vec2(.5,0.0);for(int k=1;k>=0;k--){float row=floor(uv.y*n.y)-float(k);vec2 q=vec2(uv.x*n.x+.5*mod(row,2.0),uv.y*n.y-row);float id=floor(q.x),h=ghH(vec2(id,row));float x=fract(q.x)-.5+(h-.5)*.25,len=1.55+.35*h,t=q.y/len,w=.62*pow(max(0.0,1.0-t),.55);
 if(t<1.0&&abs(x)<w){float shaft=1.0-smoothstep(.0,.07,abs(x)),edge=smoothstep(w,w*.6,abs(x))*smoothstep(1.0,.80,t);best=vec2(.70+.30*t+.10*(h-.5)-.10*shaft-.16*(1.0-edge),.35+.65*t+.12*shaft-abs(x)*.35);}}return best;}
`+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float ghBump=0.0;
 {vec3 h=vHd;h.x=abs(h.x);
  if(vReg<.5){float fine=smoothstep(1.2,.2,h.z);vec2 fe=ghFeather(vFlow,vec2(46.0,30.0));vec2 w=fwidth(vFlow*vec2(46.0,30.0));float k=1.0-smoothstep(.35,.9,max(w.x,w.y));fe=mix(vec2(.86,.6),fe,k);
   vec3 white=vec3(1.0,.95,.84),cream=vec3(.80,.66,.45);vec3 c=mix(white,cream,smoothstep(.35,-.7,h.y)*.35+.25*smoothstep(-.2,-.95,h.z));c*=fe.x*(.93+.12*ghN(vFlow*vec2(9.0,7.0)));
   float line=smoothstep(.17,.04,abs(h.y-.13+.10*(h.z-.6)))*smoothstep(.20,.34,h.z)*smoothstep(1.02,.86,h.z)*smoothstep(.28,.45,h.x);   // the dark line from the beak through the eye
   float sock=smoothstep(.40,.24,length((h-vec3(.66,.12,.55))*vec3(1.0,1.15,1.0)));c=mix(c,vec3(.165,.105,.055),max(line*.72,sock*.86));
   diffuseColor.rgb=c;ghBump=fe.y*fine;}
  else if(vReg<1.5){float back=smoothstep(1.10,.98,h.z+.10*h.y),tip=smoothstep(1.20,1.66,h.z-.55*min(0.0,h.y+.1));
   vec3 horn=mix(vec3(.66,.36,.050),vec3(.090,.062,.040),tip*.92);horn*=.86+.2*ghN(vec2(h.z*9.0,h.y*30.0));vec3 cere=vec3(.74,.45,.060);vec3 c=mix(horn,cere,back);
   float nos=smoothstep(.075,.035,length((h-vec3(.215,.085,1.05))*vec3(.6,1.35,.8)));c=mix(c,vec3(.030,.016,.010),nos);c*=mix(1.0,.55,smoothstep(-.10,-.20,h.y)*smoothstep(1.42,1.28,h.z));
   diffuseColor.rgb=c;roughnessFactor=mix(.34,.55,back);ghBump=.10*ghN(vec2(h.z*16.0,h.y*46.0))-nos;}
  else{diffuseColor.rgb=vec3(.020,.012,.008);roughnessFactor=.12;}}`)
   .replace('#include <clearcoat_normal_fragment_begin>',`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(abs(det)*normal-sign(det)*(dFdx(ghBump)*r1+dFdy(ghBump)*r2)*.0016);}
#include <clearcoat_normal_fragment_begin>`);};
 m.customProgramCacheKey=()=>k0()+'|gryph-head-1';}

/* ---- the ruff: real feathers grown on the neck, the nape, the ears and the tail ------------------ */
const FEATHER=[[0,.20],[.30,.95],[.62,.86],[.86,.45],[1,.02]];
function featherSink(){const pos=[],nor=[],uv=[],col=[],si=[],sw=[],idx=[];
 return {add(THREE,p,dir,n,len,wid,c,W,curl=.18){const side=new THREE.Vector3().crossVectors(dir,n).normalize(),base=pos.length/3,q=new THREE.Vector3();
   for(const [t,w] of FEATHER)for(let j=-1;j<=1;j++){const lift=(.10*Math.sin(t*Math.PI)-curl*t*t)*len+(j?0:.05*len*(1-t));q.copy(p).addScaledVector(dir,t*len).addScaledVector(side,j*w*wid*.5).addScaledVector(n,lift);pos.push(q.x,q.y,q.z);q.copy(n).addScaledVector(side,j*.55).addScaledVector(dir,.25*t).normalize();nor.push(q.x,q.y,q.z);uv.push(.5+j*.5,t);const k=.46+.54*ss(.05,.75,t);col.push(c[0]*k,c[1]*k,c[2]*k);
    for(let e=0;e<4;e++){si.push(W[e]?W[e][0]:0);sw.push(W[e]?W[e][1]:0);}}
   for(let i=0;i<FEATHER.length-1;i++)for(let j=0;j<2;j++){const a=base+i*3+j,b=a+3;idx.push(a,b,a+1,a+1,b,b+1);}},
  geometry(THREE){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);return g;}};}
function ruffMaterial(THREE){const m=new THREE.MeshPhysicalMaterial({name:'gryph-ruff',vertexColors:true,side:THREE.DoubleSide,roughness:.8,sheen:.3,sheenRoughness:.6,sheenColor:new THREE.Color('#fff0d4'),envMapIntensity:.5});
 return m;}
function paintRuff(m){const prev=m.onBeforeCompile,k0=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?m.customProgramCacheKey.bind(m):()=>'';
 m.onBeforeCompile=(sh,r)=>{prev&&prev.call(m,sh,r);sh.vertexShader='varying vec2 vFe;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFe=uv;');
  sh.fragmentShader='varying vec2 vFe;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float x=abs(vFe.x-.5)*2.0,a=(vFe.y*26.0-x*9.0),k=1.0-smoothstep(.3,.9,fwidth(a));diffuseColor.rgb*=(1.0-.10*k*(.5+.5*sin(a*6.283)))*(1.0-.22*smoothstep(.16,.0,x))*(1.0-.12*smoothstep(.75,1.0,x));}`)
   .replace('#include <opaque_fragment>',`
 #if NUM_DIR_LIGHTS > 0
  outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(max(0.0,-dot(normal,directionalLights[0].direction))*.09*vFe.y);
 #endif
#include <opaque_fragment>`);};
 m.customProgramCacheKey=()=>k0()+'|gryph-ruff-1';}
/* a cloned material leaves its shader behind, so each cub's copies are painted here */
export function gryphlingPaint(materials){for(const m of materials){if(m.name==='gryph-head')paintHead(m);else if(m.name==='gryph-ruff')paintRuff(m);}}

export function gryphlingBody({THREE,scene,animations,options}){
 const O=options||{};scene.updateMatrixWorld(true);
 const root=new THREE.Matrix4().copy(scene.matrixWorld).invert(),find=s=>{let b=null;scene.traverse(o=>{if(!b&&o.isBone&&o.name.replace(/_\d+$/,'').endsWith(s))b=o;});if(!b)throw new Error('gryphling bone '+s);return b;};
 const at=o=>new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(root),neckTop=find('Neck_TopSHJnt'),neck1=find('Neck_01SHJnt'),spineT=find('Spine_TopSHJnt'),spine4=find('Spine_04SHJnt'),tailE=find('Tail_01_05SHJnt'),tail4=find('Tail_01_04SHJnt');
 let body=null,catHead=null,bits=null;scene.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh){if(o.material.name==='cat_diffuse')body=o;else bits=o;}else catHead=o;});if(!body)throw new Error('gryphling body missing');
 // the cat's head goes; its place and size are the eagle's
 const box=new THREE.Box3().setFromObject(catHead).applyMatrix4(root),hc=box.getCenter(new THREE.Vector3());catHead.removeFromParent();
 if(bits){const g=bits.geometry.clone(),ix=g.index.array,p=g.attributes.position,keep=[];for(let t=0;t<ix.length;t+=3)if(Math.max(p.getY(ix[t]),p.getY(ix[t+1]),p.getY(ix[t+2]))<.09)keep.push(ix[t],ix[t+1],ix[t+2]);g.setIndex(keep);bits.geometry=g;if(!keep.length)bits.removeFromParent();}
 const mount=(bone,p,scale,pitch=0)=>{const g=new THREE.Group(),m=new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pitch),new THREE.Vector3(scale,scale,scale));m.premultiply(scene.matrixWorld).premultiply(new THREE.Matrix4().copy(bone.matrixWorld).invert());m.decompose(g.position,g.quaternion,g.scale);bone.add(g);return g;};
 const nt=at(neckTop),hp=new THREE.Vector3(hc.x*.3+nt.x*.7,nt.y+(O.headUp??.030),nt.z+(O.headFwd??.030)),pitch=O.headPitch??.10;
 const headG=mount(neckTop,hp,1,pitch);headG.name='gryph-head-mount';const head=new THREE.Mesh(headGeometry(THREE),headMaterial(THREE));head.name='gryph-head';headG.add(head);
 // the neck filled out under the ruff, the tail thinned and tufted
 const g=body.geometry=body.geometry.clone(),P=g.attributes.position=g.attributes.position.clone(),SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,bones=body.skeleton.bones,bi=b=>bones.indexOf(b),v=new THREE.Vector3(),bindM=b=>new THREE.Matrix4().copy(body.skeleton.boneInverses[bi(b)]).invert(),inBind=b=>new THREE.Vector3().setFromMatrixPosition(bindM(b)),toG=new THREE.Matrix4().copy(body.bindMatrix).invert(),bindAt=b=>inBind(b).applyMatrix4(toG),n1=bindAt(neck1),sT=bindAt(spineT),nB=bindAt(neckTop),w4=(i,list)=>{let s=0;for(let k=0;k<4;k++)if(list.includes(SI.getComponent(i,k)))s+=SW.getComponent(i,k);return s;};
 const neckIds=[neckTop,neck1,find('Neck_02SHJnt')].map(bi),tE=bindAt(tailE),t4=bindAt(tail4),tip=tE.clone();{const q=new THREE.Vector3();let far=0;for(let i=0;i<P.count;i++){if(w4(i,[bi(tailE)])<.5)continue;q.fromBufferAttribute(P,i);const e=q.distanceTo(t4);if(e>far){far=e;tip.copy(q);}}}const tdir=tip.clone().sub(tE).normalize();
 const axis=(p,a,b)=>{const d=b.clone().sub(a),t=clamp01(p.clone().sub(a).dot(d)/d.lengthSq());return a.clone().addScaledVector(d,t);};
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const w=w4(i,neckIds);if(w>.02){const c=axis(v,n1,nB);v.sub(c);v.x*=1+.38*w;v.multiplyScalar(1+.16*w).add(c);}P.setXYZ(i,v.x,v.y,v.z);}
 head.updateWorldMatrix(true,false);const hb=bi(neckTop),hm=new THREE.Matrix4().copy(neckTop.matrixWorld).invert().multiply(head.matrixWorld).premultiply(bindM(neckTop)).premultiply(toG);
 /* the cat's chin and mouth stood out under the beak: drawn back to the line of a throat */
 {const inv=hm.clone().invert(),f=1/HEAD;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(inv).multiplyScalar(f);if(v.y<-2.3||v.y>.6||v.z<-1.5||v.length()>4)continue;const lim=.30-.45*clamp01((-v.y-.5)/.8),k=1-ss(1.5,2.3,-v.y);if(v.z>lim){v.z+=(lim+(v.z-lim)*.12-v.z)*k;v.multiplyScalar(HEAD).applyMatrix4(hm);P.setXYZ(i,v.x,v.y,v.z);}}}
 {const I=g.index.array,keep=[],inv=hm.clone().invert(),far=i=>{v.fromBufferAttribute(P,i).applyMatrix4(inv).multiplyScalar(1/HEAD);return v.y+.35*v.z>(O.cut??-.72)&&v.z>-2.2&&v.length()<4;};for(let t=0;t<I.length;t+=3)if(!(far(I[t])&&far(I[t+1])&&far(I[t+2])))keep.push(I[t],I[t+1],I[t+2]);g.setIndex(keep);}
 g.computeVertexNormals();
 /* feathers on the neck: spread over its skin by area, each taking the weights of the skin it grows from */
 const sink=featherSink(),ix=g.index.array,N=g.attributes.normal,tris=[];let area=0;const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),d=new THREE.Vector3(),down=sT.clone().sub(nB).normalize();
 const chest=[spineT,find('l_Clavicle_01_01SHJnt'),find('r_Clavicle_01_01SHJnt'),spine4].map(bi);
 for(let t=0;t<ix.length;t+=3){const w=Math.min(...[0,1,2].map(k=>w4(ix[t+k],neckIds)+.55*w4(ix[t+k],chest)));a.fromBufferAttribute(P,ix[t]);if(w<.24||a.y<sT.y-.050||a.z<sT.z-.03)continue;b.fromBufferAttribute(P,ix[t+1]);c.fromBufferAttribute(P,ix[t+2]);const ar=b.clone().sub(a).cross(c.clone().sub(a)).length();area+=ar;tris.push([t,area]);}
 const lin=h=>{const k=new THREE.Color(h);return [k.r,k.g,k.b];},mixC=(p,q,k)=>p.map((x,i)=>x+(q[i]-x)*k),WHITE=lin('#efe6d2'),GOLD=lin('#b98a48'),DARK=lin('#4a2f18');
 const total=O.ruff??560;for(let i=0;i<total;i++){const r=((i+.5)/total+hash(i)*.4/total)*area;let lo=0,hi=tris.length-1;while(lo<hi){const m=(lo+hi)>>1;if(tris[m][1]<r)lo=m+1;else hi=m;}const T=tris[lo]&&tris[lo][0];if(T==null)break;
  let u=hash(i+.31),w=hash(i+.77);if(u+w>1){u=1-u;w=1-w;}const I=[ix[T],ix[T+1],ix[T+2]];a.fromBufferAttribute(P,I[0]);b.fromBufferAttribute(P,I[1]);c.fromBufferAttribute(P,I[2]);const p=a.clone().multiplyScalar(1-u-w).addScaledVector(b,u).addScaledVector(c,w);
  n.set(0,0,0);for(const q of I)n.add(d.fromBufferAttribute(N,q));n.normalize();const along=ss(nB.y,sT.y-.01,p.y);d.copy(down).addScaledVector(n,-down.dot(n));d.y-=.25;d.addScaledVector(n,-d.dot(n)).normalize();d.x+=(hash(i+.13)-.5)*.35;d.addScaledVector(n,.20).normalize();const nn=n.clone().addScaledVector(d,-n.dot(d)).normalize();
  const W=[];for(let k=0;k<4;k++)W.push([SI.getComponent(I[0],k),SW.getComponent(I[0],k)]);const k=ss(.55,1.02,along+(hash(i+.53)-.5)*.35);
  sink.add(THREE,p.addScaledVector(n,-.002),d,nn,.030+.014*hash(i+.21)+.010*along,.0145+.004*hash(i+.9),mixC(WHITE,GOLD,k).map(x=>x*(.9+.2*hash(i+.4))),W);}
 /* the nape and the ear tufts sit on the head */
 const hq=new THREE.Matrix3().setFromMatrix4(hm);
 const onHead=(dir,flow,len,wid,col,curl)=>{const D=new THREE.Vector3(...dir).normalize();let t=1.9;for(let k=0;k<60;k++){const e=skull(D.x*t,D.y*t,D.z*t);if(e<.001)break;t-=e*.8;}const p=D.clone().multiplyScalar(t*.985*HEAD).applyMatrix4(hm),nn=D.clone().applyMatrix3(hq).normalize(),f=new THREE.Vector3(...flow).applyMatrix3(hq).normalize();f.addScaledVector(nn,-f.dot(nn)*.8).normalize();const n2=nn.clone().addScaledVector(f,-nn.dot(f)).normalize();sink.add(THREE,p,f,n2,len,wid,col,[[hb,1]],curl);};
 for(let i=0;i<150;i++){const z=-.97+.90*((i+.5)/150),ph=i*2.39996,r=Math.sqrt(1-z*z),dy=r*Math.cos(ph),dx=r*Math.sin(ph);if(dy<-.75&&z>-.2)continue;onHead([dx,dy,z],[dx*.25,-.42,-1],.022+.012*(1-z)*.6+.004*hash(i),.0125,WHITE.map(x=>x*(.9+.16*hash(i+3))),.16);}
 // two rows from under the jaw drape over the join of skull and neck
 for(let r=0;r<3;r++)for(let i=0;i<26;i++){const ph=(i+.5*(r%2))/26*Math.PI*2,rr=.62+.12*r,x=Math.sin(ph)*rr,z=Math.cos(ph)*rr*.85-.28;onHead([x,-.62+.16*r+(z<-.5?.25:0),z],[x*.28,-1,-.18+z*.12],.050-.006*r+.006*hash(i+r*31),.0165,WHITE.map(k=>k*(.88+.2*hash(i*3+r))),.04);}
 for(const sg of [-1,1])for(let i=0;i<7;i++)onHead([sg*(.50+.05*i%.2),.80-.03*i,-.05-.09*i],[sg*(.22+.02*i),.42-.07*i,-1],.044-.003*i,.012,mixC(WHITE,GOLD,.25+.09*i),-.10);
 /* the lion's tuft */
 const tb=bi(tailE),end=tip.clone().addScaledVector(tdir,-(O.tuftAt??.030));for(let i=0;i<46;i++){const ph=i*2.39996,u=(i+.5)/46,rad=new THREE.Vector3(Math.cos(ph),Math.sin(ph),0);rad.addScaledVector(tdir,-rad.dot(tdir)).normalize();const dd=tdir.clone().addScaledVector(rad,.50-.36*u).normalize(),nn=rad.clone().addScaledVector(dd,-rad.dot(dd)).normalize();sink.add(THREE,end.clone().addScaledVector(tdir,.030*u-.008).addScaledVector(rad,.004),dd,nn,.034+.012*hash(i+.6),.011,mixC(DARK,GOLD,.18*hash(i+.2)),[[tb,1]],.30);}
 const ruff=new THREE.SkinnedMesh(sink.geometry(THREE),ruffMaterial(THREE));ruff.name='gryph-ruff';body.parent.add(ruff);ruff.position.copy(body.position);ruff.quaternion.copy(body.quaternion);ruff.scale.copy(body.scale);ruff.updateMatrixWorld(true);ruff.bind(body.skeleton,body.bindMatrix);
 const wm=mount(spine4,at(spine4).add(new THREE.Vector3(0,O.wingUp??.034,O.wingFwd??.012)),WING);wm.name='gryph-wings';wm.userData.wingMount=true;
 /* its flight: the forelegs tucked under the chest, the hind legs trailing, the body riding the beat */
 const base=animations.find(k=>k.name===(O.idle||'Animation'))||animations[0],mixer=new THREE.AnimationMixer(scene),act=mixer.clipAction(base);act.play();act.time=0;mixer.update(0);scene.updateMatrixWorld(true);
 const T=O.beat??.36,F=12,times=new Float32Array(F+1).map((_,i)=>i/F*T),tracks=[],sq=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0).applyQuaternion(scene.getWorldQuaternion(sq)),turned=new Map(),list=[];
 const bend=(s,deg,sway=0,lag=0)=>list.push([find(s),deg*Math.PI/180,sway*Math.PI/180,lag]);
 for(const [L] of [['l'],['r']]){const o=L==='l'?0:.12;bend(L+'_FrontLeg_HipSHJnt',-38,4,o);bend(L+'_FrontLeg_KneeSHJnt',-52,5,.1+o);bend(L+'_FrontLeg_AnkleSHJnt',118,6,.2+o);bend(L+'_HindLeg_HipSHJnt',52,4,.5+o);bend(L+'_HindLeg_Knee1SHJnt',14,3,.55+o);bend(L+'_HindLeg_Knee2SHJnt',-22,3,.6+o);bend(L+'_HindLeg_AnkleSHJnt',46,5,.7+o);}
 bend('Tail_01_02SHJnt',-34,5,.3);bend('Tail_01_03SHJnt',-12,7,.45);bend('Tail_01_04SHJnt',-6,9,.6);bend('Neck_01SHJnt',10,2,.2);bend('Neck_TopSHJnt',-6,2,.3);
 const order=[];scene.traverse(o=>{const e=list.find(q=>q[0]===o);if(e)order.push(e);});const vals=new Map(order.map(e=>[e[0],new Float32Array((F+1)*4)])),save=order.map(e=>e[0].quaternion.clone()),pq=new THREE.Quaternion(),dq=new THREE.Quaternion();
 for(let i=0;i<=F;i++){order.forEach((e,k)=>e[0].quaternion.copy(save[k]));for(const [bone,deg,sway,lag] of order){bone.parent.updateWorldMatrix(true,false);bone.parent.getWorldQuaternion(pq);dq.setFromAxisAngle(X,-(deg+sway*Math.sin((i/F+lag)*Math.PI*2)));bone.quaternion.premultiply(pq.clone().invert().multiply(dq).multiply(pq));vals.get(bone).set(bone.quaternion.toArray(),4*i);bone.updateMatrixWorld(true);}}
 order.forEach((e,k)=>e[0].quaternion.copy(save[k]));
 for(const tr of base.tracks){const nm=THREE.PropertyBinding.parseTrackName(tr.name).nodeName,node=scene.getObjectByName(nm);if(vals.has(node)&&/quaternion$/.test(tr.name))continue;const s=tr.getValueSize(),first=tr.values.slice(0,s);tracks.push(new tr.constructor(tr.name,[0],first));}
 for(const [bone,arr] of vals)tracks.push(new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion',times,arr));
 mixer.stopAllAction();mixer.uncacheRoot(scene);
 return {scene,animations:[...animations,new THREE.AnimationClip('Fly',T,tracks)]};}

let feathers=null;
export function gryphlingWings(THREE,model){
 let mount=null;model.traverse(o=>{if(o.userData.wingMount)mount=o;});if(!mount)return null;
 feathers=feathers||createFeatheredWings(THREE);const pair=feathers.build();
 pair.forEach((p,i)=>{p.position.set((i?1:-1)*.12,0,0);mount.add(p);feathers.tint(p,'griffin');});feathers.pose(pair,.02,0,0);
 let open=0;const drop=()=>feathers.disposePair(pair);
 return {pair,dispose:drop,tick(dt,t,w,actions){const want=Math.min(1,(w.fly||0)+(w.glide||0)+(w.takeoff||0)),k=want>open?7:4;open+=(want-open)*(1-Math.exp(-dt*k));if(open<.002)open=0;
  const a=(w.glide||0)>(w.fly||0)?actions.glide:actions.fly,ph=a?a.time/Math.max(.01,a.getClip().duration):0;feathers.pose(pair,open,ph,t);}};}
