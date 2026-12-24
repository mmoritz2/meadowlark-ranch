/* Long and short hair of the new horses (drawn by tools/akhal/hair.py): its material, its swing, and how it hangs.
 * Locks are skinned to the neck like the skin, so a mane would point backwards when the head goes down to graze. Here
 * every lock of the mane is turned about its own root until it hangs down again. Metres, +Z forward, +Y up. */
import {applyHorseHairSurface} from './horse-hair-surface.js?v=hair-surface-1';

/** Where each lock begins, for every point of it: locks follow each other in the file, each from its root to its end. */
export function hairRoots(THREE,geometry){
 const p=geometry.attributes.position,uv=geometry.attributes.uv,n=p.count,out=new Float32Array(n*3);
 for(let i=0;i<n;){const v0=uv.getY(i);let row=i;while(row<n&&Math.abs(uv.getY(row)-v0)<1e-4)row++;const m=[0,0,0];for(let k=i;k<row;k++){m[0]+=p.getX(k);m[1]+=p.getY(k);m[2]+=p.getZ(k);}
  let end=row,last=v0;while(end<n&&uv.getY(end)>last-1e-4&&!(uv.getY(end)<=v0+1e-4)){last=uv.getY(end);end++;}
  for(let k=i;k<end;k++)for(let c=0;c<3;c++)out[k*3+c]=m[c]/(row-i);i=end;}
 geometry.setAttribute('akRoot',new THREE.BufferAttribute(out,3));const hang=geometry.attributes._hang;let poll=0;for(let i=0;i<n;i++)if(hang.getY(i)<.5)poll=Math.max(poll,out[i*3+2]);geometry.userData.akPoll=poll;
}
/** Fewer locks farther away: the most needed ones come first in the file. All levels share what is noted about the hair:
 * a horse may get his other coat while he is far off. */
export function hairLevels(THREE,mesh){
 const g=mesh.geometry;hairRoots(THREE,g);
 g.userData.hairLevels=[g,...[mesh.userData.middle,mesh.userData.far].map(n=>{const c=new THREE.BufferGeometry();for(const [k,a]of Object.entries(g.attributes))c.setAttribute(k,a);c.setIndex(g.index);c.setDrawRange(0,n*3);c.boundingSphere=g.boundingSphere;c.boundingBox=g.boundingBox;c.userData=g.userData;return c;})];
}
/** The same way of hanging as in the shader below, for one point: where the strap of the rein finds the mane. Mesh space. */
export function hangingPoint(THREE,mesh,i,out,sway){
 const g=mesh.geometry.attributes,sk=mesh.skeleton,w=hangingPoint.w||(hangingPoint.w={m:new THREE.Matrix4(),s:new THREE.Matrix4(),b:new THREE.Vector4(),j:new THREE.Vector4(),o:new THREE.Vector3(),g:new THREE.Vector3(),a:new THREE.Vector3(),c:new THREE.Vector3()}),e=w.s.elements;
 e.fill(0);w.j.fromBufferAttribute(g.skinIndex,i);w.b.fromBufferAttribute(g.skinWeight,i);for(let k=0;k<4;k++){const f=w.b.getComponent(k);if(!f)continue;const n=w.j.getComponent(k);w.m.multiplyMatrices(sk.bones[n].matrixWorld,sk.boneInverses[n]);for(let q=0;q<16;q++)e[q]+=w.m.elements[q]*f;}
 w.s.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);out.fromBufferAttribute(g.position,i);w.o.copy(out).sub(w.a.fromBufferAttribute(g.akRoot,i));out.applyMatrix4(w.s);if(g._hang.getY(i)>=.5)return out;
 const raw=g._hang.getX(i)/255,turn=v=>{const x=v.x,y=v.y,z=v.z;return v.set(e[0]*x+e[4]*y+e[8]*z,e[1]*x+e[5]*y+e[9]*z,e[2]*x+e[6]*y+e[10]*z);};
 turn(w.o);turn(w.g.set(0,-1,0)).normalize();w.a.crossVectors(w.g,w.c.set(0,-1,0));const c=Math.max(-w.g.y,-.85),t=1-c,h=Math.min(1,raw/.10),y=Math.min(1,Math.max(0,(g.akRoot.getZ(i)-mesh.geometry.userData.akPoll+.16)/.11)),k=h*h*(3-2*h)*(1-.8*y*y*(3-2*y)),n=w.c.crossVectors(w.a,w.o).addScaledVector(w.o,c).addScaledVector(w.a,w.a.dot(w.o)/(1+c));
 n.x*=1+.55*t;{const r=Math.min(1,raw/.45);n.x+=Math.sign(w.o.x)*(.022+.048*r*r*(3-2*r))*Math.min(t,1);}out.addScaledVector(n.sub(w.o),k);if(sway){const z=Math.min(1,Math.max(0,(g.akRoot.getZ(i)-.56)/.28)),f=raw*raw*.80*(.35+.65*z*z*(3-2*z)),s=out.x<0?-1:1;out.x+=f*(sway.x*.35+s*(Math.abs(sway.z)*.34+Math.abs(sway.y)*.18));out.y+=f*sway.y;out.z+=f*sway.z;}return out;
}
/** High over a fence her hands lie on the neck, and the mane that falls there goes under them: how far out (`x`) a hair lies that
 * hangs `r` metres from a hand, when hair under the hand lies at `flat`. The shader below does the same. */
