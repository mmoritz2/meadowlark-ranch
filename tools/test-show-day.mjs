/* The show day: the tunes. */
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../assets/show-day/tunes.mjs';
test('six tunes, each with eight whole bars for every gait',()=>{
 assert.equal(T.KEYS.length,6);assert.equal(new Set(T.KEYS.map(k=>T.TUNES[k].name)).size,6);
 for(const k of T.KEYS)for(const g of Object.keys(T.BEATS)){const t=T.TUNES[k];assert.equal(t[g][0].split(' ').length,8,k+' '+g);assert.equal(t[g][1].split('|').length,8,k+' '+g);
  for(let i=0;i<8;i++){const b=T.bar(t,g,i),n=t[g][1].split('|')[i].trim().split(/\s+/).length;assert.ok([3,4,8].includes(n),k+g+i);assert.equal(b.voice.reduce((a,v)=>a+v[3],0),T.BEATS[g],k+' '+g+' bar '+i);}}
});
test('the voice agrees with the chord under it, and every tune comes home',()=>{
 for(const k of T.KEYS)for(const g of Object.keys(T.BEATS)){const t=T.TUNES[k];let good=0,all=0;
  for(let i=0;i<8;i++){const b=T.bar(t,g,i),tri=T.triad(b.chord).map(c=>(c-1)%7);for(const [s,,at] of b.voice){if(at!==0&&at!==T.BEATS[g]/2)continue;all++;if(tri.includes((s-1)%7))good++;else if(at===0)assert.fail(`${k} ${g} bar ${i+1} begins beside its chord`);}}
  assert.ok(good/all>.85,k+' '+g+' '+good+'/'+all);const end=T.bar(t,g,7);assert.equal(end.chord,1);assert.equal((end.voice.at(-1)[0]-1)%7,0,k+' '+g);
 }
});
test('no note is too low or too shrill, and no leap is wild',()=>{
 for(const k of T.KEYS)for(const g of Object.keys(T.BEATS)){let was=null;for(let i=0;i<8;i++)for(const [s,o] of T.bar(T.TUNES[k],g,i).voice){const n=T.note(T.TUNES[k],s,o);assert.ok(n>=55&&n<=91,k+g+' '+n);if(was!=null)assert.ok(Math.abs(n-was)<=12,`${k} ${g} bar ${i+1}: ${was} ${n}`);was=n;}}
});
import * as W from '../assets/show-day/way.mjs';
test('three ways through the ring: smooth, inside the fence, and home at X with the face to the judge',()=>{
 assert.equal(W.TESTS.length,3);
 for(const t of W.TESTS)for(const size of [.72,1,1.2])for(const slow of [false,true]){const L=W.lay(t,{size,slow});
  assert.ok(L.time>55&&L.time<170,`${t.id} ${size} ${slow} ${L.time.toFixed(1)}`);assert.ok(Math.hypot(L.end.x-W.X[0],L.end.z-W.X[1])<.02,t.id+' ends at '+L.end.x+' '+L.end.z);assert.ok(Math.abs(Math.sin(L.end.h))<1e-6&&Math.cos(L.end.h)>.99,t.id);
  let was=null;for(let s=0;s<=L.time;s+=.05){const p=L.at(s);assert.ok(p.x>=W.RING.x[0]&&p.x<=W.RING.x[1]&&p.z>=W.RING.z[0]&&p.z<=W.RING.z[1],`${t.id} leaves the ring at ${p.x.toFixed(1)} ${p.z.toFixed(1)}`);
   if(was){const step=Math.hypot(p.x-was.x,p.z-was.z);assert.ok(step<.4,t.id+' jumps '+step+' at '+s);assert.ok(Math.abs(p.v-was.v)<.6,t.id+' speed '+was.v+' '+p.v);assert.ok(Math.abs(p.h-was.h)<.09,t.id+' twist at '+s);}was=p;}}
});
test('the legs can do it: every gait stays near its own speed and every phrase has whole bars',()=>{
 for(const t of W.TESTS)for(const size of [.72,.9,1,1.2]){const L=W.lay(t,{size});for(const q of L.phrases){assert.equal(q.beats%q.bar,0);if(!q.len)continue;const want=W.STEP[q.gait].v*Math.sqrt(L.own);assert.ok(Math.abs(q.v/want-1)<.27,`${t.id} ${size} ${q.say} ${q.v.toFixed(2)} for ${want.toFixed(2)}`);}}
});
test('a place on the line and its beat belong together',()=>{const L=W.lay(W.TESTS[1]);for(const q of L.phrases)if(q.len)for(const b of q.bits){const k=L.beatOf(q,b.d0),p=L.at(q.t0+k*q.beat);assert.ok(Math.hypot(p.x-b.x,p.z-b.z)<.05);}});
import * as M from '../assets/show-day/marks.mjs';
const setups=W.TESTS.flatMap(t=>[.72,1,1.2].flatMap(size=>[false,true].map(slow=>W.lay(t,{size,slow}))));
test('the signs lie on beats, in order, with room between them, and every kind is there',()=>{
 for(const L of setups){const c=M.signs(L);assert.ok(c.length>=16&&c.length<=90,L.test.id+' '+c.length);let was=null;
  for(const k of c){const q=L.phrases[k.phrase],b=(k.t-q.t0)/q.beat;assert.ok(Math.abs(b-Math.round(b))<1e-6);assert.ok(k.t>=0&&k.end<=L.time+.01);if(was)assert.ok(k.t-Math.max(was.t,was.end)>.33,`${L.test.id} ${was.kind} ${was.t.toFixed(2)}-${was.end.toFixed(2)} ${k.kind} ${k.t.toFixed(2)}`);was=k;}
  const kinds=new Set(c.map(k=>k.kind));for(const k of ['tap','hold','turn','circle'])assert.ok(kinds.has(k),L.test.id+' has no '+k);assert.ok(kinds.has('bow'));}
});
const play=(L,off,{skip=()=>false,cut=1}={})=>{const c=M.signs(L),J=M.createJudge(c,{wide:L.test.wide}),ev=[];for(const k of c){ev.push(...J.tick(k.t-.3));if(skip(k))continue;const o=typeof off==='function'?off():off;ev.push(J.press(M.handOf(k),k.t+o));if(M.LONG.has(k.kind))ev.push(J.release(k.t+(k.end-k.t)*cut),...J.tick(k.end));}ev.push(...J.tick(1e9));return {J,ev:ev.filter(Boolean),c};};
test('who rides in step gets everything, who sleeps gets nothing and may still ride to the end',()=>{
 for(const L of setups){assert.ok(play(L,0).J.state.mark>.999);assert.equal(M.stars(play(L,0).J.state.mark),3);const z=play(L,0,{skip:()=>true});assert.equal(z.J.state.mark,0);assert.equal(z.J.state.missed,z.c.length);}
});
test('a rider without a sense for the beat gets through the first test',()=>{
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const L=W.lay(W.TESTS[0]);const r=play(L,()=>(rnd()-.5)*.62,{skip:()=>rnd()<.15,cut:.8});assert.ok(M.stars(r.J.state.mark)>=1,r.J.state.mark.toFixed(2));
});
test('late is worth less, letting go early too, and the wrong side may be mended',()=>{
 const L=W.lay(W.TESTS[2]);assert.ok(Math.abs(play(L,.12).J.state.mark-.8)<.01);assert.ok(Math.abs(play(L,-.2).J.state.mark-.5)<.01);assert.ok(play(L,0,{cut:.5}).J.state.mark<.9);
 const c=M.signs(L).filter(k=>k.kind==='turn').slice(0,1),J=M.createJudge(c),hand=M.handOf(c[0]),other=hand==='left'?'right':'left';assert.equal(J.press(other,c[0].t-.05).type,'side');assert.equal(J.press(hand,c[0].t+.05).word,'step');assert.equal(J.press('go',c[0].t+.1),null);
});
import * as B from '../assets/show-day/band.mjs';
test('the instruments sound: right pitch, no crackle, no click at the end',()=>{
 for(const [inst,list] of Object.entries(B.PITCHES))for(const key of list){const a=B.sound(inst,key);let top=0,sum=0;for(const v of a){assert.ok(Number.isFinite(v));top=Math.max(top,Math.abs(v));sum+=v;}assert.ok(top<=.91&&top>.5,inst+top);assert.ok(Math.abs(a.at(-1))<.02,inst+' ends hard');assert.ok(Math.abs(sum/a.length)<.05,inst+' leans');
  if(['shaker','wood'].includes(inst))continue;
  /* the pitch: how far one has to push the wave until it fits itself */
  const f=T.hz(key),from=Math.floor(B.RATE*.12),n=2400;let best=0,at=0;for(let lag=Math.floor(B.RATE/f*.9);lag<=B.RATE/f*1.1;lag+=1){let s=0,p=0,q=0;for(let i=0;i<n;i++){const x=a[from+i],y=a[from+i+lag];s+=x*y;p+=x*x;q+=y*y;}s/=Math.sqrt(p*q);if(s>best){best=s;at=lag;}}
  assert.ok(best>.8,`${inst} ${key} is no clear note (${best.toFixed(2)})`);assert.ok(Math.abs(at-B.RATE/f)<=1.6,`${inst} ${key}: ${at} for ${(B.RATE/f).toFixed(1)}`);}
});
test('the score follows the steps: every beat is on the beat, nothing piles up, and it ends at home',()=>{
 for(const L of setups){const s=B.score(L);assert.ok(s.length>300);let i=0;for(const e of s){assert.ok(e.t>=-1e-6&&e.t<=L.time+.01);assert.ok(e.vol>0&&e.vol<.6);}
  for(let t=0;t<L.time;t+=.25){let v=0;for(const e of s)if(e.t<=t&&e.t+Math.min(e.len,.5)>t)v+=e.vol;assert.ok(v<2.6,L.test.id+' too loud at '+t.toFixed(1)+': '+v.toFixed(2));}
  const lead=s.filter(e=>e.inst===T.TUNES[L.test.tune].voice&&e.vol>.13).at(-1);assert.equal(((lead.key-T.TUNES[L.test.tune].root)%12+12)%12,0);}
});
/* ---- what is kept ---- */
import * as KEEP from '../assets/show-day/keep.mjs';
test('what is kept is clean, and a new week begins a new board',()=>{
 const c=KEEP.clean({first:{rides:3,best:873.4},open:'x',grand:{rides:-4,best:9999},week:'2026-52',top:{first:640}},'2026-53');
 assert.deepEqual(c.first,{rides:3,best:873});assert.deepEqual(c.open,{rides:0,best:0});assert.equal(c.grand.best,1000);assert.equal(c.top.first,0);assert.equal(c.week,'2026-53');
 assert.equal(KEEP.clean({week:'2026-53',top:{first:640}},'2026-53').top.first,640);assert.deepEqual(KEEP.clean(null).top,{first:0,open:0,grand:0});
});
test('the second and the third ride open one after the other',()=>{
 let c=KEEP.clean({});assert.equal(KEEP.shut(c,'first'),'');assert.match(KEEP.shut(c,'open'),/One star in First Dance opens/);assert.match(KEEP.shut(c,'grand'),/Two stars in Spring Ribbon open /);
 let r=KEEP.record(c,{id:'first',mark:420,week:'2026-53'});assert.equal(r.opened,'open');assert.equal(r.stars,1);assert.equal(r.first,true);assert.equal(KEEP.shut(r.rec,'open'),'');
 r=KEEP.record(r.rec,{id:'open',mark:500,week:'2026-53'});assert.equal(r.opened,'');r=KEEP.record(r.rec,{id:'open',mark:700,week:'2026-53'});assert.equal(r.opened,'grand');assert.equal(r.more,true);
});
test('the board: eight other riders, never two with one mark, beatable by a good ride',()=>{
 for(let w=1;w<54;w++)for(const id of KEEP.KEYS){const k='2026-'+String(w).padStart(2,'0'),b=KEEP.board(id,k);assert.equal(b.length,8);assert.equal(new Set(b.map(q=>q.mark)).size,8);assert.ok(b[0].mark<=950&&b[7].mark>=400,id+k+' '+b[0].mark+' '+b[7].mark);assert.equal(KEEP.placeOf(id,k,960),1);assert.ok(KEEP.placeOf(id,k,430)>=7);}
 const seen=new Set();for(let w=1;w<30;w++)seen.add(KEEP.board('open','2026-'+w)[0].name);assert.ok(seen.size>=3,'winners '+[...seen]);
});
test('places pay once a week, stars once for ever',()=>{
 assert.equal(KEEP.prize(0,1),400);assert.equal(KEEP.prize(3,1),320);assert.equal(KEEP.prize(1,1),0);assert.equal(KEEP.prize(0,5),0);
 let r=KEEP.record({},{id:'first',mark:990,week:'2026-53'});assert.equal(r.stars,3);assert.equal(r.place,1);assert.equal(r.prize,400);r=KEEP.record(r.rec,{id:'first',mark:990,week:'2026-53'});assert.equal(r.stars,0);assert.equal(r.prize,0);
 r=KEEP.record(r.rec,{id:'first',mark:990,week:'2027-01'});assert.equal(r.prize,400);assert.ok(KEEP.coins('first',0)>=70&&KEEP.coins('first',1000)===220);assert.equal(KEEP.gems(3),6);
});
test('the judge always finds a word',()=>{for(const m of [0,300,400,500,650,800,900,960])for(const e of [0,4])for(const w of [0,4])assert.ok(KEEP.verdict({mark:m,best:12,missed:3,early:e,wrong:w,signs:40}).length>12);});
