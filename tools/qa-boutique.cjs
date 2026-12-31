/* New arrivals check (assets/features/boutique.js): every item on the shelf is real.
   For each of them: press the real button in the shop, pay the exact price that is shown, find it in the save,
   and SEE it. "Seen" is measured, not assumed: the game's own scene is drawn into a small picture with the new
   thing and once more without it, and the pixels that changed are counted. Then the page is reloaded from the
   save alone and every item has to be there, and be seen, again.

   Usage:  QA_PORT=8460 NODE_PATH=$(npm root -g) node tools/qa-boutique.cjs
   QA_KINDS=collar,jumps looks at those kinds only (the counts of the whole shelf then fail, on purpose). */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const {chromium}=QA,base=QA.BASE,ROOT=path.join(__dirname,'..');
const checks=[];function check(name,ok,detail){checks.push(!!ok);console.log((ok?'PASS ':'FAIL ')+name+(detail!==undefined?' — '+JSON.stringify(detail):''));}
let browser=null;setTimeout(async()=>{console.error('WATCHDOG: no result after 45 minutes');try{if(browser)await browser.close();}catch(e){}process.exit(3);},2700000).unref();
const READY=()=>window.render_game_to_text&&(()=>{try{const s=JSON.parse(render_game_to_text());return s.graphics&&s.graphics.horseReady&&!s.graphics.horseLoading;}catch(e){return false;}})();

