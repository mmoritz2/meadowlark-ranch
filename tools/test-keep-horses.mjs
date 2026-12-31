// node tools/test-keep-horses.mjs
// A horse that looks the same is not built again, and one that looks different is. Runs the ranch's own functions
// (cut out of ranch3d.html and assets/features/ranch.js) with a workshop that only counts what it is asked to build.
import {together} from '../assets/families/plan.mjs';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {horseLook,marked,stillLooks,planHorses,UNSEEN,FOLLOWED} from '../assets/keep-horses.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),page=read('ranch3d.html'),ranch=read('assets/features/ranch.js');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,'missing in the source: '+a);return s.slice(i,j);};
const clone=v=>JSON.parse(JSON.stringify(v));

/* ---- what counts as a change ---- */
const base={id:7,name:'Willow',breed:'black',colors:{body:'#111111',mane:'#000000'},coat:null,level:3,xp:4,bond:20,needs:{hunger:50},gear:{saddle:'a'},hair:{mane:'natural',tail:'natural'},out:true};
for(const [k,v] of Object.entries({level:4,xp:90,bond:40,bondDay:'x',needs:{hunger:90},stats:{speed:9},sxp:{speed:3},fav:true,stallAcc:.3,stamAcc:.2,gear:{saddle:'b'},bareback:true,name:'Rose',out:false,hitch:'p1',mark2:null}))
 assert.equal(horseLook({...base,[k]:v}),horseLook(base),k+' alone must not build a horse again');
for(const [k,v] of Object.entries({breed:'grey',colors:{body:'#111112',mane:'#000000'},coat:'galaxy',foal:true,egg:true,horn:true,wings:true,dragon:true,mark:'star',markCol:'#fff',mark2:'spots',tailCol:'#abc',hair:{mane:'braid',tail:'natural'},acc:{mask:'x'},fx:{mane:'y'},glow:'#ff0',painted:1,tack:'#333',variant:'z',somethingNobodyThoughtOf:1}))
 assert.notEqual(horseLook({...base,[k]:v}),horseLook(base),k+' must build the horse again');
assert.equal(horseLook({b:1,a:{y:2,x:1}}),horseLook({a:{x:1,y:2},b:1}),'the order of the fields is no change');
/* nothing that draws a horse reads a field on the list of the unseen */
const drawing=['native-horse-customization.js','native-horse-fantasy.js','dragon-horse.js','dragon-horse-skin.js','dragon-horse-switch.js','dragon-roster.js','dragon-skin.js','horse-coat-surface.js','horse-style.js','basic-riding-tack.mjs','tack-collection-models.js','breed-models.js','equine-fantasy.js','artist-horse-features.js','game-hero-horse.js'].filter(f=>existsSync(new URL('../assets/'+f,import.meta.url)));
assert.ok(drawing.length>9);
const reads=new RegExp('\\b(?:h|hh|horse|owner)(?:\\?)?\\.('+UNSEEN.join('|')+')\\b');
for(const f of drawing)assert.doesNotMatch(read('assets/'+f),reads,f+' shows a field that keep-horses.mjs calls unseen');
for(const [a,b] of [['function configureArtistCustomization(','function ensureCoatMat('],['function applyCoatInner(','let breedRequest=0;'],['function dressWithRig(','function placeWorldHorseRider('],['function makeHorse(','function nameSprite('],['function takeAway(','function tickBarn(']])
 assert.doesNotMatch(cut(page,a,b),reads,a+' shows a field that keep-horses.mjs calls unseen');
assert.ok(!UNSEEN.some(k=>FOLLOWED.includes(k)));

