/* Letter Day in plain rules: when it is, what is remembered, which letter goes into which box.
   No scene, no clock of its own: everything here can be asked in a test. */
export const LETTER_VERSION=1;
export const GIFTS=['bag','box'];
/* road: a line of assets/wreath-road/road.mjs; back: ridden from its far end. boxes: the pictures in the order of the
   road. hand: who gets the letter that is given by hand when the boxes are full. */
export const ROUNDS=[
 {id:'home',road:'home',back:false,side:1,boxes:['acorn','fish','apple','heart','bell'],hand:'ada'},
 {id:'barley',road:'barley',back:false,side:-1,boxes:['wheat','pumpkin','bee','horseshoe','corn','carrot'],hand:'otto'},
 {id:'peak',road:'peak',back:false,side:1,boxes:['mountain','fox','cactus','sun','soup','badge'],hand:'ilse'},
 {id:'pines',road:'pines',back:true,side:1,boxes:['mushroom','star','moon','hedgehog','owl','goose'],hand:'wren'},
];
export const CHOICES=4;                       // sentences one can write to Grandpa Wren
export const BENCH={x:18.3,z:23,look:Math.PI,r:6.5};           // Grandma's bench on the south shore of Loon Lake, looking out over the water

/* 7 to 21 February by the date of the device, every year again. */
export function lettersOn(date=new Date()){const d=date.getDate();return date.getMonth()===1&&d>=7&&d<=21;}
/* ?feast=letters shows it on any day, ?feast=off hides it. */
export function letterOverride(search=''){const m=/[?&]feast=(letters|off|0)\b/i.exec(String(search));return m?/letters/i.test(m[1]):null;}
export function lettersRun(search='',date=new Date()){const o=letterOverride(search);return o===null?lettersOn(date):o;}
export function daysLeft(date=new Date()){return lettersOn(date)?22-date.getDate():0;}

/* a day is written the way the whole save writes one: "Sat Feb 14 2026" */
const isDay=v=>{if(typeof v!=='string')return false;const t=new Date(v);return !isNaN(t)&&t.toDateString()===v;};
const int=(v,max=9999)=>Number.isInteger(v)&&v>=0&&v<=max?v:0,full=q=>2**q.boxes.length-1;
/* Whatever is in the save, this gives back a whole and honest record. A letter is never lost. */
export function sanitizeLetters(raw){
 const s=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},out={v:LETTER_VERSION,bag:{},done:{},hand:{},gifts:{},wear:{},wrote:Number.isInteger(s.wrote)&&s.wrote>=0&&s.wrote<CHOICES?s.wrote:-1,bench:int(s.bench),times:int(s.times,99),told:int(s.told),miss:int(s.miss,99),ribbon:int(s.ribbon),day:isDay(s.day)?s.day:''};
 for(const q of ROUNDS){const done=int(s.done?.[q.id]);out.bag[q.id]=done?full(q):int(s.bag?.[q.id])&full(q);if(done)out.done[q.id]=done;else if(out.bag[q.id]===full(q))out.done[q.id]=1;if(out.done[q.id]&&int(s.hand?.[q.id]))out.hand[q.id]=int(s.hand[q.id]);}
 for(const g of GIFTS){if(int(s.gifts?.[g]))out.gifts[g]=int(s.gifts[g]);out.wear[g]=s.wear?.[g]!==false;}
 return out;
}
export const inBox=(rec,id,i)=>!!((rec.bag[id]||0)&2**i);
export const posted=(rec,q)=>q.boxes.reduce((n,_,i)=>n+(inBox(rec,q.id,i)?1:0),0);
export const postedAll=rec=>ROUNDS.reduce((n,q)=>n+posted(rec,q)+(rec.hand[q.id]?1:0),0);
/* What comes next: {step:'boxes'|'hand', round} or {step:'bench'} or {step:'done'}. */
export function next(rec){for(const q of ROUNDS){if(!rec.done[q.id])return {step:'boxes',round:q};if(!rec.hand[q.id])return {step:'hand',round:q};}return rec.bench?{step:'done'}:{step:'bench'};}

/* The letters lie in the bag in no order at all, but always in the same one. */
export function bagOrder(q,seed=1){const a=q.boxes.map((_,i)=>i);let s=(seed*7919+q.id.length*104729+q.id.charCodeAt(0)*31)>>>0;for(let i=a.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]];}
 if(a[0]===0)a.push(a.shift());return a;}   // the first letter in the hand is never the one for the first box
export function lettersLeft(rec,q,seed){return bagOrder(q,seed).filter(i=>!inBox(rec,q.id,i));}

