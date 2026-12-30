import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {runAlong,flyAlong,PLACE,sides,giveRoom} from '../assets/side-by-side.mjs';
const foal=(x=0,z=-3)=>({pos:{x,z},heading:0,wsp:0,rest:.4});
/* rides `seconds` with the speed and the turning given by drive(t); answers what was measured on the way */
function ride(a,drive,seconds,o={},dt=1/60){
 const L={pos:{x:0,z:0},heading:0,speed:0},m={far:0,jump:0,spin:0,d:[]};let still=0;
 for(let t=0;t<seconds;t+=dt){const c=drive(t);L.speed=c.speed;L.heading+=(c.turn||0)*dt;L.pos.x+=Math.sin(L.heading)*L.speed*dt;L.pos.z+=Math.cos(L.heading)*L.speed*dt;
  const x=a.pos.x,z=a.pos.z,h=a.heading;if(!runAlong(a,L,dt,o))still++;
  m.jump=Math.max(m.jump,Math.hypot(a.pos.x-x,a.pos.z-z)/dt);m.spin=Math.max(m.spin,Math.abs(a.heading-h)/dt);const d=Math.hypot(a.pos.x-L.pos.x,a.pos.z-L.pos.z);m.d.push(d);if(t>2)m.close=Math.min(m.close??9,d);if(t>3)m.far=Math.max(m.far,d);}
 return {...m,L,still,end:m.d.at(-1),lat:(a.pos.x-L.pos.x)*Math.cos(L.heading)-(a.pos.z-L.pos.z)*Math.sin(L.heading)};}
test('at a walk, a trot, a canter and a full gallop the foal is at your side, near enough for its first steps to count',()=>{
 for(const v of[1.6,4,7.7,11,14.8]){const a=foal(),m=ride(a,()=>({speed:v}),10);assert.ok(m.far<6,v+' m/s: '+m.far.toFixed(1)+' m away');assert.ok(m.end<2.6&&m.end>1.7,v+' m/s ends '+m.end.toFixed(2));assert.ok(Math.abs(m.lat)>1.5);assert.ok(Math.abs(a.wsp-v)<.5);}});
test('it keeps up when you speed up, turn tightly and slow down, on a slow phone too, and never leaps or spins',()=>{
 for(const dt of[1/60,1/20,1/10]){const a=foal(),m=ride(a,t=>({speed:Math.min(14,t*4),turn:t>6&&t<9?.9:t>9&&t<12?-1.1:0}),14,{},dt);assert.ok(m.far<6,dt+': '+m.far.toFixed(1));assert.ok(m.jump<21,'leaps at '+m.jump.toFixed(1)+' m/s');assert.ok(m.spin<9,'spins '+m.spin.toFixed(1));}});
test('from far behind it comes up without outrunning belief, and stands when you stand',()=>{
 const a=foal(3,-40),m=ride(a,()=>({speed:8}),20);assert.ok(m.end<2.7,m.end);assert.ok(m.jump<16.5,m.jump);
 const r=foal(2,-2),L={pos:{x:0,z:0},heading:0,speed:7.7};for(let i=0;i<300;i++){if(i<120)L.pos.z+=7.7/60;runAlong(r,L,1/60);}assert.ok(Math.hypot(r.pos.x,r.pos.z-L.pos.z)<3,'you stand against a rock, it waits: '+Math.hypot(r.pos.x,r.pos.z-L.pos.z));
 const b=foal(),n=ride(b,t=>({speed:t<3?5:0}),5);assert.ok(n.still>100);});
test('it stays on the side it is on, leaves the pet its own, and goes round a closed side',()=>{
 for(const s of[-1,1]){const a=foal(s*2,-2);assert.ok(ride(a,()=>({speed:6}),6).lat*s>1.5);}
 const p=foal(0,-3);assert.ok(ride(p,()=>({speed:6}),6,{pet:{x:-1.4,z:-1}}).lat>1.5);
 const wall=foal(2,-2),m=ride(wall,()=>({speed:5}),14,{free:(x,z)=>!(x>1&&z>20)});assert.ok(m.lat<-1.4,'the wall is on its side: '+m.lat);assert.ok(m.close>1.15,'through the horse: '+m.close);
 const lane=foal(2,-2),n=ride(lane,()=>({speed:5}),12,{free:(x,z)=>!(Math.abs(x)>1&&z>20)});assert.ok(Math.abs(n.lat)<.4,'in line behind you: '+n.lat);assert.ok(n.end<6);assert.ok(n.close>1.15,n.close);});