/* ---- the ranch itself ---- */
function ranchOf(save){
 const scene=new THREE.Scene(),built=[],gone=[],events=[];let saved=clone(save),riders=0,wardrobe=null;
 const makeHorse=cfg=>{built.push(cfg.seed);const group=new THREE.Group();return {group,seed:cfg.seed,neck:new THREE.Object3D(),ears:[]};};
 const nameSprite=t=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.Texture()}));s.text=t;return s;};
 const G={run:n=>events.push(n),nameSprite,get wardrobe(){return wardrobe;}};
 const nameSprites=[],els={};
 const env={THREE,scene,G,nameSprite:t=>{const s=nameSprite(t);nameSprites.push(s);return s;},nameSprites,makeHorse,horseScale:h=>h.foal?.65:1,groundH:()=>0,
  horseLook,marked,stillLooks,planHorses,PAST:{x1:-110,x2:-33,z1:-45,z2:25},BARN_ROW:{x:-30.5,z0:-31.5,step:3.3,n:6,face:1},PASTURE_BASE:8,pastureMax:()=>8,
  player:{mesh:null,parts:null,rider:null,pos:new THREE.Vector3(5,0,5),heading:0},RIG:{},makeRider:()=>{riders++;return {g:new THREE.Group()};},
  attachRig(){},applyCoat(){events.push('coat');},attachTack(){events.push('attachTack');},$:id=>els[id]||=({style:{}}),BREED_MODELS:{profile:()=>null},dragonElement:()=>null,toast(){},window:{},setTimeout(){},
  freshSave:()=>clone(saved),syncSave:f=>{const s=clone(saved);f(s);saved=s;events.push('save');},ensureTurnout:()=>false,ranchArchitecture:{buildOpenStall:()=>new THREE.Group()},followCamera:{register(){}},
  together,undressRig(){},retireWorldHorse(b){gone.push(b.of);},RUNAWAY_LOD:null,WORLD_HORSE_LOD:null,document:{createElement:()=>({})},console};
 const src=cut(page,'let barnHorses=[], barnBuilt=null, barnPlates=[];','function tickBarn(dt,t){')+cut(page,"/* The rider of the horse that stays.","const sel=$('horseSel');")+cut(page,'function reloadHorses(','/* ===== Panels, dock');
 const f=new Function(...Object.keys(env),'let myHorses=freshSave().horses,rideIdx=0,herd=[],companionId=null,alongIds=[];const sel={appendChild(){},options:[]};'+src
  +'return {rebuildAll,reloadHorses,refreshBarn,resetBarn,takeAway,plateFor,herd:()=>herd,barn:()=>barnHorses,plates:()=>barnPlates,horses:()=>myHorses,ride:i=>{rideIdx=i;},rideIdx:()=>rideIdx};');
 const api=f(...Object.values(env));
 return Object.assign(api,{env,built,gone,events,scene,nameSprites,riders:()=>riders,saved:()=>saved,edit:g=>{const s=clone(saved);g(s);saved=s;},setWardrobe:w=>{wardrobe=w;},
  /* what the last step built, and forget it */
  step(g,again=()=>api.reloadHorses()){built.length=0;gone.length=0;events.length=0;if(g)this.edit(g);again();return built.slice();}});
}
const H=(id,o={})=>({id,name:'Horse '+id,breed:'black',colors:{body:'#101010',mane:'#000000'},foal:false,level:1,xp:0,bond:10,needs:{hunger:50,clean:80},gear:{},out:id<=8,...o});
const save={coins:100,rider:{shirt:'#fff',body:'f'},ridingHorseId:1,companion:null,horses:Array.from({length:22},(_,i)=>H(i+1))};
const R=ranchOf(save);R.rebuildAll();
assert.equal(R.herd().length,7);assert.equal(R.barn().length,6);assert.equal(R.built.length,14);assert.equal(R.riders(),1);
const where=()=>[...R.herd().map(a=>[a.of,a.parts.group.uuid,a.pos.x,a.pos.z]),...R.barn().map(a=>[a.of,a.parts.group.uuid,a.parts.group.position.z])].join('|');
const mesh=R.env.player.mesh,rider=R.env.player.rider,there=where();
// a carrot, a feeding, a key door, a prize: nobody is built, nobody moves, everybody still hears about it
for(const [name,g] of Object.entries({carrot:s=>{s.coins-=5;s.items={carrot:1};},feeding:s=>{for(const h of s.horses){h.needs={hunger:99,clean:10};h.bond+=2;h.xp+=6;h.level=2;h.stats={speed:4};h.sxp={speed:1};}},door:s=>{s.keys=0;s.tack=[{id:'g1',slot:'saddle'}];},prize:s=>{s.gems=9;},first:s=>{for(const h of s.horses){h.mark2=null;h.trait=null;h.traits=['x'];h.sex='f';h.pers='bold';}}})){
 assert.deepEqual(R.step(g),[],name+' built a horse again');assert.deepEqual(R.gone,[],name);assert.equal(where(),there,name+' moved a horse');
 assert.equal(R.env.player.mesh,mesh,name);assert.equal(R.env.player.rider,rider,name);assert.ok(['coat','attachTack','rebuild'].every(e=>R.events.includes(e)),name+': the packages hear of it');
 assert.ok(!R.events.includes('save'),name+' wrote the save for nothing');
}
assert.equal(R.herd()[0].idx,1);assert.equal(R.horses()[1].needs.hunger,99,'the horse that stayed belongs to the fresh stable');
// a saddle moves with the tack, not with the body
assert.deepEqual(R.step(s=>{s.horses[2].gear={saddle:'g1'};s.horses[0].gear={saddle:'g2'};}),[]);
// another coat: that one, at once, and only that one
assert.deepEqual(R.step(s=>{s.horses[3].colors.body='#aa5500';}),[4]);assert.deepEqual(R.gone,[4]);
assert.deepEqual(R.step(s=>{s.horses[10].tailCol='#123456';}),[11]);
assert.deepEqual(R.step(s=>{s.horses[0].colors.body='#aa5500';}),[1]);assert.notEqual(R.env.player.mesh,mesh);assert.equal(R.riders(),1);
assert.equal(R.env.player.rider,rider,'she herself did not change');assert.equal(rider.g.parent,R.env.player.mesh,'she sits on the new one');
assert.deepEqual(R.step(s=>{s.horses[4].somethingNew=1;}),[5],'a field nobody knows builds that one horse again');
// an exchange of numbers is no exchange of horses: a sold one goes, the others stay under their new number
let ids=R.herd().map(a=>a.of);
assert.deepEqual(R.step(s=>{s.horses.splice(1,1);}),[],'selling builds nobody');assert.deepEqual(R.gone,[2]);
assert.deepEqual(R.herd().map(a=>a.of),ids.filter(i=>i!==2));for(const a of [...R.herd(),...R.barn()])assert.equal(R.horses()[a.idx].id,a.of);
// a new one is added
assert.deepEqual(R.step(s=>{s.horses.push(H(40,{out:true}));}),[40]);assert.deepEqual(R.gone,[]);
// out to grass and back into the barn: it walks, and the row moves up
const nine=R.barn().find(b=>b.of===9).parts.group;
assert.deepEqual(R.step(s=>{s.horses.find(h=>h.id===40).out=false;s.horses.find(h=>h.id===9).out=true;}),[15],'only the horse that gets the free stall is new in the world');
assert.equal(R.herd().find(a=>a.of===9).parts.group,nine);assert.deepEqual(R.barn().map(b=>b.of),[10,11,12,13,14,15]);assert.deepEqual(R.barn().map(b=>Math.round((b.parts.group.position.z+31.5)/3.3)),[0,1,2,3,4,5]);
R.step(s=>{s.horses.find(h=>h.id===9).out=false;});assert.equal(R.barn()[0].parts.group,nine);assert.equal(nine.children.filter(o=>o.isSprite).length,0,'its plate hangs over the stall, not over its back');assert.deepEqual(R.gone,[15]);
// a foal taken along comes to her side, and goes back
R.edit(s=>{s.horses.push(H(50,{foal:true,out:false}));});R.step();
assert.deepEqual(R.step(s=>{s.companion=50;}),[50]);{const f=R.herd().find(a=>a.of===50);assert.ok(Math.hypot(f.pos.x-5,f.pos.z-5)<5);f.pos.set(60,0,60);assert.deepEqual(R.step(s=>{s.coins=1;}),[]);assert.equal(R.herd().find(a=>a.of===50),f);assert.equal(f.pos.x,60,'a purchase does not call the foal');}
assert.deepEqual(R.step(s=>{s.companion=null;}),[]);assert.deepEqual(R.gone,[50]);
// three at her side, one of them from the row of stalls and two that stood nowhere; the ones that stay behind again are not made anew
assert.deepEqual(R.step(s=>{s.horses.push(H(51,{out:false}),H(52,{out:false}));s.companion=51;s.along=[52,R.barn()[0].of];}).sort((a,b)=>a-b),[15,51,52],'and the stall that has become free is given to the next horse');assert.equal(R.herd().filter(a=>a.along).length,3);assert.deepEqual(R.step(s=>{s.companion=52;delete s.along;}),[]);assert.equal(R.herd().filter(a=>a.along).length,1);R.step(s=>{s.companion=null;s.horses=s.horses.filter(h=>h.id<51);});
{const a=R.herd()[0];assert.deepEqual(R.step(s=>{s.companion=a.of;}),[]);assert.ok(Math.hypot(a.pos.x-5,a.pos.z-5)<5,'a horse from the field walks at her side');R.step(s=>{s.companion=null;});assert.equal(R.herd()[0],a);assert.ok(a.pos.x<=-37&&a.pos.x>=-106,'and is back in the field');}
// a new name: a new plate, the same horse
{const a=R.herd()[1],p=a.plate,n=R.nameSprites.length;assert.deepEqual(R.step(s=>{s.horses.find(h=>h.id===a.of).name='Clover';}),[]);assert.notEqual(a.plate,p);assert.equal(a.plate.text,'Clover');assert.equal(p.parent,null);assert.equal(R.nameSprites.length,n,'the old plate is forgotten');
 const b=R.barn()[2],q=b.plate;assert.deepEqual(R.step(s=>{s.horses.find(h=>h.id===b.of).name='Moss';}),[]);assert.notEqual(b.plate,q);assert.equal(b.plate.parent,R.plates()[2].parent);}
