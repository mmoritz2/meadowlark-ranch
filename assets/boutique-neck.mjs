/* The true outline of an animal's neck, so a collar can lie on the skin instead of near it.
   A flat cut is taken through the triangles of the body as it stands; the loop that goes round the neck is
   kept, and what a real strap would do is worked out from it: it bridges the hollows (the convex hull) and
   touches the high places. Plain arithmetic on plain arrays, no scene and no three.js, so it can be tested. */
const TAU=Math.PI*2,cross=(ax,ay,bx,by)=>ax*by-ay*bx;
/* furthest hit of a set of segments [u1,v1,u2,v2,...] along `bins` rays from the origin; 0 where nothing is hit */
function rays(seg,bins){const R=new Float32Array(bins);
 for(let i=0;i<seg.length;i+=4){const a=seg[i],b=seg[i+1],eu=seg[i+2]-a,ev=seg[i+3]-b;let t0=Math.atan2(b,a),dt=Math.atan2(seg[i+3],seg[i+2])-t0;if(dt>Math.PI)dt-=TAU;else if(dt<-Math.PI)dt+=TAU;
  const lo=dt<0?t0+dt:t0,hi=dt<0?t0:t0+dt;for(let k=Math.ceil(lo/TAU*bins-1e-9);k<=hi/TAU*bins+1e-9;k++){const t=k/bins*TAU,q=cross(Math.cos(t),Math.sin(t),eu,ev);if(Math.abs(q)<1e-12)continue;const r=cross(a,b,eu,ev)/q,n=((k%bins)+bins)%bins;if(r>R[n])R[n]=r;}}
 return R;}
/* tri: nine numbers a triangle. c: a point inside the neck, d: the way the neck runs, x and y: the cut's own axes.
   Returns {R: distance from c to the skin for every ray, cover: share of rays that met skin, under: share of the throat side with more skin beyond} or null */
export function neckCut(tri,c,d,x,y,{bins=48,min=0,max=1,loose=false}={}){
 const id=new Map(),up=[],seg=[],own=[],find=n=>{while(up[n]!==n)n=up[n]=up[up[n]];return n;},node=(u,v)=>{const k=Math.round(u*1e6)+','+Math.round(v*1e6);let n=id.get(k);if(n===undefined){n=up.length;up.push(n);id.set(k,n);}return n;};
 const [d0,d1,d2]=d,off=c[0]*d0+c[1]*d1+c[2]*d2,h=[0,0,0],P=[0,0,0,0];
 for(let i=0;i<tri.length;i+=9){const h0=tri[i]*d0+tri[i+1]*d1+tri[i+2]*d2-off,h1=tri[i+3]*d0+tri[i+4]*d1+tri[i+5]*d2-off,h2=tri[i+6]*d0+tri[i+7]*d1+tri[i+8]*d2-off;if((h0>0)===(h1>0)&&(h1>0)===(h2>0))continue;h[0]=h0;h[1]=h1;h[2]=h2;let n=0;
  for(let k=0;k<3;k++){let a=k,b=(k+1)%3;if((h[a]>0)===(h[b]>0))continue;if(h[a]>0){const z=a;a=b;b=z;}const f=h[a]/(h[a]-h[b]),A=i+a*3,B=i+b*3,px=tri[A]+(tri[B]-tri[A])*f-c[0],py=tri[A+1]+(tri[B+1]-tri[A+1])*f-c[1],pz=tri[A+2]+(tri[B+2]-tri[A+2])*f-c[2];P[n++]=px*x[0]+py*x[1]+pz*x[2];P[n++]=px*y[0]+py*y[1]+pz*y[2];}
  const p=node(P[0],P[1]),q=node(P[2],P[3]);if(p===q)continue;up[find(p)]=find(q);seg.push(P[0],P[1],P[2],P[3]);own.push(p);}
 if(loose){const R=rays(seg,bins);return R.some(r=>r>0)?{R}:null;}   // down, feathers and beards: no closed loop, just how far out they reach
 const loops=new Map();for(let i=0;i<own.length;i++){const r=find(own[i]);if(!loops.has(r))loops.set(r,[]);loops.get(r).push(seg[i*4],seg[i*4+1],seg[i*4+2],seg[i*4+3]);}
 let best=null;for(const s of loops.values()){if(s.length<24)continue;const R=rays(s,bins);let n=0,sum=0;for(const r of R)if(r>0){n++;sum+=r;}const cover=n/bins,mean=sum/Math.max(1,n);if(cover<.6||mean<min)continue;if(!best||mean*cover>best.mean*best.cover)best={R,cover,mean};}
 if(!best||best.mean>max)return null;
 /* a low cut can meet two bodies, the neck and the hump of the back behind it: with more skin beyond the loop
    on the throat side (the way x points), the loop is not the neck */
 {const all=rays(seg,bins);let n=0,more=0;for(let k=0;k<bins;k++)if(Math.cos(k/bins*TAU)>.35){n++;if(all[k]>best.R[k]*1.2&&all[k]<best.R[k]*5)more++;}best.under=more/n;}
 const R=best.R;for(let k=0;k<bins;k++)if(!R[k]){let a=1;while(!R[(k-a+bins)%bins])a++;let b=1;while(!R[(k+b)%bins])b++;R[k]=(R[(k-a+bins)%bins]*b+R[(k+b)%bins]*a)/(a+b);}
 return best;}
