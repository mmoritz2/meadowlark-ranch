/* Letter Day, the kind post of the valley. Loaded from 7 to 21 February, or when somebody opens it from the ranch
   calendar. Everybody has put a letterbox out by the road, each with its own picture; the player rides past with the
   right letter in the hand and lets it fly. No clock, nothing can be missed, a wrong letter hops back into the bag. */
import * as R from './rules.mjs?v=letters-1';
import {survey} from './site.js?v=letters-1';
import * as Art from './art.js?v=letters-1';
import {createLetterUI,sheet,picture,esc} from './ui.js?v=letters-1';
import {WORDS,PICTURE,LETTERS,BY_HAND,BENCH as TO_HER,FOR_YOU,FOR_YOU_START,signedBy} from './words.mjs?v=letters-1';
const breathe=()=>new Promise(r=>setTimeout(r,0)),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,hyp=Math.hypot,ease=k=>k*k*(3-2*k);
const wrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
export async function openLetters({G,year,gifts}){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,S=G.save,camera=G.camera,ground=W.groundH;
 const group=new T.Group();group.name='Letter Day';group.userData.collisionIgnore=true;
 const maps=await Art.loadArt(T);await breathe();const mats=Art.createMaterials(T,maps),land=survey(G),{rounds}=land;await breathe();

 /* ---- what is remembered ---- */
 let rec=R.sanitizeLetters(S.fresh()?.letterDay);
 function change(fn){let out,done=false;S.sync(s=>{const r=R.sanitizeLetters(s.letterDay);out=fn(r,s);s.letterDay=r;rec=r;done=true;});if(!done)out=fn(rec,null);gifts?.refresh?.(rec);G.ui.rerender?.('letterPanel');return out;}

 /* ---- the boxes ---- */
 const plain=m=>{m.castShadow=true;m.receiveShadow=true;m.raycast=()=>{};m.userData.collisionIgnore=true;m.userData.fineGroundCover=true;return m;};
 const arm=Art.SIGN.y+Art.SIGN.r+.075,boxes=[];
 rounds.forEach(q=>q.posts.forEach((p,i)=>{const [x,z,rot]=p,key=q.boxes[i],y=ground(x,z),c=Math.cos(rot),s=Math.sin(rot),at=(a)=>new T.Vector3(x+c*a[0]+s*a[2],y+a[1],z-s*a[0]+c*a[2]);
  const g=new T.Group();g.name='Letterbox '+key;g.position.set(x,y,z);g.rotation.y=rot;group.add(g);
  boxes.push({q,i,key,x,y,z,rot,g,mouth:at(Art.MOUTH),flag:at(Art.flagOf(key)),up:R.inBox(rec,q.id,i)?1:0,swing:0,push:0,phase:(i*.618+q.id.length*.3)%1,far:1e9,level:-1,fine:null,simple:null,seed:7+boxes.length});}));
 const inBox=b=>R.inBox(rec,b.q.id,b.i);
 function make(b,fine){
  const p=new Art.Boxes(),s=new Art.Boxes();Art.buildBox(p,b.key,{fine,seed:b.seed});Art.buildSign(s,Art.ORDER.indexOf(b.key),{fine});const gs=s.geometry(T);gs.translate(0,-arm,0);
  const body=plain(new T.Mesh(p.geometry(T),mats.post)),sign=plain(new T.Mesh(gs,mats.signs));sign.position.y=arm;if(!fine)body.castShadow=sign.castShadow=false;body.name='Letterbox '+(fine?'close':'far');sign.name='Letterbox sign';
  const o=new T.Group();o.add(body,sign);o.visible=false;b.g.add(o);return {o,sign};
 }
 for(const b of boxes){b.simple=make(b,false);if(b.i%3===2)await breathe();}
 const fp=new Art.Boxes();Art.buildFlag(fp);const flags=plain(new T.InstancedMesh(fp.geometry(T),mats.post,boxes.length));flags.name='Letterbox flags';flags.frustumCulled=false;flags.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(flags);
 const m1=new T.Matrix4(),q1=new T.Quaternion(),q2=new T.Quaternion(),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),one=new T.Vector3(1,1,1),v=new T.Vector3(),v2=new T.Vector3();
 function setFlag(k){const b=boxes[k];q1.setFromAxisAngle(Y,b.rot);q2.setFromAxisAngle(Z,-Math.PI/2*b.up);m1.compose(b.flag,q1.multiply(q2),one);flags.setMatrixAt(k,m1);flags.instanceMatrix.needsUpdate=true;}
 boxes.forEach((_,k)=>setFlag(k));
 /* the letter in the air, and the two on the bench */
 const lp=new Art.Boxes();Art.buildLetter(lp);const letterShape=lp.geometry(T),letter=()=>{const m=plain(new T.Mesh(letterShape,mats.post));m.visible=false;m.frustumCulled=false;m.name='A letter';group.add(m);return m;};
 const flyer=letter(),hers=letter(),yours=letter(),B=land.bench;
 const bp=new Art.Boxes();Art.buildBench(bp);const bench=plain(new T.Mesh(bp.geometry(T),mats.post));bench.name="Grandma's bench";bench.position.set(B.x,B.y,B.z);bench.rotation.y=B.look;group.add(bench);
 const onBench=(m,x,turn)=>{m.position.set(x,Art.SEAT+.004,.03).applyAxisAngle(Y,B.look);m.position.add(bench.position);m.rotation.set(-Math.PI/2,0,B.look+turn,'YXZ');m.rotation.set(-Math.PI/2,B.look+turn,0,'YXZ');return m;};
 onBench(hers,.24,.25);onBench(yours,-.26,-.35);
 const benchShows=()=>{hers.visible=!!rec.bench;yours.visible=R.next(rec).step==='bench';};
 group.updateMatrixWorld(true);
 // everything is made ready for the graphics card before it is seen, so that nothing stops the picture
 const warm=G.programWarmup?.soon;if(warm){group.visible=false;G.scene.add(group);flyer.visible=true;boxes[0].simple.o.visible=true;await warm.call(G.programWarmup,group,6000,{files:true}).catch?.(()=>{});flyer.visible=false;boxes[0].simple.o.visible=false;group.visible=true;}else G.scene.add(group);

 let looked=-9,making=0;
 function lists(){
  const q=G.quality?.()||'high',near=q==='low'?14:q==='medium'?24:36,see=q==='low'?130:230;let build=null;
  for(const b of boxes){b.far=hyp(b.x-camera.position.x,b.z-camera.position.z);const want=b.far>see?0:b.far<near+(b.level===2?3:0)?2:1;if(want===2&&!b.fine){if(!build||b.far<build.far)build=b;}
   const level=want===2&&!b.fine?1:want;if(level!==b.level){b.level=level;b.simple.o.visible=level===1;if(b.fine)b.fine.o.visible=level===2;}}
  // the closest ones get their nails and chains one at a time
  if(build&&clock>making){making=clock+.12;build.fine=make(build,true);build.fine.o.updateMatrixWorld(true);build.level=-1;looked=-9;}
  bench.visible=hyp(B.x-camera.position.x,B.z-camera.position.z)<see;
 }

 /* ---- the ride ---- */
 const ui=createLetterUI({onGo:goNow,onPick:i=>pick(i),onStop:()=>endRide(),stopLabel:WORDS.stop,goLabel:WORDS.sign.post});
 const ride={on:false,quiet:0},FLY=.62;let near=null,held=null,flight=null,clock=0,signIn=0,didAt=-9,waitCard=0;
 const busy=()=>!!(G.input?.blocked?.()||G.photoPause||G.cam?.isFree?.()||document.hidden||ui.paperOpen||film);
 const otherRide=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.roundup?.isActive?.()||G.trail?.ride||P.flying||(P.y||0)>1.2||G.worldPkg?.vehicle?.()||G.foalTale?.busy||G.wreathRoad?.feast?.ride?.on||G.wreathRoad?.feast?.film?.running);
 const now=()=>R.next(rec),roundOf=n=>n.round?rounds.find(q=>q.id===n.round.id):null,state=()=>R.rideState({on:ride.on,blocked:busy(),flying:P.flying,other:otherRide()});
 const order=()=>{const q=roundOf(now());return q?R.bagOrder(q,rec.times+1):[];};
 const keyAt=(q,i)=>q.boxes[i];
 // something is always in the hand: the first letter that is left
 function hold(){const n=now(),q=roundOf(n);if(n.step!=='boxes'){held=null;return;}if(held===null||held.id!==q.id||R.inBox(rec,q.id,held.i)){const left=order().filter(i=>!R.inBox(rec,q.id,i)&&!(flight?.b.q.id===q.id&&flight.ok&&flight.b.i===i));held=left.length?{id:q.id,i:left[0]}:null;}}
 function pick(slot){const q=roundOf(now());if(!q||now().step!=='boxes')return false;const i=order()[slot];if(i===undefined||R.inBox(rec,q.id,i))return false;held={id:q.id,i};G.beep?.(620,560,.05,'triangle',.05);bagNow();return true;}
 function bagNow(show=true){const n=now(),q=roundOf(n);if(!show||n.step!=='boxes'){ui.bag(null);return;}hold();ui.bag({letters:order().map(i=>({key:keyAt(q,i),label:WORDS.holding(PICTURE[keyAt(q,i)]),gone:R.inBox(rec,q.id,i)})),held:held?order().indexOf(held.i):-1});}
 function startRide(){const w=G.wreathRoad?.feast;if(w?.ride?.on)w.endRide(true);ride.on=true;ride.quiet=0;ui.card(null);lend();}
 function endRide(quiet){ride.on=false;ui.sign(null);ui.bag(null);ui.go(null);near=null;if(!quiet)G.toast?.(WORDS.bye);}
 // Ada's bag hangs on the saddle from the first letter on
 function lend(){gifts?.lendBag?.();}
 function saddle(o){const rig=H.RIG?.(),f=!P.onFoot&&(rig?.nativeSeatFollower||rig?.nativeContacts?.seatFollower);if(f?.getWorldPosition)f.getWorldPosition(o);else o.set(P.pos.x,ground(P.pos.x,P.pos.z)+(P.onFoot?1.1:1.5),P.pos.z);o.y+=.38;return o;}
 const SCALE=[523,587,659,784,880,988,1047];
 function goNow(){
  if(!near||busy()||otherRide())return false;didAt=clock;
  if(near.box){
   if(!held||flight)return true;const b=near.box,out=change(r=>R.post(r,b.q.id,b.i,held.i,year()));if(!out)return false;
   flight={b,out,ok:out.ok,key:keyAt(b.q,held.i),slot:order().indexOf(held.i),t:0,from:saddle(new T.Vector3())};near=null;ui.go(null);if(out.ok){held=null;hold();}bagNow();G.beep?.(420,760,.13,'sine',.05);return true;}
  if(near.hand)return give(near.hand);
  if(near.bench)return lay();
  return false;
 }
 const justDid=again=>{const yes=clock-didAt<.55;if(yes&&again)didAt=clock;return yes;};
 function landed(f){
  flyer.visible=false;flight=null;const {b,out}=f;
  if(!f.ok){ui.shake(f.slot);G.beep?.(330,262,.16,'triangle',.07);const w=WORDS.wrong[rec.miss%WORDS.wrong.length];ui.note(w.replace('{held}',PICTURE[out.held]).replace('{box}',PICTURE[out.box]),4);return;}
  b.rise=true;b.push=1;const n=SCALE[Math.min(SCALE.length-1,out.n-1)];G.beep?.(n,n,.42,'sine',.11);G.beep?.(n*1.5,n*1.5,.5,'sine',.05,.08);
  const L=LETTERS[b.key];ui.note(WORDS.carried(L[0],L[1]));if(!out.finished)return;
  G.sGem?.();waitCard=clock+1.3;
 }
 function roundCard(){const n=now(),q=n.round;if(n.step!=='hand')return;const w=WORDS.done[q.id];ui.card({title:w.title,lines:w.lines,buttons:[{label:WORDS.on,main:true,go:()=>{ride.on=true;}},{label:WORDS.read,go:()=>read()}],seconds:30});}

 /* ---- the letters that are given by hand ---- */
 const person=id=>W.npcList.find(n=>n.def?.id===id),spot=id=>{const n=person(id),p=n?.g?.position;return p?{x:p.x,z:p.z}:null;};
 function give(id){
  G.riding?.releaseAll?.();P.speed=0;
  if(id==='wren'){ui.write({title:WORDS.write.title,lines:WORDS.write.lines,from:WORDS.write.from,pick:i=>{const out=change(r=>R.handOver(r,year(),i));if(!out)return;G.sGem?.();benchShows();ui.paper({letter:[WORDS.people.wren,WORDS.write.sign,WORDS.write.lines[i]],says:{who:WORDS.people.wren,text:WORDS.write.says[i]+' '+WORDS.write.bench},buttons:[{label:WORDS.on,main:true,go:()=>{ride.on=true;}}]});}});return true;}
  const out=change(r=>R.handOver(r,year()));if(!out)return false;G.sGem?.();
  ui.paper({letter:BY_HAND[out.round],says:{who:WORDS.people[id],text:WORDS.hands[id]},buttons:[{label:WORDS.close,main:true,go:()=>onward(out.gift)}]});return true;
 }
 /* what comes next, and how to get there */
 function goal(){const n=now();if(n.step==='boxes'){const q=roundOf(n),i=R.nextBox({x:P.pos.x,z:P.pos.z},q.posts,k=>!R.inBox(rec,q.id,k)&&!(flight?.ok&&flight.b.q.id===q.id&&flight.b.i===k));if(i===null)return null;const b=boxes.find(b=>b.q===q&&b.i===i);return {x:b.x,z:b.z,box:b,name:WORDS.rounds[q.id]};}
  if(n.step==='hand'){const at=spot(n.round.hand);return at&&{...at,hand:n.round.hand,name:WORDS.sign.hand(WORDS.people[n.round.hand])};}
  return n.step==='bench'?{x:B.x,z:B.z,bench:true,name:WORDS.sign.bench}:null;}
 function onward(gift){const n=now(),g=goal();if(!g)return;const far=hyp(g.x-P.pos.x,g.z-P.pos.z),buttons=[{label:WORDS.on,main:true,go:()=>{ride.on=true;}}];if(far>90)buttons.push({label:WORDS.take,go:()=>carry(n)});else buttons.push({label:WORDS.enough,go:()=>endRide()});
  ui.card({title:n.step==='boxes'?WORDS.rounds[n.round.id]:g.name,lines:n.step==='boxes'?[WORDS.back.next(WORDS.roads[n.round.id])]:[],gift:gift?WORDS.gifts[gift]:'',buttons,seconds:40});}
 /* A long way is lovely, but nobody has to ride it. */
 function carry(n=now()){
  const q=n.step==='boxes'?roundOf(n):null,g=goal();if(!g)return;let x,z,h;
  if(q){const p=q.line[0],a=q.line[Math.min(6,q.line.length-1)];x=p[0];z=p[1];h=Math.atan2(a[0]-p[0],a[1]-p[1]);}
  else{let best=0,k=0;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,o=land.room(g.x+Math.cos(a)*9,g.z+Math.sin(a)*9,{own:.4});if(o>best){best=o;k=a;}}x=g.x+Math.cos(k)*9;z=g.z+Math.sin(k)*9;h=Math.atan2(g.x-x,g.z-z);}
  ui.card(null);ui.veil(true);setTimeout(()=>{G.riding?.releaseAll?.();P.pos.set(x,0,z);P.speed=0;P.heading=h;W.followCamera?.reset?.();G.followCam?.reset?.();ride.on=true;setTimeout(()=>ui.veil(false),350);},850);}

 /* ---- the bench ---- */
 let film=null;const eye=new T.Vector3(),look=new T.Vector3(),fov=camera.fov;
 /* Seen from behind the bench, out over the lake, with the horse standing beside it. at(x,y,z) counts from the bench. */
 const at=(o,x,y,z)=>o.set(x,y,z).applyAxisAngle(Y,B.look).add(bench.position);
 function lay(){
  G.riding?.releaseAll?.();P.speed=0;const out=change(r=>R.layOnBench(r,year()));if(!out)return false;
  endRide(true);film={t:0,out,side:1,fell:false,card:false,seen:false};ui.veil(true);G.sChime?.();return true;
 }
 function scene(dt){
  const f=film;f.t+=dt;
  if(!f.seen&&f.t>.85){f.seen=true;ui.film(true);ui.veil(false);
   // the horse stands on the side where there is more room, and looks at the water too
   let best=0;for(const s of [-1,1]){at(v,s*2.55,0,.1);const o=land.room(v.x,v.z,{own:.4});if(o>best){best=o;f.side=s;}}
   if(best>0){at(v,f.side*2.55,0,.1);P.pos.set(v.x,0,v.z);P.heading=B.look+f.side*-.16;P.speed=0;}}
  if(!f.fell&&f.t>4.4){f.fell=true;hers.visible=true;hers.userData.fall=0;[659,784,988,1319].forEach((n,i)=>G.beep?.(n,n,.7,'sine',.06,i*.28));}
  if(!f.card&&f.t>7.4){f.card=true;ui.card({title:WORDS.benchDone.title,lines:WORDS.benchDone.lines,buttons:[{label:WORDS.benchDone.go,main:true,go:()=>openYours(f.out)}]});}
 }
 function shoot(){
  const f=film;if(!f?.seen)return false;const k=ease(cl((f.t-1.6)/4.4)),s=-f.side,u=1-k,c=(a,b,d)=>u*u*a+2*u*k*b+k*k*d;   // from behind the bench round its end, until both letters lie in the light
  at(eye,s*c(.9,2.9,2.0),c(1.6,1.5,1.34),c(-2.6,-1.6,1.0));eye.y=Math.max(eye.y,ground(eye.x,eye.z)+.6);at(look,-s*(.6-.42*k),.72-.38*k,1.0*(1-k)-.05*k);
  camera.position.copy(eye);camera.lookAt(look);const wide=camera.aspect<.8?60:46;if(camera.fov!==wide){camera.fov=wide;camera.updateProjectionMatrix();}return true;
 }
 function cut(){film=null;ui.film(false);if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}W.followCamera?.reset?.();G.followCam?.reset?.();}
 G.on('camera',()=>shoot());
 function facts(){const s=S.fresh()||{},st=s.stats||{},n=v=>Number.isFinite(+v)?Math.max(0,Math.floor(+v)):0,bits=v=>{let c=0;for(v=n(v);v;v>>>=1)c+=v&1;return c;};
  return {horses:(s.horses||[]).filter(h=>h&&!h.egg).length,foals:n(st.foals),pet:petName(s),wild:n(st.tamedWild),lights:Object.values(s.wreathRoad?.lit||{}).reduce((a,v)=>a+bits(v),0),jumps:n(st.jumps),shoes:n(st.shoesFound),built:(s.decor||[]).length};}
 const petName=s=>{const key=(s.petList||[])[0],row=G.pets?.PETS3?.find(p=>p.key===key);return row?'Your '+row.name.toLowerCase():'';};
 const yoursHTML=()=>'<div class="ldSheet"><p>'+esc(FOR_YOU_START)+'</p>'+R.yourLines(FOR_YOU,facts()).map(l=>'<p>'+esc(l.text)+' <small>'+esc(l.who)+'</small></p>').join('')+'<p>'+esc(WORDS.yours.end)+'</p><div class="ldStamp">'+picture('hoof')+'<span>'+esc(signedBy(H.ridden?.()?.name||'Your horse'))+'</span></div></div>';
 function openYours(out){yours.visible=false;ui.paper({html:yoursHTML(),buttons:[{label:WORDS.close,main:true,go:()=>{cut();G.sGem?.();const all=[];if(out.gift)all.push(WORDS.gifts[out.gift]);if(out.ribbon)all.push(WORDS.clean);ui.card({title:WORDS.bed.title,lines:WORDS.bed.lines,gift:all.join(' '),buttons:[{label:WORDS.read,go:()=>read()},{label:WORDS.close,main:true}]});}}]});}

 /* ---- every frame ---- */
 function tick(dt){
  if(!(dt>0))dt=.016;dt=Math.min(dt,.1);clock+=dt;
  if(clock-looked>.22){looked=clock;lists();}
  if(waitCard&&clock>waitCard){waitCard=0;roundCard();}
  if(film)scene(dt);
  // the letter on its way; a wrong one touches the box and hops back
  if(flight){const f=flight;f.t+=dt/(f.ok?FLY:FLY*1.7);const k=cl(f.t),there=f.ok?ease(k):ease(k<.5?k*2:2-k*2);v.copy(f.b.mouth);if(!f.ok&&k>.5)saddle(f.from);v2.copy(f.from).lerp(v,there);v2.y+=Math.sin(there*Math.PI)*.62+(f.ok?0:Math.sin(k*Math.PI)*.12);flyer.visible=true;flyer.position.copy(v2);
   // it turns over once and goes in level, long side first
   flyer.rotation.set(-Math.PI/2+(1-there)*Math.PI*2*(f.ok||k<.5?1:-1),f.b.rot+Math.PI/2+(1-there)*1.4,0,'YXZ');flyer.scale.setScalar(f.ok&&k>.9?Math.max(.05,1-(k-.9)*8):1);if(k>=1)landed(f);}
  if(hers.userData.fall!==undefined){const k=hers.userData.fall=Math.min(1,hers.userData.fall+dt/1.1);onBench(hers,.24,.25+(1-k)*2);hers.position.y+=(1-ease(k))*.8;if(k>=1)delete hers.userData.fall;}
  const wind=clock*1.3;
  boxes.forEach((b,k)=>{
   if(b.rise){b.up=Math.min(1,b.up+dt*2.6);setFlag(k);if(b.up>=1)b.rise=false;}else if(!inBox(b)&&b.up>0&&!(flight?.b===b)){b.up=Math.max(0,b.up-dt*2);setFlag(k);}
   if(b.level===2&&b.fine){b.push*=Math.exp(-dt*1.1);b.fine.sign.rotation.x=.022*Math.sin(wind+b.phase*40)+.016*Math.sin(wind*2.3+b.phase*9)+b.push*.16*Math.sin(clock*7);b.fine.sign.updateMatrix();}});
  /* what is near, where next */
  const mode=state(),n=now(),g=ride.on?goal():null;let reach=null;
  if(mode==='ride'&&g&&!flight){
   if(n.step==='boxes'){const q=roundOf(n);if(Math.abs(P.speed||0)<=R.REACH.maxSpeed){const i=R.boxInReach({x:P.pos.x,z:P.pos.z,heading:P.heading},q.posts,k=>!R.inBox(rec,q.id,k));if(i!==null)reach={box:boxes.find(b=>b.q===q&&b.i===i)};}}
   else if(Math.abs(P.speed||0)<6&&hyp(g.x-P.pos.x,g.z-P.pos.z)<(g.hand?6:B.r))reach=g.hand?{hand:g.hand}:{bench:true};}
  const same=near&&reach&&near.box===reach.box&&near.hand===reach.hand&&near.bench===reach.bench;if(!same){near=reach;ui.go(near?near.box?WORDS.sign.post:near.hand?WORDS.sign.give:WORDS.sign.lay:null,!!near&&!near.box);}
  if((mode==='ride'||mode==='air')&&g){signIn-=dt;if(signIn<=0){signIn=.12;camera.getWorldDirection(v);const d=hyp(g.x-P.pos.x,g.z-P.pos.z),b=flight?.b||near?.box||(g.box&&d<13?g.box:null);
    ui.sign({name:g.name,how:mode==='air'&&d<45?WORDS.sign.land:g.box?b?WORDS.sign.near:WORDS.sign.metres(Math.round(d/5)*5):d<8?'':Math.round(d/5)*5+' m',picture:b?b.key:'',turn:wrap(Math.atan2(g.x-P.pos.x,g.z-P.pos.z)-Math.atan2(v.x,v.z))});bagNow(n.step==='boxes');}
   // far off the road for a while: the ride simply rests
   ride.quiet=hyp(g.x-P.pos.x,g.z-P.pos.z)>420?ride.quiet+dt:0;if(ride.quiet>25)endRide();}
  else if(ride.on){ui.sign(null);ui.bag(null);}
 }
 lists();benchShows();
 /* all the letters that were brought, page by page */
 function read(){const pages=self.album();ui.card(null);if(pages.length)ui.book(pages,WORDS.close);else ui.note(WORDS.album.none);}
 function again(){change(r=>R.startAgain(r));for(const b of boxes)b.rise=false;held=null;benchShows();}
 const self={tick,group,land,rounds,boxes,bench,ui,ride,startRide,endRide,goNow,justDid,pick,carry,onward,change,again,facts,yoursHTML,person,goal,now,mats,year,redraw(){looked=-9;},
  get rec(){return rec;},get near(){return near;},get held(){return held;},get flight(){return flight;},get bagOpen(){return ride.on&&now().step==='boxes'&&!busy();},order,
  read,get film(){return film;},
  /* the letters that are in their boxes, to be read again */
  album(){const out=[];for(const q of rounds){for(let i=0;i<q.boxes.length;i++)if(R.inBox(rec,q.id,i))out.push(sheet(LETTERS[q.boxes[i]],picture(q.boxes[i])));if(rec.hand[q.id]&&BY_HAND[q.id])out.push(sheet(BY_HAND[q.id]));}
   if(rec.wrote>=0&&rec.hand.pines)out.push(sheet([WORDS.people.wren,WORDS.write.sign,WORDS.write.lines[rec.wrote]]));if(rec.bench){out.push(sheet(TO_HER,picture('bench')));out.push(yoursHTML());}return out;},
  close(){if(film)cut();ui.dispose();group.traverse(o=>o.geometry?.dispose?.());group.removeFromParent();mats.dispose();}};
 return self;
}