// she gets on another horse: that one becomes the ridden horse, the one before takes a place, everybody else stays
{const keep=new Map([...R.herd(),...R.barn()].map(a=>[a.of,a.parts.group])),i=R.herd()[2].idx,to=R.horses()[i].id;R.ride(i);
 assert.deepEqual(R.step(null,()=>R.rebuildAll()),[to,1]);assert.equal(R.env.player.of,to);assert.equal(R.env.player.rider,rider);assert.equal(rider.g.parent,R.env.player.mesh);assert.ok(!R.herd().some(a=>a.of===to));assert.ok(R.herd().some(a=>a.of===1));assert.equal(R.saved().ridingHorseId,to);
 for(const a of [...R.herd(),...R.barn()])if(a.of!==1)assert.equal(a.parts.group,keep.get(a.of));}
// clothes: straight on where the wardrobe can do it, another rider where it cannot, and always when it is asked for
{let on=0;R.setWardrobe({fitOf:s=>s.rider,applyRiderLook:(r,f)=>{if(f.body!=='f')return false;on++;return true;}});const n=R.riders(),id=R.env.player.of;
 assert.deepEqual(R.step(s=>{s.rider.shirt='#00f';}),[]);assert.equal(on,1);assert.equal(R.riders(),n);
 assert.deepEqual(R.step(s=>{s.coins=2;}),[]);assert.equal(on,1,'the same clothes are not put on again');
 assert.deepEqual(R.step(s=>{s.rider.body='m';}),[id]);assert.equal(R.riders(),n+1);
 assert.deepEqual(R.step(null,()=>R.reloadHorses('rider')),[id]);assert.equal(R.riders(),n+2);}