test('you slide along a fence, or stop on top of them: nobody stays inside anybody, and they find their sides again',()=>{
 for(const slide of[-1,1])for(const three of[false,true])for(const start of['places','one heap','in front']){
  const L={pos:{x:0,z:0},heading:0,speed:5.4},all=Array.from({length:three?3:1},(_,i)=>foal(start==='places'?[1.75,-1.75,4.4][i]:start==='one heap'?.2*i:.8*i-.6,start==='places'?-1.4:start==='one heap'?-.3*i:6+i*.4));let worst=0,run=0,leap=0;
  for(let i=0;i<60*16;i++){const t=i/60,stuck=t>6&&t<7;L.pos.z+=(stuck?.4:5.4)/60;if(stuck)L.pos.x+=slide*2.6/60;
   const dir=sides(all,L);all.forEach((a,k)=>{const x=a.pos.x,z=a.pos.z;giveRoom(a,L,all.slice(0,k),1/60);runAlong(a,L,1/60,{place:k===2?PLACE.third:PLACE.foal,dir:dir[k],nth:k});if(i)leap=Math.max(leap,Math.hypot(a.pos.x-x,a.pos.z-z)*60);});
   let least=99;const l=[L,...all];l.forEach((a,p)=>l.slice(0,p).forEach(b=>{least=Math.min(least,Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z));}));run=least<.8?run+1:0;worst=Math.max(worst,run);}
  assert.ok(worst<36,start+': inside each other for '+(worst/60).toFixed(2)+' s');assert.ok(leap<24,'no leap: '+leap.toFixed(1));
  all.forEach((a,k)=>assert.ok(Math.abs(Math.abs(a.pos.x-L.pos.x)-(k===2?4.4:1.75))<.3,start+' '+k+' is back in its place: '+(a.pos.x-L.pos.x).toFixed(2)));}});
test('with wings it takes off after you, flies beside you over hill and valley, hovers with you and lands softly',()=>{
 const land=(x,z)=>6*Math.sin(z/40)+x*.05,a=foal(3,-3),L={pos:{x:0,z:0},heading:0,speed:0,y:0};let up=true,worst=0,touch=0,low=9,off=0;
 for(let i=0;i<60*34;i++){const t=i/60,dt=1/60;if(t<14){L.y=Math.min(16,L.y+dt*6);L.speed=Math.min(12,L.speed+dt*5);}else if(t<20)L.speed=Math.max(0,L.speed-dt*6);else{L.y=Math.max(0,L.y-dt*4);if(!L.y)up=false;}
  L.pos.z+=L.speed*dt;const was=a.sky;assert.equal(runAlong(a,L,dt,{place:PLACE.airFoal,hover:up||a.sky!=null})||!up,true);flyAlong(a,L,dt,land,up);
  if(t>6&&t<20){worst=Math.max(worst,Math.hypot(a.pos.x-L.pos.x,a.pos.z-L.pos.z));low=Math.min(low,a.air);off=Math.max(off,Math.abs(a.sky-land(L.pos.x,L.pos.z)-L.y));}
  if(was!=null&&a.sky==null)touch=was-land(a.pos.x,a.pos.z);}
 assert.ok(worst<8,'beside you: '+worst.toFixed(1));assert.ok(worst>4,'room for the wings');assert.ok(low>8);assert.ok(off<3,'as high as you: '+off.toFixed(1));
 assert.equal(a.sky,null,'its feet are on the ground again');assert.equal(a.air,0);assert.ok(touch<.1);
 for(const [p,room] of[[PLACE.airFoal,3.6],[PLACE.air,5.6]]){const c=foal(p.side,4),M={pos:{x:0,z:0},heading:0,speed:0,y:9};let least=99;for(let i=0;i<1800;i++){M.speed=i<900?9:0;M.pos.z+=M.speed/60;runAlong(c,M,1/60,{place:p,hover:true,free:x=>i<400?true:i<1100?x<1:x>-1});if(i>120)least=Math.min(least,Math.hypot(c.pos.x-M.pos.x,c.pos.z-M.pos.z));}assert.ok(least>room,'changing sides in the air it keeps its wings off you: '+least.toFixed(1));}
 const b=foal();assert.equal(flyAlong(b,{pos:{x:0,z:0},y:0},.016,land,false),0);assert.equal(b.sky??null,null);});
test('a grown horse and you on foot have their own places, and the game uses it',async()=>{
 const g=foal(),m=ride(g,()=>({speed:10}),8,{place:PLACE.grown});assert.ok(m.end>3&&m.end<4.2);
 const w=foal(),n=ride(w,()=>({speed:1.45}),8,{place:PLACE.foot});assert.ok(n.end<2.8);
 const page=await readFile(new URL('../ranch3d.html',import.meta.url),'utf8');assert.match(page,/import \{runAlong,flyAlong,sides,PLACE as FLANK,waitAt,giveRoom\} from '\.\/assets\/side-by-side\.mjs\?v=/);assert.match(page,/runAlong\(a,player/);});
