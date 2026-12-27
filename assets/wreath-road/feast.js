/* The Wreath Road, the winter feast of the valley. Loaded only between 21 December and
   6 January (or with ?feast=on). Snow has hidden the paths and the wild herd cannot find the
   way down to the hay; the player hangs wreaths with little lanterns along five stretches of
   road, and on the last evening the herd comes home between the lights.
   There is no clock, nothing can be missed, and every light stays where it was hung. */
import * as R from './rules.mjs?v=wreath-road-4';
import {survey} from './site.js?v=quick-load-1';
import * as Art from './art.js?v=christmas-fir-1';
import {createGlow,createPools} from './glow.js?v=wreath-road-4';
import {createSnowfall} from './snow.js?v=wreath-road-4';
import {createFeastUI} from './ui.js?v=hair-cuts-1';
import {WORDS} from './words.mjs?v=wreath-road-4';
const breathe=()=>new Promise(r=>setTimeout(r,0)),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,hyp=Math.hypot;
const wrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
export async function openFeast({G,lights,gifts,season}){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,S=G.save,scene=G.scene,camera=G.camera,ground=W.groundH;
 const group=new T.Group();group.name='Wreath Road';group.userData.collisionIgnore=true;
 const maps=await Art.loadArt(T);await breathe();
 const mats=Art.createFeastMaterials(T,maps),land=survey(G),{stretches}=land;await breathe();

 /* ---- what is remembered ---- */
 let rec=R.sanitizeWreaths(S.fresh()?.wreathRoad,stretches);
 function change(fn){let out,done=false;S.sync(s=>{const r=R.sanitizeWreaths(s.wreathRoad,stretches);out=fn(r);s.wreathRoad=r;rec=r;done=true;});if(!done)out=fn(rec);gifts?.refresh?.(rec);return out;}

 /* ---- every post ---- */
 const posts=[];stretches.forEach((q,si)=>q.posts.forEach((p,i)=>{const [x,z,rot]=p,y=ground(x,z),c=Math.cos(rot),s=Math.sin(rot),hx=x+c*Art.HOOK[0],hz=z-s*Art.HOOK[0],hy=y+Art.HOOK[1];
  posts.push({q,si,i,x,y,z,rot,hx,hy,hz,fy:hy+Art.FLAME[1],phase:(si*.37+i*.618)%1,burn:R.isLit(rec,q.id,i)?1:0,age:99,flying:false,far:1e9});}));
 const lit=p=>R.isLit(rec,p.q.id,p.i);

 /* ---- drawn in batches ---- */
 const FINE=2,NEAR=8,geo={},pile=fn=>{const p=new Art.Pile();fn(p);return p;};
 const simplePost=pile(p=>Art.buildPost(p,{fine:false,seed:2})),simpleHang=pile(p=>{Art.buildWreath(p,{fine:false,seed:5});Art.buildLantern(p,{fine:false});});
 geo.postNear=Art.layered(T,[pile(p=>Art.buildPost(p,{fine:true,seed:2})),simplePost]);await breathe();geo.postFar=simplePost.geometry(T);
 geo.hangNear=Art.layered(T,[pile(p=>{Art.buildWreath(p,{fine:true,seed:5});Art.buildLantern(p,{fine:true});}),simpleHang]);await breathe();
 geo.hangMid=Art.layered(T,[pile(p=>{Art.buildWreath(p,{fine:true,mid:true,seed:5});Art.buildLantern(p,{fine:true});}),simpleHang]);await breathe();
 geo.hangFar=simpleHang.geometry(T);geo.panes=pile(p=>Art.buildPanes(p)).geometry(T);await breathe();
 function batch(geometry,material,count,cast){const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4);a.setUsage(T.DynamicDrawUsage);geometry.setAttribute('lit',a);const m=new T.InstancedMesh(geometry,material,count);m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;m.raycast=()=>{};m.userData.collisionIgnore=true;m.userData.fineGroundCover=true;if(cast)Art.layers(m);group.add(m);return m;}
 const all=posts.length,B={postNear:batch(geo.postNear,mats.standing,NEAR,true),postFar:batch(geo.postFar,mats.standing,all,false),hangNear:batch(geo.hangNear,mats.hanging,FINE,true),hangMid:batch(geo.hangMid,mats.hanging,NEAR,true),hangFar:batch(geo.hangFar,mats.hanging,all,false),panes:batch(geo.panes,mats.glass,NEAR,false)};B.panes.renderOrder=4;
 for(const k in B)B[k].name='Wreath Road '+k;
 // the wreath on its way from the saddle to the hook
 const flyer=Art.layers(new T.Mesh(geo.hangNear,mats.plain));flyer.name='Wreath Road flying wreath';flyer.visible=false;flyer.castShadow=true;flyer.raycast=()=>{};group.add(flyer);
 const glow=createGlow(T,{max:420,uTime:mats.uTime});group.add(glow.mesh);
 const pools=createPools(T,{spots:posts.map(p=>[p.hx,p.hz]),heightAt:ground,uTime:mats.uTime,uDark:glow.uDark});
 for(let k=0;k<posts.length;k++){pools.lay(k);if(k%6===5)await breathe();}pools.done();group.add(pools.mesh);
 const snow=createSnowfall(T,{uTime:mats.uTime});group.add(snow.mesh);
 const extras=[];   // small lights of the dressed villages: {x,y,z,size,bright,phase}
 scene.add(group);

 const mtx=new T.Matrix4(),v=new T.Vector3(),v2=new T.Vector3(),col=new T.Color();
 let listsAt={x:1e9,z:1e9},dirty=true;
 const place=(m,k,p,hang)=>{mtx.makeRotationY(p.rot);if(hang)mtx.setPosition(p.hx,p.hy,p.hz);else mtx.setPosition(p.x,p.y,p.z);m.setMatrixAt(k,mtx);m.geometry.attributes.lit.setXYZW(k,p.burn,p.phase,p.age,0);};
 function lists(){
  const q=G.quality?.()||'high',near=q==='low'?2:q==='medium'?5:NEAR,reach=q==='low'?16:q==='medium'?24:34,see=q==='low'?130:230;listsAt={x:camera.position.x,z:camera.position.z};
  for(const p of posts)p.far=hyp(p.hx-listsAt.x,p.hz-listsAt.z);
  const order=posts.slice().sort((a,b)=>a.far-b.far);let pn=0,pf=0,hn=0,hm=0,hf=0,gn=0;
  order.forEach((p,k)=>{const close=k<near&&p.far<reach;if(p.far>see)return;place(close?B.postNear:B.postFar,close?pn++:pf++,p,false);if((lit(p)||p.burn>0)&&!p.flying)if(close){place(B.panes,gn++,p,true);if(hn<FINE&&p.far<9.5)place(B.hangNear,hn++,p,true);else place(B.hangMid,hm++,p,true);}else place(B.hangFar,hf++,p,true);});
  for(const [m,n] of [[B.postNear,pn],[B.postFar,pf],[B.hangNear,hn],[B.hangMid,hm],[B.hangFar,hf],[B.panes,gn]]){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;m.geometry.attributes.lit.needsUpdate=true;}
 }
 let hintAt=null,hintGlow=0;
 function shine(){
  glow.begin();let moved=false;
  posts.forEach((p,k)=>{if(p.burn>0&&!p.flying)glow.add(p.hx,p.fy,p.hz,.92,p.burn,p.phase);if(pools.set(k,p.flying?0:p.burn*.92))moved=true;});
  if(hintAt&&hintGlow>.01){const w=mats.uTime.value,b=hintGlow*(.62+.26*Math.sin(w*2.1));glow.add(hintAt.hx,hintAt.hy-.36,hintAt.hz,.95,b,.2,1,1);glow.add(hintAt.hx,hintAt.hy-.36,hintAt.hz,.34,b*.9,.2,1,1);}
  for(const e of extras)glow.add(e.x,e.y,e.z,e.size,e.bright,e.phase,e.cool||0);
  film?.shine?.(glow);glow.end();if(moved)pools.push();
 }

 /* ---- the two real lights go where the rider is ---- */
 const lamps=lights.map(l=>({l,at:null,k:0}));
 function light(dt,dark){
  const near=posts.filter(p=>p.burn>.05&&!p.flying).map(p=>[hyp(p.hx-P.pos.x,p.hz-P.pos.z),p]).filter(e=>e[0]<19).sort((a,b)=>a[0]-b[0]).slice(0,2).map(e=>e[1]),taken=gifts?.lampTaken?.()?1:0,free=lamps.slice(0,lamps.length-taken);
  for(const s of free){const still=near.includes(s.at);if(!still){s.k=Math.max(0,s.k-dt*3.2);if(s.k===0)s.at=near.find(p=>!free.some(o=>o.at===p))||null;}else s.k=Math.min(1,s.k+dt*2.2);
   if(s.at){s.l.position.set(s.at.hx,s.at.fy,s.at.hz);s.l.intensity=s.k*s.at.burn*dark*(7.4+.5*Math.sin(mats.uTime.value*9+s.at.phase*40));}else s.l.intensity=0;}
 }

 /* ---- the ride ---- */
 const ui=createFeastUI({onHang:hangNow,onStop:()=>endRide(),stopLabel:WORDS.stop});
 const ride={on:false,dusk:0,quiet:0};let near=null,film=null,filmModule=null;
 const busy=()=>!!(G.input?.blocked?.()||G.photoPause||G.cam?.isFree?.()||document.hidden||film?.running);
 const otherRide=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.roundup?.isActive?.()||G.trail?.ride||P.flying||(P.y||0)>1.2||G.worldPkg?.vehicle?.()||G.foalTale?.busy||G.letterDay?.feast?.ride.on);
 const now=()=>R.currentStretch(rec,stretches),state=()=>R.rideState({on:ride.on,film:film?.running,blocked:busy(),flying:P.flying,other:otherRide()});
 let hungAt=-9;const justHung=held=>{const yes=clock-hungAt<R.PRESS_REST;if(yes&&held)hungAt=clock;return yes;};
 function startRide(){if(film?.running)return;ride.on=true;ride.quiet=0;dirty=true;callHerd();}
 let called=false;const callHerd=()=>{if(called||now()&&now()!==stretches[stretches.length-1])return;called=true;filmModule||=import('./homecoming.js?v=wreath-road-4');filmModule.then(m=>m.preload(G)).catch(()=>{});};   // the horses are fetched while the last road is ridden
 function endRide(quiet){ride.on=false;ui.sign(null);if(!quiet)G.toast?.(WORDS.goodnight);}
 function hangNow(){
  if(!near||busy()||otherRide())return false;const p=near,out=change(r=>R.hang(r,stretches,p.q.id,p.i,season()));if(!out)return false;
  if(!ride.on)startRide();near=null;hungAt=clock;ui.reach(false);p.flying=true;p.fly=0;p.from=saddle(new T.Vector3());G.sChime?.();dirty=true;p.out=out;
  // each light of a stretch sings one step higher
  const scale=[523,587,659,784,880,988,1047,1175,1319,1568,1760,1976];const n=Math.min(scale.length-1,out.n-1);G.beep?.(scale[n],scale[n],.42,'sine',.11,.62);G.beep?.(scale[n]*1.5,scale[n]*1.5,.5,'sine',.05,.70);
  return true;
 }
 function saddle(o){const rig=H.RIG?.(),f=!P.onFoot&&(rig?.nativeSeatFollower||rig?.nativeContacts?.seatFollower);if(f?.getWorldPosition)f.getWorldPosition(o);else o.set(P.pos.x,ground(P.pos.x,P.pos.z)+(P.onFoot?1.1:1.5),P.pos.z);o.y+=.35;return o;}
 function landed(p){
  p.flying=false;p.age=0;p.burn=.02;p.growing=true;flyer.visible=false;dirty=true;const out=p.out;p.out=null;if(!out)return;
  if(!out.finished)return;
  const w=WORDS.done[out.id],gift=out.gift?WORDS.gifts[out.gift]:'';G.sGem?.();gifts?.refresh?.(rec);
  setTimeout(()=>{
   if(out.all){ui.card({title:w.title,lines:w.lines,gift,buttons:[{label:WORDS.meetHerd,main:true,go:()=>herd()},{label:WORDS.later,go:()=>endRide()}]});return;}
   callHerd();const next=now(),far=next?hyp(next.posts[0][0]-P.pos.x,next.posts[0][1]-P.pos.z):0,buttons=[{label:far>90?WORDS.rideBack:WORDS.rideOn,main:true,go:()=>{ride.on=true;}}];
   if(far>90)buttons.push({label:WORDS.bringMe,go:()=>carry(next)});else buttons.push({label:WORDS.enough,go:()=>endRide()});
   ui.card({title:w.title,lines:w.lines,gift,buttons,seconds:26});
  },900);
 }
 /* A long way back in the dark is lovely, but nobody has to ride it. */
 function carry(q){const p=q.line[0],a=q.line[Math.min(6,q.line.length-1)];ui.veil(true);setTimeout(()=>{G.riding?.releaseAll?.();P.pos.set(p[0],0,p[1]);P.speed=0;P.heading=Math.atan2(a[0]-p[0],a[1]-p[1]);W.followCamera?.reset?.();G.followCam?.reset?.();ride.on=true;setTimeout(()=>ui.veil(false),350);},850);}
 async function herd(){
  if(film?.running||!R.allDone(rec,stretches))return false;if(busy()&&!document.querySelector('#wreathPanel'))return false;
  ui.card(null);ui.reach(false);endRide(true);ui.veil(true);
  film?.dispose?.();film=null;if(!land.meadow){change(r=>R.herdHome(r,stretches,season()));ui.veil(false);ui.card({title:WORDS.home.title,lines:WORDS.home.lines,gift:WORDS.gifts.bell});return true;}   // a ranch built over to the last corner
  filmModule||=import('./homecoming.js?v=wreath-road-4');const [{createHomecoming}]=await Promise.all([filmModule,new Promise(r=>setTimeout(r,850))]);
  film=await createHomecoming({G,T,land,ui,mats,Art,group,posts,words:WORDS,setDay,onHome(){const out=change(r=>R.herdHome(r,stretches,season()));gifts?.refresh?.(rec);return out;},onEnd(){lists();}});film.start();return true;
 }

 /* ---- the evening ---- */
 function setDay(v){window._setDay?.(v);}
 function evening(dt){
  const q=now(),si=q?stretches.indexOf(q):4,share=q?R.litCount(rec,q)/q.posts.length:1,want=film?.running?film.day:R.duskFor(si,share),cur=G.time?.dayT?.()??want;let d=want-cur;d-=Math.round(d);
  if(!film?.running&&!R.holdsEvening(state()))return;
  const step=Math.min(Math.abs(d),dt*Math.max(.006,Math.min(.085,Math.abs(d)*.9)));setDay(cur+Math.sign(d)*step);
 }
 const darkness=()=>{const t=G.time?.dayT?.()??.5,e=-12+66*(.5-.5*Math.cos(t*Math.PI*2));return 1-cl((e-1)/15);};
 const skyTint=()=>{const f=scene.fog?.color;if(!f)return null;col.copy(f);const l=col.r*.3+col.g*.6+col.b*.1;return col.lerp(new T.Color(1,1,1),.22).multiplyScalar(l>.3?1.15:1.5);};

 let clock=0,signIn=0;
 function tick(dt,t){
  if(!(dt>0))dt=.016;dt=Math.min(dt,.1);clock+=dt;mats.uTime.value=clock%3600;
  const w=window._weather;if(w){if(w.mode==='rain')w.timer=0;else if(w.mode==='clear'&&w.timer<20)w.timer=90;}   // it is too cold for rain
  const dark=darkness();glow.uDark.value=.10+.90*dark;mats.uDark.value=.16+.84*dark;
  evening(dt);film?.tick?.(dt,clock);self.hint?.(dt);
  /* hanging */
  for(const p of posts){
   if(p.flying){p.fly+=dt/.62;const k=cl(p.fly),e=k*k*(3-2*k);v.set(p.hx,p.hy,p.hz);v2.copy(p.from).lerp(v,e);v2.y+=Math.sin(e*Math.PI)*.75;flyer.visible=true;flyer.position.copy(v2);flyer.rotation.set((1-e)*-1.1,p.rot+(1-e)*2.2,0);flyer.scale.setScalar(.72+.28*e);mats.plain.userData.lit.value.set(e*.5,p.phase,99,0);if(k>=1)landed(p);dirty=true;continue;}
   if(p.age<9){p.age+=dt;dirty=true;if(p.age>=9)p.age=99;}
   if(p.growing){p.burn=Math.min(1,p.burn+dt*(p.burn<.3?.55:1.05));if(p.burn>=1)p.growing=false;dirty=true;}
   else if(!lit(p)&&p.burn>0){p.burn=Math.max(0,p.burn-dt);dirty=true;}
  }
  /* what is near, where next */
  const q=now(),quiet=busy()||otherRide(),mode=state(),air=mode==='air';let reach=null;
  if(q&&!quiet&&Math.abs(P.speed||0)<=R.REACH.maxSpeed+4){const hit=R.postInReach({x:P.pos.x,z:P.pos.z,heading:P.heading},q.posts,rec,q.id);if(hit)reach=posts.find(p=>p.q===q&&p.i===hit.i);}
  if(reach!==near){near=reach;ui.reach(!!near);}
  const target=ride.on&&q&&!film?.running?R.nextPost(P.pos,q.posts,rec,q.id):null,hp=target===null?null:posts.find(p=>p.q===q&&p.i===target);
  if(hp!==hintAt){if(hintGlow>.02)hintGlow=Math.max(0,hintGlow-dt*3);else{hintAt=hp;}}else hintGlow=Math.min(1,hintGlow+dt*1.2);
  if((mode==='ride'||air)&&hp){signIn-=dt;if(signIn<=0){signIn=.12;camera.getWorldDirection(v);const yaw=Math.atan2(v.x,v.z),d=hyp(hp.x-P.pos.x,hp.z-P.pos.z);ui.sign({name:q.name,how:near?WORDS.here:air&&d<45?WORDS.land:d<14?WORDS.close:WORDS.metres(Math.round(d/5)*5),turn:wrap(Math.atan2(hp.x-P.pos.x,hp.z-P.pos.z)-yaw),lit:q.posts.map((_,i)=>R.isLit(rec,q.id,i))});}
   // far off the road for a while: the ride simply rests
   const off=hyp(hp.x-P.pos.x,hp.z-P.pos.z)>330;ride.quiet=off?ride.quiet+dt:0;if(ride.quiet>25)endRide();}
  else if(ride.on&&!film?.running)ui.sign(null);
  /* draw */
  if(dirty||hyp(camera.position.x-listsAt.x,camera.position.z-listsAt.z)>1.6){lists();dirty=false;}
  shine();light(dt,dark);
  const indoors=document.body.classList.contains('se-screen-open')||document.body.classList.contains('summoning');
  snow.tick(dt,{camera,want:indoors?0:1,sky:skyTint(),quality:G.quality?.()||'high',height:G.renderer?.domElement?.height||900,lights:lamps.map(s=>s.l.intensity>.05?v4(s):null)});
 }
 const v4s=lamps.map(()=>new T.Vector4()),v4=s=>{const i=lamps.indexOf(s),l=s.l;return v4s[i].set(l.position.x,l.position.y,l.position.z,Math.min(3,l.intensity*.36));};
 lists();shine();pools.push();

 const self={tick,gifts,group,stretches,land,posts,extras,mats,maps,Art,ui,ride,startRide,endRide,herd,hangNow,justHung,change,words:WORDS,carry,get rec(){return rec;},get near(){return near;},get film(){return film;},now,lists,glow,pools,snow,batches:B,redraw(){dirty=true;},
  relight(r){rec=R.sanitizeWreaths(r,stretches);for(const p of posts){p.burn=lit(p)?1:0;p.age=99;p.flying=false;p.growing=false;}dirty=true;},
  close(){film?.dispose?.();self.undress?.();ui.dispose();group.removeFromParent();for(const s of lamps)s.l.intensity=0;for(const k in geo)geo[k].dispose();glow.dispose();pools.dispose();snow.dispose();self.twigs?.dispose();mats.dispose();}};
 return self;
}
