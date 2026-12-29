/* The way to somebody: round houses and through gates, so that an arrow never points at a fence.
   open(x,z) says whether a horse has room there. The search is done in small helpings, a few hundred steps a frame.
   Only numbers here, so node can test it. */
const STEP=1.2,SIDE=2048,HALF=1024,ROOT2=Math.SQRT2;
export function clearLine(open,ax,az,bx,bz,step=.55){const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/step));for(let i=1;i<=n;i++)if(!open(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true;}
/** search().work(n) → null: not yet, false: there is no way, or the corners [[x,z],…] with the goal as the last one */
export function search(open,from,to,{near=3.4,most=30000}={}){
 const key=(i,j)=>(i+HALF)*SIDE+(j+HALF),X=i=>from[0]+i*STEP,Z=j=>from[1]+j*STEP,free=new Map(),
  /* room is asked for places and for the middles between two of them, so everything is counted in half steps */
  room=(i,j)=>{const k=(i+SIDE)*SIDE*2+j+SIDE;let v=free.get(k);if(v===undefined)free.set(k,v=(!i&&!j)||!!open(X(i/2),Z(j/2)));return v;};
 const heap=[],put=(f,k)=>{let i=heap.length;heap.push([f,k]);while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}},take=()=>{const top=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let i=0;for(;;){let s=i;for(const c of [2*i+1,2*i+2])if(c<heap.length&&heap[c][0]<heap[s][0])s=c;if(s===i)break;[heap[s],heap[i]]=[heap[i],heap[s]];i=s;}}return top;};
 const cost=new Map([[key(0,0),0]]),back=new Map(),done=new Set(),gi=(to[0]-from[0])/STEP,gj=(to[1]-from[1])/STEP,guess=(i,j)=>{const a=Math.abs(gi-i),b=Math.abs(gj-j);return Math.max(a,b)+(ROOT2-1)*Math.min(a,b);};put(guess(0,0),key(0,0));let count=0;
 const finish=k=>{const raw=[];for(let q=k;q!==undefined;q=back.get(q))raw.push([X(Math.floor(q/SIDE)-HALF),Z(q%SIDE-HALF)]);raw.reverse();
  /* pull the string tight: from each corner straight on to the farthest place one can see */
  let out=raw;for(let round=0;round<2;round++){const next=[out[0]];let i=0;while(i<out.length-1){let j=out.length-1;while(j>i+1&&!clearLine(open,...out[i],...out[j]))j-=Math.max(1,(j-i)>>3);next.push(out[j]);i=j;}out=next;}
  out=out.slice(1,-1);out.push([to[0],to[1]]);return out;};
 return {get count(){return count;},work(n=500){
  while(n-->0){if(!heap.length||count>=most)return false;const k=take()[1];if(done.has(k)){n++;continue;}done.add(k);count++;const i=Math.floor(k/SIDE)-HALF,j=k%SIDE-HALF,g=cost.get(k);
   if(Math.hypot(X(i)-to[0],Z(j)-to[1])<near)return finish(k);
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b||Math.abs(i+a)>=HALF-1||Math.abs(j+b)>=HALF-1||!room(2*i+2*a,2*j+2*b)||!room(2*i+a,2*j+b)||a&&b&&!(room(2*i+2*a,2*j)&&room(2*i,2*j+2*b)))continue;const q=key(i+a,j+b),c=g+(a&&b?ROOT2:1);if(c<(cost.get(q)??Infinity)){cost.set(q,c);back.set(q,k);put(c+guess(i+a,j+b),q);}}}
  return null;}};
}
/** An arrow that knows the way. to(x,z) once, then tick(x,z,dt) every frame → {x,z,left}: where to ride now, and how far it is in all. */
export function createGuide(open){
 let goal=null,job=null,way=null,at=0,wait=0,off=0;
 const begin=(x,z)=>{job=search(open,[x,z],goal);wait=0;};
 return {to(x,z){goal=[x,z];job=null;way=null;at=0;off=0;},clear(){goal=job=way=null;},get way(){return way;},get at(){return at;},
  tick(x,z,dt=.016){
   if(!goal)return null;const gone=Math.hypot(goal[0]-x,goal[1]-z);if(!way&&!job)begin(x,z);
   if(job){const r=job.work(way?250:500);if(r!==null){job=null;way=r||[goal];at=0;off=0;}}
   if(!way)return {x:goal[0],z:goal[1],left:gone};
   if((wait-=dt)<=0){wait=.2;while(at<way.length-1&&(Math.hypot(way[at][0]-x,way[at][1]-z)<2.2||clearLine(open,x,z,...way[at+1])))at++;
    /* gone another way: think again */
    if(!job){off=at<way.length&&!clearLine(open,x,z,...way[at])&&Math.hypot(way[at][0]-x,way[at][1]-z)>4?off+.2:0;if(off>1.2){off=0;begin(x,z);}}}
   let left=Math.hypot(way[at][0]-x,way[at][1]-z);for(let i=at+1;i<way.length;i++)left+=Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]);return {x:way[at][0],z:way[at][1],left};}};
}
