/* The Mill Run: the rules of things that swing, turn, roll and splash across a track. No drawing and no game in here.
 *
 * Every thing stands at its own place on the track and is described in its own frame: z runs the way one rides, x to the left,
 * y up, metres and seconds. The horse is a row of points as long as she is, so that a sack can still catch her behind. */
export const RIBBONS=3,AGAIN=1.5,          // three on the saddle; after a bump nothing can take another for this long (s)
 HALF=.36,BODY=[1.25,.7,.1,-.5,-1.1],      // half the width of a horse, and the points along it (nose to tail)
 LANE=2.35,TALL=2.5;                       // from the middle of the track to the rope; the rider's hat above the ground
const TAU=2*Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mod=(a,n)=>((a%n)+n)%n;
export const SACK={r:.31,y:1.34,tall:.44,beam:4.15,at:1.14,swing:1.02},ARM={long:2.12,r:.095,y:1.10},
 SAIL={x:2.62,y:3.18,long:2.86,from:.55,wide:.30,n:4},SAIL_BALES=[-2.15,-1.05],
 BARREL={r:.33,half:.40,flat:2.7,v:3.3,brake:3.0,up:.62},SPLASH={half:.62,y:3.35},HOP={h:.44,half:.24},ALLEY={long:9.6,half:1.24,bend:.98};
const ramp=BARREL.v/BARREL.brake,cross=2*BARREL.flat/BARREL.v;
/** where the moving parts of a thing are at the moment t */
export const MOVES={
 /* two sacks on long ropes: they swing apart (go through the middle) and together (go round them) */
 sacks:(t,o)=>{const s=sin(t*1.5+(o.phase||0));return {x:[SACK.at+SACK.swing*s,-SACK.at-SACK.swing*s],s};},
 /* a turning gate with two long padded arms: on one side they run with you, on the other against you */
 arms:(t,o)=>({a:mod(t*.98*(o.turn||1)+(o.phase||0),TAU)}),
 /* the sails of a little mill sweep across half of the track; the other half is full of bales */
 sail:(t,o)=>({a:mod(-t*.66+(o.phase||0),TAU)}),
 /* a barrel rolls to and fro between two ramps */
 barrel:(t,o)=>{const H=cross+2*ramp,u=mod(t+(o.phase||0)*H,2*H),d=u<H?1:-1,w=u%H;let x;if(w<cross)x=-BARREL.flat+BARREL.v*w;else{const k=w-cross;x=BARREL.flat+BARREL.v*k-BARREL.brake*k*k/2;}x*=d;return {x,roll:-x/BARREL.r,y:rise(x)};},
 /* buckets on a beam tip over */
 splash:(t,o)=>{const T=3.0,u=mod(t+(o.phase||0)*T,T);return {on:u<1.05,tip:u<.95?1:u<1.35?1-(u-.95)/.4:u>T-.55?Math.max(0,(u-T+.55)/.55)**2:0,u:u/T,near:u>T-.9};},
};
/** the ramps at both ends of the barrel's way: its height at x */
export const rise=x=>{const k=clamp((abs(x)-BARREL.flat)/(BARREL.v*BARREL.v/2/BARREL.brake),0,1.2);return BARREL.up*k*k;};
/** the middle of the crooked alley at z (0 is where it begins): to one side, across, to the other side */
export const line=(o,z)=>{const s=(o.bend||1)*ALLEY.bend,k=clamp((z-ALLEY.long*.32)/(ALLEY.long*.36),0,1);return s-2*s*k*k*(3-2*k);};
const seg=(px,pz,bx,bz)=>{const l=bx*bx+bz*bz||1e-9,k=clamp((px*bx+pz*bz)/l,0,1);return Math.hypot(px-bx*k,pz-bz*k);};
/** does the thing touch the horse whose middle is at x,z with the feet y above the ground? */
const TOUCH={
 sacks:(m,x,z)=>BODY.some(b=>m.x.some(s=>Math.hypot(x-s,z+b)<HALF+SACK.r-.06)),
 arms:(m,x,z)=>BODY.some(b=>[0,Math.PI].some(k=>seg(x,z+b,cos(m.a+k)*ARM.long,sin(m.a+k)*ARM.long)<HALF+ARM.r-.05)),
 sail:(m,x,z,y)=>BODY.some(b=>abs(z+b)<.20)&&(x-HALF<SAIL_BALES[1]-.05||Array.from({length:SAIL.n},(_,i)=>m.a+i*TAU/SAIL.n).some(a=>{for(let r=SAIL.from;r<=SAIL.long;r+=.15){const sx=SAIL.x+cos(a)*r,sy=SAIL.y+sin(a)*r;if(abs(sx-x)<HALF+.04&&sy<y+TALL&&sy>y)return true;}return false;})),
 barrel:(m,x,z,y)=>y<BARREL.r*1.3&&(y>.2?[.4,0,-.4]:BODY).some(b=>abs(z+b)<BARREL.r+.02)&&abs(m.x-x)<HALF+BARREL.half-.06,
 splash:(m,x,z)=>m.on&&BODY.slice(0,4).some(b=>abs(z+b)<SPLASH.half-.25),
 hop:(m,x,z,y)=>y<HOP.h*.6&&[BODY[1],BODY[3]].some(b=>abs(z+b)<HOP.half-.06),
 alley:(m,x,z,y,o)=>[BODY[1],BODY[3]].some(b=>z+b>.25&&z+b<ALLEY.long-.25&&abs(x-line(o,z+b))>ALLEY.half-HALF+.06),
};
/* (the track runs to and fro: from the next row a thing is far to the side, and only what stands on this row counts) */
export const touches=(o,t,{x,z,y=0})=>abs(x)<5&&!!TOUCH[o.kind]?.(MOVES[o.kind]?.(t*(o.pace||1),o),x,z,y,o);
/** the ribbons of one ride: bump() takes one (true), or finds none left (null), or is too soon (false); find() brings one back, once */
export function createRibbons(){let n=RIBBONS,calm=0,lost=0,found=false;return {get n(){return n;},get lost(){return lost;},get found(){return found;},get calm(){return calm>0;},tick(dt){calm=Math.max(0,calm-dt);},
 bump(){if(calm>0)return false;calm=AGAIN;lost++;if(n>0){n--;return true;}return null;},find(){if(found||n>=RIBBONS)return false;found=true;n++;return true;}};}
export const stars=n=>n>=3?3:n>=1?2:1;
/** stamps for the long row: a ride home is worth four, every ribbon two more, all three one on top */
export const stamps=n=>4+2*n+(n>=3?1:0);
export const KINDS=['sacks','arms','sail','barrel','splash','alley','hop'];
/** the order of one ride: every thing once, never the same order twice in a row, something gentle first */
export function order(random=Math.random,last=''){for(let k=0;;k++){const a=[...KINDS];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}if(k>40||a[0]!=='arms'&&a[0]!=='sail'&&a.join()!==last)return a;}}
