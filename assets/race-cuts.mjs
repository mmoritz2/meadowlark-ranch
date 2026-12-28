/* Short cuts in the races. On every course one corner may be left out by whoever dares: a fence, or two in a row, stands
   across the direct way, and over it the gate at the corner counts as ridden. It saves a corner and it costs something: the
   fence stands higher than the others, a knock takes a second and a half, a refusal more than the corner was worth.
   Only places and sums live here; assets/features/race-cuts.js puts the fences and the signpost up and counts the jump.
   A route's gates are written down in ranch3d.html (RACE_ROUTES) and horse-roster.js (Loon Lake); `skip` is the gate left out,
   counted from nought in the route's own direction, `round` the gates before, at and after it: a test compares them. */
export const CUTS=Object.freeze({
 rr:{skip:3,round:[[56,126],[90,120],[96,76]],fences:[[76,101,'brush']]},
 r1:{skip:2,round:[[45,95],[88,98],[99,25]],fences:[[66,87,'trunk'],[82,72,'rails']]},
 pp:{skip:4,round:[[-70,-38],[-42,-34],[-40,2]],fences:[[-49,-21,'bales']]},
 bd:{skip:3,round:[[-262,280],[-305,255],[-300,212]],fences:[[-281,246,'barrels']]},
 wt:{skip:3,round:[[-195,-118],[-238,-165],[-208,-192]],fences:[[-223,-159,'woodpile']]},
 ll:{skip:2,round:[[22,26],[23,50],[2,58]],fences:[[12,42,'ditch']]}
});
export const FENCE_WORDS=Object.freeze({brush:'the high hedge',trunk:'the fallen tree',rails:'the rails',bales:'the hay bales',barrels:'the barrels',woodpile:'the woodpile',ditch:'the ditch'});
export const KNOCK=1.5,HIGHER=1.1;                                                // seconds for a knock; how much higher than the course's other fences
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),dir=(a,b)=>{const l=far(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
/** The lines of all short cuts, to be mown and kept free of trees like the courses themselves. */
export const CUT_TRACKS=Object.freeze(Object.values(CUTS).map(c=>[c.round[0],...c.fences.map(f=>[f[0],f[1]]),c.round[2]]));
/** The short cut of a race the way it is ridden (rev: the route from its end), or null. `skip` counts in that direction too. */
export function cutOf(route,rev=false,gates=0){
 const c=CUTS[route];if(!c)return null;
 const turn=l=>rev?[...l].reverse():l,round=turn(c.round),fences=turn(c.fences),pts=[round[0],...fences.map(f=>[f[0],f[1]]),round[2]],skip=rev?gates-1-c.skip:c.skip;
 if(skip<1||gates&&skip>gates-2)return null;
 const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+far(pts[i-1],pts[i]));
 const legs=far(round[0],round[1])+far(round[1],round[2]),length=cum.at(-1);
 // a fence stands square to the middle between the way in and the way out
 const list=fences.map(([x,z,kind],i)=>{const a=dir(pts[i],pts[i+1]),b=dir(pts[i+1],pts[i+2]);return {x,z,kind,rotY:Math.atan2(a[0]+b[0],a[1]+b[1]),at:cum[i+1]};});
 const out=dir(round[0],round[1]),cut=dir(round[0],pts[1]),side=Math.sign(out[1]*cut[0]-out[0]*cut[1])||1;      // +1: it goes off to the rider's left (+x when riding along +z)
 // the signpost stands where the two ways part, between them, with a horse's room to both; where they part too slowly for that,
 // it stands on the far side of the short cut
 const half=Math.acos(Math.max(-1,Math.min(1,out[0]*cut[0]+out[1]*cut[1])))/2,mid=dir([0,0],[out[0]+cut[0],out[1]+cut[1]]),d=Math.max(8,2.7/Math.max(.05,Math.sin(half)));
 const post=d<=15?{x:round[0][0]+mid[0]*d,z:round[0][1]+mid[1]*d,rotY:Math.atan2(mid[0],mid[1])}:{x:round[0][0]+cut[0]*13+cut[1]*side*2.7,z:round[0][1]+cut[1]*13-cut[0]*side*2.7,rotY:Math.atan2(cut[0],cut[1])};
 return {route,skip,from:skip-1,to:skip+1,pts,cum,length,legs,saves:legs-length,fences:list,over:list.map(f=>FENCE_WORDS[f.kind]).join(' and '),side,sign:post};
}
/** The place `m` metres along the short cut. */
export function along(cut,m){
 const {pts,cum}=cut;let i=0;while(i<pts.length-2&&cum[i+1]<m)i++;const f=(m-cum[i])/(cum[i+1]-cum[i]);
 return [pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f];
}
/** Where on the short cut somebody is: [metres along it, metres beside it]. */
export function nearest(cut,x,z){
 let best=[0,1e9];for(let i=1;i<cut.pts.length;i++){const a=cut.pts[i-1],b=cut.pts[i],l=cut.cum[i]-cut.cum[i-1],t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l))),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<best[1])best=[cut.cum[i-1]+l*t,d];}
 return best;
}
/** Clear or not. `age`: seconds since the take-off at the moment of the crossing; a horse that jumps well (0–10) forgives more. */
export function clears(age,jump=3){const give=Math.max(0,Math.min(1,(jump-2)/8))*.14;return age>=.46-give&&age<=1.02+give;}
/** Who of the field takes the short cut: always one, so that everybody sees it done, now and then two; the bold ones first. */
export function daring(rows,luck){
 const list=rows.map((r,i)=>({i,k:luck(r.name)+(r.temper==='front'?-.35:r.temper==='corner'?-.25:r.temper==='late'?.1:0)})).sort((a,b)=>a.k-b.k);
 return new Set(list.slice(0,rows.length>2&&list[1].k<.12?2:1).map(o=>o.i));
}
/** The riders' line through a race with the short cut in it: `raw` is the line of the course by its own metres. Between the two
    gates the shorter way is stretched over the same metres, so that places and times still count alike. */
export function cutLine(cut,raw,cum){
 const a=cum[cut.from],b=cum[cut.to],k=(b-a)/cut.length;
 return {a,b,k,side:cut.side,at:cut.fences.map(f=>a+f.at*k),raw:s=>s<=a||s>=b?raw(s):along(cut,(s-a)/k)};
}
