/* Living skin for the European Dragon (Regina Cachoa, CC BY 4.0). The creator's mesh, UVs, weights,
 * clips, albedo and baked relief are untouched files; this decides at runtime what each part is made of.
 *
 *  - hide: small keeled scales (dragon-scales.webp, original art) over the baked relief, each with its
 *    own tone, dark in the seams and worn glossy on the crown, darker along the back;
 *  - belly: broad overlapping scutes that run from the jaw to the tail and follow the spine;
 *  - horn: antlers, spikes, claws and scale tips are horn, not body colour;
 *  - wings: a thin veined skin between dark fingers that the sun lights from behind;
 *  - eyes: a wet, slit-pupilled eye instead of a painted ball.
 *
 * Four numbers per vertex carry that (see zones()): they are measured once per file from the bind pose
 * and shared by every dragon cloned from it. No extra meshes, draw calls or per-frame work. */
const zoneCache=new WeakMap(),scaleTextures=new WeakMap();
function scaleTexture(THREE){
 let t=scaleTextures.get(THREE);
 if(!t){t=new THREE.TextureLoader().load(new URL('./models/horse-imports/dragon-skin/dragon-scales.webp',import.meta.url).href);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;scaleTextures.set(THREE,t);}
 return t;
}
/* x: +1 on the belly line, -1 on the back line (0 on limbs); y: metres of spine from the tail tip, in the
   model's own units; z: how much the wing owns the vertex; w: 1 on the trunk, neck, head and tail. */
function zones(THREE,skin){
 const g=skin.geometry;if(zoneCache.has(g))return zoneCache.get(g);
 const bones=skin.skeleton.bones,inv=skin.skeleton.boneInverses,m=new THREE.Matrix4(),at=bones.map((b,i)=>new THREE.Vector3().setFromMatrixPosition(m.multiplyMatrices(inv[i],skin.bindMatrix).invert()));
 const name=b=>b.name.replace(/\./g,''),axis=i=>/^DEF-(Spine|neck|tail|Bone|Teeth|lid|eye)/i.test(name(bones[i])),wing=i=>/^DEF-(Wing|Shoulder_Blade)/i.test(name(bones[i]));
 const line=[];
 bones.forEach((b,i)=>{const n=name(b);let k=null,x;if(x=/^DEF-tail0*(\d*)_/.exec(n))k=-Number(x[1]||0)-1;else if(x=/^DEF-Spine0*(\d*)_/.exec(n))k=Number(x[1]||0);else if(x=/^DEF-neck0*(\d*)_/.exec(n))k=20+Number(x[1]||0);if(k!==null)line.push([k,at[i].clone().setX(0)]);});
 line.sort((a,b)=>a[0]-b[0]);const pts=line.map(l=>l[1]);
 if(pts.length>2){const a=pts[pts.length-1];pts.push(new THREE.Vector3(0,a.y-1.30,a.z+1.35));pts.unshift(pts[0].clone().add(new THREE.Vector3(0,0,-1.2)));}
 const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+pts[i].distanceTo(pts[i-1]));
 const P=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight,out=new Float32Array(P.count*4),p=new THREE.Vector3(),q=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3(),isAxis=bones.map((_,i)=>axis(i)),isWing=bones.map((_,i)=>wing(i));
 for(let i=0;i<P.count;i++){
  p.fromBufferAttribute(P,i);let wa=0,ww=0;for(let j=0;j<4;j++){const b=J.getComponent(i,j),w=W.getComponent(i,j);if(isAxis[b])wa+=w;if(isWing[b])ww+=w;}
  // Nearest point of the spine, and which way is "down" there: the neck's belly faces forward.
  let best=1e9,s=0,vy=-1,vz=0,cy=0,cz=0;q.set(0,p.y,p.z);
  for(let k=1;k<pts.length;k++){d.subVectors(pts[k],pts[k-1]);const l=d.lengthSq(),t=Math.max(0,Math.min(1,c.subVectors(q,pts[k-1]).dot(d)/l));c.copy(pts[k-1]).addScaledVector(d,t);const e=c.distanceToSquared(q);if(e<best){best=e;s=len[k-1]+(len[k]-len[k-1])*t;const n=Math.sqrt(l);vy=-d.z/n;vz=d.y/n;cy=q.y-c.y;cz=q.z-c.z;}}
  const r=Math.hypot(p.x,cy,cz)||1,N=g.attributes.normal,facing=N?N.getY(i)*vy+N.getZ(i)*vz:0;
  out[i*4]=(((cy*vy+cz*vz)/r)*.55+facing*.45)*wa;out[i*4+1]=s;out[i*4+2]=ww;out[i*4+3]=wa;
 }
 g.setAttribute('dsZone',new THREE.BufferAttribute(out,4));zoneCache.set(g,out);return out;
}
const NOISE=`
float dsH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float dsN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(dsH(i),dsH(i+vec3(1,0,0)),f.x),mix(dsH(i+vec3(0,1,0)),dsH(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(dsH(i+vec3(0,0,1)),dsH(i+vec3(1,0,1)),f.x),mix(dsH(i+vec3(0,1,1)),dsH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* From two saved colours (body, accent) to a whole animal. A variant may name any of these itself. */
export function dragonPalette(THREE,body,accent,look={}){
 const b=new THREE.Color(body),a=new THREE.Color(accent),C=v=>new THREE.Color(v),mix=(x,y,t)=>x.clone().lerp(y,t);
 return {body:mix(b,b.clone().multiplyScalar(.55),.5),back:look.back?C(look.back):mix(b,C('#050506'),.78),belly:look.belly?C(look.belly):mix(a,C('#6f6656'),.62).multiplyScalar(.52),accent:a.clone(),
  membrane:look.membrane?C(look.membrane):mix(b,a,.16).multiplyScalar(.62),light:look.light?C(look.light):mix(a,b,.35),horn:look.horn?C(look.horn):C('#a8997c'),eye:look.eye?C(look.eye):a.clone(),glow:look.glow?C(look.glow):C('#000000')};
}
export function dressEuropeanDragon(THREE,rig,material,{colors,look={}}){
 zones(THREE,rig.skin);
 const u={};for(const k of ['body','back','belly','accent','membrane','light','horn','glow'])u[k]={value:new THREE.Color()};
 u.scales={value:scaleTexture(THREE)};u.tile={value:look.tile||11};u.scute={value:look.scute||3.1};u.relief={value:look.relief||.85};u.elder={value:rig.profile?.dragonShapeFile?1:0};
 material.map&&(material.map.anisotropy=Math.max(4,material.map.anisotropy||1));
 material.color.set(0xffffff);material.metalness=0;material.roughness=1;material.opacity=1;material.transparent=false;material.depthWrite=true;material.envMapIntensity=.9;
 material.userData.dragonSkin=u;
 const set=(body,accent)=>{const p=dragonPalette(THREE,body,accent,look);for(const k in p)if(u[k])u[k].value.copy(p[k]);for(const e of rig.materials||[])if(e.userData.dragonEye)e.userData.dragonEye.iris.value.copy(p.eye);return p;};
 material.onBeforeCompile=shader=>{
  for(const k in u)shader.uniforms['ds_'+k]=u[k];
  shader.vertexShader='attribute vec4 dsZone;varying vec4 vDs;varying vec3 vDsP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDs=dsZone;vDsP=position;');
  shader.fragmentShader=`uniform vec3 ds_body,ds_back,ds_belly,ds_accent,ds_membrane,ds_light,ds_horn,ds_glow;uniform sampler2D ds_scales;uniform float ds_tile,ds_scute,ds_relief,ds_elder;varying vec4 vDs;varying vec3 vDsP;
