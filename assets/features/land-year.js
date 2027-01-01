/* Feature package 'land-year': the whole land goes with the year. The leaves turn gold in autumn, a part of the trees is in blossom
 * in spring, and all winter long the valley lies in snow. The season is the one outside the window (G.time.seasonNow) unless
 * somebody likes another one better: s.landLook, chosen in the settings and kept on this device. Leaves and grass follow at once.
 * From the crowns near the rider leaves or petals come down (falling-leaves.mjs, fetched only then).
 * Snow is put on while the game loads (wreath-road.js asks here), so a change to or from winter counts from the next start. */
import {LAND,CHOICES,landOf} from '../land-year.mjs?v=1';
export const id='land-year';
export function install(G){
 if(!G.time?.seasonNow)return;
 const S=G.save,now=LAND.value,kept=()=>{const v=S.fresh()?.landLook;return CHOICES.includes(v)?v:'auto';};
 const asked=()=>{const m=/[?&]land=(\w+)/.exec(typeof location==='undefined'?'':location.search);return m&&CHOICES.includes(m[1])?m[1]:null;};
 const want=()=>landOf(asked()||kept(),G.time.seasonNow());
 const P=G.horse.player,W=G.world;const YELLOW=new G.THREE.Color('#d8b03a');let falling=null,asking=false,chose=-9,clock=0,looked=-99,to=want();now.x=to.x;now.y=to.y;
 G.on('tick',dt=>{
  clock+=dt;if(clock-looked>30){looked=clock;to=want();}
  for(const k of['x','y']){const d=to[k]-now[k];if(d)now[k]=Math.abs(d)<.004?to[k]:now[k]+d*Math.min(1,dt*.9);}
  willows();fall(dt);
 });
 // The willows at Willowmere have a leaf of their own: it turns yellow late and all at once.
 let willow=null,turned=0;function willows(){
  const x=now.x*(1-now.y);if(Math.abs(x-turned)<.01&&(x||!turned))return;if(!willow){G.scene.getObjectByName('Willowmere | living willows')?.traverse(o=>{for(const m of[].concat(o.material||[]))if(/folded narrow leaves/.test(m.name))willow=m;});if(!willow)return;willow.userData.summer=willow.color.clone();}
  turned=x;willow.color.copy(willow.userData.summer).lerp(YELLOW,x);}
 function fall(dt){
  const amount=Math.max(now.x,now.y),spring=now.y>now.x;
  if(!falling){if(amount<.25||asking||document.getElementById('load')||!G.photoscans?.allTrees)return;asking=true;
   import('../falling-leaves.mjs?v=1').then(async m=>{const f=m.createFallingLeaves(G.THREE,G.small?{slots:4,each:22}:{});G.scene.add(f.mesh);await G.programWarmup?.soon?.(f.mesh,5000);falling=f;}).catch(e=>console.warn('falling leaves',e));return;}
  if(clock-chose>.75){chose=clock;falling.choose(G.photoscans.allTrees,P.pos.x,P.pos.z,W.groundH,spring);}
  falling.tick(dt,{amount:Math.max(0,amount-.2)/.8,spring});
 }
 const snow=feast=>{const c=asked()||kept();return c==='auto'?!!feast||want().snow:want().snow;};
 G.land={CHOICES,get falling(){return falling;},get chosen(){return kept();},snow,
  /** Does the land need a new start to look as chosen? */
  get waits(){return snow(G.wreathRoad?.runs?.())!==!!G.wreathRoad?.white;},
  choose(v){if(CHOICES.includes(v)){S.sync(s=>{s.landLook=v;});looked=-99;}}};
}
