/* How wet a horse is, by horse: from the hose, from rain and from the river. The coat itself is drawn in
   horse-coat-surface.js (hcWater) and horse-hair-surface.js (hhWater); this keeps the numbers and lets him dry. */
export const DRY_S=95;                                               // from dripping to dry, in fair weather
export function soak(w,depth,height){                                // standing in water that deep
 const line=(depth+.10)/height;if(line>=.92){w.line=2;w.wet=1;return w;}
 if(w.line>=2&&w.wet>.3)w.wet=Math.max(w.wet,.62);else{w.line=w.wet>.05&&w.line<2?Math.max(w.line,line):line;w.wet=1;}
 return w;
}
export function dry(w,dt,rain){
 if(rain){if(w.line<2&&w.wet>.4)w.wet=Math.max(.35,w.wet-dt/20);else{w.line=2;w.wet=Math.max(w.wet,Math.min(.84,w.wet+dt/22));}}
 else if(w.wet>0)w.wet=Math.max(0,w.wet-dt/DRY_S);
 if(w.wet<=0&&!rain)w.line=0;return w;
}
export const fresh=()=>({wet:0,foam:0,line:0,run:0,clean:false});
export function createCoatWater(G){
 const all=new Map(),dust=new WeakMap();let clock=0,slow=0;
 const of=id=>{let w=all.get(id);if(!w)all.set(id,w=fresh());return w;};
 function lay(rig,w){
  const u=rig?.horseCoat?.uniforms;
  if(u?.hcWater){const wet=w.wet>.004||w.foam>.004;u.hcWater.value.set(wet?w.wet:0,w.foam,w.line>=2?2:w.line,w.run);u.hcClock.value=clock%400;if(w.clean&&u.hcDust){if(!dust.has(u))dust.set(u,u.hcDust.value);u.hcDust.value=0;}}
  const d=rig?.skin?.material?.userData?.water;if(d?.wet?.value?.set){d.wet.value.set(w.wet>.004?w.wet:0,w.foam,w.line>=2?2:w.line,w.run);d.clock.value=clock%400;}   // a dragon's hide (dragon-horse-skin.js)
  const h=rig?.proudHair?.mesh?.material?.hairWater;if(h)h.value.set(w.line>=2?w.wet:0,w.foam);
 }
 return {of,all,
  tick(dt){
   const h=G.horse.ridden?.();if(!h)return;clock+=dt;slow-=dt;const e=G.onFoot?.parked,rig=e?e.rig:G.horse.RIG?.(),p=G.horse.player,x=e?e.x:p.pos.x,z=e?e.z:p.pos.z;
   if(slow<=0){slow=.25;const w=of(h.id),air=!e&&(p.flying||(p.y||0)>.4),q=air?null:G.onFoot?.waterAt?.(x,z),tall=1.95*(e?e.sc||1:1);
    if(q&&q.depth>.12)soak(w,q.depth,tall);
    const rain=G.time?.skyNow?.()==='rain';for(const [id,v]of all){if(!v.hold)dry(v,.25,rain&&id===h.id);if(!v.wet&&!v.foam&&!v.clean&&id!==h.id)all.delete(id);}}
   lay(rig,of(h.id));
  }};
}
