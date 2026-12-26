/* Feature package 'events2-disciplines' — the start line, headless verification.

   Boots ranch3d.html?qa=start-line, waits for the horse, then enters EVERY kind of event in the
   game from the ranch yard and asserts what a PLAYER would see: where the rider is standing when
   the countdown begins, which way she is pointing, the start box standing on the ground under
   her, that the ground is ground and not the river or the inside of a barn, and the line of text
   on screen telling her where she has been taken. Nothing here asks whether a function exists.

   Usage:  QA_URL=http://127.0.0.1:8601 NODE_PATH=$(npm root -g) node tools/qa-start-line.cjs */
const {chromium}=require('playwright');
const QA=require('./qa-platform.cjs');   // the backend comes from the platform, never baked in
const base=(process.env.QA_URL||'http://127.0.0.1:8601').replace(/\/$/,'');
const url=base+'/ranch3d.html?qa=start-line&fresh='+Date.now();
const checks=[];
function check(name,ok,detail){checks.push({name,ok:!!ok,detail});console.log((ok?'PASS ':'FAIL ')+name+(detail!==undefined?' — '+JSON.stringify(detail):''));}
const t0=Date.now();
const stage=s=>console.log('… '+s+' @'+((Date.now()-t0)/1000).toFixed(1)+'s');
let browser=null;
setTimeout(async()=>{console.error('WATCHDOG: no result after 600 s');try{if(browser)await browser.close();}catch(e){}process.exit(3);},600000).unref();

