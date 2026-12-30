/* The three wishes of the week: who is wished for, how far a horse grants them, what that is worth. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as R from '../assets/race-wishes.mjs';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),weeks=[];for(let y=2026;y<2036;y++)for(let i=0;i<53;i++)weeks.push(y+'-'+i);
test('in every week every character and every strength is wished for in at least two races',()=>{
 for(const w of weeks){const all=R.weekOf(w),pers={},legs={};assert.deepEqual(Object.keys(all),Object.keys(R.TRACKS));
  for(const [id,r] of Object.entries(all)){for(const p of R.HEARTS[r.heart].pers)pers[p]=(pers[p]||0)+1;for(const k of r.legs)legs[k]=(legs[k]||0)+1;assert.equal(r.legs.length,2);assert.notEqual(r.legs[0],r.legs[1]);assert.ok(R.TRACKS[id].includes(r.legs[0]),w+' '+id);}
  assert.equal(Object.keys(pers).length,6);assert.ok(Math.min(...Object.values(pers))>=2,w);assert.equal(Object.keys(legs).length,5);assert.ok(Math.min(...Object.values(legs))>=2,w);}
});
test('the same week wishes the same on every device, the next week something else',()=>{
 assert.deepEqual(R.weekOf('2026-51'),R.weekOf('2026-51'));let same=0;for(let i=1;i<weeks.length;i++)if(JSON.stringify(R.weekOf(weeks[i]))===JSON.stringify(R.weekOf(weeks[i-1])))same++;assert.equal(same,0);
});
test('the characters are those of the game',()=>{
 const html=src('ranch3d.html'),at=html.indexOf('const PERS={'),block=html.slice(at,html.indexOf('};',at)),known=[...block.matchAll(/^ (\w+):\{emoji/gm)].map(m=>m[1]);assert.equal(known.length,6);
 const used=Object.values(R.HEARTS).flatMap(h=>h.pers);for(const p of known)assert.equal(used.filter(u=>u===p).length,2,p);assert.equal(used.length,12);
});
test('any horse can take the first step, the right horse the second',()=>{
 const wish={heart:'brave',legs:['speed','jump']};
 assert.deepEqual(R.steps(wish,{pers:'social',bond:0},{speed:3,jump:3}),[0,0,0]);
 assert.deepEqual(R.steps(wish,{pers:'social',bond:40},{speed:4,jump:6.9}),[1,1,1]);
 assert.deepEqual(R.steps(wish,{pers:'aloof',bond:0},{speed:7,jump:10}),[2,2,2]);
 assert.deepEqual(R.steps(wish,null,{}),[0,0,0]);assert.deepEqual(R.steps(null,{},{}),[0,0,0]);
 // a horse of level one may be trained to four
 assert.match(src('ranch3d.html'),/function statCap\(h\)\{return Math\.min\(10,4\+/);
});
test('each wish helps in its own way, and the full wish more than the first step',()=>{
 for(const k of Object.keys(R.LEGS)){const w={heart:'eager',legs:[k,k==='speed'?'jump':'speed']},h=s=>R.helps(w,[0,s,0]),name={speed:'pad',stamina:'drain',jump:'rail',accel:'start',agility:'gate'}[k];
  const v=[0,1,2].map(s=>h(s)[name]);assert.ok(v[0]!==v[1]&&v[1]!==v[2]&&Math.sign(v[1]-v[0])===Math.sign(v[2]-v[1]),k+v);
  for(const o of ['pad','drain','rail','start','gate'])if(o!==name)assert.equal(h(2)[o],h(0)[o],k+' does not touch '+o);}
 assert.deepEqual([0,1,2].map(s=>R.helps({heart:'eager',legs:['speed','jump']},[s,0,0]).calm),[0,1,2]);
});
test('a race pays once a week, and only the difference for a better horse',()=>{
 assert.deepEqual(R.pay([1,1,0],0),{points:2,c:60,g:0});assert.deepEqual(R.pay([1,1,0],2),{points:2,c:0,g:0});assert.deepEqual(R.pay([2,2,2],2),{points:6,c:120,g:2});assert.deepEqual(R.pay([2,2,2],6),{points:6,c:0,g:0});assert.deepEqual(R.pay([0,1,0],4),{points:4,c:0,g:0});
});
test('the page of the save begins anew with the week and believes no nonsense',()=>{
 assert.deepEqual(R.kept({week:'2026-51',got:{rr:4,zz:3,wt:99,pp:-2,bd:'x'}},'2026-51'),{week:'2026-51',got:{rr:4,wt:6}});
 assert.deepEqual(R.kept({week:'2026-50',got:{rr:4}},'2026-51'),{week:'2026-51',got:{}});assert.deepEqual(R.kept(null,'2026-51'),{week:'2026-51',got:{}});
});
test('what the help touches is really read in the race',()=>{
 assert.match(src('assets/features/course-engine.js'),/2\.2\+\(player\.padMore\|\|0\)/);assert.match(src('assets/features/course-engine.js'),/<4\.6\+\(c\.gateMore\|\|0\)/);
 assert.match(src('assets/features/race-cuts.js'),/KNOCK\*\(c\.railShare\?\?1\)/);assert.match(src('assets/features/events-pvp.js'),/c\.calm>0\)\{c\.calm--/);
 assert.match(src('assets/features/index.js'),/raceTogether,raceWishes,(rideDays,)?(showDay,)?(photoStudio,)?(shadowClock,)?(oldMine,)?(oldMaps,)?(riderRoad,)?(hobsRound,)?menuPolish/);
});
test('no emoji and no web of brackets reaches the page from a horse name',()=>{
 const f=src('assets/features/race-wishes.js');assert.match(f,/esc\(r\.say\)/);assert.match(f,/esc\(o\.name\)/);
});
