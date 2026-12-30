/* Ribbon Falls, the part that is always there: it has the rock and the water fetched once the game has settled, or at once when
   somebody is close. Everything else is in build.js. */
import {AT} from './plan.mjs?v=1';
import {createWayView} from './way-view.mjs?v=1';
export function createRibbonFalls(G){
 const W=G.world;let falls=null,coming=null,failed=0,wait=1,old=0;const F={x:AT.x,z:AT.z,get built(){return falls;},
  /** the floor of the way behind the water: how high it is here, or nothing */
  floor:(x,z)=>falls?falls.floor(x,z):-Infinity,
  load(){return falls?Promise.resolve(falls):coming||=import('./build.js?v=1').then(m=>m.buildFalls(G)).then(v=>falls=v).catch(e=>{console.warn('Ribbon Falls',e);failed++;wait=20;return null;}).finally(()=>{coming=null;});},
  tick(dt){if(falls){falls.tick(dt);return;}if(coming||failed>3||document.getElementById('load'))return;old+=dt;wait-=dt;if(wait>0)return;wait=.6;
   const p=G.horse?.player?.pos,far=p?Math.hypot(p.x-AT.x,p.z-AT.z):999,skin=W.fallsLandscape?.rock?.material;if(skin?.map&&skin.normalMap&&(far<170||far<460&&old>14))F.load();}};
 F.view=createWayView(G,F);return F;
}
