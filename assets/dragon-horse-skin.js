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
 emberdrake:{main:'#6a280b',dark:'#151011',accent:'#a86a3c',web:'#b04a0c',glow:'#ff7c1c',horn:'#8f8272',root:'#191313',eye:'#f08a1c',mouth:'#4a1714'},
 verdant:{main:'#1b4d40',dark:'#0b1817',accent:'#94885a',web:'#4c5a1c',glow:'#a3b040',horn:'#a08c68',root:'#241c13',eye:'#d9bb3e',mouth:'#3d2524'},
 frostdrake:{main:'#7f949f',dark:'#4b6472',accent:'#c3d3da',web:'#3c7596',glow:'#7fd4ff',horn:'#c3d6de',root:'#3f5c6a',eye:'#6fd0f4',mouth:'#39323f'},
});
const PARS=`uniform vec3 dhMain,dhDark,dhAccent,dhWeb,dhGlow,dhHorn,dhRoot,dhMouth;uniform sampler2D dhMask,dhVeins;uniform float dhTime,dhHeat,dhFold,dhFrost;varying vec4 vDh;varying vec3 vDhRest;
`+NOISE+`float dhKeep(vec3 q){vec3 w=fwidth(q);return 1.0-smoothstep(.07,.24,max(w.x,max(w.y,w.z)));}                       // grain is left out before a grain is smaller than a few dots
float dhG(vec3 q){return mix(.5,dhN(q),dhKeep(q));}
vec3 dhBump(vec3 n,float h,float fd){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1)*fd;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
`;
const COLOUR=`
 float dhK=floor(vDh.x+.5),dhRough=.5,dhMetal=0.0,dhHigh=0.0,dhThin=0.0,dhAo=1.0,dhEdge=1.0;vec3 dhC,dhLight=vec3(0.0);
 vec3 dhQ=vDhRest;                                                           // resting place in metres
 // How much skin one dot of the screen covers: grain finer than that is left out, or it would sparkle.
 float dhPx=length(fwidth(vViewPosition)),dhFine=1.0-smoothstep(.0005,.0016,dhPx),dhMid=1.0-smoothstep(.0018,.0060,dhPx);
 if(dhK<.5){                                                                 // scales
  float zone=vDh.y,hoof=smoothstep(.35,.65,vDh.z);dhAo=mix(.34,1.0,vDh.w);
  vec3 m=texture2D(dhMask,vNormalMapUv).rgb;dhEdge=texture2D(normalMap,vNormalMapUv).b;float tone=m.r;
  float patch_=dhN(dhQ*4.6)*.62+dhN(dhQ*12.0)*.38,z2=clamp(zone*1.06-.10+(tone-.5)*.55+(patch_-.5)*1.05,0.0,1.0);
  // On a pale hide neighbouring scales differ less and the gaps are deep colour, not black, or it would look like mosaic.
  float pale=smoothstep(.10,.28,dot(dhMain,vec3(.3333)));
  vec3 hide=mix(dhDark,dhMain,smoothstep(.12,.95,z2))*mix(mix(.55,.80,pale),mix(1.50,1.20,pale),tone*tone*.6+tone*.4);
  // The free end of a scale is worn: a thin warmer lip, brightest where the hide shows its main colour.
  float lip=smoothstep(.02,.20,dhEdge)*(1.0-smoothstep(.24,.56,dhEdge))*smoothstep(.45,.92,m.g);
  hide=mix(hide,mix(hide*2.0,dhAccent*.55,.55),lip*(.16+.42*z2));
  hide=mix(mix(hide*.07,dhDark*.42,pale),hide,smoothstep(.0,mix(.26,.20,pale),dhEdge));
  dhRough=mix(.82,mix(.36,.50,tone),smoothstep(.06,.55,dhEdge));
  // A little of the fire inside shows in the gaps of the chest and throat while it breathes.
  dhLight=dhGlow*(1.0-smoothstep(.0,.16,dhEdge))*zone*dhHeat*.30*smoothstep(1.85,2.25,dhQ.z);
  // Hooves: horn in the accent colour with rings of growth.
  float ring=dhQ.y*260.0+dhN(vec3(dhQ.xz*22.0,1.0))*2.4,worn=dhG(vec3(dhQ.x*190.0,dhQ.y*14.0,dhQ.z*190.0));
  vec3 horny=dhAccent*mix(.40,.95,smoothstep(.0,.085,dhQ.y))*(.80+.26*worn)*(.93+.07*sin(ring));
  dhC=mix(hide,horny,hoof);dhRough=mix(dhRough,.34+.12*worn,hoof);dhHigh=(sin(ring)*.00028+worn*.0004)*hoof*dhMid;dhEdge=mix(dhEdge,1.0,hoof);dhMetal=.18*hoof;
 }else if(dhK<1.5){                                                          // horn
  float t=vDh.y,a=vDh.z*6.2832,grain=dhG(vec3(cos(a)*3.0,sin(a)*3.0,t*6.0+vDh.w*9.0)),fine=dhG(vec3(cos(a)*11.0,sin(a)*11.0,t*14.0)),fibre=dhG(vec3(cos(a)*30.0,sin(a)*30.0,t*7.0+vDh.w*5.0)),flaw=dhG(vec3(cos(a)*5.0,sin(a)*5.0,t*46.0));
  dhC=mix(dhRoot,dhHorn,smoothstep(.22,1.0,t+(grain-.5)*.30))*(.60+.40*grain+.16*fine)*(.62+.62*fibre)*(.84+.30*flaw);
  dhC*=mix(.50,1.0,smoothstep(.0,.05,t));dhRough=mix(.54,.38,t)+.12*fine+.10*(1.0-fibre);dhHigh=fine*.0004+grain*.0009+fibre*.00055+flaw*.00045;dhAo=mix(.45,1.0,smoothstep(.0,.10,t));
 }else if(dhK<2.5||dhK>4.5&&dhK<5.5){                                        // plates and the shields of the coronet
  float t=vDh.y,s=vDh.z*2.0-1.0,bow=t+.10*s*s,own=fract(vDh.w*7.31);
  float broad=dhN(vec3(s*2.2+own*31.0,t*2.6,own*7.0)),pit=dhG(vec3(s*17.0,t*13.0,own*11.0)),scratch=dhG(vec3(s*60.0,t*9.0,own*17.0)),ring=bow*15.0+broad*2.2;
  float lip=smoothstep(.76,.95,t),side=smoothstep(.62,1.0,abs(s)),keel=exp(-s*s*38.0);
  dhC=dhAccent*mix(.16,1.0,smoothstep(.02,.66,t))*(.62+.58*broad)*mix(.90,1.0,pit)*mix(1.0,.50,side)*mix(.78,1.16,own)*(.965+.035*sin(ring));
  dhC=mix(dhC,dhDark*2.2+dhAccent*.12,smoothstep(.62,.30,t)*.35);dhC=mix(dhC,dhAccent*1.55+.02,lip*(.35+.45*broad)*(1.0-side*.6));
  dhRough=mix(.46,.29,max(lip,keel*.6))+.10*pit+.08*scratch;dhMetal=.62;dhHigh=sin(ring)*.00018*dhMid+pit*.0007+broad*.0016+scratch*.00010;dhAo=mix(.20,1.0,smoothstep(.0,.36,t));
  dhLight=dhGlow*(1.0-smoothstep(.0,.26,t))*dhHeat*1.6;                      // fire below shows between them
 }else if(dhK<3.5){                                                          // skin between bones
  float t=vDh.y,s=vDh.z,ed=min(s,1.0-s)*2.0;vec3 v=texture2D(dhVeins,vec2(s,t*.98+.01)).rgb;float vein=v.g*(1.0-.55*t)*mix(.35,1.0,dhMid);
  float blotch=dhN(vec3(s*4.0,t*6.0,vDh.w*23.0)),fleck=dhG(vec3(s*9.0,t*13.0,vDh.w*41.0)),body=smoothstep(.0,.85,ed+(blotch-.5)*.35),far=smoothstep(.03,.85,t+(blotch-.5)*.2);
  dhThin=body*mix(.22,1.0,far)*(1.0-.65*vein)*(.72+.45*fleck);
  // Leather: near the bones it is as dark as the hide, in the middle the ember colour comes through.
  dhC=mix(dhDark*1.25,dhWeb,mix(.05,1.0,body)*mix(.25,1.0,far))*(.62+.46*blotch+.26*fleck)*(1.0-.55*vein);
  dhC=mix(dhC,dhGlow*.60*(1.0-.5*vein),dhThin*dhThin*.62);                   // thinnest skin, warmest colour
  float hem=smoothstep(.95,.985,t);dhC=mix(dhC,dhDark*1.5+dhAccent*.10,hem*.85);dhThin*=1.0-hem*.8;
  dhRough=.56+.12*v.b-.12*vein;float fine=dhKeep(vec3(s*40.0,t*40.0,0.0));dhHigh=v.r*.0013*fine+fleck*.0010+dhFold*sin(s*18.85+blotch*1.2)*.0022*smoothstep(.10,.5,t)*dhKeep(vec3(s*6.0));dhAo=mix(.45,1.0,far*body);
  dhLight=dhGlow*dhThin*dhThin*(.36+.030*sin(dhTime*1.3+t*4.0+vDh.w*6.0)+.30*dhHeat);
 }else if(dhK<4.5){                                                          // spines and rays: dark at the root, the accent at the point
  float t=vDh.y,a=vDh.z*6.2832,grain=dhG(vec3(cos(a)*2.0,sin(a)*2.0,t*7.0+vDh.w*13.0));
  dhC=mix(dhDark*1.35,dhAccent,smoothstep(.56,1.06,t+(grain-.5)*.30))*(.72+.45*grain);dhRough=.44-.12*t;dhHigh=grain*.0006;dhAo=mix(.5,1.0,smoothstep(.0,.25,t));dhMetal=.25*t;
 }else{                                                                      // inside the mouth
  float wet=dhG(dhQ*60.0);dhC=dhMouth*(.6+.7*wet);dhRough=.26;dhHigh=wet*.0006;dhAo=.55;dhLight=dhGlow*dhHeat*.9;
 }
 diffuseColor.rgb=dhC;`;
