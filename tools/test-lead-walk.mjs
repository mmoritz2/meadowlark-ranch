/* The horse on the rein, as plain numbers: he stays beside her at every size, whatever she does, and never walks through her. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFollow,besideHim,LEAD} from '../assets/lead-walk.mjs';
const PLAN={straight:[[4,1.45,0],[2,0,0]],jog:[[4,2.9,0],[2,0,0]],left:[[2,1.45,0],[1.6,1.45,1],[2,1.45,0],[1,0,0]],right:[[2,1.45,0],[1.6,1.45,-1],[2,1.45,0],[1,0,0]],
 circle:[[8,1.45,.8]],about:[[1,0,0],[1.57,0,2],[4,1.45,0],[1,0,0]],aboutR:[[1,0,0],[1.57,0,-2],[4,1.45,0],[1,0,0]],into:[[1,0,0],[.8,0,-2],[3,1.45,0]],away:[[1,0,0],[.8,0,2],[3,1.45,0]],back:[[1,0,0],[3,-.9,0],[1,0,0]]};
function walk(plan,size,side){const e={x:0,z:0,heading:0},her={x:LEAD.beside*size*side,z:LEAD.ahead*size,heading:0,vx:0,vz:0},F=createFollow();F.begin(e,her,size);let near=9,far=0,v=0,fast=0,back=0,turn=0,most=0,still=null;const dt=1/60;
 for(const [T,sp,w] of plan)for(let i=0;i<T*60;i++){v+=(F.pace(sp,v)-v)*Math.min(1,dt*7);her.heading+=w*side*dt;her.vx=Math.sin(her.heading)*v;her.vz=Math.cos(her.heading)*v;her.x+=her.vx*dt;her.z+=her.vz*dt;const r=F.step(dt,e,her),p=besideHim(e,her,side);
  assert.equal(F.state.side,side);if(p.z>-.8*size&&p.z<1.35*size)near=Math.min(near,p.x);far=Math.max(far,Math.hypot(p.x,p.z));fast=Math.max(fast,r.speed);if(r.back)back+=dt;most=Math.max(most,Math.abs(F.state.w));turn=p.turn;still=r.speed;}
 return {near,far,fast,back,turn,most,still};}
for(const size of [.64,1,1.14])for(const side of [1,-1])test(`size ${size}, she is ${side>0?'on his left':'on his right'}`,()=>{for(const k in PLAN){const r=walk(PLAN[k],size,side),t=`${k} ${JSON.stringify(r)}`;
 assert.ok(r.near>.26+.13*size,'never into her: '+t);assert.ok(r.far<2.3,'never left behind: '+t);assert.ok(r.most<=LEAD.turn+1e-9,t);
 if(k!=='back'&&k!=='circle')assert.ok(Math.abs(r.turn)<.12,'he looks where she looks: '+t);if(k==='back')assert.ok(r.back>1.5,'he steps back with her: '+t);if(k==='straight'||k==='left')assert.ok(r.fast<=1.86,'beside a walk he walks: '+t);
 if(k==='jog')assert.ok(r.fast>2.6,t);if(k==='straight')assert.equal(r.still,0,'and stands when she stands: '+t);}});
test('pushed past each other they change sides, once',()=>{const e={x:0,z:0,heading:0},her={x:.62,z:.98,heading:0,vx:0,vz:0},F=createFollow();F.begin(e,her,1);her.x=-1.2;let n=0,last=1;for(let i=0;i<240;i++){F.step(1/60,e,her);if(F.state.side!==last){n++;last=F.state.side;}}assert.equal(n,1);assert.equal(last,-1);assert.ok(besideHim(e,her,-1).x>.4);});
test('held up by something he goes through after a while, and only then',()=>{const F=createFollow();F.begin({x:0,z:0,heading:0},{x:.6,z:1,heading:0},1);let free=false;for(let i=0;i<60;i++)free=F.held(1/60,.02,2);assert.equal(free,false);for(let i=0;i<60;i++)free=F.held(1/60,.02,2);assert.equal(free,true);for(let i=0;i<200;i++)free=F.held(1/60,0,1);assert.equal(free,false);});
test('she waits for a horse that cannot follow, and comes out of a jog in a moment',()=>{const F=createFollow(),S=F.begin({x:0,z:0,heading:0},{x:.6,z:1,heading:0},1);S.z=.98;assert.equal(F.pace(5.5,2.9),2.9);assert.ok(F.pace(0,2.9)>2);assert.equal(F.pace(0,1.4),0);assert.equal(F.pace(-.9),-.62);S.z=2.3;assert.ok(F.pace(1.45,1)<.2);});
