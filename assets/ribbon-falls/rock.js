/* The rock of Ribbon Falls: reads what tools/ribbon-falls/bake.mjs grew and paints it. The two rock pictures are the ones that the
   great waterfall already uses. What the baker knows about every point (hollows, sky, wet, damp) decides where it is dark,
   where it shines and where moss grows. No lights are added to the scene. */
import {AT} from './plan.mjs?v=1';
const FILE=new URL('../models/ribbon-falls/rock.bin?v=1',import.meta.url).href;
export async function loadFalls(T,url=FILE){
 const a=await(await fetch(url)).arrayBuffer(),v=new DataView(a),len=v.getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,len))),base=4+len,out={floor:head.floor,ferns:head.ferns,water:{}};
 for(const p of head.parts){const q=new Uint16Array(a,base+p.pos,p.n*3),pos=new Float32Array(p.n*3);for(let i=0;i<q.length;i++)pos[i]=head.lo[i%3]+q[i]/65535*head.span;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
  if(p.nor!==undefined){const n=new T.InterleavedBuffer(new Int8Array(a,base+p.nor,p.n*4),4);g.setAttribute('normal',new T.InterleavedBufferAttribute(n,3,0,true));g.setAttribute('say',new T.BufferAttribute(new Uint8Array(a,base+p.say,p.n*4),4,true));}
  g.setIndex(new T.BufferAttribute(p.wide?new Uint32Array(a,base+p.ix,p.t*3):new Uint16Array(a,base+p.ix,p.t*3),1));g.computeBoundingSphere();g.computeBoundingBox();g.name='Ribbon Falls | '+p.name;out[p.name]=g;}
 for(const w of head.water)out.water[w.name]={rows:w.rows,cols:w.cols,data:new Float32Array(a,base+w.at,w.rows*w.cols*7)};
 return out;}
