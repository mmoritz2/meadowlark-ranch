import {installWorldShadowFilter} from './world-shadow-filter.js?v=sun-cascade-2';
// Two terrain-following sun shadow maps in one texture. The near one follows the
// rider at 2-3 cm a texel, so hooves, tack and fence rails keep a contact shadow;
// the wide one gives the landscape its depth and is redrawn every few frames.
// Lower quality reduces resolution and coverage; it does not remove either map.
export const CASCADE_RATIO=5;          // wide reach / near reach, on every tier
const NORMAL_BIAS_TEXELS=1.5,CENTRE_STEP=2,DEPTH=180;
const PRESETS={
  low:{cell:768,radius:52,wideEvery:6},
  medium:{cell:1536,radius:76,wideEvery:5},
  high:{cell:2048,radius:100,wideEvery:4},
};
export function createWorldShadows({THREE,renderer,light,heightAt}) {
  installWorldShadowFilter(THREE,CASCADE_RATIO);
  const state={tier:'high',mapSize:0,cell:0,span:0,nearSpan:0,normalBias:0,ground:0,wideDraws:0,nearDraws:0};
  let preset=PRESETS.high,wideDue=true,sinceWide=0;
  const shadow=light.shadow,wide=shadow.camera,near=wide.clone();
  const ground=new THREE.Vector3(),offset=new THREE.Vector3(),direction=new THREE.Vector3(),
    right=new THREE.Vector3(),vertical=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),
    // The pose both maps were last drawn with. The wide map is reused between
    // redraws, so the pose may only move on a frame that redraws it.
    held={centre:new THREE.Vector3(),direction:new THREE.Vector3(),radius:0},
    next={centre:new THREE.Vector3(),direction:new THREE.Vector3(),radius:0},
    projection=new THREE.Matrix4(),frustum=new THREE.Frustum(),
    wideView=new THREE.Vector4(0,0,.5,1),nearView=new THREE.Vector4(.5,0,.5,1);
  light.castShadow=true;
  for(const camera of [wide,near]){camera.near=1;camera.far=DEPTH*2+20;}
  shadow.bias=-.000035;

  function setQuality(tier){
    state.tier=tier;preset=PRESETS[tier]||PRESETS.high;
    const cell=Math.min(preset.cell,Math.floor(renderer.capabilities.maxTextureSize/2));
    if(state.cell!==cell){
      shadow.mapSize.set(cell*2,cell);
      if(shadow.map){shadow.map.dispose();shadow.map=null;}
    }
    state.cell=cell;state.mapSize=cell*2;wideDue=true;
  }
  function setReach(camera,radius){
    if(Math.abs(camera.right-radius)<=.001)return;
    camera.left=camera.bottom=-radius;camera.right=camera.top=radius;camera.updateProjectionMatrix();
  }
  function aim(camera){
    camera.position.copy(held.centre).addScaledVector(held.direction,DEPTH);
    camera.lookAt(held.centre);camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
  }

  // Three asks for these in this order while it draws one light's shadow map.
  shadow.getFrustum=()=>frustum;
  shadow.getFrameExtents=function(){
    // First question, before the target is cleared: keep the wide half when only
    // the near half is about to be drawn.
    if(!shadow.map)wideDue=true;
    else{shadow.map.scissor.set(state.cell,0,state.cell,state.cell);shadow.map.scissorTest=!wideDue;}
    return this._frameExtents;
  };
  shadow.getViewportCount=()=>wideDue?2:1;
  shadow.getViewport=index=>wideDue&&index===0?wideView:nearView;
  shadow.updateMatrices=(_light,index)=>{
    if(index===undefined||(wideDue&&index===0)){
      held.centre.copy(next.centre);held.direction.copy(next.direction);held.radius=next.radius;
      setReach(wide,held.radius);setReach(near,held.radius/CASCADE_RATIO);
      aim(wide);shadow.camera=wide;
      shadow.matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(projection);
      if(index!==undefined)state.wideDraws++;
      return;
    }
    aim(near);shadow.camera=near;state.nearDraws++;
    if(wideDue){wideDue=false;sinceWide=0;}
  };
  // Three clears needsUpdate after the last viewport. Hand the wide camera back
  // then: it is the one that describes the light's coverage to everybody else.
  let dirty=false;
  Object.defineProperty(shadow,'needsUpdate',{configurable:true,enumerable:true,get:()=>dirty,set(value){dirty=value;if(!value)shadow.camera=wide;}});

  function update(position,sunDirection,lowSun=0){
    const radius=preset.radius+Math.max(0,Math.min(1,lowSun))*20;
    // Reach changes in steps, so a setting sun does not rescale the texels
    // under standing shadows every frame.
    next.radius=Math.round(radius/2)*2;
    state.span=next.radius*2;state.nearSpan=state.span/CASCADE_RATIO;
    const texel=state.span/state.cell,nearTexel=texel/CASCADE_RATIO;
    // Soft filtering compares a receiver with neighbouring texels. Without an
    // offset of about one and a half of them a curved flank shadows itself in
    // contour stripes, so the offset is measured in texels rather than metres.
    shadow.normalBias=state.normalBias=nearTexel*NORMAL_BIAS_TEXELS;
    // A negative radius marks this light for the filter and carries the near
    // reach in metres, which it needs to size a penumbra.
    shadow.radius=-state.nearSpan/2;
    state.ground=heightAt(position.x,position.z);
    ground.set(position.x,state.ground,position.z);direction.copy(sunDirection).normalize();
    right.crossVectors(up,direction).normalize();vertical.crossVectors(direction,right).normalize();
    // Follow the rider in light space by whole texels of both maps, about two
    // metres at a time. Stepping from the last centre (not from the world
    // origin) also keeps the grid still under distant riders as the sun turns.
    const step=Math.max(1,Math.round(CENTRE_STEP/texel))*texel;
    offset.subVectors(ground,held.centre);
    const x=offset.dot(right)/step,y=offset.dot(vertical)/step,z=offset.dot(direction);
    next.centre.copy(held.centre);next.direction.copy(direction);
    const moved=Math.abs(x)>.75||Math.abs(y)>.75||Math.abs(z)>4;
    if(moved)next.centre.addScaledVector(right,Math.round(x)*step).addScaledVector(vertical,Math.round(y)*step).addScaledVector(direction,z);
    sinceWide++;
    if(moved||sinceWide>=preset.wideEvery||next.radius!==held.radius||direction.dot(held.direction)<.99995)wideDue=true;
    light.target.position.copy(ground);light.position.copy(ground).addScaledVector(direction,DEPTH);
  }
  setQuality('high');
  return {state,setQuality,update};
}
