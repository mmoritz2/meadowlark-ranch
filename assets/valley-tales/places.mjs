/* The places of the valley tales in the land. The woods grow anew at every start, so whatever a tale needs is kept
   here: one tree that always stands behind Barleyfold's north gate, and open ground where people walk and are seen. */
const OPEN=[[[236,-177],[228,-171],6],[[228,-171],[223,-146],6.5],[[212,-137],[227,-140],7],[[221,-144],[221,-137],10],[[222,-138],[225.4,-126],7.5],[[225.9,-124.5],[225.9,-124.5],9.5],[[226,-87],[246,-87],17.5]];
export const TREE=Object.freeze({x:225.88931136071582,z:-124.51468956630082,s:1.167564409552142,r:1.9949391078270529});
/* Kip's riding place behind the breeding barn: a mown oval in the tall grass, up on the small fence's side and down on the
   wall's. `at(u)` is a place on it, u metres from where the run-in to the small fence begins. */
export const RING=Object.freeze({west:226,east:246,south:-80,north:-95,small:Object.freeze({x:226,z:-87,h:Math.PI}),wall:Object.freeze({x:246,z:-87,h:0})});
const LEG=RING.south-RING.north,R=(RING.east-RING.west)/2,BEND=Math.PI*R,MID=(RING.west+RING.east)/2;export const ROUND=2*(LEG+BEND);
export function at(u){
 u=((u%ROUND)+ROUND)%ROUND;if(u<LEG)return {x:RING.west,z:RING.south-u,h:Math.PI};u-=LEG;
 if(u<BEND){const a=u/R;return {x:MID-Math.cos(a)*R,z:RING.north-Math.sin(a)*R,h:Math.PI-a};}u-=BEND;
 if(u<LEG)return {x:RING.east,z:RING.north+u,h:0};u-=LEG;const a=u/R;return {x:MID+Math.cos(a)*R,z:RING.south+Math.sin(a)*R,h:-a};
}
/** The same as corners, for whoever mows it (course-clear.js). */
export const TRACK=Object.freeze(Array.from({length:49},(_,i)=>{const p=at(i/48*ROUND);return Object.freeze([+p.x.toFixed(2),+p.z.toFixed(2)]);}));
const far=(a,b,x,z)=>{const u=b[0]-a[0],v=b[1]-a[1],l=u*u+v*v,q=l?Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/l)):0;return Math.hypot(x-a[0]-u*q,z-a[1]-v*q);};
export const gateGlade=(x,z,pad=0)=>OPEN.some(([a,b,r])=>far(a,b,x,z)<r+pad);
/** After the woods are drawn by lot: the glade is cleared, and the tree of the tale is planted. */
export function plantTaleTree(plants,colliders){
 let gone=0;for(const name of ['oak','birch','blossom','pine','snowpine','bush','flowerbush','boulder','stump']){const list=plants[name]||[];for(let i=list.length-1;i>=0;i--){const p=list[i];if(!gateGlade(p.x,p.z,name==='bush'||name==='flowerbush'||name==='stump'?-.5:1))continue;const c=colliders.findIndex(c=>c===p.col||c.x===p.x&&c.z===p.z);if(c>=0)colliders.splice(c,1);list.splice(i,1);gone++;}}
 const col={x:TREE.x,z:TREE.z,r:.8,height:TREE.s*6.2};colliders.push(col);plants.oak.push({...TREE,col});return gone;
}
