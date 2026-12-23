/* Two made-up riders in one club and two in rooms of their own, with the real club chat, the real gate and a
   message server that lives inside this test. A fifth writes straight to the server, as anybody could. */
import assert from 'node:assert/strict';
import {install} from '../assets/features/club-chat.js';
import {createSafeWire,createWords,PUBLIC_ROOM} from '../assets/safe-wire.mjs';
import {tidySocialSave} from '../assets/safe-save.mjs';
import {createBroker} from './fixtures/safe-chat/broker.mjs';
import {isPublicName} from '../assets/safe-names.mjs';
import {RIDERS} from './fixtures/safe-chat/names.mjs';
import {ATTEMPTS} from './fixtures/safe-chat/attempts.mjs';
const copy=v=>JSON.parse(JSON.stringify(v)),broker=createBroker();
function rider(id,name,room){
 let data=tidySocialSave({playerName:name,club:room,ridingClub:room},id);const hooks={},ensures=[],heard=[],net={id,club:room,client:null},words=createWords();words.add('event',[['meadow','Meadow Mile']]);
 const wire=createSafeWire({id:()=>id,name:()=>data.playerName,words,blocked:(n,pid)=>!!data.blocked?.[n]||!!data.blockedIds?.[pid]});
 const G={on:(k,f)=>(hooks[k]||=[]).push(f),run:(k,...a)=>(hooks[k]||[]).forEach(f=>f(...a)),clubs:{identity:s=>({code:(s||data).ridingClub})},
  save:{ensure(f){ensures.push(f);f(data);},fresh:()=>copy(data),sync(f){const s=copy(data);ensures.forEach(e=>e(s));f(s);data=s;}},
  net:{net,myName:()=>data.playerName,subscribe(t){net.client?.subscribe(t);},publish(t,m,o){net.client.publish(t,JSON.stringify({id,n:data.playerName,...m}),o||{});return true;}}};
 // The same door the game has: own echo out, everything else through the gate, and only then to the packages.
 const hear=(topic,payload)=>{let m;try{m=JSON.parse(payload);}catch(e){return;}if(m?.id===id)return;m=wire.incoming(topic,m);if(!m)return;heard.push({topic,m});G.run('message',topic,m);};
 net.client=wire.client(broker.connect(hear));
 install(G);for(const t of ['pos','loc/+','party','notice','meta'])net.client.subscribe('srf1/'+room+'/'+t);
 return {G,id,net,heard,said:()=>G.clubChat.rows().filter(r=>!r.mine).map(r=>r.n+': '+r.t),block(n,pid){G.save.sync(s=>{s.blocked={[n]:1};s.blockedIds={[pid]:n};});},data:()=>copy(data)};
}
const luna=rider('p1','Luna22','mr-clover'),bella=rider('p2','Bella','mr-clover'),storm=rider('p3','Storm','mr-willow'),pip=rider('p4','Pip','mr-brook');
const wait=()=>new Promise(r=>setTimeout(r,810));

/* One club: they hear each other, by number on the wire and in words on the screen. */
assert.equal(luna.G.clubChat.send(10).ok,true);
assert.deepEqual(bella.said(),['Luna: Shall we ride together?']);
const wireLine=JSON.parse(broker.log.at(-1).payload);assert.equal(wireLine.ph,10);assert.equal(wireLine.t,'');assert.ok(!broker.log.at(-1).payload.includes('ride together')&&!broker.log.at(-1).payload.includes('Luna22'),'Only the number and the friendly name travel');
assert.equal(bella.G.clubChat.send(35).ok,true);assert.deepEqual(luna.said(),['Bella: Yes, please!']);
/* Rooms of their own: nobody hears what is said next door. */
assert.equal(storm.G.clubChat.send(1).ok,true);
assert.deepEqual(pip.said(),[]);assert.deepEqual(luna.said(),['Bella: Yes, please!']);assert.equal(bella.said().length,1);assert.deepEqual(storm.said(),[]);
assert.equal(pip.heard.length,0);
/* What is not a known number is not said at all. */
await wait();
for(const x of [...ATTEMPTS,0,8,99,-1,1.5,'1',null,undefined,{},[1]])assert.equal(luna.G.clubChat.send(x).ok,false,'send('+JSON.stringify(x)+')');
assert.equal(bella.said().length,1);
/* Not even when some other part of the game tries to send words, or to reach the old public room. */
const before=broker.log.length;
for(const x of ATTEMPTS){luna.G.net.publish('srf1/mr-clover/chat',{t:x});luna.G.net.publish('srf1/mr-clover/news',{t:x});luna.G.net.publish('srf1/'+PUBLIC_ROOM+'/chat',{ph:1,t:x});}
assert.equal(broker.log.length,before,'Nothing left the game');
luna.net.client.subscribe('srf1/'+PUBLIC_ROOM+'/#');broker.publish('srf1/'+PUBLIC_ROOM+'/chat',JSON.stringify({id:'px',n:'Ada',ph:1}));assert.equal(luna.heard.some(h=>h.topic.includes(PUBLIC_ROOM)),false);

