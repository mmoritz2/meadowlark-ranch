// Makes the valley's squares away from the page, so riding never waits for them.
import {buildTile,transfers,surroundings,createLand} from './tile.mjs?v=larkgate-1';
import {foothillHeight} from '../outer-landscape.js?v=northern-watershed-2';
import {regionalProfileAt} from '../regional-landscape.mjs?v=regional-relief-1';
let old=null,land=null;
self.onmessage=({data})=>{
 try{
  if(data.around){old=surroundings(data.around,foothillHeight,regionalProfileAt);land=createLand(old);self.postMessage({ready:true});return;}
  const tile=buildTile(land,old,data.tx,data.tz);self.postMessage({tile},transfers(tile));
 }catch(error){self.postMessage({error:String(error?.stack||error),tx:data.tx,tz:data.tz});}
};
self.postMessage({started:true});
