/* Short horse hair for any quadruped mesh, any breed and any dye.
 *
 * Nothing here reads the mesh's UV layout or bone names. From a rest pose
 * (+Z forward, +Y up, metres) it derives, once per topology:
 *   flow       which way the hair lies: away from the muzzle over the body and
 *              down the legs, settling downward behind the head;
 *   curvature  ridges and hollows, so muscle groups read in the light;
 *   relief     how far each vertex normal departs from the smoothed body,
 *              which the vertex stage exaggerates before skinning.
 * Two small tiling pictures made here (combed strands; dapples, soft tone and
 * veins) are laid along that flow in rest space. They move with the skin, stay
 * sharp at any distance from the camera and filter away far off. */
import {SHINE_PARS,SHINE_VERTEX_PARS,shineUniforms,shineVertex} from './coat-shine.mjs?v=1';
export const HORSE_COAT_SURFACE_VERSION='coat-surface-1';
const prepared=new WeakMap(),topologies=new Map(),pictures=new WeakMap();
/** 0 plain (phones on Low), 1 one hair scale, 2 everything. */
export const horseCoatDetail={value:2};
export function setHorseCoatDetail(tier){horseCoatDetail.value=tier==='low'?0:tier==='medium'?1:2;}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function stream(seed){return()=>{seed=(seed+0x6D2B79F5)>>>0;let x=seed;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}

/* ---- pictures ---- */
// R across-slope, G along-slope, B strand tone, A strand height.
function strandPixels(size){
 const n=size*size,z=new Float32Array(n).fill(-1),out=new Uint8Array(n*4),rnd=stream(0x51f0a7),wrap=size-1;
 for(let i=0;i<n;i++){out[i*4]=out[i*4+1]=128;out[i*4+2]=40;out[i*4+3]=0;}
 const strands=Math.round(size*size/62),two=Math.PI*2;
 for(let s=0;s<strands;s++){
  let x=rnd()*size,y=rnd()*size;const len=size*(.16+.20*rnd()),w=.85+1.05*rnd()*rnd()+.25,base=rnd(),tone=rnd()+rnd()-1,tilt=rnd()*2-1;
  // Neighbours share a lean, so hair falls into soft locks and not a comb.
  const lean=.10*Math.sin(x/size*two*3+Math.sin(y/size*two*2)*1.7)+.05*(rnd()+rnd()-1),bend=(rnd()-.5)*.0011;
  for(let k=0;k<len;k++){
   const t=k/len,thin=w*(1-.75*t*t),cx=x+lean*k+bend*k*k,row=((y+k)|0)&wrap,lo=Math.ceil(cx-thin),hi=Math.floor(cx+thin);
   for(let q=lo;q<=hi;q++){
    const d=(q-cx)/thin,round=1-d*d,h=base*.62+round*.30+.10*(1-t),i=row*size+(q&wrap);if(h<=z[i])continue;z[i]=h;
    const j=i*4;out[j]=clamp(128+d*112,0,255);out[j+1]=clamp(128+tilt*46+(t-.5)*40,0,255);
    out[j+2]=clamp(255*(.47+.21*tone+.15*round-.05+.10*(t-.4)+.16*(base-.5)),0,255);out[j+3]=clamp(h*255,0,255);
   }
  }
 }
 return out;
}
function periodic(seed,cells){const r=stream(seed),g=Float32Array.from({length:cells*cells},r);return(u,v)=>{u*=cells;v*=cells;const x=Math.floor(u),y=Math.floor(v);let a=u-x,b=v-y;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);const m=(i,j)=>g[((j%cells+cells)%cells)*cells+(i%cells+cells)%cells];return (m(x,y)*(1-a)+m(x+1,y)*a)*(1-b)+(m(x,y+1)*(1-a)+m(x+1,y+1)*a)*b;};}
// R dapple (light island, dark net), G soft tone, BA vein slope.
function patternPixels(size){
 const out=new Uint8Array(size*size*4),tones=[[4,.42],[9,.30],[19,.18],[41,.10]].map(([c,w],i)=>[periodic(77+i*13,c),w]),warpA=periodic(5,5),warpB=periodic(6,5),cells=17,rnd=stream(41),pts=Array.from({length:cells*cells},()=>[rnd(),rnd(),rnd()]),vein=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=y*size+x;let tone=0;for(const [f,w]of tones)tone+=f(u,v)*w;
  const uu=(u+(warpA(u,v)-.5)*.035)*cells,vv=(v+(warpB(u,v)-.5)*.035)*cells,cx=Math.floor(uu),cy=Math.floor(vv);let a=9,b=9,keep=0;
  for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){const c=pts[((cy+q+cells)%cells)*cells+(cx+p+cells)%cells],d=Math.hypot(cx+p+.15+c[0]*.7-uu,cy+q+.15+c[1]*.7-vv);if(d<a){b=a;a=d;keep=c[2];}else if(d<b)b=d;}
  const net=smooth(.02,.42,b-a)*(1-smooth(.38,.78,a)*.55)*(.62+.38*keep);
  out[i*4]=clamp(net*255,0,255);out[i*4+1]=clamp((.5+(tone-.5)*1.7)*255,0,255);
 }
 // Veins wander, fork and thin out like the real ones over a belly or shoulder.
 const limbs=[];const walk=(x,y,way,wide,left,depth)=>{let turn=0;for(let k=0;k<left;k++){
  turn=turn*.90+(rnd()-.5)*.10;way+=turn;x+=Math.cos(way);y+=Math.sin(way);const w=wide*(1-.72*k/left),fade=smooth(0,14,k)*smooth(0,left*.45,left-k);
  for(let q=-5;q<=5;q++)for(let p=-5;p<=5;p++){const X=Math.round(x)+p,Y=Math.round(y)+q,d=((X-x)**2+(Y-y)**2)/(w*w),i=((Y%size+size)%size)*size+(X%size+size)%size;vein[i]=Math.max(vein[i],Math.exp(-d)*fade*(.45+.55*w/2.3));}
  if(depth<2&&k>12&&k<left*.8&&rnd()<.026)limbs.push([x,y,way+(rnd()<.5?-1:1)*(.45+.4*rnd()),w*.78,(left-k)*(.5+.4*rnd()),depth+1]);}};
 for(let k=0;k<7;k++)limbs.push([rnd()*size,rnd()*size,rnd()*Math.PI*2,1.7+.6*rnd(),70+70*rnd(),0]);while(limbs.length)walk(...limbs.shift());
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x,at=(p,q)=>vein[((q+size)%size)*size+(p+size)%size];out[i*4+2]=clamp(128+(at(x+1,y)-at(x-1,y))*150,0,255);out[i*4+3]=clamp(128+(at(x,y+1)-at(x,y-1))*150,0,255);}
 return out;
}
export function horseCoatPictures(THREE){
 if(pictures.has(THREE))return pictures.get(THREE);
 const make=(data,size,name)=>{const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.name=name;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 const set={strands:make(strandPixels(512),512,'Combed coat strands'),pattern:make(patternPixels(256),256,'Coat dapples, tone and veins')};pictures.set(THREE,set);return set;
}

/* ---- anatomy from the rest pose ---- */
function analyse(rest,raw,index,count,eyes=[]){
 // Weld UV seams by rest position, so nothing below can see the UV layout.
 const ids=new Int32Array(count),lookup=new Map();let m=0;
 for(let i=0;i<count;i++){const k=Math.round(rest[i*3]*4e3)+','+Math.round(rest[i*3+1]*4e3)+','+Math.round(rest[i*3+2]*4e3);let j=lookup.get(k);if(j===undefined){j=m++;lookup.set(k,j);}ids[i]=j;}
 const P=new Float32Array(m*3),R=new Float32Array(m*3),N=new Float32Array(m*3);
 for(let i=0;i<count;i++){const j=ids[i]*3;for(let c=0;c<3;c++){P[j+c]=rest[i*3+c];R[j+c]+=raw[i*3+c];}}
 const unit=A=>{for(let i=0;i<A.length;i+=3){const l=Math.hypot(A[i],A[i+1],A[i+2])||1;A[i]/=l;A[i+1]/=l;A[i+2]/=l;}return A;};unit(R);
 const tris=[],degree=new Uint32Array(m+1),pairs=[];
 for(let i=0;i<index.length;i+=3){const a=ids[index[i]],b=ids[index[i+1]],c=ids[index[i+2]];if(a===b||b===c||a===c)continue;tris.push(a,b,c);pairs.push(a,b,b,a,b,c,c,b,c,a,a,c);
  const x=P[b*3]-P[a*3],y=P[b*3+1]-P[a*3+1],z=P[b*3+2]-P[a*3+2],p=P[c*3]-P[a*3],q=P[c*3+1]-P[a*3+1],r=P[c*3+2]-P[a*3+2],nx=y*r-z*q,ny=z*p-x*r,nz=x*q-y*p;for(const v of[a,b,c]){N[v*3]+=nx;N[v*3+1]+=ny;N[v*3+2]+=nz;}}
 unit(N);
 for(let i=0;i<pairs.length;i+=2)degree[pairs[i]+1]++;for(let i=0;i<m;i++)degree[i+1]+=degree[i];
 const near=new Uint32Array(pairs.length/2),fill=degree.slice();for(let i=0;i<pairs.length;i+=2)near[fill[pairs[i]]++]=pairs[i+1];
 // Muzzle: the foremost point in the upper half. Distances over the skin from
 // there give a combing direction that wraps every limb without landmarks.
 let top=-1e9,low=1e9,muzzle=0,front=-1e9;for(let i=0;i<m;i++){top=Math.max(top,P[i*3+1]);low=Math.min(low,P[i*3+1]);}
 for(let i=0;i<m;i++)if(P[i*3+1]>low+(top-low)*.45&&P[i*3+2]>front){front=P[i*3+2];muzzle=i;}
 const D=new Float32Array(m).fill(1e9),heap=[muzzle],size=top-low;D[muzzle]=0;
 const up=i=>{const v=heap[i];while(i){const p=i-1>>1;if(D[heap[p]]<=D[v])break;heap[i]=heap[p];i=p;}heap[i]=v;};
 const pop=()=>{const r=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&D[heap[c+1]]<D[heap[c]])c++;if(D[heap[c]]>=D[v])break;heap[i]=heap[c];i=c;}heap[i]=v;}return r;};
 const done=new Uint8Array(m);while(heap.length){const i=pop();if(done[i])continue;done[i]=1;for(let e=degree[i];e<degree[i+1];e++){const j=near[e],d=D[i]+Math.hypot(P[i*3]-P[j*3],P[i*3+1]-P[j*3+1],P[i*3+2]-P[j*3+2]);if(d<D[j]){D[j]=d;heap.push(j);up(heap.length-1);}}}
 const relax=(A,width,times)=>{const B=new Float32Array(A.length);for(let k=0;k<times;k++){for(let i=0;i<m;i++){const s=degree[i],e=degree[i+1],w=1/(e-s+1);for(let c=0;c<width;c++){let v=A[i*width+c];for(let q=s;q<e;q++)v+=A[near[q]*width+c];B[i*width+c]=v*w;}}A.set(B);}return A;};
 const F=new Float32Array(m*3);
 for(let t=0;t<tris.length;t+=3){
  const a=tris[t],b=tris[t+1],c=tris[t+2];if(D[a]>1e8||D[b]>1e8||D[c]>1e8)continue;
  const e1=[0,1,2].map(k=>P[b*3+k]-P[a*3+k]),e2=[0,1,2].map(k=>P[c*3+k]-P[a*3+k]),p=e1[0]*e1[0]+e1[1]*e1[1]+e1[2]*e1[2],q=e1[0]*e2[0]+e1[1]*e2[1]+e1[2]*e2[2],r=e2[0]*e2[0]+e2[1]*e2[1]+e2[2]*e2[2],det=p*r-q*q;if(det<1e-14)continue;
  const u=D[b]-D[a],v=D[c]-D[a],s=(r*u-q*v)/det,w=(p*v-q*u)/det,g=[0,1,2].map(k=>e1[k]*s+e2[k]*w),l=Math.hypot(...g)||1,area=Math.sqrt(det)/l;for(const i of[a,b,c])for(let k=0;k<3;k++)F[i*3+k]+=g[k]*area;
 }
 unit(relax(unit(F),3,10));
 const headLength=size*.36;
 for(let i=0;i<m;i++){const j=i*3,settle=.55*smooth(headLength,headLength*1.9,D[i]>1e8?1e3:D[i]);F[j+1]-=settle;const d=F[j]*N[j]+F[j+1]*N[j+1]+F[j+2]*N[j+2];for(let k=0;k<3;k++)F[j+k]-=N[j+k]*d;}
 relax(unit(F),3,3);unit(F);
 const H=new Float32Array(m);for(let i=0;i<m;i++){let h=0,w=0;for(let e=degree[i];e<degree[i+1];e++){const j=near[e];let d=0,l=0;for(let k=0;k<3;k++){const p=P[j*3+k]-P[i*3+k];d+=(N[j*3+k]-N[i*3+k])*p;l+=p*p;}if(l>1e-10){h+=d/Math.max(l,1e-5);w++;}}H[i]=w?h/w:0;}
 relax(H,1,3);
 const S=unit(relax(R.slice(),3,16));
 const flow=new Int8Array(count*4),form=new Int8Array(count*4),relief=new Int8Array(count*4),b=x=>Math.round(clamp(x,-1,1)*127);
 for(let i=0;i<count;i++){const j=ids[i],o=i*4;for(let k=0;k<3;k++){flow[o+k]=b(F[j*3+k]);form[o+k]=b(N[j*3+k]);relief[o+k]=b(R[j*3+k]-S[j*3+k]);}
  flow[o+3]=b(H[j]*size/2.08/26);let bare=D[j]>1e8?1:Math.exp(-Math.pow(D[j]/(size*.062),2));for(const e of eyes)bare=Math.max(bare,.85*Math.exp(-Math.pow(Math.hypot(P[j*3]-e[0],P[j*3+1]-e[1],P[j*3+2]-e[2])/(size*.0205),6)));form[o+3]=b(bare);relief[o+3]=b(D[j]>1e8?1:0);}
 return {flow,form,relief,height:size,welded:m};
}
/** Adds three small shared attributes. `rest` is an actor-space rest attribute. */
export function prepareHorseCoatSurface({THREE,geometry,rest,eyes}={}){
 if(!THREE||!geometry?.index||!rest||rest.count!==geometry.attributes.position?.count||!geometry.attributes.normal)return null;
 if(prepared.has(geometry))return prepared.get(geometry);
 const key=rest.count+':'+geometry.index.count;let shared=topologies.get(key);
 if(!shared){const a=analyse(rest.array,geometry.attributes.normal.array,geometry.index.array,rest.count,eyes);shared={report:{vertices:rest.count,welded:a.welded,heightM:a.height},flow:new THREE.BufferAttribute(a.flow,4,true),form:new THREE.BufferAttribute(a.form,4,true),relief:new THREE.BufferAttribute(a.relief,4,true)};topologies.set(key,shared);}
 geometry.setAttribute('coatFlow',shared.flow);geometry.setAttribute('coatForm',shared.form);geometry.setAttribute('coatRelief',shared.relief);prepared.set(geometry,shared.report);return shared.report;
}

