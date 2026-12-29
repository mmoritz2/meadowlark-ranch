/* The rider's gestures in the running game: the page with its pictures, in the saddle and while riding on, the reins in the other hand, on foot with the
   backflip, sitting down, what a friend sees, the photo studio, the sentences that bring a gesture, a won race, no freeze, and the page on a phone.
   Every WebSocket is blocked. QA_FROM=page,ride,foot,people,friend,studio,say,phone picks parts; pictures go to QA_OUT. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-rider-gestures');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
async function open(small='',view={width:1180,height:738},touch=false){
 const c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:touch}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&feast=off&season=sun&emoji=0'+small,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.wardrobe&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready&&__features.horse.player.rider?.rig,null,{timeout:300000});
 await p.evaluate(()=>{const G=__features,P=G.horse.player;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});
  G.wardrobe.closeChar();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);G.weather?.go('clear',900);
  window.__put=(x,z,h)=>{P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};window.__told=[];const was=G.toast;G.toast=t=>{__told.push(String(t));return was(t);};
  window.__rider=()=>G.onFoot?.on?G.onFoot.rider:P.rider;window.__ready=()=>{window.dispatchEvent(new Event('blur'));G.riding.releaseAll();};
  /** where a bone is, seen from the rider: [to the left, up from the hips, forwards] */
  window.__at=(n,R=__rider())=>{const T=G.THREE,v=R.rig.bones[n].getWorldPosition(new T.Vector3()),h=R.rig.bones.pelvis.getWorldPosition(new T.Vector3()),q=R.g.parent.getWorldQuaternion(new T.Quaternion()).invert();return v.sub(h).applyQuaternion(q).toArray().map(x=>+x.toFixed(3));};
  window.__wait=ms=>new Promise(r=>setTimeout(r,ms));__put(60,96,.9);});
 await p.waitForTimeout(1200);return p;
}
(async()=>{
 const FROM=process.env.QA_FROM||'',on=k=>!FROM||FROM.split(',').includes(k);
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const a=await open(),own=p=>p.evaluate(()=>{const G=__features;G.save.sync(s=>{s.emotes=s.emotes||{};for(const k in G.horse.RIDER_EMOTES)s.emotes[k]=1;});});
 if(on('page')){
  await a.evaluate(()=>__features.ui.open('emotePanel'));await a.waitForSelector('#emotePanel .ga-tabs');
  check(await a.locator('#emotePanel [data-fx^="bpe:hem:"]').first().isVisible()&&!await a.locator('#emotePanel .rider-actions .ga-card').first().isVisible(),'the page opens with the horse');
  const hp=await a.evaluate(()=>{const all=[...document.querySelectorAll('#emotePanel .ga-wide .ga-card')];return {n:all.length,pics:new Set(all.map(b=>{const i=b.querySelector('.ga-pic');return i&&getComputedStyle(i).backgroundPosition;})).size,sheet:getComputedStyle(all[0].querySelector('.ga-pic')).backgroundImage,strip:getComputedStyle(document.querySelector('#emotePanel>.ph')).display};});
  check(hp.n>=8&&hp.pics===hp.n&&hp.strip==='none'&&await a.evaluate(u=>fetch(u).then(r=>r.ok),hp.sheet.slice(5,-2)),'every trick of the horse has a picture of its own',hp);await a.screenshot({path:out+'/horse.png'});
  await a.locator('#emotePanel [data-fx="bpe:tab:you"]').click();await a.waitForTimeout(700);
  const g=await a.evaluate(()=>{const all=[...document.querySelectorAll('#emotePanel .rider-actions .ga-card')],pic=getComputedStyle(all[0].querySelector('.ga-pic'));return {n:all.length,names:new Set(all.map(b=>b.querySelector('.ga-name').textContent.trim())).size,places:new Set(all.map(b=>getComputedStyle(b.querySelector('.ga-pic')).backgroundPosition)).size,sheet:pic.backgroundImage,size:all.map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)];}),fits:all.every(b=>b.scrollWidth<=b.clientWidth+1),locked:document.querySelectorAll('#emotePanel .rider-actions .ga-locked small').length};});
  check(g.n===27&&g.names===27&&g.places===27&&g.fits,'twenty-seven gestures, each with its name and its own picture',g);check(/f\.webp/.test(g.sheet)&&await a.evaluate(u=>fetch(u).then(r=>r.ok),g.sheet.slice(5,-2)),'the pictures are there',g.sheet);check(g.locked>=1,'and those still to be earned say how',g.locked);await a.screenshot({path:out+'/page.png'});
  await a.locator('#emotePanel .rider-actions .ga-locked').first().click();await a.waitForTimeout(300);check(await a.evaluate(()=>!__features.horse.player.riderEmote&&__told.some(t=>/🔒/.test(t)))&&await a.locator('#emotePanel .rider-actions .ga-card').first().isVisible(),'one that is not earned yet stays shut, and the page stays open',await a.evaluate(()=>__told.slice(-2)));
  await a.locator('#emotePanel [data-fx="bpe:rem:wave"]').click();await a.waitForTimeout(900);const w=await a.evaluate(()=>({e:__features.horse.player.riderEmote?.type,open:document.getElementById('emotePanel').style.display,hand:__at('hand_r'),head:__at('Head')}));
  check(w.e==='wave'&&w.open==='none'&&w.hand[1]>w.head[1]-.12,'a tap on it, and the rider waves',w);await a.waitForTimeout(3200);check(await a.evaluate(()=>!__features.horse.player.riderEmote),'and then takes the reins again');
 }
 await own(a);
 if(on('ride')){
  const r=await a.evaluate(async()=>{const G=__features,P=G.horse.player,bad=[];let worst=0,last=performance.now(),live=true;const beat=()=>{const n=performance.now();worst=Math.max(worst,n-last);last=n;live&&requestAnimationFrame(beat);};__ready();await __wait(500);requestAnimationFrame(beat);await __wait(500);const calm=worst;worst=0;const rest=__at('hand_r');
   for(const k in G.horse.RIDER_EMOTES){if(k==='backflip'||k==='brush')continue;const t0=worst;if(!G.horse.riderEmote(k)){bad.push([k,'refused']);continue;}await __wait(G.horse.RIDER_EMOTES[k].dur*430);const R=P.rider,h=__at('hand_r'),l=__at('hand_l');if(![...h,...l].every(Number.isFinite)||Math.hypot(h[0]-rest[0],h[1]-rest[1],h[2]-rest[2])<.08)bad.push([k,h]);
    if(!R.holds?.left)bad.push([k,'no rein in the other hand']);if(!G.horse.RIDER_EMOTES[k].free&&!R.holds?.right)bad.push([k,'both reins']);if(k==='selfie'&&!R._phone?.visible||k==='guitar'&&!R._guitar?.visible)bad.push([k,'its thing']);if(worst>Math.max(150,calm*3)&&worst>t0)bad.push([k,'stood still',Math.round(worst)]);G.horse.endGesture();if(R.holds||R._phone?.visible||R._guitar?.visible)bad.push([k,'left behind']);await __wait(60);}
   live=false;const now=__at('hand_r');return {bad,calm:Math.round(calm),worst:Math.round(worst),back:Math.hypot(now[0]-rest[0],now[1]-rest[1],now[2]-rest[2])};});
  check(!r.bad.length,'in the saddle: every gesture moves the hands, the reins are held, and nothing stands still',r);check(r.back<.05,'and the hands come back to the reins',r);
  const go=await a.evaluate(async()=>{const G=__features,P=G.horse.player;__put(60,96,.9);G.riding.selectGait('trot');window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));for(let i=0;i<60&&P.speed<2.5;i++)await __wait(100);const v0=P.speed;__told.length=0;const two=G.horse.riderEmote('heart'),said=__told.slice();const one=G.horse.riderEmote('salute');await __wait(1200);const v1=P.speed,e=P.riderEmote?.type,h=__at('hand_r');__ready();return {v0,v1,two,said,one,e,h};});
  check(go.v0>2&&!go.two&&/halt/.test(go.said.join())&&go.one&&go.e==='salute'&&go.v1>2,'at a trot one hand greets and the horse trots on, but not both hands',go);await a.waitForTimeout(2600);
  const rein=await a.evaluate(async()=>{const G=__features,P=G.horse.player;P.speed=0;__put(60,96,.9);await __wait(900);G.horse.riderEmote('wave');await __wait(1100);const T=G.THREE,R=P.rider,at=o=>o.getWorldPosition(new T.Vector3()),left=R.holds.left.clone(),d=[left.distanceTo(at(R.rig.bones.hand_r)),left.distanceTo(at(R.rig.bones.hand_l))];return d;});
  check(rein[1]<.16&&rein[0]>.35,'while one hand waves, its rein lies in the other fist',rein);await a.evaluate(()=>__features.horse.endGesture());
  const won=await a.evaluate(async()=>{const G=__features;const was=G.course.get;G.course.get=()=>({place:1});try{G.run('courseFinish',{ev:{race:true,id:'zz'},c:{},RB:{rib:0},stars:0,pay:0});}catch(e){}G.course.get=was;await __wait(700);return G.horse.player.riderEmote?.type;});
  check(won==='yes','a race is won, and an arm goes up',won);await a.evaluate(()=>{__features.horse.endGesture();__features.hidePanels();});
 }
 if(on('foot')){
  const f=await a.evaluate(async()=>{const G=__features,P=G.horse.player,bad=[];__put(60,96,.9);await __wait(500);G.onFoot.toggle();for(let i=0;i<80&&(!G.onFoot.on||G.onFoot.busy||!G.onFoot.rider?.rig);i++)await __wait(100);await __wait(900);
   for(const k in G.horse.RIDER_EMOTES){if(k==='backflip'||k==='brush')continue;const rest=__at('hand_r');if(!G.horse.riderEmote(k)){bad.push([k,'refused',__told.slice(-1)]);continue;}await __wait(G.horse.RIDER_EMOTES[k].dur*430);const h=__at('hand_r');if(!h.every(Number.isFinite)||Math.hypot(h[0]-rest[0],h[1]-rest[1],h[2]-rest[2])<.05)bad.push([k,h,rest]);G.horse.endGesture();await __wait(60);}
   const feet0=__at('foot_l');G.horse.riderEmote('backflip');let top=0,over=0,t=performance.now();const T=G.THREE,R=G.onFoot.rider,y0=R.rig.bones.pelvis.getWorldPosition(new T.Vector3()).y;while(performance.now()-t<1900){await new Promise(requestAnimationFrame);const p=R.rig.bones.pelvis.getWorldPosition(new T.Vector3()),h=R.rig.bones.Head.getWorldPosition(new T.Vector3());top=Math.max(top,p.y-y0);over=Math.max(over,p.y-h.y);}
   await __wait(300);const feet1=__at('foot_l');return {bad,top,over,still:Math.hypot(...feet0.map((x,i)=>x-feet1[i])),turn:R.g.rotation.x,done:!P.riderEmote};});
  check(!f.bad.length,'on foot: every gesture is done as well',f.bad);check(f.top>.35&&f.over>.25&&f.still<.08&&!f.turn&&f.done,'a backflip goes up, head over heels, and lands on both feet',f);
  const no=await a.evaluate(async()=>{const G=__features;G.onFoot.toggle();for(let i=0;i<80&&G.onFoot.on;i++)await __wait(100);await __wait(600);__told.length=0;return {did:G.horse.riderEmote('backflip'),said:__told.join()};});check(!no.did&&/Get off/.test(no.said),'from the saddle the game asks to get off first',no);
 }
 if(on('studio')){
  await a.evaluate(()=>{__put(60,96,.9);__features.hidePanels();});await a.waitForTimeout(600);await a.evaluate(()=>__features.photoStudio.open());await a.waitForSelector('#psRoot.on');await a.locator('#psTabs [data-tab=pose]').click();await a.locator('[data-op="gest:heart"]').click();await a.waitForTimeout(1500);
  const s=await a.evaluate(()=>({e:__features.horse.player.riderEmote,h:__at('hand_r'),l:__at('hand_l'),head:__at('Head'),on:document.querySelector('[data-op="gest:heart"]')?.getAttribute('aria-pressed'),slide:!!document.querySelector('[data-k=gest]')}));
  check(s.e?.hold!=null&&s.h[1]>s.head[1]&&s.l[1]>s.head[1]&&s.on==='true'&&s.slide,'in the photo studio the rider holds a big heart',s);await a.screenshot({path:out+'/studio.png'});
  await a.locator('[data-op="gest:wave"]').click();await a.waitForTimeout(400);check(await a.evaluate(()=>__features.horse.player.riderEmote?.type==='wave'),'or another one');await a.locator('#psClose').click();await a.waitForTimeout(500);check(await a.evaluate(()=>!__features.horse.player.riderEmote),'and lets go when the studio is closed');
 }
 if(on('say')){
  const s=await a.evaluate(async()=>{const G=__features;if(!G.phraseBar)return null;G.horse.endGesture();const was=G.social.say;let said=0;G.social.say=n=>{said=n;return true;};G.phraseBar.open('hello');await __wait(200);const b=[...document.querySelectorAll('#chatBar [data-row]')].find(b=>/Hello!/.test(b.textContent));b?.click();await __wait(300);G.social.say=was;return {said,e:G.horse.player.riderEmote?.type,open:G.phraseBar.isOpen,b:!!b};});
  check(!!s&&s.said>0&&s.e==='wave','whoever says hello also waves',s);await a.evaluate(()=>{__features.horse.endGesture();__features.phraseBar?.close();});
 }
 if(on('people')){
  const w=await a.evaluate(async()=>{const G=__features,L=G.world.npcList,e=L.find(q=>q.def.id==='june'),p=e.g.position,h=e.g.rotation.y;if(G.onFoot.on){G.onFoot.toggle();for(let i=0;i<60&&G.onFoot.on;i++)await __wait(100);}G.horse.endGesture();__put(p.x+Math.sin(h)*7,p.z+Math.cos(h)*7,h+Math.PI);
   for(let i=0;i<100&&!G.world.npcCharacters.get('june')?.root.visible;i++)await __wait(200);let first=null;for(let i=0;i<90&&!first;i++){await __wait(100);first=L.find(q=>q.gest)?.def.id||null;}for(let i=0;i<60&&L.some(q=>q.gest);i++)await __wait(100);
   const rig=G.world.npcCharacters.get('june'),T=G.THREE,at=n=>rig.bones[n].getWorldPosition(new T.Vector3()),rest=at('R_Hand').y;G.horse.riderEmote('wave');let top=0,type=null,quick=0,was=at('R_Hand');for(let i=0;i<60;i++){await __wait(70);type||=e.gest?.type;const y=at('R_Hand');top=Math.max(top,y.y);quick=Math.max(quick,y.distanceTo(was));was=y;}
   for(let i=0;i<40&&e.gest;i++)await __wait(100);await __wait(400);const back=at('R_Hand').y;G.horse.riderEmote('dance');let clap=null;for(let i=0;i<40&&!clap;i++){await __wait(80);clap=e.gest?.type;}G.horse.endGesture();return {first,rest,top,head:at('Head').y,type,back,clap,quick};});
  check(!!w.first,'somebody of the valley waves first',w);check(w.type==='wave'&&w.top>w.head-.15&&Math.abs(w.back-w.rest)<.12,'Auntie June waves back, and lets the hand down again',w);check(w.clap==='clap','and claps for a dance',w);await a.waitForTimeout(3000);
 }
 if(on('friend')){
  const b=await open(),P={a,b};await a.evaluate(()=>{const G=__features;G.horse.endGesture();G.hidePanels();G.photoStudio.close?.();});
  for(const [k,o] of [['a','b'],['b','a']])await P[k].exposeFunction('__send',(t,m)=>{P[o].evaluate(([t,m])=>__features.net.onMessage(t,m),[t,m]).catch(()=>{});});
  for(const k of ['a','b'])await P[k].evaluate(k=>{const G=__features;G.save.sync(s=>{s.club='qa-two';});G.net.net.club='qa-two';G.net.net.client={connected:true,publish:(t,m)=>__send(t,m),subscribe(){},end(){},on(){}};__put(k==='a'?60:62,k==='a'?96:90,.9);},k);
  const rider=()=>b.evaluate(()=>{const r=Object.values(__features.horse.remotes)[0],R=r?.rider;return R?.rig?.bones?{e:r.riderEmote?.type||null,hand:__at('hand_r',R),head:__at('Head',R),phone:!!R._phone?.visible}:null;});let s=null;
  for(let i=0;i<80&&!(s=await rider());i++)await b.waitForTimeout(500);check(!!s,'the friend is there',s);
  await a.evaluate(()=>__features.horse.riderEmote('cheer'));let best=null;for(let i=0;i<20;i++){await b.waitForTimeout(150);s=await rider();if(s?.e==='cheer'&&(!best||s.hand[1]>best.hand[1]))best=s;}check(best&&best.hand[1]>best.head[1],'a friend sees the arms go up',best);
  await b.waitForTimeout(3500);s=await rider();check(s&&!s.e&&s.hand[1]<s.head[1]-.2,'and come down again',s);await b.close();
 }
 await a.close();
 if(on('phone'))for(const [w,hh,n] of [[844,390,'wide'],[390,844,'tall']]){const p=await open('&small',{width:w,height:hh},true);
  await p.evaluate(()=>{document.body.classList.add('touch');__features.ui.open('emotePanel');});await p.locator('#emotePanel [data-fx="bpe:tab:you"]').tap();await p.waitForTimeout(900);await p.screenshot({path:out+'/phone-'+n+'.png'});
  const g=await p.evaluate(()=>{const P=document.getElementById('emotePanel');return {over:P.scrollWidth-P.clientWidth,cards:[...P.querySelectorAll('.rider-actions .ga-card')].map(b=>{const r=b.getBoundingClientRect(),s=b.querySelector('.ga-name');return [Math.round(r.width),Math.round(r.height),s.scrollWidth<=s.clientWidth+1,r.right<=innerWidth+1];}),tabs:[...P.querySelectorAll('.ga-tabs button')].map(b=>b.getBoundingClientRect().height)};});
  check(g.over<=1&&g.cards.length===27&&g.cards.every(c=>c[0]>=88&&c[1]>=110&&c[2]&&c[3])&&g.tabs.every(h=>h>=44),'phone '+n+': the cards are big enough for a finger, and their names fit',g);
  const c=p.locator('#emotePanel [data-fx="bpe:rem:kiss"]');await c.scrollIntoViewIfNeeded();await c.tap();await p.waitForTimeout(700);check(await p.evaluate(()=>__features.horse.player.riderEmote?.type==='kiss'),'phone '+n+': a tap, and the rider blows a kiss');await p.close();}
 check(!report.errors.length||report.errors.every(e=>report.checks.includes(e)),'no page errors',report.errors.filter(e=>!report.checks.includes(e)));
 await browser.close();console.log((report.errors.length?'FAILED '+report.errors.length:'all fine')+' / '+report.checks.length);process.exit(report.errors.length?1:0);
})().catch(async e=>{console.error('CRASH',e.message.slice(0,900));try{await browser?.close();}catch{}process.exit(2);});
