/* Where the posts stand. The lines are the paths this land really has (the worn tracks of
   the home basin and the roads past the old fence), read from the running game, so a post
   always follows the road that is there. Every place is asked for before it is used:
   no post in water, in a wall, in a trunk, on another road or on a slope. */
export const PLAN=[
 {id:'home',name:'The Home Lane',from:'the ranch',to:'Cottonwood',spacing:11,side:1},
 {id:'barley',name:'The Barley Road',from:'Cottonwood',to:'Barleyfold',spacing:14.5,side:-1},
 {id:'pines',name:'The Dark Pines',from:'the ranch',to:'the pines',spacing:12.5,side:1},
 {id:'peak',name:'The Climb',from:'the pines',to:'Hollowpeak',spacing:14.5,side:-1},
 {id:'falls',name:'The Last Lights',from:'Hollowpeak',to:'the falls',spacing:11,side:1},
];
const hyp=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
export function lengthOf(line){let n=0;for(let i=1;i<line.length;i++)n+=hyp(line[i][0],line[i][1],line[i-1][0],line[i-1][1]);return n;}
/* A point s metres along a line, and the way the line runs there. */
export function along(line,s){let left=Math.max(0,s);for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],d=hyp(a[0],a[1],b[0],b[1]);if(left<=d||i===line.length-1){const t=d?Math.min(1,left/d):0;return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,tx:d?(b[0]-a[0])/d:0,tz:d?(b[1]-a[1])/d:1};}left-=d;}return {x:line[0][0],z:line[0][1],tx:0,tz:1};}
/* Even steps along a line, corners rounded the way a horse would ride them. */
export function even(line,step=1.5,rounds=6){
 const n=Math.max(2,Math.round(lengthOf(line)/step)),out=[];for(let i=0;i<=n;i++){const p=along(line,lengthOf(line)*i/n);out.push([p.x,p.z]);}
 for(let k=0;k<rounds;k++)for(let i=1;i<out.length-1;i++)for(const c of [0,1])out[i][c]+=((out[i-1][c]+out[i+1][c])/2-out[i][c])*.5;return out;
}
const nearest=(line,x,z)=>{let best=0,bd=1e9;line.forEach((p,i)=>{const d=hyp(p[0],p[1],x,z);if(d<bd){bd=d;best=i;}});return best;};
/* The piece of a line between the points closest to a and b, in that order. */
export function piece(line,a,b){const i=nearest(line,...a),j=nearest(line,...b);return i<=j?line.slice(i,j+1).map(p=>[p[0],p[1]]):line.slice(j,i+1).reverse().map(p=>[p[0],p[1]]);}
export function join(...parts){const out=[];for(const part of parts)for(const p of part){const q=out[out.length-1];if(!q||hyp(q[0],q[1],p[0],p[1])>.4)out.push([p[0],p[1]]);}return out;}
/* The worn track that runs from a to b, whichever way round it was drawn. */
export function trackBetween(lines,a,b,slack=14){
 let best=null,bd=slack;for(const l of lines){if(!l?.length)continue;const p=piece(l,a,b),d=hyp(...p[0],...a)+hyp(...p[p.length-1],...b);if(p.length>1&&d<bd){bd=d;best=p;}}return best||[a.slice(),b.slice()];
}
/* The five stretches as lines. ground: the worn tracks; roads: {id: points} of the outer roads. */
export function roadLines({ground=[],roads={}}={}){
 const G=(a,b)=>trackBetween(ground,a,b),fell=roads.highfell||[[-31,-61],[-52,-80],[-74,-104],[-97,-130],[-120,-156],[-141,-182],[-155,-201]],snow=roads.frostpine||[[-160,-215],[-187,-236]];
 const top=fell[fell.length-1],foot=fell[0];
 const lines={
  home:join(G([1,-22],[2,-31]),G([2,-31],[39,-39]),[[44,-45.5],[49.5,-52]]),
  barley:G([53,-57],[214,-105]),
  pines:join(G([2,-31],[-30,-58]),[[foot[0],foot[1]]],piece(fell,foot,[-74,-104])),
  peak:piece(fell,[-76,-106],top),
  // on past the village, round the pool, to where the water can be seen coming down
  falls:join([[top[0],top[1]]],piece(snow,snow[0],[-185,-235])),
 };
 for(const k in lines)lines[k]=even(lines[k]);return lines;
}
/* Posts along one line: on alternating sides, each on the first good spot near its place.
   room(x,z,p) says how good a spot is: 1 or more is free, below 1 it is the more crowded the
   smaller, 0 is never allowed (water, a wall, a road). How many posts there are depends on
   the road alone, so a light always belongs to the same place. */
export function placePosts(line,{spacing=14,side=1,offset=3.25,room=()=>1,ends=[5,3]}={}){
 const L=lengthOf(line),n=Math.max(2,Math.round((L-ends[0]-ends[1])/spacing)+1),posts=[];
 for(let k=0;k<n;k++){
  const s0=ends[0]+(L-ends[0]-ends[1])*k/(n-1),want=(k%2?-1:1)*side;let found=null,best=0;
  search:for(const ds of [0,1.2,-1.2,2.4,-2.4,3.6,-3.6,4.8,-4.8,6,-6])for(const [sd,off] of [[want,offset],[want,offset+.5],[want,offset-.3],[want,offset+1.1],[-want,offset],[-want,offset+.6]]){
    const s=Math.min(L-.5,Math.max(.5,s0+ds)),p=along(line,s),x=p.x-p.tz*off*sd,z=p.z+p.tx*off*sd;
    if(posts.some(q=>hyp(q[0],q[1],x,z)<spacing*.42))continue;
    const good=Number(room(x,z,p));if(!(good>best))continue;
    // local +X, the arm, points across at the road
    best=good;found=[x,z,Math.atan2(-(p.z-z),p.x-x),p.x,p.z,s];if(good>=1)break search;
  }
  if(found)posts.push(found);
 }
 return posts;
}
export function distanceToLine(line,x,z){let best=1e9;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,hyp(a[0]+dx*t,a[1]+dz*t,x,z));}return best;}
/* The place for the hay: an open piece of meadow beside the lower end of the herd's road.
   open(x,z) is 0 where nobody can stand. The herd leaves the road, crosses the grass and
   finds two heaps; the rider waits on the far side and sees them come. */
