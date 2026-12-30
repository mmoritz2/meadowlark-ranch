/* The horse or foal you take along runs AT YOUR SIDE, the way a foal runs at its mother's flank, in the
   picture and near enough for the walk of the foal's first steps to count. Before, its speed came from
   the distance alone: at a trot it hung thirteen metres behind, out of sight, and in a gallop it was lost.
   One step of one follower; no three.js and no game in here, so that a test can ride it (tools/test-side-by-side.mjs). */
/* Two or three at once: who runs on which side of you (1 or -1; the third further out, on the side of the first). The first two keep the sides they are on
   when you set off, so that nobody has to change over. list: the followers in their order; one alone chooses for itself (null). */
export function sides(list,lead){const [a,b]=list;if(!b)return a?[null]:[];
 const across=e=>(e.pos.x-lead.pos.x)*Math.cos(lead.heading)-(e.pos.z-lead.pos.z)*Math.sin(lead.heading);
 if(!a.flank?.on&&!b.flank?.on||!a.dir||a.dir!==-b.dir){a.dir=across(a)>=across(b)?1:-1;b.dir=-a.dir;}
 return list.map((e,i)=>i===1?b.dir:a.dir);}
export const PLACE={foal:{side:1.75,back:1.35},grown:{side:2.35,back:2.5},foot:{side:1.5,back:1.7},third:{side:4.4,back:.2},thirdFoot:{side:3.3,back:.6},airFoal:{side:4.9,back:-2.6,behind:6,wide:4.2},air:{side:7.6,back:-4,behind:9,wide:6.6},airThird:{side:12.5,back:-.5,behind:13,wide:8}};
const turn=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
const near=(a,b,m)=>a+Math.max(-m,Math.min(m,b-a));
/* a: the follower {pos,heading,wsp}; lead: you {pos,heading,speed}; o.place: one of PLACE; o.pet: a pet's {x,z}, whose
   side it leaves free; o.dir: the side that is left for it (1, -1), because another one already runs on yours; o.nth: how many
   come before it, in line at a gate; o.free(x,z): may a horse be there; o.hover: in the air it never stands still to rest. Moves a and answers true, or false: you stand, let it come up and rest. */
export function runAlong(a,lead,dt,o={}){
 /* what counts is how fast you really go: with your nose against a rock your speed says trot, but you stand */
 const w=a.led||(a.led={x:lead.pos.x,z:lead.pos.z,v:0}),f=a.flank;
 if(dt>0){const r=Math.hypot(lead.pos.x-w.x,lead.pos.z-w.z)/dt;w.v+=(Math.min(r,30)-w.v)*Math.min(1,dt*11);w.x=lead.pos.x;w.z=lead.pos.z;}
 const v=Math.min(Number(lead.speed)||0,w.v);
 if(!(dt>0)||!o.hover&&v<(f?.on?.25:.6)){if(f)f.on=false;return false;}
 const p=o.place||PLACE.foal,nth=o.nth||0,behind=p.behind?p.behind+nth*4:nth?5.6+nth*2.5:p.back+3.1,wide=p.wide||1.25,sn=Math.sin(lead.heading),cs=Math.cos(lead.heading),X=lead.pos.x,Z=lead.pos.z,across=(x,z)=>(x-X)*cs-(z-Z)*sn;
 let s=f;
 if(!s||!s.on){
  const lat=across(a.pos.x,a.pos.z),pet=o.pet?across(o.pet.x,o.pet.z):0;
  const mine=o.dir||(Math.abs(lat)>.5?Math.sign(lat):s?.dir||(pet?-Math.sign(pet):1));
  s=a.flank={on:true,dir:mine,side:Math.max(-p.side,Math.min(p.side,lat)),back:p.back,shut:0,v:a.rest>0?0:Math.max(0,a.wsp||0)};
 }
 /* you slid along a fence or a tree, and all at once it is on the wrong side of you: it knows where it is, and goes round behind you, not through */
 if(!o.hover){const lat=across(a.pos.x,a.pos.z),b=-(a.pos.x-X)*sn-(a.pos.z-Z)*cs;if(lat*s.side<0&&Math.abs(s.side)>.7&&Math.abs(lat)>.15&&b<3&&b>-2.5){s.side=lat;s.back=Math.max(-.6,b);}}
 /* a wall or a tree where it wants to run: the other side, and where both are shut (a gate, a bridge) in line behind you */
 const free=o.free||(()=>true),open=d=>free(X+cs*d*p.side-sn*p.back,Z-sn*d*p.side-cs*p.back)&&free(X+cs*d*p.side+sn*v*.45,Z-sn*d*p.side+cs*v*.45);
 s.shut=open(s.dir)?Math.max(0,s.shut-dt):.8;
 if(o.dir)s.dir=o.dir;let side=s.dir*p.side,back=p.back;
 if(s.shut>0){if(!o.dir&&open(-s.dir)&&Math.abs(s.side)<.7){s.dir=-s.dir;s.shut=0;side=s.dir*p.side;}else{side=0;back=behind;}}
 if(Math.abs(side-s.side)>1&&(side*s.side<=0||s.back>behind-1.35))back=behind;                        // the way to the other side leads round behind you, never through your horse
 s.side=near(s.side,side,dt*(2.2+v*.16));s.back=near(s.back,back,dt*(3+v*.2));
 const room=Math.min(p.side,wide);if(s.back<behind-1.35&&Math.abs(s.side)<room)s.side=(s.side<0||!s.side&&s.dir<0?-1:1)*room;
 const tx=X+cs*s.side-sn*s.back,tz=Z-sn*s.side-cs*s.back,ex=tx-a.pos.x,ez=tz-a.pos.z,e=Math.hypot(ex,ez);
 /* your own speed and direction, and on top of it what is missing to its place */
 const k=e?Math.min(v*.35+4.5,e*1.7)/e:0,vx=sn*v+ex*k,vz=cs*v+ez*k,want=Math.hypot(vx,vz);
 s.v=near(s.v,want,dt*(want>s.v?9+v*.4:14));
 const go=want>.05?s.v/want:0;
 a.pos.x+=vx*go*dt;a.pos.z+=vz*go*dt;a.wsp=s.v;
 if(want>.4)a.heading+=turn(a.heading,Math.atan2(vx,vz))*Math.min(1,dt*6.5);
 else if(o.hover)a.heading+=turn(a.heading,lead.heading)*Math.min(1,dt*2);
 a.rest=0;a.tx=tx;a.tz=tz;return true;
}
/* No body stands in another one: whoever is too near to you, or to one of those before it (others), is moved aside, quickly but never in a leap. */
export function giveRoom(a,lead,others,dt,room=1.25){
 let moved=false;const m=dt*(5.5+(Number(lead.speed)||0)*.5);
 for(const o of [...others,lead]){let x=a.pos.x-o.pos.x,z=a.pos.z-o.pos.z,d=Math.hypot(x,z);if(d>=room)continue;
  if(d<.12){const t=a.dir||a.flank?.dir||1;x=Math.cos(lead.heading)*t;z=-Math.sin(lead.heading)*t;d=Math.min(d,1);const q=Math.hypot(x,z);x/=q;z/=q;}else{x/=d;z/=d;}
  const k=Math.min(m,room-d);a.pos.x+=x*k;a.pos.z+=z*k;moved=true;}
 return moved;}
