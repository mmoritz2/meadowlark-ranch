/* The things of the valley tales, all made here: a field gate, a tin lantern and its bent hook, old glass, two
   buckets, a rod and a paper boat. Timber wears the same surface as the arches it stands under. Metres. */
import {pile,plank,upright} from '../town-dress.mjs?v=phone-memory-1';
import {Pile,buildLantern,buildPanes} from '../wreath-road/art.js?v=christmas-fir-1';
export const LAMP_SIZE=1.55,LAMP_RING=-.205*LAMP_SIZE,FLAME=-.356*LAMP_SIZE;
const square=(w,e=.012)=>{const a=w/2,b=a-e;return[[b,a],[a,b],[a,-b],[b,-a],[-b,-a],[-a,-b],[-a,b],[-b,a]];};
const IRON='#2b2a29',OAK=['#8b7050','#957a58','#7f6648','#8f7454'];
export const plain=(m,shadow=true)=>{m.castShadow=shadow;m.receiveShadow=true;m.raycast=()=>{};m.userData.collisionIgnore=true;m.userData.fineGroundCover=true;return m;};

/** Everything of metal, wax and flame: the colour stands in the corners, the surface in `surf`, and `uLit` lights the candle. */
/** `lamp`: this tin has the light inside it, so the lamp that stands for its light must not shine on it from a finger's breadth. */
const dark=(T,sh)=>sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )','( 0 > 1 )'));
export function tinMaterial(T,lamp=false){
 const lit={value:0},time={value:0},m=new T.MeshStandardMaterial({name:'Valley tale | tin and iron',vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide});
 m.onBeforeCompile=sh=>{sh.uniforms.uLit=lit;sh.uniforms.uTime=time;
  sh.vertexShader='attribute vec4 surf;varying vec4 vSurf;varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSurf=surf;vAt=position;');
  sh.fragmentShader='uniform float uLit;uniform float uTime;varying vec4 vSurf;varying vec3 vAt;\nfloat vtN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n#define VTH(a) fract(sin(dot(i+a,vec3(127.1,311.7,74.7)))*43758.5453)\n return mix(mix(mix(VTH(vec3(0,0,0)),VTH(vec3(1,0,0)),f.x),mix(VTH(vec3(0,1,0)),VTH(vec3(1,1,0)),f.x),f.y),mix(mix(VTH(vec3(0,0,1)),VTH(vec3(1,0,1)),f.x),mix(VTH(vec3(0,1,1)),VTH(vec3(1,1,1)),f.x),f.y),f.z);}\n'+sh.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n float vtR=vtN(vAt*38.)*.6+vtN(vAt*110.)*.4;float vtOld=max(smoothstep(.52,.78,vtR)*step(.2,vSurf.y),vSurf.w*(.55+.6*vtR));diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.36*vtR),mix(vec3(.20,.105,.055),vec3(.30,.13,.05),vtR*vSurf.w),min(1.,vtOld*(.55+.45*vSurf.w)));')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vSurf.x+vtOld*.35+(vtR-.5)*.16,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y*(1.-vtOld*.7);')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float fl=uLit*(.92+.06*sin(uTime*9.)+.04*sin(uTime*23.));vec3 d=vec3(0.,${(-.356).toFixed(3)},0.)-vAt;totalEmissiveRadiance+=diffuseColor.rgb*vSurf.z*fl+diffuseColor.rgb*vec3(1.,.52,.18)*fl*1.6*step(vSurf.z,.01)/(1.+dot(d,d)*70.);}`);if(lamp)dark(T,sh);};
 m.customProgramCacheKey=()=>lamp?'valley-tin-lamp':'valley-tin-1';return {material:m,lit,time};
}
/* The feast's pile paints iron from a picture. Here there is none, so iron gets its own dark tone. */
class Tin extends Pile{at(p,n,u,v,tile,tint=[1,1,1],surf=[.6,0,0,0]){const k=tile==='iron'&&surf[1]>.5?.42:1;return super.at(p,n,u,v,tile,[tint[0]*k,tint[1]*k,tint[2]*k],surf);}}
const IRONS=[.62,.82,0,.38],RUST=[.8,.7,0,1],ZINC=[.44,.78,0,0],HEMP=[.95,0,0,0];

export function lantern(T,tin){
 const g=new T.Group();g.name='Valley tale | lantern';
 const p=new Tin();buildLantern(p,{fine:true,snow:false});const body=plain(new T.Mesh(p.geometry(T),tin.material));body.name='Lantern';
 const q=new Pile();buildPanes(q);q.i=q.i.slice(6);               // four panes there were; the storm kept one
 const glass=plain(new T.Mesh(q.geometry(T),glassMaterial(T,tin.lit)),false);glass.name='Lantern panes';glass.renderOrder=2;
 g.add(body,glass);g.scale.setScalar(LAMP_SIZE);return g;
}
/* Old glass: hardly there by day, and full of the flame at night. */
const glassMaterial=(T,lit)=>{const m=new T.MeshStandardMaterial({name:'Valley tale | old glass',color:'#bfe0dc',transparent:true,opacity:.24,depthWrite:false,roughness:.08,metalness:0,side:T.DoubleSide,envMapIntensity:1.4});
 m.onBeforeCompile=sh=>{sh.uniforms.uLit=lit;sh.vertexShader='varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vAt=position;');sh.fragmentShader='uniform float uLit;varying vec3 vAt;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n {vec3 d=vec3(0.,-.356,0.)-vAt;float f=1./(1.+dot(d,d)*95.);totalEmissiveRadiance+=vec3(1.,.50,.16)*uLit*f*.8;diffuseColor.a=mix(diffuseColor.a,.34,uLit*f);}');dark(T,sh);};m.customProgramCacheKey=()=>'valley-pane-1';return m;};

/** The arm on the west post: it holds the lantern out into the gateway. Counted from the post, half a metre over a rider's hand. */
export const ARM={y:2.62,x:.63};
export function arm(T,tin){
 const p=new Tin(),y=ARM.y,o={tint:[.9,.86,.8],surf:IRONS};
 p.tube([[.10,y+.10,0],[.30,y+.155,0],[.50,y+.13,0],[.585,y+.06,0],[ARM.x-.02,y+.004,0],[ARM.x+.012,y-.004,0],[ARM.x+.045,y+.03,0],[ARM.x+.04,y+.07,0]],.0115,9,'iron',o);
 p.tube([[.13,y-.16,0],[.24,y-.06,0],[.33,y+.05,0],[.39,y+.135,0]],.0085,8,'iron',o);p.box([.135,y-.03,0],[.012,.19,.028],'iron',o);for(const s of [-.15,.10])p.ball([.150,y+s,0],.016,8,6,'iron',[.8,.78,.74],IRONS);
 const m=plain(new T.Mesh(p.geometry(T),tin.material));m.name='Lamp arm';return m;
}
export function bentHook(T,tin){
 const p=new Tin(),o={tint:[.9,.86,.8],surf:RUST};
 p.tube([[-.24,.016,.03],[-.12,.018,.0],[.0,.022,.0],[.10,.05,.02],[.16,.10,.03],[.21,.09,.04],[.24,.035,.05]],.0125,9,'iron',o);p.box([-.25,.012,.03],[.055,.010,.030],'iron',{...o,rot:.1});p.ball([-.27,.026,.03],.012,8,5,'iron',[.8,.78,.74],RUST);
 const m=plain(new T.Mesh(p.geometry(T),tin.material));m.name='Bent hook';return m;
}
/** Splinters in a row, larger ones toward the far end. `floor(x,z)` is the ground, `from` and `to` are [x,z]. */
export function shards(T,from,to,floor){
 const P=[],C=[],r=n=>{const s=Math.sin(n*127.1+4.7)*43758.5453;return s-Math.floor(s);};
 for(let k=0;k<30;k++){const q=(k+r(k)*.7)/30,x=from[0]+(to[0]-from[0])*q+(r(k+20)-.5)*.30,z=from[1]+(to[1]-from[1])*q+(r(k+40)-.5)*.30,y=floor(x,z)+.03,s=.022+q*.022+r(k+60)*.026,a=r(k+80)*6.28,t=(r(k+90)-.5)*1.3,n=3+(k%3),Q=[],mid=[x,y+s*.25+.0034,z],put=(i,A)=>{P.push(...Q[i]);C.push(1,1,1,A);},rim=(i,k)=>{P.push(...Q[i].map((v,a)=>v+(mid[a]-v)*k+(k&&a===1?.0012:0)));if(k)C.push(1,1,1,.85);else C.push(.10,.30,.27,.95);};
  for(const h of [.0028,-.0028])for(let i=0;i<n;i++){const w=a+(i+.55*r(k*5+i))/n*6.28,l=s*(.55+.95*r(k*7+i)),c=Math.cos(w)*l;Q.push([x+c,y+h+c*t+l*.25,z+Math.sin(w)*l]);}
  // the pane is hardly there; what you see of old glass is its edge
  // a dark rim and a light line inside it: the one shows on snow, the other in the grass
  for(let i=1;i<n-1;i++)for(const v of [0,i+1,i])put(v,.30);for(let i=0;i<n;i++){const j=(i+1)%n;rim(i,0);rim(j,0);rim(j,.17);rim(i,0);rim(j,.17);rim(i,.17);}for(let i=0;i<n;i++){const j=(i+1)%n;for(const v of [i,j,n+i,j,n+j,n+i])put(v,.95);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.computeVertexNormals();g.computeBoundingSphere();
 const m=plain(new T.Mesh(g,new T.MeshStandardMaterial({name:'Valley tale | splinters',color:'#b4e0d4',vertexColors:true,transparent:true,depthWrite:false,roughness:.04,metalness:0,side:T.DoubleSide,envMapIntensity:2})),false);m.name='Old glass';return m;
}

/** Five bars, a brace and two straps. It hangs at the origin and reaches along +x. */
export const LEAF={length:5.06,open:.13};
export function gateLeaf(T,timber){
 const p=pile(T),L=LEAF.length,x0=.09,w=(l,h,d,x,y,z=0,shade=1,hex=OAK[0],e=.007,turn=null)=>p.add(plank(l,h,d,e),{at:[x,y,z],hex,shade,turn}),roll=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a);
 w(.115,1.42,.085,x0,.83,0,.94,OAK[2],.012);w(.095,1.24,.075,x0+L-.10,.76,0,.98,OAK[1],.01);
 [.20,.43,.68,.95,1.26].forEach((y,i)=>w(L-.12,i===4?.105:.088,i===4?.066:.03,x0+L/2-.02,y,i===4?0:.006,.92+.05*(i%3),OAK[i%4]));
 {const a=[x0+.05,.20],b=[x0+L*.52,1.22],l=Math.hypot(b[0]-a[0],b[1]-a[1]);w(l,.085,.028,(a[0]+b[0])/2,(a[1]+b[1])/2,-.026,.9,OAK[3],.006,roll(Math.atan2(b[1]-a[1],b[0]-a[0])));}
 {const a=[x0+L*.52,1.22],b=[x0+L-.12,.20],l=Math.hypot(b[0]-a[0],b[1]-a[1]);w(l,.080,.026,(a[0]+b[0])/2,(a[1]+b[1])/2,-.024,.86,OAK[2],.006,roll(Math.atan2(b[1]-a[1],b[0]-a[0])));}
 w(.080,1.04,.028,x0+L*.52,.72,.034,.96,OAK[1]);
 for(const y of [.43,1.22]){w(.62,.046,.010,x0+.25,y,.040,.6,IRON,.003);w(.62,.046,.010,x0+.25,y,-.045,.6,IRON,.003);w(.05,.07,.07,x0-.07,y,0,.6,IRON,.01);for(const k of [.12,.30,.48])w(.018,.018,.10,x0+k,y,0,.75,'#4a4744',.004);}
 w(.34,.026,.024,x0+L-.17,.95,-.036,.6,IRON,.005);w(.024,.10,.024,x0+L-.25,.985,-.045,.62,IRON,.004);for(const k of [-.26,-.10])w(.03,.06,.04,x0+L+k,.95,-.03,.55,IRON,.005);
 const m=plain(new T.Mesh(p.geometry(),timber));m.name='Barleyfold | field gate';return m;
}
/** Rails between the arch and the wall on both sides, so that the gate is worth shutting. `runs` = [[x0,x1],…] along one z. */
export function sideRails(T,timber,{runs,z,ground}){
 const p=pile(T),bar=(x0,x1,h,k)=>{const y0=ground(x0,z)+h,y1=ground(x1,z)+h,l=Math.hypot(x1-x0,y1-y0);p.add(plank(l,.10,.034,.007),{at:[(x0+x1)/2,(y0+y1)/2,z-.062],hex:OAK[k%4],shade:.9+.06*(k%3),turn:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(y1-y0,x1-x0))});};
 let k=0;for(const [a,b] of runs){const n=Math.max(2,Math.round((b-a)/2.1)),at=i=>a+(b-a)*i/n;for(let i=0;i<=n;i++){const x=at(i),y=ground(x,z);p.add(upright(square(.13,.014),[[-.4,1],[1.26,1],[1.32,.55]]),{at:[x,y,z],hex:OAK[(i+k)%4],shade:.9+.05*(i%2)});}
  for(let i=0;i<n;i++)for(const h of [.36,.74,1.12])bar(at(i)-.05,at(i+1)+.05,h,k++);}
 const m=plain(new T.Mesh(p.geometry(),timber));m.name='Barleyfold | gate rails';return m;
}

/** A tin pail standing on its head. */
export const PAIL=.40;
export function pail(T,tin){
 const p=new Tin(),R=q=>.168-.036*q,o=[.80,.84,.86];
 p.grid(14,28,(q,c)=>{const a=c*Math.PI*2,r=R(q)+(q<.05?.006:0)+.0035*Math.exp(-(((q-.30)/.022)**2))+.0035*Math.exp(-(((q-.72)/.022)**2));p.at([Math.cos(a)*r,q*PAIL,Math.sin(a)*r],[Math.cos(a),.09,Math.sin(a)],c,q,'plain',o,ZINC);},true);
 p.grid(5,28,(q,c)=>{const a=c*Math.PI*2,r=R(1)*(1-q)+.0001;p.at([Math.cos(a)*r,PAIL-(q>.12&&q<1?.012:0)+(q===0?.004:0),Math.sin(a)*r],[0,1,0],c,q,'plain',o.map(v=>v*.92),ZINC);},true);
 for(const s of [-1,1])p.ball([s*.168,.045,0],.02,8,6,'plain',[.6,.62,.64],ZINC,.8);
 const w=[];for(let i=0;i<=14;i++){const a=i/14*Math.PI;w.push([Math.cos(a)*.176,.043-Math.sin(a)*.028,Math.sin(a)*.185]);}p.tube(w,.0045,6,'plain',{tint:[.55,.56,.58],surf:ZINC});
 const m=plain(new T.Mesh(p.geometry(T),tin.material));m.name='Bucket on the jetty';return m;
}
/** The rod: from the hand out over the water. `tip` is where the line leaves it, in the rod's own space (+z is outward). */
export const ROD={butt:[0,.150,-.12],tip:[0,1.52,2.75],rest:[0,.487,.75]};
/** A forked iron for the rod to lie in: a fisher who waits has his hands free. It stands at the origin, the fork at `ROD.rest`. */
export function rodRest(T,tin){
 const p=new Tin(),y=ROD.rest[1]-.012,o={tint:[.9,.86,.8],surf:IRONS};p.tube([[0,0,0],[0,y-.07,0]],.0075,8,'iron',o);for(const s of [-1,1])p.tube([[0,y-.075,0],[s*.026,y-.045,0],[s*.034,y,0],[s*.036,y+.035,0]],.0065,7,'iron',o);p.box([0,.008,0],[.05,.016,.05],'iron',o);
 const m=plain(new T.Mesh(p.geometry(T),tin.material));m.name='Rod rest';return m;
}
export function rod(T,tin){
 const p=new Tin(),pts=[];for(let i=0;i<=16;i++){const q=i/16;pts.push([0,.150+1.63*q-.26*q*q*q,-.12+2.87*q]);}
 p.tube(pts,q=>q<.11?.0125:.0088-.0068*q,8,'plain',{tint:q=>q<.12?[.30,.20,.12]:[.62,.45,.25],surf:[.55,0,0,0]});p.ball([0,.355,.24],.024,10,8,'plain',[.42,.36,.24],[.3,.8,0,0]);
 const m=plain(new T.Mesh(p.geometry(T),tin.material));m.name="Rook's rod";return m;
}
export function floatAndLine(T,tin,from,to){
 const p=new Tin(),n=18,sag=.16,pts=[];for(let i=0;i<=n;i++){const q=i/n;pts.push([from[0]+(to[0]-from[0])*q,from[1]+(to[1]-from[1])*q-Math.sin(q*Math.PI)*sag,from[2]+(to[2]-from[2])*q]);}
 p.tube(pts,.0016,3,'plain',{tint:[.86,.88,.88],surf:HEMP,cap:false});p.ball([to[0],to[1]+.012,to[2]],.026,10,8,'plain',[.86,.16,.10],[.35,0,0,0],1.3);p.ball([to[0],to[1]+.045,to[2]],.013,8,6,'plain',[.95,.93,.88],[.4,0,0,0],1.5);
 const m=plain(new T.Mesh(p.geometry(T),tin.material),false);m.name='Fishing line';return m;
}
/** Folded from one sheet, with the lines of a letter still to be seen on its sides. */
export function paperBoat(T,tin){
 const p=new Tin(),W=[.93,.90,.82],INK=[.36,.38,.50],S=[.9,0,0,0],l=.19,b=.062,h=.075,tri=(a,q,c,t=W)=>{const u=[q[0]-a[0],q[1]-a[1],q[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],k=Math.hypot(...n)||1,N=n.map(x=>x/k),i=[a,q,c].map(o=>p.at(o,N,.5,.5,'plain',t,S));p.tri(...i);};
 for(const s of [-1,1]){const bow=[l,h*1.35,0],stern=[-l,h*1.35,0],k0=[l*.52,0,0],k1=[-l*.52,0,0],mid=[0,h*.92,s*b],out=[0,h*.42,s*b*.72];
  tri(k1,k0,out);tri(k0,bow,out);tri(k1,out,stern);tri(out,bow,mid);tri(out,mid,stern);
  tri([-l*.46,h*.8,s*.006],[l*.46,h*.8,s*.006],[0,h*2.75,0],W.map(v=>v*.97));                 // the sail
  for(let i=0;i<4;i++){const y=h*(.30+i*.13),z=s*(b*.55+i*.0055+.004),x=l*(.36+i*.05);p.box([-.01*i,y+.006,z],[x*.62,.0011,.0006],'plain',{tint:INK,surf:S});}}
 const m=plain(new T.Mesh(p.geometry(T),tin.material));m.name='Paper boat';return m;
}

/** A soft round spark or a far light. */
let dot=null;
export function spark(T,color,size){
 if(!dot){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,255,255,.85)');g.addColorStop(.42,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);dot=new T.CanvasTexture(c);dot.colorSpace=T.SRGBColorSpace;}
 const s=new T.Sprite(new T.SpriteMaterial({map:dot,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));s.material.name='Valley tale | light';s.scale.setScalar(size);s.raycast=()=>{};s.userData.tale=true;return s;
}
