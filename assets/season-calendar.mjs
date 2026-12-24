/* The year outside the window, and the reward row that starts anew every 28 days.

   Two clocks that used to be one:

     the season   follows the real date. March to May bloom, June to August sun, September to
                  November embers, December to February frost. In the southern half of the world
                  the year is turned round by half (a switch in the settings).
     the row      the thirty prizes of the season pass. It starts anew every 28 days, as it always
                  has, and carries the prizes of the season it began in until it ends.

   Nothing in here touches the page, so every rule can be tested with plain node
   (tools/test-season-calendar.mjs, tools/test-season-rows.mjs). */
export const DAY=864e5;
export const ROW_EPOCH=Date.UTC(2026,0,5);          // a Monday, so a row always begins on a Monday
export const ROW_DAYS=28, ROW_TIERS=30, ROW_STEP=150;
export const SEASON_ORDER=['bloom','sun','ember','frost'];
const ROWS_KEPT=40;                                 // three years of old rows, a few bytes each

/* Seasons are numbered straight through the years: 4 a year, spring of year y is 4*y. The winter
   that begins in December 2026 is one season, also in January and February 2027. */
export function seasonByNumber(n,south=false){
 const year=Math.floor(n/4), q=n-year*4, id=SEASON_ORDER[(q+(south?2:0))%4];
 const start=new Date(year,2+q*3,1).getTime(), end=new Date(year,5+q*3,1).getTime();
 return {n,id,key:id+'-'+year,start,end,days:Math.round((end-start)/DAY)};
}
export function seasonAt(t,south=false){
 const d=new Date(t), m=d.getMonth(), y=d.getFullYear();
 const S=seasonByNumber((m<2?y-1:y)*4+Math.floor(((m+10)%12)/3),south);
 S.day=Math.min(S.days,Math.max(1,Math.round((new Date(y,m,d.getDate()).getTime()-S.start)/DAY)+1));
 S.daysLeft=S.days-S.day+1;
 return S;
}
export function rowAt(t){
 const n=Math.max(0,Math.floor((t-ROW_EPOCH)/(ROW_DAYS*DAY)));
 const start=ROW_EPOCH+n*ROW_DAYS*DAY, end=start+ROW_DAYS*DAY;
 return {n,key:'S'+n,start,end,days:ROW_DAYS,day:Math.max(1,Math.min(ROW_DAYS,Math.floor((t-start)/DAY)+1)),daysLeft:Math.max(0,Math.ceil((end-t)/DAY))};
}
/* The season a row began in. Noon, not midnight UTC, so the first of March is March everywhere. */
export function seasonOfRow(row,south=false){return seasonAt(row.start+DAY/2,south);}
/* Before the real date counted, the seasons simply took turns, one row each. A row that was already
   running on the day of the change keeps the prizes it had promised. */
export function oldSeasonOfRow(key){const n=parseInt(String(key).slice(1),10);return SEASON_ORDER[(isFinite(n)&&n>0?n:0)%4];}

export function rowTier(pts){return Math.max(0,Math.min(ROW_TIERS,Math.floor((pts||0)/ROW_STEP)));}
const toMask=o=>{let m=0;for(let i=0;i<ROW_TIERS;i++)if(o&&o[i])m|=1<<i;return m;};
const fromMask=m=>{const o={};for(let i=0;i<ROW_TIERS;i++)if(m>>i&1)o[i]=1;return o;};
const allUpTo=tier=>tier>=ROW_TIERS?2**ROW_TIERS-1:(1<<tier)-1;

function stamp(p,key,sid,sk){p.key=key;p.sid=sid;p.sk=sk;p.claims=p.claims||{};p.gold=p.gold||{};return p;}
/* A save meets the calendar. Returns null when its row is still the running one, otherwise the row
   that was put aside: {key,pts,tier}. Nothing is thrown away: the old row waits in s.passRows with
   everything that was reached and taken, and a clock that is set back finds it there again. */
