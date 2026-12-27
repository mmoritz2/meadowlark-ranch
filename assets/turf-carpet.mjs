import {installPastureLighting} from './pasture-lighting.mjs?v=grass-volume-1';
// Short, dense turf round the rider: the layer between the ground's painted
// grass and the tall pasture tufts, so a lawn has blades and a track has a ragged
// verge. Every tuft is placed by the vertex shader on a grid fixed to the world;
// the CPU only keeps a 64 x 64 window of ground height, growth and colour.
export const TURF_CARPET=Object.freeze({window:64,texel:.625,ahead:5,budget:2.2,near:{reach:8.4,spacing:.128,grid:134,blades:5,height:.058},far:{reach:18.4,spacing:.285,grid:130,blades:4,height:.074}});
const TAU=Math.PI*2,Q=TURF_CARPET;
function tuft(T,ring,far){
 const P=[],N=[],C=[],U=[];
 for(let k=0;k<ring.blades;k++){const a=k*2.4,r=ring.spacing*(.18+.34*((k*.618)%1)),x=Math.cos(a)*r,z=Math.sin(a)*r,face=a+1.1+k*.7,w=(far?.0115:.0046)*(1+.3*(k%2)),h=.72+.28*((k*.382+.2)%1),lean=.42+.3*((k*.27)%1),lx=Math.cos(a+.5)*lean,lz=Math.sin(a+.5)*lean;
  const sx=Math.cos(face)*w,sz=Math.sin(face)*w,n=1/Math.hypot(lx*.55,1,lz*.55);
  P.push(x-sx,0,z-sz,x+sx,0,z+sz,x+lx*ring.height,h,z+lz*ring.height);
  for(const t of [0,0,1]){N.push(lx*.55*n,n,lz*.55*n);U.push(.5,t);const s=t?(far?1.08:1.0):.56;C.push(s*(t&&k===3?1.12:.96),s,s*(t?.78:.9));}}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
 g.setAttribute('turfRing',new T.InstancedBufferAttribute(new Float32Array([ring.spacing,ring.grid,ring.reach,far?Q.near.reach:0]),4,false,1e8));
 g.instanceCount=ring.grid*ring.grid;g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);return g;
}
const VERTEX=`
  attribute vec4 turfRing;uniform highp sampler2D turfCover;uniform sampler2D turfField;uniform vec2 turfRider;uniform float turfTime;
  vec3 turfHash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
  vec4 turfTexel(vec2 c){return texelFetch(turfCover,ivec2(mod(c,${Q.window}.0)),0);}
  vec3 turfTint(float v){return vec3(floor(v/65536.0),mod(floor(v/256.0),256.0),mod(v,256.0))/255.0;}
`;
const PLACE=`
  float turfId=float(gl_InstanceID);
  vec2 turfCell=floor(turfRider/turfRing.x)+vec2(mod(turfId,turfRing.y),floor(turfId/turfRing.y))-floor(turfRing.y*.5);
  vec3 turfRoll=turfHash(turfCell+vec2(turfRing.w*7.0+311.0,127.0));
  vec2 turfAt=(turfCell+turfRoll.xy)*turfRing.x;
  float turfFar=distance(turfAt,turfRider);
  vec2 turfUV=turfAt/${Q.texel},turfI=floor(turfUV),turfF=turfUV-turfI;
  vec4 t00=turfTexel(turfI),t10=turfTexel(turfI+vec2(1,0)),t01=turfTexel(turfI+vec2(0,1)),t11=turfTexel(turfI+vec2(1,1));
  float turfY=mix(mix(t00.x,t10.x,turfF.x),mix(t01.x,t11.x,turfF.x),turfF.y);
  float turfGrowth=mix(mix(t00.y,t10.y,turfF.x),mix(t01.y,t11.y,turfF.x),turfF.y);
  vec2 turfSlope=vec2(t10.x+t11.x-t00.x-t01.x,t01.x+t11.x-t00.x-t10.x)*${(.5/Q.texel).toFixed(4)};
  // The field maps home; past its edge there is no track or shore to keep from.
  vec4 turfMap=max(abs(turfAt.x),abs(turfAt.y))>499.0?vec4(1.0,1.0,0.0,0.0):texture2D(turfField,(turfAt+500.0)/1000.0);
  // Blades creep over the track edge and thin out where feet and water win.
  float turfTrack=turfMap.r*12.0-3.0,turfShore=turfMap.g*16.0-4.0;
  turfGrowth*=smoothstep(-.62,.10,turfTrack-(turfRoll.z-.35)*.70)*smoothstep(.30,1.0,turfShore)*(1.0-smoothstep(.18,.52,turfMap.b));
  float turfLush=turfGrowth;
  // Poor ground carries fewer tufts, not smaller ones.
  turfGrowth*=smoothstep(turfRoll.z-.12,turfRoll.z+.12,turfGrowth*1.25);
  turfGrowth*=1.0-smoothstep(turfRing.z*.68,turfRing.z,turfFar);
  // The wide blades of the outer ring are drawn for the distance: close to the eye they would be pale spikes.
  if(turfRing.w>0.0)turfGrowth*=smoothstep(turfRing.w*.66,turfRing.w*.96,turfFar)*smoothstep(3.0,5.5,distance(turfAt,cameraPosition.xz));
  turfGrowth*=smoothstep(.0,.35,turfGrowth);
  float turfTurn=turfRoll.z*${TAU.toFixed(5)};mat2 turfSpin=mat2(cos(turfTurn),sin(turfTurn),-sin(turfTurn),cos(turfTurn));
  float turfTall=(.55+.62*fract(turfRoll.x*7.3+turfRoll.y*3.1))*turfGrowth;
  vec3 turfTone=turfTint(turfF.x<.5?(turfF.y<.5?t00.z:t01.z):(turfF.y<.5?t10.z:t11.z));
  vColor=color*turfTone*(.84+.26*turfRoll.y)*mix(.72,1.0,smoothstep(.25,.95,turfLush));
`;
export function installTurfCarpet({THREE:T,scene,field,coverAt,rider,camera=null,quality,time,vr=()=>false}){
 const ambient=Math.random;let id=.731;Math.random=()=>(id=(id+.6180339887)%1);
 const n=Q.window,data=new Float32Array(n*n*4),keys=new Array(n*n).fill(null),color=new T.Color();
 const state={meshes:[],evaluations:0,refreshes:0,errors:[],triangles:0,dispose,invalidate(){keys.fill(null);cx=cz=Infinity;}};
 let cx=Infinity,cz=Infinity,cover,material;const eye=new T.Vector3(),focus={x:0,z:0};
 try{
  cover=new T.DataTexture(data,n,n,T.RGBAFormat,T.FloatType);cover.name='Turf height, growth and colour';cover.minFilter=cover.magFilter=T.NearestFilter;cover.generateMipmaps=false;cover.colorSpace=T.NoColorSpace;cover.needsUpdate=true;
  const uniforms={turfCover:{value:cover},turfField:{value:field},turfRider:{value:new T.Vector2()},turfTime:{value:0}};
  material=new T.MeshStandardMaterial({name:'Short turf carpet',vertexColors:true,side:T.DoubleSide,roughness:1,envMapIntensity:.6});
  material.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uniforms);
   sh.vertexShader=VERTEX+sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n'+PLACE)
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal.xz=turfSpin*objectNormal.xz*.6;objectNormal=normalize(objectNormal+vec3(-turfSlope.x,0.0,-turfSlope.y));')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     float turfSway=sin(turfTime*1.9+turfAt.x*.31+turfAt.y*.22)*.10*position.y;
     vec2 turfReach=turfSpin*transformed.xz*sqrt(turfGrowth);
     transformed=vec3(turfAt.x+turfReach.x+turfSway*turfTall*.06,turfY-.012+dot(turfReach,turfSlope)+position.y*turfTall*(turfRing.w>0.0?${Q.far.height}:${Q.near.height})*1.35,turfAt.y+turfReach.y);`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);   // both faces of a thin blade take the light of the sward');
  };
  material.customProgramCacheKey=()=> 'short-turf-carpet-6';installPastureLighting(material);
  for(const [name,ring,far] of [['near',Q.near,false],['far',Q.far,true]]){
   const mesh=new T.Mesh(tuft(T,ring,far),material);mesh.name='Short turf carpet | '+name;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.userData.fineGroundCover=true;mesh.userData.collisionIgnore=true;
   state.meshes.push(mesh);scene.add(mesh);}
  state.uniforms=uniforms;
 }finally{Math.random=ambient;}
 // The fine blades belong where the eye is: a few steps in front of the camera. In the saddle that is round the
 // horse; with the free camera, in the little films and in photographs it is wherever the picture is taken.
 function centre(){
  const p=rider();if(!camera){focus.x=p.x;focus.z=p.z;return focus;}
  camera.getWorldDirection(eye);const f=Math.hypot(eye.x,eye.z)||1;focus.x=camera.position.x+eye.x/f*Q.ahead;focus.z=camera.position.z+eye.z/f*Q.ahead;return focus;
 }
 // A cut to another place asks for the whole window at once: it is filled over a few pictures, bare until then.
 function fill(px,pz){
  const ix=Math.round(px/Q.texel),iz=Math.round(pz/Q.texel);if(ix===cx&&iz===cz)return;cx=ix;cz=iz;let changed=false,left=64,late=false;const until=performance.now()+Q.budget;
  // From the eye outwards, so what is still bare is far away.
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){const j=iz+(row&1?-(row+1)/2:row/2),i=ix+(col&1?-(col+1)/2:col/2);
   const slot=((i%n)+n)%n+(((j%n)+n)%n)*n,key=i*65536+j;if(keys[slot]===key)continue;const o=slot*4;
   if(!late&&left--<=0){left=64;late=performance.now()>until;}
   if(late){keys[slot]=null;data[o+1]=0;cx=Infinity;changed=true;continue;}keys[slot]=key;
   const got=coverAt(i*Q.texel,j*Q.texel,color);data[o]=got.y;data[o+1]=got.growth;
   data[o+2]=Math.min(255,Math.round(color.r*255))*65536+Math.min(255,Math.round(color.g*255))*256+Math.min(255,Math.round(color.b*255));state.evaluations++;changed=true;}
  if(changed){cover.needsUpdate=true;state.refreshes++;}
 }
 state.tick=()=>{
  const q=quality(),on=!vr()&&q!=='low';state.meshes[0].visible=on;state.meshes[1].visible=on&&q==='high';if(!on)return;
  const p=centre();state.uniforms.turfRider.value.set(p.x,p.z);state.uniforms.turfTime.value=time();fill(p.x,p.z);
  state.triangles=(state.meshes[0].visible?Q.near.grid**2*Q.near.blades:0)+(state.meshes[1].visible?Q.far.grid**2*Q.far.blades:0);
 };
 function dispose(){for(const m of state.meshes){scene.remove(m);m.geometry.dispose();}material?.dispose();cover?.dispose();state.meshes.length=0;}
 return state;
}
