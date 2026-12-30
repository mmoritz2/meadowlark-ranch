/* The places of tales four to six: a ridge that somebody walks over instead of going next door, and a trough, a rock and a wagon in the canyon. */
/** Points on a smooth line through `points`, `step` metres apart, each with the way it looks. */
export function along(points,step=.6){
 const fine=[];for(let i=0;i<points.length-1;i++){const p0=points[i-1]||points[i],p1=points[i],p2=points[i+1],p3=points[i+2]||p2;for(let k=0;k<24;k++){const t=k/24,f=(a,b,c,d)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);fine.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}fine.push([...points.at(-1)]);
 const out=[];let need=0;for(let i=1;i<fine.length;i++){const a=fine[i-1],b=fine[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),h=Math.atan2(b[0]-a[0],b[1]-a[1]);let at=need;while(at<l){out.push({x:a[0]+(b[0]-a[0])*at/l,z:a[1]+(b[1]-a[1])*at/l,h});at+=step;}need=at-l;}return out;
}

const F=Object.freeze,all=l=>F(l.map(p=>F([...p])));
/* ---- the long way next door ---- from Ilse's door round behind the village, over the edge of the wood and down again to Tomas.
   `marks`: how far along the way there is something to read: cold toes, the tree, the hare, where somebody sat down, two roofs. */
export const RIDGE=F({
 ilse:F([-147.2,-196.9]),tomas:F([-154.8,-190.6]),bench:F([-149.6,-191.7,.70]),stand:F([-143.2,-189.6,-2.2]),side:1,
 trail:all([[-147.2,-196.9],[-144.4,-201.6],[-147.2,-207.4],[-157,-209.5],[-168,-206.8],[-177.2,-205],[-185,-210],[-189.5,-221],[-194.5,-234],[-200.5,-244.5],[-207.5,-248.5],[-212.6,-243],[-211.5,-234.5],[-206,-226],[-203.5,-215],[-197,-202.5],[-187,-192.5],[-176.5,-184.5],[-166.5,-179.8],[-157.5,-181.5],[-154.8,-189.8]]),
 marks:F([.075,.212,.47,.60,.875]),tree:F({x:-179.8,z:-201.1,s:1.32,r:2.1})});
/* ---- the thief with clean hands ---- */
export const CANYON=F({
 basin:F([-224,140,.5]),rock:F([-222.6,152.7]),bea:F([-219.9,152.3]),stone:F({x:-223.4,z:149.6,s:1.62,r:.7}),bush:F([-229.4,149.4]),
 way:all([[-229,146.5],[-238,151.5],[-245.5,157],[-248.5,168],[-248.8,180],[-244.5,187.5]]),wagon:F([-236,189.5,Math.PI])});

/** Ground that trees and loose rocks keep off (make-room.mjs): the two ways and the places at their ends. */
export const TALE_GLADES=F([
 ...along(RIDGE.trail,3.2).map(o=>({x:o.x,z:o.z,r:Math.min(2.4,Math.hypot(o.x-RIDGE.tree.x,o.z-RIDGE.tree.z)-1.6)})),{x:-150.6,z:-193.2,r:4.6},
 ...along([CANYON.basin,...CANYON.way,CANYON.wagon],3.2).map(o=>({x:o.x,z:o.z,r:1.9})),{x:CANYON.basin[0],z:CANYON.basin[1],r:3},{x:CANYON.rock[0],z:CANYON.rock[1],r:1},{x:CANYON.bea[0],z:CANYON.bea[1],r:.8},{x:CANYON.wagon[0],z:CANYON.wagon[1],r:4.2}
].map(o=>F({x:+o.x.toFixed(2),z:+o.z.toFixed(2),r:+o.r.toFixed(2),trees:true})));

/** The woods are drawn by lot at every start. One tree always stands where somebody hid behind it, and one rock in the canyon. */
export function plantRidgeTree(plants,colliders){
 const o=RIDGE.tree;let gone=0;for(const name of ['oak','birch','blossom','pine','snowpine','bush','flowerbush','boulder','stump']){const list=plants[name]||[];for(let i=list.length-1;i>=0;i--){const p=list[i];if(Math.hypot(p.x-o.x,p.z-o.z)>5)continue;const c=colliders.findIndex(c=>c===p.col||c.x===p.x&&c.z===p.z);if(c>=0)colliders.splice(c,1);list.splice(i,1);gone++;}}
 const col={x:o.x,z:o.z,r:.8,height:o.s*7.2};colliders.push(col);plants.snowpine.push({...o,col});
 const b=CANYON.stone,bc={x:b.x,z:b.z,r:.8*b.s};colliders.push(bc);plants.boulder?.push({...b,col:bc});return gone;
}
