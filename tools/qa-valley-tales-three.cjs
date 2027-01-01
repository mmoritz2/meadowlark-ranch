/* Plays the third three valley tales (somebody must hear it, sold nine times, it floats it sinks)
   from the question to the page, with real keys (QA_SIZE=desktop, the default) or real taps on a phone of 844x390
   (QA_SIZE=phone). After every step the page is loaded again, and the tale must stand where it stood.
   QA_PORT or QA_URL, QA_OUT, QA_FROM=still or punt plays only the rest, QA_ONLY=bell only one, QA_STEP=pump or lift begins there,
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

 /* the set is there when its shaders are, and that takes real time */
 const built=async t=>{for(let i=0;i<200&&!(await read()).sets[t]?.whole;i++){await step(50);await page.waitForTimeout(120);}ok((await read()).sets[t]?.whole,t+' is built');};
 const late=process.env.QA_STEP||'',jump=async t=>{await page.evaluate(([t,to])=>{__features.save.sync(s=>{s.tales={v:1,at:{[t]:to},done:{},follow:t};});},[t,late]);await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();await step(100,10);await legs();return read();};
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
 if(does('still')){
  /* ---- sold nine times ---- */
  const R=places.reach,set=q=>q.sets.still||{};if(late)s=await jump('still');else{
  await asks('still','qo_juno',-306,286);await play([0,0,0,0,0],{tag:'still-1'});s=await read();ok(s.rec.at.still==='wait'&&s.rec.follow==='still','Juno has sold it nine times',s.rec);s=await again2('still','wait');
  await setDown(R.wait[0]+3,R.wait[1]-2,1.45);s=await until('nothing yet',q=>/Nothing yet/.test(q.note||''),300);await shot('still-2-nothing');s=await until('something comes',q=>q.busy,160);seen=await play([],{tag:'still-2'});s=await read();ok(seen.some(t=>/dust/.test(t))&&s.rec.at.still==='run','there is dust, and the horse runs past',{seen,at:s.rec.at});await shot('still-2-past');
  /* ride behind it */
  const chase=async(v,stop,most=700)=>{const heard=[];let q=await read();for(let i=0;i<most;i++){q=await page.evaluate(v=>{const P=__features.horse.player,h=__features.valleyTales.book.open.still.horse,d=Math.hypot(h.pos.x-P.pos.x,h.pos.z-P.pos.z),c=Math.cos(h.heading),s=Math.sin(h.heading),side=h.pos.x<-318?1.2:3,tx=h.pos.x+c*side+s*(d>9?0:4),tz=h.pos.z-s*side+c*(d>9?0:4);P.heading=Math.atan2(tx-P.pos.x,tz-P.pos.z);window.__v=Math.max(1,Math.min(v,d<5?v*.86:v));__fast(100);return {...__read(),far:+d.toFixed(1)};},v);if(q.note&&heard.at(-1)!==q.note){heard.push(q.note);await shot('still-3-run'+heard.length);}if(process.env.QA_FILM&&i%25===0)await shot('still-3-ride'+String(i).padStart(3,'0'));if(stop(q)||q.busy)break;}await page.evaluate(()=>{window.__v=0;__features.horse.player.speed=0;});return {q,heard};};
  let r=await chase(3,q=>set(q).waiting,300);ok(set(r.q).waiting,'whoever is slow is waited for',{far:r.q.far,...set(r.q)});await shot('still-3-waits');s=await again2('still','run');ok(set(s).mode==='run'||!set(s).mode,'it still waits there',set(s));await setDown(R.wait[0]-10,R.wait[1]+11,-1.4);
  s=await until('the horse stands on the hill',q=>set(q).mode==='run',120);r=await chase(14,q=>/running to something/.test(q.note||''));report.run=r.heard;ok(r.heard.some(t=>/Side by side/.test(t)),'side by side',r.heard);ok(r.heard.some(t=>/old arch/.test(t))&&r.heard.some(t=>/good evening/.test(t))&&r.heard.some(t=>/running to/.test(t)),'through the arch, past Juno, home',r.heard);
  await ride([[-331,303]],5,{near:2,most:200});await until('the horse goes to its place by itself',q=>q.busy,120);seen=await play([0,0,0,0,0,0,0],{tag:'still-4'});report.pump=seen;s=await read();ok(s.rec.at.still==='pump','there is no wind, and the pump has a second arm',s.rec);ok(seen.some(t=>/For how much/.test(t)),'Perrin hears who has been selling it');s=await again2('still','pump');}
  await setDown(-324,303,-.8);await built('still');await step(100,20);const a=await page.evaluate(()=>{const t=__features.valleyTales.book.open.still.target('pump');return [t.x,t.z];});await ride([a],3,{near:.5,most:200});s=await until('the free arm can be taken',q=>/free arm/.test(q.ctx||''),60);await shot('still-5-arm');await use();await until('the two stand at the pump',q=>set(q).on&&!q.busy,80);await step(100,10);await shot('still-5-two');
  const turn=async(v,n,stop=()=>false)=>{const heard=[];let q;for(let i=0;i<n;i++){q=await page.evaluate(v=>{window.__v=v;__fast(100);return __read();},v);if(q.note&&heard.at(-1)!==q.note)heard.push(q.note);if(process.env.QA_FILM&&i%30===0)await shot('still-5-walk'+String(i).padStart(3,'0'));if(stop(q)||q.busy)break;}return {q,heard};};
  let w=await turn(1.5,90);await shot('still-5-walk');ok(set(w.q).drawn>6&&set(w.q).wet>.5,'round they go, and water runs',set(w.q));await page.evaluate(()=>{window.__v=0;});w=await turn(0,60);ok(w.heard.some(t=>/does not pull alone/.test(t))&&set(w.q).speed===0,'when one stops, both stop',{h:w.heard,...set(w.q)});
  s=await read();ok(/Let go/.test(s.ctx||''),'one can let go',s.ctx);await use();await step(100,4);ok(!set(await read()).on,'and is free again');await until('and take the arm again',q=>/free arm/.test(q.ctx||''),60);await use();await until('back at the pump',q=>set(q).on&&!q.busy,80);const v=[s.coins,s.gems];w=await turn(1.5,420);report.walk=w.heard;ok(w.q.busy,'then the trough is full',set(w.q));ok(w.heard.some(t=>/colleague/.test(t)),'now it has a colleague',w.heard);
  await page.evaluate(()=>{window.__v=0;});seen=await play([],{tag:'still-6'});report.wind=seen;s=await read();ok(s.rec.done.still&&seen.includes('PAGE'),'somebody has looked up',s.rec);ok(s.coins-v[0]===400&&s.gems-v[1]===5,'400 coins and 5 gems, once',{v,now:[s.coins,s.gems]});
  s=await again2('still','done');await setDown(R.sign[0]+1.4,R.sign[1]-1.6,R.sign[2]+Math.PI,.5);await built('still');s=await until('the sign stands there',q=>/Read the sign/.test(q.ctx||''),160);await use();await until('and says what it says',q=>/Ask the wind/.test(q.note||''),20);await shot('still-7-sign');
  const say=await page.evaluate(()=>['qo_juno','qo_perrin','qo_hollis'].map(i=>__features.world.npcList.find(n=>n.def.id===i).def.idle));ok(/ask the wind/.test(say[0])&&/kettle/.test(say[1])&&/apples/.test(say[2]),'the village talks about it',say);
  await page.evaluate(()=>__features.weather.hold('breeze',200));await step(100,30);s=await until('in the wind it stands in the shade',q=>set(q).mode==='rest',420);await shot('still-7-shade');await page.evaluate(()=>{__features.weather.hold('hush',200);__features.time.setDay(.605);});s=await until('without wind it goes to work',q=>set(q).mode==='arm'&&set(q).wet>.3,900);await shot('still-7-work');
 }
 if(does('punt')){
  /* ---- it floats, it sinks ---- */
  const set=q=>q.sets.punt||{},rope=()=>page.evaluate(()=>{const t=__features.valleyTales.book.open.punt.target(__features.valleyTales.step('punt'));return [t.x,t.z];}),A=places.mere,ax=Math.atan2(A.shore[0]-A.punt[0],A.shore[1]-A.punt[1]),loc=(u,v)=>[A.shore[0]+u*Math.cos(ax)+v*Math.sin(ax),A.shore[1]-u*Math.sin(ax)+v*Math.cos(ax)];
  /* real keys, and only the head of the horse is turned by hand */
  const keys=async(names,to,n,stop=()=>false,tag='')=>{const heard=[];let q=await read();for(const k of names)await page.keyboard.down(k);for(let i=0;i<n;i++){q=await page.evaluate(to=>{const P=__features.horse.player;if(to)P.heading=Math.atan2(to[0]-P.pos.x,to[1]-P.pos.z);__fast(100);return __read();},to);await page.waitForTimeout(6);if(q.note&&heard.at(-1)!==q.note){heard.push(q.note);if(tag)await shot(tag+heard.length);}if(process.env.QA_FILM&&tag&&i%20===0)await shot(tag+'w'+String(i).padStart(3,'0'));if(stop(q)||q.busy)break;}for(const k of names)await page.keyboard.up(k);return {q,heard};};
  const grab=async()=>{if(!(await read()).sets.punt?.whole){await setDown(...loc(1.5,2.5),ax+Math.PI,.7);await built('punt');}const r=await rope();await setDown(r[0]+.4,r[1]-.6,ax,.7);if(!(await read()).sets.punt?.whole)await built('punt');await until('the rope can be taken',q=>/Take the rope/.test(q.ctx||''),160);await use();s=await until('and is tied to the saddle',q=>set(q).on,30);};
  if(late)s=await jump('punt');
  if(!late){await asks('punt','qw_nel',315,295);await play([0,0,0,0,0],{tag:'punt-1'});s=await read();ok(s.rec.at.punt==='rope'&&s.rec.follow==='punt','Nel cannot listen to it any more',s.rec);s=await again2('punt','rope');
  await setDown(...loc(1.5,2.5),ax+Math.PI,.7);await built('punt');await step(100,10);await shot('punt-2-water');await grab();s=await read();ok(s.rec.at.punt==='pull','the rope is taken',s.rec);s=await again2('punt','pull');}
  if(late!=='lift'){await grab();
  let r=await keys(['w'],[307.5,299],60,q=>/other way/.test(q.note||''));ok(r.heard.some(t=>/other way/.test(t)),'into the water is the wrong way',r.heard);
  const ahead=loc(0,11);await step(100,30);r=await keys(['w','Shift'],ahead,90,q=>/Too fast/.test(q.note||''));ok(r.heard.some(t=>/Too fast/.test(t))&&!set(r.q).on,'whoever gallops loses the rope',{h:r.heard,...set(r.q)});s=await until('Nel ties it again',q=>/two knots/.test(q.note||''),60);
  await grab();const was=set(await read()).pulled;r=await keys(['w'],ahead,420,()=>false,'punt-2-pull');report.pull=r.heard;ok(r.q.busy,'slowly it comes ashore',{was,...set(r.q)});ok(r.heard.filter(t=>/It moves|thinking|its name/.test(t)).length>=2,'Nel keeps count',r.heard);
  seen=await play([0,0],{tag:'punt-3'});report.out=seen;s=await read();ok(s.rec.at.punt==='lift','four posts are waiting',s.rec);ok(seen.some(t=>/Margaret/.test(t))&&seen.some(t=>/Sixty-four/.test(t))&&seen.some(t=>/dry under here/.test(t)),'sixty-four patches, an eel, and rain');s=await again2('punt','lift');}
  await setDown(...loc(4,7),ax+Math.PI-.6,.79);await step(100,40);await shot('punt-4-posts');await built('punt');{const q=await rope();await setDown(q[0],q[1],ax,.79);}await until('the rope over the wheel',q=>/Take the rope/.test(q.ctx||''),160);await use();await until('is tied as well',q=>set(q).on,30);
  const off=loc(0,14);r=await keys(['w'],off,260,q=>set(q).raise>.985,'punt-4-lift');ok(set(r.q).raise>.985,'up it goes',{h:r.heard,...set(r.q)});await until('two pegs are in',q=>set(q).pegs===2,120);await shot('punt-4-pegs');r=await keys(['s'],null,60,q=>set(q).pegs===0);ok(set(r.q).pegs===0,'who steps back starts again',set(r.q));const v=[s.coins,s.gems];
  r=await keys(['w'],off,200,q=>set(q).raise>.985);await until('four pegs',q=>q.busy,160);seen=await play([],{tag:'punt-5'});report.roof=seen;s=await read();ok(s.rec.done.punt&&seen.includes('PAGE'),'it was a roof all the time',s.rec);ok(s.coins-v[0]===400&&s.gems-v[1]===5,'400 coins and 5 gems, once',{v,now:[s.coins,s.gems]});
  s=await again2('punt','done');await setDown(...loc(5,3),ax+Math.PI+.9,.5);await step(100,30);await shot('punt-6-day');await setDown(240,240,0,.88);await step(100,16);await setDown(...loc(5,1),ax+Math.PI+.9,.88);s=await until('in the evening they sit there',q=>q.people.qw_nel.sit>.9&&q.people.qw_bram.sit>.9&&q.people.qw_teiko.sit>.9,120);await shot('punt-6-evening');
  const say=await page.evaluate(()=>['qw_nel','qw_bram','qw_teiko'].map(i=>__features.world.npcList.find(n=>n.def.id===i).def.idle));ok(/Thirteen/.test(say[0])&&/tight/.test(say[1])&&/upwards/.test(say[2]),'and have started again',say);
 }
 await page.evaluate(()=>{const G=__features;G.ui.open('questPanel');});await page.waitForTimeout(300);await page.evaluate(()=>{document.querySelector('[data-q="tab:tales"]')?.click();});await page.waitForTimeout(500);await shot('page');
 assert.deepEqual(report.errors,[]);ok(true,'no errors');save();clearTimeout(guard);await browser.close();console.log('DONE '+report.checks.length+' checks');
})().catch(async e=>{console.log('FAIL '+e.message.slice(0,1500));try{await shot('fail');}catch(x){}save();await browser?.close();process.exit(1);});
