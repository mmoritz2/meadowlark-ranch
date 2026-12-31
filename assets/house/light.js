/* The light in a room. By day it comes in at the windows: the sun itself falls through them with the game's own shadows, and the sky
   in each window lights every surface that sees it, as strongly as the window is large and near (worked out in the picture for each
   dot, for up to six windows). After dark the lamps and the fire do it, up to six of them. What is thrown back from walls and floor
   comes from a small picture of the room itself. Only the room's own surfaces know this; the rider is lit by the three lamp places
   of the game, lent to the nearest windows by day and to the nearest lamps by night. */
export const WINDOWS=6,LAMPS=6;
export function createLight({T,at}){
 const v4=n=>Array.from({length:n},()=>new T.Vector4()),v3=n=>Array.from({length:n},()=>new T.Vector3()),col=n=>Array.from({length:n},()=>new T.Color(0,0,0));
 const U={hsAt:{value:new T.Vector3(...at)},hsWin:{value:v4(WINDOWS)},hsWinN:{value:v3(WINDOWS)},hsSky:{value:new T.Color()},hsLamp:{value:v4(LAMPS)},hsLampC:{value:col(LAMPS)},hsPatch:{value:v4(2)},hsPatchC:{value:col(2)},hsRoom:{value:new T.Vector3(4.8,2.86,3.2)},hsBack:{value:1}};
 const HEAD=`
uniform vec3 hsAt,hsRoom,hsSky;uniform vec4 hsWin[${WINDOWS}],hsLamp[${LAMPS}],hsPatch[2];uniform vec3 hsWinN[${WINDOWS}],hsLampC[${LAMPS}],hsPatchC[2];uniform float hsBack;varying vec3 vHs;
/* the sky in the windows, and the sunny patch on the floor that shines back */
vec3 hsDay(vec3 p,vec3 n){float w=0.;for(int i=0;i<${WINDOWS};i++){vec3 d=hsWin[i].xyz-p;float r=dot(d,d);d*=inversesqrt(r+1e-4);float a=hsWin[i].w;w+=a*max(0.,dot(n,d)*.78+.22)*max(0.,-dot(d,hsWinN[i])*.92+.08)/(3.1416*r+a*.9);}
 vec3 c=hsSky*w;for(int i=0;i<2;i++){vec3 d=hsPatch[i].xyz-p;float r=dot(d,d);d*=inversesqrt(r+1e-4);c+=hsPatchC[i]*max(0.,dot(n,d)*.8+.2)*hsPatch[i].w/(3.1416*r+hsPatch[i].w*1.6);}return c;}
/* corners see less of the room */
float hsCorner(vec3 p,vec3 n){float k=1.;vec3 a=hsRoom-abs(p-vec3(0.,hsRoom.y*.5,0.))*vec3(1.,1.,1.);a.y=min(p.y,hsRoom.y-p.y);vec3 s=1.-abs(n),e=mix(vec3(1.),smoothstep(vec3(.03),vec3(.10),a),abs(n.y));s*=vec3(e.x,1.,e.z);k*=1.-.30*s.x*exp(-max(a.x,0.)*3.6);k*=1.-.30*s.z*exp(-max(a.z,0.)*3.6);k*=1.-.34*s.y*exp(-max(a.y,0.)*3.6);return k;}
`;
 const LAMP=`
#if defined( RE_Direct )
{vec3 hsN=inverseTransformDirection(normal,viewMatrix);IncidentLight hsL;for(int i=0;i<${LAMPS};i++){if(hsLamp[i].w<.05)continue;vec3 d=hsLamp[i].xyz-vHs;float r=length(d);if(r>hsLamp[i].w)continue;float f=1.-pow(r/hsLamp[i].w,4.);hsL.direction=normalize((viewMatrix*vec4(d,0.)).xyz);hsL.color=hsLampC[i]*f*f/(r*r+.10);hsL.visible=true;RE_Direct(hsL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
#endif
`;
 let begin='';const chunk=()=>begin||=T.ShaderChunk.lights_fragment_begin.replace(/NUM_POINT_LIGHTS/g,'0');
 /** give a material the light of this room; a second time changes nothing */
 function lit(m,{thin=0}={}){if(!m||m.userData.hsLit)return m;m.userData.hsLit=true;const before=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=function(s,r){before?.call(this,s,r);Object.assign(s.uniforms,U);
   s.vertexShader='uniform vec3 hsAt;varying vec3 vHs;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvHs=(modelMatrix*vec4(transformed,1.)).xyz-hsAt;');
   s.fragmentShader=HEAD+s.fragmentShader.replace('#include <lights_fragment_begin>',chunk()+LAMP).replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
#if defined( RE_IndirectDiffuse )
{vec3 hsN=inverseTransformDirection(normal,viewMatrix);float hsK=hsCorner(vHs,hsN);irradiance*=hsK;
#if defined( USE_ENVMAP ) && defined( STANDARD )
iblIrradiance=mix(vec3(dot(iblIrradiance,vec3(.33))),iblIrradiance,.5)*hsK*hsBack;radiance*=mix(1.,hsK,.7);
#endif
irradiance+=(hsDay(vHs,hsN)${thin?`+hsDay(vHs,-hsN)*${thin.toFixed(2)}`:''})*3.1416*mix(1.,hsK,.6);}
#endif`);};
  m.customProgramCacheKey=function(){return (key?key.call(this):'')+'|hs-light-2'+thin;};return m;}
 return {U,lit};
}
