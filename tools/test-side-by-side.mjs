import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {runAlong,PLACE} from '../assets/side-by-side.mjs';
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
test('a grown horse and you on foot have their own places, and the game uses it',async()=>{
 const g=foal(),m=ride(g,()=>({speed:10}),8,{place:PLACE.grown});assert.ok(m.end>3&&m.end<4.2);
 const w=foal(),n=ride(w,()=>({speed:1.45}),8,{place:PLACE.foot});assert.ok(n.end<2.8);
 const page=await readFile(new URL('../ranch3d.html',import.meta.url),'utf8');assert.match(page,/import \{runAlong,PLACE as FLANK\} from '\.\/assets\/side-by-side\.mjs\?v=/);assert.match(page,/runAlong\(a,player/);});
