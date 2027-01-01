// Starting the sound without ever holding up the game.
//
// `new AudioContext()` asks the computer's sound system and stands still until it answers. Mostly that is a fifth of a
// second. But when the sound system of a computer is stuck (on a Mac after days without a restart, for example), the
// browser waits for twenty seconds, and with it the whole page: the loading picture freezes and the game seems broken.
// Asking for the list of sound devices goes the same way to the same system, only beside the page. So that is asked
// first, and the sound is started when the answer has come: then it takes a moment. Until then the game is silent
// and everything else goes on; every player of sounds in the game copes with "no sound yet".
export function soundDevices(nav=globalThis.navigator,match=globalThis.matchMedia){
 // A phone or tablet starts its sound the old way: there the system does not get stuck, and the app is not
 // to touch anything that has to do with microphones.
 const touch=(nav?.maxTouchPoints||0)>0&&!match?.('(any-pointer: fine)')?.matches,media=nav?.mediaDevices;
 return !touch&&typeof media?.enumerateDevices==='function'?()=>media.enumerateDevices():null;
}
export function createSoundStart({make,devices=null,now=()=>performance.now()}){
 const state={askedAt:0,answered:!devices,tookMs:0,error:null};let ctx=null,asking=null;
 const build=()=>{if(!ctx)try{ctx=make();state.error=null;}catch(e){state.error=String(e?.message||e);}return ctx;};
 function start(){
  if(ctx||asking)return asking;
  if(!devices){build();return asking=Promise.resolve(ctx);}
  state.askedAt=now();
  return asking=Promise.resolve().then(devices).catch(()=>{}).then(()=>{state.tookMs=now()-state.askedAt;state.answered=true;return build();});
 }
 return {state,start,
  // For whoever wants to play something: the sound, or null as long as the computer has not answered.
  get(){if(ctx)return ctx;if(!state.answered){start();return null;}return build();},
  // Only looking: never starts anything.
  get ctx(){return ctx;},
  late(ms){return !!asking&&!state.answered&&now()-state.askedAt>=ms;}};
}
