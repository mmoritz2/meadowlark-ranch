/* The living yard: who lives in which home, what they do all day, and how the garden bed grows. No three.js in here. */
const MIN=60000;
/** The pieces for the ranch builder. `r` keeps other pieces and trees away. */
export const HOMES=Object.freeze({
 yd_coop:{label:'Hen house',emoji:'🐔',price:900,cat:'animals',pts:60,r:1.35,family:'coop',blurb:'A hen and her four chicks scratch about in front of the door.'},
 yd_pond:{label:'Duck pond',emoji:'🦆',price:1200,cat:'animals',pts:75,r:1.9,family:'pond',blurb:'Ducklings paddle after each other, and dry their feathers on the bank.'},
 yd_fold:{label:'Lamb fold',emoji:'🐑',price:1300,cat:'animals',pts:80,r:1.7,family:'fold',blurb:'Three lambs that hop for no reason at all.'},
 yd_rocks:{label:'Goat rocks',emoji:'🐐',price:1100,cat:'animals',pts:70,r:1.6,family:'rocks',blurb:'The goat has to stand on the highest stone. Always.'},
 yd_hutch:{label:'Rabbit hutch',emoji:'🐰',price:850,cat:'animals',pts:55,r:1.05,family:'hutch',blurb:'Three rabbits, six long ears.'},
 yd_sty:{label:'Piglet sty',emoji:'🐷',price:1000,cat:'animals',pts:65,r:1.6,family:'sty',blurb:'Three piglets who know where the truffles are.'},
 yd_bed:{label:'Garden bed',emoji:'🥕',price:250,cat:'animals',pts:18,r:1.0,blurb:'Plant carrots, lettuce or pumpkins for your horse. Nothing here ever withers.'},
});
/** Who lives there. `n` on a computer, `small` on a phone; scale and pace in metres a second. */
export const FAMILIES=Object.freeze({
 coop:{word:'the chicks',who:[{key:'hen',n:1,small:1,scale:1,pace:.42},{key:'sussex',n:1,small:0,scale:1,pace:.42},{key:'chick',n:4,small:2,scale:.34,pace:.34,after:0}],room:4.6,rest:.12,thanks:{c:60,say:'A basket of eggs for the market'}},
 pond:{word:'the ducks',who:[{key:'motherduck',n:1,small:1,scale:1,pace:.34},{key:'duck',n:3,small:1,scale:.42,pace:.34,after:0},{key:'redhead',n:1,small:1,scale:1,pace:.36}],room:4.2,rest:.18,swim:1.42,thanks:{c:50,say:'A bag of soft down'}},
 fold:{word:'the lambs',who:[{key:'lamb',n:3,small:2,scale:1,pace:.6}],room:6,rest:.22,play:.3,thanks:{c:80,say:'A bag of wool'}},
 rocks:{word:'the goat',who:[{key:'goat',n:1,small:1,scale:1,pace:.62}],room:5.4,rest:.16,climb:.42,thanks:{c:70,say:'A can of fresh milk'}},
 hutch:{word:'the rabbits',who:[{key:'bunny',n:3,small:2,scale:1,pace:.62}],room:4,rest:.26,play:.2,thanks:{item:'lettuce',n:2,say:'They shared their lettuce with you'}},
 sty:{word:'the piglets',who:[{key:'piglet',n:3,small:2,scale:1,pace:.55}],room:4.8,rest:.24,play:.16,thanks:{item:'truffle',n:1,say:'They dug up a truffle'}},
});
/** What grows in a bed: minutes until it is ripe, and what is picked then. */
export const CROPS=Object.freeze({carrot:{label:'Carrots',sown:'The carrots are',min:10,n:5},lettuce:{label:'Lettuce',sown:'The lettuce is',min:25,n:5},pumpkin:{label:'Pumpkins',sown:'The pumpkins are',min:60,n:4}});
export const NEXT=c=>{const k=Object.keys(CROPS);return k[(k.indexOf(c)+1)%k.length];};
export const WATERED=.66,FRIENDS=3,NEAR=42,MANY={big:16,small:6};
/** Who is awake: `homes` are the sizes of the families, the nearest first. Every home gets one animal, then the nearest are filled up. */
export function share(homes,room){const out=homes.map(()=>0);for(let i=0;i<homes.length&&room>0;i++)if(homes[i]>0){out[i]=1;room--;}for(let i=0;i<homes.length&&room>0;i++){const k=Math.min(room,Math.max(0,homes[i]-out[i]));out[i]+=k;room-=k;}return out;}
/** 0…1: how far the bed has grown. Water once, and the rest goes a third quicker. A clock put back never makes a plant smaller than a seed. */
export function growth(b,now){
 if(!b||!CROPS[b.c])return 0;const all=CROPS[b.c].min*MIN,w=b.w||0;let t=now-b.at;if(!(t>0))return 0;
 if(w&&w<now){const before=Math.max(0,w-b.at);t=before+(now-Math.max(w,b.at))/WATERED;}return Math.min(1,t/all);
}
/** minutes until it is ripe, at least one while it is not */
export function wait(b,now){const g=growth(b,now);if(g>=1)return 0;return Math.max(1,Math.ceil((1-g)*CROPS[b.c].min*(b.w?WATERED:1)));}
export const plant=(c,now)=>({c:CROPS[c]?c:'carrot',at:now,w:0});
/** what the save may hold; a bed whose piece is gone falls away when somebody looks after it (`alive`: piece ids) */
export function clean(y,alive=null){
 const n=(v,a,b)=>Math.min(b,Math.max(a,Math.round(+v)||0)),o={fed:{},days:{},beds:{}};
 for(const k in FAMILIES){if(typeof y?.fed?.[k]==='string'&&y.fed[k])o.fed[k]=y.fed[k].slice(0,24);const d=n(y?.days?.[k],0,999);if(d)o.days[k]=d;}
 for(const [id,b]of Object.entries(y?.beds||{}))if(CROPS[b?.c]&&b.at>0&&(!alive||alive.has(id)))o.beds[id]={c:b.c,at:b.at,w:b.w>0?b.w:0};return o;
}
/** One handful of grain: the first of a day counts, brings a thank-you, and is remembered. */
export function feed(y,family,today){const o=clean(y);if(!FAMILIES[family]||o.fed[family]===today)return {rec:o,thanks:null,friends:(o.days[family]||0)>=FRIENDS,now:false};
 o.fed[family]=today;o.days[family]=Math.min(999,(o.days[family]||0)+1);return {rec:o,thanks:FAMILIES[family].thanks,friends:o.days[family]>=FRIENDS,now:o.days[family]===FRIENDS};}
