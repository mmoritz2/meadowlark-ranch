/* Real winged horses for the ones that fly close to you. The game makes and moves them the way it does for riders you
 * meet; the far shape gives its place to them and takes it back. Never more than `max`, and only bodies this computer
 * has already, or the one white pegasus. */
export function nearBodies(G,{max=2,breeds=['pegasus']}={}){
 const H=G.horse,R=G.ranchSys;let made=0;
 const rows=G.tables.BREEDS3||[],own=H.ridden?.(),pick=i=>rows.find(b=>b[0]===breeds[i%breeds.length])||(own&&!own.dragon?rows.find(b=>b[0]===own.breed):null);
 return i=>{
  if(i>=max||made>=max||!R?.tickRig)return null;const row=pick(i);if(!row)return null;made++;
  const more=row[7]||{},colors=i===0||!own?.colors||own.dragon?{body:row[5]||'#eeeae2',mane:row[6]||'#ffffff'}:own.colors,ent={parts:H.makeHorse({colors,wings:true,coat:more.coat,horn:more.horn,tack:null,seed:71+i,breed:row[0]}),phase:i*2.1};
  const g=ent.parts.group;g.name='Sky herd | near '+i;g.userData.sky=true;g.rotation.order='YXZ';g.visible=false;G.scene.add(g);let on=false,last=0;
  const dress=()=>{try{H.dressWithRig(ent,ent.parts,colors,{breed:row[0],coat:more.coat,horn:more.horn,wings:true,seed:71+i,wild:true});}catch(e){console.warn('sky herd body',e);}};
  return{get ready(){if(!ent.rig||ent.rigStandIn)dress();return !!ent.rig&&!ent.rigStandIn;},show(v){on=!!v;g.visible=on;},
   setFlight(s,dt,t){if(!on)return;const y=s.y-1.52;g.position.set(s.x,y,s.z);g.rotation.set(s.pitch,s.heading,-s.bank);const r=ent.rig;if(!r)return;last+=dt;r.nativeFlying=true;r.nativeLanding=false;r.nativeRidden=false;r.nativeAltitude=Math.max(5,y-G.world.groundH(s.x,s.z));R.tickRig(ent,s.speed,dt,t,0);},
   dispose(){g.visible=false;try{R.disposeHorseEnt(ent);}catch(e){G.scene.remove(g);}made--;}};
 };
}
