/* The girl's grown hairstyles in the running game: the Character screen with all pictures, trying on, saving, the next visit, helmet on and
   off, the gallop, a stop, time standing still for a photograph, first person, on foot, what a friend sees, and the page on a phone.
   Two riders: every WebSocket is blocked, and what one page sends is handed straight to the other one. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-rider-locks');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function ready(p,rider){
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+(p.__small||''),{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.wardrobe&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready&&__features.horse.player.rider?.rig,null,{timeout:300000});
 await p.evaluate(rider=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),...(rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});
  G.wardrobe.closeChar();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);G.weather?.go('clear',900);
  window.__hair=o=>{const r=(o||G.horse.player.rider)?.rig,L=r?.rain109?.hair?.locks;if(!L)return null;const c=L.chains?.length?L.chains:null,seen=m=>{for(let q=m;q;q=q.parent)if(!q.visible)return false;return !!m;};
   const back=G.horse.player.heading,mean=c&&c.reduce((a,k)=>{const t=k.p[k.p.length-1],f=k.p[0];a[0]+=((t.x-f.x)*Math.sin(back)+(t.z-f.z)*Math.cos(back))/c.length;a[1]+=(t.y-f.y)/c.length;return a;},[0,0]);
   return {on:L.on,name:L.name,seen:seen(L.mesh),ahead:mean&&+mean[0].toFixed(3),down:mean&&+mean[1].toFixed(3),tip:c&&c[0].p[c[0].p.length-1].toArray().map(v=>+v.toFixed(4)),crown:!!r.rain109.hair.parts?.get?.('hair_main')?.visible};};
  window.__put=(x,z,h)=>{const P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};
  window.__key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code==='KeyW'?'w':code==='ShiftLeft'?'Shift':code,bubbles:true}));
 },rider||null);
}
async function open(small='',view={width:1180,height:738},touch=false){const c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:touch}),p=await c.newPage();p.__small=small;await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));await ready(p);return p;}
const hair=p=>p.evaluate(()=>__hair()),worn=(p,name)=>p.waitForFunction(n=>__hair()?.name===n,name,{timeout:15000}).then(()=>true,()=>false);
(async()=>{
 const FROM=process.env.QA_FROM||'',on=k=>!FROM||FROM.split(',').includes(k);
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const a=await open();let h;
 /* ---- the Character screen ---- */
 if(on('screen')){
  h=await hair(a);check(h&&!h.on,'a new rider has the ponytail she always had',h);
  await a.evaluate(()=>__features.wardrobe.openChar('style'));await a.waitForSelector('#seChar.on [data-ch="style:long"]');await a.waitForTimeout(2500);
  let grid=await a.evaluate(()=>[...document.querySelectorAll('#seChar [data-ch^="style:"]')].map(b=>{const i=b.querySelector('img');return [b.dataset.ch.slice(6),b.textContent.trim(),!!i&&i.complete&&i.naturalWidth>0];}));
  check(grid.length===18&&new Set(grid.map(g=>g[0])).size===18,'eighteen hairstyles stand on the Character screen',grid.map(g=>g[0]));
  check(grid.every(g=>g[2]&&g[1].length>2),'each has its name and its picture',grid.filter(g=>!g[2]));
  const wears=()=>a.evaluate(()=>{const c=__features.wardrobe.charState();return {draft:c.draft.hairStyle,rider:c.rider};});
  const lab=n=>a.waitForFunction(n=>{const m=__features.wardrobe.stageRig?.()?.rain109?.hair?.locks;return m?m.name.replace(/-h$/,'')===n:null;},n,{timeout:15000}).then(()=>true,()=>false);
  for(const s of ['long','twinbraids','coils']){await a.locator(`#seChar [data-ch="style:${s}"]`).click();check((await wears()).draft===s&&await lab(s),'a click tries it on: '+s,await wears());await a.waitForTimeout(1500);await a.screenshot({path:out+'/turn-'+s+'.png'});await a.waitForTimeout(2300);await a.screenshot({path:out+'/try-'+s+'.png'});}
  const st=()=>a.evaluate(()=>{const W=__features.wardrobe,r=W.stageRig();return {bare:r.u.uHelmet.value===0,note:!document.getElementById('chBare').hidden,helmet:W.charState().draft.helmet,zoom:document.querySelector('#seChar [data-ch=zoom]').classList.contains('on')};});
  let q=await st();check(q.bare&&q.note&&q.zoom&&q.helmet!=='none','hair is chosen from close by, with the helmet off',q);
  await a.locator('#seChar [data-ch="tab:eyes"]').click();q=await st();check(!q.bare&&!q.note&&q.zoom,'for her eyes it is back on',q);
  await a.locator('#seChar [data-ch="group:outfit"]').click();q=await st();check(!q.zoom&&!q.bare,'clothes are seen from head to foot',q);
  await a.locator('#seChar [data-ch="group:appearance"]').click();await a.locator('#seChar [data-ch="tab:style"]').click();
  check((await a.evaluate(()=>__features.save.fresh().rider.hairStyle))!=='coils','trying on changes nothing yet');
  await a.locator('#seChar [data-ch="style:long"]').click();await a.locator('#seChar [data-ch="save"]').click();
  const helmet=await a.evaluate(()=>__features.save.fresh().rider.helmet!=='none');
  check(helmet&&await worn(a,'long-h'),'saved, she wears it on her horse, under her helmet',await hair(a));check(await a.evaluate(()=>__features.save.fresh().rider.hairStyle)==='long','and it stands in the save');
 }
 /* ---- helmet ---- */
 if(on('helmet')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.hairStyle='long';});G.ui.dispatch('wd:wear:helmet:#2e2e38');});check(await worn(a,'long-h'),'with a helmet the hair lies flat under it',await hair(a));
  await a.evaluate(()=>__features.ui.dispatch('wd:wear:helmet:none'));check(await worn(a,'long'),'without it, it is open again',await hair(a));
 }
 /* ---- the ride ---- */
 if(on('ride')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.hairStyle='long';s.rider.helmet='none';});G.wardrobe.applyLocal();__put(60,60,.9);});await worn(a,'long');await a.waitForTimeout(1600);
  const calm=await hair(a);check(calm.down<-.2&&Math.abs(calm.ahead)<.08,'at rest it hangs down',calm);await a.screenshot({path:out+'/rest.png'});
  await a.evaluate(()=>{__key('KeyW',true);__key('ShiftLeft',true);});await a.waitForFunction(()=>__features.horse.player.speed>9,null,{timeout:15000}).catch(()=>{});await a.waitForTimeout(500);
  const fast=[];for(let i=0;i<8;i++){fast.push(await hair(a));await a.waitForTimeout(90);}const mean=fast.reduce((m,f)=>m+f.ahead/fast.length,0);
  check(mean<-.1,'at a gallop it flies behind her',fast.map(f=>f.ahead));check(new Set(fast.map(f=>f.tip.join())).size===fast.length,'and never stands still',fast.map(f=>f.tip));await a.screenshot({path:out+'/gallop.png'});
  await a.evaluate(()=>{dispatchEvent(new Event('blur'));__put(60,60,.9);});await a.waitForTimeout(2600);const again=await hair(a);check(Math.abs(again.ahead-calm.ahead)<.06&&Math.abs(again.down-calm.down)<.06,'after a dead stop and a jump across the valley it hangs as before',[calm,again]);
  // time stands still for a photograph
  await a.evaluate(()=>{const G=__features;G.photoStudio.close?.();return G.photoStudio.open();});await a.waitForTimeout(900);await a.evaluate(()=>__features.photoStudio.studio.moment.hold(true));await a.waitForTimeout(300);
  const p0=await hair(a);await a.waitForTimeout(900);const p1=await hair(a);check(p0.tip.join()===p1.tip.join(),'while a photograph is taken no hair moves',[p0.tip,p1.tip]);await a.screenshot({path:out+'/photo.png'});
  await a.evaluate(()=>{__features.photoStudio.studio.moment.hold(false);__features.photoStudio.close();});await a.waitForTimeout(500);
  await a.evaluate(()=>__features.course.setFP(true));await a.waitForTimeout(500);h=await hair(a);check(!h.seen,'in first person none of it hangs in the picture',h);await a.screenshot({path:out+'/first.png'});
  await a.evaluate(()=>__features.course.setFP(false));await a.waitForTimeout(400);h=await hair(a);check(h.seen,'back outside it is there again',h);
  await a.evaluate(()=>__key('KeyF',true));await a.waitForTimeout(120);await a.evaluate(()=>__key('KeyF',false));await a.waitForFunction(()=>__features.horse.player.onFoot,null,{timeout:6000}).catch(()=>{});await a.waitForTimeout(1800);
  h=await hair(a);check(await a.evaluate(()=>!!__features.horse.player.onFoot)&&h.seen&&h.down<-.2,'on foot it hangs on her back',h);await a.screenshot({path:out+'/foot.png'});
  await a.evaluate(()=>__key('KeyF',true));await a.waitForTimeout(120);await a.evaluate(()=>__key('KeyF',false));await a.waitForTimeout(1500);
 }
 /* ---- every style, once ---- */
 if(on('styles')){
  const ids=await a.evaluate(()=>__features.wardrobe.HAIRSTYLES.filter(s=>!s.body||s.body.includes('f')).map(s=>s.id)),bad=[];
  for(const helmet of ['none','#2e2e38'])for(const id of ids){const grown=!['ponytail','bun','crop'].includes(id);await a.evaluate(([id,helmet])=>{const G=__features;G.save.sync(s=>{s.rider.hairStyle=id;s.rider.helmet=helmet;});G.wardrobe.applyLocal();},[id,helmet]);
   const ok=await a.waitForFunction(([n,g])=>{const h=__hair();return g?h.name===n&&h.seen:!h.on;},[id+(helmet==='none'?'':'-h'),grown],{timeout:15000}).then(()=>true,()=>false);if(!ok)bad.push([id,helmet,await hair(a)]);}
  check(!bad.length,'all eighteen styles go on, bare-headed and under a helmet',bad);
  const live=await a.evaluate(()=>{const r=__features.horse.player.rider.rig;let n=0;r.body.parent.traverse(o=>{if(/^Rain_locks_/.test(o.name))n++;});return n;});check(live<=1,'and the old ones do not pile up on her',live);
 }
 /* ---- the next visit ---- */
 if(on('again')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.hairStyle='sidebraid';s.rider.helmet='none';});G.wardrobe.applyLocal();G.save.flush?.();});await worn(a,'sidebraid');await a.waitForTimeout(700);await ready(a);
  check(await worn(a,'sidebraid'),'the next day she still has her side braid',await hair(a));
 }
 /* ---- a friend looks on ---- */
 if(on('friend')){
  const b=await open(),P={a,b};
  for(const [k,o] of [['a','b'],['b','a']])await P[k].exposeFunction('__send',(t,m)=>{P[o].evaluate(([t,m])=>__features.net.onMessage(t,m),[t,m]).catch(()=>{});});
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.hairStyle='twinbraids';s.rider.helmet='none';s.rider.hair='#b98a52';});G.wardrobe.applyLocal();});
  for(const k of ['a','b'])await P[k].evaluate(k=>{const G=__features;G.save.sync(s=>{s.club='qa-two';});G.net.net.club='qa-two';G.net.net.client={connected:true,publish:(t,m)=>__send(t,m),subscribe(){},end(){},on(){}};__put(k==='a'?60:62,k==='a'?66:60,.9);},k);
  const seen=()=>b.evaluate(()=>{const r=Object.values(__features.horse.remotes)[0],q=r?.rider||r?.parts?.rider||r?.ent?.rider;return {keys:r&&Object.keys(r).slice(0,40),h:q?__hair(q):null};});
  let s=null;for(let i=0;i<60;i++){s=await seen();if(s.h?.name==='twinbraids')break;await b.waitForTimeout(500);}
  check(s?.h?.name==='twinbraids','a friend sees her two braids',s);await b.waitForTimeout(800);await b.screenshot({path:out+'/friend.png'});
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.hairStyle='curls';});G.wardrobe.applyLocal();});for(let i=0;i<40;i++){s=await seen();if(s.h?.name==='curls')break;await b.waitForTimeout(500);}
  check(s?.h?.name==='curls','and the new curls as soon as she changes',s);await b.close();
 }
 await a.close();
 /* ---- a phone ---- */
 if(on('phone'))for(const [w,hh,n] of [[844,390,'wide'],[390,844,'tall']]){const p=await open('&small',{width:w,height:hh},true);
  await p.evaluate(()=>{document.body.classList.add('touch');__features.wardrobe.openChar('style');});await p.waitForSelector('#seChar.on [data-ch="style:waves"]');await p.locator('#seChar [data-ch="style:waves"]').scrollIntoViewIfNeeded();await p.locator('#seChar [data-ch="style:waves"]').tap();await p.waitForTimeout(1800);
  check(await p.evaluate(()=>__features.wardrobe.charState().draft.hairStyle)==='waves','phone '+n+': a tap tries the waves on');await p.screenshot({path:out+'/phone-'+n+'.png'});
  await p.locator('#seChar [data-ch="save"]').tap();check(await p.waitForFunction(()=>/^waves/.test(__hair()?.name||''),null,{timeout:15000}).then(()=>true,()=>false),'phone '+n+': and she wears them',await hair(p));await p.waitForTimeout(900);await p.screenshot({path:out+'/phone-'+n+'-ride.png'});await p.close();}
 check(!report.errors.length||report.errors.every(e=>report.checks.includes(e)),'no page errors',report.errors.filter(e=>!report.checks.includes(e)));
 await browser.close();console.log((report.errors.length?'FAILED '+report.errors.length:'all fine')+' / '+report.checks.length);process.exit(report.errors.length?1:0);
})().catch(async e=>{console.error('CRASH',e.message.slice(0,900));try{await browser?.close();}catch{}process.exit(2);});
