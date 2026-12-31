import {createReedGeometry} from './reed-beds.js?v=living-sky-1';

/* The reeds along the river, the creek and in the wet meadows are flat cards: right for a bank seen
   from across the water, a green comb when the horse stands in front of it. Close to the eye the same
   plants (same place, size and colour, read from the card bank itself, so what a road or a race has
   cleared stays cleared) are drawn as real leaves, stems and seed heads. Pixel by pixel the one hands
   over to the other, so nothing pops. */
export const NEAR={high:[30,190],medium:[21,110],low:[13,50]};
export function createNearReeds({THREE:T,scene,bank,windy}){
 const cards=bank.im,eye={value:new T.Vector2(1e6,1e6)},reach={value:30};
 const mat=windy(new T.MeshStandardMaterial({name:'Reed bank | leaves and seed heads',vertexColors:true,side:T.DoubleSide,roughness:1,envMapIntensity:.4}),.085,'reed-near',1);
 const share=(m,near)=>{
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(sh,renderer)=>{
   before.call(m,sh,renderer);sh.uniforms.reedEye=eye;sh.uniforms.reedReach=reach;
   sh.vertexShader='uniform vec2 reedEye;varying float reedFar;\n'+sh.vertexShader.replace('#include <project_vertex>',`reedFar=1e6;
#ifdef USE_INSTANCING
 reedFar=distance(instanceMatrix[3].xz,reedEye);
#endif
#include <project_vertex>`);
   sh.fragmentShader='uniform float reedReach;varying float reedFar;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 float reedPart=smoothstep(reedReach-5.0,reedReach,reedFar),reedGrain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(${near?'reedGrain<reedPart':'reedGrain>=reedPart'})discard;`);
  };
  m.customProgramCacheKey=()=>key+':reed-share-'+(near?'near':'far');m.needsUpdate=true;
 };
 share(mat,true);share(cards.material,false);
 const near=new T.InstancedMesh(createReedGeometry(T),mat,NEAR.high[1]);
 near.name='flora_reed near leaves';near.castShadow=near.receiveShadow=false;near.frustumCulled=false;near.onBeforeRender=()=>{};
 near.setColorAt(0,new T.Color(1,1,1));near.count=0;near.visible=false;scene.add(near);
 let x0=Infinity,z0=Infinity,tier=null,stamp=-1,rows=-1;const found=[];
 return {mesh:near,eye,reach,
  update(p,q){
   if(q===tier&&cards.count===rows&&cards.instanceMatrix.version===stamp&&Math.hypot(p.x-x0,p.z-z0)<.75)return;
   x0=p.x;z0=p.z;tier=q;rows=cards.count;stamp=cards.instanceMatrix.version;eye.value.set(x0,z0);
   const [far,most]=NEAR[q]||NEAR.high,a=cards.instanceMatrix.array,c=cards.instanceColor?.array;found.length=0;
   for(let i=0;i<rows;i++){const o=i*16,dx=a[o+12]-x0,dz=a[o+14]-z0,d=dx*dx+dz*dz;if(d<far*far&&Math.abs(a[o+5])>.01)found.push([d,i]);}
   let r=far;if(found.length>most){found.sort((m,n)=>m[0]-n[0]);r=Math.sqrt(found[most][0]);found.length=most;}
   reach.value=r;
   found.forEach(([,i],n)=>{near.instanceMatrix.array.set(a.subarray(i*16,i*16+16),n*16);if(c)near.instanceColor.array.set(c.subarray(i*3,i*3+3),n*3);});
   near.count=found.length;near.visible=near.count>0;near.instanceMatrix.needsUpdate=true;near.instanceColor.needsUpdate=true;
  }};
}