(async()=>{
 browser=await chromium.launch({headless:true,args:['--disable-background-timer-throttling',QA.ANGLE,'--enable-gpu-rasterization','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('dialog',d=>{d.dismiss().catch(()=>{});});
 stage('launch'); await page.goto(url,{waitUntil:'load',timeout:120000}); stage('loaded');
 await page.waitForFunction(()=>window.render_game_to_text&&(()=>{try{const s=JSON.parse(render_game_to_text());return s.graphics&&s.graphics.horseReady&&!s.graphics.horseLoading;}catch(e){return false;}})(),null,{timeout:180000,polling:250});
 stage('horseReady');

 await page.evaluate(()=>{
  const G=window.__features;
  /* #toasts only holds the one on screen and the queue drains on real timers, so keep them all */
  window.__toasts=[]; const t0=G.toast; G.toast=m=>{window.__toasts.push(String(m));return t0(m);};
  /* A horse good enough to be let into every class, and a ribbon at every venue, so no entry gate
     masks a discipline — the Championship Final will not take an entry until the four towns have
     signed you off, and a start line you cannot reach proves nothing. */
  G.save.sync(s=>{const h=s.horses[G.horse.rideIdx()];h.level=14;h.stats=h.stats||{};for(const k of G.tables.STAT_KEYS)h.stats[k]=10;h.bond=95;h.needs=h.needs||{};h.needs.clean=100;
   s.ribbons=s.ribbons||{}; for(const e of G.tables.EVENTS3)if(!e.champ)s.ribbons[e.id]=Math.max(s.ribbons[e.id]||0,3);
   if((s.horses||[]).filter(x=>!x.egg&&!x.foal).length<2)G.horse.grantHorse(s,'bay',{name:'Shadow',src:'qa'});
   const mate=(s.horses||[]).map((x,i)=>({x,i})).filter(o=>o.i!==G.horse.rideIdx()&&!o.x.egg)[0];
   if(mate)mate.x.out=true;});
  G.horse.reloadHorses();
  const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
  const YARD=[-7,9];                                     // where a rider actually stands when she opens 🏆 Events
  window.__sl={
   wrap,YARD,
   ev:id=>G.tables.EVENTS3.find(e=>e.id===id),
   list:()=>G.tables.EVENTS3.map(e=>({id:e.id,town:e.town,disc:e.disc,at:e.at?e.at.slice():null})),
   /* Enter one event from `from` and photograph the moment the countdown starts. */
   async enter(id,opts){
    opts=opts||{};
    const p=G.horse.player, W=G.world, out={id};
    if(G.course.get())G.course.cancelCourse();
    window.advanceTime(60);
    window.__toasts.length=0;
    const from=opts.from||YARD;
    /* Heading matters as much as position now that the package will straighten a rider who is
       standing beside the line facing away from it, so a caller that means 'she is already lined
       up' has to be able to say which way she is pointing. Zero stays the default. */
    p.pos.set(from[0],0,from[1]); p.speed=0; p.heading=opts.heading==null?0:opts.heading; p.y=0; p.vy=0; p.flying=!!opts.flying;
    out.from=from.slice();
    /* the vehicle flag is set and cleared without a frame in between, so no vehicle tick runs */
    if(opts.veh)try{G.worldPkg.veh={kind:'balloon',t:0,dur:45};}catch(e){}
    try{G.course.startCourse(window.__sl.ev(id),1);}catch(e){out.threw=String(e&&e.message||e);}
    if(opts.veh)try{G.worldPkg.veh=null;}catch(e){}
    p.flying=false;
    const c=G.course.get();
    out.started=!!c;
    out.pos=[+p.pos.x.toFixed(2),+p.pos.z.toFixed(2)];
    out.heading=+p.heading.toFixed(3);
    out.moveddist=+Math.hypot(p.pos.x-from[0],p.pos.z-from[1]).toFixed(1);
    const st=JSON.parse(render_game_to_text()).ev2||{};
    out.start=st.start||null; out.startBox=!!st.startBox; out.fx=!!st.fx; out.disc=st.disc||null;
    out.toasts=window.__toasts.slice();
    /* the box itself, as it stands in the scene: eleven white members and one 🏁 START sprite —
       and it is one mesh for the life of the page, so count every one the scene is carrying */
    out.boxes=G.scene.children.filter(o=>o.userData&&o.userData.ev2StartBox).length;
    const g=G.events2.startBox&&G.events2.startBox();
    if(g){let sprites=0,meshes=0;g.traverse(o=>{if(o.isSprite)sprites++;if(o.isMesh)meshes++;});
     out.box={x:+g.position.x.toFixed(2),y:+g.position.y.toFixed(2),z:+g.position.z.toFixed(2),
      rotY:+g.rotation.y.toFixed(3),sprites,meshes,inScene:g.parent===G.scene,visible:g.visible};
     out.boxOffRider=+Math.hypot(g.position.x-p.pos.x,g.position.z-p.pos.z).toFixed(2);}
    else out.box=null;
    /* Can she actually RIDE to it? This suite measured where she was put and never whether she
       could leave, which is how a start line outside the arena's own rail passed ninety-five
       checks while the horse stalled against it with the clock running. Walk the straight line
       and count walls standing across it, ignoring the last 3.5 m, which is the obstacle's own
       footprint. Walls only: a rail spans the whole approach, a collider is gone round. */
    const wallsAcross=(tx,tz)=>{ const W2=G.world; const d=Math.hypot(tx-p.pos.x,tz-p.pos.z);
     if(!(d>0.01))return 0; const stop=Math.max(0,d-3.5), n=Math.max(4,Math.ceil(stop/1.2)); let hit=0;
     for(let i=1;i<=n;i++){ const f=(stop/d)*(i/n), x=p.pos.x+(tx-p.pos.x)*f, z=p.pos.z+(tz-p.pos.z)*f;
      for(const w of (W2.walls||[])){ const dx=w.x2-w.x1,dz=w.z2-w.z1,l2=dx*dx+dz*dz;
       let t=l2>0?((x-w.x1)*dx+(z-w.z1)*dz)/l2:0; t=t<0?0:t>1?1:t;
       if(Math.hypot(x-(w.x1+dx*t),z-(w.z1+dz*t))<1.0){hit++;break;} } }
     return hit; };
    /* the obstacle she is pointed at */
    if(c&&c.jumps&&c.jumps.length){
     const j=c.jumps[0], d=Math.hypot(p.pos.x-j.x,p.pos.z-j.z);
     out.j0=[+j.x.toFixed(2),+j.z.toFixed(2),+j.rotY.toFixed(3)];
     out.distJ0=+d.toFixed(2);
     out.square=+Math.abs(wrap(p.heading-j.rotY)).toFixed(3);
     out.facing=d>0.01?+((Math.sin(p.heading)*(j.x-p.pos.x)+Math.cos(p.heading)*(j.z-p.pos.z))/d).toFixed(3):0;
     /* how far off the middle of the fence she is, measured along its own rails: a fence is
        3.2 m wide, so anything under 1.6 has her between the wings */
     out.offLine=+Math.abs((j.x-p.pos.x)*Math.cos(j.rotY)-(j.z-p.pos.z)*Math.sin(j.rotY)).toFixed(2);
     out.blockedJ0=wallsAcross(j.x,j.z);
     out.nearOther=c.jumps.length>1?+Math.min.apply(null,c.jumps.slice(1).map(q=>Math.hypot(p.pos.x-q.x,p.pos.z-q.z))).toFixed(2):999;
     /* and how far she is from the nearest other fence's RAILS: the segment between its standards,
        which stand 1.6 m either side of its middle, so 1.7 m to their outer faces */
     out.nearOtherRail=c.jumps.length>1?+Math.min.apply(null,c.jumps.slice(1).map(q=>{const lx=p.pos.x-q.x,lz=p.pos.z-q.z,r=q.rotY||0;
      const al=lx*Math.cos(r)-lz*Math.sin(r), ac=lx*Math.sin(r)+lz*Math.cos(r); return Math.hypot(Math.max(0,Math.abs(al)-1.7),ac);})).toFixed(2):999;
    }
    /* whether this start is inside a town's railed ring, and whether she is inside its rail */
    try{ const R=G.events2.ringOf&&G.events2.ringOf(c); out.ring=!!R;
     if(R){ out.ringAt=[R.x,R.z]; out.inRing=G.events2.inRing(R,p.pos.x,p.pos.z,0); } }catch(e){ out.ring=false; }
    /* or the letters she is pointed down */
    if(c&&c.dressage){
     const AL=G.course.ARENA_LETTERS, A=AL.A, C=AL.C;
     out.A=A.slice(); out.C=C.slice();
     out.distA=+Math.hypot(p.pos.x-A[0],p.pos.z-A[1]).toFixed(2);
     out.distC=+Math.hypot(p.pos.x-C[0],p.pos.z-C[1]).toFixed(2);
     out.blockedA=wallsAcross(A[0],A[1]);
     out.AC=+Math.hypot(C[0]-A[0],C[1]-A[1]).toFixed(2);
     const ac=Math.atan2(C[0]-A[0],C[1]-A[1]);
     out.square=+Math.abs(wrap(p.heading-ac)).toFixed(3);
     out.offLine=+Math.abs((A[0]-p.pos.x)*Math.cos(ac)-(A[1]-p.pos.z)*Math.sin(ac)).toFixed(2);
     out.letters=c.letters?c.letters.length:0;
     out.fig0=c.figs&&c.figs[0]?c.figs[0].at:null;
    }
    /* the ground she was put on, measured with the world's own numbers rather than the package's */
    const x=p.pos.x,z=p.pos.z,h=W.groundH(x,z);
    out.groundY=+h.toFixed(2);
    out.river=+Math.abs(z-W.riverZ(x)).toFixed(2);
    out.lake=+Math.hypot(x-20,z-16).toFixed(2);
    out.creek=z<163?+Math.abs(x-W.streamX(z)).toFixed(2):999;
    out.inCollider=(W.colliders||[]).filter(col=>Math.hypot(x-col.x,z-col.z)<col.r+0.4).length;
    out.onWall=(W.walls||[]).filter(w=>{const dx=w.x2-w.x1,dz=w.z2-w.z1,l2=dx*dx+dz*dz;let t=l2>0?((x-w.x1)*dx+(z-w.z1)*dz)/l2:0;t=t<0?0:t>1?1:t;
     return Math.hypot(x-(w.x1+dx*t),z-(w.z1+dz*t))<0.9;}).length;
    out.slope=+Math.max.apply(null,[[3,0],[-3,0],[0,3],[0,-3]].map(d=>Math.abs(W.groundH(x+d[0],z+d[1])-h))).toFixed(2);
    if(out.box)out.boxOnGround=+Math.abs(out.box.y-W.groundH(out.box.x,out.box.z)).toFixed(3);
    /* and the screen */
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const call=document.getElementById('ev2Call'), hud=document.getElementById('courseHud');
    const sheet=document.getElementById('ev2SheetPanel');
    out.sheetShown=!!(sheet&&getComputedStyle(sheet).display!=='none');
    out.callShown=!!(call&&getComputedStyle(call).display!=='none');
    out.call=call?(call.textContent||'').replace(/\s+/g,' ').trim():'';
    out.hudShown=!!(hud&&getComputedStyle(hud).display!=='none');
    return out;
   },
  };
 });
 const enter=(id,opts)=>page.evaluate(a=>window.__sl.enter(a.id,a.opts),{id,opts:opts||null});
 const lined=r=>(r.toasts||[]).some(t=>/^🏁 Lined up at /.test(t));
 const linedAt=(r,town)=>(r.toasts||[]).some(t=>t.indexOf('🏁 Lined up at '+town)===0);
 /* one measurement, reused: was she carried, is she square, is the box under her, is it ground */
 function landing(name,r,opts){
  opts=opts||{};
  /* Travelling a long way is not what makes a start line right — ending up ON it is. The seasonal
     trial is held at the home ranch, five metres from the yard a rider opens 🏆 Events in, so a
     flat 'she moved more than twelve metres' asked the gauntlet to fail for the venue being
     close, and went on passing it while she sat in the yard facing the wrong way. What is
     actually owed: she finishes standing on the start the package recorded, and if she was
     carried to get there she was told she was carried. */
  const atStart=!!r.start&&Math.hypot(r.pos[0]-r.start.x,r.pos[1]-r.start.z)<0.6;
  check(name+' — put on the line, and told about it if she was carried there',
   r.started&&atStart&&(r.moveddist<1||lined(r)),
   {moved:r.moveddist,pos:r.pos,start:r.start?[r.start.x,r.start.z]:null,
    toast:(r.toasts||[]).filter(t=>/Lined up/.test(t))[0]||null});
  check(name+' — a start box is standing on the ground under her, and it is the only one in the scene',
   !!r.box&&r.boxes===1&&r.box.inScene&&r.box.visible&&(r.box.sprites===0&&r.box.meshes>=4||r.box.sprites===1&&r.box.meshes>=10)
   &&r.boxOffRider<1.2&&r.boxOnGround<0.01&&Math.abs(r.box.rotY-r.heading)<0.02,
   {box:r.box,boxes:r.boxes,off:r.boxOffRider,onGround:r.boxOnGround});
  check(name+' — the ground she is on is ground: out of the water, clear of colliders and walls, not a cliff',
   r.river>6&&r.lake>7&&r.creek>4&&r.inCollider===0&&r.onWall===0&&r.slope<3,
   {river:r.river,lake:r.lake,creek:r.creek,collider:r.inCollider,wall:r.onWall,slope:r.slope});
  if(opts.obstacle){
   /* Ten metres is the ideal, not the invariant. Inside a railed arena there is often nowhere
      further back to stand, and a line four metres out that she can ride from beats a textbook
      one on the wrong side of a rail — which is exactly what this check used to wave through.
      So: square, on the approach, far enough to get going, and NOTHING standing across the run. */
   check(name+' — behind the first obstacle, square to it, on its approach, with a clear run to it',
    r.distJ0>=3&&r.distJ0<=24&&r.square<0.02&&r.offLine<=6.1&&r.blockedJ0===0,
    {dist:r.distJ0,squareErr:r.square,offCentre:r.offLine,facing:r.facing,wallsAcross:r.blockedJ0});
   /* Five metres from every other fence's middle is the rule in the open. Inside a town's ring it
      cannot be met: on a ten- to twelve-fence course the ring is 20 x 15 and fence one sits a few
      metres from both the rail and the last fence, so no spot behind it and inside the rail is five
      metres from that fence's middle (Hollowpeak's twelve-fence final measured 2.6 at best). What
      matters there is that she is not standing IN a fence: clear of its rails by 1.75 m or more and
      2.5 m from its middle, which is the package's own in-ring rule (1.8 m off rails it treats as
      1.8 m long either way) with five centimetres for world.js's push-out. */
   check(name+' — the box is not planted on top of another obstacle',
    r.ring?(r.nearOtherRail>=1.75&&r.nearOther>=2.5):r.nearOther>=5,
    {nearest:r.nearOther,nearestRail:r.nearOtherRail,inTownRing:!!r.ring});
  }
  check(name+' — the countdown names the venue on screen',
   r.callShown&&r.hudShown&&r.call.indexOf(opts.town||'')>=0,
   {shown:r.callShown,hud:r.hudShown,call:(r.call||'').slice(0,110)});
 }

 /* ---------------------------------------------------------------- 0. the programme ----- */
 const prog=await page.evaluate(()=>window.__sl.list());
 const byDisc={}; for(const e of prog)byDisc[e.disc]=(byDisc[e.disc]||[]).concat(e.id);
 check('every discipline the game has is on the programme and about to be tested',
  ['jump','xc','race','dressage','show','gauntlet'].every(k=>(byDisc[k]||[]).length),byDisc);

 /* ---------------------------------------------------------------- 0b. on the screen ---- */
 /* Toasts queue and drain on real timers, one at a time, so this is done first: after ninety
    course starts the backlog would be minutes long and this would be reading the boot notices. */
 stage('the line reaches the screen');
 await enter('h1');
 const onScreen=await page.waitForFunction(()=>{
  const t=document.getElementById('toasts');
  /* the HUD skin lifts the leading emoji into its own element, so the space after it is gone
     from textContent — match the words, not the spacing */
  return !!(t&&/🏁\s*Lined up at Cottonwood/.test(t.textContent||''));
 },null,{timeout:120000,polling:200}).then(()=>true).catch(()=>false);
 const toastText=await page.evaluate(()=>((document.getElementById('toasts')||{}).textContent||'').trim());
 check('the line actually reaches the toast on screen, not just the queue',onScreen,toastText);

 /* ---------------------------------------------------------------- 1. show jumping ------ */
 stage('show jumping');
 const h1=await enter('h1');
 landing('show jumping · Cottonwood Welcome Jump',h1,{obstacle:true,town:'Cottonwood'});
 /* This read 'the yard is 100 m+ from the line', which was Cottonwood's distance when world.js let
    the town arenas settle anywhere; they stand at fixed spots now and Cottonwood's ring is 84.8 m
    from the yard. What was always meant: she is carried out of the yard and set down inside the
    Cottonwood ring's rail, and told so — not left in the yard to hack there. */
 check('show jumping · the hack across the valley is gone: she is carried from the yard into the Cottonwood ring',
  h1.moveddist>40&&h1.ring&&h1.inRing&&linedAt(h1,'Cottonwood')&&/first fence is ahead/.test((h1.toasts||[]).join('|')),
  {from:h1.from,to:h1.pos,moved:h1.moveddist,ring:h1.ringAt||null,insideRail:!!h1.inRing});
 const w2=await enter('w2');
 landing('show jumping · Basin Championship Final (12 fences, Hollowpeak)',w2,{obstacle:true,town:'Hollowpeak'});
 const tc=await enter('tc');
 landing('show jumping · Twilight Cup (the ranch arena)',tc,{obstacle:true,town:'Kestrel Basin'});

 /* ---------------------------------------------------------------- 2. races ------------- */
 stage('races');
 const pp=await enter('pp');
 landing('race · Pasture Pony Dash',pp,{obstacle:true,town:'Meadowlark Ranch'});
 /* the race start is the one this file already shipped and it must not have moved: ten metres
    back on gate one's own approach line, or — if the valley scattered a tree onto that spot this
    boot — further back along the very same line, never off to the side of it */
 check('race · the start is still the ten metres behind gate one it always was',
  (Math.abs(pp.distJ0-10)<0.6||(pp.distJ0>10&&pp.offLine<=1.6))&&/first gate is ahead/.test((pp.toasts||[]).join('|')),
  {dist:pp.distJ0,offCentre:pp.offLine});
 const r1=await enter('r1');
 landing('race · Kestrel Grand Loop',r1,{obstacle:true,town:'Kestrel Basin'});
 const bd=await enter('bd');
 landing('race · Coyote Desert Derby',bd,{obstacle:true,town:'Coyote'});
 const wt=await enter('wt');
 landing('race · Hollowpeak Snow Trail',wt,{obstacle:true,town:'Hollowpeak'});

 /* ---------------------------------------------------------------- 3. cross country ----- */
 stage('cross country');
 const a2=await enter('a2');
 landing('cross country · Barleyfold Cross Country',a2,{obstacle:true,town:'Barleyfold'});
 check('cross country · Barleyfold no longer begins 217 units from its first gate',
  a2.distJ0<17&&/first obstacle is ahead/.test((a2.toasts||[]).join('|')),{dist:a2.distJ0});
 const x2=await enter('x2');
 landing('cross country · Hollowpeak Ridge Chase',x2,{obstacle:true,town:'Hollowpeak'});

 /* ---------------------------------------------------------------- 4. the gauntlet ------ */
 stage('gauntlet');
 const gt=await enter('gt');
 landing('gauntlet · the seasonal trial',gt,{obstacle:true,town:'Meadowlark Ranch'});
 check('gauntlet · the line is at the first element of this season\'s own route, and the décor is still laid',
  /first element is ahead/.test((gt.toasts||[]).join('|'))&&gt.fx,
  {toast:(gt.toasts||[]).filter(t=>/Lined up/.test(t))[0]||null,dist:gt.distJ0});

 /* ---------------------------------------------------------------- 5. dressage ---------- */
 stage('dressage');
 const dressIds=prog.filter(e=>e.disc==='dressage').map(e=>e.id);
 const d1=await enter('d1');
 landing('dressage · Cottonwood Preliminary Test',d1,{town:'Cottonwood'});
 /* Seven metres outside A is the ideal, not the invariant — the same lesson the jumping line
    already learned, and here it is not even the same arena twice. world.js runs every away
    venue through findClear() at boot, so how much room there is behind A depends on where the
    valley's scenery let the arena settle that load: measured over four boots Cottonwood's A came
    up at [76,-44] twice and at [131.42,10.89] and [113.72,-112.33] once each. On the cramped
    boots a rail crosses the centre line ~6 m behind A — [72.9,-49.9]→[76.3,-50.9] on one of them
    — putting the textbook spot 0.14 m from a fence with everything further back on the wrong
    side of it, so the search correctly settles 5 m out, inside the rail, dead on the centre line
    and square to C. Demanding six metres asked her to stand on a fence on half the boots. The
    floor that means something is the 3.5 m a figure closes at, which the next check tests on its
    own and which marshalTest now refuses to cross; here, match the 2.5 m the home arena and the
    rest of the programme already use. */
 check('dressage · she is put outside A on the centre line, facing C',
  d1.distA>=2.5&&d1.distA<=20&&d1.square<0.02&&d1.offLine<=6.1&&d1.distC>d1.AC,
  {A:d1.A,C:d1.C,distA:d1.distA,distC:d1.distC,AC:d1.AC,squareErr:d1.square,offCentre:d1.offLine});
 /* This used to read distA>3.5, guarding the free 10/10 that a figure closing on proximity alone
    paid to a rider who began inside its flag. That hole is shut at the other end now —
    tickDressage wants 1.5 m of travel before it will close a figure — which is the only fix that
    also covers a player who parks on A herself and opens 🏆 Events, something no start line can
    prevent. What is left to assert here is that she opens at A and is not put on top of it. */
 check('dressage · she opens at A and is not marshalled onto the letter itself',
  d1.fig0==='A'&&d1.distA>2.5,{fig0:d1.fig0,distA:d1.distA});
 check('dressage · the letters travelled to Cottonwood and she was taken to the letters, not to the ranch',
  Math.hypot(d1.A[0]-2,d1.A[1]+15)>20&&d1.letters>=9,{A:d1.A,letters:d1.letters});
 const d2=await enter('d2');
 landing('dressage · Basin Freestyle (the ranch arena, which never moves)',d2,{town:'Kestrel Basin'});
 check('dressage · the home arena test lines up at the home A',
  Math.hypot(d2.A[0]-2,d2.A[1]+15)<0.1&&d2.distA>=2.5&&d2.distA<=20&&d2.square<0.02&&d2.offLine<=6.1&&d2.blockedA===0,
  {A:d2.A,distA:d2.distA,squareErr:d2.square,offCentre:d2.offLine,wallsAcross:d2.blockedA});
 const dExtra=dressIds.filter(id=>id!=='d1'&&id!=='d2');
 const dRest=[]; for(const id of dExtra)dRest.push(await enter(id));
 check('dressage · every other test in the programme lines up outside its own A too',
  dRest.length>0&&dRest.every(r=>r.started&&r.distA>=2.5&&r.distA<=21&&r.square<0.02&&r.offLine<=6.1&&r.inCollider===0&&r.river>6&&r.blockedA===0&&lined(r)),
  dRest.map(r=>({id:r.id,distA:r.distA,sq:r.square,off:r.offLine,coll:r.inCollider,river:r.river,wallsAcross:r.blockedA})));

 /* ---------------------------------------------------------------- 6. showmanship ------- */
 stage('showmanship');
 const showIds=prog.filter(e=>e.disc==='show').map(e=>e.id);
 const s1=await enter('s1');
 landing('showmanship · Cottonwood Showmanship',s1,{town:'Cottonwood'});
 /* Same Cottonwood rail, same arithmetic: 5 m inside it beats 7 m on top of it. */
 check('showmanship · she is stood outside A facing the judge at C, and told so',
  s1.distA>=2.5&&s1.distA<=20&&s1.square<0.02&&s1.offLine<=6.1&&s1.distC>s1.AC&&/the judge is waiting at C/.test((s1.toasts||[]).join('|')),
  {distA:s1.distA,squareErr:s1.square,offCentre:s1.offLine,toast:(s1.toasts||[]).filter(t=>/Lined up/.test(t))[0]||null});
 check('showmanship · the turnout is still taken and the judge\'s card is on screen behind the line',
  (s1.toasts||[]).some(t=>/^🧼 Turnout/.test(t))&&s1.sheetShown,
  {sheet:s1.sheetShown,toasts:(s1.toasts||[]).slice(0,4)});
 const sRest=[]; for(const id of showIds.filter(i=>i!=='s1'))sRest.push(await enter(id));
 check('showmanship · Barleyfold and Hollowpeak line up at their own arenas, on solid ground',
  sRest.length>=2&&sRest.every(r=>r.started&&r.distA>=6&&r.distA<=21&&r.square<0.02&&r.offLine<=6.1&&r.inCollider===0&&r.onWall===0&&r.river>6&&r.slope<3&&lined(r)),
  sRest.map(r=>({id:r.id,pos:r.pos,distA:r.distA,off:r.offLine,coll:r.inCollider,slope:r.slope})));

 /* ---------------------------------------------------------------- 7. every venue ------- */
 stage('every venue');
 const all=[h1,w2,tc,pp,r1,bd,wt,a2,x2,gt,d1,d2,s1].concat(dRest,sRest);
 const towns={}; for(const r of all)if(r.started)towns[(prog.find(e=>e.id===r.id)||{}).town]=true;
 check('every town that hosts an event was entered and landed on standable ground',
  ['Cottonwood','Barleyfold','Coyote','Hollowpeak','Kestrel Basin','Meadowlark Ranch'].every(t=>towns[t])
  &&all.every(r=>r.started&&r.inCollider===0&&r.onWall===0&&r.river>6&&r.lake>7&&r.creek>4&&r.slope<3),
  {towns:Object.keys(towns),bad:all.filter(r=>r.inCollider||r.onWall||r.river<=6||r.lake<=7||r.creek<=4||r.slope>=3).map(r=>({id:r.id,pos:r.pos,coll:r.inCollider,wall:r.onWall,river:r.river,slope:r.slope}))});
 /* stepping off the line is the last thing the search spends, so it should be spending it almost
    never: a valley that needed it on half the programme would mean the ideal is wrong */
 check('the line is what she is given: all but a couple of the programme start dead on the approach',
  all.filter(r=>r.offLine!=null&&r.offLine<0.01).length>=all.length-2,
  all.map(r=>({id:r.id,off:r.offLine})).filter(r=>!(r.off<0.01)));
 check('every event in the programme carried her and built exactly one start box',
  all.every(r=>r.started&&lined(r)&&r.boxes===1&&r.startBox),
  all.filter(r=>!(r.started&&lined(r)&&r.boxes===1)).map(r=>({id:r.id,boxes:r.boxes,started:r.started})));

 /* ---------------------------------------------------------------- 8. the guards -------- */
 stage('guards');
 const guards=await page.evaluate(async()=>{
  const G=window.__features,S=window.__sl,p=G.horse.player,out={};
  /* already at the line: she is not shuffled two metres sideways for the sake of it. She is put
     down beside it pointing the way the line points, which is the rider this guard is for — one
     who rode up to the start herself. Pointing the other way is not 'already at the line', and
     the package now turns that rider round rather than starting her backwards. */
  const first=await S.enter('pp');
  const at=first.pos.slice();
  const near=await S.enter('pp',{from:[at[0]+4,at[1]+3],heading:first.heading});
  out.nearPos=near.pos.slice(); out.nearFrom=[at[0]+4,at[1]+3];
  out.nearMoved=near.moveddist; out.nearToast=(near.toasts||[]).some(t=>/Lined up/.test(t));
  out.nearBox=!!near.box;
  /* flying on purpose */
  const fly=await S.enter('pp',{flying:true});
  out.flyMoved=fly.moveddist; out.flyToast=(fly.toasts||[]).some(t=>/Lined up/.test(t)); out.flyBox=!!fly.box;
  /* a passenger on the balloon is not the one steering */
  const veh=await S.enter('pp',{veh:true});
  out.vehMoved=veh.moveddist; out.vehToast=(veh.toasts||[]).some(t=>/Lined up/.test(t)); out.vehBox=!!veh.box;
  if(G.course.get())G.course.cancelCourse();
  window.advanceTime(60);
  return out;
 });
 check('a rider already at the line is left where she is standing, and is not told she was moved',
  guards.nearMoved<0.01&&!guards.nearToast&&guards.nearBox,guards);
 check('a rider who is flying is left flying',
  guards.flyMoved<0.01&&!guards.flyToast&&guards.flyBox,{moved:guards.flyMoved,toast:guards.flyToast});
 check('a passenger aboard the balloon is not yanked off it',
  guards.vehMoved<0.01&&!guards.vehToast&&guards.vehBox,{moved:guards.vehMoved,toast:guards.vehToast});

 /* ---------------------------------------------------------------- 9. the companion ----- */
 stage('the companion');
 const comp=await page.evaluate(async()=>{
  const G=window.__features,S=window.__sl,out={};
  const sv=G.save.fresh(), me=G.horse.rideIdx();
  const mate=(sv.horses||[]).map((h,i)=>({h,i})).filter(o=>o.i!==me&&!o.h.egg)[0];
  if(!mate){out.skip=true;return out;}
  G.save.sync(s=>{s.horses[mate.i].out=true;s.companion=s.horses[mate.i].id;});
  G.horse.reloadHorses();
  await new Promise(r=>setTimeout(r,900));               // world.js re-finds the companion twice a second
  const find=()=>{const H=G.horse;for(const a of H.herd()){const hh=H.myHorses[a.idx];if(hh&&hh.id===G.save.fresh().companion)return a;}return null;};
  const a0=find(); out.found=!!a0;
  if(!a0)return out;
  const r=await S.enter('w2');                            // the far side of the valley
  out.rider=r.pos.slice();
  out.gapBefore=+Math.hypot(a0.pos.x-r.pos[0],a0.pos.z-r.pos[1]).toFixed(1);
  for(let i=0;i<40;i++){window.advanceTime(100);await new Promise(rr=>requestAnimationFrame(rr));}
  const a1=find();
  out.gapAfter=a1?+Math.hypot(a1.pos.x-G.horse.player.pos.x,a1.pos.z-G.horse.player.pos.z).toFixed(1):null;
  if(G.course.get())G.course.cancelCourse();
  window.advanceTime(60);
  return out;
 });
 check('the companion catches up to the start line through the game\'s own fast-travel snap',
  comp.skip||(comp.found&&comp.gapBefore>60&&comp.gapAfter!=null&&comp.gapAfter<25),comp);

 /* ---------------------------------------------------------------- 10. nothing broke ---- */
 stage('the round still rides');
 const ride=await page.evaluate(async()=>{
  const G=window.__features,S=window.__sl,out={};const p=G.horse.player,R=G.horse.RIG();
  /* the same crossing the sister suite uses for a clean round, met near the top of the arc */
  async function clean(){
   G.hidePanels();
   G.save.sync(s=>{if(s.ribbonGold)delete s.ribbonGold.h1;if(s.bestAcc)delete s.bestAcc.h1;});
   await S.enter('h1');
   window.advanceTime(4200);                              // past the countdown, from the start box
   const c=G.course.get();
   out.startedFromBox=!!c&&c.started;
   out.startedAt=out.startedAt||(c?[+p.pos.x.toFixed(1),+p.pos.z.toFixed(1)]:null);
   for(let n=0;n<40&&G.course.get();n++){
    const cc=G.course.get(), j=cc.jumps[cc.idx]; if(!j)break;
    for(const d of[-2.4,-1.0,-0.4,0.4,1.0,2.4]){
     p.pos.set(j.x+Math.sin(j.rotY)*d,0,j.z+Math.cos(j.rotY)*d);
     if(R.heroMotion)R.heroJumpAge=0.9; else {p.y=1.1;p.vy=0.1;}
     p.speed=7; window.advanceTime(20);
    }
    if(!R.heroMotion){p.y=0;p.vy=0;}
   }
   await new Promise(r=>setTimeout(r,200));
   return !!(G.save.fresh().ribbonGold||{}).h1;
  }
  /* one fence met a frame early is a rider's bad luck, not a regression: ride it twice */
  out.tries=1; if(!await clean()){out.tries=2; if(G.course.get())G.course.cancelCourse(); window.advanceTime(60); await clean();}
  const sv=G.save.fresh();
  out.gold=!!(sv.ribbonGold||{}).h1; out.acc=(sv.bestAcc||{}).h1;
  const live=G.course.get();
  out.stillRunning=!!live; out.idx=live?live.idx:null; out.lap=live&&live.ce?live.ce.lap:null;
  out.grades=live&&live.ce?live.ce.grades.slice():((G.events2.state.c&&G.events2.state.c.ce)?G.events2.state.c.ce.grades.slice():null);
  out.faults=G.events2.state.fenceFaults; out.elim=G.events2.state.elim; out.toastsTail=(window.__toasts||[]).slice(-6);
  const rp=document.getElementById('ev2ResultPanel');
  out.resultDisplay=rp?rp.style.display:null;
  out.result=rp?(rp.textContent||'').replace(/\s+/g,' '):'';
  if(G.course.get())G.course.cancelCourse();
  window.advanceTime(60);
  return out;
 });
 check('a tidy round ridden from the new start line still earns the gold ribbon',
  ride.startedFromBox&&ride.gold&&ride.acc>=0.95&&/gold ribbon/.test(ride.result),
  {gold:ride.gold,acc:ride.acc,tries:ride.tries,startedAt:ride.startedAt,faults:ride.faults,
   grades:ride.grades,elim:ride.elim,result:(ride.result||'').slice(0,160)});

 /* ---------------------------------------------------------------- 10b. restart, field, call */
 stage('restart, field and the call');
 const rf=await page.evaluate(async()=>{
  const G=window.__features,S=window.__sl,p=G.horse.player,out={};
  const pos=()=>[+p.pos.x.toFixed(2),+p.pos.z.toFixed(2)];
  /* a race given up a stride after gate one rang, entered again from where she stopped: two metres
     short of gate one and facing down the line, which is inside the twelve-metre courtesy */
  await S.enter('pp'); window.advanceTime(4200);
  let c=G.course.get(); const j=c.jumps[0], dx=Math.sin(j.rotY), dz=Math.cos(j.rotY);
  const short=await S.enter('pp',{from:[+(j.x-dx*2).toFixed(2),+(j.z-dz*2).toFixed(2)],heading:j.rotY});
  window.advanceTime(4200); c=G.course.get();
  out.short={lined:(short.toasts||[]).some(t=>/Lined up/.test(t)),dist:short.distJ0,idxAtGo:c?c.idx:null,started:!!(c&&c.started)};
  const past=await S.enter('pp',{from:[+(j.x+dx*3).toFixed(2),+(j.z+dz*3).toFixed(2)],heading:j.rotY});
  window.advanceTime(4200); c=G.course.get();
  out.past={lined:(past.toasts||[]).some(t=>/Lined up/.test(t)),dist:past.distJ0,idxAtGo:c?c.idx:null,started:!!(c&&c.started)};
  /* the field, during the count and just after GO */
  const rr=await S.enter('rr'); c=G.course.get();
  const g0=c.jumps[0], hx=Math.sin(p.heading), hz=Math.cos(p.heading), ax=Math.cos(p.heading), az=-Math.sin(p.heading);
  const rel=o=>{const lx=o.position.x-p.pos.x, lz=o.position.z-p.pos.z; return {along:+(lx*hx+lz*hz).toFixed(2),side:+(lx*ax+lz*az).toFixed(2),fromOrigin:+Math.hypot(o.position.x,o.position.z).toFixed(1)};};
  const GH=G.events2.ghosts;
  out.field={n:GH.list.length,rider:pos(),count:GH.list.map(g=>rel(g.parts.group))};
  const riderToGate=Math.hypot(p.pos.x-g0.x,p.pos.z-g0.z);
  window.advanceTime(3800);                                // the count, and a fifth of a second of the race
  c=G.course.get();
  out.field.started=!!(c&&c.started);
  out.field.riderToGate=+riderToGate.toFixed(2);
  out.field.atGo=GH.list.map(g=>+Math.hypot(g.parts.group.position.x-g0.x,g.parts.group.position.z-g0.z).toFixed(2));
  /* the story's grey filly followed a new rider onto the course and stood at her shoulder on the
     start line, among the field; while a course is up she waits out of it */
  {const f=G.storyQuests&&G.storyQuests.foal&&G.storyQuests.foal(), st=rr.start;
   out.foal=f?{shown:!!(f.group.visible&&f.group.parent),dStart:st?+Math.hypot(f.x-st.x,f.z-st.z).toFixed(1):null}:null;}
  /* a crowded start never stands two of the field in one lane */
  {const L=G.events2.startLanes(c,16).map(l=>+l.lat.toFixed(2)); out.lanes={n:L.length,distinct:new Set(L).size};}
  /* A rider who walked up to the line herself is left where she stands, up to twelve metres from the
     box: fourteen metres back on the line, the field must be level with her, not four metres up the
     track, and nobody stands on her spot. The same a lane-width to one side. */
  out.walked=[];
  for(const [back,side] of [[14,0],[11.5,4.4]]){
   const ax2=Math.cos(g0.rotY), az2=-Math.sin(g0.rotY), gx=Math.sin(g0.rotY), gz=Math.cos(g0.rotY);
   const w=await S.enter('rr',{from:[+(g0.x-gx*back+ax2*side).toFixed(2),+(g0.z-gz*back+az2*side).toFixed(2)],heading:g0.rotY});
   const hx2=Math.sin(p.heading), hz2=Math.cos(p.heading), sx=Math.cos(p.heading), sz=-Math.sin(p.heading);
   out.walked.push({moved:w.start&&w.start.moved,field:G.events2.ghosts.list.map(g=>{const o=g.parts.group.position,lx=o.x-p.pos.x,lz=o.z-p.pos.z;return {along:+(lx*hx2+lz*hz2).toFixed(2),side:+(lx*sx+lz*sz).toFixed(2)};})});
  }
  /* Hollowpeak's twelve-fence round: the ring tiers put its start line five metres from fence one.
     Starting again from exactly where she was put, with the horse still walking, must leave her
     there: no second move, no zeroed speed, no second 'Lined up'. */
  {const a=await S.enter('w2'); const cw=G.course.get(), j1=cw&&cw.jumps[0];
   out.w2={along:a.start&&j1?+(-((a.start.x-j1.x)*Math.sin(j1.rotY)+(a.start.z-j1.z)*Math.cos(j1.rotY))).toFixed(2):null};
   window.__toasts.length=0; p.speed=3; G.course.cancelCourse(); G.course.startCourse(S.ev('w2'),1);
   const s2=JSON.parse(render_game_to_text()).ev2.start;
   out.w2.moved=s2?s2.moved:null; out.w2.speed=+p.speed.toFixed(1); out.w2.lined=window.__toasts.some(t=>/Lined up/.test(t));}
  if(G.course.get())G.course.cancelCourse();
  window.advanceTime(60);
  return out;
 });
 check('a restart from two metres short of gate one puts her back on the line, and gate one is still to ride at GO',
  rf.short.lined&&rf.short.dist>=6&&rf.short.started&&rf.short.idxAtGo===0,rf.short);
 check('a restart from past gate one puts her back behind it, and gate one is still to ride at GO',
  rf.past.lined&&rf.past.dist>=6&&rf.past.started&&rf.past.idxAtGo===0,rf.past);
 /* they used to stand at the world origin (the ranch arena) for the whole count and appear at gate
    one, 14-17 m up the track, at GO */
 check('the pace-setters stand on her line for the count, in lanes beside the start box, not at the ranch arena',
  rf.field.n>=2&&rf.field.count.every(g=>Math.abs(g.along)<0.6&&Math.abs(g.side)>=3.8&&Math.abs(g.side)<=14&&g.fromOrigin>5),rf.field);
 check('at GO the field rides from the start line: nobody is handed a head start up the track',
  rf.field.started&&rf.field.atGo.every(d=>d>rf.field.riderToGate-4),{riderToGate:rf.field.riderToGate,fieldToGate:rf.field.atGo});
 check('a crowded start line never stands two of the field in one lane',rf.lanes.n===16&&rf.lanes.distinct===16,rf.lanes);
 check('a rider left where she walked up to, behind the box, has the field level with her and nobody on her spot',
  rf.walked.length===2&&rf.walked.every(w=>w.moved===false&&w.field.length>=2&&w.field.every(g=>Math.abs(g.along)<0.6&&Math.abs(g.side)>=3.8)),rf.walked);
 check('starting again on a start line five metres from fence one leaves her where she was put, still walking, with no second toast',
  rf.w2.along!=null&&rf.w2.moved===false&&rf.w2.speed>=2.9&&!rf.w2.lined,rf.w2);
 check('the story filly does not stand on the start line or ride the course with her',!rf.foal||!rf.foal.shown,rf.foal);

 /* ---------------------------------------------------------------- 10c. the call on screen */
 /* What covers gate one while the count runs. The call used to be hung under the course readout with
    a 110 px numeral under it; with the riding camera raised, gate one stands higher on the screen and
    the numeral sat on the top of its gold ring and the arrow over it, and on a phone the one-line call
    lay across the ring, its number sign and the arrow. Measured here against gate one's ring, sign and
    arrow as the camera projects them, and against the readout, the map and any message on screen. */
 function callShot(){
  const G=window.__features, THREE=G.THREE, cam=G.camera, c=G.course.get();
  const R=e=>{ if(typeof e==='string')e=document.getElementById(e); if(!e)return null; const cs=getComputedStyle(e);
   if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<0.05)return null; const b=e.getBoundingClientRect(); if(!(b.width>0&&b.height>0))return null;
   /* what is seen: a message inside a message box that has been faded out (se-hud hides the box rather than let a message sit on the track) is not on screen */
   for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement){const qs=getComputedStyle(q);if(qs.display==='none'||+qs.opacity<0.05)return null;}
   return {l:Math.round(b.left),t:Math.round(b.top),r:Math.round(b.right),b:Math.round(b.bottom),h:Math.round(b.height)}; };
  const P=o=>{ if(!o)return null; o.updateMatrixWorld(true); const bx=new THREE.Box3().setFromObject(o); if(bx.isEmpty())return null; let l=1e9,t=1e9,r=-1e9,b=-1e9;
   for(const X of [bx.min.x,bx.max.x])for(const Y of [bx.min.y,bx.max.y])for(const Z of [bx.min.z,bx.max.z]){ const v=new THREE.Vector3(X,Y,Z).project(cam); if(v.z>1)continue;
    const sx=(v.x+1)/2*innerWidth, sy=(1-v.y)/2*innerHeight; l=Math.min(l,sx); t=Math.min(t,sy); r=Math.max(r,sx); b=Math.max(b,sy); }
   return l<r?{l:Math.round(l),t:Math.round(t),r:Math.round(r),b:Math.round(b)}:null; };
  const j=c&&c.jumps&&c.jumps[0]; let sign=null; if(j)j.g.children.forEach(k=>{ if(k.isSprite&&!sign)sign=k; });
  const call=document.getElementById('ev2Call'), n=call&&call.querySelector('.ev2n'), cd=document.getElementById('countdown');
  const o={call:R('ev2Call'),hud:R('courseHud'),numeral:R('countdown'),mini:R('mini'),toast:[...document.querySelectorAll('#toasts > *')].map(R).filter(Boolean),
   ring:j&&P(j.ring),sign:P(sign),arrow:G.course.arrow&&G.course.arrow.visible?P(G.course.arrow):null,
   count:n?n.textContent:null,fontPx:call?parseFloat(getComputedStyle(call).fontSize):0,numeralPx:cd?parseFloat(getComputedStyle(cd).fontSize):0,w:innerWidth,h:innerHeight};
  const ov=(a,b)=>!!(a&&b&&Math.min(a.r,b.r)-Math.max(a.l,b.l)>0&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>0);
  const mine={call:o.call,numeral:o.numeral}; o.toast.forEach((t,i)=>{mine['message'+i]=t;});
  o.hits=[];
  for(const k in mine)for(const g of ['ring','sign','arrow','hud','mini'])if(ov(mine[k],o[g]))o.hits.push(k+' over '+g);
  o.toast.forEach((t,i)=>{ if(ov(t,o.call))o.hits.push('message'+i+' over call'); if(ov(t,o.numeral))o.hits.push('message'+i+' over numeral'); });
  if(ov(o.call,o.numeral))o.hits.push('numeral over call');
  return o;
 }
 stage('the call on screen');
 const desk=await page.evaluate(async()=>{
  const G=window.__features,S=window.__sl; await S.enter('pp'); window.advanceTime(1600);   // into the count, once the camera has swung in behind her (it takes about a second and a half after she is carried)
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 });
 const deskShot=await page.evaluate(callShot);
 await page.evaluate(()=>{const G=window.__features;if(G.course.get())G.course.cancelCourse();window.advanceTime(60);});
 check('the countdown call is in the top band under the course readout, the count stands level with it at its left, and none of it covers gate one\'s ring, its number or the arrow',
  !!deskShot.call&&!!deskShot.hud&&deskShot.call.t>=deskShot.hud.b&&deskShot.call.b<deskShot.h*0.3
  &&!!deskShot.numeral&&deskShot.numeral.r<=deskShot.call.l+1&&deskShot.numeral.t<deskShot.call.b&&deskShot.numeral.b>deskShot.call.t
  &&deskShot.numeralPx>=60&&deskShot.numeralPx<=72&&!!deskShot.ring&&!!deskShot.arrow&&deskShot.hits.length===0,deskShot);

 /* A phone held upright has no sky under the readout, so the call goes up beside the map, above the
    readout, carrying the count itself; a phone on its side is shorter still, so the call is one line
    in the strip of sky across the top. Neither draws the big numeral, and a message never lies across
    the readout or the call. */
 const onPhone=async(vp,tag)=>{
  const ctx=await browser.newContext(Object.assign({isMobile:true,hasTouch:true},vp));
  const pg=await ctx.newPage();
  pg.on('pageerror',e=>errors.push(tag+' PAGEERROR '+e.message));
  pg.on('dialog',d=>{d.dismiss().catch(()=>{});});
  await pg.goto(base+'/ranch3d.html?qa=start-line-'+tag+'&fresh='+Date.now(),{waitUntil:'load',timeout:120000});
  await pg.waitForFunction(()=>window.render_game_to_text&&(()=>{try{const s=JSON.parse(render_game_to_text());return s.graphics&&s.graphics.horseReady&&!s.graphics.horseLoading;}catch(e){return false;}})(),null,{timeout:180000,polling:250});
  const out={};
  for(const id of ['rr','pp']){
   await pg.evaluate(id=>{
    const G=window.__features,p=G.horse.player;
    try{const c=document.getElementById('seChar');if(c&&c.classList.contains('on')&&G.wardrobe)G.wardrobe.closeChar();}catch(e){}
    if(G.course.get())G.course.cancelCourse(); window.advanceTime(60);
    p.pos.set(-7,0,9); p.heading=0; p.speed=0;
    G.course.startCourse(G.tables.EVENTS3.find(e=>e.id===id),1); window.advanceTime(1600);
   },id);
   await pg.waitForTimeout(300);                          // the first message of the round is up on its real timer
   const o=await pg.evaluate(callShot);
   o.goWord=await pg.evaluate(()=>{const G=window.__features;window.advanceTime(1700);const n=document.querySelector('#ev2Call .ev2n');const w=n?n.textContent:null;
    if(G.course.get())G.course.cancelCourse(); window.advanceTime(60); return w;});
   out[id]=o;
  }
  await ctx.close();
  return out;
 };
 const phone=await onPhone({viewport:{width:390,height:844}},'phone').catch(e=>({err:String(e&&e.message||e)}));
 check('on a phone the call is up in the sky beside the map, above the course readout, carrying the count, with no numeral, and neither it nor a message covers gate one\'s ring, its number, the arrow or the readout',
  !phone.err&&['rr','pp'].every(k=>{const o=phone[k];return o&&!!o.call&&!!o.hud&&!!o.mini&&o.call.l>=o.mini.r&&o.call.b<=o.hud.t&&o.call.h<=o.fontPx*1.35*2+18
   &&!o.numeral&&/^[1-4]$/.test(o.count||'')&&o.goWord==='GO!'&&!!o.ring&&!!o.arrow&&o.hits.length===0;}),phone);
 const side=await onPhone({viewport:{width:844,height:390}},'landscape').catch(e=>({err:String(e&&e.message||e)}));
 check('on a phone on its side the call is one line in the sky across the top, carrying the count, with no numeral, clear of the map, the readout, gate one\'s ring, its number, the arrow and any message',
  !side.err&&['rr','pp'].every(k=>{const o=side[k];return o&&!!o.call&&o.call.h<=o.fontPx*1.35+14&&o.call.b<o.h*0.2
   &&!o.numeral&&/^[1-4]$/.test(o.count||'')&&o.goWord==='GO!'&&!!o.ring&&!!o.arrow&&o.hits.length===0;}),side);

 /* ---------------------------------------------------------------- 11. errors ----------- */
 check('no console or page errors',errors.length===0,errors.slice(0,5));

 const bad=checks.filter(c=>!c.ok);
 console.log('');
 console.log(bad.length?('FAILED '+bad.length+'/'+checks.length):('ALL '+checks.length+' CHECKS PASSED')+' in '+((Date.now()-t0)/1000).toFixed(1)+'s');
 await browser.close();
 process.exit(bad.length?1:0);
})().catch(async e=>{console.error(e);try{if(browser)await browser.close();}catch(x){}process.exit(2);});
