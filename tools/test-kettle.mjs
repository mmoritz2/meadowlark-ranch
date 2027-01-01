/* Marta's kettle: herbs, pages, stirring, what every potion does to a foal, and what is kept. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as K from '../assets/kettle/plan.mjs';
import * as P from '../assets/kettle/potions.mjs';

const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
/* the coat rules of the barn itself, cut out of its source */
const barn=src('assets/features/breeding.js'),LOCI=['E','A','Cr','D','G','Rn','To','Lp','Z','Fl'],DOM=Object.fromEntries(LOCI.map(l=>[l,l]));
const look=g=>{const has=L=>g[L]?.includes(DOM[L]),n=L=>g[L]?.filter(x=>x===DOM[L]).length||0;return {cream:n('Cr'),grey:!!has('G'),patch:!!(has('To')||has('Lp')||has('Rn')),black:has('E')&&!has('A')};};
const pick=(r,a)=>a[Math.floor(r()*a.length)],rng=n=>()=>((n=Math.imul(n^n>>>15,2246822519)+1|0)>>>0)/4294967296;
const parent=r=>Object.fromEntries(LOCI.map(L=>{const o=L==='E'?'e':L==='A'?'a':'n';return [L,[r()<.4?L:o,r()<.4?L:o]];})),mix=(r,a,b)=>Object.fromEntries(LOCI.map(L=>[L,[pick(r,a[L]),pick(r,b[L])]]));

