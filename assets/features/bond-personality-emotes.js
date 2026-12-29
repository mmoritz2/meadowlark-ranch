/* Feature package 'bond-personality-emotes'.
   Bond levels, the six personalities and their behaviour template, horse emotes on the artist
   rig (rear, kick, lie down, bow, nuzzle, head toss), petting animations that grow with bond,
   the whistle, magnificent ribbons, exhaustion reactions, wildlife spooks, coat dirt and the
   brush emote, rider emotes and the campfire guitar.

   Schema other packages read:
     G.horse.bondLevel(h)  0..5 (h defaults to the ridden horse)      G.horse.persOf(h)
     G.horse.addBond(s,h,x,kind) -> gain (kinds feed water groom pet ride ribbon)
     G.horse.drink(line) -> gain: the ridden horse drinks at a place in the valley; % in the line is its name
     G.horse.horseEmotes.apply(rig,emote,env,t)   G.horse.riderEmote(type)   G.horse.RIDER_EMOTES
     RIG.emote = {type,t,dur}  on the ridden rig; remote rigs mirror it through the /pos packet (em, rem).
   Nothing runs at import time. */
import {createGesturePlayer,GESTURES} from '../rider-gesture-play.js?v=1';
import {createWaveBack} from '../wave-back.mjs?v=1';
import {syncNativeActionEmote,nativeActionPacket,receiveNativeAction} from '../native-action-runtime.mjs?v=horse-actions-20261009';
export const id='bond-personality-emotes';

// Read the actual action actor: a parked horse can still be loading after dismount.
export function horseActionReadiness(G){
 const H=G.horse||{},player=H.player||{},mounted=H.RIG?.(),onFoot=!!(player.onFoot||G.onFoot?.on),parked=onFoot?G.onFoot?.state?.().horse:null;
 const target=onFoot?G.onFoot?.horseActionTarget?.():mounted,native=!!(target?.profile?.nativeBreed||mounted?.profile?.nativeBreed),motion=target?.heroMotion;
 const supported=native?[...(motion?.supportedActions||(onFoot&&!target?mounted?.heroMotion?.supportedActions:[])||[])]:Object.keys(G.tables?.EMOTES||{}).filter(k=>k!=='graze'&&!G.tables.EMOTES[k].nativeOnly);
 const action=motion?.state?.action||motion?.action||target?.emote||null;
 const label=type=>motion?.actionDescriptor?.(type)?.label||G.tables?.EMOTES?.[type]?.label||type;
 let status='Pick something to do together.',blocked=false;
 if(parked?.pending||!target||mounted?.ready===false||mounted?.loadingBreed){status='Preparing your horse…';blocked=true;}
 else if(action){status=label(action.type)+(action.type==='liedown'?' · resting and getting up':' · in progress');blocked=true;}
 else if(parked?.departure||motion?.blocksTravel||motion?.state?.blocksTravel||onFoot&&motion?.state?.transitioning){status='Your horse is getting ready. Please wait a moment.';blocked=true;}
 else if(!onFoot&&(Math.abs(player.speed||0)>(native ? .25 : .6)||(player.y||0)>(native ? .01 : 0)||player.flying||motion?.mode==='jump')){status='Come to a halt on the ground to try an action.';blocked=true;}
 else if(!supported.length){status='This horse has no actions available.';blocked=true;}
 return{target,native,supported,action,status,blocked};
}
export function performHorsePanelAction(G,type){
 const accepted=!!G.horse?.horseEmote?.(type);
 if(accepted)G.hidePanels();
 return accepted;
}


/* ---- the personality behaviour template ------------------------------------------------ */
const PERS_DEFAULT={feed:1,water:1,groom:1,pet:1,ride:1,ribbon:1,whistleLv:1,exhaust:'slow',exhaustEmote:'toss',fearless:false,spookMul:1,spookShort:false,recover:1};
const PERS_FILL={
 energetic:{ride:1.5,feed:1.3,ribbon:1,whistleLv:0,exhaust:'balk',exhaustEmote:'toss',fearless:false,recover:1.15,
  desc:'quick off the mark and loves to run; bonds on the trail, blows hard when spent, comes to any whistle'},
 relaxed:{groom:2,ride:1,ribbon:1,whistleLv:0,exhaust:'slow',fearless:true,recover:1,
  desc:'calm and steady; loves a grooming, never spooks, comes to any whistle'},
 social:{pet:2,feed:1.5,ride:1,ribbon:0.5,whistleLv:0,exhaust:'slow',fearless:false,
  desc:'bonds fast over petting and treats; cares little for ribbons, comes to any whistle'},
 alert:{ride:1.2,pet:1,ribbon:1,whistleLv:1,exhaust:'slow',fearless:false,spookMul:1.6,spookShort:true,
  desc:'notices everything and turns a shade sharper; shies easily but settles fast'},
 aloof:{ribbon:2.5,feed:1.5,ride:0.25,pet:0.5,whistleLv:2,exhaust:'stop',exhaustEmote:'toss',fearless:true,bondLow:0.6,spBond:1.06,
  desc:'slow to trust; bonds over magnificent ribbons and food, barely over riding; ignores the whistle until bond Lv 2; plants its feet when blown; unafraid of wildlife'},
 challenging:{ride:1.3,ribbon:1.5,pet:0.7,whistleLv:2,exhaust:'stop',exhaustEmote:'rear',fearless:false,agLow:0.9,agHigh:1.12,
  desc:'tests the rider: awkward until the bond is there, then brilliant; bonds on hard rides and ribbons; ignores the whistle until bond Lv 2; rears when blown'},
};
const BOND_LEVELS=[0,20,40,60,80,100];
const BOND_NAMES=['Stranger','Acquaintance','Companion','Partner','Kindred','Heart-bonded'];
const BOND_UNLOCKS={1:'Whistle answers (most temperaments) · 🦵 Kick trick · ✋ scratching the withers',2:'💨 Sprint burst · 🙇 Bow trick · ✋ a nuzzle, forehead to forehead',3:'🛑 Sliding stop · 😴 Lie-down trick · ✋ a real hug · aloof horses answer the whistle',4:'✋ hugs you back with its whole neck · 8% less stamina drain',5:'Heart sparkle at the gallop · 10% less stamina drain'};
const RIDE_BOND_CAP=8;          // bond a day from riding alone
const PET_ANIMS=[{id:'stroke',lvl:0,em:'nuzzle',label:'Stroke the neck'},{id:'scratch',lvl:2,em:'toss',label:'Withers scratch'},{id:'treat',lvl:4,em:'bow',label:'Treat bow'},{id:'cuddle',lvl:5,em:'liedown',label:'Lie-down cuddle'}];

/* ---- horse emote poses on the artist rig ------------------------------------------------
   Additive pitch (about the horse's own lateral axis, positive = nose down / hoof back) and
   yaw per named joint, blended by the emote envelope. The mount's own lift and pitch for each
   emote stay in EMOTES (lift/pitch) and are applied to the mesh by the game. */
const POSES={
 rear:{FLupperarm:-1.05,FLforearm:1.35,FLcannon:0.7,FRupperarm:-0.85,FRforearm:1.45,FRcannon:0.55,HLthigh:-0.3,HRthigh:-0.3,necklower:-0.3,neckupper:-0.2,head:-0.15},
 bow:{FLupperarm:-0.75,FLforearm:-0.15,FRupperarm:0.35,FRforearm:1.35,FRcannon:0.85,necklower:0.45,neckupper:0.3,head:0.25},
 liedown:{FLupperarm:0.35,FLforearm:1.5,FLcannon:1.05,FRupperarm:0.35,FRforearm:1.5,FRcannon:1.05,HLthigh:0.55,HLshin:-1.15,HLcannon:1.35,HRthigh:0.55,HRshin:-1.15,HRcannon:1.35,necklower:0.12},
 nuzzle:{necklower:0.35,neckupper:0.2,head:0.1,yaw:{necklower:0.55,neckupper:0.35,head:0.25}},
 toss:{necklower:-0.22,osc:{head:0.38,neckupper:0.14}},
 kick:{HLthigh:1.05,HLshin:-0.35,HLcannon:0.65,HRthigh:1.0,HRshin:-0.35,HRcannon:0.6,necklower:0.3,neckupper:0.15,head:0.1},
};
/* the old index-based hero rig, should one ever come back: head 6, spine 2, legs by chain */
const HERO_IDX={head:6,neckupper:5,necklower:4,FLupperarm:14,FLforearm:15,FLcannon:16,FRupperarm:8,FRforearm:9,FRcannon:10,HLthigh:28,HLshin:29,HLcannon:30,HRthigh:23,HRshin:24,HRcannon:25};

