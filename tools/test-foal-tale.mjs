/* The Foal Who Learns to Fly: its rules, its words, its places, and the whole tale played from a fresh save to the end,
 * twice, with different luck in the air, to show that luck and gems have no part in it. node tools/test-foal-tale.mjs */
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
import {taleGame,warmTale} from './foal-tale-game.mjs';import {createPilot} from './foal-tale-pilot.mjs';
import * as R from '../assets/foal-tale-rules.mjs';import {PLACES,STARTS,STALL,inStall,taleGlade,clearTaleGlades} from '../assets/foal-tale-places.mjs';import {WORDS,WHO,allLines,CARD,VERBS,HOW,NAMES} from '../assets/foal-tale-words.mjs';
import {ground,wet,thing} from './air-school/land.mjs';
const V='?v=foal-tale-1',root=fileURLToPath(new URL('../',import.meta.url)),only=process.argv[2]||'';let n=0;
const test=async(name,f)=>{if(only&&!name.includes(only))return;try{await f();n++;console.log('ok  '+name);}catch(e){console.error('NOT '+name);console.error(e);process.exitCode=1;}};
let seed=7;const rnd=()=>((seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff);
// ---------------------------------------------------------------- the rules
await test('one step after another, twelve chapters, never back',()=>{
 let t=R.taleBegin(R.emptyTale(),5),k=0;assert.equal(t.ch,1);const seen=[];while(t.ch<R.DONE){seen.push(t.ch+t.step);const u=R.nextStep(t,9);assert.ok(u.ch>t.ch||u.ch===t.ch&&R.chapterOf(t.ch).steps.indexOf(u.step)===R.chapterOf(t.ch).steps.indexOf(t.step)+1);t=u;assert.ok(++k<200);}
 assert.equal(k,R.TALE.reduce((a,c)=>a+c.steps.length,0));assert.equal(new Set(seen).size,k);assert.deepEqual(t.book,[1,2,3,4,5,6,7,8,9,10,11,12]);assert.equal(t.done,9);assert.equal(R.nextStep(t),t);assert.equal(R.notchesAt(13),4);assert.equal(R.progress(t),1);
});
await test('she grows over a night, never while anybody looks',()=>{let was=1;for(const c of R.TALE)for(const s of c.steps){const b=R.bodyAt(c.ch,s);assert.ok(b>=was&&b<=was+1,c.id+s);if(b>was)assert.ok(['notch2','notch3','water'].includes(s));was=b;}assert.equal(was,4);});
await test('five hundred broken saves become a tale that can be told',()=>{
 const bits=[null,undefined,NaN,-1,1e9,'x','',{},[],true,3,'rook','wing',[1,2,99,'a'],[3],{x:1},{x:'a',z:2}],keys=[...Object.keys(R.emptyTale()),'mine'];
 for(let i=0;i<500;i++){const raw=i%9===0?bits[i%bits.length]:Object.fromEntries(keys.filter(()=>rnd()<.6).map(k=>[k,bits[Math.floor(rnd()*bits.length)]]));const t=R.sanitizeTale(raw);
  assert.ok(Number.isInteger(t.ch)&&t.ch>=0&&t.ch<=13);if(t.ch>0&&t.ch<13)assert.ok(R.chapterOf(t.ch).steps.includes(t.step));else assert.equal(t.step,'');assert.ok(t.book.every(c=>c<t.ch));assert.ok(t.scarf===null||R.SCARVES.includes(t.scarf));if(t.ch>4)assert.ok(t.scarf);assert.deepEqual(R.sanitizeTale(t),t);JSON.stringify(t);}
 const kept=R.sanitizeTale({v:2,ch:3,step:'door',book:[1,2],later:{a:1}});assert.deepEqual([kept.v,kept.later.a,kept.step],[2,1,'door']);assert.equal(R.sanitizeTale({ch:2,book:[1,2,3,4,5]}).ch,6,'a chapter that is told stays told');
});
await test('who may find her',()=>{
 const rows=[{label:'a'},{label:'Visit Loon Lake'},{label:'b'}];assert.equal(R.taleOpen({story:{idx:0,era:2},mig:{'sq-init':1,'sq-prologue':1},stats:{dist:10}},rows,0),false);assert.equal(R.taleOpen({story:{idx:2,era:2},stats:{}},rows,2),true);assert.equal(R.taleOpen({story:{idx:0,era:2},mig:{'sq-init':1,'sq-prologue':1},stats:{dist:6100}},rows,0),true);assert.equal(R.taleOpen({horses:[{id:1}],coins:9},rows,0),true,'an old save from before the story');assert.equal(R.taleOpen({foalTale:{ch:4}},[],0),true);
});
await test('she comes into the stable once, and is never lost',()=>{
 let made=0;const grant=(s,breed,o)=>{made++;const h={id:s.nextId++,breed,name:o.name,colors:o.colors,wings:true,...o.extra};s.horses.push(h);return h;};
 for(const coat of R.COATS){const s={nextId:5,gems:3,horses:Array.from({length:60},(_,i)=>({id:100+i})),foalTale:{ch:12,step:'name',scarf:'red'}};made=0;const a=R.adoptTale(s,grant,{coat,name:' <b>Wind"y  Girl</b> forever'});assert.equal(a.already,false);assert.equal(s.horses.length,61);const h=s.horses.at(-1);assert.deepEqual([h.breed,h.wings,h.scarf,h.taleFoal,h.sex,s.gems],['pegasus',true,'red',true,'f',3]);assert.ok(h.name.length<=14&&!/[<>"]/.test(h.name));assert.equal(h.colors.body,R.coatTraits(coat).colors.body);assert.ok(R.adopted(s));
  const b=R.adoptTale(s,grant,{coat:'night',name:'Other'});assert.equal(b.already,true);assert.equal(b.horse,h);assert.equal(made,1);s.foalTale.horseId=null;R.adoptTale(s,grant,{});assert.equal(s.foalTale.horseId,h.id);assert.equal(made,1,'a note that was lost finds her again');}
 assert.equal(R.adopted({foalTale:{horseId:5},horses:[]}),false);
});
// ---------------------------------------------------------------- the words
await test('short, warm, easy words, and nobody unknown says them',()=>{
 const L=allLines();assert.ok(L.length>100);for(const [path,who,text]of L){assert.ok(text.length&&text.length<=60,path+' '+text);assert.ok(who===''||WHO[who],path);assert.ok(!/[!]{2}|\p{Extended_Pictographic}/u.test(text),path);assert.ok(!/gem|coin|buy|hurry|minutes left/i.test(text),path);}
 for(const c of R.TALE){assert.ok(c.title.length<34&&c.line.length<62);assert.ok(STARTS[c.id]&&PLACES[STARTS[c.id][0]]);}for(const v of Object.values(VERBS))assert.ok(v.length<21);
});
await test('every place is dry land where somebody can stand',()=>{
 for(const [k,p]of Object.entries(PLACES))for(const q of Array.isArray(p)?p:[p]){assert.ok(Number.isFinite(ground(q.x,q.z)),k);if(!['splashWater','lip','bridge','drink','hill'].includes(k))assert.ok(!wet(q.x,q.z)||ground(q.x,q.z)>-.35,k+' is under water '+ground(q.x,q.z));}
 for(let i=1;i<PLACES.rise.length;i++)assert.ok(ground(PLACES.rise[i].x,PLACES.rise[i].z)<ground(PLACES.rise[i-1].x,PLACES.rise[i-1].z)+.05,'the rise goes down');
 const d=inStall(0,1.4);assert.ok(d.z<STALL.z-1,'the door of the old stall looks north');
});
// ---------------------------------------------------------------- what it may never do
await test('no luck, no gems, no waiting clock anywhere in the tale',()=>{
 const files=fs.readdirSync(root+'assets').filter(f=>/^foal-tale|^tale-hands/.test(f)&&/\.m?js$/.test(f)).map(f=>'assets/'+f).concat('assets/features/foal-tale.js');assert.ok(files.length>10);
 for(const f of files){const s=fs.readFileSync(root+f,'utf8');assert.ok(!/Math\.random|crypto\.getRandom/.test(s),f+' asks for luck');assert.ok(!/\bgems?\b|spendGems|\.coins|payReward/i.test(s),f+' speaks of gems or coins');assert.ok(!/setInterval|getTime\(|Date\.now\(\)\s*[-<>]|[-<>]\s*Date\.now\(\)/.test(s),f+' watches a clock');assert.ok(!/https?:\/\//.test(s),f+' asks somebody outside');}
 assert.ok(fs.statSync(root+'assets/features/foal-tale.js').size<12000,'the part that is always there stays small');
});
await test('the lines in the game itself',()=>{const h=fs.readFileSync(root+'ranch3d.html','utf8');assert.ok(h.includes("if(h.taleFoal){msg='She is family. She is not for sale.'"));assert.ok(/setSky:\(mode,sec\)=>/.test(h)&&/ctx:\(\)=>SOUND\.ctx/.test(h));const i=fs.readFileSync(root+'assets/features/index.js','utf8');assert.ok(/airSchool,foalTale,(wreathRoad,)?(letterDay,)?(hoofPrints,)?noEmoji/.test(i));});
// ---------------------------------------------------------------- the whole tale
const listeners={keydown:[],keyup:[],blur:[]};globalThis.addEventListener=(k,f)=>listeners[k]?.push(f);globalThis.removeEventListener=(k,f)=>{const l=listeners[k],i=l?.indexOf(f);if(i>=0)l.splice(i,1);};
const key=(k,code)=>[...listeners[k]].forEach(g=>g({code}));
const air=await import('../assets/features/air-school.js'),part=await import('../assets/features/foal-tale.js');await warmTale();
/* Opens the game with this save, as a visit or a reload does, and hands it to somebody who plays by looking. */
async function visit(save,opt={}){
 for(const l of Object.values(listeners))l.length=0;const f=await taleGame({save,...opt});if(typeof save==='string')f.save=JSON.parse(save);air.install(f.G);part.install(f.G);let turning=0;const D=()=>f.G.foalTale.qa.director();
 const pilot=createPilot(f.G,D,{press:on=>D().hands.press(on),stroke:s=>{const c=s>0?'KeyD':'KeyA';key('keydown',c);key('keyup',c);},turn:v=>{if(v===turning)return;if(turning)key('keyup',turning>0?'KeyD':'KeyA');turning=v;if(v)key('keydown',v>0?'KeyD':'KeyA');},go(h,d){f.P.heading+=Math.atan2(Math.sin(h-f.P.heading),Math.cos(h-f.P.heading))*.35;f.keys.fwd=true;f.keys.run=d>7;},stop(){f.keys.fwd=f.keys.up=f.keys.down=false;f.keys.turn=0;if(turning){key('keyup',turning>0?'KeyD':'KeyA');turning=0;}},fly(o){f.keys.fwd=false;f.keys.up=!!o.up;f.keys.down=!!o.down;f.keys.turn=o.turn;}});
 await f.play(3);await f.G.foalTale.open();const o={f,G:f.G,D,pilot,trace:[],with:0,far:0,said:new Set(),
  async until(stop,max=2400){const t0=f.time;while(f.time-t0<max){const s=f.G.foalTale.state(),now=s.ch+'.'+s.step;if(o.trace.at(-1)!==now)o.trace.push(now);if(stop(s))return true;const d=D();if(d&&!d.run&&!d.ui.starting&&!d.ui.paged&&d.idle())await f.G.foalTale.go();
   await f.play(.5,()=>{pilot.step(1/30);const q=f.G.foalTale.state(),k=q.ch+'.'+q.step;if(o.trace.at(-1)!==k)o.trace.push(k);const x=D().snapshot();if(x.with&&x.foal?.shown){o.with++;const g=Math.hypot(D().foal.pos.x-f.P.pos.x,D().foal.pos.z-f.P.pos.z);if(g>12)o.far++;}if(D().ui.said)o.said.add(D().ui.said);return !!stop(q);});
   if(D()?.trouble)throw Error('trouble '+D().trouble);assert.ok(pilot.stuck<90,'stuck at '+pilot.hist.at(-1));}return false;}};
 return o;
}
const FRESH={story:{idx:2,era:2},mig:{'sq-init':1,'sq-prologue':1},stats:{dist:900}};
const every=R.TALE.flatMap(c=>c.steps.map(s=>c.ch+'.'+s)).concat('13.');
let first=null;
await test('the whole tale from a fresh save to the end; no gem is spent, no luck decides anything',async()=>{
 const luck=Math.random,runs=[];
 for(const kind of ['half','low','wild']){
  let asked=0,mine=0,s=kind==='wild'?99:1;Math.random=()=>{asked++;const at=(Error().stack||'').split('\n').slice(2,4).join('');if(/foal-tale|tale-hands/.test(at))mine++;s=(s*16807)%2147483647;return kind==='half'?.5:kind==='low'?0:s/2147483647;};
  try{const v=await visit(FRESH),b=JSON.parse(v.f.text);assert.ok(await v.until(q=>q.done),'it comes to an end');const e=JSON.parse(v.f.text);
   assert.deepEqual([e.gems,e.coins],[b.gems,b.coins],'nothing was paid');assert.equal(mine,0,'the tale asked for luck');assert.equal(e.horses.length,b.horses.length+1);assert.equal(v.f.granted,1);const h=e.horses.at(-1);assert.ok(h.taleFoal&&h.wings&&h.breed==='pegasus'&&h.name==='Lark'&&h.scarf==='blue');assert.equal(e.foalTale.horseId,h.id);assert.equal(v.G.horse.ridden().id,h.id,'you ride her');assert.equal(v.P?.flying||false,false);
   assert.deepEqual(v.trace.filter(x=>x!=='1.'&&x!=='0.'),every,'every step once, in order');assert.equal(v.far,0,'when it says she is with you, she is');assert.ok(v.with>300,'she walked with you for '+v.with);runs.push({trace:v.trace.join(' '),horse:JSON.stringify({...h}),said:[...v.said].sort().join('|')});first||=e;}
  finally{Math.random=luck;}
 }
 assert.equal(runs[0].trace,runs[1].trace);assert.equal(runs[0].trace,runs[2].trace);assert.equal(runs[0].horse,runs[1].horse);assert.equal(runs[0].horse,runs[2].horse);assert.equal(runs[0].said,runs[2].said,'the same words whatever the luck');
});
await test('after the end she is there on every visit, and is given only once',async()=>{const v=await visit(JSON.stringify(first));assert.equal(v.G.foalTale.state().done,true);const e=JSON.parse(v.f.text);assert.equal(e.horses.filter(h=>h.taleFoal).length,1);assert.equal(v.G.foalTale.card().pct,100);assert.equal(v.G.foalTale.row(),'');});
await test('closing the game in the middle of every chapter loses nothing',async()=>{
 let save=JSON.stringify({horses:[{id:1,name:'Bramble',breed:'bay-sporthorse',colors:{}}],nextId:2,gems:40,coins:500,...FRESH});
 for(let ch=1;ch<=12;ch++){const c=R.chapterOf(ch),mid=c.steps[Math.min(c.steps.length-1,1+Math.floor(c.steps.length/2))];const v=await visit(save);assert.equal(Math.max(1,v.G.foalTale.state().ch),ch,'back in chapter '+ch);assert.ok(await v.until(s=>s.ch===ch&&s.step===mid),ch+' '+mid);await v.f.play(1.3,()=>v.pilot.step(1/30));const cut=v.f.text;
  const w=await visit(cut);const s=w.G.foalTale.state();assert.ok(s.ch===ch&&c.steps.indexOf(s.step)>=c.steps.indexOf(mid),'after the reload '+ch+' '+s.step);assert.ok(await w.until(s=>s.ch>ch),'and on to the end of '+ch);save=w.f.text;}
 const e=JSON.parse(save);assert.equal(e.foalTale.ch,13);assert.deepEqual([e.gems,e.coins,e.horses.length],[40,500,2]);
});
await test('something else in between breaks nothing',async()=>{
 for(let ch=1;ch<=12;ch++)for(const what of ['later','race','travel','ride']){
  const c=R.chapterOf(ch),v=await visit({...FRESH,foalTale:R.sanitizeTale({opened:1,ch,scarf:'red',step:c.steps[Math.min(1,c.steps.length-1)],book:R.TALE.filter(x=>x.ch<ch).map(x=>x.ch)})}),f=v.f;assert.ok(await v.until(()=>v.D()?.run&&v.D().run.t>2.5,60),what+' '+ch);const col=f.colliders.length,sun=f.weather;void sun;
  if(what==='later')v.G.run('escape');if(what==='race')f.course={id:'x'};if(what==='travel'){f.P.pos.x=180;f.P.pos.z=-160;}if(what==='ride')f.vehicle={k:1};
  await f.play(2);const D=v.D();assert.equal(D.run,null,what+' ends the scene in '+ch);assert.equal(f.locks.size,0,'the reins are free');assert.equal(D.trouble,'');assert.equal(D.cam.on,false);assert.equal(f.weather,'clear');assert.ok(f.colliders.filter(c=>c.x===-3&&c.z===-26&&c.r===2.1).length===1,'the old stall is whole again');assert.ok(col>=0);
  for(const n of v.G.world.npcList){const h={rook:[26,22],wren:[-11,-15.8],june:[9,-9]}[n.def.id];assert.ok(Math.hypot(n.g.position.x-h[0],n.g.position.z-h[1])<.01,n.def.id+' is home again');}
  const s=v.G.foalTale.state();assert.equal(s.ch,ch);f.course=null;f.vehicle=null;await f.play(1);assert.ok(await v.until(q=>q.ch>ch||q.step!==s.step,400),'it goes on after '+what+' in '+ch);
 }
});
await test('the ways of the tale keep clear of every wall, fence and post of the ranch',()=>{
 const F=JSON.parse(fs.readFileSync(new URL('./foal-tale-fences.json',import.meta.url),'utf8')),room=(x,z)=>{let m=99;for(const [a,b,c,d]of F.walls){const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(x-a-dx*t,z-b-dz*t));}for(const [a,b,r]of F.posts)m=Math.min(m,Math.hypot(x-a,z-b)-r);return m;};
 for(const k of ['way','way8','search','rise','hill','bank']){const l=PLACES[k];let least=99;for(let i=1;i<l.length;i++)for(let q=0;q<=40;q++){const t=q/40;least=Math.min(least,room(l[i-1].x+(l[i].x-l[i-1].x)*t,l[i-1].z+(l[i].z-l[i-1].z)*t));}assert.ok(least>.95,k+' '+least.toFixed(2));}
});
await test('asked to come along, she really is beside you: through the yard, on foot and riding, and home again',async()=>{
 const v=await visit({...FRESH,foalTale:R.sanitizeTale({opened:1,ch:5,scarf:'blue',book:[1,2,3,4]})}),f=v.f,G=v.G,D=v.D(),w=[[-4,-34],[12,-33.5],[22.5,-23],...PLACES.way.slice(1,-2).map(p=>[p.x,p.z]).reverse()];
 const go=async(x,z,run,each)=>{for(let k=0;k<40;k++){if(Math.hypot(x-f.P.pos.x,z-f.P.pos.z)<1.5)return;await f.play(1,()=>{f.P.heading+=Math.atan2(Math.sin(Math.atan2(x-f.P.pos.x,z-f.P.pos.z)-f.P.heading),Math.cos(Math.atan2(x-f.P.pos.x,z-f.P.pos.z)-f.P.heading))*.3;f.keys.fwd=true;f.keys.run=run;each();});}throw Error('did not get to '+x+' '+z);};
 f.P.pos.x=-6;f.P.pos.z=-38;await f.play(3);assert.ok(D.foal.shown);G.onFoot.dismount();await go(-4,-33,false,()=>{});f.keys.fwd=false;await f.play(1);const t=f.G.world.things.find(t=>t.id==='tale-foal');assert.ok(t&&/Come along/.test(t.label()));assert.equal(G.foalTale.state().where,CARD.stall);t.use();await f.play(4);assert.equal(G.foalTale.state().where,CARD.with);
 let worst=0,sum=0,k=0;const look=()=>{const g=Math.hypot(D.foal.pos.x-f.P.pos.x,D.foal.pos.z-f.P.pos.z);if(G.foalTale.state().with||D.life.following){worst=Math.max(worst,g);sum+=g;k++;}};
 for(const [x,z]of w)await go(x,z,false,look);const walk=[worst,sum/k];worst=sum=k=0;for(const [x,z]of [...w].reverse())await go(x,z,true,look);const jog=[worst,sum/k];worst=sum=k=0;G.onFoot.mount({here:true});for(const [x,z]of w)await go(x,z,false,look);const trot=[worst,sum/k];worst=sum=k=0;for(const [x,z]of [...w].reverse())await go(x,z,true,look);const gallop=[worst,sum/k];
 console.log('    metres between you, most and mean: walk '+walk.map(x=>x.toFixed(1))+'  jog '+jog.map(x=>x.toFixed(1))+'  trot '+trot.map(x=>x.toFixed(1))+'  gallop '+gallop.map(x=>x.toFixed(1)));assert.ok(D.life.following);assert.ok(walk[0]<6&&jog[0]<10&&trot[0]<12&&gallop[1]<14);
 f.P.pos.x=170;f.P.pos.z=-150;f.keys.fwd=false;await f.play(3);assert.equal(D.life.following,false,'far from home she turns back');f.P.pos.x=-6;f.P.pos.z=-40;await f.play(8);assert.ok(Math.hypot(D.foal.pos.x-PLACES.home.x,D.foal.pos.z-PLACES.home.z)<4,'and is at the old stall again');
});
await test('a full or closed storage: she is not lost and not doubled',async()=>{
 let shut=false;const v=await visit({...FRESH,foalTale:R.sanitizeTale({opened:1,ch:12,step:'name',coat:'rain',scarf:'green',book:[1,2,3,4,5,6,7,8,9,10,11]})},{noStorage:()=>shut});shut=true;let tries=0;await v.until(()=>{if(v.D()?.ui.asked?.verb==='again'){tries++;return true;}return false;},120);assert.ok(tries,'it says so and asks again');assert.equal(JSON.parse(v.f.text).horses.length,1);shut=false;assert.ok(await v.until(s=>s.step==='notch4',60));const h=JSON.parse(v.f.text).horses;assert.equal(h.filter(x=>x.taleFoal).length,1);assert.equal(h.at(-1).mark,'dapple');
});
await test('trees are planted anew on every visit: none of them ever stands where the tale is told',()=>{
 for(const [k,p]of Object.entries(PLACES))for(const q of Array.isArray(p)?p:[p])assert(taleGlade(q.x,q.z,-2),k+' has no open glade');
 let seed=5;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32,plants={oak:[],pine:[],bush:[],boulder:[]},colliders=[];for(let i=0;i<4000;i++){const a=rnd()*6.283,r=33+rnd()*415,x=Math.cos(a)*r,z=Math.sin(a)*r,name=['oak','pine','bush','boulder'][i%4],p={x,z};plants[name].push(p);if(name!=='bush')colliders.push({x,z,r:.8});}
 const kept={x:200,z:200};plants.oak.push(kept);const gone=clearTaleGlades(plants,colliders);assert(gone>20&&gone<240,gone+' of 4000 gone');assert(plants.oak.includes(kept));
 for(const l of Object.values(plants))for(const p of l)assert(!taleGlade(p.x,p.z,0));assert.equal(colliders.length,plants.oak.length+plants.pine.length+plants.boulder.length-1);
});
console.log(n+' checks'+(process.exitCode?', not all good':' good'));process.exit(process.exitCode||0);
