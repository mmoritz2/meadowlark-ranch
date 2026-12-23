/* What a child sees and what she can do in the tale: the little one is in the picture in the great moments, the last
 * flight happens whatever is pressed, and between two chapters something always says how the tale goes on.
 * node tools/test-foal-tale-see.mjs [part of a name] */
import assert from 'node:assert/strict';
import {taleGame,warmTale} from './foal-tale-game.mjs';import {createPilot} from './foal-tale-pilot.mjs';
import * as R from '../assets/foal-tale-rules.mjs';import {STARTS,PLACES,STALL} from '../assets/foal-tale-places.mjs';import {WORDS} from '../assets/foal-tale-words.mjs';import {GREEN} from '../assets/foal-tale-last-ride.mjs';import fs from 'node:fs';
const only=process.argv[2]||'';let n=0;const test=async(name,f)=>{if(only&&!name.includes(only))return;try{await f();n++;console.log('ok  '+name);}catch(e){console.error('NOT '+name);console.error(e);process.exitCode=1;}};
const listeners={keydown:[],keyup:[],blur:[]};globalThis.addEventListener=(k,f)=>listeners[k]?.push(f);globalThis.removeEventListener=(k,f)=>{const l=listeners[k],i=l?.indexOf(f);if(i>=0)l.splice(i,1);};
const key=(k,code)=>[...listeners[k]].forEach(g=>g({code}));
const air=await import('../assets/features/air-school.js'),part=await import('../assets/features/foal-tale.js');await warmTale();
const tale=(ch,step,more={})=>({story:{idx:2,era:2},mig:{'sq-init':1,'sq-prologue':1},stats:{dist:900},foalTale:R.sanitizeTale({opened:1,ch,step:step||'',scarf:ch>4?'blue':null,book:R.TALE.filter(c=>c.ch<ch).map(c=>c.ch),...more})});
async function visit(save){
 for(const l of Object.values(listeners))l.length=0;const f=await taleGame({save});air.install(f.G);part.install(f.G);const D=()=>f.G.foalTale.qa.director();let turning=0;
 const pilot=createPilot(f.G,D,{press:on=>D().hands.press(on),stroke:s=>{const c=s>0?'KeyD':'KeyA';key('keydown',c);key('keyup',c);},turn(v){if(v===turning)return;if(turning)key('keyup',turning>0?'KeyD':'KeyA');turning=v;if(v)key('keydown',v>0?'KeyD':'KeyA');},go(h,d){f.P.heading+=Math.atan2(Math.sin(h-f.P.heading),Math.cos(h-f.P.heading))*.35;f.keys.fwd=true;f.keys.run=d>7;},stop(){f.keys.fwd=f.keys.up=f.keys.down=false;f.keys.turn=0;if(turning){key('keyup',turning>0?'KeyD':'KeyA');turning=0;}},fly(){}});
 await f.play(3);await f.G.foalTale.open();return {f,G:f.G,D,pilot};
}
/** Where a point lies in the picture: -1 to 1 to the side and up; behind the eye nothing is seen. */
function inPicture(f,p,up){const v=new f.T.Vector3(p.x,p.y+up,p.z).project(f.G.camera);return {x:v.x,y:v.y,seen:v.z<1&&Math.abs(v.x)<.97&&Math.abs(v.y)<.97};}
/** Does the player stand before her? Seen from the eye, how far apart their middles are, in half widths of the two. */
function covered(f,me,her){const e=f.G.camera.position,a=Math.atan2(me.x-e.x,me.z-e.z),b=Math.atan2(her.x-e.x,her.z-e.z),da=Math.hypot(me.x-e.x,me.z-e.z),db=Math.hypot(her.x-e.x,her.z-e.z);return da<db&&Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<Math.atan2(.28,da);}
await test('chapter five: both of them are in the picture, all the way down and in her first hop',async()=>{
 for(const aspect of [16/9,844/390]){
  const v=await visit(tale(5,'run1')),{f,D}=v;f.G.camera.aspect=aspect;f.G.camera.updateProjectionMatrix();await f.G.foalTale.go();const sum={},hop={n:0,both:0,hid:0};let apart=0;
  await f.play(140,()=>{v.pilot.step(1/30);const s=f.G.foalTale.state(),d=D();if(s.ch>5)return true;if(!d.run||!d.foal?.shown||d.ui.faded>.02||!d.cam.on)return;const k=s.step,o=sum[k]||(sum[k]={n:0,her:0,you:0,hid:0});const her={...{x:d.foal.pos.x,y:d.foal.pos.y,z:d.foal.pos.z}},me={x:f.P.pos.x,y:d.me.y,z:f.P.pos.z},a=inPicture(f,her,.7),b=inPicture(f,me,1.1);o.n++;if(process.env.SEE&&!a.seen&&k!=='run3')console.log(k,f.time.toFixed(2),'her',a.x.toFixed(2),a.y.toFixed(2),'you',b.x.toFixed(2),b.y.toFixed(2),'gap',Math.hypot(her.x-me.x,her.z-me.z).toFixed(1),d.foal.acting||'');if(a.seen)o.her++;if(b.seen)o.you++;const hid=covered(f,me,her);if(hid)o.hid++;
   if(k==='run3'&&d.foal.flying){hop.n++;if(a.seen&&b.seen)hop.both++;if(hid)hop.hid++;}if(d.ui.said===WORDS.arms.see[1]){apart=Math.max(apart,Math.hypot(her.x-me.x,her.z-me.z));o.last=(o.last||0)+1;if(a.seen&&b.seen)o.lastBoth=(o.lastBoth||0)+1;}});
  assert.equal(D().trouble,'');console.log('    '+aspect.toFixed(2)+' '+Object.entries(sum).map(([k,o])=>k+': she '+Math.round(100*o.her/o.n)+' %, you '+Math.round(100*o.you/o.n)+' %, covered '+Math.round(100*o.hid/o.n)+' %').join('; ')+'; hop: both '+Math.round(100*hop.both/hop.n)+' %, covered '+Math.round(100*hop.hid/hop.n)+' %; "Did you see that?": '+Math.round(100*sum.run3.lastBoth/sum.run3.last)+' %, at most '+apart.toFixed(1)+' m apart');
  for(const k of ['run1','run2','run3']){assert.ok(sum[k].her/sum[k].n>.93,k+' she is out of the picture');assert.ok(sum[k].hid/sum[k].n<.12,k+' you stand before her');}assert.ok(sum.run1.you/sum.run1.n>.93&&sum.run3.you/sum.run3.n>.93);assert.ok(hop.n>15&&hop.both/hop.n>.97&&hop.hid===0,'her first hop');assert.ok(sum.run3.last>60&&sum.run3.lastBoth/sum.run3.last>.8);assert.ok(apart<5.5);}
});
const FENCES=JSON.parse(fs.readFileSync(new URL('./foal-tale-fences.json',import.meta.url),'utf8')),free=(x,z)=>{let m=99;for(const [a,b,c,d]of FENCES.walls){const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(x-a-dx*t,z-b-dz*t));}for(const [a,b,r]of FENCES.posts)m=Math.min(m,Math.hypot(x-a,z-b)-r);return m;};
await test('the edge: the mare gallops ahead where you see her, and while you tilt you see yourself and the little one',async()=>{
 const v=await visit(tale(11,'gallop')),{f,D}=v;f.G.camera.aspect=16/9;f.G.camera.updateProjectionMatrix();await f.G.foalTale.go();const g={n:0,mum:0,you:0,near:99},t={n:0,her:0,you:0,far:0};
 await f.play(150,()=>{v.pilot.step(1/30);const s=f.G.foalTale.state(),d=D();if(s.step==='letgo')return true;if(!d.run||d.ui.faded>.02||!d.cam.on)return;const me={x:f.P.pos.x,y:d.me.y+1,z:f.P.pos.z};
  if(s.step==='gallop'&&d.me.speed>3){const M=d.C.mother.pos;g.n++;if(inPicture(f,M,1.2).seen)g.mum++;if(inPicture(f,me,1).seen)g.you++;g.near=Math.min(g.near,Math.hypot(M.x-f.G.camera.position.x,M.z-f.G.camera.position.z));if(process.env.SEE&&g.n%8===0)console.log(f.time.toFixed(1),'gap',Math.hypot(M.x-me.x,M.z-me.z).toFixed(1),'speed',d.me.speed.toFixed(1),JSON.stringify(inPicture(f,M,1.2)),d.C.mother.flying);}
  if(s.step==='tilt'&&d.ui.asked){t.n++;if(inPicture(f,d.foal.pos,.8).seen)t.her++;if(inPicture(f,me,1).seen)t.you++;const gone=Math.hypot(d.foal.pos.x-me.x,d.foal.pos.z-me.z);t.far=Math.max(t.far,gone);if(process.env.SEE&&t.n%30===0)console.log('tilt',f.time.toFixed(0),gone.toFixed(0),JSON.stringify(inPicture(f,d.foal.pos,.8)));}});
 console.log('    gallop: the mare '+Math.round(100*g.mum/g.n)+' %, you '+Math.round(100*g.you/g.n)+' %, never nearer to the eye than '+g.near.toFixed(1)+' m; tilting: she '+Math.round(100*t.her/t.n)+' %, you '+Math.round(100*t.you/t.n)+' %, at most '+t.far.toFixed(0)+' m away');
 assert.ok(g.n>60&&g.mum/g.n>.85&&g.you/g.n>.95&&g.near>4.5);assert.ok(t.n>100&&t.her/t.n>.8&&t.you/t.n>.97&&t.far<46);
});
/* The last flight, by children who do quite different things. Nobody ever lands before she has flown with the herd. */
const CHILDREN={
 'holds E and presses nothing else':{e:()=>true},
 'opens her arms once and then only looks':{e:t=>t<0},
 'lets go and presses E now and then':{e:t=>t<0||t%6<1.2},
 'knows the space bar':{e:t=>t<0,up:t=>t>1&&t%5<3},
 'steers all the time and presses nothing':{e:t=>t<0,turn:t=>Math.sin(t*.35)},
 'comes down at once, and is asked again':{e:t=>t<0,down:(t,k)=>k<1},
};
await test('the last flight: whatever a child presses, she meets the herd',async()=>{
 for(const [who,c]of Object.entries(CHILDREN)){
  const v=await visit(tale(12,'ride',{coat:'moon',name:'Lark'})),{f,G,D}=v;{G.save.sync(s=>R.adoptTale(s,G.horse.grantHorse,{coat:'moon',name:'Lark'}));G.foalTale.qa.store.read();}await G.foalTale.go();let t=-1,air=0,top=0,min=99,spot=null,near=0,went=0,downs=0,flew=false,done=false,said=new Set(),down=false,k=0,room=false,land=0;
  const press=on=>{if(on!==down){down=on;key(on?'keydown':'keyup','KeyE');D().hands.press(on);}};
  await f.play(260,()=>{const d=D(),s=G.foalTale.state(),u=d.ui;if(s.ch>12||s.step==='home'){done=true;return true;}if(u.said)said.add(u.said);const flying=f.P.flying;if(flying){air+=1/30;top=Math.max(top,f.P.y);if(!room&&air>7)min=Math.min(min,f.P.y);if(u.said===WORDS.back.room[1])room=true;if(room&&!u.asked)near+=1/30;}if(flew&&!flying){downs++;spot={x:f.P.pos.x,z:f.P.pos.z};if(!room)k++;}flew=flying;
   if(u.asked){t=-1;press(u.asked.mode==='hold'?c.e(-1)||true:(Math.floor(f.time*2)%2===0));f.keys.up=f.keys.down=false;f.keys.turn=0;return;}
   if(!flying&&!d.run?.flying){press(false);return;}t=Math.max(0,t)+1/30;press(!!c.e(t)&&!(said.has(WORDS.back.land[1])&&(land+=1/30)>4));f.keys.up=!!c.up?.(t)&&!said.has(WORDS.back.land[1]);f.keys.down=!!c.down?.(t,k);f.keys.turn=c.turn?.(t)||0;went=Math.max(went,Math.hypot(f.P.pos.x-STALL.x,f.P.pos.z-STALL.z));});
  assert.equal(D().trouble,'');console.log('    '+who+': '+air.toFixed(0)+' s in the air, up to '+top.toFixed(0)+' m, '+downs+' landing'+(downs>1?'s':'')+', at most '+went.toFixed(0)+' m from the old stall, down at '+spot.x.toFixed(0)+' '+spot.z.toFixed(0)+', '+free(spot.x,spot.z).toFixed(0)+' m from the next wall');
  if(!c.turn){assert.ok(Math.hypot(spot.x-GREEN.x,spot.z-GREEN.z)<30,who+' comes down on the green');assert.ok(free(spot.x,spot.z)>2.2,who+' lands clear of every wall');}
  assert.ok(done,who+': it comes to an end');assert.ok(said.has(WORDS.back.room[1])&&said.has(WORDS.back.land[1]),who+': they make room for one more');assert.ok(top>17,who+' flies high');if(!c.down)assert.equal(downs,1);else assert.ok(said.has(WORDS.back.more[1])&&downs>1);assert.ok(went<330,who);assert.ok(air>26&&air<150,who+' '+air);}
});
await test('after every chapter: a page that says where it goes on, one touch to go there, or a feather that shows the way',async()=>{
 for(let ch=1;ch<12;ch++){const c=R.chapterOf(ch),next=R.chapterOf(ch+1);
  for(const how of ['go','later']){const v=await visit(tale(ch,c.steps.at(-1))),{f,G,D}=v;await G.foalTale.go();let page=null;await f.play(220,()=>{const d=D();if(d.ui.paged){page=d.ui.paged;d.ui.paged=page;return true;}v.pilot.step(1/30);});assert.ok(page,'a page after '+ch);await f.play(.5);const D1=D();assert.ok(D1.ui.paged);
   if(how==='go'){key('keydown','KeyE');D1.hands.press(true);await f.play(.4);assert.ok(D1.ui.paged,'the first moment is only for looking');D1.hands.press(false);await f.play(1.2);D1.hands.press(true);await f.play(.2);D1.hands.press(false);key('keyup','KeyE');assert.equal(D1.ui.paged,null);await f.play(9);const s=D1.snapshot();assert.equal(s.run?.ch,ch+1,'E goes on to '+next.title);}
   else{D1.ui.paged.done('later');await f.play(1);assert.equal(D1.run,null);assert.match(D1.ui.said,/feather/);const p=PLACES[STARTS[next.id][0]];
    // somewhere in the yard, and again after closing the game and coming back
    for(const again of [false,true]){const w=again?await visit(JSON.parse(f.text)):v;w.f.P.pos.x=6;w.f.P.pos.z=-60;w.f.keys.fwd=false;await w.f.play(2.5);const q=w.D().onward;assert.ok(q||w.D().ui.starting,(ch+1)+' the feather'+(again?' after the reload':''));if(q)assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.01);}
    assert.match(G.foalTale.card().status,/Next: /);assert.ok(G.foalTale.card().status.toLowerCase().includes(STARTS[next.id][1].toLowerCase()));
    // and there the card asks once more
    f.P.pos.x=p.x+1;f.P.pos.z=p.z+1;await f.play(1.5);assert.ok(D().ui.starting,'the card at the place of chapter '+(ch+1));}}}
});
await test('a fence is a fence for her too: on the walk home and beside you in the yard she never stands in one',async()=>{
 const wall=(x,z)=>{let m=99;for(const [a,b,c,d]of FENCES.walls){const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(x-a-dx*t,z-b-dz*t));}return m;},side=(w,x,z)=>Math.sign((w[2]-w[0])*(z-w[1])-(w[3]-w[1])*(x-w[0]));
 const watch=()=>{const o={least:99,n:0,through:0,far:0,last:null};o.look=(f,foal)=>{const p=foal.pos;o.n++;o.least=Math.min(o.least,wall(p.x,p.z));o.far=Math.max(o.far,Math.hypot(p.x-f.P.pos.x,p.z-f.P.pos.z));if(o.last&&Math.hypot(p.x-o.last.x,p.z-o.last.z)<1.5)for(const w of FENCES.walls)if(side(w,p.x,p.z)*side(w,o.last.x,o.last.z)<0&&side([o.last.x,o.last.z,p.x,p.z],w[0],w[1])*side([o.last.x,o.last.z,p.x,p.z],w[2],w[3])<0)o.through++;o.last={x:p.x,z:p.z};};return o;};
 const tell=(k,o)=>console.log('    '+k+': never nearer to a wall than '+o.least.toFixed(2)+' m, '+o.through+' times through one, at most '+o.far.toFixed(1)+' m from you');
 {const v=await visit(tale(3,'washing')),{f,G,D}=v;await G.foalTale.go();const o=watch();await f.play(150,()=>{const s=G.foalTale.state(),d=D();if(!['washing','door'].includes(s.step)&&d.run)return true;v.pilot.step(1/30);if(process.env.SEE&&d.foal?.shown&&d.wayTo&&(o.k=(o.k||0)+1)%15===0)console.log(s.step,'you',f.P.pos.x.toFixed(1),f.P.pos.z.toFixed(1),'she',d.foal.pos.x.toFixed(1),d.foal.pos.z.toFixed(1),wall(d.foal.pos.x,d.foal.pos.z).toFixed(2));if(d.run&&d.foal?.shown&&!d.foal.flying&&d.wayTo)o.look(f,d.foal);});assert.equal(D().trouble,'');assert.ok(o.n>300);tell('chapter 3',o);assert.equal(o.through,0,'through a fence on the walk home');assert.ok(o.least>.38,'she stands in a fence on the walk home');}
 // beside you, on foot and riding, close along both sides of the long fences and through the gates
 const v=await visit(tale(5,'')),{f,G,D}=v;f.P.pos.x=-6;f.P.pos.z=-38;await f.play(3);G.onFoot.dismount();f.P.pos.x=-4;f.P.pos.z=-32;await f.play(1);G.world.things.find(t=>t.id==='tale-foal').use();await f.play(3);
 const tour=[[-4,-34],[-24,-22],[-3,-22.2],[-3,-17],[22,-17],[23,5],[2,-17],[-3,-17],[-3,-22.2],[24,-22],[27,-18],[27.5,4]];
 for(const how of ['on foot','running','riding']){if(how==='riding')G.onFoot.mount({here:true});const o=watch();for(const [x,z]of how==='running'?[...tour].reverse():tour){let k=0;await f.play(40,()=>{const F=D().foal;if(Math.hypot(x-f.P.pos.x,z-f.P.pos.z)<1.6)return true;const w=Math.atan2(x-f.P.pos.x,z-f.P.pos.z);f.P.heading+=Math.atan2(Math.sin(w-f.P.heading),Math.cos(w-f.P.heading))*.2;f.keys.fwd=true;f.keys.run=how==='running';o.look(f,F);if(process.env.SEE&&++k%8===0)console.log(how,x,z,'you',f.P.pos.x.toFixed(1),f.P.pos.z.toFixed(1),f.P.speed.toFixed(1),'she',F.pos.x.toFixed(1),F.pos.z.toFixed(1),F.speed.toFixed(1),'gap',Math.hypot(F.pos.x-f.P.pos.x,F.pos.z-f.P.pos.z).toFixed(1),F.stuck);});}f.keys.fwd=false;tell(how,o);assert.ok(D().life.following);assert.equal(o.through,0,how+': through a fence');assert.ok(o.least>.38,how+': in a fence');assert.ok(o.far<12,how+': left behind');}
});
await test('the thumb stick is there when somebody has to walk, tilt or fly, and only then',async()=>{
 const seen={};for(const [ch,step]of [[3,'heron'],[3,'door'],[8,'round'],[9,'search'],[10,'follow'],[11,'tilt'],[12,'ride'],[2,'sit'],[4,'down']]){const v=await visit(tale(ch,step,{coat:'moon',name:'Lark'})),{f,G,D}=v;if(ch===12){G.save.sync(s=>R.adoptTale(s,G.horse.grantHorse,{coat:'moon',name:'Lark'}));G.foalTale.qa.store.read();}document.body.classList.add('touch');await G.foalTale.go();let need=0,bad=0,extra=0,tip=0;
  await f.play(60,()=>{const d=D(),s=G.foalTale.state(),c=document.body.classList;if(!d.run||s.step!==step)return d.run?true:undefined;v.pilot.step(1/30);const must=!!d.wayTo||d.ui.asked?.mode==='tilt'||f.P.flying;if(must){need++;if(!c.contains('ft-stick'))bad++;}else if(c.contains('ft-stick')&&!f.locks.size===false)extra++;if(d.ui.tipped)tip++;});
  seen[ch+step]=[need,bad,tip];if(ch!==2&&ch!==4){assert.ok(need>20,ch+step+' asks for the stick');assert.ok(bad<4,ch+step+' without a stick for '+bad+' of '+need);if(ch!==11)assert.ok(tip>10,ch+step+' says how');}else assert.equal(need,0);}
});
await test('a dyed coat takes over what the foal coat has written, once',async()=>{
 const {babyCoat}=await import('../assets/tale-foal-body.mjs');const T=await import('three');const skin={geometry:new T.BoxGeometry(1,1,1)},shed=babyCoat(T,{skin}),plain=new T.MeshStandardMaterial();shed.patch(plain);
 const dyed=plain.clone(),before=plain.onBeforeCompile,k=plain.customProgramCacheKey();dyed.onBeforeCompile=s=>{before.call(dyed,s);s.fragmentShader='uniform vec3 nrCoat;\n'+s.fragmentShader;};dyed.customProgramCacheKey=()=>k+'|dyed';shed.patch(dyed);
 for(const m of [plain,dyed]){const s={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(s);for(const t of [s.vertexShader,s.fragmentShader])assert.equal(t.split('varying vec3 taleAt;').length,2);assert.equal(s.fragmentShader.split('uniform float taleShed;').length,2);assert.equal(s.uniforms.taleShed,shed.u.taleShed);}
 assert.notEqual(plain.customProgramCacheKey(),dyed.customProgramCacheKey());
});
console.log(n+' checks'+(process.exitCode?', not all good':' good'));process.exit(process.exitCode||0);
