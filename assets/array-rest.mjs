// The numbers of every shape (points, directions, colours …) lie twice in the memory of a phone: once in the page and once on the
// graphics card. After a quiet while the page lets its own copy go. Whoever asks for `attribute.array` afterwards gets it all the
// same: if somebody else still holds the old one, exactly that (WeakRef), else a new one with the numbers read back from the
// graphics card. So nothing in the game has to know about it; it only takes a moment, once.
export const ARRAY_REST=Object.freeze({quietFor:12000,smallest:2048,looksAFrame:150,naps:3,picture:1<<20});
export function createArrayRest({renderer,times=ARRAY_REST,now=()=>performance.now()}){
 const gl=renderer.getContext(),state={known:0,resting:0,restingMB:0,woken:0,wokenMB:0,wakeMs:0,longestMs:0,picturesMB:0,who:[]},list=[],notes=new WeakMap();let at=0;
 const forgotten=typeof FinalizationRegistry==='undefined'?null:new FinalizationRegistry(note=>{note.over=true;if(note.gone)gl.deleteBuffer(note.gone);if(note.asleep)count(note,-1);});
 const count=(note,n)=>{state.resting+=n;state.restingMB+=n*note.bytes/1048576;};
 const plain=(attribute,array)=>Object.defineProperty(attribute,'array',{value:array,writable:true,enumerable:true,configurable:true});
 function wake(attribute,note){
  let array=note.array.deref();
  if(!array){
   const t=now(),k=note.slim,short=k&&new k.Kind(k.length(note.length));array=new note.Kind(note.length);gl.bindBuffer(gl.COPY_READ_BUFFER,note.buffer);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,short||array);gl.bindBuffer(gl.COPY_READ_BUFFER,null);
   if(k)k.out(short,array); // written with fewer digits there (slim-buffers.mjs)
   const ms=now()-t;state.woken++;state.wokenMB+=note.bytes/1048576;state.wakeMs+=ms;state.longestMs=Math.max(state.longestMs,ms);if((times.tell||globalThis.__tellWakes)&&state.who.length<200)state.who.push([Math.round(now()),note.bytes,Math.round(ms*10)/10,new Error().stack]);
  }
  up(attribute,note);plain(attribute,array);return array;
 }
 function up(attribute,note){note.asleep=false;note.array=null;note.quiet=now();count(note,-1);if(note.gone){gl.deleteBuffer(note.gone);note.gone=null;}}
 function rest(attribute,note,data){
  const array=attribute.array;Object.assign(note,{asleep:true,naps:note.naps+1,buffer:data.buffer,slim:data.slim||null,Kind:array.constructor,length:array.length,bytes:array.byteLength,array:new WeakRef(array)});
  Object.defineProperty(attribute,'array',{configurable:true,enumerable:true,get(){return wake(attribute,note);},set(value){up(attribute,note);plain(attribute,value);}});count(note,1);
 }
 // The renderer tells of every buffer it makes and of every one it is about to throw away (WebGLAttributes).
 renderer.info.bufferMade=(attribute,data)=>{
  const old=notes.get(attribute);if(old&&!old.over){old.data=data;old.version=data.version;old.quiet=now();if(old.listed)return;}
  const note=old||{naps:0,asleep:false,over:false,gone:null};Object.assign(note,{attribute:new WeakRef(attribute),data,version:data.version,quiet:now(),listed:true});
  if(!old){notes.set(attribute,note);forgotten?.register(attribute,note);}list.push(note);
 };
 // A shape that is thrown away while its numbers rest may be taken up again: then they are still wanted. True: do not delete the buffer.
 renderer.info.bufferGone=attribute=>{const note=notes.get(attribute);if(!note)return false;note.data=null;if(!note.asleep)return false;note.gone=note.buffer;return true;};
 // The same for a picture that is made of numbers (the sky, the four layers of the ground) and that nobody reads on the page.
 const dropped=texture=>{const image=texture.image,bytes=image?.data?.byteLength||0;if(bytes>=times.picture){image.data=null;state.picturesMB+=bytes/1048576;}};
 return {state,
  picture(texture){if(!texture?.isTexture)return;const known=renderer.properties.get(texture),before=texture.onUpdate;if(texture.version>0&&known.__version===texture.version){dropped(texture);return;}texture.onUpdate=t=>{before?.(t);texture.onUpdate=before;dropped(t);};},
  /** What is known of one attribute (for tests). */
  about(attribute){const n=notes.get(attribute);return !n?'not on the card':n.asleep?'rests':n.changes>4?'changes often':n.naps>=times.naps?'woken often':!n.data?'thrown away':'waits';},
  /** Has the graphics card these numbers? */
  onCard(attribute){const n=notes.get(attribute);return !!n&&(n.asleep||!!n.data);},
  /** Once a frame while the player rides: looks at a few and lets go what nobody has changed for a while. */
  update(){
   if(!forgotten||gl.isContextLost())return;state.known=list.length;const t=now();
   for(let n=Math.min(times.looksAFrame,list.length);n>0&&list.length;n--){
    if(at>=list.length)at=0;const note=list[at],attribute=note.attribute.deref();
    if(!attribute||note.over||!note.data){list[at]=list[list.length-1];list.pop();note.listed=false;continue;}
    at++;if(note.asleep)continue;
    if(attribute.version!==note.version){note.version=attribute.version;note.quiet=t;note.changes=(note.changes||0)+1;continue;}
    if(note.changes>4||note.naps>=times.naps||t-note.quiet<times.quietFor*(1+3*note.naps))continue;
    const array=attribute.array;if(!array||!(array.byteLength>=times.smallest)||array.byteLength!==note.data.size||note.data.version!==attribute.version)continue;
    rest(attribute,note,note.data);
   }
  }};
}
