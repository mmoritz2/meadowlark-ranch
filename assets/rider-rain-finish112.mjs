/* What Rain is made of: skin, eyes, hair, brows and cloth, lit by the ranch's own sun and sky.
   Measured light, strand directions and never-seen triangles come from three small files baked from her mesh
   (tools/asset-gen/bake-rain-surface.mjs, -strands and -layers); without them she still draws, plainer.
   Nothing here adds a draw call, a light or a texture. Every colour is a mix of the source paint and the
   wardrobe's chosen colour, measured against the paint's own average, so a swatch looks like its swatch. */
import {FACE_GLSL_HEAD,faceGLSL} from './rider-face-look.mjs?v=light-1';
import {askAgain,again} from './keep-asking.mjs?v=kept-1';

/* Linear averages of the source paint, measured from rain-f.glb's own images. */
export const RAIN_PAINT={skin:[.262,.140,.066],hair:.0135,top:.565,jeans:.060,shoes:.21};
const EYE={x:.0333,y:1.7299,z:.0253,radius:.0201,iris:.0078};

export function rainSurfaceLoader(base){
 const get=(name,magic)=>askAgain(n=>fetch(new URL(again(name,n),base)).then(r=>{if(!r.ok&&r.status!==404)throw new Error('HTTP '+r.status);return r;})).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&new DataView(b).getUint32(0,false)===magic?b:null).catch(()=>null);
 return()=>Promise.all([get('./models/rider/rain-surface112.bin?v=rain-surface112-1',0x52534631),get('./models/rider/rain-strands112.bin?v=rain-strands112-1',0x52534431),get('./models/rider/rain-layers112.bin?v=rain-layers112-2',0x524c5931)]);
}
/** Put the baked bytes on the shared source geometry, once for every rider. */
export function attachRainSurface(T,scene,[surface,strands,layers]=[]){
 const read=(buffer,size,use)=>{const out=new Map();if(!buffer)return out;const v=new DataView(buffer);let o=8;const n=v.getUint32(4,true),step=size===4;
  const heads=[];if(step)for(let i=0;i<n;i++)heads.push(8+i*28);let data=8+n*28;
  for(let i=0;i<n;i++){const h=step?heads[i]:o;let name='';for(let k=0;k<24;k++){const c=v.getUint8(h+k);if(c)name+=String.fromCharCode(c);}const count=v.getUint32(h+24,true),at=step?data:o+28;out.set(name,use(at,count));if(step)data+=count*4;else o+=28+count*12;}
  return out;};
 const light=read(surface,4,(o,n)=>new Uint8Array(surface,o,n*4)),comb=read(strands,12,(o,n)=>{const v=new DataView(strands,o,n*12),a=new Int16Array(n*4),t=new Int8Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<4;k++){a[i*4+k]=v.getInt16(i*12+k*2,true);t[i*4+k]=v.getInt8(i*12+8+k);}return[a,t];});
 // The inside of her clothes, and the skin well under them, came through the outside when she moved: they are not drawn.
 const unseen=new Map();if(layers){const v=new DataView(layers),n=v.getUint32(4,true);let data=8+n*28;for(let i=0;i<n;i++){const h=8+i*28;let name='';for(let k=0;k<24;k++){const c=v.getUint8(h+k);if(c)name+=String.fromCharCode(c);}const count=v.getUint32(h+24,true);unseen.set(name,[count,new Uint8Array(layers,data,Math.ceil(count/8))]);data+=Math.ceil(count/8);}}
 let measured=0,trimmed=0;
 scene.traverse(m=>{if(!m.isMesh)return;const g=m.geometry,n=g.attributes.position.count,hide=unseen.get(m.name.replace(/^Rain[_-]/,''));
  if(hide&&g.index?.count===hide[0]*3){const from=g.index.array,to=new from.constructor(from.length);let q=0;for(let t=0;t<hide[0];t++)if(!(hide[1][t>>3]>>(t&7)&1)){to[q++]=from[t*3];to[q++]=from[t*3+1];to[q++]=from[t*3+2];}trimmed+=hide[0]-q/3;g.setIndex(new T.BufferAttribute(to.slice(0,q),1));}
 let a=light.get(m.name.replace(/^Rain[_-]/,''));
  if(a?.length===n*4)measured++;else{a=new Uint8Array(n*4);for(let i=0;i<n;i++)a.set([255,255,0,255],i*4);}
  g.setAttribute('rainSurface',new T.BufferAttribute(a,4,true));
  if(/hair_(main|ponytail|strand)|eyebrows/.test(m.name)){const c=comb.get(m.name),ok=c?.[0].length===n*4;g.setAttribute('rainStrand',new T.BufferAttribute(ok?c[0]:new Int16Array(n*4).fill(8000),4,true));g.setAttribute('rainAlong',new T.BufferAttribute(ok?c[1]:Int8Array.from({length:n*4},(_,i)=>i%4===1?-127:0),4,true));}
 });
 return{measuredMeshes:measured,strandMeshes:comb.size,unseenTriangles:trimmed};
}

export const RAIN_NOISE_GLSL=`
float rnHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rnHash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float rnNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnHash(i),rnHash(i+vec2(1,0)),f.x),mix(rnHash(i+vec2(0,1)),rnHash(i+vec2(1,1)),f.x),f.y);}
float rnNoise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rnHash3(i),rnHash3(i+vec3(1,0,0)),f.x),mix(rnHash3(i+vec3(0,1,0)),rnHash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(rnHash3(i+vec3(0,0,1)),rnHash3(i+vec3(1,0,1)),f.x),mix(rnHash3(i+vec3(0,1,1)),rnHash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Bend a normal by a height in metres, from screen derivatives.
vec3 rnBump(vec3 n,vec3 eye,float h){vec3 sx=dFdx(-eye),sy=dFdy(-eye),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);vec3 b=abs(det)*n-g;float l=dot(b,b);return l>1e-24&&l<1e12?b/sqrt(l):n;}   // a triangle folded flat has no slope
`;
/* A texel of the near shadow map is two centimetres, which is a nose: read straight, it puts ragged blotches on
   a face. Reading it from a step towards the sun keeps the shade of trees, roofs and the horse, and leaves her
   own small shadows to the baked light and to the helmet test below. */
