/* Where the little fair stands: on the flat meadow behind the Blossom Inn, beside the striped balloon. For every stall the place of its player
   and the way the player looks: [x, z, heading]; the stall lies in front of them (build.js). */
const PI=Math.PI;
export const PLACE=Object.freeze({shoes:[53.9,-80.4,PI],rings:[59.7,-80.9,PI*.62],ducks:[60.5,-76.3,PI*.43],pony:[55.3,-75.4,-.30]});
export const POLE=Object.freeze([57,-78.6]),MIDDLE=Object.freeze([57,-79]),TIE=Object.freeze([64.6,-72.6,-2.4]),BALLOON=Object.freeze([62.3,-87.2]);
/** The people behind the stalls: where they stand, seen from the player (x to the left, z away), and what they like to say. */
export const FOLK=Object.freeze([
 {id:'fr_corin',stall:'shoes',name:'Corin',at:[2.35,3.72],shirt:'#3c6b52',hat:'#7a6a4c',icon:'🧔'},
 {id:'fr_tilda',stall:'rings',name:'Tilda',at:[1.08,1.72],shirt:'#a5382f',hat:'#e3cd98',icon:'👩'},
 {id:'fr_merle',stall:'ducks',name:'Merle',at:[.72,2.34],shirt:'#2f5f86',hat:'#d9c18a',icon:'👩'},
 {id:'fr_anselm',stall:'pony',name:'Anselm',at:[2.56,.74],shirt:'#b98432',hat:'#6b4f30',icon:'👴'}].map(Object.freeze));
/** a place in front of a stall's player, in the world */
export function spot(id,x,z){const [px,pz,h]=PLACE[id],c=Math.cos(h),s=Math.sin(h);return{x:px+x*c+z*s,z:pz-x*s+z*c};}
const ROOM={shoes:[[0,4,1.4,4.2],[2.45,3.4,1.1,1.1]],rings:[[0,1.8,1.7,1.4]],ducks:[[0,1.8,1.6,1.4]],pony:[[0,1.9,2.1,1.7],[2.56,.3,.9,.8]]};
/** no grass where people stand and where a stall is: 1.1 m round every player, and the floors */
export function bare(x,z){if(Math.abs(x-MIDDLE[0])>13||Math.abs(z-MIDDLE[1])>13)return false;if(Math.hypot(x-POLE[0],z-POLE[1])<.5)return true;
 for(const id in PLACE){const [px,pz,h]=PLACE[id],c=Math.cos(h),s=Math.sin(h),dx=x-px,dz=z-pz,u=dx*c-dz*s,v=dx*s+dz*c;if(Math.hypot(u,v+.1)<1.05+.14*Math.sin(u*7+v*5))return true;for(const [a,b,w,d]of ROOM[id])if(Math.abs(u-a)<w&&Math.abs(v-b)<d)return true;}return false;}
/** What grows at random makes room here: bushes, too. */
export const GLADES=Object.freeze(Object.keys(PLACE).flatMap(id=>ROOM[id].map(([a,b,w,d])=>({...spot(id,a,b),r:Math.hypot(w,Math.min(d,2.4))+.4}))).concat([{x:MIDDLE[0],z:MIDDLE[1],r:5.5},{...spot('shoes',0,5.6),r:4.6},{...spot('pony',-3.4,2.25),r:1.8},{...spot('pony',4,2.25),r:1.8},{x:BALLOON[0],z:BALLOON[1],r:4.5}]).map(Object.freeze));
