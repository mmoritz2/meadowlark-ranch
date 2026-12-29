/* The second round of the safe chat, in the real page: a ranch from outside, the newest chat line, the talk button of a
   phone, club codes, an invite link that asks first, two friends with the same name, and a friend with a new name. The
   message server is a stand-in put into the page before the game loads, and every WebSocket is refused. All riders are
   made up.
   QA_PORT=8468 QA_OUT=folder [QA_PART=desk|ranch|phone] [QA_WRITE=1] node tools/qa-safe-chat-2.cjs
   QA_WRITE=1, part ranch: writes the tables of the running game to tools/fixtures/safe-chat/ranch-kinds.json. */
const QA=require('./qa-platform.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'safe-chat-2'),part=process.env.QA_PART||'all';
const KEY='starRanchFable_v1';
const horse=(id,name,o={})=>({id,name,breed:'bay-sporthorse',colors:{body:'#765035',mane:'#221b16'},horn:false,rainbow:false,stats:{speed:3,stamina:3,jump:3,accel:3,agility:3},sxp:{},level:4,xp:10,bond:60,needs:{hunger:90,thirst:90,clean:90,happy:90},foal:false,tack:null,...o});
const ranch=(o={})=>({v:2,pid:'MR-QAWILLOW',ranchName:'Willow Ranch',playerName:'Willow',founded:Date.now()-9e8,coins:2750,gems:12,items:{carrot:10,apple:2,hay:3},nextId:4,horses:[horse(1,'Bramble'),horse(2,'Mein Pferd'),horse(3,'Honey')],decor:[],projects:{},trophies:{},wild:null,wildTrust:0,muted:true,
 lastSeen:Date.now(),lastDaily:'',questDate:'',quests:[],totalRaces:3,started:true,rider:{made:true},club:'mr-willow-1',clubPriv:'mr-willow-1',ridingClub:'mr-willow-1',friends:{Star:Date.now()},...o});
const BAD='call me 0612345678 <img src=x onerror=alert(1)>';
const evil=()=>ranch({safeNames:1,pid:BAD,playerName:BAD,ranchName:BAD,coins:99999,horses:[horse(1,BAD),horse(2,'Clover')],club:'mr-stranger-1',clubPriv:'mr-stranger-1',ridingClub:'mr-stranger-1',friends:{Tom:1},blocked:{},inbox:[{id:'hello-1',t:Date.now(),from:BAD,title:BAD,body:BAD,r:{c:50},claimed:false}],
 clubNotice:{t:BAD,by:BAD,at:Date.now()},chatLog:[{n:BAD,t:BAD,at:Date.now()}]});
/* A stranger's ranch in which every text, every number and every place holds an attempt: words that look like an id, ids of
   ours put together, telephone numbers whole and in pieces. Names are left out of it: each horse has a breed of the game,
   all of them, and one breed that does not exist. */
let nth=0;const mark=()=>['write-me:come-to-mr-evil-1','come-to-my-club-mr-evil-2','callme/mr-evil|3','snap:Luna1','come|house|photo','061234:5678'][nth++%6]+nth%100;
const BAD_TEXT='evil|callme|write-me|come-to|snap:|come[|]house|061234|612[,. ]?345';
function poison(v,top){
 if(typeof v==='string')return mark();if(typeof v==='number')return 612345678;if(Array.isArray(v))return [...v.map(x=>poison(x)),...v.some(x=>x&&typeof x==='object')?[]:[mark(),'come','house']];if(!v||typeof v!=='object')return v;
 const o={},first=Object.keys(v)[0];for(const k of Object.keys(v))o[k]=poison(v[k]);if(first!==undefined&&!top){o[mark()]=JSON.parse(JSON.stringify(v[first]));o.photo=1;}return o;
}
function strange(rich,breeds){
 const one=rich.horses[0],s={...rich,horses:[...breeds,'x'].map(()=>one),tack:rich.tack.slice(0,40),decor:rich.decor.slice(0,20)},e=poison(s,true);e.v=2;
 e.horses.forEach((h,i)=>{h.breed=breeds[i]||'x';h.name='Mijn '+i;h.genes={E:['come','house'],A:['talk','photo'],D:['061234','5678']};h.coatLabel='snap:Luna524';h.id=i+1;});e.pass.key='snap:Luna388';return e;
}
const code=s=>Buffer.from(JSON.stringify(s)).toString('base64');
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await QA.chromium.launch({headless:true,args:QA.gpuArgs()}),errors=[],checks=[],asked=[],T0=Date.now();
 const check=(v,label,more)=>{checks.push(!!v);console.log('['+((Date.now()-T0)/1000|0)+'s] '+(v?'ok   ':'FAIL ')+label+(v||more===undefined?'':'  '+JSON.stringify(more).slice(0,900)));};
 async function open(options,save,query){
  const ctx=await browser.newContext(options),page=await ctx.newPage();
  const at=()=>'['+((Date.now()-T0)/1000|0)+'s] ';page.on('pageerror',e=>errors.push(at()+e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|status of 404/.test(m.text()))errors.push(at()+m.text());});page.on('dialog',d=>{asked.push(d.message());d.accept();});
  await page.routeWebSocket('**',ws=>ws.close());
  await page.addInitScript(([KEY,save])=>{
   /* The game drops its address line when a ranch is loaded. The test keeps its own mark there, or it could not look inside. */
   const put=history.replaceState.bind(history);history.replaceState=(a,b,u)=>put(a,b,u===location.pathname?u+'?qa=safe-chat-2&feast=off':u);if(!location.search.includes('qa'))put(null,'',location.pathname+'?qa=safe-chat-2&feast=off');   // the winter feast lays its invitation over the buttons this test presses
   if(!localStorage.getItem('qaSeed')){localStorage.setItem('qaSeed','1');localStorage.setItem(KEY,save);}
   window.__atStart=localStorage.getItem(KEY);                                     // the ranch as it was loaded, before the game touches it
   const fits=(f,t)=>{f=f.split('/');t=t.split('/');for(let i=0;i<f.length;i++){if(f[i]==='#')return true;if(t[i]===undefined||(f[i]!=='+'&&f[i]!==t[i]))return false;}return f.length===t.length;};
   const kept=window.__kept={};                                                   // topic -> the last row, as the real server keeps it
   const B=window.__broker={sent:[],filters:[],say(topic,m){const p=JSON.stringify(m);if(B.filters.some(f=>fits(f,topic)))B.hear?.(topic,{toString:()=>p});}};
   window.mqtt={connect(){B.filters=[];const on={},c={connected:false,on(k,f){on[k]=f;return c;},subscribe(f){const add=[].concat(f);B.filters.push(...add);setTimeout(()=>{if(c.connected)for(const [t,m] of Object.entries(kept))if(add.some(f=>fits(f,t)))B.hear?.(t,{toString:()=>JSON.stringify(m)});},20);},
     publish(t,p,o){const m=p===''?null:JSON.parse(p);B.sent.push({topic:t,m:m||{}});if(o?.retain){if(m)kept[t]=m;else delete kept[t];}},end(){c.connected=false;}};
    B.drop=()=>{c.connected=false;B.filters=[];on.close&&on.close();};B.back=()=>{c.connected=true;on.connect&&on.connect();};B.hear=(t,p)=>on.message&&on.message(t,p);setTimeout(()=>{c.connected=true;on.connect&&on.connect();},50);return c;}};
   /* Made-up riders who stay beside the player for as long as they are in the list. */
   const R=window.__riders={};setInterval(()=>{const G=window.__features,c=G?.net?.net?.club,p=G?.horse?.player?.pos;if(!c||!p)return;const h=G.horse.player.h??G.horse.player.heading??0;for(const [id,r] of Object.entries(R))B.say('srf1/'+c+'/pos',{id,n:r.n,x:p.x+r.x,z:p.z+r.z,h,sp:0,b:'bay',hn:'Comet'});},400);
   window.__line=(id,n,ph)=>B.say('srf1/'+__features.net.net.club+'/chat',{id,n,t:'',ph,mid:id+Math.random(),at:Date.now()});
  },[KEY,JSON.stringify(save)]);
  const P={page,ctx,ev:(f,a)=>page.evaluate(f,a),wait:n=>page.waitForTimeout(n),shot:n=>page.screenshot({path:path.join(out,n+'.png')}),save:()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY),
   /* On a busy computer the mountains sometimes do not finish, and the page says so. Then the test does what a child does: "Retry loading". Each of these starts is printed. */
   ready:async()=>{for(let i=0;;i++){const how=await page.waitForFunction(()=>document.querySelector('#load.load-failed')?'failed':window.__features?.phraseBar&&window.__features.clubHub&&!document.getElementById('load')?'ready':'',null,{timeout:480000}).then(h=>h.jsonValue());
    if(how==='ready'||i>2)return;const why=errors.filter(e=>/landscape could not finish|network error/.test(e));for(const e of why)errors.splice(errors.indexOf(e),1);console.log(at()+'     a start that failed: '+why.join(' | ').slice(0,200)+' - Retry loading');await Promise.all([page.waitForEvent('load',{timeout:300000}),page.locator('#loadRetry').click()]);}},
   askText:()=>page.evaluate(()=>document.getElementById('askFirst')?.innerText||''),yes:()=>page.locator('#askFirst button.yes').click(),no:()=>page.locator('#askFirst button.no').click(),
   calm:()=>page.evaluate(()=>{const G=__features;try{G.wardrobe.closeChar();}catch(e){}G.hidePanels?.();G.clubHub.close();}),
   on:()=>page.waitForFunction(()=>window.__features?.net.net.client?.connected,null,{timeout:60000})};
  await page.goto(QA.BASE+'/ranch3d.html?qa=safe-chat-2&feast=off'+(query||''),{timeout:300000});await P.ready();return P;
 }
 const step=async(P,name,f)=>{try{await f();}catch(e){check(false,name+' stopped: '+String(e.message).split('\n').slice(0,2).join(' '));await P?.shot('stopped-'+name.replace(/\W+/g,'-')).catch(()=>{});}};
 const NICE=['Ada','Star','Comet','Willow','Clover','Maple','Robin','Hazel','Pearl','Aspen','Fern','Ivy'];
 try{
  if(part==='all'||part==='desk'){
   const P=await open({viewport:{width:1440,height:900}},ranch(),'&club=mr-bella-01'),{page,ev,wait,shot}=P;
   await step(P,'link',async()=>{                                                      // E
    await page.waitForSelector('#askFirst',{timeout:20000});await P.on();await wait(1500);const text=await P.askText();await shot('E-link-computer');
    const before=await P.save(),room=await ev(()=>__features.net.net.club);
    check(/Ride with this club\?/.test(text)&&/Only say yes if a friend sent you the link\./.test(text)&&before.club==='mr-willow-1'&&before.ridingClub==='mr-willow-1'&&room==='mr-willow-1'&&!await ev(()=>__broker.filters.some(f=>f.includes('bella'))),'An invite link asks, and until then she stays in her own club',{text,club:before.club,room});
    const pos=await ev(()=>{const p=__features.horse.player.pos;return [p.x,p.z,document.activeElement.className];});await page.keyboard.down('KeyW');await wait(900);await page.keyboard.up('KeyW');const now=await ev(()=>{const p=__features.horse.player.pos;return [p.x,p.z];});
    check(pos[2]==='no'&&Math.hypot(pos[0]-now[0],pos[1]-now[1])<.3,'The question waits with "No" chosen, and the horse stands still',{pos,now});
    await page.keyboard.press('Escape');await wait(400);const after=await P.save();
    check(!await P.askText()&&after.club==='mr-willow-1'&&!after.clubRecords?.['mr-bella-01']&&!page.url().includes('club='),'No leaves everything as it was, and a reload does not ask again',{club:after.club,url:page.url()});
    await ev(()=>__features.clubHub.invited('mr-bella-01'));await P.yes();await wait(900);await P.on();const joined=await P.save();
    check(joined.ridingClub==='mr-bella-01'&&await ev(()=>__features.net.net.club)==='mr-bella-01','Yes takes her to her friend\'s club',joined.ridingClub);
    for(const bad of ['Meadowlark Commons','meadowlark-c0mm0ns','https://x.example/?club=meadowlarkcommons']){await ev(b=>__features.clubHub.invited(b),bad);await wait(120);const t=await P.askText();check(/This room is closed/.test(t)&&!/Yes/.test(t)&&(await P.save()).ridingClub==='mr-bella-01','A link to the old open room is refused: '+bad,t);await P.no();}
   });
   await step(P,'codes',async()=>{                                                     // D
    await P.calm();for(const bad of ['Meadowlark Commons','meadowlark.c0mm0ns','MEADOW LARK COMMONS']){await ev(()=>__features.clubHub.open('join'));await page.locator('#chJoinForm [name=code]').fill(bad);await page.locator('#chJoinForm button').click();await wait(250);
     const t=await P.askText();check(/That was the old room for everybody/.test(t)&&(await P.save()).ridingClub==='mr-bella-01','Refused with a kind sentence: '+bad,t);if(bad.includes('c0'))await shot('D-old-room-computer');await P.no();}
    await page.locator('#chJoinForm [name=code]').fill('pony');await page.locator('#chJoinForm button').click();await wait(300);const text=await P.askText();await shot('D-easy-code-computer');
    check(/easy to guess/.test(text)&&/Give me a surprise code/.test(text)&&(await P.save()).ridingClub==='mr-bella-01','An everyday word is asked about first',text);
    await P.yes();await wait(900);check((await P.save()).ridingClub==='pony','A friend\'s everyday code still works');
    await ev(()=>__features.clubHub.open('join'));await page.locator('#chJoinForm [name=code]').fill('horses');await page.locator('#chJoinForm button').click();await page.locator('#askFirst button.more').click();await wait(900);const own=(await P.save()).ridingClub;await shot('D-surprise-computer');
    check(/^mr-[a-z0-9]+-[a-z0-9]{4,}$/.test(own)&&(await page.locator('.cj-code').innerText())===own,'A surprise code makes a club of her own',own);
    asked.length=0;await page.locator('#chJoinForm [name=code]').fill('mr-abc12345');await page.locator('#chJoinForm button').click();await page.locator('#calmAsk.on .caYes').waitFor({timeout:20000});const calm=await page.locator('#calmAsk').innerText(),until=(await P.save()).ridingClub;await page.locator('#calmAsk .caYes').click();await wait(900);
    check(/Join this club\?/.test(calm)&&until===own&&(await P.save()).ridingClub==='mr-abc12345'&&!asked.length&&!await page.locator('#askFirst').count(),'A good code asks once, on the calm card, and goes the way it always went',{calm,until,asked});
    await P.calm();await ev(()=>__features.ui.openOnline());await wait(300);await page.locator('#pclub').fill('Meadowlark Commons').catch(()=>{});await ev(()=>{const e=document.getElementById('pclub');e.value='Meadowlark Commons';document.getElementById('netGo').click();});await wait(300);check(/This room is closed/.test(await P.askText())&&(await P.save()).club==='mr-abc12345','The old panel refuses it too');await P.no();await P.calm();
   });
   await step(P,'names',async()=>{                                                     // F
    await P.on();await ev(()=>{__riders.pluna1={n:'Luna',x:2.4,z:-5};__riders.pluna2={n:'Luna',x:-2.4,z:-5};});await wait(2500);
    const here=await ev(()=>Object.entries(__features.net.remotes).map(([id,r])=>[id,r.name]).sort());check(JSON.stringify(here)==='[["pluna1","Luna"],["pluna2","Luna 2"]]','Two friends called Luna are both here',here);
    await ev(()=>{__line('pluna1','Luna',1);__line('pluna2','Luna',22);});await wait(500);const feed=await ev(()=>[...document.querySelectorAll('#chatFeed div')].map(d=>d.textContent));check(feed.some(t=>/^Luna: /.test(t))&&feed.some(t=>/^Luna 2: /.test(t)),'Their lines carry two names',feed);await shot('F-two-lunas-computer');
    await ev(()=>{__broker.sent.length=0;const r=__features.clubFriends.request('Luna 2');window.__req=r;});await wait(300);const fr=await ev(()=>({r:window.__req,m:__broker.sent.filter(x=>x.m.fr).at(-1)?.m,out:__features.save.fresh().friendReq?.out}));check(fr.m?.fr.toId==='pluna2'&&fr.m.fr.to==='Luna'&&fr.out?.['Luna 2']&&!fr.out.Luna,'A friend request goes to the second one only',fr);
    await ev(()=>__features.clubHub.open('friends'));await wait(300);await shot('F-friends-computer');await P.calm();
    await ev(()=>__features.phraseBar.open('riders'));await wait(300);await shot('F-riders-computer');await page.locator('#chatBar [data-care="block"][data-name="Luna 2"]').click();await wait(900);
    let s=await P.save(),now=await ev(()=>Object.values(__features.net.remotes).map(r=>r.name));check(s.blocked['Luna 2']&&!s.blocked.Luna&&s.blockedIds.pluna2&&!s.blockedIds.pluna1&&now.join()==='Luna','Blocking the second one leaves the first',{now,blocked:s.blocked,ids:s.blockedIds});await shot('F-one-blocked-computer');
    await page.locator('#chatBar [data-care="unblock"][data-name="Luna 2"]').click();await wait(1200);now=await ev(()=>Object.values(__features.net.remotes).map(r=>r.name).sort());check(now.join()==='Luna,Luna 2','Unblocked, she is back under her own name',now);await ev(()=>__features.phraseBar.close());
    await ev(()=>{__riders.pluna1.n='Comet';});await wait(1500);now=await ev(()=>Object.values(__features.net.remotes).map(r=>r.name).sort());check(now.join()==='Comet,Luna 2','When one picks another name, the other keeps hers',now);
   });
   await step(P,'a new name',async()=>{                                                // a friend picks another name, and the server keeps her rows from before
    await ev(()=>{for(const k of Object.keys(__riders))delete __riders[k];const c=__features.net.net.club;
     window.__calls=[];const t=document.getElementById('toasts');new MutationObserver(()=>{const x=(t.textContent.match(/Your friend .* is called .* now/)||[])[0];if(x&&__calls.at(-1)!==x)__calls.push(x);}).observe(t,{childList:true,characterData:true,subtree:true,attributes:true});
     window.__names=[];setInterval(()=>{const n=__features.net.remotes.pstar?.name;if(n&&__names.at(-1)!==n)__names.push(n);},60);
     window.__rows=n=>{for(const k of ['dist','jumps','wins','tame'])__kept['srf1/'+c+'/lb/'+k+'/'+n+'~pstar']={id:'pstar',n,v:98765};__kept['srf1/'+c+'/ranch/'+n+'~pstar']={id:'pstar',n,pts:3,lk:0,rn:'Meadowlark Ranch',d:[]};};
     __rows('Star');__riders.pstar={n:'Star',x:2.6,z:-5};});
    const again=async()=>{await ev(()=>{__broker.drop();});await wait(700);await ev(()=>__broker.back());await wait(2600);},state=()=>ev(()=>({names:__names,calls:__calls,friends:Object.keys(__features.save.fresh().friends),book:__features.net.riderNames.nameOf('pstar')}));
    await again();let v=await state();check(v.names.join()==='Star'&&!v.calls.length&&v.friends.includes('Star'),'A friend is here, with her rows on the server',v);
    await ev(()=>{__rows('Copper');__riders.pstar.n='Copper';});await page.waitForFunction(()=>__calls.length,null,{timeout:40000}).catch(()=>{});await shot('H-new-name-computer');v=await state();
    check(v.names.join()==='Star,Copper'&&v.calls.join()==='Your friend Star is called Copper now'&&v.friends.includes('Copper')&&!v.friends.includes('Star'),'She picks a new name: said once, and the friendship goes along',v);
    for(let i=0;i<4;i++)await again();v=await state();const rows=await ev(()=>Object.keys(__kept).filter(k=>k.includes('Star~pstar')).length);
    check(rows===5&&v.names.join()==='Star,Copper'&&v.calls.length===1&&v.friends.includes('Copper')&&v.book==='Copper','Four more connects with her old rows still there: she stays Copper, and nothing is said again',{...v,rows});
    await ev(()=>__features.ui.openLB());await wait(500);const board=await ev(()=>document.getElementById('lbPanel').innerText),rowsOf=n=>board.split('\n').filter(l=>l.trim()===n).length;await shot('H-board-computer');check(rowsOf('Copper')>1&&!rowsOf('Star'),'On the boards she stands once, under her new name',{copper:rowsOf('Copper'),star:rowsOf('Star'),board:board.slice(0,300)});await P.calm();
    await ev(()=>{__calls.length=0;});await page.reload({timeout:300000});await P.ready();await P.on();                       // the next day: only the rows are there, then she rides in
    await ev(()=>{const c=__features.net.net.club;for(const n of ['Copper','Star']){for(const k of ['dist','jumps','wins','tame'])__broker.say('srf1/'+c+'/lb/'+k+'/'+n+'~pstar',{id:'pstar',n,v:4321});__broker.say('srf1/'+c+'/ranch/'+n+'~pstar',{id:'pstar',n,pts:3,lk:0,rn:'Meadowlark Ranch',d:[]});}
     window.__names=[];window.__said=[];setInterval(()=>{const n=__features.net.remotes.pstar?.name;if(n&&__names.at(-1)!==n)__names.push(n);const x=(document.getElementById('toasts').textContent.match(/is called .* now/)||[])[0];if(x)__said.push(x);},60);__riders.pstar={n:'Copper',x:2.6,z:-5};});
    await wait(6000);v=await ev(()=>({names:__names,said:__said,friends:Object.keys(__features.save.fresh().friends)}));check(v.names.join()==='Copper'&&!v.said.length&&v.friends.includes('Copper'),'The next day she is Copper from the first moment',v);await shot('H-next-day-computer');
    await ev(()=>{delete __riders.pstar;});await wait(500);
   });
   await step(P,'lines',async()=>{                                                     // B
    const look=()=>ev(()=>{const f=document.getElementById('chatFeed'),b=f.getBoundingClientRect(),l=f.lastElementChild?.getBoundingClientRect();return {n:f.children.length,top:Math.round(f.scrollTop),end:Math.round(f.scrollHeight-f.clientHeight),last:f.lastElementChild?.textContent,seen:!!l&&l.bottom<=b.bottom+3&&l.top>=b.top-3,over:f.scrollHeight>f.clientHeight};});
    for(let i=0;i<26;i++){await ev(([i,n])=>__line('pf'+i,n,1+i%7),[i,NICE[i%NICE.length]]);await wait(30);}await wait(300);let a=await look();await shot('B-newest-computer');check(a.over&&a.seen&&a.end-a.top<4,'After 26 lines the newest one is in sight',a);
    const box=await page.locator('#chatFeed').boundingBox(),dist=await ev(()=>__features.world.camOrbit.dist);await page.mouse.move(box.x+60,box.y+box.height/2);await page.mouse.wheel(0,-160);await wait(400);const b=await look();const first=()=>ev(()=>{const f=document.getElementById('chatFeed'),t=f.getBoundingClientRect().top,d=[...f.children].find(x=>x.getBoundingClientRect().bottom>t+4);return [d.textContent,Math.round(d.getBoundingClientRect().top-t)];});
    check(b.top<a.top-60,'The mouse wheel rolls back to older lines',b);const was=await first();for(let i=0;i<3;i++)await ev(i=>__line('pg'+i,'Ada',20+i),i);await wait(400);const c=await look();check(JSON.stringify(await first())===JSON.stringify(was)&&!c.seen,'New lines do not pull her away while she reads',{was,is:await first()});await shot('B-reading-computer');
    check(Math.abs(await ev(()=>__features.world.camOrbit.dist)-dist)<.4,'The camera does not zoom meanwhile');
    await page.mouse.wheel(0,4000);await wait(300);await ev(()=>__line('ph1','Robin',5));await wait(300);check((await look()).seen,'Back at the end she follows again');
    await ev(()=>document.body.classList.add('freecam'));for(let i=0;i<4;i++)await ev(i=>__line('pi'+i,'Fern',10+i),i);await ev(()=>document.body.classList.remove('freecam'));await wait(400);a=await look();check(a.seen,'Lines that came during photo mode do not leave her behind',a);
   });
   await P.ctx.close();
  }
  if(part==='all'||part==='ranch'){                                                    // A
   const P=await open({viewport:{width:1440,height:900}},ranch(),'&import='+encodeURIComponent(code(evil()))),{page,ev,wait,shot}=P;let mine=null;
   await step(P,'import',async()=>{
    await page.waitForSelector('#askFirst',{timeout:20000});await wait(1200);const text=await P.askText();await shot('A-question-computer');mine=await P.save();
    check(/This REPLACES the ranch on this device\./.test(text)&&/3 horses/.test(text)&&/2 horses and 100,000 coins/.test(text)&&!/ID|0612|img/.test(text)&&/bring it back/.test(text)&&!await page.locator('#askFirst input').isChecked(),'The question says plainly what happens, and shows no words of the maker',text);
    check(mine.horses.length===3&&mine.horses[1].name==='Mein Pferd'&&mine.coins<9999,'Nothing has changed yet');await P.no();await wait(300);check((await P.save()).horses.length===3&&!page.url().includes('import='),'No keeps the ranch');
    await ev(b=>__features.account.importBlob(b),code(evil()));await Promise.all([page.waitForEvent('load',{timeout:300000}),P.yes()]);await P.ready();await page.waitForSelector('#askFirst',{timeout:30000});
    const offer=await P.askText();await shot('A-loaded-computer');const s=await P.save(),all=JSON.stringify(s);
    check(s.coins>=99999&&s.horses.length===2&&s.horses[1].name==='Clover','The horses and coins of the code are here',{coins:s.coins,h:s.horses.map(h=>h.name)});
    check(!/0612|onerror|call me/i.test(all)&&s.pid===mine.pid&&s.playerName==='Willow'&&s.club==='mr-willow-1'&&s.ridingClub==='mr-willow-1'&&s.friends.Star&&!s.friends.Tom&&!/stranger/.test(all),'Not one word of the maker, no club, friend or name of hers',{pid:s.pid,name:s.playerName,club:s.club,friends:s.friends,ranch:s.ranchName});
    const letter=(s.inbox||[]).find(x=>x.title==='A parcel for the ranch');check(letter&&!/hello/.test(letter.id)&&letter.body===''&&letter.r.c===50,'The letter keeps its parcel and loses its words',letter);
    check(/Bring my ranch back/i.test(offer)&&offer.includes('3 horses and '+mine.coins.toLocaleString('en-US')+' coins'),'She can have her own ranch back at once',offer);await P.no();await wait(300);
    await ev(()=>{const G=__features;G.ui.open('settingsPanel');});await wait(400);await page.locator('#keptRanches').scrollIntoViewIfNeeded().catch(()=>{});if(!await page.locator('#keptRanches').isVisible().catch(()=>false)){await page.locator('#settingsPanel [data-fx$=":account"],#settingsPanel [data-fx*="account"]').first().click();await wait(300);await page.locator('#keptRanches').scrollIntoViewIfNeeded();}await shot('A-settings-computer');
    await page.locator('#keptRanches button').first().click();await wait(300);await shot('A-bring-back-computer');await Promise.all([page.waitForEvent('load',{timeout:300000}),P.yes()]);await P.ready();await wait(3500);
    const back=await P.save();check(JSON.stringify(back.horses.map(h=>[h.name,h.level,h.breed]))===JSON.stringify(mine.horses.map(h=>[h.name,h.level,h.breed]))&&back.coins>=2750&&back.coins<9999&&back.pid===mine.pid&&back.club===mine.club&&!await P.askText(),'Her own ranch is back, horses and coins and club',{h:back.horses.map(h=>h.name),coins:back.coins});
   });
   const {richRanch}=await import('./fixtures/safe-chat/rich-ranch.mjs'),{shapeRanch,DEVICE_KEYS}=await import('../assets/ranch-shape.mjs'),{SOCIAL_KEYS}=await import('../assets/safe-import.mjs');
   const live=await ev(async m=>{const k=(await import(new URL('assets/'+m,location.href).href)).kindsOf(__features);return Object.fromEntries(Object.entries(k).map(([n,s])=>[n,Object.fromEntries([...s.entries()])]));},/ranch-shape\.mjs\?v=[\w-]+/.exec(fs.readFileSync(path.join(__dirname,'../assets/features/account-economy.js'),'utf8'))[0]);
   const list=o=>JSON.stringify(Object.fromEntries(Object.entries(o).map(([n,v])=>[n,Object.entries(v).every(([a,b])=>a===b)?Object.keys(v):Object.entries(v)]))),kinds=Object.fromEntries(Object.entries(live).map(([n,v])=>[n,new Map(Object.entries(v))]));
   /* All breeds, and of the many coats and trimmings one of each sort: a hundred horses is what a browser without a screen can carry. */
   const rich=JSON.parse(JSON.stringify(richRanch(kinds))),seen=new Set(),sort=h=>JSON.stringify([!!h.variant,!!h.coatLabel,!!h.coat,!!h.wild,!!h.acc,!!h.fx]);rich.horses=rich.horses.filter((h,i)=>i<104||!seen.has(sort(h))&&seen.add(sort(h)));
   await step(P,'the tables',async()=>{                                                // what the node test takes for the game is the game
    const file=path.join(__dirname,'fixtures/safe-chat/ranch-kinds.json');if(process.env.QA_WRITE)fs.writeFileSync(file,list(live).replaceAll('],"','],\n"')+'\n');
    const kept=JSON.parse(fs.readFileSync(file,'utf8')),now=JSON.parse(list(live)),same=l=>JSON.stringify(l?.map(x=>x[0]==='gt'?'gt':x).sort()),other=Object.keys({...kept,...now}).filter(k=>k!=='season'&&same(kept[k])!==same(now[k]));      // the trials "gt" have another name in every season
    check(!other.length&&Object.values(live).every(v=>Object.keys(v).length),'The '+Object.keys(live).length+' tables of the node test are the ones of the running game (else: QA_WRITE=1)',other);
   });
   await step(P,'a ranch full of words',async()=>{                                     // every text and every place in it is an attempt; every breed is real
    const breeds=Object.keys(live.breed),e=strange(rich,breeds),planted=JSON.stringify(e).match(new RegExp(BAD_TEXT,'g')).length;
    // (names and values only: `attributes` makes an object of its own for each one, and with a hundred horses on the page, four times a second, that filled the memory of the page now and then)
    await P.ctx.addInitScript(BAD_TEXT=>{const hit=window.__evil=new Set(),bad=new RegExp(BAD_TEXT,'i'),f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...r){if(bad.test(t))hit.add('drawn: '+t);return f.call(this,t,...r);};
     setInterval(()=>{if(!document.body)return;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);while(w.nextNode()){const n=w.currentNode;if(n.nodeType===3){if(bad.test(n.data)&&!/SCRIPT|STYLE/.test(n.parentElement?.tagName))hit.add((n.parentElement?.closest('[id]')?.id||'')+': '+n.data.trim().slice(0,90));}else for(const a of n.getAttributeNames()){const v=n.getAttribute(a);if(!/^data:image\/\w+;base64,[\w+/=]*$/.test(v)&&bad.test(v))hit.add(a+': '+v.slice(0,90));}}},250);},BAD_TEXT);
    await ev(b=>__features.account.importBlob(b),code(e));await Promise.all([page.waitForEvent('load',{timeout:300000}),P.yes()]);await P.ready();await page.waitForSelector('#askFirst',{timeout:30000});await P.no();
    const s=await P.save(),here=s.horses.map(h=>h.breed),lost=breeds.filter((b,i)=>here[i]!==b);
    check(breeds.length>90&&s.horses.length===breeds.length+1&&!lost.length&&breeds.includes(here.at(-1)),'All '+breeds.length+' breeds of the game come in as what they are',{lost,last:here.at(-1),n:here.length});
    check(planted>9000&&!new RegExp(BAD_TEXT,'i').test(JSON.stringify(s)),'None of the '+planted+' planted texts and numbers is in the save',(JSON.stringify(s).match(new RegExp('.{60}('+BAD_TEXT+').{30}','gi'))||[]).slice(0,5));
    const opened=await ev(async()=>{const G=__features,w=n=>new Promise(r=>setTimeout(r,n)),log=[];let tabs=0;
     const walk=async root=>{for(let i=0;i<30;i++){const b=[...root.querySelectorAll('button,[role=tab]')].find(b=>b.getClientRects().length&&!b.dataset.qa&&/tab/i.test((b.dataset.fx||'')+(b.getAttribute('role')||'')+b.className+(b.dataset.tab||'')+(b.dataset.chub||'')));if(!b)break;b.dataset.qa=1;tabs++;try{b.click();}catch(e){log.push(e.message);}await w(300);}};
     const ids=[...new Set([...Object.keys(G.ui.defs||{}),...[...document.querySelectorAll('[id$=Panel],[id$=panel]')].map(e=>e.id)])];
     for(const id of ids){try{G.ui.open(id);}catch(e){log.push(id+': '+e.message);continue;}await w(320);const p=document.getElementById(id);if(p)await walk(p);}G.hidePanels?.();
     for(const f of ['openShop','openCare','openEvents','openStable','openQuests','openOnline','openLB','openBuild']){try{G.ui[f]();await w(320);const p=[...document.querySelectorAll('[id$=Panel]')].find(e=>e.getClientRects().length);if(p)await walk(p);}catch(e){log.push(f+': '+e.message);}G.hidePanels?.();}
     for(const t of ['home','rally','activities','friends','rewards','earn','rankings','members','manage','join','chat']){G.clubHub.open(t);await w(320);}G.clubHub.close();return {panels:ids.length,tabs,log};});
    const seen=await ev(()=>[...__evil]);check(opened.panels>15&&opened.tabs>40&&!opened.log.length&&!seen.length,'Every panel and tab opened ('+opened.panels+' and '+opened.tabs+'): not one of those words is on the screen',{seen:seen.slice(0,12),log:opened.log});
    for(const [name,f] of [['sheet',()=>__features.ui.open('sheetPanel')],['stable',()=>__features.ui.openStable()],['season',()=>__features.ui.open('seasonPanel')],['boards',()=>__features.ui.openLB()]]){await P.calm();await ev(f);await wait(700);await shot('I-strange-'+name+'-computer');}await P.calm();
    await ev(()=>__features.ui.open('settingsPanel'));await wait(400);if(!await page.locator('#keptRanches').isVisible().catch(()=>false)){await page.locator('#settingsPanel [data-fx$=":account"],#settingsPanel [data-fx*="account"]').first().click();await wait(300);}
    await page.locator('#keptRanches button').first().click();await wait(300);await Promise.all([page.waitForEvent('load',{timeout:300000}),P.yes()]);await P.ready();await wait(2500);check((await P.save()).horses.some(h=>h.name==='Mein Pferd'),'And her own ranch comes back');
   });
   await step(P,'own backup',async()=>{
    await ev(()=>__features.save.sync(s=>{s.items.carrot=7;s.story.done=s.story.done||{};s.friends['Luna 2']=1;
     /* What a child has after some weeks: a bred foal, wild horses, coats, climbed rocks, photo weeks, records, keys of her own and letters. */
     const [a,b,c]=s.horses,AT=Date.now()-864e5,D=new Date(AT).toDateString();Object.assign(a,{coatLabel:'Bay Dun Tobiano (mutation)',coatHow:'mutation',newCoat:true});Object.assign(b,{breed:'appaloosa',src:'wild',wild:{since:AT,breed:'appaloosa',coat:'Brindle Gold'},exclusive:'🏅 A champion week on the weekly board'});if(c)Object.assign(c,{breed:'appaloosa',variant:'Canyon Dun',src:'wild',stray:true,name:'Star 2016'});
     s.coatsFound={...s.coatsFound,'Bay Dun':2,'Bay Dun Tobiano (mutation)':1,'Black Roan':1,'Chestnut Leopard':1,'Palomino Blanket':1};Object.assign(s.treasure,{climbed:{'-120,45':1,'33,-7':1,'61,20':1,'-88,-140':1},swimM:512.375});s.photoHist=[{week:'2026-50',place:1,theme:'Long Shadows',score:88},{week:'2026-49',place:2,theme:'Lantern Light',score:71}];
     s.story.told=['Ask Ada in Cottonwood'];s.bounty={...s.bounty,key:D,done:[D+'#0',D+'#2']};s.keymap={whistle:'Comma'};const layout='fence:120.5,-44.0|gate:-3.2,118.4';s.ranchRush={version:1,records:{...s.ranchRush?.records,'rush-river':{plays:3,bestScore:840,bestTime:61.234,medal:'gold',bestCombo:7,splits:[20.1,40.2],layout,lastRunId:'mxzs69-1-a8f3k2'}}};
     (s.inbox=s.inbox||[]).push({id:'horse-2-duskmustang:2026-12-21',t:AT,from:'Meadowlark Ranch',title:'🐴 '+b.name+' has come to the ranch',body:'🏅 A champion week on the weekly board: '+b.name+' the Dusk Mustang.',r:null,open:null,claimed:false});}));const was=await P.save(),blob=await ev(()=>__features.account.exportBlob());
    await ev(()=>__features.save.sync(s=>{s.horses.splice(1,1);s.coins=1;s.items.carrot=0;s.friends={};s.club='mr-other-9';}));
    await ev(b=>__features.account.importBlob(b),blob);await page.locator('#askFirst input').check();await wait(200);await shot('A-own-ticked-computer');const text=await P.askText();check(text.includes(was.pid),'A real ID is shown',text);
    await Promise.all([page.waitForEvent('load',{timeout:300000}),P.yes()]);await P.ready();const s=await P.save();
    const sent=JSON.parse(Buffer.from(blob,'base64').toString('utf8')),came=await ev(()=>JSON.parse(__atStart)),apart=(a,b,at='',out=[])=>{if(a&&b&&typeof a==='object'&&typeof b==='object')for(const k of new Set([...Object.keys(a),...Object.keys(b)]))apart(a[k],b[k],at+'.'+k,out);else if(a!==b)out.push(at+' '+JSON.stringify(a)+' > '+JSON.stringify(b));return out;};
    const own=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!SOCIAL_KEYS.includes(k)&&!['safeNames','_outside'].includes(k))),other=apart(own(sent),own(came));check(Object.keys(own(sent)).length>100&&!other.length,'Every place of her own ranch is letter for letter what she took along ('+Object.keys(own(sent)).length+' parts)',other.slice(0,12));
    const pick=x=>JSON.stringify({h:x.horses.map(h=>[h.id,h.name,h.level,h.breed,h.gear||{}]),i:x.items,t:x.tack.map(t=>[t.id,t.name]),st:[x.story.idx,x.story.prog,x.story.era],pid:x.pid,n:x.playerName,c:x.club,f:Object.keys(x.friends).sort(),r:x.ranchName});
    check(pick(s)===pick(was)&&Math.abs(s.coins-was.coins)<500,'Her own backup comes back whole: horses, names, coins, items, story, club and friends',[pick(was),pick(s),was.coins,s.coins]);
   });
   await P.ctx.close();
   const Q=await open({viewport:{width:1440,height:900}},ranch());                      // a page of its own: ten starts are enough for one
   await step(Q,'a ranch of an honest friend',async()=>{                               // everything the game can write, and it is all still there
    await Q.ev(b=>__features.account.importBlob(b),code(rich));await Promise.all([Q.page.waitForEvent('load',{timeout:300000}),Q.yes()]);await Q.ready();await Q.page.waitForSelector('#askFirst',{timeout:30000});await Q.no();await Q.calm();
    const s=await Q.save(),same=(a,b,at='',out=[])=>{if(a&&b&&typeof a==='object'&&typeof b==='object')for(const k of Object.keys(a))same(a[k],b[k],at+'.'+k,out);else if(a!==undefined&&a!==b)out.push(at+' '+a+' > '+b);return out;};
    const look=x=>({h:x.horses.map(h=>[h.name,h.breed,h.coat,h.variant,h.coatLabel,h.colors,h.mark,h.mark2,h.hair,h.acc,h.fx,h.gear]),t:x.tack.map(t=>[t.id,t.name,t.rarity,t.set]),d:x.decor,b:Object.fromEntries(Object.entries(x.land.b).map(([k,v])=>[k,v.t])),p:x.petList,w:Object.keys(x.wardrobe.owned),r:x.rider}),lost=same(look(rich),look(s));
    check(!lost.length,'A friend\'s ranch looks like the friend\'s ranch: '+rich.horses.length+' horses, '+rich.tack.length+' pieces of tack, '+rich.decor.length+' decorations, all buildings, pets and clothes',lost.slice(0,12));await Q.shot('J-honest-ranch-computer');
    await Q.ev(async()=>{for(const f of ['openStable','openEvents','openLB','openQuests','openShop']){__features.ui[f]();await new Promise(r=>setTimeout(r,300));}__features.hidePanels();});
    const ours=new Set([...SOCIAL_KEYS,...DEVICE_KEYS,'inbox','ww','safeNames','_outside'].map(k=>'.'+k)),left=shapeRanch(await Q.save(),kinds).left.filter(p=>!ours.has('.'+p.split('.')[1]));check(!left.length,'Every place the running game writes has a rule in ranch-shape.mjs',left);
   });
   await Q.ctx.close();
  }
  if(part==='all'||part==='phone'){                                                    // C, and the questions on a phone
   const P=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2},ranch()),{page,ev,wait,shot}=P;
   await step(P,'talk button',async()=>{
    await P.on();await P.calm();await wait(1500);await page.touchscreen.tap(420,150);await wait(600);
    check(await ev(()=>document.body.classList.contains('touch')&&!document.getElementById('talkBtn').getClientRects().length),'Alone: no talk button');
    await ev(()=>{__riders.pada={n:'Ada',x:2.6,z:-5};});await wait(2500);
    for(const [name,w,h] of [['phone-lying',844,390],['small-phone-lying',667,375],['phone-upright',390,844],['small-phone-upright',360,640],['tablet-lying',1024,768],['tablet-upright',768,1024]]){
     await page.setViewportSize({width:w,height:h});await wait(1500);
     if(name==='small-phone-upright')await ev(()=>{const g=document.getElementById('seGoalToggle');if(g.getAttribute('aria-expanded')!=='true')g.click();});await wait(200);
     const r=await ev(()=>{const b=document.getElementById('talkBtn').getBoundingClientRect(),out={w:Math.round(b.width),h:Math.round(b.height),x:Math.round(b.x),y:Math.round(b.y),near:[]};
      const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);out.hit=!!e?.closest('#talkBtn');
      for(const q of document.querySelectorAll('button,#stickZone,#seNavPlate,#wallet .w,#mini,#seGoalToggle,#questTrack,#seRidePace,#ctx,#chatFeed div')){if(q.closest('#talkBtn')||!q.getClientRects().length||getComputedStyle(q).visibility==='hidden')continue;const c=q.getBoundingClientRect();if(c.width<2||c.right<0||c.bottom<0||c.x>innerWidth||c.y>innerHeight)continue;const dx=Math.max(c.x-b.right,b.x-c.right,0),dy=Math.max(c.y-b.bottom,b.y-c.bottom,0);if(Math.hypot(dx,dy)<(q.matches('#seGoalToggle,#questTrack')?1:7))out.near.push([q.id||q.className||q.textContent.slice(0,20),Math.round(Math.hypot(dx,dy))]);}return out;});
     await shot('C-'+name);check(r.w>=44&&r.h>=44&&r.hit&&!r.near.length,'Talk button on the '+name+' '+w+'x'+h+': big enough, free of the riding buttons',r);
     await page.touchscreen.tap(r.x+r.w/2,r.y+r.h/2);await wait(500);check(await ev(()=>__features.phraseBar.isOpen),'One tap opens the phrases');if(name==='phone-lying'||name==='phone-upright')await shot('C-'+name+'-open');
     await ev(()=>{__broker.sent.length=0;});await page.locator('#chatBar [data-row="0"]').tap();await wait(400);check(await ev(()=>!__features.phraseBar.isOpen&&__broker.sent.some(x=>x.m.ph>0)&&document.getElementById('talkBtn').getClientRects().length>0),'One more tap says it, and the ranch is free again');await wait(900);
    }
    await page.setViewportSize({width:844,height:390});await wait(700);
    for(const k of ['freecam','se-course','dialogue-open','summoning'])check(await ev(k=>{const had=document.body.classList.contains(k);document.body.classList.add(k);const v=document.getElementById('talkBtn').getClientRects().length;if(!had)document.body.classList.remove(k);return !v;},k),'Hidden with '+k);
    await ev(()=>__features.clubHub.open('home'));await wait(300);check(await ev(()=>!document.getElementById('talkBtn').getClientRects().length),'Hidden in the menus');await P.calm();
    for(let i=0;i<14;i++)await ev(([i,n])=>__line('pf'+i,n,1+i%7),[i,NICE[i%NICE.length]]);await wait(500);await shot('B-newest-phone-lying');
    const seen=()=>ev(()=>{const f=document.getElementById('chatFeed'),b=f.getBoundingClientRect(),l=f.lastElementChild.getBoundingClientRect();return {ok:l.bottom<=b.bottom+3&&l.top>=b.top-3,last:f.lastElementChild.textContent};});let v=await seen();check(v.ok,'The newest line is in sight on a phone',v);
    await page.setViewportSize({width:390,height:844});await wait(900);v=await seen();check(v.ok,'And after turning it',v);await shot('B-newest-phone-upright');
   });
   await step(P,'questions on a phone',async()=>{
    const fits=()=>ev(()=>{const c=document.querySelector('#askFirst .ask-card').getBoundingClientRect(),b=[...document.querySelectorAll('#askFirst button')].map(x=>x.getBoundingClientRect()),body=document.querySelector('#askFirst .ask-body');return {ok:c.x>=0&&c.y>=0&&c.right<=innerWidth&&c.bottom<=innerHeight&&b.every(x=>x.height>=44&&x.bottom<=innerHeight),roll:body.scrollHeight-body.clientHeight};});
    for(const [name,w,h] of [['phone-upright',390,844],['phone-lying',844,390]]){await page.setViewportSize({width:w,height:h});await wait(900);
     await ev(()=>__features.clubHub.invited('mr-bella-01'));await wait(300);await shot('E-link-'+name);check((await fits()).ok,'The link question fits the '+name,await fits());await page.locator('#askFirst button.no').tap();await wait(200);
     await ev(b=>__features.account.importBlob(b),code(evil()));await wait(300);await shot('A-question-'+name);const f=await fits();check(f.ok,'The ranch question fits the '+name,f);console.log('     hidden below: '+f.roll+' px');await page.locator('#askFirst button.no').tap();await wait(200);
     await ev(()=>{__features.clubHub.open('join');});await page.locator('#chJoinForm [name=code]').fill('pony');await page.locator('#chJoinForm button').tap();await wait(300);await shot('D-easy-code-'+name);check((await fits()).ok,'The code question fits the '+name,await fits());await page.locator('#askFirst button.no').tap();await wait(200);
     await page.locator('#chJoinForm [name=code]').fill('Meadowlark Commons');await page.locator('#chJoinForm button').tap();await wait(300);await shot('D-old-room-'+name);await page.locator('#askFirst button.no').tap();await P.calm();await wait(200);}
    check((await P.save()).ridingClub==='mr-willow-1','She said no each time and is still in her own club');
    await ev(()=>{__riders.pluna1={n:'Luna',x:2.4,z:-5};__riders.pluna2={n:'Luna',x:-2.4,z:-5};delete __riders.pada;});await wait(2500);await shot('F-two-lunas-phone-lying');await ev(()=>__features.phraseBar.open('riders'));await wait(300);await shot('F-riders-phone-lying');await ev(()=>__features.phraseBar.close());
    await ev(()=>{for(const k of Object.keys(__riders))delete __riders[k];});await page.waitForFunction(()=>!document.getElementById('talkBtn').getClientRects().length,null,{timeout:30000});check(true,'When the last rider has left, the talk button goes too');
   });
   await P.ctx.close();
  }
  check(!errors.length,'No errors on the page',errors.slice(0,6));
 }catch(e){check(false,'The run stopped: '+String(e.message).split('\n').slice(0,2).join(' '));}
 finally{await browser.close();const bad=checks.filter(c=>!c).length;console.log((checks.length-bad)+' of '+checks.length+' checks passed.');process.exitCode=bad?1:0;}
})();
