/* What belongs to one day, one week or one month waits for it.

   A computer's clock can be set forward and back: a trip, another country, a child who wants to see
   the spring. Every daily and weekly thing in the save knows only its last date, so after such a trip
   it was empty and paid a second time. Here the old one is put aside under its own date, and comes
   back when that date comes back. Time that simply passes changes nothing.

   Kept in the one save:
     s.kept    {what:{date:value}}   put aside by keepDates, the newest few
     s.wks     {week:tally}          weeks that are not running now
     s.wkOwed  [tally]               wages older than s.wkLast, not collected yet
     s.wkPaid  {week:{c,g,k}}        what a week has paid so far, so a week that ends twice pays the difference
     s.streaks {yyyymmdd:n}          how long the row of days was on each day
   Nothing here touches the page: tools/test-clock-trips.mjs runs it with the page's own code. */
import {firstToday} from './season-calendar.mjs?v=real-seasons-1';

const own=v=>typeof v==='string'?v:'';
const spot=(s,path,make)=>{const p=path.split('.'),last=p.pop();let o=s;for(const k of p){if(o[k]==null){if(!make)return null;o[k]={};}o=o[k];}return [o,last];};
const plain=(path,date=own)=>({path,date,read(s){const a=spot(s,path);return a?a[0][a[1]]:undefined;},write(s,v){const a=spot(s,path,true);a[0][a[1]]=v;}});
const some=(path,key,names)=>({...plain(path,v=>v[key]),read(s){const v=plain(path).read(s);return v&&Object.fromEntries([key,...names].map(k=>[k,v[k]]));},write(s,v){Object.assign(plain(path).read(s),v);}});
const bits=o=>{let m=0;for(const i in o||{})if(o[i])m+=2**i;return m;},unbits=m=>{const o={};for(let i=0;i<31;i++)if(Math.floor(m/2**i)%2)o[i]=1;return o;};
const starRows=s=>Object.keys(s.lbClaims||{}).filter(k=>k.startsWith('sp_'));
/* [when it turns, how many old ones are kept, what] */
const DATED=[
 ['day',8,plain('dq',v=>v.date)],['day',8,plain('shoes',v=>v.date)],['day',8,some('bounty','key',['done'])],['day',14,plain('mk.gemx',v=>v.d)],
 ['day',14,plain('photoComp')],['day',14,plain('turtleDate')],['day',14,plain('pkgDate')],
 ['week',4,plain('weekly',v=>v.week)],['week',4,plain('lad.wk',v=>v.week)],['week',4,some('lad.rib','week',['wkTotal'])],['week',8,plain('roundup',v=>v.week)],['week',14,plain('tw.kitWeek')],
 /* the merit stars of the week, and which of their prizes were taken (they lie with the other claims) */
 ['week',8,{path:'sp',date:v=>v.week,read:s=>s.sp&&{...s.sp,got:starRows(s)},write(s,{got,...v}){s.sp=v;s.lbClaims=s.lbClaims||{};for(const k of starRows(s))delete s.lbClaims[k];for(const k of got||[])s.lbClaims[k]=1;}}],
 ['iso',14,plain('keyWeek')],['iso',8,plain('brw',v=>v.wk)],
 ['month',14,{path:'cal',date:v=>v.m,read:s=>s.cal&&{m:s.cal.m,i:s.cal.i,day:s.cal.day,c:bits(s.cal.claimed)},write(s,{c,...v}){s.cal={...v,claimed:unbits(c)};}}],
];
/* maps whose every entry is a date of its own: key doors and weekly errands */
const MAPS=[['week','doors',k=>k==='tackroom'],['iso','doors',k=>k!=='tackroom'],['week','side.done',()=>true]];

function keep(s,row,most,now){
 const v=row.read(s),marker=typeof v==='string',date=v==null?'':marker?v:own(row.date(v));
 if(date===now)return;
 let shelf=s.kept&&s.kept[row.path];
 if(date){
  if(!shelf){s.kept=s.kept||{};shelf=s.kept[row.path]={};}
  delete shelf[date];shelf[date]=marker?1:v;
  const all=Object.keys(shelf);while(all.length>most)delete shelf[all.shift()];
 }
 if(shelf&&shelf[now]!==undefined){const back=shelf[now];delete shelf[now];row.write(s,back===1?now:back);}
}
/* now = {day,week,iso,month}: today's names for them, as the page writes them. Runs whenever the save is read. */
export function keepDates(s,now){
 for(const [when,most,row] of DATED)keep(s,row,most,now[when]);
 for(const [when,path,mine] of MAPS){const a=spot(s,path),map=a&&a[0][a[1]];for(const k in map||{})if(mine(k)&&typeof map[k]==='string')keep(s,plain(path+'.'+k),6,now[when]);}
 return s;
}

/* ---- the row of days ---------------------------------------------------------------------- */
const dayNo=d=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
/* Says whether this is the first time on this date. A day after a day that was played goes on from it, also
   when another date was visited in between. */
