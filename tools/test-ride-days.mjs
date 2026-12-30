/* The ride days: the tower of The Tall Post, the way through the valley, the row of forty gifts and what is remembered. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import * as R from '../assets/ride-days/tall-post.mjs';
import * as W from '../assets/ride-days/rounds.mjs';
import * as K from '../assets/ride-days/rules.mjs';
import {BOUTIQUE,GIFT_WEAR,boutiqueItem} from '../assets/boutique-catalog.mjs';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),hyp=Math.hypot;
/** ride the tower for `sec` seconds; push(t) says what the horse does. Returns how many fell and the furthest lean. */
function ride(n,sec,push,T=R.createTower(R.PARCELS.slice(0,n))){let fell=0,most=0;for(let t=0;t<sec;t+=1/60){if(T.step(1/60,push(t)))fell++;most=Math.max(most,T.lean().k);}return {fell,most,T};}
test('nine parcels stand by themselves at every pace',()=>{
 for(const v of [0,1.6,4,6,9])assert.equal(ride(9,20,()=>({bounce:R.bounce(v)})).fell,0,'speed '+v);
 assert.equal(R.PARCELS.length,R.COUNT);assert.ok(R.PARCELS.every(p=>p.h>.1&&p.h<.3&&p.w<.45));
});
test('a soft turn holds, a sharp one at a canter costs the top one, not the whole tower',()=>{
 const turn=(v,om)=>t=>({side:-R.turning(v,t>.5&&t<2?om:0),bounce:R.bounce(v)});
 assert.equal(ride(9,5,turn(4,.7)).fell,0);const hard=ride(9,5,turn(7,1.5));assert.ok(hard.fell>=1&&hard.fell<=3,hard.fell+' fell');assert.equal(ride(3,5,turn(7,1)).fell,0,'a small tower is steady');
});
test('starting and stopping never throw a quiet tower down',()=>{
 /* the reins are taken up at the speed v: what the game feels is smoothed over a fifth of a second */
 for(const v of [3,6,9]){let acc=0;assert.equal(ride(9,5,t=>{const real=t>.5?-v*7*Math.exp(-7*(t-.5)):0;acc+=(real-acc)*(1-Math.exp(-5/60));return {along:R.pulling(acc),bounce:t<.7?R.bounce(v):.05};}).fell,0,'a stop from '+v);}assert.ok(Math.abs(R.pulling(-500))<4.3);assert.ok(R.pulling(-10)>0&&R.pulling(10)<0);
});
test('a gust takes parcels from those who canter on and not from those who walk',()=>{
 const gust=v=>t=>({side:t>1&&t<2.6?7.6*R.gust(v)*Math.sin((t-1)/1.6*Math.PI):0,bounce:R.bounce(v)});
 for(const n of [9,7,5,3])assert.equal(ride(n,5,gust(2.2)).fell,0,n+' at a walk');assert.ok(ride(9,5,gust(6)).fell>=1);assert.ok(R.gust(9)===1&&R.gust(0)<.3);
});
test('after a fall the tower gets time to come to rest, and what lies in the grass can go up again',()=>{
 const T=R.createTower(R.PARCELS.slice());for(const j of T.joints)j.x=.09;const f=T.step(1/60,{});assert.equal(f.parcel.id,'letterbox');assert.ok(T.resting);assert.ok(hyp(f.x,f.z)>.99);assert.equal(T.list.length,8);T.add(f.parcel);assert.equal(T.list.at(-1).id,'letterbox');assert.equal(T.joints.length,9);
});
test('everybody gets their own parcel, wherever it stands in the tower',()=>{
 const T=R.createTower(R.PARCELS.map((p,i)=>({...p,for:'p'+i})));assert.deepEqual(T.take('p4').map(p=>p.id),['hat']);assert.equal(T.list.length,8);assert.equal(T.joints.length,8);assert.deepEqual(T.take('p4'),[]);
});
test('stars and stamps',()=>{assert.deepEqual([0,1,5,6,8,9].map(n=>R.stars(n)),[0,1,1,2,2,3]);assert.deepEqual([0,4,9].map(n=>R.stamps(n)),[0,4,11]);});

