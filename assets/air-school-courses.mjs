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
  start:{x:-60,z:-4,heading:172*deg},land:{x:-85,z:18,r:8},lifts:[],path:[[-57,-28,8.5],[-68,-50,10],[-92,-52,11],[-108,-32,10],[-106,-6,8.5]]},
 {id:'reed',name:'Reed Water',place:'Loon Lake',idea:'Low over the reeds. Watch your shadow on the water.',tip:'The dark spot below shows how high you are.',
  start:{x:56,z:12,heading:-90*deg},land:{x:16,z:40,r:8},lifts:[{x:12,z:6,r:7,h:26,power:4}],path:[[36,12,7.5],[16,6,7.5],[2,20,9],[16,33,8.5],[40,28,7.5],[52,40,7.5]]},
 {id:'mill',name:'The Mill Round',place:'The windmill at Cottonwood',idea:'Once round the turning sails.',tip:'Lean early. She turns in a wide circle.',
  start:{x:70,z:-36,heading:20*deg},land:{x:62,z:-52,r:7},lifts:[{x:108,z:-30,r:7,h:34,power:5}],path:[[78,-14,10],[98,-19,14],[108,-38,18],[98,-60,18],[76,-64,16],[60,-46,14],[66,-24,11]]},
 {id:'river',name:'Along the River',place:'The river and the bridge',idea:'Stay low and follow the water under the willows.',tip:'Little beats. Do not climb too high.',
  start:{x:8,z:96,heading:-90*deg},land:{x:-2,z:162,r:7},lifts:[],path:[[-18,87,7.4],[-46,85,7.6],[-54,97,7.4],[-26,106,7.3],[0,120,7.4],[26,134,7.3],[54,148,7.6],[36,168,7.4]]},
 {id:'mare',name:'The White Mare',place:'The chalk hill',idea:'Ride the first warm winds and land on the hill.',tip:'Birds that circle show you a warm wind.',
  start:{x:-24,z:196,heading:0},land:{x:-54,z:188,r:6},lifts:[{x:-112,z:206,r:9,h:36,power:5},{x:-72,z:142,r:9,h:36,power:5}],path:[[-40,214,10],[-78,222,15],[-116,212,21],[-132,180,24],[-110,144,24],[-66,136,24],[-24,148,20],[-10,182,16]]},
 {id:'canyon',name:'Canyon Breath',place:'Coyote Canyon',idea:'Three warm winds and hardly a wing beat.',tip:'Circle in the seeds. They carry you up.',
  start:{x:-214,z:126,heading:-60*deg},land:{x:-235,z:212,r:7},lifts:[{x:-236,z:138,r:9,h:38,power:5.5},{x:-262,z:212,r:9,h:38,power:5.5},{x:-300,z:170,r:9,h:38,power:5.5}],path:[[-236,138,12],[-254,162,15],[-254,192,13],[-276,214,15],[-304,196,19],[-300,158,23],[-262,132,22],[-232,164,17]]},
 {id:'falls',name:'Falls Stair',place:'Hollowpeak Falls',idea:'Climb the stair of rings beside the falling water.',tip:'The spray blows upward. Let it lift you.',
  start:{x:-118,z:-212,heading:-60*deg},land:{x:-135,z:-213,r:7},lifts:[{x:-150,z:-220,r:9,h:38,power:5},{x:-170,z:-200,r:8,h:38,power:5},{x:-128,z:-196,r:8,h:38,power:5}],path:[[-138,-222,8],[-164,-218,13],[-178,-196,17],[-160,-176,21],[-132,-180,25],[-118,-204,29],[-142,-226,31],[-172,-206,25]]},
 {id:'herd',name:'With the Herd',place:'The whole valley',idea:'Seven friends fly ahead. Keep your place among them.',tip:'Stay in the ring that flies with them.',herd:true,
  start:{x:-10,z:30,heading:90*deg},land:{x:16,z:40,r:8},lifts:[{x:62,z:4,r:9,h:36,power:5},{x:-30,z:-52,r:9,h:36,power:5},{x:-46,z:58,r:9,h:36,power:5}],path:[[20,28,10],[56,8,16],[60,-34,22],[22,-62,26],[-30,-54,26],[-74,-16,24],[-60,44,24],[-22,74,22],[20,72,18]]}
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
