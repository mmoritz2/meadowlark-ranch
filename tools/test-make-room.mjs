/* What stands where something bought stands makes room for it, and comes back (assets/make-room.mjs). No browser. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BUILDING_PLOTS,LANDMARK_SITES,PLOT_HALF,inTheWay,groundPlan,thingsOf,foldGrove,createMakeRoom} from '../assets/make-room.mjs';

/* the plots are the ones the ranch package really builds on */
const ranch=fs.readFileSync(new URL('../assets/features/ranch.js',import.meta.url),'utf8');
const slots=[...ranch.slice(ranch.indexOf('const RANCHES='),ranch.indexOf('const SLOT_HALF')).matchAll(/\['([lkb]\d)',(-?\d+),(-?\d+),\d+\]/g)].map(m=>[+m[2],+m[3]]);
assert.equal(slots.length,22);
const {HOME_RANCHES}=await import('../assets/homes/plan.mjs');assert.match(ranch,/\.\.\.HOME_RANCHES,/);assert.deepEqual(BUILDING_PLOTS,[...slots,...HOME_RANCHES.flatMap(r=>r.slots.map(q=>[q[1],q[2]]))]);
assert.equal(+ranch.match(/const SLOT_HALF=(\d+)/)[1],PLOT_HALF);

/* 200 forests: no trunk is left in a building, or in or against a piece (r + 0.4 m) */
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
for(let n=0;n<200;n++){
 const things=thingsOf(Array.from({length:60},()=>({t:rnd()<.5?'seat':'well',x:rnd()*200-100,z:rnd()*200-100})),BUILDING_PLOTS,{seat:{r:1.2},well:{r:.9}}),plan=groundPlan(things);
 for(let i=0;i<560;i++){const x=rnd()*320-90,z=rnd()*220-110,r=.3+rnd()*.5,strewn=rnd()<.5;if(plan.at('tree',x,z,r,strewn))continue;
  for(const t of things)assert(t.half?Math.max(Math.abs(x-t.x),Math.abs(z-t.z))>=t.half+2:Math.hypot(x-t.x,z-t.z)>=t.r+.5,'trunk left in the way');}}
/* the grid answers as asking every thing would */
{const things=thingsOf(Array.from({length:300},()=>({t:'seat',x:rnd()*200-100,z:rnd()*200-100})),BUILDING_PLOTS,{seat:{r:3}}),plan=groundPlan(things);
 for(let i=0;i<20000;i++){const x=rnd()*400-130,z=rnd()*300-150,k=['tree','rock','bush'][i%3],own=rnd()*1.2,s=i%2===0;assert.equal(plan.at(k,x,z,own,s),things.some(t=>inTheWay(t,k,x,z,own,s)));}}
/* a tree that always stands there keeps its place beside a bench put under it on purpose */
assert.equal(inTheWay({x:0,z:0,r:.9},'tree',1.6,0,.45,false),false);assert.equal(inTheWay({x:0,z:0,r:.9},'tree',1.2,0,.45,false),true);
/* a piece the catalogue does not know, or without a place, makes no room */
assert.equal(thingsOf([{t:'gone',x:1,z:1},{t:'seat',z:1}],[],{seat:{r:1}}).length,0);

