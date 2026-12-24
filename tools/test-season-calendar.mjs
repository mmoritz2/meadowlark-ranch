/* The season outside the window: the real date decides, in both halves of the world. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {firstToday,seasonAt,seasonByNumber,rowAt,seasonOfRow,oldSeasonOfRow,ROW_EPOCH,DAY} from '../assets/season-calendar.mjs';
const at=(...a)=>new Date(...a).getTime();
let n=0;const ok=(name,f)=>{f();n++;console.log('ok',name);};

ok('six dates, north and south',()=>{
 for(const [when,north,south] of [
  [[2026,11,25,9],'frost','sun'],      // Christmas
  [[2027,1,14,9],'frost','sun'],       // Valentine's
  [[2027,3,1,9],'bloom','ember'],      // first of April
  [[2026,9,31,20],'ember','bloom'],    // Halloween
  [[2026,11,31,23,59,59],'frost','sun'],
  [[2028,1,29,12],'frost','sun'],      // a leap day
 ]){assert.equal(seasonAt(at(...when)).id,north,when.join('-'));assert.equal(seasonAt(at(...when),true).id,south,when.join('-')+' south');}
});
ok('every month of the year',()=>{
 const north=['frost','frost','bloom','bloom','bloom','sun','sun','sun','ember','ember','ember','frost'];
 for(let m=0;m<12;m++)for(const d of [1,15,28]){assert.equal(seasonAt(at(2027,m,d)).id,north[m]);assert.equal(seasonAt(at(2027,m,d),true).id,north[(m+6)%12]);}
});
ok('New Year does not begin a new winter',()=>{
 const a=seasonAt(at(2026,11,31,23,59,59)),b=seasonAt(at(2027,0,1,0,0,1));
 assert.equal(a.key,'frost-2026');assert.equal(b.key,'frost-2026');assert.equal(b.day,a.day+1);assert.equal(b.daysLeft,a.daysLeft-1);assert.equal(a.n,b.n);
 assert.equal(seasonAt(at(2026,11,31,23,59,59),true).key,'sun-2026');assert.equal(seasonAt(at(2027,0,1),true).key,'sun-2026');
});
ok('the season turns at midnight on the first',()=>{
 assert.equal(seasonAt(at(2027,1,28,23,59,59)).id,'frost');assert.equal(seasonAt(at(2027,2,1)).id,'bloom');assert.equal(seasonAt(at(2027,2,1)).day,1);
 assert.equal(seasonAt(at(2026,10,30,23,59,59)).id,'ember');assert.equal(seasonAt(at(2026,11,1)).id,'frost');
});
ok('a leap year has one more winter day',()=>{
 assert.equal(seasonAt(at(2028,1,29)).days,91);assert.equal(seasonAt(at(2028,1,29)).daysLeft,1);assert.equal(seasonAt(at(2028,2,1)).id,'bloom');
 assert.equal(seasonAt(at(2027,1,28)).days,90);assert.equal(seasonAt(at(2027,1,28)).daysLeft,1);
});
ok('days count up one by one, clock changes included',()=>{
 for(const south of [false,true]){
  let before=null;
  for(let d=0;d<1600;d++){
   const S=seasonAt(at(2026,0,1+d,12),south);
   assert.ok(S.day>=1&&S.day<=S.days&&S.daysLeft>=1);assert.equal(S.day+S.daysLeft,S.days+1);
   if(before){if(before.key===S.key)assert.equal(S.day,before.day+1);else{assert.equal(before.daysLeft,1);assert.equal(S.day,1);assert.equal(S.n,before.n+1);assert.equal(S.start,before.end);}}
   before=S;
  }
 }
});
ok('the numbered seasons and the dated ones are the same',()=>{
 for(const south of [false,true])for(let k=8100;k<8130;k++){const S=seasonByNumber(k,south),D=seasonAt(S.start+DAY*40,south);assert.equal(D.key,S.key);assert.equal(D.n,k);}
 const keys=new Set();for(let k=8100;k<8160;k++)keys.add(seasonByNumber(k,true).key);assert.equal(keys.size,60);
});
ok('the reward row keeps its old 28-day beat',()=>{
 assert.equal(rowAt(ROW_EPOCH).key,'S0');assert.equal(rowAt(Date.UTC(2026,11,22,12)).key,'S12');assert.equal(rowAt(Date.UTC(2026,11,22,12)).day,16);
 assert.equal(rowAt(Date.UTC(2027,0,4)-1).key,'S12');assert.equal(rowAt(Date.UTC(2027,0,4)).key,'S13');assert.equal(rowAt(Date.UTC(2027,0,4)).day,1);
 assert.equal(rowAt(Date.UTC(2020,0,1)).key,'S0');                      // a clock that lies far in the past breaks nothing
});
ok('a row carries the season it begins in',()=>{
 const row=n=>({start:ROW_EPOCH+n*28*DAY});
 assert.equal(seasonOfRow(row(12)).id,'frost');assert.equal(seasonOfRow(row(13)).id,'frost');assert.equal(seasonOfRow(row(15)).id,'bloom');assert.equal(seasonOfRow(row(15),true).id,'ember');
 assert.deepEqual(['S9','S10','S11','S12'].map(oldSeasonOfRow),['sun','ember','frost','bloom']);assert.equal(oldSeasonOfRow('nonsense'),'bloom');
});
ok('the gift of the day comes once for each day, also when the clock goes forward and back',()=>{
 const s={},d=(...a)=>firstToday(s,'gift','',at(...a));
 assert.equal(d(2026,11,22,9),true);assert.equal(d(2026,11,22,23,59),false,'once');assert.equal(d(2027,0,5),true);assert.equal(d(2026,11,22,12),false,'the clock back');assert.equal(d(2027,0,5,3),false,'and forward');assert.equal(d(2026,11,23),true,'tomorrow is a new day');
 assert.equal(firstToday(s,'streak','',at(2026,11,22)),true,'each gift for itself');
 for(let i=0;i<200;i++)d(2027,1,1+i);assert.equal(s.giftDays.gift.length,60);
 const old={};assert.equal(firstToday(old,'gift','Tue Dec 22 2026',at(2026,11,22,20)),false,'had today before this was built');assert.equal(firstToday(old,'gift','Tue Dec 22 2026',at(2026,11,23)),true);assert.equal(firstToday(old,'gift','Tue Dec 22 2026',at(2026,11,22)),false);
 const html=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');assert.ok(html.includes("if(firstToday(save,'gift',save.lastDaily)){"));assert.ok(html.includes('if(!streakToday(s))return;'),'the row of days: tools/test-clock-trips.mjs');
 assert.ok(fs.readFileSync(new URL('../assets/features/account-economy.js',import.meta.url),'utf8').includes("if(firstToday(s,'ticket',s.ww.tkd)){"),'the race ticket of the day too, and the gem that comes with it');
});
console.log(n+' passed');