/* the strap round an outline: its convex hull, as distances along the same rays, and its length */
export function strapRound(R){const bins=R.length,p=[...R].map((r,k)=>[Math.cos(k/bins*TAU)*r,Math.sin(k/bins*TAU)*r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=list=>{const h=[];for(const q of list){while(h.length>1&&cross(h[h.length-1][0]-h[h.length-2][0],h[h.length-1][1]-h[h.length-2][1],q[0]-h[h.length-1][0],q[1]-h[h.length-1][1])<=0)h.pop();h.push(q);}h.pop();return h;};
 const H=[...half(p),...half([...p].reverse())],s=[];let len=0,u=0,v=0;H.forEach((a,i)=>{const b=H[(i+1)%H.length];s.push(a[0],a[1],b[0],b[1]);len+=Math.hypot(b[0]-a[0],b[1]-a[1]);u+=a[0];v+=a[1];});
 const out=rays(s,bins);for(let k=0;k<bins;k++)out[k]=Math.max(out[k],R[k]);return{R:out,len};}
/* a neck is alike left and right (y points sideways): what stands out on one side only is an ear that lies back, or a wing */
export function evenSides(R,give=1.12){const n=R.length;return R.map((r,k)=>Math.min(r,R[(n-k)%n]*give));}
/* how far the neck itself lies to one side: the median of the midpoints between left and right, which a single ear does not move */
export function sideMiddle(R){const n=R.length,l=[];for(let k=1;k<n/2;k++){const w=Math.sin(k/n*TAU);if(w>.35)l.push((R[k]-R[n-k])/2/w);}l.sort((a,b)=>a-b);return l[l.length>>1];}
/* round off single points, for a strap has no corners; never below `floor`, if one is given */
export function softRound(R,floor=null){const n=R.length;return R.map((r,k)=>Math.max(floor?floor[k]:0,(R[(k+n-2)%n]+2*R[(k+n-1)%n]+3*r+2*R[(k+1)%n]+R[(k+2)%n])/9));}
/* middle of an outline, in the cut's own axes */
export function outlineMiddle(R){let u=0,v=0,w=0;const n=R.length;for(let k=0;k<n;k++){const a=k/n*TAU,s=R[k]*R[k];u+=Math.cos(a)*R[k]*s;v+=Math.sin(a)*R[k]*s;w+=s;}return[u/w*2/3,v/w*2/3];}
export const outlineAt=(R,t)=>{const n=R.length,f=((t/TAU)%1+1)%1*n,k=Math.floor(f)%n;return R[k]*(1-f+Math.floor(f))+R[(k+1)%n]*(f-Math.floor(f));};
