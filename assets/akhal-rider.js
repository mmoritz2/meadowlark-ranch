/* What the rider holds on to when the horse is the Akhal-Teke body: seat, stirrup treads, bit, and the reins from the
 * bit along the neck to her fists. The same names as native-rider.js, for a horse without hidden source tack. */
import {ribbon} from './native-rider.js?v=mount-frame-reins-20261008';
import {hangingPoint,underHand,swappedLock} from './akhal-hair.js?v=in-slices-1';
import {atOnce} from './in-steps.mjs?v=1';

/* Which points of the skin make the seat without a saddle, and which points of neck and mane the reins lie on. To find them
 * every point of the horse is looked at, some 30 ms of standing still, and she is put on her horse again and again: so they are
 * found once for each breed and kept with its points; `ridingAhead` does it in small steps before anybody sits there. Always on the
 * horse as it was made: whoever is asked first may be grazing, and what is found on him holds for all the others. */
const standing=(rig,make)=>rig.asMade?rig.asMade(make):make(),found=(rig,work)=>{const r=work.next();return r.done?r.value:standing(rig,()=>atOnce(work));};   // what is known already comes with the first step
const FOUND=new WeakMap(),keep=(points,key,value)=>{let m=FOUND.get(points);if(!m)FOUND.set(points,m=new Map());if(m.size>7)m.delete(m.keys().next().value);m.set(key,value);return value;};
const bitOf=(THREE,rig,side,out=new THREE.Vector3(),v=new THREE.Vector3())=>{const {tack,bitRanges}=rig.nativeContacts,[a,b]=bitRanges[side];out.set(0,0,0);for(let i=a;i<=b;i++){tack.getVertexPosition(i,v);out.add(v.applyMatrix4(tack.matrixWorld));}return out.multiplyScalar(1/(b-a+1));};
function* skinSteps({THREE,rig,mount,scale}){
 const skin=rig.skin,points=skin.geometry.attributes.position,key='skin '+Math.round(scale*20),known=FOUND.get(points)?.get(key);if(known)return known;yield;
 rig.scene.updateWorldMatrix(true,true);const to=mount.matrixWorld.clone().invert(),p=new THREE.Vector3(),own=q=>q.applyMatrix4(to),seat=own(rig.nativeSeatFollower.getWorldPosition(new THREE.Vector3())),near=[],sides=[];to.multiply(skin.matrixWorld);
 const toOwn=mount.matrixWorld.clone().invert();for(const [name,sign]of [['left',-1],['right',1]])sides.push({name,sign,bit:bitOf(THREE,rig,name).applyMatrix4(toOwn),cells:new Map(),far:new Map()});
 for(let i=0;i<points.count;i++){
  if(i%2500===2499)yield;skin.getVertexPosition(i,p);p.applyMatrix4(to);
  if(Math.abs(p.x-seat.x)<.075/scale&&Math.abs(p.z-seat.z)<.10/scale&&p.y>seat.y-.30/scale&&p.y<seat.y+.08/scale)near.push([p.y,i]);
  for(const {sign,bit,cells,far}of sides){const x=p.x*sign;if(x<.045||p.y<bit.y-.62||p.z>bit.z-.06||p.z<seat.z+.17)continue;const cell=Math.round(p.y/.045)+','+Math.round(p.z/.045);if(!far.has(cell)||x>far.get(cell)){far.set(cell,x);cells.set(cell,i);}}
 }
 return keep(points,key,{bare:near.sort((a,b)=>b[0]-a[0]).slice(0,8).map(n=>n[1]),neck:Object.fromEntries(sides.map(s=>[s.name,[...s.cells.values()]])),bits:Object.fromEntries(sides.map(s=>[s.name,s.bit])),seat});
}
/* The locks beside the neck, as they hang from the standing horse: number and place. */
function* hairSteps({THREE,rig,mount}){
 const mesh=rig.proudHair?.mesh;if(!mesh)return null;const points=mesh.geometry.attributes.position,known=FOUND.get(points)?.get('hair');if(known)return known;yield;
 rig.scene.updateWorldMatrix(true,true);const back=mount.matrixWorld.clone().invert(),to=back.clone().multiply(mesh.matrixWorld),p=new THREE.Vector3(),seat=rig.nativeSeatFollower.getWorldPosition(new THREE.Vector3()).applyMatrix4(back),bits=['left','right'].map(side=>bitOf(THREE,rig,side).applyMatrix4(back)),low=Math.min(bits[0].y,bits[1].y)-.62,front=Math.max(bits[0].z,bits[1].z)-.06,ids=[],at=[];
 for(let i=0;i<points.count;i++){if(i%2500===2499)yield;mesh.getVertexPosition(i,p);p.applyMatrix4(to);if(Math.abs(p.x)<.03||p.y<low||p.z>front||p.z<seat.z+.10)continue;ids.push(i);at.push(p.x,p.y,p.z);}
 return keep(points,'hair',{ids:Uint32Array.from(ids),at:Float32Array.from(at)});
}
export function* ridingAhead({THREE,rig,mount,scale=1}){for(const work of [skinSteps({THREE,rig,mount,scale}),hairSteps({THREE,rig,mount})])while(!standing(rig,()=>work.next()).done)yield;}

