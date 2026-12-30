import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as K from '../assets/two-skies/plan.mjs';
const DT=1/30;
/* somebody who rides behind her: keep(m) says how fast, from what lies between them */
function ride({keep,long=240,step=K.mare,m=K.follow(),gap=24}){let d=gap,t=0,least=99,said=new Set(),v=0;for(;t<long&&m.step!=='touch';t+=DT){v=keep({m,d,t});const was=m.s,o=step(m,{d,v},DT);if(o.say)said.add(o.say);d=Math.max(1,d+(m.step==='come'?-o.speed*DT:(m.s-was))-(m.step==='come'?0:v*DT));least=Math.min(least,d);}return {m,t,d,least,said};}
const calm=({m,d})=>['star','come'].includes(m.step)||m.step==='last'&&d<14?0:d>12?Math.min(7.4,(d-12)*1.2):0;
test('whoever follows her quietly gets to her, in good time',()=>{const r=ride({keep:calm});assert.equal(r.m.step,'touch');assert.ok(r.t>38&&r.t<110,'it takes '+r.t);assert.ok(!r.said.has('loud')&&!r.said.has('close'));for(const k of ['hello','hill','star','still'])assert.ok(r.said.has(k),k);});
test('whoever gallops is told so, never loses, and still gets there when it is quiet again',()=>{const r=ride({keep:o=>o.t<25&&o.d>5?14:calm(o),long:400});assert.ok(r.said.has('loud'));assert.equal(r.m.step,'touch');});
test('she waits for whoever stays behind, for as long as it takes',()=>{const m=K.follow();m.step='walk';m.hill=1;for(let i=0;i<3000;i++)assert.equal(K.mare(m,{d:50,v:0},DT).speed,0);assert.equal(m.s,0);});
test('nobody can push her over the hill by riding into her: she only trots on',()=>{const m=K.follow();m.step='walk';m.hill=1;const o=K.mare(m,{d:3,v:3},DT);assert.equal(o.say,'close');assert.ok(o.speed>6&&o.speed<8);});
test('she does not come as long as you move',()=>{const m=K.follow();m.step='come';assert.equal(K.mare(m,{d:9,v:2},DT).speed,0);assert.ok(K.mare(m,{d:9,v:0},DT).speed>0);});

function gallop({top,late=0,long=200}){const m=K.race();let me=-9,t=0,by=0,v=0,far=0,said=new Set();for(;t<long&&m.step!=='touch';t+=DT){const lead=m.s-me,goal=['top','come'].includes(m.step)?K.morning.length-4:1e9;v=t<late?0:me<goal?Math.min(top,v+9*DT,(goal-me)*1.5):0;me+=v*DT;let d=Math.hypot(lead,3.2);if(m.step==='come')d=m.near=Math.max(0,(m.near??d)-1.5*DT);const o=K.stallion(m,{d,v,lead},DT);if(o.say)said.add(o.say);if(m.step==='run'){far=Math.max(far,lead);if(o.by)by+=DT;}}return {m,t,by,far,said};}
test('he runs beside a fast horse and beside a slow one, and the run is a run',()=>{for(const top of [15.2,12,9]){const r=gallop({top});assert.equal(r.m.step,'touch','top '+top);assert.ok(K.together(r.m)>.6,top+' beside '+K.together(r.m));assert.ok(r.t>17&&r.t<60,top+' takes '+r.t);assert.ok(r.far<13,top+' far '+r.far);}});
test('he waits for whoever stands still',()=>{const r=gallop({top:13,late:25});assert.equal(r.m.step,'touch');assert.ok(r.far<48,'far '+r.far);assert.ok(r.said.has('far'));});

test('the ways have no corners, and nobody has to swim or climb for them',()=>{for(const w of [K.evening,K.morning]){let was=w.at(0).turn;for(let s=1;s<w.length;s++){const a=w.at(s).turn,d=Math.abs(Math.atan2(Math.sin(a-was),Math.cos(a-was)));assert.ok(d<.16,'corner of '+d.toFixed(2)+' at '+s);was=a;}}
 assert.ok(K.evening.length>120&&K.evening.length<200);assert.ok(K.morning.length>220&&K.morning.length<290);
 const river=x=>120+Math.sin(x*.012)*45;for(let s=0;s<K.morning.length;s+=2){const p=K.morning.at(s);assert.ok(p.z-river(p.x)>5.6,'river at '+Math.round(p.x)+': '+(p.z-river(p.x)).toFixed(1));}});
