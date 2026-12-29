/* Freckles, face paint and plasters in the running game: the two shelves of the Character screen with their pictures, trying on, saving, the next
   visit, the boy, what a friend sees, no freeze when it changes, and the page on a phone. Every WebSocket is blocked.
   QA_FROM=screen,ride,again,boy,looks,friend,phone picks parts; pictures go to QA_OUT. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-rider-face');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function ready(p,rider){
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+(p.__small||''),{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.wardrobe&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready&&__features.horse.player.rider?.rig,null,{timeout:300000});
 await p.evaluate(rider=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),...(rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});
  G.wardrobe.closeChar();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);G.weather?.go('clear',900);
  /** what lies on a rider's face: the uniforms of whichever head that rider has */
  window.__face=rig=>{const r=rig||G.horse.player.rider?.rig,f=r?.rain109?.face||r?.faceLook;return f?{on:f.uniforms.uFaceOn.value,key:f.key}:null;};
  window.__put=(x,z,h)=>{const P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};
 },rider||null);
}
async function open(small='',view={width:1180,height:738},touch=false,rider){const c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:touch}),p=await c.newPage();p.__small=small;await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));await ready(p,rider);return p;}
const face=p=>p.evaluate(()=>__face()),wears=(p,k)=>p.waitForFunction(k=>__face()?.key.startsWith(k),k,{timeout:15000}).then(()=>true,()=>false);
(async()=>{
 const FROM=process.env.QA_FROM||'',on=k=>!FROM||FROM.split(',').includes(k);
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const a=await open();let f;
 if(on('screen')){
  f=await face(a);check(f&&!f.on,'a new rider has a bare face',f);
  await a.evaluate(()=>__features.wardrobe.openChar('style'));await a.waitForSelector('#seChar.on [data-ch="style:long"]');await a.waitForTimeout(1500);
  for(const [group,tab,n] of [['appearance','freckles',6],['accessories','paint',17]]){
   await a.locator(`#seChar [data-ch="group:${group}"]`).click();await a.locator(`#seChar [data-ch="tab:${tab}"]`).click();
   const full=await a.waitForFunction(n=>document.querySelectorAll('#chGrid img').length===n,n-1,{timeout:60000}).then(()=>true,()=>false);
   const grid=await a.evaluate(()=>[...document.querySelectorAll('#chGrid .ch-card')].map(b=>[b.dataset.ch,b.querySelector('.lb').textContent,b.querySelector('.lb').scrollWidth<=b.querySelector('.lb').clientWidth+1]));
   check(full&&grid.length===n&&new Set(await a.evaluate(()=>[...document.querySelectorAll('#chGrid img')].map(i=>i.src))).size===n-1,tab+': each has its name and a picture of its own',grid);
   check(grid.every(g=>g[2]),tab+': every name fits',grid.filter(g=>!g[2]));await a.waitForTimeout(700);await a.screenshot({path:out+'/shelf-'+tab+'.png'});}
  const st=()=>a.evaluate(()=>{const W=__features.wardrobe,r=W.stageRig(),d=W.charState().draft;return {face:__face(r),paint:d.paint,freckles:d.freckles,bare:r.u.uHelmet.value===0,helmet:d.helmet,saved:__features.save.fresh().rider.paint||'none'};});
  for(const id of ['tiger','butterfly','plaster','dragon']){await a.locator(`#seChar [data-ch="accessory:paint:${id}"]`).click();await a.waitForTimeout(1100);const q=await st();check(q.paint===id&&q.face.on===1&&q.face.key.includes('|'+id+'|')&&q.saved==='none','a click paints it on: '+id,q);await a.screenshot({path:out+'/try-'+id+'.png'});}
  let q=await st();check(q.bare&&q.helmet!=='none','it is chosen from close by, with the helmet off',q);
  await a.locator('#seChar [data-ch="group:appearance"]').click();await a.locator('#seChar [data-ch="tab:freckles"]').click();await a.locator('#seChar [data-ch="accessory:freckles:many"]').click();await a.waitForTimeout(700);q=await st();check(q.freckles==='many'&&q.paint==='dragon'&&q.face.key.startsWith('many|dragon|'),'freckles stay under the paint',q);
  await a.locator('#seChar [data-ch="save"]').click();check(await wears(a,'many|dragon|'),'saved, the rider wears both',await face(a));const r=await a.evaluate(()=>{const r=__features.save.fresh().rider;return [r.freckles,r.paint];});check(r.join()==='many,dragon','and both stand in the save',r);
 }
 if(on('ride')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.helmet='none';s.rider.paint='none';s.rider.freckles='none';});G.wardrobe.applyLocal();__put(60,60,.9);});await a.waitForTimeout(1500);
  const longest=await a.evaluate(async()=>{const G=__features,ids=G.wardrobe.ACCESSORIES.paint.map(p=>p.id),bad=[];let worst=0,last=performance.now(),live=true;const beat=()=>{const n=performance.now();worst=Math.max(worst,n-last);last=n;live&&requestAnimationFrame(beat);};requestAnimationFrame(beat);await new Promise(r=>setTimeout(r,600));const calm=worst;worst=0;
   for(const id of ids){G.save.sync(s=>{s.rider.paint=id;s.rider.freckles=id==='none'?'none':'few';});G.wardrobe.applyLocal();await new Promise(r=>setTimeout(r,260));const f=__face();if(id==='none'?f.on:!f.key.includes('|'+id+'|'))bad.push([id,f]);}live=false;return {calm:Math.round(calm),worst:Math.round(worst),bad};});
  check(!longest.bad.length,'every paint goes on',longest.bad);check(longest.worst<Math.max(140,longest.calm*2.5),'and none of them makes the game stand still',longest);
  const programs=await a.evaluate(async()=>{const G=__features,n=()=>G.renderer.info.programs.length,p0=n();for(const id of ['none','tiger','none','hearts']){G.save.sync(s=>{s.rider.paint=id;});G.wardrobe.applyLocal();await new Promise(r=>setTimeout(r,200));}return [p0,n()];});check(programs[1]<=programs[0]+1,'a painted face needs no shader of its own',programs);
 }
 if(on('again')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.paint='hearts';s.rider.freckles='nose';});G.wardrobe.applyLocal();G.save.flush?.();});await a.waitForTimeout(700);await ready(a);check(await wears(a,'nose|hearts|'),'the next day it is all still there',await face(a));
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.paint='<b>';s.rider.freckles=7;});G.wardrobe.applyLocal();});await a.waitForTimeout(400);f=await face(a);check(f&&!f.on,'nonsense in a save is a bare face',f);
 }
 if(on('boy')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='m';s.rider.hairStyle='short';s.rider.helmet='none';s.rider.paint='tiger';s.rider.freckles='few';});G.wardrobe.applyLocal();});const ok=await a.waitForFunction(()=>__features.horse.player.rider?.rig?.kit.body==='m'&&__face()?.key.startsWith('few|tiger|'),null,{timeout:60000}).then(()=>true,()=>false);check(ok,'the boy can be a tiger too',await face(a));
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='f';s.rider.hairStyle='braid';});G.wardrobe.applyLocal();});check(await a.waitForFunction(()=>__features.horse.player.rider?.rig?.kit.body==='f'&&__face()?.key.startsWith('few|tiger|'),null,{timeout:60000}).then(()=>true,()=>false),'and she keeps it when she comes back',await face(a));
 }
 if(on('looks')){
  // Eight places for a whole rider: hung up at once, worn with a tap, for either body, there the next day, taken away only after asking.
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='f';s.rider.hairStyle='braid';s.rider.paint='none';s.rider.freckles='none';s.looks=[];});G.wardrobe.applyLocal();G.wardrobe.openChar('looks');});await a.waitForSelector('#seChar.on [data-ch="keep"]');
  const tap=async s=>{const e=a.locator('#seChar '+s).first();await e.scrollIntoViewIfNeeded();await e.click();await a.waitForTimeout(250);},kept=()=>a.evaluate(()=>({n:(__features.save.fresh().looks||[]).length,cards:document.querySelectorAll('#seChar .ch-kept').length,plus:!!document.querySelector('#seChar .ch-keep'),note:document.querySelector('#seChar .ch-look-note').textContent,draft:__features.wardrobe.charState().draft}));
  await tap('[data-ch="keep"]');let q=await kept();check(q.n===1&&q.cards===1&&/^Kept/.test(q.note),'a look is hung up at once',q);
  await tap('[data-ch="keep"]');q=await kept();check(q.n===1&&/already/.test(q.note),'the same look does not hang there twice',q);
  for(let i=0;i<9;i++){await a.evaluate(i=>{const G=__features,O=G.wardrobe.OUTFITS[i*4+3];G.save.sync(s=>{Object.assign(s.rider,{body:i%3===2?'m':'f',hairStyle:i%3===2?'short':['braid','bun'][i%2],outfit:O.id,shirt:O.shirt,pants:O.pants,boots:O.boots||null,helmet:i%2?'none':'#2e2e38',paint:['tiger','none','hearts'][i%3],freckles:i%2?'many':'none'});});G.wardrobe.closeChar();G.wardrobe.openChar('looks');},i);await a.waitForTimeout(250);if(i<7)await tap('[data-ch="keep"]');}
  q=await kept();check(q.n===8&&q.cards===8&&!q.plus,'eight places, and then no more',{...q,draft:0});
  const drawn=await a.waitForFunction(()=>document.querySelectorAll('#seChar .ch-kept img').length===8,null,{timeout:90000}).then(()=>true,()=>false),pics=await a.evaluate(()=>[...document.querySelectorAll('#seChar .ch-kept img')].map(i=>i.src));check(drawn&&new Set(pics).size===8,'every look has a picture of its own, girls and boys',pics.length);
  await a.evaluate(()=>{document.getElementById('chGrid').scrollTop=0;});await a.waitForTimeout(400);await a.screenshot({path:out+'/looks.png'});
  const want=await a.evaluate(()=>__features.save.fresh().looks[3]);await a.locator('#seChar .ch-kept .ch-card').nth(3).scrollIntoViewIfNeeded();await a.locator('#seChar .ch-kept .ch-card').nth(3).click();await a.waitForTimeout(400);q=await kept();
  check(Object.entries(want).every(([k,v])=>q.draft[k]===v),'a tap puts the whole look on',{want,draft:q.draft});check(await a.evaluate(()=>document.querySelectorAll('#seChar .ch-kept .ch-card')[3].classList.contains('sel')),'and marks it');
  await a.locator('#seChar [data-ch="save"]').click();await a.waitForTimeout(500);const r=await a.evaluate(()=>__features.save.fresh().rider);check(Object.entries(want).every(([k,v])=>r[k]===v),'saved, that is what the rider wears',{want,r});
  await a.evaluate(()=>__features.save.flush?.());await a.waitForTimeout(500);await ready(a);await a.evaluate(()=>__features.wardrobe.openChar('looks'));await a.waitForSelector('#seChar.on .ch-kept');q=await kept();check(q.n===8&&q.cards===8,'the next day all eight still hang there',{...q,draft:0});
  await a.locator('#seChar .ch-away').nth(1).click();await a.waitForTimeout(250);let still=(await kept()).n;await a.locator('#seChar .ch-asks [data-ch="away:"]').click();await a.waitForTimeout(250);check(still===8&&(await kept()).cards===8&&!await a.locator('#seChar .ch-asks').count(),'taking one away asks first');
  const gone=await a.evaluate(()=>JSON.stringify(__features.save.fresh().looks[1]));await a.locator('#seChar .ch-away').nth(1).click();await a.locator('#seChar .ch-asks [data-ch^="drop:"]').click();await a.waitForTimeout(250);q=await kept();check(q.n===7&&q.cards===7&&q.plus&&!(await a.evaluate(()=>__features.save.fresh().looks.map(l=>JSON.stringify(l)))).includes(gone),'and takes away the right one',{...q,draft:0});
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.looks=[null,7,{hairStyle:'<b>',outfit:'no such',paint:{}},'x'];});G.wardrobe.closeChar();G.wardrobe.openChar('looks');});await a.waitForTimeout(500);check((await kept()).cards>0,'nonsense in a save does not break the shelf');
  await a.evaluate(()=>{const G=__features;G.wardrobe.closeChar();G.save.sync(s=>{s.looks=[];s.rider.body='f';s.rider.hairStyle='braid';});G.wardrobe.applyLocal();});await a.waitForTimeout(600);
 }
 if(on('friend')){
  const b=await open(),P={a,b};
  for(const [k,o] of [['a','b'],['b','a']])await P[k].exposeFunction('__send',(t,m)=>{P[o].evaluate(([t,m])=>__features.net.onMessage(t,m),[t,m]).catch(()=>{});});
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='f';s.rider.paint='rainbow';s.rider.freckles='many';s.rider.helmet='none';});G.wardrobe.applyLocal();});
  for(const k of ['a','b'])await P[k].evaluate(k=>{const G=__features;G.save.sync(s=>{s.club='qa-two';});G.net.net.club='qa-two';G.net.net.client={connected:true,publish:(t,m)=>__send(t,m),subscribe(){},end(){},on(){}};__put(k==='a'?60:62,k==='a'?66:60,.9);},k);
  const seen=()=>b.evaluate(()=>{const r=Object.values(__features.horse.remotes)[0],q=r?.rider||r?.parts?.rider||r?.ent?.rider;return q?.rig?__face(q.rig):null;});let s=null;
  const until=async k=>{for(let i=0;i<70;i++){s=await seen();if(s?.key.startsWith(k))return true;await b.waitForTimeout(500);}return false;};
  check(await until('many|rainbow|'),'a friend sees the rainbow and the freckles',s);await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.paint='none';s.rider.freckles='none';});G.wardrobe.applyLocal();});
  let bare=false;for(let i=0;i<40&&!bare;i++){s=await seen();bare=s?.on===0;await b.waitForTimeout(400);}check(bare,'and that it has been washed off',s);await b.close();
 }
 await a.close();
 if(on('phone'))for(const [w,hh,n] of [[844,390,'wide'],[390,844,'tall']]){const p=await open('&small',{width:w,height:hh},true);
  await p.evaluate(()=>{document.body.classList.add('touch');__features.wardrobe.openChar('paint');});await p.waitForSelector('#seChar.on [data-ch="accessory:paint:kitten"]');await p.waitForFunction(()=>document.querySelectorAll('#chGrid img').length===16,null,{timeout:60000}).catch(()=>{});const c=p.locator('#seChar [data-ch="accessory:paint:kitten"]');await c.scrollIntoViewIfNeeded();await c.tap();await p.waitForTimeout(1500);
  check(await p.evaluate(()=>__features.wardrobe.charState().draft.paint)==='kitten','phone '+n+': a tap paints the kitten on');await p.screenshot({path:out+'/phone-'+n+'.png'});
  const strip=await p.evaluate(()=>{const s=document.getElementById('chStrip');return {page:document.getElementById('seChar').scrollWidth<=innerWidth,tabs:[...s.querySelectorAll('.ch-cat:not([hidden])')].map(b=>Math.round(b.getBoundingClientRect().height))};});check(strip.page&&strip.tabs.every(x=>x>=40),'phone '+n+': the shelves are big enough for a finger',strip);
  await p.locator('#seChar [data-ch="save"]').tap();check(await wears(p,'none|kitten|')&&/\|512$/.test((await face(p)).key),'phone '+n+': and it is worn, on a smaller picture',await face(p));await p.close();}
 check(!report.errors.length||report.errors.every(e=>report.checks.includes(e)),'no page errors',report.errors.filter(e=>!report.checks.includes(e)));
 await browser.close();console.log((report.errors.length?'FAILED '+report.errors.length:'all fine')+' / '+report.checks.length);process.exit(report.errors.length?1:0);
})().catch(async e=>{console.error('CRASH',e.message.slice(0,900));try{await browser?.close();}catch{}process.exit(2);});
