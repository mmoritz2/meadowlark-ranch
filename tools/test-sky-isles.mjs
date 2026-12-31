/* The islands above the clouds: where everything lies, what the winds do, what is found up there, what is kept. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as K from '../assets/sky-isles/plan.mjs';
import {createFeel} from '../assets/sky-isles/feel.mjs';
import {OWN_COATS} from '../assets/own-magic-coats.js';
import {EXPANSION_HORSE_BREEDS as ROWS,EXPANSION_HORSE_DETAILS as DETAILS} from '../assets/expansion-horses.js';
const hyp=Math.hypot,src=f=>readFileSync(new URL('../assets/'+f,import.meta.url),'utf8');

test('three islands and fifteen little rocks, none of them inside another, all of them within reach',()=>{const all=[...K.ISLES,...K.ISLETS];assert.equal(K.ISLES.length,3);assert.equal(K.ISLETS.length,15);
 for(const [i,a] of all.entries()){assert.ok(hyp(a.x,a.z)+a.r<K.RADIUS,a.id);for(const b of all.slice(i+1))if(Math.abs(a.base-b.base)<18)assert.ok(hyp(a.x-b.x,a.z-b.z)>a.r+b.r-2,a.id+' and '+b.id);}
 for(const S of [...K.ISLES,...K.SHAPES])assert.ok(existsSync(new URL('../assets/models/sky-isles/'+S.id+'.bin',import.meta.url)),S.id);});
test('nine feathers: every one on something that carries it, each with its own words, a third where only wings can go',()=>{assert.equal(K.FEATHERS.length,9);assert.equal(new Set(K.FEATHERS.map(f=>f.id)).size,9);
 for(const f of K.FEATHERS){const I=K.isle(f.isle);assert.ok(I,f.id);assert.ok(hyp(f.x,f.z)<I.r*.8,f.id+' lies well inside its island');assert.ok(f.say.length>20&&f.hint.length>10&&/^[^.]*$/.test(f.hint),f.id);}
 assert.equal(new Set(K.FEATHERS.map(f=>f.say)).size,9);assert.ok(K.FEATHERS.filter(f=>K.isle(f.isle).islet).length>=3);
 for(const f of K.FEATHERS.filter(f=>f.isle==='towers')){const t=K.TOWERS.find(t=>hyp(t.x-K.isle('towers').x-f.x,t.z-K.isle('towers').z-f.z)<.1);assert.ok(t,f.id+' lies in a nest');assert.equal(f.up,t.nest);}});
test('nine stones on Evening Island, one for every feather: a way in, room for a horse, and nobody walks through them',()=>{const S=K.STANDING,c=K.SPOTS.ring;assert.equal(S.length,K.FEATHERS.length);
 for(const [i,a] of S.entries()){assert.ok(hyp(a.x-c.x,a.z-c.z)<c.r-1,'inside what is kept free of trees');for(const b of S.slice(i+1))assert.ok(hyp(a.x-b.x,a.z-b.z)>2.6,'a horse fits between them');assert.ok(Math.sin(a.turn)*(c.x-a.x)+Math.cos(a.turn)*(c.z-a.z)>6,'the feather looks into the ring');}
 assert.ok(S.every(a=>Math.abs(Math.atan2(a.x-c.x,a.z-c.z)-Math.PI/2)>.6),'open toward the middle of the island');
 for(const f of K.FEATHERS.filter(f=>f.isle==='evening'))assert.ok(S.every(a=>hyp(a.x-f.x,a.z-f.z)>4));});
test('what the mare says: at the first meeting, on the way, for the last one, and at the end',()=>{const k=n=>K.clean({feathers:Object.fromEntries(K.FEATHERS.slice(0,n).map(f=>[f.id,1]))});
 assert.match(K.meeting(k(0)).lines.join(' '),/nine of them/);assert.ok(!K.meeting(k(0)).done);assert.equal(K.meeting(k(1)).title,'One feather of nine');assert.equal(K.meeting(k(4)).title,'Four feathers of nine');assert.match(K.meeting(k(4)).lines.join(' '),/Five are still missing/);
 assert.match(K.meeting(k(8)).lines.join(' '),/Only one is missing/);assert.ok(K.meeting(k(8)).lines[1].includes(K.FEATHERS[8].hint),'she looks toward the one that is missing');assert.ok(K.meeting(k(9)).done);
 for(let n=0;n<10;n++)for(const l of [...K.meeting(k(n)).lines,K.meeting(k(n)).title])assert.ok(l.length>3&&!/undefined|NaN|\bhe\b|\bhis\b/.test(l),l);});
test('the winds lift from the grass to the way up, strongest in the middle, and let nobody go who sinks',()=>{for(const w of K.WINDS){assert.ok(K.isle(w.to));assert.ok(K.lift(0,0,1)>0&&K.lift(0,0,K.WAY_UP-1)>0,w.id);assert.equal(K.lift(K.WIND_R+6,0,10),0);assert.ok(hyp(w.balloon[0]-w.x,w.balloon[1]-w.z)>K.WIND_R,'the balloon stands beside the wind');}
 assert.ok(K.WAY_UP>42&&K.WIND_TOP>K.WAY_UP&&K.FALL_TO<42);});
test('the towers: a door one can ride through, walls that are solid, a nest that carries',()=>{for(const t of K.TOWERS){const s=Math.sin(t.door),c=Math.cos(t.door),w=(t.R-t.wall/2);assert.ok(K.towerAir(t,s*w,1.2,c*w)>.5,'the door of '+t.id);assert.ok(K.towerAir(t,-s*w,1.2,-c*w)<0,'the wall of '+t.id);assert.ok(t.nest+1.5<t.high);
  const p={x:t.x-s*(t.R+.1),z:t.z-c*(t.R+.1)};assert.ok(K.towerStop(t,p,.7));assert.ok(hyp(p.x-t.x,p.z-t.z)>t.R+.6,'pushed out of the wall');const q={x:t.x+s*w,z:t.z+c*w},was={...q};K.towerStop(t,q,.7);assert.ok(hyp(q.x-was.x,q.z-was.z)<.3,'and not in the door');}});
test('no house and no tree where the winds rise',async()=>{const {BUILDING_PLOTS,PLOT_HALF}=await import('../assets/make-room.mjs'),{GLADES}=await import('../assets/shadow-clock/rules.mjs');assert.ok(K.ISLE_GLADES.length>=3);
 for(const g of K.ISLE_GLADES){assert.ok(GLADES.some(q=>q.x===g.x&&q.z===g.z&&q.r===g.r));for(const p of BUILDING_PLOTS)assert.ok(hyp(p[0]-g.x,p[1]-g.z)>g.r+PLOT_HALF,'plot '+p);}});
test('what is kept is small and clean',()=>{assert.deepEqual(K.clean(null),{up:0,seen:{},feathers:{},mare:0});const k=K.clean({up:'7.9',seen:{meadow:'<b>',moon:1},feathers:{f1:true,f99:1},mare:3,x:1});assert.deepEqual(Object.keys(k.seen),['meadow']);assert.deepEqual(Object.keys(k.feathers),['f1']);assert.ok(!('x' in k));assert.equal(K.found(k),1);assert.ok(k.mare);});
test('the letter comes back word for word, and a changed one does not',async()=>{const {toldLetter}=await import('../assets/ranch-letters.mjs'),l=K.LETTER;assert.deepEqual(toldLetter({...l},{}),{from:l.from,title:l.title,body:l.body});assert.ok(!toldLetter({...l,body:l.body+' x'},{name:()=>true,words:()=>true,prizes:()=>true}));});
test('Cirrus cannot be bought, has a coat of her own and the proud body',()=>{const row=ROWS.find(r=>r[0]===K.MARE.key),c=OWN_COATS[K.MARE.key];assert.ok(row&&DETAILS[K.MARE.key]&&c);assert.equal(row[7].src,'secret');assert.equal(row[3]+row[4],0);assert.ok(row[7].wings);
 assert.match(src('akhal-proud.js'),/\bcirrus:\{/);assert.match(src('feathered-wings.js'),/\bcirrus:\{/);assert.match(src('breed-notes.mjs'),/\bcirrus:/);});
test('nothing of the islands joins the nets of the valley',()=>{assert.match(src('sky-isles/world.js'),/o\.onBeforeRender=alone/);assert.match(src('sky-isles/nine.js'),/m\.onBeforeRender=/);});
