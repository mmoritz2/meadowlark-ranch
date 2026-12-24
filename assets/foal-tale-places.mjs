/* Where the tale happens. x and z in metres; heights are always asked of the land itself. */
/* The old stall, in its own measure: lx to the side, lz out of the door. It is 3.4 by 2.8 metres, its door looks north. */
export const STALL=Object.freeze({x:-3,z:-26,turn:Math.atan2(3,26)+Math.PI});
export const inStall=(lx,lz)=>{const s=Math.sin(STALL.turn),c=Math.cos(STALL.turn);return {x:STALL.x+lx*c+lz*s,z:STALL.z-lx*s+lz*c};};
/* Its boards lie higher than the land around. [height over the land, or 0 outside] */
export const stallFloor=(x,z)=>{const s=Math.sin(STALL.turn),c=Math.cos(STALL.turn),dx=x-STALL.x,dz=z-STALL.z,lx=Math.abs(dx*c-dz*s),lz=dx*s+dz*c;return lx<1.68&&Math.abs(lz)<1.44?.218:lx<.62&&lz>=1.44&&lz<1.86?.07:0;};
/* Its walls as lines, for whoever has to go round it: back, both sides, and the front beside the door. */
export const HUT=Object.freeze([[-1.7,-1.4,1.7,-1.4],[-1.7,-1.4,-1.7,1.4],[1.7,-1.4,1.7,1.4],[-1.7,1.4,-.62,1.4],[.62,1.4,1.7,1.4]].map(([a,b,c,d])=>{const p=inStall(a,b),q=inStall(c,d);return Object.freeze({x1:p.x,z1:p.z,x2:q.x,z2:q.z});}));
const Q=(lx,lz,h=0)=>{const p=inStall(lx,lz);return P(p.x,p.z,h+STALL.turn);};
const P=(x,z,heading=0)=>Object.freeze({x,z,heading}),line=l=>Object.freeze(l.map(([x,z])=>Object.freeze({x,z})));
export const PLACES=Object.freeze({
 rook:P(26,22),wait:P(27.6,23.7,-2.39),print:P(30.2,25.4),bank:line([[30.2,25.4],[31.1,25.6],[32.0,25.8],[32.5,25.9]]),
 reeds:P(32.6,24.3,.7),seat:P(33,26.6,-2.95),sunrise:P(31.2,26.9,1.9),
 way:line([[33,26],[41,25.5],[50,22],[53.5,15],[48.5,8.5],[44,.5],[40,-8.5],[36,-9],[32.5,-11.6],[27.4,-11.8],[26.5,-13.5],[26.5,-18.5],[27.9,-20.6],[26.2,-23],[12.5,-23.6],[-2.5,-30.2]]),
 heron:P(50.8,20.6),washing:P(34,-14),past:P(27.8,-11.2,-2.4),   // past: on the side of the way home, when the washing is behind you
 door:Q(0,3.3,Math.PI),stall:P(-3,-26),home:Q(1.75,2.9,-.5),bed:Q(-.55,-.35,0),bedFoal:Q(.55,-.25,-.6),post:Q(-1.14,1.94,2.39),stand:Q(.35,2.35,Math.PI+.5),
 riseTop:P(-58,-6,2.19),rise:line([[-58,-6],[-51,-11],[-44.5,-17],[-42,-26],[-41,-35]]),
 bales:P(-47.6,-24.6,-2.4),small:P(-51.75,-27),big:P(-50.35,-27),heap:P(-47.3,-27),fence:P(-44.2,-24.2),
 splash:P(47.5,9.2,-1.5),splashWater:P(40.2,9.6),run:P(58,10,-1.57),lip:P(45.5,9.6),far:P(21,10.4,1.57),
 way8:line([[51.5,12],[50.5,6.5],[45,4],[38.5,2.4],[33.4,1.6],[29.4,4.8],[26.8,8.3],[23.8,9.6],[21,10.4]]),
 search:line([[21,10.4],[23.8,9.6],[26.8,8.3],[29.4,4.8],[33.4,1.6],[38.5,2.4],[45,4],[50.5,6.5],[52.4,12],[52.6,19],[47,25],[41,26],[35.5,26.6]]),
 slope:P(-23.5,157.5,-.51),hill:line([[0,128.5],[-3.2,131.5],[-3.2,142.3],[-5.5,147.5],[-10.5,151.5],[-20.8,153],[-23.4,156],[-23.4,164.5],[-34,176],[-48,190]]),knee:P(-34,176),bridge:P(0,120),crest:P(-101,174),top:P(-94,176.4),edge:P(-48,190),
 bench:P(35.6,28.4,-2.75),drink:P(29,20,2.62)
});
export const VALLEY=Object.freeze({x:-3,z:-10,r:150});             // so far from home she keeps you company
export const inValley=(x,z)=>Math.hypot(x-VALLEY.x,z-VALLEY.z)<VALLEY.r;
/* Where each chapter begins, for the light on the way and for "Go on". */
export const STARTS=Object.freeze({reeds:['rook','By Loon Lake, where Old Rook stands'],still:['seat','In the reeds at Loon Lake'],home:['seat','In the reeds at Loon Lake'],feathers:['door','At the old stall'],arms:['riseTop','On the green rise in the pasture'],bale:['bales','At the hay bales in the pasture'],splash:['splash','On the high bank of Loon Lake'],water:['run','On the high bank of Loon Lake'],rain:['far','By Loon Lake'],hill:['door','At the old stall, at night'],edge:['top','On top of the chalk hill'],back:['door','At the old stall']});
/* Up the hill beside the main track, and from chapter ten on the way she shows. */
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const onLine=(pts,x,z)=>{let best={d:1e9,s:0,x:pts[0].x,z:pts[0].z},run=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(l*l||1))),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);if(d<best.d)best={d,s:run+l*t,x:px,z:pz};run+=l;}return {...best,length:run};};
export const along=(pts,s)=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(s<=l||i===pts.length-1){const t=Math.max(0,Math.min(1,s/l));return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,heading:Math.atan2(b.x-a.x,b.z-a.z)};}s-=l;}return {...pts.at(-1),heading:0};};
/* Trees, bushes and rocks are planted anew on every visit. These small glades stay open, so that no trunk ever stands
 * between you and her: [the line through it, how wide to each side]. */
