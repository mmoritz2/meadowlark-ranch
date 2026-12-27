/* The winter feast in plain rules: when it is, what is remembered, how a wreath is hung.
   No scene, no clock of its own: everything here can be asked in a test. */
export const FEAST_VERSION=1;
export const GIFTS=['wreath','lantern','bell'];

/* 21 December to 6 January by the date of the device, every year again. */
export function feastOn(date=new Date()){const m=date.getMonth(),d=date.getDate();return m===11&&d>=21||m===0&&d<=6;}
/* One feast runs over New Year, so it is named after its December. */
export function feastYear(date=new Date()){return date.getMonth()===0?date.getFullYear()-1:date.getFullYear();}
/* ?feast=on shows it on any day, ?feast=off hides it, and so does ?feast=letters, which shows Letter Day. */
export function feastOverride(search=''){const m=/[?&]feast=(on|off|letters|1|0)\b/i.exec(String(search));return m?/^(on|1)$/i.test(m[1]):null;}
export function feastRuns(search='',date=new Date()){const o=feastOverride(search);return o===null?feastOn(date):o;}
export function daysLeft(date=new Date()){if(!feastOn(date))return 0;const end=new Date(date.getMonth()===11?date.getFullYear()+1:date.getFullYear(),0,7);return Math.max(1,Math.ceil((end-date)/864e5));}

const int=v=>Number.isInteger(v)&&v>=0?v:0;
/* Whatever is in the save, this gives back a whole and honest record. Lights are never lost:
   a stretch that was finished stays finished even if a post is added to it later. */
export function sanitizeWreaths(raw,stretches){
 const s=raw&&typeof raw==='object'?raw:{},out={v:FEAST_VERSION,lit:{},done:{},gifts:{},wear:{},herd:{year:0,times:0},told:int(s.told)};
 for(const q of stretches){const full=2**q.posts.length-1,done=int(s.done?.[q.id]);
  out.lit[q.id]=done?full:int(s.lit?.[q.id])&full;if(!done&&out.lit[q.id]===full)out.done[q.id]=int(s.herd?.year)||1;else if(done)out.done[q.id]=done;}
 for(const g of GIFTS){if(s.gifts?.[g])out.gifts[g]=int(s.gifts[g])||1;out.wear[g]=s.wear?.[g]!==false;}
 out.herd.year=int(s.herd?.year);out.herd.times=int(s.herd?.times);return out;
}
export const isLit=(rec,id,i)=>!!((rec.lit[id]||0)&2**i);
export function litCount(rec,q){let n=0;for(let i=0;i<q.posts.length;i++)if(isLit(rec,q.id,i))n++;return n;}
export function litTotal(rec,stretches){return stretches.reduce((n,q)=>n+litCount(rec,q),0);}
export function currentStretch(rec,stretches){return stretches.find(q=>!rec.done[q.id])||null;}
export const allDone=(rec,stretches)=>stretches.every(q=>rec.done[q.id]);
/* Which gift belongs to which finished stretch; the bell comes with the herd. */
export const GIFT_AFTER={home:'wreath',pines:'lantern'};

/* Hang a wreath. Returns what happened, or null when it already hangs or is not open yet. */
export function hang(rec,stretches,id,i,year){
 const q=stretches.find(s=>s.id===id);if(!q||!(i>=0&&i<q.posts.length)||isLit(rec,id,i))return null;
 const now=currentStretch(rec,stretches);if(!now||now.id!==id)return null;
 rec.lit[id]=(rec.lit[id]||0)|2**i;const n=litCount(rec,q),finished=n===q.posts.length;let gift=null;
 if(finished){rec.done[id]=year;gift=GIFT_AFTER[id]||null;if(gift&&rec.gifts[gift])gift=null;if(gift){rec.gifts[gift]=year;rec.wear[gift]=true;}}
 return {id,i,n,of:q.posts.length,finished,gift,all:finished&&allDone(rec,stretches)};
}
/* The herd has come home. The bell is given once; the evening can be seen again. */
export function herdHome(rec,stretches,year){if(!allDone(rec,stretches))return null;const gift=rec.gifts.bell?null:'bell';if(gift){rec.gifts.bell=year;rec.wear.bell=true;}rec.herd.year=year;rec.herd.times++;return {gift};}
/* What the feast says once when a rider comes back: hint (never heard of it), none (heard of it,
   no light yet), some / next (inside a road / between two roads), herd (all lit, the herd not seen),
   again (a new winter with last year's lights), or null when everything of this winter is done. */
export function welcome(rec,stretches,year){
 if(allDone(rec,stretches))return !rec.herd.year?'herd':rec.herd.year<year&&rec.told!==year?'again':null;
 if(!litTotal(rec,stretches))return rec.told===year?'none':'hint';
 return litCount(rec,currentStretch(rec,stretches))?'some':'next';
}
/* What a ride along the road does in this moment. ride: sign, button and evening. air: the sign stays,
   with its stop button, and asks the rider to land. rest: a race or a carriage comes first and the day
   goes on as usual. hidden: a page is open. off: nobody rides, or the herd is on its way. */
export function rideState({on,film,blocked,flying,other}){return !on||film?'off':blocked?'hidden':flying?'air':other?'rest':'ride';}
export const holdsEvening=state=>state==='ride'||state==='air'||state==='hidden';
/* One press too many right after a wreath, or a key held down, must not open the next thing nearby. */
export const PRESS_REST=.9;
/* A new winter may be begun with dark posts, but only when the player asks for it. */
export function takeDown(rec,stretches){for(const q of stretches){rec.lit[q.id]=0;delete rec.done[q.id];}return rec;}

/* ---- riding by ----
   A post can be reached from the saddle at any calm pace. Nothing is ever missed: a post
   that was ridden past simply waits. */
export const REACH={radius:6.2,ahead:9.5,maxSpeed:10};
export function postInReach(rider,posts,rec,id){
 let best=null,bd=1e9;for(let i=0;i<posts.length;i++){if(isLit(rec,id,i))continue;const p=posts[i],dx=p[0]-rider.x,dz=p[1]-rider.z,d=Math.hypot(dx,dz);
  // at a trot the button may be pressed a moment early, while the post is still ahead
  const front=dx*Math.sin(rider.heading)+dz*Math.cos(rider.heading),side=Math.abs(dx*Math.cos(rider.heading)-dz*Math.sin(rider.heading)),near=d<REACH.radius||front>0&&front<REACH.ahead&&side<5.5;
  if(near&&d<bd){bd=d;best={i,d,front};}}
 return best;
}
/* The post the hint leads to: the next one along the road in the way the rider is going,
   counted from the last light, so nobody is ever sent zigzag. */
export function nextPost(rider,posts,rec,id){
 const open=[];for(let i=0;i<posts.length;i++)if(!isLit(rec,id,i))open.push(i);if(!open.length)return null;
 let best=open[0],bs=1e9;for(const i of open){const p=posts[i],score=Math.hypot(p[0]-rider.x,p[1]-rider.z)+i*6;if(score<bs){bs=score;best=i;}}return best;
}
/* Dusk deepens with every light: from the last glow in the west to a blue evening. */
export function duskFor(stretchIndex,share){return .872+.016*Math.min(1,share)+.002*Math.min(4,stretchIndex);}
export function arrow(rider,post){const dx=post[0]-rider.x,dz=post[1]-rider.z,want=Math.atan2(dx,dz);let a=want-rider.heading;while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return {turn:a,distance:Math.hypot(dx,dz)};}
