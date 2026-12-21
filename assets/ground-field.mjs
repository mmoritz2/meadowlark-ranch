// One small world map that tells the ground shader where things are, in metres.
// R distance to the nearest track edge, G distance to the nearest waterline,
// B trodden ground round buildings and gates, A hollows (damp) against crowns (dry).
// Distances, not painted masks: a painted edge is as sharp as its pixels and
// two overlapping tracks bruise where they cross; distances simply join.
export const GROUND_FIELD=Object.freeze({size:1024,world:1000,pathLow:-3,pathHigh:9,shoreLow:-4,shoreHigh:12,pathHalf:.70});
const Q=GROUND_FIELD,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const encode=(v,a,b)=>Math.round(clamp((v-a)/(b-a),0,1)*255);

function stamp(out,x0,z0,x1,z1,reach,value){
 // Smallest distance from every nearby texel to one line piece.
 const n=Q.size,m=n/Q.world,h=Q.world/2,dx=x1-x0,dz=z1-z0,l2=dx*dx+dz*dz;
 const i0=Math.max(0,Math.floor((Math.min(x0,x1)-reach+h)*m)),i1=Math.min(n-1,Math.ceil((Math.max(x0,x1)+reach+h)*m));
 const j0=Math.max(0,Math.floor((Math.min(z0,z1)-reach+h)*m)),j1=Math.min(n-1,Math.ceil((Math.max(z0,z1)+reach+h)*m));
 for(let j=j0;j<=j1;j++){const z=(j+.5)/m-h;
  for(let i=i0;i<=i1;i++){const x=(i+.5)/m-h,t=l2?clamp(((x-x0)*dx+(z-z0)*dz)/l2,0,1):0,ex=x-x0-dx*t,ez=z-z0-dz*t,d=value(Math.sqrt(ex*ex+ez*ez),t),k=j*n+i;if(d<out[k])out[k]=d;}
 }
}

export function pathEdgeField(routes){
 const out=new Float32Array(Q.size*Q.size).fill(Q.pathHigh);
 for(const {pts,width=2.9,halves=null} of routes||[]){const half=i=>halves?halves[i]:width*Q.pathHalf;
  for(let i=1;i<pts.length;i++){const a=half(i-1),b=half(i);stamp(out,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],Math.max(a,b)+Q.pathHigh,(d,t)=>d-a-(b-a)*t);}}
 return out;
}

// The waterline is where the ground crosses the water level, traced from the
// real terrain (marching squares), so mud and shingle follow the actual bank.
export function waterEdgeField({heightAt,waters}){
 const n=Q.size,m=n/Q.world,h=Q.world/2,out=new Float32Array(n*n).fill(Q.shoreHigh),wet=new Uint8Array(n*n);let segments=0;
 for(const {bounds,levelAt} of waters){
  const i0=Math.max(0,Math.floor((bounds.minX+h)*m)),i1=Math.min(n-2,Math.ceil((bounds.maxX+h)*m)),j0=Math.max(0,Math.floor((bounds.minZ+h)*m)),j1=Math.min(n-2,Math.ceil((bounds.maxZ+h)*m)),w=i1-i0+2,rows=j1-j0+2;
  if(w<2||rows<2)continue;const v=new Float32Array(w*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<w;i++){const x=(i0+i+.5)/m-h,z=(j0+j+.5)/m-h,level=levelAt(x,z);v[j*w+i]=level===null?1:heightAt(x,z)-level;if(v[j*w+i]<0)wet[(j0+j)*n+i0+i]=1;}
  for(let j=0;j<rows-1;j++)for(let i=0;i<w-1;i++){
   const a=v[j*w+i],b=v[j*w+i+1],c=v[(j+1)*w+i+1],d=v[(j+1)*w+i],cut=[];
   if(a<0===b<0&&b<0===c<0&&c<0===d<0)continue;
   const x=(i0+i+.5)/m-h,z=(j0+j+.5)/m-h,s=1/m;
   if(a<0!==b<0)cut.push([x+s*a/(a-b),z]);if(b<0!==c<0)cut.push([x+s,z+s*b/(b-c)]);
   if(d<0!==c<0)cut.push([x+s*d/(d-c),z+s]);if(a<0!==d<0)cut.push([x,z+s*a/(a-d)]);
   for(let k=1;k<cut.length;k+=2){segments++;stamp(out,cut[k-1][0],cut[k-1][1],cut[k][0],cut[k][1],Q.shoreHigh,q=>q);}
  }
 }
 for(let k=0;k<out.length;k++)if(wet[k])out[k]=-out[k];
 return {distance:out,segments};
}

