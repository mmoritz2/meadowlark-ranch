/* The coats that belong to one magic horse alone (assets/own-magic-coats.js): every one stands for the element its breed is born
 * with, is complete, and is worn only by that breed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {OWN_COATS,OWN_COAT_GLSL} from '../assets/own-magic-coats.js';

const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const paint=read('assets/fantasy-coat-paint.js'),rows=read('ranch3d.html')+read('assets/features/horse-roster.js')+read('assets/features/market-summon-keys-pets.js')+read('assets/expansion-horses.js');

test('each own coat stands for the element of its breed',()=>{
 for(const [key,p] of Object.entries(OWN_COATS)){
  const at=rows.search(new RegExp("\\['"+key+"','"));assert.ok(at>0,key+' is a breed of the game');
  const coat=rows.slice(at,at+400).match(/coat:'(\w+)'/)?.[1];assert.equal(p.of,coat,key);
  assert.match(paint,new RegExp('\\n '+p.of+':\\{gain:'),p.of+' is a painted theme');
 }
});
test('each own coat is complete',()=>{
 const triple=v=>Array.isArray(v)&&v.length===3&&v.every(n=>n>=0&&n<=1),color=/^#[\da-f]{6}$/;
 for(const [key,p] of Object.entries(OWN_COATS)){
  for(const k of ['gain','rough'])assert.ok(p[k]>0&&p[k]<=1,key+' '+k);
  assert.ok(color.test(p.skin)&&color.test(p.eye)&&color.test(p.sheen[0]),key+' colours');
  assert.ok(triple(p.legs)&&triple(p.strands.root)&&triple(p.strands.tip)&&p.strands.glow>=0,key+' hair');
  assert.equal(p.hair.length,3,key);assert.match(p.paint,/\bcoat=/);
 }
});
test('the paints call only what is there, and every number is a float',()=>{
 const known=new Set([...(paint+OWN_COAT_GLSL+Object.values(OWN_COATS).map(p=>p.more||'').join('')).matchAll(/\b(fc[A-Z]\w*)\(/g)].map(m=>m[1]));
 for(const [key,p] of Object.entries(OWN_COATS)){
  for(const [,name] of p.paint.matchAll(/\b(fc[A-Z]\w*)\(/g))assert.ok(known.has(name),key+' calls '+name);
  const bare=p.paint.match(/(?<![\w.])\d+(?![\w.])/g);assert.equal(bare,null,key+' has whole numbers: '+bare);
  let open=0;for(const c of p.paint){if(c==='(')open++;if(c===')')open--;assert.ok(open>=0,key);}assert.equal(open,0,key+' brackets');
 }
});
test('no two breeds of one element wear the same picture',()=>{
 const seen=new Map();for(const [key,p] of Object.entries(OWN_COATS)){assert.ok(!seen.has(p.paint),key);seen.set(p.paint,key);}
 assert.ok(seen.size>=14);
});
test('a foal of another breed wears the plain paint of the element',()=>{
 const rule=paint.match(/export function paintName\(theme,key\)\{(.+)\}/)[1],name=new Function('OWN_COATS','theme','key',rule);
 assert.equal(name(OWN_COATS,'fire','sunspear'),'fire/sunspear');assert.equal(name(OWN_COATS,'fire','bay'),'fire');
 assert.equal(name(OWN_COATS,'ice','sunspear'),'ice');assert.equal(name(OWN_COATS,'fire',undefined),'fire');
});
