/* What grows on the islands: the ranch's own photographed trees and mossy stones, set by hand in groups, the rest thrown by a fixed die.
   All of it is one parent in world places, because the trees think in world places. */
import {OFFSET,ISLES,ISLETS,isle,POND,BROOK_HALF,along,SPOTS} from './plan.mjs?v=1';
import {createValleyTrees} from '../endless/trees.mjs?v=larkgate-1';
import {copyMaterial} from '../endless/ground.mjs?v=larkgate-1';
import {patchOuterFog} from '../outer-landscape.js?v=quick-build-1';
const [X,,Z]=OFFSET,die=s=>{let a=s;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
/** is a place on an island taken: by water, by a tower, by the fire place? `e` more metres are kept free */
export function taken(id,u,w,e=0){
 if(id==='meadow'){if(Math.hypot((u-POND.x)/(POND.rx+e),(w-POND.z)/(POND.rz+e))<1.04)return true;if(along(u,w)[0]<BROOK_HALF+e)return true;}
 for(const k in SPOTS){const s=SPOTS[k];if(k!=='tree'&&s.isle===id&&Math.hypot(u-s.x,w-s.z)<s.r+e)return true;}return false;}
/* groups of trees: island, middle, how far they spread, how many, how high, which kinds */
const GROUPS=[['meadow',42,-38,15,9,[9,17],[4,5,6]],['meadow',-56,4,10,5,[8,14],[5,6]],['meadow',12,58,14,6,[8,15],[4,6]],['meadow',62,-2,6,2,[7,10],[5]],['meadow',-34,-54,11,5,[8,13],[5,6]],
 ['towers',-30,14,12,8,[9,18],[0,1,2,3]],['towers',8,-34,12,7,[8,16],[0,1,2]],['towers',34,-10,9,5,[8,15],[1,2,3]],['towers',-2,36,9,4,[7,13],[1,3]],
 ['evening',30,-24,12,8,[9,17],[4,5,6]],['evening',38,8,12,7,[9,18],[4,5,6]],['evening',22,36,11,6,[8,15],[5,6]],['evening',-6,-42,8,3,[8,12],[5,6]]];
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
 const rows=[],R=die(7),spots=[];
 const plant=(I,u,w,h,kind,shade=R())=>{const q=feel.list.find(q=>q.I===I);rows.push(X+I.x+u,feel.top(q,I.x+u,I.z+w),Z+I.z+w,h,R()*6.283,kind,shade);spots.push([I.id,u,w]);};
 plant(isle('meadow'),SPOTS.tree.x,SPOTS.tree.z,25,4,.6);
 for(const [id,u0,w0,r,n,[lo,hi],kinds]of GROUPS){const I=isle(id),q=feel.list.find(q=>q.I===I);let made=0;for(let i=0;i<n*14&&made<n;i++){const a=R()*6.283,d=Math.sqrt(R())*r,u=u0+Math.cos(a)*d,w=w0+Math.sin(a)*d,h=lo+(hi-lo)*R();
   if(feel.rim(q,I.x+u,I.z+w)<3.2||taken(id,u,w,2.6)||spots.some(s=>s[0]===id&&Math.hypot(s[1]-u,s[2]-w)<3.1+h*.12))continue;plant(I,u,w,h,kinds[Math.floor(R()*kinds.length)]);made++;}}
 // one tree on every other islet, a little out of the middle
 ISLETS.forEach((I,i)=>{if(I.scale<.33||i%5===3)return;const a=R()*6.283,d=I.r*.22;plant(I,Math.cos(a)*d,Math.sin(a)*d,I.r*(.62+.2*R()),I.shape==='islet1'?1+i%2:4+i%3);});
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
