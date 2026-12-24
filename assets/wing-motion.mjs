/* What a pair of feathered wings is doing from moment to moment: the beat, the glide, the landing, and the small
 * signs of life of a horse who is proud of them. No drawing here; feathered-wings.js turns the numbers into feathers.
 *
 * In the air the beat is slow and heavy. A climb is worked for, stroke after stroke; level flight is a few strokes
 * and then a long glide; a descent is all glide; the last metres down are a flare. On the ground the wings are held
 * high and full and are never quite still: they ride on the breath, are shaken out and settled again, and open half
 * way when somebody the horse likes comes near. */
import {airBeat} from './air-tricks.mjs?v=air-tricks-2';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt)),bell=(t,up,hold,down)=>{const s=x=>{x=clamp(x);return x*x*(3-2*x);};return s(t/up)*(1-s((t-up-hold)/down));};
export const WING_PACE=Object.freeze({cruiseHz:.58,climbHz:.86,openS:.62,foldS:1.55,greetS:3.6,yieldS:.95});

export function createWingMotion({seed=.5}={}){
 let r=Math.floor(seed*2147483646)+1;const rnd=()=>{r=r*48271%2147483647;return r/2147483647;};
 const m={open:0,beat:0,ride:0,run:0,show:0,amp:0,glide:0,flare:0,breath:0,bob:0,ruffle:0,wave:0,bank:0,speed:0,snug:0,room:1,furl:0,early:0};
 let time=rnd()*20,air=0,ground=9,altitude=null,rise=0,strokes=4,rest=0,act=null,landedFrom=false,next=3+rnd()*6,greeted=-60,held=false,phase=.98,effort=.6,from=null,swing=0,braked=false;
 const begin=(name,length,size=1)=>{act={name,t:0,length,size,from:m.show};};
 function update(dt,s={}){
  dt=clamp(Number(dt)||0,0,.1);time+=dt;
  const flying=!!s.flying,aloft=flying||s.grounded===false,mps=Math.abs(Number(s.speedMps)||0),ridden=!!s.ridden;
  // How fast it is going up or down is read off the height itself, whoever moves the horse.
  if(Number.isFinite(s.altitude)&&dt>0){if(altitude!==null)rise=ease(rise,clamp((s.altitude-altitude)/dt,-12,12),4,dt);altitude=s.altitude;}else if(!flying)rise=0;
  // They open on the way up, high over the back, and the first thing they do is strike down.
  if(aloft){if(!air&&flying){phase=.76;strokes=5;}air+=dt;ground=0;}else{air=0;ground+=dt;}
  m.ride=ease(m.ride,ridden?1:0,3.2,dt);m.snug=ease(m.snug,s.indoors?1:0,2.2,dt);m.speed=ease(m.speed,clamp(mps/12),3,dt);
  // -- opening is quick and folding takes its time; both start and end softly
  // Close over the ground the down-beat is shallow; higher up there is room for all of it.
  m.room=ease(m.room,Number.isFinite(s.altitude)?clamp((s.altitude-.4)/2.2):1,3,dt);
  const spread=flying||held?1:aloft?.86:0,rate=spread>m.open?1/WING_PACE.openS:1/WING_PACE.foldS;
  m.open=dt>0?m.open+clamp(spread-m.open,-rate*dt,rate*dt):spread;
  // -- in the air
  const descending=flying&&rise<-.7,landing=flying&&(!!s.landing||descending)&&Number.isFinite(s.altitude)&&s.altitude<4.2&&air>1.2;
  const work=flying?clamp((air<2.4?.85:0)+Math.max(0,rise)*.16+(mps<3?.38:0)+(landing?.45:0)):held?.12:.3;
  effort=ease(effort,work,2.4,dt);
  if(flying&&work<.25&&!descending){          // level: a few strokes, a long glide
   if(strokes<=0){rest-=dt;if(rest<=0){strokes=2+Math.floor(rnd()*3);phase=.94;}}
  }else if(flying&&!descending)strokes=Math.max(strokes,1);
  const beating=!flying||landing||!descending&&strokes>0;
  const hz=!flying?(held?.16:.5):landing?WING_PACE.climbHz*1.12:WING_PACE.cruiseHz+(WING_PACE.climbHz-WING_PACE.cruiseHz)*effort;
  if(beating||swing>.04){const before=phase;phase+=dt*hz;if(phase>=1){phase%=1;if(flying&&before<1){strokes--;if(strokes<=0)rest=3.4+rnd()*3.2;}}}
  // A trick or a dive (air-tricks.mjs): one strong stroke, the wings are drawn in, and they come out high and take the air with
  // another. Shut they do not beat. A dive ends with the wings set wide against the air and a deep stroke or two.
  const stunt=flying&&s.air?.active?s.air:null,trick=!!stunt?.type;
  if(trick){if(from===null)from=phase;phase=airBeat(from,stunt);strokes=Math.max(strokes,3);rest=0;}else from=null;
  if(stunt&&stunt.brake>.2){if(!braked&&!trick&&swing<.3)phase=.93;braked=true;if(!trick)strokes=Math.max(strokes,2);}else braked=false;
  m.beat=phase;const fold=stunt?stunt.tuck:0,most=trick?.90+.16*stunt.take:beating?(landing?.55:held&&!flying?.10:.72+.34*effort):0;
  swing=ease(swing,most,trick?9:beating?3.4:2.0,dt);{const x=clamp(fold/.8);m.amp=swing*(1-x*x*(3-2*x));}
  m.furl=fold;m.early=stunt?stunt.tuckR-stunt.tuckL:0;
  m.glide=ease(m.glide,flying&&!beating&&!trick?1:0,trick?6:1.7,dt);m.flare=Math.max(ease(m.flare,landing?1:0,2.8,dt),stunt?.85*Math.max(stunt.brake,.55*stunt.catchIt):0);
  // -- on the ground
  const standing=!aloft&&mps<.35&&!held;
  m.run=ease(m.run,aloft?0:clamp((mps-3.2)/5.5),2.6,dt);
  m.breath=Math.sin(time*TAU/4.4)*(1-.5*m.run);
  m.bob=ease(m.bob,aloft||mps<.35?0:Math.sin((Number(s.phase01)||0)*TAU*(mps>6?1:2))*(.35+.65*m.speed),14,dt);
  if(!act&&standing&&ground>2.2){next-=dt;if(next<=0){next=9+rnd()*12;const n=rnd();n<.50?begin('shuffle',1.5):n<.86?begin('ruffle',1.7):begin('stretch',WING_PACE.greetS,ridden||s.indoors?.30:.75);}}
  // Called away in the middle of it, the horse lets the wings down in her own time.
  if(!standing&&act&&act.name!=='settle'&&act.name!=='yield')begin('yield',WING_PACE.yieldS);
  // Down again, they are shaken into place once the fold is done.
  if(!aloft&&ground-dt<WING_PACE.foldS&&ground>=WING_PACE.foldS&&air===0&&landedFrom)begin('settle',1.2);
  landedFrom=aloft||landedFrom&&ground<WING_PACE.foldS;
  let show=0,ruffle=0;
  if(act){act.t+=dt;const t=act.t,q=act.name,rest=act.from*(1-bell(t,act.length,1,1));       // whatever was still held up when this began
   if(q==='stretch')show=Math.max(rest,act.size*bell(t,1.15,1.05,1.4));
   else if(q==='yield')show=rest;
   else if(q==='shuffle'){show=Math.max(rest,.13*bell(t,.35,.05,.7)+.05*bell(t-.75,.2,.05,.4));ruffle=.35*bell(t-.5,.2,.2,.5);m.wave=clamp(t/1.2);}
   else if(q==='ruffle'){ruffle=bell(t,.25,.7,.6);m.wave=clamp((t-.1)/1.3);show=Math.max(rest,.05*bell(t,.3,.5,.6));}
   else if(q==='settle'){ruffle=.6*bell(t,.2,.2,.7);m.wave=clamp(t);show=Math.max(rest,.08*bell(t,.25,0,.6));}
   if(t>=act.length)act=null;}
  m.show=ease(m.show,show,16,dt);m.ruffle=ease(m.ruffle,ruffle,20,dt);
  return m;
 }
 return {update,pose:m,
  /* Somebody the horse is glad to see: the wings come up and half open, once. */
  greet({indoors=false,ridden=false}={}){if(time-greeted<7||m.open>.05||m.run>.2)return false;greeted=time;begin('stretch',WING_PACE.greetS,indoors||ridden?.34:1);return true;},
  hold(v){held=!!v;},get held(){return held;},get acting(){return act?.name||null;},get rise(){return rise;},
 };
}
