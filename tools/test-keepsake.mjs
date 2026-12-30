/* The horse that is white as an empty page: what a land leaves on it and when, what may be chosen, where the lands are, what is kept. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as K from '../assets/keepsake/plan.mjs';
import {OWN_COATS} from '../assets/own-magic-coats.js';
import {EXPANSION_HORSE_BREEDS as ROWS,EXPANSION_HORSE_DETAILS as DETAILS} from '../assets/expansion-horses.js';

const ride=(land,sec,step=.5,from={lands:{},page:'000'})=>{let {lands,page}=from;const said=[];for(let t=0;t<sec;t+=step){const r=K.add(lands,page,land,step);lands=r.lands;page=r.page;for(const p of r.fresh)said.push([p,t+step]);}return {lands,page,said};};
test('a land stays in the mane first, then on the legs, then on the coat',()=>{
 const r=ride('snow',400,1);assert.deepEqual(r.said.map(s=>s[0]),['mane','legs','coat']);for(const [i,p] of K.PARTS.entries())assert.ok(Math.abs(r.said[i][1]-p.after)<=1,p.id+' after '+r.said[i][1]);
 assert.equal(r.page,'111');assert.equal(r.lands.snow,K.FULL,'and then it is enough');});
test('small pieces of a second are not lost when they are written down together',()=>{const a=K.add({},'000','rock',12.5);assert.equal(a.lands.rock,13);assert.deepEqual(K.add({rock:44},'000','rock',12.5).fresh,['mane']);});
test('what is chosen stays; a new land only takes what is still white',()=>{const a=ride('snow',50,1),b=ride('rock',400,1,a);assert.equal(b.page,'122');assert.ok(K.may(b.lands,'mane',2),'and the red mane waits on the page');
 const c=ride('night',400,1,{lands:b.lands,page:'122'});assert.equal(c.page,'122');});
test('any mixture, back to white at any time, and nothing it has not seen',()=>{let p='000';p=K.put(p,'mane',1);p=K.put(p,'legs',3);p=K.put(p,'coat',6);assert.equal(p,'163');assert.equal(K.landOn(p,'coat'),6);assert.equal(K.landOn(p,'legs'),3);assert.equal(K.put(p,'coat',0),'103');
 const lands={snow:45,water:120,night:210};assert.equal(K.honest('163',lands),'163');assert.equal(K.honest('163',{snow:45,water:119,night:209}),'100');assert.equal(K.honest('999',lands),'000');assert.equal(K.honest(undefined,lands),'000');assert.ok(K.may({},'coat',0)&&!K.may({},'mane',1));});
test('the lands lie where they are, and every one can be ridden in',()=>{const at=(x,z,o)=>K.landsAt(x,z,{river:Math.abs(z-120-Math.sin(x*.012)*45),...o}).join();
 assert.equal(at(-300,-320,{white:true}),'snow');assert.equal(at(-220,60),'rock');assert.equal(at(-330,300),'rock');assert.equal(at(0,135),'water');assert.equal(at(20,30,{lake:7}),'water');assert.equal(at(300,-300),'wood');assert.equal(at(-71,-10),'flowers');assert.equal(at(24,348),'flowers');
 assert.equal(at(0,0),'');assert.equal(at(0,0,{day:.95}),'night');assert.equal(at(-71,-10,{day:.02}),'flowers,night');assert.equal(at(-71,-10,{white:true}),'snow','snow over the flowers');assert.ok(!K.isNight(.5)&&!K.isNight(.86)&&K.isNight(0));});
test('it waits for somebody who has been in three lands, and says what it finds',()=>{assert.ok(!K.ready({}));assert.ok(!K.ready({seen:{snow:1,rock:1}}));const s={seen:{night:1,rock:1,water:1}};assert.ok(K.ready(s));assert.ok(!K.ready({...s,mine:1}));
 assert.equal(K.finds(s.seen),'red dust on your sleeves, river water in your stirrups and a little starlight in your hair');for(const id of K.IDS)assert.ok(K.finds({[id]:1}).length>8);});
test('what is kept is small and clean',()=>{assert.deepEqual(K.clean({seen:{snow:'<b>',moon:1},mine:7,x:3}),{seen:{snow:1},mine:1});assert.deepEqual(K.clean(null),{});assert.deepEqual(K.cleanLands({snow:9999,rock:'44.2',moon:4,night:-3}),{snow:210,rock:44});assert.ok(K.FULL<=999,'three figures are all that a ranch code keeps');});
test('the post stands where it is written, and no house can be built there',async()=>{const src=readFileSync(new URL('../assets/features/world-paths.js',import.meta.url),'utf8');assert.match(src,new RegExp("id:'cloverwest',\\s*x:"+K.POST.x+",\\s*z:"+K.POST.z+','));assert.ok(Math.hypot(K.POST.x-K.SPOT.x,K.POST.z-K.SPOT.z)>2.6);
 const {BUILDING_PLOTS,PLOT_HALF}=await import('../assets/make-room.mjs'),{GLADES}=await import('../assets/shadow-clock/rules.mjs');for(const g of K.PAGE_GLADES){assert.ok(GLADES.some(q=>q.x===g.x&&q.z===g.z&&q.r===g.r));for(const p of BUILDING_PLOTS)assert.ok(Math.hypot(g.x-p[0],g.z-p[1])>g.r+PLOT_HALF);}});
test('the letter comes back word for word, and a changed one does not',async()=>{const {toldLetter}=await import('../assets/ranch-letters.mjs'),l=K.LETTER;assert.deepEqual(toldLetter({...l},{}),{from:l.from,title:l.title,body:l.body});assert.ok(!toldLetter({...l,body:l.body+' Write to me.'},{}));assert.ok(l.body.length<520);});
test('its coat has a picture for every land, all of them in one program',()=>{const c=OWN_COATS[K.KEY],row=ROWS.find(r=>r[0]===K.KEY);assert.ok(row&&DETAILS[K.KEY]);assert.equal(row[7].src,'secret');assert.equal(row[3]+row[4],0,'it cannot be bought');assert.ok(c.page);assert.equal(c.hairs.length,K.LANDS.length+1);assert.equal(c.feet.length,K.LANDS.length+1);
 for(let i=1;i<=K.LANDS.length;i++){assert.ok(c.paint.includes('(land=='+i+'.0)'),'coat '+i);assert.ok(c.paint.includes('(low=='+i+'.0)'),'legs '+i);assert.equal(c.hairs[i].root.length+c.hairs[i].tip.length+c.feet[i].length,9);}});
test('the look goes to other players as three figures and nothing else',()=>{const src=readFileSync(new URL('../assets/safe-wire.mjs',import.meta.url),'utf8');assert.ok(src.includes("'page',typeof m.c.page==='string'&&/^[0-6]{3}$/.test(m.c.page)?m.c.page:undefined"));});
