/* Lays the rings of the six flights above the clouds: node tools/air-school/plan-sky.mjs [--write] [--id=…] [--all]. The line of a flight is
 * in assets/air-school/sky-courses.mjs; islands, towers and trees come from the files of the game (sky.mjs). Up here things stand above
 * and below, so a ring is not lifted out of the way but pushed to where there is air. */
import fs from 'node:fs';
import {feel,air} from './sky.mjs';
import {RIDERS,landFor} from './plan.mjs';
import {fly} from './pilot.mjs';
export const CLEAR=2.4,CEIL=110;
const file=new URL('../../assets/air-school/sky-rings.mjs',import.meta.url);if(!fs.existsSync(file))fs.writeFileSync(file,'export const SKY_RINGS={};\n');
const {SKY_COURSES,FOAM}=await import('../../assets/air-school/sky-courses.mjs');
/** what carries a horse at a place: the turf when she is over it, otherwise the clouds (as flight.mjs asks) */
export const floor=(x,z,y=1e9)=>{const q=feel.at(x,z);if(!q)return FOAM;const t=feel.top(q,x,z);return y<t-1.4?FOAM:t;};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** the least air round the circle of a ring and inside it, and where */
export function room(r){const cx=Math.cos(r.yaw),sz=-Math.sin(r.yaw);let m=99,at=null;for(let k=0;k<16;k++)for(const q of[r.r,r.r*.5]){const a=k/16*Math.PI*2,u=Math.sin(a)*q,p=[r.x+cx*u,r.y+Math.cos(a)*q,r.z+sz*u],d=air(...p);if(d<m){m=d;at=p;}}return{m,at};}
function free(r){for(let n=0;n<40;n++){const w=room(r);if(w.m>=CLEAR)break;const e=.8,[x,y,z]=w.at,g=[air(x+e,y,z)-air(x-e,y,z),air(x,y+e,z)-air(x,y-e,z),air(x,y,z+e)-air(x,y,z-e)],l=Math.hypot(...g);if(l<1e-4){r.y+=1;continue;}const s=Math.min(1.5,CLEAR-w.m+.05);r.x+=g[0]/l*s;r.y+=g[1]/l*s;r.z+=g[2]/l*s;}return r;}
const yaws=pts=>pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],la=Math.max(.01,len(a,p)),lb=Math.max(.01,len(p,b));return i===0?Math.atan2(b[0]-p[0],b[1]-p[1]):i===pts.length-1?Math.atan2(p[0]-a[0],p[1]-a[1]):Math.atan2((p[0]-a[0])/la+(b[0]-p[0])/lb,(p[1]-a[1])/la+(b[1]-p[1])/lb);});
export function planSky(c,grade){const G={easy:[0,0],middle:[2,.8],hard:[3.2,1.4]}[grade.id],yaw=yaws([[c.start.x,c.start.z],...c.path,[c.land.x,c.land.z]]).slice(1,-1);
 return c.path.map(([x,z,y],i)=>{const s=i%2?1:-1,a=yaw[i];return free({x:x+Math.cos(a)*G[0]*s,z:z-Math.sin(a)*G[0]*s,y:Math.max(FOAM+3.4,y+G[1]*(i%2?-1:1)*.8),yaw:a,r:grade.r});});}
