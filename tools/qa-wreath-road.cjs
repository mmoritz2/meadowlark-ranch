/* Rides the whole winter feast as a player does: real key presses on the computer
   (QA_SIZE=desktop, the default) or real thumbs on a phone of 844x390 (QA_SIZE=phone).
   One placement at the beginning; after that the horse is only ridden. In the middle of the
   second road the rider stops for the night, by the sign and by the page, and the day goes on;
   the page is loaded again there, after the second road, and before the herd comes home:
   every light must still be there, and a card must lead back to the road.
   QA_STRETCHES=2 rides only so many stretches; QA_RELOAD_AFTER=2 says after which to reload.
   QA_PORT or QA_URL, QA_OUT as in the other scripts. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const phone=process.env.QA_SIZE==='phone',out=process.env.QA_OUT||'/private/tmp/meadowlark-wreath-road-'+(phone?'phone':'desktop'),limit=+(process.env.QA_STRETCHES||5),reloadAfter=+(process.env.QA_RELOAD_AFTER||2);
fs.mkdirSync(out,{recursive:true});const report={size:phone?'844x390 touch':'1600x900 keys',checks:[],stretches:[],errors:[]};
const ok=(v,label,detail)=>{assert.ok(v,label+(detail===undefined?'':' '+JSON.stringify(detail)));report.checks.push(label);console.log('PASS '+label);};
let page,browser,sim=0;const held=new Set();
const guard=setTimeout(()=>{console.log('TIMEOUT');save();browser?.close().finally(()=>process.exit(3));},+(process.env.QA_LIMIT||2400)*1000);
const save=()=>fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,1));
async function shot(name){await page.evaluate(()=>advanceTime(16));await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88});console.log('photo '+name);}
async function ready(){await page.waitForFunction(()=>{const G=window.__features,R=G?.horse?.RIG?.();return G?.wreathRoad?.feast?.sledge&&!document.getElementById('load')&&R?.ready&&!R.loadingBreed;},null,{timeout:480000});
 await page.evaluate(()=>{window.__fast=ms=>{const G=__features,r=G.renderer.render;G.renderer.render=function(s,c,...a){if(c!==G.camera)return r.call(this,s,c,...a);};try{advanceTime(ms);}finally{G.renderer.render=r;}};
  window.__read=()=>{const G=__features,F=G.wreathRoad.feast,P=G.horse.player,q=F.now();let next=null;if(q){let best=1e9;q.posts.forEach((p,i)=>{if(Math.floor((F.rec.lit[q.id]||0)/2**i)%2)return;const d=Math.hypot(p[0]-P.pos.x,p[1]-P.pos.z)+i*6;if(d<best){best=d;next={i,x:p[3],z:p[4],px:p[0],pz:p[1]};}});}
   return {x:P.pos.x,z:P.pos.z,h:P.heading,v:P.speed,q:q?.id||null,n:q?q.posts.length:0,lit:JSON.parse(JSON.stringify(F.rec.lit)),done:Object.keys(F.rec.done),near:F.near?F.near.i:null,next,on:F.ride.on,film:!!F.film?.running,card:document.getElementById('wrCard').classList.contains('on')?document.getElementById('wrCard').innerText:null,button:(()=>{const b=document.getElementById('wrHang').getBoundingClientRect();return b.width?[b.x+b.width/2,b.y+b.height/2,b.width,b.height]:null;})(),gait:G.riding?.state?.().selected,blocked:!!G.input?.blocked?.(),day:G.time.dayT(),riding:document.body.classList.contains('wr-ride'),
    ...Object.fromEntries([['goal','seGoal'],['sign','wrSign'],['stop','wrStop']].map(([k,id])=>[k,(()=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();return b.width>0&&getComputedStyle(e).display!=='none'?e.innerText.replace(/\n+/g,' / ')||'shown':null;})()]))};};});}
const read=()=>page.evaluate(()=>__read());const step=ms=>{sim+=ms/1000;return page.evaluate(ms=>{__fast(ms);return __read();},ms);};
/* ---- hands ---- */
let cdp,stick=null,touches=new Map();
async function touch(type){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...touches.entries()].map(([id,p])=>({id,x:p[0],y:p[1]}))});}
async function steer(turn,go){
 if(!phone){const want=new Set();if(turn>.05)want.add('a');if(turn<-.05)want.add('d');if(go)want.add('w');for(const k of held)if(!want.has(k)){await page.keyboard.up(k);held.delete(k);}for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}return;}
 const cx=85,cy=305,k=Math.max(-1,Math.min(1,-turn*1.6)),x=cx+k*46,y=cy-(go?44:0);if(!go&&Math.abs(turn)<.05){if(stick){touches.delete(1);stick=null;await touch('touchEnd');}return;}
 if(!stick){touches.set(1,[cx,cy]);await touch('touchStart');stick=true;}touches.set(1,[x,y]);await touch('touchMove');
}
async function pressHang(s){if(!phone){await page.keyboard.press('e');return;}touches.set(2,[s.button[0],s.button[1]]);await touch('touchStart');touches.clear();stick=null;await touch('touchEnd');}   // pressed while the other thumb steers, then both are lifted
async function trot(){for(let i=0;i<6;i++){const g=(await read()).gait;if(g==='trot'||!g)return g;if(phone){const b=await page.$(['canter','gallop'].includes(g)?'#seGaitDown':'#seGaitUp');if(!b)return g;await b.tap();}else await page.keyboard.press(['canter','gallop'].includes(g)?'[':']');await step(40);}return (await read()).gait;}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
async function press(sel){const b=await page.$(sel);if(!b)return false;if(phone)await b.tap();else await b.click();return true;}
/* The page is loaded again: the lights are still there, and a card says where the road stands. */
async function comeBack(label,words){
 await steer(0,false);const was=(await read()).lit;await page.goto(QA.BASE+'/ranch3d.html?qa&feast=on',{waitUntil:'domcontentloaded',timeout:120000});await ready();touches.clear();stick=null;held.clear();
 let s=await read();const whole=n=>n>0&&(n&(n+1))===0;/* the strewn trees stand elsewhere after a start, so a finished stretch may have one post more or less: it only has to be lit from end to end */for(const k of Object.keys(was))if(s.lit[k]!==was[k]&&!(s.done.includes(k)&&whole(s.lit[k])&&whole(was[k])))assert.deepEqual(s.lit,was);ok(true,label+': after loading the page again every light is still there',was);for(let i=0;i<20;i++)await step(50);
 // this save skipped the game's own first page (who are you?), so it asks now: answered as a player does
 for(let i=0;i<6&&(await read()).blocked;i++){await page.waitForTimeout(800);await press('#chSave');await page.waitForTimeout(800);await step(50);}
 s=await read();ok(!s.blocked,label+': the rider can ride on',{blocked:s.blocked});const t0=sim;for(let i=0;i<400&&!s.card;i++)s=await step(100);
 ok(words.test(s.card||''),label+': a card leads back to the road',{card:s.card,seconds:+(sim-t0).toFixed(1)});await shot('back-'+label);return s;
}
/* Three lights hang, and it is bedtime. */
async function leaveHalfway(){
 await steer(0,false);let s;for(let i=0;i<12;i++)s=await step(50);ok(s.on&&s.stop&&s.sign,'the sign of the ride has a stop button',{sign:s.sign});await shot('half-ride');
 await press('#wrStop');for(let i=0;i<4;i++)s=await step(50);ok(!s.on&&!s.sign&&!s.riding,'the round button ends the ride');if(report.goalBefore)ok(!!s.goal,'the other goals are back',{goal:s.goal});await shot('half-stopped');
 const day=s.day;for(let i=0;i<300;i++)s=await step(100);const went=((s.day-day)%1+1)%1;ok(went>.05&&went<.2,'the day goes on after stopping',{from:+day.toFixed(3),to:+s.day.toFixed(3)});
 await page.evaluate(()=>__features.wreathRoad.openPanel());await page.waitForTimeout(500);ok(!await page.$('[data-fx="wreath:stop"]')&&await press('[data-fx="wreath:ride"]'),'the page takes the rider out again');await page.waitForTimeout(1700);for(let i=0;i<20;i++)s=await step(50);ok(s.on&&!!s.sign,'and the sign is back',{sign:s.sign});
 await page.evaluate(()=>__features.wreathRoad.openPanel());await page.waitForTimeout(500);await shot('half-page');ok(await press('[data-fx="wreath:stop"]'),'in the middle of a ride the page can stop it too');for(let i=0;i<10;i++)s=await step(50);ok(!s.on&&!s.blocked&&!s.sign,'and it does');
 s=await comeBack('half',/lights are waiting[\s\S]*3 of 12/);await press('#wrCard button.main');await page.waitForTimeout(1700);for(let i=0;i<20;i++)s=await step(50);ok(s.on&&!!s.sign,'Ride on brings the rider back to the road',{sign:s.sign,x:+s.x.toFixed(0),z:+s.z.toFixed(0)});await trot();return read();
}
async function rideStretch(k){
 let s=await read(),left=k!==1,start=sim;const id=s.q,trail=[];let stuck=0,last=null,photos=0,pressed=0,speeds=[];console.log('RIDE '+id);
 for(let i=0;i<9000;i++){
  if(s.q!==id)break;if(!left&&pressed===3){left=true;const t0=sim;s=await leaveHalfway();start+=sim-t0;last=null;continue;}const t=s.next;
  if(s.near!==null&&!s.blocked){const before=Object.values(s.lit).reduce((a,b)=>a+b,0);await pressHang(s);pressed++;speeds.push(+Math.abs(s.v).toFixed(1));s=await step(50);if(Object.values(s.lit).reduce((a,b)=>a+b,0)===before&&pressed>40)throw Error('the button does nothing '+JSON.stringify(s));if(photos<2&&(pressed===2||pressed===5)){await step(500);await shot(`${k+1}-${id}-hang${pressed}`);photos++;s=await read();}continue;}
  // aim a little past the post along the road, as a rider looks ahead
  const line=await page.evaluate(([x,z,i])=>{const F=__features.wreathRoad.feast,q=F.now(),L=q.line,P=__features.horse.player.pos;let a=0,b=0,da=1e9,db=1e9;L.forEach((p,j)=>{const d=Math.hypot(p[0]-P.x,p[1]-P.z),e=Math.hypot(p[0]-x,p[1]-z);if(d<da){da=d;a=j;}if(e<db){db=e;b=j;}});const far=da>7,j=far?a:Math.max(0,Math.min(L.length-1,a+Math.sign(b-a)*Math.min(5,Math.max(1,Math.abs(b-a)))));return {p:L[j],off:da};},[t.x,t.z,t.i]);
  const turn=wrap(Math.atan2(line.p[0]-s.x,line.p[1]-s.z)-s.h);await steer(turn,Math.abs(turn)<1.3||Math.abs(s.v)<.5);s=await step(66);
  if(sim-start>240){await steer(0,false);report.stuck={id,s,trail:trail.slice(-40)};save();await shot('lost');throw Error('four minutes on '+id+' and not done '+JSON.stringify(s));}
  if(i%20===0)trail.push([+s.x.toFixed(1),+s.z.toFixed(1),+s.v.toFixed(1)]);
  if(last&&Math.hypot(s.x-last.x,s.z-last.z)<.03)stuck++;else stuck=0;last={x:s.x,z:s.z};if(stuck>140){await steer(0,false);report.stuck={id,s,trail:trail.slice(-12)};save();await shot('stuck');throw Error('stuck on '+id+' '+JSON.stringify(s));}
 }
 await steer(0,false);s=await read();report.stretches.push({id,seconds:+(sim-start).toFixed(1),pressed,speeds,day:+s.day.toFixed(3)});save();ok(s.done.includes(id),id+' is lit from end to end',{pressed,seconds:+(sim-start).toFixed(0)});return id;
}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[QA.ANGLE,'--ignore-gpu-blocklist','--mute-audio']});
 const ctx=await browser.newContext({...(phone?{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1600,height:900}}),serviceWorkers:'block'});page=await ctx.newPage();cdp=await ctx.newCDPSession(page);
 page.on('pageerror',e=>{report.errors.push(e.message);console.log('ERROR '+e.message);});page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))report.errors.push(m.text().slice(0,300));});
 await page.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay-sporthorse&feast=on',{waitUntil:'domcontentloaded',timeout:120000});await ready();
 await page.evaluate(()=>{const F=__features.wreathRoad.feast,q=F.stretches[0],p=q.line[0],a=q.line[4],P=__features.horse.player;P.pos.set(p[0],0,p[1]);P.heading=Math.atan2(a[0]-p[0],a[1]-p[1]);P.speed=0;});for(let i=0;i<30;i++)await step(50);
 // the first hint comes by itself and does not stop the game
 let s=await read();for(let i=0;i<300&&!s.card;i++)s=await step(100);report.hint=s.card;ok(!s.blocked,'the first hint does not block the ride',{card:s.card});if(s.card){await shot('0-hint');const b=await page.$('#wrCard button:not(.main)');if(phone)await b.tap();else await b.click();await step(60);}
 // the sledge and its page
 report.goalBefore=(await read()).goal;await page.evaluate(()=>__features.wreathRoad.openPanel());await page.waitForTimeout(600);await shot('0-page');const go=await page.$('[data-fx="wreath:ride"]');ok(!!go,'the page of the feast has a button to ride out');if(phone)await go.tap();else await go.click();for(let i=0;i<20;i++)s=await step(50);ok(s.on&&!s.blocked,'riding out closes the page and starts the evening',{on:s.on,blocked:s.blocked});
 report.gait=await trot();for(let i=0;i<60;i++)s=await step(66);await shot('0-evening');
 for(let k=0;k<limit;k++){
  await rideStretch(k);for(let i=0;i<30;i++)await step(50);for(let i=0;i<30&&!(s=await read()).card;i++){await page.waitForTimeout(200);await step(50);}ok(!!s.card,'a card says that the stretch shines',{card:s.card});await shot(`${k+1}-card`);
  if(k+1===reloadAfter){s=await comeBack('between',/lights are waiting[\s\S]*still dark/);await press('#wrCard button.main');await page.waitForTimeout(1700);await page.evaluate(()=>{const F=__features.wreathRoad.feast,b=F.stretches[1];const p=b.line[b.line.length-1],P=__features.horse.player;P.pos.set(p[0],0,p[1]);F.startRide();F.carry(F.now());});await page.waitForTimeout(1500);for(let i=0;i<20;i++)await step(50);await trot();}
  else if(k+1<limit){const b=await page.$$('#wrCard button');const far=/next road/.test(s.card);const pick=b[far?1:0];if(phone)await pick.tap();else await pick.click();await page.waitForTimeout(1600);for(let i=0;i<10;i++)await step(50);}
 }
 if(limit===5){await press('#wrCard button:not(.main)');for(let i=0;i<4;i++)s=await step(50);ok(!s.on,'the herd can wait until tomorrow');
  s=await comeBack('herd',/lights are waiting[\s\S]*wild herd/);await press('#wrCard button.main');
  for(let i=0;i<400;i++){await page.waitForTimeout(100);s=await step(33);if(s.film&&await page.evaluate(()=>document.body.classList.contains('wr-film')))break;}ok(s.film,'the herd sets out');
  const F0=sim;let least=9;const gaps=async()=>page.evaluate(async()=>{const {bodyGap}=await import('./assets/wreath-road/herd.mjs?v=wreath-road-4');const H=__features.wreathRoad.feast.film.herd.horses,P=__features.horse.player;let g=9,r=9;for(const a of H){r=Math.min(r,bodyGap(a,{x:P.pos.x,z:P.pos.z,heading:P.heading,scale:1}));for(const b of H)if(b.i>a.i)g=Math.min(g,bodyGap(a,b));}return [g,r];});
  let person=9;for(let i=0;i<900;i++){s=await step(66);const t=sim-F0;if(i%5===0){const [g,r]=await gaps();least=Math.min(least,g);person=Math.min(person,r);}for(const [at,n] of [[4,'a'],[9,'b'],[12,'c'],[21,'d'],[34,'e'],[42,'f'],[56,'g']])if(t>=at&&t-.066<at)await shot('6-herd-'+n);if(t>58)break;}
  report.herd={least:+least.toFixed(2),rider:+person.toFixed(2)};ok(least>.1,'no horse of the herd touches another',report.herd);ok(person>.1,'no horse steps into the rider',report.herd);ok(!s.film,'afterwards the rider is free');const g=await page.evaluate(()=>({...__features.wreathRoad.feast.rec.gifts}));ok(g.wreath&&g.lantern&&g.bell,'all three gifts are there',g);}
 report.errors=[...new Set(report.errors)];save();console.log(JSON.stringify(report.stretches));console.log('errors',report.errors);console.log(report.checks.length+' checks passed');clearTimeout(guard);await browser.close();
})().catch(async e=>{console.log('FAIL '+e.message.slice(0,1500));report.fail=e.message;save();try{await shot('fail');}catch(x){}clearTimeout(guard);await browser?.close();process.exit(1);});
