/* The eight people you race against. Each of the valley's other ranches sends the same rider on the same horse every time,
   so that after a few races you know who goes off too fast and who comes from behind. Only words and sums live here;
   assets/features/race-riders.js puts them in the saddle. Their looks are in tools/asset-gen/residents/residents.json. */
const set=name=>({saddle:'tc_'+name+'_saddle',pad:'tc_'+name+'_pad',bridle:'tc_'+name+'_bridle'});   // from the tack collection, in the ranch's colours
export const RIDERS={
 'Willowbrook':{id:'rr_maren',name:'Maren',horse:'Hazel',breed:'dutchwarmblood',body:'#5f3d27',mane:'#1f1611',tack:set('mossgrove'),temper:'front',side:1,
  ready:['Hazel likes to be first. So do I!','We always start fast. Come along!'],pass:['Hello and goodbye!','Hazel has wings today!'],passed:['Hey, wait for us!','Oh no, we went too fast again!'],
  cut:['Hazel knows a quicker way!'],won:['What a ride! Hazel and I are out of breath.','You waited for the right moment. Clever!'],lost:['First! Hazel gets a carrot.','That was close. Race us again?']},
 'Copper Creek':{id:'rr_cass',name:'Cass',horse:'Penny',breed:'bay',body:'#7a4a2c',mane:'#1f1510',tack:set('copperspur'),temper:'corner',side:-1,
  ready:['Penny turns on a coin. Watch the corners!','Good luck out there!'],pass:['See you after the bend!','Inside line, thank you!'],passed:['Wow, look at you go!','We get you back in the corner!'],
  cut:['No bend at all, even better!'],won:['Good race! Penny says so too.','I have to practise my straights.'],lost:['The corners did it!','Good girl, Penny!']},
 'Thistledown':{id:'rr_isla',name:'Isla',horse:'Bramble',breed:'connemara',body:'#b9b8b4',mane:'#d9d6cf',tack:set('thistlewing'),temper:'late',side:1,
  ready:['Bramble is small, but wait until the end!','We start slowly. You will see why.'],pass:['Now we wake up!','Told you!'],passed:['Not yet, Bramble. Not yet.','Go on, we are right behind you!'],
  cut:['Little legs, short way!'],won:['One more corner and we had you!','You did not leave us any room. Well done!'],lost:['Bramble saves the best for last!','Little pony, big heart!']},
 'Ash Hollow':{id:'rr_arlo',name:'Arlo',horse:'Smoke',breed:'grey',body:'#8d9096',mane:'#55585e',tack:set('stormkite'),temper:'even',side:-1,
  ready:['Fifty years in the saddle. Let us have some fun.','Smoke and I take it steady.'],pass:['Steady does it.','Mind your reins, friend.'],passed:['Lovely riding!','My horse wants to know your secret.'],
  cut:['Old Smoke still jumps like a foal!'],won:['Beautifully ridden. I mean that.','You made these old bones work!'],lost:['Slow and steady, like the story.','Smoke still has it!']},
 'Redgate':{id:'rr_vera',name:'Vera',horse:'Comet',breed:'thoro',body:'#6b3a20',mane:'#1b1210',tack:set('dragonfire'),temper:'front',side:-1,
  ready:['Comet has won here before. Just saying.','Try to keep up!'],pass:['Too slow!','Comet, show them how!'],passed:['What? No!','Comet, that is our place!'],
  cut:['The corner is for the others!'],won:['All right. That was good. Again tomorrow?','Nobody beats Comet. Well, almost nobody.'],lost:['Comet again!','You were quicker than I thought.']},
 'Silverbirch':{id:'rr_finn',name:'Finn',horse:'Domino',breed:'appaloosa',body:'#8a6f5b',mane:'#3d2f28',tack:set('frostlace'),temper:'even',side:1,
  ready:['My first summer of races! I am so nervous.','Domino ate my ribbon this morning.'],pass:['We are passing somebody! Domino, look!','Sorry! Excuse me!'],passed:['You make it look so easy!','Can you teach me that?'],
  cut:['Are we allowed to do this?'],won:['That was the best race ever!','I was so close to you!'],lost:['We won? We really won?','Domino! You did it!']},
 'Fernmere':{id:'rr_linus',name:'Linus',horse:'Acorn',breed:'morgan',body:'#4f3020',mane:'#1a120e',tack:set('forestguardian'),temper:'late',side:-1,
  ready:['Acorn walked all the way here through the woods.','Listen to the birds. Then we ride.'],pass:['The wood path makes strong legs!','Here comes Acorn!'],passed:['Good pace! We follow you.','Easy, Acorn, there is time.'],
  cut:['Over the top, like a deer!'],won:['You ride like the wind in the trees.','A fine horse you have there.'],lost:['Acorn grew into a tree today!','Good race, friend!']},
 'Hollypark':{id:'rr_noor',name:'Noor',horse:'Saffron',breed:'akhal',body:'#c79a52',mane:'#8a6432',tack:set('goldleaf'),temper:'corner',side:1,
  ready:['Saffron shines, and we ride to match.','Hold on tight!'],pass:['Gold coming through!','Did you see that turn?'],passed:['Oh, you are good!','Saffron, did you see that?'],
  cut:['Fly, Saffron!'],won:['I will tell everybody at Hollypark about you.','That last bit was perfect!'],lost:['Saffron, you star!','You were on my heels all the way!']}
};
export const riderOf=ranch=>RIDERS[ranch]||null;
/* metres: a horse's width with its rider's knees, how far off the way they go, and how far between two gate posts */
export const WIDTH=1.65,ROOM=2.6,GATE=1.45,FENCE=.7,TIGHT=1.25,SPARE=.6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));

