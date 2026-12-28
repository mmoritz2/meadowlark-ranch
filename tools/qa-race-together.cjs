/* Races that always start: two riders of one club on two screens, a rider alone, and the page on a phone.
 * No server: every WebSocket is blocked, and what one page sends is handed straight to the other one. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-race-together');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,600)));};
async function rider(name,{small='',view={width:1180,height:738}}={}){
 const c=await browser.newContext({viewport:view,serviceWorkers:'block'}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(name+': '+m.text().slice(0,200)));p.on('pageerror',e=>report.errors.push(name+': '+e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+small,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.raceTogether&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});
 await p.evaluate(name=>{const G=__features;G.save.sync(s=>{s.playerName=name;s.builderBonus=999;s.unlocked=s.unlocked||{};for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.tix={...(s.tix||{}),n:5};s.raceWish={week:G.time.weekKey(),got:{rr:6,r1:6,r2:6,pp:6,bd:6,wt:6,l1:6}};});
  G.wardrobe?.closeChar?.();G.hidePanels();G.audio.setMuted?.(true);document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');const h=G.horse.ridden();h.level=30;h.stats={speed:10,stamina:10,jump:10,agility:10,accel:10};G.time.setDay(.42);
  window.__pace=0;window.__go=0;G.on('tick',()=>{const c=G.course.get();if(c?.started){if(!__go)window.__go=Date.now()-c.t*1000;}else window.__go=0;});G.on('ride',R=>{const c=G.course.get(),P=G.horse.player;if(!c?.started||!__pace)return;const j=c.jumps[c.idx];if(!j)return;let d=Math.atan2(j.x-P.pos.x,j.z-P.pos.z)-P.heading;d=Math.atan2(Math.sin(d),Math.cos(d));P.heading+=Math.max(-.06,Math.min(.06,d));R.target=__pace;});
  window.__look=()=>{const c=G.course.get(),L=G.ladder.last();return {on:!!c,cd:c?.cd,t:c?.t,go:window.__go,started:!!c?.started,ev:c?.ev.id,free:!!c?.friendly,laps:c?.ce?.laps,st:G.raceTogether.state(),riders:G.events2.ghosts.list.map(g=>g.nm),up:G.events2.ghosts.list.map(g=>g.up),line:document.getElementById('rtLine').classList.contains('on')&&document.getElementById('rtLine').innerText,board:document.getElementById('ladHud').innerText,ring:document.getElementById('rtCall').classList.contains('on')&&document.getElementById('rtCall').innerText,tix:G.events.tix(G.save.fresh()),last:L&&{gems:L.gems1-L.gems0,place:L.place,t:L.t,rows:L.rows}};};},name);
 return p;
}
const ids=['a','b'],P={};
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const look=k=>P[k].evaluate(()=>__look());
 /* ---- a rider alone ---- */
 P.a=await rider('Luna');
 await P.a.evaluate(()=>{__pace=10;__features.raceTogether.call({ev:'pp'});});
 let x=await look('a');check(x.on&&x.free&&x.riders.length===4&&x.up.every(u=>u>2),'alone: four riders from the other ranches are on their way up',x);
 check(/computer/.test(x.line)&&!/friend/.test(x.line),'the row of places says openly that the computer rides them',x.line);await P.a.screenshot({path:out+'/alone-wait.png'});
 await P.a.waitForFunction(()=>__features.course.get()?.started,null,{timeout:20000});x=await look('a');check(x.up.every(u=>!u),'all of them stand on the line when it starts',x.up);
 await P.a.waitForFunction(()=>!__features.course.get(),null,{timeout:120000});await P.a.waitForTimeout(1500);

 x=await look('a');check(x.last.gems<=2,'a race for fun pays no first win every time',x.last.gems);check(x.last.rows.length===5&&x.last.rows.filter(r=>r.me).length===1,'the card has five places',x.last);
 const card=await P.a.locator('#resultPanel').innerText();check(/computer/.test(card)&&/Race again/.test(card),'the card marks the computer riders and offers the race again',card.slice(0,500));await P.a.screenshot({path:out+'/alone-card.png'});
 await P.a.locator('#resultPanel [data-fx="rt:again"]').click();await P.a.waitForTimeout(300);x=await look('a');check(x.on&&x.free&&x.riders.length===4,'"Race again" lines the same race up',x);
 await P.a.evaluate(()=>__features.course.cancelCourse());await P.a.waitForTimeout(300);x=await look('a');check(!x.on&&!x.line&&!x.st,'giving up while waiting leaves nothing behind',x);

 /* ---- the page ---- */
 await P.a.evaluate(()=>{__pace=0;document.getElementById('pvpBtn').click();});await P.a.waitForSelector('#pvpPanel .rtpCard');
 check(await P.a.locator('#pvpPanel .rtpCard').count()===7,'the page shows the seven races');
 await P.a.locator('#pvpPanel [data-fx="rt:ev:rr"]').click();await P.a.locator('#pvpPanel [data-fx="rt:set:laps:2"]').click();
 const on=await P.a.locator('#pvpPanel [aria-pressed=true]').evaluateAll(l=>l.map(e=>e.dataset.fx));check(on.includes('rt:ev:rr')&&on.includes('rt:set:laps:2'),'what is picked stays picked',on);
 check(await P.a.locator('#pvpPanel [data-fx="rt:set:who:friends"]').count()===0,'without a club nobody is asked who may come');
 await P.a.waitForTimeout(3500);await P.a.screenshot({path:out+'/page.png'});
 await P.a.locator('#pvpPanel [data-fx="rt:go"]').click();await P.a.waitForTimeout(300);x=await look('a');check(x.on&&x.laps===2&&/2 rounds/.test(x.line),'"Line up!" starts the picked race over two rounds',x);
 await P.a.evaluate(()=>__features.course.cancelCourse());

 /* ---- two riders of a club ---- */
 P.b=await rider('Star');
 for(const [k,o] of [['a','b'],['b','a']])await P[k].exposeFunction('__send',(t,m)=>{if(P[o].silent!==k)P[o].evaluate(([t,m])=>__features.net.onMessage(t,m),[t,m]).catch(()=>{});});
 for(const k of ids)await P[k].evaluate(k=>{const G=__features;G.save.sync(s=>{s.club='qa-two';});G.net.net.club='qa-two';G.net.net.client={connected:true,publish:(t,m)=>__send(t,m),subscribe(){},end(){},on(){}};G.horse.player.pos.set(k==='a'?60:64,0,k==='a'?90:96);},k);
 await P.a.waitForFunction(()=>Object.keys(__features.horse.remotes).length>0,null,{timeout:60000});await P.b.waitForFunction(()=>Object.keys(__features.horse.remotes).length>0,null,{timeout:60000});
 const said=[];await P.b.evaluate(()=>{window.__heard=[];__features.on('chat',(m,n)=>__heard.push(m.race));});
 await P.a.evaluate(()=>{__pace=10.5;__features.raceTogether.call({ev:'rr',ticket:true});});await P.b.evaluate(()=>{__pace=9;});
 await P.b.waitForSelector('#rtCall.on',{timeout:5000});x=await look('b');check(/calls a race/.test(x.ring)&&/one race ticket/.test(x.ring),'the friend sees the card, and what it takes',x.ring);await P.b.screenshot({path:out+'/card.png'});
 x=await look('a');check(/Start now/.test(x.line)&&/free/.test(x.line)&&x.riders.length===4,'the caller sees the free places and may start or wait',x.line);
 await P.b.locator('#rtCall [data-rt=join]').click();await P.a.waitForFunction(()=>__features.raceTogether.state()?.ids.length===2,null,{timeout:5000});
 const left=(await look('a')).st.left;await P.a.locator('#rtLine [data-rt=longer]').click();await P.a.waitForTimeout(400);
 const [a1,b1]=[await look('a'),await look('b')];check(a1.st.left>left+5000&&Math.abs(a1.st.left-b1.st.left)<900,'"Wait longer" counts on both screens',[left,a1.st.left,b1.st.left]);
 check(b1.st.seat===1&&b1.ev==='rr'&&b1.tix===4&&a1.tix===4,'the friend stands beside the caller, one ticket each',b1);
 const far=await Promise.all(ids.map(k=>P[k].evaluate(()=>{const p=__features.horse.player.pos;return [p.x,p.z];})));check(Math.hypot(far[0][0]-far[1][0],far[0][1]-far[1][1])>3.5,'they do not stand inside each other',far);
 await P.a.locator('#rtLine [data-rt=now]').click();
 for(const k of ids)await P[k].waitForFunction(()=>__features.raceTogether.state()?.open===false,null,{timeout:6000});await P.a.waitForTimeout(500);
 const [a2,b2]=[await look('a'),await look('b')];check(a2.riders.length===3&&JSON.stringify(a2.riders)===JSON.stringify(b2.riders),'three computer riders fill the rest, the same three on both screens',[a2.riders,b2.riders]);
 check(/friend/.test(a2.line)&&/friend/.test(b2.line)&&!/Start now/.test(b2.line),'both rows name the friend',[a2.line,b2.line]);await P.a.screenshot({path:out+'/line-up.png'});
 for(const k of ids)await P[k].waitForFunction(()=>__features.course.get()?.started,null,{timeout:12000});await P.a.waitForTimeout(6000);
 const [a3,b3]=[await look('a'),await look('b')];check(Math.abs(a3.go-b3.go)<700,'they start together',[a3.go-b3.go,a3.t,b3.t]);
 check(/Star/.test(a3.board)&&/Luna/.test(b3.board)&&/5/.test(a3.board),'each board shows the other one',[a3.board,b3.board]);await P.a.screenshot({path:out+'/race.png'});
 await P.a.waitForFunction(()=>!__features.course.get(),null,{timeout:120000});await P.b.waitForFunction(()=>!__features.course.get(),null,{timeout:120000});await P.a.waitForTimeout(1500);
 const [a4,b4]=[await look('a'),await look('b')],star=a4.last.rows.find(r=>r.human),luna=b4.last.rows.find(r=>r.human);
 check(star&&luna&&star.proj===b4.last.t&&luna.proj===a4.last.t,'both cards end with the true times of both',[a4.last,b4.last]);
 check(a4.last.place<b4.last.place,'and with the same order',[a4.last.place,b4.last.place]);
 /* a friend who is suddenly gone does not stop the race */
 await P.a.evaluate(()=>{__features.hidePanels();__pace=8;__features.raceTogether.call({ev:'bd',laps:2});});await P.b.evaluate(()=>{__features.hidePanels();__pace=8;});
 await P.b.waitForSelector('#rtCall.on',{timeout:8000});await P.b.locator('#rtCall [data-rt=join]').click();await P.a.waitForFunction(()=>__features.course.get()?.started,null,{timeout:25000});
 const b0=await look('b');check(b0.tix===b4.tix,'a friendly race takes no ticket',[b4.tix,b0.tix]);
 await P.a.waitForTimeout(2500);const w=[await look('a'),await look('b')];check(w.every(x=>x.st.gone.length===0&&!/left/.test(x.board)),'after the full wait both are in the race, nobody is taken for gone',w.map(x=>x.board));
 P.a.silent='b';await P.a.waitForFunction(()=>__features.raceTogether.state()?.gone.length===1,null,{timeout:40000}).catch(()=>{});const a5=await look('a');check(a5.on&&a5.st.gone.length===1&&/left/.test(a5.board),'a friend who drops out is marked, and the race goes on',a5.board);
 P.a.silent='';await P.a.waitForTimeout(1500);const a7=await look('a');check(!a7.on||a7.st.gone.length===0,'heard again, the friend is back in the race',a7.board);P.a.silent='b';await P.a.waitForTimeout(500);
 await P.a.waitForFunction(()=>!__features.course.get(),null,{timeout:120000});P.a.silent='';const a6=await look('a');check(a6.last.rows.find(r=>r.human)?.gone,'the card says that the friend left',a6.last);
 await P.b.evaluate(()=>__features.course.cancelCourse());
 /* friends only: a stranger of the club hears nothing */
 await P.a.waitForTimeout(800);await P.a.evaluate(()=>{__features.hidePanels();window.__f=__features.net.isFriend;__features.net.isFriend=()=>true;__features.raceTogether.call({ev:'pp',who:'friends'});});await P.a.waitForTimeout(1500);
 x=await look('b');check(!x.ring,'a race for friends does not ring at others',x.ring);await P.a.evaluate(()=>__features.course.cancelCourse());
 await P.a.context().close();await P.b.context().close();

 /* ---- on a phone ---- */
 for(const [tag,view] of [['wide',{width:844,height:390}],['tall',{width:390,height:844}]]){
  const p=P[tag]=await rider('Luna',{small:'&small',view});await p.evaluate(()=>document.body.classList.add('touch'));
  await p.evaluate(()=>document.getElementById('pvpBtn').click());await p.waitForSelector('#pvpPanel .rtpCard');await p.waitForTimeout(2500);await p.screenshot({path:out+'/page-'+tag+'.png'});
  const f=await p.evaluate(()=>{const r=document.querySelector('.rtpRow').parentElement.getBoundingClientRect(),b=[...document.querySelectorAll('.rtp button')].map(e=>e.getBoundingClientRect().height);return {l:r.left,r:r.right,w:innerWidth,min:Math.min(...b)};});check(f.l>=0&&f.r<=f.w+1&&f.min>=40,'the page fits a phone held '+tag,f);
  await p.evaluate(()=>{__pace=9;document.querySelector('#pvpPanel [data-fx="rt:go"]').click();});await p.waitForTimeout(900);await p.screenshot({path:out+'/line-'+tag+'.png'});
  const g=await p.evaluate(()=>{const R=i=>{const e=document.getElementById(i);if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display==='none'||s.visibility==='hidden'||!r.width?null:{l:r.left,r:r.right,t:r.top,b:r.bottom};},hit=(a,b)=>!!a&&!!b&&a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t,line=R('rtLine');return {line,w:innerWidth,h:innerHeight,over:['stick','jumpBtn','courseHud','seRidePace','ctx'].filter(i=>hit(line,R(i)))};});
  check(g.line&&g.line.l>=0&&g.line.r<=g.w&&g.line.t>=0&&g.line.b<=g.h&&!g.over.length,'the row of places fits and covers no control, phone held '+tag,g);
  await p.waitForFunction(()=>__features.course.get()?.started,null,{timeout:20000});await p.waitForTimeout(3500);await p.screenshot({path:out+'/race-'+tag+'.png'});
  const b=await p.evaluate(()=>{const R=i=>{const e=document.getElementById(i),r=e?.getBoundingClientRect();return r&&r.width&&getComputedStyle(e).display!=='none'?{l:r.left,r:r.right,t:r.top,b:r.bottom}:null;},hit=(a,b)=>!!a&&!!b&&a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t,l=R('ladHud');return {l,over:['stick','jumpBtn','courseHud','seRidePace','mini'].filter(i=>hit(l,R(i)))};});check(b.l&&!b.over.length,'the race board covers neither compass nor controls, phone held '+tag,b);await p.context().close();
 }
 console.log(report.checks.length+' checks, errors '+JSON.stringify(report.errors));await browser.close();process.exit(report.errors.length?1:0);
})().catch(async e=>{console.log('ERR '+e.stack);await browser?.close();process.exit(1);});
