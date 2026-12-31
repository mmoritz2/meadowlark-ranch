/* Bridle and resting rein for a horse with a long loose mane (geometry.userData.nativeReinOverMane).
 *
 * The headstall runs up behind the ear and over the poll, on the skin and in one curve, and goes in under the
 * mane there. The resting rein is one soft loop: from the bit through the air to the side of the neck, up the
 * neck under the hair to the crest in front of the withers, where the mane covers its end. All lines are drawn
 * on the horse as it stands, in the metres of its mount; the caller lays them on the skeleton. */
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};

/** The mesh of loose hair that hangs over the neck, or null. */
export function longManeOf(scene){let found=null;scene?.traverse(o=>{if(!found&&Number(o.geometry?.userData?.nativeReinOverMane)>0)found=o;});return found;}

/** Finds the skin under a point: where, and which way it looks there, averaged over a finger's width. */
export function skinFinder(...args){return toTheEnd(skinFinderSteps(...args));}
export function* skinFinderSteps(THREE,points,triangles,wanted){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),face=new THREE.Triangle(),at=V(),size=.05,cells=new Map(),key=(x,y,z)=>((x+4096)*8192+y+4096)*8192+z+4096,cell=v=>Math.floor(v/size),{min,max}=Math;
 for(let n=0;n<triangles.length;n++){if(n%2500===2499)yield;const ids=triangles[n];if(!ids.every(wanted))continue;const a=points[ids[0]],b=points[ids[1]],c=points[ids[2]],
   x1=cell(max(a.x,b.x,c.x)),y0=cell(min(a.y,b.y,c.y)),y1=cell(max(a.y,b.y,c.y)),z0=cell(min(a.z,b.z,c.z)),z1=cell(max(a.z,b.z,c.z));
  for(let x=cell(min(a.x,b.x,c.x));x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){const k=key(x,y,z),had=cells.get(k);if(had)had.push(n);else cells.set(k,[n]);}}
 return (p,reach=.10)=>{
  const seen=new Set(),r=Math.ceil(reach/size),cx=cell(p.x),cy=cell(p.y),cz=cell(p.z),normal=V(),best={distance:Infinity,point:V()};
  for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)for(let z=-r;z<=r;z++)for(const n of cells.get(key(cx+x,cy+y,cz+z))||[]){
   if(seen.has(n))continue;seen.add(n);const ids=triangles[n];face.set(points[ids[0]],points[ids[1]],points[ids[2]]);face.closestPointToPoint(p,at);const d=at.distanceTo(p);
   if(d<best.distance){best.distance=d;best.point.copy(at);}
  }
  if(best.distance>reach)return null;
  for(const n of seen){const ids=triangles[n];face.set(points[ids[0]],points[ids[1]],points[ids[2]]);face.closestPointToPoint(best.point,at);const w=Math.exp(-((at.distanceTo(best.point)/.022)**2));if(w>.01){const f=face.getNormal(V());normal.addScaledVector(f,w*face.getArea());}}
  if(!normal.lengthSq())return null;best.normal=normal.normalize();return best;
 };
}
const toTheEnd=steps=>{let at;do at=steps.next();while(!at.done);return at.value;};
const soften=(line,times,from=1)=>{for(let k=0;k<times;k++){const old=line.map(p=>p.clone());for(let i=from;i<line.length-1;i++)line[i].copy(old[i]).multiplyScalar(.5).addScaledVector(old[i-1],.25).addScaledVector(old[i+1],.25);}return line;};
function even(THREE,line,count){return new THREE.CatmullRomCurve3(line,false,'centripetal').getSpacedPoints(count-1);}

/**
 * points, triangles: the standing skin; ears: base of each ear; cheek(side): where the cheek strap begins.
 * Returns one line from cheek to cheek over the poll. It is a strap pulled tight: the tightest line round the
 * section of the head just behind the ears, so it has no corner and stands off nowhere.
 */
