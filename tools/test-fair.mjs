import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../assets/fair/plan.mjs';
import * as W from '../assets/fair/throw.mjs';
const run=st=>{for(let i=0;i<400&&!st.done;i++)st.step(1/60);return st;};
const shoe=(y,s)=>{const b=W.best('shoes');return run(W.throwShoe({yaw:b.yaw+y,s:b.s+s}));};
const ring=(i,y,s)=>{const b=W.best('rings',i);return run(W.throwRing({yaw:b.yaw+y,s:b.s+s}));};
test('the right throw puts the shoe round the stake',()=>{const r=shoe(0,0);assert.equal(r.what,'ringer');assert.ok(Math.hypot(r.x,r.z-W.SHOE.stake)<W.SHOE.inner+.01);});
test('a shoe is fair: a good hand scores, a careless one does not',()=>{
 const grid=[];for(let y=-60;y<=60;y+=4)for(let s=-200;s<=200;s+=10)grid.push([y/1000,s/1000]);const all=grid.map(([y,s])=>({y,s,r:shoe(y,s)}));
 for(const a of all)assert.ok(a.r.done,`a throw that never ends ${a.y} ${a.s}`);
 const near=all.filter(a=>Math.abs(a.y)<=.008&&Math.abs(a.s)<=.03),far=all.filter(a=>Math.abs(a.y)>=.048||Math.abs(a.s)>=.19);
 console.log('shoes',Object.entries(all.reduce((m,a)=>(m[a.r.what]=(m[a.r.what]||0)+1,m),{})),'near',near.map(a=>a.r.points).join(''),'mean',(near.reduce((n,a)=>n+a.r.points,0)/near.length).toFixed(2));
 assert.ok(near.reduce((n,a)=>n+a.r.points,0)/near.length>1.6);assert.ok(far.filter(a=>a.r.points>1).length/far.length<.03);for(const w of ['short','long','close','leaner','ringer'])assert.ok(all.some(a=>a.r.what===w),w);});
test('every bottle can be ringed, and only by aiming at it',()=>{for(const b of W.BOTTLES){const r=ring(b.i,0,0);assert.equal(r.what,'on',`bottle ${b.i} ${r.what}`);assert.equal(r.on,b.i);assert.equal(r.points,b.worth);}
 let hit=0,n=0;for(const b of W.BOTTLES)for(let y=-24;y<=24;y+=8)for(let s=-3;s<=3;s++){n++;if(ring(b.i,y/1000,s*.03).what==='on')hit++;}console.log('rings near',hit,'of',n);assert.ok(hit/n>.25&&hit/n<.9);});
/* a child's hand: lets go 45 thousandths of a second early or late, and points a finger's breadth beside it */
const noise=seed=>{let a=seed;const u=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296;};return ()=>Math.sqrt(-2*Math.log(u()+1e-9))*Math.cos(6.2832*u());};
test('a practised child gets a rosette, a perfect hand the red one',()=>{const play=(late,off,seed)=>{const n=noise(seed),shoes=[],rings=[];for(let g=0;g<60;g++){let a=0;for(let i=0;i<5;i++)a+=shoe(n()*off,n()*late/W.SWING).points;shoes.push(a);let b=0;for(let i=0;i<6;i++)b+=ring(6+i%3,n()*off,n()*late/W.SWING).points;rings.push(b);}const mid=a=>[...a].sort((p,q)=>p-q)[30];return [mid(shoes),mid(rings)];};
 const good=play(.03,.005,7),child=play(.055,.010,9),wild=play(.16,.03,11);console.log('good',good,'child',child,'wild',wild);
 assert.ok(K.medal('shoes',good[0])>=2&&K.medal('rings',good[1])>=2,'good');assert.ok(K.medal('shoes',child[0])>=1&&K.medal('rings',child[1])>=1,'child');assert.ok(K.medal('shoes',wild[0])<2&&K.medal('rings',wild[1])<2,'wild');});