/* runs inside the page: helpers shared by the first visit and the visit after the reload */
const HELPERS=()=>{
 /* things at rest are drawn from the game's shared batches, where hiding one shows nothing for a while: measured one by one here */
 if(window.__features.renderBatches)window.__features.renderBatches.setEnabled(false);
 const G=window.__features,T=G.THREE,B=G.boutique,R=G.ranchSys,W=480,H=300,rt=new T.WebGLRenderTarget(W,H),cam=new T.PerspectiveCamera(40,W/H,.05,400),p1=new Uint8Array(W*H*4),p2=new Uint8Array(W*H*4);
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),step=n=>{for(let i=0;i<n;i++)advanceTime(33);};
 const draw=buf=>{const old=G.renderer.getRenderTarget();G.renderer.setRenderTarget(rt);G.renderer.clear();G.renderer.render(G.scene,cam);G.renderer.setRenderTarget(old);G.renderer.readRenderTargetPixels(rt,0,0,W,H,buf);};
 const diff=()=>{let n=0;for(let i=0;i<p1.length;i+=4)if(Math.abs(p1[i]-p2[i])+Math.abs(p1[i+1]-p2[i+1])+Math.abs(p1[i+2]-p2[i+2])>12)n++;return n;};
 /* pixels that belong to these objects, from the best of four sides */
 const shown=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
 const pixels=objs=>{objs=objs.filter(o=>o&&o.parent&&shown(o));if(!objs.length)return 0;const b=new T.Box3();for(const o of objs){o.updateWorldMatrix(true,true);b.union(new T.Box3().setFromObject(o,true));}if(b.isEmpty())return 0;const c=b.getCenter(new T.Vector3()),r=Math.max(.25,b.getSize(new T.Vector3()).length()/2),auto=G.renderer.shadowMap.autoUpdate;let best=0;
  for(const a of[.7,2.3,3.9,5.5]){cam.position.set(c.x+Math.sin(a)*r*3,c.y+r*1.1,c.z+Math.cos(a)*r*3);cam.lookAt(c);cam.updateMatrixWorld(true);G.renderer.shadowMap.autoUpdate=false;draw(p1);for(const o of objs)o.visible=false;draw(p2);for(const o of objs)o.visible=true;best=Math.max(best,diff());if(best>400)break;}G.renderer.shadowMap.autoUpdate=auto;return best;};
 const inScene=f=>{const l=[];G.scene.traverse(o=>{if(f(o))l.push(o);});return l;};
 const wearSlots=()=>{G.save.sync(s=>{s.boutique.wear={};const h=s.horses[G.horse.rideIdx()];for(const i of B.items)if(i.kind==='horse'&&h.acc)delete h.acc[i.slot];});for(const k of new Set(B.items.filter(i=>i.kind==='horse').map(i=>i.slot)))G.mastery.wearAcc(k,'off');B.apply();step(2);};
 const hex=c=>'#'+c.getHexString();
 /* how each sort of thing is looked for */
 async function seen(id){const i=B.item(id);
  if(i.slot==='pad'||i.slot==='bridle'){for(let n=0;n<60;n++){step(2);const rig=G.horse.RIG(),o=rig.collectionTack&&rig.collectionTack.group.getObjectByName('Collection '+i.slot);if(o&&rig.collectionPieces&&rig.collectionPieces[i.slot]&&rig.collectionPieces[i.slot].id===id)return pixels([o]);await wait(100);}return 0;}
  if(i.kind==='horse'){for(let n=0;n<30;n++){step(2);const l=inScene(o=>o.userData.item===id);if(l.length)return pixels(l);await wait(100);}return 0;}
  if(i.kind==='gear'){step(16);return pixels(B.wear.worn());}
  if(i.kind==='collar'){for(let n=0;n<160;n++){const r=G.pets.comp()?.parts?.real;if(r&&r.state==='ready'||r&&r.state==='failed')break;step(4);await wait(150);}let best=0;for(let n=0;n<40;n++){step(16);const c=B.wear.collar();if(c&&c.parent&&shown(c)){best=Math.max(best,pixels([c]));if(best>=25)return best;}await wait(150);}return best;}
  if(i.kind==='trail'){const p=G.horse.player,o={x:p.pos.x,y:p.mesh.position.y,z:p.pos.z,heading:p.heading,speed:7,riding:true};for(let n=0;n<70;n++)B.trails.tick(.05,n*.05,o,G.camera,false);return pixels([B.trails.mesh()]);}
  if(i.kind==='jumps'){const j=G.course.practiceJumps.filter(j=>j.g);if(!j.length||!j.every(j=>j.g.children.some(o=>o.userData.bqFence===id)))return 0;return pixels(j[0].g.children.filter(o=>o.userData.bqFence===id));}
  if(i.kind==='frame'){G.composer.render();const src=document.createElement('canvas');src.width=480;src.height=270;src.getContext('2d').drawImage(G.renderer.domElement,0,0,480,270);const a=src.getContext('2d').getImageData(0,0,480,270).data,out=G.photoFrame(src);if(out===src)return 0;const b=out.getContext('2d').getImageData(0,0,480,270).data;let n=0;for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>12)n++;return n;}
  if(i.kind==='outfit'){for(let n=0;n<60;n++){step(3);await wait(20);const r=G.save.fresh().rider,rig=G.horse.player.rider;if(n>4&&rig&&rig.rig&&rig.rig.outfitId===i.look.outfit&&rig._twLook.includes(i.look.shirt)&&(rig.rig.outfit?.meshes||[]).some(m=>m.visible)&&Object.keys(i.look).every(k=>String(r[k]).toLowerCase()===String(i.look[k]).toLowerCase())){const cols=new Set();G.horse.player.mesh.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))if(m&&m.color)cols.add(hex(m.color));for(const u of o.isMesh?[].concat(o.material):[])if(u&&u.userData&&u.userData.outfitColor)cols.add(u.userData.outfitColor);});return{look:JSON.stringify(i.look),cols:cols.size};}await wait(100);}return 0;}
  if(i.kind==='decor'){const o=R.decorObjs.find(o=>o.d.t===id);if(!o)return 0;for(let n=0;n<80&&pixels([o.g])<60;n++)await wait(150);return pixels([o.g]);}
  if(i.kind==='building'){const b=Object.keys(G.save.fresh().land.b).find(k=>G.save.fresh().land.b[k].t===id),g=b&&G.scene.getObjectByName('Building '+b);if(!g)return 0;const m=g.children.filter(c=>!c.isSprite);for(let n=0;n<80&&pixels(m)<60;n++)await wait(150);return pixels(m);}
  return 0;}
 /* the rider's own picture, for outfits: before and after, from the same spot */
 const riderShot=buf=>{const p=G.horse.player,c=new T.Vector3(p.pos.x,p.mesh.position.y+2.0,p.pos.z);cam.position.set(c.x+1.5,c.y+.5,c.z+1.6);cam.lookAt(c);cam.updateMatrixWorld(true);draw(buf);};
 window.__bq={G,B,R,pixels,seen,step,wait,wearSlots,riderShot,p1,p2,diff};
};

