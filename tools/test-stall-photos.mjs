// Behind the main menu stands a photograph of the stall until the living picture is ready. It must show a horse of your own
// breed: a unicorn has its horn there too. (tools/stall-photos/ takes the photographs.)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync,statSync,readdirSync} from 'node:fs';
import {PHOTO_BREEDS,photoFor,photoShape,nearest} from '../assets/menu-stall/photos.mjs';
import {DRAGON_HORSE_KEYS} from '../assets/dragon-horse-switch.js';import {DRAGON_VARIANTS} from '../assets/dragon-roster.js';
const at=p=>new URL('../assets/menu-stall/'+p,import.meta.url),HERE='../assets/';
const big=new Set([...Object.keys(DRAGON_VARIANTS).filter(k=>!DRAGON_HORSE_KEYS.includes(k)),'black-dragon-native','european-dragon']);
const breeds=JSON.parse(readFileSync(new URL(HERE+'breed-thumbnails/index.json',import.meta.url),'utf8')).filter(k=>k!=='artist-study'&&!big.has(k));
test('every breed that fits into the stall has its photographs, in both shapes and small enough for a phone',()=>{
 const none=breeds.filter(k=>!PHOTO_BREEDS.has(k));assert.deepEqual(none,[],'no photograph: '+none);
 let sum=0;for(const s of['wide','phone'])for(const k of[...PHOTO_BREEDS,'empty']){const f=at('photos/'+s+'/'+k+'.webp');assert.ok(existsSync(f),s+'/'+k);const n=statSync(f).size;sum+=n;assert.ok(n>20000&&n<190000,s+'/'+k+' '+n);}
 for(const s of['wide','phone'])for(const f of readdirSync(at('photos/'+s)))assert.ok(f==='empty.webp'||PHOTO_BREEDS.has(f.replace('.webp','')),'nobody asks for '+f);
 assert.ok(sum<26e6,'all together '+sum);});
test('your own breed, in the shape of your screen',()=>{
 assert.match(photoFor({breed:'unicorn',horn:true},956,440),/^photos\/phone\/unicorn\.webp\?v=/);assert.match(photoFor({breed:'unicorn'},1440,900),/^photos\/wide\/unicorn\.webp/);
 assert.match(photoFor({breed:'emberdrake',dragon:true},1440,900),/wide\/emberdrake/);
 assert.match(photoFor({breed:'amethyst',dragon:true},1440,900),/wide\/empty/);assert.match(photoFor(null,844,390),/phone\/empty/);assert.match(photoFor({breed:'bay',egg:true},844,390),/phone\/empty/);
 assert.match(photoFor({breed:'a-breed-of-tomorrow',colors:{body:'#101010'}},844,390),/phone\/black/);assert.match(photoFor({breed:'x'},844,390),/phone\/bay/);for(const c of['#7a4a2a','#a5562a','#1d1a19','#c3c3c2','#d3a25c'])assert.ok(PHOTO_BREEDS.has(nearest(c)));assert.equal(photoShape(390,844),'wide');});
test('the camera of the stall and the photograph agree on what a phone is',()=>{
 const stage=readFileSync(at('stage.mjs'),'utf8');assert.ok(stage.includes("innerHeight<=500&&innerWidth>innerHeight?'phone'"));});