export const flight=(c,grade,rings)=>({start:c.start,rings,lifts:c.lifts.map(l=>({...l,y:0})),land:landFor(c.land,grade),help:grade.help,ceil:CEIL});
export const passed=(f,land)=>f.done&&f.hits===f.of&&f.off<=land.r&&f.landing.soft;
export function settleSky(c,grade,rounds=90){
 let rings=planSky(c,grade),best=null;const first=rings.map(r=>({...r})),land=landFor(c.land,grade);
 for(let n=0;n<=rounds;n++){
  rings=rings.map(r=>({...r,x:+r.x.toFixed(1),y:+r.y.toFixed(1),z:+r.z.toFixed(1),yaw:+wrap(r.yaw).toFixed(3)}));
  const sum=rings.map(()=>({n:0,x:0,y:0,z:0,sx:0,cz:0}));let bad=0;
  for(const o of Object.values(RIDERS)){let last=null,k=0;const near=rings.map(()=>null);
   const f=fly(flight(c,grade,rings),{ground:floor,...o,onStep(q){const p={x:q.x,y:q.y+1.2,z:q.z},ring=rings[k];if(ring&&last){const d=Math.hypot(p.x-ring.x,p.z-ring.z),b=near[k];if(!b||d<b.d)near[k]={d,...p,h:Math.atan2(p.x-last.x,p.z-last.z)};const nx=q.run.next(),i=nx?nx.i:rings.length;if(i>k)k=i;}last=p;}});
   if(!passed(f,land))bad+=(f.of-f.hits)*10+(f.landing?.soft?0:3)+(f.done?Math.max(0,f.off-land.r):50)+1;
   near.forEach((b,i)=>{if(b&&b.d<14){const s=sum[i];s.n++;s.x+=b.x;s.y+=b.y;s.z+=b.z;s.sx+=Math.sin(b.h);s.cz+=Math.cos(b.h);}});}
  for(const r of rings){const w=room(r).m;if(w<CLEAR-.15)bad+=5;}
  if(!best||bad<best.bad-1e-6)best={bad,rings:rings.map(r=>({...r})),round:n};if(!bad)break;
  rings=rings.map((r,i)=>{const s=sum[i];if(!s.n)return free({...r});const k=.35;return free({...r,yaw:r.yaw+wrap(Math.atan2(s.sx,s.cz)-r.yaw)*k,x:r.x+(s.x/s.n-r.x)*k,z:r.z+(s.z/s.n-r.z)*k,y:Math.max(FOAM+3.4,r.y+(s.y/s.n-r.y)*k*.6)});});
 }
 return{...best,moved:Math.max(...best.rings.map((r,i)=>Math.hypot(r.x-first[i].x,r.y-first[i].y,r.z-first[i].z)))};
}
if(process.argv[1]?.endsWith('plan-sky.mjs')){
 const {GRADES}=await import('../../assets/air-school-rules.mjs'),only=process.argv.find(a=>a.startsWith('--id='))?.slice(5),loud=process.argv.includes('--all'),{SKY_RINGS}=await import('../../assets/air-school/sky-rings.mjs'),all={};let total=0;
 for(const c of SKY_COURSES){if(only&&c.id!==only){all[c.id]=SKY_RINGS[c.id]||{};continue;}all[c.id]={};
  console.log('\n'+c.name,'start',floor(c.start.x,c.start.z).toFixed(1),'air',air(c.start.x,floor(c.start.x,c.start.z)+2.5,c.start.z).toFixed(1),'land',floor(c.land.x,c.land.z).toFixed(1));
  for(const g of GRADES){const d=c.herd?{rings:planSky(c,g),bad:0,round:0,moved:0}:settleSky(c,g),land=landFor(c.land,g);all[c.id][g.id]=d.rings.map(r=>[+r.x.toFixed(1),+r.y.toFixed(1),+r.z.toFixed(1),+wrap(r.yaw).toFixed(3)]);
   console.log(' '+g.id.padEnd(7),d.rings.map(r=>`${r.x.toFixed(0)},${r.z.toFixed(0)}^${r.y.toFixed(0)}(${room(r).m.toFixed(1)})`).join(' '),'| rounds',d.round,'moved',d.moved.toFixed(1),d.bad?'BAD '+d.bad.toFixed(0):'');
   if(!c.herd)for(const [n,o] of Object.entries(RIDERS)){let low=99,at='';const f=fly(flight(c,g,d.rings),{ground:floor,...o,onStep(q){if(q.air.time<2.5||Math.hypot(q.x-c.land.x,q.z-c.land.z)<c.land.r+8)return;const m=air(q.x,q.y+1.3,q.z);if(m<low){low=m;at=[q.x,q.y,q.z].map(v=>v.toFixed(0)).join(',');}}}),ok=passed(f,land)&&low>1.6;if(!ok)total++;
    if(!ok||loud)console.log('   '+(ok?'ok ':'BAD')+' '+n.padEnd(9),f.done?`${f.hits}/${f.of} in ${f.t.toFixed(0)} s, lands ${f.off.toFixed(1)} off of ${land.r}, sink ${f.landing.sink}, beats ${f.beats}`:`never lands, ${f.hits}/${f.of}`,'least air',low.toFixed(1),'at',at,f.missed.length?'missed '+f.missed.map(i=>i+1):'');}}}
 console.log('\n'+(total?total+' flights are not right yet':'every rider flies every flight'));
 if(process.argv.includes('--write')){fs.writeFileSync(file,'/* Written by tools/air-school/plan-sky.mjs. Every ring of the six flights above the clouds: [x, y, z, which way it looks]. */\nexport const SKY_RINGS=Object.freeze('+JSON.stringify(all).replace(/("(?:easy|middle|hard)":)/g,'\n  $1').replace(/},"/g,'},\n "')+');\n');console.log('written');}
}
