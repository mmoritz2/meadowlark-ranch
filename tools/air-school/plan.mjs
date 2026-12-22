/* Lays the rings of the eight flights: node tools/air-school/plan.mjs [--write]. The line of a flight is in
 * assets/air-school-courses.mjs; the land and everything that stands on it in land.bin. Each ring, for every grade,
 * is lifted until its whole circle is CLEAR metres away from the ground, the water, trees, roofs, rocks and walls. */
import fs from 'node:fs';
import {ground,floor,top,thing,wet,inside} from './land.mjs';
export const CLEAR=3;
const lerp=(a,b,t)=>a+(b-a)*t,len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/* How high the middle of a ring has to be here so that nothing comes nearer than `clear` to its circle or its inside. */
export function lowestY(x,z,yaw,r,clear=CLEAR){
 const R=r+clear,cx=Math.cos(yaw),sz=-Math.sin(yaw),nx=Math.sin(yaw),nz=Math.cos(yaw);let y=-1e9;
 for(let u=-R;u<=R+1e-6;u+=R/16)for(let n=-1.5;n<=1.5;n+=.75){const h=Math.sqrt(Math.max(0,R*R-u*u));y=Math.max(y,top(x+cx*u+nx*n,z+sz*u+nz*n)+h);}
 return y;
}
/* The least room between the line of flight a..b (rider and horse, 2 m round) and anything that stands there. */
export function roomBetween(a,b){let m=99,at=null;const n=Math.ceil(len([a.x,a.z],[b.x,b.z]));for(let i=0;i<=n;i++){const t=i/n,x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t),y=lerp(a.y,b.y,t);for(const [q,w] of [[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]]){const d=y-1.2-top(x+q,z+w);if(d<m){m=d;at=[+x.toFixed(0),+z.toFixed(0),+thing(x+q,z+w).toFixed(1)];}}}return{room:m,at};}
function smooth(points){ // the direction of the line at each point: from the one before to the one after
 return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];const la=Math.max(.01,len(a,p)),lb=Math.max(.01,len(p,b));let dx,dz;if(i===0){dx=b[0]-p[0];dz=b[1]-p[1];}else if(i===points.length-1){dx=p[0]-a[0];dz=p[1]-a[1];}else{dx=(p[0]-a[0])/la+(b[0]-p[0])/lb;dz=(p[1]-a[1])/la+(b[1]-p[1])/lb;}return Math.atan2(dx,dz);});
}
export function plan(course,grade){
 const G={easy:{weave:0,rise:0},middle:{weave:2,rise:.8},hard:{weave:3.2,rise:1.4}}[grade.id],P=course.path.map(p=>p.slice()),line=[[course.start.x,course.start.z,0],...P,[course.land.x,course.land.z,0]],yaw=smooth(line).slice(1,-1);
 const out=[],notes=[];
 P.forEach(([x,z,h],i)=>{
  const s=(i%2?1:-1),a=yaw[i],X=x+Math.cos(a)*G.weave*s,Z=z-Math.sin(a)*G.weave*s,r=grade.r;
  const wish=floor(X,Z)+h+G.rise*(i%2?-1:1)*.8,need=lowestY(X,Z,a,r)+.02,y=Math.max(wish,need);
  if(need>wish+.5)notes.push(`ring ${i+1} lifted ${(need-wish).toFixed(1)} over ${thing(X,Z).toFixed(1)}`);
  out.push([+X.toFixed(1),+(Math.ceil(y*10)/10).toFixed(1),+Z.toFixed(1),+a.toFixed(3)]);
 });
 return{rings:out,notes};
}
export const RIDERS=Object.freeze({keys:{keys:true},thumb:{keys:false},gentle:{keys:true,pace:.9,agility:.85},fast:{keys:false,pace:1.14,agility:1.2},slow8fps:{keys:false,dt:1/8}});
/* The place to land is a little wider for beginners. */
export const landFor=(land,grade)=>({...land,r:+(land.r*grade.land).toFixed(1)});
const passed=(f,land)=>f.done&&f.hits===f.of&&f.off<=land.r&&f.landing.soft;
/* A ring belongs where riders really come by. Every test rider flies the line; each ring moves a little to the middle
 * of their ways, and turns to face them, until all of them come through. Never lower than the things around allow. */
