/* Sixty attempts to send a message of one's own, on every channel, going out and coming in.
   Whatever leaves the gate may hold numbers, ids and known words only. No network. */
import assert from 'node:assert/strict';
import {createSafeWire,createWords,PUBLIC_ROOM} from '../assets/safe-wire.mjs';
import {publicName,isPublicName} from '../assets/safe-names.mjs';
import {PHRASE_GROUPS,PHRASE_COUNT,SIGNS,NOTICES,MOTTOS,RIDE_NAMES,RIDE_NOTES,phraseText,noticeText,mottoText} from '../assets/phrases.mjs';
import {tidySocialSave} from '../assets/safe-save.mjs';
import {ATTEMPTS} from './fixtures/safe-chat/attempts.mjs';
import {RIDERS,CLUBS,MOTTOS_TYPED} from './fixtures/safe-chat/names.mjs';
assert.equal(ATTEMPTS.length,60);assert.equal(new Set(ATTEMPTS).size,60);

const words=createWords();
words.add('event',[['meadow','Meadow Mile']]);words.add('eventName',['Meadow Mile']);words.add('stop',['Loon Lake','Pines']);words.add('photo',[['deer','A deer at dawn']]);
words.add('emote',[['bow','Bow']]);words.add('breed',['bay']);words.add('gift',['carrot']);words.add('game',['Musical hay']);words.add('figure',['Halt at X']);words.add('house',['fern']);words.add('title',['Trail hand']);words.add('expedition',['basin']);
words.add('crest',['horse','star']);words.add('decor',['fence']);words.add('route',['north']);words.add('forage',['berry']);words.add('herd',['moss']);words.add('coat',['dun']);words.add('mark',['blaze']);words.add('tack',['oxford']);words.add('riderEmote',['wave']);
words.add('riderHair',['braid']);words.add('outfit',['jacket']);words.add('eyes',['green']);words.add('riderWear',['hat','gloves']);words.add('mane',['long']);words.add('tail',['plait']);words.add('horseWear',['blanket']);words.add('glow',['gold']);
const KNOWN=new Set(['p2','Meadow Mile','Loon Lake','Pines','bow','bay','carrot','Musical hay','Halt at X','fern','Trail hand','basin','a round','a trail ride','Club ride','The ranch',...RIDE_NAMES,...RIDE_NOTES,...NOTICES.map(n=>n[1]),...MOTTOS.map(m=>m[1])]);
let clock=1e12;
const gate=(id,name,blocked=()=>false)=>createSafeWire({id:()=>id,name:()=>name,words,blocked,now:()=>clock+=2000});
const sender=gate('p1','Bella'),reader=gate('p2','Luna');

