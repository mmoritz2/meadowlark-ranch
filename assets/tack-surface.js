/* Worn leather, woven cloth and cast hardware for fitted tack.
 * Pieces carry two small attributes made with their geometry: `tackRest`, where
 * a vertex sits on the resting horse (metres), and `tackCut`, its distance in
 * from each cut edge and the piece's size. Grain is laid in rest space, so no
 * piece shows a stretched picture; stitching runs a set distance inside every
 * edge whatever the piece's shape. Collection colours, patterns and maps stay. */
export const TACK_SURFACE_VERSION='tack-surface-1';
const pictures=new WeakMap();
function stream(seed){return()=>{seed=(seed+0x6D2B79F5)>>>0;let x=seed;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
function noiseTile(rnd,cells){const g=Float32Array.from({length:cells*cells},rnd);return(u,v)=>{u*=cells;v*=cells;const x=Math.floor(u),y=Math.floor(v);let a=u-x,b=v-y;a=a*a*(3-2*a);b=b*b*(3-2*b);const m=(i,j)=>g[((j%cells+cells)%cells)*cells+(i%cells+cells)%cells];return(m(x,y)*(1-a)+m(x+1,y)*a)*(1-b)+(m(x,y+1)*(1-a)+m(x+1,y+1)*a)*b;};}
// RG slope, B height, A slow wear.
function pack(size,height,wear){const h=new Float32Array(size*size),out=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++)h[y*size+x]=height(x/size,y/size,x,y);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const at=(p,q)=>h[((q+size)%size)*size+(p+size)%size],o=(y*size+x)*4,c=v=>Math.max(0,Math.min(255,Math.round(v)));out[o]=c(128+(at(x-1,y)-at(x+1,y))*150);out[o+1]=c(128+(at(x,y-1)-at(x,y+1))*150);out[o+2]=c(h[y*size+x]*255);out[o+3]=c(wear(x/size,y/size)*255);}return out;}
function grainPixels(size){
 const rnd=stream(0x1ea7),cells=30,pts=Array.from({length:cells*cells},()=>[rnd(),rnd(),rnd()]),a=noiseTile(rnd,5),b=noiseTile(rnd,13),c=noiseTile(rnd,3);
 return pack(size,(u,v)=>{const uu=(u+(a(u,v)-.5)*.05)*cells,vv=(v+(a(v,u)-.5)*.05)*cells,cx=Math.floor(uu),cy=Math.floor(vv);let p=9,q=9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=pts[((cy+j+cells)%cells)*cells+(cx+i+cells)%cells],d=Math.hypot(cx+i+k[0]-uu,cy+j+k[1]-vv);if(d<p){q=p;p=d;}else if(d<q)q=d;}const edge=Math.min(1,(q-p)*2.6);return .30+.52*Math.pow(edge,.55)+.18*b(u,v);},(u,v)=>.55*c(u,v)+.3*a(u,v)+.15*b(u,v));
}
function weavePixels(size){const rnd=stream(0xc107),fuzz=noiseTile(rnd,64),slow=noiseTile(rnd,4),n=32;return pack(size,(u,v)=>{const x=u*n,y=v*n,over=(Math.floor(x)+Math.floor(y))%2,fx=x%1-.5,fy=y%1-.5,yarn=over?Math.sqrt(Math.max(0,1-4*fx*fx))*(.72+.28*Math.cos(fy*Math.PI)):Math.sqrt(Math.max(0,1-4*fy*fy))*(.72+.28*Math.cos(fx*Math.PI));return .12+.66*yarn+.22*fuzz(u,v);},(u,v)=>slow(u,v));}
function tiles(THREE){
 if(pictures.has(THREE))return pictures.get(THREE);const make=(data,size,name)=>{const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.name=name;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 const set={leather:make(grainPixels(256),256,'Leather grain'),cloth:make(weavePixels(256),256,'Plain woven yarn')};pictures.set(THREE,set);return set;
}
const VERTEX=`attribute vec3 tackRest;attribute vec4 tackCut;varying vec3 tkRest;varying vec4 tkCut;
`;
const PARS=`uniform sampler2D tkGrain;uniform float tkCloth,tkTile;uniform vec3 tkThread;varying vec3 tkRest;varying vec4 tkCut;
`;
const SURFACE=`
 vec3 tkDx=dFdx(tkRest),tkDy=dFdy(tkRest),tkFace=abs(normalize(cross(tkDx,tkDy)+vec3(1.0e-12))),tkSlope=vec3(0.0);float tkPx=max(length(tkDx),length(tkDy)),tkNear=1.0-smoothstep(tkTile*.012,tkTile*.045,tkPx);
 vec2 tkBody=vec2(0.0);tkFace=max(tkFace-.18,0.0);tkFace/=tkFace.x+tkFace.y+tkFace.z;
 for(int i=0;i<3;i++){
  float w=i==0?tkFace.x:i==1?tkFace.y:tkFace.z;if(w<=.01)continue;vec3 u=i==0?vec3(0.,0.,1.):vec3(1.,0.,0.),v=i==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec2 k=vec2(dot(tkRest,u),dot(tkRest,v))/tkTile,x=vec2(dot(tkDx,u),dot(tkDx,v))/tkTile,y=vec2(dot(tkDy,u),dot(tkDy,v))/tkTile;
  vec4 g=textureGrad(tkGrain,k,x,y);tkSlope+=(u*(g.x-.502)+v*(g.y-.502))*2.0*w;tkBody+=vec2(g.z-.62,textureGrad(tkGrain,k.yx*.13+.2,x.yx*.13,y.yx*.13).w-.5)*w;
 }
 // Distance in from the nearest cut edge, and how far along it.
 float tkOn=step(.0001,tkCut.z),tkA=min(tkCut.x,tkCut.z-tkCut.x),tkB=min(tkCut.y,tkCut.w-tkCut.y),tkIn=min(tkA,tkB),tkRun=tkA<tkB?tkCut.y:tkCut.x,tkSmall=min(tkCut.z,tkCut.w);
 float tkInset=min(.0085,tkSmall*.17),tkWide=max(.00085,tkPx*.6),tkSeam=(1.0-smoothstep(tkWide*.55,tkWide*1.35,abs(tkIn-tkInset)))*tkOn*step(.012,tkSmall);
 float tkPitch=tkCloth>.5?.0085:.0058,tkDash=fract(tkRun/tkPitch),tkFar=smoothstep(.0011,.0030,tkPx),tkStitch=tkSeam*mix(smoothstep(.06,.16,tkDash)*(1.0-smoothstep(.70,.82,tkDash)),.62,tkFar)*(1.0-.55*smoothstep(.003,.008,tkPx));
 float tkGroove=(1.0-smoothstep(tkWide*1.2,tkWide*3.4,abs(tkIn-tkInset)))*tkOn*step(.012,tkSmall)*(1.0-tkStitch);
 float tkBurn=(1.0-smoothstep(.0004,.0045,tkIn))*tkOn;
 if(tkCloth>.5){
  diffuseColor.rgb*=exp2(tkBody.x*.75*tkNear+tkBody.y*.32);diffuseColor.rgb*=1.0-.26*tkGroove;
 }else{
  // Oil darkens the hide unevenly; handling polishes the high grain pale.
  diffuseColor.rgb*=exp2(tkBody.x*.62*tkNear+tkBody.y*1.05)*vec3(1.0+tkBody.y*.10,1.0,1.0-tkBody.y*.12);
  diffuseColor.rgb*=(1.0-.55*tkBurn)*(1.0-.42*tkGroove);
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,tkThread*(.62+.38*sin(tkDash*3.14159)),tkStitch*.80);
#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor+(tkCloth>.5?0.0:-tkBody.y*.34-tkBody.x*.24*tkNear-.10*tkBurn)+tkStitch*.25,.26,.98);`;
const NORMAL=`#include <normal_fragment_maps>
 {
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float a=dot(tkDx,tkDx),b=dot(tkDx,tkDy),c=dot(tkDy,tkDy),det=max(a*c-b*b,1.0e-22);
  vec3 s=tkSlope*tkNear*(tkCloth>.5?.62:.34),bump=px*((c*dot(s,tkDx)-b*dot(s,tkDy))/det)+py*((a*dot(s,tkDy)-b*dot(s,tkDx))/det);if(dot(bump,bump)<4.0)normal=normalize(normal+bump);
  // Thread sits proud in its groove and the cut edge is rolled over.
  float h=tkStitch*.00055-tkGroove*.00045-tkBurn*.0010,hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(py,normal),r2=cross(normal,px);float d=dot(px,r1);
  if(abs(d)>1.0e-14&&tkPx<.0028)normal=normalize(abs(d)*normal-sign(d)*(hx*r1+hy*r2));
 }`;
/** kind: 'leather' or 'cloth'. Only geometry with both tack attributes may use it. */
export function applyTackSurface({THREE,material,kind='leather',thread='#d8c9a8'}={}){
 if(!THREE||!material||material.customProgramCacheKey().includes(TACK_SURFACE_VERSION))return false;
 const cloth=kind==='cloth',uniforms={tkGrain:{value:tiles(THREE)[cloth?'cloth':'leather']},tkCloth:{value:cloth?1:0},tkTile:{value:cloth?.062:.050},tkThread:{value:new THREE.Color(thread)}},previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,...rest){
  previous?.call(this,shader,...rest);Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=VERTEX+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntkRest=tackRest;tkCut=tackCut;');
  shader.fragmentShader=PARS+shader.fragmentShader.replace('#include <roughnessmap_fragment>',SURFACE).replace('#include <normal_fragment_maps>',NORMAL);
 };
 material.customProgramCacheKey=()=>key+'|'+TACK_SURFACE_VERSION;material.needsUpdate=true;return true;
}