const offsetShadow=metres=>`#include <shadowmap_vertex>
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(worldPosition.xyz-normalize(vec3(directionalShadowMatrix[0][0][2],directionalShadowMatrix[0][1][2],directionalShadowMatrix[0][2][2]))*${metres.toFixed(2)},1.0);
#endif`;
/* Sun through the brim of the helmet, solved in the helmet's own space. */
const HELMET_SHADE_GLSL=`
uniform mat4 uRainHeadWorldInverse;uniform vec4 uRainHelmetShape;
float rnHelmetReach(float th){float a=abs(th);vec2 d=vec2(sin(th)/uRainHelmetShape.x,cos(th)/uRainHelmetShape.y);return 1./length(d)+(a<.97?.045*pow(max(cos(a/.97*1.5707963),0.),.65):0.);}
float rnHelmetShade(vec3 hp,vec3 sun){
 if(uRainHelmet<.5||sun.y<.04)return 1.;
 float th=atan(hp.x-uRainHelmetCenter.x,hp.z-uRainHelmetCenter.z),rim=rainHelmetRim(th,uRainHelmetCenter.y)-.004,rise=rim-hp.y;if(rise<0.)return .0;
 vec2 q=hp.xz+sun.xz*(rise/sun.y)-uRainHelmetCenter.xz;float out1=length(q)-rnHelmetReach(atan(q.x,q.y));
 return smoothstep(-.0015-rise*.05,.0015+rise*.05,out1);
}
float rnHelmetSky(vec3 hp){if(uRainHelmet<.5)return 1.;float th=atan(hp.x-uRainHelmetCenter.x,hp.z-uRainHelmetCenter.z),rise=rainHelmetRim(th,uRainHelmetCenter.y)-hp.y;return mix(.42,1.,smoothstep(-.002,.062,rise));}
`;
const swap=(shader,stage,from,to)=>{shader[stage]=shader[stage].replace(from,to);};

function surfaceVertex(shader,shadow){
 swap(shader,'vertexShader','#include <common>','#include <common>\nattribute vec4 rainSurface;varying vec4 vRainSurface;');
 swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvRainSurface=rainSurface;');
 if(shadow)swap(shader,'vertexShader','#include <shadowmap_vertex>',offsetShadow(shadow));
}
function helmetUniforms(shader,state){Object.assign(shader.uniforms,{uRainHelmet:state.helmetUniforms.enabled,uRainHeadInverse:state.helmetUniforms.headInverse,uRainHelmetInverse:state.helmetUniforms.objectInverse,uRainHelmetCenter:state.helmetUniforms.center,uRainHelmetShape:state.helmetUniforms.shape,uRainHeadWorldInverse:state.helmetUniforms.headWorldInverse});}
const HEAD_DECL=rim=>'uniform float uRainHelmet;uniform mat4 uRainHeadInverse,uRainHelmetInverse;uniform vec3 uRainHelmetCenter;\n'+rim+HELMET_SHADE_GLSL;
const SUN_LOCAL=`vec3 rnSun=vec3(0.,1.,0.);
#if NUM_DIR_LIGHTS > 0
 rnSun=normalize(mat3(uRainHeadWorldInverse)*inverseTransformDirection(directionalLights[0].direction,viewMatrix));
#endif
`;

