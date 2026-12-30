/* Hob's round: ten houses, sixty things with one line each, twenty-four chests, ten places to rest. Words, rules and little models, without a browser. */
import test from 'node:test';import assert from 'node:assert/strict';import {register} from 'node:module';
const lib=new URL('../assets/vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return{url:'${lib}build/three.module.js',shortCircuit:true};if(s.startsWith('three/addons/'))return{url:'${lib}examples/jsm/'+s.slice(13),shortCircuit:true};return n(s,c);}`));
const T=await import('three'),{HOUSES,THINGS}=await import('../assets/hobs-round/houses.mjs?v=1'),R=await import('../assets/hobs-round/rules.mjs'),{createThings}=await import('../assets/hobs-round/things.js');

test('ten houses with six things each, every thing with a name and a line of its own',()=>{
 assert.equal(HOUSES.length,10);assert.equal(THINGS.length,60);for(const k of['id','name','line'])assert.equal(new Set(THINGS.map(t=>t[k])).size,60,k);
 for(const h of HOUSES)assert.equal(h.things.length,6);for(const t of THINGS){assert(t.line.length>30&&t.line.length<=150,t.id+' '+t.line.length);assert(t.name.length<=30,t.name);assert(!/["']/.test(t.line+t.name),'round quotation marks: '+t.id);}
});
test('found once, paid once; the sixth makes the house whole and the sixtieth the round',()=>{
 let r=null,c=0,g=0,k=0,whole=0,all=0;for(const t of [...THINGS].reverse()){const o=R.find(r,t.id);assert(o.fresh);r=o.rec;for(const p of o.pay){c+=p.c||0;g+=p.g||0;k+=p.k||0;}if(o.house){whole++;assert.equal(o.n,6);assert.equal(o.house.id,t.house);}all+=o.all?1:0;const again=R.find(r,t.id);assert(!again.fresh&&!again.pay.length);}
 assert.deepEqual([whole,all,c,g,k],[10,1,60*25+3000+2500,55,10]);assert.deepEqual(R.total(r),{things:60,chests:0,rests:0,houses:10});
});
test('a chest wants a key, opens once, and hints come with the houses',()=>{
 assert.equal(R.CHESTS.length,24);assert.equal(new Set(R.CHESTS.map(c=>c.ask)).size,24);assert.equal(R.unlock(null,'falls',0).why,'key');const o=R.unlock(null,'falls',1);assert(o.fresh&&o.pay.c===500);assert.equal(R.unlock(o.rec,'falls',5).why,'open');
 assert.equal(R.hints(null).filter(h=>h.known).length,4);let r=null;for(const t of THINGS.filter(t=>t.house==='mill'||t.house==='post'))r=R.find(r,t.id).rec;assert.equal(R.hints(r).filter(h=>h.known).length,8);for(const t of THINGS)r=R.find(r,t.id).rec;assert.equal(R.hints(r).filter(h=>h.known).length,24,'at the end every line can be read');
 const far=R.unlock(null,'dry',1).rec;assert(R.hints(far).find(h=>h.id==='dry').known,'a chest found without help shows its line');
});
test('ten places to rest, one for each house, a small present the first time',()=>{
 assert.deepEqual(R.RESTS.map(r=>r.id).sort(),HOUSES.map(h=>h.id).sort());const a=R.rest(null,'mill');assert(a.fresh&&a.pay.g===1);const b=R.rest(a.rec,'mill');assert(!b.fresh&&!b.pay);assert(!R.rest(null,'nowhere').fresh);
});
test('a broken or foreign save harms nothing',()=>{
 for(const bad of [undefined,null,7,'x',[],{f:7,c:null,p:[]},{f:{ferry1:1,'<b>':1,constructor:1},c:{falls:true,x:1},p:{mill:1,y:1},all:'yes'}]){const r=R.clean(bad);assert(Object.keys(r.f).every(k=>THINGS.some(t=>t.id===k)));assert.deepEqual(R.clean(r),r);}
});
test('every thing has a little model that stands on the ground and is small',()=>{
 const S=createThings(T);let sum=0;for(const t of THINGS){const g=S.make(t),b=new T.Box3().setFromObject(g),z=b.getSize(new T.Vector3());assert(Math.abs(b.min.y)<1e-4,t.id);assert(Math.max(z.x,z.y,z.z)<.37&&Math.max(z.x,z.z)>.07,t.id+' '+z.toArray());g.traverse(m=>{if(!m.isMesh)return;sum+=m.geometry.attributes.position.count/3;assert([...m.geometry.attributes.position.array,...m.geometry.attributes.normal.array].every(Number.isFinite),t.id);});assert(g.children.length<=3);}
 assert(sum<70000,'light enough: '+sum);
});
test('everything has a place: near its house, not on top of anything, and no building plot is taken away',async()=>{
 const {PLACES,ROUND_GLADES}=await import('../assets/hobs-round/places.mjs'),{BUILDING_PLOTS,PLOT_HALF}=await import('../assets/make-room.mjs'),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 assert.deepEqual(Object.keys(PLACES.things).sort(),THINGS.map(t=>t.id).sort());assert.deepEqual(Object.keys(PLACES.houses).sort(),HOUSES.map(h=>h.id).sort());assert.deepEqual(Object.keys(PLACES.rests).sort(),HOUSES.map(h=>h.id).sort());assert.deepEqual(Object.keys(PLACES.chests).sort(),R.CHESTS.map(c=>c.id).sort());
 for(const t of THINGS){const q=PLACES.things[t.id],d=far(q,PLACES.houses[t.house]);assert(d>5&&d<26,t.id+' '+d.toFixed(1));}
 for(const h of HOUSES){const d=far(PLACES.rests[h.id],PLACES.houses[h.id]);assert(d>4.4&&d<14,h.id+' bench '+d.toFixed(1));}
 const all=[...Object.entries(PLACES.things),...Object.entries(PLACES.rests),...Object.entries(PLACES.chests)];for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)assert(far(all[i][1],all[j][1])>3.6,all[i][0]+' and '+all[j][0]);
 for(const g of ROUND_GLADES)for(const p of BUILDING_PLOTS)assert(far([g.x,g.z],p)>g.r+PLOT_HALF,'a plot at '+p);
 for(const q of [...Object.values(PLACES.things),...Object.values(PLACES.houses),...Object.values(PLACES.rests),...Object.values(PLACES.chests)])assert(Math.hypot(q[0],q[1])<450&&ROUND_GLADES.some(g=>Math.hypot(g.x-q[0],g.z-q[1])<g.r),'free of trees '+q);
});
test('wired in: feature, menu, page, save rule',async()=>{const fs=await import('node:fs'),read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
 assert.match(read('assets/features/index.js'),/riderRoad,hobsRound,menuPolish/);const frame=read('assets/features/se-frame.js');assert.match(frame,/roundPanel:\['journey','Hob’s Notebook'\]/);assert.match(frame,/k:'round'/);assert.match(read('assets/ranch-shape.mjs'),/ hobRound:obj\(\{f:map\(one\(THINGS/);assert.match(read('assets/shadow-clock/rules.mjs'),/\.\.\.ROUND_GLADES/);
});
test('what has been visited becomes a stop on the travel map, once, on dry level ground, and nothing else does',async()=>{
 const {createStops}=await import('../assets/hobs-round/stops.js'),FT=[],land=[{id:'a',name:'The Tower',glyph:'🗼',x:100,z:0,reach:14},{id:'b',name:'The Lake Stone',glyph:'🗿',x:-50,z:80,reach:14},{id:'c',name:'Nowhere',glyph:'❓',x:0,z:200,reach:14}];
 const G={vistas:{LAND:land},world:{groundH:(x,z)=>x>0?0:Math.abs(z-80)<60?0:0,addFT:e=>(FT.push(e),e)},worldPkg:{open:(x,z)=>!(x<90&&x>80&&Math.abs(z)<4)},onFoot:{waterAt:(x,z)=>({depth:x>-50&&x<0?1:0})},oldMine:{SITE:{x:-100,z:-360,turn:-1.45}}};
 const homes=[{h:{id:'mill',name:'The mill house'},bx:160,bz:-30,face:1}],S=createStops({G,homes});
 assert.deepEqual(S.sync(null),[]);assert.deepEqual(S.sync({vistas:{}}),[]);assert.deepEqual(S.sync({vistas:{a:1}}),['The Tower']);assert.deepEqual(S.sync({vistas:{a:1}}),[]);
 assert.deepEqual(S.sync({vistas:{a:1,b:5},hobRound:{p:{mill:1}},cave:{been:1}}),['The Lake Stone','The mill house','The old mine']);assert.equal(FT.length,4);
 for(const [label,x,z,h]of FT){assert(G.worldPkg.open(x,z)&&!(G.onFoot.waterAt(x,z).depth>0),label);assert(typeof h==='number'&&Number.isFinite(h));}
 const [,x,z,h]=FT[0];assert(Math.abs(Math.hypot(100-x,z)-13)<4);assert(Math.sin(h)*(100-x)+Math.cos(h)*(0-z)>0,'one looks at what one has come for');
 assert(!S.near(100,0)&&S.near(0,195)&&!S.near(0,100));
});
