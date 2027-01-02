// Starts the shader programs of things the rider has not met yet. The first draw of a new
// surface waits until the graphics driver has finished its program, a pause of 50 to 150 ms
// in the middle of a ride; a program started a few seconds earlier is ready by then.
// The renderer asks for the next object while its lights and target are set up, so the
// program is exactly the one the real draw will look for.
// Pictures are sent early as well. Whoever turned round for the first time in the far valley
// had twenty of them on the way to the graphics chip in one frame, half a second of standing
// still. Now they go behind the loading picture, and what comes later one by one.
// A finished program still has to be ASKED once (is it sound, what are its inputs called), and that answer comes from the
// graphics process. three.js asks at the first draw: in a ride that waits for all the drawing before it, 13 to 54 ms for
// each new surface and often several in one frame. Asked behind the loading picture it is about one millisecond.
// A program nobody wears any more is thrown away by three.js at once, and the next horse with the same reins, the same feathers or the
// same hide waits for it all over again: 20 to 2000 ms a time. So it is kept: whoever has been asked once stays, up to `keep` idle ones.
// `elsewhere(picture)` says that somebody else unpacks and sends it (assets/pictures-ahead.mjs, beside the page), and `bring(picture)` asks
// that somebody for it now: of what is still out of sight nobody there would think by himself.
export function createProgramWarmup({renderer,scene,every=5000,elsewhere=()=>false,bring=()=>{},keep=120}){
 const known=new WeakMap(),worn=new WeakMap(),state={started:0,scans:0,left:0,pictures:0,waiting:0,asked:0,unasked:0,askMs:0,kept:0,let:0};
 let list=[],at=0,scanned=-Infinity,met=[],pictures=[],sentAt=0;
 // What tells two draws with one material apart; see variantKey in the renderer.
 const kind=o=>{const a=o.geometry.attributes,m=o.geometry.morphAttributes;return (o.isInstancedMesh?(o.instanceColor?2:1):0)+(o.isSkinnedMesh?4:0)+(o.isPoints?8:0)+(a.tangent?16:0)+(a.color?.itemSize===4?32:0)+(a.uv1?64:0)+(m?.position?128+m.position.length*256:0);};
 const shown=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true;};
 // A picture still on its way over the network has version 0; the next look finds it.
 const unsent=t=>t?.isTexture&&t.version>0&&!t.isRenderTargetTexture&&!t.isVideoTexture&&!t.isDepthTexture&&!t.isCubeTexture&&t.image&&t.image.complete!==false&&renderer.properties.get(t).__version!==t.version;
 function scan(){
  list=[];at=0;scanned=performance.now();state.scans++;
  const looked=new Set(),found=new Set();
  scene.traverse(o=>{
   for(const m of !o.material||o.cullState&1?[]:Array.isArray(o.material)?o.material:[o.material]){
    if(!m||m.visible===false||looked.has(m)||!shown(o))continue;
    looked.add(m);for(const key in m)if(unsent(m[key]))found.add(m[key]);
    // Trees and stones of one kind wear the same surface, and those near the player are switched on while others go off: who waits for
    // the pictures of a surface (pictures-ahead.mjs) gets another object that wears it when the one it knows has been put away.
    const w=worn.get(m);if(w&&w!==o&&!shown(w)){worn.set(m,o);met.push({material:m,object:o});}
   }
   // A piece that is drawn as part of a shared batch never needs a program of its own.
   if(!o.material||!o.geometry||o.cullState&1||!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return;
   const k=kind(o);let fresh=false;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||m.visible===false)continue;
    let kinds=known.get(m);if(!kinds)known.set(m,kinds=new Set());
    const id=k+'|'+m.version;if(!kinds.has(id)){kinds.add(id);fresh=true;worn.set(m,o);met.push({material:m,object:o});}
   }
   if(fresh)list.push(o);
  });
  pictures=[...found].filter(t=>!elsewhere(t));
 }
 // Behind the loading picture for as long as `milliseconds`; on a ride one at a time.
 function send(milliseconds){
  const end=performance.now()+milliseconds;
  while(pictures.length){
   const picture=pictures.pop();if(!unsent(picture)||elsewhere(picture))continue;
   renderer.initTexture(picture);state.pictures++;sentAt=performance.now();
   if(sentAt>=end)break;
  }
  state.waiting=pictures.length;
 }
 // Every program is asked as soon as the driver has finished it, for at most `milliseconds` a frame.
 const answered=new WeakSet(),held=new Map();let count=0,tidied=0;
 // One more hand on a program (usedTimes) and it outlives the last surface that wore it. Those idle the longest go first.
 function hold(program){if(keep>0&&!held.has(program)){program.usedTimes++;held.set(program,0);}}
 function tidy(programs){
  const now=performance.now();if(now-tidied<4000)return;tidied=now;const idle=[];
  for(const [program,since] of held){if(program.usedTimes>1){if(since)held.set(program,0);}else{if(!since)held.set(program,now);idle.push(program);}}
  state.kept=idle.length;if(idle.length<=keep)return;
  idle.sort((a,b)=>held.get(a)-held.get(b));
  for(const program of idle.slice(0,idle.length-keep)){held.delete(program);answered.delete(program);const i=programs.indexOf(program);program.usedTimes=0;if(i<0)continue;programs[i]=programs[programs.length-1];programs.pop();program.destroy();state.let++;state.kept--;}
 }
 function askPrograms(milliseconds){
  const programs=renderer.info?.programs;if(!programs)return;
  const begin=performance.now();let left=0,spent=false;
  for(let i=0;i<programs.length;i++){
   const program=programs[i];if(answered.has(program))continue;
   if(spent||!program.isReady()){left++;continue;}
   answered.add(program);hold(program);program.getUniforms();state.asked++;spent=performance.now()-begin>=milliseconds;
  }
  tidy(programs);
  state.unasked=left;if(state.asked!==count){count=state.asked;state.askMs+=performance.now()-begin;}
 }
 // A horse that is put together out of sight, the next one she rides, say. Its programs and pictures go before all
 // others, and the promise is kept when the driver has finished them: then it can come without holding a picture up.
 // Nobody waits longer than `wait` milliseconds for it. `files`: also for pictures that are still on their way over the network.
 const asked=[],coming=t=>t?.isTexture&&t.version===0&&!t.isRenderTargetTexture&&!t.isDepthTexture&&!t.isCubeTexture;
 function soon(object,wait=1500,{files=false}={}){
  const mine={objects:[],pictures:new Set(),brought:new Set(),materials:new Set()};
  object.traverse(o=>{
   if(!o.material||!o.geometry||!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return;
   mine.objects.push(o);
   for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&m.visible!==false){mine.materials.add(m);for(const key in m)if(unsent(m[key])||files&&coming(m[key]))mine.pictures.add(m[key]);}
  });
  return new Promise(kept=>{
   const late=setTimeout(()=>mine.done(),wait);
   mine.done=()=>{clearTimeout(late);const i=asked.indexOf(mine);if(i>=0)asked.splice(i,1);kept();};
   asked.push(mine);
  });
 }
 const started=m=>{const program=renderer.properties.get(m).currentProgram;return !program?.isReady||program.isReady();};
 function serve(){
  const mine=asked[0];if(!mine)return false;
  for(const picture of mine.pictures){
   if(coming(picture))continue;
   if(unsent(picture)&&elsewhere(picture)){if(!mine.brought.has(picture)){mine.brought.add(picture);bring(picture);}continue;}
   mine.pictures.delete(picture);if(unsent(picture)){renderer.initTexture(picture);state.pictures++;sentAt=performance.now();break;}}
  if(!mine.objects.length&&!mine.pictures.size&&[...mine.materials].every(started))mine.done();
  return !!asked[0]?.objects.length;
 }
 const upcoming={scene,milliseconds:0,next(){
  for(const mine of asked)while(mine.objects.length){const o=mine.objects.pop();if(o.parent){state.started++;return o;}}
  while(at<list.length){const o=list[at++];state.left=list.length-at;if(o.parent){state.started++;return o;}}
  return null;
 }};
 renderer.upcoming=upcoming;
 return {state,soon,ask:askPrograms,
  // The surfaces met since the last call, each with an object that wears it (for assets/pictures-ahead.mjs).
  met(){const m=met;met=[];return m;},
  // Called before each frame. Behind the loading picture there is time for many at once.
  update({covered=false}={}){
   if(at>=list.length&&performance.now()-scanned>(covered?900:every))scan();
   if(pictures.length&&(covered||performance.now()-sentAt>150))send(covered?150:0);
   askPrograms(covered?60:0);
   const next=serve();
   upcoming.milliseconds=at<list.length||next?(covered?300:next?8:3):0;
  }};
}
