/* Bo's workbench: where it stands, where the wool hangs, the letter, and what is kept. What can be made there: assets/own-tack.mjs.
   No drawing in here. */
import {BASKET} from '../own-tack.mjs?v=1';
const freeze=Object.freeze;
/** The open workshop beside the cottages of Cottonwood. turn: where its open side looks; the horse stands before it, the rider at the end of the bench. */
export const BENCH=freeze({x:63.2,z:-35.9,turn:Math.PI,w:4.3,d:2.5});
/** in the workshop's own measures: +z is out of it */
/** room for it, and no wood between the horse at the rail and the sun */
export const BENCH_GLADES=freeze([{x:63.2,z:-35.9,r:3.4},{x:65.6,z:-42.6,r:6.6,trees:true},{x:63.6,z:-50,r:6,trees:true}].map(freeze));
export const RAIL=freeze({x:.05,z:3.25,h:Math.PI/2}),STAND=freeze({x:-1.75,z:1.45}),BO=freeze({x:2.75,z:1.35});
export const at=([x,z])=>{const c=Math.cos(BENCH.turn),s=Math.sin(BENCH.turn);return {x:BENCH.x+x*c+z*s,z:BENCH.z-x*s+z*c};};
/** no grass under the roof and where the hooves stand */
export const trodden=(x,z)=>{const dx=x-BENCH.x,dz=z-BENCH.z;if(dx*dx+dz*dz>30)return false;const c=Math.cos(BENCH.turn),s=Math.sin(BENCH.turn),u=dx*c-dz*s,w=dx*s+dz*c;return Math.abs(u)<2.35&&w>-1.5&&w<1.75||(u/1.9)**2+((w-3.1)/1.15)**2<1;};

/** Wool: the sheep west of the pasture rub along its rails, and the wind carries the rest. [x, z, which way the rail runs: 0 along x, 1 along z] */
export const TUFTS=freeze([
 [-110,-38.6,1],[-110,-31.2,1],[-110,-23.7,1],[-110,-16.1,1],[-110,-8.9,1],[-110,-1.4,1],[-110,6.2,1],[-110,13.6,1],[-110,20.4,1],
 [-103.4,25,0],[-92.1,25,0],[-80.6,25,0],[-67.2,25,0],[-52.8,25,0],[-40.3,25,0],[-101.2,-45,0],[-86.7,-45,0],[-71.3,-45,0],[-55.9,-45,0],[-33,5.6,1],
].map(t=>freeze(t)));
export const EACH=2,REACH=3.1,SACK=freeze({wool:6,c:90}),FIRST=12;
const whole=(v,most)=>Number.isFinite(+v)?Math.max(0,Math.min(most,Math.floor(+v))):0;
/** whatever a saved game says, made right: {wool, made, day, got, told} */
export function clean(b){const o={wool:whole(b?.wool,BASKET),made:whole(b?.made,999)};if(typeof b?.day==='string'&&/^\w{3} \w{3} \d\d \d{4}$/.test(b.day)){o.day=b.day;o.got=[...new Set((Array.isArray(b.got)?b.got:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<TUFTS.length))].sort((a,c)=>a-c);}if(b?.told)o.told=1;if(b?.gift)o.gift=1;return o;}
export const today=(now=Date.now())=>new Date(now).toDateString();
/** which tufts hang on the rails today */
export const hanging=(b,day=today())=>TUFTS.map((_,i)=>b?.day!==day||!b.got?.includes(i));
/** one tuft into the basket: {ok, wool, full} */
export function pluck(save,i,day=today()){const b=save.bench=clean(save.bench);if(!TUFTS[i]||!hanging(b,day)[i])return {ok:false};if(b.wool>=BASKET)return {ok:false,full:true};if(b.day!==day){b.day=day;b.got=[];}b.got=[...b.got,i].sort((a,c)=>a-c);b.wool=Math.min(BASKET,b.wool+EACH);return {ok:true,wool:b.wool,left:TUFTS.length-b.got.length};}
/** a sack from Bo, so that nobody ever has to stop in the middle */
export function buyWool(save){const b=save.bench=clean(save.bench);if((save.coins||0)<SACK.c)return {ok:false,code:'coins'};if(b.wool>=BASKET)return {ok:false,code:'full'};save.coins-=SACK.c;b.wool=Math.min(BASKET,b.wool+SACK.wool);return {ok:true,wool:b.wool};}
/** the first basket is a present: once */
export function firstBasket(save){const b=save.bench=clean(save.bench);if(b.gift)return false;b.gift=1;b.wool=Math.min(BASKET,b.wool+FIRST);return true;}

export const LETTER=freeze({id:'bench-open',from:'Bo',title:'A place at my bench',body:'I have cleared half of my workbench in Cottonwood, and that half is yours. Come by with your horse and we make a saddle pad, a saddle, a bridle or leg wraps, just the way you want them. You choose the cloth, the print, the thread and the emblem, and if you like we sew your horse’s name on it. The first basket of wool is waiting for you. More of it hangs on the rails of the Home Pasture every morning, where the sheep scratch their backs.'});
export const benchLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
