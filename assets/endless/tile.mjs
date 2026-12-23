// One square of the valley, as plain arrays. Runs in the worker, or on the page if no worker starts.
import {STEP,TILE,TILE_SIZE,HOME,GATE,smooth,noise,hash,inset,atHome,onLand,wayDistance,biomeWeights,bloomAt,treesIn,rocksIn,logsIn,createLand} from './land.mjs?v=larkgate-1';
const N=TILE+1,GRID=N*N,RIM=4*N,SKIRT=.9;
export const VERTS=GRID+RIM;
/* Every full square shares one index: first the fine squares and their rim, then the
   coarse ones. The rim hangs down from the edges, so no crack shows between the two. */
function indexFor(keep){
 const out=[],counts=[];
 for(const s of [1,2]){
  const start=out.length;
  for(let j=0;j<TILE;j+=s)for(let i=0;i<TILE;i+=s){
   const a=j*N+i,b=a+N*s,c=b+s,d=a+s;
   if(keep(a,b,d))out.push(a,b,d);if(keep(b,c,d))out.push(b,c,d);
  }
  for(let side=0;side<4;side++)for(let k=0;k<TILE;k+=s){
   const at=q=>side===0?q:side===1?q*N+TILE:side===2?TILE*N+TILE-q:(TILE-q)*N;
   const a=at(k),b=at(k+s),c=GRID+side*N+k,d=c+s;
   if(keep(a,b,b))out.push(a,b,c,b,d,c);
  }
  counts.push([start,out.length-start]);
 }
 return {index:new Uint16Array(out),fine:counts[0],coarse:counts[1]};
}
export const sharedIndex=()=>indexFor(()=>true);
export const BLOOMS=Object.freeze([[.96,.93,.86],[.95,.77,.19],[.80,.20,.17],[.52,.42,.86],[.92,.55,.74],[.42,.55,.93]]);
// The new land keeps one living green, whatever dry or northern country the old map has out there.
const FRESH=[.97,.93,.80];
export const bloomKind=kind=>{const k=(kind-.18)/.64*6;return k<0?0:k>5.999?5:Math.floor(k);};

export function tileWanted(tx,tz){
 const x0=tx*TILE_SIZE-HOME,z0=tz*TILE_SIZE-HOME;
 if(x0<HOME&&z0<HOME&&x0+TILE_SIZE<=HOME&&z0+TILE_SIZE<=HOME)return false;
 for(let j=0;j<=8;j++)for(let i=0;i<=8;i++)if(onLand(x0+i*TILE_SIZE/8,z0+j*TILE_SIZE/8,12))return true;
 return false;
}
export function buildTile(land,old,tx,tz){
 const i0=tx*TILE,j0=tz*TILE,x0=i0*STEP-HOME,z0=j0*STEP-HOME,W=TILE+3,wide=new Float32Array(W*W);
 for(let j=0;j<W;j++)for(let i=0;i<W;i++)wide[j*W+i]=land.heightNode(i0+i-1,j0+j-1);
 const position=new Float32Array(VERTS*3),normal=new Int16Array(VERTS*4),color=new Uint8Array(VERTS*4).fill(255),valley=new Uint8Array(VERTS*4),bloom=new Uint8Array(VERTS*4),uv=new Float32Array(VERTS*2),heights=new Float32Array(GRID),live=new Uint8Array(GRID);
 let lo=1e9,hi=-1e9,whole=true;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const at=j*N+i,w=(j+1)*W+i+1,x=x0+i*STEP,z=z0+j*STEP,y=wide[w];heights[at]=y;
  const inside=x>=HOME||z>=HOME?onLand(x,z,14)||(x>0&&z>0&&(x===HOME||z===HOME)&&inset(x,z)>-14):false;
  live[at]=inside?1:0;if(!inside)whole=false;else{if(y<lo)lo=y;if(y>hi)hi=y;}
  position[at*3]=x;position[at*3+1]=y;position[at*3+2]=z;uv[at*2]=(x+500)/1000;uv[at*2+1]=(500-z)/1000;
  let nx=(wide[w-1]-wide[w+1])/(2*STEP),nz=(wide[w-W]-wide[w+W])/(2*STEP),ny=1;
  const edge=old.edgeNormal(x,z);if(edge){nx=edge[0];ny=edge[1];nz=edge[2];}
  const l=Math.sqrt(nx*nx+ny*ny+nz*nz);normal[at*4]=nx/l*32767;normal[at*4+1]=ny/l*32767;normal[at*4+2]=nz/l*32767;
  if(!inside)continue;
  const dx=Math.max(0,x-HOME),dz=Math.max(0,z-HOME),d=Math.sqrt(dx*dx+dz*dz),side=inset(x,z);
  const own=smooth(0,30,side)*smooth(4,46,d),b=biomeWeights(x,z),way=wayDistance(x,z),t=bloomAt(x,z);
  const tone=old.tint(x,z,d),fresh=.90+.10*noise(x*.032,z*.032,63);for(let k=0;k<3;k++)color[at*4+k]=Math.max(0,Math.min(255,Math.round((tone[k]+(FRESH[k]*fresh-tone[k])*own)*255)));
  valley[at*4]=own*255;valley[at*4+1]=b.wood*own*255;valley[at*4+2]=Math.min(255,way/6*255);valley[at*4+3]=own*255*(noise(x*.043,z*.043,61)*.7+noise(x*.16,z*.16,62)*.3);
  const c=BLOOMS[bloomKind(t.kind)];for(let k=0;k<3;k++)bloom[at*4+k]=c[k]*255;bloom[at*4+3]=t.cover*own*255;
 }
 for(let side=0;side<4;side++)for(let k=0;k<N;k++){
  const from=side===0?k:side===1?k*N+TILE:side===2?TILE*N+TILE-k:(TILE-k)*N,to=GRID+side*N+k;
  for(const [a,n] of [[position,3],[normal,4],[color,4],[valley,4],[bloom,4],[uv,2]])for(let c=0;c<n;c++)a[to*n+c]=a[from*n+c];
  position[to*3+1]-=SKIRT;
 }
 const own=whole?null:indexFor((a,b,c)=>live[a]&&live[b]&&live[c]&&!(home(position,a)&&home(position,b)&&home(position,c)));
 const trees=[],rocks=[],logs=[];
 for(const t of treesIn(tx,tz))trees.push(t.x,t.spill?land.outsideAt(t.x,t.z)-.35:land.heightAt(t.x,t.z),t.z,t.height,t.yaw,t.kind,t.shade);
 for(const r of rocksIn(tx,tz))rocks.push(r.x,land.heightAt(r.x,r.z),r.z,r.size,r.yaw,r.kind,r.sink);
 for(const l of logsIn(tx,tz)){const c=Math.cos(l.yaw)*l.length*.4,s=-Math.sin(l.yaw)*l.length*.4,a=land.heightAt(l.x+c,l.z+s),b=land.heightAt(l.x-c,l.z-s);logs.push(l.x,Math.max(land.heightAt(l.x,l.z),(a+b)/2),l.z,l.length,l.yaw,Math.atan2(a-b,l.length*.8));}
 return {tx,tz,position,normal,color,valley,bloom,uv,heights,index:own?.index||null,fine:own?.fine||null,coarse:own?.coarse||null,lo:lo-SKIRT,hi,trees:new Float32Array(trees),rocks:new Float32Array(rocks),logs:new Float32Array(logs)};
}
const home=(p,i)=>p[i*3]<=HOME&&p[i*3+2]<=HOME;
export const transfers=t=>[t.position,t.normal,t.color,t.valley,t.bloom,t.uv,t.heights,t.trees,t.rocks,t.logs,...(t.index?[t.index]:[])].map(a=>a.buffer);

