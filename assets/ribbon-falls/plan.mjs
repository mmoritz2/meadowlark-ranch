/* Ribbon Falls: the numbers of the place. Everything is counted from AT, in metres: x along the river, z down to it, y as in the land. */
export const AT=Object.freeze({x:342,z:66,river:-2.58});
/** where the water leaves the top */
export const LIP=Object.freeze({y:9.9,z:1.55,half:1.45,speed:1.3});
/** the two pools: middle, half sizes, height of the water, and where it runs out */
export const POOL=Object.freeze({x:.05,z:4.5,rx:2.9,rz:2.05,y:3.0,out:Object.freeze([.05,6.6])});
export const LOW=Object.freeze({x:-.95,z:12.05,rx:2.75,rz:1.65,y:-1.45,out:Object.freeze([-1.35,13.9])});
/** the way behind the water, from the west side of the rock to the east side */
export const WAY=Object.freeze([[-15,-5.9],[-11,-5.4],[-7,-4.7],[-3,-3.6],[.4,-3.25],[4,-3.7],[8,-4.9],[12,-6.2],[16,-7.4]].map(Object.freeze));
export const WINDOW=Object.freeze({half:3.75,top:8.75,rim:5.45});
/** where stone lies open or water runs, so that no grass, bush or tree is planted there (x and z as in the land) */
export function covers(x,z,pad=0){x-=AT.x;z-=AT.z;if(x<-17||x>18||z<-12||z>17)return false;return Math.hypot((x-.2)/(13.6+pad),(z+2.6)/(7.5+pad))<1||Math.hypot((x+.1)/(6.3+pad-.05*Math.max(0,z-6)),(z-7.8)/(9.1+pad))<1;}
/** ground that trees and strewn rocks keep off: the crag itself, the pools, and the meadow before both ends of the way (make-room.mjs) */
export const FALLS_GLADES=Object.freeze([[-9,-4,5.5],[-3,-4,5.5],[3,-4,5.5],[9,-5,5.5],[0,5,5.5],[-1,11.5,5],[-16,-6,4.5],[-21,-7,4],[17,-7.6,4.5],[21.5,-8.6,4]].map(([x,z,r])=>Object.freeze({x:AT.x+x,z:AT.z+z,r,trees:true})));
/** everybody who can stand behind the water is about here */
export const behind=(x,y,z)=>{x-=AT.x;z-=AT.z;return y<9&&x>-9&&x<9.5&&z>-7&&z<.4;};
