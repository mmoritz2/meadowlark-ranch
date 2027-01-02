/* Feature package 'house': the farmhouse of the ranch somebody lives on can be walked into, and furnished. This file holds the door, what
   is kept (s.rooms), the way the camera moves indoors and what the things in the room do; the room itself is in assets/house/ and is only
   fetched when somebody comes near the door. */
import * as K from '../house/plan.mjs?v=1';
import {HOMES,MEADOW} from '../homes/plan.mjs?v=3';
export const id='house';
/** the front door of each house in the valley: from the middle of the house, before it is turned, and how far the step or the porch goes out */
const FRONT={meadowlark:[.35,2.7,1.9],windfall:[0,3.2,1.7],sundown:[0,1.8,3.3],firelight:[0,4.25,4.2],loon:[0,3.0,2.4],barleyfold:[0,3.2,2.1]};
export const DOORS=Object.entries(FRONT).map(([ranch,[u,v,out]])=>{const h=ranch==='meadowlark'?MEADOW.house:HOMES[ranch].house,c=Math.cos(h.turn),q=Math.sin(h.turn),at=(a,b)=>[h.x+a*c+b*q,h.z-a*q+b*c],[x,z]=at(u,v+.15),[ox,oz]=at(u,v+out+1.1);return {ranch,x,z,ox,oz,turn:h.turn,view:{x:h.x,z:h.z,up:ranch==='sundown'?4.4:2.1}};});   // a hill stands right behind the hacienda: look out over it
export function install(G){
 const T=G.THREE,S=G.save,W=G.world,H=G.horse,P=H?.player,F=()=>G.onFoot;if(!P||!W?.addThing)return;
 let house=null,page=null,coming=null,failed=0,rec=null,busy=false,ranch=null,slow=0,back=null,veil=null;
 const kept=()=>rec||=K.clean(S.fresh()?.rooms),write=fn=>{let r=null;S.sync(s=>{const k=K.clean(s.rooms);if(fn(k,s)===false)return;s.rooms=k;r=k;});if(r)rec=r;return r;};
 const roomOf=id=>kept().r[id]||K.startRoom(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const engaged=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.photoStudio?.on||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||P.flying);

 /* ---- fetched when needed ---- */
 const load=()=>house?Promise.resolve(house):coming||=import('../house/world.js?v=dragon-family-1').then(m=>m.createHouse({G,onIn(){look();},onOut(){page?.close?.();back=null;}})).then(made=>house=made).catch(e=>{console.warn('house',e);failed++;return null;}).finally(()=>{coming=null;});
 /** the room of a ranch: its walls, its floor and everything in it */
 function furnish(id){const r=roomOf(id);ranch=id;house.room.setStyle(r.w,r.f);house.pieces.clear();for(const q of r.p)house.pieces.put({...q});}

 /** whoever comes near the door has the room made ready, so that it opens at once */
 let ready=null;function prepare(id){if(ready||house||coming||busy||failed>2||engaged())return;ready=load().then(async h=>{if(!h||h.on||busy)return;furnish(id);await h.warm();}).catch(()=>{}).finally(()=>{ready=null;});}

 /* ---- in and out ---- */
 function cover(v,words='Wiping your boots…'){if(!veil){veil=document.createElement('div');veil.id='hsVeil';veil.style.cssText='position:fixed;inset:0;z-index:58;display:grid;place-items:center;background:#1b140e;color:#e9d9b8;font:700 19px/1.4 Lora,Georgia,serif;opacity:0;pointer-events:none;transition:opacity .4s ease';veil.innerHTML='<span style="opacity:0;transition:opacity .5s ease"></span>';document.body.append(veil);}clearTimeout(slow);const w=veil.firstChild;w.style.opacity=0;if(v)slow=setTimeout(()=>{w.textContent=words;w.style.opacity=1;},1300);veil.style.opacity=v;return wait(v?430:60);}
 function put(x,z,h){P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;cam.on=false;G.followCam?.reset?.();}
 const owned=id=>{const s0=(S.look||S.fresh)();return id==='meadowlark'||!!s0?.ranches?.owned?.includes(id);};
 async function enter(id=G.ranch?.homeId?.(S.fresh())||'meadowlark',door=DOORS.find(q=>q.ranch===id)){
  if(busy||house?.on||engaged())return false;if(!F()?.on&&!F()?.dismount?.())return false;busy=true;G.riding?.lock?.('house',true);
  try{await cover(1);const h=await load();if(!h){G.toast?.('The key sticks. Try again in a moment.');return false;}furnish(id);back=door?{x:door.ox,z:door.oz,h:door.turn}:{x:P.pos.x,z:P.pos.z,h:P.heading+Math.PI};if(!kept().seen)write(k=>{k.seen=1;});house.at=door?.view||null;house.turn=door?.turn||0;await house.warm();house.photograph();
   const o=K.OFFSET,q=K.DOOR.in;put(o[0]+q.x,o[2]+q.z,q.h);house.tick(1/60);house.environment(0,true);await wait(120);await cover(0);return true;}
  finally{busy=false;G.riding?.lock?.('house',false);if(veil)veil.style.opacity=0;}}
 /** a horse left right before the door waits a few steps to the side, so that one does not walk into it on the way out */
 function aside(b){const e=F()?.entity?.();if(!e||Math.hypot(e.x-b.x,e.z-b.z)>3.4)return 0;const v=new T.Vector3(),
   fence=(x,z)=>(W.walls||[]).some(w=>{const a=w.x2-w.x1,c=w.z2-w.z1,l=a*a+c*c||1,t=T.MathUtils.clamp(((x-w.x1)*a+(z-w.z1)*c)/l,0,1),n=(px,pz)=>a*(pz-w.z1)-c*(px-w.x1);return Math.hypot(x-w.x1-t*a,z-w.z1-t*c)<.55||t>0&&t<1&&n(x,z)*n(b.x,b.z)<0;}),
   full=(x,z)=>{const y=W.groundH(x,z);if(F().waterAt?.(x,z)?.depth||fence(x,z))return true;v.set(x,0,z);W.solidWorld?.resolve?.(v,{bottom:y+.38,top:y+2.3,radius:.5,previous:v.clone()});return Math.hypot(v.x-x,v.z-z)>.05||(W.colliders||[]).some(o=>Math.hypot(o.x-x,o.z-z)<(o.r||0)+.45&&Math.hypot(o.x-e.x,o.z-e.z)>1.6);};
  const c=Math.cos(b.h),q=Math.sin(b.h);for(const [u,f,way]of[[3,.4,0],[-3,.4,0],[3.6,1.6,0],[-3.6,1.6,0],[3.1,0,1],[-3.1,0,1],[2.8,3,0],[-2.8,3,0]]){const x=b.x+c*u+q*f,z=b.z-q*u+c*f,h=b.h+way*Math.sign(u)*Math.PI/2;if([-1.1,-.4,.4,1.1].some(k=>full(x+Math.sin(h)*k,z+Math.cos(h)*k)))continue;e.x=x;e.z=z;e.heading=h;return Math.sign(u);}return 0;}
 /** which way one looks on coming out: away from the door, or so far to the side that the camera has room beside the porch */
 function gaze(b,side){const y=W.groundH(b.x,b.z),at=new T.Vector3(b.x,y+1.22,b.z),eye=new T.Vector3(),safe=new T.Vector3();let best=b.h,most=0;for(const a of[0,.6,1.1,1.57,2.1,2.7])for(const k of a?side?[side]:[1,-1]:[1]){const h=b.h+a*k;eye.set(b.x-Math.sin(h)*3.3,y+1.95,b.z-Math.cos(h)*3.3);safe.copy(eye);W.followCamera?.resolve?.(at,eye,safe);let free=safe.distanceTo(at)/eye.distanceTo(at);for(const o of W.colliders||[]){const t=((o.x-at.x)*(eye.x-at.x)+(o.z-at.z)*(eye.z-at.z))/10.9;if(t>.1&&t<1.1&&Math.hypot(at.x+(eye.x-at.x)*t-o.x,at.z+(eye.z-at.z)*t-o.z)<(o.r||0)+.1&&(o.height??2)>1.5)free=Math.min(free,t);}if(free>.93)return h;if(free>most+.08){most=free;best=h;}}return best;}
 async function leave(){if(busy||!house?.on)return false;busy=true;G.riding?.lock?.('house',true);F()?.standUp?.(true);const b=back||{x:0,z:5,h:0};try{await cover(1,'Closing the door behind you…');const side=aside(b);put(b.x,b.z,gaze(b,side));house.tick(1/60);await wait(200);await cover(0);return true;}finally{busy=false;G.riding?.lock?.('house',false);if(veil)veil.style.opacity=0;}}

 /* ---- the camera indoors: behind the rider, inside the four walls, and round to a side where there is room ---- */
 const cam={on:false,yaw:0,side:0,dist:2.6,eye:new T.Vector3(),at:new T.Vector3()},turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const HALF=[K.ROOM.w/2-.32,K.ROOM.d/2-.32];
 /** how far one can go back from (x,z) in a direction before a wall, the chimney or something tall is there */
 function clear(x,z,dx,dz,y){let t=9;if(dx>1e-5)t=Math.min(t,(HALF[0]-x)/dx);if(dx<-1e-5)t=Math.min(t,(-HALF[0]-x)/dx);if(dz>1e-5)t=Math.min(t,(HALF[1]-z)/dz);if(dz<-1e-5)t=Math.min(t,(-HALF[1]-z)/dz);
  const hit=(cx,cz,a,w,d)=>{const c=Math.cos(a),s=Math.sin(a),px=x-cx,pz=z-cz,u=px*c-pz*s,v=px*s+pz*c,du=dx*c-dz*s,dv=dx*s+dz*c;let n=0,f=9;for(const [p,q,m]of[[u,du,w],[v,dv,d]]){if(Math.abs(q)<1e-6){if(Math.abs(p)>m)return;continue;}const a1=(-m-p)/q,a2=(m-p)/q;n=Math.max(n,Math.min(a1,a2));f=Math.min(f,Math.max(a1,a2));}if(n<f&&n>0)t=Math.min(t,n);};
  hit(K.HEARTH.x,-K.ROOM.d/2+K.HEARTH.deep/2,0,K.HEARTH.w/2+.15,K.HEARTH.deep/2+.15);for(const o of house.pieces.all)if(o.q.place==='f'&&o.q.size[1]>y-.35)hit(o.r.x/100,o.r.z/100,K.angle(o.r.t),o.q.size[0]/2+.14,o.q.size[2]/2+.14);return Math.max(0,t);}
 G.on('camera',c=>{if(!house?.on)return false;const C=G.camera,dt=Math.min(c.dt||.016,.1);if(page?.camera?.(C,dt)){house.open(C);cam.on=false;return true;}if(C.near!==.12){C.near=.12;C.updateProjectionMatrix();}
  const p=house.local(P.pos),O=W.camOrbit,sit=F()?.sitting,fresh=!cam.on;if(fresh){cam.on=true;cam.yaw=P.heading;cam.side=0;}
  cam.yaw+=turn(P.heading-cam.yaw)*(1-Math.exp(-(1.5+Math.abs(P.speed)*1.1)*dt));
  const pitch=T.MathUtils.clamp((O?.pitch??.27)-.02,.04,.75),want=T.MathUtils.clamp((O?.dist??6.2)*.47,1.7,4.2),y=1.2-(F()?.seated||0)*.32,base=cam.yaw+(O?.yaw||0)+(sit&&!sit.stand?(sit.view??2.55):0);
  /* look round for the side with the most room, but not without need */
  let best=0,cost=1e9;for(let k=-14;k<=14;k++){const a=k*.2,f=base+a,l=clear(p.x,p.z,-Math.sin(f),-Math.cos(f),y+want*Math.sin(pitch)),q=Math.max(0,want*Math.cos(pitch)-l)*.8+Math.abs(a)*.5+Math.abs(a-cam.side)*.22+(l<1.1?1.5:0);if(q<cost){cost=q;best=a;}}
  cam.side+=(best-cam.side)*(fresh?1:1-Math.exp(-2.4*dt));const f=base+cam.side,far=Math.min(want*Math.cos(pitch),Math.max(.55,clear(p.x,p.z,-Math.sin(f),-Math.cos(f),y+want*Math.sin(pitch))));
  cam.dist+=(far-cam.dist)*(fresh?1:1-Math.exp(-(far<cam.dist?14:3)*dt));const d=cam.dist,lift=Math.max(want*Math.sin(pitch),(1.5-d)*.9);
  cam.at.set(P.pos.x,y+Math.min(.12,d*.05),P.pos.z);cam.eye.set(P.pos.x-Math.sin(f)*d,Math.min(K.ROOM.h-.34,y+lift),P.pos.z-Math.cos(f)*d);cam.eye.x=T.MathUtils.clamp(cam.eye.x,K.OFFSET[0]-HALF[0],K.OFFSET[0]+HALF[0]);cam.eye.z=T.MathUtils.clamp(cam.eye.z,K.OFFSET[2]-HALF[1],K.OFFSET[2]+HALF[1]);C.position.copy(cam.eye);C.lookAt(cam.at);const fov=60;if(Math.abs(C.fov-fov)>.05){C.fov=fov;C.updateProjectionMatrix();}house.open(C);return true;});

 /* ---- furnishing it ---- */
 const price=(kind,k)=>(kind==='wall'?K.wallOf(k):K.floorOf(k)).price,pay=n=>{let ok=false;S.sync(s=>{if((s.coins||0)<n)return;s.coins-=n;ok=true;});if(ok){G.money?.refreshWallet?.();G.sChime?.();}return ok;};
 const coins=()=>S.fresh()?.coins||0,setRoom=fn=>write(k=>{const r=k.r[ranch]||=K.startRoom(ranch);fn(r,k);});
 const kit={G,coins,name:()=>'Your room at '+(G.ranch?.RANCHES?.find?.(r=>r.id===ranch)?.label||'the ranch').replace(/ Ranch$/,''),keep:rows=>setRoom(r=>{r.p=rows;}),have:id=>kept().shed[id]||0,shed:(id,by)=>write(k=>{const n=(k.shed[id]||0)+by;if(n>0)k.shed[id]=n;else delete k.shed[id];}),pay:id=>pay(K.pieceOf(id).price),
  owns:(kind,k)=>!price(kind,k)||K.startRoom(ranch)[kind==='wall'?'w':'f']===k||kept()[kind==='wall'?'walls':'floors'].includes(k),
  style(kind,k,buy){if(kind){if(buy&&!kit.owns(kind,k)){if(!pay(price(kind,k)))return false;write(q=>{const l=kind==='wall'?q.walls:q.floors;if(!l.includes(k))l.push(k);});}if(!kit.owns(kind,k))return false;setRoom(r=>{r[kind==='wall'?'w':'f']=k;});}const r=roomOf(ranch);house.room.setStyle(r.w,r.f);return true;},
  horses:()=>(S.fresh()?.horses||[]).filter(h=>h&&!h.egg&&h.id).map(h=>({id:h.id,name:h.name})),onClose(){look();G.run('houseFurnished',{ranch,comfort:K.comfort(roomOf(ranch).p)});}};
 async function openPage(){if(busy||!house?.on||page?.on)return false;if(!page){const m=await import('../house/page.js?v=1');page||=m.createPage({G,house,kit});}F()?.standUp?.(true);P.speed=0;page.open();look();return true;}

 /* ---- what one can do in the room: whatever is nearest answers to E ---- */
 const say=(t)=>G.toast?.(t),tune=(l,type='triangle',v=.05)=>{let t=0;for(const [f,d]of l){if(f)G.beep?.(f,f,d*1.6,type,v,t);t+=d;}};
 const HOURS=['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven'];
 function clockWords(){const h=(G.time?.dayT?.()??.5)*24,q=Math.round(h*4)%96,n=Math.floor(q/4),m=q%4,hour=HOURS[(n+(m===3?1:0))%12],part=n<5?'at night':n<12?'in the morning':n<18?'in the afternoon':n<22?'in the evening':'at night';return ['It is '+hour+" o'clock "+part+'.','It is a quarter past '+hour+' '+part+'.','It is half past '+hour+' '+part+'.','It is a quarter to '+hour+' '+part+'.'][m];}
 const PAGES=['A horse can sleep standing up. Its legs have a catch that holds them straight.','But to dream, a horse has to lie down. Half an hour a day is enough.','A foal can stand within an hour or two of being born, and run the next day.','Horses breathe only through the nose, never through the mouth.','A horse has sixteen muscles in each ear and can turn them half way round, one at a time.','A horse sees nearly all the way round. Only right behind it and right under its nose it sees nothing.','A horse remembers a friend for years, and so does it remember who was unkind.','Horses groom each other on the neck and the withers, just where they cannot reach themselves.','You can tell a horse is pleased by its soft lips and its ears hanging loose to the sides.','The whiskers round the mouth tell a horse in the dark how far away its food is.'];let leaf=0;
 const TUNE=[[392,.24],[440,.24],[494,.36],[392,.24],[587,.36],[494,.48],[440,.24],[494,.24],[440,.24],[392,.72]];
 const word=o=>/chandelier|lantern/.test(o.q.id)?o.q.id==='chandelier'?'the candles':'the lantern':'the lamp';
 function flip(o){if(o.r.off)delete o.r.off;else o.r.off=1;kit.keep(house.pieces.all.map(q=>({...q.r})));G.beep?.(o.r.off?320:520,o.r.off?240:660,.09,'sine',.04);}
 function sitOn(o,u=0){const a=K.angle(o.r.t),[fwd,high,wide]=o.q.seat,w=Math.max(-wide/2,Math.min(wide/2,u)),q=K.OFFSET,x=q[0]+o.r.x/100+w*Math.cos(a)+fwd*Math.sin(a),z=q[2]+o.r.z/100-w*Math.sin(a)+fwd*Math.cos(a);
  const spot={x,z,h:a,seat:high,floor:q[1],view:2.55,piece:o};if(o.q.rock)spot.move=(t,k)=>rocking(t,k);return F()?.sit?.(spot);}
 const rocking=(t,k=0)=>({pitch:Math.sin(t*2.2)*.085*k,y:0,z:Math.sin(t*2.2)*.03*k,feet:0});let rock=null;
 async function sleep(o){if(busy)return;busy=true;G.riding?.lock?.('house',true);const day=1+Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4-Date.UTC(2026,11,1))/864e5)%998,c=K.comfort(roomOf(ranch).p),first=kept().slept!==day;
  try{if(o.q.seat)sitOn(o);await wait(o.q.seat?1500:300);await cover(1,'Good night…');F()?.standUp?.(true);G.time?.setDay?.(.215);G.weather?.snap?.('clear');await wait(260);house.again([0,1,2,3]);house.tick(1/60);house.environment(0,true);if(first){const gift=K.MORNING[c.hearts]||0;write((k,s)=>{k.slept=day;if(gift)s.coins=(s.coins||0)+gift;});G.money?.refreshWallet?.();}await wait(700);await cover(0);
   const g=first?K.MORNING[c.hearts]||0:0;say('Good morning! The sun is up, and you slept '+(c.hearts>3?'like a foal in the hay':c.hearts>1?'well':'quite well')+'.'+(g?' +'+g+' 🪙':''));G.run('houseSlept',{ranch,first,hearts:c.hearts});}
  finally{busy=false;G.riding?.lock?.('house',false);if(veil)veil.style.opacity=0;}}
 /** everything within reach: [how far, what the button says, what it does] */
 function around(){const p=house.local(P.pos),out=[],dir=[Math.sin(P.heading),Math.cos(P.heading)],add=(x,z,r,label,use,k=1)=>{const dx=x-p.x,dz=z-p.z,d=Math.max(0,Math.hypot(dx,dz)-r);if(d<1.15*k)out.push([d-.35*((dx*dir[0]+dz*dir[1])/(Math.hypot(dx,dz)||1)),label,use]);};
  add(K.DOOR.x,K.DOOR.z,.25,'Go outside (E)',leave);add(K.HEARTH.x,-K.ROOM.d/2+K.HEARTH.deep,.75,house.fire?'Let the fire go out (E)':'Light the fire (E)',()=>{house.fire=!house.fire;G.beep?.(house.fire?180:260,house.fire?320:120,.3,'sawtooth',.02);},.8);
  for(const o of house.pieces.all){const q=o.q,x=o.r.x/100,z=o.r.z/100,r=Math.min(q.size[0],q.size[2])/2;
   if(q.seat&&!q.bed){const a=K.angle(o.r.t),c=Math.cos(a),s=Math.sin(a),u=Math.max(-q.seat[2]/2,Math.min(q.seat[2]/2,(p.x-x)*c-(p.z-z)*s));add(x+u*c,z-u*s,r,'Sit down (E)',()=>sitOn(o,u));}
   if(q.bed){const a=K.angle(o.r.t),w=Math.max(q.size[0],q.size[2])/2-r,c=Math.cos(a),s=Math.sin(a),long=q.size[0]>q.size[2],u=Math.max(-w,Math.min(w,long?(p.x-x)*c-(p.z-z)*s:(p.x-x)*s+(p.z-z)*c));add(long?x+u*c:x+u*s,long?z-u*s:z+u*c,r,'Sleep until morning (E)',()=>sleep(o));}
   if(q.glow)add(x,z,q.place==='c'?.3:r,(o.r.off?'Light ':'Put out ')+word(o)+' (E)',()=>flip(o),q.place==='c'?.7:.9);if(q.fire)add(x,z,r,o.r.off?'Light the stove (E)':'Let the stove go out (E)',()=>flip(o));
   if(q.does==='clock')add(x,z,r,'What time is it? (E)',()=>say(clockWords()));if(q.does==='look')add(x,z,.3,'Look in the mirror (E)',()=>G.wardrobe?.openChar?.());if(q.does==='tune')add(x,z,.3,'Play a little tune (E)',()=>tune(TUNE));
   if(q.id==='books')add(x,z,.2,'Open the old books (E)',()=>say(PAGES[leaf++%PAGES.length]));if(/^cake_/.test(q.id))add(x,z,.15,'Have a piece of cake (E)',()=>say(q.id==='cake_carrot'?'Carrot cake. Your horse can smell it through the door.':'Berries, cream, and not a crumb left on the plate.'),.8);if(q.id==='tea')add(x,z,.3,'Pour some tea (E)',()=>say('Rose hip tea, still hot. For a moment nobody wants anything from you.'),.8);}
  return out.sort((a,b)=>a[0]-b[0])[0]||null;}
 let best=null,scan=0;const quietHere=()=>busy||page?.on||G.wardrobe?.charState?.()?.open;
 W.addThing({kind:'house',id:'house_inside',x:0,z:0,g:null,reach:.5,first:true,tick:(dt,t)=>{if(!house?.on){t.x=t.z=1e6;return;}t.x=P.pos.x;t.z=P.pos.z;scan-=dt;if(scan<=0){scan=.12;best=quietHere()?null:F()?.sitting?[0,'Get up (E)',()=>F().standUp()]:around();}},label:()=>house?.on&&!quietHere()?best?.[1]||'':'',use:()=>{if(house?.on&&!quietHere())best?.[2]?.();}});

