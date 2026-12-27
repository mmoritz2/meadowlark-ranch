/* Her hands on his coat: places on his skin that every breed has (the same points make up every horse, see
   akhal-breeds.js), where they are just now however he holds himself, and arms that reach there: shoulder and elbow
   bend by themselves, the palm lies flat, the fingers follow the curve. Metres, all in the world. */
/** Points of the body: down the neck from behind the jaw to the shoulder on each side (1 = his left), the withers, the face. */
export const SPOTS=Object.freeze({
 neck:{1:[16241,16724,16959,16571,16947,16598,16072,18765],[-1]:[6241,5754,5614,5367,5053,5281,4923,2411]},
 shoulder:{1:20160,[-1]:1713},cheek:{1:17208,[-1]:6209},jaw:{1:14951,[-1]:7789},brow:10863,nose:23026,muzzle:25628,poll:10948,crest:[9425,8712,9100,9685,10019,10209,10412,10504],throat:9841,under:{1:11623,[-1]:5892}});
/** The dragon horses have a skin of their own: the same places on it. */
const DRAGON=Object.freeze({
 neck:{1:[5473,6198,6568,7075,7237,8055,8741,9962],[-1]:[17760,18479,19031,19232,18963,20037,20694,21455]},
 shoulder:{1:10851,[-1]:23138},cheek:{1:5839,[-1]:18126},jaw:{1:4389,[-1]:16676},brow:263,nose:12371,muzzle:12339,poll:208,crest:[1925,13552,11827,12048,12044,11902,32,12436],throat:12055,under:{1:4650,[-1]:16937}});
/** The places for a skin, by how many points it has; null = a body of another kind. */
export const spotsOf=count=>count===26827?SPOTS:count===24096?DRAGON:null;

/** Where a point of the skin is now, and which way it faces. */
export function skinAt(T,mesh,i,p,n){
 const g=mesh.geometry.attributes;p.fromBufferAttribute(g.position,i);if(n){n.fromBufferAttribute(g.normal,i).multiplyScalar(.01*(mesh.userData.touchUnit??=unit(T,mesh))).add(p);mesh.applyBoneTransform(i,n);n.applyMatrix4(mesh.matrixWorld);}
 mesh.applyBoneTransform(i,p);p.applyMatrix4(mesh.matrixWorld);if(n)n.sub(p).normalize();return p;
}
function unit(T,mesh){const g=mesh.geometry;g.boundingBox||g.computeBoundingBox();return g.boundingBox.getSize(new T.Vector3()).y/2;}

/** A place on a line of points, 0 at its beginning and 1 at its end. */
export function along(T,mesh,list,u,p,n){
 const x=Math.max(0,Math.min(1,u))*(list.length-1),i=Math.min(list.length-2,Math.floor(x)),f=x-i,q=along.q||=new T.Vector3(),m=along.m||=new T.Vector3();
 skinAt(T,mesh,list[i],p,n);skinAt(T,mesh,list[i+1],q,m);p.lerp(q,f);n.lerp(m,f).normalize();return p;
}

/** Length along the upper arm's line and how far the elbow stands out from it: two sides and the way to the hand. */
export function elbow(a,b,d){const r=Math.min(d,(a+b)*.9985),x=(r*r+a*a-b*b)/(2*r);return {r,x,out:Math.sqrt(Math.max(0,a*a-x*x))};}

