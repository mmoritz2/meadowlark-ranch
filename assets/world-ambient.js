// Image-based ambient light that follows the clock. The game used to bake three
// skies at boot and cut between them, so shade jumped at two moments of the day,
// and each carried a sun fixed at one compass point. This keeps a single small
// map and repaints it from the same colours the visible sky uses.
const WIDTH=256,HEIGHT=128;           // a 64-pixel cube: ample for a smooth gradient
export function createWorldAmbient({THREE,renderer,scene}){
  const pmrem=new THREE.PMREMGenerator(renderer),draw=renderer.render;
  const data=new Uint16Array(WIDTH*HEIGHT*4),half=THREE.DataUtils.toHalfFloat;
  const image=new THREE.DataTexture(data,WIDTH,HEIGHT,THREE.RGBAFormat,THREE.HalfFloatType);
  image.name='World ambient sky';image.mapping=THREE.EquirectangularReflectionMapping;
  image.colorSpace=THREE.LinearSRGBColorSpace;image.minFilter=image.magFilter=THREE.LinearFilter;image.generateMipmaps=false;
  const columns=Array.from({length:WIDTH},(_,x)=>{const a=((x+.5)/WIDTH-.5)*Math.PI*2;return [Math.cos(a),Math.sin(a)];});
  const wanted={zenith:new THREE.Color(.10,.24,.52),horizon:new THREE.Color(.42,.56,.66),ground:new THREE.Color(.085,.085,.05),glow:new THREE.Color(1,.9,.7),glowAmount:.4,level:1,sun:new THREE.Vector3(.4,.7,.3).normalize()};
  const painted={values:null};
  const state={bakes:0,width:WIDTH,height:HEIGHT};
  let target=null,since=1e9;
  const list=s=>[...s.zenith.toArray(),...s.horizon.toArray(),...s.ground.toArray(),...s.glow.toArray().map(v=>v*s.glowAmount*.5)].map(v=>v*s.level).concat(s.sun.toArray().map(v=>v*.12*s.level));
  function bake(){
    const s=wanted,k=s.level,out=[0,0,0];
    const zenith=s.zenith.toArray(),horizon=s.horizon.toArray(),ground=s.ground.toArray(),glow=s.glow.toArray();
    for(let y=0,i=0;y<HEIGHT;y++){
      const polar=((y+.5)/HEIGHT-.5)*Math.PI,up=Math.sin(polar),flat=Math.cos(polar);
      // The horizon band is thin: most of the dome is zenith colour.
      const h=Math.pow(Math.max(0,up),.5),below=Math.min(1,Math.max(0,-up*9));
      for(let x=0;x<WIDTH;x++){
        const d=up*s.sun.y+flat*(columns[x][0]*s.sun.x+columns[x][1]*s.sun.z);
        // Bright sky around the sun, never the disc: the key light owns that.
        const lobe=d>0?s.glowAmount*(d*d*d*d*.55+Math.pow(d,24)*1.6)*(1-below):0;
        for(let c=0;c<3;c++){
          const sky=horizon[c]+(zenith[c]-horizon[c])*h;
          out[c]=(sky+(ground[c]-sky)*below+glow[c]*lobe)*k;
          data[i++]=half(out[c]);
        }
        data[i++]=15360;
      }
    }
    image.needsUpdate=true;
    // Feature packages wrap renderer.render to dress the game's own scene; the
    // map is drawn with the original so a wrapper can never leave it half made.
    const wrapped=renderer.render,shadows=renderer.shadowMap.autoUpdate;
    renderer.render=draw;renderer.shadowMap.autoUpdate=false;
    try{target=pmrem.fromEquirectangular(image,target);}finally{renderer.render=wrapped;renderer.shadowMap.autoUpdate=shadows;}
    target.texture.name='World ambient';
    if(scene.environment!==target.texture)scene.environment=target.texture;
    painted.values=list(s);since=0;state.bakes++;
  }
  // Repaint when the light has moved by about one just-visible step.
  function update(elapsed=0,force=false){
    since+=Math.max(0,elapsed);
    const now=list(wanted),scale=Math.max(.02,...now);
    const change=painted.values?Math.max(...now.map((v,i)=>Math.abs(v-painted.values[i])))/scale:1;
    if(force||change>.25||(change>.025&&since>.5)){bake();return true;}
    return false;
  }
  bake();
  return {state,wanted,update,get texture(){return target.texture;},dispose(){target?.dispose();image.dispose();pmrem.dispose();}};
}
