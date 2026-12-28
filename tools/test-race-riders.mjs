/* The people you race against: who they are, the way they ride and how fast. No browser. */
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {RIDERS,riderOf,TEMPERS,layWay,paceTable,meanSpeed,company,lane,startLane,funnel,holding,WIDTH,ROOM,GATE} from '../assets/race-riders.mjs';
import {RESIDENT_CAST} from '../assets/resident-cast.js';
const html=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8'),routes=new Function('return {'+html.split('const RACE_ROUTES={')[1].split('\n};')[0]+'\n}')();
const ranches=[...html.split('const NEIGHBOURS=[')[1].split('];')[0].matchAll(/\['([^']+)',/g)].map(m=>m[1]);
function track(pts){
 const cum=[0];let len=0;pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];len+=Math.hypot(b[0]-a[0],b[1]-a[1]);cum.push(len);});
 const h=Math.atan2(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]),run=10,fin=cum[pts.length-1];
 const raw=s=>{if(s<0)return [pts[0][0]+Math.sin(h)*s,pts[0][1]+Math.cos(h)*s];s%=len;let i=0;while(i<pts.length-1&&cum[i+1]<s)i++;const a=pts[i],b=pts[(i+1)%pts.length],f=(s-cum[i])/(cum[i+1]-cum[i]);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];};
 return {run,fin,raw,way:layWay({raw,from:-run-6,to:fin+40,fin,gates:pts.map((_,i)=>cum[i])}),gates:pts.map((p,i)=>[cum[i],p])};
}
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),all=Object.entries(routes).filter(([k])=>['rr','r1','pp','bd','wt'].includes(k));

