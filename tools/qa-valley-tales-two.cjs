/* Plays the second three valley tales (the long way next door, the name that is missing, the thief with clean hands)
   from the question to the page, with real keys (QA_SIZE=desktop, the default) or real taps on a phone of 844x390
   (QA_SIZE=phone). After every step the page is loaded again, and the tale must stand where it stood.
   QA_PORT or QA_URL, QA_OUT, QA_FROM=bridge or thief plays only the rest. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const phone=process.env.QA_SIZE==='phone',winter=process.env.QA_FEAST==='winter',out=process.env.QA_OUT||'/private/tmp/meadowlark-valley-tales-two-'+(phone?'phone':'desktop'),ADDRESS=QA.BASE+'/ranch3d.html?qa&emoji=0&adopt=bay-sporthorse&feast='+(winter?'winter':'off&season=sun')+(phone?'&small':'');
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
   answers:mid(d)?[...d.querySelectorAll('[data-vt]')].map(mid):[],page:!!k?.S.ui.paged,dark:k?.S.ui.dark||0,rec:JSON.parse(JSON.stringify(V.rec)),kept:s?.tales||null,coins:s?.coins,gems:s?.gems,sign:k?.S.ui.signed||null,ctx:mid(c)&&c.classList.contains('on')?c.textContent:mid(c)?c.textContent:null,sets:k?.state.sets||{},people:Object.fromEntries(['ilse','tomas','cw_ned','bea','rosa'].map(i=>{const e=G.world.npcList.find(n=>n.def.id===i);return [i,e?{x:+e.g.position.x.toFixed(2),z:+e.g.position.z.toFixed(2),sit:e.sit||0,quiet:!!e.quiet}:null];}))};};});
}
const read=()=>page.evaluate(()=>__read());
// on a double-gem weekend every gem counts twice, here too
const gemsOf=n=>page.evaluate(n=>Math.round(n*__features.mul("gem",__features.save.fresh())),n);
async function step(ms=100,n=1){let s;for(let i=0;i<n;i++){s=await page.evaluate(ms=>{__fast(ms);return __read();},ms);await page.waitForTimeout(8);}return s;}
async function until(what,test,n=260){let s=await read();for(let i=0;i<n&&!test(s);i++)s=await step(100);ok(test(s),what,test(s)?undefined:s);return s;}
async function tapAt(p){if(phone)await page.touchscreen.tap(p[0],p[1]);else await page.mouse.click(p[0],p[1]);await page.waitForTimeout(40);}
async function use(){if(phone){const p=await page.evaluate(()=>{const b=document.getElementById('ctx').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});await tapAt(p);}else await page.keyboard.press('e');await page.waitForTimeout(60);}
async function onward(){if(phone)await tapAt([420,150]);else await page.keyboard.press('e');}
/* Talks and scenes until the tale lets go: the answers by number, a picture of every new line when `tag` is given. */
async function play(answers=[],{tag='',most=1500,stop=null}={}){
 const seen=[];let last='',s=await read(),n=0,idle=0;
 for(let i=0;i<most;i++){
  if(stop?.(s))return seen;
  if(s.page){if(tag)await shot(tag+'-page');const p=await page.evaluate(()=>{const b=document.querySelector('#vtPage button').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});await tapAt(p);seen.push('PAGE');s=await step(100,4);continue;}
  if(s.card&&s.answers.length){if(s.card!==last){last=s.card;seen.push('? '+s.card);s=await step(100,6);if(tag)await shot(tag+'-'+String(n++).padStart(2,'0'));}else{const a=answers.shift()??0;await tapAt(s.answers[Math.min(a,s.answers.length-1)]);s=await step(100,2);}continue;}
  if(s.said){const now=s.said.join(': ');if(now!==last){last=now;seen.push(now);s=await step(100,9);if(tag)await shot(tag+'-'+String(n++).padStart(2,'0'));await onward();}s=await step(100);continue;}
  if(!s.busy){if(++idle>5)return seen;}else idle=0;s=await step(100);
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
 ok(await page.evaluate(()=>{const V=__features.valleyTales;return !V.may('tracks')&&!V.may('thief');}),'where the road is closed nobody asks');
 await page.evaluate(()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.unlocked=s.unlocked||{};for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});});await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();await step(100,8);
 ok(await page.evaluate(()=>['tracks','bridge','thief'].every(t=>__features.valleyTales.may(t))),'three people have a tale');
 const from=process.env.QA_FROM||'';let s,seen;
 const beside=(id,far=1.7)=>page.evaluate(([id,far])=>{const G=__features,e=G.world.npcList.find(n=>n.def.id===id),g=e.g.position,h=e.g.rotation.y,P=G.horse.player;P.pos.x=g.x+Math.sin(h)*far;P.pos.z=g.z+Math.cos(h)*far;P.heading=Math.atan2(g.x-P.pos.x,g.z-P.pos.z);P.speed=0;},[id,far]);
 const asks=async(t,id,x,z)=>{await setDown(x,z,0);await beside(id);await step(100,4);await use();await step(100,6);const b=await page.evaluate(()=>{const b=document.querySelector('#dlg .vtAsk'),r=b?.getBoundingClientRect();return r?.width?[r.x+r.width/2,r.y+r.height/2]:null;});ok(!!b,'the talk has a button for '+t);await shot(t+'-0-ask');await tapAt(b);await until('and the talk opens',q=>q.answers.length>0,120);};
 /* The horse is ridden by its own legs: towards one place after another. */
 const ride=async(points,v,{stop=()=>false,near=.9,most=900}={})=>{const heard=[];let q=await read();for(const [x,z]of points){for(let i=0;i<most;i++){q=await page.evaluate(([x,z,v])=>{const P=__features.horse.player;P.heading=Math.atan2(x-P.pos.x,z-P.pos.z);window.__v=v;__fast(100);return __read();},[x,z,v]);if(q.note&&heard.at(-1)!==q.note)heard.push(q.note);if(stop(q)||q.busy||Math.hypot(q.x-x,q.z-z)<near)break;}if(stop(q)||q.busy)break;}await page.evaluate(()=>{window.__v=0;__features.horse.player.speed=0;});return {q,heard};};
 const legs=()=>page.evaluate(()=>{const G=__features;window.__v=0;G.on('ride',r=>{if(window.__v>0){const P=G.horse.player;r.target=window.__v;P.speed+=(window.__v-P.speed)*.25;}});});await legs();
 const again2=async(t,at)=>{const r=await again(t,at);await legs();return r;};
 const places=await page.evaluate(async()=>{const m=await import('./assets/valley-tales/places2.mjs?v=1');return {ridge:JSON.parse(JSON.stringify(m.RIDGE)),canyon:JSON.parse(JSON.stringify(m.CANYON)),way:m.along(m.RIDGE.trail,4).map(o=>[o.x,o.z])};});

 if(!from){
  /* ---- the long way next door ---- */
  await asks('tracks','ilse',-140,-190);await play([0,0,0,0],{tag:'tracks-1'});s=await read();ok(s.rec.at.tracks==='trail'&&s.rec.follow==='tracks','Ilse wants the tracks read',s.rec);
  s=await again2('tracks','trail');await setDown(-146.4,-198,3.6);s=await until('there are prints in the snow',q=>q.sets.tracks?.prints>250,120);await shot('tracks-2-prints');
  const w=await ride(places.way.slice(1),5.2,{near:1.6});report.trail=w.heard;ok(w.q.busy,'the prints lead to a door',{heard:w.heard,x:w.q.x,z:w.q.z});for(const word of ['cold toes','behind the tree','hare','sat down','two roofs'])ok(w.heard.some(t=>t.includes(word)),'on the way one can read: '+word);
  await play([],{tag:'tracks-3'});s=await read();ok(s.rec.at.tracks==='back','it is Tomas\u2019 door',s.rec);s=await again2('tracks','back');
  await beside('tomas');await step(100,4);await use();seen=await play([0,0,1,0,0],{tag:'tracks-4'});s=await read();ok(s.rec.at.tracks==='path'&&seen.some(t=>/coward/.test(t)),'he tells why, and the horse can make a path',{rec:s.rec,seen});s=await again2('tracks','path');
  const A=places.ridge.ilse,B=places.ridge.tomas;await setDown(A[0]+(A[0]-B[0])*.35,A[1]+(A[1]-B[1])*.35,0);const v=[s.coins,s.gems],p=await ride([A,B,A,B],2.6,{near:.7});report.path=p.heard;ok(p.heard.some(t=>/A line/.test(t))&&p.heard.some(t=>/a track/.test(t)),'every time it is more of a path',p.heard);
  s=await until('and then it is morning',q=>q.busy,80);seen=await play([],{tag:'tracks-5'});s=await read();ok(s.rec.done.tracks&&seen.includes('PAGE'),'they sit on the bench, and a page tells of it',s.rec);ok(s.coins-v[0]===350&&s.gems-v[1]===await gemsOf(5),'350 coins and 5 gems, once',{v,now:[s.coins,s.gems]});report.morning=seen;
  s=await again2('tracks','done');await setDown(-60,-120,0,.32);await step(100,20);s=await read();ok(s.people.ilse.sit>.9&&s.people.tomas.sit>.9,'in the morning both sit there',s.people);await setDown(-143,-189,3.9,.32);await shot('tracks-6-bench');await setDown(-60,-120,0,.6);await step(100,20);s=await read();ok(!s.people.ilse.sit&&!s.people.tomas.sit,'and later they go about their work');
 }
 if(from!=='thief'){
  /* ---- the name that is missing ---- */
  await asks('bridge','cw_ned',30,-60);seen=await play([1,0,0,0,0,0,0,0],{tag:'bridge-1'});s=await until('Old Ned gets on behind you',q=>q.sets.bridge?.up,120);ok(s.rec.at.bridge==='ride','and wants to go to the bridge',s.rec);await step(100,8);await shot('bridge-2-up');
  s=await again2('bridge','ride');ok(!s.sets.bridge?.up,'after loading again he waits at home');await setDown(20,-60,0);await beside('cw_ned');await step(100,4);await use();await play([0]);s=await until('and gets on again',q=>q.sets.bridge?.up,120);
  const mid=s.sets.bridge.mid,w=await ride([[24,-44],[24,40],[4,84],[0,mid-14]],8.4,{near:2.4,most:500});report.way=w.heard;ok(w.heard.length>=4,'he talks on the way',w.heard);ok(w.heard.some(t=>/teeth|hat|back/i.test(t)),'and does not like to gallop');
  const f=await ride([[0,mid+12]],7.5,{near:1.5});ok(!f.q.busy&&f.heard.some(t=>/Too fast/.test(t)),'too fast over the bump does not count',f.heard);await step(100,40);const v0=await read(),b=await ride([[0,mid-12]],2.2,{near:1});ok(b.q.busy,'slowly one feels it',{heard:b.heard,z:b.q.z});
  if(!phone){await step(100,60);}seen=await play([0,0,0,0],{tag:'bridge-3'});s=await read();ok(s.rec.done.bridge&&seen.includes('PAGE'),'the name stands beside the other',s.rec);ok(s.coins-v0.coins===350&&s.gems-v0.gems===await gemsOf(5),'350 coins and 5 gems, once',{was:[v0.coins,v0.gems],now:[s.coins,s.gems]});report.bridge=seen;
  s=await again2('bridge','done');await setDown(.4,mid-3,.4);s=await until('both names stay in the rail',q=>q.sets.bridge?.letters===3,120);ok(!s.sets.bridge.up,'and he is at home again');
 }
 {
  /* ---- the thief with clean hands ---- */
  const C=places.canyon;await asks('thief','bea',-215,112);await play([0,0,0,0,0],{tag:'thief-1'});s=await read();ok(s.rec.at.thief==='prints','there is a thief in the canyon',s.rec);s=await again2('thief','prints');
  await setDown(C.basin[0]+1.4,C.basin[1]+1.6,3.9);s=await until('the trough can be looked at',q=>/trough/i.test(q.ctx||''),120);await shot('thief-2-trough');await use();await play([0,0,0,0],{tag:'thief-2'});s=await read();ok(s.rec.at.thief==='wait','the star is the bait',s.rec);s=await again2('thief','wait');
  await setDown(C.rock[0],C.rock[1],Math.atan2(C.basin[0]-C.rock[0],C.basin[1]-C.rock[1]));await step(100,30);await page.evaluate(()=>{__features.horse.player.pos.x+=6;});s=await step(100,4);ok(s.sets.thief?.wt<1,'who moves has to begin again',s.sets.thief);await setDown(C.rock[0],C.rock[1],Math.atan2(C.basin[0]-C.rock[0],C.basin[1]-C.rock[1]));
  s=await until('whoever keeps still sees it come',q=>q.sets.thief?.mode==='comes',160);await shot('thief-3-comes');await until('and it washes the star',q=>q.busy,200);await play([],{tag:'thief-3',stop:q=>q.rec.at.thief==='follow'&&!q.busy});s=await read();ok(s.rec.at.thief==='follow','then it walks away with it',s.rec);
  s=await again2('thief','follow');s=await until('after loading again it walks on',q=>q.sets.thief?.left>5,160);const l0=s.sets.thief.left;await page.evaluate(()=>{const k=__features.valleyTales.book,b=k.state&&__features.valleyTales.book.S;void b;});
  const near=await page.evaluate(()=>{const o=__features.scene.getObjectByName('Valley tale | raccoon');return o&&[o.position.x,o.position.z];});ok(!!near,'one can see it');await page.evaluate(([x,z])=>{const P=__features.horse.player;P.pos.x=x+1.5;P.pos.z=z+1.5;P.speed=0;},near);s=await step(100,8);ok(s.sets.thief.held,'too near, and it stops and looks round',{note:s.note,set:s.sets.thief});await shot('thief-4-near');
  for(let i=0;i<900;i++){s=await page.evaluate(()=>{const o=__features.scene.getObjectByName('Valley tale | raccoon').position,P=__features.horse.player,dx=o.x-P.pos.x,dz=o.z-P.pos.z,d=Math.hypot(dx,dz);if(d>9||d<7){P.pos.x=o.x-dx/d*8;P.pos.z=o.z-dz/d*8;}P.heading=Math.atan2(dx,dz);P.speed=0;__fast(100);return __read();});if(s.rec.at.thief==='den')break;}
  ok(s.rec.at.thief==='den','it leads to the old wagon',{l0,set:s.sets.thief,rec:s.rec});s=await again2('thief','den');const d=[C.wagon[0]+Math.cos(C.wagon[2])*4,C.wagon[1]-Math.sin(C.wagon[2])*4];await setDown(d[0],d[1],Math.atan2(C.wagon[0]-d[0],C.wagon[1]-d[1]));s=await until('one can look into it',q=>/wagon/i.test(q.ctx||''),160);const v=[s.coins,s.gems];await use();seen=await play([0,1,0],{tag:'thief-5'});s=await read();
  ok(s.rec.done.thief&&seen.includes('PAGE')&&seen.some(t=>/cradle/.test(t)),'nobody was arrested',s.rec);ok(s.coins-v[0]===400&&s.gems-v[1]===await gemsOf(5),'400 coins and 5 gems, once',{v,now:[s.coins,s.gems]});report.den=seen;
  s=await again2('thief','done');await setDown(d[0],d[1],Math.atan2(C.wagon[0]-d[0],C.wagon[1]-d[1]),.86);const home=()=>page.evaluate(()=>{let n=0;__features.scene.traverse(o=>{if(o.name==='Valley tale | raccoon'&&o.visible)n++;});return n;});
  // their shapes come over the line after the page was loaded again: wait for them, but not for ever
  await step(100,40);for(let i=0;i<20&&await home()<4;i++)await step(100,10);await step(100,6);await shot('thief-6-evening');ok(await home()===4,'in the evening all four are at home',await home());
 }
 await page.evaluate(()=>{const G=__features;G.ui.open('questPanel');});await page.waitForTimeout(300);await page.evaluate(()=>{document.querySelector('[data-q="tab:tales"]')?.click();});await page.waitForTimeout(500);await shot('page');
 assert.deepEqual(report.errors,[]);ok(true,'no errors');save();clearTimeout(guard);await browser.close();console.log('DONE '+report.checks.length+' checks');
})().catch(async e=>{console.log('FAIL '+e.message.slice(0,1500));try{await shot('fail');}catch(x){}save();await browser?.close();process.exit(1);});
