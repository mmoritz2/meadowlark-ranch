// On a phone nobody is told to press a key (assets/touch-words.mjs).  node --test tools/test-touch-words.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {touchWords} from '../assets/touch-words.mjs';
const say=t=>touchWords(t,true);
test('keys turn into taps',()=>{assert.equal(say('Get off and walk (F)'),'Get off and walk');assert.match(say('press E to ride'),/^tap/i);});
test('a computer keeps its keys',()=>assert.equal(touchWords('press E to ride',false),'press E to ride'));
test('ordinary sentences stay as they are',()=>{for(const t of ['Grandma (Rose) came','Plan A is ready','I ride a bay','Vitamin C and E','Ride to the gate'])assert.equal(say(t),t);});
test('the page speaks through it',()=>{const page=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');for(const s of ['touchWords(String(msg))','p.innerHTML=touchWords(html)','watchWords($(id))'])assert.ok(page.includes(s),s);});
