// The riding courses that were laid out by hand: where every fence stands, which way it is ridden and what it is built of.
// Nothing here needs the game or the graphics card, so the tests can walk every course (tools/test-course-plans.mjs).
//   small   a town's ring, where the turns are tighter; field: a grass field without a ring
//   at      the middle of the arena or field, in world metres; the numbers below are counted from there
//   fences  [x, z, heading in degrees (0 = towards +z, 90 = towards +x), kind of fence, colours]
// The kinds and the colours are the ones of assets/course-fences.mjs. 'gate' in a cross country is a gate to ride through.

const D=Math.PI/180,TAU=Math.PI*2,turn=a=>((a%TAU)+TAU)%TAU;
/** The shortest way from one pose to another that never turns tighter than r: [x, z, heading] each. Points about `step` apart. */
export function smoothWay(from,to,r=6,step=2){
 // headings here count from +z towards +x; for the sums below x and z are swapped so that they count the usual way round
 const[x0,z0,a0]=from,[x1,z1,a1]=to,dx=(z1-z0)/r,dy=(x1-x0)/r,d=Math.hypot(dx,dy),th=Math.atan2(dy,dx),a=turn(a0-th),b=turn(a1-th),sa=Math.sin(a),sb=Math.sin(b),ca=Math.cos(a),cb=Math.cos(b),cab=Math.cos(a-b),ways=[];
 {const p=2+d*d-2*cab+2*d*(sa-sb);if(p>=0){const t=Math.atan2(cb-ca,d+sa-sb);ways.push([turn(-a+t),Math.sqrt(p),turn(b-t),1,1]);}}
 {const p=2+d*d-2*cab+2*d*(sb-sa);if(p>=0){const t=Math.atan2(ca-cb,d-sa+sb);ways.push([turn(a-t),Math.sqrt(p),turn(-b+t),-1,-1]);}}
 {const p=-2+d*d+2*cab+2*d*(sa+sb);if(p>=0){const q=Math.sqrt(p),t=Math.atan2(-ca-cb,d+sa+sb)-Math.atan2(-2,q);ways.push([turn(-a+t),q,turn(-turn(b)+t),1,-1]);}}
 {const p=-2+d*d+2*cab-2*d*(sa+sb);if(p>=0){const q=Math.sqrt(p),t=Math.atan2(ca+cb,d-sa-sb)-Math.atan2(2,q);ways.push([turn(a-t),q,turn(b-t),-1,1]);}}
 let best=null;for(const w of ways){const l=w[0]+w[1]+w[2];if(!best||l<best.l)best={l,w};}
 const pts=[],n=Math.max(1,Math.ceil(best.l*r/step)),[t,p,q,s,e]=best.w;
 for(let i=0;i<=n;i++){let l=best.l*i/n,x=0,y=0,h=a0;const arc=(k,m)=>{const m2=h+k*m;x+=k*(Math.sin(m2)-Math.sin(h));y-=k*(Math.cos(m2)-Math.cos(h));h=m2;};
  const u=Math.min(l,t);arc(s,u);l-=u;if(l>0){const v=Math.min(l,p);x+=Math.cos(h)*v;y+=Math.sin(h)*v;l-=v;if(l>0)arc(e,l);}
  pts.push([x0+y*r,z0+x*r]);}
 pts[pts.length-1]=[x1,z1];return pts;
}
/** A gentle bow from pose to pose, or null where it would have to turn tighter than r. */
export function bow(from,to,r=6,step=2){
 const d=Math.hypot(to[0]-from[0],to[1]-from[1]);if(d<.5)return[[from[0],from[1]],[to[0],to[1]]];
 const k=d*1.05,ax=Math.sin(from[2])*k,az=Math.cos(from[2])*k,bx=Math.sin(to[2])*k,bz=Math.cos(to[2])*k,n=Math.max(2,Math.ceil(d/step)),pts=[];
 for(let i=0;i<=n;i++){const t=i/n,t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=3*t2-2*t3,h3=t3-t2,
  x1=(6*t2-6*t)*(from[0]-to[0])+(3*t2-4*t+1)*ax+(3*t2-2*t)*bx,z1=(6*t2-6*t)*(from[1]-to[1])+(3*t2-4*t+1)*az+(3*t2-2*t)*bz,x2=(12*t-6)*(from[0]-to[0])+(6*t-4)*ax+(6*t-2)*bx,z2=(12*t-6)*(from[1]-to[1])+(6*t-4)*az+(6*t-2)*bz;
  if(x1*x1+z1*z1<d*d*.12||Math.abs(x1*z2-z1*x2)*r>Math.pow(x1*x1+z1*z1,1.5))return null;   // nor may it stop and fold back
  pts.push([h0*from[0]+h1*ax+h2*to[0]+h3*bx,h0*from[1]+h1*az+h2*to[1]+h3*bz]);}
 return pts;
}
/** The same way with its points at even distances, so that whatever is laid along it lies evenly too. */
export function evenly(pts,step=1.5,most=46){
 const l=wayLength(pts),n=Math.max(1,Math.min(most,Math.ceil(l/step))),out=[[...pts[0]]];let k=1,gone=0;
 for(let i=1;i<n;i++){const at=l*i/n;let d=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);while(gone+d<at&&k<pts.length-1){gone+=d;k++;d=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);}
  const t=d?(at-gone)/d:0;out.push([pts[k-1][0]+(pts[k][0]-pts[k-1][0])*t,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*t]);}
 out.push([...pts.at(-1)]);return out;
}
const ahead=(o,m)=>[o.x+Math.sin(o.rotY)*m,o.z+Math.cos(o.rotY)*m];
/** The way from each fence to the next: out straight, round, and straight in again. legs[i] ends at fence i; legs[0] is the way in. */
export function layLegs(list,{radius=6,out=4.5,run=8.5,step=2,start=12}={}){
 return list.map((o,i)=>{
  if(!i)return evenly([ahead(o,-start),[o.x,o.z]],step*.75);
  const p=list[i-1],far=Math.hypot(o.x-p.x,o.z-p.z),k=Math.min(1,far*.86/(out+run));let best=null;
  // where the wide turn would need a whole circle to come out right, the turn begins sooner or is ridden a little tighter
  const take=(way,more)=>{if(!way)return;const cost=wayLength(way)+more;if(!best||cost<best.cost)best={way,cost};};
  for(const straight of[1,.8,.6]){const a=[...ahead(p,out*k*straight),p.rotY],b=[...ahead(o,-run*k*straight),o.rotY],more=(1-straight)*16-(out+run)*k*(straight-1);
   take(bow(a,b,radius*.85,step),more);for(const q of[1,.85,.7])take(smoothWay(a,b,radius*q,step),more+(1-q)*40);}
  return evenly([[p.x,p.z],...best.way,[o.x,o.z]],step*.75);
 });
}
export const wayLength=pts=>{let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return l;};

