/* The water of High Meadow: the spring pond, the brook, and the long fall over the rim. One program for all three. The fall never reaches
   anything: on the way down it frays into strands, the strands into drops, and the last of it drifts away as mist over the clouds. */
import {isle,POND,BROOK_HALF,brookAt,brookLevel,along,BROOK} from './plan.mjs?v=sky-flights-1';
const I=isle('meadow'),G=9.8,V=12.5;
/** metres fallen after t seconds, with the air pushing back */
export const fallen=t=>V*(t-V/G*(1-Math.exp(-G*t/V)));
export const LAST=5.1;
export function createWater(T,feel){
 const time={value:0},wind={value:new T.Vector2(.6,.2)},root=new T.Group();root.name='Sky islands | water';root.position.set(I.x,0,I.z);
 const top=(x,z)=>{const q=feel.list.find(q=>q.I.id==='meadow');return feel.top(q,x+I.x,z+I.z);};
 // where the brook leaves the island
 let end=0;{const q=feel.list.find(q=>q.I.id==='meadow'),[,,l]=along(0,0);for(end=l*.6;end<l&&feel.rim(q,brookAt(end).x+I.x,brookAt(end).z+I.z)>.15;end+=.1);}
 const m=new T.MeshStandardMaterial({name:'Sky islands | water',color:'#fff',roughness:.2,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.1});m.forceSinglePass=true;
 m.onBeforeCompile=sh=>{sh.uniforms.swT=time;sh.uniforms.swWind=wind;
  // way: x across (-1…1), y seconds (fall) or metres (brook) since the start, z depth of the water, w which kind (0 pond, 1 brook, 2 fall)
  sh.vertexShader='attribute vec4 way;attribute vec2 side;uniform float swT;uniform vec2 swWind;varying vec4 swW;varying vec2 swS;varying vec3 swP;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   swW=way;swS=side;swP=position;if(way.w>1.5){float s=way.y/${LAST};transformed.xz+=swWind*s*s*(3.2+1.6*sin(swT*.55+s*3.))+vec2(sin((way.y-swT)*2.3+side.x*4.),cos((way.y-swT)*1.9+side.x*3.))*(.05+.55*s*s);}`);
  sh.fragmentShader=`uniform float swT;varying vec4 swW;varying vec2 swS;varying vec3 swP;float swFoam;vec3 swLean;
   float swH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float swN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(swH(i),swH(i+vec3(1,0,0)),f.x),mix(swH(i+vec3(0,1,0)),swH(i+vec3(1,1,0)),f.x),f.y),mix(mix(swH(i+vec3(0,0,1)),swH(i+vec3(1,0,1)),f.x),mix(swH(i+vec3(0,1,1)),swH(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float swR(vec2 p,float k){return swN(vec3(p*2.1,swT*.55*k))+.5*swN(vec3(p*5.3+3.,swT*.9*k))+.22*swN(vec3(p*12.+9.,swT*1.4*k));}
  `+sh.fragmentShader.replace('#include <map_fragment>',`
   float edge=abs(swW.x),clear_;vec3 body=vec3(.05,.10,.09);
   if(swW.w>1.5){
    float s=clamp(swW.y/${LAST},0.,1.),a=(swW.y-swT)*1.55+swS.x*3.7,u=swW.x*(1.+2.6*s);
    float rope=swN(vec3(u*2.3+swS.x*11.,a*.8,swT*.10)),str=swN(vec3(u*7.+rope*1.8+swS.x*7.,a*1.5,2.)),thin=swN(vec3(u*19.+rope*2.,a*3.3,5.)),dust=swN(vec3(u*47.,a*10.,9.));
    float n=rope*.46+str*.32+thin*.15+dust*.07,thr=mix(.02,.55,smoothstep(.0,.72,s))+.10*swS.x*smoothstep(0.,.3,s)+.30*smoothstep(.45,1.,edge)*smoothstep(0.,.3,s);
    float mist=smoothstep(.30,.95,s);swFoam=smoothstep(.0,.22,s)*(.60+.5*smoothstep(.3,.7,n));
    clear_=smoothstep(thr,thr+mix(.10,.42,s),n)*mix(.85,.62,mist)*smoothstep(1.,.70-.35*mist,edge)*(1.-smoothstep(.62,1.,s));swLean=vec3((str-.5)*1.1,.3+(rope-.5)*.4,(thin-.5)*.8);
   }else{
    float depth=swW.z,run=swW.w;vec2 p=swP.xz-swS*swT*mix(.05,1.15,run);vec2 e=vec2(.05,0.);float k=mix(.55,1.6,run),h0=swR(p,k),lean=mix(.10,.34,run);
    swLean=vec3(h0-swR(p+e.xy,k),0.,h0-swR(p+e.yx,k))*lean/.05*.16;
    float white=run*swW.x;float lace=smoothstep(.52,.80,swN(vec3(p*3.1,swT*.4))*.6+swN(vec3(p*9.,swT*.8))*.4);swFoam=clamp(white*(.35+lace)+run*smoothstep(.10,.02,depth)*lace*.7,0.,1.);
    body=mix(vec3(.17,.17,.10),vec3(.022,.062,.060),smoothstep(.05,.95,depth));clear_=mix(smoothstep(-.015,.05,depth)*mix(.42,.90,smoothstep(.04,.8,depth)),1.,swFoam*step(0.,depth));
   }
   diffuseColor.rgb=mix(body,vec3(.80,.86,.88),swFoam);diffuseColor.a*=clear_;if(diffuseColor.a<.01)discard;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.055,.85,swFoam);')
   .replace('#include <normal_fragment_maps>',`{vec3 up_=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),lean_=(viewMatrix*vec4(swLean,0.)).xyz;normal=normalize(mix(normal,up_,swW.w>1.5?.6:1.)+lean_);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   #if NUM_DIR_LIGHTS>0
   if(swW.w>1.5)totalEmissiveRadiance+=directionalLights[0].color*swFoam*vec3(.80,.90,.94)*.075;
   #endif`);};
 m.customProgramCacheKey=()=>'sky-isles-water-1';
 const add=(name,P,way,side,ix,order)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('way',new T.Float32BufferAttribute(way,4));g.setAttribute('side',new T.Float32BufferAttribute(side,2));g.setIndex(ix);g.computeVertexNormals();const o=new T.Mesh(g,m);o.name='Sky islands | '+name;o.renderOrder=order;o.receiveShadow=true;root.add(o);return o;};
 {const P=[],way=[],side=[],ix=[],R=16,C=48,y=I.base+POND.level;for(let i=0;i<=R;i++)for(let j=0;j<C;j++){const a=j/C*Math.PI*2,k=i/R*1.22,x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k;P.push(x,y,z);way.push(0,0,y-top(x,z),0);side.push(.6,.4);}
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){const a=i*C+j,b=i*C+(j+1)%C;ix.push(a,b,a+C,b,b+C,a+C);}add('the spring pond',P,way,side,ix,1);}
 {const P=[],way=[],side=[],ix=[],n=Math.ceil(end/.55),C=9;for(let i=0;i<=n;i++){const t=end*i/n,b=brookAt(t),c=brookAt(Math.min(end,t+1.2)),q=brookAt(Math.max(0,t-1.2));let dx=c.x-q.x,dz=c.z-q.z;const l=Math.hypot(dx,dz);dx/=l;dz/=l;const y=I.base+brookLevel(t),w=BROOK_HALF*1.75*(t<3?.7+t*.1:1);
   const drop=(brookLevel(t-1)-brookLevel(t+1))*6;for(let j=0;j<C;j++){const u=j/(C-1)*2-1,x=b.x-dz*u*w,z=b.z+dx*u*w;P.push(x,y,z);way.push(Math.max(0,Math.min(1,drop-.18))+(t>end-1.6?.5:0),t,Math.min(y-top(x,z),t>end-.8?.2:9),1);side.push(dx,dz);}}
  for(let i=0;i<n;i++)for(let j=0;j<C-1;j++){const a=i*C+j,b=a+C;ix.push(a,a+1,b,a+1,b+1,b);}add('the brook',P,way,side,ix,2);}
 const b=brookAt(end),y0=I.base+brookLevel(end);
 {const P=[],way=[],side=[],ix=[],R=46,C=14;for(let l=0;l<3;l++){const o=P.length/3;for(let i=0;i<=R;i++){const t=LAST*Math.pow(i/R,1.15),s=t/LAST,out=1.15*(1-Math.exp(-t*1.3))+.10*l*t,w=.95+3.4*s*s+.5*s;for(let j=0;j<=C;j++){const u=j/C*2-1;P.push(b.x+b.dx*out-b.dz*u*w,y0-fallen(t)-.06*u*u,b.z+b.dz*out+b.dx*u*w);way.push(u,t,0,2);side.push(l*.5,0);}}
   for(let i=0;i<R;i++)for(let j=0;j<C;j++){const a=o+i*(C+1)+j,c=a+C+1;ix.push(a,c,a+1,a+1,c,c+1);}}add('the fall',P,way,side,ix,5);}
 return {root,time,wind,end:{x:b.x+I.x,z:b.z+I.z,y:y0,dx:b.dx,dz:b.dz},level:(x,z)=>{const u=x-I.x,w=z-I.z,q=Math.hypot((u-POND.x)/POND.rx,(w-POND.z)/POND.rz);if(q<1.2)return I.base+POND.level;const [d,t]=along(u,w);return d<BROOK_HALF*1.4&&t<end?I.base+brookLevel(t):null;}};}
