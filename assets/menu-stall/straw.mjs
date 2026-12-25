/* Loose straw: one instanced blade, thousands of places. */
import * as THREE from 'three';
import {drawnOnce} from '../drawn-once.mjs?v=phone-memory-1';
import {V,rng} from './kit.mjs?v=stall-menu-3';

export function bladeGeometry(seg=2){                      // a split straw: a shallow gutter, 1 long, tapering a little
 const pos=[],nor=[],uv=[],ix=[];const cs=[[-1,0],[-.45,.62],[.45,.62],[1,0]];
 for(let i=0;i<=seg;i++){const t=i/seg,x=t-.5,b=Math.sin(t*Math.PI)*2.2,w=.5*(1-.25*t);for(const [z,y] of cs){pos.push(x,b+y*w,z*w);nor.push(0,y*.9+.45,z*.75);uv.push(t,z*.5+.5);}}
 for(let i=0;i<seg;i++)for(let k=0;k<3;k++){const a=i*4+k,b=a+4;ix.push(a,b,a+1,a+1,b,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;
}
/* x is scaled by the length of the straw, y and z by its thickness */
/* packed: straw on the upright side of a bale; it faces you, and no light comes through it */
export function strawMaterial({packed=false}={}){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,side:THREE.DoubleSide,envMapIntensity:.7});m.name='stall-straw';
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 iTint;varying vec3 vTint;varying float vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTint=iTint;vT=uv.x;');
  s.fragmentShader='varying vec3 vTint;varying float vT;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vTint*(.82+.3*sin(vT*9.+vTint.x*40.)*.3+.18*vT);')
   .replace('#include <normal_fragment_begin>',packed?'vec3 normal=normalize(normalize(vNormal)*(gl_FrontFacing?1.:-1.)*.7+normalize(vViewPosition));vec3 nonPerturbedNormal=normal;float faceDirection=1.;':'vec3 normal=normalize(normalize(vNormal)*(gl_FrontFacing?1.:-1.)+1.1*(viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
   .replace('#include <lights_fragment_end>',packed?'#include <lights_fragment_end>':`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
  /* after the light loop, directLight is still the sun with its shadow: straw glows when it is lit from behind */
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.86,.6)*directLight.color*.22*pow(saturate(dot(-normalize(vViewPosition),directLight.direction)*.5+.5),2.);
 #endif`);};
 m.customProgramCacheKey=()=>'stall-straw-2'+packed;return m;
}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler();
/* place(i,r) -> {p,yaw,pitch,roll,len,w} or null */
/* laid a handful at a time: every yield is a moment for the ranch to draw its picture */
export function* strawSteps(n,place,mat,geo,{seed=5,cast=false}={}){
 const r=rng(seed),mesh=new THREE.InstancedMesh(geo,mat,n),tint=new Float32Array(n*3);let k=0;
 for(let i=0;i<n;i++){if(i%600===599)yield;const s=place(i,r);if(!s)continue;_q.setFromEuler(_e.set(s.roll||0,s.yaw,s.pitch,'YZX'));_m.compose(s.p,_q,V(s.len,s.w*(s.lift||1),s.w));mesh.setMatrixAt(k,_m);
  const a=.62+r()*.62,h=r(),g=s.k||1;tint[k*3]=.80*a*g;tint[k*3+1]=(.57+.07*h)*a*g;tint[k*3+2]=(.23+.12*h)*a*g;if(h>.93){tint[k*3]*=.7;tint[k*3+1]*=.86;}k++;}
 mesh.count=k;const g=geo.clone();g.setAttribute('iTint',new THREE.InstancedBufferAttribute(tint,3));mesh.geometry=g;mesh.castShadow=cast;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name='straw';return mesh;
}

/* A tile of packed straw, photographed once from above by the renderer: colour and surface direction.
 * It lies under the loose blades (and makes the bale), so nobody ever sees a flat floor between them.
 * pause() lets the ranch draw in between; compiled(scene,camera) has a shader made off to the side before it is used. */
export async function bakeStraw(renderer,{aligned=false,seed=3,n=9000,size=1024,pause=async()=>{},compiled=async()=>{}}={}){
 const r=rng(seed),g=bladeGeometry(2),m4=[],tint=[],h=[];
 for(let i=0;i<n;i++){if(i%900===899)await pause();const t=i/n,x=r(),z=r(),yaw=aligned?(r()-.5)*(r()<.2?1.6:.42):r()*6.283,len=.08+r()*r()*.32,w=.0034+r()*.004,y=t*.09,a=.55+r()*.6,k=.42+.62*t*t,q=r();
  const m=new THREE.Matrix4().compose(V(0,0,0),new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*6,yaw,(r()-.5)*.25,'YZX')),V(len,w,w));
  for(const dx of x<.2?[0,1]:x>.8?[0,-1]:[0])for(const dz of z<.2?[0,1]:z>.8?[0,-1]:[0]){const c=m.clone();c.setPosition(x+dx,y,z+dz);m4.push(c);tint.push(.80*a*k,(.56+.08*q)*a*k,(.22+.12*q)*a*k);}}
 await pause();const mesh=new THREE.InstancedMesh(g,null,m4.length);for(let i=0;i<m4.length;i++){mesh.setMatrixAt(i,m4[i]);if(i%4000===3999)await pause();}g.setAttribute('iTint',new THREE.InstancedBufferAttribute(new Float32Array(tint),3));mesh.frustumCulled=false;
 const S=new THREE.Scene();S.add(mesh);const cam=new THREE.OrthographicCamera(0,1,0,-1,0,2);cam.position.set(0,1,0);cam.rotation.x=-Math.PI/2;cam.updateMatrixWorld();
 const vs='attribute vec3 iTint;varying vec3 c,n;varying vec2 q;void main(){c=iTint;q=uv;n=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}';
 const go=async(fs,clear)=>{const t=new THREE.WebGLRenderTarget(size,size,{samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});
  mesh.material=new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec3 c,n;varying vec2 q;void main(){'+fs+'}',side:THREE.DoubleSide});await compiled(S,cam);await pause();const old=renderer.getClearColor(new THREE.Color()),oa=renderer.getClearAlpha();renderer.setClearColor(clear,1);renderer.setRenderTarget(t);renderer.clear();renderer.render(S,cam);renderer.setRenderTarget(null);renderer.setClearColor(old,oa);mesh.material.dispose();return drawnOnce(renderer,t).texture;};
 const map=await go('gl_FragColor=vec4(sqrt(c*(.8+.3*sin(q.x*9.+c.x*40.)*.3)),1.);',new THREE.Color(.20,.14,.06)),normalMap=await go('vec3 m=normalize(n);if(m.y<0.)m=-m;gl_FragColor=vec4(m.x*.5+.5,-m.z*.5+.5,m.y*.5+.5,1.);',new THREE.Color(.5,.5,1));
 mesh.dispose();g.dispose();
 const mat=new THREE.MeshStandardMaterial({map,normalMap,roughness:.8,normalScale:new THREE.Vector2(.9,.9)});mat.name='stall-straw-tile';
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 strawT=texture2D(map,vMapUv);diffuseColor.rgb*=strawT.rgb*strawT.rgb;');};mat.customProgramCacheKey=()=>'stall-straw-tile';return mat;
}
