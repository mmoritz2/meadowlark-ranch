/* The black bowl. A potter lived by the river, and the best bowl that ever came out of the kiln fell and broke in six. Six friends each kept
   one piece and hid it somewhere in the valley. Whoever finds all six may put them together again at the potter's bench and let gold run
   into the cracks. Then the bowl is filled with water and set out on the flat stone, and somebody comes to drink who was broken once too.
   Nothing can be lost here, and no clock runs. Pure numbers and words, runs in node. What is seen: stage.js and page.js. */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const KEY='goldseam',NAME='Goldseam';
/** The kiln; `turn` = where its mouth looks. The bench, the wheel and the flat stone stand round it (metres in the kiln's own frame: x to
 * the left of somebody who looks out of its mouth, z out of the mouth). */
export const KILN=Object.freeze({x:-96,z:103,turn:.55});
export const STONE=Object.freeze({x:-2.55,z:3.1,top:.30}),BENCH=Object.freeze({x:2.35,z:1.35,turn:-.42,top:.80});
export const spot=(x,z)=>{const s=Math.sin(KILN.turn),c=Math.cos(KILN.turn);return {x:KILN.x+c*x+s*z,z:KILN.z-s*x+c*z};};
export const KILN_GLADES=Object.freeze([Object.freeze({x:KILN.x,z:KILN.z,r:12,trees:true})]);
/** the ground is bare where people walked between kiln, bench and stone: clay and old ash */
export const trodden=(x,z)=>{const c=spot(0,1.7),a=x-c.x,b=z-c.z,r=Math.hypot(a,b);if(r>7.4)return false;const w=r+.8*Math.sin(Math.atan2(a,b)*3+.6)+.5*Math.sin(Math.atan2(a,b)*5+2),h=Math.sin(x*12.9898+z*78.233)*43758.5453;return w<4.2||(h-Math.floor(h))>(w-4.2)/2.6;};

/* ---- the six pieces ---- */
/** id, where it lies, what is scratched on its back, and what the note on the bench says about it */
export const PIECES=Object.freeze([
 {id:'lake',x:14.2,z:19.6,turn:.7,mark:'N',where:'Loon Lake',riddle:'Where the boards walk out into the water and the swans come to look.',found:'It lay in the wet grass by the boards, and a snail lived on it.'},
 {id:'hill',x:-38.2,z:124.6,turn:2.1,mark:'M',where:'the Chalk Mare',riddle:'A white mare lies on the hill. Go to the stone from which one looks at her, and look at your feet.',found:'Somebody pushed it into the grass with a small shoe, a very long time ago.'},
 {id:'keep',x:-278,z:-88,turn:4.0,mark:'W',where:'Wrenfell Keep',riddle:'In a house without a roof. The doors are gone too, so just walk in.',found:'The moon has shone on this one every night. It is the blackest of them all.'},
 {id:'arch',x:-333,z:266,turn:1.2,mark:'B',where:'the Ochre arch',riddle:'Under a bridge of red rock. Nobody ever built it.',found:'It was half full of red sand, like a little spoon.'},
 {id:'snow',x:-294,z:-314,turn:5.2,mark:'H',where:'Frostpine',riddle:'Where it snows all year long, beside the old station.',found:'It was so cold that it stuck to your glove.'},
 {id:'mill',x:286,z:-256,turn:3.3,mark:'O',where:'the mill in Amberwood',riddle:'Where a great wheel turns, on the bank of the pond.',found:'A red leaf lay over it, as if somebody had tucked it in.'},
].map(Object.freeze));
export const IDS=Object.freeze(PIECES.map(p=>p.id));
export const pieceOf=id=>PIECES.find(p=>p.id===id)||null;

