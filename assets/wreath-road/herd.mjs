/* How the wild herd comes home: down the lit road in loose pairs, then each to its own
   place at the hay. Pure movement, so it can be walked through in a test: no horse may
   ever touch another, and none may step through the rider. */
import {along,lengthOf,even} from './road.mjs?v=wreath-road-1';
const TAU=Math.PI*2,wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;},cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;
/* Body of a horse as a line from tail to nose with a radius. */
export const BODY={back:-1.15,front:1.35,radius:.38};
export function bodyGap(a,b){
 const seg=h=>{const s=Math.sin(h.heading),c=Math.cos(h.heading),k=h.scale||1;return [h.x+s*BODY.back*k,h.z+c*BODY.back*k,h.x+s*BODY.front*k,h.z+c*BODY.front*k];},A=seg(a),B=seg(b);
 const pt=(px,pz,S)=>{const dx=S[2]-S[0],dz=S[3]-S[1],t=cl(((px-S[0])*dx+(pz-S[1])*dz)/(dx*dx+dz*dz),0,1);return hyp(S[0]+dx*t-px,S[1]+dz*t-pz);};
 const o=(ax,az,bx,bz,cx,cz)=>(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
 if(o(A[0],A[1],A[2],A[3],B[0],B[1])*o(A[0],A[1],A[2],A[3],B[2],B[3])<0&&o(B[0],B[1],B[2],B[3],A[0],A[1])*o(B[0],B[1],B[2],B[3],A[2],A[3])<0)return -1;
 return Math.min(pt(A[0],A[1],B),pt(A[2],A[3],B),pt(B[0],B[1],A),pt(B[2],B[3],A))-BODY.radius*((a.scale||1)+(b.scale||1));
}
/* Places round the hay: the horse stands outside the heap with its nose over it. The first
   to arrive walks on to the far side, so nobody has to pass behind a feeding horse. */
export function places(heaps,from,count){
 const out=[];heaps.forEach((h,k)=>{const toward=Math.atan2(from[0]-h.x,from[1]-h.z);for(let q=0;q<14;q++){const a=toward+q/14*TAU,r=h.r+1.55;out.push({heap:k,x:h.x+Math.sin(a)*r,z:h.z+Math.cos(a)*r,heading:Math.atan2(-Math.sin(a),-Math.cos(a)),far:hyp(h.x+Math.sin(a)*r-from[0],h.z+Math.cos(a)*r-from[1])});}});
 out.sort((a,b)=>b.far-a.far);return out.slice(0,count);
}
const bez=(a,b,c,d,t)=>{const u=1-t;return a*u*u*u+3*b*u*u*t+3*c*u*t*t+d*t*t*t;};
const STEP=.1;
/* road: the line down to the meadow. heaps: [{x,z,r}]. members: [{lane,gap,scale}]
   The whole walk is thought out before it begins: every horse knows its way and its moment,
   so nobody has to stop or push in the dark. Only the rider can make them wait. */
export function createHerd({road,heaps,members,rider:planRider=null}){
 const line=even(road,1.2,3),L=lengthOf(line),exit=along(line,L),slots=places(heaps,[exit.x,exit.z],99);
 const at=(lane,s)=>{const c=cl(s,0,L),p=along(line,c),u=along(line,Math.max(0,c-1.8)),v=along(line,Math.min(L,c+1.8)),d=hyp(v.x-u.x,v.z-u.z)||1,b=s<0?s:0,tx=(v.x-u.x)/d,tz=(v.z-u.z)/d;return {x:p.x+tx*b-tz*lane,z:p.z+tz*b+tx*lane,heading:Math.atan2(tx,tz)};};
 const lanes=new Map();
 function roadWalk(lane){
  if(lanes.has(lane))return lanes.get(lane);const rows=[];let s=-60,h=at(lane,0).heading,v=3.35;
  while(s<L){const q=at(lane,s);h+=wrap(q.heading-h)*(1-Math.exp(-STEP*5));rows.push({x:q.x,z:q.z,heading:h,speed:v,s});v+=(3.35*cl((L-s)/16,.46,1)-v)*(1-Math.exp(-STEP*2.4));s+=v*STEP;}
  const out={rows,end:{s,h,v}};lanes.set(lane,out);return out;
 }
 // the way of one horse as places, one for every tenth of a second
 function walk(lane,e,scale){
  const p=at(lane,L),d=hyp(e.x-p.x,e.z-p.z),k=cl(d*.45,2.4,9),b=[[p.x,p.z],[p.x+Math.sin(p.heading)*k,p.z+Math.cos(p.heading)*k],[e.x-Math.sin(e.heading)*k,e.z-Math.cos(e.heading)*k],[e.x,e.z]],N=60,pts=[],sum=[0];
  for(let i=0;i<=N;i++){pts.push([bez(b[0][0],b[1][0],b[2][0],b[3][0],i/N),bez(b[0][1],b[1][1],b[2][1],b[3][1],i/N)]);if(i)sum.push(sum[i-1]+hyp(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));}
  const M=sum[N],on=m=>{let i=1;while(i<N&&sum[i]<m)i++;const t=cl((m-sum[i-1])/(sum[i]-sum[i-1]||1),0,1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t];};
  const lead=roadWalk(lane),out=lead.rows.map(r=>({...r,scale}));out.turn=0;let {s,h,v}=lead.end;
  for(let n=0;n<700;n++){const m=Math.min(M,s-L),[x,z]=on(m),[nx,nz]=on(Math.min(M,m+.5)),want=M-m<.5?e.heading:Math.atan2(nx-x,nz-z),by=wrap(want-h)*(1-Math.exp(-STEP*5));
   h+=by;out.turn=Math.max(out.turn,Math.abs(by)/STEP);out.push({x,z,heading:h,speed:v,s,scale});if(s>=L+M-.002&&Math.abs(wrap(e.heading-h))<.02)break;
   v+=(1.55*cl((L+M-s)/2.2,.30,1)-v)*(1-Math.exp(-STEP*2.4));if(s>=L+M)v=0;s=Math.min(L+M,s+v*STEP);}
  out[out.length-1].speed=0;return out;
 }
 const first=(w,s)=>{let a=0,b=w.length-1;while(a<b){const m=(a+b)>>1;if(w[m].s<s)a=m+1;else b=m;}return a;},pose=(w,k)=>w[cl(k,0,w.length-1)];
 // one after the other: each looks for the place and the moment that disturb nobody before it
 const planned=[],known=new Map();let run=0;const free=slots.slice(),way=(lane,e,scale)=>{const k=lane+'|'+scale+'|'+slots.indexOf(e);if(!known.has(k))known.set(k,walk(lane,e,scale));return known.get(k);};
 const clear=(w,from,gap)=>{for(const o of planned){const end=Math.max(w.length-from,o.w.length-o.from),k0=Math.max(0,Math.min(first(w,L-14)-from,first(o.w,L-14)-o.from));for(let k=k0;k<end;k+=2){const a=pose(w,from+k),b=pose(o.w,o.from+k);const dx=a.x-b.x,dz=a.z-b.z;if(dx*dx+dz*dz<15.5&&bodyGap(a,b)<gap)return false;}}
  if(planRider)for(let k=first(w,L-6);k<w.length;k+=4)if(hyp(w[k].x-planRider.x,w[k].z-planRider.z)<5&&bodyGap(w[k],{scale:1,...planRider})<.9)return false;return true;};
 members.forEach((m,i)=>{run+=m.gap;const scale=m.scale||1,start=-(run);let best=null;
  for(const gap of [.42,.30,.18]){for(const [n,e] of free.entries()){const w=way(m.lane,e,scale),i0=first(w,start);if(w.turn>1.45)continue;   // horses do not spin on the spot
   for(let late=0;late<=16;late+=.4){const cost=late+n*.45;if(best&&cost>=best.cost)break;const from=i0-Math.round(late/STEP);if(clear(w,from,gap)){best={w,from,cost,late,e,n};break;}}}if(best)break;}
  if(!best)return;   // no quiet way for this one: it stays up on the hill
  best.m=i;free.splice(best.n,1);run+=best.late*3.35;planned.push(best);});
 const horses=planned.map((p,i)=>{const q=pose(p.w,p.from);return {i,m:p.m,scale:members[p.m].scale||1,x:q.x,z:q.z,heading:q.heading,speed:q.speed,mode:'road',slot:p.e,graze:0,rest:.6+(.31*i%1)*1.6,mind:.31*i%1};});
 // before his moment a horse is still higher up the road
 const back=(p,k)=>{const q=p.w[0];return {x:q.x+Math.sin(q.heading)*k*STEP*3.35,z:q.z+Math.cos(q.heading)*k*STEP*3.35,heading:q.heading,speed:q.speed,s:-99};};
 let clock=0,flow=1;const end=Math.max(...planned.map(p=>p.w.length-p.from))*STEP;
 function step(dt,rider=null){
  dt=Math.min(dt,.1);let stop=false;
  if(rider)for(const [i,h] of horses.entries()){if(h.mode==='hay'||h.mode==='friend')continue;const p=planned[i];for(const m of [0,6,12,20]){const q=pose(p.w,p.from+Math.round(clock/STEP)+m);if(hyp(q.x-rider.x,q.z-rider.z)<5&&bodyGap(q,{scale:1,...rider})<.6&&bodyGap(q,{scale:1,...rider})<bodyGap(h,{scale:1,...rider})+.01){stop=true;break;}}}
  flow+=((stop?0:1)-flow)*(1-Math.exp(-dt*(stop?8:2)));if(flow<.02&&stop)flow=0;clock+=dt*flow;
  for(const [i,h] of horses.entries()){
   if(h.mode==='friend')continue;
   if(h.mode!=='hay'){const p=planned[i],f=p.from+clock/STEP,k=Math.floor(f),t=f-k,a=k<0?back(p,k):pose(p.w,k),b=k+1<0?back(p,k+1):pose(p.w,k+1);h.x=a.x+(b.x-a.x)*t;h.z=a.z+(b.z-a.z)*t;h.heading=a.heading+wrap(b.heading-a.heading)*t;h.speed=(a.speed+(b.speed-a.speed)*t)*flow;h.mode=a.s<L?'road':'meadow';if(k>=p.w.length-1){h.mode='hay';h.speed=0;}continue;}
   h.speed=0;h.rest-=dt;if(h.rest<0){h.graze=h.graze?0:1;h.mind=(h.mind*7.13+.37)%1;h.rest=h.graze?7+h.mind*9:2.2+h.mind*3.5;}}
 }
 const arrived=()=>horses.every(h=>h.mode==='hay'||h.mode==='friend');
 /* When all is quiet one of them leaves the hay and comes to the rider who lit the way:
    the old mare if her way is free, else whoever can come without pushing past the others. */
 let guest=null;
 function approach(h,rider,dt,others){
  const side=rider.side||1,gx=rider.x+Math.sin(rider.heading)*1.15+Math.cos(rider.heading)*1.95*side,gz=rider.z+Math.cos(rider.heading)*1.15-Math.sin(rider.heading)*1.95*side,dx=gx-h.x,dz=gz-h.z,d=hyp(dx,dz);
  const close=d<.45,want=close?rider.heading+Math.PI+.5*side:Math.atan2(dx,dz);let turn=want;
  // round the others and round the hay
  if(!close)for(const o of [...others.map(o=>({x:o.x,z:o.z,r:2.2})),...heaps.map(o=>({x:o.x,z:o.z,r:o.r+1.4})),{x:rider.x,z:rider.z,r:1.7}]){const ox=o.x-h.x,oz=o.z-h.z,od=hyp(ox,oz);if(od<o.r+1.1&&od<d+o.r){const a=Math.atan2(ox,oz),dev=wrap(turn-a),lim=Math.asin(cl(o.r/Math.max(od,o.r),0,1))+.1;if(Math.abs(dev)<lim)turn=a+Math.sign(dev||1)*lim;}}
  const off=Math.abs(wrap(turn-h.heading));h.heading+=cl(wrap(turn-h.heading),-dt*1.4,dt*1.4);
  const go=close?0:Math.min(1.35,.35+d*.5)*(off>1.1?.30:1);h.speed+=(go-h.speed)*(1-Math.exp(-dt*3));if(close&&h.speed<.05)h.speed=0;h.x+=Math.sin(h.heading)*h.speed*dt;h.z+=Math.cos(h.heading)*h.speed*dt;
  return close&&off<.25?'near':'coming';
 }
 function choose(rider){
  let best=null;for(const h of horses){if(h.scale<.8)continue;const c={x:h.x,z:h.z,heading:h.heading,speed:0,scale:h.scale},others=[...horses.filter(o=>o!==h),...(rider.friends||[])];let least=9,t=0;while(t<45&&approach(c,rider,.12,others)!=='near'){t+=.12;least=Math.min(least,bodyGap(c,{scale:1,...rider}));for(const o of others)if(hyp(o.x-c.x,o.z-c.z)<4.5)least=Math.min(least,bodyGap(c,o));}
   const ok=t<45&&least>.16,score=(ok?100:0)+Math.min(least,.5)*10-t*.05-(h.i?1:0);if(!best||score>best.score)best={h,score,ok};}
  return best?.ok?best.h:null;
 }
 function meet(rider,dt){
  const friends=rider.friends||[];
  if(guest===null){guest=choose(rider)||false;if(guest){guest.mode='friend';guest.graze=0;}}
  return guest?approach(guest,rider,dt,[...horses.filter(o=>o!==guest),...friends]):'';
 }
 return {horses,step,arrived,meet,get guest(){return guest||null;},line,length:L,exit,slots,planned,seconds:end,get clock(){return clock;}};
}