(async()=>{
 const {BOUTIQUE:ALL}=await import('../assets/boutique-catalog.mjs'),only=(process.env.QA_KINDS||'').split(',').filter(Boolean),BOUTIQUE=only.length?ALL.filter(i=>only.includes(i.kind)):ALL,SHOP=BOUTIQUE.filter(i=>!i.gift),GIFTS=BOUTIQUE.filter(i=>i.gift);
 /* ---- the shared data file ---- */
 const noPic=BOUTIQUE.filter(i=>{try{return fs.statSync(path.join(ROOT,i.pic.split('?')[0])).size<900;}catch(e){return true;}}).map(i=>i.id);
 check('at least 60 new items, every id once',BOUTIQUE.length>=60&&new Set(BOUTIQUE.map(i=>i.id)).size===BOUTIQUE.length,BOUTIQUE.length);
 check('each has a name, a one-line description, a rarity, a category and a price in coins, so nothing needs gems',BOUTIQUE.every(i=>i.name&&i.desc&&i.desc.length<=140&&/^(Common|Uncommon|Rare|Epic|Legendary)$/.test(i.rarity)&&i.cat&&(i.gift?i.coins===0:i.coins>0)&&(i.gems===undefined||i.gems>0)),BOUTIQUE.filter(i=>!i.desc||i.desc.length>140||!(i.gift||i.coins>0)).map(i=>i.id));
 check('each has its own picture file',noPic.length===0,noPic);
 check('something for the first ten minutes and a few big dreams',BOUTIQUE.filter(i=>i.coins&&i.coins<=150).length>=10&&BOUTIQUE.filter(i=>i.coins>=7000).length>=3,{under150:BOUTIQUE.filter(i=>i.coins&&i.coins<=150).length,over7000:BOUTIQUE.filter(i=>i.coins>=7000).length});

 browser=await chromium.launch({headless:true,args:['--disable-background-timer-throttling',QA.ANGLE,'--enable-gpu-rasterization','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/status of 404/.test(m.text())&&!((m.location().url||'').includes('horse_statue_01.glb')&&/ERR_FAILED/.test(m.text())))errors.push(m.text());   /* the statue file is lost on purpose below */});const bare=[];page.on('dialog',d=>{bare.push(d.message().split('\n')[0]);d.dismiss().catch(()=>{});});   /* the browser's own bare window is never used any more */
 await page.goto(base+'/ranch3d.html?qa=boutique&fresh='+Date.now(),{waitUntil:'load',timeout:240000});
 await page.waitForFunction(READY,null,{timeout:300000,polling:250});
 await page.evaluate(HELPERS);

 /* ---- nothing is free, nothing is forced ---- */
 const poor=await page.evaluate(()=>{const {G,B}=__bq;G.save.sync(s=>{s.coins=50;s.gems=0;});const c=B.buy('bq_collar_leather',true),g=B.buy('bq_trail_moon',true)||B.buy('bq_trail_moon',true,'gems'),u=B.use('bq_trail_moon',true),s=G.save.fresh();return{c,g,u,coins:s.coins,own:Object.keys((s.boutique||{own:{}}).own)};});
 check('too few coins or gems buys nothing and takes nothing',!poor.c&&!poor.g&&!poor.u&&poor.coins===50&&poor.own.length===0,poor);

 /* ---- buy every one with the button in the shop, then look at it ---- */
 await page.evaluate(()=>{const {G}=__bq;G.save.sync(s=>{s.coins=400000;s.gems=2000;s.petList=[...(s.petList||[]),'dog'];});G.money.refreshWallet();for(const o of G.pets.out())if(o!=='dog')G.pets.setActive(o);if(G.pets.active()!=='dog')G.pets.setActive('dog');for(const id of['l1','l2','l3','l4','l5'])G.ranch.buyLand(id);});
 /* a big one asks first, and no means no */
 const no=await page.evaluate(()=>{const {G,B}=__bq,m=()=>{const s=G.save.fresh();return[s.coins,s.gems];},a=m();B.open('all');const asked=[];for(const id of['bq_bridle_crown','bq_trail_moon']){document.querySelector('[data-bq="'+id+'"] button').click();const q=document.getElementById('calmAsk');if(q.classList.contains('on')){asked.push(q.querySelector('#caTitle').textContent);q.querySelector('.caNo').click();}}const b=m();G.hidePanels();return{asked,a,b,own:[B.owned('bq_bridle_crown'),B.owned('bq_trail_moon')]};});
 check('the dearest things ask first, and "no" buys nothing',no.asked.length===2&&bare.length===0&&no.a.join()===no.b.join()&&!no.own.some(Boolean),{...no,bare});
 /* a model lost on the way: nothing is sold that cannot be shown, and the piece comes by itself when the file does */
 if(!only.length){let open=false,tries=0;const lose=r=>{if(open)return r.fallback();tries++;return r.abort();};await page.route('**/horse_statue_01.glb*',lose);
  const lost=await page.evaluate(async()=>{const {G,B,R}=__bq,A=G.world.ranchBuilderArt,m=()=>{const s=G.save.fresh();return[s.coins,s.gems].join();},a=m(),at=k=>[-62+(k%20)*6.2,62+Math.floor(k/20)*6.2];let k=0;while(R.decorOk('bq_horse_statue',...at(k)))k++;R.startPlace('bq_horse_statue');const first=R.placeAt(...at(k));for(let n=0;n<100&&A.status('bq_horse_statue')!=='lost';n++)await __bq.wait(100);const second=R.placeAt(...at(k));R.endBuild();B.place('bq_horse_statue');await __bq.wait(600);R.endBuild();return{first,second,state:A.status('bq_horse_statue'),paid:a!==m(),stands:R.decorObjs.some(o=>o.d.t==='bq_horse_statue')};});
  open=true;const back=await page.evaluate(async()=>{const A=__bq.G.world.ranchBuilderArt,t=performance.now();for(let n=0;n<450&&A.status('bq_horse_statue')!=='ready';n++)await __bq.wait(100);return{state:A.status('bq_horse_statue'),secs:Math.round((performance.now()-t)/100)/10};});
  check('a statue whose file is lost is not sold, and nothing is paid',!lost.first&&!lost.second&&lost.state==='lost'&&!lost.paid&&!lost.stands&&tries>1,{...lost,tries});check('and the file is fetched again by itself, without a reload',back.state==='ready',back);}
 const plots=await page.evaluate(()=>__bq.G.save.fresh().land),bad={price:[],save:[],seen:[]},px={};
 let plot=0;const slots=['l1','l2','l3','l4','l5'];
 for(const i of SHOP){
  const r=await page.evaluate(async({i,sid})=>{const {G,B,R,seen,step,wearSlots,riderShot,p1,p2,diff}=__bq,money=()=>{const s=G.save.fresh();return[s.coins,s.gems];};
   if(['horse','gear','trail','jumps','frame','collar'].includes(i.kind))wearSlots();
   const m0=money();B.open('all');const btn=document.querySelector('[data-bq="'+i.id+'"] button');if(!btn)return{why:'no button'};const label=btn.getAttribute('aria-label');
   if(i.kind==='outfit'){step(2);riderShot(p1);}
   if(i.kind==='building'){G.hidePanels();const ok=G.ranch.placeBuilding(sid,i.id);if(!ok)return{why:'would not build',sid};}
   else{btn.click();const yes=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Buy'&&b.getClientRects().length&&!b.closest('[data-bq]'));if(yes)yes.click();
    if(i.kind==='decor'){for(let k=0;k<200&&G.world.ranchBuilderArt.status(i.id)!=='ready';k++)await __bq.wait(100);let done=false;for(let k=0;k<260&&!done;k++){const x=-62+(k%20)*6.2,z=62+Math.floor(k/20)*6.2;if(R.decorOk(i.id,x,z)||Object.values(G.ranch.built).some(b=>Math.hypot(b.g.position.x-x,b.g.position.z-z)<7.5))continue;R.startPlace(i.id);R.build.rot=0;done=R.placeAt(x,z);}R.endBuild();if(!done)return{why:'no room'};}}
   G.hidePanels();const m1=money(),s=G.save.fresh(),have=B.owned(i.id,s),paid=[m0[0]-m1[0],m0[1]-m1[1]];let v=await seen(i.id);if(i.kind==='outfit'&&v){await __bq.wait(60);step(1);riderShot(p2);v=diff();}
   return{label,paid,have,on:['decor','building'].includes(i.kind)||B.worn(i.id,s),v};},{i,sid:i.kind==='building'?slots[plot++]:null});
  px[i.id]=r.v;const want=[i.coins,0];
  if(!r.paid||r.paid[0]!==want[0]||r.paid[1]!==want[1]||!r.label.includes(i.coins+' coins'))bad.price.push([i.id,r]);
  if(!r.have||!r.on)bad.save.push([i.id,r]);if(!(r.v>=25))bad.seen.push([i.id,r]);
 }
 check('all '+SHOP.length+' are bought from their own button for exactly the price shown',bad.price.length===0,bad.price);
 check('all of them are in the save and in use straight away',bad.save.length===0,bad.save);
 check('all of them can be seen (changed pixels, smallest first)',bad.seen.length===0,bad.seen.length?bad.seen:Object.entries(px).sort((a,b)=>a[1]-b[1]).slice(0,6));

 if(GIFTS.length){const wrong=await page.evaluate(async list=>{const {G,B,seen,wearSlots}=__bq,out=[];for(const i of list){wearSlots();B.open('all');const row=document.querySelector('[data-bq="'+i.id+'"]');if(!row||row.querySelector('button')||!row.textContent.includes(i.gift))out.push([i.id,'its row',row?.textContent]);G.hidePanels();const c=G.save.fresh().coins;if(B.buy(i.id,true)||B.owned(i.id)||G.save.fresh().coins!==c)out.push([i.id,'was sold']);
   G.save.sync(s=>{s.boutique.own[i.id]=Date.now();});B.open('all');const btn=document.querySelector('[data-bq="'+i.id+'"] button');btn?.click();G.hidePanels();if(!B.worn(i.id))out.push([i.id,'cannot be put on']);const v=await seen(i.id);if(!(v>=25))out.push([i.id,'not seen',v]);}return out;},GIFTS.map(i=>({id:i.id,gift:i.gift,kind:i.kind})));
  check('what is a gift stands on the shelf, says how one gets it, and is never sold',wrong.length===0,wrong);}

 /* ---- the few that also have a price in gems: the second button takes gems and no coins ---- */
 const dual=BOUTIQUE.filter(i=>i.gems);if(dual.length){const wrong=await page.evaluate(async list=>{const {G,B,R}=__bq,m=()=>{const s=G.save.fresh();return[s.coins,s.gems];},wrong=[];
  for(const i of list){if(i.kind!=='decor')G.save.sync(s=>{delete s.boutique.own[i.id];delete s.boutique.wear[i.kind];});B.open('all');const btn=document.querySelectorAll('[data-bq="'+i.id+'"] button')[1];if(!btn||!(btn.getAttribute('aria-label')||'').includes(i.gems+' gems')){wrong.push([i.id,'no gem button']);continue;}const a=m();btn.click();
   const yes=[...document.querySelectorAll('button')].find(b=>(b.textContent.trim()==='Buy'||b.classList.contains('caYes'))&&b.getClientRects().length&&!b.closest('[data-bq]'));if(yes){await __bq.wait(150);const q=yes.getBoundingClientRect(),top=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);if(top!==yes)wrong.push([i.id,'a press on the answer would land on',top&&(top.id||top.className||top.tagName)]);yes.click();}else wrong.push([i.id,'gems were spent without a question']);let back=0;   // yes.click() alone also works on a switched-off button
   if(i.kind==='decor'){let done=false;for(let k=0;k<260&&!done;k++){const x=-62+(k%20)*6.2,z=62+Math.floor(k/20)*6.2;if(!R.decorOk(i.id,x,z))done=R.placeAt(x,z);}R.endBuild();}
   const b=m();if(a[0]!==b[0]||a[1]-b[1]!==i.gems||!B.owned(i.id))wrong.push([i.id,a,b]);
   if(i.kind==='decor'){R.removeDecor(R.decorObjs.filter(o=>o.d.t===i.id).pop());const c=m();if(c[0]!==b[0]||c[1]-b[1]!==Math.floor(i.gems/2))wrong.push([i.id,'handed back',b,c]);}}
  G.hidePanels();return wrong;},dual.map(i=>({id:i.id,kind:i.kind,gems:i.gems})));check('the '+dual.length+' with a second price in gems take gems and no coins from their second button',wrong.length===0,wrong);}

 /* ---- dress everything at once, reload, and find it all again from the save alone ---- */
 const set=['bq_pad_midnight','bq_bridle_crown','bq_rug_stars','bq_polo_berry','bq_mane_roses','bq_tail_bow','bq_neck_bells','bq_brow_flowers','bq_cover_bobble','bq_scarf_candy','bq_back_cape','bq_trail_gold','bq_frame_oak','bq_collar_star','bq_jump_candy','bq_fit_snow'];
 const before=await page.evaluate(async set=>{const {G,B,wearSlots,step}=__bq;wearSlots();for(const id of set)B.use(id,true);step(4);await __bq.wait(1500);const s=G.save.fresh();return{coins:s.coins,gems:s.gems,worn:set.filter(id=>!B.worn(id,s))};},set);
 check('a whole look can be worn at once',before.worn.length===0,before.worn);
 await page.goto(base+'/ranch3d.html?qa=boutique&again='+Date.now(),{waitUntil:'load',timeout:240000});
 await page.waitForFunction(READY,null,{timeout:300000,polling:250});await page.evaluate(HELPERS);
 const after=await page.evaluate(async set=>{const {G,B,seen,step}=__bq;for(const o of G.pets.out())if(o!=='dog')G.pets.setActive(o);if(G.pets.active()!=='dog')G.pets.setActive('dog');step(20);await __bq.wait(1200);const s=G.save.fresh(),notWorn=set.filter(id=>!B.worn(id,s)),v={};for(const id of set)if(B.item(id).kind!=='outfit')v[id]=await seen(id);return{coins:s.coins,gems:s.gems,lost:B.items.filter(i=>!B.owned(i.id,s)).map(i=>i.id),notWorn,v};},set);
 check('after a reload every item is still owned and nothing was charged again',after.lost.length===0&&after.coins===before.coins&&after.gems===before.gems,{lost:after.lost,coins:[before.coins,after.coins],gems:[before.gems,after.gems]});
 check('what was on is still on, and seen, without pressing anything',after.notWorn.length===0&&Object.values(after.v).every(v=>v>=25),after);
 const bad2=[];for(const i of BOUTIQUE){const r=await page.evaluate(async i=>{const {B,seen,wearSlots,step,riderShot,p1,p2,diff}=__bq;if(['decor','building'].includes(i.kind))return seen(i.id);if(i.kind==='outfit'){B.off(i.id);step(3);await __bq.wait(60);riderShot(p1);B.use(i.id,true);const ok=await seen(i.id);if(!ok)return 0;await __bq.wait(60);step(1);riderShot(p2);return diff();}wearSlots();B.use(i.id,true);return seen(i.id);},i);if(!(r>=25))bad2.push([i.id,r]);}
 check('after the reload all '+BOUTIQUE.length+' can be seen again',bad2.length===0,bad2);

 /* light under a lamp lies on the ground (or on the floor it was made for), casts no shadow, and lantern glass is clear */
 const glow=await page.evaluate(async()=>{const {G,B,R,step}=__bq,T=G.THREE,v=new T.Vector3(),bad=[],dark=[];let cards=0;for(let i=0;i<4;i++){step(16);await __bq.wait(20);}const all=[...R.decorObjs.filter(o=>B.item(o.d.t)).map(o=>[o.d.t,o.g]),...Object.values(G.ranch.built).filter(b=>B.item(b.t)).map(b=>[b.t,b.g])];
  for(const[t,g]of all){g.updateMatrixWorld(true);g.traverse(o=>{if(!o.isMesh)return;if(/lantern.*_glass$/.test(o.material.name))dark.push(t);if(!/lamplight on the ground/.test(o.material.name))return;cards++;const P=o.geometry.attributes.position;let off=0;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(v.y-o.matrixWorld.elements[13]>.2&&/gazebo|greenhouse/.test(t))continue;off=Math.max(off,Math.abs(v.y-G.world.groundH(v.x,v.z)-.06));}if(off>.01||o.castShadow)bad.push([t,+off.toFixed(3),o.castShadow]);});}return{pieces:all.length,cards,bad,dark};});
 check('lamplight lies on the ground under every piece, and lantern glass is clear',glow.bad.length===0&&glow.dark.length===0&&(only.length>0||glow.cards>=18),glow);

 /* ---- taking off, and looking after small screens and calm eyes ---- */
 const offs=await page.evaluate(async()=>{const {G,B,step,wait}=__bq;const list=['bq_rug_quilt','bq_cover_star','bq_trail_leaves','bq_jump_ocean','bq_frame_film','bq_collar_bell'];for(const id of list)B.use(id,true);step(16);await wait(300);for(const id of list)B.off(id);step(16);await wait(300);const left=[];G.scene.traverse(o=>{if(o.userData.item==='bq_rug_quilt'||o.userData.bqFence)left.push(o.name);});const src=document.createElement('canvas');src.width=src.height=8;return{left,gear:B.wear.worn().length,trail:B.trails.kind(),frame:G.photoFrame(src)===src,still:list.filter(id=>!B.owned(id))};});
 check('everything comes off again and stays yours',offs.left.length===0&&offs.gear===0&&!offs.trail&&offs.frame&&offs.still.length===0,offs);
 const tack=await page.evaluate(()=>{const {G,B}=__bq;B.use('bq_pad_forest',true);const on=B.worn('bq_pad_forest'),stat=JSON.stringify(G.save.fresh().horses[G.horse.rideIdx()].gear||{});G.save.sync(s=>{const h=s.horses[G.horse.rideIdx()];s.tack=s.tack||[];s.tack.push({id:'qa_pad',catalogId:'tc_moonpetal_pad',slot:'pad',rarity:'Common',bonus:{jump:1},primary:'jump',lvl:1});h.gear={...h.gear,pad:'qa_pad'};});G.horse.refreshTack();const p=G.horse.RIG().collectionPieces.pad;return{on,stat,after:B.worn('bq_pad_forest'),shows:p&&p.id};});
 check('a pad from this shelf changes only the look, and gives way when a saddle-room pad is chosen',tack.on&&!tack.after&&tack.shows==='tc_moonpetal_pad',tack);
 /* the shelf answers: categories change it, and a bought thing changes its own button at once */
 const shelf=await page.evaluate(async()=>{const {G,B}=__bq,w=()=>__bq.wait(60),n=()=>document.querySelectorAll('#shopPanel [data-bq]').length,out={};B.open('all');out.all=n();const bad=[];for(const [k,l] of B.cats){const b=[...document.querySelectorAll('.bq-cats button')].find(b=>b.textContent===l);b.click();await w();const on=document.querySelector('.bq-cats .on');if(!on||on.textContent!==l||!n()||(k!=='all'&&n()>=out.all))bad.push([l,n()]);}out.bad=bad;B.off('bq_cover_star');B.open('rider');const p=document.getElementById('shopPanel');p.scrollTop=200;const y=p.scrollTop,row=()=>document.querySelector('[data-bq="bq_cover_star"] button');out.was=row().textContent;row().click();await w();out.now=row().textContent;out.kept=Math.abs(p.scrollTop-y)<2;G.hidePanels();return out;});
 check('the shelf buttons change the shelf, and a row changes as soon as it is used',shelf.bad.length===0&&shelf.was==='Wear'&&shelf.now==='Take off'&&shelf.kept,shelf);
 await page.setViewportSize({width:844,height:390});
 const ui=await page.evaluate(async()=>{const {B}=__bq;B.open('all');await __bq.wait(700);const btns=[...document.querySelectorAll('.bq-root button,[data-bq] button')].map(b=>b.getBoundingClientRect()),rows=[...document.querySelectorAll('[data-bq]')];return{rows:rows.length,small:btns.filter(r=>r.height<43.5||r.width<43.5).length,noName:[...document.querySelectorAll('.bq-root button,[data-bq] button')].filter(b=>!(b.getAttribute('aria-label')||b.textContent).trim()).length,wide:document.documentElement.scrollWidth>innerWidth+1};});
 check('phone size: every row is there, every button is at least 44 px',ui.rows===BOUTIQUE.length&&ui.small===0&&ui.noName===0&&!ui.wide,ui);
 check('no page errors',errors.length===0,errors.slice(0,6));
 void plots;await browser.close();const bads=checks.filter(c=>!c).length;console.log(bads?bads+' FAILED of '+checks.length:'All '+checks.length+' checks passed for '+BOUTIQUE.length+' items.');process.exit(bads?1:0);
})().catch(async e=>{console.error(e);try{if(browser)await browser.close();}catch(x){}process.exit(1);});
