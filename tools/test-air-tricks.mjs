// The plan of tricks and dives in the air: assets/air-tricks.mjs. Plain numbers, no browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {AIR_TRICKS,AIR_DIVE,makeAirTrick,airTrick,airDive,airBeat,createAirMoves} from '../assets/air-tricks.mjs';
const run=(trick,n=240)=>Array.from({length:n+1},(_,i)=>({t:trick.dur*i/n,...airTrick({...trick,t:trick.dur*i/n})}));
const seeds=n=>{let r=n;return ()=>{r=r*48271%2147483647;return r/2147483647;};};
test('every trick begins and ends at rest: wings open, one whole turn, no step in anything',()=>{
 for(const type of Object.keys(AIR_TRICKS))for(let n=1;n<40;n++){
  const trick=makeAirTrick(type,{random:seeds(n*7919)}),list=run(trick),a=list[0],z=list.at(-1);
  for(const k of ['tuck','tuckL','tuckR','legs','lean','catchIt','lift','swing','angle'])assert.ok(Math.abs(a[k])<1e-9,type+' starts with '+k+' '+a[k]);
  for(const k of ['tuck','tuckL','tuckR','legs','lean','catchIt','lift','swing'])assert.ok(Math.abs(z[k])<1e-9,type+' ends with '+k+' '+z[k]);
  assert.ok(Math.abs(z.angle-Math.PI*2)<1e-9);
  for(let i=1;i<list.length;i++){const p=list[i-1],q=list[i];assert.ok(q.angle>=p.angle-1e-9,'it never turns back');for(const k of ['tuckL','tuckR','legs','lean','catchIt'])assert.ok(q[k]>=-1e-9&&q[k]<=1+1e-9&&Math.abs(q[k]-p[k])<.06,type+' '+k+' jumps at '+q.t.toFixed(3));}
 }
});
test('the wings are shut while it is upside down, and snap in within a third of a second',()=>{
 for(const type of Object.keys(AIR_TRICKS))for(let n=1;n<40;n++){
  const trick=makeAirTrick(type,{random:seeds(n*104729)}),list=run(trick),top=Math.max(...list.map(q=>q.tuck));
  for(const q of list)if(q.angle>Math.PI*.5&&q.angle<Math.PI*1.5)assert.ok(Math.min(q.tuckL,q.tuckR)>.82*top,type+' has a wing out at '+(q.angle*57.3).toFixed(0)+' degrees: '+q.tuck.toFixed(2));
  const start=list.find(q=>q.tuckL>.08*top),done=list.find(q=>q.tuckL>.92*top);assert.ok(done.t-start.t<.30&&done.t-start.t>.12,'shut in '+(done.t-start.t).toFixed(2)+' s');
  assert.ok(top>=.83&&top<=1);
 }
});
test('the turn is fastest in its middle and long enough for a big animal',()=>{
 assert.ok(AIR_TRICKS.roll.dur>=1.1&&AIR_TRICKS.spin.dur>=1.1&&AIR_TRICKS.flip.dur>=1.4);
 for(const type of Object.keys(AIR_TRICKS)){const list=run({type,dir:1,dur:AIR_TRICKS[type].dur});let best=0,at=0;for(let i=1;i<list.length;i++){const v=list[i].angle-list[i-1].angle;if(v>best){best=v;at=list[i].angle;}}assert.ok(Math.abs(at-Math.PI)<.35);}
});
test('two tricks in a row differ, but never by much',()=>{
 const random=seeds(4242),many=Array.from({length:30},()=>makeAirTrick('roll',{random}));
 assert.ok(new Set(many.map(m=>m.early.toFixed(4))).size>25);assert.ok(new Set(many.map(m=>m.first)).size===2);
 for(const m of many)assert.ok(Math.abs(m.early)<=.035&&m.deep>=.9&&m.deep<=1&&m.lead<=.07);
 const q=airTrick({...many[0],t:.30});assert.ok(Math.abs(q.tuckL-q.tuckR)>.01,'one wing goes a touch before the other');
});
test('the stroke that gets ready ends on its way down or at the bottom, wherever the beat was, the one that catches starts high',()=>{
 for(let f=0;f<1;f+=.01){assert.ok(Math.abs(airBeat(f,{stroke:0})-f)<1e-9,'no jump at the start');const e=airBeat(f,{stroke:1});assert.ok(e>=.18-1e-9&&e<=.62,'ends low: '+f+' '+e);}
 assert.ok(airBeat(.3,{stroke:1,take:.001})>.8);assert.ok(Math.abs(airBeat(.3,{stroke:1,take:1})-.44)<1e-9);
});
test('a dive draws the wings half in; letting go or coming near the ground opens them wide to brake',()=>{
 assert.equal(airDive(0).tuck,0);assert.ok(Math.abs(airDive(1).tuck-AIR_DIVE.tuck)<1e-9);
 const m=createAirMoves(),dt=1/60;let h=30,last=0;for(let i=0;i<60;i++){const a=m.step(dt,{flying:true,climb:-1,altitudeM:h});assert.ok(Math.abs(a.tuck-last)<.05);last=a.tuck;}
 assert.ok(Math.abs(m.air.tuck-AIR_DIVE.tuck)<=AIR_DIVE.trim+1e-9&&m.air.brake===0&&m.air.dive===1);
 let brake=0;for(let i=0;i<70;i++){const a=m.step(dt,{flying:true,climb:-1,altitudeM:2});brake=Math.max(brake,a.brake);}assert.ok(brake>.8&&m.air.tuck===0&&m.air.brake===0&&!m.air.active);
 for(let i=0;i<4;i++)m.step(dt,{flying:true,climb:-1,altitudeM:30});brake=0;for(let i=0;i<60;i++)brake=Math.max(brake,m.step(dt,{flying:true,altitudeM:30}).brake);assert.ok(brake<.3,'a tap on the key is no dive');
});
test('a trick out of a dive never opens the wings on the way in; a jump trick without wings is left alone',()=>{
 const m=createAirMoves(),dt=1/60;for(let i=0;i<60;i++)m.step(dt,{flying:true,climb:-1,altitudeM:30});
 const trick=makeAirTrick('roll',{random:seeds(5)});let was=m.air.tuck;for(;trick.t<.5;trick.t+=dt){const a=m.step(dt,{trick,flying:true,climb:-1,altitudeM:30});assert.ok(a.tuck>=was-1e-9);was=a.tuck;}assert.ok(was>.8);
 const n=createAirMoves();n.step(dt,{trick:{type:'roll',t:.3,dur:.55,dir:1},flying:false});assert.equal(n.air.active,false);assert.equal(n.air.angle,0);
});
test('a long dive is never a still picture: each wing keeps working a little in the wind, and not both alike',()=>{
 const m=createAirMoves(),dt=1/60,L=[],R=[];for(let i=0;i<480;i++){const a=m.step(dt,{flying:true,climb:-1,altitudeM:42-i*.08});if(i>40&&i<440){L.push(a.tuckL);R.push(a.tuckR);}}
 for(const list of [L,R]){for(let i=0;i<list.length-120;i++){const part=list.slice(i,i+120);assert.ok(Math.max(...part)-Math.min(...part)>.02,'still for two seconds');}for(let i=1;i<list.length;i++)assert.ok(Math.abs(list[i]-list[i-1])<.006,'it never jerks');}
 assert.ok(L.some((v,i)=>Math.abs(v-R[i])>.03));
});
test('the dive follows the real fall and not the key: let go high up he stays in it until the fall slows down, then he brakes',()=>{
 for(const speed of [5,9]){const m=createAirMoves(),dt=1/60;let y=38,to=38,held=0,opened=null,was=null;
  for(let i=0;i<60*9;i++){const key=i<60*1.35;if(key)to=Math.max(0,to-16*dt);const step=Math.max(-speed*dt,(to-y)*(1-Math.exp(-dt*2.4)));y+=step;const fall=-step/dt,a=m.step(dt,{flying:true,climb:key?-1:0,altitudeM:y});if(!key&&fall>.8*speed){assert.ok(a.dive>.99,'level while it still falls with '+fall.toFixed(1));held++;}if(!key&&opened===null&&a.dive<.9)opened=fall;if(was!==null)assert.ok(Math.abs(a.tuck-was)<.06);was=a.tuck;}
  assert.ok(held>20,'the key was let go long before the fall ended');assert.ok(opened>.3*speed,'the wings open while there is still something to brake: '+opened);assert.equal(m.air.active,false);}
 // Pulling up opens them at once, whatever he still sinks.
 const m=createAirMoves();let y=38;for(let i=0;i<60;i++)m.step(1/60,{flying:true,climb:-1,altitudeM:y-=.15});for(let i=0;i<30;i++)m.step(1/60,{flying:true,climb:1,altitudeM:y-=.1});assert.equal(m.air.dive,0);
});
// The game's own page: what is ridden decides, and nothing is left over from the horse ridden before.
const page=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
test('a change of horse takes the old wings and the old coat with it, and only wings that can be drawn in dive and tuck',()=>{
 const put=page.slice(page.indexOf(' Object.assign(RIG,inst,{modelKey:asset.key'));assert.match(put.slice(0,put.indexOf('});')),/nativeFantasy:inst\.nativeFantasy\|\|null,fantasyAppearance:inst\.fantasyAppearance\|\|null/);
 assert.match(page,/airMoves\.step\(dt,\{trick:player\.trick,flying:player\.flying&&!player\.onFoot&&!!RIG\.nativeFantasy\?\.pair,/);
});
test('a key pressed in the last moments of a trick starts the next one, an earlier one is forgotten, and old dragons know nothing of it',()=>{
 const from=page.indexOf('function startTrick(type){'),start=page.slice(from,page.indexOf('\n}\n',from)+2),at=page.indexOf(' if(trickNext){'),later=page.slice(at,page.indexOf('\n',at));assert.ok(from>0&&at>0);
 const game=(pair)=>{const player={trick:null,flying:true,y:20,mesh:{}},RIG={attachedTo:player.mesh,nativeFantasy:pair?{pair:[1,1]}:null},airMoves=createAirMoves(),begun=[];
  const g=new Function('player','RIG','airMoves','makeAirTrick','sJump','toast','begun','let trickNext=null;'+start+';const go=startTrick;return {press:go,tick(dt){if(player.trick)player.trick.t+=dt;airMoves.step(dt,{trick:player.trick,flying:!!RIG.nativeFantasy?.pair,altitudeM:20});if(player.trick&&player.trick.t>=player.trick.dur)player.trick=null;'+later+'}};')(player,RIG,airMoves,makeAirTrick,()=>{},m=>begun.push(m),begun);
  return {...g,player,begun,run(s){for(let i=0;i<Math.round(s*60);i++)g.tick(1/60);}};};
 {const g=game(true);g.press('roll');g.run(1.05);g.press('flip');assert.equal(g.begun.length,1);g.run(.25);assert.equal(g.begun.length,2);assert.equal(g.player.trick.type,'flip');g.run(2);assert.equal(g.begun.length,2,'once only');assert.equal(g.player.trick,null);}
 {const g=game(true);g.press('roll');g.run(.4);g.press('spin');g.run(1.4);assert.equal(g.begun.length,1,'pressed long before the end it is forgotten');}
 {const g=game(false);g.press('roll');assert.equal(g.player.trick.dur,.55);g.run(.5);g.press('roll');g.run(.4);assert.equal(g.begun.length,1);}
});
