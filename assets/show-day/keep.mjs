/* What is kept of the show days: rides and best marks, this week's marks, and the board with the riders of the other
   ranches. Marks are whole tenths of a percent (873 is 87.3). No game in here. */
import {TESTS} from './way.mjs?v=1';
import {stars} from './marks.mjs?v=1';
import {RIDERS} from '../race-riders.mjs?v=short-cuts-1';
export const KEYS=TESTS.map(t=>t.id),testOf=id=>TESTS.find(t=>t.id===id)||TESTS[0];
const whole=(v,max)=>{v=Math.floor(+v);return Number.isFinite(v)&&v>0?Math.min(v,max):0;},one=f=>Object.fromEntries(KEYS.map(k=>[k,f(k)]));
export const starsOf=best=>stars(best/1000);
export function clean(r,week=''){r=r&&typeof r==='object'?r:{};const now=!!week&&r.week===week;return {...one(k=>({rides:whole(r[k]?.rides,99900),best:whole(r[k]?.best,1000)})),week:week||(typeof r.week==='string'?r.week:''),top:one(k=>now||!week?whole(r.top?.[k],1000):0)};}
/** a test opens when the one before it went well enough; '' or what is missing */
export const NEED={first:0,open:1,grand:2};
export function shut(r,id){const i=KEYS.indexOf(id),n=NEED[id]||0;if(i<1||!n)return '';const b=KEYS[i-1];return starsOf(r[b].best)>=n?'':(n===1?'One star':n===2?'Two stars':'Three stars')+' in '+testOf(b).name+' open'+(n===1?'s':'')+' this ride';}
export const allStars=r=>KEYS.reduce((a,k)=>a+starsOf(r[k].best),0);
/* ---- the board ---- the same eight people as in the races; every week each of them has a better or a worse day */
const SKILL={rr_maren:.55,rr_cass:.62,rr_isla:.44,rr_arlo:.86,rr_vera:.96,rr_noor:.78,rr_finn:.30,rr_linus:.20},SPAN={first:[.46,.86],open:[.52,.905],grand:[.56,.945]};
const dice=text=>{let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return ((h>>>0)%10007)/10007;};
export function board(id,week,mine=0){
 const [a,b]=SPAN[id]||SPAN.first,used=new Set(),rows=Object.entries(RIDERS).map(([home,w])=>{const k=Math.max(0,Math.min(1,(SKILL[w.id]??.5)+(dice(week+id+w.id)-.5)*.34));let mark=Math.round((a+(b-a)*k)*1000);while(used.has(mark))mark--;used.add(mark);return {name:w.name,horse:w.horse,home,mark};});
 if(mine>0)rows.push({you:true,mark:mine});rows.sort((p,q)=>q.mark-p.mark||(q.you?1:0)-(p.you?1:0));rows.forEach((w,i)=>{w.place=i+1;});return rows;}
export const placeOf=(id,week,mine)=>mine>0?board(id,week,mine).find(w=>w.you).place:0;
/** coins for reaching the first three places, each of them once a week */
export const PRIZE={3:80,2:120,1:200};
export function prize(before,after){let c=0;for(const p of [3,2,1])if(after&&after<=p&&!(before&&before<=p))c+=PRIZE[p];return c;}
/** a ride is written down: what is kept, and what is new about it */
export function record(r,{id='first',mark=0,week=''}){
 const c=clean(r,week),b=c[id]||c.first,m=whole(mark,1000),had=starsOf(b.best),before=placeOf(id,week,c.top[id]),first=!b.rides,more=m>b.best;b.rides=Math.min(99900,b.rides+1);if(more)b.best=m;if(m>c.top[id])c.top[id]=m;
 const got=starsOf(b.best),place=placeOf(id,week,c.top[id]),open=KEYS.filter(k=>k!==id&&shut(clean(r,week),k)&&!shut(c,k))[0]||'';
 return {rec:c,first,more:more&&!first,stars:Math.max(0,got-had),place,before,here:placeOf(id,week,m),prize:prize(before,place),opened:open};}
/** coins for riding, and two gems for every star that is new */
export const coins=(id,mark)=>Math.round(testOf(id).pay*(.35+.65*Math.max(0,Math.min(1000,mark))/1000)/10)*10,gems=n=>n*2;
/** the judge says one thing about the ride */
export function verdict({mark,best,missed,early=0,wrong=0,signs}){
 if(mark>=950)return 'I have nothing to write down. That was a dance.';if(mark>=850)return early?'Beautiful. Hold the long ones to their very end and it is perfect.':'Your horse and the tune were one.';
 if(wrong>=3)return 'Look at the arrows: left hand for a left bend, right hand for a right one.';if(early>=3)return 'You let go too soon. Stay with the long signs until they are over.';
 if(mark>=650)return best>=10?'Ten steps and more without a fault. Lovely.':'A pretty ride. Listen for the first beat of every bar.';
 if(mark>=400)return missed>signs/3?'The horse knows the way. Watch the signs come closer and wait for the ring.':'You feel the beat. Next time a little closer.';
 return 'Try it slowly once. The tune waits for you.';}