/* ---- the way ---- The route is a row of gates with straight lines between them. A horse does not turn on the spot, so the way
   they ride is that line looked at through a window of a few metres, and then drawn back through the middle of every gate.
   It is laid once for a race, a row every half metre. `raw(s)` gives the route, `gates` the metres where the gates stand.
   The last gate is the finish: they ride straight through it, and only then come round in a wide bend to the route home. */
export const BEND=6,STEP=.5;
export function layWay({raw:route,from,to,fin=to,gates=[],fences=[]}){
 const last=route(fin),before=route(fin-1),raw=s=>s<=fin?route(s):[last[0]+(last[0]-before[0])*(s-fin),last[1]+(last[1]-before[1])*(s-fin)];
 const n=Math.ceil((to-from)/STEP)+1,X=new Float32Array(n),Z=new Float32Array(n),H=new Float32Array(n),soft=s=>{let x=0,z=0,w=0;for(let i=-4;i<=4;i++){const p=raw(s+i/4*BEND),k=1-.55*(i/4)**2;x+=p[0]*k;z+=p[1]*k;w+=k;}return [x/w,z/w];};
 const pull=gates.map(g=>{const p=raw(g),q=soft(g);return [g,p[0]-q[0],p[1]-q[1]];});
 for(let i=0;i<n;i++){const s=from+i*STEP,p=soft(s);for(const [g,dx,dz] of pull){const d=Math.abs(s-g)/15;if(d<1){const k=.5+.5*Math.cos(d*Math.PI);p[0]+=dx*k;p[1]+=dz*k;}}X[i]=p[0];Z[i]=p[1];
  if(s>fin&&i>1){const h=Math.atan2(X[i-1]-X[i-2],Z[i-1]-Z[i-2]),to=route(s+7),want=turn(Math.atan2(to[0]-X[i-1],to[1]-Z[i-1])-h),go=h+clamp(want,-.17*STEP,.17*STEP);X[i]=X[i-1]+Math.sin(go)*STEP;Z[i]=Z[i-1]+Math.cos(go)*STEP;}}
 for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2);H[i]=Math.atan2(X[b]-X[a],Z[b]-Z[a]);}
 const at=(s,out=[0,0,0])=>{
  const u=(s-from)/STEP,i=clamp(Math.floor(u),0,n-2),f=u-i,far=u<0||u>n-1,h=H[i]+turn(H[i+1]-H[i])*clamp(f,0,1);
  if(far){const e=u<0?0:n-1,d=(u-e)*STEP;out[0]=X[e]+Math.sin(H[e])*d;out[1]=Z[e]+Math.cos(H[e])*d;out[2]=H[e];return out;}
  out[0]=X[i]+(X[i+1]-X[i])*f;out[1]=Z[i]+(Z[i+1]-Z[i])*f;out[2]=turn(h);return out;
 };
 const a=[0,0,0],b=[0,0,0];
 return {from,to,at,bend(s){at(s-2.5,a);at(s+2.5,b);return Math.abs(turn(b[2]-a[2]))/5;},      // how much it turns, radians a metre
  room(s){let d=99;for(const g of gates)d=Math.min(d,Math.abs(s-g));let r=GATE+(ROOM-GATE)*ease(clamp((d-3)/7,0,1));for(const f of fences)r=Math.min(r,FENCE+(ROOM-FENCE)*ease(clamp((Math.abs(s-f)-4)/9,0,1)));return r;}};      // how far to the side they may ride: less between two gate posts, and a fence is jumped near its middle
}
/* ---- the pace ---- Everybody has a mean speed; how they spend it is their temper. */
export const TEMPERS={
 front:{bend:.85,run:f=>1.10-.17*ease(clamp((f-.12)/.8,0,1))},
 late:{bend:.75,run:f=>.945+.155*ease(clamp((f-.45)/.5,0,1))},
 corner:{bend:.25,run:()=>1},
 even:{bend:.6,run:f=>1+.02*Math.sin(f*Math.PI*2)}
};
/* One number for every metre from the start line to the finish, so arranged that the whole way takes exactly as long as at
   the even mean speed: a temper changes the race, never the result it was given. */