/* a small world: things step aside with their bodies, and all of it comes back */
const V=(x,y,z)=>({x,y,z});
class Matrix4{constructor(){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}makeScale(x,y,z){this.elements=[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];return this;}clone(){const m=new Matrix4();m.elements=[...this.elements];return m;}determinant(){return this.elements[0]*this.elements[5]*this.elements[10];}premultiply(){return this;}}
const hooks={},colliders=[],forestPoints=[],decorObjs=[],built={};
const tree=(x,z,extra)=>{const c={x,z,r:.45};colliders.push(c);const p={x,z,s:1};forestPoints.push(p);return{x,z,tree:1,c,p,...extra};};
const inSeat=tree(5,5,{seedOwner:{}}),far=tree(50,50),onPlot=tree(-41,57),orchard=tree(5.2,5,{authoredOrchard:true}),wall={x:5,z:6,r:.5,building:true};colliders.push(wall);
const snag={x:5.5,z:5.5},rockBody={x:20,z:20,r:.8},rock={parent:{},visible:true};colliders.push(rockBody);
const bush={x:5,z:4.6},bushFar={x:80,z:1},records=[bush,bushFar],sageAway=[{x:5,z:5.4},{x:-80,z:1}],calls={trees:0,dead:0,points:0,replant:0};
const plants={isInstancedMesh:true,visible:true,name:'flora_juni',count:2,userData:{},rows:[[5,4],[90,90],[4.5,5],[0,0]].map(([x,z])=>{const m=new Matrix4();m.elements[12]=x;m.elements[14]=z;return m;}),instanceMatrix:{needsUpdate:false,count:4},matrixWorld:new Matrix4(),updateWorldMatrix(){},getMatrixAt(i,m){m.elements=[...this.rows[i].elements];},setMatrixAt(i,m){this.rows[i]=m.clone();}};
const G={THREE:{Matrix4},tables:{DECOR_CAT:{seat:{r:1.2}}},save:{fresh:()=>({decor:decorObjs.map(o=>o.d)})},on:(k,f)=>{(hooks[k]=hooks[k]||[]).push(f);},scene:{traverse:f=>f(plants),getObjectByName:()=>null},
 world:{colliders,forestPoints,solidWorld:{hasSurface:()=>false,unregister(){},register(){}},nearGroundCover:{replant(){calls.replant++;}}},ranchSys:{decorObjs},ranch:{built,SLOTS:{l1:{x:-40,z:56}}},followCam:{invalidateTrees(){calls.points++;}},
 photoscans:{allTrees:[inSeat,far,onPlot,orchard],redrawTrees(){calls.trees++;},deadwood:{records:[snag],update(){calls.dead++;}},forestFloor:{members:[]}},undergrowth:{records,sources:[{fallback:[]},{fallback:[],distant:sageAway}],local:{instanceMatrix:{}}}};
/* trees that were cleared off a race track while the world was made, and a dead tree: only their bodies are left. One tree is still drawn in a row. */
const lostTree={x:-20,z:-20,r:.8},lostPoint={x:-20,z:-20,s:1},lostSnag={x:-30,z:-20,r:.5},rowTree={x:-60,z:-20,r:.6},rowPoint={x:-60,z:-20,s:1};colliders.push(lostTree,lostSnag,rowTree);forestPoints.push(lostPoint,rowPoint);G.floraPkg={snagOwners:[{x:-30,z:-20,collider:lostSnag},{x:5.5,z:5.5,collider:null}]};
const row={...plants,name:'flora_pine',count:1,rows:[[-60,-20]].map(([x,z])=>{const m=new Matrix4();m.elements[12]=x;m.elements[14]=z;return m;}),instanceMatrix:{needsUpdate:false,count:1}};G.scene.traverse=f=>{f(plants);f(row);};
const room=createMakeRoom({G,rocks:[{mesh:rock,x:20,z:20,collider:rockBody}],glades:[{x:-60,z:-26,r:3,trees:true}]});
const before={c:new Set(colliders),p:new Set(forestPoints)};
decorObjs.push({d:{t:'seat',x:5,z:5}});room.refresh();assert.equal(inSeat.madeRoom,undefined,'nothing moves before the woods are complete');
room.begin();
assert(!colliders.includes(lostTree)&&!forestPoints.includes(lostPoint)&&!colliders.includes(lostSnag),'nobody runs into a tree that is not there');assert(colliders.includes(rowTree)&&forestPoints.includes(rowPoint),'a tree that is drawn keeps its body');assert.equal(room.stats.lost,2);for(const c of[lostTree,lostSnag])before.c.delete(c);before.p.delete(lostPoint);
assert.equal(inSeat.madeRoom,true);assert(!colliders.includes(inSeat.c)&&!forestPoints.includes(inSeat.p));assert.equal(snag.madeRoom,true);assert.deepEqual(records,[bushFar]);assert.deepEqual(sageAway,[{x:-80,z:1}],'nor does a sagebrush drawn from afar stand in it');assert.equal(plants.rows[0].determinant(),0);
assert.equal(plants.rows[2].determinant(),0,'a plant that only high graphics draw stays out of the seat as well');assert.equal(plants.rows[3].determinant(),1,'an empty place in the row is left alone');
assert(!far.madeRoom&&!onPlot.madeRoom&&!orchard.madeRoom);assert(colliders.includes(orchard.c)&&colliders.includes(wall),'an orchard tree and a wall stay');assert.equal(calls.trees,1);assert(room.covers(5,5)&&!room.covers(9,9));
assert(room.yields(inSeat.c)&&room.yields(far.c)&&room.yields(rockBody)&&!room.yields(wall)&&!room.yields(orchard.c));
/* a building goes up; the piece is moved onto the rock: no hook tells of that, the clock notices */
built.l1={};decorObjs[0].d={t:'seat',x:20.5,z:20};hooks.tick[0](1);
assert.equal(onPlot.madeRoom,true);assert.equal(inSeat.madeRoom,false);assert(colliders.includes(inSeat.c)&&forestPoints.includes(inSeat.p));assert.equal(rock.visible,false);assert(!colliders.includes(rockBody));assert.equal(plants.rows[0].determinant(),1);assert.equal(records.length,2);assert.equal(sageAway.length,2);
/* everything taken away again: the world is as it was */
delete built.l1;decorObjs.length=0;hooks.decorRemoved[0]();
assert.deepEqual(new Set(colliders),before.c);assert.equal(colliders.length,before.c.size);assert.deepEqual(new Set(forestPoints),before.p);assert.equal(rock.visible,true);assert.deepEqual([room.stats.trees,room.stats.dead,room.stats.rocks,room.stats.rows,room.stats.cover],[0,0,0,0,0]);
/* a grove tree baked into one mesh with others: only its own corners go, and come back exactly */
{const array=Float32Array.from({length:30},(_,i)=>i*1.5),was=array.slice(),position={array,setXYZ(i,x,y,z){array.set([x,y,z],i*3);}},g={x:7,z:8,y:2,parts:[{e:{mesh:{geometry:{attributes:{position}}}},from:3,count:4}]};
 foldGrove(g,true);foldGrove(g,true);for(let i=0;i<10;i++)assert.deepEqual([...array.slice(i*3,i*3+3)],i>=3&&i<7?[7,1,8]:[...was.slice(i*3,i*3+3)]);assert.equal(position.needsUpdate,true);foldGrove(g,false);assert.deepEqual(array,was);}