const SKIN_LIGHT=`float rnShade=1.,rnThin=0.,rnLip=0.;
void RE_Direct_RainSkin(const in IncidentLight directLight,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
 float ndl=dot(n,directLight.direction),ndv=saturate(dot(n,v));vec3 light=directLight.color*rnShade;
 // Red travels furthest under skin, so the edge of the light goes warm before it goes dark.
 vec3 wrap=vec3(.30,.13,.08),soft=clamp((ndl+wrap)/(1.+wrap),0.,1.);soft*=soft*(1.45-.45*soft);
 soft=mix(soft,vec3(saturate(ndl)),.35);
 reflectedLight.directDiffuse+=soft*light*BRDF_Lambert(material.diffuseColor);
 PhysicalMaterial oil=material;oil.roughness=max(.24,material.roughness*.62);
 float nl=saturate(ndl);
 reflectedLight.directSpecular+=nl*light*(.66*BRDF_GGX(directLight.direction,v,n,material)+mix(.11,.42,rnLip)*BRDF_GGX(directLight.direction,v,n,oil));
 // Ears, nostrils and fingers let the sun through.
 float through=pow(saturate(dot(v,-normalize(directLight.direction+n*.45))),2.5)*.9+.10*saturate(.4-ndl);
 reflectedLight.directDiffuse+=directLight.color*rnThin*through*vec3(.95,.20,.075)*sqrt(material.diffuseColor)*.32;
 reflectedLight.directDiffuse+=light*saturate(ndl+.45)*pow(1.-ndv,4.)*material.diffuseColor*.05;
}
#undef RE_Direct
#define RE_Direct RE_Direct_RainSkin`;
/* ---- skin -------------------------------------------------------------------------------------- */
export function finishSkin(shader,state,kind,rimGLSL){
 if(kind==='head'){Object.assign(shader.uniforms,state.face.uniforms);swap(shader,'fragmentShader','#include <roughnessmap_fragment>',faceGLSL({where:'vRainBind',zc:-.020,chin:1.615,lip:'rnLip'})+'#include <roughnessmap_fragment>');}
 surfaceVertex(shader,.34);
 const head=kind==='head';if(head)helmetUniforms(shader,state);
 swap(shader,'fragmentShader','#include <common>','#include <common>\nvarying vec4 vRainSurface;\n'+RAIN_NOISE_GLSL+(head?FACE_GLSL_HEAD+HEAD_DECL(rimGLSL):''));
 swap(shader,'fragmentShader','#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
${SKIN_LIGHT}`);
 swap(shader,'fragmentShader','#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {float away=max(length(dFdx(vRainBind)),length(dFdy(vRainBind)));
  float mottle=rnNoise3(vRainBind*85.)+.5*rnNoise3(vRainBind*230.)-.75;
  diffuseColor.rgb*=1.+mottle*vec3(.075,.10,.09);

  float shine=${head?'smoothstep(.035,.0,abs(vRainBind.x))*(smoothstep(1.765,1.785,vRainBind.y)+smoothstep(.070,.082,vRainBind.z)*smoothstep(1.735,1.715,vRainBind.y))':'0.'};
  float grain=1.-smoothstep(.00025,.0009,away);
  float pores=grain>0.?rnNoise3(vRainBind*1700.)*.6+rnNoise3(vRainBind*900.)*.4:.5;
  roughnessFactor=mix(.60,.47,saturate(shine))+(pores-.5)*.12*grain;roughnessFactor=mix(roughnessFactor,.36,rnLip);
  rnPore=(pores-.5)*.00005*grain*(1.-.5*rnLip);}`);
 swap(shader,'fragmentShader','#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\nfloat rnPore=0.;');
 // The ragged lower edge of the head's neck hung out over the back of a collar: draw it in behind the collar.
 if(head){swap(shader,'vertexShader','#include <common>','#include <common>\nuniform float uRainSourceOutfit;');swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz+=(vec2(0.,-.045)-position.xz)*.17*(1.-uRainSourceOutfit)*(1.-smoothstep(1.572,1.600,position.y))*smoothstep(-.050,-.080,position.z);');}
 swap(shader,'fragmentShader','#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(abs(rnPore)>0.)normal=rnBump(normal,vViewPosition,rnPore);
 // Skin crushed in the bend of an elbow or knuckle turns inside out: light it as the skin around it.
 {vec3 toEye=normalize(vViewPosition),flat1=cross(dFdx(vViewPosition),dFdy(vViewPosition));float size=dot(flat1,flat1),bent=size>1e-24?dot(flat1/sqrt(size),normal):1.;normal=normalize(mix(normal,toEye,.8*smoothstep(.55,.25,bent)));}`);
 swap(shader,'fragmentShader','#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 material.specularColor=vec3(.030);
 // Head and body overlap down her neck, and what is buried there was measured as dark and thin. It has few
 // points as well, so the shade showed as torn edges: the neck keeps a gentle, even one instead.
 float rnNape=smoothstep(.0,-.035,vRainBind.z)*.055,rnNeck=(1.-smoothstep(1.600+rnNape,1.645+rnNape,vRainBind.y))*(1.-smoothstep(.17,.23,abs(vRainBind.x)));
 float rnOpen=mix(vRainSurface.x,mix(vRainSurface.y,max(vRainSurface.y,.62),rnNeck),uRainSourceOutfit),rnCave=mix(vRainSurface.w,max(vRainSurface.w,.72),rnNeck);
 float rnLid=smoothstep(.070,.060,abs(vRainBind.x))*smoothstep(1.700,1.712,vRainBind.y)*smoothstep(1.772,1.758,vRainBind.y)*smoothstep(.0,.02,vRainBind.z);
 rnOpen=mix(rnOpen,max(rnOpen,.62),rnNeck);rnThin=vRainSurface.z*vRainSurface.z*(1.-.88*rnLid)*(1.-rnNeck);
 ${head?`{vec3 rnHead=(uRainHeadInverse*vec4(vRainBind,1.)).xyz;${SUN_LOCAL}rnShade=rnHelmetShade(rnHead,rnSun);rnOpen*=rnHelmetSky(rnHead);}`:''}
 rnShade*=mix(.45,1.,smoothstep(.10,.55,rnCave))*mix(.62,1.,smoothstep(.05,.55,rnOpen));`);
 swap(shader,'fragmentShader','#include <aomap_fragment>',`#include <aomap_fragment>
 {float open=mix(.16,1.,rnOpen);vec3 bounce=pow(vec3(open),vec3(.84,1.0,1.06));
  reflectedLight.indirectDiffuse*=bounce*vec3(1.02,.99,.975);
  reflectedLight.indirectSpecular*=open*open*mix(.5,1.,rnCave);}`);
}
export const RAIN_SKIN_TINT=`
 vec3 paint=diffuseColor.rgb/vec3(${RAIN_PAINT.skin.join(',')});rnLip=smoothstep(2.7,4.2,diffuseColor.r/max(diffuseColor.g,.001));
 vec3 own=vec3(.288,.154,.090),chosen=uRainDye*vec3(.72,.72,.73);
 // Freckles, lips and flushed cheeks stay as proportions of whatever tone she has.
 vec3 tone=mix(own,chosen,uRainDyeEnabled);float fair=dot(tone,vec3(.2126,.7152,.0722));
 paint=pow(max(paint,vec3(.002)),vec3(mix(1.,.80,smoothstep(.15,.45,fair))));
 diffuseColor.rgb=min(tone*paint,vec3(.86));`;

/* ---- eyes --------------------------------------------------------------------------------------- */
export function finishEyes(T,material,shader,state,rimGLSL){
 surfaceVertex(shader,.34);helmetUniforms(shader,state);
 swap(shader,'fragmentShader','#include <common>','#include <common>\nvarying vec4 vRainSurface;\n'+RAIN_NOISE_GLSL+HEAD_DECL(rimGLSL)+'float rnIris=0.,rnShade=1.;vec3 rnBall=vec3(0.,0.,1.);');
 swap(shader,'fragmentShader','#include <color_fragment>',`{
  float side=vRainBind.x<0.?-1.:1.;mat3 turn=mat3(uRainHeadInverse);
  vec3 c=(uRainHeadInverse*vec4(side*${EYE.x},${EYE.y},${EYE.z},1.)).xyz,axis=normalize(turn*vec3(side*.013,-.076,.997)),p=(uRainHeadInverse*vec4(vRainBind,1.)).xyz;
  // The sculpt dishes the iris inwards; the wet surface over it is a ball with a small raised cornea.
  rnBall=p-c;rnBall=normalize(rnBall-axis*.0052*smoothstep(.62,.95,dot(normalize(rnBall),axis)));
  vec3 X=normalize(cross(turn*vec3(0.,1.,0.),axis)),Y=cross(axis,X),d=normalize(p-c),view=normalize((uRainHeadWorldInverse*vec4(cameraPosition,1.)).xyz-p);
  // The iris is a disc behind the cornea: bend the sight line through it.
  vec3 ray=refract(-view,d,1./1.336);float depth=${(EYE.radius*.905).toFixed(5)},t=(depth-dot(p-c,axis))/min(dot(ray,axis),-.12);
  vec3 hit=p-c+ray*clamp(t,0.,.006);vec2 q=vec2(dot(hit,X),dot(hit,Y))/${EYE.iris};float rr=length(q),flat1=length(vec2(dot(p-c,X),dot(p-c,Y)))/${EYE.iris},front=step(0.,dot(d,axis)),ang=atan(q.y,q.x);
  float edge=fwidth(rr)*.9+.02;rnIris=(1.-smoothstep(1.-edge,1.+edge,rr))*front;
  float fibre=rnNoise(vec2(ang*13.,rr*2.2))*.55+rnNoise(vec2(ang*34.,rr*4.+7.))*.45,ruff=smoothstep(.62,.44,rr+(fibre-.5)*.10);
  vec3 col=mix(vec3(.070,.031,.012),uRainEye,uRainEyeEnabled);float lum=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(lum),col,.96)*.50+.002;
  vec3 iris=col*(.42+1.35*fibre);iris=mix(iris,iris*vec3(1.55,1.12,.72)+.004,ruff*.75);
  iris*=mix(1.,.16,smoothstep(.76,1.,rr));                          // the dark ring at its edge
  iris*=mix(.55,1.5,smoothstep(-.9,.9,-q.y));                       // light falls in from above and gathers below
  iris=mix(iris,vec3(.0015),1.-smoothstep(.385-edge,.405+edge,rr));
  float corner=smoothstep(.45,1.5,abs(dot(p-c,X))/${(EYE.radius*.62).toFixed(5)}),vein=smoothstep(.60,.80,rnNoise(vec2(ang*9.+rnNoise(q*3.)*2.,flat1*2.4)));
  vec3 white=mix(vec3(.52,.49,.47),vec3(.45,.32,.285),corner*(.35+.45*vein));
  white*=mix(.80,1.,smoothstep(.98,1.22,rr));
  diffuseColor.rgb=mix(white,iris,rnIris);
 }`);
 swap(shader,'fragmentShader','#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.42,.55,rnIris);');
 swap(shader,'fragmentShader','#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(rnBall*mat3(uRainHeadWorldInverse)),0.)).xyz);');
 swap(shader,'fragmentShader','#include <clearcoat_normal_fragment_begin>','#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normal;\n#endif');
 swap(shader,'fragmentShader','#include <clearcoat_normal_fragment_maps>','');
 swap(shader,'fragmentShader','#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 material.specularColor=vec3(.02);
 {vec3 rnHead=(uRainHeadInverse*vec4(vRainBind,1.)).xyz;${SUN_LOCAL}rnShade=rnHelmetShade(rnHead,rnSun)*smoothstep(.12,.50,vRainSurface.w);}`);
 swap(shader,'fragmentShader','#include <aomap_fragment>',`#include <aomap_fragment>
 {float lid=smoothstep(.10,.80,vRainSurface.w),open=mix(.30,1.,lid)*mix(.55,1.,rnHelmetSky((uRainHeadInverse*vec4(vRainBind,1.)).xyz));vec3 bounce=pow(vec3(open),vec3(.80,1.,1.06));
  reflectedLight.directDiffuse*=mix(.35,1.,rnShade);reflectedLight.directSpecular*=rnShade;reflectedLight.indirectDiffuse*=bounce;reflectedLight.indirectSpecular*=open;
  #ifdef USE_CLEARCOAT
   clearcoatSpecularDirect*=mix(.25,1.,rnShade);clearcoatSpecularIndirect*=mix(.12,.40,lid);
  #endif
  // The bright sky above her, mirrored in the wet of the eye: one clear window high on the iris and a faint one below.
  vec3 look=reflect(-normalize(vViewPosition),normal);
  float glint=smoothstep(.955,.975,dot(look,normalize(vec3(-.40,.55,.73)))),fill=smoothstep(.93,.985,dot(look,normalize(vec3(.34,-.36,.87))));
  reflectedLight.directSpecular+=irradiance*RECIPROCAL_PI*(glint*2.1+fill*.10)*lid;
 }`);
 material.clearcoat=1;material.clearcoatRoughness=.045;material.roughness=.5;material.vertexColors=false;
}

/* ---- hair --------------------------------------------------------------------------------------- */
function strandVertex(shader){
 swap(shader,'vertexShader','#include <common>','#include <common>\nattribute vec4 rainStrand,rainAlong;varying vec4 vRainStrand;varying vec3 vRainAlong;');
 swap(shader,'vertexShader','#include <skinning_vertex>','#include <skinning_vertex>\nvRainStrand=rainStrand*vec4(.5,.5,.05,.5);\n#ifdef USE_SKINNING\nvRainAlong=(modelViewMatrix*skinMatrix*vec4(rainAlong.xyz,0.)).xyz;\n#else\nvRainAlong=(modelViewMatrix*vec4(rainAlong.xyz,0.)).xyz;\n#endif');
}
export function finishHair(shader,state){
 surfaceVertex(shader,.22);strandVertex(shader);
 swap(shader,'fragmentShader','#include <common>',`#include <common>
varying vec4 vRainSurface,vRainStrand;varying vec3 vRainAlong;
${RAIN_NOISE_GLSL}
float rnFine=0.,rnTint=0.;vec2 rnAt=vec2(0.);vec3 rnAlong=vec3(0.,1.,0.);
// Three widths of strand: single hairs, the locks they gather into, and the wave of the whole piece.
vec3 rnStrands(vec2 u,float px){float a=1.-smoothstep(.00005,.00026,px),b=1.-smoothstep(.0002,.0011,px);
 float w=u.x+(rnNoise(vec2(u.x*150.,u.y*14.))-.5)*.0014;
 return vec3((rnNoise(vec2(w*8200.,u.y*22.))-.5)*a,(rnNoise(vec2(w*2600.,u.y*12.+9.))-.5)*b,rnNoise(vec2(w*640.,u.y*7.+3.))-.5);}
vec2 rnLay(vec4 s){return s.w==0.?s.xy:vec2(atan(s.w,s.x)*length(s.xw),s.y);}`);
 swap(shader,'fragmentShader','#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {rnAt=rnLay(vRainStrand);float px=length(vec2(length(dFdx(vRainStrand.xw)),length(dFdy(vRainStrand.xw))));vec3 s=rnStrands(rnAt,px);
  rnFine=s.x*.9+s.y*.8+s.z*.55;rnTint=s.y+s.z;
  // At the hairline single hairs reach past the edge of the sculpt.
  if(vRainStrand.z<.0017&&vRainStrand.z<.0017*(rnNoise(vec2(vRainStrand.x*3600.,vRainStrand.y*70.))*1.15))discard;
  diffuseColor.rgb*=clamp(1.+s.x*.70+s.y*.62+s.z*.42,.30,1.9);
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.16,1.05,.90),smoothstep(-.1,.35,rnTint));
  diffuseColor.rgb*=mix(.55,1.,smoothstep(.001,.012,vRainStrand.z));
  roughnessFactor=.46;}`);
 swap(shader,'fragmentShader','#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {rnAlong=vRainAlong-normal*dot(vRainAlong,normal);rnAlong/=max(length(rnAlong),1e-5);vec3 over=cross(normal,rnAlong);float px=length(vec2(length(dFdx(vRainStrand.xw)),length(dFdy(vRainStrand.xw)))),e=max(.00004,px*.5);
  vec3 a=rnStrands(rnAt-vec2(e,0.),px),b=rnStrands(rnAt+vec2(e,0.),px);vec3 slope=clamp((b-a)*vec3(.00007,.00020,.00060)/(2.*e),-1.,1.);
  normal=normalize(normal-over*(slope.x*.9+slope.y+slope.z));}`);
 swap(shader,'fragmentShader','#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
float rnOpenHair=1.;
float rnHighlight(vec3 t,vec3 h,float power){float d=dot(t,h);return smoothstep(-1.,0.,d)*pow(max(1.-d*d,0.),power*.5);}
void RE_Direct_RainHair(const in IncidentLight directLight,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
 float ndl=dot(n,directLight.direction),lit=saturate(mix(ndl,1.,.24));vec3 h=normalize(directLight.direction+v),light=directLight.color*mix(.35,1.,rnOpenHair);
 reflectedLight.directDiffuse+=light*lit*lit*BRDF_Lambert(material.diffuseColor)*1.15;
 float gate=smoothstep(-.15,.45,ndl),shift=rnFine*.34;
 vec3 glossy=vec3(.030)+material.diffuseColor*.16,body=sqrt(material.diffuseColor)*.55+material.diffuseColor*1.2;
 reflectedLight.directSpecular+=light*gate*(glossy*rnHighlight(normalize(rnAlong+n*(shift-.10)),h,190.)*.62*clamp(.75+rnFine*2.2,.05,2.)+body*rnHighlight(normalize(rnAlong+n*(shift+.13)),h,30.)*.17*clamp(.7+rnTint*1.6,.1,1.8));
 // Light coming through from behind.
 reflectedLight.directDiffuse+=light*material.diffuseColor*pow(saturate(dot(-directLight.direction,v)),6.)*pow(1.-saturate(dot(n,v)),2.)*1.6;
}
#undef RE_Direct
#define RE_Direct RE_Direct_RainHair`);
 swap(shader,'fragmentShader','#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.034)+diffuseColor.rgb*.10;rnOpenHair=mix(vRainSurface.x,vRainSurface.y,uRainSourceOutfit)*mix(.45,1.,vRainSurface.w);');
 swap(shader,'fragmentShader','#include <aomap_fragment>','#include <aomap_fragment>\n{float open=mix(.22,1.,rnOpenHair)*clamp(1.+rnFine*.7,.45,1.4);reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=open*open*.8;}');
}
export function finishBrows(shader,uniforms){
 shader.uniforms.uRainSkin=uniforms.skin;shader.uniforms.uRainSkinOn=uniforms.skinOn;
 surfaceVertex(shader,.34);strandVertex(shader);
 swap(shader,'fragmentShader','#include <common>','#include <common>\nvarying vec4 vRainSurface,vRainStrand;varying vec3 vRainAlong;uniform vec3 uRainSkin;uniform float uRainSkinOn;\n'+RAIN_NOISE_GLSL);
 swap(shader,'fragmentShader','#include <map_fragment>',`#include <map_fragment>
 {float side=vRainBind.x<0.?-1.:1.,out1=(abs(vRainBind.x)-.012)/.050;
  // Short hairs, upright beside the nose and lying outwards towards the temple.
  vec2 u=vec2(abs(vRainBind.x),vRainBind.y+vRainBind.z*.35),dir=normalize(mix(vec2(.45,1.),vec2(1.,.12),smoothstep(-.05,.55,out1)));
  float across=u.x*dir.y-u.y*dir.x,along=dot(u,dir),hair=rnNoise(vec2(across*3000.,along*190.)),hair2=rnNoise(vec2(across*5600.+40.,along*260.));
  float body=smoothstep(.00010,.00100,vRainStrand.z)*(1.-.45*smoothstep(.55,1.05,out1))*mix(.62,1.,smoothstep(-.02,.25,out1)),cover=body*1.12-(hair*.62+hair2*.38);
  if(cover<.02)discard;
  vec3 own=vec3(.046,.027,.0165),dyed=uRainDye*.55+vec3(.004),skin=mix(vec3(.288,.154,.090),uRainSkin*vec3(.72,.72,.73),uRainSkinOn)*.86;
  // A brow is mostly the skin between its hairs: edges and gaps take the skin's own colour.
  diffuseColor.rgb=mix(skin,mix(own,dyed,uRainDyeEnabled)*(.62+.76*hair2),smoothstep(.02,.34,cover)*.90);}`);
 swap(shader,'fragmentShader','#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=.70;');
}

