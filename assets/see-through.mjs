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
export const SEE_THROUGH=Object.freeze({profile:'see-through-2',
 clear:1.04,soft:1.9,     // the window in outlines of the animal: fully open, closed
 wide:.42,high:.28,        // how much further it reaches in some directions: she is narrow and high, and without
                           // these lobes a dense crown would open like a corridor with straight walls
 eyeClear:1.6,eyeSoft:3.6, // metres round the eye: fully open, closed
 trunkClear:.95,trunkSoft:1.5,  // a trunk lets go only where it covers her,
 trunkNear:1.3,trunkGap:.5,     // and only this far before her middle: open, closed (metres)
 pad:.42,                  // flesh and clothes round a joint, metres
 ease:.16,open:.09,close:.17}); // seconds
const {clear,soft,wide,high,eyeClear,eyeSoft,trunkClear,trunkSoft,trunkNear,trunkGap}=SEE_THROUGH;

/* at: the animal's middle in view space (x, y, depth) and how far the window is open.
   size: half its width and height there, then the depths where leaves begin and cease to stay.
   eye: where this picture is taken from, and the reach of the clear zone round it. */
const at=[0,0,1,0],size=[1,1,0,0],eye=[0,0,0,eyeSoft];
export const seeThroughUniforms={uSeeAt:{value:at},uSeeSize:{value:size},uSeeEye:{value:eye}};

const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** How open the window is at a point: right and up of the eye, depth in front of it. 0 whole, 1 gone.
 *  lobe: 0 to 1, how much wider the window is in this direction. trunk: the narrower window of a trunk. */
export function seeThroughOpen(x,y,depth,s={at,size,eye},{lobe=0,trunk=false}={}){
 const reach=s.eye[3]*(trunk?.5:1);
 if(!(s.at[3]>0)||depth>Math.max(s.size[3],reach))return 0;
 const [a,b]=trunk?[trunkClear,trunkSoft]:[clear,soft],[near,far]=trunk?[s.size[2]-trunkNear,s.size[2]-trunkGap]:[s.size[2],s.size[3]];
 let open=0;
 if(depth>.05){
  const k=s.at[2]/depth,u=(x*k-s.at[0])/s.size[0]*(1-wide*lobe),v=(y*k-s.at[1])/s.size[1]*(1-high*lobe);
  open=(1-step(a*a,b*b,u*u+v*v))*(1-step(near,far,depth));
 }
 return Math.max(open,1-step(reach*(eyeClear/eyeSoft),reach,Math.hypot(x,y,depth)))*s.at[3];
}
/** Every leaf has a number of its own between 0 and 1 and lets go when the window is open that far.
 *  Many go early, because in a dense crown one leaf still hides behind the other and the rim would be
 *  a wall. The last ones do not wait to the end: a single leaf would hang in the open sky. */
export const leafLetsGo=(open,own)=>open>.04+.82*own*Math.sqrt(own);
/** Wood breaks off along a torn edge: rough is the grain at that spot, 0 to 1. */
export const woodLetsGo=(open,rough)=>open>.36+.28*rough;

const f=v=>v.toFixed(4);
const UNIFORMS='uniform vec4 uSeeAt,uSeeSize,uSeeEye;\n';
// p is vViewPosition: from the point to the eye. The lobes belong to the direction one looks in,
// so all leaves along a line of sight share them, and they stay with the land when the eye turns.
const OPEN=`float seeThroughOpen(vec3 p,float reach,vec2 rim,vec2 ends){
  float open=0.0,far=length(p);
  if(p.z>.05){
   vec2 q=(-p.xy*(uSeeAt.z/p.z)-uSeeAt.xy)/uSeeSize.xy;
   if(dot(q,q)<rim.y*${f(1/(1-wide)**2)}&&p.z<ends.y){
    vec3 d=p*mat3(viewMatrix)/far;
    float lobe=.5+.25*(sin(d.x*23.0+2.0*sin(d.y*31.0+d.z*17.0))+sin(d.z*27.0-d.y*19.0+2.0*sin(d.x*29.0-d.z*13.0)));
    q*=1.0-vec2(${f(wide)},${f(high)})*lobe;
    open=(1.0-smoothstep(rim.x,rim.y,dot(q,q)))*(1.0-smoothstep(ends.x,ends.y,p.z));
   }
  }
  return max(open,1.0-smoothstep(reach*${f(eyeClear/eyeSoft)},reach,far))*uSeeAt.w;
 }
 #define SEE_LEAF(p) seeThroughOpen(p,uSeeEye.w,vec2(${f(clear*clear)},${f(soft*soft)}),uSeeSize.zw)
 #define SEE_TRUNK(p) seeThroughOpen(p,uSeeEye.w*.5,vec2(${f(trunkClear**2)},${f(trunkSoft**2)}),uSeeSize.zz-vec2(${f(trunkNear)},${f(trunkGap)}))
`;
const FRAGMENT=UNIFORMS+OPEN+`varying float vSeeLeaf;
 float seeThroughGrain(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.0,0.0),vec2(12.99,78.23)),dot(i+vec2(0.0,1.0),vec2(12.99,78.23)),dot(i+vec2(1.0),vec2(12.99,78.23))))*43758.55);
  return smoothstep(.18,.82,mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y));
 }
`;
const VERTEX_AT='#include <clipping_planes_vertex>',FRAGMENT_AT='#include <alphamap_fragment>';
function weave(shader,own,cut,{open='SEE_LEAF(vViewPosition)',reach='vViewPosition.z<max(uSeeSize.w,uSeeEye.w)',head='uniform vec4 uSeeEye;varying float vSeeLeaf;\n',more=''}={}){
 if(shader.fragmentShader.includes('vSeeLeaf'))return;
 for(const [k,mark]of[['vertexShader',VERTEX_AT],['fragmentShader',FRAGMENT_AT]])if(shader[k].split(mark).length!==2)throw Error('See-through window needs one '+mark);
 Object.assign(shader.uniforms,seeThroughUniforms);
 // Another eye than hers gets a number no window ever reaches.
 shader.vertexShader=head+shader.vertexShader.replace(VERTEX_AT,VERTEX_AT+`\n vSeeLeaf=distance(cameraPosition,uSeeEye.xyz)<.05?${own}:2.0;${more}`);
 shader.fragmentShader=FRAGMENT+shader.fragmentShader.replace(FRAGMENT_AT,`${FRAGMENT_AT}
 if(vSeeLeaf<1.5&&uSeeAt.w>0.0&&(${reach})){
  float seeOpen=${open};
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
   if(seeOpen>.04+.82*seeOwn*sqrt(seeOwn))discard;`);
}
/* Thin wood comes in pieces (assets/branch-pieces.mjs): seeTwig is the middle of a short one, or
   belongs to a long one; seeFrom and seeTo are the ends of the long piece itself, or of the one that
   carries the twig. A piece that has lost most of its length goes altogether, with its twigs, and
   nothing is left hanging in the sky. */