export function install(G){
 const {THREE,$}=G;
 const LOG=[]; const toast=m=>{LOG.push(String(m));if(LOG.length>30)LOG.shift();try{G.toast(m);}catch(e){}};
 const PERS=G.tables.PERS, EMOTES=G.tables.EMOTES, KEYMAP=G.tables.KEYMAP;
 const player=G.horse.player;
 for(const k in PERS_FILL){PERS[k]=PERS[k]||{};Object.assign(PERS[k],PERS_FILL[k]);}
 const persOf=h=>Object.assign({},PERS_DEFAULT,(h&&PERS[h.pers])||{});
 const ridden=()=>G.horse.ridden();
 const bondLevel=h=>{h=h===undefined?ridden():h;return Math.max(0,Math.min(5,Math.floor(((h&&h.bond)||0)/20)));};
 const persWhistleOk=h=>bondLevel(h)>=persOf(h).whistleLv;
 const persExhaust=h=>persOf(h).exhaust, persFearless=h=>!!persOf(h).fearless, persRecover=h=>persOf(h).recover;
 const persTraits=h=>{const P=persOf(h);const src=[['ribbon','ribbons'],['feed','food'],['ride','riding'],['pet','petting'],['groom','grooming']].filter(x=>(P[x[0]]||1)>=1.3).map(x=>x[1]);
  return 'Bonds from: '+(src.length?src.join(', '):'everything evenly')+' · '+(P.whistleLv<=0?'always answers the whistle':'answers the whistle from bond Lv '+P.whistleLv)+' · when blown: '+({stop:'stops dead and sulks',balk:'balks for a moment',slow:'slows to a walk'}[P.exhaust]||'slows')+' · '+(P.fearless?'unafraid of wildlife':P.spookMul>1?'spooks easily':'can spook');};

 /* ---- save fields ---------------------------------------------------------------------- */
 G.save.ensure(s=>{s.emotes=s.emotes||{};if(s.magnif==null)s.magnif=0;s.magnifEv=s.magnifEv||{};if(s.whistleHorse===undefined)s.whistleHorse=null;if(s.dirtSeen==null)s.dirtSeen=0;});
 G.save.ensureHorse(h=>{if(h.bondDay===undefined)h.bondDay=null;});

 /* ---- bond ------------------------------------------------------------------------------ */
 const levelToasts=[];
 function addBond(s,h,x,kind){
  if(!h)return 0;
  const before=bondLevel(h), g=G.horse.bondGain(h,x,kind);
  h.bond=Math.min(100,(h.bond||0)+g);
  const live=G.horse.myHorses.find(m=>m.id===h.id); if(live&&live!==h)live.bond=h.bond;
  const after=bondLevel(h);
  if(after>before)levelToasts.push('❤️ '+h.name+' is now '+BOND_NAMES[after]+' (bond Lv '+after+'): '+(BOND_UNLOCKS[after]||''));
  return g;
 }
 function flushToasts(){while(levelToasts.length){try{toast(levelToasts.shift());}catch(e){}}}
 function ensureBondDay(h){const d=new Date().toDateString();if(!h.bondDay||h.bondDay.date!==d)h.bondDay={date:d,n:0};return h.bondDay;}
 /* A drink out in the valley (troughs, the ford, the oasis, the lake) is care like any other: it gives the bond
    of a drink, with everything the ranch adds to it. line says what happened, % is the horse. */
 function drink(line){
  let h=null,g=0;
  G.save.sync(s=>{h=s.horses&&s.horses[G.horse.rideIdx()];if(!h)return;const was=h.bond||0;addBond(s,h,1,'water');g=h.bond-was;});
  if(!h)return 0;
  toast(line.replace('%',h.name)+(g>0?' +'+g+' bond':'')); G.quest.dailyEvt('water',1); flushToasts(); return g;
 }
 let rideAcc=0,lastRideTravel=null;
 function bondRide(horseId){
  G.save.sync(s=>{const h=s.horses.find(h=>h.id===horseId);if(!h)return;const bd=ensureBondDay(h);if(bd.n>=RIDE_BOND_CAP)return;
   const g=Math.min(RIDE_BOND_CAP-bd.n,addBond(s,h,1,'ride'));bd.n+=g;});
  flushToasts();
 }
 const lastLv={};
 function syncLiveBond(){const s=G.save.fresh();const i=G.horse.rideIdx();const hs=s&&s.horses[i],live=G.horse.myHorses[i];if(!hs||!live)return;
  const was=lastLv[hs.id]==null?bondLevel(live):lastLv[hs.id];live.bond=hs.bond;live.bondDay=hs.bondDay;if(hs.needs)live.needs=hs.needs;const now=bondLevel(hs);lastLv[hs.id]=now;
  if(now>was)levelToasts.push('❤️ '+hs.name+' is now '+BOND_NAMES[now]+' (bond Lv '+now+'): '+(BOND_UNLOCKS[now]||''));flushToasts();}
 G.addMul('stamDrain',(s,h)=>{const lv=bondLevel(h||ridden());return 1-0.02*lv;});   // 'only the worthy' — 2% per bond level

 /* ---- emotes: unlocks + the artist-rig pose pass ----------------------------------------- */
 EMOTES.kick={dur:1.25,fa:0,fk:0,ha:-0.9,hk:0.8,neck:0.25,pitch:0.22,lift:0.04,lean:-0.2,label:'🦵 Kick'};
 const EMOTE_LOCK={kick:{bond:1},bow:{bond:2},liedown:{bond:3}};
 for(const k in EMOTE_LOCK){const L=EMOTE_LOCK[k];EMOTES[k].locked=h=>bondLevel(h)<L.bond;EMOTES[k].lockHint='Unlocks at bond Lv '+L.bond+' ('+BOND_NAMES[L.bond]+')';EMOTES[k].unlock=L;}
 const emoteUnlocked=(h,k)=>!(EMOTES[k]&&EMOTES[k].locked&&EMOTES[k].locked(h));
 G.on('emoteGate',(type,h)=>{if(!emoteUnlocked(h,type)){toast('🔒 '+EMOTES[type].label+' — '+EMOTES[type].lockHint);return true;}});
 const QR=new THREE.Quaternion(),QP=new THREE.Quaternion(),QD=new THREE.Quaternion(),Q1=new THREE.Quaternion(),AX=new THREE.Vector3();
 function boneOf(rig,name){
  if(!rig._emBones)rig._emBones={};
  if(rig._emBones[name]!==undefined)return rig._emBones[name];
  let b=null;
  if(rig.boneMap)b=rig.boneMap[name]||null;
  if(!b&&rig.bones)b=rig.bones.find(x=>x.name.replace(/[.\s]/g,'')===name)||null;
  if(!b&&rig.profile&&rig.profile.hero&&rig.bones&&HERO_IDX[name]!=null)b=rig.bones[HERO_IDX[name]]||null;
  rig._emBones[name]=b; return b;
 }
 function rotBone(rig,name,angle,yaw){
  const b=boneOf(rig,name); if(!b||!angle||!b.parent)return;
  rig.scene.getWorldQuaternion(QR); AX.set(yaw?0:1,yaw?1:0,0).applyQuaternion(QR);
  QD.setFromAxisAngle(AX,angle);
  b.parent.getWorldQuaternion(QP);
  Q1.copy(QP).invert().multiply(QD).multiply(QP);
  b.quaternion.premultiply(Q1);
 }
 function applyRigEmote(rig,em,ee,t){
  const P=POSES[em.type]; if(!P||!rig||!rig.scene||!rig.bones||rig.profile?.nativeBreed)return;
  for(const k in P){ if(k==='yaw'||k==='osc')continue; rotBone(rig,k,P[k]*ee,false); }
  if(P.yaw)for(const k in P.yaw)rotBone(rig,k,P.yaw[k]*ee,true);
  if(P.osc){const w=Math.sin((t||0)*9.5+em.t*3)*ee;for(const k in P.osc)rotBone(rig,k,P.osc[k]*w,true);}
  rig.scene.updateMatrixWorld(true);
 }
 const emEnv=em=>{const p=Math.min(1,em.t/em.dur);const e=p<0.22?p/0.22:p>0.78?(1-p)/0.22:1;return e*e*(3-2*e);};
 const horseEmotes={apply:(rig,em,env,t)=>applyRigEmote(rig,em,env==null?emEnv(em):env,t),POSES,emEnv};
 G.on('rigEmote',(rig,em,dt,t)=>{applyRigEmote(rig,em,emEnv(em),t);});
 G.on('remoteTick',(r,dt,t)=>{
  if(r.rig?.profile?.nativeBreed)syncNativeActionEmote(r.rig);
  else if(r.rig&&r.rig.emote){const em=r.rig.emote;em.t+=dt;if(em.t>=em.dur)r.rig.emote=null;else if(r.rig.heroMotion)applyRigEmote(r.rig,em,emEnv(em),t);}
  if(r.riderEmote){const e=r.riderEmote;e.t+=dt;if(e.t>=e.dur||!r.rider?.sk){r.riderEmote=null;gestures.clear(r.rider);r.rider?._sync?.();}else{r.rider._sync?.();gestures.pose(r.rider,e,{seat:true});hearts(e,r.rider);}}
 });
 G.on('netPos',(payload)=>{const RIG=G.horse.RIG();payload.em=RIG.emote?RIG.emote.type:null;payload.horseAction=nativeActionPacket(RIG);payload.rem=player.riderEmote?player.riderEmote.type:null;});
 G.on('remote',(m,r)=>{
  if(r.rig?.profile?.nativeBreed)receiveNativeAction(r.rig,m.horseAction,{wild:m.wm===1});
  else if(m.em&&EMOTES[m.em]&&!EMOTES[m.em].nativeOnly&&r.rig&&!(r.rig.emote&&r.rig.emote.type===m.em)&&r._lastEm!==m.em){r.rig.emote={type:m.em,t:0,dur:EMOTES[m.em].dur};}
  r._lastEm=m.em||null;
  if(m.rem&&gestureOf(m.rem)&&!(r.riderEmote&&r.riderEmote.type===m.rem)&&r._lastRem!==m.rem){r.riderEmote={type:m.rem,t:0,dur:gestureOf(m.rem).dur};}
  r._lastRem=m.rem||null;
 });
 G.on('key',e=>{
  if(e.repeat)return;
  if(document.activeElement&&document.activeElement.tagName==='INPUT')return;
  if(G.letterDay?.bag&&/^(Digit|Numpad)[1-6]$/.test(e.code))return;   // Letter Day: 1 to 6 are the letters in the bag
  if(G.hands?.key(e.code))return true;                              // she stands with her horse: 1 to 4 are touches
  if(e.code===G.key('kick')){G.horse.horseEmote('kick');return true;}
  if(e.code===G.key('brush')){riderEmote('brush');return true;}
  if(e.code===G.key('guitar')){riderEmote('guitar');return true;}
  if(e.code===G.key('whistle')){doWhistle();return true;}
  if(e.code===G.key('pet')){petNearby();return true;}
 });

 /* ---- hearts / sparkle burst -------------------------------------------------------------- */
 const bursts=[]; let heartTex=null,starTex=null;
 /* Painted here, not written: an emoji on a canvas is taken out for real players (ranch3d.html) and left them ten pale discs. */
 function paint(draw){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');draw(c);const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.minFilter=THREE.LinearFilter;tx.generateMipmaps=false;return tx;}
 function heartArt(c){
  const heart=new Path2D('M64 108C38 88 18 70 18 47C18 31 30 21 43 21C52 21 60 26 64 35C68 26 76 21 85 21C98 21 110 31 110 47C110 70 90 88 64 108Z');
  c.shadowColor='rgba(255,150,170,.55)';c.shadowBlur=14;const g=c.createLinearGradient(30,20,96,108);g.addColorStop(0,'#ff9fb0');g.addColorStop(.45,'#ee5f7c');g.addColorStop(1,'#b92f52');c.fillStyle=g;c.fill(heart);c.shadowBlur=0;
  c.save();c.clip(heart);const s=c.createRadialGradient(44,40,2,44,40,26);s.addColorStop(0,'rgba(255,255,255,.85)');s.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=s;c.fillRect(0,0,128,128);c.restore();
 }
 function glintArt(c){
  const h=c.createRadialGradient(64,64,0,64,64,46);h.addColorStop(0,'rgba(255,244,205,.75)');h.addColorStop(.35,'rgba(255,224,150,.25)');h.addColorStop(1,'rgba(255,214,130,0)');c.fillStyle=h;c.fillRect(0,0,128,128);
  const ray=(r,w)=>{c.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/2,b=a+Math.PI/4;c[k?'lineTo':'moveTo'](64+Math.cos(a)*r,64+Math.sin(a)*r);c.lineTo(64+Math.cos(b)*w,64+Math.sin(b)*w);}c.closePath();c.fill();};
  c.fillStyle='rgba(255,236,178,.9)';ray(56,7);c.fillStyle='#fffdf4';ray(38,5);
 }
 function burst(x,y,z,kind,n){
  const star=kind==='star',tex=star?(starTex=starTex||paint(glintArt)):(heartTex=heartTex||paint(heartArt));
  const g=new THREE.Group();
  for(let i=0;i<(n||(star?10:7));i++){
   const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0,rotation:star?Math.random()*.8:(Math.random()-.5)*.5}));
   sp.position.set((Math.random()-0.5)*0.8,Math.random()*0.3,(Math.random()-0.5)*0.8);sp.scale.setScalar(.001);
   Object.assign(sp.userData,{v:.45+Math.random()*.4,late:Math.random()*.3,size:star?.08+Math.random()*.1:.1+Math.random()*.09,sway:Math.random()*6.3,x:sp.position.x});g.add(sp);
  }
  g.position.set(x,y,z);G.scene.add(g);bursts.push({g,t:0,dur:1.8});
 }
 function tickBursts(dt){
  for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.t+=dt;const p=b.t/b.dur;
   for(const sp of b.g.children){const u=sp.userData,q=Math.max(0,Math.min(1,(p-u.late)/(1-u.late)));if(!q)continue;   // one after the other, up and away
    sp.position.y+=u.v*(1.3-q)*dt;sp.position.x=u.x+Math.sin(u.sway+q*4)*.05*q;sp.scale.setScalar(u.size*(1-Math.pow(1-Math.min(1,q*4),3)));sp.material.opacity=Math.min(1,q*8)*(1-Math.max(0,q-.55)/.45);}
   if(p>=1){G.scene.remove(b.g);for(const sp of b.g.children)sp.material.dispose();bursts.splice(i,1);}}
 }
 function headPos(){const RIG=G.horse.RIG();const v=new THREE.Vector3();const hb=RIG.headBone||(RIG.bones&&boneOf(RIG,'head'));if(hb){hb.getWorldPosition(v);return v;}v.copy(player.pos);v.y=G.world.groundH(player.pos.x,player.pos.z)+1.6;return v;}

 /* ---- petting ------------------------------------------------------------------------------ */
 function petAnimFor(h){const lv=bondLevel(h);return PET_ANIMS.filter(p=>p.lvl<=lv).pop();}
 function playPet(h){
  if(player.onFoot&&G.hands&&(G.hands.now||G.hands.beside()&&G.hands.start('stroke',true)))return;   // on foot beside him she really strokes him
  const RIG=G.horse.RIG(); const p=petAnimFor(h);
  // Petting uses the new native nuzzle; it never makes a mounted horse lie down.
  const native=!!RIG.profile?.nativeBreed;
  if((!native||RIG.heroMotion?.supportsAction?.('nuzzle'))&&Math.abs(player.speed)<=0.25&&player.y<=0&&!player.flying&&!RIG.emote){
   if(G.horse.horseEmote(native?'nuzzle':p.em,{force:true})&&RIG.emote){RIG.emote.pet=true;}
  }
  // A winged horse answers with its wings.
  (player.onFoot?G.onFoot?.horseActionTarget?.():RIG)?.nativeFantasy?.greet?.({ridden:!player.onFoot});
  const hp=headPos(); burst(hp.x,hp.y+0.2,hp.z,'heart');
  if(!native&&!playPet._hint){playPet._hint=1;const nx=PET_ANIMS.find(q=>q.lvl>p.lvl);toast('💗 '+p.label+(nx?' · next petting animation at bond Lv '+nx.lvl:''));}
 }
 G.on('careDone',(k,ok,h)=>{
  syncLiveBond();
  if(!ok)return;
  if(k==='pet'){try{$('carePanel').style.display='none';}catch(e){}playPet(ridden());}
  if(k==='groom'){applyDirt();const hp=headPos();burst(hp.x,hp.y-0.3,hp.z,'star');}
 });
 function petNearby(){
  if(player.y>0||Math.abs(player.speed)>=2)return;
  if(G.hands?.now||G.hands?.beside()&&G.hands.start())return;       // her own horse beside her: a hand on his neck (hands-on.js)
  let best=null,bd=3.2;
  for(const a of G.horse.herd()){const d=Math.hypot(a.pos.x-player.pos.x,a.pos.z-player.pos.z);if(d<bd){bd=d;best=a;}}
  if(!best&&!player.onFoot&&G.hands?.start())return;                 // nobody else near: down from the saddle, to him
  if(!best){toast('Walk up to a pasture horse and press '+G.key('pet').replace('Key','')+' to pet it');return;}
  const hh=G.horse.myHorses[best.idx]; if(!hh)return;
  if(petNearby._t&&Date.now()-petNearby._t<2500)return; petNearby._t=Date.now();
  let g=0; G.save.sync(s=>{const h=s.horses.find(x=>x.id===hh.id);if(!h)return;h.needs=h.needs||{};h.needs.happy=Math.min(100,(h.needs.happy||0)+8);g=addBond(s,h,2,'pet');});
  best.rest=Math.max(best.rest,2.5); best.earA=0.6; best.called=false; best.rig?.nativeFantasy?.greet?.();
  burst(best.pos.x,G.world.groundH(best.pos.x,best.pos.z)+1.5,best.pos.z,'heart');
  toast('💗 '+hh.name+' leans into the scratch · +'+g+' bond'); G.quest.dailyEvt('pet',1); flushToasts();
  try{G.sChime();}catch(e){}
 }

 /* ---- whistle ------------------------------------------------------------------------------- */
 const whistle={target:null,t:0,cd:0};
 const sWhistle=()=>{G.beep(1400,1900,0.18,'sine',0.08);G.beep(1900,1500,0.22,'sine',0.08,0.2);};
 function whistleTarget(s){
  const herd=G.horse.herd(); if(!herd.length)return null;
  const fav=s&&s.whistleHorse!=null?herd.find(a=>G.horse.myHorses[a.idx]&&G.horse.myHorses[a.idx].id===s.whistleHorse):null;
  if(fav)return fav;
  return herd.slice().sort((a,b)=>((G.horse.myHorses[b.idx]||{}).bond||0)-((G.horse.myHorses[a.idx]||{}).bond||0))[0];
 }
 function doWhistle(){
  if(whistle.cd>0)return false;
  if(G.foalTale?.whistle?.()){whistle.cd=4;return true;}                                   // the little one of the tale comes first
  const s=G.save.fresh(); const a=whistleTarget(s); if(!(a&&G.foalTale?.hers?.(G.horse.myHorses[a.idx])))sWhistle();
  if(!a){whistle.cd=2;toast('🎵 Nobody in the pasture to call — turn a horse out in the 🐎 Stable');return false;}
  const h=G.horse.myHorses[a.idx],P=persOf(h);
  if(!persWhistleOk(h)){whistle.cd=4;a.earA=0.6;toast((P.emoji||'🐴')+' '+h.name+' flicks an ear and ignores you (bond Lv '+P.whistleLv+' needed)');return false;}
  whistle.target=a; whistle.t=25; whistle.cd=8; a.rest=0; a.called=true;
  toast('🎵 '+h.name+' is coming!'); return true;
 }
 function tickWhistle(dt){
  whistle.cd=Math.max(0,whistle.cd-dt);
  const a=whistle.target; if(!a)return;
  if(!G.horse.herd().includes(a)){whistle.target=null;return;}
  const dx=player.pos.x-a.pos.x,dz=player.pos.z-a.pos.z,d=Math.hypot(dx,dz)||0.001;
  if(d>60){a.pos.x=player.pos.x-dx/d*45;a.pos.z=player.pos.z-dz/d*45;}
  a.tx=player.pos.x-dx/d*2.4; a.tz=player.pos.z-dz/d*2.4; a.rest=0; a.called=true;
  whistle.t-=dt;
  if(d<3.2||whistle.t<=0){
   a.called=false; a.rest=2.5; whistle.target=null;
   if(d<3.2){const h=G.horse.myHorses[a.idx];toast('🐴 '+h.name+' trots up — press E to ride');G.quest.dailyEvt('whistle',1);}
  }
 }
 try{const b=document.createElement('button');b.id='whistleBtn';b.title='Whistle for a horse ('+String(G.key('whistle')||'').replace('Key','')+')';b.textContent='🎵';b.onclick=doWhistle;const st=$('stableBtn');if(st&&st.parentNode)st.after(b);else $('dock').appendChild(b);}catch(e){}

 /* ---- exhaustion ----------------------------------------------------------------------------- */
 let wasBlown=false, moodSprite=null, recovMul=1;
 function refreshRecov(){try{const s=G.save.fresh();const h=ridden();recovMul=persOf(h).recover*((h&&G.xp.masteryOf(s,h.breed)>=7)?1.3:1);}catch(e){recovMul=1;}}
 if(!/Fresh air/.test(G.tables.MASTERY_UNLOCKS[7]||''))G.tables.MASTERY_UNLOCKS[7]=(G.tables.MASTERY_UNLOCKS[7]?G.tables.MASTERY_UNLOCKS[7]+' · ':'')+'Fresh air: recover from blown 30% faster';   // mastery-style also labels slot 7 (Breed perk IV): keep both
 function onBlown(){
  const h=ridden(); if(!h)return; const P=persOf(h);
  if(P.exhaust==='stop'){player.exhaustT=2.4;G.horse.horseEmote(P.exhaustEmote||'toss',{force:true});toast((P.emoji||'😤')+' '+h.name+' is blown and plants its feet!');}
  else if(P.exhaust==='balk'){player.exhaustT=0.8;toast('😤 '+h.name+' is blowing hard');}
  else toast('😮‍💨 '+h.name+' needs a breather');
  try{G.sNeigh();}catch(e){}
  showMood(true);
 }
 function showMood(on){
  if(on){if(!moodSprite){moodSprite=G.nameSprite('😤');moodSprite.scale.multiplyScalar(0.6);}
   if(player.mesh&&moodSprite.parent!==player.mesh){player.mesh.add(moodSprite);}moodSprite.position.set(0,2.5,0.9);moodSprite.visible=true;}
  else if(moodSprite)moodSprite.visible=false;
 }
 G.on('ride',(R,dt)=>{
  const h=ridden();
  if(player.blown&&!wasBlown)onBlown(); wasBlown=!!player.blown;
  if(player.exhaustT>0){player.exhaustT=Math.max(0,player.exhaustT-dt);R.target=0;if(player.exhaustT<=0)showMood(false);}
  if(player.blown)R.regen*=recovMul;
  if(spook.t>0){spook.t-=dt;R.target=Math.min(R.target,0);player.heading+=spook.dir*dt*1.4;}
  if(player.riderEmote&&player.riderEmote.hold==null&&gestureOf(player.riderEmote.type).still)R.target=Math.min(R.target,0);
 });
 G.on('rebuild',()=>{refreshRecov();wasBlown=false;player.exhaustT=0;showMood(false);});

 /* ---- wildlife spooks ------------------------------------------------------------------------ */
 const spook={t:0,cd:0,dir:1};
 function trySpook(c){
  const h=ridden(); if(!h)return; const P=persOf(h);
  if(P.fearless){spook.cd=3;return;}
  const chance=0.35*P.spookMul*(1-0.5*Math.min(1,(h.bond||0)/100));
  if(Math.random()>chance){spook.cd=6;return;}
  spook.t=P.spookShort?0.6:1.1; spook.cd=25; spook.dir=Math.sign(player.pos.x-c.x)||1;
  player.speed*=0.3;
  G.horse.horseEmote('toss',{force:true});
  try{G.sNeigh();}catch(e){}
  toast('😱 '+h.name+' shies at a '+((c.def&&(c.def.name||c.def.key))||c.key||'critter')+'!');
  G.quest.dailyEvt('spook',1);
 }
 function tickSpooks(dt){
  spook.cd=Math.max(0,spook.cd-dt);
  if(spook.cd>0||spook.t>0||player.flying||Math.abs(player.speed)<3)return;
  const crs=G.world.critters; if(!crs)return;
  const course=G.course.get(); if(course&&course.started&&course.race)return;
  for(const c of crs){
   if(c.mode==='flee'){ if(!c._sp){c._sp=true; if(Math.hypot(player.pos.x-c.x,player.pos.z-c.z)<4.5){trySpook(c);if(spook.cd>0)break;}} }
   else c._sp=false;
  }
 }

 /* ---- magnificent ribbons -------------------------------------------------------------------- */
 let lastRib=null;
 G.on('ribbons',RB0=>{RB0.magnif=RB0.stars>=3&&(RB0.faults||0)===0;lastRib={ev:RB0.ev,magnif:RB0.magnif,rib:RB0.rib};});
 G.on('courseFinish',({ev,RB})=>{
  const R=lastRib&&lastRib.ev===ev?lastRib:{magnif:false,rib:(RB&&RB.rib)||1}; lastRib=null;
  let g=0,mag=0;
  G.save.sync(s=>{const h=s.horses[G.horse.rideIdx()];if(R.magnif){s.magnif=(s.magnif||0)+1;mag=s.magnif;s.magnifEv=s.magnifEv||{};if(ev&&ev.id)s.magnifEv[ev.id]=1;}if(h)g=addBond(s,h,R.magnif?6:R.rib,'ribbon');});
  if(R.magnif){toast('🏵️ Magnificent ribbon! +'+g+' bond');G.quest.dailyEvt('magnif',1);try{G.sGem();}catch(e){}}
  else if(g>0)toast('🎀 +'+g+' bond for the ribbon');
  syncLiveBond(); flushToasts();
 });
 /* The glyph used to read a fourth ribbon as the magnificent one, which was true while the fourth
    was the one for a faultless round. The course engine now spends that fourth on a gold ribbon,
    which wants 95% accuracy as well, so a player could ride under par, take the 🏵️ toast and the
    bond, and still find nothing on the events board — the award worked and nothing showed it.
    Read the same fact the award records instead, and keep the old test as a fallback so saves
    from before this still show their glyphs: rib 4 implies three stars and gold, hence no faults,
    hence magnificent, so it can only ever under-report, never invent one. */
 G.ui.eventRow((ev,s)=>((s.magnifEv&&s.magnifEv[ev.id])||(s.ribbons&&s.ribbons[ev.id]>=4))?'<span title="Magnificent ribbon: under par with no faults">🏵️</span>':'');
 G.quest.addAch({id:'magnif5',icon:'🏵️',label:'Magnificent',desc:'Earn 5 magnificent ribbons (under par, no faults)',v:s=>s.magnif||0,goal:5,r:{g:3,k:1}});
 G.quest.addAch({id:'spook10',icon:'🧘',label:'Bombproof',desc:'Settle your horse after 10 spooks',v:s=>(s.life&&s.life.spook)||0,goal:10,r:{c:250}});
 G.quest.addAch({id:'emote25',icon:'🎭',label:'Show pony',desc:'Show off 25 tricks and emotes',v:s=>(s.life&&s.life.emote)||0,goal:25,r:{c:200,g:1}});
 G.quest.addAch({id:'bond5',icon:'💞',label:'Heart-bonded',desc:'Reach bond Lv 5 with any horse',v:s=>Math.max(0,...s.horses.map(h=>bondLevel(h))),goal:5,r:{g:5,k:1}});
 G.quest.addDaily({type:'magnif',icon:'🏵️',label:'Win a magnificent ribbon',goal:1,r:{c:200,g:3,p:25}});
 G.quest.addDaily({type:'emote',icon:'🎭',label:'Show off 3 tricks or emotes',goal:3,r:{c:60,g:1,p:5}});
 G.quest.addDaily({type:'whistle',icon:'🎵',label:'Whistle a horse over',goal:1,r:{c:50,g:1,p:5}});
 G.world.addBoard({k:'magnif',g:'events',label:'🏵️ Magnificent ribbons',rate:0.4,val:s=>s.magnif||0});

 /* ---- coat dirt (no chores required) ---------------------------------------------------------- */
 const DIRT=new THREE.Color('#6b5438');
 function applyDirt(){
  const RIG=G.horse.RIG(); const h=ridden(); if(!RIG||!RIG.skin||!h)return;
  const dirt=1-Math.min(1,((h.needs&&h.needs.clean)==null?100:h.needs.clean)/100);
  const mats=Array.isArray(RIG.skin.material)?RIG.skin.material:[RIG.skin.material];
  for(const m of mats){ if(!m||!m.color)continue; if(!m.userData.cleanColor)m.userData.cleanColor=m.color.clone();
   m.color.copy(m.userData.cleanColor).lerp(DIRT,dirt*0.4); m.userData.dirt=dirt; }
 }
 G.on('coat',()=>{const s=G.save.fresh();const live=ridden();const hs=s&&s.horses[G.horse.rideIdx()];if(hs&&live)live.needs=hs.needs;setTimeout(applyDirt,0);applyDirt();});
 G.on('interval30',()=>{const s=G.save.fresh();const live=ridden();const hs=s&&s.horses[G.horse.rideIdx()];if(hs&&live)live.needs=hs.needs;applyDirt();});

 /* ---- rider emotes + guitar ------------------------------------------------------------------- */
 const gestures=createGesturePlayer(THREE);
 const RIDER_EMOTES={
  wave:{label:'👋 Wave',tier:'free'},
  salute:{label:'🎩 Dressage salute',tier:'free'},
  thumbs:{label:'👍 Thumbs up',tier:'earn',hint:'Earn 60 ribbons',own:s=>(s.ribbonTotal||0)>=60},
  clap:{label:'👏 Clap',tier:'free'},
  cheer:{label:'🙌 Cheer',tier:'earn',hint:'Win a magnificent ribbon',own:s=>(s.magnif||0)>=1},
  victory:{label:'✌️ Peace',tier:'free'},
  highfive:{label:'✋ High five',tier:'free'},
  heart:{label:'🫶 Big heart',tier:'free'},
  kiss:{label:'😘 Blow a kiss',tier:'free'},
  hug:{label:'🤗 Hug',tier:'free'},
  selfie:{label:'🤳 Selfie',tier:'earn',hint:'Reach mastery 5 with any breed',own:s=>Object.values(s.mastery||{}).some(v=>v>=5)},
  dance:{label:'💃 Dance',tier:'free'},
  airguitar:{label:'🎸 Air guitar',tier:'earn',hint:'Win a race trophy',own:s=>!!(s.trophies&&Object.keys(s.trophies).some(k=>/^r/.test(k)))},
  guitar:{label:'🎸 Strum the guitar',tier:'earn',hint:'Season pass free track tier 20',still:true},
  backflip:{label:'🤸 Backflip',tier:'earn',hint:'Reach bond Lv 4 with any horse',own:s=>s.horses.some(h=>bondLevel(h)>=4)},
  bow:{label:'🙇 Bow',tier:'free'},
  point:{label:'👉 Point',tier:'free'},
  look:{label:'🔭 Look far',tier:'free'},
  come:{label:'👐 Come here',tier:'earn',hint:'Reach bond Lv 2 with any horse',own:s=>s.horses.some(h=>bondLevel(h)>=2)},
  what:{label:'🤷 What?',tier:'free'},
  think:{label:'🤔 Think',tier:'free'},
  shh:{label:'🤫 Shhh',tier:'free'},
  laugh:{label:'😂 Laugh',tier:'free'},
  cry:{label:'😢 Cry',tier:'free'},
  facepalm:{label:'🤦 Oh no',tier:'free'},
  dismiss:{label:'🙄 Never mind',tier:'free'},
  stretch:{label:'🥱 Stretch',tier:'free'},
  brush:{label:'🧽 Brush horse',tier:'free',still:true},
 };
 for(const k in RIDER_EMOTES)Object.assign(RIDER_EMOTES[k],{dur:GESTURES[k].dur,free:!!GESTURES[k].free});
 /** what the game lets the rider do by itself; nobody chooses it from the page */
 const OWN_GESTURES={yes:{dur:GESTURES.yes.dur,label:'Yes!',tier:'free'}};
 const gestureOf=k=>RIDER_EMOTES[k]||OWN_GESTURES[k]||null;
 G.money.rewardKind('emote',(s,v)=>{s.emotes=s.emotes||{};s.emotes[v]=1;},v=>'🎭 '+((RIDER_EMOTES[v]&&RIDER_EMOTES[v].label)||v));
 G.net?.words?.add('riderEmote',[...Object.keys(RIDER_EMOTES),...Object.keys(OWN_GESTURES)]);
 try{const PF=G.tables.PASS_FREE;if(PF&&PF[19])PF[19].emote='guitar';}catch(e){}
 const emoteOwned=(s,k)=>{const E=RIDER_EMOTES[k];if(!E)return false;if(E.tier==='free')return true;if(s&&s.emotes&&s.emotes[k])return true;return !!(E.own&&s&&E.own(s));};
 const CHORDS=[[196,247,294,392,494],[147,220,294,370,440],[165,247,330,392,494],[131,196,262,330,523]];let chord=0;
 const sStrum=()=>{const c=CHORDS[chord++%CHORDS.length];c.forEach((f,i)=>{G.beep(f,f*.997,.55,'triangle',.055,i*.022);G.beep(f*2,f*1.994,.18,'sine',.018,i*.022);});};
 /** Lets the rider do gesture `type`. `hold` (0..1 of its time) keeps the pose, for the photo studio; `quiet`: the game itself wants it. */
 function riderEmote(type,{hold=null,quiet=false}={}){
  const E=gestureOf(type); if(!E)return false;
  const s=G.save.fresh(),on=G.onFoot?.on,R=on?G.onFoot.rider:player.rider,say=m=>{if(!quiet)toast(m);return false;};
  if(!quiet&&!emoteOwned(s,type))return say('🔒 '+E.label+' — '+E.hint);
  if(!R||!R.sk)return say('Your rider is still saddling up…');
  if(hold==null){
   const need=GESTURES[type].still||GESTURES[type].ground;
   if(!GESTURES[type].free&&Math.abs(player.speed)>(on&&!need?2.4:.6))return say(on?'Stand still first.':'Come to a halt first: both hands are needed.');
   if(player.y>0||player.flying)return say(player.flying?'Hold on tight up here!':'Come to a halt first.');
   if(type==='backflip'&&!on)return say('Get off first: a backflip needs firm ground.');
   if(on&&(G.onFoot.busy||type==='backflip'&&G.onFoot.sitting))return say('Your hands and feet are busy just now.');
  }
  if(player.riderEmote){if(player.riderEmote.hold==null&&!quiet)return false;endGesture();}
  player.riderEmote={type,t:0,dur:E.dur,strum:0,hold};
  if(hold!=null)return true;manners.answer(type);
  if(type==='guitar'){chord=0;sStrum();}else if(type==='cheer'||type==='laugh'){try{G.sChime();}catch(e){}}
  else if(type==='clap'){for(let i=0;i<7;i++)G.beep(1500+i%2*180,700,.035,'square',.018,.42+i/2.9);}
  if(quiet)return true;
  G.quest.dailyEvt('emote',1);
  if(type==='brush')G.quest.dailyEvt('brush',1);
  return true;
 }
 /* the people of the valley wave back, and sometimes first */
 const manners=createWaveBack({people:()=>G.world.npcList||[],seen:e=>!!G.world.npcCharacters?.get(e.def.id)?.root.visible,player,busy:()=>!!(G.course?.get?.()||G.photoPause||player.flying||G.dialogue?.speaker)});
 function endGesture(){const e=player.riderEmote;player.riderEmote=null;for(const R of [player.rider,G.onFoot?.walker?.()&&G.onFoot.rider])if(R)gestures.clear(R);return e;}
 /** hearts where they belong: from the hand after a kiss, over the arms, round the horse's neck */
 const at=new THREE.Vector3();
 function hearts(e,R){
  if(e.hold!=null||e.hearts||!R.rig?.bones)return;const p=e.t/e.dur,when={kiss:.56,heart:.30,hug:.45}[e.type];if(!when||p<when)return;e.hearts=true;
  R.rig.bones[e.type==='heart'?'Head':'hand_r'].getWorldPosition(at);if(bursts.length<6)burst(at.x,at.y+(e.type==='heart'?.42:.10),at.z,'heart',e.type==='kiss'?2:3);
 }
 /* after the rider's own pose of this frame (the saddle: driveRider; the ground: on-foot.js) */
 G.on('riderGesture',(R,tm,dt)=>{
  const e=player.riderEmote; if(!e){if(R.holds)gestures.clear(R);return false;}
  const on=!!G.onFoot?.on;if(R!==(on?G.onFoot.rider:player.rider))return false;
  if(e.hold==null){
   e.t+=dt||0;
   if(e.type==='guitar'&&(e.strum+=dt||0)>=1.29){e.strum=0;sStrum();}
   if(e.t>=e.dur){endGesture();if(e.type==='brush')finishBrush();return false;}
  }
  gestures.pose(R,e,{seat:!on,mount:player.mesh});hearts(e,R);return true;
 });
 function finishBrush(){
  try{G.ui.renderCare();const b=document.querySelector('#carePanel [data-care="groom"]');if(b)b.click();}catch(e){}
 }
 /* the campfire by the ranch house: a place to sit and play. It stood inside the home arena at (4,9),
    on the dressage figures (its collider stopped a horse dead on the E to M line), so it sits just
    outside the arena mouth now, off every race line. */
 const FIRE={x:-19,z:27};
 try{
  const gh=G.world.groundH(FIRE.x,FIRE.z); const g=new THREE.Group(); g.position.set(FIRE.x,gh,FIRE.z);
  const logM=new THREE.MeshStandardMaterial({color:0x5a3d24,roughness:0.9});
  for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.55,7),logM);l.rotation.z=Math.PI/2;l.rotation.y=i*Math.PI/3;l.position.set(Math.cos(i*Math.PI/3)*0.32,0.09,Math.sin(i*Math.PI/3)*0.32);g.add(l);}
  for(let i=0;i<3;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.3,0.22,10),new THREE.MeshStandardMaterial({color:0x8d8378,roughness:1}));s.position.set(Math.cos(i*2.1)*1.3,0.11,Math.sin(i*2.1)*1.3);g.add(s);}
  const flame=new THREE.Mesh(new THREE.ConeGeometry(0.18,0.5,8),new THREE.MeshStandardMaterial({color:0xffa030,emissive:0xff6a10,emissiveIntensity:1.4,transparent:true,opacity:0.9}));flame.position.y=0.32;g.add(flame);
  const light=G.lampLight.lamp(0xffa040,0.9,7);light.position.y=0.6;g.add(light);
  G.scene.add(g); G.world.colliders.push({x:FIRE.x,z:FIRE.z,r:0.8});
  let flameTime=0;
  G.world.addThing({kind:'camp',id:'ranchfire',x:FIRE.x,z:FIRE.z,g:null,label:()=>'🎸 Play a tune by the fire (E)',use:()=>{riderEmote(emoteOwned(G.save.fresh(),'guitar')?'guitar':'airguitar');},tick:dt=>{flameTime+=dt;flame.scale.y=1+Math.sin(flameTime*9)*0.12;flame.rotation.y=flameTime*2;}});
 }catch(e){console.warn('campfire',e);}

 /* ---- emote panel ----------------------------------------------------------------------- */
 G.ui.action('bpe',(args)=>{
  const [what,a1]=args;
  if(what==='rem'){if(emoteOwned(G.save.fresh(),a1))G.hidePanels();riderEmote(a1);}
  else if(what==='tab'){actionTab=a1==='you'?'you':'horse';G.ui.rerender('emotePanel');$('emotePanel')?.querySelector('.ga-tabs [aria-selected=true]')?.focus?.({preventScroll:true});}
  else if(what==='hem'){if(!performHorsePanelAction(G,a1))refreshHorseActionPanel();}
  else if(what==='whistleHorse'){G.save.sync(s=>{s.whistleHorse=s.whistleHorse===+a1?null:+a1;});G.ui.renderStable();}
  else if(what==='pet'){const b=document.querySelector('#carePanel [data-care="pet"]');if(b)b.click();}
  else if(what==='brush'){G.hidePanels();riderEmote('brush');}
  else if(what==='whistle'){G.hidePanels();doWhistle();}
 });
 const actionCss=document.createElement('style');actionCss.id='horse-action-styles';actionCss.textContent=`
 #emotePanel .ga-part[hidden]{display:none!important}
 #emotePanel.se-fr>.ph{display:none!important}   /* the frame has the title and the cross already */
 :root:root #emotePanel .ga-tabs{display:flex!important;gap:8px;margin:0 0 16px!important;padding:5px!important;background:#e6e0cf!important;border-radius:14px!important;width:max-content;max-width:100%}
 :root:root #emotePanel .ga-tabs button{min-height:44px!important;padding:9px 24px!important;border:0!important;border-radius:10px!important;background:transparent!important;color:#46584f!important;font-size:15px!important;box-shadow:none!important}
 :root:root #emotePanel .ga-tabs button[aria-selected=true]{background:#263d36!important;color:#fffaf0!important}
 #emotePanel .ga-grid.ga-wide{grid-template-columns:repeat(auto-fill,minmax(168px,1fr))}
 #emotePanel .ga-wide .ga-pic{aspect-ratio:300/225;background:url("assets/textures/rider-gestures/horse.webp?v=1") 0 0/500% 200% #e9ddc0}
 :root:root #emotePanel .ga-grid .ga-card:disabled{opacity:1!important}
 :root:root #emotePanel .ga-grid .ga-card:disabled:hover{transform:none;border-color:#dcd2ba!important}
 #emotePanel .ga-card:disabled:not([data-locked=true]) .ga-pic{opacity:.62}
 #emotePanel .ga-say{margin:14px 0 9px;font-size:14.5px;line-height:1.45;color:#52675b}
 #emotePanel .ga-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}
 :root:root #emotePanel .ga-grid .ga-card{display:flex!important;flex-direction:column;align-items:stretch;min-width:0;padding:0!important;overflow:hidden;border:1px solid #dcd2ba!important;border-radius:13px!important;background:#fffaf0!important;text-align:center;color:#263d36!important;box-shadow:0 1px 2px #4a3a1c14!important;transition:transform .16s,border-color .16s}
 :root:root #emotePanel .ga-grid .ga-card:hover{border-color:#c9a65a!important;transform:translateY(-2px)}
 :root:root #emotePanel .ga-grid .ga-card:active{transform:none}
 #emotePanel .ga-pic{display:block;width:100%;aspect-ratio:220/250;background:var(--ga-sheet) 0 0/700% 400% #e9ddc0}
 #emotePanel .ga-name{padding:8px 6px 9px;font-size:14px;font-weight:700;line-height:1.25}
 #emotePanel .ga-card small{padding:0 8px 10px;margin-top:-4px;font-size:12.5px;line-height:1.35;color:#62766b}
 #emotePanel .ga-locked .ga-pic,#emotePanel [data-locked=true] .ga-pic{filter:grayscale(.9) opacity(.55)}
 #emotePanel .horse-action-heading{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:4px 0 10px;color:#263d36}#emotePanel .horse-action-heading h3{font:24px/1.2 Georgia,serif;margin:0}#emotePanel .horse-action-heading small{font-size:13px;color:#62766b;white-space:nowrap}#emotePanel .horse-action-status{font-size:14px;line-height:1.5;color:#52675b;background:#f5f0e4;padding:12px;border-radius:10px;margin-bottom:12px}#emotePanel .horse-action-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#emotePanel .horse-action-grid button{min-width:0;min-height:48px;white-space:normal;text-align:left;padding:11px 13px;font-size:14px;line-height:1.4}#emotePanel .horse-action-grid button small{display:block;font-size:12px;margin-top:3px;color:#62766b}#emotePanel .horse-action-grid button:disabled{opacity:.6}#emotePanel .horse-action-note{font-size:13px;line-height:1.5;color:#62766b;margin:12px 0}#emotePanel .rider-actions summary{cursor:pointer;min-height:44px;display:list-item;padding:11px 0;font-size:14px;color:#263d36}#emotePanel .rider-actions p{font-size:13px;color:#62766b;line-height:1.5}#emotePanel [data-horse-action-progress]{display:block;width:100%;height:5px;accent-color:#b2944d;margin:10px 0 0}#emotePanel [data-horse-action-progress][hidden]{display:none}
 @media(max-width:620px){#emotePanel .ga-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#emotePanel .ga-grid.ga-wide{grid-template-columns:repeat(2,minmax(0,1fr))}:root:root #emotePanel .ga-tabs{width:100%}:root:root #emotePanel .ga-tabs button{flex:1;padding:9px 12px!important;white-space:nowrap}}
 @media(max-height:480px){:root:root #emotePanel .ga-tabs{margin:0 0 2px!important;padding:3px!important}:root:root #emotePanel .ga-tabs button{min-height:44px!important;padding:8px 20px!important}#emotePanel .horse-action-heading{margin:0 0 4px}#emotePanel .horse-action-heading h3{font-size:20px}#emotePanel .horse-action-status{padding:0 0 6px;margin:0;background:none}#emotePanel .ga-say{margin:4px 0 7px}}
 @media(prefers-reduced-motion:reduce){:root:root #emotePanel .ga-grid .ga-card{transition:none}}
 `;document.head.appendChild(actionCss);
 const actionEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function refreshHorseActionPanel(){
  const p=$('emotePanel');if(!p||p.style.display==='none')return;
  const status=p.querySelector('[data-horse-action-status]');if(!status)return;
  const state=horseActionReadiness(G),key=state.supported.join('|');
  if(p.dataset.horseActionOptions!==key){G.ui.rerender('emotePanel');return;}
  if(status.textContent!==state.status)status.textContent=state.status;
  const progress=p.querySelector('[data-horse-action-progress]');if(progress){progress.hidden=!state.action;progress.value=state.action?.progress??Math.min(1,(state.action?.t||0)/(state.action?.dur||1));}
  for(const button of p.querySelectorAll('[data-horse-action]'))button.disabled=state.blocked||button.dataset.locked==='true';
 }
 /* the rider's gestures on this page: little pictures (tools/rider-gestures), in this order, seven in a row */
 const GESTURE_PICTURES=['wave','salute','thumbs','clap','cheer','victory','highfive','heart','kiss','hug','selfie','dance','airguitar','guitar','backflip','bow','point','look','come','what','think','shh','laugh','cry','facepalm','dismiss','stretch'];
 /* and the horse's: horse.webp, five in a row */
 const HORSE_PICTURES=['nuzzle','toss','graze','rear','bow','kick','paw','look','come','brush'],plain=t=>String(t).replace(/^[^\p{L}]+/u,'');
 const horsePicture=k=>{const i=HORSE_PICTURES.indexOf(k);return i<0?'':'<i class="ga-pic" style="background-position:'+i%5*25+'% '+Math.floor(i/5)*100+'%"></i>';};
 let actionTab='horse';
 const gestureCard=(s,k)=>{const E=RIDER_EMOTES[k],i=GESTURE_PICTURES.indexOf(k);if(!E||i<0)return '';const own=emoteOwned(s,k),name=E.label.replace(/^[^\p{L}]+/u,''),row=Math.floor(i/7);
  return '<button class="ga-card'+(own?'':' ga-locked')+'" data-fx="bpe:rem:'+k+'" aria-label="'+actionEscape(name+(own?'':'. '+E.hint))+'"><i class="ga-pic" style="background-position:'+(i%7/6*100).toFixed(3)+'% '+(row/3*100).toFixed(3)+'%"></i><span class="ga-name">'+(own?'':'🔒 ')+actionEscape(name)+'</span>'+(own?'':'<small>'+actionEscape(E.hint)+'</small>')+'</button>';};
 G.ui.panel({id:'emotePanel',title:'Horse actions',dock:{label:'🎭',after:'chatBtn',title:'Horse actions ('+String(G.key('emoteBar')||'').replace('Key','')+')'},hotkey:G.key('emoteBar'),
  render(p,s){
   const h=s.horses[G.horse.rideIdx()]||{},state=horseActionReadiness(G),{target:rig,native,supported:actionNames}=state,wild=!!G.mastery?.isWild();
   p.dataset.horseActionOptions=actionNames.join('|');
   const list=GESTURE_PICTURES.filter(k=>RIDER_EMOTES[k]),cards=free=>'<div class="ga-grid">'+list.filter(k=>!!RIDER_EMOTES[k].free===free).map(k=>gestureCard(s,k)).join('')+'</div>',you=actionTab==='you'&&!wild;
   p.style?.setProperty?.('--ga-sheet','url("assets/textures/rider-gestures/'+(s.rider?.body==='m'?'m':'f')+'.webp?v=1")');
   const horse=actionNames.map(k=>{const E=EMOTES[k];if(!E)return '';const ok=emoteUnlocked(h,k),record=rig?.heroMotion?.actionDescriptor?.(k);
    return '<button class="ga-card" data-fx="bpe:hem:'+k+'" data-horse-action="'+k+'" data-locked="'+(!ok)+'" '+(ok&&!state.blocked?'':'disabled')+'>'+horsePicture(k)+'<span class="ga-name">'+(ok?'':'🔒 ')+actionEscape(plain(E.label))+'</span>'+(record?.dismountedOnly&&!wild&&!(G.horse.player.onFoot||G.onFoot?.on)?'<small>Steps the rider off first</small>':'')+(!ok?'<small>'+actionEscape(E.lockHint)+'</small>':'')+'</button>';}).join('');
   return '<div class="ph">Horse actions <button data-fx="close" style="margin-left:auto" aria-label="Close horse actions">✖</button></div>'
   +(wild?'':'<div class="ga-tabs" role="tablist">'+[['horse','Your horse'],['you','You']].map(([k,n])=>'<button role="tab" aria-selected="'+(you===(k==='you'))+'" data-fx="bpe:tab:'+k+'">'+n+'</button>').join('')+'</div>')
   +'<section class="ga-part"'+(you?' hidden':'')+'><div class="horse-action-heading"><h3>'+actionEscape(h.name||'Your horse')+'</h3><small>Bond Lv '+bondLevel(h)+'</small></div>'
   +'<div class="horse-action-status"><span data-horse-action-status role="status" aria-live="polite">'+actionEscape(state.status)+'</span><progress data-horse-action-progress aria-label="Horse action progress" max="1" value="'+(state.action?.progress||0)+'"'+(state.action?'':' hidden')+'></progress></div>'
   +'<div class="ga-grid ga-wide">'+horse
   +(wild?'':[['come','bpe:whistle','Whistle'],['brush','bpe:brush','Brush']].map(([k,fx,n])=>'<button class="ga-card" data-fx="'+fx+'">'+horsePicture(k)+'<span class="ga-name">'+n+'</span></button>').join(''))+'</div>'
   +(native&&actionNames.includes('liedown')?'<p class="horse-action-note">'+(wild?'Let your horse finish resting and getting up before returning to riding.':'Lie down includes resting and getting up. Mounting waits until your horse is ready.')+'</p>':'')
   +'</section>'
   +(wild?'':'<section class="ga-part rider-actions"'+(you?'':' hidden')+'><div class="horse-action-heading"><h3>Rider emotes</h3><small>'+list.filter(k=>emoteOwned(s,k)).length+' of '+list.length+'</small></div><p class="ga-say">One hand keeps the reins: do these while you ride.</p>'+cards(true)+'<p class="ga-say">These need both hands: at a halt or on foot.</p>'+cards(false)+'</section>');
  }});
 let actionPanelClock=0;
 G.on('tick',dt=>{actionPanelClock+=dt;if(actionPanelClock<.2)return;actionPanelClock=0;refreshHorseActionPanel();});

 /* ---- Care / Stable surfaces ---------------------------------------------------------------- */
 G.ui.careHeader((s,h)=>{
  const lv=bondLevel(h),P=persOf(h);
  return '<div style="font-size:12.5px"><b>❤️ Bond Lv '+lv+' · '+BOND_NAMES[lv]+'</b> · '+(h.bond||0)+'/100'+(lv<5?' · next at '+BOND_LEVELS[lv+1]+': '+BOND_UNLOCKS[lv+1]:' · every unlock earned')+'</div>'
  +'<div style="font-size:11px;color:#8c7a63">'+persTraits(h)+' · ride '+RIDE_BOND_CAP+' bond/day ('+((h.bondDay&&h.bondDay.date===new Date().toDateString())?h.bondDay.n:0)+' today)'+(P.exhaust==='stop'?' · stops when blown':'')+'</div>';
 });
 G.ui.careSection((s,h)=>{
  const lv=bondLevel(h); const pa=petAnimFor(h);
  return '<div class="crow" style="gap:5px;flex-wrap:wrap;margin-top:4px"><span class="lbl" style="font-size:11px">Bond</span>'
  +'<button data-fx="bpe:pet" title="'+pa.label+'">💗 '+pa.label+'</button><button data-fx="bpe:brush" title="Brush '+h.name+' ('+String(G.key('brush')||'').replace('Digit','key ')+')">🧽 Brush</button><button data-fx="bpe:whistle">🎵 Whistle</button><button data-fx="open:emotePanel">Horse actions</button></div>'
  +'<div style="font-size:11px;color:#8c7a63">'+[1,2,3,4,5].map(l=>(lv>=l?'✅':'🔒')+' Lv '+l+' '+BOND_NAMES[l]+': '+BOND_UNLOCKS[l]).join('<br>')+'</div>';
 });
 G.ui.stableRow((h,i)=>{const s=G.save.fresh()||{};const fav=s.whistleHorse===h.id;return (i===G.horse.rideIdx()?'':'<button data-fx="bpe:whistleHorse:'+h.id+'"'+(fav?' class="claimBtn"':'')+' title="The horse your whistle calls">'+(fav?'🎵 Whistle ✓':'🎵')+'</button>')+'<span style="font-size:11px;color:#8c7a63" title="'+persTraits(h).replace(/"/g,'&quot;')+'">bond Lv '+bondLevel(h)+' · '+BOND_NAMES[bondLevel(h)]+'</span>';});

 /* ---- per-frame ------------------------------------------------------------------------------- */
 let hintT=0,petHinted=false,sparkT=0;
 G.on('tick',(dt,t)=>{
  tickBursts(dt);manners.tick(dt);
  /* heart-bonded: a little heart sparkle streams off a Lv 5 horse at the gallop */
  if(Math.abs(player.speed)>8&&player.y<=0&&!player.flying&&bondLevel()>=5){sparkT-=dt;if(sparkT<=0){sparkT=0.35;if(bursts.length<6)burst(player.pos.x-Math.sin(player.heading)*1.4,G.world.groundH(player.pos.x,player.pos.z)+1.2,player.pos.z-Math.cos(player.heading)*1.4,'heart',2);}}
  tickWhistle(dt);
  tickSpooks(dt);
  // Consume the core's immutable collision-resolved frame once, for this horse.
  // Jumping can build riding bond; walking on foot, flight and vehicles cannot.
  const frameTravel=G.horse.frameTravel;
  if(frameTravel!==lastRideTravel){
   lastRideTravel=frameTravel;
   const horse=ridden();
   if(horse?.id!=null&&frameTravel?.mountId===horse.id&&Number.isFinite(frameTravel.bond)&&frameTravel.bond>0){
    rideAcc+=frameTravel.bond;
    if(rideAcc>=200){rideAcc-=200;bondRide(frameTravel.mountId);}
   }
  }
  if(player.riderEmote&&player.riderEmote.hold==null){const e=player.riderEmote;if((player.flying||player.y>.6||G.onFoot?.on&&G.onFoot.busy||Math.abs(player.speed)>(G.onFoot?.on?3:1.5)&&!GESTURES[e.type].free))endGesture();}
  if(t-hintT>45&&player.y<=0&&Math.abs(player.speed)<2){hintT=t;for(const a of G.horse.herd()){if(Math.hypot(a.pos.x-player.pos.x,a.pos.z-player.pos.z)<3.2){if(!petHinted){petHinted=true;toast('💗 Press '+String(G.key('pet')||'G').replace('Key','')+' to pet '+((G.horse.myHorses[a.idx]||{}).name||'the horse'));}break;}}}
 });
 G.on('courseFinish',({ev,RB})=>{ if(ev?.race&&(G.course?.get?.()?.place===1||RB?.rib>=5))setTimeout(()=>{if(!player.riderEmote&&!player.flying)riderEmote('yes',{quiet:true});},250); });
 G.on('state',o=>{
  const h=ridden()||{}; const RIG=G.horse.RIG();
  o.horse=o.horse||{}; o.horse.bondLevel=bondLevel(h); o.horse.emote=RIG.emote?RIG.emote.type:null; o.horse.clean=h.needs?Math.round(h.needs.clean):null; o.horse.persTraits=h.pers?persTraits(h):null;
  o.player=o.player||{}; o.player.blown=!!player.blown; o.player.exhaustT=Number((player.exhaustT||0).toFixed(2));
  o.spook={t:Number(spook.t.toFixed(2)),cd:Number(spook.cd.toFixed(1))};
  o.whistle={target:whistle.target?whistle.target.idx:null,t:Number(whistle.t.toFixed(1)),cd:Number(whistle.cd.toFixed(1))};
  o.riderEmote=player.riderEmote?player.riderEmote.type:null;
  o.bondDay=h.bondDay||null;
 });
 G.on('boot',()=>{refreshRecov();syncLiveBond();});

 /* ---- exports for the other packages ---------------------------------------------------------- */
 Object.assign(G.horse,{burst,flushBondToasts:flushToasts,bondLevel,persOf,addBond,drink,persWhistleOk,persExhaust,persFearless,persRecover,persTraits,horseEmotes,riderEmote,emoteOwned,gesturePictures:GESTURE_PICTURES,emoteUnlocked,endGesture,gestures,doWhistle,petNearby,RIDER_EMOTES,PET_ANIMS,BOND_LEVELS,BOND_NAMES,BOND_UNLOCKS,PERS_DEFAULT,spook,whistle,applyDirt,flushBondToasts:flushToasts,syncLiveBond,log:LOG});
}
