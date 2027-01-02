/* The games of a ranch party, without a picture: who rides where, who gets a lantern, who still moved, who did what the
   leader said. The same rules can be played a thousand times by a test. Everything happens on a ring: eight lantern posts
   round a mast. A rider is {x,z,h,v,name,temper,me}; x and z are counted from the mast, a heading of 0 looks along +z.
   All ride the same way round, so that the mast is always on the left hand. */
export const TAU=Math.PI*2,N=8,POST=11,WAY=13.7,SPOT=12.9,REACH=2.5,FREE=17;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const at=(a,r)=>({x:Math.sin(a)*r,z:Math.cos(a)*r}),angle=r=>Math.atan2(r.x,r.z);
export const post=i=>at(i*TAU/N,POST),spot=i=>at(i*TAU/N,SPOT);
/** nobody rides through a lantern post or the mast: a rider is moved aside, the way one leans a knee away */
export function aside(r,wide=.95){const i=Math.round(angle(r)/(TAU/N)),p=post((i+N)%N);for(const [q,w] of [[p,wide],[{x:0,z:0},2.6]]){const dx=r.x-q.x,dz=r.z-q.z,d=Math.hypot(dx,dz);if(d<w&&d>.001){r.x=q.x+dx/d*w;r.z=q.z+dz/d*w;}}return r;}
/** how the riders of the other ranches play: how quickly they see a light, how hard they ride, how well they can keep still */
export const PLAY={front:{see:.34,pace:1.06,slip:.20,dare:.92},corner:{see:.42,pace:1,slip:.13,dare:.80},late:{see:.55,pace:1,slip:.10,dare:.66},even:{see:.47,pace:.97,slip:.07,dare:.74}};
const play=r=>PLAY[r.temper]||PLAY.even;
const make=(riders,extra)=>riders.map((r,i)=>({...r,i,...extra(r,i)}));
/** the next bit of the way round for a rider: a place on the ring a few metres ahead, slower when somebody is right in front */
export function onward(r,all,v,far=.34,lane=WAY){
 const a=angle(r)+far,p=at(a,lane);let k=1;for(const o of all){if(o===r||o.gone)continue;const d=dist(o,r),front=wrap(angle(o)-angle(r));if(front>0&&front<.5&&d<4.4)k=Math.min(k,clamp((d-1.7)/2.7,.1,1));}
 return {x:p.x,z:p.z,v:v*k,turn:2.4};
}

/* ---- Lantern, please! ---- The band plays and everybody rides round. It stops, and lanterns light up: one fewer than there
   are riders. Who finds none sits down by the mast and says when the band stops next. */
