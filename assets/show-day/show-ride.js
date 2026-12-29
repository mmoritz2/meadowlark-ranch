/* A ride to music. The horse knows its way through the ring; the rider gives the signs in step with the tune. The music is
   the clock: the place in the ring, the legs and the signs all follow it. */
import {TESTS,lay,X} from './way.mjs?v=1';
import {PER_STRIDE} from './tunes.mjs?v=1';
import {signs,createJudge,stars,voices} from './marks.mjs?v=1';
import {score,countIn,createBand} from './band.mjs?v=1';
import {createLane} from './lane.js?v=1';
import {createStage} from './stage.js?v=1';
import {createUI} from '../ride-days/ui.js?v=steady-now-1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* where in its stride a horse sets a hoof down on the first beat (share of the stride, measured on the clips) */
const NOTE='<g transform="translate(0 -32) scale(1.5)"><path d="M-7 10V-10L9-14V6" fill="none" stroke="#ffe2a0" stroke-width="2.6" stroke-linejoin="round"/><path d="M-7-4L9-8" stroke="#ffe2a0" stroke-width="2.6"/><ellipse cx="-10" cy="10" rx="4.2" ry="3.2" fill="#ffe2a0"/><ellipse cx="6" cy="6" rx="4.2" ry="3.2" fill="#ffe2a0"/></g>';
export const LAND={walk:.25,trot:0,canter:.48};
export async function createShowRide({G,onDone,onCard}){
 const T=G.THREE,H=G.horse,P=H.player,W=G.world,ui=createUI({G,onStop:()=>stop(),onCard}),rig=()=>H.RIG(),stage=createStage({G});let S=null,band=null;const eye=new T.Vector3(),aim=new T.Vector3(),safe=new T.Vector3(),look=new T.Vector3();
 const lane=createLane({onPress:h=>press(h),onRelease:()=>{if(S)told(S.judge.release(S.t));},next:()=>S?.list.find(c=>!S.judge.over(c)&&c.t>S.t-.35&&S.judge.holding!==c)});
 const volume=()=>G.audio?.muted?.()?0:clamp(+(G.audio?.vol?.()??1)||0,0,1)*.8,
  /** how big its steps are beside those of the bay: withers and leg of its own body */
  size=()=>{const p=rig()?.profile||{},w=+p.withersM||1.55;return clamp(w/1.55*(+p.akhalStride||1),.6,1.35);};
 async function start({id='first',slow=false}={}){
  drop();const test=TESTS.find(t=>t.id===id)||TESTS[0];G.riding?.releaseAll?.();const L=lay(test,{size:size(),slow}),list=signs(L),lead=-4*L.phrases[0].beat*(PER_STRIDE[L.phrases[0].music]===3?3:1)-.6;
  const s=S={phase:'wait',id:test.id,test,slow,L,list,judge:createJudge(list,{wide:test.wide*(slow?1.15:1)}),t:lead,lead,n:-1,shot:null,free:false,hits:0,early:0};
  ui.riding?.(true);place(0,true);stage.show(true);if(test.sky!=null&&G.time?.setDay){s.day=G.time.dayT();G.time.setDay(test.sky);}ui.picture?.('show',NOTE);ui.sign({name:test.name,how:'The band is tuning',here:true});cut();
  const events=[...countIn(L),...score(L)].sort((a,b)=>a.t-b.t);s.events=events;
  try{const ctx=G.audio?.ctx?.();if(ctx){if(ctx.state==='suspended')ctx.resume?.();band||=createBand({ctx,volume,rich:!G.small});await band.prepare(events);}}catch(e){console.warn('show day, the band',e);band=null;}
  /* the band waits until the ring stands there and the picture runs evenly; at most three seconds */
  await Promise.race([stage.build(),new Promise(r=>setTimeout(r,2500))]);for(let i=0,calm=0,last=performance.now(),t0=last;i<200&&calm<8&&performance.now()-t0<3000&&S===s;i++){await new Promise(r=>{let done=false;const go=()=>{if(!done){done=true;r();}};requestAnimationFrame(go);setTimeout(go,120);});const n=performance.now();calm=n-last<34?calm+1:0;last=n;}
  if(S!==s)return '';s.phase='ride';lane.show(true);band?.start(events,s.t);ui.note(document.body.classList.contains('touch')?'Tap when a sign lies in the ring':'Press Space when a sign lies in the ring',{sec:3.4});return '';
 }
 function place(t,still){const p=S.L.at(Math.max(0,t));P.pos.set(p.x,0,p.z);P.heading=p.h;P.y=0;P.vy=0;P.stam=1;P.boostT=0;if(still)P.speed=0;return p;}
 function told(e){if(!e||!S)return;lane.heard(e);S.last=e;if(e.early)S.early++;
  if(e.type==='hold'&&(e.cue.kind==='bow'||e.cue.kind==='rise'))rig().heroMotion?.startAction?.(e.cue.kind==='bow'?'bow':'rear');
  if(e.type==='mark'&&e.mark>=.4||e.type==='hold'){S.hits++;try{G.beep?.(e.mark>=.99?1180:940,e.mark>=.99?1560:1100,.07,'sine',.028);}catch(x){}const p=P.pos,h=P.heading;for(let i=0;i<3;i++)W.puffDust?.(p.x+Math.sin(h)*(.5-i*.5)+(Math.random()-.5)*.5,W.groundH(p.x,p.z)+.08,p.z+Math.cos(h)*(.5-i*.5)+(Math.random()-.5)*.5,{size:.5+Math.random()*.4,opacity:.3});}
 }
 function press(hand){if(S?.phase!=='ride')return;const e=S.judge.press(hand,S.t);told(e);}
 /* ---- every frame, before the horse moves ---- */
 function ride(r,dt){
  if(!S)return;r.noJump=true;r.target=0;if(S.phase==='wait'){place(0,true);return;}if(S.phase!=='ride')return;
  const heard=S.free?null:band?.heard?.();let step=dt;if(heard!=null){const off=heard-S.t;if(Math.abs(off)>.45)band.start(S.events,S.t);else step=dt+clamp(off*.12,-dt*.3,dt*.3);}
  const was=S.L.at(Math.max(0,S.t));P.pos.set(was.x,0,was.z);P.heading=was.h;S.t+=step;const p=S.L.at(Math.max(0,S.t)),v=S.t>0?p.v:0;P.speed=v;r.target=v;P.stam=1;S.at=p;
  if(p.q!==S.q||S.t<=0&&S.n<0){S.q=p.q;const n=S.L.phrases.indexOf(p.q);if(n!==S.n){S.n=n;ui.sign({name:S.test.name,how:p.q.say,here:true});cut();}}
  const gait=S.t<=0||p.gait==='halt'?'':p.gait;if(gait!==S.gait){S.gait=gait;if(gait)G.riding?.selectGait?.(gait);else G.riding?.releaseAll?.();}
  /* the legs fall in with the beat */
  const g=rig();if(gait&&v>.3){if(S.lean>.66&&!S.long){S.long=true;S.lean=0;}   /* a big dragon takes one stride where a horse takes two */
   const want=p.phase*(S.long?.5:1)+LAND[gait],half=gait==='trot'?.5:1;let e=(want-(g.phase||0))/half;e=(e-Math.round(e))*half;S.off=e;S.lean=clamp((S.lean||0)+e*dt*2.2,-.4,.7);g.beatRate=clamp(1+S.lean+e*2.6,.5,1.9);}else{g.beatRate=1;S.off=0;}
  if(S.day!=null)G.time.setDay(S.test.sky+.02*clamp(S.t/S.L.time,0,1));   // the evening waits for the last bow
 for(const e of S.judge.tick(S.t))told(e);band?.tick(voices(S.judge.state));
  if(S.t>=S.L.time+.9)finish();
 }
 function finish(){
  const s=S,j=s.judge.state,mark=Math.round(j.mark*1000)/10;s.phase='over';lane.show(false);rig().beatRate=1;G.riding?.releaseAll?.();band?.stop(1.2);
  const r={id:s.id,name:s.test.name,slow:s.slow,mark,stars:stars(j.mark),best:j.best,missed:j.missed,wrong:j.wrong,early:s.early,signs:s.list.length};s.result=r;r.paid=onDone?.(r)||{};G.sChime?.();ui.sign(null);{const j=stage.judge();if(j)ui.say({x:j.x,y:j.y+1.9,z:j.z},'Auntie June',r.stars>1?'Wonderful!':'Thank you, dear!',3.2);}document.body.classList.add('rd-card');onCard?.('show',r);
 }
 /* ---- the camera stands in the ring like somebody with a film camera and turns with the horse ---- */
 function cut(){
  if(!S)return;const L=S.L,q=L.phrases[Math.max(0,S.n)],n=Math.max(0,S.n);let x,z;
  if(!q.len){const p=L.place(q.d0-.001),side=n%3===1?1:-1;x=p.x+side*4.3;z=p.z+4.9;}
  else if(q.len<20){const p=L.place(q.d0+q.len);x=p.x+(n?-3.4:3.4);z=p.z+6.5;}
  else{let mx=0,mz=0,c=0;for(let m=q.d0;m<q.d0+q.len;m+=2){const p=L.place(m);mx+=p.x;mz+=p.z;c++;}mx/=c;mz/=c;const dx=mx-X[0];x=X[0]-Math.sign(dx||1)*Math.min(6,Math.abs(dx)*.75);z=X[1]+(n%2?3.5:-2.5);}
  S.shot={x,z,t:0,n};
 }
 function camera(c){
  if(!S?.shot)return false;const cam=G.camera,w=innerWidth,h=innerHeight,dt=Math.min(.1,Math.max(0,c?.dt||0)),s=S.shot;if(!(w>0&&h>0))return false;s.t+=dt;const size=S.L.own,y=W.groundH(P.pos.x,P.pos.z);
  look.set(P.pos.x,y+1.32*size,P.pos.z);const k=s.t*.05;eye.set(s.x+Math.cos(k*3)*.35+k*.3,W.groundH(s.x,s.z)+1.62,s.z+Math.sin(k*3)*.35);
  if(s.first==null||s.first)aim.copy(look),s.first=false;else aim.lerp(look,1-Math.exp(-dt*9));
  const d=Math.max(3.4,Math.hypot(aim.x-eye.x,aim.z-eye.z)),tall=h>w,box=h>500?.62:.66,need=2*Math.atan(1.62*size/d)/box,wide=2*Math.atan(Math.tan(Math.min(1.2,2*Math.atan(1.95*size/d)/.86)/2)/(w/h)),fov=clamp(Math.max(need,wide)*180/Math.PI,13,tall?68:50);
  s.fov=s.fov==null?fov:s.fov+(fov-s.fov)*(1-Math.exp(-dt*4));if(Math.abs(cam.fov-s.fov)>.01){S.lens??=cam.fov;cam.fov=s.fov;cam.updateProjectionMatrix();}
  if(W.followCamera)W.followCamera.resolve(aim,eye,safe);else safe.copy(eye);cam.position.copy(safe);cam.lookAt(aim);cam.rotateX(-Math.atan(Math.tan(s.fov*Math.PI/360)*(S.phase==='over'?-.32:-.16)*-1));return true;
 }
 function tick(dt){ui.tick(dt);stage.tick(dt,S);if(!S)return;
  const L=S.L,near=[];for(const q of L.phrases){if(q.t0>S.t+4.5||q.t0+q.time<S.t-1)continue;const per=q.bar===3?3:1;for(let b=0;b<q.beats;b+=per)near.push({t:q.t0+b*q.beat,first:per===3?b%6===0:b%q.bar===0});}
  if(S.phase==='ride'){const one=L.phrases[0].beat*(PER_STRIDE[L.phrases[0].music]===3?3:1);for(let i=1;i<=4;i++)near.push({t:-i*one,first:i===4});}
  const j=S.judge;lane.draw(S.t,dt,{list:S.list,beats:near,holding:j.holding,run:j.state.run,state:c=>j.holding===c?'held':!j.over(c)?'open':j.markOf(c)>=.4?'hit':'gone'});
 }
 function drop(){if(!S)return;const s=S;S=null;lane.show(false);band?.stop();stage.show(false);if(s.day!=null)G.time.setDay(s.day);const g=rig();if(g){g.beatRate=1;}if(s.lens!=null){G.camera.fov=s.lens;G.camera.updateProjectionMatrix();}ui.sign(null);ui.card('');ui.riding?.(false);document.body.classList.remove('rd-card');G.riding?.releaseAll?.();P.speed=0;G.followCam?.reset?.();}
 function stop(){if(!S)return;drop();G.toast?.('The ring is yours whenever you like.');}
 return {start,stop,drop,ride,tick,camera,ui,lane,stage,press,get alone(){return S&&{x:-29,z:4};},release:()=>{if(S)told(S.judge.release(S.t));},get on(){return !!S;},get S(){return S;},get band(){return band;},
  /** the picture was away: the music waits for it */
  wake(){if(S?.phase==='ride')band?.start(S.events,S.t);},hush(){band?.stop(.1);},
  get state(){return S&&{phase:S.phase,id:S.id,slow:S.slow,t:S.t,time:S.L.time,n:S.n,say:S.L.phrases[Math.max(0,S.n)].say,gait:S.gait||'halt',off:S.off||0,...S.judge.state,next:S.list.find(c=>!S.judge.over(c)&&S.judge.holding!==c)||null,holding:S.judge.holding,word:lane.word(),result:S.result||null};}};
}
