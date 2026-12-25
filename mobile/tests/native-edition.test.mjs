import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {isExcluded,unusedRules,namedExclusions} from '../scripts/asset-exclusions.mjs';
import {adaptScript,adaptPage,adaptGame,editedFiles,showsMoney} from '../scripts/native-edition.mjs';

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
 for(const file of ['assets/models/artist-breeds/manifest.json','assets/models/rider/outfit-peasant-m.glb','assets/models/rider/connected/breeches99-f.json',
  'assets/models/horse-motions/white-western.glb','assets/models/horse-motions/bay-western.glb','assets/models/horse-motions/bay-sporthorse-native.glb',
  'assets/textures/horse-hair/strand-atlas.png','assets/models/haybale_textured.glb','assets/models/world/props/wooden_ladder.glb'])assert(!isExcluded(spec,file),file);
});
test('bad exclusion rules are refused',()=>{
 for(const excluded of [[{paths:['assets/a.png']}],[{reason:'x',paths:[]}],[{reason:'x',paths:['../a.png']}],[{reason:'x',paths:['assets/*']}],[{reason:'x',paths:['assets/**']}],[{reason:'x',paths:['ranch3d.html']}]])assert.throws(()=>isExcluded({excluded},'assets/a.png'),JSON.stringify(excluded));
 assert.equal(isExcluded({},'assets/a.png'),false);
 assert.deepEqual(unusedRules({excluded:[{reason:'x',paths:['assets/gone.png','assets/a.png']}]},['assets/a.png']),['assets/gone.png']);
});
test('code that names a left-out file is reported',()=>{
 assert.deepEqual(namedExclusions(['assets/a/horse.glb'],[['assets/x.js',"load('./a/horse.glb?v=2')"],['assets/y.js','seahorse.glb']]),['assets/x.js names assets/a/horse.glb']);
});
