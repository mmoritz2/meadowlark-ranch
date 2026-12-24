/* Where her hooves stand. A hoof that has been put down stays on its spot in the world until it is lifted again, at
 * every pace, in every bend and when she only turns to look: so nothing slides. The clips of the good horses give the
 * rhythm and the way the joints move; this says where each hoof is to be. Numbers only, no drawing. */
export const PACES=Object.freeze({
 walk:Object.freeze({top:1.62,rate:1.02,at:1.2,power:.45,duty:.64,lift:[.055,.050],offsets:{HL:0,FL:.25,HR:.5,FR:.75}}),
 trot:Object.freeze({top:3.5,rate:1.62,at:2.4,power:.36,duty:.44,lift:[.115,.085],offsets:{FL:0,HR:0,FR:.5,HL:.5}}),
 canter:Object.freeze({top:5.6,rate:1.80,at:4.2,power:.26,duty:.34,lift:[.150,.110],offsets:{HR:0,HL:.24,FR:.24,FL:.48}}),
 gallop:Object.freeze({top:99,rate:2.15,at:6.6,power:.30,duty:.26,lift:[.190,.120],offsets:{HR:0,HL:.12,FR:.31,FL:.46}})});
const ORDER=['walk','trot','canter','gallop'],FEET=['FL','FR','HL','HR'],clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x);},wrap=x=>x-Math.floor(x);
/** Which pace fits a speed for a horse of this size, and how many strides a second. now: the pace she is in. */
export function paceFor(speed,withers,now=null){
 const k=Math.sqrt(withers/.96),v=Math.abs(speed)/k;let name=ORDER.find(n=>v<=PACES[n].top)||'gallop';
 if(now&&PACES[now]&&now!==name){const a=ORDER.indexOf(now),b=ORDER.indexOf(name);if(Math.abs(a-b)===1){const edge=PACES[ORDER[Math.min(a,b)]].top;if(Math.abs(v-edge)<edge*.09)name=now;}}
 const p=PACES[name];let rate=p.rate*Math.pow(Math.max(.12,v)/p.at,p.power)/k;const way=Math.abs(speed)*p.duty/rate,most=(name==='gallop'?.60:name==='canter'?.54:name==='trot'?.50:.56)*withers;if(way>most)rate*=way/most;
 return {name,rate,duty:p.duty,lift:p.lift,offsets:p.offsets};
}
export function createFoalSteps({neutral,withers=.96,ground=()=>0}){
 const feet=Object.fromEntries(FEET.map(n=>[n,{name:n,front:n[0]==='F',swing:false,s:0,s0:0,time:.4,x:0,y:0,z:0,fx:0,fy:0,fz:0,tx:0,tz:0,tip:0,tip0:0,lift:0,hold:1,placed:false}]));let resting=0,slid=0;
 const home=(n,pos,sin,cos,stance)=>{const o=neutral[n],q=stance?.[n],x=o.x+(q?.x||0)*withers*Math.sign(o.x),z=o.z+(q?.z||0)*withers;return [pos.x+x*cos+z*sin,pos.z-x*sin+z*cos];};
 function place(pos,heading,stance){const s=Math.sin(heading),c=Math.cos(heading);for(const n of FEET){const f=feet[n],[x,z]=home(n,pos,s,c,stance);Object.assign(f,{x,z,y:ground(x,z),swing:false,s:0,tip:0,lift:0,placed:true});}}
 /** Puts a hoof where it is now, without a step: after a jump, a flight or a roll. */
 function settle(n,x,z){const f=feet[n];Object.assign(f,{x,z,y:ground(x,z),swing:false,s:0,tip:0,lift:0,placed:true});}
 const begin=(f,time,s0=0)=>{f.swing=true;f.s=f.s0=clamp(s0,0,.75);f.time=time;f.fx=f.x;f.fy=f.y;f.fz=f.z;f.tip0=f.tip;};
 function update(dt,{pos,heading,vx=0,vz=0,turnRate=0,pace=null,phase=0,stance=null,quick=1}){
  const sin=Math.sin(heading),cos=Math.cos(heading),moving=!!pace,speed=Math.hypot(vx,vz);slid=0;
  if(moving)resting=0;else resting+=dt;
  const stanceTime=moving?pace.duty/pace.rate:0,swingTime=moving?(1-pace.duty)/pace.rate:0;
  for(const n of FEET){const f=feet[n];if(!f.placed)place(pos,heading,stance);
   const [hx,hz]=home(n,pos,sin,cos,stance),dx=f.x-hx,dz=f.z-hz,along=dx*sin+dz*cos,off=Math.hypot(dx,dz);
   if(moving){
    const at=wrap(phase-pace.offsets[n]),up=at>=pace.duty,s=(at-pace.duty)/(1-pace.duty);
    if(!f.swing){if(up&&s<.55)begin(f,swingTime,s);else if(off>.46*withers&&along<0)begin(f,swingTime*.8,0);}
    else{const behind=up?s-f.s:at<pace.duty*.5?1-f.s:0;f.s+=dt/f.time*(1+clamp(behind*4,-.4,1.1));f.time=swingTime;}
   }else if(f.swing)f.s+=dt/f.time;
   if(f.swing){
    const left=Math.max(0,1-f.s)*f.time,h=heading+turnRate*left,s2=Math.sin(h),c2=Math.cos(h),px=pos.x+vx*left,pz=pos.z+vz*left,[tx,tz]=home(n,{x:px,z:pz},s2,c2,stance);
    f.tx=tx+vx*stanceTime*.5;f.tz=tz+vz*stanceTime*.5;
    const e=clamp((f.s-f.s0)/(1-f.s0)),t=smooth(e)*.86+e*.14*1,gy=ground(f.tx,f.tz);f.x=mix(f.fx,f.tx,t);f.z=mix(f.fz,f.tz,t);
    const h0=moving?pace.lift[f.front?0:1]:.045,rise=h0*withers*Math.sin(Math.PI*Math.pow(e,.82))**1.15;f.lift=rise;f.y=mix(f.fy,gy,smooth(e))+rise+Math.max(0,ground(f.x,f.z)-mix(f.fy,gy,smooth(e)))*Math.sin(Math.PI*e);
    const bent=(f.front?.95:.72)*(moving?1:.5)*(moving&&pace.lift[0]<.08?.8:1);f.tip=e<.30?mix(f.tip0,bent,smooth(e/.30)):e<.84?mix(bent,-.10,smooth((e-.30)/.54)):mix(-.10,0,smooth((e-.84)/.16));
    f.hold=smooth((e-.72)/.28);if(f.s>=1){f.hold=1;f.swing=false;f.s=0;f.lift=0;f.x=f.tx;f.z=f.tz;f.y=ground(f.x,f.z);f.tip=0;}
   }else{f.lift=0;f.hold=1;const roll=smooth((-along-.13*withers)/(.26*withers))*(f.front?.42:.50);f.tip=moving?roll:f.tip+(0-f.tip)*(1-Math.exp(-8*dt));}
  }
  // Standing: one hoof after the other goes to where it belongs, the one that is furthest off first.
  if(!moving&&!FEET.some(n=>feet[n].swing)){let worst=null,far=(stance?.05:.085)*withers;for(const n of FEET){const f=feet[n],[hx,hz]=home(n,pos,sin,cos,stance),d=Math.hypot(f.x-hx,f.z-hz);if(d>far){far=d;worst=f;}}if(worst)begin(worst,mix(.40,.26,clamp(far/withers*2.2))/quick);}
  return feet;
 }
 return {feet,place,settle,update,get busy(){return FEET.some(n=>feet[n].swing);},get resting(){return resting;}};
}
