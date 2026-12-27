/* The winter feast, without a browser: dates, memory, reaching for a post, the road and the herd. */
import assert from 'node:assert/strict';
import * as R from '../assets/wreath-road/rules.mjs';
import {PLAN,roadLines,placePosts,lengthOf,distanceToLine,even,findMeadow,meadowAt} from '../assets/wreath-road/road.mjs';
import {Pile,buildWreath,buildFir,buildHayHeap,outward} from '../assets/wreath-road/art.js';
import {jointNamed} from '../assets/horse-joints.mjs';
import fs from 'node:fs';
import {createHerd,bodyGap,places} from '../assets/wreath-road/herd.mjs';
let n=0;const test=(name,fn)=>{fn();n++;console.log('ok',name);};
const day=(y,m,d,h=12)=>new Date(y,m-1,d,h);
test('runs from 21 December to 6 January, every year',()=>{
 for(const y of [2026,2027,2028,2035]){assert(!R.feastOn(day(y,12,20,23)));assert(R.feastOn(day(y,12,21,0)));assert(R.feastOn(day(y,12,24)));assert(R.feastOn(day(y,12,31,23)));assert(R.feastOn(day(y+1,1,1,0)));assert(R.feastOn(day(y+1,1,6,23)));assert(!R.feastOn(day(y+1,1,7,0)));assert(!R.feastOn(day(y,7,1)));
  assert.equal(R.feastYear(day(y,12,21)),y);assert.equal(R.feastYear(day(y+1,1,6)),y);}
 assert(!R.feastOn(day(2028,2,29)));assert.equal(R.daysLeft(day(2026,12,21)),17);assert.equal(R.daysLeft(day(2027,1,6,10)),1);assert.equal(R.daysLeft(day(2027,3,6)),0);});
test('a test address shows or hides it on any day',()=>{assert(R.feastRuns('?qa&feast=on',day(2026,7,1)));assert(!R.feastRuns('?feast=off&qa',day(2026,12,24)));assert(R.feastRuns('?qa',day(2026,12,24)));assert(!R.feastRuns('?feast=letters',day(2026,12,24)));assert(!R.feastRuns('?qa',day(2026,7,1)));assert(!R.feastRuns('?feaston',day(2026,7,1)));});
const S=PLAN.map((p,i)=>({...p,posts:Array.from({length:6+i},(_,k)=>[k*12,(k%2?3:-3)+i*50,0])}));
test('every wreath counts once, stretches open in order, gifts come once',()=>{
 let rec=R.sanitizeWreaths(null,S);assert.equal(R.currentStretch(rec,S).id,'home');assert.equal(R.hang(rec,S,'barley',0,2026),null);
 const gifts=[];let out;for(const q of S)for(let i=0;i<q.posts.length;i++){out=R.hang(rec,S,q.id,i,2026);assert.equal(out.n,i+1);assert.equal(R.hang(rec,S,q.id,i,2026),null);if(out.gift)gifts.push(out.gift);rec=R.sanitizeWreaths(JSON.parse(JSON.stringify(rec)),S);}
 assert(out.all);assert.deepEqual(gifts,['wreath','lantern']);assert.equal(R.herdHome(rec,S,2026).gift,'bell');assert.equal(R.herdHome(rec,S,2026).gift,null);assert.equal(rec.herd.times,2);assert.equal(R.litTotal(rec,S),40);
 R.takeDown(rec,S);assert.equal(R.litTotal(rec,S),0);assert.equal(Object.keys(rec.gifts).length,3);});
test('lights survive a broken save, a longer road and another year',()=>{
 const rec=R.sanitizeWreaths({lit:{home:63,barley:5,peak:-4,pines:'x'},done:{home:2026},gifts:{wreath:2026,crown:1},wear:{wreath:false}},S);assert.equal(rec.lit.home,63);assert.equal(rec.lit.barley,5);assert.equal(rec.lit.peak,0);assert.equal(rec.lit.pines,0);assert.equal(rec.wear.wreath,false);assert(!('crown' in rec.gifts));
 const longer=S.map(q=>q.id==='home'?{...q,posts:[...q.posts,[90,0,0]]}:q),next=R.sanitizeWreaths(rec,longer);assert.equal(R.litCount(next,longer[0]),7);assert.equal(R.currentStretch(next,longer).id,'barley');
 for(const junk of [undefined,1,'a',[],{lit:null,done:4}])assert.equal(R.litTotal(R.sanitizeWreaths(junk,S),S),0);});
