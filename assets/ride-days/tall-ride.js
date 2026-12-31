/* The Tall Post: nine parcels stand behind the saddle, nine people of the valley wait for them. The tower leans when the
   horse turns, starts and stops; whatever slides off lies in the grass until somebody rides over it. No clock that
   ends anything, and nobody is cross about a parcel that is lost. */
import * as R from './tall-post.mjs?v=1';
import {START,LOGS,WORDS,THANKS,NONE,HOMECOMING,legsOf,along} from './rounds.mjs?v=2';
import {createTowerArt} from './tower.js?v=mill-run-1';
import {createUI,esc} from './ui.js?v=steady-now-1';
import {clears} from '../race-cuts.mjs?v=1';
const hyp=Math.hypot,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export async function createTallRide({G,onDone,onCard,random=Math.random}){
 const T=G.THREE,W=G.world,P=G.horse.player,ground=W.groundH,warm=g=>G.programWarmup?.soon?.(g,6000,{files:true});
 const art=await createTowerArt({THREE:T,scene:G.scene,ground,warm}),ui=createUI({G,onStop:()=>stop(),onCard});
 let S=null,clock=0;
 /* ---- what lies on the way: arrows on the ground, the ring to slow down in, trunks, leaves in the wind ---- */
 const floor=new T.Group();floor.name='The tall post, the way';floor.userData.collisionIgnore=true;
 const shape=new T.Shape([[-.62,-.34],[0,.30],[.62,-.34],[.62,.10],[0,.74],[-.62,.10]].map(q=>new T.Vector2(...q))),flat=new T.ShapeGeometry(shape);flat.rotateX(-Math.PI/2);flat.scale(1,1,-1);
 const cream=new T.MeshBasicMaterial({color:0xfff0c4,transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});cream.name='Tall post arrows';
 const arrows=new T.InstancedMesh(flat,cream,8),ring=new T.Mesh(new T.RingGeometry(R.REACH-.16,R.REACH,72),cream.clone());ring.geometry.rotateX(-Math.PI/2);ring.material.name='Tall post ring';ring.material.opacity=.5;
 const leafMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,side:T.DoubleSide});leafMat.name='Tall post leaves';const leafG=new T.CircleGeometry(.075,6);leafG.scale(1,.55,1);const leaves=new T.InstancedMesh(leafG,leafMat,34);
 for(let i=0;i<34;i++)leaves.setColorAt(i,new T.Color(['#7f8c3a','#a8742c','#c39a3f','#5f7a35'][i%4]));
 for(const o of [arrows,ring,leaves]){o.frustumCulled=false;o.raycast=()=>{};o.visible=false;o.userData.collisionIgnore=true;o.name='Tall post '+(o===arrows?'arrows':o===ring?'ring':'leaves');floor.add(o);}
 arrows.renderOrder=2;ring.renderOrder=2;for(const o of [arrows,ring,leaves])o.visible=true;await warm(floor);for(const o of [arrows,ring,leaves])o.visible=false;G.scene.add(floor);
 const m4=new T.Matrix4(),q1=new T.Quaternion(),q2=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3(),one=new T.Vector3(1,1,1),Y=new T.Vector3(0,1,0),e1=new T.Euler();
 const lay=(o,i,x,z,yaw,size=1)=>{const d=.5,nx=ground(x-d,z)-ground(x+d,z),nz=ground(x,z-d)-ground(x,z+d);v2.set(nx,2*d,nz).normalize();q1.setFromUnitVectors(Y,v2);q1.multiply(q2.setFromAxisAngle(Y,yaw));m4.compose(v1.set(x,ground(x,z)+.055,z),q1,v2.set(size,1,size));o.setMatrixAt(i,m4);};
 const gust=Array.from({length:34},(_,i)=>({x:0,y:0,z:0,a:i*1.7,s:.7+(i*7%10)/14}));

 /* ---- people ---- */
 const person=id=>W.npcList?.find(n=>n.def?.id===id),where=id=>{const p=person(id)?.g?.position;return p?[p.x,p.z]:null;},called=id=>(person(id)?.def?.name||id).replace(/ the .*$/,'');
 const hush=on=>{if(!S)return;for(const l of S.legs){const p=person(l.who);if(p){if(on){l.was=p.quiet;p.quiet=true;}else if(l.was===undefined)delete p.quiet;else p.quiet=l.was;}}};
 const talk=(id,words,sec)=>{const p=person(id);if(p)ui.say({get x(){return p.g.position.x;},get y(){return ground(p.g.position.x,p.g.position.z)+2.12;},get z(){return p.g.position.z;}},called(id),words,sec);};
 /* Wren stands behind the low fence of the yard: his arms are a little longer */
 const reach=l=>l?.who==='wren'?6.8:R.REACH;
 const pick=(list,n)=>list[(n||0)%list.length];
 /* ---- sounds ---- */
 const thud=()=>{G.beep?.(170,80,.12,'triangle',.10);},hop=i=>G.beep?.(330+i*42,420+i*42,.07,'triangle',.06),cluck=loud=>{const v=loud?.07:.035,b=G.beep;if(!b)return;b(620,470,.06,'triangle',v);b(600,460,.06,'triangle',v,.17);b(640,900,.09,'triangle',v*1.1,.36);b(900,560,.16,'triangle',v,.45);};
 let noise=null;function whoosh(){const A=G.audio,ac=A?.ctx?.(),vol=A?.muted?.()?0:A?.vol?.()??1;if(!ac||!vol||ac.state!=='running')return;try{if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.94+(Math.random()*2-1)*.06;d[i]=l*6;}}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;s.loop=true;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime(900,t+1.5);f.frequency.linearRampToValueAtTime(300,t+3);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.30*vol,t+1.5);g.gain.linearRampToValueAtTime(.0001,t+3.1);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t);s.stop(t+3.2);}catch(e){}}

 /* ---- a round ---- */
 const rig=()=>G.horse.RIG?.();
 function start({mode='calm',back=false,turn=0}={}){
  drop();const r=rig(),kit=G.boutique?.wearKit?.();if(!r?.skin||!r.profile?.akhalBody||!kit?.frame)return 'The board for the parcels does not fit this one. Take a horse from your stable.';
  G.riding?.releaseAll?.();P.pos.set(START.x,0,START.z);P.heading=START.heading;P.speed=0;P.y=0;P.vy=0;P.stam=1;P.boostT=0;G.followCam?.reset?.();
  const legs=legsOf(back,where),n=legs.length,list=R.PARCELS.map((p,i)=>({...p,for:legs[n-1-i].who}));
  S={phase:'wait',mode,back,turn,legs,t:0,given:[],seen:new Set(),h:P.heading,v:0,om:0,acc:0,push:{bounce:.05},rig:r,skin:r.skin,wait:.35,up:0,windy:{t:0,at:6+random()*4,phase:'',dir:0,sign:0},cl:9,fell:0,been:0,air:0,list,tip:0};
  G.riding?.lock?.('tall-post',true);hush(true);ui.riding(true);logs();
  /* the nine lie beside the horse, and go up one after the other */
  const c=Math.cos(P.heading),s=Math.sin(P.heading);list.forEach((p,i)=>{const o=art.byId(p.id),a=-1.7-(i%3)*.62,b=-1.75+Math.floor(i/3)*.60;o.for=p.for;art.place(o,P.pos.x+c*a+s*b,P.pos.z-s*a+c*b,P.heading+o.yaw);});
  return '';
 }
 function mounted(){let F=null;try{F=G.boutique.wearKit().frame(S.rig);}catch(e){return false;}if(!art.mount(F))return false;S.bags=G.mastery?.LOOKS?.get(S.rig)?.on?.get('accbags')?.made?.handles||[];for(const m of S.bags)m.visible=false;return true;}   // her own bags wait at Wren's while the board is on
 function logs(){const make=G.courseFences?.();S.logs=[];if(!make?.litter)return;LOGS.forEach((l,i)=>{const g=make.litter(i%2?'bole':'trunk');g.position.set(l.x,ground(l.x,l.z),l.z);g.rotation.y=l.rotY;g.name='Tall post log';g.visible=false;G.scene.add(g);const o={...l,g,side:0};S.logs.push(o);Promise.resolve(warm(g)).then(()=>{g.visible=true;});});}
 const aboard=()=>art.tower.list,loose=()=>art.parcels.filter(o=>o.lost&&o.state!=='flying');
 const legFor=id=>S.legs.find(l=>l.who===id);
 /** where to now: the first person whose parcel is still up there; else a parcel in the grass; else home */
 function goal(){
  const up=new Set(aboard().map(o=>o.for)),leg=S.legs.find(l=>up.has(l.who));if(leg)return {leg,x:leg.x,z:leg.z};
  const l=loose();if(l.length){const o=l.reduce((a,b)=>hyp(a.at.x-P.pos.x,a.at.z-P.pos.z)<=hyp(b.at.x-P.pos.x,b.at.z-P.pos.z)?a:b);return {parcel:o,x:o.at.x,z:o.at.z};}
  const w=legFor('wren');return {leg:w,home:true,x:w.x,z:w.z};
 }
 function hand(leg){
  const got=art.take(leg.who);if(!got.length)return false;const dx=P.pos.x-leg.x,dz=P.pos.z-leg.z,l=hyp(dx,dz)||1,a=Math.atan2(dx/l,dz/l)+.55;
  got.forEach((o,i)=>{const x=leg.x+Math.sin(a+i*.5)*.95,z=leg.z+Math.cos(a+i*.5)*.95;o.lost=false;art.fly(o,new T.Vector3(x,ground(x,z),z),{sec:.85,high:1.0,yaw:a+.3,after:()=>{thud();if(o.hen)cluck(true);}});S.given.push(o.id);talk(leg.who,pick(THANKS[o.id],S.turn+S.given.length),4.2);});
  leg.done=true;G.sChime?.();if(leg.who==='wren')finish();return true;
 }
 function dropped(o){o.lost=true;o.since=0;S.fell++;S.acc*=.5;thud();if(o.hen)cluck(true);if(!S.toldLost){S.toldLost=true;ui.note('Never mind! '+WORDS.fetch+' and it hops back up.',{sec:4.5});}}
 function people(dt){
  const slow=Math.abs(P.speed)<R.SLOW,up=new Set(aboard().map(o=>o.for));
  S.legs.forEach((l,i)=>{if(i>=S.been&&i<S.been+3&&i<S.legs.length-1&&hyp(P.pos.x-l.x,P.pos.z-l.z)<R.REACH+3)S.been=i+1;});   // how far round the way one has come, with or without the parcel
  for(const l of S.legs){const d=hyp(P.pos.x-l.x,P.pos.z-l.z);if(d>reach(l))continue;
   if(up.has(l.who)){if(l.who==='wren'&&up.size>1)continue;if(slow)hand(l);}
   else if(!l.done&&!l.told&&l.who!=='wren'&&slow){l.told=true;talk(l.who,pick(NONE,S.turn+S.fell),3.6);}}
  for(const o of loose()){if(o.state!=='lying')continue;o.since+=dt;if(o.since>.7&&hyp(P.pos.x-o.at.x,P.pos.z-o.at.z)<R.FIND&&Math.abs(P.speed)<R.FIND_SLOW&&!P.onFoot){o.since=0;G.beep?.(420,760,.14,'triangle',.08);art.fly(o,null,{sec:.7,high:1.25,after:()=>{o.lost=false;hop(aboard().length);}});}}
 }
 /* ---- the horse moves the tower ---- */
 function sway(dt){
  const v=P.speed||0,k=1-Math.exp(-dt*9);S.om+=(wrap(P.heading-S.h)/dt-S.om)*k;S.h=P.heading;S.acc+=((v-S.v)/dt-S.acc)*(1-Math.exp(-dt*5));S.v=v;
  const p=S.push,ease=S.mode==='calm'?.85:1;p.side=-R.turning(v,S.om)*ease;p.along=R.pulling(S.acc)*ease;p.bounce=R.bounce(v);
  /* in the air and down again */
  const up=(P.y||0)>.12;if(up)S.air=Math.max(S.air,P.y);else if(S.air){const j=S.over||{clean:.72};art.tower.jolt((random()<.5?-1:1)*R.landing(j.clean).x,R.landing(j.clean).z);S.air=0;S.over=null;}
  for(const l of S.logs){const lx=P.pos.x-l.x,lz=P.pos.z-l.z,sn=Math.sin(l.rotY),cs=Math.cos(l.rotY),side=lx*cs-lz*sn,ahead=lx*sn+lz*cs,now=ahead>0?1:-1;
   if(l.side&&now!==l.side&&Math.abs(side)<1.6&&Math.abs(ahead)<1.5){const age=S.rig.heroJumpAge,jump=G.xp?.effStats?.(G.horse.ridden())?.jump||3,ok=(age!=null?clears(age,jump):(P.y||0)>.42);if(ok){S.over={clean:1};S.hops=(S.hops||0)+1;G.sChime?.();}else{thud();P.speed*=.5;const q=R.landing(.15);art.tower.jolt((random()<.5?-1:1)*q.x,q.z);S.over={clean:.3};}}
   l.side=now;}
  if(S.mode==='windy')wind(dt,p);
 }
 function wind(dt,p){
  const w=S.windy;w.t+=dt;if(!w.phase){leaves.visible=false;const g=S.goal,far=g?hyp(g.x-P.pos.x,g.z-P.pos.z):99;if(w.t>w.at&&Math.abs(P.speed)>2.4&&far>14&&aboard().length){w.phase='tell';w.t=0;w.dir=P.heading+(random()<.5?1:-1)*(Math.PI/2+(random()-.5)*.5);const left=wrap(w.dir-P.heading)<0;w.sign=left?-1:1;whoosh();ui.note('A gust from the '+(left?'left':'right')+'! Slow down to a walk.',{sec:3.3,wind:true,left});gust.forEach(l=>{l.x=(random()-.5)*16;l.y=.3+random()*3.2;l.z=(random()-.5)*16;});}return;}
  const sx=Math.sin(w.dir),sz=Math.cos(w.dir);leaves.visible=true;gust.forEach((l,i)=>{const f=(w.phase==='tell'?6:11)*l.s;l.x+=sx*f*dt;l.z+=sz*f*dt;l.y+=Math.sin(clock*4+l.a)*dt*.9;const m=16;l.x=((l.x+m/2)%m+m)%m-m/2;l.z=((l.z+m/2)%m+m)%m-m/2;const x=P.pos.x+l.x,z=P.pos.z+l.z;e1.set(clock*7*l.s+l.a,l.a+clock*2,clock*5+l.a);m4.compose(v1.set(x,ground(x,z)+clamp(l.y,.15,3.6),z),q1.setFromEuler(e1),one);leaves.setMatrixAt(i,m4);});leaves.instanceMatrix.needsUpdate=true;
  if(w.phase==='tell'){if(w.t>1.7){w.phase='blow';w.t=0;}return;}
  const k=Math.sin(clamp(w.t/1.6,0,1)*Math.PI),f=7.6*k*R.gust(P.speed),rel=w.dir-P.heading;p.side+=w.sign*f;p.along+=Math.cos(rel)*f*.35;if(w.t>1.6){w.phase='';w.t=0;w.at=8+random()*7;}
 }
 /* ---- the way ---- */
 let route=null,fences=null;
 const turnOf=(ax,az,bx,bz,cx,cz)=>(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
 function shut(ax,az,bx,bz){fences||=(W.walls||[]).filter(w=>Math.max(Math.abs(w.x1),Math.abs(w.x2))<75&&Math.max(Math.abs(w.z1),Math.abs(w.z2))<60);
  for(const w of fences)if(turnOf(ax,az,bx,bz,w.x1,w.z1)*turnOf(ax,az,bx,bz,w.x2,w.z2)<0&&turnOf(w.x1,w.z1,w.x2,w.z2,ax,az)*turnOf(w.x1,w.z1,w.x2,w.z2,bx,bz)<0)return true;return false;}
 function guide(){
  const g=S.goal=goal(),d=hyp(g.x-P.pos.x,g.z-P.pos.z);let x=g.x,z=g.z,far=d;
  if(g.leg&&(d>13||shut(P.pos.x,P.pos.z,g.x,g.z))){const to=S.legs.indexOf(g.leg),from=Math.min(S.been,to);if(route?.to!==to||route.from!==from)route={to,from,way:S.legs.slice(from,to+1).flatMap((l,i)=>i?l.way.slice(1):l.way)};const a=along(route.way,P.pos.x,P.pos.z,9,shut);if(a.left>8){[x,z]=a.to;far=a.left+a.off;}S.at=a;}else S.at=null;
  const turn=wrap(Math.atan2(x-P.pos.x,z-P.pos.z)-P.heading),L=loose(),near=L.length?L.reduce((a,b)=>hyp(a.at.x-P.pos.x,a.at.z-P.pos.z)<=hyp(b.at.x-P.pos.x,b.at.z-P.pos.z)?a:b):null,thing=g.leg&&aboard().find(o=>o.for===g.leg.who);
  ui.sign({name:g.parcel?WORDS.lying(L.length):g.home&&!thing?WORDS.home:called(g.leg.who)+' · '+Math.round(far)+' m',how:g.parcel?WORDS.fetch+' · '+Math.round(far)+' m':d<reach(g.leg)+3&&Math.abs(P.speed)>R.SLOW?WORDS.slow:thing?thing.title:Math.round(far)+' m',here:d<reach(g.leg),turn,
   lost:near&&!g.parcel?{text:(L.length===1?'1 in the grass':L.length+' in the grass')+' · '+Math.round(hyp(near.at.x-P.pos.x,near.at.z-P.pos.z))+' m',turn:wrap(Math.atan2(near.at.x-P.pos.x,near.at.z-P.pos.z)-P.heading)}:null});
  const show=S.at&&S.at.left>9;arrows.visible=!!show;if(show){const a=S.at,s0=Math.ceil((a.at+5)/5.5)*5.5;for(let i=0;i<8;i++){const s=s0+i*5.5,q=a.point(s),k=s>a.length-4?0:clamp((s-a.at-4)/3,0,1)*clamp((a.at+46-s)/10,0,1);lay(arrows,i,q[0],q[1],q[2],k>.02?.55+.45*k:0);}arrows.instanceMatrix.needsUpdate=true;}
  ring.visible=d<42;if(ring.visible){const r=(g.parcel?R.FIND:reach(g.leg))/R.REACH;lay2(ring,g.x,g.z,r);ring.material.opacity=d<reach(g.leg)?.75:.34+.12*Math.sin(clock*3);}
 }
 function lay2(o,x,z,s){const p=o.geometry.attributes.position,B=o.userData.flat||=p.array.slice();if(o.userData.at===x+'|'+z+'|'+s)return;o.userData.at=x+'|'+z+'|'+s;for(let i=0;i<p.count;i++)p.setY(i,ground(x+B[i*3]*s,z+B[i*3+2]*s)+.06);p.needsUpdate=true;o.position.set(x,0,z);o.scale.set(s,1,s);}
 /* ---- the end of a round ---- */
 function finish(partial=false){
  if(!S||S.phase==='over')return;const n=S.given.length;S.phase='over';S.wait=partial?.1:2.3;arrows.visible=ring.visible=leaves.visible=false;ui.sign(null);
  if(!partial)setTimeout(()=>{if(S?.phase==='over')talk('wren',HOMECOMING[0](n),5);},900);if(n>=R.COUNT)G.sGem?.();
  const windy=S.mode==='windy',extra=windy?Math.floor(n/3):0;S.result={mode:S.mode,back:S.back,given:n,time:S.t,stars:R.stars(n),stamps:R.stamps(n)+extra,hops:S.hops||0,fell:S.fell};S.result.paid=onDone?.(S.result)||{};
 }
 /** the cross: whoever has brought something gets the card, whoever has not simply rides on */
 function stop(){if(!S)return false;if(S.phase==='ride'&&S.given.length){finish(true);return true;}drop();G.toast?.('The post waits for you at Wren\u2019s.');return true;}
 function drop(){if(!S)return;hush(false);G.riding?.lock?.('tall-post',false);for(const l of S.logs||[])l.g.removeFromParent();for(const m of S.bags||[])m.visible=true;S=null;route=null;art.unmount();for(const o of art.parcels)o.lost=false;arrows.visible=ring.visible=leaves.visible=false;ui.clear();}
 /* ---- every frame ---- */
 function tick(dt){
  clock+=dt;ui.tick(dt);if(!S||!(dt>0))return;const r=rig();if(r!==S.rig||r.skin!==S.skin||P.flying){drop();return;}
  if(S.phase==='wait'){if((S.wait-=dt)>0)return;if(!mounted()){drop();G.toast?.('The board for the parcels does not fit this one. Take a horse from your stable.');return;}S.phase='load';S.wait=.2;ui.note(WORDS.loading,{sec:2.8});return;}
  if(S.phase==='load'){S.wait-=dt;if(S.wait<=0&&S.up<S.list.length){const p=S.list[S.up++],o=art.byId(p.id);art.fly(o,null,{sec:.55,high:.7+S.up*.05,after:()=>hop(S?S.up:0)});S.wait=.25;}
   if(aboard().length===S.list.length){S.phase='ride';S.h=P.heading;S.v=P.speed;G.riding?.lock?.('tall-post',false);ui.note(WORDS.ride,{sec:5});}return;}
  if(S.phase==='over'){if(!ui.carded&&(S.wait-=dt)<=0&&!S.carded){S.carded=true;G.riding?.lock?.('tall-post',true);onCard?.('show',S.result);}return;}
  if(!G.input?.blocked?.())S.t+=dt;if(P.onFoot){S.push={bounce:.05};S.h=P.heading;S.v=0;}else sway(dt);
  people(dt);if(S?.phase!=='ride')return;guide();const l=art.tower.lean().k/R.LEAN;ui.tower(dt,aboard(),art.tower.joints,l);if(l>.55&&(S.tip-=dt)<=0&&clock>3){S.tip=S.tips>1?40:14;S.tips=(S.tips||0)+1;ui.note(S.windy.phase?WORDS.windTip:WORDS.tip,{sec:3,wind:!!S.windy.phase});}
  if(aboard().some(o=>o.id==='crate')&&(S.cl-=dt)<=0){S.cl=11+random()*14;cluck(false);}
 }
 function draw(dt){if(!S)return;const f=art.tick(dt,{push:S.phase==='ride'?S.push:S.phase==='wait'?null:{bounce:.05},speed:P.speed||0,heading:P.heading});if(f)dropped(f);}
 /** on a calm day the horse slows down by itself in front of somebody who waits */
 function ride(o){if(!S)return;if(S.phase!=='ride')return;if(S.mode==='calm'&&S.goal?.leg&&aboard().length){const d=hyp(S.goal.x-P.pos.x,S.goal.z-P.pos.z);if(d<16)o.target=Math.min(o.target,Math.max(2.1,2.1+(d-reach(S.goal.leg)+.6)*.58));}}
 return {start,stop,drop,tick,draw,ride,ui,art,get on(){return !!S;},get push(){return S?.push;},get windSide(){return S?.windy.phase?S.windy.sign:0;},get state(){return S&&{phase:S.phase,mode:S.mode,back:S.back,t:S.t,given:[...S.given],aboard:aboard().map(o=>o.id),lying:loose().map(o=>o.id),fell:S.fell,goal:S.goal&&(S.goal.parcel?'parcel':S.goal.leg.who),aim:S.at?.to||(S.goal&&[S.goal.x,S.goal.z]),lean:art.tower.lean().k,wind:S.windy.phase,hops:S.hops||0,result:S.result||null};}};
}