export function underHand(x,flat,r){const t=Math.min(1,Math.max(0,(r-.05)/.10));return x>flat?x+(flat-x)*(1-t*t*(3-2*t)):x;}
const SWAY=`
 {
  float phH=_hang.x/255.0,phR=_hang.y,phMine=.82+.36*(hairMass.w*.5+.5);
  if(phR<.5){
   // Down as it was for the standing horse, where the neck has taken it, and back to where down is.
   vec3 akG=normalize((skinMatrix*vec4(0.0,-1.0,0.0,0.0)).xyz),akO=(skinMatrix*vec4(position-akRoot,0.0)).xyz,akA=cross(akG,vec3(0.0,-1.0,0.0));float akC=max(-akG.y,-.85),akT=1.0-akC;
   vec3 akN=akO*akC+cross(akA,akO)+akA*dot(akA,akO)/(1.0+akC);akN.x*=1.0+.55*akT;akN.x+=sign(akO.x)*(.022+.048*smoothstep(0.0,.45,phH))*min(akT,1.0);   // round the neck, not through it
   transformed+=(akN-akO)*smoothstep(0.0,.10,phH)*(1.0-.80*smoothstep(phPoll-.16,phPoll-.05,akRoot.z));   // the short hair behind the ears stays with the head
  }
  // Long hair lags behind the horse and streams back when he runs; what lies on the neck slides along it, never into it.
  phH*=phH*(phR>2.5?.30:phR>1.5?.75:1.0)*phMine*phLong;
  vec3 phD=phSway*phH;if(phR>.5&&phR<1.5)phD=vec3(phD.x*.6,min(phD.y,0.0)*.3,phD.z*.12);   // the forelock stays on the forehead
 if(phR<.5)phD*=.80*mix(.35,1.0,smoothstep(.56,.84,akRoot.z));   // near the withers, where her hands are, the mane lies quieter
 float phOut=transformed.x<0.0?-1.0:1.0;if(phR<.5)phD.x=phD.x*.35+phOut*(abs(phD.z)*.34+abs(phD.y)*.18);
  phD+=vec3(.6,.25,1.0)*sin(phTime*(5.0+phMine)+transformed.y*8.0+hairMass.w*5.0)*phWind*.020*phH;
  transformed+=phD;
  if(phR<.5)for(int i=0;i<2;i++){vec4 akH=phHands[i];float akS=akH.x<0.0?-1.0:1.0,akX=transformed.x*akS,akI=akH.x*akS;if(akX>akI)transformed.x=akS*mix(akX,akI,akH.w*(1.0-smoothstep(.05,.15,distance(transformed.yz,akH.yz))));}
 }`;