export function findMeadow(road,{open=()=>1,heightAt=()=>0,path=()=>99,near=[2,-34],from=6,to=60}={}){
 const L=lengthOf(road);let best=null;
 for(let back=from;back<=to;back+=3)for(const turn of [.35,.6,.9,1.2,-.35,-.6,-.9,-1.2,0])for(const reach of [9,13,18]){
  const p=along(road,L-back),q=along(road,L-back-3),h=Math.atan2(p.x-q.x,p.z-q.z)+turn,d=[Math.sin(h),Math.cos(h)],E=[p.x+d[0]*reach,p.z+d[1]*reach];
  const C=[E[0]+d[0]*12,E[1]+d[1]*12];let free=0,all=0,bad=false;const y=heightAt(C[0],C[1]);
  for(let r=0;r<=10&&!bad;r+=2.5)for(let a=0;a<(r?14:1);a++){const x=C[0]+Math.cos(a*Math.PI/7)*r,z=C[1]+Math.sin(a*Math.PI/7)*r,o=open(x,z);all++;if(!(o>0)&&r<8.6||Math.abs(heightAt(x,z)-y)>.9+r*.09){bad=true;break;}free+=Math.min(1,o);}
  if(bad)continue;for(let s=2;s<reach;s+=2)if(!(open(p.x+d[0]*s,p.z+d[1]*s)>0)){bad=true;break;}if(bad)continue;
  for(const s of [-1,1]){const n=[d[1]*s,-d[0]*s];if(path(E[0]+d[0]*10.5-n[0]*2.4,E[1]+d[1]*10.5-n[1]*2.4)<1.7||path(E[0]+d[0]*16+n[0]*1.6,E[1]+d[1]*16+n[1]*1.6)<1.7)continue;const R=[C[0]+d[0]*1.2+n[0]*8,C[1]+d[1]*1.2+n[1]*8];if(!(open(...R)>0))continue;
   const score=free/all*10-hyp(C[0],C[1],near[0],near[1])*.12-Math.abs(turn)*1.2-reach*.06;if(!best||score>best.score)best={score,back,p,d,n,E,C,R,side:s};}
 }
 if(!best)return null;const {p,d,n,E,C,R}=best,up=Math.min(L-best.back,62),lead=[];for(let s=L-best.back-up;s<=L-best.back-2;s+=2.5){const q=along(road,s);lead.push([q.x,q.z]);}
 const heaps=[{x:E[0]+d[0]*10.5-n[0]*2.4,z:E[1]+d[1]*10.5-n[1]*2.4,r:1.1},{x:E[0]+d[0]*16-n[0]*-1.6,z:E[1]+d[1]*16-n[1]*-1.6,r:1.1}],look=[E[0]+d[0]*5,E[1]+d[1]*5];
 return {road:[...lead,[p.x+d[0]*2,p.z+d[1]*2],E],heaps,rider:{x:R[0],z:R[1],heading:Math.atan2(look[0]-R[0],look[1]-R[1])},centre:C,score:best.score,watch:Math.max(12,up-14),side:best.side};
}
/* The place that was looked for by hand: the open meadow in the crook of the road, where the
   rider sees the lights coming down from the pines. Null when something was built there. */
export const HAY={leave:[-21,-49],enter:[-12,-48],heaps:[[-6.1,-40.5],[-.9,-47]],rider:[1.6,-42.2],look:[-5.7,-45.3]};
export function meadowAt(road,{open=()=>1}={},site=HAY){
 const {leave,enter,heaps,rider,look}=site;for(const [x,z] of [enter,rider,...heaps])if(!(open(x,z)>0))return null;
 for(let k=1;k<6;k++)if(!(open(leave[0]+(enter[0]-leave[0])*k/6,leave[1]+(enter[1]-leave[1])*k/6)>0)||!(open(enter[0]+(heaps[0][0]-enter[0])*k/8,enter[1]+(heaps[0][1]-enter[1])*k/8)>0))return null;
 const line=even(road,1),i=nearest(line,...leave);if(hyp(...line[i],...leave)>4)return null;const lead=[];let run=0;
 for(let k=i-1;k>=0&&run<52;k--){run+=hyp(...line[k],...line[k+1]);if(run>2.5)lead.unshift(line[k]);}
 if(run<24)return null;const thin=lead.filter((_,k)=>k%3===0||k===lead.length-1),centre=[(heaps[0][0]+heaps[1][0])/2,(heaps[0][1]+heaps[1][1])/2];
 return {road:[...thin,leave,enter],heaps:heaps.map(h=>({x:h[0],z:h[1],r:1.1})),rider:{x:rider[0],z:rider[1],heading:Math.atan2(look[0]-rider[0],look[1]-rider[1])},centre,score:99,watch:Math.max(12,Math.min(run,52)-14),side:1};
}
