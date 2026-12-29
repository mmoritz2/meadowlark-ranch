/* Trousers, boots and gloves in the running game: three shelves of the Character screen with their pictures, trying on, getting one with dust, saving,
   the next visit, the boy, what a friend sees, no freeze when they change, and the page on a phone. Every WebSocket is blocked.
   QA_FROM=screen,ride,again,boy,friend,phone picks parts; pictures go to QA_OUT. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-rider-mix');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function ready(p,rider){
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+(p.__small||''),{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.wardrobe&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready&&__features.horse.player.rider?.rig,null,{timeout:300000});
 await p.evaluate(rider=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),...(rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});
  G.wardrobe.closeChar();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);G.weather?.go('clear',900);
  /** which trousers, boots and gloves a rider wears, as the shader sees it */
  window.__mix=rig=>{const r=rig||G.horse.player.rider?.rig,m=r?.rain109?.mix||r?.mix;const h=m?.uniforms.hands;return m?[m.uniforms.legs.uMixKind.value,m.uniforms.feet.uMixKind.value,h.uMixKind.value?h.uMixKind.value+'#'+h.uMixA.value.getHexString():0].join():null;};
  window.__put=(x,z,h)=>{const P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};
 },rider||null);
}
async function open(small='',view={width:1180,height:738},touch=false,rider){const c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:touch}),p=await c.newPage();p.__small=small;await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));await ready(p,rider);return p;}
const mix=p=>p.evaluate(()=>__mix()),wears=(p,k)=>p.waitForFunction(k=>__mix()===k,k,{timeout:15000}).then(()=>true,()=>false);
(async()=>{
 const FROM=process.env.QA_FROM||'',on=k=>!FROM||FROM.split(',').includes(k);
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const a=await open(),IDS=await a.evaluate(()=>Object.fromEntries(['legs','feet','hands'].map(k=>[k,__features.wardrobe.ACCESSORIES[k].map(x=>x.id)]))),GLOVE=await a.evaluate(()=>Object.fromEntries(__features.wardrobe.ACCESSORIES.hands.map(x=>[x.id,x.kind?x.kind+x.a:0]))),num=(l,f,h)=>[IDS.legs.indexOf(l),IDS.feet.indexOf(f),GLOVE[h]].join();
 if(on('screen')){
  check(await mix(a)==='0,0,0','a new rider wears riding breeches, tall boots and no gloves',await mix(a));
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.dust=20;s.wardrobe.owned={};s.rider.helmet='none';s.rider.outfit='polo';});G.wardrobe.applyLocal();G.wardrobe.openChar('legs');});await a.waitForSelector('#seChar.on [data-ch="accessory:legs:jeans"]');await a.waitForTimeout(1500);
  for(const tab of ['legs','feet','hands']){
   await a.locator(`#seChar [data-ch="tab:${tab}"]`).click();const n=IDS[tab].length;
   const full=await a.waitForFunction(n=>document.querySelectorAll('#chGrid img').length===n,n,{timeout:60000}).then(()=>true,()=>false);
   const grid=await a.evaluate(()=>[...document.querySelectorAll('#chGrid .ch-card')].map(b=>[b.dataset.ch,b.querySelector('.lb').textContent,b.querySelector('.lb').scrollWidth<=b.querySelector('.lb').clientWidth+1]));
   check(full&&grid.length===n&&new Set(await a.evaluate(()=>[...document.querySelectorAll('#chGrid img')].map(i=>i.src))).size===n,tab+': each has its name and a picture of its own',grid);
   check(grid.every(g=>g[2]),tab+': every name fits',grid.filter(g=>!g[2]));await a.waitForTimeout(700);await a.screenshot({path:out+'/shelf-'+tab+'.png'});
   check(await a.evaluate(()=>{const s=document.getElementById('chStrip').getBoundingClientRect(),b=document.querySelector('#chStrip .ch-cat.on').getBoundingClientRect();return b.left>=s.left-1&&b.right<=s.right+1;}),tab+': its button is in sight');
  }
  const st=()=>a.evaluate(()=>{const W=__features.wardrobe,s=__features.save.fresh(),d=W.charState().draft;return {mix:__mix(W.stageRig()),draft:[d.legs,d.feet,d.hands],dust:s.dust,owned:Object.keys(s.wardrobe.owned),saved:[s.rider.legs,s.rider.feet,s.rider.hands],note:document.querySelector('#seChar .ch-look-note')?.textContent};});
  await a.locator('#seChar [data-ch="accessory:hands:hearts"], #seChar [data-ch="accessory:hands:heart"]').first().click();await a.waitForTimeout(600);let q=await st();const heart=q.draft[2];
  check(q.mix===num('none','none',heart)&&q.dust===20&&!q.owned.length,'a click only tries it on, and nothing is taken',q);
  await a.locator('#seChar [data-ch="save"]').click();await a.waitForTimeout(500);check(await mix(a)==='0,0,0','what was only tried on is not worn away',await mix(a));
  await a.evaluate(()=>__features.wardrobe.openChar('hands'));await a.waitForSelector(`#seChar.on [data-ch="get:hands:${heart}"]`);await a.locator(`#seChar [data-ch="get:hands:${heart}"]`).click();await a.waitForTimeout(600);q=await st();
  const price=await a.evaluate(id=>__features.wardrobe.ACCESSORIES.hands.find(x=>x.id===id).cost,heart);
  check(q.dust===20-price&&q.owned.join()==='hands_'+heart&&q.mix===num('none','none',heart)&&/yours/.test(q.note)&&!await a.locator(`#seChar [data-ch="get:hands:${heart}"]`).count(),'its price is taken once, and then it is the rider\'s',q);
  await a.evaluate(()=>__features.save.sync(s=>{s.dust=1;}));await a.locator('#seChar [data-ch="tab:legs"]').click();await a.locator('#seChar [data-ch^="get:legs:"]').last().click();await a.waitForTimeout(400);q=await st();
  check(q.dust===1&&q.owned.length===1&&/costs/.test(q.note)&&q.draft[0]!=='none','too little dust: nothing is taken, it says so, and it can still be tried on',q);
  const free=await a.evaluate(()=>['legs','feet'].map(k=>__features.wardrobe.ACCESSORIES[k].filter(x=>!x.cost)[1]?.id));
  await a.locator(`#seChar [data-ch="accessory:legs:${free[0]}"]`).click();await a.locator('#seChar [data-ch="tab:feet"]').click();if(free[1])await a.locator(`#seChar [data-ch="accessory:feet:${free[1]}"]`).click();await a.waitForTimeout(300);
  await a.locator('#seChar [data-ch="save"]').click();check(await wears(a,num(free[0],free[1]||'none',heart)),'saved, the rider wears all three',await mix(a));
 }
 if(on('ride')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{for(const id of G.wardrobe.GEAR)s.wardrobe.owned[id]=1;s.rider.helmet='none';s.rider.outfit='polo';});G.wardrobe.applyLocal();__put(60,60,.9);});await a.waitForTimeout(1500);
  const r=await a.evaluate(async ([IDS,GLOVE])=>{const G=__features,bad=[];let worst=0,last=performance.now(),live=true;const beat=()=>{const n=performance.now();worst=Math.max(worst,n-last);last=n;live&&requestAnimationFrame(beat);};requestAnimationFrame(beat);await new Promise(r=>setTimeout(r,600));const calm=worst,programs=G.renderer.info.programs.length;worst=0;
   for(const [slot,ids] of Object.entries(IDS))for(const [i,id] of ids.entries()){G.save.sync(s=>{s.rider[slot]=id;});G.wardrobe.applyLocal();await new Promise(r=>setTimeout(r,160));if(__mix().split(',')[['legs','feet','hands'].indexOf(slot)]!==String(slot==='hands'?GLOVE[id]:i))bad.push([slot,id,__mix()]);}
   live=false;return {calm:Math.round(calm),worst:Math.round(worst),bad,programs:[programs,G.renderer.info.programs.length]};},[IDS,GLOVE]);
  check(!r.bad.length,'every piece goes on',r.bad);check(r.worst<Math.max(140,r.calm*2.5),'and none of them makes the game stand still',r);check(r.programs[1]<=r.programs[0]+1,'and none needs a shader of its own',r.programs);
  // Any top with any trousers, boots and gloves, girl and boy in turn: always the pieces that were chosen, never an error.
  const w=await a.evaluate(async ([IDS,GLOVE])=>{const G=__features,W=G.wardrobe,bad=[];let seed=7;const any=l=>l[(seed=seed*48271%2147483647)%l.length];for(let i=0;i<200;i++){const o=any(W.OUTFITS),want=[any(IDS.legs),any(IDS.feet),any(IDS.hands)];G.save.sync(s=>{Object.assign(s.rider,{outfit:o.id,shirt:o.shirt,pants:o.pants,boots:o.boots||null,legs:want[0],feet:want[1],hands:want[2]});});W.applyLocal();await new Promise(r=>requestAnimationFrame(r));const got=__mix(),is=[IDS.legs.indexOf(want[0]),IDS.feet.indexOf(want[1]),GLOVE[want[2]]].join();if(got!==is)bad.push([o.id,want,got]);}return bad;},[IDS,GLOVE]);check(!w.length,'two hundred mixes, and each is what was chosen',w.slice(0,5));
 }
 if(on('again')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{for(const id of G.wardrobe.GEAR)s.wardrobe.owned[id]=1;s.rider.legs='cord';s.rider.feet='western';s.rider.hands='wool';});G.wardrobe.applyLocal();G.save.flush?.();});await a.waitForTimeout(700);await ready(a);check(await wears(a,num('cord','western','wool')),'the next day it is all still there',await mix(a));
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.legs='<b>';s.rider.feet=7;s.rider.hands={};});G.wardrobe.applyLocal();});await a.waitForTimeout(400);check(await mix(a)==='0,0,0','nonsense in a save is the plain pieces',await mix(a));
 }
 if(on('boy')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='m';s.rider.hairStyle='short';s.rider.legs='check';s.rider.feet='daisy';s.rider.hands='stars';});G.wardrobe.applyLocal();});const want=num('check','daisy','stars');const ok=await a.waitForFunction(k=>__features.horse.player.rider?.rig?.kit.body==='m'&&__mix()===k,want,{timeout:60000}).then(()=>true,()=>false);check(ok,'the boy wears them too',await mix(a));
  for(const tab of ['legs','feet','hands']){await a.evaluate(tab=>{__features.wardrobe.closeChar();__features.wardrobe.openChar(tab);},tab);const n=IDS[tab].length;check(await a.waitForFunction(n=>document.querySelectorAll('#chGrid img').length===n,n,{timeout:60000}).then(()=>true,()=>false),'his '+tab+' have their pictures');await a.waitForTimeout(900);await a.screenshot({path:out+'/boy-'+tab+'.png'});}
  await a.evaluate(()=>{const G=__features;G.wardrobe.closeChar();G.save.sync(s=>{s.rider.body='f';s.rider.hairStyle='braid';});G.wardrobe.applyLocal();});check(await a.waitForFunction(k=>__features.horse.player.rider?.rig?.kit.body==='f'&&__mix()===k,want,{timeout:60000}).then(()=>true,()=>false),'and she keeps them when she comes back',await mix(a));
 }
 if(on('friend')){
  const b=await open(),P={a,b};
  for(const [k,o] of [['a','b'],['b','a']])await P[k].exposeFunction('__send',(t,m)=>{P[o].evaluate(([t,m])=>__features.net.onMessage(t,m),[t,m]).catch(()=>{});});
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='f';s.rider.legs='stars';s.rider.feet='winter';s.rider.hands='crochet';});G.wardrobe.applyLocal();});
  for(const k of ['a','b'])await P[k].evaluate(k=>{const G=__features;G.save.sync(s=>{s.club='qa-two';});G.net.net.club='qa-two';G.net.net.client={connected:true,publish:(t,m)=>__send(t,m),subscribe(){},end(){},on(){}};__put(k==='a'?60:62,k==='a'?66:60,.9);},k);
  const seen=()=>b.evaluate(()=>{const r=Object.values(__features.horse.remotes)[0],q=r?.rider||r?.parts?.rider||r?.ent?.rider;return q?.rig?__mix(q.rig):null;});let s=null;
  const until=async k=>{for(let i=0;i<70;i++){s=await seen();if(s===k)return true;await b.waitForTimeout(500);}return false;};
  check(await until(num('stars','winter','crochet')),'a friend sees the same trousers, boots and gloves',s);await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.legs=s.rider.feet=s.rider.hands='none';});G.wardrobe.applyLocal();});check(await until('0,0,0'),'and sees them changed back',s);await b.close();
 }
 await a.close();
 if(on('phone'))for(const [w,hh,n] of [[844,390,'wide'],[390,844,'tall']]){const p=await open('&small',{width:w,height:hh},true);
  await p.evaluate(()=>{document.body.classList.add('touch');const G=__features;G.save.sync(s=>{s.dust=50;});G.wardrobe.openChar('feet');});await p.waitForSelector('#seChar.on [data-ch="accessory:feet:western"]');await p.waitForFunction(n=>document.querySelectorAll('#chGrid img').length===n,IDS.feet.length,{timeout:60000}).catch(()=>{});await p.waitForTimeout(800);await p.screenshot({path:out+'/phone-'+n+'.png'});
  const g=p.locator('#seChar [data-ch="get:feet:western"]'),paid=await g.count();if(paid){await g.scrollIntoViewIfNeeded();await g.tap();}const c=p.locator('#seChar [data-ch="accessory:feet:western"]');await c.scrollIntoViewIfNeeded();await c.tap();await p.waitForTimeout(900);
  check(await p.evaluate(()=>__features.wardrobe.charState().draft.feet)==='western','phone '+n+': a tap puts the boots on');
  const strip=await p.evaluate(()=>{const s=document.getElementById('chStrip'),r=b=>b.getBoundingClientRect();return {page:document.getElementById('seChar').scrollWidth<=innerWidth,tabs:[...s.querySelectorAll('.ch-cat:not([hidden])')].map(b=>[b.textContent.trim(),Math.round(r(b).width),Math.round(r(b).height),b.scrollWidth<=b.clientWidth+1])};});check(strip.page&&strip.tabs.every(x=>x[1]>=40&&x[2]>=40&&x[3]),'phone '+n+': the shelves are big enough for a finger, and their names fit',strip);
  await p.locator('#seChar [data-ch="save"]').tap();check(await wears(p,num('none','western','none')),'phone '+n+': and they are worn',await mix(p));await p.close();}
 check(!report.errors.length||report.errors.every(e=>report.checks.includes(e)),'no page errors',report.errors.filter(e=>!report.checks.includes(e)));
 await browser.close();console.log((report.errors.length?'FAILED '+report.errors.length:'all fine')+' / '+report.checks.length);process.exit(report.errors.length?1:0);
})().catch(async e=>{console.error('CRASH',e.message.slice(0,900));try{await browser?.close();}catch{}process.exit(2);});