/* ---- cloth -------------------------------------------------------------------------------------- */
/* Folds live where a body puts them: round the elbow and under the arm, above the waistband, behind the
   knee and across the lap. Everything is in the bind pose, so a fold stays on its piece of cloth. */
export const RAIN_FOLD_GLSL=`
float rnRidge(float n){n=1.-abs(n*2.-1.);return n*n*(3.-2.*n)*n;}
float rnFold(vec3 p){
 float ax=abs(p.x),sleeve=smoothstep(.165,.215,ax)*smoothstep(1.24,1.30,p.y),leg=1.-smoothstep(.93,1.0,p.y),h=0.;
 vec3 warp=vec3(rnNoise3(p*9.),rnNoise3(p*9.+17.),rnNoise3(p*9.+31.))-.5;
 {vec3 q=p+warp*.030;float armpit=smoothstep(.30,.19,ax),elbow=exp(-pow((ax-.415)/.075,2.)),cuff=smoothstep(.52,.60,ax);
  float turn=atan(p.z+.02,p.y-1.43);h+=sleeve*(.0042*rnRidge(rnNoise(vec2(ax*30.+turn*1.1,turn*1.5+3.)))*(.35+.9*elbow+.6*armpit+.55*cuff)+.0018*rnRidge(rnNoise(vec2(q.x*64.-turn*1.6,turn*2.3)))*(.3+elbow));}
 {float waist=smoothstep(1.24,1.10,p.y),side=smoothstep(.06,.14,ax),chest=smoothstep(1.30,1.42,p.y);vec3 q=p+warp*.045;
  h+=(1.-sleeve)*(1.-leg)*(.0040*rnRidge(rnNoise3(vec3(q.x*9.+q.y*7.,q.y*27.,q.z*9.)))*(.30+.9*waist+.35*side)+.0030*rnRidge(rnNoise3(vec3(q.x*24.-q.y*13.,q.y*8.,q.z*20.)))*(.25+.55*chest*side+.35*side));}
 {vec3 q=p+warp*.026;float knee=exp(-pow((p.y-.545)/.075,2.)),lap=smoothstep(.80,.92,p.y),shin=smoothstep(.36,.20,p.y),inner=smoothstep(.10,.02,ax);
  h+=leg*(.0032*rnRidge(rnNoise3(vec3(q.x*11.,q.y*34.+q.z*14.*sign(p.z+.03),q.z*9.)))*(.10+.95*knee+.85*lap+.6*shin)+.0022*rnRidge(rnNoise3(vec3(q.x*20.*sign(p.x),q.y*21.+ax*34.,q.z*14.)))*(lap+.35*inner));}
 return h;
}
// Yarn, as a height; fades out before it could shimmer.
float rnWeave(vec2 u,float px,float kind){float on=1.-smoothstep(.00012,.00040,px);if(on<=0.)return 0.;vec2 g=u*1550.;
 float a=kind<.5?abs(sin(g.x*1.4))*(.6+.4*abs(sin(g.y*1.1+floor(g.x*1.4/3.14159)*1.57))):kind<1.5?sin((g.x+g.y)*1.35)*.5+.5:max(sin(g.x*2.)*step(0.,sin(g.y*2.)),0.)+max(sin(g.y*2.)*step(sin(g.y*2.),0.),0.);
 return a*on*.00011;}
vec2 rnClothUV(vec3 p){float sleeve=step(.20,abs(p.x))*step(1.26,p.y);return mix(vec2(atan(p.x-(p.y<.95?sign(p.x)*.10:0.),p.z+.03)*(p.y<.95?.075:.13),p.y),vec2(atan(p.z+.02,p.y-1.43)*.055,p.x),sleeve);}
`;
const CLOTH_LIGHT=`
void RE_Direct_RainCloth(const in IncidentLight directLight,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
 float ndl=dot(n,directLight.direction),nl=saturate(ndl),soft=saturate((ndl+.10)/1.10);vec3 light=directLight.color*mix(.45,1.,smoothstep(.05,.6,rnOpenCloth));
 reflectedLight.directDiffuse+=soft*light*BRDF_Lambert(material.diffuseColor);
 reflectedLight.directSpecular+=nl*light*BRDF_GGX(directLight.direction,v,n,material)*.55;
 // The nap of the cloth catches light along its edge.
 reflectedLight.directDiffuse+=soft*light*pow(1.-saturate(dot(n,v)),3.)*(material.diffuseColor*.12+.006);
}
#undef RE_Direct
#define RE_Direct RE_Direct_RainCloth`;
/** Cloth for her own clothes (baked=true) and for every garment of the wardrobe. */
export function finishCloth(shader,{baked=false,tuck='',weave=0,fold=1,bind='vRainBind',open='1.',indirect=true}={}){
 if(tuck)swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\ntransformed-=normal*'+tuck+';');
 if(baked)surfaceVertex(shader,.10);else{
  swap(shader,'vertexShader','#include <common>','#include <common>\nvarying vec3 vRnCloth;');swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvRnCloth=position;');swap(shader,'vertexShader','#include <shadowmap_vertex>',offsetShadow(.10));bind='vRnCloth';
  open='mix(.42,1.,smoothstep(.015,.10,abs(vRnCloth.x)+max(0.,vRnCloth.y-.90)*2.5))*mix(.60,1.,smoothstep(.0,.075,length(vec2(abs(vRnCloth.x)-.175,vRnCloth.y-1.335))))';
 }
 swap(shader,'fragmentShader','#include <common>','#include <common>\n'+(baked?'varying vec4 vRainSurface;':'varying vec3 vRnCloth;')+'float rnOpenCloth=1.,rnCrease=.0012;\n'+RAIN_NOISE_GLSL+RAIN_FOLD_GLSL);
 swap(shader,'fragmentShader','#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float px=max(length(dFdx(${bind})),length(dFdy(${bind})));rnCrease=rnFold(${bind});
  normal=rnBump(normal,vViewPosition,rnCrease*${fold.toFixed(2)}*(1.-smoothstep(.004,.02,px))+rnWeave(rnClothUV(${bind}),px,${weave.toFixed(1)}));}`);
 swap(shader,'fragmentShader','#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>'+CLOTH_LIGHT);
 swap(shader,'fragmentShader','#include <lights_physical_fragment>','#include <lights_physical_fragment>\nrnOpenCloth='+(baked?'vRainSurface.y*mix(.55,1.,vRainSurface.w)':open)+';rnOpenCloth*=mix(.86,1.04,smoothstep(0.,.0035,rnCrease));');
 if(indirect)swap(shader,'fragmentShader','#include <aomap_fragment>','#include <aomap_fragment>\n{float open=mix(.24,1.,rnOpenCloth);reflectedLight.indirectDiffuse*=pow(vec3(open),vec3(.92,1.,1.06));reflectedLight.indirectSpecular*=open;}');
}

/* ---- leather ------------------------------------------------------------------------------------ */
export function finishLeather(shader){
 swap(shader,'vertexShader','#include <common>','#include <common>\nvarying vec3 vRnHide;');swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvRnHide=position;');swap(shader,'vertexShader','#include <shadowmap_vertex>',offsetShadow(.10));
 swap(shader,'fragmentShader','#include <common>','#include <common>\nvarying vec3 vRnHide;float rnHideAway=1.,rnHideCrease=0.;\n'+RAIN_NOISE_GLSL);
 swap(shader,'fragmentShader','#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {vec3 p=vRnHide;rnHideAway=max(length(dFdx(p)),length(dFdy(p)));
  // Leather breaks across the ankle and over the toes, and is polished everywhere else.
  float ankle=exp(-pow((p.y-.125)/.045,2.)),toe=exp(-pow((p.z-.055)/.020,2.))*smoothstep(.10,.05,p.y);vec3 q=p+(vec3(rnNoise3(p*22.),rnNoise3(p*22.+9.),rnNoise3(p*22.+19.))-.5)*.016;
  float a=1.-abs(rnNoise3(vec3(q.x*14.,q.y*62.,q.z*15.))*2.-1.),b=1.-abs(rnNoise3(vec3(q.x*20.,q.y*18.,q.z*95.))*2.-1.);rnHideCrease=ankle*a*a+toe*b*b*.8;
  float worn=rnNoise3(p*38.)*.6+rnNoise3(p*110.)*.4;
  diffuseColor.rgb*=.90+.20*worn;diffuseColor.rgb*=1.-.22*rnHideCrease*smoothstep(.55,.9,rnHideCrease);diffuseColor.rgb*=mix(.62,1.,smoothstep(.012,.050,p.y));
  roughnessFactor=mix(.34,.52,smoothstep(.38,.72,worn))+.10*rnHideCrease;}`);
 swap(shader,'fragmentShader','#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float near=1.-smoothstep(.00025,.0009,rnHideAway),h=rnHideCrease*.0011*(1.-smoothstep(.004,.015,rnHideAway));if(near>0.){float g=rnNoise3(vRnHide*1350.)*.6+rnNoise3(vRnHide*620.)*.4;h+=g*.00012*near;}normal=rnBump(normal,vViewPosition,h);}`);
}

