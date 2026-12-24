// The light of lamps, fires and magic, without a pause when one comes on.
//
// The renderer writes the number of lights into every shader. One light more or less, and
// every surface in the game needs a new program: at dusk by the landing that was a picture
// frozen for six to eight seconds. So the scene has a fixed number of light places. They are
// there from the first picture to the last, and count as lights by day and by night. A lamp
// is only a note of where light should come from; each frame the lamps that shine are lent
// a place, nearest first, and a place nobody needs has the strength zero.
//
// Never add a PointLight or SpotLight to the ranch: ask lamp() for one.
export const LIGHT_PLACES=3;
const FADE=.35;                       // seconds a lamp takes to come in when it had to wait for a place
const POINT='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';

// A surface out of reach of a lamp gets nothing from it, so it need not work out its gloss for it.
export function skipDarkPointLights(chunk){
 const from=chunk.indexOf('getPointLightInfo('),at=chunk.indexOf(POINT,from),end=chunk.indexOf('#pragma unroll_loop_end',from);
 if(from<0||at<0||at>end)throw Error('The shader for point lights has changed');
 return chunk.slice(0,at)+'if ( directLight.visible ) '+chunk.slice(at);
}

export function createLampLight({THREE:T,scene,camera,places:count=LIGHT_PLACES}){
 T.ShaderChunk.lights_fragment_begin=skipDarkPointLights(T.ShaderChunk.lights_fragment_begin);
 const lamps=new Set(),spot=new T.Vector3(),eye=new T.Vector3();
 // color, intensity, distance and decay mean what they mean on a PointLight. Put it anywhere in the scene.
 class Lamp extends T.Object3D{
  constructor(color=0xffffff,intensity=1,distance=0,decay=2){
   super();this.type='Lamp';this.isLamp=true;this.color=new T.Color(color);this.intensity=intensity;this.distance=distance;this.decay=decay;
   this.near=0;this.shone=false;this.place=null;
  }
  dispose(){lamps.delete(this);}
 }
 const places=Array.from({length:count},(_,i)=>{
  const light=new T.PointLight(0xffffff,0,1,2);light.name='Light place '+(i+1);light.castShadow=false;scene.add(light);
  return {light,lamp:null,gain:0};
 });
 const state={places,lamps,waiting:0};
 function shines(lamp){
  if(!(lamp.intensity>0))return false;
  for(let o=lamp;o;o=o.parent){if(o===scene)return true;if(!o.visible)return false;}
  return false;
 }
 const shining=[];
 function update(dt=0){
  eye.setFromMatrixPosition(camera.matrixWorld);shining.length=0;
  for(const lamp of lamps){
   const on=shines(lamp);
   if(on){lamp.near=lamp.getWorldPosition(spot).distanceTo(eye)*(lamp.place?.gain>0?.85:1);shining.push(lamp);}
   else if(lamp.place){lamp.place.lamp=null;lamp.place=null;}
   if(!on)lamp.shone=false;
  }
  if(shining.length>count)shining.sort((a,b)=>a.near-b.near);
  state.waiting=Math.max(0,shining.length-count);
  // Lamps beyond the last place go dark softly and then give theirs up.
  for(const p of places)if(p.lamp){
   const wanted=shining.indexOf(p.lamp)<count;
   p.gain=wanted?Math.min(1,p.gain+dt/FADE):p.gain-dt/FADE;
   if(p.gain<=0&&!wanted){p.lamp.place=null;p.lamp=null;}
  }
  for(let i=0;i<shining.length;i++){
   const lamp=shining[i];
   if(!lamp.place&&i<count){
    const p=places.find(q=>!q.lamp);
    // One that has just been lit brings its own rise with it; one that had to wait fades in.
    if(p){p.lamp=lamp;lamp.place=p;p.gain=lamp.shone?Math.min(1,dt/FADE):1;}
   }
   lamp.shone=true;
  }
  for(const p of places){
   const l=p.light,lamp=p.lamp;
   if(!lamp){l.intensity=0;continue;}
   lamp.getWorldPosition(l.position);l.color.copy(lamp.color);l.distance=lamp.distance;l.decay=lamp.decay;l.intensity=lamp.intensity*Math.max(0,p.gain);
  }
 }
 return {state,update,lamp(...a){const l=new Lamp(...a);lamps.add(l);return l;}};
}
