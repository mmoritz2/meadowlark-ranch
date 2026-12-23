/* The valley in snow, for the days of the feast only. Nothing is added to the scene: the
   ground already knows how to look snowy (it does so round Hollowpeak all year), and roofs,
   fences, stones, trees and grass get a white upper side in the shader they have anyway. It
   is decided while the game loads, before the first picture, so no shader is made twice.
   FEAST_SNOW says how much; the other FEAST_ words say on what. */
const CHUNK=`
#ifdef FEAST_SNOW
{
 vec3 wrN=normalize(normal*mat3(viewMatrix));vec3 wrP=cameraPosition-vViewPosition*mat3(viewMatrix);
 vec3 wrSnow=vec3(.79,.82,.87);
 #if defined(FEAST_GRASS)
 float wrK=FEAST_SNOW*(.55+.45*smoothstep(-.2,.9,wrN.y));
 #elif defined(FEAST_LEAF)
 float wrK=FEAST_SNOW*(.30+.70*smoothstep(-.25,.70,wrN.y));
 #elif defined(FEAST_VIEW)
 // a tree seen from afar is a flat picture: snow lies on its bright leaves, the trunk stays dark
 float wrK=FEAST_SNOW*(.16+.84*smoothstep(.025,.16,dot(diffuseColor.rgb,vec3(.3,.59,.11))))*mix(.30,1.,smoothstep(-.012,.012,diffuseColor.g-diffuseColor.r));
 #else
 vec2 wrQ=wrP.xz*1.7+wrP.y*.9,wrI=floor(wrQ),wrF=fract(wrQ);wrF=wrF*wrF*(3.-2.*wrF);
 #define WR_H(o) fract(sin(dot(wrI+o,vec2(127.1,311.7)))*43758.5453)
 float wrV=mix(mix(WR_H(vec2(0.)),WR_H(vec2(1.,0.)),wrF.x),mix(WR_H(vec2(0.,1.)),WR_H(vec2(1.)),wrF.x),wrF.y);
 #ifdef FEAST_TRACK
 float wrK=FEAST_SNOW*(.45+.55*smoothstep(.2,.7,wrV));
 #elif defined(FEAST_FLOOR)
 // trodden snow on a square: the joints of the stones still show
 float wrK=FEAST_SNOW*(.74+.26*wrV);wrSnow=vec3(.47,.515,.59)*(.80+.55*min(1.,dot(diffuseColor.rgb,vec3(.33))));
 #else
 float wrK=FEAST_SNOW*smoothstep(.40,.74,wrN.y+(wrV-.5)*.42);
 #endif
 #endif
 diffuseColor.rgb=mix(diffuseColor.rgb,wrSnow,wrK);
 #ifdef STANDARD
 roughnessFactor=mix(roughnessFactor,.93,wrK);metalnessFactor*=1.-wrK;
 #endif
}
#endif`;
// After the ground has worked out where its own snow lies: a cover over the whole valley,
// thin under the trees, gone on steep faces, and none on the bed of a river or a pond.
const GROUND='float amber  = 1.0-smoothstep(86.0,132.0,',COVER=`
      {
        float wrLie=(1.0-smoothstep(1.0,1.75,grade))*(.72-.24*canopy)+((stand-.5)*.7+(grain-.5)*.34)*.55;
        #ifdef OUTER_LANDSCAPE
          float wrDry=1.0-wet;
        #else
          float wrDry=smoothstep(-.35,.8,gShoreD);
        #endif
        snow=max(snow,.97*smoothstep(.12,.52,wrLie)*wrDry);thawLitter*=1.0-snow;
      }
      `;
