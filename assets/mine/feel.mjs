/* What a rider, a camera and a lantern must know about the mine: where the floor is, how far the next wall is, how much air there
   is, and how light falls on a horse. Read out of rock.bin; no pictures, no page: it can be tested in node. */
const root2=v=>{const k=v/255;return 5*k*k;};
import {POSTS} from './plan.mjs?v=1';
export function createFeel(data){
 const {head,at}=data,G=head.ground,F=at(Int16Array,G.floor,G.nx*G.nz),W=at(Uint8Array,G.wall,G.nx*G.nz),A=head.air,V=at(Int8Array,A.at,A.nx*A.ny*A.nz),L=head.horse,H=at(Uint8Array,L.at,L.nx*L.nz*L.row);
 const mixed=(M,g,x,z,read)=>{const u=Math.min(g.nx-1.001,Math.max(0,(x-g.x)/g.step)),v=Math.min(g.nz-1.001,Math.max(0,(z-g.z)/g.step)),i=u|0,k=v|0,a=u-i,b=v-k,o=k*g.nx+i;return (read(o)*(1-a)+read(o+1)*a)*(1-b)+(read(o+g.nx)*(1-a)+read(o+g.nx+1)*a)*b;};
 /** height of the ground */
 const floor=(x,z)=>mixed(F,G,x,z,o=>F[o]/1000);
 /** metres to the next wall, below zero inside the rock */
 const wall=(x,z)=>mixed(W,G,x,z,o=>(W[o]-128)/24);
 /** which way leads away from the next wall */
 function away(x,z,out={}){const e=.4,a=wall(x+e,z)-wall(x-e,z),b=wall(x,z+e)-wall(x,z-e),l=Math.hypot(a,b)||1;out.x=a/l;out.z=b/l;return out;}
 /** keeps a round body of this radius out of the rock; true when it had to be moved */
 function keep(p,r){let moved=false;for(let i=0;i<5;i++){const d=wall(p.x,p.z);if(d>=r)break;const n=away(p.x,p.z);p.x+=n.x*Math.min(.6,r-d+.01);p.z+=n.z*Math.min(.6,r-d+.01);moved=true;}for(const [x,z,w]of POSTS){const a=p.x-x,b=p.z-z,d=Math.hypot(a,b);if(d<r+w){const k=(r+w+.005)/(d||1);p.x=x+(d?a:1)*k;p.z=z+b*k;moved=true;}}return moved;}
 /** about how many metres of air there are round a point */
 function air(x,y,z){const u=Math.min(A.nx-1.001,Math.max(0,(x-A.x)/A.step)),v=Math.min(A.ny-1.001,Math.max(0,(y-A.y)/A.step)),w=Math.min(A.nz-1.001,Math.max(0,(z-A.z)/A.step)),i=u|0,j=v|0,k=w|0,a=u-i,b=v-j,c=w-k,o=(k*A.ny+j)*A.nx+i,R=A.nx,S=A.nx*A.ny,m=(p,q,t)=>p+(q-p)*t;
  return m(m(m(V[o],V[o+1],a),m(V[o+R],V[o+R+1],a),b),m(m(V[o+S],V[o+S+1],a),m(V[o+S+R],V[o+S+R+1],a),b),c)/20;}
 /** how far one sees from a to b before the rock: 0..1, or null when nothing is in the way */
 function look(a,b,r=.2){const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=Math.hypot(x,y,z);if(l<1e-4)return null;let t=0;while(t<l){const v=air(a.x+x*t/l,a.y+y*t/l,a.z+z*t/l);if(v<r)return Math.max(0,t-.12)/l;t+=Math.max(.1,(v-r)*.7);}return null;}
 /** the light on somebody who stands here: c = lamps and stones that glow, d = where most of it comes from, day, sing[5] */
 function light(x,z,out={c:[0,0,0],d:[0,1,0],day:0,sing:[0,0,0,0,0]}){const v=q=>mixed(H,L,x,z,o=>H[o*L.row+q]);for(let q=0;q<3;q++){out.c[q]=root2(v(q));out.d[q]=(v(3+q)-128)/127;}out.day=root2(v(6));for(let q=0;q<5;q++)out.sing[q]=root2(v(7+q));const l=Math.hypot(...out.d);if(l>.05)for(let q=0;q<3;q++)out.d[q]/=l;return out;}
 return {floor,wall,away,keep,air,look,light};}
