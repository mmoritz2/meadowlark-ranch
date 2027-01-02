/* Which photographed sky hangs over the valley: by the height of the sun, the weather and the day. No three.js and no game in
   here. sun: how high the sun stood over the horizon when the picture was taken, and so how the picture is laid out in height;
   veil: how much of the sun the clouds hide; low: the
   mean colour just over the horizon, which the haze of the far land takes on in the evening (linear light). Every picture is 4096 x 1024 (and 2048 x 512 as NAME-s for small memories): the
   half above the horizon with the sun in the middle. Made by tools/skies/bake.py. */
export const SKIES=Object.freeze({
 puffs:{kind:'fair',sun:47.86,low:[.377,.413,.476]},sails:{kind:'fair',sun:42.58,low:[.307,.418,.527]},castles:{kind:'fair',sun:31.42,veil:1,least:.74,low:[.327,.416,.501]},lambs:{kind:'fair',sun:52.16,low:[.448,.531,.612]},
 drifts:{kind:'mixed',sun:51.11,veil:.5,low:[.288,.327,.358]},
 ember:{kind:'gold',sun:7.78,low:[.387,.354,.324]},towers:{kind:'gold',sun:7.25,low:[.551,.586,.557]},ripples:{kind:'gold',sun:16.57,low:[.317,.331,.316]},gusts:{kind:'gold',sun:12.9,low:[.502,.546,.551]},islands:{kind:'gold',sun:15.34,veil:.9,low:[.178,.192,.225]},
 rose:{kind:'dusk',sun:2.33,veil:.4,low:[.357,.289,.264]},coals:{kind:'dusk',sun:4.17,veil:.5,low:[.249,.252,.286]},blush:{kind:'dusk',sun:2,veil:.6,low:[.345,.246,.293]},
 wool:{kind:'grey',sun:0,veil:1,low:[.283,.295,.314]},slate:{kind:'storm',sun:0,veil:1,low:[.177,.173,.171]},
});
/* The fair sky of a day goes with an evening sky and an afterglow of its own. The first days show the best of them. */
const mod=(n,m)=>((Math.floor(n)%m)+m)%m;
export const DAYS=Object.freeze([['puffs','ember','rose'],['castles','towers','coals'],['lambs','islands','blush'],['sails','ripples','rose'],['puffs','gusts','blush'],['castles','ember','coals'],['lambs','ripples','rose']]);
/** every second day the pictures hang the other way round, so a fortnight has no two days alike */
export const sideOf=day=>mod(day,2)?-1:1;
export const START_T=.34;                                                   // the hour at which the game opens
export const height=t=>-12+66*(.5-.5*Math.cos(t*Math.PI*2));                // the sun over the horizon, degrees (ranch3d.html)
/** the number of a real day: everybody has the same sky on the same date, and every day of the game after it another one */
export const dateNumber=(d=new Date())=>Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2027,0,1))/864e5);
const EDGE=Object.freeze({dusk:5,fair:21,hold:1.2,mixed:.14,grey:.42,storm:.64});
/** elev: height of the sun, grey, dark and bow: the weather (0..1), day: number of the day, now: what hangs there already (a picture stays a little longer than it must) */
export function pickSky({elev=30,grey=0,dark=0,bow=0,day=0,now=''}={}){
 const was=SKIES[now]?.kind,stay=(kind,edge,up)=>edge+(was===kind?up:0),row=DAYS[mod(day,DAYS.length)];
 if(dark>stay('storm',EDGE.storm,-.08))return 'slate';
 if(grey>stay('grey',EDGE.grey,-.05)||was==='storm'&&grey>EDGE.grey-.05)return 'wool';
 if(elev<stay('dusk',EDGE.dusk,EDGE.hold))return row[2];
 if(elev<stay('fair',EDGE.fair,-EDGE.hold))return row[1];
 return grey>stay('mixed',EDGE.mixed,-.06)||bow>stay('mixed',.12,-.08)?'drifts':row[0];   // broken clouds before the rain and under the rainbow
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** how much of the picture is there (it goes with the last light), and how bright it is */
export const presence=elev=>smooth(-8,-3.5,elev);
export const brightness=elev=>.05+.95*Math.pow(smooth(-7,5,elev),1.5);
/** the picture is pulled up or pressed down so that its sun meets the real one, but never so far that the clouds look wrong */
export function stretch(sun,elev,least=.42){if(!(sun>0))return 1;const t=d=>Math.tan(Math.max(.6,d)*Math.PI/180);return Math.max(least,Math.min(3.4,t(sun)/t(elev)));}
export const skyFile=(key,small=false)=>'sky/'+key+(small?'-s':'')+'.webp?v=1';
/** the picture a page that opens now asks for first */
export const firstSky=(small=false,date=new Date())=>skyFile(pickSky({elev:height(START_T),day:dateNumber(date)}),small);