/* ---- how it broke: seen from above, the rim is a circle of 1, y upwards ---- */
const NODES=[[-.30,.10],[.24,.22],[.05,-.34]],deg=a=>a*Math.PI/180;
const RIM={a:deg(10),b:deg(75),c:deg(150),d:deg(215),e:deg(290)},onRim=k=>[Math.cos(RIM[k]),Math.sin(RIM[k])];
const dice=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
/** a crack does not run straight: halfway it steps a little to the side, and again, and again */
function crack(p,q,seed){let l=[p,q];for(let r=0;r<4;r++){const n=[l[0]];for(let i=1;i<l.length;i++){const [a,b]=[l[i-1],l[i]],dx=b[0]-a[0],dy=b[1]-a[1],k=(dice(seed*17+r*7+i*3.7)-.5)*(r<1?.20:.34);n.push([(a[0]+b[0])/2-dy*k,(a[1]+b[1])/2+dx*k],b);}l=n;}return Object.freeze(l.map(v=>Object.freeze(v)));}
/** the eight cracks: three between the inner corners, five out to the rim */
export const CRACKS=Object.freeze({n01:crack(NODES[0],NODES[1],1),n12:crack(NODES[1],NODES[2],2),n20:crack(NODES[2],NODES[0],3),a:crack(NODES[1],onRim('a'),4),b:crack(NODES[1],onRim('b'),5),c:crack(NODES[0],onRim('c'),6),d:crack(NODES[0],onRim('d'),7),e:crack(NODES[2],onRim('e'),8)});
const arc=(p,q)=>{let a=RIM[p],b=RIM[q];if(b<a)b+=TAU;const n=Math.ceil((b-a)/.09),o=[];for(let i=1;i<n;i++){const w=a+(b-a)*i/n;o.push([Math.cos(w),Math.sin(w)]);}return o;},back=l=>[...l].reverse(),loop=(...parts)=>{const o=[];for(const l of parts)for(const v of l)if(!o.length||Math.hypot(v[0]-o.at(-1)[0],v[1]-o.at(-1)[1])>1e-6)o.push(v);if(Math.hypot(o[0][0]-o.at(-1)[0],o[0][1]-o.at(-1)[1])<1e-6)o.pop();return Object.freeze(o);};
const C=CRACKS;
/** the outline of every piece, against the clock */
export const SHAPES=Object.freeze({
 lake:loop(C.a,arc('a','b'),back(C.b)),
 hill:loop(C.b,arc('b','c'),back(C.c),C.n01),
 keep:loop(C.c,arc('c','d'),back(C.d)),
 arch:loop(C.d,arc('d','e'),back(C.e),C.n20),
 snow:loop(C.e,arc('e','a'),back(C.a),C.n12),
 mill:loop(back(C.n01),back(C.n20),back(C.n12)),
});
export const areaOf=l=>{let s=0;for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
export const middleOf=l=>{let x=0,y=0,w=0;for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],c=a[0]*b[1]-b[0]*a[1];w+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c;}return [x/(3*w),y/(3*w)];};
export const inside=(l,x,y)=>{let on=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],b=l[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])on=!on;}return on;};

