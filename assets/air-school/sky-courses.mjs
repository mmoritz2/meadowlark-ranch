/* Six flights above the clouds, from island to island.
 *
 * Everything is counted as on the sky islands themselves (sky-isles/plan.mjs): x and z right above the valley, y over the clouds.
 * `path` is the line as somebody who has flown there would draw it: [x, z, metres over the clouds]. tools/air-school/plan-sky.mjs lays
 * the rings on it, clear of every rock, tower and tree, and writes them to sky-rings.mjs. */
import {SKY_RINGS} from './sky-rings.mjs?v=1';
import {gradeOf} from '../air-school-rules.mjs?v=sky-flights-1';
import {OFFSET} from '../sky-isles/plan.mjs?v=sky-flights-1';
const deg=Math.PI/180;
/** how deep a flight goes into the clouds at the most: they carry her there like water */
export const FOAM=3.2;
export const SKY_COURSES=Object.freeze([
 {id:'skymeadow',name:'Round the High Meadow',place:'The High Meadow',idea:'Over the edge with the brook, and home again.',tip:'Do not be afraid of the edge. The air carries her.',
  start:{x:60,z:106,heading:42*deg},land:{x:34,z:58,r:8},lifts:[],path:[[80,124,66],[106,139,65],[126,118,63],[123,88,63],[107,60,64],[82,36,65],[50,22,65]]},
 {id:'skyfoam',name:'Hooves in the Clouds',place:'The white sea',idea:'Far down, until the clouds splash round the hooves.',tip:'The clouds are soft. She can run on them with open wings.',
  start:{x:-12,z:160,heading:-90*deg},land:{x:34,z:58,r:8},lifts:[{x:137,z:128,r:9,h:56,power:5},{x:112,z:76,r:9,h:64,power:5}],path:[[-46,160,57],[-68,190,49],[-58,226,40],[-20,246,30],[24,242,20],[66,228,10],[102,212,7],[130,184,7],[138,146,14],[128,106,34],[108,68,54],[76,38,64]]},
 {id:'skystones',name:'Stepping Stones',place:'From the meadow to the towers',idea:'Over one little island, under the next.',tip:'Look up when you fly under a rock. Roots!',
  start:{x:-6,z:88,heading:-92*deg},land:{x:-232,z:-90,r:7.4},lifts:[{x:-134,z:-52,r:9,h:80,power:5.5}],path:[[-38,86,62],[-68,90,60],[-104,58,50],[-124,24,41],[-132,-6,41],[-132,-42,54],[-142,-78,68],[-156,-112,80],[-186,-130,84],[-222,-124,80]]},
 {id:'skytowers',name:'A Figure of Eight',place:'The Nest Towers',idea:'Once round each tower. The gryphlings are watching.',tip:'Lean early. The towers do not move.',
  start:{x:-238,z:-90,heading:95*deg},land:{x:-232,z:-24,r:7.4},lifts:[],path:[[-212,-94,88],[-190,-78,92],[-198,-48,92],[-180,-29,90],[-163,-46,91],[-182,-63,93],[-212,-53,95],[-244,-60,93],[-270,-38,86],[-262,-6,79]]},
 {id:'skyevening',name:'The Long Glide',place:'From the towers into the evening',idea:'Fold nothing, beat nothing. Only the wind and gold light.',tip:'Climb once, then let go. She can glide all the way.',late:true,
  start:{x:-178,z:-98,heading:112*deg},land:{x:112,z:-196,r:8},lifts:[{x:-104,z:-128,r:9,h:90,power:4}],path:[[-156,-107,80],[-128,-118,82],[-92,-114,82],[-52,-126,79],[-20,-130,76],[14,-152,71],[50,-166,65],[82,-184,58]]},
 {id:'skyherd',name:'With the Cloud Herd',place:'All three islands',idea:'Horses made of cloud. One place among them is free.',tip:'Stay in the ring that flies with them.',herd:true,
  start:{x:4,z:92,heading:180*deg},land:{x:34,z:58,r:8},lifts:[],path:[[24,40,72],[62,-20,76],[72,-90,76],[44,-140,80],[-14,-186,88],[-76,-168,90],[-120,-90,92],[-104,-30,88],[-86,20,82],[-70,40,78],[-30,30,74]]}
].map(c=>Object.freeze({...c,sky:true})));
export const skyCourseOf=id=>SKY_COURSES.find(c=>c.id===id)||null;
const X=OFFSET[0],Z=OFFSET[2],far=p=>({...p,x:p.x+X,z:p.z+Z});
/** the rings of a flight in the places of the game */
export function skyFlightOf(id,grade='easy'){
 const c=skyCourseOf(id),g=gradeOf(grade);if(!c)return null;
 return{id,grade,kind:'fly',sky:true,late:!!c.late,start:far(c.start),land:{...far(c.land),r:+(c.land.r*g.land).toFixed(1)},lifts:c.lifts.map(l=>({...far(l),y:0})),rings:(SKY_RINGS[id]?.[g.id]||[]).map(([x,y,z,yaw])=>({x:x+X,y,z:z+Z,yaw,r:g.r})),help:g.help,herd:!!c.herd};
}
