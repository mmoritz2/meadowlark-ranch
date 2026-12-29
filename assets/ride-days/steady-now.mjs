/* Steady Now, its rules: a frightened horse runs, a rider comes alongside and breathes with it until it stands. Nothing is drawn in here.
   All places are seen from the frightened horse: x to its left, z ahead of its middle. */
export const HEARTS=3,GAITS=['gallop','canter','trot','walk','halt'];
const abs=Math.abs,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** how fast it runs in each gait, for a rider whose horse can do `top` metres a second */
export const speeds=(top=8.5)=>{const g=clamp(top*.80,5.6,7.6);return [g,g*.74,3.4,1.5,0];};
/** seconds in and out. It breathes quickly at first, and slower with every gait */
export const breath=(gait,mode='shy')=>{const k=(mode==='wild'?.92:1)*[.84,.94,1.04,1.14,1.2][gait];return {in:2.3*k,out:2.7*k};};
export const PLACE=Object.freeze({near:1.30,wide:4.4,back:-3.4,front:2.0,grace:.8,enough:.70,early:.26});
/** where the rider is: beside it, in its way, on its heels, touching it, or just somewhere */
export function place({x,z}){const a=abs(x),d=Math.hypot(x,z);if(a<1.05&&abs(z)<2.0)return 'touch';if(a>=PLACE.near&&a<=PLACE.wide&&z>=PLACE.back&&z<=PLACE.front)return 'beside';if(z>PLACE.front&&z<8&&a<2.6)return 'front';if(z<-1.6&&z>-8&&a<PLACE.near)return 'heels';return d<16?'near':'far';}
/** what the rider's own horse is asked to do beside it: the same speed, and level with its shoulder. Outside the good place it is left alone. */
export const together=(want,{x,z},own)=>want>.5&&abs(x)<PLACE.wide+.8&&z>PLACE.back-1.5&&z<PLACE.front+1.5&&abs(want-own)<4.2?Math.max(.6,own+clamp(-.45-z,-1.6,1.6)*.7):want;
export function createSteady({mode='shy',random=Math.random}={}){
 const s={phase:'run',gait:0,hearts:HEARTS,good:0,breaths:0,frights:0,fear:0,close:0,calm:0,bolt:0,t:0,on:false,at:0,right:0,part:'in',k:0,said:null};
 let away=0;
 /** one breath begins anew */
 const anew=()=>{s.at=0;s.right=0;};
 function fright(why){s.fear=0;s.calm=4;s.bolt=2.6;s.frights++;s.hearts=Math.max(0,s.hearts-1);s.gait=Math.max(0,s.gait-1);s.on=false;s.close=0;anew();return {fright:why};}
 return {state:s,
  /** it is not quite itself: a wild one shies now and then without anybody's fault (no heart is lost) */
  shy(){if(s.phase!=='run'||mode!=='wild'||s.calm>0||s.gait>2)return false;s.calm=3;s.bolt=1.6;return true;},
  /** `v` the rider's speed, `own` its speed, `hold` whether the rider holds the breath button */
  step(dt,{x,z,v,own,hold=false}){
   s.t+=dt;s.calm=Math.max(0,s.calm-dt);s.bolt=Math.max(0,s.bolt-dt);if(s.phase!=='run')return null;
   const p=s.place=place({x,z}),even=abs(v-own)<1.9;
   if(s.calm<=0){
    if(p==='touch')return fright('touch');
    const press=p==='heels'&&v>own+.5?.62:p==='front'?.72:0;s.fear=clamp(s.fear+dt*(press||-.55),0,1);if(s.fear>=1)return fright(p);
   }
   const with_=p==='beside'&&even;s.close=with_?Math.min(1.2,s.close+dt):Math.max(0,s.close-dt*.6);away=with_?0:away+dt;
   if(!s.on){if(s.close>.9&&s.bolt<=0){s.on=true;anew();return {begin:true};}return null;}
   if(away>PLACE.grace||s.bolt>0){s.on=false;s.close=Math.min(s.close,.5);anew();return {lost:true};}
   const b=breath(s.gait,mode),all=b.in+b.out,was=s.part;s.at+=dt;const inn=s.at<b.in;s.part=inn?'in':'out';s.k=inn?s.at/b.in:1-(s.at-b.in)/b.out;
   // around the turn both are right: nobody lets go to the hundredth of a second
   const e=PLACE.early,free=s.at<e||abs(s.at-b.in)<e||all-s.at<e;if(free||hold===inn)s.right+=dt;
   if(s.at<all)return was!==s.part?{turn:s.part}:null;
   const q=Math.min(1,s.right/all);s.breaths++;anew();s.part='in';if(q<PLACE.enough)return {again:true,q};
   s.good++;s.gait++;if(s.gait>=4){s.phase='rope';s.on=false;}return {slower:GAITS[s.gait],q};
  },
  rope(){if(s.phase!=='rope')return false;s.phase='lead';return true;},home(){if(s.phase!=='lead')return false;s.phase='home';return true;}};
}
/** it was led to somebody: `wrong` people were asked before the right one */
export const stars=(hearts,wrong=0)=>hearts>=3&&!wrong?3:hearts>=1?2:1;
export const stamps=hearts=>[4,6,8,11][clamp(hearts|0,0,3)];