const PIECES=UNIFORMS+OPEN+'attribute vec4 seeTwig;attribute vec3 seeFrom,seeTo;varying float vSeeLeaf,vSeePiece;\n';
const PIECE=`
 vSeePiece=0.0;
 if(seeTwig.w>1.5&&uSeeAt.w>0.0&&vSeeLeaf<1.5){
  mat4 seeM=modelViewMatrix;
  #ifdef USE_INSTANCING
   seeM=seeM*instanceMatrix;
  #endif
  vec3 seeA=-(seeM*vec4(seeFrom,1.0)).xyz,seeB=-(seeM*vec4(seeTo,1.0)).xyz;
  if(min(seeA.z,seeB.z)<max(uSeeSize.w,uSeeEye.w)){
   for(int i=0;i<6;i++)vSeePiece+=smoothstep(.36,.64,SEE_LEAF(mix(seeA,seeB,(float(i)+.5)/6.0)));
   vSeePiece=smoothstep(2.4,3.6,vSeePiece);
   if(seeTwig.w>2.5)vSeePiece=max(vSeePiece,SEE_LEAF(-(seeM*vec4(seeTwig.xyz,1.0)).xyz));
  }
 }`;
/* The limbs of a trunk are one piece with it. There seeFrom and seeTo are places on the same limb,
   some way down and some way up: where both are gone, the bit in between goes too. */
const LIMB=`
 vSeePiece=0.0;
 if(seeTwig.w>3.5&&uSeeAt.w>0.0&&vSeeLeaf<1.5){
  mat4 seeM=modelViewMatrix;
  #ifdef USE_INSTANCING
   seeM=seeM*instanceMatrix;
  #endif
  vec3 seeA=-(seeM*vec4(seeFrom,1.0)).xyz;
  if(seeA.z<uSeeSize.z){vSeePiece=SEE_TRUNK(seeA);if(vSeePiece>.0)vSeePiece=min(vSeePiece,SEE_TRUNK(-(seeM*vec4(seeTo,1.0)).xyz));}
 }`;
/** Wood breaks off along a torn edge: a trunk where it covers the animal, thin branches wherever
 *  the leaves let go. thin, limbs: the geometry knows its pieces (branch-pieces.mjs). */
export function patchSeeThroughWood(shader,{thin=false,limbs=false}={}){
 if(shader.fragmentShader.includes('vSeeLeaf'))return;
 weave(shader,'0.0',`if(seeOpen>.36){
    vec3 seeP=(cameraPosition-vViewPosition*mat3(viewMatrix))*vec3(11.0,8.0,11.0);
    float seeRough=.45*seeThroughGrain(seeP.xy+seeP.zz*.7)+.33*seeThroughGrain(seeP.zy*2.1+seeP.xx*.6+7.3)+.22*seeThroughGrain(seeP.xy*4.7+seeP.zx*3.1+2.9);
    float seeDot=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(seeOpen>.36+.28*mix(seeRough,seeDot,.12))discard;
   }`,thin?{head:PIECES,more:PIECE,open:'max(SEE_LEAF(vViewPosition),vSeePiece)',reach:'vViewPosition.z<max(uSeeSize.w,uSeeEye.w)||vSeePiece>.3'}:limbs?{head:PIECES,more:LIMB,open:'max(SEE_TRUNK(vViewPosition),vSeePiece)'}:{open:'SEE_TRUNK(vViewPosition)'});
 if(thin||limbs)shader.fragmentShader='varying float vSeePiece;\n'+shader.fragmentShader;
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
