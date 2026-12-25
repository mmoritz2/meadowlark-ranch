// For a render target that is drawn only once: what it needed for the drawing alone goes (four samples for every pixel, their
// depth and the depth beside the picture: 36 MB for 1024 x 1024). Its picture stays and may be used and disposed of as ever.
// `keep:'depth'`: only its depth texture is of use, the colours go as well.
export function drawnOnce(renderer,target,{keep='picture'}={}){
 const gl=renderer.getContext(),known=renderer.properties.get(target);if(!known.__webglFramebuffer&&!known.__webglMultisampledFramebuffer||Array.isArray(known.__webglFramebuffer))return target;
 const surfaces=[known.__webglDepthbuffer,known.__webglDepthRenderbuffer,...known.__webglColorRenderbuffer||[]];
 for(const f of [known.__webglMultisampledFramebuffer,known.__webglFramebuffer])if(f)gl.deleteFramebuffer(f);
 for(const s of surfaces)if(s)gl.deleteRenderbuffer(s);
 if(keep==='depth'){const picture=renderer.properties.get(target.texture).__webglTexture;if(picture)gl.deleteTexture(picture);}
 return target;
}
// For a renderer that is thrown away while the pictures and shapes it showed live on elsewhere (the Character screen): nobody
// disposes of them for it, and a browser may keep what lies on the graphics card until some later clean-up. Ask for this
// right after the renderer is made; the function that comes back gives everything back at once.
export function ownsItsObjects(renderer){
 const gl=renderer.getContext(),made=new Map();
 for(const kind of ['Texture','Buffer','Renderbuffer']){
  const create=gl['create'+kind].bind(gl),remove=gl['delete'+kind].bind(gl),mine=new Set();made.set(remove,mine);
  gl['create'+kind]=()=>{const o=create();if(o)mine.add(o);return o;};gl['delete'+kind]=o=>{mine.delete(o);remove(o);};
 }
 return ()=>{let n=0;if(!gl.isContextLost())for(const [remove,mine]of made){for(const o of mine){remove(o);n++;}mine.clear();}return n;};
}