/* ---- helmet ------------------------------------------------------------------------------------- */
/* A riding helmet: a suede shell, a smooth centre panel with vents, piping down both sides of the panel and
   round the rim. All of it is measured in the helmet's own space, so one material does cap, edge and peak. */
export function finishHelmet(T,material,meta,sources={}){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey(),shape={value:new T.Vector4(meta.rx,meta.ry,meta.rz,0)},centre={value:new T.Vector3(meta.cx,meta.cy,meta.cz)};
 material.onBeforeCompile=shader=>{previous.call(material,shader);Object.assign(shader.uniforms,{uHatShape:shape,uHatCentre:centre});
  swap(shader,'vertexShader','#include <common>','#include <common>\nvarying vec3 vHat;');swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvHat=position;');swap(shader,'vertexShader','#include <shadowmap_vertex>',offsetShadow(.22));
  swap(shader,'fragmentShader','#include <common>','#include <common>\nvarying vec3 vHat;uniform vec4 uHatShape;uniform vec3 uHatCentre;float hatHeight=0.,hatAway=1.,hatUnder=0.,hatPanel=0.;\n'+(sources.rim||'')+RAIN_NOISE_GLSL);
  swap(shader,'fragmentShader','#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  {vec3 p=vHat-uHatCentre;hatAway=max(length(dFdx(p)),length(dFdy(p)));float th=atan(p.x,p.z),rim=rainHelmetRim(th,uHatCentre.y),up=vHat.y-rim,aa=max(hatAway,.0002);
   float reach=length(p.xz)-1./length(vec2(sin(th)/uHatShape.x,cos(th)/uHatShape.z)),peak=smoothstep(.0045,.0065,reach)*smoothstep(.012,.004,up);
   float width=mix(.020,.013,smoothstep(-.02,-uHatShape.z,p.z)),ax=abs(p.x),shell=(1.-peak)*smoothstep(.0045,.0058,up);
   hatPanel=shell*(1.-smoothstep(width-aa,width+aa,ax));float pipe=shell*(1.-smoothstep(.0009,.0017+aa,abs(ax-width-.0012)));
   // Five vents, front to back, along the middle of the panel.
   float turn=atan(p.y/uHatShape.y,p.z/uHatShape.z),slot=0.,lip=0.;for(int i=0;i<5;i++){float at=.60+float(i)*.46;vec2 d=vec2(max(abs(p.x)-.0060,0.),max(abs(turn-at)*.105-.0085,0.));float e=length(d);slot=max(slot,1.-smoothstep(.0022-aa,.0022+aa,e));lip=max(lip,1.-smoothstep(.0002,.0010+aa,abs(e-.0031)));}
   slot*=hatPanel;lip*=hatPanel;
   float band=smoothstep(.0062+aa,.0062-aa,abs(up-.0085))*(1.-peak)*(1.-hatPanel),stitch=band*smoothstep(.0006+aa,.0002,abs(up-.0085))*step(.42,fract(th*24.));
   vec3 dye=diffuseColor.rgb;float light=dot(dye,vec3(.2126,.7152,.0722));vec3 trim=mix(dye*2.6+.05,dye*.30,smoothstep(.10,.32,light));
   float nap=rnNoise3(vHat*70.)*.6+rnNoise3(vHat*210.)*.4;
   diffuseColor.rgb=dye*(.86+.28*nap);
   diffuseColor.rgb=mix(diffuseColor.rgb,dye*.62,hatPanel);diffuseColor.rgb=mix(diffuseColor.rgb,trim,clamp(pipe+stitch*.8,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),slot);
   vec3 out1=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix);hatUnder=peak*smoothstep(.10,-.35,out1.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.019,.018),hatUnder);
   roughnessFactor=mix(.86,.34,hatPanel);roughnessFactor=mix(roughnessFactor,.42,pipe);roughnessFactor=mix(roughnessFactor,.95,slot);
   hatHeight=pipe*.0011-slot*.0016+lip*.0004+stitch*.0003-hatPanel*.0004;
   float near=1.-smoothstep(.0002,.0008,hatAway);if(near>0.)hatHeight+=(1.-hatPanel)*(1.-pipe)*near*.00016*rnNoise3(vHat*1500.);}`);
  swap(shader,'fragmentShader','#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=rnBump(normal,vViewPosition,hatHeight*(1.-smoothstep(.0015,.006,hatAway)));');
  swap(shader,'fragmentShader','#include <aomap_fragment>',`#include <aomap_fragment>
  {float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.directDiffuse+=reflectedLight.directDiffuse*edge*(1.-hatPanel)*.55;reflectedLight.indirectDiffuse*=mix(1.+edge*.5*(1.-hatPanel),.34,hatUnder);reflectedLight.indirectSpecular*=mix(1.,.3,hatUnder);}`);
 };
 material.customProgramCacheKey=()=>key+'-rain-helmet112';material.needsUpdate=true;
}
export function finishWebbing(material){
 const key=material.customProgramCacheKey();
 material.onBeforeCompile=shader=>{
  swap(shader,'vertexShader','#include <common>','#include <common>\nvarying vec2 vWeb;');swap(shader,'vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvWeb=uv;');swap(shader,'vertexShader','#include <shadowmap_vertex>',offsetShadow(.22));
  swap(shader,'fragmentShader','#include <common>','#include <common>\nvarying vec2 vWeb;');
  swap(shader,'fragmentShader','#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  {vec2 g=vec2(vWeb.x*620.,vWeb.y*44.);float on=1.-smoothstep(.35,1.2,max(length(dFdx(g)),length(dFdy(g))));float rib=.5+.5*sin(g.x+step(0.,sin(g.y))*3.14159);
   diffuseColor.rgb*=mix(1.,.62+.76*rib,on);roughnessFactor=.80;}`);
 };
 material.customProgramCacheKey=()=>key+'-rain-webbing112';material.needsUpdate=true;
}

