/* The six flights above the clouds, flown in the real game with keys: the ring on the High Meadow, the page, up from the valley, every ring,
   the spray of the clouds, the long evening, the herd, the gift for all six, stopping up there, and the page on two telephones. */
const fs=require('node:fs'),path=require('node:path'),QA=require('./qa-platform.cjs');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-sky-flights');fs.mkdirSync(out,{recursive:true});
const HELP=()=>{const G=__features,P=G.horse.player,I=G.skyIsles;
 window.__run=async(sec,step=.05)=>{for(let t=0;t<sec-1e-6;t+=step)advanceTime(step*1000);await new Promise(f=>setTimeout(f,0));};
 window.__put=(x,z,h=0)=>{P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;P.flying=false;P.flyAlt=0;G.followCam?.reset?.();};
 window.__fresh=()=>{G.save.sync(s=>{s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);s.builderBonus=999;for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;});G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';G.time.setDay(.42);G.weather?.hold?.('clear',9999);};
 window.__see=async(f,n=200)=>{for(let i=0;i<n;i++){if(f())return true;await __run(.12);await new Promise(r=>setTimeout(r,110));}return false;};
 window.__ride=async(breed,o={})=>{let id;G.save.sync(s=>{const h=G.horse.grantHorse(s,breed,{name:'Test '+breed,src:'qa',noName:true,silent:true});Object.assign(h,o);id=h.id;});G.horse.reloadHorses();const i=G.save.fresh().horses.findIndex(h=>h.id===id),sel=document.getElementById('horseSel');sel.value=String(i);sel.onchange();return __see(()=>G.horse.ridden()?.id===id&&G.horse.RIG()?.ready);};
 window.__here=()=>{const s=I.sky?.state;return {on:I.on,isle:s?.isle?.I.id||null,abs:s&&+s.abs.toFixed(1),x:+(P.pos.x+2800).toFixed(1),z:+(P.pos.z-2800).toFixed(1),fly:!!P.flying};};
 window.__sum=()=>G.scene.children.filter(o=>o.visible&&!/Warm wind|Air art|Sky|Cirrus|cloud/i.test(o.name||'')).map(o=>o.uuid);
 const down={},key=(code,on)=>{if(!!down[code]===!!on)return;down[code]=on;dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code,bubbles:true}));};
 window.__hands=q=>{key('KeyA',q.turn>0);key('KeyD',q.turn<0);key('Space',!!q.beat);key('ShiftLeft',!q.beat&&(!!q.dive||!!q.down));key('KeyS',!!q.back);};
 /* flies like a player with keys: sees everything a fifth of a second late. Stops at ring n, or when the flight is over. */
 window.__fly=async(n=99,limit=240)=>{const {decide}=await import('/tools/air-school/pilot.mjs'),A=G.airSchool,q=[];let low=99,foam=0,k=0,t=0;const near=window.__near=n===99&&window.__near||[];
  for(;t<limit;t+=1/30){const F=A.flights,f=F?.flight,v=F?.view();if(!v||!A.active())break;if(v.phase==='air'&&v.ring>=n)break;
   if(f.phase==='ready')__hands({beat:true});else if(f.phase==='air'){const to=v.next,L=f.land,_=to&&(near[to.i??v.ring]=Math.min(near[to.i??v.ring]??99,Math.hypot(to.x-P.pos.x,to.z-P.pos.z,to.y-1.2-f.air.y))),gy=f.air.ground,aim=to?{x:to.x,y:to.y-1.2,z:to.z}:{x:L.x,z:L.z,y:G.world.groundH(L.x,L.z),land:true,r:L.r};
    q.push(decide({x:P.pos.x,z:P.pos.z,y:f.air.y,heading:P.heading,ground:gy,aim,kind:'fly',speed:P.speed,vy:f.air.vy},{keys:true}));const c=q.length>6?q.shift():q[0];__hands({...c,beat:c.beat||f.air.time<.8});if(f.air.time>3)low=Math.min(low,I.sky.state.abs);if(I.sky.foam?.mesh.visible)foam++;}
   else __hands({});
   const h0=f.phase==='air'&&I.on?I.sky.state.abs:null;advanceTime(1000/30);if(h0!=null&&A.active()&&A.flights.flight?.phase==='air')window.__hop=Math.max(window.__hop||0,Math.abs(I.sky.state.abs-h0));if(++k%6===0)await new Promise(r=>setTimeout(r,0));}
  if(n===99||!A.active())__hands({});const v=A.flights?.view();return {t:+t.toFixed(0),low:+low.toFixed(1),foam,ring:v?.ring,rings:v?.rings,phase:v?.phase,score:v?.score,hop:+(window.__hop||0).toFixed(2),near:near.map(d=>+(d??-1).toFixed(1)),missed:A.flights?.flight?.run?.rings.filter(r=>r.past&&!r.hit).map(r=>r.i)};};
 window.__said=[];new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>__said.push(n.textContent)))).observe(document.getElementById('toasts'),{childList:true});};