test('the same hand gives the same throw',()=>{const a=run(W.throwShoe({yaw:.01,s:.6})),b=run(W.throwShoe({yaw:.01,s:.6}));assert.deepEqual([a.x,a.z,a.points],[b.x,b.z,b.points]);});
test('rosettes are paid once for every step',()=>{let r=K.finish(null,'shoes',6);assert.deepEqual([r.medal,r.pay.c,r.pay.g,r.better],[2,180,0,true]);r=K.finish(r.rec,'shoes',6);assert.deepEqual([r.pay.c,r.better],[0,false]);r=K.finish(r.rec,'shoes',15);assert.deepEqual([r.medal,r.pay.c,r.pay.g,r.prize],[3,220,1,false]);
 for(const id of ['rings','ducks'])r=K.finish(r.rec,id,K.STALLS[id].most);r=K.finish(r.rec,'pony',15);assert.equal(r.prize,true);assert.equal(K.finish(r.rec,'pony',15).prize,false);});
test('a strange save does no harm',()=>{for(const x of [null,1,'x',[],{best:3},{best:{shoes:'a',rings:-4,ducks:1e9,pony:NaN}}]){const k=K.clean(x);assert.ok(K.IDS.every(i=>Number.isInteger(k.best[i])&&k.best[i]>=0&&k.best[i]<=K.STALLS[i].most));}});
import * as D from '../assets/fair/ducks.mjs';
import * as Y from '../assets/fair/pony.mjs';
/* somebody who leads a duck as far as the hook hangs behind, sees everything `late` seconds after it happened, and lets the hook down when it is over the ring */
function fish(late,likes=.25){const S=D.createDucks({}),seen=[];let goal=null,down=0,still=0;for(let i=0;i<60*60&&!S.done;i++){const dt=1/60;
  if(S.held){down=0;goal=null;still=0;}
  if(!goal&&!S.held&&S.hook.h>D.HOOK.up-.02){goal=S.ducks.filter(a=>a.out<=0).map(a=>({a,d:Math.hypot(a.x-S.rod.x,a.z-S.rod.z)-a.k.worth*likes})).sort((p,q)=>p.d-q.d)[0].a;seen.length=0;still=0;}
  let aim={x:S.rod.x,z:S.rod.z};if(goal){seen.push([goal.x,goal.z,S.hook.x,S.hook.z]);const k=Math.max(0,seen.length-1-Math.round(late*60)),q=seen[k],p=seen[Math.max(0,k-6)],n=Math.max(1,Math.min(6,k)),lead=.31;aim={x:q[0]+(q[0]-p[0])/n*60*lead,z:q[1]+(q[1]-p[1])/n*60*lead};const e=Math.hypot(q[0]-q[2],q[1]-q[3]);still=e<.025?still+dt:0;if(still>.05)down=1;if(down&&e>.07){down=0;goal=null;}}
  S.step(dt,aim,!!down);}return S;}
test('ducks: a patient hand fills the basket, a hurried one does not',()=>{const a=fish(.05),c=fish(.14),b=fish(.3,.05);console.log('child',c.points,c.caught);console.log('ducks',a.points,a.caught,'slow',b.points,b.caught);assert.ok(a.done&&b.done);assert.ok(K.medal('ducks',a.points)>=2);assert.ok(b.points<a.points);
 const S=D.createDucks({});for(let i=0;i<60*50;i++)S.step(1/60,{x:Math.sin(i*.2)*.8,z:Math.cos(i*.17)*.4},i%40<20);console.log('wild',S.points);assert.ok(K.medal('ducks',S.points)<2);});
test('ducks swim round and never through each other',()=>{const S=D.createDucks({sec:120});let least=9;for(let i=0;i<60*100;i++){S.step(1/60,{x:0,z:0},false);if(i>600)for(let a=0;a<9;a++)for(let b=0;b<a;b++)least=Math.min(least,Math.hypot(S.ducks[a].x-S.ducks[b].x,S.ducks[a].z-S.ducks[b].z));}console.log('least',least.toFixed(3));assert.ok(least>.055);});
test('the tape and the card tell the weight',()=>{for(let n=0;n<16;n++){const t=Y.three(n);assert.equal(new Set(t.map(p=>p.breed)).size,3);for(const p of t){assert.equal(Y.readRound(p,Y.RIGHT),p.round);assert.ok(Y.readRound(p,.6)>p.round*1.06);assert.equal(Y.readLong(p,1),p.long);const c=Y.card(p.round,p.long);assert.ok(c.rows[0]<=p.round&&c.rows.at(-1)>=p.round&&c.cols[0]<=p.long&&c.cols.at(-1)>=p.long);assert.equal(Y.points(Math.round(p.kg/5)*5,p.kg),5);assert.ok(Y.points(Y.kilos(Y.readRound(p,.6),p.long),p.kg)<=1);}}
 assert.ok(Math.abs(Y.kilos(180,157)-428)<2);});
