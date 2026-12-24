// The scanned trees have their branches in many separate pieces: long ones, and twigs on them.
// The see-through window (see-through.mjs) lets a piece that has lost most of its length go
// altogether. So every corner of a piece has to know where the piece lies: its two ends, or, for
// a twig, its own middle and the two ends of the branch that carries it.
// The first corner at every spot stands for all that lie there.
function welded(positions,cell){
 const n=positions.length/3,first=new Int32Array(n),spot=new Map();
 for(let i=0;i<n;i++){const key=(Math.round(positions[i*3]/cell)+65536)*17179869184+(Math.round(positions[i*3+1]/cell)+65536)*131072+Math.round(positions[i*3+2]/cell)+65536,o=spot.get(key);if(o===undefined){spot.set(key,i);first[i]=i;}else first[i]=o;}
 return first;
}
/** positions: x,y,z in a row; index: triangles, or null. long: from which part of the tree's
 *  height on a piece counts as a branch. Returns what the shader reads for every corner. */
export function branchPieces(positions,index,{long=.06,height=0}={}){
 const count=positions.length/3,parent=new Int32Array(count),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[Math.max(a,b)]=Math.min(a,b);};
 let y0=Infinity,y1=-Infinity;for(let i=0;i<count;i++){parent[i]=i;y0=Math.min(y0,positions[i*3+1]);y1=Math.max(y1,positions[i*3+1]);}
 const tall=height||y1-y0||1,cell=tall*1e-4;
 // Corners that lie on one another belong together, even where the picture on the bark has a seam.
 const same=welded(positions,cell);for(let i=0;i<count;i++)if(same[i]!==i)join(same[i],i);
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
/** A trunk with its limbs is one piece. Here every corner knows a place some way down the limb,
 *  towards the root, and one as far up, towards the tip: where the window has taken both, the
 *  short bit in between would hang in the air, and goes as well. */
export function limbNeighbours(positions,index,{reach=.09,height=0}={}){
 const count=positions.length/3;let y0=Infinity,y1=-Infinity;
 for(let i=0;i<count;i++){y0=Math.min(y0,positions[i*3+1]);y1=Math.max(y1,positions[i*3+1]);}
 const tall=height||y1-y0||1,cell=tall*1e-4,span=reach*tall;
 const weld=welded(positions,cell);
 const next=Array.from({length:count},()=>[]),n=index?index.length:count,at=t=>weld[index?index[t]:t];
 for(let t=0;t+2<n;t+=3){const a=at(t),b=at(t+1),c=at(t+2);if(a!==b){next[a].push(b);next[b].push(a);}if(b!==c){next[b].push(c);next[c].push(b);}if(c!==a){next[c].push(a);next[a].push(c);}}
 const gap=(a,b)=>{const x=positions[a*3]-positions[b*3],y=positions[a*3+1]-positions[b*3+1],z=positions[a*3+2]-positions[b*3+2];return Math.sqrt(x*x+y*y+z*z);};
 // Shortest ways from the root over the bark. Every separate piece starts at its own lowest corner.
 const way=new Float64Array(count).fill(Infinity),down=new Int32Array(count).fill(-1),heap=[];
 const push=(d,i)=>{let k=heap.length;heap.push([d,i]);while(k){const p=k-1>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p;}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;for(let k=0;;){let c=k*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;[heap[k],heap[c]]=[heap[c],heap[k]];k=c;}}return top;};
 const starts=[...Array(count).keys()].filter(i=>weld[i]===i).sort((a,b)=>positions[a*3+1]-positions[b*3+1]),done=new Uint8Array(count);
 for(const s of starts){if(done[s])continue;way[s]=0;push(0,s);while(heap.length){const [d,i]=pop();if(done[i]||d>way[i])continue;done[i]=1;for(const o of next[i]){const e=d+gap(i,o);if(e<way[o]){way[o]=e;down[o]=i;push(e,o);}}}}
 const under=new Int32Array(count);for(const i of starts){let o=i;while(down[o]>=0&&way[i]-way[o]<span)o=down[o];under[i]=o;}
 // Up the limb is where a way down of the same length leads back here; near its end it is the tip.
 const box=span/2,key=(i,x=0,y=0,z=0)=>(Math.floor(positions[i*3]/box)+x+512)*1048576+(Math.floor(positions[i*3+1]/box)+y+512)*1024+Math.floor(positions[i*3+2]/box)+z+512;
 const by=of=>{const m=new Map();for(const i of starts){const k=key(of(i)),l=m.get(k);if(l)l.push(i);else m.set(k,[i]);}return m;},above=by(i=>under[i]),here=by(i=>i);
 const round=(m,i,r,see)=>{for(let x=0;x<=r*2;x++)for(let y=0;y<=r*2;y++)for(let z=0;z<=r*2;z++){const l=m.get(key(i,x&1?x+1>>1:-x/2,y&1?y+1>>1:-y/2,z&1?z+1>>1:-z/2));if(l)for(const o of l)if(see(o))return;}}; // from the middle outwards, until something is good enough
 const over=new Int32Array(count);for(const i of starts){
  let best=-1,d=box;round(above,i,1,o=>{if(way[o]-way[i]>span*.7){const e=gap(under[o],i);if(e<d){d=e;best=o;}}return d<box*.4;});
  if(best<0){best=i;round(here,i,2,o=>{if(way[o]>way[best]&&gap(o,i)<span)best=o;});}
  over[i]=best;
 }
 const twig=new Float32Array(count*4),from=new Float32Array(count*3),to=new Float32Array(count*3);
 for(let i=0;i<count;i++){const w=weld[i],a=under[w]*3,b=over[w]*3;twig[i*4+3]=4;for(let k=0;k<3;k++){twig[i*4+k]=positions[i*3+k];from[i*3+k]=positions[a+k];to[i*3+k]=positions[b+k];}}
 return {twig,from,to};
}
/** Writes it into a geometry, once. trunk: one piece with limbs, not many branches. */
export function markBranchPieces(THREE,geometry,{trunk=false,...options}={}){
 if(geometry.getAttribute('seeTwig'))return null;
 const p=geometry.getAttribute('position'),flat=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){flat[i*3]=p.getX(i);flat[i*3+1]=p.getY(i);flat[i*3+2]=p.getZ(i);}
 const made=(trunk?limbNeighbours:branchPieces)(flat,geometry.index?.array||null,options);
 geometry.setAttribute('seeTwig',new THREE.BufferAttribute(made.twig,4));geometry.setAttribute('seeFrom',new THREE.BufferAttribute(made.from,3));geometry.setAttribute('seeTo',new THREE.BufferAttribute(made.to,3));
 return trunk?{limbs:p.count}:{pieces:made.pieces,branches:made.branches,twigs:made.twigs,carried:made.carried};
}
