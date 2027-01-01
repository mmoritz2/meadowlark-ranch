/* The valley tales (assets/valley-tales/): how far each has come, the words, what is kept. node --test tools/test-valley-tales.mjs */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as R from '../assets/valley-tales/rules.mjs';
import * as W from '../assets/valley-tales/words.mjs';
import * as P3 from '../assets/valley-tales/places3.mjs';import {along} from '../assets/valley-tales/places2.mjs';
import {TREE,gateGlade,plantTaleTree,RING,ROUND,at as ring,TRACK} from '../assets/valley-tales/places.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),fresh=()=>R.sanitize(null),TODAY='Mon Dec 28 2026';
test('a tale goes step by step to its end, and every step ends once',()=>{
 for(const t of R.TALES){
  const r=fresh();assert.equal(R.stepOf(r,t.id),'');assert.equal(R.share(r,t.id),0);assert.ok(R.begin(r,t.id));assert.ok(!R.begin(r,t.id));assert.equal(r.follow,t.id);let share=0;
  t.steps.forEach((s,i)=>{assert.equal(R.stepOf(r,t.id),s);assert.ok(R.share(r,t.id)>share);share=R.share(r,t.id);
   for(const other of t.steps)if(other!==s)assert.equal(R.advance(r,t.id,other,TODAY),false);
   const to=R.advance(r,t.id,s,TODAY);assert.equal(to,t.steps[i+1]||'done');assert.equal(R.advance(r,t.id,s,TODAY),false);});
  assert.equal(R.stepOf(r,t.id),'done');assert.equal(R.share(r,t.id),1);assert.equal(r.follow,null);assert.equal(r.done[t.id],TODAY);assert.ok(!R.begin(r,t.id));assert.equal(R.finished(r),1);
 }
 const r=fresh();assert.ok(!R.begin(r,'nothing'));assert.equal(R.advance(r,'nothing','x',TODAY),false);assert.equal(R.taleOf('__proto__'),null);
});
test('one is followed at a time, and it can be laid aside without losing the place',()=>{
 const r=fresh();R.begin(r,'gate');R.advance(r,'gate','shut',TODAY);R.begin(r,'letter');assert.equal(r.follow,'letter');assert.ok(R.follow(r,null));assert.equal(R.stepOf(r,'gate'),'hook');assert.ok(R.follow(r,'gate'));assert.ok(!R.follow(r,'nobody'));assert.equal(r.follow,'gate');
 for(const s of ['hook','glass','lantern','hang'])R.advance(r,'gate',s,TODAY);assert.ok(!R.follow(r,'gate'));assert.equal(r.follow,null);assert.equal(R.stepOf(r,'letter'),'rook');
});
test('a broken save becomes a whole one, and a told tale stays told',()=>{
 for(const bad of [null,7,'x',[],{at:5,done:'a',follow:9},{at:{gate:'nowhere',letter:3},done:{gate:'yesterday',letter:1}},{at:[],done:[TODAY]},{follow:'gate',done:{gate:TODAY}}]){const r=R.sanitize(bad);assert.deepEqual(R.sanitize(r),r);assert.deepEqual(Object.keys(r).sort(),['at','done','follow','v']);for(const t of R.TALE_IDS)assert.ok(['','done'].includes(R.stepOf(r,t)));}
 const r=R.sanitize({at:{gate:'glass'},done:{gate:TODAY,letter:'2026'},follow:'gate',more:'words'});assert.deepEqual(r,{v:1,at:{},done:{gate:TODAY},follow:null});
 assert.deepEqual(R.sanitize({at:{gate:'glass',letter:'tell'},follow:'letter'}),{v:1,at:{gate:'glass',letter:'tell'},done:{},follow:'letter'});
});
test('nobody tells a stranger: Barleyfold must be open, and June must know the rider',()=>{
 assert.ok(!R.mayStart('gate',{open:()=>false}));assert.ok(R.mayStart('gate',{open:id=>id==='barleyfold'}));assert.ok(!R.mayStart('letter',{story:2}));assert.ok(R.mayStart('letter',{story:3}));assert.ok(!R.mayStart('kip',{open:()=>false}));assert.ok(R.mayStart('kip',{open:id=>id==='barleyfold'}));assert.ok(!R.mayStart('nothing',{story:99}));assert.ok(!R.mayStart('__proto__',{story:99}));for(const [t,place]of [['tracks','hollowpeak'],['thief','coyote'],['bell','hollowpeak']]){assert.ok(!R.mayStart(t,{story:99,open:()=>false}));assert.ok(R.mayStart(t,{open:id=>id===place}));}assert.ok(!R.mayStart('bridge',{story:2}));assert.ok(R.mayStart('bridge',{story:3,open:()=>false}));for(const [t,place]of [['still','ochre'],['punt','willowmere']])assert.ok(R.mayStart(t,{open:id=>id===place}));   // the quarters have no gate
});
test('every tale has all its words, and they are short enough to read aloud',()=>{
 const texts=[];const walk=v=>{if(typeof v==='string')texts.push(v);else if(typeof v==='function')[0,1,9,10,12].forEach(n=>texts.push(v(n)));else if(v&&typeof v==='object')Object.values(v).forEach(walk);};
 for(const t of R.TALES){const A=W.ABOUT[t.id];assert.ok(A.title&&A.little&&A.where&&A.page);for(const s of ['',...t.steps]){assert.ok(A.steps[s],t.id+' '+s);assert.ok(A.sign[s],t.id+' '+s);assert.ok(A.sign[s].length<28);}assert.ok(W.UI.ask[t.id]);for(const p of t.people)assert.ok(W.NAMES[p],p);}
 walk(W.GATE);walk(W.LETTER);walk(W.KIP);walk(W.TRACKS);walk(W.BRIDGE);walk(W.THIEF);walk(W.BELL);walk(W.STILL);walk(W.PUNT);walk(W.UI);walk(W.ABOUT);
 for(const s of texts){assert.ok(s.length<215,s);assert.doesNotMatch(s,/\p{Extended_Pictographic}|https?:|<|>/u,s);assert.doesNotMatch(s,/\b(stupid|idiot|hate|kill|dead|drunk|beer|wine|damn|hell)\b/i,s);}
 for(const w of [W.GATE,W.LETTER,W.KIP,W.TRACKS,W.BRIDGE,W.THIEF,W.BELL,W.STILL,W.PUNT])for(const list of Object.values(w))if(Array.isArray(list))for(const line of list)if(Array.isArray(line)){assert.equal(line.length,2);assert.ok(line[0]===''||W.NAMES[line[0]],line[0]);}
 assert.ok(W.readTime('No.')>=2.8);assert.ok(W.readTime('x'.repeat(200))<20);
});
test('nothing rests on luck, on hurry or on a date, and nothing counts down',()=>{
 for(const f of ['book.js','gate.js','letter.js','kip.js','tracks.js','bridge.js','thief.js','bell.js','rings.js','smithy.js','still.js','pump.js','punt.js','punt-things.js','critter.js','pillion.js','places2.mjs','places3.mjs','stage.js','ui.js','props.js','rules.mjs']){const s=read('assets/valley-tales/'+f);assert.doesNotMatch(s,/Math\.random|Date\.now|PointLight\(|SpotLight\(|window\.confirm|eval\(/,f);}
 const all=W.UI.intro+W.UI.all+JSON.stringify(W.ABOUT);assert.doesNotMatch(all,/hurry|only today|last chance|days left|before it is too late/i);
});
test('the people are really there, and the door to the tales is light',()=>{
 const page=read('ranch3d.html'),cast=read('assets/resident-cast.js'),riders=read('assets/features/story-quests.js');for(const t of R.TALES)for(const p of t.people)assert.match(['mia','theo'].includes(p)?riders:cast,new RegExp('\\b'+p+'\\b'),p);
 assert.ok(fs.statSync(new URL('../assets/features/valley-tales.js',import.meta.url)).size<16000);
 for(const t of R.TALE_IDS){const f=new URL('../assets/valley-tales/'+t+'.webp',import.meta.url),b=fs.readFileSync(f);assert.equal(b.toString('latin1',8,12),'WEBP');assert.ok(b.length<160000,t);}
 const door=read('assets/features/valley-tales.js');assert.doesNotMatch(door,/^import .*(book|stage|props|gate|letter|kip|tracks|bridge|thief|bell|still|punt|critter|pillion)\.js/m);assert.match(page,/G\.run\('talk',/);assert.match(page,/G\.run\('dlgOpen',/);
});
test('while a scene is on, nobody is hidden from the camera and no card comes in between',()=>{
 assert.match(read('assets/features/course-guide.js'),/d2<36&&!G\.valleyTales\?\.filming/);assert.match(read('assets/wreath-road/valley.js'),/!G\.valleyTales\?\.busy/);assert.match(read('assets/features/letter-day.js'),/G\.valleyTales\?\.busy/);
 const ui=read('assets/valley-tales/ui.js');for(const id of ['#wrCard','#ldCard','#turnHint','#ctx','#toasts'])assert.ok(ui.includes(id),id);
 assert.match(ui,/body\.dialogue-open #vtPane\{display:none!important\}/);   // the answers lie under it otherwise
});
test('however the woods are drawn, the tree of the lantern stands, and nothing grows where people walk',()=>{
 for(let round=0;round<20;round++){let n=round*7919+1;const lot=()=>{n=(n*16807)%2147483647;return n/2147483647;},plants={oak:[],pine:[],bush:[],boulder:[]},colliders=[];
  for(let i=0;i<1500;i++){const x=180+lot()*90,z=-200+lot()*100,k=['oak','pine','boulder','bush'][i%4],p={x,z,s:1,r:0};if(k!=='bush')colliders.push(p.col={x,z,r:.8});plants[k].push(p);}
  const gone=plantTaleTree(plants,colliders);assert.ok(gone>50&&gone<600,String(gone));
  const all=[...plants.oak,...plants.pine,...plants.boulder];for(const p of all)assert.ok(p.x===TREE.x||!gateGlade(p.x,p.z,1));assert.equal(colliders.length,all.length);assert.equal(plants.oak.filter(p=>p.x===TREE.x&&p.z===TREE.z).length,1);}
 for(const [x,z] of [[222,-143],[219,-141.6],[227.5,-171.5],[223.3,-147.9],[212.5,-136.6],[224.6,-126.6],[222.95,-135.3]])assert.ok(gateGlade(x,z),x+' '+z);
 for(const [x,z] of [[190,-80],[210,-98],[240,-150],[205,-160]])assert.ok(!gateGlade(x,z),x+' '+z);
 assert.match(read('ranch3d.html'),/plantTaleTree\(FOLIAGE,colliders\)/);
});
test('one hole higher every day, and nobody has to come back for it',()=>{
 const r=R.sanitize({done:{kip:TODAY}}),day=n=>new Date(new Date(TODAY).getTime()+n*864e5+36e5).toDateString();assert.equal(R.holesOf(r,TODAY),0);
 for(let n=0;n<14;n++)assert.equal(R.holesOf(r,day(n)),Math.min(10,n));assert.equal(R.holesOf(r,day(-3)),0);assert.equal(R.holesOf(fresh(),TODAY),0);assert.doesNotThrow(()=>R.holesOf(r,'nonsense'));
 for(let n=0;n<=10;n++)assert.ok(W.KIP.idle.bf_kip(n).length>10);assert.notEqual(W.KIP.idle.bf_kip(9),W.KIP.idle.bf_kip(10));
});
test('the ring is one round without a corner, both fences stand across it, and nothing grows on it',()=>{
 let far=0;for(let u=0;u<ROUND;u+=.5){const p=ring(u),q=ring(u+.5),d=Math.hypot(p.x-q.x,p.z-q.z);far+=d;assert.ok(d>.45&&d<.51,String(u));const turn=Math.abs(Math.atan2(Math.sin(q.h-p.h),Math.cos(q.h-p.h)));assert.ok(turn<.12,u+' '+turn);assert.ok(gateGlade(p.x,p.z)||TRACK.some(t=>Math.hypot(t[0]-p.x,t[1]-p.z)<3.5),p.x+' '+p.z);}
 for(const f of [RING.small,RING.wall]){let best=9;for(let u=0;u<ROUND;u+=.1){const p=ring(u),d=Math.hypot(p.x-f.x,p.z-f.z);if(d<best)best=d;}assert.ok(best<.1);}
 const page=read('ranch3d.html');assert.match(page,/riddenTracks:\[KIP_TRACK,/);assert.match(read('assets/features/course-clear.js'),/riddenTracks\|\|\[\]/);
});
test('the way of the horse that always comes back is one long run, without a corner and without a tree',()=>{
 const way=along(P3.REACH.way,.5),turn=(a,b)=>Math.abs(Math.atan2(Math.sin(b.h-a.h),Math.cos(b.h-a.h)));let far=0;for(let i=1;i<way.length;i++){far+=Math.hypot(way[i].x-way[i-1].x,way[i].z-way[i-1].z);assert.ok(turn(way[i-1],way[i])<.09,way[i].x+' '+way[i].z);}assert.ok(far>380&&far<430,String(far));
 for(const o of way)assert.ok(P3.TALE_GLADES3.some(g=>g.trees&&Math.hypot(g.x-o.x,g.z-o.z)<g.r-.7),o.x+' '+o.z);
 const [x,z]=P3.REACH.pump;for(let a=0;a<6.28;a+=.2)assert.ok(P3.TALE_GLADES3.some(g=>!g.trees&&Math.hypot(g.x-x-Math.sin(a)*4.4,g.z-z-Math.cos(a)*4.4)<g.r));   // no bush where two horses walk round
});
test('the punt comes ashore in a straight line, and the horse has dry ground before it',()=>{
 const {pool,punt,shore}=P3.MERE,d=Math.hypot(shore[0]-punt[0],shore[1]-punt[1]);assert.ok(d>6.5&&d<11);assert.ok(Math.hypot(punt[0]-pool[0],punt[1]-pool[1])<3.5);assert.ok(Math.hypot(shore[0]-pool[0],shore[1]-pool[1])>7);
 const u=[(shore[0]-punt[0])/d,(shore[1]-punt[1])/d];for(let v=0;v<12;v+=.5)assert.ok(P3.TALE_GLADES3.some(g=>Math.hypot(g.x-shore[0]-u[0]*v,g.z-shore[1]-u[1]*v)<g.r),String(v));
});