`+NOISE+shader.fragmentShader
  .replace('#include <map_fragment>',`#include <map_fragment>
 vec3 dsC=diffuseColor.rgb;float dsL=dot(dsC,vec3(.2126,.7152,.0722));
 // The head has texture islands of its own, so its finer scales meet the neck's at an existing seam.
 float dsHead=step(vMapUv.x,.1725)*step(.585,vMapUv.y)*step(vMapUv.y,.69);
 vec4 dsS=texture2D(ds_scales,vMapUv*ds_tile*(1.0+dsHead*.7));
 float dsCav=dsS.b,dsId=dsS.a;
 float dsWing=smoothstep(.45,.85,vDs.z);
 // A wing is two skins back to back. When it folds they cross; each is only ever seen from its own side.
 if(dsWing>.5&&!gl_FrontFacing)discard;
 // The creator painted horn a flat beige and scale tips violet; the wing skin is the only green.
 float dsHorn=smoothstep(.042,.064,dsL)*smoothstep(.004,.010,dsC.g-dsC.b)*(1.0-dsWing);
 float dsLong=ds_elder*step(.17,vMapUv.x)*step(vMapUv.x,.205)*step(.604,vMapUv.y)*step(vMapUv.y,.652);dsHorn=max(dsHorn,dsLong);
 float dsTip=smoothstep(.006,.05,dsC.b-dsC.g)*smoothstep(.03,.16,dsL)*(1.0-dsWing);
 float dsSheet=dsWing*smoothstep(.020,.046,dsL);
 float dsBack=smoothstep(.05,.85,-vDs.x),dsBelly=smoothstep(.40,.66,vDs.x+(dsN(vDsP*7.0)-.5)*.10)*(1.0-dsWing)*(1.0-dsHorn);
 float dsBroad=dsN(vDsP*1.1)*.6+dsN(vDsP*2.7+9.0)*.4,dsTone=clamp(.62+pow(max(dsL,0.0),.5)*1.5,.6,1.45);
 vec3 dsHide=mix(ds_body,ds_back,clamp(dsBack*.85+smoothstep(.50,.72,dsBroad)*.55*(1.0-dsBack),0.0,1.0));
 dsHide*=mix(.66,1.30,dsId)*dsTone;
 dsHide=mix(dsHide,ds_accent*.42,smoothstep(.90,.97,dsId)*.16*(1.0-dsWing)+dsTip*.55);
 dsHide*=mix(.22,1.16,dsCav);
 // Scutes: each plate rises from under the one before it and ends in a worn, paler lip.
 float dsAlong=vDs.y*ds_scute,dsPlate=fract(dsAlong),dsPid=floor(dsAlong);
 float dsGroove=smoothstep(0.0,.10,dsPlate)*(1.0-smoothstep(.95,1.0,dsPlate));
 vec3 dsUnder=ds_belly*mix(.80,1.16,dsH(vec3(dsPid,3.0,7.0)))*mix(.24,1.0,dsGroove)*(.66+.34*dsN(vDsP*vec3(5.0,16.0,16.0))+.22*dsN(vDsP*vec3(34.0,60.0,60.0)))*(1.0+.20*smoothstep(.70,.94,dsPlate))*mix(.72,1.06,dsCav);
 dsHide=mix(dsHide,dsUnder,dsBelly);
 // Horn darkens to its root and carries fine growth lines.
 vec3 dsHornC=ds_horn*mix(.16,.74,smoothstep(.052,.125,dsL))*(.70+.42*dsN(vDsP*vec3(16.0,5.0,16.0)))*(.86+.24*dsN(vDsP*vec3(46.0,46.0,46.0)));
 // The elder build's long horns: rings close together at the root, a paler worn tip.
 float dsUp=clamp((vMapUv.y-.605)/.045,0.0,1.0);
 float dsRing=sin(pow(dsUp,.72)*88.0+dsN(vDsP*5.0)*2.4)*(1.0-smoothstep(.55,.85,dsUp));
 dsHornC=mix(dsHornC,ds_horn*mix(.30,1.25,pow(dsUp,1.4))*(1.0+dsRing*.30)*(.82+.30*dsN(vDsP*vec3(20.0,20.0,20.0))),dsLong);
 dsHide=mix(dsHide,dsHornC,dsHorn);
 // Wing skin: blood close to the surface along the painted veins, thin and even between them.
 float dsBlood=smoothstep(-.014,.024,dsC.r-dsC.g),dsThin=clamp(dsL/.072,.35,1.25);
 vec3 dsVp=vDsP+vec3(dsN(vDsP*1.7),dsN(vDsP*1.7+5.0),dsN(vDsP*1.7+11.0))*.9;
 float dsV1=1.0-abs(2.0*dsN(dsVp*vec3(1.5,1.1,1.5))-1.0),dsV2=1.0-abs(2.0*dsN(dsVp*vec3(4.2,3.4,4.2)+3.0)-1.0);
 float dsVein=max(smoothstep(.90,.985,dsV1),smoothstep(.90,.99,dsV2)*.55)*dsWing;
 // Leather, not cloth: greyer than the scales, darker toward the arm and where the skin gathers.
 vec3 dsHideTone=mix(vec3(dot(ds_membrane,vec3(.2126,.7152,.0722))),ds_membrane,.62);
 float dsGather=smoothstep(.12,.92,dsN(dsVp*vec3(.9,.45,.9)))*.55+dsBroad*.45;
 vec3 dsSkin=mix(dsHideTone,mix(dsHideTone,ds_back,.55),dsBlood*.60)*mix(.30,1.0,pow(dsThin/1.25,1.35))*mix(.62,1.12,dsGather)*mix(.84,1.05,dsCav);
 dsSkin=mix(dsSkin,ds_back*.8+ds_body*.10,dsVein*.46);
 diffuseColor.rgb=mix(dsHide,dsSkin,dsSheet);`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(mix(.88,.43,dsCav),.60-.10*dsCav,dsBelly);
 roughnessFactor=mix(roughnessFactor,.46,dsHorn);roughnessFactor=mix(roughnessFactor,.58,dsSheet);`)
  .replace('#include <normal_fragment_maps>',`
#ifdef USE_NORMALMAP_TANGENTSPACE
 vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.0-1.0;
 mapN.xy*=(1.0+.5*(1.0-dsWing))*(1.0-.85*dsLong);
 mapN.xy+=(dsS.rg*2.0-1.0)*ds_relief*(1.0-dsHorn)*(1.0-dsBelly*.62)*mix(1.0,.16,dsSheet);
 mapN.xy*=normalScale;normal=normalize(tbn*mapN);
#endif
 // Folded skin can show a face whose smoothed normal points away; without this it mirrors the sky.
 {vec3 toEye=normalize(vViewPosition);float facing=dot(normal,toEye);if(facing<.10)normal=normalize(normal+toEye*(.10-facing));}
 {// The step between two scutes, turned into a slope along the spine.
  float slope=(smoothstep(.0,.10,dsPlate)*(1.0-smoothstep(.10,.16,dsPlate))*1.6-smoothstep(.86,.98,dsPlate)*1.9+.22)*dsBelly;
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
  vec3 grad=(dFdx(vDs.y)*r1+dFdy(vDs.y)*r2)*sign(det);float gl=length(grad);
  if(gl>1e-9)normal=normalize(normal-grad/gl*slope*.30);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=ds_glow*(1.0-smoothstep(.12,.42,dsCav))*(1.0-dsSheet)*smoothstep(-.2,.5,vDs.x)*vDs.w*(1.0-dsHorn)*.35+ds_glow*(1.0-dsGroove)*dsBelly*.5;`)
  .replace('#include <opaque_fragment>',`
 #if NUM_DIR_LIGHTS > 0
 {float through=max(0.0,-dot(normal,directionalLights[0].direction));
  // Sun behind the wing: warm light through thin skin, stopped by the veins and fingers.
  outgoingLight+=ds_light*directionalLights[0].color*pow(through,.8)*dsSheet*mix(1.0,.45,dsVein)*mix(1.0,.72,dsBlood)*dsThin*.105*clamp(.35+dot(ds_membrane,vec3(.2126,.7152,.0722))*7.0,.35,1.0);}
 #endif
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>'dragon-skin-1';material.needsUpdate=true;
 set(colors.body,colors.accent);
 return {uniforms:u,set};
}
/* The eye: a slit pupil that points where the head points, fibres round it, a dark rim and a wet film. */
export function dressDragonEyes(THREE,rig,color){
 const done=[];
 rig.scene.traverse(mesh=>{
  if(!mesh.isMesh||!/^Material\.?001$/.test(mesh.material?.name||''))return;
  const g=mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();const c=g.boundingBox.getCenter(new THREE.Vector3()),side=Math.sign(c.x)||1;
  const material=new THREE.MeshPhysicalMaterial({name:'Dragon_eye',color:0xffffff,roughness:.16,metalness:0,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.7});
  const u={iris:{value:new THREE.Color(color)},centre:{value:c},look:{value:new THREE.Vector3(side*.80,-.06,.60).normalize()}};material.userData.dragonEye=u;
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{deIris:u.iris,deCentre:u.centre,deLook:u.look});
   shader.vertexShader='varying vec3 vDeP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDeP=position;');
   shader.fragmentShader='uniform vec3 deIris,deCentre,deLook;varying vec3 vDeP;\n'+NOISE+shader.fragmentShader.replace('#include <map_fragment>',`
 vec3 deD=normalize(vDeP-deCentre),deUp=normalize(vec3(0.0,1.0,0.0)-deLook*deLook.y),deSide=cross(deUp,deLook);
 vec2 deQ=vec2(dot(deD,deSide),dot(deD,deUp));float deF=dot(deD,deLook),deR=length(deQ),deA=atan(deQ.y,deQ.x);
 float deIn=smoothstep(.0,.2,deF);
 float deFib=.55+.45*dsN(vec3(cos(deA)*9.0,sin(deA)*9.0,deR*5.0))+.25*dsN(vec3(cos(deA)*26.0,sin(deA)*26.0,deR*3.0));
 vec3 deCol=mix(deIris*1.05,deIris*.30,smoothstep(.18,.72,deR))*deFib;
 deCol=mix(deCol,vec3(.012,.009,.008),smoothstep(.66,.80,deR));
 float deSlit=1.0-smoothstep(.055,.085,abs(deQ.x)/(max(.0,1.0-pow(abs(deQ.y)/.60,1.6))+.02));
 deCol=mix(deCol,vec3(.002),deSlit*step(abs(deQ.y),.60));
 diffuseColor.rgb=mix(vec3(.012,.009,.008),deCol,deIn);`)
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=deCol*deIn*.07;');
  };
  material.customProgramCacheKey=()=>'dragon-eye-1';
  const old=mesh.material;mesh.material=material;const i=rig.materials?.indexOf(old);if(i>=0)rig.materials[i]=material;else rig.materials?.push(material);done.push(material);
 });
 return done;
}
