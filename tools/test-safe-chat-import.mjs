/* A ranch from outside (a hand-off link, a pasted code) brings horses and coins, and nothing its maker wrote.
   A child's own backup comes back whole. The ranch that was here can always be brought back. No page, no network. */
import * as HOMES from '../assets/families/plan.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanImport,readSaveCode,ranchFacts,codeFacts,ourPlayerId,wordBook,SOCIAL_KEYS} from '../assets/safe-import.mjs';
import {shapeRanch,kindsOf,KINDS,RANCH,HORSE,TACK,DEVICE_KEYS} from '../assets/ranch-shape.mjs';
import {createRanchKeeper,KEPT_KEY,MOST_KEPT} from '../assets/ranch-keeper.mjs';
import {isPublicName} from '../assets/safe-names.mjs';
import {ATTEMPTS} from './fixtures/safe-chat/attempts.mjs';
import {richRanch,KINDS as TABLES} from './fixtures/safe-chat/rich-ranch.mjs';
import {saveWrites,literal,sources} from './fixtures/safe-chat/save-writes.mjs';
import * as WR from '../assets/wreath-road/rules.mjs';
import {PLAN,roadLines,placePosts} from '../assets/wreath-road/road.mjs';
import {COURSES} from '../assets/air-school-courses.mjs';
import {GRADES,sanitizeAirSave,recordFlight} from '../assets/air-school-rules.mjs';
import {TALE,SCARVES,COATS as FOAL_COATS,FEARS,sanitizeTale,taleBegin,nextStep,adoptTale} from '../assets/foal-tale-rules.mjs';
import {keepDates,streakToday,turnWeek,takeWage} from '../assets/kept-dates.mjs';
import {turnRow,rowAt,seasonAt,firstToday,DAY} from '../assets/season-calendar.mjs';
import {LEVELS,TITLES,giveGifts,giftLetter} from '../assets/features/level-gifts.js';
import {putAway,putBack} from '../assets/features/ranch-shed.js';
import {countTry} from '../assets/features/story-help.js';

const code=s=>btoa(unescape(encodeURIComponent(JSON.stringify(s)))),copy=v=>JSON.parse(JSON.stringify(v));
const game={words:wordBook(['Bay Sporthorse','Moonpetal','Saddle','Leaping Trail Saddle of Speed']),titles:['Trail hand'],codes:['MEADOWLARK'],kinds:TABLES,food:k=>k==='carrot',
 letter:id=>id==='news-1'?{from:'The Meadowlark team',title:'News',body:'Our own words.',r:{c:150}}:id==='week-2026-12-14'?{from:'Grandpa Wren',title:'Your week is in',body:'The wages are here.',open:'lbPanel'}:null};
