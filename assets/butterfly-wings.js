/* Butterfly wings for horses: two broad skins on each side, thin enough for the sun to shine through, painted scale by scale. At rest they are
 * held up over the back and opened and closed slowly, as a butterfly does in the sun; with somebody in the saddle they stand in a wide V that
 * leaves room for knees and elbows; in the air the whole wing beats, and its tip follows a moment later.
 * The pictures and the outlines are our own drawing (tools/butterfly-wings). What the wings are doing comes from wing-motion.mjs. */
const TAU=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
/** plain: a middle colour until the picture is there. under: what the lower side makes of it. tone: laid over the
 * picture, for skins so pale that the sun would bleach them. shine: colour seen from the side and from straight ahead, and how much of it (only where the relief picture says so). glow: a light of its own, for the dark. through: how much sun comes through. */
export const FLUTTERS=Object.freeze({
 monarch:{plain:'#a85a22',under:[1.10,.98,.84],through:.36},
 swallowtail:{plain:'#b89a4a',under:[1.02,1.0,.92],through:.40,tone:[.88,.76,.55]},
 peacock:{plain:'#7c2f1c',under:[.80,.74,.78],through:.34},
 morpho:{plain:'#1a5cb4',under:[.62,.74,.98],through:.22,shine:['#5a2fd8','#19b4ff',.85]},
 luna:{plain:'#a9cf9a',under:[.96,1.0,.98],through:.50,glow:.10,tone:[.58,.66,.42]},
});
export const isFlutter=key=>Object.prototype.hasOwnProperty.call(FLUTTERS,key);
/** How far the skin starts from its joint in the drawing: it is moved in by this, so that it grows out of the coat. */
const INSET=.095;
const HEAD=`uniform vec4 fbBend;uniform float fbTime;varying vec2 vFb;
 // How high the skin stands over its plane at a place: the tip follows the beat, the back edge ripples, and it is never quite flat.
 float fbH(vec2 p){float r=max(p.x,0.0);return fbBend.x*.20*r*r+fbBend.y*.32*r*(p.y+.10)+fbBend.z*r*sin(r*2.7+p.y*2.4-fbTime)*(.4+smoothstep(.5,-.9,p.y))-.055*p.y*p.y+.016*r*sin(p.x*4.3+p.y*2.6);}
`;
const NORMAL=`vec2 fbP=position.xz;float fbE=.01;vec3 objectNormal=normalize(vec3(-(fbH(fbP+vec2(fbE,0.0))-fbH(fbP-vec2(fbE,0.0)))/(2.0*fbE),1.0,-(fbH(fbP+vec2(0.0,fbE))-fbH(fbP-vec2(0.0,fbE)))/(2.0*fbE)));
#ifdef USE_TANGENT
 vec3 objectTangent=vec3(tangent.xyz);
#endif
`;
const PLACE='vec3 transformed=position;vFb=position.xz;transformed.y+=fbH(position.xz);';

