/* The yard of Meadowlark itself, in the real game: horses in the new row, pieces of one's own that stood where a building stands now, every way through the yard on horseback,
   what one could do there before, lamps and smoke at night, and the name over the barn. */
const fs=require('node:fs'),path=require('node:path'),QA=require('./qa-platform.cjs');
const out=process.env.QA_OUT||path.join(require('node:os').tmpdir(),'meadowlark-home-ranch');fs.mkdirSync(out,{recursive:true});
const HELP=()=>{const G=__features,P=G.horse.player;
 window.__run=async(sec,step=.05)=>{for(let t=0;t<sec-1e-6;t+=step)advanceTime(step*1000);await new Promise(f=>setTimeout(f,0));};
 window.__put=(x,z,h=0)=>{P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();};
 window.__see=async(f,n=160)=>{for(let i=0;i<n;i++){if(f())return true;await __run(.12);await new Promise(r=>setTimeout(r,140));}return false;};
 window.__fresh=()=>{G.save.sync(s=>{s.story=s.story||{};s.story.era=2;s.story.idx=Math.max(3,s.story.idx||0);for(const r of G.tables.REGIONS)s.unlocked[r.id]=1;});G.wardrobe?.closeChar?.();G.hidePanels();document.getElementById('dlg').style.display='none';G.weather?.hold?.('clear',9999);G.time.setDay(.42);};
 window.__label=()=>document.getElementById('ctx')?.innerText||'';window.__card=()=>document.getElementById('scCard')?.classList.contains('on')?document.getElementById('scCard').innerText:'';};
