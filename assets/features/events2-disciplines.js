/* Feature package 'events2-disciplines'. Owned by that package: edit only this file and the inline hot spots
   assigned to it. See index.js for the contract. Nothing runs at import time.

   What lives here — the six disciplines as six different sports, and everything a rider is
   told about one before, during and after a round. course-engine grades a crossing and
   events-pvp pays for it; neither of them ever said what SORT of round you were riding.

     the card      every routed event now carries its real par, so the time allowed printed on
                   the card is the time the course actually gives you (the Grand Loop advertised
                   56 s and allowed 207); the whole information card is made interactive so the
                   compete skin keeps it on screen instead of folding it away as a duplicate;
                   and a full card panel lays out the discipline, the obstacles, the
                   prerequisites, the reward and the three difficulties side by side
     show jumping  a course designer's hand: verticals, oxers, walls, planks, a gate, a water
                   tray and a brush instead of the same blue-and-white rail twelve times, picked
                   deterministically per event so a course is the same every time you ride it,
                   with the classical fault currency (4 a rail, 4/8 a refusal, out after three
                   at the same fence) counted and shown
     cross country a discipline of its own: an optimum time rather than a time allowed, 0.4
                   penalties a second over it, 20 and 40 for refusals at a solid obstacle, and
                   ditches, banks, brush and corners instead of one log repeated
     races         a line and gate discipline as well as a clock — how close to the middle of
                   each gate you were, and what you hit on the way — so the gold ribbon that
                   gates the weekly board is no longer a second reading of the stopwatch
     dressage      Novice, Open and Elite now ask for different things: holds a second shorter
                   or longer, a lengthening dropped or an extra figure added, and a judge who is
                   kind or strict about a wrong gait. The tests also go to the town on the card:
                   Cottonwood's test is ridden at Cottonwood, not in the ranch arena
     showmanship   judged as a presentation: the turnout mark events-pvp already takes, plus a
                   handling mark for standing still and square through a halt and walking when
                   the pattern says walk, fed into the engine's own per-figure marks, with the
                   judge's card as a card you can read
     the start     every event marshals you to a start line instead of starting the clock
                   wherever you happened to be standing: a start box ten metres behind the first
                   obstacle, square to it and facing it, for anything with obstacles, and the
                   arena entrance at A facing down the centre line to C for a test or a
                   showmanship class. The spot is tested against the river, the colliders, the
                   fence walls and the slope of the ground before a rider is put on it, and she
                   is told in a line of text where she has been taken
     the gauntlet  one loop with four names becomes four loops: each season its own shape, its
                   own length, its own limit, its own décor and its own best time — and one
                   clock, since the row advertised 150 s, counted against 113 and cut you off
                   at 150
     the field     a solo race is no longer ridden alone: two to four pace-setters from the
                   valley's own ranches ride the loop at a pace drawn from the same hash the
                   weekly board uses, named as what they are, worth a placing and nothing else
     the result    every round ends on a card — the sheet in the discipline's own currency, the
                   figure marks for a test, the ribbons, the purse and the round again — instead
                   of a line of text queued behind three others
     the furniture race hazards that were sitting on top of the world's speed pads are lifted,
                   and the five routes that had none get a deterministic set

   Two things this package deliberately does NOT do. It does not re-price the green ribbons: a
   sister suite pins a one-fault round at three ribbons, and moving that is the ladder owner's
   call, so a fault's price here is the gold ribbon, the accuracy, the fault line and the
   elimination rule. And it does not touch the inline dressage scorer — it feeds that scorer
   evidence in its own currency (f.good / f.total) instead, which is why handling and strictness
   land on the mark without a single edit to ranch3d.html. */
import {createCourseFences} from '../course-fences.mjs?v=living-sky-1';

