/* The weather in the running game: how a shower comes and goes, a storm far away, mist, snow in the mountains, the bow,
   what the story and the studio ask for, the settings, the breath of the horses, and a phone. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-weather');fs.mkdirSync(out,{recursive:true});
const report={checks:[],errors:[]};let browser;
const check=(ok,label,detail)=>{report.checks.push(label);if(!ok)report.errors.push(label);console.log((ok?'PASS ':'FAIL ')+label+(ok&&!process.env.QA_LOUD?'':' '+JSON.stringify(detail??null).slice(0,700)));};
const HELP=()=>{const G=__features;G.save.sync(s=>{s.builderBonus=999;s.rider={...(s.rider||{}),made:true};s.story=s.story||{};s.story.era=2;});
  G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';document.body.classList.remove('se-screen-open');G.time.setDay(.42);
  window.__run=(sec,step=33)=>{for(let i=0;i<sec*1000/step;i++)advanceTime(step);};
  window.__put=(x,z,h=0)=>{const P=G.horse.player;P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();for(let i=0;i<20;i++)advanceTime(33);};
  window.__toasts=[];const t=G.toast;G.toast=(...a)=>{__toasts.push(String(a[0]));return t(...a);};
  /** walks through a kind of sky and writes down how far each number and the light move in one picture */
  window.__walk=(sec)=>{const a=window._weather,last={},most={};for(let i=0;i<sec*30;i++){advanceTime(33);const now={rain:a.rain,grey:a.grey,dark:a.dark,mist:a.mist,bow:a.bow,wind:a.wind,fog:G.scene.fog.density*100,key:G.atmos?.found?.sun?__sun.intensity:0};for(const k in now){if(last[k]!==undefined)most[k]=Math.max(most[k]||0,Math.abs(now[k]-last[k]));last[k]=now[k];}}return most;};
  G.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow&&!window.__sun)window.__sun=o;});};
