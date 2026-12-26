// The ranch is drawn in a few large pieces (world-render-batches.mjs), but the thousands of small shapes they were made of stay in the
// page as their owners: 3,200 of them, 265 MB of numbers on a phone, and hardly ever does anybody read one again. Other shapes belong to
// something that is put away. Where memory is small such numbers are folded: a point to a fifth of a millimetre or so in 6 bytes instead
// of 12, a direction in 4 instead of 12, a place on a picture in 4 instead of 8, corners in 2 instead of 4. Whoever asks for
// `attribute.array` gets them unfolded, or the old ones if somebody still holds those. Nothing in the game has to know about it.
// What lies on the graphics card is not touched here: array-rest.mjs looks after that.
import {slimKind,WHOLE} from './slim-buffers.mjs?v=phone-peak-1';
export const FOLDING=Object.freeze({smallest:1536,lookEvery:20000,quiet:15000,aFrame:1.2,most:12});
// How far the folded numbers may be from the real ones, half a step: metres for points, picture widths for places.
const STEP={position:.0006,uv:1/8192,uv1:1/8192,uv2:1/8192};
const notes=new WeakMap();let lent=new ArrayBuffer(1<<16);
const lend=(Kind,length)=>{const bytes=length*Kind.BYTES_PER_ELEMENT;if(lent.byteLength<bytes)lent=new ArrayBuffer(Math.ceil(bytes*1.3/8)*8);return new Kind(lent,0,length);};
/** The numbers of a shape only for a moment, until the next call: folded ones stay folded. */
export const numbersOf=attribute=>{const note=notes.get(attribute);if(!note)return attribute.array;const old=note.array.deref();if(old)return old;const to=lend(note.Kind,note.length);unfold(note,to);return to;};
/* Numbers of `size` in a row, each of them between its own smallest and largest. */
function measure(a,size,low,high){for(let k=0;k<size;k++){let l=Infinity,h=-Infinity;for(let i=k;i<a.length;i+=size){const v=a[i];if(v<l)l=v;if(v>h)h=v;if(v!==v)return false;}low[k]=l;high[k]=h;}return true;}
function between(a,size,low,step,to){for(let k=0;k<size;k++){const l=low[k],f=step[k]?1/step[k]:0;for(let i=k;i<a.length;i+=size)to[i]=Math.round((a[i]-l)*f);}}
function unbetween(from,size,low,step,to){for(let k=0;k<size;k++){const l=low[k],s=step[k];for(let i=k;i<to.length;i+=size)to[i]=l+from[i]*s;}}
const unfold=(note,to)=>{if(note.slim)note.slim.out(note.short,to);else unbetween(note.short,note.size,note.low,note.step,to);};
/** The folded numbers of one attribute, or null when they cannot be folded well enough. */
export function foldNumbers(attribute,name,corners=false){
 const a=attribute.array,slim=slimKind(attribute,name,corners);
 if(slim){const short=new slim.Kind(slim.length(a.length));slim.into(a,short);return {slim,short};}
 const most=STEP[name];if(!most||corners||!(a instanceof Float32Array)||attribute.normalized)return null;
 const size=attribute.itemSize,low=new Float64Array(size),high=new Float64Array(size);if(!measure(a,size,low,high))return null;
 const step=high.map((h,k)=>(h-low[k])/65535);if(step.some(s=>!(s<=most)))return null;
 const short=new Uint16Array(a.length);between(a,size,low,step,short);return {slim:null,short,size,low,step};
}
export function createShapeFolds({onCard=()=>false,scene,now=()=>performance.now(),times=FOLDING}={}){
 const state={folded:0,savedMB:0,opened:0,openMs:0,longestMs:0,cannot:0,looks:0,who:[],hold:WHOLE},same=new WeakMap(),seen=new WeakMap();let waiting=[],looked=-Infinity;
 const plain=(attribute,array)=>Object.defineProperty(attribute,'array',{value:array,writable:true,enumerable:true,configurable:true});
 const up=(attribute,note)=>{notes.delete(attribute);state.folded--;state.savedMB-=note.saved;const s=seen.get(attribute);s.at=now();s.times++;};
 function open(attribute,note){
  let array=note.array.deref();
  if(!array){const t=now();array=new note.Kind(note.length);unfold(note,array);const ms=now()-t;state.opened++;state.openMs+=ms;state.longestMs=Math.max(state.longestMs,ms);if(globalThis.__tellWakes&&state.who.length<200)state.who.push([Math.round(now()),note.length,Math.round(ms*10)/10,new Error().stack]);}
  up(attribute,note);plain(attribute,array);return array;
 }
 function fold(attribute,name,corners){
  let s=seen.get(attribute);if(!s)seen.set(attribute,s={at:-Infinity,times:0,never:false});if(s.never||s.times>=times.most||notes.has(attribute)||attribute.isInterleavedBufferAttribute||attribute.isInstancedBufferAttribute||attribute.usage!==35044||onCard(attribute))return false;
  const array=attribute.array;if(!array||!(array.byteLength>=times.smallest))return false;
  let made=same.get(array);if(!made)same.set(array,made=foldNumbers(attribute,name,corners)||'cannot'); // two attributes may share their numbers
  if(made==='cannot'){s.never=true;state.cannot++;return false;}
  const note={...made,Kind:array.constructor,length:array.length,array:new WeakRef(array),saved:(array.byteLength-made.short.byteLength)/1048576};notes.set(attribute,note);state.folded++;state.savedMB+=note.saved;
  Object.defineProperty(attribute,'array',{configurable:true,enumerable:true,get(){return open(attribute,note);},set(value){up(attribute,note);plain(attribute,value);}});return true;
 }
 // Of a mesh that is not drawn itself: a member of a large piece (cullState 1, see world-render-batches.mjs) or put away.
 function parts(all){
  const list=[],met=new Set();state.looks++;
  const walk=(o,shown)=>{shown=shown&&o.visible;const g=o.geometry;
   if(g?.attributes&&!met.has(g)&&(all||!shown||o.renderRecord?.entry?.baked)){met.add(g);for(const name in g.attributes)list.push([g.attributes[name],name,false]);if(g.index)list.push([g.index,'',true]);}
   for(const c of o.children)walk(c,shown);};
  walk(scene(),true);return list;
 }
 return {state,fold,
  /**
   * Many at once, behind the loading picture. Just before the first real frame: what is not drawn itself. `all`, just after it: whatever has
   * not come into view either (its first draw unfolds it, about a millisecond for a big one).
   */
  now(all=false){if(state.hold)return;for(const p of parts(all))fold(...p);looked=now();},
  /** Once a frame while the player rides: a few of those that were opened, or whose owner has been put away since. */
  update(){
   if(state.hold)return;const t=now();if(t-looked>times.lookEvery&&!waiting.length){looked=t;waiting=parts(true);}
   while(waiting.length){const p=waiting.pop(),s=seen.get(p[0]);if(s&&(s.never||t-s.at<times.quiet*(1+s.times)))continue;if(fold(...p)&&now()-t>times.aFrame)break;if(now()-t>times.aFrame)break;}
  }};
}