const VERTEX_PARS=`attribute vec3 HC_REST;attribute vec4 coatFlow,coatForm,coatRelief;
uniform float hcMuscle;varying vec3 hcRest;varying vec4 hcFlow,hcForm;varying float hcInner;
${SHINE_VERTEX_PARS}`;
const FRAGMENT_PARS=`${SHINE_PARS}uniform vec4 hcWater;uniform float hcClock;uniform sampler2D hcStrands,hcPattern;uniform float hcDetail,hcHeight,hcDapple,hcDust,hcFiber;uniform vec3 hcDustColor,hcPointColor;uniform float hcPoints,hcSoft;
varying vec3 hcRest;varying vec4 hcFlow,hcForm;varying float hcInner;
vec3 hcDx,hcDy;
// Water on him (hcWater: how wet, how much lather, up to which part of his height, how hard it is running).
float hcHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float hcNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hcHash(i),hcHash(i+vec3(1,0,0)),f.x),mix(hcHash(i+vec3(0,1,0)),hcHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hcHash(i+vec3(0,0,1)),hcHash(i+vec3(1,0,1)),f.x),mix(hcHash(i+vec3(0,1,1)),hcHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float hcLather(vec3 p){return hcNoise(p*6.0)*.36+hcNoise(p*17.0)*.30+hcNoise(p*46.0)*.20+hcNoise(p*118.0)*.14;}
// One plane, one hair scale: strands turn in eight fixed steps with a short
// cross-fade, so they follow the body without stretching.
void hcComb(vec3 u,vec3 v,vec3 flow,float metres,float weight,inout vec3 slope,inout vec2 tone){
 vec2 dir=vec2(dot(flow,u),dot(flow,v));if(dot(dir,dir)<1.0e-4)dir=vec2(1.0,0.0);
 float a=mod(atan(dir.y,dir.x)/3.14159265*8.0+8.0,8.0),lo=floor(a),f=smoothstep(.28,.72,a-lo);
 for(int i=0;i<2;i++){
  float w=(i==0?1.0-f:f)*weight;if(w<.02)continue;
  float t=mod(lo+float(i),8.0)*.39269908,c=cos(t),s=sin(t);
  vec3 along=u*c+v*s,across=v*c-u*s;vec2 k=vec2(dot(hcRest,across),dot(hcRest,along))/metres+vec2(t*.37,t*.73);
  vec4 h=textureGrad(hcStrands,k,vec2(dot(hcDx,across),dot(hcDx,along))/metres,vec2(dot(hcDy,across),dot(hcDy,along))/metres);
  slope+=(across*(h.x-.502)+along*(h.y-.502))*2.0*w;tone+=vec2(h.z-.47,h.w-.5)*w;
 }
}
void hcMarks(vec3 u,vec3 v,float weight,inout vec4 marks,inout vec3 vein){
 vec2 k=vec2(dot(hcRest,u),dot(hcRest,v)),x=vec2(dot(hcDx,u),dot(hcDx,v)),y=vec2(dot(hcDy,u),dot(hcDy,v));
 vec4 a=textureGrad(hcPattern,k*1.18,x*1.18,y*1.18),b=textureGrad(hcPattern,k.yx*.37+.31,x.yx*.37,y.yx*.37);
 marks+=vec4(a.x,a.y,b.y,1.0)*weight;vein+=(u*(a.z-.502)+v*(a.w-.502))*2.0*weight;
}
`;
const SURFACE=`
 // Horse coat: everything is measured on the resting horse, in metres.
 hcDx=dFdx(hcRest);hcDy=dFdy(hcRest);
 float hcPx=max(length(hcDx),length(hcDy)),hcY=hcRest.y/hcHeight,hcHoof=1.0-smoothstep(.034,.046,hcY),hcSkin=hcForm.w*(1.0-hcInner);
 float hcHair=(1.0-hcHoof)*(1.0-hcInner)*(1.0-.62*hcSkin);
 vec3 hcSlope=vec3(0.0),hcVein=vec3(0.0);vec2 hcTone=vec2(0.0);vec4 hcMark=vec4(.5,.5,.5,0.0);
 float hcFineK=(1.0-smoothstep(.0014,.0052,hcPx))*hcFiber,hcLockK=(1.0-smoothstep(.007,.026,hcPx))*hcFiber,hcMarkK=(1.0-smoothstep(.03,.08,hcPx));
 if(hcDetail>.5&&hcMarkK>.01&&hcInner<.5){
  vec3 q=abs(normalize(hcForm.xyz));q*=q;q*=q;q/=q.x+q.y+q.z;vec3 way=normalize(hcFlow.xyz+vec3(1.0e-4,0.0,0.0));hcMark=vec4(0.0);
  for(int i=0;i<3;i++){
   float w=i==0?q.x:i==1?q.y:q.z;w=smoothstep(.06,.60,w);if(w<=0.0)continue;
   vec3 u=i==0?vec3(0.,0.,1.):vec3(1.,0.,0.),v=i==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
   #ifdef HC_PAINTED
   hcMark+=vec4(.5,.5,.5,1.0)*w;
   #else
   hcMarks(u,v,w,hcMark,hcVein);
   #endif
   if(hcDetail>1.5&&hcFineK>.01&&hcHair>.01){vec3 s=vec3(0.0);vec2 t=vec2(0.0);hcComb(u,v,way,.17,w,s,t);hcSlope+=s*hcFineK*.62;hcTone+=t*hcFineK*vec2(.46,1.0);}
   if(hcLockK>.01&&hcHair>.01){vec3 s=vec3(0.0);vec2 t=vec2(0.0);hcComb(u,v,way,.92,w,s,t);hcSlope+=s*hcLockK*.26;hcTone+=t*hcLockK*vec2(.26,.5);}
  }
  float n=1.0/max(hcMark.w,.001);hcMark*=n;hcVein*=n;hcSlope*=n;hcTone*=n;
 }
 hcMark.xyz=mix(vec3(.5),hcMark.xyz,hcMarkK);
 float hcLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
 // Barrel and quarters dapple; the legs, face and chest hardly do.
 float hcTrunk=smoothstep(.40,.56,hcY)*(1.0-smoothstep(.70,.80,hcY))*(1.0-smoothstep(.10,.30,hcRest.z/hcHeight));
 float hcLeg=1.0-smoothstep(.10,.34,hcY);
 // Veins stand up where the skin is thin: belly line, shoulder, cheek, legs.
 float hcVeined=mix(.18,1.0,max(max(hcLeg*.8,hcTrunk*(1.0-smoothstep(.46,.60,hcY))),smoothstep(.12,.30,hcRest.z/hcHeight)*.8));
 #ifdef HC_PAINTED
 // Colour, depth, dapples and bare skin are already in the breed's own picture.
 float hcShade=0.0;
 #else
 float hcShade=(hcMark.y-.5)*.20+(hcMark.z-.5)*.26+(hcMark.x-.42)*hcDapple*hcTrunk+clamp(hcFlow.w,-1.0,1.0)*(hcFlow.w<0.0?.30:.13);
 #endif
 hcShade+=hcTone.x*1.35*hcHair;
 // Sun-tipped hair pales and warms; hair in shadow keeps deeper pigment.
 vec3 hcTint=exp2(hcShade*vec3(1.05,1.22,1.42));
 diffuseColor.rgb*=mix(vec3(1.0),hcTint,1.0-hcInner);
 // Every hair also throws back a little plain light, so no coat is neon.
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),hcSoft*(1.0-hcInner));
 // Black hair swallows light: keep the darkest coats truly dark.
 float hcBlack=1.0-smoothstep(.008,.05,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
 #ifndef HC_PAINTED
 diffuseColor.rgb*=1.0-.42*hcBlack*(1.0-hcInner);
 #endif
 // Pigmented hair drinks light between the strands; white hair does not.
 float hcTop=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
 diffuseColor.rgb*=1.0-.20*clamp((hcTop-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))/max(hcTop,.001)*1.5,0.0,1.0);
 // Lower legs run darker; black-maned natural coats get true black points.
 // White socks and pinto legs stay white.
 float hcLower=(1.0-smoothstep(.13,.31,hcY+(hcMark.y-.5)*.07+(hcMark.z-.5)*.05))*(1.0-hcInner)*(1.0-smoothstep(.62,.80,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.001))*smoothstep(.20,.40,hcLuma));
 #ifndef HC_PAINTED
 diffuseColor.rgb*=1.0-.20*hcLower;
 #endif
 diffuseColor.rgb=mix(diffuseColor.rgb,hcPointColor*(.75+.9*hcMark.y)*exp2(hcTone.x*1.5),hcLower*hcPoints);
 // Dry paddock dust clings to the lower legs and hoof, never evenly.
 float hcDirt=((1.0-smoothstep(.03,.17,hcY))*(.10+.90*smoothstep(.40,.72,hcMark.y+(hcMark.z-.5)*.4))+hcHoof*.35*hcMark.z)*hcDust*(1.0-hcInner);
 diffuseColor.rgb=mix(diffuseColor.rgb,hcDustColor*(.75+.5*hcMark.z)*(1.0+hcTone.x),hcDirt);
 // Fine-haired muzzle: soft grey-dark skin showing through.
 #ifndef HC_PAINTED
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.031,.028)+diffuseColor.rgb*.34,hcSkin*.62);
 #endif
 // Hoof horn grows in faint rings.
 float hcRing=sin(hcRest.y*690.0+hcMark.y*9.0+hcMark.z*7.0)*(1.0-smoothstep(.0008,.003,hcPx));
 diffuseColor.rgb*=1.0+hcHoof*(.028*hcRing+(hcMark.z-.5)*.45);
 // The brush raises the dust that lies in the hair, and where it has been the coat is flat, deep and bright.
 float hcFilm=0.0,hcSleek=0.0;
 if(csLook.x+csLook.y>.001){
  float on=(1.0-hcInner)*(1.0-hcSkin)*(1.0-hcHoof)*(1.0-smoothstep(.44,.52,hcRest.z/hcHeight));
  hcFilm=csLook.x*(1.0-csShine)*(.45+.75*hcMark.y+.35*(hcMark.z-.5))*on;hcSleek=csLook.y*csShine*on;
  diffuseColor.rgb=mix(diffuseColor.rgb,hcDustColor*(.95+.35*hcMark.z)+diffuseColor.rgb*.25,clamp(hcFilm*(.20+.30*smoothstep(0.0,.055,dot(diffuseColor.rgb,vec3(.3,.6,.1)))),0.0,.66));diffuseColor.rgb*=1.0-.06*hcSleek;hcSlope*=1.0-.34*hcSleek;hcTone*=1.0-.20*hcSleek;
 }
 float hcWet=0.0,hcFoam=0.0;
 if(hcWater.x+hcWater.y>.002){
  // Wet hair lies in darker, shining locks. It dries in patches, from the thin places first.
  float to=1.0-smoothstep(hcWater.z-.035,hcWater.z+.035,hcY+(hcMark.y-.5)*.10);
  hcWet=smoothstep(0.0,.55,hcWater.x*1.45-(1.0-hcWater.x)*(hcMark.y*.8+hcMark.z*.5)-.02)*to*(1.0-hcInner);
  vec3 dark=diffuseColor.rgb;dark*=mix(vec3(.62,.56,.52),vec3(.80,.79,.78),smoothstep(.25,.7,hcLuma));dark*=1.0+hcTone.x*1.4;
  diffuseColor.rgb=mix(diffuseColor.rgb,dark,hcWet);hcDirt*=1.0-hcWet;hcSlope*=1.0+hcWet*1.5;
  if(hcWater.w>.01){ // runnels over the skin while the water is on
   vec3 up=cross(hcDx,hcDy);float steep=1.0-smoothstep(.20,.80,abs(up.y)/max(length(up),1.0e-12));   // it streams down his sides; on his back it is only a wet film
   vec3 q=hcRest*vec3(52.0,5.0,52.0)+vec3(0.0,hcClock*7.0,0.0);float a=hcNoise(q),b=hcNoise(q+vec3(.35,0.0,0.0)),c=hcNoise(q+vec3(0.0,0.0,.35));hcSlope+=vec3(a-b,0.0,a-c)*1.5*steep*hcWater.w*hcWet;}
  if(hcWater.y>.002){
   float h=hcLather(hcRest),e=.004,cover=hcWater.y*(1.0-smoothstep(.40,.50,hcRest.z/hcHeight))*smoothstep(.16,.46,hcY);   // never in his face, little on his legs
   float low=.98-cover*.64,fizz=hcNoise(hcRest*vec3(150.0,90.0,150.0));hcFoam=smoothstep(low,low+.34,h+(fizz-.5)*.16)*(1.0-hcInner)*(1.0-hcSkin);   // thin and streaky at its edges, thick in the middle
   if(hcFoam>.01){vec3 g=vec3(hcLather(hcRest+vec3(e,0.0,0.0)),hcLather(hcRest+vec3(0.0,e,0.0)),hcLather(hcRest+vec3(0.0,0.0,e)))-h;hcSlope=mix(hcSlope,-g*5.5,hcFoam);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.455,.475)*(.45+1.10*h),hcFoam*.92);}
  }
 }
`;
const ROUGHNESS=`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor-hcTone.y*.16*hcHair+(hcMark.y-.5)*.10+hcDirt*.30-hcSkin*.06-hcHoof*.16+hcFilm*.26-hcSleek*.16,.28,.95);
 roughnessFactor=mix(mix(roughnessFactor,.25,hcWet*.86),.62,hcFoam);`;