export const LANTERNS={first:[6.5,10],least:3,rest:2.6,long:15};
export function createLanterns({riders,random=Math.random}){
 const all=make(riders,()=>({post:-1,out:0,see:0,want:-1})),S={game:'lanterns',phase:'ride',t:0,left:0,round:0,lit:[],riders:all,over:false,winner:null};
 const inn=()=>all.filter(r=>!r.out),free=()=>S.lit.filter(i=>!all.some(r=>r.post===i));
 function round(){S.round++;S.phase='ride';S.t=0;S.left=LANTERNS.first[0]+random()*(LANTERNS.first[1]-LANTERNS.first[0]);S.lit=[];for(const r of all){r.post=-1;r.want=-1;}}
 /** the band stops, by itself or because somebody by the mast wants it to */
 function halt(){
  if(S.phase!=='ride'||S.over)return false;S.phase='grab';S.t=0;const l=[...Array(N).keys()],n=inn().length-1;S.lit=[];while(S.lit.length<n)S.lit.push(l.splice(Math.floor(random()*l.length),1)[0]);
  for(const r of inn())r.see=play(r).see*(.75+random()*.7);return true;
 }
 const mayHalt=()=>S.phase==='ride'&&S.t>=LANTERNS.least;
 function step(dt){
  const out=[];if(S.over)return out;S.t+=dt;
  if(S.phase==='ride'){S.left-=dt;if(S.left<=0&&halt())out.push({kind:'halt'});return out;}
  if(S.phase==='grab'){
   const wait=inn().filter(r=>r.post<0);for(const i of free()){const p=spot(i);let best=null,bd=S.t>LANTERNS.long?1e9:REACH;for(const r of wait){if(r.post>=0)continue;const d=dist(r,p);if(d<bd){bd=d;best=r;}}if(best){best.post=i;out.push({kind:'take',rider:best,post:i});}}
   if(!free().length){const last=inn().find(r=>r.post<0);if(last){last.out=S.round;out.push({kind:'out',rider:last});}const l=inn();S.phase='rest';S.t=0;if(l.length<=1){S.over=true;S.winner=l[0];out.push({kind:'won',rider:l[0]});}}
   return out;
  }
  if(S.t>=LANTERNS.rest){round();out.push({kind:'round'});}return out;
 }
 /** where rider r wants to go. `top` is how fast your own horse can go */
 function think(r,dt,top=8){
  const P=play(r);if(r.out){const k=all.filter(o=>o.out&&o.out<r.out).length,p=at(k*TAU/5+.6,5.4);return {x:p.x,z:p.z,v:clamp(dist(r,p)*1.1,0,3.2),turn:2.2,face:k*TAU/5+.6};}
  if(S.phase==='ride')return onward(r,all.filter(o=>!o.out),clamp(top*.5,3.4,4.6)*P.pace);
  if(r.post>=0){const p=spot(r.post),d=dist(r,p);return {x:p.x,z:p.z,v:d>1?clamp(d*1.4,0,4):0,turn:2.6};}
  if(S.phase==='rest')return onward(r,all.filter(o=>!o.out),1.6);
  if((r.see-=dt)>0)return onward(r,all.filter(o=>!o.out),3.4);
  const f=free();if(!f.length)return onward(r,all,2);if(r.want<0||!f.includes(r.want)||r.look-dt<0){const keep=r.want;r.look=.5;r.want=f.reduce((b,i)=>{const c=cost(r,i)+(i===keep?-1.5:0);return c<b[0]?[c,i]:b;},[1e9,f[0]])[1];}r.look-=dt;
  return lead(r,r.want,clamp(top*.74,4.6,7)*P.pace);
 }
 /** round the ring and not through the mast: how far it is to a lantern, with the turn a horse has to make */
 const cost=(r,i)=>{const d=wrap(i*TAU/N-angle(r)),back=Math.cos(wrap(r.h-(angle(r)+Math.PI/2)))>0?d<0:d>0;return Math.abs(d)*SPOT+(back?5:0);};
 function lead(r,i,v){const d=wrap(i*TAU/N-angle(r)),p=Math.abs(d)<.5?spot(i):at(angle(r)+Math.sign(d)*.42,WAY),left=Math.abs(d)*SPOT,w=Math.abs(wrap(Math.atan2(p.x-r.x,p.z-r.z)-r.h));return {x:p.x,z:p.z,v:clamp(Math.min(v,left*1.5+2)*(1.1-w*.3),1.4,v),turn:3.1};}
 const mine=()=>all.find(r=>r.me);
 return {S,begin:round,halt,mayHalt,step,think,mine,inn,free,place:()=>{const m=mine();return m?all.filter(o=>!o.out?o!==m:o.out>(m.out||1e9)).length+1:0;}};
}

/* ---- Musical statues ---- Ride while the band plays, stand still when it stops. Who still moves has to wait for a moment when
   the others ride on. Once round the ring, and whoever is home first has won. */
