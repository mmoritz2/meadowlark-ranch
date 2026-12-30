/* The Mill Run in the running game: the page, whole rides both ways, bumps and ribbons, what a child has built on the track,
   the two riders of the pasture, companions, phones. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-mill-run');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function open(small='',view={width:1180,height:738}){
 const c=await browser.newContext({viewport:view,serviceWorkers:'block'}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,200)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+small,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.rideDays&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});
 await p.evaluate(async()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;delete s.rideDays;});
  G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);
  /* a rider for the test: waits in front of every thing until the way through is free, or does not care */
  const R=window.__R=await import(new URL('assets/ride-days/mill-run.mjs?v=1',location.href).href),P=G.horse.player,W=a=>Math.atan2(Math.sin(a),Math.cos(a)),key=(d,c)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:' ',bubbles:true}));
  let want=0,turn=0,go=-1,lane=0,held=0;window.__on=false;G.on('ride',r=>{if(!__on)return;r.target=want;P.heading+=turn;});
  const free=(o,z0,v0,side,x,sp,t0)=>{let v=v0,at=side;for(let z=z0,t=t0,n=0;z<1.9&&n<600;n++){if(R.touches({...o,pace:1},t,{x:at,z,y:0}))return false;v+=(sp-v)*(1-Math.exp(-1.7/60));z+=v/60;t+=o.pace/60;at+=Math.sign(x-at)*Math.min(Math.abs(x-at),v/60*.2);}return true;};
  window.__ride=(sec,{care=true,sp=4.8,until}={})=>{__on=true;go=-1;for(let i=0;i<sec*60;i++){const g=G.rideDays.game,s=g?.state,tr=g?.track;want=0;turn=0;if(!s||s.phase==='over'||until?.(s))break;if(s.phase==='ride'){const o=tr.things[s.next],z=o?s.s-o.s:0;want=sp;let x=0;
    if(o?.kind==='alley'){if(z>-7)want=2.8;x=z>-6?R.line(o,z+1.8):0;}else if(o?.kind==='hop'){want=Math.max(sp,5.4);if(care&&z>-3.1&&z<-1.4&&!held){held=4;key(1,'Space');}}
    else if(o&&care&&z>-9&&go!==s.next){const l=[0,.7,-.7,1.3,-1.3,1.9,-1.9].find(x=>[0,.12,-.12].every(e=>free(o,z,Math.max(0,P.speed),s.side,x,sp,o.t+e)));if(l!==undefined&&z>-7){go=s.next;lane=l;}else if(z>-6)want=0;}
    if(o?.kind==='arms'&&z>-13&&go!==s.next)x=o.turn>0?1.75:-1.75;   // the side on which the arm runs along
    if(go===s.next)x=lane;if(held&&!--held)key(0,'Space');const a=tr.way.at(s.s+(o?.kind==='alley'&&z>-6?1.8:3.4),x),d=W(Math.atan2(a.x-P.pos.x,a.z-P.pos.z)-P.heading);turn=Math.max(-.045,Math.min(.045,d*.14));if(Math.abs(d)>.6)want=Math.min(want,2.6);}
   advanceTime(16.67);}if(held){held=0;key(0,'Space');}want=0;turn=0;__on=false;return G.rideDays.state;};
  window.__begin=async(mode='slow')=>{G.hidePanels();await G.rideDays.start(mode);for(let i=0;i<120&&G.rideDays.state?.phase!=='ride';i++){advanceTime(33);await new Promise(r=>setTimeout(r,15));}for(let i=0;i<5;i++)advanceTime(16.67);return G.rideDays.state;};
  /** stand z metres before (or behind) one of the things */
  window.__at=(kind,z,x=0)=>{const g=G.rideDays.game,t=g.track,i=t.things.findIndex(o=>o.kind===kind),o=t.things[i];g.jumpTo(i);P.pos.set(o.x+Math.sin(o.yaw)*z+Math.cos(o.yaw)*x,0,o.z+Math.cos(o.yaw)*z-Math.sin(o.yaw)*x);P.heading=o.yaw;P.speed=0;P.y=0;return o;};
 });return p;
}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 let p=await open(),s,t,v;const st=()=>p.evaluate(()=>__features.rideDays.state);
 /* ---- the page ---- */
 await p.evaluate(()=>__features.rideDays.open());await p.waitForSelector('#rideDaysPanel .rpGame');await p.waitForTimeout(900);t=await p.locator('#rideDaysPanel').innerText();
 check(await p.locator('#rideDaysPanel .rpGame').count()===4&&/The Mill Run/.test(t)&&/Quick wheels/.test(t)&&!/undefined|NaN|\[object/.test(t),'the page shows it beside the others',t.slice(0,500));
 check(await p.evaluate(()=>[...document.querySelectorAll('#rideDaysPanel .rpPic img')].every(i=>i.complete&&i.naturalWidth>600)),'with their pictures');await p.screenshot({path:out+'/page.png'});
 /* ---- a child has built on the track, and a companion comes along ---- */
 v=await p.evaluate(()=>{const G=__features,Y=G.ranchSys,W=G.world,n=W.colliders.length,mk=(t,x,z,i)=>Y.spawnDecor({id:'qa'+i,t,x,z,ry:0});window.__mine=[mk('fence',-4,34,1),mk('planter',-10,45.5,2),mk('lantern',9,57,3),mk('bench',0,8,4)];G.save.sync(s=>{s.decor=(s.decor||[]).concat(__mine.filter(Boolean).map(o=>o.d));});window.__n0=n;return {made:__mine.filter(Boolean).length,more:W.colliders.length-n,walls:W.walls.length};});
 check(v.made===4&&v.more>=3,'four pieces of her own stand in the meadow',v);const walls0=v.walls;
 /* ---- loading ---- */
 await p.locator('#rideDaysPanel [data-fx="ridedays:go:slow"]').click();await p.waitForFunction(()=>__features.rideDays.state,null,{timeout:60000});s=await st();check(s.game==='mill'&&s.phase==='wait','a press on Slow wheels sets the track up',s);
 await p.waitForFunction(()=>{advanceTime(33);return __features.rideDays.state?.phase==='ride';},null,{timeout:60000,polling:60});for(let i=0;i<3;i++)await p.evaluate(()=>advanceTime(33));s=await st();check(s.ribbons===3&&s.next===0&&s.order.length===7&&new Set(s.order).size===7,'then the ride begins with three ribbons and seven things',s);
 v=await p.evaluate(()=>{const W=__features.world;return __mine.map(o=>[o.g.visible,W.colliders.includes(o.coll)]);});check(JSON.stringify(v.map(a=>a[0]))==='[false,false,false,true]'&&!v[0][1]&&v[3][1]!==undefined,'what stands on the track has stepped aside, the bench stays',v);
 check(await p.evaluate(()=>{const G=__features;return !!G.run('activityGate','course')&&!!G.run('activityGate','flight')&&!!G.run('travelGate');}),'no race, no flight and no journey from the track');
 v=await p.evaluate(()=>{const G=__features,a=G.rideDays.alone,q=G.rideDays.game.track.way.near(a.x,a.z);const r=document.getElementById('rdSign').getBoundingClientRect();return {side:q.side,sign:[r.left,r.right,r.width],pic:document.querySelectorAll('#rdSign svg g').length};});check(Math.abs(v.side)>4&&v.sign[2]>120&&v.sign[0]>=0&&v.sign[1]<=1180,'companions have a place outside the ropes, the sign is there',v);await p.screenshot({path:out+'/ride.png'});
 v=await p.evaluate(()=>{const G=__features,w=G.rideDays.game.track.way;let least=99;for(let i=0;i<60*32;i++){advanceTime(16.67);if(i%6===0)for(const q of G.world.visitors)for(const a of w.points)least=Math.min(least,Math.hypot(q.pos.x-a[0],q.pos.z-a[1]));}return least;});check(v>3.6,'Mia and Theo ride round the track, not through it',v);
 /* ---- bumps ---- */
 v=await p.evaluate(()=>{const G=__features,P=G.horse.player,o=__at('sacks',-1);const seen=[];for(let i=0;i<400&&!G.rideDays.state.bumps.length;i++){P.speed=0;advanceTime(16.67);}const a=G.rideDays.state;let ribbon=null;G.scene.traverse(m=>{if(m.name==='Mill run | a ribbon in the wind')ribbon=m;});const y0=ribbon?.position.y-G.world.groundH(ribbon.position.x,ribbon.position.z);for(let i=0;i<40;i++)advanceTime(16.67);const b=G.rideDays.state;for(let i=0;i<260;i++)advanceTime(16.67);return {a:[a.bumps,a.ribbons],b:b.ribbons,y0,y1:ribbon&&ribbon.position.y-G.world.groundH(ribbon.position.x,ribbon.position.z),note:document.getElementById('rdNote').innerText};});
 check(v.a[0][0]==='sacks'&&v.a[1]===2&&v.b===2,'a swinging sack takes one ribbon, not two at once',v);check(v.y0>1&&v.y1<.1,'the ribbon flies up and comes to rest in the grass',v);
 v=await p.evaluate(()=>{const G=__features,P=G.horse.player;const t=G.rideDays.game.track,w=t.way;let most=0;for(const [s,side] of [[28,1],[70,-1],[110,1],[130,-1]]){const a=w.at(s);P.pos.set(a.x,0,a.z);for(let i=0;i<150;i++){P.heading=a.yaw+side*Math.PI/2;P.speed=4;advanceTime(16.67);const q=w.near(P.pos.x,P.pos.z,s);most=Math.max(most,Math.abs(q.side));}}P.speed=0;return most;});check(v<3.1,'the ropes hold',v);
 v=await p.evaluate(()=>{const G=__features,P=G.horse.player,g=G.rideDays.game,sp=g.track.group.userData.spare,before=G.rideDays.state.ribbons;const q=g.track.way.near(sp.x,sp.z);g.jumpTo(5);const a=g.track.way.at(q.s-3,q.side*.8);P.pos.set(a.x,0,a.z);P.heading=a.yaw;for(let i=0;i<90;i++){P.speed=3;P.heading=a.yaw;advanceTime(16.67);}P.speed=0;return {before,after:G.rideDays.state.ribbons,hidden:!sp.m.visible,note:document.getElementById('rdNote').innerText};});
 check(v.after===v.before+1&&v.hidden&&/ribbon back/.test(v.note),'the ribbon on the pole can be taken once',v);
 v=await p.evaluate(()=>{const G=__features,P=G.horse.player,r=G.rideDays.state.ribbons,o=__at('splash',-.3);for(let i=0;i<400&&G.rideDays.state.ribbons===r;i++){P.speed=0;advanceTime(16.67);}return {n:G.rideDays.state.ribbons,last:G.rideDays.state.bumps.at(-1),wet:!!G.scene.getObjectByName('Mill run | drops')?.visible};});check(v.last==='splash'&&v.wet,'the buckets splash',v);await p.waitForTimeout(150);await p.screenshot({path:out+'/splash.png'});
 /* ---- the cross ---- */
 await p.locator('#rdStop').click();await p.waitForTimeout(200);v=await p.evaluate(()=>{const G=__features,W=G.world;return {st:G.rideDays.state,left:!!G.scene.getObjectByName('The mill run'),walls:W.walls.length,mine:__mine.map(o=>o.g.visible),coll:__mine.slice(0,3).map(o=>W.colliders.includes(o.coll)),way:W.visitors.map(q=>q.WAY[0].join()),alone:G.rideDays.alone,on:document.body.classList.contains('rd-ride'),gate:!!G.run('activityGate','course')};});
 check(v.st===null&&!v.left&&v.walls===walls0&&!v.on&&!v.gate&&v.alone===null,'the cross ends it and nothing is left behind',v);check(v.mine.every(Boolean)&&v.coll.every(Boolean)&&v.way.every(w=>w==='30,30'),'her own pieces and the two riders are back',v);
 check(await p.evaluate(()=>{const G=__features,P=G.horse.player,x=P.pos.x,z=P.pos.z;P.heading=2.6;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));for(let i=0;i<90;i++)advanceTime(16.67);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));window.dispatchEvent(new Event('blur'));return Math.hypot(P.pos.x-x,P.pos.z-z)>.5;}),'and the horse can be ridden');
 await p.evaluate(()=>{const G=__features;for(const o of __mine)G.ranchSys.liftDecor(o);G.save.sync(s=>{s.decor=(s.decor||[]).filter(d=>!/^qa/.test(d.id));});});
 /* ---- whole rides ---- */
 const c0=await p.evaluate(()=>__features.save.fresh().coins||0),done=[];for(const mode of ['slow','slow','quick']){await p.evaluate(m=>__begin(m),mode);s=await p.evaluate(()=>__ride(150));done.push({mode,back:s?.back,ph:s?.phase,rib:s?.result?.ribbons,b:s?.bumps,t:Math.round(s?.t||0)});
  if(done.length<3){await p.evaluate(()=>{for(let i=0;i<140;i++)advanceTime(16.67);});if(done.length===1){check(await p.locator('#rdCard.on').count()===1,'the card comes');t=await p.locator('#rdCard').innerText();check(/of 3 ribbons/.test(t)&&/stamps/.test(t)&&!/undefined|NaN|parcels/.test(t),'it counts ribbons',t);await p.screenshot({path:out+'/card.png'});}await p.locator('#rdCard [data-rd=on]').click();}}
 console.log('     '+JSON.stringify(done));check(done.every(d=>d.ph==='over'),'every ride comes to its end',done);check(done.some(d=>d.back)&&done.some(d=>!d.back),'the track is ridden both ways',done);check(done.reduce((a,d)=>a+d.rib,0)>=6,'who waits for the moment brings most ribbons home',done);
 v=await p.evaluate(()=>{const s=__features.save.fresh();return {r:s.rideDays,c:s.coins};});check(v.r.slow.rounds===2&&v.r.quick.rounds===1&&v.r.slow.most>=1&&v.r.stamps>=14&&v.c>c0,'rides, stamps and coins are kept',v);
 await p.evaluate(()=>{for(let i=0;i<140;i++)advanceTime(16.67);});await p.locator('#rdCard [data-rd=again]').click();await p.waitForTimeout(300);await p.evaluate(async()=>{for(let i=0;i<80&&__features.rideDays.state?.phase!=='ride';i++){advanceTime(33);await new Promise(r=>setTimeout(r,15));}});s=await st();check(s?.phase==='ride'&&s.mode==='quick'&&s.ribbons===3,'once more begins again with three',s);
 s=await p.evaluate(()=>__ride(90,{care:false,sp:5.5}));check(s?.phase==='over'&&s.bumps.includes('hop')&&s.ribbons<3,'who does not look and does not jump loses ribbons, and still comes home',s);
 /* ---- from one game to the other ---- */
 v=await p.evaluate(async()=>{const G=__features;G.rideDays.stop();G.hidePanels();document.querySelector('#rdCard [data-rd=on]')?.click();await G.rideDays.start('slow');const a=G.rideDays.state.game;await new Promise(r=>setTimeout(r,2700));await G.rideDays.start('calm');for(let i=0;i<20;i++)advanceTime(33);const b=G.rideDays.state?.game||'tall';const left=!!G.scene.getObjectByName('The mill run'),alone=G.rideDays.alone;G.rideDays.stop();return {a,b,left,alone};});check(v.a==='mill'&&v.b!=='mill'&&!v.left&&!v.alone,'the post round puts the track away',v);
 await p.context().close();
 /* ---- on a phone ---- */
 for(const [tag,view] of [['wide',{width:844,height:390}],['tall',{width:390,height:844}]]){
  p=await open('&small',view);await p.evaluate(()=>{document.body.classList.add('touch');__features.rideDays.open();});await p.waitForSelector('#rideDaysPanel .rpGame');await p.waitForTimeout(700);
  check(await p.evaluate(()=>{const b=document.querySelector('#rideDaysPanel');return b.scrollWidth<=b.clientWidth+1&&[...document.querySelectorAll('#rideDaysPanel .rpDo button')].every(q=>{const r=q.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth;});}),'both cards fit a phone held '+tag);
  await p.evaluate(()=>__begin('slow'));const z=await p.evaluate(()=>{const box=id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round);};return {phase:__features.rideDays.state?.phase,sign:box('rdSign'),note:box('rdNote'),stop:box('rdStop'),w:innerWidth};});await p.screenshot({path:out+'/phone-'+tag+'.png'});
  check(z.phase==='ride'&&z.sign[0]>=0&&z.sign[2]<=z.w&&z.note[0]>=0&&z.note[2]<=z.w&&z.sign[3]<=z.note[1]+4,'sign and note stand apart and inside',z);await p.context().close();
 }
 await browser.close();console.log(JSON.stringify({checks:report.checks.length,errors:report.errors},null,1));process.exit(report.errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
