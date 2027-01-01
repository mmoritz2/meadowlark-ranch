/* Feature package 'land-year': the whole land goes with the year. The leaves turn gold in autumn, a part of the trees is in blossom
 * in spring, and all winter long the valley lies in snow. The season is the one outside the window (G.time.seasonNow) unless
 * somebody likes another one better: s.land, chosen in the settings and kept on this device. Leaves and grass follow at once.
 * Snow is put on while the game loads (wreath-road.js asks here), so a change to or from winter counts from the next start. */
import {LAND,CHOICES,landOf} from '../land-year.mjs?v=1';
export const id='land-year';
export function install(G){
 if(!G.time?.seasonNow)return;
 const S=G.save,now=LAND.value,kept=()=>{const v=S.fresh()?.land;return CHOICES.includes(v)?v:'auto';};
 const asked=()=>{const m=/[?&]land=(\w+)/.exec(typeof location==='undefined'?'':location.search);return m&&CHOICES.includes(m[1])?m[1]:null;};
 const want=()=>landOf(asked()||kept(),G.time.seasonNow());
 let clock=0,looked=-99,to=want();now.x=to.x;now.y=to.y;
 G.on('tick',dt=>{
  clock+=dt;if(clock-looked>4){looked=clock;to=want();}
  for(const k of['x','y']){const d=to[k]-now[k];if(d)now[k]=Math.abs(d)<.004?to[k]:now[k]+d*Math.min(1,dt*.9);}
 });
 const snow=feast=>{const c=asked()||kept();return c==='auto'?!!feast||want().snow:want().snow;};
 G.land={CHOICES,get chosen(){return kept();},snow,
  /** Does the land need a new start to look as chosen? */
  get waits(){return snow(G.wreathRoad?.runs?.())!==!!G.wreathRoad?.white;},
  choose(v){if(CHOICES.includes(v)){S.sync(s=>{s.land=v;});looked=-99;}}};
}