/* ---- the work at the bench ---- */
/** how near a piece must be let go to fall into its place, and how wide the brush is (rim = 1) */
export const SNAP=.21,BRUSH=.085;
/** where the pieces lie before one begins: round the empty place, each turned a little */
export const LAID=Object.freeze(Object.fromEntries(IDS.map((id,i)=>{const [mx,my]=middleOf(SHAPES[id]),side=[1,1,-1,-1,1,-1][i],row=[0,1,0,1,2,2][i];return [id,Object.freeze({x:side*1.58-mx,y:.80-row*.80-my,turn:(dice(i+40)-.5)*.9})];})));
/** every crack cut into short bits of the same length: these fill with gold one by one */
export const GOLD=Object.freeze(Object.entries(CRACKS).flatMap(([id,l])=>{const o=[];for(let i=1;i<l.length;i++)o.push(Object.freeze({crack:id,a:l[i-1],b:l[i],x:(l[i-1][0]+l[i][0])/2,y:(l[i-1][1]+l[i][1])/2,len:Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1])}));return o;}));
const LENGTH=GOLD.reduce((s,g)=>s+g.len,0);
/** a new piece of work; placed: ids that lie right, gold: which bits are filled */
export const begin=()=>({step:'fit',placed:[],gold:new Set()});
/** let a piece go at x|y (how far it is from where it belongs): true when it falls into place */
export function drop(w,id,x,y){if(w.step!=='fit'||w.placed.includes(id)||!SHAPES[id]||Math.hypot(x,y)>SNAP)return false;w.placed.push(id);if(w.placed.length===IDS.length)w.step='pour';return true;}
/** the brush goes from p to q; gives how many bits were filled just now */
export function pour(w,p,q=p){if(w.step!=='pour')return 0;let n=0;const dx=q[0]-p[0],dy=q[1]-p[1],l2=dx*dx+dy*dy;for(let i=0;i<GOLD.length;i++){if(w.gold.has(i))continue;const g=GOLD[i],t=l2?clamp(((g.x-p[0])*dx+(g.y-p[1])*dy)/l2,0,1):0;if(Math.hypot(g.x-p[0]-dx*t,g.y-p[1]-dy*t)<BRUSH){w.gold.add(i);n++;}}if(filled(w)>.965){for(let i=0;i<GOLD.length;i++)w.gold.add(i);w.step='whole';}return n;}
export const filled=w=>{let s=0;for(const i of w.gold)s+=GOLD[i].len;return w.gold.size===GOLD.length?1:s/LENGTH;};
/** for somebody who cannot drag: the next piece, or the next crack, by itself */
export function help(w){if(w.step==='fit'){const id=IDS.find(i=>!w.placed.includes(i));drop(w,id,0,0);return id;}if(w.step==='pour'){const c=Object.keys(CRACKS).find(k=>GOLD.some((g,i)=>g.crack===k&&!w.gold.has(i)));for(const p of CRACKS[c])pour(w,p);GOLD.forEach((g,i)=>{if(g.crack===c)w.gold.add(i);});if(filled(w)>.965){GOLD.forEach((g,i)=>w.gold.add(i));w.step='whole';}return c;}return '';}

/* ---- who comes to drink ---- */
export const SAY=Object.freeze({come:'Somebody is thirsty.',drink:'Look! The gold runs into the cracks.',shine:'All of it is gold now.',you:'It is looking at you. Come a little closer.',slow:'Slowly. It has only just been mended.',far:'It is waiting by the stone.'});
export const DRINK=7.4,FAR=70,NEAR=3.0;
/** One moment. d: metres between you and it, v: how fast you are, there: it has reached the stone. step: come, drink, look, touch. Gives:
 * say, walk (metres a second it may go towards you), mend 0..1 (how far the gold has run from its nose to its tail). */
export function moment(m,{d,v,there=false},dt){const o={say:'',walk:0,mend:0};m.t+=dt;
 if(m.step==='come'){o.say='come';if(there){m.step='drink';m.t=0;}return o;}
 if(m.step==='drink'){o.mend=smooth(1.5,DRINK-.9,m.t);o.say=m.t>1?'drink':'come';if(m.t>DRINK){m.step='look';m.t=0;}return o;}
 o.mend=1;if(m.step==='look'){o.say=m.t<2.6?'shine':d>26?'far':v>3.4&&d<12?'slow':'you';if(m.t>2.6&&d<11&&v<3.4)o.walk=clamp(.4+(d-NEAR)*.35,.4,1.3);if(m.t>1.2&&d<NEAR&&v<2){m.step='touch';m.t=0;}return o;}
 return o;}

/* ---- what is kept ---- */
/** read: you know the note; the six ids: found; whole: mended; mare: it lives with you */
export function clean(v){const o={};for(const k of ['read',...IDS,'whole','mare'])if(v?.[k])o[k]=1;return o;}
export const count=k=>IDS.filter(i=>k?.[i]).length;
export const LETTER=Object.freeze({id:'bowl-kiln',from:'Marta',title:'The bowl that fell',body:'When I was as small as you, a potter lived by the river. The best bowl that ever came out of that kiln was as black as a night with no moon. One day it fell. We were six friends, and each of us took one piece home, so that we would always find each other again. Then we hid them, because that was more fun. The kiln is still standing: over the bridge, and then west along the river. Go and look at the bench, there is a note. I have made a mark on your map.'});
export const letterDue=(s,k=clean(s?.goldBowl))=>{const n=(s?.horses||[]).filter(h=>!h.foal&&!h.egg).length;return !k.mare&&n>=3?LETTER:null;};
/** is it this one, word for word? (assets/ranch-letters.mjs) */
export const bowlLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
export const GIFT=Object.freeze({c:500,g:5});