const NORMALS=`#include <normal_fragment_maps>
 // Carry rest-space directions into view space through the pixel's own frame.
 {
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float a=dot(hcDx,hcDx),b=dot(hcDx,hcDy),c=dot(hcDy,hcDy),det=max(a*c-b*b,1.0e-22);
  #define hcToView(d) ((px*((c*dot(d,hcDx)-b*dot(d,hcDy))/det)+py*((a*dot(d,hcDy)-b*dot(d,hcDx))/det)))
  vec3 lay=hcToView(hcFlow.xyz);float l=dot(lay,lay);
  vec3 slope=hcSlope*hcHair*.95+hcVein*hcMarkK*.30*(1.0-hcHoof)*(1.0-hcInner)*(1.0-hcSkin)*hcVeined;
  slope+=vec3(0.0,1.0,0.0)*hcHoof*.045*cos(hcRest.y*690.0+hcMark.y*9.0+hcMark.z*7.0)*(1.0-smoothstep(.0008,.003,hcPx));
  vec3 bump=hcToView(slope);if(dot(bump,bump)<4.0)normal=normalize(normal-bump+normal*dot(normal,bump)*0.0);
  lay=l>1.0e-8?lay-normal*dot(lay,normal):cross(normal,vec3(0.0,0.0,1.0));lay=normalize(lay+vec3(1.0e-6));
  #ifdef USE_ANISOTROPY
   // Highlights spread across the lie of the hair, as they do on silk.
   tbn=mat3(normalize(cross(lay,normal)),lay,normal);
  #endif
 }`;
