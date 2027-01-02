/* Feature package 'mastery-style' — the breed mastery ladder and everything it pays out.

   One ladder, read by six features. A real breed climbs ten rungs (one per horse of that breed
   you have ever owned; a named coat variant counts toward its base breed), a fantasy horse
   climbs five and counts only duplicates of itself. The rungs unlock, in order: a breed perk,
   the natural hair dyes, a second perk, the first tier of mane and tail styles, a third perk,
   the bold dyes, a fourth perk, the second tier of styles, bareback riding, and the master
   perk. Fantasy horses get exclusive effect accessories (frostfall manes, night masks, prism
   horns) instead of dyes, and Free Run — riding as the horse, no rider — at the top.

   Perks are exposed only as G.addMul factors and the 'ride' hook, so the movement code, the
   course engine and the stat system never see them. Looks are rendered by
   assets/horse-style.js on the mount, the pasture herd and club mates' horses alike.

   Owned by that package: edit only this file and the inline hot spots assigned to it
   (masteryOf, the mastery block of renderCare, riderSeat's bareback line, riderLegs' saddle
   test, grantStatXp's 'sxp' factor). See index.js for the contract. Nothing runs at import. */
import {createHorseStyle} from '../horse-style.js?v=hair-cuts-1';
import {createStyleView} from '../style-view.mjs?v=outfits-1';
export const id='mastery-style';
export function install(G){
 const {THREE,$}=G, T=G.tables, player=G.horse.player;
 let lastToast=''; const toast=m=>{lastToast=String(m);try{G.toast(m);}catch(e){}};   // recorded, so a headless check can read what the player was told
 const fresh=()=>G.save.fresh(), sync=fn=>G.save.sync(fn);
 const rideIdx=()=>G.horse.rideIdx(), ridden=()=>G.horse.ridden(), RIG=()=>G.horse.RIG(), TACK=()=>G.horse.TACK();
 const breedRow=b=>T.BREEDS3.find(x=>x[0]===b), breedLabel=b=>G.horse.breedLabel(b);
 const HS=createHorseStyle({THREE});
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 /* ===== 1. The ladder ================================================================== */
 const FANTASY_TIERS={Mythic:1,Dragon:1,Legendary:1};
 function isFantasy(b){const r=breedRow(b);if(!r)return false;const o=r[7]||{};return !!(FANTASY_TIERS[r[2]]||o.coat||o.horn||o.wings||o.dragon);}
 function maxOf(b){return isFantasy(b)?5:10;}
 G.masteryMax=maxOf;                                        // masteryOf clamps to this
 const masteryOf=(s,b)=>G.xp.masteryOf(s,b);
 const LADDER={
  1:{id:'perk1',label:'Breed perk I',icon:'🎯'},2:{id:'dye1',label:'Natural hair dyes',icon:'🎨'},
  3:{id:'perk2',label:'Breed perk II',icon:'🎯'},4:{id:'style1',label:'Mane & tail styles I · browband studs',icon:'💇'},
  5:{id:'perk3',label:'Breed perk III',icon:'🎯'},6:{id:'dye2',label:'Bold hair dyes · sparkle trail',icon:'🌈'},
  7:{id:'perk4',label:'Breed perk IV · Fresh air',icon:'🎯'},8:{id:'style2',label:'Mane & tail styles II · stable badge 🎖️',icon:'💇'},
  9:{id:'bare',label:'Bareback riding',icon:'🐎'},10:{id:'perk5',label:'Master perk · +10% XP',icon:'👑'}};
 const LADDER_F={1:{id:'perk1',label:'Breed perk I',icon:'🎯'},2:{id:'acc1',label:'Exclusive accessory I · styles I',icon:'✨'},
  3:{id:'perk2',label:'Breed perk II',icon:'🎯'},4:{id:'acc2',label:'Exclusive accessory II · styles II · bold dyes',icon:'✨'},
  5:{id:'wild',label:'Free Run · master perk',icon:'🐎'}};
 function ladderOf(b){ if(isFantasy(b))return LADDER_F; const r=breedRow(b); if(r&&r[2]==='Epic'){const L=Object.assign({},LADDER);L[9]={id:'bare',label:'Bareback riding · Free Run',icon:'🐎'};return L;} return LADDER; }
 Object.assign(T.MASTERY_UNLOCKS,{1:'Breed perk',2:'Natural hair dyes',3:'Breed perk II',4:'Mane & tail styles I + browband studs',5:'Breed perk III',6:'Bold hair dyes + sparkle trail',7:'Breed perk IV · Fresh air: recover from blown 30% faster',8:'Mane & tail styles II + stable badge 🎖️',9:'Bareback riding',10:'Master perk + 10% XP'});
 /* what each cosmetic needs, by ladder */
 const NEED={styleT1:b=>isFantasy(b)?2:4, styleT2:b=>isFantasy(b)?4:8, dye1:b=>2, dye2:b=>isFantasy(b)?4:6, studs:b=>isFantasy(b)?2:4, trail:b=>isFantasy(b)?3:6, bare:b=>isFantasy(b)?5:9};
 function canWild(s,h){ if(!h)return false; const M=masteryOf(s,h.breed); if(isFantasy(h.breed))return M>=5; const r=breedRow(h.breed); return !!r&&r[2]==='Epic'&&M>=9; }

 /* ===== 2. Perks ======================================================================= */
 /* fx keys: accel speed agility jump flySpeed (multipliers) · drain regen (stamina multipliers)
    · blownAt (recover from blown above this) · boostMul (race boost length) · xp (+fraction)
    · sxp{stat:+fraction} · evXp{race|jump|dressage:+fraction} · coin bond (multipliers)
    · momentum (drain falls the longer you gallop) · perTack{regen|xp} per Epic+ tack piece
    · worthy (XP +15% at bond 80+) */
 const PERKS={
  quickStart:{label:'Quick off the Mark',desc:'+15% acceleration',fx:{accel:1.15}},
  topGear:{label:'Top Gear',desc:'+6% top speed',fx:{speed:1.06}},
  surefoot:{label:'Surefooted',desc:'+10% agility in the turns',fx:{agility:1.10}},
  springHeels:{label:'Spring Heels',desc:'+12% jump',fx:{jump:1.12}},
  secondWind:{label:'Fresh Air',desc:'recovers from a blown gallop sooner',fx:{blownAt:.22}},
  durableDash:{label:'Lasting Burst',desc:'race boosts last half as long again',fx:{boostMul:1.5}},
  momentum:{label:'Rolling Stride',desc:'the longer the gallop, the less it costs (to −30%)',fx:{momentum:1}},
  freeRunner:{label:'Free Runner',desc:'−25% stamina at the gallop',fx:{drain:.75}},
  steadyHeart:{label:'Steady Heart',desc:'+15% stamina recovery',fx:{regen:1.15}},
  ironLungs:{label:'Iron Lungs',desc:'−15% stamina at the gallop',fx:{drain:.85}},
  quickLearner:{label:'Bright Spark',desc:'+25% acceleration XP from food',fx:{sxp:{accel:.25}}},
  keenStudent:{label:'Keen Student',desc:'+25% agility XP from food',fx:{sxp:{agility:.25}}},
  strongBack:{label:'Strong Back',desc:'+25% stamina XP from food',fx:{sxp:{stamina:.25}}},
  fleetStudy:{label:'Fleet Study',desc:'+25% speed XP from food',fx:{sxp:{speed:.25}}},
  bigJumper:{label:'Big Jumper',desc:'+25% jump XP from food',fx:{sxp:{jump:.25}}},
  xcCompetitor:{label:'Race Day Heart',desc:'+30% XP from races',fx:{evXp:{race:.3}}},
  showJumper:{label:'Show Jumper',desc:'+30% XP from jumping courses',fx:{evXp:{jump:.3}}},
  dressageMind:{label:'Dressage Mind',desc:'+30% XP from dressage tests',fx:{evXp:{dressage:.3}}},
  stylishRecovery:{label:'Dressed for Distance',desc:'+10% stamina recovery per Epic or better tack piece',fx:{perTack:{regen:.10}}},
  topOfClass:{label:'Polished Pupil',desc:'+7.5% XP per Epic or better tack piece',fx:{perTack:{xp:.075}}},
  quickStudy:{label:'Sharp Ears',desc:'+10% XP',fx:{xp:.10}},
  flyingLeap:{label:'Cloud Hop',desc:'+12% jump',fx:{jump:1.12}},
  aerialAcrobat:{label:'Light Feather',desc:'+10% speed in the air',fx:{flySpeed:1.10}},
  soaringSpeed:{label:'Tailwind',desc:'+20% speed in the air',fx:{flySpeed:1.20}},
  prizePurse:{label:'Prize Purse',desc:'+5% coins while riding this breed',fx:{coin:1.05}},
  trueBond:{label:'True Bond',desc:'+15% bond from care',fx:{bond:1.15}},
  ponyPower:{label:'Pony Power',desc:'+10% acceleration, −8% stamina cost',fx:{accel:1.10,drain:.92}},
  heavyHaul:{label:'Heavy Haul',desc:'race boosts last a quarter longer',fx:{boostMul:1.25}},
  worthyOnly:{label:'Only the Worthy',desc:'+15% XP once the bond is 80 or better',fx:{worthy:.15}},
  battleBond:{label:'Thick and Thin',desc:'+25% bond from care',fx:{bond:1.25}},
 };
 /* per breed: rungs [1,3,5,7,10] for a real breed, [1,3,5] for a fantasy one */
 const BREED_PERKS={
  'bay-sporthorse':['steadyHeart','secondWind','quickStudy','durableDash','topGear'],
  bay:['quickStart','secondWind','quickLearner','durableDash','topGear'],
  chestnut:['ponyPower','secondWind','keenStudent','momentum','trueBond'],
  palomino:['xcCompetitor','freeRunner','secondWind','durableDash','momentum'],
  haflinger:['strongBack','steadyHeart','ponyPower','momentum','trueBond'],
  grey:['dressageMind','surefoot','keenStudent','secondWind','topGear'],
  black:['stylishRecovery','topOfClass','secondWind','durableDash','momentum'],
  pinto:['surefoot','secondWind','keenStudent','durableDash','prizePurse'],
  appaloosa:['xcCompetitor','ironLungs','fleetStudy','momentum','topGear'],
  sunset:['topGear','secondWind','fleetStudy','durableDash','quickStudy'],
  iceland:['ironLungs','steadyHeart','strongBack','momentum','surefoot'],
  welsh:['ponyPower','springHeels','bigJumper','secondWind','showJumper'],
  stock:['quickStart','surefoot','keenStudent','durableDash','momentum'],
  fjord:['strongBack','steadyHeart','ironLungs','momentum','trueBond'],
  morgan:['quickStart','steadyHeart','fleetStudy','durableDash','prizePurse'],
  thoro:['topGear','xcCompetitor','fleetStudy','durableDash','momentum'],
  knab:['showJumper','springHeels','bigJumper','secondWind','surefoot'],
  vanner:['trueBond','steadyHeart','strongBack','momentum','prizePurse'],
  marwari:['surefoot','secondWind','keenStudent','durableDash','quickStudy'],
  lipiz:['dressageMind','surefoot','keenStudent','springHeels','quickStudy'],
  sport:['showJumper','springHeels','bigJumper','stylishRecovery','topOfClass'],
  akhal:['topGear','ironLungs','fleetStudy','durableDash','momentum'],
  percheron:['heavyHaul','strongBack','ironLungs','momentum','trueBond'],
  shire:['heavyHaul','strongBack','steadyHeart','momentum','trueBond'],
  clyde:['heavyHaul','ironLungs','strongBack','momentum','prizePurse'],
  aether:['stylishRecovery','topOfClass','worthyOnly'],
  sunspear:['topGear','freeRunner','worthyOnly'],
  meadowlight:['quickStart','quickLearner','worthyOnly'],
  tempest:['heavyHaul','ironLungs','battleBond'],
  eclipse:['topGear','xcCompetitor','worthyOnly'],
  glacier:['heavyHaul','steadyHeart','battleBond'],
  unicorn:['trueBond','steadyHeart','quickStudy'],
  pegasus:['flyingLeap','aerialAcrobat','soaringSpeed'],
  celestial:['trueBond','quickStudy','worthyOnly'],
  ember:['quickStart','freeRunner','topGear'],
  frost:['springHeels','ironLungs','surefoot'],
  aurora:['flyingLeap','aerialAcrobat','soaringSpeed'],
  phoenix:['aerialAcrobat','freeRunner','soaringSpeed'],
  frostdrake:['flyingLeap','ironLungs','soaringSpeed'],
  emberdrake:['aerialAcrobat','freeRunner','soaringSpeed'],
  amethyst:['flyingLeap','worthyOnly','soaringSpeed'],
  stormdrake:['aerialAcrobat','battleBond','soaringSpeed'],
  verdant:['flyingLeap','steadyHeart','soaringSpeed'],
  coaldrake:['aerialAcrobat','topGear','soaringSpeed'],
  thunderdrake:['aerialAcrobat','battleBond','soaringSpeed'],
  reefdrake:['flyingLeap','ironLungs','soaringSpeed'],
  honeydrake:['flyingLeap','steadyHeart','soaringSpeed'],
  peonydrake:['flyingLeap','aerialAcrobat','soaringSpeed'],
  moondrake:['flyingLeap','worthyOnly','soaringSpeed'],
  shadowmare:['topGear','secondWind','worthyOnly'],
  kestrel:['surefoot','quickStudy','trueBond'],
  _default:['quickStart','secondWind','durableDash','momentum','topGear'],
  _fantasy:['quickStart','secondWind','worthyOnly'],
 };
 const PERK_RUNGS=[1,3,5,7,10], PERK_RUNGS_F=[1,3,5];
 function perkRows(b){ const f=isFantasy(b); const ids=BREED_PERKS[b]||(f?BREED_PERKS._fantasy:BREED_PERKS._default); const rungs=f?PERK_RUNGS_F:PERK_RUNGS; return rungs.map((r,i)=>({rung:r,id:ids[i],def:PERKS[ids[i]]})).filter(x=>x.def); }
 function epicTack(s,h){ let n=0; const g=h&&h.gear||{}; for(const k in g){ const it=(s.tack||[]).find(x=>x.id===g[k]); if(it&&T.RARITIES.indexOf(it.rarity)>=3)n++; } return n; }
 function computePerks(s,h){
  const P={accel:1,speed:1,agility:1,jump:1,flySpeed:1,drain:1,regen:1,blownAt:.35,boostMul:1,xp:0,sxp:{},evXp:{},coin:1,bond:1,momentum:0,worthy:0,ids:[],hid:h?h.id:null,M:0};
  if(!s||!h)return P;
  const M=masteryOf(s,h.breed); P.M=M; const nt=epicTack(s,h);
  for(const row of perkRows(h.breed)){ if(M<row.rung)continue; P.ids.push(row.id); const f=row.def.fx;
   for(const k in f){ const v=f[k];
    if(k==='sxp'||k==='evXp'){for(const j in v)P[k][j]=(P[k][j]||0)+v[j];}
    else if(k==='perTack'){ if(v.regen)P.regen*=1+v.regen*nt; if(v.xp)P.xp+=v.xp*nt; }
    else if(k==='xp'||k==='momentum'||k==='worthy')P[k]+=v;
    else if(k==='blownAt')P.blownAt=Math.min(P.blownAt,v);
    else P[k]*=v; } }
  if(P.worthy&&(h.bond||0)>=80)P.xp+=P.worthy;
  return P;
 }
 let PK=computePerks(null,null), gallopT=0;
 function refreshPerks(s){ s=s||fresh(); const h=s&&s.horses[rideIdx()]; PK=computePerks(s,h); return PK; }
 function perksFor(s,h){ if(h&&PK&&PK.hid===h.id&&PK.hid!=null)return PK; if(!h)return PK; return computePerks(s||fresh(),h); }
 G.addMul('xp',(s,h)=>1+perksFor(s,h).xp);
 G.addMul('sxp',(s,h,k)=>{const p=perksFor(s,h);return 1+((p.sxp&&p.sxp[k])||0);});
 G.addMul('stamDrain',(s,h)=>PK.drain*(PK.momentum?1-Math.min(.3,gallopT*.03):1));
 G.addMul('stamRegen',()=>PK.regen);
 G.addMul('coin',()=>PK.coin);
 G.addMul('bond',()=>PK.bond);
 G.on('ride',(R,dt)=>{ if(!PK)return; R.target*=player.flying?PK.flySpeed:PK.speed; R.acMul*=PK.accel; R.agMul*=PK.agility; R.jpMul*=PK.jump;
  if(R.gallop&&R.fwd&&Math.abs(player.speed)>6.5)gallopT+=dt; else gallopT=Math.max(0,gallopT-dt*2); });
 let prevBoost=0;
 G.on('courseFinish',({ev,dressage})=>{ if(!PK||!ev)return; const kind=ev.race?'race':dressage?'dressage':'jump'; const b=PK.evXp[kind]||0; if(b>0)G.xp.addXp3D(Math.round((ev.reward||100)/8*b)); });
 for(const hk of ['boot','rebuild','attachTack','grantHorse','foal','interval30'])G.on(hk,()=>{try{refreshPerks();}catch(e){}});
 G.on('wallet',s=>{try{refreshPerks(s);}catch(e){}});

 /* ===== 3. Mastery-up toasts and save fields ========================================== */
 G.save.ensure(s=>{ s.accInv=s.accInv||{}; if(s.wildMode==null)s.wildMode=false; s.masteryLv=s.masteryLv||{}; });
 function masteryBump(s,h,announce=true){ if(!s||!h||!h.breed)return; const keys=[h.breed]; const base=BREED_FAMILY_BASE(h.breed); if(base&&base!==h.breed)keys.push(base);
  for(const b of keys){ const M=masteryOf(s,b); const prev=s.masteryLv[b]||0; if(M>prev){ s.masteryLv[b]=M; const L=ladderOf(b)[M]; if(L&&announce)toast('🎖️ '+breedLabel(b)+' mastery '+M+'/'+maxOf(b)+' — '+L.label+'!'); } } }
 function BREED_FAMILY_BASE(b){ return (G.xp.masteryBreed?G.xp.masteryBreed(b):b); }
 G.on('grantHorse',(s,h,opts)=>masteryBump(s,h,!opts?.silent)); G.on('foal',(s,f)=>masteryBump(s,f));

 /* ===== 4. Looks: styles, dyes, accessories, fantasy effects ============================ */
 const MANE=[{id:'natural',lbl:'Natural',t:0,len:1},{id:'flowing',lbl:'Flowing',t:1,len:1.25,shape:{to:.45}},{id:'roached',lbl:'Roached',t:1,len:.35},{id:'trim',lbl:'Show trim',t:1,len:.7},
  // cuts and curls of his own hair (SHAPES in akhal-hair.js); `to`: a short mane grows to so many metres first
  {id:'waves',lbl:'Soft waves',t:1,len:1,shape:{to:.42,wave:[.022,30,.35,0]}},{id:'curls',lbl:'Ringlets',t:1,len:.85,shape:{to:.45,wave:[.024,44,.9,0]}},{id:'crimped',lbl:'Crimped',t:1,len:1,shape:{to:.42,wave:[0,0,0,.3]}},
  {id:'otherside',lbl:'Over to the right',t:1,len:1,shape:{to:.32,side:1}},{id:'parted',lbl:'Middle parting',t:1,len:1,shape:{to:.42,side:2}},{id:'partwaves',lbl:'Parted waves',t:2,len:1.1,shape:{to:.52,side:2,wave:[.021,26,.35,0]}},
  {id:'blunt',lbl:'Blunt cut',t:1,len:1,shape:{to:.42,hem:[.25,0,0,0]}},{id:'scallop',lbl:'Scalloped edge',t:2,len:1,shape:{to:.5,hem:[.36,1,.13,.12]}},{id:'zigzag',lbl:'Zigzag edge',t:2,len:1,shape:{to:.5,hem:[.37,2,.12,.16]}},
  {id:'swept',lbl:'Long at the withers',t:1,len:1,shape:{to:.5,hem:[.30,3,0,0]}},{id:'bunches',lbl:'Little bunches',t:2,len:1,shape:{to:.42,bunch:[.085,.8,.05]}},{id:'storybook',lbl:'Storybook long',t:2,len:1.35,shape:{to:.7,wave:[.02,22,.3,0]}},
  {id:'braid',lbl:'Running braid',t:2,len:.55,decor:'braid'},{id:'banded',lbl:'Banded',t:2,len:.8,decor:'bands'},{id:'ribbons',lbl:'Ribbon plaits',t:2,len:.6,decor:'ribbons'}];
 const TAIL=[{id:'natural',lbl:'Natural',t:0,len:1},{id:'full',lbl:'Full & flowing',t:1,len:1.2},{id:'banged',lbl:'Banged',t:1,len:.7},
  {id:'waves',lbl:'Soft waves',t:1,len:1,shape:{wave:[.03,22,.35,0]}},{id:'curls',lbl:'Ringlets',t:1,len:.9,shape:{wave:[.025,25,.8,0]}},{id:'crimped',lbl:'Crimped',t:1,len:1,shape:{wave:[0,0,0,.3]}},
  {id:'blunt',lbl:'Blunt end',t:1,len:1,shape:{hem:[.62,0,0,0]}},{id:'sleek',lbl:'Slim and tied',t:2,len:1,shape:{pinch:[9,.10,.45,.45],calm:.6}},{id:'bubble',lbl:'Bubble tail',t:2,len:1,shape:{pinch:[.17,.14,.3,1.25],calm:.3}},
  {id:'plait',lbl:'Plaited dock',t:2,len:.9,decor:'braid'},{id:'mudknot',lbl:'Mud knot',t:2,len:.45,decor:'knot'},{id:'bow',lbl:'Ribbon bow',t:2,len:1,decor:'bow'}];
 T.HAIR_STYLES.mane.splice(0,T.HAIR_STYLES.mane.length,...MANE); T.HAIR_STYLES.tail.splice(0,T.HAIR_STYLES.tail.length,...TAIL);
 /* every cut comes with mastery, or for coins at once; bought, it is there for every horse of the ranch (save.accInv) */
 const CUT_PRICE=[0,300,550],cutKey=(part,d)=>'cut-'+part+'-'+d.id,CUTS=[...MANE.map(d=>['mane',d]),...TAIL.map(d=>['tail',d])].filter(([,d])=>d.t).map(([part,d])=>({id:cutKey(part,d),part,cut:d.id,c:CUT_PRICE[d.t]}));
 const styleDef=(part,id)=>(part==='mane'?MANE:TAIL).find(x=>x.id===id)||(part==='mane'?MANE:TAIL)[0];
 const DYE_NATURAL=[['#151515','Black'],['#f4e6c5','Flaxen'],['#8a4a25','Chestnut'],['#5a3a24','Liver'],['#efe6d2','Cream'],['#d8dde3','Silver'],['#6b4a2b','Bay brown'],['#b9bec6','Grey']];
 const DYE_BOLD=[['#5affc8','Aurora mint'],['#ff7a2e','Ember'],['#9a6cff','Violet'],['#ffb6c1','Rose gold'],['#1b2a6b','Midnight'],['#c0f0ff','Glacier'],['#b8860b','Copper'],['#ffffff','Snow white']];
 const RIBBON_COLS=[['#e8a0b8','Rose'],['#3b6fd6','Lake blue'],['#ffd166','Gold'],['#f4efe4','White'],['#1e8449','Meadow green'],['#7d3c98','Plum']];
 const ACC_SLOTS=[['mane','💇 Mane'],['brow','💫 Hats and brow'],['mask','🎭 Face and ears'],['neck','📿 Neck and chest'],['legs','🧦 Legs'],['bags','🧺 Behind the saddle'],['blanket','🧣 Back'],['tail','🎀 Tail']];
 const ACC=[
  {id:'flymask-blue',slot:'mask',lbl:'Fly mask',desc:'Cotton mesh in Meadowlark blue',c:300,col:'#3b6fd6',col2:'#f4efe4'},
  {id:'flymask-rose',slot:'mask',lbl:'Rose fly mask',desc:'For the show ring at Cottonwood',c:300,col:'#e8a0b8',col2:'#ffffff'},
  {id:'wraps-white',slot:'legs',lbl:'Polo wraps',desc:'Clean white, blue ties',c:250,col:'#f4efe4',col2:'#3b6fd6'},
  {id:'wraps-plum',slot:'legs',lbl:'Plum polo wraps',desc:'Gold ties',c:250,col:'#7d3c98',col2:'#ffd97a'},
  {id:'tailbow-rose',slot:'tail',lbl:'Tail bow',desc:'A rose ribbon at the dock',c:150,col:'#e8a0b8'},
  {id:'tailbow-gold',slot:'tail',lbl:'Show-ring bow',desc:'Gold, for a champion',g:2,col:'#ffd166'},
  {id:'collar-bell',slot:'neck',lbl:'Bell collar',desc:'Grandpa Wren\'s old sleigh bell',c:200,col:'#c0392b',col2:'#d8b24a'},
  {id:'sheet-green',slot:'blanket',lbl:'Quarter sheet',desc:'Meadow green wool',c:400,col:'#1e8449',col2:'#f4efe4'},
  {id:'browcharm-gold',slot:'brow',lbl:'Gold brow charm',desc:'From the Riverside Crossing jeweller',dust:60,col:'#ffd97a'},
  {id:'bloom-mask',slot:'mask',lbl:'Blossom mask',desc:'Seasonal Store · Season of Bloom',season:'bloom',dust:80,col:'#f2a0c8',col2:'#ffffff'},
  {id:'sun-wraps',slot:'legs',lbl:'Long Sun wraps',desc:'Seasonal Store · Season of the Long Sun',season:'sun',dust:80,col:'#ffd166',col2:'#e07a3c'},
  {id:'ember-sheet',slot:'blanket',lbl:'Ember sheet',desc:'Seasonal Store · Season of Embers',season:'ember',dust:100,col:'#e07a3c',col2:'#3a2418'},
  {id:'frost-wraps',slot:'legs',lbl:'Frost wraps',desc:'Seasonal Store · Season of Frost',season:'frost',dust:80,col:'#cfe9f6',col2:'#3b6fd6',glow:'#6fb8ff'},
  {id:'frost-collar',slot:'neck',lbl:'Frost bell collar',desc:'Seasonal Store · Season of Frost',season:'frost',dust:60,col:'#9fd8f2',col2:'#f4ffff'},
  {id:'canyon-collar',slot:'neck',lbl:'Canyon breast collar',desc:'Coyote Canyon western set · needs a western saddle',c:600,west:true,col:'#7a583a',col2:'#d8b24a'},
  {id:'canyon-wraps',slot:'legs',lbl:'Rodeo boots',desc:'Coyote Canyon western set · needs a western saddle',c:450,west:true,col:'#5a3a24',col2:'#d8b24a'},
  {id:'canyon-sheet',slot:'blanket',lbl:'Canyon serape',desc:'Coyote Canyon western set · needs a western saddle',c:650,west:true,col:'#c0392b',col2:'#ffd166'},
  {id:'drake-mask',slot:'mask',lbl:'Drake war mask',desc:'Hollowpeak dragon set · dragons only',g:8,dragon:true,col:'#2a2230',col2:'#ff7a2e',glow:'#ff5a1a'},
  {id:'drake-wraps',slot:'legs',lbl:'Drake greaves',desc:'Hollowpeak dragon set · dragons only',g:6,dragon:true,col:'#1b1b24',col2:'#b48cff',glow:'#7a4aff'},
 ];
 const accDef=id=>ACC.find(a=>a.id===id);
 const known=G.net?.words;known?.add('mane',MANE.map(x=>x.id));known?.add('tail',TAIL.map(x=>x.id));known?.add('horseWear',ACC.map(x=>x.id));   // looks other riders may see: ids from these lists only
 /* exclusive fantasy accessories: fx kinds mane|tail|hair (both)|horn|mask */
 const FA=(id,lbl,fx,theme,extra)=>Object.assign({id,lbl,fx,theme},extra||{});
 const FANTASY_ACC={
  aether:[FA('stardust-mane','Stardust Mane','mane','galaxy'),FA('comet-tail','Comet Tail','tail','galaxy')],
  celestial:[FA('rainbow-hair','Prism Mane & Tail','hair','rainbow'),FA('rainbow-horn','Prism Horn','horn','rainbow')],
  unicorn:[FA('rainbow-hair','Prism Mane & Tail','hair','rainbow'),FA('rainbow-horn','Prism Horn','horn','rainbow')],
  amethyst:[FA('stardust-mane','Stardust Mane','mane','galaxy'),FA('nebula-mask','Nebula Mask','mask','galaxy',{col:'#2a1a5a',col2:'#d8c0ff',glow:'#9a6cff'})],
  sunspear:[FA('lava-mane','Glowcoal Mane','mane','fire'),FA('cinder-mask','Cinder Mask','mask','fire',{col:'#3a1410',col2:'#ffd257',glow:'#ff5a1a'})],
  ember:[FA('lava-mane','Glowcoal Mane','mane','fire'),FA('ember-tail','Ember Tail','tail','fire')],
  emberdrake:[FA('lava-mane','Glowcoal Mane','mane','fire'),FA('cinder-mask','Cinder Mask','mask','fire',{col:'#3a1410',col2:'#ffd257',glow:'#ff5a1a'})],
  phoenix:[FA('lava-mane','Glowcoal Mane','mane','fire'),FA('ember-tail','Ember Tail','tail','fire')],
  glacier:[FA('icicle-mane','Frostfall Mane','mane','ice'),FA('frost-mask','Frost Mask','mask','ice',{col:'#cfe9f6',col2:'#ffffff',glow:'#8fd0ff'})],
  frost:[FA('icicle-mane','Frostfall Mane','mane','ice'),FA('icicle-tail','Frostfall Tail','tail','ice')],
  frostdrake:[FA('icicle-mane','Frostfall Mane','mane','ice'),FA('frost-mask','Frost Mask','mask','ice',{col:'#cfe9f6',col2:'#ffffff',glow:'#8fd0ff'})],
  tempest:[FA('phantom-mask','Night Mask','mask','shadow',{col:'#170f2a',col2:'#b48cff',glow:'#7a4aff'}),FA('shadow-mane','Shadow Mane','mane','shadow')],
  shadowmare:[FA('phantom-mask','Night Mask','mask','shadow',{col:'#170f2a',col2:'#b48cff',glow:'#7a4aff'}),FA('shadow-mane','Shadow Mane','mane','shadow')],
  stormdrake:[FA('phantom-mask','Night Mask','mask','shadow',{col:'#170f2a',col2:'#b48cff',glow:'#7a4aff'}),FA('shadow-mane','Shadow Mane','mane','shadow')],
  coaldrake:[FA('lava-mane','Glowcoal Mane','mane','fire'),FA('cinder-mask','Cinder Mask','mask','fire',{col:'#3a1410',col2:'#ffd257',glow:'#ff5a1a'})],
  thunderdrake:[FA('phantom-mask','Night Mask','mask','shadow',{col:'#170f2a',col2:'#b48cff',glow:'#7a4aff'}),FA('shadow-mane','Shadow Mane','mane','shadow')],
  moondrake:[FA('stardust-mane','Stardust Mane','mane','galaxy'),FA('silver-halo','Silver Halo','brow',null,{col:'#e8f0ff',glow:'#cfe0ff'})],
  meadowlight:[FA('aurora-mane','Aurora Mane','mane','aurora'),FA('aurora-tail','Aurora Tail','tail','aurora')],
  aurora:[FA('aurora-mane','Aurora Mane','mane','aurora'),FA('aurora-tail','Aurora Tail','tail','aurora')],
  verdant:[FA('aurora-mane','Aurora Mane','mane','aurora'),FA('verdant-mask','Verdant Mask','mask','aurora',{col:'#143038',col2:'#b8ffe8',glow:'#5affc8'})],
  eclipse:[FA('corona-mane','Corona Mane','mane','corona'),FA('eclipse-mask','Eclipse Mask','mask','corona',{col:'#0c0b12',col2:'#ffb44a',glow:'#ff9a2a'})],
  pegasus:[FA('cloud-mane','Cloud Mane','mane','cloud'),FA('silver-halo','Silver Halo','brow',null,{col:'#e8f0ff',glow:'#cfe0ff'})],
  kestrel:[FA('kestrel-sheen','Kestrel Sheen','hair','sheen'),FA('silver-halo','Silver Halo','brow',null,{col:'#e8f0ff',glow:'#cfe0ff'})],
  _default:[FA('stardust-mane','Stardust Mane','mane','galaxy'),FA('halo-brow','Halo Browband','brow',null,{col:'#ffd97a',glow:'#ffe7a6'})],
 };
 known?.add('glow',Object.values(FANTASY_ACC).flat().map(x=>x.id));
 const FX_RUNGS=[2,4];
 function fantasyAcc(b){ return (FANTASY_ACC[b]||FANTASY_ACC._default).map((d,i)=>Object.assign({m:FX_RUNGS[i]||4},d)); }
 const fxDef=(b,id)=>fantasyAcc(b).find(d=>d.id===id)||Object.values(FANTASY_ACC).flat().find(d=>d.id===id);

 /* --- applying a look to a rig ------------------------------------------------------ */
 /* LOOKS: WeakMap rig -> {key, decor[], acc[], fxAcc[]} */
 const LOOKS=new WeakMap();
 function lookKey(h,rig){ if(!h)return ''; return JSON.stringify([h.id,h.hair,h.fx,h.acc,h.horn,rig&&rig.skin&&rig.skin.uuid,(rig&&HS.hairMeshes(rig,null).length)||0].concat(h.hair?.mane==='braid'?h.colors?.mane:[])); }
 const maneTint=(rig,h)=>h.colors?.mane||rig.profile?.nativeRosterColors?.mane||(breedRow(h.breed)||[])[6]||'#4a3a2c';
 const undress=p=>{try{p.made.dispose();}catch(e){}},takeOff=L=>{for(const p of L.on.values())undress(p);L.on.clear();};
 /* Each piece has a sign of its own (what it is and the hair it was made for), and only what has changed is made again:
    a new blanket does not have the plaits and the leg wraps sewn a second time. */
 function applyLook(rig,mount,h,force){
  if(!rig||!rig.skin||!mount||!h)return null;
  const key=lookKey(h,rig); let L=LOOKS.get(rig);
  if(L&&L.key===key&&!force)return L;
  if(L&&L.skin!==rig.skin){takeOff(L);L=null;}
  const was=L?L.on:new Map(); L={key,skin:rig.skin,on:new Map(),hair:null}; LOOKS.set(rig,L);
  const hair=h.hair||{mane:'natural',tail:'natural'}, fx=h.fx||{}, acc=h.acc||{};
  const md=styleDef('mane',hair.mane), td=styleDef('tail',hair.tail);
  let theme=null, mask=3;
  const fm=fx.mane&&fxDef(h.breed,fx.mane), ft=fx.tail&&fxDef(h.breed,fx.tail), fh=fx.hair&&fxDef(h.breed,fx.hair);
  if(fh){theme=fh.theme;mask=3;} else if(fm&&ft){theme=fm.theme;mask=3;} else if(fm){theme=fm.theme;mask=1;} else if(ft){theme=ft.theme;mask=2;}
  const rib=(h.hairCol&&h.hairCol.ribbon)||'#e8a0b8',piece=slot=>{const d=acc[slot]&&accDef(acc[slot]);return d&&(d.up||d.loose)?d:null;},mw=piece('mane'),tw=piece('tail');   // plaits and pins from the shop take the place of the grooming table's plaits
  const tone=[].concat(HS.hairMeshes(rig,mount)[0]?.mesh.material||[])[0]?.color?.getHexString(), combed=JSON.stringify([md.id,td.id,rib,fx.mane,fx.tail,fx.hair,h.colors?.mane,h.tailCol,mw?.id,tw?.id,tone]);
  const want=[], add=(kind,slot,sign,make)=>want.push({name:kind+slot,kind,sign:sign+(slot==='mane'||slot==='tail'?combed:''),make});
  if(md.decor&&!mw)add('decor','mane','',()=>HS.decor(rig,mount,'mane',md.decor,md.decor==='ribbons'?rib:md.decor==='braid'?'#f2ece0':'#3a2a1a',maneTint(rig,h)));
  if(td.decor&&!tw)add('decor','tail','',()=>HS.decor(rig,mount,'tail',td.decor,td.decor==='bow'?rib:td.decor==='knot'?'#3a2a1a':'#f2ece0'));
  for(const slot in acc){ const def=accDef(acc[slot]); if(!def||def.slot!==slot)continue; add('acc',slot,def.id,()=>HS.accessory(def,rig,mount)); }
  const fmask=fx.mask&&fxDef(h.breed,fx.mask); if(fmask&&!acc.mask)add('acc','mask','fx'+fx.mask,()=>HS.accessory({slot:'mask',col:fmask.col,col2:fmask.col2,glow:fmask.glow},rig,mount));
  const fbrow=fx.brow&&fxDef(h.breed,fx.brow); if(fbrow&&!acc.brow)add('acc','brow','fx'+fx.brow,()=>HS.accessory({slot:'brow',col:fbrow.col,glow:fbrow.glow},rig,mount));
  for(const w of want){const p=was.get(w.name);if(p&&p.sign===w.sign){w.kept=p;was.delete(w.name);}}
  for(const p of was.values())undress(p);   // off first, then the hair, then what is pinned into it
  try{ L.hair=HS.hair(rig,mount,{maneLen:mw&&md.decor?1:md.len,tailLen:tw&&td.decor?1:td.len,shape:{mane:md.shape||null,tail:td.shape||null,tie:rib},fx:theme,fxMask:mask}); }catch(e){console.warn('hair style',e);}
  for(const w of want){const made=w.kept?w.kept.made:w.make();if(made)L.on.set(w.name,{sign:w.sign,made});}
  L.decor=want.filter(w=>w.kind==='decor'&&L.on.has(w.name)).map(w=>L.on.get(w.name).made); L.acc=want.filter(w=>w.kind==='acc'&&L.on.has(w.name)).map(w=>L.on.get(w.name).made);
  return L;
 }
 let worn=null;
 function applyPlayerLook(force){ const rig=RIG(), h=ridden(); if(!rig||!rig.ready||!rig.skin||!player.mesh||!h)return null;
  if(worn&&worn!==rig){const old=LOOKS.get(worn);LOOKS.delete(worn);if(old)takeOff(old);} worn=rig;   // the horse ridden before gives back its braid and bows
  const L=applyLook(rig,player.mesh,h,force);
  try{ const horn=rig.nativeFantasy?.horn||(player.parts&&player.parts.horn); if(horn)HS.horn(horn,!!(h.fx&&h.fx.horn)); }catch(e){} return L; }
 /* The horse standing by while you walk is another copy of yours: it keeps its cut, its plaits and what it wears. */
 function applyParkedLook(force){const e=G.onFoot?.entity?.(),own=e&&G.horse.myHorses[e.idx];if(own&&own.id===e.id&&e.rig?.skin)try{applyLook(e.rig,e.parts.group,own,force);}catch(err){}}
 G.on('attachTack',()=>{applyPlayerLook();revalidateRidingMode();applyWild();});
 G.on('coat',()=>{applyPlayerLook();});
 G.on('restyled',()=>{applyParkedLook(true);});
 G.on('rebuild',()=>{applyPlayerLook();revalidateRidingMode();applyWild();});
 let herdT=0, lookT=0;
 G.on('tick',(dt,t)=>{
  HS.tick(t);
  /* the hero groom loads after the mount does: look again once a second until the hair is in */
  lookT+=dt; if(lookT>1){lookT=0;applyPlayerLook();applyParkedLook();}
  const by=G.onFoot?.entity?.()?.rig; if(by?.skin&&!LOOKS.has(by))applyParkedLook();   // at once when you get off
  herdT+=dt; if(herdT>1.5){herdT=0; const herd=G.horse.herd()||[]; for(const e of herd){ if(!e.rig||!e.rig.skin||!e.parts)continue; const h=G.horse.myHorses[e.idx]; if(!h)continue; try{applyLook(e.rig,e.parts.group,h);}catch(err){} } }
  /* perks with per-frame state */
  if(PK){ if(player.blown&&player.stam>PK.blownAt)player.blown=false;
   if(PK.boostMul>1&&player.boostT>prevBoost+0.5)player.boostT*=PK.boostMul; prevBoost=player.boostT||0; }
  const resting=!!restModeReason();if(resting!==restModeBlocked){restModeBlocked=resting;modeChanged();}
  if(wild)enforceWild();
 });

 /* ===== 5. Free Run and bareback ==================================================== */
 let wild=false, reins=null, changingMode=false, modeHorseId=null, restRig=null, restModeBlocked=false;
 function findReins(){ if(reins)return reins; reins=[]; for(const o of G.scene.children){ if(o.isMesh&&o.geometry&&o.geometry.boundingSphere&&o.geometry.boundingSphere.radius===1e4)reins.push(o); } return reins; }
 const currentMode=()=>wild?'wild':ridden()?.bareback?'bareback':'saddled';
 function applyWild(){ const R=player.rider; if(R&&R.g)R.g.visible=!wild; const TK=TACK(); const h=ridden()||{};
  if(TK.saddle)TK.saddle.visible=!wild&&!h.bareback&&(!TK.saddle.userData.nativeAnchorCarrier||RIG()?.profile?.nativeKind==='horse'); if(TK.bridle)TK.bridle.visible=!wild; for(const r of findReins())if(wild)r.visible=false;
  G.horse.setNativeRidingMode?.(currentMode());
  try{document.body.classList.toggle('wildmode',wild);}catch(e){} }
 function enforceWild(){ const R=player.rider; if(R&&R.g&&R.g.visible)R.g.visible=false; const TK=TACK(); if(TK.saddle&&TK.saddle.visible)TK.saddle.visible=false; if(TK.bridle&&TK.bridle.visible)TK.bridle.visible=false; for(const r of findReins())if(r.visible)r.visible=false;G.horse.setNativeRidingMode?.('wild'); }
 function restModeReason(){
  const rig=RIG(),motion=rig?.heroMotion,state=motion?.state,action=state?.action;
  if(restRig&&restRig!==rig)restRig=null;
  if(action&&motion.actionDescriptor?.(action.type)?.dismountedOnly)restRig=rig;
  if(restRig&&!action&&!state?.transitioning)restRig=null;
  return restRig?'Wait for your horse to finish resting and get back up first.':'';
 }
 function modeRequirement(id,h){
  if(id==='bareback')return h?breedLabel(h.breed)+' mastery '+NEED.bare(h.breed):'Choose a horse';
  if(id==='wild')return h&&isFantasy(h.breed)?breedLabel(h.breed)+' mastery 5':'An Epic breed at mastery 9';
  return 'Available for every horse';
 }
 function modeReason(id,s,h){
  if(!h)return 'Choose a horse first.';
  if(id!=='wild'&&wild&&restModeReason())return restModeReason();
  if(id==='bareback'&&masteryOf(s,h.breed)<NEED.bare(h.breed))return 'Bareback riding needs '+modeRequirement(id,h)+'.';
  if(id==='wild'&&!wild){
   if(player.onFoot||G.onFoot?.on)return 'Mount your horse before starting a Free Run.';
   if(G.renderer?.xr?.isPresenting)return 'Free Run is available outside VR.';
   if(G.course.get())return 'Finish or leave the course before starting a Free Run.';
   if(!canWild(s,h))return 'Free Run needs '+modeRequirement(id,h)+'.';
  }
  return '';
 }
 function ridingModeStatus(){
  const s=fresh(),h=s?.horses?.[rideIdx()],mode=currentMode();
  return {mode,mastery:h?masteryOf(s,h.breed):0,max:h?maxOf(h.breed):10,options:[['saddled','Saddled'],['bareback','Bareback'],['wild','Free Run']].map(([id,label])=>{
   const reason=modeReason(id,s,h);return {id,label,available:!reason,reason,requirement:modeRequirement(id,h),selected:id===mode};
  })};
 }
 function modeChanged(){G.run('ridingModeChanged',ridingModeStatus());}
 function selectRidingMode(id){
  if(!['saddled','bareback','wild'].includes(id)||changingMode)return false;
  const s=fresh(),h=s?.horses?.[rideIdx()],reason=modeReason(id,s,h);
  if(reason){toast(reason);return false;}
  const nextWild=id==='wild',nextBare=nextWild?!!h.bareback:id==='bareback',wasWild=wild;
  if(wild===nextWild&&!!h.bareback===nextBare&&!!s.wildMode===nextWild){applyWild();return true;}
  changingMode=true;let committed=false;
  try{
   sync(v=>{const target=v.horses?.[rideIdx()];if(!target||target.id!==h.id||modeReason(id,v,target))return;
    target.bareback=nextBare;v.wildMode=nextWild;committed=true;
   });
   const saved=fresh(),savedHorse=saved?.horses?.[rideIdx()];
   if(!committed||savedHorse?.id!==h.id||!!savedHorse.bareback!==nextBare||!!saved.wildMode!==nextWild){toast('Your riding mode could not be saved. Please try again.');return false;}
   wild=nextWild;modeHorseId=h.id;if(ridden()?.id===h.id)ridden().bareback=nextBare;
  }catch(e){toast('Your riding mode could not be saved. Please try again.');return false;}
  finally{changingMode=false;}
  applyWild();modeChanged();
  if(nextWild&&!wasWild){G.quest.dailyEvt('wild',1);toast('Free Run — you are the horse. '+keyLabel(G.key('wild'))+' returns to riding.');}
  else toast(nextBare?'Riding bareback — saddle off, bridle and reins on.':'Saddled up.');
  return true;
 }
 function setBareback(on){return selectRidingMode(on?'bareback':'saddled');}
 function toggleWild(){
  const s=fresh(),h=s?.horses?.[rideIdx()],bare=!!h?.bareback&&masteryOf(s,h.breed)>=NEED.bare(h.breed);
  return selectRidingMode(wild?(bare?'bareback':'saddled'):'wild');
 }
 function revalidateRidingMode({boot=false}={}){
  if(changingMode)return;const s=fresh(),h=s?.horses?.[rideIdx()];if(!h)return;
  const before=currentMode(),switched=modeHorseId!==h.id;
  if(switched){restRig=null;restModeBlocked=false;}
  let nextWild=boot||modeHorseId===null?!!s.wildMode:wild,nextBare=!!h.bareback;
  if(!canWild(s,h)||player.onFoot||G.onFoot?.on||G.course.get()||G.renderer?.xr?.isPresenting)nextWild=false;
  if(masteryOf(s,h.breed)<NEED.bare(h.breed))nextBare=false;
  if(!!s.wildMode!==nextWild||!!h.bareback!==nextBare){
   sync(v=>{const target=v.horses?.[rideIdx()];if(target?.id!==h.id)return;v.wildMode=nextWild;target.bareback=nextBare;});
   const saved=fresh();if(!!saved?.wildMode!==nextWild||!!saved?.horses?.[rideIdx()]?.bareback!==nextBare)toast('This horse is back in its available riding mode. The change could not be saved yet.');
  }
  wild=nextWild;modeHorseId=h.id;if(ridden()?.id===h.id)ridden().bareback=nextBare;
  if(switched||before!==currentMode())modeChanged();
 }
 const keyLabel=c=>String(c||'').replace(/^Key|^Digit/,'');
 G.on('key',e=>{ if(e.code===G.key('wild')&&!e.repeat){toggleWild();return true;} });
 G.on('courseGate',()=>{if(!wild||!restModeReason())return false;toast(restModeReason());return true;});
 G.on('courseStart',()=>{if(wild){const bare=!!ridden()?.bareback;if(selectRidingMode(bare?'bareback':'saddled'))toast(bare?'Riding bareback for the course.':'Saddled up for the course.');else G.course.cancelCourse?.();}});
 G.on('boot',s=>{ sync(x=>{for(const h of x.horses)masteryOf(x,h.breed);});   // the ladder on disk, for the boards and the state dump
  revalidateRidingMode({boot:true});s=fresh();applyWild(); refreshPerks(s); applyPlayerLook(); });
 G.on('remote',(m,r)=>{
  if(!r)return;G.horse.applyNativeRemoteMode?.(r,{bareback:!!m.bb,wild:!!m.wm});const key=JSON.stringify([m.hs,m.fx,m.ac,m.bb,m.wm]); if(r._styleKey===key)return; r._styleKey=key;
  if(r.rig&&r.rig.saddle)r.rig.saddle.visible=!m.bb&&!m.wm; if(r.rider&&r.rider.g)r.rider.g.visible=!m.wm; if(r.bridle)r.bridle.visible=!m.wm;
  if(r.rig&&r.rig.skin)try{applyLook(r.rig,r.parts.group,{id:m.id,breed:r.breed,hair:m.hs||null,fx:m.fx||null,acc:m.ac||null},true);}catch(e){}
 });
 G.on('netPos',(p,s,h)=>{ if(!h)return; if(h.hair&&(h.hair.mane!=='natural'||h.hair.tail!=='natural'))p.hs=h.hair; if(h.fx&&Object.keys(h.fx).length)p.fx=h.fx; if(h.acc&&Object.keys(h.acc).length)p.ac=h.acc; if(h.bareback)p.bb=1; if(wild)p.wm=1; });

 /* ===== 6. Actions ==================================================================== */
 function mirror(){ const fs=fresh(); const hh=fs&&fs.horses[rideIdx()], mh=G.horse.myHorses[rideIdx()]; if(hh&&mh){mh.hair=hh.hair;mh.acc=hh.acc;mh.fx=hh.fx;mh.colors=hh.colors;mh.maneAppearance=hh.maneAppearance;mh.tailCol=hh.tailCol;mh.bareback=hh.bareback;mh.hairCol=hh.hairCol;} }
 function refreshLook(){ mirror(); try{G.horse.applyCoat();}catch(e){} try{G.horse.hairColour();}catch(e){} applyPlayerLook(true); G.run?.('restyled'); }
 const gifted=(h,part,d)=>part==='mane'&&d.id==='braid'&&!!h.lvGift?.[35];   // the gift of level 35 (level-gifts.js)
 /* a cut nobody would see: a dragon has spines and scales where others have hair */
 const bare=(h,part)=>unfit(h,part)&&'a dragon has no '+part+' to cut';
 function setHair(part,styleId){
  let msg=null; sync(s=>{ const h=s.horses[rideIdx()]; if(!h)return; const d=styleDef(part,styleId); const M=masteryOf(s,h.breed); const need=d.t===2?NEED.styleT2(h.breed):d.t===1?NEED.styleT1(h.breed):0;
   if(M<need&&!gifted(h,part,d)&&!s.accInv[cutKey(part,d)]){msg='🔒 '+d.lbl+' needs '+breedLabel(h.breed)+' mastery '+need+', or '+CUT_PRICE[d.t]+' coins.';return;} h.hair=h.hair||{mane:'natural',tail:'natural'}; h.hair[part]=d.id; msg='💇 '+h.name+'’s new '+part+': '+d.lbl+'.'; });
  const ok=!!msg&&!msg.startsWith('🔒'); if(ok){refreshLook();G.sChime();G.quest.dailyEvt('style',1);} if(msg)toast(msg); return ok;
 }
 /* a cut for coins: yours for good, for every horse, and worn at once */
 function buyCut(part,styleId){
  const d=styleDef(part,styleId),key=cutKey(part,d);let ok=false,msg='';if(!d.t)return setHair(part,styleId);const no=bare(ridden(),part);if(no){toast('🐉 '+no[0].toUpperCase()+no.slice(1)+'.');return false;}
  sync(s=>{if(s.accInv[key]){ok=true;return;}if((s.coins||0)<CUT_PRICE[d.t]){msg='Not enough coins!';return;}s.coins-=CUT_PRICE[d.t];s.accInv[key]=true;ok=true;});
  if(!ok){toast(msg);return false;}G.money.refreshWallet();G.sCoin();return setHair(part,styleId);
 }
 function setDye(part,hex){
  let ok=false,msg=''; sync(s=>{ const h=s.horses[rideIdx()]; if(!h)return; if(h.breed==='bay-sporthorse'){msg='This horse keeps its natural bay hair.';return;} const M=masteryOf(s,h.breed);
   const bold=DYE_BOLD.some(c=>c[0]===hex), nat=DYE_NATURAL.some(c=>c[0]===hex)||hex==='none';
   if(!bold&&!nat){msg='Not a mastery dye.';return;}
   const need=bold?NEED.dye2(h.breed):NEED.dye1(h.breed); if(M<need){msg='🔒 '+(bold?'Bold':'Natural')+' dyes need '+breedLabel(h.breed)+' mastery '+need+'.';return;}
   h.colors=h.colors||{}; if(part==='mane'){h.colors.mane=hex==='none'?(breedRow(h.breed)||[])[6]||h.colors.mane:hex;h.maneAppearance={source:hex==='none'?'natural':'dyed',color:h.colors.mane};} else h.tailCol=hex==='none'?null:hex; ok=true; msg='🎨 '+h.name+' looks lovely.'; });
  if(ok){refreshLook();G.sChime();} if(msg)toast(msg); return ok;
 }
 function setRibbon(hex){ sync(s=>{const h=s.horses[rideIdx()];if(h){h.hairCol=h.hairCol||{};h.hairCol.ribbon=hex;}}); refreshLook(); }
 /* wool, plaits and tack are cut to a horse. A dragon with the body of a horse wears them too, only it has no hair to plait; on a lizard nothing would be seen.
    The body decides: the free Black Dragon and European Dragon carry no dragon mark in the breed list */
 function unfit(h,slot,def){ if(h&&def?.wide&&(h.wings||(breedRow(h.breed)?.[7]||{}).wings||h.dragon))return 'the folded wings need that room'; const body=h&&G.horse.breedModels?.profile(h.breed); if(!h||!(h.dragon||(breedRow(h.breed)?.[7]||{}).dragon||body?.nativeDragon))return ''; if(!body?.dragonLook)return 'a dragon cannot wear this'; return slot==='mane'||slot==='tail'?'a dragon has no '+slot+' to dress':''; }
 function accAvailable(s,h,def){ if(def.gift&&!s.accInv?.[def.id])return {ok:false,why:def.gift}; if(def.season&&G.time.seasonNow().def.id!==def.season)return {ok:false,why:'back in '+(T.SEASONS.find(x=>x.id===def.season)||{}).name}; if(def.west&&h.saddleStyle!=='western')return {ok:false,why:'needs a western saddle'}; if(def.dragon&&!h.dragon)return {ok:false,why:'dragons only'}; const no=(def.boutique||!G.horse.breedModels?.profile(h.breed)?.dragonLook)&&unfit(h,def.slot,def); if(no)return {ok:false,why:def.dragon?'it needs a dragon with the body of a horse':no}; return {ok:true}; }   // the older pieces: on a dragon with a body of its own not one of them is drawn
 function buyAcc(id){
  const def=accDef(id); if(!def)return false; let ok=false,msg='';
  sync(s=>{ const h=s.horses[rideIdx()]; if(!h){msg='No horse to dress.';return;} if(s.accInv[id]){msg='Already owned.';return;} const av=accAvailable(s,h,def); if(!av.ok){msg='🔒 '+def.lbl+' — '+av.why+'.';return;}
   if(def.c){if((s.coins||0)<def.c){msg='Not enough coins!';return;}s.coins-=def.c;} if(def.g){if((s.gems||0)<def.g){msg='Not enough gems!';return;}s.gems-=def.g;} if(def.dust){if((s.dust||0)<def.dust){msg='Not enough ✨ dust — the market doors drop it.';return;}s.dust-=def.dust;}
   s.accInv[id]=true; h.acc=h.acc||{}; h.acc[def.slot]=id; ok=true; msg='🎀 '+h.name+' wears the '+def.lbl+'!'; });
  if(ok){G.money.refreshWallet();refreshLook();G.sCoin();G.quest.dailyEvt('style',1);} toast(msg); return ok;
 }
 function wearAcc(slot,id){ let ok=false; sync(s=>{ const h=s.horses[rideIdx()]; if(!h)return; h.acc=h.acc||{}; if(!id||id==='off'){delete h.acc[slot];ok=true;return;} const def=accDef(id); if(!def||def.slot!==slot||!s.accInv[id])return; h.acc[slot]=id; ok=true; }); if(ok){refreshLook();G.sChime();} return ok; }
 function setFx(kind,id){
  let msg=''; let ok=false; sync(s=>{ const h=s.horses[rideIdx()]; if(!h)return; h.fx=h.fx||{};
   if(!id||id==='off'){delete h.fx[kind];ok=true;return;} const def=fantasyAcc(h.breed).find(d=>d.id===id&&d.fx===kind); if(!def){msg='Not this horse\'s accessory.';return;}
   const M=masteryOf(s,h.breed); if(M<def.m){msg='🔒 '+def.lbl+' needs '+breedLabel(h.breed)+' mastery '+def.m+'.';return;}
   if(kind==='hair'){delete h.fx.mane;delete h.fx.tail;} if(kind==='mane'||kind==='tail')delete h.fx.hair;
   h.fx[kind]=id; ok=true; msg='✨ '+def.lbl+' on.'; });
  if(ok){refreshLook();G.sGem();} if(msg)toast(msg); return ok;
 }
 G.on('careAct',(k)=>{
  if(k==='wild:toggle'){toggleWild();G.ui.renderCare();return true;}
  if(k==='style:open'){G.ui.open('stylePanel');return true;}
  if(k.startsWith('hair:')){const [,p,id]=k.split(':');setHair(p,id);G.ui.renderCare();return true;}
  if(k.startsWith('fx:')){const [,kind,id]=k.split(':');setFx(kind,id);G.ui.renderCare();return true;}
  return false;
 });

 /* ===== 7. UI: Care block, Style panel, Mastery tab, stable chips ====================== */
 const btn=(fx,label,o)=>'<button data-fx="'+fx+'"'+((o&&o.on)?' class="claimBtn"':'')+((o&&o.dis)?' disabled':'')+(o&&o.title?' title="'+esc(o.title)+'"':'')+(o&&o.style?' style="'+o.style+'"':'')+'>'+label+'</button>';
 const dot=c=>'<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:'+c+';vertical-align:middle;border:1px solid rgba(0,0,0,.2)"></span>';
 const chip=(txt,ok)=>'<span style="display:inline-block;font-size:11px;padding:2px 7px;border-radius:999px;margin:2px 3px 0 0;background:'+(ok?'#e6f4d8':'#f0ebe1')+';color:'+(ok?'#2f5d1e':'#8c7a63')+'">'+txt+'</span>';
 function perkChips(s,h){ const M=masteryOf(s,h.breed); return perkRows(h.breed).map(r=>chip((M>=r.rung?'✅ ':'🔒 L'+r.rung+' ')+r.def.label,M>=r.rung)).join(''); }
 G.on('careMastery',(s,h)=>{
  const M=masteryOf(s,h.breed), mx=maxOf(h.breed), L=ladderOf(h.breed); const nextR=Object.keys(L).map(Number).find(k=>k>M);
  let x='<div style="font-size:12px;margin-top:6px">🎖️ <b>'+esc(breedLabel(h.breed))+' mastery '+M+'/'+mx+'</b>'+(nextR?' · next at '+nextR+': '+L[nextR].label:' · complete')+' <span style="color:#8c7a63">('+(isFantasy(h.breed)?'own more of this exact horse':'own more '+esc(breedLabel(h.breed))+'s')+' to raise it)</span></div>';
  x+='<div style="margin-top:3px">'+perkChips(s,h)+'</div>';
  x+='<div class="crow" style="gap:4px;flex-wrap:wrap;margin-top:4px"><span class="lbl" style="font-size:11px">Looks</span><button data-care="style:open">🎀 Style — mane, tail, dyes & accessories</button></div>';
  if(M>=NEED.studs(h.breed))x+='<div class="crow" style="gap:4px;flex-wrap:wrap"><span class="lbl" style="font-size:11px">Studs</span>'+T.STUD_COLS.map(c=>'<button data-care="stud:'+c[0]+'" title="'+c[1]+'"'+(h.studCol===c[0]?' class="claimBtn"':'')+'>'+dot(c[0])+' '+c[1]+'</button>').join('')+'</div>';
  if(M>=NEED.trail(h.breed))x+='<div class="crow" style="gap:4px"><span class="lbl" style="font-size:11px">Trail</span><button data-care="trail:'+(h.trail?'off':'on')+'">'+(h.trail?'✨ Sparkle trail on':'Sparkle trail off')+'</button></div>';
  if(M>=NEED.bare(h.breed))x+='<div class="crow" style="gap:4px"><span class="lbl" style="font-size:11px">Saddle</span><button data-care="bare:'+(h.bareback?'off':'on')+'">'+(h.bareback?'🐎 Bareback':'Saddled')+'</button></div>';
  if(canWild(s,h))x+='<div class="crow" style="gap:4px"><span class="lbl" style="font-size:11px">Free Run</span><button data-care="wild:toggle"'+(wild?' class="claimBtn"':'')+'>'+(wild?'🐎 You are the horse · saddle up':'🐎 Ride as '+esc(h.name)+' ('+keyLabel(G.key('wild'))+')')+'</button></div>';
  return x;
 });
 const PLACE={mane:'Mane',brow:'Hats',mask:'Face',neck:'Neck',legs:'Legs',bags:'Bags',blanket:'Back',tail:'Tail'};
 let styleTab='hair',place='all';
 const view=createStyleView({G,THREE,panel:()=>document.getElementById('stylePanel')});
 const CUT_PICS='1';   // raise when assets/hair-cuts changes
 function cards(){if(document.getElementById('hairCutCss'))return;const st=document.createElement('style');st.id='hairCutCss';st.textContent=`
#stylePanel .hcHead{font-weight:800;font-size:15px;margin:10px 0 0}#stylePanel .hcHead span{font-weight:600;font-size:12px;color:#8c7a63;margin-left:4px}
#stylePanel .hcGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:10px}
#stylePanel .hcTile{position:relative;display:flex;flex-direction:column;border-radius:13px;background:#fffdf7;box-shadow:0 1px 4px rgba(60,40,15,.22);overflow:hidden}
#stylePanel .hcTile.on{box-shadow:0 0 0 3px #5e9c3f,0 2px 6px rgba(60,40,15,.25)}
#stylePanel .hcTile button.hcPic{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;flex:1;width:100%;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;color:#432e1e!important;text-align:left;cursor:pointer;opacity:1!important}
#stylePanel .hcPic:disabled{cursor:default}
#stylePanel .hcPic img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;background:#c3ddda}
#stylePanel .hcPic b{display:block;font-size:13px;line-height:1.2;padding:7px 9px 9px;font-weight:700}
#stylePanel .hcTile.lock .hcPic b{padding-bottom:5px}
#stylePanel .hcTile button.hcBuy{margin:0 7px 7px!important;min-height:34px!important;padding:5px 8px!important;border-radius:9px!important;border:0!important;background:#dfc27f!important;color:#432e1e!important;font-weight:800!important}
#stylePanel .hcTile button.hcBuy:disabled{background:#ebe4d4!important;color:#8c7a63!important;opacity:1!important}
#stylePanel .hcPlaces{display:flex;gap:5px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}#stylePanel .hcPlaces::-webkit-scrollbar{display:none}#stylePanel .hcPlaces button{flex:0 0 auto!important;min-height:40px!important;padding:6px 11px!important;font-size:12.5px!important}
#stylePanel .hcHead{display:flex;align-items:center;gap:6px}#stylePanel .hcHead button{margin-left:auto!important;min-height:34px!important;padding:4px 12px!important;font-size:12.5px!important}
#stylePanel .hcTile.sq .hcPic img{aspect-ratio:1;background:#ecdfc6}#stylePanel .hcTile>i.own{background:#8c7a63}
#stylePanel .hcPic small{display:block;padding:0 9px 6px;font-size:11.5px!important;line-height:1.25;color:#a0563a!important}
#stylePanel .hcTile>i{position:absolute;right:6px;top:6px;font-style:normal;font-weight:800;font-size:11px;background:#5e9c3f;color:#fff;border-radius:999px;padding:3px 9px}
@media(pointer:coarse){#stylePanel .hcTile button.hcBuy{min-height:44px!important}}
@media(max-width:950px){#stylePanel .hcGrid{grid-template-columns:repeat(auto-fill,minmax(102px,1fr));gap:8px}#stylePanel.se-fr>.mk-panel-body{padding:12px 12px 26px!important}#stylePanel .hcPic b{font-size:12px;padding:6px 7px 7px}}`;document.head.appendChild(st);}
 function renderStyle(p,s){ view.prepare();cards();
  const h=s&&s.horses[rideIdx()]; if(!h)return '<div class="ph">🎀 Style</div><span>No horse to dress.</span>';
  const M=masteryOf(s,h.breed), fan=isFantasy(h.breed), hair=h.hair||{mane:'natural',tail:'natural'}, acc=h.acc||{}, fx=h.fx||{};
  const tabs=[['hair','💇 Hair'],['dye','🎨 Dyes'],['acc','🎀 Accessories'],['fx','✨ Fantasy']];
  let x='<div class="ph">🎀 Style · '+esc(h.name)+' <span class="chip" style="font-size:12px;padding:3px 10px">🎖️ '+esc(breedLabel(h.breed))+' '+M+'/'+maxOf(h.breed)+'</span><button data-fx="close:stylePanel" style="margin-left:auto">✖</button></div>';
  x+='<div class="crow" style="gap:6px;flex-wrap:wrap">'+tabs.map(t=>'<button class="tabbtn '+(styleTab===t[0]?'on':'')+'" data-fx="style:tab:'+t[0]+'">'+t[1]+'</button>').join('')+'</div>';
  if(styleTab==='hair'){
   const t1=NEED.styleT1(h.breed), t2=NEED.styleT2(h.breed);
   x+='<div style="font-size:12px;color:#8c7a63">Free with mastery '+t1+' and '+t2+', or buy one now for all your horses.</div>';
   for(const [part,list] of [['mane',MANE],['tail',TAIL]]){
    x+='<div class="hcHead">'+(part==='mane'?'💇 Mane':'🎀 Tail')+' <span>'+list.length+' cuts</span></div><div class="hcGrid">'+list.map(d=>{const need=d.t===2?t2:d.t===1?t1:0,lock=M<need&&!gifted(h,part,d)&&!s.accInv[cutKey(part,d)],no=d.id!=='natural'&&bare(h,part),on=hair[part]===d.id,price=CUT_PRICE[d.t],poor=(s.coins||0)<price;
     return '<div class="hcTile'+(on?' on':'')+(lock?' lock':'')+'"><button class="hcPic" data-fx="style:'+part+':'+d.id+'"'+(lock||no?' disabled':'')+' title="'+esc(d.lbl)+(no?' ('+no+')':'')+'"><img src="assets/hair-cuts/'+part+'-'+d.id+'.webp?v='+CUT_PICS+'" width="256" height="192" loading="lazy" decoding="async" alt=""><b>'+esc(d.lbl)+'</b></button>'+(lock?'<button class="hcBuy" data-fx="style:cut:'+part+':'+d.id+'"'+(poor||no?' disabled':'')+' title="'+(no?no+'. ':poor?'Costs '+price+' coins. ':'')+'Free at '+esc(breedLabel(h.breed))+' mastery '+need+'">'+price+'🪙</button>':on?'<i>On</i>':'')+'</div>';}).join('')+'</div>';
   }
   x+='<div class="crow" style="gap:4px;flex-wrap:wrap;margin-top:8px"><span class="lbl" style="font-size:11px">Ribbon</span>'+RIBBON_COLS.map(c=>btn('style:ribbon:'+c[0],dot(c[0]),{on:(h.hairCol&&h.hairCol.ribbon)===c[0],title:c[1]})).join('')+'<span style="font-size:11px;color:#8c7a63">for bunches, bubbles, plaits and bows</span></div>';
  }else if(styleTab==='dye'){
   const n1=NEED.dye1(h.breed), n2=NEED.dye2(h.breed);
   x+='<div style="font-size:12px;color:#8c7a63">Mastery dyes are free. Natural shades at '+n1+', bold shades at '+n2+'. The paid palette stays in the 🛍️ Shop.</div>';
   for(const [part,cur] of [['mane',h.colors&&h.colors.mane],['tail',h.tailCol]]){
    x+='<div class="crow" style="gap:4px;flex-wrap:wrap"><span class="lbl" style="font-size:11px">'+(part==='mane'?'💇 Mane':'🎀 Tail')+' · natural</span>'+DYE_NATURAL.map(c=>btn('style:dye:'+part+':'+c[0],dot(c[0]),{on:cur===c[0],dis:M<n1,title:c[1]+(M<n1?' — mastery '+n1:'')})).join('')+btn('style:dye:'+part+':none','natural',{dis:M<n1})+'</div>';
    x+='<div class="crow" style="gap:4px;flex-wrap:wrap"><span class="lbl" style="font-size:11px">'+(part==='mane'?'💇 Mane':'🎀 Tail')+' · bold</span>'+DYE_BOLD.map(c=>btn('style:dye:'+part+':'+c[0],dot(c[0]),{on:cur===c[0],dis:M<n2,title:c[1]+(M<n2?' — mastery '+n2:'')})).join('')+'</div>';
   }
  }else if(styleTab==='acc'){
   const season=G.time.seasonNow().def;
   x+='<div class="hcPlaces" role="group" aria-label="Where it is worn">'+[['all','All'],...ACC_SLOTS.map(r=>[r[0],PLACE[r[0]]||r[1]])].map(([k,l])=>'<button class="tabbtn'+(place===k?' on':'')+'" aria-pressed="'+(place===k)+'" data-fx="style:place:'+k+'">'+l+'</button>').join('')+'</div>';
   for(const [slot,lbl] of ACC_SLOTS){if(place!=='all'&&place!==slot)continue;
    const worn=acc[slot],rows=ACC.filter(a=>a.slot===slot).sort((a,b)=>!!s.accInv[b.id]-!!s.accInv[a.id]);
    x+='<div class="hcHead">'+lbl+' <span>'+rows.length+' things</span>'+(worn?btn('style:off:'+slot,'Take off'):'')+'</div><div class="hcGrid">'+rows.map(a=>{const own=!!s.accInv[a.id],av=accAvailable(s,h,a),on=worn===a.id,price=a.gift?'Gift':a.c?a.c+'🪙':a.g?a.g+'💎':a.dust+'✨',face='<img src="assets/boutique/'+a.id+'.webp?v=2" width="256" height="256" loading="lazy" decoding="async" alt=""><b>'+esc(a.lbl)+'</b>';
     return '<div class="hcTile sq'+(on?' on':'')+(own?'':' lock')+'" title="'+esc(a.desc||a.lbl)+'"><button class="hcPic"'+(own?' data-fx="style:'+(on?'off:'+slot:'wear:'+slot+':'+a.id)+'"':' disabled')+'>'+face+(av.ok||own?'':'<small>'+esc(av.why)+'</small>')+'</button>'+(own?on?'<i>On</i>':'<i class="own">Yours</i>':btn('style:buy:'+a.id,price,{dis:!av.ok,title:(a.desc||'')+(av.ok?'':' ('+av.why+')')}).replace('<button ','<button class="hcBuy" '))+'</div>';}).join('')+'</div>';
   }
   x+='<div style="font-size:11px;color:#8c7a63">You have '+(s.dust||0)+'✨ dust. Seasonal things can be bought in their own season ('+season.emoji+' '+season.name+' now) and stay yours for good.</div>';
   x+='<div style="font-size:11px;color:#8c7a63">Western pieces need a western saddle (🛍️ Tack). Dragon pieces fit dragons. Everything here is cosmetic.</div>';
  }else{
   if(!fan)x+='<div style="font-size:12px;color:#8c7a63">Exclusive effect accessories belong to fantasy horses — a Glacier Percheron\'s frostfall mane, a Shadow Mare\'s night mask, a unicorn\'s prism horn. They come with that horse\'s own five-rung mastery.</div>';
   else{
    x+='<div style="font-size:12px;color:#8c7a63">'+esc(breedLabel(h.breed))+' climbs five rungs, counting only duplicates of this exact horse. Rung 2 and 4 pay an exclusive accessory; rung 5 opens Free Run.</div>';
    for(const d of fantasyAcc(h.breed)){ const on=fx[d.fx]===d.id, lock=M<d.m;
     x+='<div class="evrow"><b>'+esc(d.lbl)+'</b><span>'+(d.fx==='hair'?'mane & tail':d.fx)+' · '+(lock?'unlocks at mastery '+d.m:'mastery '+d.m)+'</span>'+btn('style:fx:'+d.fx+':'+(on?'off':d.id),lock?'🔒':on?'✨ On':'Wear',{on,dis:lock})+'</div>'; }
    x+='<div class="evrow"><b>🐎 Free Run</b><span>ride as the horse, no rider · mastery 5</span>'+btn('style:wild',M>=5?(wild?'Saddle up':'Go wild'):'🔒',{dis:M<5,on:wild})+'</div>';
   }
  }
  return x;
 }
 G.ui.panel({id:'stylePanel',title:'🎀 Style',dock:{label:'🎀 Style',after:'stableBtn',title:'Mane, tail, dyes & accessories'},render:renderStyle,
  vr:{tab:'style',label:'Style',build(rows,sv){const h=sv&&sv.horses[rideIdx()];if(!h)return 'No horse';const hair=h.hair||{};rows.push?.(['Mane: '+(styleDef('mane',hair.mane).lbl),'Tail: '+(styleDef('tail',hair.tail).lbl)]);return 'Style is set from the flat game.';}}});
 /* drawn anew after a choice: the pictures stay the ones already there, and the list stays where it was */
 function redrawStyle(){
  const p=document.getElementById('stylePanel'),list=()=>p?.querySelector('.mk-panel-body'),y=list()?.scrollTop||0,had=new Map([...p?.querySelectorAll('.hcPic img')||[]].map(i=>[i.getAttribute('src'),i]));
  G.ui.rerender('stylePanel');p?.querySelectorAll('.hcPic img').forEach(i=>{const k=had.get(i.getAttribute('src'));if(k)i.replaceWith(k);});
  requestAnimationFrame(()=>{const l=list();if(l)l.scrollTop=y;});   // after ui-kit has put the list together again
 }
 G.ui.action('style',(a)=>{
  const op=a[0];
  if(op==='tab'){styleTab=a[1];view.show('whole');G.ui.rerender('stylePanel');return;}
  if(op==='place'){place=ACC_SLOTS.some(r=>r[0]===a[1])?a[1]:'all';view.show(place==='all'?'whole':place);const row=()=>document.querySelector('#stylePanel .hcPlaces'),x=row()?.scrollLeft||0;G.ui.rerender('stylePanel');requestAnimationFrame(()=>{const r=row(),b=r?.querySelector('.on');if(b)r.scrollLeft=Math.max(0,Math.min(x,b.offsetLeft-r.offsetLeft-8),b.offsetLeft-r.offsetLeft+b.offsetWidth+8-r.clientWidth);});return;}
  if(op==='open'){G.ui.open('stylePanel');return;}
  const at=op==='mane'||op==='tail'?op:op==='cut'||op==='dye'||op==='fx'||op==='wear'||op==='off'?a[1]:op==='buy'?accDef(a[1])?.slot:null;if(at)view.show(at);   // the camera goes to what is being changed
  if(op==='mane'||op==='tail')setHair(op,a[1]);
  else if(op==='cut')buyCut(a[1],a[2]);
  else if(op==='ribbon')setRibbon(a[1]);
  else if(op==='dye')setDye(a[1],a[2]);
  else if(op==='buy'){const d=accDef(a[1]);G.askGems(d&&!G.save.fresh()?.accInv?.[a[1]]?d.g||0:0,d?'The '+d.lbl:'',()=>buyAcc(a[1]));}
  else if(op==='wear')wearAcc(a[1],a[2]);
  else if(op==='off')wearAcc(a[1],null);
  else if(op==='fx')setFx(a[1],a[2]);
  else if(op==='wild')toggleWild();
  redrawStyle();
 });
 /* the mastery tab of 📜 Quests: every breed, its rungs, what is next */
 G.ui.questTab({id:'mastery',label:'🎖️ Mastery',render(s){
  const rows=T.BREEDS3.filter(b=>!(b[7]&&b[7].story)||s.horses.some(h=>h.breed===b[0])).map(b=>{const M=masteryOf(s,b[0]);return {b,M,mx:maxOf(b[0]),own:s.horses.filter(h=>h.breed===b[0]).length};});
  rows.sort((p,q)=>(q.M-p.M)||(q.own-p.own)||p.b[1].localeCompare(q.b[1]));
  const done=rows.filter(r=>r.M>=r.mx).length;
  let x='<span style="font-size:12px;color:#8c7a63">One rung per horse of a breed you have ever owned. Real breeds climb ten rungs (a named coat variant counts toward its base breed); fantasy horses climb five and count only themselves. '+done+' of '+rows.length+' mastered.</span>';
  for(const r of rows){ const L=ladderOf(r.b[0]); const nextR=Object.keys(L).map(Number).find(k=>k>r.M); const col=T.RAR_COL&&T.RAR_COL[r.b[2]]||'#8c7a63';
   x+='<div class="qrow'+(r.M>=r.mx?' claimed':r.M>0?' done':'')+'" data-mastery="'+r.b[0]+'"><span class="qico" style="background:'+r.b[5]+';border-radius:50%;width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center">'+(r.b[7]&&r.b[7].horn?'🦄':r.b[7]&&r.b[7].wings?'🪽':r.b[7]&&r.b[7].coat?'✨':'🐴')+'</span><span class="qmain"><b>'+esc(r.b[1])+'</b> <span style="font-size:10px;color:'+col+';font-weight:700">'+r.b[2]+'</span><span class="qbar"><span class="qfill" style="width:'+Math.round(100*r.M/r.mx)+'%"></span></span><span style="font-size:11px;color:#8c7a63;font-weight:600">'+r.M+'/'+r.mx+' · '+r.own+' owned'+(nextR?' · next: '+L[nextR].label:' · mastered 👑')+'</span></span></div>'; }
  return x;
 }});
 G.ui.stableRow((h,i)=>{ const s=fresh(); if(!s)return ''; const M=masteryOf(s,h.breed); return M>0?'<span class="badge" title="'+esc(breedLabel(h.breed))+' mastery">🎖️'+M+'/'+maxOf(h.breed)+'</span>':''; });

 /* ===== 8. Quests, achievements, state, QA ============================================ */
 G.quest.addDaily({type:'style',icon:'🎀',label:'Change a mane, tail or accessory',goal:1,r:{c:60,p:10}});
 G.quest.addAch({id:'style3',icon:'🎀',label:'Dressed up',desc:'Own 3 horse accessories',v:s=>Object.keys(s.accInv||{}).filter(k=>!k.startsWith('cut-')).length,goal:3,r:{c:200}});
 G.quest.addAch({id:'hair1',icon:'💇',label:'New do',desc:'Give a horse a mane or tail style',v:s=>s.horses.some(h=>h.hair&&(h.hair.mane!=='natural'||h.hair.tail!=='natural'))?1:0,goal:1,r:{c:100}});
 G.quest.addAch({id:'fx1',icon:'✨',label:'Enchanted',desc:'Wear a fantasy accessory',v:s=>s.horses.some(h=>h.fx&&Object.values(h.fx).some(Boolean))?1:0,goal:1,r:{g:2}});
 G.quest.addAch({id:'bare1',icon:'🐎',label:'Bareback',desc:'Ride a horse bareback',v:s=>s.horses.some(h=>h.bareback)?1:0,goal:1,r:{c:200}});
 G.quest.addAch({id:'wild1',icon:'🐎',label:'Born free',desc:'Ride as your horse in Free Run',v:s=>(s.life&&s.life.wild)||0,goal:1,r:{g:5}});
 G.quest.addAch({id:'mastery10',icon:'👑',label:'Breed master',desc:'Master a breed to the top of its ladder',v:s=>Object.keys(s.mastery||{}).filter(b=>(s.mastery[b]||0)>=maxOf(b)).length,goal:1,r:{g:10,k:1}});
 G.quest.addAch({id:'mastery5',icon:'🎖️',label:'Stable of stables',desc:'Reach mastery 5 with three breeds',v:s=>Object.keys(s.mastery||{}).filter(b=>(s.mastery[b]||0)>=5).length,goal:3,r:{c:600,g:3}});
 G.on('state',o=>{ const sv=fresh()||{}; const h=ridden()||{}; const rig=RIG(); const L=rig&&LOOKS.get(rig);
  o.mastery=Object.assign({},sv.mastery||{}); o.ridingMastery=h.breed?masteryOf(sv,h.breed):0; o.masteryMax=h.breed?maxOf(h.breed):10;
  o.perks=PK?PK.ids.slice():[]; o.hair=h.hair||null; o.acc=h.acc||null; o.fx=h.fx||null; o.bareback=!!h.bareback; o.wild=wild;
  o.style={hairMeshes:L&&L.hair?L.hair.meshes.length:0,decor:L?L.decor.length:0,acc:L?L.acc.reduce((n,a)=>n+a.handles.length,0):0}; });
 G.mastery={view,isFantasy,maxOf,ladderOf,perkRows,PERKS,BREED_PERKS,computePerks,refreshPerks,perks:()=>PK,canWild,toggleWild,isWild:()=>wild,ridingModeStatus,selectRidingMode,setBareback,applyRidingMode:applyWild,setHair,buyCut,CUTS,setDye,setRibbon,buyAcc,wearAcc,setFx,applyPlayerLook,applyLook,LOOKS,ACC,FANTASY_ACC,fantasyAcc,MANE,TAIL,DYE_NATURAL,DYE_BOLD,NEED,HS,masteryBump,accAvailable,unfit,lastToast:()=>lastToast,renderStyle:()=>G.ui.rerender('stylePanel')};
}
