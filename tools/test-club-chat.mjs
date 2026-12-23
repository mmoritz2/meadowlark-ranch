import assert from 'node:assert/strict';
import {install} from '../assets/features/club-chat.js';
import {createSafeWire,createWords} from '../assets/safe-wire.mjs';
const copy=v=>JSON.parse(JSON.stringify(v));
function client(id,initial={}){
 let data={ridingClub:'a-club',...copy(initial)};const hooks={},ensures=[],sent=[];
 const G={on:(k,f)=>(hooks[k]||=[]).push(f),run:(k,...a)=>(hooks[k]||[]).forEach(f=>f(...a)),
  save:{ensure(f){ensures.push(f);f(data);},fresh:()=>copy(data),sync(f){const s=copy(data);ensures.forEach(e=>e(s));f(s);data=s;}},
  net:{net:{id,club:'a-visited-room',client:{connected:true}},myName:()=>id,subscribe(){},publish(topic,payload,options){sent.push({topic,payload:{id,n:id,...payload},options});return true;}},
  clubs:{identity:s=>({code:(s||data).ridingClub})}};
 install(G);return {G,sent,data:()=>copy(data),reload:()=>client(id,data)};
}
const a=client('alice'),b=client('bob');
for(const typed of ['Hello, club!','badword','',0,99,null])assert.equal(a.G.clubChat.send(typed).ok,false,'Only a phrase number is sent');
assert.equal(a.sent.length,0);assert.equal(a.G.clubChat.send(1).ok,true);
const gate=createSafeWire({id:()=>'reader',name:()=>'Reader',words:createWords(),blocked:()=>false});   // every packet comes through the gate first
const p=a.sent[0];assert.equal(p.payload.t,'');assert.equal(p.payload.ph,1);p.payload=gate.incoming(p.topic,p.payload);assert.equal(p.topic,'srf1/a-club/chat');assert.equal(p.options.retain,false);
b.G.run('message',p.topic,p.payload);b.G.run('message',p.topic,p.payload);
assert.equal(b.G.clubChat.rows().length,1,'Duplicate packets count once');
assert.equal(b.reload().G.clubChat.rows()[0].t,'Hello!');
b.G.run('message','srf1/another-club/chat',{id:'other',t:'Foreign'});
b.G.run('message',p.topic,{...p.payload,mid:'private',to:'someone',t:'Whisper'});
assert.equal(b.G.clubChat.rows().length,1,'Other clubs and whispers stay out');
b.G.save.sync(s=>{s.blocked={Muted:true};});b.G.run('message',p.topic,{id:'muted',n:'Muted',t:'Hidden'});
assert.equal(b.G.clubChat.rows().length,1);
assert.equal(gate.incoming(p.topic,{id:'word',n:'Other',mid:'filtered',t:'badword'}),null,'Typed words from an older game are dropped');
b.G.run('message',p.topic,gate.incoming(p.topic,{id:'word',n:'Other',mid:'phrase',ph:20}));
assert.equal(b.G.clubChat.rows()[1].t,'Well done!');
b.G.net.net.client.connected=false;assert.equal(b.G.clubChat.send(1).ok,false);assert.equal(b.sent.length,0);
b.G.save.sync(s=>{s.ridingClub='another-club';});assert.deepEqual(b.G.clubChat.rows(),[]);
b.G.save.sync(s=>{s.ridingClub='a-club';});assert.equal(b.G.clubChat.rows().length,2);
assert.equal(a.G.clubChat.rows()[0].mine,true);
// Match the regular social feed: report mutes survive reload and expire without
// clearing a permanent block or muting messages from other riders.
const muted=client('quiet',{tempMute:{Alice:Date.now()+60000},blocked:{Blocked:true}});
const incoming={id:'alice',n:'Alice',mid:'temporary',t:'Hidden while muted'};
muted.G.run('message',p.topic,incoming);assert.equal(muted.G.clubChat.rows().length,0);
const restored=muted.reload();restored.G.run('message',p.topic,incoming);
assert.equal(restored.G.clubChat.rows().length,0,'Temporary mute survives reload');
restored.G.run('message',p.topic,{id:'other',n:'Other',mid:'allowed',t:'Still visible'});
assert.equal(restored.G.clubChat.rows().length,1,'Other riders remain visible');
restored.G.save.sync(s=>{s.tempMute.Alice=Date.now()-1;});
restored.G.run('message',p.topic,{...incoming,mid:'expired',t:'Visible after expiry'});
assert.equal(restored.G.clubChat.rows().at(-1).t,'Visible after expiry');
restored.G.run('message',p.topic,{id:'blocked',n:'Blocked',mid:'blocked',t:'Still blocked'});
assert.equal(restored.G.clubChat.rows().length,2,'Permanent block remains effective');
console.log('Club chat passed: phrases by number, non-retained transport, dedup, reload, isolation, temporary-mute expiry, block/filter and offline state. No real messages sent.');
