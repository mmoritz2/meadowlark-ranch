/* The eight flights of the flying school, over the real places of our own land.
 *
 * `path` is the line of a flight as somebody who knows the valley would draw it: [x, z, metres above the ground or the
 * water]. tools/air-school/plan.mjs lays the rings on that line for the three grades, lifts each one clear of every
 * tree, roof, rock and wall, and writes the finished places to assets/air-school/rings.mjs. */
import {RINGS} from './air-school/rings.mjs?v=air-school-1';
import {GRADES,gradeOf} from './air-school-rules.mjs?v=air-school-1';
const deg=Math.PI/180;
export const COURSES=Object.freeze([
 {id:'meadow',name:'Low Meadow',place:'The pasture',idea:'Five wide rings and one landing.',tip:'Hold Wings to climb. Let go and she glides.',
  start:{x:-28,z:30,heading:-90*deg},land:{x:-51,z:43,r:8},lifts:[],path:[[-54,30,8.5],[-80,33,10],[-102,51,11],[-86,69,10],[-62,68,8.5]]},
 {id:'reed',name:'Reed Water',place:'Loon Lake',idea:'Low over the reeds. Watch your shadow on the water.',tip:'The dark spot below shows how high you are.',
  start:{x:2,z:44,heading:100*deg},land:{x:10,z:46,r:8},lifts:[{x:44,z:10,r:7,h:26,power:4}],path:[[24,40,7.5],[42,32,8],[44,15,9],[28,6,8.5],[8,10,7.5],[-3,27,7.5]]},
 {id:'mill',name:'The Mill Round',place:'The windmill at Cottonwood',idea:'Once round the turning sails.',tip:'Lean early. She turns in a wide circle.',
  start:{x:70,z:-36,heading:20*deg},land:{x:97,z:-4,r:7},lifts:[{x:108,z:-30,r:7,h:34,power:5}],path:[[78,-14,10],[98,-19,14],[108,-38,14],[98,-60,18],[76,-64,16],[60,-46,14],[66,-24,11]]},
 {id:'river',name:'Along the River',place:'The river and the bridge',idea:'Stay low and follow the water under the willows.',tip:'Little beats. Do not climb too high.',
  start:{x:-36,z:91,heading:52*deg},land:{x:51,z:120,r:7.4},lifts:[],path:[[-15,108,7.4],[4,121,7.6],[24,131,7.3],[44,142,7.3],[66,152,7.4],[86,157,7.6],[94,143,8],[80,128,7.6]]},
 {id:'mare',name:'The White Mare',place:'The chalk hill',idea:'Ride the first warm winds and land on the hill.',tip:'Birds that circle show you a warm wind.',
  start:{x:-24,z:196,heading:0},land:{x:-68,z:174,r:7.4},lifts:[{x:-112,z:206,r:9,h:36,power:5},{x:-72,z:142,r:9,h:36,power:5}],path:[[-40,214,10],[-78,222,15],[-116,212,21],[-132,180,24],[-110,144,24],[-66,136,24],[-24,148,20],[-10,182,16]]},
 {id:'canyon',name:'Canyon Breath',place:'Coyote Canyon',idea:'Three warm winds and hardly a wing beat.',tip:'Circle in the seeds. They carry you up.',
  start:{x:-214,z:126,heading:-60*deg},land:{x:-238,z:223,r:7},lifts:[{x:-236,z:138,r:9,h:38,power:5.5},{x:-262,z:212,r:9,h:38,power:5.5},{x:-300,z:170,r:9,h:38,power:5.5}],path:[[-236,138,12],[-253,162,14],[-254,192,13],[-276,214,15],[-304,196,19],[-302,158,28],[-268,130,24],[-248,164,19.5]]},
 {id:'falls',name:'Falls Stair',place:'Hollowpeak Falls',idea:'Climb the stair of rings beside the falling water.',tip:'The spray blows upward. Let it lift you.',
  start:{x:-118,z:-212,heading:-60*deg},land:{x:-138,z:-178,r:7},lifts:[{x:-153,z:-205,r:8,h:38,power:5},{x:-172,z:-174,r:8,h:38,power:5},{x:-122,z:-186,r:8,h:38,power:5}],path:[[-140,-208,11],[-165,-201,18.5],[-180,-184,20],[-162,-167,23],[-136,-173,25],[-120,-198,31],[-140,-225,32],[-170,-214,25]]},
 {id:'herd',name:'With the Herd',place:'The whole valley',idea:'Seven friends fly ahead. Keep your place among them.',tip:'Stay in the ring that flies with them.',herd:true,
  start:{x:-10,z:30,heading:90*deg},land:{x:16,z:40,r:8},lifts:[{x:62,z:4,r:9,h:36,power:5},{x:-30,z:-52,r:9,h:36,power:5},{x:-46,z:58,r:9,h:36,power:5}],path:[[20,28,20],[54,2,28],[60,-34,29],[22,-62,30],[-30,-54,30],[-74,-16,28],[-60,44,28],[-22,74,28],[20,68,29]]}
].map(c=>Object.freeze(c)));
export const courseOf=id=>COURSES.find(c=>c.id===id)||null;
/* The rings of one flight in one grade, ready to fly. */
export function ringsOf(id,grade='easy'){
 const row=RINGS[id]?.[grade];if(!row)return[];const r=gradeOf(grade).r;
 return row.map(([x,y,z,yaw])=>({x,y,z,yaw,r}));
}
export const landOf=(land,g)=>({...land,r:+(land.r*g.land).toFixed(1)});          // a little wider for beginners
export const flightOf=(id,grade='easy')=>{const c=courseOf(id);return c?{id,grade,kind:'fly',start:c.start,land:landOf(c.land,gradeOf(grade)),lifts:c.lifts,rings:ringsOf(id,grade),help:gradeOf(grade).help,herd:!!c.herd}:null;};
export {GRADES};
