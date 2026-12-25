// The boxes that riders cannot walk through (walls, posts, trunks, branches: about 140,000) as plain numbers in a few long
// rows for each root, instead of ten small lists for each box: a fifth of the memory, and nothing for the clean-up to look
// through. What is found, and in which order, is as it always was: cell by cell, in each cell in the order of registration,
// every box once. tools/test-packed-solid-parts.mjs holds it against the old way, number by number.
const place=(x,z)=>(x+32768)*65536+z+32768;

// The outline of a box seen from above: its eight corners in, the corners of the hull out (P[0..2n-1]), returns n.
const X=new Float64Array(8),Z=new Float64Array(8),H=new Float64Array(40);
const left=(o,a,bx,bz)=>(H[a]-H[o])*(bz-H[o+1])-(H[a+1]-H[o+1])*(bx-H[o]);
function half(at,backwards){
 let n=0;for(let k=0;k<8;k++){const i=backwards?7-k:k,x=X[i],z=Z[i];while(n>=2&&left(at+(n-2)*2,at+(n-1)*2,x,z)<=1e-8)n--;H[at+n*2]=x;H[at+n*2+1]=z;n++;}
 return n-1;
}
function outline(P){
 for(let i=1;i<8;i++){const x=X[i],z=Z[i];let j=i-1;while(j>=0&&(X[j]>x||X[j]===x&&Z[j]>z)){X[j+1]=X[j];Z[j+1]=Z[j];j--;}X[j+1]=x;Z[j+1]=z;}
 const a=half(0,false),b=half(20,true);for(let i=0;i<a*2;i++)P[i]=H[i];for(let i=0;i<b*2;i++)P[a*2+i]=H[20+i];return a+b;
}
// Circle against a convex footprint, including the fully enclosed case (circleContact of solid-collisions.js on a row of numbers).
export function rowContact(points,from,to,x,z,radius){
 let inside=true,best=Infinity,px=0,pz=0,nx=0,nz=0;
 for(let i=from;i<to;i+=2){
  const j=i+2<to?i+2:from,ax=points[i],az=points[i+1],dx=points[j]-ax,dz=points[j+1]-az,l2=dx*dx+dz*dz;if(l2<1e-12)continue;
  if(dx*(z-az)-dz*(x-ax)<0)inside=false;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)),cx=ax+dx*t,cz=az+dz*t,d2=(x-cx)**2+(z-cz)**2;
  if(d2<best){best=d2;px=cx;pz=cz;const l=Math.sqrt(l2);nx=dz/l;nz=-dx/l;}
 }
 if(!inside&&best>=radius*radius)return null;
 const d=Math.sqrt(best);
 if(!inside&&d>1e-7){nx=(x-px)/d;nz=(z-pz)/d;}
 else if(inside&&d>1e-7){nx=(px-x)/d;nz=(pz-z)/d;}
 const depth=(inside?radius+d:radius-d)+.002;
 return {x:nx*depth,z:nz*depth};
}
export function createPackedSolidParts(cellSize=12){
 const cells=new Map(),roots=new Map();let count=0,stamp=0;
 const P=new Float64Array(16);
 // One root's boxes are written down with add(owner,part's min, max and full matrix) and published together with done().
 function begin(root){
  const owners=[],owner=[],box=[],from=[0],points=[];
  const add=(who,min,max,m)=>{
   let lowY=Infinity,highY=-Infinity,k=0;
   for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++,k++){
    const x=a?max[0]:min[0],y=b?max[1]:min[1],z=c?max[2]:min[2],w=1/(m[3]*x+m[7]*y+m[11]*z+m[15]);
    X[k]=(m[0]*x+m[4]*y+m[8]*z+m[12])*w;Z[k]=(m[2]*x+m[6]*y+m[10]*z+m[14])*w;const h=(m[1]*x+m[5]*y+m[9]*z+m[13])*w;lowY=Math.min(lowY,h);highY=Math.max(highY,h);
   }
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(k=0;k<8;k++){x0=Math.min(x0,X[k]);x1=Math.max(x1,X[k]);z0=Math.min(z0,Z[k]);z1=Math.max(z1,Z[k]);}
   const n=outline(P);if(n<3||highY-lowY<.02||x1-x0>120||z1-z0>120)return;
   if(owners[owners.length-1]!==who)owners.push(who);owner.push(owners.length-1);box.push(x0,x1,z0,z1,lowY,highY);for(k=0;k<n*2;k++)points.push(P[k]);from.push(points.length);
  };
  const done=()=>{
   const n=owner.length,packet={root,parent:root.parent,length:n,owners,owner:Uint32Array.from(owner),box:Float64Array.from(box),from:Uint32Array.from(from),points:Float64Array.from(points),seen:new Uint32Array(n),places:null,starts:null,refs:null};
   const here=new Map();let used=0;
   const each=f=>{for(let e=0;e<n;e++){const b=e*6,x1=Math.floor(box[b+1]/cellSize),z1=Math.floor(box[b+3]/cellSize);for(let x=Math.floor(box[b]/cellSize);x<=x1;x++)for(let z=Math.floor(box[b+2]/cellSize);z<=z1;z++)f(place(x,z),e);}};
   each(k=>{here.set(k,(here.get(k)||0)+1);used++;});
   packet.places=Float64Array.from(here.keys());const starts=packet.starts=new Uint32Array(here.size+1),refs=packet.refs=new Uint32Array(used),write=new Map();let at=0,i=0;
   for(const [k,c]of here){starts[i++]=at;write.set(k,at);at+=c;}starts[i]=at;
   each((k,e)=>{const w=write.get(k);refs[w]=e;write.set(k,w+1);});
   for(i=0;i<packet.places.length;i++){const k=packet.places[i];let row=cells.get(k);if(!row)cells.set(k,row=new Map());row.set(packet,i);}
   roots.set(root,packet);count+=n;return n;
  };
  return {add,done};
 }
 function remove(root){const packet=roots.get(root);if(!packet)return;for(const k of packet.places){const row=cells.get(k);row?.delete(packet);if(!row?.size)cells.delete(k);}count-=packet.length;roots.delete(root);}
 // The boxes of all cells within r, once each: found.packet[i], found.id[i], i<found.count (good until the next question).
 const found={count:0,packet:[],id:[]};
 function gather(packet,cell){const {refs,seen,starts}=packet,end=starts[cell+1];for(let j=starts[cell];j<end;j++){const e=refs[j];if(seen[e]===stamp)continue;seen[e]=stamp;found.packet[found.count]=packet;found.id[found.count++]=e;}}
 function near(x,z,r){
  found.count=0;if(++stamp>4294967295){stamp=1;for(const p of roots.values())p.seen.fill(0);}
  const x1=Math.floor((x+r)/cellSize),z1=Math.floor((z+r)/cellSize);
  for(let cx=Math.floor((x-r)/cellSize);cx<=x1;cx++)for(let cz=Math.floor((z-r)/cellSize);cz<=z1;cz++){const row=cells.get(place(cx,cz));if(row)for(const [packet,cell]of row)gather(packet,cell);}
  return found;
 }
 function active(packet,e){if(packet.parent&&!packet.root.parent&&!packet.root.userData.collisionBatched)return false;for(let o=packet.owners[packet.owner[e]];o;o=o.parent){if(!o.visible)return false;if(o===packet.root)break;}return true;}
 const contact=(packet,e,x,z,radius)=>rowContact(packet.points,packet.from[e],packet.from[e+1],x,z,radius);
 return {begin,remove,near,active,contact,has:root=>roots.has(root),size:root=>roots.get(root)?.length||0,roots,stats:()=>({parts:count,owners:roots.size,cells:cells.size})};
}
