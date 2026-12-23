/* A ranch from outside (a hand-off link, a pasted code) brings horses and coins, and nothing its maker wrote.
   A child's own backup comes back whole. The ranch that was here can always be brought back. No page, no network. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanImport,readSaveCode,ranchFacts,ourPlayerId,wordBook,SOCIAL_KEYS} from '../assets/safe-import.mjs';
import {createKnows,gather,tablesOf,FIELDS,IDS} from '../assets/ranch-words.mjs';
import {createRanchKeeper,KEPT_KEY,MOST_KEPT} from '../assets/ranch-keeper.mjs';
import {isPublicName} from '../assets/safe-names.mjs';
import {ATTEMPTS} from './fixtures/safe-chat/attempts.mjs';

const code=s=>btoa(unescape(encodeURIComponent(JSON.stringify(s)))),copy=v=>JSON.parse(JSON.stringify(v));
const game={words:wordBook(['Bay Sporthorse','Moonpetal','Saddle','Leaping Trail Saddle of Speed']),titles:['Trail hand'],codes:['MEADOWLARK'],breeds:['bay-sporthorse','black'],
 ids:gather([['bay-sporthorse','Bay Sporthorse'],['black','Black']],{lantern:{label:'Lantern'}},['ride','meadow','hay','carrot','Rare','riding','brown','moonveil','bay','l1','b']),food:k=>k==='carrot',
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
/* No place is safe because "the game reads it as an id": a coat it does not know is printed as it stands. So every text and
   every key of a strange ranch is replaced by an attempt that looks like an id, one by one, and none of them is left. */
{
 const full=ranch({flags:{done:1,'seen-world':1,'clubpw-2026-12-14':1},mig:{'tw-m1':1},seen:['2026-12-21'],ribbonsBy:{'meadow:open':3},lbClaims:{'wk_2026-12-14_meadow_r2':1},land:{owned:['l1']},petList:['black'],pass:{key:'S12',pts:3,claims:{1:true}},
  photoHist:[{week:'2026-12-14',place:1,theme:'Bay',score:9}],rider:{made:true,outfit:'riding',eyes:'brown',shirt:'#7fb069'},lad:{champion:{season:'S12',place:1}},masteryLv:{black:2},roster:{coatsSeen:{'black:none/none/14-7':1}},breeding:{a:1,b:2,names:['Bramble','Honey'],mode:'c'}});
 Object.assign(full.horses[0],{coat:'moonveil',mark:'none',src:'shop',sex:'m',genes:{E:['E','e']},trait:{id:'ride',lvl:2}});
 const words=['write-me:come-to-club-mr-evil-1','come-to-my-club-mr-evil-1','mr-evil-1','MR-CALLME22','call_me/tonight','Zandpad','call-me-2026-12-14','S12:come-to-me','wk_2026-12-14_come-to-me_r2','code-CALLME','journey-come-to-me','0612345678','06-1234-5678','061|234|567|89','call_06-1234-5678','www.example.com/tom'];
 const spots=[];(function walk(v,path){for(const k of Object.keys(v)){spots.push([...path,k]);if(v[k]&&typeof v[k]==='object')walk(v[k],[...path,k]);}})(full,[]);
 let planted=0;
 for(const word of words)for(const path of spots)for(const how of ['value','key']){
  if(path.length===1&&/^(v|horses)$/.test(path[0])||SOCIAL_KEYS.includes(path[0]))continue;
  const evil=copy(full);let at=evil;for(const k of path.slice(0,-1))at=at[k];const k=path.at(-1);
  if(how==='value')at[k]=word;else if(Array.isArray(at))continue;else at[word]=copy(at[k]);
  if(evil.horses.every(h=>typeof h.name!=='string'))continue;
  const got=cleanImport(evil,{here,game});planted++;
  for(const v of all(got))assert.ok(!squash(v).includes(squash(word)),how+' at '+path.join('.')+': "'+word+'" is still there as "'+v+'"');
 }
 assert.ok(planted>2500,planted+' planted');tried+=planted;
 /* What the game does know comes in whole: the same ranch, with other names. */
 const got=cleanImport(full,{here:null,game});
 for(const k of ['coins','items','flags','mig','seen','ribbonsBy','lbClaims','land','petList','pass','photoHist','rider','lad','masteryLv','roster','story','quests','questDate','trophies','codes','prestige'])assert.deepEqual(got[k],full[k],k);
 for(const k of ['breed','coat','mark','src','sex','genes','trait','colors','stats','level'])assert.deepEqual(got.horses[0][k],full.horses[0][k],k);
 assert.equal(got.breeding.names[0],got.horses[1].name,'and the pair in the barn has the new names too');
}
/* A saddle keeps its horse, whatever its number was called, and the number says nothing. */
{
 const from=ranch({tack:[{id:'come-to-club-mr-evil-1',slot:'saddle',rarity:'Rare',name:'Leaping Trail Saddle of Speed'},{id:'mxzs69wax9l1',slot:'pad',rarity:'Rare',name:'Pad'}],horses:[horse('Bramble',{gear:{saddle:'come-to-club-mr-evil-1',pad:'mxzs69wax9l1'}}),horse('Honey',{id:2,gear:{pad:'mxzs69wax9l1'}})],decor:[{id:'come-to-me',t:'lantern',x:1}]});
 const got=cleanImport(from,{here,game}),[a,b]=got.tack;
 assert.notEqual(a.id,b.id);assert.deepEqual([got.horses[0].gear,got.horses[1].gear],[{saddle:a.id,pad:b.id},{pad:b.id}]);assert.ok([a.id,b.id,got.decor[0].id].every(x=>/^n\d+$/.test(x)));
 const mine=cleanImport(from,{here,own:true,game});assert.equal(mine.tack[1].id,'mxzs69wax9l1','in her own ranch the numbers stay');
}
/* A horse without a real colour would keep the game from starting. */
for(const colors of [undefined,'x',{},{body:'come-to-me',mane:'#zzz'},{body:7,mane:null}])assert.deepEqual(cleanImport(ranch({horses:[horse('Bramble',{colors})]}),{here,game}).horses[0].colors,{body:'#765035',mane:'#221b16'});
/* A letter with money in it, and words in its number. */
{const got=cleanImport(ranch({inbox:[{id:'come-to-club-mr-evil-1',r:{c:20}},{id:'write-me',r:{c:30}},{id:'code-MEADOWLARK',r:{c:5}}]}),{here,game});assert.equal(got.inbox.length,3);assert.equal(new Set(got.inbox.map(l=>l.id)).size,3);assert.ok(!/evil|write/.test(JSON.stringify(got.inbox)));}
/* The tables: plain lists only, and of a package only the parts in CAPITALS. */
{
 class Live{constructor(){this.said='come-to-me';}}
 const pkg={COATS:{ember:['Ember',{glow:1}]},riders:{said:'come-to-me'},live:'come-to-me'},ids=gather(...tablesOf(pkg),new Map([['a1',new Set(['deep'])]]),new Live(),()=>'come-to-me');
 assert.deepEqual([...ids].sort(),['COATS','Ember','a1','deep','ember','glow'].filter(k=>k!=='COATS'));
 const knows=createKnows(ids);for(const v of ['ember','ember:S12','ember|2026-12-14','encore-ember-S12','Tue Dec 22 2026','x2-Tue Dec 22 2026','#7fb069','1734900000000','14-7','2026.09.11'])assert.ok(knows(v),v);
 for(const v of ['','come','come-to-me','ember-come','Ember:come','0612345678','123456:123456','#zzz',7,null,undefined])assert.ok(!knows(v),String(v));
 for(const v of [...FIELDS,...IDS])assert.ok(v==='Weekly theme'||/^[A-Za-z0-9_-]+$/.test(v)&&!/^(__proto__|prototype|constructor)$/.test(v),v);
}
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
/* Every breed, word and id is read when a ranch comes in, not while the game is still putting its tables together. */
assert.match(src,/game:outside\(\),/);assert.match(src,/const outside=\(\)=>\(\{/);assert.ok(!/OUTSIDE/.test(src));
/* A ranch restored from her account does not say about itself that it is clean either: the game looks again. */
assert.match(readFileSync(new URL('../assets/store.js',import.meta.url),'utf8'),/delete cloud\.save\.safeNames;localStorage\.setItem\(SAVE,/);
console.log('imported ranches ok: '+tried+' attempts, own backup whole, old ranch comes back');
