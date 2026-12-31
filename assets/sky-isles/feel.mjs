/* What a body feels up there: the ground of an island under a hoof, how far its rim is, and the rock from below and from the side.
   Plain numbers read from the tables that tools/sky-isles/bake.mjs wrote; no THREE, so the tests can walk about in it. */
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
/** `small` are the islets: tables of a baked shape, moved, turned and made smaller. `shells` are walls built up there: {x,y,z,r,air(x,y,z)} */
export function createFeel(ISLES,data,small=[],shells=[]){
 const list=[...ISLES.map(I=>({I,g:data[I.id].ground,b:data[I.id].block,r:I.r*1.36+3,k:1,c:1,s:0,y:0})),...small.map(I=>({I,g:data[I.shape].ground,b:data[I.shape].block,r:I.r*1.36+3*I.scale,k:I.scale,c:Math.cos(I.turn),s:Math.sin(I.turn),y:I.base}))];
 // from the sky into the table of an island: a mesh turned by `turn` has its own x along (cos, -sin)
 const own=(q,x,z)=>{const a=x-q.I.x,b=z-q.I.z;return q.k===1?[a,b]:[(a*q.c-b*q.s)/q.k,(a*q.s+b*q.c)/q.k];};
 const over=(q,x,z)=>Math.abs(x-q.I.x)<q.r-1.3*q.k&&Math.abs(z-q.I.z)<q.r-1.3*q.k;
 /** metres from the rim, more than nothing on the island */
 function rim(q,x,z){const g=q.g,[X,Z]=own(q,x,z),u=clamp((X-g.x)/g.step,0,g.n-1.001),v=clamp((Z-g.z)/g.step,0,g.n-1.001),i=u|0,k=v|0,a=u-i,b=v-k,o=k*g.n+i,e=g.e;return ((e[o]*(1-a)+e[o+1]*a)*(1-b)+(e[o+g.n]*(1-a)+e[o+g.n+1]*a)*b)/4*q.k;}
 function top(q,x,z){const g=q.g,[X,Z]=own(q,x,z),u=clamp((X-g.x)/g.step,0,g.n-1.001),v=clamp((Z-g.z)/g.step,0,g.n-1.001),i=u|0,k=v|0,a=u-i,b=v-k,o=k*g.n+i,h=g.h;return q.y+q.k*(g.lift+((h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+g.n]*(1-a)+h[o+g.n+1]*a)*b)/65535*g.span);}
 /** the island whose turf lies at x, z, or nothing; `e` metres from its rim at least */
 function at(x,z,e=0){for(const q of list)if(over(q,x,z)&&rim(q,x,z)>e)return q;return null;}
 /** metres of air between a point and the rock; far away simply far */
 function rock(q,x,y,z){const b=q.b,[X,Z]=own(q,x,z),u=(X-b.lo[0])/b.step,v=((y-q.y)/q.k-b.lo[1])/b.step,w=(Z-b.lo[2])/b.step,[A,B,C]=b.n;if(u<0||v<0||w<0||u>=A-1||v>=B-1||w>=C-1)return 9;const i=u|0,j=v|0,k=w|0,a=u-i,c=v-j,d=w-k,o=(k*B+j)*A+i,K=A*B,V=b.v,l=(p,s,t)=>p+(s-p)*t;
  return l(l(l(V[o],V[o+1],a),l(V[o+A],V[o+A+1],a),c),l(l(V[o+K],V[o+K+1],a),l(V[o+K+A],V[o+K+A+1],a),c),d)/8*q.k;}
 const built=(x,y,z,m=9)=>{for(const s of shells)if(Math.abs(x-s.x)<s.r&&Math.abs(z-s.z)<s.r)m=Math.min(m,s.air(x-s.x,y-s.y,z-s.z));return m;};
 const air=(x,y,z)=>{let m=9;for(const q of list)if(Math.abs(x-q.I.x)<q.r&&Math.abs(z-q.I.z)<q.r)m=Math.min(m,rock(q,x,y,z));return built(x,y,z,m);};
 /** pushes a round body out of the rock (or, with `of` built, out of walls only); true when it had to */
 function clear(p,r,of=air){const air=of;let hit=false;for(let n=0;n<4;n++){const d=air(p.x,p.y,p.z);if(d>=r)return hit;const e=1.2,gx=air(p.x+e,p.y,p.z)-air(p.x-e,p.y,p.z),gy=air(p.x,p.y+e,p.z)-air(p.x,p.y-e,p.z),gz=air(p.x,p.y,p.z+e)-air(p.x,p.y,p.z-e),l=Math.hypot(gx,gy,gz);if(l<1e-4)return hit;const m=Math.min(1.6,r-d);p.x+=gx/l*m;p.y+=gy/l*m;p.z+=gz/l*m;hit=true;}return hit;}
 /** how much of the way from a to b a camera of radius r may go, or null when nothing is in between */
 function look(a,b,r){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);if(l<.01)return null;let t=0;for(let n=0;n<40&&t<l;n++){const d=air(a.x+dx*t/l,a.y+dy*t/l,a.z+dz*t/l)-r;if(d<.05)return Math.max(.02,t/l);t+=Math.max(.35,d*.7);}return null;}
 /** back on to the turf, `e` metres from the rim: for whoever has no wings */
 function stay(q,p,e){let moved=false;for(let n=0;n<8;n++){const d=rim(q,p.x,p.z);if(d>=e)break;const s=1.3,gx=rim(q,p.x+s,p.z)-rim(q,p.x-s,p.z),gz=rim(q,p.x,p.z+s)-rim(q,p.x,p.z-s),l=Math.hypot(gx,gz);if(l<1e-4)break;const m=Math.min(1.2,e-d+.02);p.x+=gx/l*m;p.z+=gz/l*m;moved=true;}return moved;}
 return {list,shells,at,rim,top,rock,air,built,clear,look,stay};}
