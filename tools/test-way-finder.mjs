import test from 'node:test';import assert from 'node:assert/strict';
import {search,clearLine,createGuide} from '../assets/ride-days/way-finder.mjs';
const seg=(x,z,w)=>{const dx=w[2]-w[0],dz=w[3]-w[1],l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-w[0])*dx+(z-w[1])*dz)/l)):0;return Math.hypot(x-w[0]-dx*t,z-w[1]-dz*t);};
const world=(walls,trees=[],pad=.75)=>(x,z)=>walls.every(w=>seg(x,z,w)>=pad)&&trees.every(t=>Math.hypot(x-t[0],z-t[1])>=t[2]+pad);
const run=(open,a,b,o)=>{const s=search(open,a,b,o);let r=null,n=0;while((r=s.work(300))===null)n++;return {r,n,count:s.count};};
const yard=[[-25,-20,-5.5,-20],[-.5,-20,25,-20],[25,-20,25,7.5],[-25,-20,-25,-1],[-25,7,-25,20],[-25,20,-3,20],[3,20,15,20]];
const okay=(open,a,way)=>{let p=a;for(const [i,q] of way.entries()){if(i<way.length-1)assert.ok(clearLine(open,...p,...q),'free from '+p+' to '+q);p=q;}};
test('over an open meadow it is one straight line',()=>{const {r}=run(()=>true,[0,0],[60,40]);assert.deepEqual(r,[[60,40]]);});
test('into the yard it goes through a gate, from every side',()=>{const open=world(yard);
 for(let a=0;a<6.28;a+=.39){const from=[Math.sin(a)*70,Math.cos(a)*70],{r}=run(open,from,[9,-9]);assert.ok(r&&r.length<=6,from+' '+JSON.stringify(r));okay(world(yard,[],.62),from,r);assert.deepEqual(r.at(-1),[9,-9]);}
 const east=run(open,[60,-10],[9,-9]).r;assert.ok(east.length>1);});
test('no wall is slipped through, however it lies',()=>{
 for(let k=0;k<40;k++){const a=k*.157,c=Math.cos(a),s=Math.sin(a),L=50,w=[[-L*c+.31*k%1,-L*s,L*c+.31*k%1,L*s]],open=world(w),{r}=run(open,[-s*20,c*20],[s*20,-c*20]);assert.ok(r.length>1,'angle '+a.toFixed(2));okay(world(w,[],.62),[-s*20,c*20],r);}});
test('where there is no way it says so, and does not search for ever',()=>{const box=[[-5,-5,5,-5],[5,-5,5,5],[5,5,-5,5],[-5,5,-5,-5]],{r,count}=run(world(box),[40,0],[0,0],{near:2,most:6000});assert.equal(r,false);assert.ok(count<=6000);
 const inside=run(world(box),[0,0],[40,0]);assert.equal(inside.r,false);assert.ok(inside.count<80);});
test('it begins even with the nose at the fence',()=>{const open=world([[0,-30,0,30]]),{r}=run(open,[.3,0],[-20,0]);assert.ok(r);});
test('the arrow leads all the way, also after a wrong turn',()=>{const trees=[[40,-12,1],[31,-24,1.2]],open=world(yard,trees),body=world(yard,trees,.65),g=createGuide(open);let x=60,z=-10,n=0,moved=false;g.to(9,-9);const far=[];
 while(Math.hypot(9-x,-9-z)>4.5&&n++<9000){const q=g.tick(x,z,1/60);if(n===700&&!moved){moved=true;x+=0;z-=0;}const d=Math.hypot(q.x-x,q.z-z)||1,v=4.4/60,nx=x+(q.x-x)/d*v,nz=z+(q.z-z)/d*v;if(body(nx,nz)){x=nx;z=nz;}else if(body(nx,z))x=nx;else if(body(x,nz))z=nz;far.push(q.left);}
 assert.ok(n<9000,'arrived, at '+x.toFixed(1)+','+z.toFixed(1));assert.ok(far[10]>55&&far.at(-1)<8);
 g.to(9,-9);for(let i=0;i<30;i++)g.tick(60,-10,1/60);let q=null;for(let i=0;i<400;i++)q=g.tick(-60,-10,1/60);assert.ok(g.way.length>1);okay(open,[-60,-10],g.way.slice(g.at));assert.ok(q.left<90);});
test('one helping of the search is small',()=>{const open=world(yard),s=search(open,[95,-120],[9,-9]);const t=performance.now();let n=0;while(s.work(500)===null)n++;const per=(performance.now()-t)/(n+1);assert.ok(per<12,'ms per helping '+per.toFixed(1));});