/** A plan as a row of the riding programme. */
export function planRow(p){
 const wild=p.sort==='country',obstacles=p.fences.map(([x,z,deg,kind,colours])=>({x:+(p.at[0]+x).toFixed(2),z:+(p.at[1]+z).toFixed(2),rotY:deg*D,kind,colours:colours||p.colours||'sky'}));
 const legs=layLegs(obstacles,wild?{radius:12,out:6,run:11,step:4}:p.field?{radius:7}:p.small?{radius:5,out:4,run:7.5}:{}),length=legs.slice(1).reduce((s,l)=>s+wayLength(l),0)+12,n=obstacles.filter(o=>o.kind!=='gate').length;
 const row={id:p.id,town:p.town,name:p.name,lvl:p.lvl,reward:p.reward,line:true,plan:{wild,obstacles,legs,length,field:!!p.field},par:+(length/(wild?6.5:4.4)).toFixed(1)};
 if(p.req)row.req=p.req;if(wild)Object.assign(row,{xc:true,race:true,route:p.id});else Object.assign(row,{n,at:p.at.slice()},p.field?{route:p.id}:{});
 return row;
}
/** The line every such course is ridden on, for whoever keeps the ground clear: one point about every six metres. */
export function planRoute(row){
 const out=[];let last=null;for(const leg of row.plan.legs)for(const q of leg)if(!last||Math.hypot(q[0]-last[0],q[1]-last[1])>=6){last=q;out.push([+q[0].toFixed(1),+q[1].toFixed(1)]);}
 const o=row.plan.obstacles.at(-1);out.push(ahead(o,8).map(v=>+v.toFixed(1)));return out;
}

