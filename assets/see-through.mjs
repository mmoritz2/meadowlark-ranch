// She always sees her horse and herself.
//
// The riding camera settles inside a tree crown when she flies low or rides through a wood.
// Leaves that hang between the eye and the animal then let go, one after the other, and
// come back when they no longer cover it. Leaves beside, behind and beyond the animal stay,
// and so does the shadow on the ground: the shadow pass has materials of its own.
//
// Everything that draws a tree imports this module under this one address and shares its
// uniforms. They are aimed once per frame, from the final camera (see aimSeeThrough in
// ranch3d.html), and work in view space, where the renderer already has every leaf.
// A picture from another eye (water mirror, portrait, headset) is recognised by its place
// and stays whole.
export const SEE_THROUGH=Object.freeze({profile:'see-through-1',
 clear:1.1,soft:1.85,     // the window in outlines of the animal: fully open, closed
 eyeClear:1.6,eyeSoft:3.6, // metres round the eye: fully open, closed
 barkClear:2.8,barkSoft:4.4, // a trunk lets go only this near the eye,
 branchClear:5.5,branchSoft:7.5, // thin branches further on; both only on the line to the animal
 pad:.42,                  // flesh and clothes round a joint, metres
 ease:.16,open:.09,close:.17}); // seconds
const {clear,soft,eyeClear,eyeSoft}=SEE_THROUGH;

/* at: the animal's middle in view space (x, y, depth) and how far the window is open.
   size: half its width and height there, then the depths where leaves begin and cease to stay.
   eye: where this picture is taken from, and the reach of the clear zone round it. */
const at=[0,0,1,0],size=[1,1,0,0],eye=[0,0,0,eyeSoft];
export const seeThroughUniforms={uSeeAt:{value:at},uSeeSize:{value:size},uSeeEye:{value:eye}};

const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** How open the window is at a point: right and up of the eye, depth in front of it. 0 whole, 1 gone. */
export function seeThroughOpen(x,y,depth,s={at,size,eye}){
 if(!(s.at[3]>0)||depth>Math.max(s.size[3],s.eye[3]))return 0;
 let open=0;
 if(depth>.05){
  const k=s.at[2]/depth,u=(x*k-s.at[0])/s.size[0],v=(y*k-s.at[1])/s.size[1];
  open=(1-step(clear*clear,soft*soft,u*u+v*v))*(1-step(s.size[2],s.size[3],depth));
 }
 return Math.max(open,1-step(s.eye[3]*(eyeClear/eyeSoft),s.eye[3],Math.hypot(x,y,depth)))*s.at[3];
}
/** Every leaf has a number of its own between 0 and 1 and lets go when the window is open that far. */
export const leafLetsGo=(open,own)=>open>.04+.92*own;

const f=v=>v.toFixed(4);
const VERTEX='uniform vec4 uSeeEye;varying float vSeeLeaf;\n';
const FRAGMENT=`uniform vec4 uSeeAt,uSeeSize,uSeeEye;varying float vSeeLeaf;
 float seeThroughOpen(vec3 p,float reach){
  float open=0.0;
  if(p.z>.05){
   vec2 q=(-p.xy*(uSeeAt.z/p.z)-uSeeAt.xy)/uSeeSize.xy;
   open=(1.0-smoothstep(${f(clear*clear)},${f(soft*soft)},dot(q,q)))*(1.0-smoothstep(uSeeSize.z,uSeeSize.w,p.z));
  }
  return max(open,1.0-smoothstep(reach*${f(eyeClear/eyeSoft)},reach,length(p)))*uSeeAt.w;
 }
 float seeThroughGrain(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.0,0.0),vec2(12.99,78.23)),dot(i+vec2(0.0,1.0),vec2(12.99,78.23)),dot(i+vec2(1.0),vec2(12.99,78.23))))*43758.55);
  return smoothstep(.18,.82,mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y));
 }
`;
const VERTEX_AT='#include <clipping_planes_vertex>',FRAGMENT_AT='#include <alphamap_fragment>';
function weave(shader,own,cut,reach='uSeeEye.w'){
 if(shader.fragmentShader.includes('vSeeLeaf'))return;
 for(const [k,mark]of[['vertexShader',VERTEX_AT],['fragmentShader',FRAGMENT_AT]])if(shader[k].split(mark).length!==2)throw Error('See-through window needs one '+mark);
 Object.assign(shader.uniforms,seeThroughUniforms);
 // Another eye than hers gets a number no window ever reaches.
 shader.vertexShader=VERTEX+shader.vertexShader.replace(VERTEX_AT,VERTEX_AT+`\n vSeeLeaf=distance(cameraPosition,uSeeEye.xyz)<.05?${own}:2.0;`);
 shader.fragmentShader=FRAGMENT+shader.fragmentShader.replace(FRAGMENT_AT,`${FRAGMENT_AT}
 if(vSeeLeaf<1.5&&uSeeAt.w>0.0&&vViewPosition.z<max(uSeeSize.w,uSeeEye.w)){
  float seeOpen=seeThroughOpen(vViewPosition,${reach});
  if(seeOpen>.04){${cut}}
 }`);
}
/** Leaves. corners: vertices to a leaf, which share one number. grain: for cards that carry a
 *  whole twig, how many tufts there are along the picture, so that a card thins out tuft by tuft. */
