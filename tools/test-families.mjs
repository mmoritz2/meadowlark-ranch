// Foals and families: who comes along, who stays little, good homes and what they write. node --test tools/test-families.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as F from '../assets/families/plan.mjs';import * as P from '../assets/families/play.mjs';import {runAlong,sides,waitAt,PLACE} from '../assets/side-by-side.mjs';
const horse=(id,o={})=>({id,name:'Star'+id,breed:'bay',level:1,stats:{speed:2,stamina:2,jump:2,accel:2,agility:2},...o});
test('up to three come along; one more sends the longest one home',()=>{
 const s={horses:[1,2,3,4,5].map(i=>horse(i)),companion:null};
 F.takeAlong(s,1);assert.equal(s.companion,1);assert.equal('along' in s,false);
 F.takeAlong(s,2);F.takeAlong(s,3);assert.deepEqual([s.companion,s.along],[1,[2,3]]);
 F.takeAlong(s,4);assert.deepEqual(F.together(s),[2,3,4]);
 F.takeAlong(s,3);assert.deepEqual(F.together(s),[2,4]);
 F.takeAlong(s,2);F.takeAlong(s,4);assert.deepEqual([s.companion,'along' in s],[null,false]);
 F.takeAlong(s,1,2);F.takeAlong(s,2,2);F.takeAlong(s,3,2);assert.deepEqual(F.together(s),[2,3],'a phone has two');
 s.horses=s.horses.filter(h=>h.id!==2);assert.deepEqual(F.together(s),[3],'a horse that is gone does not hold a place');});
test('a foal grows up in a day or at level 3, and not while it stays little',()=>{
 const now=1e12,h=horse(1,{foal:true,born:now-F.DAY-1});assert.equal(F.growsUp(h,now),true);
 F.stayLittle(h,true,now);assert.equal(h.little,true);assert.equal(F.growsUp(h,now+50*F.DAY),false);h.level=9;assert.equal(F.growsUp(h,now),false);h.level=1;
 F.stayLittle(h,false,now);assert.equal('little' in h,false);assert.equal(F.growsUp(h,now+F.DAY-5),false,'one more day');assert.equal(F.growsUp(h,now+F.DAY+5),true);
 assert.equal(F.stayLittle(horse(2),true,now),false,'a grown horse cannot be made little');});
test('three different people ask for every horse, always the same three, each with a reason that names it',()=>{
 const kinds=[{},{foal:true},{foal:true,little:true},{dragon:true},{wings:true},{horn:true},{coat:'aurora'},{bond:80}];let n=0;const asked=new Set();
 for(const k of kinds)for(let id=1;id<40;id++){const h=horse(id,k),see=F.sees(h,{height:id%3?1.6:1.3,heavy:id%5===0}),a=F.whoAsks(h,see),b=F.whoAsks(h,see);n++;
  assert.equal(a.length,3);assert.deepEqual(a.map(x=>x.f.id),b.map(x=>x.f.id));assert.equal(new Set(a.map(x=>x.f.id)).size,3);for(const x of a){assert.ok(!x.why.includes('{n}'));asked.add(x.f.id);}}
 assert.equal(asked.size,F.FAMILIES.length,'everybody gets a turn');
 const d=F.whoAsks(horse(7,{dragon:true}),F.sees(horse(7,{dragon:true})));assert.equal(d[0].f.id,'bjorn');
 const l=F.whoAsks(horse(7,{foal:true,little:true}),F.sees(horse(7,{foal:true,little:true})));assert.ok(l.every(x=>x.own));
 const homes=[1,2,3].map(i=>({h:horse(i),fam:'bjorn',t:0,n:0}));assert.notEqual(F.whoAsks(horse(7,{dragon:true}),F.sees(horse(7,{dragon:true})),homes)[0].f.id,'bjorn','whoever has three lets others go first');});
