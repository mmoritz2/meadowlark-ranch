/* Bo's workbench, played in the real game: wool from the pasture rails, the letter, the horse at the rail wearing every choice, making,
   putting on, changing, unpicking, the colours that come from the herbs, and the way there from far away. On a computer, a telephone lying
   down and one standing up (QA_SIZE=desk|phone|tall). */
const fs=require('node:fs'),path=require('node:path'),QA=require('./qa-platform.cjs');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-bench');fs.mkdirSync(out,{recursive:true});
const SIZE=process.env.QA_SIZE||'desk',V={desk:[1280,800],phone:[844,390],tall:[390,844]}[SIZE],HAND=SIZE!=='desk';
const HELP=()=>{const G=__features,P=G.horse.player;
 window.__run=async(sec,step=.05)=>{for(let t=0;t<sec-1e-6;t+=step)advanceTime(step*1000);await new Promise(f=>setTimeout(f,0));};
 window.__put=(x,z,h=0)=>{P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};
 window.__fresh=()=>{G.save.sync(s=>{s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(4,s.story.idx||0);s.builderBonus=999;s.coins=5000;for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;});G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';G.time.setDay(.42);G.weather?.hold?.('clear',9999);};
 window.__see=async(f,n=160)=>{for(let i=0;i<n;i++){if(f())return true;await __run(.12);await new Promise(r=>setTimeout(r,120));}return false;};
 window.__pieces=()=>{const r=G.onFoot.parked?.rig||G.horse.RIG();return Object.values(r?._tackWorn||{}).map(p=>p.catalogId||p.id);};};
(async()=>{
 const b=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']}),bad=[],errors=[];let n=0,v;
 const check=(name,ok,seen)=>{n++;console.log((ok?'PASS ':'FAIL ')+name+(ok?'':'   '+JSON.stringify(seen)));if(!ok)bad.push(name);};
 const c=await b.newContext({viewport:{width:V[0],height:V[1]},...(HAND?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{})}),p=await c.newPage();p.on('pageerror',e=>errors.push(String(e).slice(0,240)));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load resource|AudioContext/.test(m.text()))errors.push(m.text().slice(0,240));});
 const open=async()=>{await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&season=sun&emoji=0&feast=off'+(HAND?'&small':''),{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.__features?.bench&&!document.getElementById('load'),null,{timeout:180000,polling:500});await p.waitForFunction(()=>__features.horse.RIG()?.ready,null,{timeout:120000,polling:500});await p.evaluate(HELP);await p.evaluate(h=>{if(h)document.body.classList.add('touch');__fresh();},HAND);};
 const pic=async k=>{await p.waitForTimeout(500);await p.screenshot({path:path.join(out,SIZE+'-'+k+'.jpg'),type:'jpeg',quality:90});};
 const click=async s=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded().catch(()=>{});if(HAND)await l.tap({timeout:8000});else await l.click({timeout:8000});await p.waitForTimeout(160);};
 try{
  await open();
  /* ---- wool ---- */
  v=await p.evaluate(async()=>{const G=__features,B=G.bench;B.reread();B.post();B.post();__put(-60,-10,1.4);await __run(1);const was=B.kept().wool,[x,z]=B.B.TUFTS[0];const ids=(G.save.fresh().inbox||[]).filter(l=>l.id==='bench-open');const all=B.wool?.userData.on.filter(Boolean).length;
   __put(x,z>0?z-2:z+2,1.57);await __run(1.2);const one=B.kept().wool,chip=document.getElementById('bnChip');return {was,one,all,letters:ids.length,from:ids[0]?.from,chip:chip.classList.contains('on')?chip.innerText:'',n:B.B.TUFTS.length};});
  check('wool hangs on the rails, riding by picks a handful, and Bo has written once',v.one===v.was+2&&v.all===v.n&&v.letters===1&&v.from==='Bo'&&/Wool/.test(v.chip),v);await pic('1-wool');
  v=await p.evaluate(async()=>{const G=__features,B=G.bench,[x,z]=B.B.TUFTS[0];__put(-60,-10,1.4);await __run(.5);__put(x,z>0?z-2:z+2,1.57);await __run(1);const again=B.kept().wool;for(const [a,b] of B.B.TUFTS.slice(1)){__put(a,b,0);P2();await __run(.15);}function P2(){}await __run(1);return {again,end:B.kept().wool,left:B.wool.userData.on.filter(Boolean).length};});
  check('what is picked is gone for today; the whole round fills the basket',v.again===2&&v.end===40&&v.left===0,v);

  /* ---- the workshop ---- */
  v=await p.evaluate(async()=>{const G=__features,B=G.bench,a=B.B.at([-3.2,5.6]);__put(a.x,a.z,B.B.BENCH.turn+2);const got=await __see(()=>B.shed?.root.visible&&B.stood,220);const q=B.B.at([0,3.4]);__put(q.x,q.z,0);await __run(1);return {got,stood:B.stood?.id,label:document.getElementById('ctx')?.innerText||''};});
  check('the workshop stands in Cottonwood with a saddle on its stand, and one is asked to the bench',v.got&&/^own_saddle_/.test(v.stood||'')&&/make your own tack/i.test(v.label),v);
  v=await p.evaluate(async()=>{const P=__features.horse.player,ends=[];for(const [x,z,h] of [[63.2,-29,Math.PI],[70,-35.9,-Math.PI/2],[63.2,-43,0]]){__put(x,z,h);for(let i=0;i<70;i++){P.speed=4;P.heading=h;advanceTime(50);}ends.push([P.pos.x,P.pos.z]);}return ends;});
  check('nobody rides through the walls or the bench of the workshop',v[0][1]>-34.6&&v[1][0]>65.3&&v[2][1]<-37.9,v);
  v=await p.evaluate(async()=>{const G=__features,B=G.bench,own=JSON.stringify(G.horse.ridden().gear);const ok=B.open('pad');const on=await __see(()=>B.page?.on&&B.work?.t>1.4&&!G.onFoot.leading,140);await __run(1);const r=B.B.at([B.B.RAIL.x,B.B.RAIL.z]),e=G.onFoot.parked;return {ok,on,foot:G.onFoot.on,far:e&&Math.hypot(e.x-r.x,e.z-r.z),trying:Object.keys(B.trying||{}),same:JSON.stringify(G.horse.ridden().gear)===own,wool:B.kept().wool,pieces:__pieces(),body:document.body.classList.contains('bn-page')};});
  check('the horse stands at the rail and wears what lies on the table, without owning it',v.ok&&v.on&&v.foot&&v.far<1.2&&v.trying.sort().join()==='pad,saddle'&&!v.pieces.some(i=>/saddle/.test(i))&&v.same&&v.pieces.some(i=>/^own_pad_/.test(i))&&v.body,v);
  check('the first time Bo fills the basket',v.wool===52,v.wool);await pic('2-bench');
  v=await p.evaluate(()=>{const G=__features,e=G.onFoot.parked,T=G.THREE,q=new T.Vector3(e.x,G.world.groundH(e.x,e.z)+1.2,e.z).project(G.camera),[w,h]=G.bench.page.covers();return {x:q.x,y:q.y,z:q.z,w,h,mid:[-w,h]};});
  check('the horse stands in the open half of the picture',v.z<1&&Math.abs(v.x-v.mid[0])<.35&&Math.abs(v.y-v.mid[1])<.45,v);
  /* ---- choosing ---- */
  const before=await p.evaluate(()=>__features.bench.O.idOf(__features.bench.work.c));
  await click('#bnPage [data-bn^="group:print"]');await click('#bnPage [data-bn="set:print.5"]');await p.evaluate(()=>__run(1));
  v=await p.evaluate(()=>{const B=__features.bench;return {id:B.O.idOf(B.work.c),print:B.work.c.print,worn:__pieces()};});
  check('another cloth print: the horse wears it a moment later',v.id!==before&&v.print===5&&v.worn.includes(v.id),v);await pic('3-print');
  v=await p.evaluate(()=>{const B=__features.bench,i=B.O.CLOTH.findIndex(c=>c.from);return {i,from:B.O.CLOTH[i].from};});
  await click('#bnPage [data-bn^="group:cloth"]');await click(`#bnPage [data-bn="set:cloth.${v.i}"]`);await p.evaluate(()=>__run(.6));
  v=await p.evaluate(()=>{const B=__features.bench,t=document.getElementById('bnPage').innerText,g=document.querySelector('#bnPage [data-bn^="herb:"]');return {t,show:g?.textContent,make:document.querySelector('#bnPage [data-bn="make"]')?.disabled??'none'};});
  check('a colour of Marta’s herbs can be looked at, and the page says where it comes from',/dyed with/.test(v.t)&&/where it grows/i.test(v.show||'')&&v.make!==false,v);await pic('4-locked');
  v=await p.evaluate(async()=>{const G=__features,B=G.bench,was=JSON.stringify([G.save.fresh().tack.length,G.save.fresh().coins,B.kept()]);B.act('make');await __run(.3);return {same:JSON.stringify([G.save.fresh().tack.length,G.save.fresh().coins,B.kept()])===was};});
  check('and it cannot be made before it is found',v.same,v);
  await click('#bnPage [data-bn="set:cloth.3"]');await p.evaluate(()=>__run(.6));
  const cost=await p.evaluate(()=>{const G=__features,B=G.bench;return {...B.O.costOf(B.work.c),coins:G.save.fresh().coins,had:B.kept().wool,id:B.O.idOf(B.work.c)};});
  await click('#bnPage [data-bn="make"]');await p.evaluate(()=>__run(1.2));
  v=await p.evaluate(()=>{const G=__features,s=G.save.fresh(),h=s.horses.find(x=>x.id===G.horse.ridden().id),t=s.tack.find(t=>t.catalogId&&/^own_/.test(t.catalogId));return {coins:s.coins,wool:G.bench.kept().wool,made:G.bench.kept().made,id:t?.catalogId,on:h.gear.pad===t?.id,name:t?.name,worn:__pieces(),ach:G.quest.ACHS.find(a=>a.id==='bench_first')?.v(s)};});
  check('made: wool and coins are paid once, it lies in the tack room and on the horse',v.coins===cost.coins-cost.c&&v.wool===cost.had-cost.wool&&v.made===1&&v.id===cost.id&&v.on&&v.worn.includes(cost.id)&&v.ach===1,{v,cost});await pic('5-made');
  /* ---- the other three ---- */
  for(const slot of['saddle','bridle','shoes']){await click(`#bnPage [data-bn="slot:${slot}"]`);await p.evaluate(()=>__run(1.6));v=await p.evaluate(s=>({slot:__features.bench.work.c.slot,worn:__pieces().some(i=>i.startsWith('own_'+s+'_'))}),slot);check('at the bench: '+slot,v.slot===slot&&v.worn,v);await pic('6-'+slot);}
  await click('#bnPage [data-bn="dice"]');await p.evaluate(()=>__run(1));v=await p.evaluate(()=>{const B=__features.bench;return B.O.lockedIn(B.work.c,new Set()).length;});check('“Surprise me” never shows a colour one does not have',v===0,v);
  await click('#bnPage [data-bn="make"]');await p.evaluate(()=>__run(1));
  /* ---- my work ---- */
  await click('#bnPage [data-bn="shelf"]');await p.evaluate(()=>__run(1));
  v=await p.evaluate(()=>({n:document.querySelectorAll('#bnPage [data-bn^="unpick:"]').length,trying:__features.bench.trying,t:document.getElementById('bnPage').innerText}));check('“My work” shows both pieces, and the horse wears only what is its own',/2 pieces of your own/.test(v.t)&&v.n===0&&!v.trying,v);await pic('7-mine');
  v=await p.evaluate(async id=>{const G=__features,B=G.bench,s=()=>G.save.fresh(),h=()=>s().horses.find(x=>x.id===G.horse.ridden().id),q=s().tack.find(t=>t.catalogId===id).id;B.act('off',id);await __run(.4);const off=h().gear.pad!==q,bare=!__pieces().includes(id);B.act('wear',id);await __run(.4);const on=h().gear.pad===q;B.act('unpick',id);await __run(.2);const asked=!!s().tack.find(t=>t.catalogId===id);B.act('unpick',id);const held=!!s().tack.find(t=>t.catalogId===id);B.act('off',id);const w=B.kept().wool;B.act('unpick',id);B.act('unpick',id);await __run(.4);return {off,bare,on,asked,held,gone:!s().tack.find(t=>t.catalogId===id),more:B.kept().wool>w};},cost.id);
  check('taken off, put on again; unpicking asks first, never touches what is worn, and gives wool back',v.off&&v.bare&&v.on&&v.asked&&v.held&&v.gone&&v.more,v);
  /* ---- and out ---- */
  v=await p.evaluate(async()=>{const G=__features,B=G.bench;B.act('slot','pad');await __run(.5);B.close();await __run(1.5);return {trying:B.trying,page:B.page.on,body:document.body.classList.contains('bn-page'),sit:!!G.onFoot.sitting,worn:__pieces().filter(i=>/^own_pad_/.test(i))};});
  check('closing it leaves nothing behind that was only tried',v.trying===null&&!v.page&&!v.body&&!v.sit&&!v.worn.length,v);
  v=await p.evaluate(async()=>{const G=__features,a=G.onFoot.parked;G.onFoot.mount?.();await __see(()=>!G.onFoot.on,60);const P=G.horse.player,x=P.pos.x,z=P.pos.z;const r=G.bench.B.at([-6,9]);P.heading=Math.atan2(r.x-x,r.z-z);for(const t of[window,document])t.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true}));await __run(3);for(const t of[window,document])t.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));return {on:G.onFoot.on,far:Math.hypot(P.pos.x-x,P.pos.z-z),a:!!a};});
  check('back in the saddle one rides out from the rail freely',!v.on&&v.far>4,v);
  v=await p.evaluate(async()=>{const G=__features,B=G.bench;__put(-60,-10,1.4);await __run(1);const ok=B.go('saddle');const on=await __see(()=>B.page?.on&&B.work?.c.slot==='saddle',160);const e=G.onFoot.parked;return {ok,on,d:e&&Math.hypot(e.x-B.B.BENCH.x,e.z-B.B.BENCH.z)};});
  check('from far away the mist brings horse and rider to the bench',v.ok&&v.on&&v.d<14,v);
  await p.keyboard.press('Escape');await p.evaluate(()=>__run(.6));v=await p.evaluate(()=>!!__features.bench.work||__features.bench.page.on);check('Escape closes the bench',!v,v);
  v=await p.evaluate(async()=>{const G=__features;G.onFoot.mount?.();await __see(()=>!G.onFoot.on,60);const was=G.horse.ridden();let id;G.save.sync(s=>{const h=G.horse.grantHorse(s,'bay',{src:'qa',noName:true,silent:true});h.foal=true;id=h.id;});const ok=G.bench.O&&(()=>{const r=was.foal;was.foal=true;const q=G.bench.go('pad');was.foal=r;return q;})();return {ok,work:!!G.bench.work};});
  check('a foal is not saddled',v.ok===false&&!v.work,v);
  v=await p.evaluate(()=>{const G=__features;G.ui.openShop?.('tack');const l=[...document.querySelectorAll('[data-fx="bench:go"],[data-tc-bench]')].filter(b=>b.offsetParent);return l.length;});check('the way to the bench stands in the shop of saddles too',v>=1,v);
  /* ---- kept ---- */
  const kept=await p.evaluate(()=>{const s=__features.save.fresh();__features.save.flush?.();return JSON.stringify([s.bench,s.tack.filter(t=>/^own_/.test(t.catalogId||''))]);});
  await open();v=await p.evaluate(()=>{const s=__features.save.fresh();return JSON.stringify([s.bench,s.tack.filter(t=>/^own_/.test(t.catalogId||''))]);});check('the next day it is all still there',v===kept&&kept.length>60,{v,kept});
 }catch(e){bad.push('stopped: '+String(e).slice(0,400));console.log('FAIL stopped '+String(e).slice(0,400));}
 check('no error in the page',!errors.length,errors.slice(0,5));
 console.log((bad.length?'FAILED '+bad.length:'ALL OK')+' of '+n+' ('+SIZE+')');await b.close();process.exit(bad.length?1:0);
})();
