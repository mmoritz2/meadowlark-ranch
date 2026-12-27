/* Where her feet stand while she moves along her horse: each sole stays where it is until her body has gone too far from
   it, then that foot is lifted, carried over and put down again; never both at once. Metres, in the world; no pictures. */
export const STEP={wide:.115,far:.135,tidy:.035,time:.40,lift:.046,ankle:.095};
const ez=k=>k*k*(3-2*k);
/** ground(x,z) → height */
export function createSteps(ground){
 const foot=()=>({x:0,y:0,z:0,up:0,from:null,to:null,t:1}),feet={l:foot(),r:foot()};let still=0,started=false;
 const rest=(s,b,o)=>{const d=(s==='l'?-1:1)*STEP.wide;o.x=b.x+b.rx*d+b.fx*.02;o.z=b.z+b.rz*d+b.fz*.02;return o;},want={x:0,z:0};
 return {feet,
  /** she stands here now, with her feet where they are: x,z of each ankle */
  begin(l,r){for(const [f,p]of [[feet.l,l],[feet.r,r]]){f.x=p.x;f.z=p.z;f.y=ground(p.x,p.z)+STEP.ankle;f.up=0;f.t=1;}started=true;still=0;},
  get started(){return started;},end(){started=false;},
  /** b: where her body is {x,z}, ahead {fx,fz}, to her right {rx,rz}, and how fast it goes {vx,vz}. Returns which foot is in the air. */
  tick(dt,b){
   let air=null;
   for(const s of ['l','r']){const f=feet[s];if(f.t>=1)continue;air=s;f.t=Math.min(1,f.t+dt/STEP.time);const k=ez(f.t);
    rest(s,b,want);f.to.x+=(want.x+b.vx*.10-f.to.x)*Math.min(1,dt*8)*(1-f.t);f.to.z+=(want.z+b.vz*.10-f.to.z)*Math.min(1,dt*8)*(1-f.t);   // while it is in the air it still follows her
    f.x=f.from.x+(f.to.x-f.from.x)*k;f.z=f.from.z+(f.to.z-f.from.z)*k;{const h=Math.sin(Math.PI*f.t);f.up=STEP.lift*h*h;}f.y=ground(f.x,f.z)+STEP.ankle+f.up;if(f.t>=1)f.up=0;}
   const go=Math.hypot(b.vx,b.vz);still=go<.03?still+dt:0;
   if(!air){let best=null,most=still>.35?STEP.tidy:STEP.far;for(const s of ['l','r']){rest(s,b,want);const d=Math.hypot(feet[s].x-want.x,feet[s].z-want.z);if(d>most){most=d;best=s;}}
    if(best){const f=feet[best];rest(best,b,want);f.from={x:f.x,z:f.z};f.to={x:want.x+b.vx*.16,z:want.z+b.vz*.16};f.t=1e-4;air=best;}}
   return air;}};
}
