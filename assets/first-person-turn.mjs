/* First person in a flying trick: the eye is fixed to the animal and goes round with it, so its neck stands still in the
 * picture and horizon, sky and ground go round once. Plain numbers, no drawing and no THREE; points are {x,y,z} and
 * turns {x,y,z,w}, which THREE's own vectors and quaternions are too. features/course-engine.js looks through it.
 *
 * Every frame the game has two poses of the animal: calm, as it would be without the trick, and turned, as it is drawn.
 * The view is made for the calm one, as in ordinary flying, and then carried along by the difference of the two. Where
 * the trick has not begun to turn or has gone round once there is no difference, so nothing can jump there. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const FP_TURN=Object.freeze({
 middle:1.28,        // metres above the hooves of an animal of size 1: the middle of its body, which tricks turn about
 margin:.35,         // room the eye wants round itself, metres
 closeS:.20,         // seconds in which the point it turns about slides up to the eye when something comes near
 calmS:.20,stirS:.5, // the bobbing of the gait dies away and comes back
 steady:1.6,room:.3, // how fast the eye may still drift against the neck during a trick, per second; faster, the more metres it is off
 back:7,             // and how fast it is back where it belongs afterwards
});
/** Does this player want the view to turn along? Her own choice counts; without one it is on, except for players who
 * asked for less motion here (reduce) or on their computer (asksCalm). */
export function wantsTurn(a11y,asksCalm=false){return typeof a11y?.spin==='boolean'?a11y.spin:!(a11y?.motion||asksCalm);}

const set=(o,x,y,z,w)=>{o.x=x;o.y=y;o.z=z;if(w!==undefined)o.w=w;return o;};
/** a·b, two turns after each other (b first). */
export function join(a,b,o={}){return set(o,a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z);}
export function turned(q,v,o={}){
 const tx=2*(q.y*v.z-q.z*v.y),ty=2*(q.z*v.x-q.x*v.z),tz=2*(q.x*v.y-q.y*v.x);
 return set(o,v.x+q.w*tx+q.y*tz-q.z*ty,v.y+q.w*ty+q.z*tx-q.x*tz,v.z+q.w*tz+q.x*ty-q.y*tx);
}
/** The same turn taken back. */
export function undone(q,v,o={}){return turned({x:-q.x,y:-q.y,z:-q.z,w:q.w},v,o);}
const D={x:0,y:0,z:0,w:1},Q={x:0,y:0,z:0,w:1},P={x:0,y:0,z:0};
/** Carries a view (its place p and its turn q, both changed) along from the calm pose to the turned one. */
export function carryView(calm,now,p,q){
 const c=calm.q;join(now.q,{x:-c.x,y:-c.y,z:-c.z,w:c.w},D);
 const l=Math.hypot(D.x,D.y,D.z,D.w)||1;D.x/=l;D.y/=l;D.z/=l;D.w/=l;
 P.x=p.x-calm.p.x;P.y=p.y-calm.p.y;P.z=p.z-calm.p.z;turned(D,P,P);
 set(p,P.x+now.p.x,P.y+now.p.y,P.z+now.p.z);join(D,q,Q);q.x=Q.x;q.y=Q.y;q.z=Q.z;q.w=Q.w;return D;
}
/** The point the trick turns about, in the animal's own frame: the middle of its body, or (near 1) the eye itself, which
 * then goes nowhere it would not have gone without the trick. In between the eye's own way shrinks evenly. */
export function pivot(near,middle,eye,o={}){return set(o,eye.x*near,middle+(eye.y-middle)*near,eye.z*near);}

/** What one player's first person remembers from frame to frame. */
export function createFirstPersonTurn(){
 const lag={x:0,y:0,z:0};   // where the eye is against its ideal place: ahead (z), up (y), to the left (x), as the horse stands
 const st={turning:false,near:0,want:0,calm:0,trick:null,lag,held:false,known:false};
 return {
  state:st,
  /** Once a frame while a trick runs. tight(): is something too near for the eye to swing round the body's middle? */
  begin(trick,dt,tight){
   if(st.trick!==trick){st.trick=trick;st.want=st.near=tight()?1:0;st.next=.1;}   // nothing has turned yet: the choice shows nowhere
   else if(!st.want){st.next-=dt;if(st.next<=0){st.next=.1;if(tight())st.want=1;}}
   st.near=Math.min(st.want,st.near+(st.want>st.near?dt/FP_TURN.closeS:0));st.turning=true;
   return ease(st.near);
  },
  /** Before anything else in a frame: no trick yet. */
  frame(){st.turning=false;},
  /** How much of the gait's bobbing is left, 1 all of it. */
  bob(dt){st.calm=clamp(st.calm+(st.turning?dt/FP_TURN.calmS:-dt/FP_TURN.stirS));return 1-ease(st.calm);},
  /** The camera trails its ideal place by a hand's breadth or two, more or less with every frame's length. In a trick that
   * would rock the neck, so the distance is held. now: this frame's distance in the horse's frame; answers the one to use. */
  hold(now,dt){
   if(st.turning)st.held=true;
   if(!st.held||!st.known){set(lag,now.x,now.y,now.z);st.known=true;return lag;}   // ordinary flight: as it comes, and remembered, for a trick begins with the last frame's distance
   const x=now.x-lag.x,y=now.y-lag.y,z=now.z-lag.z,far=(x*x+y*y+z*z)/(FP_TURN.room*FP_TURN.room);
   const k=1-Math.exp(-dt*(st.turning?FP_TURN.steady*(1+far):FP_TURN.back));
   if(!st.turning&&Math.hypot(x,y,z)<.002){st.held=false;return set(lag,now.x,now.y,now.z);}
   set(lag,lag.x+x*k,lag.y+y*k,lag.z+z*k);return lag;
  },
  reset(){st.turning=st.held=st.known=false;st.trick=null;st.near=st.want=st.calm=0;},
 };
}