function wire(shader,uniforms,skinned){
 Object.assign(shader.uniforms,uniforms);
 shader.vertexShader='attribute vec4 dhPart;varying vec4 vDh;varying vec3 vDhRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vDh=vec4(dhPart.x,dhPart.yzw/255.0);vDhRest=position${skinned?'*.01':''};`);
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+PARS)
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
  float px=dhDots;if(px<.55)normal=dhBump(normal,(dhN(vec3(vNormalMapUv*2200.0,3.0))*.00012+dhN(vec3(vNormalMapUv*800.0,7.0))*.00026)*(1.0-smoothstep(.20,.50,px)),faceDirection);
 }else
#endif
 normal=dhBump(normal,dhHigh,faceDirection);
 // A smoothed surface seen from behind its own horizon would mirror the sky.
 {vec3 toEye=normalize(vViewPosition);float facing=dot(normal,toEye);if(facing<.08)normal=normalize(normal+toEye*(.08-facing));}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=dhLight;')
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n if(dhK>2.5&&dhK<3.5){material.specularColor*=.55;material.specularF90=.16;}')   // leather does not mirror the sky at a flat angle
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
 reflectedLight.indirectDiffuse*=dhAo;reflectedLight.indirectSpecular*=dhAo*mix(.25,1.0,dhEdge);reflectedLight.directSpecular*=mix(.35,1.0,dhEdge);
 if(dhK>2.5&&dhK<3.5){reflectedLight.indirectSpecular*=.35;reflectedLight.directSpecular*=.55;}`)
  .replace('#include <opaque_fragment>',`
 #if NUM_DIR_LIGHTS > 0
 if(dhThin>0.0){float through=max(0.0,-dot(normal,directionalLights[0].direction));                // the sun behind the skin
  outgoingLight+=mix(dhWeb,dhGlow,.55)*directionalLights[0].color*pow(through,.75)*dhThin*.115;}
 #endif
