/* The player's horses for the stall menu: the game's own rigs, coats, manes and tack, standing at ease. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createBreedLibrary} from '../breed-models.js?v=horse-surface-1';
import {initGameHero,tickGameHero,finishNativeHorseGrooms} from '../game-hero-horse.js?v=horse-realism-20261020a-native-riding-locks-1-fast1';
import {createTackCollection} from '../tack-collection-models.js?v=horse-surface-1';
import {TACK_SLOTS,getTackPiece} from '../tack-collection.mjs?v=native-tack-optional-20261007';
import {configureNativeCustomization} from '../native-horse-customization.js?v=horse-surface-1';
import {registerRosterPreviews} from '../features/horse-roster.js?v=wild-bond-1-loon-lake-4';
import {registerClubHorsePreviews} from '../features/clubs-boards.js?v=native-tack-fit-1';
import {registerMarketHorsePreviews} from '../features/market-summon-keys-pets.js?v=native-tack-fit-1';
import {registerNewBreedPreviews} from '../features/new-breeds.js?v=native-tack-fit-1';
import {EXPANSION_HORSE_BREEDS} from '../expansion-horses.js?v=horses-expansion-1';
import {registerExpansionHorseCoats} from '../expansion-horse-coats.js?v=horses-expansion-1';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/* the coats of the game's first breeds (the later ones bring their own row with them) */
const BASE=[['bay-sporthorse','Bay sporthorse','Common','#765035','#221b16',{hero:true}],['bay','Quarter Horse','Common','#8a5a2b','#332214',{mark:'points',markCol:'#241a12'}],['chestnut','Shetland Pony','Common','#9c4f23','#6e3617',{mark:'roan',markCol:'#e8dcc8'}],['palomino','Palomino Mustang','Uncommon','#d9a85c','#f4e6c5',{mark:'sooty'}],['haflinger','Haflinger','Uncommon','#c98643','#f7ecd4',{mark:'dapple'}],['grey','Dapple Grey Andalusian','Uncommon','#b9bec6','#787f8a',{mark:'dapple'}],['black','Friesian','Rare','#26262e','#101015',{mark:'sooty'}],['pinto','Paint Horse','Rare','#7d4f24','#3a2a1a',{mark:'pinto',markCol:'#f4efe4'}],['appaloosa','Appaloosa','Rare','#8a6a4a','#4a3a2a',{mark:'appaloosa',markCol:'#f2ece0'}],['sunset','Sunset Arabian','Epic','#c96a4f','#ffd166',{mark:'dapple'}],['iceland','Icelandic Horse','Common','#6a4a32','#d8c49a',{mark:'roan',markCol:'#e6d8c0'}],['welsh','Welsh Mountain Pony','Common','#8d6742','#efe3c8',{mark:'dapple'}],['stock','Australian Stock Horse','Uncommon','#9a6a3a','#4a3020',{mark:'roan',markCol:'#e2d6c2'}],['fjord','Norwegian Fjord','Uncommon','#c2a06a','#3a3428',{mark:'dun',markCol:'#3a3024'}],['morgan','Morgan','Uncommon','#5a3a24','#2a1a12',{mark:'sooty'}],['thoro','Thoroughbred','Rare','#7a4a28','#2a1c12',{mark:'points',markCol:'#20160f'}],['knab','Knabstrupper','Rare','#8a7a68','#5a5048',{mark:'leopard',markCol:'#f2ede2'}],['vanner','Gypsy Vanner','Rare','#4a3a30','#f0e6d2',{mark:'pinto',markCol:'#f4efe2'}],['marwari','Marwari','Rare','#8a5a3a','#3a2418',{mark:'pinto',markCol:'#efe6d6'}],['lipiz','Lipizzaner','Epic','#efece4','#e0ddd4',{mark:'dapple'}],['sport','Friesian Sporthorse','Epic','#2a2a30','#14141a',{mark:'sooty'}],['akhal','Akhal-Teke','Epic','#c9a24a','#e8d79a',{mark:'metal',markCol:'#fff2c0'}],['percheron','Percheron','Draft','#a8adb4','#6a6f78',{mark:'dapple'}],
 ['aether','Aether Friesian','Mythic','#1a1a2e','#b79dff',{coat:'galaxy',glow:true,ability:'swift',size:1.06}],
 ['sunspear','Sunspear Arabian','Mythic','#3a1410','#ffb04a',{coat:'fire',glow:true,ability:'swift',size:0.98}],
 ['meadowlight','Meadowlight Quarter Horse','Mythic','#143038','#7df0c4',{coat:'aurora',glow:true,ability:'leap',size:1.00}],
 ['tempest','Tempest Clydesdale','Mythic','#241830','#a07ce0',{coat:'shadow',glow:true,ability:'leap',size:1.12}],
 ['eclipse','Eclipse Thoroughbred','Mythic','#0c0b12','#ffb44a',{coat:'eclipse',glow:true,ability:'swift',size:1.05}],
 ['glacier','Glacier Percheron','Mythic','#cfe9f6','#8fd0ec',{coat:'ice',glow:true,ability:'leap',size:1.14}],
 ['unicorn','Unicorn','Legendary','#f6f3ff','#cdb4f9',{horn:true,rainbow:true}],
 ['pegasus','Pegasus','Legendary','#f2f5fb','#dfe7f4',{wings:true,ability:'fly',size:1.14}],
 ['celestial','Celestial Unicorn','Mythic','#2a2350','#b79dff',{horn:true,coat:'galaxy',glow:true,ability:'glow'}],
 ['ember','Ember Runner','Mythic','#3a1410','#ff8a3a',{coat:'fire',glow:true,ability:'swift'}],
 ['frost','Frost Stallion','Mythic','#cfe9f6','#8fd0ec',{coat:'ice',ability:'leap'}],
 ['aurora','Aurora Pegasus','Mythic','#143038','#7df0c4',{wings:true,coat:'aurora',glow:true,ability:'fly'}],
 ['phoenix','Phoenix Steed','Mythic','#3a1208','#ff9a4a',{wings:true,coat:'fire',glow:true,ability:'fly'}],
 ['frostdrake','Frostwing Dragon','Dragon','#cfe9f6','#8fd0ec',{wings:true,dragon:true,coat:'ice',glow:true,ability:'fly'}],
 ['emberdrake','Emberflight Dragon','Dragon','#3a1410','#ff8a3a',{wings:true,dragon:true,coat:'fire',glow:true,ability:'fly'}],
 ['amethyst','Amethyst Dragon','Dragon','#2a2350','#b79dff',{wings:true,dragon:true,coat:'galaxy',glow:true,ability:'fly'}],
 ['stormdrake','Storm Dragon','Dragon','#241830','#a07ce0',{wings:true,dragon:true,coat:'shadow',glow:true,ability:'fly'}],
 ['verdant','Verdant Dragon','Dragon','#143038','#7df0c4',{wings:true,dragon:true,coat:'aurora',glow:true,ability:'fly'}],
 ['shadowmare','Shadow Mare','Mythic','#241830','#a07ce0',{coat:'shadow',glow:true,ability:'swift'}],
 ['kestrel','Silver Kestrel','Legendary','#c9ced6','#eef2f7',{story:true,coat:'moonlit',glow:true}],
 ['shire','Shire','Draft','#3a3530','#1d1a17',{mark:'roan',markCol:'#ded4c4',size:1.16}],
 ['clyde','Clydesdale','Draft','#7a4526','#2e2018',{mark:'pinto',markCol:'#f0e8d8',size:1.12}]].map(([k,n,q,c,m,o])=>[k,n,q,0,0,c,m,o]);
