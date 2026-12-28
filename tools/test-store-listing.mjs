// The App Store text keeps to Apple's lengths, and to our own rules: no other game's name, no promises nobody has measured.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const t=readFileSync(new URL('../mobile/store-listing-draft.md',import.meta.url),'utf8');
const line=k=>{const m=new RegExp('\\*\\*'+k+':\\*\\* (.+)').exec(t);assert.ok(m,k);return m[1].replace(/`/g,'').trim();};
const text=t.slice(t.indexOf('**Description:**')+16,t.indexOf('**Keywords:**')).trim();
test('the store text fits into Apple’s fields',()=>{
 for(const [k,most] of[['Name',30],['Subtitle',30],['Promotional text',170],['Keywords',100]])assert.ok(line(k).length<=most,k+' '+line(k).length);
 assert.ok(text.length>400&&text.length<=4000,'description '+text.length);
 const words=line('Keywords').split(',');assert.equal(new Set(words).size,words.length);assert.ok(words.every(w=>w&&w===w.trim()));});
test('it names no other game and promises nothing unmeasured',()=>{
 const all=[line('Name'),line('Subtitle'),line('Promotional text'),line('Keywords'),text].join('\n');
 assert.doesNotMatch(all,/star equestrian|star stable|roblox|minecraft/i);assert.doesNotMatch(all,/\bfps\b|frames per second|best (horse )?game|number one|#1|award/i);});
