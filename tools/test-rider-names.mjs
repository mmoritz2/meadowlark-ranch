/* Two friends called Luna are two riders: each has her own name on the screen, by the id behind it. */
import assert from 'node:assert/strict';
import {createRiderNames,numbered,isShownName,tidyRiderNames,carryName} from '../assets/rider-names.mjs';
import {createSafeWire,createWords} from '../assets/safe-wire.mjs';
import {isPublicName} from '../assets/safe-names.mjs';
import {tidySocialSave} from '../assets/safe-save.mjs';
import {createBroker} from './fixtures/safe-chat/broker.mjs';

let t=1e6,save={playerName:'Willow',friends:{},friendReq:{in:{},out:{}},blocked:{},blockedIds:{},muteList:{}},moves=[];
const make=()=>createRiderNames({mine:()=>[save.playerName],save:()=>save,now:()=>t,changed(rows,mv){save.riderNames=rows;for(const [a,b] of mv){moves.push([a,b]);carryName(save,a,b);}}});
let B=make();
assert.equal(B.shown('p1','Luna'),'Luna');assert.equal(B.shown('p2','Luna'),'Luna 2');assert.equal(B.shown('p3','Luna'),'Luna 3');
assert.equal(B.shown('p1','Luna'),'Luna');assert.equal(B.shown('p2','Luna'),'Luna 2');
assert.equal(B.idOf('Luna 2'),'p2');assert.equal(B.nameOf('p1'),'Luna');assert.equal(B.baseOf('Luna 2'),'Luna');
assert.equal(B.shown('p4','Willow'),'Willow 2','nobody else is called like me');
/* She keeps her number after a restart, whoever comes in first. */
B=make();assert.equal(B.shown('p2','Luna'),'Luna 2');assert.equal(B.shown('p1','Luna'),'Luna');
/* Befriended, blocked and muted one by one. */
save.friends['Luna 2']=1;save.blocked.Luna=true;save.blockedIds.p1='Luna';
assert.equal(B.shown('p1','Star'),'Luna','a blocked rider does not come back under a new name');
t+=60000;assert.equal(B.shown('p2','Comet'),'Comet');assert.deepEqual(moves.at(-1),['Luna 2','Comet']);assert.equal(save.friends.Comet,1);assert.ok(!('Luna 2' in save.friends));
assert.equal(save.blocked.Luna,true);
/* The number fits, and is one of our names again. */
for(const [b,k] of [['Luna',2],['CopperCaptain',2],['Silver Meadow',12]]){const n=numbered(b,k);assert.ok(n.length<=14,n);}
for(const n of ['Luna 2','Willow 3'])assert.ok(isShownName(n)&&!isPublicName(n),n);
for(const n of ['Luna 1','Emma 2','Luna 007','<b> 2','Luna 2 call me'])assert.ok(!isShownName(n),n);
assert.deepEqual(tidyRiderNames([['p1','Luna',1],['p1','Luna',2],['p2','Emma',1],['__proto__','Luna',2],['p5','Luna',1],['p6','Luna','2']]),[['p1','Luna',1]]);

/* Through the gate: two riders with one name are two riders, and what is meant for one goes to that one. */
save={playerName:'Willow',friends:{},friendReq:{in:{},out:{}},blocked:{},blockedIds:{}};B=make();
const words=createWords();words.add('gift',['carrot']);const R='srf1/mr-test/';let clock=1e12;
const blocked=(n,id)=>!!(save.blocked[n]||save.blockedIds[id]);
const me=createSafeWire({id:()=>'pme',name:()=>'Willow',words,riders:B,blocked,now:()=>clock+=2000});
const rider=id=>createSafeWire({id:()=>id,name:()=>'Luna',words,riders:createRiderNames({mine:()=>['Luna']}),blocked:()=>false,now:()=>clock+=2000}),one=rider('p1'),two=rider('p2');
const say=(who,body,kind='chat')=>{const m=who.outgoing(R+kind,body);return me.incoming(m.topic,m.data);};
assert.equal(say(one,{ph:1}).n,'Luna');assert.equal(say(two,{ph:1}).n,'Luna 2');
assert.equal(say(one,{x:1,z:1},'pos').n,'Luna');assert.equal(say(two,{x:1,z:1},'pos').n,'Luna 2');
/* A present, a friend letter and a like for the second Luna: she takes it, the first one does not. */
const gift=me.outgoing(R+'chat',{t:'',gift:{item:'carrot',to:'Luna 2'}});
assert.ok(!JSON.stringify(gift.data).includes('Luna 2'),'the number stays on this computer');
assert.equal(two.incoming(gift.topic,gift.data).gift.to,'Luna');assert.equal(gift.data.gift.toId,'p2');
{const got=one.incoming(gift.topic,gift.data);assert.notEqual(got.gift.to,'Luna',"the first Luna is not meant, and must not take it");}
for(const [body,at] of [[{fr:{k:'req',to:'Luna 2'}},m=>m.fr.toId],[{like:'Luna 2'},m=>m.likeId],[{rep:{who:'Luna 2',why:'unkind'}},m=>m.rep.whoId]]){const m=me.outgoing(R+'chat',{t:'',...body});assert.equal(at(m.data),'p2',JSON.stringify(m.data));}
/* Blocking one of them leaves the other. */
save.blocked['Luna 2']=true;save.blockedIds.p2='Luna 2';
{const a=say(one,{ph:1}),b=say(two,{ph:1});assert.equal(a.n,'Luna');assert.ok(!b||b.n==='Luna 2','the blocked one keeps her name, so the game can drop her line');}
const old=tidySocialSave({playerName:'Willow',horses:[],friends:{'Luna 2':1,Emma22:1},riderNames:[['p2','Luna',2]]},'pme');
assert.ok(old.friends['Luna 2'],'a numbered friend stays through the clean-up');assert.ok(!old.friends.Emma22);

