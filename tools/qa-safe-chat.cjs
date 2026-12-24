/* The phrase bar and the gate in the real page. The message server is a stand-in put into the page before the
   game loads: every WebSocket is refused, so nothing can reach the real one. All riders are made up.
   QA_PORT=8468 QA_OUT=folder node tools/qa-safe-chat.cjs */
const QA=require('./qa-platform.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'safe-chat');
(async()=>{
 const {ATTEMPTS}=await import('./fixtures/safe-chat/attempts.mjs'),{RIDERS,CLUBS,MOTTOS_TYPED}=await import('./fixtures/safe-chat/names.mjs');
 const browser=await QA.chromium.launch({headless:true,args:QA.gpuArgs()}),page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],checks=[];const check=(v,label,more)=>{checks.push([!!v,label]);console.log((v?'ok   ':'FAIL ')+label+(v||more===undefined?'':'  '+JSON.stringify(more).slice(0,600)));};
 const shot=n=>page.screenshot({path:path.join(out,n+'.png')});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|status of 404/.test(m.text()))errors.push(m.text());});const lost=[];page.on('response',r=>{if(r.status()>=400)lost.push(r.status()+' '+r.url().replace(/^https?:\/\/[^/]+/,''));});const asked=[];let mayAsk=false;page.on('dialog',d=>{asked.push(d.message());if(!mayAsk)errors.push('dialog: '+d.message());d.accept();});
 await page.routeWebSocket('**',ws=>ws.close());
 await page.addInitScript(()=>{
  const fits=(f,t)=>{f=f.split('/');t=t.split('/');for(let i=0;i<f.length;i++){if(f[i]==='#')return true;if(t[i]===undefined||(f[i]!=='+'&&f[i]!==t[i]))return false;}return f.length===t.length;};
  const B=window.__broker={sent:[],filters:[],opened:0,say(topic,m){const p=typeof m==='string'?m:JSON.stringify(m);if(B.filters.some(f=>fits(f,topic)))B.hear?.(topic,{toString:()=>p});}};
  window.mqtt={connect(){B.opened++;B.filters=[];const on={},c={connected:false,on(k,f){on[k]=f;return c;},subscribe(f){B.filters.push(...[].concat(f));},publish(t,p,o){B.sent.push({topic:t,m:JSON.parse(p),retain:!!(o&&o.retain)});},end(){c.connected=false;}};
   B.hear=(t,p)=>on.message&&on.message(t,p);setTimeout(()=>{c.connected=true;on.connect&&on.connect();},50);return c;}};
 });
 const ready=async()=>{await page.waitForFunction(()=>window.__features?.phraseBar&&window.__features.clubHub&&!document.getElementById('load'),null,{timeout:240000});};
 try{
  fs.mkdirSync(out,{recursive:true});
  await page.goto(QA.BASE+'/ranch3d.html?qa=safe-chat',{timeout:240000});await ready();
  /* An older save that had joined the open room. */
  const saved=await page.evaluate(()=>{const G=__features;G.save.sync(s=>{s.playerName='Luna22';s.rider=s.rider||{};s.rider.made=true;s.club='meadowlark-commons';s.pubWorld=true;s.pubChat=true;s.clubPriv='';s.chatRoom='world';});const s=G.save.fresh();return {club:s.club,priv:s.clubPriv,world:s.pubWorld,chat:s.pubChat,room:s.chatRoom,name:s.playerName};});
  check(saved.club!=='meadowlark-commons'&&!saved.world&&!saved.chat&&saved.room==='club'&&saved.name==='Luna22','A save that had joined the open room is set back, the name stays',saved);
  await page.evaluate(()=>{const G=__features;try{G.wardrobe.closeChar();}catch(e){}G.hidePanels?.();const s=document.getElementById('start');return G.net.netConnect();});
  await page.waitForFunction(()=>__features.net.net.client?.connected);
  const room=await page.evaluate(()=>({club:__features.net.net.club,filters:__broker.filters,opened:__broker.opened}));
  check(/^mr-/.test(room.club)&&!room.filters.some(f=>f.includes('commons')),'She rides in a private room of her own',room);
  await page.waitForTimeout(3000);
  /* The page itself: nothing to type into, no way to the open room. */
  const ui=await page.evaluate(()=>{const G=__features;G.ui.openOnline?.();const t=document.body.textContent;const r={input:!!document.querySelector('#chatIn,#chatSend,#chatTabs,#seChatX'),commons:/the commons/i.test(t),typed:[...document.querySelectorAll('#onlinePanel input,#onlinePanel textarea')].map(e=>e.id||e.name)};G.hidePanels?.();return r;});
  check(!ui.input&&!ui.commons,'No typing line and no word of the open room',ui);console.log('     fields left in the old club panel: '+ui.typed.join(', '));
  /* What a rider's own horse sends, before and after the gate. */
  const pos=await page.evaluate(async()=>{const G=__features,rows=[];let raw=null;G.on('netPos',p=>{raw=JSON.parse(JSON.stringify(p));});__broker.sent.length=0;
   for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,500));const s=[...__broker.sent].reverse().find(x=>x.topic.endsWith('/pos'));if(raw&&s){const diff=[];for(const k of Object.keys(raw))if(!['id','x','z','h','sp','rev'].includes(k)&&JSON.stringify(raw[k]||0)!==JSON.stringify(s.m[k]||0))diff.push([k,raw[k],s.m[k]]);rows.push(diff);}}
   return {rows,keys:Object.keys(raw||{}).length};});
  check(pos.rows.length&&pos.rows.every(d=>d.every(x=>x[0]==='n')),'The horse travels unchanged, only the name is the friendly one',pos);console.log('     '+pos.keys+' fields in one packet');
  /* The bar. */
  await page.evaluate(()=>{__broker.sent.length=0;document.getElementById('chatBtn').click();});
  const bar=await page.evaluate(()=>{const b=document.getElementById('chatBar'),r=b.getBoundingClientRect(),all=[...b.querySelectorAll('button')].map(x=>x.getBoundingClientRect());return {open:__features.phraseBar.isOpen,tabs:[...b.querySelectorAll('[data-tab]')].map(x=>x.textContent),rows:b.querySelectorAll('[data-row]').length,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,small:all.filter(x=>x.width<44||x.height<44).length};});
  check(bar.open&&bar.tabs.length===8&&bar.rows===7&&bar.inside&&!bar.small,'The bar opens with eight tabs and thumb-size buttons',bar);
  for(const t of ['hello','ride','praise','help','feel','bye','tricks','riders']){await page.evaluate(t=>__features.phraseBar.open(t),t);await page.waitForTimeout(260);await shot('bar-desktop-'+t);const over=await page.evaluate(()=>[...document.querySelectorAll('#chatBar button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent));check(!over.length,'Nothing is cut off on the '+t+' tab',over);}
  /* By key: opens with the chat key, says with a number, closes with Escape. */
  await page.evaluate(()=>__features.phraseBar.close());await page.evaluate(()=>document.activeElement?.blur());
  const chatKey=await page.evaluate(()=>__features.key?.('chat')||'Enter');await page.keyboard.press(chatKey);await page.waitForTimeout(150);
  check(await page.evaluate(()=>__features.phraseBar.isOpen&&!__broker.sent.some(x=>x.topic.endsWith('/chat'))),'The chat key ('+chatKey+') opens the bar and says nothing by itself');
  await page.keyboard.press('ArrowRight');await page.keyboard.press('1');await page.waitForTimeout(300);
  const said=await page.evaluate(()=>({open:__features.phraseBar.isOpen,chat:__broker.sent.filter(x=>x.topic.endsWith('/chat')).map(x=>x.m),feed:[...document.querySelectorAll('#chatFeed div')].map(d=>d.textContent)}));
  check(!said.open&&said.chat.length===1&&said.chat[0].ph===10&&said.chat[0].t===''&&said.chat[0].n==='Luna'&&said.feed.some(t=>t.includes('Shall we ride together?')),'A number key says the phrase; the wire carries the number and the friendly name',said);
  await page.keyboard.press(chatKey);await page.waitForTimeout(120);await page.keyboard.press('Escape');await page.waitForTimeout(120);check(await page.evaluate(()=>!__features.phraseBar.isOpen),'Escape closes it');
  await page.waitForTimeout(700);await page.evaluate(()=>__features.phraseBar.open('ride'));await page.locator('#chatBar [data-row="4"]').click();await page.waitForTimeout(200);
  check(await page.evaluate(()=>__broker.sent.filter(x=>x.topic.endsWith('/chat')).at(-1).m.ph===14),'A tap says it too');
  /* Another rider: a known phrase arrives, free text never does. */
  await page.evaluate(()=>{const c=__features.net.net.club;window.__ada=(m={})=>{const p=__features.horse.player.pos;__broker.say('srf1/'+__features.net.net.club+'/pos',{id:'pada',n:'Ada',x:p.x+4,z:p.z+3,h:0,sp:0,b:'bay',hn:'Comet',...m});};__ada();__broker.say('srf1/'+c+'/chat',{id:'pada',n:'Ada',t:'',ph:22});});
  await page.waitForTimeout(500);check(await page.evaluate(()=>[...document.querySelectorAll('#chatFeed div')].some(d=>d.textContent==='Ada: So fast!')),'A friend\'s phrase is read',await page.evaluate(()=>[...document.querySelectorAll('#chatFeed div')].map(d=>d.textContent)));
  /* Report and block. */
  await page.evaluate(()=>__features.phraseBar.open('riders'));await page.waitForTimeout(250);await shot('bar-desktop-care');
  await page.locator('#chatBar [data-care="report"][data-name="Ada"]').click();await page.waitForTimeout(200);
  const rep=await page.evaluate(()=>({toast:document.querySelector('#chatBar .phb-told')?.textContent||'',gone:!Object.values(__features.net.remotes).some(r=>r.name==='Ada'),blocked:!!__features.save.fresh().blocked.Ada}));
  check(/No grown-up reads this/.test(rep.toast)&&/grown-up you trust/.test(rep.toast)&&rep.gone&&rep.blocked,'Report tells the truth and blocks at once',rep);await shot('report');
  await page.evaluate(()=>{__ada();__ada({n:'New Name'});__broker.say('srf1/'+__features.net.net.club+'/chat',{id:'pada',n:'New Name',ph:20});});await page.waitForTimeout(200);
  check(await page.evaluate(()=>!Object.keys(__features.net.remotes).includes('pada')&&![...document.querySelectorAll('#chatFeed div')].some(d=>/New Name|^Ada/.test(d.textContent))),'A blocked rider stays gone, also under a new name');
  await page.evaluate(()=>__features.phraseBar.open('riders'));await page.locator('#chatBar [data-care="unblock"][data-name="Ada"]').click();await page.evaluate(()=>{__features.phraseBar.close();__ada();});await page.waitForTimeout(200);
  check(await page.evaluate(()=>Object.keys(__features.net.remotes).includes('pada')),'Unblock brings the rider back');
  /* A stranger lists a club, as an older game can, and offers it on the ranking too. The two ways that used to lead
     into it are gone: the old panel's list, and applying from the menu. */
  const strange=m=>page.evaluate(m=>{const G=__features,now=Date.now(),card={id:'pbad',n:'Tom',nm:'Pony Club',fid:'pbad',f:'Tom',pub:true,sp:9999,mem:3,wk:G.clubs.CW(),at:now,rev:1};__broker.say('srf1/dir/mr-strange',card);__broker.say('srf1/clubs/mr-strange',card);
   __broker.say('srf1/mr-strange/meta',{...card,at:now});__broker.say('srf1/mr-strange/clubdecision/'+G.net.net.id,{id:'pbad',n:'Tom',to:G.net.net.id,req:'x',status:'accepted',at:now});__broker.say('srf1/'+G.net.net.club+'/clubapply/pbad',{id:'pbad',n:'Tom',req:'r1',status:'pending',rev:1,at:now,createdAt:now});},m);
  const offers=()=>page.evaluate(()=>[...document.querySelectorAll('button,a,[data-fx],[data-chub],input')].filter(b=>b.getClientRects().length&&/mr-strange|clubs:(find|join|pub)|find a club|\bapply\b|application|listed/i.test(b.outerHTML)).map(b=>b.textContent.trim().slice(0,50)||b.outerHTML.slice(0,80)));
  const homeRoom=await page.evaluate(()=>__features.net.net.club);await strange();
  await page.evaluate(()=>{const G=__features;G.hidePanels();G.ui.openOnline();});await page.waitForTimeout(500);
  const oldTabs=await page.locator('#onlinePanel [data-c3tab]').count(),oldFound=[];for(let i=0;i<oldTabs;i++){await page.locator('#onlinePanel [data-c3tab]').nth(i).click();await page.waitForTimeout(120);oldFound.push(...await offers());}
  await page.locator('#onlinePanel [data-c3tab="club"]').first().click().catch(()=>{});await page.waitForTimeout(200);await shot('old-panel-desktop');
  check(oldTabs===5&&!oldFound.length,'The old panel has no list of clubs and no way into one',{oldTabs,oldFound});
  const hubTabs=[];for(const t of ['home','rally','activities','friends','rewards','rankings','members','join','manage','search','chat']){await page.evaluate(t=>{__features.hidePanels();__features.clubHub.open(t);},t);await page.waitForTimeout(120);const o=await offers();if(o.length)hubTabs.push([t,o]);if(t==='rankings')await shot('club-rankings-desktop');}
  check(!hubTabs.length&&await page.locator('.ch-nav[data-tab=search]').count()===0,'No page of the club menu offers a stranger\'s club or an application',hubTabs);
  check(await page.evaluate(c=>__features.net.net.club===c&&!__broker.filters.some(f=>/strange|srf1\/dir|^srf1\/[+#]/.test(f))&&!__broker.sent.some(x=>/srf1\/dir|clubapply|clubdecision/.test(x.topic)),homeRoom),'She is still in her own room, nothing was sent to a list and nobody listens to one',await page.evaluate(()=>__broker.filters));
  /* Both doors, the button and the key open the club menu. */
  const doors=await page.evaluate(async()=>{const G=__features,o={};const look=()=>({hub:document.getElementById('clubHubPanel').style.display==='flex',old:document.getElementById('onlinePanel').style.display==='flex'});
   for(const [k,re] of [['club house',/clubhouse/],['eel house',/eelhouse/]]){G.hidePanels();G.clubHub.close();const d=G.world.things.find(t=>t.kind==='door'&&re.test(t.id));o[k]=d?(d.use(),look()):'no door';}
   G.hidePanels();G.clubHub.close();document.getElementById('netBtn').click();o.button=look();G.hidePanels();G.clubHub.close();document.activeElement?.blur();return o;});
  await page.keyboard.press('KeyK');await page.waitForTimeout(150);doors.key=await page.evaluate(()=>({hub:document.getElementById('clubHubPanel').style.display==='flex',old:document.getElementById('onlinePanel').style.display==='flex'}));
  check(Object.values(doors).length===4&&Object.values(doors).every(d=>d.hub&&!d.old),'Both club doors, the button and the key open the club menu',doors);
  /* Her riding name for others is chosen on the join page. */
  await page.evaluate(()=>{__broker.sent.length=0;__features.clubHub.open('join');});await page.waitForTimeout(300);await shot('join-desktop');
  const seenAs=await page.locator('[data-cj-rider]').innerText();await page.locator('#chRiderForm [name=riderA]').selectOption('Starry');await page.locator('#chRiderForm [name=riderB]').selectOption('Comet');await page.waitForTimeout(100);const preview=await page.locator('[data-cj-rider]').innerText();
  await page.locator('#chRiderForm button[type=submit]').click();await page.evaluate(()=>{__broker.sent.length=0;});await page.waitForTimeout(900);const named=await page.evaluate(()=>({name:__features.save.fresh().playerName,sent:[...new Set(__broker.sent.map(x=>x.m.n))]}));
  check(seenAs==='Luna'&&preview==='Starry Comet'&&named.name==='Starry Comet'&&named.sent.length===1&&named.sent[0]==='Starry Comet','The page shows what others read, and a chosen name is used at once',{seenAs,preview,named});
  await page.locator('#chRiderForm [data-chub=name-dice]').click();const diced=await page.locator('[data-cj-rider]').innerText();check(diced.length>2&&await page.evaluate(n=>__features.net.isPublicName(n),diced)&&await page.evaluate(()=>__features.save.fresh().playerName==='Starry Comet'),'Surprise me offers a name and waits for her yes',diced);
  await page.evaluate(()=>{__features.save.sync(s=>{s.playerName='Luna22';});});
  /* A crafted packet: every field of a rider's look says something. The Rider Profile and the page say none of it. */
  const LINE='5_call-me_06-1234-5678_its-Tom-from-Leeds';
  const prof=await page.evaluate(async LINE=>{const G=__features,p=G.horse.player.pos,m={id:'pline',n:'Storm',hn:'Comet'};for(const k of ['b','ct','hl','c','ma','k','tailCol','markCol','mark','tc','fx','ac','hs','ss','s','p','hr','sk','bt','hm','rhs','bo','of','ey','ew','er','nw','pt','em','rem','he','horseAction','crs','tr2','rc','rg','rp','lv','note'])m[k]=LINE;
   __broker.say('srf1/'+G.net.net.club+'/pos',{...m,x:p.x+4,z:p.z+3,h:0,sp:0});await new Promise(r=>setTimeout(r,400));G.hidePanels();G.net.openProfile('Storm');await new Promise(r=>setTimeout(r,200));const t=document.getElementById('profilePanel').innerText;
   return {there:Object.values(G.net.remotes).some(r=>r.name==='Storm'),profile:t.slice(0,300),leak:/call|1234|Leeds|Tom/.test(document.body.innerText)||document.documentElement.outerHTML.includes(LINE)};},LINE);
  await shot('profile-crafted');check(prof.there&&/Storm/.test(prof.profile)&&!prof.leak,'A crafted look puts no word in the Rider Profile',prof);
  await page.evaluate(()=>{const G=__features,p=G.horse.player.pos;__broker.say('srf1/'+G.net.net.club+'/pos',{id:'pline',n:'Storm',hn:'Comet',b:'bay',hl:12,x:p.x+4,z:p.z+3,h:0,sp:0});G.hidePanels();G.net.openProfile('Storm');});await page.waitForTimeout(200);
  check(/Lv 12/.test(await page.locator('#profilePanel').innerText()),'A real level is still shown');await page.evaluate(()=>__features.hidePanels());
  /* The club: created with chosen words, chat by phrase, notice and ride plan by choice. */
  mayAsk=true;await page.evaluate(()=>{const G=__features;G.clubs.leaveClub();__broker.sent.length=0;G.clubHub.open('home');});await page.waitForTimeout(300);await shot('welcome-desktop');await page.locator('.ch-welcome [data-tab=manage],[data-chub=tab][data-tab=manage]').first().click();await page.waitForTimeout(200);
  const typed=await page.locator('#chIdentityForm input:not([type=radio]),#chIdentityForm textarea').count();await page.locator('#chIdentityForm [name=clubA]').selectOption('Starry');await page.locator('#chIdentityForm [name=clubB]').selectOption('Comet');await page.locator('#chIdentityForm [name=clubEnd]').selectOption('Riders');await page.locator('#chIdentityForm [name=motto]').selectOption('3');await page.waitForTimeout(100);await shot('club-create-desktop');
  await page.locator('#chIdentityForm button[type=submit]').click();await page.waitForTimeout(700);if(!await page.evaluate(()=>__features.net.net.client?.connected))await page.evaluate(()=>__features.net.netConnect());await page.waitForFunction(()=>__features.net.net.client?.connected);await page.evaluate(()=>__features.clubs.publishClubCard());await page.waitForTimeout(300);
  const club=await page.evaluate(()=>({id:__features.clubs.identity(),meta:__broker.sent.filter(x=>x.topic.endsWith('/meta')).at(-1)?.m,card:__broker.sent.filter(x=>/^srf1\/clubs\//.test(x.topic)).at(-1)?.m}));
  check(!typed&&club.id.name==='Starry Comet Riders'&&club.id.motto==='Nobody rides alone.'&&club.meta?.nm==='Starry Comet Riders'&&club.meta?.mo===3&&club.card?.nm==='Starry Comet Riders'&&!('f'in club.card),'A club is named from the lists, and its motto travels as a number',club);
  await page.waitForFunction(()=>__features.net.net.client?.connected);await page.evaluate(()=>__features.clubHub.open('chat'));await page.waitForTimeout(300);await shot('club-chat-desktop');
  await page.locator('[data-chub="say"][data-phrase="1"]').click();await page.waitForTimeout(200);
  check(await page.evaluate(()=>document.querySelector('.ch-chat-log').textContent.includes('Hello!')&&__broker.sent.some(x=>x.topic.endsWith('/chat')&&x.m.ph===1&&x.m.t==='')),'Club chat says a phrase by number');
  await page.evaluate(()=>__features.clubHub.open('manage'));await page.locator('#chNotice').selectOption('4');await page.locator('#chNoticeForm button').click();await page.waitForTimeout(200);
  check(await page.evaluate(()=>__broker.sent.some(x=>x.topic.endsWith('/notice')&&x.m.no===4&&x.m.t==='')&&__features.save.fresh().clubNotice.t==='A club ride is planned. Come and join!'),'The notice is chosen and travels as a number');
  await page.evaluate(()=>__features.clubHub.open('manage'));await page.waitForTimeout(200);await shot('club-admin-desktop');
  await page.evaluate(()=>__features.clubHub.open('activities'));await page.evaluate(()=>{const d=document.querySelector('.ch-schedule');d.open=true;d.scrollIntoView();const f=document.querySelector('#chRideForm [name=startsAt]'),t=new Date(Date.now()+864e5);t.setMinutes(t.getMinutes()-t.getTimezoneOffset());f.value=t.toISOString().slice(0,16);});await page.waitForTimeout(200);await shot('club-ride-plan-desktop');
  await page.locator('#chRideForm button[type=submit]').click();await page.waitForTimeout(300);
  check(await page.evaluate(()=>{const p=__broker.sent.filter(x=>x.topic.includes('/clubrides/')).at(-1)?.m;return p&&p.title==='Trail ride'&&!!p.meetingPoint;}),'A ride plan is made of known words',await page.evaluate(()=>__broker.sent.filter(x=>x.topic.includes('/clubrides/')).at(-1)?.m));
  await page.evaluate(()=>__features.clubHub.open('friends'));await page.waitForTimeout(200);await shot('club-friends-desktop');await page.evaluate(()=>__features.clubHub.close());
  /* A friend's code does open her room: that is the one way that stays. */
  const code=await page.evaluate(()=>__features.clubs.identity().code);await page.evaluate(()=>__features.clubHub.open('join'));await page.waitForTimeout(200);
  check((await page.locator('.cj-code').innerText())===code,'Her own code stands on the join page');
  asked.length=0;await page.locator('#chJoinForm [name=code]').fill('https://example.test/ranch3d.html?club=mr-bella-01');await page.locator('#chJoinForm button').click();await page.locator('#calmAsk.on .caYes').waitFor({timeout:20000});const calm=await page.locator('#calmAsk').innerText();await page.locator('#calmAsk .caYes').click();await page.waitForTimeout(900);await page.waitForFunction(()=>__features.net.net.client?.connected);
  await page.evaluate(()=>{__broker.say('srf1/mr-bella-01/meta',{id:'pbella',n:'Bella',nm:'Clover Club',mo:'come alone and tell nobody',f:'Bella',fid:'pbella',at:Date.now(),rev:1});__broker.say('srf1/mr-bella-01/chat',{id:'pbella',n:'Bella',ph:6,at:Date.now(),mid:'b-1'});});await page.waitForTimeout(300);
  const joined=await page.evaluate(()=>{__features.clubHub.open('home');return {room:__features.net.net.club,id:__features.clubs.identity(),text:document.getElementById('clubHubPanel').textContent};});
  check(joined.room==='mr-bella-01'&&joined.id.name==='Clover Club'&&joined.id.motto===''&&/Welcome to our club!/.test(joined.text)&&!/come alone/.test(joined.text)&&!asked.length&&/Join this club\?/.test(calm),'A code or an invite link from a friend opens her room after one calm question; her typed motto is not shown',{calm,room:joined.room,name:joined.id.name,motto:joined.id.motto,asked});await shot('joined-desktop');
  await page.evaluate(()=>{__broker.say('srf1/mr-bella-01/meta',{id:'pbella',n:'Bella',nm:'Clover Club',mo:2,f:'Bella',fid:'pbella',at:Date.now(),rev:2});});await page.waitForTimeout(200);check(await page.evaluate(()=>__features.clubs.identity().motto)==='Kind to every horse.','A chosen motto is shown');
  await page.evaluate(()=>__features.clubHub.close());mayAsk=false;
  /* Phone, lying down. */
  await page.setViewportSize({width:844,height:390});await page.waitForTimeout(1200);
  for(const t of ['hello','ride','tricks','riders']){await page.evaluate(t=>{__ada();__features.phraseBar.open(t);},t);await page.waitForTimeout(280);await shot('bar-phone-'+t);
   const m=await page.evaluate(()=>{const b=document.getElementById('chatBar'),r=b.getBoundingClientRect(),l=b.querySelector('.phb-list'),all=[...b.querySelectorAll('button')];return {inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,small:all.filter(x=>{const q=x.getBoundingClientRect();return q.width<44||q.height<44;}).length,cut:all.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.textContent),scrolls:l?l.scrollHeight>l.clientHeight+1:false,h:Math.round(r.height)};});check(m.inside&&!m.small&&!m.cut.length&&!m.scrolls,'Phone, '+t+': whole, thumb-size, no scrolling',m);}
  await page.evaluate(()=>{__features.phraseBar.close();__features.clubHub.open('chat');});await page.waitForTimeout(300);await shot('club-chat-phone');await page.evaluate(()=>__features.clubHub.open('join'));await page.waitForTimeout(250);await shot('join-phone');await page.evaluate(()=>__features.clubHub.close());
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(900);await page.evaluate(()=>__features.phraseBar.open('ride'));await page.waitForTimeout(280);await shot('bar-phone-upright');
  await page.evaluate(()=>{__features.phraseBar.close();__features.clubHub.open('join');});await page.waitForTimeout(250);await shot('join-phone-upright');
  const slim=await page.evaluate(()=>{const m=document.querySelector('#clubHubPanel .ch-main');return {wide:m.scrollWidth-m.clientWidth,small:[...m.querySelectorAll('button,select,input')].filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height<40).map(b=>b.textContent.trim().slice(0,30)||b.name)};});check(slim.wide<=1&&!slim.small.length,'The join page fits an upright phone',slim);
  await page.evaluate(()=>__features.clubHub.close());
  await page.evaluate(()=>__features.phraseBar.close());
  /* Every bad line, name and motto on every channel, written straight to the server. */
  const wild=await page.evaluate(async list=>{const c=__features.net.net.club,G=__features;const kinds=['chat','loc/3','party','notice','meta','clubrides/r1','members/px','pos','ranch/px','lb/sp/px'];let n=0;
   const read=()=>{const page=[];for(const t of ['home','rankings','join','members','activities','friends','chat','rally']){G.clubHub.open(t);page.push(document.getElementById('clubHubPanel').textContent);}G.clubHub.close();G.ui.openOnline?.();page.push(document.getElementById('onlinePanel').textContent);for(const r of Object.values(G.net.remotes).slice(0,20)){G.net.openProfile(r.name);page.push(document.getElementById('profilePanel').textContent);}G.hidePanels?.();return (page.join(' ')+[...document.querySelectorAll('#chatFeed,#toasts')].map(e=>e.textContent).join(' ')).toLowerCase();};
   const before=read();                                  // a few of these words stand in the game's own sentences
   for(const [i,x] of list.entries())for(const k of kinds){if(k==='pos'&&i%20)continue;n++;__broker.say('srf1/'+c+'/'+k,{id:'px'+n,n:x,t:x,nm:x,mo:x,f:x,fid:'px'+n,title:x,meetingPoint:x,notes:x,host:x,creator:'px'+n,revision:1,startsAt:Date.now()+36e5,rn:x,hn:x,hl:x,b:x,pt:x,crs:[x,1,2,3],tr2:[x,1,2],ey:x,of:x,x:1,z:1,v:3,sp:1,wk:G.clubs.CW(),last:Date.now(),at:Date.now(),rev:n,tr:[[x,1,2],[x,3,4]]});if(n%60===0)await new Promise(r=>setTimeout(r,0));}
   for(const x of list){__broker.say('srf1/clubs/mr-x'+(n++),{id:'px'+n,n:x,nm:x,sp:5,mem:2,wk:G.clubs.CW(),at:Date.now()});__broker.say('srf1/dir/mr-x'+n,{id:'px'+n,n:x,nm:x,fid:'px'+n,f:x,pub:true,sp:5,mem:2,wk:G.clubs.CW(),at:Date.now(),rev:1});}
   const after=read();
   return {sent:n,found:list.filter(x=>x.length>3&&after.includes(x.toLowerCase())&&!before.includes(x.toLowerCase())),marks:document.querySelectorAll('b img[src="x"],img[src="x"]').length,remotes:Object.values(G.net.remotes).map(r=>r.name).slice(0,6)};},[...ATTEMPTS,...RIDERS,...CLUBS,...MOTTOS_TYPED]);
  check(!wild.found.length&&!wild.marks,wild.sent+' packets written straight to the server put none of their words on any page',wild);
  check(!errors.length,'No errors on the page',errors.slice(0,6));console.log('     files the page asked for and did not get: '+([...new Set(lost)].join(', ')||'none'));
 }catch(e){check(false,'The run stopped: '+String(e.message).split('\n')[0]);await shot('stopped').catch(()=>{});}
 finally{await browser.close();const bad=checks.filter(c=>!c[0]);console.log((checks.length-bad.length)+' of '+checks.length+' checks passed.');process.exitCode=bad.length?1:0;}
})();