export const NOISE=`
float rfH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rfN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(rfH(i),rfH(i+vec3(1,0,0)),f.x),mix(rfH(i+vec3(0,1,0)),rfH(i+vec3(1,1,0)),f.x),f.y),mix(mix(rfH(i+vec3(0,0,1)),rfH(i+vec3(1,0,1)),f.x),mix(rfH(i+vec3(0,1,1)),rfH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rfF(vec3 p){return rfN(p)*.56+rfN(p*2.3+3.7)*.29+rfN(p*5.6+9.1)*.15;}
float rfD(vec3 p){return rfN(p)*.62+rfN(p*2.7+3.7)*.38;}`;
export function rockMaterial(T,{map,normal,time={value:0}}){
 const m=new T.MeshStandardMaterial({name:'Ribbon Falls | rock',map,roughness:.92,metalness:0,envMapIntensity:.7}),u={rfNor:{value:normal},rfTime:time};m.userData.u=u;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader='attribute vec4 say;varying vec3 rfP;varying vec3 rfO;varying vec4 rfS;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrfP=position;rfO=normal;rfS=say;');
  sh.fragmentShader='uniform mat3 normalMatrix;uniform sampler2D rfNor;uniform float rfTime;varying vec3 rfP;varying vec3 rfO;varying vec4 rfS;vec3 rfNn;float rfWet,rfMoss;\n'+NOISE+'\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`
   vec3 B=normalize(rfO),w3=pow(abs(B),vec3(5.));w3/=w3.x+w3.y+w3.z;float far_=smoothstep(14.,60.,length(vViewPosition));
   vec3 q1=rfP*vec3(.150,.128,.150)+.11,q2=rfP*vec3(.55,.47,.55);
   #define RF3(t,q) (texture2D(t,q.zy).rgb*w3.x+texture2D(t,q.xz+.37).rgb*w3.y+texture2D(t,q.xy+.71).rgb*w3.z)
   vec3 c1=RF3(map,q1),c2=RF3(map,q2);float l1=dot(c1,vec3(.2126,.7152,.0722)),l2=dot(c2,vec3(.2126,.7152,.0722));
   vec3 nx=texture2D(rfNor,q1.zy).xyz+texture2D(rfNor,q2.zy).xyz*.8-.9,ny=texture2D(rfNor,q1.xz+.37).xyz+texture2D(rfNor,q2.xz+.37).xyz*.8-.9,nz=texture2D(rfNor,q1.xy+.71).xyz+texture2D(rfNor,q2.xy+.71).xyz*.8-.9;
   vec3 dn=2.*(vec3(0.,nx.y,nx.x)*w3.x+vec3(ny.x,0.,ny.y)*w3.y+vec3(nz.x,nz.y,0.)*w3.z);
   float big=rfD(rfP*.36+2.),mid=rfF(rfP*1.5+4.),fine=rfD(rfP*9.);
   // beds of warm grey and ochre stone, one above the other
   float lay=rfP.y*1.45+(big-.5)*2.6+rfP.x*.07,bed=rfN(vec3(3.,floor(lay)*7.7+smoothstep(.86,1.,fract(lay))*7.7,5.));
   vec3 rock=mix(vec3(.225,.205,.180),vec3(.445,.385,.300),bed);rock=mix(rock,vec3(.36,.345,.320),smoothstep(.45,.70,big)*.75);
   rock*=mix(1.,.42+l1*1.85,.80)*mix(.70+l2*1.0,1.,far_*.7)*(.86+.30*mid);
   rock=mix(rock,rock*vec3(1.30,.88,.60),smoothstep(.60,.80,mid)*.45);
   // rain and spring water have drawn dark and pale lines down the walls
   float wall=1.-abs(B.y),run=rfN(vec3(rfP.x*2.3,rfP.y*.17,rfP.z*2.3))*.62+rfN(vec3(rfP.x*6.1,rfP.y*.31,rfP.z*6.1))*.38;rock*=1.-.45*smoothstep(.55,.76,run)*wall;rock=mix(rock,vec3(.50,.475,.41)*(.7+.5*fine),smoothstep(.36,.22,run)*wall*.35);
   float wet=clamp(rfS.z*1.25+(run-.5)*.5*step(.08,rfS.z),0.,1.);rfWet=smoothstep(.12,.62,wet);
   // lichen on the dry side
   rock=mix(rock,vec3(.46,.475,.375)*(.75+.5*fine),smoothstep(.60,.68,rfN(rfP*2.7+5.)*.62+fine*.42)*.5*(1.-rfWet)*rfS.y);
   // moss: where it is damp and light falls, on whatever looks up, and in the seams
   float mo=B.y*.62+rfS.w*.95+(1.-rfS.x)*.30+(mid-.5)*1.15+(big-.5)*.8-rfWet*.55;rfMoss=smoothstep(.74,1.02,mo)*smoothstep(.06,.30,rfS.y)*smoothstep(-.35,.15,B.y);
   vec3 moss=vec3(0.),mossN=vec3(0.);if(rfMoss>.01){float ma=rfN(rfP*34.),mb=rfN(rfP*21.+7.);moss=mix(vec3(.034,.052,.012),vec3(.135,.175,.040),smoothstep(.2,.8,ma*.5+fine*.6));moss=mix(moss,vec3(.21,.215,.070),smoothstep(.60,.95,mb*.6+mid*.5)*.6);mossN=vec3(ma-.5,0.,mb-.5);}
   rock=mix(rock,moss*(.70+.6*rfS.x),rfMoss*.94);
   // green film where water always runs
   rock=mix(rock,rock*vec3(.62,.78,.46),rfWet*.55*smoothstep(.35,.65,mid)*(1.-rfMoss));
   diffuseColor.rgb=rock*vec3(1.30,1.21,1.10)*mix(1.,.50,rfWet*(1.-.5*rfMoss))*mix(.45,1.,rfS.x);
   rfNn=normalize(B+dn*mix(.80,.42,far_)*(1.-.75*rfMoss)*(1.-.25*rfWet)+rfMoss*.75*mossN);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.93,.20,rfWet),1.,rfMoss*.85);')
   .replace('#include <normal_fragment_maps>','normal=normalize(normalMatrix*rfNn);')
   .replace('#include <aomap_fragment>',`{
    float ao=mix(.17,1.,rfS.y)*mix(.7,1.,rfS.x);
    // the way behind the water is lit through its window, and by what the falling water and the pool throw in
    vec3 L=vec3(0.,7.1,-1.5)-rfP;float d2=dot(L,L),l=sqrt(d2),nd=max(dot(rfO,L)/l,0.)*.7+.3,win=rfP.z<-1.5?25.*nd*smoothstep(0.,.55,(-1.5-rfP.z)/l)/(3.14*d2+22.):0.,under=smoothstep(5.2,1.6,length((rfP-vec3(.05,3.2,4.2))*vec3(.85,.72,1.)))*smoothstep(2.9,3.4,rfP.y)*smoothstep(.55,.0,rfO.y);
    ao=min(1.05,ao+win*1.5);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;
    #if NUM_DIR_LIGHTS>0
    float ripple=win*2.2+under*.8;if(ripple>.02){vec3 q=rfP*vec3(1.5,1.1,1.5);float a=1.-abs(rfN(q+vec3(rfTime*.42,0.,rfTime*.25))*2.-1.),b=1.-abs(rfN(q*1.37+vec3(-rfTime*.33,3.,rfTime*.37))*2.-1.);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.86,.97,1.)*(win*.085+pow(a*b,5.)*min(ripple,1.)*.30);}
    #endif
   }`);};
 m.customProgramCacheKey=()=>'ribbon-falls-rock-2';return m;}
