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
 const env={THREE,scene,SLICES,HORSE_ARRIVAL,worldHorseCanDress,beginWorldHorseLoad,settleWorldHorseLoad,instantiateArtistBreed,BREED_MODELS:{get:b=>assets.get(b),load:async b=>assets.get(b),resolve:b=>b,profile:()=>null},
  RIG:{ready:true,modelKey:null,bones:[]},player:{pos:new THREE.Vector3(),mesh:new THREE.Group()},myHorses:[{id:1,breed:'bay'},{id:2,breed:'black'},{id:3,breed:'grey'}],
  rigCalibrate:(r=env.RIG)=>{r.calibrated=true;},initGameHero:(T,r,later)=>{log.push('motion '+r.key);r.heroMotion={};const hair=()=>{log.push('hair '+r.key);r.groom={};};if(later)later.push(hair);else hair();},
  cutTackAhead:function*({designs}){for(const k of Object.keys(designs)){log.push('cut '+k);yield;}},collectionPieces:h=>h.tack||{},ridingVisualPieces:h=>h.tack||{},
  disposeMountedRig:r=>log.push('away '+r.key),disposeCollectionTack(){},configureArtistCustomization(){},syncCollectionTack:r=>{r.synced=true;},applyNativeRemoteMode(){},undress(){},horseScale:()=>1,
  attachRig(){env.player.mesh.add(env.RIG.scene);env.RIG.attachedTo=env.player.mesh;},applyCoat(){},attachTack(){},window:{},hollowpeakStartupReady:false,requestLoadingCurtainRelease(){},setTimeout(){},preloadBreeds(){},console:{...console,error(...a){assert.fail(a.join(' '));}},performance};
 const src='let rideIdx=0,worldRigCount=0,WORLD_HORSE_LOD=null,manualStepping=false,breedRequest=0,nativeRiderBridge=null;'+cut('const tackFar=','function wearTack(')+cut('function newBody(','/* Straight after the ridden horse')
  +cut('function undressRig(','function loadWorldHorseBreed(')+'const loadWorldHorseBreed=(e,b)=>BREED_MODELS.load(b);'+cut('const takesTurn=','function placeWorldHorseRider(');
 const api=new Function(...Object.keys(env),src+'return {dressWithRig,requestPlayerBreed,ride:i=>{rideIdx=i;},step:v=>{manualStepping=v;}};')(...Object.values(env));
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

{// getting on: she keeps the horse she sits on until the next one is complete
 const W=world(),{RIG,player}=W.env;for(const b of ['bay','black','grey'])W.breed(b);
 W.HORSE_ARRIVAL.settled=false;await W.requestPlayerBreed('bay');assert.equal(RIG.modelKey,'bay');assert.equal(W.SLICES.busy,false,'the first one behind the curtain, at once');W.HORSE_ARRIVAL.settled=true;
 W.ride(1);W.log.length=0;const done=W.requestPlayerBreed('black');await flush();let n=0;
 while(W.SLICES.busy){assert.equal(RIG.modelKey,'bay');assert.ok(RIG.scene.parent===player.mesh,'never without a horse');assert.ok(!W.log.includes('away bay'));await W.picture();n++;}
 await done;assert.ok(n>=3);assert.equal(RIG.modelKey,'black');assert.ok(RIG.scene.parent===player.mesh);assert.ok(RIG.groom&&RIG.restQ&&RIG.heroMotion);assert.equal(RIG.loadingBreed,false);assert.ok(W.log.includes('away bay'));
 // she changes her mind on the way
 W.ride(2);W.log.length=0;const first=W.requestPlayerBreed('grey');await flush();await W.picture();await W.picture();W.ride(0);const second=W.requestPlayerBreed('bay');await flush();
 while(W.SLICES.busy)await W.picture();await Promise.all([first,second]);assert.equal(RIG.modelKey,'bay');assert.ok(W.log.includes('away grey'),'the half made one goes');assert.ok(!W.log.includes('hair grey'));}
console.log('ok   a horse in its turn: out of sight, a step per picture, complete when it is seen');
