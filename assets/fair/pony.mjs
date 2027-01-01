/* What does the pony weigh? The old way without scales: the tape once round the chest right behind the elbow, once from the point of the shoulder
   to the point of the buttock, both in centimetres. Round times round times long, divided by 11877, is the weight in kilos. Anselm has it all
   written on a card, so nobody has to reckon: find the row, find the column, and look between two numbers when the tape says so. */
export const PART=11877,cl=(v,a,b)=>v<a?a:v>b?b:v;
export const kilos=(round,long)=>round*round*long/PART;
/** Ponies and small horses of the valley. round and long in centimetres. */
export const PONIES=Object.freeze([['chestnut',137,118,'Pudding'],['exmoor',158,139,'Bracken'],['fjord',183,159,'Viking'],['haflinger',179,156,'Toffee'],['connemara',171,157,'Misty'],['dales',186,160,'Thimble'],['gotland',148,132,'Juniper'],['highland',181,158,'Heather']].map(([breed,round,long,name])=>Object.freeze({breed,round,long,name})));
/** The three of a round: every round other ones, and each a little fatter or thinner than the last time. */
export function three(n){const out=[],N=PONIES.length;for(let i=0;i<3;i++){const q=PONIES[(n*3+i*(1+n%2)+i)%N],fat=[0,.018,-.014,.026,-.022][(n*2+i*3)%5];out.push({...q,round:Math.round(q.round*(1+fat)),long:q.long,fat});}return out.map((p,i)=>({...p,kg:kilos(p.round,p.long),i}));}
/** What the tape reads when it lies at `u` (0 at the front of the chest, 1 at the flank). Right is at RIGHT, where the girth of a saddle goes. */
export const RIGHT=.24,LOOSE=.045;
export const readRound=(p,u)=>{const d=u-RIGHT,a=Math.abs(d);if(a<=LOOSE)return p.round;const q=a-LOOSE;return Math.round(p.round*(1+(d<0?.75*q:.34*Math.min(q,.34)+.05*Math.max(0,q-.34))));};
/** ... and from the shoulder to `v`, where 1 is the point of the buttock. */
export const readLong=(p,v)=>Math.round(p.long*cl(v,0,1.12));
export const STEP={round:5,long:5};
/** The card: rows and columns around what was measured. */
export function card(round,long,rows=5,cols=4){const r0=Math.floor(round/5)*5-5*Math.floor((rows-1)/2),c0=Math.floor(long/5)*5-5*Math.floor((cols-1)/2),R=Array.from({length:rows},(_,i)=>r0+i*5),C=Array.from({length:cols},(_,i)=>c0+i*5);return {rows:R,cols:C,kg:R.map(r=>C.map(c=>Math.round(kilos(r,c))))};}
export function points(said,kg){const e=Math.abs(said-kg)/kg;return e<=.016?5:e<=.032?4:e<=.055?3:e<=.085?2:e<=.13?1:0;}