/* a ranch full of pieces: one more put down is no work to speak of, and only the ground round that one is planted again */
{for(let i=0;i<2000;i++)decorObjs.push({d:{t:'seat',x:-600+(i%50)*4,z:-600+Math.floor(i/50)*4}});hooks.decorPlaced[0]();let asked=null;G.world.nearGroundCover.replant=f=>{asked=f;};decorObjs.push({d:{t:'seat',x:300,z:300}});
 let ms=Infinity;for(let i=0;i<8&&ms>=60;i++){if(i){decorObjs.pop();hooks.decorRemoved[0]();decorObjs.push({d:{t:'seat',x:300,z:300}});}const t=performance.now();hooks.decorPlaced[0]();ms=Math.min(ms,performance.now()-t);}   // the best of a few: a busy computer is not a slow game
 assert(ms<60,'putting one piece down took '+ms.toFixed(1)+' ms');assert(asked(300,301)&&!asked(-600,-600)&&!asked(5,5));asked=null;room.refresh();assert.equal(asked,null,'nothing changed, nothing planted again');decorObjs.length=0;hooks.decorRemoved[0]();}
/* rock heaps keep off plots and saved pieces from the start */
assert.equal(room.keep(-40,56,1),true);assert.equal(room.keep(0,-200,3),false);
console.log('make room: 40 plots, 200 forests, and a small world there and back');

/* a landmark stands where it is written down: the strewn trees on its ground step aside, not the landmark */
{
 const vistas=fs.readFileSync(new URL('../assets/features/world-vistas.js',import.meta.url),'utf8');
 for(const [id,x,z,clear]of LANDMARK_SITES){const i=vistas.indexOf("id:'"+id+"'");assert.ok(i>0,id);assert.ok(vistas.slice(i,i+260).includes(`x:${x},z:${z},clear:${clear},`),id+' stands where make-room.mjs thinks');}
 const oak={x:-38,z:331,r:.6},far={x:60,z:200,r:.6},wall={x:-41,z:329,r:1.05},boulder={x:-44,z:326,r:1.2},W={colliders:[oak,far,wall,boulder],forestPoints:[{x:-38,z:331,s:1,r:3},{x:60,z:200,s:1,r:3}]};
 const G2={world:W,THREE:{Matrix4},save:{fresh:()=>({})},tables:{DECOR_CAT:{}},on(){}};
 const r=createMakeRoom({G:G2,rocks:[{mesh:{},x:-44,z:326,collider:boulder}]});
 assert.deepEqual(W.colliders,[far,wall],'only what can step aside is lent away');assert.equal(r.stats.lent,2);
 assert.ok(r.keep(-40,340),'no heap of rock is put on a landmark');
}