export function headstallLine({THREE,points,triangles,isEar,ears,cheek,lift=.0085,behind=.042,count=61}){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),middle=ears[0].clone().add(ears[1]).multiplyScalar(.5),ends=[cheek(-1),cheek(1)];
 const across=ends[1].clone().sub(ends[0]).normalize(),poll=V(middle.x,middle.y+.04,middle.z-behind),up=poll.clone().sub(ends[0]);up.addScaledVector(across,-up.dot(across)).normalize();const normal=V().crossVectors(across,up);
 const flat=p=>{const q=p.clone().sub(ends[0]);return [q.dot(across),q.dot(up)];},cut=[[0,0],flat(ends[1])],width=cut[1][0],e0=ends[0],off=points.map(p=>(p.x-e0.x)*normal.x+(p.y-e0.y)*normal.y+(p.z-e0.z)*normal.z);
 // First whether the cut goes through it at all: hardly any does, and asking about the ears takes longer.
 for(const ids of triangles){const s=off[ids[0]]<0;if(s===(off[ids[1]]<0)&&s===(off[ids[2]]<0)||ids.some(isEar))continue;for(let k=0;k<3;k++){const i=ids[k],j=ids[(k+1)%3];if((off[i]<0)===(off[j]<0))continue;const p=flat(points[i].clone().lerp(points[j],off[i]/(off[i]-off[j])));if(p[1]>.01&&p[1]<.45&&p[0]>-.08&&p[0]<width+.08)cut.push(p);}}
 // Upper half of the convex outline, from the left cheek to the right one.
 cut.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),hull=[];for(const p of cut){while(hull.length>1&&turn(hull.at(-2),hull.at(-1),p)>=0)hull.pop();hull.push(p);}
 const left=cut.filter(p=>p[0]<0&&p[1]>0),right=cut.filter(p=>p[0]>width&&p[1]>0);if(left.length)hull.unshift([0,0]);if(right.length)hull.push(flat(ends[1]));
 const at=p=>ends[0].clone().addScaledVector(across,p[0]).addScaledVector(up,p[1]),line=hull.filter((p,i)=>!i||Math.hypot(p[0]-hull[i-1][0],p[1]-hull[i-1][1])>.002).map(at);
 // Even steps along the straight pieces, then rounded; a curve through uneven corners would swing out.
 const length=[0];for(let i=1;i<line.length;i++)length.push(length[i-1]+line[i].distanceTo(line[i-1]));const steps=count*2,path=[];for(let i=0,k=1;i<=steps;i++){const d=length.at(-1)*i/steps;while(k<line.length-1&&length[k]<d)k++;path.push(line[k-1].clone().lerp(line[k],clamp((d-length[k-1])/Math.max(1e-6,length[k]-length[k-1]))));}
 const out=path.map((p,i)=>V().crossVectors(path[Math.min(steps,i+2)].clone().sub(path[Math.max(0,i-2)]),normal).normalize());const inside=middle.clone();inside.y-=.12;for(let i=0;i<=steps;i++){if(out[i].dot(path[i].clone().sub(inside))<0)out[i].negate();path[i].addScaledVector(out[i],lift*smooth(0,.16,i/steps)*smooth(1,.84,i/steps));}
 soften(path,14);return even(THREE,path,count);
}

/**
 * One side of the resting rein, from the bit to the crest. crestZ: where it goes up to it; sag: how low the
 * loop hangs under a straight line, lowest where the first locks fall over it, so that it goes in under them level
 * and climbs unseen. Returns the middle line, the outward side at each point, and `under`: how far
 * along (0..1) the hair begins to cover it, or 1.
 */
