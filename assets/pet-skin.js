/* What a pet is made of: hair that has strands, skin that has pores, and living eyes.
 *
 * Several of the licensed animals are museum scans or photo textures: the shape is right, but the eyes are
 * grey smudges and the coat is one flat colour. "skin" in a pet's manifest entry finishes the material:
 *   "skin": { "coat": one of COATS below, "forward": "+z", "up": "+y" (the mesh's own axes),
 *             "hair": strength 0..1, "on": [material names] (default: every material with "coat"/"eyes"),
 *             "eyes": { "at": [[x,y,z],...], "to": [[x,y,z],...] (where each eye looks), "r": radius,
 *                       "iris": colour, "pupil": "round"|"slit"|"bar", "size": 0..1, "open": how far the lids open 0..1, "glow": 0..1 },
 *             "also": a second skin for another material (the fawn's separate eyeballs) }
 * Positions are in the mesh's rest space, so everything stays put on a moving animal. One shader patch per
 * material: no extra meshes, textures or draw calls. */
import {dressEuropeanDragon,dressDragonEyes} from './dragon-skin.js?v=creatures-1';
import {gryphlingWings,gryphlingPaint} from './pet-gryphling.js?v=creatures-1';
import {FOX_COATS} from './pet-fox.js?v=creatures-1';
const AXIS={'+x':[1,0,0],'-x':[-1,0,0],'+y':[0,1,0],'-y':[0,-1,0],'+z':[0,0,1],'-z':[0,0,-1]};
const HELPERS=`
float pkH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float pkNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(pkH(i),pkH(i+vec3(1,0,0)),f.x),mix(pkH(i+vec3(0,1,0)),pkH(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(pkH(i+vec3(0,0,1)),pkH(i+vec3(1,0,1)),f.x),mix(pkH(i+vec3(0,1,1)),pkH(i+vec3(1,1,1)),f.x),f.y),f.z);}
/* strands lying back and down along the body; they melt into an even tone before they could shimmer */
float pkHair(vec3 m,float f){vec3 q=vec3(m.x*f*.13,(m.y+m.x*.22)*f,m.z*f);q+=pkNoise(m*28.0)*1.6;
 vec3 w=fwidth(q);float k=1.0-smoothstep(.45,1.3,max(w.y,w.z));return k>0.0?(pkNoise(q)-.5)*k:0.0;}
/* scattered round marks: distance to the nearest one, in cell units */
float pkSpots(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.0;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;
 d=min(d,length(g+vec3(pkH(c),pkH(c+7.3),pkH(c+15.1))*.7+.15-f)*(1.0+.5*pkH(c+3.0)));}return d;}
`;
/* pk: x 0 tail..1 nose, y 0 feet..1 top, z 0 middle..1 side. pm: the same axes in metres. pn: the rest normal.
   l0: brightness of the creator's own texture; c: the colour so far; e: light of its own; rg: roughness. */
