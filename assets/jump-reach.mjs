// A horse should be highest over the rails, whenever the rider asked for the jump. The jump is stored as one movement (the
// Akhal-Teke's: off the ground at .24 s, highest at .55 s, down at .86 s), and the rounds are judged on the seconds between
// asking and the rails: .58 to .96 s is "perfect" (features/course-engine.js). Played at one speed he came down in the
// middle of the fence. So he looks at the fence in front of him when he takes off, and makes the way up as long as it takes.
/** Seconds until he is over the next rails if he keeps his way and speed, or null when there is nothing in front to jump. */
export function secondsToRails(fences,player,{wide=1.9,most=1.35}={}){
 const speed=player?.speed;let best=null;if(!fences||!(speed>.8)||player.flying||player.onFoot)return null;
 for(const j of fences){
  if(!j||j.kind==='gate')continue;
  const dx=player.pos.x-j.x,dz=player.pos.z-j.z;if(dx*dx+dz*dz>speed*speed*most*most+9)continue;
  const r=j.rotY||0,sn=Math.sin(r),cs=Math.cos(r),turn=(player.heading||0)-r,forward=speed*Math.cos(turn),across=dx*sn+dz*cs;
  // from behind as well: the practice fences in the arena may be jumped from both sides
  if(Math.abs(forward)<=.8||across*forward>=0)continue;
  const time=-across/forward;if(time>most||best!==null&&time>=best)continue;
  if(Math.abs(dx*cs-dz*sn+speed*Math.sin(turn)*time)<wide)best=time;
 }
 return best;
}
/** How fast the stored jump runs on the way up, so that its highest moment comes after `seconds`. */
export function jumpRate(record,seconds){
 const top=((record?.flightStartS??NaN)+(record?.flightEndS??NaN))/2;
 return seconds>0&&top>0?Math.max(.6,Math.min(1.3,top/seconds)):1;
}
/** On the way down he is never slower than this: the next fence of a double is only a second and a half away. */
export const DOWN=.85;
export function jumpRateAt(record,time,rate){
 if(rate===1||!(record?.flightEndS>0))return 1;
 return time<(record.flightStartS+record.flightEndS)/2?rate:time<record.flightEndS?Math.max(DOWN,rate):1;
}
