/* A horse is put together between the pictures, not in one of them: out of sight, a step at a time, and it is there when it
   is complete. Run from ranch3d.html itself: the horses of the field and the barn, and the one she is getting on. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createSlices} from '../assets/work-slices.mjs';
import {worldHorseCanDress,beginWorldHorseLoad,settleWorldHorseLoad,retireWorldHorse} from '../assets/world-horse-lifecycle.mjs';
const page=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=page.indexOf(a),j=page.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return page.slice(i,j);};
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
function world(){
 let pictures=0;const log=[],scene=new THREE.Scene(),assets=new Map(),SLICES=createSlices(()=>0),HORSE_ARRIVAL={settled:true,begin(){},mounted(){},failed(){}};
 const breed=name=>{const a={key:name,profile:{nativeBreed:true,nativeKind:'horse'}};assets.set(name,a);return a;};
 const instantiateArtistBreed=a=>{log.push('body '+a.key);const s=new THREE.Group();s.name=a.key;const m=new THREE.Mesh();m.name='coat';s.add(m);return {key:a.key,profile:a.profile,scene:s,skin:m,bones:[new THREE.Bone()]};};
 const G={},env={dressing:()=>false,THREE,G,scene,SLICES,HORSE_ARRIVAL,worldHorseCanDress,beginWorldHorseLoad,settleWorldHorseLoad,instantiateArtistBreed,BREED_MODELS:{get:b=>assets.get(b),load:async b=>assets.get(b),resolve:b=>b,profile:()=>null},
  RIG:{ready:true,modelKey:null,bones:[]},player:{pos:new THREE.Vector3(),mesh:new THREE.Group()},myHorses:[{id:1,breed:'bay'},{id:2,breed:'black'},{id:3,breed:'grey'}],
  rigCalibrate:(r=env.RIG)=>{r.calibrated=true;},initGameHero:(T,r,later)=>{log.push('motion '+r.key);r.heroMotion={};const hair=()=>{log.push('hair '+r.key);r.groom={};};if(later)later.push(hair);else hair();},
  cutTackAhead:function*({designs}){for(const k of Object.keys(designs)){log.push('cut '+k);yield;}},collectionPieces:h=>h.tack||{},ridingVisualPieces:h=>h.tack||{},withBasicRidingTack:(h,pieces)=>pieces,
  disposeMountedRig:r=>log.push('away '+r.key),disposeCollectionTack(){},configureArtistCustomization(){},syncCollectionTack:r=>{r.synced=true;},applyNativeRemoteMode(){},undress(){},horseScale:()=>1,
  attachRig(){env.player.mesh.add(env.RIG.scene);env.RIG.attachedTo=env.player.mesh;},applyCoat(){},attachTack(){},window:{},hollowpeakStartupReady:false,requestLoadingCurtainRelease(){},setTimeout(){},preloadBreeds(){},console:{...console,error(...a){assert.fail(a.join(' '));}},performance};
 const src='let rideIdx=0,worldRigCount=0,WORLD_HORSE_LOD=null,manualStepping=false,breedRequest=0,nativeRiderBridge=null;'+cut('const tackFar=','function wearTack(')+cut('function newBody(','/* Straight after the ridden horse')
  +cut('function undressRig(','function loadWorldHorseBreed(')+'const loadWorldHorseBreed=(e,b)=>BREED_MODELS.load(b);'+cut('const takesTurn=','function placeWorldHorseRider(');
 const api=new Function(...Object.keys(env),src+'return {dress:v=>{dressing=()=>v;},dressWithRig,requestPlayerBreed,readyNextRide,dropNextRide,ride:i=>{rideIdx=i;},step:v=>{manualStepping=v;}};')(...Object.values(env));
 const ent=(x=0)=>{const group=new THREE.Group(),old=new THREE.Mesh();group.position.x=x;group.add(old);scene.add(group);scene.updateMatrixWorld(true);return {parts:{group},old};};
 return Object.assign(api,{env,log,breed,ent,SLICES,HORSE_ARRIVAL,picture:async()=>{assert.ok(++pictures<200,'it never ends');const n=SLICES.run(()=>0);await flush();return n;}});
}
const opts=(b,id)=>({inTurn:true,mine:true,breed:b,seed:id});

{// into the field: one step per picture, nothing half made is seen, and it stands there with everything
 const W=world();W.breed('black');W.env.myHorses[1].tack={saddle:{},bridle:{}};const e=W.ent();
 W.dressWithRig(e,e.parts,{},opts('black',2));assert.equal(W.log.length,0,'nothing is built in the frame that asks for it');assert.equal(e.old.visible,false,'the old block horse is not shown meanwhile');
 let pictures=0;while(!e.rig&&pictures<40){W.dressWithRig(e,e.parts,{},opts('black',2));assert.equal(e.parts.group.children.length,1,'nothing half made is seen');assert.equal(await W.picture(),1);pictures++;}
 assert.deepEqual(W.log,['body black','motion black','hair black','cut saddle','cut bridle']);assert.ok(pictures>=5,'spread over '+pictures+' pictures');
 assert.ok(e.rig.synced&&e.rig.groom&&e.rig.calibrated&&e.rig.restQ);assert.ok(e.rig.scene.parent===e.parts.group);assert.equal(e.rigPending,false);
 W.dressWithRig(e,e.parts,{},opts('black',2));assert.equal(W.SLICES.busy,false);assert.equal(W.log.length,5,'and it is not built twice');}

{// the nearest one first
 const W=world();W.breed('black');W.breed('grey');const far=W.ent(50),near=W.ent(4);W.dressWithRig(far,far.parts,{},opts('black',2));W.dressWithRig(near,near.parts,{},opts('grey',3));
 while(!near.rig)await W.picture();assert.ok(!far.rig);assert.ok(!W.log.includes('body black'));while(!far.rig)await W.picture();}

{// behind the loading curtain, for the tests that step the game, and for whoever does not ask for it: at once, as before
 for(const f of [W=>{W.HORSE_ARRIVAL.settled=false;},W=>W.step(true),(W,o)=>{o.inTurn=false;}]){const W=world(),o=opts('black',2);W.breed('black');f(W,o);const e=W.ent();W.dressWithRig(e,e.parts,{},o);assert.ok(e.rig&&e.rig.groom);assert.deepEqual(W.log,['body black','motion black','hair black']);}}

{// a horse that is sold or put away meanwhile is not dressed any more, and its half body goes
 const W=world();W.breed('black');const e=W.ent();W.dressWithRig(e,e.parts,{},opts('black',2));await W.picture();await W.picture();retireWorldHorse(e);e.parts.group.removeFromParent();
 while(W.SLICES.busy)await W.picture();await flush();assert.ok(!e.rig&&!e.rigReady);assert.deepEqual(W.log,['body black','away black']);}

{// its own model comes late: it wears the borrowed body until its own is complete
 const W=world();W.breed('bay');W.env.RIG.modelKey='bay';let arrive;W.env.BREED_MODELS.load=()=>new Promise(r=>{arrive=r;});const e=W.ent(),o=opts('grey',3);
 W.dressWithRig(e,e.parts,{},o);assert.equal(e.rig.scene.name,'bay');W.breed('grey');arrive();await flush();
 while(e.rigStandIn){assert.equal(e.rig.scene.name,'bay');assert.ok(e.rig.scene.parent===e.parts.group,'never without a body');W.dressWithRig(e,e.parts,{},o);await W.picture();}
 assert.equal(e.rig.scene.name,'grey');assert.equal(e.parts.group.children.filter(c=>c.isGroup).length,1);assert.ok(W.log.includes('away bay'));}

{// only what stands in the world waits for its programs: a portrait has a scene of its own
 const W=world();W.breed('black');let asked=0;W.env.G.programWarmup={soon:async()=>{asked++;}};const e=W.ent(),o=opts('black',2);W.dressWithRig(e,e.parts,{},o);while(!e.rig)await W.picture();assert.equal(asked,1);
 const p=W.ent();p.parts.group.removeFromParent();new THREE.Scene().add(p.parts.group);W.dressWithRig(p,p.parts,{},o);while(!p.rig)await W.picture();assert.equal(asked,1);}

{// getting on: she keeps the horse she sits on until the next one is complete
 const W=world(),{RIG,player}=W.env;for(const b of ['bay','black','grey'])W.breed(b);
 W.HORSE_ARRIVAL.settled=false;await W.requestPlayerBreed('bay');assert.equal(RIG.modelKey,'bay');assert.equal(W.SLICES.busy,false,'the first one behind the curtain, at once');W.HORSE_ARRIVAL.settled=true;
 W.ride(1);W.log.length=0;const done=W.requestPlayerBreed('black');await flush();let n=0;
 while(W.SLICES.busy){assert.equal(RIG.modelKey,'bay');assert.ok(RIG.scene.parent===player.mesh,'never without a horse');assert.ok(!W.log.includes('away bay'));await W.picture();n++;}
 await done;assert.ok(n>=3);assert.equal(RIG.modelKey,'black');assert.ok(RIG.scene.parent===player.mesh);assert.ok(RIG.groom&&RIG.restQ&&RIG.heroMotion);assert.equal(RIG.loadingBreed,false);assert.ok(W.log.includes('away bay'));
 // she changes her mind on the way
 W.ride(2);W.log.length=0;const first=W.requestPlayerBreed('grey');await flush();await W.picture();await W.picture();W.ride(0);const second=W.requestPlayerBreed('bay');await flush();
 while(W.SLICES.busy)await W.picture();await Promise.all([first,second]);assert.equal(RIG.modelKey,'bay');assert.ok(W.log.includes('away grey'),'the half made one goes');assert.ok(!W.log.includes('hair grey'));}
{// the very first horse, while a new player dresses her rider in front of the loading picture: in pieces, and complete when it stands there
 const W=world(),{RIG,player}=W.env;W.breed('bay');W.env.myHorses[0].tack={saddle:{}};W.HORSE_ARRIVAL.settled=false;W.dress(true);const done=W.requestPlayerBreed('bay');await flush();let n=0;while(W.SLICES.busy){assert.equal(RIG.modelKey,null,'nothing half made');await W.picture();n++;}
 await done;assert.ok(n>=4,'spread over '+n+' pictures');assert.equal(RIG.modelKey,'bay');assert.ok(RIG.scene.parent===player.mesh&&RIG.groom&&RIG.restQ&&RIG.heroMotion);assert.ok(W.log.includes('cut saddle'));}

{// the horse behind the doors is put together before it is asked for, once, and gets under her without another wait
 const W=world(),{RIG}=W.env;for(const b of ['bay','black','grey'])W.breed(b);
 W.HORSE_ARRIVAL.settled=false;assert.equal(W.readyNextRide(W.env.myHorses[1],()=>1),null,'not behind the loading curtain');await W.requestPlayerBreed('bay');W.HORSE_ARRIVAL.settled=true;W.log.length=0;
 const next=W.readyNextRide(W.env.myHorses[1],()=>1);await flush();while(!next.ready){assert.equal(RIG.modelKey,'bay');await W.picture();}
 W.ride(1);const on=W.requestPlayerBreed('black');await flush();assert.equal(RIG.modelKey,'black','at once');await on;assert.equal(W.log.filter(l=>l==='body black').length,1,'one body, not two');W.dropNextRide();assert.ok(!W.log.includes('away black'));
 // not wanted after all: ready or half made, it goes
 for(const pictures of [2,30]){W.log.length=0;const other=W.readyNextRide(W.env.myHorses[2],()=>1);await flush();for(let i=0;i<pictures&&!other.ready;i++)await W.picture();W.dropNextRide();await W.picture();await flush();assert.ok(W.log.includes('away grey'));assert.equal(W.SLICES.busy,false);}}

{// the show at the summoning stall: the doors wait for the horse, and out comes the one that answered, not the one before
 const src=cut('const SUM_STEPS=','function claimPassTier('),el={style:{}},player={mesh:{visible:false,position:new THREE.Vector3()},pos:new THREE.Vector3()},RIG={ready:true,modelKey:'bay',profile:{nativeBreed:true},attachedTo:null};
 for(const slow of [0,3,60]){const next={ready:false},old=player.mesh;let shown=0,rides=0,time=0;RIG.modelKey='bay';RIG.attachedTo=player.mesh;player.mesh.visible=false;
  const S={on:true,t:0,rar:'Uncommon',breed:['black','Black'],step:-1,shown:'Common',cam:true,horseId:2,next,held:0,doorL:{rotation:{}},doorR:{rotation:{}},door:new THREE.Vector3(),face:new THREE.Vector3(0,0,1)};
  const env={THREE,SUMMON:S,SUMMON_ORDER:['Common','Uncommon','Rare','Epic','Legendary'],SUMMON_COL:{Common:'#cfd6df',Uncommon:'#5cb85c'},sGem(){},player,RIG,BREED_MODELS:{resolve:b=>b},freshSave:()=>({horses:[{id:1},{id:2,name:'Comet'}]}),applyCoat(){},$:()=>el,groundH:()=>0,sNeigh(){},document:{body:{classList:{remove(){}}}},toast(){},G:{run(){}},passAdd(){},weekBump(){},refreshWallet(){},dropNextRide(){},EMOTES:{},
   reloadHorses(){rides++;player.mesh={visible:true,position:new THREE.Vector3()};}};
  const tick=new Function(...Object.keys(env),'let rideIdx=0;'+src+'return tickSummon;')(...Object.values(env));
  for(let i=0;i<60*30&&S.on;i++){time=i/30;if(time>=slow+2)next.ready=true;const open=S.doorL.rotation.y>.001;tick(1/30);
   if(open&&S.held<8)assert.ok(next.ready,'the doors stay shut until the horse is there');
   if(S.on&&rides&&player.mesh.visible&&S.held<8){assert.equal(RIG.modelKey,'black','the horse of before is not shown under the new name');shown++;}
   if(rides===1&&RIG.modelKey==='bay'&&slow<60){RIG.modelKey='black';RIG.attachedTo=player.mesh;}}
  assert.equal(S.on,false,'the show ends');assert.equal(rides,1);if(slow<60)assert.ok(shown>60);assert.ok(time<(slow===60?18:slow===3?11:9),'after '+time);player.mesh=old;}}
{// complete, but its programs are still with the graphics driver: she keeps her horse until they are done
 const W=world(),{RIG,G}=W.env;for(const b of ['bay','black'])W.breed(b);W.HORSE_ARRIVAL.settled=false;await W.requestPlayerBreed('bay');W.HORSE_ARRIVAL.settled=true;
 let finished;G.programWarmup={soon:o=>{assert.equal(o.name,'black');return new Promise(r=>{finished=r;});}};W.ride(1);const on=W.requestPlayerBreed('black');await flush();while(W.SLICES.busy)await W.picture();
 assert.equal(RIG.modelKey,'bay');finished();await on;assert.equal(RIG.modelKey,'black');
 // and if she has chosen another one meanwhile, this one goes
 W.ride(0);const back=W.requestPlayerBreed('bay');G.programWarmup=null;await flush();while(W.SLICES.busy)await W.picture();await back;W.log.length=0;let late;G.programWarmup={soon:()=>new Promise(r=>{late=r;})};
 W.ride(1);const gone=W.requestPlayerBreed('black');await flush();while(W.SLICES.busy)await W.picture();G.programWarmup=null;W.ride(0);const stay=W.requestPlayerBreed('bay');await flush();late();while(W.SLICES.busy)await W.picture();await Promise.all([gone,stay]);
 assert.equal(RIG.modelKey,'bay');assert.ok(W.log.includes('away black'));}
console.log('ok   a horse in its turn: out of sight, a step per picture, complete when it is seen');
