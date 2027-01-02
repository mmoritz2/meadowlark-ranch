/* The Shadow Clock: five tall stones with an eye. In the evening the sun stands behind them, a spot of light walks through
   the shadow, and where it lies a slab sleeps in the grass. Here is only what can be reckoned: the sun, the spot, the pace of
   the evening, what has been found. Nothing here knows the page. */
import {HOB_GLADES} from '../old-maps/plan.mjs?v=1';
import {ROUND_GLADES} from '../hobs-round/places.mjs?v=old-homes-1';
import {FALLS_GLADES} from '../ribbon-falls/plan.mjs?v=1';
import {TALE_GLADES} from '../valley-tales/places2.mjs?v=1';
import {TALE_GLADES3} from '../valley-tales/places3.mjs?v=1';
import {GLADES as FAIR_GLADES} from '../fair/place.mjs?v=1';
import {BENCH_GLADES} from '../bench/plan.mjs?v=1';
import {FIREFLY_GLADES} from '../ride-days/firefly-place.mjs?v=1';
import {FAMILY_GLADES} from '../families/plan.mjs?v=1';
import {SKY_GLADES} from '../two-skies/plan.mjs?v=1';
import {PAGE_GLADES} from '../keepsake/plan.mjs?v=1';
import {KETTLE_GLADES} from '../kettle/plan.mjs?v=1';
import {ISLE_GLADES} from '../sky-isles/plan.mjs?v=sky-flights-1';
import {LAMP_GLADES} from '../moon-lamp/plan.mjs?v=1';
import {KILN_GLADES} from '../gold-bowl/plan.mjs?v=1';
import {POND_GLADES} from '../amber-pond.mjs?v=1';
import {GLADES as PARTY_GLADES} from '../party/plan.mjs?v=1';
const R=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/** the eye's height, its radius, and the slant it was bored on: the height of the sun when the light finds the slab */
export const EYE=4.6,EYE_R=.30,LIGHT_AT=.7845;
/** the ranch's own sun (ranch3d.html): height and compass point in radians */
export function sunAt(day){const e=(-12+66*(.5-.5*Math.cos(day*Math.PI*2)))*R,a=(35+day*310)*R;return {height:e,turn:a,x:Math.cos(e)*Math.sin(a),y:Math.sin(e),z:Math.cos(e)*Math.cos(a)};}
export const TILT=sunAt(LIGHT_AT).height,FACE=sunAt(LIGHT_AT).turn;
/** where the light through an eye touches the ground: the ground is asked again until both agree */
export function spotOf(stone,ground,day=LIGHT_AT){const s=sunAt(day);if(s.height<.03)return null;const y=ground(stone.x,stone.z)+EYE;let t=EYE/s.y,x,z;for(let i=0;i<12;i++){x=stone.x-s.x*t;z=stone.z-s.z*t;t=(y-ground(x,z))/s.y;}return {x:stone.x-s.x*t,z:stone.z-s.z*t,away:t*Math.cos(s.height)};}

