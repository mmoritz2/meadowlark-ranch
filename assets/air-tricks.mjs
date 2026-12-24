/* What a winged animal does with itself in a trick and in a dive, as plain numbers: how far the wings are drawn in, how
 * far it has turned, how the legs are gathered, how low the rider lies on the neck. No drawing here and no THREE. The
 * game asks once a frame and hands the answer on to whatever is ridden (rig.nativeAir); feathers, leather and legs each
 * make their own picture of it.
 *
 * A trick has four parts that run into each other: one strong stroke to get ready, the wings snapping in, the turn
 * with shut wings, fastest in the middle, and the wings opening one a touch before the other and catching the air,
 * where the body sinks a little and is carried up again. */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,soft=x=>{x=clamp(x);return x*x*(3-2*x);},softer=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
const ramp=(t,a,b)=>soft((t-a)/(b-a)),hump=(t,a,top,b)=>t<top?ramp(t,a,top):1-ramp(t,top,b);
/* Seconds. shut: the wings come in; turn: the body goes round; open: they come out again; take: the top of the catch. */
export const AIR_TRICKS=Object.freeze({
 roll:Object.freeze({dur:1.2,shut:[.17,.42],turn:[.21,.92],open:[.75,1.04],take:.97,deep:1}),
 spin:Object.freeze({dur:1.2,shut:[.16,.42],turn:[.18,.93],open:[.76,1.05],take:.98,deep:.94}),
 flip:Object.freeze({dur:1.5,shut:[.20,.47],turn:[.22,1.16],open:[.98,1.30],take:1.21,deep:1}),
});
/* holds: the wings stay in until the fall is down to this share of its own speed. trim: how much each wing works in the wind meanwhile. */
export const AIR_DIVE=Object.freeze({tuck:.55,legs:.72,lean:.62,inS:.50,outS:.34,brakeS:.85,brakeAtM:3.8,holds:.62,trim:.045});

/** A new trick. No two are quite the same: early (seconds), deep (0..1) and which wing goes first (-1 left, 1 right). */
export function makeAirTrick(type,{random=Math.random,dir}={}){
 const plan=AIR_TRICKS[type]||AIR_TRICKS.roll,way=dir||(type==='spin'?1:random()<.5?1:-1);
 return {type,t:0,dur:plan.dur,dir:way,air:true,early:(random()-.5)*.07,deep:.90+.10*random(),first:random()<.5?-1:1,lead:.025+.045*random()};
}
/** One moment of a trick.
 * tuck 0..1 (tuckL, tuckR: each wing for itself, left is -x) · angle 0..2 pi, without its direction · swing: radians on
 * top, the small swing back before the turn and past its end · legs 0..1 gathered · lean 0..1 down over the neck ·
 * stroke 0..1 how much of the stroke that gets ready is done · take 0..1 the same for the stroke that catches the air ·
 * catchIt 0..1 the pull of the opening wings · lift: metres the body is carried up or sinks. */
export function airTrick({type,t=0,dur,dir=1,early=0,deep=1,first=1,lead=.045}={},o={}){
 const p=AIR_TRICKS[type]||AIR_TRICKS.roll,s=clamp(t/(dur||p.dur))*p.dur,[a,b]=p.shut,[c,d]=p.open,end=p.dur,most=p.deep*deep;
 const wing=side=>{const late=side===first?0:lead;return most*ramp(s,a+early+late,b+early+late)*(1-ramp(s,c+early*.6+late,Math.min(end,d+early*.6+late)));};
 o.type=type;o.dir=dir;o.tuckL=wing(-1);o.tuckR=wing(1);o.tuck=(o.tuckL+o.tuckR)/2;
 const [from,to]=p.turn;o.angle=s>=to?TAU:TAU*softer((s-from)/(to-from));
 o.swing=-.11*hump(s,0,.13,from+.16)+.06*hump(s,to-.10,to+.06,end);
 o.legs=ramp(s,.05,b+early)*(1-ramp(s,c-.02,end));
 o.lean=ramp(s,.04,b-.08)*(1-ramp(s,c+.04,end));
 o.stroke=ramp(s,0,b+early);o.take=ramp(s,c+early*.6,end);o.catchIt=hump(s,c,p.take,end);
 o.lift=.15*hump(s,.02,.20,b+.10)-.27*hump(s,b+.05,p.take-.04,end);
 return o;
}
/** A dive, k 0..1 how far into it: wings half drawn in and swept back like a falcon's. */
export function airDive(k,o={}){const q=soft(k);o.tuck=AIR_DIVE.tuck*q;o.legs=AIR_DIVE.legs*q;o.lean=AIR_DIVE.lean*q;o.sweep=q;return o;}
/** Where a wing is in its beat during a trick (0 the top, going down first; .5 the bottom). from: where it was when the
 * trick began. A stroke that is already on its way down is finished; one that has just ended is not done again; on its
 * way up it reaches the top and is drawn in on the way down, so that so big a wing is never hurried. It opens high and
 * strikes down once, short and deep. */
