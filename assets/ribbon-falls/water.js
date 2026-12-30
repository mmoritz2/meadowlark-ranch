/* The water of Ribbon Falls: the sheet that leaves the lip, the water on the steps and the two pools. One program for all of it.
   Every point knows how long ago its water left the lip, so what drifts in the pattern falls faster and faster, as water does. */
import {AT,LIP,POOL,LOW} from './plan.mjs?v=1';
import {NOISE} from './rock.js?v=1';
const G=9.8,TOP=LIP.y-.03;
/** the free fall: seconds from the lip down to the pool */
export const FALL=(()=>{const h=TOP-POOL.y,v=.35;return (-v+Math.sqrt(v*v+2*G*h))/G;})();
/** where water is that left the lip t seconds ago */
export const drop=(t,u=0,layer=0)=>{const s=Math.min(1,t/FALL),w=LIP.half*(1-.16*Math.sin(Math.PI*Math.min(1,s*1.5))+.42*s*s);return [u*w+.10*Math.sin(t*3+u*2)*s,TOP-.35*t-.5*G*t*t-.05*u*u,LIP.z-.12+(LIP.speed+.16*layer)*t+.07*layer*s-.10*u*u*s];};
export function createWater(T,data,time={value:0}){
 const wind={value:new T.Vector2()},m=new T.MeshStandardMaterial({name:'Ribbon Falls | water',color:'#fff',roughness:.3,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:1});m.forceSinglePass=true;
 m.onBeforeCompile=sh=>{sh.uniforms.rfTime=time;sh.uniforms.rfWind=wind;
  // way: x across (-1…1), y seconds since the lip, z white water from the start, w which kind (0 the sheet, 1 steps, 2 pool)
  sh.vertexShader='attribute vec4 way;attribute vec2 wide;uniform float rfTime;uniform vec2 rfWind;varying vec4 rfW;varying vec2 rfQ;varying vec3 rfP;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   rfW=way;rfQ=wide;rfP=position;if(way.w<.5){float s=way.y/${FALL.toFixed(3)};transformed.xz+=rfWind*s*s*(.6+.4*sin(rfTime*.9+way.x*2.));transformed.x+=.045*s*sin((way.y-rfTime)*9.+way.x*5.+wide.x*2.);transformed.z+=.05*s*sin((way.y-rfTime)*7.+way.x*9.);}`);
  sh.fragmentShader='uniform float rfTime;varying vec4 rfW;varying vec2 rfQ;varying vec3 rfP;float rfFoam,rfClear;vec3 rfLean;\n'+NOISE+`
   float rfC(vec2 p,float t){float d=1.;vec2 i=floor(p),f=fract(p);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=vec2(a,b);float h=rfH(vec3(i+g,1.)),k=rfH(vec3(i+g,7.));vec2 o=g+vec2(.5+.36*sin(t+h*6.3),.5+.36*cos(t*.8+k*6.3))-f;d=min(d,dot(o,o));}return sqrt(d);}
  `+sh.fragmentShader.replace('#include <map_fragment>',`
   float T_=rfTime,edge=abs(rfW.x);vec3 body=vec3(.10,.17,.16);float shade_=1.;
   if(rfW.w<.5){ // the sheet
    float s=clamp(rfW.y/${FALL.toFixed(3)},0.,1.2),a=(rfW.y-T_)*2.6+rfQ.x*3.7,u=rfW.x*(1.+.2*s);
    float rope=rfN(vec3(u*3.1+rfQ.x*11.,a*.8,T_*.12)),str=rfN(vec3(u*9.+rope*1.6+rfQ.x*7.,a*1.7,2.)),thin=rfN(vec3(u*25.+rope*2.,a*3.6,5.)),dust=rfN(vec3(u*60.,a*11.,9.));
    float body_=rope*.42+str*.34+thin*.18+dust*.10,thr=mix(.0,.36,smoothstep(.02,.80,s))+.16*rfQ.x*smoothstep(.0,.3,s)+.34*smoothstep(.62,1.,edge)*smoothstep(-.1,.45,s);
    float dens=smoothstep(thr,thr+mix(.10,.30,s),body_);rfFoam=smoothstep(.02,.50,s)*(.50+.62*smoothstep(.30,.72,body_))*(1.-.35*smoothstep(.45,.2,thin));
    rfClear=dens*mix(.42,.93,smoothstep(.03,.40,s))*smoothstep(1.,.93,edge)*smoothstep(1.12,.98,s);rfLean=vec3((str-.5)*1.2+(thin-.5)*.8,.25+(rope-.5)*.5,(thin-.5)*.8);shade_=mix(.62,1.,smoothstep(.25,.70,str*.6+thin*.4));
   }else if(rfW.w<1.5){ // on the steps
    float a=(rfW.y-T_*1.)*3.4,x=rfQ.x;float str=rfN(vec3(x*3.2,a*1.0,1.)),thin=rfN(vec3(x*9.+str*1.5,a*2.4,4.)),dust=rfN(vec3(x*26.,a*7.,8.)),f=rfW.z;
    float n=str*.45+thin*.36+dust*.24;rfFoam=clamp(smoothstep(.76-.50*f,1.0-.34*f,n+.10),0.,1.)*(.55+.45*f);shade_=mix(.50,1.,smoothstep(.22,.72,n));float rim=smoothstep(1.,.80,edge+(str-.5)*.28);
    rfClear=rim*mix(.30+.22*n,.95,rfFoam)*smoothstep(1.,.35,rfQ.y+(str-.5)*.5*step(.01,rfQ.y));rfLean=vec3((str-.5)*.9+(thin-.5)*.9,.0,(thin-.5)*.7+(dust-.5)*.5);
   }else{ // a pool: rings run out from where the water lands, foam is made there and drifts to the outlet
    vec2 p=rfP.xz,d=p-rfQ;float r=length(d),near_=rfW.z;float ring=sin(r*8.5-T_*5.2+rfN(vec3(p*1.7,T_*.3))*2.4)*exp(-r*.55);
    vec2 e=vec2(.03,0.);float h0=rfN(vec3(p*2.6+vec2(0.,-T_*.45),T_*.35))+.5*rfN(vec3(p*6.1+vec2(.3*T_,-T_*.7),T_*.5)),hx=rfN(vec3((p+e.xy)*2.6+vec2(0.,-T_*.45),T_*.35))+.5*rfN(vec3((p+e.xy)*6.1+vec2(.3*T_,-T_*.7),T_*.5)),hz=rfN(vec3((p+e.yx)*2.6+vec2(0.,-T_*.45),T_*.35))+.5*rfN(vec3((p+e.yx)*6.1+vec2(.3*T_,-T_*.7),T_*.5));
    rfLean=vec3((h0-hx)*1.3,0.,(h0-hz)*1.3)+vec3(d.x,0.,d.y)/max(r,.2)*ring*.16;
    vec2 go=d/max(r,.25),q=p*2.0-go*T_*.20-vec2(0.,T_*.24)+1.5*vec2(rfN(vec3(p*1.1,T_*.10)),rfN(vec3(p*1.1+7.,T_*.10)))+.5*vec2(rfN(vec3(p*3.4,T_*.2)),rfN(vec3(p*3.4+5.,T_*.2)));float tear=rfN(vec3(p*1.5-go*T_*.18,T_*.14)),fleck=rfN(vec3(p*13.-go*T_*1.1,T_*.5)),lace=smoothstep(.40,.66,rfC(q,T_*.7))*smoothstep(.30,.62,tear)*.75+smoothstep(.40,.64,rfC(q*2.7+4.,T_*1.0))*smoothstep(.62,.34,tear)*.55;lace*=.62+.6*fleck;
    float boil=smoothstep(1.35,.15,r+(rfN(vec3(p*3.,T_*1.6))-.5)*1.1);rfFoam=clamp(max(boil*1.05,lace*smoothstep(.08,.75,near_+(rfN(vec3(p*.8+3.,T_*.09))-.5)*.5)),0.,1.);
    if(rfW.w>2.5)rfFoam*=smoothstep(1.,.35,edge+(tear-.5)*.5);
    float deep=smoothstep(1.02,.45,edge);body=mix(vec3(.115,.150,.105),vec3(.030,.082,.080),deep);rfClear=mix(rfW.w>2.5?0.:mix(.42,.86,deep),.97,rfFoam);
   }
   diffuseColor.rgb=mix(body,mix(vec3(.40,.50,.52),vec3(.80,.85,.86),shade_),rfFoam);diffuseColor.a*=rfClear;if(diffuseColor.a<.012)discard;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07,.75,rfFoam);')
   .replace('#include <normal_fragment_maps>',`{vec3 up_=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),lean_=(viewMatrix*vec4(rfLean,0.)).xyz;normal=normalize(mix(normal,up_,rfW.w<.5?.45:rfFoam*.35)+lean_*(rfW.w>1.5?1.:.45));}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   #if NUM_DIR_LIGHTS>0
   // foam lets the sun through: from behind it glows
   if(rfW.w<1.5)totalEmissiveRadiance+=directionalLights[0].color*rfFoam*vec3(.80,.90,.92)*(rfW.w<.5?.055:.03);
   #endif`);};
 m.customProgramCacheKey=()=>'ribbon-falls-water-2';
 const root=new T.Group();root.name='Ribbon Falls | water';
 const add=(name,P,way,wide,ix,order)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('way',new T.Float32BufferAttribute(way,4));g.setAttribute('wide',new T.Float32BufferAttribute(wide,2));g.setIndex(ix);g.computeVertexNormals();const o=new T.Mesh(g,m);o.name='Ribbon Falls | '+name;o.renderOrder=order;o.receiveShadow=true;o.userData.collisionIgnore=true;root.add(o);return o;};
 const net=(rows,cols,ix=[],o=0)=>{for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){const a=o+i*cols+j,b=a+cols;ix.push(a,b,a+1,a+1,b,b+1);}return ix;};
 {const P=[],way=[],wide=[],ix=[],R=40,C=16;for(let l=0;l<3;l++){const o=P.length/3,layer=l-1;for(let i=0;i<=R;i++)for(let j=0;j<=C;j++){const k=i/R,t=FALL*1.03*Math.pow(k,.8),u=j/C*2-1;P.push(...drop(t,u*(1-.07*Math.abs(layer)),layer));way.push(u,t,0,0);wide.push(l*.5,0);}net(R+1,C+1,ix,o);}add('the sheet',P,way,wide,ix,5);}
 for(const [name,w]of Object.entries(data)){const P=[],way=[],wide=[];for(let i=0;i<w.rows;i++)for(let j=0;j<w.cols;j++){const d=w.data,o=(i*w.cols+j)*7;P.push(d[o],d[o+1],d[o+2]);way.push(d[o+3]*2-1,d[o+4],d[o+5],1);wide.push(d[o],name==='steps'?0:Math.max(0,(i-w.rows+6)/5));}add(name==='steps'?'on the steps':'over the sill',P,way,wide,net(w.rows,w.cols),4);}
 const land=drop(FALL),end=(()=>{const w=data.steps,o=((w.rows-2)*w.cols+(w.cols>>1))*7;return [w.data[o],w.data[o+2]];})();
 const mouth=(()=>{const w=data.sill,o=((w.rows-3)*w.cols+(w.cols>>1))*7;return [w.data[o],w.data[o+2]];})();
 for(const [name,p,at,rich,kind=2]of[['upper pool',POOL,[land[0],land[2]],1],['lower pool',LOW,end,.8],['foam on the river',{x:mouth[0],z:mouth[1]+.9,rx:2.6,rz:2.3,y:AT.river+.035},mouth,1,3]]){const P=[p.x,p.y,p.z],way=[0,0,rich,kind],wide=[at[0],at[1]],ix=[],R=9,C=44;
  for(let i=1;i<=R;i++)for(let j=0;j<C;j++){const a=j/C*Math.PI*2,k=i/R*1.16,x=p.x+Math.sin(a)*p.rx*k,z=p.z+Math.cos(a)*p.rz*k,d=Math.hypot(x-at[0],z-at[1]);P.push(x,p.y,z);way.push(k,0,rich*Math.exp(-d*.42),kind);wide.push(at[0],at[1]);}
  for(let j=0;j<C;j++)ix.push(0,1+j,1+(j+1)%C);for(let i=0;i<R-1;i++)for(let j=0;j<C;j++){const a=1+i*C+j,b=1+i*C+(j+1)%C;ix.push(a,a+C,b,b,a+C,b+C);}add(name,P,way,wide,ix,3);}
 /* the spring on top, only seen from the air */
 {const P=[],way=[],wide=[],R=14;for(let i=0;i<=R;i++){const z=-5.6+(LIP.z+5.5)*i/R,w=z<-3.9?1.75*Math.sqrt(Math.max(.02,1-((z+3.9)/1.72)**2)):Math.max(LIP.half+.15,1.75+(z+3.9)*-.25);for(const u of[-1,0,1]){P.push(.22*Math.sin(z*.55+.6)+u*w,LIP.y+.10-.11*Math.max(0,(i-9)/5),z);way.push(u*.9,-1.2+i*.09,.05,1);wide.push(u*w,0);}}add('the spring',P,way,wide,net(R+1,3),3);}
 return {root,material:m,time,wind,land,end};}