test('a post can be reached at a trot, for long enough to press a button',()=>{
 const rec=R.sanitizeWreaths(null,S),posts=[[3.2,0,0]];for(const v of [2,4.5,7]){let t=0;for(let z=-30;z<30;z+=v/60)if(R.postInReach({x:0,z,heading:0},posts,rec,'home'))t+=1/60;assert(t>1.7,`${v} m/s gives ${t}`);}
 assert.equal(R.postInReach({x:0,z:-20,heading:0},posts,rec,'home'),null);assert.equal(R.postInReach({x:0,z:-8.5,heading:Math.PI},posts,rec,'home'),null);});
test('coming back: the feast says once where it stands',()=>{
 const rec=R.sanitizeWreaths(null,S);assert.equal(R.welcome(rec,S,2026),'hint');rec.told=2026;assert.equal(R.welcome(rec,S,2026),'none');assert.equal(R.welcome(rec,S,2027),'hint');
 R.hang(rec,S,S[0].id,0,2026);assert.equal(R.welcome(rec,S,2026),'some');
 for(let i=1;i<S[0].posts.length;i++)R.hang(rec,S,S[0].id,i,2026);assert.equal(R.welcome(rec,S,2026),'next');
 for(const q of S)q.posts.forEach((_,i)=>R.hang(rec,S,q.id,i,2026));assert.equal(R.welcome(rec,S,2026),'herd');
 R.herdHome(rec,S,2026);assert.equal(R.welcome(rec,S,2026),null);assert.equal(R.welcome(rec,S,2027),'again');rec.told=2027;assert.equal(R.welcome(rec,S,2027),null);
 R.takeDown(rec,S);assert.equal(R.welcome(rec,S,2027),'none');
});
test('a ride can be left at every moment, and another ride gets its day back',()=>{
 const at=o=>R.rideState({on:true,film:false,blocked:false,flying:false,other:false,...o});
 assert.equal(at({}),'ride');assert.equal(at({flying:true,other:true}),'air');assert.equal(at({other:true}),'rest');assert.equal(at({blocked:true,flying:true}),'hidden');assert.equal(at({film:true}),'off');assert.equal(at({on:false}),'off');assert.equal(at({on:false,flying:true}),'off');
 // whenever the evening is held, a stop button can be reached: on the sign (ride, air) or after closing the page (hidden)
 for(const film of [false,true])for(const blocked of [false,true])for(const flying of [false,true])for(const other of [false,true]){const state=at({film,blocked,flying,other});if(R.holdsEvening(state))assert(['ride','air','hidden'].includes(state));if(state==='rest'||state==='off')assert(!R.holdsEvening(state));if(flying&&!blocked&&!film)assert.equal(state,'air');}
 assert(!R.holdsEvening(at({on:false})));});
test('the wreath for the neck is lit on the side of the light',()=>{
 const pile=new Pile();buildWreath(pile,{fine:true,seed:11,centre:[0,0,0],R:.3,tube:.047,hang:false,snow:false,fir:1.1});assert(outward(pile)>9000);assert.equal(outward(pile),0,'every triangle looks the way of its normals');});
const T={BufferGeometry:class{constructor(){this.a={};}setAttribute(k,v){this.a[k]=v;return this;}setIndex(i){this.index=i;return this;}computeBoundingSphere(){}computeBoundingBox(){}},BufferAttribute:class{constructor(a,n){this.array=a;this.itemSize=n;}}};
for(const k of ['Float32','Uint32','Uint16','Uint8','Int8'])T[k+'BufferAttribute']=class{constructor(a,n){this.array=a;this.itemSize=n;}};
test('whatever the kit builds is lit from the side the light is on',()=>{
 const make={fir:p=>buildFir(p,{seed:2,height:4.6}),'far fir':p=>buildFir(p,{seed:2,height:4.6,far:true}),hay:p=>buildHayHeap(p,{seed:3})};
 for(const [name,fn] of Object.entries(make)){const p=new Pile();fn(p);assert(p.i.length>900,name);p.geometry(T);assert.equal(outward(p),0,name+' is wound outwards when it is made into a mesh');}});
test('near and far the Christmas tree is the same tree',()=>{
 for(const height of [3.4,4.6]){const near=new Pile(),needles=new Pile(),far=new Pile(),a=buildFir(near,{seed:2,height,needles}),b=buildFir(far,{seed:2,height,far:true});assert.equal(a.length,b.length,'the same lights');assert(a.every((p,i)=>Math.hypot(...p.map((v,k)=>v-b[i][k]))<.06),'in the same places');assert(a.length>20,`${a.length} lights`);assert(needles.i.length/3>12000);
  assert(near.i.length/3+needles.i.length/3<75000,'not too heavy near');assert(far.i.length/3<13000,'light far away');
  const box=p=>{let w=0,h=0;for(let i=0;i<p.count;i++){w=Math.max(w,Math.hypot(p.p[i*3],p.p[i*3+2]));h=Math.max(h,p.p[i*3+1]);}return [w,h];},[w,h]=box(needles),[v,g]=box(far);assert(Math.abs(w-v)<.35,`${w} ${v}`);assert(h>height*.85&&g>height*.95&&g<height*1.25,`${h} ${g}`);}});
