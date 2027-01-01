/* The little fair at Cottonwood: what each stall counts, what a rosette is worth, and what the save keeps. No chance in any of it. */
export const VERSION=1,IDS=Object.freeze(['shoes','rings','ducks','pony']);
/** `marks`: points for the third, the second and the first rosette. `most`: what a perfect round gives. */
export const STALLS=Object.freeze({
 shoes:Object.freeze({id:'shoes',name:'Horseshoes',keeper:'fr_corin',tries:5,most:15,marks:Object.freeze([3,6,10])}),
 rings:Object.freeze({id:'rings',name:'Rings on bottles',keeper:'fr_tilda',tries:6,most:24,marks:Object.freeze([3,7,12])}),
 ducks:Object.freeze({id:'ducks',name:'Ducks on a string',keeper:'fr_merle',sec:45,most:60,marks:Object.freeze([6,13,22])}),
 pony:Object.freeze({id:'pony',name:'What does the pony weigh?',keeper:'fr_anselm',tries:3,most:15,marks:Object.freeze([5,9,13])}),
});
export const MEDALS=Object.freeze(['','Green rosette','Blue rosette','Red rosette']);
/** Paid once for every step a stall's best rosette goes up, never for playing again. */
export const PAY=Object.freeze([null,Object.freeze({c:60}),Object.freeze({c:120}),Object.freeze({c:220,g:1})]);
export const PRIZE='bq_hat_fair';
/** Written once, until somebody has played. */
export const LETTER=Object.freeze({id:'fair-open',from:'Tilda',title:'The fair is open',body:'We have put up our stalls on the meadow behind the Blossom Inn in Cottonwood, right beside the striped balloon: horseshoes, rings on bottles, ducks on a string, and a pony on the scales. It costs nothing and there is no luck in it, only a steady hand. Whoever wins the red rosette at all four stalls gets something for the horse that nobody can buy. In the evening we light the lanterns. Come and play!'});
export const letterDue=(s,k=clean(s?.fair))=>IDS.some(id=>k.best[id])||k.prize?null:LETTER;
/** is this her letter, word for word? (assets/ranch-letters.mjs) */
export const fairLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
const whole=(v,most)=>Number.isFinite(+v)?Math.max(0,Math.min(most,Math.floor(+v))):0;
export const medal=(id,points)=>{const s=STALLS[id];return s?s.marks.filter(m=>points>=m).length:0;};
export function clean(raw){const r=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},best={};for(const id of IDS)best[id]=whole(r.best?.[id],STALLS[id].most);return {v:VERSION,best,prize:r.prize?1:0};}
/** What a finished round changes: the better result stays, and only the new steps are paid. */
export function finish(rec,id,points){const k=clean(rec),p=whole(points,STALLS[id]?.most||0),was=medal(id,k.best[id]),now=medal(id,p),better=p>k.best[id];if(better)k.best[id]=p;
 const pay={c:0,g:0};for(let i=was+1;i<=now;i++){pay.c+=PAY[i].c||0;pay.g+=PAY[i].g||0;}
 const all=IDS.every(q=>medal(q,k.best[q])===3),prize=all&&!k.prize;if(prize)k.prize=1;return {rec:k,medal:now,better,pay,prize};}