export function restingReinLine(o){return toTheEnd(restingReinSteps(o));}
export function* restingReinSteps({THREE,points,triangles,skin=skinFinder(THREE,points,triangles,()=>true),hair=[],bit,side,crestZ,sag=.21,lift=.010,count=49}){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
 // The top of the neck there, found from above. Under a thick mane the loop ends a hand's breadth below it.
 let top=V(0,-9,crestZ);for(const p of points)if(Math.abs(p.z-crestZ)<.035&&Math.abs(p.x)<.06&&p.y>top.y)top=V(p.x,p.y,crestZ);
 // Only what lies beside the way of the strap is looked through again and again.
 const from=Math.min(bit.z,top.z)-.04,to=Math.max(bit.z,top.z)+.04,beside=points.filter(p=>p.x*side>0&&p.z>from&&p.z<to),loose=hair.filter(h=>h.z>from&&h.z<to);yield;
 const width=(y,z)=>{let w=null;for(const p of beside){const d=((p.y-y)**2+(p.z-z)**2)/(.036**2);if(d<1&&p.x*side>0)w=Math.max(w??0,p.x*side);}return w;};
 const n=count*2,rough=[],wide=[],end=top.y-.055;
 for(let i=0;i<=n;i++){const t=i/n,y=mix(bit.y,end,t)-sag*4*t*(1-t)*(1-.80*(1-2*t)),z=mix(bit.z,top.z,t);wide.push(width(y,z));rough.push(V(0,y,z));if(i%24===23)yield;}
 // It passes beside the neck and lands on its side, not on the windpipe in front.
 let first=n;for(let i=n;i>0&&wide[i]!==null;i--)first=i;const broad=Math.max(...wide.slice(first,Math.min(n,first+Math.round(n*.3))));let land=first;while(land<n&&wide[land]<broad*.80)land++;
 const x=rough.map((p,i)=>i>=land?wide[i]+lift:mix(bit.x*side,wide[land]+lift*1.5,smooth(0,.8,i/land)));
 for(let i=0;i<land;i++)if(wide[i]!==null)x[i]=Math.max(x[i],wide[i]+lift*1.6);
 for(let k=0;k<14;k++){const o=x.slice();for(let i=1;i<n;i++)x[i]=Math.max((o[i-1]+2*o[i]+o[i+1])/4,i>=land?wide[i]+lift*.6:-9);}
 for(let i=0;i<=n;i++)rough[i].x=side*x[i];rough[0].copy(bit);
 for(let i=land+2;i<=n;i++){const s=skin(rough[i]);if(s)rough[i].copy(s.point).addScaledVector(s.normal,lift);if(i%12===11)yield;}
 soften(rough,11);let path=even(THREE,rough,count);path[0].copy(bit);
 const outward=[];for(const p of path){const s=skin(p,.05),free=V(side,.15,0).normalize();outward.push(s?free.lerp(s.normal,smooth(.05,.015,s.distance)).normalize():free);if(outward.length%16===0)yield;}
 // Under the mane it is gone, from where the hair closes over it for good: looked for from the crest downwards, so that a
 // parting between two locks lower down does not cut it off. Hair counts within three centimetres outside it.
 let under=1;const near=i=>{let c=0;for(const h of loose)if(Math.abs(h.y-path[i].y)<.03&&Math.abs(h.z-path[i].z)<.022&&(h.x-path[i].x)*side>-.02)c++;return c>2;};
 {let i=count-4;while(i>count*.25&&(near(i)||near(i-1)))i--;if(i<count-7)under=(i+4.5)/(count-1);}
 // Where no hair hides its end (or only the last inch of it) it goes on over the crest, to the buckle that joins it to the other rein.
 let far=land/n;const thin=under<1&&under>.86;if(thin)under=1;if(under===1){const long=[...path],end0=path[count-1],crown=skin(V(0,top.y,top.z-.012),.14),top1=crown?crown.point.clone().addScaledVector(crown.normal,lift*(thin?1.1:.3)).setX(side*(thin?-.006:.010)):V(side*.006,top.y,top.z-.012),high=lift*(thin?2:1.1);let l=0;for(let i=1;i<count;i++)l+=path[i].distanceTo(path[i-1]);
  for(let i=1;i<=7;i++){const a=i/7*Math.PI/2,p=V(mix(top1.x,end0.x,Math.cos(a)),mix(end0.y,top1.y,Math.sin(a)),mix(end0.z,top1.z,i/7)),s=i<7?skin(p,.08):null;if(s&&s.point.y>end0.y-.01&&s.point.x*side>-.004)p.copy(s.point).addScaledVector(s.normal,high);long.push(p);}
  soften(long,4);let more=0;for(let i=count;i<long.length;i++)more+=long[i].distanceTo(long[i-1]);path=even(THREE,long,count);path[0].copy(bit);far*=l/(l+more);
  outward.length=0;path.forEach((p,i)=>{const s=skin(p,.05),free=V(side,.15,0).normalize();outward.push(s?free.lerp(s.normal,i>count*.82?1:smooth(.05,.015,s.distance)).normalize():free);});if(crown)outward[count-1].copy(crown.normal);else outward[count-1].set(0,1,0);}
 return {path,outward,under,land:far};
}
