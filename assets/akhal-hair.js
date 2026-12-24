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
/** How the mane hangs when the neck goes down: by which share of its length, more or less, a lock has turned downward (`bend`) and has slid
 * across the neck to its underside (`over`), how far it slides there near the withers and behind the ears, in metres (`low`,
 * `high`): beside the head and behind the cheek, never over the face; and how much less turns right behind the ears. */
export const HANG={long:{bend:.28,over:.42,low:.05,high:.25,ears:.0,draw:0},short:{bend:.36,over:.5,low:0,high:0,ears:.3,draw:.75}};
const hangOf=g=>HANG[g.userData.akShort?'short':'long'];
/** The same way of hanging as in the shader below, for one point: where the strap of the rein finds the mane. Mesh space. */
export function hangingPoint(THREE,mesh,i,out,sway){
 const g=mesh.geometry.attributes,sk=mesh.skeleton,w=hangingPoint.w||(hangingPoint.w={m:new THREE.Matrix4(),s:new THREE.Matrix4(),b:new THREE.Vector4(),j:new THREE.Vector4(),o:new THREE.Vector3(),g:new THREE.Vector3(),a:new THREE.Vector3(),c:new THREE.Vector3()}),e=w.s.elements;
 e.fill(0);w.j.fromBufferAttribute(g.skinIndex,i);w.b.fromBufferAttribute(g.skinWeight,i);for(let k=0;k<4;k++){const f=w.b.getComponent(k);if(!f)continue;const n=w.j.getComponent(k);w.m.multiplyMatrices(sk.bones[n].matrixWorld,sk.boneInverses[n]);for(let q=0;q<16;q++)e[q]+=w.m.elements[q]*f;}
 w.s.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);out.fromBufferAttribute(g.position,i);w.a.fromBufferAttribute(g.akRoot,i);const cut=mesh.userData.akCut?.[g._hang.getY(i)>=1.5&&g._hang.getY(i)<2.5?1:0]??1;if(cut!==1&&(g._hang.getY(i)<.5||g._hang.getY(i)>=1.5&&g._hang.getY(i)<2.5))out.sub(w.a).multiplyScalar(cut).add(w.a);w.o.copy(out).sub(w.a);out.applyMatrix4(w.s);if(g._hang.getY(i)>=.5)return out;
 const H=hangOf(mesh.geometry),raw=g._hang.getX(i)/255,turn=v=>{const x=v.x,y=v.y,z=v.z;return v.set(e[0]*x+e[4]*y+e[8]*z,e[1]*x+e[5]*y+e[9]*z,e[2]*x+e[6]*y+e[10]*z);},ease=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
 turn(w.o);turn(w.g.set(0,-1,0)).normalize();const poll=mesh.geometry.userData.akPoll,z=g.akRoot.getZ(i),all=Math.acos(Math.min(1,Math.max(-.85,-w.g.y))),t=1-Math.cos(all),up=ease(poll-.62,poll-.04,z);
 // turned about the root by more and more of the angle
 const crown=ease(poll-.16,poll-.05,z);const angle=all*ease(0,H.bend,Math.sqrt(raw/3))*(1-H.ears*crown*(1-ease(.15,.7,raw))),c=Math.cos(angle),q=Math.sin(angle);w.a.crossVectors(w.g,w.c.set(0,-1,0)).normalize();const dot=w.a.dot(w.o)*(1-c),n=w.c.crossVectors(w.a,w.o).multiplyScalar(q).addScaledVector(w.o,c).addScaledVector(w.a,dot).multiplyScalar(1-H.draw*crown*ease(.12,.62,t));
 n.x*=1+.55*t;n.x+=Math.sign(w.o.x)*(.022+.048*ease(0,.45,raw))*Math.min(t,1);
 const back=ease(.12,.62,t)*ease(0,H.over,raw*Math.min(cut,1))*(H.low+(H.high-H.low)*up)*(1+.13*Math.sin(z*47));n.x+=w.g.x*back;n.z+=w.g.z*back;n.y*=1-.10*ease(.12,.62,t)*up;
 out.add(n.sub(w.o));if(sway){const z2=ease(.56,.84,z),f=raw*raw*cut*.80*(.35+.65*z2),s=out.x<0?-1:1;out.x+=f*(sway.x*.35+s*(Math.abs(sway.z)*.34+Math.abs(sway.y)*.18));out.y+=f*sway.y;out.z+=f*sway.z;}return out;
}
/** High over a fence her hands lie on the neck, and the mane that falls there goes under them: how far out (`x`) a hair lies that
 * hangs `r` metres from a hand, when hair under the hand lies at `flat`. The shader below does the same. */
