/* The moment a hoof is set down. The motion of the horses (akhal-motion.js) knows it for every leg; whoever wants to hear
   of it (hoof-prints.mjs) puts a function here: ({soles, y, heading:[sin,cos], fore, speed, root}). `soles` are the places
   round the edge of the sole, x and z in the world; y is the height the horse stands at. */
export const hoofTouch={on:null};
/** Tells it once for every time the hoof comes down: `leg.down` remembers that it stands. */
export function tellTouch(leg,frame,root,speed,free,swings){
 let on=0;for(const o of leg.soles)if(o.w>0)on++;
 if(!on||free){leg.down=false;return false;}
 if(leg.down||swings||on*3<leg.soles.length)return false;
 leg.down=true;if(!hoofTouch.on)return true;
 const e=frame.elements,l=Math.hypot(e[8],e[10])||1;hoofTouch.on({soles:leg.soles,y:e[13],heading:[e[8]/l,e[10]/l],fore:leg.ahead>0,speed,root});return true;
}