/** Saddled, bareback or wild, and where she sits without a saddle. */
export function createAkhalTackModes({THREE,rig,mount=rig.scene.parent,collectionOwned=false}={}){
 const tack=rig.nativeContacts.tack,skin=rig.skin,follower=rig.nativeSeatFollower,point=new THREE.Vector3(),seat=new THREE.Vector3(),bareIds=[];
 let mode='saddled',disposed=false;
 if(mount){
  rig.scene.updateWorldMatrix(true,true);follower.getWorldPosition(seat);mount.worldToLocal(seat);
  bareIds.push(...found(rig,skinSteps({THREE,rig,mount,scale:Math.max(.01,mount.getWorldScale(new THREE.Vector3()).y)})).bare);
 }
 function barebackSeatLocal(){
  if(!mount)return null;rig.scene.updateWorldMatrix(true,false);rig.scene.updateMatrixWorld(true);seat.set(0,0,0);
  if(bareIds.length){for(const i of bareIds){skin.getVertexPosition(i,point);point.applyMatrix4(skin.matrixWorld);seat.add(mount.worldToLocal(point));}seat.multiplyScalar(1/bareIds.length);}
  else{follower.getWorldPosition(seat);mount.worldToLocal(seat);seat.y-=.088;}
  return seat.clone();
 }
 return {sourceGeometry:tack.geometry,tack,barebackSeatLocal,collectionOwned,
  setMode(value){if(disposed||!['saddled','bareback','wild'].includes(value))return false;mode=value;return true;},setLiveReins(){},get mode(){return mode;},
  inspect(){return {mode,collectionOwned,saddleVisible:false,bridleVisible:false,reinsVisible:false,sourceReinsVisible:false,triangles:0,bridleTriangles:0,sourceTriangles:0,sourceGeometryPreserved:true,barebackSeat:barebackSeatLocal()?.toArray()||null,barebackSeatVertices:bareIds.slice()};},
  dispose(){disposed=true;}};
}