import {readFileSync} from 'node:fs';
import {PLACE,POLE,FOLK,TIE,BALLOON,GLADES,spot,bare} from '../assets/fair/place.mjs';
import {BUILDING_PLOTS,PLOT_HALF} from '../assets/make-room.mjs';
import {COTTONWOOD_TRACKS} from '../assets/cottonwood-routes.mjs';
import {GIFT_WEAR,BOUTIQUE} from '../assets/boutique-catalog.mjs';
const text=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('the fair stands clear of every path, every building place and of itself',()=>{
 const toLine=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);},all=Object.values(PLACE).map(p=>p.slice(0,2)).concat([[...POLE]],FOLK.map(f=>{const q=spot(f.stall,...f.at);return[q.x,q.z];}));
 for(const [x,z]of all)for(const t of COTTONWOOD_TRACKS){const pts=(t.points||t.pts||t).map(p=>Array.isArray(p)?p:[p.x,p.z]);for(let i=1;i<pts.length;i++)assert.ok(toLine(x,z,pts[i-1],pts[i])>3,`a path at ${x} ${z}`);}
 for(const g of GLADES)for(const [x,z]of BUILDING_PLOTS)assert.ok(Math.hypot(x-g.x,z-g.z)>g.r+PLOT_HALF,'a building place beside the fair');
 const world=text('assets/features/world.js');assert.ok(world.includes(`{id:'cottonwood',region:'cottonwood',x:${BALLOON[0]},z:${BALLOON[1]},fixed:true,`),'the balloon stands still beside the fair');for(const [x,z]of all)assert.ok(Math.hypot(x-BALLOON[0],z-BALLOON[1])>4.4,'the basket in the way');
 const ids=Object.keys(PLACE);assert.deepEqual(ids,K.IDS);for(const a of ids)for(const b of ids)if(a<b)assert.ok(Math.hypot(PLACE[a][0]-PLACE[b][0],PLACE[a][1]-PLACE[b][1])>4,a+' '+b);
 for(const id of ids)assert.ok(bare(PLACE[id][0],PLACE[id][1]),'grass where the player stands');assert.ok(!bare(TIE[0]+4,TIE[1]));assert.deepEqual(FOLK.map(f=>f.stall),K.IDS);assert.deepEqual(FOLK.map(f=>f.id),K.IDS.map(i=>K.STALLS[i].keeper));});
test('the people of the fair have faces, pictures for far away and a place in the save rules',()=>{
 const far=JSON.parse(text('assets/models/npc-distance/manifest.json')).entries.map(e=>e.id),cast=text('assets/resident-cast.js');for(const f of FOLK){assert.ok(far.includes(f.id),f.id+' from afar');assert.ok(cast.includes(f.id));}
 assert.match(text('assets/ranch-shape.mjs'),/\n fair:obj\(\{v:int\(1\),best:obj\(\{shoes:int\(15\),rings:int\(24\),ducks:int\(60\),pony:int\(15\)\}\),prize:int\(1\)\}\)/);for(const id of K.IDS)assert.ok(new RegExp(id+':int\\('+K.STALLS[id].most+'\\)').test(text('assets/ranch-shape.mjs')),id);
 assert.match(text('assets/features/index.js'),/goldBowl,fair,homes/);});
test('the letter comes until somebody has played, and only word for word',async()=>{const {toldLetter}=await import('../assets/ranch-letters.mjs'),l=K.LETTER;
 assert.equal(K.letterDue({}),l);assert.equal(K.letterDue({fair:{best:{pony:1}}}),null);assert.deepEqual(toldLetter({...l},{}),{from:l.from,title:l.title,body:l.body});assert.equal(toldLetter({...l,body:l.body+' Call me.'},{}),null);assert.equal(toldLetter({...l,from:'x'},{}),null);});
test('the hat is given, never sold',()=>{const h=GIFT_WEAR.find(i=>i.id===K.PRIZE);assert.ok(h?.gift&&h.coins===0&&!h.gems);assert.ok(!BOUTIQUE.some(i=>i.id===K.PRIZE));assert.ok(readFileSync(new URL('../assets/boutique/'+K.PRIZE+'.webp',import.meta.url)).length>2000);});
