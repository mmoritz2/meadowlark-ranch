/* Plays both valley tales from the question to the page, with real keys on the computer (QA_SIZE=desktop, the default)
   or real taps on a phone of 844x390 (QA_SIZE=phone). The rider is set down near each place; everything else is done
   by hand. After every step the page is loaded again, and the tale must stand where it stood. A talk is closed half
   way, a scene is skipped with Escape, the sign is put away and taken up again, and the lantern is asked for on foot.
   QA_PORT or QA_URL, QA_OUT, QA_FEAST=winter plays it in the snow,
   QA_FROM=hook or letter plays only the rest. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const phone=process.env.QA_SIZE==='phone',winter=process.env.QA_FEAST==='winter',out=process.env.QA_OUT||'/private/tmp/meadowlark-valley-tales-'+(phone?'phone':'desktop'),ADDRESS=QA.BASE+'/ranch3d.html?qa&emoji=0&adopt=bay-sporthorse&feast='+(winter?'winter':'off&season=sun')+(phone?'&small':'');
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
   answers:mid(d)?[...d.querySelectorAll('[data-vt]')].map(mid):[],page:!!k?.S.ui.paged,dark:k?.S.ui.dark||0,rec:JSON.parse(JSON.stringify(V.rec)),kept:s?.tales||null,coins:s?.coins,gems:s?.gems,sign:k?.S.ui.signed||null,ctx:mid(c)&&c.classList.contains('on')?c.textContent:mid(c)?c.textContent:null,sets:k?.state.sets||{},people:Object.fromEntries(['otto','bf_lotte','almanac','june','rook'].map(i=>{const e=G.world.npcList.find(n=>n.def.id===i);return [i,e?{x:+e.g.position.x.toFixed(2),z:+e.g.position.z.toFixed(2),sit:e.sit||0,quiet:!!e.quiet}:null];}))};};});
}
const read=()=>page.evaluate(()=>__read());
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
 await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();
 let s=await step(100,10);ok(!s.rec.at.gate&&!s.rec.done.gate&&!s.sign,'a new save has no tale under way');
 ok(await page.evaluate(()=>!__features.valleyTales.may('letter')||__features.quest.storyIdx()>=3),'June does not ask a stranger');
 await page.evaluate(()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);});});await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();await step(100,8);
 const may=await page.evaluate(()=>[__features.valleyTales.may('gate'),__features.valleyTales.may('letter'),__features.quest.storyIdx()]);ok(may[0],'with Barleyfold open Lotte has a tale',may);report.may=may;

 const from=process.env.QA_FROM||'';   // hook or letter: only the rest
 if(from)await page.evaluate(f=>__features.valleyTales.change(r=>{if(f==='letter')r.done.gate=new Date().toDateString();else{r.at.gate='hook';r.follow='gate';}}),from);
 /* ---- the gate ---- */
 if(!from){
 const L=s.people.bf_lotte;await page.evaluate(()=>{const e=__features.world.npcList.find(n=>n.def.id==='bf_lotte');window.__lotte=e;});
 s=await setDown(L.x+1.6,L.z+1.6,Math.PI*1.25);const l=await page.evaluate(()=>{const g=__lotte.g.position,P=__features.horse.player;P.pos.x=g.x+1.7;P.pos.z=g.z+1.2;P.heading=Math.atan2(-1.7,-1.2);return [g.x,g.z];});await step(100,6);await use();s=await step(100,6);
 const ask=await page.evaluate(()=>{const b=document.querySelector('#dlg .vtAsk'),r=b?.getBoundingClientRect();return r?.width?[r.x+r.width/2,r.y+r.height/2,b.textContent]:null;});ok(!!ask,'Lotte\u2019s talk has a button for the tale',{ask,l,card:s.card});await shot('gate-0-ask');await tapAt(ask);
 await until('her talk opens',q=>q.answers.length>0,80);
 // closed half way: nothing has begun, and nothing is locked
 await page.evaluate(()=>{document.getElementById('dlg').style.display='none';});s=await until('a talk that is closed lets go',q=>!q.busy,60);ok(!s.rec.at.gate,'and the tale has not begun');ok(await page.evaluate(()=>!document.body.classList.contains('vt-film')),'and no black bars stay');
 await page.evaluate(()=>{__features.valleyTales.begin('gate');});await until('and can be begun again',q=>q.answers.length>0,80);await play([1,0,0,0],{tag:'gate-1'});s=await read();ok(s.rec.at.gate==='shut'&&s.rec.follow==='gate','she asks to have the gate shut',s.rec);ok(s.kept?.at?.gate==='shut','and it is in the save');
 s=await again('gate','shut');s=await setDown(222.9,-141.2,Math.PI);ok(!!s.sign,'a sign shows the way',s.sign);ok(/gate/i.test(s.ctx||''),'the gate can be shut',{ctx:s.ctx});await shot('gate-2-before');await use();
 let seen=await play([1,0,0,0,0,0,0],{tag:'gate-2'});s=await read();ok(s.rec.at.gate==='hook','Otto opens it again and sends you looking',s.rec);ok(seen.some(t=>/Otto/.test(t)),'and he told why');report.shut=seen;
 s=await again('gate','hook');
 // the sign is put away and taken up again on the page
 s=await setDown(222,-140.5,3.0);const x=await page.evaluate(()=>{const b=document.getElementById('vtStop').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});await tapAt(x);s=await step(100,6);ok(!s.sign&&!s.rec.follow&&s.rec.at.gate==='hook','the sign can be put away, and the tale keeps its place',s.rec);
 await page.evaluate(()=>{const G=__features;G.ui.open('questPanel');});await page.waitForTimeout(300);await page.evaluate(()=>{document.querySelector('[data-q="tab:tales"]')?.click();});await page.waitForTimeout(400);await shot('gate-3-page');
 ok(await page.evaluate(()=>{const b=document.querySelector('[data-fx="tales:show:gate"]');b?.click();return !!b;}),'the page leads back to it');s=await step(100,12);ok(s.rec.follow==='gate'&&!!s.sign,'and the sign is there again',s.sign);
 }
 if(from!=='letter'){
 // Otto gives a hint
 await page.evaluate(()=>{const e=__features.world.npcList.find(n=>n.def.id==='otto').g.position,P=__features.horse.player;P.pos.x=e.x+1.6;P.pos.z=e.z+1.5;P.heading=Math.atan2(-1.6,-1.5);});await step(100,6);
 await setDown(219.6,-141.9,3.3);s=await read();ok(/pick it up/i.test(s.ctx||''),'the hook can be picked up, also beside Otto',{ctx:s.ctx});await use();await play([],{tag:'gate-4'});s=await again('gate','glass');
 await setDown(222.2,-136.4,.5);s=await read();ok(!!s.ctx,'the glass can be looked at',{ctx:s.ctx});await use();await play([],{tag:'gate-5'});s=await again('gate','lantern');
 // on foot it hangs too high
 await setDown(223.9,-128.4,.4);const foot=await page.evaluate(async()=>{const F=__features.onFoot;if(!F?.toggle&&!F?.dismount)return null;(F.dismount||F.toggle)();return true;});if(foot){await step(100,24);const on=await page.evaluate(()=>!!__features.onFoot.on);if(on){await setDown(224.1,-127.8,.4);s=await read();ok(/high/i.test(s.ctx||''),'on foot the lantern hangs too high',{ctx:s.ctx});await use();s=await step(100,6);ok(!s.busy&&s.rec.at.gate==='lantern','and nothing happens');await shot('gate-6-foot');await page.evaluate(()=>(__features.onFoot.mount||__features.onFoot.toggle)());await step(100,30);}else console.log('NOTE the rider did not get down');}
 ok(await page.evaluate(()=>__features.world.colliders.some(c=>Math.hypot(c.x-225.89,c.z+124.51)<.1)),'and it hangs in a tree, however the woods were drawn today');
 await setDown(223.9,-128.4,.4);s=await until('from the saddle it can be reached',q=>/reach/i.test(q.ctx||''),60);await use();await play([],{tag:'gate-6'});s=await again('gate','hang');
 await setDown(222.0,-141.8,3.1);s=await read();const before=[s.coins,s.gems];await use();seen=await play([],{tag:'gate-7'});s=await read();ok(s.rec.done.gate&&seen.includes('PAGE'),'the lantern burns, and a page tells of it');ok(s.coins-before[0]===400&&s.gems-before[1]===5,'400 coins and 5 gems, once',{before,now:[s.coins,s.gems]});report.hang=seen;
 s=await setDown(222.4,-138.5,3.2,.93);s=await step(100,20);ok(s.sets.gate?.shown&&s.sets.gate.lit>.8,'the lantern burns at night',s.sets.gate);await shot('gate-8-night');s=await setDown(222.4,-138.5,3.2,.45);s=await step(100,30);ok(s.sets.gate.lit<.05,'and not by day',s.sets.gate);
 s=await again('gate','done');await setDown(222.4,-138.5,3.2,.93);s=await until('it still burns after loading again',q=>q.sets.gate?.lit>.8,80);ok(s.sets.gate.gate===1,'and the gate stands open');ok(!s.ctx||!/gate|lantern/i.test(s.ctx),'and there is nothing left to do',{ctx:s.ctx});

 }
 /* ---- the letter ---- */
 await setDown(11.4,-7.4,3.9);await page.evaluate(()=>{__features.valleyTales.begin('letter');});await until('June has a question',q=>q.answers.length>0||q.rec.at.letter,120);await play([],{tag:'letter-1'});s=await read();ok(s.rec.at.letter==='rook','June gives you the letter',s.rec);
 s=await again('letter','rook');await setDown(60,60,0);s=await until('Rook sits on his bucket',q=>q.people.rook.sit>.9,60);const e=await page.evaluate(()=>{const S=__features.valleyTales.book.S,q=S.jetty(-2.4);return [q.x,q.z,S.deck.h];});await setDown(e[0],e[1],e[2]);s=await read();ok(/Rook/.test(s.ctx||''),'he can be spoken to from the shore',{ctx:s.ctx});await use();await play([],{tag:'letter-2'});s=await again('letter','tell');
 await page.evaluate(()=>{const e=__features.world.npcList.find(n=>n.def.id==='june').g.position,P=__features.horse.player;P.pos.x=e.x+1.7;P.pos.z=e.z+1.4;P.heading=Math.atan2(-1.7,-1.4);P.speed=0;});await step(100,8);await use();await play([],{tag:'letter-3',stop:q=>q.rec.at.letter==='walk'&&!q.busy});s=await read();ok(s.rec.at.letter==='walk','she comes along',s.rec);
 s=await again('letter','walk');await page.evaluate(()=>{const e=__features.world.npcList.find(n=>n.def.id==='june').g.position,P=__features.horse.player;P.pos.x=e.x+1.7;P.pos.z=e.z+1.4;P.speed=0;});
 // beside her, at her pace
 const heard=[];for(let i=0;i<700;i++){s=await page.evaluate(()=>{const j=__features.world.npcList.find(n=>n.def.id==='june').g,P=__features.horse.player,h=j.rotation.y,tx=j.position.x+Math.cos(h)*1.8+Math.sin(h)*.6,tz=j.position.z-Math.sin(h)*1.8+Math.cos(h)*.6,dx=tx-P.pos.x,dz=tz-P.pos.z,d=Math.hypot(dx,dz);if(d>.2&&!__features.valleyTales.busy){P.heading=Math.atan2(dx,dz);const q=Math.min(d,.18);P.pos.x+=dx/d*q;P.pos.z+=dz/d*q;}__fast(100);return __read();});if(s.note&&s.note!==heard.at(-1)){heard.push(s.note);if(heard.length===2)await shot('letter-4-walk');}if(s.busy)break;if(i%10===0)await page.waitForTimeout(5);}
 report.heard=heard;ok(s.busy&&heard.length>=4,'she talks on the way, and they come to the jetty',{heard,at:s.people.june});const w0=[s.coins,s.gems];
 // skipped: Escape on the computer; the reward and the places are the same
 if(phone)seen=await play([],{tag:'letter-5'});else{await step(100,20);await page.keyboard.press('Escape');seen=await play([],{tag:'letter-5'});}
 s=await read();ok(s.rec.done.letter&&seen.includes('PAGE'),'two buckets on the jetty',s.rec);ok(s.coins-w0[0]===300&&s.gems-w0[1]===5,'300 coins and 5 gems, once',{w0,now:[s.coins,s.gems]});report.jetty=seen;
 s=await again('letter','done');await setDown(80,80,0,.78);s=await until('in the evening both sit there',q=>q.people.rook.sit>.9&&q.people.june.sit>.9,80);await setDown(e[0]-2,e[1]+1,e[2]);await page.evaluate(()=>__features.time.setDay(.78));await step(100,5);await shot('letter-6-evening');
 await setDown(80,80,0,.45);s=await until('and by day they go about their work',q=>!q.people.rook.sit&&!q.people.june.sit,80);
 ok(await page.evaluate(()=>{const t=__features.world.npcList;return /./.test(t.find(n=>n.def.id==='rook').def.idle||'')&&!__features.valleyTales.book.S.busy;}),'and have something new to say');
 await page.evaluate(()=>{const G=__features;G.ui.open('questPanel');});await page.waitForTimeout(300);await page.evaluate(()=>{document.querySelector('[data-q="tab:tales"]')?.click();});await page.waitForTimeout(500);await shot('letter-7-page');
 ok(await page.evaluate(()=>document.querySelectorAll('[data-fx^="tales:page:"]').length)===2,'both tales can be looked at again');
 assert.deepEqual(report.errors,[]);ok(true,'no errors');save();clearTimeout(guard);await browser.close();console.log('DONE '+report.checks.length+' checks');
})().catch(async e=>{console.log('FAIL '+e.message.slice(0,1500));try{await shot('fail');}catch(x){}save();await browser?.close();process.exit(1);});
