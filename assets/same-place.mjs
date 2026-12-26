// Points that lie in the same place get the same number. The places are asked for by whole numbers (a position times 100000,
// rounded, say). To write them out as text and look the text up takes ten times as long, and a start asks half a million times.
/** `expected`: about how many different places there will be; the list grows by itself. */
export function createPlaces(expected=1024){
 let room=16;while(room<expected*2)room*=2;
 let slots=new Int32Array(room).fill(-1),mask=room-1,keys=new Float64Array(room/2*5),count=0;
 const spot=(a,b,c,d,e)=>{let h=Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791)^Math.imul(d|0,39916801)^Math.imul(e|0,479001599);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return h&mask;};
 function grow(){
  room*=2;mask=room-1;slots=new Int32Array(room).fill(-1);const wider=new Float64Array(room/2*5);wider.set(keys);keys=wider;
  for(let n=0;n<count;n++){let s=spot(keys[n*5],keys[n*5+1],keys[n*5+2],keys[n*5+3],keys[n*5+4]);while(slots[s]>=0)s=s+1&mask;slots[s]=n;}
 }
 return {
  get count(){return count;},
  /** The number of this place, counted from 0 in the order they came. A new one gets the next number (`count` is one more then). */
  of(a,b=0,c=0,d=0,e=0){
   let s=spot(a,b,c,d,e);
   for(let n;(n=slots[s])>=0;s=s+1&mask){const k=n*5;if(keys[k]===a&&keys[k+1]===b&&keys[k+2]===c&&keys[k+3]===d&&keys[k+4]===e)return n;}
   if(count>=room/2){grow();s=spot(a,b,c,d,e);while(slots[s]>=0)s=s+1&mask;}
   const k=count*5;keys[k]=a;keys[k+1]=b;keys[k+2]=c;keys[k+3]=d;keys[k+4]=e;slots[s]=count;return count++;
  },
  /** The same, but nothing is written down: -1 for a place nobody has asked for yet. */
  find(a,b=0,c=0,d=0,e=0){for(let s=spot(a,b,c,d,e),n;(n=slots[s])>=0;s=s+1&mask){const k=n*5;if(keys[k]===a&&keys[k+1]===b&&keys[k+2]===c&&keys[k+3]===d&&keys[k+4]===e)return n;}return -1;}
 };
}
