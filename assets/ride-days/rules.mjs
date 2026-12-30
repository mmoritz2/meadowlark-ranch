/* What is kept of the ride days: the post stamps, the long row of forty gifts and the best rounds. No game in here.
   Every parcel brought is a stamp. The gifts come in their order, none is a matter of luck, and nothing runs out. */
export const ROW=Object.freeze([
 {k:'food',id:'carrot',n:6},{k:'coins',n:150},{k:'wear',id:'bq_bandana_check'},{k:'food',id:'apple',n:6},{k:'gems',n:3},
 {k:'wear',id:'bq_socks_sky'},{k:'coins',n:200},{k:'tickets',n:2},{k:'food',id:'oats',n:4},{k:'wear',id:'bq_roll_tartan'},
 {k:'coins',n:250},{k:'gems',n:4},{k:'wear',id:'bq_collar_daisy'},{k:'food',id:'truffle',n:4},{k:'wear',id:'bq_hat_cherry'},
 {k:'coins',n:300},{k:'tickets',n:3},{k:'wear',id:'bq_mane_leaves'},{k:'gems',n:5},{k:'wear',id:'bq_basket_orchard'},
 {k:'food',id:'apple',n:10},{k:'coins',n:350},{k:'wear',id:'bq_tail_leaves'},{k:'gems',n:6},{k:'wear',id:'bq_rug_patch'},
 {k:'tickets',n:4},{k:'coins',n:400},{k:'wear',id:'bq_back_satchel'},{k:'food',id:'oats',n:8},{k:'wear',id:'bq_neck_roses'},
 {k:'gems',n:8},{k:'coins',n:500},{k:'wear',id:'bq_pad_heather'},{k:'tickets',n:5},{k:'wear',id:'bq_bridle_rose'},
 {k:'coins',n:600},{k:'gems',n:10},{k:'wear',id:'bq_hat_moon'},{k:'coins',n:800},{k:'wear',id:'bq_bags_tallpost'},
]);
/** stamps for the gift at place i; after the row a purse comes round every ten stamps */
export const cost=i=>i<10?8:i<20?10:i<30?12:i<40?14:10;
export const PURSE={k:'coins',n:200};
export const giftAt=i=>ROW[i]||PURSE;
/** stamps needed in all until gift i may be opened */
export const until=i=>{let s=0;const n=Math.min(i,39);for(let k=0;k<=n;k++)s+=cost(k);return i>39?s+(i-39)*10:s;};
/** so many gifts can be opened with these stamps */
export const room=s=>{let i=0;while(i<40&&until(i)<=s)i++;return i<40?i:40+Math.floor((s-until(39))/10);};
const whole=(v,max)=>{v=Math.floor(+v);return Number.isFinite(v)&&v>0?Math.min(v,max):0;};
/** which game a mode belongs to, and how much there is to bring home in it */
export const GAMES={calm:{game:'tall',all:9},windy:{game:'tall',all:9},slow:{game:'mill',all:3},quick:{game:'mill',all:3},shy:{game:'steady',all:3},wild:{game:'steady',all:3},dusk:{game:'firefly',all:6,long:true},night:{game:'firefly',all:6,long:true}},MODES=Object.keys(GAMES);
export function clean(r){r=r&&typeof r==='object'?r:{};const best=m=>{const b=r[m]&&typeof r[m]==='object'?r[m]:{};return {rounds:whole(b.rounds,99999),most:whole(b.most,GAMES[m].all),fast:whole(b.fast,9999)};};
 const out={stamps:whole(r.stamps,99999),opened:whole(r.opened,99999),calm:best('calm'),windy:best('windy'),slow:best('slow'),quick:best('quick'),shy:best('shy'),wild:best('wild')};if(r.dusk)out.dusk=best('dusk');if(r.night)out.night=best('night');
 out.opened=Math.min(out.opened,room(out.stamps));return out;}
/** gifts that may be opened now, and the way to the next one */
export function row(r){const c=clean(r);const ready=Math.min(50,room(c.stamps)-c.opened),i=c.opened+ready,from=i?until(i-1):0;return {opened:c.opened,ready,next:i,have:c.stamps-from,need:cost(i)};}
/** a round is written down. Returns what is new about it. */
export function record(r,{mode='calm',given=0,time=0,stamps=0}){const c=clean(r),L=GAMES[mode]?.long,b=c[mode]||(L?c[mode]={rounds:0,most:0,fast:0}:c.calm),first=!b.rounds,more=given>b.most,quick=L?time>b.fast:given>=(GAMES[mode]||GAMES.calm).all&&(!b.fast||time<b.fast);   // in the evening game it is good to have the light for long
 b.rounds++;if(more)b.most=given;if(quick)b.fast=Math.max(1,Math.round(time));c.stamps=Math.min(99999,c.stamps+stamps);return {rec:c,first,more:more&&!first,quick:quick&&!first};}
/** coins of one round: something for every parcel, a little more for the whole tower and for the windy day */
export const coins=(given,all=9,mode='calm')=>GAMES[mode]?.game==='firefly'?Math.round((60+given*30)*(mode==='night'?1.3:1)/10)*10:GAMES[mode]?.game==='steady'?Math.round((110+given*45)*(mode==='wild'?1.3:1)/10)*10:GAMES[mode]?.game==='mill'?Math.round((70+given*50+(given>=3?60:0))*(mode==='quick'?1.3:1)/10)*10:Math.round((given*20+(given>=all?100:0))*(mode==='windy'?1.3:1)/10)*10;
