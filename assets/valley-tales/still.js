/* Sold nine times: a horse that Juno has sold nine times comes running home whenever there is no wind. Whoever keeps up with it sees why:
   the big wheel stands still then, and somebody has to pump. */
import {REACH} from './places3.mjs?v=1';
import {along} from './places2.mjs?v=1';
import {buildPump,WALK} from './pump.js?v=light-1';
import {STILL as SAY} from './words.mjs?v=valley-tales-3';
const J='qo_juno',B='qo_perrin',BREED='criollo',COLORS={body:'#a9793f',mane:'#1e1815'},HOUR={wait:.555,run:.57,pump:.585,turn:.60},NEED=36,GIN=REACH.pump,ROUND=Math.PI*2;
const WAY=along(REACH.way,.5),LONG=(WAY.length-1)*.5,near=(x,z)=>{let b=0,d=1e9;WAY.forEach((o,i)=>{const e=Math.hypot(o.x-x,o.z-z);if(e<d){d=e;b=i;}});return {u:b*.5,d};},ARCH=near(-331.3,266).u,PAST=near(-334.6,281).u,HILL=near(REACH.wait[0],REACH.wait[1]).u;
/** where a horse stands whose arm points at angle a */
const beside=a=>{const f=a-WALK.lead;return [GIN[0]+Math.sin(f)*WALK.ring,GIN[1]+Math.cos(f)*WALK.ring,f+Math.PI/2];};
export async function createStill(G,S,store){
 const {T,W,P}=S,H=G.horse,A=G.anim,ground=W.groundH,group=new T.Group(),dist=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z);group.name='Valley tale | the horse and the pump';group.userData.collisionIgnore=true;
 const pump=await buildPump(G,{pump:GIN,well:REACH.well,tank:REACH.tank,sign:REACH.sign});group.add(pump.root);
 W.colliders?.push({x:GIN[0],z:GIN[1],r:.95,height:1.6},{x:REACH.well[0],z:REACH.well[1],r:.8,height:1.6});
 let whole=false;group.visible=false;G.scene.add(group);Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=group.visible=true;show();});

 /* ---- the horse ---- */
 const parts=H.makeHorse({colors:COLORS,seed:21});parts.group.name='The horse that was sold nine times';parts.group.visible=false;G.scene.add(parts.group);
 const horse={parts,colors:COLORS,pos:new T.Vector3(REACH.shade[0],0,REACH.shade[1]),heading:REACH.shade[2],gaze:null,phase:0,rest:1},step=()=>store.step('still');(W.ponies||=[]).push(horse);
 const felt={yaw:0,ears:0};let speed=0,want=0,clock=0,mode='rest',u=0,side=0,goal=null,act=0,wake=0;   // rest, away, run, arm, walk
 const put=(x,z,h,m)=>{horse.pos.set(x,0,z);horse.heading=h;speed=want=0;goal=null;mode=m;},atArm=()=>{const [x,z,h]=beside(pump.turn);put(x,z,h,'arm');};
 const lay=()=>{const f=S.cl(u/.5,0,WAY.length-1),i=Math.min(WAY.length-2,Math.floor(f)),k=f-i,a=WAY[i],b=WAY[i+1],h=a.h+S.wrap(b.h-a.h)*k;horse.pos.set(S.mix(a.x,b.x,k)+Math.cos(h)*side,0,S.mix(a.z,b.z,k)-Math.sin(h)*side);horse.heading=h;};
 const along_=()=>{const q=near(P.pos.x,P.pos.z);return q;};
 const REST=-1.643;pump.set(REST);
 let dust=0,waiting=false,sideBy=0,noted=-9,arches=0,pasts=0,tos=0,still=0,far=0;
 const speak=(who,words,gap=4)=>{if(S.clock<noted)return false;store.note(who,words);noted=S.clock+gap;return true;};
 function runs(dt){
  const q=along_(),gap=u-q.u,d=dist(horse.pos.x,horse.pos.z),left=LONG-u;
  if(waiting){want=0;if(d<15||gap<11){waiting=false;far=0;}else if(speed<.06&&S.clock>act){act=S.clock+7;horse.rig?.heroMotion?.startAction?.('look');speak('sand',SAY.waits,9);}}
  else{want=gap<2?11.8:gap<9?10.6:gap<18?9.2:gap<30?7.4:5.2;if(d>44&&u>HILL+12){waiting=true;act=0;}}
  if(left<14)want=Math.min(want,1.4+left*.42);
  // never through the rider: round on the free side
  const [lx,lz]=[P.pos.x-horse.pos.x,P.pos.z-horse.pos.z],fw=lx*Math.sin(horse.heading)+lz*Math.cos(horse.heading),sd=lx*Math.cos(horse.heading)-lz*Math.sin(horse.heading),aim=fw>-1.5&&fw<11&&Math.abs(sd)<2.6&&left>12?side+(sd>0?-1:1)*(2.9-Math.abs(sd)):side*.985;side+=S.cl(S.cl(aim,-4.5,4.5)-side,-dt*2.2,dt*2.2);if(left<14)side*=Math.exp(-dt*2);
  speed+=S.cl(want-speed,-dt*6,dt*4.2);u=Math.min(LONG,u+speed*dt);lay();
  const by=Math.abs(fw)<3.4&&Math.abs(sd)<6.5&&speed>6;sideBy=by?sideBy+dt:0;felt.yaw+=((by?S.cl(sd*.09,-.42,.42):0)-felt.yaw)*(1-Math.exp(-dt*3));if(sideBy>1.1&&sideBy<9){if(speak('sand',SAY.side,7))sideBy=9;}
  if(!arches&&u>ARCH&&d<60){arches=1;noted=0;speak('sand',SAY.arch,3);}if(!pasts&&u>PAST&&d<60){pasts=1;noted=0;speak(J,SAY.past[0],3.4);}if(!tos&&left<11&&d<60&&pasts){tos=1;noted=S.clock+.0;speak('sand',SAY.to,5);}
  if(u>=LONG-.02&&speed<1.6){const [x,z,h]=beside(pump.turn);mode='walk';goal={pts:[[x,z]],turn:h,speed:1.35,then:()=>{mode='arm';}};}
 }
 function walks(dt){
  const q=goal?.pts[0];if(!q){mode='rest';return;}const dx=q[0]-horse.pos.x,dz=q[1]-horse.pos.z,d=Math.hypot(dx,dz),last=goal.pts.length===1,w=last&&d<1.1?S.wrap(Math.atan2(dx,dz))*1:Math.atan2(dx,dz);
  if(d<(last?.08:.7)){if(!last){goal.pts.shift();return;}speed=Math.max(0,speed-dt*3);const off=S.wrap(goal.turn-horse.heading);horse.heading+=S.cl(off,-dt*1.4,dt*1.4);if(Math.abs(off)<.03){const f=goal.then;goal=null;speed=0;f?.();}return;}
  const off=S.wrap(w-horse.heading);horse.heading+=S.cl(off,-dt*2,dt*2)*(last?Math.min(1,d*1.6):1);speed+=S.cl(Math.min(goal.speed,.3+d*1.1)*S.cl(1.3-Math.abs(off)*.8,.25,1)-speed,-dt*3,dt*1.6);horse.pos.x+=dx/d*Math.min(d,speed*dt);horse.pos.z+=dz/d*Math.min(d,speed*dt);
 }
 /* ---- two at the arms ---- */
 let on=false,drawn=0,solo=false,told=0,idle=0,stopped=0,hurt=0;const pull=()=>on||solo;
 function works(dt){
  const v=on?Math.abs(P.speed||0):solo?1.28:0;want=v<.12?0:Math.min(1.6,v);speed+=S.cl(want-speed,-dt*2.6,dt*1.9);if(speed<.02)speed=0;
  if(speed){pump.set(S.wrap(pump.turn+speed*dt/WALK.ring));const [x,z,h]=beside(pump.turn);horse.pos.set(x,0,z);horse.heading=h;if(on)drawn+=speed*dt;}
  if(on)hold(dt);
 }
 function hold(dt){
  const [x,z,h]=beside(pump.turn+Math.PI);P.pos.x=x;P.pos.z=z;P.heading=h;P.y=0;void dt;
 }
 const gone=()=>{on=false;thing(false,leave);};
 function guide(dt){
  if(P.onFoot||P.flying&&P.y>1||store.apart){gone();return;}
  if(step()!=='pump')return;
  if(speed<.1){stopped+=dt;if(stopped>2.4&&drawn>1&&S.clock>hurt){hurt=S.clock+14;speak(B,SAY.stop,4);}}else stopped=0;
  const say=[[0,B,SAY.go],[5,B,SAY.colleague],[NEED*.5,B,SAY.half]][told];if(say&&drawn>=say[0]&&speak(say[1],say[2],4.5))told++;
  if(drawn>=NEED){gone();store.advance('still','pump');S.play('still:turn',turnScene);}
 }
 const thing=(yes,o)=>{const i=W.things.indexOf(o);if(yes&&i<0)W.things.push(o);else if(!yes&&i>=0)W.things.splice(i,1);};
 const mayPull=()=>mode==='arm'&&!on&&!S.busy&&!store.apart&&(step()==='pump'||step()==='done');
 const arm={kind:'tale-arm',x:0,z:0,reach:3.1,first:true,label:()=>S.busy?'':SAY.arm,use(){if(!mayPull())return;if(P.onFoot){store.note(B,SAY.foot);return;}solo=false;S.play('still:arm',async S=>{await S.veil(1,.3);const [x,z,h]=beside(pump.turn+Math.PI);P.speed=0;S.stand(x,z,h,[x-Math.sin(h)*.1,z-Math.cos(h)*.1,h]);drawn=told=stopped=0;on=true;W.followCamera?.reset?.();G.followCam?.reset?.();await S.veil(0,.35);},{film:false}).then(()=>thing(on,leave));}};
 const leave={kind:'tale-arm-off',x:0,z:0,reach:60,first:true,label:()=>S.busy?'':SAY.leave,use(){if(!S.busy)gone();}};
 const board={kind:'tale-sign',x:REACH.sign[0]+Math.sin(REACH.sign[2])*.9,z:REACH.sign[1]+Math.cos(REACH.sign[2])*.9,reach:2.1,label:()=>S.busy?'':SAY.look,use(){store.note('sand',SAY.read);}},boardHit={x:REACH.sign[0],z:REACH.sign[1],r:.5,height:1.6};
 G.on('ride',r=>{if(on&&!S.busy){r.target=S.cl(r.target||0,0,1.55);r.noJump=true;}});

 /* ---- no wind: then the big wheel stands still ---- */
 let fan=null,air=0;/* something that stands still is joined to the scenery, and would be gone for a moment when it starts again: not this */const wheel=()=>{if(!fan){fan=G.scene.getObjectByName('quarter_fan')||null;fan?.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{};});}return fan;};
 /** after the tale: a few hours of every day without wind, if the weather agrees */
 const quiet=()=>{const s=step();if(s&&s!=='done')return true;if(s!=='done')return false;const d=S.sky.now;return (d>.27&&d<.40||d>.60&&d<.76)&&(G.weather?.now?.wind??.2)<.34;};

 /* ---- who is where ---- */
 const spots={};function stay(id,q,h){const p=S.person(id);if(!p||S.busy)return;const key=q?q.join():'';if(spots[id]===key)return;const seen=dist(p.x,p.z)<42||q&&dist(q[0],q[1])<42;if(seen&&spots[id]!==undefined&&!(q&&dist(q[0],q[1])<60&&dist(p.x,p.z)>30))return;spots[id]=key;if(q)p.put(q[0],q[1],h);else p.release();}
 const toPump=(x,z)=>Math.atan2(GIN[0]-x,GIN[1]-z);
 function places(){const s=step();stay(J,s==='run'||s==='wait'?REACH.juno:null,-1.2);stay(B,s==='run'||s==='pump'?REACH.perrin:null,toPump(...REACH.perrin));}
 function show(){
  const s=step(),done=s==='done';pump.sign.visible=done;const c=W.colliders,i=c?c.indexOf(boardHit):-1;if(c&&done&&i<0)c.push(boardHit);else if(c&&!done&&i>=0)c.splice(i,1);thing(whole&&done&&!store.apart,board);
  if(S.busy)return;if(!s){mode='away';}else if(s==='wait'){if(mode!=='run'){mode='away';u=0;}}else if(s==='run'){if(mode!=='run'&&mode!=='walk'&&mode!=='arm'){mode='run';u=HILL+16;lay();waiting=true;}}else if(s==='pump'||s==='turn'){if(mode!=='arm')atArm();}else if(mode==='away'||mode==='run')daily(true);
  places();
 }
 let day=0;
 /** every day after that: in still hours it works, in windy ones it stands in the shade of the tank */
 function daily(now=false){
  const calm=quiet(),seen=!now&&dist(GIN[0],GIN[1])<70;if(on||S.busy||goal)return;
  if(calm&&mode!=='arm'){if(seen){const a=Math.atan2(horse.pos.x-GIN[0],horse.pos.z-GIN[1]),to=pump.turn-WALK.lead,pts=[];let d=S.wrap(to-.75-a);for(let k=1;k<=Math.ceil(Math.abs(d)/.5);k++){const q=a+d*Math.min(1,k*.5/Math.abs(d));pts.push([GIN[0]+Math.sin(q)*6.1,GIN[1]+Math.cos(q)*6.1]);}const [x,z,h]=beside(pump.turn);pts.push([x,z]);mode='walk';goal={pts,turn:h,speed:1.4,then:()=>{mode='arm';day=3;}};}else atArm();}
  else if(!calm&&mode!=='rest'){solo=false;if(seen){const a=Math.atan2(horse.pos.x-GIN[0],horse.pos.z-GIN[1]),b=Math.atan2(REACH.shade[0]-GIN[0],REACH.shade[1]-GIN[1]),pts=[];let d=S.wrap(b-a);for(let k=1;k<=Math.ceil(Math.abs(d)/.5);k++){const q=a+d*Math.min(1,k*.5/Math.abs(d));pts.push([GIN[0]+Math.sin(q)*6.1,GIN[1]+Math.cos(q)*6.1]);}pts.push([REACH.shade[0],REACH.shade[1]]);mode='walk';goal={pts,turn:REACH.shade[2],speed:1.3,then:()=>{mode='rest';}};}else put(...REACH.shade,'rest');}
  else if(calm&&!on){day-=.5;if(day<=0){solo=!solo;day=solo?38:13;}}
 }

 function draw(dt){
  const c=G.camera.position,d=Math.hypot(c.x-horse.pos.x,c.z-horse.pos.z),y=ground(horse.pos.x,horse.pos.z);if(mode==='away'||d>210||!whole){parts.group.visible=false;return;}
  horse.phase+=dt*(speed>5?6:speed>.2?3:1.2);A.animateHorse(parts,horse.phase,speed>.2?.6:.04,speed>8.4?A.GAITS.gallop:speed>5?A.GAITS.canter||A.GAITS.gallop:speed>2?A.GAITS.trot:A.GAITS.walk,true,clock,0,dt);
  H.dressWithRig(horse,parts,COLORS,{breed:BREED});parts.group.visible=!!horse.rig;if(!horse.rig)return;const o=horse.rig.heroMotion?.own?.felt;if(o){const look=Math.abs(felt.yaw)>.01||Math.abs(felt.ears)>.01||pull()&&speed>.1;o.on=look;o.yaw=felt.yaw;o.ears=felt.ears;o.down=pull()&&speed>.1?-3:0;}
  A.tickRig(horse,speed,dt,clock,0);parts.group.position.set(horse.pos.x,y,horse.pos.z);parts.group.rotation.y=horse.heading;
  if(speed>5.5&&d<130){dust-=dt;if(dust<=0){dust=.075;const k=clock*13;W.puffDust?.(horse.pos.x-Math.sin(horse.heading)*.9+Math.sin(k)*.3,y+.05,horse.pos.z-Math.cos(horse.heading)*.9+Math.cos(k)*.3,S.busy?{size:3.1+Math.sin(k*3),opacity:.85}:{size:.8+speed*.06,opacity:.62});}}
 }

 /* ---- dust ---- */
 async function comesScene(S){
  const [x,z]=[P.pos.x,P.pos.z],o=WAY[Math.min(WAY.length-1,Math.round((HILL+17)/.5))],y=ground(x,z);u=HILL-70;side=0;speed=10.5;mode='run';lay();S.stand(x,z,Math.PI/2,[x-2,z-3,Math.PI/2]);const eye=()=>new T.Vector3(horse.pos.x,ground(horse.pos.x,horse.pos.z)+1.1,horse.pos.z);
  S.cut([x-3.6,2.9,z-1.5,y],[x+20,1.2,z+8,y],{fov:34,sec:6,follow:eye});await S.say('',SAY.comes,{hold:false});await S.until(()=>u>HILL-20,7);
  S.stand(x,z,-Math.PI/2,[x+2,z-3,-Math.PI/2]);S.cut([o.x-1.5,.95,o.z-2.6,ground(o.x,o.z)],[horse.pos.x,1,horse.pos.z,ground(horse.pos.x,horse.pos.z)],{fov:42,sec:6,follow:eye});await S.until(()=>u>HILL+21,6);u=Math.max(u,HILL+21);store.advance('still','wait');noted=S.clock+4;W.followCamera?.reset?.();
 }
 /* ---- it goes to its place, all by itself ---- */
 const yG=()=>ground(GIN[0],GIN[1]),at=(u_,h,v)=>[GIN[0]+u_,h,GIN[1]+v,yG()],high=()=>{const f=wheel();return f?[f.position.x,f.position.y-yG(),f.position.z,yG()]:at(3,8.7,-12);};
 const ride=(back,up,ahead,fov,sec)=>{const h=horse.heading,x=horse.pos.x,z=horse.pos.z;void h;S.cut([x+back[0],up,z+back[1]],[x+ahead[0],1.05,z+ahead[1]],{fov,sec,follow:()=>new T.Vector3(horse.pos.x,ground(horse.pos.x,horse.pos.z)+1.12,horse.pos.z)});};
 async function pumpScene(S){
  const b=S.person(B),j=S.person(J),q=[-325.0,303.9];await S.veil(1,.35);S.sky.hold(HOUR.pump,.05);atArm();pump.set(REST);atArm();b.put(...REACH.perrin,toPump(...REACH.perrin));spots[B]=REACH.perrin.join();j?.put(-309,291,0);spots[J]='x';
  S.stand(q[0],q[1],toPump(...q),[-318.5,301.5,toPump(...q)]);S.cut(at(-9.5,1.9,6.2),at(1.5,2.6,-3),{fov:50,to:at(-8.6,1.7,5.4),sec:12});await S.veil(0,.7);await S.wait(1.5);solo=true;await S.say(...SAY.stands);
  ride([-2.6,-.6],1.35,[0,0],44,9);await S.wait(3.2);const w=REACH.well;S.cut([w[0]+3.55,1.9,w[1]-1.4,yG()],[w[0]+.1,1.05,w[1]+.35,yG()],{fov:46,to:[w[0]+3.2,1.75,w[1]-1.2,yG()],sec:8});await S.wait(3.6);
  b.face(...q);b.see('rider');S.cut(at(1.5,1.66,-2.9),[REACH.perrin[0],1.45,REACH.perrin[1],yG()],{fov:36,sec:8});await S.wait(.5);
  await S.talk(B,SAY.shh,[SAY.what]);await S.talk(B,SAY.pumping,[SAY.always]);await S.talk(B,SAY.years,[SAY.then]);await S.talk(B,SAY.thanks,[SAY.sells]);await S.talk(B,SAY.juno,[SAY.times]);await S.talk(B,SAY.belongs,[SAY.talk]);await S.talk(B,SAY.after,[SAY.help]);S.endTalk();
  solo=false;store.advance('still','run');S.film(false);b.face(GIN[0],GIN[1]);
 }
 /* ---- and then the air moves ---- */
 async function turnScene(S){
  const b=S.person(B),j=S.person(J),f=wheel(),q=beside(pump.turn+Math.PI),pb=[-322.9,306.2],pj=[-323.5,305.0];await S.veil(1,.45);S.film(true);S.sky.hold(HOUR.turn,.05);on=false;pump.set(REST);atArm();const mine=beside(REST+Math.PI);void q;
  S.stand(mine[0],mine[1],mine[2],[mine[0]-Math.sin(mine[2])*.1,mine[1]-Math.cos(mine[2])*.1,mine[2]]);b.put(...pb,toPump(...pb));j.put(-320.6,300.2,-.5);j.see([horse.pos.x,horse.pos.z]);b.see([horse.pos.x,horse.pos.z]);air=0;
  S.cut(at(-8.4,2.0,7.4),at(2.2,1.9,-3),{fov:46,to:at(-7.6,1.8,6.6),sec:10});await S.veil(0,.7);const came=j.walk([[-322.6,303.2],pj],{speed:2.3,turn:toPump(...pj)});await S.wait(.9);await S.say(...SAY.mine[0]);await came;
  S.cut([pb[0]-2.3,1.66,pb[1]-.1,yG()],[pb[0]-.15,1.48,pb[1]-.7,yG()],{fov:42,to:[pb[0]-2.1,1.64,pb[1]-.05,yG()],sec:16});b.face(...pj);b.see(J);j.face(...pb);j.see(B);await S.say(...SAY.mine[1]);for(const l of SAY.work)await S.say(...l);await S.say(...SAY.up[0]);b.see([f?.position.x??-325,(f?.position.z??298)]);b.face(f?.position.x??-325,f?.position.z??298);await S.say(...SAY.up[1]);
  const h=high();S.cut([pj[0]+2.6,1.5,pj[1]+5.2,yG()],h,{fov:38,to:[pj[0]+2.3,1.6,pj[1]+4.9,yG()],sec:16});j.face(h[0],h[2]);await S.wait(.9);await S.say(...SAY.days[0]);const wind=S.say(...SAY.wind);G.weather?.hold?.('breeze',40);let k=0;S.until(dt=>{k+=dt;air=S.ease(S.cl((k-.8)/6));return k>7;}).catch(()=>{});await wind;await S.wait(1.6);
  b.face(horse.pos.x,horse.pos.z);b.see([horse.pos.x,horse.pos.z]);const hd=[horse.pos.x+Math.sin(horse.heading)*1.2,horse.pos.z+Math.cos(horse.heading)*1.2];S.cut([hd[0]-2.7,1.55,hd[1]+1.9,yG()],[hd[0]+.6,1.25,hd[1]-.4,yG()],{fov:40,to:[hd[0]-2.4,1.5,hd[1]+1.7,yG()],sec:14});await S.wait(.4);await S.say(...SAY.done[0]);horse.rig?.heroMotion?.startAction?.('nuzzle');await S.wait(1.4);await S.say(...SAY.stays[0]);
  S.cut(at(-5.6,1.9,6.6),at(.4,1.15,-.1),{fov:44,to:at(-6.2,2.3,7.4),sec:12});await S.wait(.5);await S.say(...SAY.stays[1]);await S.wait(1.0);
  await S.veil(1,.7);S.sky.hold(.822,.05);pump.sign.visible=true;const g=REACH.sign,c=Math.cos(g[2]),s=Math.sin(g[2]),by=(a,y,d)=>[g[0]+a*c+d*s,y,g[1]-a*s+d*c,yG()];j.put(...by(1.35,0,.35).filter((_,i)=>i===0||i===2),g[2]+.9);j.see([g[0],g[1]]);b.put(...pb,toPump(...pb));S.cut(by(-1.0,1.35,3.3),by(.18,1.22,0),{fov:40,to:by(-.75,1.32,3.0),sec:12});await S.veil(0,.8);await S.wait(.7);await S.say(...SAY.end);await S.wait(1.6);
  const won=store.finish('still','turn');await S.veil(1,.8);air=1;for(const p of[b,j])p.release();delete spots[J];delete spots[B];show();S.film(false);await store.page('still',won);await S.veil(0,.8);
 }

 let slow=0,held=false;
 function tick(dt){
  clock+=dt;const s=step(),d=dist(GIN[0],GIN[1]);slow-=dt;if(slow<=0){slow=.5;places();if(s==='done'&&whole)daily();}
  /* the wheel: what the village gives it in turning is taken back while there is no wind */
  const calm=quiet(),f=wheel();if(!S.busy)air+=((calm?0:1)-air)*(1-Math.exp(-dt*.5));if(f&&s&&Math.hypot(P.pos.x-f.position.x,P.pos.z-f.position.z)<260)f.rotation.z+=dt*1.6*(1-air);
  const here=s&&s!=='done'&&!S.busy&&!store.apart&&store.following==='still'&&(s==='wait'?dist(...REACH.wait)<60:dist(horse.pos.x,horse.pos.z)<120||d<60);
  if(here&&held!==s){S.sky.hold(HOUR[s],6);G.weather?.hold?.('clear',30);held=s;}else if(!here&&held&&!S.busy){held=false;S.sky.give();}
  if(whole&&!S.busy&&!store.apart){
   if(s==='wait'){const close=dist(...REACH.wait)<13&&Math.abs(P.speed||0)<.5;still=close?still+dt:Math.max(0,still-dt*2);if(still>1.3&&wake<1){wake=1;speak('sand',SAY.nothing,4);}if(still>6.4){if(!P.onFoot)S.play('still:come',comesScene);else if(wake<2){wake=2;speak('sand',SAY.foot,4);}}}
   if(s==='run'&&mode==='arm'&&d<22&&Math.abs(P.speed||0)<12)S.play('still:pump',pumpScene);
   if(s==='turn'&&d<26)S.play('still:turn',turnScene);
  }
  if(mode==='run'){if(S.busy){speed=10.5;u=Math.min(LONG,u+speed*dt);lay();}else runs(dt);}else if(mode==='walk')walks(dt);else if(mode==='arm')works(dt);else if(mode==='rest')speed=0;
  if(mode!=='run'){felt.yaw*=Math.exp(-dt*3);}felt.ears+=(((mode==='arm'&&!pull())||sideBy>0?.16:0)-felt.ears)*(1-Math.exp(-dt*3));
  if(on&&!S.busy)guide(dt);
  const may=whole&&mayPull();thing(may,arm);if(may){const [x,z]=beside(pump.turn+Math.PI);arm.x=x;arm.z=z;if(s==='done'&&solo&&dist(x,z)<3.2){solo=false;day=9;}}if(on){leave.x=P.pos.x;leave.z=P.pos.z;}
  draw(dt);if(d<230)pump.tick(dt,mode==='arm'?speed:0);
 }
 show();
 return {id:'still',group,show,tick,pumpScene,turnScene,pump,horse,
  target(s){if(s==='wait')return {x:REACH.wait[0],z:REACH.wait[1]};if(s==='run')return {x:horse.pos.x,z:horse.pos.z};if(s==='pump'){const [x,z]=beside(pump.turn+Math.PI);return {x,z};}return {x:GIN[0],z:GIN[1]};},
  talk(id,s){if(id===J&&s==='wait'){S.play('still:go',async S=>{await S.talk(J,SAY.dust[1],[SAY.will]);S.endTalk();},{film:false});return true;}return false;},
  get state(){return {whole,mode,u:+u.toFixed(0),speed:+speed.toFixed(1),on,drawn:+drawn.toFixed(0),air:+air.toFixed(2),waiting,wet:+pump.wet.toFixed(2),x:+horse.pos.x.toFixed(1),z:+horse.pos.z.toFixed(1)};},
  dispose(){gone();thing(false,arm);thing(false,board);parts.group.removeFromParent();group.removeFromParent();const i=W.ponies.indexOf(horse);if(i>=0)W.ponies.splice(i,1);}};
}
export async function ask(S){
 await S.talk(J,SAY.ask,[SAY.nine]);await S.talk(J,SAY.back,[SAY.why]);await S.talk(J,SAY.me,[SAY.where]);await S.talk(J,SAY.dust,[SAY.will]);await S.talk(J,SAY.apple,['\u2026']);return true;
}
export const after=async()=>{};
