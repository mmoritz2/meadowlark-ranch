/* Larkgate Valley on the page. The gap behind Willowmere stays closed, and costs home
   nothing, until she comes near; then a worker makes the land, one square a frame goes
   to the graphics card, and the old hills in the gap step aside while nobody looks. */
import {STEP,TILE,TILE_SIZE,HOME,GATE,GATE_ROCKS,atHome,onLand,inGate,inset,along,across,place,wayPoint,wayDistance,biomeWeights,outside,resolveBorder,hash} from './land.mjs?v=larkgate-1';
import {VERTS,sharedIndex,tileWanted,buildTile,surroundings,createLand} from './tile.mjs?v=larkgate-1';
import {createValleyGround} from './ground.mjs?v=larkgate-1';
import {createGateScenery,readRing,tendOldGrowth} from './gate-scenery.mjs?v=larkgate-1';
import {createValleyTrees} from './trees.mjs?v=larkgate-1';
import {createFlowers} from './flowers.mjs?v=larkgate-1';
import {foothillHeight,patchOuterFog} from '../outer-landscape.js?v=northern-watershed-2';
import {regionalProfileAt} from '../regional-landscape.mjs?v=regional-relief-1';
import {createTerrainCameraClearance} from '../terrain-camera-clearance.mjs?v=terrain-camera-clearance-1';
const N=TILE+1,[MX,MZ]=GATE.centre;
export const VALLEY_REGIONS=Object.freeze({gate:{name:'🌄 Larkgate Valley',id:'larkgate',biome:'meadow',x:600,z:505,r:160},meadow:{name:'🌼 Skylark Meadows',id:'skylark',biome:'meadow',x:680,z:573,r:140},wood:{name:'🌲 Old Pine Deep',id:'oldpine',biome:'forest',x:865,z:728,r:220}});
const quietly=(seed,build)=>{const random=Math.random;let s=seed|0;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296;};try{return build();}finally{Math.random=random;}};

