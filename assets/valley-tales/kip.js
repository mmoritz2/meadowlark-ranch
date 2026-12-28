/* The wall that looks back: Kip, a Fjord pony called Button, a small fence with holes in its posts, and a brick wall that
   has been standing there since spring. Kip has a horse of his own here, so this file also rides it. */
import {at as ring,RING,ROUND} from './places.mjs?v=valley-tales-1';
import {SCHOOL_HOLES} from '../course-fences.mjs?v=long-ride-1';
import {KIP as SAY} from './words.mjs?v=valley-tales-1';
/* Along the ring, in metres: the two fences, where Kip waits, and where he looks at the wall from. */
const FENCE=RING.south-RING.small.z,HALF=ROUND/2,WALL=HALF+RING.wall.z-RING.north,WAIT=FENCE-13,EYE=WALL-11.5,LEVEL={rest:.64,lay:.05,first:.05,second:SCHOOL_HOLES[0],third:SCHOOL_HOLES[3],big:SCHOOL_HOLES[3]};
const lap=u=>((u%ROUND)+ROUND)%ROUND,MEADOW=[234.5,-84,.7],CALM=5.3;
export async function createKip(G,S,store){
 const {T,W,P}=S,H=G.horse,A=G.anim,ground=W.groundH,make=G.courseFences(),group=new T.Group();group.name='Valley tale | the wall';group.userData.collisionIgnore=true;
 /* ---- the two fences ---- */
 const small=make.make('school',{...RING.small,rotY:RING.small.h,colours:'sky'}),wall=make.make('wall',{...RING.wall,rotY:RING.wall.h,colours:'berry',f:1.42});group.add(small,wall);
 const [pole,cups]=small.userData.rails;let level=LEVEL.rest,to=level;
 const lift=()=>{pole.position.y=level-1;cups.position.y=Math.max(level,SCHOOL_HOLES[0])-1;};lift();
 /* Nobody rides through bricks: the wall is a wall, unless a horse is in the air over it. */
 const row={x1:RING.wall.x-2,z1:RING.wall.z,x2:RING.wall.x+2,z2:RING.wall.z};let solid=false;
 const brick=on=>{if(on===solid)return;solid=on;const i=W.walls.indexOf(row);if(on&&i<0)W.walls.push(row);else if(!on&&i>=0)W.walls.splice(i,1);};
 let whole=false;Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=true;});G.scene.add(group);

 /* ---- Button ---- */
 const colors={body:'#c9a87a',mane:'#3a2c20'},parts=H.makeHorse({colors,tack:'#7a4a2a',bridle:true,seed:9}),rider={g:new T.Object3D()};parts.group.name='Button, the pony of the valley tale';parts.group.visible=false;parts.group.add(rider.g);G.scene.add(parts.group);
 const pony={parts,rider,colors,pos:new T.Vector3(MEADOW[0],0,MEADOW[1]),heading:MEADOW[2],gaze:null,phase:0,rest:1},W0=W.ponies||=[];W0.push(pony);
 const kip=()=>S.person('bf_kip'),step=()=>store.step('kip');
 let u=WAIT,off=0,speed=0,goal=null,most=3.6,free=true,up=false,clock=0,eat=0,shown=false;   // u: metres along the ring, off: metres to its inside, free: not on the ring
 const put=(x,z,h)=>{free=true;speed=0;goal=null;pony.pos.set(x,0,z);pony.heading=h;},onRing=v=>{free=false;u=v;off=0;speed=0;goal=null;lay();};
 function lay(){const p=ring(u);pony.pos.set(p.x+Math.cos(p.h)*-off,0,p.z+Math.sin(p.h)*off);pony.heading=p.h-turn;}
 /* Up into the saddle, and down again. Never while somebody is looking, unless a scene has drawn the curtain. */
 function mount(){const k=kip();if(!k)return;k.stop();k.look=null;k.hold();k.e.ride=true;k.e.quiet=true;up=true;sign(k,1);}
 const sign=(k,high)=>{for(const o of k.g.children)if(o.isSprite&&/floating label/.test(o.material.name)){o.userData.foot??=o.position.y;o.position.y=o.userData.foot+high;}};
 function dismount(x,z,h){const k=kip();if(!k)return;k.e.ride=false;k.e.quiet=false;up=false;sign(k,0);A.dropReins(pony);if(pony.rig)pony.rig.reinsHeld=false;if(x===undefined)k.release();else k.put(x,z,h);}
 const riding=()=>['pole','first','second','third','big'].includes(step())||morning();
 const morning=()=>{const d=S.sky.now;return step()==='done'&&d>.26&&d<.47;};
 const v=new T.Vector3(),seen=()=>{const c=G.camera,far=Math.hypot(P.pos.x-pony.pos.x,P.pos.z-pony.pos.z);if(far>60)return false;const k=kip();for(const p of [pony.pos,k?.g.position]){if(!p)continue;v.set(p.x-c.position.x,0,p.z-c.position.z);const d=v.length();if(d>70)continue;const n=v.normalize(),f=c.getWorldDirection(new T.Vector3());f.y=0;f.normalize();if(n.dot(f)>.35)return true;}return false;};
 let settled=false;
 function places(now=false){
  if(S.busy&&!now)return;const want=riding()&&!store.apart;if(settled&&want===up)return;if(!now&&settled&&seen())return;settled=true;
  if(want){mount();onRing(step()==='big'?EYE:WAIT);}else{if(up)dismount();put(...MEADOW);}
 }

 /* ---- how he rides ---- the way goes round the wall on the inside until the day he jumps it */
 let turn=0,crossed=0,rounds=0;
 const near=(a,b)=>{const d=lap(a-b);return d>HALF?d-ROUND:d;};
 function ride(dt){
  if(free||goal===null){speed+=(0-speed)*(1-Math.exp(-dt*5));if(speed<.05)speed=0;}
  else{const gap=goal-u,want=Math.min(most,Math.max(0,gap)*1.15);speed+=S.cl(want-speed,-dt*5.5,dt*(want>5?4.2:2.6));if(gap<.12&&speed<.4){speed=0;}}
  if(free)return;const was=u,from=off;u+=speed*dt;
  const past=near(u,WALL),aside=Math.max(brave()||step()==='big'?0:3.7*S.ease(S.cl((13-Math.abs(past))/8)),S.busy?0:round_());off+=(aside-off)*(1-Math.exp(-dt*2.4));
  turn+=(S.cl(Math.atan2(off-from,Math.max(speed*dt,.02)),-.5,.5)*Math.min(1,speed)-turn)*(1-Math.exp(-dt*6));lay();
  for(const [f,h] of [[FENCE,level],[WALL,brave()?1.42:0]]){if(h<.15)continue;const d=near(f,u);if(d>.2&&speed>1.8&&d/speed<.8&&pony.rig?.heroJumpAge==null&&A.jump(pony.rig,{railsS:d/speed}))pony.rig.nativeJumpHeightScale=S.cl(.22+h*.72,.35,1.28);}
  if(near(was,FENCE)<0&&near(u,FENCE)>=0)crossed++;
 }
 /* Whoever stands on his way: he goes round them on the inside, and if there is no room for that he waits. */
 let block=null;const round_=()=>block&&near(block.u,u)>-3.5&&near(block.u,u)<9?2.9:0;
 const brave=()=>step()==='done'&&store.holes()>=10;
 function draw(dt){
  const d=Math.hypot(G.camera.position.x-pony.pos.x,G.camera.position.z-pony.pos.z),k=kip();shown=d<190;if(!shown){parts.group.visible=false;if(up&&k)k.e.g.visible=false;return;}
  pony.phase+=dt*(speed>5?6:speed>.2?3:1.2);const calm=free&&!up?eat:0;
  A.animateHorse(parts,pony.phase,speed>.2?.6:.04,speed>5?A.GAITS.canter||A.GAITS.gallop:speed>2?A.GAITS.trot:A.GAITS.walk,true,clock,calm,dt);
  H.dressWithRig(pony,parts,colors,{breed:'fjord',saddle:true,keep:[rider.g,pony.worldReins?.group]});parts.group.visible=!!pony.rig;if(!pony.rig){if(up&&k)k.e.g.visible=false;return;}
  A.tickRig(pony,speed||(up||S.busy?.001:0),dt,clock,calm);const y=ground(pony.pos.x,pony.pos.z);parts.group.position.set(pony.pos.x,y+(pony.rig.heroJumpAge!=null?pony.rig.heroJumpExtra||0:0),pony.pos.z);parts.group.rotation.y=pony.heading;
  if(!up||!k)return;sign(k,1+2.6*(pony.rig.heroJumpAge!=null?pony.rig.heroJumpExtra||0:0));A.seat(pony,0);k.e.g.position.set(pony.pos.x,y,pony.pos.z);k.sync();
  const sits=A.carry(pony,speed,dt,s=>W.npcCharacters?.ride?.(k.e,s));k.e.g.visible=sits||!W.npcCharacters?.get?.('bf_kip');if(!sits)k.e.g.rotation.y=pony.heading;
 }

 /* ---- the rider goes first ---- */
 let last=null,quick=0,told=0,hinted=0,warned=0,mark=0;const pick=l=>l[mark++%l.length];
 const local=(f,x,z)=>{const s=Math.sin(f.h),c=Math.cos(f.h),dx=x-f.x,dz=z-f.z;return [dx*s+dz*c,dx*c-dz*s];};
 const say=words=>store.note('bf_kip',words);
 function watch(dt){
  const s=step(),x=P.pos.x,z=P.pos.z,mounted=!G.onFoot?.on&&!P.flying,rig=H.RIG?.(),air=rig?.heroJumpAge!=null,v=Math.abs(P.speed||0);told-=dt;hinted-=dt;warned-=dt;
  const a=local(RING.small,x,z),b=local(RING.wall,x,z);brick(!(air||P.flying||(P.y||0)>.6));
  // over something as low as this a horse hops by itself
  if(mounted&&!air&&level>.15&&level<.7&&v>1.6&&Math.abs(a[1])<1.75){const k=Math.sin(P.heading)*Math.sin(RING.small.h)+Math.cos(P.heading)*Math.cos(RING.small.h),d=Math.abs(a[0]);if(Math.abs(k)>.6&&a[0]*k<0&&d>.2&&d/v<.8&&A.jump(rig,{railsS:d/v}))rig.nativeJumpHeightScale=S.cl(.22+level*.62,.35,1);}
  if(last&&Math.hypot(x-last.x,z-last.z)<4){
   quick=Math.max(quick*Math.exp(-dt*.8),v);const over=Math.abs(a[1])<1.8&&last.a[0]*a[0]<0,wallNow=Math.abs(b[1])<1.9&&last.b[0]*b[0]<0;
   if(wallNow&&(air||(P.y||0)>.3)&&up&&told<=0){told=4;say(SAY.showOff);}
   if(over&&mounted&&['first','second','third'].includes(s)){
    if(last.a[0]>0){if(warned<=0){told=4;warned=2.5;say(SAY.wrong);}}
    else if(quick>CALM){if(warned<=0){told=4;warned=2.5;say(pick(SAY.fast));}}
    else{S.beep(660,880,.12,'sine',.05);after_=.55;}
   }
  }
  last={x,z,a,b};
  if(!up||S.busy)return;
  if(s==='done'){const m=nearest(x,z);block=m.d<2.6?m:null;most=block&&near(m.u,u)>0&&near(m.u,u)<7&&[FENCE,WALL].some(f=>Math.abs(near(f,m.u))<6)?0:3.7;if(crossed!==seen_){seen_=crossed;if(told<=0&&Math.hypot(x-pony.pos.x,z-pony.pos.z)<26){told=20;say(SAY.round(store.holes()));}}if(goal===null||goal-u<.2){rest-=dt;if(rest<=0){rest=5+3*(rounds%3);rounds++;goal=u+ROUND;}}return;}
  block=null;if(s==='big'){most=3.6;const g=near(EYE,u);goal=g>-1?u+Math.max(0,g):u+lap(EYE-u);return;}
  if(s==='pole'){goal=u+Math.max(0,near(WAIT,u));return;}
  /* He comes along behind the rider, but no further than a few strides before the small fence. */
  const g=nearest(x,z),with_=g.d<5.5&&mounted,ahead=near(g.u-7,u),stop=near(FENCE-6.5,u);let next=with_&&ahead>0?ahead:Math.abs(near(WAIT,u))<1.2?0:lap(WAIT-u);if(stop>=-.5)next=Math.min(next,Math.max(0,stop));
  most=with_?S.cl(v+.8,2.2,4.1):3.9;goal=u+next;
  if(with_&&v>1&&v<CALM&&Math.abs(near(FENCE,g.u))<12&&hinted<=0&&told<=0){hinted=26;told=3;say(pick(SAY.behind));}
 }
 let rest=3,after_=0,seen_=0;
 function nearest(x,z){let u0=0,d=1e9;for(let i=0;i<ROUND;i++){const p=ring(i),q=Math.hypot(p.x-x,p.z-z);if(q<d){d=q;u0=i;}}return {u:u0,d};}

 /* ---- the scenes ---- */
 const allHere=()=>S.until(()=>S.run?.fast||whole&&pony.rig&&(!up||W.npcCharacters?.get?.('bf_kip')),8),F=RING.small,B=RING.wall;
 async function knock(h,sec=1.1){const from=level;let t=0;await S.until(dt=>{t+=dt;const q=S.ease(S.cl(t/sec));level=h<from?S.mix(from+.10*Math.sin(Math.min(1,q*3)*Math.PI)*.5,h,q*q):S.mix(from,h,q);lift();return q>=1||S.run?.fast;});level=to=h;lift();}
 const wood=()=>{S.beep(240,120,.09,'triangle',.16);S.beep(520,300,.05,'square',.03,.015);S.beep(180,90,.12,'triangle',.10,.10);};
 async function layPole(S){
  await S.veil(1,.3);places(true);onRing(FENCE-7.2);S.stand(F.x+5.6,F.z+3.4,-2.1);await allHere();
  S.cut([F.x+2.9,1.25,F.z-3.6],[F.x-.3,.55,F.z+.8],{fov:42,to:[F.x+2.5,1.0,F.z-3.3],toLook:[F.x-.2,.4,F.z+.8],sec:8});await S.wait(.2);await S.veil(0,.35);await S.wait(.5);
  await knock(LEVEL.lay,1.2);wood();await S.wait(.7);await S.say(...SAY.laid[0]);
  S.cut([F.x+2.3,1.7,F.z+3.4],[F.x,1.62,F.z+7.0],{fov:34,to:[F.x+2.1,1.66,F.z+3.7],sec:10});await S.say(...SAY.laid[1]);await S.say(...SAY.laid[2]);
  if(!store.advance('kip','pole'))return;await S.veil(1,.25);S.stand(F.x+.2,F.z+14.5,Math.PI);G.followCam?.reset?.();onRing(WAIT-4);S.film(false);await S.veil(0,.35);
 }
 /* The rider has been over it. Now everybody looks at Kip, and then the pole goes one hole up. */
 async function over(S){
  const s=step(),next={first:'second',second:'third'}[s];await S.veil(1,.2);S.stand(F.x+7.5,F.z-9.5,-.75);mount();onRing(FENCE-9.5);speed=2.6;most=3.7;goal=u+20;await allHere();
  if(s==='first')S.cut([F.x+2.7,.62,F.z-2.7],[F.x-.1,.75,F.z+2.6],{fov:44,to:[F.x+2.5,.66,F.z-3.0],toLook:[F.x-.1,.95,F.z-.5],sec:3.2});
  else if(s==='second')S.cut([F.x-1.7,1.0,F.z-7.6],[F.x,1.25,F.z+2],{fov:34,to:[F.x-2.3,1.05,F.z-7.9],toLook:[F.x,1.3,F.z-1.2],sec:3.2});
  else S.cut([F.x-4.6,.8,F.z-3.2],[F.x+.3,1.25,F.z+2.8],{fov:42,to:[F.x-4.4,.8,F.z-3.7],toLook:[F.x+.3,1.45,F.z-1.8],sec:3.2});
  await S.veil(0,.25);const n=crossed;await S.until(()=>S.run?.fast||crossed>n,7);if(s==='first')wood();await S.wait(.55);S.chime();await S.until(()=>S.run?.fast||near(u,FENCE)>5.5,4);goal=u+2.4;
  S.cut([F.x+1.35,1.74,F.z-13.0],[F.x-.05,1.6,F.z-8.6],{fov:34,to:[F.x+1.15,1.72,F.z-12.7],sec:9});await S.say('bf_kip',SAY.over[s]);
  if(!next){pony.gaze={x:B.x,z:B.z};await S.wait(.5);await S.say('bf_kip',SAY.now);pony.gaze=null;if(!store.advance('kip',s))return;await S.veil(1,.22);S.stand(F.x+6.5,F.z-15.5,1.75);onRing(FENCE+12);S.film(false);await S.veil(0,.3);return;}
  S.cut([F.x+.55,level+.62,F.z-1.25],[F.x+1.72,LEVEL[next]+.02,F.z],{fov:36,to:[F.x+.6,LEVEL[next]+.5,F.z-1.15],sec:4});onRing(FENCE-7.2);await S.wait(.35);await knock(LEVEL[next],.9);wood();await S.wait(.5);
  S.cut([F.x+2.3,1.7,F.z+3.4],[F.x,1.62,F.z+7.0],{fov:34,to:[F.x+2.1,1.66,F.z+3.7],sec:9});for(const l of SAY.raised[s])await S.say(...l);
  if(!store.advance('kip',s))return;await S.veil(1,.22);S.stand(F.x+.2,F.z+14.5,Math.PI);onRing(WAIT-4);S.film(false);await S.veil(0,.3);
 }
 async function big(S){
  const k=kip();await S.veil(1,.6);mount();onRing(WALL-24);S.sky.hold(.755,.05);S.stand(B.x-6.2,B.z+4.2,.9);await allHere();
  // the wall, as it is seen from the saddle
  S.cut([B.x+1.15,2.15,B.z-19.2],[B.x-.1,1.15,B.z],{fov:32,to:[B.x+1.0,2.1,B.z-18.4],sec:8});await S.wait(.2);await S.veil(0,.6);await S.wait(.5);await S.say(...SAY.stones[0]);await S.say(...SAY.stones[1]);
  // from the other side: the stones, and behind them somebody who comes nearer
  onRing(WALL-15.5);most=6.1;goal=u+near(WALL-3.1,u);S.cut([B.x-1.5,.62,B.z+5.6],[B.x+.1,1.5,B.z-3],{fov:44,to:[B.x-1.35,.6,B.z+4.9],sec:6});const come=S.until(()=>S.run?.fast||goal-u<.35&&speed<.5,9);
  await come;S.beep(95,60,.18,'triangle',.14);pony.gaze={x:B.x,z:B.z+3};await S.wait(1.5);
  S.cut([B.x-4.6,1.5,B.z-4.9],[B.x+.1,1.4,B.z-2.6],{fov:38,to:[B.x-4.2,1.5,B.z-4.7],sec:9});await S.wait(1.1);await S.say(...SAY.stopped);
  // he has got down; she stands next to him
  await S.veil(1,.5);pony.gaze=null;put(B.x+.9,B.z-5.0,-2.35);dismount(B.x-1.05,B.z-4.5,-2.2);S.stand(B.x-5.6,B.z-3.2,1.35);S.sky.hold(.775,.05);S.cut([B.x-4.2,1.6,B.z-8.4],[B.x-.3,1.25,B.z-4.7],{fov:38,to:[B.x-3.9,1.58,B.z-8.1],sec:9});await S.wait(.35);await S.veil(0,.5);await S.wait(.9);
  await S.talk('bf_kip',SAY.fell,[SAY.hurt,SAY.button]).then(async n=>{if(n===0)await S.talk('bf_kip',SAY.arm,[SAY.button]);});
  const n=await S.talk('bf_kip',SAY.stood,[SAY.three,SAY.wait]);await S.talk('bf_kip',n?SAY.waits:SAY.small,[n?SAY.nothing:SAY.count]);await S.talk('bf_kip',SAY.then,['\u2026']);S.endTalk();
  // the small one, in the last sun
  await S.veil(1,.6);S.sky.hold(.808,.05);mount();onRing(FENCE-10.5);S.stand(F.x+6.4,F.z+1.8,-1.7);S.cut([F.x+4.7,.72,F.z-3.9],[F.x-.1,1.2,F.z+2.6],{fov:42,to:[F.x+4.3,.72,F.z-4.3],toLook:[F.x-.1,1.42,F.z-1.6],sec:3.4});await S.wait(.3);await S.veil(0,.5);
  most=4.1;goal=u+22;const n0=crossed;await S.until(()=>S.run?.fast||crossed>n0,9);S.chime();await S.until(()=>S.run?.fast||goal-u<5,4);
  await S.veil(1,.45);put(F.x+.3,F.z-7.6,1.0);dismount(F.x+1.80,F.z-6.52,-2.2);S.stand(F.x+6.8,F.z-3.2,-2.1);S.cut([F.x+3.9,1.52,F.z-9.6],[F.x+1.15,1.32,F.z-6.95],{fov:36,to:[F.x+3.7,1.5,F.z-9.4],sec:14});await S.wait(.3);await S.veil(0,.5);
  hand.visible=true;feed=1;await S.wait(1.1);await S.say(...SAY.carrot[0]);chew=1;hand.visible=false;for(let i=0;i<5;i++)S.beep(420-i*9,250,.06,'triangle',.05,i*.24);await S.wait(1.1);feed=0;await S.say(...SAY.again);await S.say(...SAY.carrot[1]);await S.wait(.5);
  const won=store.finish('kip','big');await S.veil(1,.9);hand.visible=false;feed=chew=0;settled=false;level=to=LEVEL.third;lift();put(...MEADOW);dismount();S.stand(F.x+6.4,F.z+4,-2.2);show();S.film(false);await store.page('kip',won);await S.veil(0,.8);
 }
 /* The carrot in Kip's hand: it points at whom it is for. */
 const hand=(()=>{
  const g=new T.Group(),m=new T.MeshStandardMaterial({name:'Valley tale | carrot',color:'#d96a1e',roughness:.62}),l=new T.MeshStandardMaterial({name:'Valley tale | carrot leaves',color:'#4f7d2c',roughness:.9,side:T.DoubleSide}),b=new T.Mesh(new T.CylinderGeometry(.007,.024,.22,14,3),m);b.rotation.x=-Math.PI/2;g.add(b);
  for(let i=0;i<7;i++){const a=i*.9,q=new T.Mesh(new T.ConeGeometry(.006,.11,4),l);q.position.set(Math.sin(a)*.012,Math.cos(a)*.012,.155);q.rotation.set(Math.PI/2-.28*Math.cos(a),0,-.28*Math.sin(a));g.add(q);}
  for(const o of g.children){o.castShadow=true;o.raycast=()=>{};}g.visible=false;group.add(g);return g;
 })();
 let feed=0,chew=0,near_=0;const palm=new T.Vector3(),lips=new T.Vector3();
 /* Her nose comes to the hand, the hand comes to her nose, and then she chews. */
 function eatFromHand(dt){
  near_+=(feed-near_)*(1-Math.exp(-dt*3.2));const e=kip()?.e,own=pony.rig?.heroMotion?.own;if(!own||!e)return;const on=near_>.01||chew>0;if(on||own.felt.on){own.felt.on=on;own.felt.down=on?15*near_:0;own.felt.jaw=on&&chew?3+3*Math.sin(clock*8.5):0;own.felt.grind=on&&chew?2.5*Math.sin(clock*4.2):0;own.felt.lip=on&&!chew?.012*near_:0;}
  if(!on){e.reachK=0;return;}pony.lip??=pony.rig.bones.find(b=>/lip/i.test(b.name))||null;if(pony.lip){pony.lip.updateWorldMatrix(true,false);lips.setFromMatrixPosition(pony.lip.matrixWorld);const s=Math.sin(pony.heading),c=Math.cos(pony.heading);e.reach=(e.reach||new T.Vector3()).set(lips.x+s*.16,lips.y-.045,lips.z+c*.16);e.reachK=near_;}
 }

 /* ---- things to use ---- */
 const things={},thing=(at,p,reach,label,use)=>things[at]={kind:'tale-kip-'+at,first:true,x:p.x,z:p.z,reach,label:()=>S.busy||G.onFoot?.on?'':label,use:()=>{if(!S.busy&&!G.onFoot?.on)use();}};
 thing('pole',{x:F.x+.9,z:F.z},5,SAY.lay,()=>S.play('kip:pole',layPole));thing('big',{x:B.x-2.2,z:B.z-5},8.5,SAY.stay,()=>S.play('kip:big',big));
 function offer(){const s=step(),on=store.apart?'':s;for(const k of Object.keys(things)){const t=things[k],i=W.things.indexOf(t);if(k===on&&i<0)W.things.push(t);else if(k!==on&&i>=0)W.things.splice(i,1);}}
 function show(){const s=step();after_=0;if(!S.busy){level=to=s==='done'?Math.min(1.13,LEVEL.third+.07*store.holes()):LEVEL[s]??LEVEL.rest;lift();}offer();places();}
 let slow=0;
 function tick(dt){
  clock+=dt;if(after_>0&&!S.busy&&(after_-=dt)<=0){after_=0;S.play('kip:over',over);}
  slow-=dt;if(slow<=0){slow=.4;if(!S.busy)places();}
  eat+=((free&&!up&&!S.busy&&Math.hypot(P.pos.x-pony.pos.x,P.pos.z-pony.pos.z)>5&&(clock%19)<13?1:0)-eat)*(1-Math.exp(-dt*3));
  if(!S.busy||S.run?.film===false)watch(dt);ride(dt);draw(dt);eatFromHand(dt);
  if(hand.visible){const h=W.npcCharacters?.get?.('bf_kip')?.bones?.R_Hand;if(h){h.updateWorldMatrix(true,false);palm.setFromMatrixPosition(h.matrixWorld);hand.updateMatrix();const s=Math.sin(pony.heading),c=Math.cos(pony.heading);hand.position.set(palm.x-s*.155,palm.y-.012,palm.z-c*.155);hand.rotation.y=pony.heading;}}
 }
 show();
 return {id:'kip',group,pony,show,tick,layPole,over,big,
  target(s){
   if(s==='theo'){const e=W.npcList.find(n=>n.def?.id==='theo');return e&&{x:e.g.position.x,z:e.g.position.z};}
   if(s==='pole')return {x:F.x,z:F.z};if(s==='big')return {x:B.x-1.4,z:B.z-4.5};
   if(s==='first'||s==='second'||s==='third')return {x:F.x,z:F.z};return null;},
  talk(id,s){
   if(id==='theo'&&s==='theo'){S.play('kip:theo',async S=>{await S.talk('theo',SAY.pepper,[SAY.friend,SAY.secret]);await S.talk('theo',SAY.isKip,[SAY.how]);await S.talk('theo',SAY.dot,[SAY.long]);await S.talk('theo',SAY.twelve,[SAY.pass]);S.endTalk();store.advance('kip','theo');},{film:false});return true;}
   if(id==='bf_kip'&&s==='theo'){S.play('kip:hint',async S=>{await S.talk('bf_kip',SAY.waiting,[SAY.waitingBye]);S.endTalk();},{film:false});return true;}
   return false;},
  get state(){return {up,u:+lap(u).toFixed(1),speed:+speed.toFixed(2),level:+level.toFixed(2),crossed,shown,rig:!!pony.rig,solid};},
  dispose(){brick(false);const i=W0.indexOf(pony);if(i>=0)W0.splice(i,1);parts.group.removeFromParent();group.removeFromParent();}};
}
/** The talk that begins it. */
export async function ask(S){
 await S.talk('bf_kip',SAY.ask,[SAY.askNow,SAY.askWhy]);await S.talk('bf_kip',SAY.excuse,[SAY.before]);await S.talk('bf_kip',SAY.spring,[SAY.scared]);await S.talk('bf_kip',SAY.me,[SAY.will]);return true;
}
export const after=async S=>{await S.talk('bf_kip',SAY.thanks,['\u2026']);S.endTalk();};
