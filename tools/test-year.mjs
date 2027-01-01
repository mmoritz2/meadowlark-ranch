/* The land through the year: how far autumn and spring have come, who turns and who does not, the choice in the settings, and the
 * animals that are only fetched when somebody rides their way. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LAND,CHOICES,landOf,LEAF_VERTEX,LEAF_FRAGMENT,GRASS} from '../assets/land-year.mjs';
import {seasonAt} from '../assets/season-calendar.mjs';
import {nearCrowns} from '../assets/falling-leaves.mjs';
import {crownAt} from '../assets/land-year.mjs';
import {whenNear} from '../assets/when-near.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),on=(m,d,south)=>landOf('auto',seasonAt(new Date(2027,m-1,d,12).getTime(),south));

test('the land follows the real year, softly',()=>{
 assert.deepEqual(on(7,10),{snow:false,x:0,y:0});for(const [m,d] of[[12,1],[1,1],[2,27]])assert.deepEqual(on(m,d),{snow:true,x:0,y:0});
 assert(on(9,2).x<.4&&on(9,20).x>on(9,2).x&&on(10,15).x===1&&on(11,20).x===1);assert(on(3,1).y<.5&&on(4,10).y===1&&on(5,30).y<.3);
 assert.equal(on(7,10,true).snow,true,'south of the equator July is winter');assert.equal(on(1,1,true).snow,false);
 for(let d=0;d<366;d++){const l=landOf('auto',seasonAt(new Date(2027,0,1+d,12).getTime()));assert(l.x>=0&&l.x<=1&&l.y>=0&&l.y<=1&&!(l.x&&l.y)&&!(l.snow&&(l.x||l.y)),d);}
});
test('a season somebody has chosen is at its best all year',()=>{
 const july=seasonAt(new Date(2027,6,1).getTime());assert.deepEqual(CHOICES.map(c=>{const l=landOf(c,july);return [c,l.snow,l.x,l.y];}),[['auto',false,0,0],['bloom',false,0,1],['sun',false,0,0],['ember',false,1,0],['frost',true,0,0]]);
});
test('leaves and grass: one shared number, decimals only, brackets closed, needles stay green',()=>{
 for(const s of[LEAF_VERTEX,LEAF_FRAGMENT,GRASS]){assert.equal(s.split('(').length,s.split(')').length);assert.equal(s.split('{').length,s.split('}').length);assert(!s.includes('//'));assert(!/[^\w.]\d+(?![\d.])/.test(s.replace(/matrix\[3\]|Matrix\[3\]/g,'')),s);}
 const trees=read('assets/tree-impostors.js');assert.match(trees,/const turns=!!daylight;if\(turns\)shader\.uniforms\.landYear=LAND/);
 const addresses=['assets/tree-impostors.js','assets/pasture-lighting.mjs','assets/terrain-realism.js','assets/features/land-year.js'].map(f=>read(f).match(/land-year\.mjs\?v=(\w+)/)?.[1]);assert.equal(new Set(addresses).size,1,addresses.join());assert.deepEqual(LAND.value,{x:0,y:0});
});
test('the choice: kept on this device, offered in the settings, and the snow of the feast listens to it',()=>{
 const menu=read('assets/features/account-economy.js'),wreath=read('assets/features/wreath-road.js'),index=read('assets/features/index.js');
 assert.match(read('assets/ranch-shape.mjs'),/DEVICE_KEYS=\[[^\]]*'landLook'\]/);for(const k of CHOICES)assert(menu.includes("['"+k+"','"),k);
 assert.match(menu,/op==='land'\)\{G\.land\?\.choose\(arg\)/);assert.match(wreath,/G\.land\?G\.land\.snow\(runs\(\)\):runs\(\)/);assert(index.indexOf('house,landYear,')<index.indexOf('foalTale,wreathRoad'));
});
test('leaves fall from real crowns near the rider, never from a pine, and petals only from trees in blossom',()=>{
 const trees=[];for(let i=0;i<400;i++)trees.push({x:(i%20)*9-90,z:Math.floor(i/20)*9-90,height:8,source:{key:i%5?'broadleaf':'mature-pine'}});trees[210].madeRoom=true;
 const near=nearCrowns(trees,0,0,6);assert.equal(near.length,6);assert(near.every(t=>t.source.key==='broadleaf'&&!t.madeRoom&&Math.hypot(t.x,t.z)<46));assert.deepEqual(near,[...near].sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)));
 const petals=nearCrowns(trees,0,0,6,{spring:true});assert(petals.length>2&&petals.every(t=>crownAt(t.x,t.z).bloom));
 const all=trees.map(t=>crownAt(t.x,t.z)),share=all.filter(c=>c.bloom).length/all.length;assert(share>.18&&share<.36,'about a quarter flowers: '+share);assert.equal(new Set(all.map(c=>c.leaf.join())).size,4);assert.equal(nearCrowns(trees,900,0,6).length,0);
});
test('animals that live far away wait until somebody comes, or for a quiet moment',async()=>{
 const body={getElementById:()=>null},eye={x:500,z:0};let t=1;const set={reach:190,every:5,page:body,later:f=>setTimeout(f,1),clock:()=>t};
 let came=false;const p=whenNear(()=>[{x:0,z:0}],()=>eye,{...set,late:0}).then(()=>came=true);
 await new Promise(r=>setTimeout(r,20));assert.equal(came,false);eye.x=150;await p;assert(came);
 eye.x=900;let late=false;const q=whenNear(()=>[{x:0,z:0}],()=>eye,{...set,late:400}).then(()=>late=true);
 await new Promise(r=>setTimeout(r,10));assert.equal(late,false);t=500;await q;assert(late);
});