export function underHand(x,flat,r){const t=Math.min(1,Math.max(0,(r-.05)/.10));return x>flat?x+(flat-x)*(1-t*t*(3-2*t)):x;}
const SWAY=`
 {
  float phH=_hang.x/255.0,phR=_hang.y,phMade=phCutOf(_hang.y),phMine=.82+.36*(hairMass.w*.5+.5);
  if(phR<.5){
   // Down as it was for the standing horse, where the neck has taken it, and by and by back to where down is.
   vec3 akG=normalize((skinMatrix*vec4(0.0,-1.0,0.0,0.0)).xyz),akO=(skinMatrix*vec4((position-akRoot)*phMade,0.0)).xyz;float akAll=acos(clamp(-akG.y,-.85,1.0));
   if(akAll>.02){
    float akT=1.0-cos(akAll),akLow=smoothstep(.12,.62,akT),akCrown=smoothstep(phPoll-.16,phPoll-.05,akRoot.z),akUp=smoothstep(phPoll-.62,phPoll-.04,akRoot.z);
    float akR=akAll*smoothstep(0.0,phHang.x,sqrt(phH/3.0))*(1.0-phEars.x*akCrown*(1.0-smoothstep(.15,.7,phH))),akC=cos(akR);vec3 akA=normalize(cross(akG,vec3(0.0,-1.0,0.0))+vec3(1.0e-6,0.0,0.0));
    vec3 akN=(akO*akC+cross(akA,akO)*sin(akR)+akA*dot(akA,akO)*(1.0-akC))*(1.0-phEars.y*akCrown*akLow);
    akN.x*=1.0+.55*akT;akN.x+=sign(akO.x)*(.022+.048*smoothstep(0.0,.45,phH))*min(akT,1.0);   // round the neck, not through it
    // and across the neck to its underside: the mane hangs beside the head and behind the cheek, not over the face
    akN.xz+=akG.xz*(akLow*smoothstep(0.0,phHang.y,phH*min(phMade,1.0))*mix(phHang.z,phHang.w,akUp)*(1.0+.13*sin(akRoot.z*47.0)));akN.y*=1.0-.10*akLow*akUp;
    transformed+=akN-akO;
   }
  }
  // Long hair lags behind the horse and streams back when he runs; what lies on the neck slides along it, never into it.
  phH*=phH*(phR>2.5?.30:phR>1.5?.75:1.0)*phMine*phLong*phMade;
  vec3 phD=phSway*phH;if(phR>.5&&phR<1.5)phD=vec3(phD.x*.6,min(phD.y,0.0)*.3,phD.z*.12);   // the forelock stays on the forehead
 if(phR<.5)phD*=.80*mix(.35,1.0,smoothstep(.56,.84,akRoot.z));   // near the withers, where her hands are, the mane lies quieter
 float phOut=transformed.x<0.0?-1.0:1.0;if(phR<.5)phD.x=phD.x*.35+phOut*(abs(phD.z)*.34+abs(phD.y)*.18);
  phD+=vec3(.6,.25,1.0)*sin(phTime*(5.0+phMine)+transformed.y*8.0+hairMass.w*5.0)*phWind*.020*phH;
  transformed+=phD;
  if(phR<.5)for(int i=0;i<2;i++){vec4 akH=phHands[i];float akS=akH.x<0.0?-1.0:1.0,akX=transformed.x*akS,akI=akH.x*akS;if(akX>akI)transformed.x=akS*mix(akX,akI,akH.w*(1.0-smoothstep(.05,.15,distance(transformed.yz,akH.yz))));}
 }`;
