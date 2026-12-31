/* The mill pond of Amberwood: where it lies, how deep it is and what floats on it. Numbers only, no pictures (assets/amber-pond-art.js).
   The pond used to look for a free place at every start and often ended up round the mill, which then stood in the middle of the water.
   Now both have their place: the mill on the north-east bank with its loading deck over the water, and the trees keep off (POND_GLADES).
   Two races lead round it (assets/course-plans.mjs): the Red Maple Ramble along the west bank and Acorn Alley past the south end.
   Everything is told from the mill: x to its right, z out of its front door; `out` and `back` go to the land and return. */
export const MILL=Object.freeze({x:299.293,z:-276.665,yaw:-.635398});
const c=Math.cos(MILL.yaw),s=Math.sin(MILL.yaw);
export const out=(x,z)=>[MILL.x+x*c+z*s,MILL.z-x*s+z*c];
export const back=(x,z)=>{x-=MILL.x;z-=MILL.z;return [x*c-z*s,x*s+z*c];};
/** height of the water, a hand's breadth under the lowest ground beside it */
export const LEVEL=-1.15;
/* the shore, once round */
const SHORE=[[-3.2,.9],[0,.7],[2.7,1.0],[4.1,3.7],[6.2,6.5],[8.6,9.9],[9.0,14],[7.2,17.8],[3.2,20.0],[-1.6,20.5],[-6.4,19.2],[-9.6,16.2],[-11.2,12.2],[-11.0,8],[-9.9,4.6],[-9.2,1.6],[-7.6,-.6],[-5.2,-.8]];
/* what the ring looks like between those places */
export const RING=(()=>{const l=[],n=SHORE.length,at=(i,k)=>SHORE[(i+n)%n][k];for(let i=0;i<n;i++)for(let j=0;j<8;j++){const t=j/8,p=k=>.5*(2*at(i,k)+(at(i+1,k)-at(i-1,k))*t+(2*at(i-1,k)-5*at(i,k)+4*at(i+1,k)-at(i+2,k))*t*t+(3*at(i,k)-at(i-1,k)-3*at(i+1,k)+at(i+2,k))*t*t*t);l.push(Object.freeze([p(0),p(1)]));}return Object.freeze(l);})();
export const MIDDLE=Object.freeze([-1.1,11.2]);
const FAR=22;
/** how far from the shore, in metres: less than nothing in the water, more on the land; x and z as in the mill's own count */
export function shoreAt(x,z){if(Math.hypot(x-MIDDLE[0],z-MIDDLE[1])>FAR)return 99;let d=1e9,inside=false;for(let i=0,j=RING.length-1;i<RING.length;j=i++){const a=RING[j],b=RING[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));if((a[1]>z)!==(b[1]>z)&&x<dx*(z-a[1])/(dz||1e-9)+a[0])inside=!inside;}return inside?-d:d;}
/** the same for a place in the land */
export const shore=(x,z)=>shoreAt(...back(x,z));
const soft=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
/** the ground when the pond is dug: a flat shelf, then deeper, and a low bank that keeps the water in */
export function dug(x,z,old){const d=shore(x,z);if(d>=4.6)return old;
 const bed=LEVEL-.10-.62*soft(.1,2.4,-d)-.46*soft(2.2,5.2,-d),bank=Math.max(old,LEVEL+.30),near=LEVEL-.10+(bank-LEVEL+.10)*soft(-.2,1.7,d);
 return d<=0?bed:near+(old-near)*soft(1.5,4.6,d);}
/** the water wheel stands in the pond by the front corner; `top` = how high its axle is over the water */
export const WHEEL=Object.freeze({x:-5.95,z:3.05,top:2.16,r:2.59});
/** trunks that wait for the saw, one of them on top of the others: [x, z, length, half its thickness, turned by, how deep] */
export const RAFT=Object.freeze([[-1.9,7.0,5.6,.27,.06],[-1.7,7.62,5.0,.29,.03],[-2.1,8.26,5.8,.26,.08],[-1.6,8.88,4.7,.30,.05],[-2.3,9.5,5.2,.25,.10],[-1.8,7.32,4.6,.24,.05,-.44],[4.4,12.6,5.4,.28,1.1],[-6.6,14.2,4.6,.27,-.5],[1.2,16.4,6.0,.26,.35]].map(Object.freeze));
/** the chain of short trunks that keeps them together, from the bank on the right to a post by the wheel */
export const BOOM=(()=>{const way=[[4.9,6.2],[3.4,9.4],[.7,11.5],[-2.6,11.9],[-5.2,10.2],[-6.0,7.2]],l=[],n=way.length,len=[];let all=0;for(let i=1;i<n;i++)all+=len[i]=Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]);const at=q=>{for(let i=1;i<n;i++){if(q<=len[i]||i===n-1){const t=q/len[i],k=t*t*(3-2*t)*0+t;return [way[i-1][0]+(way[i][0]-way[i-1][0])*k,way[i-1][1]+(way[i][1]-way[i-1][1])*k];}q-=len[i];}};for(let i=0;i<11;i++){const a=at(all*i/11),b=at(all*(i+1)/11);l.push(Object.freeze([(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])*.90,.17,-Math.atan2(b[1]-a[1],b[0]-a[0])]));}return Object.freeze(l);})();
/** where water lilies lie: [x, z, how many, how wide] */
export const LILIES=Object.freeze([[-7.9,14.6,13,1.9],[6.4,14.0,11,1.7],[-9.2,8.8,8,1.2]].map(Object.freeze));
/** no strewn tree and no rock within these */
export const POND_GLADES=Object.freeze([[...MIDDLE,12.5],[0,0,5],[13.7,-1.6,3.6]].map(([x,z,r])=>{const p=out(x,z);return Object.freeze({x:+p[0].toFixed(1),z:+p[1].toFixed(1),r,trees:true});}));
/** a place at the edge: k 0…1 once round, `off` metres outwards */
export function edge(k,off=0){const n=RING.length,q=((k%1)+1)%1*n,i=Math.floor(q),t=q-i,a=RING[i],b=RING[(i+1)%n],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;if(shoreAt(x+nx*.05,z+nz*.05)<0){nx=-nx;nz=-nz;}return [x+nx*off,z+nz*off];}
