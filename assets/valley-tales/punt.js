/* It floats, it sinks: Bram patches the old punt every morning, and every evening it lies on the bottom. Nel, who is nine, cannot listen to
   the two of them any longer. So it comes ashore on a rope, and in the rain it turns out what it has always been good for. */
import {MERE} from './places3.mjs?v=1';
import {buildPunt,buildPosts,createCord,HULL,FRAME} from './punt-things.js?v=light-1';
import {workshop} from './smithy.js?v=light-1';
import {plain} from './props.js?v=valley-tales-1';
import {PUNT as SAY} from './words.mjs?v=valley-tales-3';
const N='qw_nel',B='qw_bram',K='qw_teiko',HOUR={rope:.70,pull:.72,lift:.79},ROPE=5.4,NOSE=HULL.ring[2],OUT=[MERE.punt[0]-MERE.shore[0],MERE.punt[1]-MERE.shore[1]],FAR=Math.hypot(...OUT),U=[-OUT[0]/FAR,-OUT[1]/FAR],AXIS=Math.atan2(U[0],U[1]),FACE=AXIS+Math.PI/2;
export async function createPunt(G,S,store){
 const {T,W,P}=S,ground=W.groundH,group=new T.Group(),[SX,SZ]=MERE.shore,c=Math.cos(AXIS),s=Math.sin(AXIS),at=(u,v)=>[SX+u*c+v*s,SZ-u*s+v*c],step=()=>store.step('punt'),far=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z);group.name='Valley tale | the old punt';group.userData.collisionIgnore=true;
 const kit=await workshop(G),{X}=kit,boat=new T.Group(),hull=await buildPunt(G),posts=await buildPosts(G,[SX,SZ,AXIS]);boat.add(hull);boat.rotation.order='YXZ';group.add(boat,posts.root);
 const hemp=new T.MeshStandardMaterial({name:'Valley tale | hemp rope',color:'#b3935f',roughness:.95}),rope=createCord(T,{material:hemp,n:34,k:7,thick:()=>.019,name:'The rope with the good knot'}),skin=new T.MeshStandardMaterial({name:'Valley tale | eel skin',color:'#3d4433',roughness:.28,metalness:.12}),eel=createCord(T,{material:skin,n:30,k:10,thick:t=>.041*Math.min(1,.42+t*7)*Math.pow(Math.max(0,1-Math.max(0,t-.3)/.7),.62)+.003,name:'Margaret'});group.add(rope.mesh,eel.mesh);eel.mesh.visible=false;
 const crate=plain(new T.Mesh(new T.BoxGeometry(.38,.40,.38),kit.X.K.mats.aged)),prop=plain(new T.Mesh(new T.BoxGeometry(.07,1,.07),kit.X.K.mats.aged));crate.visible=prop.visible=false;group.add(crate,prop);
 const puddle=new T.Mesh(new T.CircleGeometry(1,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({name:'Valley tale | a puddle',color:'#2f3a33',roughness:.05,metalness:.1,transparent:true,opacity:.62,depthWrite:false}));puddle.renderOrder=3;puddle.visible=false;group.add(puddle);
 /* what runs off the roof */
 const DROPS=44,drip=new T.InstancedMesh(new T.CylinderGeometry(.0045,.0065,.16,5),new T.MeshStandardMaterial({name:'Valley tale | drops off the roof',color:'#cfe2e8',roughness:.1,transparent:true,opacity:.62}),DROPS),fall=Array.from({length:DROPS},(_,i)=>({a:i%2?1:-1,v:-2.3+4.6*((i*.618)%1),t:(i*.387)%1,k:1.5+.6*((i*.71)%1)}));drip.visible=false;drip.frustumCulled=false;group.add(drip);
 const lamp=G.lampLight?.lamp(0xffb467,0,12,1.5)||null;if(lamp){lamp.position.set(posts.lampAt[0],posts.y+posts.lampAt[2],posts.lampAt[1]);group.add(lamp);}
 for(const o of[boat,rope.mesh,eel.mesh,drip,puddle,crate,prop,...posts.pegs])o.traverse(m=>{m.onBeforeRender=()=>{};m.raycast=()=>{};});
 const post=[1,-1].flatMap(a=>[1,-1].map(e=>{const q=at(a*FRAME.x,e*FRAME.z);return {x:q[0],z:q[1],r:.16,height:2.7};})),seatHit=[-.9,0,.9].map(v=>{const q=at(-.48,v);return {x:q[0],z:q[1],r:.34,height:1};}),solid=(list,on)=>{const C=W.colliders;if(!C)return;for(const o of list){const i=C.indexOf(o);if(on&&i<0)C.push(o);else if(!on&&i>=0)C.splice(i,1);}};
 let whole=false;group.visible=false;G.scene.add(group);Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=group.visible=true;show();});

 /* ---- where the punt lies ---- */
 const WATER=G.quartersPkg?.willowmereArt?.landscape?.level??1.47,start=u=>[MERE.punt[0]+U[0]*u,MERE.punt[1]+U[1]*u],floor=posts.y;
 let pulled=0,look='water',raise=0,sway=0,turn=0;   // water, land, tipped, roof
 function lay(){
  const k=boat.rotation;if(look==='water'||look==='land'){const s_=look==='land'?FAR:pulled,m=start(s_),bow=start(s_+1.9),end=start(s_-1.9),yb=W.terrainH(...bow),ye=W.terrainH(...end),y=(yb+ye)/2,sunk=Math.max(0,Math.min(1,1-s_/4));boat.position.set(m[0],Math.max(y,W.terrainH(...m))+.045+.04*sunk,m[1]);k.set(-Math.atan2(yb-ye,3.8)-.035*sunk,AXIS+turn,.05*sunk+sway,'YXZ');}
  else if(look==='tipped'){const a=.86,w=HULL.wide+.06,q=at(0,0);/* one side on the grass, the other held up by a stick */const low=Math.sin(a)*w-HULL.deep*Math.cos(a)*-1;k.set(0,AXIS,Math.PI-a*-1,'YXZ');boat.position.set(q[0],floor+low-.02,q[1]);}
  else{const q=at(0,0);k.set(Math.sin(raise*9)*.012*(raise>.02&&raise<.99?1:0)+(raise<.99?-.03*raise:0),AXIS,Math.PI+sway,'YXZ');boat.position.set(q[0],floor+.05+HULL.deep+raise*(FRAME.peg+.02-.05),q[1]);}
  boat.updateMatrixWorld(true);
 }
 const ring=new T.Vector3(),hook=new T.Vector3(),ringAt=()=>{if(look==='roof'||look==='tipped')return ring.set(boat.position.x,boat.position.y+.02,boat.position.z);return ring.set(...HULL.ring).applyMatrix4(boat.matrixWorld);},hookAt=()=>hook.set(P.pos.x-Math.sin(P.heading)*.42,ground(P.pos.x,P.pos.z)+1.27,P.pos.z-Math.cos(P.heading)*.42);

 /* ---- the rope ---- */
 let on=false,slipIn=0,tied=0,lost=0,hold=0,pegs=0,pegIn=0,D0=3.9,told=0,noted=-9,hurry=0,wrong=-9,clock=0;const D=()=>D0+2.9,loose=()=>look==='roof'?at(.15,4.3):(()=>{const q=start(pulled+NOSE+ROPE-.5);return [q[0]+.15,q[1]];})();
 const say=(who,words,gap=3.6)=>{if(S.clock<noted)return false;store.note(who,words);noted=S.clock+gap;return true;};
 function ropes(){
  const s_=step(),may=whole&&(s_==='rope'||s_==='pull'||s_==='lift'||s_===''&&false);rope.mesh.visible=may&&look!=='tipped'&&look!=='land';if(!rope.mesh.visible)return;ringAt();
  const over=look==='roof',wheel=over?[posts.at(0,0)[0],floor+FRAME.top+.07,posts.at(0,0)[1]]:null,end=on?hookAt():(([x,z])=>hook.set(x,ground(x,z)+.03,z))(loose());
  const from=over?wheel:[ring.x,ring.y,ring.z],d=Math.hypot(end.x-from[0],end.z-from[2]),slack=over?0:Math.max(0,ROPE-d),sag=on?.05+slack*.42:0;
  rope.lay(t=>{if(over){if(t<.25){const q=t/.25;return [ring.x,ring.y+(wheel[1]-ring.y)*q,ring.z];}t=(t-.25)/.75;}
   const x=from[0]+(end.x-from[0])*t,z=from[2]+(end.z-from[2])*t,w=on?0:Math.sin(t*9.5)*.20*Math.sin(t*Math.PI),low=Math.max(ground(x,z),over?-99:Math.min(WATER??-99,from[1]+.02))+.022,y=from[1]+(end.y-from[1])*t;return [x+w*c,on?Math.max(low,y-sag*4*t*(1-t)):over?Math.max(low,from[1]+(end.y-from[1])*Math.min(1,t*1.6)):low+(from[1]-low)*Math.max(0,1-t/.24)**2+.02*Math.sin(t*31)**2*S.cl(t*5),z-w*s];});
 }
 const thing=(yes,o)=>{const i=W.things.indexOf(o);if(yes&&i<0)W.things.push(o);else if(!yes&&i>=0)W.things.splice(i,1);};
 const take={kind:'tale-rope',x:0,z:0,reach:2.9,first:true,label:()=>S.busy?'':on?SAY.leave:SAY.take,use(){
  if(on){off();return;}if(S.busy||slipIn>0)return;if(P.onFoot){store.note(N,SAY.foot);return;}const s_=step();on=true;told=0;hurry=hold=lost=0;G.sLeather?.();S.clack?.();
  if(look==='roof'){const q=posts.at(0,0);D0=S.cl(Math.hypot(hookAt().x-q[0],hook.z-q[1]),3.1,6);pegs=0;}else if(s_==='rope')store.advance('punt','rope');}};
 const off=(why='')=>{if(!on)return;on=false;if(why){slipIn=2.6;tied++;noted=0;say(N,why,2.4);}};
 /* a horse that pulls goes slowly, whatever is asked of it */
 G.on('ride',r=>{if(!on||S.busy)return;r.noJump=true;const asks=r.target||0;hookAt();if(look==='roof'){const q=posts.at(0,0),d=Math.hypot(hook.x-q[0],hook.z-q[1]);hurry=0;r.gait='walk';r.target=S.cl(asks,-1,pegs||raise>.985?.55:1.0);if(d>D()-.02&&asks>0&&outward(q))r.target=0;return;}
  ringAt();const slack=ROPE-Math.hypot(hook.x-ring.x,hook.z-ring.z);hurry=asks>11&&slack<.5?hurry+1/60:0;r.target=Math.min(asks,(pulled<.9?.62:1.45)+Math.max(0,slack)*1.5);if(r.target<2.6)r.gait='walk';});
 /* whoever pulls wants to see what comes out of the water behind the horse */
 const calm=!!G.save.fresh()?.a11y?.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;let back=0,zoom=1,stirs=0,mine=true;
 function watch(dt){const O=G.followCam?.state;if(!O||calm)return;if(O.drag)mine=false;if(!on)mine=true;stirs=on&&Math.abs(P.speed||0)>.08&&(look==='roof'?raise>.02:pulled>.1)?1.6:Math.max(0,stirs-dt);const want=on&&mine&&!S.busy&&(stirs>0||look==='roof'&&raise>.9)?-2.15:0;if(!back)zoom=O.zoom||1;if(!want&&back>-.03){if(back){O.yaw=back=0;O.zoom=zoom;}return;}back+=(want-back)*(1-Math.exp(-dt*(want?1.3:2.4)));if(mine&&!S.busy){O.yaw=back;O.zoom=zoom*(1-.13*back);}}
 const outward=q=>Math.sin(P.heading)*(P.pos.x-q[0])+Math.cos(P.heading)*(P.pos.z-q[1])>0;
 const pin=(x,z,d,most)=>{const k=most/d,dx=hook.x-x,dz=hook.z-z;P.pos.x+=dx*(k-1);P.pos.z+=dz*(k-1);};
 function pulls(dt){
  if(P.onFoot||P.flying&&P.y>1||store.apart){off();return;}ringAt();hookAt();
  let d=Math.hypot(hook.x-ring.x,hook.z-ring.z);if(hurry>.35){hurry=0;G.sHoof?.();off(SAY.fast);return;}
  if(d>ROPE){const go=((hook.x-ring.x)*U[0]+(hook.z-ring.z)*U[1])/d,side=((hook.x-ring.x)*U[1]-(hook.z-ring.z)*U[0])/d;
   if(go>.3){pulled=Math.min(FAR,pulled+Math.min((d-ROPE)/go,dt*1.7));turn+=(S.cl(-side*.34,-.16,.16)-turn)*(1-Math.exp(-dt*2));sway=.012*Math.sin(clock*7.5)*Math.min(1,Math.abs(P.speed));lay();ringAt();if((clock*1.9|0)!==((clock-dt)*1.9|0))S.creak?.();}
   else if(S.clock>wrong){wrong=S.clock+7;noted=0;say(N,SAY.wrong,3.5);}
   d=Math.hypot(hook.x-ring.x,hook.z-ring.z);if(d>ROPE+.02)pin(ring.x,ring.z,d,ROPE);}
  const n=[[.15,0],[FAR*.42,1],[FAR*.74,2]][told];if(n&&pulled>n[0]&&say(N,SAY.pulls[n[1]],3.2))told++;
  if(pulled>=FAR-.02){on=false;S.play('punt:out',outScene);}
 }
 function lifts(dt){
  if(P.onFoot||P.flying&&P.y>1||store.apart){off();raise=pegs=0;peg();lay();return;}const q=posts.at(0,0);hookAt();let d=Math.hypot(hook.x-q[0],hook.z-q[1]);if(d>D()+.02){pin(q[0],q[1],d,D());d=D();}
  const to=S.cl((d-D0)/(D()-D0)),was=raise;raise+=S.cl(to-raise,-dt*.9,dt*.42);if(raise!==was){lay();if(Math.abs(raise-was)>dt*.02&&(clock*1.7|0)!==((clock-dt)*1.7|0))S.creak?.();}
  const n=[[.10,0],[.52,1]][told];if(n&&raise>n[0]&&say(N,SAY.lifts[n[1]],3))told++;
  if(raise>.985&&Math.abs(P.speed||0)<.12){if(!hold){hold=1;noted=0;say(N,SAY.hold,2.0);pegIn=1.7;}pegIn-=dt;if(pegIn<=0&&pegs<4){pegIn=pegs===2?1.5:1.05;pegs++;peg();G.petVoice&&0;S.clack?.();noted=0;say(N,SAY.pegs[pegs-1],1);if(pegs===4)pegIn=1.5;}else if(pegs===4&&pegIn<=0){on=false;S.play('punt:roof',roofScene);}}
  else if(hold&&raise<.95){hold=0;const any=pegs>0;pegs=0;peg();if(any){noted=0;say(N,SAY.slip,3);}}
 }
 const peg=()=>posts.pegs.forEach((m,i)=>m.visible=i<pegs||step()==='done');

 /* ---- who is where ---- */
 const spots={};function stay(id,q,h,seat=false){const p=S.person(id);if(!p||S.busy)return;const key=q?q.join()+seat:'';if(spots[id]===key)return;const near=Math.min(far(p.x,p.z),q?far(...q):1e9);if(near<34&&spots[id]!==undefined)return;spots[id]=key;if(q){p.put(q[0],q[1],h);if(seat)p.seat(true,true);}else p.release();}
 const to=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]),NEL=at(3.0,-.6),SEATS=[at(-.40,.70),at(-.40,-.02),at(-.40,-.74)];
 const evening=()=>{const d=S.sky.now;return d>.80&&d<.945;};
 function places(){const s_=step(),sit=s_==='done'&&evening();stay(N,s_==='rope'||s_==='pull'?NEL:s_==='lift'?at(2.5,1.2):sit?SEATS[1]:null,s_==='lift'?to(at(2.5,1.2),at(0,0)):sit?FACE:to(NEL,start(3)),sit);stay(B,s_==='lift'?at(2.6,-.7):sit?SEATS[0]:null,s_==='lift'?to(at(2.6,-.7),at(0,0)):FACE,sit);stay(K,s_==='lift'?at(2.3,-2.3):sit?SEATS[2]:null,s_==='lift'?to(at(2.3,-2.3),at(0,0)):FACE,sit);}
 const bench={kind:'tale-bench',x:0,z:0,reach:1.5,label:()=>S.busy?'':SAY.bench,use(){const q=[SEATS[0],SEATS[2],SEATS[1]].find(a=>![N,B,K].some(i=>{const p=S.person(i);return p&&Math.hypot(p.x-a[0],p.z-a[1])<.5;}));if(G.onFoot.sitting)return G.onFoot.standUp();if(!q||!P.onFoot)return false;return G.onFoot.sit({x:q[0],z:q[1],h:FACE,seat:posts.y+FRAME.bench-ground(...q),floor:ground(...q),back:true,view:2.6});}};
 function show(){
  const s_=step(),done=s_==='done',roof=s_==='lift'||done;if(!S.busy&&!on){if(!roof){if(look!=='water'){look='water';pulled=0;}}else{look='roof';raise=done?1:0;pegs=done?4:0;}lay();}
  posts.root.visible=roof;posts.home.visible=done;posts.frame.visible=roof;solid(post,roof);solid(seatHit,done);peg();crate.visible=prop.visible=eel.mesh.visible=false;puddle.visible=s_==='lift'&&!done;if(puddle.visible)wet(1);thing(whole&&done&&!store.apart,bench);if(!S.busy)places();
 }
 function wet(k){const q=at(.35,-.5);puddle.position.set(q[0],ground(...q)+.045,q[1]);puddle.rotation.y=AXIS;puddle.scale.set(1.5*k,1,2.3*k);}

 /* ---- out of the water ---- */
 const cam=(u,h,v)=>{const q=at(u,v);return [q[0],h,q[1],floor];},PATH=[[.66,.62,-1.45],[.98,.58,-1.60],[1.22,.22,-1.85],[1.42,.05,-2.30],[1.30,.045,-3.1],[.75,.04,-3.9],[.35,.0,-4.9],[.1,-.35,-6.1]];
 const trail=new T.CatmullRomCurve3(PATH.map(([u,h,v])=>{const q=at(u,v);return new T.Vector3(q[0],h>.3?floor+h:Math.max(ground(...q)+h,h<0?-99:(WATER??-99)+h-.05),q[1]);}));
 const crawl=(k,w=1)=>{const L=trail.getLength(),p=new T.Vector3(),d=new T.Vector3();eel.lay(t=>{const q=S.cl((k*(L+1.05)-t*1.05)/L);trail.getPointAt(q,p);trail.getTangentAt(q,d);const a=.055*w*Math.sin(t*10+k*34)*Math.min(1,t*3+.25);return [p.x+d.z*a,p.y,p.z-d.x*a];});};
 async function outScene(S){
  const n=S.person(N),b=S.person(B),k=S.person(K);await S.veil(1,.35);S.sky.hold(.775,.05);G.weather?.hold?.('grey',60);look='land';pulled=FAR;turn=sway=0;lay();puddle.visible=true;wet(.25);const q=at(2.9,5.0);S.stand(q[0],q[1],to(q,at(0,0)),[...at(4.6,6.0),to(at(4.6,6),at(0,0))]);rope.mesh.visible=false;
  n.put(...at(-1.40,-1.25),FACE);n.see(at(0,0));b.put(...at(-.9,8.6),AXIS+Math.PI);k.put(...at(-.2,9.6),AXIS+Math.PI);for(const i of[N,B,K])spots[i]='x';
  S.cut(cam(4.1,1.55,-2.9),cam(-.5,.72,-.5),{fov:44,to:cam(3.8,1.5,-2.3),sec:10});await S.veil(0,.6);let t=0;const grows=S.until(dt=>{t+=dt;wet(.25+.75*S.ease(S.cl(t/5)));return t>5;}).catch(()=>{});await S.wait(.5);await S.say(...SAY.out);
  eel.mesh.visible=true;crawl(0);S.cut(cam(2.9,.95,-3.5),cam(.8,.36,-1.75),{fov:38,sec:12,to:cam(2.9,.9,-4.1),toLook:cam(.9,.12,-3.0)});let e=0;const goes=S.until(dt=>{e+=dt;const a=e<1.2?.16*S.ease(e/1.2):e<2.6?.16:.16+.84*S.ease(S.cl((e-2.6)/5.2));crawl(a,e<2.6?.5:1);return e>7.9;}).catch(()=>{});
  const came=Promise.all([b.walk([at(-1.55,4.2),at(-1.50,.15)],{speed:2.0,turn:FACE}),k.walk([at(-1.6,5.2),at(-1.55,1.45)],{speed:1.95,turn:FACE})]);await S.say(...SAY.eel);await goes;eel.mesh.visible=false;await came;await grows;
  S.cut(cam(2.7,1.62,.6),cam(-1.4,1.18,.35),{fov:40,to:cam(2.3,1.6,.6),sec:18});k.see(at(.3,-4.5));await S.wait(.3);await S.say(...SAY.margaret);k.see(B);b.see(at(0,0));for(const l of SAY.mine)await S.say(...l);
  S.cut(cam(.9,1.55,2.5),cam(-1.45,1.45,.55),{fov:40,to:cam(.7,1.55,2.2),sec:14});b.see(K);k.see(B);for(const l of SAY.patches)await S.say(...l);b.see(at(2,-3));k.see(at(3,2));n.see(B);
  S.cut(cam(9.6,2.3,.8),cam(-.6,.9,.1),{fov:30,to:cam(8.9,2.2,.7),sec:14});await S.wait(1.6);await S.say(...SAY.quiet);await S.wait(1.5);G.weather?.hold?.('shower',150);await S.wait(1.2);S.cut(cam(3.0,1.5,-.9),cam(-1.4,1.25,.2),{fov:44,to:cam(2.7,1.5,-.7),sec:12});for(const l of SAY.rain)await S.say(...l);
  /* somebody has turned it over */
  await S.veil(1,.6);look='tipped';lay();crate.visible=prop.visible=true;{const a=at(.10,-.25);crate.position.set(a[0],ground(...a)+.20,a[1]);crate.rotation.y=AXIS+.2;const o=new T.Vector3(),p=at(0,1.35);void p;const e=boat.localToWorld(o.set(HULL.wide+.06,HULL.deep,1.45)),f=boat.localToWorld(new T.Vector3(-HULL.wide-.06,HULL.deep,1.45)),hi=e.y>f.y?e:f,y=ground(hi.x,hi.z);prop.position.set(hi.x,(hi.y+y)/2,hi.z);prop.scale.y=Math.max(.2,hi.y-y);}
  n.put(...at(.10,-.25),FACE);n.seat(true,true);n.see('rider');b.put(...at(1.75,2.2),to(at(1.75,2.2),at(.1,-.2)));k.put(...at(1.55,-2.5),to(at(1.55,-2.5),at(.1,-.2)));b.see(N);k.see(N);S.cut(cam(4.3,1.25,.9),cam(-.1,.72,-.2),{fov:42,to:cam(3.9,1.2,.7),sec:14});await S.veil(0,.6);await S.wait(.6);await S.say(...SAY.under);
  S.cut(cam(3.3,1.5,-.6),cam(1.6,1.45,2.2),{fov:42,sec:8});b.see(K);k.see(B);await S.say(...SAY.above[0]);S.cut(cam(3.6,1.5,1.0),cam(1.5,1.4,-2.5),{fov:42,sec:8});await S.say(...SAY.above[1]);S.cut(cam(3.3,1.5,-.6),cam(1.6,1.45,2.2),{fov:42,sec:8});await S.say(...SAY.above[2]);
  S.cut(cam(2.6,1.15,-.1),cam(.05,.95,-.25),{fov:38,sec:12});n.see('rider');await S.talk(N,SAY.higher,[SAY.one]);S.endTalk();await S.veil(1,.6);store.advance('punt','pull');n.seat(false,true);crate.visible=prop.visible=false;look='roof';raise=pegs=0;lay();
  n.put(...at(2.5,1.2),to(at(2.5,1.2),at(0,0)));b.put(...at(2.6,-.7),to(at(2.6,-.7),at(0,0)));k.put(...at(2.3,-2.3),to(at(2.3,-2.3),at(0,0)));for(const i of[n,b,k])i.see('rider');spots[N]=at(2.5,1.2).join()+false;spots[B]=at(2.6,-.7).join()+false;spots[K]=at(2.3,-2.3).join()+false;const r=at(.4,6.6);S.stand(r[0],r[1],AXIS+Math.PI,[...at(3.2,8.4),AXIS+Math.PI]);tied=0;on=false;S.sky.hold(HOUR.lift,.05);S.film(false);G.followCam?.reset?.();show();posts.root.visible=posts.frame.visible=true;await S.veil(0,.6);
 }
 /* ---- with the wrong side up ---- */
 async function roofScene(S){
  const n=S.person(N),b=S.person(B),k=S.person(K);await S.veil(1,.6);S.sky.hold(.878,.05);G.weather?.hold?.('shower',90);look='roof';raise=1;pegs=4;lay();posts.home.visible=true;puddle.visible=false;rope.mesh.visible=false;const q=at(1.3,3.7);S.stand(q[0],q[1],AXIS+Math.PI*1.18,[...at(3.1,5.2),AXIS+Math.PI]);
  [[b,0],[n,1],[k,2]].forEach(([p,i])=>{p.put(...SEATS[i],FACE);p.seat(true,true);});b.see(K);k.see(B);n.see('rider');S.cut(cam(4.4,1.45,-1.9),cam(-.2,1.28,0),{fov:46,to:cam(4.0,1.45,-1.6),sec:16});await S.veil(0,.8);await S.wait(1.0);await S.say(...SAY.roof[0]);await S.say(...SAY.roof[1]);
  S.cut(cam(2.3,1.42,.35),cam(-.5,1.12,0),{fov:46,to:cam(2.1,1.4,.3),sec:14});await S.say(...SAY.roof[2]);await S.say(...SAY.roof[3]);S.cut(cam(1.75,1.28,-.02),cam(-.42,1.10,-.02),{fov:32,sec:8});n.see([P.pos.x,P.pos.z]);await S.wait(.3);await S.say(...SAY.every);
  S.cut(cam(7.6,1.9,4.2),cam(-.2,1.25,-.2),{fov:38,to:cam(9.6,2.6,5.2),sec:18});await S.wait(1.0);await S.say(...SAY.end);await S.wait(1.6);
  const won=store.finish('punt','lift');await S.veil(1,.8);for(const [i,a]of[[B,0],[N,1],[K,2]])spots[i]=SEATS[a].join()+true;show();S.film(false);await store.page('punt',won);await S.veil(0,.8);
 }

 let slow=0,held=false;const m4=new T.Matrix4(),q4=new T.Quaternion(),v3=new T.Vector3(),one=new T.Vector3(1,1,1);
 function tick(dt){
  clock+=dt;const s_=step(),d=far(SX,SZ);slow-=dt;if(slow<=0){slow=.5;if(!S.busy)places();}
  const here=s_&&s_!=='done'&&!S.busy&&!store.apart&&store.following==='punt'&&d<85;if(here&&held!==s_){S.sky.hold(HOUR[s_],6);if(s_==='lift')G.weather?.hold?.('shower',240);held=s_;}else if(!here&&held&&!S.busy){held=false;S.sky.give();}
  if(slipIn>0){slipIn-=dt;if(slipIn<=0){noted=0;say(N,SAY.again,3);}}
  if(on&&!S.busy){if(look==='roof')lifts(dt);else pulls(dt);}else if(!on&&!S.busy&&look==='roof'&&s_==='lift'&&raise>0){raise=Math.max(0,raise-dt*.5);pegs=hold=0;peg();lay();}
  const may=whole&&!S.busy&&!store.apart&&slipIn<=0&&(s_==='rope'||s_==='pull'||s_==='lift');thing(may,take);if(may){const q=on?[P.pos.x,P.pos.z]:loose();take.x=q[0];take.z=q[1];}
  if(s_==='done'){const q=at(.35,0),f=P.onFoot&&!S.busy;bench.x=f?q[0]:1e6;bench.z=f?q[1]:1e6;}
  if(d<160){ropes();watch(dt);document.body.classList.toggle('vt-rope',on);}const e=S.sky.now,night=S.cl(Math.max((e-.80)/.06,(.20-e)/.05));if(d<200)X.night(night);if(lamp)lamp.intensity=posts.home.visible?8.5*night:0;
  /* rain runs off the edge */
  const rain=G.weather?.now?.rain||0,drips=look==='roof'&&raise>.5&&rain>.12&&d<60;drip.visible=drips;if(drips){fall.forEach((f,i)=>{f.t+=dt*f.k*.62;if(f.t>1)f.t%=1;const h=FRAME.peg*raise*(1-f.t*f.t),p=at(f.a*(HULL.wide+.07),f.v);v3.set(p[0],floor+h,p[1]);one.set(1,i/DROPS<rain*1.3?1:0,1);m4.compose(v3,q4,one);drip.setMatrixAt(i,m4);});drip.instanceMatrix.needsUpdate=true;}
 }
 show();
 return {id:'punt',group,show,tick,outScene,roofScene,boat,posts,at,
  target(s_){if((s_==='pull'&&on))return {x:at(0,NOSE+ROPE+.6)[0],z:at(0,NOSE+ROPE+.6)[1]};if(s_==='lift'&&on){const q=at(0,D()+.4);return {x:q[0],z:q[1]};}const q=loose();return {x:q[0],z:q[1]};},
  talk(id,s_){if(id===N&&(s_==='rope'||s_==='pull')){S.play('punt:go',async S=>{await S.talk(N,SAY.knot[1],[SAY.quick]);S.endTalk();},{film:false});return true;}return false;},
  get state(){return {whole,look,pulled:+pulled.toFixed(1),on,raise:+raise.toFixed(2),pegs,tied,slipIn:+slipIn.toFixed(1),rope:loose().map(v=>+v.toFixed(1))};},
  dispose(){off();document.body.classList.remove('vt-rope');thing(false,take);thing(false,bench);solid(post,false);solid(seatHit,false);group.removeFromParent();}};
}
export async function ask(S){
 await S.talk(N,SAY.ask,[SAY.who]);await S.talk(N,SAY.two,[SAY.right]);await S.talk(N,SAY.both,[SAY.now]);await S.talk(N,SAY.land,[SAY.horse]);await S.talk(N,SAY.knot,[SAY.quick]);return true;
}
export const after=async()=>{};
