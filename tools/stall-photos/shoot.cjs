// The photographs that stand in for the 3D stall while it is being made (and for good on a weak phone): one per breed, in
// the shape of a computer (16:9) and of a phone held sideways, taken by the stall itself.
//   python3 -m http.server 8536 --directory . &
//   NODE_PATH=… QA_URL=http://127.0.0.1:8536 node tools/stall-photos/shoot.cjs OUTDIR [keys…]      then   python3 tools/stall-photos/finish.py OUTDIR
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const wait=ms=>new Promise(r=>setTimeout(r,ms));
const [,,OUT,...only]=process.argv,BASE=process.env.QA_URL||'http://127.0.0.1:8536';fs.mkdirSync(OUT,{recursive:true});
const SHAPES={wide:{width:1280,height:720},phone:{width:956,height:440}};
(async()=>{const b=await chromium.launch({headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']});
 const p=await(await b.newContext({viewport:SHAPES.wide,deviceScaleFactor:1.34})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 await p.goto(BASE+'/ranch3d.html?qa&season=sun&feast=off&adopt=bay&emoji=0',{waitUntil:'commit'});
 await p.waitForFunction(()=>!document.getElementById('load')&&window.__features?.stallMenu,null,{timeout:400000,polling:300});await wait(3000);
 await p.evaluate(()=>{const G=__features;try{G.wardrobe?.closeChar?.();}catch(e){}document.getElementById('seChar')?.classList.remove('on');G.hidePanels();document.body.classList.remove('se-screen-open');G.gfx?.apply?.('high');G.stallMenu.force('live');});
 await p.waitForFunction(()=>{__features.stallMenu.prepare();return __features.stallMenu.state().ready;},null,{timeout:300000,polling:1000});
 await p.evaluate(()=>{document.querySelector('#seMenuBtn').click();const e=document.createElement('style');e.textContent='#stall>*:not(canvas){opacity:0!important}#seMenu .se-sheet,#toasts{opacity:0!important}';document.head.append(e);});
 await p.waitForFunction(()=>__features.stallMenu.state().live,null,{timeout:120000});await wait(2500);
 const keys=await p.evaluate(async()=>{const G=__features,{DRAGON_HORSE_KEYS:small}=await import('./assets/dragon-horse-switch.js'),big=new Set(G.tables.BREEDS3.filter(b=>b[7]?.dragon&&!small.includes(b[0])).map(b=>b[0]));return [...G.tables.BREEDS3.map(b=>b[0]).filter(k=>!big.has(k)),'empty'];});
 for(const k of only.length?only:keys){
  const t=Date.now(),ok=await p.evaluate(async k=>{const G=__features,s=G.stallMenu.stage;s.setHerd([]);await s.setPet(null);if(k==='empty'){await s.setRidden(null);return ['empty'];}
   const save=structuredClone(G.save.fresh());save.horses=[];G.horse.grantHorse(save,k,{name:'Photo',src:'shop'});const h=save.horses[0];h.id='photo-'+k;h.breed===k||(h.breed=k);
   await s.setRidden(h);return [!!s.me,h.breed,h.colors.body];},k);
  for(const [n,v] of Object.entries(SHAPES)){await p.setViewportSize(v);await p.mouse.move(v.width*.5,v.height-4);
   await p.evaluate(()=>{const S=__features.stallMenu.stage.S;S.still=true;dispatchEvent(new Event('resize'));});await wait(n==='wide'?3200:2200);
   await p.evaluate(()=>{__features.stallMenu.stage.S.time=.5;});await wait(260);await p.screenshot({path:path.join(OUT,k+'-'+n+'.png')});}
  console.log(k,JSON.stringify(ok),Date.now()-t+' ms');}
 console.log('page errors',errs);await b.close();})();
