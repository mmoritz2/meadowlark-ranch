/* The rider's level: it grows with every ride and only ever gives. Nothing in the game asks for it and nothing is locked by it; every step brings a present.
   Kept in the save as s.road={p: points altogether, got: the steps whose present was unwrapped, name: colour of the name, day, by: points of today by kind,
   st: {b,g}: the horses that stood model for the bronze and the golden statue}. */
export const TOP=60;
/** points from step l to the next one: 65 at the start, a few minutes of riding, and slowly more */
export const need=l=>50+15*l;
const SUM=[0,0];for(let l=1;l<=TOP;l++)SUM[l+1]=SUM[l]+need(l);
/** all the points it takes to stand on step l */
export const pointsFor=l=>SUM[Math.max(1,Math.min(TOP,Math.floor(l)||1))];
export function levelOf(points){const p=Math.max(0,+points||0);let l=1;while(l<TOP&&p>=SUM[l+1])l++;return l;}
/** {level, into: points since that step, need: points of the step, part: 0..1, top} */
export function progress(points){const l=levelOf(points),into=Math.max(0,(+points||0)-SUM[l]),n=need(l),top=l>=TOP;return {level:l,into:top?n:Math.min(n,into),need:n,part:top?1:Math.min(1,into/n),top};}

/** riding itself: points for every second the horse is moving under you, whatever the pace */
export const RIDE=.2;
/** the game's own counted deeds (G.on('dailyEvt')): [points, the most of this kind in a day or 0] */
export const DEEDS=Object.freeze({event:[20,0],race:[8,0],show:[10,0],trail:[25,0],gold:[10,60],magnif:[15,60],pvpwin:[10,60],xc:[8,0],freestyle:[10,40],
 cleanjump:[1,80],tame:[60,0],breed:[40,120],side:[15,0],help:[8,40],bounty:[15,0],balloon:[10,40],shoe:[8,0],bottle:[8,0],egg:[6,60],
 forage:[1,20],fish:[4,24],swim:[4,12],trick:[3,24],feed:[2,16],brush:[4,12],groom:[4,12],water:[2,8],pet:[1,5],emote:[1,5],photo:[3,15],wildphoto:[5,20],foalplay:[4,16],walkwild:[4,16],build:[3,18],furnish:[3,12],style:[3,9],tackup:[4,16],train:[2,16],land:[5,20]});
/** larger things with hooks of their own */
export const FEATS=Object.freeze({story:40,rideDay:20,showDay:25,stone:40,mine:80,oldMap:60});

/** what somebody who has played for a while brings along, so that nobody has to begin at the bottom again */
export function startPoints(s){
 if(!s)return 0;const n=o=>o&&typeof o==='object'?Object.keys(o).length:0,story=s.story||{};
 const p=5*Math.min(200,+s.ribbonTotal||0)+40*Math.min(40,(+story.idx||0)+(story.era===2?4:0))+30*Math.min(40,Math.max(0,(s.horses||[]).length-1))+20*Math.min(30,n(s.trophies))+15*Math.min(60,n(s.achClaims))+60*Math.min(8,+s.hob?.n||0)+3*Math.min(150,(s.decor||[]).length);
 return Math.round(Math.min(pointsFor(25),p));
}

