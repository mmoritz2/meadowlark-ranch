/* Her horse on the rein, in the running game: R and the button, walk, trot, bend, halt and back beside her for a pony, a riding
   horse, a heavy horse, a pegasus and a dragon horse; whether the reins really run from his bit into her hands; what ends it.
   Usage:  QA_PORT=8460 NODE_PATH=$(npm root -g) node tools/qa-leading.cjs */
const QA=require('./qa-platform.cjs'),{chromium}=QA,base=QA.BASE;
const checks=[];function check(name,ok,detail){checks.push(!!ok);console.log((ok?'PASS ':'FAIL ')+name+(detail!==undefined?' — '+JSON.stringify(detail):''));}
let browser=null;setTimeout(async()=>{console.error('WATCHDOG: no result after 15 minutes');try{if(browser)await browser.close();}catch(e){}process.exit(3);},900000).unref();
const READY=()=>window.render_game_to_text&&(()=>{try{const s=JSON.parse(render_game_to_text());return s.graphics&&s.graphics.horseReady&&!s.graphics.horseLoading;}catch(e){return false;}})();
const HELP=()=>{const G=window.__features,T=G.THREE,p=G.horse.player,wait=ms=>new Promise(r=>setTimeout(r,ms)),step=async(s,each)=>{for(let i=0;i<s/.016;i++){advanceTime(16);each?.();if(i%10===9)await wait(4);}};
 G.wardrobe?.closeChar?.();document.getElementById('seChar')?.classList.remove('on');G.hidePanels();document.body.classList.remove('se-screen-open');
 const key=(c,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c})),tap=c=>{key(c,true);key(c,false);};
 const beside=async(s=1)=>{G.leading.stop();G.hands.end();if(G.onFoot.on)G.onFoot.mount();await step(.4);p.pos.x=3.3;p.pos.z=62;p.heading=0;p.speed=0;await step(.4);G.onFoot.dismount();for(let i=0;i<40&&!G.hands.can();i++)await step(.2);const e=G.onFoot.parked;p.pos.x=e.x+.75*s;p.pos.z=e.z+.9;p.heading=0;await step(.5);};
 const btn=()=>{const b=document.getElementById('leadBtn');return b?.classList.contains('on')?b.textContent:null;};
 const breed=async b=>{G.leading.stop();if(G.onFoot.on)G.onFoot.mount();await step(.5);G.save.sync(s=>{s.horses[G.horse.rideIdx()].breed=b;});};
 window.__h={G,T,p,wait,step,key,tap,beside,btn,breed};};
