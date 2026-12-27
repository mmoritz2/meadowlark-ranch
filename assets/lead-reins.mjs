/* The reins in her hands while she walks beside him: from both rings of his bit to the hand next to him, and from there in
   an easy loop across to her other hand, with the end hanging down. The straps are his bridle's own colour. Both hands are
   closed round them; where they hold is where the straps go. Metres, in the world. */
import {ribbon} from './native-rider.js?v=mount-frame-reins-20261008';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** How deep a strap of this length hangs between two places so far apart. */
export const sagOf=(length,apart)=>length<=apart?0:Math.sqrt(Math.max(0,(length*length-apart*apart)*.375));
export const REIN=Object.freeze({hold:.56,all:2.35,wide:.018});
export function createLeadReins(T,scene){
 const V=()=>new T.Vector3(),group=new T.Group();group.name='Reins in her hand';
 const leather=new T.MeshStandardMaterial({color:0x512810,roughness:.82,metalness:0,side:T.DoubleSide});
 const near=ribbon(T,group,leather,'Rein from the near ring',REIN.wide,24),far=ribbon(T,group,leather,'Rein from the far ring',REIN.wide,28),loop=[0,1].map(i=>ribbon(T,group,leather,'Rein between her hands',REIN.wide,26)),end=ribbon(T,group,leather,'End of the reins',REIN.wide,24);
 const a=V(),b=V(),c=V(),d=V(),up=new T.Vector3(0,1,0),out=V();
 const rings=[V(),V()];let long=REIN.hold;
 /** the rings of his bit, wherever his head is: [the one on her side, the other]; null = he wears no bridle */
 function ringsOf(rig,side){const K=rig?.nativeContacts,M=K?.tack,R=K?.bitRanges;if(!M||!R||!rig.collectionPieces?.bridle)return null;
  for(const [i,s]of [[0,side>0?'right':'left'],[1,side>0?'left':'right']]){const o=rings[i].set(0,0,0),r=R[s];for(let k=r[0];k<=r[1];k+=3)o.add(M.getVertexPosition(k,a));o.multiplyScalar(1/(Math.floor((r[1]-r[0])/3)+1)).applyMatrix4(M.matrixWorld);}
  return rings;}
 return {group,ringsOf,
  colour(rig){const v=rig.collectionPieces?.bridle?.design;leather.color.set(v&&!v.nativeOriginal&&typeof v.leather==='string'?v.leather:0x512810);},
  show(on){if(on&&!group.parent)scene.add(group);group.visible=!!on;},
  /** hand, other: where her two fists hold; right: to her right, ahead: where she looks; s: which side of her he is on (1 = her right) */
  update(dt,hand,other,ahead,right,s){
   const apart=hand.distanceTo(rings[0]);long+=(Math.max(REIN.hold,apart*1.03)-long)*Math.min(1,dt*(apart>long?14:3));
   out.copy(right).multiplyScalar(-s).addScaledVector(up,.10).normalize();
   const sag=Math.min(.12,sagOf(long,apart)),line=(from,to,deep,t,x=0)=>V().copy(from).lerp(to,t).addScaledVector(up,-deep*Math.sin(Math.PI*t)).addScaledVector(ahead,x);
   near.update([rings[0],line(rings[0],hand,sag,.33),line(rings[0],hand,sag,.70),V().copy(hand)],out);
   // the other one comes round below his chin
   c.copy(rings[0]).add(rings[1]).multiplyScalar(.5).addScaledVector(up,-.105);d.copy(rings[1]).sub(rings[0]).multiplyScalar(.5);
   const e2=V().copy(hand).addScaledVector(out,-.006);
   far.update([rings[1],V().copy(c).addScaledVector(d,.72).addScaledVector(up,.045),V().copy(c).addScaledVector(d,-.10),V().copy(c).lerp(e2,.52).addScaledVector(up,-sag*.8),e2],out);
   // what is left hangs between her hands, a little before her, and past the other one as a loop
   const rest=clamp(REIN.all/2-long-.26,.10,.9),w=hand.distanceTo(other),deep=clamp(sagOf(Math.max(rest,w*1.04),w),.03,.42);
   loop.forEach((r,i)=>{const o=i*.013,P0=V().copy(hand).addScaledVector(out,-o*.5),P1=V().copy(other).addScaledVector(up,-o*.4),q=t=>line(P0,P1,deep+o*1.6,t,.055*Math.sin(Math.PI*t)+o*.6);r.update([P0,V().copy(P0).addScaledVector(up,-.05),q(.28),q(.5),q(.72),V().copy(P1).addScaledVector(up,-.028),P1],V().copy(ahead).addScaledVector(up,.12).normalize());});
   const E=(x,y,z)=>V().copy(other).addScaledVector(right,x*-s).addScaledVector(up,y).addScaledVector(ahead,z);
   end.update([E(0,0,0),E(.012,-.06,-.010),E(.022,-.16,-.014),E(.018,-.235,-.004),E(.004,-.252,.010),E(-.006,-.225,.020),E(-.002,-.13,.022),E(0,-.05,.012),E(0,.0,.004)],V().copy(right).multiplyScalar(-s));
  },
  dispose(){group.removeFromParent();for(const r of [near,far,...loop,end])r.mesh.geometry.dispose();leather.dispose();}};
}
