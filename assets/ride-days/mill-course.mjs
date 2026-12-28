/* Where the mill run is laid out: a track of three straights and two bends, seven places on it for the things that move, and
   the words. The middle line is measured once; everything else asks it for a point so many metres along. */
export const STEP=.5,ROPE=3.02;            // from the middle line to the ropes
export const START_AT=5,GATE=9,SPARE_AT=107,SPARE_SIDE=-1;      // metres along; the pole with the spare ribbon stands outside the second bend
/* three rows in the meadow south of the yard, eleven and a half metres apart, between the building plots at (31,36) and (-40,56) */
const MID=-4.4,X=20,ROWS=[34,45.5,57],BEND=5.75,row=(z,d)=>[-1,-.6,-.2,.2,.6,1].map(k=>[MID+k*X*d,z]),bend=(z,d)=>[-60,-30,0,30,60].map(a=>[MID+d*(X+Math.cos(a*Math.PI/180)*BEND),z+Math.sin(a*Math.PI/180)*BEND]);
export const TRACK=[...row(ROWS[0],1),...bend(ROWS[0]+BEND,1),...row(ROWS[1],-1),...bend(ROWS[1]+BEND,-1),...row(ROWS[2],1)];
export const SLOTS=[19,33,63.5,78,92.5,122,137];
/** ground that is kept free of trees and tall flowers: both sides of every row, and the bends */
export const MILL_TRACKS=[...ROWS.flatMap(z=>[-2.4,2.4].map(o=>[[MID-X-1,z+o],[MID+X+1,z+o]])),...[[ROWS[0]+BEND,1],[ROWS[1]+BEND,-1]].map(([z,d])=>[[MID+d*X,z-BEND],...bend(z,d),[MID+d*X,z+BEND]])];
/** a line through points, bends round: [[x,z],…] -> evenly measured */
export function measure(points){
 const P=[],n=points.length;for(let i=0;i<n-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(n-1,i+2)];for(let k=0;k<24;k++){const f=k/24,g=f*f,h=g*f;P.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*g+(3*b[j]-a[j]-3*c[j]+d[j])*h)));}}P.push(points[n-1]);
 const out=[];let left=0,len=0;for(let i=0;i<P.length-1;i++){const [ax,az]=P[i],[bx,bz]=P[i+1],l=Math.hypot(bx-ax,bz-az);while(left<l){const k=left/l;out.push([ax+(bx-ax)*k,az+(bz-az)*k]);left+=STEP;}left-=l;len+=l;}out.push(points[n-1]);
 const M=out.length,yaw=out.map((p,i)=>{const a=out[Math.max(0,i-1)],b=out[Math.min(M-1,i+1)];return Math.atan2(b[0]-a[0],b[1]-a[1]);});
 /** the place s metres along, `side` metres to the left of the middle */
 const at=(s,side=0)=>{const q=Math.min(M-1.001,Math.max(0,s/STEP)),i=q|0,f=q-i,a=out[i],b=out[i+1],t=Math.atan2(Math.sin(yaw[i])*(1-f)+Math.sin(yaw[i+1])*f,Math.cos(yaw[i])*(1-f)+Math.cos(yaw[i+1])*f);return {x:a[0]+(b[0]-a[0])*f+Math.cos(t)*side,z:a[1]+(b[1]-a[1])*f-Math.sin(t)*side,yaw:t};};
 /** how far along somebody is and how far to the left; looks only near `from` when it is given */
 const near=(x,z,from=null,reach=14)=>{let best=1e9,s=0;const a=from===null?0:Math.max(0,Math.floor((from-reach)/STEP)),b=from===null?M-1:Math.min(M-1,Math.ceil((from+reach)/STEP));for(let i=a;i<=b;i++){const d=(out[i][0]-x)**2+(out[i][1]-z)**2;if(d<best){best=d;s=i;}}const t=yaw[s],dx=x-out[s][0],dz=z-out[s][1];return {s:s*STEP+dx*Math.sin(t)+dz*Math.cos(t),side:dx*Math.cos(t)-dz*Math.sin(t)};};
 return {points:out,length:(M-1)*STEP,at,near};
}
export const WORDS={
 names:{sacks:'Swinging sacks',arms:'The turning gate',sail:'The little mill',barrel:'The rolling barrel',splash:'The buckets',alley:'The crooked alley',hop:'The bales'},
 how:{sacks:'Go when they swing apart',arms:'Ride along with the arm',sail:'Go when a sail has passed',barrel:'Hop over it or let it pass',splash:'Go when they tip back up',alley:'Slowly round the corners',hop:'Jump!'},
 bump:{sacks:['Pfff! Flour everywhere.','That sack was heavier than it looks.'],arms:['Round it goes, and you with it!','The gate says no.'],sail:['The mill says hello.','Whoosh! That was a sail.'],barrel:['Rumble, bump!','The barrel had the right of way.'],splash:['Splash! Now you are both clean.','That was cold.'],alley:['The sacks lean over to look at you.','A tight corner!'],hop:['Straw in the mane!','The bales did not move aside.']},
 lost:['A ribbon flies off.','Another ribbon is gone.','That was the last ribbon.'],start:'Three ribbons on the saddle. Bring them home!',spare:'A ribbon hangs on the pole. Ride past it and take it back.',found:'You have a ribbon back!',home:'To the finish',wait:'The mill run waits for you.'};