export const HORSE_COAT_LOOK=Object.freeze({muscle:.85,soft:.06,dapple:.055,dust:.30,fiber:1,dustColor:'#8d7455'});
/** Lay the coat over any lit material, keeping hooks that are already there. */
export function applyHorseCoatSurface({THREE,material,geometry,rest,restName='nativeCoatRest',look={},eyes}={}){
 // The key survives chaining but not a plain clone, exactly like the hook.
 if(!THREE||!material||material.customProgramCacheKey().includes(HORSE_COAT_SURFACE_VERSION))return false;
 const report=prepareHorseCoatSurface({THREE,geometry,rest,eyes});if(!report)return false;
 const set=horseCoatPictures(THREE),chosen={...HORSE_COAT_LOOK,...look},uniforms={hcStrands:{value:set.strands},hcPattern:{value:set.pattern},hcDetail:horseCoatDetail,hcHeight:{value:report.heightM},hcMuscle:{value:chosen.muscle},hcDapple:{value:chosen.dapple},hcDust:{value:chosen.dust},hcFiber:{value:chosen.fiber},hcDustColor:{value:new THREE.Color(chosen.dustColor)},hcPoints:{value:0},hcSoft:{value:chosen.soft},hcWater:{value:new THREE.Vector4(0,0,2,0)},hcClock:{value:0},...shineUniforms(THREE),hcPointColor:{value:new THREE.Color('#1b1410')},...(chosen.bounce?{hcBounce:{value:new THREE.Vector3().fromArray(chosen.bounce)}}:{})};
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
 const hook=function(shader,...rest){
  previous?.call(this,shader,...rest);Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=VERTEX_PARS.replaceAll('HC_REST',restName)+shader.vertexShader
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+coatRelief.xyz*hcMuscle*(1.0-coatRelief.w));')
   .replace('#include <begin_vertex>',`#include <begin_vertex>\nhcRest=${restName};hcFlow=coatFlow;hcForm=coatForm;hcInner=coatRelief.w;${shineVertex(restName)}`);
  shader.fragmentShader=(chosen.painted?'#define HC_PAINTED\n':'')+(chosen.bounce?'#define HC_BOUNCE\nuniform vec3 hcBounce;\n':'')+FRAGMENT_PARS+shader.fragmentShader.replace('#include <roughnessmap_fragment>',SURFACE+ROUGHNESS).replace('#include <normal_fragment_maps>',NORMALS)
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=1.0-max(hcFoam,hcWet*.7);')
   .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
#ifdef USE_SHEEN
 material.sheenColor*=1.0-.75*hcBlack;
#endif`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#ifdef HC_PAINTED
 // Hair lying on a body is no mirror: skin that turns away or hangs down does not show the sky,
 // and light that has been through a coloured coat comes back in that colour.
 reflectedLight.indirectSpecular*=mix(vec3(1.0),diffuseColor.rgb/max(hcTop,.004),.45)*mix(.16,1.0,smoothstep(-.5,.45,dot(normal,viewMatrix[1].xyz)))*mix(.28,1.0,smoothstep(.04,.60,dot(normal,normalize(vViewPosition))))*(1.0+hcWet*1.6);
#endif
#ifdef HC_BOUNCE
 // A white coat hands light on from hair to hair: its shade is soft and warm, not the plain blue of the sky.
 reflectedLight.indirectDiffuse*=hcBounce;
 {vec3 hcSky=reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(.001));reflectedLight.indirectDiffuse=mix(hcSky,vec3(dot(hcSky,vec3(.2126,.7152,.0722))),.62)*material.diffuseColor;}
 #if NUM_DIR_LIGHTS>0
 // Its own white mane and tail let part of the sun through, so their shadow on it is soft, never a dark hole.
 {vec3 hcSun=max(dot(normal,directionalLights[0].direction),0.0)*directionalLights[0].color*material.diffuseColor*RECIPROCAL_PI;reflectedLight.directDiffuse+=max(hcSun-reflectedLight.directDiffuse,vec3(0.0))*.26;}
 #endif
#endif`);
 };
 material.onBeforeCompile=hook;material.customProgramCacheKey=()=>previousKey+'|'+HORSE_COAT_SURFACE_VERSION+(chosen.painted?'|painted':'')+(chosen.bounce?'|bounce':'');material.userData.horseCoatSurface=HORSE_COAT_SURFACE_VERSION;material.needsUpdate=true;
 return {uniforms,report};
}
/** Bay, buckskin and dun horses have black legs below the knee. True only for
 * a natural body colour under a much darker mane; dyes in other hues opt out. */
export function naturalPointStrength(THREE,body,mane){
 const c=new THREE.Color(body),m=new THREE.Color(mane),h={};c.getHSL(h,THREE.SRGBColorSpace);const luma=x=>x.r*.2126+x.g*.7152+x.b*.0722,hue=h.h*360;
 return hue>10&&hue<48&&h.s>.16&&h.l>.18&&h.l<.78?smooth(2.2,5,luma(c)/Math.max(luma(m),.004))*(1-smooth(.02,.05,luma(m))):0;
}
