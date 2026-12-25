/* The player's horses in the stall menu. Each one is built by the game itself (its own body, coat, mane, tack and
 * looks) as a separate copy with materials of its own, so nothing here ever reaches the horse out on the ranch. */
import * as THREE from 'three';
import {tackCollectionSteps} from '../tack-collection-models.js?v=phone-memory-1';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const NECK=/^(?:neck_0[1-5]_0\d\d|DEF-?neck_0[1-5])$/,TURN=[.10,.16,.20,.24,.30];

/* everything about a horse that shows: when this text is the same, the horse looks the same */
export function lookOf(G,h,ridden){
 let tack='';try{const p=G.tackCollectionModels.pieces(h);tack=['saddle','pad','bridle','shoes'].map(k=>p[k]?.catalogId||p[k]?.id||'').join(',');}catch(e){}
 return JSON.stringify([h.breed,h.colors,h.mark,h.markCol,h.mark2,h.tailCol,h.coat,h.horn,h.wings,h.dragon,!!h.foal,!!h.egg,h.hair,h.hairCol,h.fx,h.acc,h.gear,!!h.bareback,tack,!!ridden]);
}
function highest(bones){let best=null,y=-1e9;const v=V();for(const b of bones){b.updateWorldMatrix(true,false);v.setFromMatrixPosition(b.matrixWorld);if(v.y>y){y=v.y;best=b;}}return best;}