/** Two straps from the bit past the outside of the neck to her hands. */
function createReins({THREE,scene,rig,mount,rider,contact}){
 const group=new THREE.Group();group.name='Akhal leather reins';scene.add(group);
 const leather=new THREE.MeshStandardMaterial({color:0x512810,roughness:.82,metalness:0,side:THREE.DoubleSide}),skin=rig.skin,p=new THREE.Vector3(),sides={};
 // The strap lies on the mane, not among the loose strands: between ring and hand it wins against hair up to 8 cm in front of it.
 const strap=leather.clone();strap.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{float akT=float(gl_VertexID/8)/42.0,akB=.080*smoothstep(0.0,.14,akT)*(1.0-smoothstep(.86,.97,akT));vec4 akQ=projectionMatrix*vec4(mvPosition.xyz*(1.0-akB/max(length(mvPosition.xyz),.4)),1.0);gl_Position.z=akQ.z/akQ.w*gl_Position.w;}');};strap.customProgramCacheKey=()=>'akhal-rein-1';
 // The outside of the neck as some eighty points a side, found once on the standing horse. The strap runs straight from
 // the bit to the hand, whether the neck is high or stretched, and bows out only where the neck is in its way.
 rig.scene.updateWorldMatrix(true,true);const {neck,bits,seat}=found(rig,skinSteps({THREE,rig,mount,scale:Math.max(.01,mount.getWorldScale(new THREE.Vector3()).y)})),locks=found(rig,hairSteps({THREE,rig,mount})),hair=locks?{mesh:rig.proudHair.mesh,...locks}:null;
 for(const side of ['left','right']){
  const sign=side==='left'?-1:1,bit=bits[side];
  // Over a long mane the strap lies on the hair: the same grid once more, from the locks that hang farthest out.
  const own=neck[side].map(i=>[skin,i]),pick=()=>{const ids=own.slice();if(hair){const heap=new Map();for(let n=0;n<hair.ids.length;n++){const i=hair.ids[n],qx=hair.at[n*3],qy=hair.at[n*3+1],qz=hair.at[n*3+2],x=qx*(swappedLock(hair.mesh,i)?-sign:sign);if(x<.03||qy<bit.y-.62||qz>bit.z-.06||qz<seat.z+.10)continue;const cell=Math.round(qy/.045)+','+Math.round(qz/.045);if(!heap.has(cell))heap.set(cell,[]);heap.get(cell).push([x,i]);}for(const list of heap.values())if(list.length>7)ids.push([hair.mesh,list.sort((a,b)=>a[0]-b[0])[Math.floor(list.length*.95)][1]]);}return ids;};
  const ids=pick();
  const skinAt=ids.map(()=>new THREE.Vector3());
  sides[side]={sign,ids,skinAt,pick,parting:hair?.mesh.userData.akShape?.phBunch.w||0,main:ribbon(THREE,group,strap,side+' bit-to-fist rein',.019),loose:ribbon(THREE,group,leather,side+' loose rein end',.019,20,.16),bit:null,hand:null};
 }
 const frame=new THREE.Quaternion(),offset=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(frame);
 function update(){
  mount.getWorldQuaternion(frame);rider.fitG?.updateMatrixWorld(true);const sway=rig.proudHair?.uniforms.phSway.value;
  for(const side of ['left','right']){
   const r=sides[side],sign=r.sign,bit=contact(side),hand=rider.holds?.[side]?.clone()||(side==='left'?rider.handL:rider.handR).getWorldPosition(new THREE.Vector3()),knots=[bit];   // holds: a hand is waving, the other one has its rein
   const from=mount.worldToLocal(bit.clone()),to=mount.worldToLocal(hand.clone());
   // A mane that streams back in the wind and in the jump takes the strap along on its outside.
   // Under her hand it lies flat on the neck; the points of the skin come first in the list.
   let flat=to.x*sign-.012;
   const parting=hair?.mesh.userData.akShape?.phBunch.w||0;if(parting!==r.parting){r.parting=parting;r.ids=r.pick();r.skinAt=r.ids.map(()=>new THREE.Vector3());}   // the mane has been laid to the other side
   r.ids.forEach(([mesh,i],k)=>{const hair=mesh!==skin;if(hair)hangingPoint(THREE,mesh,i,p,sway);else mesh.getVertexPosition(i,p);const at=r.skinAt[k].copy(mount.worldToLocal(p.applyMatrix4(mesh.matrixWorld))),near=Math.hypot(at.y-to.y,at.z-to.z);if(hair)at.x=sign*(underHand(at.x*sign,flat,near)+.010);else if(near<.06)flat=Math.max(flat,at.x*sign+.008);});
   rig.proudHair?.hand(side,mount.localToWorld(p.set(sign*flat,to.y,to.z)));
   const long=from.distanceTo(to);
   const wide=q=>{const at=r.skinAt,y=q.y,z=q.z;let far=q.x*sign;for(let i=0;i<at.length;i++){const v=at[i],dy=v.y-y,dz=v.z-z,d2=dy*dy+dz*dz;if(d2<.0081)far=Math.max(far,v.x*sign+.019-.22*Math.sqrt(d2));}return far;},outside=q=>{q.x=sign*wide(q);return mount.localToWorld(q);};
   // A strap under pull is straight from one place where it touches to the next: it never dips in between two of them.
   const line=[{t:0,x:from.x*sign}];for(const t of [.12,.24,.36,.47,.57,.66,.75,.83,.90]){if((1-t)*long<.15)break;const q=from.clone().lerp(to,t);q.y-=.022*Math.sin(Math.PI*t);line.push({t,q,x:wide(q)});}   // the last stretch belongs to the hand
   line.push({t:1,x:to.x*sign});for(let n=0;n<14;n++)for(let i=1;i<line.length-1;i++){const a=line[i-1],b=line[i],c=line[i+1];b.x=Math.max(b.x,a.x+(c.x-a.x)*(b.t-a.t)/(c.t-a.t));}
   for(const {q,x} of line)if(q){q.x=sign*x;knots.push(mount.localToWorld(q));}
   // Into the fist from below and in front, as in the saddle; high over a fence the strap comes from elsewhere: then straight on.
   const last=knots.at(-1),low=offset(sign*.05,-.045,.12),way=last.clone().sub(hand),fits=low.dot(way)/(low.length()*way.length()||1),b=Math.min(1,Math.max(0,(fits-.78)/.15)),near=hand.clone().add(way.multiplyScalar(.5).lerp(low,b*b*(3-2*b)));
   knots.push(b<1?outside(mount.worldToLocal(near)):near,hand);
   const out=offset(sign,.12,0).normalize();r.main.update(knots,out);
   const drop=(x,y,z)=>hand.clone().add(offset(sign*x,y,z));r.loose.update([hand,drop(.012,-.030,-.022),drop(.026,-.095,-.030),drop(.034,-.170,-.022),drop(.038,-.245,-.010)],out);
   r.bit=bit;r.hand=hand;
  }
 }
 // Her hands go up the neck over a fence: beside the crest, never through it. Where the neck is too broad for that, over it.
 function clearHand(side,q){
  const r=sides[side],sign=r.sign,wide=y=>{let far=0;for(let k=0;k<r.ids.length;k++){if(r.ids[k][0]!==skin)break;const v=r.skinAt[k],d=Math.hypot(v.y-y,v.z-q.z);if(d<.10)far=Math.max(far,v.x*sign*Math.min(1,(.10-d)/.05));}return far;};
  let y=q.y,w=wide(y);const own=q.x*sign,room=.075;for(let n=0;n<14&&w+.048-own>room;n++)w=wide(y+=.02);
  const push=Math.max(0,w+.048-own),up=y-q.y,at=r.clear||={x:0,y:0};at.x+=(push-at.x)*.35;at.y+=(up-at.y)*.35;q.x+=sign*at.x;q.y+=at.y;return q;
 }
 return {group,update,clearHand,setColor(value){for(const m of [leather,strap])m.color.set(value||0x512810);},
  inspect(){const at=a=>a?.toArray()||null;return {sides:Object.fromEntries(Object.entries(sides).map(([k,r])=>[k,{bit:at(r.bit),hand:at(r.hand),mainStart:at(r.main.centerline[0]),mainEnd:at(r.main.centerline.at(-1)),neckPoints:r.ids.length,mainWidthM:r.main.widthM}]))};},
  dispose(){group.removeFromParent();for(const r of Object.values(sides)){r.main.mesh.geometry.dispose();r.loose.mesh.geometry.dispose();}leather.dispose();strap.dispose();}};
}