test('her stops lie on her hills and in order',()=>{assert.equal(K.STOPS.length,3);assert.ok(K.STOPS[0]<1&&K.STOPS[1]>50&&K.STOPS[2]>K.STOPS[1]+40);assert.ok(Math.abs(K.STOPS[2]-K.evening.length)<1);});
test('the woods make room, and no house can be built there',async()=>{const {BUILDING_PLOTS,PLOT_HALF}=await import('../assets/make-room.mjs');assert.ok(BUILDING_PLOTS.length>15);
 for(const g of K.SKY_GLADES)for(const p of BUILDING_PLOTS)assert.ok(Math.hypot(g.x-p[0],g.z-p[1])>g.r+PLOT_HALF,JSON.stringify(g)+' and '+p);
 const {GLADES}=await import('../assets/shadow-clock/rules.mjs');for(const g of K.SKY_GLADES)assert.ok(GLADES.some(q=>q.x===g.x&&q.z===g.z&&q.r===g.r));});

test('the sky goes on with them, never back, and never into the night or the day',()=>{for(const [k,from] of [[K.DUSK,.80],[K.DUSK,.89],[K.DAWN,.12],[K.DAWN,.23]]){let was=0;for(let p=0;p<=1;p+=.05){const t=K.skyAt(k,from,p);assert.ok(t>=was&&t>=from);was=t;}assert.ok(was<k.to+.007);}
 assert.ok(K.isDusk(.85)&&!K.isDusk(.5)&&!K.isDusk(.95)&&K.isDawn(.17)&&!K.isDawn(.3)&&!K.isDawn(.05));assert.ok(K.isDusk(K.DUSK.rest)&&K.isDawn(K.DAWN.rest));});
test('letters: the first for somebody with three grown horses, the second when the mare is home',()=>{const h=n=>Array.from({length:n},(_,i)=>({id:i}));
 assert.equal(K.letterDue({horses:h(2)}),null);assert.equal(K.letterDue({horses:[...h(2),{id:9,foal:true}]}),null);assert.equal(K.letterDue({horses:h(3)}).id,'sky-mare');assert.equal(K.letterDue({horses:h(4),skies:{mare:1}}).id,'sky-stallion');assert.equal(K.letterDue({horses:h(4),skies:{mare:1,stallion:1}}),null);assert.equal(K.letterDue({horses:h(4),skies:{stallion:1}}),null);
 for(const l of K.LETTERS){assert.equal(K.skyLetter({...l,t:1}),l);assert.equal(K.skyLetter({...l,body:l.body+' x'}),null);assert.ok(l.body.length<520);}});
test('what is kept is five small marks',()=>{assert.deepEqual(K.clean({mare:7,met:0,x:'<b>',dawn:true}),{mare:1,dawn:1});assert.deepEqual(K.clean(null),{});});
test('the three are horses of the game, and only these two have this foal, every time',async()=>{const {EXPANSION_HORSE_BREEDS:B,EXPANSION_HORSE_DETAILS:I}=await import('../assets/expansion-horses.js');for(const k of [K.MARE,K.STALLION,K.FOAL]){const r=B.find(b=>b[0]===k);assert.ok(r&&I[k],k);assert.equal(r[3],0);assert.equal(r[4],0);}
 const src=readFileSync(new URL('../assets/features/horse-roster.js',import.meta.url),'utf8');assert.match(src,/\{a:'eventide',b:\{breed:'daystar'\},child:'twosky',hint:/);assert.equal(src.split("child:'twosky'").length,2);});

test('when a ranch comes back, the two letters keep their words, and a changed one does not',async()=>{
 const {toldLetter}=await import('../assets/ranch-letters.mjs?v=yard-1');
 for(const l of K.LETTERS){assert.deepEqual(toldLetter({...l},{}),{from:l.from,title:l.title,body:l.body});assert.ok(!toldLetter({...l,body:l.body+' Write to me.'},{}));}
});
