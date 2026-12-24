/* The eye of the new horses, one for all of them: nearly black, with a thin warm rim of iris, and one light in the wet of
 * it. The light is a small soft oval high on the ball, half as bright as the sky. It follows whoever looks, but it stays
 * inside the opening of the lids, so both eyes have it from every side. Laid over horse-eye-surface.js. */
import {prepareHorseEyeSurface} from './horse-eye-surface.js?v=eye-surface-1';

/** For every point of an eyeball: which way "along the lids" and "up" lie on it, the same for the whole ball. */
function ballAxes(THREE,geometry){
 if(geometry.attributes.akAlong)return;const p=geometry.attributes.position,d=geometry.attributes.eyeDirection,centres=prepareHorseEyeSurface({THREE,geometry}).centres.map(c=>new THREE.Vector3(...c)),n=p.count,v=new THREE.Vector3(),of=Array.from({length:n},(_,i)=>{v.fromBufferAttribute(p,i);let best=0;centres.forEach((c,k)=>{if(v.distanceTo(c)<v.distanceTo(centres[best]))best=k;});return best;});
 const out=[new Int8Array(n*4),new Int8Array(n*4)];
 centres.forEach((centre,k)=>{const N=new THREE.Matrix3().set(0,0,0,0,0,0,0,0,0),e=N.elements,sum=[new THREE.Vector3(),new THREE.Vector3()];
  for(let i=0;i<n;i++)if(of[i]===k){v.fromBufferAttribute(p,i).sub(centre).normalize();const q=[v.x,v.y,v.z];for(let a=0;a<3;a++)for(let b=0;b<3;b++)e[a+b*3]+=q[a]*q[b];sum[0].addScaledVector(v,d.getX(i));sum[1].addScaledVector(v,d.getY(i));}
  N.invert();sum.forEach((s,j)=>{s.applyMatrix3(N).normalize();for(let i=0;i<n;i++)if(of[i]===k)for(let c=0;c<3;c++)out[j][i*4+c]=Math.round(s.getComponent(c)*127);});});
 geometry.setAttribute('akAlong',new THREE.BufferAttribute(out[0],4,true));geometry.setAttribute('akUp',new THREE.BufferAttribute(out[1],4,true));
}

export function akhalEye(THREE,material,geometry,color){
 ballAxes(THREE,geometry);material.color.set(color);material.clearcoatRoughness=.17;const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,...rest){previous?.call(this,shader,...rest);const swap=(a,b)=>{if(!shader.fragmentShader.includes(a))throw Error('Akhal eye: shader changed near '+a.slice(0,40));shader.fragmentShader=shader.fragmentShader.replace(a,b);};
  shader.vertexShader='attribute vec4 akAlong,akUp;varying vec3 vAkAlong,vAkUp;\n'+shader.vertexShader.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvAkAlong=(modelViewMatrix*vec4((skinMatrix*vec4(akAlong.xyz,0.0)).xyz,0.0)).xyz;vAkUp=(modelViewMatrix*vec4((skinMatrix*vec4(akUp.xyz,0.0)).xyz,0.0)).xyz;');
  shader.fragmentShader='varying vec3 vAkAlong,vAkUp;\n'+shader.fragmentShader;
  swap('heGlint=smoothstep(.972-heSoft,.972+heSoft,dot(heMirror,heKey))+.018*','heGlint=.030*');
  swap('outgoingLight+=heSky*heGlint*.95*(1.0-.35*heLid)*smoothstep(.05,.35,dot(normal,heV))',`vec3 akHalf=normalize(heV*1.95+heUp*.42);
  vec2 akSpot=vec2(clamp(dot(akHalf,normalize(vAkAlong))+.06,-.30,.30),clamp(dot(akHalf,normalize(vAkUp)),.06,.215)),akW=vec2(.066,.043)+.7*hePx,akE=(heD.xy-akSpot)/akW;float akR=dot(akE,akE),akFar=pow(.066*.043/(akW.x*akW.y),.6);   // from afar a wider, fainter light: the eye stays dark
  heGlint=heGlint*(1.0-.35*heLid)+step(0.0,heD.z)*akFar*(.52*exp(-akR)+.045*exp(-.14*akR));outgoingLight+=heSky*heGlint*.95*smoothstep(.02,.22,dot(normal,heV))`);
  swap('1.0-.72*heLid','1.0-.50*heLid');};
 material.customProgramCacheKey=()=>key+'|akhal-eye-5';material.needsUpdate=true;
}