const FINGERS=['index','middle','ring','pinky'];
export function createHands(T,root){
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),B={};root.traverse(o=>{if(o.isBone&&!(o.name in B))B[o.name]=o;});
 if(!B.hand_l||!B.hand_r||!B.upperarm_l||!B.spine_03)return null;
 const a=V(),b=V(),c=V(),d=V(),e=V(),u=V(),w=V(),t=V(),q=Q(),q2=Q(),q3=Q(),pq=Q(),m=new T.Matrix4(),base=new T.Matrix4();
 const at=(k,o)=>B[k].getWorldPosition(o);
 // how each hand is made: which way its fingers go, which way its palm looks, and how long it is, in its own frame
 const made={};for(const s of ['l','r']){const mid=B['middle_01_'+s].position.clone(),f=mid.clone().normalize(),cross=B['index_01_'+s].position.clone().sub(B['pinky_01_'+s].position),palm=V();if(s==='l')palm.crossVectors(f,cross);else palm.crossVectors(cross,f);palm.addScaledVector(f,-palm.dot(f)).normalize();
  made[s]={f,palm,long:mid.length(),own:Q().setFromRotationMatrix(base.makeBasis(f,palm,V().crossVectors(f,palm))).invert()};}
 let low=0;                                                                     // how far her hips are down just now (crouch)
 // The clip does not write a bone again that stands still in it: what was laid over it last time comes off first.
 const kept=new Map();
 function fresh(){for(const [b,k]of kept)if(b.quaternion.equals(k.set))b.quaternion.copy(k.own);root.updateMatrixWorld(true);for(const [b,k]of kept)k.own.copy(b.quaternion);}
 function done(){for(const [b,k]of kept)k.set.copy(b.quaternion);}
 // Let go of, a pose does not snap back: what is left of it fades (settle) while she already does the next thing.
 let going=null;
 function letGo(){if(!kept.size&&!low)return;going={t:0,low,list:[...kept].map(([b,k])=>({b,own:k.own.clone(),set:b.quaternion.clone(),last:b.quaternion.clone()}))};kept.clear();low=0;}
 function settle(dt,g){if(!going)return false;going.t+=dt/.30;const u=1-Math.min(1,going.t),k=u*u*(3-2*u);for(const f of going.list){if(!f.b.quaternion.equals(f.last))f.own.copy(f.b.quaternion);if(k)f.b.quaternion.slerpQuaternions(f.own,f.set,k);else f.b.quaternion.copy(f.own);f.last.copy(f.b.quaternion);}if(g&&going.low)g.position.y-=going.low*k/(g.parent?.getWorldScale(t).y||1);if(!k)going=null;root.updateMatrixWorld(true);return !!going;}
 function setWorld(bone,world,k){if(!kept.has(bone))kept.set(bone,{own:bone.quaternion.clone(),set:Q()});bone.parent.getWorldQuaternion(pq).invert();pq.multiply(world);if(k>=1)bone.quaternion.copy(pq);else bone.quaternion.slerp(pq,k);bone.updateMatrixWorld(true);}
 /** turns a bone so that its child lies in a direction */
 function aim(bone,child,dir,k){bone.getWorldPosition(a);child.getWorldPosition(b);b.sub(a);if(b.lengthSq()<1e-12)return;q.setFromUnitVectors(b.normalize(),c.copy(dir).normalize());bone.getWorldQuaternion(q2).premultiply(q);setWorld(bone,q2,k);}
 /** turns a bone about an upright or level line of the world */
 function turn(name,axis,angle){const o=B[name];if(!o||Math.abs(angle)<1e-4)return;q.setFromAxisAngle(axis,angle);o.getWorldQuaternion(q2).premultiply(q);setWorld(o,q2,1);}
 /** One hand to a place. p: where the middle of the palm touches; n: away from the skin; f: where the fingers would like
  * to point; k: how much; curl: how bent the fingers are (0 flat), grip: 1 = the thumb closes over them; off: how far the palm stays away; pole: where the elbow goes. */
 function reach(s,{p,n,f,k=1,curl=0,off=0,pole=null,spread=.05,wave=null,soft=0,hook=0,grip=0}){
  if(k<.003)return 0;const H=made[s],U=B['upperarm_'+s],F=B['lowerarm_'+s],h=B['hand_'+s],size=h.getWorldScale(t).x,long=H.long*size,S=at('upperarm_'+s,V()),A=S.distanceTo(at('lowerarm_'+s,a)),L=a.distanceTo(at('hand_'+s,b));
  // along the skin, between where the arm comes from and where they should point
  d.copy(p).sub(S);d.addScaledVector(n,-d.dot(n));const go=V();if(d.lengthSq()>1e-6)go.copy(d.normalize()).multiplyScalar(.35);go.addScaledVector(d.copy(f).addScaledVector(n,-f.dot(n)).normalize(),1).normalize();
  const W=V().copy(p).addScaledVector(n,.019*(size>.2?1:1)+off+curl*.035).addScaledVector(go,-long*.62);
  u.copy(W).sub(S);const far=u.length();u.divideScalar(far||1);const j=elbow(A,L,soft?ease(far,A+L,soft):far);
  if(pole)w.copy(pole);else w.set(0,-1,0);w.addScaledVector(u,-w.dot(u));if(w.lengthSq()<1e-6)w.set(0,-1,0).addScaledVector(u,u.y);w.normalize();
  const E=V().copy(S).addScaledVector(u,j.x).addScaledVector(w,j.out),X=V().copy(S).addScaledVector(u,j.r);
  aim(U,F,e.copy(E).sub(S),k);aim(F,h,e.copy(X).sub(at('lowerarm_'+s,V())),k);
  // the hand: fingers along the skin, palm to it
  const palm=V().copy(n).negate();m.makeBasis(go,palm,V().crossVectors(go,palm));const want=Q().setFromRotationMatrix(m).multiply(H.own);
  // half of its turn about the forearm is made by the forearm, as in life
  const dir=V().copy(at('hand_'+s,a)).sub(at('lowerarm_'+s,b)).normalize();h.getWorldQuaternion(q3);const dq=want.clone().multiply(q3.invert()),dot=dq.x*dir.x+dq.y*dir.y+dq.z*dir.z;let roll=2*Math.atan2(dot,dq.w);roll-=Math.PI*2*Math.round(roll/(Math.PI*2));
  q.setFromAxisAngle(dir,roll*.5*k);F.getWorldQuaternion(q2).premultiply(q);setWorld(F,q2,1);setWorld(h,want,k);
  const cross=V().crossVectors(go,palm).multiplyScalar(s==='l'?-1:1);   // to the side of the first finger
  FINGERS.forEach((name,i)=>{const bend=curl+(wave?wave(i):0);for(let g=1;g<4;g++){const o=B[`${name}_0${g}_${s}`],kid=B[g<3?`${name}_0${g+1}_${s}`:`${name}_04_leaf_${s}`];if(!o||!kid)continue;const an=.05+g*.05+bend*(.35+g*.42)-(g===1?bend*.35:0)+(g===3?hook:g===2?hook*.12:0);
    e.copy(go).multiplyScalar(Math.cos(an)).addScaledVector(palm,Math.sin(an)).addScaledVector(cross,(1.5-i)*spread);aim(o,kid,e,k);}});
  for(let g=1;g<4;g++){const o=B[`thumb_0${g}_${s}`],kid=B[g<3?`thumb_0${g+1}_${s}`:`thumb_04_leaf_${s}`];if(o&&kid){e.copy(go).multiplyScalar(.80).addScaledVector(cross,g===1?.75:.42).addScaledVector(palm,.12+curl*.3);
   if(grip)e.lerp(d.copy(go).multiplyScalar([.80,.88,.62][g-1]).addScaledVector(cross,[.62,.10,-.42][g-1]).addScaledVector(palm,[.42,.62,.70][g-1]),grip);aim(o,kid,e,k);}}   // round something she holds the thumb closes over her fingers
  return Math.max(0,far-(A+L));                                                  // how much too far away it is
 }
 /** How far her hips come down when she kneels: the right thigh upright, that knee on the ground. */
 const legs=()=>!!(B.thigh_l&&B.calf_l&&B.foot_l&&B.thigh_r&&B.calf_r&&B.foot_r),KNEE=.062;
 function kneel(ground){return legs()?Math.max(0,at('thigh_r',a).y-ground-a.distanceTo(at('calf_r',b))-KNEE):0;}
 /** Down on one knee: c from 0 (standing) to 1 (kneeling), drop: how far her hips are down then. The left foot stands in
  * front (with `both` it kneels too: right before a small horse there is no room for it), the right shin lies on the ground
  * behind her. ahead, right: level lines of the world; ground: its height. */
 const fwd=V(),side=V();
 function crouch(g,c,full,ahead,right,ground,both=false){const drop=low=c*full;if(drop<.004||!legs())return;fwd.copy(ahead);side.copy(right);
  g.position.y-=drop/(g.parent?.getWorldScale(t).y||1);g.updateMatrixWorld(true);const base=at('pelvis',V());
  for(const s of ['l','r']){const T0=B['thigh_'+s],C=B['calf_'+s],F=B['foot_'+s],ball=B['ball_'+s],S=at('thigh_'+s,V()),A=S.distanceTo(at('calf_'+s,a)),L=a.distanceTo(at('foot_'+s,b)),front=s==='l'&&!both,sd=s==='l'?-1:1;
   const X=V().copy(base).addScaledVector(fwd,front?A*.92*c:-L*.97*c).addScaledVector(side,sd*(.085+.035*c));X.y=ground+(front?.095:.095+.02*c+.10*Math.sin(Math.PI*c));
   u.copy(X).sub(S);const far=u.length();u.divideScalar(far||1);const j=elbow(A,L,far);w.copy(fwd).addScaledVector(side,sd*.10);if(front)w.y+=.25;w.addScaledVector(u,-w.dot(u)).normalize();const E=V().copy(S).addScaledVector(u,j.x).addScaledVector(w,j.out),Y=V().copy(S).addScaledVector(u,j.r);
   aim(T0,C,e.copy(E).sub(S),1);aim(C,F,e.copy(Y).sub(at('calf_'+s,V())),1);if(ball){if(front)e.copy(fwd).addScaledVector(side,sd*.12).setY(-.42);else e.copy(fwd).multiplyScalar(1-.62*c).setY(-.42-.55*c);aim(F,ball,e,1);if(!front&&B['ball_leaf_'+s])aim(ball,B['ball_leaf_'+s],e.copy(fwd).setY(.05),1);}}
 }
 /** She stands with both soles on the ground where they are planted (steps: from side-step.mjs), her hips down by `drop` and
  * back by `back`, bent forward in the hips by `tilt`: she can bend and shift her weight, and no foot slides. */
 function stand(g,{drop=0,back=0,tilt=0,ahead,right,feet,k=1,knee=.968,round=.03}){if(!legs())return;low=drop*k;fwd.copy(ahead);side.copy(right);const s0=g.parent?.getWorldScale(t).y||1;
  g.position.y-=drop*k/s0;g.position.z-=back*k/s0;g.updateMatrixWorld(true);if(tilt)turn('pelvis',right,-tilt*k);
  // no leg is ever quite straight: her hips come down as far as the foot that is farther away needs it
  let dip=0;for(const s of ['l','r']){const S=at('thigh_'+s,t),R=(S.distanceTo(at('calf_'+s,a))+a.distanceTo(at('foot_'+s,b)))*knee,f=feet[s],flat=Math.hypot(S.x-f.x,S.z-f.z),d=S.y-f.y-Math.sqrt(Math.max(.01,R*R-flat*flat));dip=dip>d+round?dip:d>dip+round?d:(dip+d)/2+(dip-d)*(dip-d)/round/4+round/4;}
  if(dip>0){low+=dip*k;g.position.y-=dip*k/s0;g.updateMatrixWorld(true);}
  for(const s of ['l','r']){const T0=B['thigh_'+s],C=B['calf_'+s],F=B['foot_'+s],ball=B['ball_'+s],S=at('thigh_'+s,V()),A=S.distanceTo(at('calf_'+s,a)),L=a.distanceTo(at('foot_'+s,b)),f=feet[s],sd=s==='l'?-1:1;
   u.set(f.x,f.y,f.z).sub(S);const far=u.length();u.divideScalar(far||1);const j=elbow(A,L,ease(far,(A+L)*.999,.012));w.copy(fwd).addScaledVector(side,sd*.22);w.addScaledVector(u,-w.dot(u)).normalize();const E=V().copy(S).addScaledVector(u,j.x).addScaledVector(w,j.out),Y=V().copy(S).addScaledVector(u,j.r);
   aim(T0,C,e.copy(E).sub(S),k);aim(C,F,e.copy(Y).sub(at('calf_'+s,V())),k);if(ball)aim(F,ball,e.copy(fwd).addScaledVector(side,sd*.14).setY(-.42-(f.up||0)*4),k);}
 }
 const ease=(far,most,s)=>far<most-s?far:most-s*Math.exp((most-s-far)/s);   // towards a straight limb ever more slowly
 /** How much too short her arm is for a place (as in reach; below 0 = she gets there). */
 function short(s,p,n,f){const l=made[s].long*B['hand_'+s].getWorldScale(t).x,S=at('upperarm_'+s,w),arm=S.distanceTo(at('lowerarm_'+s,a))+a.distanceTo(at('hand_'+s,b));wrist(S,p,n,f,l);return S.distanceTo(e)-arm;}
 /** where her wrist is then (e), and which way her fingers lie (d) */
 function wrist(S,p,n,f,l){d.copy(p).sub(S);d.addScaledVector(n,-d.dot(n));if(d.lengthSq()>1e-6)d.normalize().multiplyScalar(.35);else d.set(0,0,0);c.copy(f).addScaledVector(n,-f.dot(n)).normalize();d.add(c).normalize();return e.copy(p).addScaledVector(n,.019).addScaledVector(d,-l*.62);}
 return {bones:B,short,at,reach,turn,aim,made,fresh,done,letGo,settle,crouch,kneel,stand,get fading(){return !!going;}};
}