const G=(r,...l)=>Object.freeze([line(l),r]);
export const GLADES=Object.freeze([
 G(9,[31,25.5],[27,23]),G(4.5,[24.4,28],[22.7,30.9]),                                   // the cove with the reeds, and the drinking place
 G(8.5,[60,11],[20,10.5]),G(4,...PLACES.way8.map(p=>[p.x,p.z])),G(4,...PLACES.search.map(p=>[p.x,p.z])),   // along and across the lake
 G(4,...PLACES.way.map(p=>[p.x,p.z])),G(6,[50.8,20.6],[49.5,17]),G(7,[34,-14],[34,-17]),  // the way home
 G(9,[-3,-26],[-3,-33]),G(8,[-6,-36],[-20,-72]),                                                                  // before the old stall
 G(7,...PLACES.rise.map(p=>[p.x,p.z])),G(8,[-52,-26],[-44,-24.5]),                      // the green rise and the bales
 G(5,[2,102],[0,120],...PLACES.hill.map(p=>[p.x,p.z])),G(8,[-101,174],[-94,176.4],[-70,183],[-48,190],[-34,186])   // up the chalk hill, and along its top
]);
export const taleGlade=(x,z,pad=0)=>GLADES.some(([l,r])=>onLine(l,x,z).d<r+pad);
export function clearTaleGlades(plants,colliders){let gone=0;for(const name of ['oak','birch','blossom','pine','snowpine','bush','flowerbush','boulder','stump']){const list=plants[name]||[];for(let i=list.length-1;i>=0;i--){const p=list[i],low=name==='stump'||name.endsWith('bush');if(!taleGlade(p.x,p.z,low?.3:1))continue;const c=colliders.findIndex(c=>c===p.col||c.x===p.x&&c.z===p.z);if(c>=0)colliders.splice(c,1);list.splice(i,1);gone++;}}return gone;}