(async()=>{
 const b=await QA.chromium.launch({headless:true,args:[...QA.gpuArgs(),'--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']}),bad=[],errors=[];let n=0,v;
 const check=(name,ok,seen)=>{n++;console.log((ok?'ok   ':'FAIL ')+name+(ok?'':'   '+JSON.stringify(seen)));if(!ok)bad.push(name);};
 const ready=async p=>{await p.waitForFunction(()=>window.__features?.homes&&!document.getElementById('load'),null,{timeout:180000,polling:500});await p.waitForFunction(()=>__features.horse.RIG()?.ready,null,{timeout:120000,polling:500});await p.evaluate(HELP);await p.evaluate(()=>__fresh());};
 const c=await b.newContext({viewport:{width:1280,height:800}}),p=await c.newPage();p.on('pageerror',e=>errors.push(String(e).slice(0,240)));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load resource/.test(m.text())||/^home /.test(m.text()))errors.push(m.text().slice(0,240));});
 const shot=async name=>{await p.waitForTimeout(700);await p.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:88});};
 try{
  await p.goto(QA.BASE+'/ranch3d.html?qa&adopt=bay&season=sun&emoji=0&feast=off',{waitUntil:'domcontentloaded',timeout:120000});await ready(p);
  const PIECES=[['a1','bench',10.6,-26.6],['a2','planter',-16.6,-16],['a3','post',-29.9,-25],['a4','lantern',-29,-15],['b1','bench',-6,-30],['b2','hedge',2.5,-24]];
  await p.evaluate(async P=>{const G=__features;G.save.sync(s=>{s.ranchName='Clover Hill';s.decor=P.map(([id,t,x,z])=>({id,t,x,z,ry:.4}));for(const k of['palomino','fjord','black','grey','haflinger','swallow','murgese','dales','exmoor','iceland','thoro','percheron','lipiz'])G.horse.grantHorse(s,k,{src:'qa',noName:true,silent:true});});G.save.flush?.();},PIECES);await p.waitForTimeout(500);
  await p.reload({waitUntil:'commit'});errors.length=0;/* pictures that were still on their way when the page went */await ready(p);
  v=await p.evaluate(async()=>{const G=__features,R=G.ranchSys,M=G.homes.K.MEADOW,V=new G.THREE.Vector3();__put(-20,-22,-1.57);await __see(()=>G.homes.all.meadowlark&&R.barnHorses().length&&R.barnHorses().every(b=>b.rigReady),260);await __run(2);const B=M.barn,o={n:R.barnHorses().length,cap:G.ranch.barnCap(G.save.fresh())};
   o.at=R.barnHorses().map(b=>{const q=b.parts.group.position,f=new V.constructor(0,0,1).applyQuaternion(b.parts.group.quaternion);return [+(q.x-B.x).toFixed(2),+(((q.z-B.z0)/B.step)%1).toFixed(2),+(q.y-G.world.groundH(q.x,q.z)).toFixed(2),+f.x.toFixed(2)];});
   o.plates=R.barnHorses().map(b=>{b.plate.getWorldPosition(V);return [+(V.x-B.x).toFixed(2),+(V.y-G.world.groundH(V.x,V.z)).toFixed(2),b.plate.visible!==false];});return o;});
  check('six horses stand in the new row, on its floor, and look out into the yard; each has its name over the door',v.n===6&&v.cap===6&&v.at.every(q=>Math.abs(q[0])<.5&&(q[1]<.03||q[1]>.97)&&Math.abs(q[2])<.1&&q[3]>.97)&&v.plates.every(q=>q[0]>1.5&&q[0]<2.4&&q[1]>2.2&&q[1]<3.2&&q[2]),v);await shot('1-row');
  v=await p.evaluate(async P=>{const G=__features,l=G.save.fresh().decor,R=G.ranchSys,was=new Map(P.map(([id,t,x,z])=>[id,[t,x,z]]));return l.map(d=>{const [t,x,z]=was.get(d.id),o=R.decorObjs.find(o=>o.d.id===d.id);return {id:d.id,t:d.t===t,far:+Math.hypot(d.x-x,d.z-z).toFixed(1),in:G.homes.blocks(d.x,d.z,0),there:!!o&&Math.hypot(o.g.position.x-d.x,o.g.position.z-d.z)<.02&&Math.abs(o.g.position.y-G.world.groundH(d.x,d.z))<.02&&(!o.coll||o.coll.x===d.x),x:d.x,z:d.z};});},PIECES);
  check('pieces that stood where a building stands now have moved beside it, the others have not moved',v.length===6&&v.every(q=>q.t&&q.there&&!q.in)&&v.filter(q=>/^a/.test(q.id)).every(q=>q.far>.5&&q.far<16&&q.x>-29)&&v.filter(q=>/^b/.test(q.id)).every(q=>q.far===0),v);
  v=await p.evaluate(()=>{const G=__features,M=G.homes.K.MEADOW,t=(x,z)=>G.ranchSys.decorOk('barrel',x,z);return{again:G.homes.tidy(),house:t(M.house.x,M.house.z),hall:t(M.hall.x,M.hall.z),stall:t(M.barn.x,M.barn.z0+3),yard:t(-6,-26)};});
  check('nothing new can be put into house, barn or stall, the grass beside them is free, and nothing moves twice',v.again===0&&v.house&&v.hall&&v.stall&&v.yard===null,v);
  await p.evaluate(()=>{const G=__features;for(const o of[...G.ranchSys.decorObjs])G.ranchSys.liftDecor(o);G.save.sync(s=>{s.decor=[];});});
  /* on horseback, with the real keys of the game */
  const ride=async way=>p.evaluate(async way=>{const G=__features,P=G.horse.player;P.pos.set(way[0][0],0,way[0][1]);P.heading=Math.atan2(way[1][0]-way[0][0],way[1][1]-way[0][1]);P.speed=0;P.y=0;P.vy=0;P.stam=1;G.followCam?.reset?.();let t=0,i=1,stuck=0,cam=9;window.__pace=3.2;if(!window.__ridden){window.__ridden=1;G.on('ride',q=>{if(window.__pace!=null)q.target=window.__pace;});}
    while(i<way.length&&t<60){const [x,z]=way[i],dx=x-P.pos.x,dz=z-P.pos.z,d=Math.hypot(dx,dz);if(d<1){i++;continue;}P.heading=Math.atan2(dx,dz);const a=P.pos.clone();advanceTime(50);t+=.05;if(Math.hypot(P.pos.x-a.x,P.pos.z-a.z)<.02)stuck++;const e=G.camera.position;cam=Math.min(cam,Math.hypot(e.x-P.pos.x,e.z-P.pos.z));if(Math.round(t*20)%10===0)await new Promise(f=>setTimeout(f,0));}
    window.__pace=0;await __run(.4);window.__pace=null;return {there:i===way.length,i,t:+t.toFixed(1),stuck,cam:+cam.toFixed(1),at:[+P.pos.x.toFixed(1),+P.pos.z.toFixed(1)]};},way);
  const WAYS={'from the arena past the barn to the stable row':[[-3,-18],[-3,-23.5],[-10.4,-23.5],[-20,-22.8],[-25.9,-23],[-25.9,-31]],'along the row to the pasture gate':[[-25.9,-31],[-25.9,-18],[-26.6,-12.8],[-31.6,-12],[-32.2,-10],[-32.2,-9],[-36,-9]],'behind the barn to the farmhouse and round it':[[-20,-22.8],[-10,-24],[-8,-32],[3.4,-32.5],[10.6,-32],[18,-31.6],[18.4,-23.2],[27,-21.4]],'to Marta at the foaling barn':[[-3,-23.5],[-20,-24],[-24.6,-31],[-25.6,-35]]};
  for(const k in WAYS){v=await ride(WAYS[k]);check('on horseback '+k,v.there&&v.stuck<12,v);await shot('2-'+k.slice(0,18).replace(/ /g,'-'));}
  v=await p.evaluate(async()=>{const G=__features,W=G.world,L=[];for(const t of W.things){if(!(t.x>-40&&t.x<30&&t.z>-46&&t.z<22))continue;let l='';try{l=typeof t.label==='function'?t.label():t.label;}catch(e){}L.push([t.kind,t.id,t.x,t.z,t.reach,!!l]);}
    const V=new G.THREE.Vector3(),free=(x,z)=>{V.set(x,W.groundH(x,z),z);const a=V.clone();W.solidWorld.resolve(V,{bottom:V.y+.38,top:V.y+2.65,radius:.55,previous:a});return Math.hypot(V.x-x,V.z-z)<.02&&!G.homes.blocks(x,z,.6);};
    return L.filter(([,,x,z,r])=>{for(let i=0;i<24;i++)for(const k of[.35,.6,.9])if(free(x+Math.sin(i*Math.PI/12)*(r||3)*k,z+Math.cos(i*Math.PI/12)*(r||3)*k))return false;return true;}).concat([[L.length,'things in the yard']]);});
  check('everything one could use in the yard can still be reached',v.length===1&&v[0][0]>12,v);
  v=await p.evaluate(async()=>{const G=__features,o={};G.time.setDay(.93);__put(-6,-8,3.1);await __run(3);const H=G.homes.all.meadowlark;o.dark=G.homes.dark;o.lamps=H.lamps.map(l=>+l.intensity.toFixed(1));o.smoke=H.puffs?.length;return o;});await p.waitForTimeout(1500);await shot('3-night');
  v.day=await p.evaluate(async()=>{const G=__features;G.time.setDay(.42);await __run(1);return G.homes.all.meadowlark.lamps.map(l=>l.intensity);});
  check('lamps burn at night and not by day, and smoke comes from the chimney',v.dark>.95&&v.lamps.length>=2&&v.lamps.every(q=>q>3)&&v.day.every(q=>q===0)&&v.smoke>=12,v);
  await p.evaluate(async()=>{__put(-14,-6,3.4);await __run(1);});await shot('4-barn');
  v=await p.evaluate(()=>{const W=__features.world,o=[];for(const g of W.meadow.full)o.push(g.length);return{meadow:!!W.meadow,full:o.length};});check('the buildings are known to the game',v.meadow&&v.full>=2,v);
 }catch(e){console.log('FAIL the script stopped: '+(e.stack||e));bad.push('stopped');}
 const own=errors.filter(e=>!/AudioContext/.test(e));check('no errors in the console',!own.length,own.slice(0,6));console.log(bad.length?'FAILED '+bad.length+' of '+n:'all '+n+' ok');await b.close();process.exit(bad.length?1:0);
})();