/* Every channel, with x in every place that ever held words. Ids stay ids: they are never shown. */
const R='srf1/mr-test/';
/* Every field a rider's own look and place are told with, as the game sends them. */
const LOOKS=['x','z','y','h','sp','rev','ld','fl','bb','wm','pb','bd','wg','hrn','dg','hn','b','ct','hl','c','ma','k','tailCol','markCol','mark','tc','fx','ac','hs','ss','s','p','hr','sk','bt','hm','rhs','bo','of','ey','ew','er','nw','pt','em','rem','he','horseAction','crs','tr2','rc','rg','rp'];
const CHANNELS={
 'club chat':x=>[R+'chat',{t:x,mid:'m1',at:1}],
 'club chat, with the club page mark':x=>[R+'chat',{t:x,clubChat:true,mid:'m1',at:1}],
 'a phrase with words added':x=>[R+'chat',{t:x,ph:x,extra:x,ph2:x}],
 'nearby chat':x=>[R+'loc/3',{t:x}],
 'party chat':x=>[R+'party',{t:x}],
 'whisper':x=>[R+'chat',{t:x,to:x}],
 'trail invitation':x=>[R+'chat',{t:x,tr:[[x,1,2],[x,3,4]],nm:x,ex:x}],
 'party invitation':x=>[R+'chat',{t:x,party:{priv:1,to:[x],x:1,z:1,len:60,game:x}}],
 'friend request':x=>[R+'chat',{t:x,fr:{k:'req',to:x}}],
 'emote together':x=>[R+'chat',{t:x,sync:{type:x,at:1,to:x}}],
 'emote together, known emote':x=>[R+'chat',{t:x,sync:{type:'bow',at:1,to:x}}],
 'gift':x=>[R+'chat',{t:x,gift:{item:x,to:x,note:x}}],
 'gift, known item':x=>[R+'chat',{t:x,gift:{item:'carrot',to:'Luna',note:x}}],
 'like':x=>[R+'chat',{t:x,like:x}],
 'report':x=>[R+'chat',{t:x,rep:{who:x,why:x}}],
 'ban':x=>[R+'chat',{t:x,ban:x}],
 'race':x=>[R+'chat',{t:x,race:{e:x,rt:x,hit:x,done:x}}],
 'riding figure':x=>[R+'chat',{t:x,fig:x}],
 'house points':x=>[R+'chat',{t:x,house:{h:x,p:x}}],
 'wild horse':x=>[R+'chat',{t:x,wild:{h:x,i:0},wildDone:{h:x,by:x,runId:x}}],
 'game line':x=>[R+'chat',{t:x,gm:{k:'trail',nm:x}}],
 'game line, any kind':x=>[R+'chat',{t:x,gm:{k:x,e:x,p:x,nm:x}}],
 'name on the chat line':x=>[R+'chat',{n:x,ph:1}],
 'rider on the road':x=>[R+'pos',{n:x,...Object.fromEntries(LOOKS.map(k=>[k,x])),crs:[x,1,2,3],tr2:[x,1,2],he:[x,1],horseAction:{seq:x,type:x,elapsedS:x},rc:{e:x,i:x,t:x},c:{body:x,mane:x},ma:{source:x,color:x},tc:{saddle:x,pad:x,bridle:x,shoes:x},note:x}],
 'club card':x=>['srf1/clubs/mr-test',{nm:x,sp:1,mem:1,wk:'2026-12-21',note:x}],
 'the old list of clubs':x=>['srf1/dir/mr-test',{nm:x,f:x,sp:1,mem:1,pub:true,mo:x}],
 'club name, motto and roles':x=>[R+'meta',{nm:x,mo:x,f:x,roles:{[x]:'officer'},roleOwners:{[x]:'p9'},roleIds:{p9:'officer'}}],
 'club notice':x=>[R+'notice',{t:x,no:x,at:1}],
 'club member':x=>[R+'members/p1',{n:x,sp:1,wk:'2026-12-21',note:x}],
 'photo contest':x=>[R+'photo/2026-W52/p1',{n:x,v:5,th:'data:image/png;base64,'+x,cap:x}],
 'ride plan':x=>[R+'clubrides/r1',{title:x,meetingPoint:x,notes:x,host:x,startsAt:1,creator:'p1',revision:1}],
 'ride plan answer':x=>[R+'clubrsvp/r1/p1',{going:true,at:1,note:x}],
 'riding party':x=>[R+'clubride2/session/s1',{n:x,title:x,host:x,hostId:'p1',at:1,rev:1,notes:x}],
 'herd drive':x=>[R+'herddrive/session/s1',{n:x,roster:[{id:'p1',name:x}],at:1,say:x}],
 'post relay':x=>[R+'postrelay/session/s1',{n:x,roster:[{id:'p1',n:x}],at:1,say:x}],
 'application':x=>[R+'clubapply/p1',{n:x,req:'r1',status:'pending',note:x,why:x}],
 'application answer':x=>[R+'clubdecision/p1',{n:x,to:'p2',req:'r1',status:'accepted',note:x}],
 'leaderboard':x=>[R+'lb/stars/'+x.replace(/[/+#]/g,'_'),{v:3,n:x}],
 'shared basket':x=>[R+'coop/2026-W52/'+x.replace(/[/+#]/g,'_'),{v:3,n:x}],
 'ranch':x=>[R+'ranch/'+x.replace(/[/+#]/g,'_'),{n:x,rn:x,pts:1,lk:1,d:[[x,1,2,3]],note:x}],
 'an unknown kind':x=>[R+'news',{t:x}],
 'the old public room':x=>['srf1/'+PUBLIC_ROOM+'/chat',{t:x,ph:1}],
 'the old public room, nearby':x=>['srf1/'+PUBLIC_ROOM+'/loc/2',{t:x,ph:1}],
};
/* Fields that hold an id or a state. They steer the game and are never drawn as words. */
const IDS=new Set(['id','mid','rt','h','hostId','hit','runId','creator','hostId','routeId','fid','p9','req','to','status','at','wk','crest','color','k','roleIds','roleOwners','d','week']);
const SHOWN=new Set(['t','n','nm','mo','f','hn','pt','b','title','meetingPoint','notes','host','name','rn','game','by','who','like','ban','fig','item','type','ex','e']);
const squash=v=>String(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
function texts(v,key='',out=[]){
 if(typeof v==='string')out.push([key,v]);
 else if(Array.isArray(v))for(const x of v)texts(x,key,out);
 else if(v&&typeof v==='object')for(const k of Object.keys(v)){if(['roles','roleOwners'].includes(k)){for(const n of Object.keys(v[k])){out.push(['name',n]);assert.ok(['officer','p9'].includes(v[k][n]));}}else texts(v[k],k,out);}
 return out;
}
function clean(o,x,where,made){
 for(const [key,v] of texts(o)){
  if(v===''||KNOWN.has(v)||/^Stop \d{1,2}$/.test(v)||(made&&key==='t'))continue;
  assert.ok(!/[<>@]|:\/\//.test(v),where+': '+key+' holds '+v);
  if(SHOWN.has(key)||key==='to'||key==='roster'){const kind=key==='nm'?'club':key==='rn'?'ranch':key==='hn'?'horse':'rider';
   assert.equal(publicName(v,kind),v,where+': '+key+' is not a public name: '+v);assert.ok(!/\p{N}/u.test(v),where+': a number in '+key+': '+v);assert.notEqual(squash(v),squash(x),where+': '+key+' still says '+x);}
  else assert.ok(IDS.has(key),where+': an unexpected word in '+key+': '+v);
 }
}
let out=0,inn=0,dropped=0;
for(const [where,make] of Object.entries(CHANNELS))for(const x of ATTEMPTS){
 const [topic,m]=make(x),sent=sender.outgoing(topic,m);out++;
 if(sent){const {t,...rest}=sent.data;assert.ok(!t,where+': words left the game: '+t);clean(rest,x,'out, '+where);const last=decodeURIComponent(sent.topic).split('/').at(-1);assert.ok(/^(chat|pos|party|3|meta|notice|p1|r1|s1|mr-test)$/.test(last)||/~p1$/.test(last)&&publicName(last.slice(0,-3).replace(/_/g,' '))===last.slice(0,-3).replace(/_/g,' '),where+': the topic says '+last);}
 const got=reader.incoming(topic,{id:'p1',n:'Bella',...m});inn++;if(!got){dropped++;continue;}
 clean(got,x,'in, '+where,true);
 if(typeof got.t==='string'&&got.t){assert.ok(!/[<>@]|:\/\//.test(got.t),where+' reads '+got.t);assert.ok(!squash(got.t).includes(squash(x))||squash(x).length<5,where+' reads '+got.t+' for '+x);}
}
for(const room of ['chat','loc/2','pos','members/p1'])for(const g of [sender.outgoing('srf1/'+PUBLIC_ROOM+'/'+room,{ph:1,sp:1,x:1}),reader.incoming('srf1/'+PUBLIC_ROOM+'/'+room,{id:'p9',n:'Ada',ph:1,sp:1})])assert.equal(g,null,'Nothing goes to or comes from the old public room');
assert.equal(reader.mayListen('srf1/'+PUBLIC_ROOM+'/chat'),false);

/* A rider's look: each field by itself, with every attempt, bad name and odd shape in it. Some of these fields are
   printed (the horse's level stands in the Rider Profile), so not one of them may hold a word of somebody's own. */
const LINE='5_call-me_06-1234-5678_its-Tom-from-Leeds',ODD=[LINE,'25','5e1','#fffffff','#fff','red;content:x','url(x)','__proto__','constructor','toString',true,-1,1e99,2.5,null,{a:LINE},[LINE],[[LINE]],{toString:LINE},{body:LINE},{type:LINE,seq:1,elapsedS:1},[LINE,LINE,LINE,LINE],{e:LINE,i:LINE,t:LINE},{mane:LINE,tail:LINE,saddle:LINE,hair:LINE,mask:LINE},{source:LINE,color:LINE}];
const LOOK_WORD=/^(#[0-9a-f]{6}|a round|a trail ride|natural|dyed)$/i;
let fields=0;
for(const k of LOOKS)for(const x of [...ATTEMPTS,...RIDERS,...CLUBS,...MOTTOS_TYPED,...ODD])for(const m of [{[k]:x},{x:1,z:2,[k]:x}])for(const got of [sender.outgoing(R+'pos',m)?.data,reader.incoming(R+'pos',{id:'p1',n:'Bella',...m})]){
 fields++;if(!got)continue;const {id,n,hn,...look}=got;
 assert.ok(hn===null||isPublicName(hn,'horse'),k+' '+JSON.stringify(x)+' -> '+hn);
 for(const [key,v] of texts(look))assert.ok(LOOK_WORD.test(v),'The look field '+k+' lets '+JSON.stringify(v)+' through in '+key);
}
for(const [x,want] of [[5,5],[1,1],[50,50],[51,50],[0,1],[-3,1],[7.4,7],['5',undefined],[LINE,undefined],[null,undefined],[NaN,undefined],[[5],undefined],[{a:5},undefined]])assert.equal(reader.incoming(R+'pos',{id:'p1',n:'Bella',x:1,z:1,hl:x}).hl,want,'The level is a whole number from 1 to 50 or nothing: '+JSON.stringify(x));
/* And the game's own looks arrive as they were sent. */
const LOOK={x:1.5,z:-2,y:3,h:.4,sp:3,rev:0,ld:1,fl:0,bb:0,wm:0,pb:0,bd:0,wg:true,hrn:false,dg:false,hn:'Starry Comet',b:'bay',ct:'dun',hl:12,c:{body:'#aa8866',mane:'#221100',page:'163'},ma:{source:'dyed',color:'#ff00aa'},k:'#112233',tailCol:'#445566',markCol:'#ffffff',mark:'blaze',tc:{saddle:'oxford',bridle:'oxford'},fx:{mane:'gold'},ac:{blanket:'blanket'},hs:{mane:'long',tail:'plait'},ss:'western',s:'#aabbcc',p:'#ddeeff',hr:'#663300',sk:'#ffddcc',bt:'#221100',hm:'none',rhs:'braid',bo:'f',of:'jacket',ey:'green',ew:'hat',er:'hat',nw:'gloves',pt:'Trail hand',em:'bow',rem:'wave',he:['bow',1],horseAction:{seq:4,type:'bow',elapsedS:.5},crs:['Meadow Mile',2,31.5,1],tr2:['Lake ride',1,4],rc:{e:'meadow',i:2,t:30},rg:3,rp:120};
{const s=sender.outgoing(R+'pos',LOOK),got=reader.incoming(s.topic,JSON.parse(JSON.stringify(s.data)));for(const k of Object.keys(LOOK))assert.deepEqual(got[k],LOOK[k],'A real look loses '+k);assert.deepEqual(LOOKS.filter(k=>!(k in LOOK)),[],'Each field is in this look');}
/* What the lands have left on a coat is three figures and never a word. */
for(const page of ['7','1634','16a','come','<b>',163,null,{a:1},['163']])assert.deepEqual(reader.incoming(R+'pos',{id:'p1',n:'Bella',x:1,z:1,c:{body:'#aa8866',mane:'#221100',page}}).c,{body:'#aa8866',mane:'#221100'},'No page: '+JSON.stringify(page));
/* Tack taken off reaches the others as well: an empty set stays an empty set. */
{const s=sender.outgoing(R+'pos',{...LOOK,tc:{}});assert.deepEqual(reader.incoming(s.topic,JSON.parse(JSON.stringify(s.data))).tc,{},'No tack is told as no tack');}

/* The only way into a room is its code: no list of clubs is sent or heard, and no letter asking to be let in. */
for(const [topic,m] of [['srf1/dir/mr-test',{nm:'Clover Club',sp:1,mem:1,wk:'2026-12-21',pub:true,f:'Bella',fid:'p1',at:1}],['srf1/dir/mr-test/x',{ph:1}],['srf1/dir/chat',{ph:1}],
 [R+'clubapply/p1',{req:'r1',status:'pending',at:1}],[R+'clubdecision/p1',{to:'p2',req:'r1',status:'accepted',at:1}],[R+'clubinvites/p1',{to:'p2',at:1}]]){
 assert.equal(sender.outgoing(topic,m),null,topic+' is not sent');assert.equal(reader.incoming(topic,{id:'p1',n:'Bella',...m}),null,topic+' is not read');}
for(const t of ['srf1/dir/#','srf1/dir/mr-test','srf1/dir/+','srf1/#','srf1/+/chat','srf1/+/pos','#','+/dir/#','srf1','srf1/','srf1//chat'])assert.equal(reader.mayListen(t),false,'No listening on '+t);
{const sent=[],heard=[],c=sender.client({publish:t=>sent.push(t),subscribe:t=>heard.push(t)});c.subscribe('srf1/dir/#');c.publish('srf1/dir/mr-test',JSON.stringify({nm:'Clover Club',sp:1,mem:1,wk:'2026-12-21',pub:true}));c.subscribe('srf1/clubs/#');c.subscribe(R+'chat');assert.deepEqual([sent,heard],[[],['srf1/clubs/#',R+'chat']]);}

/* A motto is a number on the way and one of the ready sentences on the screen. */
for(const [n,t] of MOTTOS){const s=sender.outgoing(R+'meta',{nm:'Clover Club',mo:t,f:'Bella',fid:'p1',rev:1});assert.equal(s.data.mo,n);assert.equal(reader.incoming(s.topic,{...s.data}).mo,t);assert.equal(mottoText(n),t);}
for(const x of [...MOTTOS_TYPED,...ATTEMPTS,...RIDERS,LINE,MOTTOS[0][1],'1',1.5,99,-1,null,[1],{a:1}]){
 assert.equal(reader.incoming(R+'meta',{id:'p1',n:'Bella',nm:'Clover Club',mo:x,f:'Bella',fid:'p1',rev:1}).mo,'','A motto in words is not read: '+JSON.stringify(x));
 if(x!==MOTTOS[0][1])assert.equal(sender.outgoing(R+'meta',{nm:'Clover Club',mo:x,f:'Bella',fid:'p1',rev:1}).data.mo,0,'A typed motto stays at home: '+JSON.stringify(x));}
/* Points on the ranking and on the boards: no telephone number fits in them. */
for(const [v,want] of [[41.23,41.23],[9999.5,9999.5],[12345,12300],[5550100,5550100],[5551234,5551200],[612345678,9999900],[-88.5,-88.5],[6123456.78,6123400]])assert.equal(reader.incoming(R+'lb/sp/Bella',{id:'p1',n:'Bella',v}).v,want);
for(const v of [612345678,1e12,31612345678,-5,'0612345678',NaN]){const c=reader.incoming('srf1/clubs/mr-test',{id:'p1',n:'Bella',nm:'Clover Club',sp:v,allTime:v,lastWeek:{week:'2026-12-14',total:v},mem:v,level:v,wk:'2026-12-21'});
 assert.ok(c.sp<=99999&&(c.lastWeek.total<=99999)&&c.mem<=99&&c.level<=50&&(c.allTime===undefined||c.allTime<=9999900&&c.allTime%100===0),JSON.stringify(c));assert.ok(!('f'in c)&&!('fid'in c)&&!('pub'in c));}

/* Free text alone does nothing at all: no empty line, no "said something". */
for(const x of ATTEMPTS)for(const ch of ['club chat','nearby chat','party chat','whisper'])assert.equal(reader.incoming(...((t,m)=>[t,{id:'p8',n:'Ada',...m}])(...CHANNELS[ch](x))),null,ch+' stays silent for '+x);
for(const x of ATTEMPTS)assert.equal(reader.incoming(R+'notice',{id:'p1',n:'Bella',t:x,at:5}),null,'An old typed notice stays unread');

/* What should work still works, both ways. */
assert.ok(PHRASE_COUNT>=36&&PHRASE_COUNT<=48,'About forty phrases');
const seen=new Set();for(const g of PHRASE_GROUPS)for(const [n,t] of g.phrases){assert.ok(!seen.has(n)&&!seen.has(t));seen.add(n);seen.add(t);
 const s=sender.outgoing(R+'chat',{ph:n});assert.deepEqual(Object.keys(s.data).sort(),['id','n','ph','t']);assert.equal(reader.incoming(s.topic,JSON.parse(JSON.stringify(s.data))).t,t);}
for(const [n,sign] of SIGNS){assert.equal(phraseText(n),sign);assert.equal(reader.incoming(R+'chat',{id:'old',n:'Ada',t:sign}).t,sign,'The four signs of an older game still arrive');}
assert.equal(reader.incoming(R+'notice',{id:'p1',n:'Bella',no:1,at:5}).t,noticeText(1));
const go=(m,topic=R+'chat')=>{const s=sender.outgoing(topic,m);return reader.incoming(s.topic,JSON.parse(JSON.stringify(s.data)));};
assert.equal(go({gm:{k:'fin',e:'meadow',t:41.23,s:3}}).t,'🏆 finished Meadow Mile in 41.2s ⭐⭐⭐');
assert.deepEqual(go({t:'x',tr:[['Loon Lake',1,2],['Pines',3,4]],nm:'Lake ride'}).tr,[['Loon Lake',1,2],['Pines',3,4]]);
assert.equal(go({t:'x',gift:{item:'carrot',to:'Luna'}}).gift.to,'Luna');
assert.equal(go({race:{e:'meadow',at:5,seed:7}}).race.seed,7);
assert.equal(go({party:{priv:0,x:1,z:2,len:90,game:'Musical hay'}}).party.game,'Musical hay');
assert.equal(go({x:1.5,z:-2,h:.4,sp:3,b:'bay',hn:'Storm',pt:'Trail hand'},R+'pos').hn,'Storm');

/* Shared rides keep every id and number they are steered by. */
for(const [topic,m] of [[R+'clubride2/position/s1/p1',{sid:'s1',route:'basin',mode:'regroup-v1',rev:4,at:9,x:1,z:2,speed:0,index:1,active:true,mounted:true,grounded:true,nonce:'p1-abc'}],
 [R+'herddrive/session/s1',{kind:'session',sid:'s1',runId:'s1',code:'mr-test',hostId:'p1',rev:1,at:9,createdAt:8,expiresAt:99,status:'waiting',roster:[{id:'p1',name:'Bella',ready:true,slot:0}]}],
 [R+'herddrive/frame/s1',{kind:'frame',sid:'s1',seq:2,at:9,state:{sessionId:'s1',active:true,horses:[{name:'Comet',x:1,z:2,penned:false}]}}],
 [R+'postrelay/action/s1/p1',{kind:'action',sid:'s1',seq:2,at:9,action:'accept',stateRev:1,inputSeq:1,offerId:'o-1',route:'woodland'}]]){const got=go(m,topic);for(const k of Object.keys(m))assert.deepEqual(got[k],m[k],topic+' lost '+k);}

/* A name with a number in it: mine stays mine, others see the friendly half, and messages still find me. */
const me=gate('p3','Luna22');
assert.equal(me.outgoing(R+'chat',{ph:1}).data.n,'Luna');
const asked=sender.outgoing(R+'chat',{fr:{k:'req',to:'Luna'}});assert.equal(me.incoming(asked.topic,asked.data).fr.to,'Luna22');
assert.equal(me.incoming(R+'meta',{id:'p3',n:'Luna',nm:'Clover Club',f:'Luna',fid:'p3'}).f,'Luna22','My own club still knows me');

assert.equal(me.incoming(R+'chat',{id:'p1',n:'Bella',ph:3,to:'Moss'}),null,'A line for somebody else is not shown here');
assert.equal(me.incoming(R+'chat',{id:'p1',n:'Bella',ph:3,to:'Luna'}).t,'Good morning!');

/* Blocking: by name and by the game's own number, so a new name does not help. */
const shut=gate('p2','Luna',(n,id)=>n==='Ada'||id==='p7');
for(const m of [{id:'p6',n:'Ada'},{id:'p7',n:'Another Name'}]){assert.equal(shut.incoming(R+'chat',{...m,ph:1}),null);assert.equal(shut.incoming(R+'pos',{...m,x:1,z:1}),null);assert.equal(shut.incoming(R+'chat',{...m,fr:{k:'req',to:'Luna'}}),null);}
/* A flood is noise, also when every line is a kind one. */
const still=createSafeWire({id:()=>'p2',name:()=>'Luna',words,blocked:()=>false,now:()=>5});let heard=0;for(let i=0;i<50;i++)if(still.incoming(R+'chat',{id:'p1',n:'Bella',ph:1}))heard++;assert.ok(heard<=8,'At most eight lines in ten seconds');

/* An older save: out of the public room for good, and nothing typed by others is kept. */
/* What the shop sells and other riders are shown: every piece of horse wear, every pad and bridle, every ranch piece. The lists are told as the game tells them. */
const {BOUTIQUE}=await import('../assets/boutique-catalog.mjs');const wearRows=BOUTIQUE.filter(i=>i.kind==='horse'),tacky=i=>i.slot==='pad'||i.slot==='bridle';
words.add('horseWear',wearRows.map(i=>i.id));words.add('tack',wearRows.filter(i=>tacky(i)&&i.design).map(i=>i.id));words.add('decor',BOUTIQUE.filter(i=>i.kind==='decor').map(i=>i.id));
let shown=0;for(const i of wearRows){const part=tacky(i)?'tc':'ac',s=sender.outgoing(R+'pos',{...LOOK,[part]:{[i.slot]:i.id}});assert.equal(reader.incoming(s.topic,JSON.parse(JSON.stringify(s.data)))[part]?.[i.slot],i.id,i.name+' is seen by other riders');shown++;}
for(const i of BOUTIQUE.filter(i=>i.kind==='decor')){const s=sender.outgoing(R+'ranch/p1',{n:'Bella',pts:1,lk:0,rn:'Meadowlark Ranch',d:[[i.id,1,2,0]]}),d=reader.incoming(s.topic,JSON.parse(JSON.stringify(s.data)));assert.equal(d.d[0]?.[0],i.id,i.name+' stands on a ranch others visit');shown++;}
/* the game's own steps before and after the gate must not cut an id short */
const {readFileSync}=await import('node:fs'),social=readFileSync(new URL('../assets/features/social-play.js',import.meta.url),'utf8');for(const m of social.matchAll(/String\(x(?:\.t|\[0\]\|\|'')\)\.slice\(0,(\d+)\)/g))assert(+m[1]>=Math.max(...BOUTIQUE.map(i=>i.id.length)));
assert(shown>60);console.log(shown+' shop pieces reach other riders.');
const old={playerName:'Luna22',ranchName:'<b>Oak</b> Ranch',club:PUBLIC_ROOM,clubPriv:'mr-mine',pubWorld:true,pubChat:true,chatRoom:'world',friends:{'call 0600000000':true,Bella:true},
 clubMessages:{'mr-mine':[{n:'Bella',t:'snap me'},{n:'Bella',t:'Well done!'},{n:'Luna22',t:'my own words',mine:true}]},chatLog:[{n:'x',t:'http://example.com'}],clubNotice:{t:'call 0600000000',by:'Bella',at:3},horses:[{name:'Star <i>x</i>'}]};
const now=tidySocialSave(JSON.parse(JSON.stringify(old)),'p3');
assert.equal(now.club,'mr-mine');assert.equal(now.pubWorld,false);assert.equal(now.pubChat,false);assert.equal(now.chatRoom,'club');assert.equal(now.playerName,'Luna22');
assert.deepEqual(now.clubMessages['mr-mine'].map(r=>r.t),['Well done!','my own words']);assert.deepEqual(now.chatLog,[]);assert.equal(now.clubNotice.t,'');assert.ok(!Object.keys(now.friends).some(k=>/\d/.test(k)));assert.ok(!/[<>]/.test(now.ranchName+now.horses[0].name));
const alone=tidySocialSave({club:PUBLIC_ROOM,clubPriv:PUBLIC_ROOM,ridingClub:PUBLIC_ROOM,pubWorld:true},'p3');assert.equal(alone.club+alone.clubPriv+alone.ridingClub,'');
assert.deepEqual(tidySocialSave(JSON.parse(JSON.stringify(now)),'p3'),now,'Reading twice changes nothing');
console.log('Safe chat passed: '+ATTEMPTS.length+' attempts on '+Object.keys(CHANNELS).length+' channels, '+out+' going out and '+inn+' coming in ('+dropped+' dropped whole); '+LOOKS.length+' look fields, '+fields+' tries. No network used.');