test('the gifts find neck and back on the horse body of today and on the older one',()=>{
 const today=['DEF-pelvis','DEF-spine_03','DEF-neck_01','DEF-neck_03','DEF-head'].map(name=>({name})),older=['pelvis_08','neck_01_014','neck_03_016'].map(name=>({name}));
 const src=fs.readFileSync(new URL('../assets/wreath-road/gifts.js',import.meta.url),'utf8'),asked=[...new Set([...src.matchAll(/(?:m\.bone\(|jointNamed\([\w.]+,)'([^']+)'/g)].map(q=>q[1]))];assert(asked.length>=3);
 for(const name of asked)for(const bones of [today,older])assert(jointNamed(bones,name),name);assert(!/b\.name===/.test(src),'joints are never asked for by one body\'s own name');
 const wings=fs.readFileSync(new URL('../assets/akhal-wings.js',import.meta.url),'utf8');assert(/CLUB_PRIZE_APPEARANCES\[over\.theme\]\?jointsOf\(\)/.test(wings),'prize horses are given neck and tail for their motes');});
test('the hint goes on along the road',()=>{const rec=R.sanitizeWreaths(null,S);assert.equal(R.nextPost({x:0,z:0},S[0].posts,rec,'home'),0);rec.lit.home=3;assert.equal(R.nextPost({x:14,z:0},S[0].posts,rec,'home'),2);rec.lit.home=63;assert.equal(R.nextPost({x:14,z:0},S[0].posts,rec,'home'),null);
 assert(Math.abs(R.arrow({x:0,z:0,heading:0},[0,10]).turn)<1e-9);assert(R.arrow({x:0,z:0,heading:0},[5,5]).turn>0);});
test('posts stand beside the road, on alternating sides, on good ground only',()=>{
 const lines=roadLines({ground:[[[-3,-20],[-3,-22],[1,-22],[2,-31],[-14,-41],[-30,-58]],[[2,-31],[27,-31],[39,-39]],[[53,-57],[96,-70],[140,-84],[184,-97],[214,-105]]]});
 for(const q of PLAN){const line=lines[q.id];assert(line.length>3&&line.flat().every(Number.isFinite),q.id);
  const posts=placePosts(line,{spacing:q.spacing,side:q.side,room:(x,z)=>Math.hypot(x-140,z+80)>4?1:0});assert(posts.length>=2&&posts.length<31);
  for(const p of posts){const d=distanceToLine(line,p[0],p[1]);assert(d>2.5&&d<4.6,`${q.id} ${d}`);assert(Math.hypot(p[0]-140,p[1]+80)>4);
   const ax=Math.cos(p[2]),az=-Math.sin(p[2]);assert(ax*(p[3]-p[0])+az*(p[4]-p[1])>2.4,'the arm points at the road');}}
 console.log('  metres',Object.fromEntries(PLAN.map(q=>[q.id,Math.round(lengthOf(lines[q.id]))])));});
export const HERD=[{lane:-.95,gap:0,scale:1.02},{lane:1.05,gap:1.9,scale:1},{lane:-1.0,gap:2.6,scale:.98},{lane:1.1,gap:2.2,scale:1.03},{lane:-1.1,gap:2.4,scale:.66},{lane:.9,gap:2.7,scale:1},{lane:-1.0,gap:2.6,scale:1.05}];
test('the herd comes home and no horse touches another, or the rider',()=>{
 for(const [road,heaps] of [[[[-60,-90],[-30,-58],[-14,-41],[2,-34]],[{x:9,z:-39,r:1.1},{x:14.5,z:-44.5,r:1.1}]],[[[-60,-20],[0,0]],[{x:13,z:4,r:1.1},{x:19,z:-3,r:1.1}]],[[[0,-80],[8,-40],[0,0]],[{x:4,z:9,r:1.1},{x:-3,z:14,r:1.1}]]])for(const hz of [60,24,11]){
  const herd=createHerd({road,heaps,members:HERD}),rider={x:herd.exit.x-herd.exit.tz*9,z:herd.exit.z+herd.exit.tx*9,heading:Math.atan2(herd.exit.tz,-herd.exit.tx)};let least=9,person=9,t=0,jump=0;
  while(!herd.arrived()&&t<240){const was=herd.horses.map(h=>[h.x,h.z]);herd.step(1/hz,rider);t+=1/hz;herd.horses.forEach((h,i)=>{jump=Math.max(jump,Math.hypot(h.x-was[i][0],h.z-was[i][1])*hz);for(const o of herd.horses)if(o.i>h.i)least=Math.min(least,bodyGap(h,o));person=Math.min(person,bodyGap(h,{...rider,scale:1}));});}
  assert(herd.horses.length>=5);assert(herd.arrived(),`arrived after ${t}`);assert(least>.12,`horses ${least.toFixed(2)} at ${hz}`);assert(person>.3,`rider ${person.toFixed(2)}`);assert(jump<6,`jump ${jump}`);
  // a while at the hay, and the mare visits
  let state='',near=9;for(let k=0;k<hz*60&&state!=='near';k++){herd.step(1/hz,rider);state=herd.meet(rider,1/hz);if(herd.guest)for(const o of herd.horses)if(o!==herd.guest)near=Math.min(near,bodyGap(herd.guest,o));}
  assert.equal(state,'near','a horse comes to the rider');assert(near>0,`visit past the others ${near.toFixed(2)}`);console.log('  herd',hz,'Hz',t.toFixed(0)+'s','least gap',least.toFixed(2),'rider',person.toFixed(2),'visit',near.toFixed(2),'guest',herd.guest.i);}});
test('the hay lies on open ground beside the road, and the herd gets there',()=>{
 const road=even([[-60,-90],[-30,-58],[-14,-41],[2,-31]]);for(const block of [[],[[10,-45,6]],[[14,-40,9],[-20,-30,8]]]){
  const open=(x,z)=>Math.abs(x)<25.5&&z>-23.5||block.some(b=>Math.hypot(x-b[0],z-b[1])<b[2]+1.2)?0:1,m=findMeadow(road,{open});assert(m,'found');assert(Number.isFinite(m.score),'the places are really compared');for(const h of m.heaps)assert(open(h.x,h.z)>0);assert(open(m.rider.x,m.rider.z)>0);
  const herd=createHerd({road:m.road,heaps:m.heaps,members:HERD,rider:m.rider}),rider={...m.rider,scale:1};let t=0,least=9,person=9;while(!herd.arrived()&&t<140){herd.step(1/30,rider);t+=1/30;for(const a of herd.horses){person=Math.min(person,bodyGap(a,rider));for(const b of herd.horses)if(b.i>a.i)least=Math.min(least,bodyGap(a,b));}}
  assert.equal(herd.horses.length,7);assert(herd.arrived()&&t<100,`arrived ${t.toFixed(0)}`);assert(least>.12,`horses ${least}`);assert(person>.6,`rider ${person}`);console.log('  meadow',m.centre.map(Math.round),t.toFixed(0)+'s',least.toFixed(2),person.toFixed(2));}});
test('the chosen meadow in the crook of the road',()=>{
 const lines=roadLines({ground:[[[1,-22],[2,-31],[-14,-41],[-30,-58]]]}),road=[...lines.pines].reverse(),m=meadowAt(road,{});assert(m);assert.equal(meadowAt(road,{open:(x,z)=>Math.hypot(x+7,z+42)<3?0:1}),null);
 const herd=createHerd({road:m.road,heaps:m.heaps,members:HERD,rider:{...m.rider,scale:1}});assert.equal(herd.horses.length,7);let t=0,least=9,person=9;
 while(!herd.arrived()&&t<100){herd.step(.05,{...m.rider,scale:1});t+=.05;for(const a of herd.horses){person=Math.min(person,bodyGap(a,{...m.rider,scale:1}));for(const b of herd.horses)if(b.i>a.i)least=Math.min(least,bodyGap(a,b));}}
 assert(herd.arrived()&&t<70,`arrived ${t}`);assert(least>.12,`horses ${least}`);assert(person>.6,`rider ${person}`);console.log('  chosen',t.toFixed(0)+'s',least.toFixed(2),person.toFixed(2),herd.horses.map(h=>[h.x.toFixed(1),h.z.toFixed(1)].join('/')).join(' '));});
test('at night every kind of snow on the ground is darker: fresh, wind-packed, trodden on a trail, and on a bank',()=>{
 const text=f=>fs.readFileSync(new URL('../assets/'+f,import.meta.url),'utf8'),rule=text('wreath-road/winter.js').match(/\.replace\(\/(snowTex[^\n]*?)\/g,'([^']*)'\)/);assert(rule);
 for(const [f,places] of [['terrain-realism.js',4],['ground-realism.mjs',2]]){const s=text(f).replace(new RegExp(rule[1],'g'),rule[2]);
  assert.equal((s.match(/wrNight\[0\]\)\*snowTex\*/g)||[]).length,places,f);assert.equal((s.match(/snowTex\*/g)||[]).length,places,f+': one kind of snow would shine at night');}
});
console.log(n+' checks passed');
