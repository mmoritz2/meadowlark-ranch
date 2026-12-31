/* Nine stones in a ring on Evening Island, one for each feather of Cirrus. In every stone a feather is cut, and when its own is found
   the cut begins to shine. Laid with the same hands as the towers (towers.js), so they are hewn and weathered like them. */
import {STANDING,isle} from './plan.mjs?v=sky-flights-1';
import {mason,die} from './towers.js?v=quick-change-1';
import {rockMaterial} from './rock.js?v=1';
const {sin,cos,PI,max,min}=Math;

/** a feather, cut with a chisel: the quill deep, the barbs short strokes; red is how deep, alpha where anything is cut at all */
function cut(T){const w=128,h=320,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),R=i=>{const v=sin(i*12.9898)*43758.5453;return v-Math.floor(v);},mid=u=>w/2+10*sin(u*2.4-.6);
 g.lineCap='round';for(const side of[-1,1])for(let i=0;i<15;i++){const u=.20+i/15*.68,l=(side<0?31:37)*Math.pow(sin(PI*Math.pow((u-.12)/.86,.85)),.6)*(.93+.12*R(i*2+side)),y=h*(1-u);g.strokeStyle='rgba(255,255,255,'+(.74+.26*R(i+side*5)).toFixed(2)+')';g.lineWidth=5.6-1.6*R(i*3+side);g.beginPath();g.moveTo(mid(u)+side*4,y);g.quadraticCurveTo(mid(u)+side*l*.62,y-l*.36,mid(u)+side*l,y-l*.86);g.stroke();}
 g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();for(let i=0;i<=20;i++){const u=.04+i/20*.90;g.lineTo(mid(u),h*(1-u));}g.stroke();
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}

export function createNineStones({G,feel,rock,haze}){
 const T=G.THREE,I=isle('evening'),q=feel.list.find(o=>o.I===I),root=new T.Group(),R=die(97),M=mason(),faces=[],solid=[];root.name='Sky islands | nine stones';
 STANDING.forEach((s,i)=>{const x=I.x+s.x,z=I.z+s.z,y=feel.top(q,x,z),e=new T.Euler((R()-.5)*.09,s.turn,(R()-.5)*.11,'YXZ'),v=new T.Vector3(),W=s.wide/2,H=s.high/2+.35,D=.20+.05*R(),lean=(R()-.5)*.16;
  const at=(a,b,c)=>{const k=1-.20*max(0,b)*(1+.5*lean*a);v.set(a*W*k+lean*(b+1)*.35,b*H+(b>0?.09*a*lean*8:0),c*D*(1-.18*max(0,b))).applyEuler(e);return [x+v.x,y+s.high/2-.35+v.y,z+v.z];};
  M.stone(at,R,[.13,.07,.20],.05,(p,ny)=>{const up=p[1]-y;return [255*(.55+.45*min(1,max(0,up/.7))),215,0,255*min(1,.55*max(0,1-up/.45)+.30*max(0,ny))];});
  faces.push({p:at(0,.12,1.0),e,k:min(s.wide*.60,s.high*.42)});solid.push({x,z,r:s.wide*.42,top:s.high});});
 const stones=new T.Mesh(M.build(T),rockMaterial(T,{map:rock.map,normal:rock.normalMap,stone:2,haze,blocks:true}));stones.name='Sky islands | the nine stones';stones.castShadow=stones.receiveShadow=true;stones.onBeforeRender=()=>{};root.add(stones);
 // what is cut into them, a finger's breadth in front of the stone; dark in the day and gold once its feather is found
 const N=faces.length,plate=new T.PlaneGeometry(1,2.5),lit=new T.InstancedBufferAttribute(new Float32Array(N),1),want=new Float32Array(N),time={value:0},m=new T.MeshStandardMaterial({name:'Sky islands | cut feather',map:cut(T),transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});plate.setAttribute('lit',lit);
 m.onBeforeCompile=sh=>{sh.uniforms.nsTime=time;sh.vertexShader='attribute float lit;varying float nsLit;varying float nsN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnsLit=lit;nsN=float(gl_InstanceID);');
  sh.fragmentShader='uniform float nsTime;varying float nsLit;varying float nsN;\n'+sh.fragmentShader.replace('#include <map_fragment>','float nsA=texture2D(map,vMapUv).a,nsE=texture2D(map,vMapUv+vec2(.010,-.006)).a;diffuseColor.rgb=mix(vec3(.060,.038,.026),vec3(.42,.27,.17),smoothstep(.0,.8,nsE-nsA+.12)*(1.-nsLit));diffuseColor.a*=nsA*.86;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat nsW=.82+.18*sin(nsTime*.9+nsN*1.7+vMapUv.y*2.);totalEmissiveRadiance+=mix(vec3(1.,.47,.10),vec3(1.,.80,.42),smoothstep(.45,1.,nsA))*nsLit*nsW*1.35;');};
 m.customProgramCacheKey=()=>'sky-nine-stones-1';
 const cuts=new T.InstancedMesh(plate,m,N),o=new T.Object3D();faces.forEach((f,i)=>{o.position.set(...f.p);o.rotation.copy(f.e);o.scale.set(f.k,f.k,1);o.translateZ(.012);o.updateMatrix();cuts.setMatrixAt(i,o.matrix);});cuts.name='Sky islands | feathers in the stones';cuts.receiveShadow=true;cuts.renderOrder=1;cuts.computeBoundingSphere();cuts.onBeforeRender=()=>{};cuts.raycast=()=>{};root.add(cuts);
 /** which of the nine shine: `have(i)` */
 function show(have,atOnce=false){for(let i=0;i<N;i++){want[i]=have(i)?1:0;if(atOnce)lit.array[i]=want[i];}lit.needsUpdate=true;}
 function tick(dt,t){time.value=t;let moved=false;for(let i=0;i<N;i++){const d=want[i]-lit.array[i];if(d){lit.array[i]=Math.abs(d)<.01?want[i]:lit.array[i]+d*(1-Math.exp(-dt*1.1));moved=true;}}if(moved)lit.needsUpdate=true;}
 /** nobody walks through a stone; whoever jumps over it does */
 function push(v,above,X,Z,r=.55){for(const s of solid){if(above>s.top-.15)continue;const dx=v.x-X-s.x,dz=v.z-Z-s.z,d=Math.hypot(dx,dz),m=s.r+r;if(d<m&&d>1e-4){v.x+=dx/d*(m-d);v.z+=dz/d*(m-d);}}}
 return {root,stones,cuts,solid,show,tick,push,get lit(){return Array.from(lit.array);}};}
