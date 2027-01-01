/* Plays the third three valley tales (somebody must hear it, sold nine times, it floats it sinks)
   from the question to the page, with real keys (QA_SIZE=desktop, the default) or real taps on a phone of 844x390
   (QA_SIZE=phone). After every step the page is loaded again, and the tale must stand where it stood.
   QA_PORT or QA_URL, QA_OUT, QA_FROM=still or punt plays only the rest, QA_ONLY=bell only one,
   QA_FILM=1 takes a picture every second of a scene. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const phone=process.env.QA_SIZE==='phone',winter=process.env.QA_FEAST==='winter',out=process.env.QA_OUT||'/private/tmp/meadowlark-valley-tales-three-'+(phone?'phone':'desktop'),ADDRESS=QA.BASE+'/ranch3d.html?qa&emoji=0&adopt=bay-sporthorse&feast='+(winter?'winter':'off&season=sun')+(phone?'&small':'');
fs.mkdirSync(out,{recursive:true});const report={size:phone?'844x390 touch':'1280x800 keys',checks:[],errors:[]};
const save=()=>fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,1));
const ok=(v,label,detail)=>{assert.ok(v,label+(detail===undefined?'':' '+JSON.stringify(detail)));report.checks.push(label);console.log('PASS '+label);};
let page,browser;const guard=setTimeout(()=>{console.log('TIMEOUT');save();browser?.close().finally(()=>process.exit(3));},+(process.env.QA_LIMIT||1400)*1000);
async function shot(name){await page.evaluate(()=>{for(let i=0;i<3;i++)advanceTime(40);});await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:86});}
async function ready(){
 await page.waitForFunction(()=>{const G=window.__features,R=G?.horse?.RIG?.();return G?.valleyTales&&!document.getElementById('load')&&R?.ready&&!R.loadingBreed;},null,{timeout:480000});
 await page.evaluate(()=>{const G=__features;try{G.wardrobe?.closeChar?.();}catch(e){}for(const i of ['seChar','wrCard'])document.getElementById(i)?.classList.remove('on');document.body.classList.remove('se-screen-open');G.hidePanels();G.seFrame?.settle?.();G.dialogue?.settle?.();
  window.__fast=ms=>{const r=G.renderer.render;G.renderer.render=function(s,c,...a){if(c!==G.camera)return r.call(this,s,c,...a);};try{advanceTime(ms);}finally{G.renderer.render=r;}};
  const mid=e=>{const b=e?.getBoundingClientRect();return b?.width&&getComputedStyle(e).display!=='none'?[b.x+b.width/2,b.y+b.height/2]:null;};
  window.__read=()=>{const V=G.valleyTales,k=V.book,P=G.horse.player,d=document.getElementById('dlg'),c=document.getElementById('ctx'),s=G.save.fresh();return {x:+P.pos.x.toFixed(1),z:+P.pos.z.toFixed(1),busy:V.busy,film:V.filming,said:k?.S.ui.said||null,note:document.getElementById('vtNote')?.classList.contains('on')?document.getElementById('vtNote').innerText:null,card:mid(d)?d.innerText.replace(/\s+/g,' '):null,
   answers:mid(d)?[...d.querySelectorAll('[data-vt]')].map(mid):[],page:!!k?.S.ui.paged,dark:k?.S.ui.dark||0,rec:JSON.parse(JSON.stringify(V.rec)),kept:s?.tales||null,coins:s?.coins,gems:s?.gems,sign:k?.S.ui.signed||null,ctx:mid(c)&&c.classList.contains('on')?c.textContent:mid(c)?c.textContent:null,sets:k?.state.sets||{},people:Object.fromEntries(['qf_ebbe','hp_bjorn','qo_juno','qo_perrin','qw_nel','qw_teiko','qw_bram'].map(i=>{const e=G.world.npcList.find(n=>n.def.id===i);return [i,e?{x:+e.g.position.x.toFixed(2),z:+e.g.position.z.toFixed(2),sit:e.sit||0,quiet:!!e.quiet}:null];}))};};});
}
const read=()=>page.evaluate(()=>__read());
async function step(ms=100,n=1){let s;for(let i=0;i<n;i++){s=await page.evaluate(ms=>{__fast(ms);return __read();},ms);await page.waitForTimeout(8);}return s;}
async function until(what,test,n=260){let s=await read();for(let i=0;i<n&&!test(s);i++)s=await step(100);ok(test(s),what,test(s)?undefined:s);return s;}
async function tapAt(p){if(phone)await page.touchscreen.tap(p[0],p[1]);else await page.mouse.click(p[0],p[1]);await page.waitForTimeout(40);}
async function use(){if(phone){const p=await page.evaluate(()=>{const b=document.getElementById('ctx').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});await tapAt(p);}else await page.keyboard.press('e');await page.waitForTimeout(60);}
async function onward(){if(phone)await tapAt([420,150]);else await page.keyboard.press('e');}
/* Talks and scenes until the tale lets go: the answers by number, a picture of every new line when `tag` is given. */
async function play(answers=[],{tag='',most=1500,stop=null}={}){
 const seen=[],film=process.env.QA_FILM;let last='',s=await read(),n=0,idle=0,still=0;
 for(let i=0;i<most;i++){
  if(stop?.(s))return seen;
  if(s.page){if(tag)await shot(tag+'-page');const p=await page.evaluate(()=>{const b=document.querySelector('#vtPage button').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});await tapAt(p);seen.push('PAGE');s=await step(100,4);continue;}
  if(s.card&&s.answers.length){if(s.card!==last){last=s.card;seen.push('? '+s.card);s=await step(100,6);if(tag)await shot(tag+'-'+String(n++).padStart(2,'0'));}else{const a=answers.shift()??0;await tapAt(s.answers[Math.min(a,s.answers.length-1)]);s=await step(100,2);}continue;}
  if(s.said){const now=s.said.join(': ');if(now!==last){last=now;seen.push(now);s=await step(100,9);if(tag)await shot(tag+'-'+String(n++).padStart(2,'0'));await onward();}s=await step(100);continue;}
  if(!s.busy){if(++idle>5)return seen;}else{idle=0;if(film&&tag&&++still%10===0)await shot(tag+'-'+String(n).padStart(2,'0')+String.fromCharCode(97+(still/10)%26));}s=await step(100);
 }
 throw Error('the scene does not end '+JSON.stringify([s,seen.slice(-4)]));
}
async function setDown(x,z,h,day=.42){await page.evaluate(([x,z,h,day])=>{const G=__features,P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;G.time.setDay(day);},[x,z,h,day]);return step(100,12);}
/* The page is loaded again: the tale stands where it stood. */
async function again(t,s0){
 const was=(await read()).rec;assert.equal(was.done[t]?'done':was.at[t],s0);await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();
 const s=await step(100,10);assert.deepEqual(s.rec,was);ok(true,t+' stands at \u201c'+s0+'\u201d after loading again');return s;
}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[QA.ANGLE,'--ignore-gpu-blocklist','--mute-audio']});
 const ctx=await browser.newContext({...(phone?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1280,height:800}}),serviceWorkers:'block'});page=await ctx.newPage();
 page.on('pageerror',e=>{report.errors.push(e.message);console.log('ERROR '+e.message);});page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text())){report.errors.push(m.text().slice(0,300));console.log('CONSOLE '+m.text().slice(0,200));}});
 await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();await step(100,6);
 ok(await page.evaluate(()=>{const V=__features.valleyTales;return !V.may('bell')&&V.may('still')&&V.may('punt');}),'only behind a closed road nobody asks');
 await page.evaluate(()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.unlocked=s.unlocked||{};for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});});await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();await step(100,8);
 ok(await page.evaluate(()=>['bell','still','punt'].every(t=>__features.valleyTales.may(t))),'three people have a tale');
 const from=process.env.QA_FROM||'';let s,seen;
 const beside=(id,far=1.7)=>page.evaluate(([id,far])=>{const G=__features,e=G.world.npcList.find(n=>n.def.id===id),g=e.g.position,h=e.g.rotation.y,P=G.horse.player;P.pos.x=g.x+Math.sin(h)*far;P.pos.z=g.z+Math.cos(h)*far;P.heading=Math.atan2(g.x-P.pos.x,g.z-P.pos.z);P.speed=0;},[id,far]);
 const asks=async(t,id,x,z)=>{await setDown(x,z,0);await beside(id);await step(100,4);await use();await step(100,6);const b=await page.evaluate(()=>{const b=document.querySelector('#dlg .vtAsk'),r=b?.getBoundingClientRect();return r?.width?[r.x+r.width/2,r.y+r.height/2]:null;});ok(!!b,'the talk has a button for '+t);await shot(t+'-0-ask');await tapAt(b);await until('and the talk opens',q=>q.answers.length>0,120);};
 /* The horse is ridden by its own legs: towards one place after another. */
 const ride=async(points,v,{stop=()=>false,near=.9,most=900}={})=>{const heard=[];let q=await read();for(const [x,z]of points){for(let i=0;i<most;i++){q=await page.evaluate(([x,z,v])=>{const P=__features.horse.player;P.heading=Math.atan2(x-P.pos.x,z-P.pos.z);window.__v=v;__fast(100);return __read();},[x,z,v]);if(q.note&&heard.at(-1)!==q.note)heard.push(q.note);if(stop(q)||q.busy||Math.hypot(q.x-x,q.z-z)<near)break;}if(stop(q)||q.busy)break;}await page.evaluate(()=>{window.__v=0;__features.horse.player.speed=0;});return {q,heard};};
 const legs=()=>page.evaluate(()=>{const G=__features;window.__v=0;G.on('ride',r=>{if(window.__v>0){const P=G.horse.player;r.target=window.__v;P.speed+=(window.__v-P.speed)*.25;}});});await legs();
 const again2=async(t,at)=>{const r=await again(t,at);await legs();return r;};
 const places=await page.evaluate(async()=>{const m=await import('./assets/valley-tales/places3.mjs?v=1');return JSON.parse(JSON.stringify({bell:m.BELL,reach:m.REACH,mere:m.MERE}));});const only=process.env.QA_ONLY||'',does=t=>only?only===t:['bell','still','punt'].indexOf(t)>=['bell','still','punt'].indexOf(from||'bell');

 if(does('bell')){
  /* ---- somebody must hear it ---- */
  const B=places.bell;await asks('bell','qf_ebbe',-284,-300);await play([0,0,0,0],{tag:'bell-1'});s=await read();ok(s.rec.at.bell==='far'&&s.rec.follow==='bell','Ebbe wants to know how far it goes',s.rec);s=await again2('bell','far');
  await setDown(-268,-292,.9);s=await until('he stands at the rope',q=>q.sets.bell?.near.tower,160);const loud=await until('near the tower it is loud',q=>/Loud and clear/.test(q.note||''),260);await shot('bell-2-loud');void loud;
  await setDown(-232,-262,.9);s=await until('farther off a hare listens too',q=>/hare/.test(q.note||''),420);await step(100,6);await shot('bell-2-hare');
  await ride([[-226,-258],[-206,-246.5],[-226,-258]],3,{near:1.5});await setDown(-214,-250,.9);const g=await ride([[-196,-240],[-208,-248],[-196,-240],[-208,-248],[-196,-240]],2.4,{near:1.5,most:200});report.hooves=g.heard;ok(g.heard.some(t=>/hooves/.test(t)),'whoever rides does not hear it',g.heard);
  await setDown(-200,-243,.9);const notes=[];for(let i=0;i<420;i++){s=await step(100);if(s.note&&notes.at(-1)!==s.note){notes.push(s.note);await shot('bell-2-thread'+notes.length);}if(process.env.QA_FILM&&i%8===0&&i<200)await shot('bell-2-wait'+String(i).padStart(3,'0'));if(s.rec.at.bell==='clink')break;}report.thread=notes;ok(s.rec.at.bell==='clink'&&notes.some(t=>/something else/.test(t)),'far out it is as thin as a thread, and somebody hammers',{notes,set:s.sets.bell});s=await again2('bell','clink');
  await setDown(-189,-234,.6);await step(100,30);const w=await ride([[-181,-218.6],[B.forge[0]-2.6,B.forge[1]-2.6]],4,{near:.6});ok(w.q.busy,'the hammer leads to a smithy',{x:w.q.x,z:w.q.z,set:w.q.sets.bell});seen=await play([0,0,0,0,0,0,0],{tag:'bell-3'});report.forge=seen;s=await read();ok(s.rec.at.bell==='back','Bj\u00f8rn has made an ear',s.rec);ok(seen.some(t=>/twenty-six/.test(t)),'he has answered for twenty-six years');s=await again2('bell','back');
  await setDown(-196,-240,-2.3);await step(100,10);await shot('bell-4-carry');await setDown(-280,-301,0);s=await until('Ebbe stands at the rope again',q=>q.sets.bell?.near.tower,160);await beside('qf_ebbe');await step(100,4);const v=[s.coins,s.gems];await use();seen=await play([0,0,0,1,0,0],{tag:'bell-5'});report.tower=seen;s=await read();ok(s.rec.done.bell&&seen.includes('PAGE'),'somebody has heard it',s.rec);ok(s.coins-v[0]===350&&s.gems-v[1]===5,'350 coins and 5 gems, once',{v,now:[s.coins,s.gems]});
  s=await again2('bell','done');await setDown(B.horn[0]-1.2,B.horn[1]-1.5,B.horn[2]);s=await until('the ear stays, and one can listen at it',q=>/Listen/.test(q.ctx||''),160);await use();s=await until('it is Bj\u00f8rn',q=>/Bj\u00f8rn/.test(q.note||''),20);await shot('bell-6-ear');
  await setDown(-266,-293,-2.2,.85);await step(100,70);s=await until('at dusk the bell rings',q=>q.sets.bell?.cyc>2,80);await shot('bell-6-dusk');
 }
 await page.evaluate(()=>{const G=__features;G.ui.open('questPanel');});await page.waitForTimeout(300);await page.evaluate(()=>{document.querySelector('[data-q="tab:tales"]')?.click();});await page.waitForTimeout(500);await shot('page');
 assert.deepEqual(report.errors,[]);ok(true,'no errors');save();clearTimeout(guard);await browser.close();console.log('DONE '+report.checks.length+' checks');
})().catch(async e=>{console.log('FAIL '+e.message.slice(0,1500));try{await shot('fail');}catch(x){}save();await browser?.close();process.exit(1);});
