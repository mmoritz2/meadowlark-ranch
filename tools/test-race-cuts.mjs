import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CUTS,CUT_TRACKS,KNOCK,HIGHER,cutOf,along,nearest,clears,daring,cutLine} from '../assets/race-cuts.mjs';
import {layWay,RIDERS} from '../assets/race-riders.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('ranch3d.html'),roster=read('assets/features/horse-roster.js');
const ROUTES=Function('return {'+html.match(/const RACE_ROUTES=\{([\s\S]*?)\n\};/)[1]+'}')();ROUTES.ll=JSON.parse(roster.match(/T\.RACE_ROUTES\.ll=(\[\[.*?\]\]);/)[1]);
const RACES=[['rr'],['r1'],['r1',true],['pp'],['bd'],['wt'],['ll']],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b);

test('every race has a short cut, and it stands at gates that are really there',()=>{
 assert.deepEqual(Object.keys(CUTS).sort(),Object.keys(ROUTES).sort());
 for(const [route,rev] of RACES){let r=ROUTES[route];const c=CUTS[route];assert.deepEqual(c.round,r.slice(c.skip-1,c.skip+2),route+' moved');
  if(rev)r=[...r].reverse();const cut=cutOf(route,rev,r.length);assert.deepEqual([r[cut.from],r[cut.skip],r[cut.to]],rev?[...c.round].reverse():c.round);assert.ok(cut.from>=0&&cut.to<r.length,'neither start nor finish may be left out');}
 assert.equal(cutOf('xc1',false,7),null);assert.equal(cutOf('gt',false,12),null);
});
test('it saves a corner, but no more than a mistake costs',()=>{
 for(const [route,rev] of RACES){const cut=cutOf(route,rev,ROUTES[route].length);assert.ok(cut.saves>8&&cut.saves<23,route+' saves '+cut.saves.toFixed(1));
  // a horse at nine metres a second; the wide gates give part of the corner away already
  const won=(cut.saves-4)/9;assert.ok(won<2.2*cut.fences.length,route);assert.ok(won<KNOCK+1.1);assert.ok(cut.fences.length===(cut.saves>19?2:1),route+': the longest way round is worth two fences');}
 assert.ok(HIGHER>1);
});
test('the fences stand square to the way, with room before, between and after them',()=>{
 for(const [route,rev] of RACES){const cut=cutOf(route,rev,ROUTES[route].length);let at=0;
  for(const [i,f] of cut.fences.entries()){assert.ok(f.at-at>=(i?20:16),route+' has only '+(f.at-at).toFixed(1)+' m before fence '+i);at=f.at;
   for(const [a,b] of [[cut.pts[i],cut.pts[i+1]],[cut.pts[i+1],cut.pts[i+2]]]){const h=Math.atan2(b[0]-a[0],b[1]-a[1]),d=Math.abs(Math.atan2(Math.sin(h-f.rotY),Math.cos(h-f.rotY)));assert.ok(d<.62,route+' comes in at a slant of '+d.toFixed(2));}}
  assert.ok(cut.length-at>14,route);const s=cut.sign;assert.ok(nearest(cut,s.x,s.z)[1]>1.9,route+': the signpost stands in the way');
  const a=cut.pts[0],b=ROUTES[route][rev?ROUTES[route].length-1-cut.skip:cut.skip],l=far(a,b),off=Math.abs((s.x-a[0])*(b[1]-a[1])-(s.z-a[1])*(b[0]-a[0]))/l;assert.ok(off>1.9,route+': the signpost stands on the course');}
});
test('the way there and back is the same place, and left is left',()=>{
 const a=cutOf('r1',false,12),b=cutOf('r1',true,12);close(a.length,b.length);assert.equal(a.side,-b.side);assert.deepEqual(a.fences.map(f=>[f.x,f.z]),b.fences.map(f=>[f.x,f.z]).reverse());
 // River Run: riding east from (56,126), the hedge lies to the north (smaller z), which is on the left hand
 assert.equal(cutOf('rr',false,6).side,1);assert.equal(cutOf('pp',false,6).side,-1);
 const c=cutOf('rr',false,6);assert.deepEqual(along(c,0).map(v=>+v.toFixed(6)),c.pts[0]);const m=along(c,20),[at,off]=nearest(c,...m);close(at,20,1e-6);close(off,0,1e-6);
 assert.equal(a.over,'the fallen tree and the rails');assert.equal(b.over,'the rails and the fallen tree');
 assert.equal(CUT_TRACKS.length,6);for(const t of CUT_TRACKS)assert.ok(t.length>2);
});
test('a clean jump is a matter of the moment, and a good jumper forgives',()=>{
 assert.ok(clears(.77,1)&&clears(.77,10));assert.ok(!clears(.40,3)&&clears(.40,10));assert.ok(!clears(1.12,3)&&clears(1.12,10));assert.ok(!clears(.2,10)&&!clears(1.3,10));
});
test('somebody always dares, never everybody',()=>{
 for(let k=0;k<200;k++){const names=Object.keys(RIDERS).slice(k%5,k%5+3+k%2),luck=n=>{let h=k*7919+1;for(const ch of n)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h/4294967296;};
  const who=daring(names.map(n=>({name:n,temper:RIDERS[n].temper})),luck);assert.ok(who.size>=1&&who.size<=2&&who.size<names.length);assert.deepEqual([...who],[...daring(names.map(n=>({name:n,temper:RIDERS[n].temper})),luck)]);}
 for(const r of Object.values(RIDERS))assert.ok(r.cut?.[0].length<44,r.name+' says something on the short cut');
});
test('a rider on the short cut stays on it, and counts the metres of the course',()=>{
 for(const [route,rev] of RACES){const pts=rev?[...ROUTES[route]].reverse():ROUTES[route],cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+far(pts[i-1],pts[i]));
  const raw=s=>{let i=0;while(i<pts.length-2&&cum[i+1]<s)i++;const f=(s-cum[i])/(cum[i+1]-cum[i]);return [pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f];};
  const cut=cutOf(route,rev,pts.length),line=cutLine(cut,raw,cum),fin=cum.at(-1);close(line.b-line.a,cut.legs,1e-6);assert.ok(line.k>1.05&&line.k<1.5,route+' '+line.k);
  const way=layWay({raw:line.raw,from:-20,to:fin+40,fin,gates:[...cum.filter((s,i)=>i!==cut.skip),...line.at].sort((a,b)=>a-b),fences:line.at}),p=[0,0,0];
  for(const [i,f] of cut.fences.entries()){way.at(line.at[i],p);assert.ok(Math.hypot(p[0]-f.x,p[1]-f.z)<.4,route+' misses the middle of the fence by '+Math.hypot(p[0]-f.x,p[1]-f.z).toFixed(2));
   const d=Math.abs(Math.atan2(Math.sin(p[2]-f.rotY),Math.cos(p[2]-f.rotY)));assert.ok(d<.35,route+' jumps at a slant of '+d.toFixed(2));assert.ok(way.room(line.at[i])<.75,'near the middle of the fence');}
  for(const i of [cut.from,cut.to]){way.at(cum[i],p);assert.ok(Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1])<1,route+' leaves gate '+i);}
  for(let s=line.a;s<line.b;s+=1){way.at(s,p);assert.ok(nearest(cut,p[0],p[1])[1]<3.2,route+' wanders off at '+s.toFixed(0));}}
});
test('it is wired in: mown ground, the measured jump, the places, the riders, the page',()=>{
 assert.ok(html.includes('riddenTracks:[KIP_TRACK,...CUT_TRACKS'));assert.ok(html.includes('...G.raceCuts?.next()||[]'));
 assert.ok(read('assets/features/events2-disciplines.js').includes('G.raceCuts?.arc(c,player.pos,GH)||0'));assert.ok(read('assets/features/race-riders.js').includes('G.raceCuts?.of?.(c)'));
 const page=read('assets/features/se-events.js');assert.ok(page.includes('G.raceCuts?.plan(ev)')&&page.includes('sev-cut'));assert.ok(read('assets/menu-destinations.css').includes('.sev-cut'));
 const index=read('assets/features/index.js');assert.match(index,/valleyTales,raceCuts,raceRiders,(raceTogether,)?(raceWishes,)?(rideDays,)?(showDay,)?(photoStudio,)?(shadowClock,)?(oldMine,)?(oldMaps,)?(riderRoad,)?(hobsRound,)?menuPolish/);
 // logs lie on legs that are ridden, and the plain races no longer bring a list of places beside today's tracks
 const pvp=read('assets/features/events-pvp.js').match(/const RACE_HAZARDS=\{[\s\S]*?\n \};/)[0];assert.deepEqual([...pvp.matchAll(/^\s+(\w+):\[\[/gm)].map(m=>m[1]),['gt']);
});