// the old way is still there
{const n=R.herd().length+R.barn().length;assert.equal(R.step(null,()=>R.reloadHorses(true)).length,n+1);}
// another home: the same horses in the other field and the other row
{Object.assign(R.env.PAST,{x1:66,x2:80,z1:0,z2:32});Object.assign(R.env.BARN_ROW,{x:82,z0:2,n:8,face:-1});R.resetBarn();const made=R.step(null,()=>R.reloadHorses());
 assert.equal(made.length,2,'two more stalls, two more horses');for(const a of R.herd())assert.ok(a.pos.x>=70&&a.pos.x<=76);for(const b of R.barn())assert.ok(Math.abs(b.parts.group.position.x-82)<1);for(const p of R.plates())assert.ok(p.parent.parent===R.scene);}
// nothing is left behind in the world
{const groups=R.scene.children.length,plates=R.nameSprites.length;for(let i=0;i<5;i++)R.reloadHorses(true);assert.equal(R.scene.children.length,groups);assert.equal(R.nameSprites.length,plates);}

/* ---- posts and land stalls (assets/features/ranch.js) ---- */
{const scene=new THREE.Scene(),built=[],gone=[];let s={horses:[]};
 const R2={BARN_ROW:{n:6},decorObjs:[{d:{id:'p1',t:'post',x:3,z:4,ry:0}}],horseScale:()=>1,barnHorses:()=>[],takeAway:b=>{gone.push(b.of);b.parts.group.removeFromParent();},plateFor:(b,n)=>{if(b.name===n)return b.plate;b.plate?.removeFromParent();b.name=n;return b.plate=new THREE.Sprite();}};
 const env={THREE,scene,R:R2,H:{rideIdx:()=>0,get myHorses(){return s.horses;},makeHorse:c=>{built.push(c.seed);return {group:new THREE.Group()};}},S:{fresh:()=>s},W:{groundH:()=>0},landStallSpots:()=>[{x:1,z:1,ry:0},{x:2,z:2,ry:0}],rebuildStallThings(){},marked,stillLooks};
 const src=cut(ranch,' let standing=[];',' function rebuildStallThings(){');
 const api=new Function(...Object.keys(env),src+'return {rebuildStanding,standing:()=>standing};')(...Object.values(env));
 const step=g=>{built.length=gone.length=0;g?.();api.rebuildStanding();return built.slice();};
 s.horses=Array.from({length:10},(_,i)=>H(i+1,{out:false}));s.horses[1].hitch='p1';
 assert.deepEqual(step(),[2,9,10]);assert.deepEqual(step(()=>{s=clone(s);s.horses[1].needs.hunger=1;s.horses[1].gear={saddle:'x'};}),[]);
 assert.deepEqual(step(()=>{s.horses[1].colors.body='#fefefe';}),[2]);assert.deepEqual(gone,[2]);
 assert.deepEqual(step(()=>{s.horses[9].name='Nut';}),[]);assert.equal(api.standing().find(b=>b.of===10).name,'Nut');
 assert.deepEqual(step(()=>{s.horses[1].hitch=null;}),[8],'the post is empty: number 2 is in the row, number 8 gets the land stall');assert.deepEqual(gone,[2,10]);
}
/* ---- the ways that ask for the rider to be made again ---- */
assert.equal((read('assets/features/tack-wardrobe.js').match(/reloadHorses\('rider'\)/g)||[]).length,2);assert.equal((read('assets/features/seasons.js').match(/reloadHorses\('rider'\)/g)||[]).length,2);
console.log('keep horses: what did not change stays, what changed is made again');
