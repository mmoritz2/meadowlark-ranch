// A big picture handed to the graphics card in one piece holds a ride up: 40 to 70 ms for a coat of 2048 x 2048, because
// its 16 MB go through a channel that has to be emptied first. In strips of at most 2 MB, one a frame, each takes half a
// millisecond. The strips go to a texture of their own; only when it is complete the renderer takes it over
// (`source.filled`, a Meadowlark patch in WebGLTextures). So nobody ever sees half a picture: whatever is drawn before that
// moment gets its picture from the renderer in the ordinary way, and the strips are thrown away.
const RGBA_FORMAT=1023,BYTES=1009;
export const PICTURE_STRIPS=Object.freeze({bytes:2<<20});
/** Plain pictures only: four bytes a pixel, no ready-made smaller ones, no other target than an ordinary 2D texture. */
export const plainPicture=t=>!!t?.isTexture&&!t.isCubeTexture&&!t.isDataArrayTexture&&!t.isData3DTexture&&!t.isCompressedTexture&&!t.isDataTexture&&!t.isDepthTexture&&!t.isVideoTexture&&!t.isRenderTargetTexture&&!t.isFramebufferTexture
 &&t.format===RGBA_FORMAT&&t.type===BYTES&&!t.internalFormat&&!t.premultiplyAlpha&&!(t.mipmaps?.length)&&(!t.colorSpace||t.colorSpace==='srgb');
export function createPictureStrips({renderer,frame=f=>requestAnimationFrame(f),times=PICTURE_STRIPS}){
 const gl=renderer.getContext(),jobs=[],state={done:0,dropped:0,strips:0,left:0,most:0};let running=false;
 // One strip of `picture` (an ImageBitmap that is already the right way up, or its bytes with width and height) into the texture that is bound.
 function strip(picture,y,rows){
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  if(picture.bytes){gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,picture.width,rows,gl.RGBA,gl.UNSIGNED_BYTE,picture.bytes,y*picture.width*4);return;}
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y);
  try{gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,picture.width,rows,gl.RGBA,gl.UNSIGNED_BYTE,picture);}finally{gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);}
 }
 const bind=t=>renderer.state.bindTexture(gl.TEXTURE_2D,t,gl.TEXTURE0),smaller=t=>t.generateMipmaps&&t.minFilter!==1003&&t.minFilter!==1006;
 function room(texture,width,height){const t=gl.createTexture();bind(t);gl.texStorage2D(gl.TEXTURE_2D,smaller(texture)?Math.floor(Math.log2(Math.max(width,height)))+1:1,texture.colorSpace==='srgb'?gl.SRGB8_ALPHA8:gl.RGBA8,width,height);return t;}
 function end(job,ok){jobs.shift();state.left=jobs.length;state[ok?'done':'dropped']++;if(!ok&&job.made)gl.deleteTexture(job.made);if(job.plain)gl.deleteTexture(job.plain);job.plain=null;job.kept(ok);}
 function step(){
  const job=jobs[0],{texture,picture,still}=job,begin=performance.now();
  // Changed, thrown away or drawn meanwhile? Then there is nothing left to do.
  if(!still()||gl.isContextLost?.()){end(job,false);return;}
  const {width,height}=picture,rows=Math.max(1,Math.floor(times.bytes/(width*4)));
  try{
   if(job.y>=height){
    if(job.plain){job.made=room(texture,width,height);bind(job.made);renderer.info.painter.paint(job.plain,job.made,width,height);}else bind(job.made);if(smaller(texture))gl.generateMipmap(gl.TEXTURE_2D);renderer.state.unbindTexture();
    const source=texture.source,own=source.data;source.filled=job.made;source.data=picture;
    try{renderer.initTexture(texture);}finally{source.data=own;}
    const taken=source.filled===null;source.filled=undefined;if(taken)job.made=null;end(job,taken);
   }else{
    // Colours by way of a plain texture where that is quicker (picture-painter.mjs).
    if(!job.made&&!job.plain){
     if(texture.colorSpace==='srgb'&&renderer.info?.painter?.ready()){job.plain=renderer.info.painter.plain(width,height);bind(job.plain);}else{job.made=room(texture,width,height);bind(job.made);}
    }else bind(job.plain||job.made);
    strip(picture,job.y,Math.min(rows,height-job.y));job.y+=rows;state.strips++;renderer.state.unbindTexture();
   }
  }catch(problem){renderer.state.unbindTexture();console.warn('Picture in strips',problem);if(jobs[0]===job)end(job,false);}
  state.most=Math.max(state.most,performance.now()-begin);
 }
 const walk=()=>{step();if(jobs.length)frame(walk);else running=false;};
 return {state,strip,
  /** The promise is kept with true when the picture is on the graphics card, with false when it was dropped. `still()`: is it still wanted? */
  fill(texture,picture,still=()=>true){return new Promise(kept=>{jobs.push({texture,picture,still,kept,y:0,made:null});state.left=jobs.length;if(!running){running=true;frame(walk);}});}};
}
