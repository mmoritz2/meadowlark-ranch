/* The guests of the Blossom Inn: every month of the year another horse takes a room, and stands across the square from the inn. For every
   day on which somebody rides a little, one horseshoe is hung up over its head; when ten are hanging, it would like to go home with you.
   Shoes never come down again. Whoever needs longer than a month finds the guest in the second stand, and every guest is back in its
   month each year. Here is only what can be reckoned and said: no three.js, no game (tools/test-guests.mjs). */
import {NOTES} from './notes.mjs?v=1';
export {NOTES};
export const MONTHS=Object.freeze(['January','February','March','April','May','June','July','August','September','October','November','December']);
const guest=(key,name,hello)=>({key,name,hello});
/** in the order of the year */
export const GUESTS=Object.freeze([
 guest('fernfrost','Fernfrost','This morning there were ferns of ice on all our windows. And then the horse came in that belongs to them.'),
 guest('lovenote','Lovenote','A letter came today. It has four legs, and it would like a room.'),
 guest('kitetail','Kitetail','A horse came in with the wind, and the wind did not want to leave again.'),
 guest('puddlejumper','Puddlejumper','There are wet hoof prints from our door to the best room. We have a new guest.'),
 guest('maybell','Maybell','Somebody is ringing in our stable, very softly. It is our guest for May.'),
 guest('wildstrawberry','Wild Strawberry','Our guest for June smells so good that the cook has to be kept out of the stable.'),
 guest('bigsunflower','Big Sunflower','We had to take the top off the stable door. Our guest for July is rather tall, and very sunny.'),
 guest('wishingstar','Wishing Star','Last night something fell from the sky behind the inn. It has eaten two breakfasts already.'),
 guest('brambleberry','Brambleberry','Our jam is disappearing. It cannot have anything to do with our new guest, who has a purple nose.'),
 guest('lanternjack','Lantern Jack','There is a light in our stable, and it is laughing. Do not be afraid. Our guest for October is not very good at being scary.'),
 guest('mistfoot','Mistfoot','The fog came to our door this morning. When it went away again, a horse was standing there.'),
 guest('gingerbread','Gingerbread','Our stable smells of cinnamon. Our guest for December is still warm from the oven.')
].map((g,i)=>Object.freeze({...g,month:i+1})));
export const KEYS=Object.freeze(GUESTS.map(g=>g.key));
export const of=month=>GUESTS[month-1];
/** so many horseshoes, and so many metres a day for one of them */
export const SHOES=10,WAY=400;
export const GIFT=Object.freeze({c:300,g:4});

/* ---- what is kept ---- guests {m:{1:{d:3,l:'Fri Jan 01 2027'},…}}: d shoes, l the day of the last one, got: it lives with you; w '2027-1' the month of the last letter ---- */
export const isDay=v=>typeof v==='string'&&/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{2} \d{4}$/.test(v);
export function clean(v){const m={};if(v&&typeof v==='object')for(const g of GUESTS){const r=v.m?.[g.month];if(!r||typeof r!=='object')continue;const d=Math.max(0,Math.min(SHOES,Math.round(+r.d||0))),o={};if(d)o.d=d;if(d&&isDay(r.l))o.l=r.l;if(r.got&&d===SHOES)o.got=1;if(Object.keys(o).length)m[g.month]=o;}return typeof v?.w==='string'&&/^\d{4}-(?:[1-9]|1[0-2])$/.test(v.w)?{m,w:v.w}:{m};}
export const shoes=(rec,month)=>rec?.m?.[month]?.d||0;
export const got=(rec,month)=>!!rec?.m?.[month]?.got;
/** Who stands there now: [the guest of this month, somebody who has been begun with and waits]. Whoever lives with you stands in neither. */
export function stands(rec,month){
 const now=got(rec,month)?0:month,wait=GUESTS.map(g=>g.month).filter(m=>m!==month&&!got(rec,m)&&shoes(rec,m)>0).sort((a,b)=>shoes(rec,b)-shoes(rec,a)||(month-b+12)%12-(month-a+12)%12);
 return now?[now,wait[0]||0]:[wait[0]||0,wait[1]||0];
}
/** Somebody has ridden far enough today. Answers the new record and the months that got a shoe. */
export function ride(rec,month,day){
 const now=clean(rec),fresh=[];
 for(const m of stands(now,month))if(m&&shoes(now,m)<SHOES&&now.m[m]?.l!==day){now.m[m]={...now.m[m],d:shoes(now,m)+1,l:day};fresh.push(m);}
 return {rec:now,fresh};
}
/** nothing more can be hung up today */
export const done=(rec,month,day)=>stands(rec,month).every(m=>!m||shoes(rec,m)>=SHOES||rec?.m?.[m]?.l===day);
export const ready=(rec,month)=>shoes(rec,month)>=SHOES&&!got(rec,month);
export function take(rec,month){const now=clean(rec);if(!ready(now,month))return null;now.m[month]={...now.m[month],got:1};return now;}

/* ---- where ---- across the square from the inn, before the gap between the two cottages; one looks at it from the north ---- */
export const PLACE=Object.freeze({x:51.3,z:-39.35});
/** the middle of each horse, where it looks (seen from the square: the first to the left, the second to the right), and where its board hangs */
export const SPOTS=Object.freeze([{x:1.62,z:-.95,h:Math.PI/2+.30},{x:-1.62,z:-.95,h:-Math.PI/2-.30}].map(Object.freeze));
export const at=i=>({x:PLACE.x+SPOTS[i].x,z:PLACE.z+SPOTS[i].z,h:SPOTS[i].h});
export const BOOK=Object.freeze({x:PLACE.x,z:PLACE.z-1.75});

/* ---- the letters ---- */
const FROM='The Blossom Inn',FIRST='Ride a little every day. It does not matter which horse you take. For every day we hang up one horseshoe over our guest. When all ten are hanging, our guest would like to go home with you.';
export const letter=(month,year)=>{const g=of(month);return {id:'guest-'+month+'-'+year,from:FROM,title:'A guest in '+MONTHS[month-1]+': '+g.name,
 body:g.hello+'\n\n'+FIRST+'\n\nIf you need longer than '+MONTHS[month-1]+', take your time. '+g.name+' will wait for you.\n\nCome and say hello! We are in Cottonwood, and the guest stands across the square from the inn.'};};
export function guestLetter(l){const q=/^guest-(\d{1,2})-(\d{4})$/.exec(l?.id||''),m=q&&+q[1];if(!m||m>12||m<1)return null;const t=letter(m,q[2]);return l.from===t.from&&l.title===t.title&&l.body===t.body?t:null;}
/** what one sees of a month on the page of the year */
export const state=(rec,month,now)=>got(rec,month)?'Lives with you':shoes(rec,month)?shoes(rec,month)+' of '+SHOES+' horseshoes':month===now?'Is here now':'Comes in '+MONTHS[month-1];
