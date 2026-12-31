/* The ride days in the running game: the page, a whole round of The Tall Post, parcels in the grass, gifts, gates, phones. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-ride-days');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function open(small='',view={width:1180,height:738}){
 const c=await browser.newContext({viewport:view,serviceWorkers:'block'}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,200)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+small,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.rideDays&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});
 await p.evaluate(()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;delete s.rideDays;});
  G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);
  /* a rider for the test: steers to the arrow, slows down for people and gusts. step(seconds, until) */
  const P=G.horse.player,W=a=>Math.atan2(Math.sin(a),Math.cos(a));let want=0,turn=0;window.__on=false;
  G.on('ride',R=>{if(!__on)return;R.target=want;P.heading+=turn;});
  window.__step=(sec,until)=>{__on=true;for(let i=0;i<sec*60;i++){const s=G.rideDays.state;if(until&&until(s))break;want=0;turn=0;if(s?.phase==='ride'&&s.aim){const a=W(Math.atan2(s.aim[0]-P.pos.x,s.aim[1]-P.pos.z)-P.heading),d=Math.hypot(s.aim[0]-P.pos.x,s.aim[1]-P.pos.z);turn=Math.max(-.022,Math.min(.022,a*.06));want=Math.abs(a)>.5?2.8:4.8;if(s.goal==='parcel')want=d<9?3:4.8;else if(d<8)want=1.8;if(s.wind)want=2.1;
    for(const l of [[16.5,28.2],[55.6,-6],[14,-31.2]]){const x=l[0]-P.pos.x,z=l[1]-P.pos.z,f=x*Math.sin(P.heading)+z*Math.cos(P.heading);if(Math.hypot(x,z)<3.4&&f>2&&!P.jumped){dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));advanceTime(33);dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' ',bubbles:true}));}}}
   advanceTime(16.67);}want=0;turn=0;__on=false;return G.rideDays.state;};
 });return p;
}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 let p=await open();const st=()=>p.evaluate(()=>__features.rideDays.state);
 /* ---- the page ---- */
 await p.evaluate(()=>__features.rideDays.open());await p.waitForSelector('#rideDaysPanel .rpGame');await p.waitForTimeout(900);
 let t=await p.locator('#rideDaysPanel').innerText();check(await p.locator('#rideDaysPanel .rpGift').count()===40&&!/undefined|NaN|\[object/.test(t)&&/The Tall Post/.test(t),'the page shows the game and forty gifts',t.slice(0,400));
 check(await p.evaluate(()=>{const i=document.querySelector('#rideDaysPanel .rpPic img');return i.complete&&i.naturalWidth>600;}),'its picture is there');check(await p.locator('#rideDaysPanel .rpOpen').count()===0,'nothing to open before the first round');
 check(await p.evaluate(async()=>{const L=[...document.querySelectorAll('#rideDaysPanel .rpGift img')];for(const i of L){i.loading='eager';if(!i.complete)await new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,8000);});}return L.length>10&&L.every(i=>i.naturalWidth>100);}),'every gift to wear has a picture');
 check(await p.evaluate(()=>[...document.querySelectorAll('#rideDaysPanel .rpDo button')].every(b=>b.getBoundingClientRect().height>=44)),'the two buttons are big enough');await p.screenshot({path:out+'/page.png'});
 /* ---- loading ---- */
 const quiet=()=>p.evaluate(()=>['june','nell','wren'].map(id=>!!__features.world.npcList.find(n=>n.def.id===id)?.quiet));const q0=await quiet();
 await p.locator('#rideDaysPanel [data-fx="ridedays:go:calm"]').click();await p.waitForFunction(()=>__features.rideDays.state,null,{timeout:60000});
 let s=await st();check(s.phase!=='ride'&&s.given.length===0,'a press on Calm day starts the loading',s);check((await quiet()).every(Boolean),'nobody wants to chat meanwhile');
 check(await p.evaluate(()=>{const G=__features,P=G.horse.player,x=P.pos.x,z=P.pos.z;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));for(let i=0;i<60;i++)advanceTime(16.67);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));window.dispatchEvent(new Event('blur'));return Math.hypot(P.pos.x-x,P.pos.z-z)<.1;}),'the horse stands still while it is loaded');
 s=await p.evaluate(()=>{__step(8,s=>s?.phase==='ride');for(let i=0;i<20;i++)advanceTime(16.67);return __features.rideDays.state;});await p.waitForTimeout(400);check(s?.phase==='ride'&&s.aboard.length===9,'nine parcels are aboard, then the ride begins',s);
 check(await p.evaluate(()=>{const G=__features;return !!G.run('activityGate','course')&&!!G.run('activityGate','flight')&&!!G.run('courseGate',G.tables.EVENTS3[0],0)&&!!G.run('travelGate');}),'no race, no flight and no journey with the tower on');
 check(await p.evaluate(()=>{const r=document.getElementById('rdSign').getBoundingClientRect();return document.body.classList.contains('rd-ride')&&r.width>120&&r.left>=0&&r.right<=innerWidth;}),'the sign says where to go');await p.screenshot({path:out+'/ride.png'});
 /* ---- one falls, and is fetched ---- */
 await p.evaluate(()=>{for(let i=0;i<70;i++)advanceTime(16.67);const j=__features.rideDays.game.art.tower.joints;for(const q of j)q.x+=.11;});s=await p.evaluate(()=>__step(3,s=>s?.lying.length>0));check(s.fell===1&&s.aboard.length===8,'a tower that leans too far loses its top one',s);
 s=await p.evaluate(()=>{for(let i=0;i<150;i++)advanceTime(16.67);const G=__features,o=G.rideDays.game.art.parcels.find(o=>o.lost),g=G.world.groundH(o.at.x,o.at.z);return {state:o.state,high:o.at.y-g};});check(s.state==='lying'&&s.high>-.05&&s.high<.3,'it lies in the grass',s);
 s=await p.evaluate(()=>{const G=__features,P=G.horse.player,o=G.rideDays.game.art.parcels.find(o=>o.lost);P.pos.x=o.at.x-1;P.pos.z=o.at.z;for(let i=0;i<120;i++)advanceTime(16.67);return G.rideDays.state;});check(s.aboard.length===9&&s.lying.length===0,'whoever rides over it slowly has it back',s);
 /* ---- the round ---- */
 s=await p.evaluate(()=>__step(30,s=>s?.given.length>0));check(s.given[0]==='letterbox','June gets the small box',s);check(await p.evaluate(()=>{for(let i=0;i<30;i++)advanceTime(16.67);return document.getElementById('rdSay').classList.contains('on')&&/June/.test(document.getElementById('rdSay').innerText);}),'and says thank you',await p.evaluate(()=>document.getElementById('rdSay').outerHTML));
 const c0=await p.evaluate(()=>__features.save.fresh().coins||0);s=await p.evaluate(()=>__step(170,s=>!s||s.phase==='over'));check(s?.phase==='over'&&s.result?.given>=8,'a careful rider brings at least eight of nine',s);console.log('     at '+await p.evaluate(()=>{const P=__features.horse.player;return [P.pos.x,P.pos.z,P.heading,P.speed].map(v=>v.toFixed(1)).join();})+' time '+Math.round(s?.t)+' s, given '+s?.given.length+', hops '+s?.hops);check(s?.hops>=1,'a hop over a log counts',s?.hops);
 await p.evaluate(()=>{for(let i=0;i<240;i++)advanceTime(16.67);});check(await p.locator('#rdCard.on').count()===1,'the card comes');t=await p.locator('#rdCard').innerText();check(/of 9 parcels/.test(t)&&/stamps/.test(t)&&!/undefined|NaN/.test(t),'it says what was brought',t);await p.screenshot({path:out+'/card.png'});
 let v=await p.evaluate(()=>{const s=__features.save.fresh();return {r:s.rideDays,c:s.coins};});check(v.r?.calm.rounds===1&&v.r.stamps>=8&&v.c>c0,'stamps and coins are kept',v);
 /* ---- a gift ---- */
 const carrots=()=>p.evaluate(()=>__features.save.fresh().items?.carrot||0);const k0=await carrots();await p.locator('#rdCard [data-rd=gift]').click();check(await carrots()===k0+6,'the first gift is six carrots');t=await p.locator('#rdCard').innerText();check(/6 carrots/.test(t)&&!/Open your gift/.test(t),'the card shows the gift and no second one',t);
 await p.locator('#rdCard [data-rd=again]').click();await p.waitForTimeout(500);s=await p.evaluate(()=>{__step(8,s=>s?.phase==='ride');for(let i=0;i<5;i++)advanceTime(16.67);return __features.rideDays.state;});check(s?.phase==='ride'&&s.back===true&&s.goal==='stallkeep','once more goes the other way round',s);
 /* ---- off the horse, another horse, the cross ---- */
 const paused=await p.evaluate(()=>{const G=__features,P=G.horse.player;const t0=G.rideDays.state.t;P.onFoot=true;let e='';try{for(let i=0;i<30;i++)G.rideDays.game.tick(1/60);}catch(x){e=x.message;}P.onFoot=false;return {e,on:!!G.rideDays.state,fell:G.rideDays.state?.fell,dt:G.rideDays.state?.t-t0};});check(paused.on&&!paused.e&&paused.fell===0,'getting off for a moment harms nothing',paused);
 await p.locator('#rdStop').click();await p.waitForTimeout(200);check(await st()===null&&JSON.stringify(await quiet())===JSON.stringify(q0),'the cross ends it and people talk again');
 check(await p.evaluate(()=>{const G=__features;return !document.body.classList.contains('rd-ride')&&!G.scene.getObjectByName('Tall post log')&&G.rideDays.game.art.aboard().length===0&&!G.run('activityGate','course');}),'nothing is left behind');
 check(await p.evaluate(()=>{const G=__features,P=G.horse.player,x=P.pos.x,z=P.pos.z;P.heading=1.5;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));for(let i=0;i<90;i++)advanceTime(16.67);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));window.dispatchEvent(new Event('blur'));return Math.hypot(P.pos.x-x,P.pos.z-z)>.5;}),'and the horse can be ridden');
 /* ---- wear, the last gift, a full wardrobe ---- */
 v=await p.evaluate(()=>{const G=__features,o=[];G.save.sync(s=>{s.rideDays={stamps:440,opened:0,calm:{},windy:{}};s.accInv=s.accInv||{};s.accInv.bq_socks_sky=true;});for(let i=0;i<40;i++){const g=G.rideDays.openGift();o.push(g?(g.instead?'coins for '+g.g.id:g.g.id||g.g.k):null);}const s=G.save.fresh();return {o,none:G.rideDays.openGift(),bag:s.accInv.bq_bags_tallpost,wear:G.boutique.owned('bq_bandana_check'),row:G.rideDays.row()};});
 check(v.o.every(Boolean)&&v.none===null&&v.bag===true&&v.wear===true,'all forty can be opened, one after the other, and no more',v);check(v.o.includes('coins for bq_socks_sky'),'whoever has a piece already gets coins for it',v.o);
 check(await p.evaluate(()=>{__features.save.sync(s=>{s.rideDays.stamps+=10;});const c=__features.save.fresh().coins,g=__features.rideDays.openGift();return g?.g.k==='coins'&&__features.save.fresh().coins>c;}),'after the row there is a purse every ten stamps');
 v=await p.evaluate(async()=>{const G=__features;G.mastery.wearAcc('bags','bq_bags_tallpost');for(let i=0;i<40;i++){advanceTime(33);if(G.mastery.LOOKS.get(G.horse.RIG())?.on.get('accbags'))break;await new Promise(r=>setTimeout(r,50));}const m=()=>G.mastery.LOOKS.get(G.horse.RIG())?.on.get('accbags')?.made?.handles||[];const a=m().map(x=>x.visible);await G.rideDays.start('windy');__step(8,s=>s?.phase==='ride');return {a,b:m().map(x=>x.visible)};});
 check(v.a.length>0&&v.a.every(Boolean)&&v.b.every(x=>!x),'the prize can be worn, and makes room for the tower',v);await p.screenshot({path:out+'/windy.png'});
 /* ---- the wind ---- */
 s=await p.evaluate(()=>__step(60,s=>s?.wind));check(!!s?.wind&&await p.evaluate(()=>/gust/i.test(document.getElementById('rdNote').innerText)),'a gust says that it is coming',s);const f0=s?.fell;s=await p.evaluate(()=>{let w=0;__step(6,s=>{if(!s?.wind)w++;return w>30;});return __features.rideDays.state;});check(s&&s.fell===f0,'at a walk it takes nothing',s);
 await p.evaluate(()=>__features.rideDays.stop());check(await p.evaluate(()=>{for(let i=0;i<30;i++)advanceTime(16.67);const G=__features;if(document.querySelector('#rdCard.on'))document.querySelector('#rdCard [data-rd=on]').click();return (G.mastery.LOOKS.get(G.horse.RIG())?.on.get('accbags')?.made?.handles||[]).every(m=>m.visible)&&!G.rideDays.state;}),'afterwards the bags are back');
 await p.context().close();
 /* ---- on a phone ---- */
 for(const [tag,view] of [['wide',{width:844,height:390}],['tall',{width:390,height:844}]]){
  p=await open('&small',view);await p.evaluate(()=>{document.body.classList.add('touch');__features.rideDays.open();});await p.waitForSelector('#rideDaysPanel .rpGame');await p.waitForTimeout(700);await p.screenshot({path:out+'/phone-'+tag+'-page.png'});
  check(await p.evaluate(()=>{const b=document.querySelector('#rideDaysPanel');return b.scrollWidth<=b.clientWidth+1&&[...document.querySelectorAll('#rideDaysPanel .rpDo button')].every(q=>{const r=q.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth;});}),'the page fits a phone held '+tag);
  const z=await p.evaluate(async()=>{await __features.rideDays.start('calm');const s=__step(8,s=>s?.phase==='ride');__step(1);const box=id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round);};return {phase:s?.phase,sign:box('rdSign'),note:box('rdNote'),stop:box('rdStop'),w:innerWidth,h:innerHeight};});await p.screenshot({path:out+'/phone-'+tag+'-ride.png'});
  check(z.phase==='ride'&&z.sign[0]>=0&&z.sign[2]<=z.w&&z.note[0]>=0&&z.note[2]<=z.w&&z.sign[3]<=z.note[1]+4,'sign and note stand apart and inside',z);check(z.stop[2]-z.stop[0]>=30,'the cross can be hit',z.stop);
  await p.evaluate(()=>{const G=__features;__step(20,s=>s?.given.length>0);G.rideDays.stop();for(let i=0;i<60;i++)advanceTime(16.67);});const r=await p.evaluate(()=>{const b=document.getElementById('rdCard').getBoundingClientRect();return {on:document.getElementById('rdCard').classList.contains('on'),b:[b.left,b.top,b.right,b.bottom].map(Math.round),w:innerWidth,h:innerHeight};});await p.screenshot({path:out+'/phone-'+tag+'-card.png'});check(r.on&&r.b[0]>=0&&r.b[1]>=0&&r.b[2]<=r.w&&r.b[3]<=r.h,'the card fits, too',r);await p.context().close();
 }
 await browser.close();console.log(JSON.stringify({checks:report.checks.length,errors:report.errors},null,1));process.exit(report.errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