const PARS='varying float phPart;uniform float phEven;attribute vec2 _hang;attribute vec3 akRoot;uniform vec3 phSway;uniform float phTime,phWind,phLong,phPoll;uniform vec4 phHands[2],phHang;uniform vec2 phEars;uniform vec3 phCut;\nfloat phCutOf(float r){return r>2.5?1.0-smoothstep(phCut.z-.012,phCut.z+.012,akRoot.y):r>1.5?phCut.y:r>.5?(phCut.x<.01?1.0:mix(1.0,phCut.x,.55)):phCut.x;}\n';
/** A lock that is cut shorter, or grown longer, ends sooner or later on its own line; the tail never drags over the ground. */
const LENGTH='#include <begin_vertex>\n transformed=akRoot+(position-akRoot)*phCutOf(_hang.y);if(_hang.y>1.5&&_hang.y<2.5&&phCut.y>1.0&&transformed.y<.30)transformed.y=.05+.25*exp((transformed.y-.30)/.25);\n if(_hang.y<.5&&phCut.x<.62&&phCut.x>.01){float phB=(1.0-smoothstep(.36,.62,phCut.x));transformed.x=mix(transformed.x,akRoot.x+(transformed.x-akRoot.x)*.35,phB);transformed.y+=phB*.105*smoothstep(0.0,1.0,sqrt(_hang.x/255.0));}   // a mane cut that short stands up';
/** The shadow of the hair falls from where the hair hangs, not from where it lay on the standing horse; it is made by the first locks alone. */
function shade(THREE,mesh,uniforms){
 const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),fewer=mesh.geometry.userData.hairLevels?.at(-1).drawRange.count;m.name='ProudHair shadow';
 m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader='attribute vec4 hairMass;'+PARS+shader.vertexShader.replace('#include <begin_vertex>',LENGTH).replace('#include <skinning_vertex>',`#include <skinning_vertex>
 mat4 skinMatrix=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;`+SWAY);};m.customProgramCacheKey=()=>'akhal-hair-shadow-8';
 mesh.customDepthMaterial?.dispose();mesh.customDepthMaterial=m;let count=0;
 if(fewer){mesh.onBeforeShadow=(r,o,c,s,geometry)=>{count=geometry.drawRange.count;geometry.drawRange.count=Math.min(count,fewer);};mesh.onAfterShadow=(r,o,c,s,geometry)=>{geometry.drawRange.count=count;};}
}
function swing(THREE,inst,mesh,material,{sun=0,long=1,even=1,tail=[1,1,1],feather=[1,1,1],leg=null,glow=0}){
 const H=hangOf(mesh.geometry),u={phSway:{value:new THREE.Vector3()},phTime:{value:0},phWind:{value:0},phLong:{value:long},phSun:{value:sun},phEven:{value:even},phTail:{value:new THREE.Vector3(...tail)},phFeather:{value:new THREE.Vector3(...feather)},phGlow:{value:glow},phLeg:{value:new THREE.Vector4(...leg||[0,0,0],leg?1:0)},phPoll:{value:mesh.geometry.userData.akPoll},phHang:{value:new THREE.Vector4(H.bend,H.over,H.low,H.high)},phEars:{value:new THREE.Vector2(H.ears,H.draw)},phHands:{value:[new THREE.Vector4(),new THREE.Vector4()]},phCut:{value:new THREE.Vector3(1,1,9)},phFx:{value:new THREE.Vector4()},phFxA:{value:new THREE.Color()},phFxB:{value:new THREE.Color()}},previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,...rest){previous?.call(this,shader,...rest);Object.assign(shader.uniforms,u);shader.vertexShader=PARS+shader.vertexShader.replace('#include <begin_vertex>',LENGTH).replace('#include <skinning_vertex>','#include <skinning_vertex>'+SWAY);
  // Pale hair takes the colour of the sun as the coat does: warm in the evening.
  shader.vertexShader=shader.vertexShader.replace('hhMass=hairMass;','hhMass=hairMass;hhMass.w*=phEven;phPart=_hang.y;');
  // The tail and the hair over the hooves may have a colour of their own; magic hair glows a little towards its points.
  shader.fragmentShader='varying float phPart;uniform vec3 phTail,phFeather,phFxA,phFxB;uniform vec4 phLeg,phFx;uniform float phGlow,phTime;vec3 phLit=vec3(0.0);\nvec3 phHue(float h){return clamp(abs(fract(vec3(h)+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0)-1.0,0.0,1.0);}\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb*=phPart>2.5?phFeather:phPart>1.5?phTail:vec3(1.0);
 if(phPart>2.5)diffuseColor.rgb=mix(diffuseColor.rgb,phLeg.rgb*texture2D(map,vMapUv).g*2.5,phLeg.a*(1.0-smoothstep(.10,.72,hhLay.x)));   // on the leg it still has the colour of the leg
// Magic manes from the shop: the colour runs along every lock, the hairs keep their own light and dark.
 if(phFx.x>.5&&phPart<2.5&&(phFx.z>2.5||(phFx.z>1.5)==(phPart>1.5))){
  float phT=clamp(hhLay.x,0.0,1.0),phG=phFx.w,phS=clamp(texture2D(map,vMapUv).g*2.6,.25,1.5);vec3 phC=mix(phFxA,phFxB,pow(phT,1.5));
  if(phFx.y>2.5)phC=mix(vec3(dot(phHue(phT*.85+phTime*.05),vec3(.33))),phHue(phT*.85+phTime*.05),.86);
  else if(phFx.y>1.5){float phF=.72+.28*sin(phTime*9.0+phT*22.0)*sin(phTime*3.7+phT*9.0);phC*=phF;phG*=phF;}
  else phC+=.6*pow(max(0.0,sin(phT*60.0+phTime*2.3+hhMass.w*31.0)*sin(phT*37.0-phTime*1.1+hhMass.w*53.0)),12.0)*phS;
  diffuseColor.rgb=mix(diffuseColor.rgb,phC*phS*.50,.90);phLit=phC*phS*phG*(.05+.20*phT*phT);
 }`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*phGlow*(.12+.88*hhLay.x*hhLay.x)+phLit;');
  if(sun)shader.fragmentShader='uniform float phSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
 {vec3 phC=directionalLights[0].color;phC/=max(max(phC.r,max(phC.g,phC.b)),1.0e-4);float phLow=1.0-phC.b;outgoingLight*=mix(vec3(1.0),phC/max(dot(phC,vec3(.2126,.7152,.0722)),.05),phSun)*(1.0+.20*phLow);}
 #endif
#include <opaque_fragment>`);};
 material.customProgramCacheKey=()=>key+'|akhal-hair-10'+(sun?'-sun':'');
 const bone=inst.boneMap['DEF-neck_03'],p=new THREE.Vector3(),o=new THREE.Vector3(),turn=new THREE.Quaternion(),place=new THREE.Vector3(),size=new THREE.Vector3(),last=new THREE.Vector3(),root=new THREE.Vector3(),v=new THREE.Vector3(),speed=new THREE.Vector3(),s=new THREE.Vector3(),ds=new THREE.Vector3(),pull=new THREE.Vector3(),p2=new THREE.Vector3();let then=0,held=0,leap=0;
 const levels=mesh.geometry.userData.hairLevels;
 mesh.onBeforeRender=()=>{
  const level=levels[Math.min(inst.akhalLevel||0,levels.length-1)];if(mesh.geometry!==level)mesh.geometry=level;
  const now=performance.now()/1000,dt=now-then;if(dt<.004)return;then=now;u.phTime.value=now%1000;if(now-held>1.5)for(const q of u.phHands.value)q.w=0;   // nobody holds the reins any more
  // Everything in the horse's own directions: how the middle of the neck moves on him, and how fast he goes.
  inst.scene.matrixWorld.decompose(place,turn,size);turn.invert();p.setFromMatrixPosition(bone.matrixWorld).sub(place).applyQuaternion(turn);const rise=(place.y-root.y)/dt;o.copy(place).sub(root).applyQuaternion(turn).divideScalar(dt);root.copy(place);
  if(dt>.12||o.length()>40){last.copy(p);v.set(0,0,0);return;}
  pull.copy(p).sub(last).divideScalar(dt);last.copy(p);const ax=(pull.x-v.x)/dt,ay=(pull.y-v.y)/dt,az=(pull.z-v.z)/dt;v.copy(pull);speed.lerp(o,1-Math.exp(-dt*5));
  const fast=Math.min(1,Math.max(0,speed.z)/14),k=72,c=6.5,step=Math.min(dt,.05),lim=a=>Math.max(-14,Math.min(14,a));
  // High over a fence nothing presses the hair down any more: the mane floats up from the neck and settles again after the landing.
  leap=Math.max(leap*Math.exp(-dt*2.6),Math.min(1,Math.max(0,(Math.abs(rise)-1.5)/1.5)));
  pull.set(-lim(ax)*.5,-lim(ay)*.8,-lim(az)*.8);pull.addScaledVector(s,-k).addScaledVector(ds,-c);pull.z-=k*(.20*fast+.05*leap);pull.y+=k*(.085*fast+.17*leap);
  ds.addScaledVector(pull,step);s.addScaledVector(ds,step);if(s.length()>.26)s.setLength(.26);if(!Number.isFinite(s.x+s.y+s.z)){s.set(0,0,0);ds.set(0,0,0);}
  u.phSway.value.copy(s);u.phWind.value=.22+.78*fast;
 };
 shade(THREE,mesh,u);
 // One and the same object as long as he lives: every copy of the horse holds on to it, and what he has on stays on when his coat changes.
 const P=inst.proudHair||(inst.proudHair={worn:{mane:1,tail:1,fx:null,mask:3},up:{mane:0,tail:0,legs:[]},
  /** `mane`, `tail`: length as a share of his own; `fx`: {a,b,glow,mode} or null; `mask`: 1 mane, 2 tail, 3 both. */
  wear(w){Object.assign(P.worn,w);P.lay();},
  /** Hair that is plaited up no longer hangs loose. */
  tuck(part,on){P.up[part]=Math.max(0,P.up[part]+(on?1:-1));P.lay();},
  /** Leg wraps lie over the long hair of the leg: what grows above `height` (metres over the ground, in the hair's own measure) is under them. */
  under(height){P.up.legs.push(height);P.lay();return()=>{P.up.legs.splice(P.up.legs.indexOf(height),1);P.lay();};},
  lay(){const w=P.worn,f=w.fx,c=P.uniforms.phCut.value.set(P.up.mane?0:w.mane,P.up.tail?.14:w.tail,Math.min(9,...P.up.legs));P.mesh.userData.akCut=c.x===1&&c.y===1?null:[c.x,c.y];P.uniforms.phFx.value.set(f?1:0,f?f.mode:0,w.mask,f?f.glow:0);if(f){P.uniforms.phFxA.value.set(f.a);P.uniforms.phFxB.value.set(f.b);}}});
 Object.assign(P,{mesh,uniforms:u,levels,hand(side,world){held=performance.now()/1000;const q=mesh.worldToLocal(p2.copy(world));u.phHands.value[side==='left'?0:1].set(q.x,q.y,q.z,1);}});P.lay();
}