/* You stand, and two or three have come along: each waits on its own side, and whoever stands in another one's place steps aside. Answers where to walk,
   or null: stay. dir: its side, nth: its number, others: the ones before it. The way to the other side leads round behind you. */
export const WAIT=[{side:2.1,back:1.3},{side:2.1,back:1.3},{side:4.3,back:.7}];
export function waitAt(a,lead,dir,nth,others){
 const w=WAIT[nth]||WAIT[2],sn=Math.sin(lead.heading),cs=Math.cos(lead.heading),dx=a.pos.x-lead.pos.x,dz=a.pos.z-lead.pos.z,lat=dx*cs-dz*sn,back=-(dx*sn+dz*cs);
 const at=(side,b)=>({x:lead.pos.x+cs*side-sn*b,z:lead.pos.z-sn*side-cs*b}),own=at(dir*w.side,w.back),far=Math.hypot(own.x-a.pos.x,own.z-a.pos.z);
 const crowd=others.some(o=>Math.hypot(o.pos.x-a.pos.x,o.pos.z-a.pos.z)<1.7);
 if(a.coming?far<.55:Math.hypot(dx,dz)<(nth===2?5.6:3.6)&&!crowd){a.coming=false;return null;}
 a.coming=true;
 if(lat*dir<-.3&&back<4.4)return back<2.9?at(-dir*Math.max(1.9,Math.min(4,Math.abs(lat))),3.9):at(dir*1.2,4);
 return own;
}
/* With wings of its own it flies when you fly: up with you, along with you, and down again when you land. land(x,z): how
   high the ground is; lead.y: how high you are over yours. a.sky is its height, null with its feet on the ground, a.air
   how much of that is air; a.lift its climb in m/s. Answers a.air. */
export function flyAlong(a,lead,dt,land,up,dy=-.35){
 const g=land(a.pos.x,a.pos.z);
 if(a.sky==null){if(!up||!(lead.y>.6))return a.air=0;a.sky=g;a.lift=0;}
 const want=up?Math.max(g+Math.min(lead.y,2.2),land(lead.pos.x,lead.pos.z)+lead.y+dy*Math.min(1,lead.y/4)):g,h=a.sky-g;
 let v=Math.max(-7,Math.min(9,(want-a.sky)*1.7));if(v<0&&want-g<1)v=Math.max(v,-.7-h*.9);   // slowly over the last metres, its legs reach for the ground
 a.lift=near(a.lift||0,v,dt*15);a.sky=Math.max(g,a.sky+a.lift*dt);
 if(!up&&a.sky-g<.04){a.sky=null;a.lift=0;return a.air=0;}
 return a.air=a.sky-g;
}