export function createEndless({G,THREE:T,scene,renderer,camera}){
 const state={phase:'waiting',open:false,tiles:0,wanted:0,errors:[],worker:null,work:0,worst:0,opened:0,slow:[]};
 const tiles=new Map(),root=new T.Group();root.name='Larkgate Valley';root.visible=false;
 const stoneSkin={map:null,relief:null};let around=null,old=null,land=null,ringHook=null,ringKey=null,ring=null,ground=null,scenery=null,trees=null,flowers=null,shared=null,pieces=null;
 const key=(tx,tz)=>tx*64+tz;

 /* ---- the exact ground ---- */
 function heightAt(x,z){
  const gx=(x+HOME)/STEP,gz=(z+HOME)/STEP,ix=Math.floor(gx),iz=Math.floor(gz),tx=Math.floor(ix/TILE),tz=Math.floor(iz/TILE),t=tiles.get(key(tx,tz));
  if(!t)return land.heightAt(x,z);
  const fx=gx-ix,fz=gz-iz,i=(iz-tz*TILE)*N+ix-tx*TILE,h=t.heights,b=h[i+N],d=h[i+1];
  if(fx+fz<=1){const a=h[i];return a+(d-a)*fx+(b-a)*fz;}
  const c=h[i+N+1];return c+(b-c)*(1-fx)+(d-c)*(1-fz);
 }
 /** Height outside home's own square, or undefined where the old countryside still is the ground. */
 const groundOutside=(x,z)=>land&&onLand(x,z,0)?heightAt(x,z):undefined;

 /* ---- making the land ---- */
 function edgeOf(mesh){
  // Home's outermost rows, exactly as they are drawn.
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,S=Math.round(Math.sqrt(p.count)),out={edgeX:new Float32Array(S),edgeZ:new Float32Array(S),normalX:new Float32Array(S*3),normalZ:new Float32Array(S*3),colorX:new Float32Array(S*3),colorZ:new Float32Array(S*3)};
  for(let i=0;i<S;i++)for(const [side,at] of [['X',i*S+S-1],['Z',(S-1)*S+i]]){
   out['edge'+side][i]=p.getY(at);
   for(const [to,a] of [['normal',n],['color',c]]){out[to+side][i*3]=a.getX(at);out[to+side][i*3+1]=a.getY(at);out[to+side][i*3+2]=a.getZ(at);}
  }
  // Where the way crosses the edge its bare earth is home's own colour only there: the land beyond reads past it.
  for(const [side,xz] of [['X',i=>[HOME,i*STEP-HOME]],['Z',i=>[i*STEP-HOME,HOME]]]){
   const a=out['color'+side],on=i=>wayDistance(...xz(i))<6.5;
   for(let i=1;i<S-1;i++)if(on(i)){let e=i;while(e<S-1&&on(e))e++;const from=i-1;for(;i<e;i++)for(let k=0;k<3;k++)a[i*3+k]=a[from*3+k]+(a[e*3+k]-a[from*3+k])*(i-from)/(e-from);}
  }
  if(Math.abs(p.getX(S-1)-HOME)>.01||Math.abs(p.getZ((S-1)*S)-HOME)>.01)throw Error('The home ground is not laid out as expected');
  return out;
 }
 /** Right after the old countryside is made: its shader hook, before anyone wraps it. */
 function capture(outer){
  ring=outer.mesh;const made=ring.material.onBeforeCompile,key=ring.material.customProgramCacheKey;
  // Home's picture of its worn ways ends at its edge; past it the last row would be drawn out into a long dark stripe.
  ringHook=ring.material.onBeforeCompile=function(shader,renderer){made.call(this,shader,renderer);stoneSkin.map=shader.uniforms.terrainRock||null;stoneSkin.relief=shader.uniforms.stoneDetail||null;shader.fragmentShader=shader.fragmentShader.replace('wear*=1.0-extend;','wear*=(1.0-extend)*step(max(abs(p.x),abs(p.y)),500.0);');};
  ringKey=ring.material.customProgramCacheKey=()=>key.call(ring.material)+'|own-ways-1';
 }
 async function install(){
  const P=G.photoscans;if(!P?.treeSources||!P.scan)throw Error('The ranch trees are not ready');
  const [rock,trunk]=await Promise.all(['rock_moss_set_01','dead_tree_trunk_02'].map(id=>P.scan.load(id)));
  quietly(0x6c61726b,()=>{
   const home=scene.getObjectByName('Pasture terrain');around={...edgeOf(home),...readRing(ring)};
   old=surroundings(around,foothillHeight,regionalProfileAt);land=createLand(old);
   ground=createValleyGround({THREE:T,ring:ring.material,ringHook,ringKey,uniforms:home.material.userData.groundRealism.uniforms});
   shared=sharedIndex();shared.attribute=new T.BufferAttribute(shared.index,1);
   scenery=createGateScenery({THREE:T,scene,ring});
   const stones=P.scan.pieces(rock,true);pieces={stones,log:P.scan.pieces(trunk)[0]};
   trees=createValleyTrees({THREE:T,G,parent:root,photoscans:P,groundAt:heightAt,outerFog:patchOuterFog,rock:stoneSkin});
   flowers=createFlowers({THREE:T,parent:root,groundAt:(x,z)=>G.world.groundH(x,z)});
   scene.add(root);
  });
  gatherOld();state.cleared=tendOldGrowth(scene,wayDistance);
   state.phase='idle';
 }
 function gatherOld(){const list=[];scene.traverse(o=>{if(o.isInstancedMesh&&!o.name.startsWith('Larkgate')&&/outer/i.test(o.name))list.push(o);});scenery.gather(list);}

 let worker=null,asked=[],busy=0,arrived=[],slow=null;
 function startWorker(){
  try{
   worker=new Worker(new URL('./worker.mjs?v=larkgate-1',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{
    if(data.started){state.worker='running';worker.postMessage({around});return;}
    if(data.ready){feed();return;}
    if(data.error){fail(data.error);return;}
    busy--;arrived.push(data.tile);feed();
   };
   worker.onerror=e=>fail(e.message||'The land worker could not start');
  }catch(error){fail(String(error));}
 }
 // Without a worker the page makes the land itself, a little in every frame.
 function fail(message){state.errors.push(message);state.worker='page';worker?.terminate();worker=null;busy=0;const have=new Set([...tiles.keys(),...arrived.map(t=>key(t.tx,t.tz))]);asked=wantedTiles().filter(t=>!have.has(key(...t)));}
 function feed(){while(worker&&busy<2&&asked.length){const [tx,tz]=asked.shift();busy++;worker.postMessage({tx,tz});}}
 function wantedTiles(){
  const p=G.horse.player.pos,list=[];for(let tz=0;tz<20;tz++)for(let tx=0;tx<20;tx++)if(tileWanted(tx,tz))list.push([tx,tz]);
  const d=([tx,tz])=>Math.hypot(tx*TILE_SIZE-HOME+62.5-p.x,tz*TILE_SIZE-HOME+62.5-p.z);return list.sort((a,b)=>d(a)-d(b));
 }
 function begin(){
  if(state.phase!=='idle')return;state.phase='building';asked=wantedTiles();state.wanted=asked.length;
  startWorker();
 }
 function* onPage(tx,tz){ // the slow way: warm the heights first, a row at a time
  for(let j=-1;j<=TILE+1;j++){for(let i=-1;i<=TILE+1;i++)land.heightNode(tx*TILE+i,tz*TILE+j);yield;}
  arrived.push(buildTile(land,old,tx,tz));
 }
 function takeTile(t){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(t.position,3));g.setAttribute('normal',new T.BufferAttribute(t.normal,4,true));g.setAttribute('color',new T.BufferAttribute(t.color,4,true));
  g.setAttribute('valley',new T.BufferAttribute(t.valley,4,true));g.setAttribute('bloom',new T.BufferAttribute(t.bloom,4,true));g.setAttribute('uv',new T.BufferAttribute(t.uv,2));
  g.setIndex(t.index?new T.BufferAttribute(t.index,1):shared.attribute);
  const cx=t.tx*TILE_SIZE-HOME+TILE_SIZE/2,cz=t.tz*TILE_SIZE-HOME+TILE_SIZE/2,cy=(t.lo+t.hi)/2;g.boundingSphere=new T.Sphere(new T.Vector3(cx,cy,cz),Math.hypot(TILE_SIZE/2,TILE_SIZE/2,(t.hi-t.lo)/2)+.5);
  const mesh=new T.Mesh(g,ground);mesh.name='Larkgate Valley | ground';mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;mesh.castShadow=false;mesh.userData.larkgateTile=true;
  const tile={...t,mesh,cx,cz,fine:t.fine||shared.fine,coarse:t.coarse||shared.coarse,level:-1,seam:t.tx<=8&&t.tz<=8};
  detail(tile,true);root.add(mesh);tiles.set(key(t.tx,t.tz),tile);trees.add(t.trees);trees.addStones(t.rocks,'strewn');trees.addLogs(t.logs);state.tiles=tiles.size;upload(mesh);
  tile.position=tile.normal=tile.color=tile.valley=tile.bloom=tile.uv=tile.index=tile.trees=tile.rocks=tile.logs=null;
 }
 const detail=(t,fine)=>{if(t.level===(fine?1:0))return;t.level=fine?1:0;const [start,count]=fine?t.fine:t.coarse;t.mesh.geometry.setDrawRange(start,count);};
 /* One pixel, out of sight: it only makes the graphics card take the arrays now, one
    square a frame, instead of all of them in the frame the gap opens. */
 let stage=null;
 function upload(mesh){
  if(renderer.xr.isPresenting)return;
  if(!stage)stage=quietly(0x73746167,()=>({scene:new T.Scene(),camera:new T.OrthographicCamera(-1,1,1,-1,0,1),target:new T.WebGLRenderTarget(1,1),mesh:new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({colorWrite:false,depthTest:false}))}));
  const before=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,own=stage.mesh.geometry;stage.mesh.geometry=mesh.geometry;stage.mesh.frustumCulled=false;stage.scene.add(stage.mesh);
  try{renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(stage.target);renderer.render(stage.scene,stage.camera);}finally{renderer.setRenderTarget(before);renderer.shadowMap.autoUpdate=auto;stage.mesh.geometry=own;}
 }
 function* complete(){
  const placed=[];for(const r of GATE_ROCKS)placed.push(r.x,heightAt(r.x,r.z),r.z,r.size,r.yaw,r.kind,r.sink);
  trees.addStones(placed,'gate');yield;yield* trees.finish();yield* trees.finishStones(pieces);
  worker?.terminate();worker=null;if(state.worker==='running')state.worker='done';state.phase='ready';
 }
 let steps=0;
 function buildStep(){
  const before=performance.now(),what=arrived.length?'square':tiles.size===state.wanted?'planting':'wait';step();const ms=performance.now()-before;if(ms>8&&state.slow.length<40)state.slow.push([what,steps,+ms.toFixed(1)]);steps++;
 }
 function step(){
  if(arrived.length){takeTile(arrived.shift());return;}
  if(!worker&&asked.length){slow??=onPage(...asked[0]);const until=performance.now()+2;while(performance.now()<until)if(slow.next().done){slow=null;asked.shift();break;}return;}
  if(tiles.size===state.wanted&&!busy){slow??=complete();if(slow.next().done)slow=null;}
 }

 /* ---- opening and closing the gap ---- */
 const look=new T.Vector3();
 function inView(x,z,width){camera.getWorldDirection(look);const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(dx,dz)||1,l=Math.hypot(look.x,look.z);if(l<.2)return true;const c=(dx*look.x+dz*look.z)/(d*l),half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);return Math.acos(Math.max(-1,Math.min(1,c)))<half+Math.atan(width/d)+.08;}
 function setOpen(open){
  if(state.open===open)return;state.open=open;scenery.set(open);root.visible=open;if(open)state.opened++;
  // Grass that was planted before the land was there is planted again, a little a frame.
  const touched=(x,z)=>x>300&&z>200&&(x>460||z>460||x*x+z*z>448*448);G.world.nearGroundCover?.replant(touched);
  const p=G.horse.player.pos;if(gateDistance(p)<190)G.world.turfCarpet?.invalidate();
  if(!open)flowers.clear();
 }
 const gateDistance=p=>atHome(p.x,p.z)?Math.hypot(p.x-MX,p.z-MZ):0;
 let warmed=false;
 function decide(p){
  const d=gateDistance(p);
  if(state.phase==='idle'&&d<450)begin();
  if(state.phase!=='ready')return;
  // A lamp lit since the land was made asks for other programs. Coming near, the valley's own
  // surfaces are handed to the warm-up once more, so none is finished in the frame the gap opens.
  if(d>400)warmed=false;else if(!warmed&&!state.open){warmed=true;for(const m of [ground,...trees.materials(),...flowers.materials])m.needsUpdate=true;}
  if(!state.open){if(d<200||d<320&&!inView(MX,MZ,150))setOpen(true);}
  else if(d>340&&!inView(MX,MZ,150)||d>520)setOpen(false);
 }

 /* ---- every frame ---- */
 let started=0;
 function tick(dt,t){
  started=performance.now();
  try{
   if(state.phase==='building')buildStep();
   const p=G.horse.player.pos;decide(p);
   if(state.open){
    const e=camera.position,reach=G.gfx.get()==='low'?130:215;
    for(const tile of tiles.values()){const d=Math.hypot(Math.max(0,Math.abs(e.x-tile.cx)-62.5),Math.max(0,Math.abs(e.z-tile.cz)-62.5));detail(tile,tile.seam||d<(tile.level?reach+20:reach));}
    trees.update(p,camera,G.gfx.get(),renderer.xr.isPresenting,started);
    if(Math.hypot(Math.max(0,520-p.x),Math.max(0,430-p.z))<260)flowers.update(t,p.x,p.z,.6,along(p.x,p.z)>560);
   }
  }catch(error){if(state.errors.length<20)state.errors.push(String(error?.stack||error));}
  state.work=performance.now()-started;if(state.work>state.worst)state.worst=state.work;
 }

 /* ---- riding there ---- */
 const spot={x:0,z:0,held:false};
 /** Keeps her on the land she can ride in. False while home's own round border is the rule. */
 function hold(pos){
  if(!state.open)return false;const r=Math.hypot(pos.x,pos.z);if(r<=GATE.homeRadius)return true;
  if(!inGate(pos.x,pos.z)&&outside(pos.x,pos.z)&&r<GATE.homeRadius+6&&inset(pos.x,pos.z)<0)return false;
  resolveBorder(pos.x,pos.z,spot);pos.x=spot.x;pos.z=spot.z;return true;
 }
 const solid=(pos,above)=>{if(state.open&&pos.x>300&&pos.z>200)trees.solid(pos,above,G.world.groundH(pos.x,pos.z));};
 const crownAt=(x,y,z)=>state.open&&x>300&&z>200?trees.crownAt(x,y,z):0;
 /* Hills hide the camera from her: the same test home uses, over a small window of
    heights that travels with her. */
 let clearance=null,windowAt=null;const W=64,windowHeights=new Float32Array((W+1)**2);
 function cameraLimit(origin,end,radius){
  if(!state.open||origin.x<HOME-40&&origin.z<HOME-40)return Infinity;
  const i=Math.round((origin.x+HOME)/STEP)-W/2,j=Math.round((origin.z+HOME)/STEP)-W/2;
  if(!clearance||Math.abs(i-windowAt[0])>14||Math.abs(j-windowAt[1])>14){
   windowAt=[i,j];for(let b=0;b<=W;b++)for(let a=0;a<=W;a++)windowHeights[b*(W+1)+a]=G.world.terrainH((i+a)*STEP-HOME,(j+b)*STEP-HOME);
   clearance=createTerrainCameraClearance({THREE:T,heights:windowHeights,segments:W,step:STEP,originX:i*STEP-HOME,originZ:j*STEP-HOME});
  }
  return clearance.limit(origin,end,radius);
 }

 /* ---- what grows, and what the place is called ---- */
 const ours=(x,z)=>x>300&&z>200&&(x>470||z>470||x*x+z*z>GATE.homeRadius**2)&&inset(x,z)>0;
 /** true or false where the valley decides, undefined where home does. */
 function grassAt(x,z){
  if(!ours(x,z))return x>238&&z>238&&wayDistance(x,z)<1.0+.8*hash(x*19|0,z*19|0,3)?false:undefined;const home=atHome(x,z);if(!home&&!(state.open&&onLand(x,z,0)))return false;
  if(wayDistance(x,z)<1.15+.9*hash(x*19|0,z*19|0,3))return false;
  const wood=biomeWeights(x,z).wood;return wood<.04||hash(x*47|0,z*53|0,4)>wood*.93;
 }
 function clutterAt(x,z){if(!ours(x,z))return x>238&&z>238&&wayDistance(x,z)<2.3?false:undefined;if(!atHome(x,z)&&!(state.open&&onLand(x,z,0)))return false;return wayDistance(x,z)>2.3;}
 function biomeAt(x,z){return ours(x,z)&&biomeWeights(x,z).wood>.45?'wood':ours(x,z)?'meadow':undefined;}
 function regionAt(x,z){
  if(!state.open||atHome(x,z)&&Math.hypot(x,z)<GATE.homeRadius||inset(x,z)<0)return null;
  const u=along(x,z);return u<790?VALLEY_REGIONS.gate:biomeWeights(x,z).wood>.5||u>960?VALLEY_REGIONS.wood:VALLEY_REGIONS.meadow;
 }
 /** The first time she ever rides in, the land says its name. */
 function welcome(region){
  if(region!==VALLEY_REGIONS.gate||!G.save.flag)return null;let first=false;
  G.save.sync(s=>{first=G.save.flag(s,'larkgate');});if(!first)return null;G.sChime?.();return '🌄 Welcome to Larkgate Valley';
 }
 /** For tests and photographs: everything there and open, now. */
 async function settle(open=true){
  if(state.phase==='waiting')await api.ready;begin();const t0=performance.now();
  while(state.phase!=='ready'){if(performance.now()-t0>60000)throw Error('The valley did not finish: '+JSON.stringify(state));buildStep();await new Promise(r=>setTimeout(r,arrived.length||slow?0:8));}
  setOpen(open);return state;
 }
 const api={state,capture,install,tick,settle,setOpen,heightAt,groundOutside,hold,solid,crownAt,cameraLimit,grassAt,clutterAt,biomeAt,regionAt,welcome,wayDistance,onLand,inGate,place,along,across,tiles,root,
  get land(){return land;},get trees(){return trees;},get flowers(){return flowers;},get scenery(){return scenery;},get ground(){return ground;},get around(){return around;},ready:null};
 return api;
}
