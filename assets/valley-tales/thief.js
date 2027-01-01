/* The thief with clean hands: Sheriff Bea's first case, a star that is washed from both sides, and an old wagon in which it rings. */
import {plain} from './props.js?v=valley-tales-1';
import {createCritter} from './critter.js?v=yard-1';
import {CANYON} from './places2.mjs?v=1';
import {THIEF as SAY} from './words.mjs?v=valley-tales-3';
const WHO='bea',HOUR={wait:.765,follow:.787,den:.803},EVENING=d=>d>.72&&d<.98,far=(p,q)=>Math.hypot(p.x-q[0],p.z-q[1]);
export async function createThief(G,S,store){
 const {T,W,P}=S,scene=G.scene,K=W.ranchBuilderArt.kit,M=K.mats,group=new T.Group();group.name='Valley tale | the old wagon';group.userData.collisionIgnore=true;
 const {basin:BASIN,rock:ROCK,bea:BEA,bush:BUSH,way:WAY,wagon:WAGON}=CANYON,ground=W.groundH;
 const kit=await G.hobsRound.load(),small=(id,kind)=>{const g=(kit||G.hobsRound.kit).make({id,kind});g.traverse(o=>{o.raycast=()=>{};});return g;};

 /* ---- the water: a hollowed trunk, low enough for small hands ---- */
 const tub=new K.Model('Valley tale | the low trough');
 {const L=1.5,r=.215,out=new T.CylinderGeometry(r,r*1.04,L,26,1,false,0,Math.PI),inn=new T.CylinderGeometry(r*.78,r*.78,L-.16,22,1,true,0,Math.PI);out.rotateX(Math.PI/2);out.rotateZ(-Math.PI/2);inn.rotateX(Math.PI/2);inn.rotateZ(-Math.PI/2);const wood=M.aged.clone();wood.side=T.DoubleSide;wood.name='Hollowed trunk';
  tub.mesh(out,wood,0,.235,0,[0,Math.PI/2,0]);tub.mesh(inn,wood,0,.237,0,[0,Math.PI/2,0]);for(const v of[-1,1]){tub.box(L,.02,r*.24,M.aged,0,.232,v*r*.89);tub.box(.08,.02,r*1.6,M.aged,v*(L/2-.04),.232,0);}tub.box(L-.14,.006,r*1.52,M.water,0,.205,0);for(const u of[-.48,.48])tub.sphere(.17,.09,.21,M.stone,u,.045,0);}
 const trough=tub.finish();trough.name='The low trough';trough.position.set(BASIN[0],ground(BASIN[0],BASIN[1])-.01,BASIN[1]);trough.rotation.y=BASIN[2];group.add(trough);
 const by=(o,u,v,y=0)=>{const c=Math.cos(o[2]),s=Math.sin(o[2]);return [o[0]+u*c+v*s,y,o[1]-u*s+v*c];};

 /* ---- the wagon: it once went west, and got as far as here ---- */
 const b=new K.Model('Valley tale | old wagon'),LEN=2.7,WIDE=1.24,BED=.53,HOOPS=[-1.22,-.42,.40,1.20],TOP=1.42,arch=(a)=>[Math.cos(a)*(WIDE/2-.02),.86+Math.sin(a)*(TOP-.86+.35)];
 K.boards(b,LEN,.06,WIDE,M.aged,0,BED-.03,0);for(const v of[-1,1])for(let j=0;j<3;j++)if(!(v>0&&j===2))b.box(LEN-(j===1?.03:0),.115,.045,j%2?M.oak:M.aged,0,BED+.07+j*.13,v*WIDE/2);b.box(.045,.36,WIDE,M.aged,-LEN/2,BED+.18,0);
 for(const u of[-.86,.86])for(const v of[-1,1])if(!(u>0&&v>0))K.wheel(b,u,.40,v*(WIDE/2+.09),.40);K.wheel(b,0,0,0,.001);
 b.box(.09,.09,WIDE+.30,M.iron,-.86,.40,0);b.box(.09,.09,WIDE+.30,M.iron,.86,.40,0);b.mesh(new T.DodecahedronGeometry(.25,1),M.stone,.86,.16,WIDE/2+.05,[.3,.8,.1]);
 for(const u of HOOPS){const p=[];for(let i=0;i<=14;i++){const [v,y]=arch(i/14*Math.PI);p.push([u,y,v]);}b.tube([[u,BED+.05,WIDE/2-.02],...p,[u,BED+.05,-WIDE/2+.02]],.014,M.oak);}
 const shell=b.finish();group.add(shell);const lost=new K.Model('The fourth wheel');K.wheel(lost,0,0,0,.40);const wheel=lost.finish();group.add(wheel);
 /* what is left of the cover: over the back, torn at its edge */
 {const NU=22,NA=30,pos=[],uv=[],ix=[],noise=q=>Math.sin(q*2.1)*.09+Math.sin(q*5.3+1)*.06+Math.sin(q*11.7)*.035;for(let i=0;i<=NU;i++)for(let j=0;j<=NA;j++){const a=j/NA*Math.PI,edge=.20+noise(j*.55)+.22*Math.sin(a),u0=-1.30,u=u0+(edge-u0)*i/NU,near=Math.min(...HOOPS.map(h=>Math.abs(u-h))),sag=.045*Math.min(1,near/.35)*(.4+Math.sin(a)),[v,y]=arch(a),low=Math.max(0,1-Math.sin(a)*3);pos.push(u,y+.018-sag-low*.10*(1+noise(i*.7+j)),v*(1.035-.06*sag/.045*low));uv.push(u*.7,a*.55);}
  for(let i=0;i<NU;i++)for(let j=0;j<NA;j++){const q=i*(NA+1)+j;ix.push(q,q+1,q+NA+1,q+1,q+NA+2,q+NA+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const m=M.cloth.clone();m.name='Old canvas';m.color.set('#b9ab8d');m.side=T.DoubleSide;const c=plain(new T.Mesh(g,m));c.name='What is left of the cover';shell.add(c);}
 /* the bed: straw, pressed hollow */
 {const straw=[];for(let i=0;i<150;i++){const a=i*2.39996,r=Math.sqrt(i/150),u=-.42+Math.cos(a)*r*.74,v=Math.sin(a)*r*.52,h=.06+.13*r*r;straw.push([u,v,h,a]);}const nest=new K.Model('The nest');for(const [u,v,h,a]of straw){const l=.16+.10*Math.sin(a*7)**2;nest.beam([u-Math.cos(a+1.4)*l,BED+h*.8,v-Math.sin(a+1.4)*l],[u+Math.cos(a+1.4)*l,BED+h,v+Math.sin(a+1.4)*l],.007,.007,M.straw);}nest.sphere(.72,.10,.52,M.straw,-.42,BED+.02,0);const n=nest.finish();n.traverse(o=>{o.castShadow=false;});shell.add(n);}
 /* a board to walk up on */
 const plank=new K.Model('The way up');plank.box(1.5,.035,.26,M.oak,0,0,0);const ramp=plank.finish();ramp.position.set(LEN/2+.66,BED/2-.02,.18);ramp.rotation.z=-Math.asin(Math.min(.9,(BED-.02)/1.5));shell.add(ramp);
 const wy=ground(WAGON[0],WAGON[1]);shell.position.set(WAGON[0],wy,WAGON[1]);shell.rotation.y=WAGON[2];
 {const u=.9,v=WIDE/2+1.05,q=by(WAGON,u,v);wheel.position.set(q[0],ground(q[0],q[2])+.07,q[2]);wheel.rotation.set(-Math.PI/2+.12,0,WAGON[2]+.4);}

 /* ---- what hangs from the hoop ---- */
 let gold=null;const badge=()=>{let m=null;S.person(WHO)?.g.traverse(o=>{if(o.isMesh&&o.parent?.name==='Resident badge')m=o;});if(m){if(!gold){gold=m.material.clone();gold.name='Valley tale | polished star';gold.color.set('#ffe2a0');gold.metalness=.42;gold.roughness=.30;gold.emissive.set('#5a3a08');gold.emissiveIntensity=.55;}m.material=gold;}return m;};
 /* a sheriff's star: ten facets on each side, and a little ball on every point */
 const shine=new T.MeshStandardMaterial({name:'Valley tale | the star',color:'#e9c268',metalness:.55,roughness:.28,emissive:'#4a3008',emissiveIntensity:.5}),starShape=(()=>{const R=.031,p=[],pt=(i,r)=>[Math.sin(i*Math.PI/5)*r,Math.cos(i*Math.PI/5)*r,0];
  for(const [z,back]of[[.0085,false],[-.004,true]])for(let i=0;i<10;i++){const a=pt(i,i%2?R*.45:R),b=pt(i+1,i%2?R:R*.45);p.push(0,0,z,...(back?a:b),...(back?b:a));}
  for(let i=0;i<10;i+=2){const s=new T.SphereGeometry(.0042,8,6).toNonIndexed().translate(...pt(i,R));p.push(...s.attributes.position.array);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;})();
 function star(size=1.35){const g=new T.Group(),c=new T.Mesh(starShape,shine);c.name='The star';c.castShadow=true;c.raycast=()=>{};c.scale.setScalar(size);g.add(c);g.name='The star';return g;}
 const HANG=[['spoon',()=>small('mill1','spoon'),-.33,.34,[Math.PI/2,0,0]],['bell',()=>small('smithy3','bell'),-.11,.27,[0,0,0]],['button',()=>small('ferry5','button'),.11,.38,[Math.PI/2,0,0]],['star',()=>star(1.5),.33,.30,[0,Math.PI/2,0]]],mobile=[];
 for(const [id,make,v,long,turn]of HANG){const y=arch(Math.acos(Math.max(-1,Math.min(1,v/(WIDE/2-.02)))))[1]-.01,p=new T.Group();p.position.set(HOOPS[2],y,v);const string=plain(new T.Mesh(new T.CylinderGeometry(.0022,.0022,long,5),M.cloth),false);string.position.y=-long/2;p.add(string);const o=make();o.rotation.set(...turn);o.position.y=-long-(id==='star'?.03:.045);if(id==='spoon')o.position.y=-long-.09;p.add(o);p.name='On a string: '+id;shell.add(p);mobile.push({id,p,a:0,w:1.1+v});}
 let whole=false;Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=true;});scene.add(group);
 for(const [q,r]of[[WAGON,1.45],[BASIN,.75]])W.colliders?.push({x:q[0],z:q[1],r});

 /* ---- the thief and the three small ones ---- */
 let cast=null,making=null;const inBed=(u,v)=>{const q=by(WAGON,u,v);return [q[0],q[2]];};
 /** Where small feet stand: on the ground, on the board, in the wagon. */
 const floor=(x,z)=>{const dx=x-WAGON[0],dz=z-WAGON[1],c=Math.cos(WAGON[2]),s=Math.sin(WAGON[2]),u=dx*c-dz*s,v=dx*s+dz*c,g=ground(x,z);if(Math.abs(v)>WIDE/2||u<-LEN/2||u>LEN/2+1.42)return g;return u<LEN/2?wy+BED+.03:Math.max(g,wy+BED*(1-(u-LEN/2)/1.42)+.03);};
 function actors(){return cast?Promise.resolve(cast):making||=Promise.all([createCritter(G,'raccoon'),...[0,1,2].map(i=>createCritter(G,'raccoon',{scale:.46,seed:1+i*2.7}))]).then(([big,...little])=>{
   for(const c of[big,...little]){c.floor=floor;c.g.visible=false;group.add(c.g);}const at=[[-.62,.16,.5],[-.40,-.13,-.35],[-.70,-.15,1.5]];little.forEach((c,i)=>{const [x,z]=inBed(at[i][0],at[i][1]);c.put(x,z,WAGON[2]+Math.PI/2+at[i][2]);c.do('sleep');});
   return cast={big,little,star:star(1.25),kept:star(1.05)};}).catch(e=>{console.warn('valley tale thief',e);making=null;return null;});}
 const step=()=>store.step('thief'),bea=()=>S.person(WHO);let place='',mode='',wt=0,said=0,alarm=0,nears=0,walked=false,dusk=false,ring=3,wind=0;const lure=star(1.25);lure.visible=false;group.add(lure);
 const evening=()=>EVENING(S.sky.now);

 /* ---- who is where ---- */
 function places(){
  if(S.busy)return;const s=step(),p=bea();if(!p)return;const want=s==='prints'?'tub':s==='wait'||s==='follow'?'rock':s==='den'?'wagon':'';if(want!==place){
   const q=want==='tub'?by(BASIN,.2,1.15):want==='rock'?[BEA[0],0,BEA[1]]:want==='wagon'?by(WAGON,LEN/2+1.0,-1.35):null,unseen=far(P.pos,[p.x,p.z])>40;
   if(!want){if(unseen||place===''){p.release();p.e.quiet=false;place='';}}else{const near=Math.hypot(q[0]-p.x,q[2]-p.z);if(near<30&&!unseen)p.walk([[q[0],q[2]]],{speed:1.55}).catch(()=>{});else p.put(q[0],q[2]);place=want;p.e.quiet=want==='rock';}}
  else if(want&&!p.goal)p.face(P.pos.x,P.pos.z);
 }
 function show(){
  const s=step(),d=s==='done';group.visible=true;for(const m of mobile)m.p.visible=d&&m.id!=='star';if(cast)cast.kept.visible=d;const m=badge();if(m)m.layers.mask=s==='wait'||s==='follow'||s==='den'||d?0:1;
  if(s==='wait'||s==='follow'||s==='den')actors();thing(s==='prints'&&!store.apart,look);thing(s==='den'&&!store.apart,peek);if(cast&&!S.busy){if(!(s==='wait'||s==='follow'))cast.big.g.visible=false;if(s!=='den'&&!d)for(const c of cast.little)c.g.visible=false;}places();
 }
 const thing=(on,o)=>{const i=W.things.indexOf(o);if(on&&i<0)W.things.push(o);else if(!on&&i>=0)W.things.splice(i,1);};
 const look={kind:'tale-trough',first:true,x:BASIN[0],z:BASIN[1],reach:3.6,label:()=>S.busy?'':SAY.look,use:()=>{if(!S.busy)S.play('thief:prints',prints,{film:false});}},door=by(WAGON,LEN/2+1.5,0),peek={kind:'tale-wagon',first:true,x:door[0],z:door[2],reach:3.4,label:()=>S.busy?'':SAY.peek,use:()=>{if(!S.busy)S.play('thief:den',denScene);}};

 /* ---- the trough ---- */
 async function prints(S){
  const p=bea(),q=by(BASIN,.2,1.15);if(Math.hypot(p.x-q[0],p.z-q[2])>1.4)p.put(q[0],q[2]);p.face(P.pos.x,P.pos.z);await S.talk(WHO,[SAY.hands[1],SAY.clean],[SAY.next]);await S.talk(WHO,SAY.bait,[SAY.star]);await S.talk(WHO,SAY.myStar,[SAY.help]);S.endTalk();store.advance('thief','prints');
 }
 /* ---- behind the rock ---- */
 const run=(c,to,v)=>c.go([to],v);
 function waiting(dt){
  const d=far(P.pos,ROCK),still=Math.abs(P.speed||0)<.4&&!(P.flying&&P.y>1)&&d<2.8,big=cast?.big;lure.visible=mode!=='has';
  if(!big)return;if(!still){if(wt>1.4&&d<7&&S.clock>said){store.note(WHO,SAY.moved);said=S.clock+3;}if(mode==='comes'){mode='goes';big.do('');run(big,BUSH,2.6);}wt=0;said=Math.max(said,S.clock+.6);if(mode==='goes'&&!big.walking){mode='';big.g.visible=false;}return;}
  if(mode==='goes'){if(!big.walking){mode='';big.g.visible=false;}return;}const was=wt;wt+=dt;const at=v=>was<v&&wt>=v;
  if(at(.5))store.note(WHO,SAY.still[0]);if(at(4.6))store.note(WHO,SAY.still[1]);
  if(wt>7.2&&!mode){mode='comes';big.put(BUSH[0],BUSH[1],Math.atan2(BASIN[0]-BUSH[0],BASIN[1]-BUSH[1]));big.g.visible=true;const q=by(BASIN,.12,.36);big.go([[ (BUSH[0]+q[0])/2+.5,(BUSH[1]+q[2])/2 ],[q[0],q[2]]],.85,()=>{mode='there';});}
  if(mode==='comes'&&!walked&&big.left<4.5){walked=true;store.note(WHO,SAY.still[2]);}
  if(mode==='there')S.play('thief:wash',washScene);
 }
 async function washScene(S){
  const big=cast.big,q=by(BASIN,.12,.36),h=BASIN[2]+Math.PI,at=(u,v,y)=>{const o=by(BASIN,u,v);return [o[0],y,o[2]];};mode='there';big.put(q[0],q[2],h);big.g.visible=true;big.do('wash');const hand=by(BASIN,.185,-.02),y0=ground(BASIN[0],BASIN[1]);
  S.cut(at(1.35,-1.0,.62),at(.10,.18,.30),{fov:30,to:at(.95,-1.15,.55),sec:10});let t=0;washing=dt=>{t+=dt;lure.visible=true;const up=S.cl((t-5.2)/.9);lure.position.set(S.mix(hand[0],q[0],up*.06),y0+S.mix(.206+.010*Math.sin(t*9),.252,S.ease(up)),S.mix(hand[2],q[2],up*.06));lure.rotation.set(Math.sin(t*4.5)*(1-up)*1.2+up*.2,h+Math.sin(t*2.2)*.8*(1-up)+t*up*.0,Math.sin(t*3.1)*.6);};
  for(let i=0;i<4;i++){S.beep(720+i*90,430,.10,'sine',.018);await S.wait(.55);}await S.say(...SAY.wash,{sec:3.2});big.do('turn');S.cut(at(.75,-.85,.50),at(.12,.24,.36),{fov:26,to:at(.62,-.80,.50),sec:7});await S.wait(3.4);washing=null;big.do('');await S.wait(.4);big.carry(cast.star);lure.visible=false;mode='has';store.advance('thief','wait');leave();await S.wait(1.1);
 }
 let washing=null;
 function leave(){const big=cast.big;big.g.visible=true;big.go([...WAY,inBed(LEN/2+1.35,.18),inBed(LEN/2,.18),inBed(-.35,.1)],1.0,()=>{if(step()==='follow'&&store.advance('thief','follow')){big.do('sleep');}});}
 /* ---- behind the thief ---- */
 function following(dt){
  const big=cast?.big;if(!big)return;if(mode!=='has'){mode='has';lure.visible=false;const q=by(BASIN,.12,.36);big.put(q[0],q[2],BASIN[2]);big.carry(cast.star);leave();}
  const d=Math.hypot(P.pos.x-big.x,P.pos.z-big.z),v=Math.abs(P.speed||0),close=d<4.6||v>5.5&&d<11,safe=big.left<4;
  if(close&&!safe){if(alarm<=0&&S.clock>said){store.note(WHO,SAY.near[nears++%2]);said=S.clock+5;}alarm=2.4;}
  if(alarm>0){alarm-=dt;big.halt();big.do('watch');if(alarm<=0&&!close){big.do('');big.on();}return;}
  if(d>19&&!safe){big.halt();big.do('watch');return;}if(big.held){big.do('');big.on();}
  if(!strolled&&big.left<24&&S.clock>said){strolled=true;store.note(WHO,SAY.walks);said=S.clock+4;}
 }
 let strolled=false;
 /* ---- the wagon ---- */
 async function denScene(S){
  const p=bea(),c=await actors(),at=(u,v,y)=>{const o=by(WAGON,u,v);return [o[0],y,o[2],wy];};await S.veil(1,.5);await S.until(()=>whole||S.run?.fast,6);S.sky.hold(.806,.05);
  if(c){c.big.stop();const [x,z]=inBed(-.98,.02);c.big.put(x,z,WAGON[2]+Math.PI/2);c.big.do('sleep');c.big.carry(null);c.big.g.visible=true;for(const o of c.little)o.g.visible=true;}for(const m of mobile)m.p.visible=true;lure.visible=false;
  const s0=by(WAGON,LEN/2+4.3,2.5),s1=by(WAGON,LEN/2+1.05,-.62);S.stand(s0[0],s0[2],Math.atan2(WAGON[0]-s0[0],WAGON[1]-s0[2]),[...(()=>{const q=by(WAGON,LEN/2+6,3);return [q[0],q[2]];})(),0]);p.put(s1[0],s1[2],Math.atan2(WAGON[0]-s1[0],WAGON[1]-s1[2]));place='wagon';p.see([WAGON[0],WAGON[1]]);
  S.cut(at(LEN/2+1.7,.75,1.35),at(-.35,0,.78),{fov:36,to:at(LEN/2+.55,.42,1.20),sec:11});await S.veil(0,.8);await S.wait(1.2);await S.say(...SAY.den);
  S.cut(at(1.25,-.30,1.02),at(HOOPS[2],.02,1.36),{fov:34,to:at(1.12,.25,1.04),sec:9});gust=1;chime(1);await S.wait(2.6);
  S.cut(at(-.25,.30,1.02),at(LEN/2+1.05,-.60,1.58),{fov:30,to:at(-.18,.22,1.05),sec:12});await S.wait(.5);await S.say(...SAY.cradle[0]);
  p.face(s0[0],s0[2]);p.see('rider');const no=await S.talk(WHO,SAY.crime,[SAY.no,SAY.small]);await S.talk(WHO,SAY.go,[SAY.back,SAY.leave]);S.endTalk();void no;
  // one of the small ones has pulled it down to itself
  if(c){const o=c.little[1];o.carry(c.kept);c.kept.visible=true;for(const m of mobile)if(m.id==='star')m.p.visible=false;}
  S.cut(at(.34,.44,1.00),at(-.50,-.06,.64),{fov:29,to:at(.16,.26,.92),sec:9});await S.wait(.4);await S.say('',SAY.asleep);
  S.cut(at(LEN/2+2.55,.75,1.62),at(LEN/2+1.0,-.62,1.46),{fov:34,to:at(LEN/2+2.35,.62,1.60),sec:12});p.see('rider');for(const l of SAY.without)await S.say(...l);
  S.sky.hold(.838,9);S.cut(at(LEN/2+5.4,-2.7,1.45),at(.35,.55,1.0),{fov:36,to:at(LEN/2+7.4,-3.8,1.95),sec:13});p.see([WAGON[0],WAGON[1]]);gust=1;await S.wait(1.2);chime(1);await S.wait(.8);await S.say(...SAY.end);await S.wait(1.4);
  const won=store.finish('thief','den');await S.veil(1,.9);show();S.film(false);await store.page('thief',won);await S.veil(0,.8);
 }
 let gust=0;function chime(vol=1){const k=.03*vol;for(const [f,at]of[[2093,0],[2637,.16],[1760,.42],[3136,.60]])S.beep(f,f*.995,.9,'sine',k,at);}

 let slow=0;
 function tick(dt){
  const s=step();slow-=dt;if(slow<=0){slow=.5;places();const d=far(P.pos,WAGON);if(s==='done'){const on=evening()&&d<45;if(on&&!cast)actors();if(cast)for(const c of cast.little)c.g.visible=on;if(cast)cast.big.g.visible=on;if(cast&&on&&!cast.big.doing){const [x,z]=inBed(-.98,.02);cast.big.put(x,z,WAGON[2]+Math.PI/2);cast.big.do('sleep');}}}
  // it is always evening where the thief is
  const here=(s==='wait'||s==='follow'||s==='den')&&!S.busy&&!store.apart&&far(P.pos,s==='den'?WAGON:BASIN)<(s==='follow'?120:34);
  if(here&&!dusk){dusk=true;const n=S.sky.now;S.sky.hold(HOUR[s],Math.abs(n-HOUR[s])<.03?1:5);}else if(here&&S.sky.now<HOUR[s]-.004&&dusk!==s){S.sky.hold(HOUR[s],4);}if(here)dusk=s;else if(dusk&&!S.busy){dusk=false;S.sky.give();}
  if(!S.busy&&!store.apart){if(s==='wait'){waiting(dt);}else if(s==='follow')following(dt);}
  if(s==='wait'&&mode!=='has'&&!washing){const q=by(BASIN,.12,.20);lure.position.set(q[0],ground(BASIN[0],BASIN[1])+.262,q[2]);lure.rotation.set(-Math.PI/2+.1,0,.4);lure.visible=true;}else if(!washing)lure.visible=false;
  washing?.(dt);if(cast)for(const c of[cast.big,...cast.little])c.tick(dt);
  if(s==='done'||S.busy){gust+=((G.weather?.now?.wind??.3)*.7+.2-gust)*(1-Math.exp(-dt*.25));wind+=dt;for(const m of mobile){m.p.rotation.x=Math.sin(wind*(2.3+m.w*.5)+m.w*4)*.10*gust;m.p.rotation.z=Math.sin(wind*(1.7+m.w*.3)+m.w)*.13*gust;}
   ring-=dt;if(s==='done'&&ring<=0){ring=5+4.5*(1+Math.sin(wind*7.3));const d=far(P.pos,WAGON);if(d<26)chime((1-d/26)*(.35+.65*gust));}}
 }
 show();
 return {id:'thief',group,show,tick,prints,washScene,denScene,actors,shell,trough,mobile,
  target(s){if(s==='prints')return {x:BASIN[0],z:BASIN[1]};if(s==='wait')return {x:ROCK[0],z:ROCK[1],r:2.6};if(s==='follow')return cast?{x:cast.big.x,z:cast.big.z}:{x:BASIN[0],z:BASIN[1]};if(s==='den')return {x:door[0],z:door[2]};return null;},
  talk(id,s){if(id!==WHO)return false;if(s==='prints'&&far(P.pos,BASIN)<9){S.play('thief:prints',prints,{film:false});return true;}return s==='wait'||s==='follow';},
  /** The rider sits quite still behind the rock, or walks behind the thief: nobody talks to them now. */
  get hush(){const s=step();return !store.apart&&(s==='wait'&&far(P.pos,ROCK)<6||s==='follow'&&far(P.pos,BASIN)<90);},
  get state(){return {mode,wt:+wt.toFixed(1),place,alarm:+alarm.toFixed(1),left:cast?+cast.big.left.toFixed(1):null,held:!!cast?.big.held};},
  dispose(){thing(false,look);thing(false,peek);if(cast)for(const c of[cast.big,...cast.little])c.dispose();group.removeFromParent();}};
}
export async function ask(S){
 await S.talk(WHO,SAY.ask,[SAY.what]);await S.talk(WHO,SAY.list,[SAY.who]);const a=await S.talk(WHO,SAY.first,[SAY.glad,SAY.help]);if(!a)await S.talk(WHO,SAY.polished,[SAY.help]);return true;
}
export const after=async()=>{};