export const STATUES={play:[2.6,5.2],grace:1.25,hold:2.1,wait:2.4,still:.55};
export function createStatues({riders,random=Math.random}){
 const all=make(riders,()=>({way:0,last:null,caught:0,slips:0,nerve:0,home:0})),S={game:'statues',phase:'play',t:0,left:3.4,riders:all,over:false,winner:null,turn:0};
 const begin=()=>{for(const r of all){r.last=angle(r);r.way=0;}S.phase='play';S.t=0;S.turn=1;S.left=3.2+random()*1.6;nerve();};
 const nerve=()=>{for(const r of all)r.nerve=random()<play(r).slip?.55+random()*.6:random()*.3;};   // this much later than the others, once in a while too late
 function step(dt){
  const out=[];if(S.over)return out;S.t+=dt;
  for(const r of all){const a=angle(r),d=wrap(a-r.last);r.last=a;if(Math.hypot(r.x,r.z)>POST-4)r.way=Math.max(-.2,r.way+d);if(r.caught>0&&S.phase==='play')r.caught=Math.max(0,r.caught-dt);}
  const home=all.filter(r=>r.way>=TAU);if(home.length){const w=home.sort((a,b)=>b.way-a.way)[0];S.over=true;S.winner=w;out.push({kind:'won',rider:w});return out;}
  S.left-=dt;
  if(S.phase==='play'){if(S.left<=0){S.phase='still';S.t=0;S.left=STATUES.grace+STATUES.hold;out.push({kind:'halt'});}}
  else{if(S.t>STATUES.grace)for(const r of all)if(!r.caught&&r.v>STATUES.still){r.caught=STATUES.wait;r.slips++;out.push({kind:'moved',rider:r});}
   if(S.left<=0){S.phase='play';S.t=0;S.turn++;S.left=STATUES.play[0]+random()*(STATUES.play[1]-STATUES.play[0]);nerve();out.push({kind:'go'});}}
  return out;
 }
 const lane=r=>WAY+((r.i%3)-1)*1.5;
 function think(r,dt,top=8){
  const P=play(r),o=onward(r,all,clamp(top*.62,4,5.6)*P.pace*P.dare*1.08,.34,lane(r));if(r.caught>0)return {...o,v:0,hard:1};
  if(S.phase==='still'&&S.t>r.nerve+.12)return {...o,v:0,hard:1};
  return S.phase==='play'&&S.t<.25+P.see*.5?{...o,v:Math.min(o.v,1)}:o;
 }
 const mine=()=>all.find(r=>r.me);
 return {S,begin,step,think,mine,place:()=>{const m=mine();return S.winner===m?1:all.filter(r=>r!==m&&r.way>m.way).length+1;}};
}

/* ---- Do as I say ---- One rider stands by the mast and calls. "Maren says: bow!" - then you bow. Only "Bow!" - then you do
   nothing at all. Ten calls; whoever was right most often has won, and there can be more than one. */