export function airBeat(from,{stroke=1,take=0}={}){
 if(take>0)return (.90+.54*take)%1;const to=from<.40?.5:from<.62?from:Math.min(1.5,from+.56);return (from+(to-from)*stroke)%1;
}
/** The one the game keeps: it knows the dive and the brake, and puts trick and dive together. */
export function createAirMoves(){
 const air={active:false,type:null,dir:1,tuck:0,tuckL:0,tuckR:0,angle:0,swing:0,legs:0,lean:0,stroke:0,take:0,catchIt:0,lift:0,dive:0,brake:0},T={},V={};let k=0,left=0,deepest=0,was=null,sink=0,fastest=0,wind=0;
 function step(dt,{trick=null,flying=false,climb=0,altitudeM=0,landing=false}={}){
  dt=clamp(Number(dt)||0,0,.25);
  // It dives as long as it really goes down, not only while the key is held: let go high up, it still falls a good way.
  if(!flying){was=null;sink=fastest=0;}else if(dt>0){if(was!==null)sink+=(clamp((was-altitudeM)/dt,0,20)-sink)*(1-Math.exp(-dt*12));was=altitudeM;}
  if(k<=0&&climb>=0)fastest=0;else fastest=Math.max(fastest,sink);
  const want=flying&&!landing&&altitudeM>AIR_DIVE.brakeAtM&&(climb<0||climb===0&&k>.35&&sink>1.5&&sink>AIR_DIVE.holds*fastest);
  k=clamp(k+(want?dt/AIR_DIVE.inS:-dt/AIR_DIVE.outS));deepest=want?Math.max(deepest,k):deepest;
  if(!want&&deepest>0){left=flying?AIR_DIVE.brakeS*soft(deepest/.6):0;deepest=0;}
  if(want)left=Math.max(0,left-dt*3);else left=Math.max(0,left-dt);
  airDive(k,V);if(!trick?.air)wind+=dt;const trim=side=>V.tuck+V.sweep*AIR_DIVE.trim*(.65*Math.sin(wind*2.3+side)+.35*Math.sin(wind*4.1+side*2.7)),dl=trim(0),dr=trim(1.1),brake=soft(Math.min(left/(AIR_DIVE.brakeS*.6),(1-k)*1.4));
  const on=!!trick?.air;if(on)airTrick(trick,T);
  air.type=on?trick.type:null;air.dir=on?trick.dir:1;air.angle=on?T.angle:0;air.swing=on?T.swing:0;air.stroke=on?T.stroke:0;air.take=on?T.take:0;air.lift=on?T.lift:0;
  const both=(a,b)=>a+b*(1-a);                                            // a trick out of a dive only draws in what is still out
  air.tuckL=on?Math.max(T.tuckL,dl):dl;air.tuckR=on?Math.max(T.tuckR,dr):dr;air.tuck=(air.tuckL+air.tuckR)/2;
  air.legs=on?both(T.legs,V.legs*(1-T.legs)):V.legs;air.lean=on?Math.max(T.lean,V.lean):V.lean;air.catchIt=Math.max(on?T.catchIt:0,brake);
  air.dive=V.sweep;air.brake=brake;air.active=on||k>0||brake>0;return air;
 }
 return {step,air,reset(){k=left=deepest=sink=fastest=0;was=null;step(0);}};
}
