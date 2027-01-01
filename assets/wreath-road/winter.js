/* The valley in snow, for the days of the feast only. Nothing is added to the scene: the
   ground already knows how to look snowy (it does so round Hollowpeak all year), and roofs,
   fences, stones, trees and grass get a white upper side in the shader they have anyway. It
   is decided while the game loads, before the first picture, so no shader is made twice.
   FEAST_SNOW says how much; the other FEAST_ words say on what. */
const CHUNK=`
#ifdef FEAST_SNOW
{
 vec3 wrMoon=mix(vec3(1.),vec3(.43,.46,.53),wrNight[0]),wrSnow=vec3(.79,.82,.87);
 vec3 wrP=cameraPosition-vViewPosition*mat3(viewMatrix);
 float wrUp=dot(normal,viewMatrix[1].xyz),wrK=0.;   // how far this place looks up to the sky
 #if defined(FEAST_GRASS)
 wrK=FEAST_SNOW*(.55+.45*smoothstep(-.2,.9,wrUp));
 #elif defined(FEAST_LEAF)
 wrK=FEAST_SNOW*(.30+.70*smoothstep(-.25,.70,wrUp));
 #elif defined(FEAST_VIEW)
 // a tree seen from afar is a flat picture: snow lies on its bright leaves, the trunk stays dark
 wrK=FEAST_SNOW*(.16+.84*smoothstep(.025,.16,dot(diffuseColor.rgb,vec3(.3,.59,.11))))*mix(.30,1.,smoothstep(-.012,.012,diffuseColor.g-diffuseColor.r));
 #else
 #if !defined(FEAST_TRACK)&&!defined(FEAST_FLOOR)
 if(wrUp>.18)   // a wall has none, and most of what is built is wall
 #endif
 {
 vec2 wrQ=wrP.xz*1.7+wrP.y*.9,wrI=floor(wrQ),wrF=fract(wrQ);wrF=wrF*wrF*(3.-2.*wrF);
 float wrV=mix(mix(wrHash(wrI),wrHash(wrI+vec2(1.,0.)),wrF.x),mix(wrHash(wrI+vec2(0.,1.)),wrHash(wrI+vec2(1.)),wrF.x),wrF.y);
 #ifdef FEAST_TRACK
 wrK=FEAST_SNOW*(.45+.55*smoothstep(.2,.7,wrV));
 #elif defined(FEAST_FLOOR)
 // trodden snow on a square: the joints of the stones still show
 wrK=FEAST_SNOW*(.74+.26*wrV);wrSnow=vec3(.49,.54,.55)*(.80+.55*min(1.,dot(diffuseColor.rgb,vec3(.33))));
 // and it drifts in over the edge of the stones, so that the square has no straight side
 float wrE=(FEAST_FLOOR)-.12+(wrV-.5)*1.15;if(wrE<.10+.42*wrHash(floor(wrP.xz*38.)))discard;
 float wrIn=smoothstep(.24,1.45,wrE);wrK=mix(1.,wrK,wrIn);wrSnow=mix(vec3(.53,.62,.62),wrSnow,wrIn);normal=normalize(mix(nonPerturbedNormal,normal,wrIn*.8+.2));diffuseColor.rgb*=wrMoon;
 #else
 wrK=FEAST_SNOW*smoothstep(.40,.74,wrUp+(wrV-.5)*.42);
 #endif
 }
 #endif
 if(max(abs(wrP.x),abs(wrP.z))>1500.)wrK=0.;   // the rooms, the mine and the sky islands lie far outside the valley
 #if defined(FEAST_LEAF)||defined(FEAST_VIEW)
 // white on a red crown would be pink: what still hangs there in winter is dry and brown
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.22,.13)*(.35+1.6*dot(diffuseColor.rgb,vec3(.3,.59,.11))),step(.0001,wrK)*.9*smoothstep(.01,.10,diffuseColor.r-diffuseColor.g));
 #ifdef FEAST_DRY
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.37,.19)*(.35+1.5*dot(diffuseColor.rgb,vec3(.3,.59,.11))),step(.0001,wrK)*.88);   // a willow keeps long yellow twigs
 #endif
 #endif
 diffuseColor.rgb=mix(diffuseColor.rgb,wrSnow*wrMoon,wrK);
 #ifdef STANDARD
 roughnessFactor=mix(roughnessFactor,.93,wrK);metalnessFactor*=1.-wrK;
 #endif
}
#endif`;
// A full moon on so much white would be as bright as day: deep at night the snow is darker and the lanterns win.
const NIGHT=`#ifndef WR_NIGHT
#define WR_NIGHT
uniform float wrNight[1];
float wrHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
#endif`;
const PARS=`
#ifdef FEAST_SNOW
`+NIGHT+`
#ifdef FEAST_FLOOR
#define WR_Z(a,b,s,c,h,l,m) min(h-abs((wrP.x-(a))*c-(wrP.z-(b))*s),min((wrP.x-(a))*s+(wrP.z-(b))*c-(l),(m)-((wrP.x-(a))*s+(wrP.z-(b))*c)))
#endif
#endif
`;
// After the ground has worked out where its own snow lies: a cover over the whole valley,
// thin under the trees, gone on steep faces, and none on the bed of a river or a pond.
const GROUND='float amber  = 1.0-smoothstep(86.0,132.0,',COVER=`
      {
        float wrLie=(1.0-smoothstep(1.0,1.75,grade))*(.72-.24*canopy)+((stand-.5)*.7+(grain-.5)*.34)*.55-canyon*(.10+.22*edgeHi);
        #ifdef OUTER_LANDSCAPE
          float wrDry=1.0-wet;
        #else
          float wrDry=mix(smoothstep(-.35,.8,gShoreD),1.0,smoothstep(.2,.7,canyon)); /* the wash in the canyon is a river without water */
        #endif
        snow=max(snow,.97*smoothstep(.12,.52,wrLie)*wrDry*step(-2000.0,p.x));thawLitter*=1.0-snow; /* not on the islands above the clouds */
      }
      `;