// Height against its own neighbourhood: hollows hold water, crowns dry out.
export function hollowField(heights,segments,radius=5){
 const w=segments+1,src=Float32Array.from(heights),tmp=new Float32Array(w*w),blur=(from,to,stepA,stepB)=>{
  for(let a=0;a<w;a++){let sum=0;const at=k=>from[a*stepA+clamp(k,0,w-1)*stepB];for(let k=-radius;k<=radius;k++)sum+=at(k);
   for(let k=0;k<w;k++){to[a*stepA+k*stepB]=sum/(2*radius+1);sum+=at(k+radius+1)-at(k-radius);}}};
 const smooth=new Float32Array(src);for(let pass=0;pass<2;pass++){blur(smooth,tmp,w,1);blur(tmp,smooth,1,w);}
 const out=new Float32Array(w*w);for(let k=0;k<out.length;k++)out[k]=clamp((smooth[k]-src[k])/.7,-1,1);return out;
}

export function createGroundField({THREE,heights,segments,heightAt,waters}){
 const started=performance.now(),n=Q.size,data=new Uint8Array(n*n*4),hollow=hollowField(heights,segments),w=segments+1;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=(i+.5)/n*segments,v=(j+.5)/n*segments,a=Math.min(segments-1,u|0),b=Math.min(segments-1,v|0),fx=u-a,fz=v-b,k=b*w+a;
  const q=(hollow[k]*(1-fx)+hollow[k+1]*fx)*(1-fz)+(hollow[k+w]*(1-fx)+hollow[k+w+1]*fx)*fz,o=(j*n+i)*4;
  data[o]=255;data[o+1]=255;data[o+2]=0;data[o+3]=Math.round(127.5+127.5*q);
 }
 const water=waterEdgeField({heightAt,waters});for(let k=0;k<n*n;k++)data[k*4+1]=encode(water.distance[k],Q.shoreLow,Q.shoreHigh);
 const texture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat,THREE.UnsignedByteType);
 texture.name='Ground distance field';texture.colorSpace=THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
 texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 const state={texture,data,shoreSegments:water.segments,routes:0,treadSites:0,buildMs:0,
  setRoutes(routes){const d=pathEdgeField(routes);for(let k=0;k<n*n;k++)data[k*4]=encode(d[k],Q.pathLow,Q.pathHigh);state.routes=routes.length;texture.needsUpdate=true;},
  // Ground within a stride of a wall or a gate is walked bare and stays damp.
  setTread(sites){const m=n/Q.world,h=Q.world/2;for(let k=2;k<data.length;k+=4)data[k]=0;
   for(const {x,z,r=0,spread=2,strength=1} of sites){const R=r+spread,i0=Math.max(0,Math.floor((x-R+h)*m)),i1=Math.min(n-1,Math.ceil((x+R+h)*m)),j0=Math.max(0,Math.floor((z-R+h)*m)),j1=Math.min(n-1,Math.ceil((z+R+h)*m));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const t=clamp(1-(Math.hypot((i+.5)/m-h-x,(j+.5)/m-h-z)-r)/spread,0,1),q=Math.round(t*t*(3-2*t)*strength*255),o=(j*n+i)*4+2;if(q>data[o])data[o]=q;}}
   state.treadSites=sites.length;texture.needsUpdate=true;},
  // A ford: the water stays knee deep and clear across a stony bar.
  setShallows(x,z,half,depth=.75){const m=n/Q.world,h=Q.world/2,R=half*1.6;
   for(let j=Math.max(0,Math.floor((z-R+h)*m));j<=Math.min(n-1,Math.ceil((z+R+h)*m));j++)for(let i=Math.max(0,Math.floor((x-R+h)*m));i<=Math.min(n-1,Math.ceil((x+R+h)*m));i++){
    const d=Math.hypot((i+.5)/m-h-x,(j+.5)/m-h-z),t=clamp((R-d)/(R-half*.55),0,1),o=(j*n+i)*4+1,now=data[o]/255*(Q.shoreHigh-Q.shoreLow)+Q.shoreLow;
    if(now<-depth)data[o]=encode(now+(-depth-now)*t*t*(3-2*t),Q.shoreLow,Q.shoreHigh);}
   texture.needsUpdate=true;},
  pathAt(x,z){const i=clamp(Math.floor((x+500)*n/1000),0,n-1),j=clamp(Math.floor((z+500)*n/1000),0,n-1);return data[(j*n+i)*4]/255*(Q.pathHigh-Q.pathLow)+Q.pathLow;},
  shoreAt(x,z){const i=clamp(Math.floor((x+500)*n/1000),0,n-1),j=clamp(Math.floor((z+500)*n/1000),0,n-1);return data[(j*n+i)*4+1]/255*(Q.shoreHigh-Q.shoreLow)+Q.shoreLow;}};
 state.buildMs=performance.now()-started;return state;
}