export const MOVES=[{id:'bow',say:'bow'},{id:'paw',say:'paw the ground'},{id:'toss',say:'toss your head'},{id:'rear',say:'go up'}];
export const SAYS={calls:10,first:1.6,time:[3.1,2.1],rest:2.7};
export function createSays({riders,leader=1,random=Math.random}){
 const all=make(riders,(r,i)=>({right:0,leads:i===leader,done:null,due:0,will:null})),S={game:'says',phase:'rest',t:0,n:0,call:null,riders:all,over:false,winners:[],leader:all[leader]};
 const begin=()=>{S.phase='rest';S.t=0;S.n=0;};let run=0;
 function call(){
  /* never three of a kind one after the other */
  const says=run>=2?false:run<=-2?true:random()<.62;run=says?Math.max(1,run+1):Math.min(-1,run-1);let m=S.call?.move;while(m===S.call?.move)m=MOVES[Math.floor(random()*MOVES.length)].id;
  S.n++;S.phase='call';S.t=0;S.long=SAYS.time[0]+(SAYS.time[1]-SAYS.time[0])*(S.n-1)/(SAYS.calls-1);S.call={move:m,says,n:S.n};
  for(const r of all){r.done=null;if(r.me||r.leads)continue;const slip=random()<play(r).slip*(1+S.n*.06),other=MOVES[Math.floor(random()*MOVES.length)].id;r.will=says?(slip?(random()<.5?null:other):m):(slip?m:null);r.due=.5+play(r).see+random()*.7;}
  return {kind:'call',call:S.call};
 }
 const wants=()=>S.call.says?S.call.move:null;
 function answer(r,move){if(S.phase!=='call'||r.done||r.leads)return null;r.done=move;return {kind:'did',rider:r,move,right:move===wants()};}
 function step(dt){
  const out=[];if(S.over)return out;S.t+=dt;
  if(S.phase==='rest'){if(S.t<(S.n?SAYS.rest:SAYS.first))return out;if(S.n>=SAYS.calls){S.over=true;const top=Math.max(...all.filter(r=>!r.leads).map(r=>r.right));S.winners=all.filter(r=>!r.leads&&r.right===top);out.push({kind:'won',riders:S.winners});}else out.push(call());return out;}
  for(const r of all)if(!r.me&&!r.leads&&r.will&&!r.done&&S.t>=r.due)out.push(answer(r,r.will));
  if(S.t>=S.long){for(const r of all)if(!r.leads&&(r.done||null)===wants())r.right++;const m=all.find(r=>r.me);S.phase='rest';S.t=0;out.push({kind:'told',right:!m||(m.done||null)===wants(),call:S.call});}
  return out;
 }
 const mine=()=>all.find(r=>r.me);
 return {S,begin,step,answer:m=>answer(mine(),m),mine,place:()=>{const m=mine();return all.filter(r=>!r.leads&&r.right>m.right).length+1;}};
}

/* ---- Hide and seek ---- Round the ring stand things that are big enough for a horse to hide behind. Either the others hide and you
   look for them, or one of the others looks and you hide with the rest. `covers` is the list of plan.mjs: {x,z,r}. */
