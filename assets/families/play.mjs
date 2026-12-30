/* Two foals that stand near each other do not stand for long: they look at each other, one runs off, the other is behind it, they
   change over, and in the end they come together nose to nose and rest. One game for two; it only says where each of them wants to
   go and how, the game's own horses do the running. No three.js, no game in here (tools/test-families.mjs). */
export const NEAR=15,RING=6.2,CHASE=5.2;
const hyp=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
/* pos: {x,z} of both; mid: where they play; free(x,z): may a horse be there */
export function begin(a,b,rnd=Math.random){return {a,b,step:'look',left:1.1+rnd()*.8,round:0,rounds:2+Math.floor(rnd()*2),turn:rnd()<.5?1:-1,ang:0,mid:{x:(a.pos.x+b.pos.x)/2,z:(a.pos.z+b.pos.z)/2}};}
/* One step. Answers {a:{x,z,speed,do},b:{…}} (do: '' run or walk there, 'stand', 'nuzzle', 'toss'), or null when the game is over. */
export function play(g,dt,{rnd=Math.random,free=()=>true}={}){
 g.left-=dt;const {a,b,mid}=g,gap=hyp(a.pos,b.pos),out={a:{x:a.pos.x,z:a.pos.z,speed:0,do:'stand',look:b.pos},b:{x:b.pos.x,z:b.pos.z,speed:0,do:'stand',look:a.pos}};
 if(gap>NEAR*2)return null;
 if(g.step==='look'){if(g.left<=0){g.step='run';g.left=5+rnd()*3;g.first=g.round%2?b:a;g.ang=Math.atan2(g.first.pos.x-mid.x,g.first.pos.z-mid.z);g.tossed=false;
   const o=g.first===a?b:a,to=t=>hyp({x:mid.x+Math.sin(g.ang+t*.95)*RING,z:mid.z+Math.cos(g.ang+t*.95)*RING},o.pos);g.turn=to(1)>=to(-1)?1:-1;}   // away from the other one, not through it
  else if(!g.tossed){g.tossed=true;out[g.round%2?'b':'a'].do='toss';}
  return out;}
 if(g.step==='run'){
  const f=g.first,c=f===a?b:a,F=f===a?out.a:out.b,C=f===a?out.b:out.a;
  /* the first one runs a ring that is never quite round, always a good step ahead of where it is */
  g.ang=Math.atan2(f.pos.x-mid.x,f.pos.z-mid.z);const at=g.ang+g.turn*.95,r=RING+Math.sin(g.left*1.7)*1.6;let x=mid.x+Math.sin(at)*r,z=mid.z+Math.cos(at)*r;
  if(!free(x,z)){const q=r*.45;x=mid.x+Math.sin(at)*q;z=mid.z+Math.cos(at)*q;if(!free(x,z)){g.turn=-g.turn;x=mid.x;z=mid.z;}}
  Object.assign(F,{x,z,speed:CHASE,do:'',look:null});
  /* the other one after it, and a little inside the ring, so that it nearly has it */
  const d=Math.max(.01,gap),want=1.9;Object.assign(C,{x:f.pos.x+(mid.x-f.pos.x)*.12-(f.pos.x-c.pos.x)/d*want*.4,z:f.pos.z+(mid.z-f.pos.z)*.12-(f.pos.z-c.pos.z)/d*want*.4,speed:d<1.35?CHASE*.3:d<want?CHASE*.72:CHASE*1.07,do:'',look:null});
  if(g.left<=0){g.round++;g.turn=-g.turn;g.step=g.round<g.rounds?'look':'meet';g.left=g.step==='look'?.9+rnd():9;}
  return out;}
 if(g.step==='meet'){                                             // nose to nose: two noses in front of two shoulders
  const d=Math.max(.01,gap),ux=(b.pos.x-a.pos.x)/d,uz=(b.pos.z-a.pos.z)/d,cx=(a.pos.x+b.pos.x)/2,cz=(a.pos.z+b.pos.z)/2,h=g.reach||.95;
  if(d<h*2+.22||g.left<=0){g.step='touch';g.left=3.2;g.first=null;return out;}
  Object.assign(out.a,{x:cx-ux*h,z:cz-uz*h,speed:1.1,do:''});Object.assign(out.b,{x:cx+ux*h,z:cz+uz*h,speed:1.1,do:''});return out;}
 if(g.step==='touch'){if(!g.touched){g.touched=true;out.a.do=out.b.do='nuzzle';}if(g.left<=0)return null;return out;}
 return null;}
/* Two bodies are never in one place: whoever comes too near is pushed aside, both by half. room: from the middle of one to the middle of the other */
export function apart(a,b,room=1.1){const x=b.pos.x-a.pos.x,z=b.pos.z-a.pos.z,d=Math.hypot(x,z);if(d>=room)return false;const k=(room-d)/2/(d||1),ux=d?x*k:k,uz=z*k;a.pos.x-=ux;a.pos.z-=uz;b.pos.x+=ux;b.pos.z+=uz;return true;}
/* Which two may play: near each other, awake, not in a game, the two that have waited longest. foals: [{pos,busy,until}] */
export function pair(foals,now){const free=foals.filter(f=>!f.busy&&(f.until||0)<=now);let best=null,most=1e9;for(let i=0;i<free.length;i++)for(let k=0;k<i;k++){const d=hyp(free[i].pos,free[k].pos);if(d<NEAR&&d<most){most=d;best=[free[k],free[i]];}}return best;}
