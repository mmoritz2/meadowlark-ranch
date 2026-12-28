/* The horse or foal you take along runs AT YOUR SIDE, the way a foal runs at its mother's flank, in the
   picture and near enough for the walk of the foal's first steps to count. Before, its speed came from
   the distance alone: at a trot it hung thirteen metres behind, out of sight, and in a gallop it was lost.
   One step of one follower; no three.js and no game in here, so that a test can ride it (tools/test-side-by-side.mjs). */
export const PLACE={foal:{side:1.75,back:1.35},grown:{side:2.35,back:2.5},foot:{side:1.5,back:1.7}};
const turn=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
const near=(a,b,m)=>a+Math.max(-m,Math.min(m,b-a));
/* a: the follower {pos,heading,wsp}; lead: you {pos,heading,speed}; o.place: one of PLACE; o.pet: a pet's {x,z}, whose
   side it leaves free; o.free(x,z): may a horse be there. Moves a and answers true, or false: you stand, let it come up and rest. */
export function runAlong(a,lead,dt,o={}){
 /* what counts is how fast you really go: with your nose against a rock your speed says trot, but you stand */
 const w=a.led||(a.led={x:lead.pos.x,z:lead.pos.z,v:0}),f=a.flank;
 if(dt>0){const r=Math.hypot(lead.pos.x-w.x,lead.pos.z-w.z)/dt;w.v+=(Math.min(r,30)-w.v)*Math.min(1,dt*11);w.x=lead.pos.x;w.z=lead.pos.z;}
 const v=Math.min(Number(lead.speed)||0,w.v);
 if(!(dt>0)||v<(f?.on?.25:.6)){if(f)f.on=false;return false;}
 const p=o.place||PLACE.foal,sn=Math.sin(lead.heading),cs=Math.cos(lead.heading),X=lead.pos.x,Z=lead.pos.z,across=(x,z)=>(x-X)*cs-(z-Z)*sn;
 let s=f;
 if(!s||!s.on){
  const lat=across(a.pos.x,a.pos.z),pet=o.pet?across(o.pet.x,o.pet.z):0;
  const mine=Math.abs(lat)>.5?Math.sign(lat):s?.dir||(pet?-Math.sign(pet):1);
  s=a.flank={on:true,dir:mine,side:Math.max(-p.side,Math.min(p.side,lat)),back:p.back,shut:0,v:a.rest>0?0:Math.max(0,a.wsp||0)};
 }
 /* a wall or a tree where it wants to run: the other side, and where both are shut (a gate, a bridge) in line behind you */
 const free=o.free||(()=>true),open=d=>free(X+cs*d*p.side-sn*p.back,Z-sn*d*p.side-cs*p.back)&&free(X+cs*d*p.side+sn*v*.45,Z-sn*d*p.side+cs*v*.45);
 s.shut=open(s.dir)?Math.max(0,s.shut-dt):.8;
 let side=s.dir*p.side,back=p.back;
 if(s.shut>0){if(open(-s.dir)&&Math.abs(s.side)<.7){s.dir=-s.dir;s.shut=0;side=s.dir*p.side;}else{side=0;back=p.back+3.1;}}
 if(Math.abs(side-s.side)>1)back=p.back+3.1;                        // the way to the other side leads round behind you, never through your horse
 s.side=near(s.side,side,dt*(2.2+v*.16));s.back=near(s.back,back,dt*(3+v*.2));
 const room=Math.min(p.side,1.25);if(s.back<3.1&&Math.abs(s.side)<room)s.side=(s.side<0||!s.side&&s.dir<0?-1:1)*room;
 const tx=X+cs*s.side-sn*s.back,tz=Z-sn*s.side-cs*s.back,ex=tx-a.pos.x,ez=tz-a.pos.z,e=Math.hypot(ex,ez);
 /* your own speed and direction, and on top of it what is missing to its place */
 const k=e?Math.min(v*.35+4.5,e*1.7)/e:0,vx=sn*v+ex*k,vz=cs*v+ez*k,want=Math.hypot(vx,vz);
 s.v=near(s.v,want,dt*(want>s.v?9+v*.4:14));
 const go=want>.05?s.v/want:0;
 a.pos.x+=vx*go*dt;a.pos.z+=vz*go*dt;a.wsp=s.v;
 if(want>.4)a.heading+=turn(a.heading,Math.atan2(vx,vz))*Math.min(1,dt*6.5);
 a.rest=0;a.tx=tx;a.tz=tz;return true;
}
