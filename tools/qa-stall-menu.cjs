/* The main menu is the horse's stall (assets/features/stall-menu.js). This opens the real game and checks, with real
   clicks and keys: every word and every tile under More opens its own screen; closing that screen comes back to the stall;
   Ride puts the rider back exactly where they were; My Horses in the aisle does what the list screen does; the ranch is
   neither drawn nor moved on while the menu covers it; the stall owns every material it draws with; it can be opened and
   closed fifty times without growing, and the aisle walked from end to end; what happens out on the ranch (a summoning, the
   sheet of phrases, a talk) is seen there and never hidden behind the wall; the ranch does not stand still while the stall
   is made ready; and without the living picture the menu works on a photograph.
     QA_PORT=8431 node tools/qa-stall-menu.cjs [only=words,more,over,aisle,loop,still,phone] */
const QA=require('./qa-platform.cjs'),{chromium,ANGLE}=QA;
const only=(process.argv.find(a=>a.startsWith('only='))||'').slice(5).split(',').filter(Boolean),want=k=>!only.length||only.includes(k);
const checks=[],check=(name,ok,info)=>{checks.push({name,ok:!!ok});console.log((ok?'ok   ':'FAIL ')+name+(ok||info===undefined?'':'  '+JSON.stringify(info)));};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await chromium.launch({headless:true,args:[ANGLE,'--ignore-gpu-blocklist','--mute-audio','--js-flags=--expose-gc','--enable-precise-memory-info','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const errors=[];
 async function boot(opt={}){const c=await b.newContext({viewport:opt.vp||{width:1600,height:900},...(opt.phone?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{})}),p=await c.newPage();
  p.on('pageerror',e=>errors.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,300));if(/^stall /.test(m.text()))errors.push(m.text().slice(0,300));});
  await p.goto(QA.BASE+'/ranch3d.html?qa=stall&adopt=bay-sporthorse',{waitUntil:'commit',timeout:60000});await p.waitForFunction(()=>window.__features?.stallMenu&&!document.getElementById('load'),null,{timeout:240000,polling:300});await wait(800);
  await p.evaluate(()=>{const G=__features;try{G.wardrobe?.closeChar?.();}catch(e){}document.getElementById('seChar')?.classList.remove('on');G.hidePanels();const d=document.getElementById('dlg');if(d)d.style.display='none';});return p;}
 const S=p=>p.evaluate(()=>__features.stallMenu.state()),openMenu=async p=>{await p.click('#seMenuBtn');await p.waitForFunction(()=>__features.stallMenu.state().on,null,{timeout:5000});};
 const until=(p,f,ms=6000)=>p.waitForFunction(f,null,{timeout:ms,polling:60}).then(()=>true,()=>false);
 /* which screen is on top, in the player's terms */
 const SCREEN=()=>{const v=e=>{if(!e)return false;const c=getComputedStyle(e),r=e.getBoundingClientRect();return c.display!=='none'&&r.width>40&&r.height>40;},$=x=>document.getElementById(x);
  if($('seChar')?.classList.contains('on'))return 'character';if($('seOv')?.classList.contains('on'))return 'care';if($('seHs')?.classList.contains('on'))return $('seHs').classList.contains('m')?'horses-modal':'horses';if($('seEv')?.classList.contains('on'))return 'events';if($('seJy')?.classList.contains('on'))return 'journey';
  if(document.body.classList.contains('se-market-open'))return 'market';if(v($('clubHubPanel')))return 'club';if($('bigmapWrap')?.style.display==='flex')return 'map';if(v($('dlg')))return 'dialog';
  const f=[...document.querySelectorAll('.fpanel,[id$="Panel"]')].find(e=>v(e)&&e.id!=='seQuickPanel');return f?f.id:'';};
 /* put the screen on top away the way a player does */
 const away=async p=>{for(let i=0;i<6;i++){if((await S(p)).on)return true;const now=await p.evaluate(SCREEN);if(!now){return until(p,()=>__features.stallMenu.state().on,900);}await p.keyboard.press('Escape');if(await until(p,()=>__features.stallMenu.state().on,700))return true;}return (await S(p)).on;};

 if(want('words')||want('more')||want('over')||want('aisle')||want('loop')){
  const p=await boot();
  await p.evaluate(()=>{const G=__features;G.save.sync(s=>{s.coins=84500;s.gems=126;for(const k of['black','unicorn','white','chestnut','palomino'])try{G.horse.grantHorse(s,k,{src:'qa'});}catch(e){}});G.money.refreshWallet();});
  await p.evaluate(()=>{window.__gap=[];let l=performance.now();const f=n=>{window.__gap.push(n-l);l=n;if(!__features.stallMenu.state().ready)requestAnimationFrame(f);};requestAnimationFrame(f);});
  check('the living stall is made ready by itself after loading',await until(p,()=>__features.stallMenu.state().ready||__features.stallMenu.state().broken,90000)&&(await S(p)).ready,await S(p));
  const gaps=await p.evaluate(()=>window.__gap.slice(1).sort((a,b)=>b-a).slice(0,5).map(Math.round));check('the ranch never stands still meanwhile',gaps[0]<450,{longestFrames:gaps});   // it was one frame of 1500 ms when the horse was built in one go
  const late=await p.evaluate(()=>__features.stallMenu.stage.S.late);check('its shaders were made ahead, off to the side, and not in the middle of a picture',late.length<=1,late);
  if(want('words')){
   const before=await p.evaluate(()=>{const q=__features.horse.player;return [q.pos.x,q.pos.z,q.heading];});
   /* from the click itself to the living picture, by the page's own clock: the test tool waits a while before it clicks */
   await p.evaluate(()=>{window.__opened=null;document.getElementById('seMenuBtn').addEventListener('click',()=>{const t=performance.now(),look=()=>__features.stallMenu.state().live?window.__opened=Math.round(performance.now()-t):requestAnimationFrame(look);requestAnimationFrame(look);},{once:true,capture:true});});
   await openMenu(p);await until(p,()=>window.__opened!==null,8000);const ms=await p.evaluate(()=>window.__opened??99999);
   check('the menu button opens the stall in well under a second',(await S(p)).live&&ms<1000,{ms});
   const words=await p.$$eval('#stall .st-menu button',l=>l.filter(e=>e.checkVisibility()).map(e=>e.dataset.stGo));check('all ten words are there',words.join()==='ride,horses,shop,tack,journey,map,club,breeding,pets,more',words);
   const n0=await p.evaluate(()=>__features.renderer.info.render.frame);await wait(1500);const n1=await p.evaluate(()=>__features.renderer.info.render.frame);check('the ranch is not drawn behind the menu',n1-n0<3,{frames:n1-n0});
   const shared=await p.evaluate(()=>{const mine=new Set(),both=[];const each=(s,f)=>s.traverse(o=>{for(const m of[].concat(o.material||[]))f(m,o);});each(__features.scene,m=>mine.add(m));each(__features.stallMenu.stage.scene,(m,o)=>{if(mine.has(m))both.push((o.name||'?')+':'+m.name);});return both;});check('the stall draws with no material of the ranch',shared.length===0,shared.slice(0,8));
   await p.click('#stall [data-st-go="ride"]');await until(p,()=>!__features.stallMenu.state().on);const after=await p.evaluate(()=>{const q=__features.horse.player;return [q.pos.x,q.pos.z,q.heading];});check('Ride puts you back exactly where you were',before.every((v,i)=>Math.abs(v-after[i])<.02),{before,after});
   const f0=await p.evaluate(()=>__features.renderer.info.render.frame);await wait(1200);check('and the ranch runs again',await p.evaluate(()=>__features.renderer.info.render.frame)-f0>8);
   for(const [k,screens] of[['shop',['market']],['tack',['character']],['journey',['journey','questPanel']],['map',['map']],['club',['club','onlinePanel','lbPanel']],['breeding',['stablePanel','horses','buildPanel','market','dialog']],['pets',['horses-modal','market']]]){
    if(!(await S(p)).on)await openMenu(p);const c0=Date.now();await p.click('#stall [data-st-go="'+k+'"]');const up=await until(p,()=>!__features.stallMenu.state().on,15000);console.log('     '+k+' was up after '+(Date.now()-c0)+' ms');await wait(700);const at=await p.evaluate(SCREEN);
    check(k+' opens its real screen',up&&at,{at});const home=await away(p);check(k+': closing it comes back to the stall',home&&(await S(p)).view==='stall',await S(p));}
   for(const k of['inbox','settings']){if(!(await S(p)).on)await openMenu(p);await p.click('#stall [data-st-go="'+k+'"]');await wait(800);const at=await p.evaluate(SCREEN);check(k+' opens',at,{at});check(k+': closing it comes back',await away(p));}
  }
  if(want('more')){
   if(!(await S(p)).on)await openMenu(p);await p.click('#stall [data-st-go="more"]');const tiles=await p.$$eval('#seTiles>button',l=>l.filter(e=>e.checkVisibility()).map(e=>e.dataset.semMain||e.id||e.getAttribute('aria-label')));console.log('     under More: '+tiles.join(', '));
   for(const k of tiles){if(!(await S(p)).on){await openMenu(p);}if((await S(p)).view!=='more')await p.click('#stall [data-st-go="more"]');
    const sel='#seTiles>button[data-sem-main="'+k+'"],#seTiles>button[id="'+k+'"],#seTiles>button[aria-label="'+k+'"]';const tab=k==='studio'?p.waitForEvent('popup',{timeout:5000}).catch(()=>null):null;await p.locator(sel).first().click();await wait(900);
    if(tab){const q=await tab;check('More, studio opens in a tab of its own and the menu stays',!!q&&(await S(p)).on,{url:q&&q.url()});await q?.close();continue;}
    /* the fitting room and the store are pages of their own: coming back from them ends in the stall as well */
    if(!/ranch3d\.html/.test(p.url())){const there=p.url().split('/').pop();await p.goBack({waitUntil:'commit'});await p.waitForFunction(()=>window.__features?.stallMenu&&!document.getElementById('load'),null,{timeout:240000,polling:300});check('More, '+k+' is a page of its own, and the way back ends in the stall',await until(p,()=>__features.stallMenu.state().on,12000),{there});continue;}
    const on=(await S(p)).on,at=await p.evaluate(SCREEN),trip=(await S(p)).trip;
    if(trip){check('More, '+k+' opens a screen',!on&&at,{at,on});check('More, '+k+': closing it comes back to More',await away(p)&&(await S(p)).view==='more',{at,...await S(p)});}
    else{check('More, '+k+' happens on the ranch',!on,{at});await p.evaluate(()=>{const G=__features;document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));G.hidePanels();});await p.keyboard.press('Escape');await wait(300);}}
  }
  if(want('over')){
   const frames=async(ms=1000)=>{const a=await p.evaluate(()=>__features.renderer.info.render.frame);await wait(ms);return await p.evaluate(()=>__features.renderer.info.render.frame)-a;};
   const seen=async()=>({frames:await frames(),wall:await p.evaluate(()=>document.body.classList.contains('stall-ground')||!!document.getElementById('stallGround')?.checkVisibility()),cover:await p.evaluate(()=>__features.stallCover||null)}),free=r=>r.frames>8&&!r.wall&&!r.cover;
   const plain=async()=>{await p.evaluate(()=>{const G=__features;G.hidePanels();G.phraseBar?.close();if(G.stallMenu.state().on)G.seHud.close();});await wait(300);};
   const shop=async(group,tab)=>{await plain();await openMenu(p);await p.click('#stall [data-st-go="shop"]');await until(p,()=>document.body.classList.contains('se-market-open'));await wait(700);const t=p.locator('[data-shoptab="'+tab+'"]:visible');for(let i=0;i<2&&!await t.count();i++){await p.locator('[data-se-group-toggle="'+group+'"]:visible').first().click();await wait(400);}await t.first().click();await wait(700);};
   const active=()=>__features.tackSummon.ceremony.active,coins=()=>p.evaluate(()=>__features.save.fresh().coins);
   /* the summoning show, from the two places in the shop that lead there */
   await shop('tack','tacksummon');await p.locator('[data-ts-summon]:visible').first().click();await until(p,active);await wait(900);let r=await seen();check('Shop, Tack, Summon: the Summoning Stall is in sight',free(r),r);
   const c0=await coins();await p.click('#tackStallDialog [data-tw-summon]');await wait(1500);r=await seen();const c1=await coins();check('the show that was paid for is seen',c1<c0&&free(r),{coins:[c0,c1],...r});
   await wait(5000);for(let i=0;i<4&&await p.evaluate(active);i++){await p.keyboard.press('Escape');await wait(900);}r=await seen();check('and after it the ranch goes on',!await p.evaluate(active)&&free(r)&&!(await S(p)).trip,r);
   await shop('horses','summon');await p.locator('[data-fx="tackstall:visit"]:visible').first().click();await until(p,active);await wait(900);r=await seen();check('Shop, Horses, Visit Summoning Stall: it is in sight',await p.evaluate(active)&&free(r),r);
   for(let i=0;i<4&&await p.evaluate(active);i++){await p.keyboard.press('Escape');await wait(900);}r=await seen();check('and leaving it leads to the ranch',free(r),r);
   /* a building from the shop's new arrivals: the plots are out on the ranch, so the ranch has to be there behind the build panel */
   await shop('new','boutique');const house=await p.evaluate(()=>[...document.querySelectorAll('[data-fx^="bq:place:"]')].find(b=>/^Build/.test(b.textContent))?.dataset.fx);
   if(house){await p.locator('[data-fx="'+house+'"]').first().click();await wait(1200);const frame=()=>p.evaluate(()=>__features.renderer.info.render.frame),f0=await frame();await wait(900);const w=await p.evaluate(()=>({build:document.getElementById('buildPanel').checkVisibility(),wall:document.body.classList.contains('stall-ground')})),drawn=await frame()-f0;check('Shop, New arrivals, Build: the ranch is in sight behind the build panel',w.build&&!w.wall&&drawn>0,{...w,drawn});}
   /* the sheet of phrases open before the menu, and opened from it */
   for(const k of['shop','journey','map','horses-modal','settings']){await plain();await p.evaluate(()=>{__features.phraseBar.open();document.activeElement?.blur();});await wait(200);await openMenu(p);if(k==='horses-modal')await p.click('#stall [data-st-go="pets"]');else await p.click('#stall [data-st-go="'+k+'"]');await wait(1200);const at=await p.evaluate(SCREEN);
    const home=await away(p);check('phrases were open, then the menu and '+k+': closing it comes back to the stall',at&&home,{at,...await S(p),wall:await p.evaluate(()=>document.body.classList.contains('stall-ground'))});}
   await plain();await openMenu(p);await p.click('#stall [data-st-go="more"]');await wait(200);await p.locator('#seTiles>button[data-sem-main="chat"]').click();await wait(700);r=await seen();check('More, Say something: the sheet of phrases lies over the ranch',await p.evaluate(()=>__features.phraseBar.isOpen)&&free(r),r);
   await plain();await openMenu(p);await p.click('#stall [data-st-go="club"]');await wait(1500);await p.evaluate(()=>{__features.hidePanels();__features.phraseBar.open();});await wait(3200);r=await seen();check('phrases asked for on a club page: the ranch is in sight behind them',await p.evaluate(()=>__features.phraseBar.isOpen)&&free(r),r);
   await plain();r=await seen();check('and then the ranch goes on',free(r),r);
   /* a small box is no screen: the ranch stands behind it */
   if(await p.evaluate(()=>!!document.querySelector('#seTiles>button[data-sem-main="treasure"]'))){await openMenu(p);await p.click('#stall [data-st-go="more"]');await wait(200);await p.locator('#seTiles>button[data-sem-main="treasure"]').click();await wait(900);r=await seen();const at=await p.evaluate(SCREEN);check('More, Treasures: its box lies over the ranch',at==='dialog'&&free(r),{at,...r});check('closing it comes back to More',await away(p)&&(await S(p)).view==='more',await S(p));}
   await plain();
  }
  if(want('aisle')){
   await p.evaluate(()=>__features.hidePanels());if(!(await S(p)).on)await openMenu(p);if((await S(p)).view==='more')await p.keyboard.press('Escape');await wait(200);await p.click('#stall [data-st-go="horses"]');check('My Horses walks into the aisle',await until(p,()=>__features.stallMenu.state().view==='aisle'));
   const all=await p.evaluate(()=>[(__features.save.fresh().horses||[]).length,document.querySelectorAll('#stall .st-names button').length]);check('every horse has its name in the row',all[0]===all[1],all);
   await p.keyboard.press('ArrowRight');await wait(1800);const id=(await S(p)).sel;const was=await p.evaluate(i=>{const h=__features.save.fresh().horses.find(x=>x.id===i);return {fav:!!h.fav,name:h.name};},id);
   await p.click('#stall [data-st-act="fav"]');await wait(300);check('Favourite is kept in the save',await p.evaluate(([i,f])=>!!__features.save.fresh().horses.find(x=>x.id===i).fav!==f,[id,was.fav]));
   await p.click('#stall [data-st-act="whistle"]');await wait(300);check('Whistle picks this horse',await p.evaluate(i=>__features.save.fresh().whistleHorse===i,id));
   await p.click('#stall [data-st-act="details"]');await wait(900);check('Details and tack opens Horse Overview',await p.evaluate(SCREEN)==='care');check('closing it comes back to the aisle, to the same horse',await away(p)&&(await S(p)).view==='aisle'&&(await S(p)).sel===id,await S(p));
   await p.click('#stall [data-st-go="breeds"]');await wait(900);check('Breed collection opens',await p.evaluate(SCREEN));check('and closes back to the aisle',await away(p)&&(await S(p)).view==='aisle');
   await p.click('#stall [data-st-go="gethorse"]');await wait(1200);check('Get a new horse opens the shop',await p.evaluate(SCREEN)==='market');check('and closes back to the aisle',await away(p)&&(await S(p)).view==='aisle');
   await p.click('#stall [data-st-act="main"]');const up=await p.waitForFunction(i=>__features.horse.ridden()?.id===i&&!__features.stallMenu.state().on,id,{timeout:15000}).then(()=>true,()=>false);check('Ride saddles this horse and leaves the menu',up,await p.evaluate(()=>[__features.horse.ridden()?.id,document.body.className]));
  }
  if(want('loop')){
   await p.evaluate(()=>__features.hidePanels());const mem=()=>p.evaluate(async()=>{for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,60));}const s=__features.stallMenu.stage?.renderer.info.memory||{},w=__features.renderer.info.memory;return {mb:Math.round(performance.memory.usedJSHeapSize/1048576),stall:[s.geometries,s.textures],ranch:[w.geometries,w.textures],programs:__features.stallMenu.stage?.renderer.info.programs.length};});
   const cycle=async()=>{await openMenu(p);await until(p,()=>__features.stallMenu.state().live,8000);await wait(120);await p.keyboard.press('Escape');await until(p,()=>!__features.stallMenu.state().on);await wait(60);};
   for(let i=0;i<5;i++)await cycle();let m0=await mem();for(let i=0;i<50;i++)await cycle();let m1=await mem();console.log('     memory',JSON.stringify(m0),'->',JSON.stringify(m1));
   /* the ranch itself still fills up for a while after loading; something that is never given back goes on growing */
   if(m1.mb-m0.mb>=25||m1.ranch[0]-m0.ranch[0]>=12){m0=m1;for(let i=0;i<50;i++)await cycle();m1=await mem();console.log('     and fifty more',JSON.stringify(m1));}
   check('fifty times open and shut: nothing grows',m1.mb-m0.mb<25&&m1.stall[0]-m0.stall[0]<4&&m1.stall[1]-m0.stall[1]<4&&m1.ranch[0]-m0.ranch[0]<12&&m1.programs-m0.programs<3,{m0,m1});
   /* the aisle from end to end, again and again: the name plates and the neighbours are given back */
   const stroll=async()=>{await openMenu(p);await until(p,()=>__features.stallMenu.state().live,8000);await p.click('#stall [data-st-go="horses"]');await until(p,()=>__features.stallMenu.state().view==='aisle');await wait(1300);const n=await p.$$eval('#stall .st-names button',l=>l.length);for(let i=0;i<n;i++){await p.keyboard.press('ArrowRight');await wait(700);}for(let i=0;i<3&&(await S(p)).on;i++){await p.keyboard.press('Escape');await wait(900);}};
   await stroll();let w0=await mem();for(let i=0;i<3;i++)await stroll();let w1=await mem();const same=()=>w1.stall[0]-w0.stall[0]<4&&w1.stall[1]-w0.stall[1]<4&&w1.mb-w0.mb<25;console.log('     walks',JSON.stringify(w0),'->',JSON.stringify(w1));
   /* on a busy computer a horse may first be finished on a later walk, and brings its shapes then; what is never given back goes on growing */
   if(!same()){w0=w1;for(let i=0;i<3;i++)await stroll();w1=await mem();console.log('     and three more',JSON.stringify(w1));}
   check('three more walks down the aisle: nothing grows',same(),{w0,w1});
   const f0=await p.evaluate(()=>__features.renderer.info.render.frame);await wait(1500);check('the game still runs',await p.evaluate(()=>__features.renderer.info.render.frame)-f0>10);
  }
  if(want('still')){
   await p.evaluate(()=>{__features.hidePanels();__features.stallMenu.force('still');});await openMenu(p);await wait(900);const s=await S(p);check('without the living picture the photograph stands behind the menu',s.on&&!s.live&&await p.evaluate(()=>/still-|menu-stall\/photos\//.test(document.querySelector('#stall .st-still').style.backgroundImage)));
   await p.click('#stall [data-st-go="horses"]');check('the aisle works on the photograph',await until(p,()=>__features.stallMenu.state().view==='aisle')&&await p.locator('#stall .st-face').isVisible());await p.keyboard.press('Escape');await wait(200);await p.keyboard.press('Escape');await p.evaluate(()=>__features.stallMenu.force(null));
   /* a computer that is busy for a while: the photograph takes over, and the living picture gets a second try */
   if((await S(p)).on)await p.keyboard.press('Escape');await wait(500);await openMenu(p);const l0=await until(p,()=>__features.stallMenu.state().live,20000);await p.evaluate(()=>__features.stallMenu.tooSlow(1500));await wait(300);const s1=await S(p);await p.keyboard.press('Escape');await wait(1700);await openMenu(p);const l1=await until(p,()=>__features.stallMenu.state().live,20000);
   check('a busy computer gets the photograph for a while, then the living picture again',l0&&s1.on&&!s1.live&&!s1.broken&&l1,{l0,s1,l1});await p.evaluate(()=>__features.stallMenu.tooSlow());await wait(300);const s2=await S(p);check('the second time the photograph stays',s2.on&&!s2.live&&/too slow/.test(s2.broken||''),s2);
   for(const m of ['stall picture: this computer is busy, the still picture for a while','stall picture: too slow on this computer, the still one stays']){const i=errors.indexOf(m);if(i>=0)errors.splice(i,1);}   // one of each was provoked here; any other still counts
   await p.keyboard.press('Escape');
  }
  check('no feature reported an error',(await p.evaluate(()=>__features.errors||[])).length===0,await p.evaluate(()=>__features.errors));await p.context().close();
 }
 if(want('phone'))for(const vp of[{width:844,height:390},{width:390,height:844}]){
  const p=await boot({vp,phone:true}),n=vp.width+'x'+vp.height;await p.tap('#seMenuBtn');await until(p,()=>__features.stallMenu.state().on);await wait(500);
  const small=()=>p.evaluate(()=>{const out=[],seen=[];for(const b of document.querySelectorAll('#stall button,#seMenu .se-sheet button')){if(!b.checkVisibility({visibilityProperty:true,opacityProperty:true})||b.closest('[inert]')||b.closest('.st-names'))continue;const r=b.getBoundingClientRect();if(r.width<43.5||r.height<41.5)out.push([b.textContent.trim().slice(0,20)||b.getAttribute('aria-label'),Math.round(r.width),Math.round(r.height)]);if(r.left<-1||r.right>innerWidth+1||(r.bottom>innerHeight+1&&!b.closest('.sem-body')))out.push(['off screen',b.textContent.trim().slice(0,20)]);/* what is scrolled out of the list is cut off by it, so only the part in sight can be in the way */const c=b.closest('.sem-body')?.getBoundingClientRect(),v=c?{left:r.left,right:r.right,top:Math.max(r.top,c.top),bottom:Math.min(r.bottom,c.bottom)}:r;if(v.bottom-v.top<=0)continue;for(const [q,t] of seen){const x=Math.min(v.right,q.right)-Math.max(v.left,q.left),y=Math.min(v.bottom,q.bottom)-Math.max(v.top,q.top);if(x>3&&y>3)out.push(['overlap',t,b.textContent.trim().slice(0,20)]);}seen.push([v,b.textContent.trim().slice(0,20)]);}return out;});
  let bad=await small();check(n+': the words are big enough to touch and clear of each other',bad.length===0,bad);
  await p.tap('#stall [data-st-go="horses"]');await until(p,()=>__features.stallMenu.state().view==='aisle');await wait(400);bad=await small();check(n+': so is the aisle',bad.length===0,bad);
  await p.tap('#stall [data-st-back]');await until(p,()=>__features.stallMenu.state().view==='stall');await wait(300);await p.tap('#stall [data-st-go="more"]');await wait(400);bad=await small();check(n+': so is More',bad.length===0,bad);
  await p.tap('#seMenu .se-x');await wait(300);await p.tap('#stall [data-st-go="ride"]');check(n+': Ride closes it',await until(p,()=>!__features.stallMenu.state().on));await p.context().close();}
 check('no page errors',errors.length===0,[...new Set(errors)].slice(0,8));
 const bad=checks.filter(c=>!c.ok).length;console.log(bad?'FAILED '+bad+'/'+checks.length:'passed '+checks.length+'/'+checks.length);await b.close();process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
