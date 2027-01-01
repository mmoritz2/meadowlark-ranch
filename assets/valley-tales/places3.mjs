/* The places of tales seven to nine: a bell and the hammer that answers it, an old pump and the long way a horse runs to it, and the
   shore where a punt ends up. Metres; the third number of a place is the way it looks. */
import {along} from './places2.mjs?v=1';
const F=Object.freeze,all=l=>F(l.map(p=>F([...p])));
/* ---- somebody must hear it ---- */
export const BELL=F({tower:F([-288.3,-310.4,1.0035]),forge:F([-176,-213.2,-2.284]),horn:F([-283.4,-310.3,.894]),
 /** up to here the bell is loud; from `thread` on it is as thin as a thread, and near enough to the forge one hears that too */
 loud:60,thread:104,ears:80});
/* ---- sold nine times ---- it comes over the long hill, runs through the old arch and round behind the trading post to its work */
export const REACH=F({wait:F([-66,289.5,1.45]),
 way:all([[6,294],[-20,297],[-44,299.5],[-66,301],[-90,303],[-114,304],[-138,300],[-160,297],[-184,292],[-203,281],[-218,268],[-234,258],[-251,252.5],[-268,250.5],[-284,243],[-299,239],[-312,243.5],[-322,251.5],[-328.6,260],[-332.2,269],[-334.4,279],[-334.8,290],[-334,299],[-332.3,307.2]]),
 juno:F([-329.6,279.4]),pump:F([-328.5,311]),ring:3.7,arm:4.55,well:F([-321.3,310.1,1.2]),perrin:F([-322.6,306.6]),tank:F([-319.4,308.1]),sign:F([-323.4,316.1,2.35]),shade:F([-317.2,313.8,2.5])});
/* ---- it floats, it sinks ---- */
export const MERE=F({pool:F([301.7,302.1]),punt:F([302,299.25]),shore:F([299.6,292.5])});

/** The landing place of the marsh: a trodden strip from the water up to where the punt is pulled. Nothing tall grows on it. */
export function landing(x,z){const [ax,az]=MERE.shore,[bx,bz]=MERE.punt,dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),u=dx/L,v=dz/L,k=Math.max(-1.6,Math.min(L-2.4,(x-ax)*u+(z-az)*v)),px=x-ax-u*k,pz=z-az-v*k,a=Math.atan2(pz,px);return Math.hypot(px,pz)<3.1+.34*Math.sin(a*3+x*.7)+.22*Math.cos(a*5-z*.9);}

/** Ground that trees and loose rocks keep off (make-room.mjs); `bare` ground keeps the bushes off as well. */
export const TALE_GLADES3=F([{x:BELL.forge[0],z:BELL.forge[1],r:5.2},{x:BELL.forge[0]-3.6,z:BELL.forge[1]-3.1,r:4},{x:BELL.horn[0],z:BELL.horn[1],r:2.4},
 ...along(REACH.way,4.4).map(o=>({x:o.x,z:o.z,r:3})),{x:REACH.wait[0],z:REACH.wait[1],r:4},{x:REACH.pump[0],z:REACH.pump[1],r:6.2},{x:REACH.well[0],z:REACH.well[1],r:2.2},{x:REACH.pump[0],z:REACH.pump[1],r:5.3,bare:true},{x:REACH.well[0],z:REACH.well[1],r:2.4,bare:true},{x:REACH.sign[0]+.9,z:REACH.sign[1]-.9,r:1.8,bare:true},{x:-323.6,z:307.6,r:2.6,bare:true},{x:-324.6,z:304.0,r:1.8,bare:true},
 {x:MERE.shore[0],z:MERE.shore[1],r:3.6},{x:MERE.shore[0],z:MERE.shore[1],r:2.8,bare:true},...[3.4,6.6,9.8].map(v=>({x:MERE.shore[0]-.335*v,z:MERE.shore[1]-.942*v,r:3}))].map(o=>F({x:+o.x.toFixed(2),z:+o.z.toFixed(2),r:o.r,...(o.bare?{}:{trees:true})})));
