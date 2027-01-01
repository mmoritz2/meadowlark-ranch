/* Rides the whole of Letter Day as a player does: real key presses on the computer (QA_SIZE=desktop, the default)
   or real thumbs on a phone of 844x390 (QA_SIZE=phone). One placement at the beginning; after that the horse is only
   ridden, or taken along by the card that offers it. One letter is held out wrong on purpose. After three letters of
   the second round the page is loaded again: every letter must still be in its box, and a card must lead back.
   Then the letters by hand, the four lines for Grandpa Wren, the bench, the letter for the player, the letterbox by
   the ranch gate, and the round once more. QA_ROUNDS=1 rides only so many rounds. QA_PORT or QA_URL, QA_OUT. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const phone=process.env.QA_SIZE==='phone',out=process.env.QA_OUT||'/private/tmp/meadowlark-letter-day-'+(phone?'phone':'desktop'),limit=+(process.env.QA_ROUNDS||4),ADDRESS=QA.BASE+'/ranch3d.html?qa&feast=letters&season=sun';
fs.mkdirSync(out,{recursive:true});const report={size:phone?'844x390 touch':'1600x900 keys',checks:[],rounds:[],errors:[]};
const save=()=>fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,1));
const ok=(v,label,detail)=>{assert.ok(v,label+(detail===undefined?'':' '+JSON.stringify(detail)));report.checks.push(label);console.log('PASS '+label);};
/* the same check many times: only a failure is written down */
const ok2=(v,label,s)=>assert.ok(v,label+' '+JSON.stringify(s));
let page,browser,cdp,sim=0,stick=null;const held=new Set(),touches=new Map();
const guard=setTimeout(()=>{console.log('TIMEOUT');save();browser?.close().finally(()=>process.exit(3));},+(process.env.QA_LIMIT||2400)*1000);
async function shot(name){await page.evaluate(()=>advanceTime(16));await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88});console.log('photo '+name);}
async function ready(){await page.waitForFunction(()=>{const G=window.__features,R=G?.horse?.RIG?.();return G?.letterDay?.feast&&!document.getElementById('load')&&R?.ready&&!R.loadingBreed;},null,{timeout:480000});
 await page.evaluate(()=>{window.__fast=ms=>{const G=__features,r=G.renderer.render;G.renderer.render=function(s,c,...a){if(c!==G.camera)return r.call(this,s,c,...a);};try{advanceTime(ms);}finally{G.renderer.render=r;}};
  const on=id=>{const e=document.getElementById(id);return e?.classList.contains('on')?e.innerText.replace(/\n+/g,' / '):null;},mid=e=>{const b=e?.getBoundingClientRect();return b?.width&&getComputedStyle(e).display!=='none'?[b.x+b.width/2,b.y+b.height/2]:null;};
  window.__read=()=>{const G=__features,F=G.letterDay.feast,P=G.horse.player,n=F.now(),g=F.goal(),q=n.step==='boxes'?F.rounds.find(q=>q.id===n.round.id):null,near=F.near;
   return {x:P.pos.x,z:P.pos.z,h:P.heading,v:P.speed,step:n.step,round:n.round?.id||null,bag:{...F.rec.bag},count:Object.values(F.rec.bag).reduce((a,b)=>{for(;b;b>>=1)a+=b&1;return a;},0),done:Object.keys(F.rec.done),hand:Object.keys(F.rec.hand),bench:F.rec.bench,gifts:Object.keys(F.rec.gifts),miss:F.rec.miss,ribbon:F.rec.ribbon,day:G.save.fresh().letterDay?.day||'',
    near:near?near.box?{box:near.box.key,slot:F.order().indexOf(near.box.i)}:near.hand?{hand:near.hand}:{bench:true}:null,held:F.held?F.order().indexOf(F.held.i):-1,flight:!!F.flight,goal:g?{x:g.x,z:g.z,px:g.box?q.posts[g.box.i][3]:g.x,pz:g.box?q.posts[g.box.i][4]:g.z}:null,on:F.ride.on,film:!!F.film,
    card:on('ldCard'),paper:on('ldPaper'),note:on('ldNote'),sign:on('ldSign'),bagOn:!!on('ldBag')||document.getElementById('ldBag').classList.contains('on'),button:document.getElementById('ldGo').classList.contains('on')?mid(document.getElementById('ldGo')):null,slots:[...document.querySelectorAll('#ldBag button')].map(mid),gait:G.riding?.state?.().selected,blocked:!!G.input?.blocked?.(),apples:G.save.fresh().items?.apple||0};};});}