#include <opaque_fragment>`);
}
/* pictures: {relief, mask, web}. Returns the two materials and their shared colours. */
export function createDragonHide(THREE,{palette,pictures,name='DragonHide'}={}){
 const u={dhTime:{value:0},dhBlink:{value:0},dhHeat:{value:0},dhFold:{value:1},dhFrost:{value:0},dhMask:{value:pictures.mask},dhVeins:{value:pictures.web}};
 for(const k of ['Main','Dark','Accent','Web','Glow','Horn','Root','Mouth'])u['dh'+k]={value:new THREE.Color()};
 const make=(label,skinned)=>{const m=new THREE.MeshStandardMaterial({name:name+label,color:0xffffff,roughness:.5,metalness:0,normalMap:pictures.relief,envMapIntensity:.85});m.normalScale.set(1.15,1.15);m.onBeforeCompile=s=>wire(s,u,skinned);m.customProgramCacheKey=()=>'dragon-hide-8-'+skinned;return m;};
 const hide=make('Body',true),wing=make('Wing',false);
 const eyeLight={value:new THREE.Color()},eye=new THREE.MeshPhysicalMaterial({name:name+'Eye',color:0xffffff,roughness:.14,metalness:0,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.42});
 eye.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{deIris:eyeLight,deHeat:u.dhHeat,deBlink:u.dhBlink,deMain:u.dhMain,deDark:u.dhDark});
  shader.vertexShader='attribute vec4 dhLook;varying vec3 vLook;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=dhLook.xyz*1.5;');
  shader.fragmentShader='uniform vec3 deIris,deMain,deDark;uniform float deHeat,deBlink;varying vec3 vLook;\n'+NOISE+shader.fragmentShader.replace('#include <map_fragment>',`
 vec2 q=vLook.xy;float front=smoothstep(.0,.25,vLook.z),r=length(q),a=atan(q.y,q.x);
 float fib=.42+.42*dhN(vec3(cos(a)*8.0,sin(a)*8.0,r*5.0))+.22*dhN(vec3(cos(a)*23.0,sin(a)*23.0,r*3.0));
 vec3 iris=mix(deIris*.90,deIris*vec3(.34,.16,.12),smoothstep(.16,.62,r))*fib;iris=mix(iris,vec3(.010,.007,.006),smoothstep(.62,.80,r));
 float slit=1.0-smoothstep(.05,.085,abs(q.x)/(sqrt(max(.0,1.0-pow(abs(q.y)/.62,2.0)))+.02));iris=mix(iris,vec3(.0015),slit*step(abs(q.y),.62));
 vec3 glowing=iris*front*(1.0-slit)*(1.0-smoothstep(.55,.80,r));diffuseColor.rgb=mix(vec3(.010,.007,.006),iris,front);
 // A lid of fine scales closes over the ball from above and, a little, from below. It needs no joints, so any horse can blink it.
 float seam=-.22+.10*q.x*q.x,up=q.y-mix(1.35,seam,deBlink),down=mix(-1.35,seam,deBlink)-q.y,lid=deBlink<.004?0.0:smoothstep(-.02,.02,max(up,down));
 float rows=q.y*9.0+3.0*q.x*q.x,cellx=q.x*9.0+.5*mod(floor(rows),2.0),grain=.55+.45*smoothstep(.0,.35,1.0-length(vec2(fract(cellx)-.5,fract(rows)-.6)*vec2(1.5,1.2)));
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(deDark*1.5,deMain,.10)*grain*mix(.35,1.0,smoothstep(.0,.16,max(up,down))),lid);glowing*=1.0-lid;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.52,lid);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.clearcoat*=1.0-lid*.9;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=glowing*(.16+.9*deHeat);');
 };
 eye.customProgramCacheKey=()=>'dragon-horse-eye-5';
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
