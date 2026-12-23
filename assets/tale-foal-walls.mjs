/* Fences and walls for the little one. A wall is a line {x1,z1,x2,z2}; she keeps half her width and a wing away from it,
 * goes along it when it lies in her way, and is never on the other side of it one step later. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const sideOf=(w,x,z)=>(w.x2-w.x1)*(z-w.z1)-(w.z2-w.z1)*(x-w.x1);
const nearest=(w,x,z)=>{const dx=w.x2-w.x1,dz=w.z2-w.z1,t=clamp(((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz||1));return {x:w.x1+dx*t,z:w.z1+dz*t};};
const cross=(ax,az,bx,bz,w)=>{const s={x1:ax,z1:az,x2:bx,z2:bz};return sideOf(w,ax,az)*sideOf(w,bx,bz)<0&&sideOf(s,w.x1,w.z1)*sideOf(s,w.x2,w.z2)<0;};
/** How far a point is from the nearest wall. */
export function wallRoom(walls,x,z){let m=1e9;for(const w of walls||[]){const q=nearest(w,x,z),d=Math.hypot(x-q.x,z-q.z);if(d<m)m=d;}return m;}
/** How near the straight way from a to b comes to a wall; 0 when it goes through one. */
export function wallGap(walls,ax,az,bx,bz){let m=1e9;const s={x1:ax,z1:az,x2:bx,z2:bz};for(const w of walls||[]){if(cross(ax,az,bx,bz,w))return 0;for(const [l,x,z]of [[w,ax,az],[w,bx,bz],[s,w.x1,w.z1],[s,w.x2,w.z2]]){const q=nearest(l,x,z),d=Math.hypot(x-q.x,z-q.z);if(d<m)m=d;}}return m;}
/** Does the straight way from a to b go through a wall? */
export const wallBetween=(walls,ax,az,bx,bz)=>{for(const w of walls||[])if(cross(ax,az,bx,bz,w))return true;return false;};
/** How much room she needs beside a fence, by her height. */
export const wallRadius=withers=>.16+.42*withers;
/** The walls of the whole land, those near her looked up a few times a second. */
export function createWallSense(list){
 let near=[],at=-9,old=null;
 return {
  near(pos,clock){if(clock-at>.25){at=clock;near=(list()||[]).filter(w=>{const q=nearest(w,pos.x,pos.z);return Math.hypot(pos.x-q.x,pos.z-q.z)<9;});}return near;},
  forget(){old=null;at=-9;},
  /** The way she wants to go, turned along the wall when the wall is between. */
  along(pos,want,to,r){
   let x=Math.sin(want),z=Math.cos(want);
   for(const w of near){const q=nearest(w,pos.x,pos.z),dx=pos.x-q.x,dz=pos.z-q.z,d=Math.hypot(dx,dz);if(d>r+.4||d<1e-4)continue;const nx=dx/d,nz=dz/d,into=-(x*nx+z*nz),stays=(to.x-q.x)*nx+(to.z-q.z)*nz;if(into<=0||stays>=r-.02)continue;const k=clamp((r+.4-d)/.35);x+=nx*into*k;z+=nz*into*k;}
   return Math.hypot(x,z)>.12?Math.atan2(x,z):want;
  },
  /** Out of the wall again: at once when she would come nearer, softly when she was put down too close. */
  keep(pos,r){
   if(old&&Math.hypot(pos.x-old.x,pos.z-old.z)>2)old=null;
   for(let round=0;round<2;round++)for(const w of near){
    if(old&&cross(old.x,old.z,pos.x,pos.z,w)){const q=nearest(w,pos.x,pos.z),l=Math.hypot(w.x2-w.x1,w.z2-w.z1)||1,s=Math.sign(sideOf(w,old.x,old.z)),nx=-(w.z2-w.z1)/l*s,nz=(w.x2-w.x1)/l*s,b=nearest(w,old.x,old.z),d=Math.min(r,Math.hypot(old.x-b.x,old.z-b.z));pos.x=q.x+nx*d;pos.z=q.z+nz*d;continue;}
    const q=nearest(w,pos.x,pos.z),dx=pos.x-q.x,dz=pos.z-q.z,d=Math.hypot(dx,dz);if(d>=r||d<1e-4)continue;
    const b=old?nearest(w,old.x,old.z):null,was=b?Math.hypot(old.x-b.x,old.z-b.z):0,to=Math.min(r,Math.max(d,Math.min(r,was))+.02);pos.x+=dx/d*(to-d);pos.z+=dz/d*(to-d);}
   old={x:pos.x,z:pos.z};
  }
 };
}