export function streakToday(s,t=Date.now()){
 const d=new Date(t),today=dayNo(d),before=dayNo(new Date(d.getFullYear(),d.getMonth(),d.getDate()-1)),days=s.streaks=s.streaks||{};
 if(s.streakLast){const last=dayNo(new Date(s.streakLast));if(days[last]==null)days[last]=s.streakN||1;}
 const first=firstToday(s,'streak',s.streakLast,t);
 s.streakN=days[today]=Math.max(days[today]||0,(days[before]||0)+1);s.streakLast=d.toDateString();
 const all=Object.keys(days);while(all.length>60){const k=all.shift();if(+k!==today&&+k!==before)delete days[k];}
 return first;
}

/* ---- the month's calendar ------------------------------------------------------------------ */
/* Squares that were opened in a month that is over and never collected: [[month,[square,…]],…]. They are
   marked as taken here, so the caller hands each of them out once. */
const monthNo=m=>{const [y,n]=String(m).split('-');return y*12+ +n;};
export function oldSquares(s,month){
 const out=[],shelf=(s.kept&&s.kept.cal)||{};
 for(const m in shelf)if(monthNo(m)<monthNo(month)){
  const page=shelf[m],got=unbits(page.c),list=[];for(let i=0;i<(page.i||0);i++)if(!got[i]){got[i]=1;list.push(i);}
  if(list.length){page.c=bits(got);out.push([m,list]);}
 }
 return out;
}

/* ---- the week's wages ---------------------------------------------------------------------- */
export const weekNo=k=>{const [y,n]=String(k).split('-');return y*100+ +n;};
const emptyWeek=week=>({week,sp:0,photos:0,events:0,days:0,lastDay:''});
/* What a week still has to pay: the wage for all of it, less what it has paid already. */
export function wageLeft(s,w,payout){
 const p=payout(w),had=(s.wkPaid||{})[w.week];if(!had)return p;
 return {...p,more:true,c:Math.max(0,p.c-had.c),g:Math.max(0,p.g-had.g),k:Math.max(0,p.k-had.k)};
}
function owe(s,w,payout){
 const left=wageLeft(s,w,payout),rec={...w,claimed:!(left.c||left.g||left.k)},L=s.wkLast;
 s.wkOwed=(s.wkOwed||[]).filter(x=>x.week!==w.week);
 if(!L||L.week===w.week)s.wkLast=rec;
 else if(weekNo(w.week)>weekNo(L.week)){if(!L.claimed)s.wkOwed.push(L);s.wkLast=rec;}
 else if(!rec.claimed)s.wkOwed.push(rec);
 while(s.wkOwed.length>30)s.wkOwed.shift();
}
/* A new week begins. Going forward the old one is over and its wages lie ready, with any it had not
   collected before. Going back only puts the later week aside: it is not over, it has not come yet.
   Returns the week that ended, or null. ending(s) may look at it while it is still s.wk. */
export function turnWeek(s,week,payout,ending){
 s.wk=s.wk||emptyWeek(week);
 if(!s.wkPaid){s.wkPaid={};if(s.wkLast&&s.wkLast.claimed){const p=payout(s.wkLast);s.wkPaid[s.wkLast.week]={c:p.c,g:p.g,k:p.k};}}
 if(s.wk.week===week)return null;
 const old=s.wk,shelf=s.wks=s.wks||{},ahead=weekNo(week)>weekNo(old.week);let ended=null;
 if(ahead){ended={...old};if(ending)ending(s);}
 delete shelf[old.week];shelf[old.week]={...old,open:1};
 for(const k in shelf)if(shelf[k].open&&weekNo(k)<weekNo(week)){const {open,...w}=shelf[k];shelf[k]=w;owe(s,w,payout);}
 const {open,...back}=shelf[week]||emptyWeek(week);delete shelf[week];s.wk=back;
 // eight that are over are enough; a week that has not come yet still has its wages to pay, so it stays (up to forty)
 for(const [ahead,most] of [[false,8],[true,40]]){const list=Object.keys(shelf).filter(k=>!!shelf[k].open===ahead);while(list.length>most)delete shelf[list.shift()];}
 return ended;
}
/* The next wage to collect, or null: last week's first, then the older ones. */
export const nextWage=s=>s?(s.wkLast&&!s.wkLast.claimed?s.wkLast:(s.wkOwed||[])[0]||null):null;
/* Marks it as collected and says what it pays; the caller puts it in the purse. */
export function takeWage(s,payout){
 const w=nextWage(s);if(!w)return null;
 const pay=wageLeft(s,w,payout),had=(s.wkPaid=s.wkPaid||{})[w.week]||{c:0,g:0,k:0};
 w.claimed=true;s.wkOwed=(s.wkOwed||[]).filter(x=>x!==w);
 delete s.wkPaid[w.week];s.wkPaid[w.week]={c:had.c+pay.c,g:had.g+pay.g,k:had.k+pay.k};
 const all=Object.keys(s.wkPaid);while(all.length>40)delete s.wkPaid[all.shift()];
 return pay;
}
