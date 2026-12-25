#!/usr/bin/env node
// Every breed on the horse body that may be sold has its shape and its coat; every natural coat exists, large and in the small
// picture for horses far away; and what the shop may give a horse is shown as a painted coat, not as one flat dye.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NATURAL,naturalCoat,ownShade} from '../assets/akhal-coats.js';
import {BREED_KINDS,foalShapeOf} from '../assets/akhal-breeds.js';
import {MAGIC_BREED_ROWS} from '../assets/magic-breed-rows.js';
import {FAR_COATS} from '../assets/akhal-far-coats.js';
const dir=new URL('../assets/models/akhal/breeds/',import.meta.url),there=f=>fs.existsSync(new URL(f,dir));
for(const key of Object.keys(BREED_KINDS)){assert(there(key+'.bin'),'shape of '+key);assert(there(key+'.webp'),'coat of '+key);assert(FAR_COATS.names.includes('breed:'+key),key+' far away');}
for(const n of NATURAL){assert(there(n.paint.replace('breed:','').replace(':','-')+'.webp'),n.paint);assert(FAR_COATS.names.includes(n.paint),n.paint+' far away');}
// A foal has a body of his own: a sturdy one for the heavy and the round breeds, a fine one for all others.
for(const key of Object.keys(BREED_KINDS))assert(there(foalShapeOf(key)+'.bin'),'foal of '+key);assert.equal(foalShapeOf('shire'),'foal-sturdy');assert.equal(foalShapeOf('pegasus'),'foal');
assert(FAR_COATS.names.length<=FAR_COATS.across**2);assert(['black','white'].every(n=>FAR_COATS.names.includes(n)));
// The tables of the shop, read as text: the module itself needs the whole game.
const s=fs.readFileSync(new URL('../assets/features/horse-roster.js',import.meta.url),'utf8'),i=s.indexOf('const COATS3={'),COATS=new Function(s.slice(i,s.indexOf('\n};',i)+3)+'return COATS3;')();
let all=0,painted=0;const flat=[];
for(const [breed,list]of Object.entries(COATS)){const kind=BREED_KINDS[breed];if(!kind)continue;for(const [key,,body,mane,mark='none',markColor=null]of list){all++;
 if(ownShade(kind.colors[0],body,kind.colors[1],mane)||naturalCoat({body,mane,mark,markColor}))painted++;else flat.push(breed+'/'+key);}}
console.log(`${painted} of ${all} shop colours are painted coats; dyes: ${flat.join(' ')||'none'}`);assert(painted/all>.85,'too many flat dyes');
// Colours of the dye pots stay what they are.
for(const c of ['#ff7ab8','#7a4fa0','#5a78a8','#39c0a0','#cdc9d8','#f2d7e6'])assert.equal(naturalCoat({body:c,mane:'#e8c8ff'}),null,c);
// The studio's copy of the magic horses is the same as the game's list.
const page=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8'),at=page.indexOf('const BREEDS3=['),ROWS=new Function(page.slice(at,page.indexOf('\n];',at)+3)+'return BREEDS3;')();
for(const row of MAGIC_BREED_ROWS)assert.deepEqual(row,JSON.parse(JSON.stringify(ROWS.find(r=>r[0]===row[0])||null)),row[0]+' differs from BREEDS3');
console.log('Horse coats: '+Object.keys(BREED_KINDS).length+' breeds, '+NATURAL.length+' natural colours, all there.');
