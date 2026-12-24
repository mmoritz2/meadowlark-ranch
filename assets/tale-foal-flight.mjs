/* How the little one goes through the air. Numbers only: no drawing, no three.js, no window, so node can test it.
 *
 * A path is a row of points [{x,y,z,t?}]. She leans into every bend, works her wings when she climbs, lets them
 * stand when she sinks, and before the ground she sits up on her wings, touches down short of the last point and
 * runs the rest. The same body model flies free when somebody steers her (createFoalSteering). */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const turnTo=(from,to)=>{let d=(to-from)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d;};
/* Weight: how fast she can gather and lose speed, how hard she may bend, how long the run after the touch is. */
export const FOAL_AIR=Object.freeze({gravity:9.8,accel:4.2,brake:3.4,side:6.2,bankMax:.72,pitchMax:.62,touchSpeed:3.1,run:2.2,flareM:4.4,sink:.42,slow:2.6});

// A smooth line through the points. Uneven spacing is no trouble (centripetal), and it never swings far outside.
function curve(P){
 const n=P.length,at=i=>i<0?{x:2*P[0].x-P[1].x,y:P[0].y,z:2*P[0].z-P[1].z}:i>=n?{x:2*P[n-1].x-P[n-2].x,y:P[n-1].y,z:2*P[n-1].z-P[n-2].z}:P[i],knot=(a,b)=>Math.max(1e-3,Math.sqrt(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)));
 return (i,u,first)=>{
  const a=i===0&&first?first:at(i-1),b=at(i),c=at(i+1),d=at(i+2),t1=knot(a,b),t2=t1+knot(b,c),t3=t2+knot(c,d),t=mix(t1,t2,u),out={};
  for(const k of ['x','y','z']){
   const A1=(t1-t)/t1*a[k]+t/t1*b[k],A2=(t2-t)/(t2-t1)*b[k]+(t-t1)/(t2-t1)*c[k],A3=(t3-t)/(t3-t2)*c[k]+(t-t2)/(t3-t2)*d[k];
   const B1=(t2-t)/t2*A1+t/t2*A2,B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;out[k]=(t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2;
  }
  return out;};
}
/** The whole way, worked out before she leaves the ground: every STEP metres a place, a height and a speed. */
export function planFoalFlight({path,speed=8,heading=null,startSpeed=null,ground=null,size=1}={}){
 const STEP=.12,A=FOAL_AIR,P=(path||[]).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)).map((p,i,a)=>{if(Number.isFinite(p.y))return p;const g=ground?.(p.x,p.z);return {...p,y:(Number.isFinite(g)?g:0)+(p.end==='land'||!i?0:3)};}).filter((p,i,a)=>!i||Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y,p.z-a[i-1].z)>.05).map(p=>({...p}));
 if(P.length<2)return null;
 const last=P.at(-1),land=(path.at(-1)||last).end==='land';if(land&&ground){const g=ground(last.x,last.z);if(Number.isFinite(g))last.y=g;}
 const d01=Math.hypot(P[1].x-P[0].x,P[1].z-P[0].z),first=Number.isFinite(heading)?{x:P[0].x-Math.sin(heading)*d01*.7,y:P[0].y,z:P[0].z-Math.cos(heading)*d01*.7}:null,line=curve(P);
 // fine points, then the same line in even steps
 const fine=[],mark=[0];for(let i=0;i<P.length-1;i++){const L=Math.hypot(P[i+1].x-P[i].x,P[i+1].y-P[i].y,P[i+1].z-P[i].z),k=Math.max(8,Math.ceil(L/.06));for(let j=i?1:0;j<=k;j++)fine.push(line(i,j/k,first));mark.push(fine.length-1);}
 const len=[0];for(let i=1;i<fine.length;i++)len.push(len[i-1]+Math.hypot(fine[i].x-fine[i-1].x,fine[i].y-fine[i-1].y,fine[i].z-fine[i-1].z));
 const total=len.at(-1),N=Math.max(4,Math.round(total/STEP)),step=total/N,X=new Float64Array(N+1),Y=new Float64Array(N+1),Z=new Float64Array(N+1),V=new Float64Array(N+1).fill(speed);
 for(let i=0,j=0;i<=N;i++){const s=Math.min(total,i*step);while(j<len.length-2&&len[j+1]<s)j++;const u=(s-len[j])/Math.max(1e-9,len[j+1]-len[j]);X[i]=mix(fine[j].x,fine[j+1].x,u);Y[i]=mix(fine[j].y,fine[j+1].y,u);Z[i]=mix(fine[j].z,fine[j+1].z,u);}
 // Sharp points in the path are rounded a little, ends stay where they are.
 for(let pass=0;pass<44;pass++)for(const a of [X,Y,Z]){let before=a[0];for(let i=1;i<N;i++){const now=a[i];a[i]=(before+2*now+a[i+1])/4;before=now;}}
 const runs=land?Math.min(A.run*(.55+.45*size),total*.25):0,touch=total-runs;
 if(land){
  /* The last metres: over the ground she holds herself off, lower and lower, and touches softly. */
  const floor=i=>ground?ground(X[i],Z[i]):last.y;let F=Math.min(A.flareM*(.6+.4*size)*Math.max(.7,speed/8),touch*.55);
  // Still high up, she begins earlier: never steeper than a good glide.
  for(let k=0;k<40&&F<touch*.9;k++){const i=Math.max(0,Math.floor((touch-F)/step));if(Y[i]-floor(i)<=F*.42)break;F=Math.min(touch*.9,F*1.12);}
  const from=Math.max(0,Math.floor((touch-F)/step)),y0=Y[from],g0=floor(from),h0=y0-g0,slope0=from>0?(Y[from]-floor(from)-Y[from-1]+floor(from-1))/step:0;
  for(let i=from;i<=N;i++){const s=(i*step-(touch-F))/F,g=floor(i);if(s>=1){Y[i]=g;continue;}
   const t=clamp(s),h=(2*t*t*t-3*t*t+1)*h0+(t*t*t-2*t*t+t)*slope0*F+(t*t*t-t*t)*-.05*F;Y[i]=g+Math.max(0,h);}
 }
 // How long each little step has become after all that; her speed is measured along the real way.
 const R=new Float64Array(N+1).fill(1);for(let i=1;i<=N;i++)R[i]=Math.max(.2,Math.hypot(X[i]-X[i-1],Y[i]-Y[i-1],Z[i]-Z[i-1])/step);R[0]=R[1];
 // how fast: what was asked for, less in tight bends, and she cannot gain or lose it all at once
 const heads=new Float64Array(N+1);for(let i=0;i<=N;i++){const a=Math.max(0,i-1),b=Math.min(N,i+1);heads[i]=Math.atan2(X[b]-X[a],Z[b]-Z[a]);if(i)heads[i]=heads[i-1]+turnTo(heads[i-1],heads[i]);}
 let timed=0;for(let i=1;i<P.length;i++){if(!(Number.isFinite(P[i].t)&&Number.isFinite(P[i-1].t)&&P[i].t>P[i-1].t))continue;const a=len[mark[i-1]],b=len[mark[i]],v=clamp((b-a)/(P[i].t-P[i-1].t),1.2,16);for(let k=Math.floor(a/step);k<=Math.min(N,b/step);k++)V[k]=v;timed++;}
 const W=5;for(let i=0;i<=N;i++){const a=Math.max(0,i-W),b=Math.min(N,i+W),k=Math.abs(heads[b]-heads[a])/Math.max(1e-6,(b-a)*step);V[i]=Math.min(V[i],Math.max(A.slow,Math.sqrt(A.side/Math.max(1e-4,k))));}
 V[0]=Math.min(V[0],Math.max(1.8,Number.isFinite(startSpeed)?startSpeed:1.8));
 if(land){const at=Math.round(touch/step);for(let i=at;i<=N;i++)V[i]=Math.min(V[i],Math.max(.35,A.touchSpeed*Math.sqrt(clamp((N-i)/Math.max(1,N-at)))));}
 for(let i=1;i<=N;i++)V[i]=Math.min(V[i],Math.sqrt(V[i-1]**2+2*A.accel*step));
 for(let i=N-1;i>=0;i--)V[i]=Math.min(V[i],Math.sqrt(V[i+1]**2+2*A.brake*step));
 let seconds=0;for(let i=1;i<=N;i++)seconds+=step*R[i]/Math.max(.3,(V[i]+V[i-1])/2);
 return {step,count:N,total,touch,land,X,Y,Z,V,R,heads,seconds,timed,end:{x:X[N],y:Y[N],z:Z[N]}};
}
// A soft follower: it never jumps and never overshoots.
function follower(value=0,rate=6){let v=value,s=0;return {get value(){return v;},set(x){v=x;s=0;},to(x,dt,r=rate){const e=v-x,q=(s+r*e)*dt,k=Math.exp(-r*dt);s=(s-r*q)*k;v=x+(e+q)*k;return v;}};}
function body({heading,pitch=0,bank=0,speed=0,seed=3,size=1}){
 const F={bank:follower(bank,4.6),pitch:follower(pitch,4.8),work:follower(.8,3.2),flare:follower(0,5),glide:follower(0,2.4)};let clock=seed*7.3,last=heading,turn=0,strokes=4,rest=0,oldSpeed=speed;
 const out={x:0,y:0,z:0,heading,pitch,bank,speed,climb:0,work:1,glide:0,flare:0,legs:0,phase:'air',landing:false};
 return {out,move(dt,{heading:h,speed:v,climb,flare=0,ground=99,beat='auto',legs='tuck'}){
  clock+=dt;const rate=dt>0?turnTo(last,h)/dt:0;last=h;turn+=(rate-turn)*(1-Math.exp(-6*dt));const gain=dt>0?(v-oldSpeed)/dt:0;oldSpeed=v;
  // She holds herself with small corrections, more of them when she is slow and small.
  const shaky=(1.5-.5*size)*(.6+.8*clamp(1-v/7))*(1-.6*flare),wobble=(Math.sin(clock*1.9+seed)+.6*Math.sin(clock*3.37+seed*2))*.019*shaky;
  const lean=clamp(Math.atan2(v*turn,FOAL_AIR.gravity)*.92,-FOAL_AIR.bankMax,FOAL_AIR.bankMax)*clamp(ground/1.1);
  out.bank=F.bank.to(-lean+wobble,dt);
  const nose=clamp(Math.atan2(climb,Math.max(1.5,v))*.72,-FOAL_AIR.pitchMax,FOAL_AIR.pitchMax);
  out.pitch=F.pitch.to(mix(nose,.34,smooth(flare))+Math.sin(clock*1.37+seed)*.010*shaky,dt);
  // work: strokes for height and speed, long rests between them on the level, none on the way down
  let want=clamp(.18+Math.max(0,climb)*.30+Math.max(0,gain)*.12+(v<3.2?.45:0)+flare*.55);
  if(climb<-.45&&flare<.15)want=0;else if(climb<.35&&gain<.6&&v>3.2&&flare<.1){strokes-=dt;if(strokes<=0){rest=1.6+1.3*(.5+.5*Math.sin(clock*2.7));strokes=1.6+1.2*(.5+.5*Math.sin(clock*1.3+seed));}if(rest>0){rest-=dt;want=0;}else want=Math.max(want,.5);}
  if(beat==='glide'||beat===0)want=flare*.5;else if(beat==='flap'||beat===1)want=Math.max(.6,want);else if(Number.isFinite(beat))want=clamp(beat);
  out.work=F.work.to(want,dt);out.glide=F.glide.to(want<.08?1:0,dt);out.flare=F.flare.to(flare,dt);
  out.heading=h;out.speed=v;out.climb=climb;out.legs=legs==='tuck'?clamp(ground/1.4)*(1-smooth(flare*1.3)):legs==='hang'?.15:Number(legs)||0;out.turn=turn;return out;}};
}
/** Along a path. step(dt) gives where she is and how she lies in the air; done is true when she has come to the end. */
export function createFoalFlight({path,speed=8,heading=0,startSpeed=null,ground=null,beat='auto',legs='tuck',seed=3,size=1}={}){
 const plan=planFoalFlight({path,speed,heading,startSpeed,ground,size});if(!plan)return null;
 let s=0,v=plan.V[0],done=false,face=heading;const B=body({heading,speed:v,seed,size}),{X,Y,Z,V,step,count,total,touch}=plan;
 const read=(a,x)=>{const i=clamp(x/step,0,count),k=Math.min(count-1,Math.floor(i));return mix(a[k],a[k+1],i-k);};
 const off=follower(turnTo(heading,plan.heads[0]),3.2);
 return {plan,get done(){return done;},get progress(){return s/total;},
  step(dt){
   dt=clamp(Number(dt)||0,0,.1);let left=dt,y0=read(Y,s);
   while(left>1e-6&&!done){const h=Math.min(left,1/120);left-=h;v=read(V,s);s+=Math.max(.3,v)*h/plan.R[Math.min(count,Math.ceil(s/step+1e-6))];if(s>=total-1e-4){s=total;done=true;}}
   const y=read(Y,s),climb=dt>0?(y-y0)/dt:0;face=read(plan.heads,s)-off.to(0,dt);
   const near=plan.land?touch-s:99,flare=plan.land&&s<touch?smooth(1-near/(FOAL_AIR.flareM*(.55+.45*size))):0,o=B.move(dt,{heading:face,speed:done?0:v,climb,flare,ground:ground?Math.max(0,y-ground(read(X,s),read(Z,s))):y-plan.end.y+(plan.land?0:9),beat,legs});
   o.x=read(X,s);o.y=y;o.z=read(Z,s);o.phase=done?'end':plan.land&&s>=touch?'run':flare>.05?'flare':'air';o.landing=flare>.05;
   if(o.phase==='run'||o.phase==='end'&&plan.land){o.legs=0;}
   return o;}};
}
/** Free, by hand: turn and lift from -1 to 1. She keeps clear of the ground herself. */
export function createFoalSteering({x=0,y=0,z=0,heading=0,speed=6,ground=null,seed=3,size=1,top=9,floor=1.6,ceiling=60}={}){
 const B=body({heading,speed,seed,size}),turn=follower(0,3.2),lift=follower(0,2.6),pace=follower(speed,1.4);let h=heading;
 return {step(dt,{turn:t=0,lift:l=0,beat='auto',legs='tuck'}={}){
  dt=clamp(Number(dt)||0,0,.1);const g=ground?ground(x,z):0,r=turn.to(clamp(Number(t)||0,-1,1),dt);let up=lift.to(clamp(Number(l)||0,-1,1),dt);
  const v=pace.to(clamp(top*.72-up*top*.20,3.4,top),dt);let climb=up*(up>0?2.4:3.6);const room=y-g-floor;if(climb<room*-1.6)climb=-room*1.6;if(y-g>ceiling)climb=Math.min(climb,0);
  h+=r*.95*dt;const flat=Math.sqrt(Math.max(.5,v*v-climb*climb));x+=Math.sin(h)*flat*dt;z+=Math.cos(h)*flat*dt;y+=climb*dt;
  const o=B.move(dt,{heading:h,speed:v,climb,ground:y-g,beat,legs});o.x=x;o.y=y;o.z=z;o.phase='air';o.landing=false;return o;},
  get state(){return {x,y,z,heading:h,speed:pace.value};}};
}
