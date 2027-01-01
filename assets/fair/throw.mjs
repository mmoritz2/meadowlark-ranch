/* Two things that are thrown at the fair: a horseshoe at an iron stake, and a wooden ring at the necks of bottles. Metres and seconds.
   x is to the right of the thrower, z away from them, y up. The same hand always gives the same throw: nothing here is left to chance. */
const G=9.81,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v;
/** How far the arm has swung after t seconds of holding: up in 1.25 s, and back again for whoever waits too long. */
export const SWING=1.25;
export const strength=t=>{const p=(Math.max(0,t)/SWING)%2;return p<1?p:2-p;};
/** The hand is alive: it drifts a little while it waits. Radians. */
export const drift=t=>.010*Math.sin(t*1.31)+.006*Math.sin(t*2.17+1.1);

/* ---- horseshoes ---- */
export const SHOE={stake:6.4,iron:.20,hand:[.20,1.02,.35],loft:.72,lo:5.86,hi:7.76,arm:.069,inner:.050,mouth:.041,turn:1,slide:15};   // mouth: half of the gap between the heels
/** the sand round the stake, raked a little uneven: its height x to the right of the stake and y behind it */
export const sand=(x,y)=>{const r=hyp(x,y);return .030+.007*Math.sin(x*9+y*4)+.006*Math.sin(y*13-x*5)+.018*Math.exp(-((r-.24)**2)/.008)-.012*Math.exp(-r*r/.012);};
/** how high a shoe lies there: on the highest places under its rim, pressed in by half its iron */
export const rests=(x,z)=>{let h=0;for(let i=0;i<8;i++){const a=i*Math.PI/4;h=Math.max(h,sand(x+Math.sin(a)*.058,z-SHOE.stake+Math.cos(a)*.058));}return h+.003;};
export const shoeSpeed=s=>SHOE.lo+(SHOE.hi-SHOE.lo)*cl(s,0,1);
/** yaw: to the right is positive, s: 0..1. Gives back `step(dt)` and the state to draw: at, spin (round its own upright axis), tilt, done, points, what. */
export function throwShoe({yaw=0,s=.5}){
 const v=shoeSpeed(s),out=v*Math.cos(SHOE.loft),st={x:SHOE.hand[0],y:SHOE.hand[1],z:SHOE.hand[2],vx:out*Math.sin(yaw),vy:v*Math.sin(SHOE.loft),vz:out*Math.cos(yaw),spin:0,tilt:.5,t:0,down:0,done:false,points:0,what:'',hit:'',yaw};
 // the shoe leaves the hand so that it has made one whole turn where the stake stands; short or long throws come in a little askew
 const time=(SHOE.stake-SHOE.hand[2])/out;st.rate=(Math.PI*2*SHOE.turn)/time;
 const toStake=()=>[0-st.x,SHOE.stake-st.z];
 function end(what,points){st.done=true;st.what=what;st.points=points;}
 function judge(){const [dx,dz]=toStake(),d=hyp(dx,dz);if(st.ring)return end('ringer',3);if(st.lean&&d<.19)return end('leaner',2);return d<.30?end('close',1):end(st.z<SHOE.stake?'short':'long',0);}
 function touch(){ // the stake against the shoe, seen from above and in the shoe's own directions: +v is the open end
  const [dx,dz]=toStake(),c=Math.cos(st.spin),n=Math.sin(st.spin),u=dx*c-dz*n,v=dx*n+dz*c,d=hyp(u,v);
  if(st.ring){ // caught: the bow comes up against the iron and stays
   if(d>SHOE.inner-.008){const k=(d-(SHOE.inner-.008))/d;st.x+=dx*k;st.z+=dz*k;st.vx*=.2;st.vz*=.2;}return;}
  if(d>SHOE.arm+.012)return;
  if(d<SHOE.inner||(v>0&&Math.abs(u)<SHOE.mouth)){st.ring=true;st.hit='ring';st.rate*=.25;return;}
  // an arm of the shoe strikes the iron
  const sp=hyp(st.vx,st.vz);st.hit='clink';const nx=-dx/(d||1),nz=-dz/(d||1),vn=st.vx*nx+st.vz*nz;if(vn<0){st.vx-=1.28*vn*nx;st.vz-=1.28*vn*nz;}st.vx*=.45;st.vz*=.45;st.rate=(u>0?-1:1)*(2+sp);st.x-=dx/(d||1)*(SHOE.arm+.012-d);st.z-=dz/(d||1)*(SHOE.arm+.012-d);st.lean=true;}
 st.step=dt=>{st.hit='';for(let left=Math.min(dt,.1);left>1e-6&&!st.done;left-=.004){const h=Math.min(left,.004);st.t+=h;
   if(!st.down){st.vy-=G*h;st.x+=st.vx*h;st.y+=st.vy*h;st.z+=st.vz*h;st.spin+=st.rate*h;st.tilt=.5*Math.max(0,1-st.t/time);
    if(st.y<SHOE.iron&&Math.abs(st.z-SHOE.stake)<.35)touch();
    if(st.y<=.012){st.y=.012;if(st.vy<-1.9&&!st.hop){st.hop=1;st.vy*=-.16;st.vx*=.34;st.vz*=.25;st.rate*=.25;st.hit=st.hit||'thud';}else{st.down=st.t;st.vy=0;st.rate*=.2;}}}
   else{const sp=hyp(st.vx,st.vz),k=Math.max(0,sp-SHOE.slide*h)/(sp||1);st.vx*=k;st.vz*=k;st.x+=st.vx*h;st.z+=st.vz*h;st.spin+=st.rate*h;st.rate*=Math.exp(-7*h);touch();if(sp<.03||st.t-st.down>1.6)judge();}
   if(st.t>4)judge();}
  return st;};
 return st;}

