/* Feature package 'hoof-prints': the ground remembers where a hoof or a boot stood, in snow, in the sand of an arena and on
   the bare earth of a path (assets/hoof-prints.mjs). Grass springs up again, and stone, boards and water keep nothing. */
import {createHoofPrints} from '../hoof-prints.mjs?v=snow-light-1';
import {hoofTouch} from '../hoof-touch.mjs?v=snow-light-1';
import {alpineSnowAt} from '../falls-landscape.js?v=hollowpeak-upper-ridges-3';
export const id='hoof-prints';
const STEP={walk:.66,run:1.25},HOME=(x,z)=>Math.abs(x)<24&&z>-22&&z<22;
export function install(G){
 const W=G.world,player=G.horse.player,cold=(x,z)=>alpineSnowAt(x,z)>.45||Math.hypot(x+300,z+320)<96||Math.hypot(x+160,z+210)<118;
 /** Does snow lie at this place? */
 const white=(x,z)=>!HOME(x,z)&&!G.arenaSand?.(x,z)&&(!!G.wreathRoad?.white||cold(x,z));
 function kindAt(x,z){
  if(G.onFoot?.waterAt?.(x,z)||W.groundH(x,z)-W.terrainH(x,z)>.05||G.villageCourts?.contains?.(x,z))return null;
  if(HOME(x,z)||G.arenaSand?.(x,z))return {deep:.8,white:.1,lift:.014};
  // The worn ways are laid a finger's breadth over the ground.
  const far=Math.min(W.pathDist(x,z),G.worldPaths?.trackDist?.(x,z)??Infinity),path=far<1.7,lift=far<4?.026:0;
  if(white(x,z))return {deep:path?.95:1.4,white:1,lift};
  return path?{deep:.42,white:0,lift}:null;
 }
 // The trail of the rider's own horse and boots is long; the other horses share a smaller one, and only near the rider,
 // or a pasture full of them would tread it over within half a minute.
 let own=null,others=null;const make=most=>createHoofPrints({THREE:G.THREE,scene:G.scene,heightAt:W.groundH,kindAt,most});
 try{own=make(900);others=make(420);}catch(e){console.error('hoof prints',e);}
 G.hoofPrints={white,kindAt,own,others};if(!others)return;
 // The horses in the menus stand in scenes of their own: they leave nothing here.
 hoofTouch.on=t=>{
  const s=t.soles[0],p=player.pos;if(Math.hypot(s.x-p.x,s.z-p.z)>30)return;
  let o=t.root,mine=false;while(o.parent){mine||=o===player.mesh;o=o.parent;}if(o===G.scene)(mine?own:others).hoof(t);
 };
 const was={x:0,z:0,left:false,walked:0};
 G.on('tick',()=>{
  own.light();others.light();const p=player.pos;
  if(player.onFoot&&!player.flying){
   const d=Math.hypot(p.x-was.x,p.z-was.z);if(d<3)was.walked+=d;const v=Math.abs(player.speed||0),step=v>3?STEP.run:STEP.walk;
   if(was.walked>=step){was.walked=0;const f=G.onFoot?.footing?.(p.x,p.z);if(!f||f.kind==='ground'){was.left=!was.left;const h=player.heading,s=was.left?.085:-.085,back=player.speed<0?.1:-.1;own.press(1,p.x+Math.cos(h)*s+Math.sin(h)*back,p.z-Math.sin(h)*s+Math.cos(h)*back,[Math.sin(h+s*1.1),Math.cos(h+s*1.1)],.92,1);}}
  }else was.walked=0;was.x=p.x;was.z=p.z;
 });
}
