// A picture that three.js loaded as an <img> is unpacked at its first draw, on the page's main thread: 30 to 180 ms
// each, about 130 of them before the first ride (4.4 s of the start on this Mac) and more during it. Here a worker
// unpacks them beside the page as soon as a surface that wears them is known, and the main thread only hands the
// finished pixels to the graphics card (3 to 10 ms). The texture keeps its <img>; only the upload is different.
//
// THE PAGE ASKS FOR THE FILE, NOT THE WORKER, and with the ordinary rules. sw.js knows which build a page belongs to,
// but not whose helper a worker is; a worker that asked for itself got the browser's own, older copy of a picture that
// an update had changed under the same address. So the worker is handed the bytes and never sees an address.
//
// Before the first use a tiny picture with half-clear pixels is sent the same way and read back. When a browser does
// not return exactly the bytes that were packed, this stays off and pictures are unpacked at their first draw as before.
// Safari gives solid pixels back exactly and half-clear ones a little changed (it takes the clearness in and out again, and
// what lies under a clear pixel is lost: dark rims round every leaf). There only files without any clearness go this way.
// During the ride a big picture goes up in strips, one a frame (assets/picture-strips.mjs).
//
// `beforeDrawn(texture)`: for whoever has just loaded a big picture and is about to put it on (a horse that comes into
// sight wears a coat of 2048 x 2048, 50 to 60 ms at its first draw). The promise is kept when it is on the graphics card,
// at once where there is no helper or the loading picture still covers everything.
import {createPictureStrips,plainPicture} from './picture-strips.mjs?v=no-hitch-1';
let helper=null;
export const beforeDrawn=texture=>helper?helper.soon(texture):Promise.resolve(texture);
export const PICTURES_AHEAD=Object.freeze({atOnce:4,filesAtOnce:8,smallest:256*256,rideEvery:150,patience:2500});
const isBitmap=t=>typeof ImageBitmap!=='undefined'&&t?.image instanceof ImageBitmap&&t.image.width>0&&plainPicture(t);
const isPicture=t=>typeof HTMLImageElement!=='undefined'&&t?.isTexture&&t.isRenderTargetTexture!==true&&t.image instanceof HTMLImageElement;
// Every texture a material carries: its own properties and the uniforms of its compiled program.
export function texturesOf(material,uniforms,out=new Set()){
 const take=v=>{if(v?.isTexture)out.add(v);else if(Array.isArray(v))for(const x of v)if(x?.isTexture)out.add(x);};
 for(const k in material)take(material[k]);
 for(const k in uniforms||{})take(uniforms[k]?.value);
 return out;
}
/* runs in the worker */
function unpack(){
 self.onmessage=async e=>{const {id,file,flip}=e.data;
  try{
   const picture=await createImageBitmap(file,{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
   self.postMessage({id,picture},[picture]);
  }catch(error){self.postMessage({id,error:String(error)});}
 };
}
function startWorker(){
 if(typeof Worker==='undefined'||typeof createImageBitmap==='undefined')return null;
 try{const url=URL.createObjectURL(new Blob(['('+unpack+')()'],{type:'text/javascript'})),w=new Worker(url);URL.revokeObjectURL(url);return w;}catch{return null;}
}
const askFile=async url=>{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return r.blob();};
// Has this file (its first bytes) no room for clear pixels at all? What is not known counts as clear.
export function solidFile(b){
 if(b[0]===0xFF&&b[1]===0xD8)return true;                                                             // JPEG
 const word=i=>String.fromCharCode(b[i],b[i+1],b[i+2],b[i+3]);
 if(b.length>=30&&word(0)==='RIFF'&&word(8)==='WEBP'){const kind=word(12);return kind==='VP8 '||kind==='VP8X'&&!(b[20]&0x10)||kind==='VP8L'&&!(b[24]&0x10);}
 return false;
}
// Two rows, two half-clear and one nearly clear pixel: (200,100,50,128) (7,250,90,3) / (0,0,255,255) (13,14,15,77)
export const SAMPLE=[[200,100,50,128,7,250,90,3],[0,0,255,255,13,14,15,77]];
const SAMPLE_URL='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAGklEQVR4nGM4kWLUwP4ripmBgeH/f14+fl8AOVUFssByDuoAAAAASUVORK5CYII=';
export function createPicturesAhead({renderer,worker=startWorker(),now=()=>performance.now(),times=PICTURES_AHEAD,sample=SAMPLE_URL,file=askFile,first=true,strips=createPictureStrips({renderer})}={}){
 const waiting=[],here=[],out=new Map(),known=new WeakSet(),given=new WeakSet(),unseen=new Set();let number=0,unpacking=0,trusted=null,last=0,covered=true;
 const state={on:!!worker,trusted:null,solidOnly:false,strips:false,left:0,unpacked:0,used:0,late:0,failed:0,clear:0,uploadMs:0};
 const count=()=>{state.left=state.on?waiting.length+out.size:0;};
 const off=()=>{state.on=false;waiting.length=here.length=0;for(const j of out.values()){j.off=true;j.done?.();}worker?.terminate?.();count();};
 const uploaded=t=>{const p=renderer.properties;return p.get(t).__version===t.version||p.get(t.source).__version===t.source.version;};
 const wanted=t=>t.version>0&&t.image.complete&&t.image.naturalWidth*t.image.naturalHeight>=times.smallest&&Math.max(t.image.naturalWidth,t.image.naturalHeight)<=(renderer.capabilities?.maxTextureSize||4096)&&/^https?:/.test(t.image.currentSrc||t.image.src);
 // Does a packed pixel arrive on the graphics card exactly as it is in the file? `inStrips`: also row by row?
 function sameBytes(picture,inStrips=false){
  const gl=renderer.getContext(),tex=gl.createTexture(),frame=gl.createFramebuffer(),bytes=new Uint8Array(16);
  try{
   renderer.state.bindTexture(gl.TEXTURE_2D,tex,gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,2,2);if(inStrips)for(let y=0;y<2;y++)strips.strip(picture,y,1);else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,picture);
   renderer.state.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.readPixels(0,0,2,2,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  }finally{renderer.state.bindFramebuffer(gl.FRAMEBUFFER,null);renderer.state.unbindTexture();gl.deleteFramebuffer(frame);gl.deleteTexture(tex);}
  // The worker has turned it over; the graphics card must not turn it back (the standard says so).
  const want=[...SAMPLE[1],...SAMPLE[0]];if(want.every((v,i)=>bytes[i]===v))return 'all';
  // The solid pixel exactly, the half-clear ones nearly (the last one, 3 of 255, may have become anything).
  return want.slice(0,4).every((v,i)=>bytes[i]===v)&&want.slice(4,12).every((v,i)=>Math.abs(bytes[i+4]-v)<=3)&&bytes[15]===want[15]?'solid':'';
 }
 // Something else may have happened to it meanwhile: then the ordinary way is right.
 const same=({texture,url,version,flip})=>isPicture(texture)&&texture.version===version&&texture.flipY===flip&&(texture.image.currentSrc||texture.image.src)===url&&!uploaded(texture);
 function upload(job,picture){
  if(!same(job)){state.late++;return;}
  const {texture}=job,t=now(),source=texture.source,image=source.data;
  try{source.data=picture;renderer.initTexture(texture);state.used++;}finally{source.data=image;}
  state.uploadMs+=now()-t;
 }
 // The file first (small, several at a time), then its pixels (16 MB for a big one, so only a few at a time).
 function send(job){
  const id=++number;out.set(id,job);
  const on=bytes=>{if(job.off||!state.on)return;here.push({id,file:bytes,flip:job.flip});hand();};
  file(job.url).then(bytes=>{if(!state.solidOnly||job.test){on(bytes);return;}
   bytes.slice(0,32).arrayBuffer().then(b=>solidFile(new Uint8Array(b))).then(solid=>{if(solid)on(bytes);else if(!job.off)answer({id,leave:true});},error=>{if(!job.off)answer({id,error:String(error)});});},error=>{if(!job.off)answer({id,error:String(error)});});
 }
 function hand(){while(here.length&&unpacking<times.atOnce){unpacking++;worker.postMessage(here.shift());}}
 // Pictures that somebody else has unpacked already (ImageBitmap) only need the strips.
 const bitmaps=new Map(),later=new Set(),bigBitmap=t=>state.strips&&isBitmap(t)&&t.image.width*t.image.height>=times.smallest&&!uploaded(t);
 function bitmap(t){
  if(!bitmaps.has(t)){const {version,image}=t;bitmaps.set(t,strips.fill(t,image,()=>t.version===version&&t.image===image&&image.width>0&&!uploaded(t)).then(()=>{bitmaps.delete(t);return t;}));}
  return bitmaps.get(t);
 }
 function pump(){
  if(!state.on||trusted!==true){count();return;}
  const most=covered?times.filesAtOnce:1;
  while(out.size<most&&waiting.length){
   if(!covered){if(now()-last<times.rideEvery)break;last=now();}
   const t=waiting.shift();if(!isPicture(t)||uploaded(t)||!wanted(t)){given.add(t);continue;}
   send({texture:t,url:t.image.currentSrc||t.image.src,flip:t.flipY,version:t.version});
  }
  count();
 }
 function answer({id,picture,error,leave}){
  const job=out.get(id);out.delete(id);
  if(state.strips&&!covered&&picture&&job?.texture&&!job.off&&state.on&&plainPicture(job.texture)){
   state.unpacked++;strips.fill(job.texture,picture,()=>same(job)).then(ok=>{state[ok?'used':'late']++;picture.close?.();given.add(job.texture);job.done?.();});pump();return;
  }
  if(job?.texture)given.add(job.texture);
  if(leave){state.clear++;job.done?.();pump();return;}
  try{take(job,picture,error);}finally{job?.done?.();}
 }
 function take(job,picture,error){
  if(!job||job.off||!state.on){picture?.close?.();count();return;}
  if(job.test){let ok=false;try{const how=picture?sameBytes(picture):'';ok=!!how;state.solidOnly=how==='solid';state.strips=ok&&!!strips&&!!sameBytes(picture,true);}catch{}picture?.close?.();trusted=state.trusted=ok;if(!ok)off();pump();return;}
  if(error){state.failed++;if(state.failed>5)off();}
  else{state.unpacked++;try{upload(job,picture);}catch(problem){state.failed++;console.warn('Picture ahead',problem);}finally{picture.close?.();}}
  pump();
 }
 if(worker){
  worker.onmessage=e=>{unpacking--;answer(e.data);hand();};
  worker.onerror=off;send({test:true,url:sample,flip:true});count();
 }
 const own={state,
  // Is this picture on its way here, or will it be? Then nobody else needs to send it. One that had its turn is no longer ours.
  takes:t=>state.on&&(isPicture(t)&&!given.has(t)&&wanted(t)||bitmaps.has(t)),
  // `materials`: the surfaces met since the last call, with the objects that wear them.
  add(materials){for(const x of materials)unseen.add(x);},
  update(hidden){
   covered=hidden;if(!state.on)return;
   for(const x of unseen){
    const {material,object}=x;let shown=true;for(let o=object;o;o=o.parent)if(!o.visible){shown=false;break;}
    if(!object.parent){unseen.delete(x);for(const t of texturesOf(material))if(!known.has(t))given.add(t);continue;}if(!shown)continue; // nobody pays for what is put away
    const compiled=renderer.properties.get(material).uniforms;if(!compiled)continue;
    let open=false;
    for(const t of texturesOf(material,compiled)){
     if(known.has(t)||t.isRenderTargetTexture)continue;
     if(t.image===undefined||t.image===null||t.version===0){open=true;continue;} // its file has not arrived
     known.add(t);if(isPicture(t)&&!uploaded(t)&&wanted(t))waiting.push(t);else if(!covered&&bigBitmap(t))bitmap(t);
    }
    if(!open)unseen.delete(x);
   }
   // Asked for behind the loading picture by somebody who was not to be seen there (a horse on the pasture, say).
   if(!covered&&later.size&&!out.size&&!strips?.state.left)for(const t of later){later.delete(t);if(t.version>0&&!uploaded(t)&&(!isPicture(t)||wanted(t))){own.soon(t);break;}}
   pump();
  },
  soon(texture){
   if(covered){later.add(texture);return Promise.resolve(texture);}
   if(bigBitmap(texture))return bitmap(texture);
   if(!state.on||trusted!==true||!isPicture(texture)||uploaded(texture)||!wanted(texture))return Promise.resolve(texture);
   known.add(texture);const i=waiting.indexOf(texture);if(i>=0)waiting.splice(i,1);
   return new Promise(kept=>{
    const late=setTimeout(()=>kept(texture),times.patience);
    send({texture,url:texture.image.currentSrc||texture.image.src,flip:texture.flipY,version:texture.version,done(){clearTimeout(late);kept(texture);}});count();
   });
  }};
 if(first)helper=own;return own;
}