test('nine herbs, thirteen pages, and every page can be cooked from what grows here',()=>{
 assert.equal(K.HERBS.length,9);assert.equal(K.PAGES.length,13);assert.deepEqual(K.PAGES.map(p=>p.id).sort(),[...P.POT_KEYS].sort(),'a page for every potion of the barn');
 for(const p of K.PAGES){const l=K.needs(p.id);assert.ok(l.length>=2&&l.every(h=>h.id&&h.n>=1),p.id);assert.ok(p.say.length>10&&p.two.every(c=>/^#[0-9a-f]{6}$/.test(c)),p.id);}
 for(const h of K.HERBS)assert.ok(K.PAGES.some(p=>p.from[h.id]),h.id+' is good for something');assert.equal(new Set(K.PAGES.map(p=>JSON.stringify(Object.entries(p.from).sort()))).size,13,'no two pages are the same');});
test('the first page needs only what grows round the ranch',()=>{const near=K.needs('early');for(const h of near)assert.ok(h.at.some(([x,z])=>Math.hypot(x,z)<60),h.id);});
test('herbs are taken only when there are enough of them',()=>{const items={herb_clover:3,honey:1,carrot:4};assert.ok(!K.canCook(items,'early'));assert.deepEqual(K.basket(items,'early'),{have:2,want:3});assert.ok(!K.take(items,'early'));assert.deepEqual(items,{herb_clover:3,honey:1,carrot:4});
 items.herb_mint=2;assert.ok(K.take(items,'early'));assert.deepEqual(items,{herb_clover:2,herb_mint:1,carrot:4});assert.ok(!K.canCook({},'nothing')&&!K.take({},'nothing'));assert.equal(K.count({herb_mint:'<b>'},K.herb('mint')),0);});
test('stirring: calm fills two bottles, wild one, and it always ends',()=>{const go=(speed,step=.016)=>{const S=K.fresh();let t=0;while(!S.done&&t<200){K.stir(S,speed*2*Math.PI*step,step);t+=step;}return {n:K.bottles(S),t,done:S.done};};
 const calm=go(.44),wild=go(1.6),slow=go(.2);assert.ok(calm.done&&calm.n===2&&calm.t>14&&calm.t<18,JSON.stringify(calm));assert.ok(wild.done&&wild.n===1&&wild.t>5.5,JSON.stringify(wild));assert.ok(slow.done&&slow.n===2);
 const S=K.fresh();for(let i=0;i<500;i++)K.stir(S,0,.016);assert.equal(S.turn,0,'a spoon that stands still cooks nothing');for(let i=0;i<9000&&!S.done;i++)K.stir(S,-.44*2*Math.PI*.016,.016);assert.ok(S.done,'the other way round is just as good');
 for(const t of [0,3,6.9])assert.ok(K.words({turn:t,speed:.4},5).length>5);});
test('night phlox opens after sunset, everything else is always there',()=>{const h=K.herb('phlox');assert.ok(!K.open(h,.5)&&!K.open(h,.3)&&K.open(h,.93)&&K.open(h,.05));assert.ok(K.open(K.herb('clover'),.5));});
test('every coat potion keeps its word, in a hundred foals of a hundred pairs',()=>{const r=rng(77);for(let i=0;i<100;i++){const a=parent(r),b=parent(r),raw=mix(r,a,b),keep=JSON.stringify([a,b,raw]);
  let g=look(P.tint(raw,['clear'],a,b,r()));assert.ok(!g.patch&&!g.grey,'clear');g=look(P.tint(raw,['patch'],a,b,r()));assert.ok(g.patch,'patch');
  g=look(P.tint(raw,['cream'],a,b,r()));assert.ok(g.cream>=1&&!g.grey&&!(g.black&&g.cream===1),'cream');g=look(P.tint(raw,['dapple'],a,b,r()));assert.ok(g.grey&&!g.patch,'dapple');
  g=look(P.tint(raw,['cream','patch'],a,b,r()));assert.ok(g.patch&&g.cream>=1,'both');g=look(P.tint(raw,['cream','clear'],a,b,r()));assert.ok(!g.patch&&g.cream>=1,'cream and clear');
  assert.equal(P.tint(raw,['early','lady'],a,b),raw);assert.equal(JSON.stringify([a,b,raw]),keep,'and the parents stay as they are');}});
test('two bottles that want opposite things are never open together',()=>{for(const k of P.POT_KEYS)for(const q of P.against(k)){assert.ok(P.against(q).includes(k));const on=P.tick(P.tick({},k,true),q,true);assert.ok(on[q]&&!on[k]);}
 const all=P.POT_KEYS.reduce((o,k)=>P.tick(o,k,true),{});for(const k of Object.keys(all))for(const q of P.against(k))assert.ok(!all[q],k+' and '+q);assert.deepEqual(P.tick({lady:true},'lady',false),{});});
test('a bottle that would do nothing says so and is not used up',()=>{assert.ok(P.whyNot('patch',{magic:true}));assert.ok(P.whyNot('leaf',{}));assert.ok(P.whyNot('leaf',{sure:true}));assert.equal(P.whyNot('leaf',{luck:true,magic:true}),'');assert.ok(P.whyNot('early',{first:true}));assert.equal(P.whyNot('early',{}),'');for(const k of ['lady','lord','best','mirror','hornbud','starlight','prestige'])assert.equal(P.whyNot(k,{magic:true,sure:true,first:true}),'');
 assert.match(barn,/const pots=usable\(s,a,b\); for\(const k of pots\)s\.items\['pot_'\+k\]--;/);});
test('the magic pairings: real horses, a child of its own, none twice, and never in the way of those that always work',()=>{const page=src('ranch3d.html'),roster=src('assets/features/horse-roster.js'),more=src('assets/expansion-horses.js')+src('assets/features/new-breeds.js')+src('assets/features/market-summon-keys-pets.js')+roster+page,known=k=>more.includes("['"+k+"'")||more.includes('["'+k+'"');
 const pairs=new Set();for(const q of P.PAIRINGS){assert.ok(q.chance>0&&q.chance<=.5);for(const k of [q.child,...q.parents])assert.ok(known(k),k);assert.ok(!q.parents.includes(q.child),q.child);const w=[...q.parents].sort().join();assert.ok(!pairs.has(w),w);pairs.add(w);}
 const sure=[...roster.slice(roster.indexOf('const VARIANT_RECIPES=['),roster.indexOf('const DRAGON_FAMILY')).matchAll(/a:'(\w+)',b:\{breed:'(\w+)'\}/g)].map(m=>[m[1],m[2]].sort().join());assert.ok(sure.length>=7);for(const w of sure)assert.ok(!pairs.has(w),w+' always works already');});
test('every patch lies on ground that stays free of trees, away from the building places',async()=>{const {BUILDING_PLOTS,PLOT_HALF}=await import('../assets/make-room.mjs'),{GLADES}=await import('../assets/shadow-clock/rules.mjs');
 for(const g of K.KETTLE_GLADES){assert.ok(GLADES.some(q=>q.x===g.x&&q.z===g.z&&q.r===g.r));for(const [x,z] of BUILDING_PLOTS)assert.ok(Math.hypot(g.x-x,g.z-z)>PLOT_HALF+g.r,[g.x,g.z,x,z].join());}
 for(const p of K.PLANTS){const c=K.clumps(p);assert.equal(c.length,K.CLUMPS);assert.deepEqual(c,K.clumps(p));for(const q of c)assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<=K.PATCH+.01);}});
test('what is kept is small and clean, and comes back',()=>{assert.deepEqual(K.clean({seen:{clover:'<b>',poison:1},made:{early:'3',x:2,leaf:-1,best:99999},want:'early',z:1}),{seen:{clover:1},made:{early:3,best:999},want:'early'});assert.deepEqual(K.clean(null),{});assert.deepEqual(K.clean({want:'constructor'}),{});});
test('the letter comes back word for word, and a changed one does not',async()=>{const {toldLetter}=await import('../assets/ranch-letters.mjs'),l=K.LETTER;assert.deepEqual(toldLetter({...l},{}),{from:l.from,title:l.title,body:l.body});assert.ok(!toldLetter({...l,body:l.body+' Call me.'},{}));});
test('every herb and every bottle has its own picture in the book',()=>{const all=[...K.THINGS.map(h=>h.key),...K.PAGES.map(p=>'pot_'+p.id)];assert.equal(new Set(all.map(K.picture)).size,all.length);assert.equal(K.picture('unknown'),K.picture(all[0]));});