test('every other ranch sends one rider, with a look, a horse, a temper and words of their own',()=>{
 assert.equal(ranches.length,8);const seen=new Set(),words=new Set();
 for(const n of ranches){const r=riderOf(n);assert(r,n);assert(RESIDENT_CAST[r.id],r.id+' has no look');assert.equal(RESIDENT_CAST[r.id].hat[0],'helmet',r.id+' rides without a helmet');assert(TEMPERS[r.temper]);
  assert(fs.existsSync(new URL('../assets/models/residents/'+RESIDENT_CAST[r.id].look+'.webp',import.meta.url)));for(const k of ['id','name','horse','breed']){assert(!seen.has(k+r[k]),r[k]+' twice');seen.add(k+r[k]);}
  for(const k of ['ready','pass','passed','won','lost'])for(const w of r[k]){assert(w.length<=52,w);assert(!words.has(w),w);words.add(w);}}
 assert.equal(Object.keys(RIDERS).length,8);assert.equal(riderOf('Nowhere'),null);
});
test('the way goes through the middle of every gate and bends instead of turning on the spot',()=>{
 for(const [id,pts] of all)for(const row of [pts,pts.slice().reverse()]){const t=track(row);for(const [s,p] of t.gates){const q=t.way.at(s);assert(Math.hypot(q[0]-p[0],q[1]-p[1])<.25,id+' misses a gate by '+Math.hypot(q[0]-p[0],q[1]-p[1]).toFixed(2));}
  let most=0;for(let s=-t.run;s<t.fin;s+=.5)most=Math.max(most,Math.abs(turn(t.way.at(s+.5)[2]-t.way.at(s)[2]))/.5);assert(most<.36,id+' turns '+most.toFixed(2)+' a metre');}
});
test('it starts on the start line and never leaves the cleared track',()=>{
 for(const [id,pts] of all){const t=track(pts),a=t.way.at(-t.run),b=t.raw(-t.run);assert(Math.hypot(a[0]-b[0],a[1]-b[1])<.05);
  for(let s=0;s<t.fin;s+=1){const p=t.way.at(s);let d=9;for(let u=s-9;u<=s+9;u+=.25){const q=t.raw(Math.max(0,u));d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1]));}assert(d<2.1,id+' '+s+' is '+d.toFixed(2)+' off');}}
});
test('a temper changes the race but not how long it takes',()=>{
 for(const [,pts] of all){const t=track(pts);for(const temper of Object.keys(TEMPERS)){const k=paceTable(t.way,-t.run,t.fin,temper);let time=0,low=9,high=0;for(let s=-t.run;s<t.fin;s+=.1){const v=k(s+.05);time+=.1/v;low=Math.min(low,v);high=Math.max(high,v);}
  assert(Math.abs(time/(t.fin+t.run)-1)<.004,temper+' '+time/(t.fin+t.run));assert(low>.68&&high<1.32,temper+' '+low+' '+high);}}
 const t=track(routes.r1),front=paceTable(t.way,-t.run,t.fin,'front'),late=paceTable(t.way,-t.run,t.fin,'late');let a=0,b=0;for(let i=0;i<60;i++){a+=front(i);b+=late(i);}assert(a>b*1.05);
});
test('they measure themselves against your best, and nobody is faster than a horse',()=>{
 const L=400,first=meanSpeed(L,0,0);assert(first>7&&first<8.5);assert(meanSpeed(L,40,0)>meanSpeed(L,48,0));assert(meanSpeed(L,45,1)<meanSpeed(L,45,0));assert(meanSpeed(L,5,0)<=11.8);assert(meanSpeed(L,900,0)>5);
 assert(L/meanSpeed(L,45,0,.5)>45,'your best time beats the quickest of them on an open course');
});
test('company is a tenth at most and ends before the finish',()=>{
 assert(Math.abs(company(200,.3)-.9)<1e-9);assert(Math.abs(company(-200,.3)-1.1)<1e-9);assert.equal(company(3,.3),1);assert.equal(company(200,.92),1);assert.equal(company(-200,1),1);
});
test('nobody rides through anybody',()=>{
 let {want}=lane(0,0,[[1,.2]]);assert(Math.abs(want-.2)>=WIDTH-1e-9);({want}=lane(1.4,1.4,[[0,2.3]],ROOM));assert(want<.7);
 assert(lane(0,0,[[2,0]]).wait);assert(!lane(0,0,[[2,1.6]]).wait);assert(!lane(0,0,[[-1,0]]).wait);assert.equal(lane(.8,.8,[[9,.8]]).want,.8);
 for(let i=0;i<200;i++){const w=lane(Math.sin(i)*3,Math.cos(i)*3,[[Math.sin(i*2)*5,Math.cos(i*3)*3],[Math.sin(i*5)*5,Math.cos(i*7)*3]],GATE).want;assert(Math.abs(w)<=GATE+.6);}
 // level with two others and the player in the middle: there is no third lane, the hindmost waits and nobody is ridden over
 assert(lane(1.25,2,[[.1,1.65],[0,0,true]]).wait);assert(lane(1.25,1.65,[[-.1,2.2],[0,0,true]]).wait<lane(1.25,2.2,[[.1,1.65],[.1,0,true]]).wait);assert(Math.abs(lane(1.25,1.65,[[-.1,2.2],[0,0,true]]).want-1.65)<1e-9);
 assert(lane(0,0,[[5,0],[4,1.65]]).want<=-WIDTH+1e-9,'round the free side of two in front');
 assert.equal(startLane(-10,10,4.4,.8),4.4);assert(Math.abs(startLane(4,10,4.4,.8)-.8)<1e-9);assert(Math.abs(startLane(0,10,6.6,.8))<2.2,'between the posts of gate one');
});
test('a whole field starts, closes up and overtakes, and the horses keep apart',()=>{
 const start=[4.4,-4.4,6.6,-6.6],dt=1/30;let worst=9,where='';
 for(let k=0;k<160;k++){
  const n=2+k%3,rnd=i=>{const v=Math.sin(k*12.9898+i*78.233)*43758.5453;return v-Math.floor(v);},mine=(rnd(9)-.5)*2.4,speed=7.6+rnd(8);
  const lats=start.slice(0,n),order=[...lats].sort((a,b)=>a-b);
  const field=lats.map((lat,i)=>({lat,s:-10,off:lat,held:1,home:Math.max(-ROOM,Math.min(ROOM,(order.indexOf(lat)-(n-1)/2)*1.25)),v:7.4+rnd(i)*(k%3?1.2:.02)}));let me=-10,go=0;
  for(let t=0;t<28;t+=dt){go=Math.min(speed,go+dt*4);me+=go*dt;
   for(const g of field){const near=field.filter(o=>o!==g).map(o=>[o.s-g.s,o.off]);if(Math.abs(me-g.s)<8)near.push([me-g.s,mine,true]);
    const want0=startLane(g.s,10,g.lat,g.home),space=s=>GATE+(ROOM-GATE)*Math.max(0,Math.min(1,(Math.abs((s+20)%40-20)-3)/7)),r=g.s<-1?funnel(g.s,10):space(g.s),{want,wait}=lane(g.s<4?want0:Math.max(-r,Math.min(r,g.home)),g.off,near,r,g.s<-1?GATE:Math.min(r,space(g.s+9))),sp=Math.min(go+.5,g.v)*g.held,v=Math.max(.6,Math.min(2.2,sp*.3));
    g.off+=Math.max(-dt*v,Math.min(dt*v,want-g.off));g.held=holding(g.held,wait,dt,g.owed);g.owed=Math.max(0,(g.owed||0)+(1/g.held-1)*sp*dt);g.s+=sp*dt;}
   for(const a of field)for(const b of field)if(a!==b&&Math.abs(a.s-b.s)<2.1){const d=Math.abs(a.off-b.off);if(d<worst){worst=d;where='race '+k+' at '+t.toFixed(1)+' s: '+[a.s,a.off,b.s,b.off].map(v=>v.toFixed(2));}}}
 }
 assert(worst>.7,'a horse with its rider is seventy centimetres wide, and two horses were only '+worst.toFixed(2)+' m apart, '+where);
});
