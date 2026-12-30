/* Places on the travel map that somebody has earned by riding there: every landmark once it has been visited, every bench once somebody has
   rested on it, the old mine once it is open. The stops that were always there stay as they are: this only ever adds. Nothing is kept here,
   what has been visited stands in the save already (s.vistas, s.hobRound.p, s.cave). */
export function createStops({G,homes=[]}){
 const W=G.world,on=new Map();
 /** a dry, level, open place about r metres from (x,z), rather on the side of the ranch, and the way to look from there */
 function beside(x,z,r){const home=Math.atan2(-x,-z);for(const d of[r,r+3,r+6])for(let k=0;k<12;k++){const a=home+(k%2?1:-1)*Math.ceil(k/2)*.5236,px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d,y=W.groundH(px,pz);
   if(!G.worldPkg.open(px,pz)||G.onFoot?.waterAt?.(px,pz)?.depth>0)continue;let level=true;for(let q=0;q<6&&level;q++)if(Math.abs(W.groundH(px+Math.cos(q*1.047)*2,pz+Math.sin(q*1.047)*2)-y)>.9)level=false;if(level)return [px,pz,Math.atan2(x-px,z-pz)];}return null;}
 function add(id,label,x,z,r){if(on.has(id))return false;const p=beside(x,z,r);if(!p)return false;const round=v=>Math.round(v*10)/10;on.set(id,W.addFT([label,round(p[0]),round(p[1]),p[2]]));return true;}
 /** reads what has been visited; returns the names of the stops that are new since the last time */
 function sync(s){const got=[];if(!s)return got;const take=(id,label,x,z,r)=>{if(add(id,label,x,z,r))got.push(label.replace(/^[^\p{L}\p{N}]+/u,''));};
  for(const L of G.vistas?.LAND||[])if(s.vistas?.[L.id])take('v:'+L.id,L.glyph+' '+L.name,L.x,L.z,Math.max(9,Math.min(16,(L.reach||14)-1)));
  for(const o of homes)if(s.hobRound?.p?.[o.h.id])take('b:'+o.h.id,'🧺 '+o.h.name,o.bx+Math.sin(o.face)*1.5,o.bz+Math.cos(o.face)*1.5,3);
  const mine=G.oldMine?.SITE;if(mine&&s.cave?.been){const a=mine.turn+Math.PI;take('mine','⛏️ The old mine',mine.x+Math.sin(a)*4,mine.z+Math.cos(a)*4,6);}   // in front of its round door
  return got;}
 /** is there a landmark within reach that is not on the list yet? Only then the save has to be read */
 const near=(x,z)=>(G.vistas?.LAND||[]).some(L=>!on.has('v:'+L.id)&&Math.hypot(L.x-x,L.z-z)<(L.reach||14)+4);
 return {sync,near,on,beside};
}
