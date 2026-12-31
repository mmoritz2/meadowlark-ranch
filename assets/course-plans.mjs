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
 const legs=layLegs(obstacles,wild?{radius:12,out:6,run:11,step:4}:p.field?{radius:7}:p.small?{radius:5,out:4,run:7.5}:{}),length=legs.slice(1).reduce((s,l)=>s+wayLength(l),0)+12,n=obstacles.filter(o=>!wild||o.kind!=='gate').length;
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
  [-1,6.9,276,'vertical','leaf'],[3.6,-6.8,78,'gate','berry'],[16.8,1.4,22,'barrels','sun'],[7,10.9,267,'planks','plum'],[-7.7,2,211,'oxer','plum'],[9.7,-1.2,27,'wall','sky'],[15,-9.3,224,'flowers','leaf'],[-2.9,-3.9,317,'oxer','sun']]},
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
 /* the Red Maple Ramble goes by the mill pond of Amberwood on its west side, Acorn Alley on the south (assets/amber-pond.mjs) */
 {id:'maplewood',town:'Barleyfold',name:'Red Maple Ramble',sort:'country',lvl:5,reward:560,req:{stamina:4,jump:4},at:[0,0],fences:[
  [216.3,-247.1,200,'log'],[212.8,-266.3,185,'trunk'],[212.3,-295.6,178,'woodpile'],[220.1,-327.7,145,'brush'],[243.8,-340,90,'ditch'],[263.2,-331.9,55,'gate'],[282,-306.5,5,'log'],[277.9,-281,347,'corner'],[276.2,-250.8,350,'rails'],[257.2,-230,292,'trunk']]},
 {id:'mesamile',town:'Coyote',name:'Mesa Mile',sort:'country',lvl:6,reward:760,req:{stamina:5,jump:5},at:[0,0],fences:[
  [-316.1,87,90,'log'],[-292.4,85,98,'stone'],[-245.4,75,105,'ditch'],[-219.6,67.1,110,'barrels'],[-189,56.5,106,'trunk'],[-162.7,37.6,155,'cart'],[-173.4,6.7,238,'gate'],[-193.5,-0.3,258,'bank'],[-235.3,-5.2,268,'rails'],[-267.8,-4.1,274,'corner'],[-297.9,-1.7,273,'stone'],[-333.9,0.4,280,'woodpile'],[-360.9,16.8,322,'gate'],[-370.6,47.8,7,'coop'],[-355.7,76,54,'log']]},
 {id:'fallsfrost',town:'Hollowpeak',name:'Falls and Frost',sort:'country',lvl:9,reward:1100,req:{stamina:7,jump:7},at:[0,0],fences:[
  [-184,-179.9,213,'log'],[-201.4,-199.7,227,'brush'],[-222.9,-216.9,245,'bank'],[-248.7,-224.6,250,'ditch'],[-271.7,-234.1,247,'trunk'],[-308.2,-246.8,260,'corner'],[-326,-246.4,285,'stone'],[-347.3,-230.6,332,'gate'],[-349.9,-203.5,17,'woodpile'],[-333.4,-182.7,50,'coop'],[-305.6,-169.9,86,'rails'],[-288.7,-165.7,66,'bank'],[-258.4,-148.1,58,'corner'],[-236,-135.1,62,'log'],[-210.3,-127.2,94,'brush'],[-188.6,-141.7,143,'bank']]},
 {id:'millfigure',town:'Barleyfold',name:'The Windmill Figure',sort:'show',lvl:3,reward:330,small:true,at:[206,-38],fences:[
  [-6.9,-0.7,344,'vertical','leaf'],[-11,-6.4,105,'flowers','sun'],[-1.1,-4.9,67,'planks','clay'],[0.5,-12,278,'oxer','leaf'],[9.6,0.3,81,'gate','sun'],[7.9,10.2,280,'brush','leaf'],[1.2,4.4,70,'pickets','clay']]},
 {id:'lanternoak',town:'Meadowlark Ranch',name:'Lantern Oak Stakes',sort:'show',lvl:5,reward:560,req:{jump:4},at:[0,0],fences:[
  [-12.3,7.8,24,'vertical','sky'],[0.8,11.4,124,'planks','berry'],[7.8,9.3,257,'brush','leaf'],[-4.7,5.2,259,'wall','clay'],[-9.1,-0.7,60,'vertical','plum'],[2.3,3.2,64,'oxer','plum'],[8.6,-12.5,242,'pickets','sun'],[-4.9,-10.1,310,'oxer','berry']]},
 {id:'harvestgold',town:'Barleyfold',name:'Harvest Gold Derby',sort:'show',lvl:6,reward:740,req:{jump:5,stamina:4},field:true,at:[165,-360],fences:[
  [11.2,-16.3,293,'rustic','leaf'],[-6.1,-15.2,260,'oxer','sun'],[-11.2,7.4,20,'flowers','berry'],[-19.9,14.3,217,'vertical','sky'],[-26.7,5.3,217,'oxer','sky'],[-11.3,-4.3,65,'wall','clay'],[14.2,4.7,130,'water','sky'],[2.6,-3.9,315,'planks','leaf'],[8.6,18.1,83,'vertical','night'],[20.1,19.5,83,'triple','night'],[28.3,-4.1,165,'brush','sun']]},
 {id:'sunstone',town:'Coyote',name:'Sunstone Stakes',sort:'show',lvl:5,reward:580,req:{jump:4},small:true,at:[-238,220],fences:[
  [11.9,6.6,120,'vertical','clay'],[1.9,2.4,334,'barrels','sun'],[-10,6.5,247,'vertical','night'],[-13.9,-4.8,160,'oxer','night'],[2.8,-4.6,43,'planks','sun'],[2.6,-11.8,269,'wall','clay'],[-5.4,-2.6,355,'flowers','sun'],[-5.3,12.9,346,'oxer','clay']]},
 {id:'goldenrod',town:'Kestrel Basin',name:'Goldenrod Derby',sort:'show',lvl:7,reward:860,req:{jump:6,stamina:5},field:true,at:[-110,330],fences:[
  [-23.3,-3.1,142,'rustic','sun'],[-2.4,6.1,88,'oxer','leaf'],[1.8,-16.4,219,'wall','clay'],[-4.7,-7.3,47,'flowers','berry'],[24.3,3,28,'vertical','sky'],[29.8,13.3,28,'oxer','sky'],[17.8,15.6,239,'brush','leaf'],[-15.2,14.5,289,'water','sky'],[-5.1,18.2,85,'planks','plum'],[14.6,-0.4,180,'vertical','night'],[14.5,-12,180,'triple','night'],[-6,-15.1,236,'gate','sun']]},
 {id:'iciclecup',town:'Hollowpeak',name:'Icicle Cup',sort:'show',lvl:9,reward:1150,req:{jump:7,agility:7},small:true,at:[-92,-173],fences:[
  [-3.3,4.2,288,'vertical','frost'],[-8.2,-4.9,96,'oxer','night'],[8.6,-8.5,83,'planks','night'],[6.3,-1.6,192,'wall','frost'],[-1,-2.7,115,'water','sky'],[4.8,9,304,'triple','frost'],[-2.3,11.3,273,'vertical','night'],[-12.5,1.8,180,'oxer','frost']]},
 {id:'buttercup',town:'Kestrel Basin',name:'Buttercup Round',sort:'country',lvl:2,reward:280,at:[0,0],fences:[
  [-31,304.2,71,'log'],[-11.9,314.2,57,'bales'],[9.1,330.8,47,'picnic'],[25,348.4,38,'gate'],[35.3,372.2,357,'coop'],[21.9,397.9,306,'brush'],[-16.2,404.7,268,'barrels'],[-34.4,403,261,'rails'],[-60.1,393.6,235,'woodpile'],[-75,370.8,197,'cart'],[-79.1,348.3,184,'trunk'],[-76.3,324,160,'log']]},
 {id:'juniper',town:'Cottonwood',name:'Juniper Hollow Ride',sort:'country',lvl:4,reward:480,req:{stamina:3,jump:3},at:[0,0],fences:[
  [18,-228.8,218,'log'],[12.7,-262.1,159,'rails'],[24.8,-288,160,'cart'],[24.6,-321.6,195,'brush'],[18.9,-343.5,189,'barrels'],[27.2,-371.3,141,'gate'],[59.7,-388.3,80,'stone'],[76.5,-381.7,55,'coop'],[85.7,-351.5,348,'picnic'],[77.7,-323.9,343,'bales'],[71.2,-297.1,349,'woodpile'],[72.2,-268.4,9,'ditch'],[72.7,-244.1,342,'log'],[48,-219.4,284,'log']]},
 {id:'cactuswren',town:'Coyote',name:'Cactus Wren Canter',sort:'country',lvl:4,reward:500,req:{stamina:3,jump:3},at:[0,0],fences:[
  [-189.4,290,251,'log'],[-216.9,284.6,272,'stone'],[-236.8,289.9,298,'cart'],[-254.9,321.9,1,'barrels'],[-243.2,345.5,43,'gate'],[-221.6,364.5,52,'ditch'],[-196.7,379.2,71,'trunk'],[-168.9,380.9,100,'bales'],[-145.9,365,149,'rails'],[-142.5,336.7,193,'coop'],[-153.6,310.9,218,'corner']]},
 {id:'haywain',town:'Barleyfold',name:'Haywain Gallop',sort:'country',lvl:6,reward:780,req:{stamina:6,jump:4},at:[0,0],fences:[
  [258.1,20.8,52,'log'],[286.9,28.7,97,'bales'],[318.2,19.7,110,'stone'],[347.5,7.5,114,'brush'],[375.2,-8.6,135,'cart'],[395.1,-34.8,143,'woodpile'],[406.6,-64.6,170,'gate'],[410.5,-96.2,175,'ditch'],[411.1,-129,185,'rails'],[396.8,-156.7,234,'trunk'],[366.8,-162.5,294,'bales'],[347.9,-137,347,'coop'],[352.8,-105.6,19,'bank'],[362.5,-77.7,15,'picnic'],[357.2,-44.9,318,'corner'],[336.8,-30.8,295,'log'],[298.5,-21.3,282,'bales'],[268.2,-9.4,300,'stone']]},
 {id:'heronwing',town:'Kestrel Basin',name:'Heron Wing Run',sort:'country',lvl:7,reward:900,req:{stamina:6,jump:6},at:[0,0],fences:[
  [226.6,252.3,109,'log'],[252.7,243.6,111,'brush'],[284.3,226.4,112,'ditch'],[315.7,218.9,86,'rails'],[340.1,234.4,23,'trunk'],[336.2,263,324,'stone'],[311,281.3,299,'gate'],[287.3,294.1,294,'corner'],[266.7,310.3,328,'coop'],[244.1,342.5,321,'bank'],[216.3,357.5,272,'woodpile'],[181.4,343.4,215,'ditch'],[172.8,323.5,192,'brush'],[175.4,292.8,162,'trunk'],[185.6,270.4,146,'stone']]},
 {id:'pinecone',town:'Hollowpeak',name:'Pinecone Path',sort:'country',lvl:8,reward:980,req:{stamina:6,jump:6},at:[0,0],fences:[
  [-209.8,-38.2,326,'log'],[-231.2,-16.6,308,'woodpile'],[-259.7,-4.8,269,'trunk'],[-291.8,-7.5,268,'brush'],[-324.4,-12.4,250,'corner'],[-350.5,-26.6,235,'ditch'],[-374.8,-48,218,'gate'],[-388.7,-77.3,192,'bank'],[-381.5,-106.6,139,'stone'],[-353.5,-120.8,89,'coop'],[-322.3,-115.4,81,'rails'],[-292.5,-110.9,82,'trunk'],[-259.2,-109.8,93,'corner'],[-227.6,-104.2,54,'bank'],[-209.3,-78.8,24,'log']]},
 {id:'morningdew',town:'Meadowlark Ranch',name:'Morning Dew Round',sort:'show',lvl:1,reward:170,at:[0,0],fences:[
  [4.7,-7.9,230,'vertical','leaf'],[-11.2,-5.8,330,'barrels','sun'],[-5,7.7,52,'flowers','berry'],[13.3,6.5,138,'planks','sky'],[13.4,-7.2,217,'vertical','sun'],[2,2.3,16,'brush','leaf'],[-5,-1.3,125,'gate','berry']]},
 {id:'quiltingbee',town:'Cottonwood',name:'Quilting Bee Stakes',sort:'show',lvl:4,reward:460,req:{jump:3},small:true,at:[-6,-116],fences:[
  [4.3,2.5,334,'vertical','plum'],[-2.8,5.1,50,'flowers','berry'],[-0.5,-2.9,286,'oxer','sky'],[-7.3,-10.6,107,'planks','sun'],[6.7,-10.8,73,'wall','clay'],[9.9,8.6,308,'gate','leaf'],[-10.5,7.2,253,'oxer','berry']]},
 {id:'goldensheaf',town:'Barleyfold',name:'Golden Sheaf Stakes',sort:'show',lvl:8,reward:980,req:{jump:7,agility:5},small:true,at:[206,-38],fences:[
  [-3.6,-10.4,264,'rustic','sun'],[-3.8,11.3,78,'oxer','leaf'],[-4.4,4,295,'vertical','clay'],[2.9,-2.1,54,'oxer','clay'],[8.2,3.1,73,'flowers','sun'],[9.9,-7.6,239,'wall','clay'],[-4.4,-3.1,325,'triple','sun'],[-17,2.6,276,'planks','leaf']]},
 {id:'paintedsands',town:'Coyote',name:'Painted Sands Derby',sort:'show',lvl:7,reward:880,req:{jump:6,stamina:5},field:true,at:[-170,260],fences:[
  [-14.4,-2.9,10,'rustic','clay'],[-8.3,-10.4,224,'oxer','clay'],[-23.5,-11,306,'barrels','sun'],[-18.4,6.8,56,'wall','clay'],[1.6,14.4,76,'vertical','night'],[7.7,3.6,211,'oxer','night'],[-5.8,-0.6,284,'planks','sun'],[7.9,-5.8,152,'water','sky'],[17.8,4.1,328,'flowers','clay'],[-16.2,13.8,302,'gate','sun'],[-27.5,19.8,303,'triple','clay']]},
 {id:'snowbell',town:'Hollowpeak',name:'Snowbell Derby',sort:'show',lvl:10,reward:1350,req:{jump:8,stamina:7},field:true,at:[-330,-120],fences:[
  [18.6,-2.8,1,'vertical','night'],[6.8,1.2,228,'oxer','sky'],[-12.2,-16,240,'brush','leaf'],[-16.1,-7,87,'wall','sky'],[-3.8,-13,147,'vertical','berry'],[5.7,-6.6,352,'oxer','berry'],[11.8,11.6,56,'planks','night'],[-2.2,14.5,277,'triple','sky'],[-16.7,16.9,277,'flowers','berry'],[-23.5,5.4,154,'water','sky'],[-5.2,-3.1,120,'gate','night'],[11.3,-17.1,113,'oxer','night']]},
 {id:'ladybird',town:'Meadowlark Ranch',name:'Ladybird Loop',sort:'country',lvl:1,reward:190,at:[0,0],fences:[
  [19.4,57.2,114,'log'],[41.1,53.4,90,'bales'],[61.8,55.4,78,'picnic'],[80.6,65.4,47,'gate'],[92,81.5,20,'brush'],[90.1,103.8,331,'barrels'],[74.3,116,288,'rails'],[53.6,114,249,'log'],[34.4,104.8,240,'log'],[18,91.2,216,'bales']]},
 {id:'thistledown',town:'Barleyfold',name:'Thistledown Trail',sort:'country',lvl:5,reward:600,req:{stamina:4,jump:4},at:[0,0],fences:[
  [165,-193.3,74,'log'],[194.3,-199.4,129,'cart'],[207.1,-224,168,'brush'],[211.1,-256.9,176,'rails'],[211.7,-287.8,183,'ditch'],[206,-311.8,213,'gate'],[175,-328.2,276,'stone'],[147.5,-309.5,334,'bales'],[144.3,-283.7,11,'coop'],[146.9,-252.6,346,'trunk'],[139.9,-227.6,357,'woodpile']]},
 {id:'acornalley',town:'Barleyfold',name:'Acorn Alley',sort:'country',lvl:7,reward:880,req:{stamina:6,jump:5},at:[0,0],fences:[
  [251.8,-189.9,207,'log'],[248.2,-218.1,162,'trunk'],[262.4,-238.2,128,'stone'],[281.8,-249.8,109,'woodpile'],[304.4,-255.4,103,'brush'],[334.6,-256.2,53,'gate'],[347.3,-244.4,43,'rails'],[363.8,-216.2,13,'ditch'],[365.2,-197.5,356,'bank'],[353.6,-178.9,300,'coop'],[329.5,-177.1,249,'trunk'],[312.7,-186.7,242,'cart'],[280.6,-184.5,287,'corner']]},
 {id:'emberrun',town:'Coyote',name:'Ember Canyon Run',sort:'country',lvl:8,reward:1020,req:{stamina:7,jump:6},at:[0,0],fences:[
  [-180.9,233.3,75,'log'],[-156.8,240,69,'stone'],[-126.7,264.9,16,'barrels'],[-130.5,296.5,327,'trunk'],[-157.5,312,274,'corner'],[-186.9,299.2,220,'ditch'],[-207.9,276.1,240,'gate'],[-239.7,270.7,260,'rails'],[-265.5,265.2,257,'coop'],[-298.2,246.3,208,'bank'],[-299.5,215.3,151,'woodpile'],[-272.9,197.9,100,'stone'],[-244.5,195,94,'corner'],[-206.3,215.9,43,'cart']]},
 {id:'skylark',town:'Kestrel Basin',name:'Skylark Marathon',sort:'country',lvl:10,reward:1450,req:{stamina:8,jump:7},at:[0,0],fences:[
  [40.1,314.9,111,'log'],[71.8,311.7,85,'brush'],[103.2,308,104,'coop'],[132.8,311.4,58,'bank'],[147.9,328.6,25,'ditch'],[143.7,367.3,327,'gate'],[125.1,388,312,'corner'],[96.4,408,294,'stone'],[65.2,412.3,267,'rails'],[33.9,407,255,'trunk'],[0.3,402.8,269,'woodpile'],[-29.2,401.3,266,'bales'],[-59.8,397.4,253,'gate'],[-83.3,382.4,236,'corner'],[-120.1,374.1,264,'cart'],[-147.5,365.7,240,'brush'],[-174.7,337.2,192,'ditch'],[-172.8,314.8,159,'barrels'],[-149.6,294.5,110,'coop'],[-120.4,290.9,79,'gate'],[-87.5,299.6,81,'bank'],[-65.1,302.4,81,'picnic'],[-29.3,318.9,56,'log'],[1.2,325.1,99,'stone']]},
 {id:'bluejay',town:'Cottonwood',name:'Blue Jay Stakes',sort:'show',lvl:7,reward:860,req:{jump:6,agility:5},small:true,at:[-6,-116],fences:[
  [-4.9,10.4,50,'vertical','sky'],[8,7.7,136,'brush','leaf'],[4,-8.6,268,'vertical','night'],[-3.1,-10.3,267,'oxer','sky'],[0.5,5.9,60,'wall','clay'],[15.3,5.2,146,'planks','sun'],[1,-2,310,'gate','sky'],[-8.1,4,310,'oxer','night'],[-6.7,-3.2,80,'flowers','berry']]},
 {id:'homestead',town:'Meadowlark Ranch',name:'Homestead Cup',sort:'show',lvl:8,reward:1000,req:{jump:7,agility:5},at:[0,0],fences:[
  [12.6,-7.2,205,'rustic','clay'],[-0.9,-7.6,312,'vertical','leaf'],[-8.6,3.3,338,'oxer','leaf'],[-14.5,-3.9,137,'barrels','sun'],[1.7,-14.1,93,'wall','clay'],[12,4.1,332,'planks','berry'],[-1.6,2.7,217,'triple','leaf'],[-5.7,11.2,71,'gate','clay'],[9,12.8,113,'flowers','sun'],[4.7,6.9,338,'oxer','berry']]},
 {id:'cattail',town:'Kestrel Basin',name:'Cattail Derby',sort:'show',lvl:9,reward:1180,req:{jump:7,stamina:6},field:true,at:[30,340],fences:[
  [15.6,-0.6,166,'brush','leaf'],[9.4,-12.7,233,'vertical','plum'],[-8.2,-10,325,'oxer','plum'],[-19.7,9.8,16,'water','sky'],[1.4,1.8,140,'planks','leaf'],[21.9,3.1,36,'wall','clay'],[15.7,14.2,272,'vertical','sun'],[-1,14.1,255,'oxer','sun'],[-9.6,-0.8,168,'triple','plum'],[-5.6,7,68,'flowers','berry'],[1.7,-9.6,210,'rustic','leaf']]},
 {id:'orchardlane',town:'Barleyfold',name:'Orchard Lane Derby',sort:'show',lvl:9,reward:1240,req:{jump:8,stamina:6},field:true,at:[380,-70],fences:[
  [-0.4,-13.3,83,'rustic','sun'],[18.9,-3.8,51,'gate','berry'],[-7.3,7,260,'flowers','berry'],[-16.3,6.6,37,'vertical','leaf'],[4.6,-8.4,132,'oxer','leaf'],[4.8,4.8,301,'wall','clay'],[13,8.3,161,'barrels','sun'],[1.8,-1.6,272,'water','sky'],[4.8,-18.6,90,'vertical','berry'],[18.9,-18.7,91,'oxer','berry'],[29.1,-7.8,0,'triple','sun'],[20.3,3.5,289,'brush','leaf'],[9.1,19.1,12,'planks','night']]},
 {id:'dandelion',town:'Meadowlark Ranch',name:'Dandelion Dash',sort:'country',lvl:2,reward:280,at:[0,0],fences:[
  [-125.7,-26.4,171,'log'],[-125,-53.9,185,'bales'],[-128.6,-77.5,194,'brush'],[-145.3,-102.9,242,'gate'],[-172.8,-106.3,289,'rails'],[-194.4,-89.6,329,'cart'],[-199.7,-62.3,358,'coop'],[-200.3,-42.3,357,'trunk'],[-188.4,-0.8,49,'picnic'],[-174.2,8.6,64,'stone'],[-142.4,6.2,125,'barrels']]},
 {id:'bluebell',town:'Kestrel Basin',name:'Bluebell Wander',sort:'country',lvl:3,reward:360,req:{jump:2},at:[0,0],fences:[
  [151,215.7,83,'log'],[170.7,225.7,43,'picnic'],[179.6,253,353,'brush'],[175.5,268.9,340,'bales'],[158.5,292.1,302,'gate'],[133.2,296.7,257,'barrels'],[113.5,281.8,213,'rails'],[108.4,265.1,182,'coop'],[119.6,226.5,137,'log']]},
 {id:'cottontail',town:'Cottonwood',name:'Cottontail Chase',sort:'country',lvl:6,reward:740,req:{stamina:5,jump:4},at:[0,0],fences:[
  [-77.9,-138,288,'log'],[-96.1,-133,282,'brush'],[-121.7,-130.9,258,'stone'],[-143.5,-146.6,212,'ditch'],[-146.6,-174.5,166,'rails'],[-133.7,-195.2,137,'trunk'],[-113.6,-212.9,124,'gate'],[-83.9,-219.3,78,'coop'],[-62.8,-211.3,62,'corner'],[-43.5,-193.5,32,'woodpile'],[-39.6,-167.6,344,'bank']]},
 {id:'roadrunner',town:'Coyote',name:'Roadrunner Derby',sort:'show',lvl:10,reward:1380,req:{jump:8,stamina:6},field:true,at:[-220,320],fences:[
  [-19,4.5,196,'rustic','clay'],[-1.9,11.2,27,'vertical','sun'],[15.4,7.5,152,'wall','clay'],[8.1,-9.2,219,'vertical','clay'],[-4,-16.1,247,'oxer','clay'],[-18.8,-15.9,303,'barrels','night'],[-16.5,-3.3,72,'water','sky'],[0.1,4.2,72,'planks','sun'],[18.5,17.2,52,'vertical','night'],[25.7,7.4,202,'oxer','sun'],[23.3,-5.7,194,'triple','clay'],[18,-18.9,224,'gate','night']]},
 {id:'longacre',town:'Barleyfold',name:'Long Acre Gallop',sort:'country',lvl:9,reward:1200,req:{stamina:7,jump:6},at:[0,0],fences:[
  [281.2,-19.2,115,'log'],[308.8,-33,131,'bales'],[328,-58.7,138,'cart'],[355.5,-72.8,105,'rails'],[385.2,-68.7,52,'brush'],[407.7,-38.5,28,'gate'],[417.5,-15.6,17,'ditch'],[418,16.1,341,'coop'],[400.3,39.8,298,'stone'],[368.1,43.5,270,'woodpile'],[329.7,52,268,'barrels'],[309,48.8,258,'trunk'],[277,38.2,239,'corner'],[260,13.9,186,'log']]},
 {id:'timberline',town:'Hollowpeak',name:'Timberline Trail',sort:'country',lvl:10,reward:1400,req:{stamina:8,jump:7},at:[0,0],fences:[
  [-260.3,-220.8,201,'log'],[-269.4,-241.8,199,'trunk'],[-280,-271,222,'woodpile'],[-313.6,-279.7,286,'stone'],[-335.6,-260.6,332,'gate'],[-345,-239.6,342,'brush'],[-358.3,-214.3,317,'corner'],[-377.7,-190.7,334,'ditch'],[-375.9,-162,30,'rails'],[-343.5,-147.5,97,'bank'],[-325.8,-151.7,106,'log'],[-294.2,-161.7,113,'coop'],[-270.2,-179.1,138,'trunk']]}
];
