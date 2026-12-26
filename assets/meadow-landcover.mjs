import {ranchLandcoverTurfAt,RANCH_TURF_BOXES} from './ranch-grounds.mjs?v=ranch-actors-2';
import {meadowGrazingAt,MEADOW_OPENINGS} from './pastoral-fields.mjs?v=hollowpeak-cascades-1-commons-landscape-1-connected-landforms-1';

// Canvas rows increase with world Z. The terrain sampler already supplies the
// corresponding texture Y flip; flipping here as well would mirror the fields.
const WORLD_METRES=1000, WORLD_MIN=-500;
const clamp01=value=>Math.max(0,Math.min(1,Number(value)||0));
const smooth=value=>{const t=clamp01(value);return t*t*(3-2*t);};
function checkSize(size){
  if(!Number.isInteger(size)||size<1)throw new RangeError('Landcover size must be a positive integer');
}

// Cache the returned pixels once per terrain surface. Red/green begin empty;
// subsequent tree/path redraws copy these pixels before adding their own fields.
// Where meadowGrazingAt can be anything but nothing, as boxes [west,east,north,south] round its ellipses.
const ellipse=(x,z,rx,rz,yaw,d)=>{const co=Math.cos(yaw),si=Math.sin(yaw),a=d*Math.hypot(rx*co,rz*si),b=d*Math.hypot(rx*si,rz*co);return Object.freeze([x-a,x+a,z-b,z+b]);};
export const GRAZING_BOXES=Object.freeze([...MEADOW_OPENINGS.map(c=>ellipse(c.x,c.z,c.rx,c.rz,c.yaw,1.05+.055+.035)),ellipse(-54,43,22,16,0,1.12+.06),ellipse(70,-50,18,18,0,1.13+.035),ellipse(58,-66,5.8,5.8,0,1)]);
export function createMeadowGrazingPixels(size=1024){
  checkSize(size);
  const data=new Uint8ClampedArray(size*size*4),step=WORLD_METRES/size;
  for(let index=3;index<data.length;index+=4)data[index]=255;
  // Nine tenths of the world are neither grazed nor mown: only the boxes round the meadows and lawns are asked.
  const at=v=>Math.max(0,Math.min(size-1,Math.floor((v-WORLD_MIN)/step)));
  for(const [west,east,north,south] of [...GRAZING_BOXES,...RANCH_TURF_BOXES])for(let row=at(north),last=at(south);row<=last;row++){
    const z=WORLD_MIN+(row+.5)*step;
    for(let column=at(west),end=at(east);column<=end;column++){
      const x=WORLD_MIN+(column+.5)*step;
      data[(row*size+column)*4+2]=Math.round(clamp01(Math.max(meadowGrazingAt(x,z),ranchLandcoverTurfAt(x,z)))*255);
    }
  }
  return data;
}

// Add a soft skirt after the old red trunk/core mask has been drawn. Per-channel
// max retains every old red value, including cores inside maintained grounds.
// This touches no positions, geometry, collisions, or non-red mask channels.
export function extendWoodlandMask(data,size,trees,protectedAt=()=>0){
  checkSize(size);
  if(!ArrayBuffer.isView(data)||data.length!==size*size*4)throw new RangeError('Landcover pixels must match size');
  const step=WORLD_METRES/size,stats={trees:0,texelsRaised:0};
  for(const tree of trees||[]){
    if(!Number.isFinite(tree.x)||!Number.isFinite(tree.z))continue;
    const scale=tree.s||1,core=2+scale*1.7,radius=Math.min(core*1.30,6.5);
    if(!Number.isFinite(radius)||core<=0||radius<=core)continue;
    const minX=Math.max(0,Math.ceil((tree.x-radius-WORLD_MIN)/step-.5));
    const maxX=Math.min(size-1,Math.floor((tree.x+radius-WORLD_MIN)/step-.5));
    const minZ=Math.max(0,Math.ceil((tree.z-radius-WORLD_MIN)/step-.5));
    const maxZ=Math.min(size-1,Math.floor((tree.z+radius-WORLD_MIN)/step-.5));
    if(minX>maxX||minZ>maxZ)continue;
    stats.trees++;
    for(let row=minZ;row<=maxZ;row++){
      const z=WORLD_MIN+(row+.5)*step;
      for(let column=minX;column<=maxX;column++){
        const x=WORLD_MIN+(column+.5)*step,distance=Math.hypot(x-tree.x,z-tree.z);
        if(distance>=radius)continue;
        const index=(row*size+column)*4;
        const grazing=data[index+2]/255,protectedWeight=clamp01(protectedAt(x,z));
        const falloff=1-smooth((distance-core*.35)/(radius-core*.35));
        const red=Math.round(255*.88*falloff*(1-.85*grazing)*(1-protectedWeight));
        if(red>data[index]){data[index]=red;stats.texelsRaised++;}
      }
    }
  }
  return stats;
}
