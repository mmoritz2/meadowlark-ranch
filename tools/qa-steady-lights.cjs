/* A day and a night in the running game: no light may join or leave the scene, near or far
   from a lamp, on any graphics level. The renderer stamps the ground with the number of its
   light set; one light more or less gives a new number, and freezes the picture for seconds.
   Usage:  QA_PORT=8431 NODE_PATH=$(npm root -g) node tools/qa-steady-lights.cjs */
const assert=require('node:assert/strict'),QA=require('./qa-platform.cjs');
(async()=>{const browser=await QA.chromium.launch({headless:true,args:QA.gpuArgs()});try{
 const page=await browser.newPage({viewport:{width:1100,height:700}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/me',r=>r.fulfill({contentType:'application/json',body:'null'}));
 await page.route('**/ranch3d.html*',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace('const MERGE_STATS=mergeStatics();',"window.__q={THREE,scene,renderer,G,player,get things(){return things},get SUMMON(){return SUMMON},day(v){dayT=v;weather.mode='clear';weather.timer=1e6;}};const MERGE_STATS=mergeStatics();")});});
 await page.goto(QA.BASE+'/ranch3d.html?qa=steady-lights',{timeout:180000});await page.waitForFunction(()=>window.__q&&!document.getElementById('load'),null,{timeout:480000});
 const rows=await page.evaluate(async()=>{
  const {THREE,scene,renderer,G,player,things,SUMMON,day}=__q,out=[],ground=scene.getObjectByName('Pasture terrain').material,L=G.lampLight,glow=L.lamp(0xc8b0ff,0,10,1.6);glow.position.set(0,1.5,.4);
  G.save.sync(s=>{s.qualityLocked=true;});
  const set=()=>{let n=0;scene.traverseVisible(o=>{if(o.isLight)n++;});return n;};
  const stay=async(name,time,do_)=>{do_&&do_();let worst=0,last=0,frames=0;const stamps=new Set(),counts=new Set(),until=performance.now()+4500;
   await new Promise(done=>{const f=t=>{if(last)worst=Math.max(worst,t-last);last=t;day(time);stamps.add(renderer.properties.get(ground).lightsStateVersion);if(frames++%20===0)counts.add(set());if(performance.now()>until)done();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   out.push({name,stamps:[...stamps],counts:[...counts],lit:L.state.places.filter(p=>p.light.intensity>0).length,worst:Math.round(worst)});};
  const go=(x,z)=>()=>{player.pos.set(x,0,z);player.speed=0;player.y=0;};
  for(const tier of ['high','medium','low']){G.gfx.apply(tier);
   await stay(tier+' noon at home',.42,go(0,8));await stay(tier+' noon at the landing',.42,go(290,255));await stay(tier+' dusk at the landing',.81);await stay(tier+' night at the landing',.97);
   await stay(tier+' night, far from it',.97,go(120,190));await stay(tier+' night at home',.97,go(0,8));
   await stay(tier+' a glowing horse',.97,()=>{player.mesh.add(glow);glow.intensity=1.6;});await stay(tier+' the summoning light',.97,()=>{SUMMON.light.intensity=20;});
   const door=things.find(t=>t.kind==='keydoor');await stay(tier+' a door that opens',.97,()=>{go(door.x+4,door.z+4)();door.anim=2.6;});
   SUMMON.light.intensity=0;glow.removeFromParent();await stay(tier+' morning',.34,go(0,8));}
  return out;});
 for(const r of rows)console.log(r.name+': '+r.counts.join('/')+' lights, '+r.lit+' lit, set '+r.stamps.join('/')+', worst frame '+r.worst+' ms');
 assert.equal(new Set(rows.flatMap(r=>r.counts)).size,1,'the number of lights never changes');
 assert.equal(new Set(rows.flatMap(r=>r.stamps)).size,1,'the renderer keeps one set of lights from the first picture to the last');
 assert.ok(rows.find(r=>r.name==='high night at the landing').lit>=2,'the lamp and the fire are lit at night');
 assert.deepEqual(errors,[]);console.log('PASS steady lights: '+rows.length+' stays');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