/* A friend picks another name. The server keeps her rows from before (the boards, the basket, her ranch, a photo), and
   they arrive at every connect, before she says a word herself. They may not give her the old name back, and the message
   "is called … now" comes once and not every day. Nothing leaves this computer: the server is broker.mjs. */
{
 const room='srf1/mr-test1/',BOARDS=['lb/dist/','lb/jumps/','coop/2026-12-21/','ranch/'];let T=1.7e12;
 const book=createWords(()=>T);book.add('breed',['bay']);
 for(const older of [false,true]){                                             // older: her game does not take her own old rows away
  const srv=createBroker();let aName='Luna';
  const gate=createSafeWire({id:()=>'pa',name:()=>aName,words:book,riders:createRiderNames({mine:()=>[aName],now:()=>T}),blocked:()=>false,now:()=>T});
  const line=srv.connect(()=>{}),safe=gate.client(line);
  const send=(topic,body,o)=>{if(!older)return safe.publish(room+topic,JSON.stringify(body),o);const m=gate.outgoing(room+topic,body);if(m)srv.publish(m.topic,JSON.stringify(m.data),o);};
  const rows=()=>{for(const b of BOARDS)send(b+aName,b==='ranch/'?{pts:3,lk:0,rn:'Meadowlark Ranch',d:[]}:{v:5},{retain:true});};
  const mine=()=>[...srv.retained.keys()].filter(k=>k.endsWith('~pa'));
  const s={playerName:'Willow',friends:{Luna:1},friendReq:{in:{},out:{}},blocked:{},blockedIds:{},coopByClub:{'mr-test1':{'2026-12-21':{Luna:5}}}};
  /* One visit of the child who has her as a friend: the kept rows first, then what she says herself, then somebody who still writes about "Luna". */
  function visit(){
   const news=[],seen=[];
   const names=createRiderNames({mine:()=>['Willow'],save:()=>s,now:()=>T,changed(r,mv){s.riderNames=r;for(const [a,b] of mv){const f=s.friends[a];carryName(s,a,b);if(f)news.push(a+' is called '+b);}}});
   const w=createSafeWire({id:()=>'pb',name:()=>'Willow',words:book,riders:names,blocked:()=>false,now:()=>T});
   const c=srv.connect((topic,p)=>{if(!p)return;const m=w.incoming(topic,JSON.parse(p));if(m&&m.id==='pa'&&seen.at(-1)!==m.n)seen.push(m.n);});
   for(const f of ['lb/#','coop/#','ranch/#','pos','chat'])c.subscribe(room+f);
   const early=names.nameOf('pa');
   for(let i=0;i<60;i++){T+=500;send('pos',{x:1,z:1,h:0,sp:0});if(i%20===10)for(const [t,p] of srv.retained)c.hear(t,p);}
   c.end();T+=3.6e6;return {news,seen,early,friends:Object.keys(s.friends)};
  }
  rows();assert.deepEqual(visit(),{news:[],seen:['Luna'],early:'Luna',friends:['Luna']});
  aName='Star';rows();
  assert.equal(mine().length,older?2*BOARDS.length:BOARDS.length,older?'':'her own old rows are gone from the server');
  assert.deepEqual(visit(),{news:['Luna is called Star'],seen:['Luna','Star'],early:'Luna',friends:['Star']},'one time, when she says so herself');
  for(let day=0;day<4;day++)assert.deepEqual(visit(),{news:[],seen:['Star'],early:'Star',friends:['Star']},'day '+day+(older?', old rows still there':''));
  aName='Comet';rows();assert.deepEqual(visit().news,['Star is called Comet']);assert.deepEqual(visit(),{news:[],seen:['Comet'],early:'Comet',friends:['Comet']});
  assert.deepEqual(s.coopByClub,{'mr-test1':{'2026-12-21':{Comet:5}}},'what she brought to the basket is hers once');
  /* Somebody else's word for her (a founder on a club card, a member list) is no news either. */
  const names=createRiderNames({mine:()=>['Willow'],save:()=>s,now:()=>T+=1e6,changed:()=>assert.fail('nobody was renamed')});
  assert.equal(names.known('pa','Luna'),'Comet');assert.equal(names.nameOf('pa'),'Comet');
 }
 /* She finds an old row of her own when she comes back on another day: only that one, only her own, and only when it is old. */
 const g=createSafeWire({id:()=>'pa',name:()=>'Star',words:book,riders:createRiderNames({mine:()=>['Star']}),blocked:()=>false}),said=[],c=g.client({publish:(...a)=>said.push(a)});
 for(const [topic,old] of [['lb/dist/Luna~pa',true],['ranch/Luna~pa',true],['lb/dist/Star~pa',false],['lb/dist/Luna~pz',false],['lb/dist/Luna',false],['photo/2026-12-21/Luna~pa',false],['pos',false]]){
  assert.equal(g.leftover(room+topic),old,topic);said.length=0;c.publish(room+topic,'',{retain:true});assert.deepEqual(said,old?[[room+topic,'',{retain:true}]]:[],topic);}
}
console.log('rider names ok');
