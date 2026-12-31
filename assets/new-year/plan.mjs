/* New Year in the valley: when it is, what goes up into the sky and when, the shapes made of light, the year that is looked back on, and the wishes.
   Pure rules: no scene, no clock of their own. Drawn by fire.js and page.js, played by features/new-year.js. */
import {RUNNER} from '../rider-road/runner.mjs?v=1';

/* ---- the calendar ------------------------------------------------------------------------------------------------------------- */
/** 31 December and 1 January by the date of the device */
export const isOn=(d=new Date())=>d.getMonth()===11&&d.getDate()===31||d.getMonth()===0&&d.getDate()===1;
/** ?feast=newyear shows it on any day, ?feast=off hides it */
export const wanted=(search='')=>{const m=/[?&]feast=(newyear|off|0)\b/i.exec(String(search));return m?/^newyear$/i.test(m[1]):null;};
export const runs=(search='',d=new Date())=>wanted(search)??isOn(d);
/** the year that begins: on the last day of 2026 and all through 2027 it is 2027 */
export const yearOf=(d=new Date())=>d.getMonth()===11?d.getFullYear()+1:d.getFullYear();
/** seconds until the new year, on the last day of the old one; otherwise null */
export const toMidnight=(d=new Date())=>d.getMonth()===11&&d.getDate()===31?(new Date(d.getFullYear()+1,0,1)-d)/1000:null;
/** when the land is dark enough (0 = midnight, .5 = noon); begun this late, a whole show fits into the night */
export const FROM=.905,LAST=.985,EVENING=.93;
export const dark=t=>t>=FROM||t<.10;
export const starts=t=>t>=FROM&&t<LAST;

/* ---- shapes ------------------------------------------------------------------------------------------------------------------- */
const arc=(x,y,rx,ry,a,b,n=18)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return [x+Math.cos(t)*rx,y+Math.sin(t)*ry];});
/** every figure as strokes in a box .6 wide and 1 high */
const DIGIT={0:[arc(.3,.5,.28,.48,0,360,30)],1:[[[.12,.78],[.34,.98],[.34,.02]]],2:[[...arc(.3,.70,.27,.28,165,-32,16),[.05,.02],[.58,.02]]],3:[[...arc(.28,.73,.26,.25,150,-85,14),...arc(.28,.26,.29,.24,85,-150,16)]],
 4:[[[.42,.02],[.42,.98],[.03,.30],[.58,.30]]],5:[[[.54,.98],[.12,.98],[.08,.56],...arc(.28,.32,.29,.30,115,-140,18)]],6:[[[.46,.97],[.16,.58],...arc(.31,.30,.27,.28,150,-210,26)]],7:[[[.04,.98],[.57,.98],[.22,.02]]],
 8:[arc(.3,.745,.23,.235,0,360,22),arc(.3,.26,.28,.25,0,360,24)],9:[[[.16,.03],[.46,.42],...arc(.30,.70,.27,.28,-30,330,26)]]};
/** a number, written in the middle: strokes, 1 high */
export function number(text){const l=String(text).split('').flatMap((c,i)=>(DIGIT[c]||[]).map(s=>s.map(([x,y])=>[x+i*.78,y-.5]))),xs=l.flat().map(p=>p[0]),m=(Math.min(...xs)+Math.max(...xs))/2;return l.map(s=>s.map(([x,y])=>[x-m,y]));}
const heart=[Array.from({length:61},(_,i)=>{const t=i/60*2*Math.PI;return [16*Math.sin(t)**3/34,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/34];})];
const shoe=[arc(0,-.03,.40,.44,-58,238,40),arc(0,-.03,.26,.30,-50,230,30),[[.212,-.403],[.167,-.26]],[[-.212,-.403],[-.167,-.26]]];
const star=[Array.from({length:11},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.21:.5;return [Math.cos(a)*r,Math.sin(a)*r];})];
/* the running horse of the rider's road, with a plainer throat: up there every small dent is as big as a house */
const RUN=[...RUNNER.slice(0,239),[.331,.387],[.346,.408],[.374,.421],...RUNNER.slice(262)];
const mid=(Math.max(...RUNNER.map(p=>p[1]))+Math.min(...RUNNER.map(p=>p[1])))/2;
const horse=[[...RUN,RUN[0]].map(([x,y])=>[x*1.5,(y-mid)*1.5])];
export const SHAPES=Object.freeze({heart,shoe,star,horse});
export const shape=k=>SHAPES[k]||number(k);
/** how wide a figure of height 1 is */
export const broad=k=>{let a=9,b=-9;for(const s of shape(k))for(const p of s){a=Math.min(a,p[0]);b=Math.max(b,p[0]);}return b-a;};
/** `n` lights along the strokes, all the same distance apart: [x,y,x,y,…] */
export function lights(strokes,n){const seg=[];let all=0;for(const s of strokes)for(let i=1;i<s.length;i++){const l=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);if(l>1e-6){seg.push([s[i-1],s[i],l]);all+=l;}}
 const out=new Float32Array(n*2);let k=0,gone=0;for(let i=0;i<n;i++){const d=(i+.5)/n*all;while(k<seg.length-1&&gone+seg[k][2]<d)gone+=seg[k++][2];const [a,b,l]=seg[k],f=Math.min(1,Math.max(0,(d-gone)/l));out[i*2]=a[0]+(b[0]-a[0])*f;out[i*2+1]=a[1]+(b[1]-a[1])*f;}return out;}

