/* What the rider holds on to when the horse is the Akhal-Teke body: seat, stirrup treads, bit, and the reins from the
 * bit along the neck to her fists. The same names as native-rider.js, for a horse without hidden source tack. */
import {ribbon} from './native-rider.js?v=mount-frame-reins-20261008';
import {hangingPoint,underHand,swappedLock} from './akhal-hair.js?v=living-sky-1';

/** Saddled, bareback or wild, and where she sits without a saddle. */
export function createAkhalTackModes({THREE,rig,mount=rig.scene.parent,collectionOwned=false}={}){
 const tack=rig.nativeContacts.tack,skin=rig.skin,follower=rig.nativeSeatFollower,point=new THREE.Vector3(),seat=new THREE.Vector3(),bareIds=[];
 let mode='saddled',disposed=false;
 if(mount){
  rig.scene.updateWorldMatrix(true,true);follower.getWorldPosition(seat);mount.worldToLocal(seat);
  const scale=Math.max(.01,mount.getWorldScale(new THREE.Vector3()).y),near=[];
  for(let i=0;i<skin.geometry.attributes.position.count;i++){skin.getVertexPosition(i,point);point.applyMatrix4(skin.matrixWorld);mount.worldToLocal(point);
   if(Math.abs(point.x-seat.x)<.075/scale&&Math.abs(point.z-seat.z)<.10/scale&&point.y>seat.y-.30/scale&&point.y<seat.y+.08/scale)near.push([point.y,i]);}
  near.sort((a,b)=>b[0]-a[0]);for(const [,i]of near.slice(0,8))bareIds.push(i);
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
 rig.scene.updateWorldMatrix(true,true);const local=[];for(let i=0;i<skin.geometry.attributes.position.count;i++){skin.getVertexPosition(i,p);local.push(mount.worldToLocal(p.clone().applyMatrix4(skin.matrixWorld)));}
 let hair=null;if(rig.proudHair){const mesh=rig.proudHair.mesh,at=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,p);at.push(mount.worldToLocal(p.clone().applyMatrix4(mesh.matrixWorld)));}hair={mesh,at};}
 const seat=mount.worldToLocal(rig.nativeSeatFollower.getWorldPosition(new THREE.Vector3()));
 for(const side of ['left','right']){
  const sign=side==='left'?-1:1,bit=mount.worldToLocal(contact(side)),cells=new Map();
  for(let i=0;i<local.length;i++){const q=local[i],x=q.x*sign;if(x<.045||q.y<bit.y-.62||q.z>bit.z-.06||q.z<seat.z+.17)continue;const cell=Math.round(q.y/.045)+','+Math.round(q.z/.045),old=cells.get(cell);if(old===undefined||x>local[old].x*sign)cells.set(cell,i);}
  // Over a long mane the strap lies on the hair: the same grid once more, from the locks that hang farthest out.
  const own=[...cells.values()].map(i=>[skin,i]),pick=()=>{const ids=own.slice();if(hair){const heap=new Map();for(let i=0;i<hair.at.length;i++){const q=hair.at[i],x=q.x*(swappedLock(hair.mesh,i)?-sign:sign);if(x<.03||q.y<bit.y-.62||q.z>bit.z-.06||q.z<seat.z+.10)continue;const cell=Math.round(q.y/.045)+','+Math.round(q.z/.045);if(!heap.has(cell))heap.set(cell,[]);heap.get(cell).push([x,i]);}for(const list of heap.values())if(list.length>7)ids.push([hair.mesh,list.sort((a,b)=>a[0]-b[0])[Math.floor(list.length*.95)][1]]);}return ids;};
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
