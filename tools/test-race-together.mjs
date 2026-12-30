import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as R from '../assets/race-together.mjs';
import {createSafeWire,createWords} from '../assets/safe-wire.mjs';
const POOL=['Willowbrook','Hollypark','Redgate','Silverbirch','Ash Hollow','Fernmere','Copper Creek','Thistledown'];

test('there are always five horses, and never a computer rider too many',()=>{
 assert.deepEqual([0,1,2,3,4,5,6,8].map(R.filled),[4,4,3,2,1,0,0,0]);
});
test('everybody in a race sees the same riders, and the next race has others',()=>{
 for(let s=1;s<400;s++){const a=R.field(s,POOL,4);assert.deepEqual(a,R.field(s,[...POOL],4));assert.equal(new Set(a).size,4);assert.deepEqual(R.field(s,POOL,2),a.slice(0,2));}
 const often={};for(let s=0;s<4000;s++)for(const n of R.field(s,POOL,4))often[n]=(often[n]||0)+1;
 for(const n of POOL)assert.ok(often[n]>1600&&often[n]<2400,n+' '+often[n]);
});
test('a hundred calls: nobody waits longer than eight seconds unless they ask for it',()=>{
 for(let i=0;i<100;i++){
  const w=R.waiting({seed:i,me:'a',at:1000+R.CALL});let now=1000;while(!R.closes(w,now))now+=16;w.open=false;
  assert.ok(now-1000<=8020,'the free places are filled');assert.equal(R.left(w,1000+R.CALL),0);assert.equal(R.filled(w.ids.length),4);
 }
});
test('friends take places, the caller keeps the list, and the door closes in time',()=>{
 const w=R.waiting({seed:1,me:'a',at:8000});
 assert.ok(R.comes(w,'b',1000));assert.ok(!R.comes(w,'b',1100),'only once');assert.ok(R.comes(w,'c',2000));assert.deepEqual(w.ids,['a','b','c']);
 assert.equal(R.seat(w),0);assert.equal(R.seat(w,'c'),2);assert.equal(R.taken(w),2);assert.equal(R.filled(w.ids.length),2);
 assert.ok(R.goes(w,'b'));assert.deepEqual(w.ids,['a','c']);
 assert.ok(!R.comes(w,'d',8000-R.CLOSE+700),'too late');
 for(const id of 'efghij')R.comes(w,id,3000);assert.equal(w.ids.length,R.MOST);
});
test('the caller may wait longer or start at once, and nobody else may',()=>{
 const w=R.waiting({seed:1,me:'a',at:8000}),j=R.waiting({seed:1,me:'b',caller:'a',at:8000,ids:['a']});
 assert.ok(R.longer(w,1000));assert.equal(R.left(w,1000),15000);assert.ok(R.longer(w,3000));assert.equal(R.left(w,3000),R.LONGEST,'never more than that at a time');
 assert.ok(R.atOnce(w,9000));assert.equal(R.left(w,9000),R.CLOSE+100);assert.ok(!R.atOnce(w,9100),'already going');
 assert.ok(!R.longer(j,1000)&&!R.atOnce(j,1000)&&!R.comes(j,'c',1000));
});
test('whoever rides along follows the caller, on their own clock',()=>{
 const j=R.waiting({seed:1,me:'b',caller:'a',at:50000,ids:['a']});assert.equal(R.seat(j),1);
 assert.ok(!R.hear(j,'z',{w:0,ids:['z']},45000),'nobody else decides');
 assert.ok(R.hear(j,'a',{w:7000,ids:['a','c','b']},45000));assert.equal(R.left(j,45000),7000);assert.equal(R.seat(j),2);assert.equal(R.taken(j),1);
 assert.ok(R.hear(j,'a',{w:1e9,ids:['a','c']},45000));assert.equal(R.left(j,45000),R.LONGEST);assert.ok(j.ids.includes('b'),'I ride along all the same');
});
test('a friend who drops out does not stop the race',()=>{
 const w=R.waiting({seed:1,me:'a',at:8000});R.comes(w,'b',1000);w.open=false;assert.ok(R.goes(w,'b'));assert.deepEqual(w.ids,['a','b'],'the places stay as they are');assert.ok(w.gone.has('b'));
 const l=R.standing([{name:'b',arc:300,gone:true},{name:'a',arc:120},{name:'x',arc:140},{name:'y',t:40},{name:'z',t:39}]).map(r=>r.name);
 assert.deepEqual(l,['z','y','x','a','b']);
});
test('they ride up to the line in time and stop there',()=>{
 for(const from of [3,5,7,9,11])for(const time of [2.9,3.3]){let to=from,t=time,top=0;while(t>0&&to>.02){const v=R.rideUp(to,t);top=Math.max(top,v);to=Math.max(0,to-v/60);t-=1/60;}assert.ok(to<.25,from+' m in '+time+' s: '+to.toFixed(2)+' left');assert.ok(top<=4.6);}
 assert.equal(R.rideUp(0,2),0);
});
test('wishes: anything odd is the plain race',()=>{
 assert.deepEqual(R.wishes(),{laps:1,logs:true,gifts:true,who:'club'});assert.deepEqual(R.wishes({laps:9,logs:0,gifts:false,who:'x'}),{laps:1,logs:false,gifts:false,who:'club'});assert.equal(R.wishes({laps:2}).laps,2);
});
test('the gate between the games lets a call through and nothing else',()=>{
 const words=createWords();words.add('event',[['rr','River Run'],['r2','Grand Loop Reversed']]);words.add('route',['rr','r1']);
 const make=(id,name)=>createSafeWire({id:()=>id,name:()=>name,words,blocked:()=>false});
 const a=make('pa','Luna'),b=make('pb','Star'),send=race=>{const o=a.outgoing('srf1/qa/chat',{t:'hello there',race});return o&&b.incoming(o.topic,JSON.parse(JSON.stringify(o.data)));};
 const call=send({e:'fr',fr:1,ev:'r2',rt:'r1',w:8000.4,seed:77,lap:2,log:0,gift:1,fo:1,bt:61.24,ids:['pa','p b','<b>','pc'],note:'call me'});
 assert.deepEqual(call.race,{e:'fr',rt:'r1',seed:77,fr:1,ev:'r2',w:8000,lap:2,log:0,gift:1,fo:1,bt:61.2,ids:['pa','pc']});assert.equal(call.t,'🏁 calls a friendly race');
 const up=send({e:'fr',fr:1,ev:'r2',rt:'r1',w:3000,seed:77,up:1,ids:['pa','pb']});assert.equal(up.t,'','a new list is no new line in the chat');assert.equal(up.race.up,1);
 assert.deepEqual(send({in:77}).race,{in:77});assert.deepEqual(send({out:77}).race,{out:77});assert.equal(send({out:77}).t,'');
 assert.equal(send({ids:['pa']}),null);assert.equal(send({e:'nothing',ev:'x'}),null);
 const pos=a.outgoing('srf1/qa/pos',{x:1,z:2,rc:{e:'fr',i:3,t:12.3,s:88.4,k:77,x:'y'}});assert.deepEqual(pos.data.rc,{e:'fr',i:3,t:12.3,s:88.4,k:77});
});
test('the way back to the first gate is kept free for a second round',()=>{
 const html=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8'),roster=readFileSync(new URL('../assets/features/horse-roster.js',import.meta.url),'utf8'),block=html.slice(html.indexOf('const RACE_ROUTES={')),routes={};
 for(const k of ['rr','r1','pp','bd','wt'])routes[k]=JSON.parse(block.match(new RegExp('^ '+k+':(\\[\\[.*\\]\\])','m'))[1]);routes.ll=JSON.parse(roster.match(/T\.RACE_ROUTES\.ll=(\[\[.*?\]\]);/)[1]);
 assert.deepEqual(R.BACK_TRACKS.map(t=>t.map(p=>[...p])),Object.values(routes).map(r=>[r.at(-1),r[0]]));assert.ok(html.includes('...CUT_TRACKS,...BACK_TRACKS'));
});
test('it is wired in: one address for the rules, its place among the features, the start, the lines and the page',()=>{
 const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),own=read('assets/features/race-together.js'),pvp=read('assets/features/events-pvp.js'),adr=/race-together\.mjs\?v=([\w-]+)/;
 assert.equal(own.match(adr)[1],read('ranch3d.html').match(adr)[1]);assert.match(read('assets/features/index.js'),/raceRiders,raceTogether,(raceWishes,)?(rideDays,)?(showDay,)?(photoStudio,)?(shadowClock,)?(oldMine,)?(oldMaps,)?(riderRoad,)?(hobsRound,)?menuPolish/);
 assert.ok(pvp.includes('G.raceTogether?.page(s)'));assert.ok(read('ranch3d.html').includes('!G.raceTogether?.calling)netSendChat('));
 assert.ok(!/\bs\.[a-zA-Z]+\s*=[^=]/.test(own),'it keeps nothing in the save');
});
