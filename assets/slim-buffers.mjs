// On a phone the shapes of the ranch take 300 MB on the graphics card. Many of their numbers are written with far more digits than
// anybody can see: a direction (12 bytes) fits into 4 with a tenth of a degree, a place on a picture that lies inside of it into 4
// instead of 8, a colour into 4 instead of 12, the pull of the bones into 8 instead of 16, and the corners of a shape with fewer than
// 65,535 points into 2 instead of 4. The renderer (three.module.js, WebGLAttributes) asks here before it sends a buffer; the page's own
// numbers stay as they are. `out` makes them long again for whoever wants to read them back (array-rest.mjs).
const all=(a,low,high)=>{for(let i=0;i<a.length;i++)if(!(a[i]>=low&&a[i]<=high))return false;return true;};
const most=a=>{let m=0;for(let i=0;i<a.length;i++)if(a[i]>m)m=a[i];return m;};
const near=(v,low,high)=>v<low?low:v>high?high:v;
/* x, y and z in ten bits each, from -1 to 1 */
function directionsIn(from,to){for(let i=0,o=0;o<to.length;i+=3,o++){const x=Math.round(near(from[i],-1,1)*511),y=Math.round(near(from[i+1],-1,1)*511),z=Math.round(near(from[i+2],-1,1)*511);to[o]=x&1023|(y&1023)<<10|(z&1023)<<20;}}
function directionsOut(from,to){for(let i=0,o=0;i<from.length;i++,o+=3){const v=from[i];to[o]=(v<<22>>22)/511;to[o+1]=(v<<12>>22)/511;to[o+2]=(v<<2>>22)/511;}}
/* red, green and blue in ten bits each, from 0 to 1; the two bits that are left say: not clear */
function coloursIn(from,to){for(let i=0,o=0;o<to.length;i+=3,o++)to[o]=(Math.round(near(from[i],0,1)*1023)|Math.round(near(from[i+1],0,1)*1023)<<10|Math.round(near(from[i+2],0,1)*1023)<<20|3<<30)>>>0;}
function coloursOut(from,to){for(let i=0,o=0;i<from.length;i++,o+=3){const v=from[i];to[o]=(v&1023)/1023;to[o+1]=(v>>>10&1023)/1023;to[o+2]=(v>>>20&1023)/1023;}}
/* any number from 0 to 1 in 16 bits */
function partsIn(from,to){for(let i=0;i<to.length;i++)to[i]=Math.round(near(from[i],0,1)*65535);}
function partsOut(from,to){for(let i=0;i<to.length;i++)to[i]=from[i]/65535;}
function cornersIn(from,to){to.set(from);}
function cornersOut(from,to){to.set(from);}
const row=(type,Kind,size,stride,length,into,out)=>Object.freeze({type,Kind,size,stride,length,into,out});
export const SLIM=Object.freeze({
 directions:row('INT_2_10_10_10_REV',Int32Array,4,4,n=>n/3,directionsIn,directionsOut),
 colours:row('UNSIGNED_INT_2_10_10_10_REV',Uint32Array,4,4,n=>n/3,coloursIn,coloursOut),
 places:row('UNSIGNED_SHORT',Uint16Array,2,4,n=>n,partsIn,partsOut),
 pulls:row('UNSIGNED_SHORT',Uint16Array,4,8,n=>n,partsIn,partsOut),
 corners:row('UNSIGNED_SHORT',Uint16Array,1,2,n=>n,cornersIn,cornersOut)});
export const SLIM_FROM=512; // numbers; smaller shapes are not worth the trouble
/** Which short way of writing keeps these numbers? Null: they stay as they are. `countedInBytes`: somebody has already worked out where
 * each part begins (world-render-batches.mjs, world-render-views.mjs). */
export function slimKind(attribute,name,corners=false){
 const a=attribute.array;if(!a||!(a.length>=SLIM_FROM)||attribute.isInstancedBufferAttribute||attribute.isInterleavedBuffer||attribute.countedInBytes||attribute.normalized||attribute.usage!==35044)return null;
 if(corners)return a instanceof Uint32Array&&most(a)<65535?SLIM.corners:null;
 if(!(a instanceof Float32Array))return null;const n=attribute.itemSize;
 if(name==='normal')return n===3&&all(a,-1.001,1.001)?SLIM.directions:null;
 if(name==='color')return n===3&&all(a,0,1)?SLIM.colours:n===4&&all(a,0,1)?SLIM.pulls:null;
 if(/^uv\d?$/.test(name))return n===2&&all(a,0,1)?SLIM.places:null;
 return name==='skinWeight'&&n===4&&all(a,0,1)?SLIM.pulls:null;
}
/** The address says ?whole: nothing is shortened, to compare. */
export const WHOLE=typeof location!=='undefined'&&/[?&]whole\b/.test(location.search);
export function createSlimBuffers({renderer,kind=slimKind}){
 const state={made:0,savedMB:0,hold:WHOLE};let room=new ArrayBuffer(1<<20);
 // The short numbers are only on their way: they are written into one and the same place each time.
 const write=(k,array)=>{const n=k.length(array.length),bytes=n*k.Kind.BYTES_PER_ELEMENT;if(room.byteLength<bytes)room=new ArrayBuffer(bytes);const to=new k.Kind(room,0,n);k.into(array,to);return to;};
 const own={state,write,kind,
  /** Asked by the renderer for every new buffer. */
  choose(attribute,name,corners){const k=state.hold?null:kind(attribute,name,corners);if(!k)return null;state.made++;state.savedMB+=(attribute.array.byteLength-k.length(attribute.array.length)*k.Kind.BYTES_PER_ELEMENT)/1048576;return k;},
  /** The largest room is given back (after the ranch has opened). */
  done(){room=new ArrayBuffer(1<<16);}};
 renderer.info.slim=own;return own;
}
