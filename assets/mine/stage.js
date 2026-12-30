/* What happens in the old mine: five stones that sing, a lake that wakes, somebody shy who comes out of the dark, and the hour
   that never throws a shadow. What is right and what is wrong is decided in song.mjs; the save belongs to features/old-mine.js. */
import {SINGERS,LAKE,ROOMS} from './plan.mjs?v=1';
import {createSong,ORDER,PONY} from './song.mjs?v=1';
import {hourMarks} from '../shadow-clock/stones.js?v=valley-tales-2';
import {starMark,starGlow} from './star.js?v=1';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),soft=k=>k*k*(3-2*k);
/** the way the shy one comes: out of the dark behind the last pillar, through the shallow water, up on to the island */
export const PATH=Object.freeze([[63.8,160.2],[61.4,156.6],[54.6,151.8],[46.7,147.0]]);
const HUD='#seHudRoot,#mini,#ctx,#rushQuick,#seGoal,#questTrack,#sgFocus,#seWay,#hint,#turnHint,#leadBtn,#flyBtn,#wallet,#seRidePace,#seJump,#jumpBtn,#stickZone,#stick,#touch,#toasts,#seNorth';
export function createStage({G,mine,sound,card,kept,onSung,onPony,onStar}){
 const T=G.THREE,W=G.world,P=G.horse.player,H=G.horse,A=G.anim,light=mine.rock.light,floor=mine.feel.floor;let rec=kept();
 const song=createSong(!!rec.sung),level=[0,0,0,0,0],flash=[0,0,0,0,0];let t=0,wake=rec.sung?1:0,told=0,film=null,quiet=0,hush=0;if(rec.sung)level.fill(.55);
 const near=(x,z)=>Math.hypot(P.pos.x-mine.at(x,z).x,P.pos.z-mine.at(x,z).z);
 if(!document.getElementById('oldMineCss')){const s=document.createElement('style');s.id='oldMineCss';s.textContent='body.om-film :is('+HUD+'){opacity:0!important;pointer-events:none!important}body.in-mine :is(#mini,#seNorth,#seWay,#rushQuick,#flyBtn,#sgFocus){display:none!important}';document.head.append(s);}
 /* ---- the sign of its hour lies at the foot of every singing stone ---- */
 const signs=hourMarks(T).map((m,i)=>{const s=SINGERS[i],dx=LAKE.x-s.x,dz=LAKE.z-s.z,l=Math.hypot(dx,dz),x=s.x+dx/l*2.35,z=s.z+dz/l*2.35;m.material=m.material.clone();m.scale.set(2.5,2.2,2.5);m.position.set(x,floor(x,z)+.20,z);m.rotation.set(.62,0,0);m.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(dx/l,dz/l)));m.name='Mine | sign of '+s.id;m.castShadow=false;mine.root.add(m);return m;});
 /* ---- the sixth hour ---- */
 const star=new T.Group(),disc=starMark(T);disc.rotation.x=Math.PI/2;star.add(disc,starGlow(T));star.position.set(LAKE.isle.x,LAKE.isle.y+1.25,LAKE.isle.z);star.visible=false;mine.root.add(star);let fly=0;
 /* ---- to touch a stone ---- */
 const free=()=>!film&&!mine.busy&&!card.on;
 SINGERS.forEach((s,i)=>{const at=mine.at(s.x,s.z);W.addThing({kind:'minestone',id:'mine_'+s.id,x:at.x,z:at.z,g:null,reach:5.2,label:()=>free()?'Let the stone sing (E)':'',use:()=>{if(free())touch(s.id);}});});
 function touch(id){const i=ORDER.indexOf(id),r=song.touch(id);quiet=0;
  if(r==='off'){sound.sigh(id);level.fill(0);flash.fill(0);flash[i]=.7;G.toast?.('That was not its turn. The stones fall silent, and the song begins again.');return r;}
  if(r==='try'){sound.sing(id,.75,3);flash[i]=1;if(song.wrong<2)G.toast?.('It sings, and falls silent again. Another one wants to be first.');return r;}
  sound.sing(id,r==='again'?.6:1);flash[i]=1;if(r!=='free')level[i]=1;
  if(r==='on')G.toast?.(['','It sings on by itself. One of five.','Two of five.','Three of five.','Four of five. Only one is still silent.'][song.sung]);
  if(r==='last')whole();return r;}
 function help(dt){if(song.whole)return;quiet+=dt;const k=song.help;if(k>told){told=k;G.toast?.(k===1?'The painted horses on the wall in the hall run through a whole day, from the dew to the gold.':'One of the stones glimmers. It must be its turn.');}}
 /* ---- the cave wakes ---- */
 function whole(){sound.chord();const r=onSung();rec=r.rec;hush=0;P.speed=0;film={t:0,step:0};G.riding?.lock?.('mine-song',true);document.body.classList.add('om-film');comeOut();}
 function endFilm(){if(!film)return;const early=film.t<FILM;film=null;G.riding?.lock?.('mine-song',false);document.body.classList.remove('om-film');G.followCam?.reset?.();if(early)wake=Math.max(wake,.8);
  setTimeout(()=>{if(mine.on&&!card.on)card.show({awake:true,title:'The cave is awake',lines:['Five stones, one song, and every light in the hill has answered.','Somebody heard it. Look, there, on the island.'],small:'+2,000 coins · +20 gems',buttons:[['on','Ride on']]});},500);}
 const FILM=17.5,eye=new T.Vector3(),look=new T.Vector3(),e2=new T.Vector3(),l2=new T.Vector3();
 const v3=(o,x,y,z)=>{const q=mine.at(x,z);return o.set(q.x,mine.root.position.y+y,q.z);};
 G.on('camera',()=>{if(!film||!mine.on)return false;const c=G.camera,f=film.t;
  if(f<8.2){const k=soft(clamp(f/8.2,0,1));v3(eye,30-2*k,-3.9+.5*k,127.5-.5*k);v3(look,43,-4.8+7.5*Math.sin(k*Math.PI*.72),145);}
  else{const k=soft(clamp((f-8.2)/9.3,0,1)),p=pony?pony.pos:null;v3(eye,44.4-1.1*k,-4.35+.1*k,141.2-1.3*k);v3(look,57,-4.6,155);if(p){l2.set(p.x,mine.root.position.y+floor(mine.local(p.x,p.z).x,mine.local(p.x,p.z).z)+1.1,p.z);look.lerp(l2,.9);}}
  c.position.copy(eye);c.lookAt(look);const fov=f<8.2?56:31;if(c.fov!==fov){film.fov??=c.fov;c.fov=fov;c.updateProjectionMatrix();}return true;});
 /* ---- the shy one ---- */
 let pony=null,ponyWay=0,ponyStep='away',ponySpeed=0,ponyLook=0,splash=0;
 function build(){if(pony)return pony;const row=G.tables.BREEDS3.find(b=>b[0]===PONY);if(!row)return null;const colors={body:row[5],mane:row[7]?.maneCol||row[6]},parts=H.makeHorse({colors,seed:6,breed:PONY});parts.group.name='The shy one of the cave';parts.group.visible=false;parts.group.userData.mine=true;G.scene.add(parts.group);
  const s=mine.at(...PATH[0]);pony={parts,colors,pos:new T.Vector3(s.x,0,s.z),heading:Math.atan2(PATH[1][0]-PATH[0][0],PATH[1][1]-PATH[0][1]),phase:0,rest:0,opts:{breed:PONY,interacting:true,inTurn:true,seed:'cave',coat:row[7]?.coat||null}};return pony;}
 function comeOut(){if(rec.pony||ponyStep!=='away')return;if(!build())return;ponyStep='comes';ponyWay=ALL*.40;}
 /** it has been here for a while already */
 function settle(){if(rec.pony||!rec.sung||ponyStep!=='away'||!build())return;const e=PATH.at(-1),q=mine.at(e[0],e[1]);pony.pos.set(q.x,0,q.z);pony.heading=-2.2;ponyStep='stands';}
 const lengths=PATH.slice(1).map((p,i)=>Math.hypot(p[0]-PATH[i][0],p[1]-PATH[i][1])),ALL=lengths.reduce((a,b)=>a+b,0);
 function onPath(d){for(let i=0;i<lengths.length;i++){if(d<=lengths[i]||i===lengths.length-1){const k=clamp(d/lengths[i],0,1);return [PATH[i][0]+(PATH[i+1][0]-PATH[i][0])*k,PATH[i][1]+(PATH[i+1][1]-PATH[i][1])*k];}d-=lengths[i];}}
 const turnTo=(want,dt,rate)=>{let d=(want-pony.heading)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;pony.heading+=clamp(d,-rate*dt,rate*dt);return Math.abs(d);};
 const spot={x:0,z:0};
 /** it gets ready in the dark, long before it comes */
 let soon=0;function dressAhead(dt){if(!(soon>0)||rec.pony||ponyStep!=='away')return;soon-=dt;if(soon>0)return;soon=1e-3;if(!build())return;if(!pony.rig){H.dressWithRig(pony,pony.parts,pony.colors,pony.opts);pony.parts.group.visible=false;return;}soon=0;G.programWarmup?.soon?.(pony.parts.group,6000,{files:true});}
 function live(dt){if(!pony||ponyStep==='away'||ponyStep==='gone')return;let speed=0;const far=Math.hypot(P.pos.x-pony.pos.x,P.pos.z-pony.pos.z);
  if(ponyStep==='comes'){if(!film||film.t>7.4){const left=ALL-ponyWay;speed=Math.min(1.45,.35+left*.8);ponyWay+=speed*dt;const a=onPath(ponyWay),b=onPath(Math.min(ALL,ponyWay+1.4)),q=mine.at(...a);pony.pos.set(q.x,0,q.z);if(left>.5)turnTo(Math.atan2(b[0]-a[0],b[1]-a[1]),dt,1.6);if(left<.06){ponyStep='stands';}}}
  else if(ponyStep==='stands'){const to=Math.atan2(P.pos.x-pony.pos.x,P.pos.z-pony.pos.z);if(far<16&&far>1){const off=turnTo(to,dt,.55);if(off>.12)speed=.25;}}
  else if(ponyStep==='follows'){const b=P.heading+Math.PI*.80,tx=P.pos.x+Math.sin(b)*3.1,tz=P.pos.z+Math.cos(b)*3.1,dx=tx-pony.pos.x,dz=tz-pony.pos.z,d=Math.hypot(dx,dz);if(d>.7){speed=Math.min(d>9?8:Math.max(1.3,Math.abs(P.speed)+(d-1)*.7),d*1.4);turnTo(Math.atan2(dx,dz),dt,2.6);pony.pos.x+=Math.sin(pony.heading)*speed*dt;pony.pos.z+=Math.cos(pony.heading)*speed*dt;}if(d>26){const q=P.pos;pony.pos.set(q.x-Math.sin(P.heading)*5,0,q.z-Math.cos(P.heading)*5);}
   const l=mine.local(pony.pos.x,pony.pos.z);spot.x=l.x;spot.z=l.z;if(mine.feel.keep(spot,.7)){const q=mine.at(spot.x,spot.z);pony.pos.x=q.x;pony.pos.z=q.z;}}
  ponySpeed+=(speed-ponySpeed)*Math.min(1,dt*4);if(ponySpeed<.04)ponySpeed=0;pony.phase+=dt*(ponySpeed>5?6:ponySpeed>.2?3.4:1.2);
  A.animateHorse(pony.parts,pony.phase,ponySpeed>.2?.5:.04,ponySpeed>5?A.GAITS.canter||A.GAITS.gallop:ponySpeed>2?A.GAITS.trot:A.GAITS.walk,true,t,0,dt);H.dressWithRig(pony,pony.parts,pony.colors,pony.opts);pony.parts.group.visible=!!pony.rig&&mine.on;if(!pony.rig)return;
  A.tickRig(pony,ponySpeed||.001,dt,t,0);const l=mine.local(pony.pos.x,pony.pos.z),g=pony.parts.group,sx=Math.sin(pony.heading)*.62,cz=Math.cos(pony.heading)*.62,fore=floor(l.x+sx,l.z+cz),hind=floor(l.x-sx,l.z-cz),y=(fore+hind)/2;   // on a slope all four feet stand
  g.position.set(pony.pos.x,mine.root.position.y+y,pony.pos.z);g.rotation.order='YXZ';g.rotation.y=pony.heading;g.rotation.x=-Math.atan2(fore-hind,1.24);
  splash-=dt;if(ponySpeed>.3&&LAKE.level-y>.06&&splash<0){splash=.46;mine.things.splash(l.x+Math.sin(pony.heading)*.6,l.z+Math.cos(pony.heading)*.6,.9);}
  ponyLook-=dt;if(ponyStep==='stands'&&ponyLook<0&&far<14){ponyLook=6+Math.random()*7;const m=pony.rig.heroMotion;if(m?.supportsAction?.('look')&&!m.state?.action)m.startAction(far<7?'nuzzle':'look');}}
 const hand=W.addThing({kind:'minepony',id:'mine_pony',x:0,z:0,g:null,reach:0,label:()=>ponyStep==='stands'&&free()?'Hold out your hand (E)':'',use:()=>{if(ponyStep==='stands'&&free())offer();}});
 function offer(){pony?.rig?.heroMotion?.startAction?.('nuzzle');card.show({awake:true,title:'The shy one',lines:['It is small and strong and as dark as the rock, and the lights of the cave go on in its coat. No sun ever shone on it.','It breathes on your hand, for a long time. Then it takes one step towards you.'],buttons:[['mine-pony','Come with me'],['on','Not yet']]});}
 function take(){if(rec.pony||ponyStep!=='stands')return false;const r=onPony();if(!r)return false;rec=r.rec;ponyStep='follows';sound.sing('grass',.5,4);sound.sing('gold',.4,5);
  card.show({awake:true,title:r.name+' comes with you',lines:['Its stall at the ranch is ready. Until the round door it walks beside you, and does not let you out of its sight.'],buttons:[['on','Ride on']]});return true;}
 /* ---- the hour that never throws a shadow ---- */
 function starTick(dt){const out=!!rec.sung&&!rec.star&&!film;if(!out&&!fly){star.visible=false;return;}star.visible=true;const base=LAKE.isle.y+1.25+.06*Math.sin(t*1.7),p=mine.local(P.pos.x,P.pos.z);star.rotation.y=Math.atan2(p.x-LAKE.isle.x,p.z-LAKE.isle.z)+.7*Math.sin(t*.9);
  if(!fly){star.position.set(LAKE.isle.x,base,LAKE.isle.z);star.scale.setScalar(2.1);if(Math.hypot(p.x-LAKE.isle.x,p.z-LAKE.isle.z)<2.7&&free()){fly=1e-4;sound.sing('dew',.5,3);const r=onStar();rec=r.rec;}}
  else{fly+=dt;const k=soft(clamp(fly/1.1,0,1));star.position.set(LAKE.isle.x+(p.x-LAKE.isle.x)*k,base+(LAKE.isle.y+1.5-base)*k+Math.sin(k*Math.PI)*.8,LAKE.isle.z+(p.z-LAKE.isle.z)*k);star.scale.setScalar(2.1*(1-k*.95));if(k>=1){fly=0;star.visible=false;card.show({awake:true,title:'The Hour of Stars',lines:['The sixth hour of the old clock, the one that never throws a shadow. It was down here all the time, where there is no sun.','It wants to go home, to the dark hollow in the round stone table.'],buttons:[['on','Ride on']]});}}}
 function tick(dt,seconds){t=seconds;if(!mine.on)return;
  if(film){film.t+=dt;P.speed=0;if(film.t>=FILM){const f=film.fov;endFilm();if(f){G.camera.fov=f;G.camera.updateProjectionMatrix();}}}
  if(song.whole){wake+=((film?soft(clamp((film.t-1.2)/5,0,1)):1)-wake)*Math.min(1,dt*2.2);}else help(dt);
  light.wake.value=wake;const s=light.sing.value,k=song.help===2?ORDER.indexOf(song.next):-1;
  for(let i=0;i<5;i++){flash[i]*=Math.exp(-dt*.75);const want=(song.whole?.62:level[i])+flash[i]*.75+(i===k?.38+.34*Math.sin(t*2.6):0)+.07+.025*Math.sin(t*.8+i*2);s[i]+=(want*(1+.05*Math.sin(t*(3+i*.4)))-s[i])*Math.min(1,dt*3.4);signs[i].material.emissiveIntensity=.16+s[i]*.55;}
  dressAhead(dt);live(dt);if(ponyStep==='away'&&rec.sung)settle();if(pony&&ponyStep==='stands'){hand.x=pony.pos.x;hand.z=pony.pos.z;hand.reach=4.2;}else hand.reach=0;
  if(ponyStep!=='follows')body();starTick(dt);
  const p=mine.local(P.pos.x,P.pos.z),c=ROOMS.cave,q=Math.hypot((p.x-c.x)/c.rx,(p.z-c.z)/c.rz);sound.tick(dt,1,clamp(1.5-q,.12,1));}
 /** nobody rides through it */
 function body(){if(!pony||ponyStep==='away')return;const dx=P.pos.x-pony.pos.x,dz=P.pos.z-pony.pos.z,d=Math.hypot(dx,dz);if(d<1.7&&d>.01){P.pos.x=pony.pos.x+dx/d*1.7;P.pos.z=pony.pos.z+dz/d*1.7;}}
 return {tick,touch,take,song,signs,level,/** the rider has gone out */
  left(){if(film)endFilm();song.rest();if(!song.whole){level.fill(0);flash.fill(0);}sound.hush();if(ponyStep==='follows')ponyStep='gone';if(pony){pony.parts.group.visible=false;}},
  /** the rider is in */
  came(){rec=kept();soon=2.5;},
  key(){if(film&&film.t>2){const f=film.fov;endFilm();if(f){G.camera.fov=f;G.camera.updateProjectionMatrix();}return true;}if(card.on){card.hide();return true;}return false;},
  get filming(){return !!film;},get pony(){return pony;},get step(){return ponyStep;},get state(){return {sung:song.sung,whole:song.whole,help:song.help,wake:+wake.toFixed(2),film:film?+film.t.toFixed(1):0,pony:ponyStep,star:star.visible};}};}
