/* A wet horse eye on any eyeball mesh: dark brown iris with fibres, limbal
 * ring, level pupil with its lumpy upper edge, and a tear film that mirrors the
 * sky. The iris sits behind the cornea, so it shifts as the camera moves.
 * Needs only that each eyeball's UVs are centred on the pupil; iris colour is
 * the material colour. Nothing glows: every reflection scales with the light. */
export const HORSE_EYE_SURFACE_VERSION='eye-surface-1';
const prepared=new WeakMap();
function islands(geometry){
 const a=geometry.attributes.position,n=a.count,p=Int32Array.from({length:n},(_,i)=>i),find=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i;},seen=new Map(),ix=geometry.index?.array;
 if(ix)for(let i=0;i<ix.length;i+=3){const r=find(ix[i]);p[find(ix[i+1])]=r;p[find(ix[i+2])]=r;}
 for(let i=0;i<n;i++){const k=[0,1,2].map(c=>Math.round(a.getComponent(i,c)*1e4)).join();if(seen.has(k))p[find(i)]=find(seen.get(k));else seen.set(k,i);}
 const out=new Map();for(let i=0;i<n;i++){const k=find(i);if(!out.has(k))out.set(k,[]);out.get(k).push(i);}return [...out.values()];
}
function sphere(THREE,points){
 const A=Array.from({length:4},()=>new Array(5).fill(0)),mean=points.reduce((a,b)=>a.add(b),new THREE.Vector3()).divideScalar(points.length);
 for(const q of points){const x=q.x-mean.x,y=q.y-mean.y,z=q.z-mean.z,row=[2*x,2*y,2*z,1],b=x*x+y*y+z*z;for(let i=0;i<4;i++){for(let j=0;j<4;j++)A[i][j]+=row[i]*row[j];A[i][4]+=row[i]*b;}}
 for(let i=0;i<4;i++){let t=i;for(let k=i;k<4;k++)if(Math.abs(A[k][i])>Math.abs(A[t][i]))t=k;[A[i],A[t]]=[A[t],A[i]];if(Math.abs(A[i][i])<1e-18)return mean;for(let k=0;k<4;k++)if(k!==i){const s=A[k][i]/A[i][i];for(let j=i;j<5;j++)A[k][j]-=s*A[i][j];}}
 return mean.add(new THREE.Vector3(A[0][4]/A[0][0],A[1][4]/A[1][1],A[2][4]/A[2][2]));
}
/** Direction of every vertex from its eyeball's centre: along the lids, up, out. */
export function prepareHorseEyeSurface({THREE,geometry}={}){
 const uv=geometry?.attributes?.uv,position=geometry?.attributes?.position;if(!THREE||!uv||!position||position.count<12)return null;
 if(prepared.has(geometry))return prepared.get(geometry);
 const at=i=>new THREE.Vector3().fromBufferAttribute(position,i),balls=islands(geometry).map(ids=>({ids,points:ids.map(at)})).sort((a,b)=>b.ids.length-a.ids.length),frames=[],data=new Int8Array(position.count*4);
 for(const ball of balls){
  const mean=ball.points.reduce((a,b)=>a.add(b),new THREE.Vector3()).divideScalar(ball.points.length),size=Math.max(...ball.points.map(q=>q.distanceTo(mean)));
  let frame=frames.find(f=>f.centre.distanceTo(mean)<size*1.6);
  if(!frame){
   const near=(u,v)=>ball.points[ball.ids.reduce((b,i,k)=>{const d=Math.hypot(uv.getX(i)-u,uv.getY(i)-v);return d<b[0]?[d,k]:b;},[9,0])[1]],centre=sphere(THREE,ball.points.map(q=>q.clone())),out=near(.5,.5).clone().sub(centre).normalize(),along=near(.64,.5).clone().sub(near(.36,.5));along.addScaledVector(out,-along.dot(out)).normalize();
   const up=new THREE.Vector3().crossVectors(out,along);if(up.y<0)up.negate();frame={centre,out,along,up};frames.push(frame);
  }
  ball.ids.forEach((i,k)=>{const d=ball.points[k].clone().sub(frame.centre).normalize();data[i*4]=Math.round(d.dot(frame.along)*127);data[i*4+1]=Math.round(d.dot(frame.up)*127);data[i*4+2]=Math.round(d.dot(frame.out)*127);});
 }
 geometry.setAttribute('eyeDirection',new THREE.BufferAttribute(data,4,true));const report={eyes:frames.length,centres:frames.map(f=>f.centre.toArray())};prepared.set(geometry,report);return report;
}
export function applyHorseEyeSurface({THREE,material,geometry,calm=false}={}){
 if(!THREE||!material||material.customProgramCacheKey().includes(HORSE_EYE_SURFACE_VERSION))return false;const report=prepareHorseEyeSurface({THREE,geometry});if(!report)return false;
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 const hook=function(shader,...rest){
  previous?.call(this,shader,...rest);
  shader.vertexShader='attribute vec4 eyeDirection;varying vec3 heDirection;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nheDirection=eyeDirection.xyz;');
  shader.fragmentShader=`varying vec3 heDirection;
float heHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float heNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(heHash(i),heHash(i+vec2(1,0)),f.x),mix(heHash(i+vec2(0,1)),heHash(i+vec2(1,1)),f.x),f.y);}
`+shader.fragmentShader.replace('#include <map_fragment>',`
 vec3 heD=normalize(heDirection),heN=normalize(vNormal)*(gl_FrontFacing?1.0:-1.0),heV=normalize(vViewPosition);
 vec2 heP=heD.xy;if(heD.z<0.0)heP=normalize(heP+vec2(1.0e-5))*(2.0-length(heP));
 {
  // The iris lies behind the cornea: slide it against the view.
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ax=dFdx(heP),ay=dFdy(heP);float a=dot(px,px),b=dot(px,py),c=dot(py,py),det=max(a*c-b*b,1.0e-24);
  vec3 gx=(px*(c*ax.x-b*ay.x)+py*(a*ay.x-b*ax.x))/det,gy=(px*(c*ax.y-b*ay.y)+py*(a*ay.y-b*ax.y))/det,lean=heV-heN*dot(heN,heV);
  heP-=.15*vec2(dot(lean,gx)/max(length(gx),1.0e-6),dot(lean,gy)/max(length(gy),1.0e-6));
 }
 float heR=length(heP*vec2(1.0,1.10))/.66,heA=atan(heP.y,heP.x),hePx=max(fwidth(heP.x),fwidth(heP.y));
 // Level, rounded-bar pupil; soft lumps hang from its upper rim.
 float heLump=heP.y>0.0?.035*heNoise(vec2(heP.x*22.0,3.0)):0.0;vec2 heQ=abs(vec2(heP.x,heP.y+heLump))/vec2(.355,.150);
 float hePupil=1.0-smoothstep(1.0-.10-hePx*3.0,1.0+.10+hePx*3.0,pow(pow(heQ.x,2.7)+pow(heQ.y,2.7),.37));
 float heFibre=heNoise(vec2(heA*17.0+heR*1.3,heR*2.6))*.6+heNoise(vec2(heA*41.0-heR*2.0,heR*4.0+9.0))*.4;heFibre=mix(heFibre,.5,smoothstep(.01,.04,hePx));
 vec3 heIris=diffuse*(.10+.42*heFibre)*mix(1.25,.62,smoothstep(.25,.95,heR))*vec3(1.0,.90,.78);
 // Light entering from above lands on the lower iris.
 heIris*=.72+.85*smoothstep(.10,-.45,heP.y);
 vec3 heWhite=mix(vec3(.030,.020,.017),vec3(.105,.074,.060),smoothstep(1.25,1.75,heR+.10*heNoise(heP*19.0)));
 diffuseColor.rgb=mix(heIris,vec3(.012,.008,.007),smoothstep(.80,1.0,heR));
 diffuseColor.rgb=mix(diffuseColor.rgb,heWhite,smoothstep(1.02,1.16,heR));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0035,.0045,.0070),hePupil);
 // The upper lid and its lashes shade the ball beneath them.
 float heLid=smoothstep(.16,.60,heD.y);diffuseColor.rgb*=1.0-.72*heLid;${calm?'heLid=max(heLid,smoothstep(.14,.46,-heD.y));':''}`)
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.0-.80*heLid;\n#endif'+(calm?'\nmaterial.roughness=max(material.roughness,.62*heLid);material.specularColor*=1.0-.75*heLid;':''))
  .replace('#include <opaque_fragment>',`
 {
  // Soft patch of open sky in the tear film. It uses the scene's own sky
  // light, so the eye goes quiet at night and never glows.
  vec3 heUp=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz),heKey=normalize(heUp*.36+heV*.92+vec3(.20,0.0,0.0)),heMirror=reflect(-heV,normal);vec3 heSky=vec3(0.0);
  #if NUM_HEMI_LIGHTS>0
   heSky=hemisphereLights[0].skyColor;
  #endif
  float heSoft=fwidth(dot(heMirror,heKey))+.012,heGlint=smoothstep(.972-heSoft,.972+heSoft,dot(heMirror,heKey))+.018*smoothstep(-.05,.75,dot(heMirror,heUp));
  outgoingLight+=heSky*heGlint*.95*(1.0-.35*heLid)*smoothstep(.05,.35,dot(normal,heV));
 }
#include <opaque_fragment>`);
 };
 material.onBeforeCompile=hook;material.customProgramCacheKey=()=>key+'|'+HORSE_EYE_SURFACE_VERSION+(calm?'|calm':'');material.userData.horseEyeSurface=HORSE_EYE_SURFACE_VERSION;material.needsUpdate=true;return report;
}
