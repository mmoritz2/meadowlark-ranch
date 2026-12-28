/* The three wishes of the week in the running game: the page, the ribbons behind the saddle, the help in the race, the pay. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-race-wishes');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function open(small='',view={width:1180,height:738}){
 const c=await browser.newContext({viewport:view,serviceWorkers:'block'}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,200)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+small,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.raceWishes&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});
 await p.evaluate(()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.unlocked=s.unlocked||{};for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;delete s.raceWish;});
  G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);window.__toasts=[];const T=document.getElementById('toasts');
  /* horse(steps): a horse that grants the three wishes of the River Run that far */
  window.__horse=(at,ev='rr',cap=true)=>{const w=G.raceWishes.of({id:ev}),h=G.horse.ridden(),all=Object.keys(G.tables.PERS),heart={brave:['relaxed','aloof'],eager:['energetic','challenging'],friendly:['social','relaxed'],watchful:['alert','aloof'],bold:['challenging','alert'],merry:['energetic','social']}[w.heart];
   h.pers=at[0]===2?heart[0]:all.find(p=>!heart.includes(p));h.bond=at[0]===1?50:at[0]===2?50:10;h.level=30;h.stats={speed:3,stamina:3,jump:3,accel:3,agility:3};h.gear={};w.legs.forEach((k,i)=>{h.stats[k]=[3,4,8][at[i+1]];});
   G.save.sync(s=>{const o=s.horses.find(x=>x.id===h.id);if(o)Object.assign(o,{pers:h.pers,bond:h.bond,level:30,stats:{...h.stats},gear:{}});});return G.raceWishes.steps({id:ev},h);};
  window.__pace=0;G.on('ride',R=>{const c=G.course.get(),P=G.horse.player;if(!c?.started||!__pace)return;const j=c.jumps[c.idx];if(!j)return;let d=Math.atan2(j.x-P.pos.x,j.z-P.pos.z)-P.heading;d=Math.atan2(Math.sin(d),Math.cos(d));P.heading+=Math.max(-.06,Math.min(.06,d));R.target=__pace;});
  window.__line=(ev='rr')=>{const e=G.tables.EVENTS3.find(e=>e.id===ev);G.hidePanels();G.course.cancelCourse?.();G.course.startCourse(e,1);const c=G.course.get();return {w:c?.wishes,calm:c?.calm,gate:c?.gateMore,rail:c?.railShare,pad:G.horse.player.padMore};};window.__tied=()=>new Promise(ok=>setTimeout(()=>ok(!!__features.raceWishes.ribbons()?.on),1600));});
 return p;
}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 let p=await open();
 /* ---- the page ---- */
 check(await p.evaluate(()=>{const G=__features;return ['rr','r1','r2','pp','bd','wt','l1'].every(id=>JSON.stringify(G.tables.EVENTS3.find(e=>e.id===id).traits)===JSON.stringify(G.raceWishes.of({id}).legs));}),'the strengths of the week are the ones each race favours');
 let at=await p.evaluate(()=>__horse([1,2,0]));check(JSON.stringify(at)==='[1,2,0]','a friend counts as a first step, a strength of eight all the way',at);
 await p.evaluate(()=>{document.getElementById('eventsBtn').click();__features.seEvents.openPage('rr');});await p.waitForSelector('#seEv .rwCard');
 let t=await p.locator('#seEv .rwCard').innerText();check(await p.locator('#seEv .rwWish').count()===3&&/2 of 3 wishes/.test(t)&&/Would give/.test(t)&&/90 coins/.test(t),'the page of a race shows three wishes, how far the horse grants them and what they pay',t);
 check(!/undefined|NaN|\[object/.test(t),'no broken words on it',t);check(await p.locator('#seEv [data-sev^="wish:"]').count()===1,'one button to train what is missing');
 await p.evaluate(()=>document.querySelector('#seEv .rwCard').scrollIntoView({block:'center'}));await p.waitForTimeout(400);await p.screenshot({path:out+'/page.png'});
 await p.locator('#seEv [data-sev="prepare:myhorses"]').first().click();check(await p.locator('#seEv .rwLine').count()>=1,'the horses to choose from show their wishes');await p.locator('#seEv [data-sev="horses:back"]').click();
 const leg=await p.evaluate(()=>__features.raceWishes.of({id:'rr'}).legs[1]);await p.locator('#seEv [data-sev="wish:'+leg+'"]').click();await p.waitForTimeout(1500);
 check(await p.evaluate(()=>!document.getElementById('seEv').classList.contains('on')||!!__features.course.drillActive?.()),'the button leads to the training',leg);
 await p.evaluate(()=>{__features.course.cancelDrill?.();__features.hidePanels();});await p.waitForTimeout(400);
 await p.evaluate(()=>document.getElementById('pvpBtn').click());await p.waitForSelector('#pvpPanel .rtpWish .rwDots');check(await p.locator('#pvpPanel .rtpWish .rwDots').count()===7,'the Race Club shows the wishes of all seven races');await p.evaluate(()=>__features.hidePanels());

 /* ---- in the race ---- */
 at=await p.evaluate(async()=>{__horse([0,0,0]);const l=__line();l.on=await __tied();return l;});check(at.w&&!at.calm&&!at.pad&&!at.gate&&at.rail===1&&!at.on,'a horse that grants nothing gets no help and wears no ribbon',at);
 at=await p.evaluate(async()=>{__horse([2,2,1]);const l=__line();l.on=await __tied();return l;});check(at.calm===2&&at.on===true&&at.w.at.join()==='2,2,1','a horse that fits wears its ribbons',at);
 await p.waitForTimeout(2500);const r1=await p.evaluate(()=>__features.raceWishes.ribbons().state());check(r1.cords===6&&r1.inside===0,'they lie on the back, not in it',r1);await p.screenshot({path:out+'/line.png'});
 /* two bumps cost nothing, the third does */
 const bumps=await p.evaluate(async()=>{const G=__features,P=G.horse.player,c=G.course.get(),out=[];for(let i=0;i<200&&!c.started;i++)await new Promise(r=>setTimeout(r,100));
  for(let n=0;n<3;n++){for(const h of c.hazards)h.cd=0;const h=c.hazards[0];P.pos.x=h.x-2.6;P.pos.z=h.z;P.heading=Math.PI/2;P.speed=7;const t0=c.t,q0=performance.now();let v=0;for(let i=0;i<200;i++){P.speed=Math.max(P.speed,6);await new Promise(r=>requestAnimationFrame(r));if(h.cd>0){v=1;break;}}out.push(v?Math.round((c.t-t0-(performance.now()-q0)/1000)*2)/2:null);P.pos.x-=6;await new Promise(r=>setTimeout(r,150));}return {out,calm:c.calm};});
 check(bumps.out.join()==='0,0,1'&&bumps.calm===0,'the first two bumps cost no time, the third a second',bumps);
 await p.evaluate(()=>__features.course.cancelCourse());await p.waitForTimeout(300);check(await p.evaluate(()=>!__features.raceWishes.ribbons().on&&!__features.horse.player.padMore),'afterwards the ribbons are off');

 /* ---- the pay ---- */
 await p.evaluate(()=>{__horse([1,1,0]);__line();window.__c0=__features.save.fresh().coins;__pace=11;});await p.waitForFunction(()=>!__features.course.get(),null,{timeout:180000});await p.waitForTimeout(1500);
 t=await p.locator('#resultPanel').innerText();let s=await p.evaluate(()=>__features.save.fresh().raceWish);check(/three wishes/i.test(t)&&/\+60/.test(t)&&s?.got.rr===2,'the first time this week they pay, and the card says so',{t:t.slice(0,600),s});await p.screenshot({path:out+'/card.png'});
 await p.evaluate(()=>{__line();});await p.waitForFunction(()=>!__features.course.get(),null,{timeout:180000});await p.waitForTimeout(1500);
 t=await p.locator('#resultPanel').innerText();s=await p.evaluate(()=>__features.save.fresh().raceWish);check(/three wishes/i.test(t)&&!/\+60/.test(t.split('The score')[0])&&s.got.rr===2,'the second time they do not',{t:t.slice(0,500),s});
 /* a new week */
 const turn=await p.evaluate(async()=>{const G=__features;G.hidePanels();const a=JSON.stringify(G.raceWishes.of({id:'rr'})),old=G.time.weekKey;G.time.weekKey=()=>'2027-3';const b=JSON.stringify(G.raceWishes.of({id:'rr'})),tr=G.tables.EVENTS3.find(e=>e.id==='rr').traits.join();G.time.weekKey=old;return {a,b,tr};});check(turn.b.includes(turn.tr.split(',')[0])&&turn.a!==turn.b,'a new week wishes for something else',turn);
 await p.context().close();

 /* ---- on a phone ---- */
 for(const [tag,view] of [['wide',{width:844,height:390}],['tall',{width:390,height:844}]]){
  p=await open('&small',view);await p.evaluate(()=>{document.body.classList.add('touch');__horse([0,1,2]);document.getElementById('eventsBtn').click();__features.seEvents.openPage('rr');});await p.waitForSelector('#seEv .rwCard');await p.waitForTimeout(800);await p.evaluate(()=>document.querySelector('#seEv .rwCard').scrollIntoView({block:'start'}));await p.waitForTimeout(300);await p.screenshot({path:out+'/page-'+tag+'.png'});
  const f=await p.evaluate(()=>{const q=[...document.querySelectorAll('#seEv .rwCard *')].map(e=>e.getBoundingClientRect()),c=document.querySelector('#seEv .rwCard').getBoundingClientRect();return {out:q.filter(r=>r.width&&(r.left<c.left-1||r.right>c.right+1)).length,l:c.left,r:c.right,w:innerWidth,min:Math.min(...[...document.querySelectorAll('#seEv .rwCard button')].map(b=>b.getBoundingClientRect().height))};});check(!f.out&&f.l>=0&&f.r<=f.w+1&&f.min>=44,'the wishes fit a phone held '+tag,f);
  const l=await p.evaluate(async()=>{__features.hidePanels();const l=__line();l.on=await __tied();return l;});check(l.on,'the ribbons are there on a phone held '+tag,l);await p.context().close();
 }
 console.log(report.checks.length+' checks, errors '+JSON.stringify(report.errors));await browser.close();process.exit(report.errors.length?1:0);
})().catch(async e=>{console.log('ERR '+e.stack);await browser?.close();process.exit(1);});