test('who may not go: an egg, the foal of the tale, the one you ride, the only one, one that is busy',()=>{
 const s={horses:[horse(1),horse(2),horse(3,{foal:true}),horse(4,{taleFoal:true}),horse(5,{egg:true,foal:true})]};
 const no=(id,o)=>F.mayGo(s,s.horses.find(h=>h.id===id),o);assert.equal(no(2,{riding:1}),'');assert.equal(no(3,{riding:1}),'');for(const [id,o] of [[1,{riding:1}],[4,{}],[5,{}],[2,{busy:2}]])assert.ok(no(id,o));
 assert.ok(F.mayGo({horses:[horse(1),horse(3,{foal:true})]},horse(1),{}));
 assert.match(F.mayGo({...s,breeding:{a:2,b:1}},s.horses[1],{riding:1}),/foal/);assert.match(F.mayGo({...s,foalq:{active:3,idx:2}},s.horses[2],{riding:1}),/first steps/);assert.equal(F.mayGo({...s,foalq:{active:3,idx:6}},s.horses[2],{riding:1}),'');
 const src=readFileSync(new URL('../assets/features/breeding.js',import.meta.url),'utf8'),story=src.slice(src.indexOf('const FOAL_STORY=['));assert.equal((story.slice(0,story.indexOf('\n];')).match(/type:'/g)||[]).length,F.STEPS);});
test('it goes, writes three letters and then once a month, grows up there, and comes home whole',()=>{
 const t0=1e12,s={horses:[horse(1),horse(2,{foal:true,born:t0,gear:{saddle:'x1'},bond:44,out:true}),horse(3)],companion:2,along:[3],whistleHorse:2};
 const before=structuredClone(s.horses[1]);assert.ok(F.giveHome(s,2,'lotte',t0));assert.deepEqual(s.horses.map(h=>h.id),[1,3]);assert.deepEqual([s.companion,s.along,s.whistleHorse],[3,undefined,undefined]);assert.equal(F.giveHome(s,1,'nobody',t0),null);
 assert.deepEqual(F.news(s,t0+.5*F.DAY),[]);
 const first=F.news(s,t0+1.01*F.DAY);assert.deepEqual(first.map(x=>!!x.grown),[true,false]);assert.equal(s.homes[0].h.foal,false);assert.deepEqual(first[1].r,{items:{carrot:3}});assert.deepEqual(F.news(s,t0+1.02*F.DAY),[]);
 const late=[];for(let d=2;d<400;d++)for(const x of F.news(s,t0+d*F.DAY+99)){late.push(d);assert.ok(x.body.includes('Star2')&&!x.body.includes('{n}'));}
 assert.deepEqual(late.slice(0,5),[4,10,40,70,100]);assert.equal(late.length,2+Math.floor((399-10)/30));
 const h=F.comeHome(s,2);assert.equal(h.name,before.name);assert.deepEqual([h.gear,h.bond,h.out],[before.gear,44,true]);assert.equal('homes' in s,false);assert.equal(s.horses.length,3);assert.equal(F.comeHome(s,2),null);});
test('somebody who was away for a year finds one letter of a home, not thirteen',()=>{const s={horses:[horse(1)],homes:[{h:horse(2),fam:'ada',t:0,n:0}]};assert.equal(F.news(s,365*F.DAY).length,1);});
test('no word of a letter says he or she about a horse',()=>{for(const f of F.FAMILIES)for(const t of [...f.likes.map(x=>x[1]),...f.news,...F.LATER,F.LITTLE_NEWS])assert.doesNotMatch(t,/\b(he|she|his|her|him|hers)\b/i,t);
 for(const f of F.FAMILIES){assert.equal(f.news.length,3);assert.ok(f.likes.length>=2);}assert.ok(F.FAMILIES.filter(f=>f.likes.some(([k])=>k==='any')).length>=3);});
test('two foals play: they run, stay on their meadow, never into each other, and end nose to nose',()=>{
 for(let seed=1;seed<30;seed++){let q=seed*7919;const rnd=()=>(q=(q*16807)%2147483647)/2147483647,mk=(x,z)=>({pos:{x,z},heading:0}),a=mk(0,0),b=mk(3+seed%6,1),g=P.begin(a,b,rnd);let t=0,ran=0,least=9,far=0,pushed=0,did=new Set();
  for(;t<90;t+=1/30){const o=P.play(g,1/30,{rnd,free:(x,z)=>x>-9});if(!o)break;for(const [e,w] of [[a,o.a],[b,o.b]]){did.add(w.do);const d=Math.hypot(w.x-e.pos.x,w.z-e.pos.z);if(w.speed&&d>.05){let dh=(Math.atan2(w.x-e.pos.x,w.z-e.pos.z)-e.heading)%(Math.PI*2);if(dh>Math.PI)dh-=Math.PI*2;if(dh<-Math.PI)dh+=Math.PI*2;e.heading+=dh*Math.min(1,3/30);const v=w.speed/30;e.pos.x+=Math.sin(e.heading)*v;e.pos.z+=Math.cos(e.heading)*v;ran+=v;}}   // they turn as slowly as the game's horses
   if(P.apart(a,b))pushed++;
   if(g.step==='run')least=Math.min(least,Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z));far=Math.max(far,Math.hypot(a.pos.x-g.mid.x,a.pos.z-g.mid.z));}
  assert.ok(t<60&&t>8,'a game has an end: '+t);assert.ok(ran>40,'they really run: '+ran);assert.ok(least>1.05,'not into each other: '+least+' seed '+seed);assert.ok(pushed<t*30*.06,'hardly ever pushed: '+pushed+' of '+Math.round(t*30));assert.ok(far<10,'near the place: '+far);assert.ok(did.has('nuzzle')&&did.has('toss'));}});
test('no tree is strewn on their places, and nobody can build on them',async()=>{
 const {GLADES}=await import('../assets/shadow-clock/rules.mjs'),{BUILDING_PLOTS,PLOT_HALF}=await import('../assets/make-room.mjs');
 for(const f of F.FAMILIES){const [x,z,t]=f.at,g=GLADES.find(g=>Math.hypot(g.x-x,g.z-z)<3&&g.trees&&g.r>=6);assert.ok(g,f.id);for(const p of BUILDING_PLOTS)assert.ok(Math.hypot(p[0]-x,p[1]-z)>PLOT_HALF+4&&Math.hypot(p[0]-g.x,p[1]-g.z)>PLOT_HALF+g.r-1.5,f.id+' beside the plot '+p);assert.ok(Math.hypot(x,z)<450);}});
test('only two that are near and rested play',()=>{const f=(x,o={})=>({pos:{x,z:0},...o});assert.equal(P.pair([f(0),f(40)],0),null);assert.equal(P.pair([f(0),f(3,{busy:true})],0),null);assert.equal(P.pair([f(0),f(3,{until:9})],5),null);assert.equal(P.pair([f(0),f(9),f(12)],5).length,2);});
test('three at your side: left, right and one further out, and nobody inside anybody, whatever their size',()=>{
 for(const [first,second] of [[PLACE.foal,PLACE.foal],[PLACE.grown,PLACE.foal],[PLACE.foal,PLACE.grown],[PLACE.grown,PLACE.grown]]){
  const lead={pos:{x:0,z:0},heading:0,speed:6},all=[0,1,2].map(i=>({pos:{x:(i-1)*2,z:-4-i},heading:0,wsp:0,rest:0}));let least=9;
  const run=(sec,free,turn=0)=>{for(let t=0;t<sec;t+=1/30){lead.heading+=turn/30;lead.pos.x+=Math.sin(lead.heading)*6/30;lead.pos.z+=Math.cos(lead.heading)*6/30;const dir=sides(all,lead);all.forEach((a,i)=>runAlong(a,lead,1/30,{place:i===2?PLACE.third:i?second:first,dir:dir[i],nth:i,free}));}},
   apart=()=>{let m=99;for(let i=0;i<3;i++)for(let k=0;k<i;k++)m=Math.min(m,Math.hypot(all[i].pos.x-all[k].pos.x,all[i].pos.z-all[k].pos.z));return m;};
  run(14);const side=all.map(a=>a.pos.x-lead.pos.x);assert.ok(side[0]*side[1]<0&&Math.abs(side[2])>4&&side[2]*side[0]>0,String(side));assert.ok(apart()>2.4,'apart '+apart());assert.ok(all.every(a=>Math.hypot(a.pos.x-lead.pos.x,a.pos.z-lead.pos.z)<5));
  run(9,(x,z)=>Math.abs(x-lead.pos.x)<1.2);assert.ok(all.every(a=>Math.abs(a.pos.x-lead.pos.x)<.7),'in line through the gate');assert.ok(apart()>1.9,'in line '+apart());run(9);assert.ok(apart()>2.4,'and out again '+apart());run(6,undefined,.5);assert.ok(apart()>2,'round a bend '+apart());}});
test('the first two keep the side they stand on; one alone chooses for itself',()=>{const lead={pos:{x:0,z:0},heading:0},at=x=>({pos:{x,z:-2}});assert.deepEqual(sides([],lead),[]);assert.deepEqual(sides([at(1)],lead),[null]);assert.deepEqual(sides([at(1),at(-1)],lead),[1,-1]);assert.deepEqual(sides([at(-1),at(1),at(0)],lead),[-1,1,-1]);
 const a=at(1),b=at(-1);sides([a,b],lead);a.flank=b.flank={on:true};lead.heading=Math.PI;assert.deepEqual(sides([a,b],lead),[1,-1],'on the way nobody changes over');});
test('people who live where you cannot go yet do not ask; three from Cottonwood always do',()=>{const h=horse(7),only=F.whoAsks(h,F.sees(h),[],f=>f.place==='Cottonwood');assert.deepEqual(only.map(x=>x.f.place),['Cottonwood','Cottonwood','Cottonwood']);});
test('you stop: each waits on its own side, nobody stands in anybody and nobody goes through your horse',()=>{
 for(const spots of[[[1.7,-1.4],[1.5,-1.9],[4.3,-.2]],[[-21,-12],[-23,-6],[-7,-6]],[[.5,-8],[.4,-9],[.3,-11]],[[3,2],[3,3],[3,4.5]]])for(const turned of[0,2.4]){
  const L={pos:{x:0,z:0},heading:turned,speed:0},cs=Math.cos(turned),sn=Math.sin(turned),l=spots.map(([s,b])=>({pos:{x:cs*s+sn*b,z:-sn*s+cs*b},heading:0,rest:0}));let least=9,moved=0;
  for(let i=0;i<60*30;i++){const flank=sides(l,L);l.forEach((a,nth)=>{const to=waitAt(a,L,flank[nth]||1,nth,l.slice(0,nth));if(!to)return;const dx=to.x-a.pos.x,dz=to.z-a.pos.z,want=Math.atan2(dx,dz);let dh=(want-a.heading)%(Math.PI*2);if(dh>Math.PI)dh-=Math.PI*2;if(dh<-Math.PI)dh+=Math.PI*2;a.heading+=dh*Math.min(1,3/60);const v=Math.min(9.5,1.6+Math.hypot(dx,dz)*.55);a.pos.x+=Math.sin(a.heading)*v/60;a.pos.z+=Math.cos(a.heading)*v/60;if(i>60*20)moved++;});
   if(i>90)for(const a of l)least=Math.min(least,Math.hypot(a.pos.x,a.pos.z));}
  const d=l.map(a=>Math.hypot(a.pos.x,a.pos.z)),gap=(a,b)=>Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z);
  assert.equal(moved,0,'they stand still: '+moved);assert.ok(least>1.15,'through your horse '+least.toFixed(2)+' '+JSON.stringify(spots));assert.ok(Math.max(...d)<5.7,'near you '+d.map(v=>v.toFixed(1)));assert.ok(Math.min(gap(l[0],l[1]),gap(l[1],l[2]),gap(l[0],l[2]))>1.6,'on top of each other');}});
