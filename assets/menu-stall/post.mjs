/* The camera of the stall menu: contact shadows, a dusty sunbeam, a soft lens, a little bloom, film colours.
 * Everything here belongs to this screen alone; the game's own composer is not touched. */
import * as THREE from 'three';
import {drawnOnce} from '../drawn-once.mjs?v=phone-memory-1';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';

const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMMON=`precision highp float;varying vec2 u;
uniform sampler2D tDepth;uniform mat4 pInv,vInv;uniform vec2 px;uniform float near,far;
float rawD(vec2 p){return texture2D(tDepth,p).r;}
float lin(float d){return near*far/(far-d*(far-near));}
vec3 vpos(vec2 p,float d){vec4 q=pInv*vec4(p*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const AO_FOG=COMMON+`uniform sampler2D tSun;uniform mat4 sunM,projM;uniform vec3 cam,sunDir;uniform float time,dust,wall;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ao(vec3 P,vec3 N,float R,float rot){float s=0.;float pr=R*projM[1][1]*.5/max(.2,-P.z);
 for(int i=0;i<11;i++){float a=(float(i)+.5)/11.;float r=pr*a;float t=a*6.2831853*3.+rot;vec2 o=vec2(cos(t)*projM[0][0]/projM[1][1],sin(t))*r;
  vec2 q=u+o;float d=rawD(q);vec3 v=vpos(q,d)-P;float vv=dot(v,v),vn=dot(v,N);float f=max(0.,R*R-vv);s+=f*f*f*max(0.,(vn-.004-.007*-P.z)/(vv+.0009));}
 return pow(clamp(1.-s*5./(pow(R,6.)*11.)*R*.62,0.,1.),1.15)*.78+.22;}