export function createButterflyWings(THREE,{small=false}={}){
 const kinds=new Map(),live=new Set();let shapes=null,skins=null;
 const ask=(path)=>fetch(new URL(path,import.meta.url)).then(r=>{if(!r.ok)throw Error('Butterfly wings: HTTP '+r.status+' '+path);return r;});
 /** The skins of all kinds are one small file. */
 function outlines(){return shapes||=ask('./models/butterfly/wings.bin?v=1').then(r=>r.arrayBuffer()).then(b=>{const n=new DataView(b).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),from=4+n;skins={};
  for(const [kind,parts]of Object.entries(head)){skins[kind]=['fore','hind'].map(part=>{const h=parts[part],p=new Int16Array(b,from+h.at,h.n*2),uv=new Uint16Array(b,from+h.at+h.n*4,h.n*2),ix=new Uint16Array(b,from+h.at+h.n*8,h.t*3),at=new Float32Array(h.n*3);
   for(let i=0;i<h.n;i++){at[i*3]=p[i*2]/1e4-INSET;at[i*3+2]=p[i*2+1]/1e4;}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(at,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(h.n*3).map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(uv),2,true));
   // Drawn from above with x to the right and z up: that is the lower side here, so every face is turned round.
   const t=new Uint16Array(ix.length);for(let i=0;i<ix.length;i+=3){t[i]=ix[i];t[i+1]=ix[i+1];t[i+2]=ix[i+2];}g.setIndex(new THREE.BufferAttribute(t,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(1,0,-.35),2.6);return g;});}
  return skins;});}
 const texel=(r,g,b,srgb)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 const picture=(name,srgb)=>ask('./textures/butterfly/'+name+'.webp?v=1').then(r=>r.blob()).then(b=>createImageBitmap(b,{imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(b=>small?createImageBitmap(b,{resizeWidth:b.width>>1,resizeHeight:b.height>>1,resizeQuality:'high'}):b)
  .then(b=>{const t=new THREE.Texture(b);t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=small?2:8;t.needsUpdate=true;return t;});
 /** The pictures of a kind, shared by all horses that wear it. */
 function sheet(kind){let s=kinds.get(kind);if(s)return s;const c=new THREE.Color(FLUTTERS[kind].plain).convertLinearToSRGB?.()||new THREE.Color(FLUTTERS[kind].plain);
  s={map:texel(c.r*255,c.g*255,c.b*255,true),relief:texel(128,128,0),ready:null};kinds.set(kind,s);
  if(typeof createImageBitmap==='function'&&typeof fetch==='function')s.ready=Promise.all([picture(kind,true),picture(kind+'-relief',false)]).then(([map,relief])=>{s.map.dispose();s.relief.dispose();s.map=map;s.relief=relief;for(const m of live)if(m.userData.kind===kind){m.map=map;m.normalMap=relief;}}).catch(e=>console.warn('Butterfly sheets unavailable',e));
  return s;}
 function material(kind,uniforms){
  const F=FLUTTERS[kind],s=sheet(kind),m=new THREE.MeshStandardMaterial({name:'Butterfly wing '+kind,color:new THREE.Color(...(F.tone||[1,1,1])),map:s.map,normalMap:s.relief,normalScale:new THREE.Vector2(.9,.9),roughness:.58,metalness:0,side:THREE.DoubleSide,envMapIntensity:.8});m.userData.kind=kind;m.userData.fine=true;
  const u={...uniforms,fbUnder:{value:new THREE.Vector3(...F.under)},fbThrough:{value:F.through},fbGlow:{value:F.glow||0},fbSide:{value:new THREE.Color(F.shine?.[0]||'#000')},fbFace:{value:new THREE.Color(F.shine?.[1]||'#000')},fbShine:{value:F.shine?.[2]||0}};m.userData.uniforms=u;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   sh.vertexShader=HEAD+sh.vertexShader.replace('#include <beginnormal_vertex>',NORMAL).replace('#include <begin_vertex>',PLACE);
   sh.fragmentShader='uniform vec3 fbUnder,fbSide,fbFace;uniform float fbThrough,fbGlow,fbShine;varying vec2 vFb;\n'+sh.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
 if(!gl_FrontFacing)diffuseColor.rgb*=fbUnder;
 // Scales, laid like tiles from the root outwards. They are seen from close by only.
 {float r=length(vFb),a=atan(vFb.y,vFb.x)*r;vec2 q=vec2(r/.0135,a/.0095);float w=fwidth(q.x)+fwidth(q.y);if(w<1.1){float row=floor(q.x);q.y+=.5*mod(row,2.0)+.21*sin(row*12.7);vec2 c=vec2(row,floor(q.y)),f=fract(q);float one=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);
  diffuseColor.rgb*=mix(1.0,(.80+.30*smoothstep(.02,.40,f.x)-.16*smoothstep(.72,1.0,f.x+.22*abs(f.y-.5)))*(.90+.20*one),.75*(1.0-smoothstep(.35,1.1,w)));}}`)
    .replace('#include <normal_fragment_maps>',`
 float fbMark=0.0;
 #ifdef USE_NORMALMAP_TANGENTSPACE
  {vec3 m3=texture2D(normalMap,vNormalMapUv).xyz;fbMark=m3.z;vec3 mapN=vec3(m3.xy*2.0-1.0,0.0);mapN.z=sqrt(max(.05,1.0-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=normalize(tbn*mapN);}
 #endif
 // The blue of a morpho is no dye but light between the ribs of its scales: it changes with the angle.
 if(fbShine>0.0){float f=abs(dot(normal,normalize(vViewPosition)));vec3 c=mix(fbSide,fbFace,smoothstep(.10,.75,f));float l=dot(diffuseColor.rgb,vec3(.2,.5,.3));diffuseColor.rgb=mix(diffuseColor.rgb,c*(.30+2.2*l),fbShine*fbMark*(gl_FrontFacing?1.0:.55));}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.34,step(.001,fbShine)*.8);`)
    .replace('#include <opaque_fragment>',`
 // The sun behind the wing lights it up like a church window; so does the sky, a little.
 #if NUM_DIR_LIGHTS > 0
  {float b=max(0.0,-dot(normal,directionalLights[0].direction));outgoingLight+=pow(diffuseColor.rgb,vec3(.86))*directionalLights[0].color*(fbThrough*pow(b,1.15));}
 #endif
 #if NUM_HEMI_LIGHTS > 0
  outgoingLight+=diffuseColor.rgb*(dot(hemisphereLights[0].skyColor,vec3(.36,.36,.28))*RECIPROCAL_PI*.8*smoothstep(-.35,.9,-dot(normal,hemisphereLights[0].direction)));
 #endif
 outgoingLight+=diffuseColor.rgb*fbGlow;
#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'butterfly-wing-1';live.add(m);return m;
 }
 function shade(uniforms){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  d.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uniforms);sh.vertexShader=HEAD+sh.vertexShader.replace('#include <begin_vertex>',PLACE).replace('#include <project_vertex>','#include <project_vertex>\n mvPosition.z-=.03;gl_Position=projectionMatrix*mvPosition;');};d.customProgramCacheKey=()=>'butterfly-shade-1';return d;}

 function build(kind){
  if(!isFlutter(kind))kind='monarch';
  const uniforms=[0,1].map(()=>({fbBend:{value:new THREE.Vector4()},fbTime:{value:0}})),mats=uniforms.map(u=>material(kind,u)),dark=uniforms.map(shade),empty=new THREE.BufferGeometry();empty.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3));
  const data={kind:'scale',flutter:kind,mats,dark,uniforms,seed:Math.random()*TAU,empty,gone:false,ready:Promise.all([outlines(),sheet(kind).ready]).catch(()=>{})};
  const pair=[-1,1].map(sgn=>{const pivot=new THREE.Group();pivot.name='ButterflyWing';pivot.scale.set(sgn,1,1);pivot.userData={...data,sgn};
   for(const i of[0,1]){const mesh=new THREE.Mesh(empty,mats[i]);mesh.name=i?'WingHind':'WingFore';mesh.castShadow=mesh.receiveShadow=true;mesh.userData.actorPart=true;mesh.customDepthMaterial=dark[i];mesh.rotation.order='ZYX';mesh.position.y=i?-.012:.012;mesh.visible=false;pivot.add(mesh);}
   return pivot;});
  const put=all=>{for(const p of pair)p.children.forEach((m,i)=>{m.geometry=all[kind][i];m.visible=true;});};
  if(skins)put(skins);else outlines().then(all=>{if(!pair[0].userData.gone)put(all);}).catch(e=>console.warn('Butterfly wings unavailable',e));
  pose(pair,0,0,0);return pair;
 }
 const CALM={ride:0,run:0,show:0,amp:1,glide:0,flare:0,breath:0,bob:0,ruffle:0,bank:0,speed:0,snug:0,furl:0,early:0};
 /** open 0 on the ground, 1 in the air; beat 0..1; t seconds; m from wing-motion.mjs. */
 function pose(pair,open,beat,t,m){
  m=m||CALM;const o=smooth(0,1,Math.max(0,Math.min(1,open))),seed=pair[0].userData.seed,ride=m.ride,run=m.run,snug=m.snug||0,furl=m.furl||0;
  // On the ground: slowly open, slowly shut, never in time with anything.
  const sun=(.5+.5*Math.sin(t*.62+seed))*(.6+.4*Math.sin(t*.23+seed*2)),calm=(1-.62*ride)*(1-run)*(1-snug);
  let rest=mix(1.17,.92,ride)-.42*sun*calm+.035*m.breath+.06*m.bob+.045*m.ruffle*Math.sin(t*41);
  rest=mix(rest,1.02,run*.7);rest=mix(rest,1.33,snug);rest=mix(rest,mix(.34,.62,ride),m.show);
  const backF=mix(mix(mix(.40,.46,ride),.66,run),.72,snug)*(1-.75*m.show),backH=mix(mix(mix(.10,.16,ride),.34,run),.42,snug)*(1-.8*m.show);
  // In the air: a beat a little quicker down than up, and the hind wing a moment behind the fore wing.
  const amp=m.amp*o,most=mix(1.20,1.06,ride);
  const at=k=>{const ph=(beat-k)*TAU,f=Math.cos(ph+.35*Math.sin(ph)),v=-Math.sin(ph+.35*Math.sin(ph));return[Math.min(most,.26+.10*m.glide+.22*m.flare+f*(.98-.10*ride)*amp),v];};
  for(const p of pair){
   const s=p.userData.sgn,tilt=.16*m.bank*s,late=Math.max(0,Math.min(1,furl+m.early*s*.5));
   for(const i of[0,1]){
    const mesh=p.children[i],[a,v]=at(i?.055:0),u=p.userData.uniforms[i];let lift=mix(rest,a+tilt,o),back=mix(i?backH:backF,(i?.04:-.06)+(i?.05:.13)*v*amp+.10*m.glide*(i?1:.4),o),pitch=mix(0,-.20*v*amp-.16*m.flare,o);
    lift=mix(lift,1.36,late);back=mix(back,i?.40:.74,late);
    mesh.rotation.set(pitch,back,lift);
    if(s<0){const b=u.fbBend.value;b.set(mix(-.16+.05*m.bob-.10*sun*calm,-.62*v*amp+.10*m.glide,o)*(1-late),mix(.10,.42*v*amp,o)*(1-late),mix(.004+.008*run+.02*m.ruffle,.010+.014*amp,o),0);u.fbTime.value=t*mix(1.3+3.5*run+20*m.ruffle,4.4,o)%(TAU*40);}
   }}
  const k=mix(1,.86,snug*(1-o));for(const p of pair)p.scale.set(p.userData.sgn*k,k,k);
 }
 function disposePair(pair){const u=pair?.[0]?.userData;for(const p of pair||[]){p.userData.gone=true;p.removeFromParent();}for(const m of u?.mats||[]){live.delete(m);m.dispose();}for(const m of u?.dark||[])m.dispose();u?.empty.dispose();}
 return {build,pose,disposePair,get ready(){return Promise.all([outlines(),...[...kinds.values()].map(s=>s.ready)]);},
  dispose(){for(const s of kinds.values()){s.map.dispose();s.relief.dispose();}kinds.clear();if(skins)for(const parts of Object.values(skins))for(const g of parts)g.dispose();skins=shapes=null;}};
}
