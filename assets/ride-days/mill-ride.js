/* The Mill Run: a roped track with seven things that swing, turn, roll and splash, and three silk ribbons on the saddle.
   Whatever one bumps into takes a ribbon; one of them may be fetched back. Nobody falls off, and the ride always ends at home. */
import * as R from './mill-run.mjs?v=1';
import {measure,WORDS,ROPE,START_AT,TRACK,SLOTS,SPARE_AT,SPARE_SIDE,GATE} from './mill-course.mjs?v=1';
import {thing,alleyGeometry,ropeGeometry,poleGeometry,makeAhead} from './mill-things.js?v=1';
import {loadParcels} from './parcels.js?v=mill-run-1';
import {createUI} from './ui.js?v=steady-now-1';
import {createSaddleRibbons} from '../saddle-ribbons.mjs?v=2';
import {clears} from '../race-cuts.mjs?v=1';
const COL=['#c0392f','#e2a52c','#3f8a94'],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),TAU=Math.PI*2;
export async function createMillRide({G,onDone,onCard,random=Math.random}){
 const T=G.THREE,W=G.world,P=G.horse.player,ground=W.groundH,warm=g=>Promise.resolve(G.programWarmup?.soon?.(g,6000,{files:true})),mat=await loadParcels(T),kit=G.boutique?.kit;await makeAhead(T);
 const ui=createUI({G,onStop:()=>stop(),onCard}),ribbons=kit&&createSaddleRibbons({THREE:T,scene:G.scene,kit});
 const mesh=(geo,name)=>{const m=new T.Mesh(geo,mat);m.name='Mill run | '+name;m.castShadow=m.receiveShadow=true;m.raycast=()=>{};m.userData.collisionIgnore=true;return m;};
 let S=null,clock=0,lastOrder='';
 /* ---- water: drops that fall, and a thin veil under each bucket ---- */
 const veilMap=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<150;i++){const px=8+rnd()*48,py=rnd()*256,l=30+rnd()*110,w=.6+rnd()*2.4,edge=1-Math.abs(px-32)/27;const g=x.createLinearGradient(0,py,0,py+l),a=(.10+.42*rnd())*Math.max(.1,edge);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.3,'rgba(255,255,255,'+a+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;for(const o of [-256,0,256])x.fillRect(px,py+o,w,l);}const t=new T.CanvasTexture(c);t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t;})();
 const veilMat=new T.MeshStandardMaterial({name:'Mill run | falling water',color:0xe6f3f8,map:veilMap,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.12,metalness:0}),dropMat=new T.MeshStandardMaterial({name:'Mill run | drops',color:0xe3f1f7,transparent:true,opacity:.62,roughness:.08,metalness:0,depthWrite:false});
 const drops=new T.InstancedMesh(new T.SphereGeometry(.022,6,5),dropMat,110),D=Array.from({length:110},()=>({life:0,p:new T.Vector3(),v:new T.Vector3(),s:1}));drops.frustumCulled=false;drops.raycast=()=>{};drops.name='Mill run | drops';let dropAt=0;
 const m4=new T.Matrix4(),q1=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3(),Y=new T.Vector3(0,1,0);
 function spray(x,y,z,n,{up=1.5,out=1.4,vx=0,vz=0}={}){for(let i=0;i<n;i++){const d=D[dropAt++%D.length],a=random()*TAU,k=random();d.life=.9;d.s=.6+random()*1.2;d.p.set(x+(random()-.5)*.3,y,z+(random()-.5)*.3);d.v.set(vx+Math.cos(a)*out*k,up*(.4+random()*.8),vz+Math.sin(a)*out*k);}}
 function rain(dt){let any=false;D.forEach((d,i)=>{if(d.life>0){d.life-=dt;d.v.y-=9.8*dt;d.p.addScaledVector(d.v,dt);const g=ground(d.p.x,d.p.z);if(d.p.y<g+.02)d.life=0;any=true;}const k=d.life>0?d.s:0,l=k?1+Math.min(2.6,d.v.length()*.28):0;v2.copy(d.v);if(v2.lengthSq()<1e-6)v2.copy(Y);q1.setFromUnitVectors(Y,v2.normalize());m4.compose(d.p,q1,v1.set(k,k*l,k));drops.setMatrixAt(i,m4);});drops.instanceMatrix.needsUpdate=true;drops.visible=any;}
 /* ---- sounds ---- */
 let noise=null;function burst(from,to,sec,vol,{q=.8,type='bandpass'}={}){const A=G.audio,ac=A?.ctx?.(),v=A?.muted?.()?0:A?.vol?.()??1;if(!ac||!v||ac.state!=='running')return;try{if(!noise){noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;s.loop=true;s.loopStart=Math.random()*.4;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+sec);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*v,t+Math.min(.03,sec*.2));g.gain.exponentialRampToValueAtTime(.0001,t+sec);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t);s.stop(t+sec+.05);}catch(e){}}
 const SOUND={sacks(){G.beep?.(150,60,.16,'sine',.16);burst(900,300,.35,.10);},arms(){G.beep?.(210,120,.12,'triangle',.10);burst(500,220,.18,.08);},sail(){burst(420,1500,.35,.12);G.beep?.(240,150,.10,'triangle',.07);},barrel(){G.beep?.(120,70,.22,'triangle',.14);burst(260,120,.4,.14,{type:'lowpass'});},splash(){burst(2600,700,.75,.16,{q:.5});},alley(){G.beep?.(160,90,.12,'sine',.10);burst(800,300,.3,.09);},hop(){burst(1800,600,.3,.10);G.beep?.(170,90,.10,'triangle',.08);}};

 /* ---- the track ---- */
 function build(order,back,turn){
  const way=measure(back?[...TRACK].reverse():TRACK),L=way.length,group=new T.Group();group.name='The mill run';group.userData.collisionIgnore=true;const things=[],walls=[];
  const slots=back?SLOTS.map(s=>L-s).reverse():SLOTS;
  order.forEach((kind,i)=>{const s0=slots[i]-(kind==='alley'?R.ALLEY.long/2:0),a=way.at(slots[i]),o={kind,i,s:s0,long:kind==='alley'?R.ALLEY.long:0,yaw:a.yaw,t:random()*20,phase:0,pace:1,turn:(i+turn)%2?1:-1,bend:(i+turn)%2?1:-1,rate:1,shove:0},p=way.at(s0),g=o.g=new T.Group();o.x=kind==='alley'?a.x-Math.sin(a.yaw)*R.ALLEY.long/2:p.x;o.z=kind==='alley'?a.z-Math.cos(a.yaw)*R.ALLEY.long/2:p.z;
   g.position.set(o.x,ground(o.x,o.z),o.z);g.rotation.y=o.yaw;
   const w=(lx,lz)=>[o.x+lx*Math.cos(o.yaw)+lz*Math.sin(o.yaw),o.z-lx*Math.sin(o.yaw)+lz*Math.cos(o.yaw)],wall=(x1,z1,x2,z2)=>{const a=w(x1,z1),b=w(x2,z2);walls.push({x1:a[0],z1:a[1],x2:b[0],z2:b[1],millRun:true});};o.world=w;
   if(kind==='barrel'||kind==='alley'||kind==='hop'||kind==='arms'){/* lies on the ground as the ground lies */const mid=o.long/2,h=(x,z)=>ground(...w(x,z)),px=(h(2.4,mid)-h(-2.4,mid))/4.8,e=o.long?o.long/2:.8,pz=(h(0,mid+e)-h(0,mid-e))/(2*e);g.rotation.set(-Math.atan(pz),o.yaw,Math.atan(px),'YXZ');g.position.y=h(0,mid)-pz*mid;}
   else g.position.y=Math.min(ground(...w(2.7,0)),ground(...w(-2.7,0)),ground(o.x,o.z)+.05);
   const put=(k,x=0,y=0,z=0)=>{const m=mesh(typeof k==='string'?thing(T,k):k,typeof k==='string'?k:kind);m.position.set(x,y,z);g.add(m);return m;};
   if(kind==='sacks'){put('frame');o.parts=[put('hung',R.SACK.at,R.SACK.beam),put('hung',-R.SACK.at,R.SACK.beam)];o.parts[1].rotation.y=2.4;}
   else if(kind==='arms'){put('post');o.parts=[put('arms')];}
   else if(kind==='sail'){put('mill');put('sacks3');put('stack');o.parts=[put('sails',R.SAIL.x,R.SAIL.y)];wall(1.65,-.25,1.65,2.7);wall(ROPE,-1.6,1.65,-.25);wall(1.65,2.7,ROPE,3.4);wall(-1.42,-.35,-1.42,.35);wall(-ROPE,-1.5,-1.42,-.35);wall(-1.42,.35,-ROPE,1.5);}
   else if(kind==='barrel'){put('ramps');o.parts=[put('barrel')];}
   else if(kind==='splash'){put('beam3');o.parts=[-1.5,0,1.5].map(x=>put('bucket',x,R.SPLASH.y));o.veils=[-1.5,0,1.5].map(x=>{const v=new T.Mesh(veilGeo(),veilMat.clone());v.material.map=veilMap.clone();v.name='Mill run | falling water';v.position.set(x,R.SPLASH.y-.12,.12);v.visible=false;v.raycast=()=>{};v.renderOrder=3;g.add(v);return v;});}
   else if(kind==='alley'){put(alleyGeometry(T,o.bend));for(const e of [-1,1])for(let z=0;z<R.ALLEY.long;z+=1.2){const b=Math.min(R.ALLEY.long,z+1.2),k=R.ALLEY.half+.42;wall(R.line(o,z)+e*k,z,R.line(o,b)+e*k,b);}for(const e of [-1,1]){wall(e*ROPE,-1.3,R.line(o,0)+e*(R.ALLEY.half+.42),0);wall(R.line(o,R.ALLEY.long)+e*(R.ALLEY.half+.42),R.ALLEY.long,e*ROPE,R.ALLEY.long+1.3);}}
   else put('bales');
   group.add(g);things.push(o);});
  /* ropes on both sides; where the barrel rolls out they are open */
  const gaps=things.filter(o=>o.kind==='barrel').map(o=>o.s),sides=[];for(const e of [-1,1]){let run=[];for(let s=0;s<=L+.01;s+=3){if(gaps.some(q=>Math.abs(q-s)<1.1)){if(run.length>1)sides.push(run);run=[];continue;}const p=way.at(Math.min(L,s),e*ROPE);run.push([p.x,ground(p.x,p.z),p.z]);}if(run.length>1)sides.push(run);
   for(let s=0;s<L;s+=3){const a=way.at(s,e*ROPE),b=way.at(Math.min(L,s+3),e*ROPE);walls.push({x1:a.x,z1:a.z,x2:b.x,z2:b.z,millRun:true});}}
  const rope=mesh(ropeGeometry(T,sides),'ropes');rope.userData.own=true;group.add(rope);
  for(const s of [START_AT+3.2,L-GATE]){const p=way.at(s),m=mesh(thing(T,'gate'),'gate');m.position.set(p.x,Math.min(...[-2.8,2.8].map(e=>{const q=way.at(s,e);return ground(q.x,q.z);})),p.z);m.rotation.y=p.yaw;group.add(m);}
  {const s=back?L-SPARE_AT:SPARE_AT,e=back?-SPARE_SIDE:SPARE_SIDE,p=way.at(s,e*(ROPE-.25)),pole=mesh(poleGeometry(T),'pole');pole.position.set(p.x,ground(p.x,p.z),p.z);pole.rotation.y=p.yaw+(e>0?Math.PI:0);group.add(pole);
   if(kit){const b=new T.Mesh(kit.bow({tails:1.5,width:.24,loops:.46}),kit.satin(COL[0]));b.name='Mill run | the spare ribbon';b.castShadow=true;b.scale.setScalar(.62);const q=way.at(s,e*(ROPE-.81));b.position.set(q.x,ground(q.x,q.z)+2.30,q.z);b.rotation.y=p.yaw+Math.PI;b.raycast=()=>{};group.add(b);group.userData.spare={m:b,s,x:q.x,z:q.z,y:b.position.y,yaw:b.rotation.y};}}
  group.add(drops);group.traverse(o=>{if(o.isMesh)o.frustumCulled=o.frustumCulled!==false;});
  return {way,L,group,things,walls,end:L-GATE};
 }
 let veil=null;const veilGeo=()=>{if(veil)return veil;const g=new T.PlaneGeometry(.40,3.1,3,12);g.translate(0,-1.55,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=-p.getY(i);p.setZ(i,.28*Math.sqrt(y/3.1)+.05*Math.cos(p.getX(i)*7));p.setX(i,p.getX(i)*(1+.35*y/3.1));}g.computeVertexNormals();return veil=g;};

 /* ---- room for the track: what a child has built there steps aside, and the two riders of the pasture take a shorter way round ---- */
 const ROUND=[[31.5,25.4],[-31.5,25.6]];
 function makeRoom(way){
  const Y=G.ranchSys,solid=W.solidWorld,cat=G.tables?.DECOR_CAT||{},away=[],riders=[],close=(x,z,r)=>{const q=way.near(x,z);return q.s>-4&&q.s<way.length+4&&Math.abs(q.side)<ROPE+r;};
  for(const o of Y?.decorObjs||[])if(o.g?.visible&&close(o.g.position.x,o.g.position.z,1.2+(o.coll?.r||.5))){const flat=!!cat[o.d.t]?.flat;o.g.visible=false;if(!flat)solid?.unregister?.(o.g);const i=o.coll?W.colliders.indexOf(o.coll):-1;if(i>=0)W.colliders.splice(i,1);away.push({o,flat,i});}
  for(const v of W.visitors||[]){riders.push({v,WAY:v.WAY});v.WAY=v.WAY.map((p,i)=>i<2?ROUND[i]:p);if(close(v.pos.x,v.pos.z,2.4)){v.wi=2;v.pos.x=ROUND[1][0];v.pos.z=ROUND[1][1];}}
  if(away.length)G.toast?.('Your own things on the track step aside. They come back after the ride.');
  return ()=>{for(const r of riders)r.v.WAY=r.WAY;for(const a of away){if(!Y.decorObjs.includes(a.o))continue;a.o.g.visible=true;if(!a.flat)solid?.register?.(a.o.g,{primitives:true});if(a.i>=0&&!W.colliders.includes(a.o.coll))W.colliders.push(a.o.coll);}};
 }
 /* ---- a ride ---- */
 const rig=()=>G.horse.RIG?.();
 function start({mode='slow',back=false,turn=0}={}){
  drop();const r=rig(),wear=G.boutique?.wearKit?.();if(!r?.skin||!r.profile?.akhalBody||!wear?.frame||!ribbons)return 'The ribbons cannot be tied to this one. Take a horse from your stable.';
  G.riding?.releaseAll?.();const order=R.order(random,lastOrder);lastOrder=order.join();const C=build(order,back,turn),p=C.way.at(START_AT);
  P.pos.set(p.x,0,p.z);P.heading=p.yaw;P.speed=0;P.y=0;P.vy=0;P.stam=1;P.boostT=0;G.followCam?.reset?.();
  S={phase:'wait',mode,back,order,...C,t:0,next:0,rib:R.createRibbons(),rig:r,skin:r.skin,s:START_AT,side:0,told:new Set(),bumps:[],hops:0,ready:false,wait:.4,fallen:[]};for(const o of S.things){o.pace=mode==='quick'?1.32:1;}
  S.tidy=makeRoom(C.way);{const w=C.way.at(C.end-2.5,-(ROPE+1.9));S.home={x:w.x,z:w.z};}W.walls.push(...C.walls);G.riding?.lock?.('mill-run',true);ui.riding(true);C.group.visible=false;G.scene.add(C.group);move(0);drops.visible=true;
  const now=S;warm(C.group).catch(()=>{}).then(()=>{if(S===now){C.group.visible=true;S.ready=true;}});return '';
 }
 function tie(n){const r=S?.rig;ribbons.untie();if(!r||!n)return;let F=null;try{F=G.boutique.wearKit().frame(r);}catch(e){return;}const h=G.horse.ridden(),full=!!h?.acc?.bags;ribbons.tie(F,COL.slice(0,n).map((col,i)=>({col,len:h?.wings?.34:.50+.05*i,w:.023})),full?{z:-.66,lift:.03}:{});}
 /** one ribbon comes off and flutters into the grass */
 function loose(i){const g=new T.PlaneGeometry(.046,.52,1,14),m=new T.Mesh(g,kit.satin(COL[i]));m.castShadow=true;m.raycast=()=>{};m.name='Mill run | a ribbon in the wind';const h=P.heading;m.position.set(P.pos.x-Math.sin(h)*.6,ground(P.pos.x,P.pos.z)+1.62,P.pos.z-Math.cos(h)*.6);S.group.add(m);S.fallen.push({m,g,B:g.attributes.position.array.slice(),t:0,a:random()*9,v:new T.Vector3(Math.sin(h)*P.speed*.25+Math.cos(h)*(random()-.5)*2.4,2.3,Math.cos(h)*P.speed*.25-Math.sin(h)*(random()-.5)*2.4)});}
 function flutter(dt){for(const f of S.fallen){if(f.done)continue;f.t+=dt;const p=f.m.position;f.v.y+=(-1.5-f.v.y)*(1-Math.exp(-dt*2.2));f.v.x*=1-dt*.9;f.v.z*=1-dt*.9;p.addScaledVector(f.v,dt);p.x+=Math.sin(f.t*5+f.a)*dt*.7;p.z+=Math.cos(f.t*4.1+f.a)*dt*.7;const g=ground(p.x,p.z),lies=p.y<g+.05,A=f.g.attributes.position,w=lies?.012:.10;for(let i=0;i<A.count;i++){const y=f.B[i*3+1];A.setXYZ(i,f.B[i*3]+Math.sin(y*9+f.t*7)*w*.5,y*.94,Math.sin(y*13-f.t*9+f.a)*w);}A.needsUpdate=true;f.g.computeVertexNormals();if(lies){p.y=g+.035;f.m.rotation.set(-Math.PI/2,0,f.a);f.done=true;}else f.m.rotation.set(Math.sin(f.t*3+f.a)*.8,f.a+f.t*2.2,Math.sin(f.t*4.3)*.9);}}
 const here=o=>{const dx=P.pos.x-o.x,dz=P.pos.z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw);return {x:dx*c-dz*s,z:dx*s+dz*c};};
 const pick=l=>l[Math.floor(random()*l.length)];
 function bump(o,at){
  const was=S.rib.n,took=S.rib.bump();if(took===false)return;S.bumps.push(o.kind);SOUND[o.kind]?.();P.speed*=o.kind==='splash'?.7:o.kind==='hop'?.55:.42;P.boostT=0;o.rate=o.kind==='barrel'||o.kind==='splash'?1:.12;o.shove=1;o.dir=Math.sign(at.x)||1;
  const gy=ground(P.pos.x,P.pos.z),h=P.heading,fx=P.pos.x+Math.sin(h)*.6,fz=P.pos.z+Math.cos(h)*.6;
  if(o.kind==='sacks'||o.kind==='alley')for(let i=0;i<13;i++)W.puffDust?.(fx+(random()-.5)*1.3,gy+.5+random()*1.4,fz+(random()-.5)*1.3,{size:1.5+random()*1.4,opacity:.72,snow:true});
  else if(o.kind==='splash')spray(P.pos.x,gy+1.7,P.pos.z,46,{up:2.4,out:2.2});
  else for(let i=0;i<7;i++)W.puffDust?.(fx+(random()-.5),gy+.2+random()*.5,fz+(random()-.5),{size:1+random(),opacity:.5});
  if(took){loose(was-1);tie(S.rib.n);}ui.note(pick(WORDS.bump[o.kind])+(took?' '+WORDS.lost[Math.min(2,R.RIBBONS-was)]:''),{sec:2.8});G.run?.('rideDayBump','mill',o.kind);
 }
 /* everything that moves; dt 0 only puts it in its place */
 function move(dt){
  for(const o of S.things){const m0=R.MOVES[o.kind];if(!m0)continue;o.rate+=(1-o.rate)*(1-Math.exp(-dt*1.3));o.shove*=Math.exp(-dt*1.6);o.t+=dt*o.pace*o.rate;const m=o.m=m0(o.t,{...o,pace:1});
   if(o.kind==='sacks'){const L=R.SACK.beam-R.SACK.y;m.x.forEach((x,i)=>{const px=i?-R.SACK.at:R.SACK.at,j=o.shove*Math.sin(clock*7+i)*.16;o.parts[i].rotation.set(o.shove*Math.sin(clock*5.2+i*2)*.30,i?2.4:0,0,'ZXY');o.parts[i].rotation.z=Math.asin(clamp((x-px)/L+j,-.9,.9));});}
   else if(o.kind==='arms'){o.parts[0].rotation.y=-m.a;o.parts[0].position.y=o.shove*Math.sin(clock*30)*.012;}
   else if(o.kind==='sail')o.parts[0].rotation.z=m.a;
   else if(o.kind==='barrel'){o.parts[0].position.set(m.x,R.BARREL.r*.94+.06+m.y,0);o.parts[0].rotation.z=m.roll;}
   else if(o.kind==='splash'){o.parts.forEach((b,i)=>{b.rotation.x=-m.tip*2.25+(m.near?Math.sin(clock*22+i)*.05:0)*(1-m.tip);});
    const pour=m.on&&m.tip>.5,d=Math.hypot(P.pos.x-o.x,P.pos.z-o.z);if(pour!==o.pour&&dt){o.pour=pour;if(pour&&d<45)burst(3200,900,.9,.10*clamp(1-d/45,0,1),{q:.4});}o.flow=clamp((o.flow||0)+dt*(pour?5:-3.4),0,1);o.veils.forEach((v,i)=>{v.visible=o.flow>.02;v.material.opacity=o.flow*.9;v.material.map.offset.y+=dt*1.9;v.scale.y=pour?clamp(m.u*3.0/.42,.05,1):1;});
    if(pour&&d<40&&(o.drip=(o.drip||0)-dt)<=0){o.drip=.05;const [x,z]=o.world((Math.floor(random()*3)-1)*1.5+(random()-.5)*.4,.35+random()*.2);spray(x,ground(x,z)+.06,z,3,{up:1.7,out:1.0});}}}
 }
 const signs=()=>{const o=S.things[S.next],end=S.end;ui.ribbons(S.rib.n);if(!o){const f=S.way.at(end);ui.sign({name:WORDS.home,how:Math.max(0,Math.round(end-S.s))+' m',here:false,turn:wrap(Math.atan2(f.x-P.pos.x,f.z-P.pos.z)-P.heading)});return;}
  const d=Math.max(0,o.s-S.s),a=S.way.at(Math.min(S.s+Math.min(8,Math.max(3,d)),o.s+o.long));ui.sign({name:WORDS.names[o.kind],how:d<16?WORDS.how[o.kind]:Math.round(d)+' m',here:false,turn:wrap(Math.atan2(a.x-P.pos.x,a.z-P.pos.z)-P.heading)});};
 function finish(partial=false){if(!S||S.phase==='over')return;S.phase='over';S.wait=partial?.1:1.6;ui.sign(null);const n=S.rib.n;if(!partial){G.sChime?.();if(n>=R.RIBBONS)G.sGem?.();}
  S.result={game:'mill',mode:S.mode,back:S.back,ribbons:n,bumps:[...S.bumps],time:S.t,stars:partial?0:R.stars(n),stamps:partial?0:R.stamps(n)+(S.mode==='quick'?2:0),home:!partial};S.result.paid=partial?{}:onDone?.(S.result)||{};}
 function stop(){if(!S)return false;drop();G.toast?.(WORDS.wait);return true;}
 function drop(){if(!S)return;const c=S;S=null;c.tidy?.();G.riding?.lock?.('mill-run',false);for(let i=W.walls.length-1;i>=0;i--)if(W.walls[i].millRun)W.walls.splice(i,1);ribbons.untie();for(const f of c.fallen)f.g.dispose();c.group.removeFromParent();c.group.remove(drops);c.group.traverse(o=>{if(o.userData.own)o.geometry.dispose();if(o.name==='Mill run | falling water'){o.material.map.dispose();o.material.dispose();}});for(const d of D)d.life=0;ui.clear();}
 function tick(dt){
  clock+=dt;ui.tick(dt);if(!S||!(dt>0))return;const r=rig();if(r!==S.rig||r.skin!==S.skin||P.flying){drop();return;}
  if(S.phase==='wait'){S.wait-=dt;if(S.wait>0||!S.ready)return;S.phase='ride';tie(3);G.riding?.lock?.('mill-run',false);ui.note(WORDS.start,{sec:4});return;}
  move(dt);flutter(dt);rain(dt);S.rib.tick(dt);
  if(S.phase==='over'){if(!ui.carded&&(S.wait-=dt)<=0&&!S.carded){S.carded=true;G.riding?.lock?.('mill-run',true);onCard?.('show',S.result);}return;}
  if(!G.input?.blocked?.()&&(S.t>0||Math.abs(P.speed)>.6))S.t+=dt;
  if(P.onFoot){signs();return;}
  const q=S.way.near(P.pos.x,P.pos.z,S.s);S.s=q.s;S.side=q.side;
  const o=S.things[S.next];
  if(o){const at=here(o),far=o.s-S.s;if(far<17&&!S.told.has(o.kind)){S.told.add(o.kind);}
   const jump=P.y||0,age=S.rig.heroJumpAge,air=age!=null&&age<1.3,good=age!=null&&clears(age,G.xp?.effStats?.(G.horse.ridden())?.jump||3);
   if(o.kind==='hop'){   // a jump that has begun is judged over the bales, not in front of them
    if(!o.over&&Math.abs(at.x)<5&&at.z>=-.1&&at.z<1&&(good||jump>.25)){o.over=true;S.hops++;G.sChime?.();}
    if(!o.over&&!(air&&at.z<-.1)&&R.touches({...o,pace:1},o.t,{x:at.x,z:at.z,y:jump})){o.over=true;bump(o,at);}}
   else if(R.touches({...o,pace:1},o.t,{x:at.x,z:at.z,y:o.kind==='barrel'&&good?Math.max(jump,.6):jump}))bump(o,at);
   if(at.z>(o.long?o.long+1.2:1.7)&&Math.abs(at.x)<ROPE+1){o.done=true;S.next++;}}
  const sp=S.group.userData.spare;if(sp&&!sp.taken){sp.m.rotation.y=sp.yaw+Math.sin(clock*1.7)*.35;if(S.rib.lost&&!S.toldSpare&&sp.s-S.s<26&&sp.s-S.s>4){S.toldSpare=true;ui.note(WORDS.spare,{sec:3.6});}
   if(Math.hypot(P.pos.x-sp.x,P.pos.z-sp.z)<1.55&&S.rib.find()){sp.taken=true;sp.m.visible=false;tie(S.rib.n);G.sChime?.();ui.note(WORDS.found,{sec:2.6});}}
  if(!o&&S.s>S.end){finish();return;}
  signs();
 }
 function draw(dt){if(!S)return;if(ribbons.on)ribbons.tick(dt,Math.abs(P.speed||0));}
 /** for checks: the ride goes on from this thing */
 const jumpTo=i=>{if(!S)return;S.next=i;S.s=Math.max(0,S.things[i].s-9);};
 return {start,stop,drop,tick,draw,ride(){},ui,jumpTo,game:'mill',get on(){return !!S;},get alone(){return S&&S.home;},get track(){return S&&{L:S.L,way:S.way,things:S.things,end:S.end,group:S.group};},get state(){return S&&{game:'mill',phase:S.phase,mode:S.mode,back:S.back,t:S.t,order:S.order,next:S.next,goal:S.things[S.next]?.kind||'home',ribbons:S.rib.n,bumps:[...S.bumps],s:S.s,side:S.side,result:S.result||null};}};
}