void main(){float d=rawD(u);vec3 P=vpos(u,d);float z=-P.z;
 vec3 pr=vpos(u+vec2(px.x,0.),rawD(u+vec2(px.x,0.))),pl=vpos(u-vec2(px.x,0.),rawD(u-vec2(px.x,0.))),pu=vpos(u+vec2(0.,px.y),rawD(u+vec2(0.,px.y))),pd=vpos(u-vec2(0.,px.y),rawD(u-vec2(0.,px.y)));
 vec3 dx=abs(pr.z-P.z)<abs(P.z-pl.z)?pr-P:P-pl,dy=abs(pu.z-P.z)<abs(P.z-pd.z)?pu-P:P-pd;vec3 N=normalize(cross(dx,dy));
 float j=ign(gl_FragCoord.xy);float a=1.;if(z<11.)a=ao(P,N,.42,j*6.2831)*mix(1.,ao(P,N,.09,j*6.2831+2.),.7);a=max(a,.24);
 vec3 W=(vInv*vec4(P,1.)).xyz,D=W-cam;float len=length(D);D/=len;len=min(len,12.);float st=len/26.,f=0.;
 float c=dot(D,-sunDir);float ph=.10+.90*pow(max(0.,(1.-.45)/pow(1.+.45*.45-2.*.45*c,.9)),1.4)*.55;
 for(int i=0;i<26;i++){vec3 p=cam+D*st*(float(i)+j);if(p.z<wall)continue;vec4 q=sunM*vec4(p,1.);vec3 s=q.xyz*.5+.5;float lit=s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.?step(s.z-.0022,texture2D(tSun,s.xy).r):0.;
  if(lit>0.){vec3 w=p*1.7+vec3(time*.035,-time*.018,time*.02);f+=st*(.35+1.3*n3(w)*n3(w*2.7+3.));}}
 gl_FragColor=vec4(a,f*ph*dust,z,1.);}`;
const BLUR=COMMON+`uniform sampler2D tIn;uniform vec2 dir;
void main(){vec4 c=texture2D(tIn,u);float z=c.b;vec2 s=c.rg*.22;float w=.22,wf=.22;for(int i=1;i<=4;i++){float k=exp(-float(i*i)/9.);for(int e=-1;e<=1;e+=2){vec4 q=texture2D(tIn,u+dir*px*float(i*e));float ww=k*.2*max(0.,1.-abs(q.b-z)/(.05+z*.03));s.r+=q.r*ww;w+=ww;s.g+=q.g*k*.2;wf+=k*.2;}}
 gl_FragColor=vec4(s.r/w,s.g/wf,z,1.);}`;
const COMP=COMMON+`uniform sampler2D tScene,tAF;uniform vec3 fogCol;uniform float focus,lens;
void main(){vec3 c=min(texture2D(tScene,u).rgb,vec3(7.));float z=lin(rawD(u));
 /* a lone bright pixel is a glint too small to be real: no brighter than its neighbours */
 vec3 e=max(max(texture2D(tScene,u+vec2(px.x,0.)).rgb,texture2D(tScene,u-vec2(px.x,0.)).rgb),max(texture2D(tScene,u+vec2(0.,px.y)).rgb,texture2D(tScene,u-vec2(0.,px.y)).rgb));c=min(c,e*1.12+.02);
 vec2 h=px*2.;vec2 b=vec2(0.);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 q=texture2D(tAF,u+(vec2(float(x),float(y))-.5)*h*.9).rgb;float ww=1./(.02+abs(q.b-z));b+=q.rg*ww;w+=ww;}b/=w;
 float l=dot(c,vec3(.3,.6,.1));float a=mix(b.r,1.,smoothstep(1.2,5.,l));c*=pow(vec3(a),vec3(.92,1.,1.1));c+=fogCol*b.g;
 /* the outline of a sharp thing stays sharp: a pixel beside it is as little blurred as the thing itself, so its smooth edge survives */
 float n=min(min(lin(rawD(u+vec2(px.x,0.))),lin(rawD(u-vec2(px.x,0.)))),min(lin(rawD(u+vec2(0.,px.y))),lin(rawD(u-vec2(0.,px.y)))));
 float coc=clamp(lens*(z-focus)/z,-14.,14.),cn=clamp(lens*(n-focus)/n,-14.,14.);if(n<z&&abs(cn)<abs(coc))coc=cn;gl_FragColor=vec4(c,coc);}`;
const DOF=`precision highp float;varying vec2 u;uniform sampler2D tIn;uniform vec2 px;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec4 c=texture2D(tIn,u);float me=abs(c.a);vec3 s=c.rgb;float w=1.,cov=me;float rot=ign(gl_FragCoord.xy)*6.2831;const float M=14.;
 for(int i=0;i<44;i++){float r=sqrt((float(i)+.5)/44.),t=float(i)*2.39996323+rot*.35;float R=r*min(M,max(me,8.));vec2 o=vec2(cos(t),sin(t))*R;vec4 q=texture2D(tIn,u+o*px);float k=abs(q.a);
  /* a blurred neighbour may spread over us when it is in front; a sharp one behind may not */
  float reach=q.a<c.a-.2?k:min(k,me);float ww=smoothstep(R-1.,R+1.,reach+.5);s+=min(q.rgb,vec3(9.))*ww;w+=ww;cov=max(cov,q.a<-.8?k*ww*.8:0.);}
 gl_FragColor=vec4(s/w,cov);}`;
const DOWN=`precision highp float;varying vec2 u;uniform sampler2D tIn;uniform vec2 px;uniform float th;
vec3 s(vec2 o){return min(texture2D(tIn,u+o*px).rgb,vec3(12.));}
void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;
 if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);}gl_FragColor=vec4(c,1.);}`;
const UP=`precision highp float;varying vec2 u;uniform sampler2D tIn,tLow;uniform vec2 px;
void main(){vec3 l=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)l+=texture2D(tLow,u+vec2(float(x),float(y))*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(tIn,u).rgb+l/16.*.92,1.);}`;
const FINAL=`precision highp float;varying vec2 u;uniform sampler2D tIn,tDof,tBloom;uniform vec2 px;uniform float exposure,time,fade,shade,dim;
vec3 rrt(vec3 v){vec3 a=v*(v+.0245786),b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*rrt(A*(c*exposure/.6)),0.,1.);}
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
void main(){vec4 c=texture2D(tIn,u);vec4 b=texture2D(tDof,u);float k=smoothstep(.55,1.9,max(abs(c.a),b.a));vec3 o=mix(c.rgb,b.rgb,k);
 o+=texture2D(tBloom,u).rgb*.075;
 vec2 q=(u-.5)*vec2(1.,.82);float v=smoothstep(.95,.22,length(q)*1.28);o*=mix(.52,1.,v)*(1.-.16*dim);
 /* a calm dark side for the words: the room itself is in shade there, this only deepens it */
 float left=smoothstep(.36,.02,u.x)*max(shade,0.);float rgt=max(-shade,0.);o*=1.-rgt*(.72*smoothstep(.50,.78,u.x)*smoothstep(1.15,.55,u.y)+.45*smoothstep(.26,.0,u.y)*smoothstep(.7,.3,u.x));o*=1.-.62*left;o*=1.-.38*smoothstep(.24,0.,u.y)*max(shade,0.)*smoothstep(.55,1.,u.x);
 o=aces(o);o=max(mix(vec3(dot(o,vec3(.25,.65,.10))),o,1.04),0.);o=pow(o,vec3(1./2.2));o+=(h(u*vec2(917.,613.)+fract(time))-.5)*.018*(1.-.5*dot(o,vec3(.333)));gl_FragColor=vec4(o*fade,1.);}`;

export function createPost(renderer,{samples=4,sunSize=2048}={}){
 const hf={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false};
 const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));
 const tri=new THREE.Mesh(geo);tri.frustumCulled=false;const S=new THREE.Scene();S.add(tri);
 const base=()=>({tDepth:{value:null},pInv:{value:new THREE.Matrix4()},vInv:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},near:{value:.05},far:{value:60}});
 const mk=(fs,uniforms)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending});
 const m={af:mk(AO_FOG,{...base(),tSun:{value:null},sunM:{value:new THREE.Matrix4()},projM:{value:new THREE.Matrix4()},cam:{value:new THREE.Vector3()},sunDir:{value:new THREE.Vector3()},time:{value:0},dust:{value:.3},wall:{value:-5.3}}),
  blur:mk(BLUR,{...base(),tIn:{value:null},dir:{value:new THREE.Vector2()}}),comp:mk(COMP,{...base(),tScene:{value:null},tAF:{value:null},fogCol:{value:new THREE.Color(1,.78,.5)},focus:{value:1.6},lens:{value:4.5}}),
  dof:mk(DOF,{tIn:{value:null},px:{value:new THREE.Vector2()}}),down:mk(DOWN,{tIn:{value:null},px:{value:new THREE.Vector2()},th:{value:0}}),up:mk(UP,{tIn:{value:null},tLow:{value:null},px:{value:new THREE.Vector2()}}),
  final:mk(FINAL,{tIn:{value:null},tDof:{value:null},tBloom:{value:null},px:{value:new THREE.Vector2()},exposure:{value:1},time:{value:0},fade:{value:1},shade:{value:1},dim:{value:0}}),
  /* last of all the outlines: what the samples and the soft shadows left in steps is smoothed on the finished picture */
  edge:new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FXAAShader.fragmentShader,uniforms:{tDiffuse:{value:null},resolution:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.NoBlending})};
 let R=null,W=0,H=0;const sun={rt:null,cam:null};
 /* the pictures in between are given back whenever the menu is closed */
 function free(){if(!R)return;R.scene.depthTexture.dispose();for(const k of['scene','af','ab','comp','dof','out'])R[k].dispose();R.mips.forEach(t=>t.dispose());R.ups.forEach(t=>t.dispose());R=null;W=H=0;}
 function resize(w,h){if(w===W&&h===H)return;free();W=w;H=h;
  const hw=Math.ceil(w/2),hh=Math.ceil(h/2),rt=(a,b,o={})=>new THREE.WebGLRenderTarget(a,b,{...hf,...o});
  const dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;
  R={scene:rt(w,h,{depthBuffer:true,samples,depthTexture:dt}),af:rt(hw,hh),ab:rt(hw,hh),comp:rt(w,h),dof:rt(hw,hh),out:rt(w,h,{type:THREE.UnsignedByteType}),mips:[],ups:[]};
  let a=hw,b=hh;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);R.mips.push(rt(a,b));if(i<5)R.ups.push(rt(a,b));}}
 function pass(mat,target){tri.material=mat;renderer.setRenderTarget(target);renderer.render(S,cam);}
 /* what the sun can see of the building, drawn once: the beam is cut out by the real door and roof */
 function bakeSun(scene,dir,center,half,depth,flat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide})){const c=new THREE.OrthographicCamera(-half[0],half[0],half[1],-half[1],0,depth);c.position.copy(center).addScaledVector(dir,-depth/2);c.lookAt(center);c.updateMatrixWorld();
  const n=sunSize;const dt=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);sun.rt=new THREE.WebGLRenderTarget(n,n,{depthBuffer:true,depthTexture:dt,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  const o=scene.overrideMaterial;scene.overrideMaterial=flat;const old=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(sun.rt);renderer.clear();renderer.render(scene,c);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=old;scene.overrideMaterial=o;flat.dispose();drawnOnce(renderer,sun.rt,{keep:'depth'});
  m.af.uniforms.tSun.value=dt;m.af.uniforms.sunM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);m.af.uniforms.sunDir.value.copy(dir);sun.matrix=m.af.uniforms.sunM.value;sun.depth=dt;return sun;}
 function render(scene,camera,o){
  const hw=R.af.width,hh=R.af.height;renderer.setRenderTarget(R.scene);renderer.clear();renderer.render(scene,camera);
  for(const k of['af','blur','comp']){const q=m[k].uniforms;q.tDepth.value=R.scene.depthTexture;q.pInv.value.copy(camera.projectionMatrixInverse);q.vInv.value.copy(camera.matrixWorld);q.near.value=camera.near;q.far.value=camera.far;}
  let q=m.af.uniforms;q.px.value.set(1/hw,1/hh);q.projM.value.copy(camera.projectionMatrix);q.cam.value.setFromMatrixPosition(camera.matrixWorld);q.time.value=o.time;q.dust.value=o.dust;pass(m.af,R.af);
  q=m.blur.uniforms;q.px.value.set(1/hw,1/hh);q.tIn.value=R.af.texture;q.dir.value.set(1,0);pass(m.blur,R.ab);q.tIn.value=R.ab.texture;q.dir.value.set(0,1);pass(m.blur,R.af);
  q=m.comp.uniforms;q.px.value.set(1/W,1/H);q.tScene.value=R.scene.texture;q.tAF.value=R.af.texture;q.focus.value=o.focus;q.lens.value=o.lens*H/900;pass(m.comp,R.comp);
  q=m.dof.uniforms;q.tIn.value=R.comp.texture;q.px.value.set(1/W,1/H);pass(m.dof,R.dof);
  let src=R.comp.texture,sw=W,sh=H;q=m.down.uniforms;for(let i=0;i<R.mips.length;i++){q.tIn.value=src;q.px.value.set(1/sw,1/sh);q.th.value=i?0:.9;pass(m.down,R.mips[i]);src=R.mips[i].texture;sw=R.mips[i].width;sh=R.mips[i].height;}
  let low=R.mips.at(-1);q=m.up.uniforms;for(let i=R.ups.length-1;i>=0;i--){q.tIn.value=R.mips[i].texture;q.tLow.value=low.texture;q.px.value.set(1/low.width,1/low.height);pass(m.up,R.ups[i]);low=R.ups[i];}
  q=m.final.uniforms;q.tIn.value=R.comp.texture;q.tDof.value=R.dof.texture;q.tBloom.value=R.ups[0].texture;q.exposure.value=o.exposure;q.time.value=o.time;q.fade.value=o.fade;q.shade.value=o.shade;q.dim.value=o.dim||0;pass(m.final,R.out);m.edge.uniforms.tDiffuse.value=R.out.texture;m.edge.uniforms.resolution.value.set(1/W,1/H);pass(m.edge,null);
 }
 /* every step of the lens drawn once by itself: the graphics card gets each one ready at its first use, and one at a time is no stop */
 const firsts=()=>[[m.af,R.af],[m.blur,R.ab],[m.comp,R.comp],[m.dof,R.dof],[m.down,R.mips[0]],[m.up,R.ups[0]],[m.final,R.out],[m.edge,null]].map(([k,t])=>()=>pass(k,t));
 /* every step of the lens as a thing of its own, to have its shader made ahead */
 const pieces=()=>Object.values(m).map(k=>new THREE.Mesh(geo,k));
 return {resize,render,bakeSun,free,sun,m,pieces,firsts,cam,room:S,get targets(){return R;}};
}