/* ---- rings on bottles ---- */
export const TABLE={top:.74,near:2.05,gap:.205,rows:3,cols:4,body:.175,wide:.037,tall:.285};   // the first row, the step between rows and columns; how high the thick part of a bottle goes, how thick it is, how high the whole
export const RING={hand:[.16,1.22,.30],loft:.66,lo:3.45,hi:4.75,inner:.056,wood:.0075,neck:.0165};
/** The bottles, seen from the thrower: worth 1, 2 and 3 from front to back, and a slim golden one in the last row for 4. */
export const BOTTLES=Object.freeze(Array.from({length:TABLE.rows*TABLE.cols},(_,i)=>{const r=Math.floor(i/TABLE.cols),c=i%TABLE.cols,gold=r===2&&c===2;return Object.freeze({i,row:r,x:(c-(TABLE.cols-1)/2)*TABLE.gap+(r%2?.5:0)*TABLE.gap-.25*TABLE.gap,z:TABLE.near+r*TABLE.gap*.92,tall:TABLE.tall+(gold?.05:0),worth:gold?4:r+1,gold});}));
export const ringSpeed=s=>RING.lo+(RING.hi-RING.lo)*cl(s,0,1);
/** `taken`: how many rings already lie round each bottle (they lie one on the other). */
export function throwRing({yaw=0,s=.5,taken=[]}){
 const v=ringSpeed(s),out=v*Math.cos(RING.loft),st={x:RING.hand[0],y:RING.hand[1],z:RING.hand[2],vx:out*Math.sin(yaw),vy:v*Math.sin(RING.loft),vz:out*Math.cos(yaw),spin:0,tilt:.18,lean:0,t:0,done:false,points:0,what:'',hit:'',on:-1};
 const end=(what,points)=>{st.done=true;st.what=what;st.points=points;};let rest=0;
 st.step=dt=>{st.hit='';for(let left=Math.min(dt,.1);left>1e-6&&!st.done;left-=.003){const h=Math.min(left,.003);st.t+=h;st.spin+=(st.on<0?9:3)*h;
   if(st.on>=0){ // round a neck: it falls down the glass and rattles until it lies
    const b=BOTTLES[st.on],low=TABLE.top+.009+(taken[st.on]||0)*.0155;st.vy-=G*h;st.y+=st.vy*h;const dx=st.x-b.x,dz=st.z-b.z,d=hyp(dx,dz),most=RING.inner-(st.y>TABLE.top+TABLE.body?RING.neck:TABLE.wide)-.002;st.x+=st.vx*h;st.z+=st.vz*h;if(d>most){st.x=b.x+dx/d*most;st.z=b.z+dz/d*most;const vn=(st.vx*dx+st.vz*dz)/d;if(vn>0){st.vx-=1.5*vn*dx/d;st.vz-=1.5*vn*dz/d;if(vn>.12)st.hit='glass';}}
    if(st.y<low){st.y=low;if(st.vy<-.5)st.hit='glass';st.vy*=-.24;st.vx*=.6;st.vz*=.6;rest+=h;if(rest>.02&&Math.abs(st.vy)<.12)end('on',b.worth);}st.lean*=Math.exp(-5*h);st.tilt*=Math.exp(-9*h);if(st.t>5)end('on',b.worth);continue;}
   const py=st.y;st.vy-=G*h;st.x+=st.vx*h;st.y+=st.vy*h;st.z+=st.vz*h;
   for(const b of BOTTLES){const top=TABLE.top+b.tall,dx=st.x-b.x,dz=st.z-b.z,d=hyp(dx,dz);if(d>RING.inner+RING.wood*2+.05)continue;
    if(py>=top&&st.y<top&&d<RING.inner-RING.neck*.62){st.on=b.i;st.hit='catch';st.vx*=.3;st.vz*=.3;st.vy*=.6;break;}
    const wide=st.y<TABLE.top+TABLE.body?TABLE.wide:RING.neck,edge=RING.inner+RING.wood;if(st.y<top&&st.y>TABLE.top&&d<edge+wide&&d>1e-4){ // the wood knocks against the glass from outside
     const vn=(st.vx*dx+st.vz*dz)/d;st.x=b.x+dx/d*(edge+wide);st.z=b.z+dz/d*(edge+wide);if(vn<0){st.vx-=1.5*vn*dx/d;st.vz-=1.5*vn*dz/d;st.vx*=.7;st.vz*=.7;st.hit='glass';st.lean=.35;}}}
   if(st.on<0&&st.y<TABLE.top+.008&&Math.abs(st.x)<.62&&st.z>TABLE.near-.24&&st.z<TABLE.near+.66){st.y=TABLE.top+.008;if(st.vy<-.6)st.hit=st.hit||'wood';st.vy*=-.22;st.vx*=.62;st.vz*=.62;st.lean*=.5;rest+=h;if(hyp(st.vx,st.vz)<.05&&rest>.03)end('table',0);}
   if(st.y<.01){st.y=.01;end('ground',0);}if(st.t>5)end('table',0);}
  return st;};
 return st;}

/** The throw that is exactly right, for the keeper who shows it and for the tests. */
export function best(kind,i=0){const H=kind==='shoes'?SHOE:RING,x=kind==='shoes'?0:BOTTLES[i].x,z=kind==='shoes'?SHOE.stake-.10:BOTTLES[i].z,y=kind==='shoes'?.03:TABLE.top+BOTTLES[i].tall,dx=x-H.hand[0],dz=z-H.hand[2],d=hyp(dx,dz),c=Math.cos(H.loft),v=Math.sqrt(G*d*d/(2*c*c*(d*Math.tan(H.loft)+H.hand[1]-y)));return {yaw:Math.atan2(dx,dz),s:(v-H.lo)/(H.hi-H.lo)};}
