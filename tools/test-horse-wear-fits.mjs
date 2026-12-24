/* Horse wear is only sold for a body it is drawn on. The rule itself (unfit in mastery-style.js) runs here against the
   real body list. The free Black Dragon and European Dragon carry no dragon mark in the breed list, and once took
   coins for rugs and bells nobody ever saw. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {NATIVE_BREED_PROFILES} from '../assets/native-breed-profiles.js';
import {NATIVE_MODEL_CHOICES} from '../assets/features/native-horses.js';
import {DRAGON_VARIANTS,dragonProfile} from '../assets/dragon-roster.js';
import {BOUTIQUE} from '../assets/boutique-catalog.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),src=read('assets/features/mastery-style.js');
const body=src.match(/ function unfit\(h,slot\)\{.*\}\n/)[0],slots=[...new Set(BOUTIQUE.filter(i=>i.kind==='horse').map(i=>i.slot))];
const rows={verdant:['verdant','Verdant Dragon','Epic',0,0,'#276e61','#94b99b',{dragon:true,coat:'aurora'}]};
const profile=k=>NATIVE_BREED_PROFILES[k]||(DRAGON_VARIANTS[k]?dragonProfile(NATIVE_BREED_PROFILES,k,rows[k]):null);
const unfit=new Function('G','breedRow',body+'return unfit;')({horse:{breedModels:{profile}}},k=>rows[k]);
test('every slot of the shelf is refused on a dragon with a body of its own',()=>{
 assert(slots.length>=8,slots.join());
 for(const k of Object.keys(NATIVE_MODEL_CHOICES))for(const slot of slots){const no=unfit({breed:k},slot);
  if(NATIVE_BREED_PROFILES[k].nativeDragon)assert.equal(no,'a dragon cannot wear this',k+' '+slot);else assert.equal(no,'',k+' '+slot);}
 assert(NATIVE_BREED_PROFILES['black-dragon-native'].nativeDragon&&NATIVE_BREED_PROFILES['european-dragon'].nativeDragon);
});
test('a dragon with the body of a horse wears all but mane and tail; no horse and unknown horses are not refused',()=>{
 const horseShaped=!!profile('verdant').dragonLook;
 for(const slot of slots)assert.equal(!!unfit({breed:'verdant',dragon:true},slot),!horseShaped||slot==='mane'||slot==='tail',slot);
 assert.equal(unfit(null,'neck'),'');assert.equal(unfit({breed:'not-in-any-list'},'neck'),'');
});
test('buying asks the same rule as the shelf',()=>{
 assert.match(src,/const no=def\.boutique&&unfit\(h,def\.slot\)/);assert.match(read('assets/features/boutique.js'),/G\.mastery\.unfit\(G\.horse\.ridden\(\),i\.slot\)/);
});