const COATS={
 ...FOX_COATS,
 plain:'',
 /* wild rabbit: ticked fawn over the back, white below, a pale ring round the eye */
 rabbit:`float back=smoothstep(-.10,.62,pn.y+.18*(pkNoise(pm*14.0)-.5));
  vec3 fawn=mix(vec3(.29,.19,.115),vec3(.50,.36,.225),pkNoise(pm*vec3(60.0,190.0,190.0))*.75+.25*pkNoise(pm*9.0));
  c=mix(c,fawn*(.45+.75*l0),back*.86*smoothstep(.02,.16,pk.y));c*=.92;`,
 /* the wild rabbit of the meadow: every hair banded dark and sandy, a rusty nape, a white scut and belly */
 cottontail:`float back=smoothstep(-.80,-.25,pn.y+.22*(pkNoise(pm*13.0)-.5)),tick=pkNoise(pm*vec3(170.0,420.0,420.0)),lay=pkNoise(pm*vec3(40.0,120.0,120.0));
  vec3 fur=mix(vec3(.150,.108,.074),vec3(.300,.220,.140),smoothstep(.10,.90,tick*.6+lay*.4));fur=mix(fur,vec3(.330,.170,.072),smoothstep(.55,.68,pk.x)*smoothstep(.90,.76,pk.x)*smoothstep(.45,.70,pk.y)*.55);
  float white=max(1.0-back,smoothstep(.07,.03,pk.x)*smoothstep(.20,.32,pk.y));c=mix(fur*(.42+.95*l0),vec3(.60,.555,.48)*(.50+.62*l0),white);`,
 /* arctic hare: cool shadowed undercoat, warm where light comes through the ears */
 snow:`float under=smoothstep(.3,-.7,pn.y);c=mix(c,c*vec3(.74,.80,.90),under*.6);c*=.90+.12*pkNoise(pm*vec3(40.0,120.0,120.0));`,
 /* piglet: thin pink skin, blushed snout and ears, pale bristles, a little of the yard on its trotters */
 pig:`float mott=pkNoise(pm*16.0)*.6+pkNoise(pm*47.0)*.4,pore=pkNoise(pm*620.0);
  vec3 skin=mix(vec3(.60,.315,.262),vec3(.70,.43,.36),mott);skin*=.93+.12*pore;
  float snout=smoothstep(.945,.985,pk.x)*smoothstep(.30,.42,pk.y),ear=smoothstep(.84,.93,pk.y)*smoothstep(.14,.30,pk.z),low=smoothstep(.17,.03,pk.y);
  skin=mix(skin,vec3(.56,.21,.185),snout*.75);skin=mix(skin,vec3(.62,.25,.21),ear*.55);skin=mix(skin,skin*vec3(.86,.62,.55),smoothstep(.2,-.8,pn.y)*.55);
  float mud=smoothstep(.42,.75,pkNoise(pm*vec3(26.0,20.0,26.0))+.55*smoothstep(.30,.02,pk.y));skin=mix(skin,vec3(.145,.095,.062),mud*.55*smoothstep(.34,.04,pk.y));
  skin=mix(skin,vec3(.13,.085,.07),smoothstep(.045,.02,pk.y));
  float br=smoothstep(.10,.42,pkHair(pm,900.0));skin=mix(skin,vec3(.84,.70,.60),br*.30*(1.0-snout)*(1.0-ear));
  c=skin;rg=mix(.56,.30,snout)+.1*mud;`,
 /* a forest fawn: chestnut back, cream below, white dapples that hold a breath of light, moss along the spine */
 fawn:`float back=smoothstep(-.35,.55,pn.y),body=smoothstep(.40,.50,pk.y)*(1.0-smoothstep(.70,.79,pk.x)),head=smoothstep(.70,.80,pk.x);
  float cream=max(smoothstep(.05,-.6,pn.y),smoothstep(.90,1.0,pk.x+.03*(pkNoise(pm*30.0)-.5)));vec3 warm=mix(vec3(.205,.098,.042),vec3(.36,.195,.092),pkNoise(pm*vec3(16.0,42.0,42.0)));
  warm=mix(warm,vec3(.115,.056,.028),back*(1.0-head)*.5);vec3 coat=mix(warm,vec3(.64,.54,.41),cream*.9);
  float moss=back*body*smoothstep(.46,.70,pkNoise(pm*11.0));coat=mix(coat,vec3(.115,.145,.042),moss*.55);
  float hr=pkNoise(pm*vec3(60.0,330.0,330.0))-.5,sd=pkSpots(pm*vec3(23.0,27.0,27.0)+.5*(pkNoise(pm*60.0)-.5)),spot=(1.0-smoothstep(.24,.44,sd+hr*.26))*body*smoothstep(-.25,.2,pn.y)*smoothstep(.02,.10,pk.x);
  coat=mix(coat,vec3(.66,.57,.44),spot*.82);coat*=.35+1.05*smoothstep(.0,.62,l0);
  coat=mix(coat,vec3(.020,.015,.013),smoothstep(.972,.986,pk.x)*(1.0-smoothstep(.10,.17,pk.z)));
  c=mix(coat,c,smoothstep(.16,.05,l0));e+=vec3(.42,.95,.46)*spot*.085;`,
 /* a grown doe: the same chestnut without the dapples, greyer along the spine, dark shins, a white throat and flag */
 doe:`float back=smoothstep(-.30,.60,pn.y),head=smoothstep(.70,.80,pk.x),limb=smoothstep(.42,.30,pk.y);
  vec3 warm=mix(vec3(.150,.082,.043),vec3(.275,.165,.090),pkNoise(pm*vec3(12.0,34.0,34.0)));warm=mix(warm,vec3(.098,.066,.044),back*(1.0-head)*.62);warm=mix(warm,vec3(.135,.088,.056),limb*.55);
  float cream=max(smoothstep(-.10,-.72,pn.y)*(1.0-limb*.6),max(smoothstep(.945,.972,pk.x)*.75,smoothstep(.035,.0,pk.x)));vec3 coat=mix(warm,vec3(.58,.51,.42),cream*.82);coat=mix(coat,coat*vec3(.62,.56,.52),head*smoothstep(.35,.0,pk.z)*smoothstep(.945,.90,pk.x)*back);
  coat*=.42+.92*smoothstep(.02,.62,max(l0,.40*smoothstep(.915,.945,pk.x)*smoothstep(.05,.10,pk.z)));coat*=.88+.24*pkNoise(pm*vec3(50.0,260.0,260.0));coat=mix(coat,vec3(.020,.015,.013),smoothstep(.976,.988,pk.x)*(1.0-smoothstep(.10,.17,pk.z)));
  c=mix(coat,c*vec3(.55,.42,.34),smoothstep(.16,.05,l0)*(1.0-smoothstep(.90,.94,pk.x)));`,
 /* glimmer fox: silver over slate, dark stockings and ears, frost caught in the guard hairs */
 moon:`float back=smoothstep(-.2,.7,pn.y),sock=smoothstep(.34,.12,pk.y)*(1.0-smoothstep(.80,.9,pk.x)),tip=smoothstep(.90,.99,pk.y);
  float grain=.5+pkNoise(pm*vec3(30.0,150.0,150.0));vec3 silver=mix(vec3(.60,.66,.78),vec3(.20,.26,.42),back*.72)*mix(.72,1.12,grain-.5);
  silver=mix(silver,vec3(.045,.055,.115),max(sock,tip)*.86);silver=mix(silver,vec3(.82,.86,.93),smoothstep(.1,-.7,pn.y)*.55*(1.0-sock));
  c=mix(vec3(.012,.013,.02),silver*(.30+1.25*l0),smoothstep(.035,.16,l0));
  vec3 sp=pm*260.0;float g=pkH(floor(sp)),fr=1.0-smoothstep(.0,.30,length(fract(sp)-.5)),vis=1.0-smoothstep(.5,1.2,max(fwidth(sp.y),fwidth(sp.z)));
  e+=vec3(.55,.75,1.0)*step(.985,g)*fr*vis*back*.55;`,
 /* cinder chick: burnt down over live coals */
 ember:`float back=smoothstep(-.35,.75,pn.y+.35*(pk.y-.5)),t=clamp(back*.98+.42*(pkNoise(pm*34.0)-.5),0.0,1.0);
  vec3 coal=mix(vec3(.70,.30,.055),vec3(.40,.085,.016),smoothstep(.0,.5,t));coal=mix(coal,vec3(.050,.024,.018),smoothstep(.38,.80,t));
  float leg=smoothstep(.30,.27,pk.y);c=mix(coal*(.45+.85*l0),c*vec3(.55,.36,.28),leg);
  float seam=1.0-abs(2.0*pkNoise(pm*vec3(30.0,58.0,58.0)+vec3(0.0,-pkT*.10,0.0))-1.0);seam=smoothstep(.80,.985,seam);
  e+=vec3(1.0,.27,.035)*seam*(1.0-leg)*(.17+.06*sin(pkT*2.3+pm.y*40.0))*smoothstep(1.0,.55,t)*smoothstep(.12,.45,t);`,
 /* lion cub: tawny gold, paler below, a few faint spots, the photographed patches almost gone */
 lion:`float back=smoothstep(-.45,.75,pn.y);vec3 gold=mix(vec3(.68,.45,.19),vec3(.47,.245,.065),back)*(.86+.28*pkNoise(pm*vec3(9.0,30.0,30.0)));
  float sp=smoothstep(.36,.24,pkSpots(pm*vec3(13.0,17.0,17.0)))*back;gold*=1.0-.26*sp;gold=mix(gold,vec3(.24,.13,.05),smoothstep(.10,.03,pk.x)*.8);c=gold*(.72+.42*smoothstep(.05,.75,l0));c=mix(c,vec3(.80,.74,.62),smoothstep(.60,.72,pk.y)*smoothstep(.70,.80,pk.x));`,
 /* a duckling's down: buttery, never lacquered; the dark cap, eye stripe and back stay brown */
 duck:`float yel=smoothstep(.10,.34,max(c.r,c.g)-c.b),lum=dot(c,vec3(.3,.6,.1));vec3 down=mix(vec3(.44,.25,.045),vec3(.76,.50,.105),smoothstep(.10,.62,lum));down=mix(down,vec3(.80,.60,.24),smoothstep(.1,-.8,pn.y)*.5);
  down*=.86+.26*pkNoise(pm*vec3(26.0,60.0,60.0));vec3 dark=mix(vec3(.050,.036,.022),vec3(.150,.105,.055),smoothstep(.0,.25,lum));c=mix(dark,down,yel*smoothstep(.06,.26,lum));rg=.92;`,
 /* canyon wyvern: sun-bleached hide, dark back, thin wing skin (its roughness map is empty beside the torn edges: that must not become a mirror) */
 canyon:`float back=smoothstep(-.1,.8,pn.y)*(1.0-smoothstep(.16,.26,pk.z)),wing=smoothstep(.16,.26,pk.z);
  float cold=smoothstep(.0,.05,c.b-c.r);c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.7,.4,.3),cold*wing);
  vec3 hide=pow(max(c,0.0),vec3(.74))*vec3(1.42,1.20,.92);hide=mix(hide,hide*vec3(.42,.36,.34),back*.6);hide=mix(hide,hide*1.25+vec3(.06,.045,.025),smoothstep(.1,-.7,pn.y)*(1.0-wing)*.8);
  vec3 skin=pow(max(c,0.0),vec3(.70))*vec3(1.75,.95,.72);c=mix(hide,skin,wing);pkThin=wing*smoothstep(.0,.05,l0);rg=max(rg,.55);`,
 /* a photographed sheep: no ear tag, softer blacks */
 sheep:`float tag=smoothstep(.55,.35,c.b/max(.001,c.g))*smoothstep(.06,.14,c.g);c=mix(c,vec3(.15,.105,.075),tag);`,
};
export function petFinish(THREE,{model,materials,skin,height}){
 if(!skin)return null;
 if(skin.wings==='griffin'){const {wings,...rest}=skin,w=gryphlingWings(THREE,model);const a=petFinish(THREE,{model,materials,skin:rest,height});gryphlingPaint(materials);return {tick(t,dt,W,A){a?.tick(t);if(W)w?.tick(dt,t,W,A);},dispose(){w?.dispose();}};}
 if(skin.also){const {also,...own}=skin,a=petFinish(THREE,{model,materials,skin:own,height}),b=petFinish(THREE,{model,materials,skin:also,height});return {tick(t){a?.tick(t);b?.tick(t);}};}
 if(skin.coat==='dragon'){   // the Emberling is the ranch's European Dragon in small: the same skin
  let mesh=null;model.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='Low_Poly_Bake')mesh=o;});if(!mesh)return null;
  const rig={skin:mesh,scene:model,materials,profile:{}};dressDragonEyes(THREE,rig,skin.accent);dressEuropeanDragon(THREE,rig,mesh.material,{colors:{body:skin.body,accent:skin.accent},look:skin.look||{}});return {tick(){}};
 }
 let body=null;model.traverse(o=>{if(o.isMesh&&(!skin.on||[].concat(o.material).some(m=>skin.on.includes(m.name)))&&(!body||o.geometry.attributes.position.count>body.geometry.attributes.position.count))body=o;});if(!body)return null;
 const F=new THREE.Vector3(...AXIS[skin.forward||'+z']),U=new THREE.Vector3(...AXIS[skin.up||'+y']),L=new THREE.Vector3().crossVectors(U,F).normalize();
 const g=body.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,mn=b.min.clone(),mx=b.max.clone(),lo=a=>Math.min(mn.dot(a),mx.dot(a)),hi=a=>Math.max(mn.dot(a),mx.dot(a));
 const box=new THREE.Vector4(lo(F),hi(F)-lo(F),lo(U),hi(U)-lo(U)),half=Math.max(Math.abs(lo(L)),Math.abs(hi(L))),metre=(height||.5)/Math.max(1e-6,hi(U)-lo(U));
 const E=skin.eyes,at=E?E.at.map(v=>new THREE.Vector3(...v)):[],to=E?at.map((v,i)=>new THREE.Vector3(...(E.to?.[i]||L.clone().multiplyScalar(Math.sign(v.dot(L))||1).addScaledVector(F,.5).toArray())).normalize()):[];while(at.length<2){at.push(new THREE.Vector3(1e6,1e6,1e6));to.push(new THREE.Vector3(1,0,0));}
 const uniforms={pkF:{value:F},pkU:{value:U},pkL:{value:L},pkBox:{value:box},pkHalf:{value:half},pkM:{value:metre},pkT:{value:0},pkHairK:{value:skin.hair??.6},pkThinC:{value:new THREE.Color(skin.light||'#b8522e')},
  pkAt:{value:at},pkTo:{value:to},pkR:{value:E?.r||0},pkIris:{value:new THREE.Color(E?.iris||'#3a2412')},pkPupil:{value:E?.size??.55},pkGlow:{value:E?.glow||0},pkOpen:{value:E?.open??.95}};
 const coat=COATS[skin.coat]??'',eyes=!!E,part=!!g.attributes.aPk,shape={slit:'abs(q.x)/max(.02,.62*sqrt(max(0.0,1.0-q.y*q.y/.62)))*1.9',bar:'length(vec2(q.x*.74,q.y*1.9))'}[E?.pupil]||'r';
 for(const m of materials){
  if(skin.on&&!skin.on.includes(m.name)||!m.isMeshStandardMaterial)continue;
  const prev=m.onBeforeCompile,key0=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?m.customProgramCacheKey.bind(m):()=>'';
  m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);Object.assign(sh.uniforms,uniforms);
   sh.vertexShader=`varying vec3 vPk;varying vec3 vPkN;${part?'attribute vec2 aPk;varying vec2 vPkA;':''}${eyes?'uniform vec3 pkAt[2],pkTo[2],pkU;varying vec3 vPkX;varying vec3 vPkY;':''}\n`+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPk=position;vPkN=normal;'+(part?'vPkA=aPk;':'')).replace('#include <project_vertex>',`#include <project_vertex>
   ${eyes?`{int i=distance(position,pkAt[0])<distance(position,pkAt[1])?0:1;vec3 ex=normalize(cross(pkU,pkTo[i])),ey=cross(pkTo[i],ex);
    #ifdef USE_SKINNING
     ex=(skinMatrix*vec4(ex,0.0)).xyz;ey=(skinMatrix*vec4(ey,0.0)).xyz;
    #endif
    vPkX=normalize((modelViewMatrix*vec4(ex,0.0)).xyz);vPkY=normalize((modelViewMatrix*vec4(ey,0.0)).xyz);}`:''}`);
   sh.fragmentShader=`varying vec3 vPk;varying vec3 vPkN;${part?'varying vec2 vPkA;':''}uniform vec3 pkF,pkU,pkL,pkIris,pkThinC;uniform vec4 pkBox;uniform float pkHalf,pkM,pkT,pkHairK,pkR,pkPupil,pkGlow,pkOpen;${eyes?'uniform vec3 pkAt[2],pkTo[2];varying vec3 vPkX;varying vec3 vPkY;':''}\n`+HELPERS+sh.fragmentShader
    .replace('#include <map_fragment>','#include <map_fragment>\nfloat pkL0=sqrt(max(0.0,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))));')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 vec3 pkE=vec3(0.0);float pkThin=0.0,pkStrand=0.0,pkEyeK=0.0;vec2 pkQ=vec2(0.0);
 {vec3 pk=vec3((dot(vPk,pkF)-pkBox.x)/pkBox.y,(dot(vPk,pkU)-pkBox.z)/pkBox.w,abs(dot(vPk,pkL))/pkHalf),pm=vec3(dot(vPk,pkF),dot(vPk,pkU)-pkBox.z,dot(vPk,pkL))*pkM,pn=normalize(vec3(dot(vPkN,pkF),dot(vPkN,pkU),dot(vPkN,pkL)));
  vec3 c=diffuseColor.rgb,e=vec3(0.0);float l0=pkL0,rg=roughnessFactor;
  ${coat}
  float pkFront=smoothstep(.45,.8,abs(pn.x));pkStrand=mix(pkHair(pm,640.0)+.6*pkHair(pm+3.1,300.0),pkHair(pm.yxz,640.0)+.6*pkHair(pm.yxz+3.1,300.0),pkFront);c*=1.0+pkStrand*pkHairK*1.15;
  ${eyes?`for(int i=0;i<2;i++){vec3 d=vPk-pkAt[i];float dep=dot(d,pkTo[i]);if(abs(dep)>pkR*2.2)continue;vec3 ex=normalize(cross(pkU,pkTo[i])),ey=cross(pkTo[i],ex);vec2 q=vec2(dot(d,ex),dot(d,ey))/pkR;float r=length(q*vec2(.92,1.06));if(r>1.75)continue;
   float a=atan(q.y,q.x),fib=.62+.38*pkNoise(vec3(cos(a)*7.0,sin(a)*7.0,r*4.0))+.22*pkNoise(vec3(cos(a)*22.0,sin(a)*22.0,r*2.0));
   vec3 ic=mix(pkIris*1.25,pkIris*.35,smoothstep(.25,.95,r))*fib;ic=mix(ic,vec3(.006,.005,.005),smoothstep(.74,.92,r));float pr=${shape};ic=mix(ic,vec3(.002),1.0-smoothstep(pkPupil*.86,pkPupil,pr));
   // lids: an almond cut out of the ball, shaded under the upper one, with a dark waterline round it
   float gap=pkOpen*(1.0-pow(min(1.0,abs(q.x)/1.10),2.4)),in0=gap-abs(q.y+.04),aa=max(.05,fwidth(q.y)*1.5);
   float k=min(1.0-smoothstep(1.0-aa,1.0+aa,r),smoothstep(-aa,aa,in0));ic*=mix(.30,1.0,smoothstep(.0,.42,gap-q.y));
   ${part?'k=(1.0-smoothstep(.96,1.04,r))*smoothstep(-.35,-.65,vPkA.x);':''}
   float lid=smoothstep(1.7,1.0,r)*smoothstep(-.62,-.02,in0);c*=mix(1.0,.24,lid*lid${part?'*0.0':''});
   c=mix(c,ic,k);rg=mix(rg,.09,k);pkEyeK=max(pkEyeK,k);pkQ=k>0.0?q:pkQ;pkStrand*=1.0-k;
   // the sky caught in the wet of the eye
   float hl=(1.0-smoothstep(.10,.20,length(q-vec2(-.26,.40))))+.35*(1.0-smoothstep(.05,.11,length(q-vec2(.30,-.32))));e=mix(e,vec3(hl)*.38+ic*pkGlow,k);}`:''}
  diffuseColor.rgb=c;roughnessFactor=clamp(rg,.06,1.0);pkE=e;}`)
    .replace('#include <clearcoat_normal_fragment_begin>',`
 {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
  normal=normalize(abs(det)*normal-sign(det)*(dFdx(pkStrand)*r1+dFdy(pkStrand)*r2)*pkHairK*.0011);}
 ${eyes?'if(pkEyeK>0.0)normal=normalize(normal+(vPkX*pkQ.x+vPkY*pkQ.y)*.62*pkEyeK);':''}
#include <clearcoat_normal_fragment_begin>`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(0.0),pkEyeK)+pkE;`)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 #ifdef USE_SHEEN
  material.sheenColor*=1.0-pkEyeK;
 #endif`)
    .replace('#include <opaque_fragment>',`
 #if NUM_DIR_LIGHTS > 0
 {float through=max(0.0,-dot(normal,directionalLights[0].direction));outgoingLight+=pkThinC*directionalLights[0].color*through*pkThin*.10;}
 #endif
#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>key0()+'|pet-skin-1:'+(skin.coat||'')+':'+(eyes?E.pupil||'round':'');m.needsUpdate=true;
 }
 return {uniforms,tick(t){uniforms.pkT.value=t%1000;}};
}
