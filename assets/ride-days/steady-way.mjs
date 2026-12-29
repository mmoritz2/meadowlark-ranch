/* Steady Now, the way the frightened horse runs: a closed line that is asked for a point so many metres along. */
const mod=(v,n)=>((v%n)+n)%n,turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/** once round the home valley. The Kestrel Grand Loop goes the same way (with sharper corners), so that ground is mown and
    free of trees already; between the last two points it is the ground of the mill run */
export const RING=[[12,72.5],[45,94],[74,96],[90,84],[98,25],[98,-30],[93,-88],[74,-116],[-6,-144],[-34,-141],[-90,-100],[-128,-14],[-129,8],[-108,29.5],[-50,35],[-22,40],[-4,53]];
/** a closed line through points, evenly measured; s runs on for ever */
export function ring(points){
 const n=points.length,P=[];for(let i=0;i<n;i++){const a=points[mod(i-1,n)],b=points[i],c=points[(i+1)%n],d=points[(i+2)%n];for(let k=0;k<40;k++){const f=k/40,g=f*f,h=g*f;P.push([0,1].map(j=>{/* a flatter curve than the usual one: near the straight lines that were cleared */const m0=(c[j]-a[j])*.32,m1=(d[j]-b[j])*.32;return b[j]*(2*h-3*g+1)+m0*(h-2*g+f)+c[j]*(3*g-2*h)+m1*(h-g);}));}}
 const all=P.reduce((l,p,i)=>{const q=P[(i+1)%P.length];return l+Math.hypot(q[0]-p[0],q[1]-p[1]);},0),STEP=all/Math.round(all*2);   // about half a metre, and it comes out even at the seam
 const out=[];let left=0;for(let i=0;i<P.length;i++){const [ax,az]=P[i],[bx,bz]=P[(i+1)%P.length],l=Math.hypot(bx-ax,bz-az);while(left<l){const k=left/l;out.push([ax+(bx-ax)*k,az+(bz-az)*k]);left+=STEP;}left-=l;}
 const M=out.length,yaw=out.map((p,i)=>{const a=out[mod(i-2,M)],b=out[(i+2)%M];return Math.atan2(b[0]-a[0],b[1]-a[1]);});
 const at=(s,side=0)=>{const q=mod(s/STEP,M),i=q|0,f=q-i,a=out[i],b=out[(i+1)%M],t=yaw[i]+turn(yaw[i],yaw[(i+1)%M])*f;return {x:a[0]+(b[0]-a[0])*f+Math.cos(t)*side,z:a[1]+(b[1]-a[1])*f-Math.sin(t)*side,yaw:t};};
 /** how far along and how far to the left, looked for only near `from` */
 const near=(x,z,from=null,reach=16)=>{let best=1e9,s=0;const w=from===null?M/2:reach/STEP,m=from===null?0:Math.round(from/STEP);for(let i=Math.floor(m-w);i<=m+w;i++){const p=out[mod(i,M)],d=(p[0]-x)**2+(p[1]-z)**2;if(d<best){best=d;s=i;}}const p=out[mod(s,M)],t=yaw[mod(s,M)],dx=x-p[0],dz=z-p[1];return {s:s*STEP+dx*Math.sin(t)+dz*Math.cos(t),side:dx*Math.cos(t)-dz*Math.sin(t)};};
 return {points:out,length:M*STEP,at,near};
}
/** the corners that lie beside the race's own: here the woods make room as well (W.riddenTracks in ranch3d.html) */
export const STEADY_TRACKS=[[2,3],[6,7],[8,9],[11,12,13],[16,0]].map(l=>l.map(i=>RING[i]));
/** where a run may begin, metres along the ring. The other way round it begins at the same places. */
export const STARTS=[20,150,470,560];