/* ---- the way ---- */
const html=src('ranch3d.html');
test('nine people of the valley wait, in both directions, and Wren is always the last',()=>{
 for(const back of [false,true]){const L=W.legsOf(back);assert.equal(L.length,9);assert.equal(new Set(L.map(l=>l.who)).size,9);assert.equal(L.at(-1).who,'wren');assert.equal(L[0].who,back?'stallkeep':'june');
  for(const l of L){assert.ok(l.way.length>=2);const e=l.way.at(-1);assert.ok(hyp(e[0]-l.x,e[1]-l.z)<.01);}
  /* no hole in it: each leg begins on the one before, and no step is longer than a street */
  L.reduce((a,b)=>{const s=b.way[0];assert.ok(a.way.some(q=>hyp(q[0]-s[0],q[1]-s[1])<.01),b.who);return b;});for(const l of L)for(let i=1;i<l.way.length;i++)assert.ok(hyp(l.way[i][0]-l.way[i-1][0],l.way[i][1]-l.way[i-1][1])<30,l.who);}
 const near=Object.entries(W.HOME);assert.equal(near.length,9);
});
test('they are people of the valley',()=>{
 const all=html+readdirSync(new URL('../assets/features/',import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>src('assets/features/'+f)).join('\n');for(const id of Object.keys(W.HOME))assert.ok(all.includes("id:'"+id+"'"),id);
});
test('the logs lie across the way, and the way is kept free of trees',()=>{
 const all=W.LOOP.filter(Array.isArray);for(const l of W.LOGS){const a=W.along(all,l.x,l.z,0);assert.ok(a.off<1.2,'off the way by '+a.off);const d=Math.atan2(Math.sin(a.to[2]-l.rotY),Math.cos(a.to[2]-l.rotY));assert.ok(Math.abs(d)<.35,'turned by '+d);}
 assert.match(html,/import \{POST_TRACKS\} from '\.\/assets\/ride-days\/rounds\.mjs\?v=/);assert.match(html,/riddenTracks:\[KIP_TRACK,[^\]]*\.\.\.POST_TRACKS/);assert.equal(W.POST_TRACKS.length,2);for(const t of W.POST_TRACKS)assert.ok(t.length>5&&t.every(q=>q.length===2&&q.every(Number.isFinite)));
 for(const l of W.LOGS)assert.ok(W.POST_TRACKS.some(t=>W.along(t,l.x,l.z,0).off<1.5),'the log at '+l.x);
});
test('the arrow looks ahead on the way, and not through a fence',()=>{
 const way=[[0,0],[10,0],[10,10],[0,10]],a=W.along(way,1,1,5);assert.ok(Math.abs(a.to[0]-6)<.01&&a.to[1]===0);assert.equal(a.length,30);assert.ok(Math.abs(a.left-29)<.01);
 const b=W.along(way,5,6,2,(ax,az,bx,bz)=>bz>8);assert.ok(b.at<20,'a fence before the near part');
});
test('there are words for every parcel, and none of them is unkind',()=>{
 for(const p of R.PARCELS){assert.equal(W.THANKS[p.id].length,3,p.id);assert.equal(new Set(W.THANKS[p.id]).size,3);}assert.deepEqual(Object.keys(W.THANKS).sort(),R.PARCELS.map(p=>p.id).sort());
 for(const n of [0,3,6,9])assert.ok(W.HOMECOMING[0](n).length>10);const all=JSON.stringify([W.THANKS,W.NONE,W.WORDS,[0,3,6,9].map(W.HOMECOMING[0])]);assert.doesNotMatch(all,/fail|lose|lost!|bad|hurry|—/i);
});

/* ---- the row ---- */
test('forty sure gifts, each wearable one real, pictured and only once',()=>{
 assert.equal(K.ROW.length,40);const wear=K.ROW.filter(g=>g.k==='wear').map(g=>g.id);assert.equal(new Set(wear).size,wear.length);
 for(const id of wear){const i=boutiqueItem(id);assert.ok(i,id);assert.ok(existsSync(new URL('../'+i.pic.split('?')[0],import.meta.url)),i.pic);}
 for(const g of K.ROW)if(g.k!=='wear')assert.ok(g.n>0);for(const g of K.ROW)if(g.k==='food')assert.match(html.slice(html.indexOf('const FOODS3={'),html.indexOf('const FOODS3={')+9000),new RegExp('\\b'+g.id+':\\{'));
 const last=K.ROW[39];assert.equal(last.id,'bq_bags_tallpost');assert.ok(GIFT_WEAR.some(i=>i.id===last.id&&i.gift));assert.ok(!BOUTIQUE.some(i=>i.id===last.id),'it cannot be bought');
});
test('the row is long enough for two weeks and never runs out',()=>{
 let s=0;for(let i=0;i<40;i++){s+=K.cost(i);assert.equal(K.until(i),s);}assert.equal(s,440);const rounds=s/9;assert.ok(rounds>35&&rounds<60);assert.equal(K.until(41),s+20);assert.equal(K.giftAt(77),K.PURSE);
 for(const have of [0,7,8,16,439,440,455,2000]){const w=K.row({stamps:have,opened:0});assert.ok(w.have>=0&&w.have<w.need||w.ready===50,have+' '+JSON.stringify(w));}
});
test('a gift can be opened once it is earned and not before',()=>{
 assert.deepEqual(K.row({stamps:7}),{opened:0,ready:0,next:0,have:7,need:8});assert.equal(K.row({stamps:8}).ready,1);assert.equal(K.row({stamps:17,opened:1}).ready,1);assert.equal(K.row({stamps:17,opened:2}).ready,0);
 assert.equal(K.clean({stamps:7,opened:5}).opened,0,'nobody can have opened more than was earned');
});
test('odd saves are read calmly',()=>{
 for(const x of [null,undefined,3,'x',[],{stamps:-4,opened:'a',calm:7,windy:{most:99,fast:-1}},{stamps:NaN},{stamps:1e99}]){const c=K.clean(x);assert.ok(c.stamps>=0&&c.stamps<=99999&&c.opened>=0&&c.windy.most<=9);assert.ok(Number.isInteger(c.stamps));}
});
test('a round is written down, the best time only for the whole tower',()=>{
 let r=K.record(null,{mode:'calm',given:7,time:61.4,stamps:7});assert.ok(r.first&&!r.more&&!r.quick);assert.deepEqual(r.rec.calm,{rounds:1,most:7,fast:0});r=K.record(r.rec,{mode:'calm',given:9,time:80.2,stamps:11});assert.ok(r.more&&r.quick);assert.equal(r.rec.calm.fast,80);r=K.record(r.rec,{mode:'calm',given:9,time:90,stamps:11});assert.ok(!r.quick);assert.equal(r.rec.stamps,29);assert.equal(r.rec.windy.rounds,0);
 assert.ok(K.coins(9,9,'windy')>K.coins(9,9,'calm')&&K.coins(9,9,'calm')>K.coins(5,9,'calm')&&K.coins(0,9,'calm')===0);
});
test('the same file under one address only, and the feature in its place',()=>{
 const files=['assets/features/ride-days.js','assets/ride-days/tall-ride.js','assets/ride-days/tower.js','assets/ride-days/ui.js','assets/ride-days/parcels.js','assets/features/race-wishes.js','ranch3d.html'],seen={};
 for(const f of files)for(const m of src(f).matchAll(/(?:from |import\()'([^']*?)([\w-]+\.m?js)\?v=([\w-]+)'/g))if(/tall-post|rounds|rules|tower|parcels|saddle-ribbons|\/ui|^ui/.test(m[2])&&!/ui-kit/.test(m[2])&&!/shadow-clock/.test(m[1]))(seen[m[2]]||=new Set()).add(m[3]);
 for(const [f,v] of Object.entries(seen))assert.equal(v.size,1,f+' '+[...v]);assert.match(src('assets/features/index.js'),/raceWishes,rideDays,(showDay,)?(photoStudio,)?(shadowClock,)?(oldMine,)?(oldMaps,)?(riderRoad,)?(hobsRound,)?menuPolish/);
 const feature=src('assets/features/ride-days.js');assert.doesNotMatch(feature,/^import .*tall-ride/m,'the game itself is fetched only when somebody rides it');
});
