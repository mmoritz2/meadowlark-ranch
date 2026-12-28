/* The gate that stays open: Barleyfold's north gate, Farmer Otto, Lotte, and somebody who walks past at night. */
import * as Art from './props.js?v=valley-tales-1';
import {GATE as SAY} from './words.mjs?v=valley-tales-1';
export const PLACE={x:223,z:-146};
const WEST=220.25,EAST=225.75,Z=-146,HINGE=EAST-.17,CLOSED=Math.PI,OPEN=Math.PI*1.5+.12,GROUP=[[215,219.72],[226.28,231]];
const FOUND={hook:[219.1,-143.9],glass:[222.9,-135.2],lantern:[225.9,-124.5]};
export async function createGate(G,S,store){
 const {T,W,P}=S,scene=G.scene,ground=W.groundH,group=new T.Group();group.name='Valley tale | the gate';group.userData.collisionIgnore=true;
 const timber=G.worldPkg.townDress.timber,tin=Art.tinMaterial(T,true),iron=Art.tinMaterial(T);
 /* ---- what stands there ---- */
 const hinge=new T.Group();hinge.position.set(HINGE,Math.max(ground(WEST,Z),ground(223,Z),ground(EAST,Z))+.03,Z);const leaf=Art.gateLeaf(T,timber);hinge.add(leaf);
 const rails=Art.sideRails(T,timber,{runs:GROUP,z:Z,ground});
 const post=ground(WEST,Z),arm=Art.arm(T,iron);arm.position.set(WEST,post,Z);
 const hung=Art.lantern(T,tin);hung.position.set(WEST+Art.ARM.x,post+Art.ARM.y-Art.LAMP_RING-.005,Z);
 const light=G.lampLight.lamp(0xffb468,0,17,1.1);light.name='Otto\u2019s lantern light';light.position.set(WEST+Art.ARM.x,post+Art.ARM.y+Art.FLAME-Art.LAMP_RING,Z);
 const halo=Art.spark(T,'#ffb060',1);halo.position.copy(light.position);halo.material.opacity=0;
 group.add(hinge,rails,arm,hung,halo);scene.add(light);
 let k=1,to=1,wall=null;                                                       // 1 is open
 const near=(x,z,a,b)=>({x1:x,z1:z,x2:a,z2:b});
 for(const [a,b] of GROUP)W.walls.push(near(a,Z,b,Z));
 function leafWall(){const a=CLOSED+(OPEN-CLOSED)*to,L=Art.LEAF.length,row=near(HINGE,Z,HINGE+Math.cos(a)*L,Z-Math.sin(a)*L),i=wall?W.walls.indexOf(wall):-1;if(i>=0)W.walls.splice(i,1);wall=row;W.walls.push(row);}
 const swing=()=>{hinge.rotation.y=CLOSED+(OPEN-CLOSED)*k;hinge.updateMatrixWorld(true);};
 /* ---- what the storm took ---- */
 const lost=new T.Group();group.add(lost);const hook=Art.bentHook(T,iron);hook.position.set(FOUND.hook[0],ground(...FOUND.hook)+.03,FOUND.hook[1]);hook.rotation.y=-Math.atan2(FOUND.glass[1]-FOUND.hook[1],FOUND.glass[0]-FOUND.hook[0]);hook.scale.setScalar(1.35);
 const glass=Art.shards(T,[222.5,-136.3],[223.5,-133.6],ground),high=Art.lantern(T,Art.tinMaterial(T,true));high.position.set(LAMP.x,ground(LAMP.x,LAMP.z)+LAMP.y,LAMP.z);high.rotation.set(.16,.5,.22);
 const glint=Art.spark(T,'#fff6dc',.5);lost.add(hook,glass,high,glint);
 const ember=Art.tinMaterial(T,true),carried=Art.lantern(T,ember),CARRY=.86;carried.scale.setScalar(CARRY);carried.visible=false;ember.lit.value=1;group.add(carried);const palm=new T.Vector3();
 /* Wick's own small lantern, in Wick's hand. */
 function inHand(w){const wick=S.person('almanac'),hand=W.npcCharacters?.get?.('almanac')?.bones?.R_Hand;if(!wick)return;if(hand){hand.updateWorldMatrix(true,false);palm.setFromMatrixPosition(hand.matrixWorld);palm.y-=.07;}else palm.set(wick.x,wick.g.position.y+.8,wick.z);
  carried.visible=true;carried.position.set(palm.x,palm.y-Art.LAMP_RING*CARRY/Art.LAMP_SIZE,palm.z);carried.rotation.set(Math.sin(w*4.2)*.07,wick.g.rotation.y,Math.sin(w*2.1)*.05);far.position.set(palm.x,palm.y+(Art.FLAME-Art.LAMP_RING)*CARRY/Art.LAMP_SIZE,palm.z);const d=G.camera.position.distanceTo(far.position);far.scale.setScalar(.34+d*.034);far.material.opacity=Math.min(1,w*1.2)*(d>12?1:.35+.65*d/12)*(.88+.12*Math.sin(w*19));}
 const far=Art.spark(T,'#ffc27a',1.15);far.visible=false;group.add(far);
 group.traverse(o=>{if(!o.isGroup&&!o.isSprite){o.updateMatrix();}});
 /* A scene lifts its curtain when everything in it can be drawn. */
 let whole=false;Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=true;});const allHere=()=>S.until(()=>whole||S.run?.fast,6);scene.add(group);swing();leafWall();
 const spot={hook:[hook.position.x,.16,hook.position.z],glass:[223.1,.2,-134.6],lantern:[LAMP.x,LAMP.y-.35,LAMP.z]};

 const at=id=>S.person(id),step=()=>store.step('gate');
 /* Who stands where between the scenes. */
 function places(){const s=step(),o=at('otto');if(!o||S.busy)return;const here=['hook','glass','lantern','hang'].includes(s);if(here&&!o.held)o.put(219.0,-141.6,.6);else if(!here&&o.held)o.release();}

 /* ---- the scenes ---- */
 async function shut(S){
  // beside the gate, looking out; the leaf comes round, and it gets dark behind it
  S.stand(221.6,-140.2,Math.PI-.12);const lotte=at('bf_lotte'),otto=at('otto');
  S.cut([216.6,1.75,-139.6],[224.2,1.0,-146.2],{fov:46,to:[217.4,1.7,-140.2],sec:7});S.sky.hold(.80,.1);await S.wait(.5);
  S.creak();to=0;await S.until(()=>k<=.001,4);k=0;swing();leafWall();S.clack();await S.wait(.9);
  S.cut([222.2,1.62,-141.9],[227.5,1.25,-170],{fov:34,to:[222.5,1.6,-142.5],sec:9});S.sky.hold(.882,4.2);
  far.visible=true;far.material.opacity=0;let t=0;const A=[236,-176],B=[227.5,-171.5];const walk=S.until(dt=>{t+=dt;const q=S.cl(t/5.2),x=S.mix(A[0],B[0],q),z=S.mix(A[1],B[1],q);far.position.set(x,ground(x,z)+1.05+Math.abs(Math.sin(t*4.2))*.05,z);far.material.opacity=Math.min(1,t*1.4)*(t>6.6?Math.max(0,1-(t-6.6)*2.2):1)*(.86+.14*Math.sin(t*21));return t>7.2||S.run?.fast;});
  await S.wait(3.4);await S.say(...SAY.light);await walk;far.visible=false;await S.wait(.4);
  await S.veil(1,.5);otto.put(219.7,-142.9,.9);S.stand(222.4,-141.2,-2.0,[224.6,-137.4,-2.5]);S.sky.hold(.908,.05);S.cut([218.6,1.72,-137.4],[221.0,1.35,-142.6],{fov:42,to:[218.9,1.7,-137.9],sec:8});await S.wait(.25);await S.veil(0,.5);
  const how=await S.talk('otto',SAY.who,[SAY.whoMe,SAY.whoLotte]);
  await S.talk('otto',how?SAY.lotteAnswer:SAY.meAnswer,[SAY.why]);
  await S.talk('otto',SAY.old,[SAY.oldAsk]);
  await S.talk('otto',SAY.sorry,[SAY.open]);S.endTalk();
  S.cut([216.6,1.75,-139.6],[224.2,1.0,-146.2],{fov:46,to:[217.4,1.7,-140.2],sec:7});S.creak();to=1;await S.until(()=>k>=.999,4);k=1;swing();leafWall();S.beep(120,70,.1,'triangle',.12);await S.wait(.6);
  await S.talk('otto',SAY.lamp,[SAY.lampAsk]);
  await S.talk('otto',SAY.dark,['\u2026']);S.endTalk();
  if(!store.advance('gate','shut'))return;
  await S.veil(1,.9);S.sky.hold(.30,.05);otto.put(219.0,-141.6,.6);S.stand(222.6,-138.6,2.5);lotte?.release?.();S.cut([212.5,2.3,-136.6],[223,1.2,-143.2],{fov:48,to:[213.5,2.1,-137.4],sec:12});await S.wait(.35);await S.veil(0,.9);
  await S.say(...SAY.morning);await S.say(...SAY.seek);
 }
 async function find(what){
  const s=spot[what];G.riding?.releaseAll?.();await S.veil(1,.25);await allHere();
  if(what==='hook'){S.stand(s[0]+.6,s[2]+2.6,Math.PI);S.cut([s[0]-.75,.75,s[2]-.62],[s[0]+.05,.06,s[2]],{fov:34,to:[s[0]-.62,.66,s[2]-.5],sec:7});}
  else if(what==='glass'){S.stand(221.0,-137.8,.6);S.cut([222.35,.62,-137.0],[222.95,.02,-135.3],{fov:38,to:[222.5,.72,-136.5],toLook:[224.2,.9,-130.5],sec:8});}
  else {S.stand(LAMP.x+LAMP.off[0],LAMP.z+LAMP.off[1],Math.atan2(-LAMP.off[0],-LAMP.off[1]));S.cut([LAMP.x+LAMP.eye[0],1.7,LAMP.z+LAMP.eye[1]],[LAMP.x,LAMP.y-.3,LAMP.z],{fov:40,to:[LAMP.x+LAMP.eye[0]*.86,1.75,LAMP.z+LAMP.eye[1]*.86],sec:7});}
  await S.wait(.15);await S.veil(0,.3);S.chime();await S.say(...SAY.found[what]);if(!store.advance('gate',what))return;
  await S.veil(1,.25);show();await S.wait(.1);S.film(false);await S.veil(0,.35);
 }
 async function hang(S){
  const lotte=at('bf_lotte'),otto=at('otto'),wick=at('almanac');await S.veil(1,.6);await allHere();S.sky.hold(.895,.05);
  otto.put(219.4,-143.4,2.2);lotte?.put(219.6,-141.8,2.4);wick?.put(229.5,-172.5,-.2);S.stand(222.9,-140.4,Math.PI+.1);await S.wait(.3);
  // the arm on the post, close; the lantern comes up from below and takes hold
  const L=light.position;S.cut([L.x+1.05,2.15,Z+1.7],[L.x-.02,2.36,Z],{fov:34,to:[L.x+.95,2.12,Z+1.5],sec:9});hung.visible=true;let t=0;lift=.62;lit=0;await S.veil(0,.6);
  await S.until(dt=>{t+=dt;const q=S.ease(S.cl(t/1.5));lift=.62*(1-q)-Math.sin(q*Math.PI)*.0;return q>=1||S.run?.fast;});lift=0;S.beep(1250,900,.05,'triangle',.07);S.beep(620,600,.12,'sine',.05,.03);sway=.22;await S.wait(.75);
  burning=true;S.beep(300,520,.25,'sine',.04);await S.wait(1.2);await S.says(SAY.night);
  // out of the wood: the light that stopped, that first evening
  far.visible=true;let w=0;const carry=S.until(dt=>{w+=dt;inHand(w);return !far.visible||S.run?.fast;});
  S.cut([221.4,1.75,-140.9],[227.5,1.35,-168],{fov:36,to:[221.9,1.72,-142.6],sec:9});const come=wick?.walk([[228,-165],[224.4,-153.5],[223.3,-147.9]],{speed:2.1,turn:.0});
  await S.wait(.8);await S.say(...SAY.come);await S.until(()=>!wick||S.run?.fast||wick.z>-155,9);
  S.cut([225.0,1.6,-142.6],[222.2,1.5,-147.6],{fov:38,to:[224.7,1.58,-142.9],sec:12});if(wick)wick.look=null;await come;wick?.face(219.6,-143.4);otto.face(223.3,-147.9);lotte?.face(223.3,-147.9);far.material.opacity=1;await S.wait(.5);
  await S.say(...SAY.wick[0]);await S.say(...SAY.wick[1]);
  S.cut([222.6,1.6,-146.6],[219.5,1.38,-143.2],{fov:36,to:[222.3,1.58,-146.3],sec:12});otto.see('almanac');await S.say(...SAY.wick[2]);
  S.cut([221.4,1.40,-144.2],[219.4,1.22,-141.9],{fov:34,to:[221.2,1.38,-143.9],sec:12});lotte?.see('almanac');await S.says(SAY.lotte);
  // and from the wood: this is what it looks like from out there
  S.cut([229.2,1.7,-163],[221.6,1.9,-146],{fov:30,to:[227.8,1.65,-159.5],sec:9});await S.wait(3.4);
  const won=store.finish('gate','hang');await S.veil(1,.9);far.visible=carried.visible=false;for(const p of [otto,lotte,wick])p?.release();S.sky.hold(.905,.05);S.stand(222.9,-140.4,Math.PI+.1);show();S.film(false);
  await store.page('gate',won);await S.veil(0,.8);
 }

 /* ---- things to use: only the one that is next ---- */
 const things={},thing=(at,x,z,reach,label,use)=>things[at]={kind:'tale-'+at,first:true,x,z,reach,label:()=>S.busy?'':label(),use:()=>{if(!S.busy)use();}};
 const offer=s=>{for(const k of Object.keys(things)){const t=things[k],i=W.things.indexOf(t);if(k===s&&i<0)W.things.push(t);else if(k!==s&&i>=0)W.things.splice(i,1);}};
 thing('shut',222.9,-143.6,4.2,()=>SAY.shut,()=>S.play('gate:shut',shut));
 thing('hook',spot.hook[0],spot.hook[2],2.9,()=>SAY.take.hook,()=>S.play('gate:hook',()=>find('hook')));
 thing('glass',spot.glass[0],spot.glass[2],3.1,()=>SAY.take.glass,()=>S.play('gate:glass',()=>find('glass')));
 thing('lantern',LAMP.x+LAMP.off[0]*.6,LAMP.z+LAMP.off[1]*.6,3.4,()=>G.onFoot?.on?SAY.take.lanternFoot:SAY.take.lantern,()=>{if(!G.onFoot?.on)S.play('gate:lantern',()=>find('lantern'));});
 thing('hang',221.4,-143.7,4.2,()=>SAY.hang,()=>S.play('gate:hang',hang));

 let lit=0,burning=false,lift=0,sway=0,clock=0;
 function show(){const s=step();offer(store.apart?'':s);lost.visible=['hook','glass','lantern'].includes(s);hook.visible=s==='hook';const q=spot[s];if(q)glint.position.set(q[0],ground(q[0],q[2])+q[1]+.06,q[2]);
  hung.visible=halo.visible=s==='done';burning=s==='done';arm.visible=s==='done'||s==='hang';if(!S.busy)lift=0;places();}
 function tick(dt){
  clock+=dt;if(k!==to){k=to>k?Math.min(to,k+dt/1.7):Math.max(to,k-dt/1.9);swing();}
  const day=S.sky.now,dark=day>.5?S.cl((day-.775)/.05):S.cl((.225-day)/.04),want=burning?dark:0;lit+=(want-lit)*(1-Math.exp(-dt*2.6));if(lit<.002)lit=0;
  if(hung.visible){tin.lit.value=lit;tin.time.value=clock;sway*=Math.exp(-dt*.7);hung.position.y=post+Art.ARM.y-Art.LAMP_RING-.005-lift;hung.rotation.set(sway*Math.sin(clock*4.1)+.012*Math.sin(clock*1.3),0,.018*Math.sin(clock*1.7+1)+sway*.5*Math.sin(clock*4.1+.6));}
  const f=.93+.05*Math.sin(clock*9.3)+.03*Math.sin(clock*23);light.intensity=hung.visible?lit*4.6*f:0;halo.visible=hung.visible&&lit>.01;halo.material.opacity=.30*lit*f;halo.scale.setScalar(1.05);
  if(S.run?.film)glint.material.opacity=0;else if(glint.visible){const q=(clock*.42)%1,b=Math.max(0,1-Math.abs(q-.5)*9),d=Math.hypot(P.pos.x-glint.position.x,P.pos.z-glint.position.z);glint.material.opacity=b*S.cl((34-d)/12);glint.scale.setScalar(.22+.34*b+Math.min(.5,d*.018));}
 }
 show();
 return {id:'gate',group,show,tick,shut,hang,find,spot,
  /** Where the sign points: a person, a place, or a wide circle to look round in. */
  target(s){if(s==='shut')return {x:222.9,z:-143.4};if(s==='hook')return {x:221.5,z:-139,r:17};if(s==='glass')return {x:224,z:-133,r:12};if(s==='lantern')return {x:225.4,z:-126.5,r:8};if(s==='hang')return {x:221.4,z:-143.4};return null;},
  /** Otto gives a hint while the lantern is being looked for. */
  talk(id,s){if(id!=='otto'||!SAY.hints[s])return false;S.play('gate:hint',async S=>{await S.talk('otto',SAY.hints[s],[SAY.hintBye]);S.endTalk();},{film:false});return true;},
  get state(){return {gate:k,to,lit,burning,shown:hung.visible,otto:at('otto')?.held||false};},
  dispose(){for(const o of [light])o.removeFromParent();group.removeFromParent();}};
}
/** The lantern in the big tree (places.mjs plants it): where it hangs, where the horse stands under it, where it is seen from. */
const LAMP={x:224.6,y:3.05,z:-126.6,off:[-.9,-1.6],eye:[-3.4,-3.2]};
/** The talk that begins it. It needs nothing of the above. */
export async function ask(S){
 let a=await S.talk('bf_lotte',SAY.ask,[SAY.askYes,SAY.askWho]);if(a===1)await S.talk('bf_lotte',SAY.wind,[SAY.askYes]);
 return true;
}
export const after=async S=>{await S.talk('bf_lotte',SAY.thanks,['\u2026']);S.endTalk();};
