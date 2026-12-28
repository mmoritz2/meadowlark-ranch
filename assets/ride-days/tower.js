/* The tower of parcels on the horse: a board behind the saddle that rides with the back, and the parcels on it, each a
   little more tilted than the one below. Parcels can fly up onto it, slide off, tumble into the grass, lie there, and sail
   over to somebody who has been waiting for them. The rules are in tall-post.mjs; this is what they look like. */
import {createTower,PARCELS} from './tall-post.mjs?v=1';
import {loadParcels,parcelGeometry,henGeometry,rackGeometry} from './parcels.js?v=mill-run-1';
import {backOf} from '../saddle-ribbons.mjs?v=2';
const TURN=[.05,-.11,.16,-.07,.21,-.24,.12,-.18,.28],mix=(a,b,k)=>a+(b-a)*k,soft=k=>k*k*(3-2*k);
export async function createTowerArt({THREE:T,scene,ground,warm}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),Y=V(0,1,0),group=new T.Group();group.name='The tall post';group.userData.collisionIgnore=true;
 const mat=await loadParcels(T),mesh=(g,name)=>{const m=new T.Mesh(g,mat);m.name=name;m.castShadow=m.receiveShadow=true;m.raycast=()=>{};m.frustumCulled=false;m.userData.collisionIgnore=true;return m;};
 const parcels=PARCELS.map((p,i)=>{const m=mesh(parcelGeometry(T,p.id),'Parcel '+p.id),o={...p,i,m,yaw:TURN[i%TURN.length],state:'away',y:0,at:V(),q:Q(),v:V(),w:V(),t:0};m.visible=false;group.add(m);
  if(p.id==='crate'){o.hen=mesh(henGeometry(T),'The hen');o.hen.position.set(-.05,.30,.02);m.add(o.hen);}return o;});
 const rack=mesh(new T.BufferGeometry(),'Post board');rack.matrixAutoUpdate=false;rack.visible=false;group.add(rack);
 if(warm){for(const p of parcels)p.m.visible=true;rack.geometry=rackGeometry(T,x=>.05+x*x*3);rack.visible=true;await warm(group);for(const p of parcels)p.m.visible=false;rack.visible=false;}
 scene.add(group);
 let seat=null,tower=createTower([]),t=0;const now=new T.Matrix4(),p=V(),q=Q(),full=Q(),flat=Q(),base=Q(),tilt=Q(),axis=V(),fwd=V(),up=V(),e=new T.Euler(),scl=V(),spot=V(),turn=Q();
 /** F: the horse as boutique-wear.js measures it. false when there is no room for a board on this back. */
 function mount(F,{z=-.67}={}){
  const at=F&&backOf(F);if(!at)return false;let top=-9;for(let x=-.10;x<=.101;x+=.05)for(let k=-.16;k<=.161;k+=.04)top=Math.max(top,at(x,z+k));if(top<0)return false;
  const y=top+.046;
  let W=F.near(V(0,top,z)).slice().sort((a,b)=>b[1]-a[1])[0][0];
  rack.geometry.dispose();rack.geometry=rackGeometry(T,(x,k)=>{const h=at(x,z+k);return h<0?.2:y-h;});seat={bone:F.B[W],was:F.B[W].matrixWorld.clone().invert(),from:F.scene.matrixWorld.clone(),y,z,k:V().setFromMatrixScale(F.scene.matrixWorld).x||1,fresh:true};
  seat.size=mix(1,seat.k,.6);rack.visible=true;return true;
 }
 function unmount(){seat=null;rack.visible=false;tower=createTower([]);for(const o of parcels){o.state='away';o.m.visible=false;}}
 const byId=id=>parcels.find(o=>o.id===id),aboard=()=>tower.list.map(o=>byId(o.id));
 function place(o,x,z,yaw=o.yaw){o.state='lying';o.m.visible=true;o.at.set(x,ground(x,z),z);o.q.setFromAxisAngle(Y,yaw);o.m.scale.setScalar(1);}
 /** sail through the air: to a point, or (no point) up onto the tower */
 function fly(o,to=null,{sec=.7,high=1.1,after=null,yaw=o.yaw}={}){o.state='flying';o.m.visible=true;o.t=0;o.sec=sec;o.high=high;o.to=to;o.after=after;o.a=o.at.clone();o.qa=o.q.clone();o.qb=Q().setFromAxisAngle(Y,yaw);o.s0=o.m.scale.x;}
 function fall(f,speed,heading){const o=byId(f.parcel.id),c=Math.cos(heading),s=Math.sin(heading),lx=f.x*1.7+f.vx*.9,lz=f.z*1.7+f.vz*.9;o.state='falling';o.v.set(Math.sin(heading)*speed*.72+c*lx+s*lz,1.5,Math.cos(heading)*speed*.72-s*lx+c*lz);
  o.w.set(f.z*5,.8*(o.i%2?1:-1),f.x*-5);o.w.applyAxisAngle(Y,heading);o.hops=0;o.t=0;return o;}
 /* the tower itself */
 function pose(dt){
  if(!seat)return;seat.bone.updateWorldMatrix(true,false);now.copy(seat.bone.matrixWorld).multiply(seat.was).multiply(seat.from);
  p.set(0,seat.y,seat.z).applyMatrix4(now);rack.matrix.copy(now).multiply(new T.Matrix4().makeTranslation(0,seat.y,seat.z));rack.matrixWorldNeedsUpdate=true;
  now.decompose(axis,full,scl);fwd.set(0,0,1).applyQuaternion(full);flat.setFromAxisAngle(Y,Math.atan2(fwd.x,fwd.z));q.copy(flat).slerp(full,.55);
  if(seat.fresh){base.copy(q);seat.fresh=false;}else base.slerp(q,1-Math.exp(-dt*16));
  let y=0;tilt.copy(base);tower.list.forEach((r,i)=>{const o=byId(r.id),j=tower.joints[i],h=o.h*seat.size;
   if(o.y==null||o.state!=='aboard'){o.y=y;o.state='aboard';}o.y+=(y-o.y)*(1-Math.exp(-dt*9));
   e.set(j.z,0,-j.x);tilt.multiply(turn.setFromEuler(e));up.set(0,1,0).applyQuaternion(tilt);
   o.at.copy(p).addScaledVector(up,o.y-y);o.q.copy(tilt).multiply(turn.setFromAxisAngle(Y,o.yaw));o.m.scale.setScalar(seat.size);p.addScaledVector(up,h);y+=h;});
  spot.copy(p);seat.high=y;
 }
 function tick(dt,{push=null,speed=0,heading=0}={}){
  dt=Math.min(.05,Math.max(0,dt));t+=dt;let fell=null;if(push&&seat){const f=tower.step(dt,push);if(f)fell=fall(f,speed,heading);}
  pose(dt);
  for(const o of parcels){
   if(o.state==='flying'){o.t+=dt;const k=Math.min(1,o.t/o.sec),u=soft(k),B=o.to||spot;o.at.lerpVectors(o.a,B,u);o.at.y=mix(o.a.y,B.y,u)+Math.sin(k*Math.PI)*o.high;o.q.slerpQuaternions(o.qa,o.to?o.qb:turn.copy(tilt).multiply(q.setFromAxisAngle(Y,o.yaw)),u);o.m.scale.setScalar(mix(o.s0,o.to?1:seat?.size||1,u));
    if(k>=1){const f=o.after;o.after=null;if(o.to)o.state='lying';else{tower.add({...PARCELS[o.i],for:o.for});o.y=null;}f?.(o);}}
   else if(o.state==='falling'){o.t+=dt;o.v.y-=9.8*dt;o.at.addScaledVector(o.v,dt);const g=ground(o.at.x,o.at.z),w=o.w.length();if(w>.001){turn.setFromAxisAngle(axis.copy(o.w).divideScalar(w),w*dt);o.q.premultiply(turn);}
    if(o.at.y<g&&o.v.y<0){o.at.y=g;o.hops++;o.v.y*=-.34;o.v.x*=.5;o.v.z*=.5;o.w.multiplyScalar(.45);if(o.hops>2||o.v.y<.5){o.state='settling';o.t=0;o.qa=o.q.clone();o.qb=Q().setFromAxisAngle(Y,o.yaw+Math.atan2(o.v.x,o.v.z));}}}
   else if(o.state==='settling'){o.t+=dt;const k=soft(Math.min(1,o.t/.45));o.q.slerpQuaternions(o.qa,o.qb,k);o.at.y=ground(o.at.x,o.at.z)+Math.sin(k*Math.PI)*.10;if(k>=1)o.state='lying';}
   if(o.state==='away')continue;o.m.position.copy(o.at);o.m.quaternion.copy(o.q);
   if(o.hen){const s=Math.sin(t*1.3)+Math.sin(t*3.7+1)*.4,jerk=Math.round(s*2.2)/2.2;o.look=mix(o.look||0,jerk*.55,1-Math.exp(-dt*14));const alarm=o.state==='falling'?1:0;o.hen.position.y=.30+.012*Math.sin(t*5.1)+alarm*.03;o.hen.rotation.set(alarm*Math.sin(t*30)*.2,o.look,0);}
  }
  return fell;
 }
 function dispose(){group.removeFromParent();rack.geometry.dispose();}
 return {group,mount,unmount,place,fly,tick,parcels,aboard,byId,dispose,get tower(){return tower;},load(list){tower=createTower(list);for(const r of list){const o=byId(r.id);o.for=r.for;o.y=null;o.m.visible=true;}},take(who){return tower.take(who).map(r=>byId(r.id));},get seat(){return seat;},get high(){return seat?.high||0;},spot};
}
