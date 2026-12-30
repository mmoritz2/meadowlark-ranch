/* Riding double: somebody from the valley sits behind the rider and holds on. Their own body does the sitting
   (npc-characters.js, `ride`); here is only said where the seat, the feet and the hands are, and how it swings. */
const BACK=.40,WAIST={x:.17,y:.21,z:-.04},FOOT={x:.35,y:-.60,z:.10};
export function createPillion(G){
 const T=G.THREE,W=G.world,P=G.horse.player,V=()=>new T.Vector3(),S={seat:V(),F:V(),U:V(),X:V(),iron:{1:V(),[-1]:V()},hand:{1:V(),[-1]:V()},lean:.03,side:0,look:0,dt:0},q=new T.Quaternion(),local=new T.Vector3(0,1.2,0),front=V(),at=V();
 let who=null,y=null,v=0,t=0,glance=0;
 /** once a picture, after the horse has moved */
 function sit(dt){
  const mount=P.mesh;if(!who||!mount)return false;mount.updateWorldMatrix(true,false);mount.getWorldQuaternion(q);
  S.F.set(0,0,1).applyQuaternion(q);S.U.set(0,1,0).applyQuaternion(q);S.X.set(1,0,0).applyQuaternion(q);
  // On foot nobody sits in front: the place stays where it was.
  if(P.rider?.g&&!P.onFoot)local.copy(P.rider.g.position);front.copy(local);mount.localToWorld(front);
  /* The one behind is thrown a little later and a little more than the one in front. */
  if(y===null||Math.abs(front.y-y)>.6){y=front.y;v=0;}
  if(dt>0){const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){v+=((front.y-y)*420-v*26)*h;y+=v*h;}}
  const swing=Math.max(-.035,Math.min(.06,(y-front.y)*1.6));t+=dt;glance+=((Math.sin(t*.37)>.55?.7:Math.sin(t*.23+1)<-.7?-.6:0)-glance)*(1-Math.exp(-dt*1.6));
  S.seat.copy(front).addScaledVector(S.F,-BACK).addScaledVector(S.U,swing-.01);S.look=glance;S.lean=.03+Math.min(.10,Math.abs(P.speed||0)*.012);S.dt=dt;
  for(const k of [1,-1]){S.hand[k].copy(front).addScaledVector(S.X,k*WAIST.x).addScaledVector(S.U,WAIST.y).addScaledVector(S.F,WAIST.z);
   S.iron[k].copy(S.seat).addScaledVector(S.X,k*FOOT.x).addScaledVector(S.U,FOOT.y-swing*.5).addScaledVector(S.F,FOOT.z);}
  at.setFromMatrixPosition(mount.matrixWorld);who.g.position.copy(at);who.g.updateMatrixWorld(true);
  return !!W.npcCharacters?.ride?.(who.e,S);
 }
 /* While they ride nobody can ask them anything from the saddle, and their name does not hang in the rider's neck. */
 const hush=(p,on)=>{p.e.quiet=on;p.g.traverse(o=>{if(o.isSprite)o.layers.mask=on?0:1;});};
 return {sit,S,
  up(p){if(who&&who!==p)this.down();who=p;y=null;p.hold();p.stop();p.seat(false,true);p.e.ride=true;hush(p,true);},
  /** Down again, beside the horse (or where the caller puts them). */
  down(x=null,z=null,h=undefined){const p=who;if(!p)return null;who=null;p.e.ride=false;hush(p,false);const a=P.heading;p.put(x??P.pos.x+Math.cos(a)*1.2,z??P.pos.z-Math.sin(a)*1.2,h);return p;},
  get who(){return who;},get on(){return !!who;}};
}