const read=()=>page.evaluate(()=>__read()),step=ms=>{sim+=ms/1000;return page.evaluate(ms=>{__fast(ms);return __read();},ms);};
/* ---- hands ---- */
async function touch(type){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...touches.entries()].map(([id,p])=>({id,x:p[0],y:p[1]}))});}
async function steer(turn,go){
 if(!phone){const want=new Set();if(turn>.05)want.add('a');if(turn<-.05)want.add('d');if(go)want.add('w');for(const k of [...held])if(!want.has(k)){await page.keyboard.up(k);held.delete(k);}for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}return;}
 const cx=85,cy=305,k=Math.max(-1,Math.min(1,-turn*1.6)),x=cx+k*46,y=cy-(go?44:0);if(!go&&Math.abs(turn)<.05){if(stick){touches.delete(1);stick=null;await touch('touchEnd');}return;}
 if(!stick){touches.set(1,[cx,cy]);await touch('touchStart');stick=true;}touches.set(1,[x,y]);await touch('touchMove');}
async function finger(at){touches.set(2,at);await touch('touchStart');touches.clear();stick=null;await touch('touchEnd');}
async function take(s,slot){if(s.held===slot)return;if(phone)await finger(s.slots[slot]);else await page.keyboard.press(String(slot+1));}
async function go(s){if(phone)await finger(s.button);else await page.keyboard.press('e');}
async function press(sel){const b=await page.$(sel);if(!b)return false;if(phone)await b.tap();else await b.click();return true;}
async function trot(){for(let i=0;i<6;i++){const g=(await read()).gait;if(g==='trot'||!g)return g;if(phone){const b=await page.$(['canter','gallop'].includes(g)?'#seGaitDown':'#seGaitUp');if(!b||!await b.isVisible())return g;await b.tap();}else await page.keyboard.press(['canter','gallop'].includes(g)?'[':']');await step(40);}return (await read()).gait;}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
async function until(what,test,ticks=400,ms=50){let s=await read();for(let i=0;i<ticks&&!test(s);i++){await page.waitForTimeout(20);s=await step(ms);}ok(test(s),what,test(s)?undefined:s);return s;}
/* The page is loaded again: the letters are still in their boxes, and a card says where the post stands. */
async function comeBack(){
 await steer(0,false);const was=(await read()).bag;await page.goto(ADDRESS,{waitUntil:'domcontentloaded',timeout:120000});await ready();touches.clear();stick=null;held.clear();
 let s=await read();assert.deepEqual(s.bag,was);ok(true,'after loading the page again every letter is still in its box');for(let i=0;i<20;i++)await step(50);
 for(let i=0;i<6&&(await read()).blocked;i++){await page.waitForTimeout(800);await press('#chSave');await page.waitForTimeout(800);await step(50);}
 for(let i=0;i<40&&!s.card;i++){await page.waitForTimeout(300);s=await step(100);}ok(/letters/i.test(s.card||''),'a card leads back to the post',{card:s.card});await shot('back');await press('#ldCard button.main');await page.waitForTimeout(400);s=await step(50);
 if(s.card){ok(/Take me there/i.test(s.card),'somebody far away may be taken there',{card:s.card});await press('#ldCard button:not(.main)');await page.waitForTimeout(1700);}for(let i=0;i<20;i++)s=await step(50);ok(s.on&&!!s.sign,'and the ride goes on',{sign:s.sign});await trot();return read();}