const horse=(name,o={})=>({id:1,name,breed:'bay-sporthorse',colors:{body:'#765035',mane:'#221b16'},stats:{speed:3},level:4,xp:12,bond:80,needs:{hunger:90},gear:{saddle:'t1'},...o});
const ranch=(o={})=>({v:2,pid:'MR-ABCD1234',playerName:'Emma22',ranchName:'Emmas Ranch',founded:1,coins:4321,gems:9,keys:3,items:{carrot:10,hay:3},nextId:9,horses:[horse('Mein Pferd'),horse('Bramble',{id:2,lineage:{sireName:'Papa',damName:'Clover'}})],
 decor:[{id:'a1',t:'lantern',x:1,z:2,ry:0}],story:{era:2,done:['a','b'],step:7},trophies:{h1:1},quests:[{type:'ride',goal:3}],questDate:'Tue Dec 22 2026',tack:[{id:'t1',slot:'saddle',rarity:'Rare',name:'Leaping Trail Saddle of Speed',bonus:{speed:2},lvl:2}],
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
 assert.deepEqual(got.inbox[1].r,{c:20,items:{carrot:2}});assert.equal(got.coins,4320);
}
/* Every place of the save says what it takes (assets/ranch-shape.mjs). First: does every place have its rule? */
{
 /* Written on something that is not the save, though it is called s, h or w there. A name that is neither here nor in the
    rules is a new place of the save: give it a line in RANCH or HORSE. */
 const NOT_THE_SAVE={'index.js':['save myThing','horse myField'],'account-economy.js':['g','k','d','gt','kt','gacc','tk','it','it.[]','hist','dqd','dqn','umb','last','claimed.[]','day'].map(k=>'save '+k),
  'stats-progression.js':['save bit','save win','save t'],'course-engine.js':['save t'],'world-quarters.js':['save im','save position','save t'],'ranch.js':['save position'],'club-rides.js':['save mode','save regroup'],
  'club-herd.js':['save status','save roster'],'club-post-relay.js':['save status','save roster','save firstId','save clubPostRelay'],
  'ranch3d.html':['save dir','save g','save mode','save ring','save style','save t','save timer','save uniforms','save wy','save x','save z','horse approachCache','horse disposed','horse guidanceCache','horse heading','horse innerHTML','horse parts','horse penned','horse pos','horse roundupAvoidSide','horse roundupBlocked','horse roundupSpeed','horse sharedTarget','horse style'],
  'season-quests.js':['save house.me','save house.riders'],'tack-wardrobe.js':['save rider.rider','save rider.badge'],'stall-menu.js':['save times','save value'],'rescue-rides.js':['save rescueRide','horse heading','horse pos','horse label','horse parts'],'events2-disciplines.js':['horse _ev2'],'events2-ladder.js':['horse _ev2','horse cd'],'events-pvp.js':['horse cd','horse g'],'feast.js':['save k','save at','save l'],'foal-tale-director.mjs':['horse onCue','horse anchorPoint'],'season-hunts.js':['horse begun','horse built','horse geo','horse items','horse live','horse mat'],'world.js':['horse parts','horse tz'],
  'story-quests.js':['away','bolt','flipT','group','heading','navigation','navigationSafe','side','sized','tag','x','z'].map(k=>'horse '+k)};
 const not=(file,at)=>(NOT_THE_SAVE[file.split('/').pop()]||[]).some(k=>at===k||at.startsWith(k+'.')),social=new Set([...SOCIAL_KEYS,...DEVICE_KEYS,'inbox','safeNames','_outside','ww']);
 const inside=r=>{while(r&&!r.places&&r.of)r=r.of.find(x=>x.places||x.of);return r;};
 const unknown=(writes)=>{const out=new Set();for(const w of writes){
  if(w.root==='save'&&social.has(w.path[0]))continue;
  let r={save:RANCH,horse:HORSE,tack:TACK}[w.root],lost=false;for(const k of w.path){r=inside(r);if(k==='[]')continue;if(!r?.places)break;if(!Object.hasOwn(r.places,k)){lost=true;break;}r=r.places[k];}
  const at=w.root+' '+w.path.join('.');if(not(w.file,at))continue;
  if(lost)out.add(w.file+': '+at+'   '+w.text);else if((r=inside(r))?.places)for(const keys of w.keys)for(const k of keys)if(!Object.hasOwn(r.places,k))out.add(w.file+': '+at+' {'+k+'}   '+w.text);
 }return [...out];};
 const writes=saveWrites(),tops=new Set(writes.filter(w=>w.root==='save').map(w=>w.path[0]));
 assert.ok(writes.length>1200&&tops.size>150&&writes.some(w=>w.root==='tack')&&writes.filter(w=>w.root==='horse'&&!w.path.length).length>2,'the search still finds the places: '+writes.length);
 assert.deepEqual(unknown(writes),[],'a new place in the save has no rule in assets/ranch-shape.mjs');
 /* And the search is not blind: a place nobody told it about is found, at every depth. */
 const found=unknown(saveWrites([['new.js',"S.sync(x=>{x.motto='a';x.pass.slogan=1;x.mk={pity:{},wish:'b'};h.nick='c';h.lineage={sire:1,story:2};statBump('yells',1);x.horses.push({breed:'bay',level:1,colors:{},tattoo:'d'});});const t={slot:'pad',rarity:'Rare',bonus:{},text:'e'};"]])).map(x=>x.split('   ')[0]);
 assert.deepEqual(found.sort(),['new.js: horse  {tattoo}','new.js: horse lineage {story}','new.js: horse nick','new.js: save horses {tattoo}','new.js: save mk {wish}','new.js: save motto','new.js: save pass.slogan','new.js: save stats.yells','new.js: tack  {text}']);
 assert.deepEqual(literal("{a:1,'b-c':{d:2},e,[f]:3,g:x?{h:1}:2}",0).keys,['a','b-c','e','g']);assert.equal(literal('{const a=1;}',0),null);
 /* Every table a rule asks for is there and is not empty. An empty one would throw away an honest ranch. */
 const asked=new Set();(function walk(r,seen){if(!r||seen.has(r))return;seen.add(r);for(const k of r.kinds||[])asked.add(k);for(const x of [...Object.values(r.places||{}),...(r.of||[])])walk(x,seen);})(RANCH,new Set());
 for(const k of asked)assert.ok(KINDS[k]&&TABLES[k]?.size,'table '+k);assert.deepEqual(Object.keys(KINDS).sort(),Object.keys(TABLES).sort());
 assert.deepEqual(Object.values(kindsOf({})).filter(s=>s.size).length,Object.keys(KINDS).filter(k=>/^(catalog|collection|chapter|journeyGear|taleStep|shelf|shelfWorn)$/.test(k)).length,'without a game there are no tables, and no error');
}
/* Then: an honest ranch with everything the game can write comes in as it is, place for place. */
const rich=copy(richRanch());
{
 const {ranch:got,left}=shapeRanch(rich,TABLES);assert.deepEqual(left,[]);assert.deepEqual(got,rich);assert.deepEqual(shapeRanch(got,TABLES).ranch,rich,'and once more');
 const said=cleanImport(rich,{here:null,game});for(const k of Object.keys(rich))assert.deepEqual(said[k],rich[k],k);
 assert.equal(new Set(got.horses.map(h=>h.breed)).size,191);assert.ok(got.horses.length>480&&got.tack.length>340&&got.decor.length>=60);
 const missing=[];(function walk(r,vals,at){vals=vals.filter(v=>v!=null);if(r.places)for(const [k,x] of Object.entries(r.places)){if(x.gone)continue;const v=vals.map(o=>o[k]).filter(o=>o!=null);if(!v.length)missing.push(at+k);else walk(x,at+k==='homes.h'?[...v,...rich.horses]:v,at+k+'.');}   // a horse that lives with friends is a horse like any other
  else for(const x of r.of||[])if(x.places||x.of)walk(x,x.places&&vals.some(o=>Object.keys(x.places).some(k=>typeof o==='object'&&k in o))?vals:vals.flatMap(o=>typeof o==='object'?Object.values(o):[]),at);})(RANCH,[rich],'');
 assert.deepEqual(missing,[],'the rich ranch has every place that has a rule');
 /* The order says nothing: whatever way the maker wrote it down, the same ranch comes out. */
 const mixed=v=>Array.isArray(v)?(v.every(x=>typeof x==='string')&&!rich.breeding.names.includes(v[0])&&!/^(E|A|Cr|D|G|Rn|To|Lp|Z|Fl|e|a|n)$/.test(v[0])?[...v,...v].reverse():v.map(mixed)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,mixed(x)])):v;
 assert.equal(JSON.stringify(shapeRanch(mixed(rich),TABLES).ranch),JSON.stringify(got));
}
/* And now the other ones. One horse with every place, a few of each list, and at every place, one after the other:
   words that look like ids; ids of ours put together; ids of another table; a telephone number whole and in pieces. */
{
 const kindsWith=v=>Object.keys(TABLES).filter(k=>TABLES[k].has(v)),small={};for(const [k,v] of Object.entries(rich))small[k]=k==='horses'?[rich.horses[0],{id:2,name:rich.horses[1].name,breed:'bay',variant:'sorrel',colors:rich.horses[1].colors}]:k==='tack'?[rich.tack[8],{...rich.tack.find(t=>t.journeyChapter),secondary:'jump'},{...rich.tack.find(t=>t.catalogId),bundle:'trail'}]:v;
 const thin=v=>Array.isArray(v)?v.slice(0,3).map(thin):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).slice(0,Object.keys(v).length>4&&Object.keys(v).every(k=>kindsWith(k).length||/[^a-z]/i.test(k))?2:999).map(([k,x])=>[k,k==='genes'?x:thin(x)])):v;
 let one=thin(small);one.stats={jumps:12};for(const h of rich.horses.filter(h=>h.coat||h.genes||h.variant||h.acc||h.fx||h.prestige||h.wild?.coat))for(const k of Object.keys(h))one.horses[0][k]??=copy(h[k]);
 one.horses[0].breed='bay-sporthorse';for(const x of one.homes)x.h.breed='bay-sporthorse';Object.assign(one.foalTale,{ch:11,step:'letgo',book:[1,2,3]});
 one=shapeRanch(one,TABLES).ranch;assert.deepEqual(shapeRanch(one,TABLES).ranch,one);
 const first=Object.fromEntries(Object.keys(TABLES).map(k=>[k,[...TABLES[k].keys()].find(x=>kindsWith(x).length===1)??[...TABLES[k].keys()][0]]).filter(([k])=>k!=='perkTint'));                       // a tint is a colour, and a colour says nothing
 const WORDS=['write-me:come-to-club-mr-evil-1','come-to-my-club-mr-evil-1','mr-evil-1','MR-CALLME22','call_me/tonight','Zandpad','call-me-2026-12-14','S12:come-to-me','wk_2026-12-14_come-to-me_r2','code-CALLME','journey-come-to-me','www.example.com/tom',
  'come:house','come|house|photo','talk/photo/wave','snap:Luna524','snap:Luna388','come:S12','come-2026-12-14','house_01','come house','Come','COME','trail 06','wave12345'];
 const NUMBERS=['0612345678','06-1234-5678','061|234|567|89','call_06-1234-5678','061234','5678','123456','06123:45678','12345-67890','2061-23-45','S0612345','n0612345',612345678,61234567,6123456,612345,61234,6123,-612345678,612345.678,0.612345678,6.12345678e20];
 const LISTS=[['come','house'],['talk','photo'],['061234','5678'],[612345678],[6,1,2,3,4,5,6,7,8],[[6,1],[2,3]],{come:1,house:1},{'061234':1,'5678':1},{come:{photo:1}}];
 /* Never drawn, and too exact for three digits: the number of a horse, a place on the map, a day, the lights of a road as one bit each. */
 const EXACT=/(^|\.)(id|sire|dam|nextId|a|b|active|adoptedHorseId|ridingHorseId|companion|whistleHorse|x|z|ry)$|^\.wreathRoad\.lit\.\w+$|^\.giftDays\.[\w-]+\.\d+$/;
 const leaves=(v,at='',out=[])=>{if(v&&typeof v==='object')for(const k of Object.keys(v)){if(!Array.isArray(v))out.push([at+'.'+k,k,true]);leaves(v[k],at+'.'+k,out);}else out.push([at,v]);return out;};
 /* The same place in another horse, or further down a list, is the same place. */
 const told=l=>l[0].replace(/\.\d+(?=\.|$)/g,'.#')+'='+l[1]+(l[2]?'=key':'');
 const times=(list,x)=>list.filter(v=>typeof v==='string'&&squash(v).includes(x)).length,spots=[];(function walk(v,path){for(const k of Object.keys(v)){spots.push([...path,k]);if(v[k]&&typeof v[k]==='object')walk(v[k],[...path,k]);}})(one,[]);
 let planted=0,refused=0;
 for(const path of spots){
  const [top]=path,part={horses:top==='horses'?one.horses:[1,2,3,4].map(id=>({id,name:one.horses[0].name,breed:'bay',colors:{body:'#765035',mane:'#221b16'}})),...top==='horses'?{tack:one.tack,decor:one.decor}:{},[top]:one[top]},text=JSON.stringify(part),was=shapeRanch(part,TABLES).ranch,before=leaves(was).map(l=>l[1]),had=new Set(leaves(was).map(told));
  let real=part;for(const k of path)real=real[k];
  const plant=(x,how)=>{
   const evil=JSON.parse(text);let at=evil;for(const k of path.slice(0,-1))at=at[k];const k=path.at(-1);
   if(how==='value')at[k]=x;else if(how==='key'){if(Array.isArray(at)||typeof x==='object')return;at[x]=copy(at[k]);}else{if(!Array.isArray(at[k]))return;at[k]=[x,...at[k],x];}
   if(!Array.isArray(evil.horses)||evil.horses.every(h=>typeof h?.name!=='string'))return;
   planted++;return shapeRanch(evil,TABLES).ranch;
  },fail=(x,how,v)=>how+' at '+path.join('.')+': "'+JSON.stringify(x)+'" is still there as "'+v+'"';
  if(typeof real==='string'){let v=plant([real],'value');for(const k of path)v=v?.[k];assert.ok(!Array.isArray(v),path.join('.')+' takes a list for a word');}
  for(const how of ['value','key','more']){
   for(const x of WORDS){const got=plant(x,how);if(!got)continue;const after=leaves(got).map(l=>l[1]),s=squash(x);if(times(after,s)>times(before,s))assert.fail(fail(x,how,after.find(v=>typeof v==='string'&&squash(v).includes(s))));refused++;}
   /* An id of ours, but of another table. It may stand here only when what stood here is of the same table. */
   for(const [kind,x] of Object.entries(first)){if(how!=='value'&&!/^(emote|building|daily|call|region|breed|coat|wear|item|season|stat|event)$/.test(kind))continue;const got=plant(x,how);if(!got)continue;
    for(const l of leaves(got))if(l[1]===x&&!had.has(told(l))){const at=l[0];const old=how==='value'?[real]:how==='key'?[path.at(-1)]:real;
     assert.ok(old.some(o=>o===x||kind==='season'&&/^(bloom|sun|ember|frost)-20\d\d$/.test(o)||kindsWith(o).includes(kind)||kindsWith(o).some(k=>TABLES[k].has(x)))||/^horses\.\d\.(coatHow|wild)$|^tack\.\d\.name$/.test(path.join('.'))||/ames?(\.\d)?$/.test(at)&&(isPublicName(x,'horse')||isPublicName(x,'ranch')),fail(x,how,at));}}
   for(const x of [...NUMBERS,...LISTS]){const got=plant(x,how);if(!got)continue;
    for(const l of leaves(got)){const [at,v]=l;if(had.has(told(l)))continue;
     const digits=String(v).replace(/e\+?\d+$/,'').replace(/[^0-9]/g,'').replace(/^0+|0+$/g,'');
     if(typeof v==='number'?v<16e11&&digits.length>3&&!EXACT.test(at)&&!(/^\.(passRows|kept\.cal)\.[\w-]+\.[cg]$/.test(at)&&Number.isInteger(Math.log2(v+1))):/\d{4}/.test(String(v))&&'0612345678-6123456780'.includes(digits))assert.fail(fail(x,how,at+' = '+v));}}
  }
 }
 assert.ok(spots.length>900&&planted>150000,spots.length+' places, '+planted+' planted');tried+=planted;
 /* No text that is only digits stands anywhere, except where the game counts a list off. */
 for(const [at,v,key] of leaves(shapeRanch(rich,TABLES).ranch))if(typeof v==='string'&&!key&&/^\d+$/.test(v)&&!(/^\.horses\.\d+\.colors\.page$/.test(at)&&/^[0-6]{3}$/.test(v)))assert.fail(at+' '+v);   // Keepsake's look: three figures from 0 to 6, no more than any number may keep
}
/* The three that reached the screen of a child, and what is drawn from them. */
{
 const got=cleanImport(ranch({horses:[horse('Bramble',{coatLabel:'snap:Luna524',genes:{E:['come','house'],A:['talk','photo'],D:['061234','5678'],Z:['Z','n'],Cr:['Cr']}}),horse('Honey',{id:2,coatLabel:'Bay Dun Tobiano (mutation)',genes:{E:['E','e']}})],pass:{key:'snap:Luna388',pts:612345678,claims:{}}}),{here,game});
 assert.deepEqual([got.horses[0].coatLabel,got.horses[0].genes,got.pass],[undefined,{Z:['Z','n']},{pts:999000,claims:{}}]);assert.equal(got.horses[1].coatLabel,'Bay Dun Tobiano (mutation)');
}
/* A place nobody knows, at any depth, is left out and named. */
{const {ranch:got,left}=shapeRanch({...copy(rich),motto:'come',pass:{...rich.pass,slogan:7},horses:[{...copy(rich.horses[0]),lineage:{story:'x'}}]},TABLES);assert.deepEqual(left.sort(),['.horses.lineage.story','.motto','.pass.slogan']);assert.ok(!('motto' in got)&&!('slogan' in got.pass)&&!('story' in got.horses[0].lineage));}
/* The winter feast in its own words: whatever its rules write, all lights lit and the herd at home, comes in as it is. */
{
 const lines=roadLines({}),roads=PLAN.map(q=>({...q,posts:placePosts(lines[q.id],q)})),y=new Date().getFullYear(),r=WR.sanitizeWreaths(null,roads);for(const q of roads)for(let i=0;i<q.posts.length;i++)assert.ok(WR.hang(r,roads,q.id,i,y));WR.herdHome(r,roads,y);r.told=y;
 assert.deepEqual(Object.keys(r.gifts).sort(),[...WR.GIFTS].sort());for(const w of [r,WR.sanitizeWreaths(null,roads)]){const {ranch:got,left}=shapeRanch({horses:[{name:'Bramble'}],wreathRoad:w},TABLES);assert.deepEqual([got.wreathRoad,left],[w,[]]);}
 assert.deepEqual(shapeRanch({horses:[{name:'Bramble'}],wreathRoad:{lit:{home:612345678,come:1},done:{home:6123},gifts:{photo:1,bell:'come'},wear:{bell:'call'},herd:{year:612,times:612345678},told:'come'}},TABLES).ranch.wreathRoad,{lit:{},done:{},gifts:{},wear:{},herd:{times:99}});
}
/* The flying school and the foal who learns to fly: every flight and every step of the tale, as their own rules write them. */
{
 const s={};for(const c of COURSES)for(const g of GRADES)recordFlight(s,{id:c.id,grade:g.id,feathers:3,rings:7,of:8,soft:true});
 for(const a of [s.airSchool,sanitizeAirSave(null)]){const {ranch:got,left}=shapeRanch({horses:[{name:'Bramble'}],airSchool:a},TABLES);assert.deepEqual([got.airSchool,left],[a,[]]);}
 const play=(typed,see)=>{const r={horses:[{id:1,name:'Bramble',breed:'bay'}],foalTale:taleBegin(sanitizeTale(null),Date.now())};let n=0;for(;r.foalTale.ch<=TALE.length;n++){see(r);r.foalTale=nextStep({...r.foalTale,at:{x:12.34+n,z:-56.78},scarf:n>16?SCARVES[n%4]:null,fear:n>40?FEARS[n%3]:null,waits:n%3},Date.now());if(r.foalTale.step==='notch4')adoptTale(r,(save,breed,o)=>{const h={id:7,name:o.name,breed,src:o.src,colors:o.colors,...o.extra};save.horses.push(h);return h;},{coat:FOAL_COATS[n%3],name:typed});}see(r);return n;};
 const bare=t=>({...t,name:'',opened:0,done:0});
 assert.equal(play('Clover',r=>{const {ranch:got,left}=shapeRanch(copy(r),TABLES);assert.deepEqual([bare(sanitizeTale(got.foalTale)),left],[bare(r.foalTale),[]],'a friend is where she was in the tale');const [h,g]=[r.horses[1],got.horses[1]];if(h)assert.deepEqual([g.taleFoal,g.scarf,g.src,got.foalTale.horseId,isPublicName(g.name,'horse')],[true,h.scarf,'tale',g.id,true]);}),TALE.reduce((n,c)=>n+c.steps.length,0));
 play('Fl\u00f6ckchen',r=>{const got=cleanImport({v:2,coins:5,...copy(r),airSchool:copy(s.airSchool)},{here:null,own:true,game});assert.deepEqual([got.foalTale,got.airSchool,got.horses],[r.foalTale,s.airSchool,r.horses],'and in her own ranch the foal keeps her name, and none before she has one');});
 assert.deepEqual(shapeRanch({horses:[{name:'Bramble',taleFoal:'come',scarf:'house',src:'call'}],airSchool:{best:{come:{feathers:3},meadow:{feathers:612345678,rings:612,soft:'come',grades:{easy:'come',photo:3}}},taught:{come:1,glide:'come'},note:'come'},foalTale:{ch:612,step:'come',scarf:'call',fear:'me',coat:'house',horseId:612345,at:{x:612345678,z:'come'},book:[612,'come'],opened:612345678,done:'come',waits:612,motto:'come'}},TABLES).ranch.foalTale,{ch:13,at:{x:460},book:[12],waits:99});
}
let year;                                                                            // a ranch that was played for a year, kept for the look at her own backup further down
/* Nor is a row, a day, a week or a season lost: the game's own rules write the save, over a year with the clock going back now and then, and it comes in as it is. */
{
 const own=v=>v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0'),monday=t=>{const d=new Date(t);d.setDate(d.getDate()-(d.getDay()+6)%7);return own(d);},month=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1);};
 const pay=w=>({c:w.sp*2,g:w.events,k:1,label:''}),t0=rowAt(Date.now()).start-160*DAY+DAY/2,s={horses:[{...copy(rich.horses[0]),lvGift:undefined,title:undefined,level:50}],decor:copy(rich.decor),lbClaims:{},story:{}};
 for(let i=0;i<150;i++){
  const t=t0+(i%23===22?i-40:i)*DAY,D=new Date(t).toDateString(),W=monday(t);
  keepDates(s,{day:D,week:W,iso:'2026-'+(1+i%50),month:month(t)});turnRow(s,t,i%2);turnWeek(s,W,pay);streakToday(s,t);firstToday(s,'gift',null,t);firstToday(s,'post-'+[...TABLES.house.keys()][i%4],null,t);if(i%9===0)takeWage(s,pay);
  s.pass.pts+=60;if(i%2)s.pass.claims[i%30]=1;s.wk.sp+=10;s.wk.lastDay=D;s.dq={date:D,prog:{},claimed:{},paid:1};s.shoes={date:D,got:[1]};s.bounty={key:D,done:[D+'#1']};s.weekly={week:W,rib:{},times:{},gold:{}};s.sp={week:W,pts:20};s.lbClaims.sp_0=1;s.cal={m:month(t),i:i%28,day:D,claimed:{0:1}};s.keyWeek='2026-'+(1+i%50);s.doors={tackroom:W};s.side={active:{},done:{[[...TABLES.sideQuest.keys()][0]]:W},n:1};s.photoComp=s.turtleDate=s.pkgDate=D;s.mk={gemx:{d:D,n:1}};s.tw={kitWeek:W};s.roundup={week:W,delivered:1};s.brw={wk:'2026-'+(1+i%50),n:3};s.lad={wk:{week:W,times:{},gold:{},score:{}},rib:{total:9,byEv:{},week:W,wkTotal:2}};
 }
 giveGifts(s);putAway(s,new Set([s.decor[0].id]));putBack(s,new Set(s.decorShed.slice(0,9).map(d=>d.id)));const [ch,label]=[...TABLES.mission.keys()][20].split('|');countTry(s.story,{ch,label});
 assert.ok(Object.keys(s.passRows).length>3&&Object.keys(s.wks).length>3&&Object.keys(s.kept).length>17&&Object.keys(s.streaks).length>40&&s.wkOwed.length&&s.decorShed.length>40,'the game really wrote them');
 year=copy({v:2,...s});const {ranch:got,left}=shapeRanch(s,TABLES),name=d=>Number(d.id.slice(1));assert.deepEqual(left,[]);
 const many=o=>{const bits=n=>[...n.toString(2)].filter(b=>b==='1').length;for(const r of [...Object.values(o.passRows),...Object.values(o.kept.cal)])for(const k of ['c','g'])if(k in r)r[k]=2**bits(r[k])-1;return o;},as=many(copy(s));
 for(const k of ['pass','passRows','seasonLog','tokens','wk','wkLast','wks','wkOwed','wkPaid','streaks','kept','story'])assert.deepEqual(got[k],as[k],k);assert.ok(Object.values(s.passRows).some((r,i)=>r.c!==Object.values(as.passRows)[i].c),'and which ones it was is not said');
 for(const [what,days] of Object.entries(s.giftDays))assert.deepEqual(got.giftDays[what],[...days].sort((a,b)=>a-b),what);
 for(const k of ['decor','decorShed'])assert.deepEqual(got[k].map(({id,...d})=>d),s[k].map(({id,...d})=>d),k);assert.equal(new Set([...got.decor,...got.decorShed].map(name)).size,rich.decor.length,'every piece keeps a number of its own');
 assert.deepEqual(Object.keys(got.horses[0].lvGift),LEVELS.map(String));for(const title of [...Object.keys(TITLES),'none'])assert.equal(shapeRanch({horses:[{name:'Bramble',title}]},TABLES).ranch.horses[0].title,title);
 const Y=seasonAt(Date.now()).key;assert.deepEqual(shapeRanch({horses:[{name:'Bramble',title:'come',stand:'house',lvGift:{35:612345678,36:1}}],seasonSeen:Y,booksClosed:{[Y]:1,'come-2026':1,'frost-6123':1},giftDays:{gift:[20261223,6123,61234567,20261399],come:[20261223]},streaks:{61234567:1},kept:{come:{x:1},'doors.come':{x:1},dq:{come:{}}},passRows:{S1:{c:612345678912,due:'come'},S2:{c:612345678,g:5}}},TABLES).ranch,
  {horses:[{id:1,name:'Bramble',breed:[...TABLES.breed.keys()][0],colors:{body:'#765035',mane:'#221b16'},lvGift:{}}],seasonSeen:Y,booksClosed:{[Y]:1},giftDays:{gift:[20261223]},streaks:{},kept:{dq:{}},passRows:{S1:{},S2:{c:262143,g:3}},nextId:2,coins:0,gems:0});
}
/* Rows the game writes once a week, a day, a season or an event come in once, and no more of them than the game keeps: a column of numbers is a telephone number too. */
{
 const E=[...TABLES.event.keys()],K=[...TABLES.season.keys()],N=[6,12,34,56,78,90,12,34,56,78],got=shapeRanch({horses:[{name:'Bramble'}],photoHist:N.map(place=>({week:'2026-3',place,theme:'Weekly theme'})),lbLast:{week:'2026-3',prizes:N.map(place=>({week:'2026-3',ev:E[0],place})).concat({week:'2026-3',ev:E[1],place:3},{week:'2026-2',ev:E[0],place:5})},
  seasonLog:N.map(pts=>({key:K[1],pts})),earn:{d:'Tue Dec 22 2026',t:5,hist:N.map(t=>({d:'Tue Dec 22 2026',t}))}},TABLES).ranch;
 assert.deepEqual([got.photoHist.map(r=>r.place),got.lbLast.prizes.map(r=>r.place),got.seasonLog.map(r=>r.pts),got.earn.hist.map(r=>r.t)],[[6],[6,3,5],[6],[6]]);
 assert.equal(shapeRanch({horses:[{name:'Bramble'}],photoHist:N.map((place,i)=>({week:'2026-'+(i+1),place,theme:'Weekly theme'}))},TABLES).ranch.photoHist.length,8);
}
/* The name of a saddle is put together again from the saddle, and its age-old name stays. A design she paid for stays with its account. */
{
 const got=shapeRanch({horses:[{name:'Bramble'}],tack:[{id:'a',slot:'saddle',name:'Call Meadow Trail',primary:'jump',bonus:{jump:2},secondary:null},{id:'b',slot:'pad',name:'Aurora Pad',bonus:{speed:3}},{id:'c',slot:'saddle',name:"Grandma's Old Saddle"},{id:'d',slot:'saddle',catalogId:'tc_nobody_saddle',name:'Come'},{slot:'pad',name:'x'}]},TABLES).ranch;
 assert.deepEqual(got.tack.map(t=>t.name),['Leaping Meadow Saddle','Swift Aurora Pad',"Grandma's Old Saddle"]);assert.equal(got.tack[1].set,'Aurora');
}
/* A ranch that loses nearly everything still starts: the start needs horses with a name, a breed, colours and a number of their own. */
for(const from of [{horses:[{name:'Bramble'}]},{v:2,horses:[{name:'x',id:'come',breed:'photo',colors:'x',stats:7,gear:['a']},{name:'y',id:1},{name:'z',id:1}],nextId:'9',tack:'x',decor:{},pass:'come',story:7,breeding:{a:7},foalq:{idx:1}}]){
 const got=shapeRanch(from,TABLES).ranch;for(const h of got.horses)assert.ok(isPublicName(h.name,'horse')&&TABLES.breed.has(h.breed)&&/^#/.test(h.colors.body+h.colors.mane)&&h.id>0,JSON.stringify(h));
 assert.equal(new Set(got.horses.map(h=>h.id)).size,got.horses.length);assert.ok(got.nextId>Math.max(...got.horses.map(h=>h.id)));assert.deepEqual([got.coins,got.gems],[0,0]);assert.ok(!got.breeding&&!got.foalq);
}
/* Sound, picture and keys stay as they are on this device: a letter for every key would be a place for a message. */
{const from=ranch({keymap:{gallop:'c',jump:'a',brake:'l'},a11y:{textScale:2},muted:true,quality:'come',south:true}),got=cleanImport(from,{here:{...here,keymap:{gallop:'g'},muted:false},game});assert.deepEqual([got.keymap,got.a11y,got.muted,got.quality,got.south],[{gallop:'g'},undefined,false,undefined,undefined]);assert.deepEqual(cleanImport(from,{here,own:true,game}).keymap,from.keymap,'her own ranch brings them along');}
/* A saddle keeps its horse, whatever its number was called, and the number says nothing. */
{
 const from=ranch({tack:[{id:'come-to-club-mr-evil-1',slot:'saddle',rarity:'Rare',name:'Leaping Trail Saddle of Speed'},{id:'mxzs69wax9l1',slot:'pad',rarity:'Rare',name:'Pad'}],horses:[horse('Bramble',{gear:{saddle:'come-to-club-mr-evil-1',pad:'mxzs69wax9l1'}}),horse('Honey',{id:2,gear:{pad:'mxzs69wax9l1'}})],decor:[{id:'come-to-me',t:'lantern',x:1,z:2,ry:0}]});
 const got=cleanImport(from,{here,game}),[a,b]=got.tack;
 assert.notEqual(a.id,b.id);assert.deepEqual([got.horses[0].gear,got.horses[1].gear],[{saddle:a.id,pad:b.id},{pad:b.id}]);assert.ok([a.id,b.id,got.decor[0].id].every(x=>/^[td]\d+$/.test(x)));
 const mine=cleanImport(from,{here,own:true,game});assert.equal(mine.tack[1].id,'mxzs69wax9l1','in her own ranch the numbers stay');
}
/* A horse without a real colour would keep the game from starting. */
for(const colors of [undefined,'x',{},{body:'come-to-me',mane:'#zzz'},{body:7,mane:null}])assert.deepEqual(cleanImport(ranch({horses:[horse('Bramble',{colors})]}),{here,game}).horses[0].colors,{body:'#765035',mane:'#221b16'});
/* A letter with money in it, and words in its number. */
{const got=cleanImport(ranch({inbox:[{id:'come-to-club-mr-evil-1',r:{c:20}},{id:'write-me',r:{c:30}},{id:'code-MEADOWLARK',r:{c:5}}]}),{here,game});assert.equal(got.inbox.length,3);assert.equal(new Set(got.inbox.map(l=>l.id)).size,3);assert.ok(!/evil|write/.test(JSON.stringify(got.inbox)));}
/* And every place of a letter, one after the other: no word, no number that says more than three digits, no day before there was a game. */
{
 const whole={id:'gift-7',t:Date.UTC(2026,11,20,9,30),from:'Meadowlark Ranch',title:'x',body:'y',open:'lbPanel',claimed:1,r:{c:20,g:3,k:1,p:2,sp:4,dust:5,btok:1,tickets:1,items:{carrot:2},gear:'Rare',pet:1,emote:'wave',bag:'x',scroll:'y'}};
 const places=[...Object.keys(whole).map(k=>[k]),...Object.keys(whole.r).map(k=>['r',k]),['r','items','carrot'],['note'],['r','note'],['r','items','note']];
 for(const path of places)for(const x of ['come-to-me','0612345678','call_me/tonight','come','photo',612345678,6123,612345.678,2.6e11,['come','house'],{come:612345678}]){
  const l=copy(whole);let at=l;for(const k of path.slice(0,-1))at=at[k];at[path.at(-1)]=x;
  for(const row of cleanImport(ranch({inbox:[l]}),{here,game}).inbox){
   assert.ok(row.t===0||row.t>=Date.UTC(2024,0,1)&&row.t%6e4===0,path+' '+row.t);assert.ok([1,false].includes(row.claimed));assert.deepEqual([row.id,row.from,row.title,row.body,row.open],['mail-1','Meadowlark Ranch','A parcel for the ranch','',null]);
   for(const [k,v] of [...Object.entries(row.r),...Object.entries(row.r.items||{})])assert.ok(k==='items'||k==='carrot'||/^(c|g|k|p|sp|dust|btok|tickets)$/.test(k)&&typeof v==='number'&&String(v).replace(/0+$/,'').length<2,path+' '+k+' '+v);
   tried++;
  }
 }
}
{const got=cleanImport(ranch({inbox:[{id:'x',r:{c:612,g:345,k:678,p:90,items:{carrot:61}}}]}),{here,game}).inbox[0].r;assert.deepEqual(got,{c:600,g:300,k:600,p:90,items:{carrot:60}},'a parcel is no telephone number in pieces');}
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
/* The words the running game hands over with the question (outside() in account-economy.js). */
const NAMES_OF=['Bay Sporthorse','Daybreak Haflinger','Dusk Mustang','Season of Embers','Saddle'],mineGame={...game,food:k=>k==='carrot'||k==='apple',codes:[...TABLES.code.keys()],titles:[...TABLES.title.keys()],words:wordBook(NAMES_OF),says:new Set(['Clear 5 jumps cleanly',...TABLES.missionLabel.keys()]),prizes:wordBook([/prizes:wordBook\(\['([a-z ]+)'\]/.exec(readFileSync(new URL('../assets/features/account-economy.js',import.meta.url),'utf8'))[1],'Puppy','jump agility','Rare'])};
const REST=new Set([...SOCIAL_KEYS,'inbox']),whole=(from,here=null)=>{const got=cleanImport(readSaveCode(code(from)),{here,own:true,game:mineGame});for(const k of Object.keys(from))if(!REST.has(k))assert.deepEqual(got[k],copy(from)[k],'her own '+k+' came back as it was');return got;};
const every=(v,f,k)=>Array.isArray(v)?v.map(x=>every(x,f,k)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,every(x,f,k)])):f(v,k);
/* Everything the game can write comes back with the tick: every coat, climbed rock, theme and mark. Whatever this device holds at the same places. */
{
 whole(rich);assert.ok(year.horses.length&&Object.keys(year.kept).length>17);whole(year);
 for(const other of [1,'come',null,['a'],{a:1}])whole(rich,{...every(rich,()=>other),horses:rich.horses,pid:here.pid});
 /* As a real ranch looks: numbers to the last digit, ids made up on the spot, names she typed. */
 const id=v=>'m'+String(v).replace(/\W/g,'')+'zs69wax9l1',real=every(copy(rich),(v,k)=>typeof v==='number'&&v>1&&!['id','sire','dam','at','v'].includes(k)?v*1.0371+4321:v);
 for(const k of ['tack','decor','decorShed'])for(const o of real[k])o.id=id(o.id);for(const h of real.horses){if(h.gear)h.gear=every(h.gear,id);if(h.hitch)h.hitch=id(h.hitch);}
 ['Mein Pferd','Star 2016','Mr. Ed','Ünï & Co.','Bella 12',"D'Artagnan",'🐴 Sil','老虎'].forEach((n,i)=>{real.horses[i].name=n;});real.ranchName='Emmas Hof 2020';
 whole(real);
 /* What a friend's copy leaves out is hers: proofs of rides, the ghost of her best one, the course a record belongs to, what was paid. */
 const layout='fence:120.5,-44.0|gate:-3.2,1180.4|gate:7.0,0.0',run={runId:'mxzs69wax9l1-1-a8f3k2',saved:true,at:1766570000123},route=JSON.stringify(['r1',false,[45,95],12,2,[[0,66],[-134,31.5]]]);
 const proofs={...copy(rich),keymap:{gallop:'KeyC',jump:'Comma',care:'Digit5'},a11y:{textScale:1.25,cb:'none',contrast:true,motion:false},quality:'high',muted:true,sfxVol:0.35,
  runSaved:{version:2,...run,ev:'h1',di:1,rev:'_r2',layout:route,t:33.21,field:[{n:'Ada',target:41.234,done:false}],discipline:{judging:{refuseAt:{3:1}},ghosts:[]},items:[{x:1.23456,z:-2,type:'boost',visible:true,cd:0}]},
  rushGhost:{version:1,enabled:null,records:{'rush-river':{id:'rush-river',layout,time:61.234,runId:run.runId,step:.2,samples:[[0,1.234,5.678,0,3.141],[61.234,2,3,0,-1]]}}},
  lastTraining:{...run,stat:'jump',eventName:'Cottonwood Welcome Jump',horseName:'Mein Pferd',progress:{cleanJumps:5,dailyDone:[{type:'cleanjump',label:'Clear 5 jumps cleanly',goal:5}],story:{idx:3,label:[...TABLES.missionLabel.keys()][9],npc:'wren'}}},
  roundupRewards:{version:1,receipts:{[run.runId]:{...run,name:'Full Herd',medal:'gold'}},lastResult:{...run,name:'Full Herd'}},ribbonAwards:{version:1,byDifficulty:{'h1:open':{last:{id:run.runId,eventId:'h1',accuracy:.98765},bestRib:3,bestGold:true}}},
  wildTaming:{version:1,feeds:{'wild-mxzs-1-a8:2':true},receipts:{'wild-mxzs-1-a8':{...run,choice:'sanctuary',name:'Thistle',breed:'bay',sanctuaryLabel:'The Pines sanctuary',pay:{c:150}}}},
  paidTackArchive:[{key:'acc_12345678|3|tc_moonpetal_saddle',accountId:'acc_12345678',entitlementId:'3',catalogId:'tc_moonpetal_saddle',inventoryId:'mxzs69',wearers:[1,2]}],paidHorseArchive:[{accountId:'acc_12345678',horse:rich.horses.find(h=>/mutation/.test(h.coatLabel))}],newsRead:{'v2026.09.11':1766570000123},gradeLog:{},
  oldThing:'A walk in the hay',oldMap:{'After the rain':3}};
 Object.assign(proofs.ranchRush.records['rush-river'],{layout,lastRunId:run.runId,splits:[1.234,5.678]});Object.assign(proofs.horses[0],{exclusive:'🏅 A champion week on the weekly board',spots:[[.1234,.5]],wildEncounter:{runId:'wild-1'}});proofs.mk.lastDoor.got='Rare tack — Swift Trail Pad of Jump';
 Object.assign(proofs.sp,{why:'daily',src:{daily:120,umbrella:40}});proofs.horses[1].coatLabel='Silver Tobiano';                      // a coat that another year's game called so
 whole(proofs);
 /* And without the tick not a word of all that. */
 const strange=JSON.stringify(cleanImport(proofs,{here,game}));for(const x of ['champion week','fence:120','Silver Tobiano','walk in the hay','After the rain','The Pines','Mein Pferd','Star 2016','mxzs','acc_1','KeyC'])assert.ok(!strange.includes(x),x);
}
/* The tick opens no door for a telephone number, a web address or a sentence at a place where the game draws words of its own. */
{
 const thin=v=>Array.isArray(v)?v.slice(0,2).map(thin):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).slice(0,Object.keys(v).length>40?3:999).map(([k,x])=>[k,thin(x)])):v,one=Object.fromEntries(Object.entries(copy(rich)).map(([k,v])=>[k,k==='horses'?[]:thin(v)]));one.horses=[Object.assign({},...rich.horses.toReversed(),rich.horses[0]),rich.horses[1]];
 const spots=[];(function walk(v,path){for(const k of Object.keys(v)){spots.push([...path,k]);if(v[k]&&typeof v[k]==='object')walk(v[k],[...path,k]);}})(one,[]);let n=0;const texts={};
 for(const [i,path] of spots.entries())for(const x of [['Call me 06 1234 5678','see www.example.com today','tom@example.com'][i%3],'Come to my house tonight']){
  const name=/^Come/.test(x)&&(path.some(k=>/names?$/i.test(k)));
  for(const how of ['value','key']){
   const evil=JSON.parse(texts[path[0]]??=JSON.stringify(path[0]==='horses'?{horses:one.horses}:{horses:[horse('Luna')],[path[0]]:one[path[0]]}));let at=evil;for(const k of path.slice(0,-1))at=at[k];const k=path.at(-1);if(how==='value')at[k]=x;else if(Array.isArray(at))continue;else at[x]=at[k];
   if(!Array.isArray(evil.horses)||!evil.horses.some(h=>typeof h?.name==='string'))continue;const got=JSON.stringify(cleanImport(evil,{here,own:true,game:mineGame}));n++;
   const proof=/^Come/.test(x)&&(how==='key'||/^(exclusive|got|why|src|awards|layout|lastRunId|splits|receipts|keymap|a11y|muted|sfxVol|quality|qualityLocked|gfxStart|lookGrade|south|wild|projects|quests|runSaved|lastTraining|roundupRewards|ribbonAwards|wildTaming|rushGhost|paidTackArchive|paidHorseArchive|gradeLog|newsRead)$/.test(k));
   if(!name&&!proof)assert.ok(!got.includes(x),how+' at '+path.join('.')+': '+x);
  }
 }
 assert.ok(n>5000&&spots.length>1500,'tried '+n+' at '+spots.length);tried+=n;
 const got=cleanImport(ranch({coins:'call me',gems:'12',keys:'come-to-me',horses:[horse('Bramble',{level:'home',bond:'80'})]}),{here:null,own:true,game:mineGame});assert.deepEqual([got.coins,got.gems,got.keys,got.horses[0].level,got.horses[0].bond],[undefined,12,undefined,undefined,80],'where the game keeps a number, a word has no business');
 const S='Come to my house tonight',lists=cleanImport(ranch({coatsFound:{[S]:1,Bay:1},mastery:{[S]:9,bay:2},items:{[S]:3,carrot:1},emotes:{[S]:1},sp:{week:'2026-12-21',pts:5,src:{[S]:5,forage:2}},horses:[horse('Bramble',{coatLabel:{[S]:1},genes:{E:[S,'e']},acc:{[S]:'x'}})]}),{here:null,own:true,game:mineGame});
 assert.ok(!JSON.stringify(lists).includes(S));assert.deepEqual([lists.coatsFound,lists.mastery,lists.items,lists.sp.src],[{Bay:1},{bay:2},{carrot:1},{forage:2}],'nor is a sentence the name of a coat, a breed, a food or a source of points');
}
/* The letters about her own ranch keep their words, and the game's sources say which letters there are. */
{
 const sites=[];for(const [file,text] of sources())for(const m of text.matchAll(/inbox\??\.push\((?:s,)?\{|inboxPush\(s,\{/g)){const at=m.index+m[0].length-1;sites.push([file.split('/').pop(),text.slice(at,literal(text,at).end+1)]);}
 assert.equal(sites.length,9,'a letter in a new place: '+sites.map(s=>s[0]));
 const write=(text,o)=>new Function(...Object.keys(o),'return ('+text+')')(...Object.values(o)),site=(file,has)=>{const l=sites.filter(s=>s[0]===file&&s[1].includes(has));assert.equal(l.length,1,file+' '+has);return l[0][1];},T0=1766570000123,mail=[];
 const add=l=>mail.push({t:T0,r:null,open:null,claimed:false,from:'Meadowlark Ranch',...l,...'t' in l?{t:T0}:{}});
 const whys=['horse-roster.js','new-breeds.js'].flatMap(f=>[...sources().find(s=>s[0].endsWith('/'+f))[1].matchAll(/grantExclusive\(s,[^,]+,w\.week,'((?:[^'\\]|\\.)+)'\)/g)].map(m=>m[1].replace(/\\'/g,"'")));assert.equal(whys.length,4,whys.join());
 for(const why of [...whys,'🎟️ Season of Embers pass horse',undefined])for(const [name,label,key] of [['Mein Pferd','Dusk Mustang','duskmustang'],['Luna','Daybreak Haflinger','daybreak']])add(write(site('horse-roster.js','has come to the ranch'),{h:{id:mail.length+1,name},tag:key+':2026-12-21',why,b:[key,label]}));
 /* a family writes about the horse that lives with them: every sentence they have */
 {const own=[];for(const f of HOMES.FAMILIES)for(let n=0;n<7;n++){const l=HOMES.letterDue({h:{id:7,name:'Luna'},fam:f.id,t:0,n},1e13);own.push(l);}own.push({title:'Luna has grown up',from:'Ada, Cottonwood',body:HOMES.words(HOMES.LITTLE_NEWS,'Luna'),r:null,n:0,grown:true});for(const l of own)add(write(site('families.js',"'home-'"),{o:{h:{id:mail.length+1}},l,s:{}}));}
 add(write(site('horse-roster.js','You already have every'),{role:'pass',R:{period:'S12'}}));
 add(write(site('seasons.js','Prizes from your last row'),{o:{key:'S11',tier:24},txt:['150🪙','2💎 1🗝️','4 season tokens','+300 XP','🐶 Puppy','+400 jump XP +400 agility XP','6💎 ✨golden tack','1 breeding token']}));
 add(write(site('ranch3d.html','Squares from your last calendar'),{m:'2026-11',squares:[4,13],calPay:(s,r)=>r,CALENDAR:{4:'250🪙',13:'6💎 1🗝️ Rare tack'},s:{}}));
 for(const [sp,days] of [[340,5],[12345,1]])add(write(site('account-economy.js','Your week is in'),{w:{week:'2026-12-'+(days===1?'14':'07'),sp,days}}));
 for(const news of [[{id:7,name:'Mr. Ed',level:50,gifts:[35,40,45,50]}],[{id:8,name:'Star 2016',level:41,gifts:[40]},{id:9,name:'Luna',level:36,gifts:[35]}],Array.from({length:11},(_,i)=>({id:20+i,name:'Mein Pferd '+i,level:46,gifts:[35,45]}))])add(giftLetter(news,T0));
 const box=mail.map((l,i)=>i%4?l:{...l,claimed:T0+5});const got=cleanImport(ranch({inbox:box}),{here:null,own:true,game:mineGame}).inbox;assert.deepEqual(got.map(({open,...l})=>l),box.map(({open,...l})=>l),'every letter about her ranch is as it was');assert.ok(got.find(l=>l.id==='week-2026-12-14').open==='lbPanel');
 for(const l of cleanImport(ranch({inbox:box}),{here,game:mineGame}).inbox)assert.ok(/^week-/.test(l.id)&&l.body==='The wages are here.'||/^mail-\d+$/.test(l.id)&&l.title==='A parcel for the ranch'&&l.body===''&&l.from==='Meadowlark Ranch','a friend\'s letters tell nobody else: '+l.id);   // what lay in a letter comes as a parcel, without a word
 /* Not one of these sentences: no words. A name in it is looked at like every other name. */
 for(const [id,o] of [['horse-1-x',{title:'🐴 Luna has come to the ranch',body:'Come to my house tonight: Luna the Dusk Mustang.'}],['horse-1-x',{title:'🐴 Luna has come to the ranch',body:'An exclusive horse: Luna the one who calls you.'}],['horse-1-x',{title:'🐴 bel 0612345678 has come to the ranch',body:'An exclusive horse: Luna the Dusk Mustang.'}],['m1',{title:'Hello',body:'Write to me'}],
  ['row-S1',{title:'🎟️ Prizes from your last row',body:'Your last row of prizes ended on tier 4. You had not picked up everything, so here it is, all of it yours: come to my house.'}],['row-S1',{title:'🎟️ Prizes from your last row',body:'Your last row of prizes ended on tier 4. You had not picked up everything, so here it is, all of it yours: 0612345678🪙.'}],
  ['lvgift-1',{from:'Grandpa Wren',title:'🎁 A gift for Luna',body:'Luna is level 41 now, and a horse that has learned so much deserves something of its own: a phone call. You find them under 🐎 My Horses, or in Care under 🎁 Level gifts.'}]])
  assert.deepEqual(cleanImport(ranch({inbox:[{from:'Meadowlark Ranch',t:T0,r:null,open:null,claimed:false,id,...o}]}),{here:null,own:true,game:mineGame}).inbox,[],id+' '+o.body);
 /* A full box puts the unopened letters first, and there may be more than sixty of them. */
 const full=Array.from({length:70},(_,i)=>({id:'gift-'+i,t:T0,r:{c:20},claimed:i<45?false:T0}));assert.equal(cleanImport(ranch({inbox:full}),{here:null,own:true,game:mineGame}).inbox.filter(l=>!l.claimed).length,45);
}
/* 4. What the question may show. */
assert.deepEqual(ranchFacts(ranch()),{horses:2,coins:4321,id:'MR-ABCD1234'});
assert.deepEqual(codeFacts(ranch({coins:612345678,pid:'MR-CALLME22'}),here),{horses:2,coins:612000000,id:''},'no telephone number and no word in the question itself');assert.equal(codeFacts(ranch({pid:here.pid}),here).id,here.pid);
for(const x of ['MR-abcd1234','MR-ABCD12345','MR-ABCD123<','call me',7,null,{}])assert.equal(ourPlayerId(x),'');
assert.deepEqual(ranchFacts({horses:'many',coins:'<b>',pid:'<b>MR-ABCD1234'}),{horses:0,coins:0,id:''});
for(const bad of ['','{}','hello',code({v:2}),code({v:'2',horses:[horse('A')]}),code({v:2,horses:[]}),code({v:2,horses:['x']}),code([1])])assert.equal(readSaveCode(bad),null);
assert.equal(readSaveCode(' '+code(ranch())+' \n').coins,4321);
{const got=cleanImport(JSON.parse('{"v":2,"horses":[{"name":"Honey"}],"__proto__":{"x":1},"items":{"constructor":{"a":1},"carrot":7,"apple":"7"}}'),{here,game});assert.ok(!Object.hasOwn(got,'__proto__'));assert.ok(!Object.hasOwn(got.items,'constructor'));assert.deepEqual(got.items,{carrot:7});}

/* 5. The ranch that was here. */
/* The page that is left while the next one loads may not take the offer: both ways out say so, and the clock asks. */
{const src=readFileSync(new URL('../assets/features/account-economy.js',import.meta.url),'utf8');assert.equal(src.split('  return leave();').length,3);
 /* And the page that is left writes nothing more into the ranch that was just loaded; everything else on the device it may still write. */
 {const cut=src.slice(src.indexOf(' function leave(){'));const put=[];class Storage{setItem(k,v){put.push([k,v]);}}let to='';const leave=new Function('Storage','S','location','let leaving=false;'+cut.slice(0,cut.indexOf('\n'))+';return ()=>[leave(),leaving];')(Storage,{KEY:'save'},{pathname:'/x',replace(u){to=u;}});
  const box=new Storage();box.setItem('save','a');assert.deepEqual(leave(),[true,true]);box.setItem('save','b');box.setItem('sound','c');assert.deepEqual(put,[['save','a'],['sound','c']]);assert.equal(to,'/x');}
 assert.ok(src.includes('if(leaving)return;keeper.settle();'));}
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
{ // but slow is not broken: whoever presses "Retry loading" keeps the loaded ranch, and only real errors count
 const s=shelf();s.setItem(KEY,A);const K=createRanchKeeper(s,KEY);K.slow();assert.equal(s.getItem(KEPT_KEY),null);K.load(L);
 for(let i=0;i<8;i++){assert.equal(K.rescue(),false);K.slow();}assert.equal(s.getItem(KEY),text(L));
 let starts=0;while(!K.rescue()&&starts<9)starts++;assert.equal(starts,3,'after eight slow starts it still has its three tries');assert.equal(s.getItem(KEY),A);K.slow();assert.equal(s.getItem(KEY),A);assert.equal(K.rescue(),false);
 K.load(L);let waits=0;while(!K.rescue()&&waits<99){K.slow();waits++;}assert.ok(waits>9&&waits<20,'and one that hangs for ever goes out too: '+waits);assert.equal(s.getItem(KEY),A);
 K.load(L);K.rescue();K.slow();K.rescue();K.settle();assert.deepEqual([JSON.parse(s.getItem(KEPT_KEY)).trying,JSON.parse(s.getItem(KEPT_KEY)).slow],[0,0]);
}
/* 6. The page uses them: one way in for a pasted code and a link, and no old way left. */
const src=readFileSync(new URL('../assets/features/account-economy.js',import.meta.url),'utf8'),html=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
assert.equal(src.match(/keeper\.load\(/g).length,1);assert.match(src,/keeper\.load\(cleanImport\(o,\{here:S\.fresh\(\),own,/);assert.ok(!/localStorage\.setItem\(S\.KEY,JSON\.stringify\(o\)\)/.test(src));
assert.match(src,/This REPLACES the ranch on this device\./);assert.ok(html.indexOf('createRanchKeeper(localStorage,SAVE_KEY).rescue()')<html.indexOf('save=JSON.parse(localStorage.getItem(SAVE_KEY))'));
/* Every breed, word and id is read when a ranch comes in, not while the game is still putting its tables together. */
assert.match(src,/game:outside\(\),/);for(const k of ['kinds','words','prizes','says','titles','codes','food'])assert.match(src.slice(src.indexOf('const outside=')),new RegExp('^[\\s\\S]{0,1700}\\b'+k+':'),k);assert.match(src,/const outside=\(\)=>\(\{/);assert.ok(!/OUTSIDE/.test(src));
/* A ranch restored from her account does not say about itself that it is clean either: the game looks again. */
assert.match(readFileSync(new URL('../assets/store.js',import.meta.url),'utf8'),/delete cloud\.save\.safeNames;localStorage\.setItem\(SAVE,/);
console.log('imported ranches ok: '+tried+' attempts, own backup whole, old ranch comes back');