const KEEP=/wreath road|horse|rider|groom|\bskin|\bhair|\bmane|\btail|\btack|saddle|bridle(?!way)|water|river|lake|pond|pool|falls|cascade|foam|glass|window|flame|\blamps?\b|lantern|bulb|\bsky|cloud|\bstars?\b|\bmoon|\bsun\b|\bsigns?\b|label|\bplate|banner|bunting|\bflags?\b|\bnpc|people|resident|villager|dragon|\bwings?\b|feather|\bfish|\bbirds?\b|critter|\bhens?\b|\bpets?\b|\blamb|\bdeer|ember|\bfire\b|glow|\brain|snow|indoor|interior|inside|bedding|straw|floor|balloon|painted board/i;
export function letItSnow(G){
 const T=G.THREE,C=T.ShaderChunk;if(C.wreathSnow)return null;C.wreathSnow=true;C.normal_fragment_maps+=CHUNK;
 // A copied material forgets its defines (the batches and the views from afar make copies).
 for(const K of [T.MeshStandardMaterial,T.MeshPhysicalMaterial,T.MeshLambertMaterial,T.MeshPhongMaterial]){
  const own=Object.prototype.hasOwnProperty.call(K.prototype,'copy')&&K.prototype.copy;if(!own)continue;
  K.prototype.copy=function(from){own.call(this,from);const d=from.defines;if(d?.FEAST_SNOW!=null){this.defines=this.defines||{};for(const k of ['FEAST_SNOW','FEAST_GRASS','FEAST_LEAF','FEAST_TRACK','FEAST_VIEW','FEAST_FLOOR'])if(d[k]!=null)this.defines[k]=d[k];}return this;};
 }
 const seen=new Set(),report={ground:[],grass:[],leaf:[],track:[],view:[],floor:[],hard:[],kept:[],own:0,late:[],pass};
 const compiled=m=>{try{return !!G.renderer?.properties?.get(m)?.currentProgram;}catch(e){return false;}};
 // Whatever was already drawn before its turn came is dressed afterwards, one piece at a time.
 const late=[],next=()=>{const e=late.shift();if(!e)return;if(e[1].defines?.FEAST_SNOW==null)dress(...e);if(late.length)setTimeout(next,140);};
 const root=o=>{while(o.parent&&o.parent!==G.scene)o=o.parent;return o;};
 function pass(){
  const loading=!!document.getElementById('load'),living=new Set((G.world.npcList||[]).map(n=>n.g).filter(Boolean));
  G.scene.traverse(o=>{if(o.isSkinnedMesh)living.add(root(o));});
  (function walk(o){
   if(living.has(o)||/^Wreath Road/.test(o.name||''))return;
   if((o.isMesh||o.isInstancedMesh)&&!o.isSkinnedMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!seen.has(m)){seen.add(m);if(m.defines?.FEAST_SNOW!=null)report.own++;else if(!loading&&compiled(m)){report.late.push(m.name||o.name||'?');late.push([o,m]);if(late.length===1)setTimeout(next,600);}else dress(o,m);}
   for(const c of o.children)walk(c);
  })(G.scene);
  // short green blades would stand out of the snow
  for(const m of G.world.turfCarpet?.meshes||[])m.layers.mask=0;
 }
 function dress(o,m){
  const name=(m.name||'')+' | '+(o.name||'');
  if(m.userData?.wetWeather||/Continuous countryside \| ground/.test(m.name||'')){ground(m);report.ground.push(name);return;}
  if(m.isMeshBasicMaterial&&m.transparent&&m.color.getHex()===0x8fd070){m.opacity=.02;report.kept.push(name);return;}   // the green ring of a horse sanctuary
  const lit=m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial,burns=m.emissive&&m.emissiveIntensity>0&&m.emissive.r+m.emissive.g+m.emissive.b>.25;
  if(!lit||m.transmission>0||burns||KEEP.test(name)){report.kept.push(name);return;}
  const track=m.transparent&&!m.alphaTest&&m.polygonOffset&&m.vertexColors&&!m.depthWrite;if(m.transparent&&!m.alphaTest&&!track){report.kept.push(name);return;}
  const grass=o.userData.fineGroundCover||/grass|turf|sward|tuft|lupin|middle distance pasture/i.test(name),kind=track?'track':grass?'grass':/distant tree views|outer woodland \|/i.test(name)?'view':/cobblestone|embedded limestone/i.test(name)?'floor':m.alphaTest>0?'leaf':'hard';
  m.defines={...(m.defines||{}),FEAST_SNOW:{track:'0.62',grass:'0.70',leaf:'0.70',view:'0.80',floor:'0.92',hard:'0.94'}[kind]};if(kind!=='hard')m.defines['FEAST_'+kind.toUpperCase()]='';m.needsUpdate=true;report[kind].push(name);
 }
 function ground(m){
  const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,r){before.call(this,sh,r);const f=sh.fragmentShader;if(!f.includes(GROUND)){report.missed=(report.missed||0)+1;return;}sh.fragmentShader=f.replace(GROUND,COVER+GROUND);};
  m.customProgramCacheKey=()=>key()+'-feast-snow-2';m.needsUpdate=true;
 }
 return report;
}
