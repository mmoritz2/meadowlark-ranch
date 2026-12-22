/* Loose straw: one instanced blade, thousands of places. */
import * as THREE from 'three';
import {V,rng} from './kit.mjs';

export function bladeGeometry(seg=4){                      // a split straw: a shallow gutter, 1 long, tapering a little
 const pos=[],nor=[],uv=[],ix=[];const cs=[[-1,0],[-.45,.62],[.45,.62],[1,0]];
 for(let i=0;i<=seg;i++){const t=i/seg,x=t-.5,b=Math.sin(t*Math.PI)*2.2,w=.5*(1-.25*t);for(const [z,y] of cs){pos.push(x,b+y*w,z*w);nor.push(0,y*.9+.45,z*.75);uv.push(t,z*.5+.5);}}
 for(let i=0;i<seg;i++)for(let k=0;k<3;k++){const a=i*4+k,b=a+4;ix.push(a,b,a+1,a+1,b,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;
}
/* x is scaled by the length of the straw, y and z by its thickness */
export function strawMaterial(sunDir){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,side:THREE.DoubleSide,envMapIntensity:.7});m.name='stall-straw';
 m.onBeforeCompile=s=>{s.uniforms.uSunDir={value:sunDir};
  s.vertexShader='attribute vec3 iTint;varying vec3 vTint;varying float vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTint=iTint;vT=uv.x;');
  s.fragmentShader='varying vec3 vTint;varying float vT;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vTint*(.82+.3*sin(vT*9.+vTint.x*40.)*.3+.18*vT);')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
  /* after the light loop, directLight is still the sun with its shadow: straw glows when it is lit from behind */
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.86,.6)*directLight.color*.22*pow(saturate(dot(-normalize(vViewPosition),directLight.direction)*.5+.5),2.);
 #endif`);};
 m.customProgramCacheKey=()=>'stall-straw-1';return m;
}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler();
/* place(i,r) -> {p,yaw,pitch,roll,len,w} or null */
export function strawField(n,place,mat,geo,{seed=5,cast=false}={}){
 const r=rng(seed),mesh=new THREE.InstancedMesh(geo,mat,n),tint=new Float32Array(n*3);let k=0;
 for(let i=0;i<n;i++){const s=place(i,r);if(!s)continue;_q.setFromEuler(_e.set(s.roll||0,s.yaw,s.pitch,'YZX'));_m.compose(s.p,_q,V(s.len,s.w*(s.lift||1),s.w));mesh.setMatrixAt(k,_m);
  const a=.62+r()*.62,h=r(),g=s.k||1;tint[k*3]=.80*a*g;tint[k*3+1]=(.57+.07*h)*a*g;tint[k*3+2]=(.23+.12*h)*a*g;if(h>.93){tint[k*3]*=.7;tint[k*3+1]*=.86;}k++;}
 mesh.count=k;const g=geo.clone();g.setAttribute('iTint',new THREE.InstancedBufferAttribute(tint,3));mesh.geometry=g;mesh.castShadow=cast;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name='straw';return mesh;
}
