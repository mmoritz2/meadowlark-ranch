/* Steady Now in the running game: the page, whole rides both ways, frights and hearts, the rope, the clues, wrong people,
   the cross, companions, phones. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-steady-now');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function open(small='',view={width:1180,height:738}){
 const c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:!!small}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,200)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+small,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.rideDays&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});
 await p.evaluate(()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;delete s.rideDays;});
  G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);
  /* a rider for the test: rides up beside the horse, breathes with it (or not) and leads it where it is told */
  const P=G.horse.player,W=a=>Math.atan2(Math.sin(a),Math.cos(a)),key=(d,c)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:' ',bubbles:true}));let want=0,turn=0,on=false,space=false;
  G.on('ride',r=>{if(!on)return;if(want>.1)r.target=r.target>.1||want>0?want:want;else r.target=0;P.heading+=turn;});
  const hold=v=>{if(v!==space){space=v;key(v,'Space');}};
  window.__ride=(sec,{until,breathe=true,spot=null,side=0}={})=>{on=true;for(let i=0;i<sec*60;i++){const s=G.rideDays.state;want=0;turn=0;if(!s||s.phase==='over'||s.phase==='who'||until?.(s))break;const [ex,ez,eh]=s.at||[0,0,0];let to=null,h=false;
    if(s.phase==='run'){const m=s.me||{x:2,z:-12};side||=m.x>=0?1:-1;const lx=spot?spot[0]:side*2.4,lz=spot?spot[1]:-.4,ahead=m.z>lz-3?5:1.5+(lz-m.z)*.4;to=[ex+Math.cos(eh)*lx+Math.sin(eh)*(m.z+ahead),ez-Math.sin(eh)*lx+Math.cos(eh)*(m.z+ahead)];want=Math.min(10,s.sp+Math.max(-2,Math.min(3.2,(lz-m.z)*1.1)));h=breathe&&s.on&&s.part==='in';}
    else if(s.phase==='rope'){const d=Math.hypot(ex-P.pos.x,ez-P.pos.z);if(d>3.1){to=[ex,ez];want=2.2;}else h=true;}
    else if(s.phase==='lead'){const q=G.world.npcList.find(n=>n.def.id===s.goal).g.position,d=Math.hypot(q.x-P.pos.x,q.z-P.pos.z),g=G.rideDays.game.guide;if(d>4){to=d>9&&g.way?g.way[g.at]:[q.x,q.z];want=d>12?4.4:2.4;}}
    if(to){const d=W(Math.atan2(to[0]-P.pos.x,to[1]-P.pos.z)-P.heading);turn=Math.max(-.05,Math.min(.05,d*.12));if(Math.abs(d)>.8)want=Math.min(want,3);if(P.speed<.4)want=Math.max(want,5);}hold(h);advanceTime(16.67);}hold(false);want=0;turn=0;on=false;return G.rideDays.state;};
  window.__begin=async(mode='shy')=>{G.hidePanels();await G.rideDays.start(mode);for(let i=0;i<700&&G.rideDays.state?.phase==='wait';i++){advanceTime(33);await new Promise(r=>setTimeout(r,20));}return G.rideDays.state;};
  /** the walk home without the way there: she and the horse stand near that person */
  window.__near=id=>{const q=G.world.npcList.find(n=>n.def.id===id).g.position,S=G.world.solidWorld,open=(x,z)=>{if(!G.worldPkg.open(x,z))return false;const y=G.world.groundH(x,z),v=P.pos.clone().set(x,0,z);S.resolve(v,{bottom:y+.38,top:y+2.65,radius:.55,previous:{x,z}});return Math.hypot(v.x-x,v.z-z)<.02;};for(let k=0;k<32;k++){const a=Math.atan2(-q.x,-q.z)+(k%2?1:-1)*Math.ceil(k/2)*.2,at=d=>[q.x+Math.sin(a)*d,q.z+Math.cos(a)*d];let ok=true;for(let d=2.6;d<=9.4;d+=.4)ok&&=open(...at(d));if(!ok)continue;const p=at(9);P.pos.set(p[0],0,p[1]);P.heading=a+Math.PI;P.speed=0;return true;}return false;};
 });return p;
}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 let p=await open(),s,t,v;const st=()=>p.evaluate(()=>__features.rideDays.state);
 /* ---- the page ---- */
 await p.evaluate(()=>__features.rideDays.open());await p.waitForSelector('#rideDaysPanel .rpGame');await p.waitForTimeout(900);t=await p.locator('#rideDaysPanel').innerText();
 check(await p.locator('#rideDaysPanel .rpGame').count()===4&&/Steady Now/.test(t)&&/Wild one/.test(t)&&!/undefined|NaN|\[object/.test(t),'the page shows three games',t.slice(0,500));
 check(await p.evaluate(()=>[...document.querySelectorAll('#rideDaysPanel .rpPic img')].every(i=>i.complete&&i.naturalWidth>600)),'with their pictures');await p.screenshot({path:out+'/page.png'});
 /* ---- it begins ---- */
 const before=await p.evaluate(()=>({kids:__features.scene.children.length,npc:__features.world.npcList.length}));
 await p.locator('#rideDaysPanel [data-fx="ridedays:go:shy"]').click();await p.waitForFunction(()=>__features.rideDays.state,null,{timeout:60000});s=await st();check(s.game==='steady'&&s.phase==='wait','a press on Shy horse fetches a horse',s);
 await p.waitForFunction(()=>{advanceTime(33);return __features.rideDays.state?.phase==='run';},null,{timeout:90000,polling:60});for(let i=0;i<20;i++)await p.evaluate(()=>advanceTime(33));s=await st();check(s.hearts===3&&s.gait==='gallop'&&s.sp>1&&s.list.length===3&&s.list.includes(s.owner),'it runs, with three hearts and three people who might miss it',s);
 v=await p.evaluate(()=>{const G=__features,e=G.rideDays.game.entity,L=G.mastery.LOOKS.get(e.rig);return {seen:e.parts.group.visible&&!!e.rig?.skin,wears:L?.acc.length||0,parts:L?.acc.map(a=>a.handles?.length)};});check(v.seen&&v.wears>0&&v.parts.every(n=>n>0),'it is a real horse and wears something',v);
 check(await p.evaluate(()=>{const G=__features;return !!G.run('activityGate','course')&&!!G.run('activityGate','flight')&&!!G.run('travelGate');}),'no race, no flight and no journey meanwhile');await p.screenshot({path:out+'/run.png'});
 /* ---- beside it ---- */
 s=await p.evaluate(()=>__ride(40,{until:s=>s.on}));check(s.on&&s.place==='beside','who rides up beside it may breathe with it',s);v=await p.evaluate(()=>({ring:document.getElementById('rdBreath').classList.contains('on'),r:document.getElementById('rdBreath').getBoundingClientRect().toJSON(),text:document.getElementById('rdBreath').innerText,sign:document.getElementById('rdSign').innerText,hearts:document.querySelectorAll('#rdTower g path').length}));
 check(v.ring&&v.r.width>90&&/hold|let go/i.test(v.text)&&v.hearts===3,'the ring is there and says what to do',v);await p.screenshot({path:out+'/ring.png'});
 v=await p.evaluate(()=>{const G=__features,y0=G.horse.player.y||0;dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' '}));let most=0;for(let i=0;i<30;i++){advanceTime(16.67);most=Math.max(most,G.horse.player.y||0);}dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' '}));return most-y0;});check(v<.05,'Space is the breath, not a jump',v);
 s=await p.evaluate(()=>__ride(14,{breathe:false,until:s=>s.good>0}));check(s.phase==='run'&&s.gait==='gallop'&&s.hearts===3,'who does not breathe with it gets no further, and loses nothing',s);
 /* ---- frights ---- */
 s=await p.evaluate(()=>__ride(12,{spot:[0,-3.2],until:s=>s.hearts<3}));check(s.hearts===2,'on its heels it takes fright: one heart',s);v=await p.evaluate(()=>document.getElementById('rdNote').innerText);check(/heels|bumped|cut/.test(v),'and one is told why',v);
 /* ---- calm ---- */
 s=await p.evaluate(()=>__ride(150,{until:s=>s.phase!=='run'}));check(s.phase==='rope'&&s.gait==='halt','four good breaths, and it stands',s);await p.waitForTimeout(150);await p.screenshot({path:out+'/stands.png'});
 s=await p.evaluate(()=>__ride(20,{until:s=>s.phase!=='rope'}));v=await p.evaluate(()=>({on:__features.rideDays.game.rope.on,n:__features.rideDays.game.rope.group.children.length}));check(s.phase==='look'&&v.on&&v.n>=3,'the rope lies round its neck',{s,v});
 for(let i=0;i<60;i++)await p.evaluate(()=>advanceTime(33));s=await st();t=await p.locator('#rdWho').innerText();check(s.phase==='who'&&await p.locator('#rdWho [data-who]').count()===3&&/missing/.test(t)&&!/undefined|NaN/.test(t),'three faces and the clues',{s,t});await p.waitForTimeout(500);await p.screenshot({path:out+'/who.png'});
 check(await p.evaluate(()=>[...document.querySelectorAll('#rdWho [data-who]')].every(b=>{const r=b.getBoundingClientRect();return r.width>80&&r.top>=0&&r.bottom<=innerHeight;})),'all of them on the screen');
 /* ---- the wrong one first ---- */
 const wrong=s.list.find(k=>k!==s.owner),owner=s.owner;await p.locator('#rdWho [data-who='+wrong+']').click();s=await st();check(s.phase==='lead'&&s.goal===wrong,'a press chooses where to go',s);
 v=await p.evaluate(()=>{const G=__features,P=G.horse.player,x=P.pos.x,z=P.pos.z;__ride(6);const e=G.rideDays.state.at;return {way:Math.hypot(P.pos.x-x,P.pos.z-z),apart:Math.hypot(P.pos.x-e[0],P.pos.z-e[1]),v:P.speed};});check(v.way>5&&v.apart<6&&v.apart>1.1&&v.v<5,'it comes along beside you, nobody gallops',v);await p.waitForTimeout(150);await p.screenshot({path:out+'/lead.png'});
 await p.evaluate(id=>__near(id),wrong);s=await p.evaluate(()=>__ride(20,{until:s=>s.phase!=='lead'}));t=await p.evaluate(()=>document.getElementById('rdSay').innerText);check(s.phase==='look'&&s.no.includes(wrong)&&t.length>30&&!/undefined/.test(t),'the wrong one says so and gives a hint',{s,t});
 for(let i=0;i<130;i++)await p.evaluate(()=>advanceTime(33));check(await p.locator('#rdWho [data-who][disabled]').count()===1&&await p.locator('#rdWho li').count()===3,'then two are left, and a third clue');
 /* ---- the right one ---- */
 await p.locator('#rdWho [data-who='+owner+']').click();await p.evaluate(id=>__near(id),owner);s=await p.evaluate(()=>__ride(20,{until:s=>s.phase!=='lead'}));t=await p.evaluate(()=>document.getElementById('rdSay').innerText);check(s.phase==='home'&&t.length>20,'the right one is glad',{s,t});await p.waitForTimeout(150);await p.screenshot({path:out+'/home.png'});
 for(let i=0;i<130;i++)await p.evaluate(()=>advanceTime(33));s=await st();t=await p.locator('#rdCard').innerText();check(s.phase==='over'&&/is home/.test(t)&&/stamps/.test(t)&&!/undefined|NaN|parcels|ribbons/.test(t)&&s.result.hearts===2&&s.result.stars===2,'the card tells how it was',{r:s.result,t});await p.waitForTimeout(300);await p.screenshot({path:out+'/card.png'});
 v=await p.evaluate(()=>{const s=__features.save.fresh();return s.rideDays;});check(v.shy.rounds===1&&v.shy.most===2&&v.stamps===s.result.stamps,'it is written down',v);
 await p.locator('#rdCard [data-rd=on]').click();await p.waitForTimeout(200);v=await p.evaluate(()=>{const G=__features;return {st:G.rideDays.state,kids:G.scene.children.length,left:G.scene.children.filter(o=>/^Steady now/.test(o.name)).length,on:document.body.className,gate:!!G.run('activityGate','course'),npc:G.world.npcList.length};});check(v.st===null&&v.left===0&&!/rd-(ride|card|breath)/.test(v.on)&&!v.gate&&v.npc===before.npc,'nothing is left behind',{v,before});
 check(await p.evaluate(()=>{const G=__features,P=G.horse.player,x=P.pos.x,z=P.pos.z;P.pos.set(60,0,96);P.heading=.9;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));for(let i=0;i<90;i++)advanceTime(16.67);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));window.dispatchEvent(new Event('blur'));return Math.hypot(P.pos.x-60,P.pos.z-96)>.5;}),'and the horse can be ridden');
 /* ---- the other way round, wild, without a mistake; then nine horses in a row ---- */
 await p.evaluate(()=>__begin('wild'));s=await st();check(s.back===false&&s.mode==='wild','a wild one',s);s=await p.evaluate(()=>__ride(200,{until:s=>s.phase==='who'}));v=await p.evaluate(()=>{for(let i=0;i<120;i++)advanceTime(16.67);return __features.rideDays.state;});check(v.phase==='who'&&v.hearts===3,'also a wild one can be calmed without losing a heart',v);
 await p.locator('#rdStop').click({force:true,timeout:3000}).catch(()=>{});await p.evaluate(()=>__features.rideDays.stop());await p.evaluate(()=>__begin('shy'));s=await st();check(s.back===true,'the second ride of a kind goes the other way round',s);s=await p.evaluate(()=>__ride(200,{until:s=>s.phase!=='run'}));check(s.phase==='rope'&&s.hearts===3,'and works as well',s);await p.evaluate(()=>__features.rideDays.stop());
 v=[];for(let i=0;i<9;i++){await p.evaluate(()=>__begin('shy'));v.push(await p.evaluate(()=>{const G=__features,e=G.rideDays.game.entity;for(let i=0;i<60;i++)advanceTime(16.67);const r=[G.rideDays.state.owner,G.mastery.LOOKS.get(e.rig)?.acc.length||0,Math.round(G.rideDays.state.sp*10)/10];G.rideDays.stop();return r;}));}
 check(v.every((r,i)=>!v.slice(Math.max(0,i-6),i).some(q=>q[0]===r[0]))&&v.every(r=>r[1]>0&&r[2]>1),'horse after horse, each with its own things',v);
 /* ---- a companion waits, the other games put it away ---- */
 v=await p.evaluate(async()=>{const G=__features;await __begin('shy');const a=G.rideDays.alone;await new Promise(r=>setTimeout(r,2700));await G.rideDays.start('calm');for(let i=0;i<20;i++)advanceTime(33);const left=G.scene.children.filter(o=>/^Steady now/.test(o.name)).length,b=G.rideDays.state?.game;G.rideDays.stop();return {a,left,b,alone:G.rideDays.alone};});check(v.a&&v.left===0&&v.b!=='steady'&&!v.alone,'companions wait at home, and the post round puts the runaway away',v);
 await p.context().close();
 /* ---- on a phone ---- */
 for(const [tag,view] of [['wide',{width:844,height:390}],['tall',{width:390,height:844}]]){
  p=await open('&small',view);await p.evaluate(()=>{document.body.classList.add('touch');__features.rideDays.open();});await p.waitForSelector('#rideDaysPanel .rpGame');await p.waitForTimeout(700);
  v=await p.evaluate(()=>{const b=document.querySelector('#rideDaysPanel [data-fx="ridedays:go:shy"]');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {w:r.width,h:r.height,over:document.documentElement.scrollWidth-innerWidth};});check(v.w>90&&v.h>=43&&v.over<=1,tag+': the page fits',v);await p.screenshot({path:out+'/'+tag+'-page.png'});
  await p.evaluate(()=>__begin('shy'));s=await p.evaluate(()=>__ride(60,{until:s=>s.on}));v=await p.evaluate(()=>{const r=document.getElementById('rdBreath').getBoundingClientRect(),g=document.getElementById('rdSign').getBoundingClientRect(),z=document.getElementById('stickZone')?.getBoundingClientRect();return {r:[r.left,r.top,r.right,r.bottom],g:[g.left,g.top,g.right,g.bottom],z:z&&[z.left,z.right],text:document.getElementById('rdNote').innerText,top:document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)?.id};});
  check(s.on&&v.r[0]>view.width*.45&&v.r[2]<=view.width&&v.r[3]<=view.height&&v.top==='rdBreath'&&v.g[0]>=0&&v.g[2]<=view.width&&!/Space/.test(v.text),tag+': the ring lies under the right thumb',{s,v});
  /* a real finger on the ring */
  const c=[(v.r[0]+v.r[2])/2,(v.r[1]+v.r[3])/2];await p.mouse.move(...c);await p.mouse.down();const held=await p.evaluate(()=>__features.rideDays.game.air.held);await p.mouse.up();check(held&&!await p.evaluate(()=>__features.rideDays.game.air.held),tag+': pressing and letting go is felt');await p.waitForTimeout(120);await p.screenshot({path:out+'/'+tag+'-ring.png'});
  s=await p.evaluate(()=>__ride(200,{until:s=>s.phase==='look'}));await p.evaluate(()=>{for(let i=0;i<120;i++)advanceTime(16.67);});await p.waitForTimeout(400);v=await p.evaluate(()=>[...document.querySelectorAll('#rdWho [data-who]')].map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height,r.left,r.top,r.right,r.bottom].map(Math.round);}));check(v.length===3&&v.every(r=>r[0]>90&&r[1]>=60&&r[2]>=0&&r[3]>=0&&r[4]<=view.width&&r[5]<=view.height),tag+': three faces fit',v);await p.screenshot({path:out+'/'+tag+'-who.png'});
  await p.context().close();}
 console.log(report.checks.length-report.errors.filter(e=>report.checks.includes(e)).length+' of '+report.checks.length+' checks passed.');if(report.errors.length){console.log(JSON.stringify(report.errors.slice(0,12)));process.exitCode=1;}await browser.close();
})().catch(async e=>{console.error(e);try{await browser?.close();}catch(x){}process.exit(1);});
