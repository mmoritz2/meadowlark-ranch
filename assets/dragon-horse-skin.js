/* What a horse-shaped dragon is made of: overlapping scales, ringed horn, copper plates, glowing wing skin, wet eyes.
 *
 * One material dresses the body and everything that grows on it, a second one the wings. Each vertex says what it is
 * (dhPart.x) and where on it it lies. The scales come from two pictures (tools/dragon-look draws them): which way the
 * surface leans, how far a dot is from the edge of its scale, and a tone of its own for every scale. Horn, plates and
 * skin are worked out here, so they stay sharp however near the camera comes. */
const NOISE=`float dhH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float dhN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(dhH(i),dhH(i+vec3(1,0,0)),f.x),mix(dhH(i+vec3(0,1,0)),dhH(i+vec3(1,1,0)),f.x),f.y),mix(mix(dhH(i+vec3(0,0,1)),dhH(i+vec3(1,0,1)),f.x),mix(dhH(i+vec3(0,1,1)),dhH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* Our own colours. main: flanks and neck; dark: back, legs, hands; accent: plates, hooves and the tips of spines;
   web: skin of wings, crest and fan; glow: the light that comes through it; horn/root: tips and roots of the horns. */
export const DRAGON_HORSE_PALETTES=Object.freeze({
 emberdrake:{main:'#5c1613',dark:'#17100f',accent:'#a45f2c',web:'#9a3b10',glow:'#ff5312',horn:'#8d8172',root:'#1d1513',eye:'#ffa42e',mouth:'#4a1714'},
 verdant:{main:'#215c4c',dark:'#0c1c1a',accent:'#8f8c63',web:'#5a7f38',glow:'#a4d84e',horn:'#93805f',root:'#241c13',eye:'#d9bb3e',mouth:'#3d2524'},
 frostdrake:{main:'#7596ae',dark:'#263b4a',accent:'#c3d3da',web:'#4f8db4',glow:'#7fd4ff',horn:'#c3d6de',root:'#3f5c6a',eye:'#74d2f4',mouth:'#39323f'},
});
const PARS=`uniform vec3 dhMain,dhDark,dhAccent,dhWeb,dhGlow,dhHorn,dhRoot,dhMouth;uniform sampler2D dhMask,dhVeins;uniform float dhTime,dhHeat,dhFold,dhFrost;varying vec4 vDh;varying vec3 vDhRest;
`+NOISE+`vec3 dhBump(vec3 n,float h,float fd){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1)*fd;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
`;
const COLOUR=`
 float dhK=floor(vDh.x+.5),dhRough=.5,dhMetal=0.0,dhHigh=0.0,dhThin=0.0,dhAo=1.0,dhEdge=1.0;vec3 dhC,dhLight=vec3(0.0);
 vec3 dhQ=vDhRest;                                                           // resting place in metres
 float dhNear=1.0-smoothstep(3.0,9.0,length(vViewPosition));
 if(dhK<.5){                                                                 // scales
  float zone=vDh.y,hoof=smoothstep(.35,.65,vDh.z);dhAo=mix(.38,1.0,vDh.w);
  vec3 m=texture2D(dhMask,vNormalMapUv).rgb;dhEdge=texture2D(normalMap,vNormalMapUv).b;float tone=m.r;
  float patch_=dhN(dhQ*5.2)*.62+dhN(dhQ*13.0)*.38,z2=clamp(zone+(tone-.5)*.42+(patch_-.5)*.85,0.0,1.0);
  vec3 hide=mix(dhDark,dhMain,smoothstep(.10,.92,z2))*mix(.62,1.42,tone);
  // The free end of a scale is worn: a thin warmer lip, brightest where the hide shows its main colour.
  float lip=smoothstep(.02,.20,dhEdge)*(1.0-smoothstep(.24,.56,dhEdge))*smoothstep(.45,.92,m.g);
  hide=mix(hide,mix(hide*1.9,dhAccent*.62,.50),lip*(.22+.40*zone));
  hide*=mix(.09,1.0,smoothstep(.0,.24,dhEdge));
  dhRough=mix(.80,mix(.40,.50,tone),smoothstep(.06,.55,dhEdge));
  // Hooves: horn in the accent colour with rings of growth.
  float ring=dhQ.y*260.0+dhN(vec3(dhQ.xz*22.0,1.0))*2.4,worn=dhN(vec3(dhQ.x*190.0,dhQ.y*14.0,dhQ.z*190.0));
  vec3 horny=dhAccent*mix(.42,1.0,smoothstep(.0,.085,dhQ.y))*(.80+.26*worn)*(.93+.07*sin(ring));
  dhC=mix(hide,horny,hoof);dhRough=mix(dhRough,.36+.12*worn,hoof);dhHigh=(sin(ring)*.00028+worn*.0004)*hoof;dhEdge=mix(dhEdge,1.0,hoof);dhMetal=.10*hoof;
 }else if(dhK<1.5){                                                          // horn
  float t=vDh.y,a=vDh.z*6.2832,grain=dhN(vec3(cos(a)*7.0,sin(a)*7.0,t*5.0+vDh.w*9.0)),fine=dhN(vec3(cos(a)*24.0,sin(a)*24.0,t*9.0));
  dhC=mix(dhRoot,dhHorn,smoothstep(.10,.98,t+(grain-.5)*.30))*(.66+.40*grain+.16*fine);
  dhC*=mix(.50,1.0,smoothstep(.0,.05,t));dhRough=mix(.52,.30,t)+.10*fine;dhHigh=fine*.0006+grain*.0008;dhAo=mix(.45,1.0,smoothstep(.0,.10,t));
 }else if(dhK<2.5||dhK>4.5&&dhK<5.5){                                        // plates and the shields of the coronet
  float t=vDh.y,s=vDh.z*2.0-1.0,bow=t+.10*s*s,rib=bow*46.0+dhN(vec3(s*3.0,t*4.0,vDh.w*19.0))*3.0;
  float scuff=dhN(vec3(s*9.0+vDh.w*31.0,t*24.0,vDh.w*7.0)),fine=dhN(vec3(s*40.0,t*90.0,vDh.w*11.0)),lip=smoothstep(.80,.97,t);
  dhC=dhAccent*mix(.30,1.0,smoothstep(.0,.62,t))*(.70+.44*scuff)*(.94+.06*sin(rib))*mix(1.0,.72,smoothstep(.55,1.0,abs(s)))*mix(.80,1.18,fract(vDh.w*7.31));
  dhC=mix(dhC,dhAccent*1.45,lip*(.25+.35*scuff));dhRough=mix(.50,.30,lip)+.14*scuff;dhMetal=.32;dhHigh=sin(rib)*.00026+scuff*.0007+fine*.0002;dhAo=mix(.25,1.0,smoothstep(.0,.34,t));
  dhLight=dhGlow*(1.0-smoothstep(.0,.20,t))*dhHeat*1.4;                       // fire below shows between them
 }else if(dhK<3.5){                                                          // skin between bones
  float t=vDh.y,s=vDh.z,ed=min(s,1.0-s)*2.0;vec3 v=texture2D(dhVeins,vec2(s,t*.98+.01)).rgb;float vein=v.g*(1.0-.55*t);
  float body=smoothstep(.0,.62,ed),far=smoothstep(.04,.80,t),blotch=dhN(vec3(s*5.0,t*7.0,vDh.w*23.0));
  dhThin=body*mix(.25,1.0,far)*(1.0-.62*vein);
  dhC=mix(dhDark*1.5,dhWeb,mix(.12,1.0,body)*mix(.30,1.0,far))*(.70+.55*blotch)*(1.0-.52*vein);
  float hem=smoothstep(.955,.985,t);dhC=mix(dhC,dhDark*1.6+dhAccent*.12,hem*.8);dhThin*=1.0-hem*.7;
  dhRough=.50+.16*v.b-.10*vein;dhHigh=(v.r*.0017+v.b*.0004)*mix(.4,1.0,dhNear)+dhFold*sin(s*18.85+blotch*1.2)*.0022*smoothstep(.10,.5,t);dhAo=mix(.55,1.0,far);
  dhLight=dhGlow*dhThin*(.045+.030*sin(dhTime*1.3+t*4.0+vDh.w*6.0)+.20*dhHeat);
 }else if(dhK<4.5){                                                          // spines and rays: dark at the root, the accent at the point
  float t=vDh.y,a=vDh.z*6.2832,grain=dhN(vec3(cos(a)*6.0,sin(a)*6.0,t*7.0+vDh.w*13.0));
  dhC=mix(dhDark*1.25,dhAccent,smoothstep(.30,1.0,t+(grain-.5)*.35))*(.72+.45*grain);dhRough=.46-.14*t;dhHigh=grain*.0006;dhAo=mix(.5,1.0,smoothstep(.0,.25,t));dhMetal=.12*t;
 }else{                                                                      // inside the mouth
  float wet=dhN(dhQ*60.0);dhC=dhMouth*(.6+.7*wet);dhRough=.26;dhHigh=wet*.0006;dhAo=.55;dhLight=dhGlow*dhHeat*.9;
 }
 // Hoar frost lies on the upper sides of an ice dragon.
 diffuseColor.rgb=dhC;`;
function wire(shader,uniforms,skinned){
 Object.assign(shader.uniforms,uniforms);
 shader.vertexShader='attribute vec4 dhPart;varying vec4 vDh;varying vec3 vDhRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vDh=vec4(dhPart.x,dhPart.yzw/255.0);vDhRest=position${skinned?'*.01':''};`);
 shader.fragmentShader=PARS+shader.fragmentShader
  .replace('#include <map_fragment>',COLOUR)
  .replace('#include <roughnessmap_fragment>',`float dhDots=max(length(dFdx(vNormalMapUv)),length(dFdy(vNormalMapUv)))*2048.0,dhFar=dhK<.5?smoothstep(1.6,9.0,dhDots):0.0;
 float roughnessFactor=clamp(dhRough+.14*dhFar,.05,1.0);`)
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=dhMetal;')
  .replace('#include <normal_fragment_maps>',`
#ifdef USE_NORMALMAP_TANGENTSPACE
 if(dhK<.5&&vDh.z<.6){
  vec2 lean=(texture2D(normalMap,vNormalMapUv).xy*2.0-1.0)*normalScale*(1.0-.45*dhFar);
  normal=normalize(tbn*vec3(lean,sqrt(max(.05,1.0-min(.95,dot(lean,lean))))));
  // Close to the eye a scale is not glass: fine lines of growth and old scratches.
  float px=dhDots;if(px<.55)normal=dhBump(normal,(dhN(vec3(vNormalMapUv*vec2(2600.0,2600.0),3.0))*.00016+dhN(vec3(vNormalMapUv*900.0,7.0))*.00030)*(1.0-smoothstep(.25,.55,px)),faceDirection);
 }else
#endif
 normal=dhBump(normal,dhHigh,faceDirection);
 // A smoothed surface seen from behind its own horizon would mirror the sky.
 {vec3 toEye=normalize(vViewPosition);float facing=dot(normal,toEye);if(facing<.08)normal=normalize(normal+toEye*(.08-facing));}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=dhLight;')
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
 reflectedLight.indirectDiffuse*=dhAo;reflectedLight.indirectSpecular*=dhAo*mix(.25,1.0,dhEdge);reflectedLight.directSpecular*=mix(.35,1.0,dhEdge);`)
  .replace('#include <opaque_fragment>',`
 #if NUM_DIR_LIGHTS > 0
 if(dhThin>0.0){float through=max(0.0,-dot(normal,directionalLights[0].direction));                // the sun behind the skin
  outgoingLight+=mix(dhWeb,dhGlow,.55)*directionalLights[0].color*pow(through,.75)*dhThin*.115;}
 #endif
#include <opaque_fragment>`);
}
/* pictures: {relief, mask, web}. Returns the two materials and their shared colours. */
export function createDragonHide(THREE,{palette,pictures,name='DragonHide'}={}){
 const u={dhTime:{value:0},dhHeat:{value:0},dhFold:{value:1},dhFrost:{value:0},dhMask:{value:pictures.mask},dhVeins:{value:pictures.web}};
 for(const k of ['Main','Dark','Accent','Web','Glow','Horn','Root','Mouth'])u['dh'+k]={value:new THREE.Color()};
 const make=(label,skinned)=>{const m=new THREE.MeshStandardMaterial({name:name+label,color:0xffffff,roughness:.5,metalness:0,normalMap:pictures.relief,envMapIntensity:.85});m.normalScale.set(1.15,1.15);m.onBeforeCompile=s=>wire(s,u,skinned);m.customProgramCacheKey=()=>'dragon-hide-1-'+skinned;return m;};
 const hide=make('Body',true),wing=make('Wing',false);
 const eyeLight={value:new THREE.Color()},eye=new THREE.MeshPhysicalMaterial({name:name+'Eye',color:0xffffff,roughness:.14,metalness:0,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.8});
 eye.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{deIris:eyeLight,deHeat:u.dhHeat});
  shader.vertexShader='attribute vec4 dhLook;varying vec3 vLook;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=dhLook.xyz*1.5;');
  shader.fragmentShader='uniform vec3 deIris;uniform float deHeat;varying vec3 vLook;\n'+NOISE+shader.fragmentShader.replace('#include <map_fragment>',`
 vec2 q=vLook.xy;float front=smoothstep(.0,.25,vLook.z),r=length(q),a=atan(q.y,q.x);
 float fib=.50+.55*dhN(vec3(cos(a)*8.0,sin(a)*8.0,r*5.0))+.35*dhN(vec3(cos(a)*27.0,sin(a)*27.0,r*3.0));
 vec3 iris=mix(deIris*1.15,deIris*.26,smoothstep(.10,.78,r))*fib;iris=mix(iris,vec3(.010,.007,.006),smoothstep(.74,.90,r));
 float slit=1.0-smoothstep(.05,.085,abs(q.x)/(sqrt(max(.0,1.0-pow(abs(q.y)/.62,2.0)))+.02));iris=mix(iris,vec3(.0015),slit*step(abs(q.y),.62));
 vec3 glowing=iris*front*(1.0-slit)*(1.0-smoothstep(.55,.80,r));diffuseColor.rgb=mix(vec3(.010,.007,.006),iris,front);`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=glowing*(.10+.5*deHeat);');
 };
 eye.customProgramCacheKey=()=>'dragon-horse-eye-1';
 const c=new THREE.Color(),hsl={};
 function tint(p=palette,custom={}){
  for(const k of ['main','dark','accent','web','glow','horn','root','mouth'])u['dh'+k[0].toUpperCase()+k.slice(1)].value.set(p[k]);eyeLight.value.set(p.eye);
  // A colour chosen by the player: the body gives the scales, the mane the plates, crest and wings.
  if(custom.body){c.set(custom.body);u.dhMain.value.copy(c);c.getHSL(hsl);u.dhDark.value.setHSL(hsl.h,hsl.s*.55,Math.min(.11,hsl.l*.26));}
  if(custom.accent){c.set(custom.accent);u.dhAccent.value.copy(c);c.getHSL(hsl);u.dhWeb.value.setHSL(hsl.h,Math.min(1,hsl.s*1.1),hsl.l*.62);u.dhGlow.value.setHSL(hsl.h,Math.min(1,hsl.s*1.3+.1),Math.min(.62,hsl.l+.12));}
 }
 tint();
 return {hide,wing,eye,uniforms:u,tint,materials:[hide,wing,eye],dispose(){for(const m of [hide,wing,eye])m.dispose();}};
}