export const COURSE_PLANS=[
 /* The Ridge Chase used to lead over the cliff beside the falls, where no horse can go. Its new way keeps to the meadow under the rock. */
 {id:'x2',town:'Hollowpeak',name:'Hollowpeak Ridge Chase',sort:'country',lvl:7,reward:950,req:{stamina:7,jump:6},at:[0,0],fences:[
  [-74.7,-229.3,188,'log'],[-70.5,-262.2,163,'stone'],[-64.8,-285.1,176,'brush'],[-67.4,-315.4,186,'ditch'],[-69.3,-343.7,171,'gate'],[-51.7,-367.6,116,'bank'],[-22.7,-369.3,71,'trunk'],[-2,-351.9,28,'rails'],[1.1,-323.6,346,'corner'],[-9.7,-297.1,337,'gate'],[-19.9,-269.6,356,'coop'],[-14.4,-242.2,10,'bales'],[-21.9,-214.4,321,'woodpile'],[-47.6,-202.2,268,'log']]},
 {id:'ribbon',town:'Cottonwood',name:'The Ribbon Figure',sort:'show',lvl:2,reward:260,small:true,at:[-6,-116],fences:[
  [2.1,8.8,53,'vertical','sky'],[11,8.8,117,'flowers','berry'],[14.8,-2.4,198,'brush','sun'],[5,2.4,177,'planks','leaf'],[0.6,-6.2,224,'oxer','sky'],[-13.5,-4.5,285,'pickets','berry']]},
 {id:'sandpiper',town:'Meadowlark Ranch',name:'Sandpiper Serpentine',sort:'show',lvl:3,reward:340,at:[0,0],fences:[
  [5.2,-14.9,84,'vertical','leaf'],[7.7,3,289,'gate','berry'],[-13.2,14.4,310,'barrels','sun'],[-19.9,5.3,153,'planks','plum'],[-14.7,-4.6,153,'oxer','plum'],[-2.9,-0.3,13,'wall','sky'],[9.8,13.9,65,'flowers','leaf'],[15,-5,197,'oxer','sun']]},
 {id:'larkgate',town:'Kestrel Basin',name:'Larkgate Meadow Derby',sort:'show',lvl:4,reward:480,req:{jump:3},field:true,at:[75,345],fences:[
  [17.9,-17.9,289,'rustic','leaf'],[-3,-7.2,6,'brush','sky'],[-10.9,2.8,221,'oxer','berry'],[-18.4,-5.9,221,'vertical','berry'],[-24.6,-1.8,66,'wall','clay'],[2.4,-15.2,90,'water','sky'],[-2.1,4.8,321,'pickets','sun'],[9.9,17.1,100,'triple','plum'],[21.3,15.1,100,'oxer','plum'],[13.9,4.2,276,'barrels','leaf'],[-13.3,16.4,248,'wall','night']]},
 {id:'whirlwind',town:'Coyote',name:'Whirlwind Classic',sort:'show',lvl:6,reward:720,req:{jump:5,agility:4},small:true,at:[-238,220],fences:[
  [14.5,5.5,126,'vertical','clay'],[3.6,4.6,335,'planks','sun'],[-8.4,8.2,251,'triple','clay'],[-10.5,-3.7,144,'oxer','sun'],[1.5,-4.9,58,'vertical','sun'],[9,-8.9,248,'wall','night'],[-4,2.1,0,'oxer','clay'],[-1.3,12.4,7,'gate','clay']]},
 {id:'frostlight',town:'Hollowpeak',name:'Frostlight Grand Prix',sort:'show',lvl:8,reward:1000,req:{jump:7,agility:6},small:true,at:[-92,-173],fences:[
  [4.3,-11.2,89,'vertical','frost'],[0.1,-1,286,'oxer','night'],[-10.2,1.9,286,'planks','frost'],[-7,-6.1,114,'water','frost'],[5.9,10.6,305,'wall','night'],[0,9.3,135,'oxer','frost'],[7.6,1.7,135,'vertical','frost'],[15.8,-6.6,135,'triple','night']]},
 {id:'farmyard',town:'Meadowlark Ranch',name:'Farmyard Frolic',sort:'country',lvl:3,reward:380,req:{stamina:2},at:[0,0],fences:[
  [-18.7,62.4,277,'log'],[-43.7,62.9,263,'bales'],[-62.9,57.1,249,'picnic'],[-91.8,54.5,282,'barrels'],[-117.5,48,200,'gate'],[-108,31.5,100,'rails'],[-95.2,30,87,'cart'],[-68.6,31.5,87,'brush'],[-43,33.9,82,'coop'],[-20.3,38.5,68,'log']]},
 {id:'riverbank',town:'Kestrel Basin',name:'Riverbank Run',sort:'country',lvl:5,reward:620,req:{stamina:4,jump:4},at:[0,0],fences:[
  [168.8,177.7,121,'log'],[198,171.7,88,'brush'],[224,174.1,85,'stone'],[255.2,173.9,101,'ditch'],[284.5,157,132,'rails'],[306.8,136.6,128,'bank'],[334.6,128.7,81,'gate'],[363.9,143.9,40,'trunk'],[369.9,170.3,347,'woodpile'],[354.3,190.1,299,'coop'],[317.4,191,259,'log'],[290.5,189.7,279,'brush'],[261.9,201.4,299,'stone'],[235.7,217.3,302,'ditch'],[217.2,228.1,298,'rails'],[174.4,231.3,241,'bank'],[157.7,214.5,202,'trunk']]},
 {id:'maplewood',town:'Barleyfold',name:'Red Maple Ramble',sort:'country',lvl:5,reward:560,req:{stamina:4,jump:4},at:[0,0],fences:[
  [216.3,-247.1,200,'log'],[212.8,-266.3,185,'trunk'],[212.3,-295.6,178,'woodpile'],[220.1,-327.7,145,'brush'],[243.8,-340,90,'ditch'],[264.1,-333.1,55,'gate'],[283.7,-306.5,14,'log'],[285.1,-278.3,356,'corner'],[278.4,-250,331,'rails'],[257.2,-230,292,'trunk']]},
 {id:'mesamile',town:'Coyote',name:'Mesa Mile',sort:'country',lvl:6,reward:760,req:{stamina:5,jump:5},at:[0,0],fences:[
  [-316.1,87,90,'log'],[-292.4,85,98,'stone'],[-245.4,75,105,'ditch'],[-219.6,67.1,110,'barrels'],[-189,56.5,106,'trunk'],[-162.7,37.6,155,'cart'],[-173.4,6.7,238,'gate'],[-193.5,-0.3,258,'bank'],[-235.3,-5.2,268,'rails'],[-267.8,-4.1,274,'corner'],[-297.9,-1.7,273,'stone'],[-333.9,0.4,280,'woodpile'],[-360.9,16.8,322,'gate'],[-370.6,47.8,7,'coop'],[-355.7,76,54,'log']]},
 {id:'fallsfrost',town:'Hollowpeak',name:'Falls and Frost',sort:'country',lvl:9,reward:1100,req:{stamina:7,jump:7},at:[0,0],fences:[
  [-184,-179.9,213,'log'],[-201.4,-199.7,227,'brush'],[-222.9,-216.9,245,'bank'],[-248.7,-224.6,250,'ditch'],[-271.7,-234.1,247,'trunk'],[-308.2,-246.8,260,'corner'],[-326,-246.4,285,'stone'],[-347.3,-230.6,332,'gate'],[-349.9,-203.5,17,'woodpile'],[-333.4,-182.7,50,'coop'],[-305.6,-169.9,86,'rails'],[-288.7,-165.7,66,'bank'],[-258.4,-148.1,58,'corner'],[-236,-135.1,62,'log'],[-210.3,-127.2,94,'brush'],[-188.6,-141.7,143,'bank']]},
];
