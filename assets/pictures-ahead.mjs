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
// There the worker sends the BYTES of a solid picture and not the picture itself: 2 ms for 2048 x 2048 instead of 19. It does
// the same with the pictures models bring along. On a phone or tablet (`halve`, small-memory.mjs) it leaves out the largest size
// at once, in the light and not in the numbers, as the graphics card does it, so the big one never gets there.
// Pictures with clear parts (leaves, hair) must be unpacked by Safari itself. On a phone they used to come all in the first real frame, 250 MB
// at the very moment when memory is fullest anyway; now a few at a time go up behind the loading picture, and the picture press makes
// them small before the next few come (`gently`).
// During the ride a big picture goes up in strips, one a frame (assets/picture-strips.mjs).
// The near form of trees, stones and undergrowth is put away until somebody comes close. Its pictures used to come all in the one
// frame in which it was first seen (seven of a tree: 190 ms). Now they go up beforehand, one at a time, while nothing else is wanted.
//
// `beforeDrawn(texture)`: for whoever has just loaded a big picture and is about to put it on (a horse that comes into
// sight wears a coat of 2048 x 2048, 50 to 60 ms at its first draw). The promise is kept when it is on the graphics card,
// at once where there is no helper or the loading picture still covers everything.
import {createPictureStrips,plainPicture} from './picture-strips.mjs?v=quick-load-1';
import {staysWhole} from './picture-press.mjs?v=hair-cuts-1';
let helper=null;
export const beforeDrawn=texture=>helper?helper.soon(texture):Promise.resolve(texture);
export const PICTURES_AHEAD=Object.freeze({pixels:64<<20,gently:24<<20,filesAtOnce:48,smallest:256*256,rideEvery:150,quietAfter:3000,quietEvery:500,patience:2500});
const isBitmap=t=>typeof ImageBitmap!=='undefined'&&t?.image instanceof ImageBitmap&&t.image.width>0&&plainPicture(t);
const isPicture=t=>typeof HTMLImageElement!=='undefined'&&t?.isTexture&&t.isRenderTargetTexture!==true&&t.image instanceof HTMLImageElement;
/** A picture that is only its file: loaded, but not unpacked before somebody draws it. (An ImageBitmap lies there unpacked: 16 MB for 2048 x 2048.) */
export async function pictureFromFile(file){
 const image=new Image(),url=URL.createObjectURL(file);
 try{await new Promise((yes,no)=>{image.onload=yes;image.onerror=()=>no(Error('Picture'));image.src=url;});}finally{image.onload=image.onerror=null;URL.revokeObjectURL(url);}
 image.file=file;return image;
}
// Whoever is always close to the eye keeps the finer pictures also where the scenery is lighter: rider, horse and tack.
const OWN=/akhal|coat|rain|rider|hair|head|face|body|jeans|eye|tack|saddle|bridle|\/horse|\/builder\/|menu/i;
// Every texture a material carries: its own properties and the uniforms of its compiled program.
export function texturesOf(material,uniforms,out=new Set()){
 const take=v=>{if(v?.isTexture)out.add(v);else if(Array.isArray(v))for(const x of v)if(x?.isTexture)out.add(x);};
 for(const k in material)take(material[k]);
 for(const k in uniforms||{})take(uniforms[k]?.value);
 return out;
}
/* runs in the worker */
export function halfPicture(from,width,height,srgb,to=new Uint8ClampedArray(width*height)){ // each pixel the mean of four, for colours the mean of their light
 const w=width>>1,h=height>>1,row=width*4;let o=0;
 if(srgb&&!halfPicture.light){const light=halfPicture.light=new Uint16Array(256),number=halfPicture.number=new Uint8Array(65536);
  for(let i=0;i<256;i++){const c=i/255;light[i]=Math.round(65535*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4));}
  for(let i=0;i<65536;i++){const c=i/65535;number[i]=Math.round(255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055));}}
 const {light,number}=halfPicture;
 for(let y=0;y<h;y++){let a=y*2*row,b=a+row;for(let x=0;x<w;x++,a+=8,b+=8){
  if(srgb){to[o]=number[light[from[a]]+light[from[a+4]]+light[from[b]]+light[from[b+4]]+2>>2];to[o+1]=number[light[from[a+1]]+light[from[a+5]]+light[from[b+1]]+light[from[b+5]]+2>>2];to[o+2]=number[light[from[a+2]]+light[from[a+6]]+light[from[b+2]]+light[from[b+6]]+2>>2];}
  else{to[o]=from[a]+from[a+4]+from[b]+from[b+4]+2>>2;to[o+1]=from[a+1]+from[a+5]+from[b+1]+from[b+5]+2>>2;to[o+2]=from[a+2]+from[a+6]+from[b+2]+from[b+6]+2>>2;}
  to[o+3]=from[a+3]+from[a+7]+from[b+3]+from[b+7]+2>>2;o+=4;}}
 return to;
}
function unpack(halfPicture){
 const room=typeof OffscreenCanvas!=='undefined',spare=[];let paper=null,brush=null;
 // Two at a time: the page may hand over many, but each one lies here in full size while it is worked on.
 const line=[];let busy=0;const go=()=>{while(busy<2&&line.length){busy++;one(line.shift()).then(()=>{busy--;go();});}};
 self.onmessage=e=>{if(e.data.back){if(spare.length<6)spare.push(e.data.back);}else{line.push(e.data);go();}};
 async function one({id,file,flip,bytes,halve,srgb}){
  try{
   const picture=await createImageBitmap(file,{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}),{width,height}=picture;
   if(!bytes||!room){self.postMessage({id,picture,room},[picture]);return;}
   if(!paper){paper=new OffscreenCanvas(width,height);brush=paper.getContext('2d',{willReadFrequently:true});}else if(paper.width!==width||paper.height!==height){paper.width=width;paper.height=height;}
   brush.globalCompositeOperation='copy';brush.drawImage(picture,0,0);picture.close();
   let data=brush.getImageData(0,0,width,height).data,w=width,h=height;
   while(halve&&w*h>=halve&&!(w&7)&&!(h&7)){const k=spare.findIndex(b=>b.byteLength===w*h),to=k>=0?new Uint8ClampedArray(spare.splice(k,1)[0]):undefined;data=halfPicture(data,w,h,srgb,to);w>>=1;h>>=1;}
   self.postMessage({id,room,picture:{bytes:new Uint8Array(data.buffer),width:w,height:h,halved:w!==width}},[data.buffer]);
  }catch(error){self.postMessage({id,error:String(error)});}
 }
}
// Several of them share the work, whoever has least to do gets the next picture; to the page they are one.
function startWorker(many=workersWanted()){
 if(typeof Worker==='undefined'||typeof createImageBitmap==='undefined')return null;
 try{
  const url=URL.createObjectURL(new Blob([halfPicture+';('+unpack+')(halfPicture)'],{type:'text/javascript'})),all=Array.from({length:many},()=>({worker:new Worker(url),work:0})),whose=new Map();URL.revokeObjectURL(url);
  const own={onmessage:null,onerror:null,
   postMessage(m,hand,size=1){const w=all.reduce((a,b)=>b.work<a.work?b:a);if(m.id!==undefined){w.work+=size;whose.set(m.id,[w,size]);}w.worker.postMessage(m,hand||[]);},
   terminate(){for(const w of all)w.worker.terminate();}};
  for(const w of all){w.worker.onmessage=e=>{const mine=whose.get(e.data.id);if(mine){whose.delete(e.data.id);w.work-=mine[1];}own.onmessage?.(e);};w.worker.onerror=e=>own.onerror?.(e);}
  return own;
 }catch{return null;}
}
const workersWanted=()=>{const asked=typeof location!=='undefined'&&/[?&]workers=(\d)/.exec(location.search);return asked?Math.max(1,+asked[1]):2;};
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
export function createPicturesAhead({renderer,worker=startWorker(),now=()=>performance.now(),times=PICTURES_AHEAD,sample=SAMPLE_URL,file=askFile,first=true,halve=0,scenery=0,strips=createPictureStrips({renderer})}={}){
 const waiting=[],here=[],gently=[],out=new Map(),known=new WeakSet(),given=new WeakSet(),early=new WeakSet(),unseen=new Set();let number=0,unpacking=0,trusted=null,last=0,covered=true,calm=0;
 const state={on:!!worker,trusted:null,solidOnly:false,bytes:false,strips:false,left:0,unpacked:0,used:0,late:0,failed:0,clear:0,gently:0,quiet:0,uploadMs:0};
 let testing=false;const count=()=>{state.left=state.on?waiting.length+out.size+gently.length+(testing?1:0):0;};
 const off=()=>{state.on=false;waiting.length=here.length=gently.length=0;for(const j of out.values()){j.off=true;j.done?.();}worker?.terminate?.();count();};
 const uploaded=t=>{const p=renderer.properties;return p.get(t).__version===t.version||p.get(t.source).__version===t.source.version;};
 const wanted=t=>t.version>0&&t.image.complete&&t.image.naturalWidth*t.image.naturalHeight>=times.smallest&&Math.max(t.image.naturalWidth,t.image.naturalHeight)<=(renderer.capabilities?.maxTextureSize||4096)&&(!!t.image.file||/^(https?|capacitor):/.test(t.image.currentSrc||t.image.src));
 // A model's picture was unpacked when the model was read, but its file is still there (three.module.js, ImageBitmapLoader).
 const fromModel=t=>state.bytes&&isBitmap(t)&&!!t.image.file&&t.version>0&&t.image.width*t.image.height>=times.smallest;
 const halves=t=>halve&&t.generateMipmaps&&t.minFilter!==1003&&t.minFilter!==1006&&!staysWhole(t)?scenery&&!OWN.test((t.name||'')+(isBitmap(t)?'':t.image.currentSrc||t.image.src||''))?scenery:halve:0;
 // Does a packed pixel arrive on the graphics card exactly as it is in the file? `inStrips`: also row by row?
 // The graphics card writes them down when it gets there; to stand and wait for it cost a third of a second.
 function askBytes(picture,inStrips=false){
  const gl=renderer.getContext(),tex=gl.createTexture(),frame=gl.createFramebuffer(),note=gl.createBuffer();
  try{
   renderer.state.bindTexture(gl.TEXTURE_2D,tex,gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,2,2);if(inStrips)for(let y=0;y<2;y++)strips.strip(picture,y,1);else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,picture);
   renderer.state.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,note);gl.bufferData(gl.PIXEL_PACK_BUFFER,16,gl.STREAM_READ);gl.readPixels(0,0,2,2,gl.RGBA,gl.UNSIGNED_BYTE,0);
  }finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);renderer.state.bindFramebuffer(gl.FRAMEBUFFER,null);renderer.state.unbindTexture();gl.deleteFramebuffer(frame);gl.deleteTexture(tex);}
  return note;
 }
 function sameBytes(note){
  const gl=renderer.getContext(),bytes=new Uint8Array(16);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,note);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,bytes);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteBuffer(note);
  // The worker has turned it over; the graphics card must not turn it back (the standard says so).
  const want=[...SAMPLE[1],...SAMPLE[0]];if(want.every((v,i)=>bytes[i]===v))return 'all';
  // The solid pixel exactly, the half-clear ones nearly (the last one, 3 of 255, may have become anything).
  return want.slice(0,4).every((v,i)=>bytes[i]===v)&&want.slice(4,12).every((v,i)=>Math.abs(bytes[i+4]-v)<=3)&&bytes[15]===want[15]?'solid':'';
 }
 function examine(job,picture,room){
  const gl=renderer.getContext();let whole=null,inStrips=null,fence=null;
  try{if(picture){whole=askBytes(picture);if(strips)inStrips=askBytes(picture,true);fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}}catch{}picture?.close?.();
  const look=()=>{
   if(job.off||!state.on)return;
   if(fence&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){setTimeout(look,8);return;}
   let ok=false;testing=false;
   try{const how=fence?sameBytes(whole):'';ok=!!how;state.solidOnly=how==='solid';state.strips=ok&&!!inStrips&&!!sameBytes(inStrips);}catch{}
   trusted=state.trusted=ok;state.bytes=ok&&!!room&&(state.solidOnly||halve>0);if(!ok)off();pump();
  };
  testing=true;look();count();
 }
 // Something else may have happened to it meanwhile: then the ordinary way is right.
 const same=({texture,url,model,bitmap,version,flip})=>(model?texture.image===model&&(bitmap||texture.flipY===flip):isPicture(texture)&&texture.flipY===flip&&(texture.image.currentSrc||texture.image.src)===url)&&texture.version===version&&!uploaded(texture);
 function upload(job,picture){
  if(!same(job)){state.late++;return;}
  const {texture}=job,t=now(),source=texture.source,image=source.data;
  try{source.data=picture;renderer.initTexture(texture);state.used++;}finally{source.data=image;}
  state.uploadMs+=now()-t;
 }
 // The file first (small, several at a time), then its pixels (16 MB for a big one, so only a few at a time).
 // Bytes that have done their work go back to the worker: 16 MB would otherwise lie about until somebody clears up.
 const spent=picture=>{if(picture?.close)picture.close();else if(picture?.halved&&picture.bytes.byteLength){const back=picture.bytes.buffer;worker.postMessage({back},[back]);}};
 // `model`: a picture whose file is at hand, unpacked already (bitmap) or not (pictureFromFile, and the models' pictures in Safari's engine).
 const letter=texture=>{const {image}=texture,bitmap=isBitmap(texture),model=bitmap||image.file?image:null;return {texture,model,bitmap,url:model?'':image.currentSrc||image.src,flip:!bitmap&&texture.flipY,version:texture.version,halve:halves(texture),srgb:texture.colorSpace==='srgb'};};
 function send(job){
  const id=++number;out.set(id,job);
  const on=(bytes,clear)=>{if(job.off||!state.on)return;here.push({id,file:bytes,flip:job.flip,...state.bytes&&!clear&&!job.test&&plainPicture(job.texture)&&{bytes:true,halve:job.halve,srgb:job.srgb}});hand();};
  (job.model?Promise.resolve(job.model.file):file(job.url)).then(bytes=>{if(!state.solidOnly&&!state.bytes||job.test){on(bytes);return;}
   bytes.slice(0,32).arrayBuffer().then(b=>solidFile(new Uint8Array(b))).then(solid=>{if(solid)on(bytes);else if(!state.solidOnly&&!job.bitmap)on(bytes,true);else if(!job.off)answer({id,leave:true});},error=>{if(!job.off)answer({id,error:String(error)});});},error=>{if(!job.off)answer({id,error:String(error)});});
 }
 // So many bytes of pixels may be on their way at once: four pictures of 2048 x 2048, or many small ones. The page is busy while the
 // ranch is built and looks at its post only every second or two, so few at a time would leave the worker without work.
 const weight=new Map(),weigh=({texture,model,halve})=>{const im=model||texture?.image,n=im?(im.naturalWidth||im.width)*(im.naturalHeight||im.height)*4:0;return halve&&n/4>=halve?n/4:n;};
 function hand(){while(here.length){const w=weigh(out.get(here[0].id)||{});if(unpacking&&unpacking+w>(halve?times.pixels/2:times.pixels))break;unpacking+=w;weight.set(here[0].id,w);worker.postMessage(here.shift(),[],w);}}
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
   const t=waiting.shift();if(uploaded(t)||!(isPicture(t)?wanted(t):fromModel(t))){given.add(t);continue;}
   send(letter(t));
  }
  count();
 }
 function answer({id,picture,error,leave,room}){
  const job=out.get(id);out.delete(id);
  if(state.strips&&!covered&&picture&&job?.texture&&!job.off&&state.on&&plainPicture(job.texture)){
   state.unpacked++;strips.fill(job.texture,picture,()=>same(job)).then(ok=>{state[ok?'used':'late']++;spent(picture);given.add(job.texture);job.done?.();});pump();return;
  }
  if(leave&&halve&&covered&&!job.done){state.clear++;gently.push(job.texture);pump();return;}
  if(job?.texture)given.add(job.texture);
  if(leave){state.clear++;if(early.has(job.texture)&&same(job))try{renderer.initTexture(job.texture);}catch(problem){console.warn('Picture ahead',problem);}job.done?.();pump();return;} // (Safari, clear parts: one alone, instead of a whole tree at once)
  try{take(job,picture,error,room);}finally{job?.done?.();}
 }
 function take(job,picture,error,room){
  if(!job||job.off||!state.on){spent(picture);count();return;}
  if(job.test){examine(job,picture,room);return;}
  if(error){state.failed++;if(state.failed>5)off();}
  else{state.unpacked++;try{upload(job,picture);}catch(problem){state.failed++;console.warn('Picture ahead',problem);}finally{spent(picture);}}
  pump();
 }
 function sendGently(){
  for(let room=times.gently;gently.length&&(room>0||!covered);){
   const t=gently.shift();given.add(t);if(!covered||!t.image||t.version===0||uploaded(t))continue; // in the ride each comes with its first draw
   const at=now();try{renderer.initTexture(t);state.gently++;}catch(problem){console.warn('Picture ahead',problem);}state.uploadMs+=now()-at;room-=weigh({texture:t});
  }
 }
 if(worker){
  worker.onmessage=e=>{const {id}=e.data;unpacking-=weight.get(id)||0;weight.delete(id);answer(e.data);hand();};
  worker.onerror=off;send({test:true,url:sample,flip:true});count();
 }
 const own={state,
  // Is this picture on its way here, or will it be? Then nobody else needs to send it. One that had its turn is no longer ours.
  takes:t=>state.on&&(isPicture(t)&&!given.has(t)&&wanted(t)||bitmaps.has(t)||fromModel(t)&&!given.has(t)&&!uploaded(t)),
  // `materials`: the surfaces met since the last call, with the objects that wear them.
  add(materials){for(const x of materials)unseen.add(x);},
  update(hidden){
   if(hidden)calm=0;else if(!calm)calm=now()+times.quietAfter;
   covered=hidden;if(!state.on)return;
   const quiet=!covered&&trusted===true&&now()>=calm&&!waiting.length&&!out.size&&!bitmaps.size&&!strips?.state.left;let ahead=null;
   for(const x of unseen){
    const {material,object}=x;let shown=true;for(let o=object;o;o=o.parent)if(!o.visible){shown=false;break;}
    if(!object.parent){unseen.delete(x);for(const t of texturesOf(material))if(!known.has(t))given.add(t);continue;}if(!shown){if(quiet&&!ahead&&object.isInstancedMesh)ahead=x.ahead===undefined?x:null;continue;} // nobody pays for what is put away, but for scenery that waits for its turn
    const compiled=renderer.properties.get(material).uniforms;if(!compiled)continue;
    let open=false;
    for(const t of texturesOf(material,compiled)){
     if(known.has(t)||t.isRenderTargetTexture)continue;
     if(t.image===undefined||t.image===null||t.version===0){open=true;continue;} // its file has not arrived
     known.add(t);if(!uploaded(t)&&(isPicture(t)?wanted(t):fromModel(t)))waiting.push(t);else if(!covered&&bigBitmap(t))bitmap(t);
    }
    if(!open)unseen.delete(x);
   }
   if(ahead){
    const t=[...texturesOf(ahead.material,renderer.properties.get(ahead.material).uniforms)].find(t=>!known.has(t)&&!t.isRenderTargetTexture&&t.image&&t.version>0&&!uploaded(t)&&(isPicture(t)?wanted(t):fromModel(t)||bigBitmap(t)));
    if(t){known.add(t);early.add(t);calm=now()+times.quietEvery;state.quiet++;if(isPicture(t)||fromModel(t))waiting.push(t);else bitmap(t);}else if([...texturesOf(ahead.material)].some(t=>!known.has(t)&&!t.isRenderTargetTexture&&!t.image)){unseen.delete(ahead);unseen.add(ahead);calm=now()+times.quietEvery;}else ahead.ahead=true; // a file is still on its way: the others first; or all are there
   }
   // Asked for behind the loading picture by somebody who was not to be seen there (a horse on the pasture, say).
   if(!covered&&later.size&&!out.size&&!strips?.state.left)for(const t of later){later.delete(t);if(t.version>0&&!uploaded(t)&&(!isPicture(t)||wanted(t))){own.soon(t);break;}}
   sendGently();pump();
  },
  soon(texture){
   if(covered){later.add(texture);return Promise.resolve(texture);}
   const model=trusted===true&&state.on&&fromModel(texture)&&!uploaded(texture);if(!model&&bigBitmap(texture))return bitmap(texture);
   if(!state.on||trusted!==true||uploaded(texture)||!model&&(!isPicture(texture)||!wanted(texture)))return Promise.resolve(texture);
   known.add(texture);const i=waiting.indexOf(texture);if(i>=0)waiting.splice(i,1);
   return new Promise(kept=>{
    const late=setTimeout(()=>kept(texture),times.patience);
    send({...letter(texture),done(){clearTimeout(late);kept(texture);}});count();
   });
  }};
 if(first)helper=own;return own;
}
