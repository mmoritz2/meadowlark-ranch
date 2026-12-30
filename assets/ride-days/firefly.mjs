/* The Firefly: who has the light, who may take it, and where the others ride. Only sums in here, no picture: the same rules
   can be played a thousand times by a test. A rider is {x,z,h,v,top,name,temper,me,held,glow}. The light is good to have. */
export const LONG=90,NEAR=2.75,SAFE=1.9,HEAVY=.94,RING=33;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** how the riders of the other ranches play: how quick against your horse, how far they look ahead, how much they keep to the middle */
export const PLAY={front:{quick:1.03,ahead:.25,mid:.10,turn:2.3},corner:{quick:.98,ahead:.95,mid:.18,turn:2.9},late:{quick:.97,ahead:.6,mid:.5,turn:2.6},even:{quick:.99,ahead:.5,mid:.28,turn:2.4}};
export const MODES={dusk:{lights:1,quick:.80,help:.16,name:'At dusk'},night:{lights:2,quick:.93,help:.09,name:'By night'}};
export function createFirefly({mode='dusk',riders,ring=RING,long=LONG,random=Math.random}){
 const M=MODES[mode]||MODES.dusk,all=riders.map((r,i)=>({held:0,glow:0,safe:0,runs:0,v:0,think:random(),aim:null,side:random()<.5?-1:1,...r,i})),lights=[];
 const S={t:0,left:long,on:false,over:false,lights,riders:all,jumps:0};
 /** the light begins with those who are farthest from you: you have to ride for it */
 function begin(){const far=all.filter(r=>!r.me).sort((a,b)=>dist(b,mine())-dist(a,mine()));for(let k=0;k<M.lights;k++){const r=far[k%far.length];lights.push({by:r.i,safe:SAFE,k});r.glow++;}S.on=true;}
 const mine=()=>all.find(r=>r.me)||all[0],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 /** the light goes over. Returns {from,to,k} */
 function pass(l,to){const a=all[l.by];a.glow--;l.by=to.i;l.safe=SAFE;to.glow++;to.runs++;S.jumps++;return {from:a,to,k:l.k};}
 /** time goes on and whoever is near enough takes the light: the nearest one, nobody with a light of their own */
 function step(dt){
  const out=[];if(!S.on||S.over)return out;dt=Math.min(dt,S.left);S.t+=dt;S.left-=dt;
  for(const l of lights){all[l.by].held+=dt;l.safe=Math.max(0,l.safe-dt);if(l.safe>0)continue;const a=all[l.by];let best=null,bd=NEAR;for(const r of all){if(r.glow||r===a)continue;const d=dist(a,r);if(d<bd){bd=d;best=r;}}if(best)out.push(pass(l,best));}
  if(S.left<=1e-6){S.left=0;S.over=true;}return out;
 }
 /** where rider r wants to go now, and how fast. `top` is how fast your own horse can go. Thought over a few times a second, like people do. */
 function think(r,dt,top){
  const P=PLAY[r.temper]||PLAY.even,me=mine(),behind=clamp((lead()-r.held)/12,0,1),quick=M.quick*P.quick*(1+M.help*.5*behind)*(r.glow?HEAVY:1);
  r.think-=dt;if(!r.aim||r.think<=0){r.think=.16+random()*.16;r.aim=r.glow?flee(r):hunt(r,P,me);}
  const d=Math.hypot(r.aim.x-r.x,r.aim.z-r.z),turn=Math.abs(wrap(Math.atan2(r.aim.x-r.x,r.aim.z-r.z)-r.h));
  return {x:r.aim.x,z:r.aim.z,v:top*quick*r.aim.k*clamp(1.12-turn*.34,.45,1)*(d<2?.6:1),turn:P.turn};
 }
 const lead=()=>Math.max(...all.map(r=>r.held));
 /** with the light: away from everybody, never into the lanterns; looks at sixteen ways to ride and takes the emptiest.
     Somebody who stands quietly frightens nobody: one can lie in wait. */
 function flee(r){
  let best=null,bs=-1e9;for(let i=0;i<16;i++){const a=r.h+(i-7.5)/8*Math.PI,far=11,x=r.x+Math.sin(a)*far,z=r.z+Math.cos(a)*far,out=Math.hypot(x,z);let s=-Math.abs(i-7.5)*.32-Math.max(0,out-ring*.78)*1.5;
   for(const o of all){if(o===r||o.glow)continue;const ox=o.x+Math.sin(o.h)*o.v*.6,oz=o.z+Math.cos(o.h)*o.v*.6,dx=ox-r.x,dz=oz-r.z,d=Math.hypot(dx,dz)||1,to=Math.cos(wrap(Math.atan2(dx,dz)-a));s-=(Math.max(0,to)*30/(d+2)+14/(Math.hypot(ox-x,oz-z)+3))*clamp(o.v/5,.12,1);}
   if(s>bs){bs=s;best={x,z,k:1};}}
  const o=Math.hypot(best.x,best.z);if(o>ring*.94){best.x*=ring*.94/o;best.z*=ring*.94/o;}return best;
 }
 /** without it: after the nearest light, a little ahead of where it is, and spread out so that they do not all ride in one bunch */
 function hunt(r,P){
  let l=null,ld=1e9;for(const q of lights){const o=all[q.by],d=dist(r,o)+(q.safe>0?4:0);if(d<ld){ld=d;l=o;}}if(!l)return {x:r.x*.5,z:r.z*.5,k:.4};
  const t=clamp(ld/9,0,1.7)*P.ahead*2,x=l.x+Math.sin(l.h)*l.v*t,z=l.z+Math.cos(l.h)*l.v*t,near=all.filter(o=>!o.glow&&o!==r&&dist(o,l)<ld).length,wide=ld>6?Math.min(9,near*3.4)*r.side:0,a=Math.atan2(x-r.x,z-r.z)+Math.PI/2;
  let gx=x+Math.sin(a)*wide,gz=z+Math.cos(a)*wide;const m=ld>12?P.mid:0;gx*=1-m;gz*=1-m;const o=Math.hypot(gx,gz);if(o>ring*.92){gx*=ring*.92/o;gz*=ring*.92/o;}
  return {x:gx,z:gz,k:near>2&&ld>9?.8:1};
 }
 /** the end: everybody by the time they had the light */
 const table=()=>[...all].sort((a,b)=>b.held-a.held||(a.me?-1:1)).map((r,i)=>({name:r.name,me:!!r.me,held:Math.round(r.held*10)/10,place:i+1}));
 return {S,begin,step,think,table,pass,mine,get lead(){return lead();}};
}
export const stamps=(place,mode)=>[8,6,5,4,3,3][clamp(place-1,0,5)]+(mode==='night'?2:0);
export const stars=place=>place===1?3:place<=3?2:1;
