/* Hoofprints and boot prints: hollows that stay in snow, sand and bare earth where a hoof or a boot really stood.
 *
 * A print is one small tile lying on the ground. It has no colour of its own: it multiplies what is drawn under it by how
 * much lighter or darker the ground gets there, worked out from the shape of the hollow (made below, no picture is loaded),
 * the sun, the sky and the shadows of the world. So the same tile is a print in white snow, in yellow sand or in brown
 * earth, at noon and in the evening. All prints are one draw call; the oldest ones close again when new ones come. */
const HOOF=.24,BOOT=.34;                      // metres across one tile
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const noise=(()=>{const h=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};return (x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=smooth(0,1,x-X),v=smooth(0,1,y-Y);return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v;};})();
/** How far outside (+) or inside (-) the edge of the hoof a place lies, in metres. The toe looks along +z. */
export function hoofEdge(x,z){const w=z<0?.066-.010*smooth(0,.07,-z):.066,q=Math.hypot(x/w,(z+.004)/.073);return (q-1)*.068;}
export function bootEdge(x,z){const ball=(Math.hypot((x-.004)/.047,(z-.055)/.078)-1)*.05,heel=(Math.hypot((x+.002)/.034,(z+.095)/.044)-1)*.036,waist=Math.max(Math.abs(x)-.027+.006*Math.cos(z*30),Math.abs(z+.03)-.07),k=.018,both=(a,b)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.min(a,b)-h*h*k*.25;};return both(both(ball,heel),waist);}
/** The height of the ground in a print, in metres; 0 is the untouched ground. */
export function hoofHeight(x,z){
 const e=hoofEdge(x,z),crumb=noise(x*95+7,z*95+3)-.5,edge=e+crumb*.006,inside=1-smooth(-.013,.007,edge);
 let deep=.021;
 deep+=.0035*smooth(-.032,-.014,e)*smooth(-.075,-.05,z);              // the shoe presses deepest
 const along=(z+.066)/.074,frog=Math.max(0,1-along)*.030;if(along>0&&along<1.05)deep-=.0065*(1-smooth(frog*.35,frog+.009,Math.abs(x)))*smooth(0,.3,along);   // the frog, a wedge from the heels
 const rim=.0075*Math.exp(-(((edge-.013)/.010)**2))*(.45+.9*noise(x*42+19,z*42+5));
 // It leans in at the heels and throws a little of the ground out in front of the toe; crumbs fall back in.
 return -(deep-.05*z)*inside*(1+.22*crumb)+(rim+.0035*(noise(x*70+3,z*70+41)-.35)*inside)*(1-inside*.6)+.004*Math.exp(-(((edge-.022)/.016)**2))*smooth(.0,.07,z)*noise(x*60,z*60);
}
export function bootHeight(x,z){
 const e=bootEdge(x,z),crumb=noise(x*95+31,z*95+13)-.5,edge=e+crumb*.005,inside=1-smooth(-.011,.006,edge),waist=smooth(-.062,-.04,z)*(1-smooth(-.022,.004,z));
 const tread=.0035*smooth(.1,.5,Math.sin(z*330)*(1-waist))*(1-smooth(-.010,-.004,e)),deep=.018-.007*waist-tread;
 return -deep*inside*(1+.1*crumb)+.006*Math.exp(-(((edge-.011)/.009)**2))*(.45+.9*noise(x*42+3,z*42+27))*(1-inside);
}
const SLOPE=1.6,LOW=-.034,HIGH=.014;           // what the picture's channels span
/** Slopes, how much sky a place misses, and the height, for both kinds of prints side by side. */
export function reliefPixels(size=128){
 const out=new Uint8Array(size*2*size*4);
 for(const [k,metres,height] of [[0,HOOF,hoofHeight],[1,BOOT,bootHeight]]){
  const step=metres/size,H=new Float32Array(size*size),at=(i,j)=>H[Math.min(size-1,Math.max(0,j))*size+Math.min(size-1,Math.max(0,i))];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){const x=(i+.5)*step-metres/2,z=(j+.5)*step-metres/2,fade=smooth(metres/2,metres/2-.014,Math.max(Math.abs(x),Math.abs(z)));H[j*size+i]=height(x,z)*fade;}
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const h=at(i,j),o=(j*size*2+i+k*size)*4;let shut=0,n=0;
   for(let a=0;a<12;a++)for(const r of [.008,.018,.032]){const g=r/step,c=Math.cos(a*Math.PI/6),s=Math.sin(a*Math.PI/6);shut+=Math.max(0,at(Math.round(i+c*g),Math.round(j+s*g))-h)/r;n++;}
   const sx=(at(i+1,j)-at(i-1,j))/(2*step),sz=(at(i,j+1)-at(i,j-1))/(2*step),byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
   out[o]=byte(.5+.5*sx/SLOPE);out[o+1]=byte(.5+.5*sz/SLOPE);out[o+2]=byte(1-Math.min(1,shut/n*.85+Math.max(0,-h-.006)*4.5));out[o+3]=byte((h-LOW)/(HIGH-LOW));
  }
 }
 return out;
}
const VERTEX=`
attribute vec4 how;                             // which kind, how deep, its number, how white the ground is
uniform float head,most;uniform vec3 sunWay;
varying vec2 vAt;varying vec3 vHow;varying vec3 vSun;varying vec3 vEye;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
 #include <beginnormal_vertex>
 #include <defaultnormal_vertex>
 #include <begin_vertex>
 #include <project_vertex>
 #include <worldpos_vertex>
 #include <shadowmap_vertex>
 vAt=vec2((position.x+.5+how.x)*.5,position.z+.5);
 vHow=vec3(how.y,(1.-smoothstep(most*.8,most-6.,head-how.z))*(1.-smoothstep(38.,60.,-mvPosition.z)),how.w);
 mat3 tile=mat3(normalize(instanceMatrix[0].xyz),normalize(instanceMatrix[1].xyz),normalize(instanceMatrix[2].xyz));
 vSun=sunWay*tile;vEye=(cameraPosition-(instanceMatrix*vec4(position,1.)).xyz)*tile/length(instanceMatrix[0].xyz);
}`,FRAGMENT=`
uniform sampler2D relief;uniform float sunPower,skyPower;
varying vec2 vAt;varying vec3 vHow;varying vec3 vSun;varying vec3 vEye;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
vec2 dx,dy;
vec4 reliefAt(vec2 at){return texture2DGradEXT(relief,at,dx,dy);}
float highAt(vec2 at){return reliefAt(at).a*${(HIGH-LOW).toFixed(4)}+${LOW.toFixed(4)};}
#define HOOF ${HOOF.toFixed(3)}
#define BOOT ${BOOT.toFixed(3)}
vec2 inCell(vec2 at){return vec2(vAt.x<.5?min(at.x,.498):max(at.x,.502),at.y);}
void main(){
 if(vHow.y<.004)discard;
 dx=dFdx(vAt);dy=dFdy(vAt);float cell=vAt.x<.5?HOOF:BOOT,deep=vHow.x;
 // The eye looks into the hollow: the wall next to it hides behind its edge, the far one shows.
 vec3 eye=normalize(vEye);vec2 lean=-eye.xz/max(eye.y,.16)/cell*vec2(.5,1.),at=vAt,last=vAt;float gap=0.,before=0.;
 if(gl_FragCoord.w>.05)for(int i=0;i<9;i++){float down=float(i)*.0034*deep;at=inCell(vAt+lean*down);gap=highAt(at)*deep+down;if(gap>=0.&&i>0)break;last=at;before=gap;}
 if(gap>before)at=mix(last,at,clamp(-before/max(gap-before,1e-4),0.,1.));
 vec4 r=reliefAt(at);float high=r.a*${(HIGH-LOW).toFixed(4)}+${LOW.toFixed(4)};
 vec3 n=normalize(vec3((.5-r.x)*${(2*SLOPE).toFixed(2)}*deep,1.,(.5-r.y)*${(2*SLOPE).toFixed(2)}*deep));
 float flatSun=max(vSun.y,.0),sunny=max(dot(n,vSun),0.);
 // The edge of the hollow stands between its floor and a low sun.
 vec2 way=vSun.xz/max(length(vSun.xz),.001);float rise=max(vSun.y,.02)/max(length(vSun.xz),.05),behind=0.;
 for(int i=1;i<4;i++){float far=float(i)*.011;behind=max(behind,(highAt(inCell(at+way*far/cell*vec2(.5,1.)))-high)*deep-far*rise);}
 sunny*=1.-smoothstep(.0,.009,behind);
 sunny=mix(sunny,flatSun,vHow.z*.22);                                              // light goes through the edge of snow and round it
 float sun=sunPower*getShadowMask(),dark=mix(1.,r.z,min(1.2,deep)*(1.-.15*vHow.z));
 vec3 sky=skyPower*pow(vec3(dark),mix(vec3(1.05),vec3(1.05,.82,.58),vHow.z));      // light deep in snow is blue
 float floorAt=smoothstep(-.004,-.016,high)*min(1.,deep);
 vec3 f=min((sky+sun*sunny)/(skyPower+sun*flatSun),vec3(1.38));
 f*=mix(vec3(1.),mix(vec3(.72,.69,.66),vec3(.77,.83,.91),vHow.z),floorAt);        // pressed earth is darker, pressed snow hardly
 gl_FragColor=vec4(mix(vec3(1.),f,vHow.y),1.);
}`;
let shape=null;                               // one picture of the hollows for all of them
/** `most` prints lie there at a time. `heightAt(x,z)` is the ground; `kindAt(x,z)` answers null or {deep, white, lift}: how deep a hoof
 * sinks in there, how white the ground is, and how high above `heightAt` its surface is drawn. */