/* Shown when this browser has no saved game yet (names and numbers are samples, the horses are real). */
export const SAMPLE=[
 {id:1,name:'Bramble',breed:'bay-sporthorse',kind:'Bay sporthorse',rarity:'Common',stars:2,level:2,hearts:4,bond:'Partner',where:'With you',gearIds:{saddle:'tc_classicwestern_saddle',pad:'tc_classicwestern_pad',bridle:'tc_classicwestern_bridle'}},
 {id:2,name:'Pearl',breed:'grey',kind:'Dapple Grey Andalusian',rarity:'Uncommon',stars:3,level:4,hearts:3,bond:'Companion',where:'In the barn',gear:null},
 {id:3,name:'Maple',breed:'thoro',kind:'Thoroughbred',rarity:'Rare',stars:4,level:5,hearts:4,bond:'Partner',where:'In the barn',gear:null},
 {id:4,name:'Domino',breed:'pinto',kind:'Paint Horse',rarity:'Rare',stars:4,level:6,hearts:5,bond:'Heart-bonded',where:'In the barn',gear:null},
];
const BOND=['Stranger','Acquaintance','Companion','Partner','Kindred','Heart-bonded'];
/* Reads the player's own horses, and only reads: this page never writes the saved game. */
export function readSave(rows){
 try{const s=JSON.parse(localStorage.getItem('starRanchFable_v1')),H=(s&&s.horses||[]).filter(h=>h&&h.breed&&!h.egg);if(!H.length)return null;
  const i=Math.max(0,H.findIndex(h=>h.id===s.ridingHorseId)),list=[H[i],...H.filter((h,k)=>k!==i)];
  return {coins:s.coins,gems:s.gems,count:H.length,horses:list.map(h=>{const row=rows.get(h.breed),b=h.bond||0;return {id:h.id,name:h.name||'Your horse',breed:h.breed,kind:row?row[1]:'Horse',rarity:row?row[2]:'Common',stars:({Common:2,Uncommon:3,Rare:4,Epic:5,Mythic:5,Legendary:5}[row?row[2]:'']||3),level:h.level||1,hearts:Math.max(0,Math.min(5,Math.round(b/20))),bond:BOND[Math.min(5,Math.floor(b/20))],where:h.id===H[i].id?'With you':h.out?'In the pasture':'In the barn',saved:h,foal:!!h.foal,gearIds:h.gear?Object.fromEntries(TACK_SLOTS.map(k=>[k,(s.tack||[]).find(t=>t&&t.id===h.gear[k])?.catalogId])):null};})};
 }catch(e){return null;}
}