export function turnRow(s,t,south=false){
 if(!s)return null;
 const row=rowAt(t), p=s.pass=s.pass||{pts:0};
 s.tokens=s.tokens||{key:'',n:0};
 if(!p.key){
  const S=seasonOfRow(row,south); stamp(p,row.key,S.id,S.key);
  const old=s.lbClaims||{}; for(let i=0;i<ROW_TIERS;i++)if(old['p'+i])p.claims[i]=1;
  return null;
 }
 if(!p.sid)stamp(p,p.key,oldSeasonOfRow(p.key),p.key);
 if(p.key===row.key)return null;
 const tier=rowTier(p.pts), had={key:p.key,pts:p.pts||0,tier}, rows=s.passRows=s.passRows||{};
 const c=toMask(p.claims), g=toMask(p.gold), rec=rows[p.key]={pts:p.pts||0,sid:p.sid,sk:p.sk,c,g};
 if((c&allUpTo(tier))!==allUpTo(tier)||(g&allUpTo(tier))!==allUpTo(tier))rec.due=1;
 s.seasonLog=(s.seasonLog||[]).filter(x=>x&&x.key!==had.key).concat([had]).slice(-8);
 const again=rows[row.key];
 if(again){
  s.pass=stamp({pts:again.pts,claims:fromMask(again.c),gold:fromMask(again.g)},row.key,again.sid,again.sk);
  delete rows[row.key];
 }else{const S=seasonOfRow(row,south);s.pass=stamp({pts:0},row.key,S.id,S.key);}
 s.pass.prev=had;
 s.tokens.key=row.key;                              // the tokens themselves stay in the purse
 const keys=Object.keys(rows).filter(k=>!rows[k].due).sort((a,b)=>a.slice(1)-b.slice(1));
 while(keys.length>ROWS_KEPT)delete rows[keys.shift()];
 return had;
}
export const dueRows=s=>Object.keys((s&&s.passRows)||{}).filter(k=>s.passRows[k].due).sort((a,b)=>a.slice(1)-b.slice(1));
/* Hands out every prize an old row still owes. A prize is marked as taken before it is given, so it
   can never be given twice. goldOpen(rec,key) says whether the gold prizes were open to this rider;
   give(i,gold,rec,key) puts one in the save. */
export function payOldRows(s,{goldOpen,give}){
 const out=[];
 for(const key of dueRows(s)){
  const rec=s.passRows[key], tier=rowTier(rec.pts), gold=!!goldOpen(rec,key), got=[];
  delete rec.due;
  for(let i=0;i<tier;i++){
   const bit=1<<i;
   if(!(rec.c&bit)){rec.c|=bit;got.push(give(i,false,rec,key));}
   if(gold&&!(rec.g&bit)){rec.g|=bit;got.push(give(i,true,rec,key));}
  }
  out.push({key,tier,sid:rec.sid,prizes:got.filter(Boolean)});
 }
 return out;
}
/* The gift of the day is for each day once, also when the clock of the computer goes forward and back
   again. The save keeps the last days that had one; before is the one day an older save knows. */
const dayNumber=t=>{const d=new Date(t);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();};
export function firstToday(s,what,before,t=Date.now()){
 const all=s.giftDays=s.giftDays||{},days=all[what]=all[what]||[],today=dayNumber(t),old=before?dayNumber(before):0;
 if(old&&!days.includes(old))days.push(old);
 if(days.includes(today))return false;
 days.push(today);while(days.length>60)days.shift();
 return true;
}
/* A little shelf for what belongs to one row, one week or one season: put the old one away under its
   own name, take the new one out if it was there before. The shelf keeps the newest entries. */
export function swapShelf(shelf,oldKey,oldValue,newKey,keep=60){
 if(oldKey&&oldValue!=null)shelf[oldKey]=oldValue;
 const back=shelf[newKey]; delete shelf[newKey];
 const keys=Object.keys(shelf); while(keys.length>keep)delete shelf[keys.shift()];
 return back===undefined?null:back;
}
