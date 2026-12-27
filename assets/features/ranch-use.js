/* Feature package 'ranch-use': the things on the ranch do something. One sits down on benches, logs,
   chairs and hay, rocks in the rocking chair, swings on the swing; every lamp and every fire can be put out and lit
   again, and at night they really shine on what stands beside them.
   What a piece can do stands in ../ranch-things.mjs. Nothing runs at import time. */
import {SEATS,LAMPS,FLOORS,RESTS,seatOf,sway,swayed} from '../ranch-things.mjs?v=ranch-alive-1';
import {createCoatWater} from '../coat-water.mjs?v=ranch-alive-1';
import {createWash} from '../wash-bay.mjs?v=ranch-alive-1';
import {createRacks,RACKS} from '../ranch-racks.mjs?v=ranch-alive-1';
import {createMusicBox} from '../music-box.mjs?v=ranch-alive-1';
import {createRests} from '../ranch-rest.mjs?v=ranch-alive-1';
import {TACK_PIECES,getTackPiece,ownedTackPiece} from '../tack-collection.mjs?v=tack-summon-20261007';
export const id='ranch-use';
export function install(G){
 const {THREE}=G,W=G.world,RS=G.ranchSys,S=G.save,player=G.horse?.player;if(!THREE||!W?.things||!RS?.decorObjs||!player||!G.onFoot?.sit)return;
 const NEAR=70,SHINE=42,noKey=s=>s,list=new Map(),movers=new Map(),toast=m=>G.toast(m);
 let slow=0,night=0;const water=createCoatWater(G),wash=createWash(G,{water}),horseName=()=>G.horse.ridden?.()?.name||'your horse',racks=createRacks(G,{pieces:TACK_PIECES,find:getTackPiece,owned:ownedTackPiece}),music=createMusicBox(G),rests=createRests(G,{sitOn,water}),MUSIC='bq_music_box';
 const jobOf=t=>SEATS[t]||LAMPS[t]||RESTS[t]||RACKS[t]||t==='wash_rack'||t===MUSIC,taken=()=>wash.busy||rests.busy;

 /* ---- the pieces round about: one thing to press E at for each that can do something ---- */
 function refresh(){
  const here=new Set();
  for(const o of RS.decorObjs){const t=o.d.t;if(!jobOf(t))continue;const far=Math.hypot(o.g.position.x-player.pos.x,o.g.position.z-player.pos.z);if(far>NEAR)continue;here.add(o);if(RACKS[t])racks.near(o,far);
   let e=list.get(o);if(!e){e=make(o);list.set(o,e);}
   const ry=o.g.rotation.y,c=Math.cos(ry),s=Math.sin(ry);for(const k of e.things){const a=k.at;k.x=o.g.position.x+(a?a.x*c+a.z*s:0);k.z=o.g.position.z+(a?a.z*c-a.x*s:0);}
   if(LAMPS[t])shineOf(e);}
  layFloors();
  for(const [o,e] of list)if(!here.has(o))drop(o,e);
 }
 function make(o){
  const e={o,things:[],lamp:null,dark:null,parts:-1},t=o.d.t,add=k=>{k.g=null;k.piece=o;e.things.push(k);W.things.push(k);};
  const A=SEATS[t]?.apart;
  if(SEATS[t]&&!RESTS[t]?.sleep)for(const [i,at] of (A?SEATS[t].at:[null]).entries())add({kind:'seat',id:'seat-'+o.d.id+(i||''),at,reach:A?1.7:Math.max(2.4,SEATS[t].wide+1.5),tick:(dt,k)=>{if(G.onFoot.sitting?.piece===o){k.x=player.pos.x;k.z=player.pos.z;}},label:()=>taken()?'':G.onFoot.sitting?'🪑 Get up (E)':Math.abs(player.speed||0)<3?'🪑 Sit down (E)':'',use:()=>sitOn(o)});
  if(LAMPS[t]&&(A||!SEATS[t]))add({kind:'lamp',id:'lamp-'+o.d.id,reach:A?1.5:2.6,label:()=>wash.busy?'':G.onFoot.sitting?'🪑 Get up (E)':o.d.off?'💡 Light the '+word(t)+' (E)':'💡 Put out the '+word(t)+' (E)',use:()=>G.onFoot.sitting?G.onFoot.standUp():toggle(o)});
  if(RACKS[t])add({kind:'rack',id:'rack-'+o.d.id,reach:2.0,label:()=>taken()||G.onFoot.sitting?'':racks.label(o),use:()=>racks.next(o)});
  if(t===MUSIC)add({kind:'music',id:'music-'+o.d.id,reach:2.1,label:()=>{if(taken())return '';const p=music.playing;return p?.where===o?'🎵 '+p.tune.name+' · next (E)':'🎵 Play the music box (E)';},use:()=>{const n=music.next(o);if(n)toast('🎵 '+n.name);}});
  if(RESTS[t])add(rests.thing(o));
  if(t==='wash_rack')add({kind:'wash',id:'wash-'+o.d.id,reach:3.6,label:()=>wash.busy?wash.bay===o?wash.label():'':G.onFoot.sitting?'':Math.abs(player.speed||0)<4?'🚿 Wash '+horseName()+' (E)':'',use:()=>wash.start(o),tick:(dt,k)=>{const h=G.horse.ridden?.(),r=o.g.rotation.y;if(wash.bay===o){k.x=player.pos.x;k.z=player.pos.z;}   // while he is still wet the way on to his back comes first, and the bay is at its tap
   else if(h&&water.of(h.id).wet>.12&&G.onFoot.on){k.x=o.g.position.x-1.6*Math.cos(r);k.z=o.g.position.z+1.6*Math.sin(r);}else{k.x=o.g.position.x;k.z=o.g.position.z;}}});
  return e;
 }
 /* the floors round about, for the mask that keeps the grass off them (ranch-arrival-landscape.mjs) */
 let laid='';const size=new WeakMap();
 function sizeOf(o){let s=size.get(o.g);if(!s){const r=o.g.rotation.y;o.g.rotation.y=0;o.g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(o.g);o.g.rotation.y=r;o.g.updateWorldMatrix(true,true);if(b.isEmpty())return null;s={x:(b.min.x+b.max.x)/2-o.g.position.x,z:(b.min.z+b.max.z)/2-o.g.position.z,hx:(b.max.x-b.min.x)/2-.02,hz:(b.max.z-b.min.z)/2-.02};if(o.d.t==='wash_rack')Object.assign(s,{x:.02,z:0,hx:1.42,hz:1.54});size.set(o.g,s);}return s;}
 function layFloors(){
  const U=G.placedFloors;if(!U)return;const near=RS.decorObjs.filter(o=>FLOORS.has(o.d.t)&&o.g.visible).map(o=>[Math.hypot(o.g.position.x-player.pos.x,o.g.position.z-player.pos.z),o]).filter(a=>a[0]<NEAR).sort((a,b)=>a[0]-b[0]).slice(0,16),key=near.map(([,o])=>o.d.t+o.g.position.x.toFixed(2)+o.g.position.z.toFixed(2)+o.g.rotation.y.toFixed(2)).join();
  if(key===laid)return;laid=key;let n=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(const [,o] of near){const s=sizeOf(o);if(!s)continue;const r=o.g.rotation.y,c=Math.cos(r),q=Math.sin(r),x=o.g.position.x+s.x*c+s.z*q,z=o.g.position.z-s.x*q+s.z*c,e=Math.hypot(s.hx,s.hz);U.placedBox.value[n].set(x,z,s.hx,s.hz);U.placedTurn.value[n++].set(q,c);x0=Math.min(x0,x-e);x1=Math.max(x1,x+e);z0=Math.min(z0,z-e);z1=Math.max(z1,z+e);}
  U.placedAll.value.set((x0+x1)/2||0,(z0+z1)/2||0,n?((x1-x0)**2+(z1-z0)**2)/4:-1,n);
 }
 function drop(o,e){racks.drop(o);if(music.playing?.where===o)music.stop();for(const k of e.things){const i=W.things.indexOf(k);if(i>=0)W.things.splice(i,1);}if(e.lamp){e.lamp.removeFromParent();e.lamp.dispose();}list.delete(o);movers.delete(o);}
 const word=t=>LAMPS[t].word||(/lantern/.test(t)?'lantern':/fairy|jar|arch|tree|tent|posts/.test(t)?'lights':'lamp');

 /* ---- sitting ---- */
 const ray=new THREE.Raycaster(),from=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
 /* the top of the piece at a place: what one would sit on */
 function heightAt(o,x,z){o.g.updateWorldMatrix(true,true);const y=o.g.position.y;from.set(x,y+1.25,z);ray.set(from,down);ray.far=1.3;const hit=ray.intersectObject(o.g,true).find(h=>h.object.visible&&h.object.material?.name!=='Boutique | lamplight on the ground');return hit?hit.point.y:null;}
 function sitOn(o){
  if(G.onFoot.sitting)return G.onFoot.standUp();
  if(player.flying||(player.y||0)>.5||G.course?.get?.())return toast('🪑 Not just now.');
  const q=seatOf({t:o.d.t,x:o.g.position.x,z:o.g.position.z,ry:o.g.rotation.y},player.pos);if(!q)return false;
  const top=heightAt(o,q.x,q.z);if(top==null)return toast('🪑 It is still on its way — try again in a moment.');
  const floor=W.groundH(q.x+Math.sin(q.h)*.4,q.z+Math.cos(q.h)*.4),spot={...q,seat:Math.max(.2,Math.min(.9,top-floor)),floor,view:q.look||2.55,piece:o,move:q.move?(ph,amt)=>sway(q.move,ph,amt):null};
  if(!G.onFoot.sit(spot))return false;
  if(q.move){const part=q.move.part?o.g.getObjectByName(q.move.part):o.g;if(part)movers.set(o,{o,part,move:q.move,ph:0,amt:0,own:part===o.g,base:part.position.clone()});}
  return true;
 }
 function moveSeats(dt){
  for(const [o,m] of movers){
   const live=G.onFoot.sitting?.piece===o?G.onFoot.seatMotion():null;
   if(live){m.ph=live.ph;m.amt=live.amt;}else{m.ph+=dt;m.amt*=Math.exp(-dt*.75);}
   const k=swayed(sway(m.move,m.ph,m.amt)),p=m.part;
   p.rotation.order='YXZ';p.rotation.x=k.pitch;
   if(m.own){const h=p.rotation.y;p.position.set(o.g.position.x,m.base.y+k.y,o.g.position.z);if(Math.abs(k.z)>1e-4){p.position.x=m.base.x+Math.sin(h)*k.z;p.position.z=m.base.z+Math.cos(h)*k.z;}}
   else p.position.set(m.base.x,m.base.y+k.y,m.base.z+k.z);
   if(!live&&m.amt<.004){p.rotation.x=0;p.position.copy(m.base);movers.delete(o);}
  }
 }

 /* ---- lamps ---- */
 const POOL='Boutique | lamplight on the ground',FLAME='Boutique | fire flame',darkOf=new WeakMap(),box=new THREE.Box3(),one=new THREE.Box3();
 const glows=m=>!!m?.emissive&&(m.userData.lampOf||m.emissiveIntensity>.02&&m.emissive.getHex()!==0);
 const unlit=m=>{if(!darkOf.has(m)){const d=m.clone();d.emissiveIntensity=0;d.name=m.name+' | out';d.userData={...m.userData,lampOf:m};if(d.color&&!/panes|glass/i.test(m.name))d.color.multiplyScalar(.62);darkOf.set(m,d);}return darkOf.get(m);};
 const unlitMaterials=o=>o.userData.lampMat;
 function paint(e){ // every glowing part of the piece, on or off
  const off=!!e.o.d.off;e.o.g.traverse(m=>{if(!m.isMesh||Array.isArray(m.material))return;const n=m.material.name;
   if(n===POOL||n===FLAME){m.visible=!off;return;}
   if(off&&!unlitMaterials(m)&&glows(m.material)){m.userData.lampMat=m.material.uuid;m.userData.lampOn=null;keepOn.set(m,m.material);m.material=unlit(m.material);}
   else if(!off&&unlitMaterials(m)){m.material=keepOn.get(m)||m.material;delete m.userData.lampMat;}});
 }
 const keepOn=new WeakMap();
 function lightSpot(e){ // the middle of what glows
  box.makeEmpty();e.o.g.updateWorldMatrix(true,true);e.o.g.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)&&(m.material.name===FLAME||m.material.name!==POOL&&glows(keepOn.get(m)||m.material)))box.union(one.setFromObject(m));});
  return box.isEmpty()?null:box.getCenter(new THREE.Vector3());
 }
 function shineOf(e){
  let n=0;e.o.g.traverse(()=>n++);
  if(n!==e.parts||e.dark!==!!e.o.d.off){e.parts=n;e.dark=!!e.o.d.off;paint(e);e.spot=lightSpot(e);e.sx=null;}
  const L=LAMPS[e.o.d.t],near=Math.hypot(e.o.g.position.x-player.pos.x,e.o.g.position.z-player.pos.z)<SHINE,want=near&&night>.02&&!e.dark&&e.spot;
  if(!want){if(e.lamp)e.lamp.intensity=0;return;}
  if(!e.lamp){e.lamp=G.lampLight.lamp(L.color||(L.fire?'#ff9a4c':'#ffbf7a'),0,L.far,1.7);e.lamp.name='Ranch lamp';G.scene.add(e.lamp);}
  const key=e.o.g.position.x.toFixed(2)+e.o.g.position.z.toFixed(2)+e.o.g.rotation.y.toFixed(2);if(e.sx!==key){e.sx=key;e.spot=lightSpot(e)||e.spot;e.lamp.position.copy(e.spot);}
 }
 function toggle(o){
  const off=!o.d.off;if(off)o.d.off=true;else delete o.d.off;
  S.sync(s=>{const d=(s.decor||[]).find(d=>d.id===o.d.id);if(d){if(off)d.off=true;else delete d.off;}});
  const e=list.get(o);if(e){paint(e);shineOf(e);}
  try{G.beep(off?520:340,off?300:620,.09,'triangle',.05);}catch(err){}
  return true;
 }

 G.on('tick',(dt,t)=>{
  dt=Math.min(dt||.016,.1);slow-=dt;
  if(slow<=0){slow=.5;const d=G.time.dayT(),e=-12+66*(.5-.5*Math.cos(d*Math.PI*2)),k=Math.max(0,Math.min(1,(e+4)/18));night=1-k*k*(3-2*k);refresh();}
  if(movers.size)moveSeats(dt);
  wash.light(1-.72*night);wash.tick(dt,t);water.tick(dt);rests.tick(dt,t);
  {const p=music.playing;if(p){const g=p.where.g;music.tick(dt,Math.hypot(g.position.x-player.pos.x,g.position.z-player.pos.z));const pony=g.getObjectByName('Boutique | music box horse');if(pony)pony.rotation.y+=dt*.9;}}
  if(night>.02)for(const e of list.values())if(e.lamp&&!e.dark){const L=LAMPS[e.o.d.t];e.lamp.intensity=night*L.light*6*(L.fire?.86+.10*Math.sin(t*9.1+e.o.g.position.x)+.07*Math.sin(t*17.3+e.o.g.position.z):1);}
 });
 G.on('camera',c=>{if(!wash.camera(c))rests.camera(c);});
 G.on('decorRemoved',d=>{slow=0;if(wash.bay?.d===d)wash.stop(false);rests.gone(d);});
 G.ranchUse={sitOn,toggle,wash,water,racks,music,rests,refresh:()=>{slow=0;refresh();},pieces:()=>[...list.values()],night:()=>night};
}