/* Somebody writes straight to the server, in this club and in the next. */
const heardBefore=bella.heard.length;
for(const [i,x] of ATTEMPTS.entries())for(const topic of ['mr-clover/chat','mr-clover/loc/3','mr-clover/party','mr-clover/notice','mr-willow/chat'])broker.publish('srf1/'+topic,JSON.stringify({id:'odd'+i,n:x,t:x,at:Date.now()}));
for(const bad of ['','{','null','[]','"hi"','{"id":{},"n":[]}','{"t":"__proto__","id":"a"}','{"id":"a","n":"Ada","ph":"1"}','{"id":"a","n":"Ada","ph":1e99}'])broker.publish('srf1/mr-clover/chat',bad);
assert.equal(bella.heard.length,heardBefore,'Bella hears nothing');assert.equal(bella.said().length,1);assert.deepEqual(luna.said(),['Bella: Yes, please!']);assert.deepEqual(storm.said(),[]);
/* A known phrase under a name that is a message: the phrase is read, the name is not. */
broker.publish('srf1/mr-clover/chat',JSON.stringify({id:'odd',n:'call 0600000000',ph:20,at:Date.now(),mid:'odd-1'}));
assert.equal(bella.said().length,2);{const [who,line]=bella.said()[1].split(': ');assert.equal(line,'Well done!');assert.ok(isPublicName(who)&&!/\p{N}/u.test(who),who);}

/* Old messages the server kept: a rider who joins later finds none of the words. */
for(const [i,x] of ATTEMPTS.entries()){broker.publish('srf1/mr-old/notice',JSON.stringify({id:'n'+i,n:'Ada',t:x,at:1}),{retain:true});broker.publish('srf1/mr-old/meta',JSON.stringify({id:'f'+i,n:x,nm:x,mo:x,f:x,fid:'f'+i,at:1,rev:i}),{retain:true});}
const late=rider('p5','Wren','mr-old');assert.equal(late.heard.some(h=>h.topic.endsWith('notice')),false);
for(const h of late.heard)for(const x of ATTEMPTS)assert.ok(![h.m.n,h.m.nm,h.m.mo,h.m.f].includes(x),'The kept card still says '+x);

/* Blocking: the same rider under the same name, and again under a new one. */
await wait();
bella.block('Luna','p1');assert.equal(luna.G.clubChat.send(20).ok,true);assert.equal(bella.said().filter(t=>t.startsWith('Luna')).length,1,'No new line after the block');
luna.G.save.sync(s=>{s.playerName='Sunny';});await wait();assert.equal(luna.G.clubChat.send(20).ok,true);assert.equal(bella.said().some(t=>t.startsWith('Sunny')),false,'A new name does not help');
/* A bad name on a kind phrase: the phrase is read, the name never is. */
for(const [i,x] of RIDERS.entries())broker.publish('srf1/mr-willow/chat',JSON.stringify({id:'bad'+i,n:x,ph:1,at:Date.now(),mid:'bad-'+i}));
{const lines=storm.heard.filter(h=>String(h.m.id).startsWith('bad'));assert.equal(lines.length,RIDERS.length);for(const [i,h] of lines.entries()){assert.ok(isPublicName(h.m.n),h.m.n);assert.notEqual(h.m.n.toLowerCase(),RIDERS[i].toLowerCase());}}
console.log('Safe rooms passed: two riders in one club, two in rooms of their own, one writing straight to the stand-in server. No real server used.');
