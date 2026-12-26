import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {packedAddress} from '../../assets/packed-models.mjs';
import {isExcluded,unusedRules,namedExclusions} from '../scripts/asset-exclusions.mjs';
import {adaptScript,adaptPage,adaptGame,editedFiles,showsMoney,notForSale} from '../scripts/native-edition.mjs';

const source=file=>readFile(new URL('../../'+file,import.meta.url),'utf8');
const spec=JSON.parse(await readFile(new URL('../runtime-assets.json',import.meta.url),'utf8'));

test('every native edit still fits the current game source and leaves no price or store link',async()=>{
 for(const file of editedFiles){
  const before=await source(file),after=file.endsWith('.html')?adaptPage(file,before):adaptScript(file,before);
  assert.notEqual(after,before,file);assert.equal(showsMoney(after),null,file);
 }
 const game=await source('ranch3d.html');assert(!adaptGame(game).includes('Account passes and cloud saves'));
});
test('the phone edition never contacts the account service and has no store feature',async()=>{
 assert.match(adaptScript('assets/commerce-client.js',await source('assets/commerce-client.js')),/export const isStaticStore = true;/);
 assert.doesNotMatch(adaptScript('assets/features/commerce.js',await source('assets/features/commerce.js')),/fetch|refresh|shopTab|location/);
});
test('a moved anchor stops staging and names the file',()=>{
 assert.throws(()=>adaptScript('assets/commerce-client.js','export const other=1;'),/assets\/commerce-client\.js/);
 assert.equal(adaptScript('assets/unrelated.js','code'),'code');
});
test('price words are caught, ordinary words are not',()=>{
 for(const word of ['store.html?tab=tack','Stripe test checkout','$7.99 USD',"+' USD '+",'${price} USD</a>','draft price'])assert(showsMoney(word),word);
 for(const word of ['restore','localStorage','325 coins','usdz',"currency:'USD'",'Stripe shirt'])assert.equal(showsMoney(word),null,word);
});
test('exclusions match one folder only and never the files the game builds names for',()=>{
 const rules={excluded:[{reason:'old',paths:['assets/a/*.glb','assets/b/one.png']}]};
 assert(isExcluded(rules,'assets/a/x.glb'));assert(isExcluded(rules,'assets/b/one.png'));
 for(const file of ['assets/a/deeper/x.glb','assets/a/x.glb.json','assets/b/two.png','assets/aXx.glb'])assert(!isExcluded(rules,file),file);
 // A big model travels as its packed copy; that copy has to be there.
 assert(isExcluded(spec,'assets/models/akhal/akhal-proud.glb'));const copy=packedAddress('assets/models/akhal/akhal-proud.glb');assert(existsSync(new URL('../../'+copy,import.meta.url)));assert(!isExcluded(spec,copy));
 for(const file of ['assets/models/artist-breeds/manifest.json','assets/models/rider/outfit-peasant-m.glb','assets/models/rider/connected/breeches99-f.bin',
  'assets/models/akhal/motion.bin','assets/models/world/grass_medium_02_specimens.glb','assets/models/horse-imports/dragon-skin/elder-shape.bin','assets/models/horse-imports/european-dragon/game/european-dragon-2k-candidate.glb',
  'assets/textures/horse-hair/strand-atlas.png','assets/breed-thumbnails/elder-stormdrake.webp','assets/models/world/props/wooden_ladder.glb'])assert(!isExcluded(spec,file),file);
});
test('nothing that may not be sold is in the app',async()=>{
 for(const file of ['assets/models/native-roster/manifest.json','assets/models/horse-look/manifest.json','assets/models/horse-motions/white-western.glb','assets/models/horse-imports/wildmesh-white-western/game/native-candidate/review.html',
  'assets/models/horse-imports/black-dragon/game/black-dragon-native-2k-candidate.glb','assets/models/dragon-motions/black-dragon-motion.glb','assets/breed-thumbnails/black-dragon-native.webp','assets/models/rider_seat_textured.glb','assets/models/horse_showcase_rigged.glb',
  'assets/native-complete-gaits.js','assets/native-hoof-controls.mjs','assets/old-horse-profiles.mjs'])assert(isExcluded(spec,file),file);
 assert.deepEqual(spec.reviewFiles,[]);
 const profiles=adaptScript('assets/native-breed-profiles.js',await source('assets/native-breed-profiles.js'));
 assert.match(profiles,/export const USE_RESTRICTED_BLACK_DRAGON=false;/);assert.equal(notForSale(profiles),null);
 for(const word of ['WildMesh 3D','CC BY-NC 4.0','licenses/by-nc/4.0','3DHaupt'])assert.equal(notForSale('model by '+word),word==='licenses/by-nc/4.0'?'by-nc':word==='CC BY-NC 4.0'?'BY-NC':word==='WildMesh 3D'?'WildMesh':word);
 assert.equal(notForSale('CC BY 4.0 by Animal Animator'),null);
});
test('bad exclusion rules are refused',()=>{
 for(const excluded of [[{paths:['assets/a.png']}],[{reason:'x',paths:[]}],[{reason:'x',paths:['../a.png']}],[{reason:'x',paths:['assets/*']}],[{reason:'x',paths:['assets/**']}],[{reason:'x',paths:['ranch3d.html']}]])assert.throws(()=>isExcluded({excluded},'assets/a.png'),JSON.stringify(excluded));
 assert.equal(isExcluded({},'assets/a.png'),false);
 assert.deepEqual(unusedRules({excluded:[{reason:'x',paths:['assets/gone.png','assets/a.png']}]},['assets/a.png']),['assets/gone.png']);
});
test('code that names a left-out file is reported',()=>{
 assert.deepEqual(namedExclusions(['assets/a/horse.glb'],[['assets/x.js',"load('./a/horse.glb?v=2')"],['assets/y.js','seahorse.glb']]),['assets/x.js names assets/a/horse.glb']);
 // The same name in another folder is another file; a bare name counts only while no bundled file is called the same.
 assert.deepEqual(namedExclusions(['assets/a/list.json'],[['assets/x.js',"get('./b/list.json')"],['assets/y.js',"new URL('list.json',base)"]],['assets/b/list.json']),[]);
 assert.deepEqual(namedExclusions(['assets/a/list.json'],[['assets/x.js',"get('../a/list.json')"],['assets/y.js',"new URL('list.json',base)"]],['assets/b/other.json']),['assets/x.js names assets/a/list.json','assets/y.js names assets/a/list.json']);
});
