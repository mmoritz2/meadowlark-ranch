/* She goes first, and nobody is left behind a fence. The rails by the river stand a little differently in every visit, so
 * she looks for her own way round them; whoever overtakes her is caught up with; and when she is caught all the same, she
 * opens her wings and comes over the rail to you. */
import {wallGap,wallRoom,wallBetween,wallRadius} from './tale-foal-walls.mjs?v=tale-foal-1';
const H=Math.hypot;
/** How long somebody has not come any nearer to where she is going. */
export function createPatience(){
 let best=1e9,x=1e9,z=1e9,way='',since=0;
 return {get s(){return since;},
  /* left: metres still to go. A new place is a new try; a longer way round is no step back. */
  on(left,to,how,dt){if(H(to.x-x,to.z-z)>.6){x=to.x;z=to.z;best=left;since=0;}if(how!==way){way=how;best=left;}if(left<best-.12){best=left;since=0;}else since+=dt;return since;},
  rest(){since=0;best=1e9;}};
}
/** sense: a way-finder of her own (foal-tale-path.mjs). walls(): the lines nobody walks through. shut(x,z): may nobody stand here? */
export function createLead({sense,walls=()=>[],posts=()=>[],shut=()=>false}){
 const free=(x,z,r)=>wallRoom(walls(),x,z)>=r&&!shut(x,z)&&!posts().some(p=>H(p.x-x,p.z-z)<p.r+.7);
 return {
  /** A place on the way, or the nearest one beside it where a rail or a trunk leaves room to stand. */
  roomy(p,r=1.35){if(free(p.x,p.z,r))return p;for(let d=.5;d<=5;d+=.5)for(let i=0;i<16;i++){const x=p.x+Math.sin(i*Math.PI/8)*d,z=p.z+Math.cos(i*Math.PI/8)*d;if(free(x,z,r))return {x,z};}return p;},
  /** The next corner on her way from p to a place; null when she can go straight; {none} when there is no way on foot. */
  corner(p,to,dt,withers=1.38,careful=false){
   const gap=wallGap(walls(),p.x,p.z,to.x,to.z);if(gap>=wallRadius(withers)&&!careful)return null;
   const q=sense.next(p,to,dt);return q||(gap<=0?{none:true,left:1e3}:null);
  },
  /** Is there any way on foot from a to b? */
  way:(a,b)=>wallGap(walls(),a.x,a.z,b.x,b.z)>=.8||!!sense.find(a,b),
  /** A free place close to somebody who looks along h, on the same side of every fence. */
  beside(me,h=0,far=2.1){
   for(const room of [1.7,.85])for(const r of [far,far+.8,far-.7,far+1.8])for(const a of [.5,-.5,0,1.1,-1.1,1.8,-1.8,2.5,-2.5,Math.PI]){const p={x:me.x+Math.sin(h+a)*r,z:me.z+Math.cos(h+a)*r};if(wallRoom(walls(),p.x,p.z)>=room&&!wallBetween(walls(),me.x,me.z,p.x,p.z)&&!shut(p.x,p.z)&&sense.clear(me,p))return p;}
   return null;
  },
  /** The little flight over a rail: up in front of it, down behind it. ground(x,z) is the height of the land. */
  leap(a,b,ground){
   const dx=b.x-a.x,dz=b.z-a.z,l=H(dx,dz)||1,at=(s,up)=>{const x=a.x+dx*s/l,z=a.z+dz*s/l;return {x,z,y:ground(x,z)+up};};let first=l,last=0;
   for(const w of walls()){const d=dx*(w.z2-w.z1)-dz*(w.x2-w.x1);if(Math.abs(d)<1e-9)continue;const t=((w.x1-a.x)*(w.z2-w.z1)-(w.z1-a.z)*(w.x2-w.x1))/d,u=((w.x1-a.x)*dz-(w.z1-a.z)*dx)/d;if(t>0&&t<1&&u>=0&&u<=1){first=Math.min(first,t*l);last=Math.max(last,t*l);}}
   if(first>last)first=last=l*.4;
   const path=[{x:a.x,z:a.z,y:a.y??ground(a.x,a.z)}],up=2.3;if(first>.5)path.push(at(Math.max(first*.45,first-.6),up*.72));path.push(at((first+last)/2,up));if(l-last>1.5)path.push(at(last+.6,up*.9));path.push({...at(l,0),end:'land'});return path;
  }
 };
}