/** Lays the finish `h` ({color,roughness,env,specularColor,sun,pale,even,long,tail,feather,leg,glow}) on the hair; again when he gets
 * another coat. `tail` and `feather` are given as shares of `color`; `leg`: the coat that the hair over the hooves grows out of. `even`: how much the locks differ in tone; in deep black that would read
 * as tiles on a roof. */
export function dressHair(THREE,inst,mesh,h){
 const near=mesh.geometry.userData.hairLevels?.[0]||mesh.geometry;mesh.geometry=near;
 const old=mesh.material,m=new THREE.MeshPhysicalMaterial({name:'ProudHair',map:old.map,alphaTest:.18,alphaToCoverage:true,side:THREE.DoubleSide,roughness:h.roughness,metalness:0,specularIntensity:.62,envMapIntensity:h.env,anisotropy:.82});
 m.color.setRGB(...h.color);m.specularColor.setRGB(...h.specularColor);if(m.map)m.map.anisotropy=4;mesh.material=m;const i=inst.materials.indexOf(old);if(i>=0)inst.materials[i]=m;else inst.materials.push(m);old.dispose();
 inst.scene.updateMatrixWorld(true);applyHorseHairSurface({THREE,material:m,mesh,body:inst.skin,frame:inst.scene,eyes:[],pale:h.pale||null});
 const g=near.userData;swing(THREE,inst,mesh,m,h);
 // The levels share every attribute, also those that the hair shading has added.
 for(const c of g.hairLevels||[])if(c!==near)for(const [name,a]of Object.entries(near.attributes))c.setAttribute(name,a);
}
