/* The stripes of a zorse and the winter fur of a Yakutian horse belong to the breed: they stay under every colour a horse of that breed can have. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {proudLook} from '../assets/akhal-looks.js';
import {BREED_KINDS} from '../assets/akhal-breeds.js';
import {laidOver} from '../assets/akhal-coats.js';
import {EXPANSION_HORSE_BREEDS as EXPANSION_HORSES,EXPANSION_HORSE_DETAILS} from '../assets/expansion-horses.js';

const look=(key,horse)=>proudLook({THREE,key,profile:{proud:{shape:key,...BREED_KINDS[key]}},row:EXPANSION_HORSES.find(r=>r[0]===key),horse:horse&&{id:1,...horse}});
const KEPT=Object.keys(BREED_KINDS).filter(k=>BREED_KINDS[k].keep);

test("the zebra, the zorse, the two donkeys, the Yakutian horse and the ten with a bird's or a butterfly's dress keep what makes them what they are",()=>assert.deepEqual(KEPT.sort(),['barnowl','donkey','goldfinch','jaywing','kingfisher','lunamoth','monarch','morpho','peacockeye','poitou','swallow','swallowtail','yakut','zebra','zorse']));

test('every coat of theirs, every dye and every foal colour is laid over their own picture',()=>{
 for(const key of KEPT){
  const coats=EXPANSION_HORSE_DETAILS[key].coats.map(([, ,body,mane,mark,markCol])=>({colors:{body,mane},mark,markCol}));
  for(const body of ['#8c5d2c','#2a2a30','#ff7ab8','#5aa0ff','#f2f5fb'])coats.push({colors:{body,mane:'#3f2b1a'},mark:'points'});
  for(const horse of [null,...coats]){const l=look(key,horse);assert.equal(l.paint,'breed:'+key);assert.equal(l.dye,null);assert(l.tint.every(v=>v>0&&v<=6),key+' '+JSON.stringify(horse));assert(l.hair.root.every(Number.isFinite));}
 }
});

test('its own colour is shown as it was painted, and markings can still be laid on top',()=>{
 for(const key of KEPT){
  const row=EXPANSION_HORSES.find(r=>r[0]===key);assert.deepEqual(look(key,null).tint,[1,1,1]);
  assert.equal(look(key,{colors:{body:row[5],mane:row[6]},mark:'none'}).mark,0);
  assert.notEqual(look(key,{colors:{body:row[5],mane:row[6]},mark:'pinto',markCol:'#f7f1e4'}).mark,0,'a pinto one has stripes and patches');
 }
});

test('a brown gets the green that real browns have, a dye stays the dye',()=>{
 const own='#a47d58',copper=laidOver(own,'#94552f'),pink=laidOver(own,'#ff3a8a');
 assert(copper[1]/copper[0]>.8,'no red horse '+copper);assert(pink[1]<pink[0]*.5);
});

test('breeds without such a pattern still share the painted natural coats',()=>{
 assert.equal(look('criollo',{colors:{body:'#7d7a70',mane:'#23201e'},mark:'dun',markCol:'#23201e'}).paint,'coat:grulla');
 assert.equal(look('boulonnais',null).paint,'breed:boulonnais');
});
test('a breed that is redder than a brown horse stays red in every horse that is born or bought',()=>{
 for(const [own,rolled] of [['#a24d1f','#9f461d'],['#a24d1f','#a5522a'],['#853021','#7f2f22'],['#a07650','#9b6d4f'],['#cda95f','#cba55b']])
  for(const v of laidOver(own,rolled))assert.ok(v>.72&&v<1.7,`${own} rolled as ${rolled}: ${laidOver(own,rolled)}`);
 assert.deepEqual(laidOver('#a24d1f','#a24d1f'),[1,1,1]);
});

test('the stripes of the zebra go on into its mane: about half of it dark, half pale, and nobody else has such hair',async()=>{
 const fs=await import('node:fs'),dir=new URL('../assets/models/akhal/breeds/',import.meta.url),open=k=>{const b=fs.readFileSync(new URL(k+'.bin',dir)),n=b.readUInt32LE(0);return {head:JSON.parse(b.subarray(4,4+n)),body:b.subarray(4+n)};};
 const {head,body}=open('zebra'),p=head.parts.ProudHair;assert.ok(Number.isInteger(p.band));let dark=0,pale=0,mane=0;
 for(let i=0;i<p.count;i++){if(body[p.hang+i*2+1]!==0){assert.equal(body[p.band+i],0);continue;}mane++;const v=body[p.band+i];if(v>191)dark++;else if(v<64)pale++;}
 assert.ok(mane>2000&&dark>mane*.2&&pale>mane*.2,[mane,dark,pale].join());assert.ok(BREED_KINDS.zebra.bars);
 for(const k of ['zorse','fjord','donkey'])assert.equal(open(k).head.parts.ProudHair.band,undefined);
});