async function open(extra='',view={width:1180,height:738}){
 const small=extra.includes('small'),c=await browser.newContext({viewport:view,serviceWorkers:'block',hasTouch:small}),p=await c.newPage();await p.routeWebSocket(/.*/,()=>{});
 p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&report.errors.push(m.text().slice(0,300)));p.on('pageerror',e=>report.errors.push(e.message));
 await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&season=sun&emoji=0'+(extra.includes('feast')?'':'&feast=off')+extra,{waitUntil:'domcontentloaded',timeout:120000});
 await p.waitForFunction(()=>window.__features?.weather&&!document.getElementById('load')&&__features.horse.RIG?.()?.ready,null,{timeout:300000});
 await p.evaluate(HELP);return p;
}
const air=p=>p.evaluate(()=>{const a=window._weather,G=__features;return {mode:a.mode,rain:+a.rain.toFixed(3),snow:+a.snow.toFixed(3),grey:+a.grey.toFixed(3),dark:+a.dark.toFixed(3),mist:+a.mist.toFixed(3),bow:+a.bow.toFixed(3),wind:+a.wind.toFixed(3),wet:+a.wet.toFixed(3),kind:G.weather.kind,fog:+(G.scene.fog.density*1000).toFixed(2),sun:+__sun.intensity.toFixed(2),said:G.time.skyNow()};});
(async()=>{
 browser=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
 let p=await open(),v,w,m;
 /* ---- a shower ---- */
 await p.evaluate(()=>{__features.weather.go('clear',999);__run(40);__put(60,96,.9);});v=await air(p);check(v.mode==='clear'&&v.rain===0&&v.grey===0&&v.fog<2.6,'a fair day is fair',v);await p.screenshot({path:out+'/clear.png'});
 await p.evaluate(()=>{__features.weather.go('shower',200);});m=await p.evaluate(()=>__walk(45));w=await air(p);check(w.mode==='rain'&&w.rain>.45&&w.grey>.5&&w.wet>.5&&w.sun<v.sun*.75&&w.fog>v.fog,'a shower comes',{v,w});
 check(m.rain<.02&&m.grey<.03&&m.fog<.02&&m.key<.12&&m.wind<.03,'and nothing jumps while it comes',m);
 v=await p.evaluate(()=>{const s=__features.scene,g=n=>s.getObjectByName(n);return {drops:g('Rain streaks')?.visible,n:g('Rain streaks')?.geometry.instanceCount,splash:g('Rain splashes')?.visible,ground:g('Pasture terrain').material.userData.wetWeather.value,coat:(()=>{const G=__features;return G.horse.RIG().horseCoat?.uniforms?.hcWater?.value?.x??-1;})()};});check(v.drops&&v.n>500&&v.splash&&v.ground>.5&&v.coat>.2,'drops, splashes, wet ground and a wet coat',v);await p.screenshot({path:out+'/shower.png'});
 v=await p.evaluate(()=>__toasts.filter(t=>/shower/.test(t)).length);check(v===1,'it is said once',v);
 await p.evaluate(()=>{const G=__features;G.time.setDay(.36);G.weather.go('rainbow',60);__run(30);});v=await air(p);check(v.mode==='rainbow'&&v.bow>.6&&v.rain<.05&&v.wet>.2,'then the bow, over land that is still wet',v);
 await p.evaluate(()=>{const G=__features;G.weather.go('clear',300);__run(60);});v=await air(p);check(v.mode==='clear'&&v.bow<.02&&v.wet<.4,'and it dries by and by',v);
 /* ---- a storm, far away ---- */
 await p.evaluate(()=>{const G=__features;G.time.setDay(.45);__toasts.length=0;G.weather.go('hush',16);__run(15.5);});v=await air(p);check(v.wind<.09&&v.dark>.2&&v.kind==='hush','the wind lies down first',v);check(await p.evaluate(()=>__toasts.some(t=>/wind lies down/.test(t))),'and somebody says why');
 m=await p.evaluate(()=>{const G=__features,a=window._weather;let top=0,turns=0,was=0,up=false;const f=[];for(let i=0;i<60*30;i++){advanceTime(33);const w=a.flash.w;top=Math.max(top,w);if(w>was+.02&&!up){up=true;turns++;f.push(i/30);}if(w<was)up=false;was=w;}let close=99;for(let i=2;i<f.length;i++)close=Math.min(close,f[i]-f[i-2]);return {top,turns,close,wind:a.wind,dark:a.dark,thunder:G.weather.sound.beds.last};});
 check(m.top>.2&&m.top<.75&&m.turns>=3&&m.close>1,'lightning is a soft glow, never three in a second',m);check(m.dark>.4,'under it the day is dark',m);await p.screenshot({path:out+'/storm.png'});
 await p.evaluate(()=>{__features.save.sync(s=>{s.a11y={...(s.a11y||{}),motion:true};});});m=await p.evaluate(()=>{const G=__features,a=window._weather;G.weather.go('storm',80);let top=0;__run(4);for(let i=0;i<30*30;i++){advanceTime(33);top=Math.max(top,a.flash.w);}G.save.sync(s=>{s.a11y.motion=false;});return top;});check(m<.005,'no flash for who asked for less movement',m);
 /* ---- mist ---- */
 await p.evaluate(()=>{const G=__features;G.time.setDay(.23);G.weather.go('mist',200);__put(206,172,2.2);__run(50);G.time.setDay(.25);__run(2);});v=await air(p);check(v.mist>.85&&v.fog>6&&v.wind<.1&&v.mode==='clear','mist lies thick and still',v);await p.screenshot({path:out+'/mist.png'});
 /* ---- snow in the mountains ---- */
 await p.evaluate(()=>{const G=__features;G.time.setDay(.42);G.weather.go('shower',200);__put(-300,-300,0);__run(45);});v=await air(p);w=await p.evaluate(()=>({snow:__features.scene.getObjectByName('Wreath Road snowfall')?.visible,rain:__features.scene.getObjectByName('Rain streaks').visible,cold:__features.weather.cold,breath:__features.scene.getObjectByName('Breath in the cold')?.visible}));
 check(v.snow>.4&&v.rain<.03&&v.mode!=='rain'&&w.snow&&!w.rain&&w.cold>.9,'the same shower is snow at Frostpine',{v,w});await p.screenshot({path:out+'/snow.png'});
 v=await p.evaluate(()=>{let n=0;const G=__features;for(let i=0;i<180;i++){advanceTime(33);if(G.scene.getObjectByName('Breath in the cold')?.visible)n++;}return n;});check(v>60,'and the breath of the horse can be seen',v);
 v=await p.evaluate(()=>{const G=__features,T=G.THREE,rig=G.horse.RIG(),b=rig.boneMap[rig.profile.nativeHeadBone||'DEF-head'],n=G.weather.breath.nostrils(rig,b).clone(),h=new T.Vector3().setFromMatrixPosition(b.matrixWorld),P=G.horse.player,f=new T.Vector3(Math.sin(P.heading),0,Math.cos(P.heading));return {ahead:n.clone().sub(h).dot(f),d:n.distanceTo(h),y:n.y-G.world.groundH(P.pos.x,P.pos.z)};});check(v.ahead>.25&&v.d>.3&&v.d<.9&&v.y>1,'it comes out of the nose',v);
 /* ---- what others ask for ---- */
 v=await p.evaluate(()=>{const G=__features;__put(60,96,.9);G.weather.go('clear',300);__run(30);G.time.setSky('rain',900);const at=G.time.skyNow();__run(2.5);const r=window._weather.rain;G.time.setSky('rain',900);__run(1);const still=G.weather.kind;G.time.setSky('clear',170);__run(4);return {at,r,still,after:window._weather.rain,mode:G.time.skyNow()};});check(v.at==='rain'&&v.r>.35&&v.still==='shower'&&v.after<.06&&v.mode==='clear','the story gets its rain at once, and rid of it again',v);
 /* ---- settings ---- */
 await p.evaluate(()=>{const G=__features;G.ui.open('settingsPanel');});await p.waitForTimeout(400);await p.locator('#settingsPanel [data-fx="acct:stab:gfx"]').click();await p.waitForTimeout(250);v=await p.locator('#settingsPanel [data-fx^="weather:"]').count();check(v===3,'three wishes stand in the settings',v);
 await p.locator('#settingsPanel [data-fx="weather:2"]').scrollIntoViewIfNeeded();await p.locator('#settingsPanel [data-fx="weather:2"]').click();await p.waitForTimeout(200);await p.screenshot({path:out+'/settings.png'});
 v=await p.evaluate(()=>{const G=__features;G.hidePanels();G.weather.go('storm',90);__run(3);return {wish:G.save.fresh().skyWish,kind:G.weather.kind,on:G.weather.wish};});check(v.wish===2&&v.kind==='clear','always fair is always fair',v);
 v=await p.evaluate(()=>{const G=__features;G.weather.choose(1);G.weather.go('hush',90);__run(1);const k=G.weather.kind;G.weather.choose(0);return {k,wish:G.save.fresh().skyWish};});check(v.k==='shower'&&v.wish===undefined,'no storms: a shower instead',v);
 /* ---- the studio ---- */
 v=await p.evaluate(async()=>{const G=__features;__run(20);await G.photoStudio.open();for(let i=0;i<60&&!document.querySelector('[data-tab=light]');i++)await new Promise(r=>setTimeout(r,100));document.querySelector('[data-tab=light]').click();const n=document.querySelectorAll('[data-op^="sky:"]').length;document.querySelector('[data-op="sky:storm"]').click();await new Promise(r=>setTimeout(r,60));for(let i=0;i<90;i++)advanceTime(33);const a={n,dark:window._weather.dark,rain:window._weather.rain,on:document.querySelector('[data-op="sky:storm"]').getAttribute('aria-pressed')||document.querySelector('[data-op="sky:storm"]').className};document.querySelector('[data-op="sky:mist"]').click();for(let i=0;i<120;i++)advanceTime(33);a.mist=window._weather.mist;return a;});check(v.n===7&&v.dark>.5&&v.rain>.7&&v.mist>.6,'the photo studio has seven skies',v);await p.screenshot({path:out+'/studio.png'});
 await p.context().close();
 /* ---- the winter feast ---- */
 p=await open('&feast=on');await p.waitForFunction(()=>__features.wreathRoad.white,null,{timeout:60000}).catch(()=>{});v=await p.evaluate(()=>{const G=__features;G.weather.go('shower',200);__run(45);const a=window._weather;return {rain:a.rain,snow:a.snow,grey:a.grey,mode:a.mode,wet:a.wet,drops:G.scene.getObjectByName('Rain streaks').visible,cold:G.weather.cold};});check(v.rain<.01&&v.snow>.4&&v.mode==='clear'&&!v.drops&&v.wet<.05,'in the winter feast nothing rains',v);await p.screenshot({path:out+'/winter.png'});await p.context().close();
 /* ---- a phone ---- */
 p=await open('&small',{width:844,height:390});v=await p.evaluate(()=>{const G=__features;G.weather.go('storm',200);__run(40);const s=G.scene;return {n:G.weather.splashes?.count,rain:window._weather.rain,drops:s.getObjectByName('Rain streaks').geometry.instanceCount};});check(v.n===42&&v.rain>.8,'a phone draws fewer splashes',v);await p.screenshot({path:out+'/phone.png'});
 await browser.close();console.log(report.errors.length?'ERRORS '+JSON.stringify(report.errors).slice(0,2500):'no errors');console.log((report.checks.length-report.errors.filter(e=>report.checks.includes(e)).length)+' of '+report.checks.length+' checks passed. Pictures: '+out);process.exit(report.errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