export function paceTable(way,from,to,temper='even'){
 const T=TEMPERS[temper]||TEMPERS.even,n=Math.max(2,Math.round(to-from)),k=new Float32Array(n+1);let time=0;
 for(let i=0;i<=n;i++)k[i]=T.run(i/n)*(1-.26*T.bend*clamp(way.bend(from+(to-from)*i/n)/.13,0,1));
 for(let round=0;round<3;round++)for(let i=1;i<n;i++)k[i]=(k[i-1]+2*k[i]+k[i+1])/4;   // no horse changes its speed from one metre to the next
 for(let i=0;i<n;i++)time+=2/(k[i]+k[i+1]);const mean=time/n;for(let i=0;i<=n;i++)k[i]*=mean;
 return s=>{const u=clamp((s-from)/(to-from),0,1)*n,i=Math.min(n-1,Math.floor(u)),f=u-i;return k[i]*(1-f)+k[i+1]*f;};
}
/* How fast the field is. They measure themselves against your own best time here, or a fair first try when there is none.
   `rank` 0 is the quickest of them. The grade of the course (novice easier, elite harder) is laid on top by the ladder. */
export function meanSpeed(length,best,rank,luck=.5){
 const first=length/7.2*.94,time=clamp(best>0?best*1.03:first,length/11.2,length/5.2)*(1+.045*rank+(luck-.5)*.03);
 return Math.min(11.8,length/time);
}
/* They like company: a rider far in front looks round and waits a little, one far behind hurries. Never more than a tenth,
   and in the last stretch nobody waits for anybody. `gap` is how many metres they are ahead of you, `f` how much is ridden. */
export function company(gap,f){
 const honest=f<.68?1:clamp((.9-f)/.22,0,1),far=clamp((Math.abs(gap)-5)/40,0,1);
 return 1-Math.sign(gap)*far*.10*honest;
}
/* ---- side by side ---- Lanes are metres to the side of the way. Nobody rides through anybody: whoever is close along the
   way wants a horse's width beside them, and who finds no room drops back. `others` rows are [metres ahead, their lane, true
   when they will not make room (the player)]. The nearest free lane to one's own is taken that can be reached without riding
   through whoever is level; when three want to ride where two fit, the hindmost drops back. */
export function lane(home,now,others,room=ROOM,soon=room){                       // soon: the room there will be a few strides on
 let wait=0;const level=[],before=[];
 // of two exactly level, on the start line, the outer one is the hinder one
 const ahead=([a,side])=>a>0||a===0&&Math.abs(now)>Math.abs(side);
 for(const o of others){const [a,side]=o;if(a<-2.6||a>6.5)continue;(a<2.6?level:before).push(o);if(a>.4&&a<3.3&&Math.abs(now-side)<1.15)wait++;}
 let lo=-room,hi=room;for(const [,side] of level){if(side===now?home>=side:side<now)lo=Math.max(lo,side+WIDTH);else hi=Math.min(hi,side-WIDTH);}
 if(lo>hi+1e-9){                                        // no room for all of them: keep one's own ground, never closer than TIGHT, and whoever has most horses before them drops back most
  let want=clamp(now,-room,room);for(const [,side] of level){if(side<now)want=Math.max(want,side+TIGHT);else if(side>now)want=Math.min(want,side-TIGHT);}
  for(const [,side] of level)if(side!==now&&(side<now?want<side+TIGHT-1e-9:want>side-TIGHT+1e-9))want=now;                      // pressed from both sides
  return {want:clamp(want,-room-SPARE,room+SPARE),wait:level.filter(ahead).length};
 }
 if(Math.max(lo,-soon)>Math.min(hi,soon)+1e-9)wait=Math.max(wait,level.filter(ahead).length);
 lo=clamp(lo,-room,room);hi=clamp(hi,-room,room);
 const own=clamp(home,lo,hi),free=v=>before.every(([,side])=>Math.abs(v-side)>=WIDTH-1e-9);let want=own,best=1e9;
 if(!free(own))for(const [,side] of before)for(const v of [side-WIDTH,side+WIDTH])if(v>=lo-1e-9&&v<=hi+1e-9&&free(v)){const cost=Math.abs(v-own)+Math.abs(v-now)*.6;if(cost<best){best=cost;want=v;}}
 return {want,wait};
}
/* How much slower somebody rides who waits: the more horses are before them, the more, else two who wait would stay side by side.
   What they lose that way (`owed`, metres) they may ride back a little faster than their pace. */
export const holding=(held,wait,dt,owed=0)=>wait?Math.max(wait>2?.5:wait>1?.62:.86,held-dt*1.2):Math.min(owed>0?1.05:1,held+dt*.5);
/* How much room there is before the race has found its lanes: the start line is wide, gate one is not, and it narrows evenly so
   that whoever will not fit through beside the others falls in behind them on the way there. */
export const funnel=(s,run)=>GATE+8*(1-ease(clamp((s+run)/Math.max(1,run-1),0,1)));
/* From the lane on the start line into the lane of the race. */
export const startLane=(s,run,from,to)=>s>=4?to:from+(to-from)*ease(clamp((s+run)/(run+4),0,1));
