/* Never stuck in the story: three tries that did not work out bring an offer, each offer keeps its word, and
   nothing is lost by taking it. The real package runs here on a small stand-in for the game around it. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as help from '../assets/features/story-help.js';
const {TRIES,isRide,isStoryRide,countTry,triesOf,helpOf,keyOf,choicesFor,taleOf,easyText}=help;
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');

const race={id:'h2',name:'Meadow Dash',race:true,lvl:1},jump={id:'h1',name:'Welcome Jump',n:6,lvl:1},final={id:'w2',name:'Final',race:true,lvl:15,champ:true};
const M={dash:{ch:'The Cottonwood Ribbon',npc:'ada',label:'Win the Cottonwood Meadow Dash',type:'event',ev:'h2',goal:1},ribbons:{ch:'Let the Show Begin',npc:'ada',label:'Earn 5 show-jumping ribbons',type:'ribbons',disc:'jump',goal:5},
 clean:{label:'Land 6 clean jumps',npc:'ilse',type:'cleanjump',goal:6},round:{label:'Pen 5 runaways in a Roundup',type:'roundup',goal:5},wild:{label:'Tame a wild horse',type:'tame',goal:1},kestrel:{label:'Find and tame the Silver Kestrel',npc:'ilse',type:'kestrel',goal:1},talk:{label:'Talk to June',type:'talk',goal:1}};

function game(story,{ok=true}={}){
 const hooks=new Map(),actions={},panels={},log=[],el=()=>({style:{},textContent:'',set innerHTML(v){}});
 globalThis.document={createElement:el,head:{appendChild(){}},body:{classList:{contains:()=>false}},getElementById:()=>null};
 let save={horses:[{name:'Bramble',level:3}],story:{idx:0,prog:0}},course=null,shown=null;const talk={style:{display:'block'}};
 const Q={STORY:story,NPC_DEFS:[{id:'wren',name:'Grandpa Wren',icon:'👴'},{id:'ada',name:'Ada',icon:'👩'},{id:'ilse',name:'Ilse',icon:'🧣'}],types:{roundup:()=>save.rounded||0,ribbons:()=>save.won||0},storyIdx:()=>save.story.idx,storyProg:()=>save.story.prog,
  questEvt(type,val){const m=story[save.story.idx];if(!m||m.type!==type||save.story.prog>=m.goal)return;log.push(['quest',type]);const c=Q.types[type];save.story.prog=Math.min(m.goal,c?c(m,val,save.story.prog):type==='event'?(val===m.ev?m.goal:save.story.prog):save.story.prog+(typeof val==='number'?val:1));}};
 const G={THREE:{},save:{fresh:()=>JSON.parse(JSON.stringify(save)),sync:fn=>{const s=JSON.parse(JSON.stringify(save));fn(s);save=s;}},quest:Q,$:id=>id==='dlg'?talk:null,toast:t=>log.push(['toast',t]),hidePanels(){shown=null;},riding:{releaseAll(){}},
  horse:{player:{pos:{x:0,z:0},y:0,speed:0,heading:0},ridden:()=>save.horses[0]},tables:{EVENTS3:[race,jump,final]},world:{practiceJumps:[{x:0,z:10,rotY:0,g:{visible:true}}]},
  course:{get:()=>course,startCourse(ev,di){if(G.run('courseGate',ev,di))return;course={ev,jumps:[{x:0,z:10,rotY:0,g:{scale:{y:1}},kind:'fence',refuseCd:0}],idx:0,started:false,t:0,ce:{timeAllowed:100}};G.run('courseStart',course);}},
  roundup:{on:false,isActive(){return this.on;},start:m=>log.push(['roundup',m])},events:{champQualified:()=>({ok:false})},
  wild:{horse:null,t:0,get(){return this.horse;},trust(){return this.t;},setTrust(v){this.t=v;},despawnWild(){this.horse=null;},spawnKestrel(){this.horse={wb:{kestrel:true},flee:0};},tameWild3(){log.push(['tamed',!!this.horse?.wb.kestrel]);this.horse=null;Q.questEvt('kestrel',1);}},
  ui:{panel:d=>{panels[d.id]=d;},open:i=>{shown=i;},rerender(){},action:(k,f)=>{actions[k]=f;},openEvents(){log.push(['events']);}},
  on:(k,f)=>{if(!hooks.has(k))hooks.set(k,[]);hooks.get(k).push(f);},run:(k,...a)=>{for(const f of hooks.get(k)||[]){const r=f(...a);if(r)return r;}}};
 G.on('eventGate',()=>({ok}));help.install(G);G.run('boot');
 return {G,Q,log,talk,run:G.run,tick:(n=60,dt=1/60)=>{for(let i=0;i<n;i++)G.run('tick',dt);},ride(ev,{t=20,finish=false}={}){G.course.startCourse(ev);if(!course)return;course.started=true;course.t=t;this.tick(1);if(finish){G.run('courseFinish',{c:course});Q.questEvt('event',ev.id);}course=null;this.tick(60);},
  press:(...a)=>actions['story-help'](a),page:()=>panels.storyHelpPanel.render(),get course(){return course;},end(){course=null;this.tick(60);},get shown(){return shown;},set shown(v){shown=v;},get save(){return save;}};
}

test('which ride belongs to the story, and which help fits it',()=>{
 assert(isStoryRide(M.dash,race));assert(!isStoryRide(M.dash,jump));assert(isStoryRide(M.ribbons,jump));assert(!isStoryRide(M.ribbons,race));assert(isStoryRide({type:'ribbons',disc:'riding'},race));assert(!isStoryRide(null,race));
 assert.deepEqual(choicesFor(M.dash),['time','easy','told']);assert.deepEqual(choicesFor(M.clean),['easy','told']);assert.deepEqual(choicesFor(M.talk),[]);assert(!isRide(M.talk));
 const six={type:'ribbons',disc:'dressage',goal:6};assert.deepEqual(choicesFor(six),['easy','told'],'no clock in dressage, so no more time');assert(!/fence|clock/.test(easyText(six,null,'Bramble')));assert(!/fence/.test(easyText(M.dash,race,'Bramble')));assert(!/fence/.test(easyText({type:'ribbons',disc:'riding'},null,'Bramble')));
 for(const m of [{type:'ribbons',disc:'jump'},{type:'ribbons',disc:'any'},{type:'ribbons'}])assert(easyText(m,null,'Bramble').startsWith('Bramble takes the fences'));assert(easyText({type:'event',ev:jump.id},jump,'Bramble').startsWith('Bramble takes the fences'));
});
test('the offer comes at the third try, not at every one after it, and another mission starts from nothing',()=>{
 const s={},all=[];for(let i=0;i<7;i++)all.push(countTry(s,M.dash));assert.deepEqual(all,[false,false,true,false,true,false,true]);assert.equal(triesOf(s,M.dash),7);assert.equal(triesOf(s,M.clean),0);assert.equal(countTry(s,M.clean),false);assert.equal(TRIES,3);
});
test('a ride left three times opens the offer; a finished ride and another event do not count',()=>{
 const g=game([M.dash,M.talk]);g.ride(jump);g.ride(jump);g.ride(jump);assert.equal(triesOf(g.save.story,M.dash),0);
 g.ride(race,{t:1});assert.equal(triesOf(g.save.story,M.dash),0,'left in the first two seconds is no try');
 g.ride(race);g.ride(race);assert.equal(g.shown,null);g.ride(race);assert.equal(g.shown,'storyHelpPanel');
 g.talk.style.display='block';g.press('open');assert.equal(g.talk.style.display,'none','asked for in a talk: the card makes room for the page');
 const html=g.page();for(const w of ['More time','An easier way','Tell me the story','Ada','follow the gates'])assert(html.includes(w),w);
 g.shown=null;g.ride(race,{finish:true});assert.equal(triesOf(g.save.story,M.dash),3);assert.equal(g.save.story.prog,1);
});
test('a start that stays shut counts too, once for each visit',()=>{
 const g=game([M.dash],{ok:false}),now=Date.now;let t=1e12;Date.now=()=>t;try{
  for(let i=0;i<5;i++)g.run('eventPage',race);assert.equal(triesOf(g.save.story,M.dash),1);t+=30000;g.run('eventPage',jump);assert.equal(triesOf(g.save.story,M.dash),1);
  g.run('eventPage',race);t+=30000;g.run('eventPage',race);g.tick();assert.equal(g.shown,'storyHelpPanel');
 }finally{Date.now=now;}
 const f=game([{label:'Win the Championship Final',type:'event',ev:'w2',goal:1}]);f.run('eventPage',final);assert.equal(f.save.story.tries.n,1,'the four venues of the final count as a shut start');
});
test('more time: twice the clock, the same rails and every ribbon',()=>{
 const g=game([M.dash]);g.press('time');assert.equal(helpOf(g.save.story,M.dash),'time');assert.equal(g.course.ev,race,'the ride starts at once');assert.equal(g.course.ce.timeAllowed,200);assert.equal(g.course.jumps[0].g.scale.y,1);assert.equal(g.G.storyHelp.allows(race),false);
 const RB={ev:race,rib:4,gold:true};g.run('ribbons',RB);assert.equal(RB.rib,4);assert.equal(RB.gold,true);
});
test('easier: any horse may start, the horse takes the fence by itself, one ribbon and no medal',()=>{
 const g=game([M.dash]);g.press('easy');assert(g.G.storyHelp.allows(race));assert(!g.G.storyHelp.allows(jump));assert(g.G.storyHelp.longer(race));assert(!g.G.storyHelp.longer(jump));const c=g.course;c.started=true;assert(c.jumps[0].g.scale.y<.7);
 const P=g.G.horse.player,ask=(z,speed,heading=0,x=0)=>{P.pos.z=z;P.pos.x=x;P.speed=speed;P.heading=heading;const R={};g.run('ride',R);return !!R.askJump;};
 assert.equal(ask(0,6),false,'too early');assert.equal(ask(5.4,6),true);assert.equal(ask(9.9,6),false,'too late');assert.equal(ask(5.4,6,Math.PI),false,'riding away');assert.equal(ask(5.4,6,0,4),false,'beside the fence');assert.equal(ask(14.6,6,Math.PI),true,'from the other side as well');assert(c.jumps[0].refuseCd>0,'no refusal');
 P.y=1;assert.equal(ask(5.4,6),false,'not in the air');P.y=0;
 const RB={ev:race,rib:4,gold:true};g.run('ribbons',RB);assert.equal(RB.rib,1);assert.equal(RB.gold,false);
 g.end();const free={ev:race,rib:4,gold:true};g.run('ribbons',free);assert.equal(free.rib,4,'only the helped ride');
});
test('a dragon or a winged horse sails low over the fence by itself and lands behind it',()=>{
 for(const [m,where] of [[M.clean,'a practice fence'],[{type:'event',ev:'h1',label:'Ride the Welcome Jump',goal:1},'a jumping event']]){
  const g=game([m]),P=g.G.horse.player,horse=g.save.horses[0];horse.wings=true;g.G.save.sync(s=>{s.horses[0].wings=true;});g.G.horse.setFlying=(on,low)=>{P.flying=on;P.landing=false;P.flyAlt=low||6;};
  g.press('easy');if(g.course)g.course.started=true;
  let top=0,flew=0,clean=0,fast=0,downAt=null,asked=false;P.speed=5;P.z=0;P.pos.x=0;P.pos.z=0;P.heading=0;P.y=0;
  for(let i=0,dt=1/60;i<360;i++){
   const R={target:P.pos.z>6?0:12};g.run('ride',R,dt);asked||=!!R.askJump;if(P.flying){flew++;P.speed+=Math.max(-9*dt,Math.min(9*dt,R.target-P.speed));if(!P.landing)P.flyAlt-=16*dt;P.y+=((P.landing?0:P.flyAlt)-P.y)*Math.min(1,dt*2.4);if(P.landing&&P.y<.08){P.flying=P.landing=false;P.y=0;downAt=P.pos.z;}}
   const was=P.pos.z;P.pos.z+=P.speed*dt;if(was<10&&P.pos.z>=10)clean=P.y;top=Math.max(top,P.y);fast=Math.max(fast,P.speed);if(!P.flying)P.speed=5;
  }
  assert(!asked,'the game never asks these for a jump');assert(clean>.9&&clean<=1.7,where+': '+clean.toFixed(2)+' m over the rails');assert(top<1.8,'low, not a flight: '+top);assert(downAt>11&&downAt<24,'down again at '+downAt);assert(fast<5.01,'never faster than it came');assert(!P.flying);
  // out of a tight turn there is hardly any room left, and a slanting line meets the rails all the same
  for(const [x,z,h,v] of [[0,7.4,0,9],[0,8,0,5],[4,4,-Math.atan2(4,6),9]]){
   for(let i=0;i<40;i++){P.flying=false;g.run('ride',{target:0},1/60);}
   if(g.course){g.course.idx=0;}P.pos.x=x;P.pos.z=z;P.heading=h;P.y=0;P.flying=P.landing=false;P.speed=v;let y=null;
   for(let i=0,dt=1/60;i<120&&y===null;i++){const was=P.pos.z;g.run('ride',{target:v},dt);if(P.flying)P.y+=((P.landing?0:P.flyAlt)-P.y)*Math.min(1,dt*2.4);P.pos.x+=Math.sin(h)*v*dt;P.pos.z+=Math.cos(h)*v*dt;if(was<10&&P.pos.z>=10)y=P.y;}
   assert(y>.62&&y<=1.7,where+' from '+[x,z]+': '+y);
  }
  P.flying=false;P.heading=0;P.pos.x=0;P.pos.z=0;g.run('ride',{target:0},1/60);P.flying=true;P.y=8;P.flyAlt=8;g.run('ride',{target:9},1/60);assert.equal(P.flyAlt,8,'a rider who is really flying is left alone');
 }
 assert.match(read('ranch3d.html'),/setNativeRidingMode,applyNativeRemoteMode,setFlying,/);
});
test('what is promised for later is there: only rides of the board are said to wait on it',()=>{
 for(const m of [M.dash,M.ribbons,M.clean,M.round,M.wild,M.kestrel]){const g=game([m]);g.press('open');const offer=g.page();g.press('told');const told=g.page(),board=['event','ribbons','roundup'].includes(m.type);
  assert(offer.includes(help.laterOf(m)[0]));assert(told.includes(help.laterOf(m)[1]));assert.equal(/Events board/.test(told),board,m.type);assert.equal(/ride it later/.test(offer),['event','ribbons'].includes(m.type),m.type);}
 assert.match(read('ranch3d.html'),/The Runaway Roundup/);
});
test('the save is not opened again in every frame of a ride',()=>{
 const g=game([M.dash]);g.press('easy');let opened=0;const fresh=g.G.save.fresh;g.G.save.fresh=()=>{opened++;return fresh();};for(let i=0;i<240;i++){g.run('ride',{});g.run('tick',1/60);}assert(opened<12,String(opened));
});
test('the help belongs to one mission and ends with it',()=>{
 const g=game([M.dash,{...M.dash,ch:'later',label:'Win the Dash again'}]);g.press('easy');g.end();g.ride(race,{finish:true});assert.equal(g.save.story.prog,1);assert.equal(g.G.storyHelp.kind(),null);g.G.save.sync(s=>{s.story.idx=1;s.story.prog=0;});assert.equal(g.G.storyHelp.kind(),null);assert.equal(g.G.storyHelp.allows(race),false);
});
test('told: the tale is heard, the mission is done, and the reward is left to the giver',()=>{
 for(const m of [M.dash,M.ribbons,M.clean,M.round,M.wild]){const g=game([m,M.talk]);g.press('told');assert(g.page().includes('And the story goes on'));assert.equal(g.save.story.prog,0,'hearing it changes nothing yet');g.press('goon');assert.equal(g.save.story.prog,m.goal,m.type);assert.equal(g.save.story.idx,0,'the giver still pays and moves the story on');assert.deepEqual(g.save.story.told,[m.label]);g.press('goon');assert.equal(g.log.filter(x=>x[0]==='quest').length,1,'once');}
 const own=new Set([...read('assets/features/story-quests.js').matchAll(/\bQT\.(\w+)=/g)].map(m=>m[1])),rides=['event','ribbons','roundup','cleanjump','tame','kestrel'];assert.deepEqual(rides.filter(t=>own.has(t)).sort(),[...help.COUNTED].sort(),'every ride that is counted in a way of its own is known here');
 const k=game([M.kestrel]);k.press('told');k.press('goon');assert.deepEqual(k.log.filter(x=>x[0]==='tamed'),[['tamed',true]],'the Silver Kestrel really comes home');assert.equal(k.save.story.prog,1);
});
test('taming: a horse that runs off is a try; the calmer one does not run',()=>{
 const g=game([M.kestrel]);g.G.wild.spawnKestrel();for(let i=0;i<3;i++){g.G.wild.horse.flee=2;g.tick(5);g.G.wild.horse.flee=0;g.tick(60);}assert.equal(g.shown,'storyHelpPanel');
 g.press('easy');g.G.wild.horse.flee=2;g.G.wild.t=10;g.tick(60);assert.equal(g.G.wild.horse.flee,0);assert(g.G.wild.t>20);
 const w=game([M.wild]);for(let i=0;i<3;i++)w.run('wildSpooked',{});w.tick();assert.equal(w.shown,'storyHelpPanel');assert.equal(w.G.storyHelp.calmWild(),false);w.press('easy');assert.equal(w.G.storyHelp.calmWild(),true);
});
test('clipped rails count by threes, and the page never comes up in the middle of a ride',()=>{
 const g=game([M.clean]);for(let i=0;i<8;i++)g.run('railClipped');assert.equal(g.save.story.tries.n,2);g.G.horse.player.speed=12;g.run('railClipped');g.tick(120);assert.equal(g.shown,null);g.G.horse.player.speed=2;g.tick(60);assert.equal(g.shown,'storyHelpPanel');
});
test('a roundup that pens no horse is a try, one that pens some is not',()=>{
 const g=game([M.round]),go=n=>{g.G.roundup.on=true;g.tick(60);if(n){g.G.save.sync(s=>{s.rounded=(s.rounded||0)+n;});g.Q.questEvt('roundup',n);}g.G.roundup.on=false;g.tick(60);};
 go(0);go(2);assert.equal(g.save.story.tries.n,1);assert.equal(g.save.story.prog,2);go(0);assert.equal(g.shown,null);go(0);assert.equal(g.shown,'storyHelpPanel');g.press('easy');assert(g.log.some(x=>x[0]==='roundup'&&x[1]==='beginner'));
});
test('every ride of the story has a tale of its own, in the horse\'s name',()=>{
 const src=read('ranch3d.html')+read('assets/features/story-quests.js'),evs=new Set([...src.matchAll(/type:'event',ev:'(\w+)',goal/g)].map(m=>m[1]).filter(e=>!['a1x'].includes(e)));
 const tales=new Set();for(const ev of evs){const t=taleOf({type:'event',ev,label:'x'},'Bramble');assert(t.includes('Bramble'),ev);assert(!t.includes('{'));tales.add(t);}assert(tales.size>=6);assert.notEqual(taleOf({type:'event',ev:'bd',label:'Win the Coyote Desert Derby'}),taleOf({type:'event',ev:'bd',label:'Win the Coyote Desert Derby again'}));
 for(const m of [M.clean,M.round,M.ribbons,M.wild,M.kestrel])assert(taleOf(m).length>60,m.type);
});
test('the seams in the game are there',()=>{
 const r=read('ranch3d.html');assert.match(r,/touch\.jump\)\|\|!!RIDE\.askJump&&!nativeCap\.canFly/);assert.equal(r.match(/touch\.jump\|\|RIDE\.askJump&&!winged/g)?.length,2,'every way a horse jumps hears it');assert.match(r,/G\.run\('railClipped'\)/);assert.match(r,/c\.helped!=='easy'&&/);assert.match(r,/storyHelp\?\.dlgHtml/);
 assert.match(read('assets/features/course-engine.js'),/storyHelp\?\.allows\?\.\(ev\)/);assert.match(read('assets/features/course-engine.js'),/longer\?\.\(ev\)\?'':/,'the first message leaves the clock to the helping hand');assert.match(read('assets/features/events-pvp.js'),/ev\.champ&&!G\.storyHelp\?\.allows/);assert.match(read('assets/features/se-events.js'),/G\.run\('eventPage',ev\)/);assert.match(read('assets/features/world.js'),/G\.run\('wildSpooked',m\)/);
 assert.doesNotMatch(read('assets/features/story-help.js'),/localStorage|gems|coins/);
});