export function settleRings(course,grade,fly,rounds=60){
 let rings=plan(course,grade).rings.map(([x,y,z,yaw])=>({x,y,z,yaw,r:grade.r,wish:y}));const land=landFor(course.land,grade),lifts=course.lifts.map(l=>({...l,y:floor(l.x,l.z)}));let best=null;
 for(let n=0;n<=rounds;n++){
  rings=rings.map(r=>({...r,x:+r.x.toFixed(1),z:+r.z.toFixed(1),yaw:+Math.atan2(Math.sin(r.yaw),Math.cos(r.yaw)).toFixed(3)})).map(r=>({...r,y:Math.ceil(Math.max(r.y,lowestY(r.x,r.z,r.yaw,r.r)+.02)*10-1e-6)/10}));
  const sum=rings.map(()=>({n:0,x:0,y:0,z:0,sx:0,cz:0}));let bad=0;const flown={};
  for(const [name,o] of Object.entries(RIDERS)){
   let last=null;const near=rings.map(()=>null);let k=0;
   const f=fly({start:course.start,rings,lifts,land,help:grade.help},{ground:floor,...o,onStep(q){const p={x:q.x,y:q.y+1.2,z:q.z},ring=rings[k];
    if(ring&&last){const d=Math.hypot(p.x-ring.x,p.z-ring.z),b=near[k];if(!b||d<b.d)near[k]={d,...p,h:Math.atan2(p.x-last.x,p.z-last.z)};const nx=q.run.next();const i=nx?nx.i:rings.length;if(i>k)k=i;}last=p;}});
   flown[name]=f;if(!passed(f,land))bad+=(f.of-f.hits)*10+(f.landing?.soft?0:3)+(f.done?Math.max(0,f.off-land.r):50)+1;
   near.forEach((b,i)=>{if(b&&b.d<14){const w=1;sum[i].n+=w;sum[i].x+=b.x;sum[i].y+=b.y;sum[i].z+=b.z;sum[i].sx+=Math.sin(b.h);sum[i].cz+=Math.cos(b.h);}});
  }
  if(!best||bad<best.bad-1e-6)best={bad,rings:rings.map(r=>({...r})),flown,round:n};
  if(!bad)break;
  rings=rings.map((r,i)=>{const s=sum[i];if(!s.n)return r;const k=.35,yaw=r.yaw+Math.atan2(Math.sin(Math.atan2(s.sx,s.cz)-r.yaw),Math.cos(Math.atan2(s.sx,s.cz)-r.yaw))*k,x=r.x+(s.x/s.n-r.x)*k,z=r.z+(s.z/s.n-r.z)*k,y=Math.max(Math.min(r.y+(s.y/s.n-r.y)*k*.6,r.wish+3),lowestY(x,z,yaw,r.r)+.05);return{...r,x,y,z,yaw};});
 }
 const out=best.rings.map(r=>[r.x,r.y,r.z,r.yaw]);
 return{rings:out,bad:best.bad,round:best.round};
}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1].split('/').pop())){
 const {GRADES}=await import('../../assets/air-school-rules.mjs');
 const file=new URL('../../assets/air-school/rings.mjs',import.meta.url);if(!fs.existsSync(file))fs.writeFileSync(file,'export const RINGS={};\n');
 const {COURSES}=await import('../../assets/air-school-courses.mjs');const {fly}=await import('./pilot.mjs');
 const only=process.argv.find(a=>a.startsWith('--id='))?.slice(5),all={},loud=process.argv.includes('--all');let total=0;
 for(const c of COURSES){
  all[c.id]={};if(only&&c.id!==only)continue;
  console.log('\n'+c.name,'start',floor(c.start.x,c.start.z).toFixed(1),'land',floor(c.land.x,c.land.z).toFixed(1));
  for(const g of GRADES){const first=plan(c,g),land=landFor(c.land,g),done=c.herd?{rings:first.rings,round:0,bad:0}:settleRings(c,g,fly);all[c.id][g.id]=done.rings;
   const R=done.rings.map(([x,y,z,yaw])=>({x,y,z,yaw,r:g.r})),moved=R.map((r,i)=>Math.hypot(r.x-first.rings[i][0],r.z-first.rings[i][2])),pts=[...R,{x:c.land.x,y:floor(c.land.x,c.land.z)+1.4,z:c.land.z}];
   console.log(' '+g.id.padEnd(7),R.map(q=>`${q.x},${q.z}^${q.y}(${(q.y-floor(q.x,q.z)).toFixed(0)})`).join(' '),'| rounds',done.round,'moved',Math.max(...moved).toFixed(1),first.notes.length?'| '+first.notes.join('; '):'');
   const tight=[];for(let i=0;i<R.length-1;i++){const m=roomBetween(pts[i],pts[i+1]);if(m.room<1)tight.push(`${i+1}-${i+2}: ${m.room.toFixed(1)} at ${m.at}`);}if(tight.length)console.log('   tight:',tight.join(' ; '));
   if(!c.herd)for(const [n,o] of Object.entries(RIDERS)){
    const f=fly({start:c.start,rings:R,lifts:c.lifts.map(l=>({...l,y:floor(l.x,l.z)})),land,help:g.help},{ground:floor,...o}),ok=passed(f,land);if(!ok)total++;
    if(!ok||loud)console.log('   '+(ok?'ok ':'BAD')+' '+n.padEnd(9),f.done?`${f.hits}/${f.of} in ${f.t.toFixed(0)} s, lands ${f.off.toFixed(1)} m off of ${land.r}, sink ${f.landing.sink}, beats ${f.beats}`:`never lands, ${f.hits}/${f.of}`,f.missed.length?'missed '+f.missed.map(i=>i+1):'');
   }
  }
 }
 console.log('\n'+(total?total+' flights are not right yet':'every rider flies every flight'));
 if(process.argv.includes('--write')){fs.writeFileSync(file,'/* Written by tools/air-school/plan.mjs. Every ring of the eight flights: [x, y, z, which way it looks]. */\nexport const RINGS=Object.freeze('+JSON.stringify(all).replace(/("(?:easy|middle|hard)":)/g,'\n  $1').replace(/},"/g,'},\n "')+');\n');console.log('written');}
}
