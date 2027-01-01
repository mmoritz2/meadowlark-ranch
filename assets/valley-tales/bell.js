/* Somebody must hear it: Ebbe has rung the bell of Frostpine for forty-one winters, and nobody has ever said that they heard it. Sound
   can be seen in this tale: a golden ring runs over the snow from the tower, and out there a blue one comes to meet it. */
import {BELL} from './places3.mjs?v=1';
import {createRings,createVoices} from './rings.js?v=1';
import {workshop,buildSmithy,buildEar,buildBell,ANVIL,SMITH} from './smithy.js?v=light-1';
import {createCritter} from './critter.js?v=yard-1';
import {plain} from './props.js?v=valley-tales-1';
import {BELL as SAY} from './words.mjs?v=valley-tales-3';
const E='qf_ebbe',B='hp_bjorn',HOUR={far:.812,clink:.832,back:.847},GOLD='#ffc45e',BLUE='#8fd2ff',ROPE=[-1.06,3.02],RINGER=[-.72,2.86],far=(p,q)=>Math.hypot(p.x-q[0],p.z-q[1]);
export async function createBell(G,S,store){
 const {T,W,P}=S,scene=G.scene,ground=W.groundH,group=new T.Group(),{tower:TOWER,forge:FORGE,horn:HORN}=BELL;group.name='Valley tale | the bell and the hammer';group.userData.collisionIgnore=true;
 const frame=o=>{const c=Math.cos(o[2]),s=Math.sin(o[2]),y=ground(o[0],o[1]);return (u,h,v)=>[o[0]+u*c+v*s,h,o[1]-u*s+v*c,y];},at=frame(FORGE),by=frame(TOWER),vec=q=>new T.Vector3(q[0],q[3]+q[1],q[2]);
 const rings=createRings(G,group),voice=createVoices(G),kit=await workshop(G),smithy=await buildSmithy(G,FORGE),{ear,post,length:LONG,seat}=buildEar(kit);
 group.add(smithy.root,smithy.live);S.floors.push(smithy.floor);
 /* the ear by the tower, when it is there */
 const stand=new T.Group();stand.name='The ear of Frostpine';stand.position.set(HORN[0],ground(HORN[0],HORN[1]),HORN[1]);stand.rotation.y=HORN[2];stand.add(post);group.add(stand,ear);ear.visible=false;for(const o of[ear,stand])o.traverse(m=>{m.onBeforeRender=()=>{};m.raycast=()=>{};});
 /* the rope, on its own little arm of the belfry */
 const rope=new T.Group();{const hemp=new T.MeshStandardMaterial({name:'Valley tale | bell rope',color:'#b89a68',roughness:.95}),m=plain(new T.Mesh(new T.CylinderGeometry(.014,.014,6.4,6),hemp)),k=plain(new T.Mesh(new T.SphereGeometry(.036,10,8),hemp)),b=new kit.X.Part('Frostpine | the arm of the rope');m.position.y=1.1+3.2;k.position.y=1.1;m.onBeforeRender=k.onBeforeRender=()=>{};rope.add(m,k);rope.name='The bell rope';
  const q=by(ROPE[0],0,ROPE[1]);rope.position.set(q[0],q[3],q[2]);b.at(TOWER[0],q[3],TOWER[1],TOWER[2]);b.beam([ROPE[0],7.55,1.2],[ROPE[0],7.55,ROPE[1]+.16],.10,.12,'dark');b.beam([ROPE[0],6.9,1.95],[ROPE[0],7.5,2.75],.07,.07,'dark');b.cyl(.09,.09,.04,'iron',ROPE[0],7.44,ROPE[1],[0,0,Math.PI/2],14);b.beam([.98,2.62,2.55],[.98,2.62,3.34],.05,.06,'dark');kit.X.lantern(b,.98,2.18,3.30,1.15);const w=b.finish();let r;do r=w.next();while(!r.done);group.add(r.value,rope);}
 const lamp=G.lampLight?.lamp(0xffb67a,0,11,1.5)||null;if(lamp){lamp.position.copy(vec(by(.6,2.2,3.9)));group.add(lamp);}
 /* the bell itself */
 const tower=buildBell(kit);{const q=by(0,14.62,0);tower.hang.position.set(q[0],q[3]+q[1],q[2]);tower.hang.rotation.y=TOWER[2];group.add(tower.hang);}
 const colliders=[[0,-1.5,.35],[-1.3,-1.5,.35],[1.3,-1.5,.35],[-1.18,-.7,.85],[.62,.42,.42],[2.05,1.45,.22],[-2.05,1.45,.22],[-2.05,0,.3],[2.05,-1.3,.5],[1.62,.98,.32]].map(([u,v,r])=>{const q=at(u,0,v);return {x:q[0],z:q[2],r,height:2.2};});W.colliders?.push(...colliders);
 let whole=false;group.updateMatrixWorld(true);stand.visible=true;ear.visible=true;group.visible=false;scene.add(group);Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=group.visible=true;show();});W.followCamera?.register?.(smithy.root);

 const step=()=>store.step('bell'),ebbe=()=>S.person(E),bjorn=()=>S.person(B),plain2=()=>bell||=scene.getObjectByName('quarter_bell');let bell=null,swing=0,ringT=0,lag=0,rung=0;
 const volume=d=>.05+.95*Math.pow(Math.max(0,1-d/150),1.5);

 /* ---- Ebbe pulls ---- */
 const grip=new T.Vector3();let pull=null,hold=0;
 function strokeOf(opts={}){pull={t:0,hit:false,opts};}
 function pulling(dt){
  const p=ebbe();if(!p)return;const want=pull?1:0;hold+=(want-hold)*(1-Math.exp(-dt*(pull?7:2.5)));let down=0;
  if(pull){const t=pull.t+=dt;down=t<.25?0:t<.75?(t-.25)/.5:t<1.7?1-(t-.75)/.95:0;down=down*down*(3-2*down);if(!pull.hit&&t>.62){pull.hit=true;const o=pull.opts;swing=.5;ringT=0;rings.send([TOWER[0],TOWER[1]],{color:GOLD,reach:178,heard:d=>{voice.bell(o.volume??volume(d));o.heard?.(d);},...o});}if(t>2)pull=null;}
  rope.position.y=ground(TOWER[0],TOWER[1])+.42-.55*down;const q=by(ROPE[0],0,ROPE[1]);grip.set(q[0],rope.position.y+1.42,q[2]);
  if(near.tower&&!p.goal){p.e.reach=grip;p.e.reachK=S.cl(hold*1.15);}else if(p.e.reach===grip){p.e.reachK=0;p.e.reach=null;}
  /* the old plain bell stays where it is, unseen: whoever rings it for themselves moves this one, and sends a ring over the snow as well */
  const b=plain2(),own=b?.rotation.z||0;if(b&&whole&&b.children[0]?.visible)for(const c of b.children)c.visible=false;if(Math.abs(own)>.25&&swing<.1&&S.clock>rung){rung=S.clock+4;swing=.5;ringT=0;rings.send([TOWER[0],TOWER[1]],{color:GOLD,reach:178,heard:d=>voice.bell(volume(d))});}
  ringT+=dt;swing=swing>.003?swing*Math.pow(.66,dt):0;const a=Math.sin(ringT*3.1+1.2)*swing;tower.swing.rotation.z=a;lag+=(Math.sin(ringT*3.1+.35)*swing*1.5-lag)*Math.min(1,dt*9);tower.clapper.rotation.z=S.cl(lag-a,-.42,.42);
 }
 /* ---- Bjørn hammers ---- */
 const hand=new T.Vector3(),UP=[.40,1.56,-.10,0,.93,-.36],LOW=[.50,1.005,.13,.10,-.135,.28],REST=[.58,.868,.36,.94,.02,.34],hq=new T.Quaternion(),dir=new T.Vector3(),yUp=new T.Vector3(0,1,0);let blow=null,ready=0,blows=0;
 function hit(opts={}){blow={t:0,hit:false,opts};ready=2.4;}
 const pose=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 function hammering(dt){
  const p=bjorn();if(!p)return;ready-=dt;hold2+=((ready>0?1:0)-hold2)*(1-Math.exp(-dt*7));let k=0;
  if(blow){const t=blow.t+=dt,L=blow.opts.quick?.62:1;k=t<.42*L?S.ease(t/(.42*L)):t<.60*L?1-Math.pow((t-.42*L)/(.18*L),2):Math.max(0,0);if(!blow.hit&&t>.60*L){blow.hit=true;blows++;smithy.strike(blow.opts.power??1);const d=far(P.pos,FORGE);if(blow.opts.ring)rings.send([FORGE[0],FORGE[1]],{color:BLUE,reach:blow.opts.reach??135,heard:q=>{voice.anvil(blow0.volume??volume(q*1.25));blow0.heard?.(q);},...blow.opts.ring});else if(d<60)voice.anvil((blow.opts.soft??1)*(1-d/62));}if(t>.72*L)blow=null;}
  const blow0=blow?.opts||last;if(blow)last=blow.opts;
  const w=pose(pose(REST,LOW,S.cl(hold2*1.6)),UP,k*hold2),q=at(w[0],w[1],w[2]),here=near.forge&&!p.goal;hand.set(q[0],smithy.y+w[1],q[2]);smithy.hammer.position.set(w[0],w[1],w[2]);dir.set(w[3],w[4],w[5]).normalize();smithy.hammer.quaternion.copy(hq.setFromUnitVectors(yUp,dir));
  if(here&&hold2>.02){p.e.reach=hand;p.e.reachK=S.cl(hold2*1.2);}else if(p.e.reach===hand){p.e.reachK=0;p.e.reach=null;}
 }
 let hold2=0,last={};

 /* ---- who is where ---- */
 const fresh=S.clock+4,near={tower:false,forge:false},spotOf={tower:by(RINGER[0],0,RINGER[1]),forge:at(SMITH.x,0,SMITH.z)};
 function keep(p,name,q,turn,way,wanted){
  if(!p)return;if(!wanted){if(near[name]&&far(P.pos,[p.x,p.z])>45){near[name]=false;p.release();}return;}
  if(near[name])return;const d=Math.hypot(q[0]-p.x,q[2]-p.z),seen=far(P.pos,[p.x,p.z])<46||far(P.pos,[q[0],q[2]])<46;
  if(seen&&d<34&&S.clock>fresh){if(!p.goal)p.walk([...way,[q[0],q[2]]],{speed:1.35,turn}).then(()=>{near[name]=true;p.face(q[0]+Math.sin(turn)*5,q[2]+Math.cos(turn)*5);}).catch(()=>{});}else{p.put(q[0],q[2],turn);near[name]=true;}
 }
 const round=(()=>{const a=by(-3.3,0,2.6);return [[a[0],a[2]]];})(),inn=(()=>{const a=at(2.9,0,2.2),b=at(1.6,0,.1);return [[a[0],a[2]],[b[0],b[2]]];})();
 function places(){if(S.busy)return;const s=step(),on=!!s;keep(ebbe(),'tower',spotOf.tower,TOWER[2],round,on);keep(bjorn(),'forge',spotOf.forge,FORGE[2],inn,on);}
 const thing=(on,o)=>{const i=W.things.indexOf(o);if(on&&i<0)W.things.push(o);else if(!on&&i>=0)W.things.splice(i,1);};
 let heardAt=0;const listen={kind:'tale-ear',x:HORN[0]-Math.sin(HORN[2])*.7,z:HORN[1]-Math.cos(HORN[2])*.7,reach:2.5,label:()=>S.busy?'':SAY.listen,use(){const i=heardAt++%SAY.hears.length;store.note('snow',SAY.hears[i]);if(i===0)for(let k=0;k<3;k++)S.until(dt=>(wait3[k]-=dt)<=0,9).then(()=>voice.anvil(.16)).catch(()=>{}),wait3[k]=.3+k*.9;}},wait3=[0,0,0];
 const iron={x:HORN[0],z:HORN[1],r:.32,height:1.6};
 function show(){const s=step(),done=s==='done';if(whole){stand.visible=done;if(done&&ear.parent!==stand){stand.add(seat(ear));ear.visible=true;}else if(!done&&!S.busy)ear.visible=s==='back';}const c=W.colliders,i=c?c.indexOf(iron):-1;if(c&&whole&&done&&i<0)c.push(iron);else if(c&&!done&&i>=0)c.splice(i,1);thing(whole&&done&&!store.apart,listen);places();}

 /* ---- three from here, three from there ---- */
 let cyc=-1,heard={still:0,moving:0,clinks:0},noted=0,hoof=0,hare=null,hareAt='',evenings='';const quietNow=()=>Math.abs(P.speed||0)<.35&&!(P.flying&&P.y>1),speak=(who,words,gap=5)=>{if(S.clock<noted)return false;store.note(who,words);noted=S.clock+gap;return true;};
 function onBell(n,d){
  if(step()!=='far'||S.busy||store.apart)return;if(quietNow())heard.still++;else heard.moving++;if(n<3)return;
  if(heard.still<2){if(heard.moving>1&&d>34&&d<170&&(hoof%2||speak('snow',SAY.hooves)))hoof++;return;}
  if(d<BELL.loud)speak('snow',SAY.loud);else if(d<BELL.thread){if(!hareAt)callHare();else if(hareAt==='sits')speak('snow',SAY.hare);}else if(far(P.pos,FORGE)>78)speak('snow',SAY.astray);
 }
 function onClink(n,d){if(step()!=='far'||S.busy||store.apart||far(P.pos,TOWER)<BELL.thread||d>78||!quietNow()||heard.still<2)return;heard.clinks++;if(heard.clinks===1){noted=0;speak('snow',SAY.thread,6);G.horse.RIG?.()?.heroMotion?.startAction?.('look');}if(n>=3&&heard.clinks>=2)store.advance('bell','far');}
 const TIMES=[.1,2.4,4.7,8.7,9.75,10.8];
 function cycle(dt){
  if(cyc<0)return;const was=cyc;cyc+=dt;TIMES.forEach((t,i)=>{if(was<t&&cyc>=t){if(i<3){if(i===0)heard={still:0,moving:0,clinks:0};strokeOf({heard:d=>onBell(i+1,d)});}else hit({ring:{},heard:d=>onClink(i-2,d)});}});if(cyc>15.2)cyc=-1;
 }
 /* the hare: it has come for the bell, and it stays as long as nobody rides at it */
 async function callHare(){
  hareAt='comes';try{hare||=await createCritter(G,'snowhare',{scale:1.05,seed:3});}catch(e){hareAt='no';return;}if(!hare.g.parent)group.add(hare.g);hare.floor=ground;
  const h=P.heading,c=G.camera.getWorldDirection(new T.Vector3()),a=Math.atan2(c.x,c.z),from=[P.pos.x+Math.sin(a-.95)*15,P.pos.z+Math.cos(a-.95)*15],to=[P.pos.x+Math.sin(a-.30)*6.2,P.pos.z+Math.cos(a-.30)*6.2];void h;hare.g.visible=true;hare.put(from[0],from[1],a);
  hare.go([to],2.3,()=>{hareAt='sits';hare.do('watch');hare.see?.(.5,.1);noted=0;speak('snow',SAY.hare,6);});
 }
 function harely(dt){if(!hare||!hareAt||hareAt==='no')return;hare.tick(dt);const d=Math.hypot(P.pos.x-hare.x,P.pos.z-hare.z);if(hareAt==='sits'&&(d<3.6||Math.abs(P.speed||0)>2.5&&d<9)){hareAt='goes';hare.do('');const a=Math.atan2(hare.x-P.pos.x,hare.z-P.pos.z)+.3;hare.go([[hare.x+Math.sin(a)*26,hare.z+Math.cos(a)*26]],5.2,()=>{hareAt='gone';hare.g.visible=false;});}else if(hareAt!=='goes'&&d>60){hareAt='gone';hare.g.visible=false;}}

 /* ---- at the anvil ---- */
 async function clinkScene(S){
  const p=bjorn(),q=at(-.75,0,4.5);await S.veil(1,.35);await S.until(()=>whole||S.run?.fast,8);rings.clear();cyc=-1;pull=null;S.sky.hold(HOUR.clink,.05);p.put(spotOf.forge[0],spotOf.forge[2],FORGE[2]);near.forge=true;p.see(at(0,0,9).filter((_,i)=>i===0||i===2));
  S.stand(q[0],q[2],FORGE[2]+Math.PI-.12,[...at(-2.9,0,6.4).filter((_,i)=>i===0||i===2),FORGE[2]+Math.PI]);S.cut(at(-1.9,1.62,3.5),at(.55,1.18,.05),{fov:40,to:at(-1.25,1.52,2.95),sec:11});await S.veil(0,.5);voice.bell(.10);await S.wait(1.3);await S.say(B,SAY.turn);
  const out=at(-7.5,5.4,-9.5),to=at(4.5,.3,17);for(let i=0;i<3;i++){if(i===1)S.cut(out,to,{fov:50,to:at(-7.9,6.6,-10.5),sec:8});hit({ring:{whole:true,reach:80,speed:17,power:1.4},volume:.9});await S.wait(1.25);}await S.wait(1.8);
  ready=0;S.cut(at(1.35,1.60,2.75),at(.5,1.42,-.1),{fov:34,to:at(1.25,1.58,2.55),sec:8});p.face(q[0],q[2]);p.see('rider');await S.wait(.5);
  await S.talk(B,SAY.greet,[SAY.doing]);await S.talk(B,SAY.answer,[SAY.who]);await S.talk(B,SAY.somebody,[SAY.why]);await S.talk(B,SAY.snow,[SAY.whyNot]);await S.talk(B,SAY.hat,[SAY.deaf]);const a=await S.talk(B,SAY.notHear,[SAY.hum,SAY.thinks]);await S.talk(B,[a?SAY.missed:SAY.under,SAY.wait],[SAY.ear]);S.endTalk();
  // he does not stop at three
  p.put(spotOf.forge[0],spotOf.forge[2],FORGE[2]);p.see(at(ANVIL.x,0,ANVIL.z+.1).filter((_,i)=>i===0||i===2));S.sky.hold(.884,9);S.cut(at(-.55,1.28,1.55),at(.58,.98,.25),{fov:34,to:at(-.30,1.20,1.35),sec:9});for(let i=0;i<5;i++){hit({quick:true,power:2});await S.wait(.74);}
  S.cut(at(-5.4,2.1,7.2),at(0,1.7,0),{fov:38,to:at(-4.6,2.4,8.0),sec:9});let more=true;const line=S.say(...SAY.hammer);(async()=>{while(more&&!S.run?.fast&&S.run){hit({quick:true,power:2});await S.wait(.78);}})().catch(()=>{});await line;more=false;
  await S.veil(1,.6);ready=0;if(ear.parent!==group)group.add(ear);const lie=at(.52,ANVIL.top+.27,.46);ear.visible=true;ear.position.copy(new T.Vector3(lie[0],smithy.y+lie[1],lie[2]));ear.rotation.set(0,FORGE[2]+1.02,0);ear.rotateX(Math.PI/2+.02);ear.translateY(-.50);smithy.iron.visible=false;smithy.hammer.visible=false;p.face(q[0],q[2]);p.see('rider');S.cut(at(-.75,1.40,2.45),at(.45,1.16,.15),{fov:37,to:at(-.55,1.36,2.25),sec:11});await S.veil(0,.7);for(const l of SAY.big)await S.say(...l);
  store.advance('bell','clink');await S.veil(1,.5);smithy.iron.visible=smithy.hammer.visible=true;carry();S.film(false);await S.veil(0,.5);
 }
 /** On the way back it hangs at the side of the horse. */
 const side=new T.Object3D();function carry(){const m=G.horse.player.mesh;if(!m||step()!=='back')return;if(side.parent!==m)m.add(side);side.position.set(-.50,1.12,-.42);side.rotation.set(-1.28,0,.10);if(ear.parent!==side){side.add(ear);ear.position.set(0,-.42,0);ear.rotation.set(0,0,0);}ear.visible=!P.onFoot||true;}

 /* ---- under the bell ---- */
 async function backScene(S){
  const p=ebbe(),q=by(-1.6,0,6.3);await S.talk(E,SAY.well,[SAY.peak]);await S.talk(E,SAY.out,[SAY.is]);await S.talk(E,SAY.answers,[SAY.put]);S.endTalk();await S.veil(1,.5);S.film(true);rings.clear();cyc=-1;pull=null;blow=null;S.sky.hold(HOUR.back,.05);
  p.put(spotOf.tower[0],spotOf.tower[2],TOWER[2]);near.tower=true;stand.visible=true;stand.add(seat(ear));ear.visible=true;S.stand(q[0],q[2],TOWER[2]+Math.PI-.1,[...by(.6,0,8.4).filter((_,i)=>i===0||i===2),TOWER[2]+Math.PI]);const b=bjorn();b?.put(spotOf.forge[0],spotOf.forge[2],FORGE[2]);near.forge=true;
  p.see(null);S.cut(by(-3.9,1.6,5.1),by(-.3,2.2,2.2),{fov:48,to:by(-3.4,1.6,4.8),sec:8});await S.veil(0,.7);await S.wait(.5);strokeOf({whole:true,volume:.95});await S.wait(1.5);
  S.cut(by(.2,12.95,1.25),by(0,14.25,-.2),{fov:66,to:by(-.5,13.05,1.3),sec:7});strokeOf({whole:true,volume:.95});await S.wait(2.4);
  S.cut(by(-9,9.5,-7.5),by(9,1,17),{fov:52,to:by(-9.5,11,-8.5),sec:9});strokeOf({whole:true,volume:.95});await S.wait(2.6);
  S.cut(by(.55,1.62,5.0),by(-.62,1.52,2.9),{fov:31,to:by(.45,1.62,4.75),sec:13});await S.wait(.4);await S.say(...SAY.rang);
  // and now from over there: seen from behind the ear, looking out
  const ears=frame(HORN),near3=at(0,0,0);p.face(HORN[0]-2.2,HORN[1]+.2);S.cut(ears(1.7,2.0,-2.5),ears(-.5,1.25,8),{fov:46,to:ears(1.5,1.95,-2.1),sec:10});for(let i=0;i<3;i++){rings.send([near3[0],near3[2]],{color:BLUE,reach:175,whole:true,power:1.5,speed:58,ear:{x:HORN[0],z:HORN[1]},heard:()=>{voice.anvil(.42);}});await S.wait(1.1);}await S.wait(1.5);
  p.see([HORN[0]+30,HORN[1]+24]);S.cut(by(.35,1.62,4.9),by(-.62,1.55,2.9),{fov:28,to:by(.25,1.62,4.6),sec:10});await S.say(E,SAY.that);p.face(q[0],q[2]);p.see('rider');
  const a=await S.talk(E,'\u2026',[SAY.evening,SAY.thanks]);if(a)await S.talk(E,SAY.thankYou,[SAY.bigSnow]);else{await S.talk(E,SAY.goodEvening,[SAY.thanks]);await S.talk(E,SAY.thankYou,[SAY.bigSnow]);}await S.talk(E,SAY.rangAll,['\u2026']);S.endTalk();
  p.see([HORN[0]+30,HORN[1]+24]);S.cut(by(.1,1.66,4.5),by(-.66,1.60,2.9),{fov:25,to:by(.05,1.66,4.3),sec:9});await S.wait(.8);for(const l of SAY.there)await S.say(...l);await S.wait(.3);
  // once more: from high up, gold runs out, and blue comes to meet it
  const mid=[(TOWER[0]+FORGE[0])/2,(TOWER[1]+FORGE[1])/2],hi=(u,h,v)=>{const d=.866,c=Math.cos(d),s=Math.sin(d);return [mid[0]+u*c+v*s,h,mid[1]-u*s+v*c,ground(...mid)];};p.face(...by(-.7,0,9).filter((_,i)=>i===0||i===2));S.cut(by(-3.6,1.7,5.0),by(-.3,2.2,2.2),{fov:44,sec:6});strokeOf({whole:true,volume:.95,power:1.6,speed:30});await S.wait(1.5);
  S.cut(hi(-62,34,-64),hi(4,0,2),{fov:50,to:hi(-66,44,-58),sec:12});await S.wait(.4);rings.send([FORGE[0],FORGE[1]],{color:BLUE,reach:130,whole:true,power:1.6,speed:30,heard:()=>voice.anvil(.5),ear:{x:mid[0],z:mid[1]}});await S.wait(1.2);await S.say(...SAY.end);await S.wait(1.6);
  const won=store.finish('bell','back');await S.veil(1,.9);show();S.film(false);await store.page('bell',won);await S.veil(0,.8);
 }

 let slow=0,dusk=false,idle=6;
 function tick(dt){
  const s=step();slow-=dt;if(slow<=0){slow=.5;places();if(s==='back'&&!S.busy)carry();}
  const dT=far(P.pos,TOWER),dF=far(P.pos,FORGE),active=s==='far'||s==='clink'||s==='back',here=active&&!S.busy&&!store.apart&&store.following==='bell'&&Math.min(dT,dF)<170;
  if(here&&dusk!==s){const n=S.sky.now;S.sky.hold(HOUR[s],Math.abs(n-HOUR[s])<.03?1:5);dusk=s;}else if(!here&&dusk&&!S.busy){dusk=false;S.sky.give();}
  if(!S.busy&&!store.apart){
   if(whole&&active&&near.tower&&Math.min(dT,dF)<178&&cyc<0)cyc=s==='clink'&&dF<40?8.2:0;
   if(s==='clink'&&dF<8.4&&Math.abs(P.speed||0)<5&&!(P.flying&&P.y>1)&&!P.onFoot)S.play('bell:clink',clinkScene);
   if(s==='done'&&cyc<0){const d=S.sky.now,key=d>.856&&d<.884?'dusk':'';if(key&&key!==evenings&&Math.min(dT,dF)<178)cyc=0;evenings=key;}
   if(s&&dF<70&&near.forge&&cyc<0){idle-=dt;if(idle<=0){idle=blows%5===4?9:.95;hit({soft:.55,power:.6});}}
  }
  cycle(dt);pulling(dt);hammering(dt);rings.tick(dt,S.run?.film?G.camera.position:P.pos,P.pos);const e=S.sky.now,night=Math.max(0,Math.min(1,Math.max((e-.79)/.07,(.20-e)/.05)));if(dF<220)smithy.tick(dt,night);if(lamp)lamp.intensity=7.5*night;harely(dt);
 }
 show();
 return {id:'bell',group,show,tick,clinkScene,backScene,smithy,rings,ear,stand,near,strokeOf,hit,
  target(s){if(s==='far'){const a=[-199,-243.5];return {x:a[0],z:a[1],r:0};}if(s==='clink')return {x:FORGE[0],z:FORGE[1]};if(s==='back'){const p=ebbe();return p&&{x:p.x,z:p.z};}return null;},
  talk(id,s){if(id===E&&s==='back'){S.play('bell:back',backScene,{film:false});return true;}if(id===B&&s==='clink'){S.play('bell:clink',clinkScene);return true;}if(id===E&&(s==='far'||s==='clink')){S.play('bell:go',async S=>{await S.talk(E,SAY.ride,[SAY.will]);S.endTalk();},{film:false});return true;}return false;},
  get state(){return {cyc:+cyc.toFixed(1),near:{...near},hare:hareAt,rings:rings.count,heard:{...heard}};},
  dispose(){thing(false,listen);rings.dispose();hare?.dispose();side.removeFromParent();group.removeFromParent();}};
}
export async function ask(S){
 await S.talk(E,SAY.ask,[SAY.what]);await S.talk(E,SAY.never,[SAY.nobody]);await S.talk(E,SAY.sanna,[SAY.must]);await S.talk(E,SAY.ride,[SAY.will]);return true;
}
export const after=async()=>{};
