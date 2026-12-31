/* What grows on the islands: the ranch's own photographed trees and mossy stones, set by hand in groups, the rest thrown by a fixed die.
   All of it is one parent in world places, because the trees think in world places. */
import {OFFSET,ISLES,ISLETS,isle,POND,BROOK_HALF,along,SPOTS} from './plan.mjs?v=sky-flights-1';
import {die,taken,treeRows} from './planting.mjs?v=1';
import {createValleyTrees} from '../endless/trees.mjs?v=larkgate-1';
import {copyMaterial} from '../endless/ground.mjs?v=larkgate-1';
import {patchOuterFog} from '../outer-landscape.js?v=quick-build-1';
const [X,,Z]=OFFSET;
function goldLeaves(base){const m=copyMaterial(base),made=base.onBeforeCompile,key=base.customProgramCacheKey;m.name=base.name;m.defines={...base.defines};if(base.defaultAttributeValues)m.defaultAttributeValues={...base.defaultAttributeValues};
 m.onBeforeCompile=function(sh,r){made.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
  #ifdef USE_INSTANCING_COLOR
  if(vColor.r>1.5){float full=(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.001);diffuseColor.rgb*=mix(1.,2.5,smoothstep(.62,.90,full));}   // young gold is far lighter than green
  #endif
  #include <roughnessmap_fragment>`);};m.customProgramCacheKey=()=>key.call(base)+'|sky-gold-2';return m;}
export function createGrown({G,feel,small}){
 const T=G.THREE,PS=G.photoscans,stone=G.world.fallsLandscape.rock.material,root=new T.Group();root.name='Sky islands | grown';root.userData.sky=true;
 const top=(x,z)=>{const q=feel.at(x-X,z-Z);return q?feel.top(q,x-X,z-Z):40;};
 const trees=createValleyTrees({THREE:T,G,parent:root,photoscans:PS,groundAt:top,outerFog:patchOuterFog,rock:{map:{value:stone.map},relief:{value:stone.normalMap}},shown:{value:1}});
 const {rows,spots}=treeRows(feel);
 trees.add(rows);
 // on Evening Island the leaves are always golden; the foliage shader (tree-impostors.js) reads the tint as leaf pigment and leaves bark as it is, goldLeaves() makes them light
 trees.state.trees.forEach((t,i)=>{if(spots[i][0]==='evening'||isle(spots[i][0]).shape==='islet2'){const k=.5+.5*Math.sin(i*2.4);t.tint.setRGB(2,1.62-.62*k,.05);}});
 {const S=[],R=die(23);for(const I of ISLES){const q=feel.list.find(q=>q.I===I),n=I.id==='towers'?64:40;let made=0;for(let i=0;i<n*20&&made<n;i++){const a=R()*6.283,d=Math.sqrt(R())*I.r*1.2,u=Math.cos(a)*d,w=Math.sin(a)*d,e=feel.rim(q,I.x+u,I.z+w);if(e<1.0||e>9&&R()<.72||taken(I.id,u,w,.4))continue;S.push(X+I.x+u,feel.top(q,I.x+u,I.z+w),Z+I.z+w,.35+1.5*R()**3,R()*6.283,Math.floor(R()*9),.10+.10*R());made++;}}
  // stones round the pond
  const I=isle('meadow'),q=feel.list.find(q=>q.I===I);for(let i=0;i<22;i++){const a=i/22*6.283+R()*.2,k=1.10+.16*R(),u=POND.x+Math.cos(a)*POND.rx*k,w=POND.z+Math.sin(a)*POND.rz*k;if(along(u,w)[0]<2.4)continue;S.push(X+I.x+u,feel.top(q,I.x+u,I.z+w),Z+I.z+w,.4+.9*R()*R(),R()*6.283,Math.floor(R()*9),.16);}
  trees.addStones(S,'strewn');}
 async function finish(rest=()=>new Promise(r=>setTimeout(r,0))){for(const _ of trees.finish())await rest();const rock=await PS.scan.load('rock_moss_set_01');for(const _ of trees.finishStones({stones:PS.scan.pieces(rock,true),log:null}))await rest();
  const golden=new Map();root.traverse(o=>{if(!o.isInstancedMesh||!o.instanceColor||o.userData.leafy===false)return;if(!golden.has(o.material))golden.set(o.material,goldLeaves(o.material));o.material=golden.get(o.material);});}
 return {root,trees,finish,crownAt:trees.crownAt,
  bare:(u,w,e)=>{for(const I of ISLES)if(Math.hypot(u-I.x,w-I.z)<I.r*1.36)return taken(I.id,u-I.x,w-I.z,e);return false;},
  solid(v,above){trees.solid(v,above,top(v.x,v.z));},
  tick(now){trees.update(G.horse.player.pos,G.camera,G.gfx.get(),G.renderer.xr.isPresenting,now);}};}