/* ---- bare arms ------------------------------------------------------------------------------------ */
/** Her skin passed from shoulder to arm, and from upper to lower arm, within four centimetres: with the arms down
    and the reins in hand the skin over the shoulder lay in hard folds, which is what the player sees from behind.
    Spread over more of the arm it bends round. Only the weights change, and only where skin shows: a sleeve is cut
    to the authored ones. bare: shoulder and elbow; short: the elbow below a short sleeve. */
export function spreadArmBends(T,geometry,names,jointX){
 const a=geometry.attributes,n=a.position.count,authored={skinIndex:a.skinIndex,skinWeight:a.skinWeight},set=()=>({skinIndex:new T.BufferAttribute(new Uint16Array(n*4),4),skinWeight:new T.BufferAttribute(new Float32Array(n*4),4)}),bare=set(),short=set(),ease=(lo,hi,x)=>{x=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return x*x*(3-2*x);};
 let changed=0;
 for(let i=0;i<n;i++){
  const w=new Map(),store=to=>{const list=[...w].filter(q=>q[1]>1e-4).sort((p,q)=>q[1]-p[1]).slice(0,4),sum=list.reduce((t,q)=>t+q[1],0);list.forEach(([b,v],k)=>{to.skinIndex.array[i*4+k]=b;to.skinWeight.array[i*4+k]=v/sum;});};
  for(let k=0;k<4;k++){const v=a.skinWeight.getComponent(i,k),b=a.skinIndex.getComponent(i,k);if(v>0)w.set(b,(w.get(b)||0)+v);}
  const x=a.position.getX(i),y=a.position.getY(i),out=Math.abs(x),side=x<0?'_r':'_l',U=names.indexOf('upperarm'+side),L=names.indexOf('lowerarm'+side),C=names.indexOf('clavicle'+side),upper=w.get(U)||0,lower=w.get(L)||0;
  if(y>1.3&&upper>0&&!lower&&out>.07&&out<jointX.shoulder+.15){
   store(short);   // The top of the shoulder only: the armpit folds where it did.
   const to=upper+(ease(-.075,.125,out-jointX.shoulder)-upper)*ease(-.03,.03,y-1.51),rest=1-upper;
   if(rest>.001){for(const[b,v]of w)if(b!==U)w.set(b,v*(1-to)/rest);}else w.set(C,1-to);w.set(U,to);changed++;store(bare);continue;
  }
  if(upper+lower>.9&&Math.abs(out-jointX.elbow)<.09){const to=(upper+lower)*ease(-.055,.055,out-jointX.elbow);w.set(L,to);w.set(U,upper+lower-to);changed++;}
  store(bare);store(short);
 }
 return{authored,bare,short,changed};
}

