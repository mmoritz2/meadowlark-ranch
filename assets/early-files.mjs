// Files that the start asks for one after the other, late, each time with a wait for the line. On a first visit they
// are fetched into the browser's cache as soon as the world block is done, beside the big files; the code that needs
// them finds them there. The addresses must be exactly those the code uses (tools/test-early-files.mjs).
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
 await Promise.all(files.map(async f=>{try{const r=await get(f,{priority:'low'});if(r.ok){await r.arrayBuffer();n++;}}catch{}}));
 return n;
}