/* A letter goes to a box. null: this box is not waiting. ok:false: it is the wrong letter and hops back. */
export function post(rec,id,box,letter,year=1){
 const now=next(rec);if(now.step!=='boxes'||now.round.id!==id)return null;const q=now.round;
 if(!(box>=0&&box<q.boxes.length)||!(letter>=0&&letter<q.boxes.length)||inBox(rec,id,box)||inBox(rec,id,letter))return null;
 if(box!==letter){rec.miss=Math.min(99,(rec.miss||0)+1);return {ok:false,box:q.boxes[box],held:q.boxes[letter]};}
 rec.bag[id]=(rec.bag[id]||0)|2**box;const n=posted(rec,q),finished=n===q.boxes.length;if(finished)rec.done[id]=year;
 return {ok:true,box:q.boxes[box],n,of:q.boxes.length,finished};
}
const give=(rec,g,year)=>{if(rec.gifts[g])return null;rec.gifts[g]=year;rec.wear[g]=true;return g;};
/* The letter that is given by hand. The one for Grandpa Wren is written by the player: choice says which sentence. */
export function handOver(rec,year=1,choice=null){
 const now=next(rec);if(now.step!=='hand')return null;const q=now.round;
 if(q.hand==='wren'){if(!(Number.isInteger(choice)&&choice>=0&&choice<CHOICES))return null;rec.wrote=choice;}
 rec.hand[q.id]=year;return {to:q.hand,round:q.id,gift:q.id==='home'?give(rec,'bag',year):null};
}
export function layOnBench(rec,year=1){if(next(rec).step!=='bench')return null;rec.bench=year;rec.times=Math.min(99,rec.times+1);const ribbon=!rec.miss&&!rec.ribbon;if(ribbon)rec.ribbon=year;return {gift:give(rec,'box',year),ribbon};}
/* A new round of letters: gifts, what was written and how often stay. */
export function startAgain(rec){for(const q of ROUNDS){rec.bag[q.id]=0;delete rec.done[q.id];delete rec.hand[q.id];}rec.bench=0;rec.miss=0;return rec;}
/* What the feast says once when a rider comes back. */
export function welcome(rec,year){const n=next(rec);if(n.step==='done')return rec.told!==year&&rec.bench<year?'again':null;if(!postedAll(rec))return rec.told===year?'none':'hint';return n.step==='boxes'&&!posted(rec,n.round)?'next':n.step==='boxes'?'some':n.step;}

/* ---- riding by ---- a box can be reached from the saddle at any calm pace, and waits when it was ridden past. */
export const REACH={radius:6,ahead:9,side:5.5,maxSpeed:11};
export function boxInReach(rider,boxes,open){
 let best=null,bd=1e9;for(let i=0;i<boxes.length;i++){if(!open(i))continue;const dx=boxes[i][0]-rider.x,dz=boxes[i][1]-rider.z,d=Math.hypot(dx,dz),front=dx*Math.sin(rider.heading)+dz*Math.cos(rider.heading),side=Math.abs(dx*Math.cos(rider.heading)-dz*Math.sin(rider.heading));
  if((d<REACH.radius||front>0&&front<REACH.ahead&&side<REACH.side)&&d<bd){bd=d;best=i;}}
 return best;
}
/* The box the arrow leads to: the next one along the road that still waits. */
export function nextBox(rider,boxes,open){let best=null,bs=1e9;for(let i=0;i<boxes.length;i++){if(!open(i))continue;const s=Math.hypot(boxes[i][0]-rider.x,boxes[i][1]-rider.z)+i*6;if(s<bs){bs=s;best=i;}}return best;}
export function rideState({on,blocked,flying,other}){return !on?'off':blocked?'hidden':flying?'air':other?'rest':'ride';}

/* ---- the letter for the player ---- at most six lines, each of them true. */
export function yourLines(all,facts,max=6){const out=[];for(const l of all)if(out.length<max&&l.if(facts))out.push({who:l.who,text:l.text(facts)});return out;}
/* ---- the letterbox at home ---- one line for each day, all of them before one comes again. */
export function noteFor(day,count){if(!isDay(day)||!count)return 0;const t=new Date(day),n=Math.round(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5),lap=Math.floor(n/count);let step=[5,9,11,13,17,19,23][lap%7];const gcd=(a,b)=>b?gcd(b,a%b):a;while(gcd(step,count)!==1)step++;return ((n%count)*step+lap*3)%count;}
export const dayOf=(d=new Date())=>d.toDateString();