/* ---- the front doors in the valley ---- */
 for(const d of DOORS){let wait0=0;W.addThing({kind:'house',id:'house_'+d.ranch,x:1e6,z:1e6,g:null,reach:FRONT[d.ranch][2]+1.3,tick:(dt,t)=>{wait0-=dt;if(wait0>0)return;wait0=.5;const open=!house?.on&&owned(d.ranch);t.x=open?d.x:1e6;t.z=open?d.z:1e6;if(open&&!house&&Math.hypot(d.x-P.pos.x,d.z-P.pos.z)<21&&Math.abs(P.speed)<9)prepare(d.ranch);},label:()=>busy?'':'Go into the house (E)',use:()=>{if(owned(d.ranch))enter(d.ranch,d);}});}

 /* ---- the button ---- */
 let btn=null;function look(){if(!btn){const css=document.createElement('style');css.textContent=`#hsBtn{position:fixed;right:calc(24px + env(safe-area-inset-right));bottom:calc(24px + env(safe-area-inset-bottom));z-index:7;display:none;align-items:center;gap:10px;min-height:54px;padding:0 22px 0 17px;border:0;border-radius:27px;background:rgba(251,245,229,.96);color:#33241a;font:800 17px/1 Nunito,system-ui,sans-serif;box-shadow:0 8px 26px rgba(10,14,8,.34);cursor:pointer;touch-action:manipulation}#hsBtn:hover{background:#fffdf6}#hsBtn:focus-visible{outline:3px solid #d8902c;outline-offset:3px}#hsBtn svg{width:27px;height:27px}body.in-house:not(.hs-page):not(.se-ov-open) #hsBtn{display:flex}
body.in-house :is(#mini,#mkMiniPlate,#seNavPlate,#seNorth,#seMount,#seWhistle,#whistleBtn,#seJump,#jumpBtn,#seWay,#seRidePace,#leadBtn,#flyBtn,#breathBtn,#statusCard,#stamWrap,#rushQuick,#turnHint,#ftWay,#seGoal,#questTrack,#tGal,#tSpr,#tTrick,#tJump){display:none!important}
@media(max-width:760px),(max-height:500px){#hsBtn{right:calc(14px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));min-height:50px;padding:0 17px 0 13px;font-size:16px}}`;document.head.appendChild(css);
   btn=document.createElement('button');btn.id='hsBtn';btn.type='button';btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11V8.4A2.4 2.4 0 0 1 7.4 6h9.2A2.4 2.4 0 0 1 19 8.4V11"/><path d="M3 13a2 2 0 0 1 4 0v1.6h10V13a2 2 0 0 1 4 0v4.6H3z"/><path d="M5.4 17.6v1.6M18.6 17.6v1.6"/></svg>Furnish';btn.addEventListener('click',e=>{e.stopPropagation();openPage();});document.body.append(btn);}}

 /* ---- every moment ---- */
 G.on('lighting',dt=>{dt=Math.min(typeof dt==='number'?dt:.016,.1);if(!house||!(dt>0))return;house.tick(dt);if(!house.on)return;
  const m=F()?.sitting?.piece;if(m?.q?.rock||rock){const live=m?.q?.rock?F().seatMotion?.():null;rock=live?{o:m,ph:live.ph,k:live.amt}:rock&&{...rock,ph:rock.ph+dt,k:rock.k*Math.exp(-dt*.75)};if(rock){const q=rocking(rock.ph,rock.k),g=rock.o.g,a=K.angle(rock.o.r.t);g.rotation.order='YXZ';g.rotation.x=q.pitch;g.position.x=rock.o.r.x/100+Math.sin(a)*q.z;g.position.z=rock.o.r.z/100+Math.cos(a)*q.z;if(!live&&rock.k<.01){house.pieces.pose(rock.o);rock=null;}}}});
 G.on('key',e=>{if(!house?.on||e.repeat||page?.on)return false;if(e.code==='KeyB'){openPage();return true;}return false;});
 const inside=()=>!!house?.on;
 const gate=kind=>{if(!inside())return;G.toast?.(kind==='flight'?'Not under this roof.':'First go out of the door.');return true;};G.on('activityGate',gate);G.on('courseGate',()=>gate('course'));G.on('travelGate',()=>busy?true:undefined);
 G.on('netPos',p=>{if(!inside()||!back)return;p.x=+back.x.toFixed(2);p.z=+back.z.toFixed(2);});
 G.on('ride',r=>{if(!inside())return;if(busy){r.target=0;r.noJump=true;}else{r.noJump=true;if(r.target>2.6)r.target=2.6;}});
 G.on('escape',()=>{if(page?.on){page.close();return true;}});
 /* ---- the key, and what a good room is worth ---- */
 function post(){const s0=S.fresh();if(!s0||s0.story?.era===2&&(s0.story.idx||0)<3)return;const l=K.letterDue(s0,kept());if(l&&!(s0.inbox||[]).some(q=>q.id===l.id)){S.sync(q=>{G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});G.toast?.('A letter from Wren is in your inbox.');}}
 G.on('interval30',post);G.on('boot',()=>setTimeout(()=>{rec=null;post();},17000));
 G.quest?.addAch?.({id:'homesweet',icon:'🏠',label:'Home sweet home',desc:'Furnish one of your rooms until all five hearts are red',v:s=>K.bestHearts(s.rooms),goal:5,r:{g:4,c:300}});
 S.ensure?.(s=>{if(s.rooms!==undefined)s.rooms=K.clean(s.rooms);});G.on('rebuild',()=>{rec=null;});
 G.house={K,DOORS,load,post,enter,leave,kept,write,furnish,openPage,around,sleep,sitOn,cam,kit,get house(){return house;},get page(){return page;},get on(){return inside();},get busy(){return busy;},get ranch(){return ranch;},/** whoever comes along waits at the door */get alone(){return inside()&&back?{x:back.x,z:back.z}:null;}};
}