/* To a person or the bench: straight on, and round whatever stands in the way. */
async function rideTo(name,test){
 let s=await read(),slow=0,dodge=0,side=1,last=null;const t0=sim;for(let i=0;i<2600&&!test(s);i++){
  const d=Math.hypot(s.goal.x-s.x,s.goal.z-s.z),want=Math.atan2(s.goal.x-s.x,s.goal.z-s.z)+(dodge>0?side*1.25:0),turn=wrap(want-s.h);dodge--;await steer(turn,Math.abs(turn)<1.3&&(d>5||Math.abs(s.v)<1.5));s=await step(66);
  if(last&&Math.hypot(s.x-last.x,s.z-last.z)<.05)slow++;else slow=0;last={x:s.x,z:s.z};if(slow>14){slow=0;dodge=26;side=-side;}}
 await steer(0,false);if(!test(s))await shot('lost-'+name);ok(test(s),'the rider reaches '+name,test(s)?undefined:s);report.rounds.push({to:name,seconds:+(sim-t0).toFixed(1)});return read();}
async function rideRound(k){
 let s=await read(),start=sim,wrong=k!==0,back=k!==1,stuck=0,close=0,last=null,photos=0,speeds=[];const id=s.round,first=s.count;console.log('RIDE '+id);
 for(let i=0;i<9000&&s.round===id&&s.step==='boxes';i++){
  if(!back&&s.count-first===3&&!s.flight){back=true;const t0=sim;s=await comeBack();start+=sim-t0;last=null;continue;}
  if(s.near?.box&&!s.blocked&&!s.flight){
   if(!wrong){wrong=true;const other=(s.near.slot+1)%5,before=s.count;await take(s,other);s=await step(30);await shot('wrong-1');if(s.near){await go(s);s=await step(60);}s=await until('a wrong letter comes back',q=>/hands|wants|not|box/i.test(q.note||'')&&!q.flight,60);ok(s.count===before&&s.miss===1,'and nothing is lost',{count:s.count,miss:s.miss});await shot('wrong-2');continue;}
   const want=s.near.slot;await take(s,want);s=await read();if(!s.near)continue;ok2(s.held===want,'letter '+(want+1)+' can be taken',s);speeds.push(+Math.abs(s.v).toFixed(1));const before=s.count,key=s.near.box;await go(s);s=await step(50);if(s.count!==before+1){report.trouble=(report.trouble||0)+1;if(report.trouble>12)throw Error('the button does nothing '+JSON.stringify(s));continue;}
   if(photos++<2){await step(200);await shot(`${k+1}-${id}-${key}`);s=await read();}continue;}
  /* looks ahead along the lane; whoever has cut a corner and stands at a wall goes back to the lane and follows it closely */
  if(stuck>16&&close<=0){close=150;stuck=0;}close--;const t=s.goal,line=await page.evaluate(([x,z,most])=>{const F=__features.letterDay.feast,q=F.rounds.find(q=>q.id===F.now().round?.id);if(!q)return null;const L=q.line,P=__features.horse.player.pos;let a=0,b=0,da=1e9,db=1e9;L.forEach((p,j)=>{const d=Math.hypot(p[0]-P.x,p[1]-P.z),e=Math.hypot(p[0]-x,p[1]-z);if(d<da){da=d;a=j;}if(e<db){db=e;b=j;}});const far=da>7,j=far?a:Math.max(0,Math.min(L.length-1,a+Math.sign(b-a)*Math.min(most,Math.max(most?1:0,Math.abs(b-a)))));return L[j];},[t.px,t.pz,close>110?0:close>0?2:5]);if(!line)break;
  const turn=wrap(Math.atan2(line[0]-s.x,line[1]-s.z)-s.h);await steer(turn,Math.abs(turn)<1.3||Math.abs(s.v)<.5);s=await step(66);
  if(last&&Math.hypot(s.x-last.x,s.z-last.z)<.03)stuck++;else stuck=0;last={x:s.x,z:s.z};if(stuck>140||sim-start>300){await steer(0,false);report.stuck={id,s};save();await shot('stuck');throw Error('stuck on '+id+' '+JSON.stringify(s));}}
 await steer(0,false);s=await read();report.rounds.push({id,seconds:+(sim-start).toFixed(1),speeds});save();ok(s.done.includes(id),'all the letters of '+id+' are in their boxes',{seconds:+(sim-start).toFixed(0)});
 s=await until('a card tells about the last letter',q=>!!q.card,80);await shot(`${k+1}-${id}-card`);await press('#ldCard button.main');await step(50);return id;}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[QA.ANGLE,'--ignore-gpu-blocklist','--mute-audio']});
 const ctx=await browser.newContext({...(phone?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1600,height:900}}),serviceWorkers:'block'});page=await ctx.newPage();cdp=await ctx.newCDPSession(page);
 page.on('pageerror',e=>{report.errors.push(e.message);console.log('ERROR '+e.message);});page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))report.errors.push(m.text().slice(0,300));});
 await page.goto(ADDRESS+'&adopt=bay-sporthorse',{waitUntil:'domcontentloaded',timeout:120000});await ready();
 await page.evaluate(()=>{const F=__features.letterDay.feast,L=F.rounds[0].line,P=__features.horse.player;P.pos.set(L[0][0],0,L[0][1]);P.heading=Math.atan2(L[4][0]-L[0][0],L[4][1]-L[0][1]);P.speed=0;});for(let i=0;i<30;i++)await step(50);
 let s=await read();for(let i=0;i<40&&!s.card;i++){await page.waitForTimeout(300);s=await step(100);}ok(/Letter Day/.test(s.card||''),'a card greets the rider',{card:s.card});ok(!s.blocked,'and does not stop the game');await shot('0-hint');await press('#ldCard button.main');await page.waitForTimeout(900);await shot('0-page');
 ok(await press('[data-fx="letters:go"]'),'the page has a button to ride out');for(let i=0;i<20;i++)s=await step(50);ok(s.on&&!s.blocked&&!!s.sign&&s.bagOn,'the bag is open and a sign shows the way',{sign:s.sign});
 ok(await page.evaluate(()=>__features.save.fresh().accInv?.bq_bags_post===true&&__features.horse.ridden().acc?.bags==='bq_bags_post'),'the red bag hangs on the saddle');report.gait=await trot();
 for(let k=0;k<limit;k++){
  await rideRound(k);s=await read();ok(s.step==='hand','one letter goes by hand');const far=Math.hypot(s.goal.x-s.x,s.goal.z-s.z);
  s=await rideTo(['Ada','Otto','Ilse','Grandpa Wren'][k],q=>!!q.near?.hand&&!!q.button);await shot(`${k+1}-hand`);await go(s);await page.waitForTimeout(300);s=await step(50);ok(!!s.paper,'the letter is opened',{paper:s.paper});await shot(`${k+1}-paper`);
  if(k<3){await press('#ldPaper button.main');await page.waitForTimeout(200);s=await step(50);ok(!s.paper&&!!s.card&&s.hand.length===k+1,'then a card tells of the next road',{card:s.card});if(k===0)ok(/red post bag/i.test(s.card),'and Ada gives the bag');if(k+1<limit){const carry=/Take me there/i.test(s.card);await press(carry?'#ldCard button:not(.main)':'#ldCard button.main');await page.waitForTimeout(1700);for(let i=0;i<10;i++)await step(50);await trot();}report.rounds.push({after:k,far:+far.toFixed(0)});}
  else{const lines=await page.$$('#ldPaper .ldLines button');ok(lines.length===4,'four lines to choose from');if(phone)await lines[1].tap();else await lines[1].click();await page.waitForTimeout(200);s=await step(50);ok(/lake/i.test(s.paper||'')&&s.step==='bench','Grandpa Wren asks for one thing more',{paper:s.paper});await shot('4-wren');await press('#ldPaper button.main');await step(50);
   s=await rideTo('the bench',q=>!!q.near?.bench&&!!q.button);await shot('5-bench');await go(s);s=await step(50);ok(s.film&&s.bench>0,'the letter is laid on the bench');for(let i=0;i<150&&!s.card;i++){s=await step(66);if([15,35,60,90].includes(i))await shot('5-film-'+i);}ok(/another letter/i.test(s.card||''),'and another one lies there');await press('#ldCard button.main');await page.waitForTimeout(200);s=await step(50);ok(/Come and have soup/i.test(s.paper||''),'a letter for the rider',{paper:s.paper});await shot('5-for-you');
   await press('#ldPaper button.main');await page.waitForTimeout(200);s=await step(50);ok(!s.film&&s.step==='done'&&/letterbox/i.test(s.card||''),'the feast ends with a letterbox of one\u2019s own',{card:s.card});ok(!s.ribbon,'the ribbon is only for a round without a wrong letter');
   await press('#ldCard button:not(.main)');await page.waitForTimeout(200);ok(/1 \/ 29/.test((await read()).paper||''),'all the letters can be read again');await press('#ldPaper [data-t="1"]');ok(/2 \/ 29/.test((await read()).paper||''),'page by page');if(!phone){await page.keyboard.press('Escape');ok(!(await read()).paper,'Escape puts them away');}else await press('#ldPaper button.main');
   await page.evaluate(()=>__features.letterDay.gifts.refresh());for(let i=0;i<120&&!await page.evaluate(()=>!!__features.letterDay.gifts.box);i++){await page.waitForTimeout(100);await step(30);}
   await page.evaluate(()=>{const b=__features.letterDay.gifts.box.at,P=__features.horse.player;P.pos.set(b.x-2.3,0,b.z-.6);P.heading=.4;P.speed=0;});for(let i=0;i<20;i++)s=await step(50);const prompt=await page.evaluate(()=>document.getElementById('ctx')?.textContent||'');ok(/letterbox/i.test(prompt),'the letterbox by the gate can be opened',{prompt});await shot('6-home');const apples=s.apples;
   if(phone)await press('#ctx');else await page.keyboard.press('e');await page.waitForTimeout(700);s=await step(50);ok(s.apples===apples+1&&!!s.day,'one apple a day',{was:apples,is:s.apples});await shot('6-note');const papers=await page.$$('#ldPaper.on button.main');if(papers.length){if(phone)await papers[0].tap();else await papers[0].click();}await page.waitForTimeout(200);for(let i=0;i<30;i++)await step(50);
   await page.evaluate(()=>__features.letterDay.gifts.box.thing.use());await page.waitForTimeout(300);s=await step(50);ok(s.apples===apples+1,'and only one');
   await page.evaluate(()=>__features.letterDay.openPanel());await page.waitForTimeout(700);await shot('6-page');ok(await press('[data-fx="letters:again"]'),'the feast can be ridden again');await page.waitForTimeout(1200);for(let i=0;i<10;i++)s=await step(50);ok(s.step==='boxes'&&s.round==='home'&&s.count===0&&s.gifts.length===2,'from the first box on, and the gifts stay',{round:s.round,count:s.count,gifts:s.gifts});}}
 report.errors=[...new Set(report.errors)];save();console.log(JSON.stringify(report.rounds));console.log('errors',report.errors);ok(!report.errors.length,'no errors on the page');console.log(report.checks.length+' checks passed');clearTimeout(guard);await browser.close();
})().catch(async e=>{console.log('FAIL '+e.message.slice(0,1500));report.fail=e.message;save();try{await shot('fail');}catch(x){}clearTimeout(guard);await browser?.close();process.exit(1);});
