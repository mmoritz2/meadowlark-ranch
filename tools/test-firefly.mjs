/* The Firefly, played without a picture: a few hundred evenings with a rider who chases as well as one can expect. */
import test from 'node:test';import assert from 'node:assert/strict';import {createFirefly,LONG,RING,NEAR,MODES,stamps} from '../assets/ride-days/firefly.mjs';
const luck=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const FIVE=[['Maren','front'],['Cass','corner'],['Isla','late'],['Arlo','even'],['Finn','even']];
/** skill 1 rides like the best of them, 0 stands still */
function evening(seed,mode,skill,watch){
 const R=luck(seed),top=10.4,riders=[{name:'You',me:true,x:0,z:-RING*.6,h:0},...FIVE.map(([name,temper],i)=>({name,temper,x:Math.sin(i*1.05-2.1)*22,z:Math.cos(i*1.05-2.1)*22,h:Math.PI}))],F=createFirefly({mode,riders,random:R}),dt=1/30;F.begin();let jumps=[];
 while(!F.S.over){for(const r of F.S.riders){let w;if(r.me){if(!skill)continue;w=F.think({...r,temper:'corner',think:0,aim:null},dt,top);w.v=top*skill;w.turn=2.6;}else w=F.think(r,dt,top);
   const want=wrap(Math.atan2(w.x-r.x,w.z-r.z)-r.h),turn=w.turn*dt/(1+r.v*.045);r.h+=Math.max(-turn,Math.min(turn,want));r.v+=(w.v-r.v)*(1-Math.exp(-dt*1.8));r.x+=Math.sin(r.h)*r.v*dt;r.z+=Math.cos(r.h)*r.v*dt;}
  jumps.push(...F.step(dt).map(j=>({...j,t:F.S.t})));watch?.(F);}
 return {F,jumps,table:F.table(),place:F.table().find(r=>r.me).place};
}
test('every second of the light belongs to somebody, and it ends in time',()=>{for(const mode of Object.keys(MODES)){const {F,table}=evening(5,mode,.8);const sum=F.S.riders.reduce((a,r)=>a+r.held,0);assert(Math.abs(sum-LONG*MODES[mode].lights)<.01,mode+' '+sum);assert.equal(F.S.left,0);assert.equal(table.length,6);assert.equal(F.step(1).length,0,'nothing happens after the end');}});
test('nobody has two lights, and a new light is safe for a moment',()=>{for(let s=1;s<30;s++){const {jumps}=evening(s,'night',.8,F=>assert(F.S.riders.every(r=>r.glow===0||r.glow===1)));for(const k of[0,1]){const l=jumps.filter(j=>j.k===k);for(let i=1;i<l.length;i++)assert(l[i].t-l[i-1].t>1.85);}}});
test('they keep inside the lanterns and do not ride in one heap',()=>{let out=0,n=0,heap=0;for(let s=1;s<25;s++)evening(s,'dusk',.8,F=>{for(const r of F.S.riders){n++;if(Math.hypot(r.x,r.z)>RING+3)out++;}const o=F.S.riders;let close=0;for(let i=1;i<6;i++)for(let k=i+1;k<6;k++)if(Math.hypot(o[i].x-o[k].x,o[i].z-o[k].z)<1.6)close++;if(close>1)heap++;});assert(out/n<.01,'outside '+out/n);assert(heap/(n/6)<.12,'heap '+heap/(n/6));});
test('a fair game: somebody who rides well wins often, somebody who only rides along sometimes, and nobody always',()=>{
 const run=(mode,skill)=>{let win=0,three=0,held=0,j=0;const N=160;for(let s=1;s<=N;s++){const e=evening(s*77,mode,skill);win+=e.place===1;three+=e.place<=3;held+=e.F.mine().held;j+=e.jumps.length;}return {win:win/N,three:three/N,held:held/N,jumps:j/N};};
 const good=run('dusk',1),fair=run('dusk',.8),slow=run('dusk',.55),night=run('night',1);console.log(JSON.stringify({good,fair,slow,night}));
 assert(good.win>.35&&good.win<.95);assert(fair.win>.12&&fair.three>.45);assert(slow.three>.1);assert(night.win<good.win&&night.win>.12);for(const r of[good,fair,night])assert(r.jumps>9&&r.jumps<60,'how often it jumps '+r.jumps);});
test('who stands still is not without a chance to laugh: the light comes by now and then',()=>{let got=0;for(let s=1;s<60;s++){const {F}=evening(s,'dusk',0);got+=F.mine().runs>0;}assert(got>10,'only '+got);});
test('stamps for everybody',()=>{assert.deepEqual([1,2,3,4,5,6].map(p=>stamps(p,'dusk')),[8,6,5,4,3,3]);assert.equal(stamps(1,'night'),10);assert(NEAR>2&&NEAR<3.2);});
test('the best evening is written down: place and seconds of light, and an old save gets no empty rows',async()=>{const K=await import('../assets/ride-days/rules.mjs');const old=K.clean({stamps:5,opened:0,calm:{rounds:1,most:4,fast:0}});assert(!('dusk' in old)&&!('night' in old));
 let w=K.record(old,{mode:'dusk',given:4,time:21.4,stamps:5});assert(w.first&&w.rec.dusk.rounds===1&&w.rec.dusk.most===4&&w.rec.dusk.fast===21&&w.rec.stamps===10&&w.rec.calm.rounds===1);
 w=K.record(w.rec,{mode:'dusk',given:3,time:30,stamps:4});assert(w.quick&&!w.more&&w.rec.dusk.fast===30&&w.rec.dusk.most===4,'longer light counts, though the place was not better');w=K.record(w.rec,{mode:'dusk',given:6,time:12,stamps:8});assert(w.more&&!w.quick&&w.rec.dusk.fast===30&&w.rec.dusk.most===6);
 assert.deepEqual(K.clean(JSON.parse(JSON.stringify(w.rec))),w.rec);assert(K.coins(6,9,'night')>K.coins(6,9,'dusk')&&K.coins(6,9,'dusk')>K.coins(1,9,'dusk')&&K.coins(1,9,'dusk')>0);});
test('the meadow stays free of trees, and the riders come from the races',async()=>{const {readFileSync}=await import('node:fs'),{FIELD,FIREFLY_GLADES}=await import('../assets/ride-days/firefly-place.mjs'),{GLADES}=await import('../assets/shadow-clock/rules.mjs'),{RIDERS}=await import('../assets/race-riders.mjs');
 assert(GLADES.some(g=>g.x===FIELD.x&&g.z===FIELD.z&&g.r>=36&&g.trees)&&FIREFLY_GLADES.length===1);const src=readFileSync(new URL('../assets/ride-days/firefly-ride.js',import.meta.url),'utf8'),names=JSON.parse(src.match(/GUESTS=(\[[^\]]+\])/)[1].replace(/'/g,'"'));assert(names.length>=6&&names.every(n=>RIDERS[n]?.temper),'every guest is one of the race riders');});