(async()=>{
 browser=await chromium.launch({headless:true,args:['--disable-background-timer-throttling',QA.ANGLE,'--enable-gpu-rasterization','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));let leaving=false;page.on('console',m=>{if(leaving&&/blob:/.test(m.text()))return;if(m.type()==='error'&&!/status of 404|ERR_FAILED/.test(m.text()))errors.push(m.text());});
 const open=async()=>{leaving=true;await page.goto(base+'/ranch3d.html?qa=handson&season=sun&feast=off&fresh='+Date.now(),{waitUntil:'load',timeout:240000});leaving=false;await page.waitForFunction(READY,null,{timeout:300000,polling:250});await page.waitForFunction(()=>!document.getElementById('load'),null,{timeout:120000});await page.evaluate(HELP);};await open();
 const way=await page.evaluate(async()=>{const {G,p,step,tap,beside,btn}=__h,o=[];await beside();o.push(btn());tap('KeyR');await step(.5);o.push(G.leading.on,btn());tap('KeyR');await step(.3);o.push(G.leading.on);document.getElementById('leadBtn').click();await step(.3);o.push(G.leading.on);tap('Escape');await step(.3);o.push(G.leading.on);p.pos.x+=6;await step(.5);o.push(btn(),G.leading.start());return o;});
 check('R, the button and Escape take and leave the reins; from afar there is nothing to take',/^Lead /.test(way[0])&&way[1]&&/^Let go/.test(way[2])&&!way[3]&&way[4]&&!way[5]&&way[6]===null&&way[7]===false,way);
 const ends=await page.evaluate(async()=>{const {G,step,key,beside}=__h,o={};const go=async f=>{await beside();G.leading.start();await step(.8);const was=G.leading.on;await f();await step(1);return [was,G.leading.on,!!G.onFoot.leashed,!!G.onFoot.parked?.rig?.reinsHeld];};
  o.touch=await go(()=>G.hands.start('stroke'));o.ride=await go(()=>G.onFoot.mount());o.jump=await go(async()=>{key('KeyW',true);await step(.6);key('Space',true);await step(.2);key('Space',false);key('KeyW',false);});return o;});
 check('a touch and the saddle end it, a jump is not made with a horse at her hand',ends.touch.join()==='true,false,false,false'&&ends.ride.slice(0,3).join()==='true,false,false'&&ends.jump.join()==='true,true,true,true',ends);
 const turn=await page.evaluate(async()=>{const {G,step,tap,beside}=__h,B=G.ranchSys;await beside();B.startPlace('bench');await step(.2);const a=B.build.rot;tap('KeyR');await step(.1);const b=B.build.rot,on=G.leading.on;B.endBuild();return [a,b,on];});
 check('while she puts a piece down R turns it',turn[1]>turn[0]&&!turn[2],turn);
 /* one walk for each kind of horse */
 const ROUND=async side=>{const {G,T,p,step,key,beside}=__h,o={breed:G.horse.ridden()?.breed},v=()=>new T.Vector3();await beside(side);if(!G.leading.start())return o;await step(1);
  let near=9,far=0,last=null,ld=null,jolt=0;const gait=new Set(),look=()=>{const S=G.leading.state;if(!S)return;if(S.z>-.6&&S.z<1.2)near=Math.min(near,S.x);far=Math.max(far,Math.hypot(S.x,S.z));gait.add(G.onFoot.parked.rig.heroMotion.mode);
   const q=G.hands.hands().bones[side>0?'hand_r':'hand_l'].getWorldPosition(v()),h=p.heading,b=new T.Vector3((q.x-p.pos.x)*-Math.cos(h)+(q.z-p.pos.z)*Math.sin(h),q.y-G.onFoot.height,(q.x-p.pos.x)*Math.sin(h)+(q.z-p.pos.z)*Math.cos(h));if(last){const d=b.clone().sub(last);if(ld)jolt=Math.max(jolt,d.clone().sub(ld).length()*1000);ld=d;}last=b;};
  const go=async(k,s)=>{for(const c of k)key(c,true);await step(s,look);for(const c of k)key(c,false);};
  await go(['KeyW'],2);o.walk=[...gait];
  /* the reins: from his bit into the hand next to him, and on to the other */
  const g=G.scene.getObjectByName('Reins in her hand'),B=G.hands.hands().bones,q=v(),to={bit:B.hand_r,near:side>0?B.middle_01_r:B.middle_01_l,other:side>0?B.middle_01_l:B.middle_01_r};o.reins=!!g?.visible;
  const K=G.onFoot.parked.rig.nativeContacts,r=K.bitRanges[side>0?'right':'left'],box=new T.Box3();for(let i=r[0];i<=r[1];i++)box.expandByPoint(K.tack.getVertexPosition(i,v()).applyMatrix4(K.tack.matrixWorld));to.bit={getWorldPosition:c=>box.getCenter(c)};
  if(g)for(const k in to){const a=to[k].getWorldPosition(v());let m=9;g.updateMatrixWorld(true);g.traverse(x=>{if(!x.isMesh||!x.visible)return;const P=x.geometry.attributes.position;for(let i=0;i<P.count;i++)m=Math.min(m,q.fromBufferAttribute(P,i).applyMatrix4(x.matrixWorld).distanceTo(a));});o[k]=+m.toFixed(3);}
  await go(['KeyW','KeyA'],1.5);await go(['KeyW','KeyD'],1.5);gait.clear();await go(['KeyW','ShiftLeft'],2.2);o.trot=[...gait];await go([],1.5);const x=p.pos.x,z=p.pos.z;await go(['KeyS'],1.5);o.back=+((p.pos.x-x)*Math.sin(p.heading)+(p.pos.z-z)*Math.cos(p.heading)).toFixed(2);await go([],1.2);
  o.on=G.leading.on;o.close=+near.toFixed(2);o.far=+far.toFixed(2);o.jolt=+jolt.toFixed(1);o.stand=+G.onFoot.parked.speed.toFixed(2);return o;};
 for(const [b,side] of [['bay',1],['chestnut',1],['percheron',-1],['pegasus',1],['emberdrake',-1],['unicorn',1]]){
  await page.evaluate(b=>__h.breed(b),b);await open();const r=await page.evaluate(ROUND,side);if(process.env.QA_SHOTS)await page.screenshot({path:process.env.QA_SHOTS+'/leading-'+b+'.png'});
  check(b+' walks and trots beside her, close but never into her, stands and steps back with her, the reins in her hands',r.breed===b&&r.on&&!r.walk.includes('trot')&&r.walk.includes('walk')&&r.trot.includes('trot')&&r.close>.30&&r.far<2.4&&r.back<-.4&&r.stand===0&&r.jolt<35&&r.reins&&r.bit<.06&&r.near<.07&&r.other<.07,r);}
 check('no errors',!errors.length,errors.slice(0,5));
 await browser.close();console.log(checks.filter(Boolean).length+' of '+checks.length+' checks passed');process.exit(checks.every(Boolean)?0:1);
})().catch(async e=>{console.error(e);try{await browser?.close();}catch(_){}process.exit(2);});