/* ---- the five stones, in the order in which one leads to the next ---- all of them where a new rider may go ---- */
export const STONES=Object.freeze([
 {id:'west', x:-150, z:-20,  far:34,shape:'tall-a',flip:false,rock:'grey', hour:'dew',   name:'The stone on the west hill',    land:'Kestrel Basin',     hint:'Look west from the ranch, when the sun goes down.',clear:'It stands on the hill behind the big pasture, west of the ranch.'},
 {id:'tower',x:281,  z:-34,  far:19.3,shape:'tall-b',flip:false,rock:'grey', hour:'bees',  name:'The stone by the water tower',  land:'Kestrel Basin',     hint:'Where water stands on four tall legs.',            clear:'The old water tower stands far to the east, past the barley fields.'},
 {id:'ring', x:-61,  z:279,  far:17.5,shape:'tall-a',flip:true, rock:'dark', hour:'short', name:'The stone before the Sisters',  land:'Kestrel Basin',     hint:'Nine sisters keep a ring. I look at them all day.', clear:'The Nine Sisters are south of the river. The stone stands on their side of the hill, nearer home.'},
 {id:'arch', x:-355, z:260,  far:22.2,shape:'tall-b',flip:true, rock:'red',  hour:'grass', name:'The stone by the arch',         land:'Ochre Reach',       hint:'Red land. A gate that nobody built.',              clear:'In Ochre Reach, far to the south-west, a rock has a hole big enough to ride through.'},
 {id:'snow', x:-281, z:-247, far:18.5,shape:'tall-a',flip:false,rock:'snow', hour:'gold',  name:'The stone in the white wood',   land:'Frostpine Tundra',  hint:'White ground, black trees. A tower that watches for fire.',clear:'In Frostpine Tundra, north-west of the ranch. The watchtower is a good place to look out from.'}
].map(Object.freeze));
export const stoneOf=id=>STONES.find(s=>s.id===id)||null;
/** the hours of the old clock: the time of day at which the pin's shadow really points at each */
export const HOURS=Object.freeze([
 {id:'dew',  day:.22,name:'The Hour of Dew',          words:'The grass is wet and the horses steam a little.'},
 {id:'bees', day:.36,name:'The Hour of Bees',         words:'The clover hums.'},
 {id:'short',day:.50,name:'The Hour of Short Shadows',words:'Everybody stands on their own shadow.'},
 {id:'grass',day:.64,name:'The Hour of Long Grass',   words:'The wind goes through it like a hand.'},
 {id:'gold', day:.78,name:'The Hour of Gold',         words:'This is the light the old ones built for.'}
].map(Object.freeze));
export const hourOf=id=>HOURS.find(h=>h.id===id)||null;
/** the hollows on the table: [x, z, radius, depth]; the sixth has no mark and lies where no shadow ever falls */
export const RING=1.14,HOLLOWS=Object.freeze([...HOURS.map(h=>{const a=sunAt(h.day).turn+Math.PI;return [+(Math.sin(a)*RING).toFixed(4),+(Math.cos(a)*RING).toFixed(4),.17,.045];}),[+(Math.sin(sunAt(.5).turn)*RING).toFixed(4),+(Math.cos(sunAt(.5).turn)*RING).toFixed(4),.12,.11]]);
/** ground that stays free of trees and tall grass: a little towards the sun, and from the stone to its slab */
export const SHADOW_TRACKS=STONES.map(s=>{const f=s.id==='arch'?6:20,d=s.far+3.5,a=FACE;return [[+(s.x+Math.sin(a)*f).toFixed(1),+(s.z+Math.cos(a)*f).toFixed(1)],[+(s.x-Math.sin(a)*d).toFixed(1),+(s.z-Math.cos(a)*d).toFixed(1)]];});

/** the meadow behind Loon Lake where the old clock stands, and other places near by should something be built there */
export const HOME=Object.freeze([[66,14],[72,11],[67,21],[76,17],[63,8]]);
/** Glades: no tree and no boulder stands between the evening sun and an eye, nor in the shadow. Grass and flowers stay.
    Round places in a row, for assets/make-room.mjs: `trees` = only trees and rocks step aside there. */
export const GLADES=Object.freeze([...STONES.flatMap(s=>{const l=[];for(let a=s.id==='arch'?-8:-28;a<s.far+3;a+=5)l.push({x:+(s.x-Math.sin(FACE)*a).toFixed(1),z:+(s.z-Math.cos(FACE)*a).toFixed(1),r:a>s.far-8?4.6:6,trees:true});return l;}),{x:69,z:14,r:13,trees:true},/* the hill with the round stone (features/old-mine.js) */{x:-104,z:-363,r:15,trees:true},{x:-88,z:-361,r:8,trees:true},...HOB_GLADES,...ROUND_GLADES,...FALLS_GLADES,...TALE_GLADES,...FAIR_GLADES,...TALE_GLADES3,...FIREFLY_GLADES,...FAMILY_GLADES,...SKY_GLADES,...PAGE_GLADES,...KETTLE_GLADES,...ISLE_GLADES,...LAMP_GLADES,...POND_GLADES,...KILN_GLADES,...BENCH_GLADES,...PARTY_GLADES].map(Object.freeze));
export const inGlade=(x,z)=>GLADES.some(g=>Math.hypot(x-g.x,z-g.z)<g.r);

