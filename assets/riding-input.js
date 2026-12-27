/* Shared keyboard/touch intent. Selection changes pace, never starts movement. */
export const RIDING_GAITS=Object.freeze(['walk','trot','canter','gallop']);
export function createRidingInput(initial='canter'){
 const locks=new Set();
 let selected=RIDING_GAITS.includes(initial)?initial:'canter',stopHeld=false,backWait=0,cameraGrace=0,runs=false;
 let last={selected,requested:selected,braking:false,reversing:false,forward:false,back:false};
 const select=g=>{if(!RIDING_GAITS.includes(g))return false;selected=g;last.selected=g;return true;};
 return {
  select,
  shift(n){select(RIDING_GAITS[Math.max(0,Math.min(3,RIDING_GAITS.indexOf(selected)+Math.sign(n)))]);return selected;},
  brake(on){stopHeld=!!on;},
  lock(reason,on){if(on)locks.add(reason);else locks.delete(reason);},
  state(){return {...last,selected,locked:locks.size>0};},
  reset(){stopHeld=false;backWait=0;},
  cameraReady(dt,dragging){cameraGrace=dragging?1.4:Math.max(0,cameraGrace-Math.max(0,dt||0));return !dragging&&cameraGrace===0;},
  resolve({keys={},touch={},speed=0,dt=0,onFoot=false,flying=false}={}){
   const locked=locks.size>0;
   const back=!locked&&!!(keys.KeyS||keys.ArrowDown||touch.back),forward=!locked&&!!(keys.KeyW||keys.ArrowUp||touch.go)&&!back;
   const shift=!!(keys.ShiftLeft||keys.ShiftRight||touch.gal);
   const requested=keys.ControlLeft||keys.ControlRight?'walk':keys.AltLeft||keys.AltRight?'trot':shift?'gallop':selected;
   const stop=locked||stopHeld||!!touch.brake;
   // First stop, then ask for a short deliberate rein-back. Pulling back never flips velocity instantly.
   if(!back||stop||speed>.15||onFoot||flying)backWait=0;
   else backWait+=Math.max(0,dt||0);
   const reversing=back&&!stop&&(onFoot||flying||backWait>=.18);
   const braking=stop||(back&&!reversing);
   // on foot the stick alone says how fast: pushed right to its rim she jogs, and goes on until it comes back a good way
   runs=!!(onFoot&&touch.analog&&forward&&touch.goA>(runs?.78:.93));
   last={selected,requested,locked,braking,reversing,forward:forward&&!braking,back,gallop:onFoot||flying?shift||runs:requested==='gallop'};
   return {...last};
  }
 };
}