export function createHoofPrints({THREE,scene,heightAt,kindAt,most:PRINTS=720}){
 const T=THREE,g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),how=new T.InstancedBufferAttribute(new Float32Array(PRINTS*4),4),relief=shape||=new T.DataTexture(reliefPixels(),256,128,T.RGBAFormat);
 how.setUsage(T.DynamicDrawUsage);g.setAttribute('how',how);relief.generateMipmaps=true;relief.minFilter=T.LinearMipmapLinearFilter;relief.magFilter=T.LinearFilter;relief.anisotropy=4;relief.needsUpdate=true;
 const uniforms=T.UniformsUtils.merge([T.UniformsLib.lights,{head:{value:0},most:{value:PRINTS},sunWay:{value:new T.Vector3(0,1,0)},sunPower:{value:2},skyPower:{value:1},relief:{value:null}}]);uniforms.relief.value=relief;
 const m=new T.ShaderMaterial({name:'Hoof prints | snow',uniforms,vertexShader:VERTEX,fragmentShader:FRAGMENT,lights:true,transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 const mesh=new T.InstancedMesh(g,m,PRINTS);mesh.name='Hoof prints';mesh.count=1;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.renderOrder=1.2;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const M=new T.Matrix4().makeScale(0,0,0);mesh.setMatrixAt(0,M);how.setXYZW(0,0,0,-PRINTS,0);scene.add(mesh);     // one empty print, so the way to draw them is ready before the first hoof lands
 let head=0,sun=null,hemi=null;const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();
 const touch=(a,n,i)=>{if(a.updateRanges.length>64){a.clearUpdateRanges();a.addUpdateRange(0,PRINTS*n);}else a.addUpdateRange(i*n,n);a.needsUpdate=true;};
 /** kind 0 = hoof, 1 = boot; `way` = [sin,cos] of where the toe points; `size` 1 = a riding horse */
 function press(kind,x,z,way,size=1,force=1){
  const on=kindAt(x,z);if(!on||!(on.deep>0))return false;const y=heightAt(x,z);if(!Number.isFinite(y))return false;
  const d=.09,sx=(heightAt(x+d,z)-heightAt(x-d,z))/(2*d),sz=(heightAt(x,z+d)-heightAt(x,z-d))/(2*d);if(!(Math.hypot(sx,sz)<1.2))return false;
  Y.set(-sx,1,-sz).normalize();Z.set(way[0],0,way[1]);Z.addScaledVector(Y,-Z.dot(Y)).normalize();X.crossVectors(Y,Z);
  // A hoof set down in an earlier print wipes that one out: at a walk and a trot the hind foot often does.
  for(let k=Math.max(0,head-90);k<head;k++){const j=k%PRINTS,a=mesh.instanceMatrix.array,o=j*16;if(how.getY(j)>0&&Math.hypot(a[o+12]-x,a[o+14]-z)<.12*size){how.setY(j,0);touch(how,4,j);}}
  const s=(kind?BOOT:HOOF)*size,i=head%PRINTS;M.makeBasis(X.multiplyScalar(s),Y,Z.multiplyScalar(s));{const up=(on.lift||0)+.006;M.setPosition(x+Y.x*up,y+Y.y*up,z+Y.z*up);}
  mesh.setMatrixAt(i,M);how.setXYZW(i,kind,on.deep*force,head,on.white||0);
  touch(mesh.instanceMatrix,16,i);touch(how,4,i);
  head++;uniforms.head.value=head;mesh.count=Math.min(PRINTS,head);return true;
 }
 const low=new T.Vector3();
 /** A hoof that has just come down (hoof-touch.mjs). */
 function hoof({soles,y,heading,fore,speed}){
  let x=0,z=0,n=0;for(const o of soles){x+=o.x;z+=o.z;n++;}x/=n;z/=n;if(Math.abs(heightAt(x,z)-y)>.7)return false;
  let r=0;for(const o of soles)r+=Math.hypot(o.x-x,o.z-z);r/=n;
  return press(0,x,z,heading,Math.max(.55,Math.min(1.7,r/.066*(fore?1:.95))),Math.min(1.25,.92+speed*.03));
 }
 function light(){
  if(!sun){sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)||scene.children.find(o=>o.isDirectionalLight);hemi=scene.children.find(o=>o.isHemisphereLight);if(!sun||!hemi)return;}
  uniforms.sunWay.value.copy(sun.position).sub(low.copy(sun.target.position)).normalize();uniforms.sunPower.value=sun.intensity;uniforms.skyPower.value=Math.max(.05,hemi.intensity*.62);
 }
 return {mesh,press,hoof,light,clear(){head=0;uniforms.head.value=0;mesh.count=1;mesh.setMatrixAt(0,M.makeScale(0,0,0));mesh.instanceMatrix.clearUpdateRanges();how.clearUpdateRanges();mesh.instanceMatrix.needsUpdate=true;},get pressed(){return head;}};
}