/* ---- the day of an animal ---- */
/** Do they go in? With the dark, and in heavy rain. */
export const homeTime=(dayT,rain=0)=>dayT<.15||dayT>.86||rain>.55;
/**
 * What it does next. `r` is a random number from 0 to 1, `a` the animal {x,z} beside its home, f its family.
 * → {do:'walk'|'nibble'|'rest'|'look'|'play'|'climb'|'swim', x, z, sec}
 */
export function next(f,a,r,s,lead=null){
 const T=Math.PI*2,sec=2.5+6*s;
 if(lead){const g=r*T,d=.35+.75*s;return {do:'walk',then:'nibble',x:lead.x+Math.cos(g)*d,z:lead.z+Math.sin(g)*d,sec:1.2+2.6*s};}   // the little ones keep near their mother
 let p=r;const pick=v=>{if(p<v)return true;p-=v;return false;};
 if(f.climb&&pick(f.climb))return {do:'climb',x:0,z:0,sec:6+9*s};
 if(f.swim&&pick(.5)){const g=s*T,d=f.swim*(.25+.55*r);return {do:'swim',x:Math.cos(g)*d,z:Math.sin(g)*d,sec:1+3*r};}
 if(pick(f.rest))return {do:'rest',x:a.x,z:a.z,sec:9+16*s};
 if(f.play&&pick(f.play))return {do:'play',x:a.x,z:a.z,sec:2.4+2*s};
 if(pick(.12))return {do:'look',x:a.x,z:a.z,sec};
 const g=s*T,d=1.6+(f.room-1.6)*Math.sqrt(Math.min(1,p*1.9));return {do:'walk',then:'nibble',x:Math.cos(g)*d,z:Math.sin(g)*d,sec};
}
/** Round the home, not through it: a point half way when the straight way would lead through the house. `r` is the size of the house. */
export function around(ax,az,bx,bz,r){
 const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;if(l<1e-6)return [[bx,bz]];const t=Math.min(1,Math.max(0,-(ax*dx+az*dz)/l)),x=ax+dx*t,z=az+dz*t,d=Math.hypot(x,z);
 if(d>=r||t<=0||t>=1)return [[bx,bz]];const k=(r+.35)/(d||1),nx=d>1e-3?x*k:-dz/Math.sqrt(l)*(r+.35),nz=d>1e-3?z*k:dx/Math.sqrt(l)*(r+.35);return [[nx,nz],[bx,bz]];
}
