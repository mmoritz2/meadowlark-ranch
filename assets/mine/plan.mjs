/* The old mine under the north hills: where everything is. All places are counted in the mine's own metres, the door at
   (0,0), looking in along +z; OFFSET puts it far away from the valley, where nobody can ever ride by chance.
   This file does nothing by itself; the rock is baked from it by tools/mine/bake.mjs. */
export const OFFSET=Object.freeze([2600,0,-2600]);
/** the box the whole mine lies in: [x0, x1, z0, z1] */
export const BOX=Object.freeze([-23,83,-9,170]);
/** where a rider comes in, and the line at which the ride out begins */
export const COME=Object.freeze({x:0,z:-2.6,turn:0}),GO=-4.5;
/** the ways: [x, z, floor, half width, height] */
export const WAYS=Object.freeze({
 adit:[[0,-7,0,2.7,4.7],[0,8,0,2.7,4.7],[1,22,-.5,2.8,4.8],[5,34,-1.3,3.0,5.2],[11,46,-2.0,3.6,6.0]],
 crystals:[[24,60,-2.4,4.4,7.5],[44,66,-3.0,4.2,7.2],[60,78,-3.8,4.0,6.6],[67,95,-4.6,4.1,7.0],[64,112,-5.4,4.6,8.0],[56,124,-5.7,5,8.5]],
 drips:[[18,66,-2.4,4.4,7.5],[2,78,-3.2,4.0,7.0],[-9,94,-4.2,3.8,6.4],[-8,111,-5.0,4.0,6.8],[6,122,-5.5,4.6,7.6],[24,128,-5.7,5,8.5]]});
/** the rooms: ellipses with a dome */
export const ROOMS=Object.freeze({hall:{x:20,z:62,rx:18,rz:14.5,y:-2.4,h:12.5},cave:{x:42,z:140,rx:35,rz:25,y:-5.7,h:17}});
/** the lake in the cave: its bed, its island, its water */
export const LAKE=Object.freeze({x:43,z:143,rx:24,rz:14.5,deep:.62,level:-5.86,isle:{x:45,z:145,r:5.2,y:-5.45}});
/** light falls from the roof on to the island */
export const SHAFT=Object.freeze({x:45,z:145,r:2.1,top:22});
/** rock that stands from the ground to the roof: [x, z, thinnest radius] */
export const PILLARS=Object.freeze([[20,146,1.5],[66,136,1.7],[30,121.5,1.2],[59,160,1.6],[27.5,55,1.15]]);
/** the five singing stones round the lake, in the order of the day: dew, bees, short shadows, long grass, gold */
export const SINGERS=Object.freeze([
 {id:'dew',x:15,z:134,color:[.35,.75,1.0]},{id:'bees',x:28,z:157,color:[1.0,.72,.22]},{id:'short',x:52,z:161,color:[.95,.95,.86]},{id:'grass',x:70,z:146,color:[.42,1.0,.45]},{id:'gold',x:60,z:127,color:[1.0,.45,.22]}].map(Object.freeze));
/** lights that always burn: [x, height over the floor, z, r, g, b, strength] */
export const LIGHTS=Object.freeze([
 [0,3.4,-6.4,.62,.80,1.0,26],                                                             // the day at the door
 [1.9,2.7,9,1.0,.62,.28,7],[-1.2,2.8,20,1.0,.62,.28,7],[7.2,2.9,33,1.0,.62,.28,7.5],       // lanterns in the adit
 [30.0,.42,70.8,1.0,.62,.28,17],[22.6,.42,74.8,1.0,.62,.28,17],                         // two that stand on the ground before the painted wall
 [8,1.0,68,.25,.85,.95,14],[33,1.2,55,.30,.70,1.0,16],[10,1.1,54,.25,.9,.8,11],            // stones that glow, in the hall
 [40,.9,69,.35,.65,1.0,9],[51,1.0,68.5,.62,.42,1.0,9],[63.5,1.0,81,.40,.60,1.0,8],[63.6,.8,93,.70,.40,1.0,9],[70,1.2,99,.35,.75,1.0,8],[60.5,1,111,.5,.5,1.0,8],
 [5,.7,73.5,.25,.85,.75,5],[-5.5,.7,86.5,.25,.9,.7,5],[-11.5,.8,101,.22,.8,.8,5],[-4,.7,117,.25,.85,.75,5]].map(Object.freeze));
/** the painted wall of the hall, opposite the way in: five horses that run through a day, in the order of the song. `look` is where somebody looks who stands before it */
export const PAINTED=Object.freeze({x:28,y:.8,z:75.6,look:[.49,.8717],wide:14,high:5.25,deep:3.4});
/** thin things that stand on the floor of the mine and hold a rider off: [x, z, radius] */
export const POSTS=Object.freeze(LIGHTS.slice(4,6).map(([x,,z])=>Object.freeze([x,z,.10])));
/* ---- the floor ---- */
const soft=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
/** the nearest place on a way: {d: metres off its middle, y, r, h, t} */
export function onWay(way,x,z){let best=null,run=0;for(let i=1;i<way.length;i++){const a=way[i-1],b=way[i],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,k=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/l2)),d=Math.hypot(x-a[0]-dx*k,z-a[1]-dz*k),l=Math.sqrt(l2);if(!best||d<best.d)best={d,y:a[2]+(b[2]-a[2])*k,r:a[3]+(b[3]-a[3])*k,h:a[4]+(b[4]-a[4])*k,t:run+l*k};run+=l;}return best;}
export const inRoom=(r,x,z)=>Math.hypot((x-r.x)/r.rx,(z-r.z)/r.rz);
/** height of the bare floor: ways and rooms run into each other without a step; the lake is hollowed out of it, the island stands in it */
export function floorAt(x,z){
 let sum=0,all=0;const add=(y,off)=>{const w=1/(.02+Math.max(0,off)**3);sum+=y*w;all+=w;};
 for(const k in WAYS){const q=onWay(WAYS[k],x,z);add(q.y,q.d/q.r);}for(const k in ROOMS){const r=ROOMS[k];add(r.y,Math.max(0,inRoom(r,x,z)-.62)*2.4);}
 let y=sum/all;const l=Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz),i=Math.hypot(x-LAKE.isle.x,z-LAKE.isle.z);y+=(LAKE.level-LAKE.deep-y)*(1-soft(.72,1.04,l));return y+(LAKE.isle.y-y)*(1-soft(LAKE.isle.r-1.6,LAKE.isle.r+1.5,i));}
