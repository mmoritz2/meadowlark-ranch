// A picture that lies on the graphics card is not read again on a phone (should the card lose it, the ranch starts afresh there, see
// small-memory.mjs), yet its element keeps the whole file: 160 MB for the scenery, a tenth of all a phone holds. So the element gives
// the file back and keeps its measures and its address only. Whoever draws it anew, another renderer or the same one after a change,
// is told "not here yet" (three.module.js, setTexture2D), and meanwhile it is fetched from where it came from.
// Pictures of living things stay: riders, horses and pets are read by the page itself (the colour of a mane, the spots of a fur) and
// drawn on the small stages of the menus, some of them only once, for a portrait.
export const SLEEPING=Object.freeze({smallest:4096,again:4000,naps:4,lookEvery:20000,aFrame:400});
const EMPTY='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const isFile=im=>typeof HTMLImageElement!=='undefined'&&im instanceof HTMLImageElement;
/** Scenery by its address: nobody but the renderer has a use for these. */
export const SCENERY=/\/assets\/(textures\/(?!rider|horse|tack|builder)[\w-]+\/|models\/world\/|wreath-road\/)/;
export const sleepState={asleep:0,put:0,woken:0,failed:0};
/** Gives the file of a picture back. False: it stays as it is. */
export function sleepPicture(image,now=()=>performance.now()){
 if(!isFile(image)||image.asleep||image.isConnected||!image.complete||!(image.naturalWidth>1)||(image.naps||0)>=SLEEPING.naps)return false;
 const from=image.currentSrc||image.src,file=image.file||null;if(!file&&!/^(https?|capacitor):/.test(from))return false;
 const width=image.naturalWidth,height=image.naturalHeight;if(width*height<SLEEPING.smallest)return false;
 const note={from:image.from||from,width,height,after:0,wake(){
  if(now()<note.after)return;note.after=Infinity;const url=file?URL.createObjectURL(file):from,over=()=>{image.onload=image.onerror=null;if(file)URL.revokeObjectURL(url);};
  image.onload=()=>{over();image.asleep=null;sleepState.asleep--;sleepState.woken++;};image.onerror=()=>{over();note.after=now()+SLEEPING.again;sleepState.failed++;image.src=EMPTY;};
  image.src=url;
 }};
 image.width=width;image.height=height; // whoever asks for its size gets the right one
 image.naps=(image.naps||0)+1;image.asleep=note;image.onload=image.onerror=null;image.src=EMPTY;sleepState.asleep++;sleepState.put++;return true;
}
/**
 * Pictures out of model files have no address that tells what they show, so the scene is looked through, a part in each frame:
 * whatever is worn by things without bones only, and lies on the graphics card, may sleep. `busy(image)`: somebody works on it.
 */
export function createPictureSleep({renderer,scene,busy=()=>false,now=()=>performance.now(),times=SLEEPING}){
 let stack=[],worn=new Map(),looked=-Infinity,walking=false;const state=sleepState,P=renderer.properties;
 const there=t=>t.version>0&&P.get(t).__version===t.version&&P.get(t.source).__version===t.source.version;
 const wear=(t,living)=>{const image=t?.isTexture&&!t.isRenderTargetTexture&&t.source?.data;if(!isFile(image)||image.asleep)return;const known=worn.get(image);worn.set(image,known!==false&&!living&&there(t));};
 const surfaces=(o,living)=>{for(const m of [].concat(o.material)){if(!m)continue;for(const k in m)if(m[k]?.isTexture)wear(m[k],living);const own=P.get(m).uniforms;if(own)for(const k in own){const v=own[k]?.value;if(v?.isTexture)wear(v,living);else if(Array.isArray(v))for(const x of v)if(x?.isTexture)wear(x,living);}}};
 function step(most){
  while(stack.length&&most-->0){const [o,living]=stack.pop();if(o.material)surfaces(o,living||!!o.isSkinnedMesh);for(const c of o.children)stack.push([c,living||!!o.isBone]);}
  if(stack.length)return;
  walking=false;for(const [image,may] of worn)if(may&&!busy(image))sleepPicture(image,now);worn=new Map();
 }
 return {state,
  /** The whole ranch at once, behind the loading picture. */
  now(){stack=[[scene(),false]];worn=new Map();walking=true;looked=now();step(Infinity);},
  /** Once a frame. */
  update(){const t=now();if(!walking){if(t-looked<times.lookEvery)return;looked=t;stack=[[scene(),false]];worn=new Map();walking=true;}step(times.aFrame);}};
}
