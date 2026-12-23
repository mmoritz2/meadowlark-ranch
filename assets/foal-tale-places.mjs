/* Where the tale happens. x and z in metres; heights are always asked of the land itself. */
/* The old stall, in its own measure: lx to the side, lz out of the door. It is 3.4 by 2.8 metres, its door looks north. */
export const STALL=Object.freeze({x:-3,z:-26,turn:Math.atan2(3,26)+Math.PI});
export const inStall=(lx,lz)=>{const s=Math.sin(STALL.turn),c=Math.cos(STALL.turn);return {x:STALL.x+lx*c+lz*s,z:STALL.z-lx*s+lz*c};};
const Q=(lx,lz,h=0)=>{const p=inStall(lx,lz);return P(p.x,p.z,h+STALL.turn);};
const P=(x,z,heading=0)=>Object.freeze({x,z,heading}),line=l=>Object.freeze(l.map(([x,z])=>Object.freeze({x,z})));
export const PLACES=Object.freeze({
 rook:P(26,22),wait:P(27.6,23.7,-2.39),print:P(30.2,25.4),bank:line([[30.2,25.4],[31.1,25.6],[32.0,25.8],[32.5,25.9]]),
 reeds:P(32.6,24.3,.7),seat:P(33,26.6,-2.95),sunrise:P(31.2,26.9,1.9),
 way:line([[33,26],[41,25.4],[50,22],[53.4,15],[53,8],[46,-3],[34,-14],[30.5,-24.6],[20,-27.4],[8,-28.8],[-2.6,-30.2]]),
 heron:P(50.8,20.6),washing:P(34,-14),door:Q(0,3.3,Math.PI),stall:P(-3,-26),home:Q(1.75,2.9,-.5),bed:Q(-.55,-.35,0),bedFoal:Q(.55,-.25,-.6),post:Q(-.55,2.35,Math.PI),stand:Q(.35,2.35,Math.PI+.5),
 riseTop:P(-58,-6,2.19),rise:line([[-58,-6],[-51,-11],[-44.5,-17],[-42,-26],[-41,-35]]),
 bales:P(-47.6,-24.6,-2.4),small:P(-51.75,-27),big:P(-50.35,-27),heap:P(-47.3,-27),fence:P(-44.2,-24.2),
 splash:P(47.5,9.2,-1.5),splashWater:P(40.2,9.6),run:P(58,10,-1.57),lip:P(45.5,9.6),far:P(21,10.4,1.57),
 way8:line([[51.5,13],[52.6,19],[47,25],[41,26],[34,27.4],[27,25.4],[20,23.4],[15.6,18],[17,12.6],[21,10.4]]),
 slope:P(-23.5,157.5,-.51),hill:line([[0,134],[-20,150],[-34,176],[-48,190]]),bridge:P(0,120),crest:P(-101,174),top:P(-94,176.4),edge:P(-48,190),
 bench:P(35.6,28.4,-2.75),drink:P(30.6,24.4,-2.7)
});
export const VALLEY=Object.freeze({x:-3,z:-10,r:150});             // so far from home she keeps you company
export const inValley=(x,z)=>Math.hypot(x-VALLEY.x,z-VALLEY.z)<VALLEY.r;
/* Where each chapter begins, for the light on the way and for "Go on". */
export const STARTS=Object.freeze({reeds:['rook','By Loon Lake, where Old Rook stands'],still:['seat','In the reeds at Loon Lake'],home:['seat','In the reeds at Loon Lake'],feathers:['door','At the old stall'],arms:['riseTop','On the green rise in the pasture'],bale:['bales','At the hay bales in the pasture'],splash:['splash','On the high bank of Loon Lake'],water:['run','On the high bank of Loon Lake'],rain:['far','By Loon Lake'],hill:['door','At the old stall, at night'],edge:['top','On top of the chalk hill'],back:['door','At the old stall']});
/* Up the hill beside the main track, and from chapter ten on the way she shows. */
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const onLine=(pts,x,z)=>{let best={d:1e9,s:0,x:pts[0].x,z:pts[0].z},run=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(l*l||1))),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);if(d<best.d)best={d,s:run+l*t,x:px,z:pz};run+=l;}return {...best,length:run};};
export const along=(pts,s)=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(s<=l||i===pts.length-1){const t=Math.max(0,Math.min(1,s/l));return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,heading:Math.atan2(b.x-a.x,b.z-a.z)};}s-=l;}return {...pts.at(-1),heading:0};};
