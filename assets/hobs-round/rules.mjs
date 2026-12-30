/* Hob's round: what counts, what is kept and what it brings. The sixty small things and their ten houses are in houses.mjs, where they lie in places.mjs.
   Nothing here touches the scene. The round only ever gives: whatever has been found stays found, and nothing has to be done by a certain day. */
import {HOUSES,THINGS} from './houses.mjs?v=1';
/** hiding places that are on no map. Each is opened with one Brass Key and pays once; `ask` is the line in the back of Hob's notebook */
export const CHESTS=Object.freeze([
 {id:'falls',tier:3,ask:'Behind the water, where nobody can hear you say thank you.'},
 {id:'arch',tier:3,ask:'The red gate has two feet. I like the left one better.'},
 {id:'sisters',tier:3,ask:'Nine never move. One of them is hiding something behind her back.'},
 {id:'chalk',tier:2,ask:'A white horse cannot see its own tail. So I put it there.'},
 {id:'oak',tier:2,ask:'Lightning never strikes twice. That is why I sleep there, and why this is there.'},
 {id:'mill',tier:2,ask:'Four arms, and it never carried a letter for me. Look where its shadow lies at noon.'},
 {id:'tower',tier:2,ask:'It has water in its belly and stands on four legs. Pipit thinks it is a cow.'},
 {id:'ruin',tier:3,ask:'The stairs of the broken tower go up to nothing. So look under them.'},
 {id:'ford',tier:1,ask:'Where the river lets a horse through with dry knees, on the side that you came from.'},
 {id:'station',tier:3,ask:'A house for people who wait. It is where the last carriage would have stopped.'},
 {id:'spurs',tier:2,ask:'Blue flowers in the west, so many that you lose your boots. Lose them in the middle.'},
 {id:'minehead',tier:3,ask:'They stopped digging there. I did not.'},
 {id:'edge',tier:2,ask:'Ride up until there is no more up, in the south. Then take one step back, please.'},
 {id:'mesa',tier:3,ask:'The table where giants would have dinner. Someone has pushed something under it.'},
 {id:'amber',tier:2,ask:'In the wood that burns every autumn without getting warm, by the tree that fell asleep.'},
 {id:'reeds',tier:2,ask:'Where the ground cannot decide whether it is a lake. Follow the frogs.'},
 {id:'pinetop',tier:2,ask:'The pines stand so close that it is always evening. There is one round place where it is not.'},
 {id:'harrier',tier:2,ask:'Far in the south a big bird circles over the same hill all day. It is not the bird’s.'},
 {id:'lake',tier:1,ask:'You can see it from the end of the jetty, if you turn round.'},
 {id:'hedge',tier:1,ask:'Halfway from the ranch to the village, on the side where the carts do not go.'},
 {id:'barley',tier:2,ask:'In the gold sea there is an island of stones that the farmers were too tired to carry away.'},
 {id:'bank',tier:1,ask:'Under the willows, a good stone’s throw below the bridge. I have a bad arm.'},
 {id:'white',tier:3,ask:'North of everything, where Pipit’s ears turned white. Three small firs in a row.'},
 {id:'dry',tier:3,ask:'A river without water. It has had time to think, and so should you, at the second bend.'},
]);
/** ten places to sit down. Whoever has rested has a fresh horse for a while */
export const RESTS=Object.freeze([
 ['ferry','By the river'],['mill','Over the fields'],['school','On the village road'],['smithy','Above the village'],['doctor','At the edge of the pines'],
 ['shepherd','On the south hill'],['baker','By the old arena'],['station','In the snow'],['painter','Facing the red arch'],['post','At home'],
].map(([house,name])=>Object.freeze({id:house,house,name})));
export const FRESH=600,REACH=2.6,GLINT=30;                 // a rested horse stays fresh for ten minutes; metres to pick a thing up, metres from which it can be seen
const PAY={thing:{c:25},house:{c:300,g:3,k:1},all:{c:2500,g:25},chest:{1:{c:150,g:2,dust:4},2:{c:300,g:3,dust:8},3:{c:500,g:5,dust:12}}};
const T=new Map(THINGS.map(t=>[t.id,t])),C=new Map(CHESTS.map(c=>[c.id,c])),R=new Set(RESTS.map(r=>r.id)),marks=(o,has)=>{const r={};if(o&&typeof o==='object')for(const k of Object.keys(o))if(has(k)&&o[k])r[k]=1;return r;};
/** f: things found, c: chests opened, p: places rested at, all: the last present has been given */
export const clean=r=>({f:marks(r?.f,k=>T.has(k)),c:marks(r?.c,k=>C.has(k)),p:marks(r?.p,k=>R.has(k)),all:r?.all?1:0});
export const foundIn=(r,house)=>THINGS.filter(t=>t.house===house&&clean(r).f[t.id]);
export const wholeHouses=r=>{const f=clean(r).f;return HOUSES.filter(h=>THINGS.every(t=>t.house!==h.id||f[t.id])).map(h=>h.id);};
/** picks a thing up. Gives what it brings, once: {fresh, thing, n, of, house (when it is whole now), all, pay:[…]} */
export function find(r,id){const rec=clean(r),t=T.get(id);if(!t||rec.f[id])return {rec,fresh:false,pay:[]};rec.f[id]=1;const n=foundIn(rec,t.house).length,whole=n===6,all=whole&&!rec.all&&wholeHouses(rec).length===HOUSES.length;if(all)rec.all=1;
 return {rec,fresh:true,thing:t,n,of:6,house:whole?HOUSES.find(h=>h.id===t.house):null,all,pay:[PAY.thing,...(whole?[PAY.house]:[]),...(all?[PAY.all]:[])]};}
/** opens a hidden chest, if there is a key for it */
export function unlock(r,id,keys){const rec=clean(r),c=C.get(id);if(!c||rec.c[id])return {rec,fresh:false,why:'open'};if(!(keys>0))return {rec,fresh:false,why:'key'};rec.c[id]=1;return {rec,fresh:true,chest:c,n:Object.keys(rec.c).length,pay:PAY.chest[c.tier]};}
export function rest(r,id){const rec=clean(r);if(!R.has(id))return {rec,fresh:false};const fresh=!rec.p[id];rec.p[id]=1;return {rec,fresh,n:Object.keys(rec.p).length,pay:fresh?{c:60,g:1}:null};}
/** the lines at the back of the notebook that can be read already: four at first, two more for every house whose story is whole */
export const hints=r=>{const rec=clean(r),n=Math.min(CHESTS.length,4+2*wholeHouses(rec).length);return CHESTS.map((c,i)=>({...c,open:!!rec.c[c.id],known:i<n||!!rec.c[c.id]}));};
export const total=r=>{const x=clean(r);return {things:Object.keys(x.f).length,chests:Object.keys(x.c).length,rests:Object.keys(x.p).length,houses:wholeHouses(x).length};};
