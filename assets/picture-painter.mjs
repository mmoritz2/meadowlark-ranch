// A colour picture goes to the graphics card in a format that says "these numbers are sRGB". Chrome on a Mac turns every
// pixel of such a picture round by hand on the way: 32 ms for 2048 x 2048, while the same bytes in the plain format take 4.
// So the bytes go to a plain texture first, and the graphics card paints them into the colour texture itself (about one
// millisecond of its own time, none of the page's). What comes out is the same, value for value
// (tools/picture-painter-check.cjs compares all 256 of each colour and whole pictures).
// Used by the renderer (`info.paintPicture`, a Meadowlark patch in WebGLTextures) and by assets/picture-strips.mjs.
const VERTEX=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}`;
// The target writes sRGB, so the shader hands it the light these numbers stand for.
const FRAGMENT=`#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D plain;out vec4 colour;
void main(){vec4 c=texelFetch(plain,ivec2(gl_FragCoord.xy),0);colour=vec4(mix(c.rgb/12.92,pow((c.rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),c.rgb)),c.a);}`;
export const PAINTER=Object.freeze({smallest:256*256,piece:4<<20});
// `view()`, `mask()`: the viewport and the colour mask as they are now. Everything else that is asked below the page knows
// itself; for these two it would have to wait until the graphics card has done all it was given.
export function createPicturePainter(gl,view=()=>gl.getParameter(gl.VIEWPORT),mask=()=>gl.getParameter(gl.COLOR_WRITEMASK)[0]){
 const parallel=gl.getExtension('KHR_parallel_shader_compile'),state={ready:false,failed:false,painted:0};let program=null,array=null,frame=null;
 function start(){
  const make=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);return s;};
  program=gl.createProgram();gl.attachShader(program,make(gl.VERTEX_SHADER,VERTEX));gl.attachShader(program,make(gl.FRAGMENT_SHADER,FRAGMENT));gl.linkProgram(program);
 }
 function ready(){
  if(state.ready||state.failed)return state.ready;if(gl.isContextLost())return false;
  if(parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))return false;
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){state.failed=true;return false;}
  array=gl.createVertexArray();frame=gl.createFramebuffer();return state.ready=true;
 }
 /** Paints the plain texture `from` (level 0) into `to`, an sRGB texture of the same size. Everything else is left as it was. */
 function paint(from,to,width,height){
  const unit=gl.getParameter(gl.ACTIVE_TEXTURE),bound=gl.getParameter(gl.TEXTURE_BINDING_2D),used=gl.getParameter(gl.CURRENT_PROGRAM),arrays=gl.getParameter(gl.VERTEX_ARRAY_BINDING),
   draws=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),reads=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),seen=view(),open=mask(),
   on=[gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.STENCIL_TEST,gl.SCISSOR_TEST,gl.SAMPLE_ALPHA_TO_COVERAGE,gl.SAMPLE_COVERAGE,gl.POLYGON_OFFSET_FILL,gl.DITHER,gl.RASTERIZER_DISCARD].filter(c=>gl.isEnabled(c));
  for(const c of on)gl.disable(c);gl.colorMask(true,true,true,true);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,to,0);gl.viewport(0,0,width,height);
  gl.useProgram(program);gl.bindVertexArray(array);gl.uniform1i(gl.getUniformLocation(program,'plain'),unit-gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,from);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draws);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,reads);gl.viewport(...seen);gl.colorMask(open,open,open,open);gl.useProgram(used);gl.bindVertexArray(arrays);gl.bindTexture(gl.TEXTURE_2D,bound);
  for(const c of on)gl.enable(c);state.painted++;
 }
 const plain=(width,height)=>{const t=gl.createTexture(),bound=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,width,height);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.bindTexture(gl.TEXTURE_2D,bound);return t;};
 start();
 return {state,ready,paint,plain,
  /** Fills level 0 of `to`, which is bound to the active unit. How the picture is to be unpacked is already set. False: not this way. */
  fill(to,picture,format,type){
   const {width,height}=picture;if(!(width*height>=PAINTER.smallest)||!ready())return false;
   const from=plain(width,height),rows=Math.max(1,Math.floor(PAINTER.piece/(width*4)));gl.bindTexture(gl.TEXTURE_2D,from);
   // Pieces go through the channel to the graphics process more quickly than 16 MB at once. An ImageBitmap is never turned over, so its rows are where they are.
   if(rows<height&&typeof ImageBitmap!=='undefined'&&picture instanceof ImageBitmap){for(let y=0;y<height;y+=rows){gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y);gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,width,Math.min(rows,height-y),format,type,picture);}gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);}
   else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,format,type,picture);
   gl.bindTexture(gl.TEXTURE_2D,to);paint(from,to,width,height);gl.deleteTexture(from);return true;
  }};
}
// Safari's engine has no such detour, and a phone needs the room of the plain texture for something else.
const WEBKIT=typeof navigator!=='undefined'&&/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\/|Android/.test(navigator.userAgent);
/** Every colour picture of this renderer takes the short way from now on (`?slowcolours`: the long one, to compare). */
export function paintPictures(renderer,wanted=!WEBKIT&&!(typeof location!=='undefined'&&/[?&]slowcolours\b/.test(location.search))){
 if(!wanted)return;
 const begin=()=>{const gl=renderer.getContext();if(gl.isContextLost()||!gl.texStorage2D)return;const painter=createPicturePainter(gl,()=>renderer.state.currentViewport,()=>renderer.state.buffers.color.mask());renderer.info.painter=painter;renderer.info.paintPicture=painter.fill;};
 begin();renderer.domElement.addEventListener('webglcontextrestored',begin);
}
