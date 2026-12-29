/* The rock of the old mine: reads what tools/mine/bake.mjs grew, and paints it. The light on it was worked out beforehand and lies
   in the points; the numbers here only say how strong each kind shines now: the lanterns and glowing stones, the day that falls in
   at the door and through the roof, and the five singing stones. Sun and sky of the valley do not reach in here; a lamp that
   the rider carries (lamp-light.mjs) does. Glow-worms sit on the roof of the great cave, and the lake shows the same ones. */
import {LAKE,ROOMS,SHAFT,PAINTED} from './plan.mjs?v=1';
const FILE=new URL('../models/mine/rock.bin?v=1',import.meta.url).href;
export async function loadRock(url=FILE){
 const a=await(await fetch(url)).arrayBuffer(),v=new DataView(a);if(v.getUint32(0,true)!==0x454e494d)throw Error('This is not the rock of the mine');
 const len=v.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(a,8,len))),base=8+len;return {head,at:(Kind,o,n)=>new Kind(a,base+o,n)};}
export const NOISE=`
float mnH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float mnN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(mnH(i),mnH(i+vec3(1,0,0)),f.x),mix(mnH(i+vec3(0,1,0)),mnH(i+vec3(1,1,0)),f.x),f.y),mix(mix(mnH(i+vec3(0,0,1)),mnH(i+vec3(1,0,1)),f.x),mix(mnH(i+vec3(0,1,1)),mnH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float mnF(vec3 p){return mnN(p)*.5+mnN(p*2.1+3.7)*.27+mnN(p*4.3+9.1)*.15+mnN(p*9.1+1.3)*.08;}
vec2 mnH2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
/* glow-worms: small stars on the roof, thick in some places and none in others; the same for the roof and for its picture in the lake */
vec3 mnWorms(vec2 p,vec2 lean,float px,float t){vec3 c=vec3(0.);for(int k=0;k<2;k++){float s=k==0?1.35:2.9;vec2 q=p*s+float(k)*17.3,i=floor(q);
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=i+vec2(a,b),h=mnH2(g),u=mnH2(g+91.7);vec2 o=(g+h-q)/s;float r=length(vec3(o,dot(o,lean))),near=smoothstep(.30,.72,mnN(vec3(g*.12/s*1.35,4.)));if(u.x>near*.95)continue;
   float w=max(.022,px*.75),e=exp(-r*r/(w*w))*min(1.,.022*.022/(w*w)*3.+.10)+.014*exp(-r*r/.012);c+=mix(vec3(.25,.85,1.),vec3(.45,1.,.75),u.y)*e*(.45+.75*u.y)*(.86+.14*sin(t*(.4+u.x)+u.y*40.));}}
 return c;}`;
export const inCave=`float mnCave(vec3 p){vec2 q=(p.xz-vec2(${ROOMS.cave.x.toFixed(1)},${ROOMS.cave.z.toFixed(1)}))/vec2(${ROOMS.cave.rx.toFixed(1)},${ROOMS.cave.rz.toFixed(1)});return 1.-smoothstep(.80,1.12,length(q));}`;
/** three's own sum of lights, but without sun and sky: only the rider's lamp is added to the baked light, and the sun's shadow is kept as the shadow of the horse */
export function lampsOnly(chunk){const a=chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');if(a<0||b<a)throw Error('The sum of lights has changed');
 const s=chunk.slice(a,b).replace(/RE_Direct\([^;]*\);/,'{float whole=dot(directionalLight.color,vec3(1.));mnShade=directLight.visible&&whole>1e-4?dot(directLight.color,vec3(1.))/whole:1.;}');
 const p=chunk.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )');if(p<0||p>a)throw Error('The sum of lights has changed');
 const own=chunk.slice(p,a).replace(/(getPointLightInfo\([^;]*\);)/,'$1 directLight.color*=.24+.76*mnShade;');   // the horse stands in the way of the rider's lamp too
 return '\nfloat mnShade=1.;\n'+chunk.slice(0,p)+s+own+chunk.slice(b).replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );','vec3 irradiance = mnBaked*(.42+.58*mnShade);').replace(/#if \( NUM_HEMI_LIGHTS > 0 \)[\s\S]*?#pragma unroll_loop_end\s*#endif/,'');}
