/* Ribbon Falls in the running game: the rock comes by itself, a horse gets through behind the water and not through a wall, the view stays in
   the open, the water is heard, the rainbow stands opposite the sun, and nothing grows where stone lies. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-ribbon');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,900)));};
const HELP=()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);for(const r of G.tables.REGIONS)(s.unlocked=s.unlocked||{})[r.id]=1;});
  G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);G.weather?.go?.('clear',900);
  window.__run=(sec,step=33)=>{for(let i=0;i<sec*1000/step;i++)advanceTime(step);};
  window.__put=(x,z,h=0)=>{const P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();for(let i=0;i<14;i++)advanceTime(33);};};
async function open(extra=''){const c=await browser.newContext({viewport:{width:1180,height:738},serviceWorkers:'block'}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&season=sun&emoji=0&feast=off'+extra,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.__features?.waterPkg?.ribbonFalls&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});return p;}
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--autoplay-policy=no-user-gesture-required','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 const p=await open();let v,w;
 v=await p.waitForFunction(()=>__features.waterPkg.ribbonFalls.built,null,{timeout:90000}).then(()=>true,()=>false);check(v,'the rock and the water come by themselves after the start');
 await p.evaluate(HELP);
 /* ---- riding through ---- */
 v=await p.evaluate(async()=>{const G=__features,P=G.horse.player,F=G.waterPkg.ribbonFalls,{WAY,AT}=await import('./assets/ribbon-falls/plan.mjs?v=1'),T=G.THREE,ray=new T.Raycaster(),out=[];
  for(const back of[false,true]){let L=[[-19,-6.5],...WAY,[20,-8.4]].map(q=>[q[0]+AT.x,q[1]+AT.z]);if(back)L=L.reverse();__put(...L[0],Math.atan2(L[1][0]-L[0][0],L[1][1]-L[0][1]));let k=1,own=0,n=0,hid=0,low=9,high=0,behind=0,t=0;
   for(;t<1500&&k<L.length;t++){const [x,z]=L[k],dx=x-P.pos.x,dz=z-P.pos.z;if(Math.hypot(dx,dz)<1.1){k++;continue;}P.heading=Math.atan2(dx,dz);P.speed=3;advanceTime(33);if(F.built.behind)behind++;
    if(F.view.on&&t%6===0){n++;const c=G.camera.position,h=c.y-G.world.groundH(c.x,c.z);low=Math.min(low,h);high=Math.max(high,h);const to=new T.Vector3(P.pos.x,G.world.groundH(P.pos.x,P.pos.z)+1.9,P.pos.z).sub(c),l=to.length();ray.set(c.clone(),to.normalize());ray.far=l-.3;const g=new T.Mesh(F.built.walls.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));g.matrixWorld.copy(F.built.walls.matrixWorld);const hit=[];T.Mesh.prototype.raycast.call(g,ray,hit);if(hit.length)hid++;own++;}}
   out.push({through:k===L.length,t,views:n,hid,low:+low.toFixed(2),high:+high.toFixed(2),behind});}
  return out;});
 check(v.every(q=>q.through),'a horse walks through behind the water, both ways',v);check(v.every(q=>q.views>10&&q.hid<=q.views*.15&&q.low>1.1&&q.high<3.3),'with a view of its own that never looks through a wall',v);check(v.every(q=>q.behind>40),'and the game knows when somebody is behind the water',v);
 v=await p.evaluate(()=>{const G=__features,P=G.horse.player,r=[];for(const [x,z,h]of[[342-13,66-1.4,Math.PI/2],[342+.5,66-13,0],[342-9,66+8,2.2]]){__put(x,z,h);let deep=0;for(let i=0;i<120;i++){P.heading=h;P.speed=4;advanceTime(33);}r.push([+(P.pos.x-342).toFixed(1),+(P.pos.z-66).toFixed(1)]);}return r;});
 check(v[0][0]<-3&&v[1][1]<-6.2&&Math.abs(v[2][0]+2)>1,'but not through a wall',v);
 /* ---- what stands there ---- */
 v=await p.evaluate(async()=>{const G=__features,W=G.world,o=G.hobsRound.chests.find(c=>c.c.id==='falls');await G.hobsRound.load();await G.hobsRound.makeLand();__put(344,62.7,0);for(let i=0;i<20;i++){__run(.25);await 0;}const y=o.g?.position.y-W.groundH(o.x,o.z),P=G.horse.player;return {there:!!o.g,y,ctx:document.getElementById('ctx')?.textContent,behind:G.waterPkg.ribbonFalls.built.behind};});check(v.there&&Math.abs(v.y)<.01&&v.behind&&/Locked|Brass/.test(v.ctx),"Hob's chest stands on the rock behind the water",v);await p.screenshot({path:out+'/behind.png'});
 v=await p.evaluate(async()=>{const G=__features,{FALLS_GLADES,covers}=await import('./assets/ribbon-falls/plan.mjs?v=1'),bad=[],m=new G.THREE.Matrix4();G.scene.traverse(o=>{if(!/Natural .* (tree|pine)/.test(o.name)||!o.visible)return;const p=o.getWorldPosition(new G.THREE.Vector3());if(FALLS_GLADES.some(g=>Math.hypot(g.x-p.x,g.z-p.z)<g.r-.3))bad.push([o.name,+p.x.toFixed(1),+p.z.toFixed(1)]);});
  const plants=G.undergrowth.records.filter(r=>r.order>-880&&covers(r.x,r.z,0)).length,ferns=G.undergrowth.records.filter(r=>r.order<=-880).length;return {bad,plants,ferns};});check(!v.bad.length&&!v.plants&&v.ferns>=70,'no tree and no bush stands in the rock, but ferns do',v);
 /* ---- near and far ---- */
 v=await p.evaluate(()=>{const G=__features,b=G.waterPkg.ribbonFalls.built,o=[];for(const [x,z]of[[335,90],[300,150]]){__put(x,z,.5);__run(.5);const d=Math.hypot(G.camera.position.x-342,G.camera.position.z-66);o.push([Math.round(d),b.near.visible,b.far.visible]);}return o;});check(v[0][1]&&!v[0][2]&&!v[1][1]&&v[1][2],'the fine rock is only drawn close by',v);
 /* ---- the sound ---- */
 v=await p.evaluate(async()=>{const G=__features,s=G.waterPkg.sound,o={};G.audio?.ctx?.()?.resume?.();o.state=G.audio?.ctx?.()?.state;for(const [k,x,z]of[['far',60,-60],['near',336,82],['behind',342,62.7]]){__put(x,z,0);__run(1);await new Promise(f=>setTimeout(f,60));o[k]=s.now;}return o;});if(v.state==='running')check(v.far.falls[0]===0&&v.near.falls[0]>.05&&v.behind.falls[0]>v.near.falls[0]*.9,'the falls are heard, and the closer the louder',v);else console.log('NOTE no sound in this browser',v.state);
 /* ---- the rainbow ---- */
 v=await p.evaluate(()=>{const G=__features,b=G.waterPkg.ribbonFalls.built.bow,o=[];for(const [d,w]of[[.62,'clear'],[.0,'clear'],[.62,'storm']]){G.weather.go(w,900);G.weather.snap?.();G.time.setDay(d);__put(336,84,0);__run(5);o.push([d,w,+b.u.power.value.toFixed(3),b.mesh.visible,+b.u.pale.value.toFixed(2)]);}G.weather.go('clear',900);G.weather.snap?.();G.time.setDay(.42);return o;});check(v[0][3]&&v[0][2]>.1&&v[0][4]<.05&&v[1][4]>.8&&v[1][2]<v[0][2]*.5&&v[2][2]<v[0][2]*.5,'a rainbow stands in the spray while the sun shines, a pale one by moonlight and none under a storm',v);
 /* ---- on foot and in first person ---- */
 v=await p.evaluate(async()=>{const G=__features;__put(341,62.8,1.4);G.onFoot.toggle();__run(1.5);const on=G.onFoot.on,a=G.waterPkg.ribbonFalls.view.on;G.onFoot.mount?.();__run(2.5);G.course.setFP(true);__run(.5);const b=G.waterPkg.ribbonFalls.view.on;G.course.setFP(false);__run(.5);return {on,a,b,c:G.waterPkg.ribbonFalls.view.on};});check(v.on&&!v.a&&!v.b&&v.c,'on foot and in first person the ordinary view stays',v);
 for(const [n,x,z,h,d]of[['front',336.5,90,.35,.42],['west',321,60.2,1.75,.42],['evening',336.5,90,.35,.74]]){await p.evaluate(([x,z,h,d])=>{__features.time.setDay(d);__put(x,z,h);__run(1.5);},[x,z,h,d]);await p.screenshot({path:out+'/'+n+'.png'});}
 check(!report.errors.length,'no errors on the page',report.errors);console.log(report.checks.length-report.errors.length+' of '+report.checks.length);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,1));await browser.close();process.exitCode=report.errors.length?1:0;
})().catch(async e=>{console.error('FAIL',e);await browser?.close();process.exitCode=1;});
