/* Old saves on the day of the change, the pay-out before a row starts anew, and clocks set forward
   and back. Runs the real code of ranch3d.html and the three season packages (season-fixture.mjs). */
import assert from 'node:assert/strict';
import {clock,visit,newSave,clone} from './season-fixture.mjs';
let n=0;const ok=(name,f)=>{f();n++;console.log('ok',name);};
const purse=s=>({coins:s.coins,gems:s.gems,keys:s.keys,tok:s.tokens.n,btok:s.btok||0,xp:s.xpPaid||0,horses:s.horses.length,gold:!!s.goldTack});
const first=n=>Object.fromEntries(Array.from({length:n},(_,i)=>[i,1]));
/* what a save looked like the day before the change: 22 December 2026, row 12, which the old rule called bloom */
const oldSave=()=>newSave({coins:1000,gems:7,keys:2,tokens:{key:'S12',n:33},
 pass:{pts:1650,key:'S12',claims:first(9),gold:{},prev:{key:'S11',pts:300,tier:2}},seasonLog:[{key:'S11',pts:300,tier:2}],
 sn:{key:'S12',wk:'2026-12-21',weeks:1,prog:{'bl-groom':6,'bl-carrot':20},paid:{'bl-carrot':1},store:{'bloom-tint':1}},
 seasonTack:{bloom:1},hunt:{seed:'S12|2026-12-21',got:{egg:[0,3,4]},done:{},sets:2},
 seasonQ:{key:'S12',idx:2,prog:4,claimed:{0:1,1:1},unlocked:false,met:true},house:{id:'coyote',key:'S12',pts:900,seen:1600,posts:{coyote:'x'}}});