(async()=>{
 const b=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']}),bad=[],errors=[];let n=0,v;
 const check=(name,ok,seen)=>{n++;console.log((ok?'ok   ':'FAIL ')+name+(ok?'':'   '+JSON.stringify(seen)));if(!ok)bad.push(name);};
 const open=async(o={},extra='')=>{const c=await b.newContext({viewport:{width:1280,height:800},...o}),p=await c.newPage();p.on('pageerror',e=>errors.push(String(e).slice(0,240)));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load resource|AudioContext/.test(m.text()))errors.push(m.text().slice(0,240));});
  await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&season=sun&emoji=0&feast=off'+extra,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.__features?.skyIsles&&!document.getElementById('load'),null,{timeout:180000,polling:500});await p.waitForFunction(()=>__features.horse.RIG()?.ready,null,{timeout:120000,polling:500});await p.evaluate(HELP);await p.evaluate(()=>__fresh());return p;};
 const shot=(p,name)=>p.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:88}),ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
 try{
  const p=await open();
  v=await p.evaluate(async()=>{const G=__features;const got=await __ride('swallow',{wings:true});await G.airSchool.ready();const no=G.airSchool.why('skymeadow'),flew=G.airSchool.start('skymeadow');G.hidePanels();return {got,no,flew,n:G.airSchool.COURSES.length};});
  check('fourteen flights; the six above the clouds wait until a wind has carried you up',v.got&&v.n===14&&/warm wind/.test(v.no)&&v.flew===false,v);
  v=await p.evaluate(async()=>{const G=__features,I=G.skyIsles;await I.load();I.sky.put(54+3,null,137+2,-2);await __see(()=>/flights above/.test(document.getElementById('ctx')?.innerText||''),60);await __run(1);const label=document.getElementById('ctx')?.innerText||'';return {label,on:I.on};});
  await p.waitForTimeout(300);await shot(p,'1-ring');
  await p.evaluate(()=>__features.world.nearThing()?.use());await p.waitForFunction(()=>document.querySelector('#airSchoolPanel #asSky'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(900);await shot(p,'2-page');
  v={...v,...await p.evaluate(()=>{const q=document.getElementById('airSchoolPanel'),h=q?.querySelector('#asSky')?.getBoundingClientRect(),pics=[...q.querySelectorAll('img')].filter(i=>/\/sky/.test(i.src));return {top:h&&Math.round(h.top),pics:pics.length,drawn:pics.filter(i=>i.naturalWidth>100).length,open:getComputedStyle(q).display};})};
  check('a ring of light on the High Meadow opens the page at the flights above the clouds, each with its picture',/flights above the clouds/.test(v.label)&&v.on&&v.open!=='none'&&v.top>0&&v.top<420&&v.pics===6&&v.drawn===6,v);
  await p.evaluate(()=>{const G=__features;G.hidePanels();G.world.travelTo(0);});await p.evaluate(()=>__see(()=>!__features.skyIsles.on&&!__features.skyIsles.busy,100));
  const ids=['skymeadow','skyfoam','skystones','skytowers','skyevening','skyherd'].filter(k=>!ONLY.length||ONLY.includes(k));
  for(const id of ids){
   v=await p.evaluate(async id=>{const G=__features,I=G.skyIsles,A=G.airSchool,from=I.on;G.time.setDay(.42);G.hidePanels();const ok=A.start(id,'easy');const there=await __see(()=>A.active()&&I.on&&!I.busy,260);await __run(.5);return {ok,from,there,day:+G.time.dayT().toFixed(2),...__here()};},id);
   check(id+': one stands at the start, on an island',v.ok&&v.there&&v.isle&&!v.fly&&(id!=='skymeadow'||v.from===false),v);await shot(p,'3-'+id+'-start');
   const half=await p.evaluate(()=>__fly(3));await shot(p,'3-'+id+'-half');const day=await p.evaluate(()=>+__features.time.dayT().toFixed(2)),c0=await p.evaluate(()=>__features.save.fresh().coins),end=await p.evaluate(()=>__fly());await p.waitForTimeout(700);await shot(p,'3-'+id+'-end');
   const e=await p.evaluate(()=>{const G=__features;return {best:G.save.fresh().airSchool.best,coins:G.save.fresh().coins,card:document.querySelector('.air-card')?.innerText||'',...__here()};});
   check(id+': no jump in height from one picture to the next, over rims and roots too',end.hop>0&&end.hop<.5,end);await p.evaluate(()=>{window.__hop=0;});
   check(id+': every ring with keys, and down softly on the grass',end.score?.rings===end.score?.of&&end.score?.of>=7-(id==='skyherd'?7:0)&&e.best[id]?.feathers>=2&&!e.fly&&!!e.isle&&e.coins>c0,{half,end,e});
   if(id==='skyfoam')check('the hooves touch the clouds, and the clouds fly up',Math.min(half.low,end.low)<8&&half.foam+end.foam>60,{half,end});
   if(id==='skyevening')check('the long glide is flown in evening light',Math.abs(day-.812)<.05,{day});
   await p.evaluate(async()=>{const G=__features;G.airSchool.flights.close();await __run(1);});
  }
  if(!ONLY.length){
   v=await p.evaluate(async()=>{const G=__features,s=G.save.fresh();await __run(1);const own=!!s.boutique?.own?.bq_trail_cloud,a=G.quest.ACHS.find(q=>q.id==='cloudrings');const row=G.boutique.item('bq_trail_cloud');G.boutique.use('bq_trail_cloud',true);await __run(.5);const P=G.horse.player;for(let i=0;i<40;i++){P.speed=9;advanceTime(50);}return {own,row:row?.name,v:a?.v(G.save.fresh()),goal:a?.goal,wear:G.save.fresh().boutique.wear};});
   await shot(p,'4-trail');check('all six flown: the cloud trail is yours, and the mark counts six',v.own&&v.v===6&&v.goal===6&&JSON.stringify(v.wear).includes('bq_trail_cloud'),v);
   v=await p.evaluate(async()=>{const G=__features,I=G.skyIsles,A=G.airSchool;A.start('skyfoam','easy');await __see(()=>A.active()&&I.on&&!I.busy,260);const f=await __fly(2);__hands({});const y=I.sky.state.abs;A.stop();await __run(2);const mid=__here(),y2=I.sky.state.abs;__hands({dive:true});let k=0;for(;k<300&&I.on;k++){await __run(.1);if(k%4===0)await new Promise(r=>setTimeout(r,20));}__hands({});await __see(()=>!I.busy,60);await __run(1);return {f,y,y2,mid,down:!I.on,fly:!!G.horse.player.flying,active:A.active()};});
   check('stopped above the clouds one flies on, and a dive leads home',v.mid.on&&v.mid.fly&&Math.abs(v.y2-v.y)<4&&v.down&&!v.active,v);
  }
  await p.context().close();
  if(!ONLY.length)for(const [name,w,h] of [['quer',844,390],['hoch',390,844]]){const q=await open({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:2},'&small');await q.evaluate(()=>document.body.classList.add('touch'));
   v=await q.evaluate(async()=>{const G=__features,I=G.skyIsles;await __ride('swallow',{wings:true});await I.load();I.sky.put(54+3,null,137+2,-2);await __run(1);G.airSchool.open('sky');await new Promise(r=>setTimeout(r,1500));const P=document.getElementById('airSchoolPanel'),b=[...P.querySelectorAll('button')].filter(e=>e.offsetParent),r=P.getBoundingClientRect(),head=P.querySelector('#asSky').getBoundingClientRect();return {in:r.left>=-1&&r.right<=innerWidth+1,side:P.scrollWidth-P.clientWidth,least:Math.min(...b.map(e=>e.getBoundingClientRect().height)),top:Math.round(head.top)};});
   await shot(q,'5-'+name);
   const f=await q.evaluate(async()=>{const G=__features,I=G.skyIsles,A=G.airSchool;G.hidePanels();A.start('skyfoam','easy');await __see(()=>A.active()&&I.on&&!I.busy,260);return __fly(4);});await shot(q,'6-'+name);
   check('telephone '+name+': the page fits, the buttons suit a thumb, and the flight goes',v.in&&v.side<2&&v.least>=40&&v.top>0&&v.top<h&&f.ring>=4,{v,f});await q.context().close();}
 }catch(e){bad.push('stopped');console.log('STOPPED '+(e.stack||e));}
 check('no errors',!errors.length,errors.slice(0,4));console.log(n-bad.length+' of '+n+' good, errors '+errors.length);await b.close();process.exit(bad.length?1:0);
})();