/* ---- wardrobe ----------------------------------------------------------------------------------- */
const finished=new WeakSet();
/** Give one wardrobe garment or boot its cloth or leather. Safe to call again: each material is done once. */
export function finishGarment(mesh,leather=false,waistShows=false){
 const list=Array.isArray(mesh.material)?mesh.material:[mesh.material];let done=0;
 for(const m of list){if(!m?.isMeshStandardMaterial||finished.has(m)||m.metalness>.4)continue;finished.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey(),knit=/Knit|Cardigan|Sweater/i.test(mesh.name),weave=knit?2:/Legs|Denim/i.test(mesh.name)?1:0,fold=/Legs/.test(mesh.name)?.60:/Body|Shell/.test(mesh.name)?.85:.18;
  // The breeches run up inside the top. Folded over a jump they came out through the small of the back, so
  // the part that is tucked in is drawn a little slimmer. Under a short polo the waistband shows, so it keeps its shape.
  const tuck=/Tailored_Legs/.test(mesh.name)?(waistShows?'.016*smoothstep(1.180,1.206,position.y)':'.020*smoothstep(.985,1.075,position.y)'):'';
  m.onBeforeCompile=shader=>{previous.call(m,shader);leather?finishLeather(shader):finishCloth(shader,{weave,fold,tuck});};
  m.customProgramCacheKey=()=>key+(leather?'-rain-leather112':'-rain-cloth112-'+weave+'-'+fold+(tuck?'-tuck'+(waistShows?'-shown':''):''));m.needsUpdate=true;done++;}
 return done;
}