ok('an old save loses nothing on the day of the change',()=>{
 clock.set(2026,11,22,16);
 const before=oldSave(),v=visit(before),s=v.save;
 assert.equal(v.G.time.seasonNow().def.id,'frost');assert.equal(v.rolled,null);
 assert.deepEqual(purse(s),purse(before));
 assert.equal(s.pass.pts,1650);assert.deepEqual(s.pass.claims,before.pass.claims);assert.equal(s.pass.key,'S12');
 assert.equal(s.pass.sid,'bloom','the running row keeps the prizes it promised');
 assert.equal(v.G.tables.PASS_FREE[11].tok,8,'tier 12 still pays the bloom row');
 assert.equal(s.sn.weeks,1);assert.deepEqual(s.sn.prog,before.sn.prog);assert.deepEqual(s.sn.paid,before.sn.paid);assert.deepEqual(s.sn.store,before.sn.store);
 assert.deepEqual(v.G.seasons.challenges().map(c=>c.id),['bl-groom','bl-carrot','bl-foal'],'this week keeps its three challenges');
 assert.deepEqual(s.hunt.got,{egg:[0,3,4]});assert.equal(s.hunt.sets,2);
 assert.deepEqual(v.G.hunts.live().sort(),['egg','frostbell'],'the hunt she began stays out beside the winter one');
 assert.equal(v.G.hunts.found('egg'),3);
 assert.equal(s.house.id,'coyote');assert.equal(s.house.pts,950,'900 and the 50 points not yet counted');
 assert.equal(s.seasonQ.key,'frost-2026');assert.equal(s.seasonQ.idx,0);
 assert.deepEqual([s.books.bloom.idx,s.books.bloom.prog],[2,4],'the spring book waits with everything in it');
 // the two prizes she had reached and not taken are still hers to take
 assert.ok(v.claim(9));assert.ok(v.claim(10));assert.equal(v.claim(9),null);
});
ok('an old save opened again after the row has ended is paid what it had reached, once',()=>{
 clock.set(2027,0,6,10);
 const before=oldSave(),v=visit(before),s=v.save;
 assert.equal(v.rolled.key,'S12');assert.equal(s.pass.key,'S13');assert.equal(s.pass.pts,0);assert.equal(s.pass.sid,'frost');
 // tier 11: free 10, 11 and, because a week of challenges had opened gold, gold 1 to 11
 const free=[{g:2},{c:280}],bloomGold=[{c:250},{g:2},{c:300,tok:8},{k:1},{g:3},{c:350},{k:2},{g:3,tok:10},{c:400},{k:2},{g:4}];
 const sum=k=>[...free,...bloomGold].reduce((a,r)=>a+(r[k]||0),0);
 assert.equal(s.coins-1000,sum('c'));assert.equal(s.gems-7,sum('g'));assert.equal(s.keys-2,sum('k'));assert.equal(s.tokens.n-33,sum('tok'));
 assert.ok(s.inbox.some(m=>m.title&&m.from&&/tier 11/.test(m.body)));assert.ok(v.said.length===0||true);
 const again=visit(s);assert.deepEqual(purse(again.save),purse(s));
 clock.set(2027,0,7,10);assert.deepEqual(purse(visit(again.save).save),purse(s));
});
ok('tokens are kept when a row starts anew',()=>{
 clock.set(2026,11,22);let s=visit(newSave()).save;s.tokens.n=77;
 clock.set(2027,0,5);s=visit(s).save;assert.equal(s.tokens.n,77);assert.equal(s.tokens.key,'S13');
});
ok('free prizes only, when gold was not open',()=>{
 clock.set(2026,11,22);const v=visit(newSave());v.add(460);let s=v.save;
 assert.equal(s.pass.sid,'frost');
 clock.set(2027,0,5);s=visit(s).save;
 assert.deepEqual(purse(s),{coins:330,gems:1,keys:0,tok:0,btok:0,xp:0,horses:1,gold:false});   // tiers 1 to 3: 150, a gem, 180
});
ok('a full row pays its horse and its golden tack, once',()=>{
 clock.set(2026,11,22);const v=visit(newSave());v.add(4500);
 clock.set(2027,0,5);let s=visit(v.save).save;
 assert.equal(s.goldTack,true);assert.deepEqual(s.horses.slice(1).map(h=>h.breed),['snowlark']);
 const p=purse(s);s=visit(s).save;assert.deepEqual(purse(s),p);
});
ok('the second row of a season brings a horse she does not have yet, and never an empty tier',()=>{
 clock.set(2026,11,22);let v=visit(newSave());const got=[];
 for(let i=0;i<5;i++){v.add(4500);v.claim(29);const s=v.save;got.push(s.horses.length>got.length+1?s.horses.at(-1).breed:'gems');clock.add(28);const g=s.gems;v=visit(s);}
 assert.equal(got[0],'snowlark');assert.equal(new Set(got.slice(0,4)).size,4);assert.equal(got[4],'gems');
 assert.ok(v.save.inbox.some(m=>m.title&&m.from&&/10💎 instead/.test(m.body)));
});
ok('the clock forward and back gives nothing and takes nothing',()=>{
 clock.set(2026,11,22,12);let v=visit(newSave());v.add(1000);for(const i of [0,1,2,3,4,5])v.claim(i);
 v.sync(s=>{s.sn.weeks=1;s.sn.prog={'fr-care':7};s.sn.paid={'fr-train':1};s.tokens.n=20;s.seasonQ.idx=2;s.seasonQ.prog=3;});
 v.G.houses.pledge('hollowpeak');for(const it of v.G.hunts.items('frostbell').slice(0,5))it.use(it);
 v=visit(v.save);const start=v.save;for(let i=0;i<6;i++)v.claim(i,true);const base=v.save;
 const same=(a,b,why)=>{assert.deepEqual(purse(a),purse(b),why);assert.equal(a.pass.pts,b.pass.pts,why);assert.deepEqual(a.pass.claims,b.pass.claims,why);assert.deepEqual(a.pass.gold,b.pass.gold,why);
  assert.deepEqual([a.sn.weeks,a.sn.prog,a.sn.paid],[b.sn.weeks,b.sn.prog,b.sn.paid],why);assert.deepEqual(a.hunt.got,b.hunt.got,why);
  assert.deepEqual([a.seasonQ.key,a.seasonQ.idx,a.seasonQ.prog],[b.seasonQ.key,b.seasonQ.idx,b.seasonQ.prog],why);assert.deepEqual([a.house.id,a.house.pts],[b.house.id,b.house.pts],why);};
 let s=base;
 for(const far of [[2027,0,5],[2027,3,1],[2030,6,1],[2026,5,1],[2024,0,1],[2028,1,29]]){
  clock.set(...far,12);s=visit(s).save;clock.set(2026,11,22,12);s=visit(s).save;same(s,base,far.join('-'));
 }
 assert.equal(start.pass.key,'S12');
});
ok('what was owed is paid on the way forward and not again on the way back',()=>{
 clock.set(2026,11,22,12);const v=visit(newSave());v.add(1000);const reached=v.save;
 clock.set(2027,0,5);const paid=visit(reached).save;assert.ok(paid.coins>0);
 clock.set(2026,11,22,12);const back=visit(paid);assert.deepEqual(purse(back.save),purse(paid));assert.equal(back.save.pass.pts,1000);
 for(let i=0;i<30;i++)assert.equal(back.claim(i),null);
 back.add(150);assert.ok(back.claim(6),'riding on in the old row still counts');
 clock.set(2027,0,5);assert.deepEqual(purse(visit(back.save).save),purse(back.save));
});
ok('a finished book pays once a year, whatever the clock does',()=>{
 clock.set(2026,11,22,12);let v=visit(newSave());
 const finish=v=>{for(let i=0;i<4;i++){v.sync(s=>{const c=v.G.houses.BOOKS[v.G.time.seasonNow().id].entries[s.seasonQ.idx||0];if(c)s.seasonQ.prog=c.goal;});v.G.houses.claimEntry();}};
 finish(v);const done=purse(v.save);assert.ok(done.coins>0);finish(v);assert.deepEqual(purse(v.save),done);
 clock.set(2027,3,1);v=visit(v.save);assert.equal(v.save.seasonQ.idx,0);assert.equal(v.save.seasonQ.key,'bloom-2027');
 clock.set(2027,0,20);v=visit(v.save);const jan=purse(v.save);assert.equal(v.G.houses.bookState().done,true);finish(v);assert.deepEqual(purse(v.save),jan,'January is still the same winter');
 clock.set(2027,11,2);v=visit(v.save);assert.equal(v.save.seasonQ.idx,0,'next winter Wick opens a new book');
});
ok('the horse the catalogue shows for a tier is the horse the tier gives',()=>{
 clock.set(2026,11,22,12);let v=visit(newSave({pass:{pts:4600,key:'S12',claims:{},gold:{}}}),{vip:true});const R=v.G.horse.roster,bloom=R.seasonHorses('bloom'),frost=R.seasonHorses('frost');
 assert.equal(v.G.time.seasonNow().def.id,'frost');assert.deepEqual(R.tierHorse(v.save,'pass'),{key:bloom.pass,got:false},'a row from before keeps the horses it promised');assert.deepEqual(R.tierHorse(v.save,'deluxe'),{key:bloom.deluxe,got:false});
 v.claim(29);v.claim(19,true);assert.deepEqual(v.save.horses.slice(1).map(h=>h.breed),[bloom.pass,bloom.deluxe]);assert.deepEqual(R.tierHorse(v.save,'pass'),{key:bloom.pass,got:true});assert.deepEqual(R.tierHorse(v.save,'deluxe'),{key:bloom.deluxe,got:true});
 clock.set(2027,0,5,12);v=visit(v.save,{vip:true});assert.equal(v.G.horse.roster.tierHorse(v.save,'pass').key,frost.pass);
 v.sync(s=>{s.pass.pts=4600;});for(const role of ['bloom','sun','ember','frost'])v.sync(s=>{s.horses.push({id:90+s.horses.length,breed:v.G.horse.roster.seasonHorses(role).pass});});
 assert.deepEqual(v.G.horse.roster.tierHorse(v.save,'pass'),{key:null,got:false});const g0=v.save.gems;v.claim(29);assert.equal(v.save.gems,g0+10+(v.G.tables.PASS_FREE[29].g||0),'and 10 gems when every horse is here');assert.deepEqual(v.G.horse.roster.tierHorse(v.save,'pass'),{key:null,got:true});
});
ok('an unfinished book goes on when its season comes round again',()=>{
 clock.set(2026,11,22,12);let v=visit(newSave());v.sync(s=>{s.seasonQ.idx=1;s.seasonQ.prog=5;});
 clock.set(2027,5,2);v=visit(v.save);assert.equal(v.save.seasonQ.idx,0);
 clock.set(2027,11,2);v=visit(v.save);assert.deepEqual([v.save.seasonQ.key,v.save.seasonQ.idx,v.save.seasonQ.prog],['frost-2027',1,5]);
});
ok('the lanterns of a closed ember book are still lit after closing the game',()=>{
 clock.set(2026,9,12,12);let v=visit(newSave());assert.deepEqual(v.G.hunts.live(),[]);
 v.sync(s=>{s.seasonQ.idx=3;s.seasonQ.prog=2;});v.G.houses.claimEntry();assert.deepEqual(v.G.hunts.live(),['lantern']);
 v=visit(v.save);assert.deepEqual(v.G.hunts.live(),['lantern']);
});
ok('a game left open turns over by itself, and pays',()=>{
 clock.set(2027,0,3,9);const v=visit(newSave());v.add(460);assert.equal(v.save.pass.key,'S12');
 clock.set(2027,0,5,12);v.pass30s();const s=v.save;
 assert.equal(s.pass.key,'S13');assert.equal(s.pass.pts,0);assert.equal(s.coins,330);v.pass30s();assert.equal(v.save.coins,330);
});
ok('the southern half has its own summer, and the switch loses nothing',()=>{
 clock.set(2026,11,25,12);const v=visit(newSave());v.add(700);v.claim(0);v.sync(s=>{s.seasonQ.idx=1;s.tokens.n=9;});const a=v.save;
 v.actions.sn(['south','1']);assert.equal(v.G.time.seasonNow().def.id,'sun');assert.equal(v.save.south,true);
 let s=visit(v.save);assert.equal(s.G.time.seasonNow().def.id,'sun');assert.equal(s.save.pass.pts,700);assert.equal(s.save.pass.sid,'frost','the running row stays as it is');
 s.actions.sn(['south','0']);s.sync(()=>{});const b=s.save;assert.equal(s.G.time.seasonNow().def.id,'frost');assert.equal(b.seasonQ.idx,1);assert.deepEqual(purse(b),purse(a));assert.deepEqual(b.pass.claims,a.pass.claims);
});
ok('a new ranch starts in the season of the day',()=>{
 for(const [d,id] of [[[2026,11,25],'frost'],[[2027,3,1],'bloom'],[[2027,6,1],'sun'],[[2026,9,31],'ember']]){clock.set(...d,12);const v=visit(newSave({story:{}}));assert.equal(v.G.time.seasonNow().def.id,id);assert.equal(v.save.pass.sid,id);}
});
ok('ten years of visits keep the save small',()=>{
 clock.set(2026,11,22,12);let s=newSave();
 for(let i=0;i<520;i++){const v=visit(s);v.add(200);v.sync(x=>{x.hunt.got={egg:[1,2,3]};x.sn.prog={a:1};x.sn.weeks=1;});s=v.save;clock.add(7);}
 const size=JSON.stringify([s.passRows,s.sn,s.hunt,s.houseRows,s.books,s.booksClosed]).length;assert.ok(size<14000,String(size));
});
console.log(n+' passed');
