// Behind the loading picture nobody sees the game, yet every step and every drawn frame takes time away from
// the work that finishes the ranch, and each new surface makes the page wait for the graphics driver. So while
// the picture is up:
//  - the game steps four times a second (its own clocks allow a quarter of a second per step),
//  - drawn frames look at nothing: they only START the shader programs of all that is there, and the driver
//    finishes those beside the page. The first real picture is drawn when the ranch is complete, the driver reports
//    that all programs are done and the pictures are on the graphics card (assets/pictures-ahead.mjs).
// Nothing here changes what stands on the ranch, and none of it runs once the picture has gone.
export const QUIET_START=Object.freeze({
 stepEvery:250,        // ms between two hidden game steps
 blindEvery:200,       // ms between two frames that only start programs
 idleEvery:1000,       // the same while nothing new waits for a program or a picture
 realFrames:2,         // real frames drawn behind the picture before it goes, so that the graphics card has caught up
 patience:8000,        // the longest wait for the driver once everything else is ready
 wholeWalk:400,        // ms one hidden step may spend on walking the ranch for its shared batches
 shortWalk:60,         // the same while somebody is busy in front of the picture
});
export function createQuietStart({renderer,now=()=>performance.now(),times=QUIET_START}){
 let nextStep=0,readySince=0,idle=false;
 const state={steps:0,left:0,blind:0,seen:0,waitedMs:0};
 return {state,
  // Leave this step out? Only while the ranch is still being built behind the picture.
  resting(covered,built){
   if(!covered||built)return false;
   if(now()<nextStep){state.left++;return true;}
   return false;
  },
  // Counted from the END of a step, so a slow Mac gets time for the work as well.
  stepped(covered){if(!covered)return;state.steps++;nextStep=now()+times.stepEvery;},
  // Should the next hidden frame look at nothing? `waiting` tells how many objects and pictures are not done yet.
  blind(covered,ready,waiting){
   if(!covered)return false;
   let open=waiting>0;idle=!open;
   if(!ready){readySince=0;return true;}
   if(!open)for(const p of renderer.info.programs)if(!p.isReady()){open=true;break;}
   if(!open){if(readySince){state.waitedMs+=now()-readySince;readySince=0;}return false;}
   // Everything stands there and only the driver is missing: do not wait for it for ever.
   readySince||=now();return now()-readySince<times.patience;
  },
  // A frame that draws nothing of the ranch: the renderer sets up its lights and targets as for the real one, so the
  // programs are exactly those the real frame will look for (`upcoming.only` in the renderer).
  drawBlind(draw){
   const map=renderer.shadowMap,{autoUpdate,needsUpdate}=map,ahead=renderer.upcoming;
   map.autoUpdate=map.needsUpdate=false;if(ahead)ahead.only=true;state.blind++;
   try{draw();}finally{map.autoUpdate=autoUpdate;map.needsUpdate=needsUpdate;if(ahead)ahead.only=false;}
  },
  // Until when no other hidden frame is drawn, counted from the end of this one.
  nextDraw(blind){if(!blind){state.seen++;return now();}return now()+(idle?times.idleEvery:times.blindEvery);},
  // May the picture go after this frame?
  drawnEnough(blind){return !blind&&state.seen>=times.realFrames;},
  // One whole walk of the ranch per hidden step, so that the number of steps does not decide when the shared
  // batches are done; still ONE walk per step, because the maker finds out by walking what has not moved.
  walkOnce(batches,short=false){
   const cycle=batches.state.cycle,end=now()+(short?times.shortWalk:times.wholeWalk);
   do batches.update({covered:true}); while(now()<end&&(batches.state.cycle===cycle||batches.state.cycle>=8&&batches.state.building>0));
  }};
}
