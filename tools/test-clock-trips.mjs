/* A clock that is set forward and back gives nothing twice and takes nothing away. The start-up of
   ranch3d.html itself runs here (week, month calendar, row of days, weekly boards of the page), on a clock
   the test moves, with one save that lives through it all. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {clock,clone,visit,newSave} from './season-fixture.mjs';
import * as cal from '../assets/season-calendar.mjs';
import * as kept from '../assets/kept-dates.mjs';
const html=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
const cut=(a,b,from=0)=>{const i=html.indexOf(a,from),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw Error('ranch3d.html no longer holds: '+(i<0?a:b));return html.slice(i,j);};
const code=[
 cut('const SAVE_ENSURES=[]','function rand8()').replace(/const SAVE_READER=.*\n/,'').replace('const RIDER_DEF_SHIRT','const _x'),
 'SAVE_ENSURES.push(s=>{s.items=s.items||{};s.stats=s.stats||{};s.flags=s.flags||{};s.inbox=s.inbox||[];s.doors=s.doors||{};});',
 cut('SAVE_ENSURES.push(ensureCore','HORSE_ENSURES.push').replace('push(ensureCore,','push('),
 cut('const CALENDAR=[','function passRewardLabel('),
 cut('function isoWeekKey(','const BOOT_INFO'),cut('function weekKey(','\n'),
 cut('function ensureWeek(s){','function weeklyFeatured(){'),
 cut('const DAILYQ=','const UMBRELLA_PAY').slice(0,0)].join('\n');
const names=['keepDates','streakToday','oldSquares','turnWeek','nextWage','wageLeft','takeWage'];
const page=new Function(...names,'firstToday','G','grantGems','genGear','store',code+`
 const syncSave=f=>{const s=runEnsures(JSON.parse(store.text));f(s);store.text=JSON.stringify(s);};let msg_=null;
 const refreshWallet=()=>{},toast=m=>store.said.push(m),setTimeout=f=>f();
 return {syncSave,addSP,weekBump,ensureWeek,calClaim,weekPayout,CALENDAR,start(){syncSave(s=>{weekRoll(s);});${cut('(function(){\n let msg=null,msg2=null;','/* ---- fast travel from the big map')}}};`);
function ranch(save={}){
 const store={text:JSON.stringify({coins:0,gems:0,keys:0,story:{era:2},...save}),said:[]};
 const P=page(...names.map(n=>kept[n]),cal.firstToday,{run(){}},(s,n)=>{s.gems+=n;},r=>({r}),store);
 const get=()=>JSON.parse(store.text),purse=()=>{const s=get();return [s.coins,s.gems,s.keys,(s.tack||[]).length];};
 return {P,store,get,purse,on(y,m,d,h=12){clock.set(y,m-1,d,h);P.start();return get();},do(f){let r;P.syncSave(s=>{r=f(s);});return r;},
  square:i=>{let r;P.syncSave(s=>{r=P.calClaim(s,i);});return r;},wage(){let r;P.syncSave(s=>{r=kept.takeWage(s,P.weekPayout);if(r){s.coins+=r.c;s.gems+=r.g;s.keys+=r.k;}});return r;}};
}

test('the month calendar comes back as it was, and pays every opened square once',()=>{
 const g=ranch();for(let d=1;d<=22;d++)g.on(2026,12,d);for(let i=0;i<5;i++)assert(g.square(i));assert.equal(g.square(0),null);
 let s=g.get();assert.equal(s.cal.i,22);assert.equal(Object.keys(s.cal.claimed).length,5);
 const before=g.purse(),want=[0,0,0,0];for(let i=5;i<22;i++){const r=g.P.CALENDAR[i];want[0]+=r.c||0;want[1]+=r.g||0;want[2]+=r.k||0;want[3]+=r.gear?1:0;}
 s=g.on(2027,1,5);const after=g.purse(),streak=75+0;
 assert.equal(after[1]-before[1],want[1]+1,'the gems of 17 squares and one for coming');assert.equal(after[2]-before[2],want[2]);assert.equal(after[3]-before[3],want[3]);assert.equal(after[0]-before[0],want[0]+streak);
 const letter=s.inbox.find(x=>x.id==='month-2026-12-6');assert(letter&&letter.body.includes('350🪙'));assert.equal(s.cal.i,1);assert.equal(s.cal.m,'2027-1');
 s=g.on(2026,12,22,18);assert.equal(s.cal.i,22,'December is open as far as it was');assert.equal(Object.keys(s.cal.claimed).length,22,'and all of it has been given');assert.deepEqual(g.purse(),after,'nothing twice');
 for(let i=0;i<22;i++)assert.equal(g.square(i),null);
 s=g.on(2026,12,23);assert.equal(s.cal.i,23);assert.equal(g.square(0),null);
 s=g.on(2027,1,5,20);assert.equal(s.cal.i,1);assert.equal(s.inbox.filter(x=>x.id.startsWith('month-2026-12')).length,2,'the 23rd square was opened later, so it comes in a letter of its own');
 for(let i=0;i<3;i++){g.on(2026,12,23);g.on(2027,1,5);}assert.equal(g.on(2026,12,23,22).cal.i,23,'a day opens one square, however often it is visited');
});
test('the real New Year: December squares nobody picked up are paid, and never again',()=>{
 const g=ranch({cal:{m:'2026-12',i:9,claimed:{0:1},day:'Thu Dec 31 2026'}}),s=g.on(2027,1,1);assert.equal(s.cal.i,1);assert.equal(s.tack,undefined);assert.equal(s.keys,2);assert.match(s.inbox[0].body,/200🪙 · 2💎/);
 const p=g.purse();g.on(2027,1,1,20);assert.deepEqual(g.purse(),p);
});
test('the row of days survives a trip, and still ends when a day is missed',()=>{
 const g=ranch();let s;for(let d=1;d<=22;d++)s=g.on(2026,12,d);assert.equal(s.streakN,22);
 assert.equal(g.on(2027,1,5).streakN,1);s=g.on(2026,12,22,18);assert.equal(s.streakN,22,'back home it is 22 again');assert.equal(g.on(2026,12,23).streakN,23);assert.equal(g.on(2026,12,25).streakN,1,'a day was missed');
 const old=ranch({streakN:9,streakLast:'Mon Dec 21 2026'});assert.equal(old.on(2026,12,22).streakN,10,'a save from before goes on');
});
test('wages: each week pays its whole wage once, whatever the clock does',()=>{
 const g=ranch();g.on(2026,12,22);g.do(s=>g.P.addSP(s,120,'x'));
 let s=g.on(2027,1,5);assert.equal(s.wkLast.week,'2026-50');assert.equal(s.wkLast.sp,120);
 s=g.on(2026,12,22,18);assert.equal(s.wk.sp,120,'the running week goes on');g.do(s=>g.P.addSP(s,40,'x'));
 s=g.on(2027,1,5,18);assert.equal(s.wkLast.sp,160,'the wage that waits is for all of it');const pay=g.wage();assert.deepEqual([pay.c,pay.g,pay.k],[840,2,1]);assert.equal(g.wage(),null);
 g.on(2026,12,22,20);assert.equal(kept.nextWage(g.get()),null);g.do(s=>g.P.addSP(s,150,'x'));g.on(2027,1,5,20);const rest=g.wage();assert.deepEqual([rest.c,rest.g,rest.k,rest.more],[600,2,0,true],'a better week pays only what is missing');
 const c=g.purse();for(let i=0;i<5;i++){g.on(2027,1,5);g.wage();g.on(2026,12,23);g.wage();}const won=g.purse()[0]-c[0];assert.equal(won,300,'one new day in five trips: its streak gift (100) and its calendar square (200), no wages');
});
test('many weeks visited ahead of time: every one of them pays when it has really come',()=>{
 const g=ranch();g.on(2026,12,1);const weeks=[];
 for(let i=12;i>0;i--){const d=new Date(2026,11,1+7*i,12);g.on(d.getFullYear(),d.getMonth()+1,d.getDate());g.do(s=>g.P.addSP(s,60,'x'));weeks.push(g.get().wk.week);g.on(2026,12,1);}
 assert.equal(g.wage().c,200,'the quiet week she left');assert.equal(g.wage(),null,'none of the others is over yet');assert.equal(Object.values(g.get().wks).filter(w=>w.open).length,12,'none is forgotten');g.on(2027,4,1);
 const paid=[];for(let w;(w=kept.nextWage(g.get()));){const r=g.wage();paid.push([w.week,r.c]);}
 assert.deepEqual(paid.map(x=>x[0]).sort(),[...new Set(weeks)].sort());assert(paid.every(x=>x[1]===490),JSON.stringify(paid));
});
test('a wage that was not collected waits, also behind a newer one',()=>{
 const g=ranch();g.on(2026,12,22);g.do(s=>g.P.addSP(s,300,'x'));g.on(2026,12,29);g.do(s=>g.P.addSP(s,60,'x'));let s=g.on(2027,1,5);
 assert.equal(s.wkLast.week,'2026-51');assert.deepEqual(s.wkOwed.map(w=>w.week),['2026-50']);assert.equal(g.wage().c,490);assert.equal(g.wage().c,1440);assert.equal(g.wage(),null);
 g.on(2027,1,12);assert.equal(g.wage().c,200);
 const claimed=ranch({wk:{week:'2026-50',sp:0,photos:0,events:0,days:0,lastDay:''},wkLast:{week:'2026-49',sp:0,days:1,claimed:true}});claimed.on(2026,12,22);assert.equal(claimed.wage(),null,'an old save is not paid a second time');
});
test('a week that turns while the game is open still pays its wages',()=>{
 const g=ranch();g.on(2026,12,23);g.do(s=>g.P.addSP(s,70,'x'));clock.set(2026,11,24,0,5);g.P.weekBump('photos');const s=g.get();assert.equal(s.wk.week,'2026-51');assert.equal(s.wk.photos,1);assert.equal(kept.nextWage(s).week,'2026-50');assert.equal(g.wage().c,490);
});
test('everything with a date of its own is found again: doors, errands, daily quests, keys, star points',()=>{
 const g=ranch();g.on(2026,12,22);
 g.do(s=>{g.P.ensureWeek(s);s.sp.pts=80;s.lbClaims={sp_0:1,rides_1:true};s.weekly.rib={h1:3};s.weekly.claimed={0:true};s.dq={date:new Date().toDateString(),prog:{feed:2},claimed:{feed:true}};s.shoes={date:new Date().toDateString(),got:[1,2]};
  s.bounty={key:new Date().toDateString(),done:['a'],home:1,kept:0};s.keyWeek='2026-12-21';s.doors={tackroom:'2026-50',cave:'2026-12-21'};s.side={active:{},done:{q1:'2026-50',q2:true}};s.pkgDate=s.photoComp=s.turtleDate=new Date().toDateString();s.roundup={week:'2026-50',delivered:3};s.tw={kitWeek:'2026-50'};s.mk={gemx:{d:new Date().toDateString(),n:2}};s.brw={wk:'2026-12-21',n:5};});
 const home=clone(g.get());g.on(2027,1,5);
 g.do(s=>{g.P.ensureWeek(s);s.sp.pts+=5;s.weekly.rib={h2:1};s.dq={date:new Date().toDateString(),prog:{},claimed:{}};s.shoes={date:new Date().toDateString(),got:[]};s.bounty.key=new Date().toDateString();s.bounty.done=[];s.bounty.home=2;s.keyWeek='2027-01-04';s.doors.cave='2027-01-04';s.side.done.q1='2027-0';s.pkgDate=new Date().toDateString();s.roundup={week:'2027-0',delivered:1};s.mk.gemx={d:new Date().toDateString(),n:0};s.brw={wk:'2027-01-04',n:1};});
 assert.deepEqual(g.get().lbClaims,{rides_1:true},'a new week, new star prizes');
 const s=g.on(2026,12,22,18);
 for(const k of ['sp','lbClaims','weekly','dq','shoes','keyWeek','doors','side','pkgDate','photoComp','turtleDate','roundup','tw','mk','brw'])assert.deepEqual(s[k],home[k],k);
 assert.deepEqual(s.bounty,{...home.bounty,home:2},'the board of the day comes back, the horses brought home stay counted');
 const f=g.on(2027,1,5,20);assert.equal(f.sp.pts,5);assert.deepEqual(f.weekly.rib,{h2:1});assert.deepEqual(f.doors,{tackroom:'2026-50',cave:'2027-01-04'});assert.equal(f.roundup.delivered,1);
});
test('years of playing keep the save small, and time that simply passes changes nothing',()=>{
 const g=ranch();let d=new Date(2026,0,1,12);const day=()=>new Date().toDateString();
 for(let i=0;i<800;i++){g.on(d.getFullYear(),d.getMonth()+1,d.getDate());g.do(s=>{g.P.ensureWeek(s);s.dq={date:day(),prog:{feed:1},claimed:{}};s.keyWeek='w'+i;s.shoes={date:day(),got:[1]};s.pkgDate=day();s.photoComp=day();g.P.addSP(s,3,'x');});d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1,12);}
 const s=g.get();assert.equal(s.streakN,800);for(const k in s.kept)assert(Object.keys(s.kept[k]).length<=14,k);assert(Object.keys(s.wks).length<=8);assert(s.wkOwed.length<=30);assert(Object.keys(s.streaks).length<=61);
 const {inbox,...rest}=s,size=JSON.stringify({kept:s.kept,wks:s.wks,wkOwed:s.wkOwed,wkPaid:s.wkPaid,streaks:s.streaks}).length;assert(size<14000,'bytes: '+size);
});
test('prizes that were won before the ladder changed still pay what they were worth',()=>{
 const src=fs.readFileSync(new URL('../assets/features/events-pvp.js',import.meta.url),'utf8'),i=src.indexOf(' const LB_PRIZES='),{lbPay,LB_PRIZES,LB_OLD_TIERS}=new Function(src.slice(i,src.indexOf(' const EXCL_BREEDS=',i))+'return {lbPay,LB_PRIZES,LB_OLD_TIERS};')();
 assert.deepEqual([{tier:'2nd',g:3000,k:0},{tier:'3rd',g:2500,k:0},{tier:'4th–10th',g:0,k:10},{tier:'11th–25th',g:0,k:5},{tier:'26th–100th',g:0,k:3},{tier:'101st–1000th',g:0,k:2}].map(lbPay),[{g:30,k:0},{g:25,k:0},{g:0,k:3},{g:0,k:2},{g:0,k:1},{g:0,k:1}]);
 for(const p of LB_PRIZES)assert.deepEqual(lbPay({...p,tier:p.label}),{g:p.g,k:p.k});assert(!LB_PRIZES.some(p=>LB_OLD_TIERS.includes(p.label)));
});
test('the weekly leaderboards: each week is settled on its own board, and each prize is paid once',()=>{
 const src=fs.readFileSync(new URL('../assets/features/events-pvp.js',import.meta.url),'utf8'),part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('events-pvp.js no longer holds: '+(i<0?a:b));return src.slice(i,j);};
 const g=ranch({weekly:{week:'',times:{},gold:{}}}),paid=[];
 const G={time:{weekKey:()=>g.week()},course:{eventPar:()=>60},net:{lbData:{}},save:{sync:f=>g.P.syncSave(f)},money:{grantGems:(s,n)=>{s.gems+=n;},refreshWallet(){}},horse:{refreshTack(){},reloadHorses(){},grantHorse:()=>({name:'x'}),genGear:()=>({})},sGem(){},ui:{rerender(){},renderLB(){}},toast(){}};
 g.week=()=>{const d=new Date();return d.getFullYear()+'-'+Math.floor((d-new Date(d.getFullYear(),0,1))/864e5/7);};
 const E=new Function('G','T','weekNo','evById','toast',part(' function hash(str)','\n')+part(' const nowWeek=','\n')+part(' const LB_PRIZES=',' /*')+part(' const wkKey=','\n')+part(' function weeklyRows(',' /* ================================================================= themed bundles')+'\nreturn {settleWeek,claimLbPrizes};')
  (G,{NEIGHBOURS:[['Willowbrook',1.1],['Fernhollow',.9]],GEAR_SLOTS:['bridle']},kept.weekNo,id=>({id,name:id}),t=>paid.push(t));
 const settle=()=>g.do(s=>E.settleWeek(s,true)),ride=(id,t)=>g.do(s=>{g.P.ensureWeek(s);const W=s.weekly;W.times=W.times||{};W.gold=W.gold||{};W.times[id]=t;W.gold[id]=true;});
 g.on(2026,12,22);settle();ride('h1',30);g.on(2027,1,5);settle();let L=g.get().lbLast;assert.deepEqual([L.week,L.claimed,L.prizes.map(p=>p.ev)],['2026-50',false,['h1']]);ride('h4',31);
 g.on(2026,12,22,18);settle();L=g.get().lbLast;assert.deepEqual(L.prizes.map(p=>p.ev),['h1'],'the week that has not come yet is not settled');ride('h2',40);E.claimLbPrizes();assert.equal(paid.length,1);
 g.on(2027,1,5,18);settle();L=g.get().lbLast;assert.deepEqual([L.claimed,L.prizes.map(p=>p.ev)],[false,['h2']],'only what was not paid yet');
 g.on(2027,1,12);settle();L=g.get().lbLast;assert.deepEqual(L.prizes.map(p=>p.week+' '+p.ev),['2026-50 h2','2027-0 h4'],'prizes that wait stay, and the next week joins them');E.claimLbPrizes();E.claimLbPrizes();assert.equal(paid.filter(t=>/Leaderboard/.test(t)).length,2);
 for(const d of [[2026,12,22],[2027,1,5],[2027,1,12]]){g.on(...d,20);assert.equal(settle(),null);}
 const old=clone(g.get());old.lbPaid=undefined;old.kept={};old.lbLast={week:'2027-0',claimed:true,prizes:[{ev:'h4'}]};old.weekly={week:'2027-0',times:{h4:31},gold:{h4:true}};assert.equal(E.settleWeek(old,true),null,'a save from before is not paid again');
});
test('house points: the row may turn while the game is open',()=>{
 clock.set(2026,11,22,10);const s=newSave();s.pass={pts:2182,key:'S12',claims:{},gold:{}};s.house={id:'barleyfold',key:'S12',pts:2182,seen:2182,posts:{}};
 for(const open of [false,true]){clock.set(2026,11,22,10);let v=visit(clone(s));clock.set(2027,0,5,10);if(open)v.pass30s();else v=visit(clone(v.save));assert.equal(v.save.house.id,null,'a new row, a new pledge');v=visit(clone(v.save));clock.set(2026,11,22,11);v=visit(clone(v.save));assert.deepEqual([v.save.house.id,v.save.house.pts,v.save.house.seen],['barleyfold',2182,2182]);
  v.add(100);v.pass30s();assert.equal(v.save.house.pts,2282);}
});