export const id='events2-disciplines';
export function install(G){
 const THREE=G.THREE, $=G.$, T=G.tables, W=G.world, player=G.horse.player;
 const toast=(...a)=>G.toast(...a);          // through G, so a QA probe that wraps G.toast hears us
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const fmtT=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const ridden=()=>G.horse.ridden();
 const evById=k=>T.EVENTS3.find(e=>e.id===k);
 const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
 function hash(str){let h=0x811c9dc5|0;const s=String(str);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}return ((h>>>8)&0xffff)/0xffff;}
 const DIFFS=(G.course&&G.course.DIFFS)||[{k:'open',label:'Open',icon:'🏇',parMul:1,rewMul:1,fence:1,lvlAdd:0,desc:'the course as set'}];
 const DI_OPEN=Math.min(1,DIFFS.length-1);
 const diffAt=di=>DIFFS[di==null?DI_OPEN:clamp(Math.round(di),0,DIFFS.length-1)];

 /* ================================================================= disciplines ========== */
 const DISCS={
  jump:    {k:'jump',    icon:'⤴️',label:'Show jumping',   sub:'rails that fall',        stats:['jump','agility']},
  xc:      {k:'xc',      icon:'🌲',label:'Cross country',  sub:'solid fences, an optimum time',stats:['stamina','jump']},
  race:    {k:'race',    icon:'🏁',label:'Race',           sub:'gates, line and clock',  stats:['speed','stamina']},
  dressage:{k:'dressage',icon:'🎽',label:'Dressage',       sub:'figures marked out of ten',stats:['agility','accel']},
  show:    {k:'show',    icon:'🧼',label:'Showmanship',    sub:'turnout + pattern',      stats:['agility','accel']},
  gauntlet:{k:'gauntlet',icon:'⏳',label:'Seasonal gauntlet',sub:'ten mixed obstacles',  stats:['agility','jump']},
 };
 const DISC_ORDER=['jump','xc','race','dressage','show','gauntlet'];
 function discOf(ev){
  if(!ev)return DISCS.jump;
  if(ev.gauntlet||ev.kind==='gauntlet')return DISCS.gauntlet;
  if(ev.kind==='show')return DISCS.show;
  if(ev.dressage)return DISCS.dressage;
  if(ev.xc)return DISCS.xc;
  if(ev.race)return DISCS.race;
  return DISCS.jump;
 }
 /* How many things are between the start and the finish, said the way the discipline says it. */
 function obstacleCount(ev){
  const d=discOf(ev);
  if(d.k==='dressage'||d.k==='show')return ((G.course.DRESSAGE_TESTS||{})[ev.id]||[]).length;
  if(ev.plan)return ev.plan.obstacles.length;
  if(d.k==='xc')return ((T.RACE_ROUTES[ev.route]||[]).length)*2;
  if(d.k==='race'||d.k==='gauntlet')return (T.RACE_ROUTES[ev.route]||[]).length;
  return (ev.n||0)*(ev.laps||1);
 }
 function discDetail(ev){
  const d=discOf(ev), n=obstacleCount(ev);
  if(d.k==='dressage')return n+' figures';
  if(d.k==='show')return 'turnout + '+n+' figures';
  if(d.k==='xc')return n+' obstacles';
  if(d.k==='gauntlet')return n+' mixed obstacles · '+Math.round(ev.limit||ev.time||150)+'s limit';
  if(d.k==='race')return (T.RACE_ROUTES[ev.route]||[]).length+' gates'+(ev.rev?' · reversed':'');
  return (ev.n||0)+' fences'+(ev.laps>1?' × '+ev.laps+' laps':'');
 }

 /* ================================================================= real pars ============= */
 /* eventPar fell through to a flat 40 for anything built from a route, because a routed row has
    neither ev.par nor ev.n. Everything downstream — the card's time allowed, ui2-compete's spec
    grid, the weekly board's neighbour times — read that 40 while the course itself measured the
    route and allowed up to 207 s. Measuring the route here, once, at install, makes the card and
    the course agree by construction rather than by coincidence: startCourse uses len/7.2 and
    course-engine re-measures cross country at len/6.5, so those are the divisors. */
 function routeLen(key){
  const pts=T.RACE_ROUTES[key]||[]; let len=0;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];len+=Math.hypot(b[0]-a[0],b[1]-a[1]);}
  return len;
 }
 function fixPars(){
  for(const ev of T.EVENTS3){
   if(!ev.route||ev.par!=null)continue;                  // a row that names its own par is left alone
   const len=routeLen(ev.route); if(!len)continue;
   ev.par=+(len/(ev.xc?6.5:7.2)).toFixed(1);
  }
 }
 fixPars();

 /* ================================================================= the tables ============ */
 /* The programme's own flags stay exactly as they are — the engines depend on dressage:true for
    a showmanship class and race:true for the gauntlet. ev.disc is the display truth beside them. */
 for(const ev of T.EVENTS3)ev.disc=discOf(ev).k;
 /* One clock for the gauntlet. The row advertised a 150 s limit, showed a 113 s allowance in the
    HUD and started charging time faults at 113 while the trial was still running. */
 for(const ev of T.EVENTS3)if(ev.gauntlet&&ev.limit)ev.time=ev.limit;
 /* Dressage and showmanship rows had no venue, so every class in the valley was ridden in the
    ranch arena whatever town the card named. world.js only assigns ev.at to jumping rows. */
 const VENUE_OF={};
 for(const ev of T.EVENTS3)if(ev.at&&ev.town&&!ev.plan&&!VENUE_OF[ev.town])VENUE_OF[ev.town]=ev.at.slice();
 try{for(const rg of (T.REGIONS||[]))if(rg.venue&&rg.id!=='ranch'){const nm=rg.name.slice(rg.name.indexOf(' ')+1).split(' ')[0];if(!VENUE_OF[nm])VENUE_OF[nm]=[rg.venue.x,rg.venue.z];}}catch(e){}
 for(const ev of T.EVENTS3){ if(ev.at||!ev.dressage)continue; const at=VENUE_OF[ev.town]; if(at)ev.at=at.slice(); }
 /* The blurb the flat renderer prints, now that a row knows its own discipline. */
 for(const ev of T.EVENTS3)ev.blurb=discOf(ev).icon+' '+discOf(ev).label.toLowerCase()+' · '+discDetail(ev);

 /* ================================================================= save ================= */
 G.save.ensure(s=>{ s.ev2=s.ev2||{}; s.ev2.xcBest=s.ev2.xcBest||{}; s.ev2.handling=s.ev2.handling||{}; s.ev2.gaunt=s.ev2.gaunt||{}; s.ev2.clean=s.ev2.clean||0; });

 /* ================================================================= fence building ======== */
 const M=()=>W.mats;
 function grp(x,z,rotY){const g=new THREE.Group();g.position.set(x,W.groundH(x,z),z);g.rotation.y=rotY||0;G.scene.add(g);return g;}
 function disposeGroup(g){
  if(!g)return; G.scene.remove(g);
  g.traverse(o=>{if(o.isMesh&&o.geometry&&!o.geometry.userData.kept)o.geometry.dispose();if(o.isSprite&&o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});
 }
 /* The fences themselves are carpentry, not boxes: assets/course-fences.mjs builds every kind at its real height, with rails
    that lie loose in their cups and come down when a horse hits them. Local X runs along the rails, local Z is the direction
    of travel, and nothing jumpable reaches past the window course-engine judges in (|along|<1.8, |across|<1.3).
    `from` is the level of round a kind first turns up in; a course laid out by hand (ev.plan) names its own kinds. */
 const FENCE_TYPES=[
  {k:'vertical',label:'vertical',icon:'▮',mul:1},
  {k:'oxer',label:'oxer',icon:'▯▯',mul:1.25},
  {k:'wall',label:'wall',icon:'🧱',mul:1.2},
  {k:'planks',label:'planks',icon:'▤',mul:1.1},
  {k:'gate',label:'gate',icon:'⛩️',mul:1.15},
  {k:'water',label:'water tray',icon:'💧',mul:1.35},
  {k:'brush',label:'brush',icon:'🌿',mul:1.1},
  {k:'flowers',label:'flower boxes',icon:'🌼',mul:1.05},
  {k:'pickets',label:'picket fence',icon:'▥',mul:1.05},
  {k:'barrels',label:'barrels',icon:'🛢️',mul:1.15,from:3},
  {k:'rustic',label:'rustic rails',icon:'🪵',mul:1.1,from:3},
  {k:'triple',label:'triple bar',icon:'▯▯▯',mul:1.4,from:5},
 ];
 /* Cross country asks a different question: nothing here falls down, so the fences are the ground itself and what a farm
    leaves standing about on it. */
 const XC_TYPES=[
  {k:'log',label:'log',icon:'🪵',mul:1},
  {k:'ditch',label:'ditch',icon:'〰️',mul:1.3},
  {k:'bank',label:'table',icon:'⬆️',mul:1.2},
  {k:'corner',label:'corner',icon:'📐',mul:1.35},
  {k:'brush',label:'brush',icon:'🌿',mul:1.15},
  {k:'stone',label:'stone wall',icon:'🪨',mul:1.2},
  {k:'bales',label:'straw bales',icon:'🌾',mul:1.05},
  {k:'coop',label:'coop',icon:'🔺',mul:1.15},
  {k:'barrels',label:'barrels',icon:'🛢️',mul:1.1},
  {k:'woodpile',label:'woodpile',icon:'🪵',mul:1.2},
  {k:'rails',label:'post and rails',icon:'🚧',mul:1.25},
  {k:'trunk',label:'fallen tree',icon:'🌳',mul:1.2},
  {k:'cart',label:'farm cart',icon:'🛞',mul:1.3},
  {k:'picnic',label:'picnic table',icon:'🧺',mul:1.25},
 ];
 /* A course designer walks a whole set before repeating one, so no course is five verticals by
    accident, and the opener is always inviting. The order is a hash of the event id, so the
    Cottonwood Welcome Jump is the same five fences every time you ride it. */
 function fenceSet(ev,n,types){
  const fit=types.filter((t,i)=>i&&!(t.from>(ev.lvl||1)));      // the plain one opens every course, so it does not come round again before the others have
  const order=fit.map((t,i)=>[t,hash(ev.id+'|f'+i)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  const out=n?[types[0]]:[]; for(let i=1;i<n;i++)out.push(i%(order.length+1)?order[i%(order.length+1)-1]:types[0]);   // fence one is a plain vertical, or a log
  return out;
 }
 const TOWN_COLOURS={Cottonwood:['sky','berry','sun'],Barleyfold:['leaf','sun','clay'],Coyote:['clay','sun','night'],Hollowpeak:['frost','night','sky'],'Kestrel Basin':['plum','sky','berry']};
 let FENCES=null;
 function fences(){
  if(FENCES)return FENCES; const kit=G.world.ranchBuilderArt?.kit; if(!kit)return null;
  let trunk; G.scene.traverse(o=>{if(o.isMesh&&o.name==='Photoscan fallen timber')trunk=trunk||o;});
  return FENCES=createCourseFences({THREE,kit,groundH:W.groundH,hedge:()=>G.worldPaths?.hedgeArt?.material||null,trunk:()=>trunk||null,anisotropy:Math.min(8,G.renderer.capabilities.getMaxAnisotropy())});
 }
 /* Every obstacle gets its kind at once, and its fence one a frame while the horse waits for the start: a dozen of them in one
    frame was a pause to be felt. A fence shows itself when its surfaces are ready to be drawn, and at the latest when she rides off. */
 G.courseFences=fences;                                  // the same poles and bricks for whoever else builds a fence
 let RAISING=[];
 function reskinFences(c,types){
  const f=(c.ce&&c.ce.diff&&c.ce.diff.fence)||1, wild=types===XC_TYPES, R=ringOf(c), byKind=Object.fromEntries(types.map(t=>[t.k,t]));
  const set=fenceSet(c.ev,c.jumps.filter(j=>j.kind!=='gate').length,types), colours=TOWN_COLOURS[c.ev.town]||['leaf','sky','sun'];
  let n=0; RAISING=[];
  for(let i=0;i<c.jumps.length;i++){
   const j=c.jumps[i]; if(j.kind==='gate')continue;
   const ft=(j.plan&&byKind[j.plan.kind])||set[n]; disposeGroup(j.g);
   const g=j.g=grp(j.x,j.z,j.rotY), cs=Math.cos(j.rotY), sn=Math.sin(j.rotY); g.userData.raised=f;
   /* wings only where there is ground for them inside the ring's rail */
   const wide=[-2.7,2.7].every(a=>inRing(R,j.x+cs*a,j.z-sn*a,0.5));
   j.fenceType=ft.k; j.fenceLabel=ft.label; j.fenceMul=ft.mul||1; j.fenceIcon=ft.icon;
   RAISING.push({c,j,g,kind:ft.k,o:{wild,f,wide,number:i+1,colours:j.plan?.colours||colours[n%colours.length]}}); n++;
  }
 }
 function raiseFence(){
  const r=RAISING[0],make=fences(); if(!make)return false; RAISING.shift(); if(r.j.g!==r.g)return true;
  try{
   const made=make.make(r.kind,{x:r.j.x,z:r.j.z,rotY:r.j.rotY,...r.o}), parts=made.children.slice(), hall=new THREE.Group();
   hall.add(...parts); r.g.add(hall); r.g.userData.rails=made.userData.rails; r.g.userData.courseFence=r.kind;
   const soon=!r.c.started&&G.programWarmup?.soon; if(soon){hall.visible=false;soon(hall,6000,{files:true}).then(()=>{hall.visible=true;});r.g.userData.hall=hall;}
  }catch(e){console.error('ev2 fence '+r.kind,e);}
  return true;
 }
 /* The seasonal trial: events-pvp says what stands where, its stand-in shapes make room for the real thing. */
 const TRIAL={fence:[['rails',true],['brush',true],['coop',true]],log:[['log',true],['trunk',true],['bales',true]],cone:[['barrel',false]],weave:[['poles',false]]};
 function raiseTrial(c){
  const f=(c.ce&&c.ce.diff&&c.ce.diff.fence)||1,n={},season=seasonKey(),colours={bloom:['berry','leaf'],sun:['sun','sky'],ember:['clay','sun'],frost:['frost','night']}[season]||['sun','sky'];
  c.jumps.forEach((j,i)=>{const set=TRIAL[j.gtKind];if(!set||!j.g)return;const k=n[j.gtKind]=(n[j.gtKind]||0)+1,[kind,wild]=set[(k-1)%set.length];
   for(const o of j.g.children.slice()){j.g.remove(o);o.geometry?.dispose();} j.g.rotation.y=j.rotY; j.g.scale.y=1;
   RAISING.push({c,j,g:j.g,kind,o:{wild,f:wild?f:1,number:i+1,colours:colours[k%colours.length]}});});
 }
 /* Ranch Rush marks its low logs itself; here they get bark. */
 function raiseRush(c){
  let n=0;c.jumps.forEach((j,i)=>{if(j.kind!=='fence'||!j.g)return;for(const o of j.g.children.slice()){j.g.remove(o);if(o.isSprite){o.material?.map?.dispose();o.material?.dispose();}else o.geometry?.dispose();}
   RAISING.push({c,j,g:j.g,kind:n++%2?'trunk':'log',o:{wild:true,f:1,number:i+1,colours:(TOWN_COLOURS[c.ev.town]||['leaf'])[0]}});});
 }
 /* The gates of a race or a cross country as timber gateways. ranch3d.html sets up each gate with a plain pair of posts and the
    gold ring; the ring stays, the plain posts give way as soon as the timber is ready to be drawn. */
 let GATES=null;
 function dropGates(){ if(!GATES)return; const g=GATES; GATES=null; if(g.root)G.scene.remove(g.root); for(const m of g.made)m.dispose(); }
 /* A log or a bale on the track lies the way the ground does; what the race laid there itself stays as the place, no longer to be seen. */
 function layLitter(M,lies,i){
  lies.laid=true; const o=fences().litter(lies.bale?'bale':i%2?'bole':'trunk'), r=lies.g.rotation.y, c=Math.cos(r)*1.2, s=Math.sin(r)*1.2;
  o.position.set(lies.x,W.groundH(lies.x,lies.z),lies.z); o.rotation.set(0,r,Math.atan2(W.groundH(lies.x+c,lies.z-s)-W.groundH(lies.x-c,lies.z+s),2.4),'YXZ'); M.root.add(o); M.old.push(lies.g); return o;
 }
 function raiseGates(c){
  dropGates(); const mine=GATES={c,made:[],old:[],root:null,items:null}, make=fences(); if(!make){GATES=null;return;}
  if(c.gauntlet)raiseTrial(c); else if(c.ev.rush)raiseRush(c);
  const list=[]; c.jumps.forEach((j,i)=>{if(j.g?.userData.plainGate){list.push({x:j.x,z:j.z,rotY:j.rotY,number:i+1});mine.old.push(j.g.userData.plainGate,...j.g.children.filter(o=>o.isSprite));}});
  const root=mine.root=new THREE.Group(); root.name='Course | furniture';
  try{
   if(list.length){const g=make.gateways(list,{colours:(TOWN_COLOURS[c.ev.town]||['leaf'])[0],finish:!c.ev.plan}); mine.made.push(g); root.add(g.root);}
   mine.items=make.pickups(c.items||[],G.camera.position); if(mine.items){mine.made.push(mine.items); root.add(mine.items.root);}
   (c.hazards||[]).forEach((lies,i)=>layLitter(mine,lies,i));
  }catch(e){console.error('ev2 course furniture',e);}
  if(!root.children.length)return;
  mine.show=()=>{if(GATES!==mine||mine.shown)return;root.visible=mine.shown=true;for(const o of mine.old)o.visible=false;};
  root.visible=false; G.scene.add(root);
  // Nothing is shown before the graphics card has its wood, bark and straw: all at once in one frame they were a quarter of a second.
  let left=0; mine.prepare=o=>{left++;G.programWarmup.soon(o,6000,{files:true}).then(()=>{if(!--left)mine.show();});};
  if(!c.started&&G.programWarmup?.soon)mine.prepare(root); else mine.show();
 }
 function tickFences(dt,c){
  if(c?c!==GATES?.c&&c.jumps?.length:GATES){if(c)raiseGates(c);else dropGates();}
  if(c?.started&&GATES?.show&&!GATES.shown)GATES.show();
  if(GATES?.root&&c?.hazards)for(let i=0;i<c.hazards.length;i++)if(!c.hazards[i].laid){
   const M=GATES,lies=c.hazards[i],o=layLitter(M,lies,i);
   if(!M.shown)M.prepare?.(o); else if(G.programWarmup?.soon){o.visible=false;G.programWarmup.soon(o,6000,{files:true}).then(()=>{o.visible=true;lies.g.visible=false;});} else lies.g.visible=false;}
  GATES?.items?.update(dt);
  while(RAISING.length&&RAISING[0].c!==c)RAISING.shift();
  if(RAISING.length)do{if(!raiseFence())break;}while(c.started&&RAISING.length);
  if(c?.started&&c.ev2Fences!==true){c.ev2Fences=true;for(const j of c.jumps||[])if(j.g?.userData.hall)j.g.userData.hall.visible=true;}
  FENCES?.update(dt);
 }
 G.on('railsDown',j=>{if(j?.g?.userData.rails)FENCES?.knock(j.g,1);});
 G.on('railsUp',c=>{for(const j of c.jumps)if(j.g?.userData.rails)FENCES?.restore(j.g);});

 /* ================================================================= the seasonal trials === */
 /* One loop, four names was the whole of the seasonal programme. Each season now gets its own
    shape, its own length, its own limit and its own décor.
    The four loops used to be events-pvp's loop scaled and turned about its own centre, on the
    promise that nothing would land in the river or inside a barn. The promise was never
    measured: the Long Sun Trials opened by riding through the Meadowlark timber barn and the
    ranch arena's south rail, bloom closed through the barn, ember put an element inside the
    bleachers, frost put one inside the Summoning Stall, and every season crossed the pasture
    fence six to eight times. So each season is drawn by hand now, inside the west pasture's
    fence line (x -110..-33, z -45..25), where the only things standing are the run-in shelter,
    the hay, the trough and three shade trees. Every element is at least 6 m inside the fence and
    4 m clear of all of those, every leg 3.5 m off the fence and 2.5 m clear, no leg shorter than
    14 m and no turn sharper than 80 degrees; the start box ten metres behind element one is
    inside the fence too. They are fixed numbers on purpose, never nudged at runtime round the
    scenery the valley scatters afresh every boot, because a season's best time is only a record
    if everybody rode the same loop. tools/qa-events2-disciplines.cjs re-measures them. */
 const GAUNTLET_SEASONS={
  /* the whole pasture the other way round, with a dip into the middle of the west side */
  bloom:{route:'gt_bloom',limit:165,decor:'petal',twist:'Twelve elements, a dip across the soft middle, and a kinder clock.',
   pts:[[-60,19],[-78,19],[-96,17],[-103,2],[-92,-10],[-102,-24],[-90,-37],[-72,-38],[-56,-38],[-44,-30],[-41,-14],[-44,12]]},
  /* the widest loop: down the east side past the trough, and all the way round the fence line */
  sun:  {route:'gt_sun',  limit:150,decor:'dust', twist:'The widest loop, the whole pasture round, in the heat.',
   pts:[[-42,5],[-41,-22],[-52,-38],[-74,-39],[-96,-36],[-104,-16],[-103,12],[-86,19],[-70,19],[-54,18]]},
  /* the east half, turning back north between the shelter and the big oak */
  ember:{route:'gt_ember',limit:140,decor:'leaf', twist:'The east half, leaves across the line, and a tighter limit.',
   pts:[[-43,9],[-41,-14],[-45,-31],[-58,-39],[-72,-38],[-80,-26],[-80,-10],[-79,6],[-72,19],[-58,19]]},
  /* the west half, the shortest of the year */
  frost:{route:'gt_frost',limit:130,decor:'frost',twist:'The short west loop, hard ground, and the shortest clock of the year.',
   pts:[[-70,-10],[-71,-25],[-80,-37],[-96,-35],[-103,-20],[-103,-4],[-101,12],[-86,18],[-72,17],[-66,4]]},
 };
 const GT_BASE=GAUNTLET_SEASONS.sun.pts;
 /* events-pvp's GTD is not a copy of the live season's row, it IS GAUNTLETS[whatever season was
    running when the page loaded]. Writing the new season's name through GTD therefore overwrites
    that row for good, and the year comes round to a spring loop still calling itself the frost
    one. Take the four names before anybody has had a chance to smudge them. */
 const GT_NAMES={};
 try{ const GS=(G.events&&G.events.GAUNTLETS)||{}; for(const k in GS)GT_NAMES[k]={name:GS[k].name,icon:GS[k].icon,blurb:GS[k].blurb}; }catch(e){}
 function seasonKey(){ try{return G.time.seasonNow().def.id;}catch(e){return 'bloom';} }
 function gauntletDef(k){ return GAUNTLET_SEASONS[k]||GAUNTLET_SEASONS.bloom; }
 function applyGauntletSeason(k){
  const ev=T.EVENTS3.find(e=>e.gauntlet); if(!ev)return null;
  const def=gauntletDef(k);
  T.RACE_ROUTES[def.route]=def.pts.map(p=>p.slice());
  Object.assign(ev,{route:def.route,limit:def.limit,time:def.limit,par:+(routeLen(def.route)/7.2).toFixed(1)});
  // The event keeps id gt, but its former outer loop must stop clearing scenery.
  if(def.route!=='gt'&&!T.EVENTS3.some(e=>e.route==='gt'))delete T.RACE_ROUTES.gt;
  /* events-pvp holds the season's name object by reference and prints it in its own toasts and
     its Events card; writing the new season into that same object keeps them in step without
     reaching into its file. */
  try{ const S=GT_NAMES[k];
   if(S&&G.events.GTD){Object.assign(G.events.GTD,S);ev.name=S.name;} }catch(e){}
  ev.blurb=discOf(ev).icon+' '+discOf(ev).label.toLowerCase()+' · '+discDetail(ev);
  return def;
 }
 applyGauntletSeason(seasonKey());
 let GT_AT=seasonKey();
 G.on('seasonRoll',()=>{
  const k=seasonKey(); if(k===GT_AT)return; GT_AT=k;             // a new row of prizes is not a new season
  const def=applyGauntletSeason(k); if(!def)return;
  const ev=T.EVENTS3.find(e=>e.gauntlet);
  toast('⏳ The seasonal trial has changed — '+(ev?ev.name:'a new loop')+': '+def.twist);
 });
 function buildDecor(c,kind,pts){
  const spots=[], make=fences();
  for(let i=0;i<48;i++){
   const a=pts[i%pts.length], b=pts[(i+1)%pts.length], f=hash('d'+kind+i);
   spots.push([a[0]+(b[0]-a[0])*f+(hash('dx'+i)-0.5)*7,a[1]+(b[1]-a[1])*f+(hash('dz'+i)-0.5)*7]);
  }
  const g=make?make.strewn(kind,spots):new THREE.Group();
  G.scene.add(g); return g;
 }

 /* ================================================================= the start ============= */
 /* Every round started wherever the rider happened to be standing with the clock already
    running. Barleyfold's cross country begins 217 units from its first gate on a 54 s par — and
    only a race or a cross country was ever marshalled, so a show jumping round, a seasonal
    trial, a dressage test and a showmanship class all still began with a long hack across the
    valley to find out where the first fence was. Every kind of event is carried to a line now:
    behind the first obstacle for anything with obstacles, and outside A facing C for a test,
    because that is where a test actually begins. */
 function buildStartBox(x,z,rotY){
  const real=fences()?.startPen();
  if(real){const g=grp(x,z,rotY);g.add(...real.root.children.slice());g.userData.ev2StartBox=true;g.userData.sign=real.sign;g.userData.realSign=true;g.userData.fit=real.fit;return g;}
  const g=grp(x,z,rotY), m=W.mats.whitePaintMat;
  for(const s of[-1,1]){
   for(const dz of[-3.2,-1.6,0])W.box(0.14,1.05,0.14,m,s*3.1,0.52,dz,g);
   for(const dz of[-2.4,-0.8]){const r=W.box(1.7,0.1,0.08,m,s*3.1,0.92,dz,g);r.rotation.y=Math.PI/2;}
  }
  const line=W.box(6.4,0.05,0.45,m,0,0.04,0.1,g); if(line)line.userData.boxLine=true;
  /* The sign stood over the back rail, 3.2 m behind the rider, which is two metres in front of a
     camera riding five and a half back: it drew as a blurred plank across the top half of the
     screen, a phone's whole width, with the countdown numeral sunk in it. It stands on the front
     corner post now, level with the rider and to her side, where it reads as a sign. */
  const sp=G.nameSprite('🏁 START'); sp.position.set(3.1,1.55,0); sp.scale.set(SIGN[0],SIGN[1],1); g.add(sp);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  g.userData.ev2StartBox=true; g.userData.sign=sp;
  return g;
 }
 /* Inside a town's railed ring the full box is six metres wide and three deep, and a rider stood
    a metre inside the rail had its back posts standing out through the fence behind her. There
    it is drawn at a little over half size: the same box, the same members and the same sign,
    just not reaching through the rail. The sign is counter-scaled so the word is not squashed. */
 const BOX_FULL=[1,1,1], BOX_RING=[0.55,1,0.3], SIGN=[1.7,0.4];
 /* One start box for the life of the page, not one a round. It used to be handed to addFx and
    thrown away with the rest of the course furniture, which cost eleven geometries and a 512×128
    canvas sign every time anybody entered anything — and nameSprite keeps a reference to every
    sprite it has ever made, so each disposed sign stayed on that list until the tab closed. Now
    the same box is moved to wherever the rider has been lined up and parked out of sight between
    rounds, which is also the only honest reading of 'reuse the mesh, do not build a second one'. */
 let SBOX=null;
 function showBox(x,z,rotY,small){
  try{
   if(!SBOX)SBOX=buildStartBox(x,z,rotY);
   if(!SBOX.parent)G.scene.add(SBOX);
   SBOX.position.set(x,W.groundH(x,z),z); SBOX.rotation.y=rotY; SBOX.visible=true;
   const k=small?BOX_RING:BOX_FULL; SBOX.scale.set(k[0],k[1],k[2]);
   const sg=SBOX.userData.sign; if(sg&&SBOX.userData.realSign)sg.scale.set(1/k[0],1/k[1],1/k[2]); else if(sg)sg.scale.set(SIGN[0]/k[0],SIGN[1]/k[1],1);
   /* in a ring the rider may stand beside another fence: there the box is only its start line and its sign, so no post
      or rail of it runs up under a fence */
   for(const ch of SBOX.children)if(ch!==sg&&!ch.userData.boxLine)ch.visible=!small;
   // its line, rails and sign lie on the ground of this place, which is hardly ever quite level
   if(SBOX.userData.fit){const co=Math.cos(rotY),si=Math.sin(rotY),mid=SBOX.position.y;SBOX.userData.fit((a,b)=>{a*=k[0];b*=k[2];return W.groundH(x+a*co+b*si,z-a*si+b*co)-mid;});}
  }catch(e){ console.error('ev2 start box',e); }
  return null;                                           // deliberately not addFx's to dispose
 }
 function hideBox(){ if(SBOX)SBOX.visible=false; }
 /* Whether a horse can stand somewhere. The water tests are the world's own numbers — the river
    channel runs about five units either side of riverZ, Sparrow Creek about four either side of
    streamX until it joins at z≈160, and Loon Lake uses its canonical shore — widened here
    because a rider dropped on the bank of a river is still a rider in the wrong place. The
    collider and wall tests are the ones world.js's own follower AI uses to keep a foal out of the
    barn and on the right side of a fence. The last is the ground itself: if the ground three
    metres away is three metres up or down, this is a cliff face, and dropping a rider onto one is
    worse than leaving her where she was. Everything is wrapped, because a world that has not
    finished building must cost a course start nothing rather than throw inside it. */
 function wet(x,z){
  try{ if(Math.abs(z-W.riverZ(x))<7)return true; }catch(e){}
  try{ if(W.loonLake?W.loonLake.containsWater(x,z,3.5):Math.hypot(x-20,z-16)<8)return true; }catch(e){}
  try{ if(z<163&&Math.abs(x-W.streamX(z))<5)return true; }catch(e){}
  return false;
 }
 function onWall(x,z,pad){
  try{ for(const w of (W.walls||[])){
   const dx=w.x2-w.x1, dz=w.z2-w.z1, l2=dx*dx+dz*dz;
   let t=l2>0?((x-w.x1)*dx+(z-w.z1)*dz)/l2:0; t=t<0?0:t>1?1:t;
   if(Math.hypot(x-(w.x1+dx*t),z-(w.z1+dz*t))<pad)return true;
  } }catch(e){}
  return false;
 }
 /* How close she may stand to another obstacle. Five metres from its centre is the rule in the open.
    Inside a town ring it cannot be: on a nine- to twelve-fence course the last fence stands 6.8 to
    8.6 m before the first, square on its approach, so no spot behind fence one is five metres from
    it and the search gave up and stood her on the far side of the rail. What matters is the fence
    itself, so in a ring she is kept 1.8 m off its rails, her quarters 1.2 m off them, and 2.5 m off
    its middle: that leaves 7.75 m of run at nine fences, 7 at ten, 6.75 at eleven and 5 at twelve,
    all square, centred and inside the rail. */
 function fenceClear(j,x,z,rotY){
  const rail=(px,pz)=>{const lx=px-j.x,lz=pz-j.z,al=lx*Math.cos(j.rotY||0)-lz*Math.sin(j.rotY||0),ac=lx*Math.sin(j.rotY||0)+lz*Math.cos(j.rotY||0);return Math.hypot(Math.max(0,Math.abs(al)-1.8),ac);};
  const rx=x-Math.sin(rotY)*1.2, rz=z-Math.cos(rotY)*1.2;
  return rail(x,z)>=1.8&&rail(rx,rz)>=1.2&&Math.hypot(x-j.x,z-j.z)>=2.5;
 }
 function standable(c,x,z,skip,near){
  if(wet(x,z))return false;
  try{ for(const col of (W.colliders||[]))if(Math.hypot(x-col.x,z-col.z)<col.r+1.6)return false; }catch(e){}
  if(onWall(x,z,1.6))return false;
  try{ for(const j of (c.jumps||[]))if(j!==skip&&(near!=null?!fenceClear(j,x,z,near):Math.hypot(x-j.x,z-j.z)<5))return false; }catch(e){}
  try{ const h=W.groundH(x,z);
   for(const d of[[3,0],[-3,0],[0,3],[0,-3]])if(Math.abs(W.groundH(x+d[0],z+d[1])-h)>3)return false; }catch(e){}
  return true;
 }
 /* Somewhere to stand, starting at the ideal and giving ground grudgingly. The whole line of
    setbacks is tried before a single metre is given up sideways, because standing back costs
    nothing and standing to one side costs the rider her approach: she is square to the fence, so
    a metre and a half off the line is a metre and a half off the middle of a fence 3.2 m wide.
    Backing off is free in the other sense too: an arena course is a ring, the track curves away
    from the tangent, and every extra metre behind fence one is measurably further from fence
    twelve — at Hollowpeak's twelve-fence course ten metres back leaves 4.2 m of the last fence
    and twelve metres leaves 6.0. It does go as far as six metres sideways in the end, because
    the valley scatters its scenery afresh every boot and findClear can drop the Barleyfold arena
    straight onto Sparrow Creek: a rider six metres off the approach has to turn to her fence,
    but a rider stood in the creek is standing in a creek. If nothing at all is clear the ideal
    wins anyway; an awkward start line still beats no start line and a hack across the valley. */
 /* Standing somewhere is not the same as being able to LEAVE it. standable() asks only about the
    patch of ground under the horse, and backing off is the first thing findSpot tries — which is
    how a rider was set down twenty metres behind fence one of the Twilight Cup, on the grass, on
    the far side of the ranch arena's own east rail, facing a fence she could not reach: holding
    forward she scraped along the rail and stalled eight metres short with the round clock running.
    The same thing put the two Basin Freestyles two metres outside the south rail while the judge
    waited at A inside it. So a candidate must also have a clear RUN to the obstacle: walk the
    straight line and refuse the spot if a wall stands across it. */
 function clearRun(c,px,pz,tx,tz,skip){
  const d=Math.hypot(tx-px,tz-pz); if(!(d>0.01))return true;
  /* WALLS only, and only the part of the run that is not the obstacle itself. The first version of
     this asked about colliders too and stopped three metres short of nothing: a fence's own
     standards are colliders, so every candidate was rejected on its last stride and the search
     fell back to whatever was nearest, which moved the start line at a dozen events that were
     never broken. What actually stranded a rider at the Twilight Cup and the two Basin Freestyles
     was a RAIL — a wall, standing across the whole approach — and a wall is also the only thing
     here a horse cannot simply go around. */
  const stop=Math.max(0,d-3.5), n=Math.max(4,Math.min(40,Math.ceil(stop/1.2)));
  for(let i=1;i<=n;i++){
   const f=(stop/d)*(i/n), x=px+(tx-px)*f, z=pz+(tz-pz)*f;
   if(onWall(x,z,1.0))return false;
  }
  return true;
 }
 /* minT is the closest the search may stand to what it is aiming at. A jumping line does not care
    — four metres off a fence is a tight but legal start — but a test does: tickDressage closes a
    figure the moment the rider is inside 3.5 m of its letter, so a rider marshalled to 1 m from A
    is handed the opening figure before the judge has looked up. The ideal for a test is 7 m back
    and BACKS reaches -6, which lands exactly there whenever the valley has scattered the venue
    somewhere too cramped to stand further out. Caller's rule, not this function's. */
 /* The town arenas' rails are posts and rails with no collision (world.js never registers them as
    walls), so clearRun could not see them and a start behind fence one of a big town course landed
    outside the ring: Coyote's Canyon Jump-Off stood the rider at 1.55 of the rail's radius and the
    first approach rode straight through the rail. When a course is laid in a town's ring the ring
    itself is the fence: the rider's centre is kept RING_M inside the rail ellipse, and since the
    inside of an ellipse is convex, a start inside it and a fence inside it have a run between them
    that never crosses the rail. */
 const RING_M=0.9;
 function ringOf(c){
  const at=c&&c.ev&&c.ev.at; if(!at)return null;
  try{ for(const ar of ((G.worldPkg&&G.worldPkg.ARENAS)||[]))
   if(Math.hypot(ar.x-at[0],ar.z-at[1])<1)return {x:ar.x,z:ar.z,A:ar.A||20,B:ar.B||15}; }catch(e){}   // world.js draws every town ring 20 x 15
  return null;
 }
 function inRing(R,x,z,m){ if(!R)return true; const a=R.A-(m==null?RING_M:m), b=R.B-(m==null?RING_M:m); return ((x-R.x)/a)**2+((z-R.z)/b)**2<1; }
 /* the last resort when nothing inside the ring was free: walk the spot toward what she is riding
    at until it is inside, rather than leave her on the far side of the rail */
 function intoRing(R,p,t){
  if(!R||inRing(R,p[0],p[1]))return p;
  const d=Math.hypot(t[0]-p[0],t[1]-p[1]);
  for(let s=0.5;s<d;s+=0.5){ const x=p[0]+(t[0]-p[0])*s/d, z=p[1]+(t[1]-p[1])*s/d; if(inRing(R,x,z))return [x,z]; }
  return p;
 }
 /* opt.ring keeps every candidate inside a town ring; opt.sides narrows which offsets from the
    approach line are tried; opt.strict answers null instead of settling, so a caller can try a
    stricter rule first and a looser one after it. */
 function findSpot(c,x,z,rotY,skip,target,minT,opt){
  opt=opt||{};
  const bx=Math.sin(rotY), bz=Math.cos(rotY), ax=Math.cos(rotY), az=-Math.sin(rotY);
  /* Where she is meant to be riding TO. The jumping start line is drawn ten metres back from its
     fence and a test's is seven back from A, so the caller says which rather than this guessing. */
  const tx=target?target[0]:x+bx*10, tz=target?target[1]:z+bz*10;
  /* Negative setbacks come last and stand the rider CLOSER than the ideal. Inside a railed arena
     there is often nowhere further back to go, and a start line six metres out that she can ride
     from beats a textbook one she cannot. The odd metres are there for the rings: a town ring
     leaves six metres behind A and a test must not be handed five for want of a step size. */
  const BACKS=opt.backs||[0,2,4,6,8,10,12,-1,-2,-3,-4,-5,-6];
  const SIDES=opt.sides||[0,-1.5,1.5,-3,3,-4.5,4.5,-6,6], R=opt.ring||null, near=opt.fenceRails?rotY:null;
  const usable=(px,pz)=>!(minT>0&&Math.hypot(px-tx,pz-tz)+1e-6<minT)&&inRing(R,px,pz)
   &&(!opt.rearFootprint||inRing(R,px-bx*opt.rearFootprint,pz-bz*opt.rearFootprint));
  for(const side of SIDES)for(const back of BACKS){
   const px=x-bx*back+ax*side, pz=z-bz*back+az*side;
   if(!usable(px,pz))continue;
   if(standable(c,px,pz,skip,near)&&clearRun(c,px,pz,tx,tz,skip))return [px,pz];
  }
  if(opt.strict)return null;
  /* Nothing had both. Take standable-and-reachable off the table and settle for reachable: being
     able to start the round matters more than the ground being pretty. */
  for(const side of SIDES.slice(0,5))for(const back of BACKS){
   const px=x-bx*back+ax*side, pz=z-bz*back+az*side;
   if(!usable(px,pz))continue;
   if(clearRun(c,px,pz,tx,tz,skip))return [px,pz];
  }
  return intoRing(R,[x,z],[tx,tz]);
 }
 /* The three guards the race start has always carried are all still right: a rider who is already
    at the line does not want to be shuffled two metres sideways, a rider in the air is flying on
    purpose, and a passenger on the balloon or the ferry is not the one steering. That last one
    only half worked — the vehicle lives on world.js's own package state and nothing has ever set
    player.veh — so ask G.worldPkg as well, and keep the old field for whoever starts writing it. */
 function aboard(){ try{ return !!(player.veh||(G.worldPkg&&G.worldPkg.veh)); }catch(e){ return !!player.veh; } }
 /* A silent teleport is a glitch; the same teleport with a line of text is a feature. Say where
    she has been taken and what is in front of her, and only when she has actually been moved. */
 function lineUp(c,x,z,rotY,ahead,small,tgt,front,force=false){
  /* Being near the line is not the same as being ON it: 'already lined up' has to mean pointing
     down the approach as well as standing beside it. Distance alone is what let the seasonal
     trial begin with the rider sitting in the ranch yard — five metres off the approach, turned
     a hundred and sixty degrees away from element one, the first fence literally behind her and
     the start box standing over there without her — because the yard falls inside the twelve
     metre courtesy. That courtesy is for a rider who has walked up to the line herself, and a
     rider who has walked up to the line is facing down it. */
  const askew=Math.abs(wrapA(player.heading-rotY))>0.35;
  /* ...and it has to mean standing BEHIND the first obstacle. A restart is the case: the last round
     was given up a stride after gate one rang, so the rider is two metres short of it, facing down
     the line, well inside the courtesy — and a gate rings at 4.6 m, so the new round counted gate one
     the frame it began. She is left where she is only with `front` metres or more still to ride to
     it (six for a gate or a fence, just clear of that ring); closer, level with it, or past it, she
     is put back on the line. */
  let short=false;
  if(tgt){ const al=(player.pos.x-tgt[0])*Math.sin(rotY)+(player.pos.z-tgt[1])*Math.cos(rotY); short=al>-(front||0); }
  const moved=(force||Math.hypot(player.pos.x-x,player.pos.z-z)>12||askew||short)&&!player.flying&&!aboard();
  if(moved){
   player.pos.set(x,0,z); player.y=0; player.vy=0; player.speed=0; player.heading=rotY;
   try{ if(W.pushOut)W.pushOut(player,0.7); }catch(e){}    // world.js's own push-out, for anything the search missed
   x=player.pos.x; z=player.pos.z;
   toast('🏁 Lined up at '+(c.ev.town||'the arena')+' — '+ahead);
  }
  let y=0; try{y=+W.groundH(x,z).toFixed(2);}catch(e){}
  CUR.start={x:+x.toFixed(2),z:+z.toFixed(2),y,heading:+rotY.toFixed(3),moved};
  return showBox(x,z,rotY,small);
 }
 const AHEAD={race:'the first gate is ahead.',xc:'the first obstacle is ahead.',
  gauntlet:'the first element is ahead.',jump:'the first fence is ahead.'};
 /* How much ground she gets in front of the first obstacle. The search used to be allowed to step
    in to four metres from fence one whenever the scenery crowded the ideal spot — barely a stride,
    and in first person the fence and the whole guide line were below the bottom of the screen. A
    fence now keeps eight metres, a gate six (it rings at 4.6, so anything closer is a gate taken
    before the first stride). The tiers run from best to least bad: dead on the approach with the
    full run; then, only in a town ring, dead on the approach with the longest run the course
    leaves (see fenceClear: from nine fences up, fence one sits so near both the rail and the last
    fence that eight metres square behind it is outside the ring or on top of fence twelve, and
    square and centred inside the rail beats eight metres through it); then a little to one side
    with the full run; then anywhere with six and a half, then five; and only then the old search. */
 const RING_BACKS=[0,-0.5,-1,-1.5,-2,-2.5,-3,-3.5,-4,-4.5,-5,-5.5];
 function marshal(c,index=0,resuming=false){
  const j=c.jumps&&c.jumps[index]; if(!j)return resuming?false:null;
  const R=ringOf(c), run=j.kind==='gate'?6:8, T=[j.x,j.z];
  const fit=resuming?{rearFootprint:1.4}:{};
  const x0=j.x-Math.sin(j.rotY)*10, z0=j.z-Math.cos(j.rotY)*10;
  const at=findSpot(c,x0,z0,j.rotY,j,T,run,{...fit,ring:R,sides:[0],strict:true})
   ||(R&&run>6?findSpot(c,x0,z0,j.rotY,j,T,4.5,{...fit,ring:R,sides:[0],backs:RING_BACKS,fenceRails:true,strict:true}):null)
   ||findSpot(c,x0,z0,j.rotY,j,T,run,{...fit,ring:R,sides:[-0.75,0.75,-1.5,1.5,-3,3,-4.5,4.5,-6,6],strict:true})
   ||findSpot(c,x0,z0,j.rotY,j,T,6.5,{...fit,ring:R,strict:true})
   ||findSpot(c,x0,z0,j.rotY,j,T,5,{...fit,ring:R,strict:true})
   ||findSpot(c,x0,z0,j.rotY,j,T,resuming&&j.kind==='gate'?4.8:4,{...fit,ring:R,strict:resuming});
  if(!at||!at.every(Number.isFinite))return resuming?false:null;
  /* Six metres to ride is the rule, but never more than the line itself leaves: the ring tiers
     put some start lines five metres from fence one (Hollowpeak's twelve-fence round is one), and
     asking for six there moved her off the very spot she was standing on at every restart, with
     her speed zeroed and the same 'Lined up' line again. Half a metre inside the spot's own run, and
     for a gate never inside the 4.6 m it rings at. */
  const alS=-((at[0]-T[0])*Math.sin(j.rotY)+(at[1]-T[1])*Math.cos(j.rotY));
  if(resuming&&(alS+1e-6<4||!clearRun(c,at[0],at[1],...T,j)))return false;
  const box=lineUp(c,at[0],at[1],j.rotY,resuming?'resume at '+(j.kind==='gate'?'gate ':'obstacle ')+(index+1)+'.':AHEAD[discOf(c.ev).k]||AHEAD.jump,!!R,T,Math.max(j.kind==='gate'?4.7:0,Math.min(6,alS-0.5)),resuming);
  if(resuming){
   const gap=Math.hypot(player.pos.x-j.x,player.pos.z-j.z);
   const approach=(player.pos.x-j.x)*Math.sin(j.rotY)+(player.pos.z-j.z)*Math.cos(j.rotY);
   return Number.isFinite(gap)&&gap+1e-6>=(j.kind==='gate'?4.8:4)&&approach<=-4+1e-6&&inRing(R,player.pos.x,player.pos.z)
    &&inRing(R,player.pos.x-Math.sin(j.rotY)*1.4,player.pos.z-Math.cos(j.rotY)*1.4)&&clearRun(c,player.pos.x,player.pos.z,...T,j);
  }
  return box;
 }
 /* A test has no first obstacle to line up behind — it has a letter. Every test in the game opens
    'enter at A', the judge sits at C, and the centre line between them is the direction the horse
    faces. tickDressage closes a figure the moment the rider is inside 3.5 m of its letter, so
    standing her ON A would hand her the opening figure for nothing; she is put two horse-lengths
    outside the short side instead and walks in, which is the movement that figure is asking for.
    The letters are read live rather than from ARENA_HOME because shiftArena has already carried
    them to the town on the card, and a Cottonwood test is ridden at Cottonwood. */
 function marshalTest(c,show){
  const AL=G.course.ARENA_LETTERS, A=AL&&AL.A, C=AL&&AL.C; if(!A||!C)return null;
  const dx=C[0]-A[0], dz=C[1]-A[1], d=Math.hypot(dx,dz)||1, rotY=Math.atan2(dx/d,dz/d);
  /* 2.5 m: enough that she is never marshalled onto the letter itself, with the arrow bobbing at
     her feet and nothing to ride. It deliberately does NOT try to clear the 3.5 m a figure closes
     at — tickDressage now wants a metre and a half of travel before it will close one, so no
     distance hands her the opening figure, and a player can park on A herself anyway. Holding out
     for 4.5 here cost more than it bought: the ranch's own arena has barely four metres between
     its short-side rail and A, so the search had to step off the centre line to obey, and the
     centre line is the thing a test is ridden down. */
  /* In a town ring she starts inside the rail, like she does at home where the fence walls already
     keep her in: the town letters leave six metres of ring behind A for exactly this. */
  const R=ringOf(c);
  const at=findSpot(c,A[0]-dx/d*7,A[1]-dz/d*7,rotY,null,[A[0],A[1]],2.5,{ring:R});
  /* A is the target too: a rider already through it and into the arena has to be walked back out,
     but anywhere on the centre line short of it is fine, since a figure wants travel to close */
  return lineUp(c,at[0],at[1],rotY,show?'walk in at A — the judge is waiting at C.'
                                       :'walk in at A and ride the centre line to C.',!!R,[A[0],A[1]],0);
 }

 /* ================================================================= pace-setters ========== */
 /* A race with nobody in it is not a race. PvP needs a club, a connection and a human awake at
    the same moment, so a solo rider has always ridden an empty track with a HUD that read P1/1.
    These are pace-setters, not people: the valley's own ranches, riding the same loop at a pace
    drawn from the same deterministic hash the weekly board already uses for their times, labelled
    as what they are. Beating one is worth the placing and nothing else — a ghost can never be a
    PvP win, because c.pvp stays false and no racing point is minted here. */
 /* Each coat has the breed whose own painted model wears it, so a pace-setter is the same horse on
    screen that the valley rides everywhere else rather than the procedural stand-in, which beside
    the rigged mounts read as an untextured llama. The colours stay for the stand-in's first moment
    while the model loads, and for a breed whose model does not come. */
 const GHOST_COATS=[['#6b4a2f','#3a2a1c','bay'],['#b5895a','#4a3524','chestnut'],['#8a8f96','#2e3238','grey'],['#d6c4a1','#7a6248','haflinger'],['#4a3a2e','#241a12','black']];
 const GH={list:[],cum:[],len:0,laps:1,on:false,run:0,fin:0,dir:[0,1],lat:[1,0],g0:[0,0]};
 /* Where the field stands for the countdown. They were built and never placed, so for the whole
    count they stood at the world origin, in the middle of the ranch's own arena with their name
    tags stacked, and at GO jumped to gate one, fourteen to seventeen metres up the track from a
    rider still sitting on the line. They stand on her line now, square to gate one like she is,
    in lanes either side of the start box (its posts are 3.1 m out, so the first lane is a clear
    horse-width past them), and a lane that is wet, on a wall or in a tree is passed over for the
    next one out. `s` is metres of track from gate one, so the whole field starts on the same
    negative number she does and the run-in is the same ten metres for everybody. */
 const LANES=[4.4,-4.4,6.6,-6.6,8.8,-8.8,11,-11,13.2,-13.2];
 function laneFree(x,z){
  if(wet(x,z)||onWall(x,z,1.0))return false;
  try{ for(const col of (W.colliders||[]))if(Math.hypot(x-col.x,z-col.z)<col.r+0.9)return false; }catch(e){}
  return true;
 }
 /* `skip` hands out the lanes after the first few, for a second field (events2-ladder's rivals) that
    has to stand beside this one rather than inside it */
 function startLanes(c,n,skip){
  skip=skip|0; if(skip)return startLanes(c,n+skip).slice(skip);
  const j=c.jumps&&c.jumps[0]; if(!j)return [];
  const dx=Math.sin(j.rotY), dz=Math.cos(j.rotY), ax=Math.cos(j.rotY), az=-Math.sin(j.rotY);
  const st=CUR.start||{x:j.x-dx*10,z:j.z-dz*10};
  const al=(st.x-j.x)*dx+(st.z-j.z)*dz, lat0=(st.x-j.x)*ax+(st.z-j.z)*az;
  /* A rider who walked up to the line herself is left where she stands (lineUp's twelve-metre
     courtesy), which can be well behind the box: the field stood on the box's line and started
     the race ahead of her. When she was not moved, the field is level with whichever of her and
     the box is further back, and a lane that would put a horse on the spot she is standing on is
     passed over. */
  const pa=(player.pos.x-j.x)*dx+(player.pos.z-j.z)*dz, pl=(player.pos.x-j.x)*ax+(player.pos.z-j.z)*az;
  const s0=st.moved===false?Math.min(-3,al,pa):Math.min(-3,al), out=[], used=new Set();
  const hers=off=>Math.abs(pa-s0)<3&&Math.abs(lat0+off-pl)<2.4;
  const give=off=>{ used.add(off); out.push({s0,lat:lat0+off,x:j.x+dx*s0+ax*(lat0+off),z:j.z+dz*s0+az*(lat0+off),h:j.rotY}); };
  for(const off of LANES){
   if(out.length>=n)break;
   if(!hers(off)&&laneFree(j.x+dx*s0+ax*(lat0+off),j.z+dz*s0+az*(lat0+off)))give(off);
  }
  /* crowded on both sides: stand them in the nearest lanes nobody has been given yet rather than
     at the origin, and never two in one lane (it used to start again from the first lane, so a
     crowded start stood two pace-setters inside each other) */
  const MORE=LANES.concat([15.4,-15.4,17.6,-17.6,19.8,-19.8,22,-22]);
  for(const off of MORE){ if(out.length>=n)break; if(!used.has(off)&&!hers(off))give(off); }
  for(const off of MORE){ if(out.length>=n)break; if(!used.has(off))give(off); }
  return out;
 }
 function ghostPace(c,len,nm,str,k){
  const wk=G.time.weekKey(), par=c.par||len/7.2;
  const f=1.0+0.55*hash('gs'+c.ev.id+wk+nm+k);                 // 1.00–1.55 of par before the ranch's own form
  return len/(par*f/Math.max(0.9,Math.min(1.25,str||1)));      // metres a second, held all the way round
 }
 function buildGhosts(c){
  GH.list=[]; GH.on=false;
  const recovery=G.ladder?.resumeContext?.(c),savedGhosts=recovery?.discipline?.ghosts;
  if(recovery?.pvp)return; // A disconnected club race cannot recreate its live opponents.
  if(recovery?.version===2&&Array.isArray(savedGhosts)&&!savedGhosts.length)return;
  if(!G.horse.makeHorse||((c.pvp||c.friendly)&&!c.mix)||c.ev?.rush)return;   // with friends the free places are filled (race-together.js), a friend who only rides about nearby is no field
  let pts=(T.RACE_ROUTES[c.ev.route]||[]).map(p=>p.slice()); if(pts.length<3)return;
  if(c.ev.rev)pts=pts.reverse();
  GH.cum=[0]; GH.len=0;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];GH.len+=Math.hypot(b[0]-a[0],b[1]-a[1]);GH.cum.push(GH.len);}
  GH.pts=pts; GH.laps=(c.ce&&c.ce.laps)||1;
  /* The finish is where hers is, the last gate of the last lap, not gate one again: the field used to
     ride the closing leg as well, a whole extra leg the rider never has to. */
  GH.fin=(GH.laps-1)*GH.len+GH.cum[pts.length-1];
  const j=c.jumps&&c.jumps[0]||{x:pts[0][0],z:pts[0][1],rotY:Math.atan2(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1])};
  GH.g0=[j.x,j.z]; GH.dir=[Math.sin(j.rotY),Math.cos(j.rotY)]; GH.lat=[Math.cos(j.rotY),-Math.sin(j.rotY)]; GH.rot0=j.rotY;
  const wk=G.time.weekKey(), pool=(T.NEIGHBOURS||[]).slice();
  /* This is the race's one field: events2-ladder keeps its standings, pick-ups and result card on
     these same horses rather than building a second field of its own, so it is the ladder's size
     (three, four on Elite) whenever the ladder is installed. */
  const FN=G.ladder&&G.ladder.FIELD_N, dk=(c.ce&&c.ce.diff&&c.ce.diff.k)||'open';
  const n=Math.min(pool.length,c.mix?c.mix.names.length:savedGhosts?.length||((FN&&FN[dk])||2+Math.floor(hash('gn'+c.ev.id+wk)*3)));
  const lanes=startLanes(c,n); GH.run=lanes.length?-lanes[0].s0:10;
  for(let k=0;k<n;k++){
   const savedPick=c.mix?pool.findIndex(row=>row[0]===c.mix.names[k]):savedGhosts?.[k]?pool.findIndex(row=>row[0]===savedGhosts[k].nm):-1;
   const pick=savedPick>=0?savedPick:Math.floor(hash('gp'+c.ev.id+wk+k)*pool.length)%pool.length;
   const row=pool.splice(pick,1)[0]; if(!row)break;
   const nm=row[0], str=row[1]||1, who=G.raceRiders?.who(nm), col=who?[who.body,who.mane,who.breed]:GHOST_COATS[Math.floor(hash('gc'+nm)*GHOST_COATS.length)%GHOST_COATS.length];
   let parts=null; try{parts=G.horse.makeHorse({colors:{body:col[0],mane:col[1]},seed:Math.floor(hash('gd'+nm)*9),...(who&&{tack:'#5a3a24',bridle:true})});}catch(e){parts=null;}
   if(!parts||!parts.group)continue;
   const sp=G.nameSprite(who?G.raceRiders.tag(nm):nm);   /* the name alone, big enough to read: the call already says who they are */ sp.position.y=who?3.05:2.9; sp.scale.set(2.3,0.36,1); parts.group.add(sp);   // four metres off the rider now: at the old size a tag filled a quarter of the screen
   /* the plain stand-in body stays out of sight while the painted one is on its way; only a model that does not come lets it be seen */
   const plain=[]; parts.group.traverse?.(o=>{if(o.isMesh&&o.visible){o.visible=false;plain.push(o);}});
   G.scene.add(parts.group);
   const ln=lanes[GH.list.length]||{s0:-GH.run,lat:4.4};
   const g={nm,who,parts,col,plain,wait:0,s:ln.s0,lat:ln.lat,v:G.raceRiders?.pace(c,GH,k,hash('gl'+(c.mix?c.mix.seed:c.ev.id+wk)+nm))||ghostPace(c,GH.len,nm,str,k),phase:hash('gf'+nm)*6,done:false,rt:0,cool:0,coolTo:5+3.5*GH.list.length,slowT:0,ft:null};
   GH.list.push(g); placeGhost(g,0,0,0);
  }
  GH.on=GH.list.length>0;
  G.raceRiders?.lineUp(GH,c,{loop:loopAt,place:placeGhost});
  if(c.mix)G.raceTogether?.hold(GH,c,{free:laneFree,place:placeGhost});
 }
 /* A race with friends: they have come and stand in their lanes, so fewer places are free. The rest of the field takes the lanes that are left. */
 function refield(c,n,skip){
  const gone=GH.list.splice(Math.max(0,n)); for(const g of gone)putAway(g); GH.on=GH.list.length>0;
  const lanes=startLanes(c,GH.list.length,skip); GH.list.forEach((g,i)=>{ if(lanes[i])g.lat=lanes[i].lat; g.s+=g.up||0; });
  if(GH.on)G.raceRiders?.lineUp(GH,c,{loop:loopAt,place:placeGhost});
  for(const g of GH.list)g.s-=g.up||0;                       // they are still on their way up to the line
 }
 /* The names that will stand on the line of this race this week, before anybody has entered it. */
 function fieldNames(ev,di){
  if(!ev?.race||ev.gauntlet||ev.friendly||ev.rush||ev.xc)return [];
  const wk=G.time.weekKey(),pool=(T.NEIGHBOURS||[]).slice(),out=[],n=G.ladder?.FIELD_N?.[['novice','open','elite'][di]]||3;
  for(let k=0;k<n&&pool.length;k++)out.push(pool.splice(Math.floor(hash('gp'+ev.id+wk+k)*pool.length)%pool.length,1)[0][0]);
  return out;
 }
 /* On the loop: s metres of track from gate one, wrapped by the loop's length. */
 function loopAt(s){
  const pts=GH.pts, cum=GH.cum, L=GH.len; s=((s%L)+L)%L;
  let i=0; while(i<cum.length-2&&cum[i+1]<s)i++;
  const a=pts[i], b=pts[(i+1)%pts.length], seg=Math.max(0.001,cum[i+1]-cum[i]), f=(s-cum[i])/seg;
  return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[0]-a[0],b[1]-a[1])];
 }
 /* Before gate one (s<0) a pace-setter rides the run-in, straight down gate one's approach, drifting
    in from her lane to pass the gate a little to her own side of the middle, inside its posts, so a
    field that reaches it together goes through side by side rather than inside one another. She is
    on the loop's own line again twelve metres later, by which time the paces have spread them. */
 function ghostAt(s,lat){
  const gl=Math.sign(lat)*Math.min(2,Math.abs(lat)*0.22), run=Math.max(1,GH.run);
  if(s<0){
   const f=Math.min(1,-s/run), l=gl+(lat-gl)*f, dl=-(lat-gl)/run;
   return [GH.g0[0]+GH.dir[0]*s+GH.lat[0]*l, GH.g0[1]+GH.dir[1]*s+GH.lat[1]*l,
    Math.atan2(GH.dir[0]+GH.lat[0]*dl, GH.dir[1]+GH.lat[1]*dl)];
  }
  const p=loopAt(s), k=gl*Math.max(0,1-s/12);
  return [p[0]+Math.cos(p[2])*k, p[1]-Math.sin(p[2])*k, p[2]];
 }
 function placeGhost(g,sp,dt,t){
  const [x,z,rot]=G.raceRiders?.where(g,dt)||ghostAt(g.s+g.cool,g.lat);
  let y=0; try{y=W.groundH(x,z);}catch(e){}
  g.parts.group.position.set(x,y,z); g.parts.group.rotation.y=rot;
  /* the painted model, as the filly and every horse in the valley wear it: dressWithRig does nothing
     until the model is in, and nothing once it has been fitted */
  try{ if(!g.rig&&G.horse.dressWithRig)G.horse.dressWithRig(g,g.parts,{body:g.col[0],mane:g.col[1]},{breed:g.col[2],seed:Math.floor(hash('gd'+g.nm)*9),...G.raceRiders?.dress(g)}); }catch(e){}
  if(!dt)return;
  if(g.rig)g.plain=null; else if(g.plain&&(g.wait+=dt)>7){for(const o of g.plain)o.visible=true;g.plain=null;}
  const RS=G.ranchSys, A=G.anim||RS;
  try{
   if(g.rig&&A&&A.tickRig){A.tickRig(g,sp||(g.who?.001:0),dt,t,0);G.raceRiders?.sit(g,sp,dt,t);}   // a horse with somebody on it does not go to sleep on the line
   else if(RS&&RS.animateHorse){ g.phase+=dt*(sp<0.2?0.9:sp<3?1.6:7.5); RS.animateHorse(g.parts,g.phase,sp<0.2?0.05:sp<3?0.25:0.9,(RS.GAITS||{})[sp<3?'walk':'gallop'],true,t,sp<0.2?1:0); }
  }catch(e){}
 }
 function tickGhosts(c,dt,t){
  if(!GH.on)return;
  const RR=G.raceRiders,mine=RR&&c.started?playerArc(c):null;
  for(const g of GH.list){
   let sp=0;
   if(c.started&&!g.done){
    /* from a standstill on the line, into her stride over the first second, like a horse and not a
       counter being switched on */
    g.rt+=dt; sp=(RR?RR.speed(g,mine):g.v)*Math.min(1,g.rt/1.0);
    /* the ladder's mud slick and hay bale land on the riders behind her: a horse wading through
       either goes at a bit under half pace until she is clear of it */
    if(g.slowT>0){ sp*=0.45; g.slowT=Math.max(0,g.slowT-dt); }
    g.s+=sp*dt;
    if(g.s>=GH.fin){g.s=GH.fin;g.done=true;g.ft=+(c.t||0).toFixed(2);}   // her time over the line, for the result card
   }else if(!c.started&&g.up>0)sp=G.raceTogether?.rideUp(g,c,dt)||0;   // still on the way to the line, behind you
   else if(g.done&&g.cool<g.coolTo){ sp=RR?RR.coolDown(g):1.5; g.cool=Math.min(g.coolTo,g.cool+sp*dt); }   // walks on through the finish to her own spot, not left standing in its ring or in another horse
   placeGhost(g,sp,dt,t);
  }
  RR?.watch(c,mine);
 }
 function clearGhosts(){
  if(G.raceRiders?.leave(GH.list)){GH.list=[];GH.on=false;return;}   // she is through: they ride on for a moment (race-riders.js puts them away)
  for(const g of GH.list)putAway(g);
  GH.list=[]; GH.on=false;
  G.raceRiders?.over();
 }
 function putAway(g){
  G.raceRiders?.away?.(g);
  try{ if(g.rig&&G.ranchSys&&G.ranchSys.disposeHorseEnt)G.ranchSys.disposeHorseEnt(g); else G.scene.remove(g.parts.group); }catch(e){try{G.scene.remove(g.parts.group);}catch(e2){}}
 }
 /* where the rider is round the loop, so the placing is the same arithmetic for everyone. On the
    run-in that is how far short of gate one she is along its approach, a negative number like the
    field's, so a rider still sitting on the line is level with a field still standing on it and
    behind one that has gone. */
 function playerArc(c){
  const j=c.jumps[c.idx]; if(!j||!GH.cum.length)return 0;
  const lap=((c.ce&&c.ce.lap)||1)-1;
  if(lap===0&&c.idx===0)return Math.max(-GH.run-20,(player.pos.x-j.x)*GH.dir[0]+(player.pos.z-j.z)*GH.dir[1]);
  const rem=Math.hypot(player.pos.x-j.x,player.pos.z-j.z);
  return Math.max(0,lap*GH.len+(GH.cum[Math.min(c.idx,GH.cum.length-1)]||0)-rem,G.raceCuts?.arc(c,player.pos,GH)||0);
 }
 function ghostPlace(c){
  if(!GH.on)return null;
  if(c.mix&&G.events?.PVP?.place)return {place:G.events.PVP.place,field:G.events.PVP.field+1};   // friends ride along: the board counts them too
  const me=playerArc(c); let ahead=0;
  for(const g of GH.list)if(g.s>me+0.5)ahead++;               // half a metre: level on the line is level
  return {place:ahead+1,field:GH.list.length+1};
 }

 /* ================================================================= styles + HUD chips ==== */
 const style=document.createElement('style');
 /* The caption was centred at 36% of the height plus 62 px, which is the rider's head and gate one's
    ring behind it: on a phone it wrapped to four lines and hid the gate for the whole count, and the
    numeral stood straight on top of it. It lives in the top band now, a dark strip hung under the
    course readout (the frame hook below measures where that readout actually is, since packages
    move it), so the whole call sits in the sky over the course rather than across it. It fades out
    on GO! instead of blinking off. The top here is only the fallback for a frame with no readout to
    hang it from.
    The numeral used to hang under the caption at 110 px, and with the riding camera raised gate one
    stands higher on the screen: the top of the number sat on the top-left of the gold ring and on the
    arrow bobbing over it. It is drawn at 68 px now, level with the caption and just to the left of it,
    where there is nothing but sky; a caption pushed too far left to leave room (a narrow window) puts
    it back under the caption. The caption is one line for the same reason.
    A phone held upright has no sky under the readout at all: the one-line caption hung there lay
    across the top of gate one's ring, its number sign and the arrow. There the call goes up into the
    empty sky right of the map, above the readout, and carries the count itself in gold at its head;
    the big numeral is not drawn. A phone on its side is shorter still — the readout is already down
    at the rider's shoulders — so a short screen gets the count in the caption too, one line in the
    strip of sky across the very top, between the map and the right edge. */
 style.textContent='#ev2Call{position:fixed;top:calc(106px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:8;display:none;'
  +'box-sizing:border-box;max-width:min(680px,calc(100vw - 24px));padding:5px 16px;border-radius:14px;background:rgba(34,24,12,.6);border:1px solid rgba(255,248,234,.16);'
  +'font-family:var(--display,inherit);font-size:14px;font-weight:700;color:#fff8ea;text-shadow:0 1px 3px rgba(0,0,0,.45);text-align:center;pointer-events:none;line-height:1.35;opacity:1;transition:opacity .45s ease}'
  +'#ev2Call.on{display:block}#ev2Call.go,#ev2Call.fade{opacity:0}'
  +'#ev2Call .ev2c1,#ev2Call .ev2c2{display:inline}#ev2Call .ev2c2{font-size:12px;font-weight:600;color:#f1e6cf}#ev2Call .ev2c2::before{content:" · "}#ev2Call .ev2nm,#ev2Call .ev2n{display:none}'
  +'body.ev2Count #countdown{top:var(--ev2cdm,36%)!important;left:auto!important;right:var(--ev2cdr,50%)!important;transform:translate(0,-50%)!important;font-size:68px!important;line-height:1!important}'
  +'body.ev2Count.ev2cdU #countdown{top:var(--ev2cd,36%)!important;left:50%!important;right:auto!important;transform:translate(-50%,0)!important}'
  +'@media(max-width:720px){#ev2Call{top:calc(22px + env(safe-area-inset-top));left:var(--ev2mapR,calc(164px + env(safe-area-inset-left)));right:calc(8px + env(safe-area-inset-right));transform:none;max-width:none;'
  +'text-align:left;font-size:12.5px;line-height:1.3;padding:6px 10px;border-radius:14px}'
  +'#ev2Call .ev2c2{font-size:12.5px;white-space:nowrap}#ev2Call .ev2names,#ev2Call .ev2ic{display:none}'   // two lines in a narrow strip: no icons, and '3 pace-setters' never split
  +'#ev2Call.go{opacity:1}#ev2Call.fade{opacity:0}'   // the phone's GO! is in the caption, so it stays up for it
  +'#ev2Call .ev2n:not(:empty){display:block;float:left;min-width:1em;margin:0 8px 0 0;font-size:28px;line-height:1.15;color:#ffd166;text-align:center}'
  +'body.ev2Count #countdown{display:none!important}}'
  +'@media(max-height:500px){#ev2Call{top:calc(12px + env(safe-area-inset-top));left:50%;right:auto;transform:translateX(-50%);max-width:calc(100vw - 2 * var(--ev2mapR,200px));'
  +'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;font-size:12.5px;line-height:1.35;padding:4px 12px;border-radius:999px}'
  +'#ev2Call .ev2c2{font-size:12.5px}#ev2Call .ev2names{display:none}'
  +'#ev2Call.go{opacity:1}#ev2Call.fade{opacity:0}'
  +'#ev2Call .ev2n:not(:empty){display:inline-block;float:none;min-width:1.2em;margin:0 8px 0 0;font-size:19px;line-height:1;color:#ffd166;vertical-align:-2px}'
  +'body.ev2Count #countdown{display:none!important}}'
  +'.ev2card{width:100%;font-size:11px;color:#6b5a45;line-height:1.5}.ev2card b{color:#3d2f22}'
  +'.ev2chip{display:inline-block;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:#f0e7d6;color:#6b5a45;margin-right:5px}'
  +'.ev2chip.jump{background:#dde9f7;color:#24506e}.ev2chip.xc{background:#e2efdc;color:#3f5f2c}.ev2chip.race{background:#ffe9c4;color:#8a6413}'
  +'.ev2chip.dressage{background:#efe2f7;color:#5c3f7a}.ev2chip.show{background:#fde8ee;color:#8a3f5a}.ev2chip.gauntlet{background:#e7e2d6;color:#6b5a45}'
  +'.ev2grid{display:flex;gap:5px;flex-wrap:wrap;width:100%;margin-top:3px}'
  +'.ev2grid button{font-size:11px;padding:4px 9px}.ev2grid button.on{background:#3f8f4c;color:#fff8ea}'
  +'.evrow.ev2hide{display:none!important}'
  +'.ev2sheet{width:100%;font-size:12px;line-height:1.6;color:#4a3526}'
  +'.ev2sheet .r{display:flex;gap:8px;align-items:center;border-bottom:1px dashed #e6d6b8;padding:3px 0}'
  +'.ev2sheet .r b{flex:1}.ev2sheet .v{font-variant-numeric:tabular-nums;font-weight:800}'
  /* The judge's card is written in dark ink for a cream card, and the menu frame draws a panel as
     a see-through veil over the moving arena: the rows were brown at 12px on a dimmed meadow and
     could not be read. A sheet that sits straight in a panel body is its own cream card now, so
     it reads the same whatever frame it is shown in. */
  +'.mk-panel-body>.ev2sheet,#ev2SheetPanel .ev2sheet,#ev2ResultPanel .ev2sheet{box-sizing:border-box;background:linear-gradient(180deg,#f7f0de,#ece0c3)!important;'
  +'border:1.5px solid #d6c298!important;border-radius:10px!important;box-shadow:0 3px 8px rgba(0,0,0,.28)!important;padding:6px 12px!important;color:#3b2a17!important;font-size:13px}'
  +'#ev2SheetPanel .ev2sheet .r b,#ev2ResultPanel .ev2sheet .r b,.mk-panel-body>.ev2sheet .r b{color:#3b2a17!important}'
  +'#ev2SheetPanel .ev2sheet .r,.mk-panel-body>.ev2sheet .r{border-bottom-color:#d9c79f}'
  +'#ev2SheetPanel .ev2sheet .v,.mk-panel-body>.ev2sheet .v{color:#2a1d10!important}'
  +'#ev2SheetPanel .ev2sheet .ev2raise{font-size:12px;color:#5e4e3c!important;margin:-2px 0 4px 22px}'
  +'#ev2SheetPanel .ev2sheet .ev2w{flex:none;font-size:11px;color:#5e4e3c!important}'
  +'#ev2SheetPanel .ev2ready{box-sizing:border-box;display:flex;gap:10px;flex-wrap:wrap;align-items:center;width:100%;background:rgba(22,20,44,.82);border-radius:8px;padding:8px 12px}'
  +'#ev2SheetPanel .ev2ready>span{flex:1;min-width:180px;font-size:12px;line-height:1.45;color:#f1ecff!important}'
  /* the countdown numeral is drawn straight through a full-screen card; while the class waits on
     the card there is nothing to count, so it is not drawn */
  +'body.ev2Reading #countdown{display:none!important}';
 document.head.appendChild(style);
 const callEl=document.createElement('div'); callEl.id='ev2Call'; document.body.appendChild(callEl);

 /* ================================================================= per-course state ====== */
 const CUR={c:null,disc:null,fx:[],fenceFaults:0,refuseAt:{},lastRef:0,lastGrades:0,elim:false,
  xcTime:0,xcJump:0,gateSum:0,gateN:0,watch:null,hazHits:0,raceAcc:null,lastIdx:0,
  show:null,fig:-1,figQ:null,handling:0,turnout0:0,camT:0,goldBefore:false,hud:''};
 function resetCur(c){
  CUR.c=c||null; CUR.disc=c?discOf(c.ev).k:null; CUR.fx=[]; CUR.fenceFaults=0; CUR.refuseAt={}; CUR.lastRef=0; CUR.lastGrades=0;
  CUR.elim=false; CUR.xcTime=0; CUR.xcJump=0; CUR.gateSum=0; CUR.gateN=0; CUR.watch=null; CUR.hazHits=0; CUR.raceAcc=null;
  CUR.lastIdx=0; CUR.place=null; CUR.gold=false; CUR.rib=0; CUR.show=null; CUR.fig=-1; CUR.figQ=null; CUR.handling=0; CUR.turnout0=0; CUR.camT=0; CUR.hud=''; CUR.demoted=false; CUR.lifted=0; CUR.start=null;
 }
 const RESUME_JUDGING=['fenceFaults','lastRef','xcTime','xcJump','gateSum','gateN','hazHits'];
 const resumeNumber=(n,fallback=0)=>Number.isFinite(n)?Math.max(0,n):fallback;
 function snapshotResume(c){
  if(!c||CUR.c!==c||c.dressage)return null;
  const judging=Object.fromEntries(RESUME_JUDGING.map(k=>[k,CUR[k]||0]));
  judging.refuseAt={...CUR.refuseAt};judging.elim=!!CUR.elim;
  judging.watch=CUR.watch?{idx:c.jumps.indexOf(CUR.watch.j),min:CUR.watch.min}:null;
  return {judging,ghosts:GH.on?GH.list.map(g=>({nm:g.nm,s:g.s,v:g.v,lat:g.lat,rt:g.rt,
   slowT:g.slowT,done:!!g.done,ft:g.ft,cool:g.cool})):[]};
 }
 // Restore the scorekeeper separately from courseStart: rebuilding its furniture
 // or replaying old crossing hooks would price old grades a second time.
 function resumeCourse(c,saved){
  if(!c||CUR.c!==c||!c.ce||c.dressage||!c.jumps?.[c.idx])return false;
  if(!marshal(c,c.idx,true))return false;
  const S=c.ce,J=saved?.judging;
  if(J){
   for(const k of RESUME_JUDGING)CUR[k]=resumeNumber(J[k]);
   CUR.refuseAt=Object.fromEntries(Object.entries(J.refuseAt||{}).filter(([k,n])=>/^\d+:\d+$/.test(k)&&Number.isFinite(n)).map(([k,n])=>[k,Math.max(0,Math.floor(n))]));
   CUR.elim=!!J.elim;
   // The recovery line is ahead of an unfinished gate watch. Retain its measured
   // closest approach, rather than letting a teleport improve that old mark.
   if(J.watch&&Number.isInteger(J.watch.idx)&&c.jumps[J.watch.idx]?.kind==='gate'){
    CUR.gateSum+=Math.min(4.6,resumeNumber(J.watch.min,4.6));CUR.gateN++;
   }
  }else{
   // Old checkpoints kept grades but not per-obstacle judging or gate accuracy.
   // Recover the known faults; never replay all old refusals at the current fence.
   CUR.fenceFaults=(S.grades||[]).filter(g=>g==='fault').length*4+(S.refusals||0)*4;
   CUR.xcJump=(S.grades||[]).filter(g=>g==='fault').length*11+(S.refusals||0)*20;
  }
  CUR.lastGrades=S.grades.length;CUR.lastIdx=c.idx;CUR.watch=null;
  CUR.start={...CUR.start,idx:c.idx,resumed:true};
  S.legIdx=-1;S.lineWarned=false;S.lastGrade=S.grades.at(-1)||null;
  if(S.lineMesh)S.lineMesh.count=0;
  c.jumps.forEach((j,i)=>{j.prevSide=0;j.approached=false;j.refuseCd=0;if(j.ring)j.ring.material.color.set(i<c.idx?0x69db7c:0xffd166);});
  const ghosts=Array.isArray(saved?.ghosts)?saved.ghosts:[];
  for(const g of GH.list){
   const old=ghosts.find(r=>r.nm===g.nm);
   if(old&&Number.isFinite(old.s)){
    g.s=clamp(old.s,-GH.run-30,GH.fin);g.v=clamp(resumeNumber(old.v,g.v),.1,100);
    g.lat=Number.isFinite(old.lat)?clamp(old.lat,-30,30):g.lat;
    g.rt=resumeNumber(old.rt);g.slowT=resumeNumber(old.slowT);g.done=!!old.done;
    g.ft=Number.isFinite(old.ft)?old.ft:null;g.cool=resumeNumber(old.cool);
   }else{
    // Legacy saves have no rival positions. Recover their elapsed-time pace,
    // instead of leaving a whole field on the original start line behind us.
    g.rt=Math.max(0,c.t||0);g.s=clamp(-GH.run+g.v*Math.max(0,g.rt-.5),-GH.run,GH.fin);
    g.done=g.s>=GH.fin;g.ft=g.done?(GH.fin+GH.run)/Math.max(.1,g.v)+.5:null;
   }
   placeGhost(g,0,0,0);
  }
  player.speed=0;player.y=0;player.vy=0;
  if(player.mesh){player.mesh.position.set(player.pos.x,W.groundH(player.pos.x,player.pos.z),player.pos.z);player.mesh.rotation.y=player.heading;}
  G.riding?.releaseAll();G.followCam?.reset();caption(c);
  return true;
 }
 function addFx(g){ if(g)CUR.fx.push(g); }
 function clearFx(){ for(const g of CUR.fx)disposeGroup(g); CUR.fx=[]; }

 /* ================================================================= the arena travels ===== */
 /* tickDressage reads ARENA_LETTERS straight out of the inline table every frame, so the honest
    way to hold a class at Cottonwood is to move the letters — the table, the posts standing in
    the world, and the judge's idea of where X is, together — and put them back afterwards. */
 /* Two of the ranch arena's own letters stood in the scenery: K (-13,-11) was inside the corner of
    the timber barn's collider (r 4.4 round -16,-14) beside the hay, and M (17,13) was in Loon
    Lake at 0.4 m of water with swimming depth a metre further on. Both come a few metres in
    toward X. Only a letter still at its old spot is moved, so if the inline table is ever
    corrected at source this does nothing. */
 {const AL=G.course.ARENA_LETTERS||{};
  const nudge=(L,was,to)=>{const p=AL[L];if(p&&p[0]===was[0]&&p[1]===was[1]){p[0]=to[0];p[1]=to[1];}};
  nudge('K',[-13,-11],[-11,-8]); nudge('M',[17,13],[14,10]);}
 const ARENA_HOME={}; for(const L in (G.course.ARENA_LETTERS||{}))ARENA_HOME[L]=G.course.ARENA_LETTERS[L].slice();
 /* A town ring is not the ranch arena. The ranch arena is a 50 x 40 rectangle and its letters sit
    inside it; carried to town unchanged they stood six of nine outside the town's 20 x 15 rail
    ellipse (A and C at 1.07 of its radius, the corners at 1.10) with C inside the grandstand
    collider, and the tests rode through the rail three to thirteen times. So a town has its own
    layout, as offsets from the ring's centre, which is X: every letter at 0.74 of the rail's
    radius or less, E and B far enough in that a canter circle round them stays inside the rail,
    C three metres clear of the grandstand collider (more if the stand moves back), and six
    metres of ring behind A so the start line stands inside the rail as well. */
 const TOWN_LETTERS={A:[0,-7.5],K:[-11,-5.5],F:[11,-5.5],E:[-15,0],X:[0,0],B:[15,0],H:[-11,7.5],M:[11,7.5],C:[0,11]};
 let letterShift=null;
 function shiftArena(dx,dz){
  const AL=G.course.ARENA_LETTERS; if(!AL)return;
  for(const L in ARENA_HOME)AL[L]=[+(ARENA_HOME[L][0]+dx).toFixed(2),+(ARENA_HOME[L][1]+dz).toFixed(2)];
  letterShift=[dx,dz];
 }
 function townArena(at){
  const AL=G.course.ARENA_LETTERS; if(!AL)return;
  for(const L in ARENA_HOME){ const o=TOWN_LETTERS[L]; AL[L]=o?[+(at[0]+o[0]).toFixed(2),+(at[1]+o[1]).toFixed(2)]:ARENA_HOME[L].slice(); }
  const X=ARENA_HOME.X||[2,1]; letterShift=[+(at[0]-X[0]).toFixed(2),+(at[1]-X[1]).toFixed(2)];
 }
 function homeArena(){
  if(!letterShift)return; const AL=G.course.ARENA_LETTERS;
  for(const L in ARENA_HOME)AL[L]=ARENA_HOME[L].slice();
  letterShift=null;
 }
 function placeLetters(c){
  const AL=G.course.ARENA_LETTERS, keys=Object.keys(ARENA_HOME);
  if(!c.letters||c.letters.length!==keys.length)return;
  keys.forEach((L,i)=>{ const g=c.letters[i], p=AL[L]; if(!g||!p)return; g.position.set(p[0],W.groundH(p[0],p[1]),p[1]); });
 }

 /* ================================================================= difficulty on a test == */
 /* Difficulty used to move the purse and nothing else on the nine judged classes: the same six
    figures, the same holds, the same par, and 2.14x the money for the identical ride. */
 const DIFF_EXTRA={
  dressage:[{at:'B',gait:'canter',circle:true,text:'Elite: a second circle at B'},{at:'H',gait:'canter',fast:true,text:'Elite: lengthen down the long side to H'},{at:'E',gait:'trot',text:'Elite: collect back to a trot at E'}],
  show:[{at:'M',gait:'walk',text:'Elite: walk on to M for the second look'},{at:'C',gait:'halt',hold:3,text:'Elite: stand square at C for the judge'}],
 };
 function bendTest(c){
  const S=c.ce, d=(S&&S.diff)||DIFFS[DI_OPEN], k=d.k, show=!!(c.ev.kind==='show');
  c.ev2Diff=k;
  if(k==='novice'){
   for(const f of c.figs){ if(f.hold)f.hold=Math.max(1,f.hold-1); if(f.fast)f.fast=false; }
  }else if(k==='elite'){
   for(const f of c.figs){ if(f.hold)f.hold=f.hold+1; }
   const pool=DIFF_EXTRA[show?'show':'dressage'];
   const add=pool[Math.floor(hash('x'+c.ev.id)*pool.length)%pool.length];
   const at=Math.max(1,c.figs.length-1);
   c.figs.splice(at,0,Object.assign({good:0,total:0,sweep:0,lastAng:null,holdT:0,score:null},add));
  }
  /* finishDressage reads ev.par, not c.par, for its star equivalence, and ev.par is the card's
     number — so the level is felt in the marks themselves rather than by moving a shared field. */
 }

 /* ================================================================= courseStart =========== */
 G.on('courseStart',c=>{
  if(!c)return;
  clearFx(); clearGhosts(); homeArena(); hideBox(); resetCur(c); endRead();
  try{const sv=G.save.fresh()||{};CUR.goldBefore=!!(sv.ribbonGold||{})[c.ev.id];}catch(e){}
  const S=c.ce||null;
  /* ---- the judged classes ---- */
  if(c.dressage){
   const show=!!(c.show||c.ev.kind==='show');
   try{bendTest(c);}catch(e){console.error('ev2 bendTest',e);}
   if(c.ev.at){ townArena(c.ev.at); placeLetters(c); }
   /* after the arena has travelled, never before: A is wherever the letters have just been put */
   try{addFx(marshalTest(c,show));}catch(e){console.error('ev2 marshalTest',e);}
   if(show){
    CUR.show={still:0,fidget:0,square:0,crooked:0,rush:0,quiet:0};
    CUR.turnout0=c.turnout==null?0:c.turnout;
    CUR.camT=3.0;                                        // the inspection beat, before the first stride
    openJudgeSheet(c);
   }
   caption(c);
   return;
  }
  if(!S)return;                                          // a course nobody graded — leave it alone
  /* ---- the obstacles ---- */
  if(S.kind==='jump'&&!c.ev.gauntlet){ try{reskinFences(c,FENCE_TYPES);}catch(e){console.error('ev2 fences',e);} }
  if(S.kind==='xc'){
   try{reskinFences(c,XC_TYPES);}catch(e){console.error('ev2 xc',e);}
   S.xcModel=true; S.xcOpt=c.par;                        // an optimum time, not an allowance
  }
  /* ---- the gauntlet's season ---- */
  if(c.ev.gauntlet){
   const def=gauntletDef(seasonKey()); addFx(buildDecor(c,def.decor,T.RACE_ROUTES[c.ev.route]||GT_BASE));
   if(c.ev.limit)S.timeAllowed=c.ev.limit;               // the hard limit IS the clock, at every level
  }
  /* ---- the start line, the hazards, the field ---- */
  /* Unconditional now. It used to read `if(c.race||c.ev.xc)`, which is why the nine jumping
     rounds were the only events in the game you had to hack to. Anything that reaches here with
     a first obstacle gets the race's own treatment; marshal answers null for anything that does
     not, so a course kind a sister package invents tomorrow costs nothing. */
  /* wrapped because the hazards, the field and the countdown caption all come after it, and a
     start line nobody could build must not cost the rider the rest of her round */
  try{addFx(marshal(c));}catch(e){console.error('ev2 marshal',e);}
  if(c.race&&!c.ev.rush&&c.ev.logs!==false)tidyHazards(c);                  // Rush owns its signposted obstacles.
  if(S.kind==='race'&&!c.ev.gauntlet)buildGhosts(c);
  caption(c);
 });
 /* The countdown was a bare 110px numeral over an empty field. Say what is being called. */
 function caption(c){
  const d=discOf(c.ev), S=c.ce, diff=(S&&S.diff)||null;
  /* One line: what is being called, then the field. The event's own name is not repeated (the course
     readout right above it is already saying it) — as two lines, with the name, the call came down to
     157 px on a laptop and gate one's gold ring, with the camera raised, stands from 154 px. A phone
     drops the names too, which the standings carry once the race is on. */
  callEl.innerHTML='<div class="ev2c1"><b class="ev2n"></b><span class="ev2ic">'+d.icon+' </span><span class="ev2nm"><b>'+c.ev.name+'</b> · </span>'+d.label+' · '+c.ev.town
   +(diff?' · <span class="ev2ic">'+diff.icon+' </span>'+diff.label:'')+((c.pvp||c.friendly)&&!c.mix?' · a field is on the line':'')+'</div>'
   +(GH.on&&!c.mix?'<div class="ev2c2">'+GH.list.length+(GH.list[0].who?' riders':' pace-setters')+'<span class="ev2names">: '+GH.list.map(g=>g.who?g.who.name:g.nm).join(', ')+'</span></div>':'');
  callEl.classList.remove('fade','go'); callEl.classList.add('on');
 }
 /* Hang the caption a few pixels under wherever the course readout is standing this frame, and the
    numeral under the caption. The readout is measured rather than assumed because three packages
    place it (the inline stylesheet, the phone layout and the HUD skin); if it is not up, or has been
    put somewhere that is not the top band, the stylesheet's own top stands. */
 /* On a phone, upright or on its side, the stylesheet puts the call in the sky by the map instead, so
    it is only told where the map ends. A readout whose top is in the upper half is still the top band
    (a short screen's readout comes down to 154-196 px, below the old 45% line, and the call used to
    fall back to 106 px, above it). The numeral is stood level with the caption, just left of it. */
 const SKYQ=matchMedia('(max-width:720px),(max-height:500px)');
 function bandCall(){
  try{
   const hud=$('courseHud'), B=document.body.style, sky=SKYQ.matches; let top=null;
   if(!sky&&hud&&hud.style.display!=='none'){ const r=hud.getBoundingClientRect(); if(r.height>0&&(r.bottom<innerHeight*0.45||r.top<innerHeight*0.5))top=Math.round(r.bottom+8); }
   callEl.style.top=top==null?'':top+'px';
   if(sky){ const m=$('mini'), mr=m&&m.getBoundingClientRect(); if(mr&&mr.width>0)B.setProperty('--ev2mapR',Math.round(mr.right+12)+'px'); }
   const cr=callEl.getBoundingClientRect();
   if(cr.height>0){
    B.setProperty('--ev2cd',Math.round(cr.bottom+2)+'px'); B.setProperty('--ev2cdm',Math.round((cr.top+cr.bottom)/2)+'px');
    B.setProperty('--ev2cdr',Math.round(innerWidth-cr.left+12)+'px');
    document.body.classList.toggle('ev2cdU',cr.left<170);
   }
  }catch(e){}
 }

 /* ================================================================= hazards =============== */
 /* Two packages built different things at the same two coordinates: course-engine's permanent
    speed pads and events-pvp's fallen logs, on the level-one race. The pad promises a boost and
    the log takes a second and most of the speed. The runtime filter is the safe fix — a sister
    package may lay more pads tomorrow. */
 function padPoints(c){
  const out=[];
  try{for(const t of (W.things||[]))if(t&&t.kind==='pad')out.push([t.x,t.z]);}catch(e){}
  for(const it of (c.items||[]))if(it&&it.pad)out.push([it.x,it.z]);
  return out;
 }
 function makeHazardLog(x,z,rot){
  const g=new THREE.Group(), m=W.mats.plankBrownMat;
  const log=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,2.8,8),m); log.rotation.z=Math.PI/2; log.position.y=0.26; g.add(log);
  g.position.set(x,W.groundH(x,z),z); g.rotation.y=rot; G.scene.add(g);
  return {x,z,g,cd:0,bale:false};
 }
 function clearOf(x,z){
  try{ if(Math.abs(z-W.riverZ(x))<10)return false; }catch(e){}
  try{ for(const col of (W.colliders||[]))if(Math.hypot(x-col.x,z-col.z)<col.r+1.5)return false; }catch(e){}
  return true;
 }
 function tidyHazards(c){
  if(!c||G.course.get()!==c)return;
  const pads=padPoints(c);
  let lifted=0;
  if(c.hazards&&c.hazards.length){
   const keep=[];
   for(const h of c.hazards){
    if(!h.bale&&pads.some(p=>Math.hypot(h.x-p[0],h.z-p[1])<3.5)){disposeGroup(h.g);lifted++;continue;}
    keep.push(h);
   }
   c.hazards=keep;
  }
  /* five of the eleven routes had no hand-placed hazards at all, so a rider who worked up to the
     Ridge Chase found a blanker track than the beginner's pasture dash. */
  const pts=T.RACE_ROUTES[c.ev.route]||[];
  if(pts.length&&!c.ev.plan&&(!c.hazards||c.hazards.length<3)){   // a course laid out by hand has its fences, and nothing lies between them
   c.hazards=c.hazards||[];
   /* every leg is offered several places to put a log, and the first that is clear of the gates,
      the pads, the water and anything solid takes it — the legs are short on some loops. It lies across the way, a little to
      one side: jump it, or ride round its free end. Nobody rides the leg back to gate one, so nothing lies there, and a race
      for beginners has three. */
   const FRACS=[0.3,0.7,0.44,0.85,0.18],most=(c.ev.lvl||1)<2?3:6;
   for(let i=0;i<pts.length-1&&c.hazards.length<most;i++){
    const a=pts[i], b=pts[(i+1)%pts.length], len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<10)continue;
    const off=Math.floor(hash('hz'+c.ev.route+i)*FRACS.length);
    for(let k=0;k<FRACS.length;k++){
     const f=FRACS[(off+k)%FRACS.length];
     const o=hash('hs'+c.ev.route+i)<.5?-1.1:1.1, x=+(a[0]+(b[0]-a[0])*f+(b[1]-a[1])/len*o).toFixed(1), z=+(a[1]+(b[1]-a[1])*f-(b[0]-a[0])/len*o).toFixed(1);
     if(Math.min(f,1-f)*len<Math.max(4.5,Math.min(7,len*.29)))continue;                 // seven metres from a gate; the Gauntlet's legs are short
     if(!clearOf(x,z))continue;
     if(pads.some(q=>Math.hypot(x-q[0],z-q[1])<4))continue;
     if(c.jumps.some(j=>Math.hypot(x-j.x,z-j.z)<4.5))continue;
     if((c.hazards||[]).some(h=>Math.hypot(x-h.x,z-h.z)<10))continue;
     c.hazards.push(makeHazardLog(x,z,Math.atan2(b[0]-a[0],b[1]-a[1])+(hash('gen'+c.ev.route+i)-.5)*.5));
     break;
    }
   }
  }
  CUR.lifted=lifted;
 }

 /* ================================================================= the judge's sheet ===== */
 let sheetFor=null;
 function turnoutParts(c){ return (c&&c.turnoutParts)||[]; }
 const RAISE={coat:'brush her until she shines — 🧺 Care',hair:'plait the mane and bang the tail — 🎀 Wardrobe',
  tack:'four pieces of tack, one in every slot',set:'four pieces from one set, not four sets',manner:'ride with her — manners are bond'};
 function sheetHtml(){
  const c=sheetFor; if(!c)return '<div class="ph"><b>🧼 The judge\'s card</b><button data-fx="close:ev2SheetPanel" style="margin-left:auto">✖</button></div><span class="ev2card">No class on the card.</span>';
  const parts=turnoutParts(c), tn=CUR.turnout0||c.turnout||0, hd=CUR.handling;
  let h='<div class="ph"><b>🧼 '+c.ev.name+' — the judge\'s card</b><button data-fx="close:ev2SheetPanel" style="margin-left:auto">✖</button></div>';
  h+='<div class="ev2sheet">';
  for(const x of parts){
   const v=Math.round((x.v||0)*100), w=Math.round((x.p.w||0)*100);
   h+='<div class="r">'+x.p.icon+' <b>'+x.p.label+'</b><span class="v">'+v+'%</span><span class="ev2w">weight '+w+'%</span></div>';
   if(v<90)h+='<div class="ev2raise">to raise it: '+(RAISE[x.p.k]||'ride her better')+'</div>';
  }
  h+='<div class="r"><b>🧼 Turnout, all told</b><span class="v">'+Math.round(tn*100)+'%</span></div>';
  h+='<div class="r"><b>🤲 Handling in the ring</b><span class="v">'+(CUR.show?Math.round(hd*100)+'%':'—')+'</span></div>'
   +'<div class="ev2raise">stand still, stand square, walk when the pattern says walk</div>';
  h+='</div><span class="ev2card">Half the class is how she is presented and half is the pattern. Standing square through a halt and holding a quiet walk between the letters is marked into the pattern figure by figure — a jog at the wrong moment costs the mark, not the clock.</span>';
  if(READ&&READ.c===c&&!c.started)h+='<div class="ev2ready"><button class="claimBtn" data-fx="ev2:ready">Ready — start the countdown</button>'
   +'<span>The class waits while you read. Press Ready or close the card, and the countdown begins.</span></div>';
  return h;
 }
 G.ui.panel({id:'ev2SheetPanel',title:'🧼 Judge\'s card',render(){return sheetHtml();}});
 /* The card used to go up full screen at the very moment the class began, with the countdown
    running underneath it and the first figure marking from GO: reading the rules the game put in
    front of you halved your first mark (8/10 closing it at once, 4/10 after fourteen seconds of
    reading). While the card is up before the start, the class waits for you. READ remembers which
    class is waiting and where she was standing when it opened. */
 let READ=null;
 function sheetUp(){ const p=$('ev2SheetPanel'); return !!(p&&p.style.display==='flex'); }
 function openJudgeSheet(c){ sheetFor=c; READ={c,x:null,z:null}; document.body.classList.add('ev2Reading'); try{G.ui.open('ev2SheetPanel');}catch(e){}
  /* other packages' courseStart hooks run after this one and may close panels; the card comes back once they have */
  setTimeout(()=>{try{if(READ&&READ.c===c&&!c.started){const p=$('ev2SheetPanel');if(!p||p.style.display==='none')G.ui.open('ev2SheetPanel');}}catch(e){}},0); }
 function closeSheet(){ const p=$('ev2SheetPanel'); if(p)p.style.display='none'; }
 function endRead(){ READ=null; document.body.classList.remove('ev2Reading'); }

 /* ================================================================= the result ============ */
 /* There was no results screen. A round ended, #courseHud went to display:none, and the line
    that said what had happened joined a toast queue that shows one message at a time — measured
    at twenty-six seconds behind the finish on a featured win. The result is the point of the
    round, so it is a card, it is up before the horse has pulled up, and it is written in the
    currency of the discipline that was just ridden. */
 let RESULT=null;
 function resultHtml(){
  const R=RESULT;
  if(!R)return '<div class="ph"><b>🏁 Result</b><button data-fx="close:ev2ResultPanel" style="margin-left:auto">✖</button></div><span class="ev2card">Nothing ridden yet.</span>';
  let h='<div class="ph"><b>'+R.icon+' '+R.name+'</b><span class="chip" style="font-size:12px;padding:3px 10px">'+R.stars+'</span>'
   +'<button data-fx="close:ev2ResultPanel" style="margin-left:auto">✖</button></div>';
  h+='<div class="evrow" style="flex-wrap:wrap"><span class="ev2chip '+R.disc+'">'+R.icon+' '+R.label+'</span>'
   +'<span class="ev2card" style="width:100%">📍 '+R.town+(R.diff?' · '+R.diff:'')+'</span></div>';
  h+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">📋 The sheet</b><div class="ev2sheet">'
   +R.rows.map(r=>'<div class="r"><b>'+r[0]+'</b><span class="v">'+r[1]+'</span></div>').join('')+'</div></div>';
  if(R.figs&&R.figs.length)
   h+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🎽 Figure by figure</b><div class="ev2sheet">'
    +R.figs.map(f=>'<div class="r"><b>'+f[0]+'</b><span class="v">'+f[1]+'/10</span></div>').join('')+'</div></div>';
  h+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🎀 Ribbons and purse</b><span class="ev2card">'
   +R.ribbons+'<br>🎁 '+R.pay+'</span></div>';
  h+='<div class="evrow"><button data-fx="ev2:again:'+R.id+'">Ride it again</button><button data-fx="close:ev2ResultPanel">Close</button></div>';
  return h;
 }
 G.ui.panel({id:'ev2ResultPanel',title:'🏁 Result',render(){return resultHtml();}});
 function starsOf(n){ return n>=3?'⭐⭐⭐':n>=2?'⭐⭐':'⭐'; }
 // The ladder freezes final score-clock standings before either finish reader
 // uses them. Live track order and the count of physically finished pace-setters
 // can disagree with that result after a time pickup changes the rider's clock.
 function finalPlace(c){
  const field=G.ladder?.finalField?.(c);
  if(field?.rows?.length)return {place:field.place,field:field.field+1,names:field.rows.filter(r=>!r.me).map(r=>r.n)};
  return GH.on?{place:GH.list.filter(g=>g.done).length+1,field:GH.list.length+1,names:GH.list.map(g=>g.nm)}:null;
 }
 function buildResult(c,ev,stars,RB,pay,dressage,pct){
  const d=discOf(ev), S=(c&&c.ce)||{}, rows=[];
  const diff=(S.diff&&(S.diff.icon+' '+S.diff.label))||(c&&c.ev2Diff)||'';
  if(dressage){
   const total=(c.figs||[]).reduce((a,f)=>a+(f.score||0),0), outOf=10*((c.figs||[]).length||1);
   rows.push(['Score',Math.round((pct||0)*100)+'%']);
   rows.push(['Figures',total+'/'+outOf]);
   if(CUR.show){
    rows.push(['🧼 Turnout',Math.round((CUR.turnout0||0)*100)+'%']);
    rows.push(['🤲 Handling',Math.round(CUR.handling*100)+'%']);
    for(const x of turnoutParts(c))rows.push([x.p.icon+' '+x.p.label,Math.round((x.v||0)*100)+'%']);
   }
   rows.push(['Band',(pct>=0.95?'🥇 gold':pct>=0.9?'⭐⭐⭐':pct>=0.75?'⭐⭐':pct>=0.6?'a finish':'under the band')]);
  }else if(S.xcModel){
   rows.push(['⏱ Time',(c.t||0).toFixed(1)+'s against a '+Math.round(S.xcOpt||0)+'s optimum']);
   rows.push(['Time penalties',CUR.xcTime.toFixed(1)]);
   rows.push(['Jumping penalties',String(CUR.xcJump)]);
   rows.push(['XC score',(CUR.xcTime+CUR.xcJump).toFixed(1)+((CUR.xcTime+CUR.xcJump)===0?' — a clear inside the time':'')]);
  }else if(S.kind==='race'){
   rows.push(['⏱ Time',(c.t||0).toFixed(1)+'s of '+Math.round(S.timeAllowed||0)+'s allowed']);
   const placing=finalPlace(c);if(placing)rows.push(['Placing','P'+placing.place+'/'+placing.field+' — '+placing.names.join(', ')]);
   rows.push(['Gates',Math.round(gateClean()*100)+'% through the middle']);
   rows.push(['Line',(S.lineOff||0)<1?'clean':'off for '+(S.lineOff||0).toFixed(1)+'s']);
   rows.push(['Hazards hit',String(CUR.hazHits)]);
   rows.push(['🎯 Score',Math.round((CUR.raceAcc==null?0:CUR.raceAcc)*100)+'%'+(CUR.demoted?' — short of the gold':'')]);
  }else{
   rows.push(['⏱ Time',(c.t||0).toFixed(1)+'s of '+Math.round(S.timeAllowed||0)+'s allowed']);
   rows.push(['Fence faults',String(CUR.fenceFaults)+(CUR.fenceFaults?'':' — clear round')]);
   if(S.refusals)rows.push(['Refusals',String(S.refusals)]);
   if(S.grades&&S.grades.length){const cnt={};for(const g of S.grades)cnt[g]=(cnt[g]||0)+1;
    rows.push(['Fences',Object.keys(cnt).map(k=>((GRADE[k]||{}).icon||k)+'×'+cnt[k]).join(' ')]);}
   rows.push(['🎯 Accuracy',Math.round(((RB&&RB.acc)||(c.rb&&c.rb.acc)||0)*100)+'%']);
   if(S.lineOff>=1)rows.push(['Line','off for '+S.lineOff.toFixed(1)+'s']);
  }
  const rib=(RB&&RB.rib)||CUR.rib||0, gold=CUR.gold&&!dressage?true:!!(RB&&RB.gold);
  RESULT={id:ev.id,name:ev.name,town:ev.town,disc:d.k,label:d.label,icon:d.icon,diff,at:Date.now(),
   show:!!(dressage&&CUR.show),handling:dressage&&CUR.show?+CUR.handling.toFixed(3):null,turnout:dressage&&CUR.show?+(CUR.turnout0||0).toFixed(3):null,
   stars:starsOf(stars||1),rows,
   figs:dressage&&c.figs?c.figs.map(f=>[f.text,f.score==null?0:f.score]):null,
   ribbons:(rib?'🎀'.repeat(Math.max(0,Math.min(3,rib-(gold?1:0))))+(gold?' 🥇 gold ribbon':''):'none this time')
    +((RB&&RB.featured)?' · featured this week':'')+((RB&&RB.msg&&/new best/.test(RB.msg))?' · a new best':''),
   pay:(pay?pay+'🪙':'no purse')+((RB&&RB.featured)?' · featured this week ×1.5':'')};
 }

 /* ================================================================= the full event card === */
 let cardFor=null;
 function statXpFor(ev){
  const base=Math.max(8,Math.round(ev.reward/7)), d=discOf(ev).k;
  if(d==='dressage'||d==='show')return {agility:base,accel:Math.round(base*0.6)};
  if(d==='xc')return {stamina:base,jump:Math.round(base*0.8)};
  if(d==='race'||d==='gauntlet')return {speed:base,stamina:Math.round(base*0.7)};
  return {jump:base,agility:Math.round(base*0.8)};
 }
 function rewardLine(ev,di){
  const d=diffAt(di), sx=statXpFor(ev), parts=[Math.round(ev.reward*d.rewMul)+'🪙',Math.round(ev.reward/8)+' XP'];
  for(const k in sx)parts.push(sx[k]+' '+String(T.STAT_LBL[k]||k).split(' ').pop()+' XP');
  parts.push('50 pass pts','1–5💎');
  return parts.join(' · ');
 }
 function allowedLine(ev,di){
  const d=discOf(ev);
  if(ev.gauntlet&&ev.limit)return fmtT(ev.limit)+' hard limit';
  if(d.k==='dressage'||d.k==='show')return 'a percentage, not a clock';
  try{ if(G.course.eventTimeAllowed)return fmtT(G.course.eventTimeAllowed(ev,di))+' allowed'; }catch(e){}
  return fmtT((ev.time||G.course.eventPar(ev)*1.4)*diffAt(di).parMul)+' allowed';
 }
 const SCORE_BANDS='60% finishes · 75% ⭐⭐ · 90% ⭐⭐⭐ · 95% 🥇';
 function entryStats(h){
  if(G.xp.statBreakdown)return G.xp.statBreakdown(h);
  const total=G.xp.effStats(h),base=(h&&h.stats)||{},tack={};
  for(const k in total)tack[k]=Math.max(0,total[k]-(base[k]||0));
  return {base,total,tack};
 }
 function reqLine(ev,h){
  const bits=[]; const lvl=(h&&h.level)||1, stats=entryStats(h);
  bits.push((lvl>=ev.lvl?'✅':'🔒')+' Level '+ev.lvl+' (you are '+lvl+')');
  if(ev.req)for(const k in ev.req){ const have=stats.total[k]||0,bonus=stats.tack[k]||0;
   bits.push((have>=ev.req[k]?'✅':'🔒')+' '+(T.STAT_LBL[k]||k)+' '+ev.req[k]+' (you have '+have+(bonus>0?' = '+(stats.base[k]||0)+' trained + '+bonus+' tack':'')+')'); }
  return bits.join('<br>');
 }
 const TACK_BENEFITS={speed:'pace around the course',stamina:'sustaining gallops and repeated jumps',jump:'fence clearance',agility:'turns and figures',accel:'reaching the requested pace'};
 function tackLine(ev,h){
  const stats=entryStats(h),keys=discOf(ev).stats;
  return keys.map(k=>{const bonus=stats.tack[k]||0;return '<b>'+(T.STAT_LBL[k]||k)+' '+(stats.total[k]||0)+'</b> · '+(stats.base[k]||0)+' trained'+(bonus>0?' + '+bonus+' equipped tack':'')+' · '+TACK_BENEFITS[k];}).join('<br>')
   +'<br>Equipped tack counts toward stat entry requirements. Ride the round to earn its ribbons.';
 }
 function cardHtml(){
  const ev=cardFor; let s={},h=null;
  try{s=G.save.fresh()||{};}catch(e){}
  try{h=ridden();}catch(e){}
  if(!ev)return '<div class="ph"><b>ℹ️ Event card</b><button data-fx="close:ev2CardPanel" style="margin-left:auto">✖</button></div>';
  const d=discOf(ev), di=s.evDiff==null?DI_OPEN:s.evDiff, judged=(d.k==='dressage'||d.k==='show');
  let html='<div class="ph"><b>'+d.icon+' '+ev.name+'</b><button data-fx="close:ev2CardPanel" style="margin-left:auto">✖</button></div>';
  html+='<div class="evrow" style="flex-wrap:wrap"><span class="ev2chip '+d.k+'">'+d.icon+' '+d.label+'</span>'
   +'<span class="ev2card" style="width:100%">📍 '+ev.town+' · '+discDetail(ev)+' · '+d.sub
   +'<br>Asks for '+d.stats.map(k=>T.STAT_LBL[k]||k).join(' and ')+'</span></div>';
  html+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">⏱ The round</b><span class="ev2card">'
   +(judged?'Marked out of ten a figure. <b>'+SCORE_BANDS+'</b>'+(s.bestScore&&s.bestScore[ev.id]?'<br>Your best here: <b>'+Math.round(s.bestScore[ev.id]*100)+'%</b>':'')
           :'<b>'+allowedLine(ev,di)+'</b>'+(ev.laps>1?' · '+ev.laps+' laps':'')+(ev.line?' · 📏 ride the marked line':'')
            +(d.k==='xc'?'<br>Cross country is scored the eventing way: an <b>optimum time of '+fmtT(ev.par||0)+'</b>, 0.4 penalties a second over it, 20 for a refusal and 40 for a second at the same obstacle.':'')
            +(d.k==='race'?'<br>Judged on the clock, on how near the middle of each gate you were, and on what you hit.':'')
            +(d.k==='jump'?'<br>4 faults a rail, 4 for a refusal and 8 for the second — three at one fence and you are out.':'')
            +(s.bestTimes&&s.bestTimes[ev.id]?'<br>Your best here: <b>'+s.bestTimes[ev.id]+'s</b>':''))
   +'</span></div>';
  html+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🚪 To get in</b><span class="ev2card">'+reqLine(ev,h)+'</span>'+(G.seEvents?.preparationControl?.(ev,di)||'')+'</div>';
  html+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🐴 Your horse + equipped tack</b><span class="ev2card">'+tackLine(ev,h)+'</span></div>';
  html+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🎁 What it pays · '+diffAt(di).label+'</b><span class="ev2card">'+rewardLine(ev,di)+'</span></div>';
  html+='<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🎚️ The three levels</b>';
  for(let i=0;i<DIFFS.length;i++){
   const D=DIFFS[i], rb=(s.ribbonsBy||{})[ev.id+':'+D.k]||0;
   html+='<div class="evrow" style="width:100%">'+D.icon+' <b>'+D.label+'</b><span style="font-size:11px">'
    +Math.round(ev.reward*D.rewMul)+'🪙 · '+(judged?('holds '+(D.k==='novice'?'a second shorter':D.k==='elite'?'a second longer, one extra figure, a stricter judge':'as written')):allowedLine(ev,i))
    +(D.lvlAdd?' · opens at Lv '+(ev.lvl+D.lvlAdd):'')+' · '+D.desc+(rb?' · '+'🎀'.repeat(Math.min(3,rb)):'')+'</span></div>';
  }
  html+='</div>';
  const r=(s.ribbons||{})[ev.id]||0, gold=!!(s.ribbonGold||{})[ev.id];
  html+='<div class="evrow"><span class="ev2card">🎀 Ribbons here: '+(r?'🎀'.repeat(Math.min(3,r-(gold?1:0)))+(gold?'🥇':''):'none yet')
   +(s.ev2&&s.ev2.xcBest&&s.ev2.xcBest[ev.id]!=null?' · best XC score '+s.ev2.xcBest[ev.id]:'')+'</span>'
   +'<button data-fx="close:ev2CardPanel">Close</button></div>';
  return html;
 }
 G.ui.panel({id:'ev2CardPanel',title:'ℹ️ Event card',render(){return cardHtml();}});

 /* ================================================================= the programme rows ==== */
 /* ui2-compete sweeps whatever the row renderers left over into a .c2-evExtra block and hides it
    as a duplicate unless it contains something interactive. Everything the game knows about an
    event was in that block at display:none. One real button in it and the whole card — ours,
    course-engine's and events-pvp's together — is on screen again. */
 G.ui.eventRow((ev,s,h)=>{
  const d=discOf(ev);
  return '<div class="ev2card" data-ev2="'+ev.id+'">'
   +'<span class="ev2chip '+d.k+'">'+d.icon+' '+d.label+'</span>'+discDetail(ev)+' · '+d.sub
   +'<br>'+(d.k==='dressage'||d.k==='show'?'🎯 '+SCORE_BANDS:'⏱ '+allowedLine(ev,s&&s.evDiff))
   +'<span class="ev2grid">'+(G.course.eventOk?.(ev,h)?.ok===false?'':G.seEvents?.preparationControl?.(ev,s?.evDiff)||'')+'<button data-fx="ev2:card:'+ev.id+'" title="The whole card before you commit">ℹ️ Full card</button></span></div>';
 });
 let FILTER=null;
 function discCounts(){ const out={}; for(const ev of T.EVENTS3)out[discOf(ev).k]=(out[discOf(ev).k]||0)+1; return out; }
 G.ui.eventCard((s,h)=>{
  const n=discCounts();
  return '<div class="evrow" style="flex-wrap:wrap"><b style="width:100%">🏇 The programme · '+T.EVENTS3.length+' classes</b>'
   +'<span class="ev2card">Six disciplines, and they are not the same sport. Filter the programme:</span>'
   +'<span class="ev2grid">'+DISC_ORDER.filter(k=>n[k]).map(k=>'<button class="'+(FILTER===k?'on':'')+'" data-fx="ev2:filter:'+k+'">'+DISCS[k].icon+' '+DISCS[k].label+' '+n[k]+'</button>').join('')
   +'<button class="'+(FILTER==='open'?'on':'')+'" data-fx="ev2:filter:open">✅ Can enter now</button>'
   +'<button class="'+(FILTER?'':'on')+'" data-fx="ev2:filter:all">All</button></span></div>';
 });
 G.ui.action('ev2',(a)=>{
  const k=a[0];
  if(k==='card'){ cardFor=evById(a[1]); if(cardFor)G.ui.open('ev2CardPanel'); return; }
  if(k==='sheet'){ G.ui.open('ev2SheetPanel'); return; }
  if(k==='ready'){ closeSheet(); return; }
  if(k==='again'){ const ev=evById(a[1]); G.hidePanels(); if(ev)setTimeout(()=>{try{G.course.startCourse(ev);}catch(e){}},60); return; }
  if(k==='filter'){ FILTER=(a[1]==='all'||FILTER===a[1])?null:a[1]; try{G.ui.openEvents();G.ui.openEvents();}catch(e){} try{fixRows();}catch(e){} return; }
 });
 function eventOfRow(row){
  let nm=''; const t=row.querySelector('.c2-evTitle');
  if(t)nm=(t.textContent||'').trim();
  else{ const b=row.querySelector(':scope > b'); nm=b?(b.textContent||'').trim():''; }
  if(!nm)return null;
  return T.EVENTS3.find(e=>e.name===nm)||null;
 }
 /* The compete skin writes the discipline line and the spec grid from its own idea of what an
    event is: a showmanship class reads 'Dressage', the gauntlet reads 'Race', and a dressage
    class advertises its score as a number of seconds. That file belongs to another package, so
    the row is corrected where it is drawn instead. */
 function fixRows(){
  const p=$('eventsPanel'); if(!p||p.style.display==='none')return;
  const rows=p.querySelectorAll('.evrow');
  for(const row of rows){
   try{
    const ev=eventOfRow(row); if(!ev)continue;
    const d=discOf(ev);
    const stage=row.dataset.c2||'-';
    if(row.dataset.ev2row!==ev.id||row.dataset.ev2c2!==stage){
     const where=row.querySelector('.c2-evWhere');
     if(where)where.innerHTML='📍 '+ev.town+' · '+d.label+' · '+discDetail(ev);
     if(d.k==='dressage'||d.k==='show'){
      row.querySelectorAll('.c2-spec').forEach(sp=>{
       const kk=sp.querySelector('.c2-k'), vv=sp.querySelector('.c2-v');
       if(!kk||!vv)return;
       if(/score to beat/i.test(kk.textContent||'')){ kk.textContent='To beat'; vv.textContent='75% ⭐⭐ · 90% ⭐⭐⭐'; vv.title=SCORE_BANDS; }
      });
     }
     row.dataset.ev2row=ev.id; row.dataset.ev2c2=stage; row.dataset.ev2disc=d.k;
     let ok=true; try{ok=!G.course.eventOk||G.course.eventOk(ev,ridden()).ok;}catch(e){}
     row.dataset.ev2ok=ok?'1':'0';
    }
   }catch(e){}
  }
  applyFilter();
 }
 function applyFilter(){
  const p=$('eventsPanel'); if(!p)return;
  p.querySelectorAll('.evrow').forEach(row=>{
   const d=row.dataset.ev2disc; if(!d)return;
   const hide=FILTER?(FILTER==='open'?row.dataset.ev2ok!=='1':d!==FILTER):false;
   row.classList.toggle('ev2hide',hide);
  });
 }

 /* ================================================================= showmanship =========== */
 /* events-pvp routes a showmanship class straight into the dressage engine, which scores it on
    time-in-the-right-gait. Nothing judged standing square and nothing judged manners. The class
    keeps that engine — it is a good one — and is fed the missing evidence in its own currency. */
 const baseShow=G.course.kinds&&G.course.kinds.show;
 G.course.kinds.show=ev=>{
  const h=ridden();
  if(!h){toast('🧼 Pick a horse to show first.');return;}
  if(baseShow)baseShow(ev); else G.course.startDressage(ev);
 };
 const GAIT_ORDER={halt:0,walk:1,trot:2,canter:3,gallop:3};
 function showFrame(c,dt){
  const f=c.figs&&c.figs[c.fi]; if(!f||c.done)return 1;
  const SH=CUR.show; if(!SH)return 1;
  const AL=G.course.ARENA_LETTERS, at=AL&&AL[f.at]; if(!at)return 1;
  const d=Math.hypot(player.pos.x-at[0],player.pos.z-at[1]), sp=Math.abs(player.speed);
  let q=1;
  if(f.gait==='halt'){
   if(d<6){
    if(sp<0.14){SH.still+=dt;}else{SH.fidget+=dt;q=0.25;}
    /* square: standing straight on the arena's centre line, either way up it */
    const X=AL.X||[2,1], C=AL.C||[2,17], axis=Math.atan2(C[0]-X[0],C[1]-X[1]);
    const err=Math.min(Math.abs(wrapA(player.heading-axis)),Math.abs(wrapA(player.heading-axis-Math.PI)));
    if(err<0.4){SH.square+=dt;}else{SH.crooked+=dt;q=Math.min(q,0.55);}
   }
  }else{
   const want=f.gait==='walk'?2.8:f.gait==='trot'?7:99;
   const rig=G.horse.RIG(),nativeHorse=rig?.attachedTo===player.mesh&&rig?.profile?.nativeKind==='horse'&&rig.heroMotion;
   const rushing=nativeHorse&&G.course.riddenGait?GAIT_ORDER[G.course.riddenGait()]>GAIT_ORDER[f.gait]:sp>want+1.6;
   if(rushing){SH.rush+=dt;q=0.3;}else{SH.quiet+=dt;}
  }
  const good=SH.still+SH.square+SH.quiet, bad=SH.fidget+SH.crooked+SH.rush;
  CUR.handling=clamp(good/Math.max(0.6,good+bad*1.6),0,1);
  return q;
 }

 /* ================================================================= the round ============= */
 const GRADE=(G.course&&G.course.GRADE)||{};
 function fenceOf(c){ return c.jumps&&c.jumps[c.idx]; }
 function nextName(c){
  const j=fenceOf(c); if(!j)return '';
  if(j.gtKind)return j.gtKind;
  if(j.fenceLabel)return j.fenceLabel;
  return j.kind==='gate'?'gate':'fence';
 }
 /* course-engine pushes a grade per crossing; the classical fault currency is read off that same
    list so the two never disagree about what happened. */
 function priceGrades(c){
  const S=c.ce; if(!S||!S.grades)return;
  for(let i=CUR.lastGrades;i<S.grades.length;i++){
   const g=S.grades[i];
   /* a refusal leaves the index where it was; every other grade has already advanced it, so the
      fence that earned the grade is the one behind us */
   const at=g==='refusal'?c.idx:(c.idx-1+c.jumps.length)%c.jumps.length;
   const j=c.jumps[at], mul=(j&&j.fenceMul)||1;
   if(g==='fault'){ CUR.fenceFaults+=Math.round(4*mul); CUR.xcJump+=Math.round(11*mul); }
   else if(g==='refusal'){
    const key=(S.lap||1)+':'+at; CUR.refuseAt[key]=(CUR.refuseAt[key]||0)+1;
    const n=CUR.refuseAt[key];
    CUR.fenceFaults+=n===1?4:8; CUR.xcJump+=n===1?20:40;
    if(n>=3&&!CUR.elim&&!c.ev?.rush)eliminate(c); // Rush keeps the log available to learn and retry.
   }
  }
  CUR.lastGrades=S.grades.length;
 }
 function eliminate(c){
  CUR.elim=true;
  toast('🛑 Three refusals at the same obstacle — eliminated. 60🪙 for the try; walk her home and come back.');
  try{G.money.addCoins(60);}catch(e){}
  setTimeout(()=>{try{G.course.cancelCourse();}catch(e){}},0);
 }
 /* A gate cannot be marked on the range at which it scores. course-engine rings the gate and
    advances the course the instant the rider is inside 4.6 units of it, so 4.6 is the closest
    range anyone is ever observed at while the gate is still the live one — which marked a rider
    galloping dead through the middle at 3% and put the gold ribbon out of everybody's reach.
    She passes the middle a few frames AFTER the ring lights, so the gate is kept under watch
    until she is clear of it and the mark is the nearest she actually came to the flag. */
 function watchGate(j){ CUR.watch={j,min:Math.hypot(player.pos.x-j.x,player.pos.z-j.z)}; }
 function tickWatch(){
  const w=CUR.watch; if(!w)return;
  const d=Math.hypot(player.pos.x-w.j.x,player.pos.z-w.j.z);
  if(d<w.min)w.min=d; else if(d>w.min+0.6||d>9)commitGate();      // she is going away again: that was the nearest
 }
 function commitGate(){ const w=CUR.watch; if(!w)return; CUR.gateSum+=Math.min(4.6,w.min); CUR.gateN++; CUR.watch=null; }
 function gateClean(){ return CUR.gateN?clamp(1-(CUR.gateSum/CUR.gateN)/4.6,0,1):1; }
 function raceScore(c){
  const S=c.ce||{}, t=c.t||0, par=c.par||1;
  const clock=clamp(par/Math.max(0.1,t),0,1);
  const clean=clamp(1-CUR.hazHits*0.08,0,1);
  const line=Math.min(0.2,(S.lineOff||0)*0.02);
  return clamp(clock*0.5+gateClean()*0.3+clean*0.2-line,0,1);
 }
 G.on('courseTick',(c,dt,t)=>{
  if(!c||G.course.get()!==c)return;
  const S=c.ce;
  /* ---- judged classes: feed the inline scorer what it cannot see ---- */
  if(c.dressage){
   const f=c.figs&&c.figs[c.fi];
   if(f&&!c.done){
    const d=(S&&S.diff)||DIFFS[DI_OPEN];
    if(CUR.show){ const q=showFrame(c,dt); f.total+=dt*0.6; f.good+=dt*0.6*q; }
    /* a kind judge and a strict one: the same wrong gait costs half again at Elite and is
       half forgiven at Novice, in the engine's own good/total currency */
    if(d.k!=='open'&&f.gait!=='halt'){
     const sp=Math.abs(player.speed), g=G.course.riddenGait?G.course.riddenGait():sp<0.3?'halt':sp<2.8?'walk':sp<7?'trot':'canter';
     if(g!==f.gait){ if(d.k==='elite')f.total+=dt*0.5; else f.good+=dt*0.5; }
    }
   }
   dressHud(c);
   return;
  }
  if(!S)return;
  priceGrades(c);
  /* ---- races: gate cleanliness, hazards hit ---- */
  if(S.kind==='race'||S.kind==='xc'){
   if(c.idx!==CUR.lastIdx){
    const was=c.jumps[CUR.lastIdx];
    commitGate();                                        // whatever was still being watched is finished with
    if(was&&was.kind==='gate')watchGate(was);
    CUR.lastIdx=c.idx;
   }
   tickWatch();
   for(const h of (c.hazards||[])){ if(h.cd>2.9&&!h._ev2)  {h._ev2=1;CUR.hazHits++;} if(h.cd<=0)h._ev2=0; }
  }
  if(S.kind==='race'){ CUR.raceAcc=raceScore(c); S.raceAcc=CUR.raceAcc; S.gateClean=gateClean(); tickGhosts(c,dt,t); CUR.place=ghostPlace(c); }
  /* ---- cross country: the eventing score ---- */
  if(S.xcModel){
   const over=Math.max(0,(c.t||0)-(S.xcOpt||0));
   CUR.xcTime=Math.round(over*0.4*10)/10;
   S.xcPen=+(CUR.xcTime+CUR.xcJump).toFixed(1);
  }
  hud(c);
 });
 function dressHud(c){
  const f=c.figs&&c.figs[c.fi]; const S=c.ce, d=(S&&S.diff)||null;
  const done=c.fi||0, sofar=c.figs.slice(0,done).reduce((a,x)=>a+(x.score||0),0);
  const pct=done?Math.round(100*sofar/(10*done)):null;
  const base=CUR.show?'🧼 Showmanship':'🎽 Dressage';
  let line=base+(d?' · '+d.icon+' '+d.label:'')+' · figure '+Math.min(done+1,c.figs.length)+'/'+c.figs.length;
  if(CUR.show)line+=' · 🧼 turnout '+Math.round((CUR.turnout0||0)*100)+'% · 🤲 handling '+Math.round(CUR.handling*100)+'%';
  if(pct!=null)line+=' · 🎯 '+pct+'%';
  if(f)line+=' — '+f.text+(f.hold?' ('+f.holdT.toFixed(1)+'/'+f.hold+'s)':'');
  const el=$('courseHudTxt'); if(el)el.textContent=line;
  CUR.hud=line;
 }
 function hud(c){
  const S=c.ce; if(!S)return;
  const el=$('courseHudTxt'); if(!el)return;
  const t=(c.t||0).toFixed(1), lim=Math.round(S.timeAllowed||0), nx=nextName(c), n=c.jumps.length;
  const lap=S.laps>1?' · Lap '+S.lap+'/'+S.laps:'';
  let line='';
  if(c.ev.gauntlet){
   line='⏳ '+(c.ev.name||'Trial')+' · '+(nx?nx+' ':'')+(c.idx+1)+'/'+n+' · ⏱ '+t+'/'+Math.round(c.ev.limit||lim)+'s'
    +(CUR.fenceFaults?' · ⚠️ '+CUR.fenceFaults:'');
  }else if(S.kind==='xc'){
   const over=Math.max(0,(c.t||0)-(S.xcOpt||0));
   line='🌲 Obstacle '+(c.idx+1)+'/'+n+lap+' · next '+nx+' · ⏱ '+t+'/'+Math.round(S.xcOpt||0)+'s optimum'
    +(over>0?' (+'+CUR.xcTime.toFixed(1)+')':'')+(CUR.xcJump?' · 🛑 '+CUR.xcJump:'')
    +' · XC '+((CUR.xcTime+CUR.xcJump).toFixed(1));
  }else if(S.kind==='race'){
   line='🏁 Gate '+(c.idx+1)+'/'+n+lap+(CUR.place?' · P'+CUR.place.place+'/'+CUR.place.field:'')
    +' · ⏱ '+t+'/'+lim+'s · 🎯 '+Math.round((CUR.raceAcc==null?1:CUR.raceAcc)*100)+'%'
    +(CUR.gateN?' · gates '+Math.round((S.gateClean||1)*100)+'%':'')+(CUR.hazHits?' · 🪵×'+CUR.hazHits:'');
  }else{
   line='⤴️ Fence '+(c.idx+1)+'/'+n+lap+' · next '+nx+' · Faults '+CUR.fenceFaults+' · ⏱ '+t+'/'+lim+'s'
    +(S.lastGrade&&GRADE[S.lastGrade]?' · '+GRADE[S.lastGrade].icon:'');
  }
  el.textContent=line; CUR.hud=line;
 }

 /* ================================================================= ribbons + finish ====== */
 G.on('ribbons',RB=>{
  const c=G.course.get(), S=c&&c.ce, ev=RB&&RB.ev;
  if(!ev||!S||S.dressage)return;
  // The final crossing finishes inside course-engine's tick, before our tick
  // consumes its grade. Flush it before any ribbon or clean-round reward reads it.
  priceGrades(c);
  if(S.kind==='race'&&c.started){
   /* a race's accuracy used to be its time restated, so the gold ribbon — the price of a place
      on the weekly board — was the stopwatch read twice. Gate discipline counts now. */
   commitGate();
   const acc=raceScore(c); CUR.raceAcc=acc; S.raceAcc=acc; S.gateClean=gateClean();
   RB.acc=+acc.toFixed(3); if(c.rb)c.rb.acc=RB.acc;
   const want=RB.acc>=0.95&&(RB.faults||0)===0&&(RB.refusals||0)===0&&(RB.lineOff||0)<1&&gateClean()>=0.9;
   if(RB.gold&&!want){
    RB.gold=false; RB.rib=Math.max(1,(RB.rib|0)-1); CUR.demoted=true;
   }
  }
  if(S.xcModel){ RB.xcTime=CUR.xcTime; RB.xcJump=CUR.xcJump; RB.xcTotal=+(CUR.xcTime+CUR.xcJump).toFixed(1); }
  RB.faultPoints=CUR.fenceFaults;
  CUR.gold=!!RB.gold; CUR.rib=RB.rib|0;
 });
 /* Every finish used to put up two cards: this one, and a third of a second later events2-ladder's
    result card, whose opening hid this one — so the player saw a card flash up and be replaced by
    a different one, and for a test the card that stayed had no figure marks and no handling row.
    One card is right, and the ladder's is the one with the field, the purse, the boards and what
    to ride next, so when the ladder is installed it draws this sheet inside its own card (it reads
    G.events2.result()) and this panel is only kept up to date, never opened. On its own this
    package still shows its card, so the result is never lost. */
 function showResult(c,ev,stars,RB,pay,dressage,pct){
  if(ev&&ev.rush)return; // Ranch Rush owns its recap; keep the normal in-course grading.
  try{
   buildResult(c,ev,stars,RB,pay,dressage,pct);
   if(G.ladder&&G.ladder.openCard){ try{G.ui.rerender('ev2ResultPanel');}catch(e){} return; }
   G.ui.open('ev2ResultPanel');
  }catch(e){console.error('ev2 result',e);}
 }
 G.on('courseFinish',({c,ev,stars,RB,pay,dressage,pct})=>{
  if(!c)return;
  const S=c.ce;
  if(dressage){
   if(CUR.show){
    G.save.sync(s=>{s.ev2=s.ev2||{};s.ev2.handling=s.ev2.handling||{};
     if(!s.ev2.handling[ev.id]||CUR.handling>s.ev2.handling[ev.id])s.ev2.handling[ev.id]=+CUR.handling.toFixed(3);});
    sheetFor=c;
    if(CUR.handling>=0.9)G.quest.dailyEvt('ev2hand',1);
   }
   showResult(c,ev,stars,RB,pay,true,pct);
   return;
  }
  if(!S)return;
  priceGrades(c); // also covers finishes replayed without the ribbons hook
  if(S.xcModel){
   const total=+(CUR.xcTime+CUR.xcJump).toFixed(1);
   G.save.sync(s=>{s.ev2=s.ev2||{};s.ev2.xcBest=s.ev2.xcBest||{};
    if(s.ev2.xcBest[ev.id]==null||total<s.ev2.xcBest[ev.id])s.ev2.xcBest[ev.id]=total;});
   toast('🌲 '+ev.name+' — '+CUR.xcTime.toFixed(1)+' time · '+CUR.xcJump+' jumping · total '+total+(total===0?' — a clear inside the optimum!':''));
   if(total===0)G.quest.dailyEvt('ev2clear',1);
  }else if(S.kind==='jump'){
   if(!CUR.fenceFaults&&!(S.refusals||0)){G.save.sync(s=>{s.ev2=s.ev2||{};s.ev2.clean=(s.ev2.clean||0)+1;});G.quest.dailyEvt('ev2clear',1);}
   else toast('⤴️ '+ev.name+' — '+CUR.fenceFaults+' fence faults'+(S.refusals?' · '+S.refusals+' refusal'+(S.refusals>1?'s':''):''));
  }else if(S.kind==='race'&&CUR.raceAcc!=null){
   const placing=finalPlace(c),home=placing?(' · P'+placing.place+'/'+placing.field+' of the field'):'';
   toast('🏁 Gates '+Math.round((S.gateClean||1)*100)+'%'+home+' · '+((S.lineOff||0)<1?'line clean':'line +'+Math.floor((S.lineOff||0)/2)+'s')
    +' · '+CUR.hazHits+' hazard'+(CUR.hazHits===1?'':'s')+(CUR.demoted?' — not tidy enough for the gold':''));
  }
  if(ev.gauntlet)G.save.sync(s=>{s.ev2=s.ev2||{};s.ev2.gaunt=s.ev2.gaunt||{};const k=seasonKey();
   if(s.ev2.gaunt[k]==null||c.t<s.ev2.gaunt[k])s.ev2.gaunt[k]=+c.t.toFixed(1);});
  showResult(c,ev,stars,RB,pay,false,null);
 });

 /* ================================================================= per frame ============= */
 let lastCourse=null, uiT=0;
 G.on('camera',({dt})=>{
  if(!(CUR.camT>0)||!player.mesh)return false;
  const cam=G.camera, m=player.mesh, a=CUR.camT*1.1;
  cam.position.lerp(new THREE.Vector3(m.position.x+Math.sin(a)*4.2,m.position.y+2.2,m.position.z+Math.cos(a)*4.2),1-Math.exp(-6*dt));
  cam.lookAt(m.position.x,m.position.y+1.5,m.position.z);
  return true;
 });
 G.on('tick',(dt,t)=>{
  const c=G.course.get(); tickFences(dt,c);
  /* A course that ended with nothing after it is tidied here. A course that was replaced in the same
     frame (cancel and start again, as a restart does) was already tidied by courseStart, which then
     laid the new one: tidying again here threw the new round's field, box and caption away before a
     frame of it had been drawn. */
  if(lastCourse&&lastCourse!==c&&!(c&&CUR.c===c)){ clearFx(); clearGhosts(); homeArena(); hideBox(); callEl.classList.remove('on','fade','go'); if(!c)resetCur(null); }
  lastCourse=c;
  /* The judge's card holds the class. This hook runs before the course countdown in the frame, so
     pinning the countdown at its opening 3.6 s here means it never gets to GO while the card is up;
     the inspection beat is held with it, so the horse is shown off after the card, not behind it.
     The card goes when she presses Ready, closes it (✖, Escape, another menu) or simply rides off
     from where she was put — a rider who has started walking has finished reading. */
  if(READ){
   if(!c||c!==READ.c||c.started)endRead();
   else{
    if(READ.x==null){READ.x=player.pos.x;READ.z=player.pos.z;}
    const up=sheetUp(), moved=Math.hypot(player.pos.x-READ.x,player.pos.z-READ.z)>1.2;
    if(up&&moved)closeSheet();
    if(up&&!moved){ c.cd=Math.max(c.cd,3.6); CUR.camT=Math.max(CUR.camT,3.0); }
    else endRead();
   }
  }
  /* Nothing pointed at the first obstacle until GO: ranch3d positions the floating arrow only once
     a round is running, so the whole countdown was spent looking at a start box with no idea which
     way the course went. Put it over the first fence, gate or letter while the count runs. */
  if(c&&!c.started){
   try{
    const f=c.dressage&&c.figs?c.figs[c.fi]:null, j=!c.dressage&&c.jumps?c.jumps[c.idx]:null;
    const tg=f?G.course.ARENA_LETTERS[f.at]:j?[j.x,j.z]:null, ar=G.course.arrow;
    if(tg&&ar){ar.visible=true;ar.position.set(tg[0],W.groundH(tg[0],tg[1])+(c.race?3.4:c.dressage?2.4:2.6)+Math.sin(t*4)*0.18,tg[1]);}
   }catch(e){}
  }
  /* The call is up for the count, starts to fade the moment GO! is drawn and is gone as the round
     begins; the numeral is hung under it for exactly as long as there is a count. */
  if(c&&!c.started){
   callEl.classList.add('on'); callEl.classList.remove('fade'); callEl.classList.toggle('go',!READ&&c.cd<=0.6);
   document.body.classList.add('ev2Count'); bandCall();
   /* the phone's count: the same number the numeral shows, nothing while the judge's card holds it */
   const n=callEl.querySelector('.ev2n'), tx=READ?'':c.cd<=0.6?'GO!':String(Math.ceil(c.cd));
   if(n&&n.textContent!==tx)n.textContent=tx;
  }else{
   if(document.body.classList.contains('ev2Count'))document.body.classList.remove('ev2Count');   // taking away what is not there also counts as a change of the page
   if(c&&c.started&&(c.t||0)<0.5&&callEl.classList.contains('on'))callEl.classList.add('fade');
   else callEl.classList.remove('on','fade','go');
  }
  if(c&&!c.started&&GH.on)tickGhosts(c,dt,t);            // the field stands on the line and fidgets through the count
  if(CUR.camT>0&&c&&!c.started)CUR.camT-=dt; else CUR.camT=0;
  /* the Events panel is rebuilt from scratch every time it opens, so the corrections and the
     filter are re-applied whenever it is on screen */
  uiT+=dt;
  if(uiT>0.3){ uiT=0; try{fixRows();}catch(e){} }
 });

 /* ================================================================= quests ================ */
 G.quest.addDaily({type:'ev2clear',icon:'✨',label:'Go clear — a round with no faults',goal:1,r:{c:180,p:18}});
 G.quest.addDaily({type:'ev2hand',icon:'🤲',label:'Handle a showmanship class at 90%',goal:1,r:{c:200,p:20}});
 G.quest.addAch({id:'ev2clean5',icon:'✨',label:'Clear round',desc:'Five jumping rounds with no faults at all',v:s=>(s.ev2&&s.ev2.clean)||0,goal:5,r:{c:600,g:2}});
 G.quest.addAch({id:'ev2xc0',icon:'🌲',label:'Inside the time',desc:'Finish a cross country on a zero score',v:s=>Object.values((s.ev2&&s.ev2.xcBest)||{}).filter(v=>v===0).length,goal:1,r:{c:700,g:3}});
 G.quest.addAch({id:'ev2hand9',icon:'🤲',label:'Quiet hands',desc:'A 90% handling mark in a showmanship class',v:s=>Math.round(100*Math.max(0,...[0].concat(Object.values((s.ev2&&s.ev2.handling)||{})))),goal:90,r:{g:3,k:1}});

 /* ================================================================= state ================= */
 G.on('state',o=>{
  const c=G.course.get(), S=c&&c.ce;
  o.ev2={filter:FILTER,gauntlet:{season:seasonKey(),route:(T.EVENTS3.find(e=>e.gauntlet)||{}).route,limit:(T.EVENTS3.find(e=>e.gauntlet)||{}).limit},
   arenaShift:letterShift?letterShift.slice():null,reading:!!READ,
   pars:T.EVENTS3.filter(e=>e.route).reduce((a,e)=>{a[e.id]=e.par;return a;},{})};
  if(c){
   o.ev2.hud=CUR.hud; o.ev2.disc=discOf(c.ev).k;
   o.ev2.faults=CUR.fenceFaults; o.ev2.elim=CUR.elim;
   o.ev2.fenceTypes=c.jumps?c.jumps.map(j=>j.fenceType||j.gtKind||j.kind):[];
   if(S&&S.xcModel)o.ev2.xc={opt:+(S.xcOpt||0).toFixed(1),time:CUR.xcTime,jump:CUR.xcJump,total:+(CUR.xcTime+CUR.xcJump).toFixed(1)};
   if(S&&S.kind==='race')o.ev2.race={acc:CUR.raceAcc==null?null:+CUR.raceAcc.toFixed(3),gates:+(S.gateClean==null?1:S.gateClean).toFixed(3),hazards:CUR.hazHits,
    field:GH.on?GH.list.length+1:1,place:CUR.place?CUR.place.place:1,pacers:GH.list.map(g=>({n:g.nm,s:+g.s.toFixed(1),v:+g.v.toFixed(2)}))};
   if(c.dressage)o.ev2.judged={show:!!CUR.show,handling:+CUR.handling.toFixed(3),turnout:+(CUR.turnout0||0).toFixed(3),
    figures:c.figs?c.figs.length:0,holds:c.figs?c.figs.map(f=>f.hold||0):[],diff:c.ev2Diff||null,par:c.par};
   /* the box is its own long-lived mesh now, so the flag reads its visibility as well as the
      per-course furniture the gauntlet's décor still goes through */
   /* Two different facts, reported separately. They were briefly ORed into one field when the
      start box stopped going through addFx, which kept a start-box check passing but made a
      DECOR check — a different suite asking whether the gauntlet still lays its season's
      scenery — true no matter what, since a box is up at every start. */
   o.ev2.startBox=!!(SBOX&&SBOX.visible);      // the start box mesh is standing
   o.ev2.fx=CUR.fx.length>0;                   // course scenery groups are laid
   /* where the rider was put, whether she was carried there at all, and the height of the ground
      under her — enough for a headless check to see the fast travel without reading the scene */
   o.ev2.start=CUR.start||null;
  }
 });

 /* handles for QA and sister packages */
 G.events2={DISCS,discOf,discDetail,obstacleCount,FENCE_TYPES,XC_TYPES,GAUNTLET_SEASONS,gauntletDef,applyGauntletSeason,
  routeLen,fixPars,rewardLine,allowedLine,SCORE_BANDS,reqLine,openCard(id){cardFor=evById(id);if(cardFor)G.ui.open('ev2CardPanel');},
  openSheet(){G.ui.open('ev2SheetPanel');},setFilter(k){FILTER=k;applyFilter();},filter:()=>FILTER,fixRows,applyFilter,
  state:CUR,shiftArena,homeArena,ARENA_HOME,tidyHazards,marshal,marshalTest,findSpot,standable,wet,onWall,snapshotResume,resumeCourse,
  startBox:()=>SBOX,hideBox,ghosts:GH,ghostPlace,playerArc,startLanes,fieldNames,refield,
  /* the last finish's sheet, for the ladder's one result card; the town layout and the ring test
     for anything that wants to know where a class or a start line is allowed to stand */
  result:()=>RESULT,TOWN_LETTERS,townArena,ringOf,inRing,reading:()=>!!READ};
}
