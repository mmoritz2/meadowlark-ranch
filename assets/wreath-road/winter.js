/* The valley in snow, for the days of the feast only. Nothing is added to the scene: the
   ground already knows how to look snowy (it does so round Hollowpeak all year), and roofs,
   fences, stones and trees get a white upper side in the shader they have anyway. It is
   decided once, before the first picture is drawn, so no shader has to be made twice. */
const CHUNK=`
#ifdef FEAST_SNOW
{
 vec3 wrN=normalize(normal*mat3(viewMatrix));vec3 wrP=cameraPosition-vViewPosition*mat3(viewMatrix);
 #ifdef FEAST_SOFT
 float wrK=FEAST_SNOW*(.45+.55*smoothstep(-.2,.9,wrN.y));
 #else
 vec2 wrQ=wrP.xz*1.7+wrP.y*.9,wrI=floor(wrQ),wrF=fract(wrQ);wrF=wrF*wrF*(3.-2.*wrF);
 #define WR_H(o) fract(sin(dot(wrI+o,vec2(127.1,311.7)))*43758.5453)
 float wrV=mix(mix(WR_H(vec2(0.)),WR_H(vec2(1.,0.)),wrF.x),mix(WR_H(vec2(0.,1.)),WR_H(vec2(1.)),wrF.x),wrF.y);
 float wrK=FEAST_SNOW*smoothstep(.40,.74,wrN.y+(wrV-.5)*.42);
 #endif
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.80,.88),wrK);
 #ifdef STANDARD
 roughnessFactor=mix(roughnessFactor,.93,wrK);metalnessFactor*=1.-wrK;
 #endif
}
#endif`;
const GROUND='snowRegion=max(snowRegion,alpineClimate);';
export function letItSnow(G){
 const T=G.THREE,C=T.ShaderChunk;if(C.wreathSnow)return null;C.wreathSnow=true;C.normal_fragment_maps+=CHUNK;
 const seen=new Map(),no=/horse|rider|groom|skin|hair|mane|tail|tack|saddle|bridle|water|river|lake|pond|glass|window|flame|lamp|lantern|sky|cloud|star|moon|sun|sign|label|plate|banner|flag|npc|people|dragon|wing|feather|fish|bird|critter|hen|pet|ember|fire|glow|rain|snow|indoor|interior|stall floor|carpet interior/i;
 const actor=o=>{for(let p=o;p&&p!==G.scene;p=p.parent)if(p.userData?.actor||p.userData?.collisionIgnore===true&&/npc|horse|rider/i.test(p.name||''))return true;return false;};
 const skinned=new Set();
 const report={ground:[],soft:[],hard:[],skipped:0};
 const compiled=m=>{try{return !!G.renderer?.properties?.get(m)?.currentProgram;}catch(e){return false;}};
 function pass(){const loading=!!document.getElementById('load');skinned.clear();G.scene.traverse(o=>{if(o.isSkinnedMesh){let p=o;while(p.parent&&p.parent!==G.scene)p=p.parent;skinned.add(p);}});
 G.scene.traverse(o=>{
  if(!(o.isMesh||o.isInstancedMesh)||o.isSkinnedMesh)return;let top=o;while(top.parent&&top.parent!==G.scene)top=top.parent;if(skinned.has(top)||actor(o))return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m||seen.has(m))continue;seen.set(m,1);if(!loading&&compiled(m)){report.late=(report.late||0)+1;continue;}const name=(m.name||'')+' '+(o.name||'');
   if(m.userData?.wetWeather||/terrain/i.test(m.name||'')&&m.onBeforeCompile){ground(m);report.ground.push(name);continue;}
   if(!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.transparent&&!m.alphaTest||m.transmission>0||no.test(name)||m.emissive&&m.emissiveIntensity>0&&m.emissive.r+m.emissive.g+m.emissive.b>.25){report.skipped++;continue;}
   const plant=m.alphaTest>0||o.userData.fineGroundCover||/grass|leaf|leaves|foliage|bush|shrub|fern|turf|sward|flower|plant|hedge|needle|pine|crown/i.test(name);
   m.defines={...(m.defines||{}),FEAST_SNOW:plant?(o.userData.fineGroundCover||/grass|turf|sward/i.test(name)?'0.66':'0.62'):'0.94'};if(plant)m.defines.FEAST_SOFT='';m.needsUpdate=true;report[plant?'soft':'hard'].push(name);
  }
 });}
 function ground(m){
  const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,r){before.call(this,sh,r);const f=sh.fragmentShader;if(!f.includes(GROUND)){report.missed=true;return;}
   sh.fragmentShader=f.replace(GROUND,GROUND+'\n      snowRegion=max(snowRegion,.96);').replace('float snow=snowRegion*','lie=mix(lie,1.0,.66);\n      float snow=snowRegion*');};
  m.customProgramCacheKey=()=>key()+'-feast-snow-1';m.needsUpdate=true;
 }
 report.pass=pass;return report;
}
