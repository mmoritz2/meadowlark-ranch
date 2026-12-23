// Starts the shader programs of things the rider has not met yet. The first draw of a new
// surface waits until the graphics driver has finished its program, a pause of 50 to 150 ms
// in the middle of a ride; a program started a few seconds earlier is ready by then.
// The renderer asks for the next object while its lights and target are set up, so the
// program is exactly the one the real draw will look for.
export function createProgramWarmup({renderer,scene,every=5000}){
 const known=new WeakMap(),state={started:0,scans:0,left:0};
 let list=[],at=0,scanned=-Infinity,met=[];
 // What tells two draws with one material apart; see variantKey in the renderer.
 const kind=o=>{const a=o.geometry.attributes,m=o.geometry.morphAttributes;return (o.isInstancedMesh?(o.instanceColor?2:1):0)+(o.isSkinnedMesh?4:0)+(o.isPoints?8:0)+(a.tangent?16:0)+(a.color?.itemSize===4?32:0)+(a.uv1?64:0)+(m?.position?128+m.position.length*256:0);};
 function scan(){
  list=[];at=0;scanned=performance.now();state.scans++;
  scene.traverse(o=>{
   // A piece that is drawn as part of a shared batch never needs a program of its own.
   if(!o.material||!o.geometry||o.cullState&1||!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return;
   const k=kind(o);let fresh=false;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||m.visible===false)continue;
    let kinds=known.get(m);if(!kinds)known.set(m,kinds=new Set());
    const id=k+'|'+m.version;if(!kinds.has(id)){kinds.add(id);fresh=true;met.push({material:m,object:o});}
   }
   if(fresh)list.push(o);
  });
 }
 const upcoming={scene,milliseconds:0,next(){
  while(at<list.length){const o=list[at++];state.left=list.length-at;if(o.parent){state.started++;return o;}}
  return null;
 }};
 renderer.upcoming=upcoming;
 return {state,
  // The surfaces met since the last call, each with an object that wears it (for assets/pictures-ahead.mjs).
  met(){const m=met;met=[];return m;},
  // Called before each frame. Behind the loading picture there is time for many at once.
  update({covered=false}={}){
   if(at>=list.length&&performance.now()-scanned>(covered?900:every))scan();
   upcoming.milliseconds=at<list.length?(covered?300:3):0;
  }};
}