/** the place in the save, whatever was in it before */
export function clean(r){
 const o=r&&typeof r==='object'?r:{},whole=(v,max)=>Number.isFinite(+v)?Math.max(0,Math.min(max,Math.floor(+v))):0;
 const by={};if(o.by&&typeof o.by==='object')for(const k of Object.keys(o.by))if(k in DEEDS&&DEEDS[k][1])by[k]=whole(o.by[k],999);
 return {p:whole(o.p,99900),got:Array.isArray(o.got)?[...new Set(o.got.map(v=>whole(v,TOP)).filter(v=>v>1))].sort((a,b)=>a-b):[],name:NAME_COLOURS.some(c=>c.id===o.name)?o.name:'cream',day:typeof o.day==='string'?o.day:'',by,st:{b:o.st?.b??null,g:o.st?.g??null}};
}
/** points for a deed of the day: what it really brings after the day's most, and the book of today */
export function earn(rec,kind,n=1,today=''){
 const d=DEEDS[kind];if(!d||!(n>0))return 0;if(rec.day!==today){rec.day=today;rec.by={};}
 let p=d[0]*Math.min(20,Math.floor(n)||1);if(d[1]){const had=rec.by[kind]||0;p=Math.max(0,Math.min(p,d[1]-had));if(p)rec.by[kind]=had+p;}
 rec.p=Math.min(99900,rec.p+p);return p;
}
/** the presents that wait: every step you stand on or have passed whose parcel is still tied up */
export const waiting=rec=>{const l=levelOf(rec.p),got=new Set(rec.got),w=[];for(let i=2;i<=l;i++)if(!got.has(i))w.push(i);return w;};

/** colours for the name on the plate over your head; the first belongs to everybody */
export const NAME_COLOURS=Object.freeze([
 {id:'cream',label:'Cream',ink:'#fff8ea',step:1},{id:'rose',label:'Dog rose',ink:'#ffb9c8',step:3},{id:'sky',label:'Morning sky',ink:'#a9dcff',step:6},{id:'meadow',label:'Meadow',ink:'#b9ec9b',step:9},
 {id:'honey',label:'Honey',ink:'#ffd27a',step:13},{id:'lilac',label:'Lilac',ink:'#d9c0ff',step:17},{id:'mint',label:'Mint',ink:'#a0f0d4',step:22},{id:'coral',label:'Coral',ink:'#ffa98c',step:27},
 {id:'silver',label:'Silver',ink:'#eef3f8',edge:'#b9c6d3',step:33},{id:'fire',label:'Campfire',ink:'#ffb35c',edge:'#d8643a',step:39},{id:'north',label:'Northern light',ink:'#a6ffd9',edge:'#8f7cff',step:47},{id:'gold',label:'Gold',ink:'#ffe08a',edge:'#f0b429',step:55}]);
/** the colours that are yours: the first, and every one whose parcel was opened */
export const coloursOf=rec=>NAME_COLOURS.filter(c=>c.step===1||rec.got.includes(c.step));
export const nameColour=id=>NAME_COLOURS.find(c=>c.id===id)||NAME_COLOURS[0];

/** the present of every step from 2 to 60. r: a reward the game can hand over (G.money.payReward); name: a colour for the name; gesture; horse: a breed that comes to you */
const plain=[{c:120},{r:{items:{carrot:6,apple:4}}},{r:{dust:10}},{r:{k:1}},{c:200},{r:{g:3}},{r:{items:{orange:3,pumpkin:2}}},{r:{dust:15}}];
const FIXED={5:{gesture:'thumbs'},8:{gesture:'come'},10:{decor:'rr_vane'},12:{gesture:'cheer'},15:{gesture:'selfie'},18:{gesture:'airguitar'},20:{horse:'orlov'},24:{gesture:'backflip'},28:{gesture:'guitar'},30:{decor:'rr_flag'},40:{decor:'rr_bronze'},45:{horse:'karabakh'},50:{r:{g:40,dust:60}},60:{decor:'rr_gold'}};
export const GIFTS=Object.freeze(Array.from({length:TOP-1},(_,i)=>{const step=i+2,col=NAME_COLOURS.find(c=>c.step===step);if(FIXED[step])return Object.freeze({step,...FIXED[step]});if(col)return Object.freeze({step,name:col.id});
 const q=plain[step%plain.length],more=1+Math.floor(step/12);return Object.freeze({step,r:q.c?{c:q.c*more}:q.r.items?{items:Object.fromEntries(Object.entries(q.r.items).map(([k,v])=>[k,v*Math.min(3,more)]))}:q.r.dust?{dust:q.r.dust*more}:q.r.k?{k:more>2?2:1}:{g:q.r.g+more}});}));
export const giftOf=step=>GIFTS[step-2]||null;
