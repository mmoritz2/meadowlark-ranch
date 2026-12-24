// The scanned trees have their branches in many separate pieces: long ones, and twigs on them.
// The see-through window (see-through.mjs) lets a piece that has lost most of its length go
// altogether. So every corner of a piece has to know where the piece lies: its two ends, or, for
// a twig, its own middle and the two ends of the branch that carries it.
/** positions: x,y,z in a row; index: triangles, or null. long: from which part of the tree's
 *  height on a piece counts as a branch. Returns what the shader reads for every corner. */
export function branchPieces(positions,index,{long=.06,height=0}={}){
 const count=positions.length/3,parent=new Int32Array(count),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[Math.max(a,b)]=Math.min(a,b);};
 let y0=Infinity,y1=-Infinity;for(let i=0;i<count;i++){parent[i]=i;y0=Math.min(y0,positions[i*3+1]);y1=Math.max(y1,positions[i*3+1]);}
 const tall=height||y1-y0||1,cell=tall*1e-4,spot=new Map();
 // Corners that lie on one another belong together, even where the picture on the bark has a seam.
 for(let i=0;i<count;i++){const key=Math.round(positions[i*3]/cell)+','+Math.round(positions[i*3+1]/cell)+','+Math.round(positions[i*3+2]/cell),o=spot.get(key);if(o===undefined)spot.set(key,i);else join(o,i);}
 const n=index?index.length:count;for(let t=0;t+2<n;t+=3){const a=index?index[t]:t,b=index?index[t+1]:t+1,c=index?index[t+2]:t+2;join(a,b);join(b,c);}
 const pieces=new Map();for(let i=0;i<count;i++){const r=find(i);let p=pieces.get(r);if(!p)pieces.set(r,p={corners:[],from:null,to:null,mid:null,size:0});p.corners.push(i);}
 const at=i=>[positions[i*3],positions[i*3+1],positions[i*3+2]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const farthest=(p,o)=>{let best=p.corners[0],d=-1;for(const i of p.corners){const x=positions[i*3]-o[0],y=positions[i*3+1]-o[1],z=positions[i*3+2]-o[2],e=x*x+y*y+z*z;if(e>d){d=e;best=i;}}return at(best);};
 const branches=[];for(const p of pieces.values()){const m=[0,0,0];for(const i of p.corners)for(let k=0;k<3;k++)m[k]+=positions[i*3+k]/p.corners.length;
  p.from=farthest(p,m);p.to=farthest(p,p.from);p.mid=p.from.map((v,k)=>(v+p.to[k])/2);p.size=dist(p.from,p.to);if(p.size>=long*tall)branches.push(p);}
 // distance from a point to a branch, taken as the straight line between its ends
 const toBranch=(o,b)=>{const f=b.from,x=b.to[0]-f[0],y=b.to[1]-f[1],z=b.to[2]-f[2],u=o[0]-f[0],v=o[1]-f[1],w=o[2]-f[2],t=Math.max(0,Math.min(1,(u*x+v*y+w*z)/(b.size*b.size))),i=u-x*t,j=v-y*t,k=w-z*t;return Math.sqrt(i*i+j*j+k*k);};
 const twig=new Float32Array(count*4),from=new Float32Array(count*3),to=new Float32Array(count*3);let twigs=0,carried=0;
 for(const p of pieces.values()){
  const small=p.size<long*tall;let carrier=p;
  if(small){twigs++;let best=long*tall*.6;for(const b of branches){const d=Math.min(toBranch(p.from,b),toBranch(p.to,b));if(d<best){best=d;carrier=b;}}if(carrier!==p)carried++;}
  for(const i of p.corners){twig.set(p.mid,i*4);twig[i*4+3]=small?3:2;from.set(carrier.from,i*3);to.set(carrier.to,i*3);}
 }
 return {twig,from,to,pieces:pieces.size,branches:branches.length,twigs,carried};
}
/** Writes it into a geometry, once. */
export function markBranchPieces(THREE,geometry,options){
 if(geometry.getAttribute('seeTwig'))return null;
 const p=geometry.getAttribute('position'),flat=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){flat[i*3]=p.getX(i);flat[i*3+1]=p.getY(i);flat[i*3+2]=p.getZ(i);}
 const made=branchPieces(flat,geometry.index?.array||null,options);
 geometry.setAttribute('seeTwig',new THREE.BufferAttribute(made.twig,4));geometry.setAttribute('seeFrom',new THREE.BufferAttribute(made.from,3));geometry.setAttribute('seeTo',new THREE.BufferAttribute(made.to,3));
 return {pieces:made.pieces,branches:made.branches,twigs:made.twigs,carried:made.carried};
}
