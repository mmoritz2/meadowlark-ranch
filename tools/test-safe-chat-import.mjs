/* A ranch from outside (a hand-off link, a pasted code) brings horses and coins, and nothing its maker wrote.
   A child's own backup comes back whole. The ranch that was here can always be brought back. No page, no network. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanImport,readSaveCode,ranchFacts,ourPlayerId,wordBook,SOCIAL_KEYS} from '../assets/safe-import.mjs';
import {createRanchKeeper,KEPT_KEY,MOST_KEPT} from '../assets/ranch-keeper.mjs';
import {isPublicName} from '../assets/safe-names.mjs';
import {ATTEMPTS} from './fixtures/safe-chat/attempts.mjs';

const code=s=>btoa(unescape(encodeURIComponent(JSON.stringify(s)))),copy=v=>JSON.parse(JSON.stringify(v));
const game={words:wordBook(['Bay Sporthorse','Moonpetal','Saddle','Leaping Trail Saddle of Speed']),titles:['Trail hand'],codes:['MEADOWLARK'],breeds:['bay-sporthorse','black'],food:k=>k==='carrot',
 letter:id=>id==='news-1'?{from:'The Meadowlark team',title:'News',body:'Our own words.',r:{c:150}}:id==='week-2026-12-14'?{from:'Grandpa Wren',title:'Your week is in',body:'The wages are here.',open:'lbPanel'}:null};
const horse=(name,o={})=>({id:1,name,breed:'bay-sporthorse',colors:{body:'#765035',mane:'#221b16'},stats:{speed:3},level:4,xp:12,bond:80,needs:{hunger:90},gear:{saddle:'t1'},...o});
const ranch=(o={})=>({v:2,pid:'MR-ABCD1234',playerName:'Emma22',ranchName:'Emmas Ranch',founded:1,coins:4321,gems:9,keys:3,items:{carrot:10,hay:3},nextId:9,horses:[horse('Mein Pferd'),horse('Bramble',{id:2,lineage:{sireName:'Papa',damName:'Clover'}})],
 decor:[{id:'a1',t:'lantern',x:1,z:2,ry:0}],story:{era:2,done:['a','b'],step:7},trophies:{meadow:1},quests:[{type:'ride',goal:3}],questDate:'Tue Dec 22 2026',tack:[{id:'t1',slot:'saddle',rarity:'Rare',name:'Leaping Trail Saddle of Speed',bonus:{speed:2},lvl:2}],
 prestige:{title:'Trail hand',pts:4},codes:{MEADOWLARK:1},inbox:[{id:'news-1',t:5,from:'x',title:'y',body:'z',r:{c:1},open:null,claimed:7}],
 club:'mr-emma-1',clubPriv:'mr-emma-1',ridingClub:'mr-emma-1',friends:{Willow:1},blocked:{Storm:true},blockedIds:{p9:'Storm'},chatRoom:'club',safeNames:1,...o});
const here=ranch({pid:'MR-HERE0001',playerName:'Willow',ranchName:'Willow Ranch',coins:55,horses:[horse('Honey')],club:'mr-mine-1',clubPriv:'mr-mine-1',ridingClub:'mr-mine-1',friends:{Star:1},blocked:{Comet:true},blockedIds:{p7:'Comet'},friendReq:{in:{Maple:1},out:{}},chatLog:[{n:'Star',t:'Hello!',at:1}],reports:[{who:'Comet'}]});

/* 1. Somebody else's ranch: every place in it holds an attempt. */
const all=(v,out=[])=>{if(typeof v==='string')out.push(v);else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){out.push(k);all(x,out);}return out;};
const squash=v=>String(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
let tried=0;
for(const x of [...ATTEMPTS,'Call me 06 1234 5678','<img src=x onerror=alert(1)>','meet@example.com']){
 const evil=ranch({pid:x,playerName:x,ranchName:x,horses:[horse(x,{lineage:{sireName:x,damName:x},note:x,breed:x,colors:{body:'#765035',mane:'#221b16'}})],tack:[{id:'t1',slot:'saddle',name:x,rarity:'Rare',bonus:{speed:2}}],
  decor:[{id:'a1',t:'lantern',label:x,x:1}],prestige:{title:x},codes:{[x]:1,MEADOWLARK:1},story:{era:2,done:['a'],text:x},notes:x,
  inbox:[{id:'news-1',title:x,body:x,from:x,r:{c:9e9}},{id:'mail-9',title:x,body:x,from:x,r:{c:20,items:{carrot:2,[x]:1}}},{id:'mail-8',title:x,body:x,from:x},{id:x,title:x}],
  club:x,clubPriv:x,ridingClub:'mr-evil-1',clubNotice:{t:x,by:x,at:1},clubMeta:{name:x,motto:x,founder:x},friends:{[x]:1,Fern:1},friendReq:{in:{[x]:1},out:{}},chatLog:[{n:x,t:x,at:1}],chatRoom:x,blocked:{[x]:1},riderNames:[['p1',x,1]]});
 const got=cleanImport(readSaveCode(code(evil)),{here,game});tried++;
 assert.equal(got.safeNames,undefined,'no save says about itself that it is clean');
 for(const k of SOCIAL_KEYS)assert.deepEqual(got[k],here[k],k+' stays as it is on this device');
 const own=new Set(all(Object.fromEntries(SOCIAL_KEYS.map(k=>[k,here[k]]))));
 if(squash(x).length>4)for(const v of all(got))if(!own.has(v))assert.ok(!squash(v).includes(squash(x)),'"'+x+'" is still there as "'+v+'"');
 for(const v of all(got))assert.ok(!/[<>`]|:\/\//.test(v),v);
 assert.ok(isPublicName(got.horses[0].name,'horse')||got.horses[0].name===x,got.horses[0].name);
 assert.equal(got.inbox.length,2);assert.deepEqual(got.inbox[0],{id:'news-1',t:0,from:'The Meadowlark team',title:'News',body:'Our own words.',r:{c:150},open:null,claimed:false});
 assert.deepEqual(got.inbox[1].r,{c:20,items:{carrot:2}});assert.equal(got.coins,4321);
}
/* Places the game reads as an id are never drawn. A word may stand there, a telephone number or an address may not. */
for(const x of ['0612345678','06-1234-5678','call_06-1234-5678','www.example.com','www.example.com/tom']){const got=cleanImport(ranch({flags:{[x]:1,done:1},look:x,seen:[x,'2026-12-21','m1734900000000']}),{here,game});assert.ok(!JSON.stringify(got).includes(x),x);assert.deepEqual(got.seen.slice(1),['2026-12-21','m1734900000000']);assert.equal(got.flags.done,1);}
/* 2. The same without a ranch here yet: a new ID, no club, nobody's friends. */
{const got=cleanImport(ranch(),{here:null,game});for(const k of SOCIAL_KEYS)assert.equal(got[k],undefined,k);assert.equal(got.horses.length,2);}
/* 3. Her own ranch: whole. Horses, names, coins, items, tack, story, letters, club and friends. */
{
 const mine=ranch({clubNotice:{t:'Call me 0612345678',by:'Emma22',at:1},friends:{Willow:1,'Luna 2':1},riderNames:[['p2','Luna',2]]}),got=cleanImport(readSaveCode(code(mine)),{here,own:true,game});
 for(const k of ['v','coins','gems','keys','items','nextId','decor','story','trophies','quests','questDate','tack','prestige','codes','founded','ranchName','playerName','pid','club','clubPriv','ridingClub','friends'])assert.deepEqual(got[k],mine[k],k+' came back');
 assert.deepEqual(got.horses,mine.horses);assert.equal(got.inbox[0].claimed,7,'a claimed letter pays once');
 assert.ok(!/06123/.test(JSON.stringify(got)),'words that reach out of the game are gone, also in her own');
 assert.equal(got.safeNames,undefined,'the game cleans it once more at the next start');
 assert.ok(got.blocked.Comet&&got.blocked.Storm&&got.blockedIds.p7&&got.blockedIds.p9,'whoever is blocked here stays blocked');
}
{const got=cleanImport(ranch({inbox:[{id:'gift-7',title:'For you',body:'x',r:{gear:'Rare',c:20,evil:9},claimed:false}]}),{here,own:true,game});assert.deepEqual(got.inbox[0].r,{c:20,gear:'Rare'},'a present she has not opened yet is still in her own ranch');}
/* A name she typed that would lead somebody out of the game is not kept, not even in her own ranch. */
for(const n of ['bel 0612345678','www.example.nl','me@example.com']){const got=cleanImport(ranch({horses:[horse(n)]}),{here,own:true,game});assert.notEqual(got.horses[0].name,n);assert.ok(isPublicName(got.horses[0].name,'horse'));}
/* 4. What the question may show. */
assert.deepEqual(ranchFacts(ranch()),{horses:2,coins:4321,id:'MR-ABCD1234'});
for(const x of ['MR-abcd1234','MR-ABCD12345','MR-ABCD123<','call me',7,null,{}])assert.equal(ourPlayerId(x),'');
assert.deepEqual(ranchFacts({horses:'many',coins:'<b>',pid:'<b>MR-ABCD1234'}),{horses:0,coins:0,id:''});
for(const bad of ['','{}','hello',code({v:2}),code({v:'2',horses:[horse('A')]}),code({v:2,horses:[]}),code({v:2,horses:['x']}),code([1])])assert.equal(readSaveCode(bad),null);
assert.equal(readSaveCode(' '+code(ranch())+' \n').coins,4321);
{const got=cleanImport(JSON.parse('{"v":2,"horses":[{"name":"Honey"}],"__proto__":{"x":1},"items":{"constructor":{"a":1},"carrot":"7"}}'),{here,game});assert.ok(!Object.hasOwn(got,'__proto__'));assert.ok(!Object.hasOwn(got.items,'constructor'));assert.equal(got.items.carrot,7);}

/* 5. The ranch that was here. */
function shelf(room=1e9){const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){let n=v.length;for(const [q,w] of m)if(q!==k)n+=w.length;if(n>room)throw Error('full');m.set(k,v);},removeItem:k=>m.delete(k)};}
const KEY='save',text=s=>JSON.stringify(s),A=text(here),L=cleanImport(ranch(),{here,game});
{
 const s=shelf();s.setItem(KEY,A);let t=100;const K=createRanchKeeper(s,KEY,()=>t++);
 assert.equal(K.offer(),null);assert.equal(K.load(L),true);assert.equal(s.getItem(KEY),text(L));
 assert.deepEqual(K.kept(),[{i:0,at:100,horses:1,coins:55,own:true}]);
 assert.equal(K.rescue(),false);K.settle();assert.equal(K.offer().horses,1);assert.equal(K.offer(),null,'asked once');
 assert.equal(K.bringBack(0),true);assert.equal(s.getItem(KEY),A,'letter for letter the same ranch');assert.equal(K.offer(),null);
 assert.equal(K.kept().length,1);assert.equal(K.kept()[0].own,false);assert.equal(K.bringBack(0),true);assert.equal(s.getItem(KEY),text(L),'and she may change her mind');
 /* One strange ranch after the other does not push out her own. */
 for(let i=0;i<9;i++)K.load({...L,coins:i});assert.equal(K.kept().length,MOST_KEPT);const own=K.kept().find(r=>r.own);assert.ok(own&&own.coins===55);K.bringBack(own.i);assert.equal(s.getItem(KEY),A);
}
{ // no room for the copy: nothing is loaded and nothing is lost
 const s=shelf(A.length+300);s.setItem(KEY,A);const K=createRanchKeeper(s,KEY);assert.equal(K.load(L),false);assert.equal(s.getItem(KEY),A);assert.equal(s.getItem(KEPT_KEY),null);
}
{ // a ranch that never starts goes out again by itself
 const s=shelf();s.setItem(KEY,A);const K=createRanchKeeper(s,KEY);K.load(L);let starts=0;while(!K.rescue()&&starts<9)starts++;assert.equal(starts,3);assert.equal(s.getItem(KEY),A);assert.equal(K.rescue(),false);
}
/* 6. The page uses them: one way in for a pasted code and a link, and no old way left. */
const src=readFileSync(new URL('../assets/features/account-economy.js',import.meta.url),'utf8'),html=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
assert.equal(src.match(/keeper\.load\(/g).length,1);assert.match(src,/keeper\.load\(cleanImport\(o,\{here:S\.fresh\(\),own,/);assert.ok(!/localStorage\.setItem\(S\.KEY,JSON\.stringify\(o\)\)/.test(src));
assert.match(src,/This REPLACES the ranch on this device\./);assert.ok(html.indexOf('createRanchKeeper(localStorage,SAVE_KEY).rescue()')<html.indexOf('save=JSON.parse(localStorage.getItem(SAVE_KEY))'));
/* A ranch restored from her account does not say about itself that it is clean either: the game looks again. */
assert.match(readFileSync(new URL('../assets/store.js',import.meta.url),'utf8'),/delete cloud\.save\.safeNames;localStorage\.setItem\(SAVE,/);
console.log('imported ranches ok: '+tried+' attempts, own backup whole, old ranch comes back');