/** the painted wall (tools/mine/paint.py): pigment thrown straight at the rock, worn off where the rock stands out */
export const ART=new URL('../textures/mine/painted-wall.webp?v=1',import.meta.url).href;
export function createRock({THREE:T,map,normal,data,art=null}){
 const light={lamps:{value:1},day:{value:new T.Color(1,1,1)},sing:{value:[0,0,0,0,0]},songs:{value:Array.from({length:5},()=>new T.Color(1,1,1))},time:{value:0},worms:{value:1},wake:{value:0},art:{value:0}};
 const u={mnNor:{value:normal},mnLamps:light.lamps,mnDay:light.day,mnSing:light.sing,mnSongs:light.songs,mnTime:light.time,mnWormy:light.worms,mnWake:light.wake,mnArt:{value:art},mnShown:light.art};
 const m=new T.MeshStandardMaterial({name:'Mine | rock',map,roughness:.92,metalness:0,envMapIntensity:0});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader='attribute vec4 mineL;attribute vec4 mineW;attribute vec4 mineM;attribute float shade;varying vec3 mnP;varying vec3 mnO;varying vec4 mnL;varying vec4 mnW;varying vec4 mnM;varying float mnA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmnP=position;mnO=normal;mnL=mineL;mnW=mineW;mnM=mineM;mnA=shade;');
  sh.fragmentShader='uniform mat3 normalMatrix;uniform vec3 mnAt;uniform sampler2D mnNor,mnArt;uniform float mnShown,mnLamps,mnTime,mnWormy,mnWake;uniform vec3 mnDay;uniform float mnSing[5];uniform vec3 mnSongs[5];varying vec3 mnP;varying vec3 mnO;varying vec4 mnL;varying vec4 mnW;varying vec4 mnM;varying float mnA;vec3 mnNn,mnBaked;float mnWet;\n'+NOISE+inCave+'\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`
   vec3 B=normalize(mnO),w3=pow(abs(B),vec3(5.));w3/=w3.x+w3.y+w3.z;float far_=smoothstep(8.,34.,length(vViewPosition));
   float ground_=smoothstep(.55,.85,B.y)*step(.5,mnM.w);vec3 q1=mnP*vec3(.115,.10,.115)*mix(1.,4.3,ground_)+.11,q2=mnP*vec3(.47,.42,.47)*mix(1.,3.1,ground_);
   #define MN3(t,q) (texture2D(t,q.zy).rgb*w3.x+texture2D(t,q.xz+.37).rgb*w3.y+texture2D(t,q.xy+.71).rgb*w3.z)
   vec3 c1=MN3(map,q1),c2=MN3(map,q2);float l1=dot(c1,vec3(.2126,.7152,.0722)),l2=dot(c2,vec3(.2126,.7152,.0722));
   vec3 nx=texture2D(mnNor,q1.zy).xyz+texture2D(mnNor,q2.zy).xyz*.8-.9,ny=texture2D(mnNor,q1.xz+.37).xyz+texture2D(mnNor,q2.xz+.37).xyz*.8-.9,nz=texture2D(mnNor,q1.xy+.71).xyz+texture2D(mnNor,q2.xy+.71).xyz*.8-.9;
   vec3 dn=2.*(vec3(0.,nx.y,nx.x)*w3.x+vec3(ny.x,0.,ny.y)*w3.y+vec3(nz.x,nz.y,0.)*w3.z);
   float big=mnF(mnP*.35),mid=mnF(mnP*1.35+4.),fine=mnF(mnP*7.);float cave=mnCave(mnP),adit=1.-smoothstep(30.,48.,mnP.z);
   // the hill: grey-brown slate where men dug, warm sandstone in the hall, pale limestone by the water
   float lay=mnP.y*.9+(big-.5)*3.2+mnP.x*.05;float band=.5+.5*sin(lay*3.1+mid*2.);
   vec3 slate=mix(vec3(.150,.140,.135),vec3(.255,.225,.195),band*.7+.3*mid),sand=mix(vec3(.31,.215,.135),vec3(.46,.345,.225),band),lime=mix(vec3(.36,.34,.30),vec3(.56,.53,.46),band*.6+.4*big);
   float water=clamp(cave+smoothstep(.2,.8,mnM.y)*.5,0.,1.);vec3 rock=mix(mix(sand,slate,adit),lime,water*.85);
   rock*=mix(1.,.45+l1*1.75,.75)*mix(.72+l2*.95,1.,far_*.6);rock=mix(rock,rock*vec3(1.22,.86,.62),smoothstep(.62,.80,mid)*.55*(1.-water*.6));
   // water has run down the walls and left smooth curtains and dark streaks
   float run=mnN(vec3(mnP.x*2.1,mnP.y*.16,mnP.z*2.1))*.65+mnN(vec3(mnP.x*5.3,mnP.y*.3,mnP.z*5.3))*.35,wall=1.-abs(B.y);rock*=1.-.42*smoothstep(.55,.75,run)*wall*(.35+.65*water);rock=mix(rock,vec3(.62,.585,.50)*(.6+.55*run),smoothstep(.58,.36,run)*wall*water*.5);
   // copper has bled out of a crack here and there
   float cu=smoothstep(.56,.74,mnF(mnP*vec3(.42,.20,.42)+7.)+.30*(run-.5))*smoothstep(.40,.62,run)*wall;rock=mix(rock,vec3(.10,.30,.245)*(.6+.8*fine),cu*.42*(1.-adit*.5));
   // ground: grit and gravel, and a pale trodden way
   float floor_=smoothstep(.45,.80,B.y)*mnM.w;vec3 grit=mix(vec3(.20,.172,.142),vec3(.31,.268,.212),fine*.8+.2*big)*mix(1.,.55+l2*1.3,.25);float peb=smoothstep(.55,.66,mnN(mnP*vec3(15.,15.,15.)))*(1.-far_);grit*=.95+.13*peb;float trodd=smoothstep(.25,.80,mnM.z+(mid-.5)*.5);
   vec3 trod=mix(vec3(.30,.25,.19),vec3(.39,.33,.25),mid)*(.80+.34*fine);rock=mix(rock,mix(grit,trod,trodd),floor_*.92);
   // puddles where drops fall; wet rock is darker and shines
   float pud=smoothstep(.575,.635,mnF(mnP*vec3(.55,.1,.55)+20.)+.22*mnM.y-.10)*floor_*smoothstep(.30,.55,mnM.y)*smoothstep(${(LAKE.isle.r+.5).toFixed(1)},${(LAKE.isle.r+2).toFixed(1)},length(mnP.xz-vec2(${LAKE.isle.x.toFixed(1)},${LAKE.isle.z.toFixed(1)})))*smoothstep(${(LAKE.level+.01).toFixed(2)},${(LAKE.level+.05).toFixed(2)},mnP.y);mnWet=max(max(smoothstep(.35,.9,mnM.y+(run-.5)*.5)*.75,pud),.28*water*wall);
   {float se=dot(mnP,vec3(.150,.235,.118))+.22*mnN(mnP*.45)+.05*mnN(mnP*3.1),sq=smoothstep(.016,.004,abs(fract(se)-.5)*(1.+2.*mnN(mnP*1.7+8.)))*smoothstep(.66,.74,mnN(mnP*.27+11.)+.10*mnN(mnP*1.9))*(1.-floor_);rock=mix(rock,rock*1.5+.03,sq*.7);}
   // moss where the day falls in
   {float dy=mnL.a*mnL.a*5.,isle=step(mnP.y,1.)*(1.-smoothstep(${(LAKE.isle.r+.2).toFixed(1)},${(LAKE.isle.r+1.2).toFixed(1)},length(mnP.xz-vec2(${LAKE.isle.x.toFixed(1)},${LAKE.isle.z.toFixed(1)})))),up=mnP.y-(${LAKE.level.toFixed(2)});
    float gr=smoothstep(.1,.9,dy)*smoothstep(.2,.8,B.y)*mix(smoothstep(.30,.60,mid*.6+big*.5)*(1.-.7*smoothstep(.3,.9,mnM.z)),smoothstep(.10,.24,up+.16*(mid-.5)),isle);rock=mix(rock,mix(vec3(.030,.055,.012),vec3(.105,.155,.035),fine*.75+.35*l2)*(.72+.5*mid),gr*.95);
    // sand at the edge of the island, dark where the water has been
    rock=mix(rock,vec3(.30,.27,.21)*(.55+.45*smoothstep(.02,.12,up))*(.85+.3*fine),isle*(1.-gr)*.85);rock*=1.-.42*isle;}
   // the painted wall
   {vec3 a=mnP-vec3(${PAINTED.x.toFixed(2)},${PAINTED.y.toFixed(2)},${PAINTED.z.toFixed(2)});vec2 look=vec2(${PAINTED.look.map(v=>v.toFixed(4)).join(',')}),uv=vec2(dot(a.xz,vec2(-look.y,look.x))/${PAINTED.wide.toFixed(2)},a.y/${PAINTED.high.toFixed(2)})+.5;float face=dot(B.xz,-look);
    vec4 art=texture2D(mnArt,uv);float on=mnShown*art.a*step(0.,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*step(abs(dot(a.xz,look)),${PAINTED.deep.toFixed(2)})*smoothstep(.12,.45,face);
    float lit_=mnShown*step(abs(uv.x-.5),.62)*step(abs(uv.y-.5),.75)*smoothstep(.12,.45,face)*step(abs(dot(a.xz,look)),${PAINTED.deep.toFixed(2)})*smoothstep(.62,.40,abs(uv.x-.5))*smoothstep(.75,.35,abs(uv.y-.5));
    rock=mix(rock,vec3(.50,.415,.30)*(.70+.62*l2)*(.92+.16*fine),lit_*.62);   // the old hands took a pale, smooth place for it
    rock=mix(rock,pow(art.rgb,vec3(1.18))*(.70+.55*l2)*(.9+.2*fine),clamp(on*1.18-.22*smoothstep(.55,.85,l2),0.,.97));mnWet*=1.-on;}
   diffuseColor.rgb=rock*mix(1.,.56,mnWet*(1.-.55*pud))*mix(.55,1.,mnA);
   mnNn=normalize(B+dn*mix(.85,.34,far_)*(1.-.92*pud)*(1.-.45*floor_)+(1.-pud)*floor_*(.34-.15*trodd)*vec3(mnN(mnP*17.)-.5,0.,mnN(mnP*17.+9.)-.5));
   // the light that was worked out before: squares of the numbers in the points
   mnBaked=5.*(mnL.rgb*mnL.rgb*mnLamps+mnL.a*mnL.a*mnDay+mnW.x*mnW.x*mnSing[0]*mnSongs[0]+mnW.y*mnW.y*mnSing[1]*mnSongs[1]+mnW.z*mnW.z*mnSing[2]*mnSongs[2]+mnW.w*mnW.w*mnSing[3]*mnSongs[3]+mnM.x*mnM.x*mnSing[4]*mnSongs[4]);
   float grain=dot(mnNn,B);mnBaked*=3.14159*mix(.50,1.18,smoothstep(.55,1.,grain))*(.70+.52*mix(mix(l2,.5,.7*ground_),.5,far_));`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.94,.16,mnWet);')
   .replace('#include <normal_fragment_maps>','normal=normalize(normalMatrix*mnNn);')
   .replace('#include <lights_fragment_begin>',lampsOnly(T.ShaderChunk.lights_fragment_begin))
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec3 V=normalize(cameraPosition-(mnP+mnAt));float fr=pow(1.-max(0.,dot(V,mnNn)),4.);vec3 R=reflect(-V,mnNn);
    totalEmissiveRadiance+=mnBaked/3.14159*mnWet*(.04+.34*fr)*(.45+.55*smoothstep(-.3,.6,R.y))+pud*(.10+.9*fr)*(vec3(.010,.026,.030)*cave*mnWormy+mnDay*.02*cave);                      // wet rock gives the light of the place back
    if(cave>.02&&B.y<-.15)totalEmissiveRadiance+=mnWorms(mnP.xz,B.xz/min(B.y,-.2),length(fwidth(mnP))*.75,mnTime)*mnWormy*cave*smoothstep(-.15,-.5,B.y)*smoothstep(3.,6.,mnP.y);
    float glit=step(.985,mnH(floor(mnP*46.)))*step(.6,fract(dot(V,vec3(17.,29.,41.))+mnH(floor(mnP*46.)+3.)));
    // quartz has filled the old cracks: straight seams that come and go; they light up when the stones have sung
    float se=dot(mnP,vec3(.150,.235,.118))+.22*mnN(mnP*.45)+.05*mnN(mnP*3.1),seam=smoothstep(.010,.002,abs(fract(se)-.5)*(1.+2.*mnN(mnP*1.7+8.)))*smoothstep(.66,.74,mnN(mnP*.27+11.)+.10*mnN(mnP*1.9))*(1.-floor_);
    totalEmissiveRadiance+=seam*mix(vec3(.10,.55,.62),vec3(.42,.28,.85),big)*(.015+.45*mnWake+.8*glit)*(1.-adit*.7);}`);};
 u.mnAt={value:new T.Vector3()};light.art.value=art?1:0;m.customProgramCacheKey=()=>'mine-rock-1';m.userData.u=u;
 const root=new T.Group();root.name='Old mine | rock';const {head,at}=data;
 for(const p of head.parts){const g=new T.BufferGeometry(),q=at(Uint16Array,p.p,p.points*3),pos=new Float32Array(q.length);for(let i=0;i<q.length;i++)pos[i]=q[i]/head.scale+head.low[i%3];g.setAttribute('position',new T.BufferAttribute(pos,3));
  const n=new T.InterleavedBuffer(at(Int8Array,p.n,p.points*4),4);g.setAttribute('normal',new T.InterleavedBufferAttribute(n,3,0,true));g.setAttribute('shade',new T.InterleavedBufferAttribute(n,1,3,true));
  for(const [name,k]of [['mineL','l'],['mineW','w'],['mineM','m']])g.setAttribute(name,new T.BufferAttribute(at(Uint8Array,p[k],p.points*4),4,true));g.setIndex(new T.BufferAttribute(at(Uint16Array,p.i,p.index),1));g.computeBoundingSphere();g.computeBoundingBox();
  const mesh=new T.Mesh(g,m);mesh.name='Mine | rock';mesh.receiveShadow=true;mesh.castShadow=false;mesh.matrixAutoUpdate=false;root.add(mesh);}
 return {root,material:m,light,at:u.mnAt.value};}
