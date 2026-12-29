/* The camera of the photo studio: it looks at a point and is led round it by a finger, a mouse or the keys. Two fingers
   bring it closer and move the point. Everything glides after the hand a little. No three.js and no game in here. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const LIMIT={pitch:[-.42,1.5],dist:[.9,70],lens:[14,80],reach:26,low:.22};
export function createOrbit({ground=()=>0,at=[0,0,0],yaw=0,pitch=.12,dist=5,lens=42,roll=0}={}){
 const want={x:at[0],y:at[1],z:at[2],yaw,pitch,dist,lens,roll},now={...want},home=[...at];
 const keep=()=>{want.pitch=clamp(want.pitch,...LIMIT.pitch);want.dist=clamp(want.dist,...LIMIT.dist);want.lens=clamp(want.lens,...LIMIT.lens);want.roll=clamp(want.roll,-.6,.6);
  const dx=want.x-home[0],dz=want.z-home[2],d=Math.hypot(dx,dz);if(d>LIMIT.reach){want.x=home[0]+dx/d*LIMIT.reach;want.z=home[2]+dz/d*LIMIT.reach;}want.y=clamp(want.y,ground(want.x,want.z)+.1,home[1]+LIMIT.reach);};
 const eye=o=>{const c=Math.cos(o.pitch);return [o.x+Math.sin(o.yaw)*c*o.dist,o.y+Math.sin(o.pitch)*o.dist,o.z+Math.cos(o.yaw)*c*o.dist];};
 return {want,now,LIMIT,
  /** a finger or a mouse went by dx, dy pixels on a screen of h pixels: the picture sticks to the hand */
  swing(dx,dy,h=800){const k=Math.PI*(want.lens/60)*.9/h;want.yaw-=dx*k*1.15;want.pitch+=dy*k;keep();},
  /** two fingers, or the right button: the point itself is moved, as far as the hand went on it */
  slide(dx,dy,h=800){const m=2*want.dist*Math.tan(want.lens*Math.PI/360)/h,s=Math.sin(want.yaw),c=Math.cos(want.yaw),up=Math.cos(want.pitch),fwd=Math.sin(want.pitch);want.x-=(c*dx+s*fwd*dy)*m;want.z-=(-s*dx+c*fwd*dy)*m;want.y+=dy*m*up;keep();},
  /** by how much two fingers went apart (1.1: a tenth further apart); mouse wheels do the same */
  pinch(f){if(f>.2&&f<5)want.dist/=f;keep();},
  zoom(v){const was=want.lens;want.lens=clamp(v,...LIMIT.lens);/* the thing stays as large as it was */want.dist*=Math.tan(was*Math.PI/360)/Math.tan(want.lens*Math.PI/360);keep();},
  tilt(v){want.roll=v;keep();},
  /** the keys walk: ahead, aside, up (metres) */
  walk(f,s,u){want.x+=-Math.sin(want.yaw)*f+Math.cos(want.yaw)*s;want.z+=-Math.cos(want.yaw)*f-Math.sin(want.yaw)*s;want.y+=u;keep();},
  /** somebody else is the subject now: go there and keep the side one looks from */
  aim(p,{dist,yaw,pitch,lens}={}){home.splice(0,3,...p);[want.x,want.y,want.z]=p;if(dist)want.dist=dist;if(yaw!=null)want.yaw=now.yaw+turn(yaw-now.yaw);if(pitch!=null)want.pitch=pitch;if(lens)want.lens=lens;keep();},
  jump(){Object.assign(now,want);},
  /** the one it looks at has moved: everything goes along */
  carry(x,y,z){for(const o of [want,now]){o.x+=x;o.y+=y;o.z+=z;}home[0]+=x;home[1]+=y;home[2]+=z;},
  step(dt){const k=1-Math.exp(-Math.min(.1,Math.max(0,dt))*13);for(const n in want)now[n]+=(want[n]-now[n])*k;const e=eye(now),g=ground(e[0],e[2])+LIMIT.low;if(e[1]<g)e[1]=g;return {eye:e,at:[now.x,now.y,now.z],lens:now.lens,roll:now.roll};},
  get still(){return Object.keys(want).every(n=>Math.abs(want[n]-now[n])<.002);}};
}
