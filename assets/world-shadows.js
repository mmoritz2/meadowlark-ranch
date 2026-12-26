import {installWorldShadowFilter,packShadowOffset,SHADOW_OFFSET_LIMIT} from './world-shadow-filter.js?v=sun-parts-6';
// Two terrain-following sun shadow maps in one texture. The near one follows the
// rider at 2 cm a texel, so hooves, tack and fence rails keep a contact shadow; the
// wide one gives the landscape its depth. Lower quality reduces resolution and
// coverage; it does not remove either map.
//
// Everything that stands still is kept in a second texture of the same layout
// (light.shadow.stillCasters, owned by world-render-batches.mjs) and redrawn only
// when it, the sun or the covered ground changed. A frame copies the part it needs
// and adds what moves: near the rider every frame, far away every few frames.
export const CASCADE_RATIO=5;          // wide reach / near reach, on every tier
const NORMAL_BIAS_TEXELS=1.5,DEPTH=180,HOLD_DEPTH=20;
const HOLD_TURN=Math.cos(.0044);       // a quarter of a degree of sun
const SWING=Math.cos(.05);             // the picture has turned enough to show other riders' shadows
const PRESETS={
  low:{cell:768,radius:52,wideEvery:4,hold:5,nearHold:1.6},
  medium:{cell:1536,radius:76,wideEvery:3,hold:7,nearHold:2.2},
  high:{cell:2048,radius:100,wideEvery:3,hold:9,nearHold:2.6},
};
export function createWorldShadows({THREE,renderer,light,heightAt,most=Infinity}) {   // most: a phone holds smaller maps
  installWorldShadowFilter(THREE,renderer,CASCADE_RATIO);
  const state={tier:'high',mapSize:0,cell:0,span:0,nearSpan:0,normalBias:0,ground:0,wideDraws:0,nearDraws:0,wideStills:0,nearStills:0};
  let preset=PRESETS.high,sinceWide=0;
  const shadow=light.shadow,part=camera=>({camera,frustum:new THREE.Frustum(),viewport:new THREE.Vector4(),still:true,live:true});
  // The light's own camera always describes the wide coverage.
  const wide=part(shadow.camera),near=part(shadow.camera.clone()),parts=[wide,near];
  const offset=new THREE.Vector3(),right=new THREE.Vector3(),vertical=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),
    centre=new THREE.Vector3(),look=new THREE.Vector3(),lastLook=new THREE.Vector3(),projection=new THREE.Matrix4(),
    // What the maps were last drawn with. A map is reused between redraws, so its
    // pose may only change on a frame that redraws it. x and y: near map centre,
    // in whole wide texels from the wide map centre.
    held={centre:new THREE.Vector3(),direction:new THREE.Vector3(0,1,0),radius:0,cell:0,x:0,y:0},
    next={ground:new THREE.Vector3(),direction:new THREE.Vector3(0,1,0),radius:100};
  const area={centre:held.centre,right,vertical,radius:0};
  light.castShadow=true;
  for(const {camera} of parts){camera.near=1;camera.far=DEPTH*2+20;}

  function setQuality(tier){
    state.tier=tier;preset=PRESETS[tier]||PRESETS.high;
    const cell=Math.min(preset.cell,most||Infinity,Math.floor(renderer.capabilities.maxTextureSize/2));
    if(state.cell!==cell){
      shadow.mapSize.set(cell*2,cell);
      if(shadow.map){shadow.map.dispose();shadow.map=null;}
    }
    state.cell=cell;state.mapSize=cell*2;
    wide.viewport.set(0,0,cell,cell);near.viewport.set(cell,0,cell,cell);
  }
  function aim({camera,frustum},at,radius){
    if(Math.abs(camera.right-radius)>.001){camera.left=camera.bottom=-radius;camera.right=camera.top=radius;camera.updateProjectionMatrix();}
    camera.position.copy(at).addScaledVector(held.direction,DEPTH);
    camera.lookAt(at);camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
  }

  // The renderer asks for this once whenever it is about to draw the sun's shadows.
  // changed: something in the still world is different; lost: the textures are new.
  function plan(eye,changed,lost){
    const cell=state.cell,radius=next.radius,texel=radius*2/cell;
    if(changed||lost)wide.still=near.still=true;
    const turned=lost||held.radius!==radius||held.cell!==cell||held.direction.dot(next.direction)<HOLD_TURN;
    if(turned){held.direction.copy(next.direction);held.radius=radius;held.cell=cell;}
    right.crossVectors(up,held.direction).normalize();vertical.crossVectors(held.direction,right).normalize();
    // What the cached maps cover: a hen that gets up beyond this changes nothing in them.
    if(shadow.stillCasters)shadow.stillCasters.area=Object.assign(area,{radius});
    offset.subVectors(next.ground,held.centre);
    let x=Math.round(offset.dot(right)/texel),y=Math.round(offset.dot(vertical)/texel);
    const z=offset.dot(held.direction),sank=Math.abs(z)>HOLD_DEPTH;
    const moved=turned||sank;
    if(moved||Math.max(Math.abs(x),Math.abs(y))*texel>preset.hold){
      // Follow the rider in light space by whole texels, stepping from the last
      // centre: the grid then stays put under standing roofs, trunks and legs, and
      // a wide map that only slides leaves the near one valid where it is.
      held.centre.addScaledVector(right,x*texel).addScaledVector(vertical,y*texel);
      if(moved)held.centre.addScaledVector(held.direction,z);
      held.x-=x;held.y-=y;x=y=0;
      aim(wide,held.centre,radius);wide.still=true;sinceWide=Infinity;
      shadow.matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(projection);
    }
    if(moved||Math.max(Math.abs(x-held.x),Math.abs(y-held.y))*texel>preset.nearHold){
      held.x=Math.max(-SHADOW_OFFSET_LIMIT,Math.min(SHADOW_OFFSET_LIMIT,x));held.y=Math.max(-SHADOW_OFFSET_LIMIT,Math.min(SHADOW_OFFSET_LIMIT,y));
      centre.copy(held.centre).addScaledVector(right,held.x*texel).addScaledVector(vertical,held.y*texel);
      aim(near,centre,radius/CASCADE_RATIO);near.still=true;
    }
    if(eye){eye.getWorldDirection(look);if(look.dot(lastLook)<SWING)sinceWide=Infinity;}
    wide.live=++sinceWide>=preset.wideEvery;near.live=true;
    if(wide.live){sinceWide=0;lastLook.copy(look);state.wideDraws++;if(wide.still)state.wideStills++;}
    state.nearDraws++;if(near.still)state.nearStills++;
    // Soft filtering compares a receiver with neighbouring texels. Without an
    // offset of about one and a half of them a curved flank shadows itself in
    // contour stripes, so the offset is measured in texels rather than metres.
    shadow.normalBias=state.normalBias=texel/CASCADE_RATIO*NORMAL_BIAS_TEXELS;
    // A negative radius marks this light for the filter and carries the near
    // reach in metres, which it needs to size a penumbra.
    shadow.radius=-radius/CASCADE_RATIO;shadow.bias=packShadowOffset(held.x,held.y);
    return parts;
  }
  shadow.parts={plan};

  function update(position,sunDirection,lowSun=0){
    // Reach changes in steps, so a setting sun does not rescale the texels under
    // standing shadows every frame.
    next.radius=preset.radius+Math.round(Math.max(0,Math.min(1,lowSun))*10)*2;
    next.direction.copy(sunDirection).normalize();
    state.span=next.radius*2;state.nearSpan=state.span/CASCADE_RATIO;
    state.ground=heightAt(position.x,position.z);next.ground.set(position.x,state.ground,position.z);
    light.target.position.copy(next.ground);light.position.copy(next.ground).addScaledVector(next.direction,DEPTH);
  }
  setQuality('high');
  return {state,parts,setQuality,update};
}