/* ---- the evening ---- */
/** How far the spot of light still is from its slab, in metres: less than nothing before it arrives, more when it has gone by. */
export function wayOf(stone,mark,ground,day){const d=day-LIGHT_AT;if(d<-.11||d>.06)return d<0?-99:99;const p=spotOf(stone,ground,day);return p?Math.hypot(p.x-mark.x,p.z-mark.z)*(d<0?-1:1):99;}
export const ON=1.5,REST_AT=-2.9;
/** does the light lie on the slab? */
export const lit=way=>Math.abs(way)<=ON;
/** how strong the light through the eye is seen: it comes, stays and goes */
export const glow=day=>{const d=day-LIGHT_AT;return d<0?clamp(1+(d+.012)/.040,0,1):clamp(1-(d-.012)/.022,0,1);};
/** Near a stone the evening takes its time, so that the light wanders over the slab for most of a minute. `run` is how fast it
    would go by itself (metres a second); what comes back is how fast the day may go on, 1 = as always. */
export function pace(way,run){const a=Math.abs(way);if(a>14||!(run>.01))return 1;const may=.062+.10*Math.max(0,a-1.3)*(way>0?3:1);return Math.min(1,may/run);}
/** the time of day just before the light arrives: here a rest ends */
export function restDay(stone,mark,ground){let a=LIGHT_AT-.06,b=LIGHT_AT;for(let i=0;i<30;i++){const m=(a+b)/2;if(wayOf(stone,mark,ground,m)<REST_AT)a=m;else b=m;}return b;}
/** resting: how much of a day until then (it never turns back); 0 when the light is there already */
export function toEvening(day,rested){if(day>=rested-.0005&&day<=LIGHT_AT+(LIGHT_AT-rested)*.35)return 0;const d=rested-day;return d>0?d:d+1;}
/** the step of one moment of resting: off gently, then quickly, and gently in at the end */
export const restStep=(left,gone,dt)=>Math.min(left,dt*Math.min(.085,.006+gone*1.1,.004+left*1.1));
/** which hour is it by the old clock? the one whose place the shadow is nearest to; none at night */
export function hourNow(day){if(sunAt(day).height<.02)return null;let best=HOURS[0];for(const h of HOURS)if(Math.abs(h.day-day)<Math.abs(best.day-day))best=h;return best;}
export function toHour(day,want){const d=((want-day)%1+1)%1;return d<.004||d>.996?0:d;}

/* ---- what has been found ---- */
export const NEAR=2.5,GIFT={c:150,g:2},LAST={c:1000,g:15};
/** a tidy record: which slab woke and which picture it showed, whose clearer hint was asked for, whether the clock was seen and is whole */
export function clean(r){const o={found:{},ask:{}};if(!r||typeof r!=='object')return o;for(const s of STONES){const v=r.found?.[s.id];if(v===1||v==='home'||stoneOf(v)&&v!==s.id)o.found[s.id]=v;if(r.ask?.[s.id])o.ask[s.id]=1;}if(r.seen)o.seen=1;if(r.whole&&STONES.every(s=>o.found[s.id]))o.whole=1;return o;}
export const count=r=>STONES.filter(s=>r.found[s.id]).length;
/** the stone the riddle points at now: the first one that still sleeps, or null */
export const nextOf=r=>STONES.find(s=>!r.found[s.id])||null;
/** a slab wakes. What it shows is the next stone that still sleeps, or the way home. */
export function wake(r,id){r=clean(r);if(!stoneOf(id)||r.found[id])return {rec:r,fresh:false,shows:r.found[id]||null};r.found[id]=1;const next=nextOf(r);r.found[id]=next?next.id:'home';return {rec:r,fresh:true,shows:r.found[id],last:!next};}
export function finish(r){r=clean(r);if(r.whole||count(r)<STONES.length)return {rec:r,fresh:false};r.whole=1;return {rec:r,fresh:true};}
