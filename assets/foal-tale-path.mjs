/* The way round. The feather hangs where the tale goes on; when a fence, a hedge of posts, a house or the lake lies
 * between, it hangs at the next corner instead, so that whoever walks straight at it always arrives. */
import {wallGap,wallRoom} from './tale-foal-walls.mjs?v=tale-foal-1';
const STEP=.5,clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* How much room somebody on foot needs beside a rail, beside a trunk (its own radius comes on top) and beside a house. */
export const ROOM=Object.freeze({wall:.8,post:.68});
/** walls(): lines {x1,z1,x2,z2}. posts(): round things {x,z,r}. shut(x,z): may nobody stand here (water, a house)? */
export function createPathSense({walls=()=>[],posts=()=>[],shut=()=>false,reach=70}={}){
 let goal=null,path=null,said=null,rest=0,oldX=1e9,oldZ=1e9,close=[],thick=[],memo=new Map();
 const post=(ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;let m=1e9;for(const p of thick){const t=clamp(((p.x-ax)*dx+(p.z-az)*dz)/l,0,1),d=Math.hypot(ax+dx*t-p.x,az+dz*t-p.z)-p.r;if(d<m)m=d;}return m;};
 const blocked=(x,z)=>{const k=Math.round(x/STEP)+'|'+Math.round(z/STEP);let v=memo.get(k);if(v===undefined){v=!!shut(Math.round(x/STEP)*STEP,Math.round(z/STEP)*STEP);memo.set(k,v);}return v;};
 /** Can somebody walk straight from a to b? Whoever stands close to a rail already may walk away from it. */
 function clear(a,b){
  const w=wallGap(close,a.x,a.z,b.x,b.z);if(w<=0||w<Math.min(ROOM.wall,wallRoom(close,a.x,a.z)-.03,wallRoom(close,b.x,b.z)-.001))return false;
  const p=post(a.x,a.z,b.x,b.z);if(p<Math.min(ROOM.post,post(a.x,a.z,a.x,a.z)-.03,post(b.x,b.z,b.x,b.z)-.001))return false;
  const l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(l/(STEP*.8));for(let i=1;i<n;i++){const t=i/n;if(t*l>.7&&(1-t)*l>.7&&blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;
 }
 function look(a,b,pad=22){const x0=Math.min(a.x,b.x)-pad,x1=Math.max(a.x,b.x)+pad,z0=Math.min(a.z,b.z)-pad,z1=Math.max(a.z,b.z)+pad;close=(walls()||[]).filter(w=>Math.max(w.x1,w.x2)>x0&&Math.min(w.x1,w.x2)<x1&&Math.max(w.z1,w.z2)>z0&&Math.min(w.z1,w.z2)<z1);thick=(posts()||[]).filter(p=>p.x>x0-p.r&&p.x<x1+p.r&&p.z>z0-p.r&&p.z<z1+p.r);return {x0,x1,z0,z1};}
 /** The corners on the way from a to b, b last. null when there is none. Who stands in a paddock may have to go far round to its gate. */
 const find=(a,b)=>seek(a,b,22)||seek(a,b,52);
 function seek(a,b,pad){
  const box=look(a,b,pad),nx=Math.ceil((box.x1-box.x0)/STEP)+1,nz=Math.ceil((box.z1-box.z0)/STEP)+1,X=i=>box.x0+(i%nx)*STEP,Z=i=>box.z0+Math.floor(i/nx)*STEP,at=p=>clamp(Math.round((p.x-box.x0)/STEP),0,nx-1)+nx*clamp(Math.round((p.z-box.z0)/STEP),0,nz-1);
  if(clear(a,b))return [b];if(nx*nz>120000)return null;
  const G=new Float32Array(nx*nz).fill(1e9),from=new Int32Array(nx*nz).fill(-1),done=new Uint8Array(nx*nz),s=at(a),e=at(b),heap=[],est=i=>Math.hypot(X(i)-b.x,Z(i)-b.z);
  const put=(i,f)=>{let k=heap.push([f,i])-1;while(k){const u=(k-1)>>1;if(heap[u][0]<=heap[k][0])break;[heap[u],heap[k]]=[heap[k],heap[u]];k=u;}},take=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let c=2*k+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;[heap[k],heap[c]]=[heap[c],heap[k]];k=c;}}return r[1];};
  // How much room there is in every square: written down once, thing by thing, and only round the things themselves.
  const roomW=new Float32Array(nx*nz).fill(9),roomP=new Float32Array(nx*nz).fill(9),far=1.4,mark=(x0,x1,z0,z1,f)=>{for(let iz=Math.max(0,Math.floor((z0-far-box.z0)/STEP)),ez=Math.min(nz-1,Math.ceil((z1+far-box.z0)/STEP));iz<=ez;iz++)for(let ix=Math.max(0,Math.floor((x0-far-box.x0)/STEP)),ex=Math.min(nx-1,Math.ceil((x1+far-box.x0)/STEP));ix<=ex;ix++)f(ix+nx*iz,box.x0+ix*STEP,box.z0+iz*STEP);};
  for(const w of close){const dx=w.x2-w.x1,dz=w.z2-w.z1,l=dx*dx+dz*dz||1;mark(Math.min(w.x1,w.x2),Math.max(w.x1,w.x2),Math.min(w.z1,w.z2),Math.max(w.z1,w.z2),(i,x,z)=>{const t=clamp(((x-w.x1)*dx+(z-w.z1)*dz)/l,0,1),d=Math.hypot(x-w.x1-dx*t,z-w.z1-dz*t);if(d<roomW[i])roomW[i]=d;});}
  for(const p of thick)mark(p.x-p.r,p.x+p.r,p.z-p.r,p.z+p.r,(i,x,z)=>{const d=Math.hypot(x-p.x,z-p.z)-p.r;if(d<roomP[i])roomP[i]=d;});
  // Beside a rail there is room enough; a step further away is nicer to walk. tight: right beside where she stands or is going, where the way out is looked at closely.
  const known=new Float32Array(nx*nz).fill(-1),tight=i=>roomW[i]<ROOM.wall||roomP[i]<ROOM.post,cost=i=>{if(known[i]>=0)return known[i];const x=X(i),z=Z(i),da=Math.hypot(x-a.x,z-a.z),db=Math.hypot(x-b.x,z-b.z);let c=1+.5*clamp(1.4-Math.min(roomW[i],roomP[i]),0,.7);if(tight(i))c=da<1.1&&clear(a,{x,z})||db<1.1&&wallGap(close,x,z,b.x,b.z)>0?1.4:0;else if(da>.8&&db>.8&&blocked(x,z))c=0;return known[i]=c;};
  G[s]=0;put(s,est(s));let ok=false;
  while(heap.length){const i=take();if(done[i])continue;done[i]=1;if(i===e){ok=true;break;}const ix=i%nx,iz=(i-ix)/nx;
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const jx=ix+dx,jz=iz+dz;if(jx<0||jz<0||jx>=nx||jz>=nz)continue;const j=jx+nx*jz;if(done[j])continue;const c=j===e?1:cost(j);if(!c||(tight(i)||tight(j)||i===s||j===e)&&wallGap(close,X(i),Z(i),X(j),Z(j))<=0)continue;const g=G[i]+Math.hypot(dx,dz)*STEP*c;if(g<G[j]){G[j]=g;from[j]=i;put(j,g+est(j));}}}
  if(!ok)return null;const line=[];for(let i=e;i>=0;i=from[i])line.unshift({x:X(i),z:Z(i)});line[0]={x:a.x,z:a.z};line[line.length-1]={x:b.x,z:b.z};
  // pulled tight: only the corners stay
  const out=[];let i=0;while(i<line.length-1){let k=line.length-1;while(k>i+1&&!clear(line[i],line[k]))k--;out.push(line[k]);i=k;}return out;
 }
 return {find,clear:(a,b)=>{look(a,b);return clear(a,b);},
  /** The next corner on the way from me to where the tale wants me: {x,z,left}, or null when the way there is open. */
  next(me,to,dt=.016){
   if(!to){goal=null;path=null;said=null;return null;}const moved=Math.hypot(to.x-(goal?.x??1e9),to.z-(goal?.z??1e9))>.3;if(moved){path=null;rest=0;}goal={x:to.x,z:to.z};
   if((rest-=dt)>0&&!moved&&Math.hypot(me.x-oldX,me.z-oldZ)<.5)return said;rest=.22;oldX=me.x;oldZ=me.z;if(memo.size>6000)memo.clear();
   const a={x:me.x,z:me.z};if(Math.hypot(to.x-a.x,to.z-a.z)>reach)return said=null;look(a,goal,52);if(clear(a,goal)){path=null;return said=null;}
   const sees=()=>{for(let i=path.length-1;i>=0;i--)if(clear(a,path[i]))return i;return -1;};let i=path?sees():-1;if(i<0){path=find(a,goal);if(!path){rest=2.5;return said=null;}look(a,goal,52);i=Math.max(0,sees());}
   // Standing on a corner already: the next one.
   while(i<path.length-1&&Math.hypot(path[i].x-a.x,path[i].z-a.z)<.75)i++;
   let left=Math.hypot(path[i].x-a.x,path[i].z-a.z);for(let k=i+1;k<path.length;k++)left+=Math.hypot(path[k].x-path[k-1].x,path[k].z-path[k-1].z);path=path.slice(i);return said={x:path[0].x,z:path[0].z,left,corner:path.length>1};
  }};
}
