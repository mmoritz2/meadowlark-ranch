// Walks every course that was laid out by hand (assets/course-plans.mjs): can it be ridden, does it stay inside its ring,
// and does nothing stand in the way of its own line?
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {COURSE_PLANS,planRow,planRoute,smoothWay,bow,wayLength} from '../assets/course-plans.mjs';
const disciplines=readFileSync(new URL('../assets/features/events2-disciplines.js',import.meta.url),'utf8'),fences=readFileSync(new URL('../assets/course-fences.mjs',import.meta.url),'utf8');
const kindsOf=name=>{const a=disciplines.indexOf('const '+name+'=['),b=disciplines.indexOf('\n ];',a);return new Set([...disciplines.slice(a,b).matchAll(/\{k:'(\w+)'/g)].map(m=>m[1]));};
const SHOW=kindsOf('FENCE_TYPES'),WILD=kindsOf('XC_TYPES'),colours=new Set([...fences.slice(fences.indexOf('COURSE_COLOURS'),fences.indexOf('});',fences.indexOf('COURSE_COLOURS'))).matchAll(/(\w+):\[/g)].map(m=>m[1]));
const rows=COURSE_PLANS.map(planRow),turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const near=(p,o,half)=>{const c=Math.cos(o.rotY),s=Math.sin(o.rotY),dx=p[0]-o.x,dz=p[1]-o.z,along=dx*c-dz*s,across=dx*s+dz*c;return Math.hypot(Math.max(0,Math.abs(along)-half),across);};
test('every course has a name, a town, a level and a purse of its own',()=>{
 assert.ok(rows.length>=10);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);assert.equal(new Set(rows.map(r=>r.name)).size,rows.length);
 for(const r of rows){assert.match(r.id,/^[a-z][a-z0-9]{1,15}$/);assert.ok(r.town&&r.lvl>0&&r.reward>=150&&r.line===true,r.id);assert.ok(r.par>15&&r.par<160,r.id+' par '+r.par);}
});
test('every obstacle is one the fence builder knows, in a colour it has',()=>{
 for(const r of rows)for(const o of r.plan.obstacles){
  if(r.plan.wild)assert.ok(o.kind==='gate'||WILD.has(o.kind),r.id+' '+o.kind);else assert.ok(SHOW.has(o.kind),r.id+' '+o.kind);
  assert.ok(colours.has(o.colours),r.id+' '+o.colours);
 }
 for(const k of[...SHOW,...WILD])assert.match(fences,new RegExp('\\n\\s*'+k+':\\{label:'),k+' has a builder');
});
test('the line meets every fence square and never turns tighter than a horse can',()=>{
 for(const r of rows){const {obstacles,legs,wild}=r.plan,least=wild?6.5:2.8;assert.equal(legs.length,obstacles.length);
  legs.forEach((leg,i)=>{const o=obstacles[i],p=leg.at(-1),q=leg.at(-2);
   assert.ok(Math.hypot(p[0]-o.x,p[1]-o.z)<.05,r.id+' leg '+(i+1)+' ends at its fence');
   assert.ok(turn(Math.atan2(p[0]-q[0],p[1]-q[1]),o.rotY)<.09,r.id+' fence '+(i+1)+' is met square');
   if(i)assert.ok(Math.hypot(leg[0][0]-obstacles[i-1].x,leg[0][1]-obstacles[i-1].z)<.05,r.id+' leg '+(i+1)+' starts at the fence before');
   for(let k=2;k<leg.length;k++){const a=leg[k-2],b=leg[k-1],c=leg[k],l=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1]))/2;if(l<.4)continue;
    const w=turn(Math.atan2(b[0]-a[0],b[1]-a[1]),Math.atan2(c[0]-b[0],c[1]-b[1]));assert.ok(l/Math.max(w,1e-6)>least,`${r.id} leg ${i+1}: turns on ${(l/w).toFixed(1)} m`);}
  });
 }
});
test('nothing of the course stands in its own way',()=>{
 for(const r of rows){const {obstacles,legs}=r.plan;
  for(let i=0;i<obstacles.length;i++)for(let k=i+1;k<obstacles.length;k++){const a=obstacles[i],b=obstacles[k];assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>5.4,`${r.id}: ${i+1} and ${k+1} stand too close`);}
  legs.forEach((leg,i)=>leg.forEach(p=>obstacles.forEach((o,k)=>{if(k===i||k===i-1)return;assert.ok(near(p,o,1.9)>.9,`${r.id}: leg ${i+1} runs into fence ${k+1}`);})));
 }
});
test('a town ring holds its whole course',()=>{
 for(const p of COURSE_PLANS)if(p.small)for(const[x,z,deg]of p.fences)for(const side of[-1.8,0,1.8]){const c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);assert.ok(((x+c*side)/19.7)**2+((z-s*side)/14.7)**2<1,p.id+' '+x+','+z);}
});
test('whoever clears the ground gets the whole line',()=>{
 for(const r of rows){const R=planRoute(r);for(let i=1;i<R.length;i++)assert.ok(Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1])<15,r.id+' '+i);
  for(const o of r.plan.obstacles)assert.ok(Math.min(...R.map(p=>Math.hypot(p[0]-o.x,p[1]-o.z)))<6.5,r.id);assert.equal(!!r.route,!!(r.plan.wild||r.plan.field));}
});
test('the shortest way keeps its radius and a bow never turns tighter than asked',()=>{
 for(let n=0;n<400;n++){const R=(a,b)=>a+(b-a)*((Math.sin(n*12.9898+a*78.233+b)*43758.5453)%1+1)%1,a=[R(-20,20),R(-15,15),R(0,6.28)],b=[R(-19,21),R(-14,16),R(.1,6.2)],w=smoothWay(a,b,5,1);
  assert.ok(Math.hypot(w[0][0]-a[0],w[0][1]-a[1])<.01&&Math.hypot(w.at(-1)[0]-b[0],w.at(-1)[1]-b[1])<.01);assert.ok(wayLength(w)>=Math.hypot(a[0]-b[0],a[1]-b[1])-.01);
  const s=bow(a,b,5,1);if(s)assert.ok(Math.hypot(s.at(-1)[0]-b[0],s.at(-1)[1]-b[1])<.01);}
});
test('a course in a town arena starts inside the rails, with the horse clear of them',()=>{
 for(const p of COURSE_PLANS.filter(p=>p.small)){const f=p.fences[0],a=f[2]*Math.PI/180,x=f[0]-Math.sin(a)*10,z=f[1]-Math.cos(a)*10;assert.ok((x/22)**2+(z/17)**2<.6,p.id+' starts at '+x.toFixed(1)+','+z.toFixed(1));}
});
// the white boards of the home ring stand on an ellipse of 23.2 x 18.2 (ranch3d.html, 'white kickboard ring')
test('a jumping round at home stays inside the white boards, start and all',()=>{
 for(const p of COURSE_PLANS.filter(p=>p.sort==='show'&&!p.small&&!p.field)){const f=p.fences[0],a=f[2]*Math.PI/180,x=f[0]-Math.sin(a)*10,z=f[1]-Math.cos(a)*10,e=(x,z)=>(x/22)**2+(z/17)**2;
  assert.ok(e(x,z)<1,p.id+' starts at '+x.toFixed(1)+','+z.toFixed(1));for(const leg of rows.find(r=>r.id===p.id).plan.legs)for(const q of leg)assert.ok(e(q[0],q[1])<1.12,`${p.id} leaves the ring at ${q.map(v=>Math.round(v))}`);}
});
test('at home nobody is ridden over: every way keeps clear of the people and boards in the ring',()=>{
 const text=f=>readFileSync(new URL('../assets/features/'+f,import.meta.url),'utf8'),story=text('story-quests.js'),at=(t,re)=>{const m=re.exec(t);assert.ok(m,'not found: '+re);return[+m[1],+m[2]];};
 const stand=[['June',...at(story,/id:'june',name:'[^']+',icon:'[^']+',x:(-?[\d.]+),z:(-?[\d.]+)/),.4],['the quest board',...at(story,/const g=new THREE\.Group\(\); const x=(-?[\d.]+),z=(-?[\d.]+);/),1],['Wren',-11,-15.8,.4],['Wick',-15.4,-7.1,.4],['the bounty board',...at(text('season-hunts.js'),/POST=\{x:(-?[\d.]+),z:(-?[\d.]+)/),.9]];
 for(const r of rows.filter(r=>COURSE_PLANS.some(p=>p.id===r.id&&p.sort==='show'&&!p.small&&!p.field)))for(const[who,x,z,size]of stand){
  for(const leg of r.plan.legs)for(const p of leg)assert.ok(Math.hypot(p[0]-x,p[1]-z)-size>1.5,`${r.id} rides into ${who}`);
  for(const o of r.plan.obstacles)for(const k of[-2.4,0,2.4])assert.ok(Math.hypot(o.x+Math.cos(o.rotY)*k-x,o.z-Math.sin(o.rotY)*k-z)-size>.9,`${r.id} puts a fence on ${who}`);}
});
test('no way runs into the signpost of the Larkgate',()=>{
 const m=/id:'larkgate',x:([\d.]+),z:([\d.]+)/.exec(readFileSync(new URL('../assets/features/world-paths.js',import.meta.url),'utf8'));assert.ok(m);
 for(const r of rows)for(const leg of r.plan.legs)for(const p of leg)assert.ok(Math.hypot(p[0]-m[1],p[1]-m[2])>2.4,r.id);
});
// world-vistas.js looks for the first place where the chalk hill touches no course; a way across its slope would send the hill, the white mare and her map sign elsewhere
test('no way crosses the chalk hill, so it stays where riders know it',()=>{
 const X=-69,Z=213,f=Math.atan2(X,Z),c=Math.cos(f),s=Math.sin(f);
 for(const r of rows.filter(r=>r.route))for(const p of planRoute(r)){const dx=p[0]-X,dz=p[1]-Z,u=Math.max(0,Math.abs(dx*c-dz*s)-56),v=Math.max(0,Math.abs(dx*s+dz*c)-38);assert.ok(Math.hypot(u,v)>9,`${r.id} crosses the hill at ${p.map(v=>Math.round(v))}`);}
});
// ranch3d.html holds the horse inside 455 m of the middle (WORLD_R): a fence or a turn beyond it can never be ridden
test('no course leads past the end of the world',()=>{
 for(const r of rows)for(const leg of r.plan.legs)for(const p of leg)assert.ok(Math.hypot(p[0],p[1])<440,`${r.id} goes to ${p.map(v=>Math.round(v))}`);
});