/* What stands round the gap, from the page's own numbers: home's edge as it is drawn
   (heights, normals, colours along x=500 and z=500), and the old ring along both cuts. */
export function surroundings(data,foothillHeight,regionalProfileAt){
 const {edgeX,edgeZ,normalX,normalZ,colorX,colorZ,rayA,rayB}=data,last=edgeX.length-1;
 const line=(a,q)=>{const g=Math.max(0,Math.min(last,(q+HOME)/STEP)),i=Math.min(last-1,Math.floor(g)),f=g-i;return a[i]+(a[i+1]-a[i])*f;};
 const edge=(x,z)=>x>=HOME?line(edgeX,Math.min(HOME,z)):z>=HOME?line(edgeZ,x):x-z>0?line(edgeX,z):line(edgeZ,x);
 const mix=(a,b,t)=>a+(b-a)*t;
 // The old ring's own quiet mottle, number for number, so both sides of a cut have one colour.
 const oldHash=(x,z)=>{let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const oldNoise=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b);return mix(mix(oldHash(a,b),oldHash(a+1,b),u),mix(oldHash(a,b+1),oldHash(a+1,b+1),u),v);};
 return {edge,rayA,rayB,hills:(x,z)=>foothillHeight(x,z,edge),
  edgeNormal(x,z){
   const a=x===HOME&&z<=HOME?normalX:z===HOME&&x<=HOME?normalZ:null;if(!a)return null;
   const i=Math.round(((a===normalX?z:x)+HOME)/STEP);return i<0||i>last?null:[a[i*3],a[i*3+1],a[i*3+2]];
  },
  tint(x,z,d){
   const cx=Math.min(HOME,x),cz=Math.min(HOME,z),a=cx>=HOME?colorX:colorZ,g=((cx>=HOME?cz:cx)+HOME)/STEP,i=Math.max(0,Math.min(last-1,Math.floor(g))),f=Math.max(0,Math.min(1,g-i));
   const lum=.91+oldNoise(x*.032,z*.032)*.09,t=smooth(0,90,d),reg=smooth(20,145,d),r=regionalProfileAt(x,z);
   const own=[lum*.94*(1+reg*(.08*r.dry+.03*r.north-.03*r.pastoral)),lum*.98*(1+reg*(-.14*r.dry+.03*r.north-.01*r.pastoral)),lum*.89*(1+reg*(-.22*r.dry+.16*r.north-.03*r.pastoral))];
   return own.map((v,k)=>mix(a[i*3+k]+(a[i*3+3+k]-a[i*3+k])*f,v,t));
  }};
}
export {createLand};
