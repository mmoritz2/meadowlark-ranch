/* Somebody who plays the tale with one key, by looking at nothing but what the tale asks for: the start card, the big
 * button, the choices, the way. Used in node and in the real game. `hand` says how keys are pressed there. */
export function createPilot(G,director,hand,{pick=()=>0,wrong=null}={}){
 const P=G.horse.player,log=[];let t=0,tapAt=0,down=false,side=1,strokeT=0,last='',stuck=0,hist=[],lastAct='',chosen=null,tilted=0,asked=null;
 const press=on=>{if(on!==down){down=on;hand.press(on);}};
 const note=x=>{if(x!==lastAct){lastAct=x;log.push([+t.toFixed(1),x]);}};
 return {log,hist,get stuck(){return stuck;},
  step(dt){
   t+=dt;const D=director(),u=D?.ui;if(!D){return;}const run=D.run,key=[run?.id,G.foalTale.state().ch,G.foalTale.state().step,u.said,JSON.stringify(u.asked),u.starting?1:0].join('|');if(key!==last){last=key;stuck=0;hist.push([+t.toFixed(1),G.foalTale.state().ch,G.foalTale.state().step,u.asked?.verb||'',u.said]);}else stuck+=dt;
   if(u.paged){press(false);hand.stop();note('page '+u.paged.ch);u.paged.done();return;}
   if(G.dialog){const o=G.dialog;G.dialog=null;note('name');o.onDone('Lark');return;}
   if(u.starting){hand.stop();note('start '+u.starting.title);press(false);u.starting.go();return;}
   if(!run){press(false);hand.stop();return;}
   if(u.choice&&!u.root.hidden&&u.choice.open!==false&&hand.choice?.(u)!==false&&u.choosing){const l=u.choice.list,o=l[Math.min(l.length-1,pick(l))];if(chosen!==u.choice){chosen=u.choice;note('choose '+o.id);u.choice.done(o.id);return;}if(!u.asked)return;}
   const a=u.asked,way=D.wayTo||(Number.isFinite(D.secret?.x)?D.secret:null);if(D.secret?.fly||D.secret?.land){press(false);const q=D.secret,h=q.home;let turn=.25;if(h){const dx=h.x-P.pos.x,dz=h.z-P.pos.z,e=Math.atan2(Math.sin(Math.atan2(dx,dz)-P.heading),Math.cos(Math.atan2(dx,dz)-P.heading));turn=Math.hypot(dx,dz)<14?0:Math.max(-1,Math.min(1,e*2));}hand.fly?.({...q,turn,down:q.land&&(!h||Math.hypot(h.x-P.pos.x,h.z-P.pos.z)<70)});return;}
   if(a!==asked){asked=a;if(down){press(false);return;}}
   if(a){
    if(wrong?.(a,t,D)){press(false);return;}
    if(a.mode==='tap'){tapAt-=dt;if(tapAt<=0){tapAt=.9;note('tap '+a.verb);press(true);}else if(tapAt<.75)press(false);}
    else if(a.mode==='hold'){note('hold '+a.verb);press(true);}
    else if(a.mode==='breathe'){const f=D.foal,b=f?.breath01||0;note('breathe');press(f?.ready&&D.C.breathing?b<.5:((t%2.2)<1.7));}
    else if(['sweep','strokes','brush'].includes(a.mode)){press(false);strokeT-=dt;note(a.mode+' '+a.verb);if(strokeT<=0){strokeT=a.mode==='sweep'?.42:.24;if(a.mode!=='brush')side=-side;hand.stroke(side);}}
    else if(a.mode==='turn'){press(false);note('turn');hand.turn(D.C.turnTo?.()??1);}
    else if(a.mode==='tilt'){tilted+=dt;press(tilted<13);if(tilted>17)tilted=0;note('tilt');hand.turn(Math.sin(t*.9)>0?1:-1);}
    else {press(false);note(a.mode);}
   }else press(false);
   if(way&&!D.me.auto){const dx=way.x-P.pos.x,dz=way.z-P.pos.z,d=Math.hypot(dx,dz);if(d>.55){note('walk');hand.go(Math.atan2(dx,dz),d);}else hand.stop();}else if(!a||!['turn','tilt'].includes(a.mode)&&!a.ride)hand.stop();
  }};
}
/** Hands for the game in node. */
export const nodeHands=(fake,director)=>({press:on=>director().hands.press(on),stroke:s=>{for(const f of globalThis.__taleKeys||[])f({code:s>0?'KeyD':'KeyA'});},turn:v=>{fake.turnKey?.(v);},go(h,d){fake.P.heading+=Math.atan2(Math.sin(h-fake.P.heading),Math.cos(h-fake.P.heading))*.35;fake.keys.fwd=true;fake.keys.run=d>7&&(fake.P.onFoot?true:d>14);},stop(){fake.keys.fwd=false;}});