function swing(THREE,inst,mesh,material,{sun=0,long=1}){
 const u={phSway:{value:new THREE.Vector3()},phTime:{value:0},phWind:{value:0},phLong:{value:long},phPoll:{value:mesh.geometry.userData.akPoll},phHands:{value:[new THREE.Vector4(),new THREE.Vector4()]}},previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,...rest){previous?.call(this,shader,...rest);Object.assign(shader.uniforms,u);shader.vertexShader='attribute vec2 _hang;attribute vec3 akRoot;uniform vec3 phSway;uniform float phTime,phWind,phLong,phPoll;uniform vec4 phHands[2];\n'+shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>'+SWAY);
  // Pale hair takes the colour of the sun as the coat does: warm in the evening.
  if(sun)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
 {vec3 phC=directionalLights[0].color;phC/=max(max(phC.r,max(phC.g,phC.b)),1.0e-4);float phLow=1.0-phC.b;outgoingLight*=mix(vec3(1.0),phC/max(dot(phC,vec3(.2126,.7152,.0722)),.05),${sun.toFixed(2)})*(1.0+.20*phLow);}
 #endif
#include <opaque_fragment>`);};
 material.customProgramCacheKey=()=>key+'|akhal-hair-4'+(sun?'-sun'+sun.toFixed(2):'');
 const bone=inst.boneMap['DEF-neck_03'],p=new THREE.Vector3(),o=new THREE.Vector3(),turn=new THREE.Quaternion(),place=new THREE.Vector3(),size=new THREE.Vector3(),last=new THREE.Vector3(),root=new THREE.Vector3(),v=new THREE.Vector3(),speed=new THREE.Vector3(),s=new THREE.Vector3(),ds=new THREE.Vector3(),pull=new THREE.Vector3(),p2=new THREE.Vector3();let then=0,held=0;
 const levels=mesh.geometry.userData.hairLevels;
 mesh.onBeforeRender=()=>{
  const level=levels[Math.min(inst.akhalLevel||0,levels.length-1)];if(mesh.geometry!==level)mesh.geometry=level;
  const now=performance.now()/1000,dt=now-then;if(dt<.004)return;then=now;u.phTime.value=now%1000;if(now-held>1.5)for(const q of u.phHands.value)q.w=0;   // nobody holds the reins any more
  // Everything in the horse's own directions: how the middle of the neck moves on him, and how fast he goes.
  inst.scene.matrixWorld.decompose(place,turn,size);turn.invert();p.setFromMatrixPosition(bone.matrixWorld).sub(place).applyQuaternion(turn);o.copy(place).sub(root).applyQuaternion(turn).divideScalar(dt);root.copy(place);
  if(dt>.12||o.length()>40){last.copy(p);v.set(0,0,0);return;}
  pull.copy(p).sub(last).divideScalar(dt);last.copy(p);const ax=(pull.x-v.x)/dt,ay=(pull.y-v.y)/dt,az=(pull.z-v.z)/dt;v.copy(pull);speed.lerp(o,1-Math.exp(-dt*5));
  const fast=Math.min(1,Math.max(0,speed.z)/14),k=72,c=6.5,step=Math.min(dt,.05),lim=a=>Math.max(-14,Math.min(14,a));
  pull.set(-lim(ax)*.5,-lim(ay)*.8,-lim(az)*.8);pull.addScaledVector(s,-k).addScaledVector(ds,-c);pull.z-=k*.20*fast;pull.y+=k*.085*fast;
  ds.addScaledVector(pull,step);s.addScaledVector(ds,step);if(s.length()>.26)s.setLength(.26);if(!Number.isFinite(s.x+s.y+s.z)){s.set(0,0,0);ds.set(0,0,0);}
  u.phSway.value.copy(s);u.phWind.value=.22+.78*fast;
 };
 inst.proudHair={mesh,uniforms:u,levels,hand(side,world){held=performance.now()/1000;const q=mesh.worldToLocal(p2.copy(world));u.phHands.value[side==='left'?0:1].set(q.x,q.y,q.z,1);}};
}

/** Lays the finish `h` ({color,roughness,env,specularColor,sun,pale,even,long}) on the hair; again when he gets another coat. */
export function dressHair(THREE,inst,mesh,h){
 const near=mesh.geometry.userData.hairLevels?.[0]||mesh.geometry;mesh.geometry=near;
 const old=mesh.material,m=new THREE.MeshPhysicalMaterial({name:'ProudHair',map:old.map,alphaTest:.18,alphaToCoverage:true,side:THREE.DoubleSide,roughness:h.roughness,metalness:0,specularIntensity:.62,envMapIntensity:h.env,anisotropy:.82});
 m.color.setRGB(...h.color);m.specularColor.setRGB(...h.specularColor);if(m.map)m.map.anisotropy=4;mesh.material=m;const i=inst.materials.indexOf(old);if(i>=0)inst.materials[i]=m;else inst.materials.push(m);old.dispose();
 inst.scene.updateMatrixWorld(true);applyHorseHairSurface({THREE,material:m,mesh,body:inst.skin,frame:inst.scene,eyes:[],pale:h.pale||null});
 // Every lock has a tone of its own. In deep black that reads as tiles on a roof: there the locks are kept nearly alike.
 const g=near.userData;if(h.even&&!g.even){g.even=true;const a=near.attributes.hairMass;for(let k=3;k<a.array.length;k+=4)a.array[k]=Math.round(a.array[k]*h.even);a.needsUpdate=true;}
 swing(THREE,inst,mesh,m,h);
 // The levels share every attribute, also those that the hair shading has added.
 for(const c of g.hairLevels||[])if(c!==near)for(const [name,a]of Object.entries(near.attributes))c.setAttribute(name,a);
}