export function createAkhalRiderBridge({THREE,scene,mount,rig,rider,saddleProxy,bitL,bitR,collectionOwned=false}){
 const follower=rig.nativeSeatFollower,contacts=rig.nativeContacts,tack=contacts.tack,modes=createAkhalTackModes({THREE,rig,mount,collectionOwned}),v=new THREE.Vector3();
 let reins=null,enabled=false,wanted=false,color=null,disposed=false,last=null;
 const live=()=>{if(disposed)throw Error('Akhal rider bridge disposed');};
 const mean=range=>{const o=new THREE.Vector3();for(let i=range[0];i<=range[1];i++){tack.getVertexPosition(i,v);o.add(v.applyMatrix4(tack.matrixWorld));}return o.multiplyScalar(1/(range[1]-range[0]+1));};
 const seatLocal=()=>{live();follower.getWorldPosition(v);return mount.worldToLocal(v.clone());};
 function updateContacts(){
  live();rig.scene.updateWorldMatrix(true,false);rig.scene.updateMatrixWorld(true);mount.updateWorldMatrix(true,false);
  const tread={L:mean(contacts.treadRanges.left),R:mean(contacts.treadRanges.right)},bit={left:mean(contacts.bitRanges.left),right:mean(contacts.bitRanges.right)},own=p=>mount.worldToLocal(p.clone());
  for(const name of ['L','R']){const stir=saddleProxy?.userData?.stir?.[name];if(stir){stir.parent.updateWorldMatrix(true,false);stir.position.copy(stir.parent.worldToLocal(tread[name].clone()));}}
  if(bitL)bitL.position.copy(own(bit.right));if(bitR)bitR.position.copy(own(bit.left));   // bitL is the one on +X
  return last={seat:seatLocal().toArray(),leftTread:own(tread.L).toArray(),rightTread:own(tread.R).toArray(),leftBit:own(bit.left).toArray(),rightBit:own(bit.right).toArray()};
 }
 function prepareReins(){live();if(!rider?.sk)return false;if(!reins){reins=createReins({THREE,scene,rig,mount,rider,contact:side=>mean(contacts.bitRanges[side])});reins.group.visible=false;reins.setColor(color);}return true;}
 return {seatLocal,barebackSeatLocal:modes.barebackSeatLocal,barebackBarrel:null,updateContacts,prepareReins,
  updateReins(){live();if(!enabled||!wanted||!rider?.sk){if(reins)reins.group.visible=false;return null;}prepareReins();let drawn=true;for(let o=mount;o&&drawn;o=o.parent)drawn=o.visible;reins.group.visible=drawn;if(drawn)reins.update();return true;},
  setMode(value){live();if(!modes.setMode(value))return false;enabled=value!=='wild';if(reins)reins.group.visible=enabled&&wanted;return true;},
  setTackVisible(value){live();enabled=!!value&&modes.mode!=='wild';if(reins)reins.group.visible=enabled&&wanted;return true;},
  clearHand(side,q){return reins?.group.visible?reins.clearHand(side,q):q;},
  showReins(value){live();wanted=!!value;if(reins)reins.group.visible=enabled&&wanted;},
  setReinColor(value){live();const next=typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:null;if(next===color)return;color=next;reins?.setColor(color);},
  inspect(){return {kind:'akhalHorse',enabled,...modes.inspect(),reinsWanted:wanted,reinsVisible:!!reins?.group.visible,reinColor:color,contact:last,reins:reins?.inspect()||null,seatFollower:follower.name};},
  dispose(){if(disposed)return;reins?.dispose();modes.dispose();disposed=true;},get readyForReins(){return !!rider?.sk;},get mode(){return modes.mode;}};
}