/* ---- the show ----------------------------------------------------------------------------------------------------------------- */
export const KINDS=Object.freeze(['peony','willow','ring','palm','glitter','shape']);
/** two colours that go well together: the heart of the flower and its tips */
export const COLOURS=Object.freeze([['#ffb52e','#ff3a12'],['#ff2f78','#ffa24d'],['#2a7dff','#8fe0ff'],['#8140ff','#ff52d8'],['#1fdc6c','#e4ff5c'],['#ff9d1e','#ffdf8a'],['#10d6cc','#7f66ff'],['#ff4a2c','#ff8fd0']]);
const GOLD=5;
const rng=n=>{let s=(n>>>0)||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
export const LENGTH=72;
/** Everything that goes up in one show, in order: {t: seconds after the beginning at which it opens, kind, x: −1…1 across, y: 0…1 up, size, colour, what}. The same seed gives the same evening.
    great: the one at midnight, with more of everything. */
export function show(seed,year,great=false){const r=rng(seed*7919+13),out=[],add=(t,kind,x,y,size,colour,what)=>out.push({t:+t.toFixed(2),kind,x:+x.toFixed(3),y:+y.toFixed(3),size:+size.toFixed(2),colour,...(what?{what}:{})});let last=-1;
 const colour=()=>{let c;do c=Math.floor(r()*COLOURS.length);while(c===last);return last=c;},side=()=>(r()<.5?-1:1)*(.25+.7*r());
 if(great){add(2,'shape',0,.55,1.15,GOLD,String(year));for(let i=0;i<4;i++)add(5.6+i*.45,'palm',[-.8,.8,-.35,.35][i],.3+.12*i,1,[0,1,2,3][i]);}   // the very first moment of the year
 // one by one, so that every flower can be looked at
 for(let t=great?8.6:2.6,i=0;t<17;t+=2.5+r()*.8,i++)add(t,['peony','ring','palm','glitter','peony','willow'][i%6],side()*.7,.35+.5*r(),.85+.25*r(),colour());
 add(19.5,'shape',0,.55,1,1,'heart');
 for(let t=22.5;t<34;t+=1.35+r()*.6){const x=side(),y=.3+.55*r(),k=KINDS[Math.floor(r()*5)],c=colour();add(t,k,x,y,.8+.35*r(),c);if(great||r()<.35)add(t+.22,k==='willow'?'peony':k,-x,y,.8+.3*r(),c);}
 add(36,'shape',0,.55,1,GOLD,'shoe');
 for(let i=0;i<5;i++)add(38.6+i*.42,'willow',-.9+i*.45,.45+.2*Math.sin(i*1.6),1,GOLD);
 for(let t=42.5;t<49;t+=great?.7:.95)add(t,KINDS[Math.floor(r()*5)],side(),.25+.65*r(),.8+.4*r(),colour());
 add(51,'shape',0,.58,1.15,2,String(year));
 for(let t=54.5,i=0;t<61;t+=great?.42:.6,i++)add(t,i%3===2?'glitter':'peony',(i%2?1:-1)*(.3+.65*r()),.3+.6*r(),.9+.4*r(),colour());
 add(63.2,'shape',0,.55,1.2,GOLD,'horse');
 return out.sort((a,b)=>a.t-b.t);}
export const RISE=1.9;                                                // so long a rocket climbs before it opens
/** how long something hangs in the sky after it has opened */
export const HANG=Object.freeze({peony:3.2,willow:5.2,ring:3,palm:3.8,glitter:4,shape:4.6});

/* ---- my year ------------------------------------------------------------------------------------------------------------------ */
const n=v=>Math.max(0,Math.floor(+v||0)),size=o=>o&&typeof o==='object'?Object.keys(o).length:0;
/** the horse somebody is closest to: trust first, then level, then who came first */
export const favourite=s=>(s?.horses||[]).filter(h=>h&&!h.foal).slice().sort((a,b)=>(b.bond||0)-(a.bond||0)||(b.level||1)-(a.level||1)||(a.id||0)-(b.id||0))[0]||null;
/** what there is to tell. Only what is more than nothing is told. o: {ribbons, tales, breeds}: counted by the game */
export function look(s,o={}){const h=(s?.horses||[]).length,t=s?.stats||{},l=[['ride',n(t.dist)/1000,'kilometres ridden'],['horses',h,h===1?'horse in your stable':'horses in your stable'],['ribbon',n(o.ribbons),n(o.ribbons)===1?'ribbon won':'ribbons won'],['jump',n(t.jumps),'jumps'],['foal',n(t.foals),n(t.foals)===1?'foal born':'foals born'],
  ['tale',n(o.tales),n(o.tales)===1?'Valley Tale told':'Valley Tales told'],['places',size(s?.vistas),size(s?.vistas)===1?'place found':'places found'],['pets',(s?.petList||[]).length,(s?.petList||[]).length===1?'pet':'pets'],['herbs',size(s?.brew?.seen),size(s?.brew?.seen)===1?'herb known':'herbs known']];
 return l.filter(x=>x[1]>=(x[0]==='ride'?.1:1)).map(([id,v,text])=>({id,value:id==='ride'?(v<10?Math.round(v*10)/10:Math.round(v)):v,text}));}
/** the wishes: `of` counts something that only grows; done when it has grown by `by` since the wish was made */
export const WISHES=Object.freeze([
 {id:'ride',by:100,text:'Ride a hundred kilometres',unit:'km',of:(s)=>n(s?.stats?.dist)/1000},
 {id:'ribbons',by:25,text:'Win twenty-five ribbons',unit:'ribbons',of:(s,o)=>n(o?.ribbons)},
 {id:'horses',by:5,text:'Bring home five new horses',unit:'horses',of:s=>(s?.horses||[]).length},
 {id:'foal',by:3,text:'Raise three foals',unit:'foals',of:s=>n(s?.stats?.foals)},
 {id:'tales',by:3,text:'Tell three Valley Tales to the end',unit:'tales',of:(s,o)=>n(o?.tales)},
 {id:'jumps',by:300,text:'Jump three hundred times',unit:'jumps',of:s=>n(s?.stats?.jumps)},
].map(Object.freeze));
export const wish=id=>WISHES.find(w=>w.id===id)||null;
export const PRESENT=Object.freeze({c:2000,g:5});
/** how far a wish has come: {id,have,by,done} */
export function progress(rec,s,o){const w=wish(rec?.wish);if(!w)return null;const have=Math.max(0,Math.min(w.by,w.of(s,o)-n(rec.at)));return {id:w.id,have:Math.floor(have),by:w.by,done:have>=w.by};}

/* ---- what is kept: s.newYear ---------------------------------------------------------------------------------------------------- */
export function clean(r){const o={};if(!r||typeof r!=='object')return o;const y=n(r.y);if(y>=26&&y<100)o.y=y;/* 27 for 2027: a ranch that is carried over keeps three figures of a number */if(wish(r.wish)){o.wish=r.wish;o.at=Math.min(99900000,n(r.at));}const d=n(r.done);if(d)o.done=Math.min(99,d);return o;}
/* ---- letters from the Almanac-Keeper ---------------------------------------------------------------------------------------------- */
export const WICK='Wick, Almanac-Keeper';
export const evening=year=>({id:'year-'+year,from:WICK,title:'Quiet fire tonight',body:'The old almanac is full, and a new one lies on my table: '+year+'. As soon as it is dark I send my fires up, tonight and tomorrow night. They are quiet ones, I mix them myself: no bang, only light, so no horse has to be afraid. Stand still for a moment and look up. And I have written down your year. You will find it under Feast days, with room for a wish.',r:{c:300}});
export const granted=(id,times)=>{const w=wish(id);return w&&{id:'wish-'+times,from:WICK,title:'Your wish came true',body:'I write down what people wish for, and seldom do I get to cross one out so soon. “'+w.text+'.” Done! A small thing from me lies in this letter. The page has room for the next wish.',r:{...PRESENT}};};
/** for a ranch that comes from outside: only letters that Wick can have written */
export function yearLetter(l){const e=/^year-(20\d\d)$/.exec(l?.id||''),q=/^wish-([1-9]\d?)$/.exec(l?.id||''),same=x=>x&&x.from===l.from&&x.title===l.title&&x.body===l.body?{from:x.from,title:x.title,body:x.body}:null;
 if(e)return same(evening(+e[1]));if(q)for(const w of WISHES){const x=same(granted(w.id,+q[1]));if(x)return x;}return null;}