export function patchSeeThrough(shader,{corners=4,grain=0}={}){
 const own=corners?`float((uint(gl_VertexID/${corners|0})*2654435769u)>>16)/65535.0`:'0.5';
 const tufts=Array.isArray(grain)?`vec2(${f(grain[0])},${f(grain[1])})`:f(grain);
 weave(shader,own,`float seeOwn=vSeeLeaf;${grain?`
   #ifdef USE_MAP
    seeOwn=${corners?'mix(vSeeLeaf,':'('}seeThroughGrain(vMapUv*${tufts}+vSeeLeaf*37.0)${corners?',.6)':')'};
   #endif`:''}
   if(seeOpen>.04+.92*seeOwn)discard;`);
}
/** Wood lets go in a fine grain: a trunk only close to the eye, thin branches on the whole way. */
export function patchSeeThroughWood(shader,{thin=false}={}){
 const {barkClear,barkSoft,branchClear,branchSoft}=SEE_THROUGH,[a,b]=thin?[branchClear,branchSoft]:[barkClear,barkSoft];
 weave(shader,'0.0',`seeOpen*=1.0-smoothstep(${f(a)},${f(b)},length(vViewPosition));
   seeOpen=smoothstep(.3,.7,seeOpen); // the grain only on a narrow edge
   if(seeOpen>.04+.92*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;`,'uSeeEye.w*.5');
}
/** Adds the window to a finished material, after whatever its own hook does. */
export function seeThroughMaterial(material,patch,options){
 const made=material.onBeforeCompile,key=material.customProgramCacheKey.call(material);
 material.onBeforeCompile=function(shader,renderer){made.call(this,shader,renderer);patch(shader,options);};
 material.customProgramCacheKey=()=>key+'|'+SEE_THROUGH.profile+(patch===patchSeeThroughWood?'-wood':'')+JSON.stringify(options||0);
 return material;
}

/* ---------- aiming ---------- */
const state={strength:0,last:null,frames:0},shape=[0,0,0,0,0,0,0];
export const seeThroughState=state;
/** Once per frame, when the camera stands. points: x,y,z of her joints and the animal's in the
 *  world, one after the other; none closes the window. */
export function aimSeeThrough(dt,camera,points,count=points?points.length:0){
 const m=camera.matrixWorld.elements,v=camera.matrixWorldInverse.elements;
 if(!points)count=0; // the caller may still hand over the count of the last picture
 let shown=false,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9,mx=0,my=0,mz=0,n=0;
 for(let i=0;i+2<count;i+=3){
  const x=points[i],y=points[i+1],z=points[i+2],d=-(v[2]*x+v[6]*y+v[10]*z+v[14]);
  const vx=v[0]*x+v[4]*y+v[8]*z+v[12],vy=v[1]*x+v[5]*y+v[9]*z+v[13];mx+=vx;my+=vy;mz+=d;n++;
  if(!(d>.6))continue;
  const a=vx/d,b=vy/d;
  x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b);z0=Math.min(z0,d);z1=Math.max(z1,d);shown=true;
 }
 const cut=!state.last||Math.hypot(m[12]-state.last[0],m[13]-state.last[1],m[14]-state.last[2])>4;
 state.last=[m[12],m[13],m[14]];
 if(shown){
  // Inside a crown leaves also hang between tail and rider: they count until her middle, and
  // begin to stay from there to the far side of the animal.
  const depth=(z0+z1)/2,pad=SEE_THROUGH.pad;
  mx/=n;my/=n;mz/=n;
  const now=[(x0+x1)/2*depth-mx,(y0+y1)/2*depth-my,depth-mz,(x1-x0)/2*depth+pad,(y1-y0)/2*depth+pad,depth+.1-mz,z1+pad-mz];
  // Galloping legs and a nodding neck must not make the edge of the window tremble, so its shape
  // is eased; its place is not: it goes with the middle of the animal, also when the camera swings.
  const k=cut||!(state.strength>.001)?1:1-Math.exp(-dt/SEE_THROUGH.ease);
  for(let i=0;i<7;i++)shape[i]+=(now[i]-shape[i])*k;
  at[0]=mx+shape[0];at[1]=my+shape[1];at[2]=Math.max(.3,mz+shape[2]);
  size[0]=shape[3];size[1]=shape[4];size[2]=mz+shape[5];size[3]=mz+shape[6];
 }
 const goal=shown?1:0;
 state.strength+=(goal-state.strength)*(1-Math.exp(-dt/(goal?SEE_THROUGH.open:SEE_THROUGH.close)));
 if(Math.abs(goal-state.strength)<.004)state.strength=goal;
 at[3]=state.strength;eye[0]=m[12];eye[1]=m[13];eye[2]=m[14];eye[3]=Math.min(eyeSoft,Math.max(1.2,at[2]*.6));
 state.frames++;return state.strength;
}
/** Collects where the joints of a figure are; wings, tail and hair may be covered. The bones
 *  still stand where the last picture had them, so they are moved along with the figure. */
export function createFigureJoints(){
 let list=[],of=null,until=0,points=new Float32Array(3*96);
 const skip=/wing|feather|tail|mane|hair|groom|strand|finger|palm|thumb|index_|middle_|ring_|pinky|tongue|lip|eye|auge|lid|(^|[^a-z])(w|ik)_|IK|target|cont_|control|_end|leaf|^root$/i;
 return function joints(root,now){
  if(root!==of||now>until||now<until-2000){
   of=root;until=now+1000;list=[];const seen=new Set();
   const walk=o=>{if(!o.visible)return;if(o.isSkinnedMesh&&o.skeleton)for(const b of o.skeleton.bones)if(!seen.has(b)){seen.add(b);if(!skip.test(b.name))list.push(b);}for(const c of o.children)walk(c);};
   walk(root);if(list.length*3>points.length)points=new Float32Array(list.length*3);
  }
  const at=root.matrixWorld.elements,p=root.position,dx=p.x-at[12],dy=p.y-at[13],dz=p.z-at[14];
  let n=0;for(const b of list){const e=b.matrixWorld.elements;points[n++]=e[12]+dx;points[n++]=e[13]+dy;points[n++]=e[14]+dz;}
  joints.count=n;return points;
 };
}