/* ---- the other rider ----------------------------------------------------------------------------- */
/** The male rider keeps his own head, hair and shaders. He gets the same skin light, cloth, leather and
    helmet; there is no baked light for his mesh. Run before the world receiver adds its hooks. */
const LEGACY_RIM=`float rainHelmetRim(float th,float cy){float a=abs(th)/3.14159265;return a<.28?cy+.041-.028*(a/.28):a<.62?cy+.013-.053*((a-.28)/.34):cy-.040-.020*((a-.62)/.38);}\n`;
export function finishLegacyRider(T,rig){
 if(rig.kit?.body!=='m'||rig.finish112)return rig;
 for(const m of new Set([rig.body?.material,rig.face?.material]))if(m?.isMeshStandardMaterial){const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=shader=>{previous.call(m,shader);swap(shader,'fragmentShader',/totalDiffuse=mix\(totalDiffuse,rider98Pigment\*rider98Soft,([\d.]+)\);/,'totalDiffuse=mix(totalDiffuse,rider98Pigment*rider98Soft,.22);');swap(shader,'fragmentShader','#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+SKIN_LIGHT);};
  m.customProgramCacheKey=()=>key+'-skin112';m.needsUpdate=true;}
 const dress=()=>{for(const m of rig.outfit?.meshes||[])finishGarment(m,false,!!rig.connectedWardrobe?.polo99Selected);for(const m of rig.boots||[])finishGarment(m,true);};
 const outfit=rig.setOutfit;rig.setOutfit=(...args)=>{const result=outfit.apply(rig,args);dress();return result;};dress();
 const hat=rig.kit.helmetGeo,cap=rig.helmet?.children.find(m=>m.geometry===hat?.shell)?.material;if(cap)finishHelmet(T,cap,hat,{rim:LEGACY_RIM});
 rig.finish112={source:'shared rider finish'};return rig;
}
