// Files that the start asks for one after the other, late, each time with a wait for the line. On a first visit they
// are fetched into the browser's cache as soon as the world block is done, beside the big files; the code that needs
// them finds them there. The addresses must be exactly those the code uses (tools/test-early-files.mjs).
import {packedAddress} from './packed-models.mjs';
import {firstSky} from './sky-days.mjs?v=1';
import {smallMemory} from './small-memory.mjs?v=light-1';
// Big models are asked for in their packed form, as GLTFLoader does.
const sent=f=>packedAddress(f)||f;
export const EARLY_FILES=[
 './assets/models/world/realism/island_tree_01_medium.glb?v=island-medium-canopy-1',
 './assets/models/world/ochre-arch-model5.bin?v=3458e896c0b8a90f4b31874f2b3f39cc327d8abf235665baf7e30101ba940b83',
 './assets/models/world/namaqualand_boulder_03.glb',
 './assets/models/world/realism/deadwood-lods.json?v=weathered-deadwood-1',
 './assets/models/world/realism/ground-stone.json',
 './assets/textures/landmarks/bark_brown_02_diff.webp',
 './assets/textures/landmarks/bark_brown_02_nor_gl.webp',
 './assets/textures/landmarks/bark_brown_02_rough.webp',
 './assets/models/world/shrub_03.glb',
 './assets/models/world/shrub_04.glb',
 './assets/models/world/fern_02.glb',
 './assets/models/world/gardens/periwinkle_plant.glb',
 './assets/models/world/grass_medium_02.glb',
 './assets/models/world/grass_medium_02_specimens.glb',
];
// A returning player has them on this computer already: sw.js answers, nothing to hurry.
export async function askEarly({files=EARLY_FILES,get=globalThis.fetch,kept=!!globalThis.navigator?.serviceWorker?.controller}={}){
 if(kept||!get)return 0;let n=0;
 await Promise.all(files.map(async f=>{try{const r=await get(sent(f),{priority:'low'});if(r.ok){await r.arrayBuffer();n++;}}catch{}}));
 return n;
}

// Building the world keeps the page busy for seconds, and nothing could be asked for in that time: the line stood
// still. So on a first visit a worker, which is not kept busy, fetches the files the start needs next, in the order in
// which they will be needed. The page then finds them in the browser's cache, or joins the fetch that is under way.
const M='./assets/models/',T='./assets/textures/',W=M+'world/realism/',P=M+'rider/',each=(before,names,after='')=>names.split(' ').map(n=>before+n+after);
export const AHEAD_VIEWS=W+'tree-impostors.json?v=crown-leaf-1';
// The rider comes before everything else and has the line to herself: a new player dresses her while the ranch is built.
export const RIDER_FILES=[
 ...each(P,'rider-f rider-hair rider-anims stylized-f-head portrait99-f connected/body-f connected/neck-guide-f connected/contact-neck-f','.glb?v=character-polish-20261009'),
 P+'rain-f.glb?v=rain-character110-20261023',
 ...each(P+'connected/','cloth-f mask-f pants-f pants-mask boots-f cotton76-f garment99-f breeches99-f','.bin?v=packed-1'),
 P+'rain-surface112.bin?v=rain-surface112-1',P+'rain-strands112.bin?v=rain-strands112-1',P+'rain-layers112.bin?v=rain-layers112-2',
];
export const AHEAD_FILES=[
 ...RIDER_FILES,
 // her horse
 M+'akhal/akhal-proud.glb?build=7',M+'akhal/motion.bin?build=4',M+'akhal/breeds/bay-sporthorse.bin?build=1',
 // the ground
 ...each(T+'ground/','ground_albedo ground_relief','.webp'),...each(T+'pasture/','grass_diff grass_nor_gl grass_arm','.webp'),T+'dry-ground/sandy_gravel_02_diff_1k.jpg',T+'dry-ground/sandy_gravel_02_surface.webp',
 ...each(T+'pastoral/','arena_albedo arena_normal','.jpg'),
 ...each(T,'canyon/cliff_side_diff canyon/cliff_side_nor_gl falls/mountain_rock_diff falls/mountain_rock_nor_gl village-paving/patterned_cobblestone_diff village-paving/patterned_cobblestone_nor_gl scanned/pine_sapling_small_bark_diff scanned/pine_sapling_small_bark_nor_gl','.webp'),
 ...each(T+'realism/','siding_albedo.jpg siding_normal.jpg foliage_branch_rgba.webp foliage_needle_rgba.webp'),
 ...EARLY_FILES,
 // the trees and stones, the sky
 ...each(W,'tree_small_02 pine_tree_01 island_tree_01 fir_sapling_medium jacaranda_tree','.glb'),W+'upright_broadleaf_01.glb?v=full-crown-3',T+firstSky(!!smallMemory()),
 ...each(W,'pine_sapling_small rock_moss_set_01 dead_tree_trunk_02 rock_face_02 namaqualand_cliff_02','.glb'),...each(M+'world/undergrowth/','fern_02 shrub_03','.glb'),...each(M+'world/hedge/','hedge_shoots_diff hedge_shoots_light','.webp'),M+'world/builder/wild_rooibos_bush.glb',M+'oasis/next_spring_palm.glb',
];
function runner(){
 const queue=[],AT_ONCE=6;let busy=0,stopped=false,first=0,begun=0,ended=0; // nothing else begins before the `first` files are here
 const next=()=>{while(!stopped&&busy<AT_ONCE&&queue.length&&(begun<first||ended>=first)){const f=queue.shift();busy++;begun++;take(f).catch(()=>{}).then(()=>{busy--;ended++;next();if(!busy&&!queue.length)close();});}if(stopped&&!busy)close();};
 // Read and let go at once: the bytes shall lie in the browser's cache, not in memory.
 async function take(f){const r=await fetch(f,{priority:'low'});if(!r.ok||!r.body)return;const b=r.body.getReader();while(!(await b.read()).done);}
 onmessage=async e=>{
  if(e.data.stop){stopped=true;next();return;}
  first=e.data.first||0;queue.push(...e.data.files);next();
  try{const base=e.data.views,list=await(await fetch(base)).json();for(const t of list.trees)for(const v of [t.views,t.normals])queue.push(new URL(v.file+'?v='+v.sha256,base).href);next();}catch{}
 };
}
let ahead=null;
export function fetchAhead({files=AHEAD_FILES,views=AHEAD_VIEWS,kept=!!globalThis.navigator?.serviceWorker?.controller,base=globalThis.location?.href,make=null}={}){
 if(ahead||kept||!/^https?:/.test(base||''))return false;
 try{
  if(make)ahead=make();else{const url=URL.createObjectURL(new Blob(['('+runner+')()'],{type:'text/javascript'}));ahead=new Worker(url);URL.revokeObjectURL(url);}
  ahead.onerror=()=>{};ahead.postMessage({first:files===AHEAD_FILES?RIDER_FILES.length:0,files:files.map(f=>new URL(sent(f),base).href),views:new URL(views,base).href});return true;
 }catch{ahead=null;return false;}
}
// Chrome joins two requests for one file, Safari fetches it twice: there the worker begins nothing new once the page asks for itself.
export function pageAsks({agent=globalThis.navigator?.userAgent||''}={}){if(ahead&&!/Chrom(e|ium)\//.test(agent))ahead.postMessage({stop:true});}
