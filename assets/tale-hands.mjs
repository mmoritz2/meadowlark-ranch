/* What the player does with her own body in a tale: open arms, an open palm, sitting in the grass, kneeling, lying
 * back, stroking, breathing. One key (E) and one big button do it all; A and D, a stick, a mouse or a thumb do the
 * rest. The body is posed over the rider's own clips, bone by bone, after on-foot or the saddle has posed her. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-k*dt));
export const WISHES=Object.freeze(['arms','sit','kneel','lie','reach','up','handUp','drink','pull','shelter','touch','offer']);
export function createTaleHands(G){
 const THREE=G.THREE,player=G.horse.player,V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const down=new Set(),wish=Object.fromEntries(WISHES.map(k=>[k,0])),w={...wish};let laid=false,listening=false,boards=0,holding=false,byKey=false,taps=0,taken=0,tilt=0,tiltWish=0,sweepX=0,sweepY=0,sweepFast=0,lastSide=0,lastStroke=-9,clock=0,drag=null,lift=0,roll=0,breath=0,stir=0,palm=null,touchAt=null,touchTo=null;
 // ---- keys. The tale only listens while one of its scenes asks for something.
 const HOLD=new Set(['KeyE','Enter','NumpadEnter']),TURNS={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
 const free=()=>!G.input?.blocked?.()&&!document.body?.classList?.contains('se-ov-open');
 G.on('key',e=>{if(!listening||!free())return;if(HOLD.has(e.code)){if(!e.repeat){press(true);byKey=true;}return true;}});
 G.on('keyup',e=>{if(HOLD.has(e.code)&&byKey){byKey=false;press(false);if(listening)return true;}});
 const onDown=e=>{if(e.code&&!e.repeat)down.add(e.code);if(!listening||e.repeat||!(e.code in TURNS)||!free())return;const side=TURNS[e.code],gap=clock-lastStroke;lastStroke=clock;sweepX+=side;sweepFast=gap<.17?1:Math.max(0,sweepFast-.4);lastSide=side;},onUp=e=>down.delete(e.code),blur=()=>{down.clear();byKey=false;press(false);drag=null;};
 globalThis.addEventListener?.('keydown',onDown,true);globalThis.addEventListener?.('keyup',onUp,true);globalThis.addEventListener?.('blur',blur);
 function press(on){if(on&&!holding)taps++;holding=!!on;}
 // ---- strokes with mouse or thumb: the interface lends us a pane over the picture while a scene wants them
 function stroke(e,kind){
  if(kind==='down'){drag={x:e.clientX,y:e.clientY,t:clock};return;}if(kind==='up'){drag=null;return;}if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,k=1/Math.max(60,Math.min(150,(globalThis.innerWidth||900)*.11));drag.x=e.clientX;drag.y=e.clientY;
  sweepX+=dx*k;sweepY+=dy*k;const v=Math.hypot(dx,dy)*k/Math.max(.008,clock-drag.t||.016);drag.t=clock;sweepFast=mix(sweepFast,v>9?1:0,.2);
 }
 const axis=()=>{const T=globalThis._touch,key=(down.has('KeyD')||down.has('ArrowRight')?1:0)-(down.has('KeyA')||down.has('ArrowLeft')?1:0);if(key)return key;if(T?.analog&&Number.isFinite(T.turnA))return clamp(-T.turnA,-1,1);return (T?.right?1:0)-(T?.left?1:0);};
 const moving=()=>{const T=globalThis._touch;return ['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].some(k=>down.has(k))||!!(T&&(T.go||T.fwd||T.goA>.15||Math.abs(T.turnA||0)>.2||T.left||T.right||T.jump));};
 // ---- bones
 const _q=new THREE.Quaternion(),_wq=new THREE.Quaternion(),_pq=new THREE.Quaternion(),_f=new THREE.Quaternion(),_a=V(),_b=V(),_c=V(),_d=V();
 function aim(b,child,dir,k){if(!b||!child||k<.004)return;b.getWorldPosition(_a);child.getWorldPosition(_b).sub(_a);if(_b.lengthSq()<1e-9)return;_q.setFromUnitVectors(_b.normalize(),_d.copy(dir).normalize().applyQuaternion(_f));b.getWorldQuaternion(_wq).premultiply(_q);b.parent.getWorldQuaternion(_pq);b.quaternion.slerp(_pq.invert().multiply(_wq),clamp(k));b.updateMatrixWorld(true);}
 function bend(b,x,y,z,k){if(!b||k<.004)return;b.getWorldQuaternion(_wq);_b.set(x,y,z).applyQuaternion(_f);const l=_b.length();if(l<1e-5)return;_q.setFromAxisAngle(_b.divideScalar(l),l*k);_wq.premultiply(_q);b.parent.getWorldQuaternion(_pq);b.quaternion.copy(_pq.invert().multiply(_wq));b.updateMatrixWorld(true);}
 /* Turns the hand round its own length until the palm looks where it should. */
 function facePalm(B,s,dir,k){const h=B['hand_'+s],i=B['index_01_'+s],p=B['pinky_01_'+s],m=B['middle_01_'+s]||i;if(!h||!i||!p||k<.004)return;h.getWorldPosition(_a);i.getWorldPosition(_b).sub(_a);p.getWorldPosition(_c).sub(_a);const n=_b.clone().cross(_c).normalize();if(s==='l')n.negate();m.getWorldPosition(_c).sub(_a).normalize();const to=_d.copy(dir).applyQuaternion(_f);to.addScaledVector(_c,-to.dot(_c));n.addScaledVector(_c,-n.dot(_c));if(to.lengthSq()<1e-6||n.lengthSq()<1e-6)return;to.normalize();n.normalize();const an=Math.atan2(_b.copy(n).cross(to).dot(_c),n.dot(to));_q.setFromAxisAngle(_c,an*k);h.getWorldQuaternion(_wq).premultiply(_q);h.parent.getWorldQuaternion(_pq);h.quaternion.copy(_pq.invert().multiply(_wq));h.updateMatrixWorld(true);}
 /* The right hand goes to a place in the world and lies there: shoulder, elbow and wrist find their own way, and she leans
  * a little when it is far. */
 const _s=V(),_e=V(),_h=V(),_t=V(),_n=V(),_o=V(),_iq=new THREE.Quaternion(),_mx=new THREE.Matrix4();
 function touching(B,k){
  const S=B.upperarm_r,E=B.lowerarm_r,H=B.hand_r,M=B.middle_01_r;if(!S||!E||!H||!touchAt)return;_iq.copy(_f).invert();const len=()=>{S.getWorldPosition(_s);E.getWorldPosition(_e);H.getWorldPosition(_h);return [_s.distanceTo(_e),_e.distanceTo(_h)];};let [a,b]=len();
  const to=_n.copy(touchTo||_t.set(0,-.4,1).applyQuaternion(_f)).normalize().clone();_t.copy(touchAt).addScaledVector(to,-.035);const far=_t.distanceTo(_s)-(a+b)*.93;if(far>0){bend(B.spine_01,clamp(far*1.1,0,.42),0,0,k);bend(B.spine_02,clamp(far*1.1,0,.38),0,0,k);[a,b]=len();}
  const palmBack=_o.copy(_t).sub(_s).normalize().multiplyScalar(.085);_t.sub(palmBack);const n=_t.clone().sub(_s),d=clamp(n.length(),.12,(a+b)*.985);n.normalize();const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),q=Math.sqrt(1-c*c),pole=_o.set(-.62,-.74,-.25).applyQuaternion(_f);pole.addScaledVector(n,-pole.dot(n)).normalize();
  const el=n.clone().multiplyScalar(c*a).addScaledVector(pole,q*a),fore=n.clone().multiplyScalar(d).sub(el);aim(S,E,el.applyQuaternion(_iq),k);aim(E,H,fore.clone().applyQuaternion(_iq),k);if(M){const f=fore.normalize().multiplyScalar(.6).add(_o.set(0,0,.7).applyQuaternion(_f));f.addScaledVector(to,-f.dot(to)*.75);aim(H,M,f.applyQuaternion(_iq),k);}facePalm(B,'r',to.clone().applyQuaternion(_iq),k);
 }
 function body(dt,t){
  const R=player.rider,B=R?.rig?.bones,g=R?.g;if(!B||!g)return;const foot=!!G.onFoot?.on,sc=foot?(G.onFoot.walker?.()?.scale.y||1):1;
  if(laid&&w.lie<=.004){g.rotation.x=0;laid=false;}
  const any=WISHES.some(k=>w[k]>.004);if(foot&&(lift||roll||boards)){const W=G.onFoot.walker?.();if(W)W.position.y+=lift+boards;}
  if(!any){if(foot&&(lift||roll||boards))g.updateMatrixWorld(true);return;}
  if(foot){
   const low=Math.max(w.sit,w.kneel,w.lie,w.drink);
   if(low>.004){const hip=(w.sit*.15+Math.max(w.kneel,w.drink)*.47+w.lie*.14)/Math.max(.001,w.sit+Math.max(w.kneel,w.drink)+w.lie);g.position.y=mix(g.position.y,hip/sc,low);}
   // On a slope she lies along it: the head and the feet rest on the ground that is there.
   if(w.lie>.004){const p=player,H=G.world;let rise=0,up=0;if(H?.groundH&&!boards){const s=Math.sin(p.heading),c=Math.cos(p.heading),y=d=>H.groundH(p.pos.x+s*d,p.pos.z+c*d),mid=y(0),head=y(-.78),feet=y(.85);if(Number.isFinite(mid+head+feet)){rise=Math.max(-.5,Math.min(.5,Math.atan2(head-feet,1.63)));up=Math.max(0,Math.min(.35,(head*.85+feet*.78)/1.63-mid))+.09;}}g.rotation.x=(rise-(up?1.565:1.52))*w.lie;g.position.y+=up/sc*w.lie;laid=true;}
  }
  g.updateMatrixWorld(true);g.getWorldQuaternion(_f);
  const breathe=Math.sin(t*1.7)*.02;
  for(const [s,x]of [['l',1],['r',-1]]){
   const T='thigh_'+s,C='calf_'+s,F='foot_'+s,U='upperarm_'+s,L='lowerarm_'+s,H='hand_'+s,M=B['middle_01_'+s];
   if(foot){
    if(w.sit>.004){aim(B[T],B[C],V(.20*x,.50,.84),w.sit);aim(B[C],B[F],V(-.02*x,-.84,.52),w.sit);aim(B[F],B['ball_'+s],V(.1*x,-.18,1),w.sit);aim(B[U],B[L],V(.20*x,-.74,.64),w.sit);aim(B[L],B[H],V(-.26*x,-.05,.96),w.sit);if(M)aim(B[H],M,V(-.2*x,-.42,.88),w.sit);}
    const k=Math.max(w.kneel,w.drink);if(k>.004){if(s==='r'){aim(B[T],B[C],V(-.10,-.95,.26),k);aim(B[C],B[F],V(0,-.10,-1),k);aim(B[F],B['ball_r'],V(0,-.75,-.66),k);}else{aim(B[T],B[C],V(.20,.02,.98),k);aim(B[C],B[F],V(0,-1,.02),k);aim(B[F],B['ball_l'],V(.05,-.12,1),k);}aim(B[U],B[L],V(.14*x,-.90,.42),w.kneel);aim(B[L],B[H],V(-.12*x,-.45,.88),w.kneel);}
    if(w.lie>.004){aim(B[T],B[C],V(.10*x,-1,.02),w.lie);aim(B[C],B[F],V(.04*x,-1,-.02),w.lie);aim(B[U],B[L],V(.46*x,-.88,-.04),w.lie);aim(B[L],B[H],V(-.55*x,-.55,.62),w.lie);}
    if(w.drink>.004){bend(B.spine_02,.32,0,0,w.drink*.5);aim(B[U],B[L],V(.10*x,-.72,.70),w.drink);aim(B[L],B[H],V(-.34*x,.52,.78),w.drink);facePalm(B,s,V(0,1,-.2),w.drink);}
   }
   if(w.arms>.004){const wave=Math.sin(t*2.1+x)*.03,up=.06+wave+tilt*.42*x;aim(B[U],B[L],V(x,up,-.10),w.arms);aim(B[L],B[H],V(x,up+.10+wave,.02),w.arms);if(M)aim(B[H],M,V(x,up+.02-wave,.05),w.arms);facePalm(B,s,V(0,-.8,.6),w.arms*.8);}
   if(w.shelter>.004){aim(B[U],B[L],V(x,.10,.34),w.shelter);aim(B[L],B[H],V(x*.92,.14,.45),w.shelter);}
   if(w.pull>.004){const u=Math.sin(t*3.2+(x>0?0:Math.PI));aim(B[U],B[L],V(.10*x,-.62,.76),w.pull);aim(B[L],B[H],V(.02*x,-.62-.16*u,.74+.34*u),w.pull);}
  }
  if(w.reach>.004){/* offer: the open hand is lifted a little further, right under a nose that comes */const o=w.offer;aim(B.upperarm_r,B.lowerarm_r,V(-.06,(w.sit>.5?-.22:-.50)+.10*o,.88),w.reach);aim(B.lowerarm_r,B.hand_r,V(.05,(w.sit>.5?.02:-.04)+.09*o,1),w.reach);aim(B.hand_r,B.middle_01_r,V(.03,-.12,1),w.reach);facePalm(B,'r',V(0,1,.1),w.reach);}
  if(w.up>.004){aim(B.upperarm_r,B.lowerarm_r,V(-.28,.95,.16),w.up);aim(B.lowerarm_r,B.hand_r,V(-.10+.10*Math.sin(t*3.2),1,.10),w.up);aim(B.hand_r,B.middle_01_r,V(-.02+.12*Math.sin(t*3.2),1,.05),w.up);}
  if(w.handUp>.004){aim(B.upperarm_r,B.lowerarm_r,V(-.16,-.20,.96),w.handUp);aim(B.lowerarm_r,B.hand_r,V(-.02,.86,.50),w.handUp);}
  if(w.touch>.004)touching(B,w.touch);
  if(w.arms>.004&&tilt)bend(B.spine_02,0,0,-tilt*.20,w.arms);
  if(w.sit>.004)bend(B.spine_01,.16+breathe,0,0,w.sit);
  if(palm&&B.hand_r){B.hand_r.getWorldPosition(_a);const m=B.middle_01_r;if(m){m.getWorldPosition(_b);_a.lerp(_b,.8);}palm.position.copy(_a);if(w.touch>.4&&touchAt){const to=_n.copy(touchTo||_o.set(0,-.4,1).applyQuaternion(_f)).normalize();palm.position.addScaledVector(to,.03);B.hand_r.getWorldPosition(_o);_c.copy(_b).sub(_o).addScaledVector(to,-_c.copy(_b).sub(_o).dot(to)).normalize();_mx.makeBasis(_c,_o.copy(to).negate(),_d.copy(_c).cross(_o.copy(to).negate()));palm.quaternion.setFromRotationMatrix(_mx);}else{palm.position.y+=.025;palm.rotation.set(0,player.heading,0);}palm.updateMatrixWorld(true);}
  R.rig.updateHairMass?.();
 }
 const api={
  wish,weights:w,get arms(){return w.arms;},get tilt(){return tilt;},get hold(){return holding;},get turn(){return axis();},get moving(){return moving();},get breath(){return breath;},
  listen(on){listening=!!on;if(!on){press(false);byKey=false;}taps=0;sweepX=sweepY=sweepFast=0;},press,stroke,
  /** One touch of the key or button, asked for once. */
  tap(){if(taps>0){taps=0;return true;}return false;},
  /** What was stroked since the last time somebody asked: steps to the side, and how hasty it was. */
  sweep(){const o={x:sweepX,y:sweepY,fast:sweepFast,side:lastSide};sweepX=sweepY=0;sweepFast*=.9;return o;},
  set(wishes={},quick=false){for(const k of WISHES)wish[k]=clamp(wishes[k]||0);if(quick)Object.assign(w,wish);},
  want(k,v=1){wish[k]=clamp(v);},
  /** The right hand lies on p (a point in the world), the palm turned to `to`. touch(null) lets go. */
  touch(p,to=null,k=1){if(!p){wish.touch=0;return;}(touchAt||(touchAt=V())).set(p.x,p.y,p.z);touchTo=to?(touchTo||V()).set(to.x,to.y,to.z):null;wish.touch=clamp(k);},
  tiltTo(v){tiltWish=clamp(v,-1,1);},
  get palm(){if(!palm){palm=new THREE.Object3D();palm.name='open palm';G.scene.add(palm);}return palm;},
  /** Height above where on-foot would put her: on a bale, in the air over straw. */
  lift(v=0){lift=v;},get lifted(){return lift;},
  /** How much higher the boards under her feet are than the land. */
  get boards(){return boards;},set boards(v){boards=v||0;},
  /** Is she really sitting still? Seconds without a hand on anything. */
  get still(){return stir;},
  think(dt){clock+=dt;breath=ease(breath,holding?1:0,holding?1.15:1.0,dt);stir=moving()?0:stir+dt;},
  pose(dt,t){for(const k of WISHES)w[k]=Math.abs(wish[k]-w[k])<.002?wish[k]:ease(w[k],wish[k],k==='arms'?5.2:k==='lie'||k==='sit'?2.6:4,dt);tilt=ease(tilt,tiltWish,3.4,dt);try{body(dt,t);}catch(e){if(!api.failed){api.failed=true;console.warn('tale hands',e);}}},
  reset(){for(const k of WISHES)wish[k]=0;tiltWish=0;lift=0;listening=false;press(false);byKey=false;const R=player.rider;if(R?.g&&G.onFoot?.on)R.g.rotation.x=0;},
  dispose(){globalThis.removeEventListener?.('keydown',onDown,true);globalThis.removeEventListener?.('keyup',onUp,true);globalThis.removeEventListener?.('blur',blur);palm?.removeFromParent();palm=null;}
 };
 return api;
}
