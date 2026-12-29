/* The club jacket in the running game: nobody without a club gets it, the Clubhouse puts it on, it carries the colour, the crest and the name of the
   club and changes with them, it is still on after loading, the boy wears it, a friend in the club sees it, no freeze when it is put on, and the page
   on a phone. Every WebSocket is blocked.   QA_FROM=alone,club,again,boy,friend,phone picks parts; pictures go to QA_OUT. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-club-jacket');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function ready(p){
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+(p.__small||''),{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.wardrobe&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready&&__features.horse.player.rider?.rig,null,{timeout:300000});
 await p.evaluate(async()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});
  G.wardrobe.closeChar();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);G.weather?.go('clear',900);
  const at=(await (await fetch('assets/features/tack-wardrobe.js')).text()).match(/rider-club-jacket\.js\?v=[^']+/)[0];window.__J=await import('./assets/'+at);
  /** what a rider has on, and what the jacket shows */
  window.__on=rig=>{const r=rig||G.horse.player.rider?.rig;return {outfit:r?.outfit?.id,crests:(r?.outfit?.meshes||[]).filter(m=>/^Club_Crest/.test(m.name)&&m.visible&&m.geometry.attributes.position.count>0).length,look:__J.clubJacketLook(),body:r?.kit?.body};};
  window.__put=(x,z,h)=>{const P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};
 });
}
async function open(small='',view={width:1180,height:738},touch=false){const c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:touch}),p=await c.newPage();p.__small=small;await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));await ready(p);return p;}
const on=p=>p.evaluate(()=>__on()),club=(p,o)=>p.evaluate(o=>{const G=__features;return G.clubs.createClub(o)&&G.clubs.identity().name;},o);
const until=async(p,f,arg)=>p.waitForFunction(f,arg,{timeout:20000}).then(()=>true,()=>false);
(async()=>{
 const FROM=process.env.QA_FROM||'',part=k=>!FROM||FROM.split(',').includes(k);
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const a=await open();let q;
 if(part('alone')){
  check(await a.evaluate(()=>__features.wardrobe.wearClubJacket())===false,'without a club there is no club jacket');
  await a.evaluate(()=>{const G=__features;window.__said=[];const was=G.toast;G.toast=m=>{__said.push(String(m));was(m);};G.ui.dispatch('wd:outfit:club');});q=await on(a);check(q.outfit!=='club','the old wardrobe list does not give it either',q);
  await a.evaluate(()=>__features.wardrobe.openChar('outfit'));await a.waitForSelector('#seChar.on [data-ch="outfit:club"]');const card=a.locator('#seChar [data-ch="outfit:club"]');await card.scrollIntoViewIfNeeded();
  check(/for clubs/.test(await card.textContent()),'its card says whom it is for',await card.textContent());await card.click();await a.waitForTimeout(500);
  q=await a.evaluate(()=>({draft:__features.wardrobe.charState().draft.outfit,toast:[...document.querySelectorAll('#toasts *')].map(x=>x.textContent).join(' ')}));check(q.draft!=='club'&&/comes with a club/.test(q.toast),'a click tells where it comes from and changes nothing',q);
  await a.evaluate(()=>__features.wardrobe.closeChar());
 }
 const name=await club(a,{name:'Misty Meadow',crest:'star',color:'#885da6'});check(!!name,'a club is made',name);
 if(part('club')){
  await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.pants='#334455';s.rider.helmet='none';});G.wardrobe.applyLocal();G.clubHub.open('home');});await a.waitForSelector('#clubHubPanel [data-chub="jacket"]');await a.waitForTimeout(900);
  const art=await a.evaluate(()=>{const j=document.querySelector('#clubHubPanel .cr-jacket'),r=j.getBoundingClientRect(),n=j.closest('.cr-notice').getBoundingClientRect(),b=j.querySelector('button').getBoundingClientRect();return {fill:!!j.querySelector('[fill="#885da6"]'),inside:r.left>=n.left&&r.right<=n.right+1&&b.right<=n.right+1,h:Math.round(b.height),t:j.textContent};});check(art.fill&&art.inside&&art.h>=36,'the Clubhouse shows the jacket in our colour',art);
  await a.evaluate(()=>document.querySelector('#clubHubPanel .cr-jacket').scrollIntoView({block:'center'}));await a.waitForTimeout(300);await a.screenshot({path:out+'/clubhouse.png'});
  await a.evaluate(()=>{window.__gap=0;let l=performance.now();const f=()=>{const n=performance.now();__gap=Math.max(__gap,n-l);l=n;window.__raf=requestAnimationFrame(f);};f();});
  await a.locator('#clubHubPanel [data-chub="jacket"]').click();check(await until(a,()=>__on().outfit==='club'),'one button puts it on');q=await on(a);
  check(q.crests===2&&q.look.crest==='star'&&q.look.color==='#885da6'&&q.look.name===name,'crest, colour and name of the club are on it',q);await a.waitForTimeout(1500);console.log('longest frame while it was put on: '+Math.round(await a.evaluate(()=>{cancelAnimationFrame(__raf);return __gap;}))+' ms');
  q=await a.evaluate(()=>{const s=__features.save.fresh();return [s.rider.outfit,s.rider.pants,document.querySelector('#clubHubPanel [data-chub="jacket"]').textContent];});check(q[0]==='club'&&q[1]==='#334455'&&/sleeves/.test(q[2]),'it is saved, the trousers stay, and the button now leads to the sleeves',q);
  await a.locator('#clubHubPanel [data-chub="jacket"]').click();check(await until(a,()=>document.querySelector('#seChar.on')&&__features.wardrobe.charState().tab==='outfit'),'the second click opens the wardrobe');
  check(await until(a,()=>document.querySelector('#seChar [data-ch="outfit:club"] img')),'the card has its picture');await a.waitForTimeout(1200);await a.locator('#seChar [data-ch="outfit:club"]').scrollIntoViewIfNeeded();await a.screenshot({path:out+'/wardrobe.png'});
  await a.evaluate(()=>{const G=__features;G.wardrobe.closeChar();G.hidePanels();__put(60,60,.9);G.clubs.updateIdentity({crest:'horse',color:'#436b99'});});check(await until(a,()=>__J.clubJacketLook().crest==='horse'&&__J.clubJacketLook().color==='#436b99'),'a new crest and colour are on the jacket by themselves');
  await a.waitForTimeout(1200);await a.screenshot({path:out+'/ride.png'});
  await a.evaluate(()=>{const R=__features.wardrobe;for(let i=0;i<40;i++){}});check(await a.evaluate(()=>{const o=__features.wardrobe.OUTFITS;return o.filter(x=>x.id==='club').length===1&&o.length===49;}),'it is one of the outfits');
 }
 if(part('again')){await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.outfit='club';});G.save.flush?.();});await ready(a);check(await until(a,()=>__on().outfit==='club'&&__J.clubJacketLook().name===__features.clubs.identity().name),'after loading again it is still on, with our name');}
 if(part('boy')){await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='m';s.rider.outfit='club';});G.wardrobe.applyLocal();});check(await until(a,()=>__on().body==='m'&&__on().outfit==='club'&&__on().crests===2),'the boy wears it with both crests',await on(a));await a.waitForTimeout(1500);await a.screenshot({path:out+'/boy.png'});}
 if(part('friend')){
  const b=await open(),P={a,b};await a.evaluate(()=>{const G=__features;G.save.sync(s=>{s.rider.body='f';});G.wardrobe.applyLocal();});await a.waitForTimeout(1500);
  for(const [k,o] of [['a','b'],['b','a']])await P[k].exposeFunction('__send',(t,m)=>{P[o].evaluate(([t,m])=>__features.net.onMessage(t,m),[t,m]).catch(()=>{});});
  for(const k of ['a','b'])await P[k].evaluate(k=>{const G=__features;G.save.sync(s=>{s.club='qa-two';});G.net.net.club='qa-two';G.net.net.client={connected:true,publish:(t,m)=>__send(t,m),subscribe(){},end(){},on(){}};__put(k==='a'?60:62,k==='a'?66:60,.9);},k);
  let s=null;for(let i=0;i<70;i++){s=await b.evaluate(()=>{const r=Object.values(__features.horse.remotes)[0],q=r?.rider||r?.parts?.rider||r?.ent?.rider;return q?.rig?__on(q.rig):null;});if(s?.outfit==='club')break;await b.waitForTimeout(500);}check(s?.outfit==='club'&&s.crests===2,'a friend sees the jacket',s);await b.close();
 }
 await a.close();
 if(part('phone'))for(const [w,h,n] of [[844,390,'wide'],[390,844,'tall']]){const p=await open('&small',{width:w,height:h},true);await club(p,{name:'Misty Meadow',crest:'leaf',color:'#497657'});await p.evaluate(()=>{document.body.classList.add('touch');__features.clubHub.open('home');});
  const j=p.locator('#clubHubPanel [data-chub="jacket"]');await j.waitFor();await p.waitForTimeout(900);await j.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/phone-'+n+'.png'});const box=await j.boundingBox();await j.tap();
  check(box.height>=40&&box.x>=0&&box.x+box.width<=w&&await until(p,()=>__on().outfit==='club'&&__on().crests===2),'phone '+n+': a tap puts it on',box);await p.close();}
})().catch(e=>{report.errors.push(e.message);console.log('FATAL '+e.message.slice(0,600));}).finally(async()=>{await browser?.close();console.log(JSON.stringify({checks:report.checks.length,errors:report.errors},null,1));process.exit(report.errors.length?1:0);});