export function createStable(G,{softHair=true,pause=async()=>{}}={}){
 const list=new Set();
 async function build(h,{ridden=false,still}={}){
  const holder=new THREE.Group();holder.name='horse-'+(h.name||h.id);const mount=new THREE.Group();holder.add(mount);
  const parts=G.horse.makeHorse({colors:h.colors,horn:h.horn,wings:h.wings,dragon:h.dragon,coat:h.coat,tack:null,seed:h.id,breed:h.breed});mount.add(parts.group);
  let tack=null;const work=[],ent={parts},drop=()=>{try{G.ranchSys.disposeHorseEnt(ent);}catch(e){}holder.removeFromParent();};
  const dress=()=>G.horse.dressWithRig(ent,parts,h.colors,{breed:h.breed,mine:true,foal:h.foal,bareback:h.bareback,horn:h.horn,wings:h.wings,coat:h.coat,dragon:h.dragon,tailCol:h.tailCol,mark:h.mark,markCol:h.markCol,mark2:h.mark2,seed:h.id,basicLocalRiding:ridden,inSteps:work,tackLater:(kit,put)=>{tack=[kit,put];}});
  await pause();dress();
  /* its breed may still be on its way */
  for(let t=0;!ent.rig&&t<15000;t+=60){if(still&&!still()){drop();return null;}await wait(60);if(!ent.rig&&!ent.rigPending)dress();}
  if(!ent.rig){drop();return null;}
  if(still&&!still()){drop();return null;}
  /* what is left of dressing it, and then its tack, a few milliseconds at a time: somebody may be riding meanwhile */
  await pause();while(work.length){work.shift()();await pause();if(still&&!still()){drop();return null;}}while(tack){const [kit,put]=tack;tack=null;const steps=tackCollectionSteps({...kit,patient:true});let at;while(!(at=steps.next()).done){await pause();if(still&&!still()){steps.return();drop();return null;}}put(at.value);await pause();}
  try{G.mastery?.applyLook?.(ent.rig,parts.group,h);}catch(e){}
  const rig=ent.rig,copies=new Map(),done=new WeakSet();
  /* Everything the horse brought along that is not its own body or its own fitted tack may be shared with the ranch, seen or
     unseen: it gets a copy. Tack that arrives a moment later goes through the same hands. */
  const adopt=()=>{let fresh=false;const own=new Set();rig.scene.traverse(o=>{if(o.isMesh)own.add(o);});rig.collectionTack?.group?.traverse(o=>{if(o.isMesh)own.add(o);});
  mount.traverse(o=>{if(!o.isMesh&&!o.isPoints||done.has(o))return;done.add(o);fresh=true;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
   const rein=/\brein/i.test(o.name||'');                                                // nobody holds them in here, and a rein that nobody holds hangs on nothing
   if(!own.has(o)||rein){const one=m=>{if(!m||!m.clone)return m;let c=copies.get(m);if(!c){c=m.clone();if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))c.onBeforeCompile=m.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;copies.set(m,c);}return c;};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);}   // a mask or a ribbon may be shared with the world
   for(const m of[].concat(o.material)){finish(m);if(rein)m.visible=false;}});return fresh;};adopt();
  const bones=[];mount.traverse(o=>{if(o.isBone)bones.push(o);});
  const neck=bones.filter(b=>NECK.test(b.name)).sort((a,b)=>a.name<b.name?-1:1),head=bones.find(b=>/^(?:DEF-?)?head/.test(b.name))||bones.find(b=>/head/i.test(b.name))||highest(bones);
  await pause();const act={h,id:h.id,key:lookOf(G,h,ridden),holder,mount,ent,rig,neck,head,adopt,look:{yaw:0,pitch:0,ty:0,tp:0,weight:1,bow:0},saved:[],phase:(Number(h.id)||1)%97*1.7,every:1,skip:0,acc:0,tall:0,gone:false,
   free(){if(act.gone)return;act.gone=true;list.delete(act);drop();for(const c of copies.values())c.dispose();}};
  for(let i=0;i<3;i++){tick(act,.1,i*.1,null);await pause();}G.horse.finishGrooms();act.tall=act.head?V().setFromMatrixPosition(act.head.matrixWorld).y:1.9;
  list.add(act);return act;
 }
 /* a lock of hair ends in a smooth edge instead of a row of steps: how much of the pixel it covers goes to the picture's samples */
 function softEdge(m){const before=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m);m.alphaToCoverage=true;m.onBeforeCompile=function(s,r){before?.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','{float e=max(fwidth(diffuseColor.a),.02);diffuseColor.a=clamp((diffuseColor.a-alphaTest)/e+.5,0.,1.);if(diffuseColor.a<.02)discard;}');};
  m.customProgramCacheKey=()=>(key?key():'')+'|stall-soft';m.needsUpdate=true;}
 /* small changes for the light of a barn */
 function finish(m){if(!m||m.userData.stall)return;m.userData.stall=true;
  if(m.name==='M_Body')m.side=THREE.FrontSide;                                       // nobody sees the inside of a horse
  else if(m.name==='M_Hair'||m.name==='ProudHair'){m.specularIntensity=.22;m.envMapIntensity=.3;if(softHair&&m.alphaTest>0)softEdge(m);}
  else if(/^M_Saddle|rein/i.test(m.name||'')&&!m.userData.collectionNeutralLeather){m.color.setRGB(.60,.47,.40);m.roughness=.62;}}
 const q=new THREE.Quaternion(),pw=new THREE.Quaternion(),pi=new THREE.Quaternion(),d=new THREE.Quaternion(),right=V(),a=V(),b=V(),up=V(0,1,0);
 function turn(bone,yaw,pitch,axis){bone.parent.updateWorldMatrix(true,false);bone.parent.getWorldQuaternion(pw);d.setFromAxisAngle(up,yaw).multiply(q.setFromAxisAngle(axis,pitch));pi.copy(pw).invert();bone.quaternion.premultiply(pi.multiply(d).multiply(pw));}
 /* The horse keeps the game's own idle; on top of it the neck and head turn toward what it is interested in. */
 function tick(act,dt,time,target,snap){
  for(const [bone,k] of act.saved)bone.quaternion.copy(k);act.saved.length=0;
  G.ranchSys.tickRig(act.ent,0,dt,time,0);
  const L=act.look;if(act.neck.length&&act.head){for(const n of[...act.neck,act.head])act.saved.push([n,n.quaternion.clone()]);
   act.holder.updateWorldMatrix(true,true);const h=act.holder.rotation.y;
   if(target){a.setFromMatrixPosition(act.head.matrixWorld);b.copy(target).sub(a);let yaw=Math.atan2(b.x,b.z)-h;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));L.ty=clamp(yaw,-1.25,1.25)*L.weight;L.tp=clamp(-Math.atan2(b.y,Math.hypot(b.x,b.z)),-.3,.35)*.4;}
   const k=snap?1:1-Math.exp(-dt*1.9);L.yaw+=(L.ty-L.yaw)*k;L.pitch+=(L.tp-L.pitch)*k;
   const sway=Math.sin(time*.43+act.phase)*.035+Math.sin(time*.91+act.phase*2)*.014,nod=Math.sin(time*.61+act.phase)*.022;
   right.set(Math.cos(h),0,-Math.sin(h));if(act.neck.length===5)[...act.neck,act.head].forEach((bn,i)=>turn(bn,(L.yaw+sway)*(i===5?.26:TURN[i]*.74),(L.pitch+nod)*(i===5?.3:TURN[i]*.7)+(L.bow||0)*(i<3?.36:i===3?-.1:i===4?-.25:-.62),right));}
  act.holder.updateMatrixWorld(true);
 }
 function update(dt,time,targetOf,snap){let any=false;for(const act of list){if(!act.holder.visible||!act.holder.parent)continue;any=true;act.acc+=dt;if(!snap&&act.every>1&&(act.skip=(act.skip+1)%act.every)!==0)continue;act.moved=true;tick(act,Math.min(.1,act.acc),time,targetOf(act),snap);act.acc=0;}
  if(!any)return;G.horse.finishGrooms();
  for(const act of list)if(act.moved){act.moved=false;try{G.tackCollectionModels.update(act.rig,0);}catch(e){}}}
 return {list,build,update,tick};
}