// The leaf floor of Amberwood, the marsh and the red earth are laid on after the snow: they make room for it.
const LANDS='vec3 frostFloor=vec3(0.0,1.0,0.0);',ROOM='amber*=1.0-snow;marsh*=1.0-snow;ochre*=1.0-.9*snow;\n      ';
// What the new valley lays over the ground (needles, the worn way, flower flecks) lies under the snow too.
const VALLEY=['vec2 valleySlope=vec2(0.0);float valleyBare=0.0;','surface*=1.0-wetWeather*.10*valleyBare;'];
const KEEP=/wreath road|horse|native far|rider|groom|\bskin|\bhair|\bmane|\btail|\btack|saddle|bridle(?!way)|water|river|lake|pond|pool|falls|cascade|foam|glass|window|flame|\blamps?\b|lantern|bulb|\bsky|cloud|\bstars?\b|\bmoon|\bsun\b(?!-)|\bsigns?\b|label|\bplate|banner|bunting|\bflags?\b|\bnpc|people|resident|villager|dragon|\bwings?\b|feather|\bfish|\bbirds?\b|critter|\bhens?\b|\bpets?\b|\blamb|\bdeer|ember|\bfire\b|glow|\brain|snow|indoor|interior|inside|bedding|straw|floor|balloon|painted board/i;
// Summer flowers and petals lie under the snow.
const UNDER=/flora_petal|Wildflowers \||Seeded pasture flower clumps|Modelled meadow lupins|Trail garden \| gazania|Larkgate Valley \| (?:far )?flowers/;
export function letItSnow(G){
 const T=G.THREE,C=T.ShaderChunk;if(C.wreathSnow)return null;C.wreathSnow=true;C.normal_fragment_maps+=CHUNK;C.clipping_planes_pars_fragment+=PARS;
 // one number for all of them: a typed array is handed on as it is when a shader takes its uniforms
 const night=new Float32Array(1);for(const k of ['physical','standard','lambert','phong'])if(T.ShaderLib[k])T.ShaderLib[k].uniforms.wrNight={value:night};
 G.on?.('tick',()=>{const t=G.time?.dayT?.()??.5,e=-12+66*(.5-.5*Math.cos(t*Math.PI*2)),v=Math.max(0,Math.min(1,(-e-3.2)/5.6));night[0]=v*v*(3-2*v);});
 // the edge of a square, from the rectangles it is laid from; other cobbles have none
 const edge=()=>{const f=v=>Number(v).toFixed(3);return (G.villageCourts?.zones||[]).reduce((s,q)=>{const z='WR_Z('+[q.x,q.z,q.sin,q.cos,q.halfX,q.minZ,q.maxZ].map(f)+')';return s?'max('+s+','+z+')':z;},'')||'9.';};
 // A copied material forgets its defines (the batches and the views from afar make copies).
 for(const K of [T.MeshStandardMaterial,T.MeshPhysicalMaterial,T.MeshLambertMaterial,T.MeshPhongMaterial]){
  const own=Object.prototype.hasOwnProperty.call(K.prototype,'copy')&&K.prototype.copy;if(!own)continue;
  K.prototype.copy=function(from){own.call(this,from);const d=from.defines;if(d?.FEAST_SNOW!=null){this.defines=this.defines||{};for(const k of ['FEAST_SNOW','FEAST_GRASS','FEAST_LEAF','FEAST_TRACK','FEAST_VIEW','FEAST_FLOOR','FEAST_DRY'])if(d[k]!=null)this.defines[k]=d[k];}return this;};
 }
 const seen=new Set(),report={ground:[],grass:[],leaf:[],track:[],view:[],floor:[],hard:[],kept:[],under:[],own:0,late:[],after:[],pass};
 const compiled=m=>{try{return !!G.renderer?.properties?.get(m)?.currentProgram;}catch(e){return false;}};
 // Whatever was already drawn before its turn came is dressed afterwards, one piece at a time.
 const late=[],next=()=>{const e=late.shift();if(!e)return;if(e[1].defines?.FEAST_SNOW==null)dress(...e);if(late.length)setTimeout(next,140);};
 const root=o=>{while(o.parent&&o.parent!==G.scene)o=o.parent;return o;};
 // What is built later (the far ranches, the fair, the places of the tales) is dressed before its shaders are made; whatever comes
 // another way is found by going round the scene a few pieces a frame. People, animals and what somebody carries stay as they are.
 const far=o=>Math.abs(o.position.x)>1500||Math.abs(o.position.z)>1500,INHAND=/treat|carry|carried|in the hand|in hand|thrown|flying|marker|\brope\b|\breins?\b/i;
 function after(top){
  if(!top||far(top)||/^Wreath Road|^Larkgate/.test(top.name||'')||INHAND.test(top.name||''))return;let alive=false;const found=[];
  top.traverse(o=>{if(o.isSkinnedMesh)alive=true;if(!alive&&(o.isMesh||o.isInstancedMesh))for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!seen.has(m))found.push([o,m]);});if(alive)return;
  for(const [o,m] of found){if(seen.has(m))continue;if(UNDER.test(o.name||'')){if(o.layers.mask){o.layers.mask=0;report.under.push(o.name);}continue;}seen.add(m);if(m.defines?.FEAST_SNOW!=null){report.own++;continue;}
   report.after.push((top.name||'?')+' > '+(m.name||'')+' | '+(o.name||''));if(compiled(m)){late.push([o,m]);if(late.length===1)setTimeout(next,600);}else dress(o,m);}
 }
 let around=1e9,people=new Set();
 function look(){
  const w=G.programWarmup;if(w?.soon&&!w.soon.snow){const soon=w.soon;w.soon=(o,...more)=>{try{let p=o;while(p.parent)p=p.parent;if(p===G.scene)after(root(o));}catch(e){console.warn('snow',e);}return soon(o,...more);};w.soon.snow=true;}
  if(document.getElementById('load'))return;const all=G.scene.children;if(around>=all.length){around=0;people=new Set((G.world.npcList||[]).map(n=>n.g));}
  for(let i=0;i<8&&around<all.length;i++,around++)if(!people.has(all[around]))after(all[around]);
 }
 G.on?.('tick',look);
 function pass(){
  const loading=!!document.getElementById('load'),living=new Set((G.world.npcList||[]).map(n=>n.g).filter(Boolean));
  G.scene.traverse(o=>{if(o.isSkinnedMesh)living.add(root(o));});
  (function walk(o){
   if(living.has(o)||/^Wreath Road/.test(o.name||''))return;
   if(o.isMesh&&o.layers.mask&&UNDER.test(o.name||'')){o.layers.mask=0;report.under.push(o.name);}
   if((o.isMesh||o.isInstancedMesh)&&!o.isSkinnedMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!seen.has(m)){seen.add(m);if(m.defines?.FEAST_SNOW!=null)report.own++;else if(!loading&&compiled(m)){report.late.push(m.name||o.name||'?');late.push([o,m]);if(late.length===1)setTimeout(next,600);}else dress(o,m);}
   for(const c of o.children)walk(c);
  })(G.scene);
  // the land past the gate behind Willowmere is made a little later
  const E=G.endless;if(E?.ready&&!report.valley){report.valley='asked';E.ready.then(()=>{if(!E.ground){report.valley='shut';return;}seen.add(E.ground);ground(E.ground);report.valley=E.ground.name;pass();}).catch(()=>{});}
  // short green blades would stand out of the snow
  for(const m of G.world.turfCarpet?.meshes||[])m.layers.mask=0;
 }
 function dress(o,m){
  const name=(m.name||'')+' | '+(o.name||'');
  if(/^Larkgate Valley \| ground|\| (coming|leaving)$/.test(m.name||'')){report.kept.push(name);return;}   // they take their snow from the ground they are made after
  if(m.userData?.wetWeather||/Continuous countryside \| ground/.test(m.name||'')){ground(m);report.ground.push(name);return;}
  if(m.isMeshBasicMaterial&&m.transparent&&m.color.getHex()===0x8fd070){m.opacity=.02;report.kept.push(name);return;}   // the green ring of a horse sanctuary
  const lit=m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial,burns=m.emissive&&m.emissiveIntensity>0&&m.emissive.r+m.emissive.g+m.emissive.b>.25;
  if(!lit||m.transmission>0||burns||KEEP.test(name)){report.kept.push(name);return;}
  const track=m.transparent&&!m.alphaTest&&m.polygonOffset&&m.vertexColors&&!m.depthWrite;if(m.transparent&&!m.alphaTest&&!track){report.kept.push(name);return;}
  const grass=o.userData.fineGroundCover||/grass|turf|sward|tuft|lupin|middle distance pasture/i.test(name),kind=track?'track':grass?'grass':/distant tree views|outer woodland \|/i.test(name)?'view':/cobblestone|embedded limestone/i.test(name)?'floor':m.alphaTest>0||/broadleaf hedge|Willow \| folded/i.test(name)?'leaf':'hard';
  m.defines={...(m.defines||{}),FEAST_SNOW:{track:'0.62',grass:'0.70',leaf:'0.70',view:'0.80',floor:'0.92',hard:'0.94'}[kind]};if(kind!=='hard')m.defines['FEAST_'+kind.toUpperCase()]=kind==='floor'?(/photographed cobblestone/i.test(name)?edge():'9.'):'';if(/broadleaf hedge/i.test(name))m.defines.FEAST_SNOW='0.90';if(kind==='leaf'&&/flora_willow|Willow \| folded/.test(name))m.defines.FEAST_DRY='';m.needsUpdate=true;report[kind].push(name);
 }
 function ground(m){
  const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,r){before.call(this,sh,r);const f=sh.fragmentShader;if(f.includes('wrLie'))return;if(!f.includes(GROUND)){report.missed=(report.missed||0)+1;return;}sh.uniforms.wrNight={value:night};sh.fragmentShader=NIGHT+'\n'+f.replace(GROUND,COVER+GROUND).replace(LANDS,ROOM+LANDS).replace(VALLEY[0],VALLEY[0]+'vec3 wrWhite=surface;').replace(VALLEY[1],'surface=mix(surface,wrWhite,snow);valleySlope*=1.0-snow;valleyBare*=1.0-snow;\n      '+VALLEY[1]).replace(/snowTex\*(?=(?:vec3|mix)\()/g,'mix(vec3(1.),vec3(.43,.46,.53),wrNight[0])*snowTex*');};
  m.customProgramCacheKey=()=>key()+'-feast-snow-5';m.needsUpdate=true;
 }
 return report;
}