/* dragons have their own skeleton, with other bone names */
function highest(bones){let best=null,y=-1e9;const v=V(0,0,0);for(const b of Object.values(bones)){b.updateWorldMatrix(true,false);v.setFromMatrixPosition(b.matrixWorld);if(v.y>y){y=v.y;best=b;}}return best;}
export async function createStable(){
 const library=createBreedLibrary({THREE,GLTFLoader,clone});await library.manifestReady;
 registerExpansionHorseCoats();const rows=new Map([registerRosterPreviews,registerNewBreedPreviews,registerClubHorsePreviews,registerMarketHorsePreviews].flatMap(f=>f(library)||[]).map(r=>[r[0],r]));
 for(const r of BASE)if(!rows.has(r[0]))rows.set(r[0],r);
 for(const src of EXPANSION_HORSE_BREEDS){const row=[...src.slice(0,7),{...src[7]}];library.alias(row[0],row[7].body,row);rows.set(row[0],row);}
 const list=[];
 async function add(h,{tack=true}={}){
  const key=h.breed;const asset=await library.load(key);const rig=library.instantiate(asset);rig.modelKey=asset.key;
  const mount=new THREE.Group();mount.name='horse-'+h.name;mount.add(rig.scene);const row=rows.get(key),s=h.saved;
  if(row||s)try{configureNativeCustomization({THREE,rig,horse:s||{id:h.id,breed:key,colors:{body:row[5],mane:row[6]},mark:row[7]?.mark,markCol:row[7]?.markCol,coat:row[7]?.coat},defaults:row});}catch(e){console.warn('coat',key,e.message);}
  if(h.foal)mount.scale.setScalar(.65);
  initGameHero(THREE,rig);tickGameHero(rig,0,0);finishNativeHorseGrooms();
  const pieces={saddle:null,pad:null,bridle:null,shoes:null};if(h.gearIds)for(const k of TACK_SLOTS)if(h.gearIds[k])pieces[k]=getTackPiece(h.gearIds[k]);
  const kit=createTackCollection({THREE,rig,mount,equippedDesigns:Object.fromEntries(TACK_SLOTS.map(k=>[k,pieces[k]?.design||null]))});
  if(Object.values(pieces).some(Boolean))kit.apply(pieces);
  mount.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  const bones={};mount.traverse(o=>{if(o.isBone)bones[o.name]=o;});const find=re=>Object.keys(bones).filter(n=>re.test(n)).sort().map(n=>bones[n]);
  const neck=find(/^neck_0[1-5]_0\d\d$/),head=find(/^head/)[0]||find(/head/i)[0]||highest(bones);const actor={h,mount,rig,kit,neck,head,bones,look:{yaw:0,pitch:0,ty:0,tp:0,weight:1,bow:0},saved:[],phase:h.id*1.7,every:1,skip:0,acc:0};
  list.push(actor);return actor;
 }
 const q=new THREE.Quaternion(),pw=new THREE.Quaternion(),pi=new THREE.Quaternion(),right=V(0,0,0),a=V(0,0,0),b=V(0,0,0),up=V(0,1,0),d=new THREE.Quaternion();
 const W=[.10,.16,.20,.24,.30];
 function turn(bone,yaw,pitch,rightAxis){bone.parent.updateWorldMatrix(true,false);bone.parent.getWorldQuaternion(pw);d.setFromAxisAngle(up,yaw).multiply(q.setFromAxisAngle(rightAxis,pitch));pi.copy(pw).invert();bone.quaternion.premultiply(pi.multiply(d).multiply(pw));}
 /* The horse keeps the game's own idle; on top of it the neck and head turn toward what it is interested in. */
 function tick(act,dt,time,target){
  for(const [bone,k] of act.saved)bone.quaternion.copy(k);act.saved.length=0;
  tickGameHero(act.rig,0,dt);
  const L=act.look;if(act.neck.length&&act.head){for(const n of[...act.neck,act.head])act.saved.push([n,n.quaternion.clone()]);
   act.mount.updateWorldMatrix(true,false);const h=act.mount.rotation.y;
   if(target){act.head.updateWorldMatrix(true,false);a.setFromMatrixPosition(act.head.matrixWorld);b.copy(target).sub(a);let yaw=Math.atan2(b.x,b.z)-h;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));L.ty=Math.max(-1.25,Math.min(1.25,yaw))*L.weight;L.tp=Math.max(-.3,Math.min(.35,-Math.atan2(b.y,Math.hypot(b.x,b.z))))*.4;}
   const k=1-Math.exp(-dt*1.9);L.yaw+=(L.ty-L.yaw)*k;L.pitch+=(L.tp-L.pitch)*k;
   const sway=Math.sin(time*.43+act.phase)*.035+Math.sin(time*.91+act.phase*2)*.014,nod=Math.sin(time*.61+act.phase)*.022;
   right.set(Math.cos(h),0,-Math.sin(h));const list=act.neck.length===5?[...act.neck,act.head]:[];list.forEach((bn,i)=>turn(bn,(L.yaw+sway)*(i===5?.26:W[i]*.74),(L.pitch+nod)*(i===5?.3:W[i]*.7)+(L.bow||0)*(i<3?.36:i===3?-.1:i===4?-.25:-.62),right));}
  act.mount.updateMatrixWorld(true);
 }
 function update(dt,time,targetOf){for(const act of list){if(!act.mount.visible)continue;act.acc+=dt;if(act.every>1&&(act.skip=(act.skip+1)%act.every)!==0)continue;tick(act,Math.min(.1,act.acc),time,targetOf(act));act.acc=0;}
  finishNativeHorseGrooms();for(const act of list)if(act.mount.visible)act.kit.update(dt);}
 return {library,rows,add,list,update};
}
