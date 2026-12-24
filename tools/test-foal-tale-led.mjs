/* She goes first and you follow: nobody is ever left behind a rail, whatever way the fences by the river run today. The night
 * walk up the hill is played with every row of rails in foal-tale-rails.json, by girls who run, stroll, stop, wander off the
 * way and overtake her. node tools/test-foal-tale-led.mjs [part of a rail's name] [how many girls] */
import assert from 'node:assert/strict';import fs from 'node:fs';
import {taleGame,warmTale} from './foal-tale-game.mjs';import {createPilot} from './foal-tale-pilot.mjs';
const only=process.argv[2]||'',N=Number(process.argv[3])||6,H=Math.hypot,F=JSON.parse(fs.readFileSync(new URL('./foal-tale-fences.json',import.meta.url),'utf8')),rails=JSON.parse(fs.readFileSync(new URL('./foal-tale-rails.json',import.meta.url),'utf8'));
let n=0;const test=async(name,f)=>{try{const o=await f();n++;console.log('ok  '+name+(o?': '+o:''));}catch(e){console.error('NOT '+name);console.error(e);process.exitCode=1;}};
const listeners={keydown:[],keyup:[],blur:[]};globalThis.addEventListener=(k,f)=>listeners[k]?.push(f);globalThis.removeEventListener=(k,f)=>{const l=listeners[k],i=l?.indexOf(f);if(i>=0)l.splice(i,1);};
const air=await import('../assets/features/air-school.js'),part=await import('../assets/features/foal-tale.js');await warmTale();
const cross=(a,b,w)=>{const s=(ax,az,bx,bz,x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax);return s(w[0],w[1],w[2],w[3],a.x,a.z)*s(w[0],w[1],w[2],w[3],b.x,b.z)<0&&s(a.x,a.z,b.x,b.z,w[0],w[1])*s(a.x,a.z,b.x,b.z,w[2],w[3])<0;};
/** One girl on one evening. Returns how it went. */
export async function walkUp(row,i,{trap=null}={}){
 for(const l of Object.values(listeners))l.length=0;let seed=i*7919+13;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const f=await taleGame({rails:row,dt:[1/30,1/60,1/20][i%3],save:{story:{idx:3,era:1}}});for(const [x,z,r]of F.posts)f.colliders.push({x,z,r});air.install(f.G);part.install(f.G);const D=()=>f.G.foalTale.qa.director(),at=()=>f.G.foalTale.state().step;
 const how={run:i%3===0?1:i%3===1?0:.5,pause:rnd()<.5?rnd()*8:0,wob:rnd()*.5,ahead:i%4===3};let pauseIn=6+rnd()*10,paused=0;
 const pilot=createPilot(f.G,D,{press:on=>D().hands.press(on),stroke(){},turn(){},stop(){f.keys.fwd=false;},fly(){},go(a,d){
  // somebody who does not wait for her, and makes straight for the top of the wood
  if(how.ahead&&f.P.pos.z>124&&f.P.pos.z<150&&D().goal){const q=D().trail.find({x:f.P.pos.x,z:f.P.pos.z},{x:-22,z:154})?.[0];if(q)a=Math.atan2(q.x-f.P.pos.x,q.z-f.P.pos.z);}
  a+=Math.sin(f.time*1.3+i)*how.wob;f.P.heading+=Math.atan2(Math.sin(a-f.P.heading),Math.cos(a-f.P.heading))*.25;pauseIn-=1/30;if(pauseIn<0&&paused<how.pause){paused+=1/30;f.keys.fwd=false;return;}if(paused>=how.pause&&pauseIn<0){paused=0;pauseIn=6+rnd()*10;}f.keys.fwd=true;f.keys.run=how.run===.5?d>7:!!how.run;}});
 await f.play(1);await f.G.foalTale.qa.jump(10,'follow');const t0=f.time,o={ok:false,s:0,hops:0,through:0,gap:0,apart:0,away:0};let old=null,up=false,far=0;
 while(f.time-t0<230&&at()==='follow'){const d=D();if(d&&!d.run&&!d.ui.starting&&!d.ui.paged&&d.idle())await f.G.foalTale.go();
  await f.play(.5,()=>{pilot.step(1/30);const d=D(),q=d?.foal;if(!q||!d.goal||d.ui.faded>.3){old=null;up=!!q?.flying;return at()!=='follow';}const p={x:q.pos.x,z:q.pos.z};if(trap&&!o.trapped&&p.z>trap.z){o.trapped=1;/* a pen closes round her, you stand outside */const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[p.x+a*1.5,p.z+b*1.5]);c.forEach((a,k)=>{const b=c[(k+1)%4];f.G.world.walls.push({x1:a[0],z1:a[1],x2:b[0],z2:b[1]});});o.at=f.time;}if(o.trapped&&q.flying&&!o.out)o.out=+(f.time-o.at).toFixed(1);if(old&&!q.flying&&!up&&H(p.x-old.x,p.z-old.z)<2)for(const w of row)if(cross(old,p,w))o.through++;if(q.flying&&!up)o.hops++;up=q.flying;old=p;const g=H(p.x-f.P.pos.x,p.z-f.P.pos.z);o.gap=Math.max(o.gap,g);far=g>12?far+1/30:0;o.away=Math.max(o.away,far);return at()!=='follow';});if(D()?.trouble)throw Error(D().trouble);}
 o.ok=at()!=='follow';o.s=Math.round(f.time-t0);const p=D()?.foal?.pos;o.end=p&&[p.x,p.z,f.P.pos.x,f.P.pos.z].map(v=>+v.toFixed(1));o.how=how;D()?.leave('later');return o;
}
for(const [kind,sets]of [['loads',rails.loads],['maybe',rails.maybe]])for(const [name,row]of Object.entries(sets)){if(only&&!name.includes(only))continue;await test((kind==='maybe'?'rails that could be: ':'')+name,async()=>{
 const all=[];for(let i=0;i<N;i++)all.push(await walkUp(row,i));const bad=all.filter(o=>!o.ok);assert.equal(bad.length,0,bad.length+' of '+N+' girls hang: '+JSON.stringify(bad));assert.equal(all.reduce((a,o)=>a+o.through,0),0,'she went through a rail '+JSON.stringify(all));const m=k=>Math.max(...all.map(o=>o[k]));
 assert.ok(m('away')<12,'alone in the dark: more than twelve metres from her for '+m('away').toFixed(1)+' s '+JSON.stringify(all.filter(o=>o.away>=12)));
 return Math.min(...all.map(o=>o.s))+' to '+m('s')+' s, over the rail '+all.reduce((a,o)=>a+o.hops,0)+' times, at most '+m('gap').toFixed(1)+' m from you';});}
if(!only||'a pen without a gate'.includes(only))await test('a pen without a gate closes round her: she opens her wings and comes over it to you',async()=>{
 const all=[];for(let i=0;i<N;i++)all.push(await walkUp(Object.values(rails.loads)[i%7],i,{trap:{z:[126,140,148][i%3]}}));for(const o of all){assert.ok(o.ok&&o.trapped,'a girl hangs '+JSON.stringify(o));assert.ok(o.hops>=1&&o.hops<=2,'over the rail '+JSON.stringify(o));assert.ok(o.out<14,'that takes too long '+JSON.stringify(o));}return 'after '+all.map(o=>o.out).join(', ')+' s';});
console.log(n+' checks'+(process.exitCode?', NOT all good':', all good'));process.exit(process.exitCode||0);