export const SEEK={find:5.6,see:17,view:1.05,count:9,hint:[11,8],lane:15.6,look:1.1,long:80};
export const hole=(c,far=1.75)=>{const d=Math.hypot(c.x,c.z),k=(d+c.r*.45+far)/d;return {x:c.x*k,z:c.z*k,h:Math.atan2(c.x,c.z)+Math.PI/2};};
/** nothing big stands between a and b */
export const clear=(a,b,covers)=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1;return !covers.some(c=>{const t=clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/l,0,1);return Math.hypot(a.x+dx*t-c.x,a.z+dz*t-c.z)<c.r*.8;});};
export function createSeek({riders,covers,mode='seek',seeker=1,random=Math.random}){
 const all=make(riders,(r,i)=>({found:0,hole:-1,seeks:mode==='seek'?!!r.me:i===seeker})),who=all.find(r=>r.seeks),S={game:'seek',mode,phase:'count',t:0,riders:all,over:false,won:false,n:0,hint:SEEK.hint[0],at:0},mix=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[l[i],l[k]]=[l[k],l[i]];}return l;};
 const list=mix(covers.keys()),hidden=()=>all.filter(r=>!r.seeks&&!r.found);let tour=[],step_=0,look=0;
 /** everybody has a place; only you choose your own */
 function begin(){S.phase='count';S.t=0;let k=0;for(const r of all)if(!r.seeks&&!r.me)r.hole=list[k++%covers.length];tour=mix(covers.keys());}
 function found(r,out){r.found=++S.n;out.push({kind:'found',rider:r,left:hidden().length});if(r.me||!hidden().length||mode==='hide'&&hidden().every(q=>q.me)){S.over=true;S.won=mode==='seek'||!r.me;out.push({kind:'won',won:S.won});}}
 function step(dt){
  const out=[];if(S.over)return out;S.t+=dt;if(S.phase==='count'){if(S.t>=SEEK.count){S.phase='seek';S.t=0;out.push({kind:'go'});}return out;}
  for(const r of hidden()){if(S.over)break;const d=dist(r,who);if(d<SEEK.find)found(r,out);else if(r.me&&d<SEEK.see&&Math.abs(wrap(Math.atan2(r.x-who.x,r.z-who.z)-who.h))<SEEK.view&&clear(who,r,covers)){r.seen=(r.seen||0)+dt;if(r.seen>.7)found(r,out);}else if(r.me)r.seen=0;}
  if(mode==='hide'&&!S.over&&S.t>SEEK.long){S.over=S.won=true;out.push({kind:'won',won:true,tired:true});}
  if(mode==='seek'&&!S.over&&S.t>S.hint){S.hint=S.t+SEEK.hint[1];const r=hidden().sort((a,b)=>dist(a,who)-dist(b,who))[0];if(r)out.push({kind:'hint',rider:r,cover:covers[r.hole]});}
  return out;
 }
 /** round the ring on a lane that is free, and only then out to where one wants to be; in and out between two posts, never through one */
 function way(r,p,v){const a=angle(r),b=angle(p),ra=Math.hypot(r.x,r.z),rb=Math.hypot(p.x,p.z),gap=q=>(Math.floor(q/(TAU/N))+.5)*TAU/N,go=(q,k=v)=>({x:q.x,z:q.z,v:k,turn:2.8});
  if(ra<SEEK.lane-2.4&&rb>SEEK.lane-2.4||ra>POST-1.4&&rb<POST-1){const inside=rb>SEEK.lane-2.4,g=gap(b),d=wrap(g-a);   // from the mast to the lane, or home again
   if(inside)return Math.abs(d)>.25&&ra<POST-.8&&ra>2?go(at(a+Math.sign(d)*Math.min(.7,Math.abs(d)),Math.min(ra,7)),v*.7):go(at(g,SEEK.lane));
   return Math.abs(d)>.14?go(at(a+Math.sign(d)*Math.min(.36,Math.abs(d)),Math.max(SEEK.lane,Math.min(ra-.5,SEEK.lane+2)))):go(at(g,rb));}
  const d=wrap(b-a);if(Math.abs(d)<.16||dist(r,p)<5&&Math.min(ra,rb)>SEEK.lane-3||rb<POST-1)return go(p,clamp(dist(r,p)*1.3,.5,v));
  return go(at(a+Math.sign(d)*Math.min(.36,Math.abs(d)),Math.max(SEEK.lane,Math.min(ra-.4,SEEK.lane+2))));}
 const home=r=>{const p=at(r.i*1.05+.5,6.2);return {...way(r,p,3.6),...(dist(r,p)<1.2?{v:0,face:angle(p)+Math.PI}:{})};};
 function think(r,dt){
  if(r.seeks){if(S.phase==='count')return {x:0,z:0,v:0,turn:1,face:r.h};if(look>0){look-=dt;return {x:r.x,z:r.z,v:0,turn:1.6,face:Math.atan2(covers[tour[step_%tour.length]].x*1.25-r.x,covers[tour[step_%tour.length]].z*1.25-r.z),hard:1};}
   const c=covers[tour[step_%tour.length]],d=Math.hypot(c.x,c.z),side=wrap(Math.atan2(c.x,c.z)-angle(r))>0?-1:1,p=at(Math.atan2(c.x,c.z)+side*(c.r+1.7)/d,d+1.2);if(dist(r,p)<1.5){if(r.looked!==step_){r.looked=step_;look=SEEK.look;return {x:p.x,z:p.z,v:0,turn:2};}step_++;if(step_%tour.length===0)tour=mix(tour);}
   return way(r,p,3.9);}
  if(r.found)return home(r);const h=covers[r.hole]?hole(covers[r.hole]):r;return dist(r,h)<1.1?{x:h.x,z:h.z,v:0,turn:1.5,face:h.h}:{x:h.x,z:h.z,v:clamp(dist(r,h)*1.2,0,5),turn:2.8};
 }
 const mine=()=>all.find(r=>r.me);
 return {S,begin,step,think,mine,hidden,who,place:()=>mode==='seek'?1:S.won?1:hidden().length+1};
}
